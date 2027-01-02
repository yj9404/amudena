import './fonts.css';
import { Table } from './table.js';
import { NAME, km, sayDate, sayTime, sayWhen, menuLine, distLine as dist, eun, seoul, firstPlan, decide, cleanName, ownPlace, OWN_MAX, roomFact } from './shared.js';
import { FOODS, HOT, LEAD, esc, source, ask, askSize, roomLine, nearOf, hasRoom, homeTop, homeBot, spotTitle, shopTitle, shopLead, regionOf, spotOf, stationsBy, entity } from './pages.js';
const app = document.getElementById('app'), $ = (s, r = app) => r.querySelector(s), $$ = (s, r = app) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = (ms) => new Promise((r) => setTimeout(r, still ? Math.min(ms, 80) : ms));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저 */ } } };
const EASE = 'cubic-bezier(.23,1,.32,1)';
const CANT = [['회', 'h'], ['돼지', 'p'], ['소', 'b'], ['닭', 'c'], ['밀가루', 'w']];
let week = '', SP = null, screen = 0, zone = ''; // zone: 지금 화면의 GenRank 지역

const src = () => source(week, zone);
const mapUrl = (p, spot) => `https://map.naver.com/p/search/${encodeURIComponent((p.a ? p.a.split(' ').slice(0, 2).join(' ') + ' ' : `${(spot?.n ?? plan.spot?.n ?? '').replace(/ 근처$/, '')} `) + p.n.replace(/\([^)]*\)/g, '').trim())}`;
const why = (p) => p.me ? `<a href="${mapUrl(p)}">지도에서 찾기</a>` : p.s ? `<a href="${entity(p)}">GenRank에서 보기</a>` : '';

async function getJson(u, opt) { // 느리면 한 번 더 해 보고, 그래도 안 되면 이유를 알린다
  for (let i = 0; ; i++) {
    try { const r = await fetch(u, { ...opt, signal: AbortSignal.timeout(12000) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || '잠시 뒤에 다시 해 주세요'), { status: r.status }); return j; }
    catch (e) { if (e.status || i || opt) throw e.status ? e : new Error('인터넷 연결이 느리거나 끊겼어요. 다시 해 주세요'); await wait(700); }
  }
}
const post = (u, b) => getJson(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
function say(t) { const e = document.createElement('p'); e.className = 'say'; e.setAttribute('role', 'status'); e.textContent = t; app.append(e); setTimeout(() => e.remove(), 3200); }
// 숨은 멘트. 한 번 연 화면에서 멘트마다 두 번까지만, at에 적은 횟수째에 나온다. 늘릴 때는 여기에 한 줄 더하고 egg('이름')을 부른다
const SPILL = { // 상을 계속 돌릴 때: 지금 상에 남은 요리 가운데 아무거나 하나에 맞춘 말
  soup: '국물 다 넘치겠어요', hotpot: '국물 다 넘치겠어요', jjamppong: '국물 다 넘치겠어요', ramen: '국물 다 넘치겠어요', noodle: '면발 다 엉키겠어요', pho: '면발 다 엉키겠어요', jajang: '짜장 다 튀겠어요',
  pot: '저절로 다 비벼지겠어요', rice: '밥알 다 날아가겠어요', grill: '고기 다 떨어지겠어요', jokbal: '고기 다 미끄러지겠어요', steak: '스테이크 미끄러지겠어요', skewer: '꼬치 다 굴러가겠어요', duck: '오리가 날아가겠어요',
  sashimi: '회가 다시 헤엄치겠어요', sushi: '초밥 이불 다 벗겨지겠어요', fish: '생선이 바다로 돌아가겠어요', crispy: '소스 다 튀겠어요', steamer: '만두 옆구리 터지겠어요', jeon: '전 다 뒤집히겠어요', snack: '떡볶이 국물 다 튀겠어요',
  pizza: '토핑 다 날아가겠어요', pasta: '파스타가 저절로 말리겠어요', burger: '패티 다 빠지겠어요', brunch: '시럽 다 흐르겠어요',
  bread: '빵 다 굴러가겠어요', cake: '케이크 다 무너지겠어요', bingsu: '빙수 다 녹겠어요', coffee: '커피 다 쏟겠어요', tea: '차 다 쏟겠어요', wine: '마시기도 전에 취하겠어요', cover: '뚜껑 다 날아가겠어요',
};
let told = ''; const whirl = () => { const l = [...new Set(table.dishes.map((d) => SPILL[d.c]).filter(Boolean))], o = l.filter((x) => x !== told), n = o.length ? o : l; told = n[Math.floor(Math.random() * n.length)] ?? '상다리 부러지겠어요'; return `어우, 그만 돌려요. ${told}`; };
const EGGS = {
  pick: { t: '쏟은 음식은 주워담을 수 있어도 말은 주워담을 수 없어요', at: [1, 5] },
  spin: { t: whirl, at: [1] }, // 고르는 화면
  spinWait: { t: whirl, at: [1] }, // 다 고르고 기다리는 화면
  all: { t: '아무데나 좋다면서요?', sub: '한 곳은 남겨 주세요', at: [1, 2] },
  none: { t: '진짜 아무데나 좋은 분이 여기 계셨네요', at: [1, 2] },
  tug: { t: '밀당은 음식 말고 사람이랑 하세요', at: [1, 2] },
  idle: { t: '음식 다 식어요', at: [1, 2] },
};
function egg(k) {
  const g = EGGS[k]; g.n = (g.n ?? 0) + 1; if (!g.at.includes(g.n)) return false; $('.egg')?.remove();
  const e = document.createElement('p'), f = table.floor; e.className = 'egg'; e.setAttribute('role', 'status'); e.innerHTML = (typeof g.t === 'function' ? g.t() : g.t) + (g.sub ? `<small>${g.sub}</small>` : ''); if (f) { e.style.top = `${f.t + (table.cam.wide ? 0 : 8)}px`; e.style.left = `${(f.l + f.r) / 2}px`; } app.append(e); setTimeout(() => e.remove(), 4200); return true;
}
function spinEgg(k) { table.spun = 0; on.spun = (r) => { if (r < 15) return; table.spun = 0; if (egg(k)) table.hop(); }; } // 쉬지 않고 두 바퀴 반쯤 돌리면
function ui(cls, top, bot) { screen++; if (!document.body.classList.toggle('home', cls === 'home')) scrollTo(0, 0); on.spun = on.touch = null; $('.ui')?.remove(); $('.sheet')?.remove(); $('.egg')?.remove(); const d = document.createElement('div'); d.className = `ui ${cls}`; d.innerHTML = `<div class="top">${top}</div><div class="bot">${bot}</div>`; app.append(d); table.measure(); document.fonts?.ready.then(() => table.measure()); return d; }
async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* 막힘 */ } a.remove(); return ok; } }
function flash(b, t) { const o = b.dataset.t ??= b.textContent; b.textContent = t; b.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: EASE }); clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = o; }, 2400); }

