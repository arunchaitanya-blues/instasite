
import { GoogleGenAI, Type } from "@google/genai";
import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { userInput, modelName } = req.body;

  if (!process.env.API_KEY) {
    console.error("API_KEY is not set in environment variables");
    return res.status(500).json({ error: 'Server configuration error' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    // Simplified instruction for speed
    const systemInstruction = `Generate a modern, high-quality landing page JSON.
    Use real, compelling copy (no Lorem Ipsum).
    Focus on conversion and aesthetics.
    Return strictly valid JSON matching the schema.`;

    const prompt = `Create a landing page for: "${userInput}".`;

    const response = await ai.models.generateContent({
      model: modelName || "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        // Using a schema is good, but for speed, we ensure the model doesn't over-think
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
                layoutVariant: { type: Type.STRING, description: "centered, split, minimal, reverse-split, glass-hero" },
                aesthetic: { type: Type.STRING, description: "glass, bold, soft" },
                fontFamily: { type: Type.STRING },
                seoDescription: { type: Type.STRING }
              },
              required: ["primaryColor", "businessName", "layoutVariant", "aesthetic"]
            },
            hero: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                ctaText: { type: Type.STRING },
                imageUrl: { type: Type.STRING, description: "3 keywords for unsplash" }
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
                  icon: { type: Type.STRING, description: "emoji" }
                }
              }
            },
            about: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                content: { type: Type.STRING },
                imageUrl: { type: Type.STRING }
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
              required: ["email"]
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
          required: ["config", "hero", "navigation", "features", "about", "contact", "footer"]
        }
      }
    });

    const parsedData = JSON.parse(response.text || "{}");
    return res.status(200).json(parsedData);
  } catch (error: any) {
    console.error("Gemini Backend Error:", error);
    return res.status(500).json({ 
      error: error.message || "Failed to generate website content" 
    });
  }
}
