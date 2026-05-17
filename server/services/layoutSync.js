import { cloneLayout, getArtboard, syncAbsoluteFromNormalized } from './layoutTransforms.js';

/** Recompute all child x/y/width/height from normalized coords (source of truth). */
export function reconcileLayout(layout) {
  const updated = cloneLayout(layout);
  const { node: artboard } = getArtboard(updated);
  const w = artboard.width;
  const h = artboard.height;

  artboard.x = 0;
  artboard.y = 0;

  for (const childId of artboard.children) {
    const node = updated.nodes[childId];
    if (node && typeof node.nx === 'number') {
      syncAbsoluteFromNormalized(node, w, h);
    }
  }

  return updated;
}

export function layoutsEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}
