# Project Discovery Report — Colkt

**Generated:** 2026-11-30  
**Project Status:** Early Development (V1)  
**Version:** 0.0.0

> **Historical snapshot.** This report describes the pre-brand codebase as it
> stood on 2026-11-30. The current navigation, visual identity, and screen
> architecture are defined in `docs/APPLICATION_BLUEPRINT.md`; current progress
> is tracked in `docs/DEVELOPMENT_LOG.md`. Sections below that describe the old
> sidebar, blue palette, or disabled navigation are superseded.

---

## Executive Summary

Colkt is a private, offline-first personal media library application for Linux desktop and Android. It enables users to organize movies, TV shows, and books in one centralized library, create custom collections called "crates," track watching and reading progress, and access supported local media within the application.

The project is currently in early development with foundational architecture in place but most user-facing features still under construction.

### Key Characteristics

- **Offline-first:** Core functionality works without internet access
- **Privacy-focused:** User data remains on-device unless explicitly exported
- **No mandatory accounts:** No cloud services, application servers, or online accounts required for V1
- **Non-destructive:** Original media files are never copied, moved, renamed, or deleted
- **Cross-platform:** Linux (Flatpak) and Android (APK) targets

---

## 1. Product Overview

### 1.1 Purpose

Colkt helps users:

1. Organize movies, TV shows, and books in a unified library
2. Create custom collections ("crates") for grouping content
3. Track watching and reading progress across media types
4. Access and play supported local media files within the application
5. Maintain annotations and reading positions for books

### 1.2 Target Users

- Individuals with personal media collections who want local organization
- Users concerned about privacy and data ownership
- People who prefer offline-capable applications
- Linux desktop and Android mobile users

### 1.3 V1 Feature Scope

| Feature | Status |
|---------|--------|
| Library management | In development |
| Crates (collections) | In development |
| Movie tracking | In development |
| TV show tracking (season/episode level) | In development |
| Book tracking | In development |
| Local media linking | In development |
| Video playback (Linux GStreamer / Android Media3) | Provisional |
| EPUB reader (Foliate.js) | Provisional |
| PDF reader (PDF.js) | Provisional |
| Annotations (EPUB/PDF) | In development |
| Metadata providers (optional) | In development |
| App security (passcode lock) | In development |
| Backup and restore | In development |

---

## 2. Technology Stack

### 2.1 Core Technologies

| Area | Technology | Notes |
|------|------------|-------|
| Application Framework | Tauri 2 | Cross-platform desktop/mobile framework |
| Frontend | React + TypeScript | UI component library |
| Frontend Tooling | Vite | Build tool and dev server |
| Styling | CSS Modules + CSS Custom Properties | Component-scoped styles + design tokens |
| Backend | Rust | Native application logic |
| Database | SQLite | Local persistence via `rusqlite` |
| Linux Video | GStreamer | Provisional |
| Android Video | Android Media3 | Provisional |
| EPUB Reader | Foliate.js | Provisional |
| PDF Reader | Mozilla PDF.js | Provisional |
| Linux Distribution | Flatpak | Sandboxed distribution |
| Android Distribution | APK | Direct installation |

### 2.2 Frontend Dependencies

```json
{
  "dependencies": {
    "@tauri-apps/api": "^2.0.0",
    "react": "^19.3.1",
    "react-dom": "^19.3.1"
  },
  "devDependencies": {
    "@eslint/js": "^10.0.1",
    "@tauri-apps/cli": "^2.0.0",
    "@types/node": "^24.19.2",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "@vitejs/plugin-react": "^6.1.2",
    "eslint": "^10.14.0",
    "eslint-plugin-react-hooks": "^7.1.1",
    "eslint-plugin-react-refresh": "^0.5.7",
    "globals": "^17.13.0",
    "typescript": "~6.0.3",
    "typescript-eslint": "^8.72.1",
    "vite": "^8.3.6",
    "vitest": "^5.1.1"
  }
}
```

### 2.3 Backend Dependencies (Key)

- `tauri` — Application framework
- `rusqlite` — SQLite database access
- `serde` / `serde_json` — Serialization
- `log` — Logging
- `tauri-plugin-log` — Tauri logging plugin

