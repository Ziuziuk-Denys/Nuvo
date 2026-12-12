use std::time::Duration;

use nuvo_contracts::{LastfmStatus, ListenBrainzStatus};
use nuvo_lastfm::{Credentials, INVALID_PARAMETERS, INVALID_SESSION, LastfmError, MAX_BATCH, Scrobble, TrackInfo};
use nuvo_listenbrainz::{Listen, ListenBrainzError};
use nuvo_store::settings::Secrets;
use nuvo_store::{Connection, StoreError, now_ms, scrobbles, settings, tracks};
use serde_json::{Value, json};

use crate::error::ApiError;
use crate::state::{AppState, Unlocked};

const FLUSH_EVERY: Duration = Duration::from_secs(60);

pub fn text(conn: &Connection, key: &str) -> Result<Option<String>, StoreError> {
    Ok(settings::get(conn, key)?.and_then(|v| v.as_str().map(str::to_string)))
}

pub fn secret_text(conn: &Connection, secrets: &Secrets, key: &str) -> Result<Option<String>, StoreError> {
    Ok(settings::get_secret(conn, secrets, key)?.and_then(|v| v.as_str().map(str::to_string)))
}

pub fn credentials(conn: &Connection, secrets: &Secrets) -> Result<Option<Credentials>, StoreError> {
    Ok(match (text(conn, settings::LASTFM_API_KEY)?, secret_text(conn, secrets, settings::LASTFM_API_SECRET)?) {
        (Some(api_key), Some(api_secret)) => Some(Credentials { api_key, api_secret }),
        _ => None,
    })
}

pub fn status(conn: &Connection) -> Result<LastfmStatus, StoreError> {
    Ok(LastfmStatus {
        has_credentials: text(conn, settings::LASTFM_API_KEY)?.is_some() && text(conn, settings::LASTFM_API_SECRET)?.is_some(),
        connected: text(conn, settings::LASTFM_SESSION_KEY)?.is_some(),
        user: text(conn, settings::LASTFM_USER)?,
        enabled: settings::get(conn, settings::LASTFM_ENABLED)?.and_then(|v| v.as_bool()).unwrap_or(true),
        queued: scrobbles::count(conn, scrobbles::LASTFM)?,
        last_error: text(conn, settings::LASTFM_LAST_ERROR)?,
    })
}

pub fn clear_session(conn: &Connection) -> Result<(), StoreError> {
    settings::set(conn, settings::LASTFM_SESSION_KEY, &Value::Null)?;
    settings::set(conn, settings::LASTFM_USER, &Value::Null)
}

fn account(conn: &Connection, secrets: &Secrets) -> Result<Option<(Credentials, String)>, StoreError> {
    if !scrobbles::active(conn, scrobbles::LASTFM)? {
        return Ok(None);
    }
    Ok(credentials(conn, secrets)?.zip(secret_text(conn, secrets, settings::LASTFM_SESSION_KEY)?))
}

// Clears the session only if it is still the one that failed: a reconnect may have replaced it
pub async fn note_failure(data: &Unlocked, session_key: &str, err: &LastfmError) -> Result<(), ApiError> {
    let message = err.to_string();
    let drop_session = err.is_permanent_auth() || matches!(err, LastfmError::Api { code: INVALID_SESSION, .. });
    let failed_key = session_key.to_string();
    let secrets = data.secrets.clone();
    data.db
        .call(move |c| {
            let tx = c.unchecked_transaction()?;
            if drop_session && secret_text(&tx, &secrets, settings::LASTFM_SESSION_KEY)?.as_deref() == Some(failed_key.as_str()) {
                clear_session(&tx)?;
            }
            settings::set(&tx, settings::LASTFM_LAST_ERROR, &json!(message))?;
            tx.commit()?;
            Ok(())
        })
        .await?;
    Ok(())
}

pub fn listenbrainz_status(conn: &Connection) -> Result<ListenBrainzStatus, StoreError> {
    Ok(ListenBrainzStatus {
        connected: text(conn, settings::LISTENBRAINZ_USER)?.is_some(),
        user: text(conn, settings::LISTENBRAINZ_USER)?,
        enabled: settings::get(conn, settings::LISTENBRAINZ_ENABLED)?.and_then(|v| v.as_bool()).unwrap_or(true),
        queued: scrobbles::count(conn, scrobbles::LISTENBRAINZ)?,
        last_error: text(conn, settings::LISTENBRAINZ_LAST_ERROR)?,
    })
}

