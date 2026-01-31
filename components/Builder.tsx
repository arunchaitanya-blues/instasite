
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
    // Initializing browser Speech Recognition if available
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim()) return;
    // Selecting model based on user selection or complexity
    onBuild(userInput, isProMode ? 'gemini-3-pro-preview' : 'gemini-3-flash-preview');
  };

  return (
    <div className="max-w-4xl mx-auto py-20 px-6 animate-in fade-in slide-in-from-top-4 duration-1000">
      <div className="text-center mb-16">
        <h1 className="text-6xl md:text-8xl font-black tracking-tighter mb-6 bg-gradient-to-br from-slate-900 to-slate-500 bg-clip-text text-transparent">
          Instant Site Synthesis.
        </h1>
        <p className="text-xl text-slate-500 font-medium max-w-2xl mx-auto">
          Describe your business, and our AI will generate a premium, high-conversion landing page in seconds.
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
              className={`p-4 rounded-xl transition-all ${isListening ? 'bg-red-50 text-red-500 animate-pulse' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </button>
            <button
              type="submit"
              disabled={isLoading || !userInput.trim()}
              className="px-10 py-4 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-xl hover:bg-black transition-all active:scale-95 disabled:opacity-50 flex items-center gap-3"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  Synthesize
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-6 px-6">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setIsProMode(!isProMode)}
            className={`flex items-center gap-3 px-4 py-2 rounded-xl transition-all border ${isProMode ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-slate-100 text-slate-400'}`}
          >
            <span className="text-[10px] font-black uppercase tracking-widest">Pro Mode</span>
            <div className={`w-10 h-5 rounded-full relative transition-colors ${isProMode ? 'bg-indigo-600' : 'bg-slate-200'}`}>
              <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${isProMode ? 'left-6' : 'left-1'}`}></div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

// Fixing the missing default export
export default Builder;
