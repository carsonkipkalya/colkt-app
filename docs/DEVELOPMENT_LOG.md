# Colkt Development Log

## Phase 1: Foundation Validation (Completed)

### Environment
- Rust 2024 toolchain, Node.js/npm, Tauri CLI present
- Database schema verified (`src-tauri/migrations/0001_initial.sql`, 17 tables)
- IPC boundary verified (`ping` command)
- Database connection verified (SQLite, WAL, migrations)
- Error contract verified (`AppError` / `ErrorCode`)

### Provisional technology validation (still outstanding)
- GStreamer (Linux video), Media3 (Android video)
- Foliate.js (EPUB), PDF.js (PDF)
- Android SAF, Linux portals

## Phase 1b: Agent Skills Setup (Completed 2026-12-01)

Installed 16 project-level agent skills into `.agents/skills/` covering React,
TypeScript, UI/UX, accessibility, responsive design, component architecture,
Rust, Tauri v2, SQLite, Android, testing, and software architecture.

- Registry: `skills-lock.json`
- Documentation: `docs/AGENT_SKILLS.md`
- `skill` tool exposed 4 immediately (codebase-design, vercel-composition-patterns,
  vercel-react-best-practices, web-design-guidelines); the other 12 are on disk and
  readable directly, expected to register in a new session.

## Phase 2: Application Shell (Superseded)

Initial scaffolding delivered a four-item sidebar (Library, Crates, Tracking,
Settings), a minimal header, placeholder pages, and a `ping`-only IPC boundary.
This has been corrected by Phase 2a; only the backend boundary remains valid.

## Phase 2a: Brand Identity & Seven-Screen Correction (Completed 2026-12-01)

### Brand layer
- `src/styles/tokens.css` rewritten to the approved palette:
  lime `#C6F432`, coral `#FF6B4A`, mint `#7CE0C3`, gradient, light/dark
  surfaces, 8px/4px radii, DM Sans/Bricolage typography.
- `src/styles/fonts.css` and locally bundled WOFF2 files; no runtime font
  requests.
- `src/components/brand/BrandMark.tsx` (three-slat blocky “c” with coral middle
  slat), `Logo.tsx` (colkt + crates wordmark).
- `src/components/icons/Icon.tsx`: geometric 2px icon set.
- Global reset, focus ring, selection, slim scrollbars, reduced motion.

### Shell
- `AppLayout` now owns screen, query, filter, drawer and theme wiring.
- `AppSidebar` has Archive Space grouping, six screens, vault node, pinned
  Settings, mobile close; drawer is visibility-hidden when closed.
- `AppHeader` has global search (`Ctrl/⌘K`, clear action), All/Cinema/Books/Local
  filters (wrapped second row on mobile), indexed status, Settings avatar.
- Responsive: overlay drawer ≤820px, scrollable content column, 1240px max width.

### Screens
- **Home** — stats, continue watching, continue reading, up-next panels, crates,
  recently added, preview notice, search-aware section hiding.
- **Library** — Books/Films/Shows rows, shelf/grid layouts, reorder/hide rows,
  global filters and search.
- **Crates** — crate grid with slat covers, three filters, inline crate creation
  (session-only), empty states.
- **Watchlist** — Watching/Up next/Finished/All tabs, progress, ratings,
  Books cross-link.
- **Reading** — summary strip, Reading/Up next/Finished/All tabs, page progress,
  5-star ratings, Cinema cross-link.
- **Local** — storage summary and split bar, file table, linked/review/missing
  states, disabled scan control pending platform access.
- **Settings** — functional Dark/Light/System theme (persisted), accents,
  security and vault placeholders, about, preview-build disclosure.

### Shared components
- `PageHeader`/`SectionHeading`, `Shelf`, `CrateCard`, `EmptyState`, `Button`,
  `MediaCard`, `MediaGrid`, `MediaList`, `TrackingBadge`.
- `src/data/sample-library.ts`: labelled preview content, isolated for replacement.
- `src/services/theme.ts`: stored theme, system resolution, live system listener.

### Deliberate limits
- No Rust library commands yet; nothing is persisted except the theme preference.
- Row customisation and crate creation reset on reload.
- Scan folder, passcode, and backup controls are disabled with explanations.
- Playback and readers are not implemented.

## Phase 3: Component Development (In Progress)

### Present
- Design tokens, global styles, local fonts
- Brand mark and logo, icon set
- Buttons, page/section headings, shelves, cards, empty states
- Shell, navigation, search, filters, theme service

### Still to build
- Form inputs beyond the crate form
- Dialog, drawer, toast
- Skeleton, spinner (apply slat motif)
- Rating and progress display components with tests
- Media detail, editor, playback, and reader surfaces

## Phase 3a: Library CRUD Backend (Completed 2026-12-01)

Implemented in `src-tauri/src/library/` and `src-tauri/src/commands/library.rs`:

- `command` layer: `list_media_items`, `get_media_item`, `create_media_item`,
  `update_media_item`, `delete_media_item`.
- Domain layer: validation (titles, years, runtimes, paging, season/episode
  numbering, type-specific update fields) and transactional writes.
- Repository layer: media items, movie/show/book extensions, seasons, episodes,
  editions, default tracking rows, local-resource summaries, list filtering,
  search over title/description, sorting, and pagination.
- Deletion cascades through type-specific rows, tracking, crate memberships and
  resource links while preserving `local_resource` records and original files.
