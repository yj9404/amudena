// 첫 HTML에 들어가는 글. 서버(worker)가 그대로 내보내고, 첫 화면(homeTop·homeBot)은 브라우저(app.js)도 같이 쓴다
import { NAME, km, askWhen, menuLine, distLine } from './shared.js';
export const GR = 'https://www.genrank.com/ko-kr', FOODS = ['한식', '중식', '일식', '양식', '카페'];
export const HOT = ['강남역', '신논현역', '홍대입구역', '성수역', '을지로3가역', '여의도역', '잠실역', '판교역', '서면역', '연남동', '합정역', '건대입구역'];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const n = (x) => x.toLocaleString('ko-KR'), pc = (a, b) => `${(a / b * 100).toFixed(1)}%`, day = (w) => `${w.slice(0, 4)}년 ${+w.slice(5, 7)}월 ${+w.slice(8)}일`;
const byName = (a, b) => a.n.localeCompare(b.n, 'ko'), spotUrl = (s) => `/s/${encodeURIComponent(s)}`;
// GenRank 페이지 주소: 가게 /e/, 질문 /q/{질문}--{지역}, 지역 순위 /c/places-dining/r/{지역}
export const entity = (p) => `${GR}/e/${encodeURIComponent(p.s)}`;
export const ASKED = { d: ['places-dining', '음식점'], k: ['places-dining-korean', '한식'], c: ['places-dining-chinese', '중식'], j: ['places-dining-japanese', '일식'], w: ['places-dining-western', '양식'], f: ['places-cafes', '카페'] };
export const question = (k, r) => `${GR}/q/${ASKED[k][0]}--${r}`, ranking = (r) => `${GR}/c/places-dining${r ? `/r/${r}` : ''}`;
const KEY = { 한식: 'k', 중식: 'c', 일식: 'j', 양식: 'w', 카페: 'f' };
export const zoneOf = (spots, r) => spots.find((s) => s.k === '구' && s.r[0] === r);
const askLink = (S, k, r, t) => { const z = zoneOf(S.spots, r); return z && (z.q ?? 'd').includes(k) ? `<a href="${question(k, r)}">${t ?? `GenRank ${esc(z.n)} ${ASKED[k][1]} 질문`}</a>` : ''; }; // 그 지역에 공개된 질문일 때만 건다
// 가게 주소: /p/{GenRank 가게 이름}. 이름 끝에 지역이 붙어 있다
export const shopUrl = (p) => `/p/${encodeURIComponent(p.s)}`, shopTitle = (p) => `${p.n} 모임 장소로 정하기 | ${NAME}`;
export const regionOf = (spots, slug) => spots.filter((s) => s.k === '구' && slug.endsWith(`-${s.r[0]}`)).map((s) => s.r[0]).sort((a, b) => b.length - a.length)[0];
export const stationsBy = (spots, p, far = 2.5) => (p ? spots.filter((s) => s.k === '역' && s.p).map((s) => [km(s.p, p), s]).filter(([d]) => d <= far).sort((a, b) => a[0] - b[0]).map(([, s]) => s) : []);
export const spotOf = (spots, p, r) => stationsBy(spots, p.p)[0] ?? zoneOf(spots, r); // 가게에서 가장 가까운 역, 없으면 그 지역

