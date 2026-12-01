# Colkt Technical Decisions

**Phase:** 2 — Application Design Architecture & Implementation Planning  
**Status:** Draft — Pending Review  
**Date:** 2026-11-30  
**Source:** `docs/PROJECT_DISCOVERY.md`, `docs/APPLICATION_BLUEPRINT.md`, `docs/IMPLEMENTATION_ROADMAP.md`

---

## 1. Database Schema Design

**Problem:** Need a robust database schema that supports library management, tracking, crates, annotations, and platform-specific resource management while maintaining data integrity and performance.

**Available Options:**
1. Single monolithic table with JSON fields
2. Separate tables for each entity type with foreign keys
3. Hybrid approach with shared base tables and specialized tables

**Recommended Approach:** Separate tables for each entity type with foreign keys (Option 2)

**Justification:**
- Strong typing and validation at database level
- Clear relationships between entities
- Efficient querying for specific entity types
- Supports the 17-table structure identified in discovery report
- Supports the relational model (CRUD operations on individual entities)

**Trade-offs:**
- Slightly more complex schema design
- Requires joins for multi-entity queries

**Decision:** Adopt separate tables for each entity type with foreign key relationships, as defined in `docs/DATABASE.md`. This matches the existing schema structure and supports the domain model.

**Trade-offs Accepted:**
- Complexity is justified by maintainability and data integrity
- Query performance is acceptable with proper indexing (planned)

**Decision Status:** Confirmed

---

## 2. IPC Contracts Design

**Problem:** Define a type-safe, serializable communication protocol between React frontend and Rust backend using Tauri IPC.

**Available Options:**
1. Raw JSON without type safety
2. TypeScript interfaces with runtime validation
3. Generated type definitions from Rust using serde

**Recommended Approach:** Generated type definitions using `serde` with strict type safety

**Justification:**
- Eliminates type mismatches between frontend and backend
- Compile-time type checking prevents invalid payloads
- Matches Rust's `#[serde(rename_all = "camelCase")]` convention
- Supports versioning through clear contract definitions

**Trade-offs:**
- Requires maintaining type definitions in sync with Rust
- Slightly more complex setup than raw JSON

**Decision:** Implement type-safe contracts using TypeScript interfaces that map to Rust structs via `serde`. All command contracts defined in `src/types/commands.ts` and mirrored in Rust.

**Decision Status:** Confirmed

---

## 3. Design System: Brand Adoption

**Problem:** The original shell used placeholder tokens (blue `#3a5fcd`, system
fonts). The approved Colkt brand must become the single visual identity.

**Available Options:**
1. Keep the placeholder palette and improve spacing only
2. Adopt the approved brand palette and fonts through the token layer
3. Introduce CSS-in-JS or a component theme provider

**Recommended Approach:** Adopt the brand through CSS custom properties and CSS
Modules (Option 2)

**Justification:**
- User-supplied brand identity supersedes the placeholder visual system
- Tokens keep components theme-agnostic and maintainable
- Locally bundled fonts preserve offline-first behaviour and privacy
- CSS Modules remain the established styling approach in `AGENTS.md`
- Dark default reflects the primary brand environment; light and system themes
  remain available

**Trade-offs:**
- The light theme darkens lime slightly for text and icon contrast while
  primary fills remain brand lime (`--color-accent-fill`)
- Poster artwork is generated locally to avoid sample-image licensing and
  network dependencies
- A full visual regression pass is manual until component tests exist

**Decision:** Replace the placeholder palette and system fonts with the Colkt
brand: lime `#C6F432`, coral `#FF6B4A`, mint `#7CE0C3`, gradient
`#C6F432 → #7CE0C3`, Bricolage Grotesque 800 for brand headings, and DM Sans for
UI/body. Use 8px cards and buttons, 4px chips, 2px geometric icons, and the
three-slat motif. Full specification in `docs/APPLICATION_BLUEPRINT.md`.

**Decision Status:** Confirmed (2026-12-01)

---

