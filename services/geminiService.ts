
import { GoogleGenAI, Type } from "@google/genai";
import { WebsiteData } from "../types";

const getApiKey = () => {
  try {
    return (window as any).process?.env?.API_KEY || (process.env as any)?.API_KEY;
  } catch {
    return undefined;
  }
};

/**
 * Utility to execute API calls with exponential backoff retries for 429/500 errors.
 */
async function callWithRetry<T>(fn: () => Promise<T>, retries = 3, delay = 2000): Promise<T> {
  try {
    return await fn();
  } catch (err: any) {
    const isRetryable = err?.status === 429 || err?.message?.includes('429') || err?.status >= 500;
    if (retries > 0 && isRetryable) {
      console.warn(`API Throttled. Retrying in ${delay}ms... (${retries} attempts left)`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return callWithRetry(fn, retries - 1, delay * 2);
    }
    throw err;
  }
}

/**
 * Generates an AI image with fallback logic for rate limits.
 */
export async function generateAIImage(prompt: string, aspectRatio: "1:1" | "4:3" | "16:9" = "16:9"): Promise<string> {
  const apiKey = getApiKey();
  const ai = new GoogleGenAI({ apiKey: apiKey || '' });
  
  try {
    if (!apiKey) throw new Error("API Key missing");
    
    const result = await callWithRetry(async () => {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: `High-end professional photography for a luxury website: ${prompt}. Cinematic lighting, 8k, sharp focus, clean background.` }],
        },
        config: {
          imageConfig: { aspectRatio },
        },
      });
      return response;
    });

    const parts = result.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    throw new Error("Missing image data");
  } catch (err) {
    // If AI fails after retries, provide a high-quality relevant Unsplash fallback
    const keywords = encodeURIComponent(prompt.split(' ').slice(0, 4).join(','));
    const width = aspectRatio === "16:9" ? 1600 : 1000;
    const height = aspectRatio === "16:9" ? 900 : 1000;
    console.warn("Falling back to Unsplash for visual asset.");
    return `https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=${width}&h=${height}&auto=format&fit=crop&sig=${Math.random()}&keywords=${keywords}`;
  }
}

export async function generateWebsite(
  userInput: string,
  modelName: string = "gemini-3-flash-preview"
): Promise<WebsiteData> {
  const apiKey = getApiKey();
  const ai = new GoogleGenAI({ apiKey: apiKey || '' });
  
  // Production Rule: Flash is 5x faster than Pro for synthesis
  const activeModel = modelName.includes('pro') ? 'gemini-3-pro-preview' : 'gemini-3-flash-preview';

  const prompt = `COMMAND: Act as a world-class web agency. Generate a premium landing page JSON for: "${userInput}".
  
  DESIGN CONSTRAINTS:
  - layoutVariant: [centered, split, minimal, reverse-split, glass-hero]
  - aesthetic: [glass, bold, soft]
  - aesthetic-glass: Transparent panels, blur effects.
  - aesthetic-bold: High contrast, thick borders, neo-brutalism.
  - aesthetic-soft: Large border-radius, pastel shadows.

  REQUIRED STRUCTURE:
  - analytics: Realistic visitor metrics and AI insights.
  - hero.imageUrl: Descriptive visual prompt for AI image generation.
  - about.imageUrl: Descriptive visual prompt for AI image generation.
  
  Return ONLY valid JSON. No markdown blocks.`;

  return callWithRetry(async () => {
    if (!apiKey) throw new Error("API Key missing");

    const response = await ai.models.generateContent({
      model: activeModel,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            config: {
              type: Type.OBJECT,
              properties: {
                primaryColor: { type: Type.STRING },
                secondaryColor: { type: Type.STRING },
                fontFamily: { type: Type.STRING },
                businessName: { type: Type.STRING },
                logoText: { type: Type.STRING },
                seoDescription: { type: Type.STRING },
                layoutVariant: { type: Type.STRING },
                aesthetic: { type: Type.STRING }
              },
              required: ["primaryColor", "businessName", "layoutVariant", "aesthetic"]
            },
            groundedData: {
              type: Type.OBJECT,
              properties: {
                location: { type: Type.STRING },
                phone: { type: Type.STRING },
                hours: { type: Type.STRING }
              }
            },
            hero: { 
              type: Type.OBJECT, 
              properties: { 
                title: { type: Type.STRING }, 
                subtitle: { type: Type.STRING }, 
                ctaText: { type: Type.STRING }, 
                imageUrl: { type: Type.STRING } 
              }
            },
            navigation: { 
              type: Type.ARRAY, 
              items: { 
                type: Type.OBJECT, 
                properties: { label: { type: Type.STRING }, href: { type: Type.STRING } } 
              } 
            },
            features: { 
              type: Type.ARRAY, 
              items: { 
                type: Type.OBJECT, 
                properties: { title: { type: Type.STRING }, description: { type: Type.STRING }, icon: { type: Type.STRING } } 
              } 
            },
            about: { 
              type: Type.OBJECT, 
              properties: { title: { type: Type.STRING }, content: { type: Type.STRING }, imageUrl: { type: Type.STRING } } 
            },
            contact: { 
              type: Type.OBJECT, 
              properties: { address: { type: Type.STRING }, email: { type: Type.STRING }, phone: { type: Type.STRING } }
            },
            analytics: { 
              type: Type.OBJECT, 
              properties: { 
                visitors: { type: Type.NUMBER }, 
                conversionRate: { type: Type.STRING }, 
                bounceRate: { type: Type.STRING },
                avgSession: { type: Type.STRING },
                projections: { 
                  type: Type.ARRAY, 
                  items: { 
                    type: Type.OBJECT, 
                    properties: { month: { type: Type.STRING }, value: { type: Type.NUMBER } } 
                  } 
                }, 
                topSources: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: { source: { type: Type.STRING }, percentage: { type: Type.NUMBER } }
                  }
                },
                aiInsight: { type: Type.STRING } 
              }
            }
          },
          required: ["config", "hero", "navigation", "features", "about", "contact", "analytics"]
        }
      }
    });

    const text = response.text || "";
    return JSON.parse(text);
  });
}
