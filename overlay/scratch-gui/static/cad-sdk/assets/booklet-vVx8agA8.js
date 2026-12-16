var vt = Object.defineProperty;
var Lt = (i, t, o) => t in i ? vt(i, t, { enumerable: !0, configurable: !0, writable: !0, value: o }) : i[t] = o;
var K = (i, t, o) => Lt(i, typeof t != "symbol" ? t + "" : t, o);
import { z as _t, k as Rt, n as Vt, N as Ot, t as j, o as zt, q as qt } from "./geometry.worker-DTWwnw9B.js";
const v = 72 / 25.4, W = (i) => String(Number(i.toFixed(3)) + 0), Gt = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584], Xt = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584], Kt = { "€": 128, "‚": 130, "„": 132, "…": 133, "†": 134, "‡": 135, "‰": 137, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151, "™": 153, "›": 155, "‹": 139 }, Ht = (i) => {
  const t = i.charCodeAt(0);
  return Kt[i] ?? (t >= 32 && t < 127 || t >= 160 && t <= 255 ? t : 63);
};
function Z(i, t, o = !1) {
  const n = o ? Xt : Gt;
  let r = 0;
  for (const l of i) {
    const s = Ht(l);
    r += s >= 32 && s < 127 ? n[s - 32] : s >= 192 ? o ? 650 : 600 : 556;
  }
  return r / 1e3 * t / v;
}
function Qt(i, t, o, n = !1) {
  const r = [];
  for (const l of i.split(`
`)) {
    let s = "";
    for (const m of l.split(/\s+/).filter(Boolean)) {
      const B = s ? `${s} ${m}` : m;
      if (Z(B, t, n) <= o || !s)
        for (s = B; Z(s, t, n) > o && s.length > 1; ) {
          let p = s.length - 1;
          for (; p > 1 && Z(s.slice(0, p), t, n) > o; )
            p--;
          r.push(s.slice(0, p)), s = s.slice(p);
        }
      else
        r.push(s), s = m;
    }
    r.push(s);
  }
  return r;
}
const St = (i) => "<" + [...i].map((t) => Ht(t).toString(16).padStart(2, "0")).join("") + ">", Ft = (i) => {
  const t = parseInt(i.replace("#", ""), 16);
  return [(t >> 16 & 255) / 255, (t >> 8 & 255) / 255, (t & 255) / 255].map(W).join(" ");
};
class Yt {
  constructor(t, o) {
    K(this, "width");
    K(this, "height");
    K(this, "ops", []);
    K(this, "images", /* @__PURE__ */ new Map());
    this.width = t, this.height = o;
  }
  y(t) {
    return (this.height - t) * v;
  }
  rect(t, o, n, r, l, s, m = 0, B = 0.3) {
    if (this.ops.push(`${Ft(l)} rg`), s && this.ops.push(`${Ft(s)} RG ${W(B * v)} w`), m > 0) {
      const p = Math.min(m, n / 2, r / 2), w = 0.5523 * p, a = (M) => W(M * v), I = (M) => W(this.y(M));
      this.ops.push(`${a(t + p)} ${I(o)} m ${a(t + n - p)} ${I(o)} l ${a(t + n - p + w)} ${I(o)} ${a(t + n)} ${I(o + p - w)} ${a(t + n)} ${I(o + p)} c ${a(t + n)} ${I(o + r - p)} l ${a(t + n)} ${I(o + r - p + w)} ${a(t + n - p + w)} ${I(o + r)} ${a(t + n - p)} ${I(o + r)} c ${a(t + p)} ${I(o + r)} l ${a(t + p - w)} ${I(o + r)} ${a(t)} ${I(o + r - p + w)} ${a(t)} ${I(o + r - p)} c ${a(t)} ${I(o + p)} l ${a(t)} ${I(o + p - w)} ${a(t + p - w)} ${I(o)} ${a(t + p)} ${I(o)} c h ${s ? "B" : "f"}`);
    } else
      this.ops.push(`${W(t * v)} ${W(this.y(o + r))} ${W(n * v)} ${W(r * v)} re ${s ? "B" : "f"}`);
  }
  /** Text with its baseline at y. `align` right puts its end at x. */
  text(t, o, n, r, l = {}) {
    if (!n)
      return;
    const s = Z(n, r, l.bold), m = l.align === "right" ? t - s : l.align === "centre" ? t - s / 2 : t;
    this.ops.push(`BT ${Ft(l.color ?? "#1b1b1b")} rg /${l.bold ? "F2" : "F1"} ${W(r)} Tf ${W(m * v)} ${W(this.y(o))} Td ${St(n)} Tj ET`);
  }
  image(t, o, n, r, l) {
    const s = this.images.get(t) ?? `Im${t}`;
    this.images.set(t, s), this.ops.push(`q ${W(r * v)} 0 0 ${W(l * v)} ${W(o * v)} ${W(this.y(n + l))} cm /${s} Do Q`);
  }
}
class Jt {
  constructor(t) {
    K(this, "info");
    K(this, "images", []);
    K(this, "pages", []);
    this.info = t;
  }
  addImage(t) {
    return this.images.push({ width: t.width, height: t.height, data: _t(t.rgb, { level: 6 }) }), this.images.length - 1;
  }
  page(t, o) {
    const n = new Yt(t, o);
    return this.pages.push(n), n;
  }
  bytes() {
    const t = new TextEncoder(), o = [], n = [];
    let r = 0;
    const l = (M) => {
      const x = typeof M == "string" ? t.encode(M) : M;
      o.push(x), r += x.length;
    }, s = 6, m = s + this.images.length, B = m + this.pages.length * 2 - 1, p = (M, x) => {
      n[M] = r, l(`${M} 0 obj
`), typeof x == "string" ? l(x) : x.forEach(l), l(`
endobj
`);
    };
    l(`%PDF-1.4
%âãÏÓ
`), p(1, "<< /Type /Catalog /Pages 2 0 R >>"), p(2, `<< /Type /Pages /Count ${this.pages.length} /Kids [${this.pages.map((M, x) => `${m + x * 2} 0 R`).join(" ")}] >>`), p(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"), p(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"), p(5, `<< /Title ${St(this.info.title)} /Producer ${St(this.info.producer)} >>`), this.images.forEach((M, x) => p(s + x, [t.encode(`<< /Type /XObject /Subtype /Image /Width ${M.width} /Height ${M.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ${M.data.length} >>
stream
`), M.data, t.encode(`
endstream`)])), this.pages.forEach((M, x) => {
      const N = m + x * 2, u = M.ops.join(`
`), y = [...M.images].map(([E, A]) => `/${A} ${s + E} 0 R`).join(" ");
      p(N, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W(M.width * v)} ${W(M.height * v)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${y ? ` /XObject << ${y} >>` : ""} >> /Contents ${N + 1} 0 R >>`);
      const F = t.encode(u);
      p(N + 1, [t.encode(`<< /Length ${F.length} >>
stream
`), F, t.encode(`
endstream`)]);
    });
    const w = r;
    l(`xref
0 ${B + 1}
0000000000 65535 f 
${Array.from({ length: B }, (M, x) => `${String(n[x + 1]).padStart(10, "0")} 00000 n 
`).join("")}trailer
<< /Size ${B + 1} /Root 1 0 R /Info 5 0 R >>
startxref
${w}
%%EOF
`);
    const a = new Uint8Array(r);
    let I = 0;
    for (const M of o)
      a.set(M, I), I += M.length;
    return a;
  }
}
const Zt = { eye: [-1, -1.35, 1.05], up: [0, 0, 1] }, te = 32, at = (i) => {
  const t = Math.hypot(i[0], i[1], i[2]) || 1;
  return [i[0] / t, i[1] / t, i[2] / t];
}, xt = (i, t) => [i[1] * t[2] - i[2] * t[1], i[2] * t[0] - i[0] * t[2], i[0] * t[1] - i[1] * t[0]], Q = (i, t) => i[0] * t[0] + i[1] * t[1] + i[2] * t[2];
function Et(i) {
  const t = /^#?([0-9a-f]{6})$/i.exec(i), o = t ? parseInt(t[1], 16) : 10528169;
  return [o >> 16 & 255, o >> 8 & 255, o & 255];
}
const ee = ([i, t, o]) => (0.2126 * i + 0.7152 * t + 0.0722 * o) / 255, Ut = /* @__PURE__ */ new WeakMap();
function ne(i) {
  const t = i.indices, o = Ut.get(t);
  if (o)
    return o;
  const n = i.positions, r = i.indices, l = Math.floor(r.length / 3), s = new Float32Array(l * 3);
  for (let u = 0; u < l; u++) {
    const y = r[u * 3] * 3, F = r[u * 3 + 1] * 3, E = r[u * 3 + 2] * 3, A = [n[F] - n[y], n[F + 1] - n[y + 1], n[F + 2] - n[y + 2]], R = [n[E] - n[y], n[E + 1] - n[y + 1], n[E + 2] - n[y + 2]], S = at(xt(A, R));
    s[u * 3] = S[0], s[u * 3 + 1] = S[1], s[u * 3 + 2] = S[2];
  }
  const m = /* @__PURE__ */ new Map(), B = new Int32Array(n.length / 3);
  for (let u = 0; u < n.length / 3; u++) {
    const y = `${Math.round(n[u * 3] * 1e3)},${Math.round(n[u * 3 + 1] * 1e3)},${Math.round(n[u * 3 + 2] * 1e3)}`;
    let F = m.get(y);
    F === void 0 && m.set(y, F = m.size), B[u] = F;
  }
  const p = /* @__PURE__ */ new Map();
  for (let u = 0; u < l; u++)
    for (let y = 0; y < 3; y++) {
      const F = B[r[u * 3 + y]], E = B[r[u * 3 + (y + 1) % 3]], A = F < E ? `${F},${E}` : `${E},${F}`, R = p.get(A);
      R ? R.push(u) : p.set(A, [u]);
    }
  const w = new Int32Array(l).map((u, y) => y), a = (u) => {
    for (; w[u] !== u; )
      w[u] = w[w[u]], u = w[u];
    return u;
  }, I = Math.cos(te * Math.PI / 180);
  for (const u of p.values()) {
    if (u.length !== 2)
      continue;
    const [y, F] = u;
    if (s[y * 3] * s[F * 3] + s[y * 3 + 1] * s[F * 3 + 1] + s[y * 3 + 2] * s[F * 3 + 2] >= I) {
      const E = a(y), A = a(F);
      E !== A && (w[E] = A);
    }
  }
  const M = new Int32Array(l), x = /* @__PURE__ */ new Map();
  for (let u = 0; u < l; u++) {
    const y = a(u);
    let F = x.get(y);
    F === void 0 && x.set(y, F = x.size), M[u] = F;
  }
  const N = { normals: s, patches: M, patchCount: x.size };
  return Ut.set(t, N), N;
}
function Nt(i) {
  const t = at([...i.eye]), o = i.up ?? [0, 0, 1];
  let n = at(xt(o, t));
  return (!n.every(Number.isFinite) || Math.hypot(...n) < 0.5) && (n = at(xt([0, 1, 0], t))), { d: t, right: n, up: xt(t, n) };
}
function Bt(i, t) {
  const { right: o, up: n } = Nt(t);
  let r = 1 / 0, l = -1 / 0, s = 1 / 0, m = -1 / 0;
  for (const B of i) {
    const p = Q(B, o), w = Q(B, n);
    r = Math.min(r, p), l = Math.max(l, p), s = Math.min(s, w), m = Math.max(m, w);
  }
  return { minU: r, maxU: l, minV: s, maxV: m };
}
const Ct = (i) => [0, 1, 2, 3, 4, 5, 6, 7].map((t) => [t & 1 ? i.max[0] : i.min[0], t & 2 ? i.max[1] : i.min[1], t & 4 ? i.max[2] : i.min[2]]);
function yt(i) {
  const t = [1 / 0, 1 / 0, 1 / 0], o = [-1 / 0, -1 / 0, -1 / 0];
  for (const n of i)
    for (let r = 0; r < n.positions.length; r += 3)
      for (let l = 0; l < 3; l++) {
        const s = n.positions[r + l];
        s < t[l] && (t[l] = s), s > o[l] && (o[l] = s);
      }
  return { min: t, max: o };
}
function oe(i, t, o) {
  const n = o.supersample ?? 2, r = Math.max(1, Math.round(o.width)) * n, l = Math.max(1, Math.round(o.height)) * n, s = Et(o.background), m = new Uint8Array(o.width * o.height * 3), { d: B, right: p, up: w } = Nt(t), a = at([-0.35, -0.55, 1]), I = at([0.6, 0.3, 0.4]), M = o.fit ?? yt(i);
  if (!i.length || !Number.isFinite(M.min[0])) {
    for (let e = 0; e < m.length; e += 3)
      m[e] = s[0], m[e + 1] = s[1], m[e + 2] = s[2];
    return m;
  }
  const x = Bt(Ct(M), t), N = o.margin ?? 0.06, u = o.mmPerPixel ? 1 / o.mmPerPixel * n : Math.min(r * (1 - 2 * N) / Math.max(x.maxU - x.minU, 1e-6), l * (1 - 2 * N) / Math.max(x.maxV - x.minV, 1e-6)), y = (x.minU + x.maxU) / 2, F = (x.minV + x.maxV) / 2, E = new Float32Array(r * l).fill(-1 / 0), A = new Int32Array(r * l).fill(-1), R = new Int32Array(r * l).fill(-1), S = new Uint8Array(r * l * 3);
  let mt = 0;
  const tt = [], ct = [], wt = 3 / u * n;
  i.forEach((e, c) => {
    const { normals: g, patches: h, patchCount: f } = ne(e), $ = e.positions, d = e.indices, b = e.style ?? "plain";
    tt[c] = b;
    const k = Et(e.color), C = ee(k) < 0.18;
    ct[c] = C ? [110, 110, 110] : [24, 24, 24];
    const U = b === "old" ? 0.22 : 0, T = new Float64Array(3), P = new Float64Array(3), X = new Float64Array(3);
    for (let _ = 0; _ < d.length / 3; _++) {
      const nt = [g[_ * 3], g[_ * 3 + 1], g[_ * 3 + 2]];
      if (Q(nt, B) <= 1e-6)
        continue;
      for (let D = 0; D < 3; D++) {
        const H = d[_ * 3 + D] * 3, q = [$[H], $[H + 1], $[H + 2]];
        T[D] = r / 2 + (Q(q, p) - y) * u, P[D] = l / 2 - (Q(q, w) - F) * u, X[D] = Q(q, B);
      }
      const O = (T[1] - T[0]) * (P[2] - P[0]) - (T[2] - T[0]) * (P[1] - P[0]);
      if (Math.abs(O) < 1e-9)
        continue;
      const z = 0.62 + 0.3 * Math.max(0, Q(nt, a)) + 0.12 * Math.max(0, Q(nt, I)), ot = Math.min(255, k[0] * z * (1 - U) + 255 * U), dt = Math.min(255, k[1] * z * (1 - U) + 255 * U), st = Math.min(255, k[2] * z * (1 - U) + 255 * U), V = Math.max(0, Math.floor(Math.min(T[0], T[1], T[2]))), $t = Math.min(r - 1, Math.ceil(Math.max(T[0], T[1], T[2]))), G = Math.max(0, Math.floor(Math.min(P[0], P[1], P[2]))), Mt = Math.min(l - 1, Math.ceil(Math.max(P[0], P[1], P[2]))), it = mt + h[_];
      for (let D = G; D <= Mt; D++) {
        const H = D + 0.5;
        for (let q = V; q <= $t; q++) {
          const rt = q + 0.5, It = ((T[1] - rt) * (P[2] - H) - (T[2] - rt) * (P[1] - H)) / O, At = ((T[2] - rt) * (P[0] - H) - (T[0] - rt) * (P[2] - H)) / O, Tt = 1 - It - At;
          if (It < -1e-7 || At < -1e-7 || Tt < -1e-7)
            continue;
          const jt = It * X[0] + At * X[1] + Tt * X[2], Y = D * r + q;
          jt <= E[Y] || (E[Y] = jt, A[Y] = c, R[Y] = it, S[Y * 3] = ot, S[Y * 3 + 1] = dt, S[Y * 3 + 2] = st);
        }
      }
    }
    mt += f;
  });
  const lt = new Int32Array(r * l).fill(-1), pt = (e, c) => {
    const g = A[e], h = A[c];
    if (g < 0 && h < 0 || R[e] === R[c] && Math.abs(E[e] - E[c]) < wt)
      return;
    const f = h < 0 || g >= 0 && E[e] >= E[c] ? e : c;
    lt[f] = A[f];
  };
  for (let e = 0; e < l; e++)
    for (let c = 0; c < r; c++) {
      const g = e * r + c;
      c + 1 < r && pt(g, g + 1), e + 1 < l && pt(g, g + r);
    }
  const ft = Math.max(0, Math.round((o.line ?? 1.4) * n) - 1);
  let L = lt;
  for (let e = 0; e < ft; e++) {
    const c = L.slice();
    for (let g = 0; g < l; g++)
      for (let h = 0; h < r; h++) {
        const f = g * r + h;
        if (c[f] >= 0)
          continue;
        const $ = e % 2 ? h > 0 ? L[f - 1] : -1 : g > 0 ? L[f - r] : -1;
        ($ >= 0 && A[f] >= 0 || $ >= 0 && A[f] < 0) && (c[f] = $);
      }
    L = c;
  }
  const ht = new Uint8Array(r * l), kt = Et(o.highlight ?? "#ffb000");
  if (tt.includes("new")) {
    const e = Math.round(2.6 * n), c = new Float32Array(r * l).fill(-1 / 0);
    for (let h = 0; h < r * l; h++)
      A[h] >= 0 && tt[A[h]] === "new" && (c[h] = E[h]);
    const g = new Float32Array(r * l).fill(-1 / 0);
    for (let h = 0; h < l; h++)
      for (let f = 0; f < r; f++) {
        let $ = -1 / 0;
        for (let d = Math.max(0, f - e); d <= Math.min(r - 1, f + e); d++) {
          const b = c[h * r + d];
          b > $ && ($ = b);
        }
        g[h * r + f] = $;
      }
    for (let h = 0; h < r; h++)
      for (let f = 0; f < l; f++) {
        let $ = -1 / 0;
        for (let b = Math.max(0, f - e); b <= Math.min(l - 1, f + e); b++) {
          const k = g[b * r + h];
          k > $ && ($ = k);
        }
        const d = f * r + h;
        $ > -1 / 0 && !(A[d] >= 0 && tt[A[d]] === "new") && (A[d] < 0 || E[d] < $) && (ht[d] = 1);
      }
  }
  const ut = o.width, gt = o.height, et = 1 / (n * n);
  for (let e = 0; e < gt; e++)
    for (let c = 0; c < ut; c++) {
      let g = 0, h = 0, f = 0;
      for (let d = 0; d < n; d++)
        for (let b = 0; b < n; b++) {
          const k = (e * n + d) * r + c * n + b;
          let C;
          L[k] >= 0 ? C = ct[L[k]] : ht[k] ? C = kt : A[k] >= 0 ? C = [S[k * 3], S[k * 3 + 1], S[k * 3 + 2]] : C = s, g += C[0], h += C[1], f += C[2];
        }
      const $ = (e * ut + c) * 3;
      m[$] = Math.round(g * et), m[$ + 1] = Math.round(h * et), m[$ + 2] = Math.round(f * et);
    }
  return m;
}
const se = { a4: [297, 210], a5: [210, 148], letter: [279.4, 215.9] }, J = "#5b6670", Wt = "#6f9bc2", bt = "#ffffff", Dt = "#fff4d6", ie = "#d9a520", re = "#ff7a00", ae = (i) => i.colourName ? i.colourName.replace(/_/g, " ") : "";
function ce(i, t, o = {}) {
  const n = qt();
  o.locale && Rt(o.locale);
  try {
    return le(i, t, o);
  } finally {
    Rt(n);
  }
}
function le(i, t, o) {
  const n = Vt(i);
  if (n.nonCommercial.length && !o.nonCommercial)
    throw new Ot([...n.nonCommercial], "export");
  if (!n.steps.length)
    throw new Error(j("There are no building steps yet: steps new makes one step per body, then order them by hand."));
  const r = new Map(t.map((e) => [e.id, e])), l = o.view ?? Zt, [s, m] = se[o.paper ?? "a4"], B = Math.min(300, Math.max(72, o.dpi ?? 150)), p = (e) => Math.max(8, Math.round(e / 25.4 * B)), w = o.background === "white" ? "#ffffff" : "#e4eff8", a = s < 250, I = (o.title ?? i.title).trim().slice(0, 120) || j("Building instructions"), M = new Jt({ title: I, producer: "CrispCAD" }), x = (e, c) => e.flatMap((g) => {
    const h = r.get(g);
    return h && h.indices.length ? [{ id: g, positions: h.positions, indices: h.indices, color: h.color, style: c(g) }] : [];
  }), N = (e, c, g, h, f, $, d) => {
    const b = p(g), k = p(h);
    return M.addImage({ width: b, height: k, rgb: oe(x(e, c), l, { width: b, height: k, background: f, highlight: re, ...$ ? { fit: $ } : {}, ...d ? { mmPerPixel: d } : {}, line: B >= 200 ? 2 : 1.4 }) });
  }, u = n.steps, y = 1 + Math.max(1, Math.ceil(n.parts.length / 24)) + u.length + 1;
  let F = 0;
  const E = () => o.progress?.(++F, y), A = (e, c) => {
    e.text(10, m - 6, I.slice(0, 90), 7, { color: J }), e.text(s - 10, m - 6, String(c), 9, { bold: !0, color: J, align: "right" });
  }, R = a ? 16 : 20, S = a ? 12 : 15, mt = p(R), tt = p(S), ct = (e) => yt(x([e.bodies[0]], () => "plain")), wt = (e) => {
    const c = Bt(Ct(e), l);
    return Math.max((c.maxU - c.minU) / (mt * 0.86), (c.maxV - c.minV) / (tt * 0.86), 1e-6);
  }, lt = n.parts.map((e) => wt(ct(e))), pt = Math.max(...lt, 1e-6), ft = /* @__PURE__ */ new Map();
  n.parts.forEach((e, c) => {
    const g = ct(e);
    Number.isFinite(g.min[0]) && ft.set(e.key, N([e.bodies[0]], () => "plain", R, S, bt, g, Math.max(lt[c], pt / 4)));
  });
  let L = 1;
  {
    const e = M.page(s, m);
    e.rect(0, 0, s, m, w), e.text(12, a ? 20 : 26, Pt(I, a ? 16 : 24, s - 24), a ? 16 : 24, { bold: !0 }), e.text(12, a ? 28 : 36, j("Building instructions"), a ? 10 : 13, { color: J });
    const c = n.parts.flatMap((f) => f.bodies), g = n.parts.reduce((f, $) => f + $.quantity, 0);
    e.image(N(c, () => "plain", s - 24, m - (a ? 62 : 78), w), 12, a ? 34 : 44, s - 24, m - (a ? 62 : 78)), e.text(12, m - (a ? 20 : 24), j`${u.length} steps · ${g} parts in ${n.parts.length} kinds`, a ? 9 : 11, { bold: !0 });
    const h = n.credits.filter((f) => f.kind === "model").flatMap((f) => f.authors);
    e.text(12, m - (a ? 14 : 17), [...h.length ? [j`Model by ${[...new Set(h)].slice(0, 4).join(", ")}`] : [], ...n.credits.some((f) => f.kind === "library") ? [j("parts from the LDraw.org Parts Library")] : [], j("credits on the last page")].join(" · ").slice(0, 200), a ? 6.5 : 8, { color: J }), A(e, L++), E();
  }
  {
    const e = a ? 24 : 30, c = a ? 27 : 33, g = Math.floor((s - 20) / e), h = Math.floor((m - 34) / c), f = g * h;
    for (let $ = 0; $ < Math.max(1, n.parts.length); $ += f) {
      const d = M.page(s, m);
      d.rect(0, 0, s, m, w), d.text(12, a ? 14 : 18, j("Parts"), a ? 13 : 18, { bold: !0 }), d.text(s - 12, a ? 14 : 18, j`${n.parts.reduce((b, k) => b + k.quantity, 0)} parts`, a ? 8 : 10, { color: J, align: "right" }), n.parts.slice($, $ + f).forEach((b, k) => {
        const C = 10 + k % g * e, U = (a ? 20 : 26) + Math.floor(k / g) * c;
        d.rect(C + 0.6, U, e - 1.2, c - 1.6, bt, Wt, 1.6, 0.2);
        const T = ft.get(b.key);
        T !== void 0 && d.image(T, C + (e - R) / 2, U + 1, R, S), d.text(C + 2, U + S + (a ? 4.2 : 5), `${b.quantity}×`, a ? 7 : 9, { bold: !0 });
        const P = [b.part ?? "", ae(b)].filter(Boolean).join(" ") || b.name;
        d.text(C + 2, U + S + (a ? 7.6 : 9.4), Pt(P, a ? 4.5 : 5.5, e - 3), a ? 4.5 : 5.5, { color: J }), b.part && d.text(C + 2, U + S + (a ? 10.4 : 13), Pt(b.name, a ? 4.2 : 5, e - 3), a ? 4.2 : 5, { color: J });
      }), A(d, L++), E();
    }
  }
  const ht = /* @__PURE__ */ new Map();
  for (const e of u)
    ht.set(e.sub?.id ?? "", [...e.drawn]);
  const kt = new Map([...ht].map(([e, c]) => [e, yt(x(c, () => "plain"))])), ut = (e, c, g) => {
    const h = Bt(Ct(e), l);
    return Math.max((h.maxU - h.minU) / (p(c) * 0.88), (h.maxV - h.minV) / (p(g) * 0.88), 1e-6);
  }, gt = /* @__PURE__ */ new Map(), et = /* @__PURE__ */ new Map();
  for (const e of u) {
    const c = M.page(s, m);
    c.rect(0, 0, s, m, w);
    const g = new Set(e.fresh), h = e.sub?.id ?? "", f = a ? 24 : 34;
    c.text(10, a ? 20 : 26, String(e.number), f, { bold: !0 });
    let $ = 10 + Z(String(e.number), f, !0) + 5, d = a ? 6 : 8;
    if (e.sub) {
      const V = e.sub.count > 1 ? `${e.sub.name}  ${e.sub.count}×` : e.sub.name;
      c.text($, a ? 10 : 12, j`Sub-assembly: ${V}`.slice(0, 90), a ? 7 : 9, { bold: !0, color: "#8a6400" }), d += a ? 6 : 7;
    }
    const b = [...e.parts.map((V) => ({ kind: "part", row: V })), ...e.adds.map((V) => ({ kind: "sub", a: V }))], k = R + 4, C = S + (a ? 6 : 8), U = Math.max(1, Math.floor((s - $ - 12) / k)), T = Math.ceil(b.length / U);
    let P = a ? 26 : 34;
    if (b.length) {
      const V = Math.min(b.length, U) * k + 3, $t = T * C + 3;
      c.rect($, d, V, $t, bt, Wt, 2.4, 0.35), b.forEach((G, Mt) => {
        const it = $ + 1.5 + Mt % U * k, D = d + 1.5 + Math.floor(Mt / U) * C;
        if (G.kind === "part") {
          const H = ft.get(G.row.key);
          H !== void 0 && c.image(H, it + 2, D, R, S), c.text(it + 2, D + S + (a ? 4 : 5), `${G.row.quantity}×`, a ? 7 : 9, { bold: !0 });
        } else {
          let H = et.get(G.a.id);
          if (H === void 0) {
            const q = u.filter((rt) => rt.sub?.id === G.a.id).at(-1)?.drawn ?? [];
            H = N(q, () => "plain", R, S, bt), et.set(G.a.id, H);
          }
          c.image(H, it + 2, D, R, S), c.text(it + 2, D + S + (a ? 4 : 5), `${G.a.count}×`, a ? 7 : 9, { bold: !0 });
        }
      }), P = Math.max(P, d + $t + 3);
    }
    const X = m - P - 10, _ = s - 20, nt = (V) => g.has(V) ? "new" : "old", [O, z] = e.sub ? [_ - 4, X - 4] : [_, X], ot = yt(x(e.drawn, () => "plain")), dt = kt.get(h), st = Number.isFinite(ot.min[0]) && dt && Number.isFinite(dt.min[0]) ? Math.max(ut(ot, O, z), ut(dt, O, z) / 2.2, gt.get(h) ?? 0) : void 0;
    st && gt.set(h, st), e.sub ? (c.rect(10, P, _, X, Dt, ie, 3, 0.5), c.image(N(e.drawn, nt, O, z, Dt, ot, st), 12, P + 2, O, z)) : c.image(N(e.drawn, nt, O, z, w, ot, st), 10, P, O, z), A(c, L++), E();
  }
  {
    let e = M.page(s, m);
    e.rect(0, 0, s, m, w);
    const c = a ? 6.5 : 8, g = c * 0.42, h = s - 24;
    let f = a ? 16 : 20;
    e.text(12, f, j("Credits"), a ? 13 : 18, { bold: !0 }), f += a ? 7 : 10;
    const $ = (d, b = !1, k = 0) => {
      for (const C of Qt(d, c, h, b))
        f > m - 14 && (A(e, L++), e = M.page(s, m), e.rect(0, 0, s, m, w), f = a ? 14 : 18), e.text(12, f, C, c, { bold: b }), f += g;
      f += k;
    };
    for (const d of n.credits)
      d.kind === "model" ? $(j`Model: ${d.title}`, !0) : $(j`Parts: ${d.title}`, !0), d.authors.length && $(j`Authors: ${d.authors.join(", ")}`), $(j`Licence: ${d.licence}${d.source ? ` · ${d.source}` : ""}`, !1, g * 0.8);
    n.credits.length || $(j("No credits are recorded for these bodies: they are your own, or their licence was not recorded (File › Source and licence…)."), !1, g), n.credits.some((d) => d.kind === "library") && $(j("The parts were converted from LDraw files to meshes by CrispCAD (welded, closed where open); the pictures are drawn from those meshes."), !1, g * 0.8);
    for (const d of n.obligations)
      $(d);
    n.nonCommercial.length && $(j`For non-commercial use only: ${n.nonCommercial.join(", ")}.`, !0), n.credits.some((d) => d.kind === "library") && (f += g, $(zt())), $(j("Made with CrispCAD.")), A(e, L++), E();
  }
  return { pdf: M.bytes(), pages: M.pages.length, booklet: n };
}
function Pt(i, t, o) {
  if (Z(i, t) <= o)
    return i;
  let n = i.length;
  for (; n > 1 && Z(i.slice(0, n) + "…", t) > o; )
    n--;
  return i.slice(0, n) + "…";
}
var ue = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  bookletPdf: ce
});
export {
  Zt as D,
  ue as a,
  ce as b,
  oe as r
};
