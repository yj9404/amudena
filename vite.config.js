import { resolve } from 'node:path';
import { readFileSync, readdirSync } from 'node:fs';
// 사이트맵: 첫 화면, 설명, 역과 지역, 가게(메뉴나 위치가 나온 집만)
export function sitemap(root = import.meta.dirname, origin = 'https://amudena.0jin.app') {
  const read = (f) => JSON.parse(readFileSync(resolve(root, 'public/data', f), 'utf8')), S = read('spots.json');
  const spots = new Set(S.spots.filter((s) => s.k !== '동').map((s) => `/s/${encodeURIComponent(s.n)}`)), shops = readdirSync(resolve(root, 'public/data/r')).flatMap((f) => read(`r/${f}`)).filter((p) => p.p || p.m.length).map((p) => `/p/${encodeURIComponent(p.s)}`);
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/about', '/s', ...spots, ...shops].map((p) => `<url><loc>${origin}${p.replace(/'/g, '%27')}</loc><lastmod>${S.week}</lastmod></url>`).join('\n')}</urlset>`;
}
const plugin = { name: 'sitemap', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() }); } };
export default { appType: 'mpa', plugins: [plugin], build: { target: 'es2022', assetsInlineLimit: 0, rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), about: resolve(import.meta.dirname, 'about.html') } } } };
