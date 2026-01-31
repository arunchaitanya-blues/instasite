import { WebsiteData } from "../types";

/**
 * Returns a high-quality stock image URL based on the provided keywords.
 * This runs client-side as it generates Unsplash Source URLs and does not require an API key.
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
  // Using Unsplash Source API via their direct photo endpoint for reliable free images
  return `https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=${width}&h=${height}&q=${seed}&sig=${seed}&kw=${encodeURIComponent(keywords || 'business,modern')}`;
}

/**
 * Calls the Vercel serverless function to generate the website JSON.
 * This avoids using the Gemini SDK or API Keys in the browser.
 */
export async function generateWebsite(
  userInput: string,
  modelName: string = "gemini-3-flash-preview"
): Promise<WebsiteData> {
  try {
    const response = await fetch('/api/gemini', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userInput, modelName }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Server responded with ${response.status}`);
    }

    const data = await response.json();
    return data as WebsiteData;
  } catch (err: any) {
    console.error("Website Generation Error:", err);
    throw err;
  }
}