const on = {}, table = new Table(app, { front: (...a) => on.front?.(...a), toss: (...a) => on.toss?.(...a), room: () => on.room?.(), spun: (r) => on.spun?.(r) });
table.upgrade();
for (const k of ['pointerdown', 'pointerup', 'keydown']) app.addEventListener(k, () => on.touch?.());

// ── 후보 고르기 ─────────────────────────────────────────
const regions = {};
const region = async (r) => (regions[r] ??= getJson(`/data/r/${r}.json`).then((l) => l.map((p) => ({ ...p, id: `${r}:${p.s}` }))).catch((e) => { delete regions[r]; throw e; }));
async function loadSpots() { if (SP) return SP; const j = await getJson('/data/spots.json'); week = j.week; SP = j.spots; return SP; }
async function candidates(P) {
  const seen = new Set(), all = (await Promise.all(P.spot.r.map(region))).flat().filter((p) => { const k = p.i ?? p.n; if (seen.has(k)) return false; seen.add(k); return P.foods.includes(p.t) || (P.foods.length === FOODS.length && p.t !== '카페'); });
  if (!P.spot.p) return { list: all, far: null };
  const L = all.filter((p) => p.p).map((p) => ({ ...p, far: km(p.p, P.spot.p) })).sort((a, b) => a.far - b.far);
  for (const r of [.8, 1.2, 1.8, 2.5, 4]) { const l = L.filter((p) => p.far <= r); if (l.length >= P.count + 2 || r === 4) return { list: l, far: r }; }
}
function deal(list, P, skip = new Set()) { // 음식 종류와 메뉴가 겹치지 않게 섞는다
  const score = (p) => Math.random() * 1.2 + p.w * .36 + (p.m.length ? .5 : 0) + (p.a ? .35 : 0) + (p.f.includes('방 있음') || p.f.includes('단체석') ? .3 : 0) - (skip.has(p.id) ? 3 : 0);
  let pool = list.map((p) => ({ p, s: score(p) })); const out = [], n = Math.min(P.count, list.length), T = {}, C = {}, M = {};
  while (out.length < n) { let b = null, bs = -99; for (const x of pool) { const s = x.s - (T[x.p.t] ?? 0) * .45 - (C[x.p.c] ?? 0) * .5 - (M[x.p.m[0]] ?? 0) * .6; if (s > bs) { bs = s; b = x; } } pool = pool.filter((x) => x !== b); out.push(b.p); T[b.p.t] = (T[b.p.t] ?? 0) + 1; C[b.p.c] = (C[b.p.c] ?? 0) + 1; if (b.p.m[0]) M[b.p.m[0]] = (M[b.p.m[0]] ?? 0) + 1; }
  return out;
}
const plan = { ...firstPlan(null), ...store.get('plan', {}) };
if (plan.d < seoul()) plan.d = firstPlan().d;
const been = () => store.get('been', []).map((x) => x.s); // 최근에 모인 집은 다음 상에서 뺀다
const keepPlan = () => store.set('plan', plan);

