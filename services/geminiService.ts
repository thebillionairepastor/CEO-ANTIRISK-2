
import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { SYSTEM_INSTRUCTION_ADVISOR, SYSTEM_INSTRUCTION_TRAINER, SYSTEM_INSTRUCTION_WEEKLY_TIP } from "../constants";
import { ChatMessage, StoredReport, KnowledgeDocument, WeeklyTip } from "../types";

/**
 * Shared instance helper to ensure the most up-to-date API key is used.
 */
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Streaming Advisor response for "ChatGPT-like" real-time feedback.
 */
export async function* streamAdvisorResponse(
  history: ChatMessage[], 
  currentMessage: string,
  knowledgeBase: KnowledgeDocument[] = []
) {
  const ai = getAI();
  const conversationContext = history.map(h => `${h.role.toUpperCase()}: ${h.text}`).join('\n');
  const fullPrompt = `INTERNAL KNOWLEDGE VAULT: ${JSON.stringify(knowledgeBase)}\n\nEXECUTIVE HISTORY:\n${conversationContext}\n\nCEO QUERY: ${currentMessage}`;

  try {
    const stream = await ai.models.generateContentStream({
      model: 'gemini-3-flash-preview',
      contents: fullPrompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_ADVISOR,
        thinkingConfig: { thinkingBudget: 0 } // Disable thinking for maximum speed
      }
    });

    for await (const chunk of stream) {
      if (chunk.text) {
        yield chunk.text;
      }
    }
  } catch (error) {
    console.error("Advisor Streaming Error:", error);
    yield "Error connecting to Intelligence Vault. Check connectivity.";
  }
}

/**
 * Dynamic Topic Suggestion Engine
 */
export const fetchTopicSuggestions = async (query: string): Promise<string[]> => {
  const ai = getAI();
  try {
    const prompt = `Act as the index for an Endless Physical Security Training Database. 
    Based on the input "${query}", provide 5 short, keyword-rich security training titles.
    Return ONLY a JSON array of strings.`;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        },
        thinkingConfig: { thinkingBudget: 0 }
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Topic Suggestion Error:", error);
    return [];
  }
};

/**
 * High-Definition Image Generation for Training Guides.
 */
export const generateTrainingImage = async (description: string): Promise<string | null> => {
  const ai = getAI();
  try {
    const prompt = `PHOTOREALISTIC 8K ULTRA-HD SECURITY TRAINING PHOTOGRAPH. 
    SCENE: ${description}. 
    STYLE: Professional instructional photography, sharp focus, cinematic lighting, realistic textures.
    DETAILS: Professional security guard in clean AntiRisk branded uniform. High instructional value.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      }
    });

    const candidate = response.candidates?.[0];
    if (candidate?.content?.parts) {
      for (const part of candidate.content.parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  } catch (error: any) {
    console.error("Image Generation Error:", error);
    
    if (error?.message?.toLowerCase().includes("quota") || 
        error?.message?.toLowerCase().includes("429") ||
        error?.message?.includes("Requested entity was not found")) {
      window.dispatchEvent(new CustomEvent('gemini-api-error', { 
        detail: { message: "Quota exceeded or API error. Re-selecting key may resolve." } 
      }));
    }
    
    return null;
  }
};

/**
 * Training Module Generator.
 */
export const generateTrainingModule = async (topic: string, week: number = 1, role: string = "All Roles"): Promise<{ text: string; sources?: Array<{ title: string; url: string }> }> => {
  const ai = getAI();
  try {
    const level = week === 1 ? "Foundation" : week === 2 ? "Application" : "Strategic Mastery";
    
    const prompt = `COMMAND: Generate a Week ${week} (${level}) Pictorial Training Module.
    TOPIC: "${topic}"
    PRIMARY ROLE: ${role}
    
    CRITICAL INSTRUCTION: Your "Visual Guide" prompts must be EXTREMELY specific and descriptive. 
    Paired visuals MUST add clarity and pictorial meaning to the directive text.`;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_TRAINER,
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingBudget: 0 }
      }
    });

    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
      ?.filter((chunk: any) => chunk.web?.uri)
      .map((chunk: any) => ({
        title: chunk.web.title,
        url: chunk.web.uri
      })) || [];

    return { 
      text: response.text || "Failed to generate training content.",
      sources: sources.length > 0 ? sources : undefined
    };
  } catch (error: any) {
    console.error("Training Gen Error:", error);
    if (error?.message?.toLowerCase().includes("quota")) {
      window.dispatchEvent(new CustomEvent('gemini-api-error', { detail: { message: "Quota exceeded." } }));
    }
    return { text: "Error generating training content due to API quota limits." };
  }
};

export const generateAdvisorResponse = async (
  history: ChatMessage[], 
  currentMessage: string,
  knowledgeBase: KnowledgeDocument[] = []
): Promise<{ text: string }> => {
  const ai = getAI();
  try {
    const conversationContext = history.map(h => `${h.role.toUpperCase()}: ${h.text}`).join('\n');
    const fullPrompt = `INTERNAL KNOWLEDGE: ${JSON.stringify(knowledgeBase)}\n\nHISTORY:\n${conversationContext}\n\nUSER: ${currentMessage}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: fullPrompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_ADVISOR,
        thinkingConfig: { thinkingBudget: 0 }
      }
    });

    return { text: response.text || "Consultation timed out." };
  } catch (error) {
    return { text: "Trouble connecting to knowledge vault or quota exceeded." };
  }
};

