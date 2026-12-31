// 3D 없이 그리는 상. 3D와 같은 카메라 식으로 자리를 잡고, 요리는 미리 구운 그림(public/d)을 놓는다.
const EL = 47 * Math.PI / 180, SIN = Math.sin(EL), COS = Math.cos(EL), TAN = Math.tan(15 * Math.PI / 180);
export const FLOOR = -1.15; // 바닥 높이
export const SPAN = 1.7; // 요리 그림 한 장이 담는 폭(상 반지름 3.5 기준)
export function project(e, x, y, z) { const d = e.k - (y * SIN + z * COS), u = e.h / 2 / TAN / d; return { x: e.w / 2 - e.ox + x * u, y: e.h / 2 - e.oy - (y * COS - z * SIN) * u, u, d }; }
export function onFloor(e, sx, sy, y = FLOOR) { // 화면의 한 점에 보이는 바닥(또는 높이 y) 자리
  const f = e.h / 2 / TAN, X = (sx - e.w / 2 + e.ox) / f, Y = (e.h / 2 - e.oy - sy) / f, t = (e.k * SIN - y) / (SIN - Y * COS); return { x: X * t, z: e.k * COS - t * (Y * SIN + COS), u: f / t };
}

const dim = (h, k) => `rgb(${[1, 3, 5].map((i) => Math.round(Math.min(255, parseInt(h.slice(i, i + 2), 16) * k))).join()})`;
const pics = {};
function pic(c, ready) { const p = pics[c] ??= Object.assign(new Image(), { decoding: 'async', src: `/d/${c}.webp`, wait: new Set() }); if (!p.naturalWidth) { p.wait.add(ready); p.onload = () => p.wait.forEach((f) => f()); p.onerror = () => { p.onerror = null; p.src = c.startsWith('x-') ? '/d/x-pot.webp' : '/d/pot.webp'; }; return null; } return p; }

