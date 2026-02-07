
import React, { useState, useEffect } from 'react';
import { dbService } from '../services/dbService';
import { supabaseConfig } from '../services/supabaseClient';
import { User } from '../types';

interface AuthModalProps {
  onClose: () => void;
  onAuth: (user: User) => void;
}

type AuthView = 'signin' | 'signup' | 'magic';

const AuthModal: React.FC<AuthModalProps> = ({ onClose, onAuth }) => {
  const [view, setView] = useState<AuthView>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isSent, setIsSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [animateIn, setAnimateIn] = useState(false);

  const isOffline = !supabaseConfig.isConfigured;

  useEffect(() => {
    setAnimateIn(true);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (view === 'signup') {
        if (!name || !email || !password) throw new Error("All fields are required");
        const user = await dbService.register(email, password, name);
        if (user) {
          onAuth(user);
          onClose();
        } else {
          // If user is null but no error thrown, likely email confirmation required
          setIsSent(true);
        }
      } else if (view === 'signin') {
        if (!email || !password) throw new Error("Email and password required");
        const user = await dbService.loginWithPassword(email, password);
        if (user) {
          onAuth(user);
          onClose();
        }
      } else if (view === 'magic') {
        if (!email) throw new Error("Email required");
        await dbService.login(email, name || 'User');
        setIsSent(true);
      }
    } catch (err: any) {
      setError(err.message || "Authentication failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  const resetForm = (newView: AuthView) => {
    setView(newView);
    setError(null);
    setIsSent(false);
    // Keep email if switching between modes for convenience
  };

  const renderSuccess = () => (
    <div className="text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm border border-emerald-100">
        <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
      </div>
      <h3 className="text-2xl font-black text-slate-900 mb-2 tracking-tight">
        {view === 'magic' ? 'Check your inbox' : 'Account Created'}
      </h3>
      <p className="text-slate-500 font-medium mb-8 leading-relaxed">
        {view === 'magic' 
          ? <span>We've sent a magic link to <strong className="text-slate-900">{email}</strong>. Click it to login.</span>
          : <span>Please check your email at <strong className="text-slate-900">{email}</strong> to confirm your account.</span>
        }
      </p>
      <button 
        onClick={onClose} 
        className="text-blue-600 font-black uppercase text-xs tracking-widest hover:text-blue-700 transition-colors flex items-center justify-center gap-2 mx-auto"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        Return to Site
      </button>
    </div>
  );

  return (
    <div 
      onClick={handleBackdropClick}
      className={`fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md transition-opacity duration-300 ${animateIn ? 'opacity-100' : 'opacity-0'}`}
    >
      <div 
        className={`bg-white rounded-[2rem] shadow-2xl w-full max-w-md relative overflow-hidden transition-all duration-500 ease-out transform ${animateIn ? 'translate-y-0 scale-100' : 'translate-y-8 scale-95'}`}
      >
        {/* Header Bar */}
        <div className={`h-2 w-full bg-gradient-to-r ${isOffline ? 'from-amber-400 to-orange-500' : 'from-blue-600 to-indigo-600'}`}></div>

        {/* Close Button */}
        <button 
          onClick={onClose} 
          className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all z-10"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>

        <div className="p-8 md:p-10">
          {isSent ? renderSuccess() : (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
              
              <div className="text-center mb-8">
                {/* Mode Toggles */}
                <div className="inline-flex bg-slate-100 rounded-xl p-1 mb-6">
                   <button 
                      onClick={() => resetForm('signin')}
                      className={`px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${view === 'signin' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                   >
                     Sign In
                   </button>
                   <button 
                      onClick={() => resetForm('signup')}
                      className={`px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${view === 'signup' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                   >
                     Sign Up
                   </button>
                </div>

                <h3 className="text-3xl font-black text-slate-900 mb-2 tracking-tight">
                   {view === 'signin' ? 'Welcome Back' : view === 'signup' ? 'Create Account' : 'Magic Link'}
                </h3>
                {isOffline && (
                   <span className="inline-block mt-2 px-3 py-1 bg-amber-50 text-amber-600 border border-amber-100 rounded-full text-[10px] font-black uppercase tracking-widest">
                      Local Sandbox Mode
                   </span>
                )}
              </div>

              {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl text-red-500 text-xs font-bold text-center animate-in shake">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {view === 'signup' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Full Name</label>
                    <input 
                      required
                      placeholder="e.g. Elon Musk"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
                  <input 
                    required
                    type="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>

                {view !== 'magic' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Password</label>
                    <input 
                      required
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                  </div>
                )}

                <button 
                  disabled={isLoading}
                  className={`w-full py-4 rounded-xl font-black text-sm uppercase tracking-widest shadow-xl flex items-center justify-center gap-3 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-white mt-4 ${isOffline ? 'bg-amber-500 hover:bg-amber-600' : 'bg-slate-900 hover:bg-black'}`}
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <span>
                        {view === 'signin' ? 'Sign In' : view === 'signup' ? 'Create Account' : 'Send Link'}
                      </span>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                    </>
                  )}
                </button>
              </form>
              
              {view !== 'magic' && !isOffline && (
                 <div className="mt-6 text-center">
                    <button 
                      onClick={() => resetForm('magic')}
                      className="text-xs font-bold text-slate-400 hover:text-blue-600 transition-colors"
                    >
                      Forgot password? Use Magic Link
                    </button>
                 </div>
              )}
              
              {view === 'magic' && (
                <div className="mt-6 text-center">
                   <button 
                     onClick={() => resetForm('signin')}
                     className="text-xs font-bold text-slate-400 hover:text-blue-600 transition-colors"
                   >
                     Back to Password Login
                   </button>
                </div>
              )}

            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
