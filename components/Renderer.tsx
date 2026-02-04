
import React, { useState, useEffect, useRef } from 'react';
import { WebsiteData } from '../types';
import { dbService } from '../services/dbService';
import { generateAIImage } from '../services/geminiService';

interface RendererProps {
  data: WebsiteData;
  isEditing?: boolean;
  onUpdate?: (data: Partial<WebsiteData>) => void;
  onLeadCapture?: () => void;
}

const scrollToSection = (id: string) => {
  if (!id) return;
  const targetId = id.replace('#', '').trim().toLowerCase();
  const element = document.getElementById(targetId);
  if (element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

const EditableText = ({ 
  text = "", 
  onSave, 
  className = "", 
  element: Element = "span" as any, 
  style,
  actionId,
  isEditing,
  isThisFieldEditing,
  onStartEdit,
  onEndEdit
}: { 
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
}) => {
  const textRef = useRef<HTMLElement>(null);
  const clickStartPos = useRef<{x: number, y: number} | null>(null);

  useEffect(() => {
    if (isThisFieldEditing && textRef.current) {
      textRef.current.focus();
      const range = document.createRange();
      range.selectNodeContents(textRef.current);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  }, [isThisFieldEditing]);

  const handleMouseDown = (e: React.MouseEvent) => {
    clickStartPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (!clickStartPos.current) return;
    const dist = Math.sqrt(
      Math.pow(e.clientX - clickStartPos.current.x, 2) + 
      Math.pow(e.clientY - clickStartPos.current.y, 2)
    );
    clickStartPos.current = null;
    if (dist > 5) return;
    if (isThisFieldEditing) return;
    if (actionId) {
      e.preventDefault();
      e.stopPropagation();
      scrollToSection(actionId);
    } else if (isEditing) {
      onStartEdit();
    }
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onStartEdit();
  };

  if (!isEditing) {
    return (
      <Element 
        className={`${className} ${actionId ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`} 
        style={style}
        onClick={() => actionId && scrollToSection(actionId)}
      >
        {text}
      </Element>
    );
  }

  const getCursorClass = () => {
    if (isThisFieldEditing) return 'cursor-text';
    if (actionId) return 'cursor-pointer';
    return 'cursor-edit';
  };

  return (
    <div className={`relative group/edit-container inline-block align-middle max-w-full`}>
      <Element 
        ref={textRef}
        contentEditable={isThisFieldEditing}
        suppressContentEditableWarning
        onBlur={(e: any) => {
          onEndEdit();
          const newText = e.target.innerText;
          if (newText !== text) onSave(newText);
        }}
        onKeyDown={(e: React.KeyboardEvent) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            (e.currentTarget as HTMLElement).blur();
          }
        }}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        className={`${className} outline-none transition-all relative z-10 
          ${isThisFieldEditing 
            ? 'ring-2 ring-indigo-600 ring-offset-2 bg-white text-slate-900 rounded-sm shadow-xl' 
            : 'hover:bg-indigo-50/30'}
          ${getCursorClass()}
          select-none
        `}
        style={{ 
          ...style,
          display: 'inline-block',
          minWidth: '1ch',
          touchAction: 'pan-y'
        }}
      >
        {text}
      </Element>

      {isEditing && !isThisFieldEditing && (
        <button
          onClick={handleEditClick}
          type="button"
          title="Edit Text"
          className="absolute -top-3 -right-3 bg-indigo-600 text-white w-7 h-7 rounded-full opacity-0 group-hover/edit-container:opacity-100 transition-all hover:scale-110 z-20 shadow-lg border-2 border-white flex items-center justify-center cursor-pointer pointer-events-auto"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        </button>
      )}
    </div>
  );
};

const EditableImage = ({ 
  src, 
  onSave, 
  isEditing, 
  className = "",
  aspectRatio = "16:9"
}: { 
  src: string; 
  onSave: (newSrc: string) => void; 
  isEditing: boolean;
  className?: string;
  aspectRatio?: "1:1" | "4:3" | "16:9";
}) => {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleStockSearch = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isEditing || isGenerating) return;
    
    const response = prompt("What kind of image are you looking for? (e.g., 'Modern architecture', 'Coffee shop', 'Minimalist office'):", "");
    if (response) {
      setIsGenerating(true);
      try {
        const newUrl = await generateAIImage(response, aspectRatio);
        onSave(newUrl);
      } catch (err) {
        alert("Failed to fetch image. Please try again.");
      } finally {
        setIsGenerating(false);
      }
    }
  };

  const handleChangeImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isEditing) return;
    const response = prompt("Enter a direct image URL:", "");
    if (response && response.startsWith('http')) {
      onSave(response);
    } else if (response) {
      onSave(`https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=1200&kw=${encodeURIComponent(response)}`);
    }
  };

  return (
    <div className={`relative group/img-container overflow-hidden ${className}`} style={{ touchAction: 'pan-y' }}>
      {isGenerating && (
        <div className="absolute inset-0 z-20 bg-slate-900/60 backdrop-blur-md flex flex-col items-center justify-center text-white text-center p-4">
          <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin mb-3"></div>
          <span className="text-[10px] font-black uppercase tracking-widest">Searching Premium Assets...</span>
        </div>
      )}
      <img 
        src={src || 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=1200'} 
        className="w-full h-full object-cover transition-transform duration-1000 group-hover/img-container:scale-105 select-none pointer-events-none" 
        alt="Visual Content" 
      />
      {isEditing && (
        <div className="absolute inset-0 bg-indigo-600/20 opacity-0 group-hover/img-container:opacity-100 flex flex-col items-center justify-center gap-3 transition-opacity backdrop-blur-sm z-10">
          <button 
            onClick={handleStockSearch}
            disabled={isGenerating}
            className="bg-white px-5 py-2.5 rounded-full font-black text-[10px] uppercase tracking-widest text-indigo-600 shadow-xl hover:scale-105 transition-transform flex items-center gap-2"
          >
            🔍 Search Premium Stock
          </button>
          <button 
            onClick={handleChangeImage}
            className="bg-slate-900 px-5 py-2.5 rounded-full font-black text-[10px] uppercase tracking-widest text-white shadow-xl hover:scale-105 transition-transform flex items-center gap-2"
          >
            Manual URL
          </button>
        </div>
      )}
    </div>
  );
};

