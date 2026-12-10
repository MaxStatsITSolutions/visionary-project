# Integration handoff — D2 (berkluciano)

Owned by D2. **Replace** the "Latest" section at the end of each session; keep it short.
Move lasting decisions to `../DECISIONS.md`; older sessions live in Git history.
Keep at most one "Previous" summary.

## Latest

| | |
|---|---|
| **Date** | 2026-12-04 |
| **Branch** | `claude/vigilant-goodall-xhnypt` (docs only, written by D1's session as a starting point) |
| **Base commit** | `a4320b9c2dc0fba75f5dd76943207906829a8626` |
| **Task** | S-00 Persistent context and team reorganization |

**Completed (integration-relevant findings)**
- `src/.env` removal verified (`1e7042a`): only public URL + publishable key; still in history; no rewrite (DEC-019).
- PR #14 slider fix is on `main`; nothing to redo.
- Studio stores `style.name` in `projects.interior_style`; no DB constraint on style, room or budget (I-03).
- Connection check is public on the Sign-in screen (I-01).
- `fix/explore-image-ampersand` (`66819e2`) has an unreviewed fix and no PR (I-04).

**Modified files:** Documentation only (see `DESIGN_HANDOFF.md`). No code, migration or `package.json` change.

**Tests performed:** `npm ci`, `npm run lint`, `npm run build` pass.

**Not performed:** Any real Supabase call; migrations not run; two-account RLS check not done (I-02);
magic link, Studio save and Projects CRUD never recorded as tested against real Supabase (I-06).

**Known issues for D2:** No confirmed dev Supabase project shared by both developers; hosting and
production key ownership undecided (DEC-014); Explore taxonomy differs from Studio (S-03, I-05).

**Next recommended task:** I-01 restrict the connection check (small, security), then I-04 review the
`&` fix. Start S-03 with D1 before I-03.

**Fresh session?** Yes — begin with the session protocol in `CLAUDE.md`.
