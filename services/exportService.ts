
import { WebsiteData } from "../types";

export const exportService = {
  generateHTML: (data: WebsiteData): string => {
    const { config, hero, features, pricing, faq, about, contact, navigation, testimonials, groundedData } = data;
    const primaryColor = config.primaryColor || '#6366f1';
    
    const fontMap: Record<string, string> = {
      'serif': "'Georgia', serif",
      'sans-serif': "'Inter', sans-serif",
      'mono': "'Courier New', monospace",
      'cursive': "'Brush Script MT', cursive"
    };
    const activeFont = fontMap[config.fontFamily] || fontMap['sans-serif'];

    const getAestheticClasses = (aesthetic: string) => {
      switch(aesthetic) {
        case 'glass': return 'backdrop-blur-md bg-white/70 border border-white/20';
        case 'bold': return 'shadow-[12px_12px_0px_0px_rgba(0,0,0,0.1)] border-4 border-black';
        case 'soft': return 'rounded-[3rem] shadow-xl shadow-indigo-100/50';
        default: return 'rounded-2xl shadow-lg';
      }
    };

    const aestheticClasses = getAestheticClasses(config.aesthetic);
    const isSplit = config.layoutVariant === 'split';

    const navItems = (navigation || []).map(n => `
      <a href="${n.href}" class="hover:text-black uppercase tracking-widest transition-colors relative group py-1">
        ${n.label}
        <span class="absolute -bottom-1 left-0 w-0 h-0.5 transition-all group-hover:w-full" style="background-color: ${primaryColor}"></span>
      </a>
    `).join('');

    const featureItems = (features || []).map(f => `
      <div class="p-12 transition-all hover:-translate-y-2 group ${aestheticClasses}">
         <div class="text-6xl mb-10">${f.icon || '✨'}</div>
         <h3 class="text-3xl font-black mb-6 tracking-tight">${f.title}</h3>
         <p class="text-slate-500 leading-relaxed font-medium text-lg">${f.description}</p>
      </div>
    `).join('');

    const pricingItems = (pricing || []).map(p => `
      <div class="p-8 relative ${aestheticClasses} ${p.isPopular ? 'border-2 border-indigo-600 transform md:-translate-y-4 z-10' : 'bg-white'}">
          ${p.isPopular ? `<div class="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-indigo-600 text-white px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">Most Popular</div>` : ''}
          <h3 class="text-xl font-black mb-2">${p.name}</h3>
          <div class="flex items-baseline gap-1 mb-6">
              <span class="text-4xl font-black tracking-tight">${p.price}</span>
              <span class="text-slate-400 font-bold text-sm">/mo</span>
          </div>
          <p class="text-slate-500 mb-8 text-sm font-medium min-h-[2.5rem]">${p.description}</p>
          <ul class="space-y-4 mb-8 text-left">
              ${p.features.map(f => `
                <li class="flex items-start gap-3 text-sm font-bold text-slate-700">
                   <span class="text-emerald-500">✓</span> ${f}
                </li>
              `).join('')}
          </ul>
          <button class="w-full py-4 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${p.isPopular ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-slate-100 text-slate-900 hover:bg-slate-200'}">${p.cta}</button>
      </div>
    `).join('');

    const faqItems = (faq || []).map(item => `
        <div class="p-8 ${aestheticClasses} bg-white">
            <h3 class="text-lg font-black mb-3">${item.question}</h3>
            <p class="text-slate-500 leading-relaxed font-medium">${item.answer}</p>
        </div>
    `).join('');

    const testimonialItems = (testimonials || []).map(t => `
      <div class="p-10 border border-white/10 rounded-[2.5rem] bg-white/5">
        <p class="text-2xl font-medium italic mb-10 leading-relaxed">"${t.quote}"</p>
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-full overflow-hidden bg-slate-700">
            <img src="${t.avatar}" class="w-full h-full object-cover" />
          </div>
          <div>
            <p class="font-black">${t.name}</p>
            <p class="text-xs font-bold text-slate-500 uppercase tracking-widest">${t.role}</p>
          </div>
        </div>
      </div>
    `).join('');

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${config.businessName} - ${config.seoDescription || 'Welcome'}</title>
    <meta name="description" content="${config.seoDescription}">
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        body { font-family: ${activeFont}; scroll-behavior: smooth; }
        .reveal-section { opacity: 0; transform: translateY(30px); transition: all 0.8s cubic-bezier(0.2, 1, 0.3, 1); }
        .reveal-section.visible { opacity: 1; transform: translateY(0); }
    </style>
</head>
<body class="bg-white text-slate-900 selection:bg-indigo-100 overflow-x-hidden">
    <nav class="sticky top-0 z-[150] p-6 transition-all w-full">
      <div class="max-w-7xl mx-auto px-8 py-4 flex justify-between items-center rounded-full ${aestheticClasses} bg-white/90 shadow-2xl">
        <div class="text-2xl font-black tracking-tighter cursor-pointer" style="color: ${primaryColor}">${config.logoText || config.businessName}</div>
        <div class="hidden md:flex gap-10 font-bold text-sm text-slate-500">${navItems}</div>
        <a href="#contact" class="px-6 py-2.5 rounded-full text-white font-bold text-xs uppercase tracking-widest transition-transform hover:scale-105 active:scale-95 shadow-lg shrink-0" style="background-color: ${primaryColor}">Connect</a>
      </div>
    </nav>

    <section id="home" class="reveal-section pt-24 pb-32 px-6 max-w-7xl mx-auto flex ${isSplit ? 'flex-col lg:flex-row' : 'flex-col items-center text-center'} gap-20 scroll-mt-24">
      <div class="${isSplit ? 'lg:w-1/2' : 'max-w-4xl'}">
        <h1 class="text-6xl md:text-9xl font-black tracking-tighter leading-[0.9] mb-10">${hero.title}</h1>
        <p class="text-xl md:text-3xl text-slate-500 font-medium mb-12 leading-relaxed">${hero.subtitle}</p>
        <div class="flex flex-wrap gap-4 ${isSplit ? '' : 'justify-center'}">
          <a href="#contact" class="px-12 py-6 rounded-full text-white font-black text-xl shadow-2xl transition-all hover:-translate-y-1 active:translate-y-0" style="background-color: ${primaryColor}">${hero.ctaText}</a>
          <a href="#about" class="px-12 py-6 rounded-full border-2 border-slate-200 font-black text-xl hover:bg-slate-50 transition-colors">Learn More</a>
        </div>
      </div>
      <div class="${isSplit ? 'lg:w-1/2' : 'w-full'}">
         <div class="relative ${aestheticClasses} overflow-hidden">
           <img src="${hero.imageUrl}" class="w-full aspect-[4/3] lg:aspect-video object-cover" />
         </div>
      </div>
    </section>

    <section id="about" class="reveal-section py-32 bg-slate-50 scroll-mt-24">
      <div class="max-w-7xl mx-auto px-6 flex flex-col lg:flex-row-reverse items-center gap-20">
        <div class="lg:w-1/2">
          <span class="text-xs font-black uppercase tracking-[0.4em] mb-6 block" style="color: ${primaryColor}">Our Story</span>
          <h2 class="text-5xl md:text-7xl font-black tracking-tight mb-8">${about.title}</h2>
          <p class="text-xl text-slate-600 leading-loose mb-10 font-medium">${about.content}</p>
        </div>
        <div class="lg:w-1/2">
           <img src="${about.imageUrl}" class="rounded-[3rem] shadow-2xl aspect-square w-full object-cover" />
        </div>
      </div>
    </section>

    <section id="features" class="reveal-section py-32 scroll-mt-24">
      <div class="max-w-7xl mx-auto px-6">
        <div class="grid md:grid-cols-3 gap-8">${featureItems}</div>
      </div>
    </section>

    ${pricing && pricing.length > 0 ? `
    <section id="pricing" class="reveal-section py-32 bg-white scroll-mt-24">
      <div class="max-w-7xl mx-auto px-6 text-center">
         <h2 class="text-5xl font-black tracking-tight mb-4">Pricing Plans</h2>
         <p class="text-slate-500 mb-16 text-xl">Choose the perfect plan for your needs.</p>
         <div class="grid md:grid-cols-3 gap-8 items-start">${pricingItems}</div>
      </div>
    </section>` : ''}

    ${faq && faq.length > 0 ? `
    <section id="faq" class="reveal-section py-32 bg-slate-50 scroll-mt-24">
      <div class="max-w-3xl mx-auto px-6">
         <h2 class="text-4xl font-black text-center mb-16">Frequently Asked Questions</h2>
         <div class="space-y-6">${faqItems}</div>
      </div>
    </section>` : ''}

    ${testimonials && testimonials.length > 0 ? `
    <section id="testimonials" class="reveal-section py-32 bg-slate-900 text-white scroll-mt-24">
      <div class="max-w-7xl mx-auto px-6">
        <div class="grid md:grid-cols-2 gap-12">${testimonialItems}</div>
      </div>
    </section>` : ''}

    <footer id="contact" class="reveal-section py-32 bg-white px-6 scroll-mt-24">
      <div class="max-w-7xl mx-auto">
        <div class="grid md:grid-cols-2 gap-32 mb-20">
          <div>
            <h4 class="text-6xl md:text-8xl font-black tracking-tighter mb-12">Get in touch.</h4>
            <div class="space-y-10 text-xl font-medium">
              <div class="flex items-start gap-6">
                <div class="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-2xl">📍</div>
                <div>
                  <p class="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">Office</p>
                  <p>${groundedData.location || contact.address}</p>
                </div>
              </div>
              <div class="flex items-start gap-6">
                <div class="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-2xl">📞</div>
                <div>
                  <p class="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">Phone</p>
                  <p>${groundedData.phone || contact.phone}</p>
                </div>
              </div>
            </div>
          </div>
          <div class="flex flex-col justify-center">
            <div class="p-10 bg-slate-50 rounded-[3rem] border border-slate-100 shadow-xl">
              <p class="text-slate-900 font-black text-3xl mb-8 tracking-tight">Stay updated.</p>
              <form onsubmit="event.preventDefault(); alert('In a real site, this would connect to your backend.');" class="space-y-4">
                <input required type="email" class="w-full bg-white border-slate-200 border-2 rounded-2xl p-5 focus:ring-4 ring-indigo-500/10 outline-none" placeholder="Your email address..." />
                <button type="submit" class="w-full py-5 text-white rounded-2xl font-black text-xl shadow-xl transition-all active:scale-95" style="background-color: ${primaryColor}">Subscribe</button>
              </form>
            </div>
          </div>
        </div>
        <div class="pt-20 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-10">
          <div class="text-2xl font-black tracking-tighter" style="color: ${primaryColor}">${config.logoText || config.businessName}</div>
          <div class="text-slate-400 font-bold text-sm">© ${new Date().getFullYear()} ${config.businessName}.</div>
        </div>
      </div>
    </footer>

    <script>
        const observerOptions = { threshold: 0.1 };
        const observer = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) entry.target.classList.add('visible');
          });
        }, observerOptions);
        document.querySelectorAll('.reveal-section').forEach((section) => observer.observe(section));
    </script>
</body>
</html>`;
  },
  
  download: (html: string, filename: string) => {
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
};
