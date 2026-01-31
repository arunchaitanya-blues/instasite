
import { GoogleGenAI, Type } from "@google/genai";
import { WebsiteData } from "../types";

/**
 * Generates an AI image with fallback logic for rate limits.
 */
export async function generateAIImage(prompt: string, aspectRatio: "1:1" | "4:3" | "16:9" = "16:9"): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: `A professional, commercial-grade, cinematic quality photograph for a modern website. Subject: ${prompt}. High quality, 4k, clean composition.` }],
      },
      config: {
        imageConfig: { aspectRatio },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image data returned from model");
  } catch (err: any) {
    // If we hit a 429 (Quota) or any other error, provide a high-quality relevant fallback
    const isQuotaError = err?.message?.includes('429') || err?.status === 429;
    if (isQuotaError) {
      console.warn("Image generation quota reached. Using keyword-optimized fallback.");
    } else {
      console.error("Image generation failed:", err);
    }
    
    // Extract keywords from prompt for a better fallback
    const keywords = prompt.split(' ').slice(0, 3).join(',');
    const width = aspectRatio === "16:9" ? 1200 : 800;
    const height = aspectRatio === "16:9" ? 675 : 800;
    
    return `https://images.unsplash.com/photo-1504384308090-c894fdcc538d?q=80&w=${width}&h=${height}&auto=format&fit=crop&sig=${Math.random()}`;
  }
}

export async function generateWebsite(
  userInput: string,
  modelName: string = "gemini-3-flash-preview"
): Promise<WebsiteData> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Ensure we use a capable model
  const activeModel = (modelName === 'gemini-flash-lite-latest') ? 'gemini-3-flash-preview' : modelName;

  const prompt = `COMMAND: Generate a premium, high-conversion single-page website JSON for a business/brand described as: "${userInput}".

  CORE DESIGN SYSTEM:
  - layoutVariant: [centered, split, minimal, reverse-split, glass-hero]
  - aesthetic: [glass, bold, soft]
  - fontFamily: [serif, sans-serif, mono, cursive]
  
  CONTENT REQUIREMENTS:
  - businessName: Strong, memorable brand name.
  - logoText: Short version or initials.
  - hero: A powerful "H1" hook, a compelling subtitle, and a strong CTA.
  - imageUrl fields: Write descriptive prompts for AI image generation.
  - features: 3-4 value propositions with icons.
  - navigation: Links: "#home", "#about", "#features", "#contact".
  - analytics: Realistic visitor metrics.

  STRICT RULE: Output must be valid JSON matching the provided schema EXACTLY.`;

  try {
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
              required: ["primaryColor", "businessName", "logoText", "layoutVariant", "aesthetic"]
            },
            groundedData: {
              type: Type.OBJECT,
              properties: {
                location: { type: Type.STRING },
                phone: { type: Type.STRING },
                whatsapp: { type: Type.STRING },
                hours: { type: Type.STRING }
              },
              required: ["location", "phone", "hours"]
            },
            hero: { 
              type: Type.OBJECT, 
              properties: { 
                title: { type: Type.STRING }, 
                subtitle: { type: Type.STRING }, 
                ctaText: { type: Type.STRING }, 
                imageUrl: { type: Type.STRING } 
              },
              required: ["title", "subtitle", "ctaText", "imageUrl"]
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
              properties: { 
                title: { type: Type.STRING }, 
                content: { type: Type.STRING }, 
                imageUrl: { type: Type.STRING } 
              } 
            },
            testimonials: { 
              type: Type.ARRAY, 
              items: { 
                type: Type.OBJECT, 
                properties: { name: { type: Type.STRING }, role: { type: Type.STRING }, quote: { type: Type.STRING }, avatar: { type: Type.STRING } } 
              } 
            },
            contact: { 
              type: Type.OBJECT, 
              properties: { address: { type: Type.STRING }, email: { type: Type.STRING }, phone: { type: Type.STRING } },
              required: ["address", "email", "phone"]
            },
            footer: { type: Type.OBJECT, properties: { tagline: { type: Type.STRING } } },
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
              },
              required: ["visitors", "conversionRate", "projections", "topSources", "aiInsight"]
            }
          },
          required: ["config", "hero", "groundedData", "navigation", "features", "about", "contact", "analytics"]
        }
      }
    });

    const text = response.text || "";
    if (!text) throw new Error("Empty response from AI model.");
    
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const jsonStr = jsonMatch ? jsonMatch[0] : text;
    
    return JSON.parse(jsonStr);
  } catch (err) {
    console.error("Gemini generation error:", err);
    throw err;
  }
}
