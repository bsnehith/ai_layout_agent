import { useRef, useState } from 'react';
import { Download, FileUp, Loader2 } from 'lucide-react';
import { isMockMode, exportPngOnServer, parsePsdOnServer } from '../utils/api';
import { exportLayoutToPng } from '../utils/exportPng';
import { psdFileToLayout } from '../utils/psdToLayout';
import { getArtboard } from '../utils/layoutHelpers';

export default function ImportExportBar({ layout, onImportLayout, onNotify }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(null);

  const handleExportPng = async () => {
    setBusy('export');
    try {
      const { node: artboard } = getArtboard(layout);
      const name = `layout-${artboard.width}x${artboard.height}.png`;
      await exportLayoutToPng(layout, name);
      onNotify?.(`Exported PNG (${artboard.width}×${artboard.height}).`);
    } catch (err) {
      onNotify?.(`PNG export failed: ${err.message}`, true);
    } finally {
      setBusy(null);
    }
  };

  const handlePsdChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.psd')) {
      onNotify?.('Please choose a .psd file.', true);
      return;
    }

    setBusy('import');
    try {
      let imported;
      let meta;

      if (!isMockMode()) {
        try {
          const data = await parsePsdOnServer(file);
          imported = data.layout;
          meta = data.meta;
        } catch {
          /* fall back to browser parse */
        }
      }

      if (!imported) {
        const result = await psdFileToLayout(file);
        imported = result.layout;
        meta = result.meta;
      }

      if (!meta?.layerCount) {
        throw new Error('No layers found in PSD');
      }
      onImportLayout(imported);
      onNotify?.(
        `Imported "${meta.fileName}" — ${meta.layerCount} layers, ${meta.width}×${meta.height}.`
      );
    } catch (err) {
      onNotify?.(`PSD import failed: ${err.message}`, true);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="import-export-bar">
      <input
        ref={fileRef}
        type="file"
        accept=".psd,image/vnd.adobe.photoshop"
        className="sr-only"
        onChange={handlePsdChange}
      />
      <button
        type="button"
        className="btn btn--ghost btn--sm"
        disabled={!!busy}
        onClick={() => fileRef.current?.click()}
      >
        {busy === 'import' ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <FileUp size={14} />
        )}
        <span>Import PSD</span>
      </button>
      <button
        type="button"
        className="btn btn--ghost btn--sm"
        disabled={!!busy}
        onClick={handleExportPng}
      >
        {busy === 'export' ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Download size={14} />
        )}
        <span>Export PNG</span>
      </button>
    </div>
  );
}