## 4. Platform-Specific Implementation Strategy

**Problem:** Implement platform-specific functionality (Linux desktop, Android) without compromising core architecture.

**Available Options:**
1. Single codebase with conditional platform checks
2. Separate Android-specific Rust modules
3. Different UI layouts for each platform

**Recommended Approach:** Single codebase with conditional platform checks and platform-specific adapters

**Justification:**
- Maintains codebase integrity and reduces duplication
- Leverages existing Tauri capabilities for platform differences
- Allows shared domain logic while respecting platform constraints
- Matches existing project architecture as shown in `docs/ARCHITECTURE.md`

**Trade-offs:**
- Requires careful platform detection and conditional logic
- Some components may need platform-specific implementations

**Decision:** Use conditional compilation and platform-specific adapters in Rust, with responsive UI components in React.

**Decision Status:** Confirmed

---

## 5. Provisional Technology Validation

**Problem:** Validate whether GStreamer (Linux), Media3 (Android), Foliate.js (EPUB), and PDF.js (PDF) are suitable for V1 implementation.

**Available Options:**
1. Proceed with provisional engines without validation
2. Develop custom engines from scratch
3. Use alternative engines (e.g., FFmpeg, native players)

**Recommended Approach:** Validate provisional engines with working prototypes

**Justification:**
- Aligns with Colkt's stated technology stack
- Reduces risk of reimplementation
- Allows for swapping engines if validation fails
- Matches project scope (V1 scope is limited)

**Trade-offs:**
- Validation requires time and resources
- No guarantee of success on all platforms

**Decision:** Validate provisional engines with working prototypes on target platforms before full implementation.

**Decision Status:** Confirmed

---

## 6. Security Model

**Problem:** Implement app security with passcode protection while maintaining data accessibility.

**Available Options:**
1. Database encryption with passcode
2. Passcode-only access (no encryption)
3. Multi-factor authentication

**Recommended Approach:** Passcode-only access (Option 2)

**Justification:**
- Matches Colkt's V1 scope as defined in `docs/SECURITY.md`
- Simpler to implement and validate
- Avoids complex encryption/decryption workflows
- Matches existing database schema design (no encryption columns)

**Trade-offs:**
- Data is accessible without encryption
- Passcode does not encrypt data (only protects access)

**Decision:** Implement passcode protection without database encryption. Use Argon2id for passcode hashing.

**Trade-offs Accepted:**
- Data is accessible without encryption
- Passcode does not encrypt the database
- Full encryption would require ADR and major schema changes

**Decision Status:** Confirmed

---

## 7. Error Handling Strategy

**Problem:** Define consistent error handling for frontend and backend to provide user-friendly feedback.

**Available Options:**
1. Raw Rust panics exposed to frontend
2. Structured error objects with codes and messages
3. Generic error messages with no detailed information

**Recommended Approach:** Structured error objects with error codes and messages

**Justification:**
- Matches `docs/API.md` error format requirements
- Enables consistent frontend error display
- Supports error recovery strategies
- Enables proper error logging without exposing sensitive data

**Trade-offs:**
- Requires consistent error object creation across all commands
- Slight overhead in creating error structures

**Decision:** Implement structured `AppError` objects with error codes and messages, as defined in `docs/API.md` and `src/types/errors.ts`.

**Decision Status:** Confirmed

---

## 8. API Contract Versioning

**Problem:** Define how to handle API changes without breaking existing functionality.

**Available Options:**
1. Strict versioning with major/minor versions
2. Backward compatibility for all changes
3. No versioning, all changes are breaking

**Recommended Approach:** Backward compatibility with deprecation warnings

**Justification:**
- Colkt is in early development (V1)
- Breaking changes are unlikely in early phases
- Allows for smooth evolution of API
- Matches Rust's serde compatibility guarantees

**Trade-offs:**
- More complex error handling for deprecated features
- Requires documentation of deprecated features

**Decision:** Implement backward compatibility with deprecation warnings for any breaking changes.

