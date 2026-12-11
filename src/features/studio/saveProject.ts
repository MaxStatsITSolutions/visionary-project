import { isDemoMode, requireSupabase } from '../../lib/supabase';
import { demoInsertProject, demoRemovePhoto, demoUploadPhoto } from '../demo/demoBackend';
import { PHOTO_BUCKET } from '../projects/projectsService';
import type { PhotoSelection, StudioFormValues } from './types';

// Every function here throws an Error with a message that is safe to show to the user.

// The extension comes from the file type, not from the file name.
const extensionByType: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

type ServiceError = { message?: string; code?: string; status?: number; statusCode?: string | number; error?: string };

/** The project id is already taken by a project this account cannot see. Retry with a new id. */
export class ProjectIdConflict extends Error {
  constructor() {
    super('This draft could not be saved under its reference. Press Save again to retry.');
    this.name = 'ProjectIdConflict';
  }
}

function friendlyMessage(error: ServiceError): string {
  // The raw error stays in the console for developers, never shown to users.
  console.error('Studio save failed:', error);
  const message = (error.message ?? '').toLowerCase();
  const status = String(error.statusCode ?? error.status ?? '');

  if (message.includes('fetch') || message.includes('network')) {
    return 'Network problem. Check your internet connection and try again. Your draft is kept.';
  }
  if (status === '413' || message.includes('too large') || message.includes('maximum allowed size')) {
    return 'The photo is too large. Please choose a file up to 10 MB.';
  }
  if (message.includes('mime type')) return 'This photo format is not supported. Please use JPEG, PNG or WebP.';
  if (message.includes('bucket not found')) return 'Photo storage is not set up yet. Save without the photo, or try again later.';
  if (status === '401' || message.includes('jwt')) return 'Your session has ended. Sign in again; your draft is kept.';
  if (error.code === '42501' || status === '403' || message.includes('row-level security')) {
    return 'You do not have permission to save this project. Sign in again; your draft is kept.';
  }
  if (error.code === '23514') return 'Some project details are not valid. Check the name, room, direction and notes.';
  return 'We could not save your project. Please try again; your draft is kept.';
}

const isDuplicate = (error: ServiceError) =>
  String(error.statusCode ?? error.status ?? '') === '409' || /already exists|duplicate/i.test(`${error.message ?? ''} ${error.error ?? ''}`);

export type SavePhase = 'uploading' | 'saving';

type SaveInput = {
  /** Fixed for the whole draft: retries reuse it, so one draft makes at most one project. */
  projectId: string;
  userId: string;
  values: StudioFormValues;
  /** Upload only after the user confirmed it (spec §5.3). */
  photo: PhotoSelection | null;
  onPhase?: (phase: SavePhase) => void;
};

/**
 * Uploads the confirmed photo to the private bucket under
 * `<user_id>/<project_id>/<photo key>.<ext>`, then inserts the row.
 * Safe to call again after a failure or a lost response:
 * - the same photo goes to the same path, so a repeat upload is recognised;
 * - the same project id cannot be inserted twice, so a repeat insert is recognised.
 */
export async function saveStudioProject(input: SaveInput): Promise<{ id: string }> {
  if (isDemoMode) return saveDemoProject(input);
  const { projectId, userId, values, photo, onPhase } = input;
  const supabase = await requireSupabase();
  let photoPath: string | null = null;

  try {
    if (photo) {
      const extension = extensionByType[photo.file.type];
      if (!extension) throw new Error('This photo format is not supported. Please use JPEG, PNG or WebP.');
      onPhase?.('uploading');
      photoPath = `${userId}/${projectId}/${photo.key}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from(PHOTO_BUCKET)
        .upload(photoPath, photo.file, { contentType: photo.file.type, upsert: false, cacheControl: '3600' });
      // A duplicate means an earlier attempt already uploaded this exact photo.
      if (uploadError && !isDuplicate(uploadError)) throw new Error(friendlyMessage(uploadError));
    }

    onPhase?.('saving');
    const { error: insertError } = await supabase.from('projects').insert({
      id: projectId,
      title: values.title.trim(),
      room_type: values.roomType,
      interior_style: values.interiorStyle,
      budget_range: values.budgetRange || null,
      notes: values.notes.trim() || null,
      photo_path: photoPath,
    });

    if (insertError) {
      if (insertError.code === '23505') {
        // Already saved by an earlier attempt whose answer never arrived?
        const { data, error: checkError } = await supabase.from('projects').select('id').eq('id', projectId).maybeSingle();
        // If the check itself fails, keep the same id so the next retry cannot create a second row.
        if (checkError) throw new Error(friendlyMessage(checkError));
        if (data) return { id: projectId };
        throw new ProjectIdConflict();
      }
      // Do not leave a private photo behind without a project (best effort).
      if (photoPath) await supabase.storage.from(PHOTO_BUCKET).remove([photoPath]).catch(() => undefined);
      throw new Error(friendlyMessage(insertError));
    }
    return { id: projectId };
  } catch (err) {
    if (err instanceof ProjectIdConflict) throw err;
    if (err instanceof Error && !(err instanceof TypeError)) throw err;
    throw new Error(friendlyMessage({ message: err instanceof Error ? err.message : String(err) }));
  }
}

/** Demo mode: the same steps and rules, kept in this browser (see features/demo/demoBackend.ts). */
async function saveDemoProject({ projectId, userId, values, photo, onPhase }: SaveInput): Promise<{ id: string }> {
  let photoPath: string | null = null;
  if (photo) {
    const extension = extensionByType[photo.file.type];
    if (!extension) throw new Error('This photo format is not supported. Please use JPEG, PNG or WebP.');
    onPhase?.('uploading');
    photoPath = `${userId}/${projectId}/${photo.key}.${extension}`;
    await demoUploadPhoto(photoPath, photo.file);
  }
  onPhase?.('saving');
  let result: Awaited<ReturnType<typeof demoInsertProject>>;
  try {
    result = await demoInsertProject({
      id: projectId,
      title: values.title.trim(),
      room_type: values.roomType,
      interior_style: values.interiorStyle,
      budget_range: values.budgetRange || null,
      notes: values.notes.trim() || null,
      photo_path: photoPath,
    });
  } catch (err) {
    if (photoPath) await demoRemovePhoto(photoPath);
    throw err;
  }
  if (result === 'exists-other') throw new ProjectIdConflict();
  return { id: projectId };
}
