import { Form, Formik } from 'formik';
import { Alert, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, useMediaQuery, useTheme } from '@mui/material';
import { BUDGET_RANGES, ROOM_TYPES, toBudgetCode, toRoomCode, toStyleCode, type BudgetCode, type RoomCode, type StyleCode } from '../../../content/taxonomy';
import { interiorStyles } from '../../../content/styles';
import { NOTES_MAX, TITLE_MAX } from '../../studio/constants';
import { updateProject, type Project } from '../projectsService';

type Values = { title: string; roomType: RoomCode | ''; interiorStyle: StyleCode | ''; budgetRange: BudgetCode | ''; notes: string };

type Props = { project: Project; open: boolean; onClose: () => void; onSaved: (project: Project) => void };

/**
 * Edit every field of a project. Values are always written as stable codes;
 * an old or unknown stored value must be replaced before saving.
 */
export function EditProjectDialog({ project, open, onClose, onSaved }: Props) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const unknownRoom = toRoomCode(project.room_type) ? null : project.room_type;
  const unknownStyle = toStyleCode(project.interior_style) ? null : project.interior_style;
  const unknownBudget = project.budget_range && !toBudgetCode(project.budget_range) ? project.budget_range : null;

  function validate(values: Values) {
    const errors: Partial<Record<keyof Values, string>> = {};
    const title = values.title.trim();
    if (!title) errors.title = 'Give the project a name.';
    else if (title.length > TITLE_MAX) errors.title = `The name can be up to ${TITLE_MAX} characters.`;
    if (!values.roomType) errors.roomType = unknownRoom ? `“${unknownRoom}” is no longer offered. Choose a room type.` : 'Choose a room type.';
    if (!values.interiorStyle) errors.interiorStyle = unknownStyle ? `“${unknownStyle}” is no longer offered. Choose a direction.` : 'Choose a direction.';
    if (values.notes.length > NOTES_MAX) errors.notes = `Notes can be up to ${NOTES_MAX} characters.`;
    return errors;
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth fullScreen={fullScreen} maxWidth="sm" aria-labelledby="edit-project-title">
      <Formik<Values>
        initialValues={{
          title: project.title,
          roomType: toRoomCode(project.room_type) ?? '',
          interiorStyle: toStyleCode(project.interior_style) ?? '',
          budgetRange: toBudgetCode(project.budget_range) ?? '',
          notes: project.notes ?? '',
        }}
        initialTouched={{ roomType: Boolean(unknownRoom), interiorStyle: Boolean(unknownStyle) }}
        validate={validate}
        onSubmit={async (values, helpers) => {
          helpers.setStatus(null);
          try {
            onSaved(
              await updateProject(project.id, {
                title: values.title.trim(),
                room_type: values.roomType as RoomCode,
                interior_style: values.interiorStyle as StyleCode,
                budget_range: values.budgetRange || null,
                notes: values.notes.trim() || null,
              }),
            );
          } catch (err) {
            helpers.setStatus(err instanceof Error ? err.message : 'We could not save your changes. Please try again.');
          }
        }}
      >
        {({ values, errors, touched, handleChange, handleBlur, isSubmitting, status }) => (
          <Form noValidate>
            <DialogTitle id="edit-project-title">Edit project</DialogTitle>
            <DialogContent>
              <Stack spacing={2.5} sx={{ pt: 1 }}>
                {status && (
                  <Alert severity="error" role="alert">
                    {status}
                  </Alert>
                )}
                {unknownBudget && (
                  <Alert severity="info">The saved budget “{unknownBudget}” is no longer offered. Choose a range, or leave it unspecified.</Alert>
                )}
                <TextField
                  name="title"
                  label="Project name"
                  value={values.title}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={Boolean(touched.title && errors.title)}
                  helperText={(touched.title && errors.title) || `${values.title.trim().length} / ${TITLE_MAX}`}
                />
                <TextField
                  select
                  name="roomType"
                  label="Room type"
                  value={values.roomType}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={Boolean(touched.roomType && errors.roomType)}
                  helperText={touched.roomType && errors.roomType}
                >
                  {ROOM_TYPES.map((room) => (
                    <MenuItem key={room.code} value={room.code}>
                      {room.label}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  name="interiorStyle"
                  label="Direction"
                  value={values.interiorStyle}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={Boolean(touched.interiorStyle && errors.interiorStyle)}
                  helperText={touched.interiorStyle && errors.interiorStyle}
                >
                  {interiorStyles.map((style) => (
                    <MenuItem key={style.id} value={style.id}>
                      {style.name}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField select name="budgetRange" label="Budget (optional)" value={values.budgetRange} onChange={handleChange} onBlur={handleBlur}>
                  <MenuItem value="">Not specified</MenuItem>
                  {BUDGET_RANGES.map((range) => (
                    <MenuItem key={range.code} value={range.code}>
                      {range.label}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  name="notes"
                  label="Notes (optional)"
                  multiline
                  minRows={3}
                  value={values.notes}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={Boolean(touched.notes && errors.notes)}
                  helperText={(touched.notes && errors.notes) || `${values.notes.length} / ${NOTES_MAX}`}
                />
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 3 }}>
              <Button onClick={onClose} disabled={isSubmitting} color="inherit">
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={isSubmitting}
                startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" aria-hidden /> : undefined}
              >
                {isSubmitting ? 'Saving…' : 'Save changes'}
              </Button>
            </DialogActions>
          </Form>
        )}
      </Formik>
    </Dialog>
  );
}
