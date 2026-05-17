import axios from 'axios';
import { mockProcessMessage } from './mockLayoutAgent';
import { getArtboard } from './layoutHelpers';

const useMock = import.meta.env.VITE_MOCK_API === 'true';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 120000,
});

export async function sendChatMessage({ message, layout, history, lastFocus }) {
  if (useMock) {
    await new Promise((r) => setTimeout(r, 400));
    return mockProcessMessage(message, layout, { lastFocus, history });
  }

  try {
    const { data } = await api.post('/api/chat', {
      message,
      layout,
      history,
      lastFocus: lastFocus || undefined,
    });

    let explanation =
      data.explanation ?? data.assistantMessage ?? 'Layout updated.';
    if (data.unchanged) {
      explanation = `${explanation} (No JSON changes were applied — try a quick prompt below.)`;
    }

    return {
      updatedLayout: data.updatedLayout,
      explanation,
      source: data.source,
      lastFocus: data.lastFocus ?? null,
    };
  } catch (err) {
    const serverError = err.response?.data?.error;
    if (serverError) {
      throw new Error(serverError);
    }
    if (err.code === 'ECONNREFUSED' || err.message?.includes('Network Error')) {
      throw new Error(
        'Cannot reach the backend. Start the server: cd server && npm run dev'
      );
    }
    throw err;
  }
}

export function isMockMode() {
  return useMock;
}

/** Server-side PSD parse (optional; client can parse locally too). */
export async function parsePsdOnServer(file) {
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post('/api/psd/parse', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
  });
  return data;
}

/** Server-side PNG export (optional; client can export locally too). */
export async function exportPngOnServer(layout) {
  const { data } = await api.post(
    '/api/export/png',
    { layout },
    { responseType: 'blob', timeout: 120000 }
  );
  const { node: artboard } = getArtboard(layout);
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = `layout-${artboard.width}x${artboard.height}.png`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function checkBackendHealth() {
  if (useMock) {
    return { ok: true, mode: 'mock (client-only)' };
  }

  try {
    const { data } = await api.get('/api/chat/health', { timeout: 5000 });
    return data;
  } catch (err) {
    if (err.code === 'ECONNREFUSED' || err.message?.includes('Network Error')) {
      throw new Error('BACKEND_OFFLINE');
    }
    throw err;
  }
}
