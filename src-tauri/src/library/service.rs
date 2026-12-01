use std::collections::HashSet;

use rusqlite::{Connection, Transaction};

use crate::error::{AppError, ErrorCode};

use super::{
    ids::new_id,
    models::{
        CreateMediaItemInput, EpisodeInput, ListQuery, MediaItemDetail, MediaItemList, MediaType,
        MutationResult, SeasonInput, UpdateMediaItemInput,
    },
    repository,
};

const MAX_ID_LENGTH: usize = 200;
const MAX_TITLE_LENGTH: usize = 500;
const MAX_DESCRIPTION_LENGTH: usize = 10_000;
const MAX_SEARCH_LENGTH: usize = 200;
const MAX_TEXT_LENGTH: usize = 2_000;
const MAX_URI_LENGTH: usize = 2_048;
const MAX_SEASON_NUMBER: i32 = 1_000;
const MAX_EPISODE_NUMBER: i32 = 10_000;
const DEFAULT_PAGE_SIZE: i64 = 100;
const MAX_PAGE_SIZE: i64 = 200;

pub fn list(conn: &Connection, query: Option<ListQuery>) -> Result<MediaItemList, AppError> {
    let query = query.unwrap_or_default();
    let offset = query.offset.unwrap_or(0);
    if offset < 0 {
        return Err(invalid_input("Offset cannot be negative"));
    }

    let limit = query.limit.unwrap_or(DEFAULT_PAGE_SIZE);
    if !(1..=MAX_PAGE_SIZE).contains(&limit) {
        return Err(invalid_input(format!(
            "Limit must be between 1 and {MAX_PAGE_SIZE}"
        )));
    }

    if let Some(search) = &query.search
        && search.trim().chars().count() > MAX_SEARCH_LENGTH
    {
        return Err(invalid_input("Search text is too long"));
    }

    repository::list(conn, &query, offset, limit)
}

pub fn get(conn: &Connection, id: &str) -> Result<MediaItemDetail, AppError> {
    validate_id(id)?;
    repository::get_detail(conn, id)
}

pub fn create(
    conn: &mut Connection,
    input: CreateMediaItemInput,
) -> Result<MediaItemDetail, AppError> {
    match input {
        CreateMediaItemInput::Movie {
            title,
            description,
            release_year,
            runtime_seconds,
        } => {
            let title = required_text(&title, "Title", MAX_TITLE_LENGTH)?;
            let description = optional_text(
                description.as_deref(),
                "Description",
                MAX_DESCRIPTION_LENGTH,
            )?;
            validate_optional_year(release_year, "Release year")?;
            if let Some(runtime) = runtime_seconds {
                validate_nonnegative(runtime, "Runtime")?;
            }

            let tx = conn.transaction()?;
            let timestamp = repository::now(&tx)?;
            let id = new_id("med");
            repository::insert_media_item(
                &tx,
                &id,
                MediaType::Movie,
                &title,
                description.as_deref(),
                release_year,
                None,
                &timestamp,
            )?;
            repository::insert_movie(&tx, &id, runtime_seconds)?;
            repository::insert_movie_tracking(&tx, &id, &timestamp)?;
            finish(tx, &id)
        }
        CreateMediaItemInput::TvShow {
            title,
            description,
            release_year,
            seasons,
        } => {
            let title = required_text(&title, "Title", MAX_TITLE_LENGTH)?;
            let description = optional_text(
                description.as_deref(),
                "Description",
                MAX_DESCRIPTION_LENGTH,
            )?;
            validate_optional_year(release_year, "Release year")?;
            let seasons = seasons.unwrap_or_default();
            validate_seasons(&seasons)?;

            let tx = conn.transaction()?;
            let timestamp = repository::now(&tx)?;
            let id = new_id("med");
            repository::insert_media_item(
                &tx,
                &id,
                MediaType::TvShow,
                &title,
                description.as_deref(),
                release_year,
                None,
                &timestamp,
            )?;
            repository::insert_tv_show(&tx, &id)?;
            repository::insert_show_tracking(&tx, &id, &timestamp)?;

            for season in seasons {
                let season_id = new_id("season");
                let season_title =
                    optional_text(season.title.as_deref(), "Season title", MAX_TEXT_LENGTH)?;
                repository::insert_season(
                    &tx,
                    &season_id,
                    &id,
                    season.season_number,
                    season_title.as_deref(),
                )?;

                for episode in season.episodes.unwrap_or_default() {
                    insert_episode(&tx, &season_id, episode)?;
                }
            }

            finish(tx, &id)
        }
        CreateMediaItemInput::Book {
            title,
            description,
            first_published_year,
            editions,
        } => {
            let title = required_text(&title, "Title", MAX_TITLE_LENGTH)?;
            let description = optional_text(
                description.as_deref(),
                "Description",
                MAX_DESCRIPTION_LENGTH,
            )?;
            validate_optional_year(first_published_year, "First published year")?;
            let editions = editions.unwrap_or_default();
            for edition in &editions {
                validate_optional_year(edition.publication_year, "Publication year")?;
                optional_text(edition.title.as_deref(), "Edition title", MAX_TEXT_LENGTH)?;
                optional_text(edition.publisher.as_deref(), "Publisher", MAX_TEXT_LENGTH)?;
                optional_text(edition.isbn13.as_deref(), "ISBN", 32)?;
            }

            let tx = conn.transaction()?;
            let timestamp = repository::now(&tx)?;
            let id = new_id("med");
            repository::insert_media_item(
                &tx,
                &id,
                MediaType::Book,
                &title,
                description.as_deref(),
                first_published_year,
                None,
                &timestamp,
            )?;
            repository::insert_book_work(&tx, &id, first_published_year)?;
            repository::insert_book_tracking(&tx, &id, &timestamp)?;

            for edition in editions {
                let edition_id = new_id("edition");
                let edition_title =
                    optional_text(edition.title.as_deref(), "Edition title", MAX_TEXT_LENGTH)?;
                let publisher =
                    optional_text(edition.publisher.as_deref(), "Publisher", MAX_TEXT_LENGTH)?;
                let isbn = optional_text(edition.isbn13.as_deref(), "ISBN", 32)?;
                repository::insert_book_edition(
                    &tx,
                    &edition_id,
                    &id,
                    edition_title.as_deref(),
                    publisher.as_deref(),
                    edition.publication_year,
                    isbn.as_deref(),
                    edition.format,
                )?;
            }

            finish(tx, &id)
        }
    }
}

