import { readFileSync } from 'node:fs';
import { PRIMARY_STATS, SECONDARY_STATS, SLOT_ORDER } from '../shared/catalog.js';

const read = name => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'));
const characters = new Set(read('personagens.json').characters.map(character => character.name));
const sets = new Set(Object.keys(read('item-assets.json')));

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function text(value, label, max) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) {
    throw new HttpError(400, `${label} is required and must contain at most ${max} characters.`);
  }
  return value.trim();
}

export function validateBuild(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Invalid build.');
  if (!characters.has(body.character)) throw new HttpError(400, 'Choose an existing character.');
  if (!sets.has(body.set)) throw new HttpError(400, 'Choose an existing item set.');
  const items = {};
  for (const slot of SLOT_ORDER) {
    const item = body.items?.[slot];
    if (!PRIMARY_STATS[slot].includes(item?.primary)) throw new HttpError(400, `Choose a primary attribute for ${slot}.`);
    if (!Array.isArray(item.secondary) || !item.secondary.length || item.secondary.length > 6 ||
      item.secondary.some(stat => !SECONDARY_STATS.includes(stat)) || new Set(item.secondary).size !== item.secondary.length) {
      throw new HttpError(400, `Choose 1–6 different secondary priorities for ${slot}.`);
    }
    items[slot] = { primary: item.primary, secondary: [...item.secondary] };
  }
  return {
    character: body.character,
    name: text(body.name, 'Build name', 80),
    set: body.set,
    items,
    observation: text(body.observation, 'How to use this build', 4000),
    criterion: text(body.criterion, 'Recommendation criteria', 4000),
  };
}
