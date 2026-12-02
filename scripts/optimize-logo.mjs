#!/usr/bin/env node
// Make the site's logo: a lossless WebP at least twice its largest displayed
// size.
//
//   node scripts/optimize-logo.mjs [SOURCE]
//
// SOURCE is the full-size artwork (any format sharp reads). By default it is
// the supplied 2170 x 725 PNG, read from git history (commit c9c750e on main);
// the site used it until this WebP replaced it.
//
// The logo's largest displayed size is 230 CSS px wide (the footer on
// desktop). The WebP keeps the artwork's aspect ratio exactly: the page lays
// the <img> out with the image's own ratio, so even a rounded height would
// move everything below the footer logo by a fraction of a pixel. The
// smallest exact size of at least twice 230 px is 868 x 290 (2170:725 is
// 434:145).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import sharp from "sharp";

const ORIGINAL =
  "c9c750e4ce3997774c73c5587474cf33f38da254:chronos-website/assets/chronos-logo.png";
const OUTPUT = "src/assets/chronos-logo.webp";
const DISPLAY_WIDTH = 230;

const source = process.argv[2]
  ? fs.readFileSync(process.argv[2])
  : execFileSync("git", ["show", ORIGINAL], { maxBuffer: 64 * 1024 * 1024 });

const { width, height } = await sharp(source).metadata();
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const unitW = width / gcd(width, height);
const unitH = height / gcd(width, height);
const scale = Math.ceil((2 * DISPLAY_WIDTH) / unitW);
const [w, h] = [unitW * scale, unitH * scale];
if (w > width) throw new Error(`The source is too small: ${width} x ${height}`);

const info = await sharp(source)
  .resize(w, h)
  .webp({ lossless: true, effort: 6 })
  .toFile(OUTPUT);
console.log(
  `${OUTPUT}: ${info.width} x ${info.height}, ${info.size} bytes (from ${width} x ${height})`,
);
