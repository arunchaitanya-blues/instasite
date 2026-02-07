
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
 * Rewrites a specific piece of text based on a modifier instruction.
 */
export async function rewriteContent(currentText: string, instruction: string): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `Task: Rewrite the content below.
  Instruction: "${instruction}"
  Original: "${currentText}"
  
  Strict Output Rules:
  1. Return ONLY the rewritten text.
  2. No quotes, no "Here is the text", no explanations.
  3. Maintain the original language.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text?.trim() || currentText;
  } catch (e) {
    console.error("Rewrite failed", e);
    return currentText;
  }
}

/**
 * Generates the website JSON using the Gemini 3 series models.
 */
export async function generateWebsite(
  userInput: string,
  modelName: string = "gemini-3-flash-preview"
): Promise<WebsiteData> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const systemInstruction = `You are an elite web designer and copywriter. 
  Generate a comprehensive, premium landing page JSON for a business. 
  The response must be strictly valid JSON according to the schema.
  Include 3 pricing tiers and 4 FAQ items relevant to the business.`;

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
            pricing: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  price: { type: Type.STRING },
                  description: { type: Type.STRING },
                  features: { type: Type.ARRAY, items: { type: Type.STRING } },
                  isPopular: { type: Type.BOOLEAN },
                  cta: { type: Type.STRING }
                }
              }
            },
            faq: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  answer: { type: Type.STRING }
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
          required: ["config", "hero", "navigation", "features", "pricing", "about", "contact", "footer", "analytics"]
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
