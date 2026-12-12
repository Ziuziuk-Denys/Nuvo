use nuvo_contracts::{SetNote, TrackNote};
use rusqlite::{Connection, OptionalExtension, Row, params};

use crate::{StoreError, tracks};

pub const MAX_NOTE_CHARS: usize = 2000;

fn note_from_row(row: &Row) -> rusqlite::Result<TrackNote> {
    Ok(TrackNote { track_id: row.get("track_id")?, body: row.get("body")? })
}

pub fn get(conn: &Connection, track_id: &str) -> Result<Option<TrackNote>, StoreError> {
    Ok(conn
        .query_row("SELECT * FROM track_notes WHERE track_id = ?1", [track_id], note_from_row)
        .optional()?)
}

pub fn list(conn: &Connection) -> Result<Vec<TrackNote>, StoreError> {
    let mut stmt = conn.prepare("SELECT * FROM track_notes ORDER BY updated_at DESC, track_id")?;
    Ok(stmt.query_map([], note_from_row)?.collect::<Result<_, _>>()?)
}

pub fn set(conn: &Connection, track_id: &str, input: &SetNote, now: i64) -> Result<TrackNote, StoreError> {
    let body = input.body.trim();
    if body.is_empty() || body.chars().count() > MAX_NOTE_CHARS {
        return Err(StoreError::Invalid(format!("a note must hold 1 to {MAX_NOTE_CHARS} characters")));
    }
    let tx = conn.unchecked_transaction()?;
    tracks::ensure(&tx, track_id, input.track.as_ref(), now)?;
    tx.execute(
        "INSERT INTO track_notes (track_id, body, updated_at) VALUES (?1, ?2, ?3)
         ON CONFLICT(track_id) DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at",
        params![track_id, body, now],
    )?;
    tx.commit()?;
    Ok(TrackNote { track_id: track_id.to_string(), body: body.to_string() })
}

pub fn delete(conn: &Connection, track_id: &str) -> Result<(), StoreError> {
    conn.execute("DELETE FROM track_notes WHERE track_id = ?1", [track_id])?;
    Ok(())
}
