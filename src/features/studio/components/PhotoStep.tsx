import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material';
import { colors } from '../../../theme/tokens';
import type { PhotoSelection } from '../types';

type PhotoStepProps = {
  photo: PhotoSelection | null;
  photoError: string | null;
  checking: boolean;
  restored: boolean;
  onSelect: (file: File) => void;
  onRemove: () => void;
};

const TIPS = [
  ['Frame', 'Stand in a corner at eye height; landscape, whole room in view.'],
  ['Light', 'Daylight, lamps off, curtains open.'],
  ['File', 'JPEG, PNG or WebP, up to 10 MB, at least 480 px on the short side.'],
  ['Privacy', 'Uploaded only when you save, to your own private folder. Only your account can open it.'],
] as const;

const megabytes = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

/** S-03: an optional photo of the room, checked and previewed on this device. */
export function PhotoStep({ photo, photoError, checking, restored, onSelect, onRemove }: PhotoStepProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // lets the user pick the same file again
    if (file) onSelect(file);
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) onSelect(file);
  }

  const choose = () => inputRef.current?.click();

  return (
    <Box sx={{ display: 'grid', gap: 4, gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.6fr) minmax(0, 1fr)' }, alignItems: 'start' }}>
      <Box sx={{ display: 'grid', gap: 2, minWidth: 0 }}>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleChange} />

        {photo ? (
          <Box component="figure" sx={{ m: 0, display: 'grid', gap: 1.5 }}>
            <Box sx={{ position: 'relative', bgcolor: colors.ink, aspectRatio: '3 / 2', overflow: 'hidden' }}>
              <Box component="img" src={photo.previewUrl} alt="Preview of your room photo" sx={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              <Box aria-hidden sx={{ position: 'absolute', inset: 10, border: `1px solid rgba(244,241,234,0.5)`, pointerEvents: 'none' }} />
            </Box>
            <Typography component="figcaption" variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
              {photo.file.name} · {megabytes(photo.file.size)} · {photo.width} × {photo.height} px
              {restored && ' · restored from your draft on this device'}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button type="button" variant="outlined" onClick={choose} disabled={checking}>
                Replace photo
              </Button>
              <Button type="button" variant="text" color="inherit" onClick={onRemove} disabled={checking}>
                Remove photo
              </Button>
            </Box>
          </Box>
        ) : (
          <Box
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            sx={{
              position: 'relative',
              display: 'grid',
              justifyItems: 'center',
              alignContent: 'center',
              gap: 2,
              textAlign: 'center',
              minHeight: { xs: 260, md: 340 },
              p: 3,
              border: `1px dashed ${dragging ? colors.copper : colors.inkSoft}`,
              bgcolor: dragging ? colors.white : 'transparent',
              transition: 'background-color 240ms var(--ease), border-color 240ms var(--ease)',
            }}
          >
            <Box component="svg" viewBox="0 0 120 80" aria-hidden sx={{ width: 120, color: colors.inkSoft }}>
              <rect x="1" y="1" width="118" height="78" fill="none" stroke="currentColor" strokeDasharray="3 3" />
              <path d="M10 70 L40 42 L58 58 L78 34 L110 70 Z" fill="none" stroke="currentColor" />
              <circle cx="88" cy="20" r="7" fill="none" stroke="currentColor" />
              <path d="M1 10 H8 M1 70 H8 M112 10 H119 M112 70 H119" stroke="currentColor" />
            </Box>
            <Typography sx={{ fontWeight: 600 }}>Drop a photo of the room here</Typography>
            <Typography variant="body2" color="text.secondary">
              or
            </Typography>
            <Button type="button" variant="contained" onClick={choose} disabled={checking}>
              Choose a photo
            </Button>
            <Typography variant="caption" color="text.secondary">
              Optional: you can save the project without one.
            </Typography>
          </Box>
        )}

        <Box aria-live="polite">
          {checking && (
            <Box role="status" sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <CircularProgress size={16} thickness={4} sx={{ color: colors.copper }} aria-hidden />
              <Typography variant="body2">Checking the photo…</Typography>
            </Box>
          )}
        </Box>
        {photoError && (
          <Alert severity="error" role="alert">
            {photoError}
          </Alert>
        )}
      </Box>

      <Box component="aside" aria-label="Photo guidance">
        <Typography variant="overline" component="p" color="text.secondary" sx={{ m: 0, pb: 1, borderBottom: `1px solid ${colors.ink}` }}>
          Survey notes
        </Typography>
        <Box component="dl" sx={{ m: 0 }}>
          {TIPS.map(([term, text], i) => (
            <Box key={term} sx={{ display: 'grid', gridTemplateColumns: '36px 1fr', gap: 1, py: 1.75, borderBottom: `1px solid ${colors.line}` }}>
              <Typography variant="overline" component="span" aria-hidden sx={{ color: colors.copperDeep }}>
                {String(i + 1).padStart(2, '0')}
              </Typography>
              <Box>
                <Typography component="dt" sx={{ fontWeight: 600 }}>
                  {term}
                </Typography>
                <Typography component="dd" variant="body2" color="text.secondary" sx={{ m: 0 }}>
                  {text}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
