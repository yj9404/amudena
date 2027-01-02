// 상에 올릴 후보 데이터 만들기
//  1) GenRank: 지역별 "맛집·카페 추천해 줘" 질문에 AI들이 답한 가게 이름과 설명 (원본은 data-cache/에만 두고 커밋하지 않는다)
//  2) 소상공인시장진흥공단 상가(상권)정보: 가게 주소와 좌표
//  3) 국가철도공단 도시철도역사정보: 역 좌표
// 결과: public/data/spots.json(고를 수 있는 역·동네), public/data/r/{지역}.json(가게)
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { execFileSync } from 'node:child_process';
import { GenRank } from './lib/genrank.mjs';
import { ROOT, readJson, writeJson, requireEnv, log } from './lib/util.mjs';
import { findMenus, findTraits, SHOP_KIND, BY_KEY, SHAPE_TYPE } from './lib/menu.mjs';
import { buildIndex, locate, norm, km } from './lib/match.mjs';
import { sentences, aboutPlace, isPlace } from './lib/answers.mjs';

const CACHE = path.join(ROOT, 'data-cache'), OUT = path.join(ROOT, 'public/data');
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; amudena-build)' };
fs.mkdirSync(CACHE, { recursive: true });

// ── 1. GenRank ─────────────────────────────────────────
async function genrank() {
  const file = path.join(CACHE, 'dining.json'); const prev = await readJson(file, null);
  const sunday = new Date(Date.now() + 9 * 3600e3).getUTCDay() === 0; // 일요일(KST)엔 한도가 줄어 새로 받지 않는다
  if (prev && (sunday || !process.env.GENRANK_API_KEY)) return prev;
  const g = new GenRank(requireEnv('GENRANK_API_KEY'));
  const week = ((await g.runs('regional', 4)).runs ?? []).filter((r) => r.status === 'completed').map((r) => r.week_start).sort().at(-1);
  if (prev?.week === week) return prev;
  const reg = (await g.regions()).regions ?? [];
  const qs = reg.flatMap((r) => (r.leaves ?? []).filter((l) => l.published && BY_KEY[l.key] || l.published && l.key === 'places-dining').map((l) => ({ slug: `${l.key}--${r.slug}`, key: l.key, region: r.slug })));
  const results = {};
  try { for (let i = 0; i < qs.length; i += 50) for (const r of (await g.results(qs.slice(i, i + 50).map((q) => q.slug))).results ?? []) results[r.question.slug] = r; }
  catch (e) { if (prev) { log('이번 주를 다 못 받아 지난 주로 만듭니다:', e.message); return prev; } throw e; }
  const raw = { week, qs, results, regions: reg.map(({ leaves, ...r }) => r) };
  await writeJson(file, raw); return raw;
}

