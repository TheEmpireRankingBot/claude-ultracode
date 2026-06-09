#!/usr/bin/env node
/* Dependency-free PNG icon generator for ULTRACODE Command Center.
   Draws the "code prompt" mark (chevron + baseline) in phosphor teal on a
   dark gradient, with 4x supersampled anti-aliasing. No npm install needed —
   uses only Node's built-in zlib.

   Usage:  node tools/make-icons.js
   Output: icons/icon-192.png, icons/icon-512.png, icons/icon-maskable-512.png
*/
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

// ---------- geometry (in a 512 logical grid) ----------
const CHEVRON = [[150, 330], [235, 256], [150, 182]];
const BASELINE = [[270, 350], [372, 350]];
const STROKE_HALF = 17;
const CORNER_R = 112;

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = clamp01(t);
  const cx = ax + t * dx, cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

function markDist(x, y) {
  let d = Infinity;
  for (let i = 0; i < CHEVRON.length - 1; i++) {
    d = Math.min(d, distToSeg(x, y, CHEVRON[i][0], CHEVRON[i][1], CHEVRON[i + 1][0], CHEVRON[i + 1][1]));
  }
  d = Math.min(d, distToSeg(x, y, BASELINE[0][0], BASELINE[0][1], BASELINE[1][0], BASELINE[1][1]));
  return d;
}

// rounded-rect signed distance (negative inside) in 512 grid
function roundRectDist(x, y) {
  const half = 256;
  const qx = Math.abs(x - half) - (half - CORNER_R);
  const qy = Math.abs(y - half) - (half - CORNER_R);
  const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - CORNER_R;
}

// ---------- sampling ----------
function sample(lx, ly, maskable) {
  // background
  let r, g, b, a;
  const t = clamp01(ly / 512);
  const bgR = lerp(0x12, 0x0a, t), bgG = lerp(0x2a, 0x0b, t), bgB = lerp(0x26, 0x0d, t);

  if (maskable) {
    r = bgR; g = bgG; b = bgB; a = 255;
  } else {
    const rd = roundRectDist(lx, ly);
    const cov = clamp01(0.5 - rd); // ~1px AA band
    if (cov <= 0) return [0, 0, 0, 0];
    r = bgR; g = bgG; b = bgB; a = 255 * cov;
  }

  // mark (composited over bg)
  const md = markDist(lx, ly);
  const mcov = clamp01(STROKE_HALF + 0.5 - md);
  if (mcov > 0) {
    const mt = clamp01((lx + ly) / 1024);
    const mR = lerp(0x4f, 0x2e, mt), mG = lerp(0xf0, 0xe6, mt), mB = lerp(0xd6, 0xc8, mt);
    r = lerp(r, mR, mcov); g = lerp(g, mG, mcov); b = lerp(b, mB, mcov);
    a = Math.max(a, 255 * mcov);
  }
  return [r, g, b, a];
}

function render(size, maskable) {
  const ss = 4;
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const lx = (x + (sx + 0.5) / ss) / size * 512;
          const ly = (y + (sy + 0.5) / ss) / size * 512;
          const px = sample(lx, ly, maskable);
          r += px[0]; g += px[1]; b += px[2]; a += px[3];
        }
      }
      const n = ss * ss, i = (y * size + x) * 4;
      buf[i] = Math.round(r / n); buf[i + 1] = Math.round(g / n);
      buf[i + 2] = Math.round(b / n); buf[i + 3] = Math.round(a / n);
    }
  }
  return buf;
}

// ---------- PNG encoding ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function encodePNG(rgba, size) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---------- run ----------
const outDir = path.join(__dirname, '..', 'icons');
fs.mkdirSync(outDir, { recursive: true });
const jobs = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true],
];
for (const [name, size, maskable] of jobs) {
  const png = encodePNG(render(size, maskable), size);
  fs.writeFileSync(path.join(outDir, name), png);
  console.log(`  ✓ icons/${name}  (${(png.length / 1024).toFixed(1)} KB)`);
}
console.log('Done.');
