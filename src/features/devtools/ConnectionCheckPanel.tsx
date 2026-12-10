import { useState } from 'react';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import { getSupabase, supabaseHost } from '../../lib/supabase';
import { colors } from '../../theme/tokens';

// Developer-only panel (rendered under the sign-in form in `npm run dev`, never
// in a production build). It sends real requests to the configured Supabase
// project and explains what came back.

type CheckResult = { name: string; ok: boolean; detail: string };

function explainDbError(code: string | undefined, message: string): string {
  if (code === 'PGRST205' || code === '42P01') {
    return 'Table "projects" was not found. Run supabase/migrations/001_projects.sql in the SQL Editor.';
  }
  if (code === '42501') return 'Permission denied for table "projects" (check the table grants).';
  return `${code ?? 'error'}: ${message}`;
}

async function runChecks(): Promise<CheckResult[]> {
  const results: CheckResult[] = [];
  let supabase: Awaited<ReturnType<typeof getSupabase>>;
  try {
    supabase = await getSupabase();
  } catch (err) {
    return [{ name: 'Supabase SDK', ok: false, detail: `Could not load: ${err instanceof Error ? err.message : String(err)}` }];
  }
  if (!supabase) {
    return [
      {
        name: 'Environment variables',
        ok: false,
        detail: 'VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY is missing. Fill in .env.local and restart npm run dev.',
      },
    ];
  }
  results.push({ name: 'Environment variables', ok: true, detail: `Project host: ${supabaseHost ?? 'unknown'}` });

  const { data: sessionData, error: authError } = await supabase.auth.getSession();
  const session = sessionData.session;
  results.push({
    name: 'Authentication',
    ok: !authError,
    detail: authError ? authError.message : session ? `Signed in as ${session.user.email ?? session.user.id}` : 'Auth client ready; nobody is signed in.',
  });

  const started = performance.now();
  try {
    const { count, error } = await supabase.from('projects').select('id', { count: 'exact', head: true });
    const ms = Math.round(performance.now() - started);
    if (error) {
      results.push({ name: 'Database (projects)', ok: false, detail: explainDbError(error.code, error.message) });
    } else {
      results.push({ name: 'Database (projects)', ok: true, detail: `Answered in ${ms} ms.` });
      results.push(
        session
          ? { name: 'Row Level Security', ok: true, detail: `You can see ${count ?? 0} project(s): only rows you own. Run the two-account check in docs/SUPABASE_SETUP.md §5.` }
          : {
              name: 'Row Level Security',
              ok: count === 0,
              detail: count === 0 ? 'A signed-out visitor sees 0 projects.' : `A signed-out visitor can see ${count} project(s)! Check the RLS policies.`,
            },
      );
    }
  } catch (err) {
    results.push({ name: 'Database (projects)', ok: false, detail: `Network error: ${err instanceof Error ? err.message : String(err)}` });
  }

  if (session) {
    const { error } = await supabase.storage.from('room-uploads').list(session.user.id, { limit: 1 });
    results.push({
      name: 'Storage (room-uploads)',
      ok: !error,
      detail: error ? `${error.message}. Run supabase/migrations/002_storage.sql.` : 'Your private photo folder can be listed.',
    });
  }
  return results;
}

export default function ConnectionCheckPanel() {
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<CheckResult[] | null>(null);

  async function run() {
    setRunning(true);
    try {
      setResults(await runChecks());
    } finally {
      setRunning(false);
    }
  }

  return (
    <Box component="section" aria-labelledby="dev-check-title" sx={{ mt: 6, p: 3, border: `1px dashed ${colors.copper}` }}>
      <Typography variant="overline" component="p" sx={{ color: colors.copperDeep, m: 0 }}>
        Development build only
      </Typography>
      <Typography id="dev-check-title" variant="h5" component="h2" sx={{ mb: 1 }}>
        Supabase connection check
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Sends real requests to the configured project. This panel is removed from production builds.
      </Typography>
      <Button variant="outlined" onClick={run} disabled={running} startIcon={running ? <CircularProgress size={16} color="inherit" /> : undefined}>
        {running ? 'Checking…' : 'Run connection check'}
      </Button>
      <Box aria-live="polite" sx={{ mt: 2, display: 'grid', gap: 1 }}>
        {results?.map((r) => (
          <Box key={r.name} sx={{ display: 'grid', gridTemplateColumns: '64px 1fr', gap: 1.5, py: 1, borderTop: `1px solid ${colors.line}` }}>
            <Typography variant="overline" sx={{ color: r.ok ? colors.sage : colors.copperDeep, fontWeight: 600 }}>
              {r.ok ? 'OK' : 'Failed'}
            </Typography>
            <Box>
              <Typography sx={{ fontWeight: 600 }}>{r.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {r.detail}
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
