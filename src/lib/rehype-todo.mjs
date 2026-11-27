// Rehype plugin: turns placeholder tokens in Markdown body text into the same
// dashed placeholder boxes the components render.
import { splitPlaceholders, hasPlaceholder } from './todo.mjs';

function boxNode(p) {
  const isImage = p.kind === 'image';
  const label = isImage ? 'Image placeholder' : 'Content needed';
  const detail = isImage
    ? `Subject: ${p.need}. Size: ${p.format}. Owner: ${p.owner}`
    : `${p.need}. Format: ${p.format}. Owner: ${p.owner}`;
  return {
    type: 'element',
    tagName: 'span',
    properties: {
      className: ['ph', isImage ? 'ph--image' : 'ph--text'],
      dataPlaceholder: p.id,
      dataOwner: p.owner,
    },
    children: [
      { type: 'element', tagName: 'span', properties: { className: ['ph__label'] }, children: [{ type: 'text', value: label }] },
      { type: 'element', tagName: 'code', properties: { className: ['ph__id'] }, children: [{ type: 'text', value: p.id }] },
      { type: 'element', tagName: 'span', properties: { className: ['ph__need'] }, children: [{ type: 'text', value: detail }] },
    ],
  };
}

function walk(node) {
  if (!node.children) return;
  const next = [];
  for (const child of node.children) {
    if (child.type === 'text' && hasPlaceholder(child.value)) {
      for (const part of splitPlaceholders(child.value)) {
        next.push(typeof part === 'string' ? { type: 'text', value: part } : boxNode(part));
      }
    } else {
      if (!(child.type === 'element' && (child.tagName === 'code' || child.tagName === 'pre'))) walk(child);
      next.push(child);
    }
  }
  node.children = next;
}

export default function rehypeTodo() {
  return (tree) => walk(tree);
}
