import { GoogleGenAI, Type } from "@google/genai";
import { GradingResult, QUESTIONS, RUBRIC } from "../types";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

export async function gradeStudentWork(studentText: string): Promise<GradingResult> {
  if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing. Please configure it in the Secrets panel.");
  }

  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  const model = "gemini-3.1-pro-preview";
  
  const systemInstruction = `
    You are an expert teacher grading student answers for a subjective test about the environment (Alam Sekitar).
    
    RUBRIC:
    ${JSON.stringify(RUBRIC, null, 2)}
    
    QUESTIONS AND SAMPLE ANSWERS (SKEMA):
    ${JSON.stringify(QUESTIONS, null, 2)}
    
    INSTRUCTIONS:
    1. Analyze the student's text. It might be a single block of text or numbered answers.
    2. For each of the 5 questions, identify the student's answer and grade it based on the rubric.
    3. Provide a score (0-4), the corresponding 'tahap' (Cemerlang, Baik, etc.), and a brief feedback in simple Malay.
    4. Calculate the total score.
    5. Provide an overall summary of the student's performance.
    
    OUTPUT FORMAT:
    Return a JSON object matching the GradingResult interface. Ensure the output is valid JSON.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ role: "user", parts: [{ text: `Student's Answer:\n${studentText}` }] }],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            totalScore: { type: Type.NUMBER },
            maxScore: { type: Type.NUMBER },
            overallSummary: { type: Type.STRING },
            feedbacks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  questionId: { type: Type.NUMBER },
                  score: { type: Type.NUMBER },
                  tahap: { type: Type.STRING },
                  feedback: { type: Type.STRING },
                  studentAnswer: { type: Type.STRING }
                },
                required: ["questionId", "score", "tahap", "feedback", "studentAnswer"]
              }
            }
          },
          required: ["totalScore", "maxScore", "overallSummary", "feedbacks"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("AI returned an empty response.");
    }

    const result = JSON.parse(text);
    return result as GradingResult;
  } catch (error) {
    console.error("Gemini Grading Error:", error);
    throw error;
  }
}
