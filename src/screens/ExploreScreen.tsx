import { useDeferredValue, useId, useMemo, useState } from 'react';
import { Box, Button, ButtonBase, Dialog, DialogContent, IconButton, TextField, Typography, useMediaQuery, useTheme } from '@mui/material';
import { concepts, type Concept } from '../content/concepts';
import { interiorStyles, styleById, beforeImage } from '../content/styles';
import { ROOM_TYPES, roomLabel, type RoomCode, type StyleCode } from '../content/taxonomy';
import { InteriorImage } from '../components/common/InteriorImage';
import { BeforeAfterSlider } from '../components/gallery/BeforeAfterSlider';
import { RoomStudy } from '../components/drawing/RoomStudy';
import { SheetHeader } from '../components/layout/SheetHeader';
import { Section } from '../components/layout/Section';
import { gridSx } from '../components/layout/grid';
import { SectionLabel } from '../components/common/SectionLabel';
import { EmptyState } from '../components/common/StateViews';
import { useAppSelector } from '../store/hooks';
import { colors } from '../theme/tokens';
import type { Navigate } from '../types/navigation';

const sheetCode = (concept: Concept) => `E-${String(201 + concepts.indexOf(concept))}`;
const kindLabel = (concept: Concept) => (concept.kind === 'render' ? 'Concept render' : 'Drawn study');
const normalize = (text: string) => text.toLocaleLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

function searchText(concept: Concept) {
  const style = styleById(concept.style);
  return normalize([concept.title, concept.summary, style.name, style.descriptor, ...style.materials, roomLabel(concept.room), ...concept.moves].join(' '));
}

