import { useFormikContext } from 'formik';
import { Box, TextField } from '@mui/material';
import { ROOM_TYPES } from '../../../content/taxonomy';
import { TITLE_MAX } from '../constants';
import type { StudioFormValues } from '../types';
import { ChoiceTiles } from './ChoiceTiles';

const ROOM_HINTS: Record<(typeof ROOM_TYPES)[number]['code'], string> = {
  'living-room': 'Sofa, light, gathering',
  bedroom: 'Rest, storage, calm',
  kitchen: 'Work surfaces, storage',
  bathroom: 'Wet zones, tile, light',
  'home-office': 'Desk, focus, shelving',
  'dining-room': 'Table, pendant, sideboard',
};

export function DetailsStep() {
  const { values, errors, touched, handleChange, handleBlur, setFieldValue, setFieldTouched } = useFormikContext<StudioFormValues>();
  const titleError = touched.title && errors.title;

  return (
    <Box sx={{ display: 'grid', gap: 5 }}>
      <TextField
        name="title"
        label="Project name"
        placeholder="e.g. North-facing living room"
        autoComplete="off"
        value={values.title}
        onChange={handleChange}
        onBlur={handleBlur}
        error={Boolean(titleError)}
        helperText={titleError || `${values.title.trim().length} / ${TITLE_MAX} characters`}
        slotProps={{ htmlInput: { maxLength: TITLE_MAX + 20 } }}
      />
      <ChoiceTiles
        name="roomType"
        legend="Room type"
        choices={ROOM_TYPES.map((room) => ({ value: room.code, label: room.label, hint: ROOM_HINTS[room.code] }))}
        value={values.roomType}
        onChange={(value) => void setFieldValue('roomType', value)}
        onBlur={() => void setFieldTouched('roomType', true, false)}
        error={touched.roomType && errors.roomType}
      />
    </Box>
  );
}
