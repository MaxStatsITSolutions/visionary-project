import { lazy, Suspense, type ReactNode } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { SheetHeader } from '../components/layout/SheetHeader';
import { Section } from '../components/layout/Section';
import { gridSx } from '../components/layout/grid';
import { InteriorImage } from '../components/common/InteriorImage';
import { Reveal, RevealText } from '../components/common/Reveal';
import { BeforeAfterSlider } from '../components/gallery/BeforeAfterSlider';
import { interiorStyles, beforeImage, styleById } from '../content/styles';
import { useInView } from '../hooks/useInView';
import { colors } from '../theme/tokens';
import type { Navigate } from '../types/navigation';

// The interactive 3D room is loaded only when this page is opened and the
// section comes near the screen; it brings its own static fallback.
const RoomModel = lazy(() => import('../features/room3d/RoomModelSection'));

/** An SVG drawing that draws its lines in when it scrolls into view. */
function DrawnFigure({ children, label, viewBox }: { children: ReactNode; label: string; viewBox: string }) {
  const { ref, inView } = useInView<SVGSVGElement>({ threshold: 0.35 });
  return (
    <Box
      component="svg"
      ref={ref}
      viewBox={viewBox}
      role="img"
      aria-label={label}
      className={inView ? 'is-playing' : undefined}
      sx={{ width: '100%', height: 'auto', display: 'block', color: colors.ink, '& text': { fontFamily: 'IBM Plex Mono, monospace', fill: colors.inkSoft } }}
    >
      {children}
    </Box>
  );
}

const draw = (i: number) => ({ className: 'vz-draw', pathLength: 1, style: { ['--d' as string]: `${0.1 + i * 0.12}s` } });
const thin = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.2 } as const;

/** Step 2: a plan of the room with the camera position and its field of view. */
function SurveyPlan() {
  return (
    <DrawnFigure viewBox="0 0 520 360" label="Plan drawing: stand in a corner of the room at eye height and photograph the whole room in landscape.">
      <rect x="40" y="30" width="440" height="290" {...thin} strokeWidth={2} {...draw(0)} />
      <path d="M200 30h110" stroke={colors.canvas} strokeWidth={5} />
      <path d="M200 30h110" {...thin} strokeDasharray="4 4" />
      <path d="M200 30a110 110 0 0 1 110 0" {...thin} {...draw(1)} opacity={0.4} />
      <path d="M480 120v80" stroke={colors.canvas} strokeWidth={5} />
      <path d="M480 120q-60 40 0 80" {...thin} {...draw(2)} opacity={0.6} />
      <rect x="150" y="190" width="200" height="70" {...thin} {...draw(3)} />
      <rect x="215" y="140" width="70" height="34" {...thin} {...draw(4)} />
      <path d="M440 300L160 60M440 300L460 60" {...thin} strokeDasharray="5 5" {...draw(5)} />
      <path d="M160 60Q310 20 460 60" {...thin} {...draw(6)} opacity={0.5} />
      <circle cx="440" cy="300" r="9" fill={colors.copper} />
      <path d="M440 300l-28-24" stroke={colors.copper} strokeWidth={2} />
      <path d="M40 342h440M40 336v12M480 336v12" {...thin} {...draw(7)} />
      <text x="260" y="356" textAnchor="middle" fontSize="12">
        4 200
      </text>
      <text x="456" y="330" fontSize="12">
        CAMERA · 1.5 M
      </text>
      <text x="320" y="110" fontSize="12">
        FIELD OF VIEW
      </text>
      <text x="230" y="22" fontSize="12">
        WINDOW
      </text>
    </DrawnFigure>
  );
}

/** Step 3: the four Studio sheets, stacked. */
function StudioSheets() {
  const sheets = ['S-01 DETAILS', 'S-02 DIRECTION', 'S-03 PHOTO', 'S-04 REVIEW'];
  return (
    <DrawnFigure viewBox="0 0 520 340" label="Drawing of the four Studio sheets: details, direction, photo and review.">
      {sheets.map((sheet, i) => {
        const x = 40 + i * 44;
        const y = 30 + i * 40;
        return (
          <g key={sheet}>
            <rect x={x} y={y} width="300" height="200" fill={i === 3 ? colors.white : colors.canvas} stroke="currentColor" strokeWidth={1.2} />
            <path d={`M${x} ${y + 26}h300`} {...thin} {...draw(i)} />
            <text x={x + 12} y={y + 18} fontSize="12" fill={i === 3 ? colors.copperDeep : undefined}>
              {sheet}
            </text>
          </g>
        );
      })}
      <g>
        <path d="M184 196h120M184 222h180M184 248h150" {...thin} {...draw(5)} opacity={0.6} />
        <rect x="380" y="270" width="72" height="24" fill={colors.ink} />
        <text x="416" y="286" textAnchor="middle" fontSize="11" style={{ fill: colors.canvas }}>
          SAVE
        </text>
      </g>
    </DrawnFigure>
  );
}

