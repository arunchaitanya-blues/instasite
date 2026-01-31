
import React, { useState, useEffect, useRef } from 'react';
import { dbService } from '../services/dbService';

interface BuilderProps {
  onBuild: (userInput: string, model: string) => void;
  isLoading: boolean;
  isProUnlocked: boolean;
  onUnlockPro: () => void;
}

const Builder: React.FC<BuilderProps> = ({ onBuild, isLoading, isProUnlocked, onUnlockPro }) => {
  const [userInput, setUserInput] = useState('');
  const [isProMode, setIsProMode] = useState(false); // Forced to false
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [isListening, setIsListening] = useState(false);
  
  const recognitionRef = useRef<any>(null);

  // FEATURE FLAG: Set to true to disable Pro mode while in development
  const IS_PRO_DEVELOPING = true;

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      
      recognitionRef.current.onresult = (event: any) => {
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            setUserInput(prev => prev + (prev.endsWith(' ') ? '' : ' ') + event.results[i][0].transcript);
          }
        }
      };

      recognitionRef.current.onend = () => setIsListening(false);
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setIsListening(true);
      recognitionRef.current?.start();
    }
  };

  const trendingPrompts = [
    "High-end fashion boutique in Paris",
    "Cyberpunk themed gaming cafe in Tokyo",
    "Organic skincare brand for surfers",
    "Law firm for innovative tech startups",
    "Minimalist architecture studio portfolio"
  ];

  const handleProToggle = () => {
    if (IS_PRO_DEVELOPING) {
      alert("The Pro Engine is currently in development and will be available soon!");
      return;
    }
    
    if (!dbService.isProUnlocked()) {
      setShowUpgradeModal(true);
    } else {
      setIsProMode(!isProMode);
    }
  };

  const handleMockPayment = () => {
    setIsProcessingPayment(true);
    setTimeout(() => {
      setIsProcessingPayment(false);
      dbService.unlockPro();
      onUnlockPro();
      setIsProMode(true);
      setShowUpgradeModal(false);
    }, 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim()) return;
    // Always use Lite Engine (Flash) while Pro is developing
    const model = 'gemini-3-flash-preview';
    onBuild(userInput, model);
  };

  return (
    <div className="max-w-4xl mx-auto py-20 px-6 animate-in fade-in slide-in-from-top-4 duration-1000">
      {showUpgradeModal && !IS_PRO_DEVELOPING && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-[3rem] shadow-2xl max-w-lg w-full p-10 overflow-hidden relative border border-white/20">
            <div className="absolute top-0 right-0 p-8">
               <button onClick={() => setShowUpgradeModal(false)} className="text-slate-300 hover:text-slate-500 transition-colors">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
               </button>
            </div>
            
            <div className="text-center">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-50 text-indigo-600 text-xs font-black uppercase tracking-widest mb-6 border border-indigo-100">
                ✨ Unlock Premium Engine
              </div>
              <h3 className="text-4xl font-black text-slate-900 mb-4 tracking-tight leading-none">Power Up Your Website</h3>
              <p className="text-lg text-slate-500 mb-8 font-medium">Get the most advanced reasoning model for your brand.</p>
              
              <div className="space-y-4 mb-10">
                {[
                  "Gemini 3 Pro reasoning engine",
                  "Complex multi-page architectures",
                  "Advanced SEO meta-data generation",
                  "Deep-logic personal analysis",
                  "High-fidelity image selection"
                ].map((text, i) => (
                  <div key={i} className="flex items-center gap-3 text-left p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center text-white text-[10px]">✓</div>
                    <span className="text-sm font-bold text-slate-700">{text}</span>
                  </div>
                ))}
              </div>

              <div className="p-2 bg-slate-900 rounded-[2rem] flex flex-col gap-1">
                 <button 
                  disabled={isProcessingPayment}
                  onClick={handleMockPayment}
                  className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[1.5rem] font-black text-xl transition-all shadow-xl shadow-indigo-900/20 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                 >
                  {isProcessingPayment ? (
                    <>
                      <svg className="animate-spin h-6 w-6 text-white" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Processing...</span>
                    </>
                  ) : (
                    "Unlock Pro for $19.00"
                  )}
                 </button>
                 <p className="text-[10px] text-slate-500 font-bold py-2">ONE-TIME PAYMENT • LIFETIME SESSION ACCESS</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="text-center mb-16">
        <h1 className="text-7xl md:text-8xl font-black text-slate-900 mb-8 tracking-tighter leading-[0.9]">
          One idea.<br /><span className="text-indigo-600">Pure magic.</span>
        </h1>
        <p className="text-2xl text-slate-400 max-w-2xl mx-auto font-medium">
          Whether it's for a <span className="text-slate-900 underline decoration-indigo-500 underline-offset-4 text-decoration-thickness-2">Business</span> or your <span className="text-slate-900 underline decoration-indigo-500 underline-offset-4">Personal Brand</span>, we'll build it in seconds.
        </p>
      </div>

      <div className="flex justify-center mb-8">
        <div className="p-1.5 bg-slate-100 rounded-3xl flex items-center gap-1 shadow-inner border border-slate-200">
          <button 
            type="button"
            onClick={() => setIsProMode(false)}
            className={`px-6 py-2.5 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${!isProMode ? 'bg-white shadow-md text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Lite Engine (Fast)
          </button>
          <button 
            type="button"
            onClick={handleProToggle}
            className={`px-6 py-2.5 rounded-2xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 relative ${isProMode ? 'bg-indigo-600 shadow-md text-white' : 'text-slate-300 bg-slate-200/50 cursor-not-allowed opacity-60'}`}
          >
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
            </svg>
            Pro Engine
            {IS_PRO_DEVELOPING && (
              <span className="absolute -top-3 -right-2 bg-slate-800 text-[8px] text-white px-2 py-0.5 rounded-full font-black">DEVELOPING</span>
            )}
          </button>
        </div>
      </div>

      <div className="relative">
        <form onSubmit={handleSubmit} className={`relative z-10 glass-panel p-3 rounded-[3rem] shadow-2xl space-y-4 border transition-all duration-500 ${isProMode ? 'border-indigo-300 ring-4 ring-indigo-500 ring-opacity-10' : 'border-white border-opacity-50'}`}>
          <div className="relative">
            <textarea
              required
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              rows={8}
              className="w-full p-8 text-2xl rounded-[2.5rem] border-none focus:ring-0 transition-all resize-none bg-transparent placeholder:text-slate-300 font-medium leading-relaxed"
              placeholder="Describe your vision... (e.g. A high-end minimal watch boutique in Tokyo)"
            />
            
            <div className="absolute bottom-6 right-6 flex items-center gap-3">
              <button
                type="button"
                onClick={toggleListening}
                className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${isListening ? 'bg-red-500 animate-pulse text-white shadow-red-200' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'} shadow-lg`}
              >
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                   <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                </svg>
              </button>

              <button
                type="submit"
                disabled={isLoading || !userInput.trim()}
                className={`px-10 py-5 text-white font-black text-xl rounded-[2rem] shadow-2xl transition-all transform hover:-translate-y-2 active:translate-y-0 flex items-center justify-center gap-4 group ${isProMode ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200' : 'bg-slate-900 hover:bg-black shadow-slate-200'} disabled:opacity-50`}
              >
                {isLoading ? (
                  <span>Designing...</span>
                ) : (
                  <>
                    <span>Generate Website</span>
                    <svg className="w-6 h-6 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 5l7 7-7 7" />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
        <div className={`absolute -inset-4 bg-gradient-to-tr rounded-[4rem] blur-2xl -z-10 opacity-60 transition-all duration-700 ${isProMode ? 'from-indigo-200 to-purple-200' : 'from-indigo-100 to-pink-50'}`}></div>
      </div>

      <div className="mt-12 flex flex-wrap justify-center gap-3">
        <span className="text-xs font-black uppercase tracking-widest text-slate-400 self-center mr-2">Quick Ideas:</span>
        {trendingPrompts.map((p, i) => (
          <button 
            key={i} 
            type="button"
            onClick={() => setUserInput(p)}
            className="px-5 py-2 rounded-full bg-white border border-slate-100 text-sm font-bold text-slate-500 hover:border-indigo-300 hover:text-indigo-600 transition-all shadow-sm active:scale-95"
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
};

export default Builder;
