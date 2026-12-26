import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req) {
  try {
    const { expenses } = await req.json();

    const list = expenses
      .map((e) => `- ${e.title}: ₹${e.amount}`)
      .join("\n");

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `Here are my recent expenses:\n${list}\n\nGive me a short, blunt 3-sentence breakdown of my spending habits and one practical way to save money. Keep it punchy.`,
    });

    return Response.json({ insight: response.text });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}