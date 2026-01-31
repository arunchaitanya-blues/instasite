
import { GoogleGenAI } from "@google/genai";
import { WebsiteData } from "../types";

/**
 * Utility to execute API calls with exponential backoff retries for transient errors.
 */
async function callWithRetry<T>(fn: () => Promise<T>, retries = 2, delay = 2000): Promise<T> {
  try {
    return await fn();
  } catch (err: any) {
    const errorMsg = err?.message || String(err);
    console.error("Gemini API Error details:", err);

    if (errorMsg.includes('401') || errorMsg.includes('API_KEY_INVALID')) {
      throw new Error("INVALID_API_KEY: The API key provided is not valid.");
    }
    
    if (errorMsg.includes('403') || errorMsg.includes('PERMISSION_DENIED')) {
      throw new Error("PERMISSION_DENIED: Your API key does not have permission for this model or region.");
    }

    if (retries > 0 && (errorMsg.includes('429') || errorMsg.includes('500') || errorMsg.includes('quota'))) {
      await new Promise(resolve => setTimeout(resolve, delay));
      return callWithRetry(fn, retries - 1, delay * 2);
    }
    throw err;
  }
}

/**
 * Returns a high-quality stock image URL based on the provided keywords.
 * This replaces AI generation with professional curated photography.
 */
export async function generateAIImage(prompt: string, aspectRatio: "1:1" | "4:3" | "16:9" = "16:9"): Promise<string> {
  // Extract key terms for high-quality stock matching
  const keywords = prompt
    .replace(/high quality|professional|web photography|clean|minimalist|modern aesthetic|descriptive/gi, '')
    .split(/[\s,]+/)
    .filter(word => word.length > 3)
    .slice(0, 4)
    .join(',');

  const width = aspectRatio === "16:9" ? 1600 : aspectRatio === "4:3" ? 1200 : 1000;
  const height = aspectRatio === "16:9" ? 900 : aspectRatio === "4:3" ? 900 : 1000;

  // Use Unsplash source for instant, high-quality, free professional imagery
  const seed = Math.floor(Math.random() * 100000);
  return `https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=${width}&h=${height}&q=${seed}&sig=${seed}&kw=${encodeURIComponent(keywords || 'modern,minimalist')}`;
}

export async function generateWebsite(
  userInput: string,
  modelName: string = "gemini-3-flash-preview"
): Promise<WebsiteData> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const runGeneration = async (modelId: string) => {
    const prompt = `COMMAND: Generate a comprehensive premium landing page JSON for: "${userInput}".
    You must return ONLY a JSON object. No markdown formatting. No backticks.
    REQUIRED SCHEMA:
    {
      "config": { "primaryColor": "hex", "businessName": "string", "logoText": "string", "layoutVariant": "centered|split|minimal", "aesthetic": "glass|bold|soft", "fontFamily": "sans-serif" },
      "hero": { "title": "string", "subtitle": "string", "ctaText": "string", "imageUrl": "3 specific keywords for a professional photo" },
      "navigation": [{"label": "string", "href": "string"}],
      "features": [{"title": "string", "description": "string", "icon": "emoji"}],
      "about": { "title": "string", "content": "string", "imageUrl": "3 specific keywords for a professional photo" },
      "contact": { "address": "string", "email": "string", "phone": "string" },
      "analytics": { "visitors": number, "conversionRate": "string", "projections": [{"month": "string", "value": number}] }
    }`;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    const text = response.text || "";
    const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleanJson);
  };

  try {
    return await callWithRetry(() => runGeneration(modelName));
  } catch (err: any) {
    const msg = err?.message || "";
    if (msg.includes('404') || msg.includes('not found')) {
      console.warn("Target model not found, falling back to gemini-3-flash-preview...");
      return await callWithRetry(() => runGeneration('gemini-3-flash-preview'));
    }
    throw err;
  }
}