pub fn update(
    conn: &mut Connection,
    input: UpdateMediaItemInput,
) -> Result<MediaItemDetail, AppError> {
    let id = input.id.clone();
    validate_id(&id)?;

    let tx = conn.transaction()?;
    let current = repository::load_common(&tx, &id)?;

    let title = match input.title.0 {
        None => current.title,
        Some(None) => return Err(invalid_input("Title cannot be cleared")),
        Some(Some(value)) => required_text(&value, "Title", MAX_TITLE_LENGTH)?,
    };

    let description = match input.description.0 {
        None => current.description,
        Some(None) => None,
        Some(Some(value)) => optional_text(Some(&value), "Description", MAX_DESCRIPTION_LENGTH)?,
    };

    let mut release_year = current.release_year;
    if let Some(patch) = input.release_year.0 {
        release_year = match patch {
            Some(year) => {
                validate_year(year, "Release year")?;
                Some(year)
            }
            None => None,
        };
    }

    let poster_uri = match input.poster_uri.0 {
        None => current.poster_uri,
        Some(None) => None,
        Some(Some(value)) => optional_text(Some(&value), "Poster URI", MAX_URI_LENGTH)?,
    };

    match current.media_type {
        MediaType::Movie => {
            if input.first_published_year.0.is_some() {
                return Err(invalid_input("First published year applies only to books"));
            }
            if let Some(patch) = input.runtime_seconds.0 {
                if let Some(runtime) = patch {
                    validate_nonnegative(runtime, "Runtime")?;
                }
                repository::update_movie_runtime(&tx, &id, patch)?;
            }
        }
        MediaType::TvShow => {
            if input.runtime_seconds.0.is_some() {
                return Err(invalid_input("Runtime applies only to movies"));
            }
            if input.first_published_year.0.is_some() {
                return Err(invalid_input("First published year applies only to books"));
            }
        }
        MediaType::Book => {
            if input.runtime_seconds.0.is_some() {
                return Err(invalid_input("Runtime applies only to movies"));
            }
            if let Some(patch) = input.first_published_year.0 {
                let value = match patch {
                    Some(year) => {
                        validate_year(year, "First published year")?;
                        Some(year)
                    }
                    None => None,
                };
                release_year = value;
                repository::update_book_first_published(&tx, &id, value)?;
            }
        }
    }

    repository::update_media_item(
        &tx,
        &id,
        &title,
        description.as_deref(),
        release_year,
        poster_uri.as_deref(),
        &repository::now(&tx)?,
    )?;

    finish(tx, &id)
}

