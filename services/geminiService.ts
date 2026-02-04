
import { GoogleGenAI, Type } from "@google/genai";
import { WebsiteData } from "../types";

/**
 * Robust environment variable accessor for API Keys.
 * Uses explicit access to ensure bundlers (Vite/Webpack) replace variables correctly.
 */
const getApiKey = (): string | undefined => {
  // 1. Check import.meta.env (Vite)
  // @ts-ignore
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    // @ts-ignore
    if (import.meta.env.API_KEY) return import.meta.env.API_KEY;
    // @ts-ignore
    if (import.meta.env.VITE_API_KEY) return import.meta.env.VITE_API_KEY;
    // @ts-ignore
    if (import.meta.env.NEXT_PUBLIC_API_KEY) return import.meta.env.NEXT_PUBLIC_API_KEY;
    // @ts-ignore
    if (import.meta.env.REACT_APP_API_KEY) return import.meta.env.REACT_APP_API_KEY;
  }

  // 2. Check process.env (Node/Vercel)
  if (typeof process !== 'undefined' && process.env) {
    if (process.env.API_KEY) return process.env.API_KEY;
    if (process.env.VITE_API_KEY) return process.env.VITE_API_KEY;
    if (process.env.NEXT_PUBLIC_API_KEY) return process.env.NEXT_PUBLIC_API_KEY;
    if (process.env.REACT_APP_API_KEY) return process.env.REACT_APP_API_KEY;
  }
  
  return undefined;
};

/**
 * Returns a high-quality stock image URL based on the provided keywords.
 */
export async function generateAIImage(prompt: string, aspectRatio: "1:1" | "4:3" | "16:9" = "16:9"): Promise<string> {
  const keywords = prompt
    .replace(/high quality|professional|web photography|clean|minimalist|modern aesthetic|descriptive/gi, '')
    .split(/[\s,]+/)
    .filter(word => word.length > 3)
    .slice(0, 4)
    .join(',');

  const width = aspectRatio === "16:9" ? 1600 : aspectRatio === "4:3" ? 1200 : 1000;
  const height = aspectRatio === "16:9" ? 900 : aspectRatio === "4:3" ? 900 : 1000;

  const seed = Math.floor(Math.random() * 100000);
  return `https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=${width}&h=${height}&q=${seed}&sig=${seed}&kw=${encodeURIComponent(keywords || 'business,modern')}`;
}

/**
 * Generates the website JSON using the Gemini 3 series models.
 */
export async function generateWebsite(
  userInput: string,
  modelName: string = "gemini-3-flash-preview"
): Promise<WebsiteData> {
  const activeModel = modelName || 'gemini-3-flash-preview';

  // 1. Try to use the serverless backend first (avoids exposing key if possible)
  // We add a timeout controller. If the server is cold or slow (>8s), we fall back to client immediately.
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000); // 8s timeout

    const response = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userInput, modelName: activeModel }),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (response.ok) {
      return await response.json();
    }
  } catch (error) {
    console.warn("Backend API not reachable or timed out, falling back to direct client synthesis.");
  }

  // 2. Fallback to client-side generation
  const apiKey = getApiKey();
  
  if (!apiKey) {
    throw new Error("No API connection found. Please check your environment configuration (API_KEY).");
  }

  const ai = new GoogleGenAI({ apiKey });
  
  const systemInstruction = `You are an elite web designer and copywriter. 
  Generate a comprehensive, premium landing page JSON for a business. 
  The response must be strictly valid JSON according to the schema.
  Focus on high-conversion copy, professional aesthetic configurations, and semantic section naming.
  Ensure copy is specific to the user's request, avoiding generic placeholders.`;

  const prompt = `COMMAND: Generate a comprehensive landing page JSON for a brand named or described as: "${userInput}".
  Use professional hex codes for colors and descriptive keywords for imagery.`;

  try {
    const response = await ai.models.generateContent({
      model: activeModel,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            config: {
              type: Type.OBJECT,
              properties: {
                primaryColor: { type: Type.STRING },
                secondaryColor: { type: Type.STRING },
                businessName: { type: Type.STRING },
                logoText: { type: Type.STRING },
                layoutVariant: { type: Type.STRING, description: "One of: centered, split, minimal, reverse-split, glass-hero" },
                aesthetic: { type: Type.STRING, description: "One of: glass, bold, soft" },
                fontFamily: { type: Type.STRING, description: "One of: sans-serif, serif, mono, cursive" },
                seoDescription: { type: Type.STRING }
              },
              required: ["primaryColor", "businessName", "logoText", "layoutVariant", "aesthetic", "fontFamily"]
            },
            hero: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                ctaText: { type: Type.STRING },
                imageUrl: { type: Type.STRING, description: "3 keywords for image search" }
              },
              required: ["title", "subtitle", "ctaText", "imageUrl"]
            },
            navigation: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  href: { type: Type.STRING }
                }
              }
            },
            features: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  icon: { type: Type.STRING, description: "single emoji" }
                }
              }
            },
            about: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                content: { type: Type.STRING },
                imageUrl: { type: Type.STRING, description: "3 keywords for image search" }
              },
              required: ["title", "content", "imageUrl"]
            },
            testimonials: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  role: { type: Type.STRING },
                  quote: { type: Type.STRING },
                  avatar: { type: Type.STRING }
                }
              }
            },
            contact: {
              type: Type.OBJECT,
              properties: {
                address: { type: Type.STRING },
                email: { type: Type.STRING },
                phone: { type: Type.STRING }
              },
              required: ["address", "email", "phone"]
            },
            footer: {
              type: Type.OBJECT,
              properties: {
                tagline: { type: Type.STRING }
              }
            },
            analytics: {
              type: Type.OBJECT,
              properties: {
                visitors: { type: Type.NUMBER },
                conversionRate: { type: Type.STRING },
                projections: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      month: { type: Type.STRING },
                      value: { type: Type.NUMBER }
                    }
                  }
                },
                aiInsight: { type: Type.STRING }
              }
            }
          },
          required: ["config", "hero", "navigation", "features", "about", "contact", "footer", "analytics"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    return result as WebsiteData;
  } catch (error: any) {
    console.error("Gemini Synthesis Error:", error);
    throw new Error(error.message || "Failed to synthesize website structure.");
  }
}