---

## 3. Architecture

### 3.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    React Frontend                        │
│  (UI, Navigation, Interaction, Frontend State)          │
│  - App.tsx                                               │
│  - AppLayout.tsx                                         │
│  - AppSidebar.tsx                                        │
│  - CSS Modules + Design Tokens                           │
└─────────────────────┬───────────────────────────────────┘
                      │ Tauri IPC (Commands/Events)
                      ▼
┌─────────────────────────────────────────────────────────┐
│                     Rust Backend                         │
│  (Domain Logic, Database, Filesystem, Platform)         │
│  - commands/  — Tauri command handlers                   │
│  - db/        — SQLite connection and migrations         │
│  - error.rs   — Structured error types                   │
│  - platform/  — Linux/Android-specific adapters          │
└─────────────────────┬───────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────┐
│              SQLite Database + Filesystem                │
│  - colkt.db (application data)                          │
│  - Original media files (never modified)                │
│  - Annotations, tracking, settings                      │
└─────────────────────────────────────────────────────────┘
```

### 3.2 Data Flow

```
React Frontend → Tauri Command → Rust Application Service → Repository → SQLite
                      ▲                                              │
                      └────────────── Events ──────────────────────┘
```

### 3.3 Architectural Rules

1. **Rust owns the database:** Frontend must never access SQLite directly
2. **IPC boundary:** All communication through documented Tauri commands and events
3. **Domain rules in Rust:** React handles presentation, navigation, and frontend state
4. **Input validation:** Backend validates all command inputs
5. **Type consistency:** Frontend and backend types must match across IPC
6. **Platform isolation:** Platform-specific functionality isolated behind interfaces
7. **Engine replaceability:** Video and reader engines must be swappable without changing domain logic

### 3.4 File Access Strategy

| Platform | Approach |
|----------|----------|
| Linux | Rust filesystem operations, portals for file selection |
| Android | Storage Access Framework (SAF), persisted URI permissions |

**Critical:** Android content URIs are not ordinary filesystem paths. Resource resolution and validation happens in Rust, not frontend.

---

## 4. Design System

### 4.1 CSS Custom Properties (Design Tokens)

Defined in `src/styles/tokens.css`:

#### Colors

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `--color-bg` | `#ffffff` | `#16171d` | Main background |
| `--color-bg-subtle` | `#f5f5f7` | `#1e1f26` | Secondary backgrounds |
| `--color-surface` | `#ffffff` | `#22232b` | Card/elevation surfaces |
| `--color-border` | `#e2e2e6` | `#35363f` | Borders and dividers |
| `--color-text` | `#1d1d1f` | `#ececf1` | Primary text |
| `--color-text-muted` | `#6e6e73` | `#9a9aa5` | Secondary text |
| `--color-accent` | `#3a5fcd` | `#8aa4f0` | Links, interactive elements |
| `--color-accent-hover` | `#2f4db3` | `#a3b6f5` | Hover states |
| `--color-danger` | `#c0392b` | — | Error states |

#### Typography

| Token | Value | Usage |
|-------|-------|-------|
| `--font-sans` | `system-ui, 'Segoe UI', Roboto, ...` | Body text |
| `--font-mono` | `ui-monospace, 'SF Mono', Consolas, ...` | Code, technical |
| `--font-size-sm` | `0.8125rem` (13px) | Small text, captions |
| `--font-size-base` | `0.9375rem` (15px) | Body text |
| `--font-size-lg` | `1.125rem` (18px) | Headings |
| `--font-size-xl` | `1.5rem` (24px) | Large headings |

#### Spacing

| Token | Value | Usage |
|-------|-------|-------|
| `--space-1` | `0.25rem` (4px) | Tight spacing |
| `--space-2` | `0.5rem` (8px) | Compact spacing |
| `--space-3` | `0.75rem` (12px) | Standard spacing |
| `--space-4` | `1rem` (16px) | Comfortable spacing |
| `--space-6` | `1.5rem` (24px) | Section spacing |
| `--space-8` | `2rem` (32px) | Large gaps |

#### Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| `--radius-sm` | `4px` | Small elements |
| `--radius-md` | `8px` | Cards, buttons |
| `--radius-lg` | `12px` | Large containers |

### 4.2 CSS Architecture

- **CSS Modules:** Component-scoped styles (`.module.css` files)
- **Global styles:** `src/styles/global.css` for resets and base styles
- **Design tokens:** `src/styles/tokens.css` for shared values
- **No CSS-in-JS:** Pure CSS with Modules for scoping

### 4.3 Current UI Components

| Component | File | Status |
|-----------|------|--------|
| App | `src/app/App.tsx` | Placeholder welcome screen |
| AppLayout | `src/layouts/AppLayout.tsx` | Shell with sidebar + content |
| AppSidebar | `src/components/AppSidebar.tsx` | Navigation (items disabled, labeled "Soon") |

### 4.4 Layout Structure

```
┌─────────────────────────────────────────┐
│ Sidebar (220px) │ Content (flexible)    │
│ - Brand         │ - Page content        │
│ - Navigation    │ - Padding: 24px       │
│                 │                       │
└─────────────────────────────────────────┘
```

**Responsive:** On screens ≤720px, sidebar stacks vertically above content.

---

## 5. Database Schema

### 5.1 Overview

The database consists of **17 tables** organized into logical domains:

| Domain | Tables |
|--------|--------|
| Core | `schema_migrations`, `profile`, `app_security`, `app_setting` |
| Media Items | `media_item`, `movie`, `tv_show`, `season`, `episode`, `book_work`, `book_edition` |
| Identification | `external_identifier` |
| Resources | `local_resource`, `media_resource_link` |
| Collections | `crate`, `crate_membership` |
| Tracking | `movie_tracking`, `show_tracking`, `episode_tracking`, `book_tracking` |
| Annotations | `annotation` |
| Discovery | `watched_folder`, `watched_folder_resource`, `metadata_cache` |
| Search | `media_item_fts` (FTS5 virtual table) |

### 5.2 Key Entities

#### Media Items

```sql
media_item
├── id (PK)
├── media_type ('movie', 'tv_show', 'book')
├── title
├── sort_title
├── description
├── release_year
├── poster_uri
├── added_at, updated_at
```

**Subtypes:**
- `movie` — movie-specific metadata (runtime, rating)
- `tv_show` — series-level metadata
- `season` / `episode` — TV hierarchy
- `book_work` / `book_edition` — FRBR model for books

#### Resources

- **`local_resource`** — Files accessible on device (path/URI, MIME type, size)
- **`media_resource_link`** — Association between library entries and local files

**Critical:** Library entries and local resources are independent. A title can exist without a file, and a file can exist without being in the library. User confirmation is required to link them.

#### Tracking

| Table | Key Fields |
|-------|------------|
| `movie_tracking` | `profile_id`, `media_item_id`, `status`, `progress_percent`, `rating_10`, `rewatch_count` |
| `show_tracking` | `profile_id`, `media_item_id`, `status`, `episodes_watched`, `rating_10` |
| `episode_tracking` | `profile_id`, `episode_id`, `watched`, `rewatch_count` |
| `book_tracking` | `profile_id`, `book_work_id`, `status`, `progress_percent`, `current_page`, `rating_stars` |

#### Annotations

```sql
annotation
├── id (PK)
├── profile_id
├── book_edition_id
├── resource_id (local file)
├── annotation_type ('highlight', 'note', 'bookmark')
├── anchor_type ('epubcfi', 'pdf_page_coords')
├── anchor_data (JSON location info)
├── content (user text)
├── color, created_at, updated_at
```

**Anchoring Strategy:**
- EPUB: Uses `epubcfi` (stable canonical fragment identifiers)
- PDF: Uses page indices + page-relative coordinates (resilient to zoom/rotation)

### 5.3 Foreign Key Policies

