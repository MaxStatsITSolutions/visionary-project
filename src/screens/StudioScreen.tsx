import { useEffect, useRef, useState } from 'react';
import { Form, Formik, type FormikErrors, type FormikTouched } from 'formik';
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material';
import { DetailsStep } from '../features/studio/components/DetailsStep';
import { DraftSaver } from '../features/studio/components/DraftSaver';
import { PhotoStep } from '../features/studio/components/PhotoStep';
import { ReviewStep } from '../features/studio/components/ReviewStep';
import { StepIndex } from '../features/studio/components/StepIndex';
import { StyleStep } from '../features/studio/components/StyleStep';
import { initialValues, REVIEW_STEP, steps } from '../features/studio/constants';
import { clearDraft, loadDraft, newProjectId } from '../features/studio/draft';
import { ProjectIdConflict, saveStudioProject, type SavePhase } from '../features/studio/saveProject';
import type { StudioFormValues } from '../features/studio/types';
import { usePhotoSelection } from '../features/studio/usePhotoSelection';
import { fieldsByStep, firstInvalidStep, validateStep } from '../features/studio/validation';
import { openProject } from '../features/navigation/navigationSlice';
import { isSupabaseConfigured, notConfiguredMessage } from '../lib/supabase';
import { styleLabel } from '../content/taxonomy';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { SheetHeader } from '../components/layout/SheetHeader';
import { Section } from '../components/layout/Section';
import { gridSx } from '../components/layout/grid';
import { colors } from '../theme/tokens';
import { reducedMotion } from '../motion/engine';
import type { Navigate } from '../types/navigation';

const touchedFor = (step: number): FormikTouched<StudioFormValues> =>
  Object.fromEntries((fieldsByStep[step] ?? []).map((field) => [field, true]));