/** Step 5: the private register of project sheets. */
function Register() {
  const rows = ['P-01  North-facing living room', 'P-02  Bedroom, first floor', 'P-03  Kitchen refresh'];
  return (
    <DrawnFigure viewBox="0 0 520 300" label="Drawing of the private project register: a locked list of your project sheets.">
      <rect x="40" y="30" width="440" height="230" {...thin} strokeWidth={2} {...draw(0)} />
      <path d="M40 72h440" {...thin} {...draw(1)} />
      <text x="56" y="57" fontSize="12">
        MY PROJECTS · PRIVATE
      </text>
      <g transform="translate(442 40)">
        <rect x="0" y="12" width="20" height="16" fill={colors.copper} />
        <path d="M4 12v-5a6 6 0 0 1 12 0v5" {...thin} stroke={colors.copper} strokeWidth={2} />
      </g>
      {rows.map((row, i) => (
        <g key={row}>
          <path d={`M40 ${120 + i * 48}h440`} {...thin} {...draw(2 + i)} opacity={0.5} />
          <text x="56" y={104 + i * 48} fontSize="13" style={{ fill: colors.ink }}>
            {row}
          </text>
        </g>
      ))}
      <text x="40" y="288" fontSize="12">
        ROW LEVEL SECURITY: ONLY YOUR ACCOUNT CAN READ, EDIT OR DELETE
      </text>
    </DrawnFigure>
  );
}

function StyleMosaic() {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: { xs: 0.75, md: 1.25 } }}>
      {interiorStyles.map((style, i) => (
        <Reveal key={style.id} delay={i * 70}>
          <Box component="figure" sx={{ m: 0 }}>
            <Box sx={{ aspectRatio: '4 / 5', overflow: 'hidden', bgcolor: colors.limestone }}>
              {style.image && <InteriorImage name={style.image} alt="" sizes="(min-width: 900px) 200px, 30vw" />}
            </Box>
            <Typography component="figcaption" variant="overline" sx={{ display: 'block', mt: 0.75, lineHeight: 1.3 }}>
              {style.name}
            </Typography>
          </Box>
        </Reveal>
      ))}
    </Box>
  );
}

type Step = { n: string; title: string; text: string; notes: string[]; visual: ReactNode; action?: ReactNode };

function Chapter({ step, flip }: { step: Step; flip: boolean }) {
  const titleId = `how-step-${step.n}`;
  return (
    <Section labelledBy={titleId} sx={{ py: { xs: 8, md: 13 }, borderTop: `1px solid ${colors.line}` }}>
      <Box sx={{ ...gridSx, rowGap: 5, alignItems: 'center' }}>
        <Box sx={{ gridColumn: { xs: '1 / -1', md: flip ? '8 / -1' : '1 / span 5' }, gridRow: { md: 1 }, display: 'grid', gap: 2.5, alignContent: 'start' }}>
          <Typography variant="overline" component="p" sx={{ m: 0, color: colors.copperDeep }}>
            Step {step.n} / 05
          </Typography>
          <RevealText id={titleId} component="h2" variant="h3" lines={[step.title]} />
          <Reveal>
            <Typography color="text.secondary">{step.text}</Typography>
          </Reveal>
          <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, borderTop: `1px solid ${colors.ink}` }}>
            {step.notes.map((note, i) => (
              <Box component="li" key={note} sx={{ display: 'grid', gridTemplateColumns: '36px 1fr', gap: 1, py: 1.1, borderBottom: `1px solid ${colors.line}` }}>
                <Typography variant="overline" component="span" sx={{ color: colors.inkSoft }}>
                  {step.n}.{i + 1}
                </Typography>
                <Typography variant="body2" component="span">
                  {note}
                </Typography>
              </Box>
            ))}
          </Box>
          {step.action}
        </Box>
        <Box sx={{ gridColumn: { xs: '1 / -1', md: flip ? '1 / span 6' : '7 / -1' }, gridRow: { md: 1 }, minWidth: 0 }}>{step.visual}</Box>
      </Box>
    </Section>
  );
}

