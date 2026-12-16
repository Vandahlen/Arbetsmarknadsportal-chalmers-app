import { createClient } from '@supabase/supabase-js';
import imageCompression from 'browser-image-compression';
import { mediaPath } from './mediaPath';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy chalmers-admin/.env.example to chalmers-admin/.env and fill in your real values.'
  );
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export interface ListingData {
  id?: string;
  type: 'event' | 'thesis' | 'job' | 'mentorship';
  titleSv: string;
  titleEn: string;
  descriptionSv: string;
  descriptionEn: string;
  company: string;
  programs: string[];
  location: string;
  status: 'draft' | 'published' | 'archived';
  workFormat?: 'remote' | 'onsite' | 'hybrid';
  workLoad?: 'full-time' | 'part-time';
  keywords?: string;
  applicationDeadline?: string;
  term?: 'HT' | 'VT' | 'Båda';
  eventStart?: string;
  eventEnd?: string;
  foodPreferences?: boolean;
  applicationUrl?: string;
  logoUrl?: string;
  coverUrl?: string;
}

async function imageUrls(id: string): Promise<(string | undefined)[]> {
  const { data, error } = await supabase.from('listings').select('logoUrl, coverUrl').eq('id', id).single();
  if (error) throw new Error(error.message);
  return [data.logoUrl, data.coverUrl];
}

/**
 * Removes images no listing points at any more. Runs after the database
 * change succeeded; a failure only leaves an orphan file, so it is logged
 * rather than shown.
 */
async function removeImages(urls: (string | null | undefined)[]): Promise<void> {
  const paths = urls.map(mediaPath).filter((p): p is string => p !== null);
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from('media').remove(paths);
  if (error) console.warn('Could not remove old images', error);
}

export const ListingsRepository = {
  /** Throws on failure so a listing is never saved silently without its image. */
  async uploadImage(file: File, folder: string): Promise<string> {
    const options = { maxSizeMB: 0.3, maxWidthOrHeight: 1200, useWebWorker: true };
    const compressedFile = await imageCompression(file, options);
    const filePath = `${folder}/${crypto.randomUUID()}.${compressedFile.name.split('.').pop()}`;

    const { error } = await supabase.storage.from('media').upload(filePath, compressedFile);
    if (error) throw new Error(`Bilduppladdningen misslyckades: ${error.message}`);

    return supabase.storage.from('media').getPublicUrl(filePath).data.publicUrl;
  },

  async create(data: ListingData, logoFile?: File | null, coverFile?: File | null): Promise<void> {
    const logoUrl = logoFile ? await this.uploadImage(logoFile, 'logos') : null;
    const coverUrl = coverFile ? await this.uploadImage(coverFile, 'covers') : null;
    const { error } = await supabase.from('listings').insert([{ ...data, logoUrl, coverUrl }]);
    if (error) throw new Error(error.message);
  },

  async getAll(): Promise<ListingData[]> {
    const { data, error } = await supabase.from('listings').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data as ListingData[];
  },

  async update(id: string, data: ListingData, logoFile?: File | null, coverFile?: File | null): Promise<void> {
    const [oldLogo, oldCover] = await imageUrls(id);
    const updates = { ...data };
    if (logoFile) updates.logoUrl = await this.uploadImage(logoFile, 'logos');
    if (coverFile) updates.coverUrl = await this.uploadImage(coverFile, 'covers');
    const { error } = await supabase.from('listings').update(updates).eq('id', id);
    if (error) throw new Error(error.message);
    await removeImages([
      updates.logoUrl !== oldLogo ? oldLogo : null,
      updates.coverUrl !== oldCover ? oldCover : null,
    ]);
  },

  async delete(id: string): Promise<void> {
    const urls = await imageUrls(id);
    const { error } = await supabase.from('listings').delete().eq('id', id);
    if (error) throw new Error(error.message);
    await removeImages(urls);
  }
};