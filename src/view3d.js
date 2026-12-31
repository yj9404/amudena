// 상을 three.js로 그린다. 자리와 움직임은 table.js가 정한다.
import * as T from 'three';
import { DISH, make, spill } from './dishes.js';
import { FLOOR } from './flat.js';
const cyl = (a, b, h, n = 96) => new T.CylinderGeometry(a, b, h, n), EL = 47 * Math.PI / 180;
export const lights = (s) => {
  s.add(new T.HemisphereLight('#ffffff', '#8fa2ff', 1.25));
  const sun = new T.DirectionalLight('#fff3dc', 2.1); sun.position.set(-4, 9, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0008; Object.assign(sun.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 1, far: 18 }); s.add(sun);
};
export const bowlOnly = (p) => p(new T.LatheGeometry([[0, 0], [.1, 0], [.18, .07], [.2, .11], [.185, .11], [.1, .03], [0, .03]].map(([x, y]) => new T.Vector2(x, y)), 32), '#ffffff', 0, 0, 0, { m: 'gloss' });
const cache = {}, dish = (c) => (cache[c] ??= make(DISH[c] ?? DISH.pot)).clone(), mess = (c) => (cache['x-' + c] ??= spill(c)).clone();

export class View3D {
  heavy = true; meshes = new Map(); dirt = new Map();
  constructor(lost) {
    let force = false; try { force = localStorage.getItem('view') === '3d'; } catch { /* 저장이 막힌 브라우저 */ }
    const r = this.ren = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !force }); if (force) this.heavy = false;
    const gl = r.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), chip = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''; // 그래픽 칩 없이 CPU로 흉내 내는 3D는 뚝뚝 끊긴다
    if (!force && /swiftshader|llvmpipe|software|basic render/i.test(chip)) { r.dispose(); throw new Error(chip); }
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    this.el = r.domElement; this.el.setAttribute('aria-hidden', 'true'); this.onlost = () => lost(); this.el.addEventListener('webglcontextlost', this.onlost);
    const s = this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(30, 1, .1, 60); lights(s);
    const fc = document.createElement('canvas'); fc.width = fc.height = 128; const fx = fc.getContext('2d'), fg = fx.createRadialGradient(64, 64, 35, 64, 64, 64); fg.addColorStop(0, '#000'); fg.addColorStop(1, 'rgba(0,0,0,0)'); fx.fillStyle = fg; fx.fillRect(0, 0, 128, 128);
    this.shade = new T.Mesh(new T.PlaneGeometry(8.6, 8.6), new T.MeshBasicMaterial({ map: new T.CanvasTexture(fc), transparent: true, depthWrite: false })); this.shade.rotation.x = -Math.PI / 2; this.shade.position.y = FLOOR - .02; s.add(this.shade);
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const tx = new T.CanvasTexture(cv); this.steam = Array.from({ length: 9 }, () => { const q = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, opacity: 0 })); q.visible = false; s.add(q); return q; });
  }
  dress(l) { // 상 색만 바꿔 다시 만든다
    if (this.base) this.scene.remove(this.base, this.susan, ...this.cups); const s = this.scene;
    s.add(this.base = make((p) => { p(cyl(3.5, 3.5, .16), l.top, 0, -.2, 0); p(cyl(3.46, 3.2, .7), l.skirt, 0, -.62, 0); }));
    s.add(this.susan = make((p) => { p(cyl(2.62, 2.62, .1), l.susan, 0, -.05, 0, { m: 'gloss' }); p(new T.TorusGeometry(2.62, .05, 12, 96), l.rim, 0, -.05, 0, { rot: [Math.PI / 2, 0, 0], m: 'gloss' }); p(cyl(.34, .4, .09, 40), l.knob, 0, .02, 0, { m: 'gloss' }); }));
    const cup = make((p) => { bowlOnly(p); [.3, .36].forEach((x) => p(new T.CylinderGeometry(.016, .016, .5, 8), l.stick, x, .02, 0, { rot: [Math.PI / 2, 0, 0] })); });
    this.cups = Array.from({ length: 20 }, () => { const g = cup.clone(); s.add(g); return g; });
  }
  size(w, h) { this.ren.setSize(w, h, false); this.camera.aspect = w / h; }
  dispose() { this.el.removeEventListener('webglcontextlost', this.onlost); this.ren.dispose(); this.ren.forceContextLoss(); }
  draw(t) {
    const e = t.eye, live = new Set(); this.susan.rotation.y = t.rot;
    this.shade.material.opacity = parseFloat(t.look.shade.split(',')[3]);
    for (const d of [...t.dishes, ...t.leaving, ...t.spills]) { live.add(d); let g = this.meshes.get(d); if (g && g.userData.land !== d.land) { this.scene.remove(g); g = null; } if (!g) { g = d.land ? mess(d.c) : dish(d.c); g.userData.land = d.land; this.scene.add(g); this.meshes.set(d, g); } g.position.set(...d.pos); g.rotation.set(...d.ang); g.scale.setScalar(Math.max(d.s, .001)); }
    for (const [d, g] of this.meshes) if (!live.has(d)) { this.scene.remove(g); this.meshes.delete(d); }
    for (const d of t.spills) if (d.land) { // 튄 국물과 건더기
      let g = this.dirt.get(d); if (!g) { const y0 = .012 + (this.dirt.size % 9) * .003; g = make((p) => { p(new T.CircleGeometry(.001, 3), '#000000', 0, y0, 0, { rot: [-Math.PI / 2, 0, 0] }); d.at.bits.forEach((c, i) => c.k ? p(i % 2 ? new T.BoxGeometry(c.r * 2.2, c.r * 1.4, c.r * 1.7) : new T.SphereGeometry(c.r, 10, 7), c.c, c.x, c.r * .6, c.z, { rot: [0, c.a, 0] }) : p(new T.CircleGeometry(c.r, 18), c.c, c.x, y0 + i * .0003, c.z, { rot: [-Math.PI / 2, 0, c.a], s: [c.s, 1, 1], m: 'gloss' })); }); this.scene.add(g); this.dirt.set(d, g); }
      g.position.set(...d.pos); g.scale.setScalar(Math.max(d.q, .001));
    }
    for (const [d, g] of this.dirt) if (!live.has(d)) { this.scene.remove(g); g.children.forEach((m) => m.geometry.dispose()); this.dirt.delete(d); }
    this.cups.forEach((g, i) => { const c = t.cups[i]; g.visible = c.z > .01; if (g.visible) { g.position.set(Math.sin(c.a) * 3.05, -.1, Math.cos(c.a) * 3.05); g.rotation.y = c.a; g.scale.setScalar(c.z); } });
    this.steam.forEach((q, i) => { const p = t.steam[i]; q.visible = p.o > .01; q.material.opacity = p.o; q.position.set(Math.sin(p.t * 9 + p.k) * .3, .7 + p.t * 1.7, Math.cos(p.k * 3) * .3); q.scale.setScalar(.5 + p.t); });
    this.camera.position.set(0, Math.sin(EL) * e.k, Math.cos(EL) * e.k); this.camera.lookAt(0, 0, 0); this.camera.setViewOffset(e.w, e.h, e.ox, e.oy, e.w, e.h); this.ren.render(this.scene, this.camera);
  }
}
