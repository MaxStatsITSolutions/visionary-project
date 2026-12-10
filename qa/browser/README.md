# Browser checks (Playwright, outside the project dependencies)

These are the scripts that produced the browser evidence in `docs/FINAL_DELIVERY.md` §9.
They are **not** part of `npm run lint`, `npm run build` or CI, and Playwright is **not** a
project dependency (no dependency may be added without mentor approval). They need a
Playwright installation that already exists on the machine.

**What they are not:** `journey.mjs` and `responsive.mjs` replace Supabase with an in-memory mock
(`mock-supabase.mjs`, via `page.route`). They test the app's behaviour against Supabase's HTTP
contract. They are **not** a real Supabase test and say nothing about real RLS. The real
two-account check is `docs/SUPABASE_SETUP.md` §5.

| Script | Build it needs | Checks |
|---|---|---|
| `journey.mjs` | mock build on `VZ_MOCK_URL` (default `http://localhost:4173/`) | 74 checks: Home → Explore → Studio → Sign in → magic link → save with a simulated failure and retry → details → edit → Back/Forward → delete with partial failure → Account → sign out; network failure, unknown id, expired link, console |
| `responsive.mjs` | mock build | 9 screens × 360/375/768/1024/1440/1920 px: overflow, one `h1`/`main`, image `alt`, button names, heading order, touch targets |
| `focus.mjs` | demo build on `VZ_DEMO_URL` (default `http://localhost:4174/`) | Tabs through 6 screens; lists stops without a visible focus indicator (run with `WAIT=250`) |
| `reduced.mjs` | demo build | Reduced motion (OS and site toggle): nothing left hidden, no infinite animations |
| `room3d.mjs` | demo build | 3D section: lazy chunk, labels, views, explode, layers, drag; no-WebGL and reduced-motion fallbacks |
| `room3d-extra.mjs` | demo build | Reduced motion idle, keyboard, WebGL context loss, touch swipe |
| `idle.mjs` | demo build | WebGL draw calls while the 3D model is still (expected 0) |

## Run

Use a machine where Playwright and its Chromium are installed globally, for example
`npm install -g playwright && npx playwright install chromium`. This installs globally and
does not change `package.json`.

```bash
# from the repository root, on the branch to test
npm ci

# 1. Mock-configured build: the URL is a fake host that the scripts intercept
VITE_SUPABASE_URL=https://vzmock.supabase.co VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_mockkey \
  npx vite build --outDir /tmp/vz-mock --emptyOutDir
# 2. Demo build: make sure no .env.local is present, or temporarily rename it
npx vite build --outDir /tmp/vz-demo --emptyOutDir

npx vite preview --outDir /tmp/vz-mock --port 4173 --strictPort &
npx vite preview --outDir /tmp/vz-demo --port 4174 --strictPort &

mkdir -p qa-shots     # screenshots go here (VZ_SHOTS to change); do not commit them
export NODE_PATH="$(npm root -g)"   # lets the scripts find the global Playwright
node qa/browser/journey.mjs         # ends with "74/74 checks passed", exit code 0
node qa/browser/responsive.mjs
WAIT=250 node qa/browser/focus.mjs
node qa/browser/reduced.mjs
node qa/browser/room3d.mjs
node qa/browser/room3d-extra.mjs
node qa/browser/idle.mjs
```

The 3D scripts launch Chromium with software WebGL (SwiftShader). A failing `waitFor` stops a script
with an error. That is a failure, even though no `FAIL` line is printed.

## Without Playwright: the same critical checks by hand

Use `npm run build && npm run preview` with a real **development** Supabase project.

1. **Explore**: filter, search, clear. Move the slider with the arrow keys and Home/End.
2. **Studio**: enter a name and a room, choose a direction and a budget. Try a `.txt` file and check it is
   refused. Then add a JPEG, which shows a preview. Reload the page: the draft and photo are still there.
3. Signed out, **Sign in to save**. Follow the email link: you return to the review step with the photo.
4. Turn the network off in DevTools (Network → Offline) and press **Save**: an error appears and the draft is kept.
   Turn the network back on and press **Save**. In Table Editor → `projects` there is **one** row, with codes
   (`kitchen`, `mediterranean`, `2k-5k`). In Storage there is **one** photo under `<user_id>/<project_id>/`.
5. **My projects → project**: the photo loads (its URL contains `/object/sign/`). Edit the title.
   Browser Back, then Forward.
6. **Delete**: the row and the photo are gone in the dashboard.
7. **Account → Sign out**: the header shows **Sign in**. In DevTools → Application → Local storage,
   no `sb-…-auth-token` key remains.
8. Open an old or used sign-in link: "expired or was already used" on the Sign-in screen.
