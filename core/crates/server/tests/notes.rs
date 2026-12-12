mod common;

use axum::http::StatusCode;
use serde_json::json;

#[tokio::test]
async fn note_lifecycle_over_http() {
    let core = common::core();
    let track = json!({"id": "t1", "title": "Song", "artists": [{"id": "a", "name": "Artist"}], "durationMs": 180000});
    let (status, note) = common::call(&core.app, "PUT", "/v1/tracks/t1/note", Some(json!({"body": " first heard on a train ", "track": track}))).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(note, json!({"trackId": "t1", "body": "first heard on a train"}));

    assert_eq!(common::call(&core.app, "GET", "/v1/tracks/t1/note", None).await.1, note);
    assert_eq!(common::call(&core.app, "GET", "/v1/me/notes", None).await.1, json!({"items": [note]}));

    let (status, body) = common::call(&core.app, "PUT", "/v1/tracks/t1/note", Some(json!({"body": "   "}))).await;
    assert_eq!((status, body["code"].as_str()), (StatusCode::BAD_REQUEST, Some("INVALID_INPUT")));
    let (status, _) = common::call(&core.app, "PUT", "/v1/tracks/nope/note", Some(json!({"body": "hi"}))).await;
    assert_eq!(status, StatusCode::NOT_FOUND);

    assert_eq!(common::call(&core.app, "DELETE", "/v1/tracks/t1/note", None).await.0, StatusCode::NO_CONTENT);
    assert_eq!(common::call(&core.app, "GET", "/v1/tracks/t1/note", None).await.0, StatusCode::NOT_FOUND);
    assert_eq!(common::call(&core.app, "GET", "/v1/me/notes", None).await.1, json!({"items": []}));
}