// ── 첫 화면 ────────────────────────────────────────────
export const source = (week, r) => `<p class="src">출처: <a href="${ranking(r)}">GenRank.com</a>${week ? ` (${day(week)} 주 측정)` : ''} · <a href="/about">고르는 방법</a></p>`;
const CARET = '<svg viewBox="0 0 12 8" aria-hidden="true"><path d="m1.5 1.5 4.5 4.5 4.5-4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const blank = (v, k) => `<button type="button" data-k="${k}" aria-haspopup="dialog">${esc(v)}${CARET}</button>`;
export const ask = (P) => `${blank(askWhen(P), 'when')}<br>${blank(P.spot.n, 'spot')}에서 ${blank(`${P.people}명`, 'people')},<br>아무데나 좋다면서요?`; // 제목이 곧 입력 칸
export const askSize = (P) => (P.spot.n.length > 8 ? 'ask xlong' : P.spot.n.length > 6 ? 'ask long' : 'ask');
export const LEAD = '그럼 단톡에서 각자 싫은 집만 익명으로 내려요.';
export const shopLead = (p) => `${p.n}부터 상에 올렸어요.`;
export const roomLine = (s, z = s.z?.[0] >= 8 ? s.z : null) => (!z ? '' : `${esc(s.n)} ${z[0]}곳 중 방이나 단체석까지 나온 집은 ${z[1] ? `<button type="button" class="rooms">${z[1]}곳</button>이에요.` : '없어요.'}`);
export const homeTop = (P, lead = LEAD) => `<div class="brand"><strong>${NAME}</strong><button type="button" class="link solo">혼자 해보기</button></div><h1 class="${askSize(P)}">${ask(P)}</h1><p class="lead">${esc(lead)}</p>`;
export const homeBot = (P, week) => `<div class="live"></div><div class="nothing" role="status"></div><p class="fact">${roomLine(P.spot)}</p><div class="row foods">${FOODS.map((f) => `<button type="button" aria-pressed="${P.foods.includes(f)}">${f}</button>`).join('')}</div><button type="button" class="go">후보 ${P.count}곳 차리기</button>${source(week, P.spot.r?.[0])}`;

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
  ['같은 사람들과 또 모일 때는요?', '지난번에 정한 집은 빼고 새로 차려요. 역과 인원은 기억해 두고, 아직 안 끝난 모임은 첫 화면에서 이어 볼 수 있어요.'],
  ['후보는 언제 바뀌나요?', '월요일부터 토요일까지 하루 한 번 GenRank에 새로 측정한 주가 있는지 자동으로 확인하고, 있으면 후보와 센 숫자를 모두 바꿔요. 화면마다 몇 월 며칠 주 측정인지 적혀 있어요.'],
  ['맞는 집이 없거나 인터넷이 끊기면요?', '고른 음식 종류가 주변에 없으면 몇 km 안에 0곳인지 알려 주고, 음식 종류를 다 켜거나 집이 있는 가까운 역으로 옮기는 단추가 나와요. 인터넷이 느리거나 끊기면 이유와 다시 해 보기 단추가 나와요.'],
  ['못 먹는 음식은 어떻게 거르나요?', 'AI 답변에 나온 대표 메뉴 이름으로 걸러요. 알레르기가 있으면 가게에 꼭 확인해 주세요.'],
  ['맛집 순위인가요?', '아니요. AI가 말했다고 맛있다는 뜻은 아니라서 순위는 보여 주지 않아요. 문을 닫은 집이 남아 있을 수 있으니 정해지면 전화로 확인해 주세요.'],
];
const steps = () => `<section><h2>쓰는 순서</h2><ol class="steps">${STEPS.map(([a, b]) => `<li><b>${a}</b><p>${b}</p></li>`).join('')}</ol></section>`;
const foot = (S) => `<footer><p>출처: <a href="${GR}/c/places-dining">GenRank.com</a> (${day(S.week)} 주 측정). 새 측정 주가 나오면 자동으로 바뀌어요(<a href="https://github.com/yj9404/amudena/actions/workflows/places.yml">확인 기록</a>). 주소는 소상공인시장진흥공단 상가정보, 역 위치는 국가철도공단 자료예요.</p><p><a href="/s">역과 동네 모두 보기</a> · <a href="/about">후보를 고르는 방법</a> · <a href="https://github.com/yj9404/amudena">코드</a></p></footer>`;
const zLine = (z) => `${z[0]}곳 중 방이나 단체석 ${z[1]}곳, 다섯 가지 없는 집 ${z[3]}곳`;

