# Approach Note

## Architecture

The app splits **UI** (React + Vite) from **reasoning** (Gemini on the server). The API key stays on the server. Each chat turn sends the full current layout JSON plus recent message history to `POST /api/chat`.

```
User → Chat UI → POST /api/chat → Gemini (primary) → validate → JSON + preview
                              ↘ rules fallback (only if Gemini API fails)
```

## LLM-first design (main integration)

**Every chat message calls Gemini first** (`server/services/geminiService.js`):

- Model from `GEMINI_MODEL` in `.env` (e.g. `gemini-2.0-flash`, `gemini-3.1-flash-lite`)
- System prompt with layout schema, semantic roles, and strict JSON output
- `responseMimeType: application/json` for structured responses
- Chat history (last turns) for follow-ups like “make it bigger”
- `lastFocus` hint for pronoun resolution

The response is always tagged `source: "gemini"` when the LLM succeeds.

**Rules** (`intentProcessor.js`) run **only as fallback** if Gemini throws (missing API key, network error, invalid JSON). That keeps the POC reliable in demos without hiding the LLM integration.

## LLM prompt

`server/prompts/systemPrompt.js` defines:

- Artboard vs child nodes and **dual coordinates** (absolute + normalized)
- Semantic roles (headline, product, badge, CTA)
- Requirement to **actually mutate** `updatedLayout` when the user requests an edit
- Strict JSON output: `{ explanation, updatedLayout }`

## JSON safety

1. Validate input layout (`jsonValidator.js`)
2. Parse output with fence-stripping fallback (`parseModelJson`)
3. Validate output layout before returning
4. `reconcileLayout()` syncs absolute coords from normalized values
5. Never mutate the client’s layout object in place

## Conversation context

- Frontend sends last **8 messages** + `lastFocus`
- Backend maps roles for Gemini (user/model alternation)
- UI shows **“Gemini LLM”** in the header after a successful chat turn

## Other features (no LLM)

- **PSD import** — `ag-psd` converts layers to layout JSON
- **PNG export** — canvas render at artboard resolution
- **Mock mode** (`VITE_MOCK_API=true`) — local rules only, for UI testing without an API key

## Trade-offs

| Choice | Why |
|--------|-----|
| Gemini primary | Matches assignment: LLM layout reasoning + JSON transformation |
| Rules on API failure only | App still works if Gemini is down |
| Full layout per request | Simple, reliable context |
| No PNG/PSD via LLM | Out of scope; deterministic tools |

## With more time

- Tool-calling: Gemini returns actions, server runs `layoutTransforms`
- Stream assistant replies
- Retry Gemini when output is unchanged
- Per-node JSON schema validation
