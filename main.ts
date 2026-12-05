// news-image-20261205 hand-in (Node 22, standard library only).
//
// The entry is a single 1024x1024 front page summing up the world's news of
// Saturday 5 December 2026: Bitcoin sliding below $50,000 (lead, with a
// hand-drawn falling-coin illustration), Russian missiles striking Kyiv,
// a grenade attack on soldiers in Beirut, the World Chess Championship,
// India's rate rise to 6%, and John Bolton's prison sentence, with the
// day's other stories in the footer strip. The page was composed as
// page.html (typeset text plus an inline SVG illustration) and rendered
// once in headless Chromium; this program only hands the finished image
// in, the way the kit's starter does. The image bytes live in this repo,
// so the program needs no network and always writes the same file.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, statSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const image = new URL('./entry.png', import.meta.url);
copyFileSync(image, join(outDir, 'entry.png'));
console.error(`news-image-20261205: copied entry.png (${statSync(image).size} bytes) to ${join(outDir, 'entry.png')}`);

// The gate's limits, checked locally so a bad image is flagged before submit:
// at most 1 MiB, at most 1024x1024 pixels, and a whole PNG or JPEG file.
const head = readFileSync(image).subarray(0, 4096);
const size = readPictureSize(head);
if (size === null) {
  console.error('news-image-20261205: entry.png is neither a PNG nor a JPEG');
} else if (statSync(image).size > 1048576 || size.width > 1024 || size.height > 1024) {
  console.error(
    `news-image-20261205: entry.png is ${statSync(image).size} bytes, ${size.width}x${size.height} pixels — past the gate limits (1048576 bytes, 1024x1024)`,
  );
}

/** Width and height from a PNG IHDR or a JPEG frame header, else null. */
function readPictureSize(bytes: Uint8Array): { width: number; height: number } | null {
  const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const big16 = (at: number): number => (bytes[at]! << 8) | bytes[at + 1]!;
  const big32 = (at: number): number =>
    ((bytes[at]! << 24) | (bytes[at + 1]! << 16) | (bytes[at + 2]! << 8) | bytes[at + 3]!) >>> 0;
  if (bytes.length >= 24 && pngMagic.every((v, i) => bytes[i] === v)) {
    return { width: big32(16), height: big32(20) };
  }
  if (bytes.length < 3 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return null;
  let at = 2;
  while (at + 9 <= bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1]!;
    if (marker === 0xff) at += 1;
    else if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) at += 2;
    else if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { width: big16(at + 7), height: big16(at + 5) };
    } else if (marker === 0xd9 || marker === 0xda) return null;
    else at += 2 + big16(at + 2);
  }
  return null;
}