// ── 첫 화면 ────────────────────────────────────────────
let pool = null, dealt = [];
async function home(spotName, slug) { // slug: 가게 주소로 들어오면 그 집부터 상에 올린다
  history.replaceState(null, '', spotName ? `/s/${encodeURIComponent(spotName)}` : slug ? `/p/${encodeURIComponent(slug)}` : '/'); if (!slug) document.title = spotName ? spotTitle(spotName) : `${NAME}: 빼고 싶은 집만 내려서 정하는 모임 장소`;
  const me = ++screen; try { await loadSpots(); } catch (e) { return broken(e.message, () => home(spotName, slug)); }
  let star = null, lost = ''; const r = slug && regionOf(SP, slug); if (r) { try { star = (await region(r)).find((p) => p.s === slug) ?? null; } catch (e) { return broken(e.message, () => home(spotName, slug)); } }
  if (star) { plan.spot = spotOf(SP, star, r); document.title = shopTitle(star); } else if (slug) lost = '이번 주 답변에는 없는 집이라';
  if (spotName) { const s = SP.find((x) => x.n === spotName); if (s) plan.spot = s; else lost = '그 이름을 못 찾아서'; } plan.spot = SP.find((s) => s.n === plan.spot?.n && s.sub === plan.spot?.sub) ?? (plan.spot?.me ? plan.spot : null) ?? SP.find((s) => s.n === '강남역');
  if (me !== screen) return; const starAt = plan.spot, lead = () => (star && plan.spot === starAt ? shopLead(star) : lost && plan.spot === starAt ? `${lost} ${plan.spot.n}${/[역]$/.test(plan.spot.n) ? '으로' : ' 주변으로'} 차렸어요.` : LEAD);
  const u = ui('home', homeTop(plan, lead()), homeBot(plan, week));
  let rooms = [];
  const draw = () => { const h = $('h1', u); h.className = askSize(plan); h.innerHTML = ask(plan); $('.go', u).textContent = `후보 ${plan.count}곳 차리기`; zone = plan.spot.r?.[0] ?? ''; $('.src', u).outerHTML = src(); $$('button', h).forEach((b) => b.onclick = () => ({ spot: spotSheet, when: whenSheet, people: peopleSheet })[b.dataset.k](redo)); table.people = plan.people; table.measure(); table.poke(); };
  const count = async (my) => { const near = nearOf(plan.spot, await Promise.all(plan.spot.r.map(region))); if (my !== screen) return; rooms = near.filter(hasRoom); const f = $('.fact', u); f.innerHTML = near.length ? roomLine(plan.spot, [near.length, rooms.length]) : ''; $('.rooms', f)?.addEventListener('click', () => roomSheet(rooms, () => { const own = rooms.filter((p) => !been().includes(p.s)); dealt = [...own, ...deal(pool.list.filter((p) => !own.some((q) => q.id === p.id)), plan)].slice(0, plan.count); table.serve(dealt.slice(0, 8)); })); table.measure(); };
  // 맞는 집이 없거나, 늦거나, 못 받았을 때: 이유와 바로 할 수 있는 일을 화면에 남겨 둔다
  const nothing = (title, why, acts = []) => { const e = $('.nothing', u); $('.go', u).hidden = !!title; $('.solo', u).hidden = !!title; e.innerHTML = title ? `<h2>${esc(title)}</h2><p>${esc(why)}</p>${acts.length ? `<div>${acts.map(([t]) => `<button type="button">${esc(t)}</button>`).join('')}</div>` : ''}` : ''; $$('button', e).forEach((b, i) => b.onclick = acts[i][1]); table.measure(); };
  const few = async (my) => {
    const kinds = plan.foods.join(', '), all = FOODS.slice(0, 4), acts = []; if (all.some((f) => !plan.foods.includes(f))) acts.push(['음식 종류 다 켜기', () => { plan.foods = [...all]; $$('.foods button', u).forEach((b) => b.setAttribute('aria-pressed', plan.foods.includes(b.textContent))); redo(); }]);
    const t = dealt.length ? `${kinds} 집은 ${dealt[0].n} 한 곳뿐이에요` : `${plan.spot.n}${plan.spot.p ? ' 주변' : ''}에 ${kinds} 집이 없어요`, w = `AI가 말한 집이 ${pool.far ? `${pool.far}km 안에 ` : ''}${dealt.length}곳이에요.${dealt.length ? ' 두 곳은 있어야 고를 수 있어요.' : ''}`; if (!acts.length && !plan.spot.p) acts.push(['다른 곳 고르기', () => spotSheet(redo)]); nothing(t, w, acts);
    for (const s of stationsBy(SP, plan.spot.p, 25).filter((s) => s.n !== plan.spot.n).slice(0, 12)) { const c = await candidates({ ...plan, spot: s }).catch(() => null); if (my !== turn) return; if (c && c.list.length >= 2) { acts.push([`${s.n}에서 찾기`, () => { plan.spot = s; redo(); }]); nothing(t, w, acts); if (acts.length >= 2) return; } }
  };
  let turn = 0;
  const redo = async (fresh = true) => { keepPlan(); draw(); if (!fresh) return; const my = screen, t = ++turn; nothing(); const slow = setTimeout(() => my === screen && t === turn && nothing('가게를 불러오고 있어요', '인터넷이 느린 것 같아요. 조금만 기다려 주세요.'), 1500); try { pool = await candidates(plan); clearTimeout(slow); if (my !== screen || t !== turn) return; nothing(); const l = pool.list.filter((p) => !been().includes(p.s)); pool.been = pool.list.length - l.length; const old = pool.list.find((p) => been().includes(p.s)); if (l.length >= plan.count) pool.list = l; else pool.been = 0; if (my !== screen) return; $('.lead', u).textContent = lead() !== LEAD || !pool.been ? lead() : `지난번에 정한 ${eun(old.n)} 뺐어요.`; await count(my); } catch (e) { clearTimeout(slow); if (my !== screen || t !== turn) return; dealt = []; table.serve([]); return nothing('후보를 못 받았어요', e.message, [['다시 해 보기', () => redo()]]); } if (my !== screen || t !== turn) return; dealt = deal(pool.list, plan); if (star && plan.spot === starAt) dealt = [star, ...dealt.filter((p) => p.id !== star.id)].slice(0, plan.count); table.serve(dealt.slice(0, 8)); if (dealt.length < 2) return few(t); if (dealt.length < plan.count) { $('.go', u).textContent = `후보 ${dealt.length}곳 차리기`; say(`${plan.spot.n}${plan.spot.p ? ' 주변' : ''}에서 ${dealt.length}곳만 찾았어요`); } };
  $$('.foods button', u).forEach((b) => b.onclick = () => { const f = b.textContent, i = plan.foods.indexOf(f); if (i >= 0 && plan.foods.length === 1) return say('한 가지는 켜 두세요'); i >= 0 ? plan.foods.splice(i, 1) : plan.foods.push(f); b.setAttribute('aria-pressed', i < 0); redo(); });
  $('.go', u).onclick = () => (dealt.length > 1 ? preview() : say('후보가 2곳은 있어야 해요')); $('.solo', u).onclick = () => { if (dealt.length > 1) guest({ solo: true, people: plan.people, places: dealt, spot: plan.spot, when: { d: plan.d, t: plan.t } }); };
  draw(); on.front = on.toss = null; table.people = plan.people; table.setMode('show'); redo(); live(u);
}
// 아직 안 지난 모임이 있으면 첫 화면에서 바로 이어 본다
const meets = () => store.get('meets', []).filter((x) => x.d >= seoul());
const remember = (M) => store.set('meets', [{ id: M.id, d: M.when.d }, ...meets().filter((x) => x.id !== M.id)].slice(0, 5)), forget = (id) => store.set('meets', meets().filter((x) => x.id !== id));
async function live(u) {
  const x = meets()[0], me = screen; if (!x) return; let M; try { M = await getJson(`/api/meetings/${x.id}?voter=${voter()}`); } catch (e) { if (e.status === 404) forget(x.id); return; } if (me !== screen) return;
  const R = M.result, t = !R ? (M.done ? `${M.people}명 중 ${M.done}명이 끝냈어요` : `${M.people}명 중 아직 끝낸 사람이 없어요`) : R.pick === null ? `${R.keep.length}곳이 똑같이 남았어요` : `${M.places[R.pick].n}, 여기로 정해졌어요`;
  $('.live', u).innerHTML = `<a href="/m/${M.id}"><span><b>${esc(sayDate(M.when.d))} ${esc(M.spot.n)} 모임</b>${esc(t)}</span><i>${R ? '결과 보기' : '이어서 보기'}</i></a>`; $('.live a', u).onclick = (e) => { e.preventDefault(); history.pushState(null, '', '/m/' + M.id); meeting(M.id); }; table.measure();
}
function roomSheet(l, serve) {
  const d = modal('방이나 단체석까지 나온 집', `<p class="tip">AI 답변에 "방"이나 "단체석"이 같이 나온 집이에요. 자리는 전화로 확인해 주세요.</p><ul class="list">${l.map((p) => `<li><div><b>${esc(p.n)}</b><small>${esc([dist(p, plan.spot), menuLine(p), p.f.slice(0, 2).join(', ')].filter(Boolean).join(' · '))}</small></div>${why(p).replace('GenRank에서 보기', '근거')}</li>`).join('')}</ul><button type="button" class="ok">이 집들부터 차리기</button>${src()}`);
  $('.ok', d).onclick = () => { d.close_(); serve(); };
}

