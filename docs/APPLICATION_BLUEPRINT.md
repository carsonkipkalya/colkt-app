# Colkt Application Blueprint

**Phase:** 2 — Application Design Architecture & Implementation Planning
**Status:** Brand and navigation corrected; implementation in progress
**Date:** 2026-12-01
**Source:** `docs/PROJECT_DISCOVERY.md`, `docs/TECHNICAL_DECISIONS.md`, approved Colkt brand identity, reference screenshots

This document is the authority for the V1 interface: screen structure, shell
layout, design system, and interaction behaviour. Where it conflicts with
`docs/PROJECT_DISCOVERY.md`, this blueprint wins; the discovery report is a
snapshot of the pre-brand codebase.

---

## 1. Product Identity

**Full name:** Colkt Crates
**Short name:** Colkt
**Personality:** warm, confident, quietly witty.
**Voice:** short sentences, plain words, dry humour only when it puts the user at
ease. Never cute at the expense of clarity.

Examples of approved voice:

- Empty crate: “This crate is waiting for its first story.”
- Empty reading shelf: “This shelf is waiting for its first story.”
- Search miss: “Nothing matches ‘…’. Try a different title.”
- Watchlist clear: “The watchlist is clear.”

Copy rules:

- Sentence case for headings, buttons, tabs, chips, and section titles.
- Small uppercase labels are reserved for eyebrows, stat labels, and table heads.
- No exclamation marks, no jargon, no fake urgency.
- Prefer “film” in prose and “Cinema” in the filter, matching the brand.

---

## 2. Navigation Structure

Colkt has **seven screens**. Six form the primary archive space; Settings is
pinned above the vault footer.

| # | Screen | ID | Icon | Purpose |
|---|--------|----|------|---------|
| 1 | Home | `home` | house | Resume, up-next, crates, recent additions |
| 2 | Library | `library` | stacked spines | Complete catalogue in customisable rows |
| 3 | Crates | `crates` | slatted box | User-defined collections |
| 4 | Watchlist | `watchlist` | screen + play | Film and TV tracking |
| 5 | Reading | `reading` | open book | Book tracking |
| 6 | Local | `local` | folder | Locally stored files and links |
| 7 | Settings | `settings` | gear | Appearance, security, vault, about |

Sidebar order is fixed except for the user-configurable Library rows. “Archive
Space” is the only navigation group label. Settings is separated by a divider
and pinned to the bottom, above the vault node.

### 2.1 Global controls

The top bar carries three global controls on every screen:

1. **Search** — titles, creators, and crate names; `Ctrl/⌘ + K` focuses it.
2. **Content filters** — All, Cinema, Books, Local.
3. **Status area** — indexed item count and a shortcut to Settings.

On narrow screens the content filters wrap onto a second row rather than
disappearing.

### 2.2 Requested screenshot labels

The reference screenshots use the labels All / Cinema / Books / Localies. For
brand-correct English the implementation uses **All / Cinema / Books / Local**.
The meaning is unchanged.

---

## 3. Application Shell

```
┌──────────────────────────────────────────────────────────────────┐
│ Sidebar 216px          │ Top bar: search · filters · status     │
│ ─ Logo (colkt crates)  ├─────────────────────────────────────────┤
│ ─ ARCHIVE SPACE        │ Main content (max 1240px, scrolls)     │
│   Home                 │                                         │
│   Library              │   Page header (eyebrow · title · copy)  │
│   Crates               │   Toolbar / tabs                        │
│   Watchlist            │   Content                               │
│   Reading              │                                         │
│   Local                │                                         │
│ ─ Vault node           │                                         │
│ ─ Settings             │                                         │
└──────────────────────────────────────────────────────────────────┘
```

Behaviour:

- Desktop: fixed sidebar (`216px`), content column flexes; only the content
  column scrolls.
- The sidebar ends with a vault node (item count, local size, Indexed state),
  then a divider and the pinned Settings item.
- ≤820px: sidebar becomes an overlay drawer with scrim, close button, Escape
  handling, and focus-safe hidden state; top bar gains a menu button and the
  filters wrap to a second row.
- ≤1180px: the top-bar status text hides.
- ≤1024px: stat cards fall to two columns; storage summary stacks.
- ≤900px: split panels and the Settings grid fall to one column.
- ≤720px: content padding tightens; stat cards become a single column.
- Skip-to-content link is the first focusable element.

The current layout is implemented in `src/layouts/AppLayout.tsx`,
`src/components/AppSidebar.tsx`, and `src/components/AppHeader.tsx`.

---

## 4. Screen Specifications

All screens share `PageHeader` (eyebrow, display title, subtitle, optional
actions) and receive the global search string and content filter.

