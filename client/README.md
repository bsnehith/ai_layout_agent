# Layout Agent — Frontend

Animated, responsive chat UI for editing design layout JSON.

## Run

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173

## Environment

Copy `.env.example` to `.env`:

| Variable | Description |
|----------|-------------|
| `VITE_MOCK_API` | `true` (default) — local mock transforms without backend |
| `VITE_MOCK_API` | `false` — calls `POST /api/chat` (proxied to port 3000) |

## Try these prompts

- Convert this design to 9:16
- Move the headline to the top
- Keep the product large
- Move the offer badge higher
- Make the headline smaller

## Stack

React 19 · Vite 8 · Tailwind CSS 4 · Framer Motion · Lucide React · Axios
