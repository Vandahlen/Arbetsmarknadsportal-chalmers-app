import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL, API_KEY } from '@env';

export interface Listing {
  id: string;
  category: string;
  title: string;
  titleEn?: string;
  company: string;
  programs: string[];
  deadline: string;
  term: string;
  location: string;
  description: string;
  descriptionEn?: string;
  applicationUrl?: string;
  logoColor: string;
  coverColor?: string;
  logoUrl?: string;
  coverUrl?: string;
}

/**
 * Repository contract for the listings data layer. Any backend
 * (Supabase, a mock, a REST adapter) can implement this interface,
 * keeping App.tsx decoupled from the data source.
 */
export interface IListingsRepository {
  fetchAllListings(now?: Date): Promise<Listing[]>;
}

export class SupabaseListingsRepository implements IListingsRepository {
  private supabase = (() => {
    if (!API_URL || !API_KEY) {
      throw new Error(
        'Missing API_URL or API_KEY. Copy .env.example to .env and fill in your real values.'
      );
    }
    return createClient(API_URL, API_KEY, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  })();

  async fetchAllListings(now = new Date()): Promise<Listing[]> {
    // Deadlines are dates (a `date` column live): a listing stays up
    // through its deadline day, compared by the device's local date.
    const pad = (n: number) => String(n).padStart(2, '0');
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const { data, error } = await this.supabase
      .from('listings')
      .select('*')
      .eq('status', 'published') // drafts and archived listings stay in chalmers-admin
      // Expired listings hide themselves; no deadline/end = always shown.
      .or(`applicationDeadline.is.null,applicationDeadline.gte.${today}`)
      .or(`eventEnd.is.null,eventEnd.gte.${now.toISOString()}`)
      .order('applicationDeadline', { ascending: true });

    if (error) throw new Error(error.message);

    // Translate the database columns into the strict format your UI expects
    return data.map((item: any) => ({
      id: item.id,
      category: item.type,
      title: item.titleSv,
      titleEn: item.titleEn,
      company: item.company,
      programs: item.programs || [],
      deadline: item.applicationDeadline,
      term: item.term,
      location: item.location,
      description: item.descriptionSv,
      descriptionEn: item.descriptionEn,
      applicationUrl: item.applicationUrl,
      logoColor: item.logoColor || '#CCCCCC',
      coverColor: item.coverColor,
      logoUrl: item.logoUrl,
      coverUrl: item.coverUrl,
    }));
  }
}

export function createSupabaseListingsRepository(): IListingsRepository {
  return new SupabaseListingsRepository();
}
