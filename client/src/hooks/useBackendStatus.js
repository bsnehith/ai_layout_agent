import { useState, useEffect, useCallback } from 'react';
import { checkBackendHealth, isMockMode } from '../utils/api';

export function useBackendStatus() {
  const [status, setStatus] = useState('checking');
  const [health, setHealth] = useState(null);

  const refresh = useCallback(async () => {
    if (isMockMode()) {
      setStatus('mock');
      setHealth(null);
      return;
    }

    setStatus('checking');
    try {
      const data = await checkBackendHealth();
      setHealth(data);
      setStatus(data?.ok ? 'connected' : 'disconnected');
    } catch {
      setHealth(null);
      setStatus('disconnected');
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 12000);
    return () => clearInterval(id);
  }, [refresh]);

  return { status, health, refresh };
}
