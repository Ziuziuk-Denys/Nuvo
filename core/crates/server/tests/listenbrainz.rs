mod common;

use std::sync::{Arc, Mutex};

use axum::http::{HeaderMap, StatusCode};
use axum::routing::{get, post};
use axum::{Json, Router};
use nuvo_contracts::RecordPlaybackEvent;
use nuvo_crypto::MemoryKeyStore;
use nuvo_server::scrobbler;
use nuvo_store::{events, scrobbles, settings};
use serde_json::{Value, json};

const NOW: i64 = 1_700_000_000_000;

type Calls = Arc<Mutex<Vec<(String, Value)>>>;

async fn mock() -> (String, Calls) {
    let calls: Calls = Arc::default();
    let seen = calls.clone();
    let app = Router::new()
        .route(
            "/1/validate-token",
            get(|headers: HeaderMap| async move {
                match headers.get("authorization").and_then(|v| v.to_str().ok()) {
                    Some("Token good-token") => Json(json!({"code": 200, "valid": true, "user_name": "owner"})),
                    _ => Json(json!({"code": 200, "valid": false})),
                }
            }),
        )
        .route(
            "/1/submit-listens",
            post(move |headers: HeaderMap, Json(body): Json<Value>| {
                let seen = seen.clone();
                async move {
                    let token = headers.get("authorization").and_then(|v| v.to_str().ok()).unwrap_or_default().to_string();
                    seen.lock().unwrap().push((token.clone(), body));
                    match token.as_str() {
                        "Token good-token" => (StatusCode::OK, Json(json!({"status": "ok"}))),
                        "Token down" => (StatusCode::SERVICE_UNAVAILABLE, Json(json!({}))),
                        _ => (StatusCode::UNAUTHORIZED, Json(json!({"code": 401}))),
                    }
                }
            }),
        );
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
    (format!("http://{addr}/1/"), calls)
}

async fn core_with_mock() -> (common::TestCore, Calls) {
    let (url, calls) = mock().await;
    let core = common::boot_config(tempfile::tempdir().unwrap(), MemoryKeyStore::default(), |config| config.listenbrainz_url = url);
    (core, calls)
}

async fn record_plays(core: &common::TestCore, count: i64) {
    let db = core.state.data().unwrap().db;
    db.call(move |c| {
        for n in 0..count {
            let event: RecordPlaybackEvent = serde_json::from_value(json!({
                "listeningSessionId": "s", "trackId": format!("t{n}"), "playedDurationMs": 200000, "trackDurationMs": 200000,
                "completed": true, "startedAt": NOW + n * 1000,
                "trackSnapshot": {"id": format!("t{n}"), "title": format!("Song {n}"), "artists": [{"id": "a", "name": "Artist"}], "durationMs": 200000}
            }))
            .unwrap();
            assert!(events::record(c, &event, NOW)?.queued);
        }
        Ok(())
    })
    .await
    .unwrap();
}

async fn status(core: &common::TestCore) -> Value {
    common::call(&core.app, "GET", "/v1/listenbrainz/status", None).await.1
}

// Connecting over HTTP starts a background flush that would race the explicit flush calls
async fn connect_quietly(core: &common::TestCore, token: &'static str) {
    let secrets = core.state.data().unwrap().secrets.clone();
    core.state
        .data()
        .unwrap()
        .db
        .call(move |c| {
            settings::set_secret(c, &secrets, settings::LISTENBRAINZ_TOKEN, &json!(token))?;
            settings::set(c, settings::LISTENBRAINZ_USER, &json!("owner"))
        })
        .await
        .unwrap();
}

