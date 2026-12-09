var Rn = Object.defineProperty;
var Cn = (e, t, n) => t in e ? Rn(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var J = (e, t, n) => Cn(e, typeof t != "symbol" ? t + "" : t, n);
import { e as cn, C as Dn, g as zn, h as Fn, t as N, E as Ln, i as Bn, k as Un, l as Xn, n as Qe, o as ln, q as kn, r as Et, S as Hn, u as jn, v as Wn, w as Gn, x as Vn, f as xe, y as fn, z as Yn, A as Kn, B as Zn, D as Qn, F as Jn, G as qn, H as eo, I as to, J as no, K as bt, L as oo, N as un, O as ro, P as so, Q as dn, R as We, T as St, U as ao, V as io, a as co, W as Tt, X as lo } from "../geometry.worker-CUBgNAxn.js";
const fo = 1, st = 1e-6, Ge = (e) => [...e.matchAll(/'((?:[^']|'')*)'/g)].map((t) => t[1].replace(/''/g, "'"));
function uo(e) {
  const t = /HEADER\s*;([\s\S]*?)ENDSEC\s*;/i.exec(e.slice(0, 65536))?.[1] ?? "", n = (c) => new RegExp(`${c}\\s*\\(([\\s\\S]*?)\\)\\s*;`, "i").exec(t)?.[1], o = n("FILE_DESCRIPTION"), r = n("FILE_NAME"), a = n("FILE_SCHEMA"), s = r ? Ge(r) : [], i = o ? Ge(o) : [], f = (c, d) => d && d.trim() ? { [c]: d.trim().slice(0, 200) } : {}, l = r ? [...r.matchAll(/\(([^()]*)\)/g)].map((c) => c[0]) : [], u = r ? Ge(r.replace(/\([^()]*\)/g, "")) : [];
  return {
    schema: a ? Ge(a).map((c) => c.trim()).filter(Boolean) : [],
    ...f("description", i[0]),
    ...f("name", s[0]),
    ...f("timestamp", s[1]),
    ...l.length >= 2 ? { ...f("preprocessor", u[2]), ...f("originatingSystem", u[3]) } : {}
  };
}
var I = class extends Error {
  constructor(t, n, o) {
    super(n, o);
    J(this, "code");
    this.name = "ExactKernelError", this.code = t;
  }
}, hn = class {
  constructor(e) {
    J(this, "id");
    this.id = e;
  }
}, ho = class {
  constructor(e) {
    J(this, "name");
    this.name = e;
  }
}, po = class {
  constructor(e, t) {
    J(this, "type");
    J(this, "value");
    this.type = e, this.value = t;
  }
}, mo = /^(PRODUCT|PRODUCT_DEFINITION|PRODUCT_DEFINITION_FORMATION|PRODUCT_DEFINITION_FORMATION_WITH_SPECIFIED_SOURCE|PRODUCT_DEFINITION_SHAPE|SHAPE_DEFINITION_REPRESENTATION|NEXT_ASSEMBLY_USAGE_OCCURRENCE|ASSEMBLY_USAGE_OCCURRENCE|PRODUCT_DEFINITION_USAGE|CONTEXT_DEPENDENT_SHAPE_REPRESENTATION|SHAPE_REPRESENTATION_RELATIONSHIP|REPRESENTATION_RELATIONSHIP|CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP|MAPPED_ITEM|REPRESENTATION_MAP|MANIFOLD_SOLID_BREP|BREP_WITH_VOIDS|SHELL_BASED_SURFACE_MODEL|[A-Z_]*REPRESENTATION)$/, At = ["SHAPE_REPRESENTATION_RELATIONSHIP", "REPRESENTATION_RELATIONSHIP", "CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP"], go = /* @__PURE__ */ new Set(["MANIFOLD_SOLID_BREP", "BREP_WITH_VOIDS", "SHELL_BASED_SURFACE_MODEL"]), It = class {
  constructor(e) {
    J(this, "text");
    J(this, "at", 0);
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
      return this.at += o[0].length, new hn(Number(o[1]));
    }
    if (e === "'") return this.string();
    if (e === ".") {
      const o = this.text.indexOf(".", this.at + 1);
      if (o < 0) throw new SyntaxError("bad enumeration");
      const r = this.text.slice(this.at + 1, o);
      return this.at = o + 1, new ho(r);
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
      return new po(t[0].toUpperCase(), o.length === 1 ? o[0] : o);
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
      return yo(e);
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
function yo(e) {
  return e.includes("\\") ? e.replace(/\\X2\\((?:[0-9A-Fa-f]{4})*)\\X0\\/g, (t, n) => String.fromCharCode(...(n.match(/.{4}/g) ?? []).map((o) => parseInt(o, 16)))).replace(/\\X4\\((?:[0-9A-Fa-f]{8})*)\\X0\\/g, (t, n) => String.fromCodePoint(...(n.match(/.{8}/g) ?? []).map((o) => parseInt(o, 16)))).replace(/\\X\\([0-9A-Fa-f]{2})/g, (t, n) => String.fromCharCode(parseInt(n, 16))).replace(/\\S\\(.)/g, (t, n) => String.fromCharCode(n.charCodeAt(0) + 128)).replace(/\\\\/g, "\\") : e;
}
function xo(e) {
  const t = e.replace(/\/\*[\s\S]*?\*\//g, ""), n = t.search(/\bDATA\s*(\([^)]*\))?\s*;/);
  if (n < 0) throw new SyntaxError("no DATA section");
  const o = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map();
  let a = t.indexOf(";", n) + 1;
  const s = t.length;
  for (; a < s; ) {
    let i = a, f = !1;
    for (; i < s; i++) {
      const y = t.charCodeAt(i);
      if (y === 39) f = !f;
      else if (y === 59 && !f) break;
    }
    const l = t.slice(a, i).trim();
    if (a = i + 1, !l.startsWith("#")) {
      if (/^ENDSEC$/.test(l)) break;
      continue;
    }
    const u = /^#(\d+)\s*=\s*/.exec(l);
    if (!u) continue;
    const c = Number(u[1]), d = l.slice(u[0].length);
    if (d.startsWith("(")) {
      if (!/REPRESENTATION_RELATIONSHIP|REPRESENTATION\s*\(/.test(d)) continue;
      const y = new It(d);
      y.at = 1;
      const g = /* @__PURE__ */ new Map();
      for (; y.space(), !(d[y.at] === ")" || y.at >= d.length); ) {
        const h = /^[A-Za-z_][A-Za-z0-9_]*/.exec(d.slice(y.at, y.at + 200));
        if (!h) break;
        y.at += h[0].length, y.space(), g.set(h[0].toUpperCase(), y.list());
      }
      r.set(c, g);
      continue;
    }
    const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(d)?.[0].toUpperCase();
    if (!m || !mo.test(m)) continue;
    const x = new It(d);
    x.at = m.length, x.space(), o.set(c, { type: m, args: x.list() });
  }
  return { simple: o, complex: r };
}
var X = (e) => e instanceof hn ? e.id : void 0, Ie = (e) => typeof e == "string" && e.trim() ? e : void 0;
function wo(e) {
  const { simple: t, complex: n } = xo(e), o = (M) => M === void 0 ? void 0 : t.get(M), r = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Map(), s = (M, w) => {
    if (!Array.isArray(w)) return;
    const E = /* @__PURE__ */ new Set();
    for (const S of w) {
      const P = X(S);
      if (P === void 0) continue;
      E.add(P);
      const _ = a.get(P);
      _ ? _.push(M) : a.set(P, [M]);
    }
    r.set(M, E);
  };
  for (const [M, w] of t) w.type.endsWith("REPRESENTATION") && w.args.length >= 2 && s(M, w.args[1]);
  for (const [M, w] of n) for (const [E, S] of w) if (E.endsWith("REPRESENTATION") && S.length >= 2 && !r.has(M)) {
    const P = /* @__PURE__ */ new Set();
    for (const _ of Array.isArray(S[1]) ? S[1] : []) {
      const R = X(_);
      R !== void 0 && P.add(R);
    }
    r.set(M, P);
  }
  const i = (M) => {
    const w = o(M);
    if (!w || !w.type.includes("PRODUCT_DEFINITION") || w.type.includes("SHAPE")) return null;
    const E = o(X(w.args[2])), S = o(X(E?.args[2]));
    return S ? Ie(S.args[1]) ?? Ie(S.args[0]) ?? null : null;
  }, f = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Map();
  for (const [, M] of t) {
    if (M.type !== "SHAPE_DEFINITION_REPRESENTATION") continue;
    const w = o(X(M.args[0])), E = X(M.args[1]);
    if (!w || E === void 0) continue;
    const S = X(w.args[2]), P = o(S);
    if (!P || !P.type.includes("PRODUCT_DEFINITION") || P.type.includes("SHAPE")) continue;
    w.type === "PRODUCT_DEFINITION_SHAPE" && (f.set(S, E), u.set(E, S));
    const _ = i(S);
    _ && l.set(E, _);
  }
  for (let M = 0; M < 4; M++) {
    let w = !1;
    for (const [, E] of t) {
      if (!At.includes(E.type) || E.args.length < 4) continue;
      const S = X(E.args[2]), P = X(E.args[3]);
      if (!(S === void 0 || P === void 0))
        for (const [_, R] of [[S, P], [P, S]]) !l.has(_) && l.has(R) && (l.set(_, l.get(R)), w = !0);
    }
    if (!w) break;
  }
  const c = /* @__PURE__ */ new Map();
  for (const [, M] of t) {
    if (M.type !== "CONTEXT_DEPENDENT_SHAPE_REPRESENTATION") continue;
    const w = X(M.args[0]), E = o(X(M.args[1])), S = o(X(E?.args[2]));
    w !== void 0 && S && (S.type.includes("ASSEMBLY_USAGE_OCCURRENCE") || S.type === "PRODUCT_DEFINITION_USAGE") && c.set(w, S);
  }
  const d = /* @__PURE__ */ new Map(), m = (M, w, E) => {
    const S = d.get(M);
    S ? S.push([w, E]) : d.set(M, [[w, E]]);
  };
  for (const [M, w] of n) {
    const E = w.get("REPRESENTATION_RELATIONSHIP"), S = w.get("REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION");
    if (!E || !S) continue;
    const P = X(E[2]), _ = X(E[3]);
    if (P === void 0 || _ === void 0) continue;
    const R = o(X(S[0]));
    if (R && R.type !== "ITEM_DEFINED_TRANSFORMATION") continue;
    let D = P, C = _;
    const L = c.get(M);
    if (L) {
      const B = X(L.args[3]), z = X(L.args[4]);
      (B !== void 0 && f.get(B) === P || z !== void 0 && f.get(z) === _) && ([D, C] = [_, P]);
    }
    const U = L ? { product: i(X(L.args[4])) ?? l.get(D) ?? null, instance: Ie(L.args[1]) ?? Ie(L.args[0]) ?? null } : { product: l.get(D) ?? null, instance: null };
    m(D, C, U);
  }
  const x = new Set(f.values());
  for (const [M, w] of t)
    if (At.includes(w.type) && w.args.length >= 4) {
      const E = X(w.args[2]), S = X(w.args[3]);
      if (E === void 0 || S === void 0) continue;
      x.has(E) && !x.has(S) ? m(S, E, null) : x.has(S) && !x.has(E) ? m(E, S, null) : m(S, E, null);
    } else if (w.type === "MAPPED_ITEM") {
      const E = o(X(w.args[1])), S = X(E?.args[1]);
      if (S === void 0) continue;
      for (const [P, _] of r) _.has(M) && m(S, P, { product: l.get(S) ?? null, instance: Ie(w.args[0]) ?? null });
    }
  const y = /* @__PURE__ */ new Map(), g = (M, w = 0) => {
    const E = y.get(M);
    if (E) return E;
    const S = d.get(M);
    if (w > 32 || !S) return [[{ product: l.get(M) ?? null, instance: null }]];
    const P = [];
    for (const [R, D] of S) for (const C of g(R, w + 1)) P.push([...C, D]);
    const _ = P.length ? P : [[{ product: l.get(M) ?? null, instance: null }]];
    return y.set(M, _), _;
  }, h = /* @__PURE__ */ new Map(), p = (M, w = 0) => {
    if (!h.has(M)) {
      h.set(M, !1);
      let E = x.has(M);
      if (!E && w < 32) {
        for (const [S] of d.get(M) ?? []) if (p(S, w + 1)) {
          E = !0;
          break;
        }
      }
      h.set(M, E);
    }
    return h.get(M);
  }, v = [], T = [], b = [];
  let A = !1;
  for (const [M, w] of t) {
    if (!go.has(w.type)) continue;
    const E = a.get(M) ?? [], S = E.filter((L) => p(L)), P = S.length ? S : E;
    let _ = "";
    for (const L of P) {
      const U = l.get(L);
      if (U !== void 0) {
        _ = U;
        break;
      }
    }
    const R = Ie(w.args[0]) ?? (_ || null), D = /* @__PURE__ */ new Set(), C = [];
    for (const L of P) for (const U of g(L)) {
      const B = U.filter((ae) => ae !== null), z = JSON.stringify(B);
      D.has(z) || (D.add(z), C.push(B));
    }
    C.length || C.push([{ product: _ || null, instance: null }]);
    for (const L of C)
      L.length > 1 && (A = !0), v.push(L), T.push(R), b.push(M);
  }
  return { bodies: v, names: T, solids: b, assembly: A };
}
function vo(e) {
  const t = e.map((r) => [...r]), n = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((a) => r === a ? 1 : 0));
  for (let r = 0; r < 100; r++) {
    let a = 0;
    for (let s = 0; s < 4; s++) for (let i = s + 1; i < 4; i++) a += Math.abs(t[s][i]);
    if (a < 1e-300) break;
    for (let s = 0; s < 4; s++) for (let i = s + 1; i < 4; i++) {
      if (Math.abs(t[s][i]) < 1e-300) continue;
      const f = (t[i][i] - t[s][s]) / (2 * t[s][i]), l = Math.sign(f || 1) / (Math.abs(f) + Math.sqrt(f * f + 1)), u = 1 / Math.sqrt(l * l + 1), c = l * u;
      for (let d = 0; d < 4; d++) {
        const m = t[d][s], x = t[d][i];
        t[d][s] = u * m - c * x, t[d][i] = c * m + u * x;
      }
      for (let d = 0; d < 4; d++) {
        const m = t[s][d], x = t[i][d];
        t[s][d] = u * m - c * x, t[i][d] = c * m + u * x;
      }
      for (let d = 0; d < 4; d++) {
        const m = n[d][s], x = n[d][i];
        n[d][s] = u * m - c * x, n[d][i] = c * m + u * x;
      }
    }
  }
  let o = 0;
  for (let r = 1; r < 4; r++) t[r][r] > t[o][o] && (o = r);
  return [n[0][o], n[1][o], n[2][o], n[3][o]];
}
function Mo(e, t) {
  const n = e.length, o = [0, 0, 0], r = [0, 0, 0];
  for (let M = 0; M < n; M++) for (let w = 0; w < 3; w++)
    o[w] += e[M][w] / n, r[w] += t[M][w] / n;
  const a = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let M = 0; M < n; M++) for (let w = 0; w < 3; w++) for (let E = 0; E < 3; E++) a[w][E] += (e[M][w] - o[w]) * (t[M][E] - r[E]);
  const [[s, i, f], [l, u, c], [d, m, x]] = a, y = vo([
    [s + u + x, c - m, d - f, i - l],
    [c - m, s - u - x, i + l, d + f],
    [d - f, i + l, -s + u - x, c + m],
    [i - l, d + f, c + m, -s - u + x]
  ]), g = Math.hypot(...y), [h, p, v, T] = y.map((M) => M / g), b = [
    [1 - 2 * (v * v + T * T), 2 * (p * v - h * T), 2 * (p * T + h * v)],
    [2 * (p * v + h * T), 1 - 2 * (p * p + T * T), 2 * (v * T - h * p)],
    [2 * (p * T - h * v), 2 * (v * T + h * p), 1 - 2 * (p * p + v * v)]
  ], A = pn(b, o);
  return { rotation: b, translation: [r[0] - A[0], r[1] - A[1], r[2] - A[2]] };
}
var pn = (e, t) => [
  e[0][0] * t[0] + e[0][1] * t[1] + e[0][2] * t[2],
  e[1][0] * t[0] + e[1][1] * t[1] + e[1][2] * t[2],
  e[2][0] * t[0] + e[2][1] * t[1] + e[2][2] * t[2]
], Pt = (e, t) => {
  const n = pn(e.rotation, t);
  return [n[0] + e.translation[0], n[1] + e.translation[1], n[2] + e.translation[2]];
};
function Eo(e, t) {
  if (e.length < 3) return !1;
  const n = e[0];
  let o = n, r = 0;
  for (const s of e) {
    const i = Math.hypot(s[0] - n[0], s[1] - n[1], s[2] - n[2]);
    i > r && (r = i, o = s);
  }
  if (r < 1e-6 * t) return !1;
  const a = [o[0] - n[0], o[1] - n[1], o[2] - n[2]];
  for (const s of e) {
    const i = [s[0] - n[0], s[1] - n[1], s[2] - n[2]], f = [a[1] * i[2] - a[2] * i[1], a[2] * i[0] - a[0] * i[2], a[0] * i[1] - a[1] * i[0]];
    if (Math.hypot(f[0], f[1], f[2]) / r > 1e-6 * t) return !0;
  }
  return !1;
}
function bo(e, t, n = 1e-6) {
  if (e.faces !== t.faces || e.edges !== t.edges || e.vertices.length !== t.vertices.length || Math.abs(e.volume - t.volume) > n * Math.max(Math.abs(e.volume), 1)) return null;
  let o = 0;
  for (const c of [...e.vertices, ...t.vertices]) o = Math.max(o, Math.abs(c[0]), Math.abs(c[1]), Math.abs(c[2]));
  o = Math.max(1, o);
  const r = [...e.vertices, e.centroid], a = [...t.vertices, t.centroid];
  if (!Eo(r, o)) return null;
  const s = Mo(r, a), i = n * o, f = (c, d) => Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]);
  if (e.vertices.some((c, d) => f(Pt(s, c), t.vertices[d]) > i) || f(Pt(s, e.centroid), t.centroid) > i) return null;
  const l = s.rotation;
  let u = 0;
  for (const c of e.inertia) for (const d of c) u = Math.max(u, Math.abs(d));
  for (let c = 0; c < 3; c++) for (let d = 0; d < 3; d++) {
    let m = 0;
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) m += l[c][x] * e.inertia[x][y] * l[d][y];
    if (Math.abs(m - t.inertia[c][d]) > 1e-5 * Math.max(u, 1e-12)) return null;
  }
  return s;
}
var O = (e) => {
  throw new I("invalid-input", e);
};
function H(e, ...t) {
  for (const n of t) (typeof n != "number" || !Number.isFinite(n)) && O(`${e} must be finite numbers (got ${String(n)}).`);
}
function K(e, ...t) {
  H(e, ...t);
  for (const n of t) n > 0 || O(`${e} must be positive (got ${n}).`);
}
function Ke(e, t) {
  if (!Array.isArray(t) || t.length !== 3) return O(`${e} must be a 3-vector.`);
  H(e, ...t);
  const n = Math.hypot(t[0], t[1], t[2]);
  return n > 1e-12 || O(`${e} must be a non-zero vector.`), [t[0] / n, t[1] / n, t[2] / n];
}
function So(e) {
  const t = e.map((o) => [...o]), n = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let o = 0; o < 64 && !(Math.abs(t[0][1]) + Math.abs(t[0][2]) + Math.abs(t[1][2]) < 1e-30); o++)
    for (const [a, s] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(t[a][s]) < 1e-300) continue;
      const i = (t[s][s] - t[a][a]) / (2 * t[a][s]), f = Math.sign(i || 1) / (Math.abs(i) + Math.sqrt(i * i + 1)), l = 1 / Math.sqrt(f * f + 1), u = f * l;
      for (let c = 0; c < 3; c++) {
        const d = t[c][a], m = t[c][s];
        t[c][a] = l * d - u * m, t[c][s] = u * d + l * m;
      }
      for (let c = 0; c < 3; c++) {
        const d = t[a][c], m = t[s][c];
        t[a][c] = l * d - u * m, t[s][c] = u * d + l * m;
      }
      for (let c = 0; c < 3; c++) {
        const d = n[c][a], m = n[c][s];
        n[c][a] = l * d - u * m, n[c][s] = u * d + l * m;
      }
    }
  return { values: [t[0][0], t[1][1], t[2][2]], vectors: [0, 1, 2].map((o) => [n[0][o], n[1][o], n[2][o]]) };
}
function To(e, t) {
  const n = new Float64Array(e.length);
  for (let o = 0; o < t.length; o += 3) {
    const r = t[o] * 3, a = t[o + 1] * 3, s = t[o + 2] * 3, i = e[a] - e[r], f = e[a + 1] - e[r + 1], l = e[a + 2] - e[r + 2], u = e[s] - e[r], c = e[s + 1] - e[r + 1], d = e[s + 2] - e[r + 2], m = f * d - l * c, x = l * u - i * d, y = i * c - f * u;
    for (const g of [r, a, s])
      n[g] += m, n[g + 1] += x, n[g + 2] += y;
  }
  for (let o = 0; o < n.length; o += 3) {
    const r = Math.hypot(n[o], n[o + 1], n[o + 2]);
    r > 0 && (n[o] /= r, n[o + 1] /= r, n[o + 2] /= r);
  }
  return n;
}
var me = (e) => ({ part: e, dispose: () => e.dispose() }), Y = (e, t, n) => ({ sketch: e, outline: t, polygon: n, dispose: () => {
  e.dispose(), t?.dispose();
} }), F = (e) => e?.part ?? O("Not a solid of this kernel."), k = (e) => e?.sketch ?? O("Not a profile of this kernel."), Je = (e) => e?.outline, Nt = (e) => e?.polygon, oe = (e) => [e[0], e[1], e[2]];
function $(e, t) {
  try {
    return t();
  } catch (n) {
    if (n instanceof I) throw n;
    const o = n instanceof Error ? n.message : String(n);
    throw new I("kernel-failure", `SMLib ${e} failed: ${o}`, { cause: n });
  }
}
function Ao(e) {
  return { sm: e, solid: (o, r) => {
    if (!(r instanceof e.Part)) throw new I("kernel-failure", `SMLib ${o} did not produce a solid (got ${r?.constructor?.name ?? typeof r}).`);
    return me(r);
  }, face: (o, r) => {
    const { faceNormal: a, outermost: s } = Array.isArray(r) ? { faceNormal: r, outermost: !1 } : r, i = Ke("Face normal", a), f = (u) => {
      const c = u.center();
      return c.x * i[0] + c.y * i[1] + c.z * i[2];
    }, l = [...o.faces()].filter((u) => {
      if (!u.isPlanar) return !1;
      const c = u.normalAt();
      return c.x * i[0] + c.y * i[1] + c.z * i[2] > 1 - 1e-9;
    });
    return s && l.length ? l.sort((u, c) => f(c) - f(u))[0] : (l.length !== 1 && O(`Expected exactly one planar face with outward normal [${i.join(", ")}], found ${l.length}.`), l[0]);
  } };
}
var Le = 1e-7, _t = 0.1, G = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], Z = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], V = (e, t) => [e[0] * t, e[1] * t, e[2] * t], j = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], mn = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], qe = (e) => Math.sqrt(j(e, e)), te = (e, t) => qe(G(e, t)), xt = (e) => V(e, 1 / qe(e));
function Io(e, t, n, o) {
  const r = G(e, t), a = Math.cos(o), s = Math.sin(o);
  return Z(t, Z(Z(V(r, a), V(mn(n, r), s)), V(n, j(n, r) * (1 - a))));
}
function gn(e) {
  let t = 0, n = [0, 0, 0], o = [0, 0, 0];
  for (let r = 0; r < e.length; r++) {
    const a = e[r], s = e[(r + 1) % e.length], i = te(a, s);
    t += i, n = Z(n, V(Z(a, s), i / 2)), o = Z(o, [(a[1] - s[1]) * (a[2] + s[2]), (a[2] - s[2]) * (a[0] + s[0]), (a[0] - s[0]) * (a[1] + s[1])]);
  }
  return { pos: V(n, 1 / t), axis: xt(o) };
}
function $t(e, t, n) {
  let o = Z(e, G(n.pos, t.pos)), r = t.axis, a = n.axis;
  const s = Math.acos(Math.max(-1, Math.min(1, j(r, a))));
  if (s <= 1e-4 || s >= Math.PI - 1e-4) return o;
  const i = G(n.pos, t.pos);
  j(i, r) < -1e-7 && (r = V(r, -1)), j(i, a) < 1e-7 && (a = V(a, -1));
  const f = mn(r, a), l = Z(V(a, j(i, r)), V(r, -j(i, a))), u = j(l, r), c = j(l, a), d = u * c > 0 && Math.abs(u) > 1e-4 && Math.abs(c) > 1e-4 ? -1 : 1, m = Math.acos(Math.max(-1, Math.min(1, j(r, a) / (qe(r) * qe(a)))));
  return o = Io(o, n.pos, xt(f), m * d), o;
}
function Po(e, t, n, o) {
  const r = G(t, e), a = G(o, n), s = G(e, n), i = j(r, r), f = j(r, a), l = j(a, a), u = j(r, s), c = j(a, s), d = i * l - f * f;
  if (!(d <= 1e-24 * i * l))
    return { s: (f * c - l * u) / d, t: (i * c - f * u) / d };
}
function Ot(e, t, n) {
  const o = G(n, t);
  return j(G(e, t), o) / j(o, o);
}
function No(e, t, n) {
  const o = [1 / 0, 1 / 0, 1 / 0], r = [-1 / 0, -1 / 0, -1 / 0];
  for (const { p: c } of e) for (let d = 0; d < 3; d++)
    o[d] = Math.min(o[d], c[d]), r[d] = Math.max(r[d], c[d]);
  const a = Math.hypot(r[0] - o[0], r[1] - o[1], r[2] - o[2]), s = Z(t, V(xt(G(n, t)), a)), i = [], f = (c) => c > 0 && c < 1;
  for (const c of e) for (const d of [t, s]) i.push({ vertex: c, p: c.p, d: te(d, c.p) });
  for (let c = 0; c < e.length; c++) {
    const d = e[c].p, m = e[(c + 1) % e.length].p;
    for (const x of [t, s]) {
      const y = Ot(x, d, m);
      if (f(y)) {
        const g = Z(d, V(G(m, d), y));
        i.push({ edge: c, t: y, p: g, d: te(x, g) });
      }
    }
  }
  for (const c of e) {
    const d = Ot(c.p, t, s);
    f(d) && i.push({ vertex: c, p: c.p, d: te(c.p, Z(t, V(G(s, t), d))) });
  }
  for (let c = 0; c < e.length; c++) {
    const d = e[c].p, m = e[(c + 1) % e.length].p, x = Po(t, s, d, m);
    if (!x || !f(x.s) || !f(x.t)) continue;
    const y = Z(d, V(G(m, d), x.t));
    i.push({ edge: c, t: x.t, p: y, d: te(y, Z(t, V(G(s, t), x.s))) });
  }
  if (!i.length) return;
  const l = Math.min(...i.map((c) => c.d));
  let u;
  for (const c of i) c.d <= l + Le && (!u || te(n, c.p) < te(n, u.p)) && (u = c);
  return u;
}
function Rt(e, t, n, o, r) {
  const a = No(e, t, n);
  if (!a) return;
  if (a.vertex) return a.vertex;
  const s = a.edge, i = e[s], f = e[(s + 1) % e.length], l = a.t;
  let u;
  if (l < _t ? u = i : 1 - l < _t && (u = f), u && !o(u)) return u;
  const c = te(i.p, f.p);
  if (l * c < Le || (1 - l) * c < Le) return u;
  const d = { id: r(), p: a.p };
  return e.splice(s + 1, 0, d), d;
}
function _o(e, t = "authored") {
  const n = e.length;
  if (n < 2) return e.map((g) => [...g]);
  if (e.every((g) => g.length === e[0].length)) return t === "closest" ? $o(e) : e.map((g) => [...g]);
  let o = 0;
  const r = () => o++, a = e.map((g) => g.map((h) => ({ id: r(), p: h }))), s = e.map(gn), i = e.reduce((g, h) => g + h.length, 0), f = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Set();
  for (let g = n - 1; g > 0; g--) {
    const h = [...a[g]];
    if (h.length > i) return;
    for (const p of h) {
      const v = $t(p.p, s[g], s[g - 1]);
      if (te(v, s[g - 1].pos) <= Le) continue;
      const T = Rt(a[g - 1], s[g - 1].pos, v, (b) => l.has(b.id), r);
      if (!T) return;
      f.set(p.id, T.id), l.add(T.id);
    }
  }
  const u = /* @__PURE__ */ new Map();
  for (const [g, h] of f) u.has(h) || u.set(h, g);
  const c = /* @__PURE__ */ new Map(), d = /* @__PURE__ */ new Map();
  for (const g of a[0]) {
    const h = [g.id];
    d.set(g.id, g.id);
    let p = g.id;
    for (; h.length < n && u.has(p) && (p = u.get(p), p !== g.id); )
      h.push(p), d.set(p, g.id);
    c.set(g.id, h);
  }
  const m = a[0].length;
  for (let g = 0; g < n - 1; g++) {
    const h = [...a[g]];
    if (h.length > i || h.length > m) return;
    for (const p of h) {
      const v = d.get(p.id);
      if (v === void 0) return;
      const T = c.get(v), b = new Set(a[g + 1].map((w) => w.id));
      if (T.some((w) => b.has(w))) continue;
      const A = $t(p.p, s[g], s[g + 1]);
      if (te(A, s[g + 1].pos) <= Le) continue;
      const M = Rt(a[g + 1], s[g + 1].pos, A, (w) => d.has(w.id), r);
      if (!M) return;
      T.push(M.id), d.set(M.id, v);
    }
  }
  const x = a[0], y = [x.map((g) => g.p)];
  for (let g = 1; g < n; g++) {
    const h = a[g];
    if (h.length !== x.length) return;
    const p = c.get(x[0].id)?.[g], v = c.get(x[1].id)?.[g], T = h.findIndex((w) => w.id === p), b = h.findIndex((w) => w.id === v);
    if (T < 0 || b < 0) return;
    const A = h.length, M = (T + 1) % A === b ? 1 : (b + 1) % A === T ? -1 : 0;
    if (!M) return;
    y.push(Array.from({ length: A }, (w, E) => h[((T + M * E) % A + A) % A].p));
  }
  return y;
}
function $o(e) {
  return xn(e).map((t, n) => yn(e[n], t));
}
var yn = (e, { start: t, forward: n }) => Array.from({ length: e.length }, (o, r) => e[n ? (t + r) % e.length : ((t - r) % e.length + e.length) % e.length]);
function xn(e, t = e.map(gn)) {
  const n = t[0], o = [{ start: 0, forward: !0 }];
  let r = e[0], a = n.pos;
  for (let s = 1; s < e.length; s++) {
    const i = e[s], f = i.length;
    let l = t[s].pos;
    const u = G(l, a);
    l = G(l, V(n.axis, j(u, n.axis)));
    const c = G(a, l);
    let d = 1 / 0, m = 0, x = !0;
    const y = (h) => {
      let p = 0;
      for (let v = 0; v < f; v++) p += te(r[v], Z(i[h(v)], c));
      return p;
    };
    for (let h = 0; h < f; h++) {
      const p = y((T) => (h + T) % f);
      p < d && (d = p, m = h, x = !0);
      const v = y((T) => ((h - T) % f + f) % f);
      v < d && (d = v, m = h, x = !1);
    }
    const g = { start: m, forward: x };
    o.push(g), r = yn(i, g), a = l;
  }
  return o;
}
var wt = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], ft = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], se = (e) => [e.x, e.y, e.z], Be = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return t > 1e-15 ? [e[0] / t, e[1] / t, e[2] / t] : null;
}, ue = (e, ...t) => {
  const n = [e[0], e[1], e[2]];
  for (const [o, r] of t)
    n[0] += o * r[0], n[1] += o * r[1], n[2] += o * r[2];
  return n;
};
function Oo(e) {
  const t = e.bbox(), n = Math.max(1, t.diagonal), o = 1e-7 * n, r = { min: [1 / 0, 1 / 0, 1 / 0], max: [-1 / 0, -1 / 0, -1 / 0], tol: o };
  for (const a of e.vertices()) re(r, [a.x, a.y, a.z]);
  for (const a of e.edges({ seams: !0 })) Ro(a, r);
  for (const a of e.faces()) Fo(a, r);
  return Number.isFinite(r.min[0]) ? { min: r.min, max: r.max } : { min: [t.min.x, t.min.y, t.min.z], max: [t.max.x, t.max.y, t.max.z] };
}
function re(e, t) {
  for (let n = 0; n < 3; n++)
    t[n] < e.min[n] && (e.min[n] = t[n]), t[n] > e.max[n] && (e.max[n] = t[n]);
}
var ke = (e, t) => t.some((n, o) => n < e.min[o] - e.tol || n > e.max[o] + e.tol), wn = (e, t) => t.some((n) => ke(e, [n.x, n.y, n.z]));
function Ro(e, t) {
  re(t, se(e.start)), re(t, se(e.end));
  const n = e.geomType;
  if (n === "line" || n === "circle" && Co(e, t)) return;
  let o = null;
  try {
    if (o = e.nurbs(), !wn(t, o.points)) return;
  } catch {
  }
  Ct(n === "bspline" && o ? zo(o) : { t0: 0, t1: 1, spans: 1, at: (r) => se(e.pointAt(r)) }, t);
}
function Co(e, t) {
  const n = se(e.arcCenter), o = Be(se(e.normal)), r = e.radius;
  if (!o) return !1;
  for (const a of wt) {
    const s = Be(ue(a, [-ft(a, o), o]));
    if (s)
      for (const i of [1, -1]) {
        const f = ue(n, [i * r, s]);
        ke(t, f) && (e.isClosed || e.distanceTo(f) <= t.tol) && re(t, f);
      }
  }
  return !0;
}
function Ct(e, t) {
  const n = Math.min(1024, Math.max(64, 8 * e.spans)), o = (e.t1 - e.t0) / n, r = [], a = (s) => s === n ? e.t1 : e.t0 + s * o;
  for (let s = 0; s <= n; s++) {
    const i = e.at(a(s));
    r.push(i), re(t, i);
  }
  for (let s = 0; s < 3; s++) for (const i of [1, -1]) {
    let f = 0;
    for (let u = 1; u <= n; u++) i * r[u][s] > i * r[f][s] && (f = u);
    Do((u) => {
      const c = e.at(u);
      return re(t, c), i * c[s];
    }, a(Math.max(0, f - 1)), a(Math.min(n, f + 1)));
  }
}
function Do(e, t, n) {
  const o = (Math.sqrt(5) - 1) / 2, r = 1e-12 * Math.max(1, Math.abs(t), Math.abs(n));
  let a = n - o * (n - t), s = t + o * (n - t), i = e(a), f = e(s);
  for (let l = 0; l < 60 && n - t > r; l++)
    i < f ? (t = a, a = s, i = f, s = t + o * (n - t), f = e(s)) : (n = s, s = a, f = i, a = n - o * (n - t), i = e(a));
}
function zo(e) {
  const t = e.degree, n = e.knots, o = e.points.length - 1, r = e.weights, a = e.points.map((c, d) => {
    const m = r ? r[d] : 1;
    return [c.x * m, c.y * m, c.z * m, m];
  }), s = n[t], i = n[o + 1];
  let f = 0;
  for (let c = t; c <= o; c++) n[c + 1] > n[c] && f++;
  const l = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]), u = (c) => {
    c = Math.min(i, Math.max(s, c));
    let d = t;
    for (; d < o && n[d + 1] <= c; ) d++;
    for (let x = 0; x <= t; x++) for (let y = 0; y < 4; y++) l[x][y] = a[x + d - t][y];
    for (let x = 1; x <= t; x++) for (let y = t; y >= x; y--) {
      const g = n[y + d - t], h = n[y + 1 + d - x] - g, p = h > 0 ? (c - g) / h : 0;
      for (let v = 0; v < 4; v++) l[y][v] = (1 - p) * l[y - 1][v] + p * l[y][v];
    }
    const m = l[t];
    return [m[0] / m[3], m[1] / m[3], m[2] / m[3]];
  };
  return { t0: s, t1: i, spans: Math.max(1, f), at: u };
}
function Fo(e, t) {
  const n = e.geomType;
  if (n === "plane" || n === "cylinder" || n === "cone" || n === "extrusion") return;
  const o = (r) => ke(t, r) && e.distanceTo(r) <= t.tol;
  if (n === "sphere") return Lo(e, t, o);
  if (!(n === "torus" && Bo(e, t, o)) && !e.isPlanar) {
    try {
      const r = e.nurbs();
      if (r.degrees[0] === 1 || r.degrees[1] === 1 || !wn(t, r.points.flat())) return;
    } catch {
    }
    Xo(e, t);
  }
}
function Lo(e, t, n) {
  const o = se(e.axis.origin), r = e.radius;
  for (const a of wt) for (const s of [1, -1]) {
    const i = ue(o, [s * r, a]);
    n(i) && re(t, i);
  }
}
function Bo(e, t, n) {
  const o = e.axis, r = se(o.origin), a = Be(se(o.direction)), s = e.majorRadius, i = e.radius;
  if (!a) return !1;
  for (const f of wt) {
    const l = Be(ue(f, [-ft(f, a), a]));
    if (l && Math.abs(ft(f, a)) < 1 - 1e-12)
      for (const u of [1, -1]) for (const c of [1, -1]) {
        const d = ue(r, [u * s, l], [c * i, f]);
        n(d) && re(t, d);
      }
    else Uo(r, a, s, i, t, n);
  }
  return !0;
}
function Uo(e, t, n, o, r, a) {
  const s = Be(Math.abs(t[0]) < 0.9 ? ue([1, 0, 0], [-t[0], t]) : ue([0, 1, 0], [-t[1], t])), i = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
  for (const f of [1, -1])
    if (ke(r, ue(e, [f * o, t])))
      for (let l = 0; l < 72; l++) {
        const u = 2 * Math.PI * l / 72, c = ue(e, [n * Math.cos(u), s], [n * Math.sin(u), i], [f * o, t]);
        if (a(c)) {
          re(r, c);
          break;
        }
      }
}
function Xo(e, t) {
  const o = [];
  for (let r = 0; r <= 24; r++) for (let a = 0; a <= 24; a++) o.push({ u: r / 24, v: a / 24, p: se(e.positionAt(r / 24, a / 24)) });
  for (let r = 0; r < 3; r++) for (const a of [1, -1]) {
    const i = o.filter((l) => ke(t, l.p)).sort((l, u) => a * u.p[r] - a * l.p[r]).find((l) => e.distanceTo(l.p) <= t.tol);
    if (!i) continue;
    re(t, i.p);
    const f = ko(e, i, r, a, 1 / 24);
    e.distanceTo(f) <= t.tol && re(t, f);
  }
}
function ko(e, t, n, o, r) {
  let { u: a, v: s } = t, i = o * t.p[n], f = t.p;
  for (let l = r; l > 1e-9; l /= 2)
    for (let u = !0, c = 0; u && c < 64; c++) {
      u = !1;
      for (const [d, m] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = Math.min(1, Math.max(0, a + d * l)), y = Math.min(1, Math.max(0, s + m * l)), g = se(e.positionAt(x, y));
        o * g[n] > i && (a = x, s = y, i = o * g[n], f = g, u = !0);
      }
    }
  return f;
}
var Dt = 1024, pe = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], Q = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], et = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
function vn(e) {
  const n = 1e-9 * Math.max(1, ...e.flatMap((a) => a.map(Math.abs))), o = Ho(e, n);
  if (o.length > Dt) throw new I("unsupported", `Hull of ${o.length} distinct vertices exceeds the exact hull budget (${Dt}).`);
  if (o.length < 4) throw new I("invalid-input", "A hull needs at least four non-coplanar points.");
  const r = jo(o, n);
  return Wo(o, r, Math.min(n, 1e-9));
}
function Ho(e, t) {
  const n = Math.max(t * 4, 1e-300), o = /* @__PURE__ */ new Map(), r = [];
  for (const a of e) {
    const s = a.map((l) => Math.floor(l / n));
    let i = !1;
    for (let l = -1; l <= 1 && !i; l++) for (let u = -1; u <= 1 && !i; u++) for (let c = -1; c <= 1 && !i; c++)
      for (const d of o.get(`${s[0] + l},${s[1] + u},${s[2] + c}`) ?? []) if (Math.hypot(...pe(a, d)) <= t) {
        i = !0;
        break;
      }
    if (i) continue;
    const f = s.join(",");
    (o.get(f) ?? o.set(f, []).get(f)).push(a), r.push(a);
  }
  return r;
}
function zt(e, t, n, o) {
  const r = et(pe(e[n], e[t]), pe(e[o], e[t])), a = Math.hypot(...r), s = a > 0 ? [r[0] / a, r[1] / a, r[2] / a] : [0, 0, 0], i = [(e[t][0] + e[n][0] + e[o][0]) / 3, (e[t][1] + e[n][1] + e[o][1]) / 3, (e[t][2] + e[n][2] + e[o][2]) / 3];
  return { v: [t, n, o], n: s, d: Q(s, i), area: a / 2, alive: !0 };
}
function jo(e, t) {
  const n = e.length;
  let o = 0;
  for (let h = 1; h < n; h++) e[h][0] < e[o][0] && (o = h);
  let r = -1, a = -1;
  for (let h = 0; h < n; h++) {
    const p = Math.hypot(...pe(e[h], e[o]));
    p > a && (a = p, r = h);
  }
  let s = -1;
  a = -1;
  const i = pe(e[r], e[o]);
  for (let h = 0; h < n; h++) {
    const p = Math.hypot(...et(i, pe(e[h], e[o])));
    p > a && (a = p, s = h);
  }
  if (!(a > t * Math.hypot(...i))) throw new I("invalid-input", "The hull is flat (all points collinear).");
  const f = zt(e, o, r, s);
  let l = -1;
  a = -1;
  for (let h = 0; h < n; h++) {
    const p = Math.abs(Q(f.n, e[h]) - f.d);
    p > a && (a = p, l = h);
  }
  if (!(a > t)) throw new I("invalid-input", "The hull is flat (all points coplanar).");
  const u = [], c = /* @__PURE__ */ new Map(), d = (h, p, v) => {
    const T = zt(e, h, p, v), b = u.length;
    return u.push(T), c.set(h * n + p, b), c.set(p * n + v, b), c.set(v * n + h, b), b;
  }, m = (h) => {
    const p = u[h];
    p.alive = !1;
    const [v, T, b] = p.v;
    for (const A of [v * n + T, T * n + b, b * n + v]) c.get(A) === h && c.delete(A);
  };
  Q(f.n, e[l]) - f.d > 0 ? (d(o, s, r), d(o, r, l), d(r, s, l), d(s, o, l)) : (d(o, r, s), d(o, l, r), d(r, l, s), d(s, l, o));
  const x = /* @__PURE__ */ new Set([o, r, s, l]), y = e.reduce((h, p) => [h[0] + p[0] / n, h[1] + p[1] / n, h[2] + p[2] / n], [0, 0, 0]), g = [...e.keys()].filter((h) => !x.has(h)).sort((h, p) => Math.hypot(...pe(e[p], y)) - Math.hypot(...pe(e[h], y)));
  for (const h of g) {
    const p = e[h];
    let v = -1, T = t;
    for (let w = 0; w < u.length; w++) {
      const E = u[w];
      if (!E.alive) continue;
      const S = Q(E.n, p) - E.d;
      S > T && (T = S, v = w);
    }
    if (v < 0) continue;
    const b = /* @__PURE__ */ new Set([v]), A = [v];
    for (; A.length; ) {
      const w = A.pop(), [E, S, P] = u[w].v;
      for (const [_, R] of [[E, S], [S, P], [P, E]]) {
        const D = c.get(R * n + _);
        D === void 0 || b.has(D) || Q(u[D].n, p) - u[D].d > t && (b.add(D), A.push(D));
      }
    }
    const M = [];
    for (const w of b) {
      const [E, S, P] = u[w].v;
      for (const [_, R] of [[E, S], [S, P], [P, E]]) {
        const D = c.get(R * n + _);
        (D === void 0 || !b.has(D)) && M.push([_, R]);
      }
    }
    for (const w of b) m(w);
    for (const [w, E] of M) d(w, E, h);
  }
  return u.filter((h) => h.alive);
}
function Wo(e, t, n) {
  const o = e.length, r = /* @__PURE__ */ new Map();
  t.forEach((d, m) => {
    const [x, y, g] = d.v;
    r.set(x * o + y, m), r.set(y * o + g, m), r.set(g * o + x, m);
  });
  const a = new Array(t.length).fill(-1), s = [], i = [...t.keys()].sort((d, m) => t[m].area - t[d].area);
  for (const d of i) {
    if (a[d] >= 0) continue;
    const { n: m, d: x } = t[d], y = s.length, g = [d];
    a[d] = y;
    for (let p = 0; p < g.length; p++) {
      const [v, T, b] = t[g[p]].v;
      for (const [A, M] of [[v, T], [T, b], [b, v]]) {
        const w = r.get(M * o + A);
        if (w === void 0 || a[w] >= 0) continue;
        const E = t[w];
        Q(E.n, m) < 1 - 1e-6 || E.v.some((S) => Math.abs(Q(m, e[S]) - x) > n) || (a[w] = y, g.push(w));
      }
    }
    const h = g.length > 1 ? Go(g.map((p) => t[p].v), o) : t[d].v.slice();
    if (h) s.push(h);
    else {
      a[d] = y, s.push(t[d].v.slice());
      for (const p of g.slice(1))
        a[p] = s.length, s.push(t[p].v.slice());
    }
  }
  const f = /* @__PURE__ */ new Map();
  for (const d of s) for (const m of d) f.set(m, (f.get(m) ?? 0) + 1);
  const l = s.map((d) => {
    const m = d.filter((x) => (f.get(x) ?? 0) > 2);
    return m.length >= 3 ? m : d;
  }), u = [...new Set(l.flat())].sort((d, m) => d - m), c = new Map(u.map((d, m) => [d, m]));
  return { points: u.map((d) => e[d]), faces: l.map((d) => d.map((m) => c.get(m))) };
}
function Go(e, t) {
  const n = /* @__PURE__ */ new Set();
  for (const [s, i, f] of e) for (const [l, u] of [[s, i], [i, f], [f, s]]) n.add(l * t + u);
  const o = /* @__PURE__ */ new Map();
  for (const s of n) {
    const i = Math.floor(s / t), f = s % t;
    if (!n.has(f * t + i)) {
      if (o.has(i)) return null;
      o.set(i, f);
    }
  }
  const r = o.keys().next().value, a = [r];
  for (let s = o.get(r); s !== r; s = o.get(s)) {
    if (s === void 0 || a.length > o.size) return null;
    a.push(s);
  }
  return a.length === o.size ? a : null;
}
function Vo(e, t, n = 1e-9) {
  const o = [];
  for (const r of t) {
    const a = Yo(e, r);
    if (r.length === 3 || !a) {
      o.push([...r]);
      continue;
    }
    const s = r.reduce((i, f) => i + Q(a, e[f]), 0) / r.length;
    if (r.every((i) => Math.abs(Q(a, e[i]) - s) <= n)) {
      o.push([...r]);
      continue;
    }
    o.push(...Ko(e, r, a));
  }
  return o;
}
function Yo(e, t) {
  const n = [0, 0, 0];
  for (let r = 0; r < t.length; r++) {
    const a = e[t[r]], s = e[t[(r + 1) % t.length]];
    n[0] += (a[1] - s[1]) * (a[2] + s[2]), n[1] += (a[2] - s[2]) * (a[0] + s[0]), n[2] += (a[0] - s[0]) * (a[1] + s[1]);
  }
  const o = Math.hypot(...n);
  return o > 0 ? [n[0] / o, n[1] / o, n[2] / o] : null;
}
function Ko(e, t, n) {
  const o = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], r = et(n, o), a = Math.hypot(...r), s = [r[0] / a, r[1] / a, r[2] / a], i = et(n, s), f = new Map(t.map((x) => [x, [Q(e[x], s), Q(e[x], i)]])), l = (x, y, g) => {
    const [h, p] = f.get(x), [v, T] = f.get(y), [b, A] = f.get(g);
    return (v - h) * (A - p) - (T - p) * (b - h);
  }, u = (x, y, g, h) => l(y, g, x) >= 0 && l(g, h, x) >= 0 && l(h, y, x) >= 0, c = [...t], d = [];
  let m = 0;
  for (; c.length > 3 && m++ < 10 * t.length * t.length; ) {
    let x = !1;
    for (let y = 0; y < c.length; y++) {
      const g = c[(y + c.length - 1) % c.length], h = c[y], p = c[(y + 1) % c.length];
      if (!(l(g, h, p) <= 0) && !c.some((v) => v !== g && v !== h && v !== p && u(v, g, h, p))) {
        d.push([g, h, p]), c.splice(y, 1), x = !0;
        break;
      }
    }
    if (!x) break;
  }
  if (c.length > 3)
    for (let x = 1; x + 1 < c.length; x++) d.push([c[0], c[x], c[x + 1]]);
  else d.push(c);
  return d;
}
function Zo(e, t) {
  const n = Math.max(1, ...e.flatMap((r) => r.map(Math.abs))), o = 1e-9 * n;
  for (const r of t) {
    const a = [0, 0, 0];
    for (let l = 0; l < r.length; l++) {
      const u = e[r[l]], c = e[r[(l + 1) % r.length]];
      a[0] += (u[1] - c[1]) * (u[2] + c[2]), a[1] += (u[2] - c[2]) * (u[0] + c[0]), a[2] += (u[0] - c[0]) * (u[1] + c[1]);
    }
    const s = Math.hypot(...a);
    if (!(s > 0)) return !1;
    const i = [a[0] / s, a[1] / s, a[2] / s], f = Q(i, e[r[0]]);
    if (r.some((l) => Math.abs(Q(i, e[l]) - f) > o) || e.some((l) => Q(i, l) - f > o)) return !1;
  }
  return !0;
}
function Qo(e) {
  const t = e.length;
  if (t < 4) return null;
  let n = 1;
  for (const r of e) n = Math.max(n, Math.abs(r[0]), Math.abs(r[1]));
  const o = Jo(e, 1e-9 * n);
  for (let r = 0; r < t; r++) {
    for (let a = r + 2; a < t; a++) {
      const s = r === 0 && a === t - 1 ? null : o.edgesCross(r, a);
      if (s) return { edges: [r, a], at: s };
    }
    for (let a = 0; a < t; a++) if (o.passesThrough(r, a)) return { edges: [r, (a - 1 + t) % t], at: [e[a][0], e[a][1]] };
  }
  return null;
}
function Jo(e, t) {
  const n = e.length, o = (i) => e[(i % n + n) % n], r = (i, f, l) => {
    const u = Math.hypot(f[0] - i[0], f[1] - i[1]), c = u <= t ? 0 : ((f[0] - i[0]) * (l[1] - i[1]) - (f[1] - i[1]) * (l[0] - i[0])) / u;
    return Math.abs(c) <= t ? 0 : Math.sign(c);
  }, a = (i, f, l) => {
    const u = Math.hypot(f[0] - i[0], f[1] - i[1]), c = ((l[0] - i[0]) * (f[0] - i[0]) + (l[1] - i[1]) * (f[1] - i[1])) / u;
    return c > t && c < u - t;
  }, s = (i, f, l, u) => {
    for (let c = 1; c < n; c++) {
      const d = r(i, f, o(l + u * c));
      if (d) return d;
    }
    return 0;
  };
  return {
    /** Where edges i and j cross in their interiors, or null. */
    edgesCross(i, f) {
      const l = o(i), u = o(i + 1), c = o(f), d = o(f + 1);
      if (r(l, u, c) * r(l, u, d) >= 0 || r(c, d, l) * r(c, d, u) >= 0) return null;
      const m = (u[0] - l[0]) * (d[1] - c[1]) - (u[1] - l[1]) * (d[0] - c[0]), x = ((c[0] - l[0]) * (d[1] - c[1]) - (c[1] - l[1]) * (d[0] - c[0])) / m;
      return [l[0] + x * (u[0] - l[0]), l[1] + x * (u[1] - l[1])];
    },
    /** Whether vertex k lies inside edge i and the outline passes there from one side to the other. */
    passesThrough(i, f) {
      if (f === i || f === (i + 1) % n) return !1;
      const l = o(i), u = o(i + 1), c = o(f);
      return r(l, u, c) !== 0 || !a(l, u, c) ? !1 : s(l, u, f, -1) * s(l, u, f, 1) < 0;
    }
  };
}
var q = (e) => [e[0], e[1], 0];
function qo(e, t, n) {
  let o = t;
  const r = [], a = (s, i) => ((!Array.isArray(i) || i.length !== 2) && O(`${s} must be a 2D point.`), H(s, i[0], i[1]), i);
  for (const s of n) {
    const i = s.kind === "spline" ? a("Spline point", s.through.at(-1) ?? O("A spline needs at least one point.")) : a("Path point", s.to);
    s.kind === "line" ? r.push(e.Line(q(o), q(i))) : s.kind === "arc" ? r.push(e.ThreePointArc(q(o), q(a("Arc point", s.via)), q(i))) : s.kind === "radiusArc" ? (H("Arc radius", s.radius), r.push(e.RadiusArc(q(o), q(i), s.radius))) : s.kind === "sagittaArc" ? (H("Arc sagitta", s.sagitta), r.push(e.SagittaArc(q(o), q(i), s.sagitta))) : s.kind === "spline" ? r.push(e.Spline(q(o), ...s.through.map((f) => q(a("Spline point", f))))) : O(`Unknown path segment kind '${s.kind}'.`), o = i;
  }
  return Math.hypot(o[0] - t[0], o[1] - t[1]) > 1e-9 && r.push(e.Line(q(o), q(t))), r;
}
function Ft(e, t) {
  const n = Qo(t);
  if (!n) return;
  const [o, r] = n.at.map((a) => +a.toPrecision(6));
  O(`The ${e} crosses itself at (${o}, ${r}), so it bounds no region. Reorder its points so no edges cross, or give each region its own contour.`);
}
function er(e) {
  const t = [];
  for (const n of e) {
    const o = n.pointAt(0), r = n.pointAt(1), s = Math.abs(n.length - Math.hypot(r.x - o.x, r.y - o.y)) <= 1e-9 * Math.max(1, n.length) ? 1 : 32;
    for (let i = 0; i < s; i++) {
      const f = i ? n.pointAt(i / s) : o;
      t.push([f.x, f.y]);
    }
  }
  return t;
}
function tr(e) {
  return {
    polygon(t) {
      (!Array.isArray(t) || !t.length) && O("A polygon profile needs at least one contour.");
      for (const n of t) {
        (!Array.isArray(n) || n.length < 3) && O("Each polygon contour needs at least three points.");
        for (const o of n) H("Polygon points", o[0], o[1]);
        Ft("polygon contour", n);
      }
      return $("Polygon", () => {
        const n = t.map((r) => e.Polygon(r.map((a) => [a[0], a[1]]))).sort((r, a) => a.area - r.area), o = t.length === 1 ? t[0].filter((r, a, s) => a < s.length - 1 || r[0] !== s[0][0] || r[1] !== s[0][1]) : void 0;
        return Y(n.length === 1 ? n[0] : e.xor(n[0], ...n.slice(1)), void 0, o?.map((r) => [r[0], r[1], 0]));
      });
    },
    circle(t) {
      return K("Circle radius", t), $("Circle", () => Y(e.Circle(t)));
    },
    rectangle(t, n, o) {
      return K("Rectangle size", t, n), $("Rectangle", () => Y(o ? e.Rectangle(t, n) : e.Rectangle(t, n, { align: "min" })));
    },
    roundedRectangle(t, n, o) {
      return K("Rounded rectangle size and radius", t, n, o), o >= Math.min(t, n) / 2 && O("The corner radius must be below half the short side."), $("RoundedRectangle", () => Y(e.RoundedRectangle(t, n, o)));
    },
    path(t, n) {
      return (!Array.isArray(n) || !n.length) && O("A path profile needs at least one segment."), H("Path start", ...Array.isArray(t) ? t : [NaN]), $("path", () => {
        const o = qo(e, t, n), r = er(o);
        Ft("path outline", r);
        const a = r.length === o.length ? r.map(([s, i]) => [s, i, 0]) : void 0;
        return Y(e.makeFace(new e.Wire(o)), new e.Wire(o), a);
      });
    },
    text(t, n) {
      (typeof t != "string" || !t.length) && O("Text must be a non-empty string."), K("Text size", n);
      try {
        return Y(e.Text(t, n));
      } catch (o) {
        if (o instanceof e.FontError) throw new I("unsupported", `Text needs a font, and this package ships none (the upstream default font is left out): ${o.message}`, { cause: o });
        return $("Text", () => {
          throw o;
        });
      }
    },
    union: (t, ...n) => $("fuse (2D)", () => Y(n.length ? e.fuse(k(t), ...n.map(k)) : k(t))),
    subtract: (t, ...n) => $("cut (2D)", () => Y(n.length ? e.cut(k(t), ...n.map(k)) : k(t))),
    intersect: (t, ...n) => $("intersect (2D)", () => Y(n.length ? e.intersect(k(t), ...n.map(k)) : k(t))),
    hull: (...t) => (t.length || O("A hull needs at least one profile."), $("Hull (2D)", () => Y(e.Hull(...t.map(k))))),
    translate: (t, [n, o]) => (H("Profile offset", n, o), $("translate (2D)", () => Y(k(t).translate([n, o, 0])))),
    rotate: (t, n) => (H("Profile angle", n), $("rotate (2D)", () => Y(k(t).rotate(e.Axis.Z, n)))),
    scale: (t, [n, o]) => (H("Profile scale", n, o), (n === 0 || o === 0) && O("A zero profile scale flattens the profile."), $("scale (2D)", () => Y(k(t).scale([n, o, 1])))),
    offset: (t, n, o) => (H("Profile offset distance", n), $("offset (2D)", () => Y(e.offset(k(t), n, { corners: o ? "round" : "sharp" })))),
    bounds: (t) => {
      const n = k(t).bbox();
      return { min: [n.min.x, n.min.y], max: [n.max.x, n.max.y] };
    },
    area: (t) => $("area (2D)", () => k(t).area)
  };
}
var fe = (e) => [e.x, e.y, e.z], Lt = (e) => e._identity(), Bt = 48;
function nr(e) {
  const t = e.degree, n = e.knots, o = e.points.length - 1, r = e.weights, a = e.points.map((l, u) => {
    const c = r ? r[u] : 1;
    return [l.x * c, l.y * c, l.z * c, c];
  }), s = n[t], i = n[o + 1], f = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]);
  return (l) => {
    const u = Math.min(i, Math.max(s, s + l * (i - s)));
    let c = t;
    for (; c < o && n[c + 1] <= u; ) c++;
    for (let m = 0; m <= t; m++) for (let x = 0; x < 4; x++) f[m][x] = a[m + c - t][x];
    for (let m = 1; m <= t; m++) for (let x = t; x >= m; x--) {
      const y = n[x + c - t], g = n[x + 1 + c - m] - y, h = g > 0 ? (u - y) / g : 0;
      for (let p = 0; p < 4; p++) f[x][p] = (1 - h) * f[x - 1][p] + h * f[x][p];
    }
    const d = f[t];
    return [d[0] / d[3], d[1] / d[3], d[2] / d[3]];
  };
}
function or(e, t) {
  const n = fe(e.start), o = fe(e.end);
  if (t === "line") return [n, o];
  let r = (i) => fe(e.pointAt(i)), a = 16;
  if (t === "circle") {
    const i = e.length / (2 * Math.PI * Math.max(e.radius, 1e-12));
    a = Math.max(4, Math.min(Bt, Math.ceil(48 * i)));
  } else if (t === "bspline")
    try {
      const i = e.nurbs(), f = nr(i), l = f(0), u = (c, d) => Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]);
      r = u(l, n) <= u(l, o) ? f : (c) => f(1 - c), a = Math.max(8, Math.min(Bt, 4 * (i.points.length - i.degree)));
    } catch {
    }
  const s = [n];
  for (let i = 1; i < a; i++) s.push(r(i / a));
  return s.push(o), s;
}
function rr(e) {
  const t = [...e.faces()], n = /* @__PURE__ */ new Map(), o = t.map((a, s) => {
    n.set(Lt(a), s);
    const i = a.geomType, f = a.interiorPoint(), l = { index: s, name: a.name, surface: i, area: a.area, point: fe(f), normal: fe(a.normalAt(f)) };
    if (i === "cylinder" || i === "cone" || i === "sphere" || i === "torus") {
      const u = a.axis;
      return { ...l, radius: a.radius, axis: { origin: fe(u.origin), direction: fe(u.direction) } };
    }
    return l;
  }), r = [...e.edges()].map((a, s) => {
    const i = a.geomType, f = or(a, i), l = [...a.faces()].map((c) => n.get(Lt(c))).filter((c) => c !== void 0), u = { index: s, curve: i, faces: l, length: a.length, closed: a.isClosed, points: f };
    return i === "circle" ? { ...u, radius: a.radius, center: fe(a.arcCenter), axis: fe(a.normal) } : u;
  });
  return { faces: o, edges: r };
}
function sr(e, t) {
  const n = [...e.faces()];
  if (t.length !== n.length) throw new RangeError(`nameFaces: ${t.length} names for ${n.length} faces.`);
  let o = e;
  return t.forEach((r, a) => {
    r !== null && (o = o.named(r === "" ? null : r, { faces: [n[a]] }));
  }), o;
}
function ar(e, t) {
  const n = [...e.edges()];
  if (!t.length) throw new RangeError("Select at least one edge.");
  if (new Set(t).size !== t.length) throw new RangeError("Each edge may be selected once.");
  return t.map((o) => {
    if (!Number.isInteger(o) || o < 0 || o >= n.length) throw new RangeError(`Edge index ${o} is not an edge of this solid (it has ${n.length}).`);
    return n[o];
  });
}
var ir = 0.01, cr = 10, lr = "MIT AND Apache-2.0", Me = 65536, ut, Pe, fr = () => new URL("" + new URL("smlibwasm-Bw7fxXQ_.wasm", import.meta.url).href, import.meta.url);
async function ur(e) {
  if (e.wasmModule) return e.wasmModule;
  if (e.wasmBinary) return e.wasmBinary;
  const t = fr(), n = e.locateFile ? e.locateFile("smlibwasm.wasm", new URL(".", t).href) : t.href, o = !!globalThis.process?.versions?.node;
  if (n.startsWith("file:") || o && !/^[a-z]+:/i.test(n)) {
    const { readFile: a } = await import("../geometry.worker-CUBgNAxn.js").then(function(i) {
      return i._;
    }), { fileURLToPath: s } = await import("../geometry.worker-CUBgNAxn.js").then(function(i) {
      return i._;
    });
    return a(n.startsWith("file:") ? s(n) : n);
  }
  const r = await fetch(n);
  if (!r.ok) throw new Error(`fetching ${n}: ${r.status} ${r.statusText}`);
  return new Uint8Array(await r.arrayBuffer());
}
var ce = { module: "a", name: "D" };
function dr(e, t, n) {
  const o = Math.floor(t / Me);
  return (r, a) => {
    let s;
    const i = r[ce.module], f = i?.[ce.name];
    return i && typeof f == "function" && (i[ce.name] = (l) => {
      s = l >>> 0;
      try {
        return f(l);
      } finally {
        s = void 0;
      }
    }), (async () => {
      if (!i || typeof f != "function") throw new Error(`the loader has no heap-resize import ${ce.module}.${ce.name} to hold the memory ceiling with`);
      const l = await ur(e), u = l instanceof WebAssembly.Module ? l : await WebAssembly.compile(l);
      if (!WebAssembly.Module.imports(u).some((x) => x.module === ce.module && x.name === ce.name && x.kind === "function"))
        throw new Error(`the module imports no function ${ce.module}.${ce.name}: it is not the pinned smlibwasm build`);
      const c = await WebAssembly.instantiate(u, r), d = Object.values(c.exports).find((x) => x instanceof WebAssembly.Memory);
      if (!d) throw new Error("the module exports no memory");
      if (d.buffer.byteLength > o * Me) throw new Error(`the memory ceiling ${t} bytes is below the module's initial ${d.buffer.byteLength} bytes`);
      const m = d.grow.bind(d);
      Object.defineProperty(d, "grow", {
        configurable: !0,
        value: (x) => {
          const y = d.buffer.byteLength / Me;
          if (s === void 0 || Math.ceil(s / Me) > o || y >= o) throw new RangeError(`WebAssembly memory ceiling of ${o * Me} bytes reached`);
          return m(Math.min(x, o - y));
        }
      }), a(c);
    })().catch((l) => n(l instanceof Error ? l : new Error(String(l)))), {};
  };
}
async function hr(e) {
  const { init: t } = await import("./chunk-WNM5TYC5-DPBFlphI.js").then(function(a) {
    return a.c;
  }), { maxMemoryBytes: n, ...o } = e, r = { ...o };
  delete r.guardSeconds;
  try {
    if (n === void 0) return await t(r);
    (!(n > 0) || !Number.isFinite(n)) && O("maxMemoryBytes must be a positive number of bytes.");
    const a = Math.floor(n / Me) * Me;
    if (Pe)
      return a !== Pe.bytes && O(`The kernel was loaded with a memory ceiling of ${Pe.bytes} bytes; it loads once per process or worker.`), await Pe.loaded;
    let s = () => {
    };
    const i = new Promise((l, u) => {
      s = u;
    }), f = Promise.race([t({ instantiateWasm: dr(r, n, s) }), i]);
    Pe = { bytes: a, loaded: f };
    try {
      const l = await f;
      return ut = a, l;
    } catch (l) {
      throw Pe = void 0, l;
    }
  } catch (a) {
    throw a instanceof I ? a : new I("invalid-input", `Could not load SMLib: ${a instanceof Error ? a.message : String(a)}`, { cause: a });
  }
}
var Ut = (e) => {
  const t = e.tolerance ?? ir, n = e.angleDeg ?? cr;
  return K("Tessellation tolerance and angle", t, n), { tolerance: t, angle: n };
};
function pr({ sm: e, solid: t }) {
  return {
    box(n) {
      return K("Box size", ...n), $("Box", () => t("Box", e.Box(n[0], n[1], n[2])));
    },
    cylinder(n, o) {
      return K("Cylinder radius and height", n, o), $("Cylinder", () => t("Cylinder", e.Cylinder(n, o)));
    },
    cone(n, o, r) {
      return H("Cone radii", n, o), K("Cone height", r), (n < 0 || o < 0 || !(n > 0 || o > 0)) && O("Cone radii must be non-negative and not both zero."), $("Cone", () => t("Cone", n === o ? e.Cylinder(n, r) : e.Cone(n, o, r)));
    },
    sphere(n) {
      return K("Sphere radius", n), $("Sphere", () => t("Sphere", e.Sphere(n)));
    },
    torus(n, o) {
      return K("Torus radii", n, o), o >= n && O("The tube radius must be smaller than the major radius."), $("Torus", () => t("Torus", e.Torus(n, o)));
    },
    polyhedron(n, o) {
      (!Array.isArray(n) || n.length < 4 || !Array.isArray(o) || o.length < 4) && O("A polyhedron needs at least four points and four faces.");
      for (const r of n) H("Polyhedron points", r[0], r[1], r[2]);
      for (const r of o) (!Array.isArray(r) || r.length < 3 || r.some((a) => !Number.isInteger(a) || a < 0 || a >= n.length)) && O("Polyhedron faces must index at least three existing points.");
      return $("stitch (polyhedron)", () => e.scope(() => {
        const r = Vo(n, o).map((s) => {
          const i = s.map((f) => oe(n[f]));
          return e.makeFace(e.Polyline(...i, i[0]));
        }), a = e.stitch(...r);
        return (!(a instanceof e.Part) || !a.isValid()) && O("The polyhedron faces do not close around a valid solid."), me(a);
      }));
    }
  };
}
function Mn(e, t, n) {
  return (_o(t, n) ?? O("The loft sections cannot be matched vertex to vertex.")).map((r) => new e.Wire(r.map((a, s) => e.Line(oe(a), oe(r[(s + 1) % r.length])))));
}
var mr = 1e-6, we = (e) => [e.x, e.y, e.z];
function gr(e, t) {
  const n = t.map((i, f) => yr(i, f));
  if (n.every((i) => i.every((f) => f.geomType === "line")))
    return Mn(e, n.map((i) => i.map((f) => we(f.start))), "closest");
  if (n.some((i) => i.length !== n[0].length))
    throw new I("unsupported", `Loft pairing 'closest' matches sections with different edge counts (${n.map((i) => i.length).join(", ")}) only when every edge is straight; these have curved edges. Use pairing 'authored', or give the sections equal edge counts.`);
  const o = (i) => i.some((f, l) => {
    const u = i[(l + i.length - 1) % i.length].tangentAt(1), c = f.tangentAt(0);
    return Math.acos(Math.max(-1, Math.min(1, u.x * c.x + u.y * c.y + u.z * c.z))) > mr;
  });
  if (!n.some(o)) return;
  const r = n.map((i) => ({ pos: xr(i), axis: [0, 0, 1] })), a = xn(n.map((i) => i.map((f) => we(f.start))), r), s = t.map((i) => !!Je(i.profile));
  return n.map((i, f) => {
    const { start: l, forward: u } = a[f], c = i.length, d = Array.from({ length: c }, (m, x) => u ? i[(l + x) % c] : i[((l - 1 - x) % c + c) % c]);
    return new e.Wire(d.map((m) => {
      const [x, y] = u ? [m.start, m.end] : [m.end, m.start];
      if (m.geomType === "line") return e.Line(we(x), we(y));
      if (m.geomType === "circle") return e.ThreePointArc(we(x), we(m.pointAt(0.5)), we(y));
      if (u && s[f]) return m;
      throw new I("unsupported", `Loft pairing 'closest' would run section ${f + 1} ${u ? "from another vertex" : "the other way round"}, and it has a ${m.geomType} edge, which this kernel re-starts only as drawn in a path profile; it re-starts lines and circular arcs. Use pairing 'authored', or draw the section from the vertex and in the direction it pairs with.`);
    }));
  });
}
function yr(e, t) {
  const n = (s) => {
    throw new I("unsupported", `Loft pairing 'closest' needs single-outline sections; section ${t + 1} ${s}. Use pairing 'authored' for it.`);
  };
  let o = Je(e.profile);
  if (!o) {
    const s = [...k(e.profile).faces()];
    s.length !== 1 && n(`has ${s.length} regions`), [...s[0].innerWires()].length && n("has holes"), o = s[0].outerWire();
  }
  const r = [...o.translate(oe(e.at)).edges()], a = (s, i) => Math.hypot(s.x - i.x, s.y - i.y, s.z - i.z) <= 1e-7;
  for (let s = 0; s < r.length; s++) {
    const i = r[s], f = r[(s + 1) % r.length];
    a(i.end, f.start) || n("is not one closed chain of edges"), i.isClosed && r.length > 1 && n("has a closed edge among others");
  }
  return r;
}
function xr(e) {
  let n = 0;
  const o = [0, 0, 0];
  for (const r of e) {
    const a = r.length;
    for (let s = 0; s <= 64; s++) {
      const i = (s === 0 || s === 64 ? 1 : s % 2 ? 4 : 2) * a / 192, f = r.pointAt(s / 64);
      o[0] += i * f.x, o[1] += i * f.y, o[2] += i * f.z;
    }
    n += a;
  }
  return [o[0] / n, o[1] / n, o[2] / n];
}
function wr({ sm: e, solid: t }) {
  return {
    extrude(n, o) {
      return K("Extrusion height", o), $("extrude", () => t("extrude", e.extrude(k(n), o)));
    },
    revolve(n, o) {
      return H("Revolution angle", o), (o === 0 || Math.abs(o) > 360) && O("Revolution angle must be in (0, 360] degrees in magnitude."), $("revolve", () => e.scope(() => {
        const r = k(n).rotate(e.Axis.X, 90), a = e.revolve(r, e.Axis.Z, Math.abs(o));
        return t("revolve", o < 0 ? a.mirror(new e.Plane([0, 0, 0], void 0, [0, 1, 0])) : a);
      }));
    },
    loft(n, o = {}) {
      (!Array.isArray(n) || n.length < 2) && O("A loft needs at least two sections.");
      for (const a of n) H("Loft section position", ...a.at);
      const r = o.pairing ?? "authored";
      return r !== "authored" && r !== "closest" && O(`Unknown loft pairing '${String(r)}' (authored or closest).`), $("loft", () => e.scope(() => {
        const a = !!o.ruled, s = n.map((u) => Nt(u.profile)?.length), i = s.some((u) => u !== s[0]);
        if (s.every((u) => u !== void 0) && (i || r === "closest"))
          return t("loft", e.loft(Mn(e, n.map((u) => Nt(u.profile).map((c) => [c[0] + u.at[0], c[1] + u.at[1], c[2] + u.at[2]])), r), { ruled: a }));
        if (r === "closest") {
          const u = gr(e, n);
          if (u) return t("loft", e.loft(u, { ruled: a }));
        }
        const l = (n.every((u) => Je(u.profile)) ? n.map((u) => Je(u.profile).translate(oe(u.at))) : void 0) ?? n.map((u) => k(u.profile).translate(oe(u.at)));
        return t("loft", e.loft(l, { ruled: a }));
      }));
    },
    sweep(n, o) {
      (!Array.isArray(o) || o.length < 2) && O("A sweep rail needs at least two points.");
      for (const r of o) H("Sweep rail points", ...r);
      return $("sweep", () => e.scope(() => {
        const r = o.map(oe), a = r.length === 2 ? e.Line(r[0], r[1]) : e.Polyline(r);
        return t("sweep", e.sweep(k(n), a));
      }));
    }
  };
}
function vr({ sm: e, solid: t }) {
  return {
    union: (n, ...o) => $("fuse", () => t("fuse", o.length ? e.fuse(F(n), ...o.map(F)) : F(n))),
    subtract: (n, ...o) => $("cut", () => t("cut", o.length ? e.cut(F(n), ...o.map(F)) : F(n))),
    intersect: (n, ...o) => $("intersect", () => t("intersect", o.length ? e.intersect(F(n), ...o.map(F)) : F(n))),
    splitByPlane: (n, o, r) => {
      const a = Ke("Split normal", o);
      return H("Split offset", r), $("split", () => {
        const [s, i] = e.split(F(n), new e.Plane([a[0] * r, a[1] * r, a[2] * r], void 0, a), "both");
        return [t("split", s), t("split", i)];
      });
    },
    translate: (n, o) => (H("Translation", ...o), $("translate", () => me(F(n).translate(oe(o))))),
    rotate: (n, o, r, a = [0, 0, 0]) => {
      const s = Ke("Rotation axis", o);
      return H("Rotation angle and pivot", r, ...a), $("rotate", () => me(F(n).rotate(new e.Axis(oe(a), s), r)));
    },
    mirror: (n, o, r = [0, 0, 0]) => {
      const a = Ke("Mirror normal", o);
      return H("Mirror origin", ...r), $("mirror", () => me(F(n).mirror(new e.Plane(oe(r), void 0, a))));
    },
    scale: (n, o) => (H("Scale factors", ...o), o.some((r) => r === 0) && O("A zero scale factor flattens the solid."), $("scale", () => me(F(n).scale(oe(o), [0, 0, 0]))))
  };
}
function Mr(e) {
  const { sm: t, solid: n, face: o } = e, r = (s, i) => {
    if (i === "all") return s.edges();
    if (i && typeof i == "object" && "edgeIndices" in i) {
      Array.isArray(i.edgeIndices) || O("edgeIndices must be an array of edge indices.");
      try {
        return ar(s, i.edgeIndices);
      } catch (f) {
        throw f instanceof RangeError && O(f.message), f;
      }
    }
    return o(s, i).edges();
  }, a = (s) => Array.isArray(s) && typeof s[0] == "number" || !!s && typeof s == "object" && "faceNormal" in s;
  return {
    fillet: (s, i, f = "all") => (K("Fillet radius", i), $("fillet", () => n("fillet", t.fillet(r(F(s), f), i)))),
    chamfer: (s, i, f = "all") => (K("Chamfer distance", i), $("chamfer", () => n("chamfer", t.chamfer(r(F(s), f), i)))),
    topology: (s) => $("topology", () => t.scope(() => rr(F(s)))),
    nameFaces: (s, i) => ((!Array.isArray(i) || i.some((f) => f !== null && typeof f != "string")) && O("Face names must be strings or null."), $("named", () => {
      try {
        return n("named", sr(F(s), i));
      } catch (f) {
        throw f instanceof RangeError && O(f.message), f;
      }
    })),
    shell: (s, i, f) => {
      K("Shell thickness", i);
      const l = f === void 0 ? [] : a(f) ? [f] : [...f];
      return $("shell", () => {
        const u = F(s), c = l.map((d) => o(u, d));
        return n("shell", t.shell(u, -i, c.length ? c : null));
      });
    }
  };
}
function Er({ sm: e }) {
  return {
    volume: (t) => $("volume", () => F(t).volume),
    area: (t) => $("area", () => F(t).area),
    // Not SMLib's bbox(): it misses interior extremes of some rotated spheres (see bbox.ts).
    bbox: (t) => $("bbox", () => Oo(F(t))),
    massProperties: (t) => $("massProperties", () => {
      const n = F(t).massProperties(1), o = n.inertia, r = (f, l) => (o[f][l] + o[l][f]) / 2, a = [[o[0][0], r(0, 1), r(0, 2)], [r(0, 1), o[1][1], r(1, 2)], [r(0, 2), r(1, 2), o[2][2]]], { values: s, vectors: i } = So(a);
      return { volume: n.volume, centroid: [n.center.x, n.center.y, n.center.z], inertia: a, principalMoments: s, principalAxes: i };
    }),
    isValid: (t) => $("isValid", () => F(t).isValid()),
    solidCount: (t) => $("solids", () => e.scope(() => F(t).solids().length)),
    components: (t) => $("solids", () => [...F(t).solids()].map(me))
  };
}
var En = () => {
}, br = 1e3, Sr = "ISO-10303-21", Tr = /END-ISO-10303-21;\s*$/;
function Ar(e) {
  let t = e.length;
  for (; t > 0 && (e.charCodeAt(t - 1) === 0 || e.charCodeAt(t - 1) === 26); ) t--;
  return e.slice(0, t);
}
function Ir(e) {
  if (typeof e == "string") return e;
  if (e instanceof Uint8Array) {
    let t = "";
    for (let n = 0; n < e.length; n += 32768) t += String.fromCharCode(...e.subarray(n, n + 32768));
    return t;
  }
  return O("STEP input must be text or bytes (a Uint8Array).");
}
function Pr(e, t, n) {
  const o = Ir(t);
  o.length || O("STEP input must not be empty."), o.replace(/^\uFEFF|^\xEF\xBB\xBF/, "").trimStart().startsWith(Sr) || O("This is not a STEP file: it does not start with ISO-10303-21."), Tr.test(Ar(o)) || O("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).");
  const r = [];
  let a;
  e.setWarningHandler((u) => {
    r.push(String(u));
  });
  try {
    a = e.fromStep(o, { strict: !0 });
  } catch (u) {
    const c = u instanceof Error ? u.message : String(u);
    throw u instanceof e.KernelError ? new I("kernel-failure", `SMLib fromStep failed: ${c}`, { cause: u }) : u instanceof e.ModelingError ? new I("unsupported", /holds no B-rep/.test(c) ? "The STEP file holds no solid (no B-rep body)." : `The STEP file cannot be read exactly: ${c.replace(/^import STEP: /, "")}`, { cause: u }) : new I("invalid-input", `The STEP file is malformed: ${c}`, { cause: u });
  } finally {
    e.setWarningHandler(En);
  }
  const s = Array.isArray(a) ? [...a] : [a], i = () => s.forEach((u) => u?.dispose?.());
  try {
    if (!s.length) throw new I("unsupported", "The STEP file holds no solid (no B-rep body).");
    if (s.length > n) throw new I("unsupported", `The STEP file holds ${s.length} bodies; at most ${n} can be imported.`);
    const u = (c, d) => c.name ? `body ${d + 1} ('${c.name}')` : `body ${d + 1}`;
    s.forEach((c, d) => {
      if (!(c instanceof e.Part)) {
        const y = c instanceof e.Shell ? "an open surface (a sheet), not a closed solid" : `not a solid (${c?.constructor?.name ?? typeof c})`;
        throw new I("unsupported", `The STEP file's ${u(c, d)} is ${y}.`);
      }
      const m = $("isValid", () => c.isValid()), x = m ? $("volume", () => c.volume) : 0;
      if (!m || !(x > 0)) throw new I("unsupported", `The STEP file's ${u(c, d)} is not a valid closed solid, even after repair.`);
    });
  } catch (u) {
    throw i(), u;
  }
  const f = s.map((u) => {
    const c = u.color;
    return { solid: me(u), name: typeof u.name == "string" && u.name ? u.name : null, color: c ? [Number(c[0]), Number(c[1]), Number(c[2])] : null, occurrence: null, instanceOf: null, placement: null };
  });
  let l = "unknown";
  try {
    const u = wo(o);
    u.bodies.length === f.length && u.names.every((c, d) => c === f[d].name) ? (f.forEach((c, d) => {
      c.occurrence = u.bodies[d];
    }), l = u.assembly ? "assembly" : "flat", Or(e, s, u.solids, f, r)) : r.push(`The product structure was not kept: it lists ${u.bodies.length} bodies where the reader built ${f.length}, or names them differently; the bodies are imported without it.`);
  } catch (u) {
    r.push(`The product structure was not kept: ${u instanceof Error ? u.message : String(u)}.`);
  }
  return { bodies: f, notes: r, structure: l };
}
function Nr(e, t) {
  const n = () => O(`The placement of STEP body ${t + 1} must be { rotation: 3 rows of 3 numbers, proper and orthonormal, translation: [x, y, z] }.`);
  (!e || typeof e != "object" || !Array.isArray(e.rotation) || e.rotation.length !== 3 || !Array.isArray(e.translation) || e.translation.length !== 3) && n();
  const o = e.rotation;
  (o.some((a) => !Array.isArray(a) || a.length !== 3 || a.some((s) => typeof s != "number" || !Number.isFinite(s))) || e.translation.some((a) => typeof a != "number" || !Number.isFinite(a))) && n();
  for (let a = 0; a < 3; a++) for (let s = 0; s < 3; s++) {
    const i = o[0][a] * o[0][s] + o[1][a] * o[1][s] + o[2][a] * o[2][s];
    Math.abs(i - (a === s ? 1 : 0)) > 1e-9 && n();
  }
  return o[0][0] * (o[1][1] * o[2][2] - o[1][2] * o[2][1]) - o[0][1] * (o[1][0] * o[2][2] - o[1][2] * o[2][0]) + o[0][2] * (o[1][0] * o[2][1] - o[1][1] * o[2][0]) < 0 && n(), e;
}
var at = (e) => (Object.is(e, -0) ? 0 : e).toPrecision(17).replace("e", "E"), _r = (e) => `'${e.replace(/'/g, "''")}'`;
function $r(e, t, n) {
  const r = $("toStep", () => e.scope(() => {
    const m = /* @__PURE__ */ new Map(), x = t.map(({ part: y, name: g, color: h, solid: p }) => {
      let v = m.get(p);
      if (!v) {
        let T = g === void 0 ? y : y.named(g);
        h !== void 0 && (T = T.colored([h[0], h[1], h[2]])), m.set(p, v = T);
      }
      return v;
    });
    return e.toStep(x, { name: n ?? "assembly", assembly: !0 });
  })).split(`
`), a = /^#(\d+)=(.*);$/, s = /* @__PURE__ */ new Map();
  let i = 0;
  r.forEach((m, x) => {
    const y = a.exec(m);
    y && (s.set(Number(y[1]), x), i = Math.max(i, Number(y[1])));
  });
  const f = r.lastIndexOf("ENDSEC;"), l = [], u = [];
  if (r.forEach((m, x) => {
    /^#\d+=ITEM_DEFINED_TRANSFORMATION\(/.test(m) ? l.push(x) : /^#\d+=NEXT_ASSEMBLY_USAGE_OCCURRENCE\(/.test(m) && u.push(x);
  }), l.length !== t.length || u.length !== t.length || f < 0)
    throw new I("kernel-failure", `exportStep: the assembly writer wrote ${l.length} placements for ${t.length} bodies.`);
  const c = [], d = (m) => (c.push(`#${++i}=${m};`), i);
  return t.forEach((m, x) => {
    const y = m.placement;
    if (y) {
      const g = /,#(\d+)\);$/.exec(r[l[x]]), h = g ? s.get(Number(g[1])) : void 0;
      if (h === void 0 || !/^#\d+=AXIS2_PLACEMENT_3D\(/.test(r[h])) throw new I("kernel-failure", "exportStep: unexpected assembly placement.");
      const p = y.rotation, v = y.translation, T = d(`CARTESIAN_POINT('',(${v.map(at).join(",")}))`), b = d(`DIRECTION('',(${[p[0][2], p[1][2], p[2][2]].map(at).join(",")}))`), A = d(`DIRECTION('',(${[p[0][0], p[1][0], p[2][0]].map(at).join(",")}))`);
      r[h] = r[h].replace(/=AXIS2_PLACEMENT_3D\(.*\);$/, `=AXIS2_PLACEMENT_3D('',#${T},#${b},#${A});`);
    }
    m.name !== void 0 && (r[u[x]] = r[u[x]].replace(/^(#\d+=NEXT_ASSEMBLY_USAGE_OCCURRENCE\('[^']*',)'(?:[^']|'')*'/, (g, h) => h + _r(m.name)));
  }), r.splice(f, 0, ...c), r.join(`
`);
}
function Or(e, t, n, o, r) {
  const a = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map(), i = new Set(n.filter((u, c) => n.indexOf(u) !== c)), f = (u) => {
    let c = s.get(u);
    return c || (c = $("massProperties", () => e.scope(() => {
      const d = t[u], m = d.massProperties(1), x = m.inertia;
      return {
        vertices: [...d.vertices()].map((y) => {
          const g = y.point;
          return [g.x, g.y, g.z];
        }),
        edges: d.edges().length,
        faces: d.faces().length,
        volume: m.volume,
        centroid: [m.center.x, m.center.y, m.center.z],
        inertia: [0, 1, 2].map((y) => [0, 1, 2].map((g) => (x[y][g] + x[g][y]) / 2))
      };
    })), s.set(u, c)), c;
  };
  let l = 0;
  n.forEach((u, c) => {
    if (!i.has(u)) return;
    const d = a.get(u);
    if (d === void 0) {
      a.set(u, c);
      return;
    }
    const m = bo(f(d), f(c));
    m ? (o[c].instanceOf = d, o[c].placement = m) : l++;
  }), l && r.push(`${l} occurrences of repeated parts are not placed copies of their first occurrence on the geometry (mirrored, or read differently); they are imported as bodies of their own.`);
}
var Xt = 1e3;
function kt(e, t) {
  if (e !== void 0)
    return (typeof e != "string" || !e.length || e.length > Xt || [...e].some((n) => n.charCodeAt(0) < 32 || n.charCodeAt(0) === 127)) && O(`${t} must be a non-empty string of at most ${Xt} characters without control characters.`), e;
}
function Rr(e, t, n) {
  (!n || typeof n != "object") && O("exportStep options must be an object.");
  const o = kt(n.product, "The STEP product name");
  if (!Array.isArray(t)) {
    const s = F(t);
    return $("toStep", () => e.toStep(s, o === void 0 ? {} : { name: o }));
  }
  const r = t;
  r.length || O("exportStep needs at least one body.");
  const a = r.map((s, i) => {
    (!s || typeof s != "object") && O(`exportStep body ${i + 1} must be { solid, name?, color? }.`);
    const f = F(s.solid), l = kt(s.name, `The name of STEP body ${i + 1}`), u = s.color;
    u !== void 0 && (!Array.isArray(u) || u.length !== 3 || u.some((d) => typeof d != "number" || !(d >= 0 && d <= 1))) && O(`The colour of STEP body ${i + 1} must be [r, g, b] with each from 0 to 1.`);
    const c = s.placement === void 0 ? void 0 : Nr(s.placement, i);
    return { part: f, name: l, color: u, placement: c, solid: s.solid };
  });
  return a.some((s) => s.placement !== void 0) ? $r(e, a, o) : $("toStep", () => e.scope(() => {
    const s = a.map(({ part: f, name: l, color: u }) => {
      let c = l === void 0 ? f : f.named(l);
      return u !== void 0 && (c = c.colored([u[0], u[1], u[2]])), c;
    }), i = o ?? (a.length === 1 ? a[0].name : void 0);
    return e.toStep(s, i === void 0 ? {} : { name: i });
  }));
}
function Cr({ sm: e, solid: t }) {
  return {
    tessellate: (n, o = {}) => {
      const { tolerance: r, angle: a } = Ut(o);
      return $("mesh", () => e.scope(() => {
        const s = F(n).mesh(r, a), i = Float64Array.from(s.vertices), f = Uint32Array.from(s.triangles);
        return { positions: i, normals: To(i, f), indices: f };
      }));
    },
    exportStl: (n, o = {}) => {
      const { tolerance: r, angle: a } = Ut(o);
      return $("toStl", () => e.toStl(F(n), { tolerance: r, angle: a }));
    },
    exportStep: (n, o = {}) => Rr(e, n, o),
    importStep: (n) => ((typeof n != "string" || !n.length) && O("STEP input must be non-empty text."), $("fromStep", () => {
      const o = e.fromStep(n);
      if (Array.isArray(o) && o.length && o.every((r) => r instanceof e.Part)) {
        const r = o;
        return t("fromStep", r.length === 1 ? r[0] : e.fuse(r[0], ...r.slice(1)));
      }
      return t("fromStep", o);
    })),
    importStepBodies: (n, o = {}) => {
      const r = o.maxBodies ?? br;
      return (!Number.isInteger(r) || r < 1) && O("maxBodies must be a positive whole number."), Pr(e, n, r);
    }
  };
}
async function Dr(e = {}) {
  const t = await hr(e);
  e.guardSeconds !== void 0 && (e.guardSeconds >= 0 || O("guardSeconds must be 0 or more."), t.setGuardSeconds(e.guardSeconds)), t.setWarningHandler(En);
  const n = Ao(t);
  return {
    name: "@classcad/smlibwasm",
    version: t.version,
    licence: lr,
    profile: tr(t),
    ...pr(n),
    ...wr(n),
    ...vr(n),
    ...Mr(n),
    ...Er(n),
    ...Cr(n),
    memory: () => {
      const o = t.memoryUsage();
      return { used: o.used, heap: o.heap, handles: o.handles };
    },
    scope: (o) => t.scope(o),
    setGuardSeconds: (o) => (Number(o) >= 0 || O("The guard must be 0 or more seconds."), t.setGuardSeconds(o)),
    guardSeconds: () => t.GUARD_SECONDS,
    ...ut !== void 0 ? { maxMemoryBytes: ut } : {}
  };
}
const zr = "@crispcad/exact-kernel", Fr = "0.1.12", Lr = "smlib", Br = Object.freeze({ id: Lr, package: zr, version: Fr }), Ht = 16, jt = 2048, W = (e) => {
  throw new I("unsupported", e);
}, Se = (e) => {
  throw new I("invalid-input", e);
};
function Ee(e, t) {
  t < Ht && W(`${e} with ${t} segments is ambiguous for an exact kernel (a polygon or a circle?); use ${Ht}+ segments for a true circle, or polygon2d/polyhedron for a polygonal shape.`);
}
const Ur = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], dt = (e, t) => {
  const n = [];
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 4; r++)
      n.push(e[o * 4] * t[r] + e[o * 4 + 1] * t[4 + r] + e[o * 4 + 2] * t[8 + r] + (r === 3 ? e[o * 4 + 3] : 0));
  return n;
}, Ne = (e, t) => [0, 1, 2].map((n) => e[n * 4] * t[0] + e[n * 4 + 1] * t[1] + e[n * 4 + 2] * t[2] + e[n * 4 + 3]), Wt = (e) => [1, 0, 0, e[0], 0, 1, 0, e[1], 0, 0, 1, e[2]], Xr = (e) => [e[0], 0, 0, 0, 0, e[1], 0, 0, 0, 0, e[2], 0];
function Ze(e, t) {
  const n = Math.hypot(...e);
  n > 0 || Se("Rotation axis must be non-zero.");
  const [o, r, a] = e.map((u) => u / n), s = t * Math.PI / 180, i = Math.cos(s), f = Math.sin(s), l = 1 - i;
  return [l * o * o + i, l * o * r - f * a, l * o * a + f * r, 0, l * o * r + f * a, l * r * r + i, l * r * a - f * o, 0, l * o * a - f * r, l * r * a + f * o, l * a * a + i, 0];
}
const kr = (e) => dt(Ze([0, 0, 1], e[2]), dt(Ze([0, 1, 0], e[1]), Ze([1, 0, 0], e[0])));
function Hr(e) {
  const t = Math.hypot(...e);
  t > 0 || Se("Mirror normal must be non-zero.");
  const [n, o, r] = e.map((a) => a / t);
  return [1 - 2 * n * n, -2 * n * o, -2 * n * r, 0, -2 * n * o, 1 - 2 * o * o, -2 * o * r, 0, -2 * n * r, -2 * o * r, 1 - 2 * r * r, 0];
}
function jr(e) {
  const [t, n, o, , r, a, s, , i, f, l] = e, u = Math.max(-1, Math.min(1, (t + a + l - 1) / 2)), c = Math.acos(u);
  if (c < 1e-15)
    return null;
  let d = [f - s, o - i, r - n];
  return Math.hypot(...d) < 1e-9 && (d = [[t + 1, r, i], [n, a + 1, f], [o, s, l + 1]].reduce((x, y) => Math.hypot(...y) > Math.hypot(...x) ? y : x)), { axis: d, degrees: c * 180 / Math.PI };
}
function Wr(e) {
  const t = [0, 1, 2].map((s) => [e[s], e[4 + s], e[8 + s]]), n = t.map((s) => Math.hypot(...s));
  n.some((s) => !(s > 1e-12)) && Se("Affine matrix is singular.");
  for (const [s, i] of [[0, 1], [0, 2], [1, 2]]) {
    const f = t[s][0] * t[i][0] + t[s][1] * t[i][1] + t[s][2] * t[i][2];
    Math.abs(f) > 1e-9 * n[s] * n[i] && W("Affine transforms with shear (non-orthogonal columns) have no exact B-rep lowering here.");
  }
  const o = t[0][0] * (t[1][1] * t[2][2] - t[1][2] * t[2][1]) - t[1][0] * (t[0][1] * t[2][2] - t[0][2] * t[2][1]) + t[2][0] * (t[0][1] * t[1][2] - t[0][2] * t[1][1]), r = [n[0], n[1], o < 0 ? -n[2] : n[2]], a = [0, 1, 2].flatMap((s) => [e[s * 4] / r[0], e[s * 4 + 1] / r[1], e[s * 4 + 2] / r[2], 0]);
  return { scale: r, rotation: a, translate: [e[3], e[7], e[11]] };
}
function bn(e, t, n, o) {
  const r = e.map((s, i) => {
    if (!s)
      return 0;
    const f = o[i] - n[i];
    return f < 1e-12 && Se("Cannot resize a degenerate shape."), s / f;
  }), a = Math.max(...r) || 1;
  return r.map((s, i) => e[i] ? s : t?.[i] ? a : 1);
}
function le(e, t) {
  switch (t.kind) {
    case "empty":
      return null;
    case "polygon":
      return e.profile.polygon(t.contours);
    case "circle":
      return Ee("circle2d", t.segments), e.profile.circle(t.radius);
    case "rectangle":
      return e.profile.rectangle(t.size[0], t.size[1], t.center);
    case "move": {
      const n = le(e, t.profile);
      return n && e.profile.translate(n, t.vector);
    }
    case "rotate": {
      const n = le(e, t.profile);
      return n && e.profile.rotate(n, t.angle);
    }
    case "scale": {
      const n = le(e, t.profile);
      return n && e.profile.scale(n, t.vector);
    }
    case "affine": {
      const n = le(e, t.profile);
      if (!n)
        return null;
      const [o, r, a, s, i, f] = t.matrix, l = Math.hypot(o, s), u = Math.hypot(r, i);
      l > 1e-12 && u > 1e-12 || Se("2D affine matrix is singular."), Math.abs(o * r + s * i) > 1e-9 * l * u && W("2D affine transforms with shear have no exact lowering here.");
      const c = o * i - r * s;
      return e.profile.translate(e.profile.rotate(e.profile.scale(n, [l, c < 0 ? -u : u]), Math.atan2(s, o) * 180 / Math.PI), [a, f]);
    }
    case "resize": {
      const n = le(e, t.profile);
      if (!n)
        return null;
      const o = e.profile.bounds(n), r = bn(t.size, t.auto, o.min, o.max);
      return e.profile.scale(n, [r[0], r[1]]);
    }
    case "offset": {
      t.round && Ee("offset2d", t.segments);
      const n = le(e, t.profile);
      return n && e.profile.offset(n, t.distance, t.round);
    }
    case "text":
      return W("text2d needs a font outline path, and the exact kernel package ships no font.");
    case "minkowski":
      return W("minkowski2d has no exact lowering (planar Minkowski sums of curved profiles are not exposed by this kernel adapter).");
    case "union":
    case "subtract":
    case "intersect":
    case "hull": {
      const n = t.profiles.map((a) => le(e, a)), o = n.filter((a) => a !== null);
      if (t.kind === "union")
        return o.length ? e.profile.union(o[0], ...o.slice(1)) : null;
      if (t.kind === "hull")
        return o.length ? e.profile.hull(...o) : null;
      if (t.kind === "intersect")
        return n.some((a) => a === null) || !o.length ? null : e.profile.intersect(o[0], ...o.slice(1));
      if (!n[0])
        return null;
      const r = n.slice(1).filter((a) => a !== null);
      return r.length ? e.profile.subtract(n[0], ...r) : n[0];
    }
    default:
      return W(`Profile '${t.kind}' has no exact lowering.`);
  }
}
function $e(e) {
  switch (e.kind) {
    case "polygon":
      return e.contours.flat();
    case "rectangle": {
      const [t, n] = e.size, o = e.center ? -t / 2 : 0, r = e.center ? -n / 2 : 0;
      return [[o, r], [o + t, r], [o + t, r + n], [o, r + n]];
    }
    case "move":
      return $e(e.profile).map(([t, n]) => [t + e.vector[0], n + e.vector[1]]);
    case "scale":
      return $e(e.profile).map(([t, n]) => [t * e.vector[0], n * e.vector[1]]);
    case "rotate": {
      const t = e.angle * Math.PI / 180, n = Math.cos(t), o = Math.sin(t);
      return $e(e.profile).map(([r, a]) => [n * r - o * a, o * r + n * a]);
    }
    case "affine": {
      const t = e.matrix;
      return $e(e.profile).map(([n, o]) => [t[0] * n + t[1] * o + t[2], t[3] * n + t[4] * o + t[5]]);
    }
    case "union":
    case "hull":
      return e.profiles.flatMap($e);
    case "empty":
      return [];
    default:
      return W(`hull of an extruded '${e.kind}' profile has no exact lowering (only straight-edged profiles).`);
  }
}
function ht(e, t, n) {
  const o = (r, a) => ht(a, dt(t, r), n);
  switch (e.kind) {
    case "empty":
      return;
    case "union":
    case "hull":
      for (const r of e.shapes)
        ht(r, t, n);
      return;
    case "move":
      return o(Wt(e.vector), e.shape);
    case "rotate":
      return o(kr(e.vector), e.shape);
    case "scale":
      return o(Xr(e.vector), e.shape);
    case "mirror":
      return o(Hr(e.vector), e.shape);
    case "axisRotate":
      return o(Ze(e.vector, e.angle), e.shape);
    case "affine":
      return o(e.matrix.slice(0, 12), e.shape);
    case "repeat":
      for (let r = 0; r < e.count; r++)
        o(Wt(e.step.map((a) => a * r)), e.shape);
      return;
    case "box": {
      const [r, a, s] = e.size.map((i) => i / 2);
      for (const i of [-r, r])
        for (const f of [-a, a])
          for (const l of [-s, s])
            n.points.push(Ne(t, [i, f, l]));
      return;
    }
    case "polyhedron":
      for (const r of e.points)
        n.points.push(Ne(t, r));
      return;
    case "extrude":
      for (const [r, a] of e.points)
        for (const s of [0, e.height])
          n.points.push(Ne(t, [r, a, s]));
      return;
    case "profile-extrude": {
      e.twist !== 0 && W("hull of a twisted extrusion has no exact lowering.");
      for (const [r, a] of $e(e.profile))
        n.points.push(Ne(t, [r, a, 0])), n.points.push(Ne(t, [r * e.scaleTop[0], a * e.scaleTop[1], e.height]));
      return;
    }
    case "sphere": {
      Ee("sphere", e.segments);
      const r = [0, 1, 2].map((a) => Math.hypot(t[a], t[4 + a], t[8 + a]));
      Math.max(...r) - Math.min(...r) > 1e-12 * Math.max(...r) && W("hull of a non-uniformly scaled sphere (an ellipsoid) has no exact lowering."), n.spheres.push({ centre: Ne(t, [0, 0, 0]), radius: e.radius * r[0] });
      return;
    }
    default:
      W(`hull of '${e.kind}' has no exact lowering (supported: polyhedral solids, or equal spheres at the corners of a box).`);
  }
}
function Gr(e, t) {
  const n = { points: [], spheres: [] };
  for (const d of t)
    ht(d, Ur, n);
  if (n.points.length && n.spheres.length && W("hull mixing spheres and polyhedral solids has no exact lowering."), n.points.length) {
    const d = vn(n.points);
    return e.polyhedron(d.points, d.faces);
  }
  if (!n.spheres.length)
    return null;
  const o = n.spheres[0].radius;
  n.spheres.some((d) => Math.abs(d.radius - o) > 1e-12 * o) && W("hull of spheres with different radii has no exact lowering.");
  const r = n.spheres.map((d) => d.centre), a = [0, 1, 2].map((d) => Math.min(...r.map((m) => m[d]))), s = [0, 1, 2].map((d) => Math.max(...r.map((m) => m[d]))), i = s.map((d, m) => d - a[m]), f = 1e-9 * Math.max(1, ...i);
  if (i.every((d) => d <= f))
    return e.translate(e.sphere(o), a);
  const l = (d) => [d & 1 ? s[0] : a[0], d & 2 ? s[1] : a[1], d & 4 ? s[2] : a[2]];
  (![0, 1, 2, 3, 4, 5, 6, 7].every((d) => r.some((m) => m.every((x, y) => Math.abs(x - l(d)[y]) <= f))) || i.some((d) => d <= f)) && W("hull of spheres is lowered exactly only when the centres span an axis-aligned box (an all-edge fillet).");
  const c = e.box(i.map((d) => d + 2 * o));
  return e.translate(e.fillet(c, o, "all"), a.map((d, m) => d + i[m] / 2));
}
function Sn(e, t, n) {
  const o = e.profile.bounds(t), r = o.max[0] <= 0;
  o.min[0] < -1e-8 && !r && Se("Revolved profiles must stay on one side of the radial axis.");
  const a = Math.abs(n);
  a > 360 && Se("Revolution angle exceeds 360 degrees.");
  let s = e.revolve(r ? e.profile.scale(t, [-1, 1]) : t, n);
  return r && a !== 360 && (s = e.rotate(s, [0, 0, 1], 180)), s;
}
function Vr(e, t, n) {
  const { scale: o, rotation: r, translate: a } = Wr(n);
  let s = o.every((f) => Math.abs(f - 1) < 1e-15) ? t : e.scale(t, o);
  const i = jr(r);
  return i && (s = e.rotate(s, i.axis, i.degrees)), a.some((f) => f !== 0) ? e.translate(s, a) : s;
}
function vt(e, t) {
  const n = (o) => vt(e, o);
  switch (t.kind) {
    case "empty":
      return null;
    case "box":
      return e.box(t.size);
    case "cylinder":
      return Ee("cylinder", t.segments), e.cylinder(t.radius, t.height);
    case "frustum":
      return Ee("frustum", t.segments), e.cone(t.bottom, t.top, t.height);
    case "sphere":
      return Ee("sphere", t.segments), e.sphere(t.radius);
    case "extrude":
      return e.extrude(e.profile.polygon([t.points]), t.height);
    case "profile-extrude": {
      t.twist !== 0 && W("Twisted extrusions (extrudeProfile twist) have no exact lowering yet (would need a helical sweep)."), (t.scaleTop[0] !== 1 || t.scaleTop[1] !== 1) && W("Tapered extrusions (extrudeProfile top scale) have no exact lowering yet (would need a ruled loft).");
      const o = le(e, t.profile);
      return o && e.extrude(o, t.height);
    }
    case "revolve": {
      if (Ee("revolve", t.segments), t.angle === 0)
        return null;
      const o = le(e, t.profile);
      return o && Sn(e, o, t.angle);
    }
    case "polyhedron": {
      if (t.smooth)
        return Zr(e, t.smooth, t.closest);
      if (t.ruled)
        return Kr(e, t.closest ?? t.ruled, t.points, t.faces, t.closest ? "closest" : "authored");
      if (t.faces.length > jt && W(`A polyhedron of ${t.faces.length} faces exceeds the exact faceted-solid budget (${jt} faces).`), Zo(t.points, t.faces)) {
        const o = vn(t.points);
        return e.polyhedron(o.points, o.faces);
      }
      return e.polyhedron(t.points, t.faces);
    }
    case "union":
    case "subtract":
    case "intersect": {
      const o = (f) => f.kind === "union" ? f.shapes.flatMap(o) : [f], a = (t.kind === "subtract" ? [t.shapes[0], ...t.shapes.slice(1).flatMap(o)] : t.shapes).map(n), s = a.filter((f) => f !== null);
      if (t.kind === "union")
        return s.length ? e.union(s[0], ...s.slice(1)) : null;
      if (t.kind === "intersect")
        return a.some((f) => f === null) || !s.length ? null : e.intersect(s[0], ...s.slice(1));
      if (!a[0])
        return null;
      const i = a.slice(1).filter((f) => f !== null);
      return i.length ? e.subtract(a[0], ...i) : a[0];
    }
    case "hull":
      return Gr(e, t.shapes);
    case "minkowski":
      return W("minkowski has no exact lowering (a general Minkowski sum is not a B-rep operation of this adapter; use fillet/offset intent instead).");
    case "move": {
      const o = n(t.shape);
      return o && e.translate(o, t.vector);
    }
    case "rotate": {
      const o = n(t.shape);
      if (!o)
        return null;
      let r = o;
      for (const [a, s] of [[[1, 0, 0], t.vector[0]], [[0, 1, 0], t.vector[1]], [[0, 0, 1], t.vector[2]]])
        s && (r = e.rotate(r, a, s));
      return r;
    }
    case "scale": {
      const o = n(t.shape);
      return o && e.scale(o, t.vector);
    }
    case "mirror": {
      const o = n(t.shape);
      return o && e.mirror(o, t.vector);
    }
    case "axisRotate": {
      const o = n(t.shape);
      return o && (t.angle ? e.rotate(o, t.vector, t.angle) : o);
    }
    case "affine": {
      const o = n(t.shape);
      return o && Vr(e, o, t.matrix.slice(0, 12));
    }
    case "resize": {
      const o = n(t.shape);
      if (!o)
        return null;
      const r = e.bbox(o);
      return e.scale(o, bn(t.vector, t.auto, r.min, r.max));
    }
    case "repeat": {
      const o = t.count >= 1 ? n(t.shape) : null;
      if (!o)
        return null;
      const r = Array.from({ length: t.count }, (a, s) => s === 0 ? o : e.translate(o, t.step.map((i) => i * s)));
      return r.length > 1 ? e.union(r[0], ...r.slice(1)) : r[0];
    }
    default:
      return W(`CAD Script '${t.kind}' has no exact lowering.`);
  }
}
function Yr(e, t) {
  let n = 0;
  for (const o of t)
    for (let r = 1; r + 1 < o.length; r++) {
      const a = e[o[0]], s = e[o[r]], i = e[o[r + 1]];
      n += a[0] * (s[1] * i[2] - s[2] * i[1]) - a[1] * (s[0] * i[2] - s[2] * i[0]) + a[2] * (s[0] * i[1] - s[1] * i[0]);
    }
  return n / 6;
}
function Kr(e, t, n, o, r = "authored") {
  const a = e.loft(t.map((f) => ({ profile: e.profile.polygon([f.map((l) => [l[0], l[1]])]), at: [0, 0, f[0][2]] })), r === "closest" ? { ruled: !0, pairing: r } : { ruled: !0 }), s = Yr(n, o), i = e.volume(a);
  if (!(Math.abs(i - s) <= 1e-7 * Math.abs(s)))
    throw a.dispose(), new I("kernel-failure", `The ruled loft's volume ${i} differs from its faceted volume ${s}; the kernel did not keep the vertex correspondence.`);
  return a;
}
function Zr(e, t, n) {
  const o = e.loft((n ?? t).map((s) => ({ profile: e.profile.polygon([s.map((i) => [i[0], i[1]])]), at: [0, 0, s[0][2]] })), n ? { ruled: !1, pairing: "closest" } : { ruled: !1 }), r = zn(Fn(t)), a = e.volume(o);
  if (!(Math.abs(a - r) <= 1e-7 * Math.abs(r)))
    throw o.dispose(), new I("kernel-failure", `The smooth loft's volume ${a} differs from the volume ${r} of the surface CAD Script defines; the kernel built another surface.`);
  return o;
}
function Vs(e, t) {
  let n;
  try {
    n = cn(t).shape;
  } catch (r) {
    throw r instanceof Dn ? new I("invalid-input", `CAD Script: ${r.message}`, { cause: r }) : r;
  }
  const o = e.scope(() => vt(e, n));
  if (!o)
    throw new I("invalid-input", "The program produces no solid.");
  if (!(e.volume(o) > 0))
    throw o.dispose(), new I("kernel-failure", "The exact result has no positive volume.");
  return o;
}
const Ys = (e) => ({ version: 1, language: "brickwright-cad-script", source: e, parameters: {} }), Oe = 1048576, Tn = 4, Qr = Object.freeze({ maxFeatureEdges: 400, maxShellFaces: 160, maxMemoryBytes: 512 * Oe, recycleAboveBytes: 192 * Oe, requestTimeoutMs: 6e4, maxStepImportBytes: 4 * Oe }), Ks = Object.freeze({ maxFeatureEdges: 1e3, maxShellFaces: 500, maxMemoryBytes: 2048 * Oe, recycleAboveBytes: 512 * Oe, requestTimeoutMs: 12e4, maxStepImportBytes: 16 * Oe }), Zs = Object.freeze({ maxFeatureEdges: 1 / 0, maxShellFaces: 1 / 0, maxMemoryBytes: 1 / 0, recycleAboveBytes: 1 / 0, requestTimeoutMs: 1 / 0, maxStepImportBytes: 1 / 0 });
function Qs(e, t = Qr) {
  const n = { ...t };
  for (const o of Object.keys(t)) {
    const r = e?.[o];
    typeof r == "number" && r > 0 && (n[o] = r);
  }
  return Object.freeze(n);
}
function Jr(e) {
  const t = e.requestTimeoutMs;
  return Number.isFinite(t) && t > 0 ? Math.max(1, Math.floor(t / 2e3)) : void 0;
}
function qr(e) {
  const t = Jr(e);
  return { ...Number.isFinite(e.maxMemoryBytes) && e.maxMemoryBytes > 0 ? { maxMemoryBytes: e.maxMemoryBytes } : {}, ...t !== void 0 ? { guardSeconds: t } : {} };
}
const es = (e) => {
  const t = e.part;
  return t && typeof t.faces == "function" ? t : void 0;
};
function ts(e, t) {
  const [n, o, r] = t.faceNormal, a = Math.hypot(n, o, r);
  if (!(a > 0))
    return;
  const s = [n / a, o / a, r / a], i = e.filter((l) => {
    if (l.isPlanar === !1 || l.isPlanar === void 0 && l.geomType !== "plane")
      return !1;
    const u = l.normalAt();
    return u.x * s[0] + u.y * s[1] + u.z * s[2] > 1 - 1e-9;
  });
  if (!t.outermost)
    return i.length === 1 ? i[0] : void 0;
  const f = (l) => {
    const u = l.center?.();
    return u ? u.x * s[0] + u.y * s[1] + u.z * s[2] : 0;
  };
  return i.sort((l, u) => f(u) - f(l))[0];
}
function ns(e, t, n = "all") {
  const o = es(e);
  if (!o)
    return;
  const r = [...o.faces()];
  let a;
  if (t !== "shell" && n !== "all" && "edgeIndices" in n) {
    if (!o.edges)
      return;
    const f = [...o.edges()];
    a = n.edgeIndices.map((l) => f[l]).filter(Boolean);
  } else if (t !== "shell" && n !== "all") {
    const f = ts(r, n);
    if (!f)
      return { edges: 0, curvedEdges: 0, faces: r.length, weightedEdges: 0 };
    a = f.edges();
  } else if (o.edges)
    a = o.edges();
  else {
    const f = /* @__PURE__ */ new Map();
    let l = 0;
    for (const u of r)
      for (const c of u.edges())
        f.set(c._identity?.() ?? String(l++), c);
    a = f.values();
  }
  let s = 0, i = 0;
  for (const f of a)
    s++, f.geomType !== "line" && i++;
  return { edges: s, curvedEdges: i, faces: r.length, weightedEdges: s - i + Tn * i };
}
function os(e, t, n, o) {
  if (!Number.isFinite(o.maxFeatureEdges) && !Number.isFinite(o.maxShellFaces))
    return;
  const r = ns(e, t, n);
  if (r) {
    if (t === "shell") {
      if (r.faces > o.maxShellFaces)
        throw new I("unsupported", N`Shelling a body with ${r.faces} faces is too much for the exact kernel on this device, which allows ${o.maxShellFaces}. Shell a simpler body, or add the holes after shelling.`);
    } else if (r.weightedEdges > o.maxFeatureEdges) {
      const a = Math.floor(o.maxFeatureEdges / Tn), s = o.maxFeatureEdges;
      throw new I("unsupported", t === "fillet" ? N`Rounding ${r.edges} edges (${r.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${a} curved or ${s} straight edges per feature. Choose a face with fewer edges.` : N`Beveling ${r.edges} edges (${r.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${a} curved or ${s} straight edges per feature. Choose a face with fewer edges.`);
    }
    return r;
  }
}
const rs = 8, ne = (e, t, n) => (t.x - e.x) * (n.y - e.y) - (t.y - e.y) * (n.x - e.x), De = (e, t) => e.x === t.x && e.y === t.y;
function ss(e, t) {
  let n = 0;
  for (let o = 0, r = t.length - 1; o < t.length; r = o++)
    n += e[2 * t[r]] * e[2 * t[o] + 1] - e[2 * t[o]] * e[2 * t[r] + 1];
  return n / 2;
}
function Gt(e, t, n) {
  let o, r;
  for (const a of t) {
    const s = { i: a, x: e[2 * a], y: e[2 * a + 1], removed: !1 };
    o ? (r.next = s, s.prev = r) : o = s, r = s, n.push(s);
  }
  return r.next = o, o.prev = r, o;
}
function it(e, t) {
  const n = e.prev, o = e.next;
  return ne(n, e, o) >= 0 ? ne(e, o, t) > 0 && ne(e, t, n) > 0 : !(ne(e, n, t) > 0 && ne(e, t, o) > 0);
}
function An(e, t, n, o, r) {
  const a = ne(e, t, o), s = ne(t, n, o), i = ne(n, e, o);
  return r ? a > 0 && s > 0 && i > 0 : a >= 0 && s >= 0 && i >= 0;
}
function as(e, t, n) {
  const o = { ...e }, r = { ...t }, a = e.next, s = t.prev;
  e.next = t, t.prev = e, o.next = a, a.prev = o, r.next = o, o.prev = r, s.next = r, r.prev = s, n.push(o, r);
}
function is(e, t) {
  let n, o = 1 / 0, r = t;
  do {
    const l = r.next;
    if (r.y <= e.y && e.y < l.y || l.y <= e.y && e.y < r.y) {
      const u = r.y === e.y ? r.x : l.y === e.y ? l.x : r.x + (e.y - r.y) * (l.x - r.x) / (l.y - r.y);
      if (u === e.x)
        return;
      u > e.x && u < o && (o = u, n = r.y === e.y ? r : l.y === e.y ? l : r.x > l.x ? r : l);
    }
    r = l;
  } while (r !== t);
  if (!n)
    return;
  const a = { x: o, y: e.y };
  let s = n, i = -1 / 0, f = 1 / 0;
  if (n.x !== o || n.y !== e.y) {
    i = (n.x - e.x) / Math.hypot(n.x - e.x, n.y - e.y), f = Math.hypot(n.x - e.x, n.y - e.y);
    const [l, u, c] = ne(e, a, n) > 0 ? [e, a, n] : [e, n, a];
    r = t;
    do {
      if (r !== n && !De(r, n) && An(l, u, c, r, !1) && !(r.x === e.x && r.y === e.y)) {
        const d = Math.hypot(r.x - e.x, r.y - e.y), m = (r.x - e.x) / d;
        (m > i || m === i && d < f) && it(r, e) && (s = r, i = m, f = d);
      }
      r = r.next;
    } while (r !== t);
  }
  if (!it(s, e)) {
    r = t;
    do {
      if (De(r, s) && it(r, e))
        return r;
      r = r.next;
    } while (r !== t);
    return;
  }
  return s;
}
function cs(e, t) {
  if (!t.length || t.some((w) => w.length < 3))
    return null;
  const n = [], o = t.map((w) => ss(e, w));
  if (!(Math.abs(o[0]) > 0))
    return null;
  const r = t.map((w, E) => E === 0 == o[E] > 0 ? w : [...w].reverse()), a = Gt(e, r[0], n), s = r.slice(1).map((w) => {
    const E = Gt(e, w, n);
    let S = E, P = E.next;
    for (; P !== E; )
      (P.x > S.x || P.x === S.x && P.y > S.y) && (S = P), P = P.next;
    return S;
  });
  s.sort((w, E) => E.x - w.x || E.y - w.y);
  for (const w of s) {
    const E = is(w, a);
    if (!E)
      return null;
    as(E, w, n);
  }
  let i = 1 / 0, f = 1 / 0, l = -1 / 0, u = -1 / 0;
  for (const w of n)
    w.x < i && (i = w.x), w.y < f && (f = w.y), w.x > l && (l = w.x), w.y > u && (u = w.y);
  const c = Math.max(1, Math.min(1024, Math.ceil(Math.sqrt(n.length / 2)))), d = (l - i) / c || 1, m = (u - f) / c || 1, x = (w, E, S) => Math.min(c - 1, Math.max(0, Math.floor((w - E) / S))), y = Array.from({ length: c * c }, () => []);
  for (const w of n)
    y[x(w.y, f, m) * c + x(w.x, i, d)].push(w);
  const g = (w, E) => {
    const S = w.prev, P = w.next, _ = ne(S, w, P);
    if (E ? _ < 0 : _ <= 0)
      return !1;
    const R = x(Math.min(S.x, w.x, P.x), i, d), D = x(Math.max(S.x, w.x, P.x), i, d), C = x(Math.min(S.y, w.y, P.y), f, m), L = x(Math.max(S.y, w.y, P.y), f, m);
    for (let U = C; U <= L; U++)
      for (let B = R; B <= D; B++)
        for (const z of y[U * c + B])
          if (!(z.removed || z === S || z === w || z === P || De(z, S) || De(z, w) || De(z, P)) && An(S, w, P, z, !1))
            return !1;
    return !0;
  }, h = [];
  let p = a, v = p, T = !1, b = 0;
  {
    let w = a;
    do
      b++, w = w.next;
    while (w !== a);
  }
  for (; b > 3; ) {
    if (g(p, T)) {
      h.push(p.prev.i, p.i, p.next.i), p.removed = !0, p.prev.next = p.next, p.next.prev = p.prev, b--, p = p.next, v = p, T = !1;
      continue;
    }
    if (p = p.next, p === v) {
      if (T)
        return null;
      T = !0;
    }
  }
  if (ne(p.prev, p, p.next) < 0)
    return null;
  h.push(p.prev.i, p.i, p.next.i);
  const A = o.reduce((w, E, S) => w + (S === 0 ? Math.abs(E) : -Math.abs(E)), 0);
  let M = 0;
  for (let w = 0; w < h.length; w += 3) {
    const E = h[w], S = h[w + 1], P = h[w + 2];
    M += ((e[2 * S] - e[2 * E]) * (e[2 * P + 1] - e[2 * E + 1]) - (e[2 * S + 1] - e[2 * E + 1]) * (e[2 * P] - e[2 * E])) / 2;
  }
  return Math.abs(M - A) <= 1e-9 * Math.abs(o[0]) + 1e-12 ? h : null;
}
const In = (e) => {
  const t = e.part;
  return t && typeof t.faces == "function" ? t : void 0;
};
class Ue {
  constructor() {
    J(this, "buckets", /* @__PURE__ */ new Map());
  }
  static hash(t, n, o) {
    return Math.imul(t | 0, 73856093) ^ Math.imul(n | 0, 19349663) ^ Math.imul(o | 0, 83492791) ^ Math.imul(Math.floor(t / 4294967296) | 0, 2654435761);
  }
  get(t, n, o) {
    const r = this.buckets.get(Ue.hash(t, n, o));
    if (r) {
      for (let a = 0; a < r.length; a += 4)
        if (r[a] === t && r[a + 1] === n && r[a + 2] === o)
          return r[a + 3];
    }
  }
  set(t, n, o, r) {
    const a = Ue.hash(t, n, o), s = this.buckets.get(a);
    s ? s.push(t, n, o, r) : this.buckets.set(a, [t, n, o, r]);
  }
}
const ge = (e, t) => e * 67108864 + t, tt = class tt {
  constructor() {
    J(this, "positions", []);
    J(this, "cells", new Ue());
  }
  add(t, n, o) {
    const r = tt.Q, a = Math.round(t / r), s = Math.round(n / r), i = Math.round(o / r);
    let f = this.cells.get(a, s, i);
    if (f !== void 0)
      return f;
    const l = t / r - a, u = n / r - s, c = o / r - i, d = Math.abs(l) > 0.4 ? Math.sign(l) : 0, m = Math.abs(u) > 0.4 ? Math.sign(u) : 0, x = Math.abs(c) > 0.4 ? Math.sign(c) : 0;
    if (d || m || x) {
      for (const y of d ? [0, d] : [0])
        for (const g of m ? [0, m] : [0])
          for (const h of x ? [0, x] : [0])
            if (f = this.cells.get(a + y, s + g, i + h), f !== void 0)
              return this.cells.set(a, s, i, f), f;
    }
    return f = this.positions.length / 3, this.positions.push(t, n, o), this.cells.set(a, s, i, f), f;
  }
};
J(tt, "Q", 1e-6);
let pt = tt;
function ls(e) {
  const t = In(e);
  if (!t)
    return !1;
  for (const n of t.faces())
    if (n.geomType === "plane" && n.wires().length >= rs)
      return !0;
  return !1;
}
function Xe(e, t, n) {
  const o = In(t);
  if (!o)
    return;
  const r = [...o.faces()], a = new pt(), s = [], i = n.faces ? [] : void 0, f = i ? new Map(r.map((h, p) => [h._identity(), p])) : void 0;
  let l = 0;
  const u = (h) => {
    if (i && f)
      for (l = f.get(h._identity()); i.length < s.length / 3; )
        i.push(l);
  }, c = /* @__PURE__ */ new Map(), d = (h) => {
    const p = new Uint32Array(h.vertices.length / 3);
    for (let b = 0; b < p.length; b++)
      p[b] = a.add(h.vertices[3 * b], h.vertices[3 * b + 1], h.vertices[3 * b + 2]);
    const v = /* @__PURE__ */ new Set(), T = [];
    for (let b = 0; b < h.triangles.length; b += 3) {
      const A = p[h.triangles[b]], M = p[h.triangles[b + 1]], w = p[h.triangles[b + 2]];
      A === M || M === w || w === A || (s.push(A, M, w), v.add(ge(A, M)), v.add(ge(M, w)), v.add(ge(w, A)));
    }
    for (const b of v) {
      const A = Math.floor(b / 67108864), M = b - A * 67108864;
      v.has(ge(M, A)) || T.push([A, M]);
    }
    return T;
  }, m = [], x = n.bands !== !1 ? us(r, n) : /* @__PURE__ */ new Map();
  for (const h of r) {
    if (h.geomType === "plane") {
      m.push(h);
      continue;
    }
    c.set(h._identity(), d(x.get(h._identity()) ?? h.mesh(n.tolerance, n.angleDeg))), u(h);
  }
  const y = x.size;
  let g = 0;
  for (const h of m) {
    const p = hs(h, a, c), v = h.normalAt(), T = [v.x, v.y, v.z], b = Math.abs(T[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], A = nt(be(b, T)), M = be(T, A);
    let w = null;
    if (p && p.length === h.wires().length) {
      const E = [...new Set(p.flat())], S = new Map(E.map((R, D) => [R, D])), P = new Float64Array(2 * E.length);
      E.forEach((R, D) => {
        const C = a.positions;
        P[2 * D] = C[3 * R] * A[0] + C[3 * R + 1] * A[1] + C[3 * R + 2] * A[2], P[2 * D + 1] = C[3 * R] * M[0] + C[3 * R + 1] * M[1] + C[3 * R + 2] * M[2];
      });
      const _ = cs(P, p.map((R) => R.map((D) => S.get(D))));
      _ && (w = _.map((R) => E[R]));
    }
    w ? s.push(...w) : (g++, d(h.mesh(n.tolerance, n.angleDeg))), u(h);
  }
  return { positions: a.positions, indices: s, planar: m.length - g, planarFallbacks: g, bands: y, ...i ? { faceOf: i } : {} };
}
const fs = (e, t) => `${Math.round(e.x * 1e6)},${Math.round(e.y * 1e6)},${Math.round(e.z * 1e6)},${Math.round(t * 1e6)}`, ve = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], _e = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]];
function us(e, t) {
  const n = /* @__PURE__ */ new Map();
  for (const r of e) {
    const a = r.geomType;
    if (a !== "cylinder" && a !== "cone" && a !== "torus" && a !== "revolution")
      continue;
    const s = [...r.edges()], i = r._identity();
    if (s.length !== 2)
      continue;
    const f = [], l = [], u = [];
    for (const d of s) {
      if (d.geomType !== "circle" || !d.isClosed)
        break;
      const m = [...d.faces()].filter((h) => h._identity() !== i);
      if (m.length !== 1)
        break;
      const x = d.arcCenter, y = d.normal, g = d.radius;
      if (!(g > 0))
        break;
      f.push({ center: [x.x, x.y, x.z], radius: g, normal: nt([y.x, y.y, y.z]) }), l.push(fs(x, g)), u.push(m[0]);
    }
    if (f.length !== 2 || l[0] === l[1] || Math.abs(ve(f[0].normal, f[1].normal)) < 1 - 1e-9)
      continue;
    let c;
    try {
      c = [0.5, 0.1, 0.25, 0.4, 0.6, 0.75, 0.9].map((d) => {
        const m = r.positionAt(d, d);
        return [m.x, m.y, m.z];
      });
    } catch {
      continue;
    }
    n.set(i, { face: r, id: i, keys: l, others: u, circles: f, samples: c });
  }
  const o = /* @__PURE__ */ new Map();
  for (; ; ) {
    for (let f = !0; f; ) {
      f = !1;
      for (const [l, u] of n)
        u.others.some((c) => c.geomType !== "plane" && !n.has(c._identity())) && (n.delete(l), f = !0);
    }
    const r = /* @__PURE__ */ new Map(), a = (f) => {
      let l = r.get(f) ?? f;
      for (; l !== (r.get(l) ?? l); )
        l = r.get(l);
      return r.set(f, l), l;
    };
    for (const f of n.values()) {
      const l = a(f.keys[0]), u = a(f.keys[1]);
      l !== u && r.set(l, u);
    }
    const s = /* @__PURE__ */ new Map();
    for (const f of n.values()) {
      const l = a(f.keys[0]), u = s.get(l);
      u ? u.push(f) : s.set(l, [f]);
    }
    const i = [];
    o.clear();
    for (const f of s.values()) {
      const l = ds(f, t);
      if (l)
        for (const [u, c] of l)
          o.set(u, c);
      else
        i.push(...f.map((u) => u.id));
    }
    if (!i.length)
      return o;
    for (const f of i)
      n.delete(f);
  }
}
function ds(e, t) {
  const n = e[0].circles[0].center, o = e[0].circles[0].normal, r = Math.max(1, ...e.flatMap((g) => g.circles.map((h) => h.radius))), a = (g) => {
    const h = _e(g, n), p = ve(h, o);
    return [Math.hypot(h[0] - p * o[0], h[1] - p * o[1], h[2] - p * o[2]), p];
  }, s = t.angleDeg * Math.PI / 180, i = /* @__PURE__ */ new Map();
  for (const g of e) {
    for (const U of g.circles) {
      if (Math.abs(ve(U.normal, o)) < 1 - 1e-9)
        return;
      const B = _e(U.center, n), z = ve(B, o);
      if (Math.hypot(B[0] - z * o[0], B[1] - z * o[1], B[2] - z * o[2]) > 1e-7 * r)
        return;
    }
    const [h, p] = [g.circles[0].radius, ve(_e(g.circles[0].center, n), o)], [v, T] = [g.circles[1].radius, ve(_e(g.circles[1].center, n), o)], b = 1e-6 * r, A = g.samples.map(a), [M, w] = A[0];
    let E;
    const S = v - h, P = T - p, _ = M - h, R = w - p, D = 2 * (S * R - P * _), C = Math.hypot(S, P);
    if (!(C > b))
      return;
    const L = Math.abs(D) / C <= 2 * b;
    if (L || g.face.geomType === "cylinder" || g.face.geomType === "cone") {
      if (!L)
        return;
      for (const [U, B] of A)
        if (Math.abs((U - h) * P - (B - p) * S) / C > b)
          return;
      if (g.face.geomType === "cylinder" && (Math.abs(h - v) > b || Math.abs(g.face.radius - h) > b))
        return;
      E = [[h, p], [v, T]];
    } else {
      const U = S * S + P * P, B = _ * _ + R * R, z = (R * U - P * B) / D, ae = (S * B - _ * U) / D, ot = h + z, rt = p + ae, Te = Math.hypot(z, ae);
      if (!(Te > b) || !Number.isFinite(Te))
        return;
      for (const [ie, ee] of A)
        if (Math.abs(Math.hypot(ie - ot, ee - rt) - Te) > b)
          return;
      const Re = (ie, ee) => Math.atan2(ee - rt, ie - ot), He = (ie) => (ie % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), Ae = Re(h, p);
      let ye = He(Re(v, T) - Ae);
      He(Re(M, w) - Ae) > ye && (ye -= 2 * Math.PI);
      for (const [ie, ee] of A)
        if ((ye > 0 ? He(Re(ie, ee) - Ae) : He(Ae - Re(ie, ee))) > Math.abs(ye) + 1e-9)
          return;
      const On = Math.min(s, 2 * Math.acos(Math.max(-1, 1 - t.tolerance / Te))), je = Math.max(1, Math.ceil(Math.abs(ye) / On - 1e-9));
      E = Array.from({ length: je + 1 }, (ie, ee) => ee === 0 ? [h, p] : ee === je ? [v, T] : [ot + Te * Math.cos(Ae + ye * ee / je), rt + Te * Math.sin(Ae + ye * ee / je)]);
    }
    if (E.some(([U]) => !(U > b)))
      return;
    i.set(g.id, E);
  }
  const f = [...i.values()].flat().map(([g]) => g), l = Math.max(8, Math.ceil(360 / t.angleDeg - 1e-9), ...f.map((g) => Math.ceil(Math.PI / Math.max(Math.acos(Math.max(-1, 1 - t.tolerance / g)), 1e-9))));
  if (l > 4096)
    return;
  const u = Math.abs(o[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], c = nt(be(u, o)), d = be(o, c), m = Array.from({ length: l }, (g, h) => Math.cos(2 * Math.PI * h / l)), x = Array.from({ length: l }, (g, h) => Math.sin(2 * Math.PI * h / l)), y = /* @__PURE__ */ new Map();
  for (const g of e) {
    const h = i.get(g.id), p = new Float64Array(3 * l * h.length);
    h.forEach(([C, L], U) => {
      for (let B = 0; B < l; B++)
        for (let z = 0; z < 3; z++)
          p[3 * (U * l + B) + z] = n[z] + L * o[z] + C * (m[B] * c[z] + x[B] * d[z]);
    });
    const v = Math.floor((h.length - 1) / 2), T = v * l, b = T + 1, A = T + l + 1, M = (C) => [p[3 * C], p[3 * C + 1], p[3 * C + 2]], w = M(T), E = M(b), S = M(A), P = [0, 1, 2].map((C) => (w[C] + E[C] + S[C]) / 3);
    let _;
    try {
      _ = g.face.normalAt(P);
    } catch {
      return;
    }
    const R = ve(be(_e(E, w), _e(S, w)), [_.x, _.y, _.z]);
    if (!R)
      return;
    const D = new Uint32Array(6 * l * (h.length - 1));
    for (let C = 0; C + 1 < h.length; C++)
      for (let L = 0; L < l; L++) {
        const U = C * l + L, B = C * l + (L + 1) % l, z = U + l, ae = B + l;
        D.set(R > 0 ? [U, B, ae, U, ae, z] : [U, ae, B, U, z, ae], 6 * (C * l + L));
      }
    y.set(g.id, { vertices: p, triangles: D });
  }
  return y;
}
const be = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], nt = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return e.map((n) => n / t);
};
function hs(e, t, n) {
  const o = e._identity(), r = e.normalAt(), a = /* @__PURE__ */ new Set(), s = t.positions;
  let i;
  const f = /* @__PURE__ */ new Set();
  for (const b of e.edges()) {
    const A = [...b.faces()].filter((w) => w._identity() !== o);
    if (A.length !== 1)
      return;
    const M = A[0];
    if (M.geomType === "plane") {
      if (!(b._isStraight ? b._isStraight() : b.geomType === "line"))
        return;
      const w = b.start, E = b.end, S = t.add(w.x, w.y, w.z), P = t.add(E.x, E.y, E.z);
      i ?? (i = r.x * w.x + r.y * w.y + r.z * w.z), S !== P && a.add(S < P ? `${S},${P}` : `${P},${S}`);
    } else if (f.add(M._identity()), i === void 0) {
      const w = b.start;
      i = r.x * w.x + r.y * w.y + r.z * w.z;
    }
  }
  if (i === void 0)
    return;
  const l = 2e-5 + 1e-9 * Math.abs(i), u = (b) => Math.abs(r.x * s[3 * b] + r.y * s[3 * b + 1] + r.z * s[3 * b + 2] - i) <= l;
  for (const b of f) {
    const A = n.get(b);
    if (!A)
      return;
    for (const [M, w] of A)
      u(M) && u(w) && a.add(M < w ? `${M},${w}` : `${w},${M}`);
  }
  const c = /* @__PURE__ */ new Map();
  for (const b of a) {
    const [A, M] = b.split(",").map(Number);
    for (const [w, E] of [[A, M], [M, A]]) {
      const S = c.get(w);
      S ? S.push(E) : c.set(w, [E]);
    }
  }
  for (const b of c.values())
    if (b.length !== 2)
      return;
  const d = [], m = /* @__PURE__ */ new Set();
  for (const b of c.keys()) {
    if (m.has(b))
      continue;
    const A = [b];
    m.add(b);
    let M = b, w = c.get(b)[0];
    for (; w !== b; ) {
      if (m.has(w))
        return;
      A.push(w), m.add(w);
      const [E, S] = c.get(w), P = E === M ? S : E;
      M = w, w = P;
    }
    if (A.length < 3)
      return;
    d.push(A);
  }
  const x = Math.abs(r.x) < 0.9 ? [1, 0, 0] : [0, 1, 0], y = [r.x, r.y, r.z], g = nt(be(x, y)), h = be(y, g), p = (b) => {
    let A = 0;
    for (let M = 0, w = b.length - 1; M < b.length; w = M++) {
      const E = b[w], S = b[M], P = s[3 * E] * g[0] + s[3 * E + 1] * g[1] + s[3 * E + 2] * g[2], _ = s[3 * E] * h[0] + s[3 * E + 1] * h[1] + s[3 * E + 2] * h[2], R = s[3 * S] * g[0] + s[3 * S + 1] * g[1] + s[3 * S + 2] * g[2], D = s[3 * S] * h[0] + s[3 * S + 1] * h[1] + s[3 * S + 2] * h[2];
      A += P * D - R * _;
    }
    return Math.abs(A);
  }, v = d.map(p), T = v.indexOf(Math.max(...v));
  return [d[T], ...d.filter((b, A) => A !== T)];
}
const ct = (e) => {
  const t = Math.round(e * 1e6) / 1e6;
  return Object.is(t, -0) ? 0 : t;
};
function Vt(e, t) {
  const n = [], o = [], r = new Ue(), a = new Uint32Array(e.positions.length / 3);
  for (let i = 0; i < a.length; i++) {
    const f = Math.round(e.positions[3 * i] * 1e6), l = Math.round(e.positions[3 * i + 1] * 1e6), u = Math.round(e.positions[3 * i + 2] * 1e6);
    let c = r.get(f, l, u);
    c === void 0 && (c = n.length / 3, r.set(f, l, u, c), n.push(ct(e.positions[3 * i]), ct(e.positions[3 * i + 1]), ct(e.positions[3 * i + 2]))), a[i] = c;
  }
  const s = /* @__PURE__ */ new Map();
  for (let i = 0; i < e.indices.length; i += 3) {
    const f = a[e.indices[i]], l = a[e.indices[i + 1]], u = a[e.indices[i + 2]];
    if (!(f === l || l === u || u === f)) {
      o.push(f, l, u);
      for (const c of [ge(f, l), ge(l, u), ge(u, f)])
        s.set(c, (s.get(c) ?? 0) + 1);
    }
  }
  for (const [i, f] of s) {
    const l = Math.floor(i / 67108864), u = i - l * 67108864;
    if (f !== 1 || s.get(ge(u, l)) !== 1)
      throw new I("kernel-failure", N`${t}: the exact tessellation is not a closed surface, so it cannot be displayed.`);
  }
  if (n.length > Bn || o.length > Un)
    throw new I("unsupported", N`${t}: the exact display mesh exceeds 250000 vertices or 500000 triangles.`);
  if (o.length < 12)
    throw new I("kernel-failure", N`${t}: the exact result has no displayable solid.`);
  return { positions: n, indices: o };
}
function Pn(e, t, n, o = Ln) {
  if (ls(t))
    for (const r of [!0, !1])
      try {
        const a = Xe(e, t, { ...o, bands: r });
        if (!a)
          break;
        if (a.bands && a.planarFallbacks)
          continue;
        return Vt(a, n);
      } catch (a) {
        if (a instanceof I && a.code === "unsupported")
          throw a;
      }
  return Vt(e.tessellate(t, o), n);
}
function ps(e, t, n, o = {}) {
  const r = t.nodes[n];
  if (r?.kind !== "exact-feature")
    throw new I("invalid-input", N`${n} is not an exact feature`);
  const a = gt(e, t, n, { local: !0, limits: o.limits, breps: o.breps });
  if (!e.isValid(a))
    throw new I("kernel-failure", N`${r.name}: the exact result is not a valid closed solid.`);
  const s = Pn(e, a, r.name);
  return { display: { sourceKey: Xn(t, n), ...s }, volume: e.volume(a) };
}
const Yt = 1e-7, Kt = 1e-6, ms = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, Zt = (e, t) => Math.abs(e - t) / Math.max(Math.abs(t), 1e-12), mt = (e) => [e[0], e[1], e[2]], gs = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function Nn(e) {
  if (!(e instanceof I))
    return e;
  const t = e.message;
  let n, o;
  return /^This is not a STEP file/.test(t) ? o = N("This is not a STEP file: it does not start with ISO-10303-21.") : /^The STEP file is incomplete/.test(t) ? o = N("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).") : /^STEP input must not be empty/.test(t) ? o = N("The STEP file is empty.") : /^The STEP file holds no solid/.test(t) ? o = N("The STEP file holds no solid (no B-rep body).") : (n = /^The STEP file is malformed: ([\s\S]*)$/.exec(t)) ? o = N`The STEP file is malformed: ${n[1]}` : (n = /^The STEP file cannot be read exactly: ([\s\S]*)$/.exec(t)) ? o = N`The STEP file cannot be read exactly, so nothing was imported: ${n[1]}` : (n = /^The STEP file's (.*) is an open surface \(a sheet\), not a closed solid\.$/.exec(t)) ? o = N`The STEP file's ${n[1]} is an open surface (a sheet), not a closed solid, so nothing was imported.` : (n = /^The STEP file's (.*) is not a valid closed solid, even after repair\.$/.exec(t)) ? o = N`The STEP file's ${n[1]} is not a valid closed solid, even after repair, so nothing was imported.` : (n = /^The STEP file holds (\d+) bodies; at most (\d+) can be imported\.$/.exec(t)) && (o = N`The STEP file holds ${n[1]} bodies; at most ${n[2]} can be imported at once.`), o ? new I(e.code, o, { cause: e }) : e;
}
function ys(e, t, n, o) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new I("invalid-input", N("The STEP file is empty."));
  if (t.byteLength > Qe)
    throw new I("unsupported", N`The STEP file is larger than ${Qe / 1048576} MiB.`);
  let r;
  o?.({ phase: "read", done: 0, total: 1 });
  try {
    r = e.importStepBodies(t, { maxBodies: ln });
  } catch (f) {
    throw Nn(f);
  }
  const a = n.replace(/\.(step|stp)$/i, "") || "STEP body", s = r.bodies.length, i = r.bodies.map(({ solid: f, name: l, color: u, occurrence: c, instanceOf: d, placement: m }, x) => {
    o?.({ phase: "body", done: x, total: s });
    const y = gs(l) || (s > 1 ? `${a} ${x + 1}` : a), g = { name: y, occurrence: c ? c.map((h) => ({ product: h.product, instance: h.instance })) : null, color: ms(u) };
    if (typeof d == "number" && m) {
      const h = m.rotation;
      return { ...g, copyOf: { source: d, transform: { position: mt(m.translation), rotation: kn([h[0][0], h[0][1], h[0][2], h[1][0], h[1][1], h[1][2], h[2][0], h[2][1], h[2][2]]), scale: [1, 1, 1] } } };
    }
    return { ...g, body: xs(e, f, y) };
  });
  return o?.({ phase: "body", done: s, total: s }), { bodies: i, notes: r.notes };
}
function xs(e, t, n) {
  const o = e.volume(t), r = e.area(t), a = e.bbox(t), s = e.exportStep(t);
  if (s.length > Et)
    throw new I("unsupported", N`${n}: its exact B-rep is larger than ${Et / 1048576} MiB as STEP, so it cannot be stored in the model.`);
  return { brep: { format: "step", text: s }, measures: { volume: o, area: r, min: mt(a.min), max: mt(a.max) }, display: Pn(e, t, n, Hn) };
}
function ws(e, t, n) {
  const o = e.importStepBodies(t.brep.text, { maxBodies: 1 });
  if (o.bodies.length !== 1)
    throw new I("kernel-failure", N`${n}: the stored exact B-rep does not hold exactly one solid.`);
  const r = o.bodies[0].solid, a = e.bbox(r), s = t.measures;
  if (Zt(e.volume(r), s.volume) > Yt || Zt(e.area(r), s.area) > Yt || [0, 1, 2].some((i) => Math.abs(a.min[i] - s.min[i]) > Kt || Math.abs(a.max[i] - s.max[i]) > Kt))
    throw r.dispose(), new I("kernel-failure", N`${n}: its stored exact B-rep does not read back as it was imported (volume, area or box differ), so exact work on it is refused. Import the STEP file again.`);
  return r;
}
function _n(e, t = 16) {
  const n = /* @__PURE__ */ new Map(), o = (a, s) => ws(e, a, s), r = (a) => `${jn(a)}|${JSON.stringify(a.measures)}`;
  return {
    /** Read every exact body of `nodes` that is not cached yet. Call outside `k.scope`. The bodies of
     * this request are all kept (a 58-body STEP board measured with only 16 kept read 42 of them
     * twice); older ones are dropped down to `capacity`. */
    warm(a) {
      const s = /* @__PURE__ */ new Set();
      for (const i of a) {
        if (i.kind !== "exact-body")
          continue;
        const f = i, l = r(f), u = n.get(l);
        if (s.add(l), u) {
          n.delete(l), n.set(l, u);
          continue;
        }
        n.set(l, o(f, f.name));
      }
      for (const [i, f] of n) {
        if (n.size <= Math.max(t, s.size))
          break;
        s.has(i) || (n.delete(i), f.dispose());
      }
    },
    /** The cached solid, or one read now (owned by the caller's scope). */
    solid(a) {
      return n.get(r(a)) ?? o(a, a.name);
    },
    get size() {
      return n.size;
    },
    clear() {
      for (const a of n.values())
        a.dispose();
      n.clear();
    }
  };
}
class ze extends I {
  constructor(n, o) {
    super(n.code, n.message, o);
    J(this, "diagnostic");
    this.diagnostic = n, this.name = "ExactLoweringError";
  }
}
const Fe = (e) => {
  throw new I("unsupported", e);
};
function Qt(e, t, n) {
  if (!n?.some((r) => r !== 0))
    return bt([...t]), e.profile.polygon([t]);
  bt([...t], [...n]);
  const o = t.map((r, a) => {
    const s = t[(a + 1) % t.length], i = n[a] ?? 0;
    return i ? { kind: "arc", via: oo(r, s, i), to: s } : { kind: "line", to: s };
  });
  return e.profile.path(t[0], o);
}
const Jt = (e, t, n) => {
  const o = e.profile.circle(n);
  return t[0] || t[1] ? e.profile.translate(o, [t[0], t[1]]) : o;
};
function qt(e, t, n) {
  const o = t.profile;
  switch (o.kind) {
    case "rectangle":
      return e.profile.rectangle(xe(o.width, n), xe(o.depth, n), !0);
    case "circle":
      return Jt(e, o.center ?? [0, 0], xe(o.radius, n));
    case "outline":
      return Qt(e, o.points, o.bulges);
    case "region": {
      Vn(o.loops, (s) => xe(s, n));
      const r = (s) => s.kind === "circle" ? Jt(e, [xe(s.center[0], n), xe(s.center[1], n)], xe(s.radius, n)) : Qt(e, s.points, s.bulges), a = o.loops.map(r).map((s) => ({ profile: s, area: e.profile.area(s) })).sort((s, i) => i.area - s.area);
      return e.profile.subtract(a[0].profile, ...a.slice(1).map((s) => s.profile));
    }
    case "path":
      return Fe("Close the sketch path before creating a solid.");
    default:
      return Fe(`Sketch profile '${o.kind}' has no exact lowering.`);
  }
}
function Ce(e, t, n) {
  let o = t;
  return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((r, a) => {
    n[a] && (o = e.rotate(o, r, n[a]));
  }), o;
}
const vs = /* @__PURE__ */ new Set(["box", "cylinder", "sphere", "hole", "code", "extrusion", "revolution", "exact-body"]), Ms = (e, t, n) => e.nameFaces(t, e.topology(t).faces.map((o) => so(n, o.index))), Es = (e, t, n, o) => e.nameFaces(t, e.topology(t).faces.map((r) => un(r.name) ? ro(n, o, r.name) : null));
function bs(e, t) {
  try {
    const { copies: n, node: o, face: r } = Wn(t), a = N`${e.nodes[o]?.name ?? o} face ${r + 1}`;
    return n.length ? a + " (" + n.map(({ pattern: s, copy: i }) => N`copy ${i + 1} of ${e.nodes[s]?.name ?? s}`).join(", ") + ")" : a;
  } catch {
    return t;
  }
}
function Ss(e, t, n, o) {
  return Gn(e.topology(n), o, (r) => bs(t, r));
}
function de(e, t, n, o, r, a, s = !1, i) {
  const f = s ? "named:" + n : n, l = r.get(f);
  if (l)
    return l;
  const u = t.nodes[n];
  let c;
  try {
    switch (u.kind) {
      case "box":
        c = e.box(u.size);
        break;
      case "cylinder":
        c = e.cylinder(u.radius, u.height);
        break;
      case "sphere":
        c = e.sphere(u.radius);
        break;
      // A standard hole: the same profile Manifold revolves; SMLib makes its walls true cylinders and cones.
      case "hole":
        c = e.revolve(e.profile.polygon([to(u)]), 360);
        break;
      case "code": {
        const y = vt(e, cn(u.program).shape);
        if (!y)
          throw new I("invalid-input", "Code produces no printable solid.");
        c = y;
        break;
      }
      case "extrusion": {
        const { distance: y, start: g, plane: h } = eo(u, t);
        c = e.extrude(qt(e, t.sketches[u.sketchId], t), y), g && (c = e.translate(c, [0, 0, g])), h === "XZ" ? c = Ce(e, c, [90, 0, 0]) : h === "YZ" && (c = Ce(e, c, [90, 0, 90]));
        break;
      }
      case "revolution": {
        const { plane: y, angle: g, axisOffset: h } = qn(u, t);
        let p = qt(e, t.sketches[u.sketchId], t);
        h && (p = e.profile.translate(p, [-h, 0])), c = Sn(e, p, g), y === "XY" ? c = Ce(e, c, [-90, 0, 0]) : y === "YZ" && (c = Ce(e, c, [0, 0, 90])), h && (c = e.translate(c, y === "YZ" ? [0, h, 0] : [h, 0, 0]));
        break;
      }
      case "mirror": {
        const { axis: y, offset: g } = Jn(u, t), h = [0, 0, 0];
        if (h[y] = 1, c = e.mirror(de(e, t, u.source, o, r, a, s, i), h), g) {
          const p = [0, 0, 0];
          p[y] = 2 * g, c = e.translate(c, p);
        }
        break;
      }
      case "split": {
        const { normal: y, offset: g } = Qn(u, t), h = de(e, t, u.source, o, r, a, s, i), p = () => new I("invalid-input", u.side === "positive" ? N("Nothing of the body lies on the + side of the split plane") : N("Nothing of the body lies on the − side of the split plane"));
        let v;
        try {
          v = e.splitByPlane(h, y, g);
        } catch (T) {
          throw T instanceof Error && /nothing of the part lies/i.test(T.message) ? p() : T;
        }
        if (c = u.side === "positive" ? v[0] : v[1], e.solidCount(c) < 1 || !(e.volume(c) > 1e-8))
          throw p();
        break;
      }
      case "pattern": {
        const y = Zn(u, t), g = de(e, t, u.source, o, r, a, s, i), h = [g];
        if (y.mode === "linear")
          for (let p = 1; p < y.count; p++) {
            const v = [0, 0, 0];
            v[y.axis] = p * y.spacing, h.push(e.translate(g, v));
          }
        else {
          const p = y.sweep / (Math.abs(y.sweep) === 360 ? y.count : y.count - 1), v = [0, 0, 0];
          v[y.axis] = 1;
          for (let T = 1; T < y.count; T++)
            h.push(e.rotate(g, v, T * p, y.center));
        }
        s && h.forEach((p, v) => {
          h[v] = Es(e, p, n, v);
        }), c = e.union(h[0], ...h.slice(1));
        break;
      }
      case "boolean": {
        const y = u.inputs.map((g) => de(e, t, g, o, r, a, s, i));
        if (u.useHoleRoles) {
          const g = y.filter((v, T) => t.nodes[u.inputs[T]].role !== "hole"), h = y.filter((v, T) => t.nodes[u.inputs[T]].role === "hole");
          g.length || Fe("A combination of holes only has no solid to export.");
          const p = g.length > 1 ? e.union(g[0], ...g.slice(1)) : g[0];
          c = h.length ? e.subtract(p, ...h) : p;
        } else
          c = u.operation === "union" ? e.union(y[0], ...y.slice(1)) : u.operation === "subtract" ? e.subtract(y[0], ...y.slice(1)) : e.intersect(y[0], ...y.slice(1));
        break;
      }
      case "exact-feature": {
        const y = Yn(u, t), g = Kn(y.edges) ? y.edges.references : void 0, h = de(e, t, u.source, o, r, a, s || !!g, i), p = g ? { edgeIndices: Ss(e, t, h, g) } : y.edges;
        a && os(h, y.operation, p, a), c = y.operation === "fillet" ? e.fillet(h, y.size, p) : y.operation === "chamfer" ? e.chamfer(h, y.size, p) : e.shell(h, y.size, y.openFaces);
        break;
      }
      case "exact-body":
        c = i ? i.solid(u) : _n(e, 0).solid(u);
        break;
      case "instance": {
        const y = t.nodes[u.source], g = (s ? "named:" : "") + "local:" + u.source;
        let h = r.get(g);
        if (!h) {
          const p = { ...t, nodes: { ...t.nodes, [y.id]: { ...y, transform: { ...fn(), scale: [...y.transform.scale] } } } };
          h = de(e, p, y.id, o, /* @__PURE__ */ new Map(), a, s, i), r.set(g, h);
        }
        c = h;
        break;
      }
      case "mesh":
        return Fe(u.surface ? "Reference surfaces have no exact solid." : "Imported meshes have no exact B-rep; only bodies built from primitives, sketches, features and CAD Script can be exported or measured exactly.");
      default:
        return Fe(`'${u.kind}' has no exact lowering.`);
    }
    s && vs.has(u.kind) && (c = Ms(e, c, n));
    const { scale: d, rotation: m, position: x } = u.transform;
    d.some((y) => y !== 1) && (c = e.scale(c, d)), c = Ce(e, c, m), x.some((y) => y !== 0) && (c = e.translate(c, x));
  } catch (d) {
    if (d instanceof ze)
      throw d;
    const m = d instanceof I ? d.code : "invalid-input";
    if (d instanceof no)
      throw new ze({ code: "invalid-input", bodyId: o, nodeId: n, feature: u.kind, reason: d.code, message: `${u.name}: ${d.message}` }, { cause: d });
    let x = d instanceof Error ? d.message : String(d);
    const y = /the kernel did not finish within ([\d.]+) s/.exec(x);
    throw y && (x = N`The exact kernel stopped this step at its own ${y[1]} s limit, so it was not built. The model was not changed. Try a simpler body.`), new ze({ code: m, bodyId: o, nodeId: n, feature: u.kind, message: `${u.name} (${u.kind}): ${x}` }, { cause: d });
  }
  return r.set(f, c), c;
}
function Mt(e, t, n, o = {}) {
  if (!t.roots.includes(n))
    throw new I("invalid-input", `${n} is not a top-level body.`);
  return de(e, t, n, n, /* @__PURE__ */ new Map(), o.limits, !!o.named, o.breps);
}
function gt(e, t, n, o = {}) {
  const r = t.nodes[n];
  if (!r)
    throw new I("invalid-input", `${n} is not a node of this model.`);
  const a = o.local ? { ...t, nodes: { ...t.nodes, [n]: { ...r, transform: fn() } } } : t, s = t.roots.find((i) => i === n) ?? n;
  return de(e, a, n, s, /* @__PURE__ */ new Map(), o.limits, o.named, o.breps);
}
const en = 2e3, tn = 6e3, yt = 4e5;
function $n(e) {
  const t = Math.hypot(...e.max.map((n, o) => n - e.min[o]));
  return Math.min(0.05, Math.max(0.01, t * 2e-4));
}
const Ts = (e) => e.flatMap((t) => [t[0], t[1], t[2]]);
function As(e, t, n, o, r = { triangles: yt }) {
  const a = e.topology(t);
  if (a.faces.length > en || a.edges.length > tn)
    throw new I("unsupported", N`${o} has ${a.faces.length} faces and ${a.edges.length} edges, more than an exact drawing takes (${en} and ${tn}).`);
  const s = e.bbox(t), i = { min: [...s.min], max: [...s.max] }, f = $n(i);
  let l = Xe(e, t, { tolerance: f, angleDeg: 10, faces: !0 });
  if (l?.bands && l.planarFallbacks && (l = Xe(e, t, { tolerance: f, angleDeg: 10, bands: !1, faces: !0 })), !l?.faceOf)
    throw new I("unsupported", N`${o}: the exact kernel did not mesh the body face by face.`);
  const u = l.indices.length / 3;
  if (u > r.triangles)
    throw new I("unsupported", N`${o}: the exact drawing would need more than ${yt} triangles.`);
  return r.triangles -= u, {
    id: n,
    name: o,
    tolerance: f,
    bounds: i,
    faces: a.faces.map((c) => ({
      surface: c.surface,
      ...c.name ? { name: c.name } : {},
      point: [...c.point],
      normal: [...c.normal],
      ...c.radius !== void 0 ? { radius: c.radius } : {},
      ...c.axis ? { axis: { origin: [...c.axis.origin], direction: [...c.axis.direction] } } : {}
    })),
    edges: a.edges.map((c) => ({
      curve: c.curve,
      faces: [...c.faces],
      points: Ts(c.points),
      closed: c.closed,
      length: c.length,
      ...c.curve === "circle" && c.radius !== void 0 && c.center && c.axis ? { circle: { center: [...c.center], radius: c.radius, axis: [...c.axis] } } : {}
    })),
    mesh: { positions: Float64Array.from(l.positions), indices: Uint32Array.from(l.indices), faceOf: Uint32Array.from(l.faceOf) }
  };
}
function Is(e, t, n, o) {
  const r = [], a = [], s = { triangles: yt };
  for (const i of n) {
    const f = t.nodes[i].name;
    try {
      r.push(e.scope(() => {
        const l = Mt(e, t, i, { limits: o.limits, breps: o.breps, named: !0 });
        if (!e.isValid(l))
          throw new I("kernel-failure", N`${f}: the exact result is not a valid closed solid.`);
        return As(e, l, i, f, s);
      }));
    } catch (l) {
      if (o.fatal(l))
        throw l;
      const u = l instanceof ze ? l.diagnostic.code : l instanceof I ? l.code : "kernel-failure";
      a.push({ id: i, name: f, code: u, message: l instanceof Error ? l.message : String(l) });
    }
  }
  return { bodies: r, failures: a };
}
const Ps = 5, nn = 4e3, on = (e) => ({
  surface: e.surface,
  point: [...e.point],
  normal: [...e.normal],
  ...e.radius !== void 0 ? { radius: e.radius } : {},
  ...e.axis ? { axis: { origin: [...e.axis.origin], direction: [...e.axis.direction] } } : {}
});
function Ns(e, t, n, o) {
  const r = e.bbox(t), a = r.max[n] - r.min[n], s = Math.max(1e-9, a * 1e-12);
  if (!(o > r.min[n] + s && o < r.max[n] - s))
    return [];
  const i = [n === 0 ? 1 : 0, n === 1 ? 1 : 0, 0];
  let f;
  try {
    f = e.splitByPlane(t, i, o);
  } catch (d) {
    if (d instanceof I && /nothing of the part lies/.test(d.message))
      return [];
    throw d;
  }
  const l = e.topology(f[0]), u = new Set(l.faces.filter((d) => d.surface === "plane" && d.normal[n] < -1 + 1e-9 && Math.abs(d.point[n] - o) <= Math.max(1e-7, Math.abs(o) * 1e-12)).map((d) => d.index));
  if (!u.size)
    return [];
  const c = l.edges.filter((d) => d.faces.some((m) => u.has(m)) && !d.faces.every((m) => u.has(m)));
  if (c.length > nn)
    throw new I("unsupported", N`The section's cut face has ${c.length} edges, more than ${nn}.`);
  return c.map((d) => {
    const m = d.faces.find((g) => u.has(g)), x = d.faces.find((g) => !u.has(g)), y = [on(l.faces[m]), ...x !== void 0 ? [on(l.faces[x])] : []];
    return {
      curve: d.curve,
      faces: y.map((g, h) => h),
      points: d.points.flatMap((g) => [g[0], g[1], g[2]]),
      closed: d.closed,
      length: d.length,
      surfaces: y,
      ...d.curve === "circle" && d.radius !== void 0 && d.center && d.axis ? { circle: { center: [...d.center], radius: d.radius, axis: [...d.axis] } } : {}
    };
  });
}
function _s(e, t, n, o, r) {
  if (o.axis !== 0 && o.axis !== 1 || !Array.isArray(o.positions) || !o.positions.length || o.positions.length > Ps || !o.positions.every((i) => typeof i == "number" && Number.isFinite(i) && Math.abs(i) <= 1e5))
    throw new I("invalid-input", N("Give the section axis and up to five cut positions."));
  const a = [], s = [];
  for (const i of n) {
    const f = t.nodes[i].name;
    try {
      a.push(e.scope(() => {
        const l = Mt(e, t, i, { limits: r.limits, breps: r.breps });
        if (!e.isValid(l))
          throw new I("kernel-failure", N`${f}: the exact result is not a valid closed solid.`);
        return { id: i, name: f, legs: o.positions.map((u) => Ns(e, l, o.axis, u)) };
      }));
    } catch (l) {
      if (r.fatal(l))
        throw l;
      const u = l instanceof ze ? l.diagnostic.code : l instanceof I ? l.code : "kernel-failure";
      s.push({ id: i, name: f, code: u, message: l instanceof Error ? l.message : String(l) });
    }
  }
  return { axis: o.axis, positions: [...o.positions], bodies: a, failures: s };
}
const $s = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, Os = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function rn(e, t, n) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new I("invalid-input", N("The STEP file is empty."));
  if (t.byteLength > Qe)
    throw new I("unsupported", N`The STEP file is larger than ${Qe / 1048576} MiB.`);
  let o;
  try {
    o = e.importStepBodies(t, { maxBodies: ln });
  } catch (i) {
    throw Nn(i);
  }
  const r = n.replace(/\.(step|stp)$/i, "") || "STEP body", a = o.bodies.map(({ solid: i, name: f, color: l }, u) => {
    var g, h;
    const c = e.topology(i), d = e.bbox(i), m = e.massProperties(i), x = {}, y = {};
    for (const p of c.faces) {
      const v = x[g = p.surface] ?? (x[g] = { count: 0, areaMm2: 0 });
      v.count++, v.areaMm2 += p.area;
    }
    for (const p of c.edges) {
      const v = y[h = p.curve] ?? (y[h] = { count: 0, lengthMm: 0 });
      v.count++, v.lengthMm += p.length;
    }
    return {
      name: Os(f) || (o.bodies.length > 1 ? `${r} ${u + 1}` : r),
      color: $s(l),
      valid: e.isValid(i),
      solids: e.solidCount(i),
      volumeMm3: e.volume(i),
      areaMm2: e.area(i),
      bounds: { min: [...d.min], max: [...d.max] },
      centroid: [...m.centroid],
      principalMoments: [...m.principalMoments].sort((p, v) => p - v),
      faces: { total: c.faces.length, bySurface: x, smallestMm2: c.faces.length ? Math.min(...c.faces.map((p) => p.area)) : 0 },
      edges: {
        total: c.edges.length,
        byCurve: y,
        closed: c.edges.filter((p) => p.closed).length,
        free: c.edges.filter((p) => p.faces.length !== 2).length,
        shortestMm: c.edges.length ? Math.min(...c.edges.map((p) => p.length)) : 0
      }
    };
  }), s = new TextDecoder("latin1").decode(t.subarray(0, 64 * 1024));
  return {
    version: fo,
    file: { name: n, bytes: t.byteLength, sha256: dn(t), header: uo(s) },
    bodies: a,
    notes: [...o.notes],
    totals: { volumeMm3: a.reduce((i, f) => i + f.volumeMm3, 0), areaMm2: a.reduce((i, f) => i + f.areaMm2, 0), faces: a.reduce((i, f) => i + f.faces.total, 0), edges: a.reduce((i, f) => i + f.edges.total, 0) },
    disclaimer: N("Evidence from the exact kernel’s reading of the file: measures and topology as read, not a certificate of the design or of the exporting system.")
  };
}
const he = 64, Rs = 64 * 1024 * 1024, lt = 5e3, Cs = 4e5;
function Ds(e, t) {
  let n;
  if (t?.length) {
    n = [...new Set(t)];
    for (const o of n) {
      if (!e.roots.includes(o))
        throw new I("invalid-input", N`Unknown object id: ${o}`);
      const r = e.nodes[o];
      if (r.reference)
        throw new I("invalid-input", N`${r.name} is a reference body and is never exported or measured.`);
      if (r.role === "hole")
        throw new I("invalid-input", N`${r.name} is a hole body; combine it with a solid first.`);
    }
  } else
    n = co(e).filter((o) => !e.nodes[o].reference && e.nodes[o].role !== "hole");
  if (!n.length)
    throw new I("invalid-input", N("The design has no solid bodies to export"));
  if (n.length > he)
    throw new I("invalid-input", N`Exact commands are limited to ${he} bodies.`);
  return n;
}
function Ve(e, t) {
  const n = /* @__PURE__ */ new Set(), o = (r) => {
    n.has(r) || (n.add(r), lo(e.nodes[r]).forEach(o));
  };
  return t.forEach(o), [...n].map((r) => e.nodes[r]);
}
const zs = (e) => [1, 3, 5].map((t) => parseInt(e.slice(t, t + 2), 16) / 255), Fs = { rotation: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], translation: [0, 0, 0] };
function Ls(e, t) {
  const n = /* @__PURE__ */ new Map(), o = (r) => [[r[0], r[1], r[2]], [r[3], r[4], r[5]], [r[6], r[7], r[8]]];
  for (const r of t) {
    const a = e.nodes[r];
    if (a?.kind !== "instance" || !t.includes(a.source))
      continue;
    const s = o(Tt(e.nodes[a.source].transform.rotation)), i = o(Tt(a.transform.rotation)), f = [0, 1, 2].map((d) => [0, 1, 2].map((m) => i[d][0] * s[m][0] + i[d][1] * s[m][1] + i[d][2] * s[m][2])), l = e.nodes[a.source].transform.position, u = a.transform.position, c = [0, 1, 2].map((d) => u[d] - (f[d][0] * l[0] + f[d][1] * l[1] + f[d][2] * l[2]));
    n.set(r, { source: a.source, placement: { rotation: f, translation: c } });
  }
  return n.size ? n : void 0;
}
const Bs = (e) => e.length > 0 && e.length <= 1e3 && ![...e].some((t) => t.charCodeAt(0) < 32 || t.charCodeAt(0) === 127);
function Us(e, t = e.maxMemoryBytes) {
  const n = Object.freeze({ ...Br, smlib: e.version, licence: e.licence }), o = _n(e), r = (s, i) => {
    const f = We(s), l = Ds(f, i);
    return o.warm(Ve(f, l)), { doc: f, targets: l };
  }, a = ({ doc: s, targets: i }, f = {}) => ({ doc: s, targets: i, solids: i.map((l) => {
    const u = Mt(e, s, l, { ...f, breps: o });
    if (!e.isValid(u))
      throw new I("kernel-failure", N`${s.nodes[l].name}: the exact result is not a valid closed solid.`);
    return u;
  }) });
  return {
    kernel: e,
    info: n,
    ...t ? { memoryCapBytes: t } : {},
    measure(s, i, f) {
      const l = r(s, i);
      return e.scope(() => {
        const { doc: u, targets: c, solids: d } = a(l, f);
        return { kernel: n, bodies: d.map((m, x) => {
          const y = e.bbox(m), g = e.massProperties(m);
          return { id: c[x], name: u.nodes[c[x]].name, volume: e.volume(m), area: e.area(m), bounds: { min: [...y.min], max: [...y.max] }, centroid: [...g.centroid], solids: e.solidCount(m) };
        }) };
      });
    },
    edges(s, i, f = {}) {
      const l = We(s), u = [...new Set(i)];
      if (!u.length)
        throw new I("invalid-input", N("Name or select the bodies whose edges to list."));
      if (u.length > he)
        throw new I("invalid-input", N`Exact commands are limited to ${he} bodies.`);
      for (const c of u)
        if (!l.nodes[c] || !l.roots.includes(c) && !Object.values(l.nodes).some((d) => d.kind === "exact-feature" && d.source === c))
          throw new I("invalid-input", N`Unknown object id: ${c}`);
      return o.warm(Ve(l, u)), { kernel: n, bodies: u.map((c) => e.scope(() => {
        const d = gt(e, l, c, { named: !0, limits: f.limits, breps: o }), m = e.topology(d);
        if (m.edges.length > lt)
          throw new I("unsupported", N`${l.nodes[c].name} has ${m.edges.length} edges, more than ${lt} can be listed. Fillet every edge or a face instead.`);
        const x = St(m);
        return { id: c, name: l.nodes[c].name, edges: m.edges.map((y, g) => {
          const h = x[g];
          return { number: g + 1, curve: y.curve, length: y.length, points: y.points.map((p) => [...p]), ...h.reference ? { reference: h.reference } : { unreferable: h.reason } };
        }) };
      })) };
    },
    featureDisplays(s, i, f = {}) {
      const l = We(s), u = i?.length ? [...new Set(i)] : io(l);
      if (u.length > he)
        throw new I("invalid-input", N`Exact commands are limited to ${he} bodies.`);
      for (const c of u)
        if (l.nodes[c]?.kind !== "exact-feature")
          throw new I("invalid-input", N`${c} is not an exact feature`);
      return o.warm(Ve(l, u)), { kernel: n, features: u.map((c) => e.scope(() => ({ id: c, name: l.nodes[c].name, ...ps(e, l, c, { ...f, breps: o }) }))) };
    },
    drawing(s, i, f = {}) {
      const { doc: l, targets: u } = r(s, i);
      return { kernel: n, ...Is(e, l, u, { limits: f.limits, breps: o, fatal: sn }) };
    },
    section(s, i, f, l = {}) {
      const { doc: u, targets: c } = r(s, i);
      return { kernel: n, ..._s(e, u, c, f, { limits: l.limits, breps: o, fatal: sn }) };
    },
    faces(s, i, f = {}, l = !1) {
      const u = We(s), c = [...new Set(i)];
      if (!c.length)
        throw new I("invalid-input", N("Name or select the bodies whose faces to list."));
      if (c.length > he)
        throw new I("invalid-input", N`Exact commands are limited to ${he} bodies.`);
      for (const x of c)
        if (!u.roots.includes(x))
          throw new I("invalid-input", N`Unknown object id: ${x}`);
      o.warm(Ve(u, c));
      const d = { triangles: Cs }, m = (x, y, g) => {
        const h = e.bbox(x), p = $n({ min: [...h.min], max: [...h.max] });
        let v = Xe(e, x, { tolerance: p, angleDeg: 15, faces: !0 });
        if (v?.bands && v.planarFallbacks && (v = Xe(e, x, { tolerance: p, angleDeg: 15, bands: !1, faces: !0 })), !v?.faceOf || v.indices.length / 3 > g.triangles)
          return {};
        g.triangles -= v.indices.length / 3;
        const T = new Map(y.map((M, w) => [M.name, w])), A = e.topology(x).faces.map((M) => M.name ? T.get(M.name) ?? -1 : -1);
        return { mesh: { positions: Float32Array.from(v.positions), indices: Uint32Array.from(v.indices), face: Int32Array.from(v.faceOf, (M) => A[M] ?? -1) } };
      };
      return { kernel: n, bodies: c.map((x) => e.scope(() => {
        const y = gt(e, u, x, { named: !0, limits: f.limits, breps: o }), g = /* @__PURE__ */ new Map(), h = e.topology(y);
        let p = 0;
        for (const b of h.faces) {
          if (!b.name || !un(b.name)) {
            p++;
            continue;
          }
          const A = g.get(b.name), M = { name: b.name, surface: b.surface, area: b.area, point: [...b.point], normal: [...b.normal], ...b.radius !== void 0 ? { radius: b.radius } : {}, ...b.axis ? { axis: { origin: [...b.axis.origin], direction: [...b.axis.direction] } } : {} };
          A ? g.set(b.name, { ...M.area > A.area ? M : A, area: A.area + M.area }) : g.set(b.name, M);
        }
        const v = [...g.values()];
        let T;
        if (h.edges.length <= lt) {
          const b = St(h);
          T = h.edges.flatMap((A, M) => {
            const w = b[M].reference;
            if (!w)
              return [];
            const E = { name: ao(w), number: M + 1, length: A.length };
            if (A.curve === "line" && A.points.length >= 2) {
              const S = A.points[0], P = A.points[A.points.length - 1], _ = [P[0] - S[0], P[1] - S[1], P[2] - S[2]], R = Math.hypot(_[0], _[1], _[2]);
              return R > 1e-12 ? [{ ...E, curve: "line", point: [S[0], S[1], S[2]], direction: [_[0] / R, _[1] / R, _[2] / R] }] : [];
            }
            return A.curve === "circle" && A.center && A.axis && A.radius !== void 0 ? [{ ...E, curve: "circle", point: [...A.center], direction: [...A.axis], radius: A.radius }] : [];
          });
        }
        return { id: x, name: u.nodes[x].name, faces: v, ...T ? { edges: T } : {}, unnamed: p, ...l ? m(y, v, d) : {} };
      })) };
    },
    importStep(s, i, f = {}) {
      const l = f.limits?.maxStepImportBytes;
      if (l !== void 0 && s.byteLength > l)
        throw new I("unsupported", N`${i} is ${(s.byteLength / 1048576).toFixed(1)} MiB; this device imports STEP files of up to ${Math.round(l / 1048576)} MiB. Import it on a computer, or split the assembly.`);
      return { kernel: n, ...e.scope(() => ys(e, s, i, f.progress)) };
    },
    stepEvidence(s, i = {}) {
      if ("bytes" in s) {
        const h = i.limits?.maxStepImportBytes;
        if (h !== void 0 && s.bytes.byteLength > h)
          throw new I("unsupported", N`${s.file} is ${(s.bytes.byteLength / 1048576).toFixed(1)} MiB; this device reads STEP files of up to ${Math.round(h / 1048576)} MiB.`);
        return { kernel: n, evidence: e.scope(() => rn(e, s.bytes, s.file)) };
      }
      const f = this.measure(s.doc, s.ids, i), l = f.bodies.map((h) => {
        const p = this.exportStep(s.doc, [h.id], i).step, v = new TextEncoder().encode(p);
        return { id: h.id, bytes: v, evidence: e.scope(() => rn(e, v, h.name + ".step")) };
      });
      for (const h of l)
        if (h.evidence.bodies.length !== 1)
          throw new I("kernel-failure", N`The STEP file read back with ${h.evidence.bodies.length} bodies instead of ${1}.`);
      const u = (s.doc.title.replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, "-").trim().slice(0, 230) || "design") + ".step", c = new Uint8Array(l.reduce((h, p) => h + p.bytes.byteLength, 0));
      let d = 0;
      for (const h of l)
        c.set(h.bytes, d), d += h.bytes.byteLength;
      const m = l.map((h) => h.evidence.bodies[0]), x = {
        ...l[0].evidence,
        file: { name: u, bytes: c.byteLength, sha256: dn(c), header: l[0].evidence.file.header },
        bodies: m,
        notes: l.flatMap((h) => h.evidence.notes),
        totals: { volumeMm3: m.reduce((h, p) => h + p.volumeMm3, 0), areaMm2: m.reduce((h, p) => h + p.areaMm2, 0), faces: m.reduce((h, p) => h + p.faces.total, 0), edges: m.reduce((h, p) => h + p.edges.total, 0) }
      }, y = (h, p) => Math.abs(h - p) / Math.max(Math.abs(h), 1e-12), g = f.bodies.map((h, p) => {
        const v = m[p], T = y(h.volume, v.volumeMm3), b = y(h.area, v.areaMm2);
        return { id: h.id, name: h.name, volumeMm3: h.volume, readVolumeMm3: v.volumeMm3, areaMm2: h.area, readAreaMm2: v.areaMm2, volumeDeviation: T, areaDeviation: b, pass: v.valid && T <= st && b <= st };
      });
      return { kernel: n, evidence: { ...x, roundTrip: { tolerance: st, bodies: g, pass: g.every((h) => h.pass) } } };
    },
    exportStep(s, i, f) {
      const l = r(s, i);
      return e.scope(() => {
        const { doc: u, targets: c, solids: d } = a(l, f), m = Ls(u, c);
        if (d.length > 1 && !m) {
          const g = d.reduce((p, v) => p + e.solidCount(v), 0), h = e.union(d[0], ...d.slice(1));
          if (e.solidCount(h) !== g) {
            for (let p = 0; p < d.length; p++)
              for (let v = p + 1; v < d.length; v++)
                if (e.solidCount(e.union(d[p], d[v])) < e.solidCount(d[p]) + e.solidCount(d[v]))
                  throw new I("unsupported", N`${u.nodes[c[p]].name} and ${u.nodes[c[v]].name} touch or overlap, so one STEP file would merge them. Export them separately or combine them first.`);
            throw new I("unsupported", N("Selected bodies touch or overlap, so one STEP file would merge them. Export them separately or combine them first."));
          }
        }
        const x = e.exportStep(c.map((g, h) => {
          const p = { name: u.nodes[g].name, color: zs(u.nodes[g].color) }, v = m?.get(g);
          return m ? v ? { ...p, solid: d[c.indexOf(v.source)], placement: v.placement } : { ...p, solid: d[h], placement: Fs } : { ...p, solid: d[h] };
        }), c.length > 1 && Bs(u.title) ? { product: u.title } : {}), y = new TextEncoder().encode(x).byteLength;
        if (y > Rs)
          throw new I("unsupported", N("The STEP file exceeds 64 MiB."));
        return { kernel: n, bodies: c.map((g) => ({ id: g, name: u.nodes[g].name })), step: x, bytes: y };
      });
    }
  };
}
let Ye;
function Xs(e = {}) {
  return Ye ?? (Ye = Dr(e).then((t) => Us(t), (t) => {
    throw Ye = void 0, t;
  })), Ye;
}
function sn(e) {
  for (let t = e, n = 0; t && n < 8; t = t.cause, n++) {
    if (typeof WebAssembly < "u" && t instanceof WebAssembly.RuntimeError || t instanceof RangeError && /memory|allocat/i.test(t.message))
      return !0;
    const o = t instanceof Error ? t.message : typeof t == "string" ? t : "";
    if (/\bAborted\(|out of memory|memory access out of bounds|bad_alloc|Cannot enlarge memory|memory may be damaged|kernel crashed/i.test(o))
      return !0;
  }
  return !1;
}
const ks = (e) => {
  if (!e.section)
    throw new I("invalid-input", N("Give the section axis and up to five cut positions."));
  return e.section;
}, an = (e) => {
  const t = e.step?.bytes;
  if (t instanceof Uint8Array)
    return t;
  if (t instanceof ArrayBuffer)
    return new Uint8Array(t);
  throw new I("invalid-input", N("Give the STEP file to import."));
};
function Hs(e, t, n = 0, o = {}) {
  const r = performance.now();
  return { ...t.operation === "measure" ? { operation: "measure", ...e.measure(t.document, t.bodies, o) } : t.operation === "feature-display" ? { operation: "feature-display", ...e.featureDisplays(t.document, t.bodies, o) } : t.operation === "edges" ? { operation: "edges", ...e.edges(t.document, t.bodies, o) } : t.operation === "drawing" ? { operation: "drawing", ...e.drawing(t.document, t.bodies, o) } : t.operation === "section" ? { operation: "section", ...e.section(t.document, t.bodies, ks(t), o) } : t.operation === "import-step" ? { operation: "import-step", ...e.importStep(an(t), t.step.name, o) } : t.operation === "faces" ? { operation: "faces", ...e.faces(t.document, t.bodies, o, t.faceMesh === !0) } : t.operation === "step-evidence" ? { operation: "step-evidence", ...e.stepEvidence(t.step ? { bytes: an(t), file: t.step.name } : { doc: t.document, ids: t.bodies }, o) } : { operation: "export-step", ...e.exportStep(t.document, t.bodies, o) }, timing: { loadMs: n, runMs: performance.now() - r, memoryBytes: e.kernel.memory().heap } };
}
function Js(e = {}) {
  const { limits: t, ...n } = e, o = { ...t && typeof t.maxMemoryBytes == "number" && typeof t.requestTimeoutMs == "number" ? qr(t) : {}, ...n }, r = () => new Error(N("Request cancelled"));
  return {
    async run(a, s) {
      if (s?.aborted)
        throw r();
      const i = performance.now(), f = await Xs(o), l = performance.now();
      if (s?.aborted || (await new Promise((c) => setTimeout(c, 0)), s?.aborted))
        throw r();
      const u = Hs(f, a, l - i, { limits: t });
      if (s?.aborted)
        throw r();
      return u;
    }
  };
}
export {
  Tn as CURVED_EDGE_WEIGHT,
  Lr as EXACT_KERNEL_ID,
  zr as EXACT_KERNEL_PACKAGE,
  Fr as EXACT_KERNEL_VERSION,
  Ks as EXACT_LIMITS_DESKTOP,
  Zs as EXACT_LIMITS_NONE,
  Qr as EXACT_LIMITS_TABLET,
  I as ExactKernelError,
  ze as ExactLoweringError,
  rs as MANY_LOOPS,
  tn as MAX_DRAWING_EDGES,
  en as MAX_DRAWING_FACES,
  yt as MAX_DRAWING_TRIANGLES,
  he as MAX_EXACT_BODIES,
  lt as MAX_LISTED_EDGES,
  Cs as MAX_PICK_TRIANGLES,
  jt as MAX_POLYHEDRON_FACES,
  nn as MAX_SECTION_EDGES,
  Ps as MAX_SECTION_PLANES,
  Rs as MAX_STEP_BYTES,
  Ht as MIN_EXACT_SEGMENTS,
  Ys as cadScript,
  os as checkExactFeatureCost,
  _n as createBrepCache,
  Xs as createExactBackend,
  Us as createExactBackendFromKernel,
  Js as createInThreadExactHost,
  bs as describeExactFace,
  Vt as displayMesh,
  Pn as displayTessellation,
  $n as drawingMeshTolerance,
  Vs as evaluateCadScript,
  As as exactDrawingBody,
  Is as exactDrawingData,
  ns as exactFeatureCost,
  ps as exactFeatureDisplay,
  Jr as exactGuardSeconds,
  Br as exactKernelIdentity,
  qr as exactKernelOptions,
  _s as exactSectionData,
  Ds as exactTargets,
  Xe as facewiseMesh,
  ys as importStepBodies,
  sn as isFatalExactError,
  vt as lowerCodeShape,
  Mt as lowerDocumentBody,
  gt as lowerDocumentNode,
  ws as readStoredBody,
  Qs as resolveExactLimits,
  Ss as resolveFeatureEdges,
  Sn as revolveProfile,
  Hs as runExactRequest,
  Ns as sectionEdges,
  qt as sketchProfile,
  rn as stepFileEvidence,
  xs as storedBody,
  cs as triangulatePolygon
};