export function homeMore(S, near = []) { // near: 첫 화면에 차려 둔 역(강남역) 주변 가게
  const first = S.spots.find((s) => s.n === HOT[0]), rooms = near.filter(hasRoom);
  const z = S.z, hot = HOT.map((x) => S.spots.find((s) => s.n === x)).filter(Boolean);
  return `<section><h2>단톡에 "어디로 할까요?"를 쓰기 직전에 열어요</h2><p>금요일 회식 장소를 정하는 총무가 물으면 "아무데나 좋아요"가 돌아와요. 그래서 골라 가면 누군가는 싫다고 해요. 여기서는 좋은 집을 묻지 않고, 각자 빼고 싶은 집만 익명으로 빼요.</p></section>
${steps()}
<section><h2>AI가 말한 음식점 ${n(z[0])}곳을 세어 봤어요</h2><dl class="facts"><div><dt>${pc(z[1], z[0])}</dt><dd><b>방이나 단체석까지 알려 준 곳</b> ${n(z[0])}곳 가운데 ${n(z[1])}곳이에요. 맛집을 물으면 여섯 명이 앉을 자리가 있는지는 거의 안 나와요. 그래서 정해진 뒤에 전화 단추를 붙였어요.</dd></div><div><dt>${pc(z[3], z[2])}</dt><dd><b>대표 메뉴에 회, 돼지, 소, 닭, 밀가루가 없는 곳</b> 메뉴가 나온 ${n(z[2])}곳 가운데 ${n(z[3])}곳이에요. 답변에 먼저 나온 메뉴 두 가지로 셌어요. 그래서 못 먹는 것부터 한 번에 내리게 했어요.</dd></div></dl><p class="by">${day(S.week)} 주에 AI가 답한 ${S.spots.filter((s) => s.k === '구').length}개 지역 음식점을 센 값이에요. 출처: GenRank.com ${['d', 'k', 'c', 'j', 'w'].map((k) => `<a href="${GR}/c/${ASKED[k][0]}">${ASKED[k][1]}</a>`).join(', ')}</p></section>
${rooms.length ? `<section><h2>${first.n} 상에는 이런 집이 올라와요</h2><p>AI가 말한 ${first.n} 주변 음식점 ${near.length}곳 가운데 방이나 단체석까지 나온 ${rooms.length}곳이에요. 가게를 누르면 그 집부터 상에 올리고 시작해요.</p><ul class="places">${rooms.slice(0, 8).map((p) => shop(p, first)).join('')}</ul><p class="by">GenRank에서 질문과 AI별 답 보기: ${['d', 'k', 'c', 'j', 'w'].map((k) => askLink(S, k, first.r[0], `${esc(zoneOf(S.spots, first.r[0]).n)} ${ASKED[k][1]}`)).filter(Boolean).join(', ')}</p></section>` : ''}
<section><h2>역마다 이만큼 달라요</h2><ul class="places">${hot.map((s) => `<li><a href="${spotUrl(s.n)}"><b>${esc(s.n)}</b></a>${askLink(S, 'd', s.r[0], 'GenRank 질문').replace('<a ', `<a class="gr" aria-label="GenRank ${esc(zoneOf(S.spots, s.r[0])?.n)} 음식점 질문" `)}<span>${zLine(s.z)}</span></li>`).join('')}</ul><p class="by">"다섯 가지 없는 집"은 대표 메뉴에 회, 돼지, 소, 닭, 밀가루가 없는 집이에요. 역에서 1.2km 안을 셌어요. <a href="/s">역과 동네 모두 보기</a></p></section>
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
const shop = (p, s) => `<li><a href="${shopUrl(p)}"><b>${esc(p.n)}</b></a><a class="gr" href="${entity(p)}" aria-label="${esc(p.n)} GenRank 페이지">GenRank</a><span>${esc([distLine(p, s), menuLine(p), p.f.slice(0, 2).join(', ')].filter(Boolean).join(' · '))}</span></li>`;
export function spotMore(S, s, near, regions) {
  const room = near.filter(hasRoom), known = near.filter((p) => p.m.length), any = known.filter((p) => !p.v), z = [near.length, room.length, known.length, any.length], rest = near.filter((p) => !room.includes(p) && !any.includes(p));
  const around = s.p ? S.spots.filter((x) => x !== s && x.k === '역' && x.p && S.spots.find((y) => y.n === x.n) === x).map((x) => [km(x.p, s.p), x]).filter(([d]) => d < 6).sort((a, b) => a[0] - b[0]).slice(0, 8).map(([, x]) => x) : S.spots.filter((x) => x.k === '역' && x.r[0] === s.r[0]).slice(0, 12);
  return `<section><h2>${esc(s.n)} 모임 장소, 뺄 집부터 빼고 정해요</h2><p>${day(S.week)} 주에 AI가 말한 ${esc(s.n)} ${s.p ? `주변 ${reach(s)}km 안 ` : ''}음식점은 ${n(z[0])}곳이에요. 이 가운데 8곳을 상에 차려 단톡에 보내면, 다들 빼고 싶은 집만 익명으로 내려요.</p>
<dl class="facts"><div><dt>${z[1]}곳</dt><dd><b>방이나 단체석까지 알려 준 곳</b> ${z[0]}곳 가운데 ${z[0] ? pc(z[1], z[0]) : '0%'}예요. 전국은 ${pc(S.z[1], S.z[0])}예요.</dd></div><div><dt>${z[3]}곳</dt><dd><b>대표 메뉴에 회, 돼지, 소, 닭, 밀가루가 없는 곳</b> 메뉴가 나온 ${z[2]}곳 가운데 ${z[2] ? pc(z[3], z[2]) : '0%'}예요. 전국은 ${pc(S.z[3], S.z[2])}예요.</dd></div></dl>
<p class="by">출처: GenRank.com ${regions.map((r) => `<a href="${ranking(r.r[0])}">${esc(r.n)} 음식점</a>`).join(', ')} (${day(S.week)} 주 측정). 가게 이름을 누르면 그 집부터 상에 올리고, GenRank를 누르면 근거가 열려요.</p></section>
${room.length ? `<section><h2>방이나 단체석이 있다고 나온 집</h2><ul class="places">${room.slice(0, 20).map((p) => shop(p, s)).join('')}</ul></section>` : ''}
${any.length ? `<section><h2>대표 메뉴에 다섯 가지가 없는 집</h2><p>AI 답변에 먼저 나온 메뉴 두 가지만 본 거라, 다른 메뉴에는 들어 있을 수 있어요. 알레르기가 있으면 가게에 꼭 확인해 주세요.</p><ul class="places">${any.slice(0, 12).map((p) => shop(p, s)).join('')}</ul></section>` : ''}
${rest.length ? `<section><h2>상에 올라올 수 있는 다른 집</h2>${FOODS.slice(0, 4).map((f) => [f, rest.filter((p) => p.t === f)]).filter(([, l]) => l.length).map(([f, l]) => `<h3>${f} ${l.length}곳</h3>${s.r.length ? `<p class="by">${askLink(S, KEY[f], s.r[0])}</p>` : ''}<ul class="places">${l.slice(0, 8).map((p) => shop(p, s)).join('')}</ul>${l.length > 8 ? `<p class="by">이 밖에 ${l.length - 8}곳이 더 있어요. 이름은 가나다순이에요.</p>` : ''}`).join('')}</section>` : ''}
${steps()}
${around.length ? `<section><h2>가까운 다른 역</h2><p class="links">${around.map((x) => `<a href="${spotUrl(x.n)}">${esc(x.n)}</a>`).join('')}</p></section>` : ''}${foot(S)}`;
}

// 가게 페이지: AI 답변에 나온 것만 적고, 안 나온 것은 안 나왔다고 적는다
const CANT = { h: '회', p: '돼지', b: '소', c: '닭', w: '밀가루' };
export function shopMore(S, p, r, others) { // others: 주변 가게(거리순)
  const z = zoneOf(S.spots, r), stn = stationsBy(S.spots, p.p).slice(0, 3), spot = spotOf(S.spots, p, r), v = [...(p.v ?? '')].map((k) => CANT[k]), rest = p.f.filter((x) => x !== '방 있음' && x !== '단체석'), map = `https://map.naver.com/p/search/${encodeURIComponent(`${p.a ? p.a.split(' ').slice(0, 2).join(' ') : z.n} ${p.n.replace(/\([^)]*\)/g, '').trim()}`)}`;
  const rows = [
    ['메뉴', p.m.length ? esc(p.m.join(', ')) : 'AI 답변에 메뉴 이름이 안 나왔어요.'],
    ['방, 단체석', hasRoom(p) ? `${[p.f.includes('방 있음') && '방', p.f.includes('단체석') && '단체석'].filter(Boolean).join('과 ')}이 있다고 나왔어요.` : 'AI 답변에 안 나왔어요. 전화로 물어보세요.'],
    ['못 먹는 것', v.length ? `${p.m.length ? '대표 메뉴로' : '업종으로'} 보면 ${v.join(', ')}에 걸려요. 상에서 그 단추를 누르면 이 집도 같이 내려가요.` : p.m.length ? '대표 메뉴에 회, 돼지, 소, 닭, 밀가루가 없어요. 다른 메뉴에는 들어 있을 수 있어요.' : '메뉴를 몰라서 가게에 확인해야 해요.'],
    ...(rest.length ? [['특징', esc(rest.join(', '))]] : []),
    ['주소', p.a ? esc(p.a) : p.e ? `이름으로 보면 ${esc(p.e)}역 근처예요. 정확한 주소는 못 찾았어요.` : '공공데이터에서 같은 이름의 가게를 못 찾았어요.'],
    ...(stn.length ? [['가까운 역', stn.map((s) => `<a href="${spotUrl(s.n)}">${esc(s.n)}</a> ${esc(p.e ? '' : distLine(p, s).split('에서 ')[1] ?? '')}`.trim()).join(', ')]] : []),
    ['근거', [`<a href="${entity(p)}">이 집의 GenRank 페이지</a>`, ...[...(p.q ?? '')].map((k) => askLink(S, k, r)), `<a href="${ranking(r)}">GenRank ${esc(z.n)} 음식점 순위</a>`].filter(Boolean).join('<br>')],
  ];
  return `<section><h2>${esc(p.n)}, 싫은 사람이 없는지 먼저 물어봐요</h2><p>${day(S.week)} 주에 AI가 ${esc(z.n)} ${p.q?.[0] === 'f' ? '카페를' : `${ASKED[p.q?.[0]]?.[1] ?? '음식점'}을`} 묻는 질문에 말한 집이에요. 위의 상에 이 집을 올려 뒀어요. 다른 집과 같이 단톡에 보내면, 빼고 싶은 사람만 익명으로 내려요.</p><dl class="kv">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p class="by">AI가 말했다고 맛있다는 뜻은 아니에요. 영업 여부와 자리는 <a href="${map}">지도에서 전화</a>로 확인해 주세요. 출처: <a href="${entity(p)}">GenRank.com</a> (${day(S.week)} 주 측정)</p></section>
${others.length ? `<section><h2>${p.p ? '가까운' : `${esc(z.n)}의`} 다른 집</h2><ul class="places">${others.slice(0, 10).map((x) => shop(x, spot)).join('')}</ul></section>` : ''}
${steps()}
${stn.length ? `<section><h2>가까운 역에서 모이면</h2><p class="links">${stationsBy(S.spots, p.p, 6).filter((x, i, l) => l.findIndex((y) => y.n === x.n) === i).slice(0, 8).map((x) => `<a href="${spotUrl(x.n)}">${esc(x.n)}</a>`).join('')}</p></section>` : ''}${foot(S)}`;
}

