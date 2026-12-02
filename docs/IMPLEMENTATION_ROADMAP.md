# Colkt Implementation Roadmap

**Phase:** 2 — Application Design Architecture & Implementation Planning  
**Status:** Draft — Pending Review  
**Date:** 2026-11-30  
**Source:** `docs/PROJECT_DISCOVERY.md`, `docs/APPLICATION_BLUEPRINT.md`

---

## Overview

This roadmap organizes Colkt's V1 development into 9 dependency-aware phases. Each phase builds on the previous, ensuring that core infrastructure is in place before user-facing features are implemented.

**Total phases:** 9  
**Scope:** V1 only (confirmed functionality + proposed improvements)  
**No feature creep:** Future functionality is explicitly excluded

---

## Phase 0: Foundation & Validation (Prerequisites)

**Objective:** Validate provisional technologies and establish development environment before implementation begins.

**Prerequisites:**
- Development environment (Rust 2024, Node.js, Tauri CLI)
- Existing project scaffolding (already in place)
- Database schema (already defined in `0001_initial.sql`)
- IPC infrastructure (already in place with `ping` command)

**Activities:**
1. Validate GStreamer video playback on Linux (Flatpak packaged build)
2. Validate Media3 video playback on Android device
3. Validate Foliate.js EPUB rendering with annotation anchoring
4. Validate PDF.js PDF rendering with page-relative coordinates
5. Validate Android SAF file selection and URI persistence
6. Validate Linux filesystem access through portals

**Dependencies:** None

**Acceptance Criteria:**
- Each provisional technology has a working prototype on target platform
- Engine validation results documented in `docs/PLATFORM.md`
- Decision recorded: proceed with, replace, or drop each engine

**Testing:** Manual validation on Fedora Linux and Android device

**Blockers:** No network access to GitHub; skill installation unavailable

---

## Phase 1: Application Shell & Navigation

**Objective:** Implement the application shell, sidebar navigation, and shared layouts.

**Features Involved:**
- AppLayout shell with scrollable content column
- AppHeader with global search and content filters
- AppSidebar with Archive Space navigation (seven screens)
- Brand identity layer: palette, local fonts, slat motif, icons
- Responsive behavior (drawer ≤820px, wrapped filters)

**Required Components:**
- `AppLayout` — Sidebar + top bar + content wrapper
- `AppHeader` — Search, All/Cinema/Books/Local filters, status, menu
- `AppSidebar` — Six archive screens + pinned Settings + vault node
- `BrandMark` / `Logo` — three-slat mark and colkt/crates wordmark
- `Icon` — geometric 2px icon set

**Backend Dependencies:** None

**Database Dependencies:** None

**Prerequisites:** Phase 0 complete

**Acceptance Criteria:**
- Sidebar navigation switches between the 7 screens (Home, Library, Crates,
  Watchlist, Reading, Local, Settings)
- Global search and All/Cinema/Books/Local filters affect every screen
- Responsive layout works on desktop and in the mobile drawer
- Active section highlighted visually
- Brand tokens, locally bundled fonts, and slat motif applied consistently
- Every screen is implemented with realistic states and empty states

**Testing:** Component unit tests, visual inspection, responsive breakpoint testing

**Status:** Shell, brand layer, and all seven screens implemented (2026-12-01).
Library, tracking, crate, and local-resource links are live; plain-browser
previews use labelled sample content.

---

## Phase 2: Design System & Reusable Components

**Objective:** Build the reusable component library that all pages will use.

**Features Involved:**
- Card, MediaCard, Section containers
- MediaGrid, MediaList data displays
- TrackingBadge, RatingDisplay
- TextInput, SelectInput, NumberInput form components
- Dialog, Drawer, Toast feedback components
- Skeleton, Spinner loading components
- EmptyState component

**Required Components:** All components listed in `docs/APPLICATION_BLUEPRINT.md` section 3.1

**Backend Dependencies:** None

**Database Dependencies:** None

**Prerequisites:** Phase 1 complete

**Acceptance Criteria:**
- All components have TypeScript prop interfaces
- All components use CSS Modules for styling
- All components apply design tokens from `tokens.css`
- Component documentation with usage examples
- Unit tests for each component

**Testing:** Vitest unit tests, accessibility audit (keyboard navigation, focus visible)

