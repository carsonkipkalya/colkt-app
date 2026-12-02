//! Serialisable models for local resources and their library links.
//!
//! Raw platform identifiers (filesystem paths or content URIs) stay in the
//! backend. The frontend receives opaque resource ids and display metadata only.

use serde::{Deserialize, Serialize};

use crate::error::{AppError, ErrorCode};
use crate::library::models::{MediaType, ResourceLinkKind};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PlatformKind {
    FilePath,
    ContentUri,
}

impl PlatformKind {
    pub(crate) fn from_db(value: &str) -> Result<Self, AppError> {
        match value {
            "file_path" => Ok(Self::FilePath),
            "content_uri" => Ok(Self::ContentUri),
            _ => {
                log::error!("unrecognised local resource platform kind stored in database");
                Err(AppError::new(
                    ErrorCode::Internal,
                    "stored local resource data is not supported",
                ))
            }
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalResourceLink {
    pub id: String,
    pub media_item_id: String,
    pub media_title: String,
    pub media_type: MediaType,
    pub kind: ResourceLinkKind,
    pub subtitle_language: Option<String>,
    pub confirmed_at: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalResource {
    pub id: String,
    pub platform_kind: PlatformKind,
    pub display_name: Option<String>,
    pub size_bytes: Option<i64>,
    pub mime_hint: Option<String>,
    pub available: bool,
    pub last_seen_at: Option<String>,
    pub created_at: String,
    pub links: Vec<LocalResourceLink>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalResourceList {
    pub items: Vec<LocalResource>,
    pub total: i64,
}

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalResourceQuery {
    pub offset: Option<i64>,
    pub limit: Option<i64>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LinkResourceInput {
    pub resource_id: String,
    pub media_item_id: String,
    pub kind: Option<ResourceLinkKind>,
    pub subtitle_language: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UnlinkResourceInput {
    pub resource_id: String,
    pub media_item_id: String,
    pub kind: ResourceLinkKind,
}