### 4.1 Home

Purpose: answer “what should I do next?” without browsing.

Order of content:

1. Page header: “Welcome back”.
2. Preview notice while the data layer is unfinished.
3. Four stat cards: in the library, watching now, reading now, titles with
   local files.
4. **Continue watching** — horizontally scrolling shelf, in-progress cinema.
5. **Continue reading** — horizontally scrolling shelf, in-progress books.
6. **Up next · Watching** and **Up next · Reading** — two compact ranked lists
   with creator, year, and next-episode/page chip.
7. **Your crates** — three crate cards plus “All crates”.
8. **Recently added** — shelf of the latest four library entries.

Search/filter rules:

- Cinema hides reading shelves; Books hides watching shelves.
- Local keeps only titles with local files.
- When a search is active, empty shelves and panels are hidden rather than
  shown empty; if nothing matches, a single search empty state appears.
- Crates appear when their name matches; otherwise the crates block is hidden.

### 4.2 Library

Purpose: the complete catalogue, organised into the user's own rows.

- Three default rows: **Books**, **Films**, **Shows** (in that order).
- Rows can be reordered and hidden with **Customise rows**. The management panel
  shows each row's matching count, a visibility toggle, and up/down controls.
  Row customisation is frontend state in this phase; persistence lands with the
  library data layer.
- Two layouts: **Shelf** (horizontal scroll, default) and **Grid** (wrapping
  media grid), switched from the toolbar.
- Row heading shows the row name and matching title count.
- Content filters hide irrelevant rows: Cinema → Films + Shows; Books → Books;
  Local → all rows, local items only.
- Search filters within each visible row. A global search empty state appears
  when no row has a match.
- Empty rows use in-voice copy (for example, “The shelf is waiting for its first
  story.”).

### 4.3 Crates

Purpose: user-defined collections that cut across media types.

- Grid of crate cards. Each card has a poster-gradient cover, the three-slat
  motif, title count, name, description, and an “Open crate” affordance.
- Filters: All crates / Ten or more / Under ten.
- **New crate** opens an inline form (name, description, allowed media types).
  Newly created crates start with zero titles. Crates persist in SQLite.
- Opening a crate lists its titles and allows adding a library title or removing
  a member. Deleting a crate removes memberships only.
- Search matches crate name and description.
- Empty state offers a direct “New crate” action.

### 4.4 Watchlist

Purpose: track films and shows.

- Tabs: **Watching**, **Up next**, **Finished**, **All**, each with a count.
- Media cards show poster art, kind, local availability, creator/year, progress
  label, gradient progress bar, and rating (/10) where finished.
- Books filter shows a cross-link empty state to Reading.
- Local filter keeps only local titles.
- Empty tabs use quiet copy; search misses offer a clear search action.

### 4.5 Reading

Purpose: track books, distinct from screen media.

- Summary strip: open books, finished, waiting.
- Tabs: **Reading**, **Up next**, **Finished**, **All**, each with a count.
- Book cards show page progress (`p. 118 of 245`) and ratings on a 5-star scale.
- Cinema filter shows a cross-link empty state to Watchlist.
- Local filter keeps only local books.
- Physical and digital progress remain separate domain concepts in the backend;
  the Reading screen must not collapse them.

### 4.6 Local

Purpose: see files indexed on this device without implying ownership of the
library entry.

- Storage summary: total indexed size, split bar (Cinema / Books / Other),
  and counters for files, linked, needs review, and missing. Totals come from
  the indexed resources in SQLite.
- Toolbar shows the local index in the desktop app; the sample last-scan time is
  preview-only.
- Table columns: File, Type, Size, Linked title, Status, Links.
- Status values: Linked (mint), Needs review (coral), Missing (amber).
- Filters: Books and Cinema narrow by linked kind; Local shows all files.
- Opening a file shows its links and a form to link a library title as a
  primary file, additional file, or subtitle track. Unlinking removes one link
  and never deletes the file or the library entry.
- **Scan folder** is deliberately disabled until the platform file-access phase
  (Linux portals / Android SAF) is implemented. Until then the desktop index is
  empty and the screen says so plainly.
- Removing or losing a file must never delete its library entry or tracking.

### 4.7 Settings

Purpose: configure the application without exposing unsafe capabilities.

- **Appearance** — Dark / Light / System theme (functional and persisted in
  `colkt.theme`), brand accents shown as swatches.
- **Security** — passcode state, auto-lock, throttling. Controls are disabled
  until the Rust security service exists.
- **Library & vault** — vault location, backup, database facts. Backup control
  is disabled until consistent SQLite snapshot support exists.
