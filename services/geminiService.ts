import { GoogleGenAI, Type } from "@google/genai";
import { EducationalContent } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const fetchEarthFact = async (topic: string): Promise<EducationalContent> => {
  try {
    const prompt = `You are a holographic encyclopedia interface for a futuristic Earth museum. 
    Provide a concise, fascinating scientific fact or explanation about the Earth regarding: "${topic}".
    The tone should be educational but inspiring. Keep it under 80 words.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            content: { type: Type.STRING },
            category: { type: Type.STRING, enum: ['geology', 'atmosphere', 'ecology', 'general'] }
          },
          required: ['title', 'content', 'category']
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as EducationalContent;
    }
    
    throw new Error("No response text");
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      title: "Connection Lost",
      content: "Unable to retrieve planetary data from the archives. Please verify your connection uplink.",
      category: 'general'
    };
  }
};