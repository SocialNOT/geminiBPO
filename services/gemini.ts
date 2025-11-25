import { GoogleGenAI, Type, Schema } from "@google/genai";
import { BPOAnalysis } from "../types";

const GEMINI_MODEL = 'gemini-2.5-flash-preview-09-2025';

// Schema definition for structured output
const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    qualityScore: {
      type: Type.NUMBER,
      description: "Overall score for the call out of 5.0.",
    },
    subScores: {
      type: Type.OBJECT,
      properties: {
        empathy: { type: Type.NUMBER, description: "Score out of 5.0 for empathy and soft skills." },
        compliance: { type: Type.NUMBER, description: "Score out of 5.0 for script adherence and compliance." },
        resolution: { type: Type.NUMBER, description: "Score out of 5.0 for effectiveness in resolving the issue." },
      },
      required: ["empathy", "compliance", "resolution"],
    },
    sentiment: {
      type: Type.STRING,
      enum: ["Positive", "Neutral", "Negative"],
      description: "The overall sentiment of the customer by the end of the call.",
    },
    callCategory: {
      type: Type.STRING,
      description: "The primary category of the call (e.g., Billing, Technical Support, Sales, Complaint).",
    },
    transcript: {
      type: Type.STRING,
      description: "The complete, verbatim transcription of the call, clearly separating Agent and Customer dialogue.",
    },
    summary: {
      type: Type.STRING,
      description: "A brief, objective summary of the customer's issue and the agent's resolution (or lack thereof).",
    },
    coachingPoints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Specific, actionable feedback points for the agent.",
    },
    suggestedNextAction: {
      type: Type.STRING,
      description: "The recommended BPO follow-up action (e.g., 'Mandatory Training', 'Peer Review').",
    },
  },
  required: ["qualityScore", "subScores", "sentiment", "callCategory", "transcript", "summary", "coachingPoints", "suggestedNextAction"],
};

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]); // Extract Base64
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
};

export const analyzeAudioCall = async (file: File): Promise<BPOAnalysis> => {
  // Strictly use process.env.API_KEY as per instructions
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing from environment.");
  }

  const ai = new GoogleGenAI({ apiKey });
  
  const base64Audio = await fileToBase64(file);
  const mimeType = file.type || 'audio/mpeg';

  const systemPrompt = `You are a world-class BPO Quality Assurance (QA) analyst. 
  Your task is to listen to the provided call audio, transcribe the conversation between the Agent and the Customer, 
  and evaluate the Agent's performance against standard quality metrics. 
  
  You must provide granular sub-scores for Empathy, Compliance, and Resolution.
  You must classify the call category and detect the final sentiment.`;

  const userPrompt = "Analyze this call recording for BPO quality assurance. Provide a comprehensive report including scores, transcript, summary, and coaching points.";

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: {
      role: 'user',
      parts: [
        { text: userPrompt },
        {
          inlineData: {
            mimeType: mimeType,
            data: base64Audio
          }
        }
      ]
    },
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
      responseSchema: analysisSchema,
      temperature: 0.1, 
    }
  });

  const text = response.text;
  if (!text) {
    throw new Error("No text response received from Gemini.");
  }

  return JSON.parse(text) as BPOAnalysis;
};