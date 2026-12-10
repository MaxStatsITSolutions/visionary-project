import type { ReactNode } from 'react';
import { useFormikContext } from 'formik';
import { Box, Button, Checkbox, FormControlLabel, FormHelperText, Typography } from '@mui/material';
import { budgetLabel, roomLabel, styleLabel, toStyleCode } from '../../../content/taxonomy';
import { styleById } from '../../../content/styles';
import { InteriorImage } from '../../../components/common/InteriorImage';
import { colors } from '../../../theme/tokens';
import type { PhotoSelection, StudioFormValues } from '../types';

function Row({ label, value, onEdit }: { label: string; value: ReactNode; onEdit: () => void }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr auto', sm: '140px 1fr auto' }, gap: { xs: 0.5, sm: 2 }, alignItems: 'baseline', py: 1.5, borderBottom: `1px solid ${colors.line}` }}>
      <Typography component="dt" variant="overline" color="text.secondary" sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
        {label}
      </Typography>
      <Typography component="dd" sx={{ m: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', minWidth: 0 }}>
        {value}
      </Typography>
      <Button type="button" size="small" variant="text" color="inherit" onClick={onEdit} aria-label={`Edit ${label.toLowerCase()}`} sx={{ minHeight: 44 }}>
        Edit
      </Button>
    </Box>
  );
}

type ReviewStepProps = {
  photo: PhotoSelection | null;
  photoConfirmed: boolean;
  confirmError: string | null;
  onConfirmChange: (confirmed: boolean) => void;
  onEditStep: (step: number) => void;
  /** Who will own the project (sign-in state), drawn by the screen. */
  account: ReactNode;
};

/** S-04: everything on one sheet before saving. */
export function ReviewStep({ photo, photoConfirmed, confirmError, onConfirmChange, onEditStep, account }: ReviewStepProps) {
  const { values } = useFormikContext<StudioFormValues>();
  const style = toStyleCode(values.interiorStyle);
  const reference = style ? styleById(style) : null;

  return (
    <Box sx={{ display: 'grid', gap: 5, gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.3fr) minmax(0, 1fr)' }, alignItems: 'start' }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h5" component="h3" sx={{ mb: 1 }}>
          Schedule
        </Typography>
        <Box component="dl" sx={{ m: 0, borderTop: `1px solid ${colors.ink}` }}>
          <Row label="Project name" value={values.title.trim()} onEdit={() => onEditStep(0)} />
          <Row label="Room" value={roomLabel(values.roomType)} onEdit={() => onEditStep(0)} />
          <Row label="Direction" value={styleLabel(values.interiorStyle)} onEdit={() => onEditStep(1)} />
          <Row label="Budget" value={budgetLabel(values.budgetRange)} onEdit={() => onEditStep(1)} />
          <Row label="Notes" value={values.notes.trim() || 'No notes'} onEdit={() => onEditStep(1)} />
          <Row label="Photo" value={photo ? photo.file.name : 'No photo'} onEdit={() => onEditStep(2)} />
        </Box>

        {photo && (
          <Box sx={{ mt: 3, display: 'grid', gridTemplateColumns: '96px 1fr', gap: 2, alignItems: 'start' }}>
            <Box component="img" src={photo.previewUrl} alt="Your room photo" sx={{ width: 96, height: 72, objectFit: 'cover', bgcolor: colors.ink }} />
            <Box>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={photoConfirmed}
                    onChange={(event) => onConfirmChange(event.target.checked)}
                    slotProps={{ input: { 'aria-describedby': confirmError ? 'photo-confirm-error' : 'photo-confirm-note' } }}
                  />
                }
                label="Upload this photo to my private project folder."
              />
              <Typography id="photo-confirm-note" variant="body2" color="text.secondary">
                It is sent only when you save, and only your account can open it.
              </Typography>
              {confirmError && (
                <FormHelperText id="photo-confirm-error" error sx={{ mx: 0 }}>
                  {confirmError}
                </FormHelperText>
              )}
            </Box>
          </Box>
        )}

        <Box sx={{ mt: 4 }}>{account}</Box>
      </Box>

      {reference?.image && (
        <Box component="figure" sx={{ m: 0 }}>
          <Box sx={{ aspectRatio: '3 / 2', overflow: 'hidden', bgcolor: colors.limestone }}>
            <InteriorImage name={reference.image} alt={`Reference concept of a living room in the ${reference.name} direction`} sizes="(min-width: 1200px) 420px, 90vw" />
          </Box>
          <Typography component="figcaption" variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            Reference concept · {reference.name}. A pre-made demonstration image of this direction, shown for orientation. It is not generated from your
            photo, and VISIONARY does not generate images yet.
          </Typography>
        </Box>
      )}
    </Box>
  );
}
