// 첫 HTML에 들어가는 글. 서버(worker)가 그대로 내보내고, 첫 화면(homeTop·homeBot)은 브라우저(app.js)도 같이 쓴다
import { NAME, km, askWhen, menuLine, distLine, roomFact } from './shared.js';
export const GR = 'https://www.genrank.com/ko-kr', FOODS = ['한식', '중식', '일식', '양식', '카페'];
export const HOT = ['강남역', '신논현역', '홍대입구역', '성수역', '을지로3가역', '여의도역', '잠실역', '판교역', '서면역', '연남동', '합정역', '건대입구역'];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const n = (x) => x.toLocaleString('ko-KR'), pc = (a, b) => `${(a / b * 100).toFixed(1)}%`, day = (w) => `${w.slice(0, 4)}년 ${+w.slice(5, 7)}월 ${+w.slice(8)}일`;
const byName = (a, b) => a.n.localeCompare(b.n, 'ko'), spotUrl = (s) => `/s/${encodeURIComponent(s)}`;
export const entity = (p) => `${GR}/e/${encodeURIComponent(p.s)}`;

// ── 첫 화면 ────────────────────────────────────────────
export const source = (week) => `<p class="src">출처: <a href="${GR}">GenRank.com</a>${week ? ` (${day(week)} 주 측정)` : ''} · <a href="/about">고르는 방법</a></p>`;
const CARET = '<svg viewBox="0 0 12 8" aria-hidden="true"><path d="m1.5 1.5 4.5 4.5 4.5-4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const blank = (v, k, label) => `<button type="button" data-k="${k}" aria-label="${label} 바꾸기, 지금은 ${esc(v)}">${esc(v)}${CARET}</button>`;
export const ask = (P) => `${blank(askWhen(P), 'when', '날짜와 시간')}<br>${blank(P.spot.n, 'spot', '장소')}에서 ${blank(`${P.people}명`, 'people', '인원')},<br>아무데나 좋다면서요?`; // 제목이 곧 입력 칸
export const askSize = (P) => (P.spot.n.length > 8 ? 'ask xlong' : P.spot.n.length > 6 ? 'ask long' : 'ask');
export const LEAD = '그럼 단톡에서 각자 싫은 집만 익명으로 내려요.';
export const roomLine = (s, z = s.z?.[0] >= 8 ? s.z : null) => (!z ? '' : `${esc(s.n)} ${z[0]}곳 중 방이나 단체석까지 나온 집은 ${z[1] ? `<button type="button" class="rooms">${z[1]}곳</button>이에요.` : '없어요.'}`);
export const homeTop = (P) => `<div class="brand"><strong>${NAME}</strong><button type="button" class="link solo">혼자 해보기</button></div><h1 class="${askSize(P)}">${ask(P)}</h1><p class="lead">${LEAD}</p>`;
export const homeBot = (P, week) => `<div class="live"></div><p class="fact">${roomLine(P.spot)}</p><div class="row foods">${FOODS.map((f) => `<button type="button" aria-pressed="${P.foods.includes(f)}">${f}</button>`).join('')}</div><button type="button" class="go">후보 ${P.count}곳 차리기</button>${source(week)}`;

