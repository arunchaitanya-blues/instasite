
import { Lead, User, WebsiteData } from "../types";
import { supabase, supabaseConfig } from "./supabaseClient";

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
  getCurrentUser: async (): Promise<User | null> => {
    // If offline, we don't persist auth state between reloads unless we wanted to use localStorage for user
    // For now, return null to force "Guest" mode
    if (!supabaseConfig.isConfigured) return null;
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      return { id: user.id, email: user.email || '', name: user.user_metadata?.name || 'User' };
    } catch { return null; }
  },

  login: async (email: string, name: string): Promise<User | null> => {
    // FIX: Handle offline/demo mode gracefully
    if (!supabaseConfig.isConfigured) {
      console.warn("Supabase not configured. Using Guest Mode (Local Storage Only).");
      // Simulate network delay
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
    if (error) {
      console.error("Supabase Auth Error:", error.message);
      throw error;
    }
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
    
    // FIX: Return mock lead if offline
    if (!supabaseConfig.isConfigured) {
      return { ...newLead, id: Math.random().toString(36).substr(2, 9) };
    }

    try {
      const { data } = await supabase.from('leads').insert([newLead]).select().single();
      return data as Lead;
    } catch { return { ...newLead, id: Math.random().toString(36).substr(2, 9) }; }
  },

  saveProject: async (website: WebsiteData) => {
    // Always save locally first (Offline First architecture)
    const local = getLocalProjects();
    const index = local.findIndex(p => p.id === website.id);
    const projectWithTimestamp = { ...website, lastUpdated: Date.now() };
    
    if (index > -1) local[index] = projectWithTimestamp as any;
    else local.push(projectWithTimestamp as any);
    
    saveLocalProjects(local);

    // Only try cloud sync if configured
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
