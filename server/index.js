import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import chatRoute from './routes/chat.js';
import psdRoute from './routes/psd.js';
import exportRoute from './routes/export.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/', (_req, res) => {
  res.json({
    name: 'Layout Agent API',
    endpoints: {
      chat: 'POST /api/chat',
      health: 'GET /api/chat/health',
      psdParse: 'POST /api/psd/parse',
      exportPng: 'POST /api/export/png',
    },
  });
});

app.use('/api/chat', chatRoute);
app.use('/api/psd', psdRoute);
app.use('/api/export', exportRoute);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const server = app.listen(PORT, () => {
  console.log(`Layout Agent server running on http://localhost:${PORT}`);
  console.log(`Gemini model: ${process.env.GEMINI_MODEL || 'gemini-2.0-flash'}`);
  if (
    !process.env.GEMINI_API_KEY ||
    process.env.GEMINI_API_KEY === 'your_gemini_api_key_here'
  ) {
    console.warn('Warning: Set GEMINI_API_KEY in server/.env');
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `\nPort ${PORT} is still in use.\n` +
        `  Run: npm run free-port\n` +
        `  Or:  npm run dev   (auto-frees the port first)\n`
    );
  } else {
    console.error(err);
  }
  process.exit(1);
});
