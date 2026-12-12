mod common;

use nuvo_contracts::{SetNote, TrackNote};
use nuvo_store::{StoreError, notes};

fn text(body: &str) -> SetNote {
    SetNote { body: body.into(), track: None }
}

#[test]
fn notes_are_trimmed_and_validated() {
    let (_dir, conn) = common::open();
    let first = SetNote { body: "  heard it in Lisbon \n".into(), track: Some(common::track("a", "X")) };
    assert_eq!(notes::set(&conn, "a", &first, 1).unwrap(), TrackNote { track_id: "a".into(), body: "heard it in Lisbon".into() });

    for body in ["", "  \n ", &"x".repeat(notes::MAX_NOTE_CHARS + 1)] {
        assert!(matches!(notes::set(&conn, "a", &text(body), 2).unwrap_err(), StoreError::Invalid(_)));
    }
    assert!(notes::set(&conn, "a", &text(&"é".repeat(notes::MAX_NOTE_CHARS)), 3).is_ok(), "the limit counts characters, not bytes");
    assert!(matches!(notes::set(&conn, "unknown", &text("hi"), 4).unwrap_err(), StoreError::NotFound("track")));
}

#[test]
fn list_replace_and_delete() {
    let (_dir, conn) = common::open();
    for (id, at) in [("a", 1), ("b", 2)] {
        let input = SetNote { body: format!("note {id}"), track: Some(common::track(id, "X")) };
        notes::set(&conn, id, &input, at).unwrap();
    }
    notes::set(&conn, "a", &text("changed"), 3).unwrap();
    let all = notes::list(&conn).unwrap();
    assert_eq!(all.iter().map(|n| n.track_id.as_str()).collect::<Vec<_>>(), ["a", "b"]);
    assert_eq!(all[0].body, "changed");

    notes::delete(&conn, "a").unwrap();
    notes::delete(&conn, "a").unwrap();
    assert_eq!(notes::get(&conn, "a").unwrap(), None);
    assert_eq!(notes::list(&conn).unwrap().len(), 1);
}
