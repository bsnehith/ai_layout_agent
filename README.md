# Layout Agent

Chat-based AI layout editor for the **Compra AI Engineer Intern POC**. Edit ad layouts in natural language; the app updates design JSON and shows a live preview.

Reference: [Assignment brief](https://dour-blade-da4.notion.site/Compra-Assignment-Reference-Document-361573730b5a804aa76df3c680e6cae0)

## Tech stack

| Layer | Stack |
|-------|--------|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express |
| LLM | **Google Gemini (primary)** — every chat message |
| Fallback | Deterministic rules only if Gemini API fails |

## Prerequisites

- Node.js 18+
- [Gemini API key](https://aistudio.google.com/apikey)

## Setup

```bash
cd ai-layout-agent

# Install all
cd server && npm install && cd ../client && npm install && cd ..

# Optional: root helper to run both
npm install
```

### Environment

**`server/.env`**

```env
GEMINI_API_KEY=your_key_here
PORT=3000
GEMINI_MODEL=gemini-2.0-flash
```

**`client/.env`**

```env
VITE_MOCK_API=false
```

## Run

**Option A — one command (from project root):**

```bash
npm run dev
```

**Option B — two terminals:**

```bash
# Terminal 1 (auto-frees port 3000 before start)
cd server && npm run dev

# Terminal 2
cd client && npm run dev
```

Open **http://localhost:5173** (Vite proxies `/api` → `http://127.0.0.1:3000`).

## Example prompts

| Prompt | Behavior |
|--------|----------|
| Convert this design to 9:16 | Artboard → 1080×1920, children from `nx/ny/nw/nh` |
| Keep the product large | Scales product layer |
| Move the headline to the top | Moves headline toward top |
| Move the offer badge higher | Moves discount + circle up |
| Make the headline smaller | Reduces headline size |
| Change the headline color to red | Sets headline text color |
| Make the discount badge bigger | Scales badge elements |
| Center the product | Centers product horizontally |
| **Make it bigger** (follow-up) | Uses last edited element from chat |

## Import / Export

| Action | UI | How |
|--------|-----|-----|
| **Import PSD** | Import PSD button | Parses `.psd` → layout JSON (browser or `POST /api/psd/parse`) |
| **Export PNG** | Export PNG button | Renders current layout at full artboard resolution |

After PSD import you can still chat to edit the layout, then export PNG.

## API

| Method | Path | Body | Response |
|--------|------|------|----------|
| POST | `/api/chat` | `{ message, layout, history?, lastFocus? }` | `{ updatedLayout, explanation, source?, lastFocus? }` |
| POST | `/api/psd/parse` | `multipart/form-data` field `file` | `{ layout, meta }` |
| POST | `/api/export/png` | `{ layout }` | PNG image bytes |
| GET | `/api/chat/health` | — | `{ ok, model, hasApiKey, mode }` |

## Mock mode (no API key)

```env
# client/.env
VITE_MOCK_API=true
```

Uses local rule-based transforms only.

## Project structure

```
ai-layout-agent/
├── client/                 # React UI
│   src/components/         # Chat, JsonViewer, WireframePreview
│   src/hooks/              # useLayoutAgent, useBackendStatus
│   src/data/               # initialLayout.json (provided design)
├── server/
│   routes/chat.js          # Hybrid rules + Gemini
│   services/               # intentProcessor, layoutTransforms, geminiService
│   prompts/systemPrompt.js
├── README.md
└── APPROACH.md
```

## Assignment checklist

- [x] Chat interface with history
- [x] LLM integration (Gemini)
- [x] Layout reasoning (semantic roles + follow-ups)
- [x] JSON transformation with validation
- [x] Wireframe + live design preview
- [x] **PSD import** (`.psd` → layout JSON)
- [x] **PNG export** (layout JSON → downloadable PNG)
- [x] All required example prompts
- [x] README + APPROACH

## See also

Short design notes: [APPROACH.md](./APPROACH.md)