// ── 첫 화면 아래 글 ──────────────────────────────────────
const STEPS = [
  ['역, 날짜, 인원을 골라요', 'AI가 말한 그 역 주변 음식점이 상에 8곳씩 올라와요. 아는 집이 있으면 한 상에 두 곳까지 직접 넣어요.'],
  ['링크를 단톡에 보내요', '받은 사람은 가입 없이 바로 열어요.'],
  ['빼고 싶은 집만 끌어내려요', '회, 돼지, 소, 닭, 밀가루는 단추 하나로 한 번에 내려요. 누가 내렸는지는 총무에게도 안 보여요.'],
  ['남은 집의 공지를 복사해요', '가장 적게 내려간 집 가운데 역에서 가까운 곳으로 정해져요. 공지 복사, 전화, 캘린더가 같은 화면에 있어요.'],
];
const FAQ = [
  ['누가 어느 집을 내렸는지 보이나요?', '아니요. 모임을 만든 총무에게도 안 보여요. 다 끝나면 남은 집과 내려간 집만 나와요. 3명 이하 모임은 서로 짐작할 수 있어서 인원을 고를 때 미리 알려 줘요.'],
  ['여러 집이 똑같이 남으면요?', '고른 역에서 가까운 집으로 정해요. 거리로 가릴 수 없으면 총무가 남은 집 가운데 골라요.'],
  ['같은 사람들과 또 모일 때는요?', '지난번에 정한 집은 빼고 새로 차려요. 역과 인원은 기억해 두고, 아직 안 끝난 모임은 첫 화면에서 이어 볼 수 있어요. 후보는 GenRank가 새로 측정한 주마다 바뀌어요.'],
  ['못 먹는 음식은 어떻게 거르나요?', 'AI 답변에 나온 대표 메뉴 이름으로 걸러요. 알레르기가 있으면 가게에 꼭 확인해 주세요.'],
  ['맛집 순위인가요?', '아니요. AI가 말했다고 맛있다는 뜻은 아니라서 순위는 보여 주지 않아요. 문을 닫은 집이 남아 있을 수 있으니 정해지면 전화로 확인해 주세요.'],
];
const steps = () => `<section><h2>쓰는 순서</h2><ol class="steps">${STEPS.map(([a, b]) => `<li><b>${a}</b><p>${b}</p></li>`).join('')}</ol></section>`;
const foot = (S) => `<footer><p>출처: <a href="${GR}/c/places-dining">GenRank.com</a> (${day(S.week)} 주 측정). 주소는 소상공인시장진흥공단 상가정보, 역 위치는 국가철도공단 자료예요.</p><p><a href="/s">역과 동네 모두 보기</a> · <a href="/about">후보를 고르는 방법</a> · <a href="https://github.com/yj9404/amudena">코드</a></p></footer>`;
const zLine = (z) => `${z[0]}곳 중 방이나 단체석 ${z[1]}곳, 다섯 가지 없는 집 ${z[3]}곳`;

export function homeMore(S) {
  const z = S.z, hot = HOT.map((x) => S.spots.find((s) => s.n === x)).filter(Boolean);
  return `<section><h2>단톡에 "어디로 할까요?"를 쓰기 직전에 열어요</h2><p>금요일 회식 장소를 정하는 총무가 물으면 "아무데나 좋아요"가 돌아와요. 그래서 골라 가면 누군가는 싫다고 해요. 여기서는 좋은 집을 묻지 않고, 각자 빼고 싶은 집만 익명으로 빼요.</p></section>
${steps()}
<section><h2>AI가 말한 음식점 ${n(z[0])}곳을 세어 봤어요</h2><dl class="facts"><div><dt>${pc(z[1], z[0])}</dt><dd><b>방이나 단체석까지 알려 준 곳</b> ${n(z[0])}곳 가운데 ${n(z[1])}곳이에요. 맛집을 물으면 여섯 명이 앉을 자리가 있는지는 거의 안 나와요. 그래서 정해진 뒤에 전화 단추를 붙였어요.</dd></div><div><dt>${pc(z[3], z[2])}</dt><dd><b>대표 메뉴에 회, 돼지, 소, 닭, 밀가루가 없는 곳</b> 메뉴가 나온 ${n(z[2])}곳 가운데 ${n(z[3])}곳이에요. 답변에 먼저 나온 메뉴 두 가지로 셌어요. 그래서 못 먹는 것부터 한 번에 내리게 했어요.</dd></div></dl><p class="by">${day(S.week)} 주에 AI가 답한 ${S.spots.filter((s) => s.k === '구').length}개 지역 음식점을 센 값이에요. 출처: <a href="${GR}/c/places-dining">GenRank.com 음식점</a></p></section>
<section><h2>역마다 이만큼 달라요</h2><ul class="places">${hot.map((s) => `<li><a href="${spotUrl(s.n)}"><b>${esc(s.n)}</b></a><span>${zLine(s.z)}</span></li>`).join('')}</ul><p class="by">"다섯 가지 없는 집"은 대표 메뉴에 회, 돼지, 소, 닭, 밀가루가 없는 집이에요. 역에서 1.2km 안을 셌어요. <a href="/s">역과 동네 모두 보기</a></p></section>
<section><h2>자주 묻는 것</h2>${FAQ.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('')}</section>${foot(S)}`;
}

