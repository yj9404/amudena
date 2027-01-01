// 화면과 서버가 같이 쓰는 순수 함수
export const NAME = '아무데나 좋다면서요';
export const km = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.3 * Math.cos(a[0] * Math.PI / 180));
const DAY = '일월화수목금토';
export function sayDate(d) { const [y, m, x] = d.split('-').map(Number); return `${m}월 ${x}일 ${DAY[new Date(Date.UTC(y, m - 1, x)).getUTCDay()]}`; }
export function sayTime(t) { const [h, m] = t.split(':').map(Number); const p = h < 11 ? '아침' : h < 17 ? '낮' : '저녁'; return `${p} ${h > 12 ? h - 12 : h}시${m ? ' 반' : ''}`; }
// 첫 화면 제목에 쓰는 날짜: 이번 주 안이면 요일로, 멀면 날짜로
export function askWhen(w, today = seoul()) { const n = Math.round((Date.parse(w.d) - Date.parse(today)) / 864e5), day = n === 0 ? '오늘' : n === 1 ? '내일' : n > 1 && n < 7 ? `${DAY[new Date(w.d).getUTCDay()]}요일` : sayDate(w.d); return `${day} ${sayTime(w.t)}`; }
export const eun = (s) => { const c = s.trim().at(-1).charCodeAt(0) - 0xac00; return `${s}${c >= 0 && c < 11172 ? (c % 28 ? '은' : '는') : '은(는)'}`; };
export const sayWhen = (w) => `${sayDate(w.d)} ${sayTime(w.t)}`;
// 총무가 직접 넣은 집: GenRank 근거·거리·메뉴가 없으므로 어디서나 '직접 추가'로 보인다
export const cleanName = (s) => String(s ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cf}<>]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 20);
export const ownPlace = (n) => ({ n, me: 1, s: 'me:' + n, t: '직접', k: '직접 추가', m: [], f: [], v: '', c: 'cover' });
export const OWN_MAX = 2; // 한 상(8곳)에 두 곳까지
export const menuLine = (p) => (p.m?.length ? p.m.slice(0, 2).join(', ') : p.k);

export const distLine = (p, spot) => { if (!p.p || !spot?.p) return ''; const m = km(p.p, spot.p), at = spot.n.replace(/ 근처$/, ''); return p.e ? `${p.e} 근처` : m < .95 ? `${at}에서 ${Math.max(50, Math.round(m * 20) * 50)}m` : `${at}에서 ${m.toFixed(1)}km`; };
export const seoul = (add = 0) => new Date(Date.now() + 9 * 3600e3 + add * 864e5).toISOString().slice(0, 10);
export function nextFriday() { const w = new Date(Date.now() + 9 * 3600e3).getUTCDay(); return seoul(((5 - w + 4) % 7) + 3); }
export const firstPlan = (spot) => ({ spot, d: nextFriday(), t: '19:00', people: 6, count: 8, foods: ['한식', '중식', '일식', '양식'] });

// 다 고른 뒤 한 곳을 정한다: 가장 적게 내려간 곳들 가운데 고른 장소에서 가까운 순.
// 거리를 모르는 집이 섞였거나 거리까지 같으면 정하지 않고(pick: null) 총무에게 맡긴다
export function decide(places, votes, spot) {
  const n = places.map((_, i) => votes.filter((v) => v.includes(i)).length), low = Math.min(...n);
  const far = (i) => (spot?.p && places[i].p ? km(places[i].p, spot.p) : 99);
  const keep = n.map((x, i) => i).filter((i) => n[i] === low).sort((a, b) => far(a) - far(b) || a - b);
  const tie = keep.length > 1 && (keep.some((i) => far(i) === 99) || far(keep[0]) === far(keep[1]));
  return { pick: tie ? null : keep[0], keep, tie, clean: low === 0 };
}
// 결과 화면과 역 페이지에 쓰는 사실 한 줄. z = [AI가 말한 음식점, 그중 방·단체석까지 말한 집, 메뉴가 나온 집, 다섯 가지를 다 피할 수 있는 집]
export const roomFact = (s) => { const w = /구$|시$|군$/.test(s.n) ? s.n : `${s.n.replace(/ 근처$/, '')} 주변`; return s.z[1] ? `AI가 말한 ${w} 음식점 ${s.z[0]}곳 중 방이나 단체석까지 알려 준 곳은 ${s.z[1]}곳이에요.` : `AI가 말한 ${w} 음식점 ${s.z[0]}곳 중 방이나 단체석까지 알려 준 곳은 없어요.`; };
export const validDate = (d) => /^20\d\d-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d));
export const validTime = (t) => /^([01]\d|2[0-3]):(00|30)$/.test(t);
