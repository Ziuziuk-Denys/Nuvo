use std::sync::{Arc, Mutex};

use axum::extract::Request;
use axum::http::{HeaderMap, StatusCode};
use axum::response::IntoResponse;
use axum::routing::{get, post};
use axum::{Json, Router};
use nuvo_listenbrainz::{Listen, ListenBrainz, ListenBrainzError, MAX_BATCH};
use serde_json::{Value, json};

fn listen(n: i64) -> Listen {
    Listen { artist: "Velvet Hour".into(), track: format!("Song {n}"), album: Some("Night".into()), duration_s: Some(200), listened_at: Some(1_700_000_000 + n) }
}

type Seen = Arc<Mutex<Vec<(String, Value)>>>;

async fn mock() -> (String, Seen) {
    let seen: Seen = Arc::new(Mutex::new(Vec::new()));
    let log = seen.clone();
    let app = Router::new()
        .route(
            "/1/validate-token",
            get(|headers: HeaderMap| async move {
                match headers.get("authorization").and_then(|v| v.to_str().ok()) {
                    Some("Token good") => Json(json!({"code": 200, "message": "Token valid.", "valid": true, "user_name": "owner"})),
                    _ => Json(json!({"code": 200, "message": "Token invalid.", "valid": false})),
                }
            }),
        )
        .route(
            "/1/submit-listens",
            post(move |headers: HeaderMap, request: Request| {
                let log = log.clone();
                async move {
                    let auth = headers.get("authorization").and_then(|v| v.to_str().ok()).unwrap_or_default().to_string();
                    let agent = headers.get("user-agent").and_then(|v| v.to_str().ok()).unwrap_or_default().to_string();
                    let bytes = axum::body::to_bytes(request.into_body(), 1 << 20).await.unwrap();
                    let body: Value = serde_json::from_slice(&bytes).unwrap();
                    log.lock().unwrap().push((format!("{auth}|{agent}"), body.clone()));
                    match auth.as_str() {
                        "Token good" => (StatusCode::OK, Json(json!({"status": "ok"}))).into_response(),
                        "Token limited" => (StatusCode::TOO_MANY_REQUESTS, [("X-RateLimit-Reset-In", "7")], Json(json!({"code": 429}))).into_response(),
                        "Token broken" => (StatusCode::BAD_REQUEST, Json(json!({"code": 400, "error": "Invalid JSON"}))).into_response(),
                        _ => (StatusCode::UNAUTHORIZED, Json(json!({"code": 401}))).into_response(),
                    }
                }
            }),
        );
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let base = format!("http://{}/1/", listener.local_addr().unwrap());
    tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
    (base, seen)
}

#[tokio::test]
async fn a_known_token_gives_the_user_name_and_an_unknown_one_gives_none() {
    let (base, _) = mock().await;
    let client = ListenBrainz::new(base);
    assert_eq!(client.validate_token("good").await.unwrap(), Some("owner".to_string()));
    assert_eq!(client.validate_token("nope").await.unwrap(), None);
}

#[tokio::test]
async fn a_batch_is_sent_as_an_import_with_the_token_and_a_named_client() {
    let (base, seen) = mock().await;
    let client = ListenBrainz::new(base);
    client.submit_listens("good", &[listen(1), listen(2)]).await.unwrap();
    let (head, body) = seen.lock().unwrap().remove(0);
    assert!(head.starts_with("Token good|Nuvo/"), "{head}");
    assert!(head.contains("github.com/Ziuziuk-Denys/Nuvo"));
    assert_eq!(body["listen_type"], "import");
    assert_eq!(body["payload"].as_array().unwrap().len(), 2);
    let first = &body["payload"][0];
    assert_eq!(first["listened_at"], 1_700_000_001);
    assert_eq!(first["track_metadata"]["artist_name"], "Velvet Hour");
    assert_eq!(first["track_metadata"]["track_name"], "Song 1");
    assert_eq!(first["track_metadata"]["release_name"], "Night");
    assert_eq!(first["track_metadata"]["additional_info"]["duration_ms"], 200_000);
    assert_eq!(first["track_metadata"]["additional_info"]["submission_client"], "Nuvo");
}

#[tokio::test]
async fn one_play_is_single_and_now_playing_has_no_timestamp() {
    let (base, seen) = mock().await;
    let client = ListenBrainz::new(base);
    client.submit_listens("good", &[listen(1)]).await.unwrap();
    let mut playing = listen(2);
    playing.listened_at = None;
    client.now_playing("good", &playing).await.unwrap();
    let calls = seen.lock().unwrap();
    assert_eq!(calls[0].1["listen_type"], "single");
    assert_eq!(calls[1].1["listen_type"], "playing_now");
    assert!(calls[1].1["payload"][0].get("listened_at").is_none());
}

#[tokio::test]
async fn failures_are_told_apart() {
    let (base, _) = mock().await;
    let client = ListenBrainz::new(base);
    let unauthorized = client.submit_listens("stale", &[listen(1)]).await.unwrap_err();
    assert!(matches!(unauthorized, ListenBrainzError::Unauthorized) && !unauthorized.is_retryable());
    let rejected = client.submit_listens("broken", &[listen(1)]).await.unwrap_err();
    assert!(matches!(rejected, ListenBrainzError::Rejected(_)) && !rejected.is_retryable());
    let limited = client.submit_listens("limited", &[listen(1)]).await.unwrap_err();
    assert!(matches!(limited, ListenBrainzError::RateLimited(7)) && limited.is_retryable());
}

#[tokio::test]
async fn an_empty_or_oversized_batch_is_refused_before_any_request() {
    let (base, seen) = mock().await;
    let client = ListenBrainz::new(base);
    assert!(matches!(client.submit_listens("good", &[]).await, Err(ListenBrainzError::InvalidBatch)));
    let many: Vec<Listen> = (0..MAX_BATCH as i64 + 1).map(listen).collect();
    assert!(matches!(client.submit_listens("good", &many).await, Err(ListenBrainzError::InvalidBatch)));
    assert!(seen.lock().unwrap().is_empty());
}