- Typed frontend contracts in `src/types/library.ts`, command mapping in
  `src/types/commands.ts`, and wrappers in `src/services/library.ts`.
- Identifiers are backend-generated opaque TEXT values (prefix + timestamp +
  process + counter), not UUIDs; `docs/DATABASE.md` now records this convention.
- Tests: 11 new Rust tests covering CRUD, show seasons/episodes, book editions,
  filtering/search/sort/paging, local-resource summaries, validation, cascade
  behaviour, and update null semantics; 4 new frontend service tests.

Screens still render labelled sample content. Wiring them to these commands
belongs to the next phase so tracking and crate data can land in the same pass.

## Phase 3b: Library Screen Wiring (Completed 2026-12-01)

- `src/hooks/useLibrary.ts` loads all pages through the typed commands with
  loading and structured-error state. Plain-browser runs use a read-only sample
  adapter so the interface remains reviewable outside Tauri; writes stay
  disabled and are explained in the UI.
- `src/pages/Library.tsx` now lists live entries, supports shelf/grid views,
  row reordering and hiding, search through the backend, and create, edit, and
  delete flows with inline validation and a two-step delete confirmation.
- `src/pages/Home.tsx` reads the library count, type breakdown, local-file
  count, and recently-added shelf from the same commands. Tracking and crate
  shelves remain sample content and are disclosed by a notice.
- The sidebar and header counts refresh after library writes.
- Shared summary-to-card mapping lives in `src/data/library-view.ts`.
- Tests: pagination, custom sort, and summary mapping units (7 new tests).

## Phase 3c: Tracking and Crate Persistence (Completed 2026-12-02)

- `src-tauri/src/tracking/` implements movie, show, episode, and book tracking
  updates, derived show progress, and a joined `list_tracked_items` query.
- `src-tauri/src/crates/` implements crate listing, creation, updates, deletion,
  membership, and allowed-media-type enforcement.
- Commands and typed contracts are exposed in
  `src-tauri/src/commands/tracking.rs`, `src/types/tracking.ts`,
  `src/types/crates.ts`, and `src/types/commands.ts`.
- Frontend wrappers live in `src/services/tracking.ts` and
  `src/services/crates.ts`; `src/hooks/useTracked.ts` and
  `src/hooks/useCrates.ts` add loading, error, and read-only preview states.
- Watchlist and Reading now render live tracked entries with working status
  tabs. Opening a card shows a tracking editor for status, rating, book page,
  progress percent, and reading format.
- Crates now lists live crates, creates crates with allowed media types, opens a
  crate to add or remove library titles, and deletes crates without deleting
  library entries.
- Home now reads tracking shelves, stats, and crates from the live commands.
  Recently added still uses the library query.
- Tests: 9 new Rust tests covering tracking patches, validation, episode
  progress, tracked listing, crate CRUD, membership, and allowed-type rules;
  15 new frontend tests covering tracking/crate services and card mapping.

The plain-browser preview still maps the sample library and sample crates into
the live shapes and keeps writes disabled.

## Phase 3d: Local Resource Index and Linking (Completed 2026-12-02)

- `src-tauri/src/local_resources/` lists indexed resources with their confirmed
  links and creates or removes one link at a time.
- `list_local_resources`, `link_local_resource`, and `unlink_local_resource`
  are registered in `src-tauri/src/commands/local_resources.rs` with typed
  contracts in `src/types/local-resources.ts`.
- Raw paths and Android content URIs stay in the backend; the frontend receives
  opaque ids and display metadata.
- Linking validates both identifiers, rejects duplicate primary/additional/
  subtitle links, trims subtitle languages, and writes in a transaction.
- `src/hooks/useLocalResources.ts` and `src/services/local-resources.ts` provide
  the frontend boundary, with a read-only sample adapter for plain browsers.
- Local now shows live storage totals and counters, filters by linked media
  type, and opens a file to link or unlink library titles. Removing a link or
  losing a file never deletes the library entry or tracking data.
- Tests: 6 new Rust tests covering listing, pagination, link kinds, duplicate
  links, validation, and unlink semantics; 6 new frontend tests for the service
  and local-resource view helpers.

**Still blocked:** importing or scanning files needs a native picker and
validated platform file access (Linux portals, Android SAF). No command accepts
an arbitrary frontend filesystem path, so the desktop index stays empty until
that phase lands and the Local screen says so.

## Phase 4: Library Screens & First-Run Data (Planned)

## Phase 5: Resource Linking (Planned)

## Phase 7: Media Playback and Reading (Planned)

## Phase 8: Platform Polish (Planned)

## Phase 9: Testing and Stabilization (Planned)

## Checks

| Check | Result | Last run |
|-------|--------|----------|
| `npm run lint` | pass | 2026-12-02 |
| `npm run build` | pass | 2026-12-02 |
| `npm run test` | pass (10 files, 44 tests) | 2026-12-02 |
| `cargo fmt --check` | pass | 2026-12-02 |
| `cargo clippy --all-targets -- -D warnings` | pass | 2026-12-02 |
| `cargo test` | pass (41 tests) | 2026-12-02 |
| Browser visual check | Home, Library, Crates, Watchlist, Reading, Local; preview states, tracking editor, and local link panel | 2026-12-02 |

## Next

1. Validate Linux portal and Android SAF file access, then add a native picker
   and scanning commands that import opaque resource identifiers.
2. Persist library row customisation and crate ordering through migrations.
3. Expose episode-level marking and season/episode management in the interface.
4. Persist theme and remaining preferences through the backend instead of
   browser storage.
