import { Router } from 'express';
import { createCanvas, loadImage } from 'canvas';
import { validateLayout } from '../utils/jsonValidator.js';
import { getArtboard, sortLayersForRender } from '../utils/layoutHelpers.js';

const router = Router();

function normalizeColor(value) {
  if (!value || typeof value !== 'string') return '#ffffff';
  const v = value.trim();
  if (v === '#FFFF' || v === '#FFF') return '#ffffff';
  return v;
}

async function drawNode(ctx, node, artboardW, artboardH) {
  const x = node.nx * artboardW;
  const y = node.ny * artboardH;
  const w = node.nw * artboardW;
  const h = node.nh * artboardH;

  if (node.type === 'image' && node.data?.sourceUrl) {
    try {
      const src = node.data.sourceUrl;
      const img = src.startsWith('data:')
        ? await loadImage(src)
        : await loadImage(src);
      ctx.drawImage(img, x, y, w, h);
    } catch {
      ctx.fillStyle = 'rgba(59, 130, 246, 0.3)';
      ctx.fillRect(x, y, w, h);
    }
    return;
  }

  if (node.type === 'shape') {
    const fill = node.style?.visual?.fill;
    ctx.fillStyle =
      fill?.type === 'solid' ? normalizeColor(fill.value) : '#F4CF1B';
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
    const visual = node.style?.visual ?? {};
    const fontSize = visual.fontSize ?? 48;
    ctx.fillStyle = normalizeColor(visual.color?.value);
    const weight = visual.fontWeight ?? 600;
    const family = visual.fontFamily || 'Arial';
    ctx.font = `${weight} ${fontSize}px ${family}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lines = (node.data?.content || '').split('\n');
    const lineHeight = fontSize * 1.15;
    let startY = y + h / 2 - (lines.length * lineHeight) / 2 + lineHeight / 2;
    for (const line of lines) {
      ctx.fillText(line.trim(), x + w / 2, startY, w);
      startY += lineHeight;
    }
  }
}

router.post('/png', async (req, res) => {
  try {
    const { layout } = req.body;
    if (!layout) {
      return res.status(400).json({ error: 'layout is required' });
    }

    validateLayout(layout);

    const { node: artboard } = getArtboard(layout);
    const w = artboard.width;
    const h = artboard.height;
    const canvas = createCanvas(w, h);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = artboard.data?.backgroundColor || '#ffffff';
    ctx.fillRect(0, 0, w, h);

    const sortedIds = sortLayersForRender(artboard.children ?? [], layout.nodes);
    for (const id of sortedIds) {
      const node = layout.nodes[id];
      if (node) await drawNode(ctx, node, w, h);
    }

    const buffer = canvas.toBuffer('image/png');
    res.setHeader('Content-Type', 'image/png');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="layout-${w}x${h}.png"`
    );
    return res.send(buffer);
  } catch (err) {
    console.error('[POST /api/export/png]', err.message);
    return res.status(500).json({ error: err.message || 'PNG export failed' });
  }
});

export default router;
