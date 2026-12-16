/**
 * What the app shows for a listing. Mirrors the feed's filter in
 * services/DatabaseAdapter.ts (repo root): published, deadline today or
 * later (local date), event not yet ended.
 */
export type ListingState = 'draft' | 'expired' | 'live';

export function listingState(
  l: { status?: string; applicationDeadline?: string | null; eventEnd?: string | null },
  now = new Date(),
): ListingState {
  if (l.status !== 'published') return 'draft';
  const pad = (n: number) => String(n).padStart(2, '0');
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  if (l.applicationDeadline && l.applicationDeadline.slice(0, 10) < today) return 'expired';
  if (l.eventEnd && new Date(l.eventEnd) < now) return 'expired';
  return 'live';
}