export const fetchBestPractices = async (topic?: string): Promise<{ text: string; sources?: Array<{ title: string; url: string }> }> => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Intelligence brief: ${topic || 'Physical Security Trends 2025'}`,
      config: { tools: [{ googleSearch: {} }], thinkingConfig: { thinkingBudget: 0 } },
    });

    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
      ?.filter((chunk: any) => chunk.web?.uri)
      .map((chunk: any) => ({
        title: chunk.web.title,
        url: chunk.web.uri
      })) || [];

    return { 
      text: response.text || "No intelligence found.",
      sources: sources.length > 0 ? sources : undefined
    };
  } catch (error) {
    return { text: "Intelligence hub unreachable." };
  }
};

export const getTrainingSuggestions = async (recentReports: StoredReport[]): Promise<string[]> => {
  const ai = getAI();
  try {
    const context = recentReports.map(r => r.content).join('\n');
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Suggest 3 training titles based on incidents:\n${context}\nReturn strings separated by |||`,
      config: { thinkingConfig: { thinkingBudget: 0 } }
    });
    return (response.text || "").split('|||').map(t => t.trim());
  } catch (error) {
    return ["Access Protocol", "Incident Reporting", "Patrol Integrity"];
  }
};

export const generateWeeklyTip = async (previousTips: WeeklyTip[]): Promise<string> => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: "Generate a new Weekly Strategic Focus tip.",
      config: { systemInstruction: SYSTEM_INSTRUCTION_WEEKLY_TIP, thinkingConfig: { thinkingBudget: 0 } }
    });
    return response.text || "Stay vigilant.";
  } catch (error) {
    return "Maintain post integrity.";
  }
};

export const analyzeReport = async (reportText: string, context: StoredReport[] = []): Promise<string> => {
  const ai = getAI();
  try {
    const contextStr = context.length > 0 ? `\n\nContext from previous reports:\n${context.map(r => r.content).join('\n')}` : '';
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analyze this security report and provide tactical recommendations: ${reportText}${contextStr}`,
      config: { thinkingConfig: { thinkingBudget: 0 } }
    });
    return response.text || "Analysis complete.";
  } catch (error) {
    return "Error in analysis.";
  }
};

export const analyzePatrolEffectiveness = async (reports: StoredReport[], knowledgeBase: KnowledgeDocument[] = []): Promise<string> => {
  const ai = getAI();
  try {
    const context = reports.map(r => r.content).join('\n');
    const kbContext = knowledgeBase.length > 0 ? `\n\nKnowledge base policies:\n${knowledgeBase.map(k => k.content).join('\n')}` : '';
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Evaluate patrol effectiveness based on site data and incident patterns:\n${context}${kbContext}`,
      config: { thinkingConfig: { thinkingBudget: 0 } }
    });
    return response.text || "Strategic evaluation complete.";
  } catch (error) {
    return "Error generating strategy.";
  }
};
