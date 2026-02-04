
import { createClient } from '@supabase/supabase-js';

// Read env variables from process.env instead of import.meta.env
// to fix Property 'env' does not exist on type 'ImportMeta' errors.
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

// Check for valid configuration
const isConfigured = !!(
  supabaseUrl &&
  typeof supabaseUrl === 'string' &&
  supabaseUrl.startsWith('https://') &&
  supabaseAnonKey &&
  supabaseAnonKey.length > 50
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
            'Supabase is not configured yet. Please set SUPABASE_URL and SUPABASE_ANON_KEY.'
          )
        }),
        signOut: async () => {},
        onAuthStateChange: () => ({
          data: { subscription: { unsubscribe: () => {} } }
        })
      },
      from: (_table: string) => ({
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
    } as any);
