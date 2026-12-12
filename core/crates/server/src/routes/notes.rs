use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::routing::get;
use axum::{Json, Router};
use nuvo_contracts::{Items, SetNote, TrackNote};
use nuvo_store::{now_ms, notes};

use crate::error::ApiError;
use crate::extract::JsonBody;
use crate::state::AppState;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/v1/me/notes", get(list))
        .route("/v1/tracks/{id}/note", get(read).put(write).delete(remove))
}

async fn list(State(state): State<AppState>) -> Result<Json<Items<TrackNote>>, ApiError> {
    let data = state.data()?;
    Ok(Json(Items { items: data.db.call(notes::list).await? }))
}

async fn read(State(state): State<AppState>, Path(id): Path<String>) -> Result<Json<TrackNote>, ApiError> {
    let data = state.data()?;
    let note = data.db.call(move |c| notes::get(c, &id)).await?;
    Ok(Json(note.ok_or_else(|| ApiError::NotFound("note not found".into()))?))
}

async fn write(State(state): State<AppState>, Path(id): Path<String>, JsonBody(body): JsonBody<SetNote>) -> Result<Json<TrackNote>, ApiError> {
    let data = state.data()?;
    Ok(Json(data.db.call(move |c| notes::set(c, &id, &body, now_ms())).await?))
}

async fn remove(State(state): State<AppState>, Path(id): Path<String>) -> Result<StatusCode, ApiError> {
    let data = state.data()?;
    data.db.call(move |c| notes::delete(c, &id)).await?;
    Ok(StatusCode::NO_CONTENT)
}
