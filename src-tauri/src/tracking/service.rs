use rusqlite::Connection;

use crate::error::{AppError, ErrorCode};
use crate::library::models::MediaType;
use crate::library::repository::now;

use super::{
    models::{
        BookTrackingPatch, EpisodeTracking, EpisodeTrackingPatch, MovieTrackingPatch, ShowProgress,
        ShowTrackingPatch, TrackedItemList,
    },
    repository,
};

const MAX_ID_LENGTH: usize = 200;

pub fn list_tracked(conn: &Connection) -> Result<TrackedItemList, AppError> {
    Ok(TrackedItemList {
        items: repository::list_tracked(conn)?,
    })
}

pub fn update_movie(
    conn: &mut Connection,
    input: MovieTrackingPatch,
) -> Result<crate::library::models::MovieTracking, AppError> {
    validate_id(&input.media_item_id)?;
    let tx = conn.transaction()?;
    expect_type(&tx, &input.media_item_id, MediaType::Movie)?;

    let current = repository::movie_tracking(&tx, &input.media_item_id)?
        .ok_or_else(|| AppError::new(ErrorCode::NotFound, "Movie tracking not found"))?;

    let status = input.status.unwrap_or(current.status);
    let playback_seconds = input.playback_seconds.unwrap_or(current.playback_seconds);
    validate_nonnegative(playback_seconds, "Playback position")?;

    let duration_seconds = match input.duration_seconds.0 {
        None => current.duration_seconds,
        Some(value) => value,
    };
    if let Some(value) = duration_seconds {
        validate_nonnegative(value, "Duration")?;
    }

    let rating_10 = match input.rating_10.0 {
        None => current.rating_10,
        Some(value) => value,
    };
    if let Some(value) = rating_10 {
        validate_rating(value, 10, "Rating")?;
    }

    repository::update_movie(
        &tx,
        &input.media_item_id,
        status,
        playback_seconds,
        duration_seconds,
        rating_10,
    )?;
    let updated = repository::movie_tracking(&tx, &input.media_item_id)?
        .ok_or_else(|| AppError::new(ErrorCode::Internal, "Movie tracking was not saved"))?;
    tx.commit()?;
    Ok(updated)
}

pub fn update_show(
    conn: &mut Connection,
    input: ShowTrackingPatch,
) -> Result<crate::library::models::ShowTracking, AppError> {
    validate_id(&input.media_item_id)?;
    let tx = conn.transaction()?;
    expect_type(&tx, &input.media_item_id, MediaType::TvShow)?;

    let current = repository::show_tracking(&tx, &input.media_item_id)?
        .ok_or_else(|| AppError::new(ErrorCode::NotFound, "Show tracking not found"))?;

    let status = input.status.unwrap_or(current.status);
    let rating_10 = match input.rating_10.0 {
        None => current.rating_10,
        Some(value) => value,
    };
    if let Some(value) = rating_10 {
        validate_rating(value, 10, "Rating")?;
    }

    repository::update_show(&tx, &input.media_item_id, status, rating_10)?;
    let updated = repository::show_tracking(&tx, &input.media_item_id)?
        .ok_or_else(|| AppError::new(ErrorCode::Internal, "Show tracking was not saved"))?;
    tx.commit()?;
    Ok(updated)
}

pub fn update_book(
    conn: &mut Connection,
    input: BookTrackingPatch,
) -> Result<crate::library::models::BookTracking, AppError> {
    validate_id(&input.media_item_id)?;
    let tx = conn.transaction()?;
    expect_type(&tx, &input.media_item_id, MediaType::Book)?;

    let current = repository::book_tracking(&tx, &input.media_item_id)?
        .ok_or_else(|| AppError::new(ErrorCode::NotFound, "Book tracking not found"))?;

    let status = input.status.unwrap_or(current.status);

    let current_page = match input.current_page.0 {
        None => current.current_page,
        Some(value) => value,
    };
    if let Some(value) = current_page
        && value < 0
    {
        return Err(invalid_input("Current page cannot be negative"));
    }

    let progress_percent = match input.progress_percent.0 {
        None => current.progress_percent,
        Some(value) => value,
    };
    if let Some(value) = progress_percent
        && (!value.is_finite() || !(0.0..=100.0).contains(&value))
    {
        return Err(invalid_input("Progress must be between 0 and 100"));
    }

    let rating_stars = match input.rating_stars.0 {
        None => current.rating_stars,
        Some(value) => value,
    };
    if let Some(value) = rating_stars {
        validate_rating(value, 5, "Rating")?;
    }

    let format_kind = match input.format_kind.0 {
        None => current.format_kind,
        Some(value) => value,
    };

    let preferred_edition_id = match input.preferred_edition_id.0 {
        None => current.preferred_edition_id,
        Some(value) => value,
    };
    if let Some(edition_id) = &preferred_edition_id {
        validate_id(edition_id)?;
        if !repository::edition_belongs_to_book(&tx, &input.media_item_id, edition_id)? {
            return Err(invalid_input(
                "Preferred edition does not belong to this book",
            ));
        }
    }

    repository::update_book(
        &tx,
        &input.media_item_id,
        status,
        current_page,
        progress_percent,
        rating_stars,
        format_kind,
        preferred_edition_id.as_deref(),
    )?;
    let updated = repository::book_tracking(&tx, &input.media_item_id)?
        .ok_or_else(|| AppError::new(ErrorCode::Internal, "Book tracking was not saved"))?;
    tx.commit()?;
    Ok(updated)
}

