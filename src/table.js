// 3D 회전 상. 화면 상태는 모르고, 요리를 차리고 돌리고 내리는 일만 한다.
import * as T from 'three';
import { DISH, make } from './dishes.js';
const TAU = Math.PI * 2, RING = 1.86, FOV = 15 * Math.PI / 180;
const norm = (a) => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const buzz = (n) => { try { navigator.vibrate?.(n); } catch { /* 진동 없는 기기 */ } };

export class Table {
  constructor(root, on = {}) {
    this.root = root; this.on = on; this.dishes = []; this.leaving = []; this.rot = 0; this.vel = 0; this.tgt = null; this.front = null; this.mode = 'show'; this.zoom = this.zoomT = 1; this.people = 6; this.pull = 0; this.held = null; this.drag = null; this.wake = 0; this.cam = {}; this.cache = {};
    const r = this.ren = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    r.domElement.setAttribute('aria-hidden', 'true'); root.prepend(r.domElement);
    const s = this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(30, 1, .1, 60);
    s.add(new T.HemisphereLight('#ffffff', '#8fa2ff', 1.25));
    const sun = new T.DirectionalLight('#fff3dc', 2.1); sun.position.set(-4, 9, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0008; Object.assign(sun.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 1, far: 18 }); s.add(sun);
    const cyl = (a, b, h, n = 96) => new T.CylinderGeometry(a, b, h, n);
    s.add(make((p) => { p(cyl(3.5, 3.5, .16), '#ffffff', 0, -.2, 0); p(cyl(3.46, 3.2, .7), '#ff5630', 0, -.62, 0); }));
    this.susan = make((p) => { p(cyl(2.62, 2.62, .1), '#ffd21f', 0, -.05, 0, { m: 'gloss' }); p(new T.TorusGeometry(2.62, .05, 12, 96), '#f0b400', 0, -.05, 0, { rot: [Math.PI / 2, 0, 0], m: 'gloss' }); p(cyl(.34, .4, .09, 40), '#ffffff', 0, .02, 0, { m: 'gloss' }); }); s.add(this.susan);
    const cup = make((p) => { p(new T.LatheGeometry([[0, 0], [.1, 0], [.18, .07], [.2, .11], [.185, .11], [.1, .03], [0, .03]].map(([x, y]) => new T.Vector2(x, y)), 32), '#ffffff', 0, 0, 0, { m: 'gloss' }); [.3, .36].forEach((x) => p(new T.CylinderGeometry(.016, .016, .5, 8), '#e33b22', x, .02, 0, { rot: [Math.PI / 2, 0, 0] })); });
    this.cups = Array.from({ length: 20 }, () => { const g = cup.clone(); s.add(g); return { g, s: 0, v: 0 }; });
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const tx = new T.CanvasTexture(cv); this.steam = Array.from({ length: 9 }, (_, i) => { const q = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, opacity: 0 })); q.visible = false; s.add(q); return { s: q, t: i / 9, k: i }; });
    this.bind(r.domElement); this.fit(); this.ro = new ResizeObserver(() => { this.fit(); this.poke(); }); this.ro.observe(root);
    this.frame = this.frame.bind(this); this.last = performance.now(); this.raf = requestAnimationFrame(this.frame);
    document.addEventListener('visibilitychange', () => { this.last = performance.now(); this.poke(); });
  }
  poke(ms = 1200) { this.wake = Math.max(this.wake, performance.now() + ms); }

  // list: [{id, c(모양)}]. 지금 상의 요리는 밀려나고 새 요리가 위에서 내려온다.
  serve(list, { drop = true } = {}) {
    const now = new Map(this.dishes.map((d) => [d.key, d])); // 같은 상이면 그대로 두고 번호만 바꾼다
    if (list.length === now.size && list.every((p) => now.has(p.s))) { list.forEach((p) => { const d = now.get(p.s); d.id = p.id; d.sT = 1; d.rT = undefined; }); this.front = null; this.poke(); return; }
    for (const d of this.dishes) { d.out = true; this.leaving.push(d); if (!still) { this.scene.attach(d.g); const p = d.g.position, a = Math.atan2(p.x, p.z); d.v = new T.Vector3(Math.sin(a) * 7, 2.6, Math.cos(a) * 7 - 2); d.w = [2, 3]; d.t = 0; } else this.scene.remove(d.g), this.susan.remove(d.g); }
    if (still) this.leaving = [];
    const n = list.length; this.dishes = list.map((p, i) => {
      const src = this.cache[p.c] ??= make(DISH[p.c] ?? DISH.pot), g = src.clone(), a = i / n * TAU - this.rot; this.susan.add(g);
      return { id: p.id, key: p.s, g, a, at: a, r: RING, s: 1, sv: 0, sT: 1, y: drop && !still ? 3 + i * .5 : 0, vy: 0, p: 0 };
    });
    this.front = null; this.tgt = null; if (this.mode === 'pick') { this.vel = 0; } this.poke(3000);
  }
  measure() { // 글과 단추 사이 빈 곳에 상을 맞춘다
    const u = this.cam, h = this.root.clientHeight, R = this.root.getBoundingClientRect(), a = this.root.querySelector('.top'), b = this.root.querySelector('.bot'); if (!u.d || !a || !b) return;
    if (u.wide) { u.y = h * .05; u.fitK = 1; return; }
    const t = a.getBoundingClientRect().bottom - R.top, z = b.getBoundingClientRect().top - R.top, room = Math.max(z - t, 120);
    u.y = h / 2 - (t + z) / 2 + room * .05; u.fitK = Math.max(1, 7.8 * h / (2 * Math.tan(FOV) * room) / u.d); this.poke();
  }
  fit() {
    const w = this.root.clientWidth, h = this.root.clientHeight; if (!w || !h) return; const asp = w / h, wide = w > 860;
    this.ren.setSize(w, h, false); this.camera.aspect = asp; const half = wide ? 3.75 : 3.05, tan = Math.tan(FOV);
    this.cam.d = wide ? Math.max(half / tan * 1.02, half / (tan * asp) * 1.6) : half / (tan * asp); this.cam.wide = wide; this.measure(); this.camera.updateProjectionMatrix();
  }
  aim() {
    const u = this.cam, end = this.mode === 'won', w = this.root.clientWidth, h = this.root.clientHeight, fk = end ? 1 : u.fitK ?? 1, mix = (k, v, r = .12) => (u[k] = (u[k] ?? v) + (v - (u[k] ?? v)) * r);
    const k = u.d * this.zoom * mix('fk', fk), el = 47 * Math.PI / 180; this.camera.position.set(0, Math.sin(el) * k, Math.cos(el) * k); this.camera.lookAt(0, 0, 0);
    this.camera.setViewOffset(w, h, mix('ox', u.wide ? (end ? w * .165 : -w * .17) : 0), mix('oy', u.wide ? (end ? 0 : u.y ?? 0) : end ? h * .27 : u.y ?? 0), w, h);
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
    if (still) this.susan.remove(d.g); else { const w = new T.Vector3(); d.g.getWorldPosition(w); this.scene.attach(d.g); d.v = new T.Vector3(w.x, 0, w.z).normalize().multiplyScalar(5.2 * power).add(new T.Vector3(0, 3.1, 0)); d.w = [3.5 + Math.random() * 3, (Math.random() - .5) * 7]; d.t = 0; this.leaving.push(d); }
    this.respace(); if (this.mode === 'pick') this.snap(this.nearest()); this.poke(2000); return true;
  }
  put(p) { // 내렸던 요리를 앞자리에 다시 올린다
    const g = (this.cache[p.c] ??= make(DISH[p.c] ?? DISH.pot)).clone(); this.susan.add(g);
    const d = { id: p.id, key: p.s, g, a: -this.rot + .02, at: -this.rot + .02, r: RING, s: 1, sv: 0, sT: 1, y: still ? 0 : 2.6, vy: 0, p: 0 }; this.dishes.push(d); buzz(10); this.respace(); if (this.mode === 'pick') this.snap(d); this.poke(2000);
  }
  setMode(m) { this.mode = m; if (m === 'pick') { this.vel = 0; this.snap(this.nearest()); } if (m !== 'won') this.zoomT = 1; this.measure(); this.poke(); }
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
      if (D.ax === 'x') { this.tgt = null; this.rot = D.rot + dx / W * 3.1; } else if (D.ax === 'y') { const t = Math.max(0, dy) / 130; this.pull = t / (1 + t * .35); }
    };
    c.onpointerup = c.onpointercancel = (e) => {
      const D = this.drag; if (!D) return; const a = D.h[0], b = D.h.at(-1), W = Math.min(this.root.clientWidth, 620), dt = a && b ? Math.max(b[0] - a[0], 8) / 1000 : 1; this.drag = null; this.poke(2000);
      if (D.ax === 'y') { const vy = (b[2] - a[2]) / dt, d = this.held; this.held = null; const go = e.type !== 'pointercancel' && d && (this.pull > .5 || vy > 520); this.pull = 0; if (go) this.on.toss?.(d.id, Math.min(1.5, .8 + vy / 1800)); return; }
      if (D.ax === 'x') { const v = this.vel = (b[1] - a[1]) / dt / W * 3.1; if (this.mode === 'pick') { const land = this.rot + v * .28; this.snap(this.nearest(land)); this.tgt += Math.round((land - this.tgt) / TAU) * TAU; this.vel = v; } }
      else if (this.mode === 'pick' && e.type === 'pointerup') { const r = c.getBoundingClientRect(), ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), this.camera); const hit = ray.intersectObjects(this.dishes.map((d) => d.g), true)[0]; if (hit) this.snap(this.dishes.find((d) => d.g === hit.object.parent)); }
    };
  }
  frame(now) {
    this.raf = requestAnimationFrame(this.frame); const real = now - this.last; if (real > 200) this.last = now - 16;
    const moving = this.tgt !== null || Math.abs(this.vel) > .003 || this.leaving.length || this.drag || (this.mode === 'show' && !still) || (this.mode === 'won' && !still);
    if (moving) this.poke(700); if (now > this.wake || document.hidden) { this.last = now; return; } // 멈춰 있으면 그리지 않는다(배터리)
    const dt = Math.min((now - this.last) / 1000 || .016, .034); this.last = now; const e = (r) => 1 - Math.exp(-r * dt);
    if (this.tgt !== null) { this.vel += ((this.tgt - this.rot) * 120 - this.vel * 17) * dt; this.rot += this.vel * dt; if (Math.abs(this.tgt - this.rot) < .0008 && Math.abs(this.vel) < .004) { this.rot = this.tgt; this.vel = 0; this.tgt = null; } }
    else if (!this.drag) { if (this.mode === 'show' && !still) { this.vel += (.16 - this.vel) * e(1.5); this.rot += this.vel * dt; } else { this.rot += this.vel * dt; this.vel *= Math.exp(-1.9 * dt); } }
    this.susan.rotation.y = this.rot; let best = null, bd = 9;
    for (const d of this.leaving) { d.v.y -= 15 * dt; d.g.position.addScaledVector(d.v, dt); d.g.rotation.x += d.w[0] * dt; d.g.rotation.z += d.w[1] * dt; d.t += dt; if (d.t > 1.5) { this.scene.remove(d.g); d.gone = true; } }
    if (this.leaving.length) this.leaving = this.leaving.filter((d) => !d.gone);
    for (const d of this.dishes) {
      d.a += (d.at - d.a) * e(9); if (d.rT !== undefined) d.r += (d.rT - d.r) * e(6);
      const near = Math.abs(norm(d.a + this.rot)); if (near < bd) { bd = near; best = d.id; }
      const foc = this.mode === 'pick' ? Math.max(0, 1 - near / .5) : 0; d.sv += ((d.sT * (1 + foc * .28) - d.s) * 210 - d.sv * 17) * dt; d.s += d.sv * dt;
      if (d.y > 0 || d.vy) { d.vy -= 26 * dt; d.y += d.vy * dt; if (d.y <= 0) { d.y = 0; d.vy = Math.abs(d.vy) > 1.4 ? -d.vy * .34 : 0; } }
      d.p = d === this.held ? this.pull : d.p * (1 - e(14)); const r = d.r + d.p * .95;
      d.g.position.set(Math.sin(d.a) * r, d.y + Math.sin(Math.min(d.p, 1) * 1.57) * .1, Math.cos(d.a) * r); d.g.rotation.set(d.p * .32, d.a, 0); d.g.scale.setScalar(Math.max(d.s, .001));
    }
    if (best !== this.front) { this.front = best; this.on.front?.(best, !!this.drag); if (this.drag) buzz(4); }
    const n = Math.min(this.people, this.cups.length); this.cups.forEach((c, k) => { const a = (k + .5) / n * TAU, t = k < n ? 1 : 0; c.v += ((t - c.s) * 190 - c.v * 15) * dt; c.s += c.v * dt; c.a = (c.a ?? a) + (a - (c.a ?? a)) * e(9); c.g.position.set(Math.sin(c.a) * 3.05, -.1, Math.cos(c.a) * 3.05); c.g.rotation.y = c.a; c.g.scale.setScalar(Math.max(c.s, .001) * (n > 12 ? .8 : 1)); c.g.visible = c.s > .01; });
    this.zoom += (this.zoomT - this.zoom) * e(4.5);
    for (const p of this.steam) { const on = this.mode === 'won' && !still; p.t = (p.t + dt * .34) % 1; const o = p.s.material; o.opacity += ((on ? Math.sin(p.t * Math.PI) * .5 : 0) - o.opacity) * e(8); p.s.visible = o.opacity > .01; p.s.position.set(Math.sin(p.t * 9 + p.k) * .3, .7 + p.t * 1.7, Math.cos(p.k * 3) * .3); p.s.scale.setScalar(.5 + p.t); }
    this.aim(); this.ren.render(this.scene, this.camera);
  }
}