| Relationship | Cascade Behavior |
|--------------|------------------|
| `media_item` → subtypes | CASCADE DELETE (subtype cannot exist without parent) |
| `tv_show` → `season` → `episode` | CASCADE DELETE |
| `book_work` → `book_edition` | CASCADE DELETE |
| `crate` → `crate_membership` | CASCADE DELETE (membership removed when crate or item deleted) |
| `local_resource` → `media_resource_link` | CASCADE DELETE |
| Tracking tables | User data preserved; manual cleanup or SET NULL policies |

**Note:** Removing a local file does NOT automatically delete library entries or tracking data.

### 5.4 Security Tables

```sql
app_security
├── id (CONSTRAINT: must be 1)
├── passcode_hash (Argon2id recommended)
├── failed_attempts (throttling)
├── locked_until
└── updated_at
```

**Important:** Passcode protects access but does NOT encrypt the database. Full encryption requires separate ADR.

### 5.5 Search

`media_item_fts` is an FTS5 virtual table for full-text search across titles, descriptions, and metadata.

---

## 6. API Contracts (Tauri IPC)

### 6.1 Communication Model

- **Commands:** Frontend → Backend (request/response)
- **Events:** Backend → Frontend (push notifications)
- **Serialization:** JSON with `camelCase` keys
- **Timestamps:** ISO-8601 UTC strings
- **IDs:** Opaque strings
- **Durations:** Seconds (unless `_ms` suffix)

### 6.2 Error Format

```ts
type AppError = {
  code:
    | "not_found"
    | "invalid_input"
    | "conflict"
    | "unavailable_offline"
    | "engine_error"
    | "permission_denied"
    | "io_error"
    | "locked"
    | "unsupported"
    | "internal";
  message: string;
  details: unknown | null;
}
```

### 6.3 Current Commands

| Command | Args | Result | Status |
|---------|------|--------|--------|
| `ping` | `void` | `{ ok: true }` | Implemented |

**Note:** Only `ping` is currently implemented as a smoke test for the IPC boundary.

### 6.4 Planned Command Categories

1. **App Management** — `get_app_info`, `backup`, `restore`
2. **Profile** — `get_profile`, `update_profile`
3. **Security** — `set_passcode`, `unlock`, `get_lock_status`
4. **Library** — `create_media_item`, `list_library`, `update_media_item`, `delete_media_item`
5. **Resources** — `scan_local_files`, `link_resource`, `unlink_resource`
6. **Crates** — `create_crate`, `add_to_crate`, `remove_from_crate`
7. **Tracking** — `set_progress`, `set_rating`, `get_tracking`
8. **Annotations** — `create_annotation`, `update_annotation`, `delete_annotation`
9. **Metadata** — `fetch_metadata`, `refresh_metadata`
10. **Engines** — `open_player`, `control_playback`, `open_reader`

### 6.5 Frontend IPC Service

```ts
// src/services/ipc.ts
export function invokeCommand<T extends CommandName>(
  command: T,
  args?: CommandContracts[T]['args']
): Promise<CommandContracts[T]['result']>;
```

Type-safe wrapper ensuring command names and argument types match the contract.

---

## 7. Platform Integration

### 7.1 Linux

**Distribution:** Flatpak (sandboxed)

**Key Considerations:**
- Filesystem access through portals or explicit permissions
- GStreamer for video playback
- Filesystem watchers may not always be available
- Must validate playback in packaged builds, not just development

**Target:** Fedora-compatible systems

### 7.2 Android

**Distribution:** APK

**Key Considerations:**
- Scoped storage enforcement
- Storage Access Framework (SAF) for file selection
- Persisted URI permissions for ongoing access
- Content URIs ≠ filesystem paths
- Media3 for video playback
- Audio focus management
- Lifecycle events (pause, resume, process death)
- Screen rotation handling

### 7.3 Shared vs. Platform-Specific

| Functionality | Implementation |
|---------------|----------------|
| Domain logic | Shared (Rust) |
| Database access | Shared (Rust) |
| Filesystem | Platform-specific adapters |
| Video playback | Platform-specific engines |
| Reader rendering | Shared (web engines) |
| Resource resolution | Platform-specific, exposed to shared code |

---

## 8. Security & Privacy

### 8.1 Principles

