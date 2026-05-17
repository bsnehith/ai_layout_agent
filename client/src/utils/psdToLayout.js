function uid(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function colorToHex(color) {
  if (!color) return '#ffffff';
  const r = Math.round((color.r ?? 1) * 255);
  const g = Math.round((color.g ?? 1) * 255);
  const b = Math.round((color.b ?? 1) * 255);
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

function canvasToDataUrl(canvas) {
  if (!canvas) return null;
  try {
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

function flattenLayers(layers, out = []) {
  if (!layers) return out;
  for (const layer of layers) {
    if (layer.hidden) continue;
    if (layer.children?.length) {
      flattenLayers(layer.children, out);
    } else {
      out.push(layer);
    }
  }
  return out;
}

function layerToNode(layer, artboardId, artboardW, artboardH, index) {
  const left = layer.left ?? 0;
  const top = layer.top ?? 0;
  const right = layer.right ?? left;
  const bottom = layer.bottom ?? top;
  const width = Math.max(1, right - left);
  const height = Math.max(1, bottom - top);

  const id = uid(layer.text ? 'text' : 'img');
  const base = {
    id,
    x: left,
    y: top,
    width,
    height,
    nx: left / artboardW,
    ny: top / artboardH,
    nw: width / artboardW,
    nh: height / artboardH,
    parentId: artboardId,
    name: layer.name || `Layer ${index + 1}`,
    style: { layout: {}, visual: {} },
  };

  if (layer.text?.text != null) {
    const fontSize = layer.text.font?.sizes?.[0] ?? Math.round(height * 0.8);
    return {
      ...base,
      type: 'text',
      data: { content: String(layer.text.text) },
      style: {
        layout: {},
        visual: {
          fill: { type: 'none' },
          color: { type: 'solid', value: colorToHex(layer.text.color) },
          fontSize,
          fontFamily: layer.text.font?.name || 'Arial',
          fontWeight: layer.text.font?.bold ? 700 : 400,
          fontStyle: layer.text.font?.italic ? 'italic' : 'normal',
        },
      },
      fontSizeRatio: fontSize / artboardW,
    };
  }

  const sourceUrl = canvasToDataUrl(layer.canvas);
  if (!sourceUrl) return null;

  return {
    ...base,
    type: 'image',
    data: {
      fit: 'cover',
      assetId: uid('asset'),
      sourceUrl,
    },
    style: {
      layout: {},
      visual: { borderRadius: 0 },
    },
  };
}

/**
 * Parse a PSD file buffer into layout JSON (artboard + nodes).
 */
export async function psdBufferToLayout(arrayBuffer) {
  const { readPsd } = await import('ag-psd');
  const psd = readPsd(arrayBuffer, {
    skipThumbnail: true,
    skipCompositeImageData: false,
  });

  const artboardW = psd.width || 1080;
  const artboardH = psd.height || 1080;
  const artboardId = uid('artboard');
  const nodes = {};
  const children = [];

  const flat = flattenLayers(psd.children || []);

  flat.forEach((layer, index) => {
    const node = layerToNode(layer, artboardId, artboardW, artboardH, index);
    if (node) {
      nodes[node.id] = node;
      children.push(node.id);
    }
  });

  if (children.length === 0 && psd.canvas) {
    const bgId = uid('img');
    const url = canvasToDataUrl(psd.canvas);
    if (url) {
      nodes[bgId] = {
        id: bgId,
        x: 0,
        y: 0,
        width: artboardW,
        height: artboardH,
        nx: 0,
        ny: 0,
        nw: 1,
        nh: 1,
        parentId: artboardId,
        name: 'Flattened',
        type: 'image',
        data: { fit: 'cover', assetId: uid('asset'), sourceUrl: url },
        style: { layout: {}, visual: { borderRadius: 0 } },
      };
      children.push(bgId);
    }
  }

  nodes[artboardId] = {
    id: artboardId,
    x: 0,
    y: 0,
    width: artboardW,
    height: artboardH,
    name: 'Imported PSD',
    type: 'artboard',
    data: {
      preset: 'custom',
      showLabel: true,
      backgroundColor: '#ffffff',
    },
    style: { layout: {}, visual: {} },
    children,
  };

  let compositeUrl = null;
  if (psd.canvas) {
    compositeUrl = canvasToDataUrl(psd.canvas);
  }

  return {
    layout: {
      rootNodes: [artboardId],
      imageUrl: compositeUrl,
      nodes,
    },
    meta: {
      width: artboardW,
      height: artboardH,
      layerCount: children.length,
      fileName: null,
    },
  };
}

export async function psdFileToLayout(file) {
  const buffer = await file.arrayBuffer();
  const result = await psdBufferToLayout(buffer);
  result.meta.fileName = file.name;
  return result;
}
