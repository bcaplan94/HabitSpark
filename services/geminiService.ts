
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { Habit, ChatMessage } from "../types";

// Fix: Removed thinkingBudget: 0 as gemini-3-pro-preview requires thinking mode for deep analysis
export const getHabitCoachAdvice = async (habits: Habit[]) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Act as an elite high-performance coach. 
  Current Habits Data: ${JSON.stringify(habits)}. 

  Provide:
  1. A high-energy analysis of current focus.
  2. One insight on habit task roll-ups.
  3. One social accountability suggestion.
  
  Format with clear spacing and bullet points.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: { 
        // Allowing the model to decide thinking budget for best results
        // thinkingConfig: { thinkingBudget: 4000 } // Optional: specify a budget if needed
      }
    });
    return response.text;
  } catch (error) {
    console.error("Gemini coaching error:", error);
    return "Keep pushing boundaries. Your consistency is your competitive advantage.";
  }
};

// Fix: Standardized chat with gemini-3-pro-preview
export const chatWithCoach = async (message: string, habits: Habit[], history: ChatMessage[]) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const systemInstruction = `You are a high-performance coach. 
  The user is tracking these habits: ${JSON.stringify(habits)}. 
  Keep advice actionable, concise, and psychologically informed. 
  Refer to their specific habits and tasks when possible.`;

  const chat = ai.chats.create({
    model: 'gemini-3-pro-preview',
    config: { systemInstruction }
  });

  try {
    const response = await chat.sendMessage({ message });
    return response.text;
  } catch (error) {
    console.error("Gemini chat error:", error);
    return "I'm processing your request. Focus on your next small win while I recalibrate.";
  }
};

export const suggestNewHabits = async (currentHabits: Habit[]) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Based on: ${JSON.stringify(currentHabits)}, suggest 3 new parent habits with 2-3 tasks.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              category: { type: Type.STRING },
              tasks: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["name", "category", "tasks"]
          }
        }
      }
    });
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Gemini suggestion error:", error);
    return [];
  }
};