// ── 2. 가게 위치 ───────────────────────────────────────
async function portalZip(id, to) {
  if (fs.existsSync(to)) return;
  const page = `https://www.data.go.kr/data/${id}/fileData.do`, h = await (await fetch(page, { headers: UA })).text();
  const pk = h.match(/publicDataDetailPk" value="([^"]+)"/)[1];
  const j = await (await fetch(`https://www.data.go.kr/tcs/dss/selectFileDataDownload.do?publicDataPk=${id}&publicDataDetailPk=${encodeURIComponent(pk)}&fileDetailSn=1`, { headers: { ...UA, Referer: page } })).json();
  const r = await fetch(`https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId=${j.atchFileId ?? j.fileDataRegistVO?.atchFileId}&fileDetailSn=${j.fileDetailSn ?? 1}`, { headers: { ...UA, Referer: page } });
  fs.writeFileSync(to, Buffer.from(await r.arrayBuffer())); log(`상가정보 ${fs.statSync(to).size}바이트`);
}
function csvLine(l) { const o = []; let q = false, c = ''; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { o.push(c); c = ''; } else if (ch !== '\r') c += ch; } o.push(c); return o; }
const SIDO = { seoul: '서울', gg: '경기', busan: '부산', daegu: '대구', incheon: '인천', daejeon: '대전', gwangju: '전남광주', ulsan: '울산', sejong: '세종', jeju: '제주', asan: '충남', cheonan: '충남', cheongju: '충북', changwon: '경남', gimhae: '경남', yangsan: '경남', jinju: '경남', chuncheon: '강원', wonju: '강원', gangneung: '강원', gumi: '경북', pohang: '경북', iksan: '전북', jeonju: '전북', mokpo: '전남광주', suncheon: '전남광주', yeosu: '전남광주' };
const sidoOf = (slug) => SIDO[slug] ?? SIDO[slug.split('-')[0]];
async function shopsOf(sidos) {
  const zip = path.join(CACHE, 'shops.zip'), dir = path.join(CACHE, 'shops');
  await portalZip('15083033', zip);
  if (!fs.existsSync(dir)) { fs.mkdirSync(dir); execFileSync('python3', ['-I', '-c', 'import zipfile,sys\nz=zipfile.ZipFile(sys.argv[1])\nfor i in z.infolist():\n n=i.filename\n if not i.flag_bits&0x800: n=n.encode("cp437").decode("cp949","replace")\n n=n.split("/")[-1]\n if n.endswith(".csv"): open(sys.argv[2]+"/"+n,"wb").write(z.read(i))', zip, dir]); }
  const out = {}; let asof = '';
  for (const f of fs.readdirSync(dir)) {
    const sido = f.match(/_([가-힣]+)_(\d{6})\.csv$/); if (!sido || !sidos.has(sido[1])) continue; asof = sido[2];
    let H = null; const rows = [];
    for await (const l of readline.createInterface({ input: fs.createReadStream(path.join(dir, f)), crlfDelay: Infinity })) {
      if (!H) { H = csvLine(l.replace(/^\uFEFF/, '')); continue; }
      if (!l.includes('"음식"') && !l.includes(',음식,')) continue;
      const v = csvLine(l), g = (k) => v[H.indexOf(k)];
      if (g('상권업종대분류명') !== '음식' || !Number(g('위도'))) continue;
      rows.push({ id: g('상가업소번호'), n: g('상호명'), b: g('지점명'), k: g('상권업종소분류명'), gu: g('시군구명'), dong: g('법정동명'), addr: g('도로명주소') || g('지번주소'), lat: Number(g('위도')), lon: Number(g('경도')) });
    }
    out[sido[1]] = rows; log(`${sido[1]} 음식점 ${rows.length}`);
  }
  return { shops: out, asof };
}

// ── 3. 역 ──────────────────────────────────────────────
async function stations() {
  const x = path.join(CACHE, 'station.xlsx');
  if (!fs.existsSync(x)) fs.writeFileSync(x, Buffer.from(await (await fetch('https://data.kric.go.kr/rips/dataset/download.file?type=filedata&id=32&operation=1', { headers: UA })).arrayBuffer()));
  const un = (p) => execFileSync('unzip', ['-p', x, p], { maxBuffer: 1 << 28 }).toString();
  const dec = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  let ss = []; try { ss = [...un('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => dec(m[1].replace(/<rPh[\s\S]*?<\/rPh>/g, ''))); } catch { /* 문자열이 칸 안에 있는 파일 */ }
  const rows = [...un('xl/worksheets/sheet1.xml').matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map((m) => { const o = {}; for (const c of m[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*)>([\s\S]*?)<\/c>/g)) { const v = c[3].match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? c[3]; o[c[1]] = /t="s"/.test(c[2]) ? ss[Number(v)] : dec(v); } return o; });
  const col = Object.fromEntries(Object.entries(rows[0]).map(([k, v]) => [v, k])); const list = [];
  for (const r of rows.slice(1)) {
    const n = String(r[col['역사명']] ?? '').replace(/\(.*$/, '').replace(/역$/, '').trim(), lat = Number(r[col['역위도']]), lon = Number(r[col['역경도']]);
    if (!n || !(lat > 33 && lat < 39) || !(lon > 125 && lon < 130)) continue;
    const line = String(r[col['노선명']] ?? '').replace(/^.*?(\d+호선)$/, '$1').replace(/^수도권 (광역철도|경량도시철도|도시철도) ?/, '').trim();
    const same = list.find((s) => s.n === n && km([s.lat, s.lon], [lat, lon]) < 1.2);
    if (same) { if (!same.lines.includes(line)) same.lines.push(line); } else list.push({ n, lat, lon, lines: [line] });
  }
  return list;
}

// ── 붙이기 ─────────────────────────────────────────────
const raw = await genrank();
if (!process.argv.includes('--force') && raw.week === (await readJson(path.join(OUT, 'spots.json'), {})).week) { console.log(`::notice title=후보 데이터::이미 ${raw.week} 주 데이터입니다`); process.exit(0); }
// 질문을 한 글자로 줄여 적는다(가게가 나온 질문, 지역에 있는 질문). 주소는 src/pages.js의 question이 만든다
const QK = { 'places-dining': 'd', 'places-dining-korean': 'k', 'places-dining-chinese': 'c', 'places-dining-japanese': 'j', 'places-dining-western': 'w', 'places-cafes': 'f' };
const letters = (keys) => Object.keys(QK).filter((k) => keys.includes(k)).map((k) => QK[k]).join('');
const active = raw.regions.filter((r) => raw.qs.some((q) => q.region === r.slug));
const { shops, asof } = await shopsOf(new Set(active.map((r) => sidoOf(r.slug))));
const STN = await stations(); log(`역 ${STN.length}`);
const EVERY = [], spots = [], stat = { shop: 0, near: 0, none: 0 }, all = [];
fs.rmSync(path.join(OUT, 'r'), { recursive: true, force: true });
for (const reg of active) {
  const S = shops[sidoOf(reg.slug)] ?? [], last = reg.name_ko;
  let mine = reg.level === 'sido' ? S : S.filter((s) => s.gu === last || s.gu.startsWith(last + ' '));
  if (reg.level === 'sido' && reg.slug === 'gwangju') mine = S.filter((s) => /^(동구|서구|남구|북구|광산구)$/.test(s.gu));
  if (!mine.length) { log(`가게 목록 없음: ${reg.slug} ${last}`); }
  const box = mine.reduce((b, s) => [Math.min(b[0], s.lat), Math.max(b[1], s.lat), Math.min(b[2], s.lon), Math.max(b[3], s.lon)], [99, 0, 999, 0]);
  const inBox = (p, m = .012) => p.lat > box[0] - m && p.lat < box[1] + m && p.lon > box[2] - m && p.lon < box[3] + m;
  const st = STN.filter((s) => inBox(s)), ix = buildIndex(mine), wide = reg.level === 'sido' ? null : buildIndex(S.filter((s) => inBox(s, .01)));
  const guNames = [...new Set([last.replace(/(특별자치시|특별자치도|광역시|시|구)$/, ''), last, ...(reg.aliases ?? []).filter((a) => !/역$/.test(a))].flatMap((x) => [x, x.split(' ').at(-1)]))].filter((x) => x && !st.some((s) => s.n === x && !last.startsWith(x)));
  const M = new Map();
  for (const q of raw.qs.filter((q) => q.region === reg.slug)) {
    const res = raw.results[q.slug]; if (!res) continue;
    for (const a of res.responses ?? []) {
      const list = sentences(a.response_text), names = (a.entities ?? []).map((e) => e.name).filter(Boolean);
      for (const e of a.entities ?? []) {
        if (!e?.name || !isPlace(e.name)) continue;
        const o = M.get(e.slug ?? e.name) ?? { name: e.name.trim(), slug: e.slug, q: q.slug, keys: new Set(), n: 0, about: [] };
        o.n++; o.keys.add(q.key); o.about.push(...aboutPlace(list, e.name, names)); M.set(e.slug ?? e.name, o);
      }
    }
  }
  const seen = new Map();
  for (const o of M.values()) {
    let hit = locate(o.name, ix, st, guNames); if (!hit?.shop && wide) { const h2 = locate(o.name, wide, st, guNames); if (h2?.shop && (hit?.near || norm(h2.shop.n).length >= 4)) hit = h2; }
    const s = hit?.shop, kind = s && SHOP_KIND[s.k];
    if (s && /구내식당|유흥/.test(s.k)) continue;
    const text = o.about.join(' '), menus = findMenus(o.name + ' . ' + text), key = [...o.keys].find((k) => BY_KEY[k]), base = kind ?? BY_KEY[key];
    const first = menus[0]; let type = kind?.t ?? BY_KEY[key]?.t ?? SHAPE_TYPE[first?.shape] ?? '기타';
    if (key === 'places-cafes' && type !== '카페') type = '카페';
    if (type === '술집' && BY_KEY[key]) type = BY_KEY[key].t;
    const fit = menus.filter((m) => type === '카페' || !['coffee', 'tea', 'bread', 'cake', 'bingsu', 'wine'].includes(m.shape));
    const shape = (fit[0] ?? base ?? {}).shape ?? 'pot';
    const avoid = [...new Set((fit.length ? fit.slice(0, 2).map((m) => m.avoid) : [base?.avoid ?? '']).join(''))].join('');
    const p = { n: o.name, s: o.slug, t: type, m: [...new Set(fit.map((m) => m.w))].slice(0, 3), k: base?.label ?? type, f: findTraits(o.about), c: shape, v: avoid, w: o.n >= 3 ? 1 : 0, q: letters([...o.keys]) }; // 몇 번 나왔는지는 공개 데이터에 남기지 않는다(자주 나온 집인지만)
    if (s) { p.p = [Math.round(s.lat * 1e5) / 1e5, Math.round(s.lon * 1e5) / 1e5]; p.a = s.addr.replace(/^(\S+?)(특별시|광역시|특별자치시|특별자치도|도) /, '$1 '); p.i = s.id; stat.shop++; }
    else if (hit?.near) { p.p = [hit.near.lat, hit.near.lon].map((x) => Math.round(x * 1e4) / 1e4); p.e = hit.near.n; stat.near++; } else stat.none++;
    const k = s ? s.id : norm(o.name.replace(/\([^)]*\)/g, '')), dup = seen.get(k);
    if (dup) { dup.w ||= p.w; if (p.m.length > dup.m.length) Object.assign(dup, { m: p.m, c: p.c, v: p.v }); dup.f = [...new Set([...dup.f, ...p.f])]; continue; }
    seen.set(k, p);
  }
  const list = [...seen.values()].sort((a, b) => a.n.localeCompare(b.n, 'ko'));
  await writeJson(path.join(OUT, 'r', `${reg.slug}.json`), list);
  all.push(...list.filter((p) => p.p).map((p) => ({ p: p.p, r: reg.slug, i: p.i ?? p.n, food: p.t !== '카페', known: p.m.length > 0, any: !p.v, room: p.f.includes('방 있음') || p.f.includes('단체석') })));
  EVERY.push(...list.map((p) => ({ i: p.i ?? reg.slug + p.n, food: p.t !== '카페', known: p.m.length > 0, any: !p.v, room: p.f.includes('방 있음') || p.f.includes('단체석') })));
  spots.push({ z: list, n: last, k: '구', sub: `${sidoOf(reg.slug)}${reg.level === 'sido' ? ' 전체' : ''}`, a: reg.aliases ?? [], r: [reg.slug], c: list.length, q: letters(raw.qs.filter((q) => q.region === reg.slug).map((q) => q.key)), st });
  // 동네(법정동): 그 동의 음식점 좌표 가운데
  if (mine.length) { const D = {}; for (const s of mine) (D[s.dong.replace(/\d+가$/, '')] ??= []).push(s); for (const [n, l] of Object.entries(D)) if (l.length >= 25 && /(동|가|읍|면|로)$/.test(n)) { const mid = (k) => l.map((s) => s[k]).sort((a, b) => a - b)[l.length >> 1]; spots.push({ n, k: '동', sub: `${sidoOf(reg.slug)} ${last}`, p: [mid('lat'), mid('lon')] }); } }
}
// 모임 총무가 궁금해할 사실: AI가 방·단체석까지 말한 집, 회·돼지·소·닭·밀가루를 다 피할 수 있는 집(메뉴가 나온 집만 센다)
const count = (l) => { const u = [...new Map(l.filter((x) => x.food).map((x) => [x.i, x])).values()], k = u.filter((x) => x.known); return [u.length, u.filter((x) => x.room).length, k.length, k.filter((x) => x.any).length]; };
const near = (p, r) => all.filter((x) => km(x.p, p) <= r);
const byCount = (a, l) => { const n = (r) => a.filter((x) => x.r === r).length * 1e4 + l.filter((x) => x.r === r).length; return [...new Set(l.map((x) => x.r))].sort((x, y) => n(y) - n(x)); }; // 가까운 가게가 많은 지역부터
const put = [];
for (const s of STN) spots.push({ n: s.n + '역', k: '역', sub: s.lines.slice(0, 3).join(' · '), p: [s.lat, s.lon] });
for (const s of spots) {
  delete s.st; if (s.k === '구') { s.z = count(s.z.map((p) => ({ i: p.i ?? p.n, food: p.t !== '카페', known: p.m.length > 0, any: !p.v, room: p.f.includes('방 있음') || p.f.includes('단체석') }))); put.push(s); continue; }
  const l = near(s.p, 2.5), food = new Set(l.filter((x) => x.food).map((x) => x.i)); if (food.size < 8) continue;
  if (put.some((o) => o.k === s.k && o.n === s.n && o.p && km(o.p, s.p) < 1.5)) continue;
  put.push({ n: s.n, k: s.k, sub: s.sub, p: s.p.map((x) => Math.round(x * 1e4) / 1e4), r: byCount(near(s.p, 1.2), l), c: food.size, z: count(near(s.p, 1.2)) });
}
await writeJson(path.join(OUT, 'spots.json'), { week: raw.week, shops: asof, z: count(EVERY), spots: put });
const nums = { 주: raw.week, 상가기준: asof, 지역: active.length, 역: put.filter((s) => s.k === '역').length, 동: put.filter((s) => s.k === '동').length, 주소찾음: stat.shop, 역이름으로: stat.near, 모름: stat.none, 전체: count(EVERY) };
log(JSON.stringify(nums)); console.log(`::notice title=후보 데이터::${JSON.stringify(nums)}`);
