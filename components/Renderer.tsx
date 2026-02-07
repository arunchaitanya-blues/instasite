
import React, { useState, useEffect, useRef } from 'react';
import { WebsiteData } from '../types';
import { dbService } from '../services/dbService';
import { generateAIImage } from '../services/geminiService';

interface RendererProps {
  data: WebsiteData;
  isEditing?: boolean;
  onUpdate?: (data: Partial<WebsiteData>) => void;
  onLeadCapture?: () => void;
  onAiRewrite?: (text: string, instruction: string) => Promise<string>;
}

// --- Icons ---
const MagicWand = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
);
const PaintBucket = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" /></svg>
);
const TypeIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7" /></svg>
);

// --- Components ---

interface SectionWrapperProps {
  children: React.ReactNode;
  id: string;
  title: string;
  isEditing: boolean;
  onLayoutChange?: () => void;
}

const SectionWrapper: React.FC<SectionWrapperProps> = ({ 
  children, 
  id, 
  title, 
  isEditing, 
  onLayoutChange 
}) => {
  const [isHovered, setIsHovered] = useState(false);

  if (!isEditing) return <div id={id} className="relative">{children}</div>;

  return (
    <div 
      id={id}
      className="relative group/section"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Subtle Hover Indicator */}
      <div className={`absolute top-0 left-0 w-1 h-full bg-blue-500 transition-opacity duration-300 ${isHovered ? 'opacity-100' : 'opacity-0'}`}></div>
      
      {isHovered && (
        <div className="absolute top-4 right-4 z-[50] flex gap-2 animate-in fade-in slide-in-from-top-1">
           <span className="px-2 py-1 bg-slate-100 text-slate-500 text-[10px] uppercase font-bold tracking-widest rounded shadow-sm border border-slate-200 pointer-events-none">
             {title}
           </span>
           {onLayoutChange && (
              <button 
                onClick={(e) => { e.stopPropagation(); onLayoutChange(); }} 
                className="bg-white hover:bg-blue-50 text-slate-600 hover:text-blue-600 px-3 py-1 rounded shadow-sm border border-slate-200 text-xs font-bold flex items-center gap-2 transition-colors"
              >
                 <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" /></svg>
                 Change Layout
              </button>
           )}
        </div>
      )}
      {children}
    </div>
  );
};

interface EditableTextProps {
  text?: string;
  onSave: (val: string) => void;
  className?: string;
  element?: any;
  style?: React.CSSProperties;
  actionId?: string;
  isEditing: boolean;
  isThisFieldEditing: boolean;
  onStartEdit: () => void;
  onEndEdit: () => void;
  onAiRewrite?: (instruction: string) => void;
}

