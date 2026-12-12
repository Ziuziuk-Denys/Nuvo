use std::fmt;
use std::time::Duration;

use serde_json::{Value, json};

pub const LISTENBRAINZ_URL: &str = "https://api.listenbrainz.org/1/";
/// Plays per request; the service accepts 1000, a smaller batch keeps one bad play from costing many.
pub const MAX_BATCH: usize = 50;
const CLIENT_NAME: &str = "Nuvo";
const CLIENT_URL: &str = "https://github.com/Ziuziuk-Denys/Nuvo";

#[derive(Debug, thiserror::Error)]
pub enum ListenBrainzError {
    #[error("listenbrainz request failed: {0}")]
    Http(#[from] reqwest::Error),
    #[error("listenbrainz refused the token")]
    Unauthorized,
    #[error("listenbrainz rejected the request: {0}")]
    Rejected(String),
    #[error("listenbrainz is rate limiting, retry in {0} s")]
    RateLimited(u64),
    #[error("listenbrainz answered {0}")]
    Status(u16),
    #[error("listenbrainz sent an unexpected response")]
    Malformed,
    #[error("batch must be non-empty and at most {MAX_BATCH} items")]
    InvalidBatch,
}

impl ListenBrainzError {
    pub fn is_retryable(&self) -> bool {
        match self {
            ListenBrainzError::Http(_) | ListenBrainzError::RateLimited(_) => true,
            ListenBrainzError::Status(code) => code / 100 == 5,
            _ => false,
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct Listen {
    pub artist: String,
    pub track: String,
    pub album: Option<String>,
    pub duration_s: Option<i64>,
    /// Unix seconds when the play started. Absent for a now-playing update.
    pub listened_at: Option<i64>,
}

fn metadata(listen: &Listen) -> Value {
    let mut info = json!({
        "submission_client": CLIENT_NAME,
        "submission_client_version": env!("CARGO_PKG_VERSION"),
        "origin_url": CLIENT_URL,
    });
    if let Some(duration) = listen.duration_s {
        info["duration_ms"] = json!(duration * 1000);
    }
    let mut track = json!({ "artist_name": listen.artist, "track_name": listen.track, "additional_info": info });
    if let Some(album) = &listen.album {
        track["release_name"] = json!(album);
    }
    track
}

pub struct ListenBrainz {
    client: reqwest::Client,
    base: String,
}

impl ListenBrainz {
    pub fn new(base: impl Into<String>) -> Self {
        Self::with_proxy(base, None)
    }

    pub fn with_proxy(base: impl Into<String>, proxy: Option<reqwest::Proxy>) -> Self {
        let agent = format!("{CLIENT_NAME}/{} ({CLIENT_URL})", env!("CARGO_PKG_VERSION"));
        let mut builder = reqwest::Client::builder().user_agent(agent).timeout(Duration::from_secs(15));
        if let Some(proxy) = proxy {
            builder = builder.proxy(proxy);
        }
        let client = builder.build().expect("static reqwest config is valid");
        Self { client, base: base.into() }
    }

    pub fn official() -> Self {
        Self::new(LISTENBRAINZ_URL)
    }

    /// The account name for a valid token, `None` for an unknown one.
    pub async fn validate_token(&self, token: &str) -> Result<Option<String>, ListenBrainzError> {
        let response = self.client.get(format!("{}validate-token", self.base)).header("Authorization", format!("Token {token}")).send().await?;
        let status = response.status().as_u16();
        if status != 200 {
            return Err(failure(status, response.headers(), Value::Null));
        }
        let body: Value = response.json().await.map_err(|_| ListenBrainzError::Malformed)?;
        if body["valid"].as_bool() != Some(true) {
            return Ok(None);
        }
        body["user_name"].as_str().map(|name| Some(name.to_string())).ok_or(ListenBrainzError::Malformed)
    }

    pub async fn now_playing(&self, token: &str, listen: &Listen) -> Result<(), ListenBrainzError> {
        self.submit(token, "playing_now", &[listen]).await
    }

    pub async fn submit_listens(&self, token: &str, batch: &[Listen]) -> Result<(), ListenBrainzError> {
        if batch.is_empty() || batch.len() > MAX_BATCH {
            return Err(ListenBrainzError::InvalidBatch);
        }
        let listen_type = if batch.len() == 1 { "single" } else { "import" };
        self.submit(token, listen_type, &batch.iter().collect::<Vec<_>>()).await
    }

    async fn submit(&self, token: &str, listen_type: &str, listens: &[&Listen]) -> Result<(), ListenBrainzError> {
        let payload: Vec<Value> = listens
            .iter()
            .map(|listen| match listen.listened_at {
                Some(at) => json!({ "listened_at": at, "track_metadata": metadata(listen) }),
                None => json!({ "track_metadata": metadata(listen) }),
            })
            .collect();
        let body = json!({ "listen_type": listen_type, "payload": payload });
        let response = self
            .client
            .post(format!("{}submit-listens", self.base))
            .header("Authorization", format!("Token {token}"))
            .json(&body)
            .send()
            .await?;
        let status = response.status().as_u16();
        if status == 200 {
            return Ok(());
        }
        let headers = response.headers().clone();
        let reply: Value = response.json().await.unwrap_or(Value::Null);
        Err(failure(status, &headers, reply))
    }
}

fn failure(status: u16, headers: &reqwest::header::HeaderMap, body: Value) -> ListenBrainzError {
    match status {
        401 => ListenBrainzError::Unauthorized,
        400 => ListenBrainzError::Rejected(body["error"].as_str().unwrap_or("bad request").to_string()),
        429 => {
            let wait = headers.get("X-RateLimit-Reset-In").and_then(|v| v.to_str().ok()).and_then(|v| v.parse().ok()).unwrap_or(1);
            ListenBrainzError::RateLimited(wait)
        }
        other => ListenBrainzError::Status(other),
    }
}

impl fmt::Debug for ListenBrainz {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("ListenBrainz").field("base", &self.base).finish()
    }
}
