var Lo = Object.defineProperty;
var zo = (e, t, n) => t in e ? Lo(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var W = (e, t, n) => zo(e, typeof t != "symbol" ? t + "" : t, n);
import { e as co, C as Bo, g as Go, h as jo, t as M, E as Vo, i as Xo, k as Ho, l as Ko, n as It, o as an, q as Wo, r as hn, S as qo, u as Yo, v as Zo, w as Jo, x as Qo, f as ze, y as lo, z as er, A as tr, B as nr, D as or, F as rr, G as sr, H as ir, I as ar, J as cr, K as dn, L as lr, N as uo, O as ur, P as fr, Q as hr, R as fo, T as wt, U as pn, V as dr, W as pr, a as mr, X as mn, Y as gr } from "../geometry.worker-BfOf9C_-.js";
const yr = 1, Dt = 1e-6, vt = (e) => [...e.matchAll(/'((?:[^']|'')*)'/g)].map((t) => t[1].replace(/''/g, "'"));
function wr(e) {
  const t = /HEADER\s*;([\s\S]*?)ENDSEC\s*;/i.exec(e.slice(0, 65536))?.[1] ?? "", n = (c) => new RegExp(`${c}\\s*\\(([\\s\\S]*?)\\)\\s*;`, "i").exec(t)?.[1], r = n("FILE_DESCRIPTION"), o = n("FILE_NAME"), s = n("FILE_SCHEMA"), i = o ? vt(o) : [], a = r ? vt(r) : [], l = (c, h) => h && h.trim() ? { [c]: h.trim().slice(0, 200) } : {}, u = o ? [...o.matchAll(/\(([^()]*)\)/g)].map((c) => c[0]) : [], f = o ? vt(o.replace(/\([^()]*\)/g, "")) : [];
  return {
    schema: s ? vt(s).map((c) => c.trim()).filter(Boolean) : [],
    ...l("description", a[0]),
    ...l("name", i[0]),
    ...l("timestamp", i[1]),
    ...u.length >= 2 ? { ...l("preprocessor", f[2]), ...l("originatingSystem", f[3]) } : {}
  };
}
var _ = class extends Error {
  constructor(t, n, r) {
    super(n, r);
    W(this, "code");
    this.name = "ExactKernelError", this.code = t;
  }
}, ho = class {
  constructor(e) {
    W(this, "id");
    this.id = e;
  }
}, vr = class {
  constructor(e) {
    W(this, "name");
    this.name = e;
  }
}, Er = class {
  constructor(e, t) {
    W(this, "type");
    W(this, "value");
    this.type = e, this.value = t;
  }
}, xr = /^(PRODUCT|PRODUCT_DEFINITION|PRODUCT_DEFINITION_FORMATION|PRODUCT_DEFINITION_FORMATION_WITH_SPECIFIED_SOURCE|PRODUCT_DEFINITION_SHAPE|SHAPE_DEFINITION_REPRESENTATION|NEXT_ASSEMBLY_USAGE_OCCURRENCE|ASSEMBLY_USAGE_OCCURRENCE|PRODUCT_DEFINITION_USAGE|CONTEXT_DEPENDENT_SHAPE_REPRESENTATION|SHAPE_REPRESENTATION_RELATIONSHIP|REPRESENTATION_RELATIONSHIP|CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP|MAPPED_ITEM|REPRESENTATION_MAP|MANIFOLD_SOLID_BREP|BREP_WITH_VOIDS|SHELL_BASED_SURFACE_MODEL|[A-Z_]*REPRESENTATION)$/, gn = ["SHAPE_REPRESENTATION_RELATIONSHIP", "REPRESENTATION_RELATIONSHIP", "CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP"], Mr = /* @__PURE__ */ new Set(["MANIFOLD_SOLID_BREP", "BREP_WITH_VOIDS", "SHELL_BASED_SURFACE_MODEL"]), yn = class {
  constructor(e) {
    W(this, "text");
    W(this, "at", 0);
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
      return this.at += r[0].length, new ho(Number(r[1]));
    }
    if (e === "'") return this.string();
    if (e === ".") {
      const r = this.text.indexOf(".", this.at + 1);
      if (r < 0) throw new SyntaxError("bad enumeration");
      const o = this.text.slice(this.at + 1, r);
      return this.at = r + 1, new vr(o);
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
      return new Er(t[0].toUpperCase(), r.length === 1 ? r[0] : r);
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
      return br(e);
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
function br(e) {
  return e.includes("\\") ? e.replace(/\\X2\\((?:[0-9A-Fa-f]{4})*)\\X0\\/g, (t, n) => String.fromCharCode(...(n.match(/.{4}/g) ?? []).map((r) => parseInt(r, 16)))).replace(/\\X4\\((?:[0-9A-Fa-f]{8})*)\\X0\\/g, (t, n) => String.fromCodePoint(...(n.match(/.{8}/g) ?? []).map((r) => parseInt(r, 16)))).replace(/\\X\\([0-9A-Fa-f]{2})/g, (t, n) => String.fromCharCode(parseInt(n, 16))).replace(/\\S\\(.)/g, (t, n) => String.fromCharCode(n.charCodeAt(0) + 128)).replace(/\\\\/g, "\\") : e;
}
function Sr(e) {
  const t = e.replace(/\/\*[\s\S]*?\*\//g, ""), n = t.search(/\bDATA\s*(\([^)]*\))?\s*;/);
  if (n < 0) throw new SyntaxError("no DATA section");
  const r = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map();
  let s = t.indexOf(";", n) + 1;
  const i = t.length;
  for (; s < i; ) {
    let a = s, l = !1;
    for (; a < i; a++) {
      const y = t.charCodeAt(a);
      if (y === 39) l = !l;
      else if (y === 59 && !l) break;
    }
    const u = t.slice(s, a).trim();
    if (s = a + 1, !u.startsWith("#")) {
      if (/^ENDSEC$/.test(u)) break;
      continue;
    }
    const f = /^#(\d+)\s*=\s*/.exec(u);
    if (!f) continue;
    const c = Number(f[1]), h = u.slice(f[0].length);
    if (h.startsWith("(")) {
      if (!/REPRESENTATION_RELATIONSHIP|REPRESENTATION\s*\(/.test(h)) continue;
      const y = new yn(h);
      y.at = 1;
      const g = /* @__PURE__ */ new Map();
      for (; y.space(), !(h[y.at] === ")" || y.at >= h.length); ) {
        const d = /^[A-Za-z_][A-Za-z0-9_]*/.exec(h.slice(y.at, y.at + 200));
        if (!d) break;
        y.at += d[0].length, y.space(), g.set(d[0].toUpperCase(), y.list());
      }
      o.set(c, g);
      continue;
    }
    const p = /^[A-Za-z_][A-Za-z0-9_]*/.exec(h)?.[0].toUpperCase();
    if (!p || !xr.test(p)) continue;
    const m = new yn(h);
    m.at = p.length, m.space(), r.set(c, { type: p, args: m.list() });
  }
  return { simple: r, complex: o };
}
var Q = (e) => e instanceof ho ? e.id : void 0, We = (e) => typeof e == "string" && e.trim() ? e : void 0;
function Tr(e) {
  const { simple: t, complex: n } = Sr(e), r = (b) => b === void 0 ? void 0 : t.get(b), o = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map(), i = (b, E) => {
    if (!Array.isArray(E)) return;
    const S = /* @__PURE__ */ new Set();
    for (const I of E) {
      const N = Q(I);
      if (N === void 0) continue;
      S.add(N);
      const C = s.get(N);
      C ? C.push(b) : s.set(N, [b]);
    }
    o.set(b, S);
  };
  for (const [b, E] of t) E.type.endsWith("REPRESENTATION") && E.args.length >= 2 && i(b, E.args[1]);
  for (const [b, E] of n) for (const [S, I] of E) if (S.endsWith("REPRESENTATION") && I.length >= 2 && !o.has(b)) {
    const N = /* @__PURE__ */ new Set();
    for (const C of Array.isArray(I[1]) ? I[1] : []) {
      const R = Q(C);
      R !== void 0 && N.add(R);
    }
    o.set(b, N);
  }
  const a = (b) => {
    const E = r(b);
    if (!E || !E.type.includes("PRODUCT_DEFINITION") || E.type.includes("SHAPE")) return null;
    const S = r(Q(E.args[2])), I = r(Q(S?.args[2]));
    return I ? We(I.args[1]) ?? We(I.args[0]) ?? null : null;
  }, l = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map();
  for (const [, b] of t) {
    if (b.type !== "SHAPE_DEFINITION_REPRESENTATION") continue;
    const E = r(Q(b.args[0])), S = Q(b.args[1]);
    if (!E || S === void 0) continue;
    const I = Q(E.args[2]), N = r(I);
    if (!N || !N.type.includes("PRODUCT_DEFINITION") || N.type.includes("SHAPE")) continue;
    E.type === "PRODUCT_DEFINITION_SHAPE" && (l.set(I, S), f.set(S, I));
    const C = a(I);
    C && u.set(S, C);
  }
  for (let b = 0; b < 4; b++) {
    let E = !1;
    for (const [, S] of t) {
      if (!gn.includes(S.type) || S.args.length < 4) continue;
      const I = Q(S.args[2]), N = Q(S.args[3]);
      if (!(I === void 0 || N === void 0))
        for (const [C, R] of [[I, N], [N, I]]) !u.has(C) && u.has(R) && (u.set(C, u.get(R)), E = !0);
    }
    if (!E) break;
  }
  const c = /* @__PURE__ */ new Map();
  for (const [, b] of t) {
    if (b.type !== "CONTEXT_DEPENDENT_SHAPE_REPRESENTATION") continue;
    const E = Q(b.args[0]), S = r(Q(b.args[1])), I = r(Q(S?.args[2]));
    E !== void 0 && I && (I.type.includes("ASSEMBLY_USAGE_OCCURRENCE") || I.type === "PRODUCT_DEFINITION_USAGE") && c.set(E, I);
  }
  const h = /* @__PURE__ */ new Map(), p = (b, E, S) => {
    const I = h.get(b);
    I ? I.push([E, S]) : h.set(b, [[E, S]]);
  };
  for (const [b, E] of n) {
    const S = E.get("REPRESENTATION_RELATIONSHIP"), I = E.get("REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION");
    if (!S || !I) continue;
    const N = Q(S[2]), C = Q(S[3]);
    if (N === void 0 || C === void 0) continue;
    const R = r(Q(I[0]));
    if (R && R.type !== "ITEM_DEFINED_TRANSFORMATION") continue;
    let U = N, A = C;
    const O = c.get(b);
    if (O) {
      const B = Q(O.args[3]), z = Q(O.args[4]);
      (B !== void 0 && l.get(B) === N || z !== void 0 && l.get(z) === C) && ([U, A] = [C, N]);
    }
    const L = O ? { product: a(Q(O.args[4])) ?? u.get(U) ?? null, instance: We(O.args[1]) ?? We(O.args[0]) ?? null } : { product: u.get(U) ?? null, instance: null };
    p(U, A, L);
  }
  const m = new Set(l.values());
  for (const [b, E] of t)
    if (gn.includes(E.type) && E.args.length >= 4) {
      const S = Q(E.args[2]), I = Q(E.args[3]);
      if (S === void 0 || I === void 0) continue;
      m.has(S) && !m.has(I) ? p(I, S, null) : m.has(I) && !m.has(S) ? p(S, I, null) : p(I, S, null);
    } else if (E.type === "MAPPED_ITEM") {
      const S = r(Q(E.args[1])), I = Q(S?.args[1]);
      if (I === void 0) continue;
      for (const [N, C] of o) C.has(b) && p(I, N, { product: u.get(I) ?? null, instance: We(E.args[0]) ?? null });
    }
  const y = /* @__PURE__ */ new Map(), g = (b, E = 0) => {
    const S = y.get(b);
    if (S) return S;
    const I = h.get(b);
    if (E > 32 || !I) return [[{ product: u.get(b) ?? null, instance: null }]];
    const N = [];
    for (const [R, U] of I) for (const A of g(R, E + 1)) N.push([...A, U]);
    const C = N.length ? N : [[{ product: u.get(b) ?? null, instance: null }]];
    return y.set(b, C), C;
  }, d = /* @__PURE__ */ new Map(), w = (b, E = 0) => {
    if (!d.has(b)) {
      d.set(b, !1);
      let S = m.has(b);
      if (!S && E < 32) {
        for (const [I] of h.get(b) ?? []) if (w(I, E + 1)) {
          S = !0;
          break;
        }
      }
      d.set(b, S);
    }
    return d.get(b);
  }, x = [], $ = [], v = [];
  let T = !1;
  for (const [b, E] of t) {
    if (!Mr.has(E.type)) continue;
    const S = s.get(b) ?? [], I = S.filter((O) => w(O)), N = I.length ? I : S;
    let C = "";
    for (const O of N) {
      const L = u.get(O);
      if (L !== void 0) {
        C = L;
        break;
      }
    }
    const R = We(E.args[0]) ?? (C || null), U = /* @__PURE__ */ new Set(), A = [];
    for (const O of N) for (const L of g(O)) {
      const B = L.filter((ne) => ne !== null), z = JSON.stringify(B);
      U.has(z) || (U.add(z), A.push(B));
    }
    A.length || A.push([{ product: C || null, instance: null }]);
    for (const O of A)
      O.length > 1 && (T = !0), x.push(O), $.push(R), v.push(b);
  }
  return { bodies: x, names: $, solids: v, assembly: T };
}
function Ir(e) {
  const t = e.map((o) => [...o]), n = [0, 1, 2, 3].map((o) => [0, 1, 2, 3].map((s) => o === s ? 1 : 0));
  for (let o = 0; o < 100; o++) {
    let s = 0;
    for (let i = 0; i < 4; i++) for (let a = i + 1; a < 4; a++) s += Math.abs(t[i][a]);
    if (s < 1e-300) break;
    for (let i = 0; i < 4; i++) for (let a = i + 1; a < 4; a++) {
      if (Math.abs(t[i][a]) < 1e-300) continue;
      const l = (t[a][a] - t[i][i]) / (2 * t[i][a]), u = Math.sign(l || 1) / (Math.abs(l) + Math.sqrt(l * l + 1)), f = 1 / Math.sqrt(u * u + 1), c = u * f;
      for (let h = 0; h < 4; h++) {
        const p = t[h][i], m = t[h][a];
        t[h][i] = f * p - c * m, t[h][a] = c * p + f * m;
      }
      for (let h = 0; h < 4; h++) {
        const p = t[i][h], m = t[a][h];
        t[i][h] = f * p - c * m, t[a][h] = c * p + f * m;
      }
      for (let h = 0; h < 4; h++) {
        const p = n[h][i], m = n[h][a];
        n[h][i] = f * p - c * m, n[h][a] = c * p + f * m;
      }
    }
  }
  let r = 0;
  for (let o = 1; o < 4; o++) t[o][o] > t[r][r] && (r = o);
  return [n[0][r], n[1][r], n[2][r], n[3][r]];
}
function $r(e, t) {
  const n = e.length, r = [0, 0, 0], o = [0, 0, 0];
  for (let b = 0; b < n; b++) for (let E = 0; E < 3; E++)
    r[E] += e[b][E] / n, o[E] += t[b][E] / n;
  const s = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let b = 0; b < n; b++) for (let E = 0; E < 3; E++) for (let S = 0; S < 3; S++) s[E][S] += (e[b][E] - r[E]) * (t[b][S] - o[S]);
  const [[i, a, l], [u, f, c], [h, p, m]] = s, y = Ir([
    [i + f + m, c - p, h - l, a - u],
    [c - p, i - f - m, a + u, h + l],
    [h - l, a + u, -i + f - m, c + p],
    [a - u, h + l, c + p, -i - f + m]
  ]), g = Math.hypot(...y), [d, w, x, $] = y.map((b) => b / g), v = [
    [1 - 2 * (x * x + $ * $), 2 * (w * x - d * $), 2 * (w * $ + d * x)],
    [2 * (w * x + d * $), 1 - 2 * (w * w + $ * $), 2 * (x * $ - d * w)],
    [2 * (w * $ - d * x), 2 * (x * $ + d * w), 1 - 2 * (w * w + x * x)]
  ], T = po(v, r);
  return { rotation: v, translation: [o[0] - T[0], o[1] - T[1], o[2] - T[2]] };
}
var po = (e, t) => [
  e[0][0] * t[0] + e[0][1] * t[1] + e[0][2] * t[2],
  e[1][0] * t[0] + e[1][1] * t[1] + e[1][2] * t[2],
  e[2][0] * t[0] + e[2][1] * t[1] + e[2][2] * t[2]
], wn = (e, t) => {
  const n = po(e.rotation, t);
  return [n[0] + e.translation[0], n[1] + e.translation[1], n[2] + e.translation[2]];
};
function Ar(e, t) {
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
    const a = [i[0] - n[0], i[1] - n[1], i[2] - n[2]], l = [s[1] * a[2] - s[2] * a[1], s[2] * a[0] - s[0] * a[2], s[0] * a[1] - s[1] * a[0]];
    if (Math.hypot(l[0], l[1], l[2]) / o > 1e-6 * t) return !0;
  }
  return !1;
}
function Nr(e, t, n = 1e-6) {
  if (e.faces !== t.faces || e.edges !== t.edges || e.vertices.length !== t.vertices.length || Math.abs(e.volume - t.volume) > n * Math.max(Math.abs(e.volume), 1)) return null;
  let r = 0;
  for (const c of [...e.vertices, ...t.vertices]) r = Math.max(r, Math.abs(c[0]), Math.abs(c[1]), Math.abs(c[2]));
  r = Math.max(1, r);
  const o = [...e.vertices, e.centroid], s = [...t.vertices, t.centroid];
  if (!Ar(o, r)) return null;
  const i = $r(o, s), a = n * r, l = (c, h) => Math.hypot(c[0] - h[0], c[1] - h[1], c[2] - h[2]);
  if (e.vertices.some((c, h) => l(wn(i, c), t.vertices[h]) > a) || l(wn(i, e.centroid), t.centroid) > a) return null;
  const u = i.rotation;
  let f = 0;
  for (const c of e.inertia) for (const h of c) f = Math.max(f, Math.abs(h));
  for (let c = 0; c < 3; c++) for (let h = 0; h < 3; h++) {
    let p = 0;
    for (let m = 0; m < 3; m++) for (let y = 0; y < 3; y++) p += u[c][m] * e.inertia[m][y] * u[h][y];
    if (Math.abs(p - t.inertia[c][h]) > 1e-5 * Math.max(f, 1e-12)) return null;
  }
  return i;
}
var F = (e) => {
  throw new _("invalid-input", e);
};
function te(e, ...t) {
  for (const n of t) (typeof n != "number" || !Number.isFinite(n)) && F(`${e} must be finite numbers (got ${String(n)}).`);
}
function fe(e, ...t) {
  te(e, ...t);
  for (const n of t) n > 0 || F(`${e} must be positive (got ${n}).`);
}
function Mt(e, t) {
  if (!Array.isArray(t) || t.length !== 3) return F(`${e} must be a 3-vector.`);
  te(e, ...t);
  const n = Math.hypot(t[0], t[1], t[2]);
  return n > 1e-12 || F(`${e} must be a non-zero vector.`), [t[0] / n, t[1] / n, t[2] / n];
}
function _r(e) {
  const t = e.map((r) => [...r]), n = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let r = 0; r < 64 && !(Math.abs(t[0][1]) + Math.abs(t[0][2]) + Math.abs(t[1][2]) < 1e-30); r++)
    for (const [s, i] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(t[s][i]) < 1e-300) continue;
      const a = (t[i][i] - t[s][s]) / (2 * t[s][i]), l = Math.sign(a || 1) / (Math.abs(a) + Math.sqrt(a * a + 1)), u = 1 / Math.sqrt(l * l + 1), f = l * u;
      for (let c = 0; c < 3; c++) {
        const h = t[c][s], p = t[c][i];
        t[c][s] = u * h - f * p, t[c][i] = f * h + u * p;
      }
      for (let c = 0; c < 3; c++) {
        const h = t[s][c], p = t[i][c];
        t[s][c] = u * h - f * p, t[i][c] = f * h + u * p;
      }
      for (let c = 0; c < 3; c++) {
        const h = n[c][s], p = n[c][i];
        n[c][s] = u * h - f * p, n[c][i] = f * h + u * p;
      }
    }
  return { values: [t[0][0], t[1][1], t[2][2]], vectors: [0, 1, 2].map((r) => [n[0][r], n[1][r], n[2][r]]) };
}
function Pr(e, t) {
  const n = new Float64Array(e.length);
  for (let r = 0; r < t.length; r += 3) {
    const o = t[r] * 3, s = t[r + 1] * 3, i = t[r + 2] * 3, a = e[s] - e[o], l = e[s + 1] - e[o + 1], u = e[s + 2] - e[o + 2], f = e[i] - e[o], c = e[i + 1] - e[o + 1], h = e[i + 2] - e[o + 2], p = l * h - u * c, m = u * f - a * h, y = a * c - l * f;
    for (const g of [o, s, i])
      n[g] += p, n[g + 1] += m, n[g + 2] += y;
  }
  for (let r = 0; r < n.length; r += 3) {
    const o = Math.hypot(n[r], n[r + 1], n[r + 2]);
    o > 0 && (n[r] /= o, n[r + 1] /= o, n[r + 2] /= o);
  }
  return n;
}
var ke = (e) => ({ part: e, dispose: () => e.dispose() }), ce = (e, t, n) => ({ sketch: e, outline: t, polygon: n, dispose: () => {
  e.dispose(), t?.dispose();
} }), V = (e) => e?.part ?? F("Not a solid of this kernel."), ee = (e) => e?.sketch ?? F("Not a profile of this kernel."), $t = (e) => e?.outline, vn = (e) => e?.polygon, Me = (e) => [e[0], e[1], e[2]];
function k(e, t) {
  try {
    return t();
  } catch (n) {
    if (n instanceof _) throw n;
    const r = n instanceof Error ? n.message : String(n);
    throw new _("kernel-failure", `SMLib ${e} failed: ${r}`, { cause: n });
  }
}
function Cr(e) {
  return { sm: e, solid: (r, o) => {
    if (!(o instanceof e.Part)) throw new _("kernel-failure", `SMLib ${r} did not produce a solid (got ${o?.constructor?.name ?? typeof o}).`);
    return ke(o);
  }, face: (r, o) => {
    const { faceNormal: s, outermost: i } = Array.isArray(o) ? { faceNormal: o, outermost: !1 } : o, a = Mt("Face normal", s), l = (f) => {
      const c = f.center();
      return c.x * a[0] + c.y * a[1] + c.z * a[2];
    }, u = [...r.faces()].filter((f) => {
      if (!f.isPlanar) return !1;
      const c = f.normalAt();
      return c.x * a[0] + c.y * a[1] + c.z * a[2] > 1 - 1e-9;
    });
    return i && u.length ? u.sort((f, c) => l(c) - l(f))[0] : (u.length !== 1 && F(`Expected exactly one planar face with outward normal [${a.join(", ")}], found ${u.length}.`), u[0]);
  } };
}
var ft = 1e-7, En = 0.1, ie = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], he = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], ae = (e, t) => [e[0] * t, e[1] * t, e[2] * t], oe = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], mo = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], At = (e) => Math.sqrt(oe(e, e)), Ee = (e, t) => At(ie(e, t)), cn = (e) => ae(e, 1 / At(e));
function Or(e, t, n, r) {
  const o = ie(e, t), s = Math.cos(r), i = Math.sin(r);
  return he(t, he(he(ae(o, s), ae(mo(n, o), i)), ae(n, oe(n, o) * (1 - s))));
}
function go(e) {
  let t = 0, n = [0, 0, 0], r = [0, 0, 0];
  for (let o = 0; o < e.length; o++) {
    const s = e[o], i = e[(o + 1) % e.length], a = Ee(s, i);
    t += a, n = he(n, ae(he(s, i), a / 2)), r = he(r, [(s[1] - i[1]) * (s[2] + i[2]), (s[2] - i[2]) * (s[0] + i[0]), (s[0] - i[0]) * (s[1] + i[1])]);
  }
  return { pos: ae(n, 1 / t), axis: cn(r) };
}
function xn(e, t, n) {
  let r = he(e, ie(n.pos, t.pos)), o = t.axis, s = n.axis;
  const i = Math.acos(Math.max(-1, Math.min(1, oe(o, s))));
  if (i <= 1e-4 || i >= Math.PI - 1e-4) return r;
  const a = ie(n.pos, t.pos);
  oe(a, o) < -1e-7 && (o = ae(o, -1)), oe(a, s) < 1e-7 && (s = ae(s, -1));
  const l = mo(o, s), u = he(ae(s, oe(a, o)), ae(o, -oe(a, s))), f = oe(u, o), c = oe(u, s), h = f * c > 0 && Math.abs(f) > 1e-4 && Math.abs(c) > 1e-4 ? -1 : 1, p = Math.acos(Math.max(-1, Math.min(1, oe(o, s) / (At(o) * At(s)))));
  return r = Or(r, n.pos, cn(l), p * h), r;
}
function Rr(e, t, n, r) {
  const o = ie(t, e), s = ie(r, n), i = ie(e, n), a = oe(o, o), l = oe(o, s), u = oe(s, s), f = oe(o, i), c = oe(s, i), h = a * u - l * l;
  if (!(h <= 1e-24 * a * u))
    return { s: (l * c - u * f) / h, t: (a * c - l * f) / h };
}
function Mn(e, t, n) {
  const r = ie(n, t);
  return oe(ie(e, t), r) / oe(r, r);
}
function kr(e, t, n) {
  const r = [1 / 0, 1 / 0, 1 / 0], o = [-1 / 0, -1 / 0, -1 / 0];
  for (const { p: c } of e) for (let h = 0; h < 3; h++)
    r[h] = Math.min(r[h], c[h]), o[h] = Math.max(o[h], c[h]);
  const s = Math.hypot(o[0] - r[0], o[1] - r[1], o[2] - r[2]), i = he(t, ae(cn(ie(n, t)), s)), a = [], l = (c) => c > 0 && c < 1;
  for (const c of e) for (const h of [t, i]) a.push({ vertex: c, p: c.p, d: Ee(h, c.p) });
  for (let c = 0; c < e.length; c++) {
    const h = e[c].p, p = e[(c + 1) % e.length].p;
    for (const m of [t, i]) {
      const y = Mn(m, h, p);
      if (l(y)) {
        const g = he(h, ae(ie(p, h), y));
        a.push({ edge: c, t: y, p: g, d: Ee(m, g) });
      }
    }
  }
  for (const c of e) {
    const h = Mn(c.p, t, i);
    l(h) && a.push({ vertex: c, p: c.p, d: Ee(c.p, he(t, ae(ie(i, t), h))) });
  }
  for (let c = 0; c < e.length; c++) {
    const h = e[c].p, p = e[(c + 1) % e.length].p, m = Rr(t, i, h, p);
    if (!m || !l(m.s) || !l(m.t)) continue;
    const y = he(h, ae(ie(p, h), m.t));
    a.push({ edge: c, t: m.t, p: y, d: Ee(y, he(t, ae(ie(i, t), m.s))) });
  }
  if (!a.length) return;
  const u = Math.min(...a.map((c) => c.d));
  let f;
  for (const c of a) c.d <= u + ft && (!f || Ee(n, c.p) < Ee(n, f.p)) && (f = c);
  return f;
}
function bn(e, t, n, r, o) {
  const s = kr(e, t, n);
  if (!s) return;
  if (s.vertex) return s.vertex;
  const i = s.edge, a = e[i], l = e[(i + 1) % e.length], u = s.t;
  let f;
  if (u < En ? f = a : 1 - u < En && (f = l), f && !r(f)) return f;
  const c = Ee(a.p, l.p);
  if (u * c < ft || (1 - u) * c < ft) return f;
  const h = { id: o(), p: s.p };
  return e.splice(i + 1, 0, h), h;
}
function Dr(e, t = "authored") {
  const n = e.length;
  if (n < 2) return e.map((g) => [...g]);
  if (e.every((g) => g.length === e[0].length)) return t === "closest" ? Fr(e) : e.map((g) => [...g]);
  let r = 0;
  const o = () => r++, s = e.map((g) => g.map((d) => ({ id: o(), p: d }))), i = e.map(go), a = e.reduce((g, d) => g + d.length, 0), l = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Set();
  for (let g = n - 1; g > 0; g--) {
    const d = [...s[g]];
    if (d.length > a) return;
    for (const w of d) {
      const x = xn(w.p, i[g], i[g - 1]);
      if (Ee(x, i[g - 1].pos) <= ft) continue;
      const $ = bn(s[g - 1], i[g - 1].pos, x, (v) => u.has(v.id), o);
      if (!$) return;
      l.set(w.id, $.id), u.add($.id);
    }
  }
  const f = /* @__PURE__ */ new Map();
  for (const [g, d] of l) f.has(d) || f.set(d, g);
  const c = /* @__PURE__ */ new Map(), h = /* @__PURE__ */ new Map();
  for (const g of s[0]) {
    const d = [g.id];
    h.set(g.id, g.id);
    let w = g.id;
    for (; d.length < n && f.has(w) && (w = f.get(w), w !== g.id); )
      d.push(w), h.set(w, g.id);
    c.set(g.id, d);
  }
  const p = s[0].length;
  for (let g = 0; g < n - 1; g++) {
    const d = [...s[g]];
    if (d.length > a || d.length > p) return;
    for (const w of d) {
      const x = h.get(w.id);
      if (x === void 0) return;
      const $ = c.get(x), v = new Set(s[g + 1].map((E) => E.id));
      if ($.some((E) => v.has(E))) continue;
      const T = xn(w.p, i[g], i[g + 1]);
      if (Ee(T, i[g + 1].pos) <= ft) continue;
      const b = bn(s[g + 1], i[g + 1].pos, T, (E) => h.has(E.id), o);
      if (!b) return;
      $.push(b.id), h.set(b.id, x);
    }
  }
  const m = s[0], y = [m.map((g) => g.p)];
  for (let g = 1; g < n; g++) {
    const d = s[g];
    if (d.length !== m.length) return;
    const w = c.get(m[0].id)?.[g], x = c.get(m[1].id)?.[g], $ = d.findIndex((E) => E.id === w), v = d.findIndex((E) => E.id === x);
    if ($ < 0 || v < 0) return;
    const T = d.length, b = ($ + 1) % T === v ? 1 : (v + 1) % T === $ ? -1 : 0;
    if (!b) return;
    y.push(Array.from({ length: T }, (E, S) => d[(($ + b * S) % T + T) % T].p));
  }
  return y;
}
function Fr(e) {
  return wo(e).map((t, n) => yo(e[n], t));
}
var yo = (e, { start: t, forward: n }) => Array.from({ length: e.length }, (r, o) => e[n ? (t + o) % e.length : ((t - o) % e.length + e.length) % e.length]);
function wo(e, t = e.map(go)) {
  const n = t[0], r = [{ start: 0, forward: !0 }];
  let o = e[0], s = n.pos;
  for (let i = 1; i < e.length; i++) {
    const a = e[i], l = a.length;
    let u = t[i].pos;
    const f = ie(u, s);
    u = ie(u, ae(n.axis, oe(f, n.axis)));
    const c = ie(s, u);
    let h = 1 / 0, p = 0, m = !0;
    const y = (d) => {
      let w = 0;
      for (let x = 0; x < l; x++) w += Ee(o[x], he(a[d(x)], c));
      return w;
    };
    for (let d = 0; d < l; d++) {
      const w = y(($) => (d + $) % l);
      w < h && (h = w, p = d, m = !0);
      const x = y(($) => ((d - $) % l + l) % l);
      x < h && (h = x, p = d, m = !1);
    }
    const g = { start: p, forward: m };
    r.push(g), o = yo(a, g), s = u;
  }
  return r;
}
var ln = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], Yt = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Se = (e) => [e.x, e.y, e.z], ht = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return t > 1e-15 ? [e[0] / t, e[1] / t, e[2] / t] : null;
}, Pe = (e, ...t) => {
  const n = [e[0], e[1], e[2]];
  for (const [r, o] of t)
    n[0] += r * o[0], n[1] += r * o[1], n[2] += r * o[2];
  return n;
};
function Ur(e) {
  const t = e.bbox(), n = Math.max(1, t.diagonal), r = 1e-7 * n, o = { min: [1 / 0, 1 / 0, 1 / 0], max: [-1 / 0, -1 / 0, -1 / 0], tol: r };
  for (const s of e.vertices()) be(o, [s.x, s.y, s.z]);
  for (const s of e.edges({ seams: !0 })) Lr(s, o);
  for (const s of e.faces()) jr(s, o);
  return Number.isFinite(o.min[0]) ? { min: o.min, max: o.max } : { min: [t.min.x, t.min.y, t.min.z], max: [t.max.x, t.max.y, t.max.z] };
}
function be(e, t) {
  for (let n = 0; n < 3; n++)
    t[n] < e.min[n] && (e.min[n] = t[n]), t[n] > e.max[n] && (e.max[n] = t[n]);
}
var mt = (e, t) => t.some((n, r) => n < e.min[r] - e.tol || n > e.max[r] + e.tol), vo = (e, t) => t.some((n) => mt(e, [n.x, n.y, n.z]));
function Lr(e, t) {
  be(t, Se(e.start)), be(t, Se(e.end));
  const n = e.geomType;
  if (n === "line" || n === "circle" && zr(e, t)) return;
  let r = null;
  try {
    if (r = e.nurbs(), !vo(t, r.points)) return;
  } catch {
  }
  Sn(n === "bspline" && r ? Gr(r) : { t0: 0, t1: 1, spans: 1, at: (o) => Se(e.pointAt(o)) }, t);
}
function zr(e, t) {
  const n = Se(e.arcCenter), r = ht(Se(e.normal)), o = e.radius;
  if (!r) return !1;
  for (const s of ln) {
    const i = ht(Pe(s, [-Yt(s, r), r]));
    if (i)
      for (const a of [1, -1]) {
        const l = Pe(n, [a * o, i]);
        mt(t, l) && (e.isClosed || e.distanceTo(l) <= t.tol) && be(t, l);
      }
  }
  return !0;
}
function Sn(e, t) {
  const n = Math.min(1024, Math.max(64, 8 * e.spans)), r = (e.t1 - e.t0) / n, o = [], s = (i) => i === n ? e.t1 : e.t0 + i * r;
  for (let i = 0; i <= n; i++) {
    const a = e.at(s(i));
    o.push(a), be(t, a);
  }
  for (let i = 0; i < 3; i++) for (const a of [1, -1]) {
    let l = 0;
    for (let f = 1; f <= n; f++) a * o[f][i] > a * o[l][i] && (l = f);
    Br((f) => {
      const c = e.at(f);
      return be(t, c), a * c[i];
    }, s(Math.max(0, l - 1)), s(Math.min(n, l + 1)));
  }
}
function Br(e, t, n) {
  const r = (Math.sqrt(5) - 1) / 2, o = 1e-12 * Math.max(1, Math.abs(t), Math.abs(n));
  let s = n - r * (n - t), i = t + r * (n - t), a = e(s), l = e(i);
  for (let u = 0; u < 60 && n - t > o; u++)
    a < l ? (t = s, s = i, a = l, i = t + r * (n - t), l = e(i)) : (n = i, i = s, l = a, s = n - r * (n - t), a = e(s));
}
function Gr(e) {
  const t = e.degree, n = e.knots, r = e.points.length - 1, o = e.weights, s = e.points.map((c, h) => {
    const p = o ? o[h] : 1;
    return [c.x * p, c.y * p, c.z * p, p];
  }), i = n[t], a = n[r + 1];
  let l = 0;
  for (let c = t; c <= r; c++) n[c + 1] > n[c] && l++;
  const u = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]), f = (c) => {
    c = Math.min(a, Math.max(i, c));
    let h = t;
    for (; h < r && n[h + 1] <= c; ) h++;
    for (let m = 0; m <= t; m++) for (let y = 0; y < 4; y++) u[m][y] = s[m + h - t][y];
    for (let m = 1; m <= t; m++) for (let y = t; y >= m; y--) {
      const g = n[y + h - t], d = n[y + 1 + h - m] - g, w = d > 0 ? (c - g) / d : 0;
      for (let x = 0; x < 4; x++) u[y][x] = (1 - w) * u[y - 1][x] + w * u[y][x];
    }
    const p = u[t];
    return [p[0] / p[3], p[1] / p[3], p[2] / p[3]];
  };
  return { t0: i, t1: a, spans: Math.max(1, l), at: f };
}
function jr(e, t) {
  const n = e.geomType;
  if (n === "plane" || n === "cylinder" || n === "cone" || n === "extrusion") return;
  const r = (o) => mt(t, o) && e.distanceTo(o) <= t.tol;
  if (n === "sphere") return Vr(e, t, r);
  if (!(n === "torus" && Xr(e, t, r)) && !e.isPlanar) {
    try {
      const o = e.nurbs();
      if (o.degrees[0] === 1 || o.degrees[1] === 1 || !vo(t, o.points.flat())) return;
    } catch {
    }
    Kr(e, t);
  }
}
function Vr(e, t, n) {
  const r = Se(e.axis.origin), o = e.radius;
  for (const s of ln) for (const i of [1, -1]) {
    const a = Pe(r, [i * o, s]);
    n(a) && be(t, a);
  }
}
function Xr(e, t, n) {
  const r = e.axis, o = Se(r.origin), s = ht(Se(r.direction)), i = e.majorRadius, a = e.radius;
  if (!s) return !1;
  for (const l of ln) {
    const u = ht(Pe(l, [-Yt(l, s), s]));
    if (u && Math.abs(Yt(l, s)) < 1 - 1e-12)
      for (const f of [1, -1]) for (const c of [1, -1]) {
        const h = Pe(o, [f * i, u], [c * a, l]);
        n(h) && be(t, h);
      }
    else Hr(o, s, i, a, t, n);
  }
  return !0;
}
function Hr(e, t, n, r, o, s) {
  const i = ht(Math.abs(t[0]) < 0.9 ? Pe([1, 0, 0], [-t[0], t]) : Pe([0, 1, 0], [-t[1], t])), a = [t[1] * i[2] - t[2] * i[1], t[2] * i[0] - t[0] * i[2], t[0] * i[1] - t[1] * i[0]];
  for (const l of [1, -1])
    if (mt(o, Pe(e, [l * r, t])))
      for (let u = 0; u < 72; u++) {
        const f = 2 * Math.PI * u / 72, c = Pe(e, [n * Math.cos(f), i], [n * Math.sin(f), a], [l * r, t]);
        if (s(c)) {
          be(o, c);
          break;
        }
      }
}
function Kr(e, t) {
  const r = [];
  for (let o = 0; o <= 24; o++) for (let s = 0; s <= 24; s++) r.push({ u: o / 24, v: s / 24, p: Se(e.positionAt(o / 24, s / 24)) });
  for (let o = 0; o < 3; o++) for (const s of [1, -1]) {
    const a = r.filter((u) => mt(t, u.p)).sort((u, f) => s * f.p[o] - s * u.p[o]).find((u) => e.distanceTo(u.p) <= t.tol);
    if (!a) continue;
    be(t, a.p);
    const l = Wr(e, a, o, s, 1 / 24);
    e.distanceTo(l) <= t.tol && be(t, l);
  }
}
function Wr(e, t, n, r, o) {
  let { u: s, v: i } = t, a = r * t.p[n], l = t.p;
  for (let u = o; u > 1e-9; u /= 2)
    for (let f = !0, c = 0; f && c < 64; c++) {
      f = !1;
      for (const [h, p] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const m = Math.min(1, Math.max(0, s + h * u)), y = Math.min(1, Math.max(0, i + p * u)), g = Se(e.positionAt(m, y));
        r * g[n] > a && (s = m, i = y, a = r * g[n], l = g, f = !0);
      }
    }
  return l;
}
var Tn = 1024, Re = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], pe = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Nt = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
function Eo(e) {
  const n = 1e-9 * Math.max(1, ...e.flatMap((s) => s.map(Math.abs))), r = qr(e, n);
  if (r.length > Tn) throw new _("unsupported", `Hull of ${r.length} distinct vertices exceeds the exact hull budget (${Tn}).`);
  if (r.length < 4) throw new _("invalid-input", "A hull needs at least four non-coplanar points.");
  const o = Yr(r, n);
  return Zr(r, o, Math.min(n, 1e-9));
}
function qr(e, t) {
  const n = Math.max(t * 4, 1e-300), r = /* @__PURE__ */ new Map(), o = [];
  for (const s of e) {
    const i = s.map((u) => Math.floor(u / n));
    let a = !1;
    for (let u = -1; u <= 1 && !a; u++) for (let f = -1; f <= 1 && !a; f++) for (let c = -1; c <= 1 && !a; c++)
      for (const h of r.get(`${i[0] + u},${i[1] + f},${i[2] + c}`) ?? []) if (Math.hypot(...Re(s, h)) <= t) {
        a = !0;
        break;
      }
    if (a) continue;
    const l = i.join(",");
    (r.get(l) ?? r.set(l, []).get(l)).push(s), o.push(s);
  }
  return o;
}
function In(e, t, n, r) {
  const o = Nt(Re(e[n], e[t]), Re(e[r], e[t])), s = Math.hypot(...o), i = s > 0 ? [o[0] / s, o[1] / s, o[2] / s] : [0, 0, 0], a = [(e[t][0] + e[n][0] + e[r][0]) / 3, (e[t][1] + e[n][1] + e[r][1]) / 3, (e[t][2] + e[n][2] + e[r][2]) / 3];
  return { v: [t, n, r], n: i, d: pe(i, a), area: s / 2, alive: !0 };
}
function Yr(e, t) {
  const n = e.length;
  let r = 0;
  for (let d = 1; d < n; d++) e[d][0] < e[r][0] && (r = d);
  let o = -1, s = -1;
  for (let d = 0; d < n; d++) {
    const w = Math.hypot(...Re(e[d], e[r]));
    w > s && (s = w, o = d);
  }
  let i = -1;
  s = -1;
  const a = Re(e[o], e[r]);
  for (let d = 0; d < n; d++) {
    const w = Math.hypot(...Nt(a, Re(e[d], e[r])));
    w > s && (s = w, i = d);
  }
  if (!(s > t * Math.hypot(...a))) throw new _("invalid-input", "The hull is flat (all points collinear).");
  const l = In(e, r, o, i);
  let u = -1;
  s = -1;
  for (let d = 0; d < n; d++) {
    const w = Math.abs(pe(l.n, e[d]) - l.d);
    w > s && (s = w, u = d);
  }
  if (!(s > t)) throw new _("invalid-input", "The hull is flat (all points coplanar).");
  const f = [], c = /* @__PURE__ */ new Map(), h = (d, w, x) => {
    const $ = In(e, d, w, x), v = f.length;
    return f.push($), c.set(d * n + w, v), c.set(w * n + x, v), c.set(x * n + d, v), v;
  }, p = (d) => {
    const w = f[d];
    w.alive = !1;
    const [x, $, v] = w.v;
    for (const T of [x * n + $, $ * n + v, v * n + x]) c.get(T) === d && c.delete(T);
  };
  pe(l.n, e[u]) - l.d > 0 ? (h(r, i, o), h(r, o, u), h(o, i, u), h(i, r, u)) : (h(r, o, i), h(r, u, o), h(o, u, i), h(i, u, r));
  const m = /* @__PURE__ */ new Set([r, o, i, u]), y = e.reduce((d, w) => [d[0] + w[0] / n, d[1] + w[1] / n, d[2] + w[2] / n], [0, 0, 0]), g = [...e.keys()].filter((d) => !m.has(d)).sort((d, w) => Math.hypot(...Re(e[w], y)) - Math.hypot(...Re(e[d], y)));
  for (const d of g) {
    const w = e[d];
    let x = -1, $ = t;
    for (let E = 0; E < f.length; E++) {
      const S = f[E];
      if (!S.alive) continue;
      const I = pe(S.n, w) - S.d;
      I > $ && ($ = I, x = E);
    }
    if (x < 0) continue;
    const v = /* @__PURE__ */ new Set([x]), T = [x];
    for (; T.length; ) {
      const E = T.pop(), [S, I, N] = f[E].v;
      for (const [C, R] of [[S, I], [I, N], [N, S]]) {
        const U = c.get(R * n + C);
        U === void 0 || v.has(U) || pe(f[U].n, w) - f[U].d > t && (v.add(U), T.push(U));
      }
    }
    const b = [];
    for (const E of v) {
      const [S, I, N] = f[E].v;
      for (const [C, R] of [[S, I], [I, N], [N, S]]) {
        const U = c.get(R * n + C);
        (U === void 0 || !v.has(U)) && b.push([C, R]);
      }
    }
    for (const E of v) p(E);
    for (const [E, S] of b) h(E, S, d);
  }
  return f.filter((d) => d.alive);
}
function Zr(e, t, n) {
  const r = e.length, o = /* @__PURE__ */ new Map();
  t.forEach((h, p) => {
    const [m, y, g] = h.v;
    o.set(m * r + y, p), o.set(y * r + g, p), o.set(g * r + m, p);
  });
  const s = new Array(t.length).fill(-1), i = [], a = [...t.keys()].sort((h, p) => t[p].area - t[h].area);
  for (const h of a) {
    if (s[h] >= 0) continue;
    const { n: p, d: m } = t[h], y = i.length, g = [h];
    s[h] = y;
    for (let w = 0; w < g.length; w++) {
      const [x, $, v] = t[g[w]].v;
      for (const [T, b] of [[x, $], [$, v], [v, x]]) {
        const E = o.get(b * r + T);
        if (E === void 0 || s[E] >= 0) continue;
        const S = t[E];
        pe(S.n, p) < 1 - 1e-6 || S.v.some((I) => Math.abs(pe(p, e[I]) - m) > n) || (s[E] = y, g.push(E));
      }
    }
    const d = g.length > 1 ? Jr(g.map((w) => t[w].v), r) : t[h].v.slice();
    if (d) i.push(d);
    else {
      s[h] = y, i.push(t[h].v.slice());
      for (const w of g.slice(1))
        s[w] = i.length, i.push(t[w].v.slice());
    }
  }
  const l = /* @__PURE__ */ new Map();
  for (const h of i) for (const p of h) l.set(p, (l.get(p) ?? 0) + 1);
  const u = i.map((h) => {
    const p = h.filter((m) => (l.get(m) ?? 0) > 2);
    return p.length >= 3 ? p : h;
  }), f = [...new Set(u.flat())].sort((h, p) => h - p), c = new Map(f.map((h, p) => [h, p]));
  return { points: f.map((h) => e[h]), faces: u.map((h) => h.map((p) => c.get(p))) };
}
function Jr(e, t) {
  const n = /* @__PURE__ */ new Set();
  for (const [i, a, l] of e) for (const [u, f] of [[i, a], [a, l], [l, i]]) n.add(u * t + f);
  const r = /* @__PURE__ */ new Map();
  for (const i of n) {
    const a = Math.floor(i / t), l = i % t;
    if (!n.has(l * t + a)) {
      if (r.has(a)) return null;
      r.set(a, l);
    }
  }
  const o = r.keys().next().value, s = [o];
  for (let i = r.get(o); i !== o; i = r.get(i)) {
    if (i === void 0 || s.length > r.size) return null;
    s.push(i);
  }
  return s.length === r.size ? s : null;
}
function Qr(e, t, n = 1e-9) {
  const r = [];
  for (const o of t) {
    const s = es(e, o);
    if (o.length === 3 || !s) {
      r.push([...o]);
      continue;
    }
    const i = o.reduce((a, l) => a + pe(s, e[l]), 0) / o.length;
    if (o.every((a) => Math.abs(pe(s, e[a]) - i) <= n)) {
      r.push([...o]);
      continue;
    }
    r.push(...ts(e, o, s));
  }
  return r;
}
function es(e, t) {
  const n = [0, 0, 0];
  for (let o = 0; o < t.length; o++) {
    const s = e[t[o]], i = e[t[(o + 1) % t.length]];
    n[0] += (s[1] - i[1]) * (s[2] + i[2]), n[1] += (s[2] - i[2]) * (s[0] + i[0]), n[2] += (s[0] - i[0]) * (s[1] + i[1]);
  }
  const r = Math.hypot(...n);
  return r > 0 ? [n[0] / r, n[1] / r, n[2] / r] : null;
}
function ts(e, t, n) {
  const r = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], o = Nt(n, r), s = Math.hypot(...o), i = [o[0] / s, o[1] / s, o[2] / s], a = Nt(n, i), l = new Map(t.map((m) => [m, [pe(e[m], i), pe(e[m], a)]])), u = (m, y, g) => {
    const [d, w] = l.get(m), [x, $] = l.get(y), [v, T] = l.get(g);
    return (x - d) * (T - w) - ($ - w) * (v - d);
  }, f = (m, y, g, d) => u(y, g, m) >= 0 && u(g, d, m) >= 0 && u(d, y, m) >= 0, c = [...t], h = [];
  let p = 0;
  for (; c.length > 3 && p++ < 10 * t.length * t.length; ) {
    let m = !1;
    for (let y = 0; y < c.length; y++) {
      const g = c[(y + c.length - 1) % c.length], d = c[y], w = c[(y + 1) % c.length];
      if (!(u(g, d, w) <= 0) && !c.some((x) => x !== g && x !== d && x !== w && f(x, g, d, w))) {
        h.push([g, d, w]), c.splice(y, 1), m = !0;
        break;
      }
    }
    if (!m) break;
  }
  if (c.length > 3)
    for (let m = 1; m + 1 < c.length; m++) h.push([c[0], c[m], c[m + 1]]);
  else h.push(c);
  return h;
}
function ns(e, t) {
  const n = Math.max(1, ...e.flatMap((o) => o.map(Math.abs))), r = 1e-9 * n;
  for (const o of t) {
    const s = [0, 0, 0];
    for (let u = 0; u < o.length; u++) {
      const f = e[o[u]], c = e[o[(u + 1) % o.length]];
      s[0] += (f[1] - c[1]) * (f[2] + c[2]), s[1] += (f[2] - c[2]) * (f[0] + c[0]), s[2] += (f[0] - c[0]) * (f[1] + c[1]);
    }
    const i = Math.hypot(...s);
    if (!(i > 0)) return !1;
    const a = [s[0] / i, s[1] / i, s[2] / i], l = pe(a, e[o[0]]);
    if (o.some((u) => Math.abs(pe(a, e[u]) - l) > r) || e.some((u) => pe(a, u) - l > r)) return !1;
  }
  return !0;
}
function os(e) {
  const t = e.length;
  if (t < 4) return null;
  let n = 1;
  for (const o of e) n = Math.max(n, Math.abs(o[0]), Math.abs(o[1]));
  const r = rs(e, 1e-9 * n);
  for (let o = 0; o < t; o++) {
    for (let s = o + 2; s < t; s++) {
      const i = o === 0 && s === t - 1 ? null : r.edgesCross(o, s);
      if (i) return { edges: [o, s], at: i };
    }
    for (let s = 0; s < t; s++) if (r.passesThrough(o, s)) return { edges: [o, (s - 1 + t) % t], at: [e[s][0], e[s][1]] };
  }
  return null;
}
function rs(e, t) {
  const n = e.length, r = (a) => e[(a % n + n) % n], o = (a, l, u) => {
    const f = Math.hypot(l[0] - a[0], l[1] - a[1]), c = f <= t ? 0 : ((l[0] - a[0]) * (u[1] - a[1]) - (l[1] - a[1]) * (u[0] - a[0])) / f;
    return Math.abs(c) <= t ? 0 : Math.sign(c);
  }, s = (a, l, u) => {
    const f = Math.hypot(l[0] - a[0], l[1] - a[1]), c = ((u[0] - a[0]) * (l[0] - a[0]) + (u[1] - a[1]) * (l[1] - a[1])) / f;
    return c > t && c < f - t;
  }, i = (a, l, u, f) => {
    for (let c = 1; c < n; c++) {
      const h = o(a, l, r(u + f * c));
      if (h) return h;
    }
    return 0;
  };
  return {
    /** Where edges i and j cross in their interiors, or null. */
    edgesCross(a, l) {
      const u = r(a), f = r(a + 1), c = r(l), h = r(l + 1);
      if (o(u, f, c) * o(u, f, h) >= 0 || o(c, h, u) * o(c, h, f) >= 0) return null;
      const p = (f[0] - u[0]) * (h[1] - c[1]) - (f[1] - u[1]) * (h[0] - c[0]), m = ((c[0] - u[0]) * (h[1] - c[1]) - (c[1] - u[1]) * (h[0] - c[0])) / p;
      return [u[0] + m * (f[0] - u[0]), u[1] + m * (f[1] - u[1])];
    },
    /** Whether vertex k lies inside edge i and the outline passes there from one side to the other. */
    passesThrough(a, l) {
      if (l === a || l === (a + 1) % n) return !1;
      const u = r(a), f = r(a + 1), c = r(l);
      return o(u, f, c) !== 0 || !s(u, f, c) ? !1 : i(u, f, l, -1) * i(u, f, l, 1) < 0;
    }
  };
}
var me = (e) => [e[0], e[1], 0];
function ss(e, t, n) {
  let r = t;
  const o = [], s = (i, a) => ((!Array.isArray(a) || a.length !== 2) && F(`${i} must be a 2D point.`), te(i, a[0], a[1]), a);
  for (const i of n) {
    const a = i.kind === "spline" ? s("Spline point", i.through.at(-1) ?? F("A spline needs at least one point.")) : s("Path point", i.to);
    i.kind === "line" ? o.push(e.Line(me(r), me(a))) : i.kind === "arc" ? o.push(e.ThreePointArc(me(r), me(s("Arc point", i.via)), me(a))) : i.kind === "radiusArc" ? (te("Arc radius", i.radius), o.push(e.RadiusArc(me(r), me(a), i.radius))) : i.kind === "sagittaArc" ? (te("Arc sagitta", i.sagitta), o.push(e.SagittaArc(me(r), me(a), i.sagitta))) : i.kind === "spline" ? o.push(e.Spline(me(r), ...i.through.map((l) => me(s("Spline point", l))))) : F(`Unknown path segment kind '${i.kind}'.`), r = a;
  }
  return Math.hypot(r[0] - t[0], r[1] - t[1]) > 1e-9 && o.push(e.Line(me(r), me(t))), o;
}
function $n(e, t) {
  const n = os(t);
  if (!n) return;
  const [r, o] = n.at.map((s) => +s.toPrecision(6));
  F(`The ${e} crosses itself at (${r}, ${o}), so it bounds no region. Reorder its points so no edges cross, or give each region its own contour.`);
}
function is(e) {
  const t = [];
  for (const n of e) {
    const r = n.pointAt(0), o = n.pointAt(1), i = Math.abs(n.length - Math.hypot(o.x - r.x, o.y - r.y)) <= 1e-9 * Math.max(1, n.length) ? 1 : 32;
    for (let a = 0; a < i; a++) {
      const l = a ? n.pointAt(a / i) : r;
      t.push([l.x, l.y]);
    }
  }
  return t;
}
function as(e) {
  return {
    polygon(t) {
      (!Array.isArray(t) || !t.length) && F("A polygon profile needs at least one contour.");
      for (const n of t) {
        (!Array.isArray(n) || n.length < 3) && F("Each polygon contour needs at least three points.");
        for (const r of n) te("Polygon points", r[0], r[1]);
        $n("polygon contour", n);
      }
      return k("Polygon", () => {
        const n = t.map((o) => e.Polygon(o.map((s) => [s[0], s[1]]))).sort((o, s) => s.area - o.area), r = t.length === 1 ? t[0].filter((o, s, i) => s < i.length - 1 || o[0] !== i[0][0] || o[1] !== i[0][1]) : void 0;
        return ce(n.length === 1 ? n[0] : e.xor(n[0], ...n.slice(1)), void 0, r?.map((o) => [o[0], o[1], 0]));
      });
    },
    circle(t) {
      return fe("Circle radius", t), k("Circle", () => ce(e.Circle(t)));
    },
    rectangle(t, n, r) {
      return fe("Rectangle size", t, n), k("Rectangle", () => ce(r ? e.Rectangle(t, n) : e.Rectangle(t, n, { align: "min" })));
    },
    roundedRectangle(t, n, r) {
      return fe("Rounded rectangle size and radius", t, n, r), r >= Math.min(t, n) / 2 && F("The corner radius must be below half the short side."), k("RoundedRectangle", () => ce(e.RoundedRectangle(t, n, r)));
    },
    path(t, n) {
      return (!Array.isArray(n) || !n.length) && F("A path profile needs at least one segment."), te("Path start", ...Array.isArray(t) ? t : [NaN]), k("path", () => {
        const r = ss(e, t, n), o = is(r);
        $n("path outline", o);
        const s = o.length === r.length ? o.map(([i, a]) => [i, a, 0]) : void 0;
        return ce(e.makeFace(new e.Wire(r)), new e.Wire(r), s);
      });
    },
    text(t, n) {
      (typeof t != "string" || !t.length) && F("Text must be a non-empty string."), fe("Text size", n);
      try {
        return ce(e.Text(t, n));
      } catch (r) {
        if (r instanceof e.FontError) throw new _("unsupported", `Text needs a font, and this package ships none (the upstream default font is left out): ${r.message}`, { cause: r });
        return k("Text", () => {
          throw r;
        });
      }
    },
    union: (t, ...n) => k("fuse (2D)", () => ce(n.length ? e.fuse(ee(t), ...n.map(ee)) : ee(t))),
    subtract: (t, ...n) => k("cut (2D)", () => ce(n.length ? e.cut(ee(t), ...n.map(ee)) : ee(t))),
    intersect: (t, ...n) => k("intersect (2D)", () => ce(n.length ? e.intersect(ee(t), ...n.map(ee)) : ee(t))),
    hull: (...t) => (t.length || F("A hull needs at least one profile."), k("Hull (2D)", () => ce(e.Hull(...t.map(ee))))),
    translate: (t, [n, r]) => (te("Profile offset", n, r), k("translate (2D)", () => ce(ee(t).translate([n, r, 0])))),
    rotate: (t, n) => (te("Profile angle", n), k("rotate (2D)", () => ce(ee(t).rotate(e.Axis.Z, n)))),
    scale: (t, [n, r]) => (te("Profile scale", n, r), (n === 0 || r === 0) && F("A zero profile scale flattens the profile."), k("scale (2D)", () => ce(ee(t).scale([n, r, 1])))),
    offset: (t, n, r) => (te("Profile offset distance", n), k("offset (2D)", () => ce(e.offset(ee(t), n, { corners: r ? "round" : "sharp" })))),
    bounds: (t) => {
      const n = ee(t).bbox();
      return { min: [n.min.x, n.min.y], max: [n.max.x, n.max.y] };
    },
    area: (t) => k("area (2D)", () => ee(t).area)
  };
}
var _e = (e) => [e.x, e.y, e.z], An = (e) => e._identity(), Nn = 48;
function cs(e) {
  const t = e.degree, n = e.knots, r = e.points.length - 1, o = e.weights, s = e.points.map((u, f) => {
    const c = o ? o[f] : 1;
    return [u.x * c, u.y * c, u.z * c, c];
  }), i = n[t], a = n[r + 1], l = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]);
  return (u) => {
    const f = Math.min(a, Math.max(i, i + u * (a - i)));
    let c = t;
    for (; c < r && n[c + 1] <= f; ) c++;
    for (let p = 0; p <= t; p++) for (let m = 0; m < 4; m++) l[p][m] = s[p + c - t][m];
    for (let p = 1; p <= t; p++) for (let m = t; m >= p; m--) {
      const y = n[m + c - t], g = n[m + 1 + c - p] - y, d = g > 0 ? (f - y) / g : 0;
      for (let w = 0; w < 4; w++) l[m][w] = (1 - d) * l[m - 1][w] + d * l[m][w];
    }
    const h = l[t];
    return [h[0] / h[3], h[1] / h[3], h[2] / h[3]];
  };
}
function ls(e, t) {
  const n = _e(e.start), r = _e(e.end);
  if (t === "line") return [n, r];
  let o = (a) => _e(e.pointAt(a)), s = 16;
  if (t === "circle") {
    const a = e.length / (2 * Math.PI * Math.max(e.radius, 1e-12));
    s = Math.max(4, Math.min(Nn, Math.ceil(48 * a)));
  } else if (t === "bspline")
    try {
      const a = e.nurbs(), l = cs(a), u = l(0), f = (c, h) => Math.hypot(c[0] - h[0], c[1] - h[1], c[2] - h[2]);
      o = f(u, n) <= f(u, r) ? l : (c) => l(1 - c), s = Math.max(8, Math.min(Nn, 4 * (a.points.length - a.degree)));
    } catch {
    }
  const i = [n];
  for (let a = 1; a < s; a++) i.push(o(a / s));
  return i.push(r), i;
}
function us(e) {
  const t = [...e.faces()], n = /* @__PURE__ */ new Map(), r = t.map((s, i) => {
    n.set(An(s), i);
    const a = s.geomType, l = s.interiorPoint(), u = { index: i, name: s.name, surface: a, area: s.area, point: _e(l), normal: _e(s.normalAt(l)) };
    if (a === "cylinder" || a === "cone" || a === "sphere" || a === "torus") {
      const f = s.axis;
      return { ...u, radius: s.radius, axis: { origin: _e(f.origin), direction: _e(f.direction) } };
    }
    return u;
  }), o = [...e.edges()].map((s, i) => {
    const a = s.geomType, l = ls(s, a), u = [...s.faces()].map((c) => n.get(An(c))).filter((c) => c !== void 0), f = { index: i, curve: a, faces: u, length: s.length, closed: s.isClosed, points: l };
    return a === "circle" ? { ...f, radius: s.radius, center: _e(s.arcCenter), axis: _e(s.normal) } : f;
  });
  return { faces: r, edges: o };
}
function fs(e, t) {
  const n = [...e.faces()];
  if (t.length !== n.length) throw new RangeError(`nameFaces: ${t.length} names for ${n.length} faces.`);
  let r = e;
  return t.forEach((o, s) => {
    o !== null && (r = r.named(o === "" ? null : o, { faces: [n[s]] }));
  }), r;
}
function hs(e, t) {
  const n = [...e.edges()];
  if (!t.length) throw new RangeError("Select at least one edge.");
  if (new Set(t).size !== t.length) throw new RangeError("Each edge may be selected once.");
  return t.map((r) => {
    if (!Number.isInteger(r) || r < 0 || r >= n.length) throw new RangeError(`Edge index ${r} is not an edge of this solid (it has ${n.length}).`);
    return n[r];
  });
}
var ds = 0.01, ps = 10, ms = "MIT AND Apache-2.0", je = 65536, Zt, qe, gs = () => new URL("" + new URL("smlibwasm-Bw7fxXQ_.wasm", import.meta.url).href, import.meta.url);
async function ys(e) {
  if (e.wasmModule) return e.wasmModule;
  if (e.wasmBinary) return e.wasmBinary;
  const t = gs(), n = e.locateFile ? e.locateFile("smlibwasm.wasm", new URL(".", t).href) : t.href, r = !!globalThis.process?.versions?.node;
  if (n.startsWith("file:") || r && !/^[a-z]+:/i.test(n)) {
    const { readFile: s } = await import("../geometry.worker-BfOf9C_-.js").then(function(a) {
      return a._;
    }), { fileURLToPath: i } = await import("../geometry.worker-BfOf9C_-.js").then(function(a) {
      return a._;
    });
    return s(n.startsWith("file:") ? i(n) : n);
  }
  const o = await fetch(n);
  if (!o.ok) throw new Error(`fetching ${n}: ${o.status} ${o.statusText}`);
  return new Uint8Array(await o.arrayBuffer());
}
var $e = { module: "a", name: "D" };
function ws(e, t, n) {
  const r = Math.floor(t / je);
  return (o, s) => {
    let i;
    const a = o[$e.module], l = a?.[$e.name];
    return a && typeof l == "function" && (a[$e.name] = (u) => {
      i = u >>> 0;
      try {
        return l(u);
      } finally {
        i = void 0;
      }
    }), (async () => {
      if (!a || typeof l != "function") throw new Error(`the loader has no heap-resize import ${$e.module}.${$e.name} to hold the memory ceiling with`);
      const u = await ys(e), f = u instanceof WebAssembly.Module ? u : await WebAssembly.compile(u);
      if (!WebAssembly.Module.imports(f).some((m) => m.module === $e.module && m.name === $e.name && m.kind === "function"))
        throw new Error(`the module imports no function ${$e.module}.${$e.name}: it is not the pinned smlibwasm build`);
      const c = await WebAssembly.instantiate(f, o), h = Object.values(c.exports).find((m) => m instanceof WebAssembly.Memory);
      if (!h) throw new Error("the module exports no memory");
      if (h.buffer.byteLength > r * je) throw new Error(`the memory ceiling ${t} bytes is below the module's initial ${h.buffer.byteLength} bytes`);
      const p = h.grow.bind(h);
      Object.defineProperty(h, "grow", {
        configurable: !0,
        value: (m) => {
          const y = h.buffer.byteLength / je;
          if (i === void 0 || Math.ceil(i / je) > r || y >= r) throw new RangeError(`WebAssembly memory ceiling of ${r * je} bytes reached`);
          return p(Math.min(m, r - y));
        }
      }), s(c);
    })().catch((u) => n(u instanceof Error ? u : new Error(String(u)))), {};
  };
}
async function vs(e) {
  const { init: t } = await import("./chunk-WNM5TYC5-DPBFlphI.js").then(function(s) {
    return s.c;
  }), { maxMemoryBytes: n, ...r } = e, o = { ...r };
  delete o.guardSeconds;
  try {
    if (n === void 0) return await t(o);
    (!(n > 0) || !Number.isFinite(n)) && F("maxMemoryBytes must be a positive number of bytes.");
    const s = Math.floor(n / je) * je;
    if (qe)
      return s !== qe.bytes && F(`The kernel was loaded with a memory ceiling of ${qe.bytes} bytes; it loads once per process or worker.`), await qe.loaded;
    let i = () => {
    };
    const a = new Promise((u, f) => {
      i = f;
    }), l = Promise.race([t({ instantiateWasm: ws(o, n, i) }), a]);
    qe = { bytes: s, loaded: l };
    try {
      const u = await l;
      return Zt = s, u;
    } catch (u) {
      throw qe = void 0, u;
    }
  } catch (s) {
    throw s instanceof _ ? s : new _("invalid-input", `Could not load SMLib: ${s instanceof Error ? s.message : String(s)}`, { cause: s });
  }
}
var _n = (e) => {
  const t = e.tolerance ?? ds, n = e.angleDeg ?? ps;
  return fe("Tessellation tolerance and angle", t, n), { tolerance: t, angle: n };
};
function Es({ sm: e, solid: t }) {
  return {
    box(n) {
      return fe("Box size", ...n), k("Box", () => t("Box", e.Box(n[0], n[1], n[2])));
    },
    cylinder(n, r) {
      return fe("Cylinder radius and height", n, r), k("Cylinder", () => t("Cylinder", e.Cylinder(n, r)));
    },
    cone(n, r, o) {
      return te("Cone radii", n, r), fe("Cone height", o), (n < 0 || r < 0 || !(n > 0 || r > 0)) && F("Cone radii must be non-negative and not both zero."), k("Cone", () => t("Cone", n === r ? e.Cylinder(n, o) : e.Cone(n, r, o)));
    },
    sphere(n) {
      return fe("Sphere radius", n), k("Sphere", () => t("Sphere", e.Sphere(n)));
    },
    torus(n, r) {
      return fe("Torus radii", n, r), r >= n && F("The tube radius must be smaller than the major radius."), k("Torus", () => t("Torus", e.Torus(n, r)));
    },
    polyhedron(n, r) {
      (!Array.isArray(n) || n.length < 4 || !Array.isArray(r) || r.length < 4) && F("A polyhedron needs at least four points and four faces.");
      for (const o of n) te("Polyhedron points", o[0], o[1], o[2]);
      for (const o of r) (!Array.isArray(o) || o.length < 3 || o.some((s) => !Number.isInteger(s) || s < 0 || s >= n.length)) && F("Polyhedron faces must index at least three existing points.");
      return k("stitch (polyhedron)", () => e.scope(() => {
        const o = Qr(n, r).map((i) => {
          const a = i.map((l) => Me(n[l]));
          return e.makeFace(e.Polyline(...a, a[0]));
        }), s = e.stitch(...o);
        return (!(s instanceof e.Part) || !s.isValid()) && F("The polyhedron faces do not close around a valid solid."), ke(s);
      }));
    }
  };
}
function xo(e, t, n) {
  return (Dr(t, n) ?? F("The loft sections cannot be matched vertex to vertex.")).map((o) => new e.Wire(o.map((s, i) => e.Line(Me(s), Me(o[(i + 1) % o.length])))));
}
var xs = 1e-6, Be = (e) => [e.x, e.y, e.z];
function Ms(e, t) {
  const n = t.map((a, l) => bs(a, l));
  if (n.every((a) => a.every((l) => l.geomType === "line")))
    return xo(e, n.map((a) => a.map((l) => Be(l.start))), "closest");
  if (n.some((a) => a.length !== n[0].length))
    throw new _("unsupported", `Loft pairing 'closest' matches sections with different edge counts (${n.map((a) => a.length).join(", ")}) only when every edge is straight; these have curved edges. Use pairing 'authored', or give the sections equal edge counts.`);
  const r = (a) => a.some((l, u) => {
    const f = a[(u + a.length - 1) % a.length].tangentAt(1), c = l.tangentAt(0);
    return Math.acos(Math.max(-1, Math.min(1, f.x * c.x + f.y * c.y + f.z * c.z))) > xs;
  });
  if (!n.some(r)) return;
  const o = n.map((a) => ({ pos: Ss(a), axis: [0, 0, 1] })), s = wo(n.map((a) => a.map((l) => Be(l.start))), o), i = t.map((a) => !!$t(a.profile));
  return n.map((a, l) => {
    const { start: u, forward: f } = s[l], c = a.length, h = Array.from({ length: c }, (p, m) => f ? a[(u + m) % c] : a[((u - 1 - m) % c + c) % c]);
    return new e.Wire(h.map((p) => {
      const [m, y] = f ? [p.start, p.end] : [p.end, p.start];
      if (p.geomType === "line") return e.Line(Be(m), Be(y));
      if (p.geomType === "circle") return e.ThreePointArc(Be(m), Be(p.pointAt(0.5)), Be(y));
      if (f && i[l]) return p;
      throw new _("unsupported", `Loft pairing 'closest' would run section ${l + 1} ${f ? "from another vertex" : "the other way round"}, and it has a ${p.geomType} edge, which this kernel re-starts only as drawn in a path profile; it re-starts lines and circular arcs. Use pairing 'authored', or draw the section from the vertex and in the direction it pairs with.`);
    }));
  });
}
function bs(e, t) {
  const n = (i) => {
    throw new _("unsupported", `Loft pairing 'closest' needs single-outline sections; section ${t + 1} ${i}. Use pairing 'authored' for it.`);
  };
  let r = $t(e.profile);
  if (!r) {
    const i = [...ee(e.profile).faces()];
    i.length !== 1 && n(`has ${i.length} regions`), [...i[0].innerWires()].length && n("has holes"), r = i[0].outerWire();
  }
  const o = [...r.translate(Me(e.at)).edges()], s = (i, a) => Math.hypot(i.x - a.x, i.y - a.y, i.z - a.z) <= 1e-7;
  for (let i = 0; i < o.length; i++) {
    const a = o[i], l = o[(i + 1) % o.length];
    s(a.end, l.start) || n("is not one closed chain of edges"), a.isClosed && o.length > 1 && n("has a closed edge among others");
  }
  return o;
}
function Ss(e) {
  let n = 0;
  const r = [0, 0, 0];
  for (const o of e) {
    const s = o.length;
    for (let i = 0; i <= 64; i++) {
      const a = (i === 0 || i === 64 ? 1 : i % 2 ? 4 : 2) * s / 192, l = o.pointAt(i / 64);
      r[0] += a * l.x, r[1] += a * l.y, r[2] += a * l.z;
    }
    n += s;
  }
  return [r[0] / n, r[1] / n, r[2] / n];
}
function Ts({ sm: e, solid: t }) {
  return {
    extrude(n, r) {
      return fe("Extrusion height", r), k("extrude", () => t("extrude", e.extrude(ee(n), r)));
    },
    revolve(n, r) {
      return te("Revolution angle", r), (r === 0 || Math.abs(r) > 360) && F("Revolution angle must be in (0, 360] degrees in magnitude."), k("revolve", () => e.scope(() => {
        const o = ee(n).rotate(e.Axis.X, 90), s = e.revolve(o, e.Axis.Z, Math.abs(r));
        return t("revolve", r < 0 ? s.mirror(new e.Plane([0, 0, 0], void 0, [0, 1, 0])) : s);
      }));
    },
    loft(n, r = {}) {
      (!Array.isArray(n) || n.length < 2) && F("A loft needs at least two sections.");
      for (const s of n) te("Loft section position", ...s.at);
      const o = r.pairing ?? "authored";
      return o !== "authored" && o !== "closest" && F(`Unknown loft pairing '${String(o)}' (authored or closest).`), k("loft", () => e.scope(() => {
        const s = !!r.ruled, i = n.map((f) => vn(f.profile)?.length), a = i.some((f) => f !== i[0]);
        if (i.every((f) => f !== void 0) && (a || o === "closest"))
          return t("loft", e.loft(xo(e, n.map((f) => vn(f.profile).map((c) => [c[0] + f.at[0], c[1] + f.at[1], c[2] + f.at[2]])), o), { ruled: s }));
        if (o === "closest") {
          const f = Ms(e, n);
          if (f) return t("loft", e.loft(f, { ruled: s }));
        }
        const u = (n.every((f) => $t(f.profile)) ? n.map((f) => $t(f.profile).translate(Me(f.at))) : void 0) ?? n.map((f) => ee(f.profile).translate(Me(f.at)));
        return t("loft", e.loft(u, { ruled: s }));
      }));
    },
    sweep(n, r) {
      (!Array.isArray(r) || r.length < 2) && F("A sweep rail needs at least two points.");
      for (const o of r) te("Sweep rail points", ...o);
      return k("sweep", () => e.scope(() => {
        const o = r.map(Me), s = o.length === 2 ? e.Line(o[0], o[1]) : e.Polyline(o);
        return t("sweep", e.sweep(ee(n), s));
      }));
    }
  };
}
function Is({ sm: e, solid: t }) {
  return {
    union: (n, ...r) => k("fuse", () => t("fuse", r.length ? e.fuse(V(n), ...r.map(V)) : V(n))),
    subtract: (n, ...r) => k("cut", () => t("cut", r.length ? e.cut(V(n), ...r.map(V)) : V(n))),
    intersect: (n, ...r) => k("intersect", () => t("intersect", r.length ? e.intersect(V(n), ...r.map(V)) : V(n))),
    splitByPlane: (n, r, o) => {
      const s = Mt("Split normal", r);
      return te("Split offset", o), k("split", () => {
        const [i, a] = e.split(V(n), new e.Plane([s[0] * o, s[1] * o, s[2] * o], void 0, s), "both");
        return [t("split", i), t("split", a)];
      });
    },
    translate: (n, r) => (te("Translation", ...r), k("translate", () => ke(V(n).translate(Me(r))))),
    rotate: (n, r, o, s = [0, 0, 0]) => {
      const i = Mt("Rotation axis", r);
      return te("Rotation angle and pivot", o, ...s), k("rotate", () => ke(V(n).rotate(new e.Axis(Me(s), i), o)));
    },
    mirror: (n, r, o = [0, 0, 0]) => {
      const s = Mt("Mirror normal", r);
      return te("Mirror origin", ...o), k("mirror", () => ke(V(n).mirror(new e.Plane(Me(o), void 0, s))));
    },
    scale: (n, r) => (te("Scale factors", ...r), r.some((o) => o === 0) && F("A zero scale factor flattens the solid."), k("scale", () => ke(V(n).scale(Me(r), [0, 0, 0]))))
  };
}
function $s(e) {
  const { sm: t, solid: n, face: r } = e, o = (i, a) => {
    if (a === "all") return i.edges();
    if (a && typeof a == "object" && "edgeIndices" in a) {
      Array.isArray(a.edgeIndices) || F("edgeIndices must be an array of edge indices.");
      try {
        return hs(i, a.edgeIndices);
      } catch (l) {
        throw l instanceof RangeError && F(l.message), l;
      }
    }
    return r(i, a).edges();
  }, s = (i) => Array.isArray(i) && typeof i[0] == "number" || !!i && typeof i == "object" && "faceNormal" in i;
  return {
    fillet: (i, a, l = "all") => (fe("Fillet radius", a), k("fillet", () => n("fillet", t.fillet(o(V(i), l), a)))),
    chamfer: (i, a, l = "all") => (fe("Chamfer distance", a), k("chamfer", () => n("chamfer", t.chamfer(o(V(i), l), a)))),
    topology: (i) => k("topology", () => t.scope(() => us(V(i)))),
    nameFaces: (i, a) => ((!Array.isArray(a) || a.some((l) => l !== null && typeof l != "string")) && F("Face names must be strings or null."), k("named", () => {
      try {
        return n("named", fs(V(i), a));
      } catch (l) {
        throw l instanceof RangeError && F(l.message), l;
      }
    })),
    shell: (i, a, l) => {
      fe("Shell thickness", a);
      const u = l === void 0 ? [] : s(l) ? [l] : [...l];
      return k("shell", () => {
        const f = V(i), c = u.map((h) => r(f, h));
        return n("shell", t.shell(f, -a, c.length ? c : null));
      });
    }
  };
}
function As({ sm: e }) {
  return {
    volume: (t) => k("volume", () => V(t).volume),
    area: (t) => k("area", () => V(t).area),
    // Not SMLib's bbox(): it misses interior extremes of some rotated spheres (see bbox.ts).
    bbox: (t) => k("bbox", () => Ur(V(t))),
    massProperties: (t) => k("massProperties", () => {
      const n = V(t).massProperties(1), r = n.inertia, o = (l, u) => (r[l][u] + r[u][l]) / 2, s = [[r[0][0], o(0, 1), o(0, 2)], [o(0, 1), r[1][1], o(1, 2)], [o(0, 2), o(1, 2), r[2][2]]], { values: i, vectors: a } = _r(s);
      return { volume: n.volume, centroid: [n.center.x, n.center.y, n.center.z], inertia: s, principalMoments: i, principalAxes: a };
    }),
    isValid: (t) => k("isValid", () => V(t).isValid()),
    solidCount: (t) => k("solids", () => e.scope(() => V(t).solids().length)),
    components: (t) => k("solids", () => [...V(t).solids()].map(ke))
  };
}
var Mo = () => {
}, Ns = 1e3, _s = "ISO-10303-21", Ps = /END-ISO-10303-21;\s*$/;
function Cs(e) {
  let t = e.length;
  for (; t > 0 && (e.charCodeAt(t - 1) === 0 || e.charCodeAt(t - 1) === 26); ) t--;
  return e.slice(0, t);
}
function Os(e) {
  if (typeof e == "string") return e;
  if (e instanceof Uint8Array) {
    let t = "";
    for (let n = 0; n < e.length; n += 32768) t += String.fromCharCode(...e.subarray(n, n + 32768));
    return t;
  }
  return F("STEP input must be text or bytes (a Uint8Array).");
}
function Rs(e, t, n) {
  const r = Os(t);
  r.length || F("STEP input must not be empty."), r.replace(/^\uFEFF|^\xEF\xBB\xBF/, "").trimStart().startsWith(_s) || F("This is not a STEP file: it does not start with ISO-10303-21."), Ps.test(Cs(r)) || F("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).");
  const o = [];
  let s;
  e.setWarningHandler((f) => {
    o.push(String(f));
  });
  try {
    s = e.fromStep(r, { strict: !0 });
  } catch (f) {
    const c = f instanceof Error ? f.message : String(f);
    throw f instanceof e.KernelError ? new _("kernel-failure", `SMLib fromStep failed: ${c}`, { cause: f }) : f instanceof e.ModelingError ? new _("unsupported", /holds no B-rep/.test(c) ? "The STEP file holds no solid (no B-rep body)." : `The STEP file cannot be read exactly: ${c.replace(/^import STEP: /, "")}`, { cause: f }) : new _("invalid-input", `The STEP file is malformed: ${c}`, { cause: f });
  } finally {
    e.setWarningHandler(Mo);
  }
  const i = Array.isArray(s) ? [...s] : [s], a = () => i.forEach((f) => f?.dispose?.());
  try {
    if (!i.length) throw new _("unsupported", "The STEP file holds no solid (no B-rep body).");
    if (i.length > n) throw new _("unsupported", `The STEP file holds ${i.length} bodies; at most ${n} can be imported.`);
    const f = (c, h) => c.name ? `body ${h + 1} ('${c.name}')` : `body ${h + 1}`;
    i.forEach((c, h) => {
      if (!(c instanceof e.Part)) {
        const y = c instanceof e.Shell ? "an open surface (a sheet), not a closed solid" : `not a solid (${c?.constructor?.name ?? typeof c})`;
        throw new _("unsupported", `The STEP file's ${f(c, h)} is ${y}.`);
      }
      const p = k("isValid", () => c.isValid()), m = p ? k("volume", () => c.volume) : 0;
      if (!p || !(m > 0)) throw new _("unsupported", `The STEP file's ${f(c, h)} is not a valid closed solid, even after repair.`);
    });
  } catch (f) {
    throw a(), f;
  }
  const l = i.map((f) => {
    const c = f.color;
    return { solid: ke(f), name: typeof f.name == "string" && f.name ? f.name : null, color: c ? [Number(c[0]), Number(c[1]), Number(c[2])] : null, occurrence: null, instanceOf: null, placement: null };
  });
  let u = "unknown";
  try {
    const f = Tr(r);
    f.bodies.length === l.length && f.names.every((c, h) => c === l[h].name) ? (l.forEach((c, h) => {
      c.occurrence = f.bodies[h];
    }), u = f.assembly ? "assembly" : "flat", Us(e, i, f.solids, l, o)) : o.push(`The product structure was not kept: it lists ${f.bodies.length} bodies where the reader built ${l.length}, or names them differently; the bodies are imported without it.`);
  } catch (f) {
    o.push(`The product structure was not kept: ${f instanceof Error ? f.message : String(f)}.`);
  }
  return { bodies: l, notes: o, structure: u };
}
function ks(e, t) {
  const n = () => F(`The placement of STEP body ${t + 1} must be { rotation: 3 rows of 3 numbers, proper and orthonormal, translation: [x, y, z] }.`);
  (!e || typeof e != "object" || !Array.isArray(e.rotation) || e.rotation.length !== 3 || !Array.isArray(e.translation) || e.translation.length !== 3) && n();
  const r = e.rotation;
  (r.some((s) => !Array.isArray(s) || s.length !== 3 || s.some((i) => typeof i != "number" || !Number.isFinite(i))) || e.translation.some((s) => typeof s != "number" || !Number.isFinite(s))) && n();
  for (let s = 0; s < 3; s++) for (let i = 0; i < 3; i++) {
    const a = r[0][s] * r[0][i] + r[1][s] * r[1][i] + r[2][s] * r[2][i];
    Math.abs(a - (s === i ? 1 : 0)) > 1e-9 && n();
  }
  return r[0][0] * (r[1][1] * r[2][2] - r[1][2] * r[2][1]) - r[0][1] * (r[1][0] * r[2][2] - r[1][2] * r[2][0]) + r[0][2] * (r[1][0] * r[2][1] - r[1][1] * r[2][0]) < 0 && n(), e;
}
var Ft = (e) => (Object.is(e, -0) ? 0 : e).toPrecision(17).replace("e", "E"), Ds = (e) => `'${e.replace(/'/g, "''")}'`;
function Fs(e, t, n) {
  const o = k("toStep", () => e.scope(() => {
    const p = /* @__PURE__ */ new Map(), m = t.map(({ part: y, name: g, color: d, solid: w }) => {
      let x = p.get(w);
      if (!x) {
        let $ = g === void 0 ? y : y.named(g);
        d !== void 0 && ($ = $.colored([d[0], d[1], d[2]])), p.set(w, x = $);
      }
      return x;
    });
    return e.toStep(m, { name: n ?? "assembly", assembly: !0 });
  })).split(`
`), s = /^#(\d+)=(.*);$/, i = /* @__PURE__ */ new Map();
  let a = 0;
  o.forEach((p, m) => {
    const y = s.exec(p);
    y && (i.set(Number(y[1]), m), a = Math.max(a, Number(y[1])));
  });
  const l = o.lastIndexOf("ENDSEC;"), u = [], f = [];
  if (o.forEach((p, m) => {
    /^#\d+=ITEM_DEFINED_TRANSFORMATION\(/.test(p) ? u.push(m) : /^#\d+=NEXT_ASSEMBLY_USAGE_OCCURRENCE\(/.test(p) && f.push(m);
  }), u.length !== t.length || f.length !== t.length || l < 0)
    throw new _("kernel-failure", `exportStep: the assembly writer wrote ${u.length} placements for ${t.length} bodies.`);
  const c = [], h = (p) => (c.push(`#${++a}=${p};`), a);
  return t.forEach((p, m) => {
    const y = p.placement;
    if (y) {
      const g = /,#(\d+)\);$/.exec(o[u[m]]), d = g ? i.get(Number(g[1])) : void 0;
      if (d === void 0 || !/^#\d+=AXIS2_PLACEMENT_3D\(/.test(o[d])) throw new _("kernel-failure", "exportStep: unexpected assembly placement.");
      const w = y.rotation, x = y.translation, $ = h(`CARTESIAN_POINT('',(${x.map(Ft).join(",")}))`), v = h(`DIRECTION('',(${[w[0][2], w[1][2], w[2][2]].map(Ft).join(",")}))`), T = h(`DIRECTION('',(${[w[0][0], w[1][0], w[2][0]].map(Ft).join(",")}))`);
      o[d] = o[d].replace(/=AXIS2_PLACEMENT_3D\(.*\);$/, `=AXIS2_PLACEMENT_3D('',#${$},#${v},#${T});`);
    }
    p.name !== void 0 && (o[f[m]] = o[f[m]].replace(/^(#\d+=NEXT_ASSEMBLY_USAGE_OCCURRENCE\('[^']*',)'(?:[^']|'')*'/, (g, d) => d + Ds(p.name)));
  }), o.splice(l, 0, ...c), o.join(`
`);
}
function Us(e, t, n, r, o) {
  const s = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), a = new Set(n.filter((f, c) => n.indexOf(f) !== c)), l = (f) => {
    let c = i.get(f);
    return c || (c = k("massProperties", () => e.scope(() => {
      const h = t[f], p = h.massProperties(1), m = p.inertia;
      return {
        vertices: [...h.vertices()].map((y) => {
          const g = y.point;
          return [g.x, g.y, g.z];
        }),
        edges: h.edges().length,
        faces: h.faces().length,
        volume: p.volume,
        centroid: [p.center.x, p.center.y, p.center.z],
        inertia: [0, 1, 2].map((y) => [0, 1, 2].map((g) => (m[y][g] + m[g][y]) / 2))
      };
    })), i.set(f, c)), c;
  };
  let u = 0;
  n.forEach((f, c) => {
    if (!a.has(f)) return;
    const h = s.get(f);
    if (h === void 0) {
      s.set(f, c);
      return;
    }
    const p = Nr(l(h), l(c));
    p ? (r[c].instanceOf = h, r[c].placement = p) : u++;
  }), u && o.push(`${u} occurrences of repeated parts are not placed copies of their first occurrence on the geometry (mirrored, or read differently); they are imported as bodies of their own.`);
}
var Pn = 1e3;
function Cn(e, t) {
  if (e !== void 0)
    return (typeof e != "string" || !e.length || e.length > Pn || [...e].some((n) => n.charCodeAt(0) < 32 || n.charCodeAt(0) === 127)) && F(`${t} must be a non-empty string of at most ${Pn} characters without control characters.`), e;
}
function Ls(e, t, n) {
  (!n || typeof n != "object") && F("exportStep options must be an object.");
  const r = Cn(n.product, "The STEP product name");
  if (!Array.isArray(t)) {
    const i = V(t);
    return k("toStep", () => e.toStep(i, r === void 0 ? {} : { name: r }));
  }
  const o = t;
  o.length || F("exportStep needs at least one body.");
  const s = o.map((i, a) => {
    (!i || typeof i != "object") && F(`exportStep body ${a + 1} must be { solid, name?, color? }.`);
    const l = V(i.solid), u = Cn(i.name, `The name of STEP body ${a + 1}`), f = i.color;
    f !== void 0 && (!Array.isArray(f) || f.length !== 3 || f.some((h) => typeof h != "number" || !(h >= 0 && h <= 1))) && F(`The colour of STEP body ${a + 1} must be [r, g, b] with each from 0 to 1.`);
    const c = i.placement === void 0 ? void 0 : ks(i.placement, a);
    return { part: l, name: u, color: f, placement: c, solid: i.solid };
  });
  return s.some((i) => i.placement !== void 0) ? Fs(e, s, r) : k("toStep", () => e.scope(() => {
    const i = s.map(({ part: l, name: u, color: f }) => {
      let c = u === void 0 ? l : l.named(u);
      return f !== void 0 && (c = c.colored([f[0], f[1], f[2]])), c;
    }), a = r ?? (s.length === 1 ? s[0].name : void 0);
    return e.toStep(i, a === void 0 ? {} : { name: a });
  }));
}
function zs({ sm: e, solid: t }) {
  return {
    tessellate: (n, r = {}) => {
      const { tolerance: o, angle: s } = _n(r);
      return k("mesh", () => e.scope(() => {
        const i = V(n).mesh(o, s), a = Float64Array.from(i.vertices), l = Uint32Array.from(i.triangles);
        return { positions: a, normals: Pr(a, l), indices: l };
      }));
    },
    exportStl: (n, r = {}) => {
      const { tolerance: o, angle: s } = _n(r);
      return k("toStl", () => e.toStl(V(n), { tolerance: o, angle: s }));
    },
    exportStep: (n, r = {}) => Ls(e, n, r),
    importStep: (n) => ((typeof n != "string" || !n.length) && F("STEP input must be non-empty text."), k("fromStep", () => {
      const r = e.fromStep(n);
      if (Array.isArray(r) && r.length && r.every((o) => o instanceof e.Part)) {
        const o = r;
        return t("fromStep", o.length === 1 ? o[0] : e.fuse(o[0], ...o.slice(1)));
      }
      return t("fromStep", r);
    })),
    importStepBodies: (n, r = {}) => {
      const o = r.maxBodies ?? Ns;
      return (!Number.isInteger(o) || o < 1) && F("maxBodies must be a positive whole number."), Rs(e, n, o);
    }
  };
}
async function Bs(e = {}) {
  const t = await vs(e);
  e.guardSeconds !== void 0 && (e.guardSeconds >= 0 || F("guardSeconds must be 0 or more."), t.setGuardSeconds(e.guardSeconds)), t.setWarningHandler(Mo);
  const n = Cr(t);
  return {
    name: "@classcad/smlibwasm",
    version: t.version,
    licence: ms,
    profile: as(t),
    ...Es(n),
    ...Ts(n),
    ...Is(n),
    ...$s(n),
    ...As(n),
    ...zs(n),
    memory: () => {
      const r = t.memoryUsage();
      return { used: r.used, heap: r.heap, handles: r.handles };
    },
    scope: (r) => t.scope(r),
    setGuardSeconds: (r) => (Number(r) >= 0 || F("The guard must be 0 or more seconds."), t.setGuardSeconds(r)),
    guardSeconds: () => t.GUARD_SECONDS,
    ...Zt !== void 0 ? { maxMemoryBytes: Zt } : {}
  };
}
const Gs = "@crispcad/exact-kernel", js = "0.1.12", Vs = "smlib", Xs = Object.freeze({ id: Vs, package: Gs, version: js }), On = 16, Rn = 2048, re = (e) => {
  throw new _("unsupported", e);
}, He = (e) => {
  throw new _("invalid-input", e);
};
function Ve(e, t) {
  t < On && re(`${e} with ${t} segments is ambiguous for an exact kernel (a polygon or a circle?); use ${On}+ segments for a true circle, or polygon2d/polyhedron for a polygonal shape.`);
}
const Hs = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], Jt = (e, t) => {
  const n = [];
  for (let r = 0; r < 3; r++)
    for (let o = 0; o < 4; o++)
      n.push(e[r * 4] * t[o] + e[r * 4 + 1] * t[4 + o] + e[r * 4 + 2] * t[8 + o] + (o === 3 ? e[r * 4 + 3] : 0));
  return n;
}, Ye = (e, t) => [0, 1, 2].map((n) => e[n * 4] * t[0] + e[n * 4 + 1] * t[1] + e[n * 4 + 2] * t[2] + e[n * 4 + 3]), kn = (e) => [1, 0, 0, e[0], 0, 1, 0, e[1], 0, 0, 1, e[2]], Ks = (e) => [e[0], 0, 0, 0, 0, e[1], 0, 0, 0, 0, e[2], 0];
function bt(e, t) {
  const n = Math.hypot(...e);
  n > 0 || He("Rotation axis must be non-zero.");
  const [r, o, s] = e.map((f) => f / n), i = t * Math.PI / 180, a = Math.cos(i), l = Math.sin(i), u = 1 - a;
  return [u * r * r + a, u * r * o - l * s, u * r * s + l * o, 0, u * r * o + l * s, u * o * o + a, u * o * s - l * r, 0, u * r * s - l * o, u * o * s + l * r, u * s * s + a, 0];
}
const Ws = (e) => Jt(bt([0, 0, 1], e[2]), Jt(bt([0, 1, 0], e[1]), bt([1, 0, 0], e[0])));
function qs(e) {
  const t = Math.hypot(...e);
  t > 0 || He("Mirror normal must be non-zero.");
  const [n, r, o] = e.map((s) => s / t);
  return [1 - 2 * n * n, -2 * n * r, -2 * n * o, 0, -2 * n * r, 1 - 2 * r * r, -2 * r * o, 0, -2 * n * o, -2 * r * o, 1 - 2 * o * o, 0];
}
function Ys(e) {
  const [t, n, r, , o, s, i, , a, l, u] = e, f = Math.max(-1, Math.min(1, (t + s + u - 1) / 2)), c = Math.acos(f);
  if (c < 1e-15)
    return null;
  let h = [l - i, r - a, o - n];
  return Math.hypot(...h) < 1e-9 && (h = [[t + 1, o, a], [n, s + 1, l], [r, i, u + 1]].reduce((m, y) => Math.hypot(...y) > Math.hypot(...m) ? y : m)), { axis: h, degrees: c * 180 / Math.PI };
}
function Zs(e) {
  const t = [0, 1, 2].map((i) => [e[i], e[4 + i], e[8 + i]]), n = t.map((i) => Math.hypot(...i));
  n.some((i) => !(i > 1e-12)) && He("Affine matrix is singular.");
  for (const [i, a] of [[0, 1], [0, 2], [1, 2]]) {
    const l = t[i][0] * t[a][0] + t[i][1] * t[a][1] + t[i][2] * t[a][2];
    Math.abs(l) > 1e-9 * n[i] * n[a] && re("Affine transforms with shear (non-orthogonal columns) have no exact B-rep lowering here.");
  }
  const r = t[0][0] * (t[1][1] * t[2][2] - t[1][2] * t[2][1]) - t[1][0] * (t[0][1] * t[2][2] - t[0][2] * t[2][1]) + t[2][0] * (t[0][1] * t[1][2] - t[0][2] * t[1][1]), o = [n[0], n[1], r < 0 ? -n[2] : n[2]], s = [0, 1, 2].flatMap((i) => [e[i * 4] / o[0], e[i * 4 + 1] / o[1], e[i * 4 + 2] / o[2], 0]);
  return { scale: o, rotation: s, translate: [e[3], e[7], e[11]] };
}
function bo(e, t, n, r) {
  const o = e.map((i, a) => {
    if (!i)
      return 0;
    const l = r[a] - n[a];
    return l < 1e-12 && He("Cannot resize a degenerate shape."), i / l;
  }), s = Math.max(...o) || 1;
  return o.map((i, a) => e[a] ? i : t?.[a] ? s : 1);
}
function Ne(e, t) {
  switch (t.kind) {
    case "empty":
      return null;
    case "polygon":
      return e.profile.polygon(t.contours);
    case "circle":
      return Ve("circle2d", t.segments), e.profile.circle(t.radius);
    case "rectangle":
      return e.profile.rectangle(t.size[0], t.size[1], t.center);
    case "move": {
      const n = Ne(e, t.profile);
      return n && e.profile.translate(n, t.vector);
    }
    case "rotate": {
      const n = Ne(e, t.profile);
      return n && e.profile.rotate(n, t.angle);
    }
    case "scale": {
      const n = Ne(e, t.profile);
      return n && e.profile.scale(n, t.vector);
    }
    case "affine": {
      const n = Ne(e, t.profile);
      if (!n)
        return null;
      const [r, o, s, i, a, l] = t.matrix, u = Math.hypot(r, i), f = Math.hypot(o, a);
      u > 1e-12 && f > 1e-12 || He("2D affine matrix is singular."), Math.abs(r * o + i * a) > 1e-9 * u * f && re("2D affine transforms with shear have no exact lowering here.");
      const c = r * a - o * i;
      return e.profile.translate(e.profile.rotate(e.profile.scale(n, [u, c < 0 ? -f : f]), Math.atan2(i, r) * 180 / Math.PI), [s, l]);
    }
    case "resize": {
      const n = Ne(e, t.profile);
      if (!n)
        return null;
      const r = e.profile.bounds(n), o = bo(t.size, t.auto, r.min, r.max);
      return e.profile.scale(n, [o[0], o[1]]);
    }
    case "offset": {
      t.round && Ve("offset2d", t.segments);
      const n = Ne(e, t.profile);
      return n && e.profile.offset(n, t.distance, t.round);
    }
    case "text":
      return re("text2d needs a font outline path, and the exact kernel package ships no font.");
    case "minkowski":
      return re("minkowski2d has no exact lowering (planar Minkowski sums of curved profiles are not exposed by this kernel adapter).");
    case "union":
    case "subtract":
    case "intersect":
    case "hull": {
      const n = t.profiles.map((s) => Ne(e, s)), r = n.filter((s) => s !== null);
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
      return re(`Profile '${t.kind}' has no exact lowering.`);
  }
}
function Qe(e) {
  switch (e.kind) {
    case "polygon":
      return e.contours.flat();
    case "rectangle": {
      const [t, n] = e.size, r = e.center ? -t / 2 : 0, o = e.center ? -n / 2 : 0;
      return [[r, o], [r + t, o], [r + t, o + n], [r, o + n]];
    }
    case "move":
      return Qe(e.profile).map(([t, n]) => [t + e.vector[0], n + e.vector[1]]);
    case "scale":
      return Qe(e.profile).map(([t, n]) => [t * e.vector[0], n * e.vector[1]]);
    case "rotate": {
      const t = e.angle * Math.PI / 180, n = Math.cos(t), r = Math.sin(t);
      return Qe(e.profile).map(([o, s]) => [n * o - r * s, r * o + n * s]);
    }
    case "affine": {
      const t = e.matrix;
      return Qe(e.profile).map(([n, r]) => [t[0] * n + t[1] * r + t[2], t[3] * n + t[4] * r + t[5]]);
    }
    case "union":
    case "hull":
      return e.profiles.flatMap(Qe);
    case "empty":
      return [];
    default:
      return re(`hull of an extruded '${e.kind}' profile has no exact lowering (only straight-edged profiles).`);
  }
}
function Qt(e, t, n) {
  const r = (o, s) => Qt(s, Jt(t, o), n);
  switch (e.kind) {
    case "empty":
      return;
    case "union":
    case "hull":
      for (const o of e.shapes)
        Qt(o, t, n);
      return;
    case "move":
      return r(kn(e.vector), e.shape);
    case "rotate":
      return r(Ws(e.vector), e.shape);
    case "scale":
      return r(Ks(e.vector), e.shape);
    case "mirror":
      return r(qs(e.vector), e.shape);
    case "axisRotate":
      return r(bt(e.vector, e.angle), e.shape);
    case "affine":
      return r(e.matrix.slice(0, 12), e.shape);
    case "repeat":
      for (let o = 0; o < e.count; o++)
        r(kn(e.step.map((s) => s * o)), e.shape);
      return;
    case "box": {
      const [o, s, i] = e.size.map((a) => a / 2);
      for (const a of [-o, o])
        for (const l of [-s, s])
          for (const u of [-i, i])
            n.points.push(Ye(t, [a, l, u]));
      return;
    }
    case "polyhedron":
      for (const o of e.points)
        n.points.push(Ye(t, o));
      return;
    case "extrude":
      for (const [o, s] of e.points)
        for (const i of [0, e.height])
          n.points.push(Ye(t, [o, s, i]));
      return;
    case "profile-extrude": {
      e.twist !== 0 && re("hull of a twisted extrusion has no exact lowering.");
      for (const [o, s] of Qe(e.profile))
        n.points.push(Ye(t, [o, s, 0])), n.points.push(Ye(t, [o * e.scaleTop[0], s * e.scaleTop[1], e.height]));
      return;
    }
    case "sphere": {
      Ve("sphere", e.segments);
      const o = [0, 1, 2].map((s) => Math.hypot(t[s], t[4 + s], t[8 + s]));
      Math.max(...o) - Math.min(...o) > 1e-12 * Math.max(...o) && re("hull of a non-uniformly scaled sphere (an ellipsoid) has no exact lowering."), n.spheres.push({ centre: Ye(t, [0, 0, 0]), radius: e.radius * o[0] });
      return;
    }
    default:
      re(`hull of '${e.kind}' has no exact lowering (supported: polyhedral solids, or equal spheres at the corners of a box).`);
  }
}
function Js(e, t) {
  const n = { points: [], spheres: [] };
  for (const h of t)
    Qt(h, Hs, n);
  if (n.points.length && n.spheres.length && re("hull mixing spheres and polyhedral solids has no exact lowering."), n.points.length) {
    const h = Eo(n.points);
    return e.polyhedron(h.points, h.faces);
  }
  if (!n.spheres.length)
    return null;
  const r = n.spheres[0].radius;
  n.spheres.some((h) => Math.abs(h.radius - r) > 1e-12 * r) && re("hull of spheres with different radii has no exact lowering.");
  const o = n.spheres.map((h) => h.centre), s = [0, 1, 2].map((h) => Math.min(...o.map((p) => p[h]))), i = [0, 1, 2].map((h) => Math.max(...o.map((p) => p[h]))), a = i.map((h, p) => h - s[p]), l = 1e-9 * Math.max(1, ...a);
  if (a.every((h) => h <= l))
    return e.translate(e.sphere(r), s);
  const u = (h) => [h & 1 ? i[0] : s[0], h & 2 ? i[1] : s[1], h & 4 ? i[2] : s[2]];
  (![0, 1, 2, 3, 4, 5, 6, 7].every((h) => o.some((p) => p.every((m, y) => Math.abs(m - u(h)[y]) <= l))) || a.some((h) => h <= l)) && re("hull of spheres is lowered exactly only when the centres span an axis-aligned box (an all-edge fillet).");
  const c = e.box(a.map((h) => h + 2 * r));
  return e.translate(e.fillet(c, r, "all"), s.map((h, p) => h + a[p] / 2));
}
function So(e, t, n) {
  const r = e.profile.bounds(t), o = r.max[0] <= 0;
  r.min[0] < -1e-8 && !o && He("Revolved profiles must stay on one side of the radial axis.");
  const s = Math.abs(n);
  s > 360 && He("Revolution angle exceeds 360 degrees.");
  let i = e.revolve(o ? e.profile.scale(t, [-1, 1]) : t, n);
  return o && s !== 360 && (i = e.rotate(i, [0, 0, 1], 180)), i;
}
function Qs(e, t, n) {
  const { scale: r, rotation: o, translate: s } = Zs(n);
  let i = r.every((l) => Math.abs(l - 1) < 1e-15) ? t : e.scale(t, r);
  const a = Ys(o);
  return a && (i = e.rotate(i, a.axis, a.degrees)), s.some((l) => l !== 0) ? e.translate(i, s) : i;
}
function un(e, t) {
  const n = (r) => un(e, r);
  switch (t.kind) {
    case "empty":
      return null;
    case "box":
      return e.box(t.size);
    case "cylinder":
      return Ve("cylinder", t.segments), e.cylinder(t.radius, t.height);
    case "frustum":
      return Ve("frustum", t.segments), e.cone(t.bottom, t.top, t.height);
    case "sphere":
      return Ve("sphere", t.segments), e.sphere(t.radius);
    case "extrude":
      return e.extrude(e.profile.polygon([t.points]), t.height);
    case "profile-extrude": {
      t.twist !== 0 && re("Twisted extrusions (extrudeProfile twist) have no exact lowering yet (would need a helical sweep)."), (t.scaleTop[0] !== 1 || t.scaleTop[1] !== 1) && re("Tapered extrusions (extrudeProfile top scale) have no exact lowering yet (would need a ruled loft).");
      const r = Ne(e, t.profile);
      return r && e.extrude(r, t.height);
    }
    case "revolve": {
      if (Ve("revolve", t.segments), t.angle === 0)
        return null;
      const r = Ne(e, t.profile);
      return r && So(e, r, t.angle);
    }
    case "polyhedron": {
      if (t.smooth)
        return ni(e, t.smooth, t.closest);
      if (t.ruled)
        return ti(e, t.closest ?? t.ruled, t.points, t.faces, t.closest ? "closest" : "authored");
      if (t.faces.length > Rn && re(`A polyhedron of ${t.faces.length} faces exceeds the exact faceted-solid budget (${Rn} faces).`), ns(t.points, t.faces)) {
        const r = Eo(t.points);
        return e.polyhedron(r.points, r.faces);
      }
      return e.polyhedron(t.points, t.faces);
    }
    case "union":
    case "subtract":
    case "intersect": {
      const r = (l) => l.kind === "union" ? l.shapes.flatMap(r) : [l], s = (t.kind === "subtract" ? [t.shapes[0], ...t.shapes.slice(1).flatMap(r)] : t.shapes).map(n), i = s.filter((l) => l !== null);
      if (t.kind === "union")
        return i.length ? e.union(i[0], ...i.slice(1)) : null;
      if (t.kind === "intersect")
        return s.some((l) => l === null) || !i.length ? null : e.intersect(i[0], ...i.slice(1));
      if (!s[0])
        return null;
      const a = s.slice(1).filter((l) => l !== null);
      return a.length ? e.subtract(s[0], ...a) : s[0];
    }
    case "hull":
      return Js(e, t.shapes);
    case "minkowski":
      return re("minkowski has no exact lowering (a general Minkowski sum is not a B-rep operation of this adapter; use fillet/offset intent instead).");
    case "move": {
      const r = n(t.shape);
      return r && e.translate(r, t.vector);
    }
    case "rotate": {
      const r = n(t.shape);
      if (!r)
        return null;
      let o = r;
      for (const [s, i] of [[[1, 0, 0], t.vector[0]], [[0, 1, 0], t.vector[1]], [[0, 0, 1], t.vector[2]]])
        i && (o = e.rotate(o, s, i));
      return o;
    }
    case "scale": {
      const r = n(t.shape);
      return r && e.scale(r, t.vector);
    }
    case "mirror": {
      const r = n(t.shape);
      return r && e.mirror(r, t.vector);
    }
    case "axisRotate": {
      const r = n(t.shape);
      return r && (t.angle ? e.rotate(r, t.vector, t.angle) : r);
    }
    case "affine": {
      const r = n(t.shape);
      return r && Qs(e, r, t.matrix.slice(0, 12));
    }
    case "resize": {
      const r = n(t.shape);
      if (!r)
        return null;
      const o = e.bbox(r);
      return e.scale(r, bo(t.vector, t.auto, o.min, o.max));
    }
    case "repeat": {
      const r = t.count >= 1 ? n(t.shape) : null;
      if (!r)
        return null;
      const o = Array.from({ length: t.count }, (s, i) => i === 0 ? r : e.translate(r, t.step.map((a) => a * i)));
      return o.length > 1 ? e.union(o[0], ...o.slice(1)) : o[0];
    }
    default:
      return re(`CAD Script '${t.kind}' has no exact lowering.`);
  }
}
function ei(e, t) {
  let n = 0;
  for (const r of t)
    for (let o = 1; o + 1 < r.length; o++) {
      const s = e[r[0]], i = e[r[o]], a = e[r[o + 1]];
      n += s[0] * (i[1] * a[2] - i[2] * a[1]) - s[1] * (i[0] * a[2] - i[2] * a[0]) + s[2] * (i[0] * a[1] - i[1] * a[0]);
    }
  return n / 6;
}
function ti(e, t, n, r, o = "authored") {
  const s = e.loft(t.map((l) => ({ profile: e.profile.polygon([l.map((u) => [u[0], u[1]])]), at: [0, 0, l[0][2]] })), o === "closest" ? { ruled: !0, pairing: o } : { ruled: !0 }), i = ei(n, r), a = e.volume(s);
  if (!(Math.abs(a - i) <= 1e-7 * Math.abs(i)))
    throw s.dispose(), new _("kernel-failure", `The ruled loft's volume ${a} differs from its faceted volume ${i}; the kernel did not keep the vertex correspondence.`);
  return s;
}
function ni(e, t, n) {
  const r = e.loft((n ?? t).map((i) => ({ profile: e.profile.polygon([i.map((a) => [a[0], a[1]])]), at: [0, 0, i[0][2]] })), n ? { ruled: !1, pairing: "closest" } : { ruled: !1 }), o = Go(jo(t)), s = e.volume(r);
  if (!(Math.abs(s - o) <= 1e-7 * Math.abs(o)))
    throw r.dispose(), new _("kernel-failure", `The smooth loft's volume ${s} differs from the volume ${o} of the surface CAD Script defines; the kernel built another surface.`);
  return r;
}
function Na(e, t) {
  let n;
  try {
    n = co(t).shape;
  } catch (o) {
    throw o instanceof Bo ? new _("invalid-input", `CAD Script: ${o.message}`, { cause: o }) : o;
  }
  const r = e.scope(() => un(e, n));
  if (!r)
    throw new _("invalid-input", "The program produces no solid.");
  if (!(e.volume(r) > 0))
    throw r.dispose(), new _("kernel-failure", "The exact result has no positive volume.");
  return r;
}
const _a = (e) => ({ version: 1, language: "brickwright-cad-script", source: e, parameters: {} }), et = 1048576, To = 4, oi = Object.freeze({ maxFeatureEdges: 400, maxShellFaces: 160, maxMemoryBytes: 512 * et, recycleAboveBytes: 192 * et, requestTimeoutMs: 6e4, maxStepImportBytes: 4 * et }), Pa = Object.freeze({ maxFeatureEdges: 1e3, maxShellFaces: 500, maxMemoryBytes: 2048 * et, recycleAboveBytes: 512 * et, requestTimeoutMs: 12e4, maxStepImportBytes: 16 * et }), Ca = Object.freeze({ maxFeatureEdges: 1 / 0, maxShellFaces: 1 / 0, maxMemoryBytes: 1 / 0, recycleAboveBytes: 1 / 0, requestTimeoutMs: 1 / 0, maxStepImportBytes: 1 / 0 });
function Oa(e, t = oi) {
  const n = { ...t };
  for (const r of Object.keys(t)) {
    const o = e?.[r];
    typeof o == "number" && o > 0 && (n[r] = o);
  }
  return Object.freeze(n);
}
function ri(e) {
  const t = e.requestTimeoutMs;
  return Number.isFinite(t) && t > 0 ? Math.max(1, Math.floor(t / 2e3)) : void 0;
}
function si(e) {
  const t = ri(e);
  return { ...Number.isFinite(e.maxMemoryBytes) && e.maxMemoryBytes > 0 ? { maxMemoryBytes: e.maxMemoryBytes } : {}, ...t !== void 0 ? { guardSeconds: t } : {} };
}
const ii = (e) => {
  const t = e.part;
  return t && typeof t.faces == "function" ? t : void 0;
};
function ai(e, t) {
  const [n, r, o] = t.faceNormal, s = Math.hypot(n, r, o);
  if (!(s > 0))
    return;
  const i = [n / s, r / s, o / s], a = e.filter((u) => {
    if (u.isPlanar === !1 || u.isPlanar === void 0 && u.geomType !== "plane")
      return !1;
    const f = u.normalAt();
    return f.x * i[0] + f.y * i[1] + f.z * i[2] > 1 - 1e-9;
  });
  if (!t.outermost)
    return a.length === 1 ? a[0] : void 0;
  const l = (u) => {
    const f = u.center?.();
    return f ? f.x * i[0] + f.y * i[1] + f.z * i[2] : 0;
  };
  return a.sort((u, f) => l(f) - l(u))[0];
}
function ci(e, t, n = "all") {
  const r = ii(e);
  if (!r)
    return;
  const o = [...r.faces()];
  let s;
  if (t !== "shell" && n !== "all" && "edgeIndices" in n) {
    if (!r.edges)
      return;
    const l = [...r.edges()];
    s = n.edgeIndices.map((u) => l[u]).filter(Boolean);
  } else if (t !== "shell" && n !== "all") {
    const l = ai(o, n);
    if (!l)
      return { edges: 0, curvedEdges: 0, faces: o.length, weightedEdges: 0 };
    s = l.edges();
  } else if (r.edges)
    s = r.edges();
  else {
    const l = /* @__PURE__ */ new Map();
    let u = 0;
    for (const f of o)
      for (const c of f.edges())
        l.set(c._identity?.() ?? String(u++), c);
    s = l.values();
  }
  let i = 0, a = 0;
  for (const l of s)
    i++, l.geomType !== "line" && a++;
  return { edges: i, curvedEdges: a, faces: o.length, weightedEdges: i - a + To * a };
}
function li(e, t, n, r) {
  if (!Number.isFinite(r.maxFeatureEdges) && !Number.isFinite(r.maxShellFaces))
    return;
  const o = ci(e, t, n);
  if (o) {
    if (t === "shell") {
      if (o.faces > r.maxShellFaces)
        throw new _("unsupported", M`Shelling a body with ${o.faces} faces is too much for the exact kernel on this device, which allows ${r.maxShellFaces}. Shell a simpler body, or add the holes after shelling.`);
    } else if (o.weightedEdges > r.maxFeatureEdges) {
      const s = Math.floor(r.maxFeatureEdges / To), i = r.maxFeatureEdges;
      throw new _("unsupported", t === "fillet" ? M`Rounding ${o.edges} edges (${o.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${s} curved or ${i} straight edges per feature. Choose a face with fewer edges.` : M`Beveling ${o.edges} edges (${o.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${s} curved or ${i} straight edges per feature. Choose a face with fewer edges.`);
    }
    return o;
  }
}
const ui = 8, xe = (e, t, n) => (t.x - e.x) * (n.y - e.y) - (t.y - e.y) * (n.x - e.x), st = (e, t) => e.x === t.x && e.y === t.y;
function fi(e, t) {
  let n = 0;
  for (let r = 0, o = t.length - 1; r < t.length; o = r++)
    n += e[2 * t[o]] * e[2 * t[r] + 1] - e[2 * t[r]] * e[2 * t[o] + 1];
  return n / 2;
}
function Dn(e, t, n) {
  let r, o;
  for (const s of t) {
    const i = { i: s, x: e[2 * s], y: e[2 * s + 1], removed: !1 };
    r ? (o.next = i, i.prev = o) : r = i, o = i, n.push(i);
  }
  return o.next = r, r.prev = o, r;
}
function Ut(e, t) {
  const n = e.prev, r = e.next;
  return xe(n, e, r) >= 0 ? xe(e, r, t) > 0 && xe(e, t, n) > 0 : !(xe(e, n, t) > 0 && xe(e, t, r) > 0);
}
function Io(e, t, n, r, o) {
  const s = xe(e, t, r), i = xe(t, n, r), a = xe(n, e, r);
  return o ? s > 0 && i > 0 && a > 0 : s >= 0 && i >= 0 && a >= 0;
}
function hi(e, t, n) {
  const r = { ...e }, o = { ...t }, s = e.next, i = t.prev;
  e.next = t, t.prev = e, r.next = s, s.prev = r, o.next = r, r.prev = o, i.next = o, o.prev = i, n.push(r, o);
}
function di(e, t) {
  let n, r = 1 / 0, o = t;
  do {
    const u = o.next;
    if (o.y <= e.y && e.y < u.y || u.y <= e.y && e.y < o.y) {
      const f = o.y === e.y ? o.x : u.y === e.y ? u.x : o.x + (e.y - o.y) * (u.x - o.x) / (u.y - o.y);
      if (f === e.x)
        return;
      f > e.x && f < r && (r = f, n = o.y === e.y ? o : u.y === e.y ? u : o.x > u.x ? o : u);
    }
    o = u;
  } while (o !== t);
  if (!n)
    return;
  const s = { x: r, y: e.y };
  let i = n, a = -1 / 0, l = 1 / 0;
  if (n.x !== r || n.y !== e.y) {
    a = (n.x - e.x) / Math.hypot(n.x - e.x, n.y - e.y), l = Math.hypot(n.x - e.x, n.y - e.y);
    const [u, f, c] = xe(e, s, n) > 0 ? [e, s, n] : [e, n, s];
    o = t;
    do {
      if (o !== n && !st(o, n) && Io(u, f, c, o, !1) && !(o.x === e.x && o.y === e.y)) {
        const h = Math.hypot(o.x - e.x, o.y - e.y), p = (o.x - e.x) / h;
        (p > a || p === a && h < l) && Ut(o, e) && (i = o, a = p, l = h);
      }
      o = o.next;
    } while (o !== t);
  }
  if (!Ut(i, e)) {
    o = t;
    do {
      if (st(o, i) && Ut(o, e))
        return o;
      o = o.next;
    } while (o !== t);
    return;
  }
  return i;
}
function pi(e, t) {
  if (!t.length || t.some((E) => E.length < 3))
    return null;
  const n = [], r = t.map((E) => fi(e, E));
  if (!(Math.abs(r[0]) > 0))
    return null;
  const o = t.map((E, S) => S === 0 == r[S] > 0 ? E : [...E].reverse()), s = Dn(e, o[0], n), i = o.slice(1).map((E) => {
    const S = Dn(e, E, n);
    let I = S, N = S.next;
    for (; N !== S; )
      (N.x > I.x || N.x === I.x && N.y > I.y) && (I = N), N = N.next;
    return I;
  });
  i.sort((E, S) => S.x - E.x || S.y - E.y);
  for (const E of i) {
    const S = di(E, s);
    if (!S)
      return null;
    hi(S, E, n);
  }
  let a = 1 / 0, l = 1 / 0, u = -1 / 0, f = -1 / 0;
  for (const E of n)
    E.x < a && (a = E.x), E.y < l && (l = E.y), E.x > u && (u = E.x), E.y > f && (f = E.y);
  const c = Math.max(1, Math.min(1024, Math.ceil(Math.sqrt(n.length / 2)))), h = (u - a) / c || 1, p = (f - l) / c || 1, m = (E, S, I) => Math.min(c - 1, Math.max(0, Math.floor((E - S) / I))), y = Array.from({ length: c * c }, () => []);
  for (const E of n)
    y[m(E.y, l, p) * c + m(E.x, a, h)].push(E);
  const g = (E, S) => {
    const I = E.prev, N = E.next, C = xe(I, E, N);
    if (S ? C < 0 : C <= 0)
      return !1;
    const R = m(Math.min(I.x, E.x, N.x), a, h), U = m(Math.max(I.x, E.x, N.x), a, h), A = m(Math.min(I.y, E.y, N.y), l, p), O = m(Math.max(I.y, E.y, N.y), l, p);
    for (let L = A; L <= O; L++)
      for (let B = R; B <= U; B++)
        for (const z of y[L * c + B])
          if (!(z.removed || z === I || z === E || z === N || st(z, I) || st(z, E) || st(z, N)) && Io(I, E, N, z, !1))
            return !1;
    return !0;
  }, d = [];
  let w = s, x = w, $ = !1, v = 0;
  {
    let E = s;
    do
      v++, E = E.next;
    while (E !== s);
  }
  for (; v > 3; ) {
    if (g(w, $)) {
      d.push(w.prev.i, w.i, w.next.i), w.removed = !0, w.prev.next = w.next, w.next.prev = w.prev, v--, w = w.next, x = w, $ = !1;
      continue;
    }
    if (w = w.next, w === x) {
      if ($)
        return null;
      $ = !0;
    }
  }
  if (xe(w.prev, w, w.next) < 0)
    return null;
  d.push(w.prev.i, w.i, w.next.i);
  const T = r.reduce((E, S, I) => E + (I === 0 ? Math.abs(S) : -Math.abs(S)), 0);
  let b = 0;
  for (let E = 0; E < d.length; E += 3) {
    const S = d[E], I = d[E + 1], N = d[E + 2];
    b += ((e[2 * I] - e[2 * S]) * (e[2 * N + 1] - e[2 * S + 1]) - (e[2 * I + 1] - e[2 * S + 1]) * (e[2 * N] - e[2 * S])) / 2;
  }
  return Math.abs(b - T) <= 1e-9 * Math.abs(r[0]) + 1e-12 ? d : null;
}
const $o = (e) => {
  const t = e.part;
  return t && typeof t.faces == "function" ? t : void 0;
};
class dt {
  constructor() {
    W(this, "buckets", /* @__PURE__ */ new Map());
  }
  static hash(t, n, r) {
    return Math.imul(t | 0, 73856093) ^ Math.imul(n | 0, 19349663) ^ Math.imul(r | 0, 83492791) ^ Math.imul(Math.floor(t / 4294967296) | 0, 2654435761);
  }
  get(t, n, r) {
    const o = this.buckets.get(dt.hash(t, n, r));
    if (o) {
      for (let s = 0; s < o.length; s += 4)
        if (o[s] === t && o[s + 1] === n && o[s + 2] === r)
          return o[s + 3];
    }
  }
  set(t, n, r, o) {
    const s = dt.hash(t, n, r), i = this.buckets.get(s);
    i ? i.push(t, n, r, o) : this.buckets.set(s, [t, n, r, o]);
  }
}
const De = (e, t) => e * 67108864 + t, Ot = class Ot {
  constructor() {
    W(this, "positions", []);
    W(this, "cells", new dt());
  }
  add(t, n, r) {
    const o = Ot.Q, s = Math.round(t / o), i = Math.round(n / o), a = Math.round(r / o);
    let l = this.cells.get(s, i, a);
    if (l !== void 0)
      return l;
    const u = t / o - s, f = n / o - i, c = r / o - a, h = Math.abs(u) > 0.4 ? Math.sign(u) : 0, p = Math.abs(f) > 0.4 ? Math.sign(f) : 0, m = Math.abs(c) > 0.4 ? Math.sign(c) : 0;
    if (h || p || m) {
      for (const y of h ? [0, h] : [0])
        for (const g of p ? [0, p] : [0])
          for (const d of m ? [0, m] : [0])
            if (l = this.cells.get(s + y, i + g, a + d), l !== void 0)
              return this.cells.set(s, i, a, l), l;
    }
    return l = this.positions.length / 3, this.positions.push(t, n, r), this.cells.set(s, i, a, l), l;
  }
};
W(Ot, "Q", 1e-6);
let en = Ot;
function mi(e) {
  const t = $o(e);
  if (!t)
    return !1;
  for (const n of t.faces())
    if (n.geomType === "plane" && n.wires().length >= ui)
      return !0;
  return !1;
}
function pt(e, t, n) {
  const r = $o(t);
  if (!r)
    return;
  const o = [...r.faces()], s = new en(), i = [], a = n.faces ? [] : void 0, l = a ? new Map(o.map((d, w) => [d._identity(), w])) : void 0;
  let u = 0;
  const f = (d) => {
    if (a && l)
      for (u = l.get(d._identity()); a.length < i.length / 3; )
        a.push(u);
  }, c = /* @__PURE__ */ new Map(), h = (d) => {
    const w = new Uint32Array(d.vertices.length / 3);
    for (let v = 0; v < w.length; v++)
      w[v] = s.add(d.vertices[3 * v], d.vertices[3 * v + 1], d.vertices[3 * v + 2]);
    const x = /* @__PURE__ */ new Set(), $ = [];
    for (let v = 0; v < d.triangles.length; v += 3) {
      const T = w[d.triangles[v]], b = w[d.triangles[v + 1]], E = w[d.triangles[v + 2]];
      T === b || b === E || E === T || (i.push(T, b, E), x.add(De(T, b)), x.add(De(b, E)), x.add(De(E, T)));
    }
    for (const v of x) {
      const T = Math.floor(v / 67108864), b = v - T * 67108864;
      x.has(De(b, T)) || $.push([T, b]);
    }
    return $;
  }, p = [], m = n.bands !== !1 ? yi(o, n) : /* @__PURE__ */ new Map();
  for (const d of o) {
    if (d.geomType === "plane") {
      p.push(d);
      continue;
    }
    c.set(d._identity(), h(m.get(d._identity()) ?? d.mesh(n.tolerance, n.angleDeg))), f(d);
  }
  const y = m.size;
  let g = 0;
  for (const d of p) {
    const w = vi(d, s, c), x = d.normalAt(), $ = [x.x, x.y, x.z], v = Math.abs($[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], T = Rt(Xe(v, $)), b = Xe($, T);
    let E = null;
    if (w && w.length === d.wires().length) {
      const S = [...new Set(w.flat())], I = new Map(S.map((R, U) => [R, U])), N = new Float64Array(2 * S.length);
      S.forEach((R, U) => {
        const A = s.positions;
        N[2 * U] = A[3 * R] * T[0] + A[3 * R + 1] * T[1] + A[3 * R + 2] * T[2], N[2 * U + 1] = A[3 * R] * b[0] + A[3 * R + 1] * b[1] + A[3 * R + 2] * b[2];
      });
      const C = pi(N, w.map((R) => R.map((U) => I.get(U))));
      C && (E = C.map((R) => S[R]));
    }
    E ? i.push(...E) : (g++, h(d.mesh(n.tolerance, n.angleDeg))), f(d);
  }
  return { positions: s.positions, indices: i, planar: p.length - g, planarFallbacks: g, bands: y, ...a ? { faceOf: a } : {} };
}
const gi = (e, t) => `${Math.round(e.x * 1e6)},${Math.round(e.y * 1e6)},${Math.round(e.z * 1e6)},${Math.round(t * 1e6)}`, Ge = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Ze = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]];
function yi(e, t) {
  const n = /* @__PURE__ */ new Map();
  for (const o of e) {
    const s = o.geomType;
    if (s !== "cylinder" && s !== "cone" && s !== "torus" && s !== "revolution")
      continue;
    const i = [...o.edges()], a = o._identity();
    if (i.length !== 2)
      continue;
    const l = [], u = [], f = [];
    for (const h of i) {
      if (h.geomType !== "circle" || !h.isClosed)
        break;
      const p = [...h.faces()].filter((d) => d._identity() !== a);
      if (p.length !== 1)
        break;
      const m = h.arcCenter, y = h.normal, g = h.radius;
      if (!(g > 0))
        break;
      l.push({ center: [m.x, m.y, m.z], radius: g, normal: Rt([y.x, y.y, y.z]) }), u.push(gi(m, g)), f.push(p[0]);
    }
    if (l.length !== 2 || u[0] === u[1] || Math.abs(Ge(l[0].normal, l[1].normal)) < 1 - 1e-9)
      continue;
    let c;
    try {
      c = [0.5, 0.1, 0.25, 0.4, 0.6, 0.75, 0.9].map((h) => {
        const p = o.positionAt(h, h);
        return [p.x, p.y, p.z];
      });
    } catch {
      continue;
    }
    n.set(a, { face: o, id: a, keys: u, others: f, circles: l, samples: c });
  }
  const r = /* @__PURE__ */ new Map();
  for (; ; ) {
    for (let l = !0; l; ) {
      l = !1;
      for (const [u, f] of n)
        f.others.some((c) => c.geomType !== "plane" && !n.has(c._identity())) && (n.delete(u), l = !0);
    }
    const o = /* @__PURE__ */ new Map(), s = (l) => {
      let u = o.get(l) ?? l;
      for (; u !== (o.get(u) ?? u); )
        u = o.get(u);
      return o.set(l, u), u;
    };
    for (const l of n.values()) {
      const u = s(l.keys[0]), f = s(l.keys[1]);
      u !== f && o.set(u, f);
    }
    const i = /* @__PURE__ */ new Map();
    for (const l of n.values()) {
      const u = s(l.keys[0]), f = i.get(u);
      f ? f.push(l) : i.set(u, [l]);
    }
    const a = [];
    r.clear();
    for (const l of i.values()) {
      const u = wi(l, t);
      if (u)
        for (const [f, c] of u)
          r.set(f, c);
      else
        a.push(...l.map((f) => f.id));
    }
    if (!a.length)
      return r;
    for (const l of a)
      n.delete(l);
  }
}
function wi(e, t) {
  const n = e[0].circles[0].center, r = e[0].circles[0].normal, o = Math.max(1, ...e.flatMap((g) => g.circles.map((d) => d.radius))), s = (g) => {
    const d = Ze(g, n), w = Ge(d, r);
    return [Math.hypot(d[0] - w * r[0], d[1] - w * r[1], d[2] - w * r[2]), w];
  }, i = t.angleDeg * Math.PI / 180, a = /* @__PURE__ */ new Map();
  for (const g of e) {
    for (const L of g.circles) {
      if (Math.abs(Ge(L.normal, r)) < 1 - 1e-9)
        return;
      const B = Ze(L.center, n), z = Ge(B, r);
      if (Math.hypot(B[0] - z * r[0], B[1] - z * r[1], B[2] - z * r[2]) > 1e-7 * o)
        return;
    }
    const [d, w] = [g.circles[0].radius, Ge(Ze(g.circles[0].center, n), r)], [x, $] = [g.circles[1].radius, Ge(Ze(g.circles[1].center, n), r)], v = 1e-6 * o, T = g.samples.map(s), [b, E] = T[0];
    let S;
    const I = x - d, N = $ - w, C = b - d, R = E - w, U = 2 * (I * R - N * C), A = Math.hypot(I, N);
    if (!(A > v))
      return;
    const O = Math.abs(U) / A <= 2 * v;
    if (O || g.face.geomType === "cylinder" || g.face.geomType === "cone") {
      if (!O)
        return;
      for (const [L, B] of T)
        if (Math.abs((L - d) * N - (B - w) * I) / A > v)
          return;
      if (g.face.geomType === "cylinder" && (Math.abs(d - x) > v || Math.abs(g.face.radius - d) > v))
        return;
      S = [[d, w], [x, $]];
    } else {
      const L = I * I + N * N, B = C * C + R * R, z = (R * L - N * B) / U, ne = (I * B - C * L) / U, Ue = d + z, tt = w + ne, Te = Math.hypot(z, ne);
      if (!(Te > v) || !Number.isFinite(Te))
        return;
      for (const [Ie, ye] of T)
        if (Math.abs(Math.hypot(Ie - Ue, ye - tt) - Te) > v)
          return;
      const nt = (Ie, ye) => Math.atan2(ye - tt, Ie - Ue), gt = (Ie) => (Ie % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), Ke = nt(d, w);
      let Le = gt(nt(x, $) - Ke);
      gt(nt(b, E) - Ke) > Le && (Le -= 2 * Math.PI);
      for (const [Ie, ye] of T)
        if ((Le > 0 ? gt(nt(Ie, ye) - Ke) : gt(Ke - nt(Ie, ye))) > Math.abs(Le) + 1e-9)
          return;
      const Uo = Math.min(i, 2 * Math.acos(Math.max(-1, 1 - t.tolerance / Te))), yt = Math.max(1, Math.ceil(Math.abs(Le) / Uo - 1e-9));
      S = Array.from({ length: yt + 1 }, (Ie, ye) => ye === 0 ? [d, w] : ye === yt ? [x, $] : [Ue + Te * Math.cos(Ke + Le * ye / yt), tt + Te * Math.sin(Ke + Le * ye / yt)]);
    }
    if (S.some(([L]) => !(L > v)))
      return;
    a.set(g.id, S);
  }
  const l = [...a.values()].flat().map(([g]) => g), u = Math.max(8, Math.ceil(360 / t.angleDeg - 1e-9), ...l.map((g) => Math.ceil(Math.PI / Math.max(Math.acos(Math.max(-1, 1 - t.tolerance / g)), 1e-9))));
  if (u > 4096)
    return;
  const f = Math.abs(r[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], c = Rt(Xe(f, r)), h = Xe(r, c), p = Array.from({ length: u }, (g, d) => Math.cos(2 * Math.PI * d / u)), m = Array.from({ length: u }, (g, d) => Math.sin(2 * Math.PI * d / u)), y = /* @__PURE__ */ new Map();
  for (const g of e) {
    const d = a.get(g.id), w = new Float64Array(3 * u * d.length);
    d.forEach(([A, O], L) => {
      for (let B = 0; B < u; B++)
        for (let z = 0; z < 3; z++)
          w[3 * (L * u + B) + z] = n[z] + O * r[z] + A * (p[B] * c[z] + m[B] * h[z]);
    });
    const x = Math.floor((d.length - 1) / 2), $ = x * u, v = $ + 1, T = $ + u + 1, b = (A) => [w[3 * A], w[3 * A + 1], w[3 * A + 2]], E = b($), S = b(v), I = b(T), N = [0, 1, 2].map((A) => (E[A] + S[A] + I[A]) / 3);
    let C;
    try {
      C = g.face.normalAt(N);
    } catch {
      return;
    }
    const R = Ge(Xe(Ze(S, E), Ze(I, E)), [C.x, C.y, C.z]);
    if (!R)
      return;
    const U = new Uint32Array(6 * u * (d.length - 1));
    for (let A = 0; A + 1 < d.length; A++)
      for (let O = 0; O < u; O++) {
        const L = A * u + O, B = A * u + (O + 1) % u, z = L + u, ne = B + u;
        U.set(R > 0 ? [L, B, ne, L, ne, z] : [L, ne, B, L, z, ne], 6 * (A * u + O));
      }
    y.set(g.id, { vertices: w, triangles: U });
  }
  return y;
}
const Xe = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Rt = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return e.map((n) => n / t);
};
function vi(e, t, n) {
  const r = e._identity(), o = e.normalAt(), s = /* @__PURE__ */ new Set(), i = t.positions;
  let a;
  const l = /* @__PURE__ */ new Set();
  for (const v of e.edges()) {
    const T = [...v.faces()].filter((E) => E._identity() !== r);
    if (T.length !== 1)
      return;
    const b = T[0];
    if (b.geomType === "plane") {
      if (!(v._isStraight ? v._isStraight() : v.geomType === "line"))
        return;
      const E = v.start, S = v.end, I = t.add(E.x, E.y, E.z), N = t.add(S.x, S.y, S.z);
      a ?? (a = o.x * E.x + o.y * E.y + o.z * E.z), I !== N && s.add(I < N ? `${I},${N}` : `${N},${I}`);
    } else if (l.add(b._identity()), a === void 0) {
      const E = v.start;
      a = o.x * E.x + o.y * E.y + o.z * E.z;
    }
  }
  if (a === void 0)
    return;
  const u = 2e-5 + 1e-9 * Math.abs(a), f = (v) => Math.abs(o.x * i[3 * v] + o.y * i[3 * v + 1] + o.z * i[3 * v + 2] - a) <= u;
  for (const v of l) {
    const T = n.get(v);
    if (!T)
      return;
    for (const [b, E] of T)
      f(b) && f(E) && s.add(b < E ? `${b},${E}` : `${E},${b}`);
  }
  const c = /* @__PURE__ */ new Map();
  for (const v of s) {
    const [T, b] = v.split(",").map(Number);
    for (const [E, S] of [[T, b], [b, T]]) {
      const I = c.get(E);
      I ? I.push(S) : c.set(E, [S]);
    }
  }
  for (const v of c.values())
    if (v.length !== 2)
      return;
  const h = [], p = /* @__PURE__ */ new Set();
  for (const v of c.keys()) {
    if (p.has(v))
      continue;
    const T = [v];
    p.add(v);
    let b = v, E = c.get(v)[0];
    for (; E !== v; ) {
      if (p.has(E))
        return;
      T.push(E), p.add(E);
      const [S, I] = c.get(E), N = S === b ? I : S;
      b = E, E = N;
    }
    if (T.length < 3)
      return;
    h.push(T);
  }
  const m = Math.abs(o.x) < 0.9 ? [1, 0, 0] : [0, 1, 0], y = [o.x, o.y, o.z], g = Rt(Xe(m, y)), d = Xe(y, g), w = (v) => {
    let T = 0;
    for (let b = 0, E = v.length - 1; b < v.length; E = b++) {
      const S = v[E], I = v[b], N = i[3 * S] * g[0] + i[3 * S + 1] * g[1] + i[3 * S + 2] * g[2], C = i[3 * S] * d[0] + i[3 * S + 1] * d[1] + i[3 * S + 2] * d[2], R = i[3 * I] * g[0] + i[3 * I + 1] * g[1] + i[3 * I + 2] * g[2], U = i[3 * I] * d[0] + i[3 * I + 1] * d[1] + i[3 * I + 2] * d[2];
      T += N * U - R * C;
    }
    return Math.abs(T);
  }, x = h.map(w), $ = x.indexOf(Math.max(...x));
  return [h[$], ...h.filter((v, T) => T !== $)];
}
const Lt = (e) => {
  const t = Math.round(e * 1e6) / 1e6;
  return Object.is(t, -0) ? 0 : t;
};
function Fn(e, t) {
  const n = [], r = [], o = new dt(), s = new Uint32Array(e.positions.length / 3);
  for (let a = 0; a < s.length; a++) {
    const l = Math.round(e.positions[3 * a] * 1e6), u = Math.round(e.positions[3 * a + 1] * 1e6), f = Math.round(e.positions[3 * a + 2] * 1e6);
    let c = o.get(l, u, f);
    c === void 0 && (c = n.length / 3, o.set(l, u, f, c), n.push(Lt(e.positions[3 * a]), Lt(e.positions[3 * a + 1]), Lt(e.positions[3 * a + 2]))), s[a] = c;
  }
  const i = /* @__PURE__ */ new Map();
  for (let a = 0; a < e.indices.length; a += 3) {
    const l = s[e.indices[a]], u = s[e.indices[a + 1]], f = s[e.indices[a + 2]];
    if (!(l === u || u === f || f === l)) {
      r.push(l, u, f);
      for (const c of [De(l, u), De(u, f), De(f, l)])
        i.set(c, (i.get(c) ?? 0) + 1);
    }
  }
  for (const [a, l] of i) {
    const u = Math.floor(a / 67108864), f = a - u * 67108864;
    if (l !== 1 || i.get(De(f, u)) !== 1)
      throw new _("kernel-failure", M`${t}: the exact tessellation is not a closed surface, so it cannot be displayed.`);
  }
  if (n.length > Xo || r.length > Ho)
    throw new _("unsupported", M`${t}: the exact display mesh exceeds 250000 vertices or 500000 triangles.`);
  if (r.length < 12)
    throw new _("kernel-failure", M`${t}: the exact result has no displayable solid.`);
  return { positions: n, indices: r };
}
function Ao(e, t, n, r = Vo) {
  if (mi(t))
    for (const o of [!0, !1])
      try {
        const s = pt(e, t, { ...r, bands: o });
        if (!s)
          break;
        if (s.bands && s.planarFallbacks)
          continue;
        return Fn(s, n);
      } catch (s) {
        if (s instanceof _ && s.code === "unsupported")
          throw s;
      }
  return Fn(e.tessellate(t, r), n);
}
function Ei(e, t, n, r = {}) {
  const o = t.nodes[n];
  if (o?.kind !== "exact-feature")
    throw new _("invalid-input", M`${n} is not an exact feature`);
  const s = nn(e, t, n, { local: !0, limits: r.limits, breps: r.breps });
  if (!e.isValid(s))
    throw new _("kernel-failure", M`${o.name}: the exact result is not a valid closed solid.`);
  const i = Ao(e, s, o.name);
  return { display: { sourceKey: Ko(t, n), ...i }, volume: e.volume(s) };
}
const Un = 1e-7, Ln = 1e-6, xi = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, zn = (e, t) => Math.abs(e - t) / Math.max(Math.abs(t), 1e-12), tn = (e) => [e[0], e[1], e[2]], Mi = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function No(e) {
  if (!(e instanceof _))
    return e;
  const t = e.message;
  let n, r;
  return /^This is not a STEP file/.test(t) ? r = M("This is not a STEP file: it does not start with ISO-10303-21.") : /^The STEP file is incomplete/.test(t) ? r = M("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).") : /^STEP input must not be empty/.test(t) ? r = M("The STEP file is empty.") : /^The STEP file holds no solid/.test(t) ? r = M("The STEP file holds no solid (no B-rep body).") : (n = /^The STEP file is malformed: ([\s\S]*)$/.exec(t)) ? r = M`The STEP file is malformed: ${n[1]}` : (n = /^The STEP file cannot be read exactly: ([\s\S]*)$/.exec(t)) ? r = M`The STEP file cannot be read exactly, so nothing was imported: ${n[1]}` : (n = /^The STEP file's (.*) is an open surface \(a sheet\), not a closed solid\.$/.exec(t)) ? r = M`The STEP file's ${n[1]} is an open surface (a sheet), not a closed solid, so nothing was imported.` : (n = /^The STEP file's (.*) is not a valid closed solid, even after repair\.$/.exec(t)) ? r = M`The STEP file's ${n[1]} is not a valid closed solid, even after repair, so nothing was imported.` : (n = /^The STEP file holds (\d+) bodies; at most (\d+) can be imported\.$/.exec(t)) && (r = M`The STEP file holds ${n[1]} bodies; at most ${n[2]} can be imported at once.`), r ? new _(e.code, r, { cause: e }) : e;
}
function bi(e, t, n, r) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new _("invalid-input", M("The STEP file is empty."));
  if (t.byteLength > It)
    throw new _("unsupported", M`The STEP file is larger than ${It / 1048576} MiB.`);
  let o;
  r?.({ phase: "read", done: 0, total: 1 });
  try {
    o = e.importStepBodies(t, { maxBodies: an });
  } catch (l) {
    throw No(l);
  }
  const s = n.replace(/\.(step|stp)$/i, "") || "STEP body", i = o.bodies.length, a = o.bodies.map(({ solid: l, name: u, color: f, occurrence: c, instanceOf: h, placement: p }, m) => {
    r?.({ phase: "body", done: m, total: i });
    const y = Mi(u) || (i > 1 ? `${s} ${m + 1}` : s), g = { name: y, occurrence: c ? c.map((d) => ({ product: d.product, instance: d.instance })) : null, color: xi(f) };
    if (typeof h == "number" && p) {
      const d = p.rotation;
      return { ...g, copyOf: { source: h, transform: { position: tn(p.translation), rotation: Wo([d[0][0], d[0][1], d[0][2], d[1][0], d[1][1], d[1][2], d[2][0], d[2][1], d[2][2]]), scale: [1, 1, 1] } } };
    }
    return { ...g, body: _o(e, l, y) };
  });
  return r?.({ phase: "body", done: i, total: i }), { bodies: a, notes: o.notes };
}
function _o(e, t, n) {
  const r = e.volume(t), o = e.area(t), s = e.bbox(t), i = e.exportStep(t);
  if (i.length > hn)
    throw new _("unsupported", M`${n}: its exact B-rep is larger than ${hn / 1048576} MiB as STEP, so it cannot be stored in the model.`);
  return { brep: { format: "step", text: i }, measures: { volume: r, area: o, min: tn(s.min), max: tn(s.max) }, display: Ao(e, t, n, qo) };
}
function Si(e, t, n) {
  const r = e.importStepBodies(t.brep.text, { maxBodies: 1 });
  if (r.bodies.length !== 1)
    throw new _("kernel-failure", M`${n}: the stored exact B-rep does not hold exactly one solid.`);
  const o = r.bodies[0].solid, s = e.bbox(o), i = t.measures;
  if (zn(e.volume(o), i.volume) > Un || zn(e.area(o), i.area) > Un || [0, 1, 2].some((a) => Math.abs(s.min[a] - i.min[a]) > Ln || Math.abs(s.max[a] - i.max[a]) > Ln))
    throw o.dispose(), new _("kernel-failure", M`${n}: its stored exact B-rep does not read back as it was imported (volume, area or box differ), so exact work on it is refused. Import the STEP file again.`);
  return o;
}
function Po(e, t = 16) {
  const n = /* @__PURE__ */ new Map(), r = (s, i) => Si(e, s, i), o = (s) => `${Yo(s)}|${JSON.stringify(s.measures)}`;
  return {
    /** Read every exact body of `nodes` that is not cached yet. Call outside `k.scope`. The bodies of
     * this request are all kept (a 58-body STEP board measured with only 16 kept read 42 of them
     * twice); older ones are dropped down to `capacity`. */
    warm(s) {
      const i = /* @__PURE__ */ new Set();
      for (const a of s) {
        if (a.kind !== "exact-body")
          continue;
        const l = a, u = o(l), f = n.get(u);
        if (i.add(u), f) {
          n.delete(u), n.set(u, f);
          continue;
        }
        n.set(u, r(l, l.name));
      }
      for (const [a, l] of n) {
        if (n.size <= Math.max(t, i.size))
          break;
        i.has(a) || (n.delete(a), l.dispose());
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
class it extends _ {
  constructor(n, r) {
    super(n.code, n.message, r);
    W(this, "diagnostic");
    this.diagnostic = n, this.name = "ExactLoweringError";
  }
}
const at = (e) => {
  throw new _("unsupported", e);
};
function Bn(e, t, n) {
  if (!n?.some((o) => o !== 0))
    return dn([...t]), e.profile.polygon([t]);
  dn([...t], [...n]);
  const r = t.map((o, s) => {
    const i = t[(s + 1) % t.length], a = n[s] ?? 0;
    return a ? { kind: "arc", via: lr(o, i, a), to: i } : { kind: "line", to: i };
  });
  return e.profile.path(t[0], r);
}
const Gn = (e, t, n) => {
  const r = e.profile.circle(n);
  return t[0] || t[1] ? e.profile.translate(r, [t[0], t[1]]) : r;
};
function jn(e, t, n) {
  const r = t.profile;
  switch (r.kind) {
    case "rectangle":
      return e.profile.rectangle(ze(r.width, n), ze(r.depth, n), !0);
    case "circle":
      return Gn(e, r.center ?? [0, 0], ze(r.radius, n));
    case "outline":
      return Bn(e, r.points, r.bulges);
    case "region": {
      Qo(r.loops, (i) => ze(i, n));
      const o = (i) => i.kind === "circle" ? Gn(e, [ze(i.center[0], n), ze(i.center[1], n)], ze(i.radius, n)) : Bn(e, i.points, i.bulges), s = r.loops.map(o).map((i) => ({ profile: i, area: e.profile.area(i) })).sort((i, a) => a.area - i.area);
      return e.profile.subtract(s[0].profile, ...s.slice(1).map((i) => i.profile));
    }
    case "path":
      return at("Close the sketch path before creating a solid.");
    default:
      return at(`Sketch profile '${r.kind}' has no exact lowering.`);
  }
}
function ot(e, t, n) {
  let r = t;
  return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((o, s) => {
    n[s] && (r = e.rotate(r, o, n[s]));
  }), r;
}
const Ti = /* @__PURE__ */ new Set(["box", "cylinder", "sphere", "hole", "code", "extrusion", "revolution", "exact-body"]), Ii = (e, t, n) => e.nameFaces(t, e.topology(t).faces.map((r) => fr(n, r.index))), $i = (e, t, n, r) => e.nameFaces(t, e.topology(t).faces.map((o) => uo(o.name) ? ur(n, r, o.name) : null));
function Ai(e, t) {
  try {
    const { copies: n, node: r, face: o } = Zo(t), s = M`${e.nodes[r]?.name ?? r} face ${o + 1}`;
    return n.length ? s + " (" + n.map(({ pattern: i, copy: a }) => M`copy ${a + 1} of ${e.nodes[i]?.name ?? i}`).join(", ") + ")" : s;
  } catch {
    return t;
  }
}
function Ni(e, t, n, r) {
  return Jo(e.topology(n), r, (o) => Ai(t, o));
}
function Ce(e, t, n, r, o, s, i = !1, a) {
  const l = i ? "named:" + n : n, u = o.get(l);
  if (u)
    return u;
  const f = t.nodes[n];
  let c;
  try {
    switch (f.kind) {
      case "box":
        c = e.box(f.size);
        break;
      case "cylinder":
        c = e.cylinder(f.radius, f.height);
        break;
      case "sphere":
        c = e.sphere(f.radius);
        break;
      // A standard hole: the same profile Manifold revolves; SMLib makes its walls true cylinders and cones.
      case "hole":
        c = e.revolve(e.profile.polygon([ar(f)]), 360);
        break;
      case "code": {
        const y = un(e, co(f.program).shape);
        if (!y)
          throw new _("invalid-input", "Code produces no printable solid.");
        c = y;
        break;
      }
      case "extrusion": {
        const { distance: y, start: g, plane: d } = ir(f, t);
        c = e.extrude(jn(e, t.sketches[f.sketchId], t), y), g && (c = e.translate(c, [0, 0, g])), d === "XZ" ? c = ot(e, c, [90, 0, 0]) : d === "YZ" && (c = ot(e, c, [90, 0, 90]));
        break;
      }
      case "revolution": {
        const { plane: y, angle: g, axisOffset: d } = sr(f, t);
        let w = jn(e, t.sketches[f.sketchId], t);
        d && (w = e.profile.translate(w, [-d, 0])), c = So(e, w, g), y === "XY" ? c = ot(e, c, [-90, 0, 0]) : y === "YZ" && (c = ot(e, c, [0, 0, 90])), d && (c = e.translate(c, y === "YZ" ? [0, d, 0] : [d, 0, 0]));
        break;
      }
      case "mirror": {
        const { axis: y, offset: g } = rr(f, t), d = [0, 0, 0];
        if (d[y] = 1, c = e.mirror(Ce(e, t, f.source, r, o, s, i, a), d), g) {
          const w = [0, 0, 0];
          w[y] = 2 * g, c = e.translate(c, w);
        }
        break;
      }
      case "split": {
        const { normal: y, offset: g } = or(f, t), d = Ce(e, t, f.source, r, o, s, i, a), w = () => new _("invalid-input", f.side === "positive" ? M("Nothing of the body lies on the + side of the split plane") : M("Nothing of the body lies on the − side of the split plane"));
        let x;
        try {
          x = e.splitByPlane(d, y, g);
        } catch ($) {
          throw $ instanceof Error && /nothing of the part lies/i.test($.message) ? w() : $;
        }
        if (c = f.side === "positive" ? x[0] : x[1], e.solidCount(c) < 1 || !(e.volume(c) > 1e-8))
          throw w();
        break;
      }
      case "pattern": {
        const y = nr(f, t), g = Ce(e, t, f.source, r, o, s, i, a), d = [g];
        if (y.mode === "linear")
          for (let w = 1; w < y.count; w++) {
            const x = [0, 0, 0];
            x[y.axis] = w * y.spacing, d.push(e.translate(g, x));
          }
        else {
          const w = y.sweep / (Math.abs(y.sweep) === 360 ? y.count : y.count - 1), x = [0, 0, 0];
          x[y.axis] = 1;
          for (let $ = 1; $ < y.count; $++)
            d.push(e.rotate(g, x, $ * w, y.center));
        }
        i && d.forEach((w, x) => {
          d[x] = $i(e, w, n, x);
        }), c = e.union(d[0], ...d.slice(1));
        break;
      }
      case "boolean": {
        const y = f.inputs.map((g) => Ce(e, t, g, r, o, s, i, a));
        if (f.useHoleRoles) {
          const g = y.filter((x, $) => t.nodes[f.inputs[$]].role !== "hole"), d = y.filter((x, $) => t.nodes[f.inputs[$]].role === "hole");
          g.length || at("A combination of holes only has no solid to export.");
          const w = g.length > 1 ? e.union(g[0], ...g.slice(1)) : g[0];
          c = d.length ? e.subtract(w, ...d) : w;
        } else
          c = f.operation === "union" ? e.union(y[0], ...y.slice(1)) : f.operation === "subtract" ? e.subtract(y[0], ...y.slice(1)) : e.intersect(y[0], ...y.slice(1));
        break;
      }
      case "exact-feature": {
        const y = er(f, t), g = tr(y.edges) ? y.edges.references : void 0, d = Ce(e, t, f.source, r, o, s, i || !!g, a), w = g ? { edgeIndices: Ni(e, t, d, g) } : y.edges;
        s && li(d, y.operation, w, s), c = y.operation === "fillet" ? e.fillet(d, y.size, w) : y.operation === "chamfer" ? e.chamfer(d, y.size, w) : e.shell(d, y.size, y.openFaces);
        break;
      }
      case "exact-body":
        c = a ? a.solid(f) : Po(e, 0).solid(f);
        break;
      case "instance": {
        const y = t.nodes[f.source], g = (i ? "named:" : "") + "local:" + f.source;
        let d = o.get(g);
        if (!d) {
          const w = { ...t, nodes: { ...t.nodes, [y.id]: { ...y, transform: { ...lo(), scale: [...y.transform.scale] } } } };
          d = Ce(e, w, y.id, r, /* @__PURE__ */ new Map(), s, i, a), o.set(g, d);
        }
        c = d;
        break;
      }
      case "mesh":
        return at(f.surface ? "Reference surfaces have no exact solid." : "Imported meshes have no exact B-rep; only bodies built from primitives, sketches, features and CAD Script can be exported or measured exactly.");
      default:
        return at(`'${f.kind}' has no exact lowering.`);
    }
    i && Ti.has(f.kind) && (c = Ii(e, c, n));
    const { scale: h, rotation: p, position: m } = f.transform;
    h.some((y) => y !== 1) && (c = e.scale(c, h)), c = ot(e, c, p), m.some((y) => y !== 0) && (c = e.translate(c, m));
  } catch (h) {
    if (h instanceof it)
      throw h;
    const p = h instanceof _ ? h.code : "invalid-input";
    if (h instanceof cr)
      throw new it({ code: "invalid-input", bodyId: r, nodeId: n, feature: f.kind, reason: h.code, message: `${f.name}: ${h.message}` }, { cause: h });
    let m = h instanceof Error ? h.message : String(h);
    const y = /the kernel did not finish within ([\d.]+) s/.exec(m);
    throw y && (m = M`The exact kernel stopped this step at its own ${y[1]} s limit, so it was not built. The model was not changed. Try a simpler body.`), new it({ code: p, bodyId: r, nodeId: n, feature: f.kind, message: `${f.name} (${f.kind}): ${m}` }, { cause: h });
  }
  return o.set(l, c), c;
}
function fn(e, t, n, r = {}) {
  if (!t.roots.includes(n))
    throw new _("invalid-input", `${n} is not a top-level body.`);
  return Ce(e, t, n, n, /* @__PURE__ */ new Map(), r.limits, !!r.named, r.breps);
}
function nn(e, t, n, r = {}) {
  const o = t.nodes[n];
  if (!o)
    throw new _("invalid-input", `${n} is not a node of this model.`);
  const s = r.local ? { ...t, nodes: { ...t.nodes, [n]: { ...o, transform: lo() } } } : t, i = t.roots.find((a) => a === n) ?? n;
  return Ce(e, s, n, i, /* @__PURE__ */ new Map(), r.limits, r.named, r.breps);
}
const Vn = 2e3, Xn = 6e3, on = 4e5;
function Co(e) {
  const t = Math.hypot(...e.max.map((n, r) => n - e.min[r]));
  return Math.min(0.05, Math.max(0.01, t * 2e-4));
}
const _i = (e) => e.flatMap((t) => [t[0], t[1], t[2]]);
function Pi(e, t, n, r, o = { triangles: on }) {
  const s = e.topology(t);
  if (s.faces.length > Vn || s.edges.length > Xn)
    throw new _("unsupported", M`${r} has ${s.faces.length} faces and ${s.edges.length} edges, more than an exact drawing takes (${Vn} and ${Xn}).`);
  const i = e.bbox(t), a = { min: [...i.min], max: [...i.max] }, l = Co(a);
  let u = pt(e, t, { tolerance: l, angleDeg: 10, faces: !0 });
  if (u?.bands && u.planarFallbacks && (u = pt(e, t, { tolerance: l, angleDeg: 10, bands: !1, faces: !0 })), !u?.faceOf)
    throw new _("unsupported", M`${r}: the exact kernel did not mesh the body face by face.`);
  const f = u.indices.length / 3;
  if (f > o.triangles)
    throw new _("unsupported", M`${r}: the exact drawing would need more than ${on} triangles.`);
  return o.triangles -= f, {
    id: n,
    name: r,
    tolerance: l,
    bounds: a,
    faces: s.faces.map((c) => ({
      surface: c.surface,
      ...c.name ? { name: c.name } : {},
      point: [...c.point],
      normal: [...c.normal],
      ...c.radius !== void 0 ? { radius: c.radius } : {},
      ...c.axis ? { axis: { origin: [...c.axis.origin], direction: [...c.axis.direction] } } : {}
    })),
    edges: s.edges.map((c) => ({
      curve: c.curve,
      faces: [...c.faces],
      points: _i(c.points),
      closed: c.closed,
      length: c.length,
      ...c.curve === "circle" && c.radius !== void 0 && c.center && c.axis ? { circle: { center: [...c.center], radius: c.radius, axis: [...c.axis] } } : {}
    })),
    mesh: { positions: Float64Array.from(u.positions), indices: Uint32Array.from(u.indices), faceOf: Uint32Array.from(u.faceOf) }
  };
}
function Ci(e, t, n, r) {
  const o = [], s = [], i = { triangles: on };
  for (const a of n) {
    const l = t.nodes[a].name;
    try {
      o.push(e.scope(() => {
        const u = fn(e, t, a, { limits: r.limits, breps: r.breps, named: !0 });
        if (!e.isValid(u))
          throw new _("kernel-failure", M`${l}: the exact result is not a valid closed solid.`);
        return Pi(e, u, a, l, i);
      }));
    } catch (u) {
      if (r.fatal(u))
        throw u;
      const f = u instanceof it ? u.diagnostic.code : u instanceof _ ? u.code : "kernel-failure";
      s.push({ id: a, name: l, code: f, message: u instanceof Error ? u.message : String(u) });
    }
  }
  return { bodies: o, failures: s };
}
const Oi = 5, Hn = 4e3, Kn = (e) => ({
  surface: e.surface,
  point: [...e.point],
  normal: [...e.normal],
  ...e.radius !== void 0 ? { radius: e.radius } : {},
  ...e.axis ? { axis: { origin: [...e.axis.origin], direction: [...e.axis.direction] } } : {}
});
function Ri(e, t, n, r) {
  const o = e.bbox(t), s = o.max[n] - o.min[n], i = Math.max(1e-9, s * 1e-12);
  if (!(r > o.min[n] + i && r < o.max[n] - i))
    return [];
  const a = [n === 0 ? 1 : 0, n === 1 ? 1 : 0, 0];
  let l;
  try {
    l = e.splitByPlane(t, a, r);
  } catch (h) {
    if (h instanceof _ && /nothing of the part lies/.test(h.message))
      return [];
    throw h;
  }
  const u = e.topology(l[0]), f = new Set(u.faces.filter((h) => h.surface === "plane" && h.normal[n] < -1 + 1e-9 && Math.abs(h.point[n] - r) <= Math.max(1e-7, Math.abs(r) * 1e-12)).map((h) => h.index));
  if (!f.size)
    return [];
  const c = u.edges.filter((h) => h.faces.some((p) => f.has(p)) && !h.faces.every((p) => f.has(p)));
  if (c.length > Hn)
    throw new _("unsupported", M`The section's cut face has ${c.length} edges, more than ${Hn}.`);
  return c.map((h) => {
    const p = h.faces.find((g) => f.has(g)), m = h.faces.find((g) => !f.has(g)), y = [Kn(u.faces[p]), ...m !== void 0 ? [Kn(u.faces[m])] : []];
    return {
      curve: h.curve,
      faces: y.map((g, d) => d),
      points: h.points.flatMap((g) => [g[0], g[1], g[2]]),
      closed: h.closed,
      length: h.length,
      surfaces: y,
      ...h.curve === "circle" && h.radius !== void 0 && h.center && h.axis ? { circle: { center: [...h.center], radius: h.radius, axis: [...h.axis] } } : {}
    };
  });
}
function ki(e, t, n, r, o) {
  if (r.axis !== 0 && r.axis !== 1 || !Array.isArray(r.positions) || !r.positions.length || r.positions.length > Oi || !r.positions.every((a) => typeof a == "number" && Number.isFinite(a) && Math.abs(a) <= 1e5))
    throw new _("invalid-input", M("Give the section axis and up to five cut positions."));
  const s = [], i = [];
  for (const a of n) {
    const l = t.nodes[a].name;
    try {
      s.push(e.scope(() => {
        const u = fn(e, t, a, { limits: o.limits, breps: o.breps });
        if (!e.isValid(u))
          throw new _("kernel-failure", M`${l}: the exact result is not a valid closed solid.`);
        return { id: a, name: l, legs: r.positions.map((f) => Ri(e, u, r.axis, f)) };
      }));
    } catch (u) {
      if (o.fatal(u))
        throw u;
      const f = u instanceof it ? u.diagnostic.code : u instanceof _ ? u.code : "kernel-failure";
      i.push({ id: a, name: l, code: f, message: u instanceof Error ? u.message : String(u) });
    }
  }
  return { axis: r.axis, positions: [...r.positions], bodies: s, failures: i };
}
class P extends Error {
  constructor(n, r = "invalid-input") {
    super(n);
    W(this, "code");
    this.name = "IgesError", this.code = r;
  }
}
const Wn = 16 * 1024 * 1024, qn = 2e5, Di = 1e6, Fi = { 1: 25.4, 2: 1, 4: 304.8, 5: 1609344, 6: 1e3, 7: 1e6, 8: 0.0254, 9: 1e-3, 10: 10, 11: 254e-7 }, Ui = { IN: 25.4, INCH: 25.4, MM: 1, FT: 304.8, MI: 1609344, M: 1e3, KM: 1e6, MIL: 0.0254, UM: 1e-3, MICRON: 1e-3, CM: 10, UIN: 254e-7 };
function ct(e) {
  const t = e.replace(/\s+/g, "").replace(/[dD]/, "E");
  return t ? /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t) ? Number(t) : NaN : NaN;
}
function Oo(e, t, n, r = Di) {
  const o = [];
  let s = 0;
  const i = e.length;
  for (; ; ) {
    if (o.length > r)
      throw new P(M`An IGES entity has more than ${r} parameters.`);
    for (; s < i && e[s] === " "; )
      s++;
    const a = /^(\d+)[Hh]/.exec(e.slice(s, s + 12));
    let l;
    if (a) {
      const f = Number(a[1]), c = s + a[0].length;
      if (c + f > i)
        throw new P(M("The IGES file is malformed: a Hollerith string runs past the end of its section."));
      for (l = { text: e.slice(c, c + f), string: !0 }, s = c + f; s < i && e[s] === " "; )
        s++;
    } else {
      let f = s;
      for (; f < i && e[f] !== t && e[f] !== n; )
        f++;
      l = { text: e.slice(s, f).trim(), string: !1 }, s = f;
    }
    if (o.push(l), s >= i)
      return { parameters: o, end: i };
    const u = e[s++];
    if (u === n)
      return { parameters: o, end: s };
    if (u !== t)
      throw new P(M("The IGES file is malformed: a parameter is followed by text that is not a delimiter."));
  }
}
const Ae = (e, t) => e.slice(t * 8, t * 8 + 8), we = (e) => {
  const t = e.trim();
  if (!t)
    return 0;
  const n = Number(t);
  return Number.isInteger(n) ? n : NaN;
};
function Li(e) {
  let t = "";
  for (let r = 0; r < e.length; r += 65536)
    t += String.fromCharCode(...e.subarray(r, Math.min(e.length, r + 65536)));
  let n = t.split(/\r\n|\n|\r/);
  return n.length && n[n.length - 1] === "" && n.pop(), n.length === 1 && n[0].length > 80 && n[0].length % 80 === 0 && (n = n[0].match(/[\s\S]{80}/g)), n.map((r) => r.length < 80 ? r.padEnd(80, " ") : r);
}
function zi(e) {
  if (!e.byteLength)
    throw new P(M("The IGES file is empty."));
  if (e.byteLength > Wn)
    throw new P(M`The IGES file is larger than ${Wn / 1048576} MiB.`);
  const t = Li(e), n = t[0] ?? "";
  if (n[72] === "B" || n[72] === "C")
    throw new P(M("This IGES file uses the binary or compressed form; only the fixed 80-column ASCII form can be read."));
  const r = { S: [], G: [], D: [], P: [], T: [] };
  let o = "";
  for (const h of t) {
    if (h.length > 80 && h.slice(80).trim())
      throw new P(M("This is not an IGES file: its records are longer than 80 columns."));
    const p = h[72];
    if (!(p in r))
      throw new P(M("This is not an IGES file: a record has no section letter (S, G, D, P or T) in column 73."));
    if (o[o.length - 1] !== p) {
      if (o.includes(p))
        throw new P(M("This is not an IGES file: its sections are not in the order Start, Global, Directory, Parameter, Terminate."));
      o += p;
    }
    r[p].push(h);
  }
  if (!/^S?GDPT$/.test(o) && !/^S?GT$/.test(o))
    throw new P(o.includes("T") ? M("This is not an IGES file: its sections are not in the order Start, Global, Directory, Parameter, Terminate.") : M("The IGES file is incomplete: it has no Terminate section (was it cut short?)."));
  const s = r.T[0], i = [0, 1, 2, 3].map((h) => {
    const p = s.slice(h * 8, h * 8 + 8);
    return { letter: p[0], count: we(p.slice(1)) };
  });
  for (const { letter: h, count: p } of i)
    if (h in r && r[h].length !== p)
      throw new P(M`The IGES file is incomplete: its Terminate section counts ${p} ${h} records but the file has ${r[h].length} (was it cut short?).`);
  if (r.D.length % 2)
    throw new P(M("The IGES file is malformed: its Directory Entry section has an odd number of records."));
  const a = r.D.length / 2;
  if (a > qn)
    throw new P(M`The IGES file has ${a} entities; at most ${qn} can be read.`);
  const l = Bi(r.G.map((h) => h.slice(0, 72)).join("")), u = [];
  for (let h = 0; h < a; h++) {
    const p = r.D[2 * h], m = r.D[2 * h + 1], y = Ae(p, 8).trim().padStart(8, "0"), g = {
      de: 2 * h + 1,
      type: we(Ae(p, 0)),
      form: we(Ae(m, 4)),
      transform: we(Ae(p, 6)),
      color: we(Ae(m, 2)),
      blank: we(y.slice(0, 2)),
      subordinate: we(y.slice(2, 4)),
      use: we(y.slice(4, 6)),
      label: Ae(m, 7).trim(),
      subscript: we(Ae(m, 8)),
      parameterStart: we(Ae(p, 1)),
      parameterLines: we(Ae(m, 3))
    };
    if (![g.type, g.form, g.transform, g.color, g.parameterStart, g.parameterLines].every(Number.isFinite) || g.type < 0)
      throw new P(M`The IGES file is malformed: directory entry ${g.de} is not a valid entry.`);
    u.push({ ...g, subscript: Number.isFinite(g.subscript) ? g.subscript : 0 });
  }
  const f = r.P, c = /* @__PURE__ */ new Map();
  return {
    start: r.S.map((h) => h.slice(0, 72).trimEnd()).join(`
`).trim(),
    global: l,
    entities: u,
    entity(h) {
      if (!(!Number.isInteger(h) || h < 1 || h % 2 !== 1))
        return u[(h - 1) / 2];
    },
    parameters(h) {
      const p = c.get(h.de);
      if (p)
        return p;
      if (h.parameterStart < 1 || h.parameterLines < 1 || h.parameterStart - 1 + h.parameterLines > f.length)
        throw new P(M`The IGES file is malformed: the parameters of entity ${h.type} (directory entry ${h.de}) lie outside the Parameter Data section.`);
      let m = "";
      for (let w = h.parameterStart - 1; w < h.parameterStart - 1 + h.parameterLines; w++)
        m += f[w].slice(0, 64);
      const { parameters: y } = Oo(m, l.parameterDelimiter, l.recordDelimiter);
      if (ct(y[0]?.text ?? "") !== h.type)
        throw new P(M`The IGES file is malformed: directory entry ${h.de} names entity ${h.type} but its parameters start with ${y[0]?.text ?? ""}.`);
      const d = y.slice(1);
      return c.set(h.de, d), d;
    }
  };
}
function Bi(e) {
  let t = 0, n = ",", r = ";";
  const o = (p) => {
    if (e.startsWith("1H", t) || e.startsWith("1h", t)) {
      const m = e[t + 2];
      return t += 3, m;
    }
    return p;
  };
  if (n = o(","), e[t] !== n)
    throw new P(M("The IGES file is malformed: its Global section does not start with the parameter delimiter."));
  if (t++, r = o(";"), n === r)
    throw new P(M("The IGES file is malformed: its parameter and record delimiters are the same character."));
  if (e[t] !== n && e[t] !== r)
    throw new P(M("The IGES file is malformed: its Global section does not start with the parameter delimiter."));
  const s = e[t] === r ? [] : Oo(e.slice(t + 1), n, r, 64).parameters, i = (p) => s[p - 3], a = (p) => i(p)?.text ?? "", l = (p, m) => {
    const y = i(p);
    if (!y || !y.text)
      return m;
    const g = ct(y.text);
    return Number.isFinite(g) ? g : m;
  }, u = l(14, 1), f = a(15).trim().toUpperCase();
  let c = u === 3 ? Ui[f.replace(/[^A-Z]/g, "")] : Fi[u];
  if (c === void 0)
    throw new P(u === 3 ? M`The IGES file's units (${f || "?"}) are not known.` : M`The IGES file's units flag ${u} is not defined.`);
  const h = l(13, 1);
  if (!(h > 0))
    throw new P(M("The IGES file is malformed: its model space scale is not positive."));
  return {
    parameterDelimiter: n,
    recordDelimiter: r,
    senderProductId: a(3),
    fileName: a(4),
    system: a(5),
    preprocessor: a(6),
    modelScale: h,
    unitsFlag: u,
    unitsName: f,
    unitMm: c,
    resolution: Math.abs(l(19, 0)),
    maxCoordinate: Math.abs(l(20, 0)),
    version: l(23, 0)
  };
}
const K = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], X = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], G = (e, t) => [e[0] * t, e[1] * t, e[2] * t], H = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], J = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], j = (e) => Math.hypot(e[0], e[1], e[2]), q = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1], e[2] - t[2]), Z = (e) => {
  const t = j(e);
  return t > 0 ? [e[0] / t, e[1] / t, e[2] / t] : [0, 0, 0];
};
function lt(e) {
  const t = Math.abs(e[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  return Z(J(e, t));
}
const ve = 2 * Math.PI, zt = { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }, Gi = (e) => ({ m: [e, 0, 0, 0, e, 0, 0, 0, e], t: [0, 0, 0] }), Fe = (e, t) => [e.m[0] * t[0] + e.m[1] * t[1] + e.m[2] * t[2], e.m[3] * t[0] + e.m[4] * t[1] + e.m[5] * t[2], e.m[6] * t[0] + e.m[7] * t[1] + e.m[8] * t[2]], ge = (e, t) => K(Fe(e, t), e.t);
function Bt(e, t) {
  const n = [];
  for (let r = 0; r < 3; r++)
    for (let o = 0; o < 3; o++)
      n.push(e.m[3 * r] * t.m[o] + e.m[3 * r + 1] * t.m[3 + o] + e.m[3 * r + 2] * t.m[6 + o]);
  return { m: n, t: ge(e, t.t) };
}
function ji(e) {
  const t = [0, 1, 2].map((o) => [e.m[o], e.m[3 + o], e.m[6 + o]]), n = j(t[0]);
  return n > 0 && t.every((o) => Math.abs(j(o) - n) <= 1e-9 * n) && Math.abs(H(t[0], t[1])) <= 1e-9 * n * n && Math.abs(H(t[0], t[2])) <= 1e-9 * n * n && Math.abs(H(t[1], t[2])) <= 1e-9 * n * n ? n : null;
}
function _t(e, t, n, r) {
  const o = t, s = n;
  if (r >= e[s])
    return s - 1;
  if (r <= e[o])
    return o;
  let i = o, a = s;
  for (; a - i > 1; ) {
    const l = i + a >> 1;
    r < e[l] ? a = l : i = l;
  }
  for (; i < s - 1 && e[i + 1] <= r; )
    i++;
  return i;
}
function Pt(e, t, n, r) {
  const o = [1], s = [0], i = [0];
  for (let a = 1; a <= t; a++) {
    s[a] = r - e[n + 1 - a], i[a] = e[n + a] - r;
    let l = 0;
    for (let u = 0; u < a; u++) {
      const f = i[u + 1] + s[a - u], c = f !== 0 ? o[u] / f : 0;
      o[u] = l + i[u + 1] * c, l = s[a - u] * c;
    }
    o[a] = l;
  }
  return o;
}
function Vi(e, t) {
  const n = e.poles.length, r = _t(e.knots, e.degree, n, t), o = Pt(e.knots, e.degree, r, t);
  let s = 0, i = 0, a = 0, l = 0;
  for (let u = 0; u <= e.degree; u++) {
    const f = r - e.degree + u, c = (e.weights ? e.weights[f] : 1) * o[u], h = e.poles[f];
    s += h[0] * c, i += h[1] * c, a += h[2] * c, l += c;
  }
  return [s / l, i / l, a / l];
}
function Xi(e, t, n) {
  const r = e.poles.length, o = e.poles[0].length, s = _t(e.knotsU, e.degreeU, r, t), i = _t(e.knotsV, e.degreeV, o, n), a = Pt(e.knotsU, e.degreeU, s, t), l = Pt(e.knotsV, e.degreeV, i, n);
  let u = 0, f = 0, c = 0, h = 0;
  for (let p = 0; p <= e.degreeU; p++)
    for (let m = 0; m <= e.degreeV; m++) {
      const y = s - e.degreeU + p, g = i - e.degreeV + m, d = (e.weights ? e.weights[y][g] : 1) * a[p] * l[m], w = e.poles[y][g];
      u += w[0] * d, f += w[1] * d, c += w[2] * d, h += d;
    }
  return [u / h, f / h, c / h];
}
function Gt(e, t, n) {
  const r = e.poles.length, o = e.poles[0].length, s = t === "u", i = s ? e.degreeU : e.degreeV, a = s ? e.knotsU : e.knotsV, u = _t(a, i, s ? r : o, n), f = Pt(a, i, u, n), c = s ? o : r, h = [], p = [];
  for (let y = 0; y < c; y++) {
    let g = 0, d = 0, w = 0, x = 0;
    for (let $ = 0; $ <= i; $++) {
      const v = u - i + $, [T, b] = s ? [v, y] : [y, v], E = (e.weights ? e.weights[T][b] : 1) * f[$], S = e.poles[T][b];
      g += S[0] * E, d += S[1] * E, w += S[2] * E, x += E;
    }
    h.push([g / x, d / x, w / x]), p.push(x);
  }
  const m = p.some((y) => Math.abs(y - p[0]) > 1e-12 * Math.abs(p[0]));
  return { degree: s ? e.degreeV : e.degreeU, knots: s ? [...e.knotsV] : [...e.knotsU], poles: h, weights: m ? p : null };
}
function ue(e) {
  return e.kind === "line" ? [0, 1] : e.kind === "circle" ? [e.a0, e.a1] : [e.t0, e.t1];
}
function Y(e, t) {
  if (e.kind === "line")
    return K(e.p, G(X(e.q, e.p), t));
  if (e.kind === "circle") {
    const n = J(e.n, e.x);
    return K(e.c, K(G(e.x, e.r * Math.cos(t)), G(n, e.r * Math.sin(t))));
  }
  return Vi(e, t);
}
function Ro(e) {
  if (e.kind === "line")
    return 3;
  if (e.kind === "circle")
    return Math.max(5, Math.ceil((e.a1 - e.a0) / ve * 48) + 1);
  const t = new Set(e.knots.filter((n) => n > e.t0 && n < e.t1)).size + 1;
  return Math.min(400, Math.max(9, t * Math.max(4, 2 * e.degree) + 1));
}
function rt(e, t) {
  if (e.kind === "line")
    return { kind: "line", p: ge(t, e.p), q: ge(t, e.q) };
  if (e.kind === "nurbs")
    return { ...e, poles: e.poles.map((s) => ge(t, s)) };
  const n = ji(t);
  if (n === null)
    return rt(Ct(e), t);
  const r = Z(Fe(t, e.x)), o = Z(Fe(t, J(e.n, e.x)));
  return { kind: "circle", c: ge(t, e.c), n: Z(J(r, o)), x: r, r: e.r * n, a0: e.a0, a1: e.a1 };
}
function Ct(e) {
  const t = e.a1 - e.a0, n = Math.max(1, Math.ceil(t / (Math.PI / 2) - 1e-9)), r = t / n, o = Math.cos(r / 2), s = J(e.n, e.x), i = (f, c) => K(e.c, K(G(e.x, c * Math.cos(f)), G(s, c * Math.sin(f)))), a = [], l = [], u = [0, 0, 0];
  for (let f = 0; f < n; f++) {
    const c = e.a0 + f * r;
    f === 0 && (a.push(i(c, e.r)), l.push(1)), a.push(i(c + r / 2, e.r / o)), l.push(o), a.push(i(c + r, e.r)), l.push(1), f > 0 && u.push(f / n, f / n);
  }
  return u.push(1, 1, 1), { kind: "nurbs", degree: 2, knots: u, poles: a, weights: l, t0: 0, t1: 1 };
}
function Yn(e) {
  return e.kind === "nurbs" ? e : e.kind === "circle" ? Ct(e) : { kind: "nurbs", degree: 1, knots: [0, 0, 1, 1], poles: [e.p, e.q], weights: null, t0: 0, t1: 1 };
}
const Hi = (e, t, n, r) => {
  const o = X(e, t), s = Math.cos(r), i = Math.sin(r);
  return K(t, K(K(G(o, s), G(J(n, o), i)), G(n, H(n, o) * (1 - s))));
};
function de(e, t, n) {
  switch (e.kind) {
    case "plane":
      return K(e.o, K(G(e.x, t), G(J(e.n, e.x), n)));
    case "cylinder": {
      const r = J(e.z, e.x);
      return K(e.o, K(K(G(e.x, e.r * Math.cos(t)), G(r, e.r * Math.sin(t))), G(e.z, n)));
    }
    case "cone": {
      const r = J(e.z, e.x), o = e.r + n * Math.tan(e.semiAngle);
      return K(e.o, K(K(G(e.x, o * Math.cos(t)), G(r, o * Math.sin(t))), G(e.z, n)));
    }
    case "sphere": {
      const r = J(e.z, e.x), o = e.r * Math.cos(n);
      return K(e.o, K(K(G(e.x, o * Math.cos(t)), G(r, o * Math.sin(t))), G(e.z, e.r * Math.sin(n))));
    }
    case "torus": {
      const r = J(e.z, e.x), o = e.major + e.minor * Math.cos(n);
      return K(e.o, K(K(G(e.x, o * Math.cos(t)), G(r, o * Math.sin(t))), G(e.z, e.minor * Math.sin(n))));
    }
    case "revolution":
      return Hi(Y(e.curve, n), e.p, e.d, t);
    case "extrusion":
      return K(Y(e.curve, t), G(e.d, n));
    case "nurbs":
      return Xi(e, t, n);
  }
}
function kt(e) {
  switch (e.kind) {
    case "revolution": {
      const t = ue(e.curve);
      return { u: [0, ve], v: t, periodU: ve, periodV: Zn(e.curve) ? t[1] - t[0] : 0 };
    }
    case "extrusion": {
      const t = ue(e.curve);
      return { u: t, v: [0, 1], periodU: Zn(e.curve) ? t[1] - t[0] : 0, periodV: 0 };
    }
    case "nurbs": {
      const t = [e.knotsU[e.degreeU], e.knotsU[e.poles.length]], n = [e.knotsV[e.degreeV], e.knotsV[e.poles[0].length]], r = Math.max(1e-12, ...e.poles.flat().map((s) => Math.abs(s[0]) + Math.abs(s[1]) + Math.abs(s[2]))), o = (s) => [0, 0.25, 0.5, 0.75, 1].every((i) => {
        const a = s === "u" ? de(e, t[0], n[0] + i * (n[1] - n[0])) : de(e, t[0] + i * (t[1] - t[0]), n[0]), l = s === "u" ? de(e, t[1], n[0] + i * (n[1] - n[0])) : de(e, t[0] + i * (t[1] - t[0]), n[1]);
        return q(a, l) <= 1e-9 * r;
      });
      return { u: t, v: n, periodU: o("u") ? t[1] - t[0] : 0, periodV: o("v") ? n[1] - n[0] : 0 };
    }
    case "torus":
      return { u: [0, ve], v: [0, ve], periodU: ve, periodV: ve };
    case "sphere":
      return { u: [0, ve], v: [-Math.PI / 2, Math.PI / 2], periodU: ve, periodV: 0 };
    case "cylinder":
    case "cone":
      return { u: [0, ve], v: [-1, 1], periodU: ve, periodV: 0 };
    case "plane":
      return { u: [-1, 1], v: [-1, 1], periodU: 0, periodV: 0 };
  }
}
function Zn(e) {
  const [t, n] = ue(e), r = Y(e, t), o = Y(e, n);
  return q(r, o) <= 1e-9 * Math.max(1, j(r));
}
function ko(e, t, n) {
  const r = kt(e), o = 1e-6 * Math.max(1e-3, r.u[1] - r.u[0]), s = 1e-6 * Math.max(1e-3, r.v[1] - r.v[0]), i = de(e, t, n), a = (y) => e.kind === "nurbs" ? Math.min(r.u[1], Math.max(r.u[0], y)) : y, l = (y) => e.kind === "nurbs" ? Math.min(r.v[1], Math.max(r.v[0], y)) : y, u = a(t - o), f = a(t + o), c = l(n - s), h = l(n + s), p = G(X(de(e, f, n), de(e, u, n)), 1 / (f - u || 1)), m = G(X(de(e, t, h), de(e, t, c)), 1 / (h - c || 1));
  return { p: i, su: p, sv: m };
}
function Ki(e, t) {
  switch (e.kind) {
    case "plane": {
      const n = X(t, e.o);
      return [H(n, e.x), H(n, J(e.n, e.x))];
    }
    case "cylinder":
    case "cone": {
      const n = X(t, e.o), r = J(e.z, e.x);
      return [Math.atan2(H(n, r), H(n, e.x)), H(n, e.z)];
    }
    case "sphere": {
      const n = X(t, e.o), r = J(e.z, e.x);
      return [Math.atan2(H(n, r), H(n, e.x)), Math.asin(Math.max(-1, Math.min(1, H(n, e.z) / e.r)))];
    }
    case "torus": {
      const n = X(t, e.o), r = J(e.z, e.x), o = H(n, e.x), s = H(n, r);
      return [Math.atan2(s, o), Math.atan2(H(n, e.z), Math.hypot(o, s) - e.major)];
    }
    default:
      return null;
  }
}
function Wi(e, t, n, r = 0) {
  const o = Ki(e, t);
  if (o)
    return { u: o[0], v: o[1], gap: q(de(e, o[0], o[1]), t) };
  const s = kt(e), i = (u, f) => {
    for (let c = 0; c < 40; c++) {
      const { p: h, su: p, sv: m } = ko(e, u, f), y = X(h, t), g = H(p, p), d = H(p, m), w = H(m, m), x = -H(p, y), $ = -H(m, y), v = g * w - d * d;
      if (!(Math.abs(v) > 1e-300))
        break;
      let T = (x * w - d * $) / v, b = (g * $ - d * x) / v;
      const E = (s.u[1] - s.u[0]) / 2, S = (s.v[1] - s.v[0]) / 2;
      if (Math.abs(T) > E && (T = Math.sign(T) * E), Math.abs(b) > S && (b = Math.sign(b) * S), u += T, f += b, e.kind === "nurbs") {
        if (s.periodU) {
          for (; u < s.u[0]; )
            u += s.periodU;
          for (; u > s.u[1]; )
            u -= s.periodU;
        } else
          u = Math.min(s.u[1], Math.max(s.u[0], u));
        if (s.periodV) {
          for (; f < s.v[0]; )
            f += s.periodV;
          for (; f > s.v[1]; )
            f -= s.periodV;
        } else
          f = Math.min(s.v[1], Math.max(s.v[0], f));
      }
      if (Math.abs(T) < 1e-12 * (s.u[1] - s.u[0] + 1) && Math.abs(b) < 1e-12 * (s.v[1] - s.v[0] + 1))
        break;
    }
    return { u, v: f, gap: q(de(e, u, f), t) };
  };
  let a;
  if (n) {
    let [u, f] = n;
    if (e.kind === "nurbs") {
      if (s.periodU) {
        for (; u < s.u[0]; )
          u += s.periodU;
        for (; u > s.u[1]; )
          u -= s.periodU;
      } else
        u = Math.min(s.u[1], Math.max(s.u[0], u));
      if (s.periodV) {
        for (; f < s.v[0]; )
          f += s.periodV;
        for (; f > s.v[1]; )
          f -= s.periodV;
      } else
        f = Math.min(s.v[1], Math.max(s.v[0], f));
    }
    a = i(u, f);
  }
  const l = Math.max(1, j(t));
  if (!a || a.gap > Math.max(r, 1e-7 * l)) {
    let f = [s.u[0], s.v[0]], c = 1 / 0;
    for (let p = 0; p <= 16; p++)
      for (let m = 0; m <= 16; m++) {
        const y = s.u[0] + (s.u[1] - s.u[0]) * p / 16, g = s.v[0] + (s.v[1] - s.v[0]) * m / 16, d = q(de(e, y, g), t);
        d < c && (c = d, f = [y, g]);
      }
    const h = i(f[0], f[1]);
    (!a || h.gap < a.gap) && (a = h);
  }
  return a;
}
function qi(e, t, n = 0) {
  const r = kt(e), o = Math.max(1e-9, ...t.map((d) => q(d, t[0]))), s = [], i = [];
  let a, l = !1, u = !1, f = 0;
  for (const d of t) {
    const w = Wi(e, d, a, n);
    f = Math.max(f, w.gap);
    const { su: x, sv: $ } = ko(e, w.u, w.v);
    if (j(J(x, $)) <= 1e-10 * Math.max(j(x) * j($), 1e-300) || j(x) < 1e-9 * o && r.periodU > 0 || j($) < 1e-9 * o && r.periodV > 0) {
      l = !0;
      continue;
    }
    let T = w.u, b = w.v;
    a && (r.periodU && (T += Math.round((a[0] - T) / r.periodU) * r.periodU), r.periodV && (b += Math.round((a[1] - b) / r.periodV) * r.periodV)), l && (s.length ? i.push(s.length) : u = !0), l = !1, s.push([T, b]), a = [T, b];
  }
  if (l && (u = !0), s.length < 3)
    return { kind: "closed", area: 0, gap: f };
  const c = s[s.length - 1][0] - s[0][0], h = s[s.length - 1][1] - s[0][1], p = r.periodU ? Math.round(c / r.periodU) : 0, m = r.periodV ? Math.round(h / r.periodV) : 0, y = i.length + (u ? 1 : 0);
  if ((p || m) && y === 1) {
    if (i.length)
      for (let d = i[0]; d < s.length; d++)
        s[d][0] -= p * r.periodU, s[d][1] -= m * r.periodV;
  } else {
    if (p && !m)
      return { kind: "wrap", along: "u", advance: Math.sign(p), across: s.reduce((d, w) => d + w[1], 0) / s.length, gap: f };
    if (m && !p)
      return { kind: "wrap", along: "v", advance: Math.sign(m), across: s.reduce((d, w) => d + w[0], 0) / s.length, gap: f };
  }
  let g = 0;
  for (let d = 0; d < s.length; d++) {
    const w = s[d], x = s[(d + 1) % s.length];
    g += w[0] * x[1] - x[0] * w[1];
  }
  return { kind: "closed", area: g / 2, gap: f };
}
function se(e) {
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
const jt = (e) => `'${e.replace(/[^\x20-\x7e]/g, "_").replace(/\\/g, "\\\\").replace(/'/g, "''")}'`, Vt = (e) => e ? ".T." : ".F.";
function Xt(e) {
  const t = [], n = [];
  for (const r of e)
    t.length && r === t[t.length - 1] ? n[n.length - 1]++ : (t.push(r), n.push(1));
  return { values: t, mults: n };
}
function Yi(e, t) {
  const n = [];
  let r = 1;
  const o = (A) => {
    const O = r++;
    return n.push(`#${O}=${A};`), O;
  }, s = (A) => `#${A}`, i = (A) => o(`CARTESIAN_POINT('',(${A.map(se).join(",")}))`), a = (A) => {
    const O = Z(A);
    return o(`DIRECTION('',(${O.map(se).join(",")}))`);
  }, l = (A, O, L) => o(`AXIS2_PLACEMENT_3D('',${s(i(A))},${s(a(O))},${s(a(L))})`), u = o("APPLICATION_CONTEXT('core data for automotive mechanical design processes')");
  o(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${s(u)})`);
  const f = o(`PRODUCT_CONTEXT('',${s(u)},'mechanical')`), c = o(`PRODUCT('iges','iges','',(${s(f)}))`);
  o(`PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(${s(c)}))`);
  const h = o(`PRODUCT_DEFINITION_FORMATION('','',${s(c)})`), p = o(`PRODUCT_DEFINITION_CONTEXT('part definition',${s(u)},'design')`), m = o(`PRODUCT_DEFINITION('design','',${s(h)},${s(p)})`), y = o(`PRODUCT_DEFINITION_SHAPE('','',${s(m)})`), g = o("(LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.))"), d = o("(NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.))"), w = o("(NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT())"), x = o(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-7),${s(g)},'distance_accuracy_value','confusion accuracy')`), $ = o(`(GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${s(x)})) GLOBAL_UNIT_ASSIGNED_CONTEXT((${s(g)},${s(d)},${s(w)})) REPRESENTATION_CONTEXT('Context #1','3D Context with UNIT and UNCERTAINTY'))`), v = l([0, 0, 0], [0, 0, 1], [1, 0, 0]), T = (A) => {
    if (A.kind === "line") {
      const z = [A.q[0] - A.p[0], A.q[1] - A.p[1], A.q[2] - A.p[2]], ne = j(z);
      return o(`LINE('',${s(i(A.p))},${s(o(`VECTOR('',${s(a(z))},${se(ne)})`))})`);
    }
    if (A.kind === "circle")
      return o(`CIRCLE('',${s(l(A.c, A.n, A.x))},${se(A.r)})`);
    const O = A.poles.map((z) => s(i(z))).join(","), { values: L, mults: B } = Xt(A.knots);
    return A.weights ? o(`(BOUNDED_CURVE() B_SPLINE_CURVE(${A.degree},(${O}),.UNSPECIFIED.,.F.,.F.) B_SPLINE_CURVE_WITH_KNOTS((${B.join(",")}),(${L.map(se).join(",")}),.UNSPECIFIED.) CURVE() GEOMETRIC_REPRESENTATION_ITEM() RATIONAL_B_SPLINE_CURVE((${A.weights.map(se).join(",")})) REPRESENTATION_ITEM(''))`) : o(`B_SPLINE_CURVE_WITH_KNOTS('',${A.degree},(${O}),.UNSPECIFIED.,.F.,.F.,(${B.join(",")}),(${L.map(se).join(",")}),.UNSPECIFIED.)`);
  }, b = (A) => {
    switch (A.kind) {
      case "plane":
        return o(`PLANE('',${s(l(A.o, A.n, A.x))})`);
      case "cylinder":
        return o(`CYLINDRICAL_SURFACE('',${s(l(A.o, A.z, A.x))},${se(A.r)})`);
      case "cone":
        return o(`CONICAL_SURFACE('',${s(l(A.o, A.z, A.x))},${se(A.r)},${se(A.semiAngle)})`);
      case "sphere":
        return o(`SPHERICAL_SURFACE('',${s(l(A.o, A.z, A.x))},${se(A.r)})`);
      case "torus":
        return o(`TOROIDAL_SURFACE('',${s(l(A.o, A.z, A.x))},${se(A.major)},${se(A.minor)})`);
      case "revolution":
        return o(`SURFACE_OF_REVOLUTION('',${s(T(A.curve))},${s(o(`AXIS1_PLACEMENT('',${s(i(A.p))},${s(a(A.d))})`))})`);
      case "extrusion":
        return o(`SURFACE_OF_LINEAR_EXTRUSION('',${s(T(A.curve))},${s(o(`VECTOR('',${s(a(A.d))},${se(j(A.d))})`))})`);
      case "nurbs": {
        const O = `(${A.poles.map((ne) => `(${ne.map((Ue) => s(i(Ue))).join(",")})`).join(",")})`, L = Xt(A.knotsU), B = Xt(A.knotsV), z = `(${L.mults.join(",")}),(${B.mults.join(",")}),(${L.values.map(se).join(",")}),(${B.values.map(se).join(",")})`;
        return A.weights ? o(`(BOUNDED_SURFACE() B_SPLINE_SURFACE(${A.degreeU},${A.degreeV},${O},.UNSPECIFIED.,.F.,.F.,.F.) B_SPLINE_SURFACE_WITH_KNOTS(${z},.UNSPECIFIED.) GEOMETRIC_REPRESENTATION_ITEM() RATIONAL_B_SPLINE_SURFACE((${A.weights.map((ne) => `(${ne.map(se).join(",")})`).join(",")})) REPRESENTATION_ITEM('') SURFACE())`) : o(`B_SPLINE_SURFACE_WITH_KNOTS('',${A.degreeU},${A.degreeV},${O},.UNSPECIFIED.,.F.,.F.,.F.,${z},.UNSPECIFIED.)`);
      }
    }
  }, E = /* @__PURE__ */ new Map(), S = /* @__PURE__ */ new Map(), I = (A) => {
    let O = E.get(A);
    return O === void 0 && (O = o(`VERTEX_POINT('',${s(i(e.vertices[A].point))})`), E.set(A, O)), O;
  }, N = (A) => {
    let O = S.get(A);
    if (O === void 0) {
      const L = e.edges[A];
      O = o(`EDGE_CURVE('',${s(I(L.start))},${s(I(L.end))},${s(T(L.curve))},.T.)`), S.set(A, O);
    }
    return O;
  }, C = (A) => {
    const O = A.faces.map((L) => {
      const B = b(L.surface), z = L.bounds.map((ne) => {
        const Ue = ne.edges.map((Te) => o(`ORIENTED_EDGE('',*,*,${s(N(Te.edge))},${Vt(Te.sense)})`)), tt = o(`EDGE_LOOP('',(${Ue.map(s).join(",")}))`);
        return o(`${ne.outer ? "FACE_OUTER_BOUND" : "FACE_BOUND"}('',${s(tt)},${Vt(ne.orientation)})`);
      });
      return o(`ADVANCED_FACE('',(${z.map(s).join(",")}),${s(B)},${Vt(L.sameSense)})`);
    });
    return o(`CLOSED_SHELL('',(${O.map(s).join(",")}))`);
  }, R = e.bodies.map((A) => {
    const O = C(A.shell);
    if (!A.voids.length)
      return o(`MANIFOLD_SOLID_BREP(${jt(A.name)},${s(O)})`);
    const L = A.voids.map((B) => o(`ORIENTED_CLOSED_SHELL('',*,${s(C(B))},.F.)`));
    return o(`BREP_WITH_VOIDS(${jt(A.name)},${s(O)},(${L.map(s).join(",")}))`);
  }), U = o(`ADVANCED_BREP_SHAPE_REPRESENTATION('iges',(${[v, ...R].map(s).join(",")}),${s($)})`);
  return o(`SHAPE_DEFINITION_REPRESENTATION(${s(y)},${s(U)})`), [
    "ISO-10303-21;",
    "HEADER;",
    "FILE_DESCRIPTION(('CrispCAD IGES import'),'2;1');",
    `FILE_NAME(${jt(t)},'',(''),(''),'CrispCAD IGES reader','','');`,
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
const Ht = 64, Kt = 2e4, Jn = 1e3, Je = 25e4, Wt = 16, Qn = 64 * 1024 * 1024, Zi = {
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
}, Ji = {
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
}, Do = (e) => (hr() === "de" ? Ji[e] : Zi[e]) ?? M("unknown entity"), D = (e) => M`entity ${e.type} (${Do(e.type)}) at directory entry ${e.de}`, Qi = /* @__PURE__ */ new Set([100, 102, 104, 106, 110, 112, 116, 123, 126, 130, 142]), ea = /* @__PURE__ */ new Set([108, 118, 120, 122, 128, 143, 144, 190, 192, 194, 196, 198]), ta = { 1: "#000000", 2: "#ff0000", 3: "#00ff00", 4: "#0000ff", 5: "#ffff00", 6: "#ff00ff", 7: "#00ffff", 8: "#ffffff" }, le = (e, t) => {
  const [n, r] = ue(e.curve);
  return Y(e.curve, e.reversed ? r + (n - r) * t : n + (r - n) * t);
}, rn = (e) => ({ curve: e.curve, reversed: !e.reversed });
function na(e, t) {
  const n = zi(e);
  return new oa(n, t).run();
}
class oa {
  constructor(t, n) {
    W(this, "file");
    W(this, "fileName");
    W(this, "unit");
    W(this, "used", /* @__PURE__ */ new Set());
    W(this, "matrices", /* @__PURE__ */ new Map());
    W(this, "instances", 0);
    W(this, "notes", []);
    this.file = t, this.fileName = n, this.unit = Gi(t.global.unitMm / t.global.modelScale);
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
      throw new P(M`The IGES file is malformed: ${D(t)} is missing parameter ${r + 1}.`);
    }
    const i = ct(s.text);
    if (!Number.isFinite(i) || s.string)
      throw new P(M`The IGES file is malformed: parameter ${r + 1} of ${D(t)} is not a number.`);
    return i;
  }
  int(t, n, r, o) {
    const s = this.num(t, n, r, o);
    if (!Number.isInteger(s))
      throw new P(M`The IGES file is malformed: parameter ${r + 1} of ${D(t)} is not an integer.`);
    return s;
  }
  count(t, n, r, o) {
    const s = this.int(t, n, r);
    if (s < 0 || s > o)
      throw new P(M`The IGES file is malformed: parameter ${r + 1} of ${D(t)} is out of range.`);
    return s;
  }
  ref(t, n, r) {
    const o = Math.abs(this.int(t, n, r)), s = this.file.entity(o);
    if (!s)
      throw new P(M`The IGES file is malformed: ${D(t)} points to directory entry ${o}, which does not exist.`);
    return s;
  }
  point(t, n, r) {
    return [this.num(t, n, r), this.num(t, n, r + 1), this.num(t, n, r + 2)];
  }
  unsupported(t, n) {
    throw new P(M`${D(t)}: ${n}`, "unsupported");
  }
  // ------------------------------------------------------------ placement
  /** The entity's own transformation (its 124 chain), definition space → parent space. */
  matrix(t, n = 0) {
    if (!t.transform)
      return zt;
    const r = this.matrices.get(t.de);
    if (r)
      return r;
    if (n > Wt)
      throw new P(M`The IGES file is malformed: the transformation matrices of ${D(t)} are nested too deep or form a cycle.`);
    const o = this.file.entity(t.transform);
    if (!o || o.type !== 124)
      throw new P(M`The IGES file is malformed: ${D(t)} names directory entry ${t.transform} as its transformation, which is not a transformation matrix (124).`);
    this.used.add(o.de);
    const s = this.params(o), i = Array.from({ length: 12 }, (u, f) => this.num(o, s, f)), a = { m: [i[0], i[1], i[2], i[4], i[5], i[6], i[8], i[9], i[10]], t: [i[3], i[7], i[11]] };
    if (!a.m.every(Number.isFinite) || Math.abs(a.m[0] * (a.m[4] * a.m[8] - a.m[5] * a.m[7]) - a.m[1] * (a.m[3] * a.m[8] - a.m[5] * a.m[6]) + a.m[2] * (a.m[3] * a.m[7] - a.m[4] * a.m[6])) < 1e-12)
      throw new P(M`${D(o)} is singular, so the geometry it places cannot be read.`, "unsupported");
    const l = Bt(this.matrix(o, n + 1), a);
    return this.matrices.set(t.de, l), l;
  }
  place(t, n) {
    return this.used.add(n.de), Bt(t, this.matrix(n));
  }
  // ------------------------------------------------------------ curves
  /** The curve entity as segments in parent space, in the order and direction it runs. */
  curve(t, n, r = 0) {
    if (r > Wt)
      throw new P(M`The IGES file is malformed: composite curves are nested too deep or form a cycle at ${D(t)}.`);
    const o = this.place(n, t), s = this.params(t);
    switch (t.type) {
      case 110:
        return t.form !== 0 && this.unsupported(t, M("an unbounded line cannot bound a face.")), [{ curve: { kind: "line", p: ge(o, this.point(t, s, 0)), q: ge(o, this.point(t, s, 3)) }, reversed: !1 }];
      case 100: {
        const i = this.num(t, s, 0), a = [this.num(t, s, 1), this.num(t, s, 2), i], l = [this.num(t, s, 3), this.num(t, s, 4), i], u = [this.num(t, s, 5), this.num(t, s, 6), i], f = q(a, l);
        if (!(f > 0))
          throw new P(M`The IGES file is malformed: ${D(t)} has zero radius.`);
        const c = Z(X(l, a)), h = J([0, 0, 1], c), p = X(u, a);
        let m = Math.atan2(H(p, h), H(p, c));
        return m <= 1e-12 && (m += 2 * Math.PI), [{ curve: rt({ kind: "circle", c: a, n: [0, 0, 1], x: c, r: f, a0: 0, a1: m }, o), reversed: !1 }];
      }
      case 126:
        return [{ curve: rt(this.bsplineCurve(t, s), o), reversed: !1 }];
      case 102: {
        const i = this.count(t, s, 0, 1e5), a = [];
        for (let l = 0; l < i; l++)
          a.push(...this.curve(this.ref(t, s, 1 + l), o, r + 1));
        return a;
      }
      case 106: {
        const i = this.int(t, s, 0), a = this.count(t, s, 1, 1e6);
        [11, 12, 13, 63].includes(t.form) || this.unsupported(t, M("copious data that is a set of points, not a polyline, cannot bound a face."));
        const l = [];
        if (i === 1) {
          const f = this.num(t, s, 2);
          for (let c = 0; c < a; c++)
            l.push([this.num(t, s, 3 + 2 * c), this.num(t, s, 4 + 2 * c), f]);
        } else if (i === 2)
          for (let f = 0; f < a; f++)
            l.push(this.point(t, s, 2 + 3 * f));
        else if (i === 3)
          for (let f = 0; f < a; f++)
            l.push(this.point(t, s, 2 + 6 * f));
        else
          throw new P(M`The IGES file is malformed: ${D(t)} has an unknown interpretation flag.`);
        t.form === 63 && l.length > 1 && q(l[0], l[l.length - 1]) > 0 && l.push(l[0]);
        const u = [];
        for (let f = 0; f + 1 < l.length; f++)
          q(l[f], l[f + 1]) > 0 && u.push({ curve: { kind: "line", p: ge(o, l[f]), q: ge(o, l[f + 1]) }, reversed: !1 });
        return u;
      }
      case 142:
        return this.int(t, s, 3, 0) || this.unsupported(t, M("the curve on a surface has no model-space curve.")), this.curve(this.ref(t, s, 3), o, r + 1);
      default:
        return this.unsupported(t, M("this curve type is not supported."));
    }
  }
  bsplineCurve(t, n) {
    const r = this.int(t, n, 0), o = this.int(t, n, 1);
    if (r < 1 || o < 1 || o > 25 || r + 1 > Je || o > r)
      throw new P(r + 1 > Je ? M`${D(t)} has more than ${Je} control points.` : M`The IGES file is malformed: ${D(t)} has an invalid degree or control point count.`, r + 1 > Je ? "unsupported" : "invalid-input");
    const s = this.int(t, n, 4, 0) === 1;
    let i = 6;
    const a = [];
    for (let p = 0; p < r + o + 2; p++)
      a.push(this.num(t, n, i++));
    const l = [];
    for (let p = 0; p <= r; p++)
      l.push(this.num(t, n, i++));
    const u = [];
    for (let p = 0; p <= r; p++)
      u.push(this.point(t, n, i)), i += 3;
    const f = this.num(t, n, i), c = this.num(t, n, i + 1);
    if (this.checkKnots(t, a), l.some((p) => !(p > 0)))
      throw new P(M`The IGES file is malformed: ${D(t)} has a weight that is not positive.`);
    if (!(c > f) || f < a[o] - 1e-9 * Math.abs(a[o] || 1) || c > a[r + 1] + 1e-9 * Math.abs(a[r + 1] || 1))
      throw new P(M`The IGES file is malformed: ${D(t)} has a parameter range outside its knots.`);
    const h = !s && l.some((p) => Math.abs(p - l[0]) > 1e-12 * l[0]);
    return { kind: "nurbs", degree: o, knots: a, poles: u, weights: h ? l : null, t0: Math.max(f, a[o]), t1: Math.min(c, a[r + 1]) };
  }
  checkKnots(t, n) {
    for (let r = 1; r < n.length; r++)
      if (!(n[r] >= n[r - 1]))
        throw new P(M`The IGES file is malformed: the knots of ${D(t)} decrease.`);
  }
  /** The one curve a surface is built from; `refusal` says which one is composite. */
  single(t, n, r) {
    n.length !== 1 && this.unsupported(t, r);
    const o = n[0];
    return o.reversed ? sn(o.curve) : o.curve;
  }
  // ------------------------------------------------------------ surfaces
  /** The surface entity in parent space, and its natural boundary (when it has one). */
  surface(t, n) {
    const r = this.place(n, t), o = this.params(t);
    switch (t.type) {
      case 128: {
        const s = this.int(t, o, 0), i = this.int(t, o, 1), a = this.int(t, o, 2), l = this.int(t, o, 3);
        if (s < 1 || i < 1 || a < 1 || l < 1 || a > 25 || l > 25 || a > s || l > i)
          throw new P(M`The IGES file is malformed: ${D(t)} has an invalid degree or control point count.`);
        if ((s + 1) * (i + 1) > Je)
          throw new P(M`${D(t)} has more than ${Je} control points.`, "unsupported");
        const u = this.int(t, o, 6, 0) === 1;
        let f = 9;
        const c = [], h = [];
        for (let S = 0; S < s + a + 2; S++)
          c.push(this.num(t, o, f++));
        for (let S = 0; S < i + l + 2; S++)
          h.push(this.num(t, o, f++));
        this.checkKnots(t, c), this.checkKnots(t, h);
        const p = Array.from({ length: s + 1 }, () => []), m = Array.from({ length: s + 1 }, () => []);
        for (let S = 0; S <= i; S++)
          for (let I = 0; I <= s; I++)
            p[I][S] = this.num(t, o, f++);
        for (let S = 0; S <= i; S++)
          for (let I = 0; I <= s; I++)
            m[I][S] = ge(r, this.point(t, o, f)), f += 3;
        if (p.flat().some((S) => !(S > 0)))
          throw new P(M`The IGES file is malformed: ${D(t)} has a weight that is not positive.`);
        const y = this.num(t, o, f, c[a]), g = this.num(t, o, f + 1, c[s + 1]), d = this.num(t, o, f + 2, h[l]), w = this.num(t, o, f + 3, h[i + 1]), x = !u && p.flat().some((S) => Math.abs(S - p[0][0]) > 1e-12 * p[0][0]), $ = { kind: "nurbs", degreeU: a, degreeV: l, knotsU: c, knotsV: h, poles: m, weights: x ? p : null }, v = Math.max(y, c[a]), T = Math.min(g, c[s + 1]), b = Math.max(d, h[l]), E = Math.min(w, h[i + 1]);
        if (!(T > v && E > b))
          throw new P(M`The IGES file is malformed: ${D(t)} has an empty parameter range.`);
        return { surface: $, boundary: () => {
          const S = (I, N, C, R) => ({ curve: { kind: "nurbs", ...Gt($, I, N), t0: Math.min(C, R), t1: Math.max(C, R) }, reversed: C > R });
          return [S("v", b, v, T), S("u", T, b, E), S("v", E, T, v), S("u", v, E, b)];
        } };
      }
      case 108: {
        const s = [this.num(t, o, 0), this.num(t, o, 1), this.num(t, o, 2)], i = this.num(t, o, 3), a = j(s);
        if (!(a > 0))
          throw new P(M`The IGES file is malformed: ${D(t)} has no normal.`);
        const l = Z(s), u = G(l, i / a), f = lt(l), c = J(l, f), h = Fo(ge(r, u), Fe(r, f), Fe(r, c)), p = t.form === 1 ? () => (this.int(t, o, 4, 0) || this.unsupported(t, M("the bounded plane has no boundary curve.")), this.curve(this.ref(t, o, 4), r)) : null;
        return { surface: h, boundary: p };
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
        const s = this.single(t, this.curve(this.ref(t, o, 0), r), M("its directrix is a composite curve; only a single line, arc or B-spline curve is supported there.")), [i] = ue(s), a = Y(s, i), l = ge(r, this.point(t, o, 1)), u = X(l, a);
        if (!(j(u) > 0))
          throw new P(M`The IGES file is malformed: ${D(t)} has a zero-length generatrix.`);
        return { surface: ua(s, u), boundary: () => {
          const f = rt(s, { m: zt.m, t: u }), [c, h] = ue(s), p = Y(s, c), m = Y(s, h);
          return [{ curve: s, reversed: !1 }, { curve: { kind: "line", p: m, q: K(m, u) }, reversed: !1 }, { curve: f, reversed: !0 }, { curve: { kind: "line", p, q: K(p, u) }, reversed: !0 }];
        } };
      }
      default:
        return this.unsupported(t, M("this surface type is not supported."));
    }
  }
  /** 190–198: the analytic surfaces a B-rep face may lie on (unbounded). */
  analytic(t, n, r) {
    const o = (l) => {
      const u = this.ref(t, n, l);
      if (u.type !== 116)
        throw new P(M`The IGES file is malformed: ${D(t)} needs a point (116) as parameter ${l + 1}.`);
      return ge(this.place(r, u), this.point(u, this.params(u), 0));
    }, s = (l) => {
      const u = this.ref(t, n, l);
      if (u.type !== 123)
        throw new P(M`The IGES file is malformed: ${D(t)} needs a direction (123) as parameter ${l + 1}.`);
      const f = Z(Fe(this.place(r, u), this.point(u, this.params(u), 0)));
      if (!(j(f) > 0))
        throw new P(M`The IGES file is malformed: ${D(t)} has a zero direction.`);
      return f;
    }, i = (l, u) => {
      if (!(t.form === 1 && this.int(t, n, u, 0) !== 0))
        return lt(l);
      const c = s(u);
      return Z(X(c, G(l, H(c, l))));
    }, a = ca(r);
    switch (t.type) {
      case 190: {
        const l = o(0), u = s(1), f = i(u, 2);
        return { kind: "plane", o: l, n: u, x: f };
      }
      case 192: {
        const l = o(0), u = s(1), f = this.num(t, n, 2) * a;
        return { kind: "cylinder", o: l, z: u, x: i(u, 3), r: f };
      }
      case 194: {
        const l = o(0), u = s(1), f = this.num(t, n, 2) * a, c = this.num(t, n, 3) * Math.PI / 180;
        if (!(c > 0 && c < Math.PI / 2))
          throw new P(M`The IGES file is malformed: ${D(t)} has a semi-angle outside 0°–90°.`);
        return { kind: "cone", o: l, z: u, x: i(u, 4), r: f, semiAngle: c };
      }
      case 196: {
        const l = o(0), u = this.num(t, n, 1) * a, f = t.form === 1 ? s(2) : Z(Fe(r, [0, 0, 1]));
        return { kind: "sphere", o: l, z: f, x: t.form === 1 ? i(f, 3) : lt(f), r: u };
      }
      default: {
        const l = o(0), u = s(1), f = this.num(t, n, 2) * a, c = this.num(t, n, 3) * a;
        return { kind: "torus", o: l, z: u, x: i(u, 4), major: f, minor: c };
      }
    }
  }
  ruled(t, n, r) {
    let o = this.single(t, this.curve(this.ref(t, n, 0), r), M("its first curve is a composite curve; only a single line, arc or B-spline curve is supported there.")), s = this.single(t, this.curve(this.ref(t, n, 1), r), M("its second curve is a composite curve; only a single line, arc or B-spline curve is supported there."));
    this.int(t, n, 2, 0) === 1 && (s = sn(s));
    const i = this.int(t, n, 3, 0);
    let a, l;
    if (o.kind === "line" && s.kind === "line")
      a = Yn(o), l = Yn(s);
    else if (o.kind === "circle" && s.kind === "circle" && Math.abs(o.a1 - o.a0 - (s.a1 - s.a0)) < 1e-9)
      a = Ct(o), l = Ct(s);
    else if (o.kind === "nurbs" && s.kind === "nurbs")
      a = no(o), l = no(s), (a.degree !== l.degree || a.knots.length !== l.knots.length || a.knots.some((c, h) => Math.abs(c - l.knots[h]) > 1e-9)) && this.unsupported(t, M("its two B-spline curves have different degrees or knots; only compatible curves can be ruled exactly.")), i !== 1 && this.notes.push(M`${D(t)}: ruled by equal parameter (the file asks for equal arc length).`);
    else
      return this.unsupported(t, M("it rules curves of different kinds (or arcs of different sweep); only two lines, two arcs of equal sweep or two compatible B-spline curves can be ruled exactly."));
    const u = a.weights || l.weights ? a.poles.map((c, h) => [a.weights?.[h] ?? 1, l.weights?.[h] ?? 1]) : null;
    return { surface: { kind: "nurbs", degreeU: a.degree, degreeV: 1, knotsU: [...a.knots], knotsV: [0, 0, 1, 1], poles: a.poles.map((c, h) => [c, l.poles[h]]), weights: u }, boundary: () => {
      const [, c] = ue(o), [h] = ue(o), [p, m] = ue(s), y = [{ curve: o, reversed: !1 }], g = { curve: { kind: "line", p: Y(o, c), q: Y(s, m) }, reversed: !1 }, d = { curve: { kind: "line", p: Y(o, h), q: Y(s, p) }, reversed: !0 };
      return y.push(g, { curve: s, reversed: !0 }, d), y;
    } };
  }
  revolution(t, n, r) {
    const o = this.ref(t, n, 0);
    if (o.type !== 110)
      throw new P(M`The IGES file is malformed: the axis of ${D(t)} is not a line (110).`);
    const s = this.single(t, this.curve(o, r), M("its axis is a composite curve; only a single line is supported there."));
    if (s.kind !== "line")
      throw new P(M`The IGES file is malformed: the axis of ${D(t)} is not a line (110).`);
    const i = this.single(t, this.curve(this.ref(t, n, 1), r), M("its generatrix is a composite curve; only a single line, arc or B-spline curve is supported there.")), a = this.num(t, n, 2, 0), l = this.num(t, n, 3, 2 * Math.PI);
    if (!(l > a) || l - a > 2 * Math.PI + 1e-9)
      throw new P(M`The IGES file is malformed: ${D(t)} has invalid start and end angles.`);
    const u = s.p, f = Z(X(s.q, s.p));
    if (!(j(X(s.q, s.p)) > 0))
      throw new P(M`The IGES file is malformed: the axis of ${D(t)} has zero length.`);
    return { surface: la(u, f, i), boundary: () => {
      const [h, p] = ue(i), m = Y(i, h), y = Y(i, p), g = (v) => rt(i, aa(u, f, v)), d = (v) => {
        const T = K(u, G(f, H(X(v, u), f))), b = q(v, T);
        if (b <= 1e-9 * Math.max(1, j(v)))
          return null;
        const E = Z(X(v, T));
        return { kind: "circle", c: T, n: f, x: E, r: b, a0: a, a1: l };
      }, w = [], x = d(m), $ = d(y);
      return x && w.push({ curve: x, reversed: !1 }), w.push({ curve: g(l), reversed: !1 }), $ && w.push({ curve: $, reversed: !0 }), w.push({ curve: g(a), reversed: !0 }), w;
    } };
  }
  // ------------------------------------------------------------ faces
  /** A trimmed (144), bounded (143) or untrimmed surface as one face. */
  face(t, n) {
    const r = this.place(n, t), o = this.params(t);
    if (t.type === 144) {
      const a = this.ref(t, o, 0), { surface: l, boundary: u } = this.surface(a, r), f = this.int(t, o, 1, 0), c = this.count(t, o, 2, 1e5), h = [];
      f === 0 ? (u || this.unsupported(t, M("its surface is unbounded and the trimmed surface gives no outer boundary.")), h.push({ segs: u(), outer: !0 })) : h.push({ segs: this.boundaryCurve(this.ref(t, o, 3), r, l), outer: !0 });
      for (let p = 0; p < c; p++)
        h.push({ segs: this.boundaryCurve(this.ref(t, o, 4 + p), r, l), outer: !1 });
      return { surface: l, loops: h, source: t, color: t.color };
    }
    if (t.type === 143) {
      const a = this.ref(t, o, 1), { surface: l } = this.surface(a, r), u = this.count(t, o, 2, 1e5), f = [];
      for (let c = 0; c < u; c++) {
        const h = this.ref(t, o, 3 + c);
        if (h.type !== 141)
          throw new P(M`The IGES file is malformed: ${D(t)} names a boundary that is not a boundary entity (141).`);
        const p = this.place(r, h), m = this.params(h), y = this.count(h, m, 3, 1e5), g = [];
        let d = 4;
        for (let w = 0; w < y; w++) {
          const x = this.ref(h, m, d), $ = this.int(h, m, d + 1, 1), v = this.count(h, m, d + 2, 1e3), T = this.curve(x, p);
          g.push(...$ === 2 ? T.reverse().map(rn) : T);
          for (let b = 0; b < v; b++)
            this.used.add(Math.abs(this.int(h, m, d + 3 + b)));
          d += 3 + v;
        }
        f.push({ segs: g, outer: c === 0 });
      }
      return f.length || this.unsupported(t, M("the bounded surface has no boundary.")), { surface: l, loops: f, source: t, color: t.color };
    }
    const { surface: s, boundary: i } = this.surface(t, n);
    return i || this.unsupported(t, M("an unbounded surface cannot be a face on its own.")), { surface: s, loops: [{ segs: i(), outer: !0 }], source: t, color: t.color };
  }
  /** A 142 curve on a surface (or a plain curve) bounding a trimmed surface. */
  boundaryCurve(t, n, r) {
    if (t.type !== 142)
      return this.curve(t, n);
    const o = this.place(n, t), s = this.params(t);
    return this.int(t, s, 3, 0) ? this.curve(this.ref(t, s, 3), o) : ((!this.int(t, s, 2, 0) || r.kind !== "nurbs") && this.unsupported(t, M("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only.")), this.curve(this.ref(t, s, 2), zt).map((u) => {
      const [f, c] = ue(u.curve), h = le(u, 0), p = le(u, 1);
      (u.curve.kind !== "line" && !(u.curve.kind === "nurbs" && u.curve.degree === 1 && u.curve.poles.length === 2) || f === c) && this.unsupported(t, M("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only."));
      const m = 1e-9 * Math.max(1, Math.abs(h[0]) + Math.abs(h[1]));
      let y;
      return Math.abs(h[0] - p[0]) <= m ? (y = { kind: "nurbs", ...Gt(r, "u", h[0]), t0: Math.min(h[1], p[1]), t1: Math.max(h[1], p[1]) }, { curve: y, reversed: h[1] > p[1] }) : Math.abs(h[1] - p[1]) <= m ? (y = { kind: "nurbs", ...Gt(r, "v", h[1]), t0: Math.min(h[0], p[0]), t1: Math.max(h[0], p[0]) }, { curve: y, reversed: h[0] > p[0] }) : this.unsupported(t, M("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only."));
    }));
  }
  /** The faces of a shell (514), with the file's orientation flags. */
  shellFaces(t, n, r) {
    if (t.type !== 514)
      throw new P(M`The IGES file is malformed: ${D(t)} is not a shell (514).`);
    const o = this.place(n, t), s = this.params(t), i = this.count(t, s, 0, Kt), a = [];
    for (let l = 0; l < i; l++) {
      const u = this.ref(t, s, 1 + 2 * l), f = this.int(t, s, 2 + 2 * l, 1) !== 0;
      if (u.type !== 510)
        throw new P(M`The IGES file is malformed: ${D(t)} names a face that is not a face (510).`);
      a.push(this.brepFace(u, o, f === r));
    }
    return a;
  }
  brepFace(t, n, r) {
    const o = this.place(n, t), s = this.params(t), i = this.ref(t, s, 0), { surface: a } = this.surface(i, o), l = this.count(t, s, 1, 1e5), u = this.int(t, s, 2, 1) !== 0, f = [];
    for (let c = 0; c < l; c++) {
      const h = this.ref(t, s, 3 + c);
      if (h.type !== 508)
        throw new P(M`The IGES file is malformed: ${D(t)} names a loop that is not a loop (508).`);
      f.push({ segs: this.brepLoop(h, o), outer: u && c === 0 });
    }
    return { surface: a, loops: f, source: t, color: t.color, ...[128, 108, 190].includes(i.type) ? { outward: r } : {} };
  }
  brepLoop(t, n) {
    const r = this.place(n, t), o = this.params(t), s = this.count(t, o, 0, 1e5), i = [];
    let a = 1;
    for (let l = 0; l < s; l++) {
      const u = this.int(t, o, a), f = this.ref(t, o, a + 1), c = this.int(t, o, a + 2), h = this.int(t, o, a + 3, 1) !== 0, p = this.count(t, o, a + 4, 1e3);
      for (let x = 0; x < p; x++)
        this.used.add(Math.abs(this.int(t, o, a + 6 + 2 * x, 0)));
      if (a += 5 + 2 * p, u === 1) {
        this.used.add(f.de);
        continue;
      }
      if (f.type !== 504)
        throw new P(M`The IGES file is malformed: ${D(t)} names an edge list that is not an edge list (504).`);
      const m = this.place(r, f), y = this.params(f), g = this.count(f, y, 0, 1e6);
      if (c < 1 || c > g)
        throw new P(M`The IGES file is malformed: ${D(t)} names edge ${c} of a list of ${g}.`);
      const d = 1 + 5 * (c - 1), w = this.curve(this.ref(f, y, d), m);
      for (const x of [d + 1, d + 3])
        this.used.add(Math.abs(this.int(f, y, x, 0)));
      i.push(...h ? w : w.reverse().map(rn));
    }
    return i;
  }
  // ------------------------------------------------------------ the file
  run() {
    const t = this.file, n = t.global, r = this.roots(), o = [], s = [], i = /* @__PURE__ */ new Map(), a = (v, T) => {
      const b = `${v.type}|${T}`, E = i.get(b) ?? { type: v.type, reason: T, des: [] };
      E.des.push(v.de), i.set(b, E);
    }, l = (v, T, b) => {
      if (v.type === 186) {
        const E = this.place(T, v), S = this.params(v), I = this.int(v, S, 1, 1) !== 0, N = this.count(v, S, 2, 1e3), C = this.shellFaces(this.ref(v, S, 0), E, I), R = [];
        for (let U = 0; U < N; U++)
          R.push(this.shellFaces(this.ref(v, S, 3 + 2 * U), E, this.int(v, S, 4 + 2 * U, 1) !== 0 === I));
        o.push({ faces: C, voids: R, source: v, name: oo(v), color: v.color });
      } else if (v.type === 514) {
        if (v.form !== 1) {
          a(v, M("an open shell, not a solid"));
          return;
        }
        o.push({ faces: this.shellFaces(v, T, !0), voids: [], source: v, name: oo(v), color: v.color });
      } else if (v.type === 408) {
        if (++this.instances > Jn)
          throw new P(M`The IGES file places more than ${Jn} subfigure instances.`, "unsupported");
        if (b > Wt)
          throw new P(M`The IGES file is malformed: subfigures are nested too deep or form a cycle at ${D(v)}.`);
        const E = this.params(v), S = this.ref(v, E, 0);
        if (S.type !== 308)
          throw new P(M`The IGES file is malformed: ${D(v)} does not name a subfigure definition (308).`);
        const I = [this.num(v, E, 1, 0), this.num(v, E, 2, 0), this.num(v, E, 3, 0)], N = this.num(v, E, 4, 1);
        if (!(N > 0))
          throw new P(M`The IGES file is malformed: ${D(v)} has a scale that is not positive.`);
        const C = Bt(this.place(T, v), { m: [N, 0, 0, 0, N, 0, 0, 0, N], t: I }), R = this.place(C, S), U = this.params(S), A = this.count(S, U, 2, 1e6);
        for (let O = 0; O < A; O++)
          l(this.ref(S, U, 3 + O), R, b + 1);
      } else if (v.type === 308)
        a(v, M("a subfigure definition without an instance"));
      else if (ea.has(v.type)) {
        if (v.type === 108 && v.form !== 1 || v.type >= 190) {
          a(v, M("an unbounded surface"));
          return;
        }
        s.push(this.face(v, T));
      } else Qi.has(v.type) ? a(v, M("wireframe geometry (curves and points are not imported)")) : v.type === 124 || v.type === 314 || v.type === 406 || v.type === 402 || v.type === 0 ? a(v, M("not geometry")) : v.type >= 200 ? a(v, M("annotation or structure, not geometry")) : a(v, M("not supported by this reader"));
    };
    for (const v of r) {
      if (v.blank === 1 && v.type !== 408) {
        a(v, M("hidden (blanked)"));
        continue;
      }
      if (v.use === 6 || v.use === 5) {
        a(v, M("construction or parameter-space geometry"));
        continue;
      }
      l(v, this.unit, 0);
    }
    const u = [], f = n.unitsFlag === 3 ? n.unitsName : { 1: "inch", 2: "mm", 4: "foot", 5: "mile", 6: "metre", 7: "km", 8: "mil", 9: "micron", 10: "cm", 11: "microinch" }[n.unitsFlag], c = n.unitMm / n.modelScale;
    u.push(M`IGES file from ${(n.system || n.preprocessor || "an unnamed system").trim()}: ${t.entities.length} entities, units ${f}${c !== 1 ? M` (× ${ut(c)} to millimetres${n.modelScale !== 1 ? M`, model scale ${ut(n.modelScale)}` : ""})` : ""}.`);
    const h = this.tolerance([...o.flatMap((v) => [...v.faces, ...v.voids.flat()]), ...s]), p = { vertices: [], edges: [], bodies: [] }, m = [], y = this.fileName.replace(/\.(igs|iges)$/i, "") || "IGES body";
    let g = 0;
    const d = (v, T, b, E) => {
      if (g += T.faces.length + b.reduce((S, I) => S + I.faces.length, 0), g > Kt)
        throw new P(M`The IGES file's solids have more than ${Kt} faces.`, "unsupported");
      if (p.bodies.length >= Ht)
        throw new P(M`The IGES file holds more than ${Ht} solids; at most ${Ht} can be imported at once.`, "unsupported");
      p.bodies.push({ name: v, shell: T, voids: b }), m.push({ name: v, color: E, faces: T.faces.length });
    }, w = [];
    for (const v of o) {
      const T = new eo(h, p), b = T.shell(v.faces, "solid", D(v.source)), E = v.voids.map((S) => T.shell(S, "solid", D(v.source)));
      d(v.name, b, E, this.color(v.color)), w.push(M`${v.faces.length} faces from ${D(v.source)}`);
    }
    if (s.length) {
      const v = new eo(h, p), T = v.groups(s), b = T.filter((E) => !E.closed);
      if (b.length) {
        const E = b.flatMap((I) => I.faces), S = E.slice(0, 6).map((I) => D(I.source)).join("; ");
        throw new P(M`${E.length} of the file's ${s.length} surfaces do not close into a solid (${b.reduce((I, N) => I + N.openEdges, 0)} open edges; ${S}${E.length > 6 ? " …" : ""}). The exact kernel imports closed solids only, so nothing was imported.`, "unsupported");
      }
      for (const E of T) {
        const S = v.shell(E.faces, "pool", D(E.faces[0].source)), I = new Set(E.faces.map((N) => N.color));
        d("", S, [], I.size === 1 ? this.color(E.faces[0].color) : null), w.push(M`${E.faces.length} surfaces stitched into a closed shell (${[...new Set(E.faces.map((N) => N.source.type))].sort().map((N) => `${N}`).join(", ")})`);
      }
    }
    if (!p.bodies.length) {
      const v = [...i.values()].map((T) => `${T.des.length} × ${T.type}`).join(", ");
      throw new P(M`The IGES file holds no solid and no surfaces that close into one${v ? M` (it holds ${v})` : ""}, so nothing was imported.`, "unsupported");
    }
    const x = m.map((v, T) => v.name || (m.length > 1 ? `${y} ${T + 1}` : y));
    m.forEach((v, T) => {
      v.name = x[T];
    }), p.bodies = p.bodies.map((v, T) => ({ ...v, name: x[T] })), u.push(M`Closed solids: ${p.bodies.length} (${w.join("; ")}).`);
    for (const v of i.values()) {
      const T = v.des.slice(0, 8).join(", ") + (v.des.length > 8 ? " …" : "");
      u.push(M`Not imported: ${v.des.length} × entity ${v.type} (${Do(v.type)}), ${v.reason}: directory entries ${T}.`);
    }
    u.push(...this.notes);
    const $ = Yi(p, this.fileName);
    if ($.length > Qn)
      throw new P(M`The IGES file's solids are larger than ${Qn / 1048576} MiB as STEP.`, "unsupported");
    return { step: $, bodies: m, report: u };
  }
  /** Independent entities not referenced by another entity's structure. */
  roots() {
    const t = /* @__PURE__ */ new Set(), n = (o, s) => {
      const i = this.params(o);
      for (const a of s) {
        const l = ct(i[a]?.text ?? "");
        Number.isInteger(l) && l && t.add(Math.abs(l));
      }
    }, r = (o, s, i = 1) => Array.from({ length: Math.max(0, s) }, (a, l) => o + l * i);
    for (const o of this.file.entities) {
      const s = (i) => {
        const a = ct(this.params(o)[i]?.text ?? "");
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
      return ta[t] ?? null;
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
        for (const l of a.segs)
          for (const u of [le(l, 0), le(l, 0.5)])
            for (let f = 0; f < 3; f++)
              n[f] = Math.min(n[f], u[f]), r[f] = Math.max(r[f], u[f]);
    const o = Number.isFinite(n[0]) ? q(n, r) : 1, s = this.file.global.resolution * this.file.global.unitMm / this.file.global.modelScale;
    return Math.min(Math.max(s, 1e-6 * o, 1e-9), 1e-3 * o || 1e-3);
  }
}
class eo {
  constructor(t, n) {
    W(this, "tol");
    W(this, "model");
    W(this, "grid", /* @__PURE__ */ new Map());
    W(this, "edgeIndex", /* @__PURE__ */ new Map());
    this.tol = t, this.model = n;
  }
  vertex(t) {
    const n = this.tol * 4, r = (c, h, p) => `${c},${h},${p}`, o = Math.floor(t[0] / n), s = Math.floor(t[1] / n), i = Math.floor(t[2] / n);
    let a = -1, l = 1 / 0;
    for (let c = -1; c <= 1; c++)
      for (let h = -1; h <= 1; h++)
        for (let p = -1; p <= 1; p++)
          for (const m of this.grid.get(r(o + c, s + h, i + p)) ?? []) {
            const y = q(this.model.vertices[m].point, t);
            y <= this.tol && y < l && (a = m, l = y);
          }
    if (a >= 0)
      return a;
    const u = this.model.vertices.length;
    this.model.vertices.push({ point: t });
    const f = r(o, s, i);
    return (this.grid.get(f) ?? this.grid.set(f, []).get(f)).push(u), u;
  }
  /** Loops chained head to tail, without degenerate pieces; each piece with its end vertices. */
  chain(t, n) {
    return t.loops.map((r) => {
      let o = r.segs.map((i) => ({ seg: i, from: this.vertex(le(i, 0)), to: this.vertex(le(i, 1)) }));
      if (o = o.filter((i) => !(i.from === i.to && q(le(i.seg, 0.5), this.model.vertices[i.from].point) <= this.tol && q(le(i.seg, 0.25), this.model.vertices[i.from].point) <= this.tol)), !o.length)
        throw new P(M`${n}: a face boundary has no length.`, "unsupported");
      const s = (i) => ({ seg: rn(i.seg), from: i.to, to: i.from });
      o.length > 1 && o[0].to !== o[1].from && o[0].to !== o[1].to && (o[0].from === o[1].from || o[0].from === o[1].to) && (o[0] = s(o[0]));
      for (let i = 1; i < o.length; i++) {
        if (o[i].from === o[i - 1].to)
          continue;
        if (o[i].to === o[i - 1].to) {
          o[i] = s(o[i]);
          continue;
        }
        const a = Math.min(q(this.model.vertices[o[i].from].point, this.model.vertices[o[i - 1].to].point), q(this.model.vertices[o[i].to].point, this.model.vertices[o[i - 1].to].point));
        throw new P(M`${n}: a face boundary is not connected (a gap of ${ut(a)} mm).`, "unsupported");
      }
      if (o[o.length - 1].to !== o[0].from) {
        const i = q(this.model.vertices[o[o.length - 1].to].point, this.model.vertices[o[0].from].point);
        throw new P(M`${n}: a face boundary does not close (a gap of ${ut(i)} mm).`, "unsupported");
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
    const n = Math.max(10 * this.tol, 1e-9), r = (o, s) => Tt(s.seg.curve, le(o.seg, 0.5)) <= n && Tt(o.seg.curve, le(s.seg, 0.5)) <= n;
    for (let o = 0; o < 8; o++) {
      const s = [];
      for (const c of t)
        for (const h of c)
          for (const p of h)
            s.push({ piece: p, loop: h });
      const i = /* @__PURE__ */ new Map(), a = (c) => c.from < c.to ? `${c.from}-${c.to}` : `${c.to}-${c.from}`;
      for (const { piece: c } of s)
        (i.get(a(c)) ?? i.set(a(c), []).get(a(c))).push(c);
      const l = s.filter(({ piece: c }) => !(i.get(a(c)) ?? []).some((h) => h !== c && r(c, h)));
      if (!l.length)
        return;
      const u = [...new Set(l.flatMap(({ piece: c }) => [c.from, c.to]))];
      if (l.length * u.length > 2e6)
        return;
      let f = !1;
      for (const { piece: c, loop: h } of l) {
        const p = c.seg.curve, [m, y] = ue(p);
        for (const g of u) {
          if (g === c.from || g === c.to)
            continue;
          const d = this.model.vertices[g].point, w = St(p, d);
          if (q(Y(p, w), d) > this.tol || q(Y(p, m), d) <= this.tol || q(Y(p, y), d) <= this.tol)
            continue;
          const x = { curve: to(p, m, w), reversed: c.seg.reversed }, $ = { curve: to(p, w, y), reversed: c.seg.reversed }, v = c.seg.reversed ? [{ seg: $, from: c.from, to: g }, { seg: x, from: g, to: c.to }] : [{ seg: x, from: c.from, to: g }, { seg: $, from: g, to: c.to }];
          h.splice(h.indexOf(c), 1, ...v), f = !0;
          break;
        }
      }
      if (!f)
        return;
    }
  }
  /** The model edge a piece runs along (made on first use), and whether it runs the edge's way. */
  edge(t) {
    const n = t.from < t.to ? `${t.from}-${t.to}` : `${t.to}-${t.from}`, r = le(t.seg, 0.5), o = Math.max(10 * this.tol, 1e-9);
    for (const a of this.edgeIndex.get(n) ?? []) {
      const l = this.model.edges[a];
      if (Tt(l.curve, r) > o || ia(t.seg, Y(l.curve, sa(l.curve))) > o)
        continue;
      if (l.start !== l.end)
        return { edge: a, sense: t.from === l.start };
      const u = St(l.curve, le(t.seg, 0.25)), f = St(l.curve, le(t.seg, 0.75));
      return { edge: a, sense: u < f };
    }
    const s = t.seg.reversed ? sn(t.seg.curve) : t.seg.curve, i = this.model.edges.length;
    return this.model.edges.push({ curve: s, start: t.from, end: t.to }), (this.edgeIndex.get(n) ?? this.edgeIndex.set(n, []).get(n)).push(i), { edge: i, sense: !0 };
  }
  /** Faces grouped by shared edges, each group closed or not. */
  groups(t) {
    const n = t.map((a) => this.chain(a, D(a.source)));
    this.splitTJunctions(n);
    const r = t.map((a, l) => l), o = (a) => r[a] === a ? a : r[a] = o(r[a]), s = /* @__PURE__ */ new Map();
    n.forEach((a, l) => {
      for (const u of a)
        for (const f of u) {
          const { edge: c } = this.edge(f);
          (s.get(c) ?? s.set(c, []).get(c)).push(l);
        }
    });
    for (const a of s.values())
      for (const l of a)
        r[o(l)] = o(a[0]);
    const i = /* @__PURE__ */ new Map();
    t.forEach((a, l) => {
      const u = o(l);
      (i.get(u) ?? i.set(u, { faces: [], closed: !0, openEdges: 0 }).get(u)).faces.push(a);
    });
    for (const [a, l] of s)
      if (l.length !== 2) {
        const u = i.get(o(l[0]));
        u.closed = !1, u.openEdges++;
      }
    return [...i.values()];
  }
  /** One closed shell: faces with their loops oriented on their surfaces and against each other. */
  shell(t, n, r) {
    const o = t.map((m) => this.chain(m, D(m.source)));
    this.splitTJunctions(o);
    const s = /* @__PURE__ */ new Map(), i = o.map((m, y) => m.map((g, d) => ({
      edges: g.map((w, x) => {
        const $ = this.edge(w);
        return (s.get($.edge) ?? s.set($.edge, []).get($.edge)).push({ face: y, loop: d, index: x, sense: $.sense }), $;
      }),
      orientation: !0,
      outer: t[y].loops[d].outer
    })));
    let a = 0;
    for (const m of s.values())
      m.length !== 2 && a++;
    if (a)
      throw new P(M`${r}: the shell is not closed (${a} edges are not shared by exactly two faces), so it is not a solid.`, "unsupported");
    const l = t.map(() => !0);
    t.forEach((m, y) => {
      const g = o[y].map((x) => {
        const $ = [];
        for (const T of x) {
          const b = Ro(T.seg.curve);
          for (let E = 0; E < b - 1; E++)
            $.push(le(T.seg, E / (b - 1)));
        }
        const v = qi(m.surface, $, this.tol);
        if (v.gap > Math.max(100 * this.tol, 1e-6))
          throw new P(M`${D(m.source)}: its boundary lies up to ${ut(v.gap)} mm off its surface.`, "unsupported");
        return v;
      }), d = g.filter((x) => x.kind === "wrap"), w = d.length ? d.reduce((x, $) => x + $.across, 0) / d.length : 0;
      g.forEach((x, $) => {
        const v = i[y][$];
        if (x.kind === "closed")
          Math.abs(x.area) > 0 && (v.orientation = x.area > 0 === (v.outer || g.length === 1));
        else if (d.length > 1) {
          const T = x.across < w, b = x.along === "u" ? T ? 1 : -1 : T ? -1 : 1;
          v.orientation = x.advance === b;
        } else if (n === "solid")
          m.outward === !1 && (l[y] = !1);
        else {
          const T = kt(m.surface), b = ra(m.surface, x.along, T), E = x.along === "u" ? b : -b;
          v.orientation = x.advance === E;
        }
      });
    });
    const u = t.map(() => 0), f = t.map(() => !1), c = t.map(() => []), h = (m) => m.sense === i[m.face][m.loop].orientation;
    for (const [, m] of s) {
      const [y, g] = m;
      if (y.face === g.face)
        continue;
      const d = h(y) === h(g);
      c[y.face].push({ face: g.face, same: d }), c[g.face].push({ face: y.face, same: d });
    }
    for (let m = 0; m < t.length; m++) {
      if (f[m])
        continue;
      f[m] = !0;
      const y = [m];
      for (; y.length; ) {
        const g = y.pop();
        for (const { face: d, same: w } of c[g]) {
          const x = u[g] ^ (w ? 1 : 0);
          if (!f[d])
            f[d] = !0, u[d] = x, y.push(d);
          else if (u[d] !== x)
            throw new P(M`${r}: its faces cannot be oriented consistently (the shell is not orientable or its faces are joined wrongly).`, "unsupported");
        }
      }
    }
    if (n === "solid") {
      let m = 0, y = 0;
      if (t.forEach((g, d) => {
        g.outward !== void 0 && (l[d] !== !!u[d] === g.outward ? m++ : y++);
      }), y > m)
        for (let g = 0; g < u.length; g++)
          u[g] ^= 1;
    }
    return { faces: t.map((m, y) => ({
      surface: m.surface,
      sameSense: l[y] !== !!u[y],
      bounds: i[y].map((g) => ({ edges: g.edges, orientation: g.orientation !== !!u[y], outer: g.outer }))
    })) };
  }
}
function ra(e, t, n) {
  const r = t === "u" ? n.v : n.u, o = (s) => {
    const i = [0, 0.25, 0.5, 0.75].map((a) => t === "u" ? de(e, n.u[0] + a * (n.u[1] - n.u[0]), s) : de(e, s, n.v[0] + a * (n.v[1] - n.v[0])));
    return Math.max(...i.map((a) => q(a, i[0])));
  };
  return o(r[1]) < o(r[0]) ? 1 : -1;
}
function to(e, t, n) {
  return e.kind === "line" ? { kind: "line", p: Y(e, t), q: Y(e, n) } : e.kind === "circle" ? { ...e, a0: t, a1: n } : { ...e, t0: t, t1: n };
}
function sa(e) {
  const [t, n] = ue(e);
  return (t + n) / 2;
}
function St(e, t) {
  const [n, r] = ue(e), o = Math.max(32, 2 * Ro(e));
  let s = n, i = 1 / 0;
  for (let u = 0; u <= o; u++) {
    const f = n + (r - n) * u / o, c = q(Y(e, f), t);
    c < i && (i = c, s = f);
  }
  let a = Math.max(n, s - (r - n) / o), l = Math.min(r, s + (r - n) / o);
  for (let u = 0; u < 60; u++) {
    const f = a + (l - a) * 0.382, c = a + (l - a) * 0.618;
    q(Y(e, f), t) < q(Y(e, c), t) ? l = c : a = f;
  }
  return (a + l) / 2;
}
const Tt = (e, t) => q(Y(e, St(e, t)), t), ia = (e, t) => Tt(e.curve, t);
function sn(e) {
  if (e.kind === "line")
    return { kind: "line", p: e.q, q: e.p };
  if (e.kind === "circle") {
    const s = G(e.n, -1), i = J(e.n, e.x), a = K(G(e.x, Math.cos(e.a1)), G(i, Math.sin(e.a1)));
    return { kind: "circle", c: e.c, n: s, x: Z(a), r: e.r, a0: 0, a1: e.a1 - e.a0 };
  }
  const [t, n] = [e.t0, e.t1], r = e.knots.length, o = e.knots.map((s, i) => -e.knots[r - 1 - i]);
  return { kind: "nurbs", degree: e.degree, knots: o, poles: [...e.poles].reverse(), weights: e.weights ? [...e.weights].reverse() : null, t0: -n, t1: -t };
}
function no(e) {
  const t = e.knots[e.degree], n = e.knots[e.poles.length];
  return Math.abs(e.t0 - t) > 1e-9 * (Math.abs(t) + 1) || Math.abs(e.t1 - n) > 1e-9 * (Math.abs(n) + 1) ? e : { ...e, knots: e.knots.map((r) => (r - t) / (n - t)), t0: 0, t1: 1 };
}
function aa(e, t, n) {
  const r = Math.cos(n), o = Math.sin(n), [s, i, a] = t, l = 1 - r, u = [r + s * s * l, s * i * l - a * o, s * a * l + i * o, i * s * l + a * o, r + i * i * l, i * a * l - s * o, a * s * l - i * o, a * i * l + s * o, r + a * a * l];
  return { m: u, t: X(e, Fe({ m: u }, e)) };
}
const ca = (e) => Math.cbrt(Math.abs(e.m[0] * (e.m[4] * e.m[8] - e.m[5] * e.m[7]) - e.m[1] * (e.m[3] * e.m[8] - e.m[5] * e.m[6]) + e.m[2] * (e.m[3] * e.m[7] - e.m[4] * e.m[6])));
function Fo(e, t, n) {
  const r = Z(J(t, n));
  return { kind: "plane", o: e, n: r, x: Z(t) };
}
function la(e, t, n) {
  const r = (o) => K(e, G(t, H(X(o, e), t)));
  if (n.kind === "line") {
    const o = X(n.q, n.p), s = j(o), i = Z(o), a = X(n.p, r(n.p)), l = Math.abs(H(J(t, a), i)) <= 1e-12 * Math.max(1, j(a)) * s / s, u = H(i, t);
    if (l && Math.abs(Math.abs(u) - 1) < 1e-12 && j(a) > 0)
      return { kind: "cylinder", o: r(n.p), z: t, x: Z(a), r: j(a) };
    if (l && Math.abs(u) < 1e-12) {
      const f = r(n.p), c = j(a) > j(X(n.q, r(n.q))) ? Z(a) : Z(X(n.q, r(n.q)));
      return { kind: "plane", o: f, n: t, x: j(c) > 0 ? c : lt(t) };
    }
    if (l) {
      const f = j(a), c = j(X(n.q, r(n.q))), h = f >= c ? n.p : n.q, p = f >= c ? n.q : n.p, m = Math.max(f, c);
      if (m > 0) {
        const y = Z(X(r(h), r(p))), g = j(y) > 0 ? y : t, d = Math.atan2(Math.abs(f - c), Math.abs(H(X(h, p), t)));
        if (d > 1e-12 && d < Math.PI / 2 - 1e-12)
          return { kind: "cone", o: r(h), z: g, x: Z(X(h, r(h))), r: m, semiAngle: d };
      }
    }
  }
  if (n.kind === "circle") {
    const o = Math.abs(H(n.n, t)) < 1e-12, s = X(n.c, r(n.c)), i = o && Math.abs(H(X(n.c, e), n.n)) <= 1e-9 * Math.max(1, n.r);
    if (i && j(s) <= 1e-9 * Math.max(1, n.r))
      return { kind: "sphere", o: n.c, z: t, x: lt(t), r: n.r };
    if (i && j(s) > n.r)
      return { kind: "torus", o: r(n.c), z: t, x: Z(s), major: j(s), minor: n.r };
  }
  return { kind: "revolution", p: e, d: t, curve: n };
}
function ua(e, t) {
  if (e.kind === "line") {
    const n = X(e.q, e.p);
    if (j(J(n, t)) > 0)
      return Fo(e.p, n, t);
  }
  if (e.kind === "circle" && j(J(e.n, Z(t))) < 1e-12) {
    const n = Z(t);
    return { kind: "cylinder", o: e.c, z: n, x: e.x, r: e.r };
  }
  return { kind: "extrusion", curve: e, d: t };
}
const oo = (e) => {
  const t = e.label.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return t && e.subscript ? `${t} ${e.subscript}` : t;
}, ut = (e) => Number(e.toPrecision(6)).toString(), ro = (e) => /\.(igs|iges)$/i.test(e);
function fa(e, t) {
  if (!(e instanceof _))
    return e;
  const n = e.message;
  let r, o;
  const s = (i) => t[Number(i) - 1] ?? i;
  return (r = /^The STEP file's body (\d+)[^]*is an open surface/.exec(n)) ? o = M`The IGES file's solid ${s(r[1])} is an open surface (a sheet), not a closed solid, so nothing was imported.` : (r = /^The STEP file's body (\d+)[^]*is not a valid closed solid/.exec(n)) ? o = M`The IGES file's solid ${s(r[1])} is not a valid closed solid, even after repair, so nothing was imported.` : o = M`The exact kernel could not build the IGES file's solids, so nothing was imported: ${n}`, new _(e.code, o, { cause: e });
}
function ha(e, t, n, r) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new _("invalid-input", M("The IGES file is empty."));
  r?.({ phase: "read", done: 0, total: 1 });
  let o;
  try {
    o = na(t, n);
  } catch (u) {
    throw u instanceof P ? new _(u.code, u.message, { cause: u }) : u;
  }
  const s = o.bodies.map((u) => u.name);
  let i;
  try {
    i = e.importStepBodies(o.step, { maxBodies: an });
  } catch (u) {
    throw fa(u, s);
  }
  if (i.bodies.length !== o.bodies.length)
    throw new _("kernel-failure", M`The exact kernel built ${i.bodies.length} solids from the IGES file's ${o.bodies.length}, so nothing was imported.`);
  const a = i.bodies.length, l = i.bodies.map(({ solid: u }, f) => {
    r?.({ phase: "body", done: f, total: a });
    const { name: c, color: h } = o.bodies[f], p = e.volume(u), m = e.area(u);
    if (!(p > 0) || !(m > 0))
      throw new _("kernel-failure", M`The IGES file's solid ${c} reads inside out (volume ${p}, area ${m}), so nothing was imported.`);
    return { name: c, occurrence: null, color: h, body: _o(e, u, c) };
  });
  return r?.({ phase: "body", done: a, total: a }), { bodies: l, notes: i.notes, report: [...o.report] };
}
const da = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, pa = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function so(e, t, n) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new _("invalid-input", M("The STEP file is empty."));
  if (t.byteLength > It)
    throw new _("unsupported", M`The STEP file is larger than ${It / 1048576} MiB.`);
  let r;
  try {
    r = e.importStepBodies(t, { maxBodies: an });
  } catch (a) {
    throw No(a);
  }
  const o = n.replace(/\.(step|stp)$/i, "") || "STEP body", s = r.bodies.map(({ solid: a, name: l, color: u }, f) => {
    var g, d;
    const c = e.topology(a), h = e.bbox(a), p = e.massProperties(a), m = {}, y = {};
    for (const w of c.faces) {
      const x = m[g = w.surface] ?? (m[g] = { count: 0, areaMm2: 0 });
      x.count++, x.areaMm2 += w.area;
    }
    for (const w of c.edges) {
      const x = y[d = w.curve] ?? (y[d] = { count: 0, lengthMm: 0 });
      x.count++, x.lengthMm += w.length;
    }
    return {
      name: pa(l) || (r.bodies.length > 1 ? `${o} ${f + 1}` : o),
      color: da(u),
      valid: e.isValid(a),
      solids: e.solidCount(a),
      volumeMm3: e.volume(a),
      areaMm2: e.area(a),
      bounds: { min: [...h.min], max: [...h.max] },
      centroid: [...p.centroid],
      principalMoments: [...p.principalMoments].sort((w, x) => w - x),
      faces: { total: c.faces.length, bySurface: m, smallestMm2: c.faces.length ? Math.min(...c.faces.map((w) => w.area)) : 0 },
      edges: {
        total: c.edges.length,
        byCurve: y,
        closed: c.edges.filter((w) => w.closed).length,
        free: c.edges.filter((w) => w.faces.length !== 2).length,
        shortestMm: c.edges.length ? Math.min(...c.edges.map((w) => w.length)) : 0
      }
    };
  }), i = new TextDecoder("latin1").decode(t.subarray(0, 64 * 1024));
  return {
    version: yr,
    file: { name: n, bytes: t.byteLength, sha256: fo(t), header: wr(i) },
    bodies: s,
    notes: [...r.notes],
    totals: { volumeMm3: s.reduce((a, l) => a + l.volumeMm3, 0), areaMm2: s.reduce((a, l) => a + l.areaMm2, 0), faces: s.reduce((a, l) => a + l.faces.total, 0), edges: s.reduce((a, l) => a + l.edges.total, 0) },
    disclaimer: M("Evidence from the exact kernel’s reading of the file: measures and topology as read, not a certificate of the design or of the exporting system.")
  };
}
const Oe = 64, ma = 64 * 1024 * 1024, qt = 5e3, ga = 4e5;
function ya(e, t) {
  let n;
  if (t?.length) {
    n = [...new Set(t)];
    for (const r of n) {
      if (!e.roots.includes(r))
        throw new _("invalid-input", M`Unknown object id: ${r}`);
      const o = e.nodes[r];
      if (o.reference)
        throw new _("invalid-input", M`${o.name} is a reference body and is never exported or measured.`);
      if (o.role === "hole")
        throw new _("invalid-input", M`${o.name} is a hole body; combine it with a solid first.`);
    }
  } else
    n = mr(e).filter((r) => !e.nodes[r].reference && e.nodes[r].role !== "hole");
  if (!n.length)
    throw new _("invalid-input", M("The design has no solid bodies to export"));
  if (n.length > Oe)
    throw new _("invalid-input", M`Exact commands are limited to ${Oe} bodies.`);
  return n;
}
function Et(e, t) {
  const n = /* @__PURE__ */ new Set(), r = (o) => {
    n.has(o) || (n.add(o), gr(e.nodes[o]).forEach(r));
  };
  return t.forEach(r), [...n].map((o) => e.nodes[o]);
}
const wa = (e) => [1, 3, 5].map((t) => parseInt(e.slice(t, t + 2), 16) / 255), va = { rotation: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], translation: [0, 0, 0] };
function Ea(e, t) {
  const n = /* @__PURE__ */ new Map(), r = (o) => [[o[0], o[1], o[2]], [o[3], o[4], o[5]], [o[6], o[7], o[8]]];
  for (const o of t) {
    const s = e.nodes[o];
    if (s?.kind !== "instance" || !t.includes(s.source))
      continue;
    const i = r(mn(e.nodes[s.source].transform.rotation)), a = r(mn(s.transform.rotation)), l = [0, 1, 2].map((h) => [0, 1, 2].map((p) => a[h][0] * i[p][0] + a[h][1] * i[p][1] + a[h][2] * i[p][2])), u = e.nodes[s.source].transform.position, f = s.transform.position, c = [0, 1, 2].map((h) => f[h] - (l[h][0] * u[0] + l[h][1] * u[1] + l[h][2] * u[2]));
    n.set(o, { source: s.source, placement: { rotation: l, translation: c } });
  }
  return n.size ? n : void 0;
}
const xa = (e) => e.length > 0 && e.length <= 1e3 && ![...e].some((t) => t.charCodeAt(0) < 32 || t.charCodeAt(0) === 127);
function Ma(e, t = e.maxMemoryBytes) {
  const n = Object.freeze({ ...Xs, smlib: e.version, licence: e.licence }), r = Po(e), o = (i, a) => {
    const l = wt(i), u = ya(l, a);
    return r.warm(Et(l, u)), { doc: l, targets: u };
  }, s = ({ doc: i, targets: a }, l = {}) => ({ doc: i, targets: a, solids: a.map((u) => {
    const f = fn(e, i, u, { ...l, breps: r });
    if (!e.isValid(f))
      throw new _("kernel-failure", M`${i.nodes[u].name}: the exact result is not a valid closed solid.`);
    return f;
  }) });
  return {
    kernel: e,
    info: n,
    ...t ? { memoryCapBytes: t } : {},
    measure(i, a, l) {
      const u = o(i, a);
      return e.scope(() => {
        const { doc: f, targets: c, solids: h } = s(u, l);
        return { kernel: n, bodies: h.map((p, m) => {
          const y = e.bbox(p), g = e.massProperties(p);
          return { id: c[m], name: f.nodes[c[m]].name, volume: e.volume(p), area: e.area(p), bounds: { min: [...y.min], max: [...y.max] }, centroid: [...g.centroid], solids: e.solidCount(p) };
        }) };
      });
    },
    edges(i, a, l = {}) {
      const u = wt(i), f = [...new Set(a)];
      if (!f.length)
        throw new _("invalid-input", M("Name or select the bodies whose edges to list."));
      if (f.length > Oe)
        throw new _("invalid-input", M`Exact commands are limited to ${Oe} bodies.`);
      for (const c of f)
        if (!u.nodes[c] || !u.roots.includes(c) && !Object.values(u.nodes).some((h) => h.kind === "exact-feature" && h.source === c))
          throw new _("invalid-input", M`Unknown object id: ${c}`);
      return r.warm(Et(u, f)), { kernel: n, bodies: f.map((c) => e.scope(() => {
        const h = nn(e, u, c, { named: !0, limits: l.limits, breps: r }), p = e.topology(h);
        if (p.edges.length > qt)
          throw new _("unsupported", M`${u.nodes[c].name} has ${p.edges.length} edges, more than ${qt} can be listed. Fillet every edge or a face instead.`);
        const m = pn(p);
        return { id: c, name: u.nodes[c].name, edges: p.edges.map((y, g) => {
          const d = m[g];
          return { number: g + 1, curve: y.curve, length: y.length, points: y.points.map((w) => [...w]), ...d.reference ? { reference: d.reference } : { unreferable: d.reason } };
        }) };
      })) };
    },
    featureDisplays(i, a, l = {}) {
      const u = wt(i), f = a?.length ? [...new Set(a)] : pr(u);
      if (f.length > Oe)
        throw new _("invalid-input", M`Exact commands are limited to ${Oe} bodies.`);
      for (const c of f)
        if (u.nodes[c]?.kind !== "exact-feature")
          throw new _("invalid-input", M`${c} is not an exact feature`);
      return r.warm(Et(u, f)), { kernel: n, features: f.map((c) => e.scope(() => ({ id: c, name: u.nodes[c].name, ...Ei(e, u, c, { ...l, breps: r }) }))) };
    },
    drawing(i, a, l = {}) {
      const { doc: u, targets: f } = o(i, a);
      return { kernel: n, ...Ci(e, u, f, { limits: l.limits, breps: r, fatal: io }) };
    },
    section(i, a, l, u = {}) {
      const { doc: f, targets: c } = o(i, a);
      return { kernel: n, ...ki(e, f, c, l, { limits: u.limits, breps: r, fatal: io }) };
    },
    faces(i, a, l = {}, u = !1) {
      const f = wt(i), c = [...new Set(a)];
      if (!c.length)
        throw new _("invalid-input", M("Name or select the bodies whose faces to list."));
      if (c.length > Oe)
        throw new _("invalid-input", M`Exact commands are limited to ${Oe} bodies.`);
      for (const m of c)
        if (!f.roots.includes(m))
          throw new _("invalid-input", M`Unknown object id: ${m}`);
      r.warm(Et(f, c));
      const h = { triangles: ga }, p = (m, y, g) => {
        const d = e.bbox(m), w = Co({ min: [...d.min], max: [...d.max] });
        let x = pt(e, m, { tolerance: w, angleDeg: 15, faces: !0 });
        if (x?.bands && x.planarFallbacks && (x = pt(e, m, { tolerance: w, angleDeg: 15, bands: !1, faces: !0 })), !x?.faceOf || x.indices.length / 3 > g.triangles)
          return {};
        g.triangles -= x.indices.length / 3;
        const $ = new Map(y.map((b, E) => [b.name, E])), T = e.topology(m).faces.map((b) => b.name ? $.get(b.name) ?? -1 : -1);
        return { mesh: { positions: Float32Array.from(x.positions), indices: Uint32Array.from(x.indices), face: Int32Array.from(x.faceOf, (b) => T[b] ?? -1) } };
      };
      return { kernel: n, bodies: c.map((m) => e.scope(() => {
        const y = nn(e, f, m, { named: !0, limits: l.limits, breps: r }), g = /* @__PURE__ */ new Map(), d = e.topology(y);
        let w = 0;
        for (const v of d.faces) {
          if (!v.name || !uo(v.name)) {
            w++;
            continue;
          }
          const T = g.get(v.name), b = { name: v.name, surface: v.surface, area: v.area, point: [...v.point], normal: [...v.normal], ...v.radius !== void 0 ? { radius: v.radius } : {}, ...v.axis ? { axis: { origin: [...v.axis.origin], direction: [...v.axis.direction] } } : {} };
          T ? g.set(v.name, { ...b.area > T.area ? b : T, area: T.area + b.area }) : g.set(v.name, b);
        }
        const x = [...g.values()];
        let $;
        if (d.edges.length <= qt) {
          const v = pn(d);
          $ = d.edges.flatMap((T, b) => {
            const E = v[b].reference;
            if (!E)
              return [];
            const S = { name: dr(E), number: b + 1, length: T.length };
            if (T.curve === "line" && T.points.length >= 2) {
              const I = T.points[0], N = T.points[T.points.length - 1], C = [N[0] - I[0], N[1] - I[1], N[2] - I[2]], R = Math.hypot(C[0], C[1], C[2]);
              return R > 1e-12 ? [{ ...S, curve: "line", point: [I[0], I[1], I[2]], direction: [C[0] / R, C[1] / R, C[2] / R] }] : [];
            }
            return T.curve === "circle" && T.center && T.axis && T.radius !== void 0 ? [{ ...S, curve: "circle", point: [...T.center], direction: [...T.axis], radius: T.radius }] : [];
          });
        }
        return { id: m, name: f.nodes[m].name, faces: x, ...$ ? { edges: $ } : {}, unnamed: w, ...u ? p(y, x, h) : {} };
      })) };
    },
    importStep(i, a, l = {}) {
      const u = l.limits?.maxStepImportBytes;
      if (u !== void 0 && i.byteLength > u)
        throw new _("unsupported", ro(a) ? M`${a} is ${(i.byteLength / 1048576).toFixed(1)} MiB; this device imports IGES files of up to ${Math.round(u / 1048576)} MiB. Import it on a computer.` : M`${a} is ${(i.byteLength / 1048576).toFixed(1)} MiB; this device imports STEP files of up to ${Math.round(u / 1048576)} MiB. Import it on a computer, or split the assembly.`);
      return ro(a) ? { kernel: n, ...e.scope(() => ha(e, i, a, l.progress)) } : { kernel: n, ...e.scope(() => bi(e, i, a, l.progress)) };
    },
    stepEvidence(i, a = {}) {
      if ("bytes" in i) {
        const d = a.limits?.maxStepImportBytes;
        if (d !== void 0 && i.bytes.byteLength > d)
          throw new _("unsupported", M`${i.file} is ${(i.bytes.byteLength / 1048576).toFixed(1)} MiB; this device reads STEP files of up to ${Math.round(d / 1048576)} MiB.`);
        return { kernel: n, evidence: e.scope(() => so(e, i.bytes, i.file)) };
      }
      const l = this.measure(i.doc, i.ids, a), u = l.bodies.map((d) => {
        const w = this.exportStep(i.doc, [d.id], a).step, x = new TextEncoder().encode(w);
        return { id: d.id, bytes: x, evidence: e.scope(() => so(e, x, d.name + ".step")) };
      });
      for (const d of u)
        if (d.evidence.bodies.length !== 1)
          throw new _("kernel-failure", M`The STEP file read back with ${d.evidence.bodies.length} bodies instead of ${1}.`);
      const f = (i.doc.title.replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, "-").trim().slice(0, 230) || "design") + ".step", c = new Uint8Array(u.reduce((d, w) => d + w.bytes.byteLength, 0));
      let h = 0;
      for (const d of u)
        c.set(d.bytes, h), h += d.bytes.byteLength;
      const p = u.map((d) => d.evidence.bodies[0]), m = {
        ...u[0].evidence,
        file: { name: f, bytes: c.byteLength, sha256: fo(c), header: u[0].evidence.file.header },
        bodies: p,
        notes: u.flatMap((d) => d.evidence.notes),
        totals: { volumeMm3: p.reduce((d, w) => d + w.volumeMm3, 0), areaMm2: p.reduce((d, w) => d + w.areaMm2, 0), faces: p.reduce((d, w) => d + w.faces.total, 0), edges: p.reduce((d, w) => d + w.edges.total, 0) }
      }, y = (d, w) => Math.abs(d - w) / Math.max(Math.abs(d), 1e-12), g = l.bodies.map((d, w) => {
        const x = p[w], $ = y(d.volume, x.volumeMm3), v = y(d.area, x.areaMm2);
        return { id: d.id, name: d.name, volumeMm3: d.volume, readVolumeMm3: x.volumeMm3, areaMm2: d.area, readAreaMm2: x.areaMm2, volumeDeviation: $, areaDeviation: v, pass: x.valid && $ <= Dt && v <= Dt };
      });
      return { kernel: n, evidence: { ...m, roundTrip: { tolerance: Dt, bodies: g, pass: g.every((d) => d.pass) } } };
    },
    exportStep(i, a, l) {
      const u = o(i, a);
      return e.scope(() => {
        const { doc: f, targets: c, solids: h } = s(u, l), p = Ea(f, c);
        if (h.length > 1 && !p) {
          const g = h.reduce((w, x) => w + e.solidCount(x), 0), d = e.union(h[0], ...h.slice(1));
          if (e.solidCount(d) !== g) {
            for (let w = 0; w < h.length; w++)
              for (let x = w + 1; x < h.length; x++)
                if (e.solidCount(e.union(h[w], h[x])) < e.solidCount(h[w]) + e.solidCount(h[x]))
                  throw new _("unsupported", M`${f.nodes[c[w]].name} and ${f.nodes[c[x]].name} touch or overlap, so one STEP file would merge them. Export them separately or combine them first.`);
            throw new _("unsupported", M("Selected bodies touch or overlap, so one STEP file would merge them. Export them separately or combine them first."));
          }
        }
        const m = e.exportStep(c.map((g, d) => {
          const w = { name: f.nodes[g].name, color: wa(f.nodes[g].color) }, x = p?.get(g);
          return p ? x ? { ...w, solid: h[c.indexOf(x.source)], placement: x.placement } : { ...w, solid: h[d], placement: va } : { ...w, solid: h[d] };
        }), c.length > 1 && xa(f.title) ? { product: f.title } : {}), y = new TextEncoder().encode(m).byteLength;
        if (y > ma)
          throw new _("unsupported", M("The STEP file exceeds 64 MiB."));
        return { kernel: n, bodies: c.map((g) => ({ id: g, name: f.nodes[g].name })), step: m, bytes: y };
      });
    }
  };
}
let xt;
function ba(e = {}) {
  return xt ?? (xt = Bs(e).then((t) => Ma(t), (t) => {
    throw xt = void 0, t;
  })), xt;
}
function io(e) {
  for (let t = e, n = 0; t && n < 8; t = t.cause, n++) {
    if (typeof WebAssembly < "u" && t instanceof WebAssembly.RuntimeError || t instanceof RangeError && /memory|allocat/i.test(t.message))
      return !0;
    const r = t instanceof Error ? t.message : typeof t == "string" ? t : "";
    if (/\bAborted\(|out of memory|memory access out of bounds|bad_alloc|Cannot enlarge memory|memory may be damaged|kernel crashed/i.test(r))
      return !0;
  }
  return !1;
}
const Sa = (e) => {
  if (!e.section)
    throw new _("invalid-input", M("Give the section axis and up to five cut positions."));
  return e.section;
}, ao = (e) => {
  const t = e.step?.bytes;
  if (t instanceof Uint8Array)
    return t;
  if (t instanceof ArrayBuffer)
    return new Uint8Array(t);
  throw new _("invalid-input", M("Give the STEP file to import."));
};
function Ta(e, t, n = 0, r = {}) {
  const o = performance.now();
  return { ...t.operation === "measure" ? { operation: "measure", ...e.measure(t.document, t.bodies, r) } : t.operation === "feature-display" ? { operation: "feature-display", ...e.featureDisplays(t.document, t.bodies, r) } : t.operation === "edges" ? { operation: "edges", ...e.edges(t.document, t.bodies, r) } : t.operation === "drawing" ? { operation: "drawing", ...e.drawing(t.document, t.bodies, r) } : t.operation === "section" ? { operation: "section", ...e.section(t.document, t.bodies, Sa(t), r) } : t.operation === "import-step" ? { operation: "import-step", ...e.importStep(ao(t), t.step.name, r) } : t.operation === "faces" ? { operation: "faces", ...e.faces(t.document, t.bodies, r, t.faceMesh === !0) } : t.operation === "step-evidence" ? { operation: "step-evidence", ...e.stepEvidence(t.step ? { bytes: ao(t), file: t.step.name } : { doc: t.document, ids: t.bodies }, r) } : { operation: "export-step", ...e.exportStep(t.document, t.bodies, r) }, timing: { loadMs: n, runMs: performance.now() - o, memoryBytes: e.kernel.memory().heap } };
}
function Ra(e = {}) {
  const { limits: t, ...n } = e, r = { ...t && typeof t.maxMemoryBytes == "number" && typeof t.requestTimeoutMs == "number" ? si(t) : {}, ...n }, o = () => new Error(M("Request cancelled"));
  return {
    async run(s, i) {
      if (i?.aborted)
        throw o();
      const a = performance.now(), l = await ba(r), u = performance.now();
      if (i?.aborted || (await new Promise((c) => setTimeout(c, 0)), i?.aborted))
        throw o();
      const f = Ta(l, s, u - a, { limits: t });
      if (i?.aborted)
        throw o();
      return f;
    }
  };
}
export {
  To as CURVED_EDGE_WEIGHT,
  Vs as EXACT_KERNEL_ID,
  Gs as EXACT_KERNEL_PACKAGE,
  js as EXACT_KERNEL_VERSION,
  Pa as EXACT_LIMITS_DESKTOP,
  Ca as EXACT_LIMITS_NONE,
  oi as EXACT_LIMITS_TABLET,
  _ as ExactKernelError,
  it as ExactLoweringError,
  Zi as IGES_ENTITY_NAMES,
  ui as MANY_LOOPS,
  Xn as MAX_DRAWING_EDGES,
  Vn as MAX_DRAWING_FACES,
  on as MAX_DRAWING_TRIANGLES,
  Oe as MAX_EXACT_BODIES,
  Ht as MAX_IGES_BODIES,
  qn as MAX_IGES_ENTITIES,
  Kt as MAX_IGES_FACES,
  Wn as MAX_IGES_IMPORT_BYTES,
  Jn as MAX_IGES_INSTANCES,
  Je as MAX_IGES_POLES,
  qt as MAX_LISTED_EDGES,
  ga as MAX_PICK_TRIANGLES,
  Rn as MAX_POLYHEDRON_FACES,
  Hn as MAX_SECTION_EDGES,
  Oi as MAX_SECTION_PLANES,
  ma as MAX_STEP_BYTES,
  On as MIN_EXACT_SEGMENTS,
  _a as cadScript,
  li as checkExactFeatureCost,
  Po as createBrepCache,
  ba as createExactBackend,
  Ma as createExactBackendFromKernel,
  Ra as createInThreadExactHost,
  Ai as describeExactFace,
  Fn as displayMesh,
  Ao as displayTessellation,
  Co as drawingMeshTolerance,
  Na as evaluateCadScript,
  Pi as exactDrawingBody,
  Ci as exactDrawingData,
  ci as exactFeatureCost,
  Ei as exactFeatureDisplay,
  ri as exactGuardSeconds,
  Xs as exactKernelIdentity,
  si as exactKernelOptions,
  ki as exactSectionData,
  ya as exactTargets,
  pt as facewiseMesh,
  na as igesToStep,
  ha as importIgesBodies,
  bi as importStepBodies,
  io as isFatalExactError,
  ro as isIgesFileName,
  un as lowerCodeShape,
  fn as lowerDocumentBody,
  nn as lowerDocumentNode,
  zi as readIges,
  Si as readStoredBody,
  Oa as resolveExactLimits,
  Ni as resolveFeatureEdges,
  So as revolveProfile,
  Ta as runExactRequest,
  Ri as sectionEdges,
  jn as sketchProfile,
  so as stepFileEvidence,
  _o as storedBody,
  pi as triangulatePolygon
};