pub fn delete(conn: &mut Connection, id: &str) -> Result<MutationResult, AppError> {
    validate_id(id)?;
    let tx = conn.transaction()?;
    repository::delete(&tx, id)?;
    tx.commit()?;
    Ok(MutationResult::ok())
}

fn finish(tx: Transaction<'_>, id: &str) -> Result<MediaItemDetail, AppError> {
    let detail = repository::get_detail(&tx, id)?;
    tx.commit()?;
    Ok(detail)
}

fn insert_episode(
    tx: &Transaction<'_>,
    season_id: &str,
    episode: EpisodeInput,
) -> Result<(), AppError> {
    let title = required_text(&episode.title, "Episode title", MAX_TITLE_LENGTH)?;
    let description = optional_text(
        episode.description.as_deref(),
        "Episode description",
        MAX_DESCRIPTION_LENGTH,
    )?;
    if let Some(runtime) = episode.runtime_seconds {
        validate_nonnegative(runtime, "Episode runtime")?;
    }
    repository::insert_episode(
        tx,
        &new_id("episode"),
        season_id,
        episode.episode_number,
        &title,
        description.as_deref(),
        episode.runtime_seconds,
    )
}

fn validate_seasons(seasons: &[SeasonInput]) -> Result<(), AppError> {
    let mut season_numbers = HashSet::new();
    for season in seasons {
        if !(0..=MAX_SEASON_NUMBER).contains(&season.season_number) {
            return Err(invalid_input(format!(
                "Season number must be between 0 and {MAX_SEASON_NUMBER}"
            )));
        }
        if !season_numbers.insert(season.season_number) {
            return Err(invalid_input("Season numbers must be unique"));
        }
        optional_text(season.title.as_deref(), "Season title", MAX_TEXT_LENGTH)?;

        let mut episode_numbers = HashSet::new();
        for episode in season.episodes.iter().flatten() {
            if !(1..=MAX_EPISODE_NUMBER).contains(&episode.episode_number) {
                return Err(invalid_input(format!(
                    "Episode number must be between 1 and {MAX_EPISODE_NUMBER}"
                )));
            }
            if !episode_numbers.insert(episode.episode_number) {
                return Err(invalid_input(
                    "Episode numbers must be unique within a season",
                ));
            }
            required_text(&episode.title, "Episode title", MAX_TITLE_LENGTH)?;
            optional_text(
                episode.description.as_deref(),
                "Episode description",
                MAX_DESCRIPTION_LENGTH,
            )?;
            if let Some(runtime) = episode.runtime_seconds {
                validate_nonnegative(runtime, "Episode runtime")?;
            }
        }
    }
    Ok(())
}

fn validate_id(id: &str) -> Result<(), AppError> {
    let trimmed = id.trim();
    if trimmed.is_empty() {
        return Err(invalid_input("Library entry id is required"));
    }
    if trimmed.chars().count() > MAX_ID_LENGTH || trimmed.chars().any(char::is_control) {
        return Err(invalid_input("Library entry id is not valid"));
    }
    Ok(())
}

fn required_text(value: &str, field: &str, max: usize) -> Result<String, AppError> {
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Err(invalid_input(format!("{field} is required")));
    }
    if trimmed.chars().count() > max {
        return Err(invalid_input(format!("{field} is too long")));
    }
    if trimmed.chars().any(char::is_control) {
        return Err(invalid_input(format!(
            "{field} contains unsupported characters"
        )));
    }
    Ok(trimmed.to_string())
}

fn optional_text(value: Option<&str>, field: &str, max: usize) -> Result<Option<String>, AppError> {
    let Some(value) = value else {
        return Ok(None);
    };
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Ok(None);
    }
    if trimmed.chars().count() > max {
        return Err(invalid_input(format!("{field} is too long")));
    }
    if trimmed.chars().any(char::is_control) {
        return Err(invalid_input(format!(
            "{field} contains unsupported characters"
        )));
    }
    Ok(Some(trimmed.to_string()))
}

fn validate_optional_year(value: Option<i32>, field: &str) -> Result<(), AppError> {
    if let Some(year) = value {
        validate_year(year, field)?;
    }
    Ok(())
}

fn validate_year(year: i32, field: &str) -> Result<(), AppError> {
    if !(1..=9999).contains(&year) {
        return Err(invalid_input(format!("{field} must be between 1 and 9999")));
    }
    Ok(())
}

fn validate_nonnegative(value: i64, field: &str) -> Result<(), AppError> {
    if value < 0 {
        return Err(invalid_input(format!("{field} cannot be negative")));
    }
    Ok(())
}

fn invalid_input(message: impl Into<String>) -> AppError {
    AppError::new(ErrorCode::InvalidInput, message)
}
