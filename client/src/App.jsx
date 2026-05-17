import { useState } from 'react';
import { motion } from 'framer-motion';
import { Code2, LayoutGrid } from 'lucide-react';
import Background from './components/Background';
import Header from './components/Header';
import ChatWindow from './components/ChatWindow';
import ChatInput from './components/ChatInput';
import SuggestionChips from './components/SuggestionChips';
import JsonViewer from './components/JsonViewer';
import WireframePreview from './components/WireframePreview';
import MobileTabs from './components/MobileTabs';
import GlassPanel from './components/GlassPanel';
import LayoutStats from './components/LayoutStats';
import ImportExportBar from './components/ImportExportBar';
import { useLayoutAgent } from './hooks/useLayoutAgent';
import { useBackendStatus } from './hooks/useBackendStatus';
import { isMockMode } from './utils/api';

export default function App() {
  const {
    layout,
    messages,
    loading,
    lastUpdated,
    sendMessage,
    resetLayout,
    loadLayout,
    notify,
    lastSource,
  } = useLayoutAgent();
  const { status: backendStatus, health: backendHealth } = useBackendStatus();
  const [mobileTab, setMobileTab] = useState('chat');

  const backendOffline =
    !isMockMode() && backendStatus === 'disconnected';
  const chatDisabled = loading || backendOffline;

  const chatVisible = mobileTab === 'chat';
  const previewVisible = mobileTab === 'preview';
  const jsonVisible = mobileTab === 'json';

  return (
    <div className="app-shell">
      <Background />
      <Header
        onReset={resetLayout}
        lastUpdated={lastUpdated}
        backendStatus={backendStatus}
        lastSource={lastSource}
        backendHealth={backendHealth}
      />
      {backendOffline && (
        <motion.div
          className="connection-banner"
          role="alert"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          Backend is not running. In a terminal:{' '}
          <code>cd server && npm run dev</code>
          {' '}— or from project root: <code>npm run dev</code>
        </motion.div>
      )}
      <LayoutStats layout={layout} />
      <ImportExportBar
        layout={layout}
        onImportLayout={loadLayout}
        onNotify={notify}
      />

      <main className="app-main">
        <div
          className={`app-column app-column--chat ${chatVisible ? 'is-visible' : ''}`}
        >
          <GlassPanel loading={loading} className="h-full min-h-0">
            <ChatWindow messages={messages} loading={loading} />
            <SuggestionChips onSelect={sendMessage} disabled={chatDisabled} />
            <ChatInput onSend={sendMessage} disabled={chatDisabled} />
          </GlassPanel>
        </div>

        <div
          className={`app-column app-column--side ${!chatVisible ? 'is-visible' : ''}`}
        >
          <div
            className={`side-panel side-panel--preview ${previewVisible ? 'is-visible' : ''}`}
          >
            <GlassPanel
              title="Preview"
              icon={LayoutGrid}
              flush={false}
              compact
              className="card--preview"
            >
              <WireframePreview
                key={lastUpdated?.toISOString() ?? 'initial'}
                layout={layout}
              />
            </GlassPanel>
          </div>

          <div
            className={`side-panel side-panel--json ${jsonVisible ? 'is-visible' : ''}`}
          >
            <GlassPanel title="Layout JSON" icon={Code2} loading={loading} flush={false}>
              <JsonViewer layout={layout} />
            </GlassPanel>
          </div>
        </div>
      </main>

      <MobileTabs active={mobileTab} onChange={setMobileTab} />
    </div>
  );
}

