import { toBudgetCode, toRoomCode, toStyleCode } from '../../content/taxonomy';
import { NOTES_MAX, TITLE_MAX } from './constants';
import type { StudioFormValues } from './types';

export type StudioErrors = Partial<Record<keyof StudioFormValues, string>>;

// Which fields belong to which step (used to mark them as touched on error).
export const fieldsByStep: Record<number, (keyof StudioFormValues)[]> = {
  0: ['title', 'roomType'],
  1: ['interiorStyle', 'budgetRange', 'notes'],
};

/** Validates only the fields of one step (Formik's built-in validate, no schema library). */
export function validateStep(values: StudioFormValues, step: number): StudioErrors {
  const errors: StudioErrors = {};
  if (step === 0) {
    const title = values.title.trim();
    if (!title) errors.title = 'Give the project a name.';
    else if (title.length > TITLE_MAX) errors.title = `The name can be up to ${TITLE_MAX} characters.`;
    if (!toRoomCode(values.roomType)) errors.roomType = 'Choose the room this project is for.';
  }
  if (step === 1) {
    if (!toStyleCode(values.interiorStyle)) errors.interiorStyle = 'Choose a direction for the room.';
    if (values.budgetRange && !toBudgetCode(values.budgetRange)) errors.budgetRange = 'Choose one of the budget ranges.';
    if (values.notes.length > NOTES_MAX) errors.notes = `Notes can be up to ${NOTES_MAX} characters.`;
  }
  return errors;
}

/** The first step with an error, or null when the whole form is valid. */
export function firstInvalidStep(values: StudioFormValues): { step: number; errors: StudioErrors } | null {
  for (const step of [0, 1]) {
    const errors = validateStep(values, step);
    if (Object.keys(errors).length) return { step, errors };
  }
  return null;
}
