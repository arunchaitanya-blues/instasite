
import { GoogleGenAI, Type } from "@google/genai";
import { WebsiteData } from "../types";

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
  // 1. Try to use the serverless backend first (Secure Deployment Path)
  try {
    const response = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userInput, modelName })
    });
    
    if (response.ok) {
      return await response.json();
    }
  } catch (error) {
    console.warn("Backend API not reachable, attempting client-side synthesis.");
  }

  // 2. Fallback to client-side (Local Dev or Direct Key environments)
  // Fix: Use process.env.API_KEY directly as per Gemini SDK guidelines and to fix TS error
  if (!process.env.API_KEY) {
    throw new Error("No API connection found. Please check your environment configuration.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const systemInstruction = `You are an elite web designer and copywriter. 
  Generate a comprehensive, premium landing page JSON for a business. 
  The response must be strictly valid JSON according to the schema.
  Focus on high-conversion copy, professional aesthetic configurations, and semantic section naming.`;

  const prompt = `COMMAND: Generate a comprehensive landing page JSON for a brand named or described as: "${userInput}".
  Use professional hex codes for colors and descriptive keywords for imagery.`;

  try {
    const response = await ai.models.generateContent({
      model: modelName,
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

    // Fix: Access .text property directly as per Google GenAI guidelines
    const result = JSON.parse(response.text || "{}");
    return result as WebsiteData;
  } catch (error: any) {
    console.error("Gemini Synthesis Error:", error);
    throw new Error(error.message || "Failed to synthesize website structure.");
  }
}
