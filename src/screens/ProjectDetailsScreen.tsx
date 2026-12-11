import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Typography } from '@mui/material';
import type { Navigate } from '../types/navigation';
import { colors, fonts } from '../theme/tokens';
import { deleteProject, getProject, noteDeleted, type Project } from '../features/projects/projectsService';
import { ProjectsGate } from '../features/projects/components/ProjectsGate';
import { DemoNotice } from '../features/demo/DemoNotice';
import { ProjectPhoto } from '../features/projects/components/ProjectPhoto';
import { EditProjectDialog } from '../features/projects/components/EditProjectDialog';
import { formatDate } from '../features/projects/format';
import { budgetLabel, roomLabel, styleLabel, toStyleCode } from '../content/taxonomy';
import { styleById } from '../content/styles';
import { InteriorImage } from '../components/common/InteriorImage';
import { EmptyState, ErrorState, LoadingState } from '../components/common/StateViews';
import { SheetHeader } from '../components/layout/SheetHeader';
import { Section } from '../components/layout/Section';
import { gridSx } from '../components/layout/grid';

type LoadState = { status: 'loading' } | { status: 'error'; message: string } | { status: 'missing' } | { status: 'ready'; project: Project };

const cell = {
  px: 1.5,
  py: 1.1,
  borderBottom: `1px solid ${colors.ink}`,
  fontFamily: fonts.mono,
  fontSize: '0.76rem',
  letterSpacing: '0.04em',
  lineHeight: 1.45,
} as const;

function BackLink({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <Button variant="text" color="inherit" onClick={() => onNavigate('projects')} sx={{ px: 0 }}>
      ← My projects
    </Button>
  );
}

function Header({ title, onNavigate }: { title: string[]; onNavigate: Navigate }) {
  return <SheetHeader sheet="P-100" label="Project sheet" note="Private to your account" title={title} actions={<BackLink onNavigate={onNavigate} />} />;
}

