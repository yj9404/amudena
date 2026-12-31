import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function readJson(file, fallback = undefined) {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); }
  catch (e) { if (fallback !== undefined && (e.code === 'ENOENT')) return fallback; throw e; }
}

export async function writeJson(file, data, pretty = false) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, pretty ? 1 : 0));
  await fs.rename(tmp, file);
}

export function requireEnv(name) {
  const v = process.env[name]?.trim();
  if (!v) throw new Error(`${name} 환경 변수가 없습니다. GitHub Actions 비밀값에 등록하세요.`);
  return v;
}

// 비밀값이 로그에 찍히지 않게 가린다.
export function redact(text, ...secrets) {
  let s = String(text);
  for (const k of secrets) if (k) s = s.split(k).join('***').split(encodeURIComponent(k)).join('***');
  return s;
}

export const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
