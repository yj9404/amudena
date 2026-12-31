// 화면(정적 파일), 모임 저장 API, 주소별 제목·미리보기. GenRank는 여기서 부르지 않는다(매주 Actions가 데이터를 굽는다).
import { DurableObject } from 'cloudflare:workers';
import { NAME, sayWhen, decide, validDate, validTime } from '../src/shared.js';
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
  const regs = [...new Set(b.places.map((x) => String(x).split(':')[0]))]; if (regs.length > 12 || regs.some((r) => !/^[a-z-]{2,30}$/.test(r))) return fail(400, '후보를 다시 차려 주세요');
  const data = Object.fromEntries(await Promise.all(regs.map(async (r) => [r, await asset(env, `/data/r/${r}.json`)])));
  const places = b.places.map((x) => { const [r, ...s] = String(x).split(':'); const p = data[r]?.find((q) => q.s === s.join(':')); if (!p) return null; const { w, i, q, ...rest } = p; return rest; });
  if (places.some((p) => !p)) return fail(409, '후보 데이터가 새로 바뀌었어요. 다시 차려 주세요');
  const S = await asset(env, '/data/spots.json'), spot = S.spots.find((s) => s.n === b.spot?.n && s.sub === b.spot?.sub) ?? { n: '내 주변', p: Array.isArray(b.spot?.p) ? b.spot.p.slice(0, 2).map(Number) : null };
  const id = rid(10), host = rid(20);
  await room(env, id).create({ id, host, at: Date.now(), week: S.week, spot: { n: spot.n, p: spot.p ?? null }, when: { d: b.date, t: b.time }, people, places });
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
async function page(req, env, url) {
  const res = await env.ASSETS.fetch(new URL('/', url)); let title = `${NAME}: 빼고 싶은 집만 내려서 정하는 모임 장소`, desc = DESC, status = 200, index = true, more = '';
  const [, kind, raw] = url.pathname.split('/');
  if (kind === 's') {
    const n = decodeURIComponent(raw ?? ''), S = await asset(env, '/data/spots.json'), s = S.spots.find((x) => x.n === n);
    if (s) { title = `${s.n} 모임 장소 정하기 | ${NAME}`; desc = `${s.n} 주변 음식점 ${s.c}곳 가운데 후보를 차려 보내면, 다들 빼고 싶은 집만 익명으로 내려요. 남은 집으로 정하고 공지를 복사해요.`; more = s.n; } else status = 404;
  } else if (kind === 'm') {
    index = false; const m = /^[a-z0-9]{10}$/.test(raw ?? '') ? await room(env, raw).read() : null;
    if (m) { title = m.result ? `${m.places[m.result.pick].n}, ${sayWhen(m.when)}` : `${sayWhen(m.when)} ${m.spot.n}, 빼고 싶은 집만 내려 주세요`; desc = m.result ? `${m.spot.n} ${m.people}명 모임 장소가 정해졌어요.` : `후보 ${m.places.length}곳 가운데 빼고 싶은 집만 내리면 끝나요. 누가 내렸는지는 안 보여요.`; } else status = 404;
  }
  const canon = url.origin + (kind === 's' && status === 200 ? url.pathname : kind === 'm' ? url.pathname : '/');
  const set = (sel, v) => [sel, { element(e) { e.setAttribute('content', v); } }];
  let rw = new HTMLRewriter().on('title', { element(e) { e.setInnerContent(title); } }).on('link[rel=canonical]', { element(e) { e.setAttribute('href', canon); } });
  for (const [s, h] of [set('meta[name=description]', desc), set('meta[property="og:title"]', title), set('meta[property="og:description"]', desc), set('meta[property="og:url"]', canon), set('meta[property="og:image"]', `${url.origin}/og.png?v=2`)]) rw = rw.on(s, h);
  if (more) rw = rw.on('#spot-name', { element(e) { e.setInnerContent(more); } });
  if (!index || status !== 200) rw = rw.on('head', { element(e) { e.append('<meta name="robots" content="noindex">', { html: true }); } });
  const out = rw.transform(new Response(res.body, { status, headers: res.headers })); out.headers.set('cache-control', 'no-cache'); return out;
}
async function sitemap(env, url) {
  const S = await asset(env, '/data/spots.json'), u = ['/', '/about', ...new Set(S.spots.filter((s) => s.k !== '동').map((s) => '/s/' + encodeURIComponent(s.n)))];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${u.map((p) => `<url><loc>${url.origin}${p}</loc><lastmod>${S.week}</lastmod></url>`).join('')}</urlset>`, { headers: { 'content-type': 'application/xml' } });
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try { if (url.pathname.startsWith('/api/meetings')) return await api(req, env, url); if (url.pathname.startsWith('/api/')) return fail(404, ''); if (url.pathname === '/sitemap.xml') return await sitemap(env, url); return await page(req, env, url); }
    catch (e) { console.error(e); return url.pathname.startsWith('/api/') ? fail(500, '잠시 뒤에 다시 해 주세요') : new Response('잠시 뒤에 다시 열어 주세요', { status: 500 }); }
  },
};
