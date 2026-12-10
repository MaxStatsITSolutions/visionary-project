# Design handoff — D1 (MaxStatsITSolutions)

Owned by D1. **Replace** the "Latest" section at the end of each session; keep it short.
Move lasting decisions to `../DECISIONS.md`; older sessions live in Git history.
Keep at most one "Previous" summary.

## Latest

| | |
|---|---|
| **Date** | 2026-12-10 |
| **Branch** | `claude/funny-heisenberg-470aep` → PR #16 into `main` |
| **Base commit** | `main` `a4320b9` (PR #15 merged into the branch as `44d5580`) |
| **Task** | Final completion: every remaining D1 task and, by takeover (DEC-023), every open D2 task |

**Completed (design)**
- How it works (H-300), Account (A-100) and Privacy (L-001) screens; sheet headers on every screen.
- Explore rebuilt on the shared codes with WebP renders and drawn room studies; Sign-in restyled.
- Interactive 3D cutaway of the sample room (`src/features/room3d/`), lazy, with drawing fallback.
- Alerts in the drawing-set style; keyboard focus ring restored on all MUI buttons (it was hidden).
- Code splitting: first-load JS 524 kB (was 675 kB); `docs/DESIGN_SYSTEM.md`; `docs/FINAL_DELIVERY.md`.

**Tests performed:** lint, type check, build; Playwright: 54 screen × width combinations, keyboard
focus on 233 stops, reduced motion (OS and toggle), slider with mouse/keyboard/touch, 3D with and
without WebGL, context loss, touch; mocked end-to-end journey 75/75. Screenshots reviewed at
360 / 768 / 1440 px.

**Not performed:** Real Supabase; Safari/Firefox/real phones; screen readers; Lighthouse.

**Known issues for D1:** `THREE.Clock` deprecation warning from the libraries; Google Fonts external
(DEC-010); image licence unverified (DEC-011); Privacy facts to confirm (S-05).

**Next recommended task:** review PR #16 in the browser (the presentation walkthrough in
`FINAL_DELIVERY.md` §14 covers every screen), then S-05.

**Fresh session?** Yes — this session's context is captured in `FINAL_DELIVERY.md` and here.

## Previous

2026-12-04 · S-00 (PR #15): repository audit and the context documents (`PROJECT_STATE.md`,
`TASKS.md`, `DECISIONS.md`, handoffs); docs only.