export function HowItWorksScreen({ onNavigate }: { onNavigate: Navigate }) {
  const japandi = styleById('japandi');

  const steps: Step[] = [
    {
      n: '01',
      title: 'Discover a direction',
      text: 'Start in Explore. Six interior directions — Japandi to Mediterranean — each with a palette, materials and concept sheets for different rooms.',
      notes: ['Filter by direction or room, or search for a material', 'Open a sheet to see the design moves and palette', 'Every image is labelled as a demonstration'],
      visual: <StyleMosaic />,
      action: (
        <Button variant="outlined" onClick={() => onNavigate('explore')} sx={{ justifySelf: 'start' }}>
          Explore directions
        </Button>
      ),
    },
    {
      n: '02',
      title: 'Prepare a room photograph',
      text: 'A photo is optional, but it makes the project yours. Stand in a corner, hold the camera at eye height and take the whole room in landscape, in daylight.',
      notes: ['JPEG, PNG or WebP, up to 10 MB', 'At least 480 px on the short side', 'Kept private: only your account can open it'],
      visual: <SurveyPlan />,
    },
    {
      n: '03',
      title: 'Create a project in the Studio',
      text: 'Four short sheets: name the room and its type, choose a direction and an optional budget, add the photo, then check everything on one review sheet.',
      notes: ['Your draft is kept on this device until you save', 'Nothing is uploaded before you confirm the photo', 'Saving needs a free account (email link, no password)'],
      visual: <StudioSheets />,
      action: (
        <Button variant="contained" onClick={() => onNavigate('studio')} sx={{ justifySelf: 'start' }}>
          Open the Studio
        </Button>
      ),
    },
    {
      n: '04',
      title: 'Explore design concepts',
      text: 'Compare the empty room with a finished concept: drag the line, or use the arrow keys. The concepts are pre-made demonstrations of each direction for one sample room.',
      notes: ['Same room, same camera, six directions', 'Concepts are curated examples, not made from your photo', 'Real AI generation is a possible later stage, not part of this version'],
      visual: (
        <Box>
          {japandi.image && (
            <BeforeAfterSlider
              label="Compare the empty sample room with the Japandi concept"
              beforeLabel="Empty room"
              afterLabel="Japandi concept"
              aspectRatio="3 / 2"
              initial={45}
              before={<InteriorImage name={beforeImage} alt="" sizes="(min-width: 900px) 50vw, 100vw" />}
              after={<InteriorImage name={japandi.image} alt="" sizes="(min-width: 900px) 50vw, 100vw" />}
            />
          )}
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            Demonstration · sample room · pre-made concept image
          </Typography>
        </Box>
      ),
    },
    {
      n: '05',
      title: 'Save and manage your projects',
      text: 'Saved projects appear in My projects. Open one to see its private photo, edit any detail, or delete it together with its photo.',
      notes: ['Photos are shown through links that expire after 10 minutes', 'Deleting removes the photo first, then the project', 'Sign out from your Account at any time'],
      visual: <Register />,
      action: (
        <Button variant="outlined" onClick={() => onNavigate('projects')} sx={{ justifySelf: 'start' }}>
          My projects
        </Button>
      ),
    },
  ];

  return (
    <>
      <SheetHeader
        sheet="H-300"
        label="How it works"
        note="Five steps · one sample room"
        title={['From an empty', 'room to a plan']}
        lede="How VISIONARY takes you from a first impression to a saved, private project, and which parts are demonstrations."
        actions={
          <>
            <Button variant="contained" onClick={() => onNavigate('studio')}>
              Start a project
            </Button>
            <Button variant="outlined" onClick={() => onNavigate('explore')}>
              Explore
            </Button>
          </>
        }
      />

      {steps.map((step, i) => (
        <Chapter key={step.n} step={step} flip={i % 2 === 1} />
      ))}

      <Suspense fallback={null}>
        <RoomModel />
      </Suspense>

      <Section labelledBy="honest-title" sx={{ py: { xs: 8, md: 12 }, bgcolor: colors.ink, color: colors.canvas }}>
        <Box sx={{ ...gridSx, rowGap: 4 }}>
          <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / span 4' } }}>
            <Typography variant="overline" component="p" sx={{ m: 0, color: colors.copper }}>
              Read this first
            </Typography>
            <Typography id="honest-title" variant="h3" component="h2" sx={{ mt: 1.5 }}>
              What is real, and what is a demonstration
            </Typography>
          </Box>
          {[
            {
              title: 'Works today',
              items: [
                'Accounts with an email sign-in link',
                'Projects saved to a real database, private to you',
                'Room photos in private storage, shown through expiring links',
                'Editing and deleting projects and photos',
              ],
            },
            {
              title: 'Demonstration only',
              items: [
                'Concept images of one sample room, made in advance',
                'Drawn studies generated in your browser from each palette',
                'No image is generated from your photo',
                'AI generation would need mentor approval and a secure server first',
              ],
            },
          ].map((column) => (
            <Box key={column.title} sx={{ gridColumn: { xs: '1 / -1', sm: 'span 4', md: 'span 4' } }}>
              <Typography variant="overline" component="h3" sx={{ m: 0, pb: 1, borderBottom: '1px solid rgba(244,241,234,0.35)' }}>
                {column.title}
              </Typography>
              <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
                {column.items.map((item) => (
                  <Box component="li" key={item} sx={{ py: 1.25, borderBottom: '1px solid rgba(244,241,234,0.14)', color: 'rgba(244,241,234,0.86)' }}>
                    {item}
                  </Box>
                ))}
              </Box>
            </Box>
          ))}
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 6 }}>
          <Button variant="contained" onClick={() => onNavigate('studio')} sx={{ bgcolor: colors.canvas, color: colors.ink, '&:hover': { bgcolor: colors.white } }}>
            Start a project
          </Button>
          <Button variant="outlined" onClick={() => onNavigate('privacy')} sx={{ color: colors.canvas, borderColor: 'rgba(244,241,234,0.5)' }}>
            Privacy
          </Button>
        </Box>
      </Section>
    </>
  );
}
