export function cloneLayout(layout) {
  return structuredClone(layout);
}

export function getArtboard(layout) {
  const rootId = layout.rootNodes[0];
  return { id: rootId, node: layout.nodes[rootId] };
}

export function syncAbsoluteFromNormalized(node, artboardW, artboardH) {
  node.x = node.nx * artboardW;
  node.y = node.ny * artboardH;
  node.width = node.nw * artboardW;
  node.height = node.nh * artboardH;
}

export function syncNormalizedFromAbsolute(node, artboardW, artboardH) {
  if (artboardW <= 0 || artboardH <= 0) return;
  node.nx = node.x / artboardW;
  node.ny = node.y / artboardH;
  node.nw = node.width / artboardW;
  node.nh = node.height / artboardH;
}

export function resizeArtboard(layout, newWidth, newHeight) {
  const updated = cloneLayout(layout);
  const { node: artboard } = getArtboard(updated);

  artboard.width = newWidth;
  artboard.height = newHeight;

  for (const childId of artboard.children) {
    const node = updated.nodes[childId];
    if (node) {
      syncAbsoluteFromNormalized(node, newWidth, newHeight);
    }
  }

  return updated;
}

/** Semantic anchors: top, bottom, center, left, right */
export function moveNodeToAnchor(layout, nodeId, anchor) {
  const updated = cloneLayout(layout);
  const { node: artboard } = getArtboard(updated);
  const node = updated.nodes[nodeId];
  if (!node) return updated;

  const pad = 0.04;
  switch (anchor) {
    case 'top':
      node.ny = pad;
      break;
    case 'bottom':
      node.ny = Math.max(pad, 1 - node.nh - pad);
      break;
    case 'center':
      node.ny = Math.max(pad, (1 - node.nh) / 2);
      node.nx = Math.max(pad, (1 - node.nw) / 2);
      break;
    case 'left':
      node.nx = pad;
      break;
    case 'right':
      node.nx = Math.max(pad, 1 - node.nw - pad);
      break;
    default:
      break;
  }

  syncAbsoluteFromNormalized(node, artboard.width, artboard.height);
  syncNormalizedFromAbsolute(node, artboard.width, artboard.height);
  return updated;
}

export function setTextColor(layout, nodeId, hex) {
  const updated = cloneLayout(layout);
  const node = updated.nodes[nodeId];
  if (node?.type === 'text' && node.style?.visual) {
    node.style.visual.color = { type: 'solid', value: hex };
  }
  return updated;
}

export function moveNode(layout, nodeId, { nx, ny }) {
  const updated = cloneLayout(layout);
  const { node: artboard } = getArtboard(updated);
  const node = updated.nodes[nodeId];
  if (!node) return updated;

  if (nx !== undefined) node.nx = nx;
  if (ny !== undefined) node.ny = ny;
  syncAbsoluteFromNormalized(node, artboard.width, artboard.height);
  syncNormalizedFromAbsolute(node, artboard.width, artboard.height);
  return updated;
}

export function scaleNode(layout, nodeId, scale) {
  const updated = cloneLayout(layout);
  const { node: artboard } = getArtboard(updated);
  const node = updated.nodes[nodeId];
  if (!node) return updated;

  node.nw *= scale;
  node.nh *= scale;
  syncAbsoluteFromNormalized(node, artboard.width, artboard.height);
  syncNormalizedFromAbsolute(node, artboard.width, artboard.height);

  if (node.type === 'text' && node.style?.visual) {
    const fs = node.style.visual.fontSize ?? 48;
    node.style.visual.fontSize = Math.max(8, Math.round(fs * scale));
    if (node.fontSizeRatio) {
      node.fontSizeRatio *= scale;
    }
  }

  return updated;
}

export const ASPECT_PRESETS = {
  '1:1': { width: 1080, height: 1080 },
  '9:16': { width: 1080, height: 1920 },
  '16:9': { width: 1920, height: 1080 },
  '4:5': { width: 1080, height: 1350 },
};
