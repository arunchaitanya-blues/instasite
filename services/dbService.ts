
import { Lead, User, WebsiteData } from "../types";
import { supabase } from "./supabaseClient";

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
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      return { id: user.id, email: user.email || '', name: user.user_metadata?.name || 'User' };
    } catch { return null; }
  },

  login: async (email: string, name: string): Promise<User | null> => {
    // Ensure redirect URL is clean and absolute
    const redirectTo = window.location.origin.replace(/\/$/, '');
    
    const { error } = await supabase.auth.signInWithOtp({ 
      email, 
      options: { 
        data: { name },
        emailRedirectTo: redirectTo
      } 
    });
    
    if (error) {
      console.error("Supabase Auth Error:", error.message);
      throw error;
    }
    return { id: 'pending', email, name };
  },

  logout: async () => { await supabase.auth.signOut(); },

  isProUnlocked: (): boolean => localStorage.getItem(PRO_STATUS_KEY) === 'true',
  unlockPro: () => localStorage.setItem(PRO_STATUS_KEY, 'true'),

  getLeads: async (projectId?: string): Promise<Lead[]> => {
    try {
      let query = supabase.from('leads').select('*').order('timestamp', { ascending: false });
      if (projectId) query = query.eq('project_id', projectId);
      const { data } = await query;
      return (data as Lead[]) || [];
    } catch { return []; }
  },

  saveLead: async (email: string, source: 'newsletter' | 'contact', projectId: string): Promise<Lead> => {
    const newLead = { email, source, project_id: projectId, timestamp: Date.now() };
    
    // 1. Try to fetch project details to get owner email
    const project = await dbService.getProjectById(projectId);
    
    // 2. Trigger SMTP Email (Fire and Forget)
    if (project?.contact?.email) {
      fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: project.contact.email, // Send to the site owner
          subject: `New Lead from ${project.config.businessName}`,
          text: `You have a new submission!\n\nSource: ${source}\nEmail: ${email}\n\nCheck your dashboard for more details.`
        })
      }).catch(err => console.warn("Failed to send notification email:", err));
    }

    try {
      const { data } = await supabase.from('leads').insert([newLead]).select().single();
      return data as Lead;
    } catch { 
      // Fallback for offline mode or guest users
      return { ...newLead, id: Math.random().toString(36).substr(2, 9) } as any; 
    }
  },

  saveProject: async (website: WebsiteData) => {
    const local = getLocalProjects();
    const index = local.findIndex(p => p.id === website.id);
    const projectWithTimestamp = { ...website, lastUpdated: Date.now() };
    
    if (index > -1) local[index] = projectWithTimestamp as any;
    else local.push(projectWithTimestamp as any);
    
    saveLocalProjects(local);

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
  },

  getProjects: async (): Promise<WebsiteData[]> => {
    return getLocalProjects().sort((a: any, b: any) => (b.lastUpdated || 0) - (a.lastUpdated || 0));
  },

  getProjectById: async (id: string): Promise<WebsiteData | null> => {
    const local = getLocalProjects();
    const found = local.find(p => p.id === id);
    if (found) return found;
    try {
      const { data } = await supabase.from('projects').select('*').eq('id', id).single();
      return data as WebsiteData;
    } catch { return null; }
  }
};
