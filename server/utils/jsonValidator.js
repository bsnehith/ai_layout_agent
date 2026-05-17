export function validateLayout(layout) {
  if (!layout || typeof layout !== 'object') {
    throw new Error('Layout must be a non-null object');
  }
  if (!Array.isArray(layout.rootNodes) || layout.rootNodes.length === 0) {
    throw new Error('layout.rootNodes must be a non-empty array');
  }
  if (!layout.nodes || typeof layout.nodes !== 'object') {
    throw new Error('layout.nodes must be an object');
  }

  for (const rootId of layout.rootNodes) {
    const root = layout.nodes[rootId];
    if (!root) {
      throw new Error(`Missing root node: ${rootId}`);
    }
    if (root.type !== 'artboard') {
      throw new Error(`Root node ${rootId} must be type artboard`);
    }
    if (!Array.isArray(root.children)) {
      throw new Error(`Artboard ${rootId} must have children array`);
    }
  }

  return true;
}