const EditableText: React.FC<EditableTextProps> = ({ 
  text = "", 
  onSave, 
  className = "", 
  element: Element = "span" as any, 
  style,
  isEditing,
  isThisFieldEditing,
  onStartEdit,
  onEndEdit,
  onAiRewrite
}) => {
  const textRef = useRef<HTMLElement>(null);
  const [showAiMenu, setShowAiMenu] = useState(false);
  const [localIsLoading, setLocalIsLoading] = useState(false);

  useEffect(() => {
    // Sync text prop to contentEditable when not editing or when changed externally
    if (textRef.current && (!isThisFieldEditing || localIsLoading)) {
      textRef.current.innerText = text || "";
    }
  }, [text, isThisFieldEditing, localIsLoading]);

  useEffect(() => {
    if (isThisFieldEditing && textRef.current && !localIsLoading) {
      textRef.current.focus();
    }
  }, [isThisFieldEditing]);

  const handleBlur = (e: any) => {
    // Delay blur to allow button clicks in the AI menu
    setTimeout(() => {
        if (localIsLoading) return; // Don't stop editing if loading
        const newText = e.target.innerText;
        if (newText !== text) onSave(newText);
        onEndEdit();
        setShowAiMenu(false);
    }, 200);
  };

  const triggerAiRewrite = async (opt: string) => {
      if (!onAiRewrite) return;
      setLocalIsLoading(true);
      setShowAiMenu(false);
      try {
          await onAiRewrite(opt);
          // We rely on the parent updating the 'text' prop, which triggers the useEffect above
      } finally {
          setLocalIsLoading(false);
      }
  };

  if (!isEditing) {
    return <Element className={className} style={style}>{text}</Element>;
  }

  return (
    <div className={`relative inline-block max-w-full group/edit ${isThisFieldEditing ? 'z-[60]' : ''}`}>
      <Element 
        ref={textRef}
        contentEditable={isThisFieldEditing}
        suppressContentEditableWarning
        onClick={(e: React.MouseEvent) => {
            e.stopPropagation();
            if (!isThisFieldEditing) onStartEdit();
        }}
        onBlur={handleBlur}
        className={`${className} outline-none transition-all duration-200
          ${isThisFieldEditing 
            ? 'cursor-text relative z-[60]' 
            : 'cursor-text hover:bg-blue-50/50 hover:shadow-[0_0_0_2px_rgba(59,130,246,0.3)] rounded-sm'}
          ${localIsLoading ? 'opacity-50 animate-pulse' : 'opacity-100'}
        `}
        style={style}
      />

      {/* Floating Toolbar */}
      {isThisFieldEditing && !localIsLoading && (
        <div className="absolute -top-10 left-0 h-8 bg-slate-900 text-white rounded shadow-xl flex items-center p-0.5 gap-0.5 z-[70] animate-in fade-in zoom-in-95 origin-bottom-left">
          <button 
            onMouseDown={(e) => e.preventDefault()} 
            onClick={() => setShowAiMenu(!showAiMenu)} 
            className="px-2 h-full hover:bg-slate-700 rounded-sm flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-300 transition-colors whitespace-nowrap"
          >
            <MagicWand className="w-3 h-3" /> AI Rewrite
          </button>
        </div>
      )}

      {/* AI Menu Options */}
      {showAiMenu && isThisFieldEditing && !localIsLoading && (
        <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-slate-200 shadow-xl rounded-lg overflow-hidden z-[80] animate-in fade-in slide-in-from-top-1">
            {['Make it punchier', 'Make it professional', 'Shorten it', 'Expand it', 'Fix grammar'].map(opt => (
                <button 
                    key={opt}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => { e.stopPropagation(); triggerAiRewrite(opt); }}
                    className="w-full text-left px-4 py-2 hover:bg-blue-50 text-xs font-medium text-slate-700 border-b border-slate-50 last:border-0 transition-colors"
                >
                    {opt}
                </button>
            ))}
        </div>
      )}
    </div>
  );
};

interface EditableImageProps {
  src: string;
  onSave: (newSrc: string) => void;
  isEditing: boolean;
  className?: string;
  aspectRatio?: "1:1" | "4:3" | "16:9";
}

const EditableImage: React.FC<EditableImageProps> = ({ 
  src, 
  onSave, 
  isEditing, 
  className = "",
  aspectRatio = "16:9"
}) => {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleStockSearch = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isEditing || isGenerating) return;
    const response = prompt("Image Keyword (e.g., 'Minimalist office'):", "");
    if (response) {
      setIsGenerating(true);
      try {
        const newUrl = await generateAIImage(response, aspectRatio);
        onSave(newUrl);
      } finally { setIsGenerating(false); }
    }
  };

  const handleChangeImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isEditing) return;
    const response = prompt("Enter Image URL:", "");
    if (response) onSave(response);
  };

  return (
    <div className={`relative group/img-container overflow-hidden ${className}`}>
        {isEditing && (
             <div className="absolute inset-0 bg-blue-500/0 group-hover/img-container:bg-blue-500/10 transition-colors z-20 pointer-events-none"></div>
        )}
      {isGenerating && (
        <div className="absolute inset-0 z-30 bg-slate-900/20 backdrop-blur-sm flex items-center justify-center text-white">
          <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}
      <img src={src} className="w-full h-full object-cover transition-transform duration-700 group-hover/img-container:scale-105" alt="Content" />
      
      {isEditing && (
        <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover/img-container:opacity-100 transition-opacity z-30 pointer-events-auto scale-90 group-hover/img-container:scale-100">
          <button onClick={handleStockSearch} className="bg-white/90 backdrop-blur text-slate-700 p-2 rounded-lg shadow-lg hover:text-blue-600 hover:scale-105 transition-all" title="AI Replace">
            <MagicWand className="w-4 h-4" />
          </button>
          <button onClick={handleChangeImage} className="bg-white/90 backdrop-blur text-slate-700 p-2 rounded-lg shadow-lg hover:text-blue-600 hover:scale-105 transition-all" title="Set URL">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
          </button>
        </div>
      )}
    </div>
  );
};

