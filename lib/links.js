// Short links to a list of homes: propedia.ca/h/k7m2xqp
// Only MLS numbers are kept, never a name, phone number or email. Kept in the private Vercel Blob
// store "propedia-links", which is free on this plan. If storage is ever full or down, the site uses
// a longer link with the MLS numbers inside it (propedia.ca/h/W123.N456), which needs no storage.

import { createHash } from 'node:crypto';
import { get, put } from '@vercel/blob';
import { MAX_HOMES } from './limits.js';
import { isKey } from './trreb.js';

export const MAX_CODE = MAX_HOMES * 41;   // the longest link with the MLS numbers inside it
const LETTERS = '23456789abcdefghjkmnpqrstuvwxyz';   // no 0, 1, i, l or o, which are easy to misread
const isCode  = c => /^[2-9a-hjkmnp-z]{7}$/.test(c);
const file    = code => `lists/${code}.json`;

export const cleanKeys = keys => (Array.isArray(keys) ? [...new Set(keys.map(String))].filter(isKey).slice(0, MAX_HOMES) : []);

// Storage remembers "not found" for a while, even just after the list is saved. So a miss is always
// checked again without that memory.
async function read(code, useCache = true) {
  const r = await get(file(code), { access: 'private', useCache });
  if (!r || r.statusCode !== 200) return useCache ? read(code, false) : null;
  return cleanKeys((await new Response(r.stream).json()).keys);
}

// The same homes in the same order always give the same code, so repeats use no extra storage
function codeFor(keys, attempt) {
  const h = createHash('sha256').update(`${attempt}|${keys.join('|')}`).digest();
  return Array.from({ length: 7 }, (_, i) => LETTERS[h.readUInt32BE(i * 4) % LETTERS.length]).join('');
}

export async function saveList(keys) {
  const same = list => list?.join() === keys.join();
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = codeFor(keys, attempt);
    const there = await read(code);
    if (same(there)) return code;
    if (there) continue;   // another list already has this code
    try {
      await put(file(code), JSON.stringify({ keys, made: new Date().toISOString() }), { access: 'private', contentType: 'application/json', addRandomSuffix: false });
      return code;
    } catch (e) {
      if (same(await read(code, false).catch(() => null))) return code;   // saved by another tap a moment ago
      throw e;
    }
  }
  throw new Error('no free code');
}

/** The MLS numbers behind /h/<code>, or null when there is no such list. Throws if storage is down. */
export async function readList(code) {
  if (isCode(code)) return read(code);
  const keys = cleanKeys(String(code).split('.'));
  return keys.length && keys.every(k => /\d{5}/.test(k)) ? keys : null;
}