1. **Offline-first:** No mandatory network access
2. **Data locality:** User data stays on-device
3. **Minimal exposure:** No arbitrary filesystem or SQL access to frontend
4. **Content isolation:** EPUB scripts disabled; imported content sandboxed
5. **Remote resources blocked by default**

### 8.2 App Security

- **Passcode lock:** Protects app access
- **Hashing:** Argon2id preferred for passcode storage
- **Throttling:** Failed attempt limits with lockout
- **No database encryption in V1:** Passcode does not encrypt data

### 8.3 Tauri Security

- **Capability restrictions:** Minimal permissions granted
- **Content Security Policy:** Restricts script sources
- **No shell execution:** Disabled unless explicitly required

### 8.4 Privacy Boundaries

- Scanned filenames and local media info NOT transmitted to metadata providers without explicit permission
- No telemetry in V1
- User data not logged in production

---

## 9. Current Implementation State

### 9.1 Frontend

**Files:**
- `src/main.tsx` — Entry point
- `src/app/App.tsx` — Root component (placeholder welcome screen)
- `src/layouts/AppLayout.tsx` — App shell with sidebar
- `src/components/AppSidebar.tsx` — Navigation (all items disabled with "Soon" labels)
- `src/styles/tokens.css` — Design tokens
- `src/styles/global.css` — Global styles
- `src/types/commands.ts` — IPC type contracts
- `src/types/errors.ts` — Error types
- `src/services/ipc.ts` — IPC invocation wrapper
- `src/services/app.ts` — App service layer
- `src/services/ipc.test.ts` — IPC tests

**Status:**
- ✅ Project scaffolding complete
- ✅ Design system defined
- ✅ IPC infrastructure in place
- ✅ Type-safe command contracts
- ⏳ UI components are placeholders
- ⏳ Navigation non-functional

### 9.2 Backend

**Files:**
- `src-tauri/src/main.rs` — Rust entry point
- `src-tauri/src/lib.rs` — Tauri builder, state management
- `src-tauri/src/commands/app.rs` — App commands (ping)
- `src-tauri/src/commands/mod.rs` — Command module exports
- `src-tauri/src/error.rs` — Error types and conversion
- `src-tauri/src/db/mod.rs` — Database connection management
- `src-tauri/src/db/migrations.rs` — Migration system
- `src-tauri/src/db/tests.rs` — Database integration tests
- `src-tauri/migrations/0001_initial.sql` — Initial schema

**Status:**
- ✅ Tauri application builds
- ✅ Database connection management
- ✅ Migration system functional
- ✅ Complete schema defined
- ✅ Error handling infrastructure
- ✅ IPC boundary tested (ping)
- ⏳ Domain logic not yet implemented
- ⏳ Platform adapters not yet implemented

### 9.3 Tests

**Rust:**
- `ping` command unit tests
- Database migration integration tests
- Schema validation tests

**TypeScript:**
- IPC service unit tests
- Error handling tests

**Commands:**
```bash
# Rust
cargo fmt --check
cargo clippy -- -D warnings
cargo test

# Frontend
npm run lint
npm run build
npm test
```

---

## 10. Domain Rules

### 10.1 Library vs. Local Media

**Separation:**
- **Library entry:** Title user wants to organize/track
- **Local resource:** File accessible on device
- **Link:** Association created only after user confirmation

**Rules:**
1. Title can exist without local file
2. File can be discovered without becoming library entry
3. Linking requires user confirmation
4. Removing file does NOT delete library entry or tracking

### 10.2 Crates

- User-defined collections
- Independent from library membership and local availability
- Membership does not imply ownership or file presence

### 10.3 Tracking

- **Movies:** Progress percentage, rating (1-10), rewatch count
- **TV Shows:** Season/episode-level tracking, rating (1-10)
- **Books:** Progress percentage, current page, rating (1-5 stars)
- **Physical books:** Progress tracked separately from digital editions

### 10.4 Annotations

- Owned by Colkt, not rendering engines
- Persisted in SQLite
- EPUB: Stable `epubcfi` anchors (not rendered page numbers)
- PDF: Document identity + page indices + page-relative coordinates
- Resilient to reflow, zoom, rotation
- Original files never modified

---

