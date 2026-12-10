import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { colors, layout } from '../../theme/tokens';

type Props = { children: ReactNode; resetKey: string };
type State = { failed: boolean; key: string };

/**
 * Catches a screen that fails to load or render (for example, its code chunk
 * could not be downloaded offline, or a new version was deployed meanwhile),
 * so the header, footer and other screens keep working.
 */
export class ScreenBoundary extends Component<Props, State> {
  state: State = { failed: false, key: this.props.resetKey };

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  /** Opening another screen clears the failure. */
  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey === state.key ? null : { failed: false, key: props.resetKey };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Screen failed:', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Box
        role="alert"
        sx={{
          maxWidth: layout.maxWidth,
          mx: 'auto',
          px: { xs: `${layout.gutter.xs}px`, md: `${layout.gutter.md}px` },
          pt: `${layout.headerHeight + 72}px`,
          pb: 12,
          display: 'grid',
          gap: 2.5,
          justifyItems: 'start',
        }}
      >
        <Typography variant="overline" sx={{ color: colors.copperDeep }}>
          Sheet missing
        </Typography>
        <Typography variant="h2" component="h1">
          This screen did not load.
        </Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 520 }}>
          Your connection may have dropped, or a newer version of VISIONARY was published. Reloading usually fixes it; your
          Studio draft stays on this device.
        </Typography>
        <Button variant="contained" onClick={() => window.location.reload()}>
          Reload the page
        </Button>
      </Box>
    );
  }
}
