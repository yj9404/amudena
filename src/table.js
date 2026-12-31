// 회전 상의 움직임. 요리를 차리고 돌리고 내리는 계산만 하고, 그리기는 view에 맡긴다.
// 처음에는 가벼운 2D 그림(flat.js)으로 바로 보여 주고, 기기가 되면 3D(view3d.js)로 바꾼다. 3D가 없거나 늦거나 끊겨도 상은 그대로 보인다.
import { sauce } from './sauce.js';
import { Flat, project, onFloor, FLOOR } from './flat.js';
const TAU = Math.PI * 2, RING = 1.86, TAN = Math.tan(15 * Math.PI / 180);
const norm = (a) => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const buzz = (n) => { try { navigator.vibrate?.(n); } catch { /* 진동 없는 기기 */ } };

export class Table {
  constructor(root, on = {}) {
    this.root = root; this.on = on; this.dishes = []; this.leaving = []; this.spills = []; this.look = { shade: 'rgba(0,0,0,.26)', top: '#fff8ea', skirt: '#8a4b26', susan: '#2f8060', rim: '#25694e', knob: '#fff8ea', stick: '#e33b22' }; this.rot = 0; this.vel = 0; this.tgt = null; this.front = null; this.mode = 'show'; this.zoom = this.zoomT = 1; this.people = 6; this.pull = 0; this.held = null; this.drag = null; this.wake = 0; this.cam = {};
    this.cups = Array.from({ length: 20 }, () => ({ s: 0, v: 0 })); this.steam = Array.from({ length: 9 }, (_, i) => ({ t: i / 9, k: i, o: 0 }));
    this.view = new Flat(() => this.poke()); root.prepend(this.view.el); this.bind(this.view.el); this.fit(); this.ro = new ResizeObserver(() => { this.fit(); this.poke(); }); this.ro.observe(root);
    this.frame = this.frame.bind(this); this.last = performance.now(); this.raf = requestAnimationFrame(this.frame);
    document.addEventListener('visibilitychange', () => { this.last = performance.now(); this.poke(); });
  }
  use(view) { // 그리는 방식만 바꾼다. 요리 자리와 움직임은 이어진다
    const old = this.view; this.view = view; old.el.replaceWith(view.el); old.dispose?.(); this.drag = this.held = null; this.pull = 0; this.slow = 0; this.bind(view.el); view.dress?.(this.look); this.fit(); this.poke(); this.paint();
  }
  async upgrade() {
    try { const { View3D } = await import('./view3d.js'); this.use(new View3D(() => this.use(new Flat(() => this.poke())))); } catch (e) { console.info('2D로 보여 줍니다:', e.message); }
  }
  poke(ms = 1200) { this.wake = Math.max(this.wake, performance.now() + ms); }

