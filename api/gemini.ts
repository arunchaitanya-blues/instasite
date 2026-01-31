async function callWithRetry<T>(
  fn: () => Promise<T>,
  retries = 3,
  delay = 800
): Promise<T> {

  try {
    return await fn();
  } catch (e: any) {

    const msg = e?.message || "";

    // Gemini overload / temporary failure
    if (
      retries > 0 &&
      (msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("overloaded"))
    ) {
      await new Promise(r => setTimeout(r, delay));
      return callWithRetry(fn, retries - 1, delay * 2);
    }

    throw e;
  }
}

export const config = {
  runtime: "nodejs"
};

import { GoogleGenAI } from "@google/genai";
import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { userInput, modelName } = req.body;

  if (!process.env.GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY is not set in environment variables");
    return res.status(500).json({ error: 'Server configuration error' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    // Moved prompt logic from frontend to backend for security and consistency
    const prompt = `COMMAND: Generate a comprehensive premium landing page JSON for: "${userInput}".
    You must return ONLY a JSON object. No markdown formatting. No backticks.
    REQUIRED SCHEMA:
    {
      "config": { "primaryColor": "hex", "businessName": "string", "logoText": "string", "layoutVariant": "centered|split|minimal|reverse-split|glass-hero", "aesthetic": "glass|bold|soft", "fontFamily": "sans-serif" },
      "hero": { "title": "string", "subtitle": "string", "ctaText": "string", "imageUrl": "3 specific keywords for a professional photo" },
      "navigation": [{"label": "string", "href": "string"}],
      "features": [{"title": "string", "description": "string", "icon": "emoji"}],
      "about": { "title": "string", "content": "string", "imageUrl": "3 specific keywords for a professional photo" },
      "testimonials": [{"name": "string", "role": "string", "quote": "string", "avatar": "person face profile"}],
      "contact": { "address": "string", "email": "string", "phone": "string" },
      "footer": { "tagline": "string" },
      "analytics": { "visitors": number, "conversionRate": "string", "projections": [{"month": "string", "value": number}] }
    }`;

    const response = await ai.models.generateContent({
      model: modelName || "gemini-1.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    const text = response.text || "";
    const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    // Parse JSON to ensure it's valid before returning
    const parsedData = JSON.parse(cleanJson);

    return res.status(200).json(parsedData);
  } catch (error: any) {
    console.error("Gemini Backend Error:", error);
    // Return a generic error to client, log specific error on server
    return res.status(500).json({ 
      error: error.message || "Failed to generate website content" 
    });
  }
}