#[tokio::test]
async fn a_token_is_checked_before_it_is_kept_and_disconnecting_forgets_it() {
    let (core, _) = core_with_mock().await;
    assert_eq!(status(&core).await, json!({"connected": false, "user": null, "enabled": true, "queued": 0, "lastError": null}));
    let (code, _) = common::call(&core.app, "PATCH", "/v1/listenbrainz/settings", Some(json!({"token": "unknown-token"}))).await;
    assert_ne!(code, StatusCode::OK, "an unknown token is refused");
    assert_eq!(status(&core).await["connected"], false);
    let (code, _) = common::call(&core.app, "PATCH", "/v1/listenbrainz/settings", Some(json!({"token": "bad token!"}))).await;
    assert_ne!(code, StatusCode::OK, "a token with odd characters never reaches the service");

    let (code, body) = common::call(&core.app, "PATCH", "/v1/listenbrainz/settings", Some(json!({"token": "good-token"}))).await;
    assert_eq!((code, body["connected"].as_bool(), body["user"].as_str()), (StatusCode::OK, Some(true), Some("owner")));
    assert!(!body.to_string().contains("good-token"), "the token never comes back");
    let (_, body) = common::call(&core.app, "DELETE", "/v1/listenbrainz/token", None).await;
    assert_eq!((body["connected"].as_bool(), body["user"].is_null()), (Some(false), true));
}

#[tokio::test]
async fn plays_are_sent_in_a_batch_and_leave_the_queue() {
    let (core, calls) = core_with_mock().await;
    connect_quietly(&core, "good-token").await;
    record_plays(&core, 3).await;
    assert_eq!(status(&core).await["queued"], 3);
    assert_eq!(scrobbler::flush(&core.state, NOW).await.unwrap(), 3);
    {
        let calls = calls.lock().unwrap();
        assert_eq!(calls.len(), 1);
        assert_eq!(calls[0].0, "Token good-token");
        assert_eq!(calls[0].1["listen_type"], "import");
        assert_eq!(calls[0].1["payload"].as_array().unwrap().len(), 3);
    }
    assert_eq!(status(&core).await["queued"], 0);
}

#[tokio::test]
async fn a_service_that_is_down_keeps_the_plays_and_backs_off() {
    let (core, _) = core_with_mock().await;
    connect_quietly(&core, "down").await;
    record_plays(&core, 2).await;
    assert_eq!(scrobbler::flush(&core.state, NOW).await.unwrap(), 0);
    let state = status(&core).await;
    assert_eq!(state["queued"], 2);
    assert!(state["lastError"].as_str().unwrap().contains("503"));
    assert_eq!(scrobbler::flush(&core.state, NOW).await.unwrap(), 0, "the retry waits for its back-off");
}

#[tokio::test]
async fn a_revoked_token_disconnects_but_keeps_the_queue_for_a_reconnect() {
    let (core, _) = core_with_mock().await;
    connect_quietly(&core, "revoked").await;
    record_plays(&core, 2).await;
    scrobbler::flush(&core.state, NOW).await.unwrap();
    let state = status(&core).await;
    assert_eq!((state["connected"].as_bool(), state["queued"].as_i64()), (Some(false), Some(2)));
    assert!(state["lastError"].is_string());
}

#[tokio::test]
async fn listenbrainz_and_last_fm_queues_do_not_share_a_fate() {
    let (core, calls) = core_with_mock().await;
    connect_quietly(&core, "good-token").await;
    core.state
        .data()
        .unwrap()
        .db
        .call(|c| settings::set(c, settings::LASTFM_SESSION_KEY, &json!("sk-lastfm")))
        .await
        .unwrap();
    record_plays(&core, 2).await;
    let counts = core
        .state
        .data()
        .unwrap()
        .db
        .call(|c| Ok((scrobbles::count(c, scrobbles::LASTFM)?, scrobbles::count(c, scrobbles::LISTENBRAINZ)?)))
        .await
        .unwrap();
    assert_eq!(counts, (2, 2));
    // Last.fm points at a closed port here and fails; ListenBrainz still delivers
    let _ = scrobbler::flush(&core.state, NOW).await;
    let delivered = calls.lock().unwrap().len();
    assert_eq!(delivered, 1);
    assert_eq!(status(&core).await["queued"], 0);
}