pub fn clear_listenbrainz(conn: &Connection) -> Result<(), StoreError> {
    settings::set(conn, settings::LISTENBRAINZ_TOKEN, &Value::Null)?;
    settings::set(conn, settings::LISTENBRAINZ_USER, &Value::Null)
}

fn listenbrainz_token(conn: &Connection, secrets: &Secrets) -> Result<Option<String>, StoreError> {
    if !scrobbles::active(conn, scrobbles::LISTENBRAINZ)? {
        return Ok(None);
    }
    secret_text(conn, secrets, settings::LISTENBRAINZ_TOKEN)
}

async fn note_listenbrainz_failure(data: &Unlocked, token: &str, err: &ListenBrainzError) -> Result<(), ApiError> {
    let message = err.to_string();
    let drop_token = matches!(err, ListenBrainzError::Unauthorized);
    let failed_token = token.to_string();
    let secrets = data.secrets.clone();
    data.db
        .call(move |c| {
            let tx = c.unchecked_transaction()?;
            if drop_token && secret_text(&tx, &secrets, settings::LISTENBRAINZ_TOKEN)?.as_deref() == Some(failed_token.as_str()) {
                clear_listenbrainz(&tx)?;
            }
            settings::set(&tx, settings::LISTENBRAINZ_LAST_ERROR, &json!(message))?;
            tx.commit()?;
            Ok(())
        })
        .await?;
    Ok(())
}

async fn flush_listenbrainz(state: &AppState, now: i64) -> Result<usize, ApiError> {
    let data = state.data()?;
    let mut sent = 0;
    loop {
        let secrets = data.secrets.clone();
        let (token, batch) = data
            .db
            .call(move |c| Ok((listenbrainz_token(c, &secrets)?, scrobbles::due(c, scrobbles::LISTENBRAINZ, now, nuvo_listenbrainz::MAX_BATCH)?)))
            .await?;
        let Some(token) = token else {
            return Ok(sent);
        };
        if batch.is_empty() {
            return Ok(sent);
        }
        let ids: Vec<i64> = batch.iter().map(|q| q.id).collect();
        let plays: Vec<Listen> = batch
            .into_iter()
            .map(|q| Listen { artist: q.artist, track: q.track, album: q.album, duration_s: q.duration_s, listened_at: Some(q.played_at) })
            .collect();
        match state.listenbrainz.submit_listens(&token, &plays).await {
            Ok(()) => {
                sent += ids.len();
                data.db
                    .call(move |c| {
                        scrobbles::remove(c, &ids)?;
                        settings::set(c, settings::LISTENBRAINZ_LAST_ERROR, &Value::Null)
                    })
                    .await?;
            }
            Err(err @ ListenBrainzError::Rejected(_)) => {
                tracing::warn!(%err, dropped = ids.len(), "listenbrainz rejected a batch");
                note_listenbrainz_failure(&data, &token, &err).await?;
                data.db.call(move |c| scrobbles::remove(c, &ids)).await?;
            }
            Err(err @ ListenBrainzError::Unauthorized) => {
                tracing::warn!(%err, "listenbrainz refused the token");
                note_listenbrainz_failure(&data, &token, &err).await?;
                return Ok(sent);
            }
            Err(err) => {
                tracing::warn!(%err, "listenbrainz submit failed, will retry");
                note_listenbrainz_failure(&data, &token, &err).await?;
                data.db.call(move |c| scrobbles::defer(c, &ids, now)).await?;
                return Ok(sent);
            }
        }
    }
}

pub async fn flush(state: &AppState, now: i64) -> Result<usize, ApiError> {
    let _in_flight = state.scrobble_lock.lock().await;
    let lastfm = flush_lastfm(state, now).await;
    let listenbrainz = flush_listenbrainz(state, now).await;
    Ok(lastfm? + listenbrainz?)
}

