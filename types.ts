
export interface NavLink {
  label: string;
  href: string;
}

export interface Feature {
  title: string;
  description: string;
  icon: string;
}

export interface Lead {
  id: string;
  email: string;
  source: 'newsletter' | 'contact';
  timestamp: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface Domain {
  url: string;
  status: 'pending' | 'verified';
  type: 'subdomain' | 'custom';
}

export interface Deployment {
  id: string;
  timestamp: number;
  status: 'success' | 'building' | 'failed';
  version: string;
}

export interface PricingTier {
  name: string;
  price: string;
  description: string;
  features: string[];
  isPopular: boolean;
  cta: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface WebsiteData {
  id: string;
  config: {
    primaryColor: string;
    secondaryColor: string;
    fontFamily: string;
    businessName: string;
    logoText: string;
    seoDescription: string;
    layoutVariant: 'centered' | 'split' | 'minimal' | 'reverse-split' | 'glass-hero';
    aesthetic: 'glass' | 'bold' | 'soft';
  };
  groundedData: {
    location?: string;
    phone?: string;
    whatsapp?: string;
    hours?: string;
  };
  navigation: NavLink[];
  hero: {
    title: string;
    subtitle: string;
    ctaText: string;
    imageUrl: string;
  };
  features: Feature[];
  pricing?: PricingTier[];
  faq?: FAQItem[];
  about: {
    title: string;
    content: string;
    imageUrl: string;
  };
  testimonials: {
    name: string;
    role: string;
    quote: string;
    avatar: string;
  }[];
  contact: {
    address: string;
    email: string;
    phone: string;
  };
  footer: {
    tagline: string;
  };
  analytics: {
    visitors: number;
    conversionRate: string;
    bounceRate: string;
    avgSession: string;
    topSources: { source: string; percentage: number }[];
    projections: { month: string; value: number }[];
    aiInsight: string;
  };
  generationTime?: number;
  domain?: Domain;
  lastDeployed?: number;
  deployments?: Deployment[];
}

export type BuildStatus = 'idle' | 'generating' | 'workspace' | 'error';
