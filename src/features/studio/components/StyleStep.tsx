import { useFormikContext } from 'formik';
import { Box, TextField } from '@mui/material';
import { BUDGET_RANGES } from '../../../content/taxonomy';
import { interiorStyles } from '../../../content/styles';
import { InteriorImage } from '../../../components/common/InteriorImage';
import { colors } from '../../../theme/tokens';
import { NOTES_MAX } from '../constants';
import type { StudioFormValues } from '../types';
import { ChoiceTiles } from './ChoiceTiles';

/** S-02: the direction (one of the six styles), an optional budget and notes. */
export function StyleStep() {
  const { values, errors, touched, handleChange, handleBlur, setFieldValue, setFieldTouched } = useFormikContext<StudioFormValues>();
  const notesError = touched.notes && errors.notes;

  return (
    <Box sx={{ display: 'grid', gap: 5 }}>
      <ChoiceTiles
        name="interiorStyle"
        legend="Interior direction"
        value={values.interiorStyle}
        onChange={(value) => void setFieldValue('interiorStyle', value)}
        onBlur={() => void setFieldTouched('interiorStyle', true, false)}
        error={touched.interiorStyle && errors.interiorStyle}
        choices={interiorStyles.map((style) => ({
          value: style.id,
          label: style.name,
          hint: style.descriptor,
          media: (
            <Box sx={{ mb: 0.5 }}>
              <Box sx={{ aspectRatio: '4 / 3', overflow: 'hidden', bgcolor: colors.limestone }}>
                {style.image && <InteriorImage name={style.image} alt="" sizes="(min-width: 900px) 260px, 45vw" />}
              </Box>
              <Box aria-hidden sx={{ display: 'flex', height: 6 }}>
                {style.swatches.map((swatch) => (
                  <Box key={swatch} sx={{ flex: 1, bgcolor: swatch }} />
                ))}
              </Box>
            </Box>
          ),
        }))}
      />
      <ChoiceTiles
        name="budgetRange"
        legend="Budget (optional)"
        columns={{ xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(5, minmax(0, 1fr))' }}
        value={values.budgetRange}
        onChange={(value) => void setFieldValue('budgetRange', value)}
        error={touched.budgetRange && errors.budgetRange}
        choices={[...BUDGET_RANGES.map((b) => ({ value: b.code as string, label: b.label })), { value: '', label: 'Prefer not to say' }]}
      />
      <TextField
        name="notes"
        label="Notes (optional)"
        placeholder="What should stay, what bothers you, how the room is used…"
        multiline
        minRows={4}
        value={values.notes}
        onChange={handleChange}
        onBlur={handleBlur}
        error={Boolean(notesError)}
        helperText={notesError || `${values.notes.length} / ${NOTES_MAX} characters`}
      />
    </Box>
  );
}
