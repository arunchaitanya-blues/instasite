
import React, { useState, useEffect } from 'react';
import Builder from './components/Builder';
import Renderer from './components/Renderer';
import Dashboard from './components/Dashboard';
import AuthModal from './components/AuthModal';
import { generateWebsite, generateAIImage } from './services/geminiService';
import { dbService } from './services/dbService';
import { supabase } from './services/supabaseClient';
import { WebsiteData, BuildStatus, Lead, User, Domain } from './types';

const App: React.FC = () => {
  const [status, setStatus] = useState<BuildStatus>('idle');
  const [data, setData] = useState<WebsiteData | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [editorMode, setEditorMode] = useState<'edit' | 'preview' | 'dashboard'>('edit');
  const [loadingStep, setLoadingStep] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isSidebarMinimized, setIsSidebarMinimized] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProUnlocked, setIsProUnlocked] = useState(dbService.isProUnlocked());
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<WebsiteData[]>([]);

  const loadingSteps = [
    "Optimizing brand logic...",
    "Drafting high-conversion copy...",
    "Synthesizing architecture...",
    "Curating visual assets...",
    "Finalizing edge deployment..."
  ];

  const handleRoute = async () => {
    const hash = window.location.hash;
    setIsMobileMenuOpen(false);

    // If the hash contains auth data, ignore it here to let Supabase Auth handle it
    if (hash.includes('access_token=') || hash.includes('type=magiclink')) {
      return;
    }

    if (hash.startsWith('#/project/')) {
      const id = hash.split('/')[2];
      const project = await dbService.getProjectById(id);
      if (project) {
        setData(project);
        setStatus('workspace');
        const projectLeads = await dbService.getLeads(id);
        setLeads(projectLeads);
        setErrorMessage(null);
      } else { window.location.hash = ''; }
    } else {
      setStatus('idle');
      setData(null);
    }
  };

  const loadHistory = async () => {
    const projects = await dbService.getProjects();
    setHistory(projects.slice(0, 5));
  };

  useEffect(() => {
    const init = async () => {
      // 1. Check current session
      const currentUser = await dbService.getCurrentUser();
      setUser(currentUser);
      
      // 2. Setup Auth Listener for Magic Links
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (session?.user) {
          const u: User = { 
            id: session.user.id, 
            email: session.user.email || '', 
            name: session.user.user_metadata?.name || 'User' 
          };
          setUser(u);
          setShowAuth(false);
          await loadHistory();

          // Clean up the URL hash if it contains auth tokens
          if (window.location.hash.includes('access_token')) {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          setHistory([]);
        }
      });

      // 3. Load UI State
      await loadHistory();
      await handleRoute();
      setIsInitialLoading(false);

      return () => {
        subscription.unsubscribe();
      };
    };

    init();
    window.addEventListener('hashchange', handleRoute);
    return () => window.removeEventListener('hashchange', handleRoute);
  }, []);

  useEffect(() => {
    let stepInterval: any, timerInterval: any;
    if (status === 'generating') {
      setElapsedSeconds(0);
      stepInterval = setInterval(() => setLoadingStep(s => s < loadingSteps.length - 1 ? s + 1 : s), 2000); 
      timerInterval = setInterval(() => setElapsedSeconds(prev => prev + 1), 1000);
    } else {
      setLoadingStep(0);
    }
    return () => { clearInterval(stepInterval); clearInterval(timerInterval); };
  }, [status]);

  const handleBuild = async (userInput: string, model: string) => {
    setStatus('generating');
    setErrorMessage(null);
    try {
      const generatedData = await generateWebsite(userInput, model);
      setLoadingStep(3); 
      
      // Robust null checking for prompts
      const heroPrompt = generatedData?.hero?.imageUrl || 'modern minimalist business website header';
      const aboutPrompt = generatedData?.about?.imageUrl || 'professional team meeting collaboration';
      
      const heroImagePromise = generateAIImage(heroPrompt, "16:9");
      const aboutImagePromise = generateAIImage(aboutPrompt, "1:1");
      
      const [heroImage, aboutImage] = await Promise.all([heroImagePromise, aboutImagePromise]);

      const projectId = Math.random().toString(36).substr(2, 9);
      
      // Merge generated data with safe defaults to prevent crashes
      const project: WebsiteData = {
        id: projectId,
        generationTime: elapsedSeconds,
        deployments: [],
        config: {
          primaryColor: '#6366f1',
          secondaryColor: '#f8fafc',
          fontFamily: 'sans-serif',
          businessName: 'New Project',
          logoText: 'NP',
          seoDescription: 'Generated by InstantSite AI',
          layoutVariant: 'centered',
          aesthetic: 'glass',
          ...(generatedData?.config || {})
        },
        hero: {
          title: 'Welcome',
          subtitle: 'Your new website is ready.',
          ctaText: 'Get Started',
          imageUrl: heroImage,
          ...(generatedData?.hero || {})
        },
        about: {
          title: 'About Us',
          content: 'We are a company dedicated to excellence.',
          imageUrl: aboutImage,
          ...(generatedData?.about || {})
        },
        features: generatedData?.features || [],
        testimonials: generatedData?.testimonials || [],
        navigation: generatedData?.navigation || [],
        contact: {
            address: '123 Innovation Dr',
            email: 'contact@example.com',
            phone: '(555) 123-4567',
            ...(generatedData?.contact || {})
        },
        footer: {
            tagline: 'Built with AI',
            ...(generatedData?.footer || {})
        },
        analytics: {
            visitors: 0,
            conversionRate: '0%',
            bounceRate: '0%',
            avgSession: '0m',
            topSources: [],
            projections: [],
            aiInsight: 'No data yet.',
            ...(generatedData?.analytics || {})
        },
        groundedData: {
            location: '',
            phone: '',
            whatsapp: '',
            hours: '',
            ...(generatedData?.groundedData || {})
        }
      };

      await dbService.saveProject(project);
      await loadHistory();
      window.location.hash = `#/project/${projectId}`;
    } catch (err: any) {
      console.error("Build failed:", err);
      setStatus('error');
      setErrorMessage(err?.message || "An unexpected error occurred during synthesis.");
    }
  };

  const handleUpdateData = async (updates: Partial<WebsiteData>) => {
    if (!data) return;
    const updated = { ...data, ...updates };
    setData(updated);
    await dbService.saveProject(updated);
  };

  const handleUpdateDomain = (domain: Domain) => handleUpdateData({ domain });
  const handleUpdateSEO = (seoConfig: Partial<WebsiteData['config']>) => {
    if (!data) return;
    handleUpdateData({ config: { ...data.config, ...seoConfig } });
  };

  const handleDeploy = () => {
    if (!data) return;
    const newDeployment = {
      id: Math.random().toString(36).substr(2, 6),
      timestamp: Date.now(),
      status: 'success' as const,
      version: (data.deployments?.length || 0) + 1 + ".0.0"
    };
    handleUpdateData({ 
      deployments: [newDeployment, ...(data.deployments || [])],
      lastDeployed: Date.now()
    });
  };

  const handleLogout = async () => {
    await dbService.logout();
    setUser(null);
    window.location.hash = '';
  };

  if (isInitialLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 font-sans selection:bg-blue-100 overflow-hidden text-slate-900">
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} onAuth={(u) => { setUser(u); setShowAuth(false); }} />}

      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] lg:hidden" onClick={() => setIsMobileMenuOpen(false)} />
      )}

      <aside className={`fixed inset-y-0 left-0 z-[110] lg:relative lg:flex bg-white border-r border-slate-200 flex flex-col shrink-0 transition-all duration-300 ease-in-out shadow-sm ${isMobileMenuOpen ? 'translate-x-0 w-72' : '-translate-x-full lg:translate-x-0'} ${isSidebarMinimized ? 'lg:w-20' : 'lg:w-80'}`}>
        <div className="p-6 lg:p-8 border-b border-slate-100 overflow-hidden shrink-0">
          <div className="flex items-center gap-4 font-black text-xl lg:text-2xl tracking-tighter text-slate-900 cursor-pointer" onClick={() => window.location.hash = ''}>
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-xl shrink-0"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg></div>
            <span className={`uppercase whitespace-nowrap ${isSidebarMinimized ? 'lg:opacity-0 lg:w-0' : 'opacity-100 w-auto'}`}>INSTANTSITE</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-6 custom-scrollbar">
          <button onClick={() => { setStatus('idle'); setErrorMessage(null); window.location.hash = ''; }} className={`w-full flex items-center gap-4 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${status === 'idle' ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-50 text-slate-500'} ${isSidebarMinimized ? 'lg:px-0 lg:justify-center' : 'px-6'}`}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" /></svg>
            {!isSidebarMinimized && <span>New Site</span>}
          </button>

          {status === 'workspace' && data && (
            <div className="space-y-2 animate-in slide-in-from-left-4">
              <button onClick={() => setEditorMode('edit')} className={`w-full flex items-center gap-4 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${editorMode === 'edit' ? 'bg-blue-600 text-white shadow-lg' : 'bg-white text-slate-500'} ${isSidebarMinimized ? 'lg:px-0 lg:justify-center' : 'px-6'}`}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                {!isSidebarMinimized && <span>Visual Editor</span>}
              </button>
              <button onClick={() => setEditorMode('dashboard')} className={`w-full flex items-center gap-4 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${editorMode === 'dashboard' ? 'bg-blue-600 text-white shadow-lg' : 'bg-white text-slate-500'} ${isSidebarMinimized ? 'lg:px-0 lg:justify-center' : 'px-6'}`}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                {!isSidebarMinimized && <span>Site Console</span>}
              </button>
            </div>
          )}

          {!isSidebarMinimized && history.length > 0 && (
            <div className="mt-8 animate-in fade-in slide-in-from-bottom-4">
              <p className="px-6 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Recent History</p>
              <div className="space-y-1">
                {history.map(project => (
                  <button
                    key={project.id}
                    onClick={() => window.location.hash = `#/project/${project.id}`}
                    className="w-full text-left px-6 py-3 hover:bg-slate-50 transition-colors flex items-center gap-3 group"
                  >
                    <div className="w-2 h-2 rounded-full bg-slate-200 group-hover:bg-blue-500 transition-colors"></div>
                    <span className="text-xs font-bold text-slate-600 truncate">{project.config.businessName}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-100 shrink-0 bg-white">
          {!user ? (
            <button 
              onClick={() => setShowAuth(true)}
              className="w-full group relative flex items-center gap-4 p-4 rounded-2xl bg-slate-50 hover:bg-blue-50 transition-all border border-slate-100 hover:border-blue-100"
            >
              <div className="w-10 h-10 rounded-full bg-slate-200 group-hover:bg-blue-600 flex items-center justify-center text-slate-500 group-hover:text-white transition-all">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
              </div>
              {!isSidebarMinimized && (
                <div className="text-left overflow-hidden">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Guest Workspace</p>
                  <p className="text-sm font-black text-slate-900 truncate">Login to Cloud Sync</p>
                </div>
              )}
            </button>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-blue-50/50 border border-blue-100">
                <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-black text-lg">
                  {user.name?.[0].toUpperCase() || user.email?.[0].toUpperCase()}
                </div>
                {!isSidebarMinimized && (
                  <div className="text-left overflow-hidden">
                    <p className="text-[10px] font-black uppercase tracking-widest text-blue-600 mb-0.5">Cloud User</p>
                    <p className="text-sm font-black text-slate-900 truncate">{user.name || user.email.split('@')[0]}</p>
                  </div>
                )}
              </div>
              {!isSidebarMinimized && (
                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                  Sign Out
                </button>
              )}
            </div>
          )}
        </div>
      </aside>

      <main className={`flex-1 h-screen flex flex-col ${status === 'workspace' ? 'overflow-hidden' : 'overflow-y-auto custom-scrollbar'}`}>
        <div className={`max-w-[1600px] mx-auto p-4 lg:p-12 w-full flex flex-col ${status === 'workspace' ? 'h-full overflow-hidden' : 'min-h-full'}`}>
          {status === 'idle' ? (
            <Builder onBuild={handleBuild} isLoading={false} isProUnlocked={isProUnlocked} onUnlockPro={() => setIsProUnlocked(true)} />
          ) : status === 'generating' ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 animate-in fade-in duration-500">
               <div className="relative mb-12 group">
                 <div className="w-32 h-32 border-[12px] border-slate-100 border-t-indigo-600 rounded-full animate-spin shadow-2xl"></div>
                 <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-3xl font-black text-slate-900 tracking-tighter">{elapsedSeconds}s</span>
                 </div>
               </div>
               <h2 className="text-5xl font-black mb-6 uppercase tracking-tighter text-slate-900">Synthesis Active</h2>
               <div className="max-w-md w-full mb-12">
                 <div className="w-full h-1 bg-slate-200 rounded-full overflow-hidden">
                   <div 
                    className="h-full bg-indigo-600 transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(79,70,229,0.5)]" 
                    style={{ width: `${((loadingStep + 1) / loadingSteps.length) * 100}%` }}
                   />
                 </div>
               </div>
               <div className="bg-white/70 backdrop-blur-xl px-10 py-5 rounded-[2.5rem] border border-white shadow-2xl flex items-center gap-4 animate-in slide-in-from-bottom-4">
                 <div className="w-2 h-2 rounded-full bg-indigo-600 animate-ping"></div>
                 <p className="text-xl text-slate-700 font-bold">{loadingSteps[loadingStep]}</p>
               </div>
            </div>
          ) : status === 'error' ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 max-w-xl mx-auto">
               <div className="w-24 h-24 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-8 text-4xl">⚠️</div>
               <h2 className="text-4xl font-black mb-4 uppercase tracking-tighter text-red-600">Synthesis Halted</h2>
               <div className="p-6 bg-slate-100 rounded-3xl mb-10 w-full text-left font-mono text-xs border border-red-200">
                  <p className="font-black text-red-600 uppercase mb-2">Detailed Error Log:</p>
                  <p className="text-slate-600 break-words">{errorMessage}</p>
               </div>
               <button onClick={() => setStatus('idle')} className="px-10 py-5 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-xl hover:bg-black transition-all active:scale-95">Go Back & Fix</button>
            </div>
          ) : status === 'workspace' && data ? (
            <div className="animate-in fade-in h-full flex flex-col min-h-0">
              <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4 shrink-0">
                 <div className="flex flex-col">
                   <h3 className="text-sm font-black text-slate-400 uppercase tracking-[0.3em]">Workspace: {data.config.businessName}</h3>
                   {data.generationTime && (
                     <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mt-1">✨ Synthesized in {data.generationTime}s</span>
                   )}
                 </div>
                 <div className="bg-slate-200/50 p-1 rounded-2xl flex items-center gap-1 border border-slate-200">
                    <button onClick={() => setEditorMode('edit')} className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${editorMode === 'edit' ? 'bg-indigo-600 text-white shadow-xl' : 'text-slate-500'}`}>Edit</button>
                    <button onClick={() => setEditorMode('preview')} className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${editorMode === 'preview' ? 'bg-emerald-600 text-white shadow-xl' : 'text-slate-500'}`}>Preview</button>
                    <button onClick={() => setEditorMode('dashboard')} className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${editorMode === 'dashboard' ? 'bg-slate-900 text-white shadow-xl' : 'text-slate-500'}`}>Console</button>
                 </div>
              </div>

              <div className="flex-1 min-h-0 relative">
                {editorMode === 'dashboard' ? (
                  <div className="h-full overflow-y-auto custom-scrollbar rounded-[3rem]">
                    <Dashboard data={data} leads={leads} onUpdateDomain={handleUpdateDomain} onUpdateSEO={handleUpdateSEO} onDeploy={handleDeploy} />
                  </div>
                ) : (
                  <div className="h-full bg-white rounded-[3rem] shadow-2xl overflow-y-auto custom-scrollbar border-2 border-slate-100 overscroll-contain touch-pan-y">
                    <Renderer data={data} isEditing={editorMode === 'edit'} onUpdate={handleUpdateData} onLeadCapture={async () => setLeads(await dbService.getLeads(data.id))} />
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
};

export default App;