const DesignPanel = ({ config, onUpdate }: { config: any, onUpdate: (c: any) => void }) => {
    return (
        <div className="w-64 bg-white border-r border-slate-200 h-full flex flex-col shrink-0 z-20 shadow-lg">
            <div className="p-6 border-b border-slate-100">
                <h3 className="font-black text-xs uppercase tracking-widest text-slate-400">Design System</h3>
            </div>
            <div className="p-6 space-y-10 overflow-y-auto custom-scrollbar flex-1">
                <div>
                    <label className="text-xs font-bold text-slate-900 mb-4 flex items-center gap-2"><PaintBucket className="w-3 h-3 text-slate-400"/> Color Palette</label>
                    <div className="grid grid-cols-4 gap-3">
                        {['#6366f1', '#2563eb', '#0891b2', '#10b981', '#f59e0b', '#f43f5e', '#111827', '#64748b'].map(c => (
                            <button 
                                key={c}
                                onClick={() => onUpdate({ primaryColor: c })}
                                className={`w-8 h-8 rounded-full border shadow-sm transition-all ${config.primaryColor === c ? 'ring-2 ring-offset-2 ring-slate-900 border-transparent scale-110' : 'border-slate-100 hover:scale-110'}`}
                                style={{ backgroundColor: c }}
                            />
                        ))}
                    </div>
                </div>

                <div>
                    <label className="text-xs font-bold text-slate-900 mb-4 flex items-center gap-2"><TypeIcon className="w-3 h-3 text-slate-400"/> Typography</label>
                    <div className="space-y-2">
                        {['sans-serif', 'serif', 'mono'].map(f => (
                            <button 
                                key={f} 
                                onClick={() => onUpdate({ fontFamily: f })}
                                className={`w-full text-left px-4 py-3 rounded-xl text-sm border transition-all ${config.fontFamily === f ? 'border-blue-500 bg-blue-50 text-blue-700 font-medium ring-1 ring-blue-500' : 'border-slate-200 hover:border-slate-300 text-slate-600'}`}
                            >
                                <span style={{ fontFamily: f === 'mono' ? 'monospace' : f === 'serif' ? 'serif' : 'sans-serif' }}>
                                    {f === 'sans-serif' ? 'Inter / Modern' : f === 'serif' ? 'Editorial / Serif' : 'Code / Mono'}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                <div>
                    <label className="text-xs font-bold text-slate-900 mb-4 block">Aesthetic Style</label>
                    <div className="grid grid-cols-1 gap-2">
                        {['glass', 'bold', 'soft', 'minimal'].map(s => (
                            <button
                                key={s}
                                onClick={() => onUpdate({ aesthetic: s })}
                                className={`px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider text-left border transition-all ${config.aesthetic === s ? 'bg-slate-900 text-white border-slate-900 shadow-md' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300 hover:text-slate-700'}`}
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Main Renderer ---

const Renderer: React.FC<RendererProps> = ({ data, isEditing = false, onUpdate, onLeadCapture, onAiRewrite }) => {
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [submissionStatus, setSubmissionStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');

  const { 
    id,
    config, 
    hero, 
    features, 
    pricing,
    faq,
    about, 
    navigation,
    testimonials,
    contact,
    footer,
    groundedData
  } = data;

  const fontMap: Record<string, string> = {
    'serif': "'Georgia', serif",
    'sans-serif': "'Inter', sans-serif",
    'mono': "'Courier New', monospace",
    'cursive': "'Brush Script MT', cursive"
  };
  const activeFont = fontMap[config.fontFamily] || fontMap['sans-serif'];

  const handleAiRewrite = async (text: string, instruction: string, callback: (val: string) => void) => {
    if (!onAiRewrite) return;
    try {
        const newText = await onAiRewrite(text, instruction);
        callback(newText);
    } catch(e) {
        alert("AI Rewrite failed. Please try again.");
    }
  };

  const handleFormSubmit = async (e: React.FormEvent, emailValue: string) => {
    e.preventDefault();
    if(isEditing) return; // Don't submit in edit mode

    setSubmissionStatus('sending');

    // 1. Save to database (as before)
    if(onLeadCapture) onLeadCapture();
    
    // 2. Send actual email via API
    try {
        const res = await fetch('/api/email', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                to: contact.email, // Send TO the business owner
                subject: `New Lead for ${config.businessName}`,
                text: `You have a new subscriber: ${emailValue}`,
                html: `<p>New subscriber: <strong>${emailValue}</strong></p>`
            })
        });
        
        if (res.ok) {
            setSubmissionStatus('success');
            setTimeout(() => setSubmissionStatus('idle'), 3000);
        } else {
            console.warn("Email sending failed, but lead saved.");
            setSubmissionStatus('success'); // Still show success to user if DB save worked
        }
    } catch (err) {
        console.error("Failed to send email", err);
        setSubmissionStatus('success');
    }
  };

  const getAestheticClasses = () => {
    switch(config.aesthetic) {
      case 'glass': return 'backdrop-blur-md bg-white/70 border border-white/20 shadow-2xl';
      case 'bold': return 'shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] border-4 border-black rounded-none bg-white';
      case 'soft': return 'rounded-[3rem] shadow-xl shadow-indigo-100/50 border-none bg-white';
      default: return 'rounded-2xl shadow-lg border border-slate-100 bg-white';
    }
  };

  const renderContent = () => (
    <div 
        style={{ fontFamily: activeFont }} 
        className={`w-full bg-white text-slate-900 min-h-full transition-colors duration-500`}
        onClick={() => setEditingFieldId(null)} 
    >
      <nav className="sticky top-0 z-[40] p-4 pointer-events-none">
        <div className={`max-w-7xl mx-auto px-6 py-3 flex justify-between items-center pointer-events-auto transition-all ${isEditing ? 'hover:shadow-2xl' : ''} ${getAestheticClasses()}`}>
          <div className="text-xl font-black tracking-tighter" style={{ color: config.primaryColor }}>
            <EditableText 
              isEditing={isEditing} 
              text={config.logoText || config.businessName} 
              isThisFieldEditing={editingFieldId === 'logo'}
              onStartEdit={() => setEditingFieldId('logo')}
              onEndEdit={() => setEditingFieldId(null)}
              onSave={(v) => onUpdate?.({ config: { ...config, logoText: v } })} 
            />
          </div>
          <div className="hidden md:flex gap-6 items-center font-bold text-sm uppercase tracking-widest text-slate-400">
            {navigation.map((item, idx) => (
              <EditableText 
                key={idx}
                isEditing={isEditing} 
                text={item.label} 
                isThisFieldEditing={editingFieldId === `nav-${idx}`}
                onStartEdit={() => setEditingFieldId(`nav-${idx}`)}
                onEndEdit={() => setEditingFieldId(null)}
                onSave={(v) => {
                  const nextNav = [...navigation];
                  nextNav[idx] = { ...nextNav[idx], label: v };
                  onUpdate?.({ navigation: nextNav });
                }} 
              />
            ))}
          </div>
        </div>
      </nav>

      <SectionWrapper 
        id="hero" 
        title="Hero Section" 
        isEditing={isEditing} 
        onLayoutChange={() => {
            const layouts = ['centered', 'split', 'minimal', 'glass-hero'];
            const current = layouts.indexOf(config.layoutVariant);
            const next = layouts[(current + 1) % layouts.length];
            onUpdate?.({ config: { ...config, layoutVariant: next as any } });
        }}
      >
        <section className="py-20 lg:py-32 px-6 max-w-7xl mx-auto flex flex-col items-center text-center relative transition-all duration-500">
           {config.layoutVariant === 'glass-hero' && (
               <div className="absolute inset-0 z-0 opacity-20">
                   <img src={hero.imageUrl} className="w-full h-full object-cover" />
               </div>
           )}
           <div className={`relative z-10 flex flex-col items-center w-full transition-all duration-500 ${config.layoutVariant === 'split' ? 'lg:flex-row lg:text-left gap-20' : ''}`}>
             <div className="flex-1">
                <EditableText 
                    element="h1"
                    text={hero.title} 
                    className="text-5xl lg:text-8xl font-black tracking-tighter mb-8 leading-[0.9]"
                    isEditing={isEditing} 
                    isThisFieldEditing={editingFieldId === 'hero-title'}
                    onStartEdit={() => setEditingFieldId('hero-title')}
                    onEndEdit={() => setEditingFieldId(null)}
                    onSave={(v) => onUpdate?.({ hero: { ...hero, title: v } })}
                    onAiRewrite={(instruction) => handleAiRewrite(hero.title, instruction, (v) => onUpdate?.({ hero: { ...hero, title: v } }))} 
                />
                <EditableText 
                    element="p"
                    text={hero.subtitle} 
                    className="text-xl text-slate-500 font-medium mb-10 max-w-2xl"
                    isEditing={isEditing} 
                    isThisFieldEditing={editingFieldId === 'hero-sub'}
                    onStartEdit={() => setEditingFieldId('hero-sub')}
                    onEndEdit={() => setEditingFieldId(null)}
                    onSave={(v) => onUpdate?.({ hero: { ...hero, subtitle: v } })}
                    onAiRewrite={(instruction) => handleAiRewrite(hero.subtitle, instruction, (v) => onUpdate?.({ hero: { ...hero, subtitle: v } }))} 
                />
                <div className="inline-block">
                    <button className="px-10 py-5 rounded-full text-white font-black text-lg shadow-xl" style={{ backgroundColor: config.primaryColor }}>
                        <EditableText 
                            text={hero.ctaText} 
                            isEditing={isEditing} 
                            isThisFieldEditing={editingFieldId === 'hero-cta'}
                            onStartEdit={() => setEditingFieldId('hero-cta')}
                            onEndEdit={() => setEditingFieldId(null)}
                            onSave={(v) => onUpdate?.({ hero: { ...hero, ctaText: v } })} 
                        />
                    </button>
                </div>
             </div>
             {(config.layoutVariant === 'split' || config.layoutVariant === 'centered') && (
                 <div className={`flex-1 w-full ${config.layoutVariant === 'centered' ? 'mt-12 max-w-4xl' : ''}`}>
                    <EditableImage 
                        src={hero.imageUrl} 
                        isEditing={isEditing} 
                        onSave={(v) => onUpdate?.({ hero: { ...hero, imageUrl: v } })} 
                        className={`aspect-video w-full object-cover ${getAestheticClasses()}`}
                    />
                 </div>
             )}
           </div>
        </section>
      </SectionWrapper>

      <SectionWrapper id="features" title="Features Grid" isEditing={isEditing}>
        <section className="py-20 bg-slate-50 px-6">
          <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-8">
            {features.map((f, i) => (
              <div key={i} className={`p-10 transition-all ${getAestheticClasses()} group hover:-translate-y-1`}>
                <div className="text-5xl mb-6">{f.icon}</div>
                <h3 className="text-2xl font-black mb-4">
                    <EditableText 
                        text={f.title} 
                        isEditing={isEditing}
                        isThisFieldEditing={editingFieldId === `ft-${i}`}
                        onStartEdit={() => setEditingFieldId(`ft-${i}`)}
                        onEndEdit={() => setEditingFieldId(null)}
                        onSave={(v) => {
                            const nf = [...features]; nf[i].title = v;
                            onUpdate?.({ features: nf });
                        }} 
                        onAiRewrite={(inst) => handleAiRewrite(f.title, inst, (v) => {
                            const nf = [...features]; nf[i].title = v;
                            onUpdate?.({ features: nf });
                        })}
                    />
                </h3>
                <p className="text-slate-500 font-medium leading-relaxed">
                    <EditableText 
                        text={f.description} 
                        isEditing={isEditing}
                        isThisFieldEditing={editingFieldId === `fd-${i}`}
                        onStartEdit={() => setEditingFieldId(`fd-${i}`)}
                        onEndEdit={() => setEditingFieldId(null)}
                        onSave={(v) => {
                            const nf = [...features]; nf[i].description = v;
                            onUpdate?.({ features: nf });
                        }} 
                        onAiRewrite={(inst) => handleAiRewrite(f.description, inst, (v) => {
                            const nf = [...features]; nf[i].description = v;
                            onUpdate?.({ features: nf });
                        })}
                    />
                </p>
              </div>
            ))}
          </div>
        </section>
      </SectionWrapper>

      {/* Pricing Section */}
      {pricing && pricing.length > 0 && (
        <SectionWrapper id="pricing" title="Pricing" isEditing={isEditing}>
          <section className="py-24 px-6 bg-white">
             <div className="max-w-7xl mx-auto text-center mb-16">
                <h2 className="text-4xl lg:text-5xl font-black tracking-tight mb-4">Pricing Plans</h2>
                <p className="text-slate-500">Choose the perfect plan for your needs.</p>
             </div>
             <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-8 items-start">
               {pricing.map((tier, i) => (
                 <div key={i} className={`p-8 relative ${getAestheticClasses()} ${tier.isPopular ? 'border-2 border-indigo-600 transform md:-translate-y-4 z-10' : ''}`}>
                    {tier.isPopular && (
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-indigo-600 text-white px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                        Most Popular
                      </div>
                    )}
                    <h3 className="text-xl font-black mb-2">
                        <EditableText 
                            text={tier.name}
                            isEditing={isEditing}
                            isThisFieldEditing={editingFieldId === `pr-n-${i}`}
                            onStartEdit={() => setEditingFieldId(`pr-n-${i}`)}
                            onEndEdit={() => setEditingFieldId(null)}
                            onSave={(v) => { const np = [...pricing]; np[i].name = v; onUpdate?.({ pricing: np }); }}
                        />
                    </h3>
                    <div className="flex items-baseline gap-1 mb-6">
                        <span className="text-4xl font-black tracking-tight">
                            <EditableText 
                                text={tier.price}
                                isEditing={isEditing}
                                isThisFieldEditing={editingFieldId === `pr-p-${i}`}
                                onStartEdit={() => setEditingFieldId(`pr-p-${i}`)}
                                onEndEdit={() => setEditingFieldId(null)}
                                onSave={(v) => { const np = [...pricing]; np[i].price = v; onUpdate?.({ pricing: np }); }}
                            />
                        </span>
                        <span className="text-slate-400 font-bold text-sm">/mo</span>
                    </div>
                    <p className="text-slate-500 mb-8 text-sm font-medium h-10">
                        <EditableText 
                            text={tier.description}
                            isEditing={isEditing}
                            isThisFieldEditing={editingFieldId === `pr-d-${i}`}
                            onStartEdit={() => setEditingFieldId(`pr-d-${i}`)}
                            onEndEdit={() => setEditingFieldId(null)}
                            onSave={(v) => { const np = [...pricing]; np[i].description = v; onUpdate?.({ pricing: np }); }}
                        />
                    </p>
                    <ul className="space-y-4 mb-8 text-left">
                        {tier.features.map((feat, fi) => (
                           <li key={fi} className="flex items-start gap-3 text-sm font-bold text-slate-700">
                               <span className="text-emerald-500">✓</span>
                               <EditableText 
                                    text={feat}
                                    isEditing={isEditing}
                                    isThisFieldEditing={editingFieldId === `pr-f-${i}-${fi}`}
                                    onStartEdit={() => setEditingFieldId(`pr-f-${i}-${fi}`)}
                                    onEndEdit={() => setEditingFieldId(null)}
                                    onSave={(v) => { const np = [...pricing]; np[i].features[fi] = v; onUpdate?.({ pricing: np }); }}
                                />
                           </li>
                        ))}
                    </ul>
                    <button className={`w-full py-4 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${tier.isPopular ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-slate-100 text-slate-900 hover:bg-slate-200'}`}>
                        <EditableText 
                            text={tier.cta}
                            isEditing={isEditing}
                            isThisFieldEditing={editingFieldId === `pr-c-${i}`}
                            onStartEdit={() => setEditingFieldId(`pr-c-${i}`)}
                            onEndEdit={() => setEditingFieldId(null)}
                            onSave={(v) => { const np = [...pricing]; np[i].cta = v; onUpdate?.({ pricing: np }); }}
                        />
                    </button>
                 </div>
               ))}
             </div>
          </section>
        </SectionWrapper>
      )}

      {/* FAQ Section */}
      {faq && faq.length > 0 && (
        <SectionWrapper id="faq" title="FAQ" isEditing={isEditing}>
           <section className="py-24 px-6 bg-slate-50">
             <div className="max-w-3xl mx-auto">
                <h2 className="text-4xl font-black text-center mb-16">Frequently Asked Questions</h2>
                <div className="space-y-6">
                    {faq.map((item, i) => (
                        <div key={i} className={`p-8 ${getAestheticClasses()} bg-white transition-all hover:shadow-xl`}>
                            <h3 className="text-lg font-black mb-3">
                                <EditableText 
                                    text={item.question}
                                    isEditing={isEditing}
                                    isThisFieldEditing={editingFieldId === `fq-q-${i}`}
                                    onStartEdit={() => setEditingFieldId(`fq-q-${i}`)}
                                    onEndEdit={() => setEditingFieldId(null)}
                                    onSave={(v) => { const nf = [...faq]; nf[i].question = v; onUpdate?.({ faq: nf }); }}
                                    onAiRewrite={(inst) => handleAiRewrite(item.question, inst, (v) => { const nf = [...faq]; nf[i].question = v; onUpdate?.({ faq: nf }); })}
                                />
                            </h3>
                            <p className="text-slate-500 leading-relaxed font-medium">
                                <EditableText 
                                    text={item.answer}
                                    isEditing={isEditing}
                                    isThisFieldEditing={editingFieldId === `fq-a-${i}`}
                                    onStartEdit={() => setEditingFieldId(`fq-a-${i}`)}
                                    onEndEdit={() => setEditingFieldId(null)}
                                    onSave={(v) => { const nf = [...faq]; nf[i].answer = v; onUpdate?.({ faq: nf }); }}
                                    onAiRewrite={(inst) => handleAiRewrite(item.answer, inst, (v) => { const nf = [...faq]; nf[i].answer = v; onUpdate?.({ faq: nf }); })}
                                />
                            </p>
                        </div>
                    ))}
                </div>
             </div>
           </section>
        </SectionWrapper>
      )}

      <SectionWrapper id="about" title="About Section" isEditing={isEditing}>
        <section className="py-32 px-6 max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-20">
            <div className="w-full md:w-1/2">
                <EditableImage 
                    src={about.imageUrl} 
                    isEditing={isEditing} 
                    aspectRatio="1:1"
                    onSave={(v) => onUpdate?.({ about: { ...about, imageUrl: v } })} 
                    className={`aspect-square w-full object-cover ${getAestheticClasses()}`}
                />
            </div>
            <div className="w-full md:w-1/2">
                <h2 className="text-5xl font-black tracking-tight mb-8">
                    <EditableText 
                        text={about.title} 
                        isEditing={isEditing}
                        isThisFieldEditing={editingFieldId === 'ab-ti'}
                        onStartEdit={() => setEditingFieldId('ab-ti')}
                        onEndEdit={() => setEditingFieldId(null)}
                        onSave={(v) => onUpdate?.({ about: { ...about, title: v } })} 
                    />
                </h2>
                <p className="text-lg text-slate-600 leading-relaxed font-medium">
                    <EditableText 
                        text={about.content} 
                        isEditing={isEditing}
                        isThisFieldEditing={editingFieldId === 'ab-co'}
                        onStartEdit={() => setEditingFieldId('ab-co')}
                        onEndEdit={() => setEditingFieldId(null)}
                        onSave={(v) => onUpdate?.({ about: { ...about, content: v } })} 
                        onAiRewrite={(inst) => handleAiRewrite(about.content, inst, (v) => onUpdate?.({ about: { ...about, content: v } }))} 
                    />
                </p>
            </div>
        </section>
      </SectionWrapper>

      {/* Testimonials Section */}
      {testimonials && testimonials.length > 0 && (
      <SectionWrapper id="testimonials" title="Testimonials" isEditing={isEditing}>
          <section className="py-24 px-6 bg-slate-900 text-white">
              <div className="max-w-7xl mx-auto">
                  <h2 className="text-4xl font-black text-center mb-16">What People Say</h2>
                  <div className="grid md:grid-cols-2 gap-12">
                      {testimonials.map((t, i) => (
                          <div key={i} className="p-10 border border-white/10 rounded-[2.5rem] bg-white/5 backdrop-blur-sm">
                              <div className="text-2xl font-medium italic mb-10 leading-relaxed text-slate-300">
                                   "
                                  <EditableText 
                                      text={t.quote}
                                      isEditing={isEditing}
                                      isThisFieldEditing={editingFieldId === `t-q-${i}`}
                                      onStartEdit={() => setEditingFieldId(`t-q-${i}`)}
                                      onEndEdit={() => setEditingFieldId(null)}
                                      onSave={(v) => { const nt = [...testimonials]; nt[i].quote = v; onUpdate?.({ testimonials: nt }); }}
                                      onAiRewrite={(inst) => handleAiRewrite(t.quote, inst, (v) => { const nt = [...testimonials]; nt[i].quote = v; onUpdate?.({ testimonials: nt }); })}
                                  />
                                  "
                              </div>
                              <div className="flex items-center gap-4">
                                  <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-700 border-2 border-white/20">
                                      <img src={t.avatar} className="w-full h-full object-cover" alt={t.name} />
                                  </div>
                                  <div>
                                      <div className="font-black text-white">
                                          <EditableText 
                                              text={t.name}
                                              isEditing={isEditing}
                                              isThisFieldEditing={editingFieldId === `t-n-${i}`}
                                              onStartEdit={() => setEditingFieldId(`t-n-${i}`)}
                                              onEndEdit={() => setEditingFieldId(null)}
                                              onSave={(v) => { const nt = [...testimonials]; nt[i].name = v; onUpdate?.({ testimonials: nt }); }}
                                          />
                                      </div>
                                      <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                                          <EditableText 
                                              text={t.role}
                                              isEditing={isEditing}
                                              isThisFieldEditing={editingFieldId === `t-r-${i}`}
                                              onStartEdit={() => setEditingFieldId(`t-r-${i}`)}
                                              onEndEdit={() => setEditingFieldId(null)}
                                              onSave={(v) => { const nt = [...testimonials]; nt[i].role = v; onUpdate?.({ testimonials: nt }); }}
                                          />
                                      </div>
                                  </div>
                              </div>
                          </div>
                      ))}
                  </div>
              </div>
          </section>
      </SectionWrapper>
      )}

      {/* Contact Section */}
      <SectionWrapper id="contact" title="Contact" isEditing={isEditing}>
          <section className="py-32 bg-white px-6">
              <div className="max-w-7xl mx-auto">
                  <div className="grid md:grid-cols-2 gap-32 mb-20">
                      <div>
                          <h4 className="text-6xl md:text-8xl font-black tracking-tighter mb-12">Get in touch.</h4>
                          <div className="space-y-10 text-xl font-medium">
                              <div className="flex items-start gap-6">
                                  <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-2xl">📍</div>
                                  <div>
                                      <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">Office</p>
                                      <EditableText 
                                          text={contact.address}
                                          isEditing={isEditing}
                                          isThisFieldEditing={editingFieldId === 'c-addr'}
                                          onStartEdit={() => setEditingFieldId('c-addr')}
                                          onEndEdit={() => setEditingFieldId(null)}
                                          onSave={(v) => onUpdate?.({ contact: { ...contact, address: v } })}
                                      />
                                  </div>
                              </div>
                              <div className="flex items-start gap-6">
                                  <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-2xl">📧</div>
                                  <div>
                                      <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">Email</p>
                                      <EditableText 
                                          text={contact.email}
                                          isEditing={isEditing}
                                          isThisFieldEditing={editingFieldId === 'c-email'}
                                          onStartEdit={() => setEditingFieldId('c-email')}
                                          onEndEdit={() => setEditingFieldId(null)}
                                          onSave={(v) => onUpdate?.({ contact: { ...contact, email: v } })}
                                      />
                                  </div>
                              </div>
                              <div className="flex items-start gap-6">
                                  <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-2xl">📞</div>
                                  <div>
                                      <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">Phone</p>
                                      <EditableText 
                                          text={contact.phone}
                                          isEditing={isEditing}
                                          isThisFieldEditing={editingFieldId === 'c-phone'}
                                          onStartEdit={() => setEditingFieldId('c-phone')}
                                          onEndEdit={() => setEditingFieldId(null)}
                                          onSave={(v) => onUpdate?.({ contact: { ...contact, phone: v } })}
                                      />
                                  </div>
                              </div>
                          </div>
                      </div>
                      <div className="flex flex-col justify-center">
                          <div className={`p-10 ${getAestheticClasses()}`}>
                              <p className="text-slate-900 font-black text-3xl mb-8 tracking-tight">Stay updated.</p>
                              <form onSubmit={(e) => { 
                                  const emailInput = e.currentTarget.querySelector('input') as HTMLInputElement;
                                  handleFormSubmit(e, emailInput.value); 
                              }} className="space-y-4">
                                  <input required type="email" className="w-full bg-white border-slate-200 border-2 rounded-2xl p-5 focus:ring-4 ring-indigo-500/10 outline-none font-bold" placeholder="Your email address..." />
                                  <button disabled={submissionStatus === 'sending'} type="submit" className="w-full py-5 text-white rounded-2xl font-black text-xl shadow-xl transition-all active:scale-95 disabled:opacity-50" style={{ backgroundColor: config.primaryColor }}>
                                      {submissionStatus === 'sending' ? 'Sending...' : submissionStatus === 'success' ? 'Subscribed!' : 'Subscribe'}
                                  </button>
                              </form>
                          </div>
                      </div>
                  </div>
                  
                  <div className="pt-20 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-10">
                      <div className="text-2xl font-black tracking-tighter" style={{ color: config.primaryColor }}>
                          {config.logoText || config.businessName}
                      </div>
                      <div className="text-slate-400 font-bold text-sm">
                          © {new Date().getFullYear()} {config.businessName}.
                      </div>
                  </div>
              </div>
          </section>
      </SectionWrapper>
      
      {/* Footer (Simple fallback if no contact section or additional footer needed) */}
      <SectionWrapper id="footer" title="Footer" isEditing={isEditing}>
        {/* Render only if tagline present, as main footer is in Contact section */}
        {footer.tagline && (
            <footer className="py-10 border-t border-slate-100 bg-white text-center">
                <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">
                    <EditableText 
                        text={footer.tagline} 
                        isEditing={isEditing}
                        isThisFieldEditing={editingFieldId === 'foot'}
                        onStartEdit={() => setEditingFieldId('foot')}
                        onEndEdit={() => setEditingFieldId(null)}
                        onSave={(v) => onUpdate?.({ footer: { ...footer, tagline: v } })} 
                    />
                </p>
            </footer>
        )}
      </SectionWrapper>
    </div>
  );

  if (isEditing) {
    return (
        <div className="flex h-full w-full bg-slate-50 overflow-hidden">
            <DesignPanel config={config} onUpdate={(c) => onUpdate?.({ config: { ...config, ...c } })} />
            <div className="flex-1 h-full overflow-y-auto custom-scrollbar relative bg-slate-100/50">
                <div className="min-h-full p-8 lg:p-12 flex justify-center">
                    <div className="w-full max-w-[1400px] bg-white shadow-2xl rounded-2xl overflow-hidden ring-1 ring-slate-900/5 origin-top scale-[0.98]">
                        {renderContent()}
                    </div>
                </div>
            </div>
        </div>
    );
  }

  return renderContent();
};

export default Renderer;
