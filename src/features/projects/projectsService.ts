import { isDemoMode, requireSupabase } from '../../lib/supabase';
import { demoDeleteProject, demoGetProject, demoListProjects, demoPhotoUrl, demoUpdateProject } from '../demo/demoBackend';
import type { BudgetCode, RoomCode, StyleCode } from '../../content/taxonomy';

// Every function here throws an Error with a message that is safe to show to the user.
// Access control is enforced by Row Level Security in Supabase (spec §11), not here:
// these queries simply return nothing for projects that belong to someone else.

export const PHOTO_BUCKET = 'room-uploads';
/** Signed photo links expire after 10 minutes (spec §12.4: short-lived URLs). */
const SIGNED_URL_SECONDS = 600;

/**
 * A row of public.projects. room_type / interior_style / budget_range hold the
 * stable codes from src/content/taxonomy.ts; rows saved before migration 003
 * may still hold display labels, so always read them through toRoomCode /
 * roomLabel (and the style / budget equivalents).
 */
export type Project = {
  id: string;
  title: string;
  room_type: string;
  interior_style: string;
  budget_range: string | null;
  notes: string | null;
  photo_path: string | null;
  created_at: string;
  updated_at: string;
};

/** Fields a user may edit after creating a project. Always written as codes. */
export type ProjectEdit = {
  title: string;
  room_type: RoomCode;
  interior_style: StyleCode;
  budget_range: BudgetCode | null;
  notes: string | null;
};

const COLUMNS = 'id,title,room_type,interior_style,budget_range,notes,photo_path,created_at,updated_at';

type ServiceError = { message?: string; code?: string; status?: number; statusCode?: string | number };

export function friendlyMessage(error: ServiceError, fallback: string): string {
  // The raw error stays in the console for developers.
  console.error('Projects:', error);
  const message = (error.message ?? '').toLowerCase();
  const status = String(error.statusCode ?? error.status ?? '');
  if (message.includes('fetch') || message.includes('network')) {
    return 'Network problem. Check your internet connection and try again.';
  }
  if (status === '401' || message.includes('jwt')) return 'Your session has ended. Please sign in again.';
  if (error.code === '42501' || status === '403' || message.includes('row-level security')) {
    return 'You do not have permission to change this project. Please sign in again.';
  }
  if (error.code === '23514') return 'Some project details are not valid. Check the name, room type, style and notes.';
  return fallback;
}

/** Wraps thrown network errors (fetch TypeError) in the same safe messages. */
async function attempt<T>(run: () => Promise<T>, fallback: string): Promise<T> {
  try {
    return await run();
  } catch (err) {
    if (err instanceof Error && err.name === 'SafeError') throw err;
    throw safe(friendlyMessage({ message: err instanceof Error ? err.message : String(err) }, fallback));
  }
}

function safe(message: string) {
  const error = new Error(message);
  error.name = 'SafeError';
  return error;
}

/** The signed-in user's projects, newest first. */
export async function listMyProjects(): Promise<Project[]> {
  if (isDemoMode) return demoListProjects();
  const supabase = await requireSupabase();
  return attempt(async () => {
    const { data, error } = await supabase.from('projects').select(COLUMNS).order('created_at', { ascending: false });
    if (error) throw safe(friendlyMessage(error, 'We could not load your projects. Please try again.'));
    return (data ?? []) as Project[];
  }, 'We could not load your projects. Please try again.');
}

/** How many projects the signed-in user has (for the Profile screen). */
export async function countMyProjects(): Promise<number> {
  if (isDemoMode) return (await demoListProjects()).length;
  const supabase = await requireSupabase();
  return attempt(async () => {
    const { count, error } = await supabase.from('projects').select('id', { count: 'exact', head: true });
    if (error) throw safe(friendlyMessage(error, 'We could not count your projects.'));
    return count ?? 0;
  }, 'We could not count your projects.');
}

/** One project, or null when it does not exist or is not yours (RLS hides it). */
export async function getProject(id: string): Promise<Project | null> {
  if (isDemoMode) return demoGetProject(id);
  const supabase = await requireSupabase();
  return attempt(async () => {
    const { data, error } = await supabase.from('projects').select(COLUMNS).eq('id', id).maybeSingle();
    if (error) throw safe(friendlyMessage(error, 'We could not load this project. Please try again.'));
    return (data as Project | null) ?? null;
  }, 'We could not load this project. Please try again.');
}

/** A short-lived link to a private photo; null when the photo cannot be reached. */
export async function getPhotoUrl(path: string): Promise<string | null> {
  if (isDemoMode) return demoPhotoUrl(path);
  try {
    const supabase = await requireSupabase();
    const { data, error } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrl(path, SIGNED_URL_SECONDS);
    if (error || !data?.signedUrl) {
      console.error('Projects: signed URL failed', error);
      return null;
    }
    return data.signedUrl;
  } catch (err) {
    console.error('Projects: signed URL failed', err);
    return null;
  }
}

export async function updateProject(id: string, changes: ProjectEdit): Promise<Project> {
  if (isDemoMode) return demoUpdateProject(id, changes);
  const supabase = await requireSupabase();
  return attempt(async () => {
    // updated_at is set by the database trigger (migration 001).
    const { data, error } = await supabase.from('projects').update(changes).eq('id', id).select(COLUMNS).maybeSingle();
    if (error) throw safe(friendlyMessage(error, 'We could not save your changes. Please try again.'));
    // RLS hides rows that are not yours: zero rows updated means it is gone or not yours.
    if (!data) throw safe('This project no longer exists or is not yours. Nothing was changed.');
    return data as Project;
  }, 'We could not save your changes. Please try again.');
}

/**
 * Deletes the photo first, then the row (spec §12.4). If the photo cannot be
 * removed we stop, so no private photo is left behind without a project.
 * If the photo went but the row could not be deleted, the row is told the
 * photo is gone (best effort), so the project never points at nothing.
 */
export async function deleteProject(project: Pick<Project, 'id' | 'photo_path'>): Promise<void> {
  if (isDemoMode) return demoDeleteProject(project);
  const supabase = await requireSupabase();
  await attempt(async () => {
    if (project.photo_path) {
      const { error: storageError } = await supabase.storage.from(PHOTO_BUCKET).remove([project.photo_path]);
      if (storageError) {
        throw safe(friendlyMessage(storageError, 'We could not delete the photo, so the project was kept. Please try again.'));
      }
    }
    const { data, error } = await supabase.from('projects').delete().eq('id', project.id).select('id');
    if (error || !data?.length) {
      if (project.photo_path) {
        await supabase.from('projects').update({ photo_path: null }).eq('id', project.id);
        throw safe(
          error
            ? friendlyMessage(error, 'The photo was deleted, but the project could not be. Please try again.')
            : 'The photo was deleted, but the project could not be. Please try again.',
        );
      }
      throw safe(error ? friendlyMessage(error, 'We could not delete this project. Please try again.') : 'This project no longer exists or is not yours.');
    }
  }, 'We could not delete this project. Please try again.');
}

// A one-time notice for the project list after a delete ("“Kitchen” was deleted").
let deletedNotice: string | null = null;
export const noteDeleted = (title: string) => {
  deletedNotice = title;
};
export function takeDeletedNotice(): string | null {
  const title = deletedNotice;
  deletedNotice = null;
  return title;
}
