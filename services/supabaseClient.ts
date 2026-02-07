
import { createClient } from '@supabase/supabase-js';

// Helper to reliably get environment variables in various environments (Vite, CRA, Next.js, Node)
const getEnvVar = (key: string): string | undefined => {
  // 1. Check standard process.env (Next.js, CRA, Node)
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key];
  }
  
  // 2. Check import.meta.env (Vite)
  try {
    // @ts-ignore - explicitly handling Vite types which might not be present in all tsconfigs
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
      // @ts-ignore
      return import.meta.env[key];
    }
    // Check for VITE_ prefixed variables as fallback
    // @ts-ignore
    const viteKey = `VITE_${key}`;
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[viteKey]) {
      // @ts-ignore
      return import.meta.env[viteKey];
    }
  } catch (e) {
    // Ignore errors in environments where import.meta is not supported
  }

  return undefined;
};

const supabaseUrl = getEnvVar('SUPABASE_URL');
const supabaseAnonKey = getEnvVar('SUPABASE_ANON_KEY');

// Check for valid configuration
const isConfigured = !!(
  supabaseUrl && 
  typeof supabaseUrl === 'string' && 
  supabaseUrl.startsWith('https://') && 
  supabaseAnonKey &&
  supabaseAnonKey.length > 20
);

export const supabaseConfig = {
  url: supabaseUrl || 'NOT_CONFIGURED',
  key: supabaseAnonKey ? '••••••••' + supabaseAnonKey.slice(-8) : 'NOT_CONFIGURED',
  isConfigured
};

// Create the client or a mock if not configured
export const supabase = isConfigured 
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : {
      auth: {
        getUser: async () => ({ data: { user: null }, error: null }),
        signInWithOtp: async () => ({ data: null, error: new Error("Supabase is not configured yet.") }),
        signInWithPassword: async () => ({ data: null, error: new Error("Supabase is not configured yet.") }),
        signUp: async () => ({ data: null, error: new Error("Supabase is not configured yet.") }),
        signOut: async () => {},
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } })
      },
      from: (table: string) => ({
        select: () => ({ 
          order: () => ({ 
            eq: () => Promise.resolve({ data: [], error: null }),
            limit: () => Promise.resolve({ data: [], error: null }) 
          }) 
        }),
        insert: () => ({ select: () => ({ single: () => Promise.resolve({ data: null, error: new Error("Supabase not configured") }) }) }),
        upsert: () => Promise.resolve({ data: null, error: new Error("Supabase not configured") }),
        eq: () => ({ single: () => Promise.resolve({ data: null, error: null }) })
      })
    } as any;