const Renderer: React.FC<RendererProps> = ({ data, isEditing = false, onUpdate, onLeadCapture }) => {
  const [emailInput, setEmailInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);

  // Destructure with Safe Defaults for NULL values (|| handles null & undefined)
  const id = data?.id || 'preview';
  const config = data?.config || {
      primaryColor: '#6366f1',
      secondaryColor: '#f8fafc',
      fontFamily: 'sans-serif',
      businessName: 'Innovate',
      logoText: 'IN',
      seoDescription: 'Premium Experience',
      layoutVariant: 'centered',
      aesthetic: 'glass'
  };
  const hero = data?.hero || { title: 'Elevate Your Digital Presence', subtitle: 'Crafting future-ready solutions for bold brands.', ctaText: 'Get Started', imageUrl: '' };
  const features = data?.features || [];
  const about = data?.about || { title: 'Our Narrative', content: 'We redefine excellence through innovation and design.', imageUrl: '' };
  const navigation = data?.navigation || [];
  const testimonials = data?.testimonials || [];
  const contact = data?.contact || { address: 'Silicon Valley, CA', email: 'hello@brand.ai', phone: '+1 555 000' };
  const footer = data?.footer || { tagline: 'Innovate the future today.' };
  const groundedData = data?.groundedData || { location: '', phone: '', whatsapp: '', hours: '' };

  const primaryColor = config.primaryColor || '#6366f1';

  const fontMap: Record<string, string> = {
    'serif': "'Georgia', serif",
    'sans-serif': "'Inter', sans-serif",
    'mono': "'Courier New', monospace",
    'cursive': "'Brush Script MT', cursive"
  };
  const activeFont = fontMap[config.fontFamily] || fontMap['sans-serif'];

  useEffect(() => {
    const sections = document.querySelectorAll('.reveal-section');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add('visible');
      });
    }, { threshold: 0.1 });
    sections.forEach((s) => observer.observe(s));
    return () => sections.forEach((s) => observer.unobserve(s));
  }, [data]);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing || !emailInput.includes('@')) return;
    setIsSubmitting(true);
    await new Promise(r => setTimeout(r, 800));
    await dbService.saveLead(emailInput, 'newsletter', id);
    setIsSubmitting(false);
    setIsSuccess(true);
    setEmailInput('');
    onLeadCapture?.();
    setTimeout(() => setIsSuccess(false), 3000);
  };

  const getAestheticClasses = () => {
    switch(config.aesthetic) {
      case 'glass': return 'backdrop-blur-md bg-white/70 border border-white/20 shadow-2xl';
      case 'bold': return 'shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] border-4 border-black rounded-none bg-white';
      case 'soft': return 'rounded-[3rem] shadow-xl shadow-indigo-100/50 border-none bg-white';
      default: return 'rounded-2xl shadow-lg border border-slate-100 bg-white';
    }
  };

  const renderHero = () => {
    const { layoutVariant } = config;

    if (layoutVariant === 'glass-hero') {
      return (
        <section id="home" className="reveal-section relative min-h-[70vh] lg:min-h-[90vh] flex items-center justify-center overflow-hidden p-4 lg:p-6 scroll-mt-24">
          <div className="absolute inset-0 z-0">
            <EditableImage 
              isEditing={isEditing} 
              src={hero.imageUrl} 
              aspectRatio="16:9"
              onSave={(v) => onUpdate?.({ hero: { ...hero, imageUrl: v } })} 
              className="w-full h-full object-cover opacity-80" 
            />
          </div>
          <div className={`relative z-10 max-w-4xl p-8 md:p-16 lg:p-24 ${getAestheticClasses()} bg-white/80 backdrop-blur-2xl text-center flex flex-col items-center`}>
            <EditableText 
              element="h1" 
              text={hero.title} 
              className="text-4xl md:text-6xl lg:text-8xl font-black leading-tight lg:leading-[0.9] tracking-tighter mb-6 lg:mb-8" 
              isEditing={isEditing} 
              isThisFieldEditing={editingFieldId === 'hero-title'}
              onStartEdit={() => setEditingFieldId('hero-title')}
              onEndEdit={() => setEditingFieldId(null)}
              onSave={(v) => onUpdate?.({ hero: { ...hero, title: v } })} 
            />
            <EditableText 
              element="p" 
              text={hero.subtitle} 
              className="text-lg md:text-xl lg:text-2xl text-slate-700 font-medium mb-10 lg:mb-12 leading-relaxed" 
              isEditing={isEditing} 
              isThisFieldEditing={editingFieldId === 'hero-subtitle'}
              onStartEdit={() => setEditingFieldId('hero-subtitle')}
              onEndEdit={() => setEditingFieldId(null)}
              onSave={(v) => onUpdate?.({ hero: { ...hero, subtitle: v } })} 
            />
            <button className="px-8 lg:px-12 py-4 lg:py-6 rounded-full text-white font-black text-lg lg:text-xl shadow-2xl transition-transform hover:-translate-y-1" style={{ backgroundColor: primaryColor }}>
              {hero.ctaText}
            </button>
          </div>
        </section>
      );
    }

    if (layoutVariant === 'minimal') {
      return (
        <section id="home" className="reveal-section py-16 lg:py-40 px-6 max-w-4xl mx-auto text-center scroll-mt-24">
          <div className="mb-8 lg:mb-12 flex justify-center">
            <EditableImage 
              isEditing={isEditing} 
              src={hero.imageUrl} 
              aspectRatio="1:1"
              onSave={(v) => onUpdate?.({ hero: { ...hero, imageUrl: v } })} 
              className="w-32 h-32 lg:w-48 lg:h-48 rounded-full shadow-2xl" 
            />
          </div>
          <EditableText 
            element="h1" 
            text={hero.title} 
            className="text-4xl lg:text-7xl font-black leading-tight tracking-tighter mb-8" 
            isEditing={isEditing} 
            isThisFieldEditing={editingFieldId === 'hero-title'}
            onStartEdit={() => setEditingFieldId('hero-title')}
            onEndEdit={() => setEditingFieldId(null)}
            onSave={(v) => onUpdate?.({ hero: { ...hero, title: v } })} 
          />
          <EditableText 
            element="p" 
            text={hero.subtitle} 
            className="text-lg lg:text-xl text-slate-500 font-medium mb-10 lg:mb-12 leading-relaxed max-w-2xl mx-auto" 
            isEditing={isEditing} 
            isThisFieldEditing={editingFieldId === 'hero-subtitle'}
            onStartEdit={() => setEditingFieldId('hero-subtitle')}
            onEndEdit={() => setEditingFieldId(null)}
            onSave={(v) => onUpdate?.({ hero: { ...hero, subtitle: v } })} 
          />
          <button className="px-10 lg:px-12 py-4 lg:py-5 rounded-full text-white font-black text-base lg:text-lg shadow-xl" style={{ backgroundColor: primaryColor }}>
            {hero.ctaText}
          </button>
        </section>
      );
    }

    const gridClass = layoutVariant === 'centered' ? 'grid-cols-1 text-center items-center' : 'lg:grid-cols-2 text-left';
    const reverseClass = layoutVariant === 'reverse-split' ? 'lg:flex-row-reverse' : 'lg:flex-row';

    return (
      <section id="home" className="reveal-section py-12 lg:py-32 px-6 max-w-7xl mx-auto scroll-mt-24">
        <div className={`flex flex-col gap-12 lg:gap-20 ${reverseClass} ${layoutVariant === 'centered' ? 'items-center text-center' : ''}`}>
          <div className={layoutVariant === 'centered' ? 'max-w-4xl' : 'lg:w-1/2'}>
            <EditableText 
              element="h1" 
              text={hero.title} 
              className="text-4xl md:text-6xl lg:text-9xl font-black leading-tight lg:leading-[0.9] tracking-tighter mb-8 lg:mb-10" 
              isEditing={isEditing} 
              isThisFieldEditing={editingFieldId === 'hero-title'}
              onStartEdit={() => setEditingFieldId('hero-title')}
              onEndEdit={() => setEditingFieldId(null)}
              onSave={(v) => onUpdate?.({ hero: { ...hero, title: v } })} 
            />
            <EditableText 
              element="p" 
              text={hero.subtitle} 
              className="text-lg md:text-2xl lg:text-3xl text-slate-500 font-medium mb-10 lg:mb-12 leading-relaxed" 
              isEditing={isEditing} 
              isThisFieldEditing={editingFieldId === 'hero-subtitle'}
              onStartEdit={() => setEditingFieldId('hero-subtitle')}
              onEndEdit={() => setEditingFieldId(null)}
              onSave={(v) => onUpdate?.({ hero: { ...hero, subtitle: v } })} 
            />
            <div className={`flex flex-wrap gap-4 ${layoutVariant === 'centered' ? 'justify-center' : ''}`}>
               <button className="px-10 lg:px-12 py-4 lg:py-6 rounded-full text-white font-black text-lg lg:text-xl shadow-2xl transition-transform hover:-translate-y-1" style={{ backgroundColor: primaryColor }}>
                 {hero.ctaText}
               </button>
               <button className="px-10 lg:px-12 py-4 lg:py-6 rounded-full border-2 border-slate-200 font-black text-lg lg:text-xl hover:bg-slate-50 transition-colors">
                 Learn More
               </button>
            </div>
          </div>
          <div className={layoutVariant === 'centered' ? 'w-full' : 'lg:w-1/2'}>
            <EditableImage 
              isEditing={isEditing} 
              src={hero.imageUrl} 
              onSave={(v) => onUpdate?.({ hero: { ...hero, imageUrl: v } })} 
              className={`${getAestheticClasses()} aspect-[16/10]`} 
            />
          </div>
        </div>
      </section>
    );
  };

  return (
    <div 
      style={{ fontFamily: activeFont, touchAction: 'pan-y' }} 
      className="w-full bg-white text-slate-900 min-h-full pb-20 overscroll-contain relative"
    >
      <nav className="sticky top-0 z-50 p-4 lg:p-6 pointer-events-none">
        <div className={`max-w-7xl mx-auto px-6 lg:px-8 py-3 lg:py-4 flex justify-between items-center rounded-full pointer-events-auto bg-white/95 backdrop-blur-xl shadow-2xl border border-slate-100`}>
          <div className="text-xl lg:text-2xl font-black tracking-tighter" style={{ color: primaryColor }}>
            <EditableText 
              isEditing={isEditing} 
              text={config.logoText || config.businessName} 
              isThisFieldEditing={editingFieldId === 'logo'}
              onStartEdit={() => setEditingFieldId('logo')}
              onEndEdit={() => setEditingFieldId(null)}
              onSave={(v) => onUpdate?.({ config: { ...config, logoText: v } })} 
            />
          </div>
          <div className="hidden md:flex gap-6 lg:gap-10 items-center font-bold text-sm uppercase tracking-widest text-slate-400">
            {navigation.map((item, idx) => (
              <div key={idx} className="hover:text-black transition-colors cursor-pointer">
                <EditableText 
                  isEditing={isEditing} 
                  text={item.label} 
                  actionId={item.href}
                  isThisFieldEditing={editingFieldId === `nav-${idx}`}
                  onStartEdit={() => setEditingFieldId(`nav-${idx}`)}
                  onEndEdit={() => setEditingFieldId(null)}
                  onSave={(v) => {
                    const nextNav = [...navigation];
                    nextNav[idx] = { ...nextNav[idx], label: v };
                    onUpdate?.({ navigation: nextNav });
                  }} 
                />
              </div>
            ))}
            <button 
              onClick={() => scrollToSection('#contact')}
              className="px-5 lg:px-6 py-2 lg:py-2.5 rounded-full text-white shadow-lg transition-transform hover:scale-105 active:scale-95 text-xs tracking-widest uppercase font-black" 
              style={{ backgroundColor: primaryColor }}
            >
              Contact
            </button>
          </div>
          <button onClick={() => scrollToSection('#home')} className="md:hidden text-slate-400">
             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
          </button>
        </div>
      </nav>

      {renderHero()}

      <section id="features" className="reveal-section py-20 lg:py-32 bg-slate-50 px-6 scroll-mt-24">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12 lg:mb-20">
            <h2 className="text-3xl lg:text-6xl font-black tracking-tight mb-6">Built for Excellence</h2>
            <div className="w-16 lg:w-24 h-1.5 lg:h-2 mx-auto rounded-full" style={{ backgroundColor: primaryColor }}></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-10">
            {features.map((f, i) => (
              <div key={i} className={`p-8 lg:p-12 transition-all hover:-translate-y-2 group ${getAestheticClasses()} bg-white`}>
                <div className="text-5xl lg:text-6xl mb-6 lg:mb-10">{f.icon || '✨'}</div>
                <h3 className="text-2xl lg:text-3xl font-black mb-4 lg:mb-6 tracking-tight">
                  <EditableText 
                    text={f.title} 
                    isEditing={isEditing}
                    isThisFieldEditing={editingFieldId === `feat-title-${i}`}
                    onStartEdit={() => setEditingFieldId(`feat-title-${i}`)}
                    onEndEdit={() => setEditingFieldId(null)}
                    onSave={(v) => {
                      const nextFeat = [...features];
                      nextFeat[i] = { ...nextFeat[i], title: v };
                      onUpdate?.({ features: nextFeat });
                    }} 
                  />
                </h3>
                <p className="text-slate-500 font-medium text-base lg:text-lg leading-relaxed">
                  <EditableText 
                    text={f.description} 
                    isEditing={isEditing}
                    isThisFieldEditing={editingFieldId === `feat-desc-${i}`}
                    onStartEdit={() => setEditingFieldId(`feat-desc-${i}`)}
                    onEndEdit={() => setEditingFieldId(null)}
                    onSave={(v) => {
                      const nextFeat = [...features];
                      nextFeat[i] = { ...nextFeat[i], description: v };
                      onUpdate?.({ features: nextFeat });
                    }} 
                  />
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="reveal-section py-20 lg:py-32 px-6 scroll-mt-24">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-12 lg:gap-24">
          <div className="lg:w-1/2 w-full">
            <EditableImage 
              isEditing={isEditing} 
              src={about.imageUrl} 
              aspectRatio="1:1"
              onSave={(v) => onUpdate?.({ about: { ...about, imageUrl: v } })} 
              className="rounded-[2.5rem] lg:rounded-[4rem] shadow-2xl aspect-square" 
            />
          </div>
          <div className="lg:w-1/2">
            <span className="text-[10px] lg:text-xs font-black uppercase tracking-[0.4em] mb-4 lg:mb-8 block" style={{ color: primaryColor }}>The Brand Story</span>
            <h2 className="text-4xl lg:text-8xl font-black tracking-tighter mb-6 lg:mb-10 leading-tight lg:leading-[0.9]">
              <EditableText 
                text={about.title} 
                isEditing={isEditing}
                isThisFieldEditing={editingFieldId === 'about-title'}
                onStartEdit={() => setEditingFieldId('about-title')}
                onEndEdit={() => setEditingFieldId(null)}
                onSave={(v) => onUpdate?.({ about: { ...about, title: v } })} 
              />
            </h2>
            <p className="text-xl lg:text-2xl text-slate-600 leading-relaxed font-medium mb-8 lg:mb-12">
              <EditableText 
                text={about.content} 
                isEditing={isEditing}
                isThisFieldEditing={editingFieldId === 'about-content'}
                onStartEdit={() => setEditingFieldId('about-content')}
                onEndEdit={() => setEditingFieldId(null)}
                onSave={(v) => onUpdate?.({ about: { ...about, content: v } })} 
              />
            </p>
            <button className="px-8 lg:px-10 py-4 lg:py-5 rounded-full text-white font-black text-base lg:text-lg shadow-xl" style={{ backgroundColor: primaryColor }}>
              Explore Our Vision
            </button>
          </div>
        </div>
      </section>

      {testimonials.length > 0 && (
        <section id="testimonials" className="reveal-section py-20 lg:py-32 bg-slate-900 text-white px-6 scroll-mt-24">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-4xl lg:text-7xl font-black tracking-tighter mb-16 text-center">Trusted Everywhere.</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {testimonials.map((t, idx) => (
                <div key={idx} className="bg-white/5 border border-white/10 p-8 lg:p-10 rounded-[2.5rem] backdrop-blur-xl">
                  <p className="text-xl lg:text-2xl font-medium italic mb-10 leading-relaxed">"{t.quote}"</p>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-800">
                      <img src={`https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=facearea&facepad=2&w=100&h=100&q=80&sig=${idx}`} className="w-full h-full object-cover" alt={t.name} />
                    </div>
                    <div>
                      <p className="font-black">{t.name}</p>
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{t.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <footer id="contact" className="reveal-section py-20 lg:py-32 px-6 border-t border-slate-100 scroll-mt-24">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-24">
          <div>
            <h3 className="text-4xl lg:text-6xl font-black tracking-tighter mb-10 lg:mb-12">Connect With Us.</h3>
            <div className="space-y-6 lg:space-y-8">
               <div className="flex items-start gap-4 lg:gap-6">
                 <div className="w-12 h-12 lg:w-14 lg:h-14 bg-slate-100 rounded-xl lg:rounded-2xl flex items-center justify-center text-2xl lg:text-3xl">📍</div>
                 <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Global Studio</p>
                    <p className="text-lg lg:text-xl font-bold">{contact.address || groundedData.location}</p>
                 </div>
               </div>
               <div className="flex items-start gap-4 lg:gap-6">
                 <div className="w-12 h-12 lg:w-14 lg:h-14 bg-slate-100 rounded-xl lg:rounded-2xl flex items-center justify-center text-2xl lg:text-3xl">✉️</div>
                 <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Electronic Mail</p>
                    <p className="text-lg lg:text-xl font-bold">{contact.email}</p>
                 </div>
               </div>
            </div>
          </div>
          <div className={`p-8 lg:p-12 ${getAestheticClasses()}`}>
             <h4 className="text-2xl lg:text-3xl font-black mb-4 lg:mb-6">Stay Updated</h4>
             <p className="text-slate-500 font-medium mb-8 lg:mb-10 text-sm lg:text-base">{footer.tagline}</p>
             <form onSubmit={handleSubscribe} className="space-y-4">
               <input 
                required
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 lg:p-5 outline-none focus:ring-4 ring-indigo-500/10 font-bold" 
                placeholder="email@example.com" 
               />
               <button 
                type="submit"
                disabled={isSubmitting || isSuccess}
                className={`w-full py-4 lg:py-5 rounded-2xl font-black text-lg lg:text-xl transition-all shadow-xl ${isSuccess ? 'bg-emerald-500 text-white' : 'text-white'}`}
                style={{ backgroundColor: isSuccess ? undefined : primaryColor }}
               >
                 {isSubmitting ? '...' : isSuccess ? 'Success!' : 'Join Ecosystem'}
               </button>
             </form>
          </div>
        </div>
        
        <div className="max-w-7xl mx-auto mt-20 lg:mt-32 pt-12 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="text-xl lg:text-2xl font-black tracking-tighter" style={{ color: primaryColor }}>
            {config.logoText || config.businessName}
          </div>
          <p className="text-slate-400 font-bold text-xs uppercase tracking-widest text-center">
            © {new Date().getFullYear()} {config.businessName}. Built with InstantSite AI.
          </p>
          <div className="flex gap-6 lg:gap-10 text-[10px] lg:text-xs font-black uppercase tracking-widest text-slate-400">
             <span className="hover:text-black cursor-pointer transition-colors">Privacy</span>
             <span className="hover:text-black cursor-pointer transition-colors">Terms</span>
          </div>
        </div>
      </footer>

      {isEditing && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[200] animate-in slide-in-from-bottom-8">
          <div className="bg-slate-900/90 backdrop-blur-xl border border-white/10 rounded-full p-2 flex items-center gap-2 shadow-2xl">
            <div className="px-4 border-r border-white/10">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Theme</span>
            </div>
            {(['glass', 'bold', 'soft'] as const).map(style => (
              <button
                key={style}
                onClick={() => onUpdate?.({ config: { ...config, aesthetic: style } })}
                className={`px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${config.aesthetic === style ? 'bg-white text-slate-900 shadow-lg' : 'text-slate-400 hover:text-white'}`}
              >
                {style}
              </button>
            ))}
            <div className="w-px h-6 bg-white/10 mx-2"></div>
            {(['#6366f1', '#10b981', '#f43f5e', '#f59e0b'] as const).map(color => (
              <button
                key={color}
                onClick={() => onUpdate?.({ config: { ...config, primaryColor: color } })}
                className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-125 ${config.primaryColor === color ? 'border-white scale-110' : 'border-transparent'}`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Renderer;
