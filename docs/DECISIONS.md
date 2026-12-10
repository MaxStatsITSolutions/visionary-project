# Decisions

Important decisions, why they were made, and who approved them. Newest decisions get the next
number; never renumber. To change a decision, add a new entry that supersedes the old one and
set the old one to **Superseded by DEC-xxx** — do not edit it silently.

**Approval status:**
- **Mentor (email)** — stated in the mentor's original email or spec v4 as required/allowed.
- **Mentor-approved** — explicitly approved later; cite date and source.
- **Team decision** — agreed by D1 and D2; mentor not asked.
- **Proposed** — not yet agreed.
- **Pending mentor** — needs the mentor; until then, follow the conservative option.

Never record a mentor approval without a source.

| ID | Decision | Status |
|---|---|---|
| DEC-001 | Strict stack: React, TS, Vite, MUI, Formik, Supabase | Mentor (email) |
| DEC-002 | No own backend; Supabase is the backend | Mentor (email) |
| DEC-003 | SPA without a routing library | Superseded by DEC-020 |
| DEC-004 | Redux Toolkit for shared state | Allowed (email); scope superseded by DEC-021 |
| DEC-005 | Magic-link authentication | Team decision |
| DEC-006 | Private Storage with short-lived signed URLs | Spec v4 |
| DEC-007 | Database conventions: trigger `updated_at`, `user_id` default | Team decision |
| DEC-008 | Delete photo before row | Team decision |
| DEC-009 | oxlint instead of ESLint | Team decision; pending mentor note |
| DEC-010 | Google Fonts (Archivo, IBM Plex Mono) | Team decision; pending mentor |
| DEC-011 | Generated interior images, reported provenance | Team decision; licence unverified |
| DEC-012 | Real AI generation is conditional | Mentor (email) |
| DEC-013 | Art direction: Drawing Set + interactive lens | Team decision |
| DEC-014 | Hosting and production keys | Pending mentor |
| DEC-015 | Stable style and room codes | Superseded by DEC-022 |
| DEC-016 | Two-developer split | Team decision; implementation ownership superseded by DEC-023 |
| DEC-017 | Merge commits only, protected `main` | Team decision; settings applied (verified 2026-12-10) |
| DEC-018 | Repository-based context management | Team decision |
| DEC-019 | Env files: only `.env.example` tracked | Team decision |
| DEC-020 | Hash URLs synced with Redux (no routing library) | Team decision (final directive); pending mentor note |
| DEC-021 | Redux scope: navigation and auth only | Team decision (final directive); pending mentor review |
| DEC-022 | Stable codes implemented, migration 003 prepared | Team decision (final directive); 003 not executed |
| DEC-023 | Final completion: D1 takes over remaining D2 work | Team decision (D1, 2026-12-10) |
| DEC-024 | Idempotent Studio save; drafts stay on the device | Team decision (final directive) |
| DEC-025 | 3D: lazy React Three Fiber model with drawing fallback | Team decision (final directive); pending mentor note |

---

