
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
 * Utility to execute API calls with exponential backoff retries.
 */
async function callWithRetry<T>(fn: () => Promise<T>, retries = 2, delay = 2000): Promise<T> {
  try {
    return await fn();
  } catch (err: any) {
    const errorMsg = err?.message || String(err);
    console.error("Gemini API Error:", errorMsg);

    // Don't retry on auth errors
    if (errorMsg.includes('401') || errorMsg.includes('API_KEY_INVALID')) {
      throw new Error("Invalid API Key. Please check your Vercel/Environment settings.");
    }
    
    // Don't retry if model is not found (likely restricted access)
    if (errorMsg.includes('404') || errorMsg.includes('model not found')) {
      throw err; // Let the caller handle model fallback
    }

    if (retries > 0) {
      await new Promise(resolve => setTimeout(resolve, delay));
      return callWithRetry(fn, retries - 1, delay * 2);
    }
    throw err;
  }
}

export async function generateAIImage(prompt: string, aspectRatio: "1:1" | "4:3" | "16:9" = "16:9"): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("API_KEY_MISSING: The system could not find your Gemini API Key in the environment.");
  
  const ai = new GoogleGenAI({ apiKey });
  
  try {
    const result = await callWithRetry(async () => {
      // Use the standard stable image model
      return await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: `Professional web asset: ${prompt}. High quality, cinematic.` }],
        },
        config: { imageConfig: { aspectRatio } },
      });
    });

    const part = result.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
    if (part?.inlineData) {
      return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
    }
    throw new Error("No image data returned from AI.");
  } catch (err) {
    console.warn("Image generation failed, using high-quality fallback.");
    return `https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=1200&auto=format&fit=crop`;
  }
}

export async function generateWebsite(
  userInput: string,
  modelName: string = "gemini-3-flash-preview"
): Promise<WebsiteData> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("API_KEY_MISSING: No Gemini API key detected. Please set the API_KEY environment variable.");

  const ai = new GoogleGenAI({ apiKey });
  
  const runGeneration = async (modelId: string) => {
    const prompt = `COMMAND: Generate a premium landing page JSON for: "${userInput}".
    Return ONLY valid JSON.
    Structure: { config, groundedData, navigation, hero, features, about, contact, analytics }`;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            config: { type: Type.OBJECT, properties: { primaryColor: { type: Type.STRING }, businessName: { type: Type.STRING }, logoText: { type: Type.STRING }, layoutVariant: { type: Type.STRING }, aesthetic: { type: Type.STRING } }, required: ["primaryColor", "businessName", "layoutVariant", "aesthetic"] },
            hero: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, subtitle: { type: Type.STRING }, ctaText: { type: Type.STRING }, imageUrl: { type: Type.STRING } } },
            navigation: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { label: { type: Type.STRING }, href: { type: Type.STRING } } } },
            features: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, description: { type: Type.STRING }, icon: { type: Type.STRING } } } },
            about: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, content: { type: Type.STRING }, imageUrl: { type: Type.STRING } } },
            contact: { type: Type.OBJECT, properties: { address: { type: Type.STRING }, email: { type: Type.STRING }, phone: { type: Type.STRING } } },
            analytics: { type: Type.OBJECT, properties: { visitors: { type: Type.NUMBER }, conversionRate: { type: Type.STRING }, projections: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { month: { type: Type.STRING }, value: { type: Type.NUMBER } } } } } }
          },
          required: ["config", "hero", "navigation", "features", "about", "contact", "analytics"]
        }
      }
    });

    return JSON.parse(response.text || "{}");
  };

  try {
    // Attempt 1: Gemini 3 Flash (Latest)
    return await callWithRetry(() => runGeneration(modelName));
  } catch (err: any) {
    const msg = err?.message || "";
    // If Model not found, attempt 2: Gemini 2.0 Flash (Stable)
    if (msg.includes('404') || msg.includes('not found')) {
      console.warn("Gemini 3 not accessible, falling back to Gemini 2.0 Flash...");
      return await callWithRetry(() => runGeneration('gemini-2.0-flash'));
    }
    throw err;
  }
}
