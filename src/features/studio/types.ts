import type { BudgetCode, RoomCode, StyleCode } from '../../content/taxonomy';

/** Formik values. Choices hold the stable codes from src/content/taxonomy.ts; '' = not chosen. */
export type StudioFormValues = {
  title: string;
  roomType: RoomCode | '';
  interiorStyle: StyleCode | '';
  budgetRange: BudgetCode | '';
  notes: string;
};

/** The chosen room photo. `key` names it in Storage, so a retried save reuses the same object. */
export type PhotoSelection = { file: File; previewUrl: string; key: string; width: number; height: number };

export type StudioDraft = {
  values: StudioFormValues;
  activeStep: number;
  /** Chosen once per draft, so saving twice can never create two projects. */
  projectId: string;
};
