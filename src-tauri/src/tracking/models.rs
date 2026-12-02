//! Serialisable models for tracking commands.

use serde::{Deserialize, Serialize};

use crate::library::models::{BookStatus, MovieStatus, Patch, ReadingFormat, ShowStatus};

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MovieTrackingPatch {
    pub media_item_id: String,
    pub status: Option<MovieStatus>,
    pub playback_seconds: Option<f64>,
    #[serde(default)]
    pub duration_seconds: Patch<f64>,
    #[serde(default)]
    pub rating_10: Patch<i32>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ShowTrackingPatch {
    pub media_item_id: String,
    pub status: Option<ShowStatus>,
    #[serde(default)]
    pub rating_10: Patch<i32>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BookTrackingPatch {
    pub media_item_id: String,
    pub status: Option<BookStatus>,
    #[serde(default)]
    pub current_page: Patch<i64>,
    #[serde(default)]
    pub progress_percent: Patch<f64>,
    #[serde(default)]
    pub rating_stars: Patch<i32>,
    #[serde(default)]
    pub format_kind: Patch<ReadingFormat>,
    #[serde(default)]
    pub preferred_edition_id: Patch<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EpisodeTrackingPatch {
    pub episode_id: String,
    pub watched: Option<bool>,
    pub playback_seconds: Option<f64>,
    #[serde(default)]
    pub duration_seconds: Patch<f64>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EpisodeTracking {
    pub episode_id: String,
    pub watched: bool,
    pub watched_at: Option<String>,
    pub playback_seconds: f64,
    pub duration_seconds: Option<f64>,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ShowProgress {
    pub watched: i64,
    pub total: i64,
    pub next_episode_id: Option<String>,
    pub next_season_number: Option<i32>,
    pub next_episode_number: Option<i32>,
}

/// A library entry joined with its type-specific tracking row.
#[derive(Debug, Clone, Serialize)]
#[serde(
    tag = "mediaType",
    rename_all = "snake_case",
    rename_all_fields = "camelCase"
)]
pub enum TrackedItem {
    Movie {
        id: String,
        title: String,
        poster_uri: Option<String>,
        release_year: Option<i32>,
        has_local_files: bool,
        status: MovieStatus,
        playback_seconds: f64,
        duration_seconds: Option<f64>,
        rating_10: Option<i32>,
        updated_at: String,
    },
    TvShow {
        id: String,
        title: String,
        poster_uri: Option<String>,
        release_year: Option<i32>,
        has_local_files: bool,
        status: ShowStatus,
        rating_10: Option<i32>,
        watched_episodes: i64,
        total_episodes: i64,
        next_episode_id: Option<String>,
        next_season_number: Option<i32>,
        next_episode_number: Option<i32>,
        updated_at: String,
    },
    Book {
        id: String,
        title: String,
        poster_uri: Option<String>,
        release_year: Option<i32>,
        has_local_files: bool,
        status: BookStatus,
        current_page: Option<i64>,
        progress_percent: Option<f64>,
        rating_stars: Option<i32>,
        format_kind: Option<ReadingFormat>,
        preferred_edition_id: Option<String>,
        updated_at: String,
    },
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TrackedItemList {
    pub items: Vec<TrackedItem>,
}