// ── 고르는 창 ──────────────────────────────────────────
function modal(title, body) {
  const d = document.createElement('dialog'); d.className = 'pick'; d.setAttribute('aria-label', title); d.innerHTML = `<div class="in"><header><h2>${title}</h2><button type="button" class="x" aria-label="닫기"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></header>${body}</div>`;
  document.body.append(d); d.showModal(); d.close_ = () => { d.classList.add('bye'); setTimeout(() => { d.close(); d.remove(); }, still ? 0 : 180); }; $('.x', d).onclick = d.close_; d.onclick = (e) => { if (e.target === d) d.close_(); }; d.oncancel = (e) => { e.preventDefault(); d.close_(); }; return d;
}
function spotSheet(done) {
  const d = modal('어디서 모일까요?', `<div class="find"><input type="search" placeholder="역, 동네, 구 이름" autocomplete="off" enterkeyhint="search" aria-label="역, 동네, 구 이름"><button type="button" class="here">내 주변</button></div><ul class="spots"></ul>`), inp = $('input', d), ul = $('ul', d);
  const pick = (s) => { plan.spot = s; d.close_(); done(); }, key = (s) => s.replace(/\s/g, '').toLowerCase();
  const list = () => {
    const q = key(inp.value); let l;
    if (!q) l = HOT.map((n) => SP.find((s) => s.n === n)).filter(Boolean);
    else { const r = (s) => { const n = key(s.n); return n === q || n === q + '역' ? 0 : n.startsWith(q) ? 1 : s.a?.some((a) => key(a).startsWith(q)) ? 2 : n.includes(q) ? 3 : 9; }; l = SP.map((s) => [r(s), s]).filter((x) => x[0] < 9).sort((a, b) => a[0] - b[0] || '역구동'.indexOf(a[1].k) - '역구동'.indexOf(b[1].k) || b[1].c - a[1].c).slice(0, 30).map((x) => x[1]); }
    ul.innerHTML = l.map((s, i) => `<li><button type="button" data-i="${i}"><b>${esc(s.n)}</b><span>${esc(s.sub)}</span><em>${s.c}곳</em></button></li>`).join('') || `<li class="none">"${esc(inp.value)}" 주변은 아직 후보가 부족해요. 아래 역에서 고르거나 구 이름으로 찾아 보세요.</li>${HOT.slice(0, 6).map((n) => `<li><button type="button" data-n="${n}"><b>${n}</b></button></li>`).join('')}`;
    $$('button', ul).forEach((b) => b.onclick = () => pick(b.dataset.n ? SP.find((s) => s.n === b.dataset.n) : l[+b.dataset.i]));
  };
  inp.oninput = list; inp.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) $('button', ul)?.click(); }; list();
  $('.here', d).onclick = (e) => { const b = e.currentTarget; b.textContent = '찾는 중'; navigator.geolocation?.getCurrentPosition((g) => { const p = [g.coords.latitude, g.coords.longitude], near = SP.filter((s) => s.p).map((s) => [km(s.p, p), s]).sort((a, b) => a[0] - b[0]); if (!near.length || near[0][0] > 4) { b.textContent = '내 주변'; ul.innerHTML = '<li class="none">지금 계신 곳 주변은 아직 후보가 없어요. 역 이름으로 찾아 주세요.</li>'; return; } pick({ n: `${near[0][1].n} 근처`, sub: '내 주변', p: p.map((x) => Math.round(x * 1e3) / 1e3), r: near[0][1].r, c: near[0][1].c, me: true }); }, () => { b.textContent = '내 주변'; ul.innerHTML = '<li class="none">위치를 쓸 수 없어요. 역 이름으로 찾아 주세요.</li>'; }, { timeout: 9000, maximumAge: 3e5 }); };
}
function whenSheet(done) {
  let { d: day, t } = plan, base = day.slice(0, 7); const min = seoul(), max = seoul(120);
  const TT = []; for (let h = 11; h <= 22; h++) for (const m of ['00', '30']) if (!(h === 22 && m === '30')) TT.push(`${h}:${m}`);
  const d = modal('언제 모일까요?', `<div class="cal"></div><div class="times" role="group" aria-label="시간">${TT.map((x) => `<button type="button" data-t="${x}">${sayTime(x)}</button>`).join('')}</div><button type="button" class="ok"></button>`);
  const draw = () => {
    const [y, m] = base.split('-').map(Number), first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), n = new Date(Date.UTC(y, m, 0)).getUTCDate();
    $('.cal', d).innerHTML = `<div class="mon"><button type="button" data-m="-1" aria-label="지난달" ${base <= min.slice(0, 7) ? 'disabled' : ''}>‹</button><b>${y}년 ${m}월</b><button type="button" data-m="1" aria-label="다음 달" ${base >= max.slice(0, 7) ? 'disabled' : ''}>›</button></div><div class="grid">${[...'일월화수목금토'].map((x) => `<i>${x}</i>`).join('')}${'<span></span>'.repeat(first)}${Array.from({ length: n }, (_, i) => { const k = `${base}-${String(i + 1).padStart(2, '0')}`; return `<button type="button" data-d="${k}" aria-label="${sayDate(k)}" aria-pressed="${k === day}" ${k < min || k > max ? 'disabled' : ''}>${i + 1}</button>`; }).join('')}</div>`;
    $$('[data-m]', d).forEach((b) => b.onclick = () => { const x = new Date(Date.UTC(y, m - 1 + +b.dataset.m, 1)); base = x.toISOString().slice(0, 7); draw(); }); $$('[data-d]', d).forEach((b) => b.onclick = () => { day = b.dataset.d; draw(); });
    $$('.times button', d).forEach((b) => { b.setAttribute('aria-pressed', b.dataset.t === t); b.onclick = () => { t = b.dataset.t; draw(); }; }); $('.ok', d).textContent = `${sayDate(day)} ${sayTime(t)}`;
  };
  draw(); const cur = $('.times [aria-pressed=true]', d); if (cur) $('.times', d).scrollLeft = cur.offsetLeft - 120; $('.ok', d).onclick = () => { plan.d = day; plan.t = t; d.close_(); done(false); };
}
function peopleSheet(done) {
  let { people: n, count: c } = plan;
  const d = modal('몇 명이 모이나요?', `<div class="step"><button type="button" aria-label="한 명 빼기">−</button><b></b><button type="button" aria-label="한 명 더하기">+</button></div><h3>후보는 몇 곳 차릴까요?</h3><div class="counts">${[[8, '한 상'], [16, '두 상'], [24, '세 상']].map(([x, t]) => `<button type="button" data-c="${x}"><b>${x}곳</b><span>${t}</span></button>`).join('')}</div><p class="tip"></p><button type="button" class="ok">이대로</button>`), bs = $$('.step button', d);
  const draw = () => { $('.step b', d).textContent = `${n}명`; bs[0].disabled = n <= 2; bs[1].disabled = n >= 20; $$('[data-c]', d).forEach((b) => { b.setAttribute('aria-pressed', +b.dataset.c === c); b.onclick = () => { c = +b.dataset.c; draw(); }; }); $('.tip', d).textContent = n <= 3 ? '3명까지는 누가 내렸는지 서로 짐작할 수도 있어요.' : '상 하나에 8곳씩 올라가요. 한 상을 다 보면 다음 상이 나와요.'; table.people = n; table.poke(); };
  bs[0].onclick = () => { n--; draw(); }; bs[1].onclick = () => { n++; draw(); }; draw(); $('.ok', d).onclick = () => { const f = c !== plan.count; plan.people = n; plan.count = c; d.close_(); done(f); };
}