### DEC-001 · Strict stack
**Decision:** React + TypeScript + Vite + Material UI (Emotion as MUI's peer) + Formik (built-in `validate`) + Supabase (Postgres, Auth, Storage). Three.js / React Three Fiber allowed for 3D.
**Rationale:** Required by the mentor's email (spec §0.1).
**Not allowed:** Next.js, Tailwind, GSAP, Motion, Lenis, React Router, Yup, React Hook Form, own backend, Firebase, Prisma, Stripe, any new dependency without mentor approval (spec §0.2).
**Status:** Mentor (email).

### DEC-002 · No own backend
**Decision:** The browser talks to Supabase through `@supabase/supabase-js`; RLS is the security boundary.
**Alternatives:** Express / Next API routes — forbidden. A Supabase Edge Function only for a future AI proxy, after mentor approval (DEC-012).
**Status:** Mentor (email), spec §0.3, §8.

### DEC-003 · SPA without a router
**Decision:** Screens switch through the Redux `navigation` slice (`navigateTo`, `openProject`); no URLs per screen.
**Trade-off:** No deep links or browser Back/Forward per screen (spec §4).
**Alternatives:** React Router — needs mentor approval (spec §21 question 2).
**Status:** Spec default. Router: Pending mentor. **Superseded by DEC-020** (2026-12-10): URLs without a routing library.

### DEC-004 · Redux Toolkit
**Decision:** Redux Toolkit holds `navigation`, `auth` and `connectionCheck` state (added in PR #2, #4, #5).
**Two separate questions:**
1. *Is Redux an allowed technology?* **Yes.** The mentor's email permits Redux Toolkit when global state is needed.
2. *Is the current use justified?* **Open.** Spec §14 prefers local state / Context first and Redux "only after proven need". Auth and navigation are read across unrelated components (header, gates, screens), which supports it; `connectionCheck` is developer-only state that does not need to be global (see I-01).
**Rule until reviewed:** Do not add new slices for state used by one screen. Do not remove Redux without a new decision.
**Status:** Allowed (email). Architectural justification: Pending review (S-01). **Scope superseded by DEC-021** (2026-12-10): the `connectionCheck` slice was removed.

### DEC-005 · Magic-link authentication
**Decision:** Supabase email magic link / OTP; new emails create an account. Redirect to `window.location.origin`.
**Rationale:** Spec §12.1; no password storage.
**Status:** Team decision, within spec.

### DEC-006 · Private Storage and signed URLs
**Decision:** Bucket `room-uploads`, private, 10 MB, JPEG/PNG/WebP; keys `<user_id>/<project_id>/<random>.<ext>`; only the key is stored in `projects.photo_path`; displayed with 10-minute signed URLs; no UPDATE policy (no upsert).
**Status:** Spec v4 §12.4–12.5; migration `002_storage.sql`.

### DEC-007 · Database conventions
**Decision:** `updated_at` is set by a database trigger (spec §11.2 allows this); `user_id` defaults to `auth.uid()`; `notes` ≤ 2000 chars. RLS policies "own rows only" for all four operations.
**Status:** Team decision; migration `001_projects.sql`.

### DEC-008 · Delete order
**Decision:** Delete the Storage object first, then the row; stop if the photo cannot be deleted, so no private photo is left without a project.
**Status:** Team decision (PR #11), spec §12.4.

### DEC-009 · oxlint
**Decision:** `npm run lint` runs oxlint (dev dependency). Spec §19.3 mentions ESLint.
**Status:** Team decision. Pending mentor note (dev tooling, not runtime).

### DEC-010 · Google Fonts
**Decision:** Archivo (variable width/weight) and IBM Plex Mono loaded from Google Fonts in `index.html`. Typography is part of the art direction (DEC-013) and must be preserved.
**Risk:** Visitor IPs go to Google — must be mentioned on the Privacy screen (D-04). Self-hosting the font files is the alternative; it needs no new npm dependency but changes assets.
**Status:** Team decision; Pending mentor (S-01).

### DEC-011 · Generated interior images
**Decision:** `public/media/interiors/*` are interior concepts generated by D1 with ChatGPT, from the same camera perspective as the "before" room, and labelled as demo concepts — never as output from the user's own photo (spec §3).
**Provenance:** **Reported** by D1. Formal licence verification has **not** been done (spec §6.3 asks for provable licence). Record details in D-11.
**Status:** Team decision; licence unverified; mentor to confirm acceptability (S-01).

### DEC-012 · Real AI generation is conditional
**Decision:** MVP shows labelled demo previews only. Real generation needs mentor approval of the provider, costs and privacy, and secure key handling (never a `VITE_*` key; a server-side proxy such as a Supabase Edge Function only after approval).
**Status:** Mentor (email), spec §8.4, §13.

### DEC-013 · Art direction
**Decision:** Prototype **B — Drawing Set**, combined with the **interactive lens** from prototype A.
**Preserve:** Archivo variable + IBM Plex Mono; architectural drawing sheets and CAD-inspired interactions; existing tokens (`src/theme/tokens.ts`) and MUI theme; the native animation engine (`src/motion/`, no animation library); reduced-motion support; the original homepage composition; generated interiors from the same camera perspective.
**Rule:** Changes to these need D1's agreement.
**Status:** Team decision (D1 creative direction).

### DEC-014 · Hosting and production keys
**Decision:** Not made. Questions: where the frontend is hosted, who owns the production Supabase project and its env values (spec §21 questions 5–6).
**Status:** Pending mentor. Blocks I-07.

### DEC-015 · Stable style and room codes
**Proposal:** Persist stable codes (e.g. `japandi`) instead of display names; labels come from one shared module. Data meaning owned by D2, labels/visuals by D1.
**Rationale:** Renaming a label must not break saved projects, filters or drafts; Explore and Studio currently disagree.
**Status:** Proposed (S-03 → I-03). **Superseded by DEC-022** (2026-12-10), which implements it.

### DEC-016 · Two-developer split
**Decision:** D1 (MaxStatsITSolutions) owns design and frontend presentation; D2 (berkluciano) owns data and integration. Data contracts are separate from presentation; shared contracts change only by agreement. Details in `TEAM_WORKFLOW.md`. Replaces the three-person split of spec §16.2 for day-to-day ownership.
**Status:** Team decision (2026-12-04). Ownership of the remaining implementation: **superseded by DEC-023** (2026-12-10).

### DEC-017 · Merge strategy
**Decision:** Every change reaches `main` through a reviewed PR, merged with a **merge commit** (no squash, no rebase), with green CI and one approval.
**Status:** Team decision. Settings applied by the admin (S-02); read back through the GitHub API on 2026-12-10: 1 approval, stale approvals dismissed, required `build`, up-to-date branches, conversation resolution, enforced for admins, no force pushes or deletions, merge commits only.

### DEC-018 · Repository-based context management
**Decision:** Project context lives in the repo: `PROJECT_STATE.md` (verified state), `TASKS.md` (work), `DECISIONS.md` (this file), `handoffs/` (latest session context per developer). Session protocol in `CLAUDE.md`.
**Rationale:** Two developers using AI sessions need a shared, reviewable source of truth instead of chat history.
**Status:** Team decision (2026-12-04).

### DEC-019 · Environment files
**Decision:** Only `.env.example` is tracked. `src/.env` (URL + publishable key, public by design) was removed in `1e7042a`; Git history is **not** rewritten for it. Rotate the key only if a non-public value is ever committed.
**Status:** Team decision.

### DEC-020 · Hash URLs synced with the navigation slice
**Decision:** Every screen has a hash URL (`#/explore`, `#/studio`, `#/projects/<id>`, …). The Redux
`navigation` slice stays the source of truth; `src/features/navigation/history.ts` mirrors it to the
URL with the native History API and reads Back/Forward and deep links back into Redux. Supabase's
`#access_token` / `#error` fragments are left for the auth client.
**Rationale:** Back/Forward, reload and shareable links were missing (spec §4 trade-off of DEC-003).
No routing library is added (React Router stays forbidden); hash URLs need no host rewrite rules.
**Status:** Team decision under D1's final completion directive (2026-12-10). Pending mentor note (S-01).

### DEC-021 · Redux scope
**Decision:** Redux holds `navigation` and `auth` only. The `connectionCheck` slice is gone; the
connection panel is a development-only component with local state (I-01). Everything else is local
state or hooks.
**Status:** Team decision (2026-12-10). Pending mentor review of the Redux use (S-01).

### DEC-022 · Stable codes implemented
**Decision:** `projects.room_type`, `interior_style` and `budget_range` store codes from
`src/content/taxonomy.ts`: rooms `living-room`, `bedroom`, `kitchen`, `bathroom`, `home-office`,
`dining-room`; directions `japandi`, `wabi-sabi`, `mid-century`, `scandinavian`, `industrial`,
`mediterranean`; budgets `under-2k`, `2k-5k`, `5k-10k`, `over-10k` or null ("prefer not to say").
Labels are derived; legacy labels in rows and drafts are mapped. `supabase/migrations/003_stable_codes.sql`
converts saved labels, keeps unknown values untouched and adds `NOT VALID` check constraints.
**Status:** Team decision under the final directive (2026-12-10). Migration **prepared and tested on
local PostgreSQL only; not executed on Supabase** — needs explicit approval (I-09).

### DEC-023 · Final completion ownership
**Decision:** For the final delivery, D1 (MaxStatsITSolutions) took over all remaining implementation,
including the open D2 tasks (auth, data, Storage, Explore and Studio logic, deployment preparation),
working through a Claude Code session. The final directive also allowed one PR (#16) for all
remaining tasks instead of one PR per task. D2's earlier merged work is kept; nothing done by D2 after
2026-12-04 is claimed.
**Status:** Team decision (D1, 2026-12-10). Branch protection still requires an independent approval.

### DEC-024 · Studio save and drafts
**Decision:** A draft gets one project id when it is created. The photo is uploaded to
`<user_id>/<project_id>/<key>.<ext>` before the row is inserted; "already exists" on retry counts as
uploaded, and a duplicate row id is resolved by reading the row, so retries never duplicate rows or
photos. The form draft is kept in `localStorage` and the selected photo in IndexedDB on this device
only, until the project is saved or the draft is discarded. Nothing is uploaded before the user
confirms the photo on the review step.
**Status:** Team decision (2026-12-10). Disclosed on the Privacy screen.

### DEC-025 · 3D experience
**Decision:** How it works shows an interactive cutaway model of the sample room built with the
already-installed `three` and `@react-three/fiber` (no other 3D library). It loads in its own chunk
only when the section nears the viewport and WebGL is available, renders on demand only, opens as
the SVG drawing when motion is reduced, and falls back to the drawing on missing WebGL, load errors
or context loss. The Vite size warning for this lazy chunk is accepted.
**Status:** Team decision under the final directive (2026-12-10). Pending mentor note on 3D scope (S-01).