async fn flush_lastfm(state: &AppState, now: i64) -> Result<usize, ApiError> {
    let data = state.data()?;
    let mut sent = 0;
    loop {
        let secrets = data.secrets.clone();
        let (account, batch) = data
            .db
            .call(move |c| {
                // Last.fm refuses plays older than 14 days, so they are not worth keeping.
                scrobbles::drop_old(c, now)?;
                Ok((account(c, &secrets)?, scrobbles::due(c, scrobbles::LASTFM, now, MAX_BATCH)?))
            })
            .await?;
        let Some((creds, session_key)) = account else {
            return Ok(sent);
        };
        if batch.is_empty() {
            return Ok(sent);
        }
        let ids: Vec<i64> = batch.iter().map(|q| q.id).collect();
        let plays: Vec<Scrobble> = batch
            .into_iter()
            .map(|q| Scrobble {
                track: TrackInfo { artist: q.artist, track: q.track, album: q.album, duration_s: q.duration_s },
                timestamp: q.played_at,
            })
            .collect();
        // Delivery is at-least-once: a crash between Last.fm accepting a batch and the delete resends it.
        match state.lastfm.scrobble(&creds, &session_key, &plays).await {
            Ok((_, ignored)) => {
                // Ignored plays (bad metadata, too old) will never be taken later, so they leave the queue too.
                sent += ids.len().saturating_sub(usize::try_from(ignored).unwrap_or(0));
                data.db
                    .call(move |c| {
                        scrobbles::remove(c, &ids)?;
                        settings::set(c, settings::LASTFM_LAST_ERROR, &Value::Null)
                    })
                    .await?;
            }
            // Last.fm rejected the content of the batch; sending it again cannot succeed.
            Err(err @ LastfmError::Api { code: INVALID_PARAMETERS, .. }) => {
                tracing::warn!(%err, dropped = ids.len(), "last.fm rejected a scrobble batch");
                note_failure(&data, &session_key, &err).await?;
                data.db.call(move |c| scrobbles::remove(c, &ids)).await?;
            }
            Err(err) if err.is_permanent_auth() || matches!(err, LastfmError::Api { code: INVALID_SESSION, .. }) => {
                tracing::warn!(%err, "last.fm refused the session or credentials");
                note_failure(&data, &session_key, &err).await?;
                return Ok(sent);
            }
            Err(err) => {
                tracing::warn!(%err, retryable = err.is_retryable(), "scrobble failed, will retry");
                note_failure(&data, &session_key, &err).await?;
                data.db.call(move |c| scrobbles::defer(c, &ids, now)).await?;
                return Ok(sent);
            }
        }
    }
}

pub fn spawn_flush(state: &AppState) {
    let state = state.clone();
    tokio::spawn(async move {
        if let Err(err) = flush(&state, now_ms()).await {
            tracing::warn!(?err, "scrobble flush failed");
        }
    });
}

pub fn spawn_timer(state: AppState) {
    tokio::spawn(async move {
        loop {
            tokio::time::sleep(FLUSH_EVERY).await;
            if !state.is_locked()
                && let Err(err) = flush(&state, now_ms()).await
            {
                tracing::warn!(?err, "scrobble flush failed");
            }
        }
    });
}

pub async fn now_playing(state: &AppState, track_id: String, snapshot: Option<Value>) -> Result<(), ApiError> {
    let data = state.data()?;
    let secrets = data.secrets.clone();
    let found = data
        .db
        .call(move |c| {
            let lastfm = account(c, &secrets)?;
            let listenbrainz = listenbrainz_token(c, &secrets)?;
            if lastfm.is_none() && listenbrainz.is_none() {
                return Ok(None);
            }
            tracks::ensure(c, &track_id, snapshot.as_ref(), now_ms())?;
            Ok(scrobbles::track_meta(c, &track_id)?.map(|meta| (lastfm, listenbrainz, meta)))
        })
        .await?;
    let Some((lastfm, listenbrainz, meta)) = found else {
        return Ok(());
    };
    if meta.artist.trim().is_empty() || meta.title.trim().is_empty() {
        return Ok(());
    }
    let track = TrackInfo {
        artist: meta.artist,
        track: meta.title,
        album: meta.album,
        duration_s: (meta.duration_ms > 0).then_some(meta.duration_ms / 1000),
    };
    if let Some((creds, session_key)) = lastfm
        && let Err(err) = state.lastfm.now_playing(&creds, &session_key, &track).await
    {
        tracing::warn!(%err, "now playing update failed");
        note_failure(&data, &session_key, &err).await?;
    }
    if let Some(token) = listenbrainz {
        let listen = Listen { artist: track.artist, track: track.track, album: track.album, duration_s: track.duration_s, listened_at: None };
        if let Err(err) = state.listenbrainz.now_playing(&token, &listen).await {
            tracing::warn!(%err, "listenbrainz now playing update failed");
            note_listenbrainz_failure(&data, &token, &err).await?;
        }
    }
    Ok(())
}
