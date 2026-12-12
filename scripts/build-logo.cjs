// Builds the fliq wordmark + icon SVGs from Bricolage Grotesque 800 outlines.
// Needs: npm i -D opentype.js @fontsource/bricolage-grotesque  (run from a scratch folder, outputs SVGs to cwd)
const fs = require('fs');
const opentype = require('opentype.js');
const _b = fs.readFileSync('node_modules/@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff'); const font = opentype.parse(_b.buffer.slice(_b.byteOffset, _b.byteOffset + _b.byteLength));
const SIZE = 200;
const TRACK = -6; // tight tracking

// Lay out glyphs manually for tracking + kerning.
const text = 'fliq';
let x = 0;
const parts = [];
const glyphs = [...text].map((c) => font.charToGlyph(c));
glyphs.forEach((g, i) => {
  const p = g.getPath(x, 0, SIZE);
  parts.push({ ch: text[i], path: p, x });
  const kern = i < glyphs.length - 1 ? font.getKerningValue(g, glyphs[i + 1]) : 0;
  x += (g.advanceWidth + kern) * (SIZE / font.unitsPerEm) + TRACK;
});
const width = x - TRACK;

// Split the "i" into contours: stem + dot. Dot = contour with the smallest y (highest on screen).
function contours(path) {
  const out = []; let cur = [];
  for (const c of path.commands) { if (c.type === 'M' && cur.length) { out.push(cur); cur = []; } cur.push(c); }
  if (cur.length) out.push(cur);
  return out;
}
function bbox(cmds) {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const c of cmds) for (const [a, b] of [[c.x, c.y], [c.x1, c.y1], [c.x2, c.y2]]) if (a !== undefined) { x1 = Math.min(x1, a); x2 = Math.max(x2, a); y1 = Math.min(y1, b); y2 = Math.max(y2, b); }
  return { x1, y1, x2, y2, w: x2 - x1, h: y2 - y1, cx: (x1 + x2) / 2, cy: (y1 + y2) / 2 };
}
const toD = (cmds) => cmds.map((c) => c.type === 'Z' ? 'Z' : c.type === 'M' || c.type === 'L' ? `${c.type}${c.x.toFixed(2)} ${c.y.toFixed(2)}` : c.type === 'Q' ? `Q${c.x1.toFixed(2)} ${c.y1.toFixed(2)} ${c.x.toFixed(2)} ${c.y.toFixed(2)}` : `C${c.x1.toFixed(2)} ${c.y1.toFixed(2)} ${c.x2.toFixed(2)} ${c.y2.toFixed(2)} ${c.x.toFixed(2)} ${c.y.toFixed(2)}`).join('');

const iPart = parts.find((p) => p.ch === 'i');
const iC = contours(iPart.path).map((c) => ({ c, b: bbox(c) })).sort((a, b) => a.b.y1 - b.b.y1);
const dot = iC[0].b, stem = iC[1].b;

// Rounded play triangle, optically centred (triangles look left-heavy, so nudge right).
function playTri(cx, cy, h, r) {
  const w = h * 0.92;
  const pts = [[cx - w * 0.42, cy - h / 2], [cx + w * 0.58, cy], [cx - w * 0.42, cy + h / 2]];
  // rounded corners via quadratic curves
  let d = '';
  for (let i = 0; i < 3; i++) {
    const p0 = pts[(i + 2) % 3], p1 = pts[i], p2 = pts[(i + 1) % 3];
    const v1 = [p0[0] - p1[0], p0[1] - p1[1]], v2 = [p2[0] - p1[0], p2[1] - p1[1]];
    const l1 = Math.hypot(...v1), l2 = Math.hypot(...v2);
    const a = [p1[0] + (v1[0] / l1) * r, p1[1] + (v1[1] / l1) * r];
    const b = [p1[0] + (v2[0] / l2) * r, p1[1] + (v2[1] / l2) * r];
    d += (i === 0 ? `M${a[0].toFixed(2)} ${a[1].toFixed(2)}` : `L${a[0].toFixed(2)} ${a[1].toFixed(2)}`) + `Q${p1[0].toFixed(2)} ${p1[1].toFixed(2)} ${b[0].toFixed(2)} ${b[1].toFixed(2)}`;
  }
  return d + 'Z';
}
// Size the play mark from the dot: slightly larger than the round dot so it reads, sitting on the same baseline gap.
const gap = stem.y1 - dot.y2;
const lTop = bbox(parts.find((p) => p.ch === 'l').path.commands).y1;
// Top of the play mark sits exactly on the ascender line; same gap to the stem as the original dot.
const triH = (stem.y1 - gap * 0.6) - lTop;
const triCy = lTop + triH / 2;
const tri = playTri(stem.x1 + triH * 0.92 * 0.42 + stem.w * 0.04, triCy, triH, triH * 0.15);

