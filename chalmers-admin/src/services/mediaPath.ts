/**
 * Storage path of an image in our public `media` bucket, from its public
 * URL; null for anything else (an external URL, empty), so only our own
 * files are ever deleted.
 */
export function mediaPath(url: string | null | undefined): string | null {
  const marker = '/storage/v1/object/public/media/';
  const at = url?.indexOf(marker) ?? -1;
  return at === -1 ? null : decodeURIComponent(url!.slice(at + marker.length).split('?')[0]);
}