---

## Phase 3: Core Domain & Data Integration

**Objective:** Implement Rust backend commands for library management and connect frontend to database.

**Features Involved:**
- Library CRUD operations (create, read, update, delete media items)
- Library listing and filtering
- Media item detail view
- Tauri IPC commands for all library operations

**Required Components:** LibraryIndex, MediaDetail, MediaEditor pages

**Backend Dependencies:**
- Rust commands: `getLibrary`, `getMediaItem`, `createMediaItem`, `updateMediaItem`, `deleteMediaItem`
- Rust error handling for all domain operations
- Database queries against `media_item`, `movie`, `tv_show`, `book_work`, `book_edition` tables

**Database Dependencies:**
- `media_item` table (already exists)
- `movie`, `tv_show`, `season`, `episode` tables (already exist)
- `book_work`, `book_edition` tables (already exist)
- `media_item_fts` FTS5 table (already exists)

**Prerequisites:** Phases 1-2 complete

**Acceptance Criteria:**
- User can view library items in grid/list view
- User can create a new media item (movie, TV show, book)
- User can edit media item details
- User can delete a media item (with confirmation)
- Search/filter works across titles and descriptions
- Structured error messages displayed for failures

**Testing:** Rust integration tests, frontend component tests, end-to-end library flow

**Status:** Backend CRUD, validation, typed IPC contracts, and Library screen
wiring implemented (2026-12-01). Create, edit, delete, search, shelf/grid views,
and row customisation work against the backend in the desktop runtime. Tracking,
crates, and local-resource links are persisted as of Phases 4 and 5; importing
or scanning files remains blocked on platform validation.

---

## Phase 4: Resource Linking & Local Media

**Objective:** Implement local file discovery, resource linking, and media resource management.

**Features Involved:**
- Local Media page (existing skeleton)
- File/folder selection (Linux portals, Android SAF)
- Resource scanning and discovery
- User-confirmed resource linking
- Resource unlinking

**Required Components:** LocalMediaIndex, ResourcePicker dialog

**Backend Dependencies:**
- Rust commands: `scanLocalFiles`, `linkResource`, `unlinkResource`, `getLocalResources`
- Platform adapters: Linux filesystem access, Android SAF URI persistence
- Resource validation (file exists, supported format, MIME type)

**Database Dependencies:**
- `local_resource` table (already exists)
- `media_resource_link` table (already exists)
- `watched_folder`, `watched_folder_resource` tables (already exist)

**Prerequisites:** Phase 3 complete, Phase 0 platform validation complete

**Acceptance Criteria:**
- User can select a folder to watch for media
- System discovers media files in watched folder
- User can link a discovered file to a library entry (with confirmation)
- User can unlink a resource from a library entry
- Removing a file does NOT delete library entry or tracking data
- Original files never copied, moved, renamed, or deleted

**Testing:** Platform-specific testing on Linux and Android, resource linking unit tests

**Status:** Index listing and confirmed link/unlink implemented (2026-12-02).
The Local screen reads live resources, shows storage totals, and links or
unlinks library titles with explicit confirmation. Importing and scanning are
still blocked: they need a native picker plus validated Linux portal and
Android SAF access, and no command accepts a frontend-supplied filesystem path.
The acceptance criteria that require folder selection, discovery, and platform
testing remain open.

---

## Phase 5: Primary Features — Tracking & Crates

**Objective:** Implement watch/read progress tracking and crate collections.

**Features Involved:**
- Movie tracking (progress %, rating 1-10, rewatch count)
- TV tracking (season/episode level)
- Book tracking (progress %, current page, rating 1-5 stars)
- Crate creation, editing, deletion
- Adding/removing items from crates
- Tracking dashboard overview

**Required Components:** TrackingDashboard, MovieTracking, TVTracking, BookTracking, CratesIndex, CrateDetail, CrateEditor

**Backend Dependencies:**
- Rust commands: `setProgress`, `setRating`, `createCrate`, `updateCrate`, `deleteCrate`, `addToCrate`, `removeFromCrate`
- Tracking table queries: `movie_tracking`, `show_tracking`, `episode_tracking`, `book_tracking`
- Crate table queries: `crate`, `crate_membership`