const letters = parts.filter((p) => p.ch !== 'i').map((p) => toD(p.path.commands)).join('') + toD(iC[1].c);
const all = [...parts.map((p) => bbox(p.path.commands))];
const top = Math.min(triCy - triH / 2, ...all.map((b) => b.y1)), bottom = Math.max(...all.map((b) => b.y2));
const pad = 24;
const vb = { x: -pad, y: top - pad, w: width + pad * 2, h: bottom - top + pad * 2 };

const grad = `<linearGradient id="fg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF3B5C"/><stop offset="1" stop-color="#FF8A3D"/></linearGradient>`;
const wordmark = (ink) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}"><defs>${grad}</defs><path d="${letters}" fill="${ink}"/><path d="${tri}" fill="url(#fg)"/></svg>`;
fs.writeFileSync('wordmark-light.svg', wordmark('#F4F3F1'));
fs.writeFileSync('wordmark-dark.svg', wordmark('#0B0B0D'));

// App icon: the "i" (stem + play dot) monogram, big and bold, centred in a squircle.
const iTop = triCy - triH / 2, iBot = stem.y2, iH = iBot - iTop;
const iconInner = (S, scale) => {
  const s = (S * scale) / iH;
  const cx = S / 2, cy = S / 2;
  const tx = cx - stem.cx * s, ty = cy - (iTop + iH / 2) * s;
  return `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(4)})"><path d="${toD(iC[1].c)}" fill="#F4F3F1"/><path d="${tri}" fill="url(#fg)"/></g>`;
};
const squircle = (S) => { const r = S * 0.2237; return `<rect width="${S}" height="${S}" rx="${r}" fill="#0E0E12"/>`; };
const icon = (S, opts = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}"><defs>${grad}<radialGradient id="glow" cx="0.5" cy="0.28" r="0.75"><stop offset="0" stop-color="#FF5A4D" stop-opacity=".28"/><stop offset="1" stop-color="#FF5A4D" stop-opacity="0"/></radialGradient></defs>${opts.full ? `<rect width="${S}" height="${S}" fill="#0E0E12"/>` : squircle(S)}<rect width="${S}" height="${S}" rx="${opts.full ? 0 : S * 0.2237}" fill="url(#glow)"/>${iconInner(S, opts.full ? 0.5 : 0.62)}</svg>`;
const wmIcon = (S, full) => {
  const scale = full ? 0.56 : 0.7; // maskable keeps the mark inside the 80% safe zone
  const contentW = width, contentTop = Math.min(triCy - triH / 2, lTop), contentBot = Math.max(...parts.map((p) => bbox(p.path.commands).y2));
  const xh = stem.y1; // optical centre on the x-height band, not the descender
  const s = (S * scale) / contentW;
  const tx = S / 2 - (contentW / 2) * s;
  const ty = S / 2 - ((contentTop + 0) / 2) * s - 0.06 * S;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}"><defs>${grad}<radialGradient id="glow" cx="0.5" cy="0.15" r="0.8"><stop offset="0" stop-color="#FF4D5E" stop-opacity=".13"/><stop offset="1" stop-color="#FF4D4D" stop-opacity="0"/></radialGradient></defs>${full ? `<rect width="${S}" height="${S}" fill="#0E0E12"/>` : squircle(S)}<rect width="${S}" height="${S}" rx="${full ? 0 : S * 0.2237}" fill="url(#glow)"/><g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(4)})"><path d="${letters}" fill="#F4F3F1"/><path d="${tri}" fill="url(#fg)"/></g></svg>`;
};
fs.writeFileSync('icon.svg', wmIcon(512, false));
fs.writeFileSync('icon-maskable.svg', wmIcon(512, true));
// Mark only (for the nav), transparent.
const markS = 64;
fs.writeFileSync('mark.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${markS} ${markS}"><defs>${grad}</defs>${iconInner(markS, 0.9)}</svg>`);
console.log({ width, dot, stem, triH, vb });
