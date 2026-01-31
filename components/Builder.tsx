
import React, { useState, useEffect, useRef } from 'react';

interface BuilderProps {
  onBuild: (userInput: string, model: string) => void;
  isLoading: boolean;
  isProUnlocked: boolean;
  onUnlockPro: () => void;
}

const Builder: React.FC<BuilderProps> = ({ onBuild, isLoading, isProUnlocked, onUnlockPro }) => {
  const [userInput, setUserInput] = useState('');
  const [isProMode, setIsProMode] = useState(false);
  const [isListening, setIsListening] = useState(false);
  
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      
      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            setUserInput(prev => prev + (prev.endsWith(' ') ? '' : ' ') + event.results[i][0].transcript);
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
      };
      recognitionRef.current.onend = () => setIsListening(false);
    }
  }, []);

  // Ensure Pro Mode is disabled if locked
  useEffect(() => {
    if (!isProUnlocked && isProMode) {
      setIsProMode(false);
    }
  }, [isProUnlocked]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setIsListening(true);
      recognitionRef.current?.start();
    }
  };

  const handleProToggle = () => {
    if (isProMode) {
      setIsProMode(false);
      return;
    }

    if (!isProUnlocked) {
      if (window.confirm("🔒 Unlock Professional Intelligence?\n\nEnhanced Reasoning uses Gemini 1.5 Pro for superior layout architecture and copy generation.\n\nUpgrade now?")) {
        onUnlockPro();
        // Optimistically enable it, though useEffect will confirm it once prop updates
        setIsProMode(true);
      }
      return;
    }

    setIsProMode(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim()) return;
    // Security check: only allow Pro model if unlocked
    const model = (isProMode && isProUnlocked) ? 'gemini-3-pro-preview' : 'gemini-3-flash-preview';
    onBuild(userInput, model);
  };

  return (
    <div className="max-w-4xl mx-auto py-20 px-6 animate-in fade-in slide-in-from-top-4 duration-1000">
      <div className="text-center mb-16">
        <div className="inline-block px-4 py-1.5 mb-6 rounded-full bg-blue-50 border border-blue-100 text-[10px] font-black uppercase tracking-[0.3em] text-blue-600">
          Powered by Gemini 3 Synthesis
        </div>
        <h1 className="text-6xl md:text-8xl font-black tracking-tighter mb-6 bg-gradient-to-br from-slate-900 to-slate-500 bg-clip-text text-transparent leading-tight">
          Instant Site Synthesis.
        </h1>
        <p className="text-xl text-slate-500 font-medium max-w-2xl mx-auto">
          Describe your business with text or voice, and our AI will generate a high-conversion landing page in under 60 seconds.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-[2.5rem] blur opacity-25 group-hover:opacity-40 transition duration-1000"></div>
        <div className="relative bg-white rounded-[2rem] shadow-2xl p-2 flex flex-col sm:flex-row gap-2">
          <input
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="A minimalist coffee brand for digital nomads..."
            className="flex-1 px-8 py-6 rounded-2xl text-xl outline-none font-medium placeholder:text-slate-300"
          />
          <div className="flex gap-2 p-2">
            <button
              type="button"
              onClick={toggleListening}
              className={`p-4 rounded-xl transition-all relative overflow-hidden ${isListening ? 'bg-red-50 text-red-500 shadow-inner' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
            >
              {isListening && (
                <div className="absolute inset-x-0 bottom-0 h-1 flex justify-center gap-0.5 px-2 mb-1">
                  <div className="w-1 bg-red-500 rounded-full animate-[bounce_0.6s_infinite]"></div>
                  <div className="w-1 bg-red-500 rounded-full animate-[bounce_0.8s_infinite]"></div>
                  <div className="w-1 bg-red-500 rounded-full animate-[bounce_0.7s_infinite]"></div>
                </div>
              )}
              <svg className={`w-6 h-6 ${isListening ? 'animate-pulse' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </button>
            <button
              type="submit"
              disabled={isLoading || !userInput.trim()}
              className="px-10 py-4 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-xl hover:bg-black transition-all active:scale-95 disabled:opacity-50 flex items-center gap-3 group/btn"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  Synthesize
                  <svg className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-6 px-6">
        <button
          type="button"
          onClick={handleProToggle}
          className={`flex items-center gap-3 px-6 py-3 rounded-2xl transition-all border shadow-sm ${isProMode ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-slate-100 text-slate-400 hover:border-blue-200'}`}
        >
          <div className="flex flex-col items-start text-left">
            <span className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
              Enhanced Reasoning
              {!isProUnlocked && <span className="bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded text-[8px] border border-slate-200 flex items-center gap-1">🔒 PRO</span>}
            </span>
          </div>
          <div className={`w-10 h-5 rounded-full relative transition-colors ${isProMode ? 'bg-indigo-600' : 'bg-slate-200'}`}>
            <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${isProMode ? 'left-6' : 'left-1'}`}></div>
          </div>
        </button>
        <div className="flex gap-4">
          <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Quick Start:</span>
          {['Coffee Shop', 'SaaS Platform', 'Personal Portfolio'].map(tag => (
            <button 
              key={tag}
              type="button"
              onClick={() => setUserInput(`A premium ${tag.toLowerCase()} with a focus on modern aesthetic.`)}
              className="text-[10px] font-bold text-slate-500 hover:text-blue-600 transition-colors"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Builder;
