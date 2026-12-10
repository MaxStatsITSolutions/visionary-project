# Design system

VISIONARY's art direction is a **drawing set** with an interactive lens (DEC-013): every screen is
a sheet in an architect's set — numbered, annotated, drawn in ink on paper. This document names
the rules and points to the code that holds them; the code is the source of truth (spec §9).

## 1. Tokens — `src/theme/tokens.ts`

| Token | Value | Use |
|---|---|---|
| `ink` | `#191B1A` | Text, rules, primary buttons, dark panels |
| `canvas` | `#F4F1EA` | Page (paper) |
| `limestone` | `#D9D4C8` | Quiet borders, structure in drawings |
| `sage` | `#8A9A85` | Success, planting |
| `copper` | `#B87957` | Accent, focus ring, annotations on ink |
| `inkSoft` | `#4A4F4B` | Secondary text (8.1 : 1 on canvas) |
| `copperDeep` | `#8E5A3E` | Copper text and labels on canvas (4.9 : 1) |
| `line` | `rgba(25,27,26,.14)` | Hairlines, grids |
| error | `#A4372A` | Errors only (theme `palette.error`) |

Direction palettes (wall, floor, upholstery, accent) live with each direction in
`src/content/styles.ts` and colour swatches, drawn studies and the 3D model. Never hard-code a hex
value in a screen; import `colors`.

**Typography.** Archivo (variable, width axis 62–125) for display and text; IBM Plex Mono for
annotations, sheet numbers, captions and labels (`fonts`, `width()` in `tokens.ts`; scale in
`src/theme/theme.ts`). Display titles use the condensed width; overlines are mono, uppercase,
tracked.

**Motion.** One curve family: `ease` (ease-out-quint) and `easeInOut`; durations `fast` 240,
`base` 600, `slow` 1100 ms. CSS uses `var(--ease)`.

**Layout.** `layout.maxWidth` 1440, gutters 20 / 32 / 48 px, header 76 px. `gridSx`
(`src/components/layout/grid.ts`) is a 4 / 8 / 12 column grid; children place themselves with
`gridColumn`.

## 2. Sheet language

| Element | Where | Rule |
|---|---|---|
| Sheet header | `components/layout/SheetHeader.tsx` | Every screen except Home opens with one: sheet number, label, the screen's only `h1`, lede, actions |
| Sheet numbers | Screens | E-200 Explore · S-100 Studio (steps S-01…S-04) · A-001 Sign in · A-100 Account · P-000 My projects · P-100 Project · H-300 How it works · L-001 Privacy |
| Title block, revision table, north arrow | `components/drawing/SheetParts.tsx` | Home drawing and full sheet |
| Drawing plate + lens | `components/drawing/DrawingPlate.tsx`, `SheetViewer.tsx` | Layers from `components/drawing/layers.ts`; revisions from `src/content/revisions.ts` |
| Room studies | `components/drawing/RoomStudy.tsx` | One-point perspective SVG per room and palette; used where no render exists |
| Before/after | `components/gallery/BeforeAfterSlider.tsx` | `role="slider"`, arrows/Home/End, pointer and touch; caption says "demonstration" |
| Exploded model | `features/room3d/` | 3D (lazy) with the SVG drawing as fallback |
| Dimension lines, leaders | SVG in drawings and the 3D overlay | Mono figures on a canvas-coloured gap, 45° ticks |
| Section labels | `components/common/SectionLabel.tsx` | `(07) —— BEGIN` style index |

Shapes are square: no rounded cards, no gradients, no glass. Borders are 1 px ink or `line`;
emphasis comes from ink fills (pressed buttons, poché wall cuts), not shadows.

## 3. Components and states

- **Buttons**: MUI `Button` (contained = ink, outlined = ink border), min height 48 (44 small).
  Toggles and filters are `ButtonBase` with `aria-pressed`: pressed = ink fill, canvas text.
- **Forms**: Formik + MUI `TextField` (outlined, square). Errors appear under the field as helper
  text (linked by `aria-describedby`); on save, the wizard returns to the first step with an error.
  Choice tiles are native radios inside labels (`features/studio/components/ChoiceTiles.tsx`).
- **States**: `LoadingState`, `EmptyState`, `ErrorState` (`components/common/StateViews.tsx`) for
  every data screen; the error state offers "Try again".
- **Alerts**: theme override (`theme.ts`) — square, hairline border with a 3 px rule in the
  severity colour (info ink, success sage, warning copper, error red); `filled` is an ink panel.
- **Images**: `components/common/InteriorImage.tsx` — WebP 800/1600 `srcset`, lazy below the
  fold; its `onError` lets a screen swap in a drawn study (Explore does). Every concept is
  labelled a demonstration.

## 4. Motion — `src/motion/`

- `engine.ts`: one `requestAnimationFrame` loop shared by all scroll/pointer effects; reads
  scroll, never hijacks it; runs only while something is subscribed and the tab is visible.
- `preference.ts` + `MotionToggle.tsx`: reduced motion follows the OS unless the visitor chooses
  in the header; the choice sets `html.vz-reduced`, which stops CSS animations and makes every
  reveal show its end state. JS effects read `isMotionReduced()` / `usePrefersReducedMotion()`.
- Building blocks: `Reveal`/`RevealText` (fade/mask on entering view), `RevealMask`,
  `ScrollTitle`, `Parallax`, `useScramble` (mono text), `Preloader`, `Cursor` (fine pointers only).
- CSS keyframes in `src/index.css` (`vz-draw-in`, `vz-fade-in`, `vz-cloud`, …) are prefixed `vz-`.
- The 3D model renders on demand only; with reduced motion it opens as a drawing and moves
  without transitions.

Rules: animate transform and opacity; never block reading; nothing loops forever; every motion
has a reduced-motion end state.

## 5. Accessibility rules

- One `h1` per screen (the sheet header), one `main`, a skip link to the main content.
- Keyboard: everything reachable; the focus ring is a 2 px copper outline with 3 px offset
  (`index.css` and the `MuiButtonBase` override, which MUI would otherwise hide).
- Touch targets ≥ 44 px; filters scroll horizontally on phones instead of wrapping into walls.
- Images have alt text; decorative drawings are `aria-hidden`; drawings that carry meaning have
  `role="img"` and a label (the 3D model's label describes its current state).
- Dialogs trap and return focus (MUI); full screen on phones.
- Colour: text contrast ≥ 4.5 : 1 (`inkSoft`, `copperDeep` exist for this). Measured (WCAG formula) on
  `canvas`: `ink` 15.4, `inkSoft` 7.4, `copperDeep` 5.1. Plain `copper` (3.2 on `canvas`) is for text on
  `ink` (4.9) or large display text only.

## 6. Writing

Plain, short sentences. Say what happens and what to do next. Never call a demonstration
"generated", "AI" or "your room". Mono captions for technical notes ("Demonstration · sample
room · pre-made concept image").
