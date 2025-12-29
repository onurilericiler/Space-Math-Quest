import OpenAI from 'openai';
import { config } from "../config";

const cleanBaseUrl = (url: string) => {
    let clean = url.trim();
    if (clean.endsWith('/')) {
        clean = clean.slice(0, -1);
    }
    return clean.replace(/\/chat\/completions$/, '');
};

const baseURL = cleanBaseUrl(config.aiBaseUrl);

// NOTE: dangerouslyAllowBrowser is required for web/testing.
// In production, API calls should go through a backend server to protect credentials.
const openai = new OpenAI({
  apiKey: config.apiKey,
  baseURL: baseURL,
  dangerouslyAllowBrowser: true
});

export interface MathProblem {
  question: string;
  type: 'multiple-choice' | 'input';
  options?: string[];
  correctAnswer: string;
  hint: string;
  explanation: string;
}

export async function checkSystemStatus(): Promise<boolean> {
  try {
    const response = await openai.chat.completions.create({
      model: config.aiModel,
      messages: [{ role: 'user', content: '1+1' }],
      max_tokens: 10,
    });
    return (response.choices && response.choices.length > 0) || false;
  } catch (error) {
    console.log("[System] API Status Check Failed:", error);
    return false;
  }
}

function parseAIJSON(content: string | null): MathProblem[] {
    if (!content) throw new Error("No content returned");
    const cleaned = content.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    try {
        return JSON.parse(cleaned);
    } catch (e) {
        console.log("Failed to parse JSON:", cleaned);
        throw e;
    }
}

export async function generateMathAdventure(topic: string, age: number = 7, language: 'EN' | 'TR' = 'EN'): Promise<MathProblem[]> {
  try {
    const langInstruction = language === 'TR' 
      ? "Output ALL text (question, options, hint, explanation) in Turkish language." 
      : "Output in English.";

    const prompt = `Create 6 fun, engaging math word problems for a ${age}-year-old student about "${topic}".
    The theme should be Space Exploration.
    ${langInstruction}
    Return ONLY a JSON array.`;

    const response = await openai.chat.completions.create({
      model: config.aiModel,
      messages: [
        { 
            role: 'system', 
            content: `You are a math teacher. Output valid JSON array:
            [{"question": "string", "type": "multiple-choice", "options": ["string"], "correctAnswer": "string", "hint": "string", "explanation": "string"}]` 
        },
        { role: 'user', content: prompt }
      ],
      response_format: { type: "json_object" }
    });

    return parseAIJSON(response.choices[0].message.content);

  } catch (error) {
    return getFallbackProblem(language);
  }
}

export async function generateMultiplicationTricks(language: 'EN' | 'TR' = 'EN'): Promise<MathProblem[]> {
  try {
    const langInstruction = language === 'TR' ? "Output in Turkish." : "Output in English.";
    const prompt = `Create 6 math problems to TEACH multiplication tricks (9s, 11s, 5s, doubling).
    Theme: Math Magic. ${langInstruction} Return ONLY a JSON array.`;

    const response = await openai.chat.completions.create({
      model: config.aiModel,
      messages: [
        { role: 'system', content: `Output valid JSON array: [{"question": "string", "type": "multiple-choice", "options": ["string"], "correctAnswer": "string", "hint": "string", "explanation": "string"}]` },
        { role: 'user', content: prompt }
      ],
      response_format: { type: "json_object" }
    });

    return parseAIJSON(response.choices[0].message.content);

  } catch (error) {
    return getFallbackTricks(language);
  }
}

export async function generateCardBattleLevels(language: 'EN' | 'TR' = 'EN'): Promise<MathProblem[]> {
  try {
    const langInstruction = language === 'TR' ? "Output in Turkish." : "Output in English.";
    const prompt = `Create 6 math problems themed around a "Multiplication Card Battle".
    ${langInstruction} Return ONLY a JSON array.`;

    const response = await openai.chat.completions.create({
      model: config.aiModel,
      messages: [
        { role: 'system', content: `Output valid JSON array: [{"question": "string", "type": "multiple-choice", "options": ["string"], "correctAnswer": "string", "hint": "string", "explanation": "string"}]` },
        { role: 'user', content: prompt }
      ],
      response_format: { type: "json_object" }
    });

    return parseAIJSON(response.choices[0].message.content);

  } catch (error) {
    return getFallbackCards(language);
  }
}

function getFallbackProblem(language: 'EN' | 'TR'): MathProblem[] {
  if (language === 'TR') {
    return [{
     question: "Navigasyon arızalı! 5 + 5 kaçtır?",
     type: "multiple-choice",
     options: ["9", "10", "11", "55"],
     correctAnswer: "10",
     hint: "Parmaklarını say!",
     explanation: "5 + 5 = 10."
   }];
 }
 return [{
   question: "Navigation failure! What is 5 + 5?",
   type: "multiple-choice",
   options: ["9", "10", "11", "55"],
   correctAnswer: "10",
   hint: "Count fingers!",
   explanation: "5 + 5 = 10."
 }];
}

function getFallbackTricks(language: 'EN' | 'TR'): MathProblem[] {
    return getFallbackProblem(language); // Simplified fallback for mobile demo
}

function getFallbackCards(language: 'EN' | 'TR'): MathProblem[] {
    return getFallbackProblem(language); // Simplified fallback for mobile demo
}