// 역 페이지: 센 숫자에 들어간 가게를 그대로 보여 준다(build-places.mjs의 count와 같은 조건)
export const spotTitle = (s) => `${s} 회식·모임 장소 정하기 | ${NAME}`;
export const reach = (s) => (!s.z || s.z[0] >= 8 ? 1.2 : 2.5); // 1.2km 안이 비면 넓혀서 본다
export function nearOf(s, lists) {
  const seen = new Map(); for (const p of lists.flat()) if (p && p.t !== '카페' && (!s.p || (p.p && km(p.p, s.p) <= reach(s)))) seen.set(p.i ?? p.n, p);
  return [...seen.values()].sort(byName);
}
export const hasRoom = (p) => p.f.includes('방 있음') || p.f.includes('단체석');
const shop = (p, s) => `<li><a href="${entity(p)}"><b>${esc(p.n)}</b></a><span>${esc([distLine(p, s), menuLine(p), p.f.slice(0, 2).join(', ')].filter(Boolean).join(' · '))}</span></li>`;
export function spotMore(S, s, near, regions) {
  const room = near.filter(hasRoom), known = near.filter((p) => p.m.length), any = known.filter((p) => !p.v), z = [near.length, room.length, known.length, any.length], rest = near.filter((p) => !room.includes(p) && !any.includes(p));
  const around = s.p ? S.spots.filter((x) => x !== s && x.k === '역' && x.p && S.spots.find((y) => y.n === x.n) === x).map((x) => [km(x.p, s.p), x]).filter(([d]) => d < 6).sort((a, b) => a[0] - b[0]).slice(0, 8).map(([, x]) => x) : S.spots.filter((x) => x.k === '역' && x.r[0] === s.r[0]).slice(0, 12);
  return `<section><h2>${esc(s.n)} 모임 장소, 뺄 집부터 빼고 정해요</h2><p>${day(S.week)} 주에 AI가 말한 ${esc(s.n)} ${s.p ? `주변 ${reach(s)}km 안 ` : ''}음식점은 ${n(z[0])}곳이에요. 이 가운데 8곳을 상에 차려 단톡에 보내면, 다들 빼고 싶은 집만 익명으로 내려요.</p>
<dl class="facts"><div><dt>${z[1]}곳</dt><dd><b>방이나 단체석까지 알려 준 곳</b> ${z[0]}곳 가운데 ${z[0] ? pc(z[1], z[0]) : '0%'}예요. 전국은 ${pc(S.z[1], S.z[0])}예요.</dd></div><div><dt>${z[3]}곳</dt><dd><b>대표 메뉴에 회, 돼지, 소, 닭, 밀가루가 없는 곳</b> 메뉴가 나온 ${z[2]}곳 가운데 ${z[2] ? pc(z[3], z[2]) : '0%'}예요. 전국은 ${pc(S.z[3], S.z[2])}예요.</dd></div></dl>
<p class="by">출처: GenRank.com ${regions.map((r) => `<a href="${GR}/c/places-dining/r/${r.r[0]}">${esc(r.n)} 음식점</a>`).join(', ')} (${day(S.week)} 주 측정). 가게 이름을 누르면 그 가게의 GenRank 페이지가 열려요.</p></section>
${room.length ? `<section><h2>방이나 단체석이 있다고 나온 집</h2><ul class="places">${room.slice(0, 20).map((p) => shop(p, s)).join('')}</ul></section>` : ''}
${any.length ? `<section><h2>대표 메뉴에 다섯 가지가 없는 집</h2><p>AI 답변에 먼저 나온 메뉴 두 가지만 본 거라, 다른 메뉴에는 들어 있을 수 있어요. 알레르기가 있으면 가게에 꼭 확인해 주세요.</p><ul class="places">${any.slice(0, 12).map((p) => shop(p, s)).join('')}</ul></section>` : ''}
${rest.length ? `<section><h2>상에 올라올 수 있는 다른 집</h2>${FOODS.slice(0, 4).map((f) => [f, rest.filter((p) => p.t === f)]).filter(([, l]) => l.length).map(([f, l]) => `<h3>${f} ${l.length}곳</h3><ul class="places">${l.slice(0, 8).map((p) => shop(p, s)).join('')}</ul>${l.length > 8 ? `<p class="by">이 밖에 ${l.length - 8}곳이 더 있어요. 이름은 가나다순이에요.</p>` : ''}`).join('')}</section>` : ''}
${steps()}
${around.length ? `<section><h2>가까운 다른 역</h2><p class="links">${around.map((x) => `<a href="${spotUrl(x.n)}">${esc(x.n)}</a>`).join('')}</p></section>` : ''}${foot(S)}`;
}

