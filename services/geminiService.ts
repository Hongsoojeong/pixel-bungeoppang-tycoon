import { GoogleGenAI } from "@google/genai";
import { GameStats } from '../types';

export const generateDailyReport = async (stats: GameStats): Promise<string> => {
  if (!process.env.API_KEY) {
    return "API Key missing. Great job today though!";
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const prompt = `
      You are the "Bungeoppang Boss", a tough but fair owner of a street food stall.
      The player has just finished a day of work.
      
      Stats:
      - Money Earned: ${stats.money} KRW
      - Customers Served: ${stats.servedCustomers}
      - Burnt Fish: ${stats.burntFish}
      - Perfect Fish: ${stats.perfectFish}
      
      Write a short, funny, pixel-game style evaluation of their performance. 
      If they burnt too many, scold them. If they made a lot of money, praise them.
      Keep it under 3 sentences. Use a retro vibe.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Report generation failed.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "The fax machine is broken... but you did good work today.";
  }
};