pub fn update_episode(
    conn: &mut Connection,
    input: EpisodeTrackingPatch,
) -> Result<EpisodeTracking, AppError> {
    validate_id(&input.episode_id)?;
    let tx = conn.transaction()?;
    if !repository::episode_exists(&tx, &input.episode_id)? {
        return Err(AppError::new(ErrorCode::NotFound, "Episode not found"));
    }

    let current = repository::episode_tracking(&tx, &input.episode_id)?;
    let watched = input.watched.unwrap_or_else(|| {
        current
            .as_ref()
            .map(|tracking| tracking.watched)
            .unwrap_or(false)
    });
    let playback_seconds = input.playback_seconds.unwrap_or_else(|| {
        current
            .as_ref()
            .map(|tracking| tracking.playback_seconds)
            .unwrap_or(0.0)
    });
    validate_nonnegative(playback_seconds, "Playback position")?;

    let duration_seconds = match input.duration_seconds.0 {
        None => current
            .as_ref()
            .and_then(|tracking| tracking.duration_seconds),
        Some(value) => value,
    };
    if let Some(value) = duration_seconds {
        validate_nonnegative(value, "Duration")?;
    }

    let watched_at = match input.watched {
        None => current
            .as_ref()
            .and_then(|tracking| tracking.watched_at.clone()),
        Some(false) => None,
        Some(true) => {
            if current
                .as_ref()
                .is_some_and(|tracking| tracking.watched && tracking.watched_at.is_some())
            {
                current.and_then(|tracking| tracking.watched_at)
            } else {
                Some(now(&tx)?)
            }
        }
    };

    repository::save_episode_tracking(
        &tx,
        &input.episode_id,
        watched,
        watched_at.as_deref(),
        playback_seconds,
        duration_seconds,
    )?;
    let updated = repository::episode_tracking(&tx, &input.episode_id)?
        .ok_or_else(|| AppError::new(ErrorCode::Internal, "Episode tracking was not saved"))?;
    tx.commit()?;
    Ok(updated)
}

pub fn show_progress(conn: &Connection, tv_show_id: &str) -> Result<ShowProgress, AppError> {
    validate_id(tv_show_id)?;
    expect_type(conn, tv_show_id, MediaType::TvShow)?;
    repository::show_progress(conn, tv_show_id)
}

fn expect_type(
    conn: &Connection,
    media_item_id: &str,
    expected: MediaType,
) -> Result<(), AppError> {
    let actual = repository::media_type(conn, media_item_id)?;
    if actual != expected {
        return Err(invalid_input(
            "Tracking command does not match this library entry",
        ));
    }
    Ok(())
}

fn validate_id(id: &str) -> Result<(), AppError> {
    let trimmed = id.trim();
    if trimmed.is_empty() {
        return Err(invalid_input("Identifier is required"));
    }
    if trimmed.chars().count() > MAX_ID_LENGTH || trimmed.chars().any(char::is_control) {
        return Err(invalid_input("Identifier is not valid"));
    }
    Ok(())
}

fn validate_nonnegative(value: f64, field: &str) -> Result<(), AppError> {
    if !value.is_finite() || value < 0.0 {
        return Err(invalid_input(format!("{field} cannot be negative")));
    }
    Ok(())
}

fn validate_rating(value: i32, maximum: i32, field: &str) -> Result<(), AppError> {
    if !(1..=maximum).contains(&value) {
        return Err(invalid_input(format!(
            "{field} must be between 1 and {maximum}"
        )));
    }
    Ok(())
}

fn invalid_input(message: impl Into<String>) -> AppError {
    AppError::new(ErrorCode::InvalidInput, message)
}
