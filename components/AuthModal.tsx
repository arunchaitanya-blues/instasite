
import React, { useState } from 'react';
import { dbService } from '../services/dbService';
import { User } from '../types';

interface AuthModalProps {
  onClose: () => void;
  onAuth: (user: User) => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ onClose, onAuth }) => {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [isSent, setIsSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return; // Prevent double submission

    setIsLoading(true);
    setErrorMsg(null);
    try {
      await dbService.login(email, name || email.split('@')[0]);
      setIsSent(true);
    } catch (err: any) {
      console.error("Login attempt failed:", err);
      
      const isRateLimit = err?.message?.toLowerCase().includes('rate limit') || err?.status === 429;
      const isConfigError = err?.message?.toLowerCase().includes('configured') || err?.message?.toLowerCase().includes('system not configured');

      if (isRateLimit) {
        setErrorMsg("⚠️ Rate Limit Exceeded: Email provider is busy. Please continue as Guest.");
      } else if (isConfigError) {
        setErrorMsg("⚠️ Cloud Sync Offline: System connection missing. Please continue as Guest.");
      } else {
        setErrorMsg(err?.message || "Connection failed. Please check your internet or continue as Guest.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md animate-in fade-in">
      <div className="bg-white rounded-[3rem] shadow-2xl max-w-md w-full p-12 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-blue-600"></div>
        <button onClick={onClose} className="absolute top-8 right-8 text-slate-300 hover:text-slate-500 transition-colors">✕</button>
        
        {isSent ? (
          <div className="text-center py-10 animate-in slide-in-from-right-8">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl">✉️</div>
            <h3 className="text-3xl font-black mb-4 tracking-tight">Check Your Inbox</h3>
            <p className="text-slate-500 font-medium">We've sent a magic login link to <b>{email}</b>. Click the link to securely access your workspace.</p>
            <div className="mt-8 flex flex-col gap-4">
                 <button onClick={onClose} className="text-blue-600 font-black uppercase text-xs tracking-widest hover:text-blue-800 transition-colors">Back to Site</button>
                 <p className="text-[10px] text-slate-400">Tip: Check your spam folder if it doesn't arrive.</p>
            </div>
          </div>
        ) : (
          <div className="animate-in slide-in-from-left-8">
            <div className="text-center mb-10">
              <h3 className="text-3xl font-black mb-2 tracking-tight">Access Cloud Sync</h3>
              <p className="text-slate-500 font-medium">Enter your email to save and deploy your projects to our global edge network.</p>
            </div>

            {errorMsg && (
              <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-xs font-medium animate-in shake text-left">
                <p className="mb-2">{errorMsg}</p>
                <button 
                  onClick={onClose}
                  className="w-full py-2 bg-white border border-red-200 text-red-600 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-sm hover:bg-red-50 transition-all flex items-center justify-center gap-2"
                >
                  Skip Login & Continue as Guest <span aria-hidden="true">&rarr;</span>
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <input 
                required
                placeholder="Full Name"
                value={name}
                onChange={e => setName(e.target.value)}
                disabled={isLoading}
                className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-medium focus:ring-4 ring-blue-500/10 disabled:opacity-50 transition-all"
              />
              <input 
                required
                type="email"
                placeholder="email@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                disabled={isLoading}
                className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-medium focus:ring-4 ring-blue-500/10 disabled:opacity-50 transition-all"
              />
              <button 
                type="submit"
                disabled={isLoading}
                className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-xl hover:bg-black transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isLoading && <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>}
                {isLoading ? "Connecting..." : "Send Magic Link"}
              </button>
              <div className="flex justify-center gap-2 mt-4">
                <p className="text-[10px] text-center text-slate-400 font-bold uppercase tracking-widest">Powered by Supabase Auth</p>
                <span className="text-[10px] text-slate-300">•</span>
                <button type="button" onClick={onClose} className="text-[10px] text-slate-400 font-bold uppercase tracking-widest hover:text-slate-600 transition-colors">Continue as Guest</button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuthModal;
