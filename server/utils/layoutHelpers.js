export function getArtboard(layout) {
  const rootId = layout.rootNodes[0];
  return { id: rootId, node: layout.nodes[rootId] };
}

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

export function findNodes(layout, predicate) {
  const rootId = layout.rootNodes[0];
  const artboard = layout.nodes[rootId];
  return artboard.children
    .map((id) => layout.nodes[id])
    .filter(Boolean)
    .filter(predicate);
}

export function findHeadline(layout) {
  const byContent = findNodes(
    layout,
    (n) => n.type === 'text' && n.data?.content?.toLowerCase().includes('luxury')
  );
  if (byContent.length) return byContent[0];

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
