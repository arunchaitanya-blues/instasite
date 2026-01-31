import React, { useState, useEffect, useRef } from 'react';
import { WebsiteData, Lead, Domain } from '../types';
import { dbService } from '../services/dbService';
import { exportService } from '../services/exportService';

interface DashboardProps {
  data: WebsiteData;
  leads?: Lead[];
  onUpdateDomain: (domain: Domain) => void;
  onUpdateSEO: (config: Partial<WebsiteData['config']>) => void;
  onDeploy: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ data, leads: initialLeads, onUpdateDomain, onUpdateSEO, onDeploy }) => {
  const { analytics, config, deployments = [] } = data;
  const [activeTab, setActiveTab] = useState<'insights' | 'crm' | 'deploy' | 'seo'>('insights');
  const [leads, setLeads] = useState<Lead[]>(initialLeads || []);
  const [domainInput, setDomainInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [viewSource, setViewSource] = useState(false);
  const [isBuilding, setIsBuilding] = useState(false);
  const [buildLogs, setBuildLogs] = useState<string[]>([]);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchLeads = async () => {
      const fetchedLeads = await dbService.getLeads(data.id);
      setLeads(fetchedLeads);
    };
    fetchLeads();
  }, [initialLeads, data.id]);

  useEffect(() => {
    if (logEndRef.current) logEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [buildLogs]);

  const maxVal = Math.max(...(analytics?.projections?.map(p => p.value) || [100]));
  const chartPoints = (analytics?.projections || []).map((p, i) => 
    `${(i * 100) / (analytics.projections.length - 1)},${100 - (p.value * 80) / maxVal}`
  ).join(' ');

  const handleConnectDomain = () => {
    if (!domainInput.includes('.')) return;
    setIsVerifying(true);
    setTimeout(() => {
      onUpdateDomain({ url: domainInput, status: 'pending', type: 'custom' });
      setIsVerifying(false);
    }, 2000);
  };

  const handleStartDeploy = () => {
    setIsBuilding(true);
    setBuildLogs(["Initializing edge build environment..."]);
    
    const steps = [
      "Cloning repository...",
      "Installing dependencies...",
      "Optimizing media assets...",
      "Generating static HTML for SEO...",
      "Pushing to Cloudflare Edge...",
      "Assigning SSL certificates...",
      "Deployment successful!"
    ];

    steps.forEach((step, i) => {
      setTimeout(() => {
        setBuildLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${step}`]);
        if (i === steps.length - 1) {
          setTimeout(() => {
            onDeploy();
            setIsBuilding(false);
          }, 1000);
        }
      }, (i + 1) * 600);
    });
  };

  const staticHTML = exportService.generateHTML(data);

  return (
    <div className="bg-[#0b0f1a] text-white min-h-[90vh] rounded-[3rem] overflow-hidden flex flex-col lg:flex-row shadow-2xl border border-white/5 font-sans animate-in zoom-in-95 duration-500">
      <aside className="w-full lg:w-64 bg-slate-900/30 border-r border-white/5 p-6 lg:p-8 flex flex-col gap-8 shrink-0">
        <div className="text-[10px] font-black text-slate-600 uppercase tracking-[0.3em]">Hosting Console</div>
        <nav className="flex flex-col gap-2">
          {[
            { id: 'insights', label: 'Real-time Stats', icon: '📊' },
            { id: 'crm', label: 'Captured Leads', icon: '📇' },
            { id: 'seo', label: 'SEO & Social', icon: '🌍' },
            { id: 'deploy', label: 'Infrastructure', icon: '⚙️' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-4 px-6 py-4 rounded-2xl font-bold text-sm transition-all text-left ${activeTab === tab.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-500 hover:bg-white/5'}`}
            >
              <span className="text-base">{tab.icon}</span> {tab.label}
            </button>
          ))}
        </nav>

        <div className="mt-auto p-6 bg-white/5 rounded-3xl border border-white/5">
           <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Network Health</p>
           <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-[10px] font-bold text-emerald-500">Global CDN Up</span>
           </div>
        </div>
      </aside>

      <main className="flex-grow p-6 lg:p-10 overflow-y-auto custom-scrollbar">
        {activeTab === 'insights' && (
          <div className="animate-in fade-in duration-500">
            <h2 className="text-3xl lg:text-4xl font-black mb-10 tracking-tight">Performance Analytics</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
               <div className="bg-white/5 p-8 rounded-[2.5rem] border border-white/5 group hover:bg-white/10 transition-colors">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Edge Requests</p>
                  <div className="text-3xl font-black">{analytics?.visitors?.toLocaleString() || '1,200'}</div>
               </div>
               <div className="bg-white/5 p-8 rounded-[2.5rem] border border-white/5 group hover:bg-white/10 transition-colors">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Avg Latency</p>
                  <div className="text-3xl font-black text-blue-400">14ms</div>
               </div>
               <div className="bg-white/5 p-8 rounded-[2.5rem] border border-white/5 group hover:bg-white/10 transition-colors">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Leads Secured</p>
                  <div className="text-3xl font-black text-emerald-400">{leads.length}</div>
               </div>
            </div>
            
            <div className="bg-white/5 p-8 lg:p-10 rounded-[3rem] border border-white/5">
               <h3 className="font-bold mb-8 flex items-center gap-2">
                 <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                 Visitor Traffic (Last 30 Days)
               </h3>
               <div className="h-48 w-full relative">
                  <svg className="w-full h-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <path d={`M 0,100 L ${chartPoints} L 100,100 Z`} fill="rgba(37, 99, 235, 0.1)" />
                    <polyline fill="none" stroke="#2563eb" strokeWidth="3" points={chartPoints} />
                  </svg>
               </div>
            </div>
          </div>
        )}

        {activeTab === 'crm' && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-3xl lg:text-4xl font-black mb-10 tracking-tight">Lead Database</h2>
            <div className="bg-slate-900/50 rounded-[2.5rem] border border-white/5 overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/5 bg-white/5">
                    <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 uppercase tracking-widest">Email Address</th>
                    <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 uppercase tracking-widest">Timestamp (GMT)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {leads.length > 0 ? leads.map(l => (
                    <tr key={l.id} className="hover:bg-white/5 transition-colors group">
                      <td className="px-8 py-5 font-bold group-hover:text-blue-400 transition-colors">{l.email}</td>
                      <td className="px-8 py-5 text-slate-400 text-xs">{new Date(l.timestamp).toLocaleString()}</td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={2} className="px-8 py-20 text-center text-slate-500 font-bold italic">No leads captured yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'seo' && (
          <div className="animate-in slide-in-from-bottom-4 duration-500 max-w-4xl">
            <h2 className="text-3xl lg:text-4xl font-black mb-4 tracking-tight">Search & Social</h2>
            <p className="text-slate-400 mb-10 font-medium">Manage how your brand appears on the global web.</p>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
              <div className="bg-white/5 p-8 lg:p-10 rounded-[3rem] border border-white/10">
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-6">Google Search Preview</h3>
                <div className="bg-white rounded-2xl p-6 text-left shadow-2xl scale-95 origin-top-left">
                   <p className="text-[10px] text-slate-500 mb-1">https://{data.domain?.url || 'instantsite.app/p/' + data.id.slice(0,4)}</p>
                   <h4 className="text-blue-700 text-lg font-medium mb-1 hover:underline cursor-pointer leading-tight">{config.businessName} — Professional Web Solutions</h4>
                   <p className="text-slate-600 text-xs leading-snug truncate-2-lines">{config.seoDescription || "Built with InstantSite AI."}</p>
                </div>
              </div>

              <div className="bg-white/5 p-8 lg:p-10 rounded-[3rem] border border-white/10">
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-6">Social Share (OpenGraph)</h3>
                <div className="bg-slate-100 rounded-2xl overflow-hidden border border-slate-200 scale-95 origin-top-left">
                   <div className="aspect-video bg-slate-200 flex items-center justify-center text-slate-400 font-bold italic overflow-hidden">
                      <img src={data.hero.imageUrl} className="w-full h-full object-cover opacity-50 grayscale" alt="OG Preview" />
                   </div>
                   <div className="p-4 bg-white">
                      <p className="text-[10px] text-slate-400 uppercase font-black">{data.domain?.url || 'YOURSITE.AI'}</p>
                      <h4 className="text-slate-900 font-bold">{config.businessName}</h4>
                   </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Meta Description (SEO)</label>
                <textarea 
                  value={config.seoDescription}
                  onChange={(e) => onUpdateSEO({ seoDescription: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:ring-4 ring-blue-500/20 outline-none font-medium h-32 resize-none transition-all focus:bg-white/10"
                  placeholder="Describe your brand for search engines..."
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'deploy' && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10 gap-4">
              <h2 className="text-3xl lg:text-4xl font-black tracking-tight">Infrastructure Control</h2>
              <button 
                onClick={handleStartDeploy}
                disabled={isBuilding}
                className="px-8 py-4 bg-blue-600 hover:bg-blue-500 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-600/20 transition-all flex items-center gap-3 disabled:opacity-50"
              >
                {isBuilding ? '⚡ Build in Progress...' : '🚀 Push to Production'}
              </button>
            </div>
            
            {isBuilding && (
              <div className="mb-12 bg-black rounded-[2rem] p-8 border border-white/10 font-mono text-xs text-blue-400 h-64 overflow-y-auto shadow-inner">
                <div className="flex items-center gap-2 mb-4 text-white">
                  <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                  <span>EDGE_BUILD_LOGS.sh</span>
                </div>
                {buildLogs.map((log, i) => (
                  <div key={i} className="mb-1 animate-in slide-in-from-left-2">{log}</div>
                ))}
                <div ref={logEndRef} />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
               <div className="p-8 lg:p-10 bg-white/5 rounded-[3rem] border border-white/5">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center text-xl">🌐</div>
                    <div>
                      <h4 className="font-bold">Edge Network Status</h4>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Global CDN Status</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between text-xs py-2 border-b border-white/5">
                      <span className="text-slate-400">SSL Certificate</span>
                      <span className="text-emerald-500 font-bold">Auto-renewing (A+)</span>
                    </div>
                    <div className="flex justify-between text-xs py-2 border-b border-white/5">
                      <span className="text-slate-400">Global WAF</span>
                      <span className="text-emerald-500 font-bold">Protected</span>
                    </div>
                    <div className="flex justify-between text-xs py-2">
                      <span className="text-slate-400">Node Status</span>
                      <span className="text-emerald-500 font-bold">128 Regions Active</span>
                    </div>
                  </div>
               </div>

               <div className="p-8 lg:p-10 bg-white/5 rounded-[3rem] border border-white/5">
                  <h4 className="font-bold mb-6 text-[10px] text-slate-500 uppercase tracking-widest">Custom DNS Configuration</h4>
                  {data.domain?.type === 'custom' ? (
                    <div className="space-y-4">
                      <div className="p-4 bg-black/40 rounded-2xl border border-white/5 flex justify-between items-center">
                        <div>
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">A Record</p>
                          <code className="text-blue-400">76.76.21.21</code>
                        </div>
                        <span className="text-[8px] font-black px-2 py-1 bg-emerald-500/20 text-emerald-500 rounded-full">ACTIVE</span>
                      </div>
                      <div className="p-4 bg-black/40 rounded-2xl border border-white/5 flex justify-between items-center">
                        <div>
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">CNAME</p>
                          <code className="text-blue-400">cname.instantsite-dns.com</code>
                        </div>
                        <span className="text-[8px] font-black px-2 py-1 bg-emerald-500/20 text-emerald-500 rounded-full">ACTIVE</span>
                      </div>
                      <button onClick={() => onUpdateDomain({url: '', status: 'verified', type: 'subdomain'})} className="w-full py-3 text-[10px] font-black text-slate-500 uppercase tracking-widest hover:text-red-500 transition-colors">Disconnect Domain</button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <input 
                        value={domainInput}
                        onChange={(e) => setDomainInput(e.target.value)}
                        placeholder="yourdomain.com"
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:ring-4 ring-blue-500/20 outline-none font-bold text-white transition-all focus:bg-white/10"
                      />
                      <button 
                        onClick={handleConnectDomain}
                        disabled={isVerifying || !domainInput.includes('.')}
                        className="w-full py-4 bg-white text-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-all shadow-xl shadow-white/5 disabled:opacity-50"
                      >
                        {isVerifying ? 'Verifying...' : 'Connect Custom Domain'}
                      </button>
                      <p className="text-[9px] text-slate-500 text-center font-bold">Standard subdomain provided for free: <span className="text-blue-500">{data.id.slice(0,6)}.instantsite.app</span></p>
                    </div>
                  )}
               </div>
            </div>

            <div className="bg-white/5 p-8 lg:p-10 rounded-[3rem] border border-white/5">
              <h4 className="font-bold mb-6 text-[10px] text-slate-500 uppercase tracking-widest">Deployment History</h4>
              <div className="space-y-2">
                {deployments.length > 0 ? deployments.map(d => (
                  <div key={d.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 text-xs">
                    <div className="flex items-center gap-4">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-bold">{d.version}</span>
                      <span className="text-slate-500 font-mono text-[10px] uppercase">{d.id}</span>
                    </div>
                    <span className="text-slate-400">{new Date(d.timestamp).toLocaleString()}</span>
                  </div>
                )) : (
                  <div className="p-10 text-center text-slate-600 text-xs font-bold italic">No deployments found. Push to production to begin.</div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;