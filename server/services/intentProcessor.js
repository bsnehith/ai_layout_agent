import {
  cloneLayout,
  resizeArtboard,
  moveNode,
  moveNodeToAnchor,
  scaleNode,
  setTextColor,
  ASPECT_PRESETS,
} from './layoutTransforms.js';
import { reconcileLayout } from './layoutSync.js';
import {
  findHeadline,
  findProduct,
  findOfferBadge,
  findCtaText,
} from '../utils/layoutHelpers.js';
import {
  inferFocusFromText,
  inferFocusFromHistory,
  isFollowUpInstruction,
  resolveFocusedNode,
} from '../utils/focusTracker.js';

/**
 * Deterministic layout edits for common prompts (reliable math + semantics).
 * Returns { applied, updatedLayout, explanation, lastFocus }.
 */
export function tryApplyIntents(message, layout, context = {}) {
  const text = message.toLowerCase().trim();
  let updated = cloneLayout(layout);
  const changes = [];
  let touched = false;
  let lastFocus =
    inferFocusFromText(message) ||
    inferFocusFromHistory(context.history, context.lastFocus);

  const note = (msg, focus = lastFocus) => {
    changes.push(msg);
    touched = true;
    if (focus) lastFocus = focus;
  };

  // Aspect ratio
  if (
    text.includes('9:16') ||
    text.includes('9 : 16') ||
    text.includes('story') ||
    text.includes('reel')
  ) {
    const { width, height } = ASPECT_PRESETS['9:16'];
    updated = resizeArtboard(updated, width, height);
    note(`Canvas set to 9:16 (${width}×${height}).`);
  } else if (text.includes('16:9')) {
    const { width, height } = ASPECT_PRESETS['16:9'];
    updated = resizeArtboard(updated, width, height);
    note(`Canvas set to 16:9 (${width}×${height}).`);
  } else if (text.includes('4:5') || text.includes('portrait')) {
    const { width, height } = ASPECT_PRESETS['4:5'];
    updated = resizeArtboard(updated, width, height);
    note(`Canvas set to 4:5 (${width}×${height}).`);
  } else if (text.includes('1:1') || text.includes('square')) {
    const { width, height } = ASPECT_PRESETS['1:1'];
    updated = resizeArtboard(updated, width, height);
    note(`Canvas set to 1:1 (${width}×${height}).`);
  }

  // Headline → top / bottom / center
  if (text.includes('headline') || text.includes('title')) {
    const headline = findHeadline(updated);
    if (headline) {
      if (text.includes('top') || text.includes('upper')) {
        updated = moveNodeToAnchor(updated, headline.id, 'top');
        note('Moved the headline toward the top.', 'headline');
      } else if (text.includes('bottom') || text.includes('lower')) {
        updated = moveNodeToAnchor(updated, headline.id, 'bottom');
        note('Moved the headline toward the bottom.', 'headline');
      } else if (text.includes('center')) {
        updated = moveNodeToAnchor(updated, headline.id, 'center');
        note('Centered the headline on the canvas.', 'headline');
      }
    }
  }

  // Headline size
  if (
    (text.includes('headline') || text.includes('title')) &&
    (text.includes('smaller') || text.includes('reduce') || text.includes('shrink'))
  ) {
    const headline = findHeadline(updated);
    if (headline) {
      updated = scaleNode(updated, headline.id, 0.82);
      note('Made the headline smaller.');
    }
  }

  if (
    (text.includes('headline') || text.includes('title')) &&
    (text.includes('bigger') || text.includes('larger') || text.includes('increase'))
  ) {
    const headline = findHeadline(updated);
    if (headline) {
      updated = scaleNode(updated, headline.id, 1.15);
      note('Made the headline larger.');
    }
  }

  // Headline color
  if (text.includes('red') && (text.includes('headline') || text.includes('title'))) {
    const headline = findHeadline(updated);
    if (headline) {
      const node = updated.nodes[headline.id];
      if (node.style?.visual) {
        node.style.visual.color = { type: 'solid', value: '#FF4444' };
        note('Changed the headline color to red.');
      }
    }
  }

  // Offer / discount badge higher
  if (
    (text.includes('badge') ||
      text.includes('discount') ||
      (text.includes('offer') && !text.includes('limited'))) &&
    (text.includes('higher') || text.includes('up'))
  ) {
    const { discount, circle } = findOfferBadge(updated);
    if (discount) {
      const d = updated.nodes[discount.id];
      updated = moveNode(updated, discount.id, {
        ny: Math.max(0.02, d.ny - 0.08),
      });
    }
    if (circle) {
      const c = updated.nodes[circle.id];
      updated = moveNode(updated, circle.id, {
        ny: Math.max(0.02, c.ny - 0.08),
      });
    }
    if (discount || circle) note('Moved the offer badge higher.');
  }

  // Product — large / bigger / keep large
  if (
    text.includes('product') &&
    (text.includes('large') ||
      text.includes('bigger') ||
      text.includes('enlarge') ||
      (text.includes('keep') && text.includes('big')))
  ) {
    const product = findProduct(updated);
    if (product) {
      const before = product.nw;
      updated = scaleNode(updated, product.id, 1.14);
      const after = updated.nodes[product.id].nw;
      note(
        `Scaled up the product image (${Math.round(before * 100)}% → ${Math.round(after * 100)}% width on canvas).`
      );
    }
  }

  // Center product
  if (text.includes('center') && text.includes('product')) {
    const product = findProduct(updated);
    if (product) {
      const p = updated.nodes[product.id];
      updated = moveNode(updated, product.id, {
        nx: Math.max(0, (1 - p.nw) / 2),
        ny: p.ny,
      });
      note('Centered the product horizontally.');
    }
  }

  // Discount badge bigger
  if (
    (text.includes('discount') || text.includes('badge') || text.includes('off')) &&
    (text.includes('bigger') || text.includes('larger'))
  ) {
    const { discount, circle } = findOfferBadge(updated);
    if (discount) updated = scaleNode(updated, discount.id, 1.12);
    if (circle) updated = scaleNode(updated, circle.id, 1.12);
    if (discount || circle) note('Made the discount badge larger.');
  }

  // CTA bottom
  if (
    (text.includes('cta') || text.includes('limited time')) &&
    text.includes('bottom')
  ) {
    const cta = findCtaText(updated);
    if (cta) {
      updated = moveNode(updated, cta.id, { ny: 0.86 });
      note('Moved the CTA toward the bottom.');
    }
  }

  // Follow-up: "make it bigger/smaller", "move it up", "make it red"
  if (isFollowUpInstruction(text)) {
    const focus =
      inferFocusFromText(message) ||
      inferFocusFromHistory(context.history, context.lastFocus) ||
      lastFocus;
    const target = resolveFocusedNode(updated, focus);

    if (target) {
      if (
        text.includes('bigger') ||
        text.includes('larger') ||
        text.includes('enlarge')
      ) {
        updated = scaleNode(updated, target.id, 1.12);
        note(`Made the ${focus || 'element'} larger.`, focus);
      } else if (
        text.includes('smaller') ||
        text.includes('reduce') ||
        text.includes('shrink')
      ) {
        updated = scaleNode(updated, target.id, 0.88);
        note(`Made the ${focus || 'element'} smaller.`, focus);
      } else if (text.includes('higher') || text.includes('up')) {
        const n = updated.nodes[target.id];
        updated = moveNode(updated, target.id, {
          ny: Math.max(0.02, n.ny - 0.06),
        });
        note(`Moved the ${focus || 'element'} higher.`, focus);
      } else if (text.includes('lower') || text.includes('down')) {
        const n = updated.nodes[target.id];
        updated = moveNode(updated, target.id, {
          ny: Math.min(0.92, n.ny + 0.06),
        });
        note(`Moved the ${focus || 'element'} lower.`, focus);
      } else if (text.includes('red')) {
        updated = setTextColor(updated, target.id, '#FF4444');
        note(`Changed the ${focus || 'element'} color to red.`, focus);
      }
    }
  }

  if (!touched) {
    return { applied: false, updatedLayout: layout, explanation: '', lastFocus: null };
  }

  updated = reconcileLayout(updated);

  return {
    applied: true,
    updatedLayout: updated,
    explanation: changes.join(' '),
    lastFocus: lastFocus || inferFocusFromText(message),
  };
}
