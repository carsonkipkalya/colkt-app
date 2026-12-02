//! Serialisable domain models for the library.
//!
//! Wire names follow `docs/API.md`: camelCase fields, `snake_case` enum
//! values, and a discriminated `mediaType` union for detail responses.

use serde::{Deserialize, Serialize};

use crate::error::{AppError, ErrorCode};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MediaType {
    Movie,
    TvShow,
    Book,
}

impl MediaType {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Movie => "movie",
            Self::TvShow => "tv_show",
            Self::Book => "book",
        }
    }

    pub(crate) fn from_db(value: &str) -> Result<Self, AppError> {
        match value {
            "movie" => Ok(Self::Movie),
            "tv_show" => Ok(Self::TvShow),
            "book" => Ok(Self::Book),
            _ => {
                log::error!("unrecognised media type stored in database");
                Err(AppError::new(
                    ErrorCode::Internal,
                    "stored media type is not supported",
                ))
            }
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ListSort {
    Title,
    Added,
    Recent,
}

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListQuery {
    pub media_type: Option<MediaType>,
    pub search: Option<String>,
    pub sort: Option<ListSort>,
    pub offset: Option<i64>,
    pub limit: Option<i64>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaItemSummary {
    pub id: String,
    pub media_type: MediaType,
    pub title: String,
    pub poster_uri: Option<String>,
    pub release_year: Option<i32>,
    pub has_local_files: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaItemList {
    pub items: Vec<MediaItemSummary>,
    pub total: i64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MovieStatus {
    WantToWatch,
    Watching,
    Completed,
}

impl MovieStatus {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::WantToWatch => "want_to_watch",
            Self::Watching => "watching",
            Self::Completed => "completed",
        }
    }

    pub(crate) fn from_db(value: &str) -> Result<Self, AppError> {
        match value {
            "want_to_watch" => Ok(Self::WantToWatch),
            "watching" => Ok(Self::Watching),
            "completed" => Ok(Self::Completed),
            _ => Err(invalid_stored_enum("movie status")),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ShowStatus {
    WantToWatch,
    Watching,
    Completed,
}

impl ShowStatus {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::WantToWatch => "want_to_watch",
            Self::Watching => "watching",
            Self::Completed => "completed",
        }
    }

    pub(crate) fn from_db(value: &str) -> Result<Self, AppError> {
        match value {
            "want_to_watch" => Ok(Self::WantToWatch),
            "watching" => Ok(Self::Watching),
            "completed" => Ok(Self::Completed),
            _ => Err(invalid_stored_enum("show status")),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum BookStatus {
    WantToRead,
    Reading,
    Completed,
}

impl BookStatus {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::WantToRead => "want_to_read",
            Self::Reading => "reading",
            Self::Completed => "completed",
        }
    }

    pub(crate) fn from_db(value: &str) -> Result<Self, AppError> {
        match value {
            "want_to_read" => Ok(Self::WantToRead),
            "reading" => Ok(Self::Reading),
            "completed" => Ok(Self::Completed),
            _ => Err(invalid_stored_enum("book status")),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ReadingFormat {
    Physical,
    Digital,
}

impl ReadingFormat {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Physical => "physical",
            Self::Digital => "digital",
        }
    }

    pub(crate) fn from_db(value: &str) -> Result<Self, AppError> {
        match value {
            "physical" => Ok(Self::Physical),
            "digital" => Ok(Self::Digital),
            _ => Err(invalid_stored_enum("reading format")),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum EditionFormat {
    Physical,
    Ebook,
    Pdf,
    Other,
}

impl EditionFormat {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Physical => "physical",
            Self::Ebook => "ebook",
            Self::Pdf => "pdf",
            Self::Other => "other",
        }
    }

    pub(crate) fn from_db(value: &str) -> Result<Self, AppError> {
        match value {
            "physical" => Ok(Self::Physical),
            "ebook" => Ok(Self::Ebook),
            "pdf" => Ok(Self::Pdf),
            "other" => Ok(Self::Other),
            _ => Err(invalid_stored_enum("edition format")),
        }
    }
}

fn invalid_stored_enum(label: &str) -> AppError {
    log::error!("unrecognised {label} stored in database");
    AppError::new(ErrorCode::Internal, "stored library data is not supported")
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MovieTracking {
    pub media_item_id: String,
    pub status: MovieStatus,
    pub playback_seconds: f64,
    pub duration_seconds: Option<f64>,
    pub rating_10: Option<i32>,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ShowTracking {
    pub media_item_id: String,
    pub status: ShowStatus,
    pub rating_10: Option<i32>,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BookTracking {
    pub media_item_id: String,
    pub status: BookStatus,
    pub current_page: Option<i64>,
    pub progress_percent: Option<f64>,
    pub rating_stars: Option<i32>,
    pub format_kind: Option<ReadingFormat>,
    pub preferred_edition_id: Option<String>,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Episode {
    pub id: String,
    pub episode_number: i32,
    pub title: Option<String>,
    pub description: Option<String>,
    pub runtime_seconds: Option<i64>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Season {
    pub id: String,
    pub season_number: i32,
    pub title: Option<String>,
    pub episodes: Vec<Episode>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BookEdition {
    pub id: String,
    pub title: Option<String>,
    pub publisher: Option<String>,
    pub publication_year: Option<i32>,
    pub isbn13: Option<String>,
    pub format: Option<EditionFormat>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ResourceLinkKind {
    Primary,
    Additional,
    Subtitle,
}

impl ResourceLinkKind {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Primary => "primary",
            Self::Additional => "additional",
            Self::Subtitle => "subtitle",
        }
    }

    pub(crate) fn from_db(value: &str) -> Result<Self, AppError> {
        match value {
            "primary" => Ok(Self::Primary),
            "additional" => Ok(Self::Additional),
            "subtitle" => Ok(Self::Subtitle),
            _ => Err(invalid_stored_enum("resource link kind")),
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalResourceSummary {
    pub id: String,
    pub kind: ResourceLinkKind,
    pub display_name: Option<String>,
    pub size_bytes: Option<i64>,
    pub mime_hint: Option<String>,
    pub available: bool,
}

/// Type-specific detail returned by `get_media_item`.
#[derive(Debug, Clone, Serialize)]
#[serde(
    tag = "mediaType",
    rename_all = "snake_case",
    rename_all_fields = "camelCase"
)]
pub enum MediaItemDetail {
    Movie {
        id: String,
        title: String,
        description: Option<String>,
        release_year: Option<i32>,
        poster_uri: Option<String>,
        added_at: String,
        updated_at: String,
        runtime_seconds: Option<i64>,
        tracking: Option<MovieTracking>,
        local_resources: Vec<LocalResourceSummary>,
    },
    TvShow {
        id: String,
        title: String,
        description: Option<String>,
        release_year: Option<i32>,
        poster_uri: Option<String>,
        added_at: String,
        updated_at: String,
        seasons: Vec<Season>,
        tracking: Option<ShowTracking>,
        local_resources: Vec<LocalResourceSummary>,
    },
    Book {
        id: String,
        title: String,
        description: Option<String>,
        release_year: Option<i32>,
        first_published_year: Option<i32>,
        poster_uri: Option<String>,
        added_at: String,
        updated_at: String,
        editions: Vec<BookEdition>,
        tracking: Option<BookTracking>,
        local_resources: Vec<LocalResourceSummary>,
    },
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EpisodeInput {
    pub episode_number: i32,
    pub title: String,
    pub description: Option<String>,
    pub runtime_seconds: Option<i64>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SeasonInput {
    pub season_number: i32,
    pub title: Option<String>,
    pub episodes: Option<Vec<EpisodeInput>>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EditionInput {
    pub title: Option<String>,
    pub publisher: Option<String>,
    pub publication_year: Option<i32>,
    pub isbn13: Option<String>,
    pub format: EditionFormat,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(
    tag = "mediaType",
    rename_all = "snake_case",
    rename_all_fields = "camelCase"
)]
pub enum CreateMediaItemInput {
    Movie {
        title: String,
        description: Option<String>,
        release_year: Option<i32>,
        runtime_seconds: Option<i64>,
    },
    TvShow {
        title: String,
        description: Option<String>,
        release_year: Option<i32>,
        seasons: Option<Vec<SeasonInput>>,
    },
    Book {
        title: String,
        description: Option<String>,
        first_published_year: Option<i32>,
        editions: Option<Vec<EditionInput>>,
    },
}

/// Distinguishes an omitted field from an explicit `null`.
///
/// `None` means the field was absent and must remain unchanged. `Some(None)`
/// means the client sent `null` and the nullable field must be cleared.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Patch<T>(pub Option<Option<T>>);

impl<T> Default for Patch<T> {
    fn default() -> Self {
        Self(None)
    }
}

impl<'de, T: Deserialize<'de>> Deserialize<'de> for Patch<T> {
    fn deserialize<D>(deserializer: D) -> Result<Self, D::Error>
    where
        D: serde::Deserializer<'de>,
    {
        Ok(Self(Some(Option::<T>::deserialize(deserializer)?)))
    }
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateMediaItemInput {
    pub id: String,
    #[serde(default)]
    pub title: Patch<String>,
    #[serde(default)]
    pub description: Patch<String>,
    #[serde(default)]
    pub release_year: Patch<i32>,
    #[serde(default)]
    pub poster_uri: Patch<String>,
    /// Movies only.
    #[serde(default)]
    pub runtime_seconds: Patch<i64>,
    /// Books only. Also updates the entry's release year.
    #[serde(default)]
    pub first_published_year: Patch<i32>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MutationResult {
    pub ok: bool,
}

impl MutationResult {
    pub fn ok() -> Self {
        Self { ok: true }
    }
}
