
import React, { useState, useEffect } from 'react';
import Builder from './components/Builder';
import Renderer from './components/Renderer';
import Dashboard from './components/Dashboard';
import AuthModal from './components/AuthModal';
import { generateWebsite, generateAIImage } from './services/geminiService';
import { dbService } from './services/dbService';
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

  useEffect(() => {
    const init = async () => {
      const currentUser = await dbService.getCurrentUser();
      setUser(currentUser);
      await handleRoute();
      setIsInitialLoading(false);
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
    }
    return () => { clearInterval(stepInterval); clearInterval(timerInterval); };
  }, [status]);

  const handleBuild = async (userInput: string, model: string) => {
    setStatus('generating');
    setErrorMessage(null);
    try {
      // Step 1: Generate JSON (Fast with Flash)
      const generatedData = await generateWebsite(userInput, model);
      setLoadingStep(3); 
      
      // Step 2: Generate Assets with slight delay between parallel calls to avoid burst 429s
      const heroImagePromise = generateAIImage(generatedData.hero.imageUrl, "16:9");
      await new Promise(r => setTimeout(r, 1000)); // Buffer to avoid overlapping burst
      const aboutImagePromise = generateAIImage(generatedData.about.imageUrl, "1:1");
      
      const [heroImage, aboutImage] = await Promise.all([heroImagePromise, aboutImagePromise]);

      const projectId = Math.random().toString(36).substr(2, 9);
      const project: WebsiteData = {
        ...generatedData,
        hero: { ...generatedData.hero, imageUrl: heroImage },
        about: { ...generatedData.about, imageUrl: aboutImage },
        id: projectId,
        generationTime: elapsedSeconds,
        deployments: []
      };

      await dbService.saveProject(project);
      window.location.hash = `#/project/${projectId}`;
    } catch (err: any) {
      console.error("Build failed:", err);
      setStatus('error');
      setErrorMessage(err?.message || "Synthesis halted due to network conditions. Try using Lite Engine for faster results.");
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
        <button onClick={() => setIsSidebarMinimized(!isSidebarMinimized)} className="hidden lg:flex absolute -right-3 top-24 w-6 h-12 bg-white border border-slate-200 rounded-full items-center justify-center hover:bg-slate-50 shadow-sm z-[120]">
          <svg className={`w-3 h-3 text-slate-400 transition-transform ${isSidebarMinimized ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M15 19l-7-7 7-7" /></svg>
        </button>

        <div className="p-6 lg:p-8 border-b border-slate-100 overflow-hidden">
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
        </div>

        <div className={`p-4 border-t border-slate-100 ${isSidebarMinimized ? 'lg:px-2' : 'lg:p-8'}`}>
          {user ? (
            <div className="space-y-4 text-center">
              <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-xl overflow-hidden">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black text-xs shrink-0">{user.name[0]}</div>
                {!isSidebarMinimized && <p className="text-[10px] font-black truncate">{user.name}</p>}
              </div>
              {!isSidebarMinimized && <button onClick={handleLogout} className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-red-500 transition-colors">Sign Out</button>}
            </div>
          ) : (
            <button onClick={() => setShowAuth(true)} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl">Sign In</button>
          )}
        </div>
      </aside>

      <main className={`flex-1 h-screen flex flex-col ${status === 'workspace' ? 'overflow-hidden' : 'overflow-y-auto custom-scrollbar'}`}>
        <div className="lg:hidden flex items-center justify-between p-4 bg-white border-b border-slate-100 z-50">
          <button onClick={() => setIsMobileMenuOpen(true)} className="p-2 text-slate-900"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M4 12h16M4 18h16" /></svg></button>
          <div className="font-black text-lg tracking-tighter">INSTANTSITE</div>
          <div className="w-10"></div>
        </div>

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
               <div className="bg-white/70 backdrop-blur-xl px-10 py-5 rounded-[2.5rem] border border-white shadow-2xl flex items-center gap-4 animate-in slide-in-from-bottom-4">
                 <div className="w-2 h-2 rounded-full bg-indigo-600 animate-ping"></div>
                 <p className="text-xl text-slate-700 font-bold">{loadingSteps[loadingStep]}</p>
               </div>
               <p className="mt-10 text-slate-400 font-black uppercase tracking-[0.2em] text-[10px]">Production Mode: Edge Optimized</p>
            </div>
          ) : status === 'error' ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 max-w-xl mx-auto">
               <div className="w-24 h-24 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-8 text-4xl">⚠️</div>
               <h2 className="text-4xl font-black mb-4 uppercase tracking-tighter text-red-600">Synthesis Halted</h2>
               <p className="text-lg text-slate-500 mb-10 font-medium">{errorMessage}</p>
               <button onClick={() => setStatus('idle')} className="px-10 py-5 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-xl hover:bg-black transition-all active:scale-95">Restart Engine</button>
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
