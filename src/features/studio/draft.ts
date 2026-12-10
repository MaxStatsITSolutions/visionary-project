import { toBudgetCode, toRoomCode, toStyleCode } from '../../content/taxonomy';
import { initialValues, steps } from './constants';
import type { StudioDraft, StudioFormValues } from './types';
import { uuid } from '../../lib/uuid';

const DRAFT_KEY = 'visionary:studio-draft-v2';

export const newProjectId = () => uuid();

/**
 * Older drafts stored display labels ("Living room", "Japandi"); they are
 * turned into codes here. Anything unknown is dropped, so the step asks again.
 */
function normalize(values: Partial<Record<keyof StudioFormValues, unknown>>): StudioFormValues {
  const text = (v: unknown) => (typeof v === 'string' ? v : '');
  return {
    title: text(values.title),
    roomType: toRoomCode(text(values.roomType)) ?? '',
    interiorStyle: toStyleCode(text(values.interiorStyle)) ?? '',
    budgetRange: toBudgetCode(text(values.budgetRange)) ?? '',
    notes: text(values.notes),
  };
}

export function loadDraft(): StudioDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { values?: Partial<Record<keyof StudioFormValues, unknown>>; activeStep?: unknown; projectId?: unknown };
    if (!data.values || typeof data.activeStep !== 'number') return null;
    const values = normalize(data.values);
    const empty = JSON.stringify(values) === JSON.stringify(initialValues);
    if (empty && data.activeStep === 0) return null;
    return {
      values,
      activeStep: Math.min(Math.max(Math.round(data.activeStep), 0), steps.length - 1),
      projectId: typeof data.projectId === 'string' && /^[0-9a-f-]{36}$/i.test(data.projectId) ? data.projectId : newProjectId(),
    };
  } catch {
    return null; // damaged draft or storage unavailable
  }
}

export function saveDraft(draft: StudioDraft) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage full or blocked: Studio keeps working without a draft.
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // nothing to do
  }
}