// ── 상 하나에 8곳씩 보여 주는 공통 부분 ────────────────────
const arrow = (d) => `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="${d < 0 ? 'M12.500 4 6.500 10l6 6' : 'M7.500 4l6 6-6 6'}" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const info = '<div class="info" aria-live="polite"><div class="fname">&nbsp;</div><p>&nbsp;</p></div>', act = (t) => `<div class="act"><button type="button" class="nav" aria-label="왼쪽 요리">${arrow(-1)}</button><button type="button" class="pull">${t}</button><button type="button" class="nav" aria-label="오른쪽 요리">${arrow(1)}</button></div>`;
const line = (p, spot) => [dist(p, spot), menuLine(p), p.f?.slice(0, 1)[0]].filter(Boolean).join(' · ');
function showFront(u, get, spot) { return (id, drag) => { const p = get(id), box = $('.info', u); if (!p || !box) return; const set = () => { const n = $('.fname', box); n.textContent = p.n; n.classList.toggle('long', p.n.length > 9); n.classList.toggle('xlong', p.n.length > 14); $('p', box).innerHTML = `<span>${esc(line(p, spot))}</span> ${why(p)}`; }; if (still) return set(); clearTimeout(box._t); box.animate([{ opacity: 1 }, { opacity: 0, filter: 'blur(4px)' }], { duration: 70, fill: 'forwards' }); box._t = setTimeout(() => { set(); box.getAnimations().forEach((a) => a.cancel()); box.animate([{ opacity: 0, filter: 'blur(4px)', transform: 'translateY(6px)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { duration: 200, easing: EASE }); }, drag ? 40 : 70); }; }

// ── 보내기 전에 상 훑어보기 ──────────────────────────────
const seat = (l) => l.forEach((p, i) => { dealt[Math.min(dealt.length - 1, (i >> 1) * 8 + 2 + (i % 2) * 4)] = p; });
let owned = { spot: '', list: [] }; // 직접 넣은 집: 첫 화면에 다녀와도 장소가 같으면 다시 올린다
function preview() {
  if (owned.spot === plan.spot.n) seat(owned.list);
  let c = 0; const N = () => Math.ceil(dealt.length / 8);
  const u = ui('guest', `<div class="brand"><strong>${NAME}</strong><button type="button" class="link first">처음으로</button></div><h2>이 상을 보낼까요?</h2><p>${esc(plan.spot.n)} · ${sayWhen({ d: plan.d, t: plan.t })} · ${plan.people}명${pool.been ? ' · 지난번 집은 뺐어요' : ''}</p>`, `<div class="tabs"></div>${info}${act('다른 집으로')}<div class="sendrow"><button type="button" class="link again">다시 차리기</button><button type="button" class="link own">아는 집 넣기</button><button type="button" class="send">링크 만들기</button></div>${src()}`);
  const now = () => dealt.slice(c * 8, c * 8 + 8), get = (id) => dealt.find((p) => p.id === id), f = showFront(u, get, plan.spot); let front = null; on.front = (id, d) => { front = id; f(id, d); }; on.toss = (id) => swap(id);
  const tabs = () => { $('.tabs', u).innerHTML = N() > 1 ? Array.from({ length: N() }, (_, i) => `<button type="button" aria-pressed="${i === c}">${i + 1}번 상</button>`).join('') : ''; $$('.tabs button', u).forEach((b, i) => b.onclick = () => { c = i; tabs(); table.serve(now()); }); table.measure(); };
  const swap = (id) => { const rest = pool.list.filter((p) => !dealt.some((q) => q.id === p.id)); if (!rest.length) return say('이 주변에는 더 바꿀 집이 없어요'); put(id, deal(rest, { ...plan, count: 1 })[0]); };
  const put = (id, n) => { table.toss(id); dealt[dealt.findIndex((p) => p.id === id)] = n; table.put(n); owned = { spot: plan.spot.n, list: dealt.filter((p) => p.me) }; };
  $$('.nav', u).forEach((b, i) => b.onclick = () => table.turn(i ? 1 : -1)); $('.pull', u).onclick = () => swap(front);
  $('.again', u).onclick = () => { const mine = dealt.filter((p) => p.me); dealt = deal(pool.list, plan, new Set(dealt.map((p) => p.id))); seat(mine); c = 0; tabs(); table.serve(now()); };
  $('.first', u).onclick = () => history.back(); // 휴대폰 뒤로 가기와 같은 길
  $('.own', u).onclick = () => { // 앞에 있는 집 자리에 총무가 아는 집을 올린다
    const full = now().filter((p) => p.me).length >= OWN_MAX, old = get(front); if (full && !old?.me) return say(`직접 넣는 집은 한 상에 ${OWN_MAX}곳까지예요`);
    const d = modal('아는 집 넣기', `<div class="find"><input type="text" maxlength="20" placeholder="가게 이름" autocomplete="off" enterkeyhint="done" aria-label="가게 이름"></div><p class="tip">지금 앞에 있는 ${esc(old.n)} 자리에 올라가요. 다들 볼 수 있고, "직접 추가"라고 표시돼요.</p><button type="button" class="ok">상에 올리기</button>`), inp = $('input', d);
    const add = () => { const n = cleanName(inp.value); if (n.length < 2) return inp.focus(); if (/https?:|www\.|\/\//i.test(n)) return say('주소 말고 가게 이름만 적어 주세요'); if (dealt.some((p) => p.n === n)) return say('이미 상에 있는 집이에요'); d.close_(); put(front, { ...ownPlace(n), id: 'me:' + n }); };
    inp.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) add(); }; $('.ok', d).onclick = add; inp.focus();
  };
  $('.send', u).onclick = async (e) => { const b = e.currentTarget; b.disabled = true; b.textContent = '만드는 중'; try { const r = await post('/api/meetings', { spot: { n: plan.spot.n, sub: plan.spot.sub, p: plan.spot.me ? plan.spot.p : undefined }, date: plan.d, time: plan.t, people: plan.people, places: dealt.map((p) => (p.me ? { me: p.n } : p.id)) }); store.set('host:' + r.id, r.host); history.pushState(null, '', '/m/' + r.id); meeting(r.id, true); } catch (x) { say(x.message); b.disabled = false; b.textContent = '링크 만들기'; } };
  history.pushState({ p: 1 }, '', location.pathname); tabs(); table.setMode('pick'); table.serve(now(), { drop: false });
}

// ── 빼고 싶은 집 내리기 ─────────────────────────────────────
const leave = (e) => { e.preventDefault(); clearInterval(poll); history.pushState(null, '', '/'); home(); }; // 뒤로 가기로 돌아올 수 있게 주소를 쌓는다
function guest(M, mine = []) {
  const key = `draft:${M.id}`, was = M.solo ? null : store.get(key), mineToo = !M.solo && !store.get('host:' + M.id); // 나갔다 돌아와도 고르던 대로
  let c = was?.c ?? 0, front = null; const P = M.places.map((p, i) => ({ ...p, id: i })), hand = new Set(was?.hand ?? mine), cant = new Set(was?.cant), N = Math.ceil(P.length / 8); // hand=손으로 내린 집, cant=못 먹는 것
  const isOut = (p) => hand.has(p.id) || [...cant].some((k) => p.v?.includes(k)), left = () => P.filter((p) => !isOut(p)), now = () => P.slice(c * 8, c * 8 + 8), get = (id) => P[id];
  const u = ui('guest', `${mineToo ? `<div class="brand"><strong>${NAME}</strong><a class="link mine" href="/">나도 상 차리러 가기</a></div>` : ''}<h2>빼고 싶은 집을 내려 주세요</h2><p>${esc(M.spot.n)} · ${sayWhen(M.when)} · ${M.people}명 · 익명으로 내려요</p>`,
    `<p class="hint" aria-live="polite"></p><div class="tabs"></div>${info}${act('이 집 내리기')}<div class="cant"><span>못 먹는 것</span>${CANT.map(([n, k]) => `<button type="button" data-k="${k}" aria-pressed="${cant.has(k)}">${n}</button>`).join('')}</div><div class="sendrow"><button type="button" class="link all">목록으로 보기</button><button type="button" class="send"></button></div>${src()}`);
  u.insertAdjacentHTML('afterbegin', '<div class="floor"></div>'); const f = showFront(u, get, M.spot), shown = new Set();
  $('.mine', u)?.addEventListener('click', leave);
  const draw = () => {
    if (!M.solo) store.set(key, { hand: [...hand], cant: [...cant], c });
    $('.tabs', u).innerHTML = N > 1 ? Array.from({ length: N }, (_, i) => `<button type="button" aria-pressed="${i === c}">${i + 1}번 상 <small>${P.slice(i * 8, i * 8 + 8).filter((p) => !isOut(p)).length}</small></button>`).join('') : ''; $$('.tabs button', u).forEach((b, i) => b.onclick = () => go(i));
    const l = left().length; $('.hint', u).textContent = cant.size ? (P.some((p) => p.me) ? '메뉴 이름으로 걸렀어요. 직접 넣은 집은 안 걸러져요' : '메뉴 이름으로 걸렀어요. 알레르기는 가게에 확인하세요') : down.length ? '쏟은 음식을 누르면 다시 주워요' : '아래로 끌어내려도 돼요'; $('.send', u).textContent = c < N - 1 ? '다음 상 보기' : `${l}곳 남기고 보내기`; const here = now().filter((p) => !isOut(p)).length; u.classList.toggle('empty', !here); if (!here) { $('.fname', u).textContent = '이 상은 다 내렸어요'; $('.info p', u).innerHTML = '&nbsp;'; }
  };
  // 바닥: 이 상에서 내린 집들. 자리는 table이 고르고, 그 위에 보이지 않는 단추를 얹어 다시 줍는다
  let down = []; const at = {}, box = $('.floor', u);
  const lay = () => { if (!box.isConnected) return; const l = down.map((i) => ({ i, ...table.place(at[i]) })); l.forEach((p) => { const e = $(`[data-p="${p.i}"]`, box); if (!e) return; const gap = Math.min(...l.filter((q) => q !== p).map((q) => Math.hypot(q.x - p.x, q.y - p.y)), 999), w = Math.max(40, Math.min(gap, p.w * 1.05)); e.style.cssText = `left:${p.x}px;top:${p.y}px;width:${w}px;height:${w}px`; }); };
  const sweep = () => { const out = now().filter(isOut).map((p) => p.id); down = down.filter((i) => out.includes(i)); for (const i of out) if (!down.includes(i)) { at[i] ??= table.spot(down.map((k) => at[k])); down.push(i); } box.innerHTML = down.map((i) => `<button type="button" data-p="${i}" aria-label="${esc(P[i].n)} 다시 줍기"></button>`).join(''); $$('button', box).forEach((e) => e.onclick = () => { lift(+e.dataset.p); egg('pick'); }); lay(); };
  on.room = lay;
  const lift = (id) => { delete at[id]; hand.delete(id); if (isOut(P[id])) { const was = P.filter((q) => q.id !== id && isOut(q)); cant.clear(); $$('.cant button', u).forEach((x) => x.setAttribute('aria-pressed', false)); was.forEach((q) => hand.add(q.id)); } sync(); };
  const sync = () => { let k = 0; sweep(); for (const p of now()) { const o = isOut(p); if (o && shown.has(p.id)) { shown.delete(p.id); setTimeout(() => isOut(p) && table.drop(p.id, at[p.id]), 110 * k++); } else if (!o && !shown.has(p.id)) { shown.add(p.id); setTimeout(() => !isOut(p) && table.put(p), 110 * k++); } } draw(); };
  const go = (i) => { c = i; shown.clear(); now().filter((p) => !isOut(p)).forEach((p) => shown.add(p.id)); draw(); table.serve(now().filter((p) => !isOut(p))); down = []; sweep(); table.mess(down.map((i) => ({ p: P[i], at: at[i] }))); };
  const drop = (id) => { if (id === null || id === undefined) return; if (left().length === 1) { if (egg('all')) return; app.animate([0, -8, 7, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 360 }); return say('한 곳은 남겨 주세요'); } hand.add(id); shown.delete(id); sweep(); table.drop(id, at[id]); draw(); times[id] = (times[id] ?? 0) + 1; if (times[id] % 3 === 0) egg('tug'); };
  const times = {}; // 같은 집을 몇 번 내렸나
  on.front = (id, d) => { if (id === null) return; front = id; f(id, d); }; on.toss = drop;
  $$('.nav', u).forEach((b, i) => b.onclick = () => table.turn(i ? 1 : -1)); $('.pull', u).onclick = () => drop(front);
  $$('.cant button', u).forEach((b) => b.onclick = () => { const k = b.dataset.k, was = cant.has(k); was ? cant.delete(k) : cant.add(k); if (!left().length) { cant.delete(k); return egg('all') || say('그러면 남는 집이 없어요. 한 곳은 남겨 주세요'); } b.setAttribute('aria-pressed', !was); sync(); });
  $('.all', u).onclick = () => { const d = modal('빼고 싶은 집은 꺼 주세요', `<ul class="list">${P.map((p) => `<li><label><input type="checkbox" ${isOut(p) ? '' : 'checked'} data-i="${p.id}"><span><b>${esc(p.n)}</b><small>${esc(line(p, M.spot))}</small></span></label>${why(p).replace('GenRank에서 보기', '근거')}</li>`).join('')}</ul><button type="button" class="ok">상으로 돌아가기</button>`); $$('input', d).forEach((x) => x.onchange = () => { const id = +x.dataset.i; if (x.checked) return lift(id); else if (left().length === 1) { x.checked = true; return say('한 곳은 남겨 주세요'); } else hand.add(id); sync(); }); $('.ok', d).onclick = d.close_; };
  $('.send', u).onclick = async (e) => {
    if (c < N - 1) return go(c + 1); const out = P.filter(isOut).map((p) => p.id), b = e.currentTarget;
    if (M.solo) { solo(M, out); if (!out.length) egg('none'); return; } b.disabled = true; b.textContent = '보내는 중';
    try { const r = await post(`/api/meetings/${M.id}/votes`, { voter: voter(), out }); store.set(key, null); r.result ? result(r) : waiting(r); if (!out.length) egg('none'); } catch (x) { say(x.message); if (/정해졌/.test(x.message)) return meeting(M.id); b.disabled = false; draw(); }
  };
  table.people = M.people; table.setMode('pick'); go(c); spinEgg('spin');
  // 20초 동안 아무것도 안 건드리면
  const me = screen; let t; const idle = () => { clearTimeout(t); if (me === screen) t = setTimeout(() => { if (me === screen && !document.hidden && !$('dialog[open]')) egg('idle'); }, 20000); }; on.touch = idle; idle();
}
const voter = () => { let v = store.get('voter'); if (!v) { v = crypto.randomUUID(); store.set('voter', v); } return v; };

// 혼자 해보기: 나머지 사람은 저마다 한두 가지 이유로 몇 곳씩 내리는 가상 참석자
function solo(M, out) {
  const votes = [out]; for (let i = 1; i < M.people; i++) { const dis = Math.random() < .45 ? CANT[Math.floor(Math.random() * 5)][1] : null, v = M.places.map((p, k) => k).filter((k) => (dis && M.places[k].v?.includes(dis)) || Math.random() < .09); votes.push(v.length < M.places.length ? v : v.slice(1)); }
  result({ ...M, result: decide(M.places, votes, M.spot) }, true);
}

// ── 모임 주소로 들어왔을 때 ────────────────────────────────
let poll = 0;
async function meeting(id, fresh) {
  const me = ++screen; let M; try { M = await getJson(`/api/meetings/${id}?voter=${voter()}`); } catch (e) { return broken(e.message, e.status === 404 ? null : () => meeting(id)); }
  if (me !== screen) return; week = M.week; zone = M.spot.r ?? ''; document.title = `${sayWhen(M.when)} ${M.spot.n} 모임 | ${NAME}`; table.people = M.people; remember(M);
  if (M.result) return result(M); if (fresh) return share(M); if (M.mine) return waiting(M); guest(M);
}
const link = (M) => `${location.origin}/m/${M.id}`, invite = (M) => `${sayWhen(M.when)} ${M.spot.n} 모임이에요. 빼고 싶은 집만 내려 주세요.`;
async function send(M, b) { if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: NAME, text: invite(M), url: link(M) }); return; } catch (e) { if (e.name === 'AbortError') return; } } flash(b, (await copy(`${invite(M)}\n${link(M)}`)) ? '복사했어요. 단톡에 붙여 주세요' : link(M)); }
function share(M) {
  table.setMode('show'); table.serve(M.places.slice(0, 8).map((p, i) => ({ ...p, id: i })), { drop: false }); on.front = on.toss = null;
  const u = ui('mid', `<h2>링크가 나왔어요</h2><p>단톡에 보내면 다들 폰에서 바로 빼고 싶은 집을 내려요. 가입은 없어요.</p>`, `<p class="url">${esc(link(M).replace(/^https?:\/\//, ''))}</p><button type="button" class="go">단톡에 보내기</button><button type="button" class="ghost mine">내 것부터 내리기</button>${src()}`);
  $('.go', u).onclick = (e) => send(M, e.currentTarget); $('.mine', u).onclick = () => guest(M);
}
function waiting(M) {
  const host = store.get('host:' + M.id); clearInterval(poll); on.front = on.toss = null; const keep = M.places.map((p, i) => ({ ...p, id: i })).filter((p) => !M.mine?.includes(p.id)); table.setMode('show'); table.serve(keep.slice(0, 8), { drop: false });
  const u = ui('mid', `<h2></h2><p>다 끝나면 이 화면에서 바로 정해져요. 무엇이 내려갔는지는 그때까지 아무도 몰라요.</p>`, `<div class="dots" aria-hidden="true"></div>${host ? '<button type="button" class="go again">링크 다시 보내기</button><button type="button" class="ghost now">여기까지만 받고 정하기</button>' : '<button type="button" class="go mine">나도 상 차리러 가기</button>'}<button type="button" class="link edit">다시 고르기</button>${src()}`), me = screen;
  const draw = (m) => { $('h2', u).textContent = `${m.people}명 중 ${m.done}명이 끝냈어요`; $('.dots', u).innerHTML = Array.from({ length: m.people }, (_, i) => `<i class="${i < m.done ? 'on' : ''}"></i>`).join(''); }; draw(M); table.measure();
  spinEgg('spinWait');
  $('.mine', u)?.addEventListener('click', leave); $('.edit', u).onclick = () => { clearInterval(poll); guest(M, M.mine ?? []); }; $('.again', u)?.addEventListener('click', (e) => send(M, e.currentTarget));
  $('.now', u)?.addEventListener('click', async () => { try { result(await post(`/api/meetings/${M.id}/close`, { host, voter: voter() })); } catch (x) { say(x.message); } });
  poll = setInterval(async () => { if (me !== screen) return clearInterval(poll); if (document.hidden) return; try { const m = await getJson(`/api/meetings/${M.id}?voter=${voter()}`); if (me !== screen) return; if (m.result) { clearInterval(poll); result(m); } else draw(m); } catch { /* 다음 번에 다시 */ } }, 4000);
}

// ── 결과 ───────────────────────────────────────────────
function notice(M, i) { const p = M.places[i]; return [`모임 장소 정했어요`, `${sayWhen(M.when)}, ${M.people}명`, p.me ? p.n : `${p.n} (${menuLine(p)})`, p.a, M.id ? link(M) : ''].filter(Boolean); }
async function result(M, solo) {
  clearInterval(poll); const R = M.result, all = M.places.map((p, i) => ({ ...p, id: i })), tail = all.filter((p) => !R.keep.includes(p.id)), head = R.keep.slice(0, R.tie ? 8 : 3); on.front = on.toss = null;
  const seen = !solo && store.get('seen:' + M.id), u = ui('mid', `<h2>${seen ? '' : '다들 내리는 중'}</h2><p>${seen ? '' : solo ? '가상 참석자들이 빼고 싶다고 한 집이 내려가요.' : `${M.done ?? M.people}명이 빼고 싶다고 한 집이 내려가요.`}</p>`, ''), me = screen; $('.bot', u).style.minHeight = '150px';
  const show = [...head.map((i) => all[i]), ...tail].slice(0, 8).sort((a, b) => a.id - b.id);
  table.setMode('show'); table.serve(show, { drop: false }); if (!seen) { table.spin(6); await wait(800); for (const p of show.filter((p) => !head.includes(p.id))) { if (me !== screen) return; table.vel = Math.max(table.vel, still ? 0 : 4.2); table.toss(p.id, 1.15); await wait(400); } await wait(600); } if (me !== screen) return; if (R.pick !== null) table.crown(R.pick);
  store.set('seen:' + M.id, 1); u.classList.add('done'); await wait(seen ? 0 : 450); if (me !== screen) return; sheet(M, solo);
}
function sheet(M, solo) {
  const R = M.result, host = solo || store.get('host:' + M.id), el = document.createElement('section'); el.className = 'sheet'; app.append(el);
  const choose = async (i) => { if (!solo) { try { await post(`/api/meetings/${M.id}/swap`, { host, pick: i }); } catch (x) { return say(x.message); } } table.crown(i); draw(i); el.scrollTop = 0; };
  // 거리로 못 가리는 동점: 총무가 고르고, 나머지는 고를 때까지 기다린다
  const ask = () => {
    el.innerHTML = `<h2>${R.keep.length}곳이 똑같이 남았어요</h2><p class="how">${host ? '거리로는 가릴 수 없어서 총무가 한 곳을 골라요.' : '총무가 고르면 이 화면에 바로 떠요. 모임을 만든 휴대폰에서 고를 수 있어요.'}</p>
      <ul class="tie">${R.keep.map((i) => { const p = M.places[i], t = `<b>${esc(p.n)}</b><small>${esc(line(p, M.spot))}</small>`; return `<li>${host ? `<button type="button" data-i="${i}"><span>${t}</span><i>고르기</i></button>${why(p).replace('GenRank에서 보기', '근거').replace('지도에서 찾기', '지도')}` : `<span>${t}</span>${why(p)}`}</li>`; }).join('')}</ul>${src()}`;
    $$('.tie button', el).forEach((b) => b.onclick = () => choose(+b.dataset.i));
    if (!host) { const me = screen; poll = setInterval(async () => { if (me !== screen) return clearInterval(poll); if (document.hidden) return; try { const m = await getJson(`/api/meetings/${M.id}?voter=${voter()}`); if (me === screen && m.result?.pick != null) { clearInterval(poll); table.crown(m.result.pick); draw(m.result.pick); } } catch { /* 다음 번에 다시 */ } }, 4000); }
  };
  const draw = (pick) => {
    const p = M.places[pick], rest = R.tie ? [] : R.keep.filter((i) => i !== pick).slice(0, 2), gone = M.places.map((_, i) => i).filter((i) => !R.keep.includes(i)), n = notice(M, pick);
    if (!solo && !p.me) store.set('been', [{ s: p.s, id: M.id }, ...store.get('been', []).filter((x) => x.id !== M.id && x.s !== p.s)].slice(0, 6));
    el.innerHTML = `<h2>${esc(p.n)}</h2><p class="how">${R.tie ? `똑같이 남은 ${R.keep.length}곳 가운데 총무가 골랐어요.` : !R.clean ? '모두 한 번씩은 내려가서, 가장 적게 내려간 집이에요.' : R.keep.length > 1 ? `아무도 안 내린 ${R.keep.length}곳 가운데 ${pick === R.keep[0] && M.spot.p ? `${esc(M.spot.n)}에서 가장 가까워요.` : '하나예요.'}` : '끝까지 남은 한 곳이에요.'}</p>
      <p class="note">${n.map((t, i) => i === 2 ? `<b>${esc(t)}</b>` : esc(t)).join('<br>')}</p><button type="button" class="copy">공지 복사</button>
      <div class="two"><a href="${mapUrl(p, M.spot)}">지도에서 전화하기</a><button type="button" class="ics">캘린더에 넣기</button></div>
      ${rest.length && host ? `<div class="rest"><span>자리가 없으면</span>${rest.map((i) => `<button type="button" data-i="${i}">${esc(M.places[i].n)}</button>`).join('')}</div>` : R.tie && host ? '<button type="button" class="link re">남은 집에서 다시 고르기</button>' : ''}
      <details><summary>내려간 집 ${gone.length}곳</summary><ul>${gone.map((i) => `<li>${esc(M.places[i].n)} ${why(M.places[i]).replace('GenRank에서 보기', '근거')}</li>`).join('')}</ul></details>
      <p class="tip">${M.spot.z?.[0] >= 8 ? `${esc(roomFact(M.spot))} ` : ''}영업 여부와 자리는 전화로 확인해 주세요. ${p.me ? '총무가 직접 넣은 집이에요.' : why(p)}</p>${src()}<a class="new" href="/">${solo ? '진짜로 모임 만들기' : '새 모임 만들기'}</a>`;
    $('.copy', el).onclick = async (e) => { const b = e.currentTarget, ok = await copy(n.join('\n')); if (!ok) getSelection().selectAllChildren($('.note', el)); flash(b, ok ? '복사했어요' : '글을 골라 뒀어요. 복사를 눌러 주세요'); b.classList.toggle('ok', ok); };
    $('.ics', el).onclick = () => ics(M, p); $('.new', el).onclick = (e) => { e.preventDefault(); home(); };
    $$('.rest button', el).forEach((b) => b.onclick = () => choose(+b.dataset.i)); $('.re', el)?.addEventListener('click', ask);
  };
  R.pick === null ? ask() : draw(R.pick); const wide = app.clientWidth > 860; if (!still) el.animate([{ transform: wide ? 'translateX(110%)' : 'translateY(105%)' }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.32,.72,0,1)' }); el.tabIndex = -1; el.focus({ preventScroll: true });
}
function ics(M, p) {
  const s = (M.when.d + 'T' + M.when.t).replace(/[-:]/g, ''), h = String(Math.min(23, +M.when.t.slice(0, 2) + 2)).padStart(2, '0'), t = (x) => String(x).replace(/[\\;,]/g, '\\$&');
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//amudena//KO', 'BEGIN:VEVENT', `UID:${M.id ?? Date.now()}@amudena`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;TZID=Asia/Seoul:${s}00`, `DTEND;TZID=Asia/Seoul:${s.slice(0, 9)}${h}${M.when.t.slice(3)}00`, `SUMMARY:${t(p.n)} 모임`, `LOCATION:${t(p.a ?? M.spot.n)}`, `DESCRIPTION:${t(notice(M, M.places.indexOf(p)).join('\n')).replace(/\n/g, '\\n')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' })); a.download = '모임.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function broken(msg, retry) { const u = ui('mid', `<div class="brand"><strong>${NAME}</strong></div><h2>${esc(msg)}</h2>`, `${retry ? '<button type="button" class="go">다시 해 보기</button>' : ''}<button type="button" class="ghost">새 모임 만들기</button>`); if (retry) $('.go', u).onclick = retry; $('.ghost', u).onclick = () => home(); }

function route() { clearInterval(poll); document.querySelectorAll('dialog').forEach((d) => d.remove()); const [, k, v] = location.pathname.split('/'); const x = (() => { try { return v && decodeURIComponent(v); } catch { return v; } })(); if (k === 'm') meeting(v); else home(k === 's' ? x : undefined, k === 'p' ? x : undefined); }
addEventListener('popstate', route); route();
if (import.meta.env?.DEV || location.hostname === 'localhost') window.__t = () => table;
