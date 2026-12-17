// Bulk IBAN checksum validator: one pass over the input bytes.
// Spaces are skipped and a-z upper-cased as bytes arrive; no string is
// built per line. The rearranged number (chars 4..end, then the first
// four) is accumulated as a running remainder: body characters fold in
// as they are scanned, the stored first four fold in at the newline,
// and the value is reduced mod 97 whenever it grows past 1e13, so it
// always stays exact in a double. A line that is already known invalid
// (bad leading letters, a non-digit check position, a punctuation or
// non-ASCII byte, or a 35th character) is skipped to its newline with
// Buffer.indexOf instead of being scanned byte by byte.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inputDir).find((f) => f.endsWith('.in'));
const buf = readFileSync(`${inputDir}/${name}`);
const n = buf.length;

// Per byte: value folded into the number (digit 0-9, letter 10-35),
// multiplier for its width (10 or 100), upper-case form. -1 = neither
// digit nor ASCII letter.
const val = new Int16Array(256).fill(-1);
const mul = new Int16Array(256);
const up = new Uint8Array(256);
for (let c = 48; c <= 57; c++) { val[c] = c - 48; mul[c] = 10; up[c] = c; }
for (let c = 65; c <= 90; c++) { val[c] = c - 55; mul[c] = 100; up[c] = c; }
for (let c = 97; c <= 122; c++) { val[c] = c - 87; mul[c] = 100; up[c] = c - 32; }

const out = Buffer.allocUnsafe(n + 16);
let o = 0;
let i = 0;
while (i < n) {
  // One line. pos = non-space chars seen; rem = body remainder so far.
  let pos = 0;
  let rem = 0;
  let c0 = 88, c1 = 88; // 'X','X' until two leading letters are seen
  let v0 = 0, v1 = 0, v2 = 0, v3 = 0;
  let bad = 0;
  while (i < n) {
    const b = buf[i++];
    if (b === 10) break;
    if (b === 32) continue;
    const v = val[b];
    if (pos < 2) {
      if (v < 10) { bad = 1; break; } // digit, punctuation, non-ASCII
      if (pos === 0) { c0 = up[b]; v0 = v; } else { c1 = up[b]; v1 = v; }
      pos++;
    } else {
      if (v < 0 || v > 9) { bad = 2; break; } // check digits must be digits
      if (pos === 2) { v2 = v; pos++; continue; }
      v3 = v; pos = 4;
      // Body (chars 4..end, the bulk of every line): tight loop with no
      // per-character position dispatch, same fold and length cap.
      while (i < n) {
        const c = buf[i++];
        if (c === 10) break;
        if (c === 32) continue;
        const w = val[c];
        if (w < 0 || pos === 34) { bad = 2; break; }
        rem = rem * mul[c] + w;
        if (rem > 1e13) rem %= 97;
        pos++;
      }
      break;
    }
  }
  if (bad === 1) {
    // Fewer than two leading letters: XX INVALID, skip the rest.
    const nl = buf.indexOf(10, i);
    i = nl === -1 ? n : nl + 1;
    out[o++] = 88; out[o++] = 88;
    out.write(' INVALID\n', o); o += 9;
    continue;
  }
  if (bad === 2) {
    const nl = buf.indexOf(10, i);
    i = nl === -1 ? n : nl + 1;
  }
  let valid = 0;
  if (!bad && pos >= 15) {
    rem %= 97;
    rem = ((rem * 100 + v0) * 100 + v1) * 10 + v2;
    rem = rem * 10 + v3;
    valid = rem % 97 === 1 ? 1 : 0;
  }
  if (pos < 2) c0 = 88;
  out[o++] = c0; out[o++] = c1;
  if (valid) { out.write(' VALID\n', o); o += 7; }
  else { out.write(' INVALID\n', o); o += 9; }
}
try {
  writeFileSync(`${outputDir}/${name.slice(0, -3)}.out`, out.subarray(0, o));
} catch {
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(`${outputDir}/${name.slice(0, -3)}.out`, out.subarray(0, o));
}
