var Ao = Object.defineProperty;
var No = (e, t, n) => t in e ? Ao(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var ne = (e, t, n) => No(e, typeof t != "symbol" ? t + "" : t, n);
import { i as st, k as Ur, l as _o, n as zr, C as Po, o as kn, q as Oo, r as Co, E as Lr, t as S, u as Ro, v as Do, x as Br, y as Ut, z as In, A as ko, B as Fn, S as Fo, D as Uo, F as zo, G as Lo, H as An, I as Bo, J as Go, g as _e, K as Gr, L as jr, N as Vr, O as jo, P as Vo, Q as Ho, R as Xo, U as Ko, V as Wo, W as Un, X as Hr, Y as Yo, Z as qo, _ as Wt, $ as Zo, a0 as Jo, a1 as Qo, a2 as Xr, a3 as lt, a4 as At, a5 as zn, a6 as es, b as ts, a7 as Ln, a8 as ns } from "../geometry.worker-CnyBvn5e.js";
const ut = (e, t) => e.map((n, o) => n - t[o]), Nt = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Bn = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
function rs(e, t) {
  const n = (r) => [t.positions[3 * r], t.positions[3 * r + 1], t.positions[3 * r + 2]];
  let o = 1 / 0;
  for (let r = 0; r < t.indices.length; r += 3) {
    const s = [n(t.indices[r]), n(t.indices[r + 1]), n(t.indices[r + 2])], i = Bn(ut(s[1], s[0]), ut(s[2], s[0])), a = Math.hypot(...i);
    if (a < 1e-18)
      continue;
    let l = !0;
    for (let u = 0; u < 3; u++) {
      const f = s[u], c = ut(s[(u + 1) % 3], f), h = ut([...e], f);
      Nt(Bn(c, h), i) < 0 && (l = !1);
      const d = Math.max(0, Math.min(1, Nt(h, c) / (Nt(c, c) || 1)));
      o = Math.min(o, Math.hypot(...h.map((m, w) => m - d * c[w])));
    }
    l && (o = Math.min(o, Math.abs(Nt(ut([...e], s[0]), i)) / a));
  }
  return o;
}
const os = 1, Yt = 1e-6, _t = (e) => [...e.matchAll(/'((?:[^']|'')*)'/g)].map((t) => t[1].replace(/''/g, "'"));
function ss(e) {
  const t = /HEADER\s*;([\s\S]*?)ENDSEC\s*;/i.exec(e.slice(0, 65536))?.[1] ?? "", n = (c) => new RegExp(`${c}\\s*\\(([\\s\\S]*?)\\)\\s*;`, "i").exec(t)?.[1], o = n("FILE_DESCRIPTION"), r = n("FILE_NAME"), s = n("FILE_SCHEMA"), i = r ? _t(r) : [], a = o ? _t(o) : [], l = (c, h) => h && h.trim() ? { [c]: h.trim().slice(0, 200) } : {}, u = r ? [...r.matchAll(/\(([^()]*)\)/g)].map((c) => c[0]) : [], f = r ? _t(r.replace(/\([^()]*\)/g, "")) : [];
  return {
    schema: s ? _t(s).map((c) => c.trim()).filter(Boolean) : [],
    ...l("description", a[0]),
    ...l("name", i[0]),
    ...l("timestamp", i[1]),
    ...u.length >= 2 ? { ...l("preprocessor", f[2]), ...l("originatingSystem", f[3]) } : {}
  };
}
var _ = class extends Error {
  constructor(t, n, o) {
    super(n, o);
    ne(this, "code");
    this.name = "ExactKernelError", this.code = t;
  }
}, Kr = class {
  constructor(e) {
    this.id = e;
  }
}, is = class {
  constructor(e) {
    this.name = e;
  }
}, as = class {
  constructor(e, t) {
    this.type = e, this.value = t;
  }
}, cs = /^(PRODUCT|PRODUCT_DEFINITION|PRODUCT_DEFINITION_FORMATION|PRODUCT_DEFINITION_FORMATION_WITH_SPECIFIED_SOURCE|PRODUCT_DEFINITION_SHAPE|SHAPE_DEFINITION_REPRESENTATION|NEXT_ASSEMBLY_USAGE_OCCURRENCE|ASSEMBLY_USAGE_OCCURRENCE|PRODUCT_DEFINITION_USAGE|CONTEXT_DEPENDENT_SHAPE_REPRESENTATION|SHAPE_REPRESENTATION_RELATIONSHIP|REPRESENTATION_RELATIONSHIP|CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP|MAPPED_ITEM|REPRESENTATION_MAP|MANIFOLD_SOLID_BREP|BREP_WITH_VOIDS|SHELL_BASED_SURFACE_MODEL|[A-Z_]*REPRESENTATION)$/, Gn = ["SHAPE_REPRESENTATION_RELATIONSHIP", "REPRESENTATION_RELATIONSHIP", "CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP"], ls = /* @__PURE__ */ new Set(["MANIFOLD_SOLID_BREP", "BREP_WITH_VOIDS", "SHELL_BASED_SURFACE_MODEL"]), jn = class {
  constructor(e) {
    ne(this, "at", 0);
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
      const o = /^#(\d+)/.exec(this.text.slice(this.at, this.at + 24));
      if (!o) throw new SyntaxError("bad reference");
      return this.at += o[0].length, new Kr(Number(o[1]));
    }
    if (e === "'") return this.string();
    if (e === ".") {
      const o = this.text.indexOf(".", this.at + 1);
      if (o < 0) throw new SyntaxError("bad enumeration");
      const r = this.text.slice(this.at + 1, o);
      return this.at = o + 1, new is(r);
    }
    if (e === "(") return this.list();
    if (e === '"') {
      const o = this.text.indexOf('"', this.at + 1);
      return this.at = o + 1, null;
    }
    const t = /^[A-Za-z_][A-Za-z0-9_]*/.exec(this.text.slice(this.at, this.at + 200));
    if (t) {
      if (this.at += t[0].length, this.space(), this.text[this.at] !== "(") throw new SyntaxError("bad typed parameter");
      const o = this.list();
      return new as(t[0].toUpperCase(), o.length === 1 ? o[0] : o);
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
      return us(e);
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
function us(e) {
  return e.includes("\\") ? e.replace(/\\X2\\((?:[0-9A-Fa-f]{4})*)\\X0\\/g, (t, n) => String.fromCharCode(...(n.match(/.{4}/g) ?? []).map((o) => parseInt(o, 16)))).replace(/\\X4\\((?:[0-9A-Fa-f]{8})*)\\X0\\/g, (t, n) => String.fromCodePoint(...(n.match(/.{8}/g) ?? []).map((o) => parseInt(o, 16)))).replace(/\\X\\([0-9A-Fa-f]{2})/g, (t, n) => String.fromCharCode(parseInt(n, 16))).replace(/\\S\\(.)/g, (t, n) => String.fromCharCode(n.charCodeAt(0) + 128)).replace(/\\\\/g, "\\") : e;
}
function fs(e) {
  const t = e.replace(/\/\*[\s\S]*?\*\//g, ""), n = t.search(/\bDATA\s*(\([^)]*\))?\s*;/);
  if (n < 0) throw new SyntaxError("no DATA section");
  const o = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map();
  let s = t.indexOf(";", n) + 1;
  const i = t.length;
  for (; s < i; ) {
    let a = s, l = !1;
    for (; a < i; a++) {
      const w = t.charCodeAt(a);
      if (w === 39) l = !l;
      else if (w === 59 && !l) break;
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
      const w = new jn(h);
      w.at = 1;
      const g = /* @__PURE__ */ new Map();
      for (; w.space(), !(h[w.at] === ")" || w.at >= h.length); ) {
        const p = /^[A-Za-z_][A-Za-z0-9_]*/.exec(h.slice(w.at, w.at + 200));
        if (!p) break;
        w.at += p[0].length, w.space(), g.set(p[0].toUpperCase(), w.list());
      }
      r.set(c, g);
      continue;
    }
    const d = /^[A-Za-z_][A-Za-z0-9_]*/.exec(h)?.[0].toUpperCase();
    if (!d || !cs.test(d)) continue;
    const m = new jn(h);
    m.at = d.length, m.space(), o.set(c, { type: d, args: m.list() });
  }
  return { simple: o, complex: r };
}
var Q = (e) => e instanceof Kr ? e.id : void 0, Ye = (e) => typeof e == "string" && e.trim() ? e : void 0;
function hs(e) {
  const { simple: t, complex: n } = fs(e), o = (E) => E === void 0 ? void 0 : t.get(E), r = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map(), i = (E, x) => {
    if (!Array.isArray(x)) return;
    const b = /* @__PURE__ */ new Set();
    for (const I of x) {
      const N = Q(I);
      if (N === void 0) continue;
      b.add(N);
      const C = s.get(N);
      C ? C.push(E) : s.set(N, [E]);
    }
    r.set(E, b);
  };
  for (const [E, x] of t) x.type.endsWith("REPRESENTATION") && x.args.length >= 2 && i(E, x.args[1]);
  for (const [E, x] of n) for (const [b, I] of x) if (b.endsWith("REPRESENTATION") && I.length >= 2 && !r.has(E)) {
    const N = /* @__PURE__ */ new Set();
    for (const C of Array.isArray(I[1]) ? I[1] : []) {
      const D = Q(C);
      D !== void 0 && N.add(D);
    }
    r.set(E, N);
  }
  const a = (E) => {
    const x = o(E);
    if (!x || !x.type.includes("PRODUCT_DEFINITION") || x.type.includes("SHAPE")) return null;
    const b = o(Q(x.args[2])), I = o(Q(b?.args[2]));
    return I ? Ye(I.args[1]) ?? Ye(I.args[0]) ?? null : null;
  }, l = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map();
  for (const [, E] of t) {
    if (E.type !== "SHAPE_DEFINITION_REPRESENTATION") continue;
    const x = o(Q(E.args[0])), b = Q(E.args[1]);
    if (!x || b === void 0) continue;
    const I = Q(x.args[2]), N = o(I);
    if (!N || !N.type.includes("PRODUCT_DEFINITION") || N.type.includes("SHAPE")) continue;
    x.type === "PRODUCT_DEFINITION_SHAPE" && (l.set(I, b), f.set(b, I));
    const C = a(I);
    C && u.set(b, C);
  }
  for (let E = 0; E < 4; E++) {
    let x = !1;
    for (const [, b] of t) {
      if (!Gn.includes(b.type) || b.args.length < 4) continue;
      const I = Q(b.args[2]), N = Q(b.args[3]);
      if (!(I === void 0 || N === void 0))
        for (const [C, D] of [[I, N], [N, I]]) !u.has(C) && u.has(D) && (u.set(C, u.get(D)), x = !0);
    }
    if (!x) break;
  }
  const c = /* @__PURE__ */ new Map();
  for (const [, E] of t) {
    if (E.type !== "CONTEXT_DEPENDENT_SHAPE_REPRESENTATION") continue;
    const x = Q(E.args[0]), b = o(Q(E.args[1])), I = o(Q(b?.args[2]));
    x !== void 0 && I && (I.type.includes("ASSEMBLY_USAGE_OCCURRENCE") || I.type === "PRODUCT_DEFINITION_USAGE") && c.set(x, I);
  }
  const h = /* @__PURE__ */ new Map(), d = (E, x, b) => {
    const I = h.get(E);
    I ? I.push([x, b]) : h.set(E, [[x, b]]);
  };
  for (const [E, x] of n) {
    const b = x.get("REPRESENTATION_RELATIONSHIP"), I = x.get("REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION");
    if (!b || !I) continue;
    const N = Q(b[2]), C = Q(b[3]);
    if (N === void 0 || C === void 0) continue;
    const D = o(Q(I[0]));
    if (D && D.type !== "ITEM_DEFINED_TRANSFORMATION") continue;
    let F = N, A = C;
    const O = c.get(E);
    if (O) {
      const B = Q(O.args[3]), U = Q(O.args[4]);
      (B !== void 0 && l.get(B) === N || U !== void 0 && l.get(U) === C) && ([F, A] = [C, N]);
    }
    const R = O ? { product: a(Q(O.args[4])) ?? u.get(F) ?? null, instance: Ye(O.args[1]) ?? Ye(O.args[0]) ?? null } : { product: u.get(F) ?? null, instance: null };
    d(F, A, R);
  }
  const m = new Set(l.values());
  for (const [E, x] of t)
    if (Gn.includes(x.type) && x.args.length >= 4) {
      const b = Q(x.args[2]), I = Q(x.args[3]);
      if (b === void 0 || I === void 0) continue;
      m.has(b) && !m.has(I) ? d(I, b, null) : m.has(I) && !m.has(b) ? d(b, I, null) : d(I, b, null);
    } else if (x.type === "MAPPED_ITEM") {
      const b = o(Q(x.args[1])), I = Q(b?.args[1]);
      if (I === void 0) continue;
      for (const [N, C] of r) C.has(E) && d(I, N, { product: u.get(I) ?? null, instance: Ye(x.args[0]) ?? null });
    }
  const w = /* @__PURE__ */ new Map(), g = (E, x = 0) => {
    const b = w.get(E);
    if (b) return b;
    const I = h.get(E);
    if (x > 32 || !I) return [[{ product: u.get(E) ?? null, instance: null }]];
    const N = [];
    for (const [D, F] of I) for (const A of g(D, x + 1)) N.push([...A, F]);
    const C = N.length ? N : [[{ product: u.get(E) ?? null, instance: null }]];
    return w.set(E, C), C;
  }, p = /* @__PURE__ */ new Map(), y = (E, x = 0) => {
    if (!p.has(E)) {
      p.set(E, !1);
      let b = m.has(E);
      if (!b && x < 32) {
        for (const [I] of h.get(E) ?? []) if (y(I, x + 1)) {
          b = !0;
          break;
        }
      }
      p.set(E, b);
    }
    return p.get(E);
  }, M = [], T = [], v = [];
  let $ = !1;
  for (const [E, x] of t) {
    if (!ls.has(x.type)) continue;
    const b = s.get(E) ?? [], I = b.filter((O) => y(O)), N = I.length ? I : b;
    let C = "";
    for (const O of N) {
      const R = u.get(O);
      if (R !== void 0) {
        C = R;
        break;
      }
    }
    const D = Ye(x.args[0]) ?? (C || null), F = /* @__PURE__ */ new Set(), A = [];
    for (const O of N) for (const R of g(O)) {
      const B = R.filter((Y) => Y !== null), U = JSON.stringify(B);
      F.has(U) || (F.add(U), A.push(B));
    }
    A.length || A.push([{ product: C || null, instance: null }]);
    for (const O of A)
      O.length > 1 && ($ = !0), M.push(O), T.push(D), v.push(E);
  }
  return { bodies: M, names: T, solids: v, assembly: $ };
}
function ds(e) {
  const t = e.map((r) => [...r]), n = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((s) => r === s ? 1 : 0));
  for (let r = 0; r < 100; r++) {
    let s = 0;
    for (let i = 0; i < 4; i++) for (let a = i + 1; a < 4; a++) s += Math.abs(t[i][a]);
    if (s < 1e-300) break;
    for (let i = 0; i < 4; i++) for (let a = i + 1; a < 4; a++) {
      if (Math.abs(t[i][a]) < 1e-300) continue;
      const l = (t[a][a] - t[i][i]) / (2 * t[i][a]), u = Math.sign(l || 1) / (Math.abs(l) + Math.sqrt(l * l + 1)), f = 1 / Math.sqrt(u * u + 1), c = u * f;
      for (let h = 0; h < 4; h++) {
        const d = t[h][i], m = t[h][a];
        t[h][i] = f * d - c * m, t[h][a] = c * d + f * m;
      }
      for (let h = 0; h < 4; h++) {
        const d = t[i][h], m = t[a][h];
        t[i][h] = f * d - c * m, t[a][h] = c * d + f * m;
      }
      for (let h = 0; h < 4; h++) {
        const d = n[h][i], m = n[h][a];
        n[h][i] = f * d - c * m, n[h][a] = c * d + f * m;
      }
    }
  }
  let o = 0;
  for (let r = 1; r < 4; r++) t[r][r] > t[o][o] && (o = r);
  return [n[0][o], n[1][o], n[2][o], n[3][o]];
}
function ps(e, t) {
  const n = e.length, o = [0, 0, 0], r = [0, 0, 0];
  for (let E = 0; E < n; E++) for (let x = 0; x < 3; x++)
    o[x] += e[E][x] / n, r[x] += t[E][x] / n;
  const s = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let E = 0; E < n; E++) for (let x = 0; x < 3; x++) for (let b = 0; b < 3; b++) s[x][b] += (e[E][x] - o[x]) * (t[E][b] - r[b]);
  const [[i, a, l], [u, f, c], [h, d, m]] = s, w = ds([
    [i + f + m, c - d, h - l, a - u],
    [c - d, i - f - m, a + u, h + l],
    [h - l, a + u, -i + f - m, c + d],
    [a - u, h + l, c + d, -i - f + m]
  ]), g = Math.hypot(...w), [p, y, M, T] = w.map((E) => E / g), v = [
    [1 - 2 * (M * M + T * T), 2 * (y * M - p * T), 2 * (y * T + p * M)],
    [2 * (y * M + p * T), 1 - 2 * (y * y + T * T), 2 * (M * T - p * y)],
    [2 * (y * T - p * M), 2 * (M * T + p * y), 1 - 2 * (y * y + M * M)]
  ], $ = Wr(v, o);
  return { rotation: v, translation: [r[0] - $[0], r[1] - $[1], r[2] - $[2]] };
}
var Wr = (e, t) => [
  e[0][0] * t[0] + e[0][1] * t[1] + e[0][2] * t[2],
  e[1][0] * t[0] + e[1][1] * t[1] + e[1][2] * t[2],
  e[2][0] * t[0] + e[2][1] * t[1] + e[2][2] * t[2]
], Vn = (e, t) => {
  const n = Wr(e.rotation, t);
  return [n[0] + e.translation[0], n[1] + e.translation[1], n[2] + e.translation[2]];
};
function ms(e, t) {
  if (e.length < 3) return !1;
  const n = e[0];
  let o = n, r = 0;
  for (const i of e) {
    const a = Math.hypot(i[0] - n[0], i[1] - n[1], i[2] - n[2]);
    a > r && (r = a, o = i);
  }
  if (r < 1e-6 * t) return !1;
  const s = [o[0] - n[0], o[1] - n[1], o[2] - n[2]];
  for (const i of e) {
    const a = [i[0] - n[0], i[1] - n[1], i[2] - n[2]], l = [s[1] * a[2] - s[2] * a[1], s[2] * a[0] - s[0] * a[2], s[0] * a[1] - s[1] * a[0]];
    if (Math.hypot(l[0], l[1], l[2]) / r > 1e-6 * t) return !0;
  }
  return !1;
}
function gs(e, t, n = 1e-6) {
  if (e.faces !== t.faces || e.edges !== t.edges || e.vertices.length !== t.vertices.length || Math.abs(e.volume - t.volume) > n * Math.max(Math.abs(e.volume), 1)) return null;
  let o = 0;
  for (const c of [...e.vertices, ...t.vertices]) o = Math.max(o, Math.abs(c[0]), Math.abs(c[1]), Math.abs(c[2]));
  o = Math.max(1, o);
  const r = [...e.vertices, e.centroid], s = [...t.vertices, t.centroid];
  if (!ms(r, o)) return null;
  const i = ps(r, s), a = n * o, l = (c, h) => Math.hypot(c[0] - h[0], c[1] - h[1], c[2] - h[2]);
  if (e.vertices.some((c, h) => l(Vn(i, c), t.vertices[h]) > a) || l(Vn(i, e.centroid), t.centroid) > a) return null;
  const u = i.rotation;
  let f = 0;
  for (const c of e.inertia) for (const h of c) f = Math.max(f, Math.abs(h));
  for (let c = 0; c < 3; c++) for (let h = 0; h < 3; h++) {
    let d = 0;
    for (let m = 0; m < 3; m++) for (let w = 0; w < 3; w++) d += u[c][m] * e.inertia[m][w] * u[h][w];
    if (Math.abs(d - t.inertia[c][h]) > 1e-5 * Math.max(f, 1e-12)) return null;
  }
  return i;
}
var L = (e) => {
  throw new _("invalid-input", e);
};
function te(e, ...t) {
  for (const n of t) (typeof n != "number" || !Number.isFinite(n)) && L(`${e} must be finite numbers (got ${String(n)}).`);
}
function fe(e, ...t) {
  te(e, ...t);
  for (const n of t) n > 0 || L(`${e} must be positive (got ${n}).`);
}
function Ot(e, t) {
  if (!Array.isArray(t) || t.length !== 3) return L(`${e} must be a 3-vector.`);
  te(e, ...t);
  const n = Math.hypot(t[0], t[1], t[2]);
  return n > 1e-12 || L(`${e} must be a non-zero vector.`), [t[0] / n, t[1] / n, t[2] / n];
}
function ys(e) {
  const t = e.map((o) => [...o]), n = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let o = 0; o < 64 && !(Math.abs(t[0][1]) + Math.abs(t[0][2]) + Math.abs(t[1][2]) < 1e-30); o++)
    for (const [s, i] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(t[s][i]) < 1e-300) continue;
      const a = (t[i][i] - t[s][s]) / (2 * t[s][i]), l = Math.sign(a || 1) / (Math.abs(a) + Math.sqrt(a * a + 1)), u = 1 / Math.sqrt(l * l + 1), f = l * u;
      for (let c = 0; c < 3; c++) {
        const h = t[c][s], d = t[c][i];
        t[c][s] = u * h - f * d, t[c][i] = f * h + u * d;
      }
      for (let c = 0; c < 3; c++) {
        const h = t[s][c], d = t[i][c];
        t[s][c] = u * h - f * d, t[i][c] = f * h + u * d;
      }
      for (let c = 0; c < 3; c++) {
        const h = n[c][s], d = n[c][i];
        n[c][s] = u * h - f * d, n[c][i] = f * h + u * d;
      }
    }
  return { values: [t[0][0], t[1][1], t[2][2]], vectors: [0, 1, 2].map((o) => [n[0][o], n[1][o], n[2][o]]) };
}
function ws(e, t) {
  const n = new Float64Array(e.length);
  for (let o = 0; o < t.length; o += 3) {
    const r = t[o] * 3, s = t[o + 1] * 3, i = t[o + 2] * 3, a = e[s] - e[r], l = e[s + 1] - e[r + 1], u = e[s + 2] - e[r + 2], f = e[i] - e[r], c = e[i + 1] - e[r + 1], h = e[i + 2] - e[r + 2], d = l * h - u * c, m = u * f - a * h, w = a * c - l * f;
    for (const g of [r, s, i])
      n[g] += d, n[g + 1] += m, n[g + 2] += w;
  }
  for (let o = 0; o < n.length; o += 3) {
    const r = Math.hypot(n[o], n[o + 1], n[o + 2]);
    r > 0 && (n[o] /= r, n[o + 1] /= r, n[o + 2] /= r);
  }
  return n;
}
var ke = (e) => ({ part: e, dispose: () => e.dispose() }), ce = (e, t, n) => ({ sketch: e, outline: t, polygon: n, dispose: () => {
  e.dispose(), t?.dispose();
} }), V = (e) => e?.part ?? L("Not a solid of this kernel."), ee = (e) => e?.sketch ?? L("Not a profile of this kernel."), zt = (e) => e?.outline, Hn = (e) => e?.polygon, Ee = (e) => [e[0], e[1], e[2]];
function k(e, t) {
  try {
    return t();
  } catch (n) {
    if (n instanceof _) throw n;
    const o = n instanceof Error ? n.message : String(n);
    throw new _("kernel-failure", `SMLib ${e} failed: ${o}`, { cause: n });
  }
}
function Ms(e) {
  return { sm: e, solid: (o, r) => {
    if (!(r instanceof e.Part)) throw new _("kernel-failure", `SMLib ${o} did not produce a solid (got ${r?.constructor?.name ?? typeof r}).`);
    return ke(r);
  }, face: (o, r) => {
    const { faceNormal: s, outermost: i } = Array.isArray(r) ? { faceNormal: r, outermost: !1 } : r, a = Ot("Face normal", s), l = (f) => {
      const c = f.center();
      return c.x * a[0] + c.y * a[1] + c.z * a[2];
    }, u = [...o.faces()].filter((f) => {
      if (!f.isPlanar) return !1;
      const c = f.normalAt();
      return c.x * a[0] + c.y * a[1] + c.z * a[2] > 1 - 1e-9;
    });
    return i && u.length ? u.sort((f, c) => l(c) - l(f))[0] : (u.length !== 1 && L(`Expected exactly one planar face with outward normal [${a.join(", ")}], found ${u.length}.`), u[0]);
  } };
}
var xt = 1e-7, Xn = 0.1, ie = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], he = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], ae = (e, t) => [e[0] * t, e[1] * t, e[2] * t], re = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Yr = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Lt = (e) => Math.sqrt(re(e, e)), ve = (e, t) => Lt(ie(e, t)), Nn = (e) => ae(e, 1 / Lt(e));
function vs(e, t, n, o) {
  const r = ie(e, t), s = Math.cos(o), i = Math.sin(o);
  return he(t, he(he(ae(r, s), ae(Yr(n, r), i)), ae(n, re(n, r) * (1 - s))));
}
function qr(e) {
  let t = 0, n = [0, 0, 0], o = [0, 0, 0];
  for (let r = 0; r < e.length; r++) {
    const s = e[r], i = e[(r + 1) % e.length], a = ve(s, i);
    t += a, n = he(n, ae(he(s, i), a / 2)), o = he(o, [(s[1] - i[1]) * (s[2] + i[2]), (s[2] - i[2]) * (s[0] + i[0]), (s[0] - i[0]) * (s[1] + i[1])]);
  }
  return { pos: ae(n, 1 / t), axis: Nn(o) };
}
function Kn(e, t, n) {
  let o = he(e, ie(n.pos, t.pos)), r = t.axis, s = n.axis;
  const i = Math.acos(Math.max(-1, Math.min(1, re(r, s))));
  if (i <= 1e-4 || i >= Math.PI - 1e-4) return o;
  const a = ie(n.pos, t.pos);
  re(a, r) < -1e-7 && (r = ae(r, -1)), re(a, s) < 1e-7 && (s = ae(s, -1));
  const l = Yr(r, s), u = he(ae(s, re(a, r)), ae(r, -re(a, s))), f = re(u, r), c = re(u, s), h = f * c > 0 && Math.abs(f) > 1e-4 && Math.abs(c) > 1e-4 ? -1 : 1, d = Math.acos(Math.max(-1, Math.min(1, re(r, s) / (Lt(r) * Lt(s)))));
  return o = vs(o, n.pos, Nn(l), d * h), o;
}
function xs(e, t, n, o) {
  const r = ie(t, e), s = ie(o, n), i = ie(e, n), a = re(r, r), l = re(r, s), u = re(s, s), f = re(r, i), c = re(s, i), h = a * u - l * l;
  if (!(h <= 1e-24 * a * u))
    return { s: (l * c - u * f) / h, t: (a * c - l * f) / h };
}
function Wn(e, t, n) {
  const o = ie(n, t);
  return re(ie(e, t), o) / re(o, o);
}
function Es(e, t, n) {
  const o = [1 / 0, 1 / 0, 1 / 0], r = [-1 / 0, -1 / 0, -1 / 0];
  for (const { p: c } of e) for (let h = 0; h < 3; h++)
    o[h] = Math.min(o[h], c[h]), r[h] = Math.max(r[h], c[h]);
  const s = Math.hypot(r[0] - o[0], r[1] - o[1], r[2] - o[2]), i = he(t, ae(Nn(ie(n, t)), s)), a = [], l = (c) => c > 0 && c < 1;
  for (const c of e) for (const h of [t, i]) a.push({ vertex: c, p: c.p, d: ve(h, c.p) });
  for (let c = 0; c < e.length; c++) {
    const h = e[c].p, d = e[(c + 1) % e.length].p;
    for (const m of [t, i]) {
      const w = Wn(m, h, d);
      if (l(w)) {
        const g = he(h, ae(ie(d, h), w));
        a.push({ edge: c, t: w, p: g, d: ve(m, g) });
      }
    }
  }
  for (const c of e) {
    const h = Wn(c.p, t, i);
    l(h) && a.push({ vertex: c, p: c.p, d: ve(c.p, he(t, ae(ie(i, t), h))) });
  }
  for (let c = 0; c < e.length; c++) {
    const h = e[c].p, d = e[(c + 1) % e.length].p, m = xs(t, i, h, d);
    if (!m || !l(m.s) || !l(m.t)) continue;
    const w = he(h, ae(ie(d, h), m.t));
    a.push({ edge: c, t: m.t, p: w, d: ve(w, he(t, ae(ie(i, t), m.s))) });
  }
  if (!a.length) return;
  const u = Math.min(...a.map((c) => c.d));
  let f;
  for (const c of a) c.d <= u + xt && (!f || ve(n, c.p) < ve(n, f.p)) && (f = c);
  return f;
}
function Yn(e, t, n, o, r) {
  const s = Es(e, t, n);
  if (!s) return;
  if (s.vertex) return s.vertex;
  const i = s.edge, a = e[i], l = e[(i + 1) % e.length], u = s.t;
  let f;
  if (u < Xn ? f = a : 1 - u < Xn && (f = l), f && !o(f)) return f;
  const c = ve(a.p, l.p);
  if (u * c < xt || (1 - u) * c < xt) return f;
  const h = { id: r(), p: s.p };
  return e.splice(i + 1, 0, h), h;
}
function bs(e, t = "authored") {
  const n = e.length;
  if (n < 2) return e.map((g) => [...g]);
  if (e.every((g) => g.length === e[0].length)) return t === "closest" ? Ss(e) : e.map((g) => [...g]);
  let o = 0;
  const r = () => o++, s = e.map((g) => g.map((p) => ({ id: r(), p }))), i = e.map(qr), a = e.reduce((g, p) => g + p.length, 0), l = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Set();
  for (let g = n - 1; g > 0; g--) {
    const p = [...s[g]];
    if (p.length > a) return;
    for (const y of p) {
      const M = Kn(y.p, i[g], i[g - 1]);
      if (ve(M, i[g - 1].pos) <= xt) continue;
      const T = Yn(s[g - 1], i[g - 1].pos, M, (v) => u.has(v.id), r);
      if (!T) return;
      l.set(y.id, T.id), u.add(T.id);
    }
  }
  const f = /* @__PURE__ */ new Map();
  for (const [g, p] of l) f.has(p) || f.set(p, g);
  const c = /* @__PURE__ */ new Map(), h = /* @__PURE__ */ new Map();
  for (const g of s[0]) {
    const p = [g.id];
    h.set(g.id, g.id);
    let y = g.id;
    for (; p.length < n && f.has(y) && (y = f.get(y), y !== g.id); )
      p.push(y), h.set(y, g.id);
    c.set(g.id, p);
  }
  const d = s[0].length;
  for (let g = 0; g < n - 1; g++) {
    const p = [...s[g]];
    if (p.length > a || p.length > d) return;
    for (const y of p) {
      const M = h.get(y.id);
      if (M === void 0) return;
      const T = c.get(M), v = new Set(s[g + 1].map((x) => x.id));
      if (T.some((x) => v.has(x))) continue;
      const $ = Kn(y.p, i[g], i[g + 1]);
      if (ve($, i[g + 1].pos) <= xt) continue;
      const E = Yn(s[g + 1], i[g + 1].pos, $, (x) => h.has(x.id), r);
      if (!E) return;
      T.push(E.id), h.set(E.id, M);
    }
  }
  const m = s[0], w = [m.map((g) => g.p)];
  for (let g = 1; g < n; g++) {
    const p = s[g];
    if (p.length !== m.length) return;
    const y = c.get(m[0].id)?.[g], M = c.get(m[1].id)?.[g], T = p.findIndex((x) => x.id === y), v = p.findIndex((x) => x.id === M);
    if (T < 0 || v < 0) return;
    const $ = p.length, E = (T + 1) % $ === v ? 1 : (v + 1) % $ === T ? -1 : 0;
    if (!E) return;
    w.push(Array.from({ length: $ }, (x, b) => p[((T + E * b) % $ + $) % $].p));
  }
  return w;
}
function Ss(e) {
  return Jr(e).map((t, n) => Zr(e[n], t));
}
var Zr = (e, { start: t, forward: n }) => Array.from({ length: e.length }, (o, r) => e[n ? (t + r) % e.length : ((t - r) % e.length + e.length) % e.length]);
function Jr(e, t = e.map(qr)) {
  const n = t[0], o = [{ start: 0, forward: !0 }];
  let r = e[0], s = n.pos;
  for (let i = 1; i < e.length; i++) {
    const a = e[i], l = a.length;
    let u = t[i].pos;
    const f = ie(u, s);
    u = ie(u, ae(n.axis, re(f, n.axis)));
    const c = ie(s, u);
    let h = 1 / 0, d = 0, m = !0;
    const w = (p) => {
      let y = 0;
      for (let M = 0; M < l; M++) y += ve(r[M], he(a[p(M)], c));
      return y;
    };
    for (let p = 0; p < l; p++) {
      const y = w((T) => (p + T) % l);
      y < h && (h = y, d = p, m = !0);
      const M = w((T) => ((p - T) % l + l) % l);
      M < h && (h = M, d = p, m = !1);
    }
    const g = { start: d, forward: m };
    o.push(g), r = Zr(a, g), s = u;
  }
  return o;
}
var _n = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], hn = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Te = (e) => [e.x, e.y, e.z], Et = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return t > 1e-15 ? [e[0] / t, e[1] / t, e[2] / t] : null;
}, Oe = (e, ...t) => {
  const n = [e[0], e[1], e[2]];
  for (const [o, r] of t)
    n[0] += o * r[0], n[1] += o * r[1], n[2] += o * r[2];
  return n;
};
function Ts(e) {
  const t = e.bbox(), n = Math.max(1, t.diagonal), o = 1e-7 * n, r = { min: [1 / 0, 1 / 0, 1 / 0], max: [-1 / 0, -1 / 0, -1 / 0], tol: o };
  for (const s of e.vertices()) be(r, [s.x, s.y, s.z]);
  for (const s of e.edges({ seams: !0 })) $s(s, r);
  for (const s of e.faces()) _s(s, r);
  return Number.isFinite(r.min[0]) ? { min: r.min, max: r.max } : { min: [t.min.x, t.min.y, t.min.z], max: [t.max.x, t.max.y, t.max.z] };
}
function be(e, t) {
  for (let n = 0; n < 3; n++)
    t[n] < e.min[n] && (e.min[n] = t[n]), t[n] > e.max[n] && (e.max[n] = t[n]);
}
var Tt = (e, t) => t.some((n, o) => n < e.min[o] - e.tol || n > e.max[o] + e.tol), Qr = (e, t) => t.some((n) => Tt(e, [n.x, n.y, n.z]));
function $s(e, t) {
  be(t, Te(e.start)), be(t, Te(e.end));
  const n = e.geomType;
  if (n === "line" || n === "circle" && Is(e, t)) return;
  let o = null;
  try {
    if (o = e.nurbs(), !Qr(t, o.points)) return;
  } catch {
  }
  qn(n === "bspline" && o ? Ns(o) : { t0: 0, t1: 1, spans: 1, at: (r) => Te(e.pointAt(r)) }, t);
}
function Is(e, t) {
  const n = Te(e.arcCenter), o = Et(Te(e.normal)), r = e.radius;
  if (!o) return !1;
  for (const s of _n) {
    const i = Et(Oe(s, [-hn(s, o), o]));
    if (i)
      for (const a of [1, -1]) {
        const l = Oe(n, [a * r, i]);
        Tt(t, l) && (e.isClosed || e.distanceTo(l) <= t.tol) && be(t, l);
      }
  }
  return !0;
}
function qn(e, t) {
  const n = Math.min(1024, Math.max(64, 8 * e.spans)), o = (e.t1 - e.t0) / n, r = [], s = (i) => i === n ? e.t1 : e.t0 + i * o;
  for (let i = 0; i <= n; i++) {
    const a = e.at(s(i));
    r.push(a), be(t, a);
  }
  for (let i = 0; i < 3; i++) for (const a of [1, -1]) {
    let l = 0;
    for (let f = 1; f <= n; f++) a * r[f][i] > a * r[l][i] && (l = f);
    As((f) => {
      const c = e.at(f);
      return be(t, c), a * c[i];
    }, s(Math.max(0, l - 1)), s(Math.min(n, l + 1)));
  }
}
function As(e, t, n) {
  const o = (Math.sqrt(5) - 1) / 2, r = 1e-12 * Math.max(1, Math.abs(t), Math.abs(n));
  let s = n - o * (n - t), i = t + o * (n - t), a = e(s), l = e(i);
  for (let u = 0; u < 60 && n - t > r; u++)
    a < l ? (t = s, s = i, a = l, i = t + o * (n - t), l = e(i)) : (n = i, i = s, l = a, s = n - o * (n - t), a = e(s));
}
function Ns(e) {
  const t = e.degree, n = e.knots, o = e.points.length - 1, r = e.weights, s = e.points.map((c, h) => {
    const d = r ? r[h] : 1;
    return [c.x * d, c.y * d, c.z * d, d];
  }), i = n[t], a = n[o + 1];
  let l = 0;
  for (let c = t; c <= o; c++) n[c + 1] > n[c] && l++;
  const u = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]), f = (c) => {
    c = Math.min(a, Math.max(i, c));
    let h = t;
    for (; h < o && n[h + 1] <= c; ) h++;
    for (let m = 0; m <= t; m++) for (let w = 0; w < 4; w++) u[m][w] = s[m + h - t][w];
    for (let m = 1; m <= t; m++) for (let w = t; w >= m; w--) {
      const g = n[w + h - t], p = n[w + 1 + h - m] - g, y = p > 0 ? (c - g) / p : 0;
      for (let M = 0; M < 4; M++) u[w][M] = (1 - y) * u[w - 1][M] + y * u[w][M];
    }
    const d = u[t];
    return [d[0] / d[3], d[1] / d[3], d[2] / d[3]];
  };
  return { t0: i, t1: a, spans: Math.max(1, l), at: f };
}
function _s(e, t) {
  const n = e.geomType;
  if (n === "plane" || n === "cylinder" || n === "cone" || n === "extrusion") return;
  const o = (r) => Tt(t, r) && e.distanceTo(r) <= t.tol;
  if (n === "sphere") return Ps(e, t, o);
  if (!(n === "torus" && Os(e, t, o)) && !e.isPlanar) {
    try {
      const r = e.nurbs();
      if (r.degrees[0] === 1 || r.degrees[1] === 1 || !Qr(t, r.points.flat())) return;
    } catch {
    }
    Rs(e, t);
  }
}
function Ps(e, t, n) {
  const o = Te(e.axis.origin), r = e.radius;
  for (const s of _n) for (const i of [1, -1]) {
    const a = Oe(o, [i * r, s]);
    n(a) && be(t, a);
  }
}
function Os(e, t, n) {
  const o = e.axis, r = Te(o.origin), s = Et(Te(o.direction)), i = e.majorRadius, a = e.radius;
  if (!s) return !1;
  for (const l of _n) {
    const u = Et(Oe(l, [-hn(l, s), s]));
    if (u && Math.abs(hn(l, s)) < 1 - 1e-12)
      for (const f of [1, -1]) for (const c of [1, -1]) {
        const h = Oe(r, [f * i, u], [c * a, l]);
        n(h) && be(t, h);
      }
    else Cs(r, s, i, a, t, n);
  }
  return !0;
}
function Cs(e, t, n, o, r, s) {
  const i = Et(Math.abs(t[0]) < 0.9 ? Oe([1, 0, 0], [-t[0], t]) : Oe([0, 1, 0], [-t[1], t])), a = [t[1] * i[2] - t[2] * i[1], t[2] * i[0] - t[0] * i[2], t[0] * i[1] - t[1] * i[0]];
  for (const l of [1, -1])
    if (Tt(r, Oe(e, [l * o, t])))
      for (let u = 0; u < 72; u++) {
        const f = 2 * Math.PI * u / 72, c = Oe(e, [n * Math.cos(f), i], [n * Math.sin(f), a], [l * o, t]);
        if (s(c)) {
          be(r, c);
          break;
        }
      }
}
function Rs(e, t) {
  const o = [];
  for (let r = 0; r <= 24; r++) for (let s = 0; s <= 24; s++) o.push({ u: r / 24, v: s / 24, p: Te(e.positionAt(r / 24, s / 24)) });
  for (let r = 0; r < 3; r++) for (const s of [1, -1]) {
    const a = o.filter((u) => Tt(t, u.p)).sort((u, f) => s * f.p[r] - s * u.p[r]).find((u) => e.distanceTo(u.p) <= t.tol);
    if (!a) continue;
    be(t, a.p);
    const l = Ds(e, a, r, s, 1 / 24);
    e.distanceTo(l) <= t.tol && be(t, l);
  }
}
function Ds(e, t, n, o, r) {
  let { u: s, v: i } = t, a = o * t.p[n], l = t.p;
  for (let u = r; u > 1e-9; u /= 2)
    for (let f = !0, c = 0; f && c < 64; c++) {
      f = !1;
      for (const [h, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const m = Math.min(1, Math.max(0, s + h * u)), w = Math.min(1, Math.max(0, i + d * u)), g = Te(e.positionAt(m, w));
        o * g[n] > a && (s = m, i = w, a = o * g[n], l = g, f = !0);
      }
    }
  return l;
}
var Zn = 1024, De = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], pe = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Bt = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
function eo(e) {
  const n = 1e-9 * Math.max(1, ...e.flatMap((s) => s.map(Math.abs))), o = ks(e, n);
  if (o.length > Zn) throw new _("unsupported", `Hull of ${o.length} distinct vertices exceeds the exact hull budget (${Zn}).`);
  if (o.length < 4) throw new _("invalid-input", "A hull needs at least four non-coplanar points.");
  const r = Fs(o, n);
  return Us(o, r, Math.min(n, 1e-9));
}
function ks(e, t) {
  const n = Math.max(t * 4, 1e-300), o = /* @__PURE__ */ new Map(), r = [];
  for (const s of e) {
    const i = s.map((u) => Math.floor(u / n));
    let a = !1;
    for (let u = -1; u <= 1 && !a; u++) for (let f = -1; f <= 1 && !a; f++) for (let c = -1; c <= 1 && !a; c++)
      for (const h of o.get(`${i[0] + u},${i[1] + f},${i[2] + c}`) ?? []) if (Math.hypot(...De(s, h)) <= t) {
        a = !0;
        break;
      }
    if (a) continue;
    const l = i.join(",");
    (o.get(l) ?? o.set(l, []).get(l)).push(s), r.push(s);
  }
  return r;
}
function Jn(e, t, n, o) {
  const r = Bt(De(e[n], e[t]), De(e[o], e[t])), s = Math.hypot(...r), i = s > 0 ? [r[0] / s, r[1] / s, r[2] / s] : [0, 0, 0], a = [(e[t][0] + e[n][0] + e[o][0]) / 3, (e[t][1] + e[n][1] + e[o][1]) / 3, (e[t][2] + e[n][2] + e[o][2]) / 3];
  return { v: [t, n, o], n: i, d: pe(i, a), area: s / 2, alive: !0 };
}
function Fs(e, t) {
  const n = e.length;
  let o = 0;
  for (let p = 1; p < n; p++) e[p][0] < e[o][0] && (o = p);
  let r = -1, s = -1;
  for (let p = 0; p < n; p++) {
    const y = Math.hypot(...De(e[p], e[o]));
    y > s && (s = y, r = p);
  }
  let i = -1;
  s = -1;
  const a = De(e[r], e[o]);
  for (let p = 0; p < n; p++) {
    const y = Math.hypot(...Bt(a, De(e[p], e[o])));
    y > s && (s = y, i = p);
  }
  if (!(s > t * Math.hypot(...a))) throw new _("invalid-input", "The hull is flat (all points collinear).");
  const l = Jn(e, o, r, i);
  let u = -1;
  s = -1;
  for (let p = 0; p < n; p++) {
    const y = Math.abs(pe(l.n, e[p]) - l.d);
    y > s && (s = y, u = p);
  }
  if (!(s > t)) throw new _("invalid-input", "The hull is flat (all points coplanar).");
  const f = [], c = /* @__PURE__ */ new Map(), h = (p, y, M) => {
    const T = Jn(e, p, y, M), v = f.length;
    return f.push(T), c.set(p * n + y, v), c.set(y * n + M, v), c.set(M * n + p, v), v;
  }, d = (p) => {
    const y = f[p];
    y.alive = !1;
    const [M, T, v] = y.v;
    for (const $ of [M * n + T, T * n + v, v * n + M]) c.get($) === p && c.delete($);
  };
  pe(l.n, e[u]) - l.d > 0 ? (h(o, i, r), h(o, r, u), h(r, i, u), h(i, o, u)) : (h(o, r, i), h(o, u, r), h(r, u, i), h(i, u, o));
  const m = /* @__PURE__ */ new Set([o, r, i, u]), w = e.reduce((p, y) => [p[0] + y[0] / n, p[1] + y[1] / n, p[2] + y[2] / n], [0, 0, 0]), g = [...e.keys()].filter((p) => !m.has(p)).sort((p, y) => Math.hypot(...De(e[y], w)) - Math.hypot(...De(e[p], w)));
  for (const p of g) {
    const y = e[p];
    let M = -1, T = t;
    for (let x = 0; x < f.length; x++) {
      const b = f[x];
      if (!b.alive) continue;
      const I = pe(b.n, y) - b.d;
      I > T && (T = I, M = x);
    }
    if (M < 0) continue;
    const v = /* @__PURE__ */ new Set([M]), $ = [M];
    for (; $.length; ) {
      const x = $.pop(), [b, I, N] = f[x].v;
      for (const [C, D] of [[b, I], [I, N], [N, b]]) {
        const F = c.get(D * n + C);
        F === void 0 || v.has(F) || pe(f[F].n, y) - f[F].d > t && (v.add(F), $.push(F));
      }
    }
    const E = [];
    for (const x of v) {
      const [b, I, N] = f[x].v;
      for (const [C, D] of [[b, I], [I, N], [N, b]]) {
        const F = c.get(D * n + C);
        (F === void 0 || !v.has(F)) && E.push([C, D]);
      }
    }
    for (const x of v) d(x);
    for (const [x, b] of E) h(x, b, p);
  }
  return f.filter((p) => p.alive);
}
function Us(e, t, n) {
  const o = e.length, r = /* @__PURE__ */ new Map();
  t.forEach((h, d) => {
    const [m, w, g] = h.v;
    r.set(m * o + w, d), r.set(w * o + g, d), r.set(g * o + m, d);
  });
  const s = new Array(t.length).fill(-1), i = [], a = [...t.keys()].sort((h, d) => t[d].area - t[h].area);
  for (const h of a) {
    if (s[h] >= 0) continue;
    const { n: d, d: m } = t[h], w = i.length, g = [h];
    s[h] = w;
    for (let y = 0; y < g.length; y++) {
      const [M, T, v] = t[g[y]].v;
      for (const [$, E] of [[M, T], [T, v], [v, M]]) {
        const x = r.get(E * o + $);
        if (x === void 0 || s[x] >= 0) continue;
        const b = t[x];
        pe(b.n, d) < 1 - 1e-6 || b.v.some((I) => Math.abs(pe(d, e[I]) - m) > n) || (s[x] = w, g.push(x));
      }
    }
    const p = g.length > 1 ? zs(g.map((y) => t[y].v), o) : t[h].v.slice();
    if (p) i.push(p);
    else {
      s[h] = w, i.push(t[h].v.slice());
      for (const y of g.slice(1))
        s[y] = i.length, i.push(t[y].v.slice());
    }
  }
  const l = /* @__PURE__ */ new Map();
  for (const h of i) for (const d of h) l.set(d, (l.get(d) ?? 0) + 1);
  const u = i.map((h) => {
    const d = h.filter((m) => (l.get(m) ?? 0) > 2);
    return d.length >= 3 ? d : h;
  }), f = [...new Set(u.flat())].sort((h, d) => h - d), c = new Map(f.map((h, d) => [h, d]));
  return { points: f.map((h) => e[h]), faces: u.map((h) => h.map((d) => c.get(d))) };
}
function zs(e, t) {
  const n = /* @__PURE__ */ new Set();
  for (const [i, a, l] of e) for (const [u, f] of [[i, a], [a, l], [l, i]]) n.add(u * t + f);
  const o = /* @__PURE__ */ new Map();
  for (const i of n) {
    const a = Math.floor(i / t), l = i % t;
    if (!n.has(l * t + a)) {
      if (o.has(a)) return null;
      o.set(a, l);
    }
  }
  const r = o.keys().next().value, s = [r];
  for (let i = o.get(r); i !== r; i = o.get(i)) {
    if (i === void 0 || s.length > o.size) return null;
    s.push(i);
  }
  return s.length === o.size ? s : null;
}
function Ls(e, t, n = 1e-9) {
  const o = [];
  for (const r of t) {
    const s = Bs(e, r);
    if (r.length === 3 || !s) {
      o.push([...r]);
      continue;
    }
    const i = r.reduce((a, l) => a + pe(s, e[l]), 0) / r.length;
    if (r.every((a) => Math.abs(pe(s, e[a]) - i) <= n)) {
      o.push([...r]);
      continue;
    }
    o.push(...Gs(e, r, s));
  }
  return o;
}
function Bs(e, t) {
  const n = [0, 0, 0];
  for (let r = 0; r < t.length; r++) {
    const s = e[t[r]], i = e[t[(r + 1) % t.length]];
    n[0] += (s[1] - i[1]) * (s[2] + i[2]), n[1] += (s[2] - i[2]) * (s[0] + i[0]), n[2] += (s[0] - i[0]) * (s[1] + i[1]);
  }
  const o = Math.hypot(...n);
  return o > 0 ? [n[0] / o, n[1] / o, n[2] / o] : null;
}
function Gs(e, t, n) {
  const o = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], r = Bt(n, o), s = Math.hypot(...r), i = [r[0] / s, r[1] / s, r[2] / s], a = Bt(n, i), l = new Map(t.map((m) => [m, [pe(e[m], i), pe(e[m], a)]])), u = (m, w, g) => {
    const [p, y] = l.get(m), [M, T] = l.get(w), [v, $] = l.get(g);
    return (M - p) * ($ - y) - (T - y) * (v - p);
  }, f = (m, w, g, p) => u(w, g, m) >= 0 && u(g, p, m) >= 0 && u(p, w, m) >= 0, c = [...t], h = [];
  let d = 0;
  for (; c.length > 3 && d++ < 10 * t.length * t.length; ) {
    let m = !1;
    for (let w = 0; w < c.length; w++) {
      const g = c[(w + c.length - 1) % c.length], p = c[w], y = c[(w + 1) % c.length];
      if (!(u(g, p, y) <= 0) && !c.some((M) => M !== g && M !== p && M !== y && f(M, g, p, y))) {
        h.push([g, p, y]), c.splice(w, 1), m = !0;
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
function js(e, t) {
  const n = Math.max(1, ...e.flatMap((r) => r.map(Math.abs))), o = 1e-9 * n;
  for (const r of t) {
    const s = [0, 0, 0];
    for (let u = 0; u < r.length; u++) {
      const f = e[r[u]], c = e[r[(u + 1) % r.length]];
      s[0] += (f[1] - c[1]) * (f[2] + c[2]), s[1] += (f[2] - c[2]) * (f[0] + c[0]), s[2] += (f[0] - c[0]) * (f[1] + c[1]);
    }
    const i = Math.hypot(...s);
    if (!(i > 0)) return !1;
    const a = [s[0] / i, s[1] / i, s[2] / i], l = pe(a, e[r[0]]);
    if (r.some((u) => Math.abs(pe(a, e[u]) - l) > o) || e.some((u) => pe(a, u) - l > o)) return !1;
  }
  return !0;
}
function Vs(e) {
  const t = e.length;
  if (t < 4) return null;
  let n = 1;
  for (const r of e) n = Math.max(n, Math.abs(r[0]), Math.abs(r[1]));
  const o = Hs(e, 1e-9 * n);
  for (let r = 0; r < t; r++) {
    for (let s = r + 2; s < t; s++) {
      const i = r === 0 && s === t - 1 ? null : o.edgesCross(r, s);
      if (i) return { edges: [r, s], at: i };
    }
    for (let s = 0; s < t; s++) if (o.passesThrough(r, s)) return { edges: [r, (s - 1 + t) % t], at: [e[s][0], e[s][1]] };
  }
  return null;
}
function Hs(e, t) {
  const n = e.length, o = (a) => e[(a % n + n) % n], r = (a, l, u) => {
    const f = Math.hypot(l[0] - a[0], l[1] - a[1]), c = f <= t ? 0 : ((l[0] - a[0]) * (u[1] - a[1]) - (l[1] - a[1]) * (u[0] - a[0])) / f;
    return Math.abs(c) <= t ? 0 : Math.sign(c);
  }, s = (a, l, u) => {
    const f = Math.hypot(l[0] - a[0], l[1] - a[1]), c = ((u[0] - a[0]) * (l[0] - a[0]) + (u[1] - a[1]) * (l[1] - a[1])) / f;
    return c > t && c < f - t;
  }, i = (a, l, u, f) => {
    for (let c = 1; c < n; c++) {
      const h = r(a, l, o(u + f * c));
      if (h) return h;
    }
    return 0;
  };
  return {
    /** Where edges i and j cross in their interiors, or null. */
    edgesCross(a, l) {
      const u = o(a), f = o(a + 1), c = o(l), h = o(l + 1);
      if (r(u, f, c) * r(u, f, h) >= 0 || r(c, h, u) * r(c, h, f) >= 0) return null;
      const d = (f[0] - u[0]) * (h[1] - c[1]) - (f[1] - u[1]) * (h[0] - c[0]), m = ((c[0] - u[0]) * (h[1] - c[1]) - (c[1] - u[1]) * (h[0] - c[0])) / d;
      return [u[0] + m * (f[0] - u[0]), u[1] + m * (f[1] - u[1])];
    },
    /** Whether vertex k lies inside edge i and the outline passes there from one side to the other. */
    passesThrough(a, l) {
      if (l === a || l === (a + 1) % n) return !1;
      const u = o(a), f = o(a + 1), c = o(l);
      return r(u, f, c) !== 0 || !s(u, f, c) ? !1 : i(u, f, l, -1) * i(u, f, l, 1) < 0;
    }
  };
}
var me = (e) => [e[0], e[1], 0];
function Xs(e, t, n) {
  let o = t;
  const r = [], s = (i, a) => ((!Array.isArray(a) || a.length !== 2) && L(`${i} must be a 2D point.`), te(i, a[0], a[1]), a);
  for (const i of n) {
    const a = i.kind === "spline" ? s("Spline point", i.through.at(-1) ?? L("A spline needs at least one point.")) : s("Path point", i.to);
    i.kind === "line" ? r.push(e.Line(me(o), me(a))) : i.kind === "arc" ? r.push(e.ThreePointArc(me(o), me(s("Arc point", i.via)), me(a))) : i.kind === "radiusArc" ? (te("Arc radius", i.radius), r.push(e.RadiusArc(me(o), me(a), i.radius))) : i.kind === "sagittaArc" ? (te("Arc sagitta", i.sagitta), r.push(e.SagittaArc(me(o), me(a), i.sagitta))) : i.kind === "spline" ? r.push(e.Spline(me(o), ...i.through.map((l) => me(s("Spline point", l))))) : L(`Unknown path segment kind '${i.kind}'.`), o = a;
  }
  return Math.hypot(o[0] - t[0], o[1] - t[1]) > 1e-9 && r.push(e.Line(me(o), me(t))), r;
}
function Qn(e, t) {
  const n = Vs(t);
  if (!n) return;
  const [o, r] = n.at.map((s) => +s.toPrecision(6));
  L(`The ${e} crosses itself at (${o}, ${r}), so it bounds no region. Reorder its points so no edges cross, or give each region its own contour.`);
}
function Ks(e) {
  const t = [];
  for (const n of e) {
    const o = n.pointAt(0), r = n.pointAt(1), i = Math.abs(n.length - Math.hypot(r.x - o.x, r.y - o.y)) <= 1e-9 * Math.max(1, n.length) ? 1 : 32;
    for (let a = 0; a < i; a++) {
      const l = a ? n.pointAt(a / i) : o;
      t.push([l.x, l.y]);
    }
  }
  return t;
}
function Ws(e) {
  return {
    polygon(t) {
      (!Array.isArray(t) || !t.length) && L("A polygon profile needs at least one contour.");
      for (const n of t) {
        (!Array.isArray(n) || n.length < 3) && L("Each polygon contour needs at least three points.");
        for (const o of n) te("Polygon points", o[0], o[1]);
        Qn("polygon contour", n);
      }
      return k("Polygon", () => {
        const n = t.map((r) => e.Polygon(r.map((s) => [s[0], s[1]]))).sort((r, s) => s.area - r.area), o = t.length === 1 ? t[0].filter((r, s, i) => s < i.length - 1 || r[0] !== i[0][0] || r[1] !== i[0][1]) : void 0;
        return ce(n.length === 1 ? n[0] : e.xor(n[0], ...n.slice(1)), void 0, o?.map((r) => [r[0], r[1], 0]));
      });
    },
    circle(t) {
      return fe("Circle radius", t), k("Circle", () => ce(e.Circle(t)));
    },
    rectangle(t, n, o) {
      return fe("Rectangle size", t, n), k("Rectangle", () => ce(o ? e.Rectangle(t, n) : e.Rectangle(t, n, { align: "min" })));
    },
    roundedRectangle(t, n, o) {
      return fe("Rounded rectangle size and radius", t, n, o), o >= Math.min(t, n) / 2 && L("The corner radius must be below half the short side."), k("RoundedRectangle", () => ce(e.RoundedRectangle(t, n, o)));
    },
    path(t, n) {
      return (!Array.isArray(n) || !n.length) && L("A path profile needs at least one segment."), te("Path start", ...Array.isArray(t) ? t : [NaN]), k("path", () => {
        const o = Xs(e, t, n), r = Ks(o);
        Qn("path outline", r);
        const s = r.length === o.length ? r.map(([i, a]) => [i, a, 0]) : void 0;
        return ce(e.makeFace(new e.Wire(o)), new e.Wire(o), s);
      });
    },
    text(t, n) {
      (typeof t != "string" || !t.length) && L("Text must be a non-empty string."), fe("Text size", n);
      try {
        return ce(e.Text(t, n));
      } catch (o) {
        if (o instanceof e.FontError) throw new _("unsupported", `Text needs a font, and this package ships none (the upstream default font is left out): ${o.message}`, { cause: o });
        return k("Text", () => {
          throw o;
        });
      }
    },
    union: (t, ...n) => k("fuse (2D)", () => ce(n.length ? e.fuse(ee(t), ...n.map(ee)) : ee(t))),
    subtract: (t, ...n) => k("cut (2D)", () => ce(n.length ? e.cut(ee(t), ...n.map(ee)) : ee(t))),
    intersect: (t, ...n) => k("intersect (2D)", () => ce(n.length ? e.intersect(ee(t), ...n.map(ee)) : ee(t))),
    hull: (...t) => (t.length || L("A hull needs at least one profile."), k("Hull (2D)", () => ce(e.Hull(...t.map(ee))))),
    translate: (t, [n, o]) => (te("Profile offset", n, o), k("translate (2D)", () => ce(ee(t).translate([n, o, 0])))),
    rotate: (t, n) => (te("Profile angle", n), k("rotate (2D)", () => ce(ee(t).rotate(e.Axis.Z, n)))),
    scale: (t, [n, o]) => (te("Profile scale", n, o), (n === 0 || o === 0) && L("A zero profile scale flattens the profile."), k("scale (2D)", () => ce(ee(t).scale([n, o, 1])))),
    offset: (t, n, o) => (te("Profile offset distance", n), k("offset (2D)", () => ce(e.offset(ee(t), n, { corners: o ? "round" : "sharp" })))),
    bounds: (t) => {
      const n = ee(t).bbox();
      return { min: [n.min.x, n.min.y], max: [n.max.x, n.max.y] };
    },
    area: (t) => k("area (2D)", () => ee(t).area)
  };
}
var Pe = (e) => [e.x, e.y, e.z], er = (e) => e._identity(), tr = 48;
function Ys(e) {
  const t = e.degree, n = e.knots, o = e.points.length - 1, r = e.weights, s = e.points.map((u, f) => {
    const c = r ? r[f] : 1;
    return [u.x * c, u.y * c, u.z * c, c];
  }), i = n[t], a = n[o + 1], l = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]);
  return (u) => {
    const f = Math.min(a, Math.max(i, i + u * (a - i)));
    let c = t;
    for (; c < o && n[c + 1] <= f; ) c++;
    for (let d = 0; d <= t; d++) for (let m = 0; m < 4; m++) l[d][m] = s[d + c - t][m];
    for (let d = 1; d <= t; d++) for (let m = t; m >= d; m--) {
      const w = n[m + c - t], g = n[m + 1 + c - d] - w, p = g > 0 ? (f - w) / g : 0;
      for (let y = 0; y < 4; y++) l[m][y] = (1 - p) * l[m - 1][y] + p * l[m][y];
    }
    const h = l[t];
    return [h[0] / h[3], h[1] / h[3], h[2] / h[3]];
  };
}
function qs(e, t) {
  const n = Pe(e.start), o = Pe(e.end);
  if (t === "line") return [n, o];
  let r = (a) => Pe(e.pointAt(a)), s = 16;
  if (t === "circle") {
    const a = e.length / (2 * Math.PI * Math.max(e.radius, 1e-12));
    s = Math.max(4, Math.min(tr, Math.ceil(48 * a)));
  } else if (t === "bspline")
    try {
      const a = e.nurbs(), l = Ys(a), u = l(0), f = (c, h) => Math.hypot(c[0] - h[0], c[1] - h[1], c[2] - h[2]);
      r = f(u, n) <= f(u, o) ? l : (c) => l(1 - c), s = Math.max(8, Math.min(tr, 4 * (a.points.length - a.degree)));
    } catch {
    }
  const i = [n];
  for (let a = 1; a < s; a++) i.push(r(a / s));
  return i.push(o), i;
}
function Zs(e) {
  const t = [...e.faces()], n = /* @__PURE__ */ new Map(), o = t.map((s, i) => {
    n.set(er(s), i);
    const a = s.geomType, l = s.interiorPoint(), u = { index: i, name: s.name, surface: a, area: s.area, point: Pe(l), normal: Pe(s.normalAt(l)) };
    if (a === "cylinder" || a === "cone" || a === "sphere" || a === "torus") {
      const f = s.axis;
      return { ...u, radius: s.radius, axis: { origin: Pe(f.origin), direction: Pe(f.direction) } };
    }
    return u;
  }), r = [...e.edges()].map((s, i) => {
    const a = s.geomType, l = qs(s, a), u = [...s.faces()].map((c) => n.get(er(c))).filter((c) => c !== void 0), f = { index: i, curve: a, faces: u, length: s.length, closed: s.isClosed, points: l };
    return a === "circle" ? { ...f, radius: s.radius, center: Pe(s.arcCenter), axis: Pe(s.normal) } : f;
  });
  return { faces: o, edges: r };
}
function Js(e, t) {
  const n = [...e.faces()];
  if (t.length !== n.length) throw new RangeError(`nameFaces: ${t.length} names for ${n.length} faces.`);
  const o = t.flatMap((s, i) => s === null ? [] : [i]);
  return o.length ? e._withFaceAttrs("named", o.map((s) => n[s]), null, o.map((s) => t[s])) : e;
}
function Qs(e, t) {
  const n = [...e.edges()];
  if (!t.length) throw new RangeError("Select at least one edge.");
  if (new Set(t).size !== t.length) throw new RangeError("Each edge may be selected once.");
  return t.map((o) => {
    if (!Number.isInteger(o) || o < 0 || o >= n.length) throw new RangeError(`Edge index ${o} is not an edge of this solid (it has ${n.length}).`);
    return n[o];
  });
}
var ei = 0.01, ti = 10, ni = "MIT AND Apache-2.0", je = 65536, dn, qe, ri = () => new URL("" + new URL("smlibwasm-Bw7fxXQ_.wasm", import.meta.url).href, import.meta.url);
async function oi(e) {
  if (e.wasmModule) return e.wasmModule;
  if (e.wasmBinary) return e.wasmBinary;
  const t = ri(), n = e.locateFile ? e.locateFile("smlibwasm.wasm", new URL(".", t).href) : t.href, o = !!globalThis.process?.versions?.node;
  if (n.startsWith("file:") || o && !/^[a-z]+:/i.test(n)) {
    const { readFile: s } = await import("../geometry.worker-CnyBvn5e.js").then(function(a) {
      return a.a9;
    }), { fileURLToPath: i } = await import("../geometry.worker-CnyBvn5e.js").then(function(a) {
      return a.a9;
    });
    return s(n.startsWith("file:") ? i(n) : n);
  }
  const r = await fetch(n);
  if (!r.ok) throw new Error(`fetching ${n}: ${r.status} ${r.statusText}`);
  return new Uint8Array(await r.arrayBuffer());
}
var Ae = { module: "a", name: "D" };
function si(e, t, n) {
  const o = Math.floor(t / je);
  return (r, s) => {
    let i;
    const a = r[Ae.module], l = a?.[Ae.name];
    return a && typeof l == "function" && (a[Ae.name] = (u) => {
      i = u >>> 0;
      try {
        return l(u);
      } finally {
        i = void 0;
      }
    }), (async () => {
      if (!a || typeof l != "function") throw new Error(`the loader has no heap-resize import ${Ae.module}.${Ae.name} to hold the memory ceiling with`);
      const u = await oi(e), f = u instanceof WebAssembly.Module ? u : await WebAssembly.compile(u);
      if (!WebAssembly.Module.imports(f).some((m) => m.module === Ae.module && m.name === Ae.name && m.kind === "function"))
        throw new Error(`the module imports no function ${Ae.module}.${Ae.name}: it is not the pinned smlibwasm build`);
      const c = await WebAssembly.instantiate(f, r), h = Object.values(c.exports).find((m) => m instanceof WebAssembly.Memory);
      if (!h) throw new Error("the module exports no memory");
      if (h.buffer.byteLength > o * je) throw new Error(`the memory ceiling ${t} bytes is below the module's initial ${h.buffer.byteLength} bytes`);
      const d = h.grow.bind(h);
      Object.defineProperty(h, "grow", {
        configurable: !0,
        value: (m) => {
          const w = h.buffer.byteLength / je;
          if (i === void 0 || Math.ceil(i / je) > o || w >= o) throw new RangeError(`WebAssembly memory ceiling of ${o * je} bytes reached`);
          return d(Math.min(m, o - w));
        }
      }), s(c);
    })().catch((u) => n(u instanceof Error ? u : new Error(String(u)))), {};
  };
}
async function ii(e) {
  const { init: t } = await import("./chunk-WNM5TYC5-DPBFlphI.js").then(function(s) {
    return s.c;
  }), { maxMemoryBytes: n, ...o } = e, r = { ...o };
  delete r.guardSeconds;
  try {
    if (n === void 0) return await t(r);
    (!(n > 0) || !Number.isFinite(n)) && L("maxMemoryBytes must be a positive number of bytes.");
    const s = Math.floor(n / je) * je;
    if (qe)
      return s !== qe.bytes && L(`The kernel was loaded with a memory ceiling of ${qe.bytes} bytes; it loads once per process or worker.`), await qe.loaded;
    let i = () => {
    };
    const a = new Promise((u, f) => {
      i = f;
    }), l = Promise.race([t({ instantiateWasm: si(r, n, i) }), a]);
    qe = { bytes: s, loaded: l };
    try {
      const u = await l;
      return dn = s, u;
    } catch (u) {
      throw qe = void 0, u;
    }
  } catch (s) {
    throw s instanceof _ ? s : new _("invalid-input", `Could not load SMLib: ${s instanceof Error ? s.message : String(s)}`, { cause: s });
  }
}
var nr = (e) => {
  const t = e.tolerance ?? ei, n = e.angleDeg ?? ti;
  return fe("Tessellation tolerance and angle", t, n), { tolerance: t, angle: n };
};
function ai({ sm: e, solid: t }) {
  return {
    box(n) {
      return fe("Box size", ...n), k("Box", () => t("Box", e.Box(n[0], n[1], n[2])));
    },
    cylinder(n, o) {
      return fe("Cylinder radius and height", n, o), k("Cylinder", () => t("Cylinder", e.Cylinder(n, o)));
    },
    cone(n, o, r) {
      return te("Cone radii", n, o), fe("Cone height", r), (n < 0 || o < 0 || !(n > 0 || o > 0)) && L("Cone radii must be non-negative and not both zero."), k("Cone", () => t("Cone", n === o ? e.Cylinder(n, r) : e.Cone(n, o, r)));
    },
    sphere(n) {
      return fe("Sphere radius", n), k("Sphere", () => t("Sphere", e.Sphere(n)));
    },
    torus(n, o) {
      return fe("Torus radii", n, o), o >= n && L("The tube radius must be smaller than the major radius."), k("Torus", () => t("Torus", e.Torus(n, o)));
    },
    polyhedron(n, o) {
      (!Array.isArray(n) || n.length < 4 || !Array.isArray(o) || o.length < 4) && L("A polyhedron needs at least four points and four faces.");
      for (const r of n) te("Polyhedron points", r[0], r[1], r[2]);
      for (const r of o) (!Array.isArray(r) || r.length < 3 || r.some((s) => !Number.isInteger(s) || s < 0 || s >= n.length)) && L("Polyhedron faces must index at least three existing points.");
      return k("stitch (polyhedron)", () => e.scope(() => {
        const r = Ls(n, o).map((i) => {
          const a = i.map((l) => Ee(n[l]));
          return e.makeFace(e.Polyline(...a, a[0]));
        }), s = e.stitch(...r);
        return (!(s instanceof e.Part) || !s.isValid()) && L("The polyhedron faces do not close around a valid solid."), ke(s);
      }));
    }
  };
}
function to(e, t, n) {
  return (bs(t, n) ?? L("The loft sections cannot be matched vertex to vertex.")).map((r) => new e.Wire(r.map((s, i) => e.Line(Ee(s), Ee(r[(i + 1) % r.length])))));
}
var ci = 1e-6, Be = (e) => [e.x, e.y, e.z];
function li(e, t) {
  const n = t.map((a, l) => ui(a, l));
  if (n.every((a) => a.every((l) => l.geomType === "line")))
    return to(e, n.map((a) => a.map((l) => Be(l.start))), "closest");
  if (n.some((a) => a.length !== n[0].length))
    throw new _("unsupported", `Loft pairing 'closest' matches sections with different edge counts (${n.map((a) => a.length).join(", ")}) only when every edge is straight; these have curved edges. Use pairing 'authored', or give the sections equal edge counts.`);
  const o = (a) => a.some((l, u) => {
    const f = a[(u + a.length - 1) % a.length].tangentAt(1), c = l.tangentAt(0);
    return Math.acos(Math.max(-1, Math.min(1, f.x * c.x + f.y * c.y + f.z * c.z))) > ci;
  });
  if (!n.some(o)) return;
  const r = n.map((a) => ({ pos: fi(a), axis: [0, 0, 1] })), s = Jr(n.map((a) => a.map((l) => Be(l.start))), r), i = t.map((a) => !!zt(a.profile));
  return n.map((a, l) => {
    const { start: u, forward: f } = s[l], c = a.length, h = Array.from({ length: c }, (d, m) => f ? a[(u + m) % c] : a[((u - 1 - m) % c + c) % c]);
    return new e.Wire(h.map((d) => {
      const [m, w] = f ? [d.start, d.end] : [d.end, d.start];
      if (d.geomType === "line") return e.Line(Be(m), Be(w));
      if (d.geomType === "circle") return e.ThreePointArc(Be(m), Be(d.pointAt(0.5)), Be(w));
      if (f && i[l]) return d;
      throw new _("unsupported", `Loft pairing 'closest' would run section ${l + 1} ${f ? "from another vertex" : "the other way round"}, and it has a ${d.geomType} edge, which this kernel re-starts only as drawn in a path profile; it re-starts lines and circular arcs. Use pairing 'authored', or draw the section from the vertex and in the direction it pairs with.`);
    }));
  });
}
function ui(e, t) {
  const n = (i) => {
    throw new _("unsupported", `Loft pairing 'closest' needs single-outline sections; section ${t + 1} ${i}. Use pairing 'authored' for it.`);
  };
  let o = zt(e.profile);
  if (!o) {
    const i = [...ee(e.profile).faces()];
    i.length !== 1 && n(`has ${i.length} regions`), [...i[0].innerWires()].length && n("has holes"), o = i[0].outerWire();
  }
  const r = [...o.translate(Ee(e.at)).edges()], s = (i, a) => Math.hypot(i.x - a.x, i.y - a.y, i.z - a.z) <= 1e-7;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], l = r[(i + 1) % r.length];
    s(a.end, l.start) || n("is not one closed chain of edges"), a.isClosed && r.length > 1 && n("has a closed edge among others");
  }
  return r;
}
function fi(e) {
  let n = 0;
  const o = [0, 0, 0];
  for (const r of e) {
    const s = r.length;
    for (let i = 0; i <= 64; i++) {
      const a = (i === 0 || i === 64 ? 1 : i % 2 ? 4 : 2) * s / 192, l = r.pointAt(i / 64);
      o[0] += a * l.x, o[1] += a * l.y, o[2] += a * l.z;
    }
    n += s;
  }
  return [o[0] / n, o[1] / n, o[2] / n];
}
function hi({ sm: e, solid: t }) {
  return {
    extrude(n, o) {
      return fe("Extrusion height", o), k("extrude", () => t("extrude", e.extrude(ee(n), o)));
    },
    revolve(n, o) {
      return te("Revolution angle", o), (o === 0 || Math.abs(o) > 360) && L("Revolution angle must be in (0, 360] degrees in magnitude."), k("revolve", () => e.scope(() => {
        const r = ee(n).rotate(e.Axis.X, 90), s = e.revolve(r, e.Axis.Z, Math.abs(o));
        return t("revolve", o < 0 ? s.mirror(new e.Plane([0, 0, 0], void 0, [0, 1, 0])) : s);
      }));
    },
    loft(n, o = {}) {
      (!Array.isArray(n) || n.length < 2) && L("A loft needs at least two sections.");
      for (const s of n) te("Loft section position", ...s.at);
      const r = o.pairing ?? "authored";
      return r !== "authored" && r !== "closest" && L(`Unknown loft pairing '${String(r)}' (authored or closest).`), k("loft", () => e.scope(() => {
        const s = !!o.ruled, i = n.map((f) => Hn(f.profile)?.length), a = i.some((f) => f !== i[0]);
        if (i.every((f) => f !== void 0) && (a || r === "closest"))
          return t("loft", e.loft(to(e, n.map((f) => Hn(f.profile).map((c) => [c[0] + f.at[0], c[1] + f.at[1], c[2] + f.at[2]])), r), { ruled: s }));
        if (r === "closest") {
          const f = li(e, n);
          if (f) return t("loft", e.loft(f, { ruled: s }));
        }
        const u = (n.every((f) => zt(f.profile)) ? n.map((f) => zt(f.profile).translate(Ee(f.at))) : void 0) ?? n.map((f) => ee(f.profile).translate(Ee(f.at)));
        return t("loft", e.loft(u, { ruled: s }));
      }));
    },
    sweep(n, o) {
      (!Array.isArray(o) || o.length < 2) && L("A sweep rail needs at least two points.");
      for (const r of o) te("Sweep rail points", ...r);
      return k("sweep", () => e.scope(() => {
        const r = o.map(Ee), s = r.length === 2 ? e.Line(r[0], r[1]) : e.Polyline(r);
        return t("sweep", e.sweep(ee(n), s));
      }));
    }
  };
}
function di({ sm: e, solid: t }) {
  return {
    union: (n, ...o) => k("fuse", () => t("fuse", o.length ? e.fuse(V(n), ...o.map(V)) : V(n))),
    subtract: (n, ...o) => k("cut", () => t("cut", o.length ? e.cut(V(n), ...o.map(V)) : V(n))),
    intersect: (n, ...o) => k("intersect", () => t("intersect", o.length ? e.intersect(V(n), ...o.map(V)) : V(n))),
    splitByPlane: (n, o, r) => {
      const s = Ot("Split normal", o);
      return te("Split offset", r), k("split", () => {
        const [i, a] = e.split(V(n), new e.Plane([s[0] * r, s[1] * r, s[2] * r], void 0, s), "both");
        return [t("split", i), t("split", a)];
      });
    },
    translate: (n, o) => (te("Translation", ...o), k("translate", () => ke(V(n).translate(Ee(o))))),
    rotate: (n, o, r, s = [0, 0, 0]) => {
      const i = Ot("Rotation axis", o);
      return te("Rotation angle and pivot", r, ...s), k("rotate", () => ke(V(n).rotate(new e.Axis(Ee(s), i), r)));
    },
    mirror: (n, o, r = [0, 0, 0]) => {
      const s = Ot("Mirror normal", o);
      return te("Mirror origin", ...r), k("mirror", () => ke(V(n).mirror(new e.Plane(Ee(r), void 0, s))));
    },
    scale: (n, o) => (te("Scale factors", ...o), o.some((r) => r === 0) && L("A zero scale factor flattens the solid."), k("scale", () => ke(V(n).scale(Ee(o), [0, 0, 0]))))
  };
}
function pi(e) {
  const { sm: t, solid: n, face: o } = e, r = (i, a) => {
    if (a === "all") return i.edges();
    if (a && typeof a == "object" && "edgeIndices" in a) {
      Array.isArray(a.edgeIndices) || L("edgeIndices must be an array of edge indices.");
      try {
        return Qs(i, a.edgeIndices);
      } catch (l) {
        throw l instanceof RangeError && L(l.message), l;
      }
    }
    return o(i, a).edges();
  }, s = (i) => Array.isArray(i) && typeof i[0] == "number" || !!i && typeof i == "object" && "faceNormal" in i;
  return {
    fillet: (i, a, l = "all") => (fe("Fillet radius", a), k("fillet", () => n("fillet", t.fillet(r(V(i), l), a)))),
    chamfer: (i, a, l = "all") => (fe("Chamfer distance", a), k("chamfer", () => n("chamfer", t.chamfer(r(V(i), l), a)))),
    topology: (i) => k("topology", () => t.scope(() => Zs(V(i)))),
    nameFaces: (i, a) => ((!Array.isArray(a) || a.some((l) => l !== null && typeof l != "string")) && L("Face names must be strings or null."), k("named", () => {
      try {
        return n("named", Js(V(i), a));
      } catch (l) {
        throw l instanceof RangeError && L(l.message), l;
      }
    })),
    shell: (i, a, l) => {
      fe("Shell thickness", a);
      const u = l === void 0 ? [] : s(l) ? [l] : [...l];
      return k("shell", () => {
        const f = V(i), c = u.map((h) => o(f, h));
        return n("shell", t.shell(f, -a, c.length ? c : null));
      });
    }
  };
}
function mi({ sm: e }) {
  return {
    volume: (t) => k("volume", () => V(t).volume),
    area: (t) => k("area", () => V(t).area),
    // Not SMLib's bbox(): it misses interior extremes of some rotated spheres (see bbox.ts).
    bbox: (t) => k("bbox", () => Ts(V(t))),
    massProperties: (t) => k("massProperties", () => {
      const n = V(t).massProperties(1), o = n.inertia, r = (l, u) => (o[l][u] + o[u][l]) / 2, s = [[o[0][0], r(0, 1), r(0, 2)], [r(0, 1), o[1][1], r(1, 2)], [r(0, 2), r(1, 2), o[2][2]]], { values: i, vectors: a } = ys(s);
      return { volume: n.volume, centroid: [n.center.x, n.center.y, n.center.z], inertia: s, principalMoments: i, principalAxes: a };
    }),
    isValid: (t) => k("isValid", () => V(t).isValid()),
    solidCount: (t) => k("solids", () => e.scope(() => V(t).solids().length)),
    components: (t) => k("solids", () => [...V(t).solids()].map(ke))
  };
}
var no = () => {
}, gi = 1e3, yi = "ISO-10303-21", wi = /END-ISO-10303-21;\s*$/;
function Mi(e) {
  let t = e.length;
  for (; t > 0 && (e.charCodeAt(t - 1) === 0 || e.charCodeAt(t - 1) === 26); ) t--;
  return e.slice(0, t);
}
function vi(e) {
  if (typeof e == "string") return e;
  if (e instanceof Uint8Array) {
    let t = "";
    for (let n = 0; n < e.length; n += 32768) t += String.fromCharCode(...e.subarray(n, n + 32768));
    return t;
  }
  return L("STEP input must be text or bytes (a Uint8Array).");
}
function xi(e, t, n) {
  const o = vi(t);
  o.length || L("STEP input must not be empty."), o.replace(/^\uFEFF|^\xEF\xBB\xBF/, "").trimStart().startsWith(yi) || L("This is not a STEP file: it does not start with ISO-10303-21."), wi.test(Mi(o)) || L("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).");
  const r = [];
  let s;
  e.setWarningHandler((f) => {
    r.push(String(f));
  });
  try {
    s = e.fromStep(o, { strict: !0 });
  } catch (f) {
    const c = f instanceof Error ? f.message : String(f);
    throw f instanceof e.KernelError ? new _("kernel-failure", `SMLib fromStep failed: ${c}`, { cause: f }) : f instanceof e.ModelingError ? new _("unsupported", /holds no B-rep/.test(c) ? "The STEP file holds no solid (no B-rep body)." : `The STEP file cannot be read exactly: ${c.replace(/^import STEP: /, "")}`, { cause: f }) : new _("invalid-input", `The STEP file is malformed: ${c}`, { cause: f });
  } finally {
    e.setWarningHandler(no);
  }
  const i = Array.isArray(s) ? [...s] : [s], a = () => i.forEach((f) => f?.dispose?.());
  try {
    if (!i.length) throw new _("unsupported", "The STEP file holds no solid (no B-rep body).");
    if (i.length > n) throw new _("unsupported", `The STEP file holds ${i.length} bodies; at most ${n} can be imported.`);
    const f = (c, h) => c.name ? `body ${h + 1} ('${c.name}')` : `body ${h + 1}`;
    i.forEach((c, h) => {
      if (!(c instanceof e.Part)) {
        const w = c instanceof e.Shell ? "an open surface (a sheet), not a closed solid" : `not a solid (${c?.constructor?.name ?? typeof c})`;
        throw new _("unsupported", `The STEP file's ${f(c, h)} is ${w}.`);
      }
      const d = k("isValid", () => c.isValid()), m = d ? k("volume", () => c.volume) : 0;
      if (!d || !(m > 0)) throw new _("unsupported", `The STEP file's ${f(c, h)} is not a valid closed solid, even after repair.`);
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
    const f = hs(o);
    f.bodies.length === l.length && f.names.every((c, h) => c === l[h].name) ? (l.forEach((c, h) => {
      c.occurrence = f.bodies[h];
    }), u = f.assembly ? "assembly" : "flat", Ti(e, i, f.solids, l, r)) : r.push(`The product structure was not kept: it lists ${f.bodies.length} bodies where the reader built ${l.length}, or names them differently; the bodies are imported without it.`);
  } catch (f) {
    r.push(`The product structure was not kept: ${f instanceof Error ? f.message : String(f)}.`);
  }
  return { bodies: l, notes: r, structure: u };
}
function Ei(e, t) {
  const n = () => L(`The placement of STEP body ${t + 1} must be { rotation: 3 rows of 3 numbers, proper and orthonormal, translation: [x, y, z] }.`);
  (!e || typeof e != "object" || !Array.isArray(e.rotation) || e.rotation.length !== 3 || !Array.isArray(e.translation) || e.translation.length !== 3) && n();
  const o = e.rotation;
  (o.some((s) => !Array.isArray(s) || s.length !== 3 || s.some((i) => typeof i != "number" || !Number.isFinite(i))) || e.translation.some((s) => typeof s != "number" || !Number.isFinite(s))) && n();
  for (let s = 0; s < 3; s++) for (let i = 0; i < 3; i++) {
    const a = o[0][s] * o[0][i] + o[1][s] * o[1][i] + o[2][s] * o[2][i];
    Math.abs(a - (s === i ? 1 : 0)) > 1e-9 && n();
  }
  return o[0][0] * (o[1][1] * o[2][2] - o[1][2] * o[2][1]) - o[0][1] * (o[1][0] * o[2][2] - o[1][2] * o[2][0]) + o[0][2] * (o[1][0] * o[2][1] - o[1][1] * o[2][0]) < 0 && n(), e;
}
var qt = (e) => (Object.is(e, -0) ? 0 : e).toPrecision(17).replace("e", "E"), bi = (e) => `'${e.replace(/'/g, "''")}'`;
function Si(e, t, n) {
  const r = k("toStep", () => e.scope(() => {
    const d = /* @__PURE__ */ new Map(), m = t.map(({ part: w, name: g, color: p, solid: y }) => {
      let M = d.get(y);
      if (!M) {
        let T = g === void 0 ? w : w.named(g);
        p !== void 0 && (T = T.colored([p[0], p[1], p[2]])), d.set(y, M = T);
      }
      return M;
    });
    return e.toStep(m, { name: n ?? "assembly", assembly: !0 });
  })).split(`
`), s = /^#(\d+)=(.*);$/, i = /* @__PURE__ */ new Map();
  let a = 0;
  r.forEach((d, m) => {
    const w = s.exec(d);
    w && (i.set(Number(w[1]), m), a = Math.max(a, Number(w[1])));
  });
  const l = r.lastIndexOf("ENDSEC;"), u = [], f = [];
  if (r.forEach((d, m) => {
    /^#\d+=ITEM_DEFINED_TRANSFORMATION\(/.test(d) ? u.push(m) : /^#\d+=NEXT_ASSEMBLY_USAGE_OCCURRENCE\(/.test(d) && f.push(m);
  }), u.length !== t.length || f.length !== t.length || l < 0)
    throw new _("kernel-failure", `exportStep: the assembly writer wrote ${u.length} placements for ${t.length} bodies.`);
  const c = [], h = (d) => (c.push(`#${++a}=${d};`), a);
  return t.forEach((d, m) => {
    const w = d.placement;
    if (w) {
      const g = /,#(\d+)\);$/.exec(r[u[m]]), p = g ? i.get(Number(g[1])) : void 0;
      if (p === void 0 || !/^#\d+=AXIS2_PLACEMENT_3D\(/.test(r[p])) throw new _("kernel-failure", "exportStep: unexpected assembly placement.");
      const y = w.rotation, M = w.translation, T = h(`CARTESIAN_POINT('',(${M.map(qt).join(",")}))`), v = h(`DIRECTION('',(${[y[0][2], y[1][2], y[2][2]].map(qt).join(",")}))`), $ = h(`DIRECTION('',(${[y[0][0], y[1][0], y[2][0]].map(qt).join(",")}))`);
      r[p] = r[p].replace(/=AXIS2_PLACEMENT_3D\(.*\);$/, `=AXIS2_PLACEMENT_3D('',#${T},#${v},#${$});`);
    }
    d.name !== void 0 && (r[f[m]] = r[f[m]].replace(/^(#\d+=NEXT_ASSEMBLY_USAGE_OCCURRENCE\('[^']*',)'(?:[^']|'')*'/, (g, p) => p + bi(d.name)));
  }), r.splice(l, 0, ...c), r.join(`
`);
}
function Ti(e, t, n, o, r) {
  const s = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), a = new Set(n.filter((f, c) => n.indexOf(f) !== c)), l = (f) => {
    let c = i.get(f);
    return c || (c = k("massProperties", () => e.scope(() => {
      const h = t[f], d = h.massProperties(1), m = d.inertia;
      return {
        vertices: [...h.vertices()].map((w) => {
          const g = w.point;
          return [g.x, g.y, g.z];
        }),
        edges: h.edges().length,
        faces: h.faces().length,
        volume: d.volume,
        centroid: [d.center.x, d.center.y, d.center.z],
        inertia: [0, 1, 2].map((w) => [0, 1, 2].map((g) => (m[w][g] + m[g][w]) / 2))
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
    const d = gs(l(h), l(c));
    d ? (o[c].instanceOf = h, o[c].placement = d) : u++;
  }), u && r.push(`${u} occurrences of repeated parts are not placed copies of their first occurrence on the geometry (mirrored, or read differently); they are imported as bodies of their own.`);
}
var rr = 1e3;
function or(e, t) {
  if (e !== void 0)
    return (typeof e != "string" || !e.length || e.length > rr || [...e].some((n) => n.charCodeAt(0) < 32 || n.charCodeAt(0) === 127)) && L(`${t} must be a non-empty string of at most ${rr} characters without control characters.`), e;
}
function $i(e, t, n) {
  (!n || typeof n != "object") && L("exportStep options must be an object.");
  const o = or(n.product, "The STEP product name");
  if (!Array.isArray(t)) {
    const i = V(t);
    return k("toStep", () => e.toStep(i, o === void 0 ? {} : { name: o }));
  }
  const r = t;
  r.length || L("exportStep needs at least one body.");
  const s = r.map((i, a) => {
    (!i || typeof i != "object") && L(`exportStep body ${a + 1} must be { solid, name?, color? }.`);
    const l = V(i.solid), u = or(i.name, `The name of STEP body ${a + 1}`), f = i.color;
    f !== void 0 && (!Array.isArray(f) || f.length !== 3 || f.some((h) => typeof h != "number" || !(h >= 0 && h <= 1))) && L(`The colour of STEP body ${a + 1} must be [r, g, b] with each from 0 to 1.`);
    const c = i.placement === void 0 ? void 0 : Ei(i.placement, a);
    return { part: l, name: u, color: f, placement: c, solid: i.solid };
  });
  return s.some((i) => i.placement !== void 0) ? Si(e, s, o) : k("toStep", () => e.scope(() => {
    const i = s.map(({ part: l, name: u, color: f }) => {
      let c = u === void 0 ? l : l.named(u);
      return f !== void 0 && (c = c.colored([f[0], f[1], f[2]])), c;
    }), a = o ?? (s.length === 1 ? s[0].name : void 0);
    return e.toStep(i, a === void 0 ? {} : { name: a });
  }));
}
function Ii({ sm: e, solid: t }) {
  return {
    tessellate: (n, o = {}) => {
      const { tolerance: r, angle: s } = nr(o);
      return k("mesh", () => e.scope(() => {
        const i = V(n).mesh(r, s), a = Float64Array.from(i.vertices), l = Uint32Array.from(i.triangles);
        return { positions: a, normals: ws(a, l), indices: l };
      }));
    },
    exportStl: (n, o = {}) => {
      const { tolerance: r, angle: s } = nr(o);
      return k("toStl", () => e.toStl(V(n), { tolerance: r, angle: s }));
    },
    exportStep: (n, o = {}) => $i(e, n, o),
    importStep: (n) => ((typeof n != "string" || !n.length) && L("STEP input must be non-empty text."), k("fromStep", () => {
      const o = e.fromStep(n);
      if (Array.isArray(o) && o.length && o.every((r) => r instanceof e.Part)) {
        const r = o;
        return t("fromStep", r.length === 1 ? r[0] : e.fuse(r[0], ...r.slice(1)));
      }
      return t("fromStep", o);
    })),
    importStepBodies: (n, o = {}) => {
      const r = o.maxBodies ?? gi;
      return (!Number.isInteger(r) || r < 1) && L("maxBodies must be a positive whole number."), xi(e, n, r);
    }
  };
}
async function Ai(e = {}) {
  const t = await ii(e);
  e.guardSeconds !== void 0 && (e.guardSeconds >= 0 || L("guardSeconds must be 0 or more."), t.setGuardSeconds(e.guardSeconds)), t.setWarningHandler(no);
  const n = Ms(t);
  return {
    name: "@classcad/smlibwasm",
    version: t.version,
    licence: ni,
    profile: Ws(t),
    ...ai(n),
    ...hi(n),
    ...di(n),
    ...pi(n),
    ...mi(n),
    ...Ii(n),
    memory: () => {
      const o = t.memoryUsage();
      return { used: o.used, heap: o.heap, handles: o.handles };
    },
    scope: (o) => t.scope(o),
    setGuardSeconds: (o) => (Number(o) >= 0 || L("The guard must be 0 or more seconds."), t.setGuardSeconds(o)),
    guardSeconds: () => t.GUARD_SECONDS,
    ...dn !== void 0 ? { maxMemoryBytes: dn } : {}
  };
}
const Ni = "@crispcad/exact-kernel", _i = "0.1.13", Pi = "smlib", Oi = Object.freeze({ id: Pi, package: Ni, version: _i }), Ci = 1e-6, ro = (e, t) => e ? t && t.d < e.d - Ci ? t : e : t, Ri = (e, t) => e && { d: e.d, id: t + e.id, ...e.corner ? { corner: t + e.corner } : {} };
function oo(e, t, n) {
  const o = n[0] - t[0], r = n[1] - t[1], s = o * o + r * r, i = s ? ((e[0] - t[0]) * o + (e[1] - t[1]) * r) / s : 0, a = Math.max(0, Math.min(1, i));
  return { d: Math.hypot(e[0] - t[0] - a * o, e[1] - t[1] - a * r), corner: a !== i || a === 0 || a === 1 };
}
function Di(e, t, n, o) {
  const [r, s] = t, i = n[0] - r, a = n[1] - s, l = o[0] - r, u = o[1] - s, f = 2 * (i * u - a * l);
  if (Math.abs(f) < 1e-12)
    return oo(e, t, o);
  const c = r + (u * (i * i + a * a) - a * (l * l + u * u)) / f, h = s + (i * (l * l + u * u) - l * (i * i + a * a)) / f, d = Math.hypot(r - c, s - h), m = (M) => Math.atan2(M[1] - h, M[0] - c), w = (M) => (M % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), g = m(t), p = w(m(n) - g) < w(m(o) - g), y = (M) => w(p ? m(M) - g : g - m(M));
  return y(e) <= y(o) ? { d: Math.abs(Math.hypot(e[0] - c, e[1] - h) - d), corner: !1 } : { d: Math.min(Math.hypot(e[0] - t[0], e[1] - t[1]), Math.hypot(e[0] - o[0], e[1] - o[1])), corner: !0 };
}
const He = (e, t = "", n) => (o) => {
  let r;
  const s = e.length;
  for (let i = 0; i < s; i++) {
    const a = e[i], l = e[(i + 1) % s], u = n?.[i] ?? 0, { d: f, corner: c } = u ? Di(o, a, Ur(e[i], e[(i + 1) % s], u), l) : oo(o, a, l), h = Math.hypot(o[0] - a[0], o[1] - a[1]) <= Math.hypot(o[0] - l[0], o[1] - l[1]) ? i : (i + 1) % s;
    r = ro(r, { d: f, id: `${t}${i}.${s}`, ...c ? { corner: `${t}${h}.${s}` } : {} });
  }
  return r;
}, pn = (e, t, n) => (o) => ({ d: Math.abs(Math.hypot(o[0] - e, o[1] - t) - n), id: "c" }), Ct = (e) => (t, n) => e.reduce((o, { source: r, prefix: s }) => ro(o, Ri(r(t, n), s)), void 0);
function sr(e, t) {
  const n = e.profile, o = t;
  switch (n.kind) {
    case "rectangle": {
      const r = o(n.width) / 2, s = o(n.depth) / 2;
      return He([[-r, -s], [r, -s], [r, s], [-r, s]], "s");
    }
    case "circle":
      return pn(n.center?.[0] ?? 0, n.center?.[1] ?? 0, o(n.radius));
    case "outline":
      return He(n.points, "s", n.bulges);
    case "region":
      return Ct(n.loops.map((r, s) => ({ prefix: `l${s}.${n.loops.length}.`, source: r.kind === "circle" ? pn(o(r.center[0]), o(r.center[1]), o(r.radius)) : He(r.points, "s", r.bulges) })));
    default:
      return () => {
      };
  }
}
const so = (e) => He(e, "s"), ki = (e, t) => (n, o) => e([n[0] - t, n[1]], o && [[o[0][0] - t, o[0][1]], [o[1][0] - t, o[1][1]]]);
function rt(e, t) {
  const n = (o, r, s) => {
    const i = rt(o, t);
    return (a, l) => {
      const u = i(r(a), l && [r(l[0]), r(l[1])]);
      return u && { ...u, d: u.d * s };
    };
  };
  switch (e.kind) {
    case "polygon":
      return e.contours.length === 1 ? He(e.contours[0], "s") : Ct(e.contours.map((o, r) => ({ prefix: "", source: He(o, `s${r}.`) })));
    case "circle":
      return pn(0, 0, e.radius);
    case "rectangle": {
      const [o, r] = e.size, s = e.center ? -o / 2 : 0, i = e.center ? -r / 2 : 0;
      return He([[s, i], [s + o, i], [s + o, i + r], [s, i + r]], "s");
    }
    case "move":
      return n(e.profile, (o) => [o[0] - e.vector[0], o[1] - e.vector[1]], 1);
    case "scale":
      return n(e.profile, (o) => [o[0] / e.vector[0], o[1] / e.vector[1]], Math.sqrt(Math.abs(e.vector[0] * e.vector[1])));
    case "rotate": {
      const o = e.angle * Math.PI / 180, r = Math.cos(o), s = Math.sin(o);
      return n(e.profile, (i) => [r * i[0] + s * i[1], r * i[1] - s * i[0]], 1);
    }
    case "affine": {
      const [o, r, s, i, a, l] = e.matrix, u = o * a - r * i;
      return n(e.profile, (f) => {
        const c = f[0] - s, h = f[1] - l;
        return [(a * c - r * h) / u, (o * h - i * c) / u];
      }, Math.sqrt(Math.abs(u)));
    }
    case "resize": {
      const o = t(e.profile), r = t(e);
      if (!o || !r)
        return () => {
        };
      const s = [0, 1].map((i) => (r.max[i] - r.min[i]) / (o.max[i] - o.min[i]));
      return n(e.profile, (i) => [i[0] / s[0], i[1] / s[1]], Math.sqrt(s[0] * s[1]));
    }
    case "union":
    case "subtract":
    case "intersect":
      return Ct(e.profiles.map((o, r) => ({ prefix: `p${r}.`, source: rt(o, t) })));
    case "offset": {
      const o = rt(e.profile, t), r = Math.abs(e.distance);
      return (s) => {
        const i = o(s);
        return i && { d: Math.abs(i.d - r), id: i.corner ? `v.${i.corner}` : `o.${i.id}` };
      };
    }
    case "hull": {
      const o = Ct(e.profiles.map((r, s) => ({ prefix: `p${s}.`, source: rt(r, t) })));
      return (r, s) => {
        const i = o(r);
        if (i && i.d < 1e-5 || !s)
          return i;
        const a = t(e), [l, u] = s, f = a && [(a.min[0] + a.max[0]) / 2, (a.min[1] + a.max[1]) / 2], c = s.map((h) => {
          const d = o(h);
          return d?.corner ?? d?.id ?? "";
        });
        return f && (u[0] - l[0]) * (f[1] - l[1]) - (u[1] - l[1]) * (f[0] - l[0]) < 0 && c.reverse(), { d: 0, id: `h${st(c.join("+")).slice(0, 8)}` };
      };
    }
    default:
      return () => {
      };
  }
}
const io = (e, t) => e.localeCompare(t, "en", { numeric: !0 }), Fi = (e) => e.length === 2 ? e[0].map((t, n) => (t + e[1][n]) / 2) : e[Math.floor(e.length / 2)], Ze = (e) => Math.round(e * 1e5) / 1e5 + 0;
function it(e, t, n, o, r = "") {
  const s = n.faces.map(o), i = Pn(n), a = n.faces.map((l, u) => u).filter((l) => !s[l]).sort((l, u) => mn(i[l], i[u]) || n.faces[l].area - n.faces[u].area);
  return a.forEach((l, u) => {
    s[l] = `w${u}.${a.length}`;
  }), e.nameFaces(t, s.map((l) => r + l));
}
const mn = (e, t) => Ze(e[0]) - Ze(t[0]) || Ze(e[1]) - Ze(t[1]) || Ze(e[2]) - Ze(t[2]);
function Pn(e) {
  const t = e.faces.map(() => [0, 0, 0]), n = e.faces.map(() => 0);
  for (const o of e.edges) {
    const r = [0, 1, 2].map((s) => o.points.reduce((i, a) => i + a[s], 0) / o.points.length);
    for (const s of o.faces) {
      n[s] += o.length;
      for (let i = 0; i < 3; i++)
        t[s][i] += r[i] * o.length;
    }
  }
  return t.map((o, r) => n[r] ? o.map((s) => s / n[r]) : [...e.faces[r].point]);
}
function gn(e, t, n, o = "") {
  const r = e.topology(t), s = r.edges.reduce((l, u) => u.points.reduce((f, c) => Math.max(f, Math.abs(c[0]), Math.abs(c[1]), Math.abs(c[2])), l), 1), i = (l) => Math.abs(l[2]) < 1e-7 * s, a = r.faces.map(() => []);
  for (const l of r.edges) {
    if (!l.points.every(i))
      continue;
    const u = Fi(l.points), f = l.points[0], c = l.points.at(-1), h = n([u[0], u[1]], [[f[0], f[1]], [c[0], c[1]]]);
    if (h && h.d < 1e-4 * s)
      for (const d of l.faces)
        a[d].push(h.id);
  }
  return it(e, t, r, (l) => l.surface === "plane" && Math.abs(l.normal[2]) > 1 - 1e-9 ? i(l.point) ? "b" : "t" : [...new Set(a[l.index])].sort(io)[0], o);
}
function yn(e, t, n, o, r = "") {
  const s = e.topology(t), i = o ? -1 : 1;
  return it(e, t, s, (a) => {
    const [l, u, f] = a.point;
    return a.surface === "plane" && Math.abs(a.normal[2]) < 1e-9 && Math.abs(l * a.normal[0] + u * a.normal[1]) < 1e-6 * Math.max(1, Math.hypot(l, u)) ? Math.abs(u) < 1e-6 * Math.max(1, Math.abs(l)) && l * i > 0 ? "b" : "t" : n([i * Math.hypot(l, u), f])?.id;
  }, r);
}
const ao = (e, t, n = "") => {
  const { faces: o } = e.topology(t);
  return e.nameFaces(t, o.map((r) => `${n}${r.index}.${o.length}`));
}, ir = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], wn = (e, t) => e.map((n, o) => n - t[o]), tt = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2];
function Ui(e, t, n, o, r = "") {
  const s = e.topology(t), i = n.reduce((c, h) => Math.max(c, ...h.map(Math.abs)), 1), a = 1e-6 * i, l = o.map((c) => {
    let h = [0, 0, 0];
    for (let m = 0; m < c.length; m++) {
      const w = n[c[m]], g = n[c[(m + 1) % c.length]], p = ir(w, g);
      h = h.map((y, M) => y + p[M]);
    }
    const d = Math.hypot(...h) || 1;
    return { normal: h.map((m) => m / d), offset: tt(h.map((m) => m / d), n[c[0]]) };
  }), u = o.map((c, h) => h), f = (c) => u[c] === c ? c : u[c] = f(u[c]);
  if (s.faces.length !== o.length) {
    const c = /* @__PURE__ */ new Map();
    o.forEach((h, d) => h.forEach((m, w) => {
      const g = h[(w + 1) % h.length], p = m < g ? `${m},${g}` : `${g},${m}`, y = c.get(p);
      if (y === void 0)
        c.set(p, d);
      else if (tt(l[d].normal, l[y].normal) > 1 - 1e-9 && Math.abs(l[d].offset - l[y].offset) < a) {
        const [M, T] = [f(d), f(y)].sort((v, $) => v - $);
        u[T] = M;
      }
    }));
  }
  return it(e, t, s, (c) => {
    let h = -1, d = 1 / 0;
    return o.forEach((m, w) => {
      const { normal: g, offset: p } = l[w];
      if (tt(g, c.normal) < 1 - 1e-6 || Math.abs(tt(g, c.point) - p) > a)
        return;
      let y = 0;
      for (let M = 0; M < m.length; M++) {
        const T = n[m[M]], v = n[m[(M + 1) % m.length]], $ = wn(v, T);
        y = Math.max(y, -tt(ir($, wn(c.point, T)), g) / (Math.hypot(...$) || 1));
      }
      y < d - a && (d = y, h = w);
    }), h < 0 ? void 0 : `p${f(h)}.${o.length}`;
  }, r);
}
function zi(e, t, n, o = "") {
  const r = n.reduce((s, i) => Math.max(s, ...i.map(Math.abs)), 1);
  return it(e, t, e.topology(t), (s) => {
    const i = n.flatMap((a, l) => Math.abs(tt(wn(a, s.point), s.normal)) < 1e-6 * r ? [l] : []);
    return i.length > 2 ? `h${st(i.join()).slice(0, 8)}` : void 0;
  }, o);
}
function ar(e, t, n, o = "") {
  const r = e.topology(t), s = n.flat().reduce((u, f) => Math.max(u, ...f.map(Math.abs)), 1), i = (u, f) => Math.hypot(u[0] - f[0], u[1] - f[1], u[2] - f[2]) < 1e-5 * s, a = r.faces.map(() => []);
  for (const u of r.edges) {
    const f = u.points[0], c = u.points.at(-1);
    n.forEach((h, d) => h.forEach((m, w) => {
      const g = h[0][2], p = (T) => [T[0], T[1], g], y = p(m), M = p(h[(w + 1) % h.length]);
      if (i(f, y) && i(c, M) || i(f, M) && i(c, y))
        for (const T of u.faces)
          a[T].push(`l${d}.${w}.${h.length}`);
    }));
  }
  const l = n[0][0][2];
  return it(e, t, r, (u) => {
    const f = u.point[2];
    return u.surface === "plane" && Math.abs(u.normal[2]) > 1 - 1e-9 ? Math.abs(f - l) < 1e-5 * s ? "b" : "t" : [...new Set(a[u.index])].sort(io)[0];
  }, o);
}
function Li(e, t, n = "") {
  const o = e.topology(t), { min: r, max: s } = e.bbox(t), i = Pn(o);
  return it(e, t, o, (a) => "n" + [0, 1, 2].map((l) => {
    const u = (i[a.index][l] - (r[l] + s[l]) / 2) / ((s[l] - r[l]) / 2);
    return u > 0.2 ? "p" : u < -0.2 ? "m" : "o";
  }).join(""), n);
}
const On = (e) => e.kind === "hull" ? [] : "shapes" in e ? e.shapes : "shape" in e ? [e.shape] : [];
function Bi(e) {
  const t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), o = (r, s, i) => {
    const a = On(r), l = `${s}>${_o(r, !a.length) ?? r.kind}`;
    if (a.length)
      return a.forEach((c, h) => o(c, l, `${i}/${h}`));
    const u = st(l).slice(0, 10), f = t.get(u);
    n.set(i, u), f ? f.push(i) : t.set(u, [i]);
  };
  return o(e, "", ""), {
    origins: /* @__PURE__ */ new Map(),
    prefix(r) {
      const s = n.get(r), i = t.get(s);
      return s + (i.length > 1 ? `x${i.indexOf(r)}.${i.length}` : "") + ".";
    }
  };
}
function Gi(e) {
  const t = Pn(e), n = e.faces.map((a, l) => l).filter((a) => !e.faces[a].name).sort((a, l) => mn(t[a], t[l])), o = e.faces.map((a, l) => a.name ?? `w${n.indexOf(l)}.${n.length}`), r = /* @__PURE__ */ new Map();
  o.forEach((a, l) => {
    const u = r.get(a);
    u ? u.push(l) : r.set(a, [l]);
  });
  const s = [...o];
  if ([...r.values()].every((a) => a.length === 1))
    return s;
  const i = e.faces.map(() => /* @__PURE__ */ new Set());
  for (const a of e.edges)
    if (a.faces.length === 2) {
      const [l, u] = a.faces;
      l !== u && (i[l].add(o[u]), i[u].add(o[l]));
    }
  for (const a of r.values()) {
    if (a.length === 1)
      continue;
    const l = a.map((f) => st([...i[f]].sort().join("&")).slice(0, 8)), u = /* @__PURE__ */ new Map();
    a.forEach((f, c) => {
      const h = u.get(l[c]);
      h ? h.push(f) : u.set(l[c], [f]);
    });
    for (const [f, c] of u)
      c.length === 1 ? s[c[0]] += `~${f}` : [...c].sort((h, d) => mn(t[h], t[d]) || e.faces[h].area - e.faces[d].area).forEach((h, d) => {
        s[h] += `~${f}~w${d}.${c.length}`;
      });
  }
  return s;
}
function co(e) {
  return !["extrude", "profile-extrude", "union", "intersect", "hull", "repeat"].includes(e.kind) && On(e).every(co);
}
const cr = 16, lr = 2048, oe = (e) => {
  throw new _("unsupported", e);
}, Ke = (e) => {
  throw new _("invalid-input", e);
};
function Ve(e, t) {
  t < cr && oe(`${e} with ${t} segments is ambiguous for an exact kernel (a polygon or a circle?); use ${cr}+ segments for a true circle, or polygon2d/polyhedron for a polygonal shape.`);
}
const ji = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], Mn = (e, t) => {
  const n = [];
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 4; r++)
      n.push(e[o * 4] * t[r] + e[o * 4 + 1] * t[4 + r] + e[o * 4 + 2] * t[8 + r] + (r === 3 ? e[o * 4 + 3] : 0));
  return n;
}, Je = (e, t) => [0, 1, 2].map((n) => e[n * 4] * t[0] + e[n * 4 + 1] * t[1] + e[n * 4 + 2] * t[2] + e[n * 4 + 3]), ur = (e) => [1, 0, 0, e[0], 0, 1, 0, e[1], 0, 0, 1, e[2]], Vi = (e) => [e[0], 0, 0, 0, 0, e[1], 0, 0, 0, 0, e[2], 0];
function Rt(e, t) {
  const n = Math.hypot(...e);
  n > 0 || Ke("Rotation axis must be non-zero.");
  const [o, r, s] = e.map((f) => f / n), i = t * Math.PI / 180, a = Math.cos(i), l = Math.sin(i), u = 1 - a;
  return [u * o * o + a, u * o * r - l * s, u * o * s + l * r, 0, u * o * r + l * s, u * r * r + a, u * r * s - l * o, 0, u * o * s - l * r, u * r * s + l * o, u * s * s + a, 0];
}
const Hi = (e) => Mn(Rt([0, 0, 1], e[2]), Mn(Rt([0, 1, 0], e[1]), Rt([1, 0, 0], e[0])));
function Xi(e) {
  const t = Math.hypot(...e);
  t > 0 || Ke("Mirror normal must be non-zero.");
  const [n, o, r] = e.map((s) => s / t);
  return [1 - 2 * n * n, -2 * n * o, -2 * n * r, 0, -2 * n * o, 1 - 2 * o * o, -2 * o * r, 0, -2 * n * r, -2 * o * r, 1 - 2 * r * r, 0];
}
function Ki(e) {
  const [t, n, o, , r, s, i, , a, l, u] = e, f = Math.max(-1, Math.min(1, (t + s + u - 1) / 2)), c = Math.acos(f);
  if (c < 1e-15)
    return null;
  let h = [l - i, o - a, r - n];
  return Math.hypot(...h) < 1e-9 && (h = [[t + 1, r, a], [n, s + 1, l], [o, i, u + 1]].reduce((m, w) => Math.hypot(...w) > Math.hypot(...m) ? w : m)), { axis: h, degrees: c * 180 / Math.PI };
}
function Wi(e) {
  const t = [0, 1, 2].map((i) => [e[i], e[4 + i], e[8 + i]]), n = t.map((i) => Math.hypot(...i));
  n.some((i) => !(i > 1e-12)) && Ke("Affine matrix is singular.");
  for (const [i, a] of [[0, 1], [0, 2], [1, 2]]) {
    const l = t[i][0] * t[a][0] + t[i][1] * t[a][1] + t[i][2] * t[a][2];
    Math.abs(l) > 1e-9 * n[i] * n[a] && oe("Affine transforms with shear (non-orthogonal columns) have no exact B-rep lowering here.");
  }
  const o = t[0][0] * (t[1][1] * t[2][2] - t[1][2] * t[2][1]) - t[1][0] * (t[0][1] * t[2][2] - t[0][2] * t[2][1]) + t[2][0] * (t[0][1] * t[1][2] - t[0][2] * t[1][1]), r = [n[0], n[1], o < 0 ? -n[2] : n[2]], s = [0, 1, 2].flatMap((i) => [e[i * 4] / r[0], e[i * 4 + 1] / r[1], e[i * 4 + 2] / r[2], 0]);
  return { scale: r, rotation: s, translate: [e[3], e[7], e[11]] };
}
function lo(e, t, n, o) {
  const r = e.map((i, a) => {
    if (!i)
      return 0;
    const l = o[a] - n[a];
    return l < 1e-12 && Ke("Cannot resize a degenerate shape."), i / l;
  }), s = Math.max(...r) || 1;
  return r.map((i, a) => e[a] ? i : t?.[a] ? s : 1);
}
function Se(e, t) {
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
      const n = Se(e, t.profile);
      return n && e.profile.translate(n, t.vector);
    }
    case "rotate": {
      const n = Se(e, t.profile);
      return n && e.profile.rotate(n, t.angle);
    }
    case "scale": {
      const n = Se(e, t.profile);
      return n && e.profile.scale(n, t.vector);
    }
    case "affine": {
      const n = Se(e, t.profile);
      if (!n)
        return null;
      const [o, r, s, i, a, l] = t.matrix, u = Math.hypot(o, i), f = Math.hypot(r, a);
      u > 1e-12 && f > 1e-12 || Ke("2D affine matrix is singular."), Math.abs(o * r + i * a) > 1e-9 * u * f && oe("2D affine transforms with shear have no exact lowering here.");
      const c = o * a - r * i;
      return e.profile.translate(e.profile.rotate(e.profile.scale(n, [u, c < 0 ? -f : f]), Math.atan2(i, o) * 180 / Math.PI), [s, l]);
    }
    case "resize": {
      const n = Se(e, t.profile);
      if (!n)
        return null;
      const o = e.profile.bounds(n), r = lo(t.size, t.auto, o.min, o.max);
      return e.profile.scale(n, [r[0], r[1]]);
    }
    case "offset": {
      t.round && Ve("offset2d", t.segments);
      const n = Se(e, t.profile);
      return n && e.profile.offset(n, t.distance, t.round);
    }
    case "text":
      return oe("text2d needs a font outline path, and the exact kernel package ships no font.");
    case "minkowski":
      return oe("minkowski2d has no exact lowering (planar Minkowski sums of curved profiles are not exposed by this kernel adapter).");
    case "union":
    case "subtract":
    case "intersect":
    case "hull": {
      const n = t.profiles.map((s) => Se(e, s)), o = n.filter((s) => s !== null);
      if (t.kind === "union")
        return o.length ? e.profile.union(o[0], ...o.slice(1)) : null;
      if (t.kind === "hull")
        return o.length ? e.profile.hull(...o) : null;
      if (t.kind === "intersect")
        return n.some((s) => s === null) || !o.length ? null : e.profile.intersect(o[0], ...o.slice(1));
      if (!n[0])
        return null;
      const r = n.slice(1).filter((s) => s !== null);
      return r.length ? e.profile.subtract(n[0], ...r) : n[0];
    }
    default:
      return oe(`Profile '${t.kind}' has no exact lowering.`);
  }
}
function nt(e) {
  switch (e.kind) {
    case "polygon":
      return e.contours.flat();
    case "rectangle": {
      const [t, n] = e.size, o = e.center ? -t / 2 : 0, r = e.center ? -n / 2 : 0;
      return [[o, r], [o + t, r], [o + t, r + n], [o, r + n]];
    }
    case "move":
      return nt(e.profile).map(([t, n]) => [t + e.vector[0], n + e.vector[1]]);
    case "scale":
      return nt(e.profile).map(([t, n]) => [t * e.vector[0], n * e.vector[1]]);
    case "rotate": {
      const t = e.angle * Math.PI / 180, n = Math.cos(t), o = Math.sin(t);
      return nt(e.profile).map(([r, s]) => [n * r - o * s, o * r + n * s]);
    }
    case "affine": {
      const t = e.matrix;
      return nt(e.profile).map(([n, o]) => [t[0] * n + t[1] * o + t[2], t[3] * n + t[4] * o + t[5]]);
    }
    case "union":
    case "hull":
      return e.profiles.flatMap(nt);
    case "empty":
      return [];
    default:
      return oe(`hull of an extruded '${e.kind}' profile has no exact lowering (only straight-edged profiles).`);
  }
}
function vn(e, t, n) {
  const o = (r, s) => vn(s, Mn(t, r), n);
  switch (e.kind) {
    case "empty":
      return;
    case "union":
    case "hull":
      for (const r of e.shapes)
        vn(r, t, n);
      return;
    case "move":
      return o(ur(e.vector), e.shape);
    case "rotate":
      return o(Hi(e.vector), e.shape);
    case "scale":
      return o(Vi(e.vector), e.shape);
    case "mirror":
      return o(Xi(e.vector), e.shape);
    case "axisRotate":
      return o(Rt(e.vector, e.angle), e.shape);
    case "affine":
      return o(e.matrix.slice(0, 12), e.shape);
    case "repeat":
      for (let r = 0; r < e.count; r++)
        o(ur(e.step.map((s) => s * r)), e.shape);
      return;
    case "box": {
      const [r, s, i] = e.size.map((a) => a / 2);
      for (const a of [-r, r])
        for (const l of [-s, s])
          for (const u of [-i, i])
            n.points.push(Je(t, [a, l, u]));
      return;
    }
    case "polyhedron":
      for (const r of e.points)
        n.points.push(Je(t, r));
      return;
    case "extrude":
      for (const [r, s] of e.points)
        for (const i of [0, e.height])
          n.points.push(Je(t, [r, s, i]));
      return;
    case "profile-extrude": {
      e.twist !== 0 && oe("hull of a twisted extrusion has no exact lowering.");
      for (const [r, s] of nt(e.profile))
        n.points.push(Je(t, [r, s, 0])), n.points.push(Je(t, [r * e.scaleTop[0], s * e.scaleTop[1], e.height]));
      return;
    }
    case "sphere": {
      Ve("sphere", e.segments);
      const r = [0, 1, 2].map((s) => Math.hypot(t[s], t[4 + s], t[8 + s]));
      Math.max(...r) - Math.min(...r) > 1e-12 * Math.max(...r) && oe("hull of a non-uniformly scaled sphere (an ellipsoid) has no exact lowering."), n.spheres.push({ centre: Je(t, [0, 0, 0]), radius: e.radius * r[0] });
      return;
    }
    default:
      oe(`hull of '${e.kind}' has no exact lowering (supported: polyhedral solids, or equal spheres at the corners of a box).`);
  }
}
function Yi(e, t, n) {
  const o = { points: [], spheres: [] };
  for (const m of t)
    vn(m, ji, o);
  if (o.points.length && o.spheres.length && oe("hull mixing spheres and polyhedral solids has no exact lowering."), o.points.length) {
    const m = eo(o.points), w = e.polyhedron(m.points, m.faces);
    return n === void 0 ? w : zi(e, w, o.points, n);
  }
  if (!o.spheres.length)
    return null;
  const r = o.spheres[0].radius;
  o.spheres.some((m) => Math.abs(m.radius - r) > 1e-12 * r) && oe("hull of spheres with different radii has no exact lowering.");
  const s = o.spheres.map((m) => m.centre), i = [0, 1, 2].map((m) => Math.min(...s.map((w) => w[m]))), a = [0, 1, 2].map((m) => Math.max(...s.map((w) => w[m]))), l = a.map((m, w) => m - i[w]), u = 1e-9 * Math.max(1, ...l);
  if (l.every((m) => m <= u))
    return e.translate(n === void 0 ? e.sphere(r) : ao(e, e.sphere(r), n), i);
  const f = (m) => [m & 1 ? a[0] : i[0], m & 2 ? a[1] : i[1], m & 4 ? a[2] : i[2]];
  (![0, 1, 2, 3, 4, 5, 6, 7].every((m) => s.some((w) => w.every((g, p) => Math.abs(g - f(m)[p]) <= u))) || l.some((m) => m <= u)) && oe("hull of spheres is lowered exactly only when the centres span an axis-aligned box (an all-edge fillet).");
  const h = e.box(l.map((m) => m + 2 * r)), d = e.fillet(h, r, "all");
  return e.translate(n === void 0 ? d : Li(e, d, n), i.map((m, w) => m + l[w] / 2));
}
function uo(e, t, n) {
  const o = e.profile.bounds(t), r = o.max[0] <= 0;
  o.min[0] < -1e-8 && !r && Ke("Revolved profiles must stay on one side of the radial axis.");
  const s = Math.abs(n);
  s > 360 && Ke("Revolution angle exceeds 360 degrees.");
  let i = e.revolve(r ? e.profile.scale(t, [-1, 1]) : t, n);
  return r && s !== 360 && (i = e.rotate(i, [0, 0, 1], 180)), i;
}
function qi(e, t, n) {
  const { scale: o, rotation: r, translate: s } = Wi(n);
  let i = o.every((l) => Math.abs(l - 1) < 1e-15) ? t : e.scale(t, o);
  const a = Ki(r);
  return a && (i = e.rotate(i, a.axis, a.degrees)), s.some((l) => l !== 0) ? e.translate(i, s) : i;
}
function Cn(e, t, n) {
  const o = n && ("names" in n ? n : { names: n, at: "", calls: "" }), r = o && `${o.calls}>${kn(t) ?? ""}`, s = (f) => o && { names: o.names, at: `${o.at}/${f}`, calls: r }, i = (f, c = s(0)) => Cn(e, f, c), a = o && On(t).length === 0 ? o.names.prefix(o.at) : void 0, l = (f) => {
    if (a === void 0)
      return f;
    const { faces: c } = e.topology(f), h = st(r);
    for (const d of c)
      o.names.origins.set(`${a}${d.index}.${c.length}`, `${h}.${d.index}/${c.length}`);
    return ao(e, f, a);
  }, u = (f) => {
    const c = Se(e, f);
    return c ? e.profile.bounds(c) : void 0;
  };
  switch (t.kind) {
    case "empty":
      return null;
    case "box":
      return l(e.box(t.size));
    case "cylinder":
      return Ve("cylinder", t.segments), l(e.cylinder(t.radius, t.height));
    case "frustum":
      return Ve("frustum", t.segments), l(e.cone(t.bottom, t.top, t.height));
    case "sphere":
      return Ve("sphere", t.segments), l(e.sphere(t.radius));
    case "extrude": {
      const f = e.extrude(e.profile.polygon([t.points]), t.height);
      return a === void 0 ? f : gn(e, f, so(t.points), a);
    }
    case "profile-extrude": {
      t.twist !== 0 && oe("Twisted extrusions (extrudeProfile twist) have no exact lowering yet (would need a helical sweep)."), (t.scaleTop[0] !== 1 || t.scaleTop[1] !== 1) && oe("Tapered extrusions (extrudeProfile top scale) have no exact lowering yet (would need a ruled loft).");
      const f = Se(e, t.profile), c = f && e.extrude(f, t.height);
      return c && a !== void 0 ? gn(e, c, rt(t.profile, u), a) : c;
    }
    case "revolve": {
      if (Ve("revolve", t.segments), t.angle === 0)
        return null;
      const f = Se(e, t.profile), c = f && uo(e, f, t.angle);
      return c && a !== void 0 ? yn(e, c, rt(t.profile, u), e.profile.bounds(f).max[0] <= 0, a) : c;
    }
    case "polyhedron": {
      if (t.smooth) {
        const c = Qi(e, t.smooth, t.closest);
        return a === void 0 ? c : ar(e, c, t.closest ?? t.smooth, a);
      }
      if (t.ruled) {
        const c = Ji(e, t.closest ?? t.ruled, t.points, t.faces, t.closest ? "closest" : "authored");
        return a === void 0 ? c : ar(e, c, t.closest ?? t.ruled, a);
      }
      const f = (c) => a === void 0 ? c : Ui(e, c, t.points, t.faces, a);
      if (t.faces.length > lr && oe(`A polyhedron of ${t.faces.length} faces exceeds the exact faceted-solid budget (${lr} faces).`), js(t.points, t.faces)) {
        const c = eo(t.points);
        return f(e.polyhedron(c.points, c.faces));
      }
      return f(e.polyhedron(t.points, t.faces));
    }
    case "union":
    case "subtract":
    case "intersect": {
      const f = ([g, p]) => g.kind === "union" ? g.shapes.flatMap((y, M) => f([y, p && { names: p.names, at: `${p.at}/${M}`, calls: `${p.calls}>${kn(g) ?? ""}` }])) : [[g, p]], c = t.shapes.map((g, p) => [g, s(p)]), d = (t.kind === "subtract" ? [c[0], ...c.slice(1).flatMap(f)] : c).map(([g, p]) => i(g, p)), m = d.filter((g) => g !== null);
      if (t.kind === "union")
        return m.length ? e.union(m[0], ...m.slice(1)) : null;
      if (t.kind === "intersect")
        return d.some((g) => g === null) || !m.length ? null : e.intersect(m[0], ...m.slice(1));
      if (!d[0])
        return null;
      const w = d.slice(1).filter((g) => g !== null);
      return w.length ? e.subtract(d[0], ...w) : d[0];
    }
    case "hull":
      return Yi(e, t.shapes, a);
    case "minkowski":
      return oe("minkowski has no exact lowering (a general Minkowski sum is not a B-rep operation of this adapter; use fillet/offset intent instead).");
    case "move": {
      const f = i(t.shape);
      return f && e.translate(f, t.vector);
    }
    case "rotate": {
      const f = i(t.shape);
      if (!f)
        return null;
      let c = f;
      for (const [h, d] of [[[1, 0, 0], t.vector[0]], [[0, 1, 0], t.vector[1]], [[0, 0, 1], t.vector[2]]])
        d && (c = e.rotate(c, h, d));
      return c;
    }
    case "scale": {
      const f = i(t.shape);
      return f && e.scale(f, t.vector);
    }
    case "mirror": {
      const f = i(t.shape);
      return f && e.mirror(f, t.vector);
    }
    case "axisRotate": {
      const f = i(t.shape);
      return f && (t.angle ? e.rotate(f, t.vector, t.angle) : f);
    }
    case "affine": {
      const f = i(t.shape);
      return f && qi(e, f, t.matrix.slice(0, 12));
    }
    case "resize": {
      const f = i(t.shape);
      if (!f)
        return null;
      const c = e.bbox(f);
      return e.scale(f, lo(t.vector, t.auto, c.min, c.max));
    }
    case "repeat": {
      const f = t.count >= 1 ? i(t.shape) : null;
      if (!f)
        return null;
      const c = o && e.topology(f).faces.map((m) => m.name);
      if (o)
        for (const m of c) {
          const w = m && o.names.origins.get(m);
          if (w)
            for (let g = 0; g < t.count; g++)
              o.names.origins.set(`${m}~${g}`, `${w}~${g}`);
        }
      const h = (m) => c ? e.nameFaces(f, c.map((w) => w && `${w}~${m}`)) : f, d = Array.from({ length: t.count }, (m, w) => w === 0 ? h(w) : e.translate(h(w), t.step.map((g) => g * w)));
      return d.length > 1 ? e.union(d[0], ...d.slice(1)) : d[0];
    }
    default:
      return oe(`CAD Script '${t.kind}' has no exact lowering.`);
  }
}
function Zi(e, t) {
  let n = 0;
  for (const o of t)
    for (let r = 1; r + 1 < o.length; r++) {
      const s = e[o[0]], i = e[o[r]], a = e[o[r + 1]];
      n += s[0] * (i[1] * a[2] - i[2] * a[1]) - s[1] * (i[0] * a[2] - i[2] * a[0]) + s[2] * (i[0] * a[1] - i[1] * a[0]);
    }
  return n / 6;
}
function Ji(e, t, n, o, r = "authored") {
  const s = e.loft(t.map((l) => ({ profile: e.profile.polygon([l.map((u) => [u[0], u[1]])]), at: [0, 0, l[0][2]] })), r === "closest" ? { ruled: !0, pairing: r } : { ruled: !0 }), i = Zi(n, o), a = e.volume(s);
  if (!(Math.abs(a - i) <= 1e-7 * Math.abs(i)))
    throw s.dispose(), new _("kernel-failure", `The ruled loft's volume ${a} differs from its faceted volume ${i}; the kernel did not keep the vertex correspondence.`);
  return s;
}
function Qi(e, t, n) {
  const o = e.loft((n ?? t).map((i) => ({ profile: e.profile.polygon([i.map((a) => [a[0], a[1]])]), at: [0, 0, i[0][2]] })), n ? { ruled: !1, pairing: "closest" } : { ruled: !1 }), r = Oo(Co(t)), s = e.volume(o);
  if (!(Math.abs(s - r) <= 1e-7 * Math.abs(r)))
    throw o.dispose(), new _("kernel-failure", `The smooth loft's volume ${s} differs from the volume ${r} of the surface CAD Script defines; the kernel built another surface.`);
  return o;
}
function Ic(e, t) {
  let n;
  try {
    n = zr(t).shape;
  } catch (r) {
    throw r instanceof Po ? new _("invalid-input", `CAD Script: ${r.message}`, { cause: r }) : r;
  }
  const o = e.scope(() => Cn(e, n));
  if (!o)
    throw new _("invalid-input", "The program produces no solid.");
  if (!(e.volume(o) > 0))
    throw o.dispose(), new _("kernel-failure", "The exact result has no positive volume.");
  return o;
}
const Ac = (e) => ({ version: 1, language: "brickwright-cad-script", source: e, parameters: {} }), ea = 8, xe = (e, t, n) => (t.x - e.x) * (n.y - e.y) - (t.y - e.y) * (n.x - e.x), pt = (e, t) => e.x === t.x && e.y === t.y;
function ta(e, t) {
  let n = 0;
  for (let o = 0, r = t.length - 1; o < t.length; r = o++)
    n += e[2 * t[r]] * e[2 * t[o] + 1] - e[2 * t[o]] * e[2 * t[r] + 1];
  return n / 2;
}
function fr(e, t, n) {
  let o, r;
  for (const s of t) {
    const i = { i: s, x: e[2 * s], y: e[2 * s + 1], removed: !1 };
    o ? (r.next = i, i.prev = r) : o = i, r = i, n.push(i);
  }
  return r.next = o, o.prev = r, o;
}
function Zt(e, t) {
  const n = e.prev, o = e.next;
  return xe(n, e, o) >= 0 ? xe(e, o, t) > 0 && xe(e, t, n) > 0 : !(xe(e, n, t) > 0 && xe(e, t, o) > 0);
}
function fo(e, t, n, o, r) {
  const s = xe(e, t, o), i = xe(t, n, o), a = xe(n, e, o);
  return r ? s > 0 && i > 0 && a > 0 : s >= 0 && i >= 0 && a >= 0;
}
function na(e, t, n) {
  const o = { ...e }, r = { ...t }, s = e.next, i = t.prev;
  e.next = t, t.prev = e, o.next = s, s.prev = o, r.next = o, o.prev = r, i.next = r, r.prev = i, n.push(o, r);
}
function ra(e, t) {
  let n, o = 1 / 0, r = t;
  do {
    const u = r.next;
    if (r.y <= e.y && e.y < u.y || u.y <= e.y && e.y < r.y) {
      const f = r.y === e.y ? r.x : u.y === e.y ? u.x : r.x + (e.y - r.y) * (u.x - r.x) / (u.y - r.y);
      if (f === e.x)
        return;
      f > e.x && f < o && (o = f, n = r.y === e.y ? r : u.y === e.y ? u : r.x > u.x ? r : u);
    }
    r = u;
  } while (r !== t);
  if (!n)
    return;
  const s = { x: o, y: e.y };
  let i = n, a = -1 / 0, l = 1 / 0;
  if (n.x !== o || n.y !== e.y) {
    a = (n.x - e.x) / Math.hypot(n.x - e.x, n.y - e.y), l = Math.hypot(n.x - e.x, n.y - e.y);
    const [u, f, c] = xe(e, s, n) > 0 ? [e, s, n] : [e, n, s];
    r = t;
    do {
      if (r !== n && !pt(r, n) && fo(u, f, c, r, !1) && !(r.x === e.x && r.y === e.y)) {
        const h = Math.hypot(r.x - e.x, r.y - e.y), d = (r.x - e.x) / h;
        (d > a || d === a && h < l) && Zt(r, e) && (i = r, a = d, l = h);
      }
      r = r.next;
    } while (r !== t);
  }
  if (!Zt(i, e)) {
    r = t;
    do {
      if (pt(r, i) && Zt(r, e))
        return r;
      r = r.next;
    } while (r !== t);
    return;
  }
  return i;
}
function oa(e, t) {
  if (!t.length || t.some((x) => x.length < 3))
    return null;
  const n = [], o = t.map((x) => ta(e, x));
  if (!(Math.abs(o[0]) > 0))
    return null;
  const r = t.map((x, b) => b === 0 == o[b] > 0 ? x : [...x].reverse()), s = fr(e, r[0], n), i = r.slice(1).map((x) => {
    const b = fr(e, x, n);
    let I = b, N = b.next;
    for (; N !== b; )
      (N.x > I.x || N.x === I.x && N.y > I.y) && (I = N), N = N.next;
    return I;
  });
  i.sort((x, b) => b.x - x.x || b.y - x.y);
  for (const x of i) {
    const b = ra(x, s);
    if (!b)
      return null;
    na(b, x, n);
  }
  let a = 1 / 0, l = 1 / 0, u = -1 / 0, f = -1 / 0;
  for (const x of n)
    x.x < a && (a = x.x), x.y < l && (l = x.y), x.x > u && (u = x.x), x.y > f && (f = x.y);
  const c = Math.max(1, Math.min(1024, Math.ceil(Math.sqrt(n.length / 2)))), h = (u - a) / c || 1, d = (f - l) / c || 1, m = (x, b, I) => Math.min(c - 1, Math.max(0, Math.floor((x - b) / I))), w = Array.from({ length: c * c }, () => []);
  for (const x of n)
    w[m(x.y, l, d) * c + m(x.x, a, h)].push(x);
  const g = (x, b) => {
    const I = x.prev, N = x.next, C = xe(I, x, N);
    if (b ? C < 0 : C <= 0)
      return !1;
    const D = m(Math.min(I.x, x.x, N.x), a, h), F = m(Math.max(I.x, x.x, N.x), a, h), A = m(Math.min(I.y, x.y, N.y), l, d), O = m(Math.max(I.y, x.y, N.y), l, d);
    for (let R = A; R <= O; R++)
      for (let B = D; B <= F; B++)
        for (const U of w[R * c + B])
          if (!(U.removed || U === I || U === x || U === N || pt(U, I) || pt(U, x) || pt(U, N)) && fo(I, x, N, U, !1))
            return !1;
    return !0;
  }, p = [];
  let y = s, M = y, T = !1, v = 0;
  {
    let x = s;
    do
      v++, x = x.next;
    while (x !== s);
  }
  for (; v > 3; ) {
    if (g(y, T)) {
      p.push(y.prev.i, y.i, y.next.i), y.removed = !0, y.prev.next = y.next, y.next.prev = y.prev, v--, y = y.next, M = y, T = !1;
      continue;
    }
    if (y = y.next, y === M) {
      if (T)
        return null;
      T = !0;
    }
  }
  if (xe(y.prev, y, y.next) < 0)
    return null;
  p.push(y.prev.i, y.i, y.next.i);
  const $ = o.reduce((x, b, I) => x + (I === 0 ? Math.abs(b) : -Math.abs(b)), 0);
  let E = 0;
  for (let x = 0; x < p.length; x += 3) {
    const b = p[x], I = p[x + 1], N = p[x + 2];
    E += ((e[2 * I] - e[2 * b]) * (e[2 * N + 1] - e[2 * b + 1]) - (e[2 * I + 1] - e[2 * b + 1]) * (e[2 * N] - e[2 * b])) / 2;
  }
  return Math.abs(E - $) <= 1e-9 * Math.abs(o[0]) + 1e-12 ? p : null;
}
const ho = (e) => {
  const t = e.part;
  return t && typeof t.faces == "function" ? t : void 0;
};
class bt {
  constructor() {
    ne(this, "buckets", /* @__PURE__ */ new Map());
  }
  static hash(t, n, o) {
    return Math.imul(t | 0, 73856093) ^ Math.imul(n | 0, 19349663) ^ Math.imul(o | 0, 83492791) ^ Math.imul(Math.floor(t / 4294967296) | 0, 2654435761);
  }
  get(t, n, o) {
    const r = this.buckets.get(bt.hash(t, n, o));
    if (r) {
      for (let s = 0; s < r.length; s += 4)
        if (r[s] === t && r[s + 1] === n && r[s + 2] === o)
          return r[s + 3];
    }
  }
  set(t, n, o, r) {
    const s = bt.hash(t, n, o), i = this.buckets.get(s);
    i ? i.push(t, n, o, r) : this.buckets.set(s, [t, n, o, r]);
  }
}
const Fe = (e, t) => e * 67108864 + t, Ht = class Ht {
  constructor() {
    ne(this, "positions", []);
    ne(this, "cells", new bt());
  }
  add(t, n, o) {
    const r = Ht.Q, s = Math.round(t / r), i = Math.round(n / r), a = Math.round(o / r);
    let l = this.cells.get(s, i, a);
    if (l !== void 0)
      return l;
    const u = t / r - s, f = n / r - i, c = o / r - a, h = Math.abs(u) > 0.4 ? Math.sign(u) : 0, d = Math.abs(f) > 0.4 ? Math.sign(f) : 0, m = Math.abs(c) > 0.4 ? Math.sign(c) : 0;
    if (h || d || m) {
      for (const w of h ? [0, h] : [0])
        for (const g of d ? [0, d] : [0])
          for (const p of m ? [0, m] : [0])
            if (l = this.cells.get(s + w, i + g, a + p), l !== void 0)
              return this.cells.set(s, i, a, l), l;
    }
    return l = this.positions.length / 3, this.positions.push(t, n, o), this.cells.set(s, i, a, l), l;
  }
};
ne(Ht, "Q", 1e-6);
let xn = Ht;
function sa(e) {
  const t = ho(e);
  if (!t)
    return !1;
  for (const n of t.faces())
    if (n.geomType === "plane" && n.wires().length >= ea)
      return !0;
  return !1;
}
function St(e, t, n) {
  const o = ho(t);
  if (!o)
    return;
  const r = [...o.faces()], s = new xn(), i = [], a = n.faces ? [] : void 0, l = a ? new Map(r.map((p, y) => [p._identity(), y])) : void 0;
  let u = 0;
  const f = (p) => {
    if (a && l)
      for (u = l.get(p._identity()); a.length < i.length / 3; )
        a.push(u);
  }, c = /* @__PURE__ */ new Map(), h = (p) => {
    const y = new Uint32Array(p.vertices.length / 3);
    for (let v = 0; v < y.length; v++)
      y[v] = s.add(p.vertices[3 * v], p.vertices[3 * v + 1], p.vertices[3 * v + 2]);
    const M = /* @__PURE__ */ new Set(), T = [];
    for (let v = 0; v < p.triangles.length; v += 3) {
      const $ = y[p.triangles[v]], E = y[p.triangles[v + 1]], x = y[p.triangles[v + 2]];
      $ === E || E === x || x === $ || (i.push($, E, x), M.add(Fe($, E)), M.add(Fe(E, x)), M.add(Fe(x, $)));
    }
    for (const v of M) {
      const $ = Math.floor(v / 67108864), E = v - $ * 67108864;
      M.has(Fe(E, $)) || T.push([$, E]);
    }
    return T;
  }, d = [], m = n.bands !== !1 ? aa(r, n) : /* @__PURE__ */ new Map();
  for (const p of r) {
    if (p.geomType === "plane") {
      d.push(p);
      continue;
    }
    c.set(p._identity(), h(m.get(p._identity()) ?? p.mesh(n.tolerance, n.angleDeg))), f(p);
  }
  const w = m.size;
  let g = 0;
  for (const p of d) {
    const y = la(p, s, c), M = p.normalAt(), T = [M.x, M.y, M.z], v = Math.abs(T[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], $ = Xt(Xe(v, T)), E = Xe(T, $);
    let x = null;
    if (y && y.length === p.wires().length) {
      const b = [...new Set(y.flat())], I = new Map(b.map((D, F) => [D, F])), N = new Float64Array(2 * b.length);
      b.forEach((D, F) => {
        const A = s.positions;
        N[2 * F] = A[3 * D] * $[0] + A[3 * D + 1] * $[1] + A[3 * D + 2] * $[2], N[2 * F + 1] = A[3 * D] * E[0] + A[3 * D + 1] * E[1] + A[3 * D + 2] * E[2];
      });
      const C = oa(N, y.map((D) => D.map((F) => I.get(F))));
      C && (x = C.map((D) => b[D]));
    }
    x ? i.push(...x) : (g++, h(p.mesh(n.tolerance, n.angleDeg))), f(p);
  }
  return { positions: s.positions, indices: i, planar: d.length - g, planarFallbacks: g, bands: w, ...a ? { faceOf: a } : {} };
}
const ia = (e, t) => `${Math.round(e.x * 1e6)},${Math.round(e.y * 1e6)},${Math.round(e.z * 1e6)},${Math.round(t * 1e6)}`, Ge = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Qe = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]];
function aa(e, t) {
  const n = /* @__PURE__ */ new Map();
  for (const r of e) {
    const s = r.geomType;
    if (s !== "cylinder" && s !== "cone" && s !== "torus" && s !== "revolution")
      continue;
    const i = [...r.edges()], a = r._identity();
    if (i.length !== 2)
      continue;
    const l = [], u = [], f = [];
    for (const h of i) {
      if (h.geomType !== "circle" || !h.isClosed)
        break;
      const d = [...h.faces()].filter((p) => p._identity() !== a);
      if (d.length !== 1)
        break;
      const m = h.arcCenter, w = h.normal, g = h.radius;
      if (!(g > 0))
        break;
      l.push({ center: [m.x, m.y, m.z], radius: g, normal: Xt([w.x, w.y, w.z]) }), u.push(ia(m, g)), f.push(d[0]);
    }
    if (l.length !== 2 || u[0] === u[1] || Math.abs(Ge(l[0].normal, l[1].normal)) < 1 - 1e-9)
      continue;
    let c;
    try {
      c = [0.5, 0.1, 0.25, 0.4, 0.6, 0.75, 0.9].map((h) => {
        const d = r.positionAt(h, h);
        return [d.x, d.y, d.z];
      });
    } catch {
      continue;
    }
    n.set(a, { face: r, id: a, keys: u, others: f, circles: l, samples: c });
  }
  const o = /* @__PURE__ */ new Map();
  for (; ; ) {
    for (let l = !0; l; ) {
      l = !1;
      for (const [u, f] of n)
        f.others.some((c) => c.geomType !== "plane" && !n.has(c._identity())) && (n.delete(u), l = !0);
    }
    const r = /* @__PURE__ */ new Map(), s = (l) => {
      let u = r.get(l) ?? l;
      for (; u !== (r.get(u) ?? u); )
        u = r.get(u);
      return r.set(l, u), u;
    };
    for (const l of n.values()) {
      const u = s(l.keys[0]), f = s(l.keys[1]);
      u !== f && r.set(u, f);
    }
    const i = /* @__PURE__ */ new Map();
    for (const l of n.values()) {
      const u = s(l.keys[0]), f = i.get(u);
      f ? f.push(l) : i.set(u, [l]);
    }
    const a = [];
    o.clear();
    for (const l of i.values()) {
      const u = ca(l, t);
      if (u)
        for (const [f, c] of u)
          o.set(f, c);
      else
        a.push(...l.map((f) => f.id));
    }
    if (!a.length)
      return o;
    for (const l of a)
      n.delete(l);
  }
}
function ca(e, t) {
  const n = e[0].circles[0].center, o = e[0].circles[0].normal, r = Math.max(1, ...e.flatMap((g) => g.circles.map((p) => p.radius))), s = (g) => {
    const p = Qe(g, n), y = Ge(p, o);
    return [Math.hypot(p[0] - y * o[0], p[1] - y * o[1], p[2] - y * o[2]), y];
  }, i = t.angleDeg * Math.PI / 180, a = /* @__PURE__ */ new Map();
  for (const g of e) {
    for (const R of g.circles) {
      if (Math.abs(Ge(R.normal, o)) < 1 - 1e-9)
        return;
      const B = Qe(R.center, n), U = Ge(B, o);
      if (Math.hypot(B[0] - U * o[0], B[1] - U * o[1], B[2] - U * o[2]) > 1e-7 * r)
        return;
    }
    const [p, y] = [g.circles[0].radius, Ge(Qe(g.circles[0].center, n), o)], [M, T] = [g.circles[1].radius, Ge(Qe(g.circles[1].center, n), o)], v = 1e-6 * r, $ = g.samples.map(s), [E, x] = $[0];
    let b;
    const I = M - p, N = T - y, C = E - p, D = x - y, F = 2 * (I * D - N * C), A = Math.hypot(I, N);
    if (!(A > v))
      return;
    const O = Math.abs(F) / A <= 2 * v;
    if (O || g.face.geomType === "cylinder" || g.face.geomType === "cone") {
      if (!O)
        return;
      for (const [R, B] of $)
        if (Math.abs((R - p) * N - (B - y) * I) / A > v)
          return;
      if (g.face.geomType === "cylinder" && (Math.abs(p - M) > v || Math.abs(g.face.radius - p) > v))
        return;
      b = [[p, y], [M, T]];
    } else {
      const R = I * I + N * N, B = C * C + D * D, U = (D * R - N * B) / F, Y = (I * B - C * R) / F, ze = p + U, at = y + Y, $e = Math.hypot(U, Y);
      if (!($e > v) || !Number.isFinite($e))
        return;
      for (const [Ie, ye] of $)
        if (Math.abs(Math.hypot(Ie - ze, ye - at) - $e) > v)
          return;
      const ct = (Ie, ye) => Math.atan2(ye - at, Ie - ze), $t = (Ie) => (Ie % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), We = ct(p, y);
      let Le = $t(ct(M, T) - We);
      $t(ct(E, x) - We) > Le && (Le -= 2 * Math.PI);
      for (const [Ie, ye] of $)
        if ((Le > 0 ? $t(ct(Ie, ye) - We) : $t(We - ct(Ie, ye))) > Math.abs(Le) + 1e-9)
          return;
      const Io = Math.min(i, 2 * Math.acos(Math.max(-1, 1 - t.tolerance / $e))), It = Math.max(1, Math.ceil(Math.abs(Le) / Io - 1e-9));
      b = Array.from({ length: It + 1 }, (Ie, ye) => ye === 0 ? [p, y] : ye === It ? [M, T] : [ze + $e * Math.cos(We + Le * ye / It), at + $e * Math.sin(We + Le * ye / It)]);
    }
    if (b.some(([R]) => !(R > v)))
      return;
    a.set(g.id, b);
  }
  const l = [...a.values()].flat().map(([g]) => g), u = Math.max(8, Math.ceil(360 / t.angleDeg - 1e-9), ...l.map((g) => Math.ceil(Math.PI / Math.max(Math.acos(Math.max(-1, 1 - t.tolerance / g)), 1e-9))));
  if (u > 4096)
    return;
  const f = Math.abs(o[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], c = Xt(Xe(f, o)), h = Xe(o, c), d = Array.from({ length: u }, (g, p) => Math.cos(2 * Math.PI * p / u)), m = Array.from({ length: u }, (g, p) => Math.sin(2 * Math.PI * p / u)), w = /* @__PURE__ */ new Map();
  for (const g of e) {
    const p = a.get(g.id), y = new Float64Array(3 * u * p.length);
    p.forEach(([A, O], R) => {
      for (let B = 0; B < u; B++)
        for (let U = 0; U < 3; U++)
          y[3 * (R * u + B) + U] = n[U] + O * o[U] + A * (d[B] * c[U] + m[B] * h[U]);
    });
    const M = Math.floor((p.length - 1) / 2), T = M * u, v = T + 1, $ = T + u + 1, E = (A) => [y[3 * A], y[3 * A + 1], y[3 * A + 2]], x = E(T), b = E(v), I = E($), N = [0, 1, 2].map((A) => (x[A] + b[A] + I[A]) / 3);
    let C;
    try {
      C = g.face.normalAt(N);
    } catch {
      return;
    }
    const D = Ge(Xe(Qe(b, x), Qe(I, x)), [C.x, C.y, C.z]);
    if (!D)
      return;
    const F = new Uint32Array(6 * u * (p.length - 1));
    for (let A = 0; A + 1 < p.length; A++)
      for (let O = 0; O < u; O++) {
        const R = A * u + O, B = A * u + (O + 1) % u, U = R + u, Y = B + u;
        F.set(D > 0 ? [R, B, Y, R, Y, U] : [R, Y, B, R, U, Y], 6 * (A * u + O));
      }
    w.set(g.id, { vertices: y, triangles: F });
  }
  return w;
}
const Xe = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Xt = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return e.map((n) => n / t);
};
function la(e, t, n) {
  const o = e._identity(), r = e.normalAt(), s = /* @__PURE__ */ new Set(), i = t.positions;
  let a;
  const l = /* @__PURE__ */ new Set();
  for (const v of e.edges()) {
    const $ = [...v.faces()].filter((x) => x._identity() !== o);
    if ($.length !== 1)
      return;
    const E = $[0];
    if (E.geomType === "plane") {
      if (!(v._isStraight ? v._isStraight() : v.geomType === "line"))
        return;
      const x = v.start, b = v.end, I = t.add(x.x, x.y, x.z), N = t.add(b.x, b.y, b.z);
      a ?? (a = r.x * x.x + r.y * x.y + r.z * x.z), I !== N && s.add(I < N ? `${I},${N}` : `${N},${I}`);
    } else if (l.add(E._identity()), a === void 0) {
      const x = v.start;
      a = r.x * x.x + r.y * x.y + r.z * x.z;
    }
  }
  if (a === void 0)
    return;
  const u = 2e-5 + 1e-9 * Math.abs(a), f = (v) => Math.abs(r.x * i[3 * v] + r.y * i[3 * v + 1] + r.z * i[3 * v + 2] - a) <= u;
  for (const v of l) {
    const $ = n.get(v);
    if (!$)
      return;
    for (const [E, x] of $)
      f(E) && f(x) && s.add(E < x ? `${E},${x}` : `${x},${E}`);
  }
  const c = /* @__PURE__ */ new Map();
  for (const v of s) {
    const [$, E] = v.split(",").map(Number);
    for (const [x, b] of [[$, E], [E, $]]) {
      const I = c.get(x);
      I ? I.push(b) : c.set(x, [b]);
    }
  }
  for (const v of c.values())
    if (v.length !== 2)
      return;
  const h = [], d = /* @__PURE__ */ new Set();
  for (const v of c.keys()) {
    if (d.has(v))
      continue;
    const $ = [v];
    d.add(v);
    let E = v, x = c.get(v)[0];
    for (; x !== v; ) {
      if (d.has(x))
        return;
      $.push(x), d.add(x);
      const [b, I] = c.get(x), N = b === E ? I : b;
      E = x, x = N;
    }
    if ($.length < 3)
      return;
    h.push($);
  }
  const m = Math.abs(r.x) < 0.9 ? [1, 0, 0] : [0, 1, 0], w = [r.x, r.y, r.z], g = Xt(Xe(m, w)), p = Xe(w, g), y = (v) => {
    let $ = 0;
    for (let E = 0, x = v.length - 1; E < v.length; x = E++) {
      const b = v[x], I = v[E], N = i[3 * b] * g[0] + i[3 * b + 1] * g[1] + i[3 * b + 2] * g[2], C = i[3 * b] * p[0] + i[3 * b + 1] * p[1] + i[3 * b + 2] * p[2], D = i[3 * I] * g[0] + i[3 * I + 1] * g[1] + i[3 * I + 2] * g[2], F = i[3 * I] * p[0] + i[3 * I + 1] * p[1] + i[3 * I + 2] * p[2];
      $ += N * F - D * C;
    }
    return Math.abs($);
  }, M = h.map(y), T = M.indexOf(Math.max(...M));
  return [h[T], ...h.filter((v, $) => $ !== T)];
}
const Jt = (e) => {
  const t = Math.round(e * 1e6) / 1e6;
  return Object.is(t, -0) ? 0 : t;
};
function hr(e, t) {
  const n = [], o = [], r = new bt(), s = new Uint32Array(e.positions.length / 3);
  for (let a = 0; a < s.length; a++) {
    const l = Math.round(e.positions[3 * a] * 1e6), u = Math.round(e.positions[3 * a + 1] * 1e6), f = Math.round(e.positions[3 * a + 2] * 1e6);
    let c = r.get(l, u, f);
    c === void 0 && (c = n.length / 3, r.set(l, u, f, c), n.push(Jt(e.positions[3 * a]), Jt(e.positions[3 * a + 1]), Jt(e.positions[3 * a + 2]))), s[a] = c;
  }
  const i = /* @__PURE__ */ new Map();
  for (let a = 0; a < e.indices.length; a += 3) {
    const l = s[e.indices[a]], u = s[e.indices[a + 1]], f = s[e.indices[a + 2]];
    if (!(l === u || u === f || f === l)) {
      o.push(l, u, f);
      for (const c of [Fe(l, u), Fe(u, f), Fe(f, l)])
        i.set(c, (i.get(c) ?? 0) + 1);
    }
  }
  for (const [a, l] of i) {
    const u = Math.floor(a / 67108864), f = a - u * 67108864;
    if (l !== 1 || i.get(Fe(f, u)) !== 1)
      throw new _("kernel-failure", S`${t}: the exact tessellation is not a closed surface, so it cannot be displayed.`);
  }
  if (n.length > Ro || o.length > Do)
    throw new _("unsupported", S`${t}: the exact display mesh exceeds 250000 vertices or 500000 triangles.`);
  if (o.length < 12)
    throw new _("kernel-failure", S`${t}: the exact result has no displayable solid.`);
  return { positions: n, indices: o };
}
function Rn(e, t, n, o = Lr) {
  if (sa(t))
    for (const r of [!0, !1])
      try {
        const s = St(e, t, { ...o, bands: r });
        if (!s)
          break;
        if (s.bands && s.planarFallbacks)
          continue;
        return hr(s, n);
      } catch (s) {
        if (s instanceof _ && s.code === "unsupported")
          throw s;
      }
  return hr(e.tessellate(t, o), n);
}
function dr({ positions: e, indices: t }) {
  let n = 0;
  for (let o = 0; o < t.length; o += 3) {
    const [r, s, i] = [3 * t[o], 3 * t[o + 1], 3 * t[o + 2]];
    n += e[r] * (e[s + 1] * e[i + 2] - e[s + 2] * e[i + 1]) - e[r + 1] * (e[s] * e[i + 2] - e[s + 2] * e[i]) + e[r + 2] * (e[s] * e[i + 1] - e[s + 1] * e[i]);
  }
  return n / 6;
}
const ot = 1048576, po = 4, ua = Object.freeze({ maxFeatureEdges: 400, maxShellFaces: 160, maxMemoryBytes: 512 * ot, recycleAboveBytes: 192 * ot, requestTimeoutMs: 6e4, maxStepImportBytes: 4 * ot }), Nc = Object.freeze({ maxFeatureEdges: 1e3, maxShellFaces: 500, maxMemoryBytes: 2048 * ot, recycleAboveBytes: 512 * ot, requestTimeoutMs: 12e4, maxStepImportBytes: 16 * ot }), _c = Object.freeze({ maxFeatureEdges: 1 / 0, maxShellFaces: 1 / 0, maxMemoryBytes: 1 / 0, recycleAboveBytes: 1 / 0, requestTimeoutMs: 1 / 0, maxStepImportBytes: 1 / 0 });
function Pc(e, t = ua) {
  const n = { ...t };
  for (const o of Object.keys(t)) {
    const r = e?.[o];
    typeof r == "number" && r > 0 && (n[o] = r);
  }
  return Object.freeze(n);
}
function fa(e) {
  const t = e.requestTimeoutMs;
  return Number.isFinite(t) && t > 0 ? Math.max(1, Math.floor(t / 2e3)) : void 0;
}
function ha(e) {
  const t = fa(e);
  return { ...Number.isFinite(e.maxMemoryBytes) && e.maxMemoryBytes > 0 ? { maxMemoryBytes: e.maxMemoryBytes } : {}, ...t !== void 0 ? { guardSeconds: t } : {} };
}
const da = (e) => {
  const t = e.part;
  return t && typeof t.faces == "function" ? t : void 0;
};
function pa(e, t) {
  const [n, o, r] = t.faceNormal, s = Math.hypot(n, o, r);
  if (!(s > 0))
    return;
  const i = [n / s, o / s, r / s], a = e.filter((u) => {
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
function ma(e, t, n = "all") {
  const o = da(e);
  if (!o)
    return;
  const r = [...o.faces()];
  let s;
  if (t !== "shell" && n !== "all" && "edgeIndices" in n) {
    if (!o.edges)
      return;
    const l = [...o.edges()];
    s = n.edgeIndices.map((u) => l[u]).filter(Boolean);
  } else if (t !== "shell" && n !== "all") {
    const l = pa(r, n);
    if (!l)
      return { edges: 0, curvedEdges: 0, faces: r.length, weightedEdges: 0 };
    s = l.edges();
  } else if (o.edges)
    s = o.edges();
  else {
    const l = /* @__PURE__ */ new Map();
    let u = 0;
    for (const f of r)
      for (const c of f.edges())
        l.set(c._identity?.() ?? String(u++), c);
    s = l.values();
  }
  let i = 0, a = 0;
  for (const l of s)
    i++, l.geomType !== "line" && a++;
  return { edges: i, curvedEdges: a, faces: r.length, weightedEdges: i - a + po * a };
}
function ga(e, t, n, o) {
  if (!Number.isFinite(o.maxFeatureEdges) && !Number.isFinite(o.maxShellFaces))
    return;
  const r = ma(e, t, n);
  if (r) {
    if (t === "shell") {
      if (r.faces > o.maxShellFaces)
        throw new _("unsupported", S`Shelling a body with ${r.faces} faces is too much for the exact kernel on this device, which allows ${o.maxShellFaces}. Shell a simpler body, or add the holes after shelling.`);
    } else if (r.weightedEdges > o.maxFeatureEdges) {
      const s = Math.floor(o.maxFeatureEdges / po), i = o.maxFeatureEdges;
      throw new _("unsupported", t === "fillet" ? S`Rounding ${r.edges} edges (${r.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${s} curved or ${i} straight edges per feature. Choose a face with fewer edges.` : S`Beveling ${r.edges} edges (${r.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${s} curved or ${i} straight edges per feature. Choose a face with fewer edges.`);
    }
    return r;
  }
}
function ya(e, t, n, o = {}) {
  const r = t.nodes[n];
  if (r?.kind !== "exact-feature")
    throw new _("invalid-input", S`${n} is not an exact feature`);
  const s = Dt(e, t, n, { local: !0, limits: o.limits, breps: o.breps });
  if (!e.isValid(s))
    throw new _("kernel-failure", S`${r.name}: the exact result is not a valid closed solid.`);
  const i = Rn(e, s, r.name);
  return { display: { sourceKey: Br(t, n), ...i }, volume: e.volume(s) };
}
const pr = 1e-7, mr = 1e-6, wa = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, gr = (e, t) => Math.abs(e - t) / Math.max(Math.abs(t), 1e-12), En = (e) => [e[0], e[1], e[2]], Ma = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function mo(e) {
  if (!(e instanceof _))
    return e;
  const t = e.message;
  let n, o;
  return /^This is not a STEP file/.test(t) ? o = S("This is not a STEP file: it does not start with ISO-10303-21.") : /^The STEP file is incomplete/.test(t) ? o = S("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).") : /^STEP input must not be empty/.test(t) ? o = S("The STEP file is empty.") : /^The STEP file holds no solid/.test(t) ? o = S("The STEP file holds no solid (no B-rep body).") : (n = /^The STEP file is malformed: ([\s\S]*)$/.exec(t)) ? o = S`The STEP file is malformed: ${n[1]}` : (n = /^The STEP file cannot be read exactly: ([\s\S]*)$/.exec(t)) ? o = S`The STEP file cannot be read exactly, so nothing was imported: ${n[1]}` : (n = /^The STEP file's (.*) is an open surface \(a sheet\), not a closed solid\.$/.exec(t)) ? o = S`The STEP file's ${n[1]} is an open surface (a sheet), not a closed solid, so nothing was imported.` : (n = /^The STEP file's (.*) is not a valid closed solid, even after repair\.$/.exec(t)) ? o = S`The STEP file's ${n[1]} is not a valid closed solid, even after repair, so nothing was imported.` : (n = /^The STEP file holds (\d+) bodies; at most (\d+) can be imported\.$/.exec(t)) && (o = S`The STEP file holds ${n[1]} bodies; at most ${n[2]} can be imported at once.`), o ? new _(e.code, o, { cause: e }) : e;
}
function va(e, t, n, o) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new _("invalid-input", S("The STEP file is empty."));
  if (t.byteLength > Ut)
    throw new _("unsupported", S`The STEP file is larger than ${Ut / 1048576} MiB.`);
  let r;
  o?.({ phase: "read", done: 0, total: 1 });
  try {
    r = e.importStepBodies(t, { maxBodies: In });
  } catch (l) {
    throw mo(l);
  }
  const s = n.replace(/\.(step|stp)$/i, "") || "STEP body", i = r.bodies.length, a = r.bodies.map(({ solid: l, name: u, color: f, occurrence: c, instanceOf: h, placement: d }, m) => {
    o?.({ phase: "body", done: m, total: i });
    const w = Ma(u) || (i > 1 ? `${s} ${m + 1}` : s), g = { name: w, occurrence: c ? c.map((p) => ({ product: p.product, instance: p.instance })) : null, color: wa(f) };
    if (typeof h == "number" && d) {
      const p = d.rotation;
      return { ...g, copyOf: { source: h, transform: { position: En(d.translation), rotation: ko([p[0][0], p[0][1], p[0][2], p[1][0], p[1][1], p[1][2], p[2][0], p[2][1], p[2][2]]), scale: [1, 1, 1] } } };
    }
    return { ...g, body: go(e, l, w) };
  });
  return o?.({ phase: "body", done: i, total: i }), { bodies: a, notes: r.notes };
}
function go(e, t, n) {
  const o = e.volume(t), r = e.area(t), s = e.bbox(t), i = e.exportStep(t);
  if (i.length > Fn)
    throw new _("unsupported", S`${n}: its exact B-rep is larger than ${Fn / 1048576} MiB as STEP, so it cannot be stored in the model.`);
  return { brep: { format: "step", text: i }, measures: { volume: o, area: r, min: En(s.min), max: En(s.max) }, display: Rn(e, t, n, Fo) };
}
function xa(e, t, n) {
  const o = e.importStepBodies(t.brep.text, { maxBodies: 1 });
  if (o.bodies.length !== 1)
    throw new _("kernel-failure", S`${n}: the stored exact B-rep does not hold exactly one solid.`);
  const r = o.bodies[0].solid, s = e.bbox(r), i = t.measures;
  if (gr(e.volume(r), i.volume) > pr || gr(e.area(r), i.area) > pr || [0, 1, 2].some((a) => Math.abs(s.min[a] - i.min[a]) > mr || Math.abs(s.max[a] - i.max[a]) > mr))
    throw r.dispose(), new _("kernel-failure", S`${n}: its stored exact B-rep does not read back as it was imported (volume, area or box differ), so exact work on it is refused. Import the STEP file again.`);
  return r;
}
function yo(e, t = 16) {
  const n = /* @__PURE__ */ new Map(), o = (s, i) => xa(e, s, i), r = (s) => `${Uo(s)}|${JSON.stringify(s.measures)}`;
  return {
    /** Read every exact body of `nodes` that is not cached yet. Call outside `k.scope`. The bodies of
     * this request are all kept (a 58-body STEP board measured with only 16 kept read 42 of them
     * twice); older ones are dropped down to `capacity`. */
    warm(s) {
      const i = /* @__PURE__ */ new Set();
      for (const a of s) {
        if (a.kind !== "exact-body")
          continue;
        const l = a, u = r(l), f = n.get(u);
        if (i.add(u), f) {
          n.delete(u), n.set(u, f);
          continue;
        }
        n.set(u, o(l, l.name));
      }
      for (const [a, l] of n) {
        if (n.size <= Math.max(t, i.size))
          break;
        i.has(a) || (n.delete(a), l.dispose());
      }
    },
    /** The cached solid, or one read now (owned by the caller's scope). */
    solid(s) {
      return n.get(r(s)) ?? o(s, s.name);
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
class mt extends _ {
  constructor(n, o) {
    super(n.code, n.message, o);
    ne(this, "diagnostic");
    this.diagnostic = n, this.name = "ExactLoweringError";
  }
}
const gt = (e) => {
  throw new _("unsupported", e);
};
function yr(e, t, n) {
  if (!n?.some((r) => r !== 0))
    return Un([...t]), e.profile.polygon([t]);
  Un([...t], [...n]);
  const o = t.map((r, s) => {
    const i = t[(s + 1) % t.length], a = n[s] ?? 0;
    return a ? { kind: "arc", via: Ur(r, i, a), to: i } : { kind: "line", to: i };
  });
  return e.profile.path(t[0], o);
}
const wr = (e, t, n) => {
  const o = e.profile.circle(n);
  return t[0] || t[1] ? e.profile.translate(o, [t[0], t[1]]) : o;
};
function Mr(e, t, n) {
  const o = t.profile;
  switch (o.kind) {
    case "rectangle":
      return e.profile.rectangle(_e(o.width, n), _e(o.depth, n), !0);
    case "circle":
      return wr(e, o.center ?? [0, 0], _e(o.radius, n));
    case "outline":
      return yr(e, o.points, o.bulges);
    case "region": {
      Go(o.loops, (i) => _e(i, n));
      const r = (i) => i.kind === "circle" ? wr(e, [_e(i.center[0], n), _e(i.center[1], n)], _e(i.radius, n)) : yr(e, i.points, i.bulges), s = o.loops.map(r).map((i) => ({ profile: i, area: e.profile.area(i) })).sort((i, a) => a.area - i.area);
      return e.profile.subtract(s[0].profile, ...s.slice(1).map((i) => i.profile));
    }
    case "path":
      return gt("Close the sketch path before creating a solid.");
    default:
      return gt(`Sketch profile '${o.kind}' has no exact lowering.`);
  }
}
function ft(e, t, n) {
  let o = t;
  return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((r, s) => {
    n[s] && (o = e.rotate(o, r, n[s]));
  }), o;
}
const yt = () => ({ origins: /* @__PURE__ */ new Map(), old: /* @__PURE__ */ new Map() }), Ea = /* @__PURE__ */ new Set(["box", "cylinder", "sphere", "hole", "code", "extrusion", "revolution", "exact-body"]);
function ba(e, t, n, o, r) {
  const s = e.topology(t), { faces: i } = s, { id: a } = n;
  if (qo.has(n.kind)) {
    if (n.kind !== "exact-body")
      for (const c of i)
        o.origins.set(Wt(a, c.index), `${a}~${n.kind}.${c.index}/${i.length}`);
    return e.nameFaces(t, i.map((c) => Wt(a, c.index)));
  }
  const l = Gi(s).map((c) => Zo(a, c)), u = r ? co(r.shape) : n.kind !== "extrusion", f = n.kind === "code" ? st(n.program.version + n.program.source) : "";
  return u || (o.unsteady = !0), l.forEach((c, h) => {
    o.old.set(Wt(a, h), { name: c, sure: u });
    const d = r && i[h].name && r.names.origins.get(i[h].name);
    d && o.origins.set(c, `${a}~${f}.${d}`);
  }), e.nameFaces(t, l);
}
const Sa = (e, t, n, o) => e.nameFaces(t, e.topology(t).faces.map((r) => Hr(r.name) ? Yo(n, o, r.name) : null));
function Qt(e, t, n, o) {
  return Bo(e.topology(n), o, (r) => Jo(t, r));
}
function Ta(e, t) {
  const n = t.lastIndexOf("/") + 1, o = e.old.get(t.slice(n));
  return o ? { name: t.slice(0, n) + o.name, sure: o.sure } : void 0;
}
function wo(e) {
  const t = new Map([...e.old].map(([n, { name: o, sure: r }]) => [o, { name: n, sure: r }]));
  return (n) => {
    const o = n.lastIndexOf("/") + 1, r = t.get(n.slice(o));
    return r && { name: n.slice(0, o) + r.name, sure: r.sure };
  };
}
function Mo(e, t, n, o, r, s) {
  if (!r.some((M) => zo(t, M)))
    return Qt(e, t, o, r);
  let i = !0;
  const a = r.map((M) => ({ ...M, faces: M.faces.map((T) => {
    if (!Lo(t, T))
      return T;
    const v = Ta(s, T);
    return v?.sure || (i = !1), v?.name ?? T;
  }).sort() }));
  if (i)
    return Qt(e, t, o, a);
  const l = () => {
    throw new Gr([], S("Its edges were chosen in an older version by face numbers that can change, and nothing shows any more which edges were meant. Choose the edges again; nothing was rebuilt."));
  }, { display: u } = n;
  if (!u || u.sourceKey !== Br(t, n.id))
    return l();
  const f = e.topology(o), c = f.edges.reduce((M, T) => T.points.reduce((v, $) => Math.max(v, ...$.map(Math.abs)), M), 1), { size: h, operation: d } = An(n, t), m = 2 * Lr.tolerance, w = f.edges.flatMap((M, T) => {
    const v = M.points.length, $ = M.curve === "line", E = $ ? [M.points[0].map((x, b) => (x + M.points[v - 1][b]) / 2)] : Array.from({ length: Math.min(5, v) }, (x, b) => M.points[Math.round((v - 1) * (0.3 + 0.1 * b))]);
    return Math.max(...E.map((x) => rs(x, u))) > ($ ? 1e-5 * c : m) ? [T] : [];
  }), g = dr(u), p = (M) => {
    if (!M.every((T) => w.includes(T)))
      return !1;
    try {
      const T = d === "fillet" ? e.fillet(o, h, { edgeIndices: M }) : e.chamfer(o, h, { edgeIndices: M });
      return Math.abs(dr(Rn(e, T, n.name)) - g) <= 1e-6 * Math.abs(g);
    } catch {
      return !1;
    }
  };
  let y;
  try {
    y = Qt(e, t, o, a);
  } catch {
  }
  return y && p(y) ? y : w.length === r.length && p(w) ? w : l();
}
function Ce(e, t, n, o, r, s, i = !1, a, l = yt()) {
  const u = i ? "named:" + n : n, f = r.get(u);
  if (f)
    return f;
  const c = t.nodes[n];
  let h, d;
  try {
    switch (c.kind) {
      case "box":
        h = e.box(c.size);
        break;
      case "cylinder":
        h = e.cylinder(c.radius, c.height);
        break;
      case "sphere":
        h = e.sphere(c.radius);
        break;
      // A standard hole: the same profile Manifold revolves; SMLib makes its walls true cylinders and cones.
      case "hole": {
        const p = Wo(c);
        h = e.revolve(e.profile.polygon([p]), 360), i && (h = yn(e, h, so(p), !1));
        break;
      }
      case "code": {
        const { shape: p } = zr(c.program), y = i ? Bi(p) : void 0, M = Cn(e, p, y);
        if (y && (d = { shape: p, names: y }), !M)
          throw new _("invalid-input", "Code produces no printable solid.");
        h = M;
        break;
      }
      case "extrusion": {
        const { distance: p, start: y, plane: M } = Ko(c, t), T = t.sketches[c.sketchId];
        h = e.extrude(Mr(e, T, t), p), i && (h = gn(e, h, sr(T, (v) => _e(v, t)))), y && (h = e.translate(h, [0, 0, y])), M === "XZ" ? h = ft(e, h, [90, 0, 0]) : M === "YZ" && (h = ft(e, h, [90, 0, 90]));
        break;
      }
      case "revolution": {
        const { plane: p, angle: y, axisOffset: M } = Xo(c, t);
        let T = Mr(e, t.sketches[c.sketchId], t);
        M && (T = e.profile.translate(T, [-M, 0])), h = uo(e, T, y), i && (h = yn(e, h, ki(sr(t.sketches[c.sketchId], (v) => _e(v, t)), -M), e.profile.bounds(T).max[0] <= 0)), p === "XY" ? h = ft(e, h, [-90, 0, 0]) : p === "YZ" && (h = ft(e, h, [0, 0, 90])), M && (h = e.translate(h, p === "YZ" ? [0, M, 0] : [M, 0, 0]));
        break;
      }
      case "mirror": {
        const { axis: p, offset: y } = Ho(c, t), M = [0, 0, 0];
        if (M[p] = 1, h = e.mirror(Ce(e, t, c.source, o, r, s, i, a, l), M), y) {
          const T = [0, 0, 0];
          T[p] = 2 * y, h = e.translate(h, T);
        }
        break;
      }
      case "split": {
        const { normal: p, offset: y } = Vo(c, t), M = Ce(e, t, c.source, o, r, s, i, a, l), T = () => new _("invalid-input", c.side === "positive" ? S("Nothing of the body lies on the + side of the split plane") : S("Nothing of the body lies on the − side of the split plane"));
        let v;
        try {
          v = e.splitByPlane(M, p, y);
        } catch ($) {
          throw $ instanceof Error && /nothing of the part lies/i.test($.message) ? T() : $;
        }
        if (h = c.side === "positive" ? v[0] : v[1], e.solidCount(h) < 1 || !(e.volume(h) > 1e-8))
          throw T();
        break;
      }
      case "pattern": {
        const p = jo(c, t), y = Ce(e, t, c.source, o, r, s, i, a, l), M = [y];
        if (p.mode === "linear")
          for (let T = 1; T < p.count; T++) {
            const v = [0, 0, 0];
            v[p.axis] = T * p.spacing, M.push(e.translate(y, v));
          }
        else {
          const T = p.sweep / (Math.abs(p.sweep) === 360 ? p.count : p.count - 1), v = [0, 0, 0];
          v[p.axis] = 1;
          for (let $ = 1; $ < p.count; $++)
            M.push(e.rotate(y, v, $ * T, p.center));
        }
        i && M.forEach((T, v) => {
          M[v] = Sa(e, T, n, v);
        }), h = e.union(M[0], ...M.slice(1)), l.unsteady = !0;
        break;
      }
      case "boolean": {
        (c.useHoleRoles || c.operation !== "subtract") && (l.unsteady = !0);
        const p = c.inputs.map((y) => Ce(e, t, y, o, r, s, i, a, l));
        if (c.useHoleRoles) {
          const y = p.filter((v, $) => t.nodes[c.inputs[$]].role !== "hole"), M = p.filter((v, $) => t.nodes[c.inputs[$]].role === "hole");
          y.length || gt("A combination of holes only has no solid to export.");
          const T = y.length > 1 ? e.union(y[0], ...y.slice(1)) : y[0];
          h = M.length ? e.subtract(T, ...M) : T;
        } else
          h = c.operation === "union" ? e.union(p[0], ...p.slice(1)) : c.operation === "subtract" ? e.subtract(p[0], ...p.slice(1)) : e.intersect(p[0], ...p.slice(1));
        break;
      }
      case "exact-feature": {
        const p = An(c, t), y = Vr(p.edges) ? p.edges.references : void 0, M = Ce(e, t, c.source, o, r, s, i || !!y, a, l), T = y ? { edgeIndices: Mo(e, t, c, M, y, l) } : p.edges;
        s && ga(M, p.operation, T, s), h = p.operation === "fillet" ? e.fillet(M, p.size, T) : p.operation === "chamfer" ? e.chamfer(M, p.size, T) : e.shell(M, p.size, p.openFaces);
        break;
      }
      case "exact-body":
        h = a ? a.solid(c) : yo(e, 0).solid(c);
        break;
      case "instance": {
        const p = t.nodes[c.source], y = (i ? "named:" : "") + "local:" + c.source;
        let M = r.get(y);
        if (!M) {
          const T = { ...t, nodes: { ...t.nodes, [p.id]: { ...p, transform: { ...jr(), scale: [...p.transform.scale] } } } };
          M = Ce(e, T, p.id, o, /* @__PURE__ */ new Map(), s, i, a, l), r.set(y, M);
        }
        h = M;
        break;
      }
      case "mesh":
        return gt(c.surface ? "Reference surfaces have no exact solid." : "Imported meshes have no exact B-rep; only bodies built from primitives, sketches, features and CAD Script can be exported or measured exactly.");
      default:
        return gt(`'${c.kind}' has no exact lowering.`);
    }
    i && Ea.has(c.kind) && (h = ba(e, h, c, l, d));
    const { scale: m, rotation: w, position: g } = c.transform;
    m.some((p) => p !== 1) && (h = e.scale(h, m)), h = ft(e, h, w), g.some((p) => p !== 0) && (h = e.translate(h, g));
  } catch (m) {
    if (m instanceof mt)
      throw m;
    const w = m instanceof _ ? m.code : "invalid-input";
    if (m instanceof Gr)
      throw new mt({ code: "invalid-input", bodyId: o, nodeId: n, feature: c.kind, reason: m.code, message: `${c.name}: ${m.message}` }, { cause: m });
    let g = m instanceof Error ? m.message : String(m);
    const p = /the kernel did not finish within ([\d.]+) s/.exec(g);
    throw p && (g = S`The exact kernel stopped this step at its own ${p[1]} s limit, so it was not built. The model was not changed. Try a simpler body.`), new mt({ code: w, bodyId: o, nodeId: n, feature: c.kind, message: `${c.name} (${c.kind}): ${g}` }, { cause: m });
  }
  return r.set(u, h), h;
}
function Dn(e, t, n, o = {}) {
  if (!t.roots.includes(n))
    throw new _("invalid-input", `${n} is not a top-level body.`);
  return Ce(e, t, n, n, /* @__PURE__ */ new Map(), o.limits, !!o.named, o.breps, o.notes);
}
function Dt(e, t, n, o = {}) {
  const r = t.nodes[n];
  if (!r)
    throw new _("invalid-input", `${n} is not a node of this model.`);
  const s = o.local ? { ...t, nodes: { ...t.nodes, [n]: { ...r, transform: jr() } } } : t, i = t.roots.find((a) => a === n) ?? n;
  return Ce(e, s, n, i, /* @__PURE__ */ new Map(), o.limits, o.named, o.breps, o.notes);
}
const vr = 2e3, xr = 6e3, bn = 4e5;
function vo(e) {
  const t = Math.hypot(...e.max.map((n, o) => n - e.min[o]));
  return Math.min(0.05, Math.max(0.01, t * 2e-4));
}
const $a = (e) => e.flatMap((t) => [t[0], t[1], t[2]]);
function Ia(e, t) {
  if (!e || !t)
    return;
  const n = e.lastIndexOf("/") + 1, o = t.get(e.slice(n));
  return o && e.slice(0, n) + o;
}
function Aa(e, t, n, o, r = { triangles: bn }, s) {
  const i = s && wo(s), a = e.topology(t);
  if (a.faces.length > vr || a.edges.length > xr)
    throw new _("unsupported", S`${o} has ${a.faces.length} faces and ${a.edges.length} edges, more than an exact drawing takes (${vr} and ${xr}).`);
  const l = e.bbox(t), u = { min: [...l.min], max: [...l.max] }, f = vo(u);
  let c = St(e, t, { tolerance: f, angleDeg: 10, faces: !0 });
  if (c?.bands && c.planarFallbacks && (c = St(e, t, { tolerance: f, angleDeg: 10, bands: !1, faces: !0 })), !c?.faceOf)
    throw new _("unsupported", S`${o}: the exact kernel did not mesh the body face by face.`);
  const h = c.indices.length / 3;
  if (h > r.triangles)
    throw new _("unsupported", S`${o}: the exact drawing would need more than ${bn} triangles.`);
  return r.triangles -= h, {
    id: n,
    name: o,
    tolerance: f,
    bounds: u,
    faces: a.faces.map((d) => {
      const m = Ia(d.name, s?.origins), w = d.name ? i?.(d.name) : void 0;
      return {
        surface: d.surface,
        ...d.name ? { name: d.name } : {},
        ...m ? { origin: m } : {},
        ...w ? { old: w } : {},
        point: [...d.point],
        normal: [...d.normal],
        ...d.radius !== void 0 ? { radius: d.radius } : {},
        ...d.axis ? { axis: { origin: [...d.axis.origin], direction: [...d.axis.direction] } } : {}
      };
    }),
    edges: a.edges.map((d) => ({
      curve: d.curve,
      faces: [...d.faces],
      points: $a(d.points),
      closed: d.closed,
      length: d.length,
      ...d.curve === "circle" && d.radius !== void 0 && d.center && d.axis ? { circle: { center: [...d.center], radius: d.radius, axis: [...d.axis] } } : {}
    })),
    mesh: { positions: Float64Array.from(c.positions), indices: Uint32Array.from(c.indices), faceOf: Uint32Array.from(c.faceOf) }
  };
}
function Na(e, t, n, o) {
  const r = [], s = [], i = { triangles: bn };
  for (const a of n) {
    const l = t.nodes[a].name;
    try {
      r.push(e.scope(() => {
        const u = yt(), f = Dn(e, t, a, { limits: o.limits, breps: o.breps, named: !0, notes: u });
        if (!e.isValid(f))
          throw new _("kernel-failure", S`${l}: the exact result is not a valid closed solid.`);
        return Aa(e, f, a, l, i, u);
      }));
    } catch (u) {
      if (o.fatal(u))
        throw u;
      const f = u instanceof mt ? u.diagnostic.code : u instanceof _ ? u.code : "kernel-failure";
      s.push({ id: a, name: l, code: f, message: u instanceof Error ? u.message : String(u) });
    }
  }
  return { bodies: r, failures: s };
}
const _a = 5, Er = 4e3, br = (e) => ({
  surface: e.surface,
  point: [...e.point],
  normal: [...e.normal],
  ...e.radius !== void 0 ? { radius: e.radius } : {},
  ...e.axis ? { axis: { origin: [...e.axis.origin], direction: [...e.axis.direction] } } : {}
});
function Pa(e, t, n, o) {
  const r = e.bbox(t), s = r.max[n] - r.min[n], i = Math.max(1e-9, s * 1e-12);
  if (!(o > r.min[n] + i && o < r.max[n] - i))
    return [];
  const a = [n === 0 ? 1 : 0, n === 1 ? 1 : 0, 0];
  let l;
  try {
    l = e.splitByPlane(t, a, o);
  } catch (h) {
    if (h instanceof _ && /nothing of the part lies/.test(h.message))
      return [];
    throw h;
  }
  const u = e.topology(l[0]), f = new Set(u.faces.filter((h) => h.surface === "plane" && h.normal[n] < -1 + 1e-9 && Math.abs(h.point[n] - o) <= Math.max(1e-7, Math.abs(o) * 1e-12)).map((h) => h.index));
  if (!f.size)
    return [];
  const c = u.edges.filter((h) => h.faces.some((d) => f.has(d)) && !h.faces.every((d) => f.has(d)));
  if (c.length > Er)
    throw new _("unsupported", S`The section's cut face has ${c.length} edges, more than ${Er}.`);
  return c.map((h) => {
    const d = h.faces.find((g) => f.has(g)), m = h.faces.find((g) => !f.has(g)), w = [br(u.faces[d]), ...m !== void 0 ? [br(u.faces[m])] : []];
    return {
      curve: h.curve,
      faces: w.map((g, p) => p),
      points: h.points.flatMap((g) => [g[0], g[1], g[2]]),
      closed: h.closed,
      length: h.length,
      surfaces: w,
      ...h.curve === "circle" && h.radius !== void 0 && h.center && h.axis ? { circle: { center: [...h.center], radius: h.radius, axis: [...h.axis] } } : {}
    };
  });
}
function Oa(e, t, n, o, r) {
  if (o.axis !== 0 && o.axis !== 1 || !Array.isArray(o.positions) || !o.positions.length || o.positions.length > _a || !o.positions.every((a) => typeof a == "number" && Number.isFinite(a) && Math.abs(a) <= 1e5))
    throw new _("invalid-input", S("Give the section axis and up to five cut positions."));
  const s = [], i = [];
  for (const a of n) {
    const l = t.nodes[a].name;
    try {
      s.push(e.scope(() => {
        const u = Dn(e, t, a, { limits: r.limits, breps: r.breps });
        if (!e.isValid(u))
          throw new _("kernel-failure", S`${l}: the exact result is not a valid closed solid.`);
        return { id: a, name: l, legs: o.positions.map((f) => Pa(e, u, o.axis, f)) };
      }));
    } catch (u) {
      if (r.fatal(u))
        throw u;
      const f = u instanceof mt ? u.diagnostic.code : u instanceof _ ? u.code : "kernel-failure";
      i.push({ id: a, name: l, code: f, message: u instanceof Error ? u.message : String(u) });
    }
  }
  return { axis: o.axis, positions: [...o.positions], bodies: s, failures: i };
}
class P extends Error {
  constructor(n, o = "invalid-input") {
    super(n);
    ne(this, "code");
    this.name = "IgesError", this.code = o;
  }
}
const Sr = 16 * 1024 * 1024, Tr = 2e5, Ca = 1e6, Ra = { 1: 25.4, 2: 1, 4: 304.8, 5: 1609344, 6: 1e3, 7: 1e6, 8: 0.0254, 9: 1e-3, 10: 10, 11: 254e-7 }, Da = { IN: 25.4, INCH: 25.4, MM: 1, FT: 304.8, MI: 1609344, M: 1e3, KM: 1e6, MIL: 0.0254, UM: 1e-3, MICRON: 1e-3, CM: 10, UIN: 254e-7 };
function wt(e) {
  const t = e.replace(/\s+/g, "").replace(/[dD]/, "E");
  return t ? /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t) ? Number(t) : NaN : NaN;
}
function xo(e, t, n, o = Ca) {
  const r = [];
  let s = 0;
  const i = e.length;
  for (; ; ) {
    if (r.length > o)
      throw new P(S`An IGES entity has more than ${o} parameters.`);
    for (; s < i && e[s] === " "; )
      s++;
    const a = /^(\d+)[Hh]/.exec(e.slice(s, s + 12));
    let l;
    if (a) {
      const f = Number(a[1]), c = s + a[0].length;
      if (c + f > i)
        throw new P(S("The IGES file is malformed: a Hollerith string runs past the end of its section."));
      for (l = { text: e.slice(c, c + f), string: !0 }, s = c + f; s < i && e[s] === " "; )
        s++;
    } else {
      let f = s;
      for (; f < i && e[f] !== t && e[f] !== n; )
        f++;
      l = { text: e.slice(s, f).trim(), string: !1 }, s = f;
    }
    if (r.push(l), s >= i)
      return { parameters: r, end: i };
    const u = e[s++];
    if (u === n)
      return { parameters: r, end: s };
    if (u !== t)
      throw new P(S("The IGES file is malformed: a parameter is followed by text that is not a delimiter."));
  }
}
const Ne = (e, t) => e.slice(t * 8, t * 8 + 8), we = (e) => {
  const t = e.trim();
  if (!t)
    return 0;
  const n = Number(t);
  return Number.isInteger(n) ? n : NaN;
};
function ka(e) {
  let t = "";
  for (let o = 0; o < e.length; o += 65536)
    t += String.fromCharCode(...e.subarray(o, Math.min(e.length, o + 65536)));
  let n = t.split(/\r\n|\n|\r/);
  return n.length && n[n.length - 1] === "" && n.pop(), n.length === 1 && n[0].length > 80 && n[0].length % 80 === 0 && (n = n[0].match(/[\s\S]{80}/g)), n.map((o) => o.length < 80 ? o.padEnd(80, " ") : o);
}
function Fa(e) {
  if (!e.byteLength)
    throw new P(S("The IGES file is empty."));
  if (e.byteLength > Sr)
    throw new P(S`The IGES file is larger than ${Sr / 1048576} MiB.`);
  const t = ka(e), n = t[0] ?? "";
  if (n[72] === "B" || n[72] === "C")
    throw new P(S("This IGES file uses the binary or compressed form; only the fixed 80-column ASCII form can be read."));
  const o = { S: [], G: [], D: [], P: [], T: [] };
  let r = "";
  for (const h of t) {
    if (h.length > 80 && h.slice(80).trim())
      throw new P(S("This is not an IGES file: its records are longer than 80 columns."));
    const d = h[72];
    if (!(d in o))
      throw new P(S("This is not an IGES file: a record has no section letter (S, G, D, P or T) in column 73."));
    if (r[r.length - 1] !== d) {
      if (r.includes(d))
        throw new P(S("This is not an IGES file: its sections are not in the order Start, Global, Directory, Parameter, Terminate."));
      r += d;
    }
    o[d].push(h);
  }
  if (!/^S?GDPT$/.test(r) && !/^S?GT$/.test(r))
    throw new P(r.includes("T") ? S("This is not an IGES file: its sections are not in the order Start, Global, Directory, Parameter, Terminate.") : S("The IGES file is incomplete: it has no Terminate section (was it cut short?)."));
  const s = o.T[0], i = [0, 1, 2, 3].map((h) => {
    const d = s.slice(h * 8, h * 8 + 8);
    return { letter: d[0], count: we(d.slice(1)) };
  });
  for (const { letter: h, count: d } of i)
    if (h in o && o[h].length !== d)
      throw new P(S`The IGES file is incomplete: its Terminate section counts ${d} ${h} records but the file has ${o[h].length} (was it cut short?).`);
  if (o.D.length % 2)
    throw new P(S("The IGES file is malformed: its Directory Entry section has an odd number of records."));
  const a = o.D.length / 2;
  if (a > Tr)
    throw new P(S`The IGES file has ${a} entities; at most ${Tr} can be read.`);
  const l = Ua(o.G.map((h) => h.slice(0, 72)).join("")), u = [];
  for (let h = 0; h < a; h++) {
    const d = o.D[2 * h], m = o.D[2 * h + 1], w = Ne(d, 8).trim().padStart(8, "0"), g = {
      de: 2 * h + 1,
      type: we(Ne(d, 0)),
      form: we(Ne(m, 4)),
      transform: we(Ne(d, 6)),
      color: we(Ne(m, 2)),
      blank: we(w.slice(0, 2)),
      subordinate: we(w.slice(2, 4)),
      use: we(w.slice(4, 6)),
      label: Ne(m, 7).trim(),
      subscript: we(Ne(m, 8)),
      parameterStart: we(Ne(d, 1)),
      parameterLines: we(Ne(m, 3))
    };
    if (![g.type, g.form, g.transform, g.color, g.parameterStart, g.parameterLines].every(Number.isFinite) || g.type < 0)
      throw new P(S`The IGES file is malformed: directory entry ${g.de} is not a valid entry.`);
    u.push({ ...g, subscript: Number.isFinite(g.subscript) ? g.subscript : 0 });
  }
  const f = o.P, c = /* @__PURE__ */ new Map();
  return {
    start: o.S.map((h) => h.slice(0, 72).trimEnd()).join(`
`).trim(),
    global: l,
    entities: u,
    entity(h) {
      if (!(!Number.isInteger(h) || h < 1 || h % 2 !== 1))
        return u[(h - 1) / 2];
    },
    parameters(h) {
      const d = c.get(h.de);
      if (d)
        return d;
      if (h.parameterStart < 1 || h.parameterLines < 1 || h.parameterStart - 1 + h.parameterLines > f.length)
        throw new P(S`The IGES file is malformed: the parameters of entity ${h.type} (directory entry ${h.de}) lie outside the Parameter Data section.`);
      let m = "";
      for (let y = h.parameterStart - 1; y < h.parameterStart - 1 + h.parameterLines; y++)
        m += f[y].slice(0, 64);
      const { parameters: w } = xo(m, l.parameterDelimiter, l.recordDelimiter);
      if (wt(w[0]?.text ?? "") !== h.type)
        throw new P(S`The IGES file is malformed: directory entry ${h.de} names entity ${h.type} but its parameters start with ${w[0]?.text ?? ""}.`);
      const p = w.slice(1);
      return c.set(h.de, p), p;
    }
  };
}
function Ua(e) {
  let t = 0, n = ",", o = ";";
  const r = (d) => {
    if (e.startsWith("1H", t) || e.startsWith("1h", t)) {
      const m = e[t + 2];
      return t += 3, m;
    }
    return d;
  };
  if (n = r(","), e[t] !== n)
    throw new P(S("The IGES file is malformed: its Global section does not start with the parameter delimiter."));
  if (t++, o = r(";"), n === o)
    throw new P(S("The IGES file is malformed: its parameter and record delimiters are the same character."));
  if (e[t] !== n && e[t] !== o)
    throw new P(S("The IGES file is malformed: its Global section does not start with the parameter delimiter."));
  const s = e[t] === o ? [] : xo(e.slice(t + 1), n, o, 64).parameters, i = (d) => s[d - 3], a = (d) => i(d)?.text ?? "", l = (d, m) => {
    const w = i(d);
    if (!w || !w.text)
      return m;
    const g = wt(w.text);
    return Number.isFinite(g) ? g : m;
  }, u = l(14, 1), f = a(15).trim().toUpperCase();
  let c = u === 3 ? Da[f.replace(/[^A-Z]/g, "")] : Ra[u];
  if (c === void 0)
    throw new P(u === 3 ? S`The IGES file's units (${f || "?"}) are not known.` : S`The IGES file's units flag ${u} is not defined.`);
  const h = l(13, 1);
  if (!(h > 0))
    throw new P(S("The IGES file is malformed: its model space scale is not positive."));
  return {
    parameterDelimiter: n,
    recordDelimiter: o,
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
const K = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], H = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], G = (e, t) => [e[0] * t, e[1] * t, e[2] * t], X = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], J = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], j = (e) => Math.hypot(e[0], e[1], e[2]), W = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1], e[2] - t[2]), Z = (e) => {
  const t = j(e);
  return t > 0 ? [e[0] / t, e[1] / t, e[2] / t] : [0, 0, 0];
};
function Mt(e) {
  const t = Math.abs(e[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  return Z(J(e, t));
}
const Me = 2 * Math.PI, en = { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }, za = (e) => ({ m: [e, 0, 0, 0, e, 0, 0, 0, e], t: [0, 0, 0] }), Ue = (e, t) => [e.m[0] * t[0] + e.m[1] * t[1] + e.m[2] * t[2], e.m[3] * t[0] + e.m[4] * t[1] + e.m[5] * t[2], e.m[6] * t[0] + e.m[7] * t[1] + e.m[8] * t[2]], ge = (e, t) => K(Ue(e, t), e.t);
function tn(e, t) {
  const n = [];
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 3; r++)
      n.push(e.m[3 * o] * t.m[r] + e.m[3 * o + 1] * t.m[3 + r] + e.m[3 * o + 2] * t.m[6 + r]);
  return { m: n, t: ge(e, t.t) };
}
function La(e) {
  const t = [0, 1, 2].map((r) => [e.m[r], e.m[3 + r], e.m[6 + r]]), n = j(t[0]);
  return n > 0 && t.every((r) => Math.abs(j(r) - n) <= 1e-9 * n) && Math.abs(X(t[0], t[1])) <= 1e-9 * n * n && Math.abs(X(t[0], t[2])) <= 1e-9 * n * n && Math.abs(X(t[1], t[2])) <= 1e-9 * n * n ? n : null;
}
function Gt(e, t, n, o) {
  const r = t, s = n;
  if (o >= e[s])
    return s - 1;
  if (o <= e[r])
    return r;
  let i = r, a = s;
  for (; a - i > 1; ) {
    const l = i + a >> 1;
    o < e[l] ? a = l : i = l;
  }
  for (; i < s - 1 && e[i + 1] <= o; )
    i++;
  return i;
}
function jt(e, t, n, o) {
  const r = [1], s = [0], i = [0];
  for (let a = 1; a <= t; a++) {
    s[a] = o - e[n + 1 - a], i[a] = e[n + a] - o;
    let l = 0;
    for (let u = 0; u < a; u++) {
      const f = i[u + 1] + s[a - u], c = f !== 0 ? r[u] / f : 0;
      r[u] = l + i[u + 1] * c, l = s[a - u] * c;
    }
    r[a] = l;
  }
  return r;
}
function Ba(e, t) {
  const n = e.poles.length, o = Gt(e.knots, e.degree, n, t), r = jt(e.knots, e.degree, o, t);
  let s = 0, i = 0, a = 0, l = 0;
  for (let u = 0; u <= e.degree; u++) {
    const f = o - e.degree + u, c = (e.weights ? e.weights[f] : 1) * r[u], h = e.poles[f];
    s += h[0] * c, i += h[1] * c, a += h[2] * c, l += c;
  }
  return [s / l, i / l, a / l];
}
function Ga(e, t, n) {
  const o = e.poles.length, r = e.poles[0].length, s = Gt(e.knotsU, e.degreeU, o, t), i = Gt(e.knotsV, e.degreeV, r, n), a = jt(e.knotsU, e.degreeU, s, t), l = jt(e.knotsV, e.degreeV, i, n);
  let u = 0, f = 0, c = 0, h = 0;
  for (let d = 0; d <= e.degreeU; d++)
    for (let m = 0; m <= e.degreeV; m++) {
      const w = s - e.degreeU + d, g = i - e.degreeV + m, p = (e.weights ? e.weights[w][g] : 1) * a[d] * l[m], y = e.poles[w][g];
      u += y[0] * p, f += y[1] * p, c += y[2] * p, h += p;
    }
  return [u / h, f / h, c / h];
}
function nn(e, t, n) {
  const o = e.poles.length, r = e.poles[0].length, s = t === "u", i = s ? e.degreeU : e.degreeV, a = s ? e.knotsU : e.knotsV, u = Gt(a, i, s ? o : r, n), f = jt(a, i, u, n), c = s ? r : o, h = [], d = [];
  for (let w = 0; w < c; w++) {
    let g = 0, p = 0, y = 0, M = 0;
    for (let T = 0; T <= i; T++) {
      const v = u - i + T, [$, E] = s ? [v, w] : [w, v], x = (e.weights ? e.weights[$][E] : 1) * f[T], b = e.poles[$][E];
      g += b[0] * x, p += b[1] * x, y += b[2] * x, M += x;
    }
    h.push([g / M, p / M, y / M]), d.push(M);
  }
  const m = d.some((w) => Math.abs(w - d[0]) > 1e-12 * Math.abs(d[0]));
  return { degree: s ? e.degreeV : e.degreeU, knots: s ? [...e.knotsV] : [...e.knotsU], poles: h, weights: m ? d : null };
}
function ue(e) {
  return e.kind === "line" ? [0, 1] : e.kind === "circle" ? [e.a0, e.a1] : [e.t0, e.t1];
}
function q(e, t) {
  if (e.kind === "line")
    return K(e.p, G(H(e.q, e.p), t));
  if (e.kind === "circle") {
    const n = J(e.n, e.x);
    return K(e.c, K(G(e.x, e.r * Math.cos(t)), G(n, e.r * Math.sin(t))));
  }
  return Ba(e, t);
}
function Eo(e) {
  if (e.kind === "line")
    return 3;
  if (e.kind === "circle")
    return Math.max(5, Math.ceil((e.a1 - e.a0) / Me * 48) + 1);
  const t = new Set(e.knots.filter((n) => n > e.t0 && n < e.t1)).size + 1;
  return Math.min(400, Math.max(9, t * Math.max(4, 2 * e.degree) + 1));
}
function dt(e, t) {
  if (e.kind === "line")
    return { kind: "line", p: ge(t, e.p), q: ge(t, e.q) };
  if (e.kind === "nurbs")
    return { ...e, poles: e.poles.map((s) => ge(t, s)) };
  const n = La(t);
  if (n === null)
    return dt(Vt(e), t);
  const o = Z(Ue(t, e.x)), r = Z(Ue(t, J(e.n, e.x)));
  return { kind: "circle", c: ge(t, e.c), n: Z(J(o, r)), x: o, r: e.r * n, a0: e.a0, a1: e.a1 };
}
function Vt(e) {
  const t = e.a1 - e.a0, n = Math.max(1, Math.ceil(t / (Math.PI / 2) - 1e-9)), o = t / n, r = Math.cos(o / 2), s = J(e.n, e.x), i = (f, c) => K(e.c, K(G(e.x, c * Math.cos(f)), G(s, c * Math.sin(f)))), a = [], l = [], u = [0, 0, 0];
  for (let f = 0; f < n; f++) {
    const c = e.a0 + f * o;
    f === 0 && (a.push(i(c, e.r)), l.push(1)), a.push(i(c + o / 2, e.r / r)), l.push(r), a.push(i(c + o, e.r)), l.push(1), f > 0 && u.push(f / n, f / n);
  }
  return u.push(1, 1, 1), { kind: "nurbs", degree: 2, knots: u, poles: a, weights: l, t0: 0, t1: 1 };
}
function $r(e) {
  return e.kind === "nurbs" ? e : e.kind === "circle" ? Vt(e) : { kind: "nurbs", degree: 1, knots: [0, 0, 1, 1], poles: [e.p, e.q], weights: null, t0: 0, t1: 1 };
}
const ja = (e, t, n, o) => {
  const r = H(e, t), s = Math.cos(o), i = Math.sin(o);
  return K(t, K(K(G(r, s), G(J(n, r), i)), G(n, X(n, r) * (1 - s))));
};
function de(e, t, n) {
  switch (e.kind) {
    case "plane":
      return K(e.o, K(G(e.x, t), G(J(e.n, e.x), n)));
    case "cylinder": {
      const o = J(e.z, e.x);
      return K(e.o, K(K(G(e.x, e.r * Math.cos(t)), G(o, e.r * Math.sin(t))), G(e.z, n)));
    }
    case "cone": {
      const o = J(e.z, e.x), r = e.r + n * Math.tan(e.semiAngle);
      return K(e.o, K(K(G(e.x, r * Math.cos(t)), G(o, r * Math.sin(t))), G(e.z, n)));
    }
    case "sphere": {
      const o = J(e.z, e.x), r = e.r * Math.cos(n);
      return K(e.o, K(K(G(e.x, r * Math.cos(t)), G(o, r * Math.sin(t))), G(e.z, e.r * Math.sin(n))));
    }
    case "torus": {
      const o = J(e.z, e.x), r = e.major + e.minor * Math.cos(n);
      return K(e.o, K(K(G(e.x, r * Math.cos(t)), G(o, r * Math.sin(t))), G(e.z, e.minor * Math.sin(n))));
    }
    case "revolution":
      return ja(q(e.curve, n), e.p, e.d, t);
    case "extrusion":
      return K(q(e.curve, t), G(e.d, n));
    case "nurbs":
      return Ga(e, t, n);
  }
}
function Kt(e) {
  switch (e.kind) {
    case "revolution": {
      const t = ue(e.curve);
      return { u: [0, Me], v: t, periodU: Me, periodV: Ir(e.curve) ? t[1] - t[0] : 0 };
    }
    case "extrusion": {
      const t = ue(e.curve);
      return { u: t, v: [0, 1], periodU: Ir(e.curve) ? t[1] - t[0] : 0, periodV: 0 };
    }
    case "nurbs": {
      const t = [e.knotsU[e.degreeU], e.knotsU[e.poles.length]], n = [e.knotsV[e.degreeV], e.knotsV[e.poles[0].length]], o = Math.max(1e-12, ...e.poles.flat().map((s) => Math.abs(s[0]) + Math.abs(s[1]) + Math.abs(s[2]))), r = (s) => [0, 0.25, 0.5, 0.75, 1].every((i) => {
        const a = s === "u" ? de(e, t[0], n[0] + i * (n[1] - n[0])) : de(e, t[0] + i * (t[1] - t[0]), n[0]), l = s === "u" ? de(e, t[1], n[0] + i * (n[1] - n[0])) : de(e, t[0] + i * (t[1] - t[0]), n[1]);
        return W(a, l) <= 1e-9 * o;
      });
      return { u: t, v: n, periodU: r("u") ? t[1] - t[0] : 0, periodV: r("v") ? n[1] - n[0] : 0 };
    }
    case "torus":
      return { u: [0, Me], v: [0, Me], periodU: Me, periodV: Me };
    case "sphere":
      return { u: [0, Me], v: [-Math.PI / 2, Math.PI / 2], periodU: Me, periodV: 0 };
    case "cylinder":
    case "cone":
      return { u: [0, Me], v: [-1, 1], periodU: Me, periodV: 0 };
    case "plane":
      return { u: [-1, 1], v: [-1, 1], periodU: 0, periodV: 0 };
  }
}
function Ir(e) {
  const [t, n] = ue(e), o = q(e, t), r = q(e, n);
  return W(o, r) <= 1e-9 * Math.max(1, j(o));
}
function bo(e, t, n) {
  const o = Kt(e), r = 1e-6 * Math.max(1e-3, o.u[1] - o.u[0]), s = 1e-6 * Math.max(1e-3, o.v[1] - o.v[0]), i = de(e, t, n), a = (w) => e.kind === "nurbs" ? Math.min(o.u[1], Math.max(o.u[0], w)) : w, l = (w) => e.kind === "nurbs" ? Math.min(o.v[1], Math.max(o.v[0], w)) : w, u = a(t - r), f = a(t + r), c = l(n - s), h = l(n + s), d = G(H(de(e, f, n), de(e, u, n)), 1 / (f - u || 1)), m = G(H(de(e, t, h), de(e, t, c)), 1 / (h - c || 1));
  return { p: i, su: d, sv: m };
}
function Va(e, t) {
  switch (e.kind) {
    case "plane": {
      const n = H(t, e.o);
      return [X(n, e.x), X(n, J(e.n, e.x))];
    }
    case "cylinder":
    case "cone": {
      const n = H(t, e.o), o = J(e.z, e.x);
      return [Math.atan2(X(n, o), X(n, e.x)), X(n, e.z)];
    }
    case "sphere": {
      const n = H(t, e.o), o = J(e.z, e.x);
      return [Math.atan2(X(n, o), X(n, e.x)), Math.asin(Math.max(-1, Math.min(1, X(n, e.z) / e.r)))];
    }
    case "torus": {
      const n = H(t, e.o), o = J(e.z, e.x), r = X(n, e.x), s = X(n, o);
      return [Math.atan2(s, r), Math.atan2(X(n, e.z), Math.hypot(r, s) - e.major)];
    }
    default:
      return null;
  }
}
function Ha(e, t, n, o = 0) {
  const r = Va(e, t);
  if (r)
    return { u: r[0], v: r[1], gap: W(de(e, r[0], r[1]), t) };
  const s = Kt(e), i = (u, f) => {
    for (let c = 0; c < 40; c++) {
      const { p: h, su: d, sv: m } = bo(e, u, f), w = H(h, t), g = X(d, d), p = X(d, m), y = X(m, m), M = -X(d, w), T = -X(m, w), v = g * y - p * p;
      if (!(Math.abs(v) > 1e-300))
        break;
      let $ = (M * y - p * T) / v, E = (g * T - p * M) / v;
      const x = (s.u[1] - s.u[0]) / 2, b = (s.v[1] - s.v[0]) / 2;
      if (Math.abs($) > x && ($ = Math.sign($) * x), Math.abs(E) > b && (E = Math.sign(E) * b), u += $, f += E, e.kind === "nurbs") {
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
      if (Math.abs($) < 1e-12 * (s.u[1] - s.u[0] + 1) && Math.abs(E) < 1e-12 * (s.v[1] - s.v[0] + 1))
        break;
    }
    return { u, v: f, gap: W(de(e, u, f), t) };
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
  if (!a || a.gap > Math.max(o, 1e-7 * l)) {
    let f = [s.u[0], s.v[0]], c = 1 / 0;
    for (let d = 0; d <= 16; d++)
      for (let m = 0; m <= 16; m++) {
        const w = s.u[0] + (s.u[1] - s.u[0]) * d / 16, g = s.v[0] + (s.v[1] - s.v[0]) * m / 16, p = W(de(e, w, g), t);
        p < c && (c = p, f = [w, g]);
      }
    const h = i(f[0], f[1]);
    (!a || h.gap < a.gap) && (a = h);
  }
  return a;
}
function Xa(e, t, n = 0) {
  const o = Kt(e), r = Math.max(1e-9, ...t.map((p) => W(p, t[0]))), s = [], i = [];
  let a, l = !1, u = !1, f = 0;
  for (const p of t) {
    const y = Ha(e, p, a, n);
    f = Math.max(f, y.gap);
    const { su: M, sv: T } = bo(e, y.u, y.v);
    if (j(J(M, T)) <= 1e-10 * Math.max(j(M) * j(T), 1e-300) || j(M) < 1e-9 * r && o.periodU > 0 || j(T) < 1e-9 * r && o.periodV > 0) {
      l = !0;
      continue;
    }
    let $ = y.u, E = y.v;
    a && (o.periodU && ($ += Math.round((a[0] - $) / o.periodU) * o.periodU), o.periodV && (E += Math.round((a[1] - E) / o.periodV) * o.periodV)), l && (s.length ? i.push(s.length) : u = !0), l = !1, s.push([$, E]), a = [$, E];
  }
  if (l && (u = !0), s.length < 3)
    return { kind: "closed", area: 0, gap: f };
  const c = s[s.length - 1][0] - s[0][0], h = s[s.length - 1][1] - s[0][1], d = o.periodU ? Math.round(c / o.periodU) : 0, m = o.periodV ? Math.round(h / o.periodV) : 0, w = i.length + (u ? 1 : 0);
  if ((d || m) && w === 1) {
    if (i.length)
      for (let p = i[0]; p < s.length; p++)
        s[p][0] -= d * o.periodU, s[p][1] -= m * o.periodV;
  } else {
    if (d && !m)
      return { kind: "wrap", along: "u", advance: Math.sign(d), across: s.reduce((p, y) => p + y[1], 0) / s.length, gap: f };
    if (m && !d)
      return { kind: "wrap", along: "v", advance: Math.sign(m), across: s.reduce((p, y) => p + y[0], 0) / s.length, gap: f };
  }
  let g = 0;
  for (let p = 0; p < s.length; p++) {
    const y = s[p], M = s[(p + 1) % s.length];
    g += y[0] * M[1] - M[0] * y[1];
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
const rn = (e) => `'${e.replace(/[^\x20-\x7e]/g, "_").replace(/\\/g, "\\\\").replace(/'/g, "''")}'`, on = (e) => e ? ".T." : ".F.";
function sn(e) {
  const t = [], n = [];
  for (const o of e)
    t.length && o === t[t.length - 1] ? n[n.length - 1]++ : (t.push(o), n.push(1));
  return { values: t, mults: n };
}
function Ka(e, t) {
  const n = [];
  let o = 1;
  const r = (A) => {
    const O = o++;
    return n.push(`#${O}=${A};`), O;
  }, s = (A) => `#${A}`, i = (A) => r(`CARTESIAN_POINT('',(${A.map(se).join(",")}))`), a = (A) => {
    const O = Z(A);
    return r(`DIRECTION('',(${O.map(se).join(",")}))`);
  }, l = (A, O, R) => r(`AXIS2_PLACEMENT_3D('',${s(i(A))},${s(a(O))},${s(a(R))})`), u = r("APPLICATION_CONTEXT('core data for automotive mechanical design processes')");
  r(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${s(u)})`);
  const f = r(`PRODUCT_CONTEXT('',${s(u)},'mechanical')`), c = r(`PRODUCT('iges','iges','',(${s(f)}))`);
  r(`PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(${s(c)}))`);
  const h = r(`PRODUCT_DEFINITION_FORMATION('','',${s(c)})`), d = r(`PRODUCT_DEFINITION_CONTEXT('part definition',${s(u)},'design')`), m = r(`PRODUCT_DEFINITION('design','',${s(h)},${s(d)})`), w = r(`PRODUCT_DEFINITION_SHAPE('','',${s(m)})`), g = r("(LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.))"), p = r("(NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.))"), y = r("(NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT())"), M = r(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-7),${s(g)},'distance_accuracy_value','confusion accuracy')`), T = r(`(GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${s(M)})) GLOBAL_UNIT_ASSIGNED_CONTEXT((${s(g)},${s(p)},${s(y)})) REPRESENTATION_CONTEXT('Context #1','3D Context with UNIT and UNCERTAINTY'))`), v = l([0, 0, 0], [0, 0, 1], [1, 0, 0]), $ = (A) => {
    if (A.kind === "line") {
      const U = [A.q[0] - A.p[0], A.q[1] - A.p[1], A.q[2] - A.p[2]], Y = j(U);
      return r(`LINE('',${s(i(A.p))},${s(r(`VECTOR('',${s(a(U))},${se(Y)})`))})`);
    }
    if (A.kind === "circle")
      return r(`CIRCLE('',${s(l(A.c, A.n, A.x))},${se(A.r)})`);
    const O = A.poles.map((U) => s(i(U))).join(","), { values: R, mults: B } = sn(A.knots);
    return A.weights ? r(`(BOUNDED_CURVE() B_SPLINE_CURVE(${A.degree},(${O}),.UNSPECIFIED.,.F.,.F.) B_SPLINE_CURVE_WITH_KNOTS((${B.join(",")}),(${R.map(se).join(",")}),.UNSPECIFIED.) CURVE() GEOMETRIC_REPRESENTATION_ITEM() RATIONAL_B_SPLINE_CURVE((${A.weights.map(se).join(",")})) REPRESENTATION_ITEM(''))`) : r(`B_SPLINE_CURVE_WITH_KNOTS('',${A.degree},(${O}),.UNSPECIFIED.,.F.,.F.,(${B.join(",")}),(${R.map(se).join(",")}),.UNSPECIFIED.)`);
  }, E = (A) => {
    switch (A.kind) {
      case "plane":
        return r(`PLANE('',${s(l(A.o, A.n, A.x))})`);
      case "cylinder":
        return r(`CYLINDRICAL_SURFACE('',${s(l(A.o, A.z, A.x))},${se(A.r)})`);
      case "cone":
        return r(`CONICAL_SURFACE('',${s(l(A.o, A.z, A.x))},${se(A.r)},${se(A.semiAngle)})`);
      case "sphere":
        return r(`SPHERICAL_SURFACE('',${s(l(A.o, A.z, A.x))},${se(A.r)})`);
      case "torus":
        return r(`TOROIDAL_SURFACE('',${s(l(A.o, A.z, A.x))},${se(A.major)},${se(A.minor)})`);
      case "revolution":
        return r(`SURFACE_OF_REVOLUTION('',${s($(A.curve))},${s(r(`AXIS1_PLACEMENT('',${s(i(A.p))},${s(a(A.d))})`))})`);
      case "extrusion":
        return r(`SURFACE_OF_LINEAR_EXTRUSION('',${s($(A.curve))},${s(r(`VECTOR('',${s(a(A.d))},${se(j(A.d))})`))})`);
      case "nurbs": {
        const O = `(${A.poles.map((Y) => `(${Y.map((ze) => s(i(ze))).join(",")})`).join(",")})`, R = sn(A.knotsU), B = sn(A.knotsV), U = `(${R.mults.join(",")}),(${B.mults.join(",")}),(${R.values.map(se).join(",")}),(${B.values.map(se).join(",")})`;
        return A.weights ? r(`(BOUNDED_SURFACE() B_SPLINE_SURFACE(${A.degreeU},${A.degreeV},${O},.UNSPECIFIED.,.F.,.F.,.F.) B_SPLINE_SURFACE_WITH_KNOTS(${U},.UNSPECIFIED.) GEOMETRIC_REPRESENTATION_ITEM() RATIONAL_B_SPLINE_SURFACE((${A.weights.map((Y) => `(${Y.map(se).join(",")})`).join(",")})) REPRESENTATION_ITEM('') SURFACE())`) : r(`B_SPLINE_SURFACE_WITH_KNOTS('',${A.degreeU},${A.degreeV},${O},.UNSPECIFIED.,.F.,.F.,.F.,${U},.UNSPECIFIED.)`);
      }
    }
  }, x = /* @__PURE__ */ new Map(), b = /* @__PURE__ */ new Map(), I = (A) => {
    let O = x.get(A);
    return O === void 0 && (O = r(`VERTEX_POINT('',${s(i(e.vertices[A].point))})`), x.set(A, O)), O;
  }, N = (A) => {
    let O = b.get(A);
    if (O === void 0) {
      const R = e.edges[A];
      O = r(`EDGE_CURVE('',${s(I(R.start))},${s(I(R.end))},${s($(R.curve))},.T.)`), b.set(A, O);
    }
    return O;
  }, C = (A) => {
    const O = A.faces.map((R) => {
      const B = E(R.surface), U = R.bounds.map((Y) => {
        const ze = Y.edges.map(($e) => r(`ORIENTED_EDGE('',*,*,${s(N($e.edge))},${on($e.sense)})`)), at = r(`EDGE_LOOP('',(${ze.map(s).join(",")}))`);
        return r(`${Y.outer ? "FACE_OUTER_BOUND" : "FACE_BOUND"}('',${s(at)},${on(Y.orientation)})`);
      });
      return r(`ADVANCED_FACE('',(${U.map(s).join(",")}),${s(B)},${on(R.sameSense)})`);
    });
    return r(`CLOSED_SHELL('',(${O.map(s).join(",")}))`);
  }, D = e.bodies.map((A) => {
    const O = C(A.shell);
    if (!A.voids.length)
      return r(`MANIFOLD_SOLID_BREP(${rn(A.name)},${s(O)})`);
    const R = A.voids.map((B) => r(`ORIENTED_CLOSED_SHELL('',*,${s(C(B))},.F.)`));
    return r(`BREP_WITH_VOIDS(${rn(A.name)},${s(O)},(${R.map(s).join(",")}))`);
  }), F = r(`ADVANCED_BREP_SHAPE_REPRESENTATION('iges',(${[v, ...D].map(s).join(",")}),${s(T)})`);
  return r(`SHAPE_DEFINITION_REPRESENTATION(${s(w)},${s(F)})`), [
    "ISO-10303-21;",
    "HEADER;",
    "FILE_DESCRIPTION(('CrispCAD IGES import'),'2;1');",
    `FILE_NAME(${rn(t)},'',(''),(''),'CrispCAD IGES reader','','');`,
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
const an = 64, cn = 2e4, Ar = 1e3, et = 25e4, ln = 16, Nr = 64 * 1024 * 1024, Wa = {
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
}, Ya = {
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
}, So = (e) => (Qo() === "de" ? Ya[e] : Wa[e]) ?? S("unknown entity"), z = (e) => S`entity ${e.type} (${So(e.type)}) at directory entry ${e.de}`, qa = /* @__PURE__ */ new Set([100, 102, 104, 106, 110, 112, 116, 123, 126, 130, 142]), Za = /* @__PURE__ */ new Set([108, 118, 120, 122, 128, 143, 144, 190, 192, 194, 196, 198]), Ja = { 1: "#000000", 2: "#ff0000", 3: "#00ff00", 4: "#0000ff", 5: "#ffff00", 6: "#ff00ff", 7: "#00ffff", 8: "#ffffff" }, le = (e, t) => {
  const [n, o] = ue(e.curve);
  return q(e.curve, e.reversed ? o + (n - o) * t : n + (o - n) * t);
}, Sn = (e) => ({ curve: e.curve, reversed: !e.reversed });
function Qa(e, t) {
  const n = Fa(e);
  return new ec(n, t).run();
}
class ec {
  constructor(t, n) {
    ne(this, "file");
    ne(this, "fileName");
    ne(this, "unit");
    ne(this, "used", /* @__PURE__ */ new Set());
    ne(this, "matrices", /* @__PURE__ */ new Map());
    ne(this, "instances", 0);
    ne(this, "notes", []);
    this.file = t, this.fileName = n, this.unit = za(t.global.unitMm / t.global.modelScale);
  }
  // ------------------------------------------------------------ parameters
  params(t) {
    return this.file.parameters(t);
  }
  num(t, n, o, r) {
    const s = n[o];
    if (!s || s.text === "") {
      if (r !== void 0)
        return r;
      throw new P(S`The IGES file is malformed: ${z(t)} is missing parameter ${o + 1}.`);
    }
    const i = wt(s.text);
    if (!Number.isFinite(i) || s.string)
      throw new P(S`The IGES file is malformed: parameter ${o + 1} of ${z(t)} is not a number.`);
    return i;
  }
  int(t, n, o, r) {
    const s = this.num(t, n, o, r);
    if (!Number.isInteger(s))
      throw new P(S`The IGES file is malformed: parameter ${o + 1} of ${z(t)} is not an integer.`);
    return s;
  }
  count(t, n, o, r) {
    const s = this.int(t, n, o);
    if (s < 0 || s > r)
      throw new P(S`The IGES file is malformed: parameter ${o + 1} of ${z(t)} is out of range.`);
    return s;
  }
  ref(t, n, o) {
    const r = Math.abs(this.int(t, n, o)), s = this.file.entity(r);
    if (!s)
      throw new P(S`The IGES file is malformed: ${z(t)} points to directory entry ${r}, which does not exist.`);
    return s;
  }
  point(t, n, o) {
    return [this.num(t, n, o), this.num(t, n, o + 1), this.num(t, n, o + 2)];
  }
  unsupported(t, n) {
    throw new P(S`${z(t)}: ${n}`, "unsupported");
  }
  // ------------------------------------------------------------ placement
  /** The entity's own transformation (its 124 chain), definition space → parent space. */
  matrix(t, n = 0) {
    if (!t.transform)
      return en;
    const o = this.matrices.get(t.de);
    if (o)
      return o;
    if (n > ln)
      throw new P(S`The IGES file is malformed: the transformation matrices of ${z(t)} are nested too deep or form a cycle.`);
    const r = this.file.entity(t.transform);
    if (!r || r.type !== 124)
      throw new P(S`The IGES file is malformed: ${z(t)} names directory entry ${t.transform} as its transformation, which is not a transformation matrix (124).`);
    this.used.add(r.de);
    const s = this.params(r), i = Array.from({ length: 12 }, (u, f) => this.num(r, s, f)), a = { m: [i[0], i[1], i[2], i[4], i[5], i[6], i[8], i[9], i[10]], t: [i[3], i[7], i[11]] };
    if (!a.m.every(Number.isFinite) || Math.abs(a.m[0] * (a.m[4] * a.m[8] - a.m[5] * a.m[7]) - a.m[1] * (a.m[3] * a.m[8] - a.m[5] * a.m[6]) + a.m[2] * (a.m[3] * a.m[7] - a.m[4] * a.m[6])) < 1e-12)
      throw new P(S`${z(r)} is singular, so the geometry it places cannot be read.`, "unsupported");
    const l = tn(this.matrix(r, n + 1), a);
    return this.matrices.set(t.de, l), l;
  }
  place(t, n) {
    return this.used.add(n.de), tn(t, this.matrix(n));
  }
  // ------------------------------------------------------------ curves
  /** The curve entity as segments in parent space, in the order and direction it runs. */
  curve(t, n, o = 0) {
    if (o > ln)
      throw new P(S`The IGES file is malformed: composite curves are nested too deep or form a cycle at ${z(t)}.`);
    const r = this.place(n, t), s = this.params(t);
    switch (t.type) {
      case 110:
        return t.form !== 0 && this.unsupported(t, S("an unbounded line cannot bound a face.")), [{ curve: { kind: "line", p: ge(r, this.point(t, s, 0)), q: ge(r, this.point(t, s, 3)) }, reversed: !1 }];
      case 100: {
        const i = this.num(t, s, 0), a = [this.num(t, s, 1), this.num(t, s, 2), i], l = [this.num(t, s, 3), this.num(t, s, 4), i], u = [this.num(t, s, 5), this.num(t, s, 6), i], f = W(a, l);
        if (!(f > 0))
          throw new P(S`The IGES file is malformed: ${z(t)} has zero radius.`);
        const c = Z(H(l, a)), h = J([0, 0, 1], c), d = H(u, a);
        let m = Math.atan2(X(d, h), X(d, c));
        return m <= 1e-12 && (m += 2 * Math.PI), [{ curve: dt({ kind: "circle", c: a, n: [0, 0, 1], x: c, r: f, a0: 0, a1: m }, r), reversed: !1 }];
      }
      case 126:
        return [{ curve: dt(this.bsplineCurve(t, s), r), reversed: !1 }];
      case 102: {
        const i = this.count(t, s, 0, 1e5), a = [];
        for (let l = 0; l < i; l++)
          a.push(...this.curve(this.ref(t, s, 1 + l), r, o + 1));
        return a;
      }
      case 106: {
        const i = this.int(t, s, 0), a = this.count(t, s, 1, 1e6);
        [11, 12, 13, 63].includes(t.form) || this.unsupported(t, S("copious data that is a set of points, not a polyline, cannot bound a face."));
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
          throw new P(S`The IGES file is malformed: ${z(t)} has an unknown interpretation flag.`);
        t.form === 63 && l.length > 1 && W(l[0], l[l.length - 1]) > 0 && l.push(l[0]);
        const u = [];
        for (let f = 0; f + 1 < l.length; f++)
          W(l[f], l[f + 1]) > 0 && u.push({ curve: { kind: "line", p: ge(r, l[f]), q: ge(r, l[f + 1]) }, reversed: !1 });
        return u;
      }
      case 142:
        return this.int(t, s, 3, 0) || this.unsupported(t, S("the curve on a surface has no model-space curve.")), this.curve(this.ref(t, s, 3), r, o + 1);
      default:
        return this.unsupported(t, S("this curve type is not supported."));
    }
  }
  bsplineCurve(t, n) {
    const o = this.int(t, n, 0), r = this.int(t, n, 1);
    if (o < 1 || r < 1 || r > 25 || o + 1 > et || r > o)
      throw new P(o + 1 > et ? S`${z(t)} has more than ${et} control points.` : S`The IGES file is malformed: ${z(t)} has an invalid degree or control point count.`, o + 1 > et ? "unsupported" : "invalid-input");
    const s = this.int(t, n, 4, 0) === 1;
    let i = 6;
    const a = [];
    for (let d = 0; d < o + r + 2; d++)
      a.push(this.num(t, n, i++));
    const l = [];
    for (let d = 0; d <= o; d++)
      l.push(this.num(t, n, i++));
    const u = [];
    for (let d = 0; d <= o; d++)
      u.push(this.point(t, n, i)), i += 3;
    const f = this.num(t, n, i), c = this.num(t, n, i + 1);
    if (this.checkKnots(t, a), l.some((d) => !(d > 0)))
      throw new P(S`The IGES file is malformed: ${z(t)} has a weight that is not positive.`);
    if (!(c > f) || f < a[r] - 1e-9 * Math.abs(a[r] || 1) || c > a[o + 1] + 1e-9 * Math.abs(a[o + 1] || 1))
      throw new P(S`The IGES file is malformed: ${z(t)} has a parameter range outside its knots.`);
    const h = !s && l.some((d) => Math.abs(d - l[0]) > 1e-12 * l[0]);
    return { kind: "nurbs", degree: r, knots: a, poles: u, weights: h ? l : null, t0: Math.max(f, a[r]), t1: Math.min(c, a[o + 1]) };
  }
  checkKnots(t, n) {
    for (let o = 1; o < n.length; o++)
      if (!(n[o] >= n[o - 1]))
        throw new P(S`The IGES file is malformed: the knots of ${z(t)} decrease.`);
  }
  /** The one curve a surface is built from; `refusal` says which one is composite. */
  single(t, n, o) {
    n.length !== 1 && this.unsupported(t, o);
    const r = n[0];
    return r.reversed ? Tn(r.curve) : r.curve;
  }
  // ------------------------------------------------------------ surfaces
  /** The surface entity in parent space, and its natural boundary (when it has one). */
  surface(t, n) {
    const o = this.place(n, t), r = this.params(t);
    switch (t.type) {
      case 128: {
        const s = this.int(t, r, 0), i = this.int(t, r, 1), a = this.int(t, r, 2), l = this.int(t, r, 3);
        if (s < 1 || i < 1 || a < 1 || l < 1 || a > 25 || l > 25 || a > s || l > i)
          throw new P(S`The IGES file is malformed: ${z(t)} has an invalid degree or control point count.`);
        if ((s + 1) * (i + 1) > et)
          throw new P(S`${z(t)} has more than ${et} control points.`, "unsupported");
        const u = this.int(t, r, 6, 0) === 1;
        let f = 9;
        const c = [], h = [];
        for (let b = 0; b < s + a + 2; b++)
          c.push(this.num(t, r, f++));
        for (let b = 0; b < i + l + 2; b++)
          h.push(this.num(t, r, f++));
        this.checkKnots(t, c), this.checkKnots(t, h);
        const d = Array.from({ length: s + 1 }, () => []), m = Array.from({ length: s + 1 }, () => []);
        for (let b = 0; b <= i; b++)
          for (let I = 0; I <= s; I++)
            d[I][b] = this.num(t, r, f++);
        for (let b = 0; b <= i; b++)
          for (let I = 0; I <= s; I++)
            m[I][b] = ge(o, this.point(t, r, f)), f += 3;
        if (d.flat().some((b) => !(b > 0)))
          throw new P(S`The IGES file is malformed: ${z(t)} has a weight that is not positive.`);
        const w = this.num(t, r, f, c[a]), g = this.num(t, r, f + 1, c[s + 1]), p = this.num(t, r, f + 2, h[l]), y = this.num(t, r, f + 3, h[i + 1]), M = !u && d.flat().some((b) => Math.abs(b - d[0][0]) > 1e-12 * d[0][0]), T = { kind: "nurbs", degreeU: a, degreeV: l, knotsU: c, knotsV: h, poles: m, weights: M ? d : null }, v = Math.max(w, c[a]), $ = Math.min(g, c[s + 1]), E = Math.max(p, h[l]), x = Math.min(y, h[i + 1]);
        if (!($ > v && x > E))
          throw new P(S`The IGES file is malformed: ${z(t)} has an empty parameter range.`);
        return { surface: T, boundary: () => {
          const b = (I, N, C, D) => ({ curve: { kind: "nurbs", ...nn(T, I, N), t0: Math.min(C, D), t1: Math.max(C, D) }, reversed: C > D });
          return [b("v", E, v, $), b("u", $, E, x), b("v", x, $, v), b("u", v, x, E)];
        } };
      }
      case 108: {
        const s = [this.num(t, r, 0), this.num(t, r, 1), this.num(t, r, 2)], i = this.num(t, r, 3), a = j(s);
        if (!(a > 0))
          throw new P(S`The IGES file is malformed: ${z(t)} has no normal.`);
        const l = Z(s), u = G(l, i / a), f = Mt(l), c = J(l, f), h = To(ge(o, u), Ue(o, f), Ue(o, c)), d = t.form === 1 ? () => (this.int(t, r, 4, 0) || this.unsupported(t, S("the bounded plane has no boundary curve.")), this.curve(this.ref(t, r, 4), o)) : null;
        return { surface: h, boundary: d };
      }
      case 190:
      case 192:
      case 194:
      case 196:
      case 198:
        return { surface: this.analytic(t, r, o), boundary: null };
      case 118:
        return this.ruled(t, r, o);
      case 120:
        return this.revolution(t, r, o);
      case 122: {
        const s = this.single(t, this.curve(this.ref(t, r, 0), o), S("its directrix is a composite curve; only a single line, arc or B-spline curve is supported there.")), [i] = ue(s), a = q(s, i), l = ge(o, this.point(t, r, 1)), u = H(l, a);
        if (!(j(u) > 0))
          throw new P(S`The IGES file is malformed: ${z(t)} has a zero-length generatrix.`);
        return { surface: ac(s, u), boundary: () => {
          const f = dt(s, { m: en.m, t: u }), [c, h] = ue(s), d = q(s, c), m = q(s, h);
          return [{ curve: s, reversed: !1 }, { curve: { kind: "line", p: m, q: K(m, u) }, reversed: !1 }, { curve: f, reversed: !0 }, { curve: { kind: "line", p: d, q: K(d, u) }, reversed: !0 }];
        } };
      }
      default:
        return this.unsupported(t, S("this surface type is not supported."));
    }
  }
  /** 190–198: the analytic surfaces a B-rep face may lie on (unbounded). */
  analytic(t, n, o) {
    const r = (l) => {
      const u = this.ref(t, n, l);
      if (u.type !== 116)
        throw new P(S`The IGES file is malformed: ${z(t)} needs a point (116) as parameter ${l + 1}.`);
      return ge(this.place(o, u), this.point(u, this.params(u), 0));
    }, s = (l) => {
      const u = this.ref(t, n, l);
      if (u.type !== 123)
        throw new P(S`The IGES file is malformed: ${z(t)} needs a direction (123) as parameter ${l + 1}.`);
      const f = Z(Ue(this.place(o, u), this.point(u, this.params(u), 0)));
      if (!(j(f) > 0))
        throw new P(S`The IGES file is malformed: ${z(t)} has a zero direction.`);
      return f;
    }, i = (l, u) => {
      if (!(t.form === 1 && this.int(t, n, u, 0) !== 0))
        return Mt(l);
      const c = s(u);
      return Z(H(c, G(l, X(c, l))));
    }, a = sc(o);
    switch (t.type) {
      case 190: {
        const l = r(0), u = s(1), f = i(u, 2);
        return { kind: "plane", o: l, n: u, x: f };
      }
      case 192: {
        const l = r(0), u = s(1), f = this.num(t, n, 2) * a;
        return { kind: "cylinder", o: l, z: u, x: i(u, 3), r: f };
      }
      case 194: {
        const l = r(0), u = s(1), f = this.num(t, n, 2) * a, c = this.num(t, n, 3) * Math.PI / 180;
        if (!(c > 0 && c < Math.PI / 2))
          throw new P(S`The IGES file is malformed: ${z(t)} has a semi-angle outside 0°–90°.`);
        return { kind: "cone", o: l, z: u, x: i(u, 4), r: f, semiAngle: c };
      }
      case 196: {
        const l = r(0), u = this.num(t, n, 1) * a, f = t.form === 1 ? s(2) : Z(Ue(o, [0, 0, 1]));
        return { kind: "sphere", o: l, z: f, x: t.form === 1 ? i(f, 3) : Mt(f), r: u };
      }
      default: {
        const l = r(0), u = s(1), f = this.num(t, n, 2) * a, c = this.num(t, n, 3) * a;
        return { kind: "torus", o: l, z: u, x: i(u, 4), major: f, minor: c };
      }
    }
  }
  ruled(t, n, o) {
    let r = this.single(t, this.curve(this.ref(t, n, 0), o), S("its first curve is a composite curve; only a single line, arc or B-spline curve is supported there.")), s = this.single(t, this.curve(this.ref(t, n, 1), o), S("its second curve is a composite curve; only a single line, arc or B-spline curve is supported there."));
    this.int(t, n, 2, 0) === 1 && (s = Tn(s));
    const i = this.int(t, n, 3, 0);
    let a, l;
    if (r.kind === "line" && s.kind === "line")
      a = $r(r), l = $r(s);
    else if (r.kind === "circle" && s.kind === "circle" && Math.abs(r.a1 - r.a0 - (s.a1 - s.a0)) < 1e-9)
      a = Vt(r), l = Vt(s);
    else if (r.kind === "nurbs" && s.kind === "nurbs")
      a = Or(r), l = Or(s), (a.degree !== l.degree || a.knots.length !== l.knots.length || a.knots.some((c, h) => Math.abs(c - l.knots[h]) > 1e-9)) && this.unsupported(t, S("its two B-spline curves have different degrees or knots; only compatible curves can be ruled exactly.")), i !== 1 && this.notes.push(S`${z(t)}: ruled by equal parameter (the file asks for equal arc length).`);
    else
      return this.unsupported(t, S("it rules curves of different kinds (or arcs of different sweep); only two lines, two arcs of equal sweep or two compatible B-spline curves can be ruled exactly."));
    const u = a.weights || l.weights ? a.poles.map((c, h) => [a.weights?.[h] ?? 1, l.weights?.[h] ?? 1]) : null;
    return { surface: { kind: "nurbs", degreeU: a.degree, degreeV: 1, knotsU: [...a.knots], knotsV: [0, 0, 1, 1], poles: a.poles.map((c, h) => [c, l.poles[h]]), weights: u }, boundary: () => {
      const [, c] = ue(r), [h] = ue(r), [d, m] = ue(s), w = [{ curve: r, reversed: !1 }], g = { curve: { kind: "line", p: q(r, c), q: q(s, m) }, reversed: !1 }, p = { curve: { kind: "line", p: q(r, h), q: q(s, d) }, reversed: !0 };
      return w.push(g, { curve: s, reversed: !0 }, p), w;
    } };
  }
  revolution(t, n, o) {
    const r = this.ref(t, n, 0);
    if (r.type !== 110)
      throw new P(S`The IGES file is malformed: the axis of ${z(t)} is not a line (110).`);
    const s = this.single(t, this.curve(r, o), S("its axis is a composite curve; only a single line is supported there."));
    if (s.kind !== "line")
      throw new P(S`The IGES file is malformed: the axis of ${z(t)} is not a line (110).`);
    const i = this.single(t, this.curve(this.ref(t, n, 1), o), S("its generatrix is a composite curve; only a single line, arc or B-spline curve is supported there.")), a = this.num(t, n, 2, 0), l = this.num(t, n, 3, 2 * Math.PI);
    if (!(l > a) || l - a > 2 * Math.PI + 1e-9)
      throw new P(S`The IGES file is malformed: ${z(t)} has invalid start and end angles.`);
    const u = s.p, f = Z(H(s.q, s.p));
    if (!(j(H(s.q, s.p)) > 0))
      throw new P(S`The IGES file is malformed: the axis of ${z(t)} has zero length.`);
    return { surface: ic(u, f, i), boundary: () => {
      const [h, d] = ue(i), m = q(i, h), w = q(i, d), g = (v) => dt(i, oc(u, f, v)), p = (v) => {
        const $ = K(u, G(f, X(H(v, u), f))), E = W(v, $);
        if (E <= 1e-9 * Math.max(1, j(v)))
          return null;
        const x = Z(H(v, $));
        return { kind: "circle", c: $, n: f, x, r: E, a0: a, a1: l };
      }, y = [], M = p(m), T = p(w);
      return M && y.push({ curve: M, reversed: !1 }), y.push({ curve: g(l), reversed: !1 }), T && y.push({ curve: T, reversed: !0 }), y.push({ curve: g(a), reversed: !0 }), y;
    } };
  }
  // ------------------------------------------------------------ faces
  /** A trimmed (144), bounded (143) or untrimmed surface as one face. */
  face(t, n) {
    const o = this.place(n, t), r = this.params(t);
    if (t.type === 144) {
      const a = this.ref(t, r, 0), { surface: l, boundary: u } = this.surface(a, o), f = this.int(t, r, 1, 0), c = this.count(t, r, 2, 1e5), h = [];
      f === 0 ? (u || this.unsupported(t, S("its surface is unbounded and the trimmed surface gives no outer boundary.")), h.push({ segs: u(), outer: !0 })) : h.push({ segs: this.boundaryCurve(this.ref(t, r, 3), o, l), outer: !0 });
      for (let d = 0; d < c; d++)
        h.push({ segs: this.boundaryCurve(this.ref(t, r, 4 + d), o, l), outer: !1 });
      return { surface: l, loops: h, source: t, color: t.color };
    }
    if (t.type === 143) {
      const a = this.ref(t, r, 1), { surface: l } = this.surface(a, o), u = this.count(t, r, 2, 1e5), f = [];
      for (let c = 0; c < u; c++) {
        const h = this.ref(t, r, 3 + c);
        if (h.type !== 141)
          throw new P(S`The IGES file is malformed: ${z(t)} names a boundary that is not a boundary entity (141).`);
        const d = this.place(o, h), m = this.params(h), w = this.count(h, m, 3, 1e5), g = [];
        let p = 4;
        for (let y = 0; y < w; y++) {
          const M = this.ref(h, m, p), T = this.int(h, m, p + 1, 1), v = this.count(h, m, p + 2, 1e3), $ = this.curve(M, d);
          g.push(...T === 2 ? $.reverse().map(Sn) : $);
          for (let E = 0; E < v; E++)
            this.used.add(Math.abs(this.int(h, m, p + 3 + E)));
          p += 3 + v;
        }
        f.push({ segs: g, outer: c === 0 });
      }
      return f.length || this.unsupported(t, S("the bounded surface has no boundary.")), { surface: l, loops: f, source: t, color: t.color };
    }
    const { surface: s, boundary: i } = this.surface(t, n);
    return i || this.unsupported(t, S("an unbounded surface cannot be a face on its own.")), { surface: s, loops: [{ segs: i(), outer: !0 }], source: t, color: t.color };
  }
  /** A 142 curve on a surface (or a plain curve) bounding a trimmed surface. */
  boundaryCurve(t, n, o) {
    if (t.type !== 142)
      return this.curve(t, n);
    const r = this.place(n, t), s = this.params(t);
    return this.int(t, s, 3, 0) ? this.curve(this.ref(t, s, 3), r) : ((!this.int(t, s, 2, 0) || o.kind !== "nurbs") && this.unsupported(t, S("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only.")), this.curve(this.ref(t, s, 2), en).map((u) => {
      const [f, c] = ue(u.curve), h = le(u, 0), d = le(u, 1);
      (u.curve.kind !== "line" && !(u.curve.kind === "nurbs" && u.curve.degree === 1 && u.curve.poles.length === 2) || f === c) && this.unsupported(t, S("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only."));
      const m = 1e-9 * Math.max(1, Math.abs(h[0]) + Math.abs(h[1]));
      let w;
      return Math.abs(h[0] - d[0]) <= m ? (w = { kind: "nurbs", ...nn(o, "u", h[0]), t0: Math.min(h[1], d[1]), t1: Math.max(h[1], d[1]) }, { curve: w, reversed: h[1] > d[1] }) : Math.abs(h[1] - d[1]) <= m ? (w = { kind: "nurbs", ...nn(o, "v", h[1]), t0: Math.min(h[0], d[0]), t1: Math.max(h[0], d[0]) }, { curve: w, reversed: h[0] > d[0] }) : this.unsupported(t, S("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only."));
    }));
  }
  /** The faces of a shell (514), with the file's orientation flags. */
  shellFaces(t, n, o) {
    if (t.type !== 514)
      throw new P(S`The IGES file is malformed: ${z(t)} is not a shell (514).`);
    const r = this.place(n, t), s = this.params(t), i = this.count(t, s, 0, cn), a = [];
    for (let l = 0; l < i; l++) {
      const u = this.ref(t, s, 1 + 2 * l), f = this.int(t, s, 2 + 2 * l, 1) !== 0;
      if (u.type !== 510)
        throw new P(S`The IGES file is malformed: ${z(t)} names a face that is not a face (510).`);
      a.push(this.brepFace(u, r, f === o));
    }
    return a;
  }
  brepFace(t, n, o) {
    const r = this.place(n, t), s = this.params(t), i = this.ref(t, s, 0), { surface: a } = this.surface(i, r), l = this.count(t, s, 1, 1e5), u = this.int(t, s, 2, 1) !== 0, f = [];
    for (let c = 0; c < l; c++) {
      const h = this.ref(t, s, 3 + c);
      if (h.type !== 508)
        throw new P(S`The IGES file is malformed: ${z(t)} names a loop that is not a loop (508).`);
      f.push({ segs: this.brepLoop(h, r), outer: u && c === 0 });
    }
    return { surface: a, loops: f, source: t, color: t.color, ...[128, 108, 190].includes(i.type) ? { outward: o } : {} };
  }
  brepLoop(t, n) {
    const o = this.place(n, t), r = this.params(t), s = this.count(t, r, 0, 1e5), i = [];
    let a = 1;
    for (let l = 0; l < s; l++) {
      const u = this.int(t, r, a), f = this.ref(t, r, a + 1), c = this.int(t, r, a + 2), h = this.int(t, r, a + 3, 1) !== 0, d = this.count(t, r, a + 4, 1e3);
      for (let M = 0; M < d; M++)
        this.used.add(Math.abs(this.int(t, r, a + 6 + 2 * M, 0)));
      if (a += 5 + 2 * d, u === 1) {
        this.used.add(f.de);
        continue;
      }
      if (f.type !== 504)
        throw new P(S`The IGES file is malformed: ${z(t)} names an edge list that is not an edge list (504).`);
      const m = this.place(o, f), w = this.params(f), g = this.count(f, w, 0, 1e6);
      if (c < 1 || c > g)
        throw new P(S`The IGES file is malformed: ${z(t)} names edge ${c} of a list of ${g}.`);
      const p = 1 + 5 * (c - 1), y = this.curve(this.ref(f, w, p), m);
      for (const M of [p + 1, p + 3])
        this.used.add(Math.abs(this.int(f, w, M, 0)));
      i.push(...h ? y : y.reverse().map(Sn));
    }
    return i;
  }
  // ------------------------------------------------------------ the file
  run() {
    const t = this.file, n = t.global, o = this.roots(), r = [], s = [], i = /* @__PURE__ */ new Map(), a = (v, $) => {
      const E = `${v.type}|${$}`, x = i.get(E) ?? { type: v.type, reason: $, des: [] };
      x.des.push(v.de), i.set(E, x);
    }, l = (v, $, E) => {
      if (v.type === 186) {
        const x = this.place($, v), b = this.params(v), I = this.int(v, b, 1, 1) !== 0, N = this.count(v, b, 2, 1e3), C = this.shellFaces(this.ref(v, b, 0), x, I), D = [];
        for (let F = 0; F < N; F++)
          D.push(this.shellFaces(this.ref(v, b, 3 + 2 * F), x, this.int(v, b, 4 + 2 * F, 1) !== 0 === I));
        r.push({ faces: C, voids: D, source: v, name: Cr(v), color: v.color });
      } else if (v.type === 514) {
        if (v.form !== 1) {
          a(v, S("an open shell, not a solid"));
          return;
        }
        r.push({ faces: this.shellFaces(v, $, !0), voids: [], source: v, name: Cr(v), color: v.color });
      } else if (v.type === 408) {
        if (++this.instances > Ar)
          throw new P(S`The IGES file places more than ${Ar} subfigure instances.`, "unsupported");
        if (E > ln)
          throw new P(S`The IGES file is malformed: subfigures are nested too deep or form a cycle at ${z(v)}.`);
        const x = this.params(v), b = this.ref(v, x, 0);
        if (b.type !== 308)
          throw new P(S`The IGES file is malformed: ${z(v)} does not name a subfigure definition (308).`);
        const I = [this.num(v, x, 1, 0), this.num(v, x, 2, 0), this.num(v, x, 3, 0)], N = this.num(v, x, 4, 1);
        if (!(N > 0))
          throw new P(S`The IGES file is malformed: ${z(v)} has a scale that is not positive.`);
        const C = tn(this.place($, v), { m: [N, 0, 0, 0, N, 0, 0, 0, N], t: I }), D = this.place(C, b), F = this.params(b), A = this.count(b, F, 2, 1e6);
        for (let O = 0; O < A; O++)
          l(this.ref(b, F, 3 + O), D, E + 1);
      } else if (v.type === 308)
        a(v, S("a subfigure definition without an instance"));
      else if (Za.has(v.type)) {
        if (v.type === 108 && v.form !== 1 || v.type >= 190) {
          a(v, S("an unbounded surface"));
          return;
        }
        s.push(this.face(v, $));
      } else qa.has(v.type) ? a(v, S("wireframe geometry (curves and points are not imported)")) : v.type === 124 || v.type === 314 || v.type === 406 || v.type === 402 || v.type === 0 ? a(v, S("not geometry")) : v.type >= 200 ? a(v, S("annotation or structure, not geometry")) : a(v, S("not supported by this reader"));
    };
    for (const v of o) {
      if (v.blank === 1 && v.type !== 408) {
        a(v, S("hidden (blanked)"));
        continue;
      }
      if (v.use === 6 || v.use === 5) {
        a(v, S("construction or parameter-space geometry"));
        continue;
      }
      l(v, this.unit, 0);
    }
    const u = [], f = n.unitsFlag === 3 ? n.unitsName : { 1: "inch", 2: "mm", 4: "foot", 5: "mile", 6: "metre", 7: "km", 8: "mil", 9: "micron", 10: "cm", 11: "microinch" }[n.unitsFlag], c = n.unitMm / n.modelScale;
    u.push(S`IGES file from ${(n.system || n.preprocessor || "an unnamed system").trim()}: ${t.entities.length} entities, units ${f}${c !== 1 ? S` (× ${vt(c)} to millimetres${n.modelScale !== 1 ? S`, model scale ${vt(n.modelScale)}` : ""})` : ""}.`);
    const h = this.tolerance([...r.flatMap((v) => [...v.faces, ...v.voids.flat()]), ...s]), d = { vertices: [], edges: [], bodies: [] }, m = [], w = this.fileName.replace(/\.(igs|iges)$/i, "") || "IGES body";
    let g = 0;
    const p = (v, $, E, x) => {
      if (g += $.faces.length + E.reduce((b, I) => b + I.faces.length, 0), g > cn)
        throw new P(S`The IGES file's solids have more than ${cn} faces.`, "unsupported");
      if (d.bodies.length >= an)
        throw new P(S`The IGES file holds more than ${an} solids; at most ${an} can be imported at once.`, "unsupported");
      d.bodies.push({ name: v, shell: $, voids: E }), m.push({ name: v, color: x, faces: $.faces.length });
    }, y = [];
    for (const v of r) {
      const $ = new _r(h, d), E = $.shell(v.faces, "solid", z(v.source)), x = v.voids.map((b) => $.shell(b, "solid", z(v.source)));
      p(v.name, E, x, this.color(v.color)), y.push(S`${v.faces.length} faces from ${z(v.source)}`);
    }
    if (s.length) {
      const v = new _r(h, d), $ = v.groups(s), E = $.filter((x) => !x.closed);
      if (E.length) {
        const x = E.flatMap((I) => I.faces), b = x.slice(0, 6).map((I) => z(I.source)).join("; ");
        throw new P(S`${x.length} of the file's ${s.length} surfaces do not close into a solid (${E.reduce((I, N) => I + N.openEdges, 0)} open edges; ${b}${x.length > 6 ? " …" : ""}). The exact kernel imports closed solids only, so nothing was imported.`, "unsupported");
      }
      for (const x of $) {
        const b = v.shell(x.faces, "pool", z(x.faces[0].source)), I = new Set(x.faces.map((N) => N.color));
        p("", b, [], I.size === 1 ? this.color(x.faces[0].color) : null), y.push(S`${x.faces.length} surfaces stitched into a closed shell (${[...new Set(x.faces.map((N) => N.source.type))].sort().map((N) => `${N}`).join(", ")})`);
      }
    }
    if (!d.bodies.length) {
      const v = [...i.values()].map(($) => `${$.des.length} × ${$.type}`).join(", ");
      throw new P(S`The IGES file holds no solid and no surfaces that close into one${v ? S` (it holds ${v})` : ""}, so nothing was imported.`, "unsupported");
    }
    const M = m.map((v, $) => v.name || (m.length > 1 ? `${w} ${$ + 1}` : w));
    m.forEach((v, $) => {
      v.name = M[$];
    }), d.bodies = d.bodies.map((v, $) => ({ ...v, name: M[$] })), u.push(S`Closed solids: ${d.bodies.length} (${y.join("; ")}).`);
    for (const v of i.values()) {
      const $ = v.des.slice(0, 8).join(", ") + (v.des.length > 8 ? " …" : "");
      u.push(S`Not imported: ${v.des.length} × entity ${v.type} (${So(v.type)}), ${v.reason}: directory entries ${$}.`);
    }
    u.push(...this.notes);
    const T = Ka(d, this.fileName);
    if (T.length > Nr)
      throw new P(S`The IGES file's solids are larger than ${Nr / 1048576} MiB as STEP.`, "unsupported");
    return { step: T, bodies: m, report: u };
  }
  /** Independent entities not referenced by another entity's structure. */
  roots() {
    const t = /* @__PURE__ */ new Set(), n = (r, s) => {
      const i = this.params(r);
      for (const a of s) {
        const l = wt(i[a]?.text ?? "");
        Number.isInteger(l) && l && t.add(Math.abs(l));
      }
    }, o = (r, s, i = 1) => Array.from({ length: Math.max(0, s) }, (a, l) => r + l * i);
    for (const r of this.file.entities) {
      const s = (i) => {
        const a = wt(this.params(r)[i]?.text ?? "");
        return Number.isInteger(a) ? a : 0;
      };
      try {
        switch (r.type) {
          case 102:
            n(r, o(1, s(0)));
            break;
          case 108:
            r.form === 1 && n(r, [4]);
            break;
          case 118:
            n(r, [0, 1]);
            break;
          case 120:
            n(r, [0, 1]);
            break;
          case 122:
            n(r, [0]);
            break;
          case 142:
            n(r, [1, 2, 3]);
            break;
          case 143:
            n(r, [1, ...o(3, s(2))]);
            break;
          case 144:
            n(r, [0, 3, ...o(4, s(2))]);
            break;
          case 141:
            n(r, [2]);
            break;
          case 186:
            n(r, [0, ...o(3, s(2), 2)]);
            break;
          case 514:
            n(r, o(1, s(0), 2));
            break;
          case 510:
            n(r, [0, ...o(3, s(1))]);
            break;
          case 308:
            n(r, o(3, s(2)));
            break;
          case 408:
            n(r, [0]);
            break;
          case 190:
          case 192:
          case 194:
          case 196:
          case 198:
            n(r, [0, 1, 2, 3, 4].filter((i) => i < this.params(r).length));
            break;
        }
      } catch {
      }
    }
    return this.file.entities.filter((r) => r.subordinate === 0 && !t.has(r.de) && r.type !== 124 && r.type !== 314 && !this.isDependentKind(r));
  }
  isDependentKind(t) {
    return [141, 142, 502, 504, 508, 510].includes(t.type);
  }
  color(t) {
    if (t > 0)
      return Ja[t] ?? null;
    if (t < 0) {
      const n = this.file.entity(-t);
      if (!n || n.type !== 314)
        return null;
      try {
        const o = this.params(n);
        return "#" + [0, 1, 2].map((s) => Math.round(Math.min(100, Math.max(0, this.num(n, o, s))) * 2.55)).map((s) => s.toString(16).padStart(2, "0")).join("");
      } catch {
        return null;
      }
    }
    return null;
  }
  tolerance(t) {
    let n = [1 / 0, 1 / 0, 1 / 0], o = [-1 / 0, -1 / 0, -1 / 0];
    for (const i of t)
      for (const a of i.loops)
        for (const l of a.segs)
          for (const u of [le(l, 0), le(l, 0.5)])
            for (let f = 0; f < 3; f++)
              n[f] = Math.min(n[f], u[f]), o[f] = Math.max(o[f], u[f]);
    const r = Number.isFinite(n[0]) ? W(n, o) : 1, s = this.file.global.resolution * this.file.global.unitMm / this.file.global.modelScale;
    return Math.min(Math.max(s, 1e-6 * r, 1e-9), 1e-3 * r || 1e-3);
  }
}
class _r {
  constructor(t, n) {
    ne(this, "tol");
    ne(this, "model");
    ne(this, "grid", /* @__PURE__ */ new Map());
    ne(this, "edgeIndex", /* @__PURE__ */ new Map());
    this.tol = t, this.model = n;
  }
  vertex(t) {
    const n = this.tol * 4, o = (c, h, d) => `${c},${h},${d}`, r = Math.floor(t[0] / n), s = Math.floor(t[1] / n), i = Math.floor(t[2] / n);
    let a = -1, l = 1 / 0;
    for (let c = -1; c <= 1; c++)
      for (let h = -1; h <= 1; h++)
        for (let d = -1; d <= 1; d++)
          for (const m of this.grid.get(o(r + c, s + h, i + d)) ?? []) {
            const w = W(this.model.vertices[m].point, t);
            w <= this.tol && w < l && (a = m, l = w);
          }
    if (a >= 0)
      return a;
    const u = this.model.vertices.length;
    this.model.vertices.push({ point: t });
    const f = o(r, s, i);
    return (this.grid.get(f) ?? this.grid.set(f, []).get(f)).push(u), u;
  }
  /** Loops chained head to tail, without degenerate pieces; each piece with its end vertices. */
  chain(t, n) {
    return t.loops.map((o) => {
      let r = o.segs.map((i) => ({ seg: i, from: this.vertex(le(i, 0)), to: this.vertex(le(i, 1)) }));
      if (r = r.filter((i) => !(i.from === i.to && W(le(i.seg, 0.5), this.model.vertices[i.from].point) <= this.tol && W(le(i.seg, 0.25), this.model.vertices[i.from].point) <= this.tol)), !r.length)
        throw new P(S`${n}: a face boundary has no length.`, "unsupported");
      const s = (i) => ({ seg: Sn(i.seg), from: i.to, to: i.from });
      r.length > 1 && r[0].to !== r[1].from && r[0].to !== r[1].to && (r[0].from === r[1].from || r[0].from === r[1].to) && (r[0] = s(r[0]));
      for (let i = 1; i < r.length; i++) {
        if (r[i].from === r[i - 1].to)
          continue;
        if (r[i].to === r[i - 1].to) {
          r[i] = s(r[i]);
          continue;
        }
        const a = Math.min(W(this.model.vertices[r[i].from].point, this.model.vertices[r[i - 1].to].point), W(this.model.vertices[r[i].to].point, this.model.vertices[r[i - 1].to].point));
        throw new P(S`${n}: a face boundary is not connected (a gap of ${vt(a)} mm).`, "unsupported");
      }
      if (r[r.length - 1].to !== r[0].from) {
        const i = W(this.model.vertices[r[r.length - 1].to].point, this.model.vertices[r[0].from].point);
        throw new P(S`${n}: a face boundary does not close (a gap of ${vt(i)} mm).`, "unsupported");
      }
      return r;
    });
  }
  /**
    * Faces that meet at a T-junction (one face's edge runs along two edges of its neighbours, a
    * vertex of theirs lying inside it) share no edge as written: split such pieces at those
    * vertices, so every piece meets exactly one other. Only pieces that match no other are
    * looked at, and only against the ends of other unmatched pieces.
    */
  splitTJunctions(t) {
    const n = Math.max(10 * this.tol, 1e-9), o = (r, s) => Ft(s.seg.curve, le(r.seg, 0.5)) <= n && Ft(r.seg.curve, le(s.seg, 0.5)) <= n;
    for (let r = 0; r < 8; r++) {
      const s = [];
      for (const c of t)
        for (const h of c)
          for (const d of h)
            s.push({ piece: d, loop: h });
      const i = /* @__PURE__ */ new Map(), a = (c) => c.from < c.to ? `${c.from}-${c.to}` : `${c.to}-${c.from}`;
      for (const { piece: c } of s)
        (i.get(a(c)) ?? i.set(a(c), []).get(a(c))).push(c);
      const l = s.filter(({ piece: c }) => !(i.get(a(c)) ?? []).some((h) => h !== c && o(c, h)));
      if (!l.length)
        return;
      const u = [...new Set(l.flatMap(({ piece: c }) => [c.from, c.to]))];
      if (l.length * u.length > 2e6)
        return;
      let f = !1;
      for (const { piece: c, loop: h } of l) {
        const d = c.seg.curve, [m, w] = ue(d);
        for (const g of u) {
          if (g === c.from || g === c.to)
            continue;
          const p = this.model.vertices[g].point, y = kt(d, p);
          if (W(q(d, y), p) > this.tol || W(q(d, m), p) <= this.tol || W(q(d, w), p) <= this.tol)
            continue;
          const M = { curve: Pr(d, m, y), reversed: c.seg.reversed }, T = { curve: Pr(d, y, w), reversed: c.seg.reversed }, v = c.seg.reversed ? [{ seg: T, from: c.from, to: g }, { seg: M, from: g, to: c.to }] : [{ seg: M, from: c.from, to: g }, { seg: T, from: g, to: c.to }];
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
    const n = t.from < t.to ? `${t.from}-${t.to}` : `${t.to}-${t.from}`, o = le(t.seg, 0.5), r = Math.max(10 * this.tol, 1e-9);
    for (const a of this.edgeIndex.get(n) ?? []) {
      const l = this.model.edges[a];
      if (Ft(l.curve, o) > r || rc(t.seg, q(l.curve, nc(l.curve))) > r)
        continue;
      if (l.start !== l.end)
        return { edge: a, sense: t.from === l.start };
      const u = kt(l.curve, le(t.seg, 0.25)), f = kt(l.curve, le(t.seg, 0.75));
      return { edge: a, sense: u < f };
    }
    const s = t.seg.reversed ? Tn(t.seg.curve) : t.seg.curve, i = this.model.edges.length;
    return this.model.edges.push({ curve: s, start: t.from, end: t.to }), (this.edgeIndex.get(n) ?? this.edgeIndex.set(n, []).get(n)).push(i), { edge: i, sense: !0 };
  }
  /** Faces grouped by shared edges, each group closed or not. */
  groups(t) {
    const n = t.map((a) => this.chain(a, z(a.source)));
    this.splitTJunctions(n);
    const o = t.map((a, l) => l), r = (a) => o[a] === a ? a : o[a] = r(o[a]), s = /* @__PURE__ */ new Map();
    n.forEach((a, l) => {
      for (const u of a)
        for (const f of u) {
          const { edge: c } = this.edge(f);
          (s.get(c) ?? s.set(c, []).get(c)).push(l);
        }
    });
    for (const a of s.values())
      for (const l of a)
        o[r(l)] = r(a[0]);
    const i = /* @__PURE__ */ new Map();
    t.forEach((a, l) => {
      const u = r(l);
      (i.get(u) ?? i.set(u, { faces: [], closed: !0, openEdges: 0 }).get(u)).faces.push(a);
    });
    for (const [a, l] of s)
      if (l.length !== 2) {
        const u = i.get(r(l[0]));
        u.closed = !1, u.openEdges++;
      }
    return [...i.values()];
  }
  /** One closed shell: faces with their loops oriented on their surfaces and against each other. */
  shell(t, n, o) {
    const r = t.map((m) => this.chain(m, z(m.source)));
    this.splitTJunctions(r);
    const s = /* @__PURE__ */ new Map(), i = r.map((m, w) => m.map((g, p) => ({
      edges: g.map((y, M) => {
        const T = this.edge(y);
        return (s.get(T.edge) ?? s.set(T.edge, []).get(T.edge)).push({ face: w, loop: p, index: M, sense: T.sense }), T;
      }),
      orientation: !0,
      outer: t[w].loops[p].outer
    })));
    let a = 0;
    for (const m of s.values())
      m.length !== 2 && a++;
    if (a)
      throw new P(S`${o}: the shell is not closed (${a} edges are not shared by exactly two faces), so it is not a solid.`, "unsupported");
    const l = t.map(() => !0);
    t.forEach((m, w) => {
      const g = r[w].map((M) => {
        const T = [];
        for (const $ of M) {
          const E = Eo($.seg.curve);
          for (let x = 0; x < E - 1; x++)
            T.push(le($.seg, x / (E - 1)));
        }
        const v = Xa(m.surface, T, this.tol);
        if (v.gap > Math.max(100 * this.tol, 1e-6))
          throw new P(S`${z(m.source)}: its boundary lies up to ${vt(v.gap)} mm off its surface.`, "unsupported");
        return v;
      }), p = g.filter((M) => M.kind === "wrap"), y = p.length ? p.reduce((M, T) => M + T.across, 0) / p.length : 0;
      g.forEach((M, T) => {
        const v = i[w][T];
        if (M.kind === "closed")
          Math.abs(M.area) > 0 && (v.orientation = M.area > 0 === (v.outer || g.length === 1));
        else if (p.length > 1) {
          const $ = M.across < y, E = M.along === "u" ? $ ? 1 : -1 : $ ? -1 : 1;
          v.orientation = M.advance === E;
        } else if (n === "solid")
          m.outward === !1 && (l[w] = !1);
        else {
          const $ = Kt(m.surface), E = tc(m.surface, M.along, $), x = M.along === "u" ? E : -E;
          v.orientation = M.advance === x;
        }
      });
    });
    const u = t.map(() => 0), f = t.map(() => !1), c = t.map(() => []), h = (m) => m.sense === i[m.face][m.loop].orientation;
    for (const [, m] of s) {
      const [w, g] = m;
      if (w.face === g.face)
        continue;
      const p = h(w) === h(g);
      c[w.face].push({ face: g.face, same: p }), c[g.face].push({ face: w.face, same: p });
    }
    for (let m = 0; m < t.length; m++) {
      if (f[m])
        continue;
      f[m] = !0;
      const w = [m];
      for (; w.length; ) {
        const g = w.pop();
        for (const { face: p, same: y } of c[g]) {
          const M = u[g] ^ (y ? 1 : 0);
          if (!f[p])
            f[p] = !0, u[p] = M, w.push(p);
          else if (u[p] !== M)
            throw new P(S`${o}: its faces cannot be oriented consistently (the shell is not orientable or its faces are joined wrongly).`, "unsupported");
        }
      }
    }
    if (n === "solid") {
      let m = 0, w = 0;
      if (t.forEach((g, p) => {
        g.outward !== void 0 && (l[p] !== !!u[p] === g.outward ? m++ : w++);
      }), w > m)
        for (let g = 0; g < u.length; g++)
          u[g] ^= 1;
    }
    return { faces: t.map((m, w) => ({
      surface: m.surface,
      sameSense: l[w] !== !!u[w],
      bounds: i[w].map((g) => ({ edges: g.edges, orientation: g.orientation !== !!u[w], outer: g.outer }))
    })) };
  }
}
function tc(e, t, n) {
  const o = t === "u" ? n.v : n.u, r = (s) => {
    const i = [0, 0.25, 0.5, 0.75].map((a) => t === "u" ? de(e, n.u[0] + a * (n.u[1] - n.u[0]), s) : de(e, s, n.v[0] + a * (n.v[1] - n.v[0])));
    return Math.max(...i.map((a) => W(a, i[0])));
  };
  return r(o[1]) < r(o[0]) ? 1 : -1;
}
function Pr(e, t, n) {
  return e.kind === "line" ? { kind: "line", p: q(e, t), q: q(e, n) } : e.kind === "circle" ? { ...e, a0: t, a1: n } : { ...e, t0: t, t1: n };
}
function nc(e) {
  const [t, n] = ue(e);
  return (t + n) / 2;
}
function kt(e, t) {
  const [n, o] = ue(e), r = Math.max(32, 2 * Eo(e));
  let s = n, i = 1 / 0;
  for (let u = 0; u <= r; u++) {
    const f = n + (o - n) * u / r, c = W(q(e, f), t);
    c < i && (i = c, s = f);
  }
  let a = Math.max(n, s - (o - n) / r), l = Math.min(o, s + (o - n) / r);
  for (let u = 0; u < 60; u++) {
    const f = a + (l - a) * 0.382, c = a + (l - a) * 0.618;
    W(q(e, f), t) < W(q(e, c), t) ? l = c : a = f;
  }
  return (a + l) / 2;
}
const Ft = (e, t) => W(q(e, kt(e, t)), t), rc = (e, t) => Ft(e.curve, t);
function Tn(e) {
  if (e.kind === "line")
    return { kind: "line", p: e.q, q: e.p };
  if (e.kind === "circle") {
    const s = G(e.n, -1), i = J(e.n, e.x), a = K(G(e.x, Math.cos(e.a1)), G(i, Math.sin(e.a1)));
    return { kind: "circle", c: e.c, n: s, x: Z(a), r: e.r, a0: 0, a1: e.a1 - e.a0 };
  }
  const [t, n] = [e.t0, e.t1], o = e.knots.length, r = e.knots.map((s, i) => -e.knots[o - 1 - i]);
  return { kind: "nurbs", degree: e.degree, knots: r, poles: [...e.poles].reverse(), weights: e.weights ? [...e.weights].reverse() : null, t0: -n, t1: -t };
}
function Or(e) {
  const t = e.knots[e.degree], n = e.knots[e.poles.length];
  return Math.abs(e.t0 - t) > 1e-9 * (Math.abs(t) + 1) || Math.abs(e.t1 - n) > 1e-9 * (Math.abs(n) + 1) ? e : { ...e, knots: e.knots.map((o) => (o - t) / (n - t)), t0: 0, t1: 1 };
}
function oc(e, t, n) {
  const o = Math.cos(n), r = Math.sin(n), [s, i, a] = t, l = 1 - o, u = [o + s * s * l, s * i * l - a * r, s * a * l + i * r, i * s * l + a * r, o + i * i * l, i * a * l - s * r, a * s * l - i * r, a * i * l + s * r, o + a * a * l];
  return { m: u, t: H(e, Ue({ m: u }, e)) };
}
const sc = (e) => Math.cbrt(Math.abs(e.m[0] * (e.m[4] * e.m[8] - e.m[5] * e.m[7]) - e.m[1] * (e.m[3] * e.m[8] - e.m[5] * e.m[6]) + e.m[2] * (e.m[3] * e.m[7] - e.m[4] * e.m[6])));
function To(e, t, n) {
  const o = Z(J(t, n));
  return { kind: "plane", o: e, n: o, x: Z(t) };
}
function ic(e, t, n) {
  const o = (r) => K(e, G(t, X(H(r, e), t)));
  if (n.kind === "line") {
    const r = H(n.q, n.p), s = j(r), i = Z(r), a = H(n.p, o(n.p)), l = Math.abs(X(J(t, a), i)) <= 1e-12 * Math.max(1, j(a)) * s / s, u = X(i, t);
    if (l && Math.abs(Math.abs(u) - 1) < 1e-12 && j(a) > 0)
      return { kind: "cylinder", o: o(n.p), z: t, x: Z(a), r: j(a) };
    if (l && Math.abs(u) < 1e-12) {
      const f = o(n.p), c = j(a) > j(H(n.q, o(n.q))) ? Z(a) : Z(H(n.q, o(n.q)));
      return { kind: "plane", o: f, n: t, x: j(c) > 0 ? c : Mt(t) };
    }
    if (l) {
      const f = j(a), c = j(H(n.q, o(n.q))), h = f >= c ? n.p : n.q, d = f >= c ? n.q : n.p, m = Math.max(f, c);
      if (m > 0) {
        const w = Z(H(o(h), o(d))), g = j(w) > 0 ? w : t, p = Math.atan2(Math.abs(f - c), Math.abs(X(H(h, d), t)));
        if (p > 1e-12 && p < Math.PI / 2 - 1e-12)
          return { kind: "cone", o: o(h), z: g, x: Z(H(h, o(h))), r: m, semiAngle: p };
      }
    }
  }
  if (n.kind === "circle") {
    const r = Math.abs(X(n.n, t)) < 1e-12, s = H(n.c, o(n.c)), i = r && Math.abs(X(H(n.c, e), n.n)) <= 1e-9 * Math.max(1, n.r);
    if (i && j(s) <= 1e-9 * Math.max(1, n.r))
      return { kind: "sphere", o: n.c, z: t, x: Mt(t), r: n.r };
    if (i && j(s) > n.r)
      return { kind: "torus", o: o(n.c), z: t, x: Z(s), major: j(s), minor: n.r };
  }
  return { kind: "revolution", p: e, d: t, curve: n };
}
function ac(e, t) {
  if (e.kind === "line") {
    const n = H(e.q, e.p);
    if (j(J(n, t)) > 0)
      return To(e.p, n, t);
  }
  if (e.kind === "circle" && j(J(e.n, Z(t))) < 1e-12) {
    const n = Z(t);
    return { kind: "cylinder", o: e.c, z: n, x: e.x, r: e.r };
  }
  return { kind: "extrusion", curve: e, d: t };
}
const Cr = (e) => {
  const t = e.label.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return t && e.subscript ? `${t} ${e.subscript}` : t;
}, vt = (e) => Number(e.toPrecision(6)).toString(), Rr = (e) => /\.(igs|iges)$/i.test(e);
function cc(e, t) {
  if (!(e instanceof _))
    return e;
  const n = e.message;
  let o, r;
  const s = (i) => t[Number(i) - 1] ?? i;
  return (o = /^The STEP file's body (\d+)[^]*is an open surface/.exec(n)) ? r = S`The IGES file's solid ${s(o[1])} is an open surface (a sheet), not a closed solid, so nothing was imported.` : (o = /^The STEP file's body (\d+)[^]*is not a valid closed solid/.exec(n)) ? r = S`The IGES file's solid ${s(o[1])} is not a valid closed solid, even after repair, so nothing was imported.` : r = S`The exact kernel could not build the IGES file's solids, so nothing was imported: ${n}`, new _(e.code, r, { cause: e });
}
function lc(e, t, n, o) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new _("invalid-input", S("The IGES file is empty."));
  o?.({ phase: "read", done: 0, total: 1 });
  let r;
  try {
    r = Qa(t, n);
  } catch (u) {
    throw u instanceof P ? new _(u.code, u.message, { cause: u }) : u;
  }
  const s = r.bodies.map((u) => u.name);
  let i;
  try {
    i = e.importStepBodies(r.step, { maxBodies: In });
  } catch (u) {
    throw cc(u, s);
  }
  if (i.bodies.length !== r.bodies.length)
    throw new _("kernel-failure", S`The exact kernel built ${i.bodies.length} solids from the IGES file's ${r.bodies.length}, so nothing was imported.`);
  const a = i.bodies.length, l = i.bodies.map(({ solid: u }, f) => {
    o?.({ phase: "body", done: f, total: a });
    const { name: c, color: h } = r.bodies[f], d = e.volume(u), m = e.area(u);
    if (!(d > 0) || !(m > 0))
      throw new _("kernel-failure", S`The IGES file's solid ${c} reads inside out (volume ${d}, area ${m}), so nothing was imported.`);
    return { name: c, occurrence: null, color: h, body: go(e, u, c) };
  });
  return o?.({ phase: "body", done: a, total: a }), { bodies: l, notes: i.notes, report: [...r.report] };
}
const uc = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, fc = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function Dr(e, t, n) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new _("invalid-input", S("The STEP file is empty."));
  if (t.byteLength > Ut)
    throw new _("unsupported", S`The STEP file is larger than ${Ut / 1048576} MiB.`);
  let o;
  try {
    o = e.importStepBodies(t, { maxBodies: In });
  } catch (a) {
    throw mo(a);
  }
  const r = n.replace(/\.(step|stp)$/i, "") || "STEP body", s = o.bodies.map(({ solid: a, name: l, color: u }, f) => {
    var g, p;
    const c = e.topology(a), h = e.bbox(a), d = e.massProperties(a), m = {}, w = {};
    for (const y of c.faces) {
      const M = m[g = y.surface] ?? (m[g] = { count: 0, areaMm2: 0 });
      M.count++, M.areaMm2 += y.area;
    }
    for (const y of c.edges) {
      const M = w[p = y.curve] ?? (w[p] = { count: 0, lengthMm: 0 });
      M.count++, M.lengthMm += y.length;
    }
    return {
      name: fc(l) || (o.bodies.length > 1 ? `${r} ${f + 1}` : r),
      color: uc(u),
      valid: e.isValid(a),
      solids: e.solidCount(a),
      volumeMm3: e.volume(a),
      areaMm2: e.area(a),
      bounds: { min: [...h.min], max: [...h.max] },
      centroid: [...d.centroid],
      principalMoments: [...d.principalMoments].sort((y, M) => y - M),
      faces: { total: c.faces.length, bySurface: m, smallestMm2: c.faces.length ? Math.min(...c.faces.map((y) => y.area)) : 0 },
      edges: {
        total: c.edges.length,
        byCurve: w,
        closed: c.edges.filter((y) => y.closed).length,
        free: c.edges.filter((y) => y.faces.length !== 2).length,
        shortestMm: c.edges.length ? Math.min(...c.edges.map((y) => y.length)) : 0
      }
    };
  }), i = new TextDecoder("latin1").decode(t.subarray(0, 64 * 1024));
  return {
    version: os,
    file: { name: n, bytes: t.byteLength, sha256: Xr(t), header: ss(i) },
    bodies: s,
    notes: [...o.notes],
    totals: { volumeMm3: s.reduce((a, l) => a + l.volumeMm3, 0), areaMm2: s.reduce((a, l) => a + l.areaMm2, 0), faces: s.reduce((a, l) => a + l.faces.total, 0), edges: s.reduce((a, l) => a + l.edges.total, 0) },
    disclaimer: S("Evidence from the exact kernel’s reading of the file: measures and topology as read, not a certificate of the design or of the exporting system.")
  };
}
const Re = 64, hc = 64 * 1024 * 1024, un = 5e3, dc = 4e5;
function pc(e, t) {
  let n;
  if (t?.length) {
    n = [...new Set(t)];
    for (const o of n) {
      if (!e.roots.includes(o))
        throw new _("invalid-input", S`Unknown object id: ${o}`);
      const r = e.nodes[o];
      if (r.reference)
        throw new _("invalid-input", S`${r.name} is a reference body and is never exported or measured.`);
      if (r.role === "hole")
        throw new _("invalid-input", S`${r.name} is a hole body; combine it with a solid first.`);
    }
  } else
    n = ts(e).filter((o) => !e.nodes[o].reference && e.nodes[o].role !== "hole");
  if (!n.length)
    throw new _("invalid-input", S("The design has no solid bodies to export"));
  if (n.length > Re)
    throw new _("invalid-input", S`Exact commands are limited to ${Re} bodies.`);
  return n;
}
function ht(e, t) {
  const n = /* @__PURE__ */ new Set(), o = (r) => {
    n.has(r) || (n.add(r), ns(e.nodes[r]).forEach(o));
  };
  return t.forEach(o), [...n].map((r) => e.nodes[r]);
}
const mc = (e) => [1, 3, 5].map((t) => parseInt(e.slice(t, t + 2), 16) / 255), gc = { rotation: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], translation: [0, 0, 0] };
function yc(e, t) {
  const n = /* @__PURE__ */ new Map(), o = (r) => [[r[0], r[1], r[2]], [r[3], r[4], r[5]], [r[6], r[7], r[8]]];
  for (const r of t) {
    const s = e.nodes[r];
    if (s?.kind !== "instance" || !t.includes(s.source))
      continue;
    const i = o(Ln(e.nodes[s.source].transform.rotation)), a = o(Ln(s.transform.rotation)), l = [0, 1, 2].map((h) => [0, 1, 2].map((d) => a[h][0] * i[d][0] + a[h][1] * i[d][1] + a[h][2] * i[d][2])), u = e.nodes[s.source].transform.position, f = s.transform.position, c = [0, 1, 2].map((h) => f[h] - (l[h][0] * u[0] + l[h][1] * u[1] + l[h][2] * u[2]));
    n.set(r, { source: s.source, placement: { rotation: l, translation: c } });
  }
  return n.size ? n : void 0;
}
const $n = (e) => [0, 1, 2].map((t) => Math.round(e.reduce((n, o) => n + o[t], 0) / e.length * 1e5) / 1e5), $o = (e, t) => e[0] - t[0] || e[1] - t[1] || e[2] - t[2];
function kr(e, t) {
  const n = e.edges.map((r, s) => s);
  if (!t.unsteady)
    return n;
  const o = e.edges.map((r) => $n(r.points));
  return n.sort((r, s) => $o(o[r], o[s]) || e.edges[r].length - e.edges[s].length);
}
function wc(e, t) {
  if (!t.unsteady)
    return e.faces;
  const n = e.faces.map(() => []);
  for (const r of e.edges)
    for (const s of r.faces)
      n[s].push($n(r.points));
  const o = n.map((r, s) => r.length ? $n(r) : [...e.faces[s].point]);
  return e.faces.map((r, s) => s).sort((r, s) => $o(o[r], o[s]) || e.faces[r].area - e.faces[s].area).map((r) => e.faces[r]);
}
const Mc = (e) => e.length > 0 && e.length <= 1e3 && ![...e].some((t) => t.charCodeAt(0) < 32 || t.charCodeAt(0) === 127);
function vc(e, t = e.maxMemoryBytes) {
  const n = Object.freeze({ ...Oi, smlib: e.version, licence: e.licence }), o = yo(e), r = (i, a) => {
    const l = lt(i), u = pc(l, a);
    return o.warm(ht(l, u)), { doc: l, targets: u };
  }, s = ({ doc: i, targets: a }, l = {}) => ({ doc: i, targets: a, solids: a.map((u) => {
    const f = Dn(e, i, u, { ...l, breps: o });
    if (!e.isValid(f))
      throw new _("kernel-failure", S`${i.nodes[u].name}: the exact result is not a valid closed solid.`);
    return f;
  }) });
  return {
    kernel: e,
    info: n,
    ...t ? { memoryCapBytes: t } : {},
    measure(i, a, l) {
      const u = r(i, a);
      return e.scope(() => {
        const { doc: f, targets: c, solids: h } = s(u, l);
        return { kernel: n, bodies: h.map((d, m) => {
          const w = e.bbox(d), g = e.massProperties(d);
          return { id: c[m], name: f.nodes[c[m]].name, volume: e.volume(d), area: e.area(d), bounds: { min: [...w.min], max: [...w.max] }, centroid: [...g.centroid], solids: e.solidCount(d) };
        }) };
      });
    },
    edges(i, a, l = {}) {
      const u = lt(i), f = [...new Set(a)];
      if (!f.length)
        throw new _("invalid-input", S("Name or select the bodies whose edges to list."));
      if (f.length > Re)
        throw new _("invalid-input", S`Exact commands are limited to ${Re} bodies.`);
      for (const c of f)
        if (!u.nodes[c] || !u.roots.includes(c) && !Object.values(u.nodes).some((h) => h.kind === "exact-feature" && h.source === c))
          throw new _("invalid-input", S`Unknown object id: ${c}`);
      return o.warm(ht(u, f)), { kernel: n, bodies: f.map((c) => e.scope(() => {
        const h = yt(), d = Dt(e, u, c, { named: !0, limits: l.limits, breps: o, notes: h }), m = e.topology(d);
        if (m.edges.length > un)
          throw new _("unsupported", S`${u.nodes[c].name} has ${m.edges.length} edges, more than ${un} can be listed. Fillet every edge or a face instead.`);
        const w = At(m);
        return { id: c, name: u.nodes[c].name, edges: kr(m, h).map((g, p) => {
          const y = m.edges[g], M = w[g];
          return { number: p + 1, curve: y.curve, length: y.length, points: y.points.map((T) => [...T]), ...M.reference ? { reference: M.reference } : { unreferable: M.reason } };
        }) };
      })) };
    },
    edgeNames(i, a, l = {}) {
      const u = lt(i);
      return o.warm(ht(u, a)), { kernel: n, features: a.map((f) => e.scope(() => {
        const c = u.nodes[f];
        if (c?.kind !== "exact-feature")
          throw new _("invalid-input", S`${f} is not an exact feature`);
        const h = An(c, u).edges;
        if (!Vr(h))
          return { id: f };
        try {
          const d = yt(), m = Dt(e, u, c.source, { named: !0, limits: l.limits, breps: o, notes: d }), w = Mo(e, u, c, m, h.references, d), g = At(e.topology(m));
          return { id: f, references: w.map((p) => g[p].reference) };
        } catch (d) {
          if (fn(d))
            throw d;
          return { id: f, problem: d instanceof Error ? d.message : String(d) };
        }
      })) };
    },
    featureDisplays(i, a, l = {}) {
      const u = lt(i), f = a?.length ? [...new Set(a)] : es(u);
      if (f.length > Re)
        throw new _("invalid-input", S`Exact commands are limited to ${Re} bodies.`);
      for (const c of f)
        if (u.nodes[c]?.kind !== "exact-feature")
          throw new _("invalid-input", S`${c} is not an exact feature`);
      return o.warm(ht(u, f)), { kernel: n, features: f.map((c) => e.scope(() => ({ id: c, name: u.nodes[c].name, ...ya(e, u, c, { ...l, breps: o }) }))) };
    },
    drawing(i, a, l = {}) {
      const { doc: u, targets: f } = r(i, a);
      return { kernel: n, ...Na(e, u, f, { limits: l.limits, breps: o, fatal: fn }) };
    },
    section(i, a, l, u = {}) {
      const { doc: f, targets: c } = r(i, a);
      return { kernel: n, ...Oa(e, f, c, l, { limits: u.limits, breps: o, fatal: fn }) };
    },
    faces(i, a, l = {}, u = !1) {
      const f = lt(i), c = [...new Set(a)];
      if (!c.length)
        throw new _("invalid-input", S("Name or select the bodies whose faces to list."));
      if (c.length > Re)
        throw new _("invalid-input", S`Exact commands are limited to ${Re} bodies.`);
      for (const m of c)
        if (!f.roots.includes(m))
          throw new _("invalid-input", S`Unknown object id: ${m}`);
      o.warm(ht(f, c));
      const h = { triangles: dc }, d = (m, w, g) => {
        const p = e.bbox(m), y = vo({ min: [...p.min], max: [...p.max] });
        let M = St(e, m, { tolerance: y, angleDeg: 15, faces: !0 });
        if (M?.bands && M.planarFallbacks && (M = St(e, m, { tolerance: y, angleDeg: 15, bands: !1, faces: !0 })), !M?.faceOf || M.indices.length / 3 > g.triangles)
          return {};
        g.triangles -= M.indices.length / 3;
        const T = new Map(w.map((E, x) => [E.name, x])), $ = e.topology(m).faces.map((E) => E.name ? T.get(E.name) ?? -1 : -1);
        return { mesh: { positions: Float32Array.from(M.positions), indices: Uint32Array.from(M.indices), face: Int32Array.from(M.faceOf, (E) => $[E] ?? -1) } };
      };
      return { kernel: n, bodies: c.map((m) => e.scope(() => {
        const w = yt(), g = Dt(e, f, m, { named: !0, limits: l.limits, breps: o, notes: w }), p = /* @__PURE__ */ new Map(), y = e.topology(g), M = wo(w);
        let T = 0;
        for (const E of wc(y, w)) {
          if (!E.name || !Hr(E.name)) {
            T++;
            continue;
          }
          const x = p.get(E.name), b = M(E.name), I = { name: E.name, ...b ? { old: b } : {}, surface: E.surface, area: E.area, point: [...E.point], normal: [...E.normal], ...E.radius !== void 0 ? { radius: E.radius } : {}, ...E.axis ? { axis: { origin: [...E.axis.origin], direction: [...E.axis.direction] } } : {} };
          x ? p.set(E.name, { ...I.area > x.area ? I : x, area: x.area + I.area }) : p.set(E.name, I);
        }
        const v = [...p.values()];
        let $;
        if (y.edges.length <= un) {
          const E = At(y), x = At({ faces: y.faces.map((b) => ({ name: b.name && (M(b.name)?.name ?? b.name) })), edges: y.edges }, !0);
          $ = kr(y, w).flatMap((b, I) => {
            const N = y.edges[b], C = E[b].reference;
            if (!C)
              return [];
            const D = x[b].reference, F = N.faces.map((R) => M(y.faces[R].name)), A = D && F.some(Boolean) ? { name: zn(D), sure: F.every((R) => !R || R.sure) } : void 0, O = { name: zn(C), ...A ? { old: A } : {}, number: I + 1, length: N.length };
            if (N.curve === "line" && N.points.length >= 2) {
              const R = N.points[0], B = N.points[N.points.length - 1], U = [B[0] - R[0], B[1] - R[1], B[2] - R[2]], Y = Math.hypot(U[0], U[1], U[2]);
              return Y > 1e-12 ? [{ ...O, curve: "line", point: [R[0], R[1], R[2]], direction: [U[0] / Y, U[1] / Y, U[2] / Y] }] : [];
            }
            return N.curve === "circle" && N.center && N.axis && N.radius !== void 0 ? [{ ...O, curve: "circle", point: [...N.center], direction: [...N.axis], radius: N.radius }] : [];
          });
        }
        return { id: m, name: f.nodes[m].name, faces: v, ...$ ? { edges: $ } : {}, unnamed: T, ...u ? d(g, v, h) : {} };
      })) };
    },
    importStep(i, a, l = {}) {
      const u = l.limits?.maxStepImportBytes;
      if (u !== void 0 && i.byteLength > u)
        throw new _("unsupported", Rr(a) ? S`${a} is ${(i.byteLength / 1048576).toFixed(1)} MiB; this device imports IGES files of up to ${Math.round(u / 1048576)} MiB. Import it on a computer.` : S`${a} is ${(i.byteLength / 1048576).toFixed(1)} MiB; this device imports STEP files of up to ${Math.round(u / 1048576)} MiB. Import it on a computer, or split the assembly.`);
      return Rr(a) ? { kernel: n, ...e.scope(() => lc(e, i, a, l.progress)) } : { kernel: n, ...e.scope(() => va(e, i, a, l.progress)) };
    },
    stepEvidence(i, a = {}) {
      if ("bytes" in i) {
        const p = a.limits?.maxStepImportBytes;
        if (p !== void 0 && i.bytes.byteLength > p)
          throw new _("unsupported", S`${i.file} is ${(i.bytes.byteLength / 1048576).toFixed(1)} MiB; this device reads STEP files of up to ${Math.round(p / 1048576)} MiB.`);
        return { kernel: n, evidence: e.scope(() => Dr(e, i.bytes, i.file)) };
      }
      const l = this.measure(i.doc, i.ids, a), u = l.bodies.map((p) => {
        const y = this.exportStep(i.doc, [p.id], a).step, M = new TextEncoder().encode(y);
        return { id: p.id, bytes: M, evidence: e.scope(() => Dr(e, M, p.name + ".step")) };
      });
      for (const p of u)
        if (p.evidence.bodies.length !== 1)
          throw new _("kernel-failure", S`The STEP file read back with ${p.evidence.bodies.length} bodies instead of ${1}.`);
      const f = (i.doc.title.replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, "-").trim().slice(0, 230) || "design") + ".step", c = new Uint8Array(u.reduce((p, y) => p + y.bytes.byteLength, 0));
      let h = 0;
      for (const p of u)
        c.set(p.bytes, h), h += p.bytes.byteLength;
      const d = u.map((p) => p.evidence.bodies[0]), m = {
        ...u[0].evidence,
        file: { name: f, bytes: c.byteLength, sha256: Xr(c), header: u[0].evidence.file.header },
        bodies: d,
        notes: u.flatMap((p) => p.evidence.notes),
        totals: { volumeMm3: d.reduce((p, y) => p + y.volumeMm3, 0), areaMm2: d.reduce((p, y) => p + y.areaMm2, 0), faces: d.reduce((p, y) => p + y.faces.total, 0), edges: d.reduce((p, y) => p + y.edges.total, 0) }
      }, w = (p, y) => Math.abs(p - y) / Math.max(Math.abs(p), 1e-12), g = l.bodies.map((p, y) => {
        const M = d[y], T = w(p.volume, M.volumeMm3), v = w(p.area, M.areaMm2);
        return { id: p.id, name: p.name, volumeMm3: p.volume, readVolumeMm3: M.volumeMm3, areaMm2: p.area, readAreaMm2: M.areaMm2, volumeDeviation: T, areaDeviation: v, pass: M.valid && T <= Yt && v <= Yt };
      });
      return { kernel: n, evidence: { ...m, roundTrip: { tolerance: Yt, bodies: g, pass: g.every((p) => p.pass) } } };
    },
    exportStep(i, a, l) {
      const u = r(i, a);
      return e.scope(() => {
        const { doc: f, targets: c, solids: h } = s(u, l), d = yc(f, c);
        if (h.length > 1 && !d) {
          const g = h.reduce((y, M) => y + e.solidCount(M), 0), p = e.union(h[0], ...h.slice(1));
          if (e.solidCount(p) !== g) {
            for (let y = 0; y < h.length; y++)
              for (let M = y + 1; M < h.length; M++)
                if (e.solidCount(e.union(h[y], h[M])) < e.solidCount(h[y]) + e.solidCount(h[M]))
                  throw new _("unsupported", S`${f.nodes[c[y]].name} and ${f.nodes[c[M]].name} touch or overlap, so one STEP file would merge them. Export them separately or combine them first.`);
            throw new _("unsupported", S("Selected bodies touch or overlap, so one STEP file would merge them. Export them separately or combine them first."));
          }
        }
        const m = e.exportStep(c.map((g, p) => {
          const y = { name: f.nodes[g].name, color: mc(f.nodes[g].color) }, M = d?.get(g);
          return d ? M ? { ...y, solid: h[c.indexOf(M.source)], placement: M.placement } : { ...y, solid: h[p], placement: gc } : { ...y, solid: h[p] };
        }), c.length > 1 && Mc(f.title) ? { product: f.title } : {}), w = new TextEncoder().encode(m).byteLength;
        if (w > hc)
          throw new _("unsupported", S("The STEP file exceeds 64 MiB."));
        return { kernel: n, bodies: c.map((g) => ({ id: g, name: f.nodes[g].name })), step: m, bytes: w };
      });
    }
  };
}
let Pt;
function xc(e = {}) {
  return Pt ?? (Pt = Ai(e).then((t) => vc(t), (t) => {
    throw Pt = void 0, t;
  })), Pt;
}
function fn(e) {
  for (let t = e, n = 0; t && n < 8; t = t.cause, n++) {
    if (typeof WebAssembly < "u" && t instanceof WebAssembly.RuntimeError || t instanceof RangeError && /memory|allocat/i.test(t.message))
      return !0;
    const o = t instanceof Error ? t.message : typeof t == "string" ? t : "";
    if (/\bAborted\(|out of memory|memory access out of bounds|bad_alloc|Cannot enlarge memory|memory may be damaged|kernel crashed/i.test(o))
      return !0;
  }
  return !1;
}
const Ec = (e) => {
  if (!e.section)
    throw new _("invalid-input", S("Give the section axis and up to five cut positions."));
  return e.section;
}, Fr = (e) => {
  const t = e.step?.bytes;
  if (t instanceof Uint8Array)
    return t;
  if (t instanceof ArrayBuffer)
    return new Uint8Array(t);
  throw new _("invalid-input", S("Give the STEP file to import."));
};
function bc(e, t, n = 0, o = {}) {
  const r = performance.now();
  return { ...t.operation === "measure" ? { operation: "measure", ...e.measure(t.document, t.bodies, o) } : t.operation === "feature-display" ? { operation: "feature-display", ...e.featureDisplays(t.document, t.bodies, o) } : t.operation === "edge-names" ? { operation: "edge-names", ...e.edgeNames(t.document, t.bodies, o) } : t.operation === "edges" ? { operation: "edges", ...e.edges(t.document, t.bodies, o) } : t.operation === "drawing" ? { operation: "drawing", ...e.drawing(t.document, t.bodies, o) } : t.operation === "section" ? { operation: "section", ...e.section(t.document, t.bodies, Ec(t), o) } : t.operation === "import-step" ? { operation: "import-step", ...e.importStep(Fr(t), t.step.name, o) } : t.operation === "faces" ? { operation: "faces", ...e.faces(t.document, t.bodies, o, t.faceMesh === !0) } : t.operation === "step-evidence" ? { operation: "step-evidence", ...e.stepEvidence(t.step ? { bytes: Fr(t), file: t.step.name } : { doc: t.document, ids: t.bodies }, o) } : { operation: "export-step", ...e.exportStep(t.document, t.bodies, o) }, timing: { loadMs: n, runMs: performance.now() - r, memoryBytes: e.kernel.memory().heap } };
}
function Oc(e = {}) {
  const { limits: t, ...n } = e, o = { ...t && typeof t.maxMemoryBytes == "number" && typeof t.requestTimeoutMs == "number" ? ha(t) : {}, ...n }, r = () => new Error(S("Request cancelled"));
  return {
    async run(s, i) {
      if (i?.aborted)
        throw r();
      const a = performance.now(), l = await xc(o), u = performance.now();
      if (i?.aborted || (await new Promise((c) => setTimeout(c, 0)), i?.aborted))
        throw r();
      const f = bc(l, s, u - a, { limits: t });
      if (i?.aborted)
        throw r();
      return f;
    }
  };
}
export {
  po as CURVED_EDGE_WEIGHT,
  Pi as EXACT_KERNEL_ID,
  Ni as EXACT_KERNEL_PACKAGE,
  _i as EXACT_KERNEL_VERSION,
  Nc as EXACT_LIMITS_DESKTOP,
  _c as EXACT_LIMITS_NONE,
  ua as EXACT_LIMITS_TABLET,
  _ as ExactKernelError,
  mt as ExactLoweringError,
  Wa as IGES_ENTITY_NAMES,
  ea as MANY_LOOPS,
  xr as MAX_DRAWING_EDGES,
  vr as MAX_DRAWING_FACES,
  bn as MAX_DRAWING_TRIANGLES,
  Re as MAX_EXACT_BODIES,
  an as MAX_IGES_BODIES,
  Tr as MAX_IGES_ENTITIES,
  cn as MAX_IGES_FACES,
  Sr as MAX_IGES_IMPORT_BYTES,
  Ar as MAX_IGES_INSTANCES,
  et as MAX_IGES_POLES,
  un as MAX_LISTED_EDGES,
  dc as MAX_PICK_TRIANGLES,
  lr as MAX_POLYHEDRON_FACES,
  Er as MAX_SECTION_EDGES,
  _a as MAX_SECTION_PLANES,
  hc as MAX_STEP_BYTES,
  cr as MIN_EXACT_SEGMENTS,
  Ac as cadScript,
  ga as checkExactFeatureCost,
  yo as createBrepCache,
  xc as createExactBackend,
  vc as createExactBackendFromKernel,
  Oc as createInThreadExactHost,
  hr as displayMesh,
  Rn as displayTessellation,
  vo as drawingMeshTolerance,
  Ic as evaluateCadScript,
  Aa as exactDrawingBody,
  Na as exactDrawingData,
  ma as exactFeatureCost,
  ya as exactFeatureDisplay,
  fa as exactGuardSeconds,
  Oi as exactKernelIdentity,
  ha as exactKernelOptions,
  Oa as exactSectionData,
  pc as exactTargets,
  yt as faceNotes,
  St as facewiseMesh,
  Mo as featureEdges,
  Qa as igesToStep,
  lc as importIgesBodies,
  va as importStepBodies,
  fn as isFatalExactError,
  Rr as isIgesFileName,
  Cn as lowerCodeShape,
  Dn as lowerDocumentBody,
  Dt as lowerDocumentNode,
  Fa as readIges,
  xa as readStoredBody,
  Pc as resolveExactLimits,
  Qt as resolveFeatureEdges,
  uo as revolveProfile,
  bc as runExactRequest,
  Pa as sectionEdges,
  Mr as sketchProfile,
  Dr as stepFileEvidence,
  go as storedBody,
  oa as triangulatePolygon
};
