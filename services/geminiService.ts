import { WebsiteData } from "../types";

/**
 * Returns a high-quality stock image URL based on the provided keywords.
 * This replaces AI generation with professional curated photography.
 */
export async function generateAIImage(
  prompt: string,
  aspectRatio: "1:1" | "4:3" | "16:9" = "16:9"
): Promise<string> {

  const keywords = prompt
    .replace(
      /high quality|professional|web photography|clean|minimalist|modern aesthetic|descriptive/gi,
      ""
    )
    .split(/[\s,]+/)
    .filter(word => word.length > 3)
    .slice(0, 4)
    .join(",");

  const width = aspectRatio === "16:9" ? 1600 : aspectRatio === "4:3" ? 1200 : 1000;
  const height = aspectRatio === "16:9" ? 900 : aspectRatio === "4:3" ? 900 : 1000;

  const seed = Math.floor(Math.random() * 100000);

  return `https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=${width}&h=${height}&q=${seed}&sig=${seed}&kw=${encodeURIComponent(
    keywords || "modern,minimalist"
  )}`;
}

export async function generateWebsite(
  userInput: string,
  modelName: string = "gemini-3-flash-preview"
): Promise<WebsiteData> {

  const res = await fetch("/api/gemini", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      userInput,
      modelName
    })
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(err);
  }

  return res.json();
}
