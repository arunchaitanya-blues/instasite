import type { VercelRequest, VercelResponse } from "@vercel/node";
import { GoogleGenAI } from "@google/genai";

/**
 * Utility to execute API calls with exponential backoff retries
 */
async function callWithRetry<T>(
  fn: () => Promise<T>,
  retries = 2,
  delay = 2000
): Promise<T> {
  try {
    return await fn();
  } catch (err: any) {
    const errorMsg = err?.message || String(err);
    console.error("Gemini API Error details:", err);

    if (
      retries > 0 &&
      (errorMsg.includes("429") ||
        errorMsg.includes("500") ||
        errorMsg.includes("quota"))
    ) {
      await new Promise((r) => setTimeout(r, delay));
      return callWithRetry(fn, retries - 1, delay * 2);
    }

    throw err;
  }
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method !== "POST") {
    return res.status(405).send("Method not allowed");
  }

  try {
    const { userInput, modelName } = req.body;

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY as string
    });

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
          responseMimeType: "application/json"
        }
      });

      const text = response.text || "";
      const cleanJson = text
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();

      return JSON.parse(cleanJson);
    };

    try {
      const data = await callWithRetry(() =>
        runGeneration(modelName || "gemini-3-flash-preview")
      );

      return res.status(200).json(data);

    } catch (err: any) {

      const msg = err?.message || "";

      if (msg.includes("404") || msg.includes("not found")) {
        const data = await callWithRetry(() =>
          runGeneration("gemini-3-flash-preview")
        );
        return res.status(200).json(data);
      }

      throw err;
    }

  } catch (e: any) {
    console.error(e);
    return res.status(500).send(e.message || "Generation failed");
  }
}
