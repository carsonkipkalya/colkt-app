# Agent Skills for Colkt

This document records the OpenCode agent skills installed **into the project**
(`.agents/skills/`) to support Colkt development. Skills are agent guidance
packs — they are **not** application runtime dependencies and do not ship in the
Colkt binary.

- Installed: 2026-12-01
- Scope: project-level (`.agents/skills/`, tracked by `skills-lock.json`)
- Installed with: `npx skills add <owner/repo@skill> -y`

## Installed skills

| Skill | Source | Category | Purpose in Colkt |
|-------|--------|----------|------------------|
| `vercel-react-best-practices` | vercel-labs/agent-skills | React | React performance and component patterns for the frontend |
| `vercel-composition-patterns` | vercel-labs/agent-skills | Component architecture | Composition APIs, compound components, React 19 changes, reusable component design |
| `web-design-guidelines` | vercel-labs/agent-skills | UI/UX | Web Interface Guidelines compliance checks and UI review |
| `codebase-design` | mattpocock/skills | Software architecture | Deep-module design, seams, testability, boundary vocabulary |
| `frontend-design` | anthropics/skills | UI/UX design | Distinctive, intentional visual design (typography, palette, layout) |
| `typescript-advanced-types` | wshobson/agents | TypeScript | Advanced type modelling for strict, `any`-free frontend code |
| `tauri-v2` | nodnarbnitram/claude-code-extensions | Tauri v2 | `tauri.conf.json`, `#[tauri::command]`, IPC, capabilities, build issues |
| `tauri-ipc` | full-stack-skills/tauri-skills | Tauri v2 | IPC patterns: `invoke`, `emit`, channels, command boundaries |
| `tauri-security` | full-stack-skills/tauri-skills | Tauri/security | Capabilities, CSP, permission scoping |
| `rust-best-practices` | apollographql/skills | Rust | Idioms, error handling, API design for the backend |
| `rust-async-patterns` | wshobson/agents | Rust | Async/concurrency patterns (media engine, background work) |
| `sqlite-database-expert` | martinholovsky/claude-skills-generator | Database | Schema design, query construction, migration discipline |
| `accessibility` | addyosmani/web-quality-skills | Accessibility | WCAG-oriented accessibility audits and fixes |
| `responsive-design` | wshobson/agents | Responsive | Responsive layout techniques for desktop and narrow widths |
| `mobile-android-design` | wshobson/agents | Android/mobile | Touch-friendly, platform-aware mobile UI patterns |
| `webapp-testing` | anthropics/skills | Testing/QA | Web application testing workflows |

## Accessibility note

The OpenCode skill registry exposed the first four installed skills
(`codebase-design`, `vercel-composition-patterns`,
`vercel-react-best-practices`, `web-design-guidelines`) through the `skill` tool
in the installing session. The remaining twelve are present on disk under
`.agents/skills/` and can be read directly; they are expected to register
through the `skill` tool in a new session. All sixteen are available to the
project.

## Managing skills

```bash
npx skills list            # list installed skills
npx skills update          # update to latest versions
npx skills remove <skill>  # remove a skill
```

`skills-lock.json` pins the installed set for reproducible setup.
