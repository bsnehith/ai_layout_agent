import { sortLayersForRender, normalizeColor, getArtboard } from './layoutHelpers';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src.slice(0, 60)}…`));
    img.src = src;
  });
}

function drawTextNode(ctx, node, artboardW, artboardH) {
  const x = node.nx * artboardW;
  const y = node.ny * artboardH;
  const w = node.nw * artboardW;
  const h = node.nh * artboardH;
  const visual = node.style?.visual ?? {};
  const fontSize = visual.fontSize ?? Math.round(h * 0.5);
  const color = normalizeColor(visual.color?.value ?? '#ffffff');
  const weight = visual.fontWeight ?? 600;
  const family = visual.fontFamily || 'Arial, sans-serif';
  const style = visual.fontStyle === 'italic' ? 'italic ' : '';

  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `${style}${weight} ${fontSize}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lines = (node.data?.content || '').split('\n');
  const lineHeight = fontSize * 1.15;
  const totalH = lines.length * lineHeight;
  let startY = y + h / 2 - totalH / 2 + lineHeight / 2;

  for (const line of lines) {
    ctx.fillText(line.trim(), x + w / 2, startY, w);
    startY += lineHeight;
  }
  ctx.restore();
}

async function drawNode(ctx, node, artboardW, artboardH) {
  const x = node.nx * artboardW;
  const y = node.ny * artboardH;
  const w = node.nw * artboardW;
  const h = node.nh * artboardH;

  if (node.type === 'image') {
    const src = node.data?.sourceUrl;
    if (!src) return;
    try {
      const img = await loadImage(src);
      ctx.drawImage(img, x, y, w, h);
    } catch {
      ctx.fillStyle = 'rgb(59 130 246 / 0.3)';
      ctx.fillRect(x, y, w, h);
    }
    return;
  }

  if (node.type === 'shape') {
    const fill = node.style?.visual?.fill;
    const color =
      fill?.type === 'solid' ? normalizeColor(fill.value) : '#F4CF1B';
    ctx.fillStyle = color;
    if (node.data?.shapeType === 'circle') {
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, w, h);
    }
    return;
  }

  if (node.type === 'text') {
    drawTextNode(ctx, node, artboardW, artboardH);
  }
}

/**
 * Render layout JSON to PNG and trigger download.
 */
export async function exportLayoutToPng(layout, filename) {
  const { node: artboard } = getArtboard(layout);
  const w = artboard.width;
  const h = artboard.height;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = artboard.data?.backgroundColor || '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const sortedIds = sortLayersForRender(artboard.children ?? [], layout.nodes);
  for (const id of sortedIds) {
    const node = layout.nodes[id];
    if (node) await drawNode(ctx, node, w, h);
  }

  const name =
    filename ||
    `layout-${artboard.width}x${artboard.height}-${Date.now()}.png`;

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Could not create PNG'));
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      link.click();
      URL.revokeObjectURL(url);
      resolve(name);
    }, 'image/png');
  });
}
