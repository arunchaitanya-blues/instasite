import { createClient } from '@supabase/supabase-js';

// Access variables via Vite public env
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check for valid configuration (URL must be a string and start with https)
const isConfigured = !!(
  supabaseUrl &&
  typeof supabaseUrl === 'string' &&
  supabaseUrl.startsWith('https://') &&
  supabaseAnonKey &&
  supabaseAnonKey.length > 50 // Anon keys are long JWTs
);

export const supabaseConfig = {
  url: supabaseUrl || 'NOT_CONFIGURED',
  key: supabaseAnonKey
    ? '••••••••' + supabaseAnonKey.slice(-8)
    : 'NOT_CONFIGURED',
  isConfigured
};

// Create the client or a mock if not configured
export const supabase = isConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : ({
      auth: {
        getUser: async () => ({ data: { user: null }, error: null }),
        signInWithOtp: async () => ({
          data: null,
          error: new Error(
            'Supabase is not configured yet. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
          )
        }),
        signOut: async () => {},
        onAuthStateChange: () => ({
          data: { subscription: { unsubscribe: () => {} } }
        })
      },
      from: (table: string) => ({
        select: () => ({
          order: () => ({
            eq: () => Promise.resolve({ data: [], error: null }),
            limit: () => Promise.resolve({ data: [], error: null })
          })
        }),
        insert: () => ({
          select: () => ({
            single: () =>
              Promise.resolve({
                data: null,
                error: new Error('Supabase not configured')
              })
          })
        }),
        upsert: () =>
          Promise.resolve({
            data: null,
            error: new Error('Supabase not configured')
          }),
        eq: () => ({
          single: () => Promise.resolve({ data: null, error: null })
        })
      })
    } as any;
