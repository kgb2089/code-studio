import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const iconsDir = path.resolve(__dirname, '..', 'public', 'icons');
fs.mkdirSync(iconsDir, { recursive: true });

// 1. 색과 모양. 좌표는 192칸 기준이다. 합격 루틴의 로고와 짝을 이룬다.
const teal = '#0f766e', pale = '#99f6e4', amber = '#fbbf24', deep = '#134e4a', white = '#ffffff';
const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192">
  <rect width="192" height="192" rx="43" fill="${teal}"/>
  <!-- 코드 화면 -->
  <rect x="30" y="42" width="128" height="94" rx="13" fill="${white}"/>
  <path d="M30 64h128" stroke="${pale}" stroke-width="5"/>
  <path d="M52 82l17 15-17 15M80 113h22" fill="none" stroke="${teal}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- 직접 해 보기 -->
  <circle cx="140" cy="140" r="33" fill="${teal}"/>
  <circle cx="140" cy="140" r="26" fill="${amber}"/>
  <path d="M133 128l18 12-18 12z" fill="${deep}" stroke="${deep}" stroke-width="5" stroke-linejoin="round"/>
</svg>
`;
fs.writeFileSync(path.join(iconsDir, 'tracelab.svg'), svgIcon);

// Minimal PNG encoder using Node zlib
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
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

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

const inBox = (x, y, left, top, w, h, radius) => {
  const dx = Math.abs(x - left - w / 2) - w / 2 + radius, dy = Math.abs(y - top - h / 2) - h / 2 + radius;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;
};
const inLine = (x, y, points, width) => Math.min(...points.slice(1).map(([bx, by], i) => distToSegment(x, y, points[i][0], points[i][1], bx, by))) - width / 2;
const play = [[133, 128], [151, 140], [133, 152], [133, 128]];
const inPlay = (x, y) => {
  // 세모의 안쪽이면 테두리까지의 거리와 관계없이 칠한다.
  const inside = x >= 133 && Math.abs(y - 140) <= (151 - x) * 12 / 18;
  return inside ? -5 : inLine(x, y, play, 5);
};
const picture = [
  [white, (x, y) => inBox(x, y, 30, 42, 128, 94, 13)],
  [pale, (x, y) => inBox(x, y, 30, 61.5, 128, 5, 0)],
  [teal, (x, y) => inLine(x, y, [[52, 82], [69, 97], [52, 112]], 9)],
  [teal, (x, y) => inLine(x, y, [[80, 113], [102, 113]], 9)],
  [teal, (x, y) => Math.hypot(x - 140, y - 140) - 33],
  [amber, (x, y) => Math.hypot(x - 140, y - 140) - 26],
  [deep, inPlay],
];
/** 브라우저 탭처럼 아주 작은 자리에서는 프롬프트만 남긴다. */
const small = [
  [white, (x, y) => inLine(x, y, [[50, 62], [84, 96], [50, 130]], 19)],
  [white, (x, y) => inLine(x, y, [[102, 132], [142, 132]], 19)],
];
const rgb = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));

/** scale이 1보다 작으면 가장자리를 잘라도 그림이 남는다. 모서리는 iPad가 둥글게 자르므로 바탕을 끝까지 채운다. */
function renderIconPng(size, shapes, { scale = 1, round = false } = {}) {
  const raw = Buffer.alloc(size * (size * 4 + 1)), unit = 192 / size;
  for (let py = 0; py < size; py++) {
    const rowStart = py * (size * 4 + 1);
    for (let px = 0; px < size; px++) {
      const bx = (px + 0.5) * unit, by = (py + 0.5) * unit, x = (bx - 96) / scale + 96, y = (by - 96) / scale + 96;
      let color = rgb(teal);
      for (const [fill, distance] of shapes) {
        const cover = Math.max(0, Math.min(1, 0.5 - distance(x, y) * scale / unit));
        if (cover > 0) color = color.map((value, i) => value + (rgb(fill)[i] - value) * cover);
      }
      const alpha = round ? Math.max(0, Math.min(1, 0.5 - inBox(bx, by, 0, 0, 192, 192, 43) / unit)) : 1;
      raw.set([...color.map(Math.round), Math.round(alpha * 255)], rowStart + 1 + px * 4);
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// iPhone과 iPad는 아이콘을 주소로 기억한다. 그림을 바꾸면 파일 이름도 바꿔야 새 그림이 나온다.
const targets = [
  ['tracelab-32.png', 32, small, { round: true }],
  ['tracelab-180.png', 180, picture],
  ['tracelab-192.png', 192, picture],
  ['tracelab-512.png', 512, picture],
  ['tracelab-maskable-512.png', 512, picture, { scale: 0.78 }],
];

for (const [name, size, shapes, options] of targets) {
  fs.writeFileSync(path.join(iconsDir, name), renderIconPng(size, shapes, options));
}
console.log('[generate-icons] Generated SVG and PNG app icons in public/icons/');
