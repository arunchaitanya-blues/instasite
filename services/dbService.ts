
import { Lead, User, WebsiteData } from "../types";
import { supabase } from "./supabaseClient";

const PRO_STATUS_KEY = 'instantsite_pro_unlocked';
const PROJECTS_KEY = 'instantsite_local_projects';

// Helper to handle local storage fallback
const getLocalProjects = (): WebsiteData[] => {
  try {
    const data = localStorage.getItem(PROJECTS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

const saveLocalProjects = (projects: WebsiteData[]) => {
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
};

export const dbService = {
  // Auth
  getCurrentUser: async (): Promise<User | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      return {
        id: user.id,
        email: user.email || '',
        name: user.user_metadata?.name || user.email?.split('@')[0] || 'User'
      };
    } catch {
      return null;
    }
  },

  login: async (email: string, name: string): Promise<User | null> => {
    const { data, error } = await supabase.auth.signInWithOtp({ 
      email,
      options: {
        data: { name }
      }
    });
    if (error) throw error;
    return { id: 'pending', email, name };
  },

  logout: async () => {
    await supabase.auth.signOut();
  },

  // Pro Status
  isProUnlocked: (): boolean => {
    return localStorage.getItem(PRO_STATUS_KEY) === 'true';
  },
  unlockPro: () => {
    localStorage.setItem(PRO_STATUS_KEY, 'true');
  },

  // Leads
  getLeads: async (projectId?: string): Promise<Lead[]> => {
    try {
      let query = supabase.from('leads').select('*').order('timestamp', { ascending: false });
      if (projectId) query = query.eq('project_id', projectId);
      
      const { data, error } = await query;
      if (error) throw error;
      return data as Lead[];
    } catch {
      // Fallback: in a real demo we'd store leads locally too if desired
      return [];
    }
  },

  saveLead: async (email: string, source: 'newsletter' | 'contact', projectId: string): Promise<Lead> => {
    const newLead = {
      email,
      source,
      project_id: projectId,
      timestamp: Date.now()
    };
    try {
      const { data, error } = await supabase.from('leads').insert([newLead]).select().single();
      if (error) throw error;
      return data as Lead;
    } catch (e) {
      console.warn("Supabase lead save failed, lead only exists in current session session", e);
      return { ...newLead, id: Math.random().toString(36).substr(2, 9) };
    }
  },

  // Projects - Hybrid approach: Save to localStorage ALWAYS, and attempt Supabase if available
  saveProject: async (website: WebsiteData) => {
    // 1. Save locally first for guaranteed persistence
    const local = getLocalProjects();
    const index = local.findIndex(p => p.id === website.id);
    if (index > -1) {
      local[index] = { ...website, lastUpdated: Date.now() } as any;
    } else {
      local.push({ ...website, lastUpdated: Date.now() } as any);
    }
    saveLocalProjects(local);

    // 2. Attempt Supabase sync
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const payload = {
          ...website,
          user_id: user.id,
          updated_at: new Date().toISOString()
        };
        await supabase.from('projects').upsert(payload, { onConflict: 'id' });
      }
    } catch (e) {
      console.debug("Supabase sync skipped - using local storage only");
    }
  },

  getProjects: async (): Promise<WebsiteData[]> => {
    // Return local projects as the source of truth for immediate responsiveness
    return getLocalProjects().sort((a: any, b: any) => (b.lastUpdated || 0) - (a.lastUpdated || 0));
  },

  getProjectById: async (id: string): Promise<WebsiteData | null> => {
    const local = getLocalProjects();
    const found = local.find(p => p.id === id);
    if (found) return found;

    // Only check Supabase if not found locally
    try {
      const { data, error } = await supabase.from('projects').select('*').eq('id', id).single();
      if (!error && data) return data as WebsiteData;
    } catch {}
    
    return null;
  }
};
