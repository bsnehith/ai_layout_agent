import { getArtboard } from '../utils/layoutHelpers';

export default function LayoutStats({ layout }) {
  const { node: artboard } = getArtboard(layout);
  const nodeCount = Object.keys(layout.nodes || {}).length - 1;

  return (
    <div className="stats-bar">
      <div className="stat-pill stat-pill--accent">
        <span className="stat-pill__label">Canvas</span>
        <span className="stat-pill__value">
          {artboard.width}×{artboard.height}
        </span>
      </div>
      <div className="stat-pill">
        <span className="stat-pill__label">Layers</span>
        <span className="stat-pill__value">{nodeCount}</span>
      </div>
    </div>
  );
}
