import { createClient } from '@supabase/supabase-js';

// Add your Supabase project URL and publishable/anon key to .env.
// Never put a service_role key or other privileged secret in browser code.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const hasSupabaseConfig = Boolean(url && anonKey);
export const supabase = hasSupabaseConfig ? createClient(url, anonKey) : null;
