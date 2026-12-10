import type { StudioFormValues } from './types';

export const steps = [
  { code: 'S-01', label: 'Details', title: 'The room' },
  { code: 'S-02', label: 'Direction', title: 'A direction' },
  { code: 'S-03', label: 'Photo', title: 'A photograph' },
  { code: 'S-04', label: 'Review', title: 'Review and save' },
] as const;

export const REVIEW_STEP = steps.length - 1;

// Limits shared with the database checks (migration 001).
export const TITLE_MAX = 120;
export const NOTES_MAX = 2000;

// Photo rules (spec §12.4; the bucket enforces the same in migration 002).
export const allowedPhotoTypes = ['image/jpeg', 'image/png', 'image/webp'];
export const maxPhotoSize = 10 * 1024 * 1024; // 10 MB

export const initialValues: StudioFormValues = {
  title: '',
  roomType: '',
  interiorStyle: '',
  budgetRange: '',
  notes: '',
};
