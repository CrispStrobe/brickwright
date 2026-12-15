var yi = Object.defineProperty;
var wi = (e, t, n) => t in e ? yi(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var le = (e, t, n) => wi(e, typeof t != "symbol" ? t + "" : t, n);
import { g as Xt, i as $t, h as wr, k as fs, l as xi, n as us, o as hs, C as bi, q as to, r as Mi, u as vi, E as ds, t as E, v as Ei, x as Si, D as ms, y as xr, z as ht, A as Ur, B as ps, F as $i, G as gs, H as Un, I as Lr, J as Ti, K as no, S as ro, L as Ii, N as Ai, O as Ni, P as Br, Q as _i, R as Pi, f as ot, T as ys, U as oo, V as ws, W as xs, X as so, Y as Oi, Z as Ci, _ as Ri, $ as Fi, a0 as Di, a1 as ki, a2 as br, a3 as bs, a4 as zi, a5 as Ui, a6 as nr, a7 as Li, a8 as Ms, a9 as Jt, aa as Nn, ab as io, ac as Bi, a as Gi } from "../geometry.worker-AVvr9tNI.js";
const ji = 1, rr = 1e-6, _n = (e) => [...e.matchAll(/'((?:[^']|'')*)'/g)].map((t) => t[1].replace(/''/g, "'"));
function Vi(e) {
  const t = /HEADER\s*;([\s\S]*?)ENDSEC\s*;/i.exec(e.slice(0, 65536))?.[1] ?? "", n = (l) => new RegExp(`${l}\\s*\\(([\\s\\S]*?)\\)\\s*;`, "i").exec(t)?.[1], r = n("FILE_DESCRIPTION"), o = n("FILE_NAME"), s = n("FILE_SCHEMA"), i = o ? _n(o) : [], a = r ? _n(r) : [], c = (l, h) => h && h.trim() ? { [l]: h.trim().slice(0, 200) } : {}, f = o ? [...o.matchAll(/\(([^()]*)\)/g)].map((l) => l[0]) : [], u = o ? _n(o.replace(/\([^()]*\)/g, "")) : [];
  return {
    schema: s ? _n(s).map((l) => l.trim()).filter(Boolean) : [],
    ...c("description", a[0]),
    ...c("name", i[0]),
    ...c("timestamp", i[1]),
    ...f.length >= 2 ? { ...c("preprocessor", u[2]), ...c("originatingSystem", u[3]) } : {}
  };
}
const Qt = (e, t) => e.map((n, r) => n - t[r]), Pn = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], ao = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
function Xi(e, t) {
  const n = (o) => [t.positions[3 * o], t.positions[3 * o + 1], t.positions[3 * o + 2]];
  let r = 1 / 0;
  for (let o = 0; o < t.indices.length; o += 3) {
    const s = [n(t.indices[o]), n(t.indices[o + 1]), n(t.indices[o + 2])], i = ao(Qt(s[1], s[0]), Qt(s[2], s[0])), a = Math.hypot(...i);
    if (a < 1e-18)
      continue;
    let c = !0;
    for (let f = 0; f < 3; f++) {
      const u = s[f], l = Qt(s[(f + 1) % 3], u), h = Qt([...e], u);
      Pn(ao(l, h), i) < 0 && (c = !1);
      const d = Math.max(0, Math.min(1, Pn(h, l) / (Pn(l, l) || 1)));
      r = Math.min(r, Math.hypot(...h.map((m, g) => m - d * l[g])));
    }
    c && (r = Math.min(r, Math.abs(Pn(Qt([...e], s[0]), i)) / a));
  }
  return r;
}
var O = class extends Error {
  constructor(t, n, r) {
    super(n, r);
    le(this, "code");
    this.name = "ExactKernelError", this.code = t;
  }
}, vs = class {
  constructor(e) {
    this.id = e;
  }
}, Hi = class {
  constructor(e) {
    this.name = e;
  }
}, Ki = class {
  constructor(e, t) {
    this.type = e, this.value = t;
  }
}, Wi = /^(PRODUCT|PRODUCT_DEFINITION|PRODUCT_DEFINITION_FORMATION|PRODUCT_DEFINITION_FORMATION_WITH_SPECIFIED_SOURCE|PRODUCT_DEFINITION_SHAPE|SHAPE_DEFINITION_REPRESENTATION|NEXT_ASSEMBLY_USAGE_OCCURRENCE|ASSEMBLY_USAGE_OCCURRENCE|PRODUCT_DEFINITION_USAGE|CONTEXT_DEPENDENT_SHAPE_REPRESENTATION|SHAPE_REPRESENTATION_RELATIONSHIP|REPRESENTATION_RELATIONSHIP|CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP|MAPPED_ITEM|REPRESENTATION_MAP|MANIFOLD_SOLID_BREP|BREP_WITH_VOIDS|SHELL_BASED_SURFACE_MODEL|[A-Z_]*REPRESENTATION)$/, co = ["SHAPE_REPRESENTATION_RELATIONSHIP", "REPRESENTATION_RELATIONSHIP", "CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP"], qi = /* @__PURE__ */ new Set(["MANIFOLD_SOLID_BREP", "BREP_WITH_VOIDS", "SHELL_BASED_SURFACE_MODEL"]), lo = class {
  constructor(e) {
    le(this, "at", 0);
    this.text = e;
  }
  space() {
    for (; this.at < this.text.length && this.text.charCodeAt(this.at) <= 32; ) this.at++;
  }
  value() {
    this.space();
    const e = this.text[this.at];
    if (e === "$" || e === "*")
      return this.at++, null;
    if (e === "#") {
      const r = /^#(\d+)/.exec(this.text.slice(this.at, this.at + 24));
      if (!r) throw new SyntaxError("bad reference");
      return this.at += r[0].length, new vs(Number(r[1]));
    }
    if (e === "'") return this.string();
    if (e === ".") {
      const r = this.text.indexOf(".", this.at + 1);
      if (r < 0) throw new SyntaxError("bad enumeration");
      const o = this.text.slice(this.at + 1, r);
      return this.at = r + 1, new Hi(o);
    }
    if (e === "(") return this.list();
    if (e === '"') {
      const r = this.text.indexOf('"', this.at + 1);
      return this.at = r + 1, null;
    }
    const t = /^[A-Za-z_][A-Za-z0-9_]*/.exec(this.text.slice(this.at, this.at + 200));
    if (t) {
      if (this.at += t[0].length, this.space(), this.text[this.at] !== "(") throw new SyntaxError("bad typed parameter");
      const r = this.list();
      return new Ki(t[0].toUpperCase(), r.length === 1 ? r[0] : r);
    }
    const n = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(this.text.slice(this.at, this.at + 64));
    if (!n) throw new SyntaxError(`unexpected ${JSON.stringify(e)}`);
    return this.at += n[0].length, Number(n[0]);
  }
  string() {
    let e = "";
    for (this.at++; ; ) {
      const t = this.text.indexOf("'", this.at);
      if (t < 0) throw new SyntaxError("unterminated string");
      if (e += this.text.slice(this.at, t), this.at = t + 1, this.text[this.at] === "'") {
        e += "'", this.at++;
        continue;
      }
      return Yi(e);
    }
  }
  list() {
    const e = [];
    if (this.at++, this.space(), this.text[this.at] === ")")
      return this.at++, e;
    for (; ; ) {
      e.push(this.value()), this.space();
      const t = this.text[this.at++];
      if (t === ")") return e;
      if (t !== ",") throw new SyntaxError("expected , or )");
    }
  }
};
function Yi(e) {
  return e.includes("\\") ? e.replace(/\\X2\\((?:[0-9A-Fa-f]{4})*)\\X0\\/g, (t, n) => String.fromCharCode(...(n.match(/.{4}/g) ?? []).map((r) => parseInt(r, 16)))).replace(/\\X4\\((?:[0-9A-Fa-f]{8})*)\\X0\\/g, (t, n) => String.fromCodePoint(...(n.match(/.{8}/g) ?? []).map((r) => parseInt(r, 16)))).replace(/\\X\\([0-9A-Fa-f]{2})/g, (t, n) => String.fromCharCode(parseInt(n, 16))).replace(/\\S\\(.)/g, (t, n) => String.fromCharCode(n.charCodeAt(0) + 128)).replace(/\\\\/g, "\\") : e;
}
function Zi(e) {
  const t = e.replace(/\/\*[\s\S]*?\*\//g, ""), n = t.search(/\bDATA\s*(\([^)]*\))?\s*;/);
  if (n < 0) throw new SyntaxError("no DATA section");
  const r = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map();
  let s = t.indexOf(";", n) + 1;
  const i = t.length;
  for (; s < i; ) {
    let a = s, c = !1;
    for (; a < i; a++) {
      const g = t.charCodeAt(a);
      if (g === 39) c = !c;
      else if (g === 59 && !c) break;
    }
    const f = t.slice(s, a).trim();
    if (s = a + 1, !f.startsWith("#")) {
      if (/^ENDSEC$/.test(f)) break;
      continue;
    }
    const u = /^#(\d+)\s*=\s*/.exec(f);
    if (!u) continue;
    const l = Number(u[1]), h = f.slice(u[0].length);
    if (h.startsWith("(")) {
      if (!/REPRESENTATION_RELATIONSHIP|REPRESENTATION\s*\(/.test(h)) continue;
      const g = new lo(h);
      g.at = 1;
      const y = /* @__PURE__ */ new Map();
      for (; g.space(), !(h[g.at] === ")" || g.at >= h.length); ) {
        const p = /^[A-Za-z_][A-Za-z0-9_]*/.exec(h.slice(g.at, g.at + 200));
        if (!p) break;
        g.at += p[0].length, g.space(), y.set(p[0].toUpperCase(), g.list());
      }
      o.set(l, y);
      continue;
    }
    const d = /^[A-Za-z_][A-Za-z0-9_]*/.exec(h)?.[0].toUpperCase();
    if (!d || !Wi.test(d)) continue;
    const m = new lo(h);
    m.at = d.length, m.space(), r.set(l, { type: d, args: m.list() });
  }
  return { simple: r, complex: o };
}
var de = (e) => e instanceof vs ? e.id : void 0, Ct = (e) => typeof e == "string" && e.trim() ? e : void 0;
function Ji(e) {
  const { simple: t, complex: n } = Zi(e), r = ($) => $ === void 0 ? void 0 : t.get($), o = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map(), i = ($, M) => {
    if (!Array.isArray(M)) return;
    const T = /* @__PURE__ */ new Set();
    for (const I of M) {
      const _ = de(I);
      if (_ === void 0) continue;
      T.add(_);
      const C = s.get(_);
      C ? C.push($) : s.set(_, [$]);
    }
    o.set($, T);
  };
  for (const [$, M] of t) M.type.endsWith("REPRESENTATION") && M.args.length >= 2 && i($, M.args[1]);
  for (const [$, M] of n) for (const [T, I] of M) if (T.endsWith("REPRESENTATION") && I.length >= 2 && !o.has($)) {
    const _ = /* @__PURE__ */ new Set();
    for (const C of Array.isArray(I[1]) ? I[1] : []) {
      const z = de(C);
      z !== void 0 && _.add(z);
    }
    o.set($, _);
  }
  const a = ($) => {
    const M = r($);
    if (!M || !M.type.includes("PRODUCT_DEFINITION") || M.type.includes("SHAPE")) return null;
    const T = r(de(M.args[2])), I = r(de(T?.args[2]));
    return I ? Ct(I.args[1]) ?? Ct(I.args[0]) ?? null : null;
  }, c = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Map();
  for (const [, $] of t) {
    if ($.type !== "SHAPE_DEFINITION_REPRESENTATION") continue;
    const M = r(de($.args[0])), T = de($.args[1]);
    if (!M || T === void 0) continue;
    const I = de(M.args[2]), _ = r(I);
    if (!_ || !_.type.includes("PRODUCT_DEFINITION") || _.type.includes("SHAPE")) continue;
    M.type === "PRODUCT_DEFINITION_SHAPE" && (c.set(I, T), u.set(T, I));
    const C = a(I);
    C && f.set(T, C);
  }
  for (let $ = 0; $ < 4; $++) {
    let M = !1;
    for (const [, T] of t) {
      if (!co.includes(T.type) || T.args.length < 4) continue;
      const I = de(T.args[2]), _ = de(T.args[3]);
      if (!(I === void 0 || _ === void 0))
        for (const [C, z] of [[I, _], [_, I]]) !f.has(C) && f.has(z) && (f.set(C, f.get(z)), M = !0);
    }
    if (!M) break;
  }
  const l = /* @__PURE__ */ new Map();
  for (const [, $] of t) {
    if ($.type !== "CONTEXT_DEPENDENT_SHAPE_REPRESENTATION") continue;
    const M = de($.args[0]), T = r(de($.args[1])), I = r(de(T?.args[2]));
    M !== void 0 && I && (I.type.includes("ASSEMBLY_USAGE_OCCURRENCE") || I.type === "PRODUCT_DEFINITION_USAGE") && l.set(M, I);
  }
  const h = /* @__PURE__ */ new Map(), d = ($, M, T) => {
    const I = h.get($);
    I ? I.push([M, T]) : h.set($, [[M, T]]);
  };
  for (const [$, M] of n) {
    const T = M.get("REPRESENTATION_RELATIONSHIP"), I = M.get("REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION");
    if (!T || !I) continue;
    const _ = de(T[2]), C = de(T[3]);
    if (_ === void 0 || C === void 0) continue;
    const z = r(de(I[0]));
    if (z && z.type !== "ITEM_DEFINED_TRANSFORMATION") continue;
    let L = _, A = C;
    const N = l.get($);
    if (N) {
      const R = de(N.args[3]), B = de(N.args[4]);
      (R !== void 0 && c.get(R) === _ || B !== void 0 && c.get(B) === C) && ([L, A] = [C, _]);
    }
    const k = N ? { product: a(de(N.args[4])) ?? f.get(L) ?? null, instance: Ct(N.args[1]) ?? Ct(N.args[0]) ?? null } : { product: f.get(L) ?? null, instance: null };
    d(L, A, k);
  }
  const m = new Set(c.values());
  for (const [$, M] of t)
    if (co.includes(M.type) && M.args.length >= 4) {
      const T = de(M.args[2]), I = de(M.args[3]);
      if (T === void 0 || I === void 0) continue;
      m.has(T) && !m.has(I) ? d(I, T, null) : m.has(I) && !m.has(T) ? d(T, I, null) : d(I, T, null);
    } else if (M.type === "MAPPED_ITEM") {
      const T = r(de(M.args[1])), I = de(T?.args[1]);
      if (I === void 0) continue;
      for (const [_, C] of o) C.has($) && d(I, _, { product: f.get(I) ?? null, instance: Ct(M.args[0]) ?? null });
    }
  const g = /* @__PURE__ */ new Map(), y = ($, M = 0) => {
    const T = g.get($);
    if (T) return T;
    const I = h.get($);
    if (M > 32 || !I) return [[{ product: f.get($) ?? null, instance: null }]];
    const _ = [];
    for (const [z, L] of I) for (const A of y(z, M + 1)) _.push([...A, L]);
    const C = _.length ? _ : [[{ product: f.get($) ?? null, instance: null }]];
    return g.set($, C), C;
  }, p = /* @__PURE__ */ new Map(), w = ($, M = 0) => {
    if (!p.has($)) {
      p.set($, !1);
      let T = m.has($);
      if (!T && M < 32) {
        for (const [I] of h.get($) ?? []) if (w(I, M + 1)) {
          T = !0;
          break;
        }
      }
      p.set($, T);
    }
    return p.get($);
  }, x = [], v = [], b = [];
  let S = !1;
  for (const [$, M] of t) {
    if (!qi.has(M.type)) continue;
    const T = s.get($) ?? [], I = T.filter((N) => w(N)), _ = I.length ? I : T;
    let C = "";
    for (const N of _) {
      const k = f.get(N);
      if (k !== void 0) {
        C = k;
        break;
      }
    }
    const z = Ct(M.args[0]) ?? (C || null), L = /* @__PURE__ */ new Set(), A = [];
    for (const N of _) for (const k of y(N)) {
      const R = k.filter((X) => X !== null), B = JSON.stringify(R);
      L.has(B) || (L.add(B), A.push(R));
    }
    A.length || A.push([{ product: C || null, instance: null }]);
    for (const N of A)
      N.length > 1 && (S = !0), x.push(N), v.push(z), b.push($);
  }
  return { bodies: x, names: v, solids: b, assembly: S };
}
function Qi(e) {
  const t = e.map((o) => [...o]), n = [0, 1, 2, 3].map((o) => [0, 1, 2, 3].map((s) => o === s ? 1 : 0));
  for (let o = 0; o < 100; o++) {
    let s = 0;
    for (let i = 0; i < 4; i++) for (let a = i + 1; a < 4; a++) s += Math.abs(t[i][a]);
    if (s < 1e-300) break;
    for (let i = 0; i < 4; i++) for (let a = i + 1; a < 4; a++) {
      if (Math.abs(t[i][a]) < 1e-300) continue;
      const c = (t[a][a] - t[i][i]) / (2 * t[i][a]), f = Math.sign(c || 1) / (Math.abs(c) + Math.sqrt(c * c + 1)), u = 1 / Math.sqrt(f * f + 1), l = f * u;
      for (let h = 0; h < 4; h++) {
        const d = t[h][i], m = t[h][a];
        t[h][i] = u * d - l * m, t[h][a] = l * d + u * m;
      }
      for (let h = 0; h < 4; h++) {
        const d = t[i][h], m = t[a][h];
        t[i][h] = u * d - l * m, t[a][h] = l * d + u * m;
      }
      for (let h = 0; h < 4; h++) {
        const d = n[h][i], m = n[h][a];
        n[h][i] = u * d - l * m, n[h][a] = l * d + u * m;
      }
    }
  }
  let r = 0;
  for (let o = 1; o < 4; o++) t[o][o] > t[r][r] && (r = o);
  return [n[0][r], n[1][r], n[2][r], n[3][r]];
}
function ea(e, t) {
  const n = e.length, r = [0, 0, 0], o = [0, 0, 0];
  for (let $ = 0; $ < n; $++) for (let M = 0; M < 3; M++)
    r[M] += e[$][M] / n, o[M] += t[$][M] / n;
  const s = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let $ = 0; $ < n; $++) for (let M = 0; M < 3; M++) for (let T = 0; T < 3; T++) s[M][T] += (e[$][M] - r[M]) * (t[$][T] - o[T]);
  const [[i, a, c], [f, u, l], [h, d, m]] = s, g = Qi([
    [i + u + m, l - d, h - c, a - f],
    [l - d, i - u - m, a + f, h + c],
    [h - c, a + f, -i + u - m, l + d],
    [a - f, h + c, l + d, -i - u + m]
  ]), y = Math.hypot(...g), [p, w, x, v] = g.map(($) => $ / y), b = [
    [1 - 2 * (x * x + v * v), 2 * (w * x - p * v), 2 * (w * v + p * x)],
    [2 * (w * x + p * v), 1 - 2 * (w * w + v * v), 2 * (x * v - p * w)],
    [2 * (w * v - p * x), 2 * (x * v + p * w), 1 - 2 * (w * w + x * x)]
  ], S = Es(b, r);
  return { rotation: b, translation: [o[0] - S[0], o[1] - S[1], o[2] - S[2]] };
}
var Es = (e, t) => [
  e[0][0] * t[0] + e[0][1] * t[1] + e[0][2] * t[2],
  e[1][0] * t[0] + e[1][1] * t[1] + e[1][2] * t[2],
  e[2][0] * t[0] + e[2][1] * t[1] + e[2][2] * t[2]
], fo = (e, t) => {
  const n = Es(e.rotation, t);
  return [n[0] + e.translation[0], n[1] + e.translation[1], n[2] + e.translation[2]];
};
function ta(e, t) {
  if (e.length < 3) return !1;
  const n = e[0];
  let r = n, o = 0;
  for (const i of e) {
    const a = Math.hypot(i[0] - n[0], i[1] - n[1], i[2] - n[2]);
    a > o && (o = a, r = i);
  }
  if (o < 1e-6 * t) return !1;
  const s = [r[0] - n[0], r[1] - n[1], r[2] - n[2]];
  for (const i of e) {
    const a = [i[0] - n[0], i[1] - n[1], i[2] - n[2]], c = [s[1] * a[2] - s[2] * a[1], s[2] * a[0] - s[0] * a[2], s[0] * a[1] - s[1] * a[0]];
    if (Math.hypot(c[0], c[1], c[2]) / o > 1e-6 * t) return !0;
  }
  return !1;
}
function na(e, t, n = 1e-6) {
  if (e.faces !== t.faces || e.edges !== t.edges || e.vertices.length !== t.vertices.length || Math.abs(e.volume - t.volume) > n * Math.max(Math.abs(e.volume), 1)) return null;
  let r = 0;
  for (const l of [...e.vertices, ...t.vertices]) r = Math.max(r, Math.abs(l[0]), Math.abs(l[1]), Math.abs(l[2]));
  r = Math.max(1, r);
  const o = [...e.vertices, e.centroid], s = [...t.vertices, t.centroid];
  if (!ta(o, r)) return null;
  const i = ea(o, s), a = n * r, c = (l, h) => Math.hypot(l[0] - h[0], l[1] - h[1], l[2] - h[2]);
  if (e.vertices.some((l, h) => c(fo(i, l), t.vertices[h]) > a) || c(fo(i, e.centroid), t.centroid) > a) return null;
  const f = i.rotation;
  let u = 0;
  for (const l of e.inertia) for (const h of l) u = Math.max(u, Math.abs(h));
  for (let l = 0; l < 3; l++) for (let h = 0; h < 3; h++) {
    let d = 0;
    for (let m = 0; m < 3; m++) for (let g = 0; g < 3; g++) d += f[l][m] * e.inertia[m][g] * f[h][g];
    if (Math.abs(d - t.inertia[l][h]) > 1e-5 * Math.max(u, 1e-12)) return null;
  }
  return i;
}
var P = (e) => {
  throw new O("invalid-input", e);
};
function W(e, ...t) {
  for (const n of t) (typeof n != "number" || !Number.isFinite(n)) && P(`${e} must be finite numbers (got ${String(n)}).`);
}
function re(e, ...t) {
  W(e, ...t);
  for (const n of t) n > 0 || P(`${e} must be positive (got ${n}).`);
}
function ct(e, t) {
  if (!Array.isArray(t) || t.length !== 3) return P(`${e} must be a 3-vector.`);
  W(e, ...t);
  const n = Math.hypot(t[0], t[1], t[2]);
  return n > 1e-12 || P(`${e} must be a non-zero vector.`), [t[0] / n, t[1] / n, t[2] / n];
}
function Le(e, t) {
  return !Array.isArray(t) || t.length !== 3 ? P(`${e} must be a 3D point.`) : (W(e, ...t), t);
}
function ra(e) {
  const t = e.map((r) => [...r]), n = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let r = 0; r < 64 && !(Math.abs(t[0][1]) + Math.abs(t[0][2]) + Math.abs(t[1][2]) < 1e-30); r++)
    for (const [s, i] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(t[s][i]) < 1e-300) continue;
      const a = (t[i][i] - t[s][s]) / (2 * t[s][i]), c = Math.sign(a || 1) / (Math.abs(a) + Math.sqrt(a * a + 1)), f = 1 / Math.sqrt(c * c + 1), u = c * f;
      for (let l = 0; l < 3; l++) {
        const h = t[l][s], d = t[l][i];
        t[l][s] = f * h - u * d, t[l][i] = u * h + f * d;
      }
      for (let l = 0; l < 3; l++) {
        const h = t[s][l], d = t[i][l];
        t[s][l] = f * h - u * d, t[i][l] = u * h + f * d;
      }
      for (let l = 0; l < 3; l++) {
        const h = n[l][s], d = n[l][i];
        n[l][s] = f * h - u * d, n[l][i] = u * h + f * d;
      }
    }
  return { values: [t[0][0], t[1][1], t[2][2]], vectors: [0, 1, 2].map((r) => [n[0][r], n[1][r], n[2][r]]) };
}
function Ss(e, t) {
  const n = new Float64Array(e.length);
  for (let r = 0; r < t.length; r += 3) {
    const o = t[r] * 3, s = t[r + 1] * 3, i = t[r + 2] * 3, a = e[s] - e[o], c = e[s + 1] - e[o + 1], f = e[s + 2] - e[o + 2], u = e[i] - e[o], l = e[i + 1] - e[o + 1], h = e[i + 2] - e[o + 2], d = c * h - f * l, m = f * u - a * h, g = a * l - c * u;
    for (const y of [o, s, i])
      n[y] += d, n[y + 1] += m, n[y + 2] += g;
  }
  for (let r = 0; r < n.length; r += 3) {
    const o = Math.hypot(n[r], n[r + 1], n[r + 2]);
    o > 0 && (n[r] /= o, n[r + 1] /= o, n[r + 2] /= o);
  }
  return n;
}
var Ye = (e) => ({ part: e, dispose: () => e.dispose() }), _e = (e, t, n) => ({ sketch: e, outline: t, polygon: n, dispose: () => {
  e.dispose(), t?.dispose();
} }), rn = (e) => ({ shell: e, dispose: () => e.dispose() }), H = (e) => {
  const t = e;
  return t?.part ?? P(t?.shell ? "This is an open sheet, not a solid." : "Not a solid of this kernel.");
}, Ae = (e) => {
  const t = e;
  return t?.shell ?? P(t?.part ? "This is a solid, not a sheet." : "Not a sheet of this kernel.");
}, Gr = (e) => {
  const t = e;
  return t?.part ?? t?.shell ?? P("Not a solid or sheet of this kernel.");
}, me = (e) => e?.sketch ?? P("Not a profile of this kernel."), Ln = (e) => e?.outline, uo = (e) => e?.polygon, J = (e) => [e[0], e[1], e[2]];
function F(e, t) {
  try {
    return t();
  } catch (n) {
    if (n instanceof O) throw n;
    const r = n instanceof Error ? n.message : String(n);
    throw new O("kernel-failure", `SMLib ${e} failed: ${r}`, { cause: n });
  }
}
var oa = (e) => Array.isArray(e) && typeof e[0] == "number" || !!e && typeof e == "object" && "faceNormal" in e;
function Zn(e, t) {
  const n = [...e.faces()];
  return (!Array.isArray(t) || !t.length) && P("Select at least one face."), new Set(t).size !== t.length && P("Each face may be selected once."), t.map((r) => Number.isInteger(r) && n[r] || P(`Face index ${r} is not a face of this body (it has ${n.length}).`));
}
function sa(e) {
  const t = (s, i) => {
    if (!(i instanceof e.Part)) throw new O("kernel-failure", `SMLib ${s} did not produce a solid (got ${i?.constructor?.name ?? typeof i}).`);
    return Ye(i);
  }, n = (s, i) => {
    const { faceNormal: a, outermost: c } = Array.isArray(i) ? { faceNormal: i, outermost: !1 } : i, f = ct("Face normal", a), u = (h) => {
      const d = h.center();
      return d.x * f[0] + d.y * f[1] + d.z * f[2];
    }, l = [...s.faces()].filter((h) => {
      if (!h.isPlanar) return !1;
      const d = h.normalAt();
      return d.x * f[0] + d.y * f[1] + d.z * f[2] > 1 - 1e-9;
    });
    return c && l.length ? l.sort((h, d) => u(d) - u(h))[0] : (l.length !== 1 && P(`Expected exactly one planar face with outward normal [${f.join(", ")}], found ${l.length}.`), l[0]);
  };
  return { sm: e, solid: t, face: n, faces: (s, i) => {
    if (i && typeof i == "object" && "faceIndices" in i) return Zn(s, i.faceIndices);
    const a = oa(i) ? [i] : i;
    return Array.isArray(a) || P("Select faces by a normal, a { faceNormal } selector, a list of those, or { faceIndices }."), a.map((c) => n(s, c));
  }, sheet: (s, i) => {
    if (!(i instanceof e.Shell)) throw new O("kernel-failure", `SMLib ${s} did not produce a sheet (got ${i?.constructor?.name ?? typeof i}).`);
    return rn(i);
  } };
}
var pn = 1e-7, ho = 0.1, $e = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], Ce = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], Ne = (e, t) => [e[0] * t, e[1] * t, e[2] * t], we = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], $s = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Bn = (e) => Math.sqrt(we(e, e)), Ve = (e, t) => Bn($e(e, t)), jr = (e) => Ne(e, 1 / Bn(e));
function ia(e, t, n, r) {
  const o = $e(e, t), s = Math.cos(r), i = Math.sin(r);
  return Ce(t, Ce(Ce(Ne(o, s), Ne($s(n, o), i)), Ne(n, we(n, o) * (1 - s))));
}
function Ts(e) {
  let t = 0, n = [0, 0, 0], r = [0, 0, 0];
  for (let o = 0; o < e.length; o++) {
    const s = e[o], i = e[(o + 1) % e.length], a = Ve(s, i);
    t += a, n = Ce(n, Ne(Ce(s, i), a / 2)), r = Ce(r, [(s[1] - i[1]) * (s[2] + i[2]), (s[2] - i[2]) * (s[0] + i[0]), (s[0] - i[0]) * (s[1] + i[1])]);
  }
  return { pos: Ne(n, 1 / t), axis: jr(r) };
}
function mo(e, t, n) {
  let r = Ce(e, $e(n.pos, t.pos)), o = t.axis, s = n.axis;
  const i = Math.acos(Math.max(-1, Math.min(1, we(o, s))));
  if (i <= 1e-4 || i >= Math.PI - 1e-4) return r;
  const a = $e(n.pos, t.pos);
  we(a, o) < -1e-7 && (o = Ne(o, -1)), we(a, s) < 1e-7 && (s = Ne(s, -1));
  const c = $s(o, s), f = Ce(Ne(s, we(a, o)), Ne(o, -we(a, s))), u = we(f, o), l = we(f, s), h = u * l > 0 && Math.abs(u) > 1e-4 && Math.abs(l) > 1e-4 ? -1 : 1, d = Math.acos(Math.max(-1, Math.min(1, we(o, s) / (Bn(o) * Bn(s)))));
  return r = ia(r, n.pos, jr(c), d * h), r;
}
function aa(e, t, n, r) {
  const o = $e(t, e), s = $e(r, n), i = $e(e, n), a = we(o, o), c = we(o, s), f = we(s, s), u = we(o, i), l = we(s, i), h = a * f - c * c;
  if (!(h <= 1e-24 * a * f))
    return { s: (c * l - f * u) / h, t: (a * l - c * u) / h };
}
function po(e, t, n) {
  const r = $e(n, t);
  return we($e(e, t), r) / we(r, r);
}
function ca(e, t, n) {
  const r = [1 / 0, 1 / 0, 1 / 0], o = [-1 / 0, -1 / 0, -1 / 0];
  for (const { p: l } of e) for (let h = 0; h < 3; h++)
    r[h] = Math.min(r[h], l[h]), o[h] = Math.max(o[h], l[h]);
  const s = Math.hypot(o[0] - r[0], o[1] - r[1], o[2] - r[2]), i = Ce(t, Ne(jr($e(n, t)), s)), a = [], c = (l) => l > 0 && l < 1;
  for (const l of e) for (const h of [t, i]) a.push({ vertex: l, p: l.p, d: Ve(h, l.p) });
  for (let l = 0; l < e.length; l++) {
    const h = e[l].p, d = e[(l + 1) % e.length].p;
    for (const m of [t, i]) {
      const g = po(m, h, d);
      if (c(g)) {
        const y = Ce(h, Ne($e(d, h), g));
        a.push({ edge: l, t: g, p: y, d: Ve(m, y) });
      }
    }
  }
  for (const l of e) {
    const h = po(l.p, t, i);
    c(h) && a.push({ vertex: l, p: l.p, d: Ve(l.p, Ce(t, Ne($e(i, t), h))) });
  }
  for (let l = 0; l < e.length; l++) {
    const h = e[l].p, d = e[(l + 1) % e.length].p, m = aa(t, i, h, d);
    if (!m || !c(m.s) || !c(m.t)) continue;
    const g = Ce(h, Ne($e(d, h), m.t));
    a.push({ edge: l, t: m.t, p: g, d: Ve(g, Ce(t, Ne($e(i, t), m.s))) });
  }
  if (!a.length) return;
  const f = Math.min(...a.map((l) => l.d));
  let u;
  for (const l of a) l.d <= f + pn && (!u || Ve(n, l.p) < Ve(n, u.p)) && (u = l);
  return u;
}
function go(e, t, n, r, o) {
  const s = ca(e, t, n);
  if (!s) return;
  if (s.vertex) return s.vertex;
  const i = s.edge, a = e[i], c = e[(i + 1) % e.length], f = s.t;
  let u;
  if (f < ho ? u = a : 1 - f < ho && (u = c), u && !r(u)) return u;
  const l = Ve(a.p, c.p);
  if (f * l < pn || (1 - f) * l < pn) return u;
  const h = { id: o(), p: s.p };
  return e.splice(i + 1, 0, h), h;
}
function la(e, t = "authored") {
  const n = e.length;
  if (n < 2) return e.map((y) => [...y]);
  if (e.every((y) => y.length === e[0].length)) return t === "closest" ? fa(e) : e.map((y) => [...y]);
  let r = 0;
  const o = () => r++, s = e.map((y) => y.map((p) => ({ id: o(), p }))), i = e.map(Ts), a = e.reduce((y, p) => y + p.length, 0), c = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Set();
  for (let y = n - 1; y > 0; y--) {
    const p = [...s[y]];
    if (p.length > a) return;
    for (const w of p) {
      const x = mo(w.p, i[y], i[y - 1]);
      if (Ve(x, i[y - 1].pos) <= pn) continue;
      const v = go(s[y - 1], i[y - 1].pos, x, (b) => f.has(b.id), o);
      if (!v) return;
      c.set(w.id, v.id), f.add(v.id);
    }
  }
  const u = /* @__PURE__ */ new Map();
  for (const [y, p] of c) u.has(p) || u.set(p, y);
  const l = /* @__PURE__ */ new Map(), h = /* @__PURE__ */ new Map();
  for (const y of s[0]) {
    const p = [y.id];
    h.set(y.id, y.id);
    let w = y.id;
    for (; p.length < n && u.has(w) && (w = u.get(w), w !== y.id); )
      p.push(w), h.set(w, y.id);
    l.set(y.id, p);
  }
  const d = s[0].length;
  for (let y = 0; y < n - 1; y++) {
    const p = [...s[y]];
    if (p.length > a || p.length > d) return;
    for (const w of p) {
      const x = h.get(w.id);
      if (x === void 0) return;
      const v = l.get(x), b = new Set(s[y + 1].map((M) => M.id));
      if (v.some((M) => b.has(M))) continue;
      const S = mo(w.p, i[y], i[y + 1]);
      if (Ve(S, i[y + 1].pos) <= pn) continue;
      const $ = go(s[y + 1], i[y + 1].pos, S, (M) => h.has(M.id), o);
      if (!$) return;
      v.push($.id), h.set($.id, x);
    }
  }
  const m = s[0], g = [m.map((y) => y.p)];
  for (let y = 1; y < n; y++) {
    const p = s[y];
    if (p.length !== m.length) return;
    const w = l.get(m[0].id)?.[y], x = l.get(m[1].id)?.[y], v = p.findIndex((M) => M.id === w), b = p.findIndex((M) => M.id === x);
    if (v < 0 || b < 0) return;
    const S = p.length, $ = (v + 1) % S === b ? 1 : (b + 1) % S === v ? -1 : 0;
    if (!$) return;
    g.push(Array.from({ length: S }, (M, T) => p[((v + $ * T) % S + S) % S].p));
  }
  return g;
}
function fa(e) {
  return As(e).map((t, n) => Is(e[n], t));
}
var Is = (e, { start: t, forward: n }) => Array.from({ length: e.length }, (r, o) => e[n ? (t + o) % e.length : ((t - o) % e.length + e.length) % e.length]);
function As(e, t = e.map(Ts)) {
  const n = t[0], r = [{ start: 0, forward: !0 }];
  let o = e[0], s = n.pos;
  for (let i = 1; i < e.length; i++) {
    const a = e[i], c = a.length;
    let f = t[i].pos;
    const u = $e(f, s);
    f = $e(f, Ne(n.axis, we(u, n.axis)));
    const l = $e(s, f);
    let h = 1 / 0, d = 0, m = !0;
    const g = (p) => {
      let w = 0;
      for (let x = 0; x < c; x++) w += Ve(o[x], Ce(a[p(x)], l));
      return w;
    };
    for (let p = 0; p < c; p++) {
      const w = g((v) => (p + v) % c);
      w < h && (h = w, d = p, m = !0);
      const x = g((v) => ((p - v) % c + c) % c);
      x < h && (h = x, d = p, m = !1);
    }
    const y = { start: d, forward: m };
    r.push(y), o = Is(a, y), s = f;
  }
  return r;
}
var Vr = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], Mr = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Ze = (e) => [e.x, e.y, e.z], gn = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return t > 1e-15 ? [e[0] / t, e[1] / t, e[2] / t] : null;
}, at = (e, ...t) => {
  const n = [e[0], e[1], e[2]];
  for (const [r, o] of t)
    n[0] += r * o[0], n[1] += r * o[1], n[2] += r * o[2];
  return n;
};
function Ns(e) {
  const t = e.bbox(), n = Math.max(1, t.diagonal), r = 1e-7 * n, o = { min: [1 / 0, 1 / 0, 1 / 0], max: [-1 / 0, -1 / 0, -1 / 0], tol: r };
  for (const s of e.vertices()) Ke(o, [s.x, s.y, s.z]);
  for (const s of e.edges({ seams: !0 })) ua(s, o);
  for (const s of e.faces()) pa(s, o);
  return Number.isFinite(o.min[0]) ? { min: o.min, max: o.max } : { min: [t.min.x, t.min.y, t.min.z], max: [t.max.x, t.max.y, t.max.z] };
}
function Ke(e, t) {
  for (let n = 0; n < 3; n++)
    t[n] < e.min[n] && (e.min[n] = t[n]), t[n] > e.max[n] && (e.max[n] = t[n]);
}
var En = (e, t) => t.some((n, r) => n < e.min[r] - e.tol || n > e.max[r] + e.tol), _s = (e, t) => t.some((n) => En(e, [n.x, n.y, n.z]));
function ua(e, t) {
  Ke(t, Ze(e.start)), Ke(t, Ze(e.end));
  const n = e.geomType;
  if (n === "line" || n === "circle" && ha(e, t)) return;
  let r = null;
  try {
    if (r = e.nurbs(), !_s(t, r.points)) return;
  } catch {
  }
  yo(n === "bspline" && r ? ma(r) : { t0: 0, t1: 1, spans: 1, at: (o) => Ze(e.pointAt(o)) }, t);
}
function ha(e, t) {
  const n = Ze(e.arcCenter), r = gn(Ze(e.normal)), o = e.radius;
  if (!r) return !1;
  for (const s of Vr) {
    const i = gn(at(s, [-Mr(s, r), r]));
    if (i)
      for (const a of [1, -1]) {
        const c = at(n, [a * o, i]);
        En(t, c) && (e.isClosed || e.distanceTo(c) <= t.tol) && Ke(t, c);
      }
  }
  return !0;
}
function yo(e, t) {
  const n = Math.min(1024, Math.max(64, 8 * e.spans)), r = (e.t1 - e.t0) / n, o = [], s = (i) => i === n ? e.t1 : e.t0 + i * r;
  for (let i = 0; i <= n; i++) {
    const a = e.at(s(i));
    o.push(a), Ke(t, a);
  }
  for (let i = 0; i < 3; i++) for (const a of [1, -1]) {
    let c = 0;
    for (let u = 1; u <= n; u++) a * o[u][i] > a * o[c][i] && (c = u);
    da((u) => {
      const l = e.at(u);
      return Ke(t, l), a * l[i];
    }, s(Math.max(0, c - 1)), s(Math.min(n, c + 1)));
  }
}
function da(e, t, n) {
  const r = (Math.sqrt(5) - 1) / 2, o = 1e-12 * Math.max(1, Math.abs(t), Math.abs(n));
  let s = n - r * (n - t), i = t + r * (n - t), a = e(s), c = e(i);
  for (let f = 0; f < 60 && n - t > o; f++)
    a < c ? (t = s, s = i, a = c, i = t + r * (n - t), c = e(i)) : (n = i, i = s, c = a, s = n - r * (n - t), a = e(s));
}
function ma(e) {
  const t = e.degree, n = e.knots, r = e.points.length - 1, o = e.weights, s = e.points.map((l, h) => {
    const d = o ? o[h] : 1;
    return [l.x * d, l.y * d, l.z * d, d];
  }), i = n[t], a = n[r + 1];
  let c = 0;
  for (let l = t; l <= r; l++) n[l + 1] > n[l] && c++;
  const f = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]), u = (l) => {
    l = Math.min(a, Math.max(i, l));
    let h = t;
    for (; h < r && n[h + 1] <= l; ) h++;
    for (let m = 0; m <= t; m++) for (let g = 0; g < 4; g++) f[m][g] = s[m + h - t][g];
    for (let m = 1; m <= t; m++) for (let g = t; g >= m; g--) {
      const y = n[g + h - t], p = n[g + 1 + h - m] - y, w = p > 0 ? (l - y) / p : 0;
      for (let x = 0; x < 4; x++) f[g][x] = (1 - w) * f[g - 1][x] + w * f[g][x];
    }
    const d = f[t];
    return [d[0] / d[3], d[1] / d[3], d[2] / d[3]];
  };
  return { t0: i, t1: a, spans: Math.max(1, c), at: u };
}
function pa(e, t) {
  const n = e.geomType;
  if (n === "plane" || n === "cylinder" || n === "cone" || n === "extrusion") return;
  const r = (o) => En(t, o) && e.distanceTo(o) <= t.tol;
  if (n === "sphere") return ga(e, t, r);
  if (!(n === "torus" && ya(e, t, r)) && !e.isPlanar) {
    try {
      const o = e.nurbs();
      if (o.degrees[0] === 1 || o.degrees[1] === 1 || !_s(t, o.points.flat())) return;
    } catch {
    }
    xa(e, t);
  }
}
function ga(e, t, n) {
  const r = Ze(e.axis.origin), o = e.radius;
  for (const s of Vr) for (const i of [1, -1]) {
    const a = at(r, [i * o, s]);
    n(a) && Ke(t, a);
  }
}
function ya(e, t, n) {
  const r = e.axis, o = Ze(r.origin), s = gn(Ze(r.direction)), i = e.majorRadius, a = e.radius;
  if (!s) return !1;
  for (const c of Vr) {
    const f = gn(at(c, [-Mr(c, s), s]));
    if (f && Math.abs(Mr(c, s)) < 1 - 1e-12)
      for (const u of [1, -1]) for (const l of [1, -1]) {
        const h = at(o, [u * i, f], [l * a, c]);
        n(h) && Ke(t, h);
      }
    else wa(o, s, i, a, t, n);
  }
  return !0;
}
function wa(e, t, n, r, o, s) {
  const i = gn(Math.abs(t[0]) < 0.9 ? at([1, 0, 0], [-t[0], t]) : at([0, 1, 0], [-t[1], t])), a = [t[1] * i[2] - t[2] * i[1], t[2] * i[0] - t[0] * i[2], t[0] * i[1] - t[1] * i[0]];
  for (const c of [1, -1])
    if (En(o, at(e, [c * r, t])))
      for (let f = 0; f < 72; f++) {
        const u = 2 * Math.PI * f / 72, l = at(e, [n * Math.cos(u), i], [n * Math.sin(u), a], [c * r, t]);
        if (s(l)) {
          Ke(o, l);
          break;
        }
      }
}
function xa(e, t) {
  const r = [];
  for (let o = 0; o <= 24; o++) for (let s = 0; s <= 24; s++) r.push({ u: o / 24, v: s / 24, p: Ze(e.positionAt(o / 24, s / 24)) });
  for (let o = 0; o < 3; o++) for (const s of [1, -1]) {
    const a = r.filter((f) => En(t, f.p)).sort((f, u) => s * u.p[o] - s * f.p[o]).find((f) => e.distanceTo(f.p) <= t.tol);
    if (!a) continue;
    Ke(t, a.p);
    const c = ba(e, a, o, s, 1 / 24);
    e.distanceTo(c) <= t.tol && Ke(t, c);
  }
}
function ba(e, t, n, r, o) {
  let { u: s, v: i } = t, a = r * t.p[n], c = t.p;
  for (let f = o; f > 1e-9; f /= 2)
    for (let u = !0, l = 0; u && l < 64; l++) {
      u = !1;
      for (const [h, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const m = Math.min(1, Math.max(0, s + h * f)), g = Math.min(1, Math.max(0, i + d * f)), y = Ze(e.positionAt(m, g));
        r * y[n] > a && (s = m, i = g, a = r * y[n], c = y, u = !0);
      }
    }
  return c;
}
var wo = 1024, dt = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], Fe = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Gn = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
function Ps(e) {
  const n = 1e-9 * Math.max(1, ...e.flatMap((s) => s.map(Math.abs))), r = Ma(e, n);
  if (r.length > wo) throw new O("unsupported", `Hull of ${r.length} distinct vertices exceeds the exact hull budget (${wo}).`);
  if (r.length < 4) throw new O("invalid-input", "A hull needs at least four non-coplanar points.");
  const o = va(r, n);
  return Ea(r, o, Math.min(n, 1e-9));
}
function Ma(e, t) {
  const n = Math.max(t * 4, 1e-300), r = /* @__PURE__ */ new Map(), o = [];
  for (const s of e) {
    const i = s.map((f) => Math.floor(f / n));
    let a = !1;
    for (let f = -1; f <= 1 && !a; f++) for (let u = -1; u <= 1 && !a; u++) for (let l = -1; l <= 1 && !a; l++)
      for (const h of r.get(`${i[0] + f},${i[1] + u},${i[2] + l}`) ?? []) if (Math.hypot(...dt(s, h)) <= t) {
        a = !0;
        break;
      }
    if (a) continue;
    const c = i.join(",");
    (r.get(c) ?? r.set(c, []).get(c)).push(s), o.push(s);
  }
  return o;
}
function xo(e, t, n, r) {
  const o = Gn(dt(e[n], e[t]), dt(e[r], e[t])), s = Math.hypot(...o), i = s > 0 ? [o[0] / s, o[1] / s, o[2] / s] : [0, 0, 0], a = [(e[t][0] + e[n][0] + e[r][0]) / 3, (e[t][1] + e[n][1] + e[r][1]) / 3, (e[t][2] + e[n][2] + e[r][2]) / 3];
  return { v: [t, n, r], n: i, d: Fe(i, a), area: s / 2, alive: !0 };
}
function va(e, t) {
  const n = e.length;
  let r = 0;
  for (let p = 1; p < n; p++) e[p][0] < e[r][0] && (r = p);
  let o = -1, s = -1;
  for (let p = 0; p < n; p++) {
    const w = Math.hypot(...dt(e[p], e[r]));
    w > s && (s = w, o = p);
  }
  let i = -1;
  s = -1;
  const a = dt(e[o], e[r]);
  for (let p = 0; p < n; p++) {
    const w = Math.hypot(...Gn(a, dt(e[p], e[r])));
    w > s && (s = w, i = p);
  }
  if (!(s > t * Math.hypot(...a))) throw new O("invalid-input", "The hull is flat (all points collinear).");
  const c = xo(e, r, o, i);
  let f = -1;
  s = -1;
  for (let p = 0; p < n; p++) {
    const w = Math.abs(Fe(c.n, e[p]) - c.d);
    w > s && (s = w, f = p);
  }
  if (!(s > t)) throw new O("invalid-input", "The hull is flat (all points coplanar).");
  const u = [], l = /* @__PURE__ */ new Map(), h = (p, w, x) => {
    const v = xo(e, p, w, x), b = u.length;
    return u.push(v), l.set(p * n + w, b), l.set(w * n + x, b), l.set(x * n + p, b), b;
  }, d = (p) => {
    const w = u[p];
    w.alive = !1;
    const [x, v, b] = w.v;
    for (const S of [x * n + v, v * n + b, b * n + x]) l.get(S) === p && l.delete(S);
  };
  Fe(c.n, e[f]) - c.d > 0 ? (h(r, i, o), h(r, o, f), h(o, i, f), h(i, r, f)) : (h(r, o, i), h(r, f, o), h(o, f, i), h(i, f, r));
  const m = /* @__PURE__ */ new Set([r, o, i, f]), g = e.reduce((p, w) => [p[0] + w[0] / n, p[1] + w[1] / n, p[2] + w[2] / n], [0, 0, 0]), y = [...e.keys()].filter((p) => !m.has(p)).sort((p, w) => Math.hypot(...dt(e[w], g)) - Math.hypot(...dt(e[p], g)));
  for (const p of y) {
    const w = e[p];
    let x = -1, v = t;
    for (let M = 0; M < u.length; M++) {
      const T = u[M];
      if (!T.alive) continue;
      const I = Fe(T.n, w) - T.d;
      I > v && (v = I, x = M);
    }
    if (x < 0) continue;
    const b = /* @__PURE__ */ new Set([x]), S = [x];
    for (; S.length; ) {
      const M = S.pop(), [T, I, _] = u[M].v;
      for (const [C, z] of [[T, I], [I, _], [_, T]]) {
        const L = l.get(z * n + C);
        L === void 0 || b.has(L) || Fe(u[L].n, w) - u[L].d > t && (b.add(L), S.push(L));
      }
    }
    const $ = [];
    for (const M of b) {
      const [T, I, _] = u[M].v;
      for (const [C, z] of [[T, I], [I, _], [_, T]]) {
        const L = l.get(z * n + C);
        (L === void 0 || !b.has(L)) && $.push([C, z]);
      }
    }
    for (const M of b) d(M);
    for (const [M, T] of $) h(M, T, p);
  }
  return u.filter((p) => p.alive);
}
function Ea(e, t, n) {
  const r = e.length, o = /* @__PURE__ */ new Map();
  t.forEach((h, d) => {
    const [m, g, y] = h.v;
    o.set(m * r + g, d), o.set(g * r + y, d), o.set(y * r + m, d);
  });
  const s = new Array(t.length).fill(-1), i = [], a = [...t.keys()].sort((h, d) => t[d].area - t[h].area);
  for (const h of a) {
    if (s[h] >= 0) continue;
    const { n: d, d: m } = t[h], g = i.length, y = [h];
    s[h] = g;
    for (let w = 0; w < y.length; w++) {
      const [x, v, b] = t[y[w]].v;
      for (const [S, $] of [[x, v], [v, b], [b, x]]) {
        const M = o.get($ * r + S);
        if (M === void 0 || s[M] >= 0) continue;
        const T = t[M];
        Fe(T.n, d) < 1 - 1e-6 || T.v.some((I) => Math.abs(Fe(d, e[I]) - m) > n) || (s[M] = g, y.push(M));
      }
    }
    const p = y.length > 1 ? Sa(y.map((w) => t[w].v), r) : t[h].v.slice();
    if (p) i.push(p);
    else {
      s[h] = g, i.push(t[h].v.slice());
      for (const w of y.slice(1))
        s[w] = i.length, i.push(t[w].v.slice());
    }
  }
  const c = /* @__PURE__ */ new Map();
  for (const h of i) for (const d of h) c.set(d, (c.get(d) ?? 0) + 1);
  const f = i.map((h) => {
    const d = h.filter((m) => (c.get(m) ?? 0) > 2);
    return d.length >= 3 ? d : h;
  }), u = [...new Set(f.flat())].sort((h, d) => h - d), l = new Map(u.map((h, d) => [h, d]));
  return { points: u.map((h) => e[h]), faces: f.map((h) => h.map((d) => l.get(d))) };
}
function Sa(e, t) {
  const n = /* @__PURE__ */ new Set();
  for (const [i, a, c] of e) for (const [f, u] of [[i, a], [a, c], [c, i]]) n.add(f * t + u);
  const r = /* @__PURE__ */ new Map();
  for (const i of n) {
    const a = Math.floor(i / t), c = i % t;
    if (!n.has(c * t + a)) {
      if (r.has(a)) return null;
      r.set(a, c);
    }
  }
  const o = r.keys().next().value, s = [o];
  for (let i = r.get(o); i !== o; i = r.get(i)) {
    if (i === void 0 || s.length > r.size) return null;
    s.push(i);
  }
  return s.length === r.size ? s : null;
}
function $a(e, t, n = 1e-9) {
  const r = [];
  for (const o of t) {
    const s = Ta(e, o);
    if (o.length === 3 || !s) {
      r.push([...o]);
      continue;
    }
    const i = o.reduce((a, c) => a + Fe(s, e[c]), 0) / o.length;
    if (o.every((a) => Math.abs(Fe(s, e[a]) - i) <= n)) {
      r.push([...o]);
      continue;
    }
    r.push(...Ia(e, o, s));
  }
  return r;
}
function Ta(e, t) {
  const n = [0, 0, 0];
  for (let o = 0; o < t.length; o++) {
    const s = e[t[o]], i = e[t[(o + 1) % t.length]];
    n[0] += (s[1] - i[1]) * (s[2] + i[2]), n[1] += (s[2] - i[2]) * (s[0] + i[0]), n[2] += (s[0] - i[0]) * (s[1] + i[1]);
  }
  const r = Math.hypot(...n);
  return r > 0 ? [n[0] / r, n[1] / r, n[2] / r] : null;
}
function Ia(e, t, n) {
  const r = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], o = Gn(n, r), s = Math.hypot(...o), i = [o[0] / s, o[1] / s, o[2] / s], a = Gn(n, i), c = new Map(t.map((m) => [m, [Fe(e[m], i), Fe(e[m], a)]])), f = (m, g, y) => {
    const [p, w] = c.get(m), [x, v] = c.get(g), [b, S] = c.get(y);
    return (x - p) * (S - w) - (v - w) * (b - p);
  }, u = (m, g, y, p) => f(g, y, m) >= 0 && f(y, p, m) >= 0 && f(p, g, m) >= 0, l = [...t], h = [];
  let d = 0;
  for (; l.length > 3 && d++ < 10 * t.length * t.length; ) {
    let m = !1;
    for (let g = 0; g < l.length; g++) {
      const y = l[(g + l.length - 1) % l.length], p = l[g], w = l[(g + 1) % l.length];
      if (!(f(y, p, w) <= 0) && !l.some((x) => x !== y && x !== p && x !== w && u(x, y, p, w))) {
        h.push([y, p, w]), l.splice(g, 1), m = !0;
        break;
      }
    }
    if (!m) break;
  }
  if (l.length > 3)
    for (let m = 1; m + 1 < l.length; m++) h.push([l[0], l[m], l[m + 1]]);
  else h.push(l);
  return h;
}
function Aa(e, t) {
  const n = Math.max(1, ...e.flatMap((o) => o.map(Math.abs))), r = 1e-9 * n;
  for (const o of t) {
    const s = [0, 0, 0];
    for (let f = 0; f < o.length; f++) {
      const u = e[o[f]], l = e[o[(f + 1) % o.length]];
      s[0] += (u[1] - l[1]) * (u[2] + l[2]), s[1] += (u[2] - l[2]) * (u[0] + l[0]), s[2] += (u[0] - l[0]) * (u[1] + l[1]);
    }
    const i = Math.hypot(...s);
    if (!(i > 0)) return !1;
    const a = [s[0] / i, s[1] / i, s[2] / i], c = Fe(a, e[o[0]]);
    if (o.some((f) => Math.abs(Fe(a, e[f]) - c) > r) || e.some((f) => Fe(a, f) - c > r)) return !1;
  }
  return !0;
}
var st = (e) => [e.x, e.y, e.z], bo = (e) => e._identity(), Mo = 48;
function Na(e) {
  const t = e.degree, n = e.knots, r = e.points.length - 1, o = e.weights, s = e.points.map((f, u) => {
    const l = o ? o[u] : 1;
    return [f.x * l, f.y * l, f.z * l, l];
  }), i = n[t], a = n[r + 1], c = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]);
  return (f) => {
    const u = Math.min(a, Math.max(i, i + f * (a - i)));
    let l = t;
    for (; l < r && n[l + 1] <= u; ) l++;
    for (let d = 0; d <= t; d++) for (let m = 0; m < 4; m++) c[d][m] = s[d + l - t][m];
    for (let d = 1; d <= t; d++) for (let m = t; m >= d; m--) {
      const g = n[m + l - t], y = n[m + 1 + l - d] - g, p = y > 0 ? (u - g) / y : 0;
      for (let w = 0; w < 4; w++) c[m][w] = (1 - p) * c[m - 1][w] + p * c[m][w];
    }
    const h = c[t];
    return [h[0] / h[3], h[1] / h[3], h[2] / h[3]];
  };
}
function _a(e, t) {
  const n = st(e.start), r = st(e.end);
  if (t === "line") return [n, r];
  let o = (a) => st(e.pointAt(a)), s = 16;
  if (t === "circle") {
    const a = e.length / (2 * Math.PI * Math.max(e.radius, 1e-12));
    s = Math.max(4, Math.min(Mo, Math.ceil(48 * a)));
  } else if (t === "bspline")
    try {
      const a = e.nurbs(), c = Na(a), f = c(0), u = (l, h) => Math.hypot(l[0] - h[0], l[1] - h[1], l[2] - h[2]);
      o = u(f, n) <= u(f, r) ? c : (l) => c(1 - l), s = Math.max(8, Math.min(Mo, 4 * (a.points.length - a.degree)));
    } catch {
    }
  const i = [n];
  for (let a = 1; a < s; a++) i.push(o(a / s));
  return i.push(r), i;
}
function Os(e) {
  const t = [...e.faces()], n = /* @__PURE__ */ new Map(), r = t.map((s, i) => {
    n.set(bo(s), i);
    const a = s.geomType, c = s.interiorPoint(), f = { index: i, name: s.name, surface: a, area: s.area, point: st(c), normal: st(s.normalAt(c)) };
    if (a === "cylinder" || a === "cone" || a === "sphere" || a === "torus") {
      const u = s.axis;
      return { ...f, radius: s.radius, axis: { origin: st(u.origin), direction: st(u.direction) } };
    }
    return f;
  }), o = [...e.edges()].map((s, i) => {
    const a = s.geomType, c = _a(s, a), f = [...s.faces()].map((l) => n.get(bo(l))).filter((l) => l !== void 0), u = { index: i, curve: a, faces: f, length: s.length, closed: s.isClosed, points: c };
    return a === "circle" ? { ...u, radius: s.radius, center: st(s.arcCenter), axis: st(s.normal) } : u;
  });
  return { faces: r, edges: o };
}
function Pa(e, t) {
  const n = [...e.faces()];
  if (t.length !== n.length) throw new RangeError(`nameFaces: ${t.length} names for ${n.length} faces.`);
  const r = t.flatMap((s, i) => s === null ? [] : [i]);
  return r.length ? e._withFaceAttrs("named", r.map((s) => n[s]), null, r.map((s) => t[s])) : e;
}
function Xr(e, t) {
  const n = [...e.edges()];
  if (!t.length) throw new RangeError("Select at least one edge.");
  if (new Set(t).size !== t.length) throw new RangeError("Each edge may be selected once.");
  return t.map((r) => {
    if (!Number.isInteger(r) || r < 0 || r >= n.length) throw new RangeError(`Edge index ${r} is not an edge of this solid (it has ${n.length}).`);
    return n[r];
  });
}
var vo = 1e-6;
function Cs(e, t, n, r) {
  const [o, s] = r;
  return o || s ? e.Spline([t, ...n], { tangents: [o ?? null, s ?? null] }) : e.Spline(t, ...n);
}
function vr(e, t, n, r) {
  (!Number.isInteger(r) || r < 1 || r > 32) && P(`${e}: the degree must be a whole number from 1 to 32.`), (!Array.isArray(t) || t.length !== n + r + 1) && P(`${e}: ${n} control points of degree ${r} need ${n + r + 1} knots.`), W(`${e} knots`, ...t), t.some((o, s) => s > 0 && o < t[s - 1]) && P(`${e}: the knots must not decrease.`);
}
function Rs(e, t, n) {
  const r = n.points.map((c) => Le("NURBS point", c));
  vr("A NURBS curve", n.knots, r.length, n.degree), n.weights && (n.weights.length !== r.length && P("A NURBS curve needs one weight per control point."), re("NURBS weights", ...n.weights));
  const o = e.Edge.fromNurbs({ degree: n.degree, knots: [...n.knots], points: r.map(J), weights: n.weights ? [...n.weights] : null }), s = o.pointAt(0), i = o.pointAt(1), a = r.at(-1);
  return Math.hypot(s.x - t[0], s.y - t[1], s.z - t[2]) > vo && P("A NURBS curve must start where the path before it ends."), Math.hypot(i.x - a[0], i.y - a[1], i.z - a[2]) > vo && P("A NURBS curve must end at its last control point (repeat the end knots degree + 1 times)."), o;
}
function Oa(e, t, n) {
  if (n.kind === "line") {
    const r = J(Le("Curve point", n.to));
    return { edge: e.Line(t, r), to: r };
  }
  if (n.kind === "arc") {
    const r = J(Le("Curve point", n.to));
    return { edge: e.ThreePointArc(t, J(Le("Arc point", n.via)), r), to: r };
  }
  if (n.kind === "spline") {
    (!Array.isArray(n.through) || !n.through.length) && P("A spline needs at least one point.");
    const r = n.through.map((s) => J(Le("Spline point", s))), o = [n.startTangent, n.endTangent].map((s) => s && ct("Spline tangent", s));
    return { edge: Cs(e, t, r, o), to: r.at(-1) };
  }
  return n.kind === "nurbs" ? (n.curve?.points?.length || P("A NURBS curve needs control points."), { edge: Rs(e, t, n.curve), to: J(n.curve.points.at(-1)) }) : P(`Unknown curve segment kind '${n.kind}'.`);
}
function Ca(e, t) {
  (!Array.isArray(t.segments) || !t.segments.length) && P("A curve needs at least one segment.");
  let n = J(Le("Curve start", t.start));
  return t.segments.map((r) => {
    const { edge: o, to: s } = Oa(e, n, r);
    return n = s, o;
  });
}
var Ra = (e) => !!e && typeof e == "object" && "edgeIndices" in e;
function Fs(e, t) {
  if ((!t || typeof t != "object") && P("A curve is { start, segments } or { body, edgeIndices }."), !Ra(t)) return Ca(e, t);
  try {
    return Xr(Gr(t.body), t.edgeIndices);
  } catch (n) {
    if (n instanceof RangeError) return P(n.message);
    throw n;
  }
}
function Er(e, t) {
  const n = Fs(e, t);
  return n.length === 1 ? n[0] : new e.Wire(n);
}
function Fa(e) {
  if (e === void 0) return null;
  if (!Array.isArray(e) || e.length < 2) return P("The sweep scale must be [start, end] or [fraction, scale] pairs.");
  if (!Array.isArray(e[0]))
    return e.length !== 2 && P("The sweep scale must be [start, end] or [fraction, scale] pairs."), re("Sweep scale", ...e), [...e];
  const t = e;
  for (const [n, r] of t)
    W("Sweep scale fraction", n), (n < 0 || n > 1) && P("Sweep scale fractions run from 0 to 1."), re("Sweep scale", r);
  return t.some(([n], r) => r > 0 && n <= t[r - 1][0]) && P("Sweep scale fractions must increase."), t.map(([n, r]) => [n, r]);
}
function Da(e) {
  const { up: t, twist: n, anchor: r, orient: o, corners: s } = e, i = {};
  t === "fixed" ? i.translational = !0 : t === "frenet" ? i.up = "frenet" : t !== void 0 && (i.up = ct("Sweep up direction", t)), n !== void 0 && (W("Sweep twist", n), i.twist = n);
  const a = Fa(e.scale);
  return a && (i.scale = a), r === "origin" ? i.anchor = [0, 0, 0] : r === "centre" ? i.anchor = "center" : r !== void 0 && ((!Array.isArray(r) || r.length !== 2) && P("The sweep anchor must be 'centre', 'origin' or a 2D point."), W("Sweep anchor", ...r), i.anchor = [r[0], r[1], 0]), o !== void 0 && (i.orient = o), s !== void 0 && s !== "mitre" && s !== "pieces" && P("Sweep corners must be 'mitre' or 'pieces'."), s !== void 0 && (i.sharpCorners = s === "mitre"), i;
}
var Eo = (e) => Array.isArray(e);
function ka({ sm: e, solid: t }, n, r, o) {
  if (Eo(r)) {
    r.length < 2 && P("A sweep rail needs at least two points.");
    for (const i of r) W("Sweep rail points", ...i);
  } else (!r || typeof r != "object") && P("A sweep rail is a list of points or { start, segments }.");
  const s = Da(o);
  return F("sweep", () => e.scope(() => {
    const i = Eo(r) ? r.length === 2 ? e.Line(J(r[0]), J(r[1])) : e.Polyline(r.map(J)) : Er(e, r);
    return t("sweep", e.sweep(me(n), i, s));
  }));
}
function za(e) {
  const t = e.length;
  if (t < 4) return null;
  let n = 1;
  for (const o of e) n = Math.max(n, Math.abs(o[0]), Math.abs(o[1]));
  const r = Ua(e, 1e-9 * n);
  for (let o = 0; o < t; o++) {
    for (let s = o + 2; s < t; s++) {
      const i = o === 0 && s === t - 1 ? null : r.edgesCross(o, s);
      if (i) return { edges: [o, s], at: i };
    }
    for (let s = 0; s < t; s++) if (r.passesThrough(o, s)) return { edges: [o, (s - 1 + t) % t], at: [e[s][0], e[s][1]] };
  }
  return null;
}
function Ua(e, t) {
  const n = e.length, r = (a) => e[(a % n + n) % n], o = (a, c, f) => {
    const u = Math.hypot(c[0] - a[0], c[1] - a[1]), l = u <= t ? 0 : ((c[0] - a[0]) * (f[1] - a[1]) - (c[1] - a[1]) * (f[0] - a[0])) / u;
    return Math.abs(l) <= t ? 0 : Math.sign(l);
  }, s = (a, c, f) => {
    const u = Math.hypot(c[0] - a[0], c[1] - a[1]), l = ((f[0] - a[0]) * (c[0] - a[0]) + (f[1] - a[1]) * (c[1] - a[1])) / u;
    return l > t && l < u - t;
  }, i = (a, c, f, u) => {
    for (let l = 1; l < n; l++) {
      const h = o(a, c, r(f + u * l));
      if (h) return h;
    }
    return 0;
  };
  return {
    /** Where edges i and j cross in their interiors, or null. */
    edgesCross(a, c) {
      const f = r(a), u = r(a + 1), l = r(c), h = r(c + 1);
      if (o(f, u, l) * o(f, u, h) >= 0 || o(l, h, f) * o(l, h, u) >= 0) return null;
      const d = (u[0] - f[0]) * (h[1] - l[1]) - (u[1] - f[1]) * (h[0] - l[0]), m = ((l[0] - f[0]) * (h[1] - l[1]) - (l[1] - f[1]) * (h[0] - l[0])) / d;
      return [f[0] + m * (u[0] - f[0]), f[1] + m * (u[1] - f[1])];
    },
    /** Whether vertex k lies inside edge i and the outline passes there from one side to the other. */
    passesThrough(a, c) {
      if (c === a || c === (a + 1) % n) return !1;
      const f = r(a), u = r(a + 1), l = r(c);
      return o(f, u, l) !== 0 || !s(f, u, l) ? !1 : i(f, u, c, -1) * i(f, u, c, 1) < 0;
    }
  };
}
var Ie = (e) => [e[0], e[1], 0];
function La(e, t) {
  return e.kind === "spline" ? t("Spline point", e.through.at(-1) ?? P("A spline needs at least one point.")) : e.kind === "nurbs" ? t("NURBS point", e.points?.at(-1) ?? P("A NURBS curve needs control points.")) : t("Path point", e.to);
}
function Ba(e, t, n) {
  let r = t;
  const o = [], s = (i, a) => ((!Array.isArray(a) || a.length !== 2) && P(`${i} must be a 2D point.`), W(i, a[0], a[1]), a);
  for (const i of n) {
    const a = La(i, s);
    i.kind === "line" ? o.push(e.Line(Ie(r), Ie(a))) : i.kind === "arc" ? o.push(e.ThreePointArc(Ie(r), Ie(s("Arc point", i.via)), Ie(a))) : i.kind === "radiusArc" ? (W("Arc radius", i.radius), o.push(e.RadiusArc(Ie(r), Ie(a), i.radius))) : i.kind === "sagittaArc" ? (W("Arc sagitta", i.sagitta), o.push(e.SagittaArc(Ie(r), Ie(a), i.sagitta))) : i.kind === "spline" ? o.push(Cs(e, Ie(r), i.through.map((c) => Ie(s("Spline point", c))), [i.startTangent, i.endTangent].map((c) => c && Ie(s("Spline tangent", c))))) : i.kind === "nurbs" ? o.push(Rs(e, Ie(r), { ...i, points: i.points.map((c) => Ie(s("NURBS point", c))) })) : P(`Unknown path segment kind '${i.kind}'.`), r = a;
  }
  return Math.hypot(r[0] - t[0], r[1] - t[1]) > 1e-9 && o.push(e.Line(Ie(r), Ie(t))), o;
}
function So(e, t) {
  const n = za(t);
  if (!n) return;
  const [r, o] = n.at.map((s) => +s.toPrecision(6));
  P(`The ${e} crosses itself at (${r}, ${o}), so it bounds no region. Reorder its points so no edges cross, or give each region its own contour.`);
}
function Ga(e) {
  const t = [];
  for (const n of e) {
    const r = n.pointAt(0), o = n.pointAt(1), i = Math.abs(n.length - Math.hypot(o.x - r.x, o.y - r.y)) <= 1e-9 * Math.max(1, n.length) ? 1 : 32;
    for (let a = 0; a < i; a++) {
      const c = a ? n.pointAt(a / i) : r;
      t.push([c.x, c.y]);
    }
  }
  return t;
}
function ja(e) {
  return {
    polygon(t) {
      (!Array.isArray(t) || !t.length) && P("A polygon profile needs at least one contour.");
      for (const n of t) {
        (!Array.isArray(n) || n.length < 3) && P("Each polygon contour needs at least three points.");
        for (const r of n) W("Polygon points", r[0], r[1]);
        So("polygon contour", n);
      }
      return F("Polygon", () => {
        const n = t.map((o) => e.Polygon(o.map((s) => [s[0], s[1]]))).sort((o, s) => s.area - o.area), r = t.length === 1 ? t[0].filter((o, s, i) => s < i.length - 1 || o[0] !== i[0][0] || o[1] !== i[0][1]) : void 0;
        return _e(n.length === 1 ? n[0] : e.xor(n[0], ...n.slice(1)), void 0, r?.map((o) => [o[0], o[1], 0]));
      });
    },
    circle(t) {
      return re("Circle radius", t), F("Circle", () => _e(e.Circle(t)));
    },
    rectangle(t, n, r) {
      return re("Rectangle size", t, n), F("Rectangle", () => _e(r ? e.Rectangle(t, n) : e.Rectangle(t, n, { align: "min" })));
    },
    roundedRectangle(t, n, r) {
      return re("Rounded rectangle size and radius", t, n, r), r >= Math.min(t, n) / 2 && P("The corner radius must be below half the short side."), F("RoundedRectangle", () => _e(e.RoundedRectangle(t, n, r)));
    },
    path(t, n) {
      return (!Array.isArray(n) || !n.length) && P("A path profile needs at least one segment."), W("Path start", ...Array.isArray(t) ? t : [NaN]), F("path", () => {
        const r = Ba(e, t, n), o = Ga(r);
        So("path outline", o);
        const s = o.length === r.length ? o.map(([i, a]) => [i, a, 0]) : void 0;
        return _e(e.makeFace(new e.Wire(r)), new e.Wire(r), s);
      });
    },
    text(t, n) {
      (typeof t != "string" || !t.length) && P("Text must be a non-empty string."), re("Text size", n);
      try {
        return _e(e.Text(t, n));
      } catch (r) {
        if (r instanceof e.FontError) throw new O("unsupported", `Text needs a font, and this package ships none (the upstream default font is left out): ${r.message}`, { cause: r });
        return F("Text", () => {
          throw r;
        });
      }
    },
    union: (t, ...n) => F("fuse (2D)", () => _e(n.length ? e.fuse(me(t), ...n.map(me)) : me(t))),
    subtract: (t, ...n) => F("cut (2D)", () => _e(n.length ? e.cut(me(t), ...n.map(me)) : me(t))),
    intersect: (t, ...n) => F("intersect (2D)", () => _e(n.length ? e.intersect(me(t), ...n.map(me)) : me(t))),
    hull: (...t) => (t.length || P("A hull needs at least one profile."), F("Hull (2D)", () => _e(e.Hull(...t.map(me))))),
    translate: (t, [n, r]) => (W("Profile offset", n, r), F("translate (2D)", () => _e(me(t).translate([n, r, 0])))),
    rotate: (t, n) => (W("Profile angle", n), F("rotate (2D)", () => _e(me(t).rotate(e.Axis.Z, n)))),
    scale: (t, [n, r]) => (W("Profile scale", n, r), (n === 0 || r === 0) && P("A zero profile scale flattens the profile."), F("scale (2D)", () => _e(me(t).scale([n, r, 1])))),
    offset: (t, n, r) => (W("Profile offset distance", n), F("offset (2D)", () => _e(e.offset(me(t), n, { corners: r ? "round" : "sharp" })))),
    bounds: (t) => {
      const n = me(t).bbox();
      return { min: [n.min.x, n.min.y], max: [n.max.x, n.max.y] };
    },
    area: (t) => F("area (2D)", () => me(t).area)
  };
}
var en = (e) => [e.x, e.y, e.z], jn = 1e5;
function Ds(e, t, n) {
  return !Array.isArray(t) || t.length < n || t.some((r) => !Array.isArray(r) || r.length !== t[0].length) || t[0].length < n ? P(`${e} needs at least ${n} x ${n} points, in rows of equal length.`) : (t.length * t[0].length > jn && P(`${e} takes at most ${jn.toLocaleString("en")} points.`), t.map((r) => r.map((o) => J(Le(`${e} points`, o)))));
}
function Va({ sm: e, sheet: t }) {
  return {
    grid: (n, r = {}) => {
      const o = Ds("A surface grid", n, 4);
      return F("surface", () => t("surface", e.surface(o, { interpolate: r.interpolate ?? !0 })));
    },
    fitPoints: (n, r = {}) => {
      (!Array.isArray(n) || n.length < 4 || n.length > jn) && P(`A point cloud needs from 4 to ${jn.toLocaleString("en")} points.`);
      const o = n.map((i) => J(Le("Cloud points", i))), s = Xa(r);
      return F("surface", () => {
        const [i, a] = e.surface(o, { ...s, report: !0 }), c = { maxDistance: a.maxDistance, rmsDistance: a.rmsDistance, distances: [...a.distances] };
        return { sheet: t("surface", i), report: c };
      });
    },
    nurbs: (n) => {
      const r = Ha(n);
      return F("nurbsSurface", () => t("nurbsSurface", e.Shell.fromNurbs(r)));
    },
    ruled: (n, r) => F("ruled", () => e.scope(() => t("ruled", e.ruled(Er(e, n), Er(e, r))))),
    fill: (n, r = {}) => {
      (!Array.isArray(n) || !n.length) && P("A fill needs the curves around it.");
      const o = r.tangent ?? n.every((s) => "edgeIndices" in s);
      return F("fill", () => e.scope(() => t("fill", e.fill(n.flatMap((s) => Fs(e, s)), { tangent: o }))));
    },
    facesOf: (n, r) => F("stitch", () => {
      const o = Zn(Gr(n), r), s = e.stitch(...o);
      return s instanceof e.Part && P("These faces close around a volume: they are a solid, not a sheet."), t("stitch", s);
    })
  };
}
function Xa({ controls: e, smoothing: t }) {
  const n = e === void 0 ? [] : typeof e == "number" ? [e] : [...e];
  return (n.some((r) => !Number.isInteger(r) || r < 4 || r > 64) || n.length > 2) && P("A fitted surface takes from 4 to 64 control points each way."), t !== void 0 && !(t >= 0 && t <= 1) && P("The smoothing must lie between 0 and 1."), { ...e === void 0 ? {} : { controls: typeof e == "number" ? e : [e[0], e[1]] }, ...t === void 0 ? {} : { smoothing: t } };
}
function Ha(e) {
  if (!e || !Array.isArray(e.degrees) || !Array.isArray(e.knots)) return P("NURBS surface data is { degrees, knots, points, weights }.");
  const t = Ds("A NURBS surface", e.points, 2), [n, r] = e.degrees;
  vr("A NURBS surface along u", e.knots[0], t.length, n), vr("A NURBS surface along v", e.knots[1], t[0].length, r);
  const o = e.weights ?? null;
  if (o) {
    (o.length !== t.length || o.some((s) => s.length !== t[0].length)) && P("A NURBS surface needs one weight per control point, in the same rows.");
    for (const s of o) re("NURBS weights", ...s);
  }
  return { degrees: [n, r], knots: [[...e.knots[0]], [...e.knots[1]]], points: t, weights: o?.map((s) => [...s]) ?? null };
}
function Ka({ sm: e, sheet: t, solid: n }) {
  return {
    stitch: (r, o = {}) => ((!Array.isArray(r) || !r.length) && P("Stitching needs at least one sheet."), o.tolerance !== void 0 && re("Stitch tolerance", o.tolerance), F("stitch", () => {
      const [s, i] = e.stitch(...r.map(Ae), { tolerance: o.tolerance ?? null, report: !0 }), a = { sewnEdges: i.sewnEdges, openEdges: i.openEdges, maxGap: i.maxGap, turnedFaces: i.turnedFaces, tolerance: i.tolerance };
      return s instanceof e.Part ? { kind: "solid", solid: Ye(s), report: a } : { kind: "sheet", sheet: t("stitch", s), report: a };
    })),
    fillet: (r, o, s, i = {}) => {
      re("Surface fillet radius", s);
      const { radius2: a, shape: c = "round", sides: f = [1, 1], trim: u = !1 } = i;
      return c !== "round" && c !== "chamfer" && P("A surface fillet's shape must be 'round' or 'chamfer'."), a !== void 0 && (re("Surface fillet radius2", a), c !== "chamfer" && P("Only a chamfer takes a second distance.")), (!Array.isArray(f) || f.length !== 2 || f.some((l) => l !== 1 && l !== -1)) && P("The sides of a surface fillet are 1 or -1, one per face."), F("surfaceFillet", () => t("surfaceFillet", e.surfaceFillet(Ae(r), Ae(o), s, { radius2: a ?? null, shape: c, sides: [f[0], f[1]], trim: u })));
    },
    thicken: (r, o, s = {}) => (W("Sheet thickness", o), o === 0 && P("The sheet thickness must not be 0."), F("thicken", () => n("thicken", e.thicken(Ae(r), o, { both: s.both ?? !1 })))),
    split: (r, o) => F("split", () => {
      const [s, i] = e.split(H(r), Ae(o), "both");
      return [n("split", s), n("split", i)];
    }),
    trim: (r, o, s) => (s !== "outside" && s !== "inside" && P("Trim keeps the part 'outside' or 'inside' the solid."), F("trim", () => {
      const i = Ae(r), a = H(o), c = s === "outside" ? e.cut(i, a) : e.intersect(i, a);
      return [...c.faces()].length || P(`Nothing of the sheet lies ${s} the solid.`), t("trim", c);
    }))
  };
}
function Wa({ sm: e }) {
  return {
    translate: (t, n) => (W("Translation", ...n), F("translate", () => rn(Ae(t).translate(J(n))))),
    rotate: (t, n, r, o = [0, 0, 0]) => {
      const s = ct("Rotation axis", n);
      return W("Rotation angle and pivot", r, ...o), F("rotate", () => rn(Ae(t).rotate(new e.Axis(J(o), s), r)));
    },
    mirror: (t, n, r = [0, 0, 0]) => {
      const o = ct("Mirror normal", n);
      return W("Mirror origin", ...r), F("mirror", () => rn(Ae(t).mirror(new e.Plane(J(r), void 0, o))));
    },
    scale: (t, n) => (W("Scale factors", ...n), n.some((r) => r === 0) && P("A zero scale factor flattens the sheet."), F("scale", () => rn(Ae(t).scale(J(n), [0, 0, 0]))))
  };
}
function qa({ sm: e }, t) {
  const n = (r, o) => Zn(Gr(r), [o])[0];
  return {
    area: (r) => F("area", () => Ae(r).area),
    // The box takes its points from faces, edges and vertices, which a sheet has as a solid does.
    bbox: (r) => F("bbox", () => Ns(Ae(r))),
    problems: (r) => F("check", () => Ae(r).check().map((o) => o.message)),
    topology: (r) => F("topology", () => e.scope(() => Os(Ae(r)))),
    tessellate: (r, o = {}) => {
      const { tolerance: s, angle: i } = t(o);
      return F("mesh", () => e.scope(() => {
        const a = Ae(r).mesh(s, i), c = Float64Array.from(a.vertices), f = Uint32Array.from(a.triangles);
        return { positions: c, normals: Ss(c, f), indices: f };
      }));
    },
    exportStep: (r, o = {}) => {
      const s = o.name ?? "sheet";
      return (typeof s != "string" || !s || s.length > 1e3) && P("The sheet name must have 1 to 1,000 characters."), F("toStep", () => e.toStep(Ae(r), { name: s }));
    },
    nurbsOf: (r, o) => F("nurbs", () => {
      const s = n(r, o).nurbs();
      return { degrees: [s.degrees[0], s.degrees[1]], knots: [[...s.knots[0]], [...s.knots[1]]], points: s.points.map((i) => i.map(en)), weights: s.weights?.map((i) => [...i]) ?? null };
    }),
    curvatureAt: (r, o, s) => {
      const i = s === void 0 ? null : J(Le("Curvature point", s));
      return F("curvatureAt", () => {
        const a = n(r, o).curvatureAt(i);
        return { k1: a.k1, k2: a.k2, direction1: en(a.dir1), direction2: en(a.dir2), normal: en(a.normal), point: en(a.point), mean: a.mean, gaussian: a.gaussian };
      });
    }
  };
}
function Ya(e, t) {
  return { ...Va(e), ...Ka(e), ...Wa(e), ...qa(e, t) };
}
var yn = (e) => [e.x, e.y, e.z], Za = 0.44, $o = 0.11, Ja = (e, t) => Math.min(0.5, Math.max(0, (0.65 + 0.5 * Math.log10(e / t)) / 2));
function sn(e) {
  return (typeof e != "number" || !(e >= 0 && e <= 1)) && P(`A K-factor lies between 0 and 1 (got ${String(e)}).`), e;
}
function ks(e) {
  if (e === void 0) return null;
  if (typeof e == "number") return sn(e);
  if (e === "din6935") return e;
  if (Array.isArray(e)) {
    const n = e;
    (!n.length || n.some((r) => !Array.isArray(r) || r.length !== 2)) && P("A K-factor table holds [radius / thickness, k] pairs.");
    for (const [r, o] of n)
      re("K-factor table ratios", r), sn(o);
    return n.map(([r, o]) => [r, o]);
  }
  const t = e?.byRadius;
  return !t || typeof t != "object" ? P("The K-factor must be a number, 'din6935', [radius / thickness, k] pairs or { byRadius }.") : new Map(Object.entries(t).map(([n, r]) => (re("K-factor radii", Number(n)), [Number(n), sn(r)])));
}
var To = (e) => e === void 0 ? {} : { kFactor: sn(e) };
function Io(e) {
  W("Bend radius", e), e < $o && P(`The inside bend radius must be at least ${$o} mm.`);
}
function Ao(e, t) {
  try {
    return Xr(e, t);
  } catch (n) {
    if (n instanceof RangeError) return P(n.message);
    throw n;
  }
}
var zs = (e) => ({
  angle: e.angle,
  radius: e.radius,
  thickness: e.thickness,
  kFactor: e.kFactor,
  length: e.length,
  allowance: e.allowance,
  axis: e.axis ? { origin: yn(e.axis.origin), direction: yn(e.axis.direction) } : null
});
function Qa(e) {
  const t = e.line ?? P("The flat pattern gives a bend without a line.");
  return { ...zs(e), line: [yn(t.start), yn(t.end)], direction: e.direction === "down" ? "down" : "up" };
}
function No(e, t) {
  return { kFactor: ks(t.kFactor), fixed: t.fixedFace === void 0 ? null : Zn(e, [t.fixedFace])[0] };
}
function ec({ sm: e, solid: t }) {
  const n = (r, o, s) => {
    if (o && typeof o == "object" && "edgeIndex" in o) return Ao(r, [o.edgeIndex])[0];
    if (!Array.isArray(o) || o.length !== 2) return P("A fold line is two points or { edgeIndex }.");
    const [i, a] = o.map((f) => J(Le("Fold line points", f))), c = [a[0] - i[0], a[1] - i[1], a[2] - i[2]];
    return Math.hypot(...c) > 1e-9 || P("The two points of a fold line must differ."), s ? e.Line(i, a) : new e.Axis(i, c);
  };
  return {
    fold: (r, o, s, i) => {
      W("Fold angle", s), (s === 0 || Math.abs(s) > 180) && P("The fold angle must lie between -180 and 180 degrees and not be 0."), Io(i?.radius);
      const { radius: a, kFactor: c, partial: f = !1 } = i, u = i.fixed === void 0 ? null : J(Le("Fixed point", i.fixed));
      return F("fold", () => {
        const l = H(r);
        return t("fold", e.fold(l, n(l, o, f), s, { radius: a, ...To(c), fixed: u, partial: f }));
      });
    },
    flange: (r, o, s, i) => {
      re("Flange length", s), Io(i?.radius);
      const { radius: a, angle: c = 90, kFactor: f } = i;
      return W("Flange angle", c), (c === 0 || Math.abs(c) >= 180) && P("The flange angle must lie between -180 and 180 degrees and not be 0."), F("flange", () => {
        const u = H(r), l = Ao(u, o);
        return t("flange", e.flange(u, l.length === 1 ? l[0] : new e.ShapeList(...l), s, { radius: a, angle: c, ...To(f) }));
      });
    }
  };
}
function tc(e, t) {
  const n = e.includes(`\r
`) ? `\r
` : `
`, r = e.split(n), o = [];
  for (let y = 0; y + 1 < r.length; y += 2) o.push([r[y], r[y + 1]]);
  const s = (y, p, w) => o[y]?.[0].trim() === p && (w === void 0 || o[y][1] === w), i = (y, p, w) => {
    for (let x = y; x < o.length; x++) if (s(x, p, w)) return x;
    throw new Error(`the DXF writer wrote no ${w}`);
  };
  let a = 0;
  for (let y = i(0, "2", "ENTITIES"); !s(y, "0", "ENDSEC"); y++) s(y, "8", "0") && (o[y][1] = t[a++] ?? "0");
  if (a !== t.length) throw new Error(`the DXF writer wrote ${a} bend lines of ${t.length}`);
  const c = i(0, "2", "LAYER"), f = i(c, "2", "0"), u = i(0, "9", "$HANDSEED") + 1;
  let l = f, h = f + 1;
  for (; !s(l, "0"); ) l--;
  for (; !s(h, "0"); ) h++;
  let d = parseInt(o[u][1], 16);
  const m = [...new Set(t)].flatMap((y) => o.slice(l, h).map(([p, w]) => [p, p.trim() === "5" ? (d++).toString(16).toUpperCase() : p.trim() === "2" ? y : w])), g = o.findIndex((y, p) => p > c && s(p, "70"));
  return o[g][1] = String(Number(o[g][1]) + new Set(t).size), o[u][1] = d.toString(16).toUpperCase(), o.splice(h, 0, ...m), o.flat().join(n) + n;
}
function nc({ sm: e, solid: t }) {
  return {
    bends: (n, r = {}) => F("bends", () => H(n).bends({ kFactor: ks(r.kFactor) }).map(zs)),
    unfold: (n, r = {}) => F("unfold", () => {
      const o = H(n);
      return t("unfold", e.unfold(o, No(o, r)));
    }),
    flatPattern: (n, r = {}) => F("flatPattern", () => {
      const o = H(n), s = e.flatPattern(o, No(o, r)), i = Ye(s.part), a = _e(s.outline);
      return {
        solid: i,
        outline: a,
        bends: s.bends.map(Qa),
        thickness: s.thickness,
        kFactor: s.kFactor,
        size: yn(s.size),
        dispose: () => {
          i.dispose(), a.dispose();
        }
      };
    }),
    flatPatternDxf: (n, r = {}) => {
      const { unit: o = "mm", curves: s = "exact", bendLines: i = !0 } = r;
      return ["mm", "cm", "m", "inch", "ft"].includes(o) || P("The DXF unit must be mm, cm, m, inch or ft."), s !== "exact" && s !== "arcs" && P("DXF curves must be 'exact' or 'arcs'."), F("toDxf", () => e.scope(() => {
        const a = i ? n.bends : [], c = e.toDxf([me(n.outline).named("OUTLINE"), ...a.map((f) => e.Line(J(f.line[0]), J(f.line[1])))], { unit: o, curves: s });
        return a.length ? tc(c, a.map((f) => f.direction === "up" ? "BEND_UP" : "BEND_DOWN")) : c;
      }));
    }
  };
}
function rc({ sm: e }) {
  const t = (n, r) => {
    re("Bend angle, radius and thickness", n, r?.radius, r?.thickness);
    const { radius: o, thickness: s } = r;
    return { radius: o, thickness: s, kFactor: r.kFactor === "din6935" ? Ja(o, s) : sn(r.kFactor ?? Za) };
  };
  return {
    bendAllowance: (n, r) => {
      const o = t(n, r);
      return F("bendAllowance", () => e.bendAllowance(n, o));
    },
    bendDeduction: (n, r) => {
      const o = t(n, r);
      return n >= 180 && P("A bend deduction exists below 180 degrees only."), F("bendDeduction", () => e.bendDeduction(n, o));
    }
  };
}
var oc = (e) => ({ ...ec(e), ...nc(e), ...rc(e) }), sc = 0.01, ic = 10, ac = "MIT AND Apache-2.0", Et = 65536, Sr, Rt, cc = () => new URL("" + new URL("smlibwasm-BqML84lg.wasm", import.meta.url).href, import.meta.url);
async function lc(e) {
  if (e.wasmModule) return e.wasmModule;
  if (e.wasmBinary) return e.wasmBinary;
  const t = cc(), n = e.locateFile ? e.locateFile("smlibwasm.wasm", new URL(".", t).href) : t.href, r = !!globalThis.process?.versions?.node;
  if (n.startsWith("file:") || r && !/^[a-z]+:/i.test(n)) {
    const { readFile: s } = await import("../geometry.worker-AVvr9tNI.js").then(function(a) {
      return a.ck;
    }), { fileURLToPath: i } = await import("../geometry.worker-AVvr9tNI.js").then(function(a) {
      return a.ck;
    });
    return s(n.startsWith("file:") ? i(n) : n);
  }
  const o = await fetch(n);
  if (!o.ok) throw new Error(`fetching ${n}: ${o.status} ${o.statusText}`);
  return new Uint8Array(await o.arrayBuffer());
}
var nt = { module: "a", name: "D" };
function fc(e, t, n) {
  const r = Math.floor(t / Et);
  return (o, s) => {
    let i;
    const a = o[nt.module], c = a?.[nt.name];
    return a && typeof c == "function" && (a[nt.name] = (f) => {
      i = f >>> 0;
      try {
        return c(f);
      } finally {
        i = void 0;
      }
    }), (async () => {
      if (!a || typeof c != "function") throw new Error(`the loader has no heap-resize import ${nt.module}.${nt.name} to hold the memory ceiling with`);
      const f = await lc(e), u = f instanceof WebAssembly.Module ? f : await WebAssembly.compile(f);
      if (!WebAssembly.Module.imports(u).some((m) => m.module === nt.module && m.name === nt.name && m.kind === "function"))
        throw new Error(`the module imports no function ${nt.module}.${nt.name}: it is not the pinned smlibwasm build`);
      const l = await WebAssembly.instantiate(u, o), h = Object.values(l.exports).find((m) => m instanceof WebAssembly.Memory);
      if (!h) throw new Error("the module exports no memory");
      if (h.buffer.byteLength > r * Et) throw new Error(`the memory ceiling ${t} bytes is below the module's initial ${h.buffer.byteLength} bytes`);
      const d = h.grow.bind(h);
      Object.defineProperty(h, "grow", {
        configurable: !0,
        value: (m) => {
          const g = h.buffer.byteLength / Et;
          if (i === void 0 || Math.ceil(i / Et) > r || g >= r) throw new RangeError(`WebAssembly memory ceiling of ${r * Et} bytes reached`);
          return d(Math.min(m, r - g));
        }
      }), s(l);
    })().catch((f) => n(f instanceof Error ? f : new Error(String(f)))), {};
  };
}
async function uc(e) {
  const { init: t } = await import("./chunk-WNM5TYC5-5-A5LTcp.js").then(function(s) {
    return s.c;
  }), { maxMemoryBytes: n, ...r } = e, o = { ...r };
  delete o.guardSeconds;
  try {
    if (n === void 0) return await t(o);
    (!(n > 0) || !Number.isFinite(n)) && P("maxMemoryBytes must be a positive number of bytes.");
    const s = Math.floor(n / Et) * Et;
    if (Rt)
      return s !== Rt.bytes && P(`The kernel was loaded with a memory ceiling of ${Rt.bytes} bytes; it loads once per process or worker.`), await Rt.loaded;
    let i = () => {
    };
    const a = new Promise((f, u) => {
      i = u;
    }), c = Promise.race([t({ instantiateWasm: fc(o, n, i) }), a]);
    Rt = { bytes: s, loaded: c };
    try {
      const f = await c;
      return Sr = s, f;
    } catch (f) {
      throw Rt = void 0, f;
    }
  } catch (s) {
    throw s instanceof O ? s : new O("invalid-input", `Could not load SMLib: ${s instanceof Error ? s.message : String(s)}`, { cause: s });
  }
}
var $r = (e) => {
  const t = e.tolerance ?? sc, n = e.angleDeg ?? ic;
  return re("Tessellation tolerance and angle", t, n), { tolerance: t, angle: n };
};
function hc({ sm: e, solid: t }) {
  return {
    box(n) {
      return re("Box size", ...n), F("Box", () => t("Box", e.Box(n[0], n[1], n[2])));
    },
    cylinder(n, r) {
      return re("Cylinder radius and height", n, r), F("Cylinder", () => t("Cylinder", e.Cylinder(n, r)));
    },
    cone(n, r, o) {
      return W("Cone radii", n, r), re("Cone height", o), (n < 0 || r < 0 || !(n > 0 || r > 0)) && P("Cone radii must be non-negative and not both zero."), F("Cone", () => t("Cone", n === r ? e.Cylinder(n, o) : e.Cone(n, r, o)));
    },
    sphere(n) {
      return re("Sphere radius", n), F("Sphere", () => t("Sphere", e.Sphere(n)));
    },
    torus(n, r) {
      return re("Torus radii", n, r), r >= n && P("The tube radius must be smaller than the major radius."), F("Torus", () => t("Torus", e.Torus(n, r)));
    },
    polyhedron(n, r) {
      (!Array.isArray(n) || n.length < 4 || !Array.isArray(r) || r.length < 4) && P("A polyhedron needs at least four points and four faces.");
      for (const o of n) W("Polyhedron points", o[0], o[1], o[2]);
      for (const o of r) (!Array.isArray(o) || o.length < 3 || o.some((s) => !Number.isInteger(s) || s < 0 || s >= n.length)) && P("Polyhedron faces must index at least three existing points.");
      return F("stitch (polyhedron)", () => e.scope(() => {
        const o = $a(n, r).map((i) => {
          const a = i.map((c) => J(n[c]));
          return e.makeFace(e.Polyline(...a, a[0]));
        }), s = e.stitch(...o);
        return (!(s instanceof e.Part) || !s.isValid()) && P("The polyhedron faces do not close around a valid solid."), Ye(s);
      }));
    }
  };
}
function Us(e, t, n) {
  return (la(t, n) ?? P("The loft sections cannot be matched vertex to vertex.")).map((o) => new e.Wire(o.map((s, i) => e.Line(J(s), J(o[(i + 1) % o.length])))));
}
var dc = 1e-6, bt = (e) => [e.x, e.y, e.z];
function mc(e, t) {
  const n = t.map((a, c) => pc(a, c));
  if (n.every((a) => a.every((c) => c.geomType === "line")))
    return Us(e, n.map((a) => a.map((c) => bt(c.start))), "closest");
  if (n.some((a) => a.length !== n[0].length))
    throw new O("unsupported", `Loft pairing 'closest' matches sections with different edge counts (${n.map((a) => a.length).join(", ")}) only when every edge is straight; these have curved edges. Use pairing 'authored', or give the sections equal edge counts.`);
  const r = (a) => a.some((c, f) => {
    const u = a[(f + a.length - 1) % a.length].tangentAt(1), l = c.tangentAt(0);
    return Math.acos(Math.max(-1, Math.min(1, u.x * l.x + u.y * l.y + u.z * l.z))) > dc;
  });
  if (!n.some(r)) return;
  const o = n.map((a) => ({ pos: gc(a), axis: [0, 0, 1] })), s = As(n.map((a) => a.map((c) => bt(c.start))), o), i = t.map((a) => !!Ln(a.profile));
  return n.map((a, c) => {
    const { start: f, forward: u } = s[c], l = a.length, h = Array.from({ length: l }, (d, m) => u ? a[(f + m) % l] : a[((f - 1 - m) % l + l) % l]);
    return new e.Wire(h.map((d) => {
      const [m, g] = u ? [d.start, d.end] : [d.end, d.start];
      if (d.geomType === "line") return e.Line(bt(m), bt(g));
      if (d.geomType === "circle") return e.ThreePointArc(bt(m), bt(d.pointAt(0.5)), bt(g));
      if (u && i[c]) return d;
      throw new O("unsupported", `Loft pairing 'closest' would run section ${c + 1} ${u ? "from another vertex" : "the other way round"}, and it has a ${d.geomType} edge, which this kernel re-starts only as drawn in a path profile; it re-starts lines and circular arcs. Use pairing 'authored', or draw the section from the vertex and in the direction it pairs with.`);
    }));
  });
}
function pc(e, t) {
  const n = (i) => {
    throw new O("unsupported", `Loft pairing 'closest' needs single-outline sections; section ${t + 1} ${i}. Use pairing 'authored' for it.`);
  };
  let r = Ln(e.profile);
  if (!r) {
    const i = [...me(e.profile).faces()];
    i.length !== 1 && n(`has ${i.length} regions`), [...i[0].innerWires()].length && n("has holes"), r = i[0].outerWire();
  }
  const o = [...r.translate(J(e.at)).edges()], s = (i, a) => Math.hypot(i.x - a.x, i.y - a.y, i.z - a.z) <= 1e-7;
  for (let i = 0; i < o.length; i++) {
    const a = o[i], c = o[(i + 1) % o.length];
    s(a.end, c.start) || n("is not one closed chain of edges"), a.isClosed && o.length > 1 && n("has a closed edge among others");
  }
  return o;
}
function gc(e) {
  let n = 0;
  const r = [0, 0, 0];
  for (const o of e) {
    const s = o.length;
    for (let i = 0; i <= 64; i++) {
      const a = (i === 0 || i === 64 ? 1 : i % 2 ? 4 : 2) * s / 192, c = o.pointAt(i / 64);
      r[0] += a * c.x, r[1] += a * c.y, r[2] += a * c.z;
    }
    n += s;
  }
  return [r[0] / n, r[1] / n, r[2] / n];
}
function yc(e) {
  const { sm: t, solid: n } = e;
  return {
    extrude(r, o) {
      return re("Extrusion height", o), F("extrude", () => n("extrude", t.extrude(me(r), o)));
    },
    revolve(r, o) {
      return W("Revolution angle", o), (o === 0 || Math.abs(o) > 360) && P("Revolution angle must be in (0, 360] degrees in magnitude."), F("revolve", () => t.scope(() => {
        const s = me(r).rotate(t.Axis.X, 90), i = t.revolve(s, t.Axis.Z, Math.abs(o));
        return n("revolve", o < 0 ? i.mirror(new t.Plane([0, 0, 0], void 0, [0, 1, 0])) : i);
      }));
    },
    loft(r, o = {}) {
      (!Array.isArray(r) || r.length < 2) && P("A loft needs at least two sections.");
      for (const i of r) W("Loft section position", ...i.at);
      const s = o.pairing ?? "authored";
      return s !== "authored" && s !== "closest" && P(`Unknown loft pairing '${String(s)}' (authored or closest).`), F("loft", () => t.scope(() => {
        const i = !!o.ruled, a = r.map((l) => uo(l.profile)?.length), c = a.some((l) => l !== a[0]);
        if (a.every((l) => l !== void 0) && (c || s === "closest"))
          return n("loft", t.loft(Us(t, r.map((l) => uo(l.profile).map((h) => [h[0] + l.at[0], h[1] + l.at[1], h[2] + l.at[2]])), s), { ruled: i }));
        if (s === "closest") {
          const l = mc(t, r);
          if (l) return n("loft", t.loft(l, { ruled: i }));
        }
        const u = (r.every((l) => Ln(l.profile)) ? r.map((l) => Ln(l.profile).translate(J(l.at))) : void 0) ?? r.map((l) => me(l.profile).translate(J(l.at)));
        return n("loft", t.loft(u, { ruled: i }));
      }));
    },
    sweep: (r, o, s = {}) => ka(e, r, o, s)
  };
}
function wc({ sm: e, solid: t }) {
  return {
    union: (n, ...r) => F("fuse", () => t("fuse", r.length ? e.fuse(H(n), ...r.map(H)) : H(n))),
    subtract: (n, ...r) => F("cut", () => t("cut", r.length ? e.cut(H(n), ...r.map(H)) : H(n))),
    intersect: (n, ...r) => F("intersect", () => t("intersect", r.length ? e.intersect(H(n), ...r.map(H)) : H(n))),
    splitByPlane: (n, r, o) => {
      const s = ct("Split normal", r);
      return W("Split offset", o), F("split", () => {
        const [i, a] = e.split(H(n), new e.Plane([s[0] * o, s[1] * o, s[2] * o], void 0, s), "both");
        return [t("split", i), t("split", a)];
      });
    },
    translate: (n, r) => (W("Translation", ...r), F("translate", () => Ye(H(n).translate(J(r))))),
    rotate: (n, r, o, s = [0, 0, 0]) => {
      const i = ct("Rotation axis", r);
      return W("Rotation angle and pivot", o, ...s), F("rotate", () => Ye(H(n).rotate(new e.Axis(J(s), i), o)));
    },
    mirror: (n, r, o = [0, 0, 0]) => {
      const s = ct("Mirror normal", r);
      return W("Mirror origin", ...o), F("mirror", () => Ye(H(n).mirror(new e.Plane(J(o), void 0, s))));
    },
    scale: (n, r) => (W("Scale factors", ...r), r.some((o) => o === 0) && P("A zero scale factor flattens the solid."), F("scale", () => Ye(H(n).scale(J(r), [0, 0, 0]))))
  };
}
function xc(e) {
  const { sm: t, solid: n, face: r, faces: o } = e, s = (i, a) => {
    if (a === "all") return i.edges();
    if (a && typeof a == "object" && "edgeIndices" in a) {
      Array.isArray(a.edgeIndices) || P("edgeIndices must be an array of edge indices.");
      try {
        return Xr(i, a.edgeIndices);
      } catch (c) {
        throw c instanceof RangeError && P(c.message), c;
      }
    }
    return r(i, a).edges();
  };
  return {
    fillet: (i, a, c = "all") => (re("Fillet radius", a), F("fillet", () => n("fillet", t.fillet(s(H(i), c), a)))),
    chamfer: (i, a, c = "all", f) => (re("Chamfer distance", a), f && bc(f), F("chamfer", () => {
      const u = H(i), l = s(u, c);
      return f ? n("chamfer", t.chamfer(l, a, { length2: f.distance2 ?? null, angle: f.angle ?? null, reference: o(u, f.reference) })) : n("chamfer", t.chamfer(l, a));
    })),
    draft: (i, a, c, f) => {
      W("Draft angle", c), (c === 0 || Math.abs(c) >= 90) && P("The draft angle must lie between -90 and 90 degrees and not be 0.");
      const u = ct("Pull direction", f?.normal), l = Le("Neutral plane origin", f.origin);
      return F("draft", () => {
        const h = H(i), d = o(h, a);
        return d.length || P("Select at least one face."), n("draft", t.draft(h, d, c, new t.Plane(J(l), void 0, u)));
      });
    },
    topology: (i) => F("topology", () => t.scope(() => Os(H(i)))),
    nameFaces: (i, a) => ((!Array.isArray(a) || a.some((c) => c !== null && typeof c != "string")) && P("Face names must be strings or null."), F("named", () => {
      try {
        return n("named", Pa(H(i), a));
      } catch (c) {
        throw c instanceof RangeError && P(c.message), c;
      }
    })),
    shell: (i, a, c = [], f = {}) => {
      re("Shell thickness", a);
      const { direction: u = "inward", corners: l } = f;
      return u !== "inward" && u !== "outward" && P("The shell direction must be 'inward' or 'outward'."), l !== void 0 && l !== "round" && l !== "sharp" && P("Shell corners must be 'round' or 'sharp'."), F("shell", () => {
        const h = H(i), d = o(h, c);
        return n("shell", t.shell(h, a, d.length ? d : null, { outward: u === "outward", corners: l ?? null }));
      });
    }
  };
}
function bc(e) {
  e.distance2 === void 0 == (e.angle === void 0) && P("An asymmetric chamfer takes either distance2 or angle."), e.distance2 !== void 0 && re("Chamfer distance2", e.distance2), e.angle !== void 0 && !(e.angle > 0 && e.angle < 90) && P("The chamfer angle must lie between 0 and 90 degrees."), e.reference || P("An asymmetric chamfer needs the reference face its distance is measured on.");
}
function Mc({ sm: e }) {
  return {
    volume: (t) => F("volume", () => H(t).volume),
    area: (t) => F("area", () => H(t).area),
    // Not SMLib's bbox(): it misses interior extremes of some rotated spheres (see bbox.ts).
    bbox: (t) => F("bbox", () => Ns(H(t))),
    massProperties: (t) => F("massProperties", () => {
      const n = H(t).massProperties(1), r = n.inertia, o = (c, f) => (r[c][f] + r[f][c]) / 2, s = [[r[0][0], o(0, 1), o(0, 2)], [o(0, 1), r[1][1], o(1, 2)], [o(0, 2), o(1, 2), r[2][2]]], { values: i, vectors: a } = ra(s);
      return { volume: n.volume, centroid: [n.center.x, n.center.y, n.center.z], inertia: s, principalMoments: i, principalAxes: a };
    }),
    isValid: (t) => F("isValid", () => H(t).isValid()),
    solidCount: (t) => F("solids", () => e.scope(() => H(t).solids().length)),
    components: (t) => F("solids", () => [...H(t).solids()].map(Ye))
  };
}
var Ls = () => {
}, vc = 1e3, Ec = "ISO-10303-21", Sc = /END-ISO-10303-21;\s*$/;
function $c(e) {
  let t = e.length;
  for (; t > 0 && (e.charCodeAt(t - 1) === 0 || e.charCodeAt(t - 1) === 26); ) t--;
  return e.slice(0, t);
}
function Tc(e) {
  if (typeof e == "string") return e;
  if (e instanceof Uint8Array) {
    let t = "";
    for (let n = 0; n < e.length; n += 32768) t += String.fromCharCode(...e.subarray(n, n + 32768));
    return t;
  }
  return P("STEP input must be text or bytes (a Uint8Array).");
}
function Ic(e, t, n) {
  const r = Tc(t);
  r.length || P("STEP input must not be empty."), r.replace(/^\uFEFF|^\xEF\xBB\xBF/, "").trimStart().startsWith(Ec) || P("This is not a STEP file: it does not start with ISO-10303-21."), Sc.test($c(r)) || P("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).");
  const o = [];
  let s;
  e.setWarningHandler((u) => {
    o.push(String(u));
  });
  try {
    s = e.fromStep(r, { strict: !0 });
  } catch (u) {
    const l = u instanceof Error ? u.message : String(u);
    throw u instanceof e.KernelError ? new O("kernel-failure", `SMLib fromStep failed: ${l}`, { cause: u }) : u instanceof e.ModelingError ? new O("unsupported", /holds no B-rep/.test(l) ? "The STEP file holds no solid (no B-rep body)." : `The STEP file cannot be read exactly: ${l.replace(/^import STEP: /, "")}`, { cause: u }) : new O("invalid-input", `The STEP file is malformed: ${l}`, { cause: u });
  } finally {
    e.setWarningHandler(Ls);
  }
  const i = Array.isArray(s) ? [...s] : [s], a = () => i.forEach((u) => u?.dispose?.());
  try {
    if (!i.length) throw new O("unsupported", "The STEP file holds no solid (no B-rep body).");
    if (i.length > n) throw new O("unsupported", `The STEP file holds ${i.length} bodies; at most ${n} can be imported.`);
    const u = (l, h) => l.name ? `body ${h + 1} ('${l.name}')` : `body ${h + 1}`;
    i.forEach((l, h) => {
      if (!(l instanceof e.Part)) {
        const g = l instanceof e.Shell ? "an open surface (a sheet), not a closed solid" : `not a solid (${l?.constructor?.name ?? typeof l})`;
        throw new O("unsupported", `The STEP file's ${u(l, h)} is ${g}.`);
      }
      const d = F("isValid", () => l.isValid()), m = d ? F("volume", () => l.volume) : 0;
      if (!d || !(m > 0)) throw new O("unsupported", `The STEP file's ${u(l, h)} is not a valid closed solid, even after repair.`);
    });
  } catch (u) {
    throw a(), u;
  }
  const c = i.map((u) => {
    const l = u.color;
    return { solid: Ye(u), name: typeof u.name == "string" && u.name ? u.name : null, color: l ? [Number(l[0]), Number(l[1]), Number(l[2])] : null, occurrence: null, instanceOf: null, placement: null };
  });
  let f = "unknown";
  try {
    const u = Ji(r);
    u.bodies.length === c.length && u.names.every((l, h) => l === c[h].name) ? (c.forEach((l, h) => {
      l.occurrence = u.bodies[h];
    }), f = u.assembly ? "assembly" : "flat", Pc(e, i, u.solids, c, o)) : o.push(`The product structure was not kept: it lists ${u.bodies.length} bodies where the reader built ${c.length}, or names them differently; the bodies are imported without it.`);
  } catch (u) {
    o.push(`The product structure was not kept: ${u instanceof Error ? u.message : String(u)}.`);
  }
  return { bodies: c, notes: o, structure: f };
}
function Ac(e, t) {
  const n = () => P(`The placement of STEP body ${t + 1} must be { rotation: 3 rows of 3 numbers, proper and orthonormal, translation: [x, y, z] }.`);
  (!e || typeof e != "object" || !Array.isArray(e.rotation) || e.rotation.length !== 3 || !Array.isArray(e.translation) || e.translation.length !== 3) && n();
  const r = e.rotation;
  (r.some((s) => !Array.isArray(s) || s.length !== 3 || s.some((i) => typeof i != "number" || !Number.isFinite(i))) || e.translation.some((s) => typeof s != "number" || !Number.isFinite(s))) && n();
  for (let s = 0; s < 3; s++) for (let i = 0; i < 3; i++) {
    const a = r[0][s] * r[0][i] + r[1][s] * r[1][i] + r[2][s] * r[2][i];
    Math.abs(a - (s === i ? 1 : 0)) > 1e-9 && n();
  }
  return r[0][0] * (r[1][1] * r[2][2] - r[1][2] * r[2][1]) - r[0][1] * (r[1][0] * r[2][2] - r[1][2] * r[2][0]) + r[0][2] * (r[1][0] * r[2][1] - r[1][1] * r[2][0]) < 0 && n(), e;
}
var or = (e) => (Object.is(e, -0) ? 0 : e).toPrecision(17).replace("e", "E"), Nc = (e) => `'${e.replace(/'/g, "''")}'`;
function _c(e, t, n) {
  const o = F("toStep", () => e.scope(() => {
    const d = /* @__PURE__ */ new Map(), m = t.map(({ part: g, name: y, color: p, solid: w }) => {
      let x = d.get(w);
      if (!x) {
        let v = y === void 0 ? g : g.named(y);
        p !== void 0 && (v = v.colored([p[0], p[1], p[2]])), d.set(w, x = v);
      }
      return x;
    });
    return e.toStep(m, { name: n ?? "assembly", assembly: !0 });
  })).split(`
`), s = /^#(\d+)=(.*);$/, i = /* @__PURE__ */ new Map();
  let a = 0;
  o.forEach((d, m) => {
    const g = s.exec(d);
    g && (i.set(Number(g[1]), m), a = Math.max(a, Number(g[1])));
  });
  const c = o.lastIndexOf("ENDSEC;"), f = [], u = [];
  if (o.forEach((d, m) => {
    /^#\d+=ITEM_DEFINED_TRANSFORMATION\(/.test(d) ? f.push(m) : /^#\d+=NEXT_ASSEMBLY_USAGE_OCCURRENCE\(/.test(d) && u.push(m);
  }), f.length !== t.length || u.length !== t.length || c < 0)
    throw new O("kernel-failure", `exportStep: the assembly writer wrote ${f.length} placements for ${t.length} bodies.`);
  const l = [], h = (d) => (l.push(`#${++a}=${d};`), a);
  return t.forEach((d, m) => {
    const g = d.placement;
    if (g) {
      const y = /,#(\d+)\);$/.exec(o[f[m]]), p = y ? i.get(Number(y[1])) : void 0;
      if (p === void 0 || !/^#\d+=AXIS2_PLACEMENT_3D\(/.test(o[p])) throw new O("kernel-failure", "exportStep: unexpected assembly placement.");
      const w = g.rotation, x = g.translation, v = h(`CARTESIAN_POINT('',(${x.map(or).join(",")}))`), b = h(`DIRECTION('',(${[w[0][2], w[1][2], w[2][2]].map(or).join(",")}))`), S = h(`DIRECTION('',(${[w[0][0], w[1][0], w[2][0]].map(or).join(",")}))`);
      o[p] = o[p].replace(/=AXIS2_PLACEMENT_3D\(.*\);$/, `=AXIS2_PLACEMENT_3D('',#${v},#${b},#${S});`);
    }
    d.name !== void 0 && (o[u[m]] = o[u[m]].replace(/^(#\d+=NEXT_ASSEMBLY_USAGE_OCCURRENCE\('[^']*',)'(?:[^']|'')*'/, (y, p) => p + Nc(d.name)));
  }), o.splice(c, 0, ...l), o.join(`
`);
}
function Pc(e, t, n, r, o) {
  const s = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), a = new Set(n.filter((u, l) => n.indexOf(u) !== l)), c = (u) => {
    let l = i.get(u);
    return l || (l = F("massProperties", () => e.scope(() => {
      const h = t[u], d = h.massProperties(1), m = d.inertia;
      return {
        vertices: [...h.vertices()].map((g) => {
          const y = g.point;
          return [y.x, y.y, y.z];
        }),
        edges: h.edges().length,
        faces: h.faces().length,
        volume: d.volume,
        centroid: [d.center.x, d.center.y, d.center.z],
        inertia: [0, 1, 2].map((g) => [0, 1, 2].map((y) => (m[g][y] + m[y][g]) / 2))
      };
    })), i.set(u, l)), l;
  };
  let f = 0;
  n.forEach((u, l) => {
    if (!a.has(u)) return;
    const h = s.get(u);
    if (h === void 0) {
      s.set(u, l);
      return;
    }
    const d = na(c(h), c(l));
    d ? (r[l].instanceOf = h, r[l].placement = d) : f++;
  }), f && o.push(`${f} occurrences of repeated parts are not placed copies of their first occurrence on the geometry (mirrored, or read differently); they are imported as bodies of their own.`);
}
var _o = 1e3;
function Po(e, t) {
  if (e !== void 0)
    return (typeof e != "string" || !e.length || e.length > _o || [...e].some((n) => n.charCodeAt(0) < 32 || n.charCodeAt(0) === 127)) && P(`${t} must be a non-empty string of at most ${_o} characters without control characters.`), e;
}
function Oc(e, t, n) {
  (!n || typeof n != "object") && P("exportStep options must be an object.");
  const r = Po(n.product, "The STEP product name");
  if (!Array.isArray(t)) {
    const i = H(t);
    return F("toStep", () => e.toStep(i, r === void 0 ? {} : { name: r }));
  }
  const o = t;
  o.length || P("exportStep needs at least one body.");
  const s = o.map((i, a) => {
    (!i || typeof i != "object") && P(`exportStep body ${a + 1} must be { solid, name?, color? }.`);
    const c = H(i.solid), f = Po(i.name, `The name of STEP body ${a + 1}`), u = i.color;
    u !== void 0 && (!Array.isArray(u) || u.length !== 3 || u.some((h) => typeof h != "number" || !(h >= 0 && h <= 1))) && P(`The colour of STEP body ${a + 1} must be [r, g, b] with each from 0 to 1.`);
    const l = i.placement === void 0 ? void 0 : Ac(i.placement, a);
    return { part: c, name: f, color: u, placement: l, solid: i.solid };
  });
  return s.some((i) => i.placement !== void 0) ? _c(e, s, r) : F("toStep", () => e.scope(() => {
    const i = s.map(({ part: c, name: f, color: u }) => {
      let l = f === void 0 ? c : c.named(f);
      return u !== void 0 && (l = l.colored([u[0], u[1], u[2]])), l;
    }), a = r ?? (s.length === 1 ? s[0].name : void 0);
    return e.toStep(i, a === void 0 ? {} : { name: a });
  }));
}
function Cc({ sm: e, solid: t }) {
  return {
    tessellate: (n, r = {}) => {
      const { tolerance: o, angle: s } = $r(r);
      return F("mesh", () => e.scope(() => {
        const i = H(n).mesh(o, s), a = Float64Array.from(i.vertices), c = Uint32Array.from(i.triangles);
        return { positions: a, normals: Ss(a, c), indices: c };
      }));
    },
    exportStl: (n, r = {}) => {
      const { tolerance: o, angle: s } = $r(r);
      return F("toStl", () => e.toStl(H(n), { tolerance: o, angle: s }));
    },
    exportStep: (n, r = {}) => Oc(e, n, r),
    importStep: (n) => ((typeof n != "string" || !n.length) && P("STEP input must be non-empty text."), F("fromStep", () => {
      const r = e.fromStep(n);
      if (Array.isArray(r) && r.length && r.every((o) => o instanceof e.Part)) {
        const o = r;
        return t("fromStep", o.length === 1 ? o[0] : e.fuse(o[0], ...o.slice(1)));
      }
      return t("fromStep", r);
    })),
    importStepBodies: (n, r = {}) => {
      const o = r.maxBodies ?? vc;
      return (!Number.isInteger(o) || o < 1) && P("maxBodies must be a positive whole number."), Ic(e, n, o);
    }
  };
}
async function Rc(e = {}) {
  const t = await uc(e);
  e.guardSeconds !== void 0 && (e.guardSeconds >= 0 || P("guardSeconds must be 0 or more."), t.setGuardSeconds(e.guardSeconds)), t.setWarningHandler(Ls);
  const n = sa(t);
  return {
    name: "@classcad/smlibwasm",
    version: t.version,
    licence: ac,
    profile: ja(t),
    ...hc(n),
    ...yc(n),
    ...wc(n),
    ...xc(n),
    sheet: Ya(n, $r),
    sheetMetal: oc(n),
    ...Mc(n),
    ...Cc(n),
    memory: () => {
      const r = t.memoryUsage();
      return { used: r.used, heap: r.heap, handles: r.handles };
    },
    scope: (r) => t.scope(r),
    setGuardSeconds: (r) => (Number(r) >= 0 || P("The guard must be 0 or more seconds."), t.setGuardSeconds(r)),
    guardSeconds: () => t.GUARD_SECONDS,
    ...Sr !== void 0 ? { maxMemoryBytes: Sr } : {}
  };
}
const Fc = "@crispcad/exact-kernel", Dc = "0.1.15", kc = "smlib", zc = Object.freeze({ id: kc, package: Fc, version: Dc }), Uc = 1e-6, Bs = (e, t) => e ? t && t.d < e.d - Uc ? t : e : t, Lc = (e, t) => e && { d: e.d, id: t + e.id, ...e.corner ? { corner: t + e.corner } : {} };
function Gs(e, t, n) {
  const r = n[0] - t[0], o = n[1] - t[1], s = r * r + o * o, i = s ? ((e[0] - t[0]) * r + (e[1] - t[1]) * o) / s : 0, a = Math.max(0, Math.min(1, i));
  return { d: Math.hypot(e[0] - t[0] - a * r, e[1] - t[1] - a * o), corner: a !== i || a === 0 || a === 1 };
}
function Bc(e, t, n, r) {
  const [o, s] = t, i = n[0] - o, a = n[1] - s, c = r[0] - o, f = r[1] - s, u = 2 * (i * f - a * c);
  if (Math.abs(u) < 1e-12)
    return Gs(e, t, r);
  const l = o + (f * (i * i + a * a) - a * (c * c + f * f)) / u, h = s + (i * (c * c + f * f) - c * (i * i + a * a)) / u, d = Math.hypot(o - l, s - h), m = (x) => Math.atan2(x[1] - h, x[0] - l), g = (x) => (x % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), y = m(t), p = g(m(n) - y) < g(m(r) - y), w = (x) => g(p ? m(x) - y : y - m(x));
  return w(e) <= w(r) ? { d: Math.abs(Math.hypot(e[0] - l, e[1] - h) - d), corner: !1 } : { d: Math.min(Math.hypot(e[0] - t[0], e[1] - t[1]), Math.hypot(e[0] - r[0], e[1] - r[1])), corner: !0 };
}
const Tt = (e, t = "", n) => (r) => {
  let o;
  const s = e.length;
  for (let i = 0; i < s; i++) {
    const a = e[i], c = e[(i + 1) % s], f = n?.[i] ?? 0, { d: u, corner: l } = f ? Bc(r, a, us(e[i], e[(i + 1) % s], f), c) : Gs(r, a, c), h = Math.hypot(r[0] - a[0], r[1] - a[1]) <= Math.hypot(r[0] - c[0], r[1] - c[1]) ? i : (i + 1) % s;
    o = Bs(o, { d: u, id: `${t}${i}.${s}`, ...l ? { corner: `${t}${h}.${s}` } : {} });
  }
  return o;
}, Tr = (e, t, n) => (r) => ({ d: Math.abs(Math.hypot(r[0] - e, r[1] - t) - n), id: "c" }), Cn = (e) => (t, n) => e.reduce((r, { source: o, prefix: s }) => Bs(r, Lc(o(t, n), s)), void 0);
function Ir(e, t) {
  const n = e.profile, r = t;
  switch (n.kind) {
    case "rectangle": {
      const o = r(n.width) / 2, s = r(n.depth) / 2;
      return Tt([[-o, -s], [o, -s], [o, s], [-o, s]], "s");
    }
    case "circle":
      return Tr(n.center?.[0] ?? 0, n.center?.[1] ?? 0, r(n.radius));
    case "outline":
      return Tt(n.points, "s", n.bulges);
    case "region":
      return Cn(n.loops.map((o, s) => ({ prefix: `l${s}.${n.loops.length}.`, source: o.kind === "circle" ? Tr(r(o.center[0]), r(o.center[1]), r(o.radius)) : Tt(o.points, "s", o.bulges) })));
    default:
      return () => {
      };
  }
}
const js = (e) => Tt(e, "s"), Gc = (e, t) => (n, r) => e([n[0] - t, n[1]], r && [[r[0][0] - t, r[0][1]], [r[1][0] - t, r[1][1]]]);
function Gt(e, t) {
  const n = (r, o, s) => {
    const i = Gt(r, t);
    return (a, c) => {
      const f = i(o(a), c && [o(c[0]), o(c[1])]);
      return f && { ...f, d: f.d * s };
    };
  };
  switch (e.kind) {
    case "polygon":
      return e.contours.length === 1 ? Tt(e.contours[0], "s") : Cn(e.contours.map((r, o) => ({ prefix: "", source: Tt(r, `s${o}.`) })));
    case "circle":
      return Tr(0, 0, e.radius);
    case "rectangle": {
      const [r, o] = e.size, s = e.center ? -r / 2 : 0, i = e.center ? -o / 2 : 0;
      return Tt([[s, i], [s + r, i], [s + r, i + o], [s, i + o]], "s");
    }
    case "move":
      return n(e.profile, (r) => [r[0] - e.vector[0], r[1] - e.vector[1]], 1);
    case "scale":
      return n(e.profile, (r) => [r[0] / e.vector[0], r[1] / e.vector[1]], Math.sqrt(Math.abs(e.vector[0] * e.vector[1])));
    case "rotate": {
      const r = e.angle * Math.PI / 180, o = Math.cos(r), s = Math.sin(r);
      return n(e.profile, (i) => [o * i[0] + s * i[1], o * i[1] - s * i[0]], 1);
    }
    case "affine": {
      const [r, o, s, i, a, c] = e.matrix, f = r * a - o * i;
      return n(e.profile, (u) => {
        const l = u[0] - s, h = u[1] - c;
        return [(a * l - o * h) / f, (r * h - i * l) / f];
      }, Math.sqrt(Math.abs(f)));
    }
    case "resize": {
      const r = t(e.profile), o = t(e);
      if (!r || !o)
        return () => {
        };
      const s = [0, 1].map((i) => (o.max[i] - o.min[i]) / (r.max[i] - r.min[i]));
      return n(e.profile, (i) => [i[0] / s[0], i[1] / s[1]], Math.sqrt(s[0] * s[1]));
    }
    case "union":
    case "subtract":
    case "intersect":
      return Cn(e.profiles.map((r, o) => ({ prefix: `p${o}.`, source: Gt(r, t) })));
    case "offset": {
      const r = Gt(e.profile, t), o = Math.abs(e.distance);
      return (s) => {
        const i = r(s);
        return i && { d: Math.abs(i.d - o), id: i.corner ? `v.${i.corner}` : `o.${i.id}` };
      };
    }
    case "hull": {
      const r = Cn(e.profiles.map((o, s) => ({ prefix: `p${s}.`, source: Gt(o, t) })));
      return (o, s) => {
        const i = r(o);
        if (i && i.d < 1e-5 || !s)
          return i;
        const a = t(e), [c, f] = s, u = a && [(a.min[0] + a.max[0]) / 2, (a.min[1] + a.max[1]) / 2], l = s.map((h) => {
          const d = r(h);
          return d?.corner ?? d?.id ?? "";
        });
        return u && (f[0] - c[0]) * (u[1] - c[1]) - (f[1] - c[1]) * (u[0] - c[0]) < 0 && l.reverse(), { d: 0, id: `h${Xt(l.join("+")).slice(0, 8)}` };
      };
    }
    default:
      return () => {
      };
  }
}
const Vs = (e, t) => e.localeCompare(t, "en", { numeric: !0 }), jc = (e) => e.length === 2 ? e[0].map((t, n) => (t + e[1][n]) / 2) : e[Math.floor(e.length / 2)], Ft = (e) => Math.round(e * 1e5) / 1e5 + 0;
function Ht(e, t, n, r, o = "") {
  const s = n.faces.map(r), i = Hr(n), a = n.faces.map((c, f) => f).filter((c) => !s[c]).sort((c, f) => Ar(i[c], i[f]) || n.faces[c].area - n.faces[f].area);
  return a.forEach((c, f) => {
    s[c] = `w${f}.${a.length}`;
  }), e.nameFaces(t, s.map((c) => o + c));
}
const Ar = (e, t) => Ft(e[0]) - Ft(t[0]) || Ft(e[1]) - Ft(t[1]) || Ft(e[2]) - Ft(t[2]);
function Hr(e) {
  const t = e.faces.map(() => [0, 0, 0]), n = e.faces.map(() => 0);
  for (const r of e.edges) {
    const o = [0, 1, 2].map((s) => r.points.reduce((i, a) => i + a[s], 0) / r.points.length);
    for (const s of r.faces) {
      n[s] += r.length;
      for (let i = 0; i < 3; i++)
        t[s][i] += o[i] * r.length;
    }
  }
  return t.map((r, o) => n[o] ? r.map((s) => s / n[o]) : [...e.faces[o].point]);
}
function Vn(e, t, n, r = "") {
  const o = e.topology(t), s = o.edges.reduce((c, f) => f.points.reduce((u, l) => Math.max(u, Math.abs(l[0]), Math.abs(l[1]), Math.abs(l[2])), c), 1), i = (c) => Math.abs(c[2]) < 1e-7 * s, a = o.faces.map(() => []);
  for (const c of o.edges) {
    if (!c.points.every(i))
      continue;
    const f = jc(c.points), u = c.points[0], l = c.points.at(-1), h = n([f[0], f[1]], [[u[0], u[1]], [l[0], l[1]]]);
    if (h && h.d < 1e-4 * s)
      for (const d of c.faces)
        a[d].push(h.id);
  }
  return Ht(e, t, o, (c) => c.surface === "plane" && Math.abs(c.normal[2]) > 1 - 1e-9 ? i(c.point) ? "b" : "t" : [...new Set(a[c.index])].sort(Vs)[0], r);
}
function Nr(e, t, n, r, o = "") {
  const s = e.topology(t), i = r ? -1 : 1;
  return Ht(e, t, s, (a) => {
    const [c, f, u] = a.point;
    return a.surface === "plane" && Math.abs(a.normal[2]) < 1e-9 && Math.abs(c * a.normal[0] + f * a.normal[1]) < 1e-6 * Math.max(1, Math.hypot(c, f)) ? Math.abs(f) < 1e-6 * Math.max(1, Math.abs(c)) && c * i > 0 ? "b" : "t" : n([i * Math.hypot(c, f), u])?.id;
  }, o);
}
const Xs = (e, t, n = "") => {
  const { faces: r } = e.topology(t);
  return e.nameFaces(t, r.map((o) => `${n}${o.index}.${r.length}`));
}, _r = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], wn = (e, t) => e.map((n, r) => n - t[r]), it = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2];
function Vc(e, t, n, r, o = "") {
  const s = e.topology(t), i = n.reduce((l, h) => Math.max(l, ...h.map(Math.abs)), 1), a = 1e-6 * i, c = r.map((l) => {
    let h = [0, 0, 0];
    for (let m = 0; m < l.length; m++) {
      const g = n[l[m]], y = n[l[(m + 1) % l.length]], p = _r(g, y);
      h = h.map((w, x) => w + p[x]);
    }
    const d = Math.hypot(...h) || 1;
    return { normal: h.map((m) => m / d), offset: it(h.map((m) => m / d), n[l[0]]) };
  }), f = r.map((l, h) => h), u = (l) => f[l] === l ? l : f[l] = u(f[l]);
  if (s.faces.length !== r.length) {
    const l = /* @__PURE__ */ new Map();
    r.forEach((h, d) => h.forEach((m, g) => {
      const y = h[(g + 1) % h.length], p = m < y ? `${m},${y}` : `${y},${m}`, w = l.get(p);
      if (w === void 0)
        l.set(p, d);
      else if (it(c[d].normal, c[w].normal) > 1 - 1e-9 && Math.abs(c[d].offset - c[w].offset) < a) {
        const [x, v] = [u(d), u(w)].sort((b, S) => b - S);
        f[v] = x;
      }
    }));
  }
  return Ht(e, t, s, (l) => {
    let h = -1, d = 1 / 0;
    return r.forEach((m, g) => {
      const { normal: y, offset: p } = c[g];
      if (it(y, l.normal) < 1 - 1e-6 || Math.abs(it(y, l.point) - p) > a)
        return;
      let w = 0;
      for (let x = 0; x < m.length; x++) {
        const v = n[m[x]], b = n[m[(x + 1) % m.length]], S = wn(b, v);
        w = Math.max(w, -it(_r(S, wn(l.point, v)), y) / (Math.hypot(...S) || 1));
      }
      w < d - a && (d = w, h = g);
    }), h < 0 ? void 0 : `p${u(h)}.${r.length}`;
  }, o);
}
function Xc(e, t, n, r = "") {
  const o = n.reduce((s, i) => Math.max(s, ...i.map(Math.abs)), 1);
  return Ht(e, t, e.topology(t), (s) => {
    const i = n.flatMap((a, c) => Math.abs(it(wn(a, s.point), s.normal)) < 1e-6 * o ? [c] : []);
    return i.length > 2 ? `h${Xt(i.join()).slice(0, 8)}` : void 0;
  }, r);
}
function Oo(e, t, n, r = "") {
  const o = e.topology(t), s = n.flat().reduce((f, u) => Math.max(f, ...u.map(Math.abs)), 1), i = (f, u) => Math.hypot(f[0] - u[0], f[1] - u[1], f[2] - u[2]) < 1e-5 * s, a = o.faces.map(() => []);
  for (const f of o.edges) {
    const u = f.points[0], l = f.points.at(-1);
    n.forEach((h, d) => h.forEach((m, g) => {
      const y = h[0][2], p = (v) => [v[0], v[1], y], w = p(m), x = p(h[(g + 1) % h.length]);
      if (i(u, w) && i(l, x) || i(u, x) && i(l, w))
        for (const v of f.faces)
          a[v].push(`l${d}.${g}.${h.length}`);
    }));
  }
  const c = n[0][0][2];
  return Ht(e, t, o, (f) => {
    const u = f.point[2];
    return f.surface === "plane" && Math.abs(f.normal[2]) > 1 - 1e-9 ? Math.abs(u - c) < 1e-5 * s ? "b" : "t" : [...new Set(a[f.index])].sort(Vs)[0];
  }, r);
}
function Hc(e, t, n = "") {
  const r = e.topology(t), { min: o, max: s } = e.bbox(t), i = Hr(r);
  return Ht(e, t, r, (a) => "n" + [0, 1, 2].map((c) => {
    const f = (i[a.index][c] - (o[c] + s[c]) / 2) / ((s[c] - o[c]) / 2);
    return f > 0.2 ? "p" : f < -0.2 ? "m" : "o";
  }).join(""), n);
}
const Kr = (e) => e.kind === "hull" ? [] : "shapes" in e ? e.shapes : "shape" in e ? [e.shape] : [];
function Kc(e) {
  const t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), r = (o, s, i) => {
    const a = Kr(o), c = `${s}>${xi(o, !a.length) ?? o.kind}`;
    if (a.length)
      return a.forEach((l, h) => r(l, c, `${i}/${h}`));
    const f = Xt(c).slice(0, 10), u = t.get(f);
    n.set(i, f), u ? u.push(i) : t.set(f, [i]);
  };
  return r(e, "", ""), {
    origins: /* @__PURE__ */ new Map(),
    prefix(o) {
      const s = n.get(o), i = t.get(s);
      return s + (i.length > 1 ? `x${i.indexOf(o)}.${i.length}` : "") + ".";
    }
  };
}
function Wc(e, t, n, r, o, s) {
  const i = e.topology(t), a = i.faces.filter((l) => !l.name);
  if (!a.length || a.length > 2e3)
    return t;
  const c = i.faces.map(() => null);
  if (o === "shell") {
    const l = e.topology(n).faces.filter((g) => $t(g.name)), h = 1e-5 * Math.max(1, s), d = (g, y) => Math.abs(it(g, y)) / (Math.hypot(...g) * Math.hypot(...y) || 1) > 1 - 1e-9, m = (g, y) => {
      if (g.surface !== y.surface)
        return !1;
      if (g.surface === "plane")
        return it(g.normal, y.normal) < -1 + 1e-9 && Math.abs(Math.abs(it(wn(y.point, g.point), g.normal)) - s) < h;
      if (!g.axis || !y.axis || g.radius === void 0 || y.radius === void 0 || Math.abs(Math.abs(g.radius - y.radius) - s) > h)
        return !1;
      const p = wn(y.axis.origin, g.axis.origin);
      return g.surface === "cylinder" ? d(g.axis.direction, y.axis.direction) && Math.hypot(..._r(p, g.axis.direction)) < h * Math.hypot(...g.axis.direction) : (g.surface === "sphere" || g.surface === "torus" && d(g.axis.direction, y.axis.direction)) && Math.hypot(...p) < h;
    };
    for (const g of a) {
      const y = l.filter((p) => m(p, g));
      y.length === 1 && (c[g.index] = wr(r, "along", [y[0].name]));
    }
  } else {
    const l = i.faces.map(() => /* @__PURE__ */ new Set());
    for (const h of i.edges)
      if (h.faces.length === 2) {
        const [d, m] = h.faces;
        for (const [g, y] of [[d, m], [m, d]]) {
          const p = i.faces[y].name;
          $t(p) && l[g].add(p);
        }
      }
    for (const h of a)
      l[h.index].size > 1 && (c[h.index] = wr(r, "between", [...l[h.index]]));
  }
  const f = /* @__PURE__ */ new Map();
  for (const l of c)
    l && f.set(l, (f.get(l) ?? 0) + 1);
  const u = c.map((l) => l && f.get(l) === 1 && l.length <= fs && $t(l) ? l : null);
  return u.some(Boolean) ? e.nameFaces(t, u) : t;
}
function qc(e) {
  const t = Hr(e), n = e.faces.map((a, c) => c).filter((a) => !e.faces[a].name).sort((a, c) => Ar(t[a], t[c])), r = e.faces.map((a, c) => a.name ?? `w${n.indexOf(c)}.${n.length}`), o = /* @__PURE__ */ new Map();
  r.forEach((a, c) => {
    const f = o.get(a);
    f ? f.push(c) : o.set(a, [c]);
  });
  const s = [...r];
  if ([...o.values()].every((a) => a.length === 1))
    return s;
  const i = e.faces.map(() => /* @__PURE__ */ new Set());
  for (const a of e.edges)
    if (a.faces.length === 2) {
      const [c, f] = a.faces;
      c !== f && (i[c].add(r[f]), i[f].add(r[c]));
    }
  for (const a of o.values()) {
    if (a.length === 1)
      continue;
    const c = a.map((u) => Xt([...i[u]].sort().join("&")).slice(0, 8)), f = /* @__PURE__ */ new Map();
    a.forEach((u, l) => {
      const h = f.get(c[l]);
      h ? h.push(u) : f.set(c[l], [u]);
    });
    for (const [u, l] of f)
      l.length === 1 ? s[l[0]] += `~${u}` : [...l].sort((h, d) => Ar(t[h], t[d]) || e.faces[h].area - e.faces[d].area).forEach((h, d) => {
        s[h] += `~${u}~w${d}.${l.length}`;
      });
  }
  return s;
}
function Hs(e) {
  return !["extrude", "profile-extrude", "union", "intersect", "hull", "repeat"].includes(e.kind) && Kr(e).every(Hs);
}
const Co = 16, Ro = 2048, be = (e) => {
  throw new O("unsupported", e);
}, At = (e) => {
  throw new O("invalid-input", e);
};
function St(e, t) {
  t < Co && be(`${e} with ${t} segments is ambiguous for an exact kernel (a polygon or a circle?); use ${Co}+ segments for a true circle, or polygon2d/polyhedron for a polygonal shape.`);
}
const Yc = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], Pr = (e, t) => {
  const n = [];
  for (let r = 0; r < 3; r++)
    for (let o = 0; o < 4; o++)
      n.push(e[r * 4] * t[o] + e[r * 4 + 1] * t[4 + o] + e[r * 4 + 2] * t[8 + o] + (o === 3 ? e[r * 4 + 3] : 0));
  return n;
}, Dt = (e, t) => [0, 1, 2].map((n) => e[n * 4] * t[0] + e[n * 4 + 1] * t[1] + e[n * 4 + 2] * t[2] + e[n * 4 + 3]), Fo = (e) => [1, 0, 0, e[0], 0, 1, 0, e[1], 0, 0, 1, e[2]], Zc = (e) => [e[0], 0, 0, 0, 0, e[1], 0, 0, 0, 0, e[2], 0];
function Rn(e, t) {
  const n = Math.hypot(...e);
  n > 0 || At("Rotation axis must be non-zero.");
  const [r, o, s] = e.map((u) => u / n), i = t * Math.PI / 180, a = Math.cos(i), c = Math.sin(i), f = 1 - a;
  return [f * r * r + a, f * r * o - c * s, f * r * s + c * o, 0, f * r * o + c * s, f * o * o + a, f * o * s - c * r, 0, f * r * s - c * o, f * o * s + c * r, f * s * s + a, 0];
}
const Jc = (e) => Pr(Rn([0, 0, 1], e[2]), Pr(Rn([0, 1, 0], e[1]), Rn([1, 0, 0], e[0])));
function Qc(e) {
  const t = Math.hypot(...e);
  t > 0 || At("Mirror normal must be non-zero.");
  const [n, r, o] = e.map((s) => s / t);
  return [1 - 2 * n * n, -2 * n * r, -2 * n * o, 0, -2 * n * r, 1 - 2 * r * r, -2 * r * o, 0, -2 * n * o, -2 * r * o, 1 - 2 * o * o, 0];
}
function el(e) {
  const [t, n, r, , o, s, i, , a, c, f] = e, u = Math.max(-1, Math.min(1, (t + s + f - 1) / 2)), l = Math.acos(u);
  if (l < 1e-15)
    return null;
  let h = [c - i, r - a, o - n];
  return Math.hypot(...h) < 1e-9 && (h = [[t + 1, o, a], [n, s + 1, c], [r, i, f + 1]].reduce((m, g) => Math.hypot(...g) > Math.hypot(...m) ? g : m)), { axis: h, degrees: l * 180 / Math.PI };
}
function tl(e) {
  const t = [0, 1, 2].map((i) => [e[i], e[4 + i], e[8 + i]]), n = t.map((i) => Math.hypot(...i));
  n.some((i) => !(i > 1e-12)) && At("Affine matrix is singular.");
  for (const [i, a] of [[0, 1], [0, 2], [1, 2]]) {
    const c = t[i][0] * t[a][0] + t[i][1] * t[a][1] + t[i][2] * t[a][2];
    Math.abs(c) > 1e-9 * n[i] * n[a] && be("Affine transforms with shear (non-orthogonal columns) have no exact B-rep lowering here.");
  }
  const r = t[0][0] * (t[1][1] * t[2][2] - t[1][2] * t[2][1]) - t[1][0] * (t[0][1] * t[2][2] - t[0][2] * t[2][1]) + t[2][0] * (t[0][1] * t[1][2] - t[0][2] * t[1][1]), o = [n[0], n[1], r < 0 ? -n[2] : n[2]], s = [0, 1, 2].flatMap((i) => [e[i * 4] / o[0], e[i * 4 + 1] / o[1], e[i * 4 + 2] / o[2], 0]);
  return { scale: o, rotation: s, translate: [e[3], e[7], e[11]] };
}
function Ks(e, t, n, r) {
  const o = e.map((i, a) => {
    if (!i)
      return 0;
    const c = r[a] - n[a];
    return c < 1e-12 && At("Cannot resize a degenerate shape."), i / c;
  }), s = Math.max(...o) || 1;
  return o.map((i, a) => e[a] ? i : t?.[a] ? s : 1);
}
function qe(e, t) {
  switch (t.kind) {
    case "empty":
      return null;
    case "polygon":
      return e.profile.polygon(t.contours);
    case "circle":
      return St("circle2d", t.segments), e.profile.circle(t.radius);
    case "rectangle":
      return e.profile.rectangle(t.size[0], t.size[1], t.center);
    case "move": {
      const n = qe(e, t.profile);
      return n && e.profile.translate(n, t.vector);
    }
    case "rotate": {
      const n = qe(e, t.profile);
      return n && e.profile.rotate(n, t.angle);
    }
    case "scale": {
      const n = qe(e, t.profile);
      return n && e.profile.scale(n, t.vector);
    }
    case "affine": {
      const n = qe(e, t.profile);
      if (!n)
        return null;
      const [r, o, s, i, a, c] = t.matrix, f = Math.hypot(r, i), u = Math.hypot(o, a);
      f > 1e-12 && u > 1e-12 || At("2D affine matrix is singular."), Math.abs(r * o + i * a) > 1e-9 * f * u && be("2D affine transforms with shear have no exact lowering here.");
      const l = r * a - o * i;
      return e.profile.translate(e.profile.rotate(e.profile.scale(n, [f, l < 0 ? -u : u]), Math.atan2(i, r) * 180 / Math.PI), [s, c]);
    }
    case "resize": {
      const n = qe(e, t.profile);
      if (!n)
        return null;
      const r = e.profile.bounds(n), o = Ks(t.size, t.auto, r.min, r.max);
      return e.profile.scale(n, [o[0], o[1]]);
    }
    case "offset": {
      t.round && St("offset2d", t.segments);
      const n = qe(e, t.profile);
      return n && e.profile.offset(n, t.distance, t.round);
    }
    case "text":
      return be("text2d needs a font outline path, and the exact kernel package ships no font.");
    case "minkowski":
      return be("minkowski2d has no exact lowering (planar Minkowski sums of curved profiles are not exposed by this kernel adapter).");
    case "union":
    case "subtract":
    case "intersect":
    case "hull": {
      const n = t.profiles.map((s) => qe(e, s)), r = n.filter((s) => s !== null);
      if (t.kind === "union")
        return r.length ? e.profile.union(r[0], ...r.slice(1)) : null;
      if (t.kind === "hull")
        return r.length ? e.profile.hull(...r) : null;
      if (t.kind === "intersect")
        return n.some((s) => s === null) || !r.length ? null : e.profile.intersect(r[0], ...r.slice(1));
      if (!n[0])
        return null;
      const o = n.slice(1).filter((s) => s !== null);
      return o.length ? e.profile.subtract(n[0], ...o) : n[0];
    }
    default:
      return be(`Profile '${t.kind}' has no exact lowering.`);
  }
}
function Lt(e) {
  switch (e.kind) {
    case "polygon":
      return e.contours.flat();
    case "rectangle": {
      const [t, n] = e.size, r = e.center ? -t / 2 : 0, o = e.center ? -n / 2 : 0;
      return [[r, o], [r + t, o], [r + t, o + n], [r, o + n]];
    }
    case "move":
      return Lt(e.profile).map(([t, n]) => [t + e.vector[0], n + e.vector[1]]);
    case "scale":
      return Lt(e.profile).map(([t, n]) => [t * e.vector[0], n * e.vector[1]]);
    case "rotate": {
      const t = e.angle * Math.PI / 180, n = Math.cos(t), r = Math.sin(t);
      return Lt(e.profile).map(([o, s]) => [n * o - r * s, r * o + n * s]);
    }
    case "affine": {
      const t = e.matrix;
      return Lt(e.profile).map(([n, r]) => [t[0] * n + t[1] * r + t[2], t[3] * n + t[4] * r + t[5]]);
    }
    case "union":
    case "hull":
      return e.profiles.flatMap(Lt);
    case "empty":
      return [];
    default:
      return be(`hull of an extruded '${e.kind}' profile has no exact lowering (only straight-edged profiles).`);
  }
}
function Or(e, t, n) {
  const r = (o, s) => Or(s, Pr(t, o), n);
  switch (e.kind) {
    case "empty":
      return;
    case "union":
    case "hull":
      for (const o of e.shapes)
        Or(o, t, n);
      return;
    case "move":
      return r(Fo(e.vector), e.shape);
    case "rotate":
      return r(Jc(e.vector), e.shape);
    case "scale":
      return r(Zc(e.vector), e.shape);
    case "mirror":
      return r(Qc(e.vector), e.shape);
    case "axisRotate":
      return r(Rn(e.vector, e.angle), e.shape);
    case "affine":
      return r(e.matrix.slice(0, 12), e.shape);
    case "repeat":
      for (let o = 0; o < e.count; o++)
        r(Fo(e.step.map((s) => s * o)), e.shape);
      return;
    case "box": {
      const [o, s, i] = e.size.map((a) => a / 2);
      for (const a of [-o, o])
        for (const c of [-s, s])
          for (const f of [-i, i])
            n.points.push(Dt(t, [a, c, f]));
      return;
    }
    case "polyhedron":
      for (const o of e.points)
        n.points.push(Dt(t, o));
      return;
    case "extrude":
      for (const [o, s] of e.points)
        for (const i of [0, e.height])
          n.points.push(Dt(t, [o, s, i]));
      return;
    case "profile-extrude": {
      e.twist !== 0 && be("hull of a twisted extrusion has no exact lowering.");
      for (const [o, s] of Lt(e.profile))
        n.points.push(Dt(t, [o, s, 0])), n.points.push(Dt(t, [o * e.scaleTop[0], s * e.scaleTop[1], e.height]));
      return;
    }
    case "sphere": {
      St("sphere", e.segments);
      const o = [0, 1, 2].map((s) => Math.hypot(t[s], t[4 + s], t[8 + s]));
      Math.max(...o) - Math.min(...o) > 1e-12 * Math.max(...o) && be("hull of a non-uniformly scaled sphere (an ellipsoid) has no exact lowering."), n.spheres.push({ centre: Dt(t, [0, 0, 0]), radius: e.radius * o[0] });
      return;
    }
    default:
      be(`hull of '${e.kind}' has no exact lowering (supported: polyhedral solids, or equal spheres at the corners of a box).`);
  }
}
function nl(e, t, n) {
  const r = { points: [], spheres: [] };
  for (const m of t)
    Or(m, Yc, r);
  if (r.points.length && r.spheres.length && be("hull mixing spheres and polyhedral solids has no exact lowering."), r.points.length) {
    const m = Ps(r.points), g = e.polyhedron(m.points, m.faces);
    return n === void 0 ? g : Xc(e, g, r.points, n);
  }
  if (!r.spheres.length)
    return null;
  const o = r.spheres[0].radius;
  r.spheres.some((m) => Math.abs(m.radius - o) > 1e-12 * o) && be("hull of spheres with different radii has no exact lowering.");
  const s = r.spheres.map((m) => m.centre), i = [0, 1, 2].map((m) => Math.min(...s.map((g) => g[m]))), a = [0, 1, 2].map((m) => Math.max(...s.map((g) => g[m]))), c = a.map((m, g) => m - i[g]), f = 1e-9 * Math.max(1, ...c);
  if (c.every((m) => m <= f))
    return e.translate(n === void 0 ? e.sphere(o) : Xs(e, e.sphere(o), n), i);
  const u = (m) => [m & 1 ? a[0] : i[0], m & 2 ? a[1] : i[1], m & 4 ? a[2] : i[2]];
  (![0, 1, 2, 3, 4, 5, 6, 7].every((m) => s.some((g) => g.every((y, p) => Math.abs(y - u(m)[p]) <= f))) || c.some((m) => m <= f)) && be("hull of spheres is lowered exactly only when the centres span an axis-aligned box (an all-edge fillet).");
  const h = e.box(c.map((m) => m + 2 * o)), d = e.fillet(h, o, "all");
  return e.translate(n === void 0 ? d : Hc(e, d, n), i.map((m, g) => m + c[g] / 2));
}
function Ws(e, t, n) {
  const r = e.profile.bounds(t), o = r.max[0] <= 0;
  r.min[0] < -1e-8 && !o && At("Revolved profiles must stay on one side of the radial axis.");
  const s = Math.abs(n);
  s > 360 && At("Revolution angle exceeds 360 degrees.");
  let i = e.revolve(o ? e.profile.scale(t, [-1, 1]) : t, n);
  return o && s !== 360 && (i = e.rotate(i, [0, 0, 1], 180)), i;
}
function rl(e, t, n) {
  const { scale: r, rotation: o, translate: s } = tl(n);
  let i = r.every((c) => Math.abs(c - 1) < 1e-15) ? t : e.scale(t, r);
  const a = el(o);
  return a && (i = e.rotate(i, a.axis, a.degrees)), s.some((c) => c !== 0) ? e.translate(i, s) : i;
}
function Wr(e, t, n) {
  const r = n && ("names" in n ? n : { names: n, at: "", calls: "" }), o = r && `${r.calls}>${to(t) ?? ""}`, s = (u) => r && { names: r.names, at: `${r.at}/${u}`, calls: o }, i = (u, l = s(0)) => Wr(e, u, l), a = r && Kr(t).length === 0 ? r.names.prefix(r.at) : void 0, c = (u) => {
    if (a === void 0)
      return u;
    const { faces: l } = e.topology(u), h = Xt(o);
    for (const d of l)
      r.names.origins.set(`${a}${d.index}.${l.length}`, `${h}.${d.index}/${l.length}`);
    return Xs(e, u, a);
  }, f = (u) => {
    const l = qe(e, u);
    return l ? e.profile.bounds(l) : void 0;
  };
  switch (t.kind) {
    case "empty":
      return null;
    case "box":
      return c(e.box(t.size));
    case "cylinder":
      return St("cylinder", t.segments), c(e.cylinder(t.radius, t.height));
    case "frustum":
      return St("frustum", t.segments), c(e.cone(t.bottom, t.top, t.height));
    case "sphere":
      return St("sphere", t.segments), c(e.sphere(t.radius));
    case "extrude": {
      const u = e.extrude(e.profile.polygon([t.points]), t.height);
      return a === void 0 ? u : Vn(e, u, js(t.points), a);
    }
    case "profile-extrude": {
      t.twist !== 0 && be("Twisted extrusions (extrudeProfile twist) have no exact lowering yet (would need a helical sweep)."), (t.scaleTop[0] !== 1 || t.scaleTop[1] !== 1) && be("Tapered extrusions (extrudeProfile top scale) have no exact lowering yet (would need a ruled loft).");
      const u = qe(e, t.profile), l = u && e.extrude(u, t.height);
      return l && a !== void 0 ? Vn(e, l, Gt(t.profile, f), a) : l;
    }
    case "revolve": {
      if (St("revolve", t.segments), t.angle === 0)
        return null;
      const u = qe(e, t.profile), l = u && Ws(e, u, t.angle);
      return l && a !== void 0 ? Nr(e, l, Gt(t.profile, f), e.profile.bounds(u).max[0] <= 0, a) : l;
    }
    case "polyhedron": {
      if (t.smooth) {
        const l = il(e, t.smooth, t.closest);
        return a === void 0 ? l : Oo(e, l, t.closest ?? t.smooth, a);
      }
      if (t.ruled) {
        const l = sl(e, t.closest ?? t.ruled, t.points, t.faces, t.closest ? "closest" : "authored");
        return a === void 0 ? l : Oo(e, l, t.closest ?? t.ruled, a);
      }
      const u = (l) => a === void 0 ? l : Vc(e, l, t.points, t.faces, a);
      if (t.faces.length > Ro && be(`A polyhedron of ${t.faces.length} faces exceeds the exact faceted-solid budget (${Ro} faces).`), Aa(t.points, t.faces)) {
        const l = Ps(t.points);
        return u(e.polyhedron(l.points, l.faces));
      }
      return u(e.polyhedron(t.points, t.faces));
    }
    case "union":
    case "subtract":
    case "intersect": {
      const u = ([y, p]) => y.kind === "union" ? y.shapes.flatMap((w, x) => u([w, p && { names: p.names, at: `${p.at}/${x}`, calls: `${p.calls}>${to(y) ?? ""}` }])) : [[y, p]], l = t.shapes.map((y, p) => [y, s(p)]), d = (t.kind === "subtract" ? [l[0], ...l.slice(1).flatMap(u)] : l).map(([y, p]) => i(y, p)), m = d.filter((y) => y !== null);
      if (t.kind === "union")
        return m.length ? e.union(m[0], ...m.slice(1)) : null;
      if (t.kind === "intersect")
        return d.some((y) => y === null) || !m.length ? null : e.intersect(m[0], ...m.slice(1));
      if (!d[0])
        return null;
      const g = d.slice(1).filter((y) => y !== null);
      return g.length ? e.subtract(d[0], ...g) : d[0];
    }
    case "hull":
      return nl(e, t.shapes, a);
    case "minkowski":
      return be("minkowski has no exact lowering (a general Minkowski sum is not a B-rep operation of this adapter; use fillet/offset intent instead).");
    case "move": {
      const u = i(t.shape);
      return u && e.translate(u, t.vector);
    }
    case "rotate": {
      const u = i(t.shape);
      if (!u)
        return null;
      let l = u;
      for (const [h, d] of [[[1, 0, 0], t.vector[0]], [[0, 1, 0], t.vector[1]], [[0, 0, 1], t.vector[2]]])
        d && (l = e.rotate(l, h, d));
      return l;
    }
    case "scale": {
      const u = i(t.shape);
      return u && e.scale(u, t.vector);
    }
    case "mirror": {
      const u = i(t.shape);
      return u && e.mirror(u, t.vector);
    }
    case "axisRotate": {
      const u = i(t.shape);
      return u && (t.angle ? e.rotate(u, t.vector, t.angle) : u);
    }
    case "affine": {
      const u = i(t.shape);
      return u && rl(e, u, t.matrix.slice(0, 12));
    }
    case "resize": {
      const u = i(t.shape);
      if (!u)
        return null;
      const l = e.bbox(u);
      return e.scale(u, Ks(t.vector, t.auto, l.min, l.max));
    }
    case "repeat": {
      const u = t.count >= 1 ? i(t.shape) : null;
      if (!u)
        return null;
      const l = r && e.topology(u).faces.map((m) => m.name);
      if (r)
        for (const m of l) {
          const g = m && r.names.origins.get(m);
          if (g)
            for (let y = 0; y < t.count; y++)
              r.names.origins.set(`${m}~${y}`, `${g}~${y}`);
        }
      const h = (m) => l ? e.nameFaces(u, l.map((g) => g && `${g}~${m}`)) : u, d = Array.from({ length: t.count }, (m, g) => g === 0 ? h(g) : e.translate(h(g), t.step.map((y) => y * g)));
      return d.length > 1 ? e.union(d[0], ...d.slice(1)) : d[0];
    }
    default:
      return be(`CAD Script '${t.kind}' has no exact lowering.`);
  }
}
function ol(e, t) {
  let n = 0;
  for (const r of t)
    for (let o = 1; o + 1 < r.length; o++) {
      const s = e[r[0]], i = e[r[o]], a = e[r[o + 1]];
      n += s[0] * (i[1] * a[2] - i[2] * a[1]) - s[1] * (i[0] * a[2] - i[2] * a[0]) + s[2] * (i[0] * a[1] - i[1] * a[0]);
    }
  return n / 6;
}
function sl(e, t, n, r, o = "authored") {
  const s = e.loft(t.map((c) => ({ profile: e.profile.polygon([c.map((f) => [f[0], f[1]])]), at: [0, 0, c[0][2]] })), o === "closest" ? { ruled: !0, pairing: o } : { ruled: !0 }), i = ol(n, r), a = e.volume(s);
  if (!(Math.abs(a - i) <= 1e-7 * Math.abs(i)))
    throw s.dispose(), new O("kernel-failure", `The ruled loft's volume ${a} differs from its faceted volume ${i}; the kernel did not keep the vertex correspondence.`);
  return s;
}
function il(e, t, n) {
  const r = e.loft((n ?? t).map((i) => ({ profile: e.profile.polygon([i.map((a) => [a[0], a[1]])]), at: [0, 0, i[0][2]] })), n ? { ruled: !1, pairing: "closest" } : { ruled: !1 }), o = Mi(vi(t)), s = e.volume(r);
  if (!(Math.abs(s - o) <= 1e-7 * Math.abs(o)))
    throw r.dispose(), new O("kernel-failure", `The smooth loft's volume ${s} differs from the volume ${o} of the surface CAD Script defines; the kernel built another surface.`);
  return r;
}
function mu(e, t) {
  let n;
  try {
    n = hs(t).shape;
  } catch (o) {
    throw o instanceof bi ? new O("invalid-input", `CAD Script: ${o.message}`, { cause: o }) : o;
  }
  const r = e.scope(() => Wr(e, n));
  if (!r)
    throw new O("invalid-input", "The program produces no solid.");
  if (!(e.volume(r) > 0))
    throw r.dispose(), new O("kernel-failure", "The exact result has no positive volume.");
  return r;
}
const pu = (e) => ({ version: 1, language: "brickwright-cad-script", source: e, parameters: {} }), al = 8, Xe = (e, t, n) => (t.x - e.x) * (n.y - e.y) - (t.y - e.y) * (n.x - e.x), an = (e, t) => e.x === t.x && e.y === t.y;
function cl(e, t) {
  let n = 0;
  for (let r = 0, o = t.length - 1; r < t.length; o = r++)
    n += e[2 * t[o]] * e[2 * t[r] + 1] - e[2 * t[r]] * e[2 * t[o] + 1];
  return n / 2;
}
function Do(e, t, n) {
  let r, o;
  for (const s of t) {
    const i = { i: s, x: e[2 * s], y: e[2 * s + 1], removed: !1 };
    r ? (o.next = i, i.prev = o) : r = i, o = i, n.push(i);
  }
  return o.next = r, r.prev = o, r;
}
function sr(e, t) {
  const n = e.prev, r = e.next;
  return Xe(n, e, r) >= 0 ? Xe(e, r, t) > 0 && Xe(e, t, n) > 0 : !(Xe(e, n, t) > 0 && Xe(e, t, r) > 0);
}
function qs(e, t, n, r, o) {
  const s = Xe(e, t, r), i = Xe(t, n, r), a = Xe(n, e, r);
  return o ? s > 0 && i > 0 && a > 0 : s >= 0 && i >= 0 && a >= 0;
}
function ll(e, t, n) {
  const r = { ...e }, o = { ...t }, s = e.next, i = t.prev;
  e.next = t, t.prev = e, r.next = s, s.prev = r, o.next = r, r.prev = o, i.next = o, o.prev = i, n.push(r, o);
}
function fl(e, t) {
  let n, r = 1 / 0, o = t;
  do {
    const f = o.next;
    if (o.y <= e.y && e.y < f.y || f.y <= e.y && e.y < o.y) {
      const u = o.y === e.y ? o.x : f.y === e.y ? f.x : o.x + (e.y - o.y) * (f.x - o.x) / (f.y - o.y);
      if (u === e.x)
        return;
      u > e.x && u < r && (r = u, n = o.y === e.y ? o : f.y === e.y ? f : o.x > f.x ? o : f);
    }
    o = f;
  } while (o !== t);
  if (!n)
    return;
  const s = { x: r, y: e.y };
  let i = n, a = -1 / 0, c = 1 / 0;
  if (n.x !== r || n.y !== e.y) {
    a = (n.x - e.x) / Math.hypot(n.x - e.x, n.y - e.y), c = Math.hypot(n.x - e.x, n.y - e.y);
    const [f, u, l] = Xe(e, s, n) > 0 ? [e, s, n] : [e, n, s];
    o = t;
    do {
      if (o !== n && !an(o, n) && qs(f, u, l, o, !1) && !(o.x === e.x && o.y === e.y)) {
        const h = Math.hypot(o.x - e.x, o.y - e.y), d = (o.x - e.x) / h;
        (d > a || d === a && h < c) && sr(o, e) && (i = o, a = d, c = h);
      }
      o = o.next;
    } while (o !== t);
  }
  if (!sr(i, e)) {
    o = t;
    do {
      if (an(o, i) && sr(o, e))
        return o;
      o = o.next;
    } while (o !== t);
    return;
  }
  return i;
}
function ul(e, t) {
  if (!t.length || t.some((M) => M.length < 3))
    return null;
  const n = [], r = t.map((M) => cl(e, M));
  if (!(Math.abs(r[0]) > 0))
    return null;
  const o = t.map((M, T) => T === 0 == r[T] > 0 ? M : [...M].reverse()), s = Do(e, o[0], n), i = o.slice(1).map((M) => {
    const T = Do(e, M, n);
    let I = T, _ = T.next;
    for (; _ !== T; )
      (_.x > I.x || _.x === I.x && _.y > I.y) && (I = _), _ = _.next;
    return I;
  });
  i.sort((M, T) => T.x - M.x || T.y - M.y);
  for (const M of i) {
    const T = fl(M, s);
    if (!T)
      return null;
    ll(T, M, n);
  }
  let a = 1 / 0, c = 1 / 0, f = -1 / 0, u = -1 / 0;
  for (const M of n)
    M.x < a && (a = M.x), M.y < c && (c = M.y), M.x > f && (f = M.x), M.y > u && (u = M.y);
  const l = Math.max(1, Math.min(1024, Math.ceil(Math.sqrt(n.length / 2)))), h = (f - a) / l || 1, d = (u - c) / l || 1, m = (M, T, I) => Math.min(l - 1, Math.max(0, Math.floor((M - T) / I))), g = Array.from({ length: l * l }, () => []);
  for (const M of n)
    g[m(M.y, c, d) * l + m(M.x, a, h)].push(M);
  const y = (M, T) => {
    const I = M.prev, _ = M.next, C = Xe(I, M, _);
    if (T ? C < 0 : C <= 0)
      return !1;
    const z = m(Math.min(I.x, M.x, _.x), a, h), L = m(Math.max(I.x, M.x, _.x), a, h), A = m(Math.min(I.y, M.y, _.y), c, d), N = m(Math.max(I.y, M.y, _.y), c, d);
    for (let k = A; k <= N; k++)
      for (let R = z; R <= L; R++)
        for (const B of g[k * l + R])
          if (!(B.removed || B === I || B === M || B === _ || an(B, I) || an(B, M) || an(B, _)) && qs(I, M, _, B, !1))
            return !1;
    return !0;
  }, p = [];
  let w = s, x = w, v = !1, b = 0;
  {
    let M = s;
    do
      b++, M = M.next;
    while (M !== s);
  }
  for (; b > 3; ) {
    if (y(w, v)) {
      p.push(w.prev.i, w.i, w.next.i), w.removed = !0, w.prev.next = w.next, w.next.prev = w.prev, b--, w = w.next, x = w, v = !1;
      continue;
    }
    if (w = w.next, w === x) {
      if (v)
        return null;
      v = !0;
    }
  }
  if (Xe(w.prev, w, w.next) < 0)
    return null;
  p.push(w.prev.i, w.i, w.next.i);
  const S = r.reduce((M, T, I) => M + (I === 0 ? Math.abs(T) : -Math.abs(T)), 0);
  let $ = 0;
  for (let M = 0; M < p.length; M += 3) {
    const T = p[M], I = p[M + 1], _ = p[M + 2];
    $ += ((e[2 * I] - e[2 * T]) * (e[2 * _ + 1] - e[2 * T + 1]) - (e[2 * I + 1] - e[2 * T + 1]) * (e[2 * _] - e[2 * T])) / 2;
  }
  return Math.abs($ - S) <= 1e-9 * Math.abs(r[0]) + 1e-12 ? p : null;
}
const Ys = (e) => {
  const t = e.part;
  return t && typeof t.faces == "function" ? t : void 0;
};
class xn {
  constructor() {
    le(this, "buckets", /* @__PURE__ */ new Map());
  }
  static hash(t, n, r) {
    return Math.imul(t | 0, 73856093) ^ Math.imul(n | 0, 19349663) ^ Math.imul(r | 0, 83492791) ^ Math.imul(Math.floor(t / 4294967296) | 0, 2654435761);
  }
  get(t, n, r) {
    const o = this.buckets.get(xn.hash(t, n, r));
    if (o) {
      for (let s = 0; s < o.length; s += 4)
        if (o[s] === t && o[s + 1] === n && o[s + 2] === r)
          return o[s + 3];
    }
  }
  set(t, n, r, o) {
    const s = xn.hash(t, n, r), i = this.buckets.get(s);
    i ? i.push(t, n, r, o) : this.buckets.set(s, [t, n, r, o]);
  }
}
const mt = (e, t) => e * 67108864 + t, Yn = class Yn {
  constructor() {
    le(this, "positions", []);
    le(this, "cells", new xn());
  }
  add(t, n, r) {
    const o = Yn.Q, s = Math.round(t / o), i = Math.round(n / o), a = Math.round(r / o);
    let c = this.cells.get(s, i, a);
    if (c !== void 0)
      return c;
    const f = t / o - s, u = n / o - i, l = r / o - a, h = Math.abs(f) > 0.4 ? Math.sign(f) : 0, d = Math.abs(u) > 0.4 ? Math.sign(u) : 0, m = Math.abs(l) > 0.4 ? Math.sign(l) : 0;
    if (h || d || m) {
      for (const g of h ? [0, h] : [0])
        for (const y of d ? [0, d] : [0])
          for (const p of m ? [0, m] : [0])
            if (c = this.cells.get(s + g, i + y, a + p), c !== void 0)
              return this.cells.set(s, i, a, c), c;
    }
    return c = this.positions.length / 3, this.positions.push(t, n, r), this.cells.set(s, i, a, c), c;
  }
};
le(Yn, "Q", 1e-6);
let Cr = Yn;
function hl(e) {
  const t = Ys(e);
  if (!t)
    return !1;
  for (const n of t.faces())
    if (n.geomType === "plane" && n.wires().length >= al)
      return !0;
  return !1;
}
function Nt(e, t, n) {
  const r = Ys(t);
  if (!r)
    return;
  const o = [...r.faces()], s = new Cr(), i = [], a = n.faces ? [] : void 0, c = a ? new Map(o.map((p, w) => [p._identity(), w])) : void 0;
  let f = 0;
  const u = (p) => {
    if (a && c)
      for (f = c.get(p._identity()); a.length < i.length / 3; )
        a.push(f);
  }, l = /* @__PURE__ */ new Map(), h = (p) => {
    const w = new Uint32Array(p.vertices.length / 3);
    for (let b = 0; b < w.length; b++)
      w[b] = s.add(p.vertices[3 * b], p.vertices[3 * b + 1], p.vertices[3 * b + 2]);
    const x = /* @__PURE__ */ new Set(), v = [];
    for (let b = 0; b < p.triangles.length; b += 3) {
      const S = w[p.triangles[b]], $ = w[p.triangles[b + 1]], M = w[p.triangles[b + 2]];
      S === $ || $ === M || M === S || (i.push(S, $, M), x.add(mt(S, $)), x.add(mt($, M)), x.add(mt(M, S)));
    }
    for (const b of x) {
      const S = Math.floor(b / 67108864), $ = b - S * 67108864;
      x.has(mt($, S)) || v.push([S, $]);
    }
    return v;
  }, d = [], m = n.bands !== !1 ? ml(o, n) : /* @__PURE__ */ new Map();
  for (const p of o) {
    if (p.geomType === "plane") {
      d.push(p);
      continue;
    }
    l.set(p._identity(), h(m.get(p._identity()) ?? p.mesh(n.tolerance, n.angleDeg))), u(p);
  }
  const g = m.size;
  let y = 0;
  for (const p of d) {
    const w = gl(p, s, l), x = p.normalAt(), v = [x.x, x.y, x.z], b = Math.abs(v[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], S = Jn(It(b, v)), $ = It(v, S);
    let M = null;
    if (w && w.length === p.wires().length) {
      const T = [...new Set(w.flat())], I = new Map(T.map((z, L) => [z, L])), _ = new Float64Array(2 * T.length);
      T.forEach((z, L) => {
        const A = s.positions;
        _[2 * L] = A[3 * z] * S[0] + A[3 * z + 1] * S[1] + A[3 * z + 2] * S[2], _[2 * L + 1] = A[3 * z] * $[0] + A[3 * z + 1] * $[1] + A[3 * z + 2] * $[2];
      });
      const C = ul(_, w.map((z) => z.map((L) => I.get(L))));
      C && (M = C.map((z) => T[z]));
    }
    M ? i.push(...M) : (y++, h(p.mesh(n.tolerance, n.angleDeg))), u(p);
  }
  return { positions: s.positions, indices: i, planar: d.length - y, planarFallbacks: y, bands: g, ...a ? { faceOf: a } : {} };
}
const dl = (e, t) => `${Math.round(e.x * 1e6)},${Math.round(e.y * 1e6)},${Math.round(e.z * 1e6)},${Math.round(t * 1e6)}`, Mt = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], kt = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]];
function ml(e, t) {
  const n = /* @__PURE__ */ new Map();
  for (const o of e) {
    const s = o.geomType;
    if (s !== "cylinder" && s !== "cone" && s !== "torus" && s !== "revolution")
      continue;
    const i = [...o.edges()], a = o._identity();
    if (i.length !== 2)
      continue;
    const c = [], f = [], u = [];
    for (const h of i) {
      if (h.geomType !== "circle" || !h.isClosed)
        break;
      const d = [...h.faces()].filter((p) => p._identity() !== a);
      if (d.length !== 1)
        break;
      const m = h.arcCenter, g = h.normal, y = h.radius;
      if (!(y > 0))
        break;
      c.push({ center: [m.x, m.y, m.z], radius: y, normal: Jn([g.x, g.y, g.z]) }), f.push(dl(m, y)), u.push(d[0]);
    }
    if (c.length !== 2 || f[0] === f[1] || Math.abs(Mt(c[0].normal, c[1].normal)) < 1 - 1e-9)
      continue;
    let l;
    try {
      l = [0.5, 0.1, 0.25, 0.4, 0.6, 0.75, 0.9].map((h) => {
        const d = o.positionAt(h, h);
        return [d.x, d.y, d.z];
      });
    } catch {
      continue;
    }
    n.set(a, { face: o, id: a, keys: f, others: u, circles: c, samples: l });
  }
  const r = /* @__PURE__ */ new Map();
  for (; ; ) {
    for (let c = !0; c; ) {
      c = !1;
      for (const [f, u] of n)
        u.others.some((l) => l.geomType !== "plane" && !n.has(l._identity())) && (n.delete(f), c = !0);
    }
    const o = /* @__PURE__ */ new Map(), s = (c) => {
      let f = o.get(c) ?? c;
      for (; f !== (o.get(f) ?? f); )
        f = o.get(f);
      return o.set(c, f), f;
    };
    for (const c of n.values()) {
      const f = s(c.keys[0]), u = s(c.keys[1]);
      f !== u && o.set(f, u);
    }
    const i = /* @__PURE__ */ new Map();
    for (const c of n.values()) {
      const f = s(c.keys[0]), u = i.get(f);
      u ? u.push(c) : i.set(f, [c]);
    }
    const a = [];
    r.clear();
    for (const c of i.values()) {
      const f = pl(c, t);
      if (f)
        for (const [u, l] of f)
          r.set(u, l);
      else
        a.push(...c.map((u) => u.id));
    }
    if (!a.length)
      return r;
    for (const c of a)
      n.delete(c);
  }
}
function pl(e, t) {
  const n = e[0].circles[0].center, r = e[0].circles[0].normal, o = Math.max(1, ...e.flatMap((y) => y.circles.map((p) => p.radius))), s = (y) => {
    const p = kt(y, n), w = Mt(p, r);
    return [Math.hypot(p[0] - w * r[0], p[1] - w * r[1], p[2] - w * r[2]), w];
  }, i = t.angleDeg * Math.PI / 180, a = /* @__PURE__ */ new Map();
  for (const y of e) {
    for (const k of y.circles) {
      if (Math.abs(Mt(k.normal, r)) < 1 - 1e-9)
        return;
      const R = kt(k.center, n), B = Mt(R, r);
      if (Math.hypot(R[0] - B * r[0], R[1] - B * r[1], R[2] - B * r[2]) > 1e-7 * o)
        return;
    }
    const [p, w] = [y.circles[0].radius, Mt(kt(y.circles[0].center, n), r)], [x, v] = [y.circles[1].radius, Mt(kt(y.circles[1].center, n), r)], b = 1e-6 * o, S = y.samples.map(s), [$, M] = S[0];
    let T;
    const I = x - p, _ = v - w, C = $ - p, z = M - w, L = 2 * (I * z - _ * C), A = Math.hypot(I, _);
    if (!(A > b))
      return;
    const N = Math.abs(L) / A <= 2 * b;
    if (N || y.face.geomType === "cylinder" || y.face.geomType === "cone") {
      if (!N)
        return;
      for (const [k, R] of S)
        if (Math.abs((k - p) * _ - (R - w) * I) / A > b)
          return;
      if (y.face.geomType === "cylinder" && (Math.abs(p - x) > b || Math.abs(y.face.radius - p) > b))
        return;
      T = [[p, w], [x, v]];
    } else {
      const k = I * I + _ * _, R = C * C + z * z, B = (z * k - _ * R) / L, X = (I * R - C * k) / L, oe = p + B, pe = w + X, Me = Math.hypot(B, X);
      if (!(Me > b) || !Number.isFinite(Me))
        return;
      for (const [ge, ye] of S)
        if (Math.abs(Math.hypot(ge - oe, ye - pe) - Me) > b)
          return;
      const We = (ge, ye) => Math.atan2(ye - pe, ge - oe), Te = (ge) => (ge % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), ve = We(p, w);
      let ne = Te(We(x, v) - ve);
      Te(We($, M) - ve) > ne && (ne -= 2 * Math.PI);
      for (const [ge, ye] of S)
        if ((ne > 0 ? Te(We(ge, ye) - ve) : Te(ve - We(ge, ye))) > Math.abs(ne) + 1e-9)
          return;
      const lt = Math.min(i, 2 * Math.acos(Math.max(-1, 1 - t.tolerance / Me))), De = Math.max(1, Math.ceil(Math.abs(ne) / lt - 1e-9));
      T = Array.from({ length: De + 1 }, (ge, ye) => ye === 0 ? [p, w] : ye === De ? [x, v] : [oe + Me * Math.cos(ve + ne * ye / De), pe + Me * Math.sin(ve + ne * ye / De)]);
    }
    if (T.some(([k]) => !(k > b)))
      return;
    a.set(y.id, T);
  }
  const c = [...a.values()].flat().map(([y]) => y), f = Math.max(8, Math.ceil(360 / t.angleDeg - 1e-9), ...c.map((y) => Math.ceil(Math.PI / Math.max(Math.acos(Math.max(-1, 1 - t.tolerance / y)), 1e-9))));
  if (f > 4096)
    return;
  const u = Math.abs(r[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], l = Jn(It(u, r)), h = It(r, l), d = Array.from({ length: f }, (y, p) => Math.cos(2 * Math.PI * p / f)), m = Array.from({ length: f }, (y, p) => Math.sin(2 * Math.PI * p / f)), g = /* @__PURE__ */ new Map();
  for (const y of e) {
    const p = a.get(y.id), w = new Float64Array(3 * f * p.length);
    p.forEach(([A, N], k) => {
      for (let R = 0; R < f; R++)
        for (let B = 0; B < 3; B++)
          w[3 * (k * f + R) + B] = n[B] + N * r[B] + A * (d[R] * l[B] + m[R] * h[B]);
    });
    const x = Math.floor((p.length - 1) / 2), v = x * f, b = v + 1, S = v + f + 1, $ = (A) => [w[3 * A], w[3 * A + 1], w[3 * A + 2]], M = $(v), T = $(b), I = $(S), _ = [0, 1, 2].map((A) => (M[A] + T[A] + I[A]) / 3);
    let C;
    try {
      C = y.face.normalAt(_);
    } catch {
      return;
    }
    const z = Mt(It(kt(T, M), kt(I, M)), [C.x, C.y, C.z]);
    if (!z)
      return;
    const L = new Uint32Array(6 * f * (p.length - 1));
    for (let A = 0; A + 1 < p.length; A++)
      for (let N = 0; N < f; N++) {
        const k = A * f + N, R = A * f + (N + 1) % f, B = k + f, X = R + f;
        L.set(z > 0 ? [k, R, X, k, X, B] : [k, X, R, k, B, X], 6 * (A * f + N));
      }
    g.set(y.id, { vertices: w, triangles: L });
  }
  return g;
}
const It = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Jn = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return e.map((n) => n / t);
};
function gl(e, t, n) {
  const r = e._identity(), o = e.normalAt(), s = /* @__PURE__ */ new Set(), i = t.positions;
  let a;
  const c = /* @__PURE__ */ new Set();
  for (const b of e.edges()) {
    const S = [...b.faces()].filter((M) => M._identity() !== r);
    if (S.length !== 1)
      return;
    const $ = S[0];
    if ($.geomType === "plane") {
      if (!(b._isStraight ? b._isStraight() : b.geomType === "line"))
        return;
      const M = b.start, T = b.end, I = t.add(M.x, M.y, M.z), _ = t.add(T.x, T.y, T.z);
      a ?? (a = o.x * M.x + o.y * M.y + o.z * M.z), I !== _ && s.add(I < _ ? `${I},${_}` : `${_},${I}`);
    } else if (c.add($._identity()), a === void 0) {
      const M = b.start;
      a = o.x * M.x + o.y * M.y + o.z * M.z;
    }
  }
  if (a === void 0)
    return;
  const f = 2e-5 + 1e-9 * Math.abs(a), u = (b) => Math.abs(o.x * i[3 * b] + o.y * i[3 * b + 1] + o.z * i[3 * b + 2] - a) <= f;
  for (const b of c) {
    const S = n.get(b);
    if (!S)
      return;
    for (const [$, M] of S)
      u($) && u(M) && s.add($ < M ? `${$},${M}` : `${M},${$}`);
  }
  const l = /* @__PURE__ */ new Map();
  for (const b of s) {
    const [S, $] = b.split(",").map(Number);
    for (const [M, T] of [[S, $], [$, S]]) {
      const I = l.get(M);
      I ? I.push(T) : l.set(M, [T]);
    }
  }
  for (const b of l.values())
    if (b.length !== 2)
      return;
  const h = [], d = /* @__PURE__ */ new Set();
  for (const b of l.keys()) {
    if (d.has(b))
      continue;
    const S = [b];
    d.add(b);
    let $ = b, M = l.get(b)[0];
    for (; M !== b; ) {
      if (d.has(M))
        return;
      S.push(M), d.add(M);
      const [T, I] = l.get(M), _ = T === $ ? I : T;
      $ = M, M = _;
    }
    if (S.length < 3)
      return;
    h.push(S);
  }
  const m = Math.abs(o.x) < 0.9 ? [1, 0, 0] : [0, 1, 0], g = [o.x, o.y, o.z], y = Jn(It(m, g)), p = It(g, y), w = (b) => {
    let S = 0;
    for (let $ = 0, M = b.length - 1; $ < b.length; M = $++) {
      const T = b[M], I = b[$], _ = i[3 * T] * y[0] + i[3 * T + 1] * y[1] + i[3 * T + 2] * y[2], C = i[3 * T] * p[0] + i[3 * T + 1] * p[1] + i[3 * T + 2] * p[2], z = i[3 * I] * y[0] + i[3 * I + 1] * y[1] + i[3 * I + 2] * y[2], L = i[3 * I] * p[0] + i[3 * I + 1] * p[1] + i[3 * I + 2] * p[2];
      S += _ * L - z * C;
    }
    return Math.abs(S);
  }, x = h.map(w), v = x.indexOf(Math.max(...x));
  return [h[v], ...h.filter((b, S) => S !== v)];
}
const ir = (e) => {
  const t = Math.round(e * 1e6) / 1e6;
  return Object.is(t, -0) ? 0 : t;
};
function ko(e, t) {
  const n = [], r = [], o = new xn(), s = new Uint32Array(e.positions.length / 3);
  for (let a = 0; a < s.length; a++) {
    const c = Math.round(e.positions[3 * a] * 1e6), f = Math.round(e.positions[3 * a + 1] * 1e6), u = Math.round(e.positions[3 * a + 2] * 1e6);
    let l = o.get(c, f, u);
    l === void 0 && (l = n.length / 3, o.set(c, f, u, l), n.push(ir(e.positions[3 * a]), ir(e.positions[3 * a + 1]), ir(e.positions[3 * a + 2]))), s[a] = l;
  }
  const i = /* @__PURE__ */ new Map();
  for (let a = 0; a < e.indices.length; a += 3) {
    const c = s[e.indices[a]], f = s[e.indices[a + 1]], u = s[e.indices[a + 2]];
    if (!(c === f || f === u || u === c)) {
      r.push(c, f, u);
      for (const l of [mt(c, f), mt(f, u), mt(u, c)])
        i.set(l, (i.get(l) ?? 0) + 1);
    }
  }
  for (const [a, c] of i) {
    const f = Math.floor(a / 67108864), u = a - f * 67108864;
    if (c !== 1 || i.get(mt(u, f)) !== 1)
      throw new O("kernel-failure", E`${t}: the exact tessellation is not a closed surface, so it cannot be displayed.`);
  }
  if (n.length > Ei || r.length > Si)
    throw new O("unsupported", E`${t}: the exact display mesh exceeds 250000 vertices or 500000 triangles.`);
  if (r.length < 12)
    throw new O("kernel-failure", E`${t}: the exact result has no displayable solid.`);
  return { positions: n, indices: r };
}
function bn(e, t, n, r = ds) {
  if (hl(t))
    for (const o of [!0, !1])
      try {
        const s = Nt(e, t, { ...r, bands: o });
        if (!s)
          break;
        if (s.bands && s.planarFallbacks)
          continue;
        return ko(s, n);
      } catch (s) {
        if (s instanceof O && s.code === "unsupported")
          throw s;
      }
  return ko(e.tessellate(t, r), n);
}
function Xn({ positions: e, indices: t }) {
  let n = 0;
  for (let r = 0; r < t.length; r += 3) {
    const [o, s, i] = [3 * t[r], 3 * t[r + 1], 3 * t[r + 2]];
    n += e[o] * (e[s + 1] * e[i + 2] - e[s + 2] * e[i + 1]) - e[o + 1] * (e[s] * e[i + 2] - e[s + 2] * e[i]) + e[o + 2] * (e[s] * e[i + 1] - e[s + 1] * e[i]);
  }
  return n / 6;
}
const Vt = 1048576, Zs = 4, yl = Object.freeze({ maxFeatureEdges: 400, maxShellFaces: 160, maxMemoryBytes: 512 * Vt, recycleAboveBytes: 192 * Vt, requestTimeoutMs: 6e4, maxStepImportBytes: 4 * Vt }), gu = Object.freeze({ maxFeatureEdges: 1e3, maxShellFaces: 500, maxMemoryBytes: 2048 * Vt, recycleAboveBytes: 512 * Vt, requestTimeoutMs: 12e4, maxStepImportBytes: 16 * Vt }), yu = Object.freeze({ maxFeatureEdges: 1 / 0, maxShellFaces: 1 / 0, maxMemoryBytes: 1 / 0, recycleAboveBytes: 1 / 0, requestTimeoutMs: 1 / 0, maxStepImportBytes: 1 / 0 });
function wu(e, t = yl) {
  const n = { ...t };
  for (const r of Object.keys(t)) {
    const o = e?.[r];
    typeof o == "number" && o > 0 && (n[r] = o);
  }
  return Object.freeze(n);
}
function wl(e) {
  const t = e.requestTimeoutMs;
  return Number.isFinite(t) && t > 0 ? Math.max(1, Math.floor(t / 2e3)) : void 0;
}
function xl(e) {
  const t = wl(e);
  return { ...Number.isFinite(e.maxMemoryBytes) && e.maxMemoryBytes > 0 ? { maxMemoryBytes: e.maxMemoryBytes } : {}, ...t !== void 0 ? { guardSeconds: t } : {} };
}
const bl = (e) => {
  const t = e.part;
  return t && typeof t.faces == "function" ? t : void 0;
};
function Ml(e, t) {
  const [n, r, o] = t.faceNormal, s = Math.hypot(n, r, o);
  if (!(s > 0))
    return;
  const i = [n / s, r / s, o / s], a = e.filter((f) => {
    if (f.isPlanar === !1 || f.isPlanar === void 0 && f.geomType !== "plane")
      return !1;
    const u = f.normalAt();
    return u.x * i[0] + u.y * i[1] + u.z * i[2] > 1 - 1e-9;
  });
  if (!t.outermost)
    return a.length === 1 ? a[0] : void 0;
  const c = (f) => {
    const u = f.center?.();
    return u ? u.x * i[0] + u.y * i[1] + u.z * i[2] : 0;
  };
  return a.sort((f, u) => c(u) - c(f))[0];
}
function vl(e, t, n = "all") {
  const r = bl(e);
  if (!r)
    return;
  const o = [...r.faces()];
  let s;
  if (t !== "shell" && t !== "draft" && n !== "all" && "edgeIndices" in n) {
    if (!r.edges)
      return;
    const c = [...r.edges()];
    s = n.edgeIndices.map((f) => c[f]).filter(Boolean);
  } else if (t !== "shell" && t !== "draft" && n !== "all") {
    const c = Ml(o, n);
    if (!c)
      return { edges: 0, curvedEdges: 0, faces: o.length, weightedEdges: 0 };
    s = c.edges();
  } else if (r.edges)
    s = r.edges();
  else {
    const c = /* @__PURE__ */ new Map();
    let f = 0;
    for (const u of o)
      for (const l of u.edges())
        c.set(l._identity?.() ?? String(f++), l);
    s = c.values();
  }
  let i = 0, a = 0;
  for (const c of s)
    i++, c.geomType !== "line" && a++;
  return { edges: i, curvedEdges: a, faces: o.length, weightedEdges: i - a + Zs * a };
}
function El(e, t, n, r) {
  if (!Number.isFinite(r.maxFeatureEdges) && !Number.isFinite(r.maxShellFaces))
    return;
  const o = vl(e, t, n);
  if (o) {
    if (t === "shell") {
      if (o.faces > r.maxShellFaces)
        throw new O("unsupported", E`Shelling a body with ${o.faces} faces is too much for the exact kernel on this device, which allows ${r.maxShellFaces}. Shell a simpler body, or add the holes after shelling.`);
    } else if (t === "draft") {
      if (o.faces > r.maxShellFaces)
        throw new O("unsupported", E`Drafting a body with ${o.faces} faces is too much for the exact kernel on this device, which allows ${r.maxShellFaces}. Draft a simpler body, or add the details after the draft. The model was not changed.`);
    } else if (o.weightedEdges > r.maxFeatureEdges) {
      const s = Math.floor(r.maxFeatureEdges / Zs), i = r.maxFeatureEdges;
      throw new O("unsupported", t === "fillet" ? E`Rounding ${o.edges} edges (${o.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${s} curved or ${i} straight edges per feature. Choose a face with fewer edges.` : E`Beveling ${o.edges} edges (${o.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${s} curved or ${i} straight edges per feature. Choose a face with fewer edges.`);
    }
    return o;
  }
}
const G = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Z = (e, t, n = 1) => [e[0] + t[0] * n, e[1] + t[1] * n, e[2] + t[2] * n], K = (e, t) => Z(e, t, -1), Se = (e, t) => [e[0] * t, e[1] * t, e[2] * t], Qe = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], et = (e) => Math.hypot(e[0], e[1], e[2]), ze = (e) => Se(e, 1 / (et(e) || 1)), He = Math.PI / 180, fe = (e) => {
  throw new O("invalid-input", e);
}, Be = /* @__PURE__ */ new WeakMap();
function jt(e, t) {
  const n = e && Be.get(e);
  return n && e !== t && Be.set(t, n), t;
}
function zo(e, t, n, r, o = 1) {
  const s = Be.get(e);
  if (!s)
    return t;
  const i = (c) => [c[0] * o, c[1] * o], a = (c) => ({ origin: r(c.origin), u: n(c.u), v: n(c.v), n: n(c.n) });
  return Be.set(t, {
    ...s,
    thickness: s.thickness * o,
    regions: s.regions.map((c) => ({ ...c, frame: a(c.frame), flat: { ...c.flat, o: i(c.flat.o) } })),
    bends: s.bends.map((c) => ({ ...c, radius: c.radius * o, allowance: c.allowance * o, axis: r(c.axis), along: n(c.along), start: n(c.start), out: n(c.out), strip: { ...c.strip, o: i(c.strip.o), from: c.strip.from * o, to: c.strip.to * o } }))
  }), t;
}
function Sl(e, t) {
  const n = Be.get(e)?.bends.find((r) => r.feature === t);
  return n && { radius: n.radius, kFactor: n.kFactor, kSource: n.din ? "din6935" : "feature", allowance: n.allowance, ...n.position ? { bendPosition: n.position, cutBack: n.cutBack ?? 0 } : {} };
}
const Qn = (e, t, n) => [e.o[0] + t * e.u[0] + n * e.v[0], e.o[1] + t * e.u[1] + n * e.v[1]], Hn = (e, t, n) => [t * e.u[0] + n * e.v[0], t * e.u[1] + n * e.v[1]], qr = (e, t) => {
  const n = K(t, e.origin);
  return [G(n, e.u), G(n, e.v)];
}, Uo = (e, t, n) => Z(Z(e.origin, e.u, t), e.v, n), Sn = (e) => Be.get(e) ?? fe(E("This body is not sheet metal. Make a sheet of a flat plate first (sheetmetal plate).")), Je = (e, t, n) => Math.abs(e - t) <= 1e-6 * Math.max(1, n);
function $l(e, t, n) {
  const r = () => fe(E("A sheet is a flat plate of one thickness: extrude a closed sketch, and round or bevel its edges after bending."));
  if (e.solidCount(t) !== 1)
    return fe(E("A sheet is one piece; this body has several."));
  const { faces: o } = e.topology(t), s = o.filter((p) => p.surface === "plane").sort((p, w) => w.area - p.area)[0];
  if (!s)
    return r();
  const i = o.filter((p) => p.surface === "plane" && G(p.normal, s.normal) < -1 + 1e-9 && Je(p.area, s.area, s.area)).sort((p, w) => G(K(s.point, w.point), s.normal) - G(K(s.point, p.point), s.normal))[0], a = i ? G(K(s.point, i.point), s.normal) : 0;
  if (!i || !(a > 0) || !Je(e.volume(t), a * s.area, a * s.area))
    return r();
  const c = [0, 1, 2].reduce((p, w) => Math.abs(s.normal[w]) > Math.abs(s.normal[p]) + 1e-9 ? w : p, 0), f = s.normal[c] > 0 ? s : i, u = f === s ? i : s, l = ze(f.normal);
  if (!f.name || !u.name)
    return r();
  const h = c === 0 ? [0, 1, 0] : [1, 0, 0], d = ze(Z(h, l, -G(h, l))), m = c === 2 ? [0, 1, 0] : [0, 0, 1], g = ze(Z(Z(m, l, -G(m, l)), d, -G(m, d))), y = e.nameFaces(t, o.map(() => null));
  return Be.set(y, { thickness: a, radius: n.size, kFactor: n.kFactor ?? ms, regions: [{ feature: "", a: f.name, b: u.name, frame: { origin: Se(l, G(l, f.point)), u: d, v: g, n: l }, flat: { o: [0, 0], u: [1, 0], v: [0, 1] } }], bends: [] }), y;
}
function Js(e, t, n, r) {
  const o = n.radius ?? t.radius, s = n.kFactor ?? t.kFactor, { thickness: i } = t;
  o >= xr || fe(E`The inside radius of a bend must be at least ${xr} mm.`);
  const a = s === "din6935" ? (e.sheetMetal.bendAllowance(90, { radius: o, thickness: i, kFactor: "din6935" }) / (90 * He) - o) / i : s;
  return { angle: r, radius: o, kFactor: a, din: s === "din6935", allowance: r * He * (o + a * i) };
}
const xe = (e) => String(Number(e.toFixed(3)));
function Qs(e, t) {
  const n = e instanceof Error ? e.message : String(e);
  if (/not cut free/i.test(n))
    return fe(E`Beside this bend the sheet stands still, so it would tear. Cut a slot at both ends of the bend first, from the edge to at least ${xe(t / 2)} mm past the bend line, or bend along a whole side.`);
  if (/does not cross the sheet/i.test(n))
    return fe(E("The bend line does not cross the sheet."));
  if (/does not cut the sheet in two/i.test(n))
    return fe(E`The bend does not divide the sheet in two. Keep the line at least ${xe(t / 2)} mm away from edges along it, and let it cross the whole sheet.`);
  if (/holds more than the sheet/i.test(n))
    return fe(E("Another bend or flange stands where this bend would be. Move the bend line."));
  throw e;
}
const Tl = (e, t, n) => {
  const r = e.bbox(t), o = e.bbox(n);
  if ([0, 1, 2].some((i) => r.max[i] <= o.min[i] || o.max[i] <= r.min[i]))
    return 0;
  const s = e.intersect(t, n);
  return Math.abs(e.volume(s));
};
function Yr(e, t, { u: n, v: r }, o) {
  const s = Qe(n, r), i = [[n[0], r[0], s[0]], [n[1], r[1], s[1]], [n[2], r[2], s[2]]], a = i[0][0] + i[1][1] + i[2][2], c = Math.max(-1, Math.min(1, (a - 1) / 2)), f = [i[2][1] - i[1][2], i[0][2] - i[2][0], i[1][0] - i[0][1]], u = et(f) / 2;
  let l = t;
  if (u > 1e-12)
    l = e.rotate(l, ze(f), Math.atan2(u, c) / He);
  else if (c < 0) {
    const h = [0, 1, 2].reduce((m, g) => i[g][g] > i[m][m] ? g : m, 0), d = [0, 1, 2].map((m) => (i[m][h] + (h === m ? 1 : 0)) / 2);
    l = e.rotate(l, ze(d), 180);
  }
  return e.translate(l, [o[0], o[1], o[2]]);
}
function Il(e, t, n) {
  const r = Nt(e, t, { tolerance: 0.02, angleDeg: 10, faces: !0 });
  if (!r?.faceOf)
    return !1;
  const o = [[], []];
  for (let i = 0; i < r.faceOf.length; i++) {
    const a = n(r.faceOf[i]);
    if (a === void 0)
      continue;
    const c = [0, 1, 2].map((f) => {
      const u = 3 * r.indices[3 * i + f];
      return [r.positions[u], r.positions[u + 1], r.positions[u + 2]];
    });
    o[a].push({ p: c, min: [0, 1, 2].map((f) => Math.min(c[0][f], c[1][f], c[2][f])), max: [0, 1, 2].map((f) => Math.max(c[0][f], c[1][f], c[2][f])) });
  }
  const s = (i, a) => {
    const [c, f, u] = a.p, l = Qe(K(f, c), K(u, c)), h = et(l);
    if (h < 1e-12)
      return !1;
    const d = i.p.map((m) => G(K(m, c), l) / h);
    return [0, 1, 2].some((m) => {
      const g = (m + 1) % 3, y = d[m], p = d[g];
      if (!(y > 1e-5 && p < -1e-5 || y < -1e-5 && p > 1e-5))
        return !1;
      const w = Z(i.p[m], K(i.p[g], i.p[m]), y / (y - p));
      return [[c, f], [f, u], [u, c]].every(([x, v]) => G(Qe(K(v, x), K(w, x)), l) >= 0);
    });
  };
  return o[0].some((i) => o[1].some((a) => [0, 1, 2].every((c) => i.min[c] < a.max[c] && a.min[c] < i.max[c]) && (s(i, a) || s(a, i))));
}
const Al = (e, t, n) => e.name === t.name && e.surface === t.surface && Je(e.area, t.area, e.area) && (e.surface !== "plane" ? Je(e.radius ?? 0, t.radius ?? 0, n) : G(e.normal, t.normal) > 1 - 1e-9 && Math.abs(G(K(e.point, t.point), e.normal)) < 1e-6 * Math.max(1, n)), Zr = (e) => e.edges.reduce((t, n) => n.points.reduce((r, o) => Math.max(r, Math.abs(o[0]), Math.abs(o[1]), Math.abs(o[2])), t), 1);
function Jr(e, t, n, r, o) {
  const s = n.faces.filter((i, a) => !$t(o[a] ?? i.name)).sort((i, a) => i.point[0] - a.point[0] || i.point[1] - a.point[1] || i.point[2] - a.point[2]);
  return s.forEach((i, a) => {
    o[i.index] = ht(r, `w${a}.${s.length}`);
  }), e.nameFaces(t, o);
}
function Nl(e, t, n) {
  const r = t.edges[n], o = r.faces.map((f) => t.faces[f].name), s = e.regions.findIndex((f) => o.includes(f.a) || o.includes(f.b)), i = e.regions[s], a = i && r.faces.find((f) => [i.a, i.b].includes(t.faces[f].name)), c = r.faces.find((f) => f !== a);
  return !i || a === void 0 || c === void 0 || r.curve !== "line" || Math.abs(G(t.faces[c].normal, t.faces[a].normal)) > 1e-6 || t.faces[c].surface !== "plane" ? fe(E("A flange stands on a straight edge between a flat side of the sheet and its rim. Choose such an edge.")) : { p: r.points[0], q: r.points.at(-1), region: s, top: t.faces[a].name === i.a };
}
function cn(e, t, n, r = [0, 0, 0]) {
  const o = ze(K(n.q, n.p)), s = Z(n.p, r), i = n.top ? t.regions[n.region].a : t.regions[n.region].b, a = (c) => et(Qe(K(c, s), o)) < 1e-5 * Math.max(1, et(s));
  return e.edges.flatMap((c) => c.curve === "line" && c.faces.some((f) => e.faces[f].name === i && e.faces[f].surface === "plane") && a(c.points[0]) && a(c.points.at(-1)) ? [{ index: c.index, p: c.points[0], q: c.points.at(-1) }] : []);
}
function _l(e, t) {
  const n = [], r = [], o = (i) => r[i] === i ? i : r[i] = o(r[i]), s = (i) => {
    const a = n.findIndex((c) => et(K(c, i)) < 1e-6 * Math.max(1, et(i)));
    return a >= 0 ? a : (n.push(i), r.push(n.length - 1), n.length - 1);
  };
  for (const i of e.edges)
    i.faces.includes(t) && (r[o(s(i.points[0]))] = o(s(i.points.at(-1))));
  return new Set(r.map((i, a) => o(a))).size;
}
function Pl(e, t, n, r, o, s, i) {
  const a = Sn(n), c = e.topology(n), f = 4 * Zr(c), u = ze(K(o.q, o.p)), l = Qe(s, u), h = (N) => G(K(N, o.p), s), d = Se(Z(o.p, o.q), 0.5), m = o.top ? a.regions[o.region].a : a.regions[o.region].b, g = (N, k) => Yr(e, e.translate(e.extrude(e.profile.polygon([[[N[0], N[1]], [k[0], N[1]], [k[0], k[1]], [N[0], k[1]]]]), k[2] - N[2]), [0, 0, N[2]]), { u: s, v: u, origin: Z(o.p, [0, 0, 0]) }, o.p), y = e.components(e.intersect(n, g([-i, -f, -f], [1, f, f]))), p = y.find((N) => cn(e.topology(N), a, o).some((k) => G(K(k.p, d), u) * G(K(k.q, d), u) <= 0));
  if (!p)
    throw new O("kernel-failure", E("The sheet could not be cut back for this bend. The model was not changed."));
  const w = e.topology(p), x = w.edges.flatMap((N) => N.points), v = new Set(w.faces.map((N) => N.name)), b = () => fe(E`The outside size can only stay if the sheet is cut back by ${xe(i)} mm for this bend, and there is not that much sheet here. Bend it at the edge (position edge), or use a smaller radius or angle.`);
  for (const N of a.bends)
    if ((v.has(N.inner) || v.has(N.outer)) && Math.abs(G(N.along, s)) < 1 - 1e-7)
      return Math.abs(G(N.along, s)) < 1e-7 ? fe(E`The outside size can only stay if the sheet is cut back by ${xe(i)} mm, and the bend of ${t.nodes[N.feature]?.name ?? N.feature} lies there. Bend it at the edge (position edge), or use a smaller radius or angle.`) : fe(E`This flange meets ${t.nodes[N.feature]?.name ?? N.feature} at a corner that is not square. There the outside size cannot be kept yet. At corners under 90° both can bend at the edge (position edge); at wider ones flanges side by side are not possible yet.`);
  if (x.some((N) => h(N) > 1e-5))
    return fe(E`Beside this bend the sheet stands still, so it would tear. Cut a slot at both ends of the bend first, from the edge to at least ${xe(i)} mm past where the bend starts, or bend along a whole side.`);
  const S = (N) => {
    const k = N.map((R) => R.name?.split("/").pop().split(":")[0]).map((R) => R && t.nodes[R]).find((R) => R && R.kind === "exact-feature");
    return fe(E`${k ? k.name : E("A hole")} lies where this flange bends, because the outside size stays and the sheet is cut back by ${xe(i)} mm. Move it, or bend at the edge (position edge).`);
  }, $ = w.faces.filter((N) => Ol(t, N.name) === "cutout"), M = y.length === 1 ? g([-i, Math.min(...x.map((N) => G(K(N, o.p), u))) - 1, Math.min(...x.map((N) => G(K(N, o.p), l))) - 1], [1, Math.max(...x.map((N) => G(K(N, o.p), u))) + 1, Math.max(...x.map((N) => G(K(N, o.p), l))) + 1]) : p;
  if (cn(w, a, o).length > 1 || w.faces.some((N) => N.name === m && N.surface === "plane" && _l(w, N.index) > 1))
    return S($);
  let T;
  try {
    T = e.subtract(n, M);
  } catch {
    return b();
  }
  if (!(e.volume(T) > 1e-6) || e.solidCount(T) !== 1)
    return b();
  const I = e.topology(T), _ = cn(I, a, o, Se(s, -i));
  if (!_.length)
    return b();
  if (_.length > 1)
    return S($);
  const C = (N, k) => new Set(N.edges.filter((R) => R.faces.includes(k)).flatMap((R) => R.faces).filter((R) => R !== k).map((R) => N.faces[R].name)), z = (N, k) => N.faces.filter((R) => R.surface === "plane" && G(R.normal, s) > 1 - 1e-7 && Math.abs(h(R.point) - k) < 1e-5), L = z(c, 0).map((N) => ({ name: N.name, next: C(c, N.index) })), A = I.faces.map(() => null);
  for (const N of z(I, -i)) {
    const k = C(I, N.index);
    let R = null, B = 0;
    for (const X of L) {
      const oe = [...X.next].filter((pe) => pe && k.has(pe)).length;
      oe > B && (B = oe, R = X.name);
    }
    R && (A[N.index] = R);
  }
  return jt(n, Jr(e, T, I, r, A));
}
const Ol = (e, t) => {
  const n = t ? e.nodes[t.split("/").pop().split(":")[0]] : void 0;
  return n?.kind === "exact-feature" ? n.operation : void 0;
};
function Cl(e, t, n, r, o, s, i) {
  const a = Sn(n), { thickness: c } = a, f = o.angle, u = Js(e, a, o, f), { radius: l, allowance: h } = u, d = a.regions[s.region], m = (l + c) * Math.tan(f * He / 2), g = o.size;
  g <= m + 1e-6 && fe(E`This flange must be longer than ${xe(m)} mm: that much of its length is the bend itself (radius ${xe(l)}, thickness ${xe(c)}, ${xe(f)}°).`);
  const y = () => fe(E("An earlier flange of this feature took an edge away. Give the edges to separate flange features.")), p = e.topology(n), [w, ...x] = cn(p, a, s).filter((ce) => [ce.p, ce.q].every((tt) => G(K(tt, s.p), K(tt, s.q)) < 1e-6));
  if (!w || x.length)
    return y();
  const v = ze(p.edges[w.index].faces.map((ce) => p.faces[ce]).find((ce) => ce.name !== d.a && ce.name !== d.b).normal), b = o.bendPosition === "inward", S = b ? Pl(e, t, n, r, { ...s, p: w.p, q: w.q }, v, m) : n, $ = b ? e.topology(S) : p, M = b ? cn($, a, { ...s, p: w.p, q: w.q }, Se(v, -m))[0] : w;
  if (!M)
    return y();
  const T = M.index;
  let [I, _] = [M.p, M.q];
  const C = ze(K(_, I)), z = G(C, d.frame.u), L = G(C, d.frame.v);
  (Math.abs(z) > 1e-9 ? z < 0 : L < 0) && ([I, _] = [_, I]);
  const A = ze(K(_, I)), N = et(K(_, I)), k = s.top ? d.frame.n : Se(d.frame.n, -1), R = G(K(I, d.frame.origin), A), B = Math.cos(f * He), X = Math.sin(f * He), oe = Z(Se(v, B), k, X), pe = Z(Se(k, B), v, -X), Me = Z(I, k, l), We = Z(Me, pe, -(s.top ? l : l + c)), Te = { origin: Z(We, oe, -m), u: A, v: oe, n: s.top ? pe : Se(pe, -1) }, ve = { ...Te, origin: Z(Te.origin, A, -R) }, ne = Math.min(1e-3, c / 100), lt = e.translate(e.extrude(e.profile.polygon([[[ne, m + ne], [N - ne, m + ne], [N - ne, g - ne], [ne, g - ne]]]), c - 2 * ne), [0, 0, ne]), De = G(Qe(Te.u, Te.v), Te.n) > 0 ? Se(Te.n, -c) : [0, 0, 0];
  g - m > 2 * ne && N > 2 * ne && Tl(e, Yr(e, lt, Te, Z(Te.origin, De)), S) > 1e-6 && fe(E("This flange would run into another part of the sheet. Make it shorter or bend it less."));
  let ge;
  try {
    ge = e.sheetMetal.flange(S, [T], g, { radius: l, angle: f, kFactor: u.kFactor });
  } catch (ce) {
    return /holds more than the sheet/i.test(ce instanceof Error ? ce.message : "") ? fe(E("Another bend or flange reaches beside this edge. Flanges on both sides of a corner wider than 90° are not possible yet (a limit of the exact kernel).")) : Qs(ce, h);
  }
  const ye = e.volume(ge) - e.volume(S), gt = N * c * (g - m + f * He * (l + c / 2));
  if (Math.abs(ye - gt) > 1e-5 * gt)
    throw new O("kernel-failure", E`The exact kernel built a flange of ${xe(ye)} mm³ instead of ${xe(gt)} mm³. The model was not changed.`);
  const ft = e.topology(ge), Ue = Zr(ft), $n = ht(r, `fbi${i}`), Tn = ht(r, `fbo${i}`), Kt = ft.faces.map((ce) => {
    if ($.faces.some((j) => Al(j, ce, Ue)))
      return null;
    const tt = (j) => ht(r, j + i), xt = (j, he) => ce.surface === "plane" && G(ce.normal, j) > 1 - 1e-7 && Math.abs(G(K(ce.point, he), j)) < 1e-5 * Ue;
    if (ce.surface === "cylinder")
      return Je(ce.radius ?? 0, l, Ue) ? $n : Je(ce.radius ?? 0, l + c, Ue) ? Tn : null;
    const An = Z(Me, pe, -l);
    if (xt(pe, An))
      return tt("fi");
    if (xt(Se(pe, -1), Z(Me, pe, -(l + c))))
      return tt("fo");
    if (xt(oe, Z(ve.origin, oe, g)))
      return tt("fe");
    const Ot = xt(Se(A, -1), I) ? "s" : xt(A, _) ? "z" : void 0, D = ft.edges.filter((j) => j.faces.includes(ce.index)).flatMap((j) => j.faces).map((j) => ft.faces[j]).filter((j) => j.surface === "cylinder");
    return Ot ? tt([l, l + c].every((j) => D.some((he) => Je(he.radius ?? 0, j, Ue))) ? `fb${Ot}` : `f${Ot}`) : null;
  }), Wt = Jr(e, ge, ft, r, Kt), _t = d.flat, qt = qr(d.frame, I), Yt = Qn(_t, qt[0], qt[1]), yt = Hn(_t, G(A, d.frame.u), G(A, d.frame.v)), wt = Hn(_t, G(v, d.frame.u), G(v, d.frame.v)), Zt = h - m, Pt = ht(r, `fi${i}`), In = ht(r, `fo${i}`);
  return Be.set(Wt, {
    ...a,
    regions: [...a.regions, { feature: r, a: s.top ? Pt : In, b: s.top ? In : Pt, frame: ve, flat: { o: [Yt[0] + wt[0] * Zt - yt[0] * R, Yt[1] + wt[1] * Zt - yt[1] * R], u: yt, v: wt } }],
    bends: [...a.bends, { feature: r, inner: $n, outer: Tn, ...u, position: o.bendPosition, cutBack: o.bendPosition === "inward" ? m : 0, axis: Me, along: A, start: Se(k, -1), out: v, from: s.region, to: a.regions.length, strip: { o: Yt, u: yt, v: wt, from: 0, to: N }, up: s.top }]
  }), Wt;
}
const Rl = (e, t, n) => {
  const r = Math.atan2(G(e, n), G(e, t));
  return r < -1e-9 ? r + 2 * Math.PI : r;
};
function Fl(e, t, n, r, o) {
  const s = Sn(t), { thickness: i } = s, a = r.size, c = Js(e, s, r, a), { radius: f, allowance: u } = c, l = s.regions[o.region], { frame: h } = l, [d, m, g, y] = r.line, p = o.top ? h.n : Se(h.n, -1), w = o.top ? 0 : -i, x = (D) => Z(D, h.n, w), v = x(Uo(h, d, m)), b = x(Uo(h, g, y)), S = ze(K(b, v)), $ = Qe(S, p), M = r.moves === "left" ? Se($, -1) : $, T = e.topology(t), I = Z(v, M, -u);
  let _;
  try {
    _ = e.sheetMetal.fold(t, [v, b], a, { radius: f, kFactor: c.kFactor, fixed: I });
  } catch (D) {
    return Qs(D, u);
  }
  const C = Z(v, M, -u / 2), z = Z(C, p, f), L = Math.cos(a * He), A = Math.sin(a * He), N = (D) => {
    const j = G(D, M), he = G(D, p);
    return Z(Z(Z(D, M, j * (L - 1) - he * A), p, he * (L - 1) + j * A), S, 0);
  }, k = (D) => Z(z, N(K(Z(D, M, -u), z))), R = e.volume(t), B = a * He * i * i * Math.abs(0.5 - c.kFactor), X = e.topology(_), oe = Zr(X), pe = T.edges.filter((D) => D.faces.some((j) => T.faces[j].name === l.a)).flatMap((D) => D.points.map((j) => G(K(j, v), S))), Me = Math.min(...pe), We = Math.max(...pe);
  if (Math.abs(e.volume(_) - R) > 3 * B * (We - Me) + 1e-5 * R)
    throw new O("kernel-failure", E`The exact kernel folded ${xe(R)} mm³ into ${xe(e.volume(_))} mm³. The model was not changed.`);
  const Te = (D, j) => D.surface === "cylinder" && Je(D.radius ?? 0, j, oe) && !!D.axis && Math.abs(G(ze(D.axis.direction), S)) > 1 - 1e-9 && et(Qe(K(D.axis.origin, z), S)) < 1e-5 * oe, ve = X.faces.map((D) => Te(D, f) ? "inner" : Te(D, f + i) ? "outer" : "rest"), ne = X.faces.map(() => /* @__PURE__ */ new Set());
  for (const D of X.edges)
    for (const j of D.faces)
      for (const he of D.faces)
        j !== he && ne[j].add(he);
  const lt = new Set(X.faces.flatMap((D, j) => ve[j] !== "rest" || [...ne[j]].some((he) => ve[he] === "inner") && [...ne[j]].some((he) => ve[he] === "outer") ? [j] : [])), De = /* @__PURE__ */ new Set(), ge = [], ye = N(p), gt = k(Z(v, M, u / 2));
  for (X.faces.forEach((D, j) => {
    if (!(ve[j] !== "rest" || D.surface !== "plane" || ![...ne[j]].some((he) => ve[he] !== "rest")))
      for (const [he, gi] of [[ye, 0], [Se(ye, -1), -i]])
        G(D.normal, he) > 1 - 1e-7 && Math.abs(G(K(D.point, Z(gt, ye, gi)), he)) < 1e-5 * oe && G(K(D.point, gt), N(M)) > -1e-6 * oe && ge.push(j);
  }); ge.length; ) {
    const D = ge.pop();
    De.has(D) || lt.has(D) || (De.add(D), ge.push(...ne[D]));
  }
  Il(e, _, (D) => De.has(D) ? 1 : lt.has(D) ? void 0 : 0) && fe(E("Folded like this the sheet would run into itself. Bend it less, or move the line."));
  const ft = new Set(X.faces.flatMap((D, j) => !De.has(j) && !lt.has(j) && D.name ? [D.name] : [])), Ue = (D) => ht(n, D), $n = o.top ? l.a : l.b, Tn = o.top ? l.b : l.a, Kt = new Set(X.faces.flatMap((D, j) => De.has(j) && D.name ? [D.name] : [])), Wt = Ue("fbi0"), _t = Ue("fbo0"), qt = (D, j) => {
    const he = wr(n, D, [j]);
    return he.length <= fs && $t(he) ? he : "";
  }, Yt = X.faces.map((D, j) => ve[j] === "inner" ? Wt : ve[j] === "outer" ? _t : De.has(j) ? D.name === $n ? Ue("fi0") : D.name === Tn ? Ue("fo0") : D.name && ft.has(D.name) ? qt("along", D.name) : null : lt.has(j) && D.name && (ft.has(D.name) || Kt.has(D.name)) ? qt("between", D.name) : null), yt = Jr(e, _, X, n, Yt), wt = (D) => ({ origin: k(D.origin), u: N(D.u), v: N(D.v), n: N(D.n) }), Zt = s.regions.map((D, j) => j !== o.region && Kt.has(D.a) ? { ...D, frame: wt(D.frame) } : D), Pt = Zt.length, In = s.bends.map((D) => Kt.has(D.inner) ? { ...D, axis: k(D.axis), along: N(D.along), start: N(D.start), out: N(D.out), from: D.from === o.region ? Pt : D.from, to: D.to === o.region ? Pt : D.to } : D), ce = qr(h, C), tt = Hn(l.flat, G(S, h.u), G(S, h.v)), xt = Hn(l.flat, G(M, h.u), G(M, h.v)), An = Ue("fi0"), Ot = Ue("fo0");
  return Be.set(yt, {
    ...s,
    regions: [...Zt, { feature: n, a: o.top ? An : Ot, b: o.top ? Ot : An, frame: wt(h), flat: l.flat }],
    bends: [...In, { feature: n, inner: Wt, outer: _t, ...c, axis: z, along: S, start: Se(p, -1), out: M, from: o.region, to: Pt, strip: { o: Qn(l.flat, ce[0], ce[1]), u: tt, v: xt, from: Me, to: We }, up: o.top }]
  }), yt;
}
function ei(e, t) {
  const n = t.reduce((o, [s, i], a) => {
    const [c, f] = t[(a + 1) % t.length];
    return o + s * f - c * i;
  }, 0) < 0 ? -1 : 1;
  let r = [...e];
  for (let o = 0; o < t.length && r.length; o++) {
    const [s, i] = t[o], [a, c] = t[(o + 1) % t.length], f = ([l, h]) => n * ((a - s) * (h - i) - (c - i) * (l - s)), u = [];
    r.forEach((l, h) => {
      const d = r[(h + 1) % r.length], m = f(l), g = f(d);
      if (m >= 0 && u.push(l), m > 0 && g < 0 || m < 0 && g > 0) {
        const y = m / (m - g);
        u.push([l[0] + y * (d[0] - l[0]), l[1] + y * (d[1] - l[1])]);
      }
    }), r = u;
  }
  return Math.abs(r.reduce((o, [s, i], a) => {
    const [c, f] = r[(a + 1) % r.length];
    return o + s * f - c * i;
  }, 0)) / 2;
}
function Dl(e) {
  const { size: t, height: n, loops: r } = e;
  if (!r)
    return n !== void 0 ? { kind: "rectangle", width: t, depth: n } : { kind: "circle", radius: t / 2, segments: 64 };
  const o = r.map((i, a) => i.kind === "circle" ? { kind: "circle", id: `l${a}`, center: [i.center[0] * t, i.center[1] * t], radius: i.radius * t, segments: 64 } : { kind: "outline", id: `l${a}`, points: i.points.map(([c, f]) => [c * t, f * t]), ...i.bulges ? { bulges: i.bulges } : {} });
  if (o.length > 1)
    return { kind: "region", loops: o };
  const [s] = o;
  return s.kind === "circle" ? { kind: "circle", center: s.center, radius: s.radius, segments: 64 } : { kind: "outline", points: s.points, ...s.bulges ? { bulges: s.bulges } : {} };
}
function kl(e, t, n, r, o, s, i) {
  const a = Sn(n), { thickness: c } = a, f = a.regions[s.region], [u, l] = o.at, h = { version: 1, id: "cut", name: "", plane: "XY", profile: Dl(o) }, d = Math.min(0.05, xr / 4), m = e.profile.translate(o.angle ? e.profile.rotate(i(h), o.angle) : i(h), [u, l]), g = e.extrude(i(h), c + 2 * d);
  let y = Vn(e, g, Ir(h, (I) => Number(I)), `${r}:g`);
  o.angle && (y = e.rotate(y, [0, 0, 1], o.angle));
  const { frame: p } = f, w = G(Qe(p.u, p.v), p.n) > 0, x = Yr(e, e.translate(y, [u, l, 0]), p, Z(p.origin, p.n, w ? -c - d : d)), v = e.tessellate(e.extrude(m, 1), { tolerance: 0.01, angleDeg: 5 }), b = [];
  for (let I = 0; I < v.indices.length; I += 3) {
    const _ = [0, 1, 2].map((C) => {
      const z = 3 * v.indices[I + C];
      return [v.positions[z], v.positions[z + 1], v.positions[z + 2]];
    });
    _.every((C) => Math.abs(C[2]) < 1e-9) && b.push(_.map((C) => Qn(f.flat, C[0], C[1])));
  }
  for (const I of a.bends) {
    if (I.from !== s.region && I.to !== s.region)
      continue;
    const { o: _, u: C, v: z, from: L, to: A } = I.strip, N = (R, B) => [_[0] + R * C[0] + B * z[0], _[1] + R * C[1] + B * z[1]], k = [N(L, 0), N(A, 0), N(A, I.allowance), N(L, I.allowance)];
    b.reduce((R, B) => R + ei(B, k), 0) > 1e-6 && fe(E`This cut-out reaches into the bend of ${t.nodes[I.feature]?.name ?? I.feature}. Move it, or cut it into the flat sheet before that bend (a cut-out may run across the line of a later bend).`);
  }
  const S = e.volume(n), $ = e.subtract(n, x), M = S - e.volume($), T = e.profile.area(m) * c;
  if (M > 1e-6 || fe(E("This cut-out misses the sheet.")), M > T * (1 + 1e-5) + 1e-6)
    throw new O("kernel-failure", E`The exact kernel cut ${xe(M)} mm³ out of the sheet instead of at most ${xe(T)} mm³. The model was not changed.`);
  return e.solidCount($) !== 1 && fe(E("This cut-out would cut the sheet into pieces.")), jt(n, $);
}
function zl(e, t, n, r, o, s) {
  if (o.operation === "sheet") {
    const c = $l(e, n, o), f = Be.get(c);
    return Be.set(c, { ...f, regions: f.regions.map((u) => ({ ...u, feature: r })) }), c;
  }
  const i = Sn(n);
  if (o.operation === "flange") {
    const c = e.topology(n);
    return s.edges().map((u) => Nl(i, c, u)).reduce((u, l, h) => Cl(e, t, u, r, o, l, h), n);
  }
  const a = () => {
    if (!o.on)
      return { region: 0, top: !0 };
    const { faces: c } = e.topology(n), f = new Set(s.faces([o.on]).map((l) => c[l].name)), u = i.regions.findIndex((l) => f.has(l.a) || f.has(l.b));
    return u < 0 ? fe(E("Choose a flat side of the sheet, not its rim or a bend.")) : { region: u, top: f.has(i.regions[u].a) };
  };
  return o.operation === "bend" ? Fl(e, n, r, o, a()) : kl(e, t, n, r, o, a(), s.profile);
}
function Ul(e, t, n) {
  const r = Nt(e, t, { tolerance: 0.02, angleDeg: 5, faces: !0 }), { faces: o } = e.topology(t);
  if (!r?.faceOf)
    return [];
  const s = /* @__PURE__ */ new Map();
  r.faceOf.forEach((a, c) => {
    const f = [0, 1, 2].map((l) => {
      const h = 3 * r.indices[3 * c + l];
      return [r.positions[h], r.positions[h + 1], r.positions[h + 2]];
    }), u = s.get(a);
    u ? u.push(f) : s.set(a, [f]);
  });
  const i = (a, c, f, u) => {
    const l = o.filter((d) => d.name === c && d.surface === f).flatMap((d) => s.get(d.index) ?? []).map((d) => d.map(u)), h = l.flat();
    return { feature: a, triangles: l, box: h.reduce((d, [m, g]) => [Math.min(d[0], m), Math.min(d[1], g), Math.max(d[2], m), Math.max(d[3], g)], [1 / 0, 1 / 0, -1 / 0, -1 / 0]) };
  };
  return [
    ...n.regions.map((a) => i(a.feature, a.a, "plane", (c) => {
      const [f, u] = qr(a.frame, c);
      return Qn(a.flat, f, u);
    })),
    ...n.bends.map((a) => i(a.feature, a.inner, "cylinder", (c) => {
      const f = K(c, a.axis), u = Math.min(1, Rl(f, a.start, a.out) / (a.angle * He)) * a.allowance, l = G(f, a.along), { o: h, u: d, v: m } = a.strip;
      return [h[0] + l * d[0] + u * m[0], h[1] + l * d[1] + u * m[1]];
    }))
  ];
}
function Ll(e, t) {
  const n = /* @__PURE__ */ new Map();
  return t.forEach((r, o) => t.slice(o + 1).forEach((s) => {
    if (r.box[0] >= s.box[2] || s.box[0] >= r.box[2] || r.box[1] >= s.box[3] || s.box[1] >= r.box[3])
      return;
    let i = 0;
    for (const f of r.triangles)
      for (const u of s.triangles)
        i += ei(f, u);
    if (i < 0.01)
      return;
    const a = [r.feature, s.feature].sort().join("|"), c = n.get(a);
    c ? c.area += i : n.set(a, { a: r.feature, b: s.feature, area: i });
  })), [...n.values()].map(({ a: r, b: o, area: s }) => ({ features: [r, o], names: [e.nodes[r]?.name ?? r, e.nodes[o]?.name ?? o], area: s }));
}
function Bl(e, t, n, r, o) {
  const s = Be.get(r), i = e.topology(r), a = t.nodes[n].name, c = s ? { regions: s.regions.map(({ feature: p, a: w, b: x, frame: v }) => ({ feature: p, a: w, b: x, ...v })), defaults: { radius: s.radius, kFactor: s.kFactor } } : {};
  if (o.partsOnly)
    return { id: n, name: a, thickness: s?.thickness ?? 0, size: [0, 0], area: 0, outline: [], bends: [], overlaps: [], ...c };
  const f = s ? Ll(t, Ul(e, r, s)) : [], u = s && i.faces.filter((p) => p.name === s.regions[0].b && p.surface === "plane").sort((p, w) => w.area - p.area)[0], l = e.sheetMetal.flatPattern(r, { ...u ? { fixedFace: u.index } : {}, ...s ? {} : { kFactor: o.kFactor ?? ms } }), h = e.sheetMetal.bends(r);
  if (s && !f.length) {
    const p = (v) => {
      const b = /* @__PURE__ */ new Map();
      for (const S of v)
        S.name && S.surface === "plane" && b.set(S.name, (b.get(S.name) ?? 0) + S.area);
      return b;
    }, w = p(i.faces), x = p(e.topology(l.solid).faces);
    for (const v of s.regions)
      for (const b of [v.a, v.b]) {
        const S = w.get(b);
        if (S !== void 0 && !Je(S, x.get(b) ?? 0, S))
          throw new O("kernel-failure", E`The flat pattern is not complete: ${t.nodes[v.feature]?.name ?? v.feature} has ${xe(S)} mm² on the bent part and ${xe(x.get(b) ?? 0)} mm² in the flat.`);
      }
  }
  const d = l.bends.map((p, w) => {
    const x = h.length === l.bends.length ? h[w]?.axis : void 0, v = x && s?.bends.find((b) => Je(b.radius, p.radius, 1) && Math.abs(G(ze(x.direction), b.along)) > 1 - 1e-7 && et(Qe(K(x.origin, b.axis), b.along)) < 1e-4);
    return {
      ...v ? { feature: v.feature, name: t.nodes[v.feature]?.name ?? v.feature } : {},
      angle: p.angle,
      radius: p.radius,
      kFactor: p.kFactor,
      kSource: v ? v.din ? "din6935" : "feature" : o.kFactor === "din6935" ? "din6935" : "assumed",
      allowance: p.allowance,
      length: p.length,
      direction: p.direction,
      line: [[p.line[0][0], p.line[0][1]], [p.line[1][0], p.line[1][1]]],
      ...v ? { marks: i.edges.filter((b) => b.faces.some((S) => i.faces[S].name === v.inner || i.faces[S].name === v.outer)).map((b) => b.points.flat()) } : {}
    };
  }), m = e.topology(l.solid), g = m.faces.map((p) => p.surface === "plane" && p.normal[2] < -1 + 1e-9), y = m.edges.filter((p) => p.faces.filter((w) => g[w]).length === 1).map((p) => p.points.flatMap((w) => [w[0], w[1]]));
  return {
    id: n,
    name: a,
    thickness: l.thickness,
    size: [l.size[0], l.size[1]],
    area: e.profile.area(l.outline),
    outline: y,
    bends: d,
    overlaps: f,
    ...c,
    ...o.dxf && !f.length ? { dxf: e.sheetMetal.flatPatternDxf(l, { bendLines: !!o.bendLines }) } : {}
  };
}
function Gl(e, t) {
  const n = [];
  for (let r = t; r && e.nodes[r] && !n.includes(r); ) {
    n.unshift(r);
    const o = e.nodes[r];
    r = o.source ?? o.inputs?.[0];
  }
  return n;
}
function jl(e, t, n, r = {}) {
  const o = t.nodes[n];
  if (o?.kind !== "exact-feature")
    throw new O("invalid-input", E`${n} is not an exact feature`);
  const s = Bt(e, t, n, { local: !0, limits: r.limits, breps: r.breps });
  if (!e.isValid(s))
    throw new O("kernel-failure", E`${o.name}: the exact result is not a valid closed solid.`);
  const i = bn(e, s, o.name), a = Sl(s, n);
  return { display: { sourceKey: Ur(t, n), ...i }, volume: e.volume(s), ...a ? { bend: a } : {} };
}
class Mn extends O {
  constructor(n, r, o, s = E("It was not used, and nothing was changed.")) {
    const i = o ?? E("Change the order in which its parts are joined, or export STL.");
    super("kernel-failure", `${r} ${s} ${i}`);
    le(this, "bodyName");
    le(this, "finding");
    le(this, "wayOut");
    this.bodyName = n, this.finding = r, this.name = "CrossCheckError", this.wayOut = i;
  }
}
const er = /* @__PURE__ */ new WeakMap();
function Vl(e, t, n) {
  er.set(e, { mesh: t, ...n ? { observe: n } : {}, volumes: /* @__PURE__ */ new WeakMap(), moved: /* @__PURE__ */ new WeakMap(), seen: /* @__PURE__ */ new Map() });
}
const Xl = 64;
function Hl(e, t) {
  const n = {}, r = (o) => {
    n[o] || (n[o] = e.nodes[o], gs(e.nodes[o]).forEach(r));
  };
  return r(t), $i({ ...e, roots: [t], nodes: n, assembly: void 0 });
}
const xu = (e) => er.has(e), Lo = (e) => {
  const t = Math.abs(e) * 100;
  return t >= 10 ? t.toFixed(0) : t >= 1 ? t.toFixed(1) : t.toPrecision(2);
}, Fn = (e, t) => Math.max(...[0, 1, 2].flatMap((n) => [Math.abs(e.min[n] - t.min[n]), Math.abs(e.max[n] - t.max[n])])), vn = (e) => Math.max(...[0, 1, 2].flatMap((t) => [Math.abs(e.min[t]), Math.abs(e.max[t])]));
function ti(e, t) {
  const n = e.bbox(t), r = [...n.min], o = [...n.max], { positions: s } = e.tessellate(t, { tolerance: Math.max(...r.map((i, a) => o[a] - i)) * 2e-4, angleDeg: 5 });
  for (let i = 0; i < s.length; i++)
    r[i % 3] = Math.min(r[i % 3], s[i]), o[i % 3] = Math.max(o[i % 3], s[i]);
  return { min: r, max: o };
}
const Kl = /* @__PURE__ */ new Set(["plane", "cylinder", "cone", "sphere", "torus"]), Wl = (e, t) => e.topology(t).faces.every((n) => Kl.has(n.surface)) ? e.bbox(t) : ti(e, t);
function ql(e, t, n, r = "", o = "", s) {
  const i = e.volume(t);
  let a = e.bbox(t);
  const c = e.solidCount(t), f = Math.max(vn(a), vn(n.bounds)), u = n.area * f * 12e-8 + 1e-7 * n.volume, l = n.faceting.volume + u, h = 4 * n.faceting.sag + f * 1e-6 + 1e-4;
  let d = Fn(a, n.bounds);
  if (d > h && (a = ti(e, t), d = Fn(a, n.bounds)), d > h && s) {
    const w = s(), x = Fn(a, w.bounds);
    w.faceting.sag <= n.faceting.sag / 4 && x <= 0.4 * d && (d = Math.min(x, h));
  }
  const m = i - n.volume, { most: g, least: y } = n.solids, p = Math.abs(m) <= l ? d <= h ? c < y || c > g ? "solids" : void 0 : "box" : m < 0 ? "smaller" : "larger";
  return { id: r, name: o, volume: i, meshVolume: n.volume, volumeLimit: l, boxShift: d, boxLimit: h, solids: c, meshSolids: n.solids, ...p ? { fault: p } : {} };
}
function Yl(e) {
  const { name: t, fault: n } = e, r = e.volume / e.meshVolume - 1;
  throw new Mn(t, n === "smaller" ? E`The exact result of “${t}” is ${Lo(r)} % smaller than the model.` : n === "larger" ? E`The exact result of “${t}” is ${Lo(r)} % larger than the model.` : n === "box" ? E`The exact result of “${t}” reaches ${e.boxShift.toPrecision(2)} mm further or less far than the model.` : E`The exact result of “${t}” has ${e.solids} separate solids, the model has ${e.meshSolids.most}.`);
}
function Zl(e, t, n, r, o) {
  const { positions: s, indices: i } = r, a = Xn(r), c = ps(s, i), f = Math.min(1.5 * c.sag, o), u = [1 / 0, 1 / 0, 1 / 0], l = u.map((g) => -g);
  for (let g = 0; g < s.length; g++)
    u[g % 3] = Math.min(u[g % 3], s[g]), l[g % 3] = Math.max(l[g % 3], s[g]);
  const h = vn(n), d = f * c.area + h * h * h * 1e-9 + 1e-6 * Math.abs(a), m = Fn(n, { min: u, max: l });
  if (!(Math.abs(t - a) <= d && m <= 4 * o + 1e-6 * h))
    throw new O("kernel-failure", E`${e}: the kernel gives it ${t.toPrecision(6)} mm³, but its surface encloses ${a.toPrecision(6)} mm³, so the body in this file is damaged or was read wrongly. It was not imported. Import it as a mesh (STL, 3MF) instead.`);
}
function Jl(e, t, n, r) {
  const o = e.bbox(n), s = Math.max(...[0, 1, 2].map((u) => o.max[u] - o.min[u])), i = e.tessellate(n, { tolerance: s * 2e-5, angleDeg: 2 }), a = Xn(i), c = ps(i.positions, i.indices), f = 1.5 * Math.min(c.sag, s * 2e-5) * c.area + vn(o) ** 3 * 1e-9 + 1e-6 * r;
  if (Math.abs(r - a) > f)
    throw new Mn(t, E`The exact volume of “${t}” (${r.toPrecision(7)} mm³) does not fit its own surface, which encloses ${a.toPrecision(7)} mm³.`, E("This happens at rounded corners that are not square. Its shape is right: STEP export works, and the mesh measures are closer."), E("No exact measure is given."));
}
function Ql(e) {
  const t = er.get(e);
  if (!t)
    return;
  const n = /* @__PURE__ */ new Map();
  return {
    body(r, o, s) {
      const i = r.nodes[o];
      if (i.kind === "exact-feature")
        return;
      const a = Hl(r, o);
      let c = t.seen.get(a);
      c || (c = t.mesh.witness(r, o, new Map([...n].map(([u, l]) => [u, l()])), e.volume(s)), t.seen.set(a, c), t.seen.size > Xl && t.seen.delete(t.seen.keys().next().value));
      const f = ql(e, s, c, o, i.name, () => t.mesh.witness(r, o, new Map([...n].map(([u, l]) => [u, l()])), e.volume(s) * 1e-3));
      t.observe?.(f), f.fault && Yl(f);
    },
    feature(r, o, s, i, a, c) {
      tf(e, o.name, s, i, a);
      let f;
      n.set(o.id, () => f || (f = { ...(o.kind === "exact-feature" && o.display?.sourceKey === Ur(r, o.id) ? o.display : void 0) ?? c(), sag: ef }));
    }
  };
}
const ef = 0.01;
function tf(e, t, n, r, o) {
  if (n.sheet)
    return;
  const s = e.volume(r), i = e.volume(o), a = e.bbox(r), c = e.bbox(o), f = Math.max(vn(a), 1), u = e.topology(r), l = u.faces.reduce((v, b) => v + b.area, 0), h = u.edges.reduce((v, b) => v + b.length, 0), d = (v) => {
    throw new Mn(t, v, E("Try another size, or choose fewer edges or faces."));
  }, m = Math.max(...[0, 1, 2].flatMap((v) => [a.min[v] - c.min[v], c.max[v] - a.max[v]])), g = n.size, y = 1e-6 * (s + l * f * 0.01) + 1e-6, p = (v, b, S) => {
    i >= v - y && i <= b + y || d(E`The exact result of “${t}” has ${i.toPrecision(6)} mm³. From ${s.toPrecision(6)} mm³ this step can make ${Math.max(0, v).toPrecision(6)} to ${b.toPrecision(6)} mm³.`), m > S + 1e-4 + 1e-6 * f && d(E`The exact result of “${t}” reaches ${m.toPrecision(2)} mm further than this step can.`), e.solidCount(o) !== e.solidCount(r) && n.operation !== "shell" && d(E`The exact result of “${t}” has ${e.solidCount(o)} separate solids, before it there were ${e.solidCount(r)}.`);
  };
  if (n.operation === "fillet" || n.operation === "chamfer") {
    const v = n.operation === "chamfer" ? n.distance2 ?? (n.angle !== void 0 ? g * Math.tan(n.angle * Math.PI / 180) : g) : g, b = 2.5 * g * Math.max(g, v) * h;
    return p(s - b, s + b, 0);
  }
  if (n.operation === "shell") {
    const v = l * g, b = g * g * h * 2 + 8 * g ** 3;
    return n.direction === "outward" ? p(0, v + b, g) : p(0, Math.min(s, v + b), 0);
  }
  const w = Math.hypot(...[0, 1, 2].map((v) => a.max[v] - a.min[v])), x = w * Math.tan(Math.abs(g) * Math.PI / 180);
  p(s - l * x, s + l * x, x);
}
function ni(e) {
  const t = er.get(e);
  if (!t)
    return e;
  const n = (c) => {
    let f = t.volumes.get(c);
    if (f === void 0) {
      const u = t.moved.get(c);
      f = u ? n(u) : e.volume(c), t.volumes.set(c, f);
    }
    return f;
  }, r = (c) => {
    throw new O("kernel-failure", c);
  }, o = (c, ...f) => {
    const u = e.union(c, ...f);
    if (!f.length)
      return u;
    const l = [c, ...f], h = l.map(n), d = h.reduce((p, w) => p + w, 0), m = Math.max(...h), g = n(u), y = 1e-6 * d;
    return g < m - y && r(E`The exact kernel joined ${l.length} parts into a body of ${g.toPrecision(6)} mm³, less than the largest of them (${m.toPrecision(6)} mm³). Change the order in which they are joined, or export STL.`), g > d + y && r(E`The exact kernel joined ${l.length} parts into a body of ${g.toPrecision(6)} mm³, more than all of them together (${d.toPrecision(6)} mm³). Change the order in which they are joined, or export STL.`), u;
  }, s = (c, ...f) => {
    const u = e.subtract(c, ...f);
    if (!f.length)
      return u;
    const l = n(c), h = n(u), d = f.reduce((g, y) => g + n(y), 0), m = 1e-6 * l + 1e-6 * Math.min(d, l);
    return (h > l + m || h < l - d - m) && r(E`The exact kernel cut a body of ${l.toPrecision(6)} mm³ down to ${h.toPrecision(6)} mm³ with tools of ${d.toPrecision(6)} mm³, which cannot be. Change the order of the cuts, or export STL.`), u;
  }, i = (c, ...f) => {
    const u = e.intersect(c, ...f), l = Math.min(...[c, ...f].map(n)), h = n(u);
    return h > l * (1 + 1e-6) && r(E`The exact kernel found a common part of ${h.toPrecision(6)} mm³ for bodies of which one has only ${l.toPrecision(6)} mm³. Export STL instead.`), u;
  }, a = /* @__PURE__ */ new Set(["translate", "rotate", "mirror"]);
  return new Proxy(e, { get: (c, f) => {
    if (f === "union")
      return o;
    if (f === "subtract")
      return s;
    if (f === "intersect")
      return i;
    const u = Reflect.get(c, f, c);
    return a.has(f) ? (l, ...h) => {
      const d = u.call(c, l, ...h);
      return d !== l && t.moved.set(d, l), d;
    } : typeof u == "function" ? u.bind(c) : u;
  } });
}
const Bo = 1e-7, Go = 1e-6, nf = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, jo = (e, t) => Math.abs(e - t) / Math.max(Math.abs(t), 1e-12), Rr = (e) => [e[0], e[1], e[2]], rf = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function ri(e) {
  if (!(e instanceof O))
    return e;
  const t = e.message;
  let n, r;
  return /^This is not a STEP file/.test(t) ? r = E("This is not a STEP file: it does not start with ISO-10303-21.") : /^The STEP file is incomplete/.test(t) ? r = E("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).") : /^STEP input must not be empty/.test(t) ? r = E("The STEP file is empty.") : /^The STEP file holds no solid/.test(t) ? r = E("The STEP file holds no solid (no B-rep body).") : (n = /^The STEP file is malformed: ([\s\S]*)$/.exec(t)) ? r = E`The STEP file is malformed: ${n[1]}` : (n = /^The STEP file cannot be read exactly: ([\s\S]*)$/.exec(t)) ? r = E`The STEP file cannot be read exactly, so nothing was imported: ${n[1]}` : (n = /^The STEP file's (.*) is an open surface \(a sheet\), not a closed solid\.$/.exec(t)) ? r = E`The STEP file's ${n[1]} is an open surface (a sheet), not a closed solid, so nothing was imported.` : (n = /^The STEP file's (.*) is not a valid closed solid, even after repair\.$/.exec(t)) ? r = E`The STEP file's ${n[1]} is not a valid closed solid, even after repair, so nothing was imported.` : (n = /^The STEP file holds (\d+) bodies; at most (\d+) can be imported\.$/.exec(t)) && (r = E`The STEP file holds ${n[1]} bodies; at most ${n[2]} can be imported at once.`), r ? new O(e.code, r, { cause: e }) : e;
}
function of(e, t, n, r) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new O("invalid-input", E("The STEP file is empty."));
  if (t.byteLength > Un)
    throw new O("unsupported", E`The STEP file is larger than ${Un / 1048576} MiB.`);
  let o;
  r?.({ phase: "read", done: 0, total: 1 });
  try {
    o = e.importStepBodies(t, { maxBodies: Lr });
  } catch (c) {
    throw ri(c);
  }
  const s = n.replace(/\.(step|stp)$/i, "") || "STEP body", i = o.bodies.length, a = o.bodies.map(({ solid: c, name: f, color: u, occurrence: l, instanceOf: h, placement: d }, m) => {
    r?.({ phase: "body", done: m, total: i });
    const g = rf(f) || (i > 1 ? `${s} ${m + 1}` : s), y = { name: g, occurrence: l ? l.map((p) => ({ product: p.product, instance: p.instance })) : null, color: nf(u) };
    if (typeof h == "number" && d) {
      const p = d.rotation;
      return { ...y, copyOf: { source: h, transform: { position: Rr(d.translation), rotation: Ti([p[0][0], p[0][1], p[0][2], p[1][0], p[1][1], p[1][2], p[2][0], p[2][1], p[2][2]]), scale: [1, 1, 1] } } };
    }
    return { ...y, body: oi(e, c, g) };
  });
  return r?.({ phase: "body", done: i, total: i }), { bodies: a, notes: o.notes };
}
function oi(e, t, n) {
  const r = e.volume(t), o = e.area(t), s = e.bbox(t), i = e.exportStep(t);
  if (i.length > no)
    throw new O("unsupported", E`${n}: its exact B-rep is larger than ${no / 1048576} MiB as STEP, so it cannot be stored in the model.`);
  const a = bn(e, t, n, ro);
  return Zl(n, r, s, a, ro.tolerance), { brep: { format: "step", text: i }, measures: { volume: r, area: o, min: Rr(s.min), max: Rr(s.max) }, display: a };
}
function sf(e, t, n) {
  const r = e.importStepBodies(t.brep.text, { maxBodies: 1 });
  if (r.bodies.length !== 1)
    throw new O("kernel-failure", E`${n}: the stored exact B-rep does not hold exactly one solid.`);
  const o = r.bodies[0].solid, s = e.bbox(o), i = t.measures;
  if (jo(e.volume(o), i.volume) > Bo || jo(e.area(o), i.area) > Bo || [0, 1, 2].some((a) => Math.abs(s.min[a] - i.min[a]) > Go || Math.abs(s.max[a] - i.max[a]) > Go))
    throw o.dispose(), new O("kernel-failure", E`${n}: its stored exact B-rep does not read back as it was imported (volume, area or box differ), so exact work on it is refused. Import the STEP file again.`);
  return o;
}
function si(e, t = 16) {
  const n = /* @__PURE__ */ new Map(), r = (s, i) => sf(e, s, i), o = (s) => `${Ii(s)}|${JSON.stringify(s.measures)}`;
  return {
    /** Read every exact body of `nodes` that is not cached yet. Call outside `k.scope`. The bodies of
     * this request are all kept (a 58-body STEP board measured with only 16 kept read 42 of them
     * twice); older ones are dropped down to `capacity`. */
    warm(s) {
      const i = /* @__PURE__ */ new Set();
      for (const a of s) {
        if (a.kind !== "exact-body")
          continue;
        const c = a, f = o(c), u = n.get(f);
        if (i.add(f), u) {
          n.delete(f), n.set(f, u);
          continue;
        }
        n.set(f, r(c, c.name));
      }
      for (const [a, c] of n) {
        if (n.size <= Math.max(t, i.size))
          break;
        i.has(a) || (n.delete(a), c.dispose());
      }
    },
    /** The cached solid, or one read now (owned by the caller's scope). */
    solid(s) {
      return n.get(o(s)) ?? r(s, s.name);
    },
    get size() {
      return n.size;
    },
    clear() {
      for (const s of n.values())
        s.dispose();
      n.clear();
    }
  };
}
class ln extends O {
  constructor(n, r) {
    super(n.code, n.message, r);
    le(this, "diagnostic");
    this.diagnostic = n, this.name = "ExactLoweringError";
  }
}
const fn = (e) => {
  throw new O("unsupported", e);
};
function Vo(e, t, n) {
  if (!n?.some((o) => o !== 0))
    return oo([...t]), e.profile.polygon([t]);
  oo([...t], [...n]);
  const r = t.map((o, s) => {
    const i = t[(s + 1) % t.length], a = n[s] ?? 0;
    return a ? { kind: "arc", via: us(o, i, a), to: i } : { kind: "line", to: i };
  });
  return e.profile.path(t[0], r);
}
const Xo = (e, t, n) => {
  const r = e.profile.circle(n);
  return t[0] || t[1] ? e.profile.translate(r, [t[0], t[1]]) : r;
};
function ar(e, t, n) {
  const r = t.profile;
  switch (r.kind) {
    case "rectangle":
      return e.profile.rectangle(ot(r.width, n), ot(r.depth, n), !0);
    case "circle":
      return Xo(e, r.center ?? [0, 0], ot(r.radius, n));
    case "outline":
      return Vo(e, r.points, r.bulges);
    case "region": {
      Pi(r.loops, (i) => ot(i, n));
      const o = (i) => i.kind === "circle" ? Xo(e, [ot(i.center[0], n), ot(i.center[1], n)], ot(i.radius, n)) : Vo(e, i.points, i.bulges), s = r.loops.map(o).map((i) => ({ profile: i, area: e.profile.area(i) })).sort((i, a) => a.area - i.area);
      return e.profile.subtract(s[0].profile, ...s.slice(1).map((i) => i.profile));
    }
    case "path":
      return fn("Close the sketch path before creating a solid.");
    default:
      return fn(`Sketch profile '${r.kind}' has no exact lowering.`);
  }
}
function tn(e, t, n) {
  let r = t;
  return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((o, s) => {
    n[s] && (r = e.rotate(r, o, n[s]));
  }), r;
}
const un = () => ({ origins: /* @__PURE__ */ new Map(), old: /* @__PURE__ */ new Map() }), af = /* @__PURE__ */ new Set(["box", "cylinder", "sphere", "hole", "code", "extrusion", "revolution", "exact-body"]);
function cf(e, t, n, r, o) {
  const s = e.topology(t), { faces: i } = s, { id: a } = n;
  if (Ui.has(n.kind)) {
    if (n.kind !== "exact-body")
      for (const l of i)
        r.origins.set(nr(a, l.index), `${a}~${n.kind}.${l.index}/${i.length}`);
    return e.nameFaces(t, i.map((l) => nr(a, l.index)));
  }
  const c = qc(s).map((l) => ht(a, l)), f = o ? Hs(o.shape) : n.kind !== "extrusion", u = n.kind === "code" ? Xt(n.program.version + n.program.source) : "";
  return f || (r.unsteady = !0), c.forEach((l, h) => {
    r.old.set(nr(a, h), { name: l, sure: f });
    const d = o && i[h].name && o.names.origins.get(i[h].name);
    d && r.origins.set(l, `${a}~${u}.${d}`);
  }), e.nameFaces(t, c);
}
const lf = (e, t, n, r) => e.nameFaces(t, e.topology(t).faces.map((o) => $t(o.name) ? zi(n, r, o.name) : null));
function Dn(e, t, n, r) {
  return _i(e.topology(n), r, (o) => bs(t, o));
}
function ff(e, t) {
  const n = t.lastIndexOf("/") + 1, r = e.old.get(t.slice(n));
  return r ? { name: t.slice(0, n) + r.name, sure: r.sure } : void 0;
}
function ii(e) {
  const t = new Map([...e.old].map(([n, { name: r, sure: o }]) => [r, { name: n, sure: o }]));
  return (n) => {
    const r = n.lastIndexOf("/") + 1, o = t.get(n.slice(r));
    return o && { name: n.slice(0, r) + o.name, sure: o.sure };
  };
}
function ai(e, t, n, r, o, s) {
  if (!o.some((x) => Ai(t, x)))
    return Dn(e, t, r, o);
  let i = !0;
  const a = o.map((x) => ({ ...x, faces: x.faces.map((v) => {
    if (!Ni(t, v))
      return v;
    const b = ff(s, v);
    return b?.sure || (i = !1), b?.name ?? v;
  }).sort() }));
  if (i)
    return Dn(e, t, r, a);
  const c = () => {
    throw new ys([], E("Its edges were chosen in an older version by face numbers that can change, and nothing shows any more which edges were meant. Choose the edges again; nothing was rebuilt."));
  }, { display: f } = n;
  if (!f || f.sourceKey !== Ur(t, n.id))
    return c();
  const u = e.topology(r), l = u.edges.reduce((x, v) => v.points.reduce((b, S) => Math.max(b, ...S.map(Math.abs)), x), 1), { size: h, operation: d } = Br(n, t), m = 2 * ds.tolerance, g = u.edges.flatMap((x, v) => {
    const b = x.points.length, S = x.curve === "line", $ = S ? [x.points[0].map((M, T) => (M + x.points[b - 1][T]) / 2)] : Array.from({ length: Math.min(5, b) }, (M, T) => x.points[Math.round((b - 1) * (0.3 + 0.1 * T))]);
    return Math.max(...$.map((M) => Xi(M, f))) > (S ? 1e-5 * l : m) ? [v] : [];
  }), y = Xn(f), p = (x) => {
    if (!x.every((v) => g.includes(v)))
      return !1;
    try {
      const v = d === "fillet" ? e.fillet(r, h, { edgeIndices: x }) : e.chamfer(r, h, { edgeIndices: x });
      return Math.abs(Xn(bn(e, v, n.name)) - y) <= 1e-6 * Math.abs(y);
    } catch {
      return !1;
    }
  };
  let w;
  try {
    w = Dn(e, t, r, a);
  } catch {
  }
  return w && p(w) ? w : g.length === o.length && p(g) ? g : c();
}
function Qr(e, t, n, r) {
  const { faces: o } = e.topology(n), s = /* @__PURE__ */ new Set();
  for (const i of r) {
    let a;
    if ("face" in i) {
      if (a = o.flatMap((c) => c.name === i.face ? [c.index] : []), !a.length)
        throw new O("invalid-input", E`The face ${bs(t, i.face)} no longer exists after an upstream change. Choose the face again; nothing was rebuilt.`);
    } else {
      const [c, f, u] = i.faceNormal, l = (g) => g[0] * c + g[1] * f + g[2] * u, h = o.filter((g) => g.surface === "plane" && l(g.normal) > 1 - 1e-9), d = Math.max(...h.map((g) => l(g.point))), m = i.outermost ? h.filter((g) => d - l(g.point) < 1e-6 * Math.max(1, Math.abs(d))) : h;
      if (!m.length || !i.outermost && m.length > 1)
        throw new O("invalid-input", m.length ? E`Several flat faces look in the direction ${i.faceNormal.join(", ")}; choose one by its name.` : E`No flat face looks in the direction ${i.faceNormal.join(", ")}.`);
      a = m.map((g) => g.index);
    }
    for (const c of a)
      s.add(c);
  }
  return [...s];
}
function uf(e, t, n, r) {
  if ("origin" in r)
    return r;
  const { faces: o } = e.topology(n), [s, ...i] = Qr(e, t, n, [r]).map((c) => o[c]), a = (c) => c.surface === "plane" && c.normal.every((f, u) => Math.abs(f - s.normal[u]) < 1e-9) && Math.abs(c.normal.reduce((f, u, l) => f + u * (c.point[l] - s.point[l]), 0)) < 1e-6;
  if (s.surface !== "plane" || !i.every(a))
    throw new O("invalid-input", E("The face that keeps its size must be flat."));
  return { origin: s.point, normal: s.normal.map((c) => -c) };
}
const hf = (e) => e === "fillet" || e === "chamfer";
function df(e, t, n, r, o) {
  const { operation: s, size: i } = r, a = (c) => ({ faceIndices: Qr(e, t, n, c) });
  if (s === "fillet")
    return e.fillet(n, i, o);
  if (s === "chamfer") {
    if (!r.measuredOn)
      return e.chamfer(n, i, o);
    const c = a(r.measuredOn);
    return e.chamfer(n, i, o, r.angle !== void 0 ? { angle: r.angle, reference: c } : { distance2: r.distance2, reference: c });
  }
  if (s === "shell") {
    const { openFaces: c = [], direction: f, corners: u } = r, l = { ...f ? { direction: f } : {}, ...u ? { corners: u } : {} };
    return c.every((h) => "faceNormal" in h) ? e.shell(n, i, c, l) : e.shell(n, i, a(c), l);
  }
  return e.draft(n, a(r.faces), i, uf(e, t, n, r.neutral));
}
function vt(e, t, n, r, o, s, i = !1, a, c = un(), f) {
  const u = i ? "named:" + n : n, l = o.get(u);
  if (l)
    return l;
  const h = t.nodes[n];
  let d, m;
  try {
    switch (h.kind) {
      case "box":
        d = e.box(h.size);
        break;
      case "cylinder":
        d = e.cylinder(h.radius, h.height);
        break;
      case "sphere":
        d = e.sphere(h.radius);
        break;
      // A standard hole: the same profile Manifold revolves; SMLib makes its walls true cylinders and cones.
      case "hole": {
        const x = ki(h);
        d = e.revolve(e.profile.polygon([x]), 360), i && (d = Nr(e, d, js(x), !1));
        break;
      }
      case "code": {
        const { shape: x } = hs(h.program), v = i ? Kc(x) : void 0, b = Wr(e, x, v);
        if (v && (m = { shape: x, names: v }), !b)
          throw new O("invalid-input", "Code produces no printable solid.");
        d = b;
        break;
      }
      case "extrusion": {
        const { distance: x, start: v, plane: b } = Di(h, t), S = t.sketches[h.sketchId];
        d = e.extrude(ar(e, S, t), x), i && (d = Vn(e, d, Ir(S, ($) => ot($, t)))), v && (d = e.translate(d, [0, 0, v])), b === "XZ" ? d = tn(e, d, [90, 0, 0]) : b === "YZ" && (d = tn(e, d, [90, 0, 90]));
        break;
      }
      case "revolution": {
        const { plane: x, angle: v, axisOffset: b } = Fi(h, t);
        let S = ar(e, t.sketches[h.sketchId], t);
        b && (S = e.profile.translate(S, [-b, 0])), d = Ws(e, S, v), i && (d = Nr(e, d, Gc(Ir(t.sketches[h.sketchId], ($) => ot($, t)), -b), e.profile.bounds(S).max[0] <= 0)), x === "XY" ? d = tn(e, d, [-90, 0, 0]) : x === "YZ" && (d = tn(e, d, [0, 0, 90])), b && (d = e.translate(d, x === "YZ" ? [0, b, 0] : [b, 0, 0]));
        break;
      }
      case "mirror": {
        const { axis: x, offset: v } = Ri(h, t), b = [0, 0, 0];
        b[x] = 1;
        const S = vt(e, t, h.source, r, o, s, i, a, c, f);
        if (d = e.mirror(S, b), v) {
          const M = [0, 0, 0];
          M[x] = 2 * v, d = e.translate(d, M);
        }
        const $ = (M) => M.map((T, I) => I === x ? -T : T);
        zo(S, d, $, (M) => $(M).map((T, I) => I === x ? T + 2 * v : T));
        break;
      }
      case "split": {
        const { normal: x, offset: v } = Ci(h, t), b = vt(e, t, h.source, r, o, s, i, a, c, f), S = () => new O("invalid-input", h.side === "positive" ? E("Nothing of the body lies on the + side of the split plane") : E("Nothing of the body lies on the − side of the split plane"));
        let $;
        try {
          $ = e.splitByPlane(b, x, v);
        } catch (M) {
          throw M instanceof Error && /nothing of the part lies/i.test(M.message) ? S() : M;
        }
        if (d = h.side === "positive" ? $[0] : $[1], e.solidCount(d) < 1 || !(e.volume(d) > 1e-8))
          throw S();
        jt(b, d);
        break;
      }
      case "pattern": {
        const x = Oi(h, t), v = vt(e, t, h.source, r, o, s, i, a, c, f), b = [v];
        if (x.mode === "linear")
          for (let S = 1; S < x.count; S++) {
            const $ = [0, 0, 0];
            $[x.axis] = S * x.spacing, b.push(e.translate(v, $));
          }
        else {
          const S = x.sweep / (Math.abs(x.sweep) === 360 ? x.count : x.count - 1), $ = [0, 0, 0];
          $[x.axis] = 1;
          for (let M = 1; M < x.count; M++)
            b.push(e.rotate(v, $, M * S, x.center));
        }
        i && b.forEach((S, $) => {
          b[$] = lf(e, S, n, $);
        }), d = e.union(b[0], ...b.slice(1)), c.unsteady = !0;
        break;
      }
      case "boolean": {
        (h.useHoleRoles || h.operation !== "subtract") && (c.unsteady = !0);
        const x = h.inputs.map((v) => vt(e, t, v, r, o, s, i, a, c, f));
        if (h.useHoleRoles) {
          const v = x.filter(($, M) => t.nodes[h.inputs[M]].role !== "hole"), b = x.filter(($, M) => t.nodes[h.inputs[M]].role === "hole");
          v.length || fn("A combination of holes only has no solid to export.");
          const S = v.length > 1 ? e.union(v[0], ...v.slice(1)) : v[0];
          d = b.length ? e.subtract(S, ...b) : S, v.length === 1 && jt(S, d);
        } else
          d = h.operation === "union" ? e.union(x[0], ...x.slice(1)) : h.operation === "subtract" ? e.subtract(x[0], ...x.slice(1)) : e.intersect(x[0], ...x.slice(1));
        !h.useHoleRoles && h.operation === "subtract" && jt(x[0], d);
        break;
      }
      case "exact-feature": {
        const x = Br(h, t), v = xs(x.edges) ? x.edges.references : void 0, b = vt(e, t, h.source, r, o, s, i || !!v || !!x.sheet || so(x).length > 0, a, c, f);
        if (f?.body(t, h.source, b), x.sheet) {
          d = zl(e, t, b, n, x.sheet, { edges: () => Dn(e, t, b, v), faces: ($) => Qr(e, t, b, $), profile: ($) => ar(e, $, t) }), f?.feature(t, h, x, b, d, () => bn(e, d, h.name));
          break;
        }
        const S = v ? { edgeIndices: ai(e, t, h, b, v, c) } : x.edges;
        s && El(b, x.operation, S, s), d = df(e, t, b, x, S), f?.feature(t, h, x, b, d, () => bn(e, d, h.name)), (i || v || so(x).length) && (d = Wc(e, d, b, h.id, x.operation, x.size)), hf(x.operation) && jt(b, d);
        break;
      }
      case "exact-body":
        d = a ? a.solid(h) : si(e, 0).solid(h);
        break;
      case "instance": {
        const x = t.nodes[h.source], v = (i ? "named:" : "") + "local:" + h.source;
        let b = o.get(v);
        if (!b) {
          const S = { ...t, nodes: { ...t.nodes, [x.id]: { ...x, transform: { ...ws(), scale: [...x.transform.scale] } } } };
          b = vt(e, S, x.id, r, /* @__PURE__ */ new Map(), s, i, a, c, f), o.set(v, b);
        }
        d = b;
        break;
      }
      case "mesh":
        return fn(h.surface ? "Reference surfaces have no exact solid." : "Imported meshes have no exact B-rep; only bodies built from primitives, sketches, features and CAD Script can be exported or measured exactly.");
      default:
        return fn(`'${h.kind}' has no exact lowering.`);
    }
    i && af.has(h.kind) && (d = cf(e, d, h, c, m));
    const { scale: g, rotation: y, position: p } = h.transform, w = d;
    if (g.some((x) => x !== 1) && (d = e.scale(d, g)), d = tn(e, d, y), p.some((x) => x !== 0) && (d = e.translate(d, p)), d !== w && g.every((x) => x === g[0])) {
      const x = br(y), v = (b) => [0, 1, 2].map((S) => x[3 * S] * b[0] + x[3 * S + 1] * b[1] + x[3 * S + 2] * b[2]);
      zo(w, d, v, (b) => v(b).map((S, $) => S * g[0] + p[$]), g[0]);
    }
  } catch (g) {
    if (g instanceof ln)
      throw g;
    const y = g instanceof O ? g.code : "invalid-input";
    if (g instanceof ys)
      throw new ln({ code: "invalid-input", bodyId: r, nodeId: n, feature: h.kind, reason: g.code, message: `${h.name}: ${g.message}` }, { cause: g });
    let p = g instanceof Error ? g.message : String(g);
    const w = /the kernel did not finish within ([\d.]+) s/.exec(p);
    throw w && (p = E`The exact kernel stopped this step at its own ${w[1]} s limit, so it was not built. The model was not changed. Try a simpler body.`), new ln({ code: y, bodyId: r, nodeId: n, feature: h.kind, message: `${h.name} (${h.kind}): ${p}` }, { cause: g });
  }
  return o.set(u, d), d;
}
function ci(e, t, n, r, o, s) {
  const i = Ql(e), a = vt(ni(e), t, n, r, /* @__PURE__ */ new Map(), s.limits, o, s.breps, s.notes, i);
  return i?.body(t, n, a), a;
}
function eo(e, t, n, r = {}) {
  if (!t.roots.includes(n))
    throw new O("invalid-input", `${n} is not a top-level body.`);
  return ci(e, t, n, n, !!r.named, r);
}
function Bt(e, t, n, r = {}) {
  const o = t.nodes[n];
  if (!o)
    throw new O("invalid-input", `${n} is not a node of this model.`);
  const s = r.local ? { ...t, nodes: { ...t.nodes, [n]: { ...o, transform: ws() } } } : t, i = t.roots.find((a) => a === n) ?? n;
  return ci(e, s, n, i, !!r.named, r);
}
const Ho = 2e3, Ko = 6e3, Fr = 4e5;
function li(e) {
  const t = Math.hypot(...e.max.map((n, r) => n - e.min[r]));
  return Math.min(0.05, Math.max(0.01, t * 2e-4));
}
const mf = (e) => e.flatMap((t) => [t[0], t[1], t[2]]);
function pf(e, t) {
  if (!e || !t)
    return;
  const n = e.lastIndexOf("/") + 1, r = t.get(e.slice(n));
  return r && e.slice(0, n) + r;
}
function gf(e, t, n, r, o = { triangles: Fr }, s) {
  const i = s && ii(s), a = e.topology(t);
  if (a.faces.length > Ho || a.edges.length > Ko)
    throw new O("unsupported", E`${r} has ${a.faces.length} faces and ${a.edges.length} edges, more than an exact drawing takes (${Ho} and ${Ko}).`);
  const c = e.bbox(t), f = { min: [...c.min], max: [...c.max] }, u = li(f);
  let l = Nt(e, t, { tolerance: u, angleDeg: 10, faces: !0 });
  if (l?.bands && l.planarFallbacks && (l = Nt(e, t, { tolerance: u, angleDeg: 10, bands: !1, faces: !0 })), !l?.faceOf)
    throw new O("unsupported", E`${r}: the exact kernel did not mesh the body face by face.`);
  const h = l.indices.length / 3;
  if (h > o.triangles)
    throw new O("unsupported", E`${r}: the exact drawing would need more than ${Fr} triangles.`);
  return o.triangles -= h, {
    id: n,
    name: r,
    tolerance: u,
    bounds: f,
    faces: a.faces.map((d) => {
      const m = pf(d.name, s?.origins), g = d.name ? i?.(d.name) : void 0;
      return {
        surface: d.surface,
        ...d.name ? { name: d.name } : {},
        ...m ? { origin: m } : {},
        ...g ? { old: g } : {},
        point: [...d.point],
        normal: [...d.normal],
        ...d.radius !== void 0 ? { radius: d.radius } : {},
        ...d.axis ? { axis: { origin: [...d.axis.origin], direction: [...d.axis.direction] } } : {}
      };
    }),
    edges: a.edges.map((d) => ({
      curve: d.curve,
      faces: [...d.faces],
      points: mf(d.points),
      closed: d.closed,
      length: d.length,
      ...d.curve === "circle" && d.radius !== void 0 && d.center && d.axis ? { circle: { center: [...d.center], radius: d.radius, axis: [...d.axis] } } : {}
    })),
    mesh: { positions: Float64Array.from(l.positions), indices: Uint32Array.from(l.indices), faceOf: Uint32Array.from(l.faceOf) }
  };
}
function yf(e, t, n, r) {
  const o = [], s = [], i = { triangles: Fr };
  for (const a of n) {
    const c = t.nodes[a].name;
    try {
      o.push(e.scope(() => {
        const f = un(), u = eo(e, t, a, { limits: r.limits, breps: r.breps, named: !0, notes: f });
        if (!e.isValid(u))
          throw new O("kernel-failure", E`${c}: the exact result is not a valid closed solid.`);
        return gf(e, u, a, c, i, f);
      }));
    } catch (f) {
      if (r.fatal(f))
        throw f;
      const u = f instanceof ln ? f.diagnostic.code : f instanceof O ? f.code : "kernel-failure";
      s.push({ id: a, name: c, code: u, message: f instanceof Error ? f.message : String(f) });
    }
  }
  return { bodies: o, failures: s };
}
const wf = 5, Wo = 4e3, qo = (e) => ({
  surface: e.surface,
  point: [...e.point],
  normal: [...e.normal],
  ...e.radius !== void 0 ? { radius: e.radius } : {},
  ...e.axis ? { axis: { origin: [...e.axis.origin], direction: [...e.axis.direction] } } : {}
});
function xf(e, t, n, r) {
  const o = e.bbox(t), s = o.max[n] - o.min[n], i = Math.max(1e-9, s * 1e-12);
  if (!(r > o.min[n] + i && r < o.max[n] - i))
    return [];
  const a = [n === 0 ? 1 : 0, n === 1 ? 1 : 0, 0];
  let c;
  try {
    c = e.splitByPlane(t, a, r);
  } catch (h) {
    if (h instanceof O && /nothing of the part lies/.test(h.message))
      return [];
    throw h;
  }
  const f = e.topology(c[0]), u = new Set(f.faces.filter((h) => h.surface === "plane" && h.normal[n] < -1 + 1e-9 && Math.abs(h.point[n] - r) <= Math.max(1e-7, Math.abs(r) * 1e-12)).map((h) => h.index));
  if (!u.size)
    return [];
  const l = f.edges.filter((h) => h.faces.some((d) => u.has(d)) && !h.faces.every((d) => u.has(d)));
  if (l.length > Wo)
    throw new O("unsupported", E`The section's cut face has ${l.length} edges, more than ${Wo}.`);
  return l.map((h) => {
    const d = h.faces.find((y) => u.has(y)), m = h.faces.find((y) => !u.has(y)), g = [qo(f.faces[d]), ...m !== void 0 ? [qo(f.faces[m])] : []];
    return {
      curve: h.curve,
      faces: g.map((y, p) => p),
      points: h.points.flatMap((y) => [y[0], y[1], y[2]]),
      closed: h.closed,
      length: h.length,
      surfaces: g,
      ...h.curve === "circle" && h.radius !== void 0 && h.center && h.axis ? { circle: { center: [...h.center], radius: h.radius, axis: [...h.axis] } } : {}
    };
  });
}
function bf(e, t, n, r, o) {
  if (r.axis !== 0 && r.axis !== 1 || !Array.isArray(r.positions) || !r.positions.length || r.positions.length > wf || !r.positions.every((a) => typeof a == "number" && Number.isFinite(a) && Math.abs(a) <= 1e5))
    throw new O("invalid-input", E("Give the section axis and up to five cut positions."));
  const s = [], i = [];
  for (const a of n) {
    const c = t.nodes[a].name;
    try {
      s.push(e.scope(() => {
        const f = eo(e, t, a, { limits: o.limits, breps: o.breps });
        if (!e.isValid(f))
          throw new O("kernel-failure", E`${c}: the exact result is not a valid closed solid.`);
        return { id: a, name: c, legs: r.positions.map((u) => xf(e, f, r.axis, u)) };
      }));
    } catch (f) {
      if (o.fatal(f))
        throw f;
      const u = f instanceof ln ? f.diagnostic.code : f instanceof O ? f.code : "kernel-failure";
      i.push({ id: a, name: c, code: u, message: f instanceof Error ? f.message : String(f) });
    }
  }
  return { axis: r.axis, positions: [...r.positions], bodies: s, failures: i };
}
class U extends Error {
  constructor(n, r = "invalid-input") {
    super(n);
    le(this, "code");
    this.name = "IgesError", this.code = r;
  }
}
const Yo = 16 * 1024 * 1024, Zo = 2e5, Mf = 1e6, vf = { 1: 25.4, 2: 1, 4: 304.8, 5: 1609344, 6: 1e3, 7: 1e6, 8: 0.0254, 9: 1e-3, 10: 10, 11: 254e-7 }, Ef = { IN: 25.4, INCH: 25.4, MM: 1, FT: 304.8, MI: 1609344, M: 1e3, KM: 1e6, MIL: 0.0254, UM: 1e-3, MICRON: 1e-3, CM: 10, UIN: 254e-7 };
function hn(e) {
  const t = e.replace(/\s+/g, "").replace(/[dD]/, "E");
  return t ? /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t) ? Number(t) : NaN : NaN;
}
function fi(e, t, n, r = Mf) {
  const o = [];
  let s = 0;
  const i = e.length;
  for (; ; ) {
    if (o.length > r)
      throw new U(E`An IGES entity has more than ${r} parameters.`);
    for (; s < i && e[s] === " "; )
      s++;
    const a = /^(\d+)[Hh]/.exec(e.slice(s, s + 12));
    let c;
    if (a) {
      const u = Number(a[1]), l = s + a[0].length;
      if (l + u > i)
        throw new U(E("The IGES file is malformed: a Hollerith string runs past the end of its section."));
      for (c = { text: e.slice(l, l + u), string: !0 }, s = l + u; s < i && e[s] === " "; )
        s++;
    } else {
      let u = s;
      for (; u < i && e[u] !== t && e[u] !== n; )
        u++;
      c = { text: e.slice(s, u).trim(), string: !1 }, s = u;
    }
    if (o.push(c), s >= i)
      return { parameters: o, end: i };
    const f = e[s++];
    if (f === n)
      return { parameters: o, end: s };
    if (f !== t)
      throw new U(E("The IGES file is malformed: a parameter is followed by text that is not a delimiter."));
  }
}
const rt = (e, t) => e.slice(t * 8, t * 8 + 8), Ge = (e) => {
  const t = e.trim();
  if (!t)
    return 0;
  const n = Number(t);
  return Number.isInteger(n) ? n : NaN;
};
function Sf(e) {
  let t = "";
  for (let r = 0; r < e.length; r += 65536)
    t += String.fromCharCode(...e.subarray(r, Math.min(e.length, r + 65536)));
  let n = t.split(/\r\n|\n|\r/);
  return n.length && n[n.length - 1] === "" && n.pop(), n.length === 1 && n[0].length > 80 && n[0].length % 80 === 0 && (n = n[0].match(/[\s\S]{80}/g)), n.map((r) => r.length < 80 ? r.padEnd(80, " ") : r);
}
function $f(e) {
  if (!e.byteLength)
    throw new U(E("The IGES file is empty."));
  if (e.byteLength > Yo)
    throw new U(E`The IGES file is larger than ${Yo / 1048576} MiB.`);
  const t = Sf(e), n = t[0] ?? "";
  if (n[72] === "B" || n[72] === "C")
    throw new U(E("This IGES file uses the binary or compressed form; only the fixed 80-column ASCII form can be read."));
  const r = { S: [], G: [], D: [], P: [], T: [] };
  let o = "";
  for (const h of t) {
    if (h.length > 80 && h.slice(80).trim())
      throw new U(E("This is not an IGES file: its records are longer than 80 columns."));
    const d = h[72];
    if (!(d in r))
      throw new U(E("This is not an IGES file: a record has no section letter (S, G, D, P or T) in column 73."));
    if (o[o.length - 1] !== d) {
      if (o.includes(d))
        throw new U(E("This is not an IGES file: its sections are not in the order Start, Global, Directory, Parameter, Terminate."));
      o += d;
    }
    r[d].push(h);
  }
  if (!/^S?GDPT$/.test(o) && !/^S?GT$/.test(o))
    throw new U(o.includes("T") ? E("This is not an IGES file: its sections are not in the order Start, Global, Directory, Parameter, Terminate.") : E("The IGES file is incomplete: it has no Terminate section (was it cut short?)."));
  const s = r.T[0], i = [0, 1, 2, 3].map((h) => {
    const d = s.slice(h * 8, h * 8 + 8);
    return { letter: d[0], count: Ge(d.slice(1)) };
  });
  for (const { letter: h, count: d } of i)
    if (h in r && r[h].length !== d)
      throw new U(E`The IGES file is incomplete: its Terminate section counts ${d} ${h} records but the file has ${r[h].length} (was it cut short?).`);
  if (r.D.length % 2)
    throw new U(E("The IGES file is malformed: its Directory Entry section has an odd number of records."));
  const a = r.D.length / 2;
  if (a > Zo)
    throw new U(E`The IGES file has ${a} entities; at most ${Zo} can be read.`);
  const c = Tf(r.G.map((h) => h.slice(0, 72)).join("")), f = [];
  for (let h = 0; h < a; h++) {
    const d = r.D[2 * h], m = r.D[2 * h + 1], g = rt(d, 8).trim().padStart(8, "0"), y = {
      de: 2 * h + 1,
      type: Ge(rt(d, 0)),
      form: Ge(rt(m, 4)),
      transform: Ge(rt(d, 6)),
      color: Ge(rt(m, 2)),
      blank: Ge(g.slice(0, 2)),
      subordinate: Ge(g.slice(2, 4)),
      use: Ge(g.slice(4, 6)),
      label: rt(m, 7).trim(),
      subscript: Ge(rt(m, 8)),
      parameterStart: Ge(rt(d, 1)),
      parameterLines: Ge(rt(m, 3))
    };
    if (![y.type, y.form, y.transform, y.color, y.parameterStart, y.parameterLines].every(Number.isFinite) || y.type < 0)
      throw new U(E`The IGES file is malformed: directory entry ${y.de} is not a valid entry.`);
    f.push({ ...y, subscript: Number.isFinite(y.subscript) ? y.subscript : 0 });
  }
  const u = r.P, l = /* @__PURE__ */ new Map();
  return {
    start: r.S.map((h) => h.slice(0, 72).trimEnd()).join(`
`).trim(),
    global: c,
    entities: f,
    entity(h) {
      if (!(!Number.isInteger(h) || h < 1 || h % 2 !== 1))
        return f[(h - 1) / 2];
    },
    parameters(h) {
      const d = l.get(h.de);
      if (d)
        return d;
      if (h.parameterStart < 1 || h.parameterLines < 1 || h.parameterStart - 1 + h.parameterLines > u.length)
        throw new U(E`The IGES file is malformed: the parameters of entity ${h.type} (directory entry ${h.de}) lie outside the Parameter Data section.`);
      let m = "";
      for (let w = h.parameterStart - 1; w < h.parameterStart - 1 + h.parameterLines; w++)
        m += u[w].slice(0, 64);
      const { parameters: g } = fi(m, c.parameterDelimiter, c.recordDelimiter);
      if (hn(g[0]?.text ?? "") !== h.type)
        throw new U(E`The IGES file is malformed: directory entry ${h.de} names entity ${h.type} but its parameters start with ${g[0]?.text ?? ""}.`);
      const p = g.slice(1);
      return l.set(h.de, p), p;
    }
  };
}
function Tf(e) {
  let t = 0, n = ",", r = ";";
  const o = (d) => {
    if (e.startsWith("1H", t) || e.startsWith("1h", t)) {
      const m = e[t + 2];
      return t += 3, m;
    }
    return d;
  };
  if (n = o(","), e[t] !== n)
    throw new U(E("The IGES file is malformed: its Global section does not start with the parameter delimiter."));
  if (t++, r = o(";"), n === r)
    throw new U(E("The IGES file is malformed: its parameter and record delimiters are the same character."));
  if (e[t] !== n && e[t] !== r)
    throw new U(E("The IGES file is malformed: its Global section does not start with the parameter delimiter."));
  const s = e[t] === r ? [] : fi(e.slice(t + 1), n, r, 64).parameters, i = (d) => s[d - 3], a = (d) => i(d)?.text ?? "", c = (d, m) => {
    const g = i(d);
    if (!g || !g.text)
      return m;
    const y = hn(g.text);
    return Number.isFinite(y) ? y : m;
  }, f = c(14, 1), u = a(15).trim().toUpperCase();
  let l = f === 3 ? Ef[u.replace(/[^A-Z]/g, "")] : vf[f];
  if (l === void 0)
    throw new U(f === 3 ? E`The IGES file's units (${u || "?"}) are not known.` : E`The IGES file's units flag ${f} is not defined.`);
  const h = c(13, 1);
  if (!(h > 0))
    throw new U(E("The IGES file is malformed: its model space scale is not positive."));
  return {
    parameterDelimiter: n,
    recordDelimiter: r,
    senderProductId: a(3),
    fileName: a(4),
    system: a(5),
    preprocessor: a(6),
    modelScale: h,
    unitsFlag: f,
    unitsName: u,
    unitMm: l,
    resolution: Math.abs(c(19, 0)),
    maxCoordinate: Math.abs(c(20, 0)),
    version: c(23, 0)
  };
}
const te = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], Q = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], q = (e, t) => [e[0] * t, e[1] * t, e[2] * t], ee = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], ue = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Y = (e) => Math.hypot(e[0], e[1], e[2]), se = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1], e[2] - t[2]), ae = (e) => {
  const t = Y(e);
  return t > 0 ? [e[0] / t, e[1] / t, e[2] / t] : [0, 0, 0];
};
function dn(e) {
  const t = Math.abs(e[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  return ae(ue(e, t));
}
const je = 2 * Math.PI, cr = { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }, If = (e) => ({ m: [e, 0, 0, 0, e, 0, 0, 0, e], t: [0, 0, 0] }), pt = (e, t) => [e.m[0] * t[0] + e.m[1] * t[1] + e.m[2] * t[2], e.m[3] * t[0] + e.m[4] * t[1] + e.m[5] * t[2], e.m[6] * t[0] + e.m[7] * t[1] + e.m[8] * t[2]], ke = (e, t) => te(pt(e, t), e.t);
function lr(e, t) {
  const n = [];
  for (let r = 0; r < 3; r++)
    for (let o = 0; o < 3; o++)
      n.push(e.m[3 * r] * t.m[o] + e.m[3 * r + 1] * t.m[3 + o] + e.m[3 * r + 2] * t.m[6 + o]);
  return { m: n, t: ke(e, t.t) };
}
function Af(e) {
  const t = [0, 1, 2].map((o) => [e.m[o], e.m[3 + o], e.m[6 + o]]), n = Y(t[0]);
  return n > 0 && t.every((o) => Math.abs(Y(o) - n) <= 1e-9 * n) && Math.abs(ee(t[0], t[1])) <= 1e-9 * n * n && Math.abs(ee(t[0], t[2])) <= 1e-9 * n * n && Math.abs(ee(t[1], t[2])) <= 1e-9 * n * n ? n : null;
}
function Kn(e, t, n, r) {
  const o = t, s = n;
  if (r >= e[s])
    return s - 1;
  if (r <= e[o])
    return o;
  let i = o, a = s;
  for (; a - i > 1; ) {
    const c = i + a >> 1;
    r < e[c] ? a = c : i = c;
  }
  for (; i < s - 1 && e[i + 1] <= r; )
    i++;
  return i;
}
function Wn(e, t, n, r) {
  const o = [1], s = [0], i = [0];
  for (let a = 1; a <= t; a++) {
    s[a] = r - e[n + 1 - a], i[a] = e[n + a] - r;
    let c = 0;
    for (let f = 0; f < a; f++) {
      const u = i[f + 1] + s[a - f], l = u !== 0 ? o[f] / u : 0;
      o[f] = c + i[f + 1] * l, c = s[a - f] * l;
    }
    o[a] = c;
  }
  return o;
}
function Nf(e, t) {
  const n = e.poles.length, r = Kn(e.knots, e.degree, n, t), o = Wn(e.knots, e.degree, r, t);
  let s = 0, i = 0, a = 0, c = 0;
  for (let f = 0; f <= e.degree; f++) {
    const u = r - e.degree + f, l = (e.weights ? e.weights[u] : 1) * o[f], h = e.poles[u];
    s += h[0] * l, i += h[1] * l, a += h[2] * l, c += l;
  }
  return [s / c, i / c, a / c];
}
function _f(e, t, n) {
  const r = e.poles.length, o = e.poles[0].length, s = Kn(e.knotsU, e.degreeU, r, t), i = Kn(e.knotsV, e.degreeV, o, n), a = Wn(e.knotsU, e.degreeU, s, t), c = Wn(e.knotsV, e.degreeV, i, n);
  let f = 0, u = 0, l = 0, h = 0;
  for (let d = 0; d <= e.degreeU; d++)
    for (let m = 0; m <= e.degreeV; m++) {
      const g = s - e.degreeU + d, y = i - e.degreeV + m, p = (e.weights ? e.weights[g][y] : 1) * a[d] * c[m], w = e.poles[g][y];
      f += w[0] * p, u += w[1] * p, l += w[2] * p, h += p;
    }
  return [f / h, u / h, l / h];
}
function fr(e, t, n) {
  const r = e.poles.length, o = e.poles[0].length, s = t === "u", i = s ? e.degreeU : e.degreeV, a = s ? e.knotsU : e.knotsV, f = Kn(a, i, s ? r : o, n), u = Wn(a, i, f, n), l = s ? o : r, h = [], d = [];
  for (let g = 0; g < l; g++) {
    let y = 0, p = 0, w = 0, x = 0;
    for (let v = 0; v <= i; v++) {
      const b = f - i + v, [S, $] = s ? [b, g] : [g, b], M = (e.weights ? e.weights[S][$] : 1) * u[v], T = e.poles[S][$];
      y += T[0] * M, p += T[1] * M, w += T[2] * M, x += M;
    }
    h.push([y / x, p / x, w / x]), d.push(x);
  }
  const m = d.some((g) => Math.abs(g - d[0]) > 1e-12 * Math.abs(d[0]));
  return { degree: s ? e.degreeV : e.degreeU, knots: s ? [...e.knotsV] : [...e.knotsU], poles: h, weights: m ? d : null };
}
function Oe(e) {
  return e.kind === "line" ? [0, 1] : e.kind === "circle" ? [e.a0, e.a1] : [e.t0, e.t1];
}
function ie(e, t) {
  if (e.kind === "line")
    return te(e.p, q(Q(e.q, e.p), t));
  if (e.kind === "circle") {
    const n = ue(e.n, e.x);
    return te(e.c, te(q(e.x, e.r * Math.cos(t)), q(n, e.r * Math.sin(t))));
  }
  return Nf(e, t);
}
function ui(e) {
  if (e.kind === "line")
    return 3;
  if (e.kind === "circle")
    return Math.max(5, Math.ceil((e.a1 - e.a0) / je * 48) + 1);
  const t = new Set(e.knots.filter((n) => n > e.t0 && n < e.t1)).size + 1;
  return Math.min(400, Math.max(9, t * Math.max(4, 2 * e.degree) + 1));
}
function on(e, t) {
  if (e.kind === "line")
    return { kind: "line", p: ke(t, e.p), q: ke(t, e.q) };
  if (e.kind === "nurbs")
    return { ...e, poles: e.poles.map((s) => ke(t, s)) };
  const n = Af(t);
  if (n === null)
    return on(qn(e), t);
  const r = ae(pt(t, e.x)), o = ae(pt(t, ue(e.n, e.x)));
  return { kind: "circle", c: ke(t, e.c), n: ae(ue(r, o)), x: r, r: e.r * n, a0: e.a0, a1: e.a1 };
}
function qn(e) {
  const t = e.a1 - e.a0, n = Math.max(1, Math.ceil(t / (Math.PI / 2) - 1e-9)), r = t / n, o = Math.cos(r / 2), s = ue(e.n, e.x), i = (u, l) => te(e.c, te(q(e.x, l * Math.cos(u)), q(s, l * Math.sin(u)))), a = [], c = [], f = [0, 0, 0];
  for (let u = 0; u < n; u++) {
    const l = e.a0 + u * r;
    u === 0 && (a.push(i(l, e.r)), c.push(1)), a.push(i(l + r / 2, e.r / o)), c.push(o), a.push(i(l + r, e.r)), c.push(1), u > 0 && f.push(u / n, u / n);
  }
  return f.push(1, 1, 1), { kind: "nurbs", degree: 2, knots: f, poles: a, weights: c, t0: 0, t1: 1 };
}
function Jo(e) {
  return e.kind === "nurbs" ? e : e.kind === "circle" ? qn(e) : { kind: "nurbs", degree: 1, knots: [0, 0, 1, 1], poles: [e.p, e.q], weights: null, t0: 0, t1: 1 };
}
const Pf = (e, t, n, r) => {
  const o = Q(e, t), s = Math.cos(r), i = Math.sin(r);
  return te(t, te(te(q(o, s), q(ue(n, o), i)), q(n, ee(n, o) * (1 - s))));
};
function Re(e, t, n) {
  switch (e.kind) {
    case "plane":
      return te(e.o, te(q(e.x, t), q(ue(e.n, e.x), n)));
    case "cylinder": {
      const r = ue(e.z, e.x);
      return te(e.o, te(te(q(e.x, e.r * Math.cos(t)), q(r, e.r * Math.sin(t))), q(e.z, n)));
    }
    case "cone": {
      const r = ue(e.z, e.x), o = e.r + n * Math.tan(e.semiAngle);
      return te(e.o, te(te(q(e.x, o * Math.cos(t)), q(r, o * Math.sin(t))), q(e.z, n)));
    }
    case "sphere": {
      const r = ue(e.z, e.x), o = e.r * Math.cos(n);
      return te(e.o, te(te(q(e.x, o * Math.cos(t)), q(r, o * Math.sin(t))), q(e.z, e.r * Math.sin(n))));
    }
    case "torus": {
      const r = ue(e.z, e.x), o = e.major + e.minor * Math.cos(n);
      return te(e.o, te(te(q(e.x, o * Math.cos(t)), q(r, o * Math.sin(t))), q(e.z, e.minor * Math.sin(n))));
    }
    case "revolution":
      return Pf(ie(e.curve, n), e.p, e.d, t);
    case "extrusion":
      return te(ie(e.curve, t), q(e.d, n));
    case "nurbs":
      return _f(e, t, n);
  }
}
function tr(e) {
  switch (e.kind) {
    case "revolution": {
      const t = Oe(e.curve);
      return { u: [0, je], v: t, periodU: je, periodV: Qo(e.curve) ? t[1] - t[0] : 0 };
    }
    case "extrusion": {
      const t = Oe(e.curve);
      return { u: t, v: [0, 1], periodU: Qo(e.curve) ? t[1] - t[0] : 0, periodV: 0 };
    }
    case "nurbs": {
      const t = [e.knotsU[e.degreeU], e.knotsU[e.poles.length]], n = [e.knotsV[e.degreeV], e.knotsV[e.poles[0].length]], r = Math.max(1e-12, ...e.poles.flat().map((s) => Math.abs(s[0]) + Math.abs(s[1]) + Math.abs(s[2]))), o = (s) => [0, 0.25, 0.5, 0.75, 1].every((i) => {
        const a = s === "u" ? Re(e, t[0], n[0] + i * (n[1] - n[0])) : Re(e, t[0] + i * (t[1] - t[0]), n[0]), c = s === "u" ? Re(e, t[1], n[0] + i * (n[1] - n[0])) : Re(e, t[0] + i * (t[1] - t[0]), n[1]);
        return se(a, c) <= 1e-9 * r;
      });
      return { u: t, v: n, periodU: o("u") ? t[1] - t[0] : 0, periodV: o("v") ? n[1] - n[0] : 0 };
    }
    case "torus":
      return { u: [0, je], v: [0, je], periodU: je, periodV: je };
    case "sphere":
      return { u: [0, je], v: [-Math.PI / 2, Math.PI / 2], periodU: je, periodV: 0 };
    case "cylinder":
    case "cone":
      return { u: [0, je], v: [-1, 1], periodU: je, periodV: 0 };
    case "plane":
      return { u: [-1, 1], v: [-1, 1], periodU: 0, periodV: 0 };
  }
}
function Qo(e) {
  const [t, n] = Oe(e), r = ie(e, t), o = ie(e, n);
  return se(r, o) <= 1e-9 * Math.max(1, Y(r));
}
function hi(e, t, n) {
  const r = tr(e), o = 1e-6 * Math.max(1e-3, r.u[1] - r.u[0]), s = 1e-6 * Math.max(1e-3, r.v[1] - r.v[0]), i = Re(e, t, n), a = (g) => e.kind === "nurbs" ? Math.min(r.u[1], Math.max(r.u[0], g)) : g, c = (g) => e.kind === "nurbs" ? Math.min(r.v[1], Math.max(r.v[0], g)) : g, f = a(t - o), u = a(t + o), l = c(n - s), h = c(n + s), d = q(Q(Re(e, u, n), Re(e, f, n)), 1 / (u - f || 1)), m = q(Q(Re(e, t, h), Re(e, t, l)), 1 / (h - l || 1));
  return { p: i, su: d, sv: m };
}
function Of(e, t) {
  switch (e.kind) {
    case "plane": {
      const n = Q(t, e.o);
      return [ee(n, e.x), ee(n, ue(e.n, e.x))];
    }
    case "cylinder":
    case "cone": {
      const n = Q(t, e.o), r = ue(e.z, e.x);
      return [Math.atan2(ee(n, r), ee(n, e.x)), ee(n, e.z)];
    }
    case "sphere": {
      const n = Q(t, e.o), r = ue(e.z, e.x);
      return [Math.atan2(ee(n, r), ee(n, e.x)), Math.asin(Math.max(-1, Math.min(1, ee(n, e.z) / e.r)))];
    }
    case "torus": {
      const n = Q(t, e.o), r = ue(e.z, e.x), o = ee(n, e.x), s = ee(n, r);
      return [Math.atan2(s, o), Math.atan2(ee(n, e.z), Math.hypot(o, s) - e.major)];
    }
    default:
      return null;
  }
}
function Cf(e, t, n, r = 0) {
  const o = Of(e, t);
  if (o)
    return { u: o[0], v: o[1], gap: se(Re(e, o[0], o[1]), t) };
  const s = tr(e), i = (f, u) => {
    for (let l = 0; l < 40; l++) {
      const { p: h, su: d, sv: m } = hi(e, f, u), g = Q(h, t), y = ee(d, d), p = ee(d, m), w = ee(m, m), x = -ee(d, g), v = -ee(m, g), b = y * w - p * p;
      if (!(Math.abs(b) > 1e-300))
        break;
      let S = (x * w - p * v) / b, $ = (y * v - p * x) / b;
      const M = (s.u[1] - s.u[0]) / 2, T = (s.v[1] - s.v[0]) / 2;
      if (Math.abs(S) > M && (S = Math.sign(S) * M), Math.abs($) > T && ($ = Math.sign($) * T), f += S, u += $, e.kind === "nurbs") {
        if (s.periodU) {
          for (; f < s.u[0]; )
            f += s.periodU;
          for (; f > s.u[1]; )
            f -= s.periodU;
        } else
          f = Math.min(s.u[1], Math.max(s.u[0], f));
        if (s.periodV) {
          for (; u < s.v[0]; )
            u += s.periodV;
          for (; u > s.v[1]; )
            u -= s.periodV;
        } else
          u = Math.min(s.v[1], Math.max(s.v[0], u));
      }
      if (Math.abs(S) < 1e-12 * (s.u[1] - s.u[0] + 1) && Math.abs($) < 1e-12 * (s.v[1] - s.v[0] + 1))
        break;
    }
    return { u: f, v: u, gap: se(Re(e, f, u), t) };
  };
  let a;
  if (n) {
    let [f, u] = n;
    if (e.kind === "nurbs") {
      if (s.periodU) {
        for (; f < s.u[0]; )
          f += s.periodU;
        for (; f > s.u[1]; )
          f -= s.periodU;
      } else
        f = Math.min(s.u[1], Math.max(s.u[0], f));
      if (s.periodV) {
        for (; u < s.v[0]; )
          u += s.periodV;
        for (; u > s.v[1]; )
          u -= s.periodV;
      } else
        u = Math.min(s.v[1], Math.max(s.v[0], u));
    }
    a = i(f, u);
  }
  const c = Math.max(1, Y(t));
  if (!a || a.gap > Math.max(r, 1e-7 * c)) {
    let u = [s.u[0], s.v[0]], l = 1 / 0;
    for (let d = 0; d <= 16; d++)
      for (let m = 0; m <= 16; m++) {
        const g = s.u[0] + (s.u[1] - s.u[0]) * d / 16, y = s.v[0] + (s.v[1] - s.v[0]) * m / 16, p = se(Re(e, g, y), t);
        p < l && (l = p, u = [g, y]);
      }
    const h = i(u[0], u[1]);
    (!a || h.gap < a.gap) && (a = h);
  }
  return a;
}
function Rf(e, t, n = 0) {
  const r = tr(e), o = Math.max(1e-9, ...t.map((p) => se(p, t[0]))), s = [], i = [];
  let a, c = !1, f = !1, u = 0;
  for (const p of t) {
    const w = Cf(e, p, a, n);
    u = Math.max(u, w.gap);
    const { su: x, sv: v } = hi(e, w.u, w.v);
    if (Y(ue(x, v)) <= 1e-10 * Math.max(Y(x) * Y(v), 1e-300) || Y(x) < 1e-9 * o && r.periodU > 0 || Y(v) < 1e-9 * o && r.periodV > 0) {
      c = !0;
      continue;
    }
    let S = w.u, $ = w.v;
    a && (r.periodU && (S += Math.round((a[0] - S) / r.periodU) * r.periodU), r.periodV && ($ += Math.round((a[1] - $) / r.periodV) * r.periodV)), c && (s.length ? i.push(s.length) : f = !0), c = !1, s.push([S, $]), a = [S, $];
  }
  if (c && (f = !0), s.length < 3)
    return { kind: "closed", area: 0, gap: u };
  const l = s[s.length - 1][0] - s[0][0], h = s[s.length - 1][1] - s[0][1], d = r.periodU ? Math.round(l / r.periodU) : 0, m = r.periodV ? Math.round(h / r.periodV) : 0, g = i.length + (f ? 1 : 0);
  if ((d || m) && g === 1) {
    if (i.length)
      for (let p = i[0]; p < s.length; p++)
        s[p][0] -= d * r.periodU, s[p][1] -= m * r.periodV;
  } else {
    if (d && !m)
      return { kind: "wrap", along: "u", advance: Math.sign(d), across: s.reduce((p, w) => p + w[1], 0) / s.length, gap: u };
    if (m && !d)
      return { kind: "wrap", along: "v", advance: Math.sign(m), across: s.reduce((p, w) => p + w[0], 0) / s.length, gap: u };
  }
  let y = 0;
  for (let p = 0; p < s.length; p++) {
    const w = s[p], x = s[(p + 1) % s.length];
    y += w[0] * x[1] - x[0] * w[1];
  }
  return { kind: "closed", area: y / 2, gap: u };
}
function Ee(e) {
  if (!Number.isFinite(e))
    throw new Error("non-finite number in STEP output");
  if (Object.is(e, -0) || e === 0)
    return "0.";
  let t = String(e).toUpperCase();
  if (!t.includes(".")) {
    const n = t.indexOf("E");
    t = n < 0 ? t + "." : t.slice(0, n) + "." + t.slice(n);
  }
  return t;
}
const ur = (e) => `'${e.replace(/[^\x20-\x7e]/g, "_").replace(/\\/g, "\\\\").replace(/'/g, "''")}'`, hr = (e) => e ? ".T." : ".F.";
function dr(e) {
  const t = [], n = [];
  for (const r of e)
    t.length && r === t[t.length - 1] ? n[n.length - 1]++ : (t.push(r), n.push(1));
  return { values: t, mults: n };
}
function Ff(e, t) {
  const n = [];
  let r = 1;
  const o = (A) => {
    const N = r++;
    return n.push(`#${N}=${A};`), N;
  }, s = (A) => `#${A}`, i = (A) => o(`CARTESIAN_POINT('',(${A.map(Ee).join(",")}))`), a = (A) => {
    const N = ae(A);
    return o(`DIRECTION('',(${N.map(Ee).join(",")}))`);
  }, c = (A, N, k) => o(`AXIS2_PLACEMENT_3D('',${s(i(A))},${s(a(N))},${s(a(k))})`), f = o("APPLICATION_CONTEXT('core data for automotive mechanical design processes')");
  o(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${s(f)})`);
  const u = o(`PRODUCT_CONTEXT('',${s(f)},'mechanical')`), l = o(`PRODUCT('iges','iges','',(${s(u)}))`);
  o(`PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(${s(l)}))`);
  const h = o(`PRODUCT_DEFINITION_FORMATION('','',${s(l)})`), d = o(`PRODUCT_DEFINITION_CONTEXT('part definition',${s(f)},'design')`), m = o(`PRODUCT_DEFINITION('design','',${s(h)},${s(d)})`), g = o(`PRODUCT_DEFINITION_SHAPE('','',${s(m)})`), y = o("(LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.))"), p = o("(NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.))"), w = o("(NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT())"), x = o(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-7),${s(y)},'distance_accuracy_value','confusion accuracy')`), v = o(`(GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${s(x)})) GLOBAL_UNIT_ASSIGNED_CONTEXT((${s(y)},${s(p)},${s(w)})) REPRESENTATION_CONTEXT('Context #1','3D Context with UNIT and UNCERTAINTY'))`), b = c([0, 0, 0], [0, 0, 1], [1, 0, 0]), S = (A) => {
    if (A.kind === "line") {
      const B = [A.q[0] - A.p[0], A.q[1] - A.p[1], A.q[2] - A.p[2]], X = Y(B);
      return o(`LINE('',${s(i(A.p))},${s(o(`VECTOR('',${s(a(B))},${Ee(X)})`))})`);
    }
    if (A.kind === "circle")
      return o(`CIRCLE('',${s(c(A.c, A.n, A.x))},${Ee(A.r)})`);
    const N = A.poles.map((B) => s(i(B))).join(","), { values: k, mults: R } = dr(A.knots);
    return A.weights ? o(`(BOUNDED_CURVE() B_SPLINE_CURVE(${A.degree},(${N}),.UNSPECIFIED.,.F.,.F.) B_SPLINE_CURVE_WITH_KNOTS((${R.join(",")}),(${k.map(Ee).join(",")}),.UNSPECIFIED.) CURVE() GEOMETRIC_REPRESENTATION_ITEM() RATIONAL_B_SPLINE_CURVE((${A.weights.map(Ee).join(",")})) REPRESENTATION_ITEM(''))`) : o(`B_SPLINE_CURVE_WITH_KNOTS('',${A.degree},(${N}),.UNSPECIFIED.,.F.,.F.,(${R.join(",")}),(${k.map(Ee).join(",")}),.UNSPECIFIED.)`);
  }, $ = (A) => {
    switch (A.kind) {
      case "plane":
        return o(`PLANE('',${s(c(A.o, A.n, A.x))})`);
      case "cylinder":
        return o(`CYLINDRICAL_SURFACE('',${s(c(A.o, A.z, A.x))},${Ee(A.r)})`);
      case "cone":
        return o(`CONICAL_SURFACE('',${s(c(A.o, A.z, A.x))},${Ee(A.r)},${Ee(A.semiAngle)})`);
      case "sphere":
        return o(`SPHERICAL_SURFACE('',${s(c(A.o, A.z, A.x))},${Ee(A.r)})`);
      case "torus":
        return o(`TOROIDAL_SURFACE('',${s(c(A.o, A.z, A.x))},${Ee(A.major)},${Ee(A.minor)})`);
      case "revolution":
        return o(`SURFACE_OF_REVOLUTION('',${s(S(A.curve))},${s(o(`AXIS1_PLACEMENT('',${s(i(A.p))},${s(a(A.d))})`))})`);
      case "extrusion":
        return o(`SURFACE_OF_LINEAR_EXTRUSION('',${s(S(A.curve))},${s(o(`VECTOR('',${s(a(A.d))},${Ee(Y(A.d))})`))})`);
      case "nurbs": {
        const N = `(${A.poles.map((X) => `(${X.map((oe) => s(i(oe))).join(",")})`).join(",")})`, k = dr(A.knotsU), R = dr(A.knotsV), B = `(${k.mults.join(",")}),(${R.mults.join(",")}),(${k.values.map(Ee).join(",")}),(${R.values.map(Ee).join(",")})`;
        return A.weights ? o(`(BOUNDED_SURFACE() B_SPLINE_SURFACE(${A.degreeU},${A.degreeV},${N},.UNSPECIFIED.,.F.,.F.,.F.) B_SPLINE_SURFACE_WITH_KNOTS(${B},.UNSPECIFIED.) GEOMETRIC_REPRESENTATION_ITEM() RATIONAL_B_SPLINE_SURFACE((${A.weights.map((X) => `(${X.map(Ee).join(",")})`).join(",")})) REPRESENTATION_ITEM('') SURFACE())`) : o(`B_SPLINE_SURFACE_WITH_KNOTS('',${A.degreeU},${A.degreeV},${N},.UNSPECIFIED.,.F.,.F.,.F.,${B},.UNSPECIFIED.)`);
      }
    }
  }, M = /* @__PURE__ */ new Map(), T = /* @__PURE__ */ new Map(), I = (A) => {
    let N = M.get(A);
    return N === void 0 && (N = o(`VERTEX_POINT('',${s(i(e.vertices[A].point))})`), M.set(A, N)), N;
  }, _ = (A) => {
    let N = T.get(A);
    if (N === void 0) {
      const k = e.edges[A];
      N = o(`EDGE_CURVE('',${s(I(k.start))},${s(I(k.end))},${s(S(k.curve))},.T.)`), T.set(A, N);
    }
    return N;
  }, C = (A) => {
    const N = A.faces.map((k) => {
      const R = $(k.surface), B = k.bounds.map((X) => {
        const oe = X.edges.map((Me) => o(`ORIENTED_EDGE('',*,*,${s(_(Me.edge))},${hr(Me.sense)})`)), pe = o(`EDGE_LOOP('',(${oe.map(s).join(",")}))`);
        return o(`${X.outer ? "FACE_OUTER_BOUND" : "FACE_BOUND"}('',${s(pe)},${hr(X.orientation)})`);
      });
      return o(`ADVANCED_FACE('',(${B.map(s).join(",")}),${s(R)},${hr(k.sameSense)})`);
    });
    return o(`CLOSED_SHELL('',(${N.map(s).join(",")}))`);
  }, z = e.bodies.map((A) => {
    const N = C(A.shell);
    if (!A.voids.length)
      return o(`MANIFOLD_SOLID_BREP(${ur(A.name)},${s(N)})`);
    const k = A.voids.map((R) => o(`ORIENTED_CLOSED_SHELL('',*,${s(C(R))},.F.)`));
    return o(`BREP_WITH_VOIDS(${ur(A.name)},${s(N)},(${k.map(s).join(",")}))`);
  }), L = o(`ADVANCED_BREP_SHAPE_REPRESENTATION('iges',(${[b, ...z].map(s).join(",")}),${s(v)})`);
  return o(`SHAPE_DEFINITION_REPRESENTATION(${s(g)},${s(L)})`), [
    "ISO-10303-21;",
    "HEADER;",
    "FILE_DESCRIPTION(('CrispCAD IGES import'),'2;1');",
    `FILE_NAME(${ur(t)},'',(''),(''),'CrispCAD IGES reader','','');`,
    "FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));",
    "ENDSEC;",
    "DATA;",
    ...n,
    "ENDSEC;",
    "END-ISO-10303-21;",
    ""
  ].join(`
`);
}
const mr = 64, pr = 2e4, es = 1e3, zt = 25e4, gr = 16, ts = 64 * 1024 * 1024, Df = {
  0: "null entity",
  100: "circular arc",
  102: "composite curve",
  104: "conic arc",
  106: "copious data",
  108: "plane",
  110: "line",
  112: "parametric spline curve",
  114: "parametric spline surface",
  116: "point",
  118: "ruled surface",
  120: "surface of revolution",
  122: "tabulated cylinder",
  123: "direction",
  124: "transformation matrix",
  125: "flash",
  126: "rational B-spline curve",
  128: "rational B-spline surface",
  130: "offset curve",
  132: "connect point",
  134: "node",
  136: "finite element",
  138: "nodal displacement and rotation",
  140: "offset surface",
  141: "boundary",
  142: "curve on a parametric surface",
  143: "bounded surface",
  144: "trimmed surface",
  146: "nodal results",
  148: "element results",
  150: "block",
  152: "right angular wedge",
  154: "right circular cylinder",
  156: "right circular cone frustum",
  158: "sphere",
  160: "torus",
  162: "solid of revolution",
  164: "solid of linear extrusion",
  168: "ellipsoid",
  180: "boolean tree",
  182: "selected component",
  184: "solid assembly",
  186: "manifold solid B-rep object",
  190: "plane surface",
  192: "right circular cylindrical surface",
  194: "right circular conical surface",
  196: "spherical surface",
  198: "toroidal surface",
  202: "angular dimension",
  204: "curve dimension",
  206: "diameter dimension",
  208: "flag note",
  210: "general label",
  212: "general note",
  213: "new general note",
  214: "leader (arrow)",
  216: "linear dimension",
  218: "ordinate dimension",
  220: "point dimension",
  222: "radius dimension",
  228: "general symbol",
  230: "sectioned area",
  302: "associativity definition",
  304: "line font definition",
  306: "macro definition",
  308: "subfigure definition",
  310: "text font definition",
  312: "text display template",
  314: "color definition",
  316: "units data",
  320: "network subfigure definition",
  322: "attribute table definition",
  402: "associativity instance",
  404: "drawing",
  406: "property",
  408: "singular subfigure instance",
  410: "view",
  412: "rectangular array subfigure instance",
  414: "circular array subfigure instance",
  416: "external reference",
  418: "nodal load/constraint",
  420: "network subfigure instance",
  422: "attribute table instance",
  430: "solid instance",
  502: "vertex list",
  504: "edge list",
  508: "loop",
  510: "face",
  514: "shell"
}, kf = {
  0: "Null-Entität",
  100: "Kreisbogen",
  102: "zusammengesetzte Kurve",
  104: "Kegelschnittbogen",
  106: "Copious Data",
  108: "Ebene",
  110: "Linie",
  112: "parametrische Spline-Kurve",
  114: "parametrische Spline-Fläche",
  116: "Punkt",
  118: "Regelfläche",
  120: "Rotationsfläche",
  122: "tabellierter Zylinder",
  123: "Richtung",
  124: "Transformationsmatrix",
  125: "Flash",
  126: "rationale B-Spline-Kurve",
  128: "rationale B-Spline-Fläche",
  130: "Offsetkurve",
  132: "Verbindungspunkt",
  134: "Knoten",
  136: "finites Element",
  138: "Knotenverschiebung und -drehung",
  140: "Offsetfläche",
  141: "Rand",
  142: "Kurve auf einer parametrischen Fläche",
  143: "begrenzte Fläche",
  144: "getrimmte Fläche",
  146: "Knotenergebnisse",
  148: "Elementergebnisse",
  150: "Quader",
  152: "rechtwinkliger Keil",
  154: "gerader Kreiszylinder",
  156: "gerader Kreiskegelstumpf",
  158: "Kugel",
  160: "Torus",
  162: "Rotationskörper",
  164: "Extrusionskörper",
  168: "Ellipsoid",
  180: "boolescher Baum",
  182: "ausgewählte Komponente",
  184: "Körperbaugruppe",
  186: "B-Rep-Volumenkörper (Manifold Solid)",
  190: "ebene Fläche",
  192: "gerade Kreiszylinderfläche",
  194: "gerade Kreiskegelfläche",
  196: "Kugelfläche",
  198: "Torusfläche",
  202: "Winkelmaß",
  204: "Kurvenmaß",
  206: "Durchmessermaß",
  208: "Fahnennotiz",
  210: "allgemeine Beschriftung",
  212: "allgemeine Notiz",
  213: "neue allgemeine Notiz",
  214: "Hinweislinie (Pfeil)",
  216: "Längenmaß",
  218: "Ordinatenmaß",
  220: "Punktmaß",
  222: "Radiusmaß",
  228: "allgemeines Symbol",
  230: "Schnittfläche",
  302: "Assoziativitätsdefinition",
  304: "Linienartdefinition",
  306: "Makrodefinition",
  308: "Unterfigur-Definition",
  310: "Schriftdefinition",
  312: "Textanzeigevorlage",
  314: "Farbdefinition",
  316: "Einheitendaten",
  320: "Netzwerk-Unterfigur-Definition",
  322: "Attributtabellendefinition",
  402: "Assoziativitätsinstanz",
  404: "Zeichnung",
  406: "Eigenschaft",
  408: "einzelne Unterfigur-Instanz",
  410: "Ansicht",
  412: "rechteckige Unterfigur-Anordnung",
  414: "kreisförmige Unterfigur-Anordnung",
  416: "externer Verweis",
  418: "Knotenlast/-randbedingung",
  420: "Netzwerk-Unterfigur-Instanz",
  422: "Attributtabelleninstanz",
  430: "Körperinstanz",
  502: "Eckpunktliste",
  504: "Kantenliste",
  508: "Schleife",
  510: "Fläche",
  514: "Schale"
}, di = (e) => (Li() === "de" ? kf[e] : Df[e]) ?? E("unknown entity"), V = (e) => E`entity ${e.type} (${di(e.type)}) at directory entry ${e.de}`, zf = /* @__PURE__ */ new Set([100, 102, 104, 106, 110, 112, 116, 123, 126, 130, 142]), Uf = /* @__PURE__ */ new Set([108, 118, 120, 122, 128, 143, 144, 190, 192, 194, 196, 198]), Lf = { 1: "#000000", 2: "#ff0000", 3: "#00ff00", 4: "#0000ff", 5: "#ffff00", 6: "#ff00ff", 7: "#00ffff", 8: "#ffffff" }, Pe = (e, t) => {
  const [n, r] = Oe(e.curve);
  return ie(e.curve, e.reversed ? r + (n - r) * t : n + (r - n) * t);
}, Dr = (e) => ({ curve: e.curve, reversed: !e.reversed });
function Bf(e, t) {
  const n = $f(e);
  return new Gf(n, t).run();
}
class Gf {
  constructor(t, n) {
    le(this, "file");
    le(this, "fileName");
    le(this, "unit");
    le(this, "used", /* @__PURE__ */ new Set());
    le(this, "matrices", /* @__PURE__ */ new Map());
    le(this, "instances", 0);
    le(this, "notes", []);
    this.file = t, this.fileName = n, this.unit = If(t.global.unitMm / t.global.modelScale);
  }
  // ------------------------------------------------------------ parameters
  params(t) {
    return this.file.parameters(t);
  }
  num(t, n, r, o) {
    const s = n[r];
    if (!s || s.text === "") {
      if (o !== void 0)
        return o;
      throw new U(E`The IGES file is malformed: ${V(t)} is missing parameter ${r + 1}.`);
    }
    const i = hn(s.text);
    if (!Number.isFinite(i) || s.string)
      throw new U(E`The IGES file is malformed: parameter ${r + 1} of ${V(t)} is not a number.`);
    return i;
  }
  int(t, n, r, o) {
    const s = this.num(t, n, r, o);
    if (!Number.isInteger(s))
      throw new U(E`The IGES file is malformed: parameter ${r + 1} of ${V(t)} is not an integer.`);
    return s;
  }
  count(t, n, r, o) {
    const s = this.int(t, n, r);
    if (s < 0 || s > o)
      throw new U(E`The IGES file is malformed: parameter ${r + 1} of ${V(t)} is out of range.`);
    return s;
  }
  ref(t, n, r) {
    const o = Math.abs(this.int(t, n, r)), s = this.file.entity(o);
    if (!s)
      throw new U(E`The IGES file is malformed: ${V(t)} points to directory entry ${o}, which does not exist.`);
    return s;
  }
  point(t, n, r) {
    return [this.num(t, n, r), this.num(t, n, r + 1), this.num(t, n, r + 2)];
  }
  unsupported(t, n) {
    throw new U(E`${V(t)}: ${n}`, "unsupported");
  }
  // ------------------------------------------------------------ placement
  /** The entity's own transformation (its 124 chain), definition space → parent space. */
  matrix(t, n = 0) {
    if (!t.transform)
      return cr;
    const r = this.matrices.get(t.de);
    if (r)
      return r;
    if (n > gr)
      throw new U(E`The IGES file is malformed: the transformation matrices of ${V(t)} are nested too deep or form a cycle.`);
    const o = this.file.entity(t.transform);
    if (!o || o.type !== 124)
      throw new U(E`The IGES file is malformed: ${V(t)} names directory entry ${t.transform} as its transformation, which is not a transformation matrix (124).`);
    this.used.add(o.de);
    const s = this.params(o), i = Array.from({ length: 12 }, (f, u) => this.num(o, s, u)), a = { m: [i[0], i[1], i[2], i[4], i[5], i[6], i[8], i[9], i[10]], t: [i[3], i[7], i[11]] };
    if (!a.m.every(Number.isFinite) || Math.abs(a.m[0] * (a.m[4] * a.m[8] - a.m[5] * a.m[7]) - a.m[1] * (a.m[3] * a.m[8] - a.m[5] * a.m[6]) + a.m[2] * (a.m[3] * a.m[7] - a.m[4] * a.m[6])) < 1e-12)
      throw new U(E`${V(o)} is singular, so the geometry it places cannot be read.`, "unsupported");
    const c = lr(this.matrix(o, n + 1), a);
    return this.matrices.set(t.de, c), c;
  }
  place(t, n) {
    return this.used.add(n.de), lr(t, this.matrix(n));
  }
  // ------------------------------------------------------------ curves
  /** The curve entity as segments in parent space, in the order and direction it runs. */
  curve(t, n, r = 0) {
    if (r > gr)
      throw new U(E`The IGES file is malformed: composite curves are nested too deep or form a cycle at ${V(t)}.`);
    const o = this.place(n, t), s = this.params(t);
    switch (t.type) {
      case 110:
        return t.form !== 0 && this.unsupported(t, E("an unbounded line cannot bound a face.")), [{ curve: { kind: "line", p: ke(o, this.point(t, s, 0)), q: ke(o, this.point(t, s, 3)) }, reversed: !1 }];
      case 100: {
        const i = this.num(t, s, 0), a = [this.num(t, s, 1), this.num(t, s, 2), i], c = [this.num(t, s, 3), this.num(t, s, 4), i], f = [this.num(t, s, 5), this.num(t, s, 6), i], u = se(a, c);
        if (!(u > 0))
          throw new U(E`The IGES file is malformed: ${V(t)} has zero radius.`);
        const l = ae(Q(c, a)), h = ue([0, 0, 1], l), d = Q(f, a);
        let m = Math.atan2(ee(d, h), ee(d, l));
        return m <= 1e-12 && (m += 2 * Math.PI), [{ curve: on({ kind: "circle", c: a, n: [0, 0, 1], x: l, r: u, a0: 0, a1: m }, o), reversed: !1 }];
      }
      case 126:
        return [{ curve: on(this.bsplineCurve(t, s), o), reversed: !1 }];
      case 102: {
        const i = this.count(t, s, 0, 1e5), a = [];
        for (let c = 0; c < i; c++)
          a.push(...this.curve(this.ref(t, s, 1 + c), o, r + 1));
        return a;
      }
      case 106: {
        const i = this.int(t, s, 0), a = this.count(t, s, 1, 1e6);
        [11, 12, 13, 63].includes(t.form) || this.unsupported(t, E("copious data that is a set of points, not a polyline, cannot bound a face."));
        const c = [];
        if (i === 1) {
          const u = this.num(t, s, 2);
          for (let l = 0; l < a; l++)
            c.push([this.num(t, s, 3 + 2 * l), this.num(t, s, 4 + 2 * l), u]);
        } else if (i === 2)
          for (let u = 0; u < a; u++)
            c.push(this.point(t, s, 2 + 3 * u));
        else if (i === 3)
          for (let u = 0; u < a; u++)
            c.push(this.point(t, s, 2 + 6 * u));
        else
          throw new U(E`The IGES file is malformed: ${V(t)} has an unknown interpretation flag.`);
        t.form === 63 && c.length > 1 && se(c[0], c[c.length - 1]) > 0 && c.push(c[0]);
        const f = [];
        for (let u = 0; u + 1 < c.length; u++)
          se(c[u], c[u + 1]) > 0 && f.push({ curve: { kind: "line", p: ke(o, c[u]), q: ke(o, c[u + 1]) }, reversed: !1 });
        return f;
      }
      case 142:
        return this.int(t, s, 3, 0) || this.unsupported(t, E("the curve on a surface has no model-space curve.")), this.curve(this.ref(t, s, 3), o, r + 1);
      default:
        return this.unsupported(t, E("this curve type is not supported."));
    }
  }
  bsplineCurve(t, n) {
    const r = this.int(t, n, 0), o = this.int(t, n, 1);
    if (r < 1 || o < 1 || o > 25 || r + 1 > zt || o > r)
      throw new U(r + 1 > zt ? E`${V(t)} has more than ${zt} control points.` : E`The IGES file is malformed: ${V(t)} has an invalid degree or control point count.`, r + 1 > zt ? "unsupported" : "invalid-input");
    const s = this.int(t, n, 4, 0) === 1;
    let i = 6;
    const a = [];
    for (let d = 0; d < r + o + 2; d++)
      a.push(this.num(t, n, i++));
    const c = [];
    for (let d = 0; d <= r; d++)
      c.push(this.num(t, n, i++));
    const f = [];
    for (let d = 0; d <= r; d++)
      f.push(this.point(t, n, i)), i += 3;
    const u = this.num(t, n, i), l = this.num(t, n, i + 1);
    if (this.checkKnots(t, a), c.some((d) => !(d > 0)))
      throw new U(E`The IGES file is malformed: ${V(t)} has a weight that is not positive.`);
    if (!(l > u) || u < a[o] - 1e-9 * Math.abs(a[o] || 1) || l > a[r + 1] + 1e-9 * Math.abs(a[r + 1] || 1))
      throw new U(E`The IGES file is malformed: ${V(t)} has a parameter range outside its knots.`);
    const h = !s && c.some((d) => Math.abs(d - c[0]) > 1e-12 * c[0]);
    return { kind: "nurbs", degree: o, knots: a, poles: f, weights: h ? c : null, t0: Math.max(u, a[o]), t1: Math.min(l, a[r + 1]) };
  }
  checkKnots(t, n) {
    for (let r = 1; r < n.length; r++)
      if (!(n[r] >= n[r - 1]))
        throw new U(E`The IGES file is malformed: the knots of ${V(t)} decrease.`);
  }
  /** The one curve a surface is built from; `refusal` says which one is composite. */
  single(t, n, r) {
    n.length !== 1 && this.unsupported(t, r);
    const o = n[0];
    return o.reversed ? kr(o.curve) : o.curve;
  }
  // ------------------------------------------------------------ surfaces
  /** The surface entity in parent space, and its natural boundary (when it has one). */
  surface(t, n) {
    const r = this.place(n, t), o = this.params(t);
    switch (t.type) {
      case 128: {
        const s = this.int(t, o, 0), i = this.int(t, o, 1), a = this.int(t, o, 2), c = this.int(t, o, 3);
        if (s < 1 || i < 1 || a < 1 || c < 1 || a > 25 || c > 25 || a > s || c > i)
          throw new U(E`The IGES file is malformed: ${V(t)} has an invalid degree or control point count.`);
        if ((s + 1) * (i + 1) > zt)
          throw new U(E`${V(t)} has more than ${zt} control points.`, "unsupported");
        const f = this.int(t, o, 6, 0) === 1;
        let u = 9;
        const l = [], h = [];
        for (let T = 0; T < s + a + 2; T++)
          l.push(this.num(t, o, u++));
        for (let T = 0; T < i + c + 2; T++)
          h.push(this.num(t, o, u++));
        this.checkKnots(t, l), this.checkKnots(t, h);
        const d = Array.from({ length: s + 1 }, () => []), m = Array.from({ length: s + 1 }, () => []);
        for (let T = 0; T <= i; T++)
          for (let I = 0; I <= s; I++)
            d[I][T] = this.num(t, o, u++);
        for (let T = 0; T <= i; T++)
          for (let I = 0; I <= s; I++)
            m[I][T] = ke(r, this.point(t, o, u)), u += 3;
        if (d.flat().some((T) => !(T > 0)))
          throw new U(E`The IGES file is malformed: ${V(t)} has a weight that is not positive.`);
        const g = this.num(t, o, u, l[a]), y = this.num(t, o, u + 1, l[s + 1]), p = this.num(t, o, u + 2, h[c]), w = this.num(t, o, u + 3, h[i + 1]), x = !f && d.flat().some((T) => Math.abs(T - d[0][0]) > 1e-12 * d[0][0]), v = { kind: "nurbs", degreeU: a, degreeV: c, knotsU: l, knotsV: h, poles: m, weights: x ? d : null }, b = Math.max(g, l[a]), S = Math.min(y, l[s + 1]), $ = Math.max(p, h[c]), M = Math.min(w, h[i + 1]);
        if (!(S > b && M > $))
          throw new U(E`The IGES file is malformed: ${V(t)} has an empty parameter range.`);
        return { surface: v, boundary: () => {
          const T = (I, _, C, z) => ({ curve: { kind: "nurbs", ...fr(v, I, _), t0: Math.min(C, z), t1: Math.max(C, z) }, reversed: C > z });
          return [T("v", $, b, S), T("u", S, $, M), T("v", M, S, b), T("u", b, M, $)];
        } };
      }
      case 108: {
        const s = [this.num(t, o, 0), this.num(t, o, 1), this.num(t, o, 2)], i = this.num(t, o, 3), a = Y(s);
        if (!(a > 0))
          throw new U(E`The IGES file is malformed: ${V(t)} has no normal.`);
        const c = ae(s), f = q(c, i / a), u = dn(c), l = ue(c, u), h = mi(ke(r, f), pt(r, u), pt(r, l)), d = t.form === 1 ? () => (this.int(t, o, 4, 0) || this.unsupported(t, E("the bounded plane has no boundary curve.")), this.curve(this.ref(t, o, 4), r)) : null;
        return { surface: h, boundary: d };
      }
      case 190:
      case 192:
      case 194:
      case 196:
      case 198:
        return { surface: this.analytic(t, o, r), boundary: null };
      case 118:
        return this.ruled(t, o, r);
      case 120:
        return this.revolution(t, o, r);
      case 122: {
        const s = this.single(t, this.curve(this.ref(t, o, 0), r), E("its directrix is a composite curve; only a single line, arc or B-spline curve is supported there.")), [i] = Oe(s), a = ie(s, i), c = ke(r, this.point(t, o, 1)), f = Q(c, a);
        if (!(Y(f) > 0))
          throw new U(E`The IGES file is malformed: ${V(t)} has a zero-length generatrix.`);
        return { surface: qf(s, f), boundary: () => {
          const u = on(s, { m: cr.m, t: f }), [l, h] = Oe(s), d = ie(s, l), m = ie(s, h);
          return [{ curve: s, reversed: !1 }, { curve: { kind: "line", p: m, q: te(m, f) }, reversed: !1 }, { curve: u, reversed: !0 }, { curve: { kind: "line", p: d, q: te(d, f) }, reversed: !0 }];
        } };
      }
      default:
        return this.unsupported(t, E("this surface type is not supported."));
    }
  }
  /** 190–198: the analytic surfaces a B-rep face may lie on (unbounded). */
  analytic(t, n, r) {
    const o = (c) => {
      const f = this.ref(t, n, c);
      if (f.type !== 116)
        throw new U(E`The IGES file is malformed: ${V(t)} needs a point (116) as parameter ${c + 1}.`);
      return ke(this.place(r, f), this.point(f, this.params(f), 0));
    }, s = (c) => {
      const f = this.ref(t, n, c);
      if (f.type !== 123)
        throw new U(E`The IGES file is malformed: ${V(t)} needs a direction (123) as parameter ${c + 1}.`);
      const u = ae(pt(this.place(r, f), this.point(f, this.params(f), 0)));
      if (!(Y(u) > 0))
        throw new U(E`The IGES file is malformed: ${V(t)} has a zero direction.`);
      return u;
    }, i = (c, f) => {
      if (!(t.form === 1 && this.int(t, n, f, 0) !== 0))
        return dn(c);
      const l = s(f);
      return ae(Q(l, q(c, ee(l, c))));
    }, a = Kf(r);
    switch (t.type) {
      case 190: {
        const c = o(0), f = s(1), u = i(f, 2);
        return { kind: "plane", o: c, n: f, x: u };
      }
      case 192: {
        const c = o(0), f = s(1), u = this.num(t, n, 2) * a;
        return { kind: "cylinder", o: c, z: f, x: i(f, 3), r: u };
      }
      case 194: {
        const c = o(0), f = s(1), u = this.num(t, n, 2) * a, l = this.num(t, n, 3) * Math.PI / 180;
        if (!(l > 0 && l < Math.PI / 2))
          throw new U(E`The IGES file is malformed: ${V(t)} has a semi-angle outside 0°–90°.`);
        return { kind: "cone", o: c, z: f, x: i(f, 4), r: u, semiAngle: l };
      }
      case 196: {
        const c = o(0), f = this.num(t, n, 1) * a, u = t.form === 1 ? s(2) : ae(pt(r, [0, 0, 1]));
        return { kind: "sphere", o: c, z: u, x: t.form === 1 ? i(u, 3) : dn(u), r: f };
      }
      default: {
        const c = o(0), f = s(1), u = this.num(t, n, 2) * a, l = this.num(t, n, 3) * a;
        return { kind: "torus", o: c, z: f, x: i(f, 4), major: u, minor: l };
      }
    }
  }
  ruled(t, n, r) {
    let o = this.single(t, this.curve(this.ref(t, n, 0), r), E("its first curve is a composite curve; only a single line, arc or B-spline curve is supported there.")), s = this.single(t, this.curve(this.ref(t, n, 1), r), E("its second curve is a composite curve; only a single line, arc or B-spline curve is supported there."));
    this.int(t, n, 2, 0) === 1 && (s = kr(s));
    const i = this.int(t, n, 3, 0);
    let a, c;
    if (o.kind === "line" && s.kind === "line")
      a = Jo(o), c = Jo(s);
    else if (o.kind === "circle" && s.kind === "circle" && Math.abs(o.a1 - o.a0 - (s.a1 - s.a0)) < 1e-9)
      a = qn(o), c = qn(s);
    else if (o.kind === "nurbs" && s.kind === "nurbs")
      a = os(o), c = os(s), (a.degree !== c.degree || a.knots.length !== c.knots.length || a.knots.some((l, h) => Math.abs(l - c.knots[h]) > 1e-9)) && this.unsupported(t, E("its two B-spline curves have different degrees or knots; only compatible curves can be ruled exactly.")), i !== 1 && this.notes.push(E`${V(t)}: ruled by equal parameter (the file asks for equal arc length).`);
    else
      return this.unsupported(t, E("it rules curves of different kinds (or arcs of different sweep); only two lines, two arcs of equal sweep or two compatible B-spline curves can be ruled exactly."));
    const f = a.weights || c.weights ? a.poles.map((l, h) => [a.weights?.[h] ?? 1, c.weights?.[h] ?? 1]) : null;
    return { surface: { kind: "nurbs", degreeU: a.degree, degreeV: 1, knotsU: [...a.knots], knotsV: [0, 0, 1, 1], poles: a.poles.map((l, h) => [l, c.poles[h]]), weights: f }, boundary: () => {
      const [, l] = Oe(o), [h] = Oe(o), [d, m] = Oe(s), g = [{ curve: o, reversed: !1 }], y = { curve: { kind: "line", p: ie(o, l), q: ie(s, m) }, reversed: !1 }, p = { curve: { kind: "line", p: ie(o, h), q: ie(s, d) }, reversed: !0 };
      return g.push(y, { curve: s, reversed: !0 }, p), g;
    } };
  }
  revolution(t, n, r) {
    const o = this.ref(t, n, 0);
    if (o.type !== 110)
      throw new U(E`The IGES file is malformed: the axis of ${V(t)} is not a line (110).`);
    const s = this.single(t, this.curve(o, r), E("its axis is a composite curve; only a single line is supported there."));
    if (s.kind !== "line")
      throw new U(E`The IGES file is malformed: the axis of ${V(t)} is not a line (110).`);
    const i = this.single(t, this.curve(this.ref(t, n, 1), r), E("its generatrix is a composite curve; only a single line, arc or B-spline curve is supported there.")), a = this.num(t, n, 2, 0), c = this.num(t, n, 3, 2 * Math.PI);
    if (!(c > a) || c - a > 2 * Math.PI + 1e-9)
      throw new U(E`The IGES file is malformed: ${V(t)} has invalid start and end angles.`);
    const f = s.p, u = ae(Q(s.q, s.p));
    if (!(Y(Q(s.q, s.p)) > 0))
      throw new U(E`The IGES file is malformed: the axis of ${V(t)} has zero length.`);
    return { surface: Wf(f, u, i), boundary: () => {
      const [h, d] = Oe(i), m = ie(i, h), g = ie(i, d), y = (b) => on(i, Hf(f, u, b)), p = (b) => {
        const S = te(f, q(u, ee(Q(b, f), u))), $ = se(b, S);
        if ($ <= 1e-9 * Math.max(1, Y(b)))
          return null;
        const M = ae(Q(b, S));
        return { kind: "circle", c: S, n: u, x: M, r: $, a0: a, a1: c };
      }, w = [], x = p(m), v = p(g);
      return x && w.push({ curve: x, reversed: !1 }), w.push({ curve: y(c), reversed: !1 }), v && w.push({ curve: v, reversed: !0 }), w.push({ curve: y(a), reversed: !0 }), w;
    } };
  }
  // ------------------------------------------------------------ faces
  /** A trimmed (144), bounded (143) or untrimmed surface as one face. */
  face(t, n) {
    const r = this.place(n, t), o = this.params(t);
    if (t.type === 144) {
      const a = this.ref(t, o, 0), { surface: c, boundary: f } = this.surface(a, r), u = this.int(t, o, 1, 0), l = this.count(t, o, 2, 1e5), h = [];
      u === 0 ? (f || this.unsupported(t, E("its surface is unbounded and the trimmed surface gives no outer boundary.")), h.push({ segs: f(), outer: !0 })) : h.push({ segs: this.boundaryCurve(this.ref(t, o, 3), r, c), outer: !0 });
      for (let d = 0; d < l; d++)
        h.push({ segs: this.boundaryCurve(this.ref(t, o, 4 + d), r, c), outer: !1 });
      return { surface: c, loops: h, source: t, color: t.color };
    }
    if (t.type === 143) {
      const a = this.ref(t, o, 1), { surface: c } = this.surface(a, r), f = this.count(t, o, 2, 1e5), u = [];
      for (let l = 0; l < f; l++) {
        const h = this.ref(t, o, 3 + l);
        if (h.type !== 141)
          throw new U(E`The IGES file is malformed: ${V(t)} names a boundary that is not a boundary entity (141).`);
        const d = this.place(r, h), m = this.params(h), g = this.count(h, m, 3, 1e5), y = [];
        let p = 4;
        for (let w = 0; w < g; w++) {
          const x = this.ref(h, m, p), v = this.int(h, m, p + 1, 1), b = this.count(h, m, p + 2, 1e3), S = this.curve(x, d);
          y.push(...v === 2 ? S.reverse().map(Dr) : S);
          for (let $ = 0; $ < b; $++)
            this.used.add(Math.abs(this.int(h, m, p + 3 + $)));
          p += 3 + b;
        }
        u.push({ segs: y, outer: l === 0 });
      }
      return u.length || this.unsupported(t, E("the bounded surface has no boundary.")), { surface: c, loops: u, source: t, color: t.color };
    }
    const { surface: s, boundary: i } = this.surface(t, n);
    return i || this.unsupported(t, E("an unbounded surface cannot be a face on its own.")), { surface: s, loops: [{ segs: i(), outer: !0 }], source: t, color: t.color };
  }
  /** A 142 curve on a surface (or a plain curve) bounding a trimmed surface. */
  boundaryCurve(t, n, r) {
    if (t.type !== 142)
      return this.curve(t, n);
    const o = this.place(n, t), s = this.params(t);
    return this.int(t, s, 3, 0) ? this.curve(this.ref(t, s, 3), o) : ((!this.int(t, s, 2, 0) || r.kind !== "nurbs") && this.unsupported(t, E("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only.")), this.curve(this.ref(t, s, 2), cr).map((f) => {
      const [u, l] = Oe(f.curve), h = Pe(f, 0), d = Pe(f, 1);
      (f.curve.kind !== "line" && !(f.curve.kind === "nurbs" && f.curve.degree === 1 && f.curve.poles.length === 2) || u === l) && this.unsupported(t, E("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only."));
      const m = 1e-9 * Math.max(1, Math.abs(h[0]) + Math.abs(h[1]));
      let g;
      return Math.abs(h[0] - d[0]) <= m ? (g = { kind: "nurbs", ...fr(r, "u", h[0]), t0: Math.min(h[1], d[1]), t1: Math.max(h[1], d[1]) }, { curve: g, reversed: h[1] > d[1] }) : Math.abs(h[1] - d[1]) <= m ? (g = { kind: "nurbs", ...fr(r, "v", h[1]), t0: Math.min(h[0], d[0]), t1: Math.max(h[0], d[0]) }, { curve: g, reversed: h[0] > d[0] }) : this.unsupported(t, E("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only."));
    }));
  }
  /** The faces of a shell (514), with the file's orientation flags. */
  shellFaces(t, n, r) {
    if (t.type !== 514)
      throw new U(E`The IGES file is malformed: ${V(t)} is not a shell (514).`);
    const o = this.place(n, t), s = this.params(t), i = this.count(t, s, 0, pr), a = [];
    for (let c = 0; c < i; c++) {
      const f = this.ref(t, s, 1 + 2 * c), u = this.int(t, s, 2 + 2 * c, 1) !== 0;
      if (f.type !== 510)
        throw new U(E`The IGES file is malformed: ${V(t)} names a face that is not a face (510).`);
      a.push(this.brepFace(f, o, u === r));
    }
    return a;
  }
  brepFace(t, n, r) {
    const o = this.place(n, t), s = this.params(t), i = this.ref(t, s, 0), { surface: a } = this.surface(i, o), c = this.count(t, s, 1, 1e5), f = this.int(t, s, 2, 1) !== 0, u = [];
    for (let l = 0; l < c; l++) {
      const h = this.ref(t, s, 3 + l);
      if (h.type !== 508)
        throw new U(E`The IGES file is malformed: ${V(t)} names a loop that is not a loop (508).`);
      u.push({ segs: this.brepLoop(h, o), outer: f && l === 0 });
    }
    return { surface: a, loops: u, source: t, color: t.color, ...[128, 108, 190].includes(i.type) ? { outward: r } : {} };
  }
  brepLoop(t, n) {
    const r = this.place(n, t), o = this.params(t), s = this.count(t, o, 0, 1e5), i = [];
    let a = 1;
    for (let c = 0; c < s; c++) {
      const f = this.int(t, o, a), u = this.ref(t, o, a + 1), l = this.int(t, o, a + 2), h = this.int(t, o, a + 3, 1) !== 0, d = this.count(t, o, a + 4, 1e3);
      for (let x = 0; x < d; x++)
        this.used.add(Math.abs(this.int(t, o, a + 6 + 2 * x, 0)));
      if (a += 5 + 2 * d, f === 1) {
        this.used.add(u.de);
        continue;
      }
      if (u.type !== 504)
        throw new U(E`The IGES file is malformed: ${V(t)} names an edge list that is not an edge list (504).`);
      const m = this.place(r, u), g = this.params(u), y = this.count(u, g, 0, 1e6);
      if (l < 1 || l > y)
        throw new U(E`The IGES file is malformed: ${V(t)} names edge ${l} of a list of ${y}.`);
      const p = 1 + 5 * (l - 1), w = this.curve(this.ref(u, g, p), m);
      for (const x of [p + 1, p + 3])
        this.used.add(Math.abs(this.int(u, g, x, 0)));
      i.push(...h ? w : w.reverse().map(Dr));
    }
    return i;
  }
  // ------------------------------------------------------------ the file
  run() {
    const t = this.file, n = t.global, r = this.roots(), o = [], s = [], i = /* @__PURE__ */ new Map(), a = (b, S) => {
      const $ = `${b.type}|${S}`, M = i.get($) ?? { type: b.type, reason: S, des: [] };
      M.des.push(b.de), i.set($, M);
    }, c = (b, S, $) => {
      if (b.type === 186) {
        const M = this.place(S, b), T = this.params(b), I = this.int(b, T, 1, 1) !== 0, _ = this.count(b, T, 2, 1e3), C = this.shellFaces(this.ref(b, T, 0), M, I), z = [];
        for (let L = 0; L < _; L++)
          z.push(this.shellFaces(this.ref(b, T, 3 + 2 * L), M, this.int(b, T, 4 + 2 * L, 1) !== 0 === I));
        o.push({ faces: C, voids: z, source: b, name: ss(b), color: b.color });
      } else if (b.type === 514) {
        if (b.form !== 1) {
          a(b, E("an open shell, not a solid"));
          return;
        }
        o.push({ faces: this.shellFaces(b, S, !0), voids: [], source: b, name: ss(b), color: b.color });
      } else if (b.type === 408) {
        if (++this.instances > es)
          throw new U(E`The IGES file places more than ${es} subfigure instances.`, "unsupported");
        if ($ > gr)
          throw new U(E`The IGES file is malformed: subfigures are nested too deep or form a cycle at ${V(b)}.`);
        const M = this.params(b), T = this.ref(b, M, 0);
        if (T.type !== 308)
          throw new U(E`The IGES file is malformed: ${V(b)} does not name a subfigure definition (308).`);
        const I = [this.num(b, M, 1, 0), this.num(b, M, 2, 0), this.num(b, M, 3, 0)], _ = this.num(b, M, 4, 1);
        if (!(_ > 0))
          throw new U(E`The IGES file is malformed: ${V(b)} has a scale that is not positive.`);
        const C = lr(this.place(S, b), { m: [_, 0, 0, 0, _, 0, 0, 0, _], t: I }), z = this.place(C, T), L = this.params(T), A = this.count(T, L, 2, 1e6);
        for (let N = 0; N < A; N++)
          c(this.ref(T, L, 3 + N), z, $ + 1);
      } else if (b.type === 308)
        a(b, E("a subfigure definition without an instance"));
      else if (Uf.has(b.type)) {
        if (b.type === 108 && b.form !== 1 || b.type >= 190) {
          a(b, E("an unbounded surface"));
          return;
        }
        s.push(this.face(b, S));
      } else zf.has(b.type) ? a(b, E("wireframe geometry (curves and points are not imported)")) : b.type === 124 || b.type === 314 || b.type === 406 || b.type === 402 || b.type === 0 ? a(b, E("not geometry")) : b.type >= 200 ? a(b, E("annotation or structure, not geometry")) : a(b, E("not supported by this reader"));
    };
    for (const b of r) {
      if (b.blank === 1 && b.type !== 408) {
        a(b, E("hidden (blanked)"));
        continue;
      }
      if (b.use === 6 || b.use === 5) {
        a(b, E("construction or parameter-space geometry"));
        continue;
      }
      c(b, this.unit, 0);
    }
    const f = [], u = n.unitsFlag === 3 ? n.unitsName : { 1: "inch", 2: "mm", 4: "foot", 5: "mile", 6: "metre", 7: "km", 8: "mil", 9: "micron", 10: "cm", 11: "microinch" }[n.unitsFlag], l = n.unitMm / n.modelScale;
    f.push(E`IGES file from ${(n.system || n.preprocessor || "an unnamed system").trim()}: ${t.entities.length} entities, units ${u}${l !== 1 ? E` (× ${mn(l)} to millimetres${n.modelScale !== 1 ? E`, model scale ${mn(n.modelScale)}` : ""})` : ""}.`);
    const h = this.tolerance([...o.flatMap((b) => [...b.faces, ...b.voids.flat()]), ...s]), d = { vertices: [], edges: [], bodies: [] }, m = [], g = this.fileName.replace(/\.(igs|iges)$/i, "") || "IGES body";
    let y = 0;
    const p = (b, S, $, M) => {
      if (y += S.faces.length + $.reduce((T, I) => T + I.faces.length, 0), y > pr)
        throw new U(E`The IGES file's solids have more than ${pr} faces.`, "unsupported");
      if (d.bodies.length >= mr)
        throw new U(E`The IGES file holds more than ${mr} solids; at most ${mr} can be imported at once.`, "unsupported");
      d.bodies.push({ name: b, shell: S, voids: $ }), m.push({ name: b, color: M, faces: S.faces.length });
    }, w = [];
    for (const b of o) {
      const S = new ns(h, d), $ = S.shell(b.faces, "solid", V(b.source)), M = b.voids.map((T) => S.shell(T, "solid", V(b.source)));
      p(b.name, $, M, this.color(b.color)), w.push(E`${b.faces.length} faces from ${V(b.source)}`);
    }
    if (s.length) {
      const b = new ns(h, d), S = b.groups(s), $ = S.filter((M) => !M.closed);
      if ($.length) {
        const M = $.flatMap((I) => I.faces), T = M.slice(0, 6).map((I) => V(I.source)).join("; ");
        throw new U(E`${M.length} of the file's ${s.length} surfaces do not close into a solid (${$.reduce((I, _) => I + _.openEdges, 0)} open edges; ${T}${M.length > 6 ? " …" : ""}). The exact kernel imports closed solids only, so nothing was imported.`, "unsupported");
      }
      for (const M of S) {
        const T = b.shell(M.faces, "pool", V(M.faces[0].source)), I = new Set(M.faces.map((_) => _.color));
        p("", T, [], I.size === 1 ? this.color(M.faces[0].color) : null), w.push(E`${M.faces.length} surfaces stitched into a closed shell (${[...new Set(M.faces.map((_) => _.source.type))].sort().map((_) => `${_}`).join(", ")})`);
      }
    }
    if (!d.bodies.length) {
      const b = [...i.values()].map((S) => `${S.des.length} × ${S.type}`).join(", ");
      throw new U(E`The IGES file holds no solid and no surfaces that close into one${b ? E` (it holds ${b})` : ""}, so nothing was imported.`, "unsupported");
    }
    const x = m.map((b, S) => b.name || (m.length > 1 ? `${g} ${S + 1}` : g));
    m.forEach((b, S) => {
      b.name = x[S];
    }), d.bodies = d.bodies.map((b, S) => ({ ...b, name: x[S] })), f.push(E`Closed solids: ${d.bodies.length} (${w.join("; ")}).`);
    for (const b of i.values()) {
      const S = b.des.slice(0, 8).join(", ") + (b.des.length > 8 ? " …" : "");
      f.push(E`Not imported: ${b.des.length} × entity ${b.type} (${di(b.type)}), ${b.reason}: directory entries ${S}.`);
    }
    f.push(...this.notes);
    const v = Ff(d, this.fileName);
    if (v.length > ts)
      throw new U(E`The IGES file's solids are larger than ${ts / 1048576} MiB as STEP.`, "unsupported");
    return { step: v, bodies: m, report: f };
  }
  /** Independent entities not referenced by another entity's structure. */
  roots() {
    const t = /* @__PURE__ */ new Set(), n = (o, s) => {
      const i = this.params(o);
      for (const a of s) {
        const c = hn(i[a]?.text ?? "");
        Number.isInteger(c) && c && t.add(Math.abs(c));
      }
    }, r = (o, s, i = 1) => Array.from({ length: Math.max(0, s) }, (a, c) => o + c * i);
    for (const o of this.file.entities) {
      const s = (i) => {
        const a = hn(this.params(o)[i]?.text ?? "");
        return Number.isInteger(a) ? a : 0;
      };
      try {
        switch (o.type) {
          case 102:
            n(o, r(1, s(0)));
            break;
          case 108:
            o.form === 1 && n(o, [4]);
            break;
          case 118:
            n(o, [0, 1]);
            break;
          case 120:
            n(o, [0, 1]);
            break;
          case 122:
            n(o, [0]);
            break;
          case 142:
            n(o, [1, 2, 3]);
            break;
          case 143:
            n(o, [1, ...r(3, s(2))]);
            break;
          case 144:
            n(o, [0, 3, ...r(4, s(2))]);
            break;
          case 141:
            n(o, [2]);
            break;
          case 186:
            n(o, [0, ...r(3, s(2), 2)]);
            break;
          case 514:
            n(o, r(1, s(0), 2));
            break;
          case 510:
            n(o, [0, ...r(3, s(1))]);
            break;
          case 308:
            n(o, r(3, s(2)));
            break;
          case 408:
            n(o, [0]);
            break;
          case 190:
          case 192:
          case 194:
          case 196:
          case 198:
            n(o, [0, 1, 2, 3, 4].filter((i) => i < this.params(o).length));
            break;
        }
      } catch {
      }
    }
    return this.file.entities.filter((o) => o.subordinate === 0 && !t.has(o.de) && o.type !== 124 && o.type !== 314 && !this.isDependentKind(o));
  }
  isDependentKind(t) {
    return [141, 142, 502, 504, 508, 510].includes(t.type);
  }
  color(t) {
    if (t > 0)
      return Lf[t] ?? null;
    if (t < 0) {
      const n = this.file.entity(-t);
      if (!n || n.type !== 314)
        return null;
      try {
        const r = this.params(n);
        return "#" + [0, 1, 2].map((s) => Math.round(Math.min(100, Math.max(0, this.num(n, r, s))) * 2.55)).map((s) => s.toString(16).padStart(2, "0")).join("");
      } catch {
        return null;
      }
    }
    return null;
  }
  tolerance(t) {
    let n = [1 / 0, 1 / 0, 1 / 0], r = [-1 / 0, -1 / 0, -1 / 0];
    for (const i of t)
      for (const a of i.loops)
        for (const c of a.segs)
          for (const f of [Pe(c, 0), Pe(c, 0.5)])
            for (let u = 0; u < 3; u++)
              n[u] = Math.min(n[u], f[u]), r[u] = Math.max(r[u], f[u]);
    const o = Number.isFinite(n[0]) ? se(n, r) : 1, s = this.file.global.resolution * this.file.global.unitMm / this.file.global.modelScale;
    return Math.min(Math.max(s, 1e-6 * o, 1e-9), 1e-3 * o || 1e-3);
  }
}
class ns {
  constructor(t, n) {
    le(this, "tol");
    le(this, "model");
    le(this, "grid", /* @__PURE__ */ new Map());
    le(this, "edgeIndex", /* @__PURE__ */ new Map());
    this.tol = t, this.model = n;
  }
  vertex(t) {
    const n = this.tol * 4, r = (l, h, d) => `${l},${h},${d}`, o = Math.floor(t[0] / n), s = Math.floor(t[1] / n), i = Math.floor(t[2] / n);
    let a = -1, c = 1 / 0;
    for (let l = -1; l <= 1; l++)
      for (let h = -1; h <= 1; h++)
        for (let d = -1; d <= 1; d++)
          for (const m of this.grid.get(r(o + l, s + h, i + d)) ?? []) {
            const g = se(this.model.vertices[m].point, t);
            g <= this.tol && g < c && (a = m, c = g);
          }
    if (a >= 0)
      return a;
    const f = this.model.vertices.length;
    this.model.vertices.push({ point: t });
    const u = r(o, s, i);
    return (this.grid.get(u) ?? this.grid.set(u, []).get(u)).push(f), f;
  }
  /** Loops chained head to tail, without degenerate pieces; each piece with its end vertices. */
  chain(t, n) {
    return t.loops.map((r) => {
      let o = r.segs.map((i) => ({ seg: i, from: this.vertex(Pe(i, 0)), to: this.vertex(Pe(i, 1)) }));
      if (o = o.filter((i) => !(i.from === i.to && se(Pe(i.seg, 0.5), this.model.vertices[i.from].point) <= this.tol && se(Pe(i.seg, 0.25), this.model.vertices[i.from].point) <= this.tol)), !o.length)
        throw new U(E`${n}: a face boundary has no length.`, "unsupported");
      const s = (i) => ({ seg: Dr(i.seg), from: i.to, to: i.from });
      o.length > 1 && o[0].to !== o[1].from && o[0].to !== o[1].to && (o[0].from === o[1].from || o[0].from === o[1].to) && (o[0] = s(o[0]));
      for (let i = 1; i < o.length; i++) {
        if (o[i].from === o[i - 1].to)
          continue;
        if (o[i].to === o[i - 1].to) {
          o[i] = s(o[i]);
          continue;
        }
        const a = Math.min(se(this.model.vertices[o[i].from].point, this.model.vertices[o[i - 1].to].point), se(this.model.vertices[o[i].to].point, this.model.vertices[o[i - 1].to].point));
        throw new U(E`${n}: a face boundary is not connected (a gap of ${mn(a)} mm).`, "unsupported");
      }
      if (o[o.length - 1].to !== o[0].from) {
        const i = se(this.model.vertices[o[o.length - 1].to].point, this.model.vertices[o[0].from].point);
        throw new U(E`${n}: a face boundary does not close (a gap of ${mn(i)} mm).`, "unsupported");
      }
      return o;
    });
  }
  /**
    * Faces that meet at a T-junction (one face's edge runs along two edges of its neighbours, a
    * vertex of theirs lying inside it) share no edge as written: split such pieces at those
    * vertices, so every piece meets exactly one other. Only pieces that match no other are
    * looked at, and only against the ends of other unmatched pieces.
    */
  splitTJunctions(t) {
    const n = Math.max(10 * this.tol, 1e-9), r = (o, s) => zn(s.seg.curve, Pe(o.seg, 0.5)) <= n && zn(o.seg.curve, Pe(s.seg, 0.5)) <= n;
    for (let o = 0; o < 8; o++) {
      const s = [];
      for (const l of t)
        for (const h of l)
          for (const d of h)
            s.push({ piece: d, loop: h });
      const i = /* @__PURE__ */ new Map(), a = (l) => l.from < l.to ? `${l.from}-${l.to}` : `${l.to}-${l.from}`;
      for (const { piece: l } of s)
        (i.get(a(l)) ?? i.set(a(l), []).get(a(l))).push(l);
      const c = s.filter(({ piece: l }) => !(i.get(a(l)) ?? []).some((h) => h !== l && r(l, h)));
      if (!c.length)
        return;
      const f = [...new Set(c.flatMap(({ piece: l }) => [l.from, l.to]))];
      if (c.length * f.length > 2e6)
        return;
      let u = !1;
      for (const { piece: l, loop: h } of c) {
        const d = l.seg.curve, [m, g] = Oe(d);
        for (const y of f) {
          if (y === l.from || y === l.to)
            continue;
          const p = this.model.vertices[y].point, w = kn(d, p);
          if (se(ie(d, w), p) > this.tol || se(ie(d, m), p) <= this.tol || se(ie(d, g), p) <= this.tol)
            continue;
          const x = { curve: rs(d, m, w), reversed: l.seg.reversed }, v = { curve: rs(d, w, g), reversed: l.seg.reversed }, b = l.seg.reversed ? [{ seg: v, from: l.from, to: y }, { seg: x, from: y, to: l.to }] : [{ seg: x, from: l.from, to: y }, { seg: v, from: y, to: l.to }];
          h.splice(h.indexOf(l), 1, ...b), u = !0;
          break;
        }
      }
      if (!u)
        return;
    }
  }
  /** The model edge a piece runs along (made on first use), and whether it runs the edge's way. */
  edge(t) {
    const n = t.from < t.to ? `${t.from}-${t.to}` : `${t.to}-${t.from}`, r = Pe(t.seg, 0.5), o = Math.max(10 * this.tol, 1e-9);
    for (const a of this.edgeIndex.get(n) ?? []) {
      const c = this.model.edges[a];
      if (zn(c.curve, r) > o || Xf(t.seg, ie(c.curve, Vf(c.curve))) > o)
        continue;
      if (c.start !== c.end)
        return { edge: a, sense: t.from === c.start };
      const f = kn(c.curve, Pe(t.seg, 0.25)), u = kn(c.curve, Pe(t.seg, 0.75));
      return { edge: a, sense: f < u };
    }
    const s = t.seg.reversed ? kr(t.seg.curve) : t.seg.curve, i = this.model.edges.length;
    return this.model.edges.push({ curve: s, start: t.from, end: t.to }), (this.edgeIndex.get(n) ?? this.edgeIndex.set(n, []).get(n)).push(i), { edge: i, sense: !0 };
  }
  /** Faces grouped by shared edges, each group closed or not. */
  groups(t) {
    const n = t.map((a) => this.chain(a, V(a.source)));
    this.splitTJunctions(n);
    const r = t.map((a, c) => c), o = (a) => r[a] === a ? a : r[a] = o(r[a]), s = /* @__PURE__ */ new Map();
    n.forEach((a, c) => {
      for (const f of a)
        for (const u of f) {
          const { edge: l } = this.edge(u);
          (s.get(l) ?? s.set(l, []).get(l)).push(c);
        }
    });
    for (const a of s.values())
      for (const c of a)
        r[o(c)] = o(a[0]);
    const i = /* @__PURE__ */ new Map();
    t.forEach((a, c) => {
      const f = o(c);
      (i.get(f) ?? i.set(f, { faces: [], closed: !0, openEdges: 0 }).get(f)).faces.push(a);
    });
    for (const [a, c] of s)
      if (c.length !== 2) {
        const f = i.get(o(c[0]));
        f.closed = !1, f.openEdges++;
      }
    return [...i.values()];
  }
  /** One closed shell: faces with their loops oriented on their surfaces and against each other. */
  shell(t, n, r) {
    const o = t.map((m) => this.chain(m, V(m.source)));
    this.splitTJunctions(o);
    const s = /* @__PURE__ */ new Map(), i = o.map((m, g) => m.map((y, p) => ({
      edges: y.map((w, x) => {
        const v = this.edge(w);
        return (s.get(v.edge) ?? s.set(v.edge, []).get(v.edge)).push({ face: g, loop: p, index: x, sense: v.sense }), v;
      }),
      orientation: !0,
      outer: t[g].loops[p].outer
    })));
    let a = 0;
    for (const m of s.values())
      m.length !== 2 && a++;
    if (a)
      throw new U(E`${r}: the shell is not closed (${a} edges are not shared by exactly two faces), so it is not a solid.`, "unsupported");
    const c = t.map(() => !0);
    t.forEach((m, g) => {
      const y = o[g].map((x) => {
        const v = [];
        for (const S of x) {
          const $ = ui(S.seg.curve);
          for (let M = 0; M < $ - 1; M++)
            v.push(Pe(S.seg, M / ($ - 1)));
        }
        const b = Rf(m.surface, v, this.tol);
        if (b.gap > Math.max(100 * this.tol, 1e-6))
          throw new U(E`${V(m.source)}: its boundary lies up to ${mn(b.gap)} mm off its surface.`, "unsupported");
        return b;
      }), p = y.filter((x) => x.kind === "wrap"), w = p.length ? p.reduce((x, v) => x + v.across, 0) / p.length : 0;
      y.forEach((x, v) => {
        const b = i[g][v];
        if (x.kind === "closed")
          Math.abs(x.area) > 0 && (b.orientation = x.area > 0 === (b.outer || y.length === 1));
        else if (p.length > 1) {
          const S = x.across < w, $ = x.along === "u" ? S ? 1 : -1 : S ? -1 : 1;
          b.orientation = x.advance === $;
        } else if (n === "solid")
          m.outward === !1 && (c[g] = !1);
        else {
          const S = tr(m.surface), $ = jf(m.surface, x.along, S), M = x.along === "u" ? $ : -$;
          b.orientation = x.advance === M;
        }
      });
    });
    const f = t.map(() => 0), u = t.map(() => !1), l = t.map(() => []), h = (m) => m.sense === i[m.face][m.loop].orientation;
    for (const [, m] of s) {
      const [g, y] = m;
      if (g.face === y.face)
        continue;
      const p = h(g) === h(y);
      l[g.face].push({ face: y.face, same: p }), l[y.face].push({ face: g.face, same: p });
    }
    for (let m = 0; m < t.length; m++) {
      if (u[m])
        continue;
      u[m] = !0;
      const g = [m];
      for (; g.length; ) {
        const y = g.pop();
        for (const { face: p, same: w } of l[y]) {
          const x = f[y] ^ (w ? 1 : 0);
          if (!u[p])
            u[p] = !0, f[p] = x, g.push(p);
          else if (f[p] !== x)
            throw new U(E`${r}: its faces cannot be oriented consistently (the shell is not orientable or its faces are joined wrongly).`, "unsupported");
        }
      }
    }
    if (n === "solid") {
      let m = 0, g = 0;
      if (t.forEach((y, p) => {
        y.outward !== void 0 && (c[p] !== !!f[p] === y.outward ? m++ : g++);
      }), g > m)
        for (let y = 0; y < f.length; y++)
          f[y] ^= 1;
    }
    return { faces: t.map((m, g) => ({
      surface: m.surface,
      sameSense: c[g] !== !!f[g],
      bounds: i[g].map((y) => ({ edges: y.edges, orientation: y.orientation !== !!f[g], outer: y.outer }))
    })) };
  }
}
function jf(e, t, n) {
  const r = t === "u" ? n.v : n.u, o = (s) => {
    const i = [0, 0.25, 0.5, 0.75].map((a) => t === "u" ? Re(e, n.u[0] + a * (n.u[1] - n.u[0]), s) : Re(e, s, n.v[0] + a * (n.v[1] - n.v[0])));
    return Math.max(...i.map((a) => se(a, i[0])));
  };
  return o(r[1]) < o(r[0]) ? 1 : -1;
}
function rs(e, t, n) {
  return e.kind === "line" ? { kind: "line", p: ie(e, t), q: ie(e, n) } : e.kind === "circle" ? { ...e, a0: t, a1: n } : { ...e, t0: t, t1: n };
}
function Vf(e) {
  const [t, n] = Oe(e);
  return (t + n) / 2;
}
function kn(e, t) {
  const [n, r] = Oe(e), o = Math.max(32, 2 * ui(e));
  let s = n, i = 1 / 0;
  for (let f = 0; f <= o; f++) {
    const u = n + (r - n) * f / o, l = se(ie(e, u), t);
    l < i && (i = l, s = u);
  }
  let a = Math.max(n, s - (r - n) / o), c = Math.min(r, s + (r - n) / o);
  for (let f = 0; f < 60; f++) {
    const u = a + (c - a) * 0.382, l = a + (c - a) * 0.618;
    se(ie(e, u), t) < se(ie(e, l), t) ? c = l : a = u;
  }
  return (a + c) / 2;
}
const zn = (e, t) => se(ie(e, kn(e, t)), t), Xf = (e, t) => zn(e.curve, t);
function kr(e) {
  if (e.kind === "line")
    return { kind: "line", p: e.q, q: e.p };
  if (e.kind === "circle") {
    const s = q(e.n, -1), i = ue(e.n, e.x), a = te(q(e.x, Math.cos(e.a1)), q(i, Math.sin(e.a1)));
    return { kind: "circle", c: e.c, n: s, x: ae(a), r: e.r, a0: 0, a1: e.a1 - e.a0 };
  }
  const [t, n] = [e.t0, e.t1], r = e.knots.length, o = e.knots.map((s, i) => -e.knots[r - 1 - i]);
  return { kind: "nurbs", degree: e.degree, knots: o, poles: [...e.poles].reverse(), weights: e.weights ? [...e.weights].reverse() : null, t0: -n, t1: -t };
}
function os(e) {
  const t = e.knots[e.degree], n = e.knots[e.poles.length];
  return Math.abs(e.t0 - t) > 1e-9 * (Math.abs(t) + 1) || Math.abs(e.t1 - n) > 1e-9 * (Math.abs(n) + 1) ? e : { ...e, knots: e.knots.map((r) => (r - t) / (n - t)), t0: 0, t1: 1 };
}
function Hf(e, t, n) {
  const r = Math.cos(n), o = Math.sin(n), [s, i, a] = t, c = 1 - r, f = [r + s * s * c, s * i * c - a * o, s * a * c + i * o, i * s * c + a * o, r + i * i * c, i * a * c - s * o, a * s * c - i * o, a * i * c + s * o, r + a * a * c];
  return { m: f, t: Q(e, pt({ m: f }, e)) };
}
const Kf = (e) => Math.cbrt(Math.abs(e.m[0] * (e.m[4] * e.m[8] - e.m[5] * e.m[7]) - e.m[1] * (e.m[3] * e.m[8] - e.m[5] * e.m[6]) + e.m[2] * (e.m[3] * e.m[7] - e.m[4] * e.m[6])));
function mi(e, t, n) {
  const r = ae(ue(t, n));
  return { kind: "plane", o: e, n: r, x: ae(t) };
}
function Wf(e, t, n) {
  const r = (o) => te(e, q(t, ee(Q(o, e), t)));
  if (n.kind === "line") {
    const o = Q(n.q, n.p), s = Y(o), i = ae(o), a = Q(n.p, r(n.p)), c = Math.abs(ee(ue(t, a), i)) <= 1e-12 * Math.max(1, Y(a)) * s / s, f = ee(i, t);
    if (c && Math.abs(Math.abs(f) - 1) < 1e-12 && Y(a) > 0)
      return { kind: "cylinder", o: r(n.p), z: t, x: ae(a), r: Y(a) };
    if (c && Math.abs(f) < 1e-12) {
      const u = r(n.p), l = Y(a) > Y(Q(n.q, r(n.q))) ? ae(a) : ae(Q(n.q, r(n.q)));
      return { kind: "plane", o: u, n: t, x: Y(l) > 0 ? l : dn(t) };
    }
    if (c) {
      const u = Y(a), l = Y(Q(n.q, r(n.q))), h = u >= l ? n.p : n.q, d = u >= l ? n.q : n.p, m = Math.max(u, l);
      if (m > 0) {
        const g = ae(Q(r(h), r(d))), y = Y(g) > 0 ? g : t, p = Math.atan2(Math.abs(u - l), Math.abs(ee(Q(h, d), t)));
        if (p > 1e-12 && p < Math.PI / 2 - 1e-12)
          return { kind: "cone", o: r(h), z: y, x: ae(Q(h, r(h))), r: m, semiAngle: p };
      }
    }
  }
  if (n.kind === "circle") {
    const o = Math.abs(ee(n.n, t)) < 1e-12, s = Q(n.c, r(n.c)), i = o && Math.abs(ee(Q(n.c, e), n.n)) <= 1e-9 * Math.max(1, n.r);
    if (i && Y(s) <= 1e-9 * Math.max(1, n.r))
      return { kind: "sphere", o: n.c, z: t, x: dn(t), r: n.r };
    if (i && Y(s) > n.r)
      return { kind: "torus", o: r(n.c), z: t, x: ae(s), major: Y(s), minor: n.r };
  }
  return { kind: "revolution", p: e, d: t, curve: n };
}
function qf(e, t) {
  if (e.kind === "line") {
    const n = Q(e.q, e.p);
    if (Y(ue(n, t)) > 0)
      return mi(e.p, n, t);
  }
  if (e.kind === "circle" && Y(ue(e.n, ae(t))) < 1e-12) {
    const n = ae(t);
    return { kind: "cylinder", o: e.c, z: n, x: e.x, r: e.r };
  }
  return { kind: "extrusion", curve: e, d: t };
}
const ss = (e) => {
  const t = e.label.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return t && e.subscript ? `${t} ${e.subscript}` : t;
}, mn = (e) => Number(e.toPrecision(6)).toString(), is = (e) => /\.(igs|iges)$/i.test(e);
function Yf(e, t) {
  if (!(e instanceof O))
    return e;
  const n = e.message;
  let r, o;
  const s = (i) => t[Number(i) - 1] ?? i;
  return (r = /^The STEP file's body (\d+)[^]*is an open surface/.exec(n)) ? o = E`The IGES file's solid ${s(r[1])} is an open surface (a sheet), not a closed solid, so nothing was imported.` : (r = /^The STEP file's body (\d+)[^]*is not a valid closed solid/.exec(n)) ? o = E`The IGES file's solid ${s(r[1])} is not a valid closed solid, even after repair, so nothing was imported.` : o = E`The exact kernel could not build the IGES file's solids, so nothing was imported: ${n}`, new O(e.code, o, { cause: e });
}
function Zf(e, t, n, r) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new O("invalid-input", E("The IGES file is empty."));
  r?.({ phase: "read", done: 0, total: 1 });
  let o;
  try {
    o = Bf(t, n);
  } catch (f) {
    throw f instanceof U ? new O(f.code, f.message, { cause: f }) : f;
  }
  const s = o.bodies.map((f) => f.name);
  let i;
  try {
    i = e.importStepBodies(o.step, { maxBodies: Lr });
  } catch (f) {
    throw Yf(f, s);
  }
  if (i.bodies.length !== o.bodies.length)
    throw new O("kernel-failure", E`The exact kernel built ${i.bodies.length} solids from the IGES file's ${o.bodies.length}, so nothing was imported.`);
  const a = i.bodies.length, c = i.bodies.map(({ solid: f }, u) => {
    r?.({ phase: "body", done: u, total: a });
    const { name: l, color: h } = o.bodies[u], d = e.volume(f), m = e.area(f);
    if (!(d > 0) || !(m > 0))
      throw new O("kernel-failure", E`The IGES file's solid ${l} reads inside out (volume ${d}, area ${m}), so nothing was imported.`);
    return { name: l, occurrence: null, color: h, body: oi(e, f, l) };
  });
  return r?.({ phase: "body", done: a, total: a }), { bodies: c, notes: i.notes, report: [...o.report] };
}
const Jf = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, Qf = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function as(e, t, n) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new O("invalid-input", E("The STEP file is empty."));
  if (t.byteLength > Un)
    throw new O("unsupported", E`The STEP file is larger than ${Un / 1048576} MiB.`);
  let r;
  try {
    r = e.importStepBodies(t, { maxBodies: Lr });
  } catch (a) {
    throw ri(a);
  }
  const o = n.replace(/\.(step|stp)$/i, "") || "STEP body", s = r.bodies.map(({ solid: a, name: c, color: f }, u) => {
    var y, p;
    const l = e.topology(a), h = e.bbox(a), d = e.massProperties(a), m = {}, g = {};
    for (const w of l.faces) {
      const x = m[y = w.surface] ?? (m[y] = { count: 0, areaMm2: 0 });
      x.count++, x.areaMm2 += w.area;
    }
    for (const w of l.edges) {
      const x = g[p = w.curve] ?? (g[p] = { count: 0, lengthMm: 0 });
      x.count++, x.lengthMm += w.length;
    }
    return {
      name: Qf(c) || (r.bodies.length > 1 ? `${o} ${u + 1}` : o),
      color: Jf(f),
      valid: e.isValid(a),
      solids: e.solidCount(a),
      volumeMm3: e.volume(a),
      areaMm2: e.area(a),
      bounds: { min: [...h.min], max: [...h.max] },
      centroid: [...d.centroid],
      principalMoments: [...d.principalMoments].sort((w, x) => w - x),
      faces: { total: l.faces.length, bySurface: m, smallestMm2: l.faces.length ? Math.min(...l.faces.map((w) => w.area)) : 0 },
      edges: {
        total: l.edges.length,
        byCurve: g,
        closed: l.edges.filter((w) => w.closed).length,
        free: l.edges.filter((w) => w.faces.length !== 2).length,
        shortestMm: l.edges.length ? Math.min(...l.edges.map((w) => w.length)) : 0
      }
    };
  }), i = new TextDecoder("latin1").decode(t.subarray(0, 64 * 1024));
  return {
    version: ji,
    file: { name: n, bytes: t.byteLength, sha256: Ms(t), header: Vi(i) },
    bodies: s,
    notes: [...r.notes],
    totals: { volumeMm3: s.reduce((a, c) => a + c.volumeMm3, 0), areaMm2: s.reduce((a, c) => a + c.areaMm2, 0), faces: s.reduce((a, c) => a + c.faces.total, 0), edges: s.reduce((a, c) => a + c.edges.total, 0) },
    disclaimer: E("Evidence from the exact kernel’s reading of the file: measures and topology as read, not a certificate of the design or of the exporting system.")
  };
}
const ut = 64, eu = 64 * 1024 * 1024, yr = 5e3, tu = 4e5;
function nu(e, t) {
  let n;
  if (t?.length) {
    n = [...new Set(t)];
    for (const r of n) {
      if (!e.roots.includes(r))
        throw new O("invalid-input", E`Unknown object id: ${r}`);
      const o = e.nodes[r];
      if (o.reference)
        throw new O("invalid-input", E`${o.name} is a reference body and is never exported or measured.`);
      if (o.role === "hole")
        throw new O("invalid-input", E`${o.name} is a hole body; combine it with a solid first.`);
    }
  } else
    n = Gi(e).filter((r) => !e.nodes[r].reference && e.nodes[r].role !== "hole");
  if (!n.length)
    throw new O("invalid-input", E("The design has no solid bodies to export"));
  if (n.length > ut)
    throw new O("invalid-input", E`Exact commands are limited to ${ut} bodies.`);
  return n;
}
function Ut(e, t) {
  const n = /* @__PURE__ */ new Set(), r = (o) => {
    n.has(o) || (n.add(o), gs(e.nodes[o]).forEach(r));
  };
  return t.forEach(r), [...n].map((o) => e.nodes[o]);
}
const ru = (e) => [1, 3, 5].map((t) => parseInt(e.slice(t, t + 2), 16) / 255), ou = { rotation: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], translation: [0, 0, 0] };
function su(e, t) {
  const n = /* @__PURE__ */ new Map(), r = (o) => [[o[0], o[1], o[2]], [o[3], o[4], o[5]], [o[6], o[7], o[8]]];
  for (const o of t) {
    const s = e.nodes[o];
    if (s?.kind !== "instance" || !t.includes(s.source))
      continue;
    const i = r(br(e.nodes[s.source].transform.rotation)), a = r(br(s.transform.rotation)), c = [0, 1, 2].map((h) => [0, 1, 2].map((d) => a[h][0] * i[d][0] + a[h][1] * i[d][1] + a[h][2] * i[d][2])), f = e.nodes[s.source].transform.position, u = s.transform.position, l = [0, 1, 2].map((h) => u[h] - (c[h][0] * f[0] + c[h][1] * f[1] + c[h][2] * f[2]));
    n.set(o, { source: s.source, placement: { rotation: c, translation: l } });
  }
  return n.size ? n : void 0;
}
const zr = (e) => [0, 1, 2].map((t) => Math.round(e.reduce((n, r) => n + r[t], 0) / e.length * 1e5) / 1e5), pi = (e, t) => e[0] - t[0] || e[1] - t[1] || e[2] - t[2];
function cs(e, t) {
  const n = e.edges.map((o, s) => s);
  if (!t.unsteady)
    return n;
  const r = e.edges.map((o) => zr(o.points));
  return n.sort((o, s) => pi(r[o], r[s]) || e.edges[o].length - e.edges[s].length);
}
function iu(e, t) {
  if (!t.unsteady)
    return e.faces;
  const n = e.faces.map(() => []);
  for (const o of e.edges)
    for (const s of o.faces)
      n[s].push(zr(o.points));
  const r = n.map((o, s) => o.length ? zr(o) : [...e.faces[s].point]);
  return e.faces.map((o, s) => s).sort((o, s) => pi(r[o], r[s]) || e.faces[o].area - e.faces[s].area).map((o) => e.faces[o]);
}
const au = (e) => e.length > 0 && e.length <= 1e3 && ![...e].some((t) => t.charCodeAt(0) < 32 || t.charCodeAt(0) === 127);
function cu(e, t, n = e.maxMemoryBytes) {
  Vl(e, t);
  const r = Object.freeze({ ...zc, smlib: e.version, licence: e.licence }), o = si(e), s = (a, c) => {
    const f = Jt(a), u = nu(f, c);
    return o.warm(Ut(f, u)), { doc: f, targets: u };
  }, i = ({ doc: a, targets: c }, f = {}) => ({ doc: a, targets: c, solids: c.map((u) => {
    const l = eo(e, a, u, { ...f, breps: o });
    if (!e.isValid(l))
      throw new O("kernel-failure", E`${a.nodes[u].name}: the exact result is not a valid closed solid.`);
    return l;
  }) });
  return {
    kernel: e,
    info: r,
    ...n ? { memoryCapBytes: n } : {},
    measure(a, c, f) {
      const u = s(a, c);
      return e.scope(() => {
        const { doc: l, targets: h, solids: d } = i(u, f);
        return { kernel: r, bodies: d.map((m, g) => {
          const y = Wl(e, m), p = e.massProperties(m), w = e.volume(m);
          return Ut(l, [h[g]]).some((x) => x.kind === "exact-feature") && Jl(e, l.nodes[h[g]].name, m, w), { id: h[g], name: l.nodes[h[g]].name, volume: w, area: e.area(m), bounds: { min: [...y.min], max: [...y.max] }, centroid: [...p.centroid], solids: e.solidCount(m) };
        }) };
      });
    },
    edges(a, c, f = {}) {
      const u = Jt(a), l = [...new Set(c)];
      if (!l.length)
        throw new O("invalid-input", E("Name or select the bodies whose edges to list."));
      if (l.length > ut)
        throw new O("invalid-input", E`Exact commands are limited to ${ut} bodies.`);
      for (const h of l)
        if (!u.nodes[h] || !u.roots.includes(h) && !Object.values(u.nodes).some((d) => d.kind === "exact-feature" && d.source === h))
          throw new O("invalid-input", E`Unknown object id: ${h}`);
      return o.warm(Ut(u, l)), { kernel: r, bodies: l.map((h) => e.scope(() => {
        const d = un(), m = Bt(e, u, h, { named: !0, limits: f.limits, breps: o, notes: d }), g = e.topology(m);
        if (g.edges.length > yr)
          throw new O("unsupported", E`${u.nodes[h].name} has ${g.edges.length} edges, more than ${yr} can be listed. Fillet every edge or a face instead.`);
        const y = Nn(g);
        return { id: h, name: u.nodes[h].name, edges: cs(g, d).map((p, w) => {
          const x = g.edges[p], v = y[p];
          return { number: w + 1, curve: x.curve, length: x.length, points: x.points.map((b) => [...b]), ...v.reference ? { reference: v.reference } : { unreferable: v.reason } };
        }) };
      })) };
    },
    flatPatterns(a, c, f, u = {}) {
      const { doc: l, targets: h } = s(a, c);
      return { kernel: r, bodies: h.map((d) => e.scope(() => {
        const m = Bt(e, l, d, { named: !0, limits: u.limits, breps: o });
        try {
          return Bl(e, l, d, m, f);
        } catch (g) {
          if (nn(g))
            throw g;
          const y = Gl(l, d), p = (S) => {
            try {
              return e.scope(() => {
                const $ = Bt(e, l, S, { named: !0, limits: u.limits, breps: o });
                e.sheetMetal.flatPattern($);
              }), !0;
            } catch ($) {
              if (nn($))
                throw $;
              return !1;
            }
          }, w = y.map(p), x = w.lastIndexOf(!0), v = x >= 0 && x < y.length - 1 ? l.nodes[y[x + 1]] : void 0, b = g instanceof Error ? g.message : String(g);
          throw new O("invalid-input", v ? E`${l.nodes[d].name} cannot be laid flat since ${v.name}: it changes the sheet in a way that has no flat form. Cut sheet metal with a cut-out (sheetmetal cut), straight through the sheet. (${b})` : E`${l.nodes[d].name} cannot be laid flat: it is not a sheet of one thickness with round bends. (${b})`);
        }
      })) };
    },
    edgeNames(a, c, f = {}) {
      const u = Jt(a);
      return o.warm(Ut(u, c)), { kernel: r, features: c.map((l) => e.scope(() => {
        const h = u.nodes[l];
        if (h?.kind !== "exact-feature")
          throw new O("invalid-input", E`${l} is not an exact feature`);
        const d = Br(h, u).edges;
        if (!xs(d))
          return { id: l };
        try {
          const m = un(), g = Bt(e, u, h.source, { named: !0, limits: f.limits, breps: o, notes: m }), y = ai(e, u, h, g, d.references, m), p = Nn(e.topology(g));
          return { id: l, references: y.map((w) => p[w].reference) };
        } catch (m) {
          if (nn(m))
            throw m;
          return { id: l, problem: m instanceof Error ? m.message : String(m) };
        }
      })) };
    },
    featureDisplays(a, c, f = {}) {
      const u = Jt(a), l = c?.length ? [...new Set(c)] : Bi(u);
      if (l.length > ut)
        throw new O("invalid-input", E`Exact commands are limited to ${ut} bodies.`);
      for (const h of l)
        if (u.nodes[h]?.kind !== "exact-feature")
          throw new O("invalid-input", E`${h} is not an exact feature`);
      return o.warm(Ut(u, l)), { kernel: r, features: l.map((h) => e.scope(() => ({ id: h, name: u.nodes[h].name, ...jl(e, u, h, { ...f, breps: o }) }))) };
    },
    drawing(a, c, f = {}) {
      const { doc: u, targets: l } = s(a, c);
      return { kernel: r, ...yf(e, u, l, { limits: f.limits, breps: o, fatal: nn }) };
    },
    section(a, c, f, u = {}) {
      const { doc: l, targets: h } = s(a, c);
      return { kernel: r, ...bf(e, l, h, f, { limits: u.limits, breps: o, fatal: nn }) };
    },
    faces(a, c, f = {}, u = !1) {
      const l = Jt(a), h = [...new Set(c)];
      if (!h.length)
        throw new O("invalid-input", E("Name or select the bodies whose faces to list."));
      if (h.length > ut)
        throw new O("invalid-input", E`Exact commands are limited to ${ut} bodies.`);
      for (const g of h)
        if (!l.roots.includes(g))
          throw new O("invalid-input", E`Unknown object id: ${g}`);
      o.warm(Ut(l, h));
      const d = { triangles: tu }, m = (g, y, p) => {
        const w = e.bbox(g), x = li({ min: [...w.min], max: [...w.max] });
        let v = Nt(e, g, { tolerance: x, angleDeg: 15, faces: !0 });
        if (v?.bands && v.planarFallbacks && (v = Nt(e, g, { tolerance: x, angleDeg: 15, bands: !1, faces: !0 })), !v?.faceOf || v.indices.length / 3 > p.triangles)
          return {};
        p.triangles -= v.indices.length / 3;
        const b = new Map(y.map((M, T) => [M.name, T])), $ = e.topology(g).faces.map((M) => M.name ? b.get(M.name) ?? -1 : -1);
        return { mesh: { positions: Float32Array.from(v.positions), indices: Uint32Array.from(v.indices), face: Int32Array.from(v.faceOf, (M) => $[M] ?? -1) } };
      };
      return { kernel: r, bodies: h.map((g) => e.scope(() => {
        const y = un(), p = Bt(e, l, g, { named: !0, limits: f.limits, breps: o, notes: y }), w = /* @__PURE__ */ new Map(), x = e.topology(p), v = ii(y);
        let b = 0;
        for (const M of iu(x, y)) {
          if (!M.name || !$t(M.name)) {
            b++;
            continue;
          }
          const T = w.get(M.name), I = v(M.name), _ = { name: M.name, ...I ? { old: I } : {}, surface: M.surface, area: M.area, point: [...M.point], normal: [...M.normal], ...M.radius !== void 0 ? { radius: M.radius } : {}, ...M.axis ? { axis: { origin: [...M.axis.origin], direction: [...M.axis.direction] } } : {} };
          T ? w.set(M.name, { ..._.area > T.area ? _ : T, area: T.area + _.area }) : w.set(M.name, _);
        }
        const S = [...w.values()];
        let $;
        if (x.edges.length <= yr) {
          const M = Nn(x), T = Nn({ faces: x.faces.map((I) => ({ name: I.name && (v(I.name)?.name ?? I.name) })), edges: x.edges }, !0);
          $ = cs(x, y).flatMap((I, _) => {
            const C = x.edges[I], z = M[I].reference;
            if (!z)
              return [];
            const L = T[I].reference, A = C.faces.map((R) => v(x.faces[R].name)), N = L && A.some(Boolean) ? { name: io(L), sure: A.every((R) => !R || R.sure) } : void 0, k = { name: io(z), ...N ? { old: N } : {}, number: _ + 1, length: C.length };
            if (C.curve === "line" && C.points.length >= 2) {
              const R = C.points[0], B = C.points[C.points.length - 1], X = [B[0] - R[0], B[1] - R[1], B[2] - R[2]], oe = Math.hypot(X[0], X[1], X[2]);
              return oe > 1e-12 ? [{ ...k, curve: "line", point: [R[0], R[1], R[2]], direction: [X[0] / oe, X[1] / oe, X[2] / oe] }] : [];
            }
            return C.curve === "circle" && C.center && C.axis && C.radius !== void 0 ? [{ ...k, curve: "circle", point: [...C.center], direction: [...C.axis], radius: C.radius }] : [];
          });
        }
        return { id: g, name: l.nodes[g].name, faces: S, ...$ ? { edges: $ } : {}, unnamed: b, ...u ? m(p, S, d) : {} };
      })) };
    },
    importStep(a, c, f = {}) {
      const u = f.limits?.maxStepImportBytes;
      if (u !== void 0 && a.byteLength > u)
        throw new O("unsupported", is(c) ? E`${c} is ${(a.byteLength / 1048576).toFixed(1)} MiB; this device imports IGES files of up to ${Math.round(u / 1048576)} MiB. Import it on a computer.` : E`${c} is ${(a.byteLength / 1048576).toFixed(1)} MiB; this device imports STEP files of up to ${Math.round(u / 1048576)} MiB. Import it on a computer, or split the assembly.`);
      return is(c) ? { kernel: r, ...e.scope(() => Zf(e, a, c, f.progress)) } : { kernel: r, ...e.scope(() => of(e, a, c, f.progress)) };
    },
    stepEvidence(a, c = {}) {
      if ("bytes" in a) {
        const w = c.limits?.maxStepImportBytes;
        if (w !== void 0 && a.bytes.byteLength > w)
          throw new O("unsupported", E`${a.file} is ${(a.bytes.byteLength / 1048576).toFixed(1)} MiB; this device reads STEP files of up to ${Math.round(w / 1048576)} MiB.`);
        return { kernel: r, evidence: e.scope(() => as(e, a.bytes, a.file)) };
      }
      const f = this.measure(a.doc, a.ids, c), u = f.bodies.map((w) => {
        const x = this.exportStep(a.doc, [w.id], c).step, v = new TextEncoder().encode(x);
        return { id: w.id, bytes: v, evidence: e.scope(() => as(e, v, w.name + ".step")) };
      });
      for (const w of u)
        if (w.evidence.bodies.length !== 1)
          throw new O("kernel-failure", E`The STEP file read back with ${w.evidence.bodies.length} bodies instead of ${1}.`);
      const l = (a.doc.title.replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, "-").trim().slice(0, 230) || "design") + ".step", h = new Uint8Array(u.reduce((w, x) => w + x.bytes.byteLength, 0));
      let d = 0;
      for (const w of u)
        h.set(w.bytes, d), d += w.bytes.byteLength;
      const m = u.map((w) => w.evidence.bodies[0]), g = {
        ...u[0].evidence,
        file: { name: l, bytes: h.byteLength, sha256: Ms(h), header: u[0].evidence.file.header },
        bodies: m,
        notes: u.flatMap((w) => w.evidence.notes),
        totals: { volumeMm3: m.reduce((w, x) => w + x.volumeMm3, 0), areaMm2: m.reduce((w, x) => w + x.areaMm2, 0), faces: m.reduce((w, x) => w + x.faces.total, 0), edges: m.reduce((w, x) => w + x.edges.total, 0) }
      }, y = (w, x) => Math.abs(w - x) / Math.max(Math.abs(w), 1e-12), p = f.bodies.map((w, x) => {
        const v = m[x], b = y(w.volume, v.volumeMm3), S = y(w.area, v.areaMm2);
        return { id: w.id, name: w.name, volumeMm3: w.volume, readVolumeMm3: v.volumeMm3, areaMm2: w.area, readAreaMm2: v.areaMm2, volumeDeviation: b, areaDeviation: S, pass: v.valid && b <= rr && S <= rr };
      });
      return { kernel: r, evidence: { ...g, roundTrip: { tolerance: rr, bodies: p, pass: p.every((w) => w.pass) } } };
    },
    exportStep(a, c, f) {
      const u = s(a, c);
      return e.scope(() => {
        const { doc: l, targets: h, solids: d } = (() => {
          try {
            return i(u, f);
          } catch (p) {
            throw p instanceof Mn ? new Mn(p.bodyName, p.finding, p.wayOut, E("STEP export was stopped; nothing was written.")) : p;
          }
        })(), m = su(l, h);
        if (d.length > 1 && !m) {
          const p = d.reduce((x, v) => x + e.solidCount(v), 0), w = ni(e).union(d[0], ...d.slice(1));
          if (e.solidCount(w) !== p) {
            for (let x = 0; x < d.length; x++)
              for (let v = x + 1; v < d.length; v++)
                if (e.solidCount(e.union(d[x], d[v])) < e.solidCount(d[x]) + e.solidCount(d[v]))
                  throw new O("unsupported", E`${l.nodes[h[x]].name} and ${l.nodes[h[v]].name} touch or overlap, so one STEP file would merge them. Export them separately or combine them first.`);
            throw new O("unsupported", E("Selected bodies touch or overlap, so one STEP file would merge them. Export them separately or combine them first."));
          }
        }
        const g = e.exportStep(h.map((p, w) => {
          const x = { name: l.nodes[p].name, color: ru(l.nodes[p].color) }, v = m?.get(p);
          return m ? v ? { ...x, solid: d[h.indexOf(v.source)], placement: v.placement } : { ...x, solid: d[w], placement: ou } : { ...x, solid: d[w] };
        }), h.length > 1 && au(l.title) ? { product: l.title } : {}), y = new TextEncoder().encode(g).byteLength;
        if (y > eu)
          throw new O("unsupported", E("The STEP file exceeds 64 MiB."));
        return { kernel: r, bodies: h.map((p) => ({ id: p, name: l.nodes[p].name })), step: g, bytes: y };
      });
    }
  };
}
let On;
function lu(e = {}) {
  const { mesh: t, ...n } = e;
  return On ?? (On = Promise.all([Rc(n), t ?? import("../dist-B4F2YV9M.js").then((r) => r.createGeometryKernel())]).then(([r, o]) => cu(r, o), (r) => {
    throw On = void 0, r;
  })), On;
}
function nn(e) {
  for (let t = e, n = 0; t && n < 8; t = t.cause, n++) {
    if (typeof WebAssembly < "u" && t instanceof WebAssembly.RuntimeError || t instanceof RangeError && /memory|allocat/i.test(t.message))
      return !0;
    const r = t instanceof Error ? t.message : typeof t == "string" ? t : "";
    if (/\bAborted\(|out of memory|memory access out of bounds|bad_alloc|Cannot enlarge memory|memory may be damaged|kernel crashed/i.test(r))
      return !0;
  }
  return !1;
}
const fu = (e) => {
  if (!e.section)
    throw new O("invalid-input", E("Give the section axis and up to five cut positions."));
  return e.section;
}, ls = (e) => {
  const t = e.step?.bytes;
  if (t instanceof Uint8Array)
    return t;
  if (t instanceof ArrayBuffer)
    return new Uint8Array(t);
  throw new O("invalid-input", E("Give the STEP file to import."));
};
function uu(e, t, n = 0, r = {}) {
  const o = performance.now();
  return { ...t.operation === "measure" ? { operation: "measure", ...e.measure(t.document, t.bodies, r) } : t.operation === "feature-display" ? { operation: "feature-display", ...e.featureDisplays(t.document, t.bodies, r) } : t.operation === "edge-names" ? { operation: "edge-names", ...e.edgeNames(t.document, t.bodies, r) } : t.operation === "flat-pattern" ? { operation: "flat-pattern", ...e.flatPatterns(t.document, t.bodies, t.flat ?? {}, r) } : t.operation === "edges" ? { operation: "edges", ...e.edges(t.document, t.bodies, r) } : t.operation === "drawing" ? { operation: "drawing", ...e.drawing(t.document, t.bodies, r) } : t.operation === "section" ? { operation: "section", ...e.section(t.document, t.bodies, fu(t), r) } : t.operation === "import-step" ? { operation: "import-step", ...e.importStep(ls(t), t.step.name, r) } : t.operation === "faces" ? { operation: "faces", ...e.faces(t.document, t.bodies, r, t.faceMesh === !0) } : t.operation === "step-evidence" ? { operation: "step-evidence", ...e.stepEvidence(t.step ? { bytes: ls(t), file: t.step.name } : { doc: t.document, ids: t.bodies }, r) } : { operation: "export-step", ...e.exportStep(t.document, t.bodies, r) }, timing: { loadMs: n, runMs: performance.now() - o, memoryBytes: e.kernel.memory().heap } };
}
function bu(e = {}) {
  const { limits: t, ...n } = e, r = { ...t && typeof t.maxMemoryBytes == "number" && typeof t.requestTimeoutMs == "number" ? xl(t) : {}, ...n }, o = () => new Error(E("Request cancelled"));
  return {
    async run(s, i) {
      if (i?.aborted)
        throw o();
      const a = performance.now(), c = await lu(r), f = performance.now();
      if (i?.aborted || (await new Promise((l) => setTimeout(l, 0)), i?.aborted))
        throw o();
      const u = uu(c, s, f - a, { limits: t });
      if (i?.aborted)
        throw o();
      return u;
    }
  };
}
export {
  Zs as CURVED_EDGE_WEIGHT,
  Mn as CrossCheckError,
  kc as EXACT_KERNEL_ID,
  Fc as EXACT_KERNEL_PACKAGE,
  Dc as EXACT_KERNEL_VERSION,
  gu as EXACT_LIMITS_DESKTOP,
  yu as EXACT_LIMITS_NONE,
  yl as EXACT_LIMITS_TABLET,
  O as ExactKernelError,
  ln as ExactLoweringError,
  Df as IGES_ENTITY_NAMES,
  al as MANY_LOOPS,
  Ko as MAX_DRAWING_EDGES,
  Ho as MAX_DRAWING_FACES,
  Fr as MAX_DRAWING_TRIANGLES,
  ut as MAX_EXACT_BODIES,
  mr as MAX_IGES_BODIES,
  Zo as MAX_IGES_ENTITIES,
  pr as MAX_IGES_FACES,
  Yo as MAX_IGES_IMPORT_BYTES,
  es as MAX_IGES_INSTANCES,
  zt as MAX_IGES_POLES,
  yr as MAX_LISTED_EDGES,
  tu as MAX_PICK_TRIANGLES,
  Ro as MAX_POLYHEDRON_FACES,
  Wo as MAX_SECTION_EDGES,
  wf as MAX_SECTION_PLANES,
  eu as MAX_STEP_BYTES,
  Co as MIN_EXACT_SEGMENTS,
  pu as cadScript,
  El as checkExactFeatureCost,
  ni as checkedKernel,
  ql as compareWithMesh,
  si as createBrepCache,
  lu as createExactBackend,
  cu as createExactBackendFromKernel,
  bu as createInThreadExactHost,
  ko as displayMesh,
  bn as displayTessellation,
  li as drawingMeshTolerance,
  mu as evaluateCadScript,
  gf as exactDrawingBody,
  yf as exactDrawingData,
  vl as exactFeatureCost,
  jl as exactFeatureDisplay,
  wl as exactGuardSeconds,
  zc as exactKernelIdentity,
  xl as exactKernelOptions,
  bf as exactSectionData,
  nu as exactTargets,
  un as faceNotes,
  Nt as facewiseMesh,
  ai as featureEdges,
  Vl as guardKernel,
  Bf as igesToStep,
  Zf as importIgesBodies,
  of as importStepBodies,
  nn as isFatalExactError,
  xu as isGuarded,
  is as isIgesFileName,
  Wr as lowerCodeShape,
  eo as lowerDocumentBody,
  Bt as lowerDocumentNode,
  $f as readIges,
  sf as readStoredBody,
  wu as resolveExactLimits,
  Dn as resolveFeatureEdges,
  Ws as revolveProfile,
  uu as runExactRequest,
  xf as sectionEdges,
  ar as sketchProfile,
  as as stepFileEvidence,
  oi as storedBody,
  ul as triangulatePolygon
};
