/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import OpenAI from 'openai';
import { config } from "../config";

// Initialize the OpenAI SDK
// The OpenAI SDK automatically appends '/chat/completions' to the baseURL for chat requests.
// We must ensure the baseURL provided in config does not strictly end with it, 
// otherwise the SDK might create a double path (e.g. /chat/completions/chat/completions).
const cleanBaseUrl = (url: string) => {
    let clean = url.trim();
    // Remove trailing slash
    if (clean.endsWith('/')) {
        clean = clean.slice(0, -1);
    }
    // Remove /chat/completions if present at the end
    return clean.replace(/\/chat\/completions$/, '');
};

const baseURL = cleanBaseUrl(config.aiBaseUrl);

console.log("[System] Initializing AI Service", {
    originalUrl: config.aiBaseUrl,
    derivedBaseUrl: baseURL,
    model: config.aiModel
});

const openai = new OpenAI({
  apiKey: config.apiKey,
  baseURL: baseURL,
  dangerouslyAllowBrowser: true // Allowed for this client-side demo application
});

export interface MathProblem {
  question: string;
  type: 'multiple-choice' | 'input';
  options?: string[];
  correctAnswer: string;
  hint: string;
  explanation: string;
}

/**
 * Checks if the AI API is reachable and working.
 */
export async function checkSystemStatus(): Promise<boolean> {
  try {
    const response = await openai.chat.completions.create({
      model: config.aiModel,
      messages: [{ role: 'user', content: '1+1' }],
      max_tokens: 10,
    });
    
    // As long as we get a choice back, the system is online.
    const isOnline = response.choices && response.choices.length > 0;
    if (isOnline) {
        console.log("[System] API Check Successful");
    } else {
        console.warn("[System] API Check returned empty choices");
    }
    return isOnline;
  } catch (error) {
    console.error("[System] API Status Check Failed:", error);
    return false;
  }
}

/**
 * Helper to parse JSON from AI response
 */
function parseAIJSON(content: string | null): MathProblem[] {
    if (!content) throw new Error("No content returned");
    // Clean code blocks if present (e.g. ```json ... ```)
    const cleaned = content.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    try {
        return JSON.parse(cleaned);
    } catch (e) {
        console.error("Failed to parse JSON:", cleaned);
        throw e;
    }
}

/**
 * Generates a Math Adventure based on a topic.
 */
export async function generateMathAdventure(topic: string, age: number = 7, language: 'EN' | 'TR' = 'EN'): Promise<MathProblem[]> {
  try {
    const langInstruction = language === 'TR' 
      ? "Output ALL text (question, options, hint, explanation) in Turkish language." 
      : "Output in English.";

    const prompt = `Create 6 fun, engaging math word problems for a ${age}-year-old student about "${topic}".
    Ensure the difficulty is appropriate for primary school.
    The theme should be Space Exploration.
    ${langInstruction}
    
    Return ONLY a JSON array.`;

    const response = await openai.chat.completions.create({
      model: config.aiModel,
      messages: [
        { 
            role: 'system', 
            content: `You are a fun and encouraging math teacher for kids. 
            You must output a valid JSON array of objects with this structure:
            [
              {
                "question": "string",
                "type": "multiple-choice",
                "options": ["string", "string", "string", "string"],
                "correctAnswer": "string",
                "hint": "string",
                "explanation": "string"
              }
            ]` 
        },
        { role: 'user', content: prompt }
      ],
      response_format: { type: "json_object" }
    });

    return parseAIJSON(response.choices[0].message.content);

  } catch (error) {
    console.error("Math Gen Error:", error);
    return getFallbackProblem(language);
  }
}

/**
 * Generates Multiplication Tricks.
 */
export async function generateMultiplicationTricks(language: 'EN' | 'TR' = 'EN'): Promise<MathProblem[]> {
  try {
    const langInstruction = language === 'TR' 
      ? "Output ALL text (question, options, hint, explanation) in Turkish language." 
      : "Output in English.";

    const prompt = `Create 6 math problems designed to TEACH multiplication memorization tricks to a 7-10 year old.
    Focus on explaining these specific tricks:
    1. The 9s trick.
    2. The 11s pattern.
    3. The 5s pattern.
    4. Doubling (x2) and Double-Double (x4).
    5. The "Magic Square" numbers (e.g. 8x8).

    For each problem:
    - question: Ask a multiplication question.
    - hint: EXPLAIN the trick explicitly.
    - explanation: Reinforce the trick.
    - options: 4 reasonable choices.
    - correctAnswer: The correct result.

    Theme: Math Magic School.
    ${langInstruction}
    Return ONLY a JSON array.`;

    const response = await openai.chat.completions.create({
      model: config.aiModel,
      messages: [
        { 
            role: 'system', 
            content: `You are a Math Magician teaching kids secrets of mental math.
            You must output a valid JSON array of objects with this structure:
            [
              {
                "question": "string",
                "type": "multiple-choice",
                "options": ["string", "string", "string", "string"],
                "correctAnswer": "string",
                "hint": "string",
                "explanation": "string"
              }
            ]` 
        },
        { role: 'user', content: prompt }
      ],
      response_format: { type: "json_object" }
    });

    return parseAIJSON(response.choices[0].message.content);

  } catch (error) {
    console.error("Tricks Gen Error:", error);
    return getFallbackTricks(language);
  }
}