const XS = 2.7 / SPAN; // 쏟아진 그림은 더 넓게 담았다
export class Flat {
  constructor(ready) { this.ready = ready; this.el = document.createElement('canvas'); this.el.setAttribute('aria-hidden', 'true'); this.g = this.el.getContext('2d', { willReadFrequently: true }); }
  size(w, h) { this.q = Math.min(devicePixelRatio || 1, 2); this.el.width = w * this.q; this.el.height = h * this.q; }
  draw(t) {
    const { g, q } = this, e = t.eye, L = t.look; if (!g) return; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, e.w, e.h); g.imageSmoothingQuality = 'high';
    const ring = (r, y) => { for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, p = project(e, Math.sin(a) * r, y, Math.cos(a) * r); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); } };
    const disc = (r, y, c) => { g.beginPath(); ring(r, y); g.fillStyle = c; g.fill(); };
    const wall = (r1, y1, r2, y2, stops) => { const l = project(e, -r1, y1, 0).x, m = project(e, r1, y1, 0).x, c = g.createLinearGradient(l, 0, m, 0); stops.forEach((s, i) => c.addColorStop(i / (stops.length - 1), s)); g.fillStyle = c; const n = 10; for (let i = n; i >= 0; i--) { g.beginPath(); ring(r1 + (r2 - r1) * i / n, y1 + (y2 - y1) * i / n); g.fill(); } };
    { const c = project(e, 0, FLOOR, 0), r = 4.3 * c.u, s = g.createRadialGradient(0, 0, r * .55, 0, 0, r); s.addColorStop(0, t.look.shade); s.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(c.x, c.y); g.scale(1, SIN); g.fillStyle = s; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); }
    const mess = (d) => { const s = d.at, w = SPAN * XS * d.s * project(e, ...d.pos).u, p = project(e, ...d.pos), im = pic('x-' + d.c, this.ready); if (!im) return; const n = im.naturalHeight; g.save(); g.translate(p.x, p.y); g.rotate(s.tilt); g.scale(s.yaw < 0 ? -1 : 1, 1); g.drawImage(im, n, 0, n, n, -w / 2, -w / 2, w, w); g.drawImage(im, 0, 0, n, n, -w / 2, -w / 2, w, w); g.restore(); };
    const down = t.spills.filter((d) => d.land).sort((a, b) => a.pos[2] - b.pos[2]);
    for (const kind of [0, 1]) for (const d of down) for (const c of d.at.bits) if (c.k === kind) { // 튄 국물이 먼저, 건더기가 위
      const p = project(e, d.pos[0] + c.x * d.q, FLOOR, d.pos[2] + c.z * d.q), q = c.r * p.u * d.q; g.save(); g.translate(p.x, p.y); g.scale(1, SIN); g.rotate(c.a); if (kind) { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(q * .35, q * .35, q * 1.2, q, 0, 0, 7); g.fill(); } g.fillStyle = c.c; g.beginPath(); g.ellipse(0, kind ? -q * .5 : 0, q * c.s, q, 0, 0, 7); g.fill(); g.restore();
    }
    down.filter((d) => d.pos[2] < 0).forEach(mess);
    wall(3.46, -.27, 3.2, -.97, [.94, .76, .56, .49, .46].map((k) => dim(L.skirt, k))); wall(3.5, -.12, 3.5, -.28, ['#f7efe6', '#cfcbd4', '#b0b3cc', '#a3a8c6', '#9da3c4']); disc(3.5, -.12, dim(L.top, .985));
    disc(2.72, -.12, 'rgba(120,96,60,.28)'); disc(2.67, -.06, dim(L.rim, .88)); disc(2.665, -.03, dim(L.rim, 1)); disc(2.62, 0, dim(L.susan, .98));
    disc(.4, .005, 'rgba(120,90,0,.28)'); disc(.385, .03, dim(L.knob, .84)); disc(.34, .065, dim(L.knob, .98));
    const put = (c, x, y, z, s, turn = 0, lift = 0) => { const im = pic(c, this.ready), p = project(e, x, y, z); if (!im) return; const n = im.naturalHeight, w = SPAN * s * p.u; if (lift < 1) { const f = project(e, x, Math.min(y, 0), z), fw = SPAN * s * f.u; g.globalAlpha = 1 - lift; g.drawImage(im, n, 0, n, n, f.x - fw / 2, f.y - fw / 2, fw, fw); g.globalAlpha = 1; } g.save(); g.translate(p.x, p.y); if (turn) g.rotate(turn); g.drawImage(im, 0, 0, n, n, -w / 2, -w / 2, w, w); g.restore(); };
    for (const c of t.cups) { // 젓가락은 자리마다 방향이 달라서 선으로 긋는다
      if (!(c.z > .01)) continue; const s = Math.sin(c.a), k = Math.cos(c.a), at = (x, z) => project(e, s * 3.05 + (x * k + z * s) * c.z, -.08, k * 3.05 + (z * k - x * s) * c.z);
      for (const x of [.3, .36]) { const a = at(x, -.25), b = at(x, .25); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineWidth = .036 * a.u * c.z; g.lineCap = 'round'; g.strokeStyle = dim(L.stick, .94); g.stroke(); } put('cup', s * 3.05, -.1, k * 3.05, c.z);
    }
    for (const d of [...t.dishes, ...t.leaving].sort((a, b) => a.pos[2] - b.pos[2])) if (d.s > .02) put(d.c, ...d.pos, d.s, -(d.ang[2] || 0), d.t !== undefined ? 1 : Math.min(1, Math.max(0, d.pos[1]) / 2.5));
    down.filter((d) => d.pos[2] >= 0).forEach(mess);
    for (const d of t.spills) if (!d.land) put(d.c, ...d.pos, d.s, -d.ang[2], 1);
    for (const p of t.steam) if (p.o > .01) { const c = project(e, Math.sin(p.t * 9 + p.k) * .3, .7 + p.t * 1.7, Math.cos(p.k * 3) * .3), r = (.25 + p.t / 2) * c.u, b = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, r); b.addColorStop(0, `rgba(255,255,255,${.55 * p.o})`); b.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = b; g.fillRect(c.x - r, c.y - r, r * 2, r * 2); }
  }
}
