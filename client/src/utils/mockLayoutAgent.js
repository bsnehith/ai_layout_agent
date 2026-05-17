import {
  cloneLayout,
  findHeadline,
  findProduct,
  findOfferBadge,
  findCtaText,
  moveNodeNormalized,
  resizeArtboard,
  scaleNode,
} from './layoutHelpers';

function inferFocus(text) {
  const t = text.toLowerCase();
  if (t.includes('headline') || t.includes('title')) return 'headline';
  if (t.includes('product')) return 'product';
  if (t.includes('badge') || t.includes('discount')) return 'badge';
  if (t.includes('cta') || t.includes('limited time')) return 'cta';
  return null;
}

function resolveFocus(layout, focus) {
  if (focus === 'headline') return findHeadline(layout);
  if (focus === 'product') return findProduct(layout);
  if (focus === 'cta') return findCtaText(layout);
  if (focus === 'badge') return findOfferBadge(layout).discount;
  return null;
}

/** Frontend-only mock when VITE_MOCK_API=true */
export function mockProcessMessage(message, layout, { lastFocus, history } = {}) {
  const text = message.toLowerCase();
  let updated = cloneLayout(layout);
  let explanation = '';
  let focus = inferFocus(message) || lastFocus;

  if (history?.length) {
    for (let i = history.length - 1; i >= 0; i--) {
      const m = history[i];
      if (m.role === 'user') {
        const f = inferFocus(m.content);
        if (f) {
          focus = focus || f;
          break;
        }
      }
    }
  }

  const apply = (msg, f) => {
    explanation = msg;
    if (f) focus = f;
  };

  if (
    text.includes('9:16') ||
    text.includes('9 : 16') ||
    text.includes('story') ||
    text.includes('reel')
  ) {
    updated = resizeArtboard(updated, 1080, 1920);
    apply('Converted the canvas to 9:16 (1080×1920).');
  } else if (text.includes('1:1') || text.includes('square')) {
    updated = resizeArtboard(updated, 1080, 1080);
    apply('Converted the canvas to 1:1 (1080×1080).');
  }

  if (text.includes('headline') && (text.includes('top') || text.includes('upper'))) {
    const headline = findHeadline(updated);
    if (headline) {
      updated = moveNodeNormalized(updated, headline.id, { ny: 0.06 });
      apply('Moved the headline toward the top.', 'headline');
    }
  }

  if (
    (text.includes('headline') || text.includes('title')) &&
    (text.includes('smaller') || text.includes('reduce'))
  ) {
    const headline = findHeadline(updated);
    if (headline) {
      updated = scaleNode(updated, headline.id, 0.82);
      apply('Made the headline smaller.', 'headline');
    }
  }

  if (
    (text.includes('badge') || text.includes('discount')) &&
    (text.includes('higher') || text.includes('up'))
  ) {
    const { discount, circle } = findOfferBadge(updated);
    if (discount) {
      updated = moveNodeNormalized(updated, discount.id, {
        ny: Math.max(0.02, discount.ny - 0.08),
      });
    }
    if (circle) {
      const c = updated.nodes[circle.id];
      updated = moveNodeNormalized(updated, circle.id, {
        ny: Math.max(0.02, c.ny - 0.08),
      });
    }
    apply('Moved the offer badge higher.', 'badge');
  }

  if (text.includes('product') && (text.includes('large') || text.includes('bigger'))) {
    const product = findProduct(updated);
    if (product) {
      updated = scaleNode(updated, product.id, 1.12);
      apply('Scaled up the product image.', 'product');
    }
  }

  if (text.includes('center') && text.includes('product')) {
    const product = findProduct(updated);
    if (product) {
      updated = moveNodeNormalized(updated, product.id, {
        nx: (1 - product.nw) / 2,
        ny: product.ny,
      });
      apply('Centered the product horizontally.', 'product');
    }
  }

  if (text.includes('red') && text.includes('headline')) {
    const headline = findHeadline(updated);
    if (headline) {
      updated.nodes[headline.id].style.visual.color = {
        type: 'solid',
        value: '#FF4444',
      };
      apply('Changed the headline color to red.', 'headline');
    }
  }

  if (
    (text.includes('discount') || text.includes('badge')) &&
    (text.includes('bigger') || text.includes('larger'))
  ) {
    const { discount, circle } = findOfferBadge(updated);
    if (discount) updated = scaleNode(updated, discount.id, 1.12);
    if (circle) updated = scaleNode(updated, circle.id, 1.12);
    apply('Made the discount badge larger.', 'badge');
  }

  if (
    (/\b(it|that)\b/.test(text) || (text.includes('bigger') && !text.includes('product'))) &&
    focus
  ) {
    const target = resolveFocus(updated, focus);
    if (target && (text.includes('bigger') || text.includes('larger'))) {
      updated = scaleNode(updated, target.id, 1.12);
      apply(`Made the ${focus} larger (follow-up).`, focus);
    }
    if (target && text.includes('smaller')) {
      updated = scaleNode(updated, target.id, 0.88);
      apply(`Made the ${focus} smaller (follow-up).`, focus);
    }
  }

  if (!explanation) {
    explanation =
      'Mock mode: try "Convert to 9:16", "Make headline smaller", then "make it bigger".';
  }

  if (JSON.stringify(updated) === JSON.stringify(layout) && explanation.includes('Mock')) {
    /* unchanged */
  }

  return {
    updatedLayout: updated,
    explanation,
    lastFocus: focus,
    source: 'mock',
  };
}
