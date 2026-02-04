
import { createClient } from '@supabase/supabase-js';

// Access environment variables explicitly to ensure Vite replaces them at build time.
// Dynamic access (e.g. import.meta.env[key]) fails in production builds because 
// bundlers replace `import.meta.env.KEY` string literals.

const getSupabaseUrl = () => {
  // @ts-ignore
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    // @ts-ignore
    if (import.meta.env.SUPABASE_URL) return import.meta.env.SUPABASE_URL;
    // @ts-ignore
    if (import.meta.env.VITE_SUPABASE_URL) return import.meta.env.VITE_SUPABASE_URL;
    // @ts-ignore
    if (import.meta.env.NEXT_PUBLIC_SUPABASE_URL) return import.meta.env.NEXT_PUBLIC_SUPABASE_URL;
  }
  // Fallback for Node/Server environments
  if (typeof process !== 'undefined' && process.env) {
    if (process.env.SUPABASE_URL) return process.env.SUPABASE_URL;
    if (process.env.VITE_SUPABASE_URL) return process.env.VITE_SUPABASE_URL;
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) return process.env.NEXT_PUBLIC_SUPABASE_URL;
  }
  return '';
};

const getSupabaseAnonKey = () => {
  // @ts-ignore
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    // @ts-ignore
    if (import.meta.env.SUPABASE_ANON_KEY) return import.meta.env.SUPABASE_ANON_KEY;
    // @ts-ignore
    if (import.meta.env.VITE_SUPABASE_ANON_KEY) return import.meta.env.VITE_SUPABASE_ANON_KEY;
    // @ts-ignore
    if (import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  }
  // Fallback for Node/Server environments
  if (typeof process !== 'undefined' && process.env) {
    if (process.env.SUPABASE_ANON_KEY) return process.env.SUPABASE_ANON_KEY;
    if (process.env.VITE_SUPABASE_ANON_KEY) return process.env.VITE_SUPABASE_ANON_KEY;
    if (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  }
  return '';
};

const supabaseUrl = getSupabaseUrl();
const supabaseAnonKey = getSupabaseAnonKey();

// Check if configured
const isConfigured = !!(supabaseUrl && supabaseAnonKey && supabaseUrl !== 'undefined' && !supabaseUrl.includes('your_supabase_project_url'));

if (!isConfigured) {
  console.warn(`Supabase Config Missing or Invalid. 
    URL found: ${!!supabaseUrl} (${supabaseUrl ? 'Set' : 'Empty'})
    Key found: ${!!supabaseAnonKey}
    Please check your .env file or Vercel Environment Variables.
    Required: SUPABASE_URL, SUPABASE_ANON_KEY`);
}

export const supabaseConfig = {
  url: supabaseUrl || 'NOT_CONFIGURED',
  key: supabaseAnonKey ? '••••' + supabaseAnonKey.slice(-8) : 'NOT_CONFIGURED',
  isConfigured
};

export const supabase = isConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : ({
      auth: {
        getUser: async () => ({ data: { user: null }, error: null }),
        signInWithOtp: async () => {
          console.error("Supabase Connection Failed: Missing Environment Variables.");
          return {
            data: null,
            error: new Error('System not configured. You can continue as Guest.')
          };
        },
        signOut: async () => {},
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } })
      },
      from: () => ({
        select: () => ({
          order: () => ({
            eq: () => Promise.resolve({ data: [], error: null }),
            limit: () => Promise.resolve({ data: [], error: null }),
            then: (cb: any) => Promise.resolve({ data: [], error: null }).then(cb)
          }),
          then: (cb: any) => Promise.resolve({ data: [], error: null }).then(cb)
        }),
        insert: () => ({ select: () => ({ single: () => Promise.resolve({ data: null, error: null }) }) }),
        upsert: () => Promise.resolve({ data: null, error: null }),
        eq: () => ({ single: () => Promise.resolve({ data: null, error: null }) })
      })
    } as any);