**Database Dependencies:**
- `movie_tracking`, `show_tracking`, `episode_tracking`, `book_tracking` tables (already exist)
- `crate`, `crate_membership` tables (already exist)

**Prerequisites:** Phase 3 complete

**Acceptance Criteria:**
- User can track movie progress (0-100%), rating (1-10), rewatch count
- User can track TV show progress at season/episode level
- User can track book progress (0-100%), current page, rating (1-5 stars)
- User can create crates and add/remove items
- Tracking data persists across app restarts
- Physical book progress distinct from digital book progress

**Testing:** Tracking logic unit tests, crate membership tests, data persistence tests

**Status:** Core persistence implemented (2026-12-02). Tracking commands update
movie, show, episode, and book progress with structured validation and partial
updates. Crate commands support create, update, delete, membership, and
allowed-type rules. Watchlist, Reading, and Home read live tracked entries;
Crates reads live crates and supports membership editing. The tracking editor
covers status, rating, page, percent, and reading format. Rewatch counts,
season/episode management commands, and crate row customisation persistence
remain outstanding.

---

## Phase 6: Media Functionality

**Objective:** Implement video playback and book reading with engine integration.

**Features Involved:**
- Video player (play, pause, seek, volume, fullscreen)
- EPUB reader (Foliate.js)
- PDF reader (PDF.js)
- Annotation creation and management
- Reading position persistence

**Required Components:** VideoPlayer, BookReader, AnnotationEditor

**Backend Dependencies:**
- Rust commands: `openPlayer`, `controlPlayback`, `getPlaybackState`, `closePlayer`
- Media engine trait implementations (provisional engines from Phase 0)
- Session management for playback/reading

**Database Dependencies:**
- `annotation` table (already exists)
- Tracking tables updated on playback completion

**Prerequisites:** Phase 0 complete (engine validation), Phase 4 complete (resource linking)

**Acceptance Criteria:**
- Video plays/pauses/seeks with state reported to frontend
- EPUB books render with `epubcfi` annotation anchoring
- PDF books render with page index + coordinate anchoring
- Annotations persist in SQLite
- Reading position survives app restart
- Original files never modified

**Testing:** Engine integration tests on Linux and Android, annotation persistence tests

---

## Phase 7: Secondary Features

**Objective:** Implement app security, backup/restore, and settings management.

**Features Involved:**
- Passcode setup and validation (Argon2id)
- App lock screen with throttling
- Backup and restore functionality
- Settings management (profile, preferences)
- Metadata cache management

**Required Components:** SettingsIndex, Security, Backup, SecurityLock screen

**Backend Dependencies:**
- Rust commands: `setPasscode`, `unlock`, `getLockStatus`, `backup`, `restore`
- `app_security` table queries (already exists)
- `app_setting` table queries (already exists)

**Database Dependencies:**
- `app_security` table (already exists)
- `app_setting` table (already exists)

**Prerequisites:** Phase 5 complete

**Acceptance Criteria:**
- User can set and change passcode
- App locks after failed attempts with throttling
- Passcode hash stored using Argon2id
- Backup creates consistent SQLite snapshot
- Restore recovers from backup file
- Settings persist across sessions

**Testing:** Security tests (hash verification, throttling), backup/restore integrity tests

---

## Phase 8: Platform-Specific Refinement

**Objective:** Polish platform-specific experiences for Linux desktop and Android.

**Features Involved:**
- Desktop: Keyboard shortcuts, context menus, window resizing
- Android: Touch targets, back navigation, screen rotation, audio focus
- Both: Platform-appropriate file selection, permissions

**Backend Dependencies:** Platform adapters refined based on Phase 0 validation

**Frontend Dependencies:** All UI components from Phases 1-2

**Prerequisites:** Phases 1-7 complete

**Acceptance Criteria:**
- Linux: Flatpak sandboxing works, file portals functional
- Android: SAF permissions persist, audio focus managed, rotation handled
- Both: No crashes on platform-specific lifecycle events

**Testing:** Device testing on Fedora Linux and Android, platform-specific edge cases

---

## Phase 9: Testing & Stabilization

**Objective:** Comprehensive testing, bug fixes, and performance optimization.

**Features Involved:** All V1 features

