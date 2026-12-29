import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

// Pure zero-dependency PNG + multi-size Windows ICO generator for sjskks mdreader
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// Signed distance helpers in normalized [0, 64] coordinate space matching public/icon.svg
function sdRoundedBox(px, py, cx, cy, bx, by, r) {
  const qx = Math.abs(px - cx) - bx + r;
  const qy = Math.abs(py - cy) - by + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax, pay = py - ay;
  const bax = bx - ax, bay = by - ay;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay)));
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function sampleIconPixel(nx, ny, opaqueSquare = false) {
  // nx, ny in [0, 64]
  let bgAlpha = 1;
  if (!opaqueSquare) {
    const bgDist = sdRoundedBox(nx, ny, 32, 32, 31.2, 31.2, 15.5);
    if (bgDist > 0.7) return [0, 0, 0, 0];
    bgAlpha = Math.max(0, Math.min(1, 0.5 - bgDist));
  }

  // Deep obsidian editorial square #0e1013 with subtle gradient
  let r = 14 + (ny / 64) * 5;
  let g = 16 + (ny / 64) * 6;
  let b = 20 + (ny / 64) * 8;

  // Inner subtle teal hairline frame
  const frameDist = Math.abs(sdRoundedBox(nx, ny, 32, 32, 25.5, 25.5, 11.5)) - 0.75;
  if (frameDist < 0.7) {
    const a = Math.max(0, Math.min(1, 0.5 - frameDist)) * 0.34;
    r = r * (1 - a) + 16 * a;
    g = g * (1 - a) + 221 * a;
    b = b * (1 - a) + 196 * a;
  }

  // Crisp editorial geometric "M" monogram
  const sw = 2.45;
  const d1 = sdSegment(nx, ny, 20.5, 42.5, 20.5, 22.5) - sw;
  const d2 = sdSegment(nx, ny, 43.5, 42.5, 43.5, 22.5) - sw;
  const d3 = sdSegment(nx, ny, 20.5, 22.8, 32.0, 36.8) - sw * 0.92;
  const d4 = sdSegment(nx, ny, 43.5, 22.8, 32.0, 36.8) - sw * 0.92;
  const mDist = Math.min(d1, d2, d3, d4);
  if (mDist < 0.7) {
    const a = Math.max(0, Math.min(1, 0.5 - mDist));
    r = r * (1 - a) + 244 * a;
    g = g * (1 - a) + 247 * a;
    b = b * (1 - a) + 251 * a;
  }

  // Signature #10DDC4 teal dot accent at top-right
  const dotDist = Math.hypot(nx - 47.2, ny - 16.8) - 3.6;
  if (dotDist < 1.2) {
    const glow = Math.exp(-Math.max(0, dotDist) * 1.4) * 0.35;
    const core = Math.max(0, Math.min(1, 0.5 - dotDist));
    const a = Math.min(1, core + glow);
    r = r * (1 - a) + 16 * a;
    g = g * (1 - a) + 221 * a;
    b = b * (1 - a) + 196 * a;
  }

  return [Math.round(r), Math.round(g), Math.round(b), Math.round(bgAlpha * 255)];
}

function renderIconPNG(size, opaqueSquare = false) {
  const rgba = Buffer.alloc(size * size * 4);
  // 2x2 supersampling for silky anti-aliased edges
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sr = 0, sg = 0, sb = 0, sa = 0;
      for (let sy = 0; sy < 2; sy++) {
        for (let sx = 0; sx < 2; sx++) {
          const nx = ((x + (sx + 0.5) * 0.5) / size) * 64;
          const ny = ((y + (sy + 0.5) * 0.5) / size) * 64;
          const [pr, pg, pb, pa] = sampleIconPixel(nx, ny, opaqueSquare);
          sr += pr * pa;
          sg += pg * pa;
          sb += pb * pa;
          sa += pa;
        }
      }
      const off = (y * size + x) * 4;
      if (sa > 0) {
        rgba[off] = Math.round(sr / sa);
        rgba[off + 1] = Math.round(sg / sa);
        rgba[off + 2] = Math.round(sb / sa);
        rgba[off + 3] = Math.round(sa / 4);
      }
    }
  }
  return encodePNG(size, size, rgba);
}

// Wrap PNG frames into a standard multi-resolution Windows ICO container
function buildICO(pngFrames) {
  const count = pngFrames.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // ICO type
  header.writeUInt16LE(count, 4);

  const entries = [];
  let offset = 6 + count * 16;
  for (const { size, data } of pngFrames) {
    const entry = Buffer.alloc(16);
    entry[0] = size >= 256 ? 0 : size;
    entry[1] = size >= 256 ? 0 : size;
    entry[2] = 0;
    entry[3] = 0;
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += data.length;
  }

  return Buffer.concat([header, ...entries, ...pngFrames.map((f) => f.data)]);
}

const buildDir = path.join(ROOT, 'build');
const publicDir = path.join(ROOT, 'public');
fs.mkdirSync(buildDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });

const png512 = renderIconPNG(512);
const png256 = renderIconPNG(256);
const png192 = renderIconPNG(192);
const png180Apple = renderIconPNG(180, true);
const png64 = renderIconPNG(64);
const png32 = renderIconPNG(32);

fs.writeFileSync(path.join(buildDir, 'icon.png'), png512);
fs.writeFileSync(path.join(publicDir, 'icon-192.png'), png192);
fs.writeFileSync(path.join(publicDir, 'icon-512.png'), png512);
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), png180Apple);
fs.writeFileSync(
  path.join(buildDir, 'icon.ico'),
  buildICO([
    { size: 256, data: png256 },
    { size: 64, data: png64 },
    { size: 32, data: png32 },
  ])
);

// Also update Android mipmap launcher icons if Capacitor android/ project exists
const androidRes = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
if (fs.existsSync(androidRes)) {
  const densities = [
    ['mipmap-mdpi', 48, 108],
    ['mipmap-hdpi', 72, 162],
    ['mipmap-xhdpi', 96, 216],
    ['mipmap-xxhdpi', 144, 324],
    ['mipmap-xxxhdpi', 192, 432],
  ];
  for (const [folder, iconSz, fgSz] of densities) {
    const dir = path.join(androidRes, folder);
    if (!fs.existsSync(dir)) continue;
    const launcherPng = renderIconPNG(iconSz);
    const fgPng = renderIconPNG(fgSz);
    fs.writeFileSync(path.join(dir, 'ic_launcher.png'), launcherPng);
    fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), launcherPng);
    fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), fgPng);
  }
  const bgXml = path.join(androidRes, 'values', 'ic_launcher_background.xml');
  if (fs.existsSync(bgXml)) {
    fs.writeFileSync(
      bgXml,
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0E1013</color>\n</resources>\n`,
      'utf8'
    );
  }
  console.log('✓ Updated Android mipmap launcher icons (mdpi..xxxhdpi)');
}

console.log('✓ Generated build/icon.png, build/icon.ico, public/icon-192.png, public/icon-512.png, public/apple-touch-icon.png');
