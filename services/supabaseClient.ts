
import { createClient } from '@supabase/supabase-js';

// Safe access to environment variables
const getEnv = (key: string) => {
  try {
    return (window as any).process?.env?.[key] || (process.env as any)?.[key];
  } catch {
    return undefined;
  }
};

const supabaseUrl = getEnv('SUPABASE_URL');
const supabaseAnonKey = getEnv('SUPABASE_ANON_KEY');

// Check for valid configuration
const isConfigured = !!(supabaseUrl && supabaseUrl.startsWith('http') && supabaseAnonKey);

export const supabaseConfig = {
  url: supabaseUrl || 'NOT_CONFIGURED',
  key: supabaseAnonKey ? '••••••••' + supabaseAnonKey.slice(-8) : 'NOT_CONFIGURED',
  isConfigured
};

export const supabase = isConfigured 
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : {
      auth: {
        getUser: async () => ({ data: { user: null }, error: new Error("Missing SUPABASE_URL") }),
        signInWithOtp: async () => ({ data: null, error: new Error("Supabase not configured") }),
        signOut: async () => {},
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } })
      },
      from: (table: string) => ({
        select: () => ({ 
          order: () => ({ 
            eq: () => Promise.resolve({ data: [], error: new Error(`Config missing for table ${table}`) }),
            limit: () => Promise.resolve({ data: [], error: null }) 
          }) 
        }),
        insert: () => ({ select: () => ({ single: () => Promise.resolve({ data: null, error: new Error("Config missing") }) }) }),
        upsert: () => Promise.resolve({ data: null, error: new Error("Config missing") }),
        eq: () => ({ single: () => Promise.resolve({ data: null, error: null }) })
      })
    } as any;