**Activities:**
1. Full integration test suite
2. Performance profiling (media loading, playback)
3. Accessibility audit (WCAG AA)
4. Security review (passcode, data isolation)
5. Bug fixes and polish
6. Documentation finalization

**Prerequisites:** All phases 1-8 complete

**Acceptance Criteria:**
- `cargo fmt --check` passes
- `cargo clippy -- -D warnings` passes
- `cargo test` passes
- `npm run lint` passes
- `npm run build` passes
- `npm test` passes
- All critical user flows tested end-to-end

**Testing:** Full test suite, manual QA, accessibility review

---

## Feature Dependencies Summary

```
Phase 0 (Validation)
    ↓
Phase 1 (Shell & Navigation)
    ↓
Phase 2 (Components)
    ↓
Phase 3 (Library CRUD) ← depends on Phase 2
    ↓
Phase 4 (Resource Linking) ← depends on Phase 3 + Phase 0
    ↓
Phase 5 (Tracking & Crates) ← depends on Phase 3
    ↓
Phase 6 (Media Playback) ← depends on Phase 0 + Phase 4
    ↓
Phase 7 (Security & Backup) ← depends on Phase 5
    ↓
Phase 8 (Platform Polish) ← depends on Phases 1-7
    ↓
Phase 9 (Testing & Stabilization) ← depends on all phases
```

## Independent Features (can be developed in parallel)

- Phase 1 (Shell) and Phase 2 (Components) can overlap
- Phase 3 (Library) backend and frontend can be developed in parallel once contracts defined
- Phase 5 Tracking and Phase 5 Crates are independent within the phase

## Blocking Dependencies

| Blocked Phase | Blocking Phase | Reason |
|--------------|---------------|--------|
| Phase 4 | Phase 0 | Need validated platform adapters for file access |
| Phase 6 | Phase 0 | Need validated media engines |
| Phase 6 | Phase 4 | Need resource linking before playback |
| Phase 7 | Phase 5 | Security/backup operates on tracked data |

## Milestones

| Milestone | Phase | Estimated Completion |
|-----------|-------|---------------------|
| Technology validation complete | Phase 0 | Week 1 |
| App shell functional | Phase 1 | Week 2 |
| Component library complete | Phase 2 | Week 3 |
| Library CRUD working | Phase 3 | Week 5 |
| Resource linking working | Phase 4 | Week 7 |
| Tracking & crates working | Phase 5 | Week 9 |
| Media playback working | Phase 6 | Week 11 |
| Security & backup working | Phase 7 | Week 13 |
| Platform polish complete | Phase 8 | Week 14 |
| V1 release ready | Phase 9 | Week 15 |

## Known Risks & Unresolved Decisions

| Risk | Phase | Mitigation |
|------|-------|------------|
| GStreamer/Media3 incompatibility | 0, 6 | Early prototyping; fallback options |
| EPUB/PDF annotation anchoring failures | 0, 6 | Validation with test documents |
| Android SAF performance | 0, 4 | Early device testing; caching |
| Flatpak sandboxing limitations | 0, 8 | Portal testing; documentation review |
| Database encryption decision | 7 | ADR required before implementation |
| Multiple profiles decision | Future | Out of V1 scope |

## Testing Strategy

**Unit Tests:**
- Rust: `cargo test` for all command handlers and database operations
- Frontend: Vitest for all components and hooks

**Integration Tests:**
- Rust: Database migration and query tests
- Frontend: End-to-end user flows (library CRUD, tracking, crate management)

**Platform Tests:**
- Linux: Fedora compatibility, Flatpak sandboxing
- Android: SAF permissions, Media3 playback, lifecycle events

**Accessibility Tests:**
- Keyboard navigation audit
- Color contrast verification (WCAG AA)
- Screen reader compatibility

**Performance Tests:**
- Media load time
- Database query performance
- IPC round-trip latency

---

## Completion Checklist

Before moving to implementation:

- [ ] Phase 0 technology validation results documented
- [ ] All three Phase 2 documents reviewed (this file, APPLICATION_BLUEPRINT.md, TECHNICAL_DECISIONS.md)
- [ ] Unresolved decisions identified and flagged for approval
- [ ] Review and authorization obtained from project stakeholder

**STOP** — Wait for review and explicit authorization before beginning Phase 1 implementation.