- **About Colkt** — version, platforms, provisional engine status.
- **This preview build** — plainly states what works now and what is next.
- Theme changes apply immediately across the whole application; Settings also
  respects the global search by filtering its cards.

---

## 5. Search & Filter Matrix

| Surface | Search matches | All | Cinema | Books | Local |
|---------|----------------|-----|--------|-------|-------|
| Home | title, creator, crate name | all | film/show only | books only | local titles only |
| Library | title, creator | all rows | Films + Shows | Books | all rows, local items |
| Crates | name, description | all | all | all | all |
| Watchlist | title, creator | all | all | cross-link to Reading | local only |
| Reading | title, creator | all | cross-link to Watchlist | all | local only |
| Local | filename, linked title | all | film/show files | book files | all files |
| Settings | section/row text | all | all | all | all |

Search is case-insensitive, matches substrings, and is shared across screens
until cleared. Filters are shared across screens. Neither is persisted.

---

## 6. Design System

### 6.1 Brand palette

| Token | Value | Use |
|-------|-------|-----|
| Primary / lime | `#C6F432` | active fills, primary buttons, selection, brand mark |
| Secondary / coral | `#FF6B4A` | signature accent, crate middle slat, attention |
| Accent / mint | `#7CE0C3` | progress gradient, success, cool accents |
| Gradient | `#C6F432 → #7CE0C3` | progress fills, stat edge, brand moments |

Theme surfaces:

| Role | Light | Dark |
|------|-------|------|
| Background | `#F3F2EA` | `#0E0F0C` |
| Surface | `#FFFFFF` | `#181A15` |
| Text | `#12140F` | `#F1F2E9` |
| Muted text | `#65685C` | `#A0A395` |

Borders, raised surfaces, and hover surfaces are derived neutrals of these
values and are defined in `src/styles/tokens.css`. Dark is the default theme.

`--color-accent-fill` is always brand lime so primary buttons and active chips
stay on-brand in both themes. `--color-accent` is a darkened lime in light mode
for accessible text and icon contrast. This is the only intentional deviation
from the raw palette and is documented here.

### 6.2 Typography

Fonts are bundled locally in `src/assets/fonts/` and loaded from
`src/styles/fonts.css`; Colkt makes no external font request at runtime.

| Role | Family | Weight | Notes |
|------|--------|--------|-------|
| Logo “colkt” | Bricolage Grotesque | 800 | tight tracking, lowercase |
| Logo “crates” | DM Sans | 500 | small, muted, baseline aligned |
| Brand headings / page titles | Bricolage Grotesque | 800 | numerals in stats use the same face |
| UI headings / section titles | DM Sans | 700 | clear, not shouty |
| Body / controls | DM Sans | 400–600 | 15px / 22px body |

The wordmark is always **colkt** + muted **crates**, next to the brand mark.

### 6.3 Logo and slat motif

The mark is three stacked rounded slats forming a blocky lowercase “c”:
top and bottom slats dark, middle slat shortened and coral, set on a lime tile.

The slat motif repeats deliberately:

- **Media cards** — three small slats in the poster's lower right.
- **Crate cards** — three wide slats across the bottom of the cover.
- **Progress** — a 3px gradient bar; the same rhythm at smaller scale.
- **Loaders (reserved)** — three pulsing slats; do not introduce a spinner
  without applying this motif.
- **Poster selection** — a 2px lime outline, reserved for selectable posters.

### 6.4 Shape and elevation

| Token | Value | Use |
|-------|-------|-----|
| `--radius-sm` | 4px | chips, compact controls, status pills |
| `--radius-md` | 8px | cards, buttons, inputs, panels |
| `--radius-lg` | 12px | large feature surfaces only |
| `--radius-pill` | 999px | storage bar, avatars |

- Icons are geometric, 2px stroke, 24px viewBox (`src/components/icons/Icon.tsx`).
- Cards use a 1px border, not heavy shadows. Hover raises by 1–2px at most.
- Poster art is generated locally from gradients and display initials to keep
  the preview offline and free of sample-image licensing questions.

### 6.5 Voice in the interface

- Buttons name the action: “Open library”, “New crate”, “Scan folder”.
- Empty states explain the next step without scolding.
- Stats are factual, not gamified.
- Preview/roadmap copy is explicit; the interface never pretends data is saved
  when it is not.

---

## 7. Component Inventory (current)