/**
 * Generates Card Battle Levels.
 */
export async function generateCardBattleLevels(language: 'EN' | 'TR' = 'EN'): Promise<MathProblem[]> {
  try {
    const langInstruction = language === 'TR' 
      ? "Output ALL text (question, options, hint, explanation) in Turkish language." 
      : "Output in English.";

    const prompt = `Create 6 engaging math problems themed around a "Multiplication Card Battle" game for a 7-10 year old.
    The goal is to practice multiplication tables (0-12).
    
    Structure each problem as a turn in a card game:
    - question: Describe the card action concisely. (e.g., "CAST SPELL: Fireball! Power: 6. Multiplier: x3. Total Damage?").
    - hint: Provide the multiplication table sequence up to the answer.
    - explanation: Confirm the result in game terms.
    - options: 4 numerical choices.
    - correctAnswer: The correct result.
    
    Make the card names fun.
    ${langInstruction}
    Return ONLY a JSON array.`;

    const response = await openai.chat.completions.create({
      model: config.aiModel,
      messages: [
        { 
            role: 'system', 
            content: `You are a Game Master for a fantasy card game that uses Math.
            You must output a valid JSON array of objects with this structure:
            [
              {
                "question": "string",
                "type": "multiple-choice",
                "options": ["string", "string", "string", "string"],
                "correctAnswer": "string",
                "hint": "string",
                "explanation": "string"
              }
            ]` 
        },
        { role: 'user', content: prompt }
      ],
      response_format: { type: "json_object" }
    });

    return parseAIJSON(response.choices[0].message.content);

  } catch (error) {
    console.error("Cards Gen Error:", error);
    return getFallbackCards(language);
  }
}

// --- Fallbacks ---

function getFallbackProblem(language: 'EN' | 'TR'): MathProblem[] {
  if (language === 'TR') {
    return [{
     question: "Houston, bir sorunumuz var! Navigasyon bilgisayarı bozuldu. 5 + 5 kaçtır?",
     type: "multiple-choice",
     options: ["9", "10", "11", "55"],
     correctAnswer: "10",
     hint: "Parmaklarını say!",
     explanation: "Harika iş! 5 artı 5, 10 eder."
   }];
 }
 return [{
   question: "Houston, we have a problem! The navigation computer is down. What is 5 + 5?",
   type: "multiple-choice",
   options: ["9", "10", "11", "55"],
   correctAnswer: "10",
   hint: "Count your fingers!",
   explanation: "Great job! 5 plus 5 equals 10."
 }];
}

function getFallbackTricks(language: 'EN' | 'TR'): MathProblem[] {
  if (language === 'TR') {
    return [{
     question: "9'lar sihirbazlığını kullanalım! 9 x 4 kaçtır?",
     type: "multiple-choice",
     options: ["36", "45", "28", "32"],
     correctAnswer: "36",
     hint: "10 parmağını kaldır. 4. parmağını indir. Solda 3, sağda 6 parmak kaldı!",
     explanation: "Sihir gibi! Solda 3 ve sağda 6, 36 eder."
   }];
 }
 return [{
   question: "Let's use the 9s magic trick! What is 9 x 4?",
   type: "multiple-choice",
   options: ["36", "45", "28", "32"],
   correctAnswer: "36",
   hint: "Hold up 10 fingers. Put down the 4th finger. You have 3 on the left and 6 on the right!",
   explanation: "Magic! 3 on the left and 6 on the right makes 36."
 }];
}

function getFallbackCards(language: 'EN' | 'TR'): MathProblem[] {
  if (language === 'TR') {
    return [{
     question: "KART ÇEKİLDİ: Şövalye (Güç 8). GÜÇLENDİRME: Üçlü Vuruş (x3). Toplam Güç?",
     type: "multiple-choice",
     options: ["24", "16", "11", "21"],
     correctAnswer: "24",
     hint: "8 x 1 = 8\n8 x 2 = 16\n8 x 3 = ?",
     explanation: "Tam isabet! 24 hasar verildi!"
   }];
 }
 return [{
   question: "CARD DRAWN: Knight (Power 8). BUFF: Triple Strike (x3). Total Power?",
   type: "multiple-choice",
   options: ["24", "16", "11", "21"],
   correctAnswer: "24",
   hint: "8 x 1 = 8\n8 x 2 = 16\n8 x 3 = ?",
   explanation: "Direct hit! 24 points of damage!"
 }];
}
