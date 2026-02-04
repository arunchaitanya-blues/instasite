
import { createClient } from '@supabase/supabase-js';

// Access environment variables using process.env
// Fix: Use process.env instead of import.meta.env to resolve "Property 'env' does not exist on type 'ImportMeta'" error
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
  key: supabaseAnonKey ? '••••' + supabaseAnonKey.slice(-8) : 'NOT_CONFIGURED',
  isConfigured
};

// Create the client or a functional mock if not configured
export const supabase = isConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : ({
      auth: {
        getUser: async () => ({ data: { user: null }, error: null }),
        signInWithOtp: async () => ({
          data: null,
          error: new Error(
            'Supabase is not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY in your environment.'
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
            limit: () => Promise.resolve({ data: [], error: null }),
            then: (cb: any) => Promise.resolve({ data: [], error: null }).then(cb)
          }),
          then: (cb: any) => Promise.resolve({ data: [], error: null }).then(cb)
        }),
        insert: () => ({
          select: () => ({
            single: () => Promise.resolve({ data: null, error: new Error('Supabase not configured') })
          })
        }),
        upsert: () => Promise.resolve({ data: null, error: new Error('Supabase not configured') }),
        eq: () => ({
          single: () => Promise.resolve({ data: null, error: null })
        })
      })
    } as any);