export function StudioScreen({ onNavigate }: { onNavigate: Navigate }) {
  const dispatch = useAppDispatch();
  const { status: authStatus, user } = useAppSelector((state) => state.auth);
  const intent = useAppSelector((state) => state.navigation.intent);

  // Read once when Studio opens: the saved draft, plus a direction or room
  // chosen on Home / Explore (which wins over the draft's).
  const [start] = useState(() => {
    const draft = loadDraft();
    const values: StudioFormValues = {
      ...(draft?.values ?? initialValues),
      ...(intent?.style ? { interiorStyle: intent.style } : {}),
      ...(intent?.room ? { roomType: intent.room } : {}),
    };
    return { draft, values, fromIntent: Boolean(intent?.style || intent?.room) };
  });

  const [formKey, setFormKey] = useState(0);
  const [initial, setInitial] = useState(start.values);
  const [projectId, setProjectId] = useState(() => start.draft?.projectId ?? newProjectId());
  const [activeStep, setActiveStep] = useState(start.draft?.activeStep ?? 0);
  const [notice, setNotice] = useState<string | null>(() => {
    if (start.draft && start.fromIntent) return `We restored your draft and set the direction to ${styleLabel(start.values.interiorStyle)}.`;
    if (start.draft) return 'We restored your draft from this device.';
    if (intent?.style) return `Direction set to ${styleLabel(intent.style)}. Name the project and choose the room to continue.`;
    return null;
  });
  const [saved, setSaved] = useState<{ id: string; title: string } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [phase, setPhase] = useState<SavePhase | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const saving = useRef(false);

  const { photo, photoError, checking, restored, photoConfirmed, setPhotoConfirmed, selectPhoto, removePhoto } = usePhotoSelection();

  // Move focus to the new step's heading, so keyboard and screen-reader users follow along.
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const firstStepRender = useRef(true);
  useEffect(() => {
    if (firstStepRender.current) {
      firstStepRender.current = false;
      return;
    }
    panelHeading.current?.focus({ preventScroll: true });
    panelHeading.current?.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [activeStep, saved]);

  function startOver() {
    clearDraft();
    removePhoto();
    setProjectId(newProjectId());
    setInitial(initialValues);
    setActiveStep(0);
    setSaved(null);
    setSaveError(null);
    setConfirmError(null);
    setNotice(null);
    setFormKey((key) => key + 1); // Formik starts again with empty fields
  }

  const canSave = isSupabaseConfigured && authStatus === 'signedIn' && Boolean(user);

  const account = !isSupabaseConfigured ? (
    <Alert severity="info">{notConfiguredMessage} You can still go through every step; nothing is sent anywhere.</Alert>
  ) : authStatus === 'loading' ? (
    <Box role="status" sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
      <CircularProgress size={16} thickness={4} sx={{ color: colors.copper }} aria-hidden />
      <Typography variant="body2">Checking whether you are signed in…</Typography>
    </Box>
  ) : authStatus === 'signedOut' ? (
    <Box sx={{ p: 2.5, border: `1px solid ${colors.ink}`, bgcolor: colors.white, display: 'grid', gap: 1.5, justifyItems: 'start' }}>
      <Typography sx={{ fontWeight: 600 }}>Sign in to save this project</Typography>
      <Typography variant="body2" color="text.secondary">
        Projects belong to an account. Your draft{photo ? ', including the photo,' : ''} stays on this device while you open the sign-in email, and Studio
        opens again afterwards.
      </Typography>
      <Button type="button" variant="contained" onClick={() => onNavigate('auth', { returnTo: 'studio' })}>
        Sign in to save
      </Button>
    </Box>
  ) : (
    <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
      Saving to the account <strong>{user?.email ?? 'you are signed in with'}</strong>.
    </Typography>
  );

  return (
    <>
      <SheetHeader
        sheet="S-100"
        label="Studio"
        note="Four sheets · draft kept on this device"
        title={['Draw up', 'a new project']}
        lede="Name the room, choose a direction, add a photo if you like, and check everything on one sheet before it is saved to your private projects."
      />

      <Section sx={{ py: { xs: 5, md: 8 } }}>
        {saved ? (
          <Box sx={{ ...gridSx, rowGap: 4 }}>
            <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / span 8' }, border: `1px solid ${colors.ink}`, bgcolor: colors.white, p: { xs: 3, md: 5 } }}>
              <Typography variant="overline" component="p" sx={{ m: 0, color: colors.copperDeep }}>
                Saved · issued for your projects
              </Typography>
              <Typography ref={panelHeading} tabIndex={-1} variant="h3" component="h2" sx={{ mt: 1.5, outline: 'none', overflowWrap: 'anywhere' }}>
                {saved.title}
              </Typography>
              <Typography role="status" color="text.secondary" sx={{ mt: 2, maxWidth: 520 }}>
                Your project is saved to your account. The draft on this device has been cleared.
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 4 }}>
                <Button variant="contained" onClick={() => dispatch(openProject(saved.id))}>
                  Open the project
                </Button>
                <Button variant="outlined" onClick={() => onNavigate('projects')}>
                  My projects
                </Button>
                <Button variant="text" color="inherit" onClick={startOver}>
                  Start another project
                </Button>
              </Box>
            </Box>
          </Box>
        ) : (
          <Formik<StudioFormValues>
            key={formKey}
            initialValues={initial}
            validate={(values) => validateStep(values, activeStep)}
            onSubmit={async (values, helpers) => {
              // Enter in a field on an earlier step means "next", not "save".
              if (activeStep < REVIEW_STEP) {
                const errors = validateStep(values, activeStep);
                if (Object.keys(errors).length) {
                  helpers.setTouched(touchedFor(activeStep), false);
                  return;
                }
                setActiveStep((s) => s + 1);
                return;
              }
              if (saving.current) return; // no double saves
              const invalid = firstInvalidStep(values);
              if (invalid) {
                setActiveStep(invalid.step);
                helpers.setErrors(invalid.errors as FormikErrors<StudioFormValues>);
                helpers.setTouched(touchedFor(invalid.step), false);
                return;
              }
              if (photo && !photoConfirmed) {
                setConfirmError('Confirm the upload, or remove the photo to save without it.');
                return;
              }
              if (!canSave || !user) return;

              saving.current = true;
              setSaveError(null);
              try {
                const result = await saveStudioProject({
                  projectId,
                  userId: user.id,
                  values,
                  photo: photo && photoConfirmed ? photo : null,
                  onPhase: setPhase,
                });
                clearDraft();
                removePhoto(); // also forgets the photo kept on this device
                setNotice(null);
                setSaved({ id: result.id, title: values.title.trim() });
              } catch (err) {
                if (err instanceof ProjectIdConflict) setProjectId(newProjectId());
                setSaveError(err instanceof Error ? err.message : 'We could not save your project. Please try again; your draft is kept.');
              } finally {
                saving.current = false;
                setPhase(null);
              }
            }}
          >
            {({ values, isSubmitting, setTouched }) => {
              const valid = [0, 1].map((s) => Object.keys(validateStep(values, s)).length === 0);
              const done = [valid[0], valid[1], Boolean(photo), false];
              const reachable = (step: number) => step <= activeStep || valid.slice(0, Math.min(step, 2)).every(Boolean);
              const goTo = (step: number) => {
                if (step > activeStep) {
                  for (let s = activeStep; s < Math.min(step, 2); s++) {
                    if (!valid[s]) {
                      setActiveStep(s);
                      void setTouched(touchedFor(s), true);
                      return;
                    }
                  }
                }
                setActiveStep(step);
              };
              const next = () => goTo(activeStep + 1);
              const busy = isSubmitting || checking;
              const step = steps[activeStep];

              return (
                <Form noValidate>
                  <DraftSaver activeStep={activeStep} projectId={projectId} />
                  <Box sx={{ ...gridSx, rowGap: 4 }}>
                    <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / span 3' } }}>
                      <Box sx={{ position: { md: 'sticky' }, top: { md: 100 } }}>
                        <StepIndex active={activeStep} done={done} canOpen={reachable} onSelect={goTo} />
                        <Button type="button" variant="text" color="inherit" size="small" onClick={startOver} sx={{ mt: 2, display: { xs: 'none', md: 'inline-flex' } }}>
                          Start over
                        </Button>
                      </Box>
                    </Box>

                    <Box component="section" aria-labelledby="studio-step-title" sx={{ gridColumn: { xs: '1 / -1', md: '4 / -1' }, minWidth: 0 }}>
                      {notice && (
                        <Alert
                          severity="info"
                          onClose={() => setNotice(null)}
                          action={
                            <Button type="button" color="inherit" size="small" onClick={startOver}>
                              Start over
                            </Button>
                          }
                          sx={{ mb: 3, alignItems: 'center' }}
                        >
                          {notice}
                        </Alert>
                      )}

                      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 2, pb: 1.5, mb: 4, borderBottom: `1px solid ${colors.ink}` }}>
                        <Typography variant="overline" component="span" sx={{ color: colors.copperDeep }}>
                          {step.code}
                        </Typography>
                        <Typography
                          id="studio-step-title"
                          ref={panelHeading}
                          tabIndex={-1}
                          variant="h3"
                          component="h2"
                          sx={{ outline: 'none', scrollMarginTop: 100 }}
                        >
                          {step.title}
                        </Typography>
                        <Typography variant="overline" component="span" color="text.secondary" sx={{ ml: 'auto', whiteSpace: 'nowrap' }}>
                          {activeStep + 1} / {steps.length}
                        </Typography>
                      </Box>

                      <Box key={activeStep} sx={{ animation: 'vz-fade 600ms var(--ease) both' }}>
                        {activeStep === 0 && <DetailsStep />}
                        {activeStep === 1 && <StyleStep />}
                        {activeStep === 2 && (
                          <PhotoStep photo={photo} photoError={photoError} checking={checking} restored={restored} onSelect={selectPhoto} onRemove={removePhoto} />
                        )}
                        {activeStep === 3 && (
                          <ReviewStep
                            photo={photo}
                            photoConfirmed={photoConfirmed}
                            confirmError={confirmError}
                            onConfirmChange={(checked) => {
                              setPhotoConfirmed(checked);
                              if (checked) setConfirmError(null);
                            }}
                            onEditStep={goTo}
                            account={account}
                          />
                        )}
                      </Box>

                      <Box aria-live="assertive">
                        {saveError && (
                          <Alert severity="error" sx={{ mt: 4 }}>
                            {saveError}
                          </Alert>
                        )}
                      </Box>

                      <Box
                        sx={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 1.5,
                          mt: 5,
                          pt: 2.5,
                          borderTop: `1px solid ${colors.ink}`,
                        }}
                      >
                        <Button type="button" variant="text" color="inherit" disabled={activeStep === 0 || isSubmitting} onClick={() => setActiveStep((s) => s - 1)}>
                          ← Back
                        </Button>
                        {activeStep < REVIEW_STEP ? (
                          <Button type="button" variant="contained" onClick={next} disabled={busy}>
                            Next: {steps[activeStep + 1].label} →
                          </Button>
                        ) : (
                          <Button
                            type="submit"
                            variant="contained"
                            disabled={isSubmitting || !canSave}
                            startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" aria-hidden /> : undefined}
                          >
                            {phase === 'uploading' ? 'Uploading photo…' : phase === 'saving' || isSubmitting ? 'Saving project…' : 'Save project'}
                          </Button>
                        )}
                      </Box>
                      <Box role="status" aria-live="polite" sx={{ mt: 1, minHeight: 20 }}>
                        <Typography variant="caption" color="text.secondary">
                          {phase === 'uploading' ? 'Uploading your photo to your private folder…' : phase === 'saving' ? 'Saving the project…' : ''}
                        </Typography>
                      </Box>
                      <Button type="button" variant="text" color="inherit" size="small" onClick={startOver} sx={{ mt: 1, display: { md: 'none' } }}>
                        Start over
                      </Button>
                    </Box>
                  </Box>
                </Form>
              );
            }}
          </Formik>
        )}
      </Section>
    </>
  );
}
