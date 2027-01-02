import test from 'node:test'; import assert from 'node:assert/strict';
import { buildIndex, locate } from '../lib/match.mjs'; import { findMenus, findTraits } from '../lib/menu.mjs'; import { sentences, aboutPlace, isPlace } from '../lib/answers.mjs'; import { decide, sayWhen } from '../../src/shared.js';
const S = [{ n: '신논현', lat: 37.5045, lon: 127.0245 }, { n: '교대', lat: 37.4939, lon: 127.0144 }, { n: '수서', lat: 37.4873, lon: 127.1018 }];
const ix = buildIndex([{ n: '태양곱창', b: '신논현점', lat: 37.5055, lon: 127.026 }, { n: '육대장', b: '수서역점', lat: 37.4875, lon: 127.102 }, { n: '밍글스', b: '', lat: 37.525, lon: 127.044 }]);
test('지점 이름까지 맞는 가게를 찾는다', () => assert.equal(locate('태양곱창 신논현점', ix, S, ['강남']).shop.b, '신논현점'));
test('다른 역 지점의 주소를 붙이지 않는다', () => { const r = locate('육대장 교대직영점', ix, S, ['서초']); assert.equal(r.shop, undefined); assert.equal(r.near.n, '교대'); });
test('모르는 가게는 비워 둔다', () => assert.equal(locate('없는집', ix, S, []), null));
test('긴 메뉴를 먼저 찾고 겹쳐 세지 않는다', () => assert.deepEqual(findMenus('해물짬뽕과 탕수육').map((m) => m.w), ['해물짬뽕', '탕수육']));
test('없다는 말이 붙은 특징은 뺀다', () => { assert.deepEqual(findTraits(['개별 룸이 있어요']), ['방 있음']); assert.deepEqual(findTraits(['개별 룸은 없습니다']), []); });
test('다른 가게 이야기는 섞지 않는다', () => { const l = sentences('가나식당: 갈비탕이 좋아요.\n방이 있어요.\n다라식당: 파스타가 좋아요.'); assert.deepEqual(aboutPlace(l, '가나식당', ['가나식당', '다라식당']).join(' '), '가나식당: 갈비탕이 좋아요. 방이 있어요.'); });
test('가게가 아닌 이름은 거른다', () => { assert.equal(isPlace('캐치테이블'), false); assert.equal(isPlace('밍글스'), true); });
test('가장 적게 내려간 집 가운데 가까운 집으로 정한다', () => { const P = [{ p: [37.51, 127.03] }, { p: [37.5046, 127.0246] }, {}]; const r = decide(P, [[2], []], { p: [37.5045, 127.0245] }); assert.equal(r.pick, 1); assert.equal(r.clean, true); assert.equal(decide(P, [[0, 1], [2, 1]], null).clean, false); });
test('거리로 못 가리는 동점은 정하지 않고 총무에게 맡긴다', () => {
  const near = { p: [37.5046, 127.0246] }, far = { p: [37.51, 127.03] }, own = {}, spot = { p: [37.5045, 127.0245] };
  assert.equal(decide([near, own], [[]], spot).pick, null); // 거리를 아는 집과 모르는 집
  assert.equal(decide([own, own, near], [[2]], spot).pick, null); // 직접 추가한 집끼리
  assert.equal(decide([near, far], [[]], null).pick, null); // 구 이름으로 골라 기준점이 없음
  assert.equal(decide([near, near], [[]], spot).pick, null); // 거리까지 같음
  assert.deepEqual(decide([far, own, near], [[1]], spot), { pick: 2, keep: [2, 0], tie: false, clean: true });
  assert.equal(decide([own, near], [[1]], spot).pick, 0); // 한 곳만 남으면 그대로
});
test('날짜와 시간을 말로 바꾼다', () => assert.equal(sayWhen({ d: '2027-01-08', t: '19:30' }), '1월 8일 금 저녁 7시 반'));
test('요리 모양마다 상을 돌릴 때 할 말이 있다', async () => {
  const fs = await import('node:fs'), src = (f) => fs.readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8'), d = src('dishes.js'), kinds = [...d.matchAll(/^  ([a-z]+): \(p\)/gm), ...d.matchAll(/^DISH\.([a-z]+) =/gm)].map((m) => m[1]), block = src('app.js').match(/const SPILL = \{[\s\S]*?\n\};/)[0];
  assert.ok(kinds.length > 30); assert.deepEqual(kinds.filter((k) => !new RegExp(`\\b${k}: '`).test(block)), []);
});
test('첫 HTML에 센 숫자와 역별 가게가 들어간다', async () => {
  const fs = await import('node:fs'), { homeMore, spotMore, nearOf } = await import('../../src/pages.js'), read = (f) => JSON.parse(fs.readFileSync(new URL(`../../public/data/${f}`, import.meta.url), 'utf8')), S = read('spots.json');
  assert.ok(homeMore(S).includes(S.z[0].toLocaleString('ko-KR')));
  for (const n of ['강남역', '서면역', '판교역']) { const s = S.spots.find((x) => x.n === n), h = spotMore(S, s, nearOf(s, s.r.map((r) => read(`r/${r}.json`))), []); assert.ok(h.includes('genrank.com/ko-kr/e/')); assert.doesNotMatch(h, /undefined|NaN/); }
});
test('첫 화면 제목의 날짜와 조사', async () => {
  const { askWhen, eun } = await import('../../src/shared.js'), w = (d) => askWhen({ d, t: '19:00' }, '2027-01-04');
  assert.deepEqual(['2027-01-04', '2027-01-05', '2027-01-08', '2027-01-11'].map(w), ['오늘 저녁 7시', '내일 저녁 7시', '금요일 저녁 7시', '1월 11일 월 저녁 7시']);
  assert.deepEqual([eun('도원반점'), eun('판나')], ['도원반점은', '판나는']);
});
test('데이터가 나오는 곳마다 GenRank의 해당 페이지로 잇는다', async () => {
  const fs = await import('node:fs'), P = await import('../../src/pages.js'), read = (f) => JSON.parse(fs.readFileSync(new URL(`../../public/data/${f}`, import.meta.url), 'utf8')), S = read('spots.json'), s = S.spots.find((x) => x.n === '강남역'), near = P.nearOf(s, s.r.map((r) => read(`r/${r}.json`)));
  const home = P.homeMore(S, near); for (const x of ['/c/places-dining-korean"', '/q/places-dining--seoul-gangnam"', '/e/', 'href="/p/']) assert.ok(home.includes(x), x);
  const G = Object.fromEntries(S.spots.filter((x) => x.k === '구').map((x) => [x.r[0], x.q])); // 공개된 질문에만 건다
  for (const h of [home, ...['서면역', '판교역'].map((n) => { const x = S.spots.find((y) => y.n === n); return P.spotMore(S, x, P.nearOf(x, x.r.map((r) => read(`r/${r}.json`))), []); })]) for (const [, k, r] of h.matchAll(/\/q\/([a-z-]+?)--([a-z-]+)"/g)) assert.ok(G[r].includes(Object.keys(P.ASKED).find((q) => P.ASKED[q][0] === k)), `${k}--${r}`);
  for (const r of Object.keys(G)) for (const p of read(`r/${r}.json`).slice(0, 20)) { assert.equal(P.regionOf(S.spots, p.s), r); assert.doesNotMatch(P.shopMore(S, p, r, []), /undefined|NaN/); }
});
test('사이트맵에 역과 가게 주소가 들어간다', async () => { const { sitemap } = await import('../../vite.config.js'), x = sitemap(), n = x.match(/<loc>/g).length; assert.ok(n > 10000 && n < 50000); assert.ok(x.includes('/p/%')); });
