import { Router } from 'express';
import { callGemini } from '../services/geminiService.js';
import { tryApplyIntents } from '../services/intentProcessor.js';
import { reconcileLayout, layoutsEqual } from '../services/layoutSync.js';
import { validateLayout } from '../utils/jsonValidator.js';
import { inferFocusFromText } from '../utils/focusTracker.js';

const router = Router();

/** When true, use rules only if Gemini API/parse fails (not when Gemini succeeds). */
const RULES_FALLBACK_ON_ERROR =
  process.env.RULES_FALLBACK_ON_ERROR !== 'false';

async function tryRulesFallback(trimmed, layout, history, clientFocus) {
  const intent = tryApplyIntents(trimmed, layout, {
    history: history || [],
    lastFocus: clientFocus,
  });
  if (!intent.applied) return null;

  validateLayout(intent.updatedLayout);
  return {
    updatedLayout: intent.updatedLayout,
    explanation: `${intent.explanation} (rules fallback — Gemini unavailable or failed.)`,
    assistantMessage: intent.explanation,
    source: 'rules-fallback',
    lastFocus: intent.lastFocus,
  };
}

router.post('/', async (req, res) => {
  try {
    const { message, layout, history, lastFocus: clientFocus } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'message is required' });
    }

    if (!layout) {
      return res.status(400).json({ error: 'layout is required' });
    }

    validateLayout(layout);

    const trimmed = message.trim();

    // Primary path: Gemini LLM (main integration for layout reasoning)
    try {
      const { updatedLayout, explanation } = await callGemini({
        layout,
        message: trimmed,
        history: history || [],
        lastFocus: clientFocus,
      });

      const finalLayout = reconcileLayout(updatedLayout);
      validateLayout(finalLayout);

      const unchanged = layoutsEqual(layout, finalLayout);

      return res.json({
        updatedLayout: finalLayout,
        explanation: unchanged
          ? `${explanation || 'No layout changes detected.'} Try rephrasing or be more specific (e.g. "Convert to 9:16").`
          : explanation,
        assistantMessage: explanation,
        source: 'gemini',
        unchanged,
        lastFocus: inferFocusFromText(trimmed) || clientFocus || null,
      });
    } catch (geminiErr) {
      console.error('[POST /api/chat] Gemini error:', geminiErr.message);

      if (RULES_FALLBACK_ON_ERROR) {
        const fallback = await tryRulesFallback(
          trimmed,
          layout,
          history,
          clientFocus
        );
        if (fallback) {
          console.warn('[POST /api/chat] Using rules fallback after Gemini failure');
          return res.json(fallback);
        }
      }

      const status = geminiErr.message?.includes('GEMINI_API_KEY') ? 503 : 500;
      return res.status(status).json({
        error: geminiErr.message || 'Gemini failed to process layout request',
      });
    }
  } catch (err) {
    console.error('[POST /api/chat]', err.message);
    return res.status(500).json({
      error: err.message || 'Failed to process layout request',
    });
  }
});

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
    hasApiKey: Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here'
    ),
    mode: 'gemini-primary (rules fallback on API error only)',
  });
});

export default router;
