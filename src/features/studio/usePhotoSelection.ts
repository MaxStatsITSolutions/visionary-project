import { useCallback, useEffect, useRef, useState } from 'react';
import { allowedPhotoTypes, maxPhotoSize } from './constants';
import { clearPhotoDraft, loadPhotoDraft, savePhotoDraft } from './photoDraft';
import type { PhotoSelection } from './types';
import { uuid } from '../../lib/uuid';

const MIN_SIDE = 480; // smaller photos are too small to plan a room from

/** Reads the image's size; rejects files that are not really images. */
async function measure(file: File): Promise<{ width: number; height: number }> {
  if ('createImageBitmap' in window) {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { width: img.naturalWidth, height: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function typeError(file: File): string | null {
  if (!allowedPhotoTypes.includes(file.type)) return 'Use a JPEG, PNG or WebP photo.';
  if (file.size > maxPhotoSize) return `This photo is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 10 MB.`;
  if (file.size === 0) return 'This file is empty.';
  return null;
}

/**
 * The room photo for a Studio draft: checked (type, size, really an image),
 * previewed locally, and remembered in IndexedDB until the draft ends.
 * Nothing is uploaded here; that happens only on save, after confirmation.
 */
export function usePhotoSelection() {
  const [photo, setPhoto] = useState<PhotoSelection | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [restored, setRestored] = useState(false);
  const [photoConfirmed, setPhotoConfirmed] = useState(false);
  const previewUrlRef = useRef<string | null>(null);
  const generation = useRef(0);

  const show = useCallback((file: File, key: string, size: { width: number; height: number }) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const previewUrl = URL.createObjectURL(file);
    previewUrlRef.current = previewUrl;
    setPhoto({ file, key, previewUrl, ...size });
  }, []);

  // Bring back a photo chosen earlier in this draft.
  useEffect(() => {
    const current = ++generation.current;
    void loadPhotoDraft().then(async (saved) => {
      if (!saved || current !== generation.current) return;
      try {
        const size = await measure(saved.file);
        if (current !== generation.current) return;
        show(saved.file, saved.key, size);
        setRestored(true);
      } catch {
        void clearPhotoDraft();
      }
    });
  }, [show]);

  // Free the preview's memory when Studio closes.
  useEffect(
    () => () => {
      generation.current++;
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    [],
  );

  const selectPhoto = useCallback(
    async (file: File) => {
      const current = ++generation.current;
      const error = typeError(file);
      if (error) {
        setPhotoError(error);
        return;
      }
      setChecking(true);
      setPhotoError(null);
      try {
        const size = await measure(file);
        if (current !== generation.current) return;
        if (Math.min(size.width, size.height) < MIN_SIDE) {
          setPhotoError(`This photo is ${size.width} × ${size.height} px. Use one at least ${MIN_SIDE} px on its shorter side.`);
          return;
        }
        const key = uuid();
        show(file, key, size);
        setRestored(false);
        setPhotoConfirmed(false); // a new photo needs a new confirmation
        void savePhotoDraft(file, key);
      } catch {
        if (current === generation.current) setPhotoError('This file could not be read as an image. Try another photo.');
      } finally {
        if (current === generation.current) setChecking(false);
      }
    },
    [show],
  );

  const removePhoto = useCallback(() => {
    generation.current++;
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    setPhoto(null);
    setPhotoError(null);
    setChecking(false);
    setRestored(false);
    setPhotoConfirmed(false);
    void clearPhotoDraft();
  }, []);

  return { photo, photoError, checking, restored, photoConfirmed, setPhotoConfirmed, selectPhoto, removePhoto };
}
