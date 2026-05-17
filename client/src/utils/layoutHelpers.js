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
  const { id: rootId, node: artboard } = getArtboard(updated);

  artboard.width = newWidth;
  artboard.height = newHeight;

  for (const childId of artboard.children) {
    const node = updated.nodes[childId];
    syncAbsoluteFromNormalized(node, newWidth, newHeight);
  }

  return updated;
}

export function findNodes(layout, predicate) {
  const { node: artboard } = getArtboard(layout);
  return artboard.children
    .map((id) => layout.nodes[id])
    .filter(predicate);
}

export function findHeadline(layout) {
  const texts = findNodes(
    layout,
    (n) => n.type === 'text' && n.data?.content?.includes('Luxury')
  );
  if (texts.length) return texts[0];
  return findNodes(layout, (n) => n.type === 'text').sort(
    (a, b) => (b.style?.visual?.fontSize ?? 0) - (a.style?.visual?.fontSize ?? 0)
  )[0];
}

export function findProduct(layout) {
  return findNodes(
    layout,
    (n) => n.type === 'image' && n.name?.toLowerCase().includes('product')
  )[0];
}

export function findOfferBadge(layout) {
  const discount = findNodes(
    layout,
    (n) => n.type === 'text' && n.data?.content?.includes('OFF')
  )[0];
  const circle = findNodes(
    layout,
    (n) => n.type === 'shape' && n.data?.shapeType === 'circle'
  )[0];
  return { discount, circle };
}

export function findCtaText(layout) {
  return findNodes(
    layout,
    (n) =>
      n.type === 'text' &&
      n.data?.content?.toLowerCase().includes('limited time')
  )[0];
}

export function moveNodeNormalized(layout, nodeId, { nx, ny }) {
  const updated = cloneLayout(layout);
  const { node: artboard } = getArtboard(updated);
  const node = updated.nodes[nodeId];
  if (!node) return updated;

  if (nx !== undefined) node.nx = nx;
  if (ny !== undefined) node.ny = ny;
  syncAbsoluteFromNormalized(node, artboard.width, artboard.height);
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

  if (node.type === 'text' && node.style?.visual) {
    const fs = node.style.visual.fontSize ?? 48;
    node.style.visual.fontSize = Math.round(fs * scale);
    if (node.fontSizeRatio) {
      node.fontSizeRatio *= scale;
    }
  }
  return updated;
}

/** Render order: background → decor images → shapes → product → text on top */
export function getLayerZIndex(node) {
  if (node.type === 'image' && node.nw >= 0.98 && node.nh >= 0.98) return 0;
  if (node.type === 'image' && node.name?.toLowerCase().includes('background')) return 0;
  if (node.type === 'image' && node.name?.toLowerCase().includes('product')) return 30;
  if (node.type === 'shape') return 20;
  if (node.type === 'image') return 10;
  if (node.type === 'text') return 40;
  return 15;
}

export function sortLayersForRender(childIds, nodes) {
  return [...childIds].sort(
    (a, b) => getLayerZIndex(nodes[a]) - getLayerZIndex(nodes[b])
  );
}

export function normalizeColor(value) {
  if (!value || typeof value !== 'string') return '#ffffff';
  const v = value.trim();
  if (v === '#FFFF' || v === '#FFF') return '#ffffff';
  return v;
}

export function getAspectLabel(width, height) {
  const ratio = width / height;
  if (Math.abs(ratio - 1) < 0.05) return '1:1';
  if (Math.abs(ratio - 9 / 16) < 0.05) return '9:16';
  if (Math.abs(ratio - 16 / 9) < 0.05) return '16:9';
  if (Math.abs(ratio - 4 / 5) < 0.05) return '4:5';
  return `${width}×${height}`;
}
