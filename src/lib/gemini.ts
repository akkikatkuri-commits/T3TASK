import { GoogleGenAI } from "@google/genai";
import { Product } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getRecommendations(history: string[], products: Product[]) {
  try {
    const prompt = `
      You are an AI shopping assistant. Based on the user's browsing history: [${history.join(", ")}],
      recommend 2 products from the following catalog that they might like.
      Catalog: ${JSON.stringify(products.map(p => ({ id: p.id, name: p.name, category: p.category })))}
      
      Return ONLY a JSON array of product IDs.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    const result = JSON.parse(response.text || "[]");
    return result;
  } catch (error) {
    console.error("AI Recommendation Error:", error);
    return [];
  }
}
