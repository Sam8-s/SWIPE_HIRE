import { MockDataService } from './mockService';
import { SupabaseDataService } from './supabaseService';
import type { DataMode, DataService } from './types';

export type { DataMode, DataService, GetJobsOptions } from './types';

export function getDataMode(): DataMode {
  const configured = process.env.NEXT_PUBLIC_DATA_MODE;
  if (configured === 'mock') return 'mock';
  if (configured === 'supabase') return 'supabase';
  return process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? 'supabase'
    : 'mock';
}

let cachedService: DataService | null = null;

export function getDataService(): DataService {
  if (cachedService) return cachedService;
  cachedService =
    getDataMode() === 'supabase'
      ? new SupabaseDataService()
      : new MockDataService();
  return cachedService;
}
