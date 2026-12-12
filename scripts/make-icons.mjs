// Renders PNG app icons from the brand SVGs in public/brand. Run with: npm run icons
import sharp from "sharp";
import { readFileSync, copyFileSync } from "node:fs";

const icon = readFileSync("public/brand/fliq-icon.svg");
const mask = readFileSync("public/brand/fliq-icon-maskable.svg");
const out = (svg, size, name) => sharp(svg, { density: 300 }).resize(size, size).png().toFile(`public/icons/${name}`);

await out(icon, 192, "icon-192.png");
await out(icon, 512, "icon-512.png");
await out(mask, 512, "maskable-512.png");
await out(mask, 180, "apple-touch-icon.png");
await out(icon, 32, "favicon-32.png");
copyFileSync("public/brand/fliq-icon.svg", "public/icons/icon.svg");
copyFileSync("public/icons/favicon-32.png", "app/icon.png");
console.log("icons written");
