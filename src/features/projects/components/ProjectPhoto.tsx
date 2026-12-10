import { useRef } from 'react';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import { colors } from '../../../theme/tokens';
import { RoomStudy } from '../../../components/drawing/RoomStudy';
import { toRoomCode, toStyleCode } from '../../../content/taxonomy';
import { useSignedPhoto } from '../useSignedPhoto';

type ProjectPhotoProps = {
  path: string | null;
  alt: string;
  /** Stored room / style values, for the drawn placeholder when there is no photo. */
  room?: string;
  style?: string;
  eager?: boolean;
};

/**
 * A project's private photo in a 3:2 frame, loaded through a short-lived
 * signed link. Without a photo, a drawn study of the room stands in (and says so).
 */
export function ProjectPhoto({ path, alt, room, style, eager = false }: ProjectPhotoProps) {
  const photo = useSignedPhoto(path);
  const retried = useRef(false);
  const roomCode = toRoomCode(room);
  const styleCode = toStyleCode(style);

  return (
    <Box sx={{ position: 'relative', aspectRatio: '3 / 2', overflow: 'hidden', outline: `1px solid ${colors.ink}`, display: 'grid', placeItems: 'center', bgcolor: colors.canvas }}>
      {photo.status === 'ready' && photo.url && (
        <Box
          component="img"
          src={photo.url}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => {
            // The signed link may have expired: ask for a fresh one, once.
            if (!retried.current) {
              retried.current = true;
              photo.refresh();
            }
          }}
          sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
        />
      )}
      {photo.status === 'loading' && (
        <Box role="status" sx={{ display: 'grid', justifyItems: 'center', gap: 1 }}>
          <CircularProgress size={22} thickness={3} sx={{ color: colors.copper }} aria-hidden />
          <Typography variant="overline" color="text.secondary">
            Loading photo
          </Typography>
        </Box>
      )}
      {photo.status === 'none' &&
        (roomCode && styleCode ? (
          <>
            <Box sx={{ position: 'absolute', inset: 0, opacity: 0.9 }}>
              <RoomStudy room={roomCode} style={styleCode} />
            </Box>
            <Typography variant="overline" sx={{ position: 'absolute', left: 8, bottom: 6, px: 1, bgcolor: colors.canvas, color: colors.inkSoft }}>
              No photo · drawn study
            </Typography>
          </>
        ) : (
          <Typography variant="overline" color="text.secondary">
            No photo
          </Typography>
        ))}
      {photo.status === 'failed' && (
        <Box sx={{ display: 'grid', justifyItems: 'center', gap: 1, p: 2, textAlign: 'center' }}>
          <Typography variant="overline" color="text.secondary">
            Photo unavailable
          </Typography>
          <Button
            size="small"
            variant="outlined"
            onClick={(event) => {
              event.stopPropagation();
              retried.current = false;
              photo.refresh();
            }}
          >
            Try again
          </Button>
        </Box>
      )}
    </Box>
  );
}
