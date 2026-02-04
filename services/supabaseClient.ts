import { createClient } from '@supabase/supabase-js';

// Safe environment variable accessor to prevent "undefined" property access errors
const getEnv = (key: string): string => {
  // 1. Check process.env (Standard Node/CommonJS/Shims)
  try {
    if (typeof process !== 'undefined' && process.env && (process.env as any)[key]) {
      return (process.env as any)[key];
    }
  } catch (e) {}

  // 2. Check import.meta.env (Vite/ESM)
  try {
    const meta = import.meta as any;
    if (meta && meta.env && meta.env[key]) {
      return meta.env[key];
    }
  } catch (e) {}

  // 3. Fallback for specific global injections
  try {
    if (typeof window !== 'undefined' && (window as any)._env_ && (window as any)._env_[key]) {
      return (window as any)._env_[key];
    }
  } catch (e) {}

  return '';
};

const supabaseUrl = getEnv('SUPABASE_URL');
const supabaseAnonKey = getEnv('SUPABASE_ANON_KEY');

// Check for valid configuration
const isConfigured = !!(
  supabaseUrl &&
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
        signInWithOtp: async (params: any) => {
          console.error("Supabase Config Error: URL or Key is missing.", { url: supabaseUrl, hasKey: !!supabaseAnonKey });
          return {
            data: null,
            error: new Error('Supabase is not configured. Please add SUPABASE_URL and SUPABASE_ANON_KEY to your environment.')
          };
        },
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