```
src/
├── app/
│   ├── App.tsx
│   └── navigation.ts          screen meta, nav, filters, PageProps
├── components/
│   ├── AppHeader.tsx/.css     search, filters, status, menu
│   ├── AppSidebar.tsx/.css    archive navigation, vault, settings
│   ├── brand/                 BrandMark, Logo
│   ├── content/               PageHeader, SectionHeading, Shelf, CrateCard,
│   │                          EmptyState, Card, Section
│   ├── data-display/          MediaCard, MediaGrid, MediaList, TrackingBadge
│   ├── icons/                 Icon (2px geometric set)
│   └── ui/                    Button
├── data/
│   └── sample-library.ts      temporary preview content
├── layouts/
│   └── AppLayout.tsx/.css     shell, screen switching, drawer, filters
├── pages/
│   ├── Home.tsx
│   ├── Library.tsx
│   ├── Crates.tsx
│   ├── Watchlist.tsx
│   ├── Reading.tsx
│   ├── LocalMedia.tsx
│   ├── Settings.tsx
│   └── pages.module.css       shared page composition
├── services/
│   └── theme.ts               theme preference and system listener
└── styles/
    ├── fonts.css
    ├── tokens.css
    └── global.css
```

Component rules:

- CSS Modules only; no CSS-in-JS.
- Kebab-case class names in CSS (bracket access in TSX).
- Named exports; no barrel files.
- Types shared across the IPC boundary stay in `src/types/`.
- No new state library: screen, query, filter, drawer, and local row/crate
  customisation use React state.

---

## 8. Data, State, and Backend Boundary

- Rust remains the owner of the database, persistence, and domain rules.
- Library entries, tracking, crates, and indexed local resources read from
  SQLite through typed commands. In a plain browser the screens still render
  **explicit sample data** from `src/data/sample-library.ts`, with a visible
  notice; the Tauri runtime reads real rows.
- Library CRUD commands (`list_media_items`, `get_media_item`,
  `create_media_item`, `update_media_item`, `delete_media_item`) are implemented
  with structured `AppError`s and typed contracts in
  `src/types/library.ts`; the Library screen uses them for create, edit, delete,
  search, and listing.
- Tracking commands update movie, show, episode, and book progress and expose
  `list_tracked_items`; Watchlist, Reading, and Home use them.
- Crate commands create, update, delete, and manage membership; Crates and Home
  use them.
- Local-resource commands list the index and create or remove confirmed links;
  Local uses them. Importing and scanning remain blocked on validated platform
  file access, so no command accepts an arbitrary frontend filesystem path.
- No frontend screen writes to SQLite directly.
- Library row customisation remains session-only UI state until a preferences
  command persists it. Crate data and resource links are persisted.
- Search is handled by the Rust query for library entries. Client predicates
  remain for tracking lists and local resources.

---

## 9. Accessibility and Responsiveness

- WCAG AA contrast targets; lime fills always pair with dark ink.
- 2px visible focus ring on all interactive elements.
- Full keyboard access: skip link, nav, search, tabs (as buttons with
  `aria-selected`), filter chips (`aria-pressed`), row controls
  (`aria-label`, `aria-pressed`), drawer close and Escape.
- Progress bars expose `role="progressbar"` with min/max/now.
- Status never relies on colour alone: labels accompany dots.
- Touch targets grow on the drawer; top-bar search remains usable at 800px.
- `prefers-reduced-motion` disables transitions and animations.
- Theme preference is local, respects system mode, and updates live when the OS
  theme changes.

---

## 10. Known Limitations

| Item | Status | Next step |
|------|--------|-----------|
| Library persistence | Not implemented | Phase 4 Rust commands + migrations |
| Row customisation persistence | Session only | Store per-profile ordering |
| Crate creation persistence | Session only | Crate commands, membership tables |
| Local scanning | Disabled | Phase 5 platform file access |
| Playback / readers | Not implemented | Engine validation first |
| Passcode / backup controls | Disabled | Security and snapshot services |
| Poster selection outline | Reserved | Wire when multi-select exists |
| Sample content | Temporary | Replace with command queries |
| Media engines | Provisional | GStreamer, Media3, Foliate.js, PDF.js validation |

---

## 11. Consistency Checklist

- [x] Seven screens: Home, Library, Crates, Watchlist, Reading, Local, Settings
- [x] Sidebar Archive Space group + pinned Settings + vault node
- [x] Top search and All / Cinema / Books / Local filters
- [x] Brand palette, gradient, radii, 2px icons, slat motif
- [x] Bricolage Grotesque + DM Sans bundled locally
- [x] Dark default and functional light/system themes
- [x] Search and filter behaviour defined per screen
- [x] Responsive drawer and wrapped filters
- [x] Rust owns persistence; no frontend SQL
- [x] Preview data is labelled and isolated
- [ ] Persistent library, crates, and local resources (later phases)
