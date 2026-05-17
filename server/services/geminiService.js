import { GoogleGenerativeAI } from '@google/generative-ai';
import { buildSystemPrompt } from '../prompts/systemPrompt.js';
import { validateLayout } from '../utils/jsonValidator.js';
import { reconcileLayout } from './layoutSync.js';

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error(
      'GEMINI_API_KEY is missing. Add your key to server/.env — get one at https://aistudio.google.com/apikey'
    );
  }
  return new GoogleGenerativeAI(apiKey);
}

/**
 * Extract JSON object from model text (handles optional ```json fences).
 */
export function parseModelJson(text) {
  if (!text || typeof text !== 'string') {
    throw new Error('Empty model response');
  }

  let cleaned = text.trim();

  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('No JSON object found in model response');
  }

  cleaned = cleaned.slice(start, end + 1);
  return JSON.parse(cleaned);
}

/**
 * Gemini chat history must:
 * - Start with role "user" (not "model")
 * - Alternate user / model
 */
function mapHistoryToGemini(history, currentMessage) {
  if (!Array.isArray(history)) return [];

  const trimmedCurrent = currentMessage?.trim();

  let mapped = history
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant'))
    .filter(
      (m) =>
        !(
          m.role === 'user' &&
          trimmedCurrent &&
          m.content?.trim() === trimmedCurrent
        )
    )
    .slice(-10)
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content || '') }],
    }));

  // Drop leading model messages (e.g. UI welcome message)
  while (mapped.length > 0 && mapped[0].role === 'model') {
    mapped.shift();
  }

  // Normalize: merge consecutive same-role turns, keep valid alternation
  const normalized = [];
  for (const msg of mapped) {
    if (msg.role === 'user' && normalized.length === 0) {
      normalized.push(msg);
      continue;
    }
    if (normalized.length === 0) continue;

    const last = normalized[normalized.length - 1];
    if (last.role === msg.role) {
      last.parts[0].text += `\n${msg.parts[0].text}`;
    } else {
      normalized.push(msg);
    }
  }

  // sendMessage() adds the new user turn — history must end with model if non-empty
  if (normalized.length > 0 && normalized[normalized.length - 1].role === 'user') {
    normalized.pop();
  }

  return normalized;
}

export async function callGemini({ layout, message, history, lastFocus }) {
  const modelName = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  console.log(`[Gemini] Processing: "${message.slice(0, 60)}${message.length > 60 ? '…' : ''}" (model: ${modelName})`);

  const genAI = getClient();
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 8192,
      responseMimeType: 'application/json',
    },
  });

  const systemPrompt = buildSystemPrompt(layout, { lastFocus });
  const geminiHistory = mapHistoryToGemini(history, message);

  const chat = model.startChat({
    history: geminiHistory,
    systemInstruction: {
      parts: [{ text: systemPrompt }],
    },
  });

  const result = await chat.sendMessage(message);
  const text = result.response.text();

  const parsed = parseModelJson(text);

  if (!parsed.updatedLayout) {
    throw new Error('Model response missing updatedLayout');
  }

  validateLayout(parsed.updatedLayout);

  return {
    updatedLayout: reconcileLayout(parsed.updatedLayout),
    explanation:
      parsed.explanation ||
      parsed.assistantMessage ||
      'Layout updated successfully.',
  };
}
