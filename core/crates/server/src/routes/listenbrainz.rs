use axum::extract::State;
use axum::routing::{delete, get, patch};
use axum::{Json, Router};
use nuvo_contracts::{ListenBrainzSettings, ListenBrainzStatus};
use nuvo_listenbrainz::ListenBrainzError;
use nuvo_store::{scrobbles, settings};
use serde_json::{Value, json};

use crate::error::ApiError;
use crate::extract::JsonBody;
use crate::scrobbler;
use crate::state::AppState;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/v1/listenbrainz/status", get(status))
        .route("/v1/listenbrainz/settings", patch(update_settings))
        .route("/v1/listenbrainz/token", delete(disconnect))
}

fn checked(token: &str) -> Result<String, ApiError> {
    let token = token.trim();
    if token.is_empty() || token.len() > 128 || !token.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-') {
        return Err(ApiError::Invalid("the ListenBrainz token is letters, digits and dashes".into()));
    }
    Ok(token.to_string())
}

fn listenbrainz_error(err: ListenBrainzError) -> ApiError {
    match err {
        other if other.is_retryable() => ApiError::Upstream(other.to_string()),
        other => ApiError::Invalid(other.to_string()),
    }
}

async fn status(State(state): State<AppState>) -> Result<Json<ListenBrainzStatus>, ApiError> {
    let data = state.data()?;
    Ok(Json(data.db.call(scrobbler::listenbrainz_status).await?))
}

async fn update_settings(State(state): State<AppState>, JsonBody(body): JsonBody<ListenBrainzSettings>) -> Result<Json<ListenBrainzStatus>, ApiError> {
    let token = body.token.as_deref().map(checked).transpose()?;
    let account = match &token {
        Some(token) => Some(state.listenbrainz.validate_token(token).await.map_err(listenbrainz_error)?.ok_or_else(|| ApiError::Invalid("ListenBrainz does not know this token".into()))?),
        None => None,
    };
    let enabled = body.enabled;
    let data = state.data()?;
    let secrets = data.secrets.clone();
    let status = data
        .db
        .call(move |c| {
            let tx = c.unchecked_transaction()?;
            if let (Some(token), Some(account)) = (token, account) {
                scrobbles::clear_all(&tx, scrobbles::LISTENBRAINZ)?;
                settings::set_secret(&tx, &secrets, settings::LISTENBRAINZ_TOKEN, &json!(token))?;
                settings::set(&tx, settings::LISTENBRAINZ_USER, &json!(account))?;
                settings::set(&tx, settings::LISTENBRAINZ_LAST_ERROR, &Value::Null)?;
            }
            if let Some(enabled) = enabled {
                settings::set(&tx, settings::LISTENBRAINZ_ENABLED, &json!(enabled))?;
            }
            tx.commit()?;
            scrobbler::listenbrainz_status(c)
        })
        .await?;
    scrobbler::spawn_flush(&state);
    Ok(Json(status))
}

async fn disconnect(State(state): State<AppState>) -> Result<Json<ListenBrainzStatus>, ApiError> {
    let data = state.data()?;
    Ok(Json(
        data.db
            .call(|c| {
                let tx = c.unchecked_transaction()?;
                scrobbler::clear_listenbrainz(&tx)?;
                scrobbles::clear_all(&tx, scrobbles::LISTENBRAINZ)?;
                tx.commit()?;
                scrobbler::listenbrainz_status(c)
            })
            .await?,
    ))
}
