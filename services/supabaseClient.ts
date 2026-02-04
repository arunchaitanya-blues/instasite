
import { createClient } from '@supabase/supabase-js';

// Robust environment variable accessor
const getEnv = (key: string): string => {
  const variants = [
    key,
    `VITE_${key}`,
    `NEXT_PUBLIC_${key}`,
    `REACT_APP_${key}`
  ];

  let value = '';

  // 1. Check import.meta.env (Vite)
  try {
    if (import.meta && (import.meta as any).env) {
      for (const v of variants) {
        if ((import.meta as any).env[v]) {
          value = (import.meta as any).env[v];
          break;
        }
      }
    }
  } catch (e) {}

  if (value) return value;

  // 2. Check process.env (Node/Vercel build)
  try {
    if (typeof process !== 'undefined' && process.env) {
      for (const v of variants) {
        if ((process.env as any)[v]) {
          value = (process.env as any)[v];
          break;
        }
      }
    }
  } catch (e) {}

  return value || '';
};

const supabaseUrl = getEnv('SUPABASE_URL');
const supabaseAnonKey = getEnv('SUPABASE_ANON_KEY');

// Relaxed configuration check: just ensure they exist
const isConfigured = !!(supabaseUrl && supabaseAnonKey);

if (!isConfigured) {
  // Warn only in development/console to avoid leaking info, but help debug
  console.warn("Supabase Config Missing. Checked variants of SUPABASE_URL and SUPABASE_ANON_KEY.");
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
          console.error("Supabase Connection Failed: Missing Environment Variables. Ensure SUPABASE_URL and SUPABASE_ANON_KEY are set.");
          return {
            data: null,
            error: new Error('Supabase is not configured. Please add SUPABASE_URL and SUPABASE_ANON_KEY to your environment variables.')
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