## 11. Known Limitations & Technical Debt

### 11.1 Current Limitations

1. **No functional UI:** All navigation items are disabled placeholders
2. **Minimal IPC:** Only `ping` command implemented
3. **No domain logic:** Library, tracking, crates not yet implemented in Rust
4. **No platform adapters:** Linux/Android filesystem access not implemented
5. **No media engines:** Video playback and reader integration provisional
6. **No metadata providers:** Online lookup not yet implemented
7. **No backup/restore:** Feature defined but not implemented

### 11.2 Provisional Technologies

The following technologies are marked as **provisional** pending validation:

| Technology | Purpose | Validation Needed |
|------------|---------|-------------------|
| GStreamer (Linux) | Video playback | Compatibility, API coverage |
| Media3 (Android) | Video playback | Compatibility, lifecycle integration |
| Foliate.js | EPUB rendering | Annotation anchoring, performance |
| PDF.js | PDF rendering | Annotation coordinate system |

**Note:** Do not claim format/capability support until tested on target platforms.

### 11.3 Open Architectural Decisions

1. **Database encryption:** Not in V1 scope; requires ADR if added
2. **Cloud sync:** Explicitly out of scope for V1
3. **Multiple profiles:** Schema supports single "default" profile
4. **Plugin system:** Not planned for V1

---

## 12. Development Workflow

### 12.1 Prerequisites

- Rust (edition 2024)
- Node.js 18+
- Tauri dependencies (platform-specific)
- Android SDK/NDK (for Android builds)

### 12.2 Development Commands

```bash
# Frontend development
npm run dev

# Build frontend
npm run build

# Run Tauri dev (Linux)
npm run tauri dev

# Build for production
npm run tauri build

# Run tests
npm test
cargo test
```

### 12.3 Documentation

| Document | Purpose |
|----------|---------|
| `docs/ARCHITECTURE.md` | High-level technical architecture |
| `docs/DATABASE.md` | Schema reference and ER diagram |
| `docs/API.md` | Tauri command/event contracts |
| `docs/FEATURES.md` | V1 feature definitions |
| `docs/PLATFORM.md` | Linux/Android integration details |
| `docs/MEDIA.md` | Video/reader engine interfaces |
| `docs/SECURITY.md` | Security and privacy architecture |
| `docs/ROADMAP.md` | Development phases and milestones |
| `docs/DECISIONS.md` | Architecture Decision Records |
| `docs/PROJECT_DISCOVERY.md` | This document |

### 12.4 Making Changes

**Before:**
1. Read AGENTS.md and relevant documentation
2. Identify unresolved decisions
3. Confirm task scope

**During:**
1. Make smallest correct change
2. Follow existing conventions
3. Update affected documentation

**After:**
1. Run appropriate tests
2. Summarize changes
3. Report known limitations

---

## 13. Proposed Improvements

### 13.1 Immediate Priorities (V1 Alpha)

1. **Implement core library commands:**
   - `create_media_item`, `list_library`, `get_media_item`, `update_media_item`, `delete_media_item`
   - Frontend UI for library management

2. **Resource linking flow:**
   - File/folder selection (Linux portals, Android SAF)
   - Resource scanning and discovery
   - User confirmation UI for linking

3. **Tracking implementation:**
   - Progress tracking commands
   - Rating systems (10-point for video, 5-star for books)
   - Frontend tracking UI

4. **Basic video playback:**
   - GStreamer integration on Linux
   - Simple play/pause/seek controls
   - State reporting to frontend

### 13.2 Near-Term (V1 Beta)

1. **Crate management:**
   - Create, edit, delete crates
   - Add/remove items from crates
   - Crate browsing UI

2. **EPUB/PDF reader integration:**
   - Foliate.js and PDF.js integration
   - Annotation creation and display
   - Reading position persistence

3. **Metadata providers:**
   - Optional online metadata lookup
   - User-controlled scanning and import
   - Cache management

4. **App security:**
   - Passcode setting and validation
   - Lock screen UI
   - Throttling implementation

### 13.3 Future Considerations (Post-V1)

