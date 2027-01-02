// 화면(정적 파일), 모임 저장 API, 주소별 제목·미리보기. GenRank는 여기서 부르지 않는다(매주 Actions가 데이터를 굽는다).
import { DurableObject } from 'cloudflare:workers';
import { NAME, sayWhen, decide, validDate, validTime, cleanName, ownPlace, OWN_MAX, firstPlan, km } from '../src/shared.js';
import { esc, homeTop, homeBot, homeMore, spotMore, shopMore, nearOf, hasRoom, spotTitle, shopTitle, regionOf, spotOf, shopUrl, entity, noSpot, noShop, noMeeting, allSpots, jsonLd, LEAD, shopLead } from '../src/pages.js';
const json = (o, s = 200) => Response.json(o, { status: s, headers: { 'cache-control': 'no-store' } });
const fail = (s, m) => json({ error: m }, s);
const rid = (n) => { const a = 'abcdefghijkmnpqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint8Array(n)); return Array.from(b, (x) => a[x % 32]).join(''); };

export class Meeting extends DurableObject {
  async create(m) { if (await this.ctx.storage.get('m')) return false; await this.ctx.storage.put({ m, votes: {} }); await this.ctx.storage.setAlarm(Math.max(Date.parse(m.when.d), Date.now()) + 30 * 864e5); return true; }
  async alarm() { await this.ctx.storage.deleteAll(); } // 모임 날에서 30일 뒤 지운다
  async read(voter) {
    const m = await this.ctx.storage.get('m'); if (!m) return null; const votes = await this.ctx.storage.get('votes'), { host, ...pub } = m;
    return { ...pub, done: Object.keys(votes).length, mine: voter ? votes[voter] ?? null : null }; // 누가 무엇을 내렸는지는 내보내지 않는다
  }
  async vote(voter, out) {
    const m = await this.ctx.storage.get('m'); if (!m) return null; const votes = await this.ctx.storage.get('votes');
    if (m.result) return 'closed'; if (!votes[voter] && Object.keys(votes).length >= 40) return 'full';
    votes[voter] = [...new Set(out)].filter((i) => Number.isInteger(i) && i >= 0 && i < m.places.length); if (votes[voter].length >= m.places.length) return 'all';
    await this.ctx.storage.put({ votes }); if (Object.keys(votes).length >= m.people) await this.close(m.host); return 'ok';
  }
  async close(host) {
    const m = await this.ctx.storage.get('m'); if (!m) return null; if (m.host !== host) return 'host'; if (m.result) return 'ok';
    const votes = Object.values(await this.ctx.storage.get('votes')); if (!votes.length) return 'none';
    m.result = decide(m.places, votes, m.spot); await this.ctx.storage.put({ m }); return 'ok';
  }
  async swap(host, i) { const m = await this.ctx.storage.get('m'); if (!m?.result) return null; if (m.host !== host) return 'host'; if (!m.result.keep.includes(i)) return 'bad'; m.result.pick = i; await this.ctx.storage.put({ m }); return 'ok'; }
}

const asset = async (env, p) => { const r = await env.ASSETS.fetch(new URL(p, 'https://a.local')); return r.ok ? r.json() : null; };
const room = (env, id) => env.MEETING.get(env.MEETING.idFromName(id));

async function create(req, env) {
  const b = await req.json().catch(() => null); if (!b || !validDate(b.date) || !validTime(b.time)) return fail(400, '날짜와 시간을 다시 골라 주세요');
  const people = Number(b.people); if (!(Number.isInteger(people) && people >= 2 && people <= 20)) return fail(400, '인원은 2명에서 20명까지예요');
  if (!Array.isArray(b.places) || b.places.length < 2 || b.places.length > 24) return fail(400, '후보를 다시 차려 주세요');
  // 가게 정보는 화면이 보낸 글을 믿지 않고 우리 데이터에서 다시 읽는다
  const own = b.places.map((x) => (x && typeof x === 'object' ? cleanName(x.me) : null)), names = own.filter((n) => n !== null); // 총무가 적은 이름은 다듬어서만 받는다
  if (names.some((n) => n.length < 2 || /https?:|www\.|\/\//i.test(n)) || new Set(names).size < names.length || names.length === own.length) return fail(400, '직접 넣은 집 이름을 다시 봐 주세요');
  for (let i = 0; i < own.length; i += 8) if (own.slice(i, i + 8).filter((n) => n !== null).length > OWN_MAX) return fail(400, `직접 넣는 집은 한 상에 ${OWN_MAX}곳까지예요`);
  const regs = [...new Set(b.places.filter((x, i) => own[i] === null).map((x) => String(x).split(':')[0]))]; if (regs.length > 12 || regs.some((r) => !/^[a-z-]{2,30}$/.test(r))) return fail(400, '후보를 다시 차려 주세요');
  const data = Object.fromEntries(await Promise.all(regs.map(async (r) => [r, await asset(env, `/data/r/${r}.json`)])));
  const places = b.places.map((x, k) => { if (own[k] !== null) return ownPlace(own[k]); const [r, ...s] = String(x).split(':'); const p = data[r]?.find((q) => q.s === s.join(':')); if (!p) return null; const { w, i, ...rest } = p; return rest; });
  if (places.some((p) => !p)) return fail(409, '후보 데이터가 새로 바뀌었어요. 다시 차려 주세요');
  const S = await asset(env, '/data/spots.json'), spot = S.spots.find((s) => s.n === b.spot?.n && s.sub === b.spot?.sub) ?? { n: '내 주변', p: Array.isArray(b.spot?.p) ? b.spot.p.slice(0, 2).map(Number) : null };
  const id = rid(10), host = rid(20);
  await room(env, id).create({ id, host, at: Date.now(), week: S.week, spot: { n: spot.n, p: spot.p ?? null, z: spot.z, r: spot.r?.[0] }, when: { d: b.date, t: b.time }, people, places });
  return json({ id, host });
}

async function api(req, env, url) {
  const [, , , id, act] = url.pathname.split('/');
  if (!id) return req.method === 'POST' ? create(req, env) : fail(405, '');
  if (!/^[a-z0-9]{10}$/.test(id)) return fail(404, '없는 모임이에요'); const m = room(env, id);
  if (req.method === 'GET') { const r = await m.read(url.searchParams.get('voter')); return r ? json(r) : fail(404, '없는 모임이거나, 모임이 끝나고 30일이 지나 지워졌어요'); }
  const b = await req.json().catch(() => ({})); let r;
  if (act === 'votes') { if (!/^[a-z0-9-]{16,40}$/.test(b.voter ?? '') || !Array.isArray(b.out)) return fail(400, '다시 보내 주세요'); r = await m.vote(b.voter, b.out); }
  else if (act === 'close') r = await m.close(String(b.host)); else if (act === 'swap') r = await m.swap(String(b.host), Number(b.pick)); else return fail(404, '');
  if (r === null) return fail(404, '없는 모임이에요'); if (r === 'ok') return json(await m.read(b.voter));
  return fail(409, { closed: '이미 장소가 정해졌어요', full: '40명까지 고를 수 있어요', all: '한 곳은 남겨 주세요', none: '아직 고른 사람이 없어요', host: '모임을 만든 사람만 할 수 있어요', bad: '남은 곳 가운데 골라 주세요' }[r]);
}

const DESC = '모일 역과 날짜를 고르고 링크를 보내면, 다들 빼고 싶은 집만 익명으로 내려요. 끝까지 남은 집으로 정하고 공지까지 복사해요.';
const READY = '<p class="ready">상을 차리고 있어요</p>';
async function page(req, env, url) { // 첫 화면, 역 페이지, 가게 페이지는 자바스크립트 없이도 읽히게 글을 모두 넣어 보낸다
  const [res, S] = await Promise.all([env.ASSETS.fetch(new URL('/', url)), asset(env, '/data/spots.json')]), [, kind, raw] = url.pathname.split('/');
  let title = `${NAME}: 빼고 싶은 집만 내려서 정하는 모임 장소`, desc = DESC, status = 200, index = true, more = '', ld = '', spot = S.spots.find((s) => s.n === '강남역'), lead = LEAD, body;
  const lists = async (l) => (await Promise.all(l.map((r) => asset(env, `/data/r/${r}.json`)))).filter(Boolean);
  if (kind === 's') {
    let n = ''; try { n = decodeURIComponent(raw ?? ''); } catch { /* 잘못된 주소 */ } const s = S.spots.find((x) => x.n === n);
    if (s) {
      spot = s; const near = nearOf(s, await lists(s.r));
      title = spotTitle(s.n); desc = `AI가 말한 ${s.n} ${s.p ? '주변 ' : ''}음식점 ${near.length}곳, 방이나 단체석까지 나온 곳 ${near.filter(hasRoom).length}곳. 8곳을 차려 단톡에 보내면 다들 빼고 싶은 집만 익명으로 내려요.`;
      more = spotMore(S, s, near, S.spots.filter((x) => x.k === '구' && s.r.includes(x.r[0]))); index = near.length > 0;
    } else { status = 404; more = noSpot(); lead = '그 이름을 못 찾아서 강남역으로 차렸어요.'; }
  } else if (kind === 'p') {
    let slug = ''; try { slug = decodeURIComponent(raw ?? ''); } catch { /* 잘못된 주소 */ }
    const r = regionOf(S.spots, slug), p = r && (await lists([r]))[0]?.find((x) => x.s === slug);
    if (p) {
      spot = spotOf(S.spots, p, r); lead = shopLead(p); title = shopTitle(p); index = !!(p.p || p.m.length);
      const all = (await lists([...new Set([r, ...spot.r])])).flat().filter((x) => x.s !== p.s && (x.t === '카페') === (p.t === '카페')), others = p.p ? all.filter((x) => x.p).sort((a, b) => km(a.p, p.p) - km(b.p, p.p)) : all.filter((x) => x.t === p.t);
      desc = `AI가 말한 ${spot.n} ${spot.p ? '근처 ' : ''}${p.k}${p.m.length ? `, ${p.m.slice(0, 2).join(', ')}` : ''}${hasRoom(p) ? '. 방이나 단체석이 있다고 나온 집이에요' : ''}. 이 집을 다른 후보와 같이 상에 올려 단톡에 보내면, 빼고 싶은 사람만 익명으로 내려요.`;
      more = shopMore(S, p, r, [...new Map(others.map((x) => [x.i ?? x.n, x])).values()]);
      ld = JSON.stringify({ '@context': 'https://schema.org', '@type': p.t === '카페' ? 'CafeOrCoffeeShop' : 'Restaurant', name: p.n, url: url.origin + shopUrl(p), ...(p.a ? { address: p.a } : {}), ...(p.t === '기타' ? {} : { servesCuisine: p.t }), sameAs: entity(p) }).replace(/</g, '\\u003c');
    } else { status = 404; more = noShop(); lead = '이번 주 답변에는 없는 집이라 강남역으로 차렸어요.'; }
  } else if (kind === 'm') {
    index = false; const m = /^[a-z0-9]{10}$/.test(raw ?? '') ? await room(env, raw).read() : null;
    if (m) { title = m.result && m.result.pick === null ? `${m.result.keep.length}곳이 똑같이 남아서 총무가 고르는 중이에요` : m.result ? `${m.places[m.result.pick].n}, ${sayWhen(m.when)}` : `${sayWhen(m.when)} ${m.spot.n}, 빼고 싶은 집만 내려 주세요`; desc = m.result && m.result.pick === null ? `${sayWhen(m.when)} ${m.spot.n}, ${m.people}명 모임이에요.` : m.result ? `${m.spot.n} ${m.people}명 모임 장소가 정해졌어요.` : `후보 ${m.places.length}곳 가운데 빼고 싶은 집만 내리면 끝나요. 누가 내렸는지는 안 보여요.`; } else status = 404;
    body = m ? `<div class="ui guest"><div class="top"><h2>${esc(title)}</h2></div>${READY}</div>` : noMeeting();
  } else { more = homeMore(S, nearOf(spot, await lists(spot.r))); ld = jsonLd(url.origin); }
  const P = firstPlan(spot); body ??= `<div class="ui home"><div class="top">${homeTop(P, lead)}</div>${READY}<div class="bot">${homeBot(P, S.week)}</div></div>`;
  const canon = url.origin + ((kind === 's' || kind === 'p') && status === 200 || kind === 'm' ? url.pathname : '/');
  const set = (sel, v) => [sel, { element(e) { e.setAttribute('content', v); } }], html = (v) => ({ element(e) { e.setInnerContent(v, { html: true }); } });
  let rw = new HTMLRewriter().on('title', { element(e) { e.setInnerContent(title); } }).on('link[rel=canonical]', { element(e) { e.setAttribute('href', canon); } }).on('#app', html(body)).on('#more', more ? html(more) : { element(e) { e.remove(); } });
  if (kind === 'm') rw = rw.on('body', { element(e) { e.removeAttribute('class'); } });
  for (const [s, h] of [set('meta[name=description]', desc), set('meta[property="og:title"]', title), set('meta[property="og:description"]', desc), set('meta[property="og:url"]', canon), set('meta[property="og:image"]', `${url.origin}/og.png?v=3`)]) rw = rw.on(s, h);
  const head = (ld ? `<script type="application/ld+json">${ld}</script>` : '') + (index && status === 200 ? '' : '<meta name="robots" content="noindex">'); if (head) rw = rw.on('head', { element(e) { e.append(head, { html: true }); } });
  const out = rw.transform(new Response(res.body, { status, headers: res.headers })); out.headers.set('cache-control', 'no-cache'); return out;
}
async function about(env, url) { // 전국 숫자는 데이터가 바뀔 때마다 같이 바뀐다
  const [res, S] = await Promise.all([env.ASSETS.fetch(new URL('/about', url)), asset(env, '/data/spots.json')]), z = S.z, n = (x) => x.toLocaleString('ko-KR'), pc = (a, b) => `${(a / b * 100).toFixed(1)}%`;
  const v = { all: n(z[0]), room: n(z[1]), roomp: pc(z[1], z[0]), known: n(z[2]), any: n(z[3]), anyp: pc(z[3], z[2]), week: S.week };
  return new HTMLRewriter().on('[data-f]', { element(e) { e.setInnerContent(v[e.getAttribute('data-f')] ?? ''); } }).transform(new Response(res.body, res));
}
async function spots(env, url) { // /s: 역과 지역 목록. 설명 페이지(about)와 같은 틀을 쓴다
  const [res, S] = await Promise.all([env.ASSETS.fetch(new URL('/about', url)), asset(env, '/data/spots.json')]), title = `역과 지역 모두 보기 | ${NAME}`, desc = `모임 장소를 정할 수 있는 역 ${S.spots.filter((s) => s.k === '역').length}곳과 지역 ${S.spots.filter((s) => s.k === '구').length}곳이에요.`;
  const att = (k, v) => ({ element(e) { e.setAttribute(k, v); } });
  return new HTMLRewriter().on('title', { element(e) { e.setInnerContent(title); } }).on('meta[name=description]', att('content', desc)).on('meta[property="og:description"]', att('content', desc)).on('meta[property="og:title"]', att('content', title)).on('meta[property="og:url"]', att('content', `${url.origin}/s`)).on('link[rel=canonical]', att('href', `${url.origin}/s`))
    .on('main', { element(e) { e.setInnerContent(`<a href="/">${NAME}</a>${allSpots(S)}<a class="b" href="/">모임 장소 정하기</a>`, { html: true }); } }).transform(new Response(res.body, res));
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try { if (url.pathname.startsWith('/api/meetings')) return await api(req, env, url); if (url.pathname.startsWith('/api/')) return fail(404, ''); if (url.pathname === '/about') return await about(env, url); if (/^\/s\/?$/.test(url.pathname)) return await spots(env, url); return await page(req, env, url); }
    catch (e) { console.error(e); return url.pathname.startsWith('/api/') ? fail(500, '잠시 뒤에 다시 해 주세요') : new Response('잠시 뒤에 다시 열어 주세요', { status: 500 }); }
  },
};