**Decision Status:** Confirmed

---

## 9. Testing Strategy

**Problem:** Define testing approach for Rust and TypeScript components.

**Available Options:**
1. No testing
2. Manual testing only
3. Comprehensive automated testing

**Recommended Approach:** Comprehensive automated testing with unit, integration, and e2e tests

**Justification:**
- Ensures code quality and reliability
- Prevents regressions during development
- Supports CI/CD pipeline integration
- Matches project maturity level (early development)

**Trade-offs:**
- Requires initial investment in test setup
- Tests need maintenance as code evolves

**Decision:** Implement comprehensive testing strategy with:
- Rust: `cargo test`, `cargo clippy`, `cargo fmt`
- Frontend: `npm run lint`, `npm run test`, `vitest`

**Decision Status:** Confirmed

---

## 10. Accessibility Requirements

**Problem:** Ensure Colkt is accessible to all users while maintaining design integrity.

**Available Options:**
1. Minimal accessibility considerations
2. WCAG AA compliance
3. WCAG 2.1 AA compliance with reduced motion support

**Recommended Approach:** WCAG 2.1 AA compliance with reduced motion support

**Justification:**
- Matches Colkt's privacy-first and privacy-focused design principles
- Provides better user experience for all users
- Aligns with industry best practices
- Matches requirements from `docs/SECURITY.md` about untrusted content

**Trade-offs:**
- Requires additional development effort
- May constrain some design choices

**Decision:** Implement WCAG 2.1 AA compliance with reduced motion support.

**Decision Status:** Confirmed

---

## 11. Documentation Requirements

**Problem:** Define documentation standards for the project.

**Available Options:**
1. Minimal documentation (README only)
2. Comprehensive documentation (blueprint, roadmap, decisions)
3. No documentation beyond code comments

**Recommended Approach:** Comprehensive documentation as defined in Phase 2 deliverables

**Justification:**
- Matches Colkt's professional nature as a personal media library
- Enables onboarding of new developers
- Supports long-term maintainability
- Required for clear project scope definition

**Decision:** Maintain the three Phase 2 documentation files:
- `APPLICATION_BLUEPRINT.md`
- `IMPLEMENTATION_ROADMAP.md` 
- `TECHNICAL_DECISIONS.md`

**Decision Status:** Confirmed

---

## 12. Preview Content Strategy

**Problem:** The interface needs realistic content to validate the seven-screen
design, but the Rust backend does not expose library commands yet.

**Available Options:**
1. Block UI work until library commands exist
2. Build screens against hard-coded sample content, clearly labelled
3. Add frontend-only persistence with localStorage as a stopgap

**Recommended Approach:** Labelled, isolated sample content (Option 2)

**Justification:**
- Keeps design progress independent of the data layer
- Respects the rule that Rust owns persistence and domain logic
- Avoids creating a second, throwaway persistence model in the frontend
- Makes the unfinished state obvious to the user rather than simulating saves

**Trade-offs:**
- Some actions are session-only or disabled
- Sample data must be replaced in Phase 4
- Screens must not claim data is stored

**Decision:** All preview content lives in `src/data/sample-library.ts`. The
Home screen carries a visible preview notice. Row customisation and crate
creation are session-only. Controls that require backend services (scan,
passcode, backup) are disabled with explanatory titles.

**Decision Status:** Confirmed (temporary until Phase 4)

---

## 13. Open Decisions Requiring Review

| Decision | Status | Requires Review |
|----------|--------|-----------------|
| GStreamer vs Media3 selection | Provisional | Yes - needs validation results |
| EPUB reader engine choice | Provisional | Yes - needs validation results |
| PDF reader engine choice | Provisional | Yes - needs validation results |
| Database encryption | Not in V1 | Yes - requires ADR if changed |
| Multiple profiles | Future | Yes - requires scope confirmation |

**Decision Status:** All decisions documented; open items require validation and/or stakeholder review.

**Note:** This document represents Phase 2 planning. Implementation decisions may require review and approval before execution.