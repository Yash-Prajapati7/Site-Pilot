import { generateText } from 'ai';
import { buildSystemPrompt } from './promptBuilder.js';
import { JS_TYPES, AI_CONFIG, EMPTY_STRING } from '../config/constants.js';

/**
 * Call the Vercel AI SDK with configured AI model at configured reasoning level.
 * Stitches system prompt from template design rules, branding schema, and user prompt.
 *
 * @param {Object} options - Structured generation options for buildSystemPrompt
 * @returns {Promise<string>} Generated raw HTML
 */
export async function generateWithAISDK(options) {
  if (typeof options !== JS_TYPES.OBJECT || options === null) {
    throw new Error('generateWithAISDK requires a structured options object.');
  }

  const promptToModel = buildSystemPrompt(options);
  const isEdit = Boolean(options.previousHtml && options.previousHtml.length > 100);
  const turnsCount = Array.isArray(options.conversationHistory)
    ? options.conversationHistory.length
    : 0;

  console.log(`[AI_SDK] Mode: ${isEdit ? `INCREMENTAL_EDIT (${turnsCount} prior turns)` : 'INITIAL_CREATION'}`);
  console.log(`[AI_SDK] Calling AI model ${AI_CONFIG.MODEL} (${AI_CONFIG.PROVIDER}) with ${AI_CONFIG.REASONING} reasoning...`);
  const startTime = Date.now();
  try {
    const result = await generateText({
      model: AI_CONFIG.MODEL,
      prompt: promptToModel,
      reasoning: AI_CONFIG.REASONING,
    });

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`[AI_SDK] Model response received in ${elapsed}s`);

    let html = result.text || EMPTY_STRING;

    // Strip markdown code fences if output is wrapped
    html = html.replace(/^```html?\s*\n?/i, EMPTY_STRING).replace(/\n?```\s*$/i, EMPTY_STRING).trim();

    return html;
  } catch (err) {
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
    console.error(`[AI_SDK] [ERROR] Model call failed after ${elapsed}s: ${err.message}`);
    throw new Error(`AI SDK Error: ${err.message}`);
  }
}
