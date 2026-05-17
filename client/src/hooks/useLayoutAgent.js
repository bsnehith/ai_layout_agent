import { useState, useCallback } from 'react';
import initialLayout from '../data/initialLayout.json';
import { sendChatMessage } from '../utils/api';

export function useLayoutAgent() {
  const [layout, setLayout] = useState(initialLayout);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hi! I reshape layouts using Gemini. Try “Convert this design to 9:16” or tap a suggestion below.',
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [lastFocus, setLastFocus] = useState(null);
  const [lastSource, setLastSource] = useState(null);

  const sendMessage = useCallback(
    async (text) => {
      const trimmed = text.trim();
      if (!trimmed || loading) return;

      const userMsg = { role: 'user', content: trimmed };
      setMessages((prev) => [...prev, userMsg]);
      setLoading(true);

      try {
        // Only send real conversation turns (skip UI-only welcome message)
        const history = [...messages, userMsg]
          .filter((m) => m.role === 'user' || m.role === 'assistant')
          .filter(
            (m, i, arr) =>
              !(m.role === 'assistant' && i === 0 && arr.length > 1)
          )
          .slice(-8)
          .map(({ role, content }) => ({ role, content }));

        const {
          updatedLayout,
          explanation,
          lastFocus: nextFocus,
          source,
        } = await sendChatMessage({
          message: trimmed,
          layout,
          history,
          lastFocus,
        });

        setLayout(updatedLayout);
        setLastUpdated(new Date());
        setLastSource(source || 'gemini');
        if (nextFocus) setLastFocus(nextFocus);

        const sourceNote =
          source === 'gemini'
            ? ''
            : source === 'rules-fallback'
              ? '\n\n_(Used rules fallback because Gemini was unavailable.)_'
              : '';

        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: explanation + sourceNote },
        ]);
      } catch (err) {
        const msg =
          err.response?.data?.error ||
          err.message ||
          'Something went wrong. Check the server and try again.';
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: `Sorry — ${msg}` },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [layout, messages, loading, lastFocus]
  );

  const resetLayout = useCallback(() => {
    setLayout(structuredClone(initialLayout));
    setLastFocus(null);
    setLastUpdated(new Date());
    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        content: 'Layout reset to the original design.',
      },
    ]);
  }, []);

  const loadLayout = useCallback((newLayout) => {
    setLayout(structuredClone(newLayout));
    setLastFocus(null);
    setLastUpdated(new Date());
  }, []);

  const notify = useCallback((content, isError = false) => {
    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        content: isError ? `Sorry — ${content}` : content,
      },
    ]);
  }, []);

  return {
    layout,
    messages,
    loading,
    lastUpdated,
    lastFocus,
    lastSource,
    sendMessage,
    resetLayout,
    loadLayout,
    notify,
  };
}
