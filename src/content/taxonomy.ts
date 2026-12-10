import { STYLE_CODES, interiorStyles, type StyleCode } from './styles';

/**
 * The shared data contract (DEC-015). The database stores stable codes;
 * the UI shows labels. Renaming a label never touches saved projects.
 *
 * Projects saved before the codes existed hold display labels ("Living room",
 * "Japandi", "€2,000 – €5,000"). Every reader goes through the helpers below,
 * which understand both forms, so old rows keep working whether or not
 * migration 003 has been applied. Unknown values are shown as they are —
 * never hidden or replaced.
 */

export type { StyleCode };
export { STYLE_CODES };

export const ROOM_TYPES = [
  { code: 'living-room', label: 'Living room' },
  { code: 'bedroom', label: 'Bedroom' },
  { code: 'kitchen', label: 'Kitchen' },
  { code: 'bathroom', label: 'Bathroom' },
  { code: 'home-office', label: 'Home office' },
  { code: 'dining-room', label: 'Dining room' },
] as const;
export type RoomCode = (typeof ROOM_TYPES)[number]['code'];

export const BUDGET_RANGES = [
  { code: 'under-2k', label: 'Up to €2,000' },
  { code: '2k-5k', label: '€2,000 – €5,000' },
  { code: '5k-10k', label: '€5,000 – €10,000' },
  { code: 'over-10k', label: 'Over €10,000' },
] as const;
export type BudgetCode = (typeof BUDGET_RANGES)[number]['code'];

/** Lower-case, letters and digits only: "€2,000 – €5,000" → "20005000". */
const key = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

// Labels written before the codes existed (Studio and the old Explore catalog).
const LEGACY_ROOMS: Record<string, RoomCode> = {
  livingroom: 'living-room',
  bedroom: 'bedroom',
  kitchen: 'kitchen',
  bathroom: 'bathroom',
  office: 'home-office',
  homeoffice: 'home-office',
  diningarea: 'dining-room',
  diningroom: 'dining-room',
};
const LEGACY_BUDGETS: Record<string, BudgetCode> = {
  upto2000: 'under-2k',
  '20005000': '2k-5k',
  '500010000': '5k-10k',
  over10000: 'over-10k',
};
const LEGACY_STYLES: Record<string, StyleCode> = Object.fromEntries(
  interiorStyles.flatMap((s) => [
    [key(s.id), s.id],
    [key(s.name), s.id],
  ]),
);

const isRoomCode = (v: string): v is RoomCode => ROOM_TYPES.some((r) => r.code === v);
const isBudgetCode = (v: string): v is BudgetCode => BUDGET_RANGES.some((b) => b.code === v);
const isStyleCode = (v: string): v is StyleCode => (STYLE_CODES as readonly string[]).includes(v);

/** A stored room value (code or legacy label) as a code, or null when unknown. */
export function toRoomCode(value: string | null | undefined): RoomCode | null {
  if (!value) return null;
  return isRoomCode(value) ? value : (LEGACY_ROOMS[key(value)] ?? null);
}

export function toStyleCode(value: string | null | undefined): StyleCode | null {
  if (!value) return null;
  return isStyleCode(value) ? value : (LEGACY_STYLES[key(value)] ?? null);
}

export function toBudgetCode(value: string | null | undefined): BudgetCode | null {
  if (!value) return null;
  return isBudgetCode(value) ? value : (LEGACY_BUDGETS[key(value)] ?? null);
}

/** Display label for any stored room value; unknown values are shown unchanged. */
export function roomLabel(value: string | null | undefined): string {
  const code = toRoomCode(value);
  return code ? ROOM_TYPES.find((r) => r.code === code)!.label : value?.trim() || '—';
}

export function styleLabel(value: string | null | undefined): string {
  const code = toStyleCode(value);
  return code ? interiorStyles.find((s) => s.id === code)!.name : value?.trim() || '—';
}

export function budgetLabel(value: string | null | undefined, empty = 'Not specified'): string {
  if (!value) return empty;
  const code = toBudgetCode(value);
  return code ? BUDGET_RANGES.find((b) => b.code === code)!.label : value.trim();
}
