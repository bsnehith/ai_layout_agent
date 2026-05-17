import { useState } from 'react';
import { Image, Layers, Minus, Plus, Shapes, Type } from 'lucide-react';
import {
  getAspectLabel,
  normalizeColor,
  sortLayersForRender,
} from '../utils/layoutHelpers';

function layerRect(node) {
  const nx = Math.max(0, node.nx ?? 0);
  const ny = Math.max(0, node.ny ?? 0);
  const nw = node.nw ?? 0;
  const nh = node.nh ?? 0;
  const isFullBleed =
    node.type === 'image' &&
    (nw >= 0.98 || node.name?.toLowerCase().includes('background'));

  return {
    left: isFullBleed ? '0%' : `${nx * 100}%`,
    top: isFullBleed ? '0%' : `${ny * 100}%`,
    width: isFullBleed ? '100%' : `${nw * 100}%`,
    height: isFullBleed ? '100%' : `${nh * 100}%`,
  };
}

function VisualLayer({ node, artboard }) {
  const rect = layerRect(node);
  const zIndex = node.type === 'text' ? 40 : undefined;

  if (node.type === 'image') {
    const src = node.data?.sourceUrl;
    if (!src) return null;
    return (
      <div
        className="visual-layer visual-layer--image"
        style={{ ...rect, zIndex }}
        title={node.name}
      >
        <img src={src} alt={node.name || ''} draggable={false} />
      </div>
    );
  }

  if (node.type === 'shape') {
    const fill = node.style?.visual?.fill;
    const isCircle = node.data?.shapeType === 'circle';
    const bg =
      fill?.type === 'solid' ? normalizeColor(fill.value) : 'transparent';

    return (
      <div
        className={`visual-layer visual-layer--shape ${isCircle ? 'visual-layer--circle' : ''}`}
        style={{ ...rect, backgroundColor: bg, zIndex }}
        title={node.name}
      />
    );
  }

  if (node.type === 'text') {
    const visual = node.style?.visual ?? {};
    const fontSize = visual.fontSize ?? 48;
    const fontSizeCqw = `${(fontSize / artboard.width) * 100}cqw`;

    return (
      <div
        className="visual-layer visual-layer--text"
        style={{
          ...rect,
          zIndex,
          color: normalizeColor(visual.color?.value),
          fontSize: fontSizeCqw,
          fontFamily: visual.fontFamily || 'Arial, sans-serif',
          fontWeight: visual.fontWeight ?? 600,
          fontStyle: visual.fontStyle || 'normal',
        }}
        title={node.data?.content}
      >
        <span className="visual-layer__text">{node.data?.content}</span>
      </div>
    );
  }

  return null;
}

function WireframeLayer({ node }) {
  const label =
    node.data?.content?.replace(/\s+/g, ' ').trim().slice(0, 40) ||
    node.name ||
    node.id;
  const isCircle = node.type === 'shape' && node.data?.shapeType === 'circle';
  const Icon =
    node.type === 'image' ? Image : node.type === 'text' ? Type : Shapes;
  const rect = layerRect(node);

  return (
    <div
      title={node.name}
      className={`layer layer--${node.type} ${isCircle ? 'layer--circle' : ''}`}
      style={rect}
    >
      <Icon size={10} className="shrink-0 opacity-80" />
      <span className="layer__label">{label}</span>
    </div>
  );
}

export default function WireframePreview({ layout }) {
  const [zoom, setZoom] = useState(1);
  const [view, setView] = useState('design');

  const rootId = layout.rootNodes[0];
  const artboard = layout.nodes[rootId];
  if (!artboard) return null;

  const aspectLabel = getAspectLabel(artboard.width, artboard.height);
  const sortedIds = sortLayersForRender(artboard.children ?? [], layout.nodes);
  const zoomLabel = zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`;

  return (
    <div className="preview-root">
      <div className="preview-toolbar">
        <span className="preview-toolbar__label">
          {view === 'design' ? 'Live preview' : 'Wireframe'}
        </span>
        <div className="preview-view-toggle" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'design'}
            className={`preview-view-btn ${view === 'design' ? 'is-active' : ''}`}
            onClick={() => setView('design')}
          >
            <Layers size={12} />
            Design
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'wireframe'}
            className={`preview-view-btn ${view === 'wireframe' ? 'is-active' : ''}`}
            onClick={() => setView('wireframe')}
          >
            Wireframe
          </button>
        </div>
        <span className="preview-badge">
          {aspectLabel} · {artboard.width}×{artboard.height}
        </span>
      </div>

      <div className="preview-zoom">
        <button
          type="button"
          className="btn btn--ghost"
          style={{ width: '2rem', height: '2rem', padding: 0 }}
          onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.1).toFixed(2)))}
          aria-label="Zoom out"
        >
          <Minus size={16} />
        </button>
        <button
          type="button"
          className="preview-zoom__label preview-zoom__fit"
          onClick={() => setZoom(1)}
          title="Fit to panel"
        >
          {zoomLabel}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          style={{ width: '2rem', height: '2rem', padding: 0 }}
          onClick={() => setZoom((z) => Math.min(1.35, +(z + 0.1).toFixed(2)))}
          aria-label="Zoom in"
        >
          <Plus size={16} />
        </button>
      </div>

      <div
        className="preview-stage"
        style={{
          '--aspect-w': artboard.width,
          '--aspect-h': artboard.height,
          '--preview-zoom': zoom,
        }}
      >
        <div className="preview-frame">
          <div
            className={`preview-canvas ${view === 'design' ? 'preview-canvas--design' : 'preview-canvas--wireframe'}`}
            style={{
              backgroundColor:
                view === 'design'
                  ? artboard.data?.backgroundColor || '#1a1a2e'
                  : '#1a1a1e',
            }}
          >
            {sortedIds.map((id) => {
              const node = layout.nodes[id];
              if (!node) return null;
              return view === 'design' ? (
                <VisualLayer key={id} node={node} artboard={artboard} />
              ) : (
                <WireframeLayer key={id} node={node} />
              );
            })}
          </div>
        </div>
      </div>

      {view === 'wireframe' && (
        <div className="preview-legend">
          <span className="legend-item">
            <span className="legend-swatch legend-swatch--image" /> Image
          </span>
          <span className="legend-item">
            <span className="legend-swatch legend-swatch--text" /> Text
          </span>
          <span className="legend-item">
            <span className="legend-swatch legend-swatch--shape" /> Shape
          </span>
        </div>
      )}
    </div>
  );
}
