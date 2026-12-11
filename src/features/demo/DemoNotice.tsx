import { Alert } from '@mui/material';
import { demoModeMessage, isDemoMode } from '../../lib/supabase';

/** Says plainly that accounts and projects are simulated. Renders nothing when Supabase is connected. */
export function DemoNotice({ extra }: { extra?: string }) {
  if (!isDemoMode) return null;
  return (
    <Alert severity="info" variant="outlined" sx={{ mb: 3 }}>
      {demoModeMessage}
      {extra ? ` ${extra}` : ''}
    </Alert>
  );
}