/** A concept's picture: the render, or the drawn study (also the fallback if the image fails). */
function ConceptMedia({ concept, sizes, label, animate, markers }: { concept: Concept; sizes: string; label?: string; animate?: boolean; markers?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (concept.kind === 'render' && concept.image && !failed) {
    return (
      <InteriorImage name={concept.image} alt={label ?? ''} sizes={sizes} onError={() => setFailed(true)} />
    );
  }
  return <RoomStudy room={concept.room} style={concept.style} label={label} animate={animate} markers={markers} />;
}

/** One filter row: a labelled group of toggle buttons (single choice, "All" clears). */
function FilterRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (value: T | null) => void;
}) {
  const id = useId();
  return (
    <Box role="group" aria-labelledby={id} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '96px 1fr' }, gap: { xs: 1, md: 2 }, alignItems: 'center' }}>
      <Typography id={id} variant="overline" component="span" color="text.secondary">
        {label}
      </Typography>
      <Box sx={{ display: 'flex', gap: 0.75, overflowX: { xs: 'auto', md: 'visible' }, flexWrap: { xs: 'nowrap', md: 'wrap' }, pb: { xs: 0.5, md: 0 }, mx: { xs: -0.25 }, px: { xs: 0.25 } }}>
        {[{ value: null, label: 'All' } as { value: T | null; label: string }, ...options].map((option) => {
          const pressed = value === option.value;
          return (
            <ButtonBase
              key={option.label}
              aria-pressed={pressed}
              onClick={() => onChange(option.value)}
              sx={{
                flexShrink: 0,
                minHeight: 40,
                px: 1.75,
                border: `1px solid ${pressed ? colors.ink : colors.limestone}`,
                bgcolor: pressed ? colors.ink : 'transparent',
                color: pressed ? colors.canvas : colors.ink,
                fontSize: '0.86rem',
                fontWeight: 500,
                transition: 'background-color 240ms var(--ease), color 240ms var(--ease), border-color 240ms var(--ease)',
                '&:hover': { borderColor: colors.ink },
              }}
            >
              {option.label}
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}

function ConceptCard({ concept, onOpen }: { concept: Concept; onOpen: () => void }) {
  const style = styleById(concept.style);
  const titleId = useId();
  return (
    <Box
      component="article"
      aria-labelledby={titleId}
      sx={{
        position: 'relative',
        display: 'grid',
        alignContent: 'start',
        borderTop: `1px solid ${colors.ink}`,
        pt: 1.5,
        '&:hover .vz-card-media > *': { transform: 'scale(1.035)' },
        '&:hover h3, &:focus-within h3': { color: colors.copperDeep },
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mb: 1.5 }}>
        <Typography variant="overline" component="p" sx={{ m: 0, color: colors.copperDeep }}>
          {sheetCode(concept)}
        </Typography>
        <Typography variant="overline" component="p" color="text.secondary" sx={{ m: 0 }}>
          {kindLabel(concept)}
        </Typography>
      </Box>
      <Box className="vz-card-media" sx={{ aspectRatio: '3 / 2', overflow: 'hidden', bgcolor: colors.limestone, '& > *': { transition: 'transform 900ms var(--ease)' } }}>
        <ConceptMedia concept={concept} sizes="(min-width: 1200px) 440px, (min-width: 600px) 45vw, 92vw" />
      </Box>
      <Box sx={{ display: 'flex', height: 4 }} aria-hidden>
        {style.swatches.map((swatch) => (
          <Box key={swatch} sx={{ flex: 1, bgcolor: swatch }} />
        ))}
      </Box>
      <Typography id={titleId} variant="h4" component="h3" sx={{ mt: 2, transition: 'color 240ms var(--ease)' }}>
        {concept.title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
        {style.name} · {roomLabel(concept.room)}
      </Typography>
      <ButtonBase
        onClick={onOpen}
        aria-label={`Open ${concept.title}`}
        sx={{
          justifySelf: 'start',
          mt: 1.5,
          minHeight: 40,
          fontFamily: 'inherit',
          fontSize: '0.8rem',
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          borderBottom: `1px solid ${colors.ink}`,
          // The whole card is the click target; the button keeps one tab stop.
          '&::after': { content: '""', position: 'absolute', inset: 0 },
        }}
      >
        Open sheet →
      </ButtonBase>
    </Box>
  );
}

function ConceptSheet({ concept, onClose, onStart }: { concept: Concept | null; onClose: () => void; onStart: (concept: Concept) => void }) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const titleId = useId();
  const style = concept ? styleById(concept.style) : null;

  return (
    <Dialog
      open={Boolean(concept)}
      onClose={onClose}
      fullScreen={fullScreen}
      maxWidth="lg"
      fullWidth
      aria-labelledby={titleId}
      slotProps={{ paper: { sx: { bgcolor: colors.canvas, borderRadius: 0, backgroundImage: 'none' } } }}
    >
      {concept && style && (
        <>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, px: { xs: 2, md: 3 }, py: 1.25, borderBottom: `1px solid ${colors.ink}` }}>
            <Typography variant="overline" component="p" sx={{ m: 0 }}>
              <Box component="span" sx={{ color: colors.copperDeep, mr: 1.5 }}>
                {sheetCode(concept)}
              </Box>
              {kindLabel(concept)}
            </Typography>
            <IconButton onClick={onClose} aria-label="Close" sx={{ width: 44, height: 44 }}>
              <Box component="svg" viewBox="0 0 24 24" aria-hidden sx={{ width: 18, height: 18 }}>
                <path d="M5 5L19 19M19 5L5 19" stroke="currentColor" strokeWidth="1.6" fill="none" />
              </Box>
            </IconButton>
          </Box>
          <DialogContent sx={{ p: { xs: 2, md: 3 } }}>
            <Box sx={{ display: 'grid', gap: { xs: 3, md: 4 }, gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.55fr) minmax(0, 1fr)' }, alignItems: 'start' }}>
              <Box sx={{ minWidth: 0 }}>
                {concept.kind === 'render' && concept.image ? (
                  <BeforeAfterSlider
                    label={`Compare the empty room with the ${style.name} concept`}
                    beforeLabel="Empty room"
                    afterLabel="Concept"
                    aspectRatio="3 / 2"
                    initial={35}
                    before={<InteriorImage name={beforeImage} alt="" sizes="(min-width: 900px) 760px, 100vw" />}
                    after={<ConceptMedia concept={concept} sizes="(min-width: 900px) 760px, 100vw" />}
                  />
                ) : (
                  <Box sx={{ aspectRatio: '3 / 2', border: `1px solid ${colors.line}` }}>
                    <ConceptMedia
                      concept={concept}
                      sizes="(min-width: 900px) 760px, 100vw"
                      label={`Drawn study of a ${roomLabel(concept.room).toLowerCase()} in the ${style.name} direction`}
                      animate
                      markers
                    />
                  </Box>
                )}
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                  {concept.kind === 'render'
                    ? 'Demonstration: a pre-made concept image of the same room and camera as the empty-room photograph. Not generated from a visitor’s photo.'
                    : 'Drawn study made in the browser from this direction’s palette. A demonstration, not a photograph or AI output.'}
                </Typography>
              </Box>
              <Box sx={{ display: 'grid', gap: 2.5, alignContent: 'start' }}>
                <Typography id={titleId} variant="h3" component="h2">
                  {concept.title}
                </Typography>
                <Typography color="text.secondary">{concept.summary}</Typography>
                <Box>
                  <Typography variant="overline" component="h3" sx={{ m: 0, pb: 0.75, borderBottom: `1px solid ${colors.ink}` }}>
                    Design moves
                  </Typography>
                  <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0 }}>
                    {concept.moves.map((move, i) => (
                      <Box component="li" key={move} sx={{ display: 'grid', gridTemplateColumns: '32px 1fr', gap: 1, py: 1.1, borderBottom: `1px solid ${colors.line}` }}>
                        <Typography variant="overline" component="span" sx={{ color: colors.copperDeep }}>
                          {String(i + 1).padStart(2, '0')}
                        </Typography>
                        <Typography component="span">{move}</Typography>
                      </Box>
                    ))}
                  </Box>
                </Box>
                <Box>
                  <Typography variant="overline" component="h3" sx={{ m: 0, pb: 0.75 }}>
                    Palette · {style.materials.join(' · ')}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 0.75 }}>
                    {style.swatches.map((swatch) => (
                      <Box key={swatch} sx={{ flex: 1, display: 'grid', gap: 0.5 }}>
                        <Box sx={{ height: 36, bgcolor: swatch, border: `1px solid ${colors.line}` }} />
                        <Typography variant="caption" color="text.secondary">
                          {swatch}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </Box>
                <Button variant="contained" size="large" onClick={() => onStart(concept)} sx={{ justifySelf: 'start' }}>
                  Start a project in {style.name}
                </Button>
              </Box>
            </Box>
          </DialogContent>
        </>
      )}
    </Dialog>
  );
}

export function ExploreScreen({ onNavigate }: { onNavigate: Navigate }) {
  const intent = useAppSelector((state) => state.navigation.intent);
  const [style, setStyle] = useState<StyleCode | null>(intent?.style ?? null);
  const [room, setRoom] = useState<RoomCode | null>(intent?.room ?? null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<Concept | null>(null);
  const [compareStyle, setCompareStyle] = useState<StyleCode>(intent?.style ?? 'japandi');
  const deferredQuery = useDeferredValue(query);

  const index = useMemo(() => concepts.map((concept) => ({ concept, text: searchText(concept) })), []);
  const results = useMemo(() => {
    const words = normalize(deferredQuery).split(/\s+/).filter(Boolean);
    return index
      .filter(({ concept, text }) => (!style || concept.style === style) && (!room || concept.room === room) && words.every((w) => text.includes(w)))
      .map(({ concept }) => concept);
  }, [index, style, room, deferredQuery]);

  const filtered = Boolean(style || room || query.trim());
  const compare = styleById(compareStyle);
  const startProject = (concept: Pick<Concept, 'style' | 'room'>) => onNavigate('studio', { style: concept.style, room: concept.room });

  const clearFilters = () => {
    setStyle(null);
    setRoom(null);
    setQuery('');
  };

  return (
    <>
      <SheetHeader
        sheet="E-200"
        label="Explore"
        note={`${concepts.length} concepts · ${interiorStyles.length} directions`}
        title={['Explore', 'the directions']}
        lede="Six interior directions, shown as concept renders of one living room and as drawn studies of other rooms. All of them are curated demonstrations."
        actions={
          <Button variant="contained" onClick={() => onNavigate('studio')}>
            Start a project
          </Button>
        }
      />

      {/* Same room, same camera: the empty photograph against each concept. */}
      <Section labelledBy="compare-title" sx={{ py: { xs: 7, md: 11 }, borderBottom: `1px solid ${colors.line}` }}>
        <Box sx={{ ...gridSx, rowGap: 3 }}>
          <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / span 4' }, display: 'grid', gap: 2.5, alignContent: 'start' }}>
            <SectionLabel index="01" label="Before / after" />
            <Typography id="compare-title" variant="h3" component="h2">
              One room, six directions.
            </Typography>
            <Typography color="text.secondary">
              Drag the line, or focus it and use the arrow keys, to compare the empty room with a concept. Every concept was made for this same room and
              camera position.
            </Typography>
            <Box role="radiogroup" aria-label="Direction to compare" sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.75 }}>
              {interiorStyles.map((s) => {
                const checked = s.id === compareStyle;
                return (
                  <ButtonBase
                    key={s.id}
                    role="radio"
                    aria-checked={checked}
                    onClick={() => setCompareStyle(s.id)}
                    sx={{
                      justifyContent: 'space-between',
                      minHeight: 44,
                      px: 1.5,
                      border: `1px solid ${checked ? colors.ink : colors.limestone}`,
                      bgcolor: checked ? colors.white : 'transparent',
                      fontSize: '0.9rem',
                      fontWeight: checked ? 650 : 500,
                    }}
                  >
                    {s.name}
                    <Box component="span" aria-hidden sx={{ width: 10, height: 10, bgcolor: s.swatches[1], border: `1px solid ${colors.line}` }} />
                  </ButtonBase>
                );
              })}
            </Box>
            <Button variant="outlined" onClick={() => startProject({ style: compareStyle, room: 'living-room' })} sx={{ justifySelf: 'start' }}>
              Start a project in {compare.name}
            </Button>
          </Box>
          <Box sx={{ gridColumn: { xs: '1 / -1', md: '5 / -1' }, minWidth: 0 }}>
            {compare.image && (
              <BeforeAfterSlider
                key={compareStyle}
                label={`Compare the empty room with the ${compare.name} concept`}
                beforeLabel="Empty room"
                afterLabel={compare.name}
                aspectRatio="3 / 2"
                before={<InteriorImage name={beforeImage} alt="" sizes="(min-width: 900px) 64vw, 100vw" />}
                after={<InteriorImage name={compare.image} alt="" sizes="(min-width: 900px) 64vw, 100vw" />}
              />
            )}
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              Concept render · {compare.name} · demonstration image, not generated from a visitor’s photo.
            </Typography>
          </Box>
        </Box>
      </Section>

      <Section labelledBy="catalogue-title" sx={{ py: { xs: 7, md: 11 } }}>
        <Box sx={{ ...gridSx, rowGap: 3, mb: { xs: 4, md: 6 } }}>
          <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / span 4' }, display: 'grid', gap: 2 }}>
            <SectionLabel index="02" label="Catalogue" />
            <Typography id="catalogue-title" variant="h3" component="h2">
              Concept sheets
            </Typography>
          </Box>
          <Box role="search" sx={{ gridColumn: { xs: '1 / -1', md: '5 / -1' }, display: 'grid', gap: 2 }}>
            <TextField
              type="search"
              label="Search concepts"
              placeholder="Try oak, terracotta, kitchen…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              autoComplete="off"
            />
            <FilterRow label="Direction" value={style} onChange={setStyle} options={interiorStyles.map((s) => ({ value: s.id, label: s.name }))} />
            <FilterRow label="Room" value={room} onChange={setRoom} options={ROOM_TYPES.map((r) => ({ value: r.code, label: r.label }))} />
          </Box>
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 3 }}>
          <Typography role="status" aria-live="polite" variant="overline" component="p" color="text.secondary" sx={{ m: 0 }}>
            Showing {results.length} of {concepts.length} concepts
          </Typography>
          {filtered && (
            <Button variant="text" color="inherit" size="small" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </Box>

        {results.length === 0 ? (
          <EmptyState
            title="No concept matches"
            description={`Nothing matches${query.trim() ? ` “${query.trim()}”` : ''}${style ? ` in ${styleById(style).name}` : ''}${room ? ` for a ${roomLabel(room).toLowerCase()}` : ''}. Clear the filters, or start a project in this direction anyway.`}
            action={
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'center' }}>
                <Button variant="outlined" onClick={clearFilters}>
                  Clear filters
                </Button>
                <Button variant="contained" onClick={() => onNavigate('studio', { style: style ?? undefined, room: room ?? undefined })}>
                  Start a project
                </Button>
              </Box>
            }
          />
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' }, columnGap: { xs: 2, md: 3 }, rowGap: { xs: 6, md: 8 } }}>
            {results.map((concept) => (
              <ConceptCard key={concept.id} concept={concept} onOpen={() => setOpen(concept)} />
            ))}
          </Box>
        )}
      </Section>

      <ConceptSheet
        concept={open}
        onClose={() => setOpen(null)}
        onStart={(concept) => {
          setOpen(null);
          startProject(concept);
        }}
      />
    </>
  );
}
