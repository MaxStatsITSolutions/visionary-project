# Integration handoff — D2 (berkluciano)

Owned by D2. **Replace** the "Latest" section at the end of each session; keep it short.
Move lasting decisions to `../DECISIONS.md`; older sessions live in Git history.
Keep at most one "Previous" summary.

## Latest

| | |
|---|---|
| **Date** | 2026-12-10 |
| **Branch** | `claude/funny-heisenberg-470aep` → PR #16 into `main` |
| **Base commit** | `main` `a4320b9` |
| **Task** | Open D2 tasks taken over by D1 for the final delivery (DEC-023): I-01, I-03, I-04, I-05, I-08; I-02, I-06, I-07 prepared but blocked |

**Completed (integration)**
- Stable codes (DEC-022) in `src/content/taxonomy.ts`; Studio, Explore, Projects and Account use them;
  legacy labels in rows and drafts are mapped. Migration `003_stable_codes.sql` **prepared, not run**.
- Auth: session start-up with a watchdog, expiry and link errors, return to the asking screen,
  sign-out; connection panel only in `npm run dev` (I-01).
- Studio save is idempotent (DEC-024); photo draft in IndexedDB; failed upload/insert recoverable.
- Projects: edit of every field, photo-first delete with safe partial failure, signed URL refresh.
- Hash URLs synced with the navigation slice (DEC-020); Supabase SDK loaded on demand.
- `supabase/tests/local/`: migrations and RLS rehearsed on plain PostgreSQL 16 (A vs B, anon, 003).

**Tests performed:** local PostgreSQL policy run (all expectations met, six expected refusals);
mocked Supabase end-to-end journey 74/74 (Playwright); lint, type check, build.

**Not performed:** Anything against real Supabase (no credentials in the session): magic-link email,
real save, the two-account check (§5 of `SUPABASE_SETUP.md`), migration 003.

**Known issues for D2:** dev project access (I-02, I-06); 003 needs approval (I-09); hosting and
production keys undecided (DEC-014, I-07).

**Next recommended task:** with the dev project: §5 two-account check, then I-06, then I-09.

**Fresh session?** Yes — start from `FINAL_DELIVERY.md` §15 (remaining manual actions).

## Previous

2026-12-04 · S-00 starting point written by D1's session: `.env` removal verified, codes and
connection-check issues identified (now addressed in PR #16).
