// AI가 말한 가게 이름을 공공 가게 목록(상가정보)과 맞춘다. 순수 함수만 둔다.
const P = /[\s·・.,'"`’‘“”!?&+\-_/\\()[\]{}<>|:;~@#*^%$]/g;
export const norm = (s) => String(s ?? '').toLowerCase().replace(P, '');
export const km = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.3 * Math.cos(a[0] * Math.PI / 180));
const TAIL = /(본점|직영점|점)$/;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function buildIndex(shops) {
  const by = new Map();
  const add = (k, s) => { if (k) (by.get(k) ?? by.set(k, []).get(k)).push(s); };
  for (const s of shops) { const a = norm(s.n), b = norm(s.b); for (const k of new Set([a, a + b, b && !b.endsWith('점') ? a + b + '점' : a + b])) add(k, s); }
  const keys = [...by.keys()].sort();
  return { by, keys };
}
function startsWith(ix, k) { // 정렬된 이름에서 앞이 같은 것
  let lo = 0, hi = ix.keys.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ix.keys[m] < k) lo = m + 1; else hi = m; }
  const out = []; for (; lo < ix.keys.length && ix.keys[lo].startsWith(k); lo++) out.push(...ix.by.get(ix.keys[lo])); return out;
}
const uniq = (l) => [...new Map(l.map((s) => [s.lat + ',' + s.lon, s])).values()];

// 이름에 든 역 이름(예: '신논현점' → 신논현). 구 이름과 같은 역은 '역'이 붙었을 때만 본다.
export function stationIn(name, stations, guNames = []) {
  const s = String(name).replace(/[()[\]]/g, ' '); let best = null;
  for (const st of stations) {
    if (st.n.length < 2) continue;
    const amb = guNames.includes(st.n), re = new RegExp(`${esc(st.n)}(${amb ? '역' : '역|본점|직영점|점|\\s|$'})`);
    if (re.test(s) && (!best || st.n.length > best.n.length)) best = st;
  }
  return best;
}

/** @returns {{shop?:object, near?:object}|null} shop=주소까지 찾음, near=이름 속 역으로만 짐작 */
export function locate(name, ix, stations, guNames) {
  const st = stationIn(name, stations, guNames), base = name.replace(/\([^)]*\)|\[[^\]]*\]/g, '').trim();
  const par = [...name.matchAll(/\(([^)]+)\)/g)].map((m) => m[1]).filter((p) => !/(점|동|역|인근|구)$/.test(p) && p.length > 1);
  let c = [], loose = false;
  for (const f of [base, ...par]) { c = uniq(ix.by.get(norm(f)) ?? []); if (c.length) break; }
  if (!c.length) {
    const t = base.split(/\s+/); let brand = null, br = '';
    if (t.length > 1 && (/(점|역)$/.test(t.at(-1)) || st || guNames.includes(t.at(-1)))) { brand = t.slice(0, -1).join(' '); br = t.at(-1); }
    if (t.length > 2 && /점$/.test(t.at(-1)) && (/역$/.test(t.at(-2)) || guNames.includes(t.at(-2)))) { brand = t.slice(0, -2).join(' '); br = t.at(-2) + t.at(-1); }
    const k = norm(brand);
    if (k.length >= 2) {
      c = uniq(k.length >= 3 ? startsWith(ix, k) : ix.by.get(k) ?? []);
      const b = norm(br).replace(TAIL, '');
      if (b && !guNames.includes(b)) { const s = c.filter((x) => norm(x.n + x.b).slice(k.length).includes(b)); if (s.length) c = s; }
      loose = true;
    }
  }
  if (!c.length && norm(base).length >= 4) { c = uniq(startsWith(ix, norm(base))); loose = true; }
  if (st && c.length) { // 이름이 가리키는 역에서 먼 가게는 다른 지점이다
    c = c.filter((x) => km([x.lat, x.lon], [st.lat, st.lon]) < 1.3).sort((a, b) => km([a.lat, a.lon], [st.lat, st.lon]) - km([b.lat, b.lon], [st.lat, st.lon]));
    if (c.length > 1 && km([c[0].lat, c[0].lon], [st.lat, st.lon]) < .6 && km([c[1].lat, c[1].lon], [st.lat, st.lon]) > .6) c = c.slice(0, 1);
  }
  if (c.length === 1) {
    const other = norm(c[0].b).replace(TAIL, ''); // 다른 지점 이름이 뚜렷이 붙은 가게를 느슨하게 맞춘 경우는 버린다
    if (loose && other && !guNames.includes(other) && !norm(name).includes(other)) return st ? { near: st } : null;
    return { shop: c[0] };
  }
  return st ? { near: st } : null;
}