  // list: [{id, c(모양)}]. 지금 상의 요리는 밀려나고 새 요리가 위에서 내려온다.
  serve(list, { drop = true } = {}) {
    const now = new Map(this.dishes.map((d) => [d.key, d])); // 같은 상이면 그대로 두고 번호만 바꾼다
    if (list.length === now.size && list.every((p) => now.has(p.s))) { list.forEach((p) => { const d = now.get(p.s); d.id = p.id; d.sT = 1; d.rT = undefined; }); this.front = null; this.poke(); return; }
    for (const d of this.dishes) { if (still) continue; const a = d.a + this.rot; d.v = [Math.sin(a) * 7, 2.6, Math.cos(a) * 7 - 2]; d.w = [2, 3]; d.t = 0; this.leaving.push(d); }
    const n = list.length; this.dishes = list.map((p, i) => {
      const a = i / n * TAU - this.rot;
      return { id: p.id, key: p.s, c: p.c, pos: [0, 0, 0], ang: [0, 0, 0], a, at: a, r: RING, s: 1, sv: 0, sT: 1, y: drop && !still ? 3 + i * .5 : 0, vy: 0, p: 0 };
    });
    this.front = null; this.tgt = null; if (this.mode === 'pick') { this.vel = 0; } this.poke(3000);
  }
  measure() { // 글과 단추 사이 빈 곳에 상을 맞춘다
    const u = this.cam, h = this.root.clientHeight, R = this.root.getBoundingClientRect(), a = this.root.querySelector('.top'), b = this.root.querySelector('.bot'); if (!u.d || !a || !b) return;
    const W = this.root.clientWidth; if (u.wide) { u.y = h * (this.messy ? .07 : .05); u.fitK = this.messy ? 1.12 : 1; this.floor = { l: Math.max(470, W * .05 + 430), r: W - 16, t: 96, b: h - 14 }; this.on.room?.(); return; }
    const t = a.getBoundingClientRect().bottom - R.top, end = b.getBoundingClientRect().top - R.top, full = end - t, z = end - (this.messy ? Math.min(76, full * .19) : 0), room = Math.max(z - t, 120); this.floor = { l: 4, r: W - 4, t: t + 2, b: end - 2 };
    u.y = h / 2 - (t + z) / 2 + room * .05; u.fitK = Math.max(1, 6.9 * h / (2 * TAN * room) / u.d); this.poke(); this.on.room?.();
  }
  fit() {
    const w = this.root.clientWidth, h = this.root.clientHeight; if (!w || !h) return; const asp = w / h, wide = w > 860;
    this.view.size(w, h); const half = wide ? 3.75 : 3.05, tan = TAN;
    this.cam.d = wide ? Math.max(half / tan * 1.02, half / (tan * asp) * 1.6) : half / (tan * asp); this.cam.wide = wide; this.measure();
  }
  aim() {
    const u = this.cam, end = this.mode === 'won', w = this.root.clientWidth, h = this.root.clientHeight, fk = end ? 1 : u.fitK ?? 1, mix = (k, v, r = .12) => (u[k] = (u[k] ?? v) + (v - (u[k] ?? v)) * r);
    this.eye = { w, h, k: u.d * this.zoom * mix('fk', fk), ox: mix('ox', u.wide ? (end ? w * .165 : -w * .17) : 0), oy: mix('oy', u.wide ? (end ? 0 : u.y ?? 0) : end ? h * .27 : u.y ?? 0) };
  }
  respace() {
    const L = [...this.dishes].sort((a, b) => norm(a.a + this.rot) - norm(b.a + this.rot)), n = L.length; if (!n) return;
    const c = L.reduce((m, d) => Math.abs(norm(d.a + this.rot)) < Math.abs(norm(m.a + this.rot)) ? d : m), k0 = L.indexOf(c), base = c.a; L.forEach((d, k) => { d.at = d.a + norm(base + (k - k0) * TAU / n - d.a); });
  }
  nearest(rot = this.rot) { return this.dishes.reduce((m, d) => !m || Math.abs(norm(d.at + rot)) < Math.abs(norm(m.at + rot)) ? d : m, null); }
  snap(d) { if (!d) return; this.tgt = this.rot + norm(-(d.at + this.rot)); this.poke(); }
  focus(id) { this.snap(this.dishes.find((d) => d.id === id)); }
  turn(dir) { const L = [...this.dishes].sort((a, b) => norm(a.at + this.rot) - norm(b.at + this.rot)), k = L.findIndex((d) => d.id === this.front); if (k >= 0) this.snap(L[(k + dir + L.length) % L.length]); buzz(5); }
  toss(id, power = 1) {
    const d = this.dishes.find((q) => q.id === id); if (!d) return false; this.dishes = this.dishes.filter((q) => q !== d); buzz([10, 30, 18]); if (this.held === d) { this.held = null; this.pull = 0; }
    if (!still) { const a = d.a + this.rot; d.v = [Math.sin(a) * 5.2 * power, 3.1, Math.cos(a) * 5.2 * power]; d.w = [3.5 + Math.random() * 3, (Math.random() - .5) * 7]; d.t = 0; this.leaving.push(d); }
    this.respace(); if (this.mode === 'pick') this.snap(this.nearest()); this.poke(2000); return true;
  }
  // 바닥에서 빈자리 하나를 고른다. 상·글·먼저 쏟은 음식을 피하되 자리·크기·방향은 매번 다르다
  spot(others) {
    this.messy = true; this.measure(); const u = this.cam, f = this.floor, n = others.length, R = Math.random, o = others.map((s) => this.place(s)), e = { w: this.root.clientWidth, h: this.root.clientHeight, k: u.d * u.fitK, ox: u.wide ? -this.root.clientWidth * .17 : 0, oy: u.y };
    const w = (u.wide ? 96 : Math.min(66, Math.max(48, e.w * .15))) * (.86 + R() * .3 + Math.min(n, 7) * .02), m = w * .48; let best = null, top = -1;
    for (let i = 0; i < 260; i++) {
      const x = f.l + m + R() * (f.r - f.l - m * 2), y = f.t + m * .8 + R() * (f.b - f.t - m * 1.85), g = onFloor(e, x, y, -.12), room = Math.hypot(g.x, g.z) - 3.5 - m / g.u * (g.z > 0 ? .7 : .95); if (room < 0) continue;
      const near = o.reduce((a, q) => Math.min(a, Math.hypot(x - q.x, y - q.y) / ((w + q.w) / 2)), 1.25), s = near + R() * .22; if (s > top) { top = s; best = { x, y }; }
    }
    best ??= { x: f.l + m + R() * (f.r - f.l - m * 2), y: f.b - m * 1.05 }; const yaw = (.25 + R() * .6) * (R() < .5 ? -1 : 1);
    return { fx: (best.x - f.l) / (f.r - f.l), fy: (best.y - f.t) / (f.b - f.t), w, yaw, tilt: (R() - .5) * .34, n, bits: null };
  }
  place(s) { const f = this.floor; return { x: f.l + s.fx * (f.r - f.l), y: f.t + s.fy * (f.b - f.t), w: s.w }; }
  splash(d, u) { // 먼저 버린 게 많을수록 더 멀리, 더 많이 튄다
    const R = Math.random, s = d.at, f = this.floor, c = this.place(s), [soup, ...bits] = sauce(d.c), out = [], far = s.w * (.55 + s.n * .2), add = (k, r, dist, stretch = 1) => { const a = R() * TAU, x = Math.cos(a) * dist, y = Math.sin(a) * dist, sy = c.y + y * .73; if (sy < f.t || sy > f.b - 7 || c.x + x < f.l - 8 || c.x + x > f.r + 8) return; out.push({ k, x: x / u, z: y / u, r: r / u, c: k ? bits[Math.floor(R() * 3)] : soup, a: k ? R() * 3 : -a, s: stretch }); };
    for (let i = 0; i < 4 + s.n * 2; i++) add(0, 1.6 + R() * (2.6 + s.n * .5), s.w * .5 + R() * far, 1 + R() * 1.1);
    for (let i = 0; i < 3 + s.n * 2; i++) add(1, 1.5 + R() * 1.9, s.w * .42 + R() * far);
    for (let i = 3; i < s.n; i += 2) add(0, 8 + R() * 7, s.w * .5 + R() * far * .7, 1.2 + R() * .5);
    return out;
  }
  drop(id, at) {
    const d = this.dishes.find((q) => q.id === id); if (!d) return false; this.dishes = this.dishes.filter((q) => q !== d); if (this.held === d) { this.held = null; this.pull = 0; }
    this.spills.push({ id, key: d.key, c: d.c, at, from: [...d.pos], pos: [...d.pos], ang: [...d.ang], s: d.s, s0: d.s, sv: 0, q: 0, t: still ? 1 : 0, spin: 4 + Math.random() * 2, land: false }); buzz([10, 330, 26]); this.respace(); if (this.mode === 'pick') this.snap(this.nearest()); this.poke(2000); return true;
  }
  mess(list) { this.messy = list.length > 0; this.measure(); this.spills = list.map(({ p, at }) => ({ id: p.id, key: p.s, c: p.c, at, from: null, pos: [0, FLOOR, 5], ang: [0, 0, 0], s: 0, s0: 1, sv: 0, q: 1, t: 1, land: false })); this.poke(); }
  put(p) { // 내렸던 요리를 앞자리에 다시 올린다. 바닥에 있었으면 거기서 날아온다
    if (this.dishes.some((q) => q.id === p.id)) return; const was = this.spills.find((q) => q.id === p.id); this.spills = this.spills.filter((q) => q !== was); if (!this.spills.length) { this.messy = false; this.measure(); }
    const d = { id: p.id, key: p.s, c: p.c, pos: [0, 0, 0], ang: [0, 0, 0], a: -this.rot + .02, at: -this.rot + .02, r: RING, s: 1, sv: 0, sT: 1, y: still ? 0 : 2.6, vy: 0, p: 0 }; if (was && !still) { d.y = 0; d.fly = { from: [...was.pos], t: 0 }; } this.dishes.push(d); buzz(10); this.respace(); if (this.mode === 'pick') this.snap(d); this.poke(2000);
  }
  count(r) { const t = performance.now(); if (t - (this.spunAt ?? 0) > 1500) this.spun = 0; this.spunAt = t; this.spun += Math.abs(r); // 1.5초 쉬면 처음부터 센다
    this.on.spun?.(this.spun); }
  setMode(m) { this.mode = m; if (m === 'pick') { this.vel = 0; this.snap(this.nearest()); } if (m !== 'pick') { this.spills = []; this.messy = false; } if (m !== 'won') this.zoomT = 1; this.measure(); this.poke(); }
  hop() { if (!still) for (const d of this.dishes) { d.y = .01; d.vy = 3 + Math.random() * 3; } this.poke(2000); }
  spin(v) { this.tgt = null; this.vel = still ? 0 : v; this.poke(4000); }
  crown(id) { // 정해진 요리를 가운데로
    this.setMode('won'); this.zoomT = this.cam.wide ? .8 : .66; this.vel = still ? 0 : .5; this.tgt = null;
    for (const d of this.dishes) { const me = d.id === id; d.sT = me ? 2.15 : .001; d.rT = me ? 0 : RING; if (me && !still) { d.vy = 5; d.y = .01; } } this.poke(4000);
  }
  bind(c) {
    c.onpointerdown = (e) => { if (this.drag || this.mode === 'won') return; this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, rot: this.rot, ax: null, h: [] }; c.setPointerCapture(e.pointerId); if (this.mode === 'pick') { this.tgt = null; this.vel = 0; } this.poke(); };
    c.onpointermove = (e) => {
      const D = this.drag; if (!D || e.pointerId !== D.id) return; const dx = e.clientX - D.x, dy = e.clientY - D.y, W = Math.min(this.root.clientWidth, 620); D.h.push([e.timeStamp, dx, dy]); if (D.h.length > 5) D.h.shift(); this.poke();
      if (!D.ax && Math.hypot(dx, dy) > 7) { D.ax = this.mode === 'pick' && dy > Math.abs(dx) ? 'y' : 'x'; if (D.ax === 'y') { this.held = this.dishes.find((d) => d.id === this.front); this.snap(this.held); } }
      if (D.ax === 'x') { this.tgt = null; const was = this.rot; this.rot = D.rot + dx / W * 3.1; this.count(this.rot - was); } else if (D.ax === 'y') { const t = Math.max(0, dy) / 130; this.pull = t / (1 + t * .35); }
    };
    c.onpointerup = c.onpointercancel = (e) => {
      const D = this.drag; if (!D) return; const a = D.h[0], b = D.h.at(-1), W = Math.min(this.root.clientWidth, 620), dt = a && b ? Math.max(b[0] - a[0], 8) / 1000 : 1; this.drag = null; this.poke(2000);
      if (D.ax === 'y') { const vy = (b[2] - a[2]) / dt, d = this.held; this.held = null; const go = e.type !== 'pointercancel' && d && (this.pull > .5 || vy > 520); this.pull = 0; if (go) this.on.toss?.(d.id, Math.min(1.5, .8 + vy / 1800)); return; }
      if (D.ax === 'x') { const v = this.vel = (b[1] - a[1]) / dt / W * 3.1; if (this.mode === 'pick') { const land = this.rot + v * .28; this.snap(this.nearest(land)); this.tgt += Math.round((land - this.tgt) / TAU) * TAU; this.vel = v; } }
      else if (this.mode === 'pick' && e.type === 'pointerup') { const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let hit = null, near = 1; for (const d of this.dishes) { const p = project(this.eye, d.pos[0], .15, d.pos[2]), q = Math.hypot(x - p.x, (y - p.y) * 1.2) / (p.u * .72 * d.s); if (q < near) { near = q; hit = d; } } this.snap(hit); }
    };
  }
  frame(now) {
    this.raf = requestAnimationFrame(this.frame); const real = now - this.last; if (real > 200) this.last = now - 16;
    const moving = this.tgt !== null || Math.abs(this.vel) > .003 || this.leaving.length || this.drag || this.spills.some((d) => d.t < 1) || (this.mode === 'show' && !still) || (this.mode === 'won' && !still);
    if (moving) this.poke(700); if (now > this.wake || document.hidden) { this.last = now; return; } // 멈춰 있으면 그리지 않는다(배터리)
    const dt = Math.min((now - this.last) / 1000 || .016, .034); this.last = now; const e = (r) => 1 - Math.exp(-r * dt);
    if (this.tgt !== null) { this.vel += ((this.tgt - this.rot) * 120 - this.vel * 17) * dt; this.rot += this.vel * dt; if (Math.abs(this.tgt - this.rot) < .0008 && Math.abs(this.vel) < .004) { this.rot = this.tgt; this.vel = 0; this.tgt = null; } }
    else if (!this.drag) { if (this.mode === 'show' && !still) { this.vel += (.16 - this.vel) * e(1.5); this.rot += this.vel * dt; } else { this.rot += this.vel * dt; this.vel *= Math.exp(-1.9 * dt); } }
    if (!this.drag && Math.abs(this.vel) > .8) this.count(this.vel * dt); // 손으로 세게 돌린 뒤 저절로 도는 만큼
    let best = null, bd = 9;
    for (const d of this.leaving) { d.v[1] -= 15 * dt; d.pos = d.pos.map((x, i) => x + d.v[i] * dt); d.ang[0] += d.w[0] * dt; d.ang[2] += d.w[1] * dt; d.t += dt; }
    if (this.leaving.length) this.leaving = this.leaving.filter((d) => d.t < 1.5);
    for (const d of this.dishes) {
      d.a += (d.at - d.a) * e(9); if (d.rT !== undefined) d.r += (d.rT - d.r) * e(6);
      const near = Math.abs(norm(d.a + this.rot)); if (near < bd) { bd = near; best = d.id; }
      const foc = this.mode === 'pick' ? Math.max(0, 1 - near / .5) : 0; d.sv += ((d.sT * (1 + foc * .28) - d.s) * 210 - d.sv * 17) * dt; d.s += d.sv * dt;
      if (d.y > 0 || d.vy) { d.vy -= 26 * dt; d.y += d.vy * dt; if (d.y <= 0) { d.y = 0; d.vy = Math.abs(d.vy) > 1.4 ? -d.vy * .34 : 0; } }
      d.p = d === this.held ? this.pull : d.p * (1 - e(14)); const r = d.r + d.p * .95, a = d.a + this.rot;
      d.pos = [Math.sin(a) * r, d.y + Math.sin(Math.min(d.p, 1) * 1.57) * .1, Math.cos(a) * r]; d.ang = [d.p * .32, a, 0];
      if (d.fly) { const q = d.fly; q.t += dt / .42; if (q.t >= 1) { d.fly = null; d.sv = 2; } else { const m = 1 - (1 - q.t) ** 2; d.pos = d.pos.map((v, i) => q.from[i] + (v - q.from[i]) * m); d.pos[1] += Math.sin(q.t * Math.PI) * 1.3; d.ang[0] += (1 - m) * 1.2; } }
    }
    if (best !== this.front) { this.front = best; this.on.front?.(best, !!this.drag); if (this.drag) buzz(4); }
    const n = Math.min(this.people, this.cups.length); this.cups.forEach((c, k) => { const a = (k + .5) / n * TAU, t = k < n ? 1 : 0; c.v += ((t - c.s) * 190 - c.v * 15) * dt; c.s += c.v * dt; c.a = (c.a ?? a) + (a - (c.a ?? a)) * e(9); c.z = Math.max(c.s, 0) * (n > 12 ? .8 : 1); });
    this.zoom += (this.zoomT - this.zoom) * e(4.5);
    if (this.eye) for (const d of this.spills) { // 상에서 바닥까지는 포물선, 닿으면 쏟아진 모습으로 바뀌며 번진다
      const w = this.place(d.at), g = onFloor(this.eye, w.x, w.y), size = w.w / g.u / 2; if (d.t < 1) {
        d.t = Math.min(1, d.t + dt / .46); const m = d.t, y0 = d.from[1]; d.pos = [d.from[0] + (g.x - d.from[0]) * m, y0 + (FLOOR - y0) * m * m + Math.sin(m * Math.PI) * 1.1, d.from[2] + (g.z - d.from[2]) * m]; d.ang[0] += d.spin * dt; d.ang[2] += 2 * dt; d.s = d.s0 + (size * 1.3 - d.s0) * m; continue;
      }
      if (!d.land) { d.land = true; d.at.bits ??= this.splash(d, g.u); d.ang = [0, d.at.yaw, 0]; if (still) d.q = 1; d.s = still || !d.from ? size : size * .45; d.pos = [g.x, FLOOR, g.z]; }
      d.q += (1 - d.q) * e(11); d.sv += ((size - d.s) * 260 - d.sv * 17) * dt; d.s += d.sv * dt; d.pos = [d.pos[0] + (g.x - d.pos[0]) * e(12), FLOOR, d.pos[2] + (g.z - d.pos[2]) * e(12)];
    }
    const hot = this.mode === 'won' && !still; for (const p of this.steam) { p.t = (p.t + dt * .34) % 1; p.o += ((hot ? Math.sin(p.t * Math.PI) * .5 : 0) - p.o) * e(8); }
    this.aim(); this.paint(); this.pace(real);
  }
  paint() { if (this.eye) this.view.draw(this); }
  pace(ms) { // 3D가 느린 기기면(1초에 20장도 못 그리면) 2D로 바꾼다
    if (!this.view.heavy || ms > 400) return; this.slow = Math.max(0, (this.slow ?? 0) + (ms > 50 ? 1 : -2)); if (this.slow > 40) this.use(new Flat(() => this.poke()));
  }
}