function Details({ projectId, onNavigate }: { projectId: string; onNavigate: Navigate }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getProject(projectId)
      .then((project) => !cancelled && setState(project ? { status: 'ready', project } : { status: 'missing' }))
      .catch((err: unknown) => !cancelled && setState({ status: 'error', message: err instanceof Error ? err.message : 'Something went wrong.' }));
    return () => {
      cancelled = true;
    };
  }, [projectId, attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  if (state.status !== 'ready') {
    return (
      <>
        <Header title={['Project sheet']} onNavigate={onNavigate} />
        <Section sx={{ py: { xs: 5, md: 8 } }}>
          {state.status === 'loading' && <LoadingState label="Loading the project" />}
          {state.status === 'error' && <ErrorState title="This project did not load" description={state.message} onRetry={retry} />}
          {state.status === 'missing' && (
            <EmptyState
              title="Project not found"
              description="It may have been deleted, or it belongs to another account."
              action={
                <Button variant="outlined" onClick={() => onNavigate('projects')}>
                  Back to my projects
                </Button>
              }
            />
          )}
        </Section>
      </>
    );
  }

  const { project } = state;
  const styleCode = toStyleCode(project.interior_style);
  const reference = styleCode ? styleById(styleCode) : null;
  const rows: [string, string][] = [
    ['Room', roomLabel(project.room_type)],
    ['Direction', styleLabel(project.interior_style)],
    ['Budget', budgetLabel(project.budget_range)],
    ['Photo', project.photo_path ? 'Private upload' : 'No photo'],
    ['Created', formatDate(project.created_at)],
    ['Updated', formatDate(project.updated_at)],
  ];

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteProject(project);
      noteDeleted(project.title);
      onNavigate('projects');
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'We could not delete this project. Please try again.');
      setDeleting(false);
      // Show what is actually stored now (e.g. the photo may already be gone).
      getProject(project.id)
        .then((fresh) => fresh && setState({ status: 'ready', project: fresh }))
        .catch(() => undefined);
    }
  };

  return (
    <>
      <Header title={[project.title]} onNavigate={onNavigate} />
      <Section sx={{ py: { xs: 5, md: 8 } }}>
        <DemoNotice />
        <Box sx={{ ...gridSx, rowGap: 5, alignItems: 'start' }}>
          <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / span 7' }, minWidth: 0 }}>
            <ProjectPhoto path={project.photo_path} alt={`Your photo of the room for ${project.title}`} room={project.room_type} style={project.interior_style} eager />
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              {project.photo_path
                ? 'Private photo. It is shown through a link that expires after 10 minutes.'
                : 'No photo was added. The drawing is a generic study of the room type and direction.'}
            </Typography>
          </Box>

          <Box sx={{ gridColumn: { xs: '1 / -1', md: '8 / -1' }, display: 'grid', gap: 3, minWidth: 0 }}>
            {savedNotice && (
              <Alert severity="success" role="status" onClose={() => setSavedNotice(false)}>
                Changes saved.
              </Alert>
            )}

            <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', border: `1px solid ${colors.ink}`, bgcolor: colors.white }}>
              {rows.map(([k, v], i) => (
                <Box key={k} sx={{ display: 'contents' }}>
                  <Box component="dt" sx={{ ...cell, textTransform: 'uppercase', color: colors.inkSoft, borderRight: `1px solid ${colors.ink}`, ...(i === rows.length - 1 && { borderBottom: 0 }) }}>
                    {k}
                  </Box>
                  <Box component="dd" sx={{ ...cell, m: 0, overflowWrap: 'anywhere', ...(i === rows.length - 1 && { borderBottom: 0 }) }}>
                    {v}
                  </Box>
                </Box>
              ))}
            </Box>

            <Box>
              <Typography variant="overline" component="h2" color="text.secondary" sx={{ m: 0 }}>
                Notes
              </Typography>
              <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{project.notes || 'No notes yet.'}</Typography>
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              <Button variant="contained" onClick={() => setEditing(true)}>
                Edit project
              </Button>
              <Button variant="outlined" color="error" onClick={() => setConfirmDelete(true)}>
                Delete…
              </Button>
            </Box>

            {reference?.image && (
              <Box component="figure" sx={{ m: 0, mt: 2, pt: 2, borderTop: `1px solid ${colors.line}`, display: 'grid', gridTemplateColumns: '120px 1fr', gap: 2, alignItems: 'start' }}>
                <Box sx={{ aspectRatio: '3 / 2', overflow: 'hidden' }}>
                  <InteriorImage name={reference.image} alt="" sizes="120px" />
                </Box>
                <Box component="figcaption">
                  <Typography variant="overline" component="p" color="text.secondary" sx={{ m: 0 }}>
                    Reference concept · demonstration
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    A pre-made {reference.name} concept for orientation, not generated from your photo.
                  </Typography>
                  <Button size="small" variant="text" color="inherit" sx={{ px: 0, mt: 0.5 }} onClick={() => onNavigate('explore', { style: reference.id })}>
                    Explore {reference.name} →
                  </Button>
                </Box>
              </Box>
            )}
          </Box>
        </Box>
      </Section>

      <EditProjectDialog
        key={project.updated_at}
        project={project}
        open={editing}
        onClose={() => setEditing(false)}
        onSaved={(updated) => {
          setState({ status: 'ready', project: updated });
          setEditing(false);
          setSavedNotice(true);
        }}
      />

      <Dialog open={confirmDelete} onClose={() => !deleting && setConfirmDelete(false)} aria-labelledby="delete-title" aria-describedby="delete-text">
        <DialogTitle id="delete-title">Delete “{project.title}”?</DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-text">
            The project{project.photo_path ? ' and its private photo' : ''} will be removed permanently. This cannot be undone.
          </DialogContentText>
          {deleteError && (
            <Alert severity="error" role="alert" sx={{ mt: 2 }}>
              {deleteError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setConfirmDelete(false)} disabled={deleting} color="inherit" autoFocus>
            Keep it
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDelete}
            disabled={deleting}
            startIcon={deleting ? <CircularProgress size={16} color="inherit" aria-hidden /> : undefined}
          >
            {deleting ? 'Deleting…' : 'Delete project'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

/** One project sheet: photo, details, edit and delete. */
export function ProjectDetailsScreen({ projectId, onNavigate }: { projectId: string | null; onNavigate: Navigate }) {
  const gate = (children: ReactNode) => (
    <>
      <Header title={['Project sheet']} onNavigate={onNavigate} />
      <Section sx={{ py: { xs: 5, md: 8 } }}>{children}</Section>
    </>
  );
  return (
    <ProjectsGate onNavigate={onNavigate} wrap={gate}>
      {projectId ? <Details key={projectId} projectId={projectId} onNavigate={onNavigate} /> : gate(<EmptyState title="No project selected" description="Open a project from your list." />)}
    </ProjectsGate>
  );
}