export const noSpot = () => '<section><h2>그 이름으로는 아직 상을 못 차려요</h2><p>주변에서 AI가 말한 음식점이 모자라거나, 이름이 조금 다를 수 있어요. <a href="/s">역과 동네 모두 보기</a>에서 가까운 역을 골라 주세요.</p><p><br></p></section>';

// /s: 모든 역과 동네
export function allSpots(S) {
  const dong = S.spots.filter((s) => s.k === '동'), G = {}; // 역은 가장 가까운 동네가 있는 시·도에 넣는다
  const side = (s) => (s.p ? dong.reduce((m, d) => { const x = km(d.p, s.p); return x < m[0] ? [x, d] : m; }, [99, s])[1] : s).sub.split(' ')[0];
  const put = new Set(); for (const s of S.spots) if (s.k !== '동' && !put.has(s.n)) { put.add(s.n); ((G[side(s)] ??= { 구: [], 역: [] })[s.k]).push(s); }
  const row = (l) => `<p class="links">${l.sort(byName).map((s) => `<a href="${spotUrl(s.n)}">${esc(s.n)}</a>`).join('')}</p>`;
  return `<h1>어느 역에서 모이나요?</h1><p>${day(S.week)} 주에 AI가 말한 음식점으로 상을 차릴 수 있는 역과 지역이에요. 역을 누르면 방이나 단체석이 있다고 나온 집부터 볼 수 있어요.</p>${Object.entries(G).sort(([a], [b]) => (b === '서울') - (a === '서울') || (b === '경기') - (a === '경기') || a.localeCompare(b, 'ko')).map(([k, g]) => `<h2>${esc(k)}</h2>${g.구.length ? row(g.구) : ''}${g.역.length ? row(g.역) : ''}`).join('')}<p>출처: <a href="${GR}/c/places-dining">GenRank.com</a> (${day(S.week)} 주 측정), 역 위치는 국가철도공단</p>`;
}

export const jsonLd = (origin) => JSON.stringify([
  { '@context': 'https://schema.org', '@type': 'WebApplication', name: NAME, url: `${origin}/`, applicationCategory: 'LifestyleApplication', operatingSystem: 'Web', inLanguage: 'ko', description: '모임 후보 음식점 가운데 각자 빼고 싶은 집만 익명으로 내려서 장소를 정하는 웹 서비스', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
]).replace(/</g, '\\u003c');
