import { GoogleGenAI } from "@google/genai";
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

    const systemInstruction = `You are an elite web designer and copywriter. 
    Generate a comprehensive, premium landing page JSON for a business. 
    Focus on high-conversion copy and professional aesthetic configurations.`;

    const prompt = `COMMAND: Generate a comprehensive premium landing page JSON for: "${userInput}".
    You must return ONLY a JSON object. No markdown formatting. No backticks.`;

    const response = await ai.models.generateContent({
      model: modelName || "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
      }
    });

    const text = response.text || "{}";
    const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsedData = JSON.parse(cleanJson);

    return res.status(200).json(parsedData);
  } catch (error: any) {
    console.error("Gemini Backend Error:", error);
    return res.status(500).json({ 
      error: error.message || "Failed to generate website content" 
    });
  }
}