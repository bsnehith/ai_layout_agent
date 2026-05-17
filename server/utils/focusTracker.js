import {
  findHeadline,
  findProduct,
  findOfferBadge,
  findCtaText,
} from './layoutHelpers.js';

export const FOCUS_ROLES = ['headline', 'product', 'badge', 'cta'];

/** Infer which layer the user is talking about from message text. */
export function inferFocusFromText(text) {
  const t = (text || '').toLowerCase();
  if (t.includes('headline') || t.includes('title')) return 'headline';
  if (t.includes('product') || t.includes('sofa')) return 'product';
  if (
    t.includes('badge') ||
    t.includes('discount') ||
    (t.includes('off') && !t.includes('offer'))
  ) {
    return 'badge';
  }
  if (t.includes('cta') || t.includes('limited time')) return 'cta';
  if (t.includes('subhead') || t.includes('tagline') || t.includes('comfort that')) {
    return 'subheadline';
  }
  return null;
}

/** Walk recent user messages to resolve "it" / "that" for follow-ups. */
export function inferFocusFromHistory(history, clientFocus) {
  if (clientFocus && FOCUS_ROLES.includes(clientFocus)) return clientFocus;

  if (!Array.isArray(history)) return null;

  for (let i = history.length - 1; i >= 0; i--) {
    const msg = history[i];
    if (msg?.role !== 'user') continue;
    const focus = inferFocusFromText(msg.content);
    if (focus) return focus;
  }

  return null;
}

export function isFollowUpInstruction(text) {
  const t = (text || '').toLowerCase();
  const hasPronoun = /\b(it|that|this)\b/.test(t);
  const hasResize =
    t.includes('bigger') ||
    t.includes('larger') ||
    t.includes('smaller') ||
    t.includes('reduce');
  const hasMove =
    (t.includes('higher') || t.includes('lower') || t.includes('up') || t.includes('down')) &&
    !t.includes('badge') &&
    !t.includes('headline');
  const hasColor = t.includes('red') || t.includes('blue') || t.includes('color');

  const namesElement =
    t.includes('headline') ||
    t.includes('product') ||
    t.includes('badge') ||
    t.includes('title');

  return (hasPronoun || ((hasResize || hasMove || hasColor) && !namesElement));
}

export function resolveFocusedNode(layout, focus) {
  if (!focus) return null;

  if (focus === 'headline') return findHeadline(layout);
  if (focus === 'product') return findProduct(layout);
  if (focus === 'cta') return findCtaText(layout);
  if (focus === 'badge') {
    const { discount } = findOfferBadge(layout);
    return discount || null;
  }
  if (focus === 'subheadline') {
    return findNodesByContent(layout, 'comfort that defines')[0] || null;
  }

  return null;
}

function findNodesByContent(layout, snippet) {
  const rootId = layout.rootNodes[0];
  const artboard = layout.nodes[rootId];
  return artboard.children
    .map((id) => layout.nodes[id])
    .filter(
      (n) =>
        n?.type === 'text' &&
        n.data?.content?.toLowerCase().includes(snippet.toLowerCase())
    );
}
