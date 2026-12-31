// 구운 PNG 폴더를 public/d/*.webp 로 줄인다. 사용: node scripts/sprites/pack.mjs <PNG 폴더>
import sharp from 'sharp';
import { readdirSync } from 'node:fs';
const from = process.argv[2];
for (const f of readdirSync(from)) await sharp(`${from}/${f}`).resize(f === 'cup.png' ? 512 : f.startsWith('x-') ? 640 : 1120).webp({ quality: 82, alphaQuality: 85 }).toFile(new URL(`../../public/d/${f.replace('.png', '.webp')}`, import.meta.url).pathname);
