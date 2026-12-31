// 화면과 서버가 같이 쓰는 순수 함수
export const NAME = '아무데나 좋다면서요';
export const km = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.3 * Math.cos(a[0] * Math.PI / 180));
const DAY = '일월화수목금토';
export function sayDate(d) { const [y, m, x] = d.split('-').map(Number); return `${m}월 ${x}일 ${DAY[new Date(Date.UTC(y, m - 1, x)).getUTCDay()]}`; }
export function sayTime(t) { const [h, m] = t.split(':').map(Number); const p = h < 11 ? '아침' : h < 17 ? '낮' : '저녁'; return `${p} ${h > 12 ? h - 12 : h}시${m ? ' 반' : ''}`; }
export const sayWhen = (w) => `${sayDate(w.d)} ${sayTime(w.t)}`;
export const menuLine = (p) => (p.m?.length ? p.m.slice(0, 2).join(', ') : p.k);

// 다 고른 뒤 한 곳을 정한다: 가장 적게 내려간 곳들 가운데 고른 장소에서 가까운 순
export function decide(places, votes, spot) {
  const n = places.map((_, i) => votes.filter((v) => v.includes(i)).length), low = Math.min(...n);
  const far = (i) => (spot?.p && places[i].p ? km(places[i].p, spot.p) : 99);
  const keep = n.map((x, i) => i).filter((i) => n[i] === low).sort((a, b) => far(a) - far(b) || a - b);
  return { pick: keep[0], keep, clean: low === 0 };
}
export const validDate = (d) => /^20\d\d-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d));
export const validTime = (t) => /^([01]\d|2[0-3]):(00|30)$/.test(t);
