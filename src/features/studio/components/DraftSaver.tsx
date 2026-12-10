import { useEffect } from 'react';
import { useFormikContext } from 'formik';
import { saveDraft } from '../draft';
import type { StudioFormValues } from '../types';

/** Invisible: keeps the draft in localStorage as the form changes. */
export function DraftSaver({ activeStep, projectId }: { activeStep: number; projectId: string }) {
  const { values } = useFormikContext<StudioFormValues>();

  useEffect(() => {
    const id = window.setTimeout(() => saveDraft({ values, activeStep, projectId }), 250);
    return () => window.clearTimeout(id);
  }, [values, activeStep, projectId]);

  return null;
}
