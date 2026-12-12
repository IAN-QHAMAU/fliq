// Renders the app icons from SVG. Run with: npm run icons
import sharp from "sharp";
import { writeFileSync, mkdirSync } from "node:fs";

const mark = (pad) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ff3b5c"/><stop offset="1" stop-color="#ff8a3d"/>
    </linearGradient>
    <radialGradient id="r" cx="0.3" cy="0.2" r="0.9">
      <stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="512" height="512" rx="${pad ? 0 : 116}" fill="url(#g)"/>
  <rect width="512" height="512" rx="${pad ? 0 : 116}" fill="url(#r)"/>
  <g transform="translate(256 256) scale(${pad ? 0.72 : 1}) translate(-256 -256)">
    <path d="M196 140v232c0 13 14 21 25 14l184-116c10-6 10-21 0-28L221 126c-11-7-25 1-25 14Z" fill="#fff"/>
  </g>
</svg>`;

mkdirSync("public/icons", { recursive: true });
writeFileSync("public/icons/icon.svg", mark(false).trim());
const render = (svg, size, out) => sharp(Buffer.from(svg)).resize(size, size).png().toFile(`public/icons/${out}`);
await render(mark(false), 192, "icon-192.png");
await render(mark(false), 512, "icon-512.png");
await render(mark(true), 512, "maskable-512.png");
await render(mark(true), 180, "apple-touch-icon.png");
await render(mark(false), 32, "favicon-32.png");
console.log("icons written");