const hotLinks = () => `<p class="links">${HOT.map((x) => `<a href="${spotUrl(x)}">${x}</a>`).join('')}<a href="/s">역과 동네 모두 보기</a></p>`;
export const noSpot = () => `<section><h2>그 이름으로는 아직 상을 못 차려요</h2><p>주변에서 AI가 말한 음식점이 모자라거나, 이름이 조금 다를 수 있어요. 가까운 큰 역을 골라 주세요.</p>${hotLinks()}<p><br></p></section>`;
export const noShop = () => `<section><h2>이번 주 AI 답변에는 없는 집이에요</h2><p>후보는 GenRank가 새로 측정한 주마다 바뀌어서, 지난주에 나온 집이 빠질 수 있어요. 역을 골라 이번 주 후보로 차려 주세요.</p>${hotLinks()}<p><br></p></section>`;
export const noMeeting = () => '<div class="ui mid"><div class="top"><h2>없는 모임이거나, 모임이 끝나고 30일이 지나 지워졌어요</h2></div><div class="bot"><a class="link" href="/">새 모임 만들기</a></div></div>';

// /s: 모든 역과 동네
export function allSpots(S) {
  const dong = S.spots.filter((s) => s.k === '동'), G = {}; // 역은 가장 가까운 동네가 있는 시·도에 넣는다
  const side = (s) => (s.p ? dong.reduce((m, d) => { const x = km(d.p, s.p); return x < m[0] ? [x, d] : m; }, [99, s])[1] : s).sub.split(' ')[0];
  const put = new Set(); for (const s of S.spots) if (s.k !== '동' && !put.has(s.n)) { put.add(s.n); ((G[side(s)] ??= { 구: [], 역: [] })[s.k]).push(s); }
  const row = (l) => `<p class="links">${l.sort(byName).map((s) => `<a href="${spotUrl(s.n)}">${esc(s.n)}</a>`).join('')}</p>`;
  return `<h1>어느 역에서 모이나요?</h1><p>${day(S.week)} 주에 AI가 말한 음식점으로 상을 차릴 수 있는 역과 지역이에요. 역을 누르면 방이나 단체석이 있다고 나온 집부터 볼 수 있어요.</p>${Object.entries(G).sort(([a], [b]) => (b === '서울') - (a === '서울') || (b === '경기') - (a === '경기') || a.localeCompare(b, 'ko')).map(([k, g]) => `<h2>${esc(k)}</h2>${g.구.length ? row(g.구) : ''}${g.역.length ? row(g.역) : ''}`).join('')}<h2>지역마다 AI에게 한 질문</h2><p>상에 올라오는 가게는 아래 질문의 답에서 나와요. 누르면 GenRank에서 AI별 답을 볼 수 있어요.</p><p class="links">${S.spots.filter((s) => s.k === '구').map((s) => `<a href="${question('d', s.r[0])}">${esc(s.n)}</a>`).join('')}</p><p>출처: <a href="${GR}/c/places-dining">GenRank.com</a> (${day(S.week)} 주 측정), 역 위치는 국가철도공단</p>`;
}

export const jsonLd = (origin) => JSON.stringify([
  { '@context': 'https://schema.org', '@type': 'WebApplication', name: NAME, url: `${origin}/`, applicationCategory: 'LifestyleApplication', operatingSystem: 'Web', inLanguage: 'ko', description: '모임 후보 음식점 가운데 각자 빼고 싶은 집만 익명으로 내려서 장소를 정하는 웹 서비스', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
]).replace(/</g, '\\u003c');
