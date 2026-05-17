import { useState } from 'react';
import { Check, Copy, FileJson } from 'lucide-react';

export default function JsonViewer({ layout }) {
  const [copied, setCopied] = useState(false);
  const json = JSON.stringify(layout, null, 2);
  const lineCount = json.split('\n').length;
  const nodeCount = Object.keys(layout.nodes || {}).length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="code-panel flex min-h-0 flex-1 flex-col">
      <div className="code-panel__toolbar">
        <div className="code-panel__meta">
          <FileJson size={14} />
          <span>
            {nodeCount} nodes · {lineCount} lines
          </span>
        </div>
        <button type="button" className="btn btn--copy" onClick={handleCopy}>
          {copied ? (
            <>
              <Check size={14} /> Copied
            </>
          ) : (
            <>
              <Copy size={14} /> Copy JSON
            </>
          )}
        </button>
      </div>
      <pre className="code-panel__pre scroll-area">
        <code>{json}</code>
      </pre>
    </div>
  );
}


