import { Layers, RotateCcw, Sparkles, Wifi, WifiOff, Loader2 } from 'lucide-react';
import { isMockMode } from '../utils/api';

export default function Header({
  onReset,
  lastUpdated,
  backendStatus,
  lastSource,
  backendHealth,
}) {
  const mock = isMockMode();
  const connected = backendStatus === 'connected';
  const disconnected = backendStatus === 'disconnected';
  const checking = backendStatus === 'checking';
  const geminiReady = connected && backendHealth?.hasApiKey;
  const geminiMissingKey = connected && backendHealth && !backendHealth.hasApiKey;

  return (
    <header className="app-header">
      <div className="app-header__inner">
        <div className="app-brand">
          <div className="app-brand__logo">
            <Layers size={20} color="#fff" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <h1 className="app-brand__title">Layout Agent</h1>
            <p className="app-brand__subtitle">AI-powered layout editor</p>
          </div>
        </div>

        <div className="app-header__actions">
          {mock ? (
            <span
              className="badge"
              style={{
                borderColor: 'rgb(234 179 8 / 0.4)',
                background: 'rgb(234 179 8 / 0.12)',
                color: '#fde047',
              }}
            >
              <Sparkles size={12} />
              Mock only — no Gemini
            </span>
          ) : checking ? (
            <span className="badge">
              <Loader2 size={12} className="animate-spin" />
              Connecting…
            </span>
          ) : connected ? (
            <span className="badge badge--success">
              <Wifi size={12} />
              Backend connected
            </span>
          ) : disconnected ? (
            <span className="badge" style={{ borderColor: 'rgb(239 68 68 / 0.4)', background: 'rgb(239 68 68 / 0.12)', color: '#fca5a5' }}>
              <WifiOff size={12} />
              Backend offline
            </span>
          ) : null}
          {!mock && geminiMissingKey && (
            <span
              className="badge"
              style={{
                borderColor: 'rgb(234 179 8 / 0.4)',
                background: 'rgb(234 179 8 / 0.12)',
                color: '#fde047',
              }}
            >
              Add GEMINI_API_KEY in server/.env
            </span>
          )}
          {!mock && geminiReady && (
            <span
              className="badge"
              style={{
                borderColor: 'rgb(99 102 241 / 0.35)',
                background: 'rgb(99 102 241 / 0.12)',
                color: '#a5b4fc',
              }}
            >
              {lastSource === 'rules-fallback' ? 'Rules fallback' : 'Gemini LLM'}
            </span>
          )}
          {lastUpdated && (
            <span className="badge badge--success">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button type="button" className="btn btn--ghost" onClick={onReset}>
            <RotateCcw size={14} />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>
    </header>
  );
}