1. **Database encryption:** Full database encryption tied to passcode
2. **Multiple profiles:** Support for multiple user profiles per installation
3. **Export/import:** Standardized data export for backup/migration
4. **Advanced search:** Faceted search, smart crates, filters
5. **Watched folders:** Automatic library updates from monitored directories

### 13.4 UX Improvements

1. **Empty states:** Better messaging than "under development"
2. **Onboarding:** First-run experience for new users
3. **Keyboard navigation:** Full keyboard accessibility
4. **Responsive design:** Better mobile layout for Android
5. **Loading states:** Skeleton screens and progress indicators
6. **Error handling:** User-friendly error messages with recovery options

### 13.5 Developer Experience

1. **Mock data:** Seed database with sample content for testing
2. **Storybook:** Component documentation and visual testing
3. **Integration tests:** End-to-end testing for critical flows
4. **Performance profiling:** Media loading and playback optimization
5. **Documentation site:** Generated API docs and user guides

---

## 14. Risk Assessment

### 14.1 Technical Risks

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| GStreamer/Media3 incompatibility | High | Medium | Early prototyping; fallback options |
| EPUB/PDF annotation anchoring failures | High | Medium | Validation with test documents; coordinate system testing |
| Android SAF performance | Medium | Medium | Early device testing; caching strategies |
| Flatpak sandboxing limitations | Medium | Low | Documentation review; portal testing |
| SQLite concurrency under load | Low | Low | Proper transaction management; testing |

### 14.2 Product Risks

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| Feature creep beyond V1 scope | High | Medium | Strict adherence to FEATURES.md |
| Unclear value vs. existing solutions | Medium | Medium | Focus on privacy/offline differentiation |
| Platform fragmentation (Android) | Medium | High | Minimum version requirements; device testing matrix |

### 14.3 Maintenance Risks

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| Dependency updates breaking changes | Medium | High | Regular updates; changelog monitoring |
| Single maintainer bottleneck | High | High | Documentation; modular architecture |
| Test coverage gaps | Medium | Medium | Test requirements for new features |

---

## 15. Appendix

### 15.1 File Structure

```
colkt-app/
├── docs/                      # Documentation
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API.md
│   ├── FEATURES.md
│   ├── PLATFORM.md
│   ├── MEDIA.md
│   ├── SECURITY.md
│   ├── ROADMAP.md
│   ├── DECISIONS.md
│   └── PROJECT_DISCOVERY.md
├── src/                       # React frontend
│   ├── app/
│   ├── components/
│   ├── layouts/
│   ├── services/
│   ├── styles/
│   └── types/
├── src-tauri/                 # Rust backend
│   ├── migrations/
│   ├── src/
│   │   ├── commands/
│   │   ├── db/
│   │   ├── platform/         # (to be created)
│   │   └── ...
│   ├── capabilities/
│   └── tauri.conf.json
├── package.json
├── tsconfig.json
├── vite.config.ts
└── AGENTS.md
```

### 15.2 Key URLs & Resources

- **Tauri Documentation:** https://v2.tauri.app/
- **React Documentation:** https://react.dev/
- **SQLite Documentation:** https://www.sqlite.org/docs.html
- **GStreamer:** https://gstreamer.freedesktop.org/
- **Android Media3:** https://developer.android.com/media/media3
- **Foliate.js:** https://github.com/foliate-js/foliate
- **PDF.js:** https://mozilla.github.io/pdf.js/

### 15.3 Glossary

| Term | Definition |
|------|------------|
| **Crate** | User-defined collection of library items |
| **Library** | Catalog of media titles user wants to track |
| **Local Resource** | Media file accessible on device |
| **Resource Link** | Association between library entry and local file |
| **Tracking** | Progress and status information for media consumption |
| **Anchor** | Document location reference for annotations |
| **epubcfi** | EPUB Canonical Fragment Identifier |
| **SAF** | Android Storage Access Framework |
| **IPC** | Inter-Process Communication (Tauri commands/events) |

---

## Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-11-30 | AI Agent | Initial discovery report |

---

*This document is a discovery report and does not modify any existing source files or application functionality. It synthesizes information from README, package.json, documentation, and codebase inspection.*
