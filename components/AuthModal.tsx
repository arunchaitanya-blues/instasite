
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
    setIsLoading(true);
    setErrorMsg(null);
    try {
      await dbService.login(email, name || email.split('@')[0]);
      setIsSent(true);
    } catch (err: any) {
      console.error("Login attempt failed:", err);
      setErrorMsg(err?.message || "Error sending magic link. Please check your Supabase credentials.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md animate-in fade-in">
      <div className="bg-white rounded-[3rem] shadow-2xl max-w-md w-full p-12 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-blue-600"></div>
        <button onClick={onClose} className="absolute top-8 right-8 text-slate-300 hover:text-slate-500">✕</button>
        
        {isSent ? (
          <div className="text-center py-10">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl">✉️</div>
            <h3 className="text-3xl font-black mb-4 tracking-tight">Check Your Inbox</h3>
            <p className="text-slate-500 font-medium">We've sent a magic login link to <b>{email}</b>. Click the link to securely access your workspace.</p>
            <button onClick={onClose} className="mt-8 text-blue-600 font-black uppercase text-xs tracking-widest">Back to Site</button>
          </div>
        ) : (
          <>
            <div className="text-center mb-10">
              <h3 className="text-3xl font-black mb-2 tracking-tight">Access Cloud Sync</h3>
              <p className="text-slate-500 font-medium">Enter your email to save and deploy your projects to our global edge network.</p>
            </div>

            {errorMsg && (
              <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-xs font-medium">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <input 
                required
                placeholder="Full Name"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-medium focus:ring-4 ring-blue-500/10"
              />
              <input 
                required
                type="email"
                placeholder="email@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-medium focus:ring-4 ring-blue-500/10"
              />
              <button 
                disabled={isLoading}
                className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-xl hover:bg-black transition-all active:scale-95 disabled:opacity-50"
              >
                {isLoading ? "Connecting..." : "Send Magic Link"}
              </button>
              <p className="text-[10px] text-center text-slate-400 font-bold uppercase tracking-widest mt-4">Powered by Supabase Auth</p>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthModal;
