import { uuid } from '../../lib/uuid';
import type { AuthUser } from '../auth/authSlice';
import type { Project, ProjectEdit } from '../projects/projectsService';

// DEMO MODE ONLY. Used when the build has no Supabase values (see lib/supabase.ts).
// It stands in for Supabase so the whole journey can be shown without a backend:
// - sign-in is instant (no email is sent, no password, no real account);
// - projects live in this browser's localStorage, photos in its IndexedDB.
// Nothing here leaves the device, and nothing here is a security boundary:
// the per-account filtering only imitates what Row Level Security does in Supabase.
// As soon as VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY are set, none of
// this runs and the real Supabase path is used.

const SESSION_KEY = 'visionary:demo-session';
const USERS_KEY = 'visionary:demo-users';
const PROJECTS_KEY = 'visionary:demo-projects';

export type DemoSession = { user: AuthUser; expiresAt: null };
type StoredProject = Project & { user_id: string };

// ---- Small storage helpers --------------------------------------------------

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw safe('This browser does not allow saving data (private mode or storage full).');
  }
}

function safe(message: string) {
  const error = new Error(message);
  error.name = 'SafeError';
  return error;
}

const delay = (ms = 250) => new Promise((resolve) => window.setTimeout(resolve, ms));

// ---- Auth -------------------------------------------------------------------

type Listener = (session: DemoSession | null) => void;
const listeners = new Set<Listener>();

export function getDemoSession(): DemoSession | null {
  const session = read<DemoSession | null>(SESSION_KEY, null);
  return session?.user?.id ? session : null;
}

/** Calls `listener` whenever the demo session changes (also from another tab). Returns an unsubscribe. */
export function onDemoSessionChange(listener: Listener): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === SESSION_KEY) listener(getDemoSession());
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function emit(session: DemoSession | null) {
  listeners.forEach((listener) => listener(session));
}

/** Instant sign-in. The same email always gets the same demo account in this browser. */
export async function demoSignIn(email: string): Promise<void> {
  await delay(400);
  const normalized = email.trim().toLowerCase();
  const users = read<Record<string, { id: string; createdAt: string }>>(USERS_KEY, {});
  const now = new Date().toISOString();
  users[normalized] ??= { id: uuid(), createdAt: now };
  write(USERS_KEY, users);
  const session: DemoSession = {
    user: { id: users[normalized].id, email: normalized, createdAt: users[normalized].createdAt, lastSignInAt: now },
    expiresAt: null,
  };
  write(SESSION_KEY, session);
  emit(session);
}

export async function demoSignOut(): Promise<void> {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* nothing to remove */
  }
  emit(null);
}

function currentUserId(): string {
  const session = getDemoSession();
  if (!session) throw safe('Your session has ended. Please sign in again.');
  return session.user.id;
}

// ---- Projects (each account only sees its own, like RLS would enforce) -------

const allProjects = () => read<StoredProject[]>(PROJECTS_KEY, []);
const strip = ({ user_id: _owner, ...project }: StoredProject): Project => project;

function checkFields(fields: { title: string; notes: string | null }) {
  const length = fields.title.trim().length;
  if (length < 1 || length > 120 || (fields.notes?.length ?? 0) > 2000) {
    throw safe('Some project details are not valid. Check the name, room type, style and notes.');
  }
}

export async function demoListProjects(): Promise<Project[]> {
  await delay();
  const owner = currentUserId();
  return allProjects()
    .filter((p) => p.user_id === owner)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map(strip);
}

export async function demoGetProject(id: string): Promise<Project | null> {
  await delay();
  const owner = currentUserId();
  const found = allProjects().find((p) => p.id === id && p.user_id === owner);
  return found ? strip(found) : null;
}

/** 'exists-own': an earlier attempt already saved it; 'exists-other': the id belongs to another account. */
export async function demoInsertProject(
  row: Omit<Project, 'created_at' | 'updated_at'>,
): Promise<'inserted' | 'exists-own' | 'exists-other'> {
  await delay();
  const owner = currentUserId();
  checkFields(row);
  const projects = allProjects();
  const existing = projects.find((p) => p.id === row.id);
  if (existing) return existing.user_id === owner ? 'exists-own' : 'exists-other';
  const now = new Date().toISOString();
  projects.push({ ...row, user_id: owner, created_at: now, updated_at: now });
  write(PROJECTS_KEY, projects);
  return 'inserted';
}

export async function demoUpdateProject(id: string, changes: ProjectEdit): Promise<Project> {
  await delay();
  const owner = currentUserId();
  checkFields(changes);
  const projects = allProjects();
  const index = projects.findIndex((p) => p.id === id && p.user_id === owner);
  if (index < 0) throw safe('This project no longer exists or is not yours. Nothing was changed.');
  projects[index] = { ...projects[index], ...changes, updated_at: new Date().toISOString() };
  write(PROJECTS_KEY, projects);
  return strip(projects[index]);
}

export async function demoDeleteProject(project: Pick<Project, 'id' | 'photo_path'>): Promise<void> {
  await delay();
  const owner = currentUserId();
  const projects = allProjects();
  const target = projects.find((p) => p.id === project.id && p.user_id === owner);
  if (!target) throw safe('This project no longer exists or is not yours.');
  if (target.photo_path) await demoRemovePhoto(target.photo_path);
  write(PROJECTS_KEY, projects.filter((p) => p !== target));
}

// ---- Photos (IndexedDB, its own database so the Studio draft store is untouched) ----

const DB_NAME = 'visionary-demo';
const STORE = 'photos';
const objectUrls = new Map<string, string>();

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
  });
}

async function photoTx<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
    });
  } finally {
    db.close();
  }
}

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Stores the photo under `<user_id>/…`, the same path rules as the private bucket. */
export async function demoUploadPhoto(path: string, file: File): Promise<void> {
  const owner = currentUserId();
  if (!path.startsWith(`${owner}/`)) throw safe('You do not have permission to save this project. Sign in again; your draft is kept.');
  if (file.size > MAX_PHOTO_BYTES) throw safe('The photo is too large. Please choose a file up to 10 MB.');
  if (!PHOTO_TYPES.includes(file.type)) throw safe('This photo format is not supported. Please use JPEG, PNG or WebP.');
  try {
    await photoTx('readwrite', (store) => store.put(file, path));
  } catch {
    throw safe('This browser could not keep the photo (private mode or storage full). Save without the photo, or try another browser.');
  }
}

export async function demoRemovePhoto(path: string): Promise<void> {
  try {
    await photoTx('readwrite', (store) => store.delete(path));
  } catch {
    /* already gone or storage unavailable */
  }
  const url = objectUrls.get(path);
  if (url) URL.revokeObjectURL(url);
  objectUrls.delete(path);
}

/** A local object URL for the photo, only for its owner; null when it cannot be read. */
export async function demoPhotoUrl(path: string): Promise<string | null> {
  const session = getDemoSession();
  if (!session || !path.startsWith(`${session.user.id}/`)) return null;
  const cached = objectUrls.get(path);
  if (cached) return cached;
  try {
    const blob = await photoTx<Blob | undefined>('readonly', (store) => store.get(path) as IDBRequest<Blob | undefined>);
    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    objectUrls.set(path, url);
    return url;
  } catch {
    return null;
  }
}
