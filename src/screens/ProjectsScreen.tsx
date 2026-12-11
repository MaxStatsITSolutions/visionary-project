import { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Button, ButtonBase, Typography } from '@mui/material';
import type { Navigate } from '../types/navigation';
import { colors } from '../theme/tokens';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { openProject } from '../features/navigation/navigationSlice';
import { listMyProjects, takeDeletedNotice, type Project } from '../features/projects/projectsService';
import { ProjectsGate } from '../features/projects/components/ProjectsGate';
import { DemoNotice } from '../features/demo/DemoNotice';
import { ProjectPhoto } from '../features/projects/components/ProjectPhoto';
import { formatDate, sheetNumber } from '../features/projects/format';
import { budgetLabel, roomLabel, styleLabel } from '../content/taxonomy';
import { EmptyState, ErrorState, LoadingState } from '../components/common/StateViews';
import { SheetHeader } from '../components/layout/SheetHeader';
import { Section } from '../components/layout/Section';

type LoadState = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; projects: Project[] };

function ProjectList({ onNavigate }: { onNavigate: Navigate }) {
  const dispatch = useAppDispatch();
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [deleted, setDeleted] = useState(takeDeletedNotice);

  useEffect(() => {
    let cancelled = false;
    listMyProjects()
      .then((projects) => !cancelled && setState({ status: 'ready', projects }))
      .catch((err: unknown) => !cancelled && setState({ status: 'error', message: err instanceof Error ? err.message : 'Something went wrong.' }));
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  const notice = deleted && (
    <Alert severity="success" role="status" onClose={() => setDeleted(null)} sx={{ mb: 3 }}>
      “{deleted}” was deleted.
    </Alert>
  );

  if (state.status === 'loading') return <LoadingState label="Loading your projects" />;
  if (state.status === 'error') return <ErrorState title="Your projects did not load" description={state.message} onRetry={retry} />;
  if (state.projects.length === 0) {
    return (
      <>
        {notice}
        <EmptyState
          title="No projects yet"
          description="Start one in the Studio: name the room, choose a direction and add a photo if you like."
          action={
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button variant="contained" onClick={() => onNavigate('studio')}>
                Start a project
              </Button>
              <Button variant="outlined" onClick={() => onNavigate('explore')}>
                Explore directions
              </Button>
            </Box>
          }
        />
      </>
    );
  }

  return (
    <>
      {notice}
      <Typography variant="overline" component="p" color="text.secondary" sx={{ m: 0, mb: 2 }}>
        {state.projects.length} {state.projects.length === 1 ? 'project' : 'projects'} · newest first
      </Typography>
      <Box
        component="ol"
        aria-label="My projects"
        sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', columnGap: 3, rowGap: 5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' } }}
      >
        {state.projects.map((p, i) => (
          <li key={p.id}>
            <ButtonBase
              onClick={() => dispatch(openProject(p.id))}
              data-cursor="Open"
              sx={{
                width: '100%',
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr)',
                justifyContent: 'stretch',
                gap: 1.25,
                textAlign: 'left',
                alignItems: 'start',
                pt: 1.25,
                borderTop: `1px solid ${colors.ink}`,
                '&:hover .vz-title, &:focus-visible .vz-title': { color: colors.copperDeep },
                '&:hover .vz-photo-frame': { transform: 'translateY(-3px)' },
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                <Typography variant="overline" component="span" sx={{ color: colors.copperDeep }}>
                  {sheetNumber(i)}
                </Typography>
                <Typography variant="overline" component="span" color="text.secondary">
                  {formatDate(p.created_at)}
                </Typography>
              </Box>
              <Box className="vz-photo-frame" sx={{ transition: 'transform 400ms var(--ease)' }}>
                <ProjectPhoto path={p.photo_path} alt="" room={p.room_type} style={p.interior_style} />
              </Box>
              <Typography className="vz-title" variant="h4" component="h2" sx={{ m: 0, overflowWrap: 'anywhere', transition: 'color 240ms var(--ease)' }}>
                {p.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {roomLabel(p.room_type)} · {styleLabel(p.interior_style)} · {budgetLabel(p.budget_range, 'No budget set')}
              </Typography>
            </ButtonBase>
          </li>
        ))}
      </Box>
    </>
  );
}

/** "My projects": the signed-in user's register of project sheets. */
export function ProjectsScreen({ onNavigate }: { onNavigate: Navigate }) {
  const signedIn = useAppSelector((state) => state.auth.status === 'signedIn');
  return (
    <>
      <SheetHeader
        sheet="P-000"
        label="Register"
        note="Private to your account"
        title={['My projects']}
        lede="Every project you save in the Studio, with its private photo. Open a sheet to edit or delete it."
        actions={
          signedIn ? (
            <Button variant="contained" onClick={() => onNavigate('studio')}>
              New project
            </Button>
          ) : undefined
        }
      />
      <Section sx={{ py: { xs: 5, md: 8 } }}>
        <ProjectsGate onNavigate={onNavigate}>
          <DemoNotice />
          <ProjectList onNavigate={onNavigate} />
        </ProjectsGate>
      </Section>
    </>
  );
}
