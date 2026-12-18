var se = Object.defineProperty;
var ie = (a, t, o) => t in a ? se(a, t, { enumerable: !0, configurable: !0, writable: !0, value: o }) : a[t] = o;
var ut = (a, t, o) => ie(a, typeof t != "symbol" ? t + "" : t, o);
import { z as re, n as te, o as ae, N as ce, t as H, q as le, r as he } from "./geometry.worker-Dm57Y8MN.js";
const V = 72 / 25.4, I = (a) => String(Number(a.toFixed(3)) + 0), fe = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584], ue = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584], me = { "€": 128, "‚": 130, "„": 132, "…": 133, "†": 134, "‡": 135, "‰": 137, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151, "™": 153, "›": 155, "‹": 139 }, oe = (a) => {
  const t = a.charCodeAt(0);
  return me[a] ?? (t >= 32 && t < 127 || t >= 160 && t <= 255 ? t : 63);
};
function mt(a, t, o = !1) {
  const e = o ? ue : fe;
  let r = 0;
  for (const l of a) {
    const s = oe(l);
    r += s >= 32 && s < 127 ? e[s - 32] : s >= 192 ? o ? 650 : 600 : 556;
  }
  return r / 1e3 * t / V;
}
function de(a, t, o, e = !1) {
  const r = [];
  for (const l of a.split(`
`)) {
    let s = "";
    for (const f of l.split(/\s+/).filter(Boolean)) {
      const T = s ? `${s} ${f}` : f;
      if (mt(T, t, e) <= o || !s)
        for (s = T; mt(s, t, e) > o && s.length > 1; ) {
          let u = s.length - 1;
          for (; u > 1 && mt(s.slice(0, u), t, e) > o; )
            u--;
          r.push(s.slice(0, u)), s = s.slice(u);
        }
      else
        r.push(s), s = f;
    }
    r.push(s);
  }
  return r;
}
const Qt = (a) => "<" + [...a].map((t) => oe(t).toString(16).padStart(2, "0")).join("") + ">", Mt = (a) => {
  const t = parseInt(a.replace("#", ""), 16);
  return [(t >> 16 & 255) / 255, (t >> 8 & 255) / 255, (t & 255) / 255].map(I).join(" ");
};
class ge {
  constructor(t, o) {
    ut(this, "width");
    ut(this, "height");
    ut(this, "ops", []);
    ut(this, "images", /* @__PURE__ */ new Map());
    this.width = t, this.height = o;
  }
  y(t) {
    return (this.height - t) * V;
  }
  rect(t, o, e, r, l, s, f = 0, T = 0.3) {
    if (this.ops.push(`${Mt(l)} rg`), s && this.ops.push(`${Mt(s)} RG ${I(T * V)} w`), f > 0) {
      const u = Math.min(f, e / 2, r / 2), b = 0.5523 * u, i = (g) => I(g * V), w = (g) => I(this.y(g));
      this.ops.push(`${i(t + u)} ${w(o)} m ${i(t + e - u)} ${w(o)} l ${i(t + e - u + b)} ${w(o)} ${i(t + e)} ${w(o + u - b)} ${i(t + e)} ${w(o + u)} c ${i(t + e)} ${w(o + r - u)} l ${i(t + e)} ${w(o + r - u + b)} ${i(t + e - u + b)} ${w(o + r)} ${i(t + e - u)} ${w(o + r)} c ${i(t + u)} ${w(o + r)} l ${i(t + u - b)} ${w(o + r)} ${i(t)} ${w(o + r - u + b)} ${i(t)} ${w(o + r - u)} c ${i(t)} ${w(o + u)} l ${i(t)} ${w(o + u - b)} ${i(t + u - b)} ${w(o)} ${i(t + u)} ${w(o)} c h ${s ? "B" : "f"}`);
    } else
      this.ops.push(`${I(t * V)} ${I(this.y(o + r))} ${I(e * V)} ${I(r * V)} re ${s ? "B" : "f"}`);
  }
  /** Text with its baseline at y. `align` right puts its end at x. */
  text(t, o, e, r, l = {}) {
    if (!e)
      return;
    const s = mt(e, r, l.bold), f = l.align === "right" ? t - s : l.align === "centre" ? t - s / 2 : t;
    this.ops.push(`BT ${Mt(l.color ?? "#1b1b1b")} rg /${l.bold ? "F2" : "F1"} ${I(r)} Tf ${I(f * V)} ${I(this.y(o))} Td ${Qt(e)} Tj ET`);
  }
  image(t, o, e, r, l) {
    const s = this.images.get(t) ?? `Im${t}`;
    this.images.set(t, s), this.ops.push(`q ${I(r * V)} 0 0 ${I(l * V)} ${I(o * V)} ${I(this.y(e + l))} cm /${s} Do Q`);
  }
  line(t, o, e, r, l, s = 0.35) {
    this.ops.push(`${Mt(l)} RG ${I(s * V)} w 1 J ${I(t * V)} ${I(this.y(o))} m ${I(e * V)} ${I(this.y(r))} l S`);
  }
  /** Vector arrow from `(x1, y1)` to `(x2, y2)` in page millimetres (origin at top left). */
  arrow(t, o, e, r, l, s = 0.7, f = 2.8) {
    const T = e - t, u = r - o, b = Math.hypot(T, u);
    if (b < 1e-3)
      return;
    const i = T / b, w = u / b, g = -w, p = i, v = e - i * f, h = r - w * f, M = f * 0.52;
    this.ops.push(`${Mt(l)} RG ${I(s * V)} w 1 J ${I(t * V)} ${I(this.y(o))} m ${I(v * V)} ${I(this.y(h))} l S`), this.ops.push(`${Mt(l)} rg ${I(e * V)} ${I(this.y(r))} m ${I((v + g * M) * V)} ${I(this.y(h + p * M))} l ${I((v - g * M) * V)} ${I(this.y(h - p * M))} l h f`);
  }
}
class $e {
  constructor(t) {
    ut(this, "info");
    ut(this, "images", []);
    ut(this, "pages", []);
    this.info = t;
  }
  addImage(t) {
    return this.images.push({ width: t.width, height: t.height, data: re(t.rgb, { level: 6 }) }), this.images.length - 1;
  }
  page(t, o) {
    const e = new ge(t, o);
    return this.pages.push(e), e;
  }
  bytes() {
    const t = new TextEncoder(), o = [], e = [];
    let r = 0;
    const l = (g) => {
      const p = typeof g == "string" ? t.encode(g) : g;
      o.push(p), r += p.length;
    }, s = 6, f = s + this.images.length, T = f + this.pages.length * 2 - 1, u = (g, p) => {
      e[g] = r, l(`${g} 0 obj
`), typeof p == "string" ? l(p) : p.forEach(l), l(`
endobj
`);
    };
    l(`%PDF-1.4
%âãÏÓ
`), u(1, "<< /Type /Catalog /Pages 2 0 R >>"), u(2, `<< /Type /Pages /Count ${this.pages.length} /Kids [${this.pages.map((g, p) => `${f + p * 2} 0 R`).join(" ")}] >>`), u(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"), u(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"), u(5, `<< /Title ${Qt(this.info.title)} /Producer ${Qt(this.info.producer)} >>`), this.images.forEach((g, p) => u(s + p, [t.encode(`<< /Type /XObject /Subtype /Image /Width ${g.width} /Height ${g.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ${g.data.length} >>
stream
`), g.data, t.encode(`
endstream`)])), this.pages.forEach((g, p) => {
      const v = f + p * 2, h = g.ops.join(`
`), M = [...g.images].map(([C, U]) => `/${U} ${s + C} 0 R`).join(" ");
      u(v, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${I(g.width * V)} ${I(g.height * V)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${M ? ` /XObject << ${M} >>` : ""} >> /Contents ${v + 1} 0 R >>`);
      const E = t.encode(h);
      u(v + 1, [t.encode(`<< /Length ${E.length} >>
stream
`), E, t.encode(`
endstream`)]);
    });
    const b = r;
    l(`xref
0 ${T + 1}
0000000000 65535 f 
${Array.from({ length: T }, (g, p) => `${String(e[p + 1]).padStart(10, "0")} 00000 n 
`).join("")}trailer
<< /Size ${T + 1} /Root 1 0 R /Info 5 0 R >>
startxref
${b}
%%EOF
`);
    const i = new Uint8Array(r);
    let w = 0;
    for (const g of o)
      i.set(g, w), w += g.length;
    return i;
  }
}
const pe = { eye: [-1, -1.35, 1.05], up: [0, 0, 1] }, xe = 32, yt = (a) => {
  const t = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / t, a[1] / t, a[2] / t];
}, Nt = (a, t) => [a[1] * t[2] - a[2] * t[1], a[2] * t[0] - a[0] * t[2], a[0] * t[1] - a[1] * t[0]], nt = (a, t) => a[0] * t[0] + a[1] * t[1] + a[2] * t[2];
function Jt(a) {
  const t = /^#?([0-9a-f]{6})$/i.exec(a), o = t ? parseInt(t[1], 16) : 10528169;
  return [o >> 16 & 255, o >> 8 & 255, o & 255];
}
const Me = ([a, t, o]) => (0.2126 * a + 0.7152 * t + 0.0722 * o) / 255, ee = /* @__PURE__ */ new WeakMap();
function ye(a) {
  const t = a.indices, o = ee.get(t);
  if (o)
    return o;
  const e = a.positions, r = a.indices, l = Math.floor(r.length / 3), s = new Float32Array(l * 3);
  for (let h = 0; h < l; h++) {
    const M = r[h * 3] * 3, E = r[h * 3 + 1] * 3, C = r[h * 3 + 2] * 3, U = [e[E] - e[M], e[E + 1] - e[M + 1], e[E + 2] - e[M + 2]], X = [e[C] - e[M], e[C + 1] - e[M + 1], e[C + 2] - e[M + 2]], O = yt(Nt(U, X));
    s[h * 3] = O[0], s[h * 3 + 1] = O[1], s[h * 3 + 2] = O[2];
  }
  const f = /* @__PURE__ */ new Map(), T = new Int32Array(e.length / 3);
  for (let h = 0; h < e.length / 3; h++) {
    const M = `${Math.round(e[h * 3] * 1e3)},${Math.round(e[h * 3 + 1] * 1e3)},${Math.round(e[h * 3 + 2] * 1e3)}`;
    let E = f.get(M);
    E === void 0 && f.set(M, E = f.size), T[h] = E;
  }
  const u = /* @__PURE__ */ new Map();
  for (let h = 0; h < l; h++)
    for (let M = 0; M < 3; M++) {
      const E = T[r[h * 3 + M]], C = T[r[h * 3 + (M + 1) % 3]], U = E < C ? `${E},${C}` : `${C},${E}`, X = u.get(U);
      X ? X.push(h) : u.set(U, [h]);
    }
  const b = new Int32Array(l).map((h, M) => M), i = (h) => {
    for (; b[h] !== h; )
      b[h] = b[b[h]], h = b[h];
    return h;
  }, w = Math.cos(xe * Math.PI / 180);
  for (const h of u.values()) {
    if (h.length !== 2)
      continue;
    const [M, E] = h;
    if (s[M * 3] * s[E * 3] + s[M * 3 + 1] * s[E * 3 + 1] + s[M * 3 + 2] * s[E * 3 + 2] >= w) {
      const C = i(M), U = i(E);
      C !== U && (b[C] = U);
    }
  }
  const g = new Int32Array(l), p = /* @__PURE__ */ new Map();
  for (let h = 0; h < l; h++) {
    const M = i(h);
    let E = p.get(M);
    E === void 0 && p.set(M, E = p.size), g[h] = E;
  }
  const v = { normals: s, patches: g, patchCount: p.size };
  return ee.set(t, v), v;
}
function Zt(a) {
  const t = yt([...a.eye]), o = a.up ?? [0, 0, 1];
  let e = yt(Nt(o, t));
  return (!e.every(Number.isFinite) || Math.hypot(...e) < 0.5) && (e = yt(Nt([0, 1, 0], t))), { d: t, right: e, up: Nt(t, e) };
}
function Wt(a, t) {
  const { right: o, up: e } = Zt(t);
  let r = 1 / 0, l = -1 / 0, s = 1 / 0, f = -1 / 0;
  for (const T of a) {
    const u = nt(T, o), b = nt(T, e);
    r = Math.min(r, u), l = Math.max(l, u), s = Math.min(s, b), f = Math.max(f, b);
  }
  return { minU: r, maxU: l, minV: s, maxV: f };
}
const Dt = (a) => [0, 1, 2, 3, 4, 5, 6, 7].map((t) => [t & 1 ? a.max[0] : a.min[0], t & 2 ? a.max[1] : a.min[1], t & 4 ? a.max[2] : a.min[2]]);
function Ct(a) {
  const t = [1 / 0, 1 / 0, 1 / 0], o = [-1 / 0, -1 / 0, -1 / 0];
  for (const e of a)
    for (let r = 0; r < e.positions.length; r += 3)
      for (let l = 0; l < 3; l++) {
        const s = e.positions[r + l];
        s < t[l] && (t[l] = s), s > o[l] && (o[l] = s);
      }
  return { min: t, max: o };
}
function be(a, t, o, e) {
  if (!Number.isFinite(o.min[0]))
    return;
  const { right: r, up: l } = Zt(t), s = Wt(Dt(o), t), f = e.margin ?? 0.06, T = Math.max(1, Math.round(e.width)), u = Math.max(1, Math.round(e.height)), b = e.mmPerPixel ? 1 / e.mmPerPixel : Math.min(T * (1 - 2 * f) / Math.max(s.maxU - s.minU, 1e-6), u * (1 - 2 * f) / Math.max(s.maxV - s.minV, 1e-6)), i = (s.minU + s.maxU) / 2, w = (s.minV + s.maxV) / 2, g = 0.5 + (nt(a, r) - i) * b / T, p = 0.5 - (nt(a, l) - w) * b / u;
  return Number.isFinite(g) && Number.isFinite(p) ? [g, p] : void 0;
}
function we(a, t, o) {
  const e = o.supersample ?? 2, r = Math.max(1, Math.round(o.width)) * e, l = Math.max(1, Math.round(o.height)) * e, s = Jt(o.background), f = new Uint8Array(o.width * o.height * 3), { d: T, right: u, up: b } = Zt(t), i = yt([-0.35, -0.55, 1]), w = yt([0.6, 0.3, 0.4]), g = o.fit ?? Ct(a);
  if (!a.length || !Number.isFinite(g.min[0])) {
    for (let x = 0; x < f.length; x += 3)
      f[x] = s[0], f[x + 1] = s[1], f[x + 2] = s[2];
    return f;
  }
  const p = Wt(Dt(g), t), v = o.margin ?? 0.06, h = o.mmPerPixel ? 1 / o.mmPerPixel * e : Math.min(r * (1 - 2 * v) / Math.max(p.maxU - p.minU, 1e-6), l * (1 - 2 * v) / Math.max(p.maxV - p.minV, 1e-6)), M = (p.minU + p.maxU) / 2, E = (p.minV + p.maxV) / 2, C = new Float32Array(r * l).fill(-1 / 0), U = new Int32Array(r * l).fill(-1), X = new Int32Array(r * l).fill(-1), O = new Uint8Array(r * l * 3);
  let at = 0;
  const K = [], Y = [], Lt = 3 / h * e;
  a.forEach((x, F) => {
    const { normals: j, patches: P, patchCount: A } = ye(x), B = x.positions, n = x.indices, c = x.style ?? "plain";
    K[F] = c;
    const m = Jt(x.color), k = Me(m) < 0.18;
    Y[F] = k ? [110, 110, 110] : [24, 24, 24];
    const $ = c === "old" ? 0.22 : 0, y = new Float64Array(3), d = new Float64Array(3), S = new Float64Array(3);
    for (let N = 0; N < n.length / 3; N++) {
      const D = [j[N * 3], j[N * 3 + 1], j[N * 3 + 2]];
      if (nt(D, T) <= 1e-6)
        continue;
      for (let _ = 0; _ < 3; _++) {
        const tt = n[N * 3 + _] * 3, z = [B[tt], B[tt + 1], B[tt + 2]];
        y[_] = r / 2 + (nt(z, u) - M) * h, d[_] = l / 2 - (nt(z, b) - E) * h, S[_] = nt(z, T);
      }
      const W = (y[1] - y[0]) * (d[2] - d[0]) - (y[2] - y[0]) * (d[1] - d[0]);
      if (Math.abs(W) < 1e-9)
        continue;
      const st = 0.62 + 0.3 * Math.max(0, nt(D, i)) + 0.12 * Math.max(0, nt(D, w)), lt = Math.min(255, m[0] * st * (1 - $) + 255 * $), ht = Math.min(255, m[1] * st * (1 - $) + 255 * $), xt = Math.min(255, m[2] * st * (1 - $) + 255 * $), It = Math.max(0, Math.floor(Math.min(y[0], y[1], y[2]))), dt = Math.min(r - 1, Math.ceil(Math.max(y[0], y[1], y[2]))), Pt = Math.max(0, Math.floor(Math.min(d[0], d[1], d[2]))), Rt = Math.min(l - 1, Math.ceil(Math.max(d[0], d[1], d[2]))), Ot = at + P[N];
      for (let _ = Pt; _ <= Rt; _++) {
        const tt = _ + 0.5;
        for (let z = It; z <= dt; z++) {
          const gt = z + 0.5, Q = ((y[1] - gt) * (d[2] - tt) - (y[2] - gt) * (d[1] - tt)) / W, ft = ((y[2] - gt) * (d[0] - tt) - (y[0] - gt) * (d[2] - tt)) / W, $t = 1 - Q - ft;
          if (Q < -1e-7 || ft < -1e-7 || $t < -1e-7)
            continue;
          const Ft = Q * S[0] + ft * S[1] + $t * S[2], L = _ * r + z;
          Ft <= C[L] || (C[L] = Ft, U[L] = F, X[L] = Ot, O[L * 3] = lt, O[L * 3 + 1] = ht, O[L * 3 + 2] = xt);
        }
      }
    }
    at += A;
  });
  const jt = new Int32Array(r * l).fill(-1), bt = (x, F) => {
    const j = U[x], P = U[F];
    if (j < 0 && P < 0 || X[x] === X[F] && Math.abs(C[x] - C[F]) < Lt)
      return;
    const A = P < 0 || j >= 0 && C[x] >= C[F] ? x : F;
    jt[A] = U[A];
  };
  for (let x = 0; x < l; x++)
    for (let F = 0; F < r; F++) {
      const j = x * r + F;
      F + 1 < r && bt(j, j + 1), x + 1 < l && bt(j, j + r);
    }
  const _t = Math.max(0, Math.round((o.line ?? 1.4) * e) - 1);
  let ot = jt;
  for (let x = 0; x < _t; x++) {
    const F = ot.slice();
    for (let j = 0; j < l; j++)
      for (let P = 0; P < r; P++) {
        const A = j * r + P;
        if (F[A] >= 0)
          continue;
        const B = x % 2 ? P > 0 ? ot[A - 1] : -1 : j > 0 ? ot[A - r] : -1;
        (B >= 0 && U[A] >= 0 || B >= 0 && U[A] < 0) && (F[A] = B);
      }
    ot = F;
  }
  const Bt = new Uint8Array(r * l), wt = Jt(o.highlight ?? "#ffb000");
  if (K.includes("new")) {
    const x = Math.round(2.6 * e), F = new Float32Array(r * l).fill(-1 / 0);
    for (let P = 0; P < r * l; P++)
      U[P] >= 0 && K[U[P]] === "new" && (F[P] = C[P]);
    const j = new Float32Array(r * l).fill(-1 / 0);
    for (let P = 0; P < l; P++)
      for (let A = 0; A < r; A++) {
        let B = -1 / 0;
        for (let n = Math.max(0, A - x); n <= Math.min(r - 1, A + x); n++) {
          const c = F[P * r + n];
          c > B && (B = c);
        }
        j[P * r + A] = B;
      }
    for (let P = 0; P < r; P++)
      for (let A = 0; A < l; A++) {
        let B = -1 / 0;
        for (let c = Math.max(0, A - x); c <= Math.min(l - 1, A + x); c++) {
          const m = j[c * r + P];
          m > B && (B = m);
        }
        const n = A * r + P;
        B > -1 / 0 && !(U[n] >= 0 && K[U[n]] === "new") && (U[n] < 0 || C[n] < B) && (Bt[n] = 1);
      }
  }
  const ct = o.width, Ut = o.height, kt = 1 / (e * e);
  for (let x = 0; x < Ut; x++)
    for (let F = 0; F < ct; F++) {
      let j = 0, P = 0, A = 0;
      for (let n = 0; n < e; n++)
        for (let c = 0; c < e; c++) {
          const m = (x * e + n) * r + F * e + c;
          let k;
          ot[m] >= 0 ? k = Y[ot[m]] : Bt[m] ? k = wt : U[m] >= 0 ? k = [O[m * 3], O[m * 3 + 1], O[m * 3 + 2]] : k = s, j += k[0], P += k[1], A += k[2];
        }
      const B = (x * ct + F) * 3;
      f[B] = Math.round(j * kt), f[B + 1] = Math.round(P * kt), f[B + 2] = Math.round(A * kt);
    }
  return f;
}
const ke = { a4: [297, 210], a5: [210, 148], letter: [279.4, 215.9] }, pt = "#5b6670", Kt = "#6f9bc2", Vt = "#ffffff", Ht = "#fff4d6", Yt = "#d9a520", ne = "#ff7a00", Ie = (a) => a.colourName ? a.colourName.replace(/_/g, " ") : "";
function Pe(a, t, o = {}) {
  const e = he();
  o.locale && te(o.locale);
  try {
    return Fe(a, t, o);
  } finally {
    te(e);
  }
}
function Fe(a, t, o) {
  const e = ae(a);
  if (e.nonCommercial.length && !o.nonCommercial)
    throw new ce([...e.nonCommercial], "export");
  if (!e.steps.length)
    throw new Error(H("There are no building steps yet: steps new makes one step per body, then order them by hand."));
  const r = new Map(t.map((n) => [n.id, n])), l = o.view ?? pe, [s, f] = ke[o.paper ?? "a4"], T = Math.min(300, Math.max(72, o.dpi ?? 150)), u = (n) => Math.max(8, Math.round(n / 25.4 * T)), b = o.background === "white" ? "#ffffff" : "#e4eff8", i = s < 250, w = (o.title ?? a.title).trim().slice(0, 120) || H("Building instructions"), g = new $e({ title: w, producer: "CrispCAD" }), p = (n, c) => n.flatMap((m) => {
    const k = r.get(m);
    return k && k.indices.length ? [{ id: m, positions: k.positions, indices: k.indices, color: k.color, style: c(m) }] : [];
  }), v = (n, c, m, k, $, y, d, S = l) => {
    const N = u(m), D = u(k);
    return g.addImage({ width: N, height: D, rgb: we(p(n, c), S, { width: N, height: D, background: $, highlight: ne, ...y ? { fit: y } : {}, ...d ? { mmPerPixel: d } : {}, line: T >= 200 ? 2 : 1.4 }) });
  }, h = e.steps, M = o.stepsPerPage ?? 1, E = (n) => !n.sub && (M === 2 || M === "auto" && n.parts.length <= 3 && !n.adds.length), C = [];
  for (let n = 0; n < h.length; )
    M !== 1 && n + 1 < h.length && E(h[n]) && E(h[n + 1]) ? (C.push([h[n], h[n + 1]]), n += 2) : (C.push([h[n]]), n++);
  const U = 1 + Math.max(1, Math.ceil(e.parts.length / 24)) + C.length + 1;
  let X = 0;
  const O = () => o.progress?.(++X, U), at = (n, c) => {
    n.text(10, f - 6, w.slice(0, 90), 7, { color: pt }), n.text(s - 10, f - 6, String(c), 9, { bold: !0, color: pt, align: "right" });
  }, K = i ? 16 : 20, Y = i ? 12 : 15, Lt = u(K), jt = u(Y), bt = (n) => Ct(p([n.bodies[0]], () => "plain")), _t = (n) => {
    const c = Wt(Dt(n), l);
    return Math.max((c.maxU - c.minU) / (Lt * 0.86), (c.maxV - c.minV) / (jt * 0.86), 1e-6);
  }, ot = e.parts.map((n) => _t(bt(n))), Bt = Math.max(...ot, 1e-6), wt = /* @__PURE__ */ new Map();
  e.parts.forEach((n, c) => {
    const m = bt(n);
    Number.isFinite(m.min[0]) && wt.set(n.key, v([n.bodies[0]], () => "plain", K, Y, Vt, m, Math.max(ot[c], Bt / 4)));
  });
  let ct = 1;
  {
    const n = g.page(s, f);
    n.rect(0, 0, s, f, b), n.text(12, i ? 20 : 26, vt(w, i ? 16 : 24, s - 24), i ? 16 : 24, { bold: !0 }), n.text(12, i ? 28 : 36, H("Building instructions"), i ? 10 : 13, { color: pt });
    const c = e.parts.flatMap(($) => $.bodies), m = e.parts.reduce(($, y) => $ + y.quantity, 0);
    n.image(v(c, () => "plain", s - 24, f - (i ? 62 : 78), b), 12, i ? 34 : 44, s - 24, f - (i ? 62 : 78)), n.text(12, f - (i ? 20 : 24), H`${h.length} steps · ${m} parts in ${e.parts.length} kinds`, i ? 9 : 11, { bold: !0 });
    const k = e.credits.filter(($) => $.kind === "model").flatMap(($) => $.authors);
    n.text(12, f - (i ? 14 : 17), [...k.length ? [H`Model by ${[...new Set(k)].slice(0, 4).join(", ")}`] : [], ...e.credits.some(($) => $.kind === "library") ? [H("parts from the LDraw.org Parts Library")] : [], H("credits on the last page")].join(" · ").slice(0, 200), i ? 6.5 : 8, { color: pt }), at(n, ct++), O();
  }
  {
    const n = i ? 24 : 30, c = i ? 27 : 33, m = Math.floor((s - 20) / n), k = Math.floor((f - 34) / c), $ = m * k;
    for (let y = 0; y < Math.max(1, e.parts.length); y += $) {
      const d = g.page(s, f);
      d.rect(0, 0, s, f, b), d.text(12, i ? 14 : 18, H("Parts"), i ? 13 : 18, { bold: !0 }), d.text(s - 12, i ? 14 : 18, H`${e.parts.reduce((S, N) => S + N.quantity, 0)} parts`, i ? 8 : 10, { color: pt, align: "right" }), e.parts.slice(y, y + $).forEach((S, N) => {
        const D = 10 + N % m * n, W = (i ? 20 : 26) + Math.floor(N / m) * c;
        d.rect(D + 0.6, W, n - 1.2, c - 1.6, Vt, Kt, 1.6, 0.2);
        const st = wt.get(S.key);
        st !== void 0 && d.image(st, D + (n - K) / 2, W + 1, K, Y), d.text(D + 2, W + Y + (i ? 4.2 : 5), `${S.quantity}×`, i ? 7 : 9, { bold: !0 });
        const lt = [S.part ?? "", Ie(S)].filter(Boolean).join(" ") || S.name;
        d.text(D + 2, W + Y + (i ? 7.6 : 9.4), vt(lt, i ? 4.5 : 5.5, n - 3), i ? 4.5 : 5.5, { color: pt }), S.part && d.text(D + 2, W + Y + (i ? 10.4 : 13), vt(S.name, i ? 4.2 : 5, n - 3), i ? 4.2 : 5, { color: pt });
      }), at(d, ct++), O();
    }
  }
  const Ut = /* @__PURE__ */ new Map();
  for (const n of h)
    Ut.set(n.sub?.id ?? "", [...n.drawn]);
  const kt = new Map([...Ut].map(([n, c]) => [n, Ct(p(c, () => "plain"))])), x = (n, c, m, k) => {
    const $ = Wt(Dt(n), k);
    return Math.max(($.maxU - $.minU) / (u(c) * 0.88), ($.maxV - $.minV) / (u(m) * 0.88), 1e-6);
  }, F = /* @__PURE__ */ new Map(), j = /* @__PURE__ */ new Map(), P = (n, c) => n.eye.every((m, k) => Math.abs(m - c.eye[k]) < 1e-3), A = /* @__PURE__ */ new Map(), B = (n, c, m, k, $) => {
    const y = new Set(c.fresh), d = c.sub?.id ?? "", S = c.view ?? l, N = A.get(d) ?? l, D = !P(S, N);
    A.set(d, S);
    const W = $ ? 6 : 10, st = $ ? i ? 18 : 24 : i ? 24 : 34;
    n.text(m + W, i ? 20 : 26, String(c.number), st, { bold: !0 });
    let lt = m + W + mt(String(c.number), st, !0) + ($ ? 3 : 5), ht = i ? 6 : 8;
    if (D) {
      const R = H("Turned"), J = mt(R, i ? 6 : 7.5, !0) + 4;
      n.rect(m + k - W - J, ht, J, i ? 5 : 6, Ht, Yt, 1.5, 0.3), n.text(m + k - W - J / 2, ht + (i ? 3.8 : 4.5), R, i ? 6 : 7.5, { bold: !0, color: "#8a6400", align: "centre" });
    }
    if (c.sub) {
      const R = c.sub.count > 1 ? `${c.sub.name}  ${c.sub.count}×` : c.sub.name;
      n.text(lt, i ? 10 : 12, H`Sub-assembly: ${R}`.slice(0, 90), i ? 7 : 9, { bold: !0, color: "#8a6400" }), ht += i ? 6 : 7;
    }
    const xt = [...c.parts.map((R) => ({ kind: "part", row: R })), ...c.adds.map((R) => ({ kind: "sub", a: R }))], It = $ ? K * 0.8 : K, dt = $ ? Y * 0.8 : Y, Pt = It + 4, Rt = dt + (i ? 5.5 : 7.5), Ot = m + k - W - lt - (D ? 22 : 0), _ = Math.max(1, Math.floor(Ot / Pt)), tt = Math.ceil(xt.length / _);
    let z = i ? 26 : 34;
    if (xt.length) {
      const R = Math.min(xt.length, _) * Pt + 3, J = tt * Rt + 3;
      n.rect(lt, ht, R, J, Vt, Kt, 2.4, 0.35), xt.forEach((G, rt) => {
        const Z = lt + 1.5 + rt % _ * Pt, et = ht + 1.5 + Math.floor(rt / _) * Rt;
        if (G.kind === "part") {
          const q = wt.get(G.row.key);
          q !== void 0 && n.image(q, Z + 2, et, It, dt), n.text(Z + 2, et + dt + (i ? 3.8 : 4.8), `${G.row.quantity}×`, i ? 6.5 : 8.5, { bold: !0 });
        } else {
          let q = j.get(G.a.id);
          if (q === void 0) {
            const Gt = h.filter((qt) => qt.sub?.id === G.a.id).at(-1)?.drawn ?? [];
            q = v(Gt, () => "plain", K, Y, Vt), j.set(G.a.id, q);
          }
          n.image(q, Z + 2, et, It, dt), n.text(Z + 2, et + dt + (i ? 3.8 : 4.8), `${G.a.count}×`, i ? 6.5 : 8.5, { bold: !0 });
        }
      }), z = Math.max(z, ht + J + 3);
    }
    const gt = !$ && !c.sub && c.adds.length > 0, Q = gt ? i ? 38 : 52 : 0, ft = f - z - 10, $t = k - W * 2 - (Q ? Q + 4 : 0), Ft = (R) => y.has(R) ? "new" : "old", [L, it] = c.sub ? [$t - 4, ft - 4] : [$t, ft], At = Ct(p(c.drawn, () => "plain")), zt = kt.get(d), Xt = `${d}:${S.eye.map((R) => R.toFixed(2)).join(",")}:${$ ? 2 : 1}`, Et = Number.isFinite(At.min[0]) && zt && Number.isFinite(zt.min[0]) ? Math.max(x(At, L, it, S), x(zt, L, it, S) / 2.2, F.get(Xt) ?? 0) : void 0;
    Et && F.set(Xt, Et);
    const St = m + W + (c.sub ? 2 : 0), Tt = z + (c.sub ? 2 : 0);
    if (c.sub ? (n.rect(m + W, z, $t, ft, Ht, Yt, 3, 0.5), n.image(v(c.drawn, Ft, L, it, Ht, At, Et, S), St, Tt, L, it)) : n.image(v(c.drawn, Ft, L, it, b, At, Et, S), St, Tt, L, it), c.fresh.length && c.drawn.length > c.fresh.length) {
      const R = Ct(p(c.fresh, () => "plain")), J = [(R.min[0] + R.max[0]) / 2, (R.min[1] + R.max[1]) / 2, R.max[2]], G = be(J, S, At, { width: u(L), height: u(it), mmPerPixel: Et });
      if (G) {
        const rt = St + G[0] * L, Z = Tt + G[1] * it, et = Math.max(Tt + 2, Z - (i ? 11 : 15)), q = Math.max(et + 4, Z - 2);
        rt >= St + 2 && rt <= St + L - 2 && q <= Tt + it - 2 && n.arrow(rt, et, rt, q, ne, 0.75, 2.6);
      }
    }
    if (gt) {
      const R = m + W + $t + 4, J = Math.min(i ? 32 : 42, (ft - 2 * (c.adds.length - 1)) / c.adds.length);
      c.adds.forEach((G, rt) => {
        const Z = z + rt * (J + 2);
        n.rect(R, Z, Q, J, Ht, Yt, 2.4, 0.45);
        const et = j.get(G.id), q = Math.min(Q - 6, J - 10), Gt = q * 0.75;
        et !== void 0 && n.image(et, R + (Q - q) / 2, Z + 2, q, Gt);
        const qt = `${G.count}× ${G.name}`;
        n.text(R + Q / 2, Z + J - 3, vt(qt, i ? 6 : 7.5, Q - 4), i ? 6 : 7.5, { bold: !0, color: "#8a6400", align: "centre" });
      });
    }
  };
  for (const n of C) {
    const c = g.page(s, f);
    if (c.rect(0, 0, s, f, b), n.length === 2) {
      const m = s / 2;
      B(c, n[0], 0, m, !0), c.line(m, 8, m, f - 10, Kt, 0.3), B(c, n[1], m, m, !0);
    } else
      B(c, n[0], 0, s, !1);
    at(c, ct++), O();
  }
  {
    let n = g.page(s, f);
    n.rect(0, 0, s, f, b);
    const c = i ? 6.5 : 8, m = c * 0.42, k = s - 24;
    let $ = i ? 16 : 20;
    n.text(12, $, H("Credits"), i ? 13 : 18, { bold: !0 }), $ += i ? 7 : 10;
    const y = (d, S = !1, N = 0) => {
      for (const D of de(d, c, k, S))
        $ > f - 14 && (at(n, ct++), n = g.page(s, f), n.rect(0, 0, s, f, b), $ = i ? 14 : 18), n.text(12, $, D, c, { bold: S }), $ += m;
      $ += N;
    };
    for (const d of e.credits)
      d.kind === "model" ? y(H`Model: ${d.title}`, !0) : y(H`Parts: ${d.title}`, !0), d.authors.length && y(H`Authors: ${d.authors.join(", ")}`), y(H`Licence: ${d.licence}${d.source ? ` · ${d.source}` : ""}`, !1, m * 0.8);
    e.credits.length || y(H("No credits are recorded for these bodies: they are your own, or their licence was not recorded (File › Source and licence…)."), !1, m), e.credits.some((d) => d.kind === "library") && y(H("The parts were converted from LDraw files to meshes by CrispCAD (welded, closed where open); the pictures are drawn from those meshes."), !1, m * 0.8);
    for (const d of e.obligations)
      y(d);
    e.nonCommercial.length && y(H`For non-commercial use only: ${e.nonCommercial.join(", ")}.`, !0), e.credits.some((d) => d.kind === "library") && ($ += m, y(le())), y(H("Made with CrispCAD.")), at(n, ct++), O();
  }
  return { pdf: g.bytes(), pages: g.pages.length, booklet: e };
}
function vt(a, t, o) {
  if (mt(a, t) <= o)
    return a;
  let e = a.length;
  for (; e > 1 && mt(a.slice(0, e) + "…", t) > o; )
    e--;
  return a.slice(0, e) + "…";
}
var Se = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  bookletPdf: Pe
});
export {
  pe as D,
  Se as a,
  Pe as b,
  we as r
};
