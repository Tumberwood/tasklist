import zlib from "zlib";
import fs from "fs";
import path from "path";

const OUT = path.join(process.cwd(), "public", "icons");
fs.mkdirSync(OUT, { recursive: true });

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeBuffer = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePNG(width, height, pixels) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function mix(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function inRoundedRect(x, y, left, top, right, bottom, radius) {
  if (x < left || x > right || y < top || y > bottom) return false;
  const cx = Math.min(Math.max(x, left + radius), right - radius);
  const cy = Math.min(Math.max(y, top + radius), bottom - radius);
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
}

function drawIcon(size, maskable = false) {
  const pixels = Buffer.alloc(size * size * 4);
  const scale = maskable ? 0.78 : 1;
  const inset = Math.round(size * (1 - scale) * 0.5);
  const radius = size * 0.23;
  const from = [99, 102, 241];
  const to = [67, 56, 202];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = (y * size + x) * 4;
      const t = (x / size) * 0.55 + (y / size) * 0.45;
      const [r, g, b] = mix(from, to, t);
      let alpha = 0;

      if (maskable) {
        const rx = x / size;
        const ry = y / size;
        const gradient = Math.abs(rx - 0.5) + Math.abs(ry - 0.5);
        if (gradient < 0.78) alpha = 255;
      } else if (inRoundedRect(x, y, 0, 0, size - 1, size - 1, radius)) {
        alpha = 255;
      }

      // soft highlight
      const glow = Math.max(0, 1 - Math.hypot(x - size * 0.25, y - size * 0.18) / (size * 0.55));
      const rr = Math.min(255, r + glow * 45);
      const gg = Math.min(255, g + glow * 35);
      const bb = Math.min(255, b + glow * 15);

      pixels[index] = rr;
      pixels[index + 1] = gg;
      pixels[index + 2] = bb;
      pixels[index + 3] = alpha;
    }
  }

  // White "T" mark
  const barWidth = size * 0.46 * (maskable ? 0.9 : 1);
  const barHeight = size * 0.115;
  const top = size * 0.33;
  const left = (size - barWidth) / 2;
  const stemWidth = size * 0.135;
  const stemHeight = size * 0.36;
  const stemLeft = (size - stemWidth) / 2;

  for (let y = Math.round(top); y < Math.round(top + barHeight); y++) {
    for (let x = Math.round(left); x < Math.round(left + barWidth); x++) {
      const r = size * 0.02;
      if (!inRoundedRect(x, y, left, top, left + barWidth, top + barHeight, r)) continue;
      const i = (y * size + x) * 4;
      pixels[i] = 255;
      pixels[i + 1] = 255;
      pixels[i + 2] = 255;
      pixels[i + 3] = 255;
    }
  }
  for (let y = Math.round(top + barHeight); y < Math.round(top + barHeight + stemHeight); y++) {
    for (let x = Math.round(stemLeft); x < Math.round(stemLeft + stemWidth); x++) {
      const i = (y * size + x) * 4;
      pixels[i] = 255;
      pixels[i + 1] = 255;
      pixels[i + 2] = 255;
      pixels[i + 3] = 255;
    }
  }

  // Accent dot (chat online presence)
  const dotRadius = size * 0.055;
  const dotX = size * 0.7;
  const dotY = size * 0.7;
  for (let y = Math.round(dotY - dotRadius); y <= dotY + dotRadius; y++) {
    for (let x = Math.round(dotX - dotRadius); x <= dotX + dotRadius; x++) {
      if ((x - dotX) ** 2 + (y - dotY) ** 2 > dotRadius ** 2) continue;
      if (x < 0 || y < 0 || x >= size || y >= size) continue;
      const i = (y * size + x) * 4;
      pixels[i] = 74;
      pixels[i + 1] = 222;
      pixels[i + 2] = 128;
      pixels[i + 3] = 255;
    }
  }

  return encodePNG(size, size, pixels);
}

const outputs = [
  ["icon-192.png", 192, false],
  ["icon-512.png", 512, false],
  ["maskable-512.png", 512, true],
  ["apple-touch-icon.png", 180, false],
  ["favicon-32.png", 32, false],
];

for (const [name, size, maskable] of outputs) {
  fs.writeFileSync(path.join(OUT, name), drawIcon(size, maskable));
  console.log(`generated ${name}`);
}
