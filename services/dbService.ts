
import { Lead, User, WebsiteData } from "../types";
import { supabase, supabaseConfig } from "./supabaseClient";
import { AuthChangeEvent, Session } from '@supabase/supabase-js';

const PRO_STATUS_KEY = 'instantsite_pro_unlocked';
const PROJECTS_KEY = 'instantsite_local_projects';

const getLocalProjects = (): WebsiteData[] => {
  try {
    const data = localStorage.getItem(PROJECTS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

const saveLocalProjects = (projects: WebsiteData[]) => {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch (e: any) {
    if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      console.warn("Storage Full. Pruning session data...");
      const sorted = [...projects].sort((a: any, b: any) => (b.lastUpdated || 0) - (a.lastUpdated || 0));
      const pruned = sorted.slice(0, 3);
      try {
        localStorage.setItem(PROJECTS_KEY, JSON.stringify(pruned));
      } catch {
        localStorage.removeItem(PROJECTS_KEY);
      }
    } else {
      throw e;
    }
  }
};

export const dbService = {
  // Listen for auth changes (Magic Link clicks, OAuth redirects, etc.)
  subscribeToAuth: (callback: (event: AuthChangeEvent, session: Session | null) => void) => {
    if (!supabaseConfig.isConfigured) return { unsubscribe: () => {} };
    const { data } = supabase.auth.onAuthStateChange(callback);
    return data.subscription;
  },

  getCurrentUser: async (): Promise<User | null> => {
    if (!supabaseConfig.isConfigured) return null;
    try {
      // getUser() is safer than getSession() as it validates the token with the server
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      return { id: user.id, email: user.email || '', name: user.user_metadata?.name || 'User' };
    } catch { return null; }
  },

  register: async (email: string, password: string, name: string): Promise<User | null> => {
    if (!supabaseConfig.isConfigured) {
      await new Promise(resolve => setTimeout(resolve, 600));
      return { id: 'guest-local', email, name };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } }
    });
    
    if (error) throw error;
    
    // STRICT CHECK: Only return user if a session is established.
    // If Email Confirmations are enabled in Supabase (default), session will be null.
    // Returning null here tells the UI to show "Check your email".
    if (data.user && data.session) {
        return { 
            id: data.user.id, 
            email: data.user.email!, 
            name: data.user.user_metadata.name 
        };
    }
    return null;
  },

  loginWithPassword: async (email: string, password: string): Promise<User | null> => {
    if (!supabaseConfig.isConfigured) {
      await new Promise(resolve => setTimeout(resolve, 600));
      return { id: 'guest-local', email, name: 'Guest' };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    if (data.user && data.session) {
        return { 
            id: data.user.id, 
            email: data.user.email!, 
            name: data.user.user_metadata.name || 'User' 
        };
    }
    return null;
  },

  login: async (email: string, name: string): Promise<User | null> => {
    if (!supabaseConfig.isConfigured) {
      await new Promise(resolve => setTimeout(resolve, 600));
      return { id: 'guest-local', email, name };
    }

    const { error } = await supabase.auth.signInWithOtp({ 
      email, 
      options: { 
        data: { name },
        emailRedirectTo: window.location.origin 
      } 
    });
    if (error) throw error;
    return { id: 'pending', email, name };
  },

  logout: async () => { 
    if (supabaseConfig.isConfigured) {
      await supabase.auth.signOut(); 
    }
  },

  isProUnlocked: (): boolean => localStorage.getItem(PRO_STATUS_KEY) === 'true',
  unlockPro: () => localStorage.setItem(PRO_STATUS_KEY, 'true'),

  getLeads: async (projectId?: string): Promise<Lead[]> => {
    if (!supabaseConfig.isConfigured) return [];
    try {
      let query = supabase.from('leads').select('*').order('timestamp', { ascending: false });
      if (projectId) query = query.eq('project_id', projectId);
      const { data } = await query;
      return (data as Lead[]) || [];
    } catch { return []; }
  },

  saveLead: async (email: string, source: 'newsletter' | 'contact', projectId: string): Promise<Lead> => {
    const newLead = { email, source, project_id: projectId, timestamp: Date.now() };
    if (!supabaseConfig.isConfigured) {
      return { ...newLead, id: Math.random().toString(36).substr(2, 9) };
    }

    try {
      const { data } = await supabase.from('leads').insert([newLead]).select().single();
      return data as Lead;
    } catch { return { ...newLead, id: Math.random().toString(36).substr(2, 9) }; }
  },

  saveProject: async (website: WebsiteData) => {
    const local = getLocalProjects();
    const index = local.findIndex(p => p.id === website.id);
    const projectWithTimestamp = { ...website, lastUpdated: Date.now() };
    
    if (index > -1) local[index] = projectWithTimestamp as any;
    else local.push(projectWithTimestamp as any);
    
    saveLocalProjects(local);

    if (supabaseConfig.isConfigured) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase.from('projects').upsert({ 
            ...website, 
            user_id: user.id, 
            updated_at: new Date().toISOString() 
          }, { onConflict: 'id' });
        }
      } catch {}
    }
  },

  getProjects: async (): Promise<WebsiteData[]> => {
    return getLocalProjects().sort((a: any, b: any) => (b.lastUpdated || 0) - (a.lastUpdated || 0));
  },

  getProjectById: async (id: string): Promise<WebsiteData | null> => {
    const local = getLocalProjects();
    const found = local.find(p => p.id === id);
    if (found) return found;
    
    if (supabaseConfig.isConfigured) {
      try {
        const { data } = await supabase.from('projects').select('*').eq('id', id).single();
        return data as WebsiteData;
      } catch { return null; }
    }
    return null;
  }
};
