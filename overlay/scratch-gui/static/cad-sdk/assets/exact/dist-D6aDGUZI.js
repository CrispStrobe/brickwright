var Nn = Object.defineProperty;
var _n = (e, t, n) => t in e ? Nn(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var J = (e, t, n) => _n(e, typeof t != "symbol" ? t + "" : t, n);
import { e as rn, C as $n, g as On, h as Rn, t as N, E as Cn, i as Dn, k as Fn, l as zn, n as Qe, o as sn, q as vt, S as Ln, r as Bn, u as Un, v as Hn, w as Xn, f as xe, x as an, y as Wn, z as jn, A as kn, B as Gn, D as Vn, F as Kn, G as Yn, H as Zn, I as Qn, J as Mt, K as Jn, L as cn, N as qn, O as eo, P as ln, Q as ke, R as bt, T as to, U as no, a as oo, V as ro } from "../geometry.worker-DiPeoB_N.js";
const so = 1, st = 1e-6, Ge = (e) => [...e.matchAll(/'((?:[^']|'')*)'/g)].map((t) => t[1].replace(/''/g, "'"));
function ao(e) {
  const t = /HEADER\s*;([\s\S]*?)ENDSEC\s*;/i.exec(e.slice(0, 65536))?.[1] ?? "", n = (c) => new RegExp(`${c}\\s*\\(([\\s\\S]*?)\\)\\s*;`, "i").exec(t)?.[1], o = n("FILE_DESCRIPTION"), r = n("FILE_NAME"), a = n("FILE_SCHEMA"), s = r ? Ge(r) : [], i = o ? Ge(o) : [], f = (c, d) => d && d.trim() ? { [c]: d.trim().slice(0, 200) } : {}, l = r ? [...r.matchAll(/\(([^()]*)\)/g)].map((c) => c[0]) : [], u = r ? Ge(r.replace(/\([^()]*\)/g, "")) : [];
  return {
    schema: a ? Ge(a).map((c) => c.trim()).filter(Boolean) : [],
    ...f("description", i[0]),
    ...f("name", s[0]),
    ...f("timestamp", s[1]),
    ...l.length >= 2 ? { ...f("preprocessor", u[2]), ...f("originatingSystem", u[3]) } : {}
  };
}
var A = class extends Error {
  constructor(t, n, o) {
    super(n, o);
    J(this, "code");
    this.name = "ExactKernelError", this.code = t;
  }
}, fn = class {
  constructor(e) {
    J(this, "id");
    this.id = e;
  }
}, io = class {
  constructor(e) {
    J(this, "name");
    this.name = e;
  }
}, co = class {
  constructor(e, t) {
    J(this, "type");
    J(this, "value");
    this.type = e, this.value = t;
  }
}, lo = /^(PRODUCT|PRODUCT_DEFINITION|PRODUCT_DEFINITION_FORMATION|PRODUCT_DEFINITION_FORMATION_WITH_SPECIFIED_SOURCE|PRODUCT_DEFINITION_SHAPE|SHAPE_DEFINITION_REPRESENTATION|NEXT_ASSEMBLY_USAGE_OCCURRENCE|ASSEMBLY_USAGE_OCCURRENCE|PRODUCT_DEFINITION_USAGE|CONTEXT_DEPENDENT_SHAPE_REPRESENTATION|SHAPE_REPRESENTATION_RELATIONSHIP|REPRESENTATION_RELATIONSHIP|CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP|MAPPED_ITEM|REPRESENTATION_MAP|MANIFOLD_SOLID_BREP|BREP_WITH_VOIDS|SHELL_BASED_SURFACE_MODEL|[A-Z_]*REPRESENTATION)$/, Et = ["SHAPE_REPRESENTATION_RELATIONSHIP", "REPRESENTATION_RELATIONSHIP", "CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP"], fo = /* @__PURE__ */ new Set(["MANIFOLD_SOLID_BREP", "BREP_WITH_VOIDS", "SHELL_BASED_SURFACE_MODEL"]), St = class {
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
      return this.at += o[0].length, new fn(Number(o[1]));
    }
    if (e === "'") return this.string();
    if (e === ".") {
      const o = this.text.indexOf(".", this.at + 1);
      if (o < 0) throw new SyntaxError("bad enumeration");
      const r = this.text.slice(this.at + 1, o);
      return this.at = o + 1, new io(r);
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
      return new co(t[0].toUpperCase(), o.length === 1 ? o[0] : o);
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
      return uo(e);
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
function uo(e) {
  return e.includes("\\") ? e.replace(/\\X2\\((?:[0-9A-Fa-f]{4})*)\\X0\\/g, (t, n) => String.fromCharCode(...(n.match(/.{4}/g) ?? []).map((o) => parseInt(o, 16)))).replace(/\\X4\\((?:[0-9A-Fa-f]{8})*)\\X0\\/g, (t, n) => String.fromCodePoint(...(n.match(/.{8}/g) ?? []).map((o) => parseInt(o, 16)))).replace(/\\X\\([0-9A-Fa-f]{2})/g, (t, n) => String.fromCharCode(parseInt(n, 16))).replace(/\\S\\(.)/g, (t, n) => String.fromCharCode(n.charCodeAt(0) + 128)).replace(/\\\\/g, "\\") : e;
}
function ho(e) {
  const t = e.replace(/\/\*[\s\S]*?\*\//g, ""), n = t.search(/\bDATA\s*(\([^)]*\))?\s*;/);
  if (n < 0) throw new SyntaxError("no DATA section");
  const o = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map();
  let a = t.indexOf(";", n) + 1;
  const s = t.length;
  for (; a < s; ) {
    let i = a, f = !1;
    for (; i < s; i++) {
      const g = t.charCodeAt(i);
      if (g === 39) f = !f;
      else if (g === 59 && !f) break;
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
      const g = new St(d);
      g.at = 1;
      const m = /* @__PURE__ */ new Map();
      for (; g.space(), !(d[g.at] === ")" || g.at >= d.length); ) {
        const h = /^[A-Za-z_][A-Za-z0-9_]*/.exec(d.slice(g.at, g.at + 200));
        if (!h) break;
        g.at += h[0].length, g.space(), m.set(h[0].toUpperCase(), g.list());
      }
      r.set(c, m);
      continue;
    }
    const y = /^[A-Za-z_][A-Za-z0-9_]*/.exec(d)?.[0].toUpperCase();
    if (!y || !lo.test(y)) continue;
    const w = new St(d);
    w.at = y.length, w.space(), o.set(c, { type: y, args: w.list() });
  }
  return { simple: o, complex: r };
}
var U = (e) => e instanceof fn ? e.id : void 0, Ie = (e) => typeof e == "string" && e.trim() ? e : void 0;
function po(e) {
  const { simple: t, complex: n } = ho(e), o = (v) => v === void 0 ? void 0 : t.get(v), r = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Map(), s = (v, S) => {
    if (!Array.isArray(S)) return;
    const x = /* @__PURE__ */ new Set();
    for (const M of S) {
      const T = U(M);
      if (T === void 0) continue;
      x.add(T);
      const P = a.get(T);
      P ? P.push(v) : a.set(T, [v]);
    }
    r.set(v, x);
  };
  for (const [v, S] of t) S.type.endsWith("REPRESENTATION") && S.args.length >= 2 && s(v, S.args[1]);
  for (const [v, S] of n) for (const [x, M] of S) if (x.endsWith("REPRESENTATION") && M.length >= 2 && !r.has(v)) {
    const T = /* @__PURE__ */ new Set();
    for (const P of Array.isArray(M[1]) ? M[1] : []) {
      const C = U(P);
      C !== void 0 && T.add(C);
    }
    r.set(v, T);
  }
  const i = (v) => {
    const S = o(v);
    if (!S || !S.type.includes("PRODUCT_DEFINITION") || S.type.includes("SHAPE")) return null;
    const x = o(U(S.args[2])), M = o(U(x?.args[2]));
    return M ? Ie(M.args[1]) ?? Ie(M.args[0]) ?? null : null;
  }, f = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Map();
  for (const [, v] of t) {
    if (v.type !== "SHAPE_DEFINITION_REPRESENTATION") continue;
    const S = o(U(v.args[0])), x = U(v.args[1]);
    if (!S || x === void 0) continue;
    const M = U(S.args[2]), T = o(M);
    if (!T || !T.type.includes("PRODUCT_DEFINITION") || T.type.includes("SHAPE")) continue;
    S.type === "PRODUCT_DEFINITION_SHAPE" && (f.set(M, x), u.set(x, M));
    const P = i(M);
    P && l.set(x, P);
  }
  for (let v = 0; v < 4; v++) {
    let S = !1;
    for (const [, x] of t) {
      if (!Et.includes(x.type) || x.args.length < 4) continue;
      const M = U(x.args[2]), T = U(x.args[3]);
      if (!(M === void 0 || T === void 0))
        for (const [P, C] of [[M, T], [T, M]]) !l.has(P) && l.has(C) && (l.set(P, l.get(C)), S = !0);
    }
    if (!S) break;
  }
  const c = /* @__PURE__ */ new Map();
  for (const [, v] of t) {
    if (v.type !== "CONTEXT_DEPENDENT_SHAPE_REPRESENTATION") continue;
    const S = U(v.args[0]), x = o(U(v.args[1])), M = o(U(x?.args[2]));
    S !== void 0 && M && (M.type.includes("ASSEMBLY_USAGE_OCCURRENCE") || M.type === "PRODUCT_DEFINITION_USAGE") && c.set(S, M);
  }
  const d = /* @__PURE__ */ new Map(), y = (v, S, x) => {
    const M = d.get(v);
    M ? M.push([S, x]) : d.set(v, [[S, x]]);
  };
  for (const [v, S] of n) {
    const x = S.get("REPRESENTATION_RELATIONSHIP"), M = S.get("REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION");
    if (!x || !M) continue;
    const T = U(x[2]), P = U(x[3]);
    if (T === void 0 || P === void 0) continue;
    const C = o(U(M[0]));
    if (C && C.type !== "ITEM_DEFINED_TRANSFORMATION") continue;
    let R = T, D = P;
    const O = c.get(v);
    if (O) {
      const B = U(O.args[3]), z = U(O.args[4]);
      (B !== void 0 && f.get(B) === T || z !== void 0 && f.get(z) === P) && ([R, D] = [P, T]);
    }
    const W = O ? { product: i(U(O.args[4])) ?? l.get(R) ?? null, instance: Ie(O.args[1]) ?? Ie(O.args[0]) ?? null } : { product: l.get(R) ?? null, instance: null };
    y(R, D, W);
  }
  const w = new Set(f.values());
  for (const [v, S] of t)
    if (Et.includes(S.type) && S.args.length >= 4) {
      const x = U(S.args[2]), M = U(S.args[3]);
      if (x === void 0 || M === void 0) continue;
      w.has(x) && !w.has(M) ? y(M, x, null) : w.has(M) && !w.has(x) ? y(x, M, null) : y(M, x, null);
    } else if (S.type === "MAPPED_ITEM") {
      const x = o(U(S.args[1])), M = U(x?.args[1]);
      if (M === void 0) continue;
      for (const [T, P] of r) P.has(v) && y(M, T, { product: l.get(M) ?? null, instance: Ie(S.args[0]) ?? null });
    }
  const g = /* @__PURE__ */ new Map(), m = (v, S = 0) => {
    const x = g.get(v);
    if (x) return x;
    const M = d.get(v);
    if (S > 32 || !M) return [[{ product: l.get(v) ?? null, instance: null }]];
    const T = [];
    for (const [C, R] of M) for (const D of m(C, S + 1)) T.push([...D, R]);
    const P = T.length ? T : [[{ product: l.get(v) ?? null, instance: null }]];
    return g.set(v, P), P;
  }, h = /* @__PURE__ */ new Map(), p = (v, S = 0) => {
    if (!h.has(v)) {
      h.set(v, !1);
      let x = w.has(v);
      if (!x && S < 32) {
        for (const [M] of d.get(v) ?? []) if (p(M, S + 1)) {
          x = !0;
          break;
        }
      }
      h.set(v, x);
    }
    return h.get(v);
  }, b = [], I = [];
  let E = !1;
  for (const [v, S] of t) {
    if (!fo.has(S.type)) continue;
    const x = a.get(v) ?? [], M = x.filter((O) => p(O)), T = M.length ? M : x;
    let P = "";
    for (const O of T) {
      const W = l.get(O);
      if (W !== void 0) {
        P = W;
        break;
      }
    }
    const C = Ie(S.args[0]) ?? (P || null), R = /* @__PURE__ */ new Set(), D = [];
    for (const O of T) for (const W of m(O)) {
      const B = W.filter((L) => L !== null), z = JSON.stringify(B);
      R.has(z) || (R.add(z), D.push(B));
    }
    D.length || D.push([{ product: P || null, instance: null }]);
    for (const O of D)
      O.length > 1 && (E = !0), b.push(O), I.push(C);
  }
  return { bodies: b, names: I, assembly: E };
}
var $ = (e) => {
  throw new A("invalid-input", e);
};
function X(e, ...t) {
  for (const n of t) (typeof n != "number" || !Number.isFinite(n)) && $(`${e} must be finite numbers (got ${String(n)}).`);
}
function Y(e, ...t) {
  X(e, ...t);
  for (const n of t) n > 0 || $(`${e} must be positive (got ${n}).`);
}
function Ye(e, t) {
  if (!Array.isArray(t) || t.length !== 3) return $(`${e} must be a 3-vector.`);
  X(e, ...t);
  const n = Math.hypot(t[0], t[1], t[2]);
  return n > 1e-12 || $(`${e} must be a non-zero vector.`), [t[0] / n, t[1] / n, t[2] / n];
}
function mo(e) {
  const t = e.map((o) => [...o]), n = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let o = 0; o < 64 && !(Math.abs(t[0][1]) + Math.abs(t[0][2]) + Math.abs(t[1][2]) < 1e-30); o++)
    for (const [a, s] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(t[a][s]) < 1e-300) continue;
      const i = (t[s][s] - t[a][a]) / (2 * t[a][s]), f = Math.sign(i || 1) / (Math.abs(i) + Math.sqrt(i * i + 1)), l = 1 / Math.sqrt(f * f + 1), u = f * l;
      for (let c = 0; c < 3; c++) {
        const d = t[c][a], y = t[c][s];
        t[c][a] = l * d - u * y, t[c][s] = u * d + l * y;
      }
      for (let c = 0; c < 3; c++) {
        const d = t[a][c], y = t[s][c];
        t[a][c] = l * d - u * y, t[s][c] = u * d + l * y;
      }
      for (let c = 0; c < 3; c++) {
        const d = n[c][a], y = n[c][s];
        n[c][a] = l * d - u * y, n[c][s] = u * d + l * y;
      }
    }
  return { values: [t[0][0], t[1][1], t[2][2]], vectors: [0, 1, 2].map((o) => [n[0][o], n[1][o], n[2][o]]) };
}
function go(e, t) {
  const n = new Float64Array(e.length);
  for (let o = 0; o < t.length; o += 3) {
    const r = t[o] * 3, a = t[o + 1] * 3, s = t[o + 2] * 3, i = e[a] - e[r], f = e[a + 1] - e[r + 1], l = e[a + 2] - e[r + 2], u = e[s] - e[r], c = e[s + 1] - e[r + 1], d = e[s + 2] - e[r + 2], y = f * d - l * c, w = l * u - i * d, g = i * c - f * u;
    for (const m of [r, a, s])
      n[m] += y, n[m + 1] += w, n[m + 2] += g;
  }
  for (let o = 0; o < n.length; o += 3) {
    const r = Math.hypot(n[o], n[o + 1], n[o + 2]);
    r > 0 && (n[o] /= r, n[o + 1] /= r, n[o + 2] /= r);
  }
  return n;
}
var pe = (e) => ({ part: e, dispose: () => e.dispose() }), K = (e, t, n) => ({ sketch: e, outline: t, polygon: n, dispose: () => {
  e.dispose(), t?.dispose();
} }), F = (e) => e?.part ?? $("Not a solid of this kernel."), H = (e) => e?.sketch ?? $("Not a profile of this kernel."), Je = (e) => e?.outline, Tt = (e) => e?.polygon, oe = (e) => [e[0], e[1], e[2]];
function _(e, t) {
  try {
    return t();
  } catch (n) {
    if (n instanceof A) throw n;
    const o = n instanceof Error ? n.message : String(n);
    throw new A("kernel-failure", `SMLib ${e} failed: ${o}`, { cause: n });
  }
}
function yo(e) {
  return { sm: e, solid: (o, r) => {
    if (!(r instanceof e.Part)) throw new A("kernel-failure", `SMLib ${o} did not produce a solid (got ${r?.constructor?.name ?? typeof r}).`);
    return pe(r);
  }, face: (o, r) => {
    const { faceNormal: a, outermost: s } = Array.isArray(r) ? { faceNormal: r, outermost: !1 } : r, i = Ye("Face normal", a), f = (u) => {
      const c = u.center();
      return c.x * i[0] + c.y * i[1] + c.z * i[2];
    }, l = [...o.faces()].filter((u) => {
      if (!u.isPlanar) return !1;
      const c = u.normalAt();
      return c.x * i[0] + c.y * i[1] + c.z * i[2] > 1 - 1e-9;
    });
    return s && l.length ? l.sort((u, c) => f(c) - f(u))[0] : (l.length !== 1 && $(`Expected exactly one planar face with outward normal [${i.join(", ")}], found ${l.length}.`), l[0]);
  } };
}
var Le = 1e-7, At = 0.1, G = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], Z = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], V = (e, t) => [e[0] * t, e[1] * t, e[2] * t], j = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], un = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], qe = (e) => Math.sqrt(j(e, e)), te = (e, t) => qe(G(e, t)), gt = (e) => V(e, 1 / qe(e));
function xo(e, t, n, o) {
  const r = G(e, t), a = Math.cos(o), s = Math.sin(o);
  return Z(t, Z(Z(V(r, a), V(un(n, r), s)), V(n, j(n, r) * (1 - a))));
}
function dn(e) {
  let t = 0, n = [0, 0, 0], o = [0, 0, 0];
  for (let r = 0; r < e.length; r++) {
    const a = e[r], s = e[(r + 1) % e.length], i = te(a, s);
    t += i, n = Z(n, V(Z(a, s), i / 2)), o = Z(o, [(a[1] - s[1]) * (a[2] + s[2]), (a[2] - s[2]) * (a[0] + s[0]), (a[0] - s[0]) * (a[1] + s[1])]);
  }
  return { pos: V(n, 1 / t), axis: gt(o) };
}
function It(e, t, n) {
  let o = Z(e, G(n.pos, t.pos)), r = t.axis, a = n.axis;
  const s = Math.acos(Math.max(-1, Math.min(1, j(r, a))));
  if (s <= 1e-4 || s >= Math.PI - 1e-4) return o;
  const i = G(n.pos, t.pos);
  j(i, r) < -1e-7 && (r = V(r, -1)), j(i, a) < 1e-7 && (a = V(a, -1));
  const f = un(r, a), l = Z(V(a, j(i, r)), V(r, -j(i, a))), u = j(l, r), c = j(l, a), d = u * c > 0 && Math.abs(u) > 1e-4 && Math.abs(c) > 1e-4 ? -1 : 1, y = Math.acos(Math.max(-1, Math.min(1, j(r, a) / (qe(r) * qe(a)))));
  return o = xo(o, n.pos, gt(f), y * d), o;
}
function wo(e, t, n, o) {
  const r = G(t, e), a = G(o, n), s = G(e, n), i = j(r, r), f = j(r, a), l = j(a, a), u = j(r, s), c = j(a, s), d = i * l - f * f;
  if (!(d <= 1e-24 * i * l))
    return { s: (f * c - l * u) / d, t: (i * c - f * u) / d };
}
function Pt(e, t, n) {
  const o = G(n, t);
  return j(G(e, t), o) / j(o, o);
}
function vo(e, t, n) {
  const o = [1 / 0, 1 / 0, 1 / 0], r = [-1 / 0, -1 / 0, -1 / 0];
  for (const { p: c } of e) for (let d = 0; d < 3; d++)
    o[d] = Math.min(o[d], c[d]), r[d] = Math.max(r[d], c[d]);
  const a = Math.hypot(r[0] - o[0], r[1] - o[1], r[2] - o[2]), s = Z(t, V(gt(G(n, t)), a)), i = [], f = (c) => c > 0 && c < 1;
  for (const c of e) for (const d of [t, s]) i.push({ vertex: c, p: c.p, d: te(d, c.p) });
  for (let c = 0; c < e.length; c++) {
    const d = e[c].p, y = e[(c + 1) % e.length].p;
    for (const w of [t, s]) {
      const g = Pt(w, d, y);
      if (f(g)) {
        const m = Z(d, V(G(y, d), g));
        i.push({ edge: c, t: g, p: m, d: te(w, m) });
      }
    }
  }
  for (const c of e) {
    const d = Pt(c.p, t, s);
    f(d) && i.push({ vertex: c, p: c.p, d: te(c.p, Z(t, V(G(s, t), d))) });
  }
  for (let c = 0; c < e.length; c++) {
    const d = e[c].p, y = e[(c + 1) % e.length].p, w = wo(t, s, d, y);
    if (!w || !f(w.s) || !f(w.t)) continue;
    const g = Z(d, V(G(y, d), w.t));
    i.push({ edge: c, t: w.t, p: g, d: te(g, Z(t, V(G(s, t), w.s))) });
  }
  if (!i.length) return;
  const l = Math.min(...i.map((c) => c.d));
  let u;
  for (const c of i) c.d <= l + Le && (!u || te(n, c.p) < te(n, u.p)) && (u = c);
  return u;
}
function Nt(e, t, n, o, r) {
  const a = vo(e, t, n);
  if (!a) return;
  if (a.vertex) return a.vertex;
  const s = a.edge, i = e[s], f = e[(s + 1) % e.length], l = a.t;
  let u;
  if (l < At ? u = i : 1 - l < At && (u = f), u && !o(u)) return u;
  const c = te(i.p, f.p);
  if (l * c < Le || (1 - l) * c < Le) return u;
  const d = { id: r(), p: a.p };
  return e.splice(s + 1, 0, d), d;
}
function Mo(e, t = "authored") {
  const n = e.length;
  if (n < 2) return e.map((m) => [...m]);
  if (e.every((m) => m.length === e[0].length)) return t === "closest" ? bo(e) : e.map((m) => [...m]);
  let o = 0;
  const r = () => o++, a = e.map((m) => m.map((h) => ({ id: r(), p: h }))), s = e.map(dn), i = e.reduce((m, h) => m + h.length, 0), f = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Set();
  for (let m = n - 1; m > 0; m--) {
    const h = [...a[m]];
    if (h.length > i) return;
    for (const p of h) {
      const b = It(p.p, s[m], s[m - 1]);
      if (te(b, s[m - 1].pos) <= Le) continue;
      const I = Nt(a[m - 1], s[m - 1].pos, b, (E) => l.has(E.id), r);
      if (!I) return;
      f.set(p.id, I.id), l.add(I.id);
    }
  }
  const u = /* @__PURE__ */ new Map();
  for (const [m, h] of f) u.has(h) || u.set(h, m);
  const c = /* @__PURE__ */ new Map(), d = /* @__PURE__ */ new Map();
  for (const m of a[0]) {
    const h = [m.id];
    d.set(m.id, m.id);
    let p = m.id;
    for (; h.length < n && u.has(p) && (p = u.get(p), p !== m.id); )
      h.push(p), d.set(p, m.id);
    c.set(m.id, h);
  }
  const y = a[0].length;
  for (let m = 0; m < n - 1; m++) {
    const h = [...a[m]];
    if (h.length > i || h.length > y) return;
    for (const p of h) {
      const b = d.get(p.id);
      if (b === void 0) return;
      const I = c.get(b), E = new Set(a[m + 1].map((x) => x.id));
      if (I.some((x) => E.has(x))) continue;
      const v = It(p.p, s[m], s[m + 1]);
      if (te(v, s[m + 1].pos) <= Le) continue;
      const S = Nt(a[m + 1], s[m + 1].pos, v, (x) => d.has(x.id), r);
      if (!S) return;
      I.push(S.id), d.set(S.id, b);
    }
  }
  const w = a[0], g = [w.map((m) => m.p)];
  for (let m = 1; m < n; m++) {
    const h = a[m];
    if (h.length !== w.length) return;
    const p = c.get(w[0].id)?.[m], b = c.get(w[1].id)?.[m], I = h.findIndex((x) => x.id === p), E = h.findIndex((x) => x.id === b);
    if (I < 0 || E < 0) return;
    const v = h.length, S = (I + 1) % v === E ? 1 : (E + 1) % v === I ? -1 : 0;
    if (!S) return;
    g.push(Array.from({ length: v }, (x, M) => h[((I + S * M) % v + v) % v].p));
  }
  return g;
}
function bo(e) {
  return pn(e).map((t, n) => hn(e[n], t));
}
var hn = (e, { start: t, forward: n }) => Array.from({ length: e.length }, (o, r) => e[n ? (t + r) % e.length : ((t - r) % e.length + e.length) % e.length]);
function pn(e, t = e.map(dn)) {
  const n = t[0], o = [{ start: 0, forward: !0 }];
  let r = e[0], a = n.pos;
  for (let s = 1; s < e.length; s++) {
    const i = e[s], f = i.length;
    let l = t[s].pos;
    const u = G(l, a);
    l = G(l, V(n.axis, j(u, n.axis)));
    const c = G(a, l);
    let d = 1 / 0, y = 0, w = !0;
    const g = (h) => {
      let p = 0;
      for (let b = 0; b < f; b++) p += te(r[b], Z(i[h(b)], c));
      return p;
    };
    for (let h = 0; h < f; h++) {
      const p = g((I) => (h + I) % f);
      p < d && (d = p, y = h, w = !0);
      const b = g((I) => ((h - I) % f + f) % f);
      b < d && (d = b, y = h, w = !1);
    }
    const m = { start: y, forward: w };
    o.push(m), r = hn(i, m), a = l;
  }
  return o;
}
var yt = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], lt = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], se = (e) => [e.x, e.y, e.z], Be = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return t > 1e-15 ? [e[0] / t, e[1] / t, e[2] / t] : null;
}, fe = (e, ...t) => {
  const n = [e[0], e[1], e[2]];
  for (const [o, r] of t)
    n[0] += o * r[0], n[1] += o * r[1], n[2] += o * r[2];
  return n;
};
function Eo(e) {
  const t = e.bbox(), n = Math.max(1, t.diagonal), o = 1e-7 * n, r = { min: [1 / 0, 1 / 0, 1 / 0], max: [-1 / 0, -1 / 0, -1 / 0], tol: o };
  for (const a of e.vertices()) re(r, [a.x, a.y, a.z]);
  for (const a of e.edges({ seams: !0 })) So(a, r);
  for (const a of e.faces()) Po(a, r);
  return Number.isFinite(r.min[0]) ? { min: r.min, max: r.max } : { min: [t.min.x, t.min.y, t.min.z], max: [t.max.x, t.max.y, t.max.z] };
}
function re(e, t) {
  for (let n = 0; n < 3; n++)
    t[n] < e.min[n] && (e.min[n] = t[n]), t[n] > e.max[n] && (e.max[n] = t[n]);
}
var Xe = (e, t) => t.some((n, o) => n < e.min[o] - e.tol || n > e.max[o] + e.tol), mn = (e, t) => t.some((n) => Xe(e, [n.x, n.y, n.z]));
function So(e, t) {
  re(t, se(e.start)), re(t, se(e.end));
  const n = e.geomType;
  if (n === "line" || n === "circle" && To(e, t)) return;
  let o = null;
  try {
    if (o = e.nurbs(), !mn(t, o.points)) return;
  } catch {
  }
  _t(n === "bspline" && o ? Io(o) : { t0: 0, t1: 1, spans: 1, at: (r) => se(e.pointAt(r)) }, t);
}
function To(e, t) {
  const n = se(e.arcCenter), o = Be(se(e.normal)), r = e.radius;
  if (!o) return !1;
  for (const a of yt) {
    const s = Be(fe(a, [-lt(a, o), o]));
    if (s)
      for (const i of [1, -1]) {
        const f = fe(n, [i * r, s]);
        Xe(t, f) && (e.isClosed || e.distanceTo(f) <= t.tol) && re(t, f);
      }
  }
  return !0;
}
function _t(e, t) {
  const n = Math.min(1024, Math.max(64, 8 * e.spans)), o = (e.t1 - e.t0) / n, r = [], a = (s) => s === n ? e.t1 : e.t0 + s * o;
  for (let s = 0; s <= n; s++) {
    const i = e.at(a(s));
    r.push(i), re(t, i);
  }
  for (let s = 0; s < 3; s++) for (const i of [1, -1]) {
    let f = 0;
    for (let u = 1; u <= n; u++) i * r[u][s] > i * r[f][s] && (f = u);
    Ao((u) => {
      const c = e.at(u);
      return re(t, c), i * c[s];
    }, a(Math.max(0, f - 1)), a(Math.min(n, f + 1)));
  }
}
function Ao(e, t, n) {
  const o = (Math.sqrt(5) - 1) / 2, r = 1e-12 * Math.max(1, Math.abs(t), Math.abs(n));
  let a = n - o * (n - t), s = t + o * (n - t), i = e(a), f = e(s);
  for (let l = 0; l < 60 && n - t > r; l++)
    i < f ? (t = a, a = s, i = f, s = t + o * (n - t), f = e(s)) : (n = s, s = a, f = i, a = n - o * (n - t), i = e(a));
}
function Io(e) {
  const t = e.degree, n = e.knots, o = e.points.length - 1, r = e.weights, a = e.points.map((c, d) => {
    const y = r ? r[d] : 1;
    return [c.x * y, c.y * y, c.z * y, y];
  }), s = n[t], i = n[o + 1];
  let f = 0;
  for (let c = t; c <= o; c++) n[c + 1] > n[c] && f++;
  const l = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]), u = (c) => {
    c = Math.min(i, Math.max(s, c));
    let d = t;
    for (; d < o && n[d + 1] <= c; ) d++;
    for (let w = 0; w <= t; w++) for (let g = 0; g < 4; g++) l[w][g] = a[w + d - t][g];
    for (let w = 1; w <= t; w++) for (let g = t; g >= w; g--) {
      const m = n[g + d - t], h = n[g + 1 + d - w] - m, p = h > 0 ? (c - m) / h : 0;
      for (let b = 0; b < 4; b++) l[g][b] = (1 - p) * l[g - 1][b] + p * l[g][b];
    }
    const y = l[t];
    return [y[0] / y[3], y[1] / y[3], y[2] / y[3]];
  };
  return { t0: s, t1: i, spans: Math.max(1, f), at: u };
}
function Po(e, t) {
  const n = e.geomType;
  if (n === "plane" || n === "cylinder" || n === "cone" || n === "extrusion") return;
  const o = (r) => Xe(t, r) && e.distanceTo(r) <= t.tol;
  if (n === "sphere") return No(e, t, o);
  if (!(n === "torus" && _o(e, t, o)) && !e.isPlanar) {
    try {
      const r = e.nurbs();
      if (r.degrees[0] === 1 || r.degrees[1] === 1 || !mn(t, r.points.flat())) return;
    } catch {
    }
    Oo(e, t);
  }
}
function No(e, t, n) {
  const o = se(e.axis.origin), r = e.radius;
  for (const a of yt) for (const s of [1, -1]) {
    const i = fe(o, [s * r, a]);
    n(i) && re(t, i);
  }
}
function _o(e, t, n) {
  const o = e.axis, r = se(o.origin), a = Be(se(o.direction)), s = e.majorRadius, i = e.radius;
  if (!a) return !1;
  for (const f of yt) {
    const l = Be(fe(f, [-lt(f, a), a]));
    if (l && Math.abs(lt(f, a)) < 1 - 1e-12)
      for (const u of [1, -1]) for (const c of [1, -1]) {
        const d = fe(r, [u * s, l], [c * i, f]);
        n(d) && re(t, d);
      }
    else $o(r, a, s, i, t, n);
  }
  return !0;
}
function $o(e, t, n, o, r, a) {
  const s = Be(Math.abs(t[0]) < 0.9 ? fe([1, 0, 0], [-t[0], t]) : fe([0, 1, 0], [-t[1], t])), i = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
  for (const f of [1, -1])
    if (Xe(r, fe(e, [f * o, t])))
      for (let l = 0; l < 72; l++) {
        const u = 2 * Math.PI * l / 72, c = fe(e, [n * Math.cos(u), s], [n * Math.sin(u), i], [f * o, t]);
        if (a(c)) {
          re(r, c);
          break;
        }
      }
}
function Oo(e, t) {
  const o = [];
  for (let r = 0; r <= 24; r++) for (let a = 0; a <= 24; a++) o.push({ u: r / 24, v: a / 24, p: se(e.positionAt(r / 24, a / 24)) });
  for (let r = 0; r < 3; r++) for (const a of [1, -1]) {
    const i = o.filter((l) => Xe(t, l.p)).sort((l, u) => a * u.p[r] - a * l.p[r]).find((l) => e.distanceTo(l.p) <= t.tol);
    if (!i) continue;
    re(t, i.p);
    const f = Ro(e, i, r, a, 1 / 24);
    e.distanceTo(f) <= t.tol && re(t, f);
  }
}
function Ro(e, t, n, o, r) {
  let { u: a, v: s } = t, i = o * t.p[n], f = t.p;
  for (let l = r; l > 1e-9; l /= 2)
    for (let u = !0, c = 0; u && c < 64; c++) {
      u = !1;
      for (const [d, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const w = Math.min(1, Math.max(0, a + d * l)), g = Math.min(1, Math.max(0, s + y * l)), m = se(e.positionAt(w, g));
        o * m[n] > i && (a = w, s = g, i = o * m[n], f = m, u = !0);
      }
    }
  return f;
}
var $t = 1024, he = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], Q = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], et = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
function gn(e) {
  const n = 1e-9 * Math.max(1, ...e.flatMap((a) => a.map(Math.abs))), o = Co(e, n);
  if (o.length > $t) throw new A("unsupported", `Hull of ${o.length} distinct vertices exceeds the exact hull budget (${$t}).`);
  if (o.length < 4) throw new A("invalid-input", "A hull needs at least four non-coplanar points.");
  const r = Do(o, n);
  return Fo(o, r, Math.min(n, 1e-9));
}
function Co(e, t) {
  const n = Math.max(t * 4, 1e-300), o = /* @__PURE__ */ new Map(), r = [];
  for (const a of e) {
    const s = a.map((l) => Math.floor(l / n));
    let i = !1;
    for (let l = -1; l <= 1 && !i; l++) for (let u = -1; u <= 1 && !i; u++) for (let c = -1; c <= 1 && !i; c++)
      for (const d of o.get(`${s[0] + l},${s[1] + u},${s[2] + c}`) ?? []) if (Math.hypot(...he(a, d)) <= t) {
        i = !0;
        break;
      }
    if (i) continue;
    const f = s.join(",");
    (o.get(f) ?? o.set(f, []).get(f)).push(a), r.push(a);
  }
  return r;
}
function Ot(e, t, n, o) {
  const r = et(he(e[n], e[t]), he(e[o], e[t])), a = Math.hypot(...r), s = a > 0 ? [r[0] / a, r[1] / a, r[2] / a] : [0, 0, 0], i = [(e[t][0] + e[n][0] + e[o][0]) / 3, (e[t][1] + e[n][1] + e[o][1]) / 3, (e[t][2] + e[n][2] + e[o][2]) / 3];
  return { v: [t, n, o], n: s, d: Q(s, i), area: a / 2, alive: !0 };
}
function Do(e, t) {
  const n = e.length;
  let o = 0;
  for (let h = 1; h < n; h++) e[h][0] < e[o][0] && (o = h);
  let r = -1, a = -1;
  for (let h = 0; h < n; h++) {
    const p = Math.hypot(...he(e[h], e[o]));
    p > a && (a = p, r = h);
  }
  let s = -1;
  a = -1;
  const i = he(e[r], e[o]);
  for (let h = 0; h < n; h++) {
    const p = Math.hypot(...et(i, he(e[h], e[o])));
    p > a && (a = p, s = h);
  }
  if (!(a > t * Math.hypot(...i))) throw new A("invalid-input", "The hull is flat (all points collinear).");
  const f = Ot(e, o, r, s);
  let l = -1;
  a = -1;
  for (let h = 0; h < n; h++) {
    const p = Math.abs(Q(f.n, e[h]) - f.d);
    p > a && (a = p, l = h);
  }
  if (!(a > t)) throw new A("invalid-input", "The hull is flat (all points coplanar).");
  const u = [], c = /* @__PURE__ */ new Map(), d = (h, p, b) => {
    const I = Ot(e, h, p, b), E = u.length;
    return u.push(I), c.set(h * n + p, E), c.set(p * n + b, E), c.set(b * n + h, E), E;
  }, y = (h) => {
    const p = u[h];
    p.alive = !1;
    const [b, I, E] = p.v;
    for (const v of [b * n + I, I * n + E, E * n + b]) c.get(v) === h && c.delete(v);
  };
  Q(f.n, e[l]) - f.d > 0 ? (d(o, s, r), d(o, r, l), d(r, s, l), d(s, o, l)) : (d(o, r, s), d(o, l, r), d(r, l, s), d(s, l, o));
  const w = /* @__PURE__ */ new Set([o, r, s, l]), g = e.reduce((h, p) => [h[0] + p[0] / n, h[1] + p[1] / n, h[2] + p[2] / n], [0, 0, 0]), m = [...e.keys()].filter((h) => !w.has(h)).sort((h, p) => Math.hypot(...he(e[p], g)) - Math.hypot(...he(e[h], g)));
  for (const h of m) {
    const p = e[h];
    let b = -1, I = t;
    for (let x = 0; x < u.length; x++) {
      const M = u[x];
      if (!M.alive) continue;
      const T = Q(M.n, p) - M.d;
      T > I && (I = T, b = x);
    }
    if (b < 0) continue;
    const E = /* @__PURE__ */ new Set([b]), v = [b];
    for (; v.length; ) {
      const x = v.pop(), [M, T, P] = u[x].v;
      for (const [C, R] of [[M, T], [T, P], [P, M]]) {
        const D = c.get(R * n + C);
        D === void 0 || E.has(D) || Q(u[D].n, p) - u[D].d > t && (E.add(D), v.push(D));
      }
    }
    const S = [];
    for (const x of E) {
      const [M, T, P] = u[x].v;
      for (const [C, R] of [[M, T], [T, P], [P, M]]) {
        const D = c.get(R * n + C);
        (D === void 0 || !E.has(D)) && S.push([C, R]);
      }
    }
    for (const x of E) y(x);
    for (const [x, M] of S) d(x, M, h);
  }
  return u.filter((h) => h.alive);
}
function Fo(e, t, n) {
  const o = e.length, r = /* @__PURE__ */ new Map();
  t.forEach((d, y) => {
    const [w, g, m] = d.v;
    r.set(w * o + g, y), r.set(g * o + m, y), r.set(m * o + w, y);
  });
  const a = new Array(t.length).fill(-1), s = [], i = [...t.keys()].sort((d, y) => t[y].area - t[d].area);
  for (const d of i) {
    if (a[d] >= 0) continue;
    const { n: y, d: w } = t[d], g = s.length, m = [d];
    a[d] = g;
    for (let p = 0; p < m.length; p++) {
      const [b, I, E] = t[m[p]].v;
      for (const [v, S] of [[b, I], [I, E], [E, b]]) {
        const x = r.get(S * o + v);
        if (x === void 0 || a[x] >= 0) continue;
        const M = t[x];
        Q(M.n, y) < 1 - 1e-6 || M.v.some((T) => Math.abs(Q(y, e[T]) - w) > n) || (a[x] = g, m.push(x));
      }
    }
    const h = m.length > 1 ? zo(m.map((p) => t[p].v), o) : t[d].v.slice();
    if (h) s.push(h);
    else {
      a[d] = g, s.push(t[d].v.slice());
      for (const p of m.slice(1))
        a[p] = s.length, s.push(t[p].v.slice());
    }
  }
  const f = /* @__PURE__ */ new Map();
  for (const d of s) for (const y of d) f.set(y, (f.get(y) ?? 0) + 1);
  const l = s.map((d) => {
    const y = d.filter((w) => (f.get(w) ?? 0) > 2);
    return y.length >= 3 ? y : d;
  }), u = [...new Set(l.flat())].sort((d, y) => d - y), c = new Map(u.map((d, y) => [d, y]));
  return { points: u.map((d) => e[d]), faces: l.map((d) => d.map((y) => c.get(y))) };
}
function zo(e, t) {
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
function Lo(e, t, n = 1e-9) {
  const o = [];
  for (const r of t) {
    const a = Bo(e, r);
    if (r.length === 3 || !a) {
      o.push([...r]);
      continue;
    }
    const s = r.reduce((i, f) => i + Q(a, e[f]), 0) / r.length;
    if (r.every((i) => Math.abs(Q(a, e[i]) - s) <= n)) {
      o.push([...r]);
      continue;
    }
    o.push(...Uo(e, r, a));
  }
  return o;
}
function Bo(e, t) {
  const n = [0, 0, 0];
  for (let r = 0; r < t.length; r++) {
    const a = e[t[r]], s = e[t[(r + 1) % t.length]];
    n[0] += (a[1] - s[1]) * (a[2] + s[2]), n[1] += (a[2] - s[2]) * (a[0] + s[0]), n[2] += (a[0] - s[0]) * (a[1] + s[1]);
  }
  const o = Math.hypot(...n);
  return o > 0 ? [n[0] / o, n[1] / o, n[2] / o] : null;
}
function Uo(e, t, n) {
  const o = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], r = et(n, o), a = Math.hypot(...r), s = [r[0] / a, r[1] / a, r[2] / a], i = et(n, s), f = new Map(t.map((w) => [w, [Q(e[w], s), Q(e[w], i)]])), l = (w, g, m) => {
    const [h, p] = f.get(w), [b, I] = f.get(g), [E, v] = f.get(m);
    return (b - h) * (v - p) - (I - p) * (E - h);
  }, u = (w, g, m, h) => l(g, m, w) >= 0 && l(m, h, w) >= 0 && l(h, g, w) >= 0, c = [...t], d = [];
  let y = 0;
  for (; c.length > 3 && y++ < 10 * t.length * t.length; ) {
    let w = !1;
    for (let g = 0; g < c.length; g++) {
      const m = c[(g + c.length - 1) % c.length], h = c[g], p = c[(g + 1) % c.length];
      if (!(l(m, h, p) <= 0) && !c.some((b) => b !== m && b !== h && b !== p && u(b, m, h, p))) {
        d.push([m, h, p]), c.splice(g, 1), w = !0;
        break;
      }
    }
    if (!w) break;
  }
  if (c.length > 3)
    for (let w = 1; w + 1 < c.length; w++) d.push([c[0], c[w], c[w + 1]]);
  else d.push(c);
  return d;
}
function Ho(e, t) {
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
function Xo(e) {
  const t = e.length;
  if (t < 4) return null;
  let n = 1;
  for (const r of e) n = Math.max(n, Math.abs(r[0]), Math.abs(r[1]));
  const o = Wo(e, 1e-9 * n);
  for (let r = 0; r < t; r++) {
    for (let a = r + 2; a < t; a++) {
      const s = r === 0 && a === t - 1 ? null : o.edgesCross(r, a);
      if (s) return { edges: [r, a], at: s };
    }
    for (let a = 0; a < t; a++) if (o.passesThrough(r, a)) return { edges: [r, (a - 1 + t) % t], at: [e[a][0], e[a][1]] };
  }
  return null;
}
function Wo(e, t) {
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
      const y = (u[0] - l[0]) * (d[1] - c[1]) - (u[1] - l[1]) * (d[0] - c[0]), w = ((c[0] - l[0]) * (d[1] - c[1]) - (c[1] - l[1]) * (d[0] - c[0])) / y;
      return [l[0] + w * (u[0] - l[0]), l[1] + w * (u[1] - l[1])];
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
function jo(e, t, n) {
  let o = t;
  const r = [], a = (s, i) => ((!Array.isArray(i) || i.length !== 2) && $(`${s} must be a 2D point.`), X(s, i[0], i[1]), i);
  for (const s of n) {
    const i = s.kind === "spline" ? a("Spline point", s.through.at(-1) ?? $("A spline needs at least one point.")) : a("Path point", s.to);
    s.kind === "line" ? r.push(e.Line(q(o), q(i))) : s.kind === "arc" ? r.push(e.ThreePointArc(q(o), q(a("Arc point", s.via)), q(i))) : s.kind === "radiusArc" ? (X("Arc radius", s.radius), r.push(e.RadiusArc(q(o), q(i), s.radius))) : s.kind === "sagittaArc" ? (X("Arc sagitta", s.sagitta), r.push(e.SagittaArc(q(o), q(i), s.sagitta))) : s.kind === "spline" ? r.push(e.Spline(q(o), ...s.through.map((f) => q(a("Spline point", f))))) : $(`Unknown path segment kind '${s.kind}'.`), o = i;
  }
  return Math.hypot(o[0] - t[0], o[1] - t[1]) > 1e-9 && r.push(e.Line(q(o), q(t))), r;
}
function Rt(e, t) {
  const n = Xo(t);
  if (!n) return;
  const [o, r] = n.at.map((a) => +a.toPrecision(6));
  $(`The ${e} crosses itself at (${o}, ${r}), so it bounds no region. Reorder its points so no edges cross, or give each region its own contour.`);
}
function ko(e) {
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
function Go(e) {
  return {
    polygon(t) {
      (!Array.isArray(t) || !t.length) && $("A polygon profile needs at least one contour.");
      for (const n of t) {
        (!Array.isArray(n) || n.length < 3) && $("Each polygon contour needs at least three points.");
        for (const o of n) X("Polygon points", o[0], o[1]);
        Rt("polygon contour", n);
      }
      return _("Polygon", () => {
        const n = t.map((r) => e.Polygon(r.map((a) => [a[0], a[1]]))).sort((r, a) => a.area - r.area), o = t.length === 1 ? t[0].filter((r, a, s) => a < s.length - 1 || r[0] !== s[0][0] || r[1] !== s[0][1]) : void 0;
        return K(n.length === 1 ? n[0] : e.xor(n[0], ...n.slice(1)), void 0, o?.map((r) => [r[0], r[1], 0]));
      });
    },
    circle(t) {
      return Y("Circle radius", t), _("Circle", () => K(e.Circle(t)));
    },
    rectangle(t, n, o) {
      return Y("Rectangle size", t, n), _("Rectangle", () => K(o ? e.Rectangle(t, n) : e.Rectangle(t, n, { align: "min" })));
    },
    roundedRectangle(t, n, o) {
      return Y("Rounded rectangle size and radius", t, n, o), o >= Math.min(t, n) / 2 && $("The corner radius must be below half the short side."), _("RoundedRectangle", () => K(e.RoundedRectangle(t, n, o)));
    },
    path(t, n) {
      return (!Array.isArray(n) || !n.length) && $("A path profile needs at least one segment."), X("Path start", ...Array.isArray(t) ? t : [NaN]), _("path", () => {
        const o = jo(e, t, n), r = ko(o);
        Rt("path outline", r);
        const a = r.length === o.length ? r.map(([s, i]) => [s, i, 0]) : void 0;
        return K(e.makeFace(new e.Wire(o)), new e.Wire(o), a);
      });
    },
    text(t, n) {
      (typeof t != "string" || !t.length) && $("Text must be a non-empty string."), Y("Text size", n);
      try {
        return K(e.Text(t, n));
      } catch (o) {
        if (o instanceof e.FontError) throw new A("unsupported", `Text needs a font, and this package ships none (the upstream default font is left out): ${o.message}`, { cause: o });
        return _("Text", () => {
          throw o;
        });
      }
    },
    union: (t, ...n) => _("fuse (2D)", () => K(n.length ? e.fuse(H(t), ...n.map(H)) : H(t))),
    subtract: (t, ...n) => _("cut (2D)", () => K(n.length ? e.cut(H(t), ...n.map(H)) : H(t))),
    intersect: (t, ...n) => _("intersect (2D)", () => K(n.length ? e.intersect(H(t), ...n.map(H)) : H(t))),
    hull: (...t) => (t.length || $("A hull needs at least one profile."), _("Hull (2D)", () => K(e.Hull(...t.map(H))))),
    translate: (t, [n, o]) => (X("Profile offset", n, o), _("translate (2D)", () => K(H(t).translate([n, o, 0])))),
    rotate: (t, n) => (X("Profile angle", n), _("rotate (2D)", () => K(H(t).rotate(e.Axis.Z, n)))),
    scale: (t, [n, o]) => (X("Profile scale", n, o), (n === 0 || o === 0) && $("A zero profile scale flattens the profile."), _("scale (2D)", () => K(H(t).scale([n, o, 1])))),
    offset: (t, n, o) => (X("Profile offset distance", n), _("offset (2D)", () => K(e.offset(H(t), n, { corners: o ? "round" : "sharp" })))),
    bounds: (t) => {
      const n = H(t).bbox();
      return { min: [n.min.x, n.min.y], max: [n.max.x, n.max.y] };
    },
    area: (t) => _("area (2D)", () => H(t).area)
  };
}
var le = (e) => [e.x, e.y, e.z], Ct = (e) => e._identity(), Dt = 48;
function Vo(e) {
  const t = e.degree, n = e.knots, o = e.points.length - 1, r = e.weights, a = e.points.map((l, u) => {
    const c = r ? r[u] : 1;
    return [l.x * c, l.y * c, l.z * c, c];
  }), s = n[t], i = n[o + 1], f = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]);
  return (l) => {
    const u = Math.min(i, Math.max(s, s + l * (i - s)));
    let c = t;
    for (; c < o && n[c + 1] <= u; ) c++;
    for (let y = 0; y <= t; y++) for (let w = 0; w < 4; w++) f[y][w] = a[y + c - t][w];
    for (let y = 1; y <= t; y++) for (let w = t; w >= y; w--) {
      const g = n[w + c - t], m = n[w + 1 + c - y] - g, h = m > 0 ? (u - g) / m : 0;
      for (let p = 0; p < 4; p++) f[w][p] = (1 - h) * f[w - 1][p] + h * f[w][p];
    }
    const d = f[t];
    return [d[0] / d[3], d[1] / d[3], d[2] / d[3]];
  };
}
function Ko(e, t) {
  const n = le(e.start), o = le(e.end);
  if (t === "line") return [n, o];
  let r = (i) => le(e.pointAt(i)), a = 16;
  if (t === "circle") {
    const i = e.length / (2 * Math.PI * Math.max(e.radius, 1e-12));
    a = Math.max(4, Math.min(Dt, Math.ceil(48 * i)));
  } else if (t === "bspline")
    try {
      const i = e.nurbs(), f = Vo(i), l = f(0), u = (c, d) => Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]);
      r = u(l, n) <= u(l, o) ? f : (c) => f(1 - c), a = Math.max(8, Math.min(Dt, 4 * (i.points.length - i.degree)));
    } catch {
    }
  const s = [n];
  for (let i = 1; i < a; i++) s.push(r(i / a));
  return s.push(o), s;
}
function Yo(e) {
  const t = [...e.faces()], n = /* @__PURE__ */ new Map(), o = t.map((a, s) => {
    n.set(Ct(a), s);
    const i = a.geomType, f = a.interiorPoint(), l = { index: s, name: a.name, surface: i, area: a.area, point: le(f), normal: le(a.normalAt(f)) };
    if (i === "cylinder" || i === "cone" || i === "sphere" || i === "torus") {
      const u = a.axis;
      return { ...l, radius: a.radius, axis: { origin: le(u.origin), direction: le(u.direction) } };
    }
    return l;
  }), r = [...e.edges()].map((a, s) => {
    const i = a.geomType, f = Ko(a, i), l = [...a.faces()].map((c) => n.get(Ct(c))).filter((c) => c !== void 0), u = { index: s, curve: i, faces: l, length: a.length, closed: a.isClosed, points: f };
    return i === "circle" ? { ...u, radius: a.radius, center: le(a.arcCenter), axis: le(a.normal) } : u;
  });
  return { faces: o, edges: r };
}
function Zo(e, t) {
  const n = [...e.faces()];
  if (t.length !== n.length) throw new RangeError(`nameFaces: ${t.length} names for ${n.length} faces.`);
  let o = e;
  return t.forEach((r, a) => {
    r !== null && (o = o.named(r === "" ? null : r, { faces: [n[a]] }));
  }), o;
}
function Qo(e, t) {
  const n = [...e.edges()];
  if (!t.length) throw new RangeError("Select at least one edge.");
  if (new Set(t).size !== t.length) throw new RangeError("Each edge may be selected once.");
  return t.map((o) => {
    if (!Number.isInteger(o) || o < 0 || o >= n.length) throw new RangeError(`Edge index ${o} is not an edge of this solid (it has ${n.length}).`);
    return n[o];
  });
}
var Jo = 0.01, qo = 10, er = "MIT AND Apache-2.0", Me = 65536, ft, Pe, tr = () => new URL("" + new URL("smlibwasm-Bw7fxXQ_.wasm", import.meta.url).href, import.meta.url);
async function nr(e) {
  if (e.wasmModule) return e.wasmModule;
  if (e.wasmBinary) return e.wasmBinary;
  const t = tr(), n = e.locateFile ? e.locateFile("smlibwasm.wasm", new URL(".", t).href) : t.href, o = !!globalThis.process?.versions?.node;
  if (n.startsWith("file:") || o && !/^[a-z]+:/i.test(n)) {
    const { readFile: a } = await import("../geometry.worker-DiPeoB_N.js").then(function(i) {
      return i._;
    }), { fileURLToPath: s } = await import("../geometry.worker-DiPeoB_N.js").then(function(i) {
      return i._;
    });
    return a(n.startsWith("file:") ? s(n) : n);
  }
  const r = await fetch(n);
  if (!r.ok) throw new Error(`fetching ${n}: ${r.status} ${r.statusText}`);
  return new Uint8Array(await r.arrayBuffer());
}
var ie = { module: "a", name: "D" };
function or(e, t, n) {
  const o = Math.floor(t / Me);
  return (r, a) => {
    let s;
    const i = r[ie.module], f = i?.[ie.name];
    return i && typeof f == "function" && (i[ie.name] = (l) => {
      s = l >>> 0;
      try {
        return f(l);
      } finally {
        s = void 0;
      }
    }), (async () => {
      if (!i || typeof f != "function") throw new Error(`the loader has no heap-resize import ${ie.module}.${ie.name} to hold the memory ceiling with`);
      const l = await nr(e), u = l instanceof WebAssembly.Module ? l : await WebAssembly.compile(l);
      if (!WebAssembly.Module.imports(u).some((w) => w.module === ie.module && w.name === ie.name && w.kind === "function"))
        throw new Error(`the module imports no function ${ie.module}.${ie.name}: it is not the pinned smlibwasm build`);
      const c = await WebAssembly.instantiate(u, r), d = Object.values(c.exports).find((w) => w instanceof WebAssembly.Memory);
      if (!d) throw new Error("the module exports no memory");
      if (d.buffer.byteLength > o * Me) throw new Error(`the memory ceiling ${t} bytes is below the module's initial ${d.buffer.byteLength} bytes`);
      const y = d.grow.bind(d);
      Object.defineProperty(d, "grow", {
        configurable: !0,
        value: (w) => {
          const g = d.buffer.byteLength / Me;
          if (s === void 0 || Math.ceil(s / Me) > o || g >= o) throw new RangeError(`WebAssembly memory ceiling of ${o * Me} bytes reached`);
          return y(Math.min(w, o - g));
        }
      }), a(c);
    })().catch((l) => n(l instanceof Error ? l : new Error(String(l)))), {};
  };
}
async function rr(e) {
  const { init: t } = await import("./chunk-WNM5TYC5-DPBFlphI.js").then(function(a) {
    return a.c;
  }), { maxMemoryBytes: n, ...o } = e, r = { ...o };
  delete r.guardSeconds;
  try {
    if (n === void 0) return await t(r);
    (!(n > 0) || !Number.isFinite(n)) && $("maxMemoryBytes must be a positive number of bytes.");
    const a = Math.floor(n / Me) * Me;
    if (Pe)
      return a !== Pe.bytes && $(`The kernel was loaded with a memory ceiling of ${Pe.bytes} bytes; it loads once per process or worker.`), await Pe.loaded;
    let s = () => {
    };
    const i = new Promise((l, u) => {
      s = u;
    }), f = Promise.race([t({ instantiateWasm: or(r, n, s) }), i]);
    Pe = { bytes: a, loaded: f };
    try {
      const l = await f;
      return ft = a, l;
    } catch (l) {
      throw Pe = void 0, l;
    }
  } catch (a) {
    throw a instanceof A ? a : new A("invalid-input", `Could not load SMLib: ${a instanceof Error ? a.message : String(a)}`, { cause: a });
  }
}
var Ft = (e) => {
  const t = e.tolerance ?? Jo, n = e.angleDeg ?? qo;
  return Y("Tessellation tolerance and angle", t, n), { tolerance: t, angle: n };
};
function sr({ sm: e, solid: t }) {
  return {
    box(n) {
      return Y("Box size", ...n), _("Box", () => t("Box", e.Box(n[0], n[1], n[2])));
    },
    cylinder(n, o) {
      return Y("Cylinder radius and height", n, o), _("Cylinder", () => t("Cylinder", e.Cylinder(n, o)));
    },
    cone(n, o, r) {
      return X("Cone radii", n, o), Y("Cone height", r), (n < 0 || o < 0 || !(n > 0 || o > 0)) && $("Cone radii must be non-negative and not both zero."), _("Cone", () => t("Cone", n === o ? e.Cylinder(n, r) : e.Cone(n, o, r)));
    },
    sphere(n) {
      return Y("Sphere radius", n), _("Sphere", () => t("Sphere", e.Sphere(n)));
    },
    torus(n, o) {
      return Y("Torus radii", n, o), o >= n && $("The tube radius must be smaller than the major radius."), _("Torus", () => t("Torus", e.Torus(n, o)));
    },
    polyhedron(n, o) {
      (!Array.isArray(n) || n.length < 4 || !Array.isArray(o) || o.length < 4) && $("A polyhedron needs at least four points and four faces.");
      for (const r of n) X("Polyhedron points", r[0], r[1], r[2]);
      for (const r of o) (!Array.isArray(r) || r.length < 3 || r.some((a) => !Number.isInteger(a) || a < 0 || a >= n.length)) && $("Polyhedron faces must index at least three existing points.");
      return _("stitch (polyhedron)", () => e.scope(() => {
        const r = Lo(n, o).map((s) => {
          const i = s.map((f) => oe(n[f]));
          return e.makeFace(e.Polyline(...i, i[0]));
        }), a = e.stitch(...r);
        return (!(a instanceof e.Part) || !a.isValid()) && $("The polyhedron faces do not close around a valid solid."), pe(a);
      }));
    }
  };
}
function yn(e, t, n) {
  return (Mo(t, n) ?? $("The loft sections cannot be matched vertex to vertex.")).map((r) => new e.Wire(r.map((a, s) => e.Line(oe(a), oe(r[(s + 1) % r.length])))));
}
var ar = 1e-6, we = (e) => [e.x, e.y, e.z];
function ir(e, t) {
  const n = t.map((i, f) => cr(i, f));
  if (n.every((i) => i.every((f) => f.geomType === "line")))
    return yn(e, n.map((i) => i.map((f) => we(f.start))), "closest");
  if (n.some((i) => i.length !== n[0].length))
    throw new A("unsupported", `Loft pairing 'closest' matches sections with different edge counts (${n.map((i) => i.length).join(", ")}) only when every edge is straight; these have curved edges. Use pairing 'authored', or give the sections equal edge counts.`);
  const o = (i) => i.some((f, l) => {
    const u = i[(l + i.length - 1) % i.length].tangentAt(1), c = f.tangentAt(0);
    return Math.acos(Math.max(-1, Math.min(1, u.x * c.x + u.y * c.y + u.z * c.z))) > ar;
  });
  if (!n.some(o)) return;
  const r = n.map((i) => ({ pos: lr(i), axis: [0, 0, 1] })), a = pn(n.map((i) => i.map((f) => we(f.start))), r), s = t.map((i) => !!Je(i.profile));
  return n.map((i, f) => {
    const { start: l, forward: u } = a[f], c = i.length, d = Array.from({ length: c }, (y, w) => u ? i[(l + w) % c] : i[((l - 1 - w) % c + c) % c]);
    return new e.Wire(d.map((y) => {
      const [w, g] = u ? [y.start, y.end] : [y.end, y.start];
      if (y.geomType === "line") return e.Line(we(w), we(g));
      if (y.geomType === "circle") return e.ThreePointArc(we(w), we(y.pointAt(0.5)), we(g));
      if (u && s[f]) return y;
      throw new A("unsupported", `Loft pairing 'closest' would run section ${f + 1} ${u ? "from another vertex" : "the other way round"}, and it has a ${y.geomType} edge, which this kernel re-starts only as drawn in a path profile; it re-starts lines and circular arcs. Use pairing 'authored', or draw the section from the vertex and in the direction it pairs with.`);
    }));
  });
}
function cr(e, t) {
  const n = (s) => {
    throw new A("unsupported", `Loft pairing 'closest' needs single-outline sections; section ${t + 1} ${s}. Use pairing 'authored' for it.`);
  };
  let o = Je(e.profile);
  if (!o) {
    const s = [...H(e.profile).faces()];
    s.length !== 1 && n(`has ${s.length} regions`), [...s[0].innerWires()].length && n("has holes"), o = s[0].outerWire();
  }
  const r = [...o.translate(oe(e.at)).edges()], a = (s, i) => Math.hypot(s.x - i.x, s.y - i.y, s.z - i.z) <= 1e-7;
  for (let s = 0; s < r.length; s++) {
    const i = r[s], f = r[(s + 1) % r.length];
    a(i.end, f.start) || n("is not one closed chain of edges"), i.isClosed && r.length > 1 && n("has a closed edge among others");
  }
  return r;
}
function lr(e) {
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
function fr({ sm: e, solid: t }) {
  return {
    extrude(n, o) {
      return Y("Extrusion height", o), _("extrude", () => t("extrude", e.extrude(H(n), o)));
    },
    revolve(n, o) {
      return X("Revolution angle", o), (o === 0 || Math.abs(o) > 360) && $("Revolution angle must be in (0, 360] degrees in magnitude."), _("revolve", () => e.scope(() => {
        const r = H(n).rotate(e.Axis.X, 90), a = e.revolve(r, e.Axis.Z, Math.abs(o));
        return t("revolve", o < 0 ? a.mirror(new e.Plane([0, 0, 0], void 0, [0, 1, 0])) : a);
      }));
    },
    loft(n, o = {}) {
      (!Array.isArray(n) || n.length < 2) && $("A loft needs at least two sections.");
      for (const a of n) X("Loft section position", ...a.at);
      const r = o.pairing ?? "authored";
      return r !== "authored" && r !== "closest" && $(`Unknown loft pairing '${String(r)}' (authored or closest).`), _("loft", () => e.scope(() => {
        const a = !!o.ruled, s = n.map((u) => Tt(u.profile)?.length), i = s.some((u) => u !== s[0]);
        if (s.every((u) => u !== void 0) && (i || r === "closest"))
          return t("loft", e.loft(yn(e, n.map((u) => Tt(u.profile).map((c) => [c[0] + u.at[0], c[1] + u.at[1], c[2] + u.at[2]])), r), { ruled: a }));
        if (r === "closest") {
          const u = ir(e, n);
          if (u) return t("loft", e.loft(u, { ruled: a }));
        }
        const l = (n.every((u) => Je(u.profile)) ? n.map((u) => Je(u.profile).translate(oe(u.at))) : void 0) ?? n.map((u) => H(u.profile).translate(oe(u.at)));
        return t("loft", e.loft(l, { ruled: a }));
      }));
    },
    sweep(n, o) {
      (!Array.isArray(o) || o.length < 2) && $("A sweep rail needs at least two points.");
      for (const r of o) X("Sweep rail points", ...r);
      return _("sweep", () => e.scope(() => {
        const r = o.map(oe), a = r.length === 2 ? e.Line(r[0], r[1]) : e.Polyline(r);
        return t("sweep", e.sweep(H(n), a));
      }));
    }
  };
}
function ur({ sm: e, solid: t }) {
  return {
    union: (n, ...o) => _("fuse", () => t("fuse", o.length ? e.fuse(F(n), ...o.map(F)) : F(n))),
    subtract: (n, ...o) => _("cut", () => t("cut", o.length ? e.cut(F(n), ...o.map(F)) : F(n))),
    intersect: (n, ...o) => _("intersect", () => t("intersect", o.length ? e.intersect(F(n), ...o.map(F)) : F(n))),
    splitByPlane: (n, o, r) => {
      const a = Ye("Split normal", o);
      return X("Split offset", r), _("split", () => {
        const [s, i] = e.split(F(n), new e.Plane([a[0] * r, a[1] * r, a[2] * r], void 0, a), "both");
        return [t("split", s), t("split", i)];
      });
    },
    translate: (n, o) => (X("Translation", ...o), _("translate", () => pe(F(n).translate(oe(o))))),
    rotate: (n, o, r, a = [0, 0, 0]) => {
      const s = Ye("Rotation axis", o);
      return X("Rotation angle and pivot", r, ...a), _("rotate", () => pe(F(n).rotate(new e.Axis(oe(a), s), r)));
    },
    mirror: (n, o, r = [0, 0, 0]) => {
      const a = Ye("Mirror normal", o);
      return X("Mirror origin", ...r), _("mirror", () => pe(F(n).mirror(new e.Plane(oe(r), void 0, a))));
    },
    scale: (n, o) => (X("Scale factors", ...o), o.some((r) => r === 0) && $("A zero scale factor flattens the solid."), _("scale", () => pe(F(n).scale(oe(o), [0, 0, 0]))))
  };
}
function dr(e) {
  const { sm: t, solid: n, face: o } = e, r = (s, i) => {
    if (i === "all") return s.edges();
    if (i && typeof i == "object" && "edgeIndices" in i) {
      Array.isArray(i.edgeIndices) || $("edgeIndices must be an array of edge indices.");
      try {
        return Qo(s, i.edgeIndices);
      } catch (f) {
        throw f instanceof RangeError && $(f.message), f;
      }
    }
    return o(s, i).edges();
  }, a = (s) => Array.isArray(s) && typeof s[0] == "number" || !!s && typeof s == "object" && "faceNormal" in s;
  return {
    fillet: (s, i, f = "all") => (Y("Fillet radius", i), _("fillet", () => n("fillet", t.fillet(r(F(s), f), i)))),
    chamfer: (s, i, f = "all") => (Y("Chamfer distance", i), _("chamfer", () => n("chamfer", t.chamfer(r(F(s), f), i)))),
    topology: (s) => _("topology", () => t.scope(() => Yo(F(s)))),
    nameFaces: (s, i) => ((!Array.isArray(i) || i.some((f) => f !== null && typeof f != "string")) && $("Face names must be strings or null."), _("named", () => {
      try {
        return n("named", Zo(F(s), i));
      } catch (f) {
        throw f instanceof RangeError && $(f.message), f;
      }
    })),
    shell: (s, i, f) => {
      Y("Shell thickness", i);
      const l = f === void 0 ? [] : a(f) ? [f] : [...f];
      return _("shell", () => {
        const u = F(s), c = l.map((d) => o(u, d));
        return n("shell", t.shell(u, -i, c.length ? c : null));
      });
    }
  };
}
function hr({ sm: e }) {
  return {
    volume: (t) => _("volume", () => F(t).volume),
    area: (t) => _("area", () => F(t).area),
    // Not SMLib's bbox(): it misses interior extremes of some rotated spheres (see bbox.ts).
    bbox: (t) => _("bbox", () => Eo(F(t))),
    massProperties: (t) => _("massProperties", () => {
      const n = F(t).massProperties(1), o = n.inertia, r = (f, l) => (o[f][l] + o[l][f]) / 2, a = [[o[0][0], r(0, 1), r(0, 2)], [r(0, 1), o[1][1], r(1, 2)], [r(0, 2), r(1, 2), o[2][2]]], { values: s, vectors: i } = mo(a);
      return { volume: n.volume, centroid: [n.center.x, n.center.y, n.center.z], inertia: a, principalMoments: s, principalAxes: i };
    }),
    isValid: (t) => _("isValid", () => F(t).isValid()),
    solidCount: (t) => _("solids", () => e.scope(() => F(t).solids().length)),
    components: (t) => _("solids", () => [...F(t).solids()].map(pe))
  };
}
var xn = () => {
}, pr = 1e3, mr = "ISO-10303-21", gr = /END-ISO-10303-21;\s*$/;
function yr(e) {
  let t = e.length;
  for (; t > 0 && (e.charCodeAt(t - 1) === 0 || e.charCodeAt(t - 1) === 26); ) t--;
  return e.slice(0, t);
}
function xr(e) {
  if (typeof e == "string") return e;
  if (e instanceof Uint8Array) {
    let t = "";
    for (let n = 0; n < e.length; n += 32768) t += String.fromCharCode(...e.subarray(n, n + 32768));
    return t;
  }
  return $("STEP input must be text or bytes (a Uint8Array).");
}
function wr(e, t, n) {
  const o = xr(t);
  o.length || $("STEP input must not be empty."), o.replace(/^\uFEFF|^\xEF\xBB\xBF/, "").trimStart().startsWith(mr) || $("This is not a STEP file: it does not start with ISO-10303-21."), gr.test(yr(o)) || $("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).");
  const r = [];
  let a;
  e.setWarningHandler((u) => {
    r.push(String(u));
  });
  try {
    a = e.fromStep(o, { strict: !0 });
  } catch (u) {
    const c = u instanceof Error ? u.message : String(u);
    throw u instanceof e.KernelError ? new A("kernel-failure", `SMLib fromStep failed: ${c}`, { cause: u }) : u instanceof e.ModelingError ? new A("unsupported", /holds no B-rep/.test(c) ? "The STEP file holds no solid (no B-rep body)." : `The STEP file cannot be read exactly: ${c.replace(/^import STEP: /, "")}`, { cause: u }) : new A("invalid-input", `The STEP file is malformed: ${c}`, { cause: u });
  } finally {
    e.setWarningHandler(xn);
  }
  const s = Array.isArray(a) ? [...a] : [a], i = () => s.forEach((u) => u?.dispose?.());
  try {
    if (!s.length) throw new A("unsupported", "The STEP file holds no solid (no B-rep body).");
    if (s.length > n) throw new A("unsupported", `The STEP file holds ${s.length} bodies; at most ${n} can be imported.`);
    const u = (c, d) => c.name ? `body ${d + 1} ('${c.name}')` : `body ${d + 1}`;
    s.forEach((c, d) => {
      if (!(c instanceof e.Part)) {
        const g = c instanceof e.Shell ? "an open surface (a sheet), not a closed solid" : `not a solid (${c?.constructor?.name ?? typeof c})`;
        throw new A("unsupported", `The STEP file's ${u(c, d)} is ${g}.`);
      }
      const y = _("isValid", () => c.isValid()), w = y ? _("volume", () => c.volume) : 0;
      if (!y || !(w > 0)) throw new A("unsupported", `The STEP file's ${u(c, d)} is not a valid closed solid, even after repair.`);
    });
  } catch (u) {
    throw i(), u;
  }
  const f = s.map((u) => {
    const c = u.color;
    return { solid: pe(u), name: typeof u.name == "string" && u.name ? u.name : null, color: c ? [Number(c[0]), Number(c[1]), Number(c[2])] : null, occurrence: null };
  });
  let l = "unknown";
  try {
    const u = po(o);
    u.bodies.length === f.length && u.names.every((c, d) => c === f[d].name) ? (f.forEach((c, d) => {
      c.occurrence = u.bodies[d];
    }), l = u.assembly ? "assembly" : "flat") : r.push(`The product structure was not kept: it lists ${u.bodies.length} bodies where the reader built ${f.length}, or names them differently; the bodies are imported without it.`);
  } catch (u) {
    r.push(`The product structure was not kept: ${u instanceof Error ? u.message : String(u)}.`);
  }
  return { bodies: f, notes: r, structure: l };
}
var zt = 1e3;
function Lt(e, t) {
  if (e !== void 0)
    return (typeof e != "string" || !e.length || e.length > zt || [...e].some((n) => n.charCodeAt(0) < 32 || n.charCodeAt(0) === 127)) && $(`${t} must be a non-empty string of at most ${zt} characters without control characters.`), e;
}
function vr(e, t, n) {
  (!n || typeof n != "object") && $("exportStep options must be an object.");
  const o = Lt(n.product, "The STEP product name");
  if (!Array.isArray(t)) {
    const s = F(t);
    return _("toStep", () => e.toStep(s, o === void 0 ? {} : { name: o }));
  }
  const r = t;
  r.length || $("exportStep needs at least one body.");
  const a = r.map((s, i) => {
    (!s || typeof s != "object") && $(`exportStep body ${i + 1} must be { solid, name?, color? }.`);
    const f = F(s.solid), l = Lt(s.name, `The name of STEP body ${i + 1}`), u = s.color;
    return u !== void 0 && (!Array.isArray(u) || u.length !== 3 || u.some((c) => typeof c != "number" || !(c >= 0 && c <= 1))) && $(`The colour of STEP body ${i + 1} must be [r, g, b] with each from 0 to 1.`), { part: f, name: l, color: u };
  });
  return _("toStep", () => e.scope(() => {
    const s = a.map(({ part: f, name: l, color: u }) => {
      let c = l === void 0 ? f : f.named(l);
      return u !== void 0 && (c = c.colored([u[0], u[1], u[2]])), c;
    }), i = o ?? (a.length === 1 ? a[0].name : void 0);
    return e.toStep(s, i === void 0 ? {} : { name: i });
  }));
}
function Mr({ sm: e, solid: t }) {
  return {
    tessellate: (n, o = {}) => {
      const { tolerance: r, angle: a } = Ft(o);
      return _("mesh", () => e.scope(() => {
        const s = F(n).mesh(r, a), i = Float64Array.from(s.vertices), f = Uint32Array.from(s.triangles);
        return { positions: i, normals: go(i, f), indices: f };
      }));
    },
    exportStl: (n, o = {}) => {
      const { tolerance: r, angle: a } = Ft(o);
      return _("toStl", () => e.toStl(F(n), { tolerance: r, angle: a }));
    },
    exportStep: (n, o = {}) => vr(e, n, o),
    importStep: (n) => ((typeof n != "string" || !n.length) && $("STEP input must be non-empty text."), _("fromStep", () => {
      const o = e.fromStep(n);
      if (Array.isArray(o) && o.length && o.every((r) => r instanceof e.Part)) {
        const r = o;
        return t("fromStep", r.length === 1 ? r[0] : e.fuse(r[0], ...r.slice(1)));
      }
      return t("fromStep", o);
    })),
    importStepBodies: (n, o = {}) => {
      const r = o.maxBodies ?? pr;
      return (!Number.isInteger(r) || r < 1) && $("maxBodies must be a positive whole number."), wr(e, n, r);
    }
  };
}
async function br(e = {}) {
  const t = await rr(e);
  e.guardSeconds !== void 0 && (e.guardSeconds >= 0 || $("guardSeconds must be 0 or more."), t.setGuardSeconds(e.guardSeconds)), t.setWarningHandler(xn);
  const n = yo(t);
  return {
    name: "@classcad/smlibwasm",
    version: t.version,
    licence: er,
    profile: Go(t),
    ...sr(n),
    ...fr(n),
    ...ur(n),
    ...dr(n),
    ...hr(n),
    ...Mr(n),
    memory: () => {
      const o = t.memoryUsage();
      return { used: o.used, heap: o.heap, handles: o.handles };
    },
    scope: (o) => t.scope(o),
    setGuardSeconds: (o) => (Number(o) >= 0 || $("The guard must be 0 or more seconds."), t.setGuardSeconds(o)),
    guardSeconds: () => t.GUARD_SECONDS,
    ...ft !== void 0 ? { maxMemoryBytes: ft } : {}
  };
}
const Er = "@crispcad/exact-kernel", Sr = "0.1.11", Tr = "smlib", Ar = Object.freeze({ id: Tr, package: Er, version: Sr }), Bt = 16, Ut = 2048, k = (e) => {
  throw new A("unsupported", e);
}, Se = (e) => {
  throw new A("invalid-input", e);
};
function be(e, t) {
  t < Bt && k(`${e} with ${t} segments is ambiguous for an exact kernel (a polygon or a circle?); use ${Bt}+ segments for a true circle, or polygon2d/polyhedron for a polygonal shape.`);
}
const Ir = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], ut = (e, t) => {
  const n = [];
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 4; r++)
      n.push(e[o * 4] * t[r] + e[o * 4 + 1] * t[4 + r] + e[o * 4 + 2] * t[8 + r] + (r === 3 ? e[o * 4 + 3] : 0));
  return n;
}, Ne = (e, t) => [0, 1, 2].map((n) => e[n * 4] * t[0] + e[n * 4 + 1] * t[1] + e[n * 4 + 2] * t[2] + e[n * 4 + 3]), Ht = (e) => [1, 0, 0, e[0], 0, 1, 0, e[1], 0, 0, 1, e[2]], Pr = (e) => [e[0], 0, 0, 0, 0, e[1], 0, 0, 0, 0, e[2], 0];
function Ze(e, t) {
  const n = Math.hypot(...e);
  n > 0 || Se("Rotation axis must be non-zero.");
  const [o, r, a] = e.map((u) => u / n), s = t * Math.PI / 180, i = Math.cos(s), f = Math.sin(s), l = 1 - i;
  return [l * o * o + i, l * o * r - f * a, l * o * a + f * r, 0, l * o * r + f * a, l * r * r + i, l * r * a - f * o, 0, l * o * a - f * r, l * r * a + f * o, l * a * a + i, 0];
}
const Nr = (e) => ut(Ze([0, 0, 1], e[2]), ut(Ze([0, 1, 0], e[1]), Ze([1, 0, 0], e[0])));
function _r(e) {
  const t = Math.hypot(...e);
  t > 0 || Se("Mirror normal must be non-zero.");
  const [n, o, r] = e.map((a) => a / t);
  return [1 - 2 * n * n, -2 * n * o, -2 * n * r, 0, -2 * n * o, 1 - 2 * o * o, -2 * o * r, 0, -2 * n * r, -2 * o * r, 1 - 2 * r * r, 0];
}
function $r(e) {
  const [t, n, o, , r, a, s, , i, f, l] = e, u = Math.max(-1, Math.min(1, (t + a + l - 1) / 2)), c = Math.acos(u);
  if (c < 1e-15)
    return null;
  let d = [f - s, o - i, r - n];
  return Math.hypot(...d) < 1e-9 && (d = [[t + 1, r, i], [n, a + 1, f], [o, s, l + 1]].reduce((w, g) => Math.hypot(...g) > Math.hypot(...w) ? g : w)), { axis: d, degrees: c * 180 / Math.PI };
}
function Or(e) {
  const t = [0, 1, 2].map((s) => [e[s], e[4 + s], e[8 + s]]), n = t.map((s) => Math.hypot(...s));
  n.some((s) => !(s > 1e-12)) && Se("Affine matrix is singular.");
  for (const [s, i] of [[0, 1], [0, 2], [1, 2]]) {
    const f = t[s][0] * t[i][0] + t[s][1] * t[i][1] + t[s][2] * t[i][2];
    Math.abs(f) > 1e-9 * n[s] * n[i] && k("Affine transforms with shear (non-orthogonal columns) have no exact B-rep lowering here.");
  }
  const o = t[0][0] * (t[1][1] * t[2][2] - t[1][2] * t[2][1]) - t[1][0] * (t[0][1] * t[2][2] - t[0][2] * t[2][1]) + t[2][0] * (t[0][1] * t[1][2] - t[0][2] * t[1][1]), r = [n[0], n[1], o < 0 ? -n[2] : n[2]], a = [0, 1, 2].flatMap((s) => [e[s * 4] / r[0], e[s * 4 + 1] / r[1], e[s * 4 + 2] / r[2], 0]);
  return { scale: r, rotation: a, translate: [e[3], e[7], e[11]] };
}
function wn(e, t, n, o) {
  const r = e.map((s, i) => {
    if (!s)
      return 0;
    const f = o[i] - n[i];
    return f < 1e-12 && Se("Cannot resize a degenerate shape."), s / f;
  }), a = Math.max(...r) || 1;
  return r.map((s, i) => e[i] ? s : t?.[i] ? a : 1);
}
function ce(e, t) {
  switch (t.kind) {
    case "empty":
      return null;
    case "polygon":
      return e.profile.polygon(t.contours);
    case "circle":
      return be("circle2d", t.segments), e.profile.circle(t.radius);
    case "rectangle":
      return e.profile.rectangle(t.size[0], t.size[1], t.center);
    case "move": {
      const n = ce(e, t.profile);
      return n && e.profile.translate(n, t.vector);
    }
    case "rotate": {
      const n = ce(e, t.profile);
      return n && e.profile.rotate(n, t.angle);
    }
    case "scale": {
      const n = ce(e, t.profile);
      return n && e.profile.scale(n, t.vector);
    }
    case "affine": {
      const n = ce(e, t.profile);
      if (!n)
        return null;
      const [o, r, a, s, i, f] = t.matrix, l = Math.hypot(o, s), u = Math.hypot(r, i);
      l > 1e-12 && u > 1e-12 || Se("2D affine matrix is singular."), Math.abs(o * r + s * i) > 1e-9 * l * u && k("2D affine transforms with shear have no exact lowering here.");
      const c = o * i - r * s;
      return e.profile.translate(e.profile.rotate(e.profile.scale(n, [l, c < 0 ? -u : u]), Math.atan2(s, o) * 180 / Math.PI), [a, f]);
    }
    case "resize": {
      const n = ce(e, t.profile);
      if (!n)
        return null;
      const o = e.profile.bounds(n), r = wn(t.size, t.auto, o.min, o.max);
      return e.profile.scale(n, [r[0], r[1]]);
    }
    case "offset": {
      t.round && be("offset2d", t.segments);
      const n = ce(e, t.profile);
      return n && e.profile.offset(n, t.distance, t.round);
    }
    case "text":
      return k("text2d needs a font outline path, and the exact kernel package ships no font.");
    case "minkowski":
      return k("minkowski2d has no exact lowering (planar Minkowski sums of curved profiles are not exposed by this kernel adapter).");
    case "union":
    case "subtract":
    case "intersect":
    case "hull": {
      const n = t.profiles.map((a) => ce(e, a)), o = n.filter((a) => a !== null);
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
      return k(`Profile '${t.kind}' has no exact lowering.`);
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
      return k(`hull of an extruded '${e.kind}' profile has no exact lowering (only straight-edged profiles).`);
  }
}
function dt(e, t, n) {
  const o = (r, a) => dt(a, ut(t, r), n);
  switch (e.kind) {
    case "empty":
      return;
    case "union":
    case "hull":
      for (const r of e.shapes)
        dt(r, t, n);
      return;
    case "move":
      return o(Ht(e.vector), e.shape);
    case "rotate":
      return o(Nr(e.vector), e.shape);
    case "scale":
      return o(Pr(e.vector), e.shape);
    case "mirror":
      return o(_r(e.vector), e.shape);
    case "axisRotate":
      return o(Ze(e.vector, e.angle), e.shape);
    case "affine":
      return o(e.matrix.slice(0, 12), e.shape);
    case "repeat":
      for (let r = 0; r < e.count; r++)
        o(Ht(e.step.map((a) => a * r)), e.shape);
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
      e.twist !== 0 && k("hull of a twisted extrusion has no exact lowering.");
      for (const [r, a] of $e(e.profile))
        n.points.push(Ne(t, [r, a, 0])), n.points.push(Ne(t, [r * e.scaleTop[0], a * e.scaleTop[1], e.height]));
      return;
    }
    case "sphere": {
      be("sphere", e.segments);
      const r = [0, 1, 2].map((a) => Math.hypot(t[a], t[4 + a], t[8 + a]));
      Math.max(...r) - Math.min(...r) > 1e-12 * Math.max(...r) && k("hull of a non-uniformly scaled sphere (an ellipsoid) has no exact lowering."), n.spheres.push({ centre: Ne(t, [0, 0, 0]), radius: e.radius * r[0] });
      return;
    }
    default:
      k(`hull of '${e.kind}' has no exact lowering (supported: polyhedral solids, or equal spheres at the corners of a box).`);
  }
}
function Rr(e, t) {
  const n = { points: [], spheres: [] };
  for (const d of t)
    dt(d, Ir, n);
  if (n.points.length && n.spheres.length && k("hull mixing spheres and polyhedral solids has no exact lowering."), n.points.length) {
    const d = gn(n.points);
    return e.polyhedron(d.points, d.faces);
  }
  if (!n.spheres.length)
    return null;
  const o = n.spheres[0].radius;
  n.spheres.some((d) => Math.abs(d.radius - o) > 1e-12 * o) && k("hull of spheres with different radii has no exact lowering.");
  const r = n.spheres.map((d) => d.centre), a = [0, 1, 2].map((d) => Math.min(...r.map((y) => y[d]))), s = [0, 1, 2].map((d) => Math.max(...r.map((y) => y[d]))), i = s.map((d, y) => d - a[y]), f = 1e-9 * Math.max(1, ...i);
  if (i.every((d) => d <= f))
    return e.translate(e.sphere(o), a);
  const l = (d) => [d & 1 ? s[0] : a[0], d & 2 ? s[1] : a[1], d & 4 ? s[2] : a[2]];
  (![0, 1, 2, 3, 4, 5, 6, 7].every((d) => r.some((y) => y.every((w, g) => Math.abs(w - l(d)[g]) <= f))) || i.some((d) => d <= f)) && k("hull of spheres is lowered exactly only when the centres span an axis-aligned box (an all-edge fillet).");
  const c = e.box(i.map((d) => d + 2 * o));
  return e.translate(e.fillet(c, o, "all"), a.map((d, y) => d + i[y] / 2));
}
function vn(e, t, n) {
  const o = e.profile.bounds(t), r = o.max[0] <= 0;
  o.min[0] < -1e-8 && !r && Se("Revolved profiles must stay on one side of the radial axis.");
  const a = Math.abs(n);
  a > 360 && Se("Revolution angle exceeds 360 degrees.");
  let s = e.revolve(r ? e.profile.scale(t, [-1, 1]) : t, n);
  return r && a !== 360 && (s = e.rotate(s, [0, 0, 1], 180)), s;
}
function Cr(e, t, n) {
  const { scale: o, rotation: r, translate: a } = Or(n);
  let s = o.every((f) => Math.abs(f - 1) < 1e-15) ? t : e.scale(t, o);
  const i = $r(r);
  return i && (s = e.rotate(s, i.axis, i.degrees)), a.some((f) => f !== 0) ? e.translate(s, a) : s;
}
function xt(e, t) {
  const n = (o) => xt(e, o);
  switch (t.kind) {
    case "empty":
      return null;
    case "box":
      return e.box(t.size);
    case "cylinder":
      return be("cylinder", t.segments), e.cylinder(t.radius, t.height);
    case "frustum":
      return be("frustum", t.segments), e.cone(t.bottom, t.top, t.height);
    case "sphere":
      return be("sphere", t.segments), e.sphere(t.radius);
    case "extrude":
      return e.extrude(e.profile.polygon([t.points]), t.height);
    case "profile-extrude": {
      t.twist !== 0 && k("Twisted extrusions (extrudeProfile twist) have no exact lowering yet (would need a helical sweep)."), (t.scaleTop[0] !== 1 || t.scaleTop[1] !== 1) && k("Tapered extrusions (extrudeProfile top scale) have no exact lowering yet (would need a ruled loft).");
      const o = ce(e, t.profile);
      return o && e.extrude(o, t.height);
    }
    case "revolve": {
      if (be("revolve", t.segments), t.angle === 0)
        return null;
      const o = ce(e, t.profile);
      return o && vn(e, o, t.angle);
    }
    case "polyhedron": {
      if (t.smooth)
        return zr(e, t.smooth, t.closest);
      if (t.ruled)
        return Fr(e, t.closest ?? t.ruled, t.points, t.faces, t.closest ? "closest" : "authored");
      if (t.faces.length > Ut && k(`A polyhedron of ${t.faces.length} faces exceeds the exact faceted-solid budget (${Ut} faces).`), Ho(t.points, t.faces)) {
        const o = gn(t.points);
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
      return Rr(e, t.shapes);
    case "minkowski":
      return k("minkowski has no exact lowering (a general Minkowski sum is not a B-rep operation of this adapter; use fillet/offset intent instead).");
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
      return o && Cr(e, o, t.matrix.slice(0, 12));
    }
    case "resize": {
      const o = n(t.shape);
      if (!o)
        return null;
      const r = e.bbox(o);
      return e.scale(o, wn(t.vector, t.auto, r.min, r.max));
    }
    case "repeat": {
      const o = t.count >= 1 ? n(t.shape) : null;
      if (!o)
        return null;
      const r = Array.from({ length: t.count }, (a, s) => s === 0 ? o : e.translate(o, t.step.map((i) => i * s)));
      return r.length > 1 ? e.union(r[0], ...r.slice(1)) : r[0];
    }
    default:
      return k(`CAD Script '${t.kind}' has no exact lowering.`);
  }
}
function Dr(e, t) {
  let n = 0;
  for (const o of t)
    for (let r = 1; r + 1 < o.length; r++) {
      const a = e[o[0]], s = e[o[r]], i = e[o[r + 1]];
      n += a[0] * (s[1] * i[2] - s[2] * i[1]) - a[1] * (s[0] * i[2] - s[2] * i[0]) + a[2] * (s[0] * i[1] - s[1] * i[0]);
    }
  return n / 6;
}
function Fr(e, t, n, o, r = "authored") {
  const a = e.loft(t.map((f) => ({ profile: e.profile.polygon([f.map((l) => [l[0], l[1]])]), at: [0, 0, f[0][2]] })), r === "closest" ? { ruled: !0, pairing: r } : { ruled: !0 }), s = Dr(n, o), i = e.volume(a);
  if (!(Math.abs(i - s) <= 1e-7 * Math.abs(s)))
    throw a.dispose(), new A("kernel-failure", `The ruled loft's volume ${i} differs from its faceted volume ${s}; the kernel did not keep the vertex correspondence.`);
  return a;
}
function zr(e, t, n) {
  const o = e.loft((n ?? t).map((s) => ({ profile: e.profile.polygon([s.map((i) => [i[0], i[1]])]), at: [0, 0, s[0][2]] })), n ? { ruled: !1, pairing: "closest" } : { ruled: !1 }), r = On(Rn(t)), a = e.volume(o);
  if (!(Math.abs(a - r) <= 1e-7 * Math.abs(r)))
    throw o.dispose(), new A("kernel-failure", `The smooth loft's volume ${a} differs from the volume ${r} of the surface CAD Script defines; the kernel built another surface.`);
  return o;
}
function Os(e, t) {
  let n;
  try {
    n = rn(t).shape;
  } catch (r) {
    throw r instanceof $n ? new A("invalid-input", `CAD Script: ${r.message}`, { cause: r }) : r;
  }
  const o = e.scope(() => xt(e, n));
  if (!o)
    throw new A("invalid-input", "The program produces no solid.");
  if (!(e.volume(o) > 0))
    throw o.dispose(), new A("kernel-failure", "The exact result has no positive volume.");
  return o;
}
const Rs = (e) => ({ version: 1, language: "brickwright-cad-script", source: e, parameters: {} }), Oe = 1048576, Mn = 4, Lr = Object.freeze({ maxFeatureEdges: 400, maxShellFaces: 160, maxMemoryBytes: 512 * Oe, recycleAboveBytes: 192 * Oe, requestTimeoutMs: 6e4, maxStepImportBytes: 4 * Oe }), Cs = Object.freeze({ maxFeatureEdges: 1e3, maxShellFaces: 500, maxMemoryBytes: 2048 * Oe, recycleAboveBytes: 512 * Oe, requestTimeoutMs: 12e4, maxStepImportBytes: 16 * Oe }), Ds = Object.freeze({ maxFeatureEdges: 1 / 0, maxShellFaces: 1 / 0, maxMemoryBytes: 1 / 0, recycleAboveBytes: 1 / 0, requestTimeoutMs: 1 / 0, maxStepImportBytes: 1 / 0 });
function Fs(e, t = Lr) {
  const n = { ...t };
  for (const o of Object.keys(t)) {
    const r = e?.[o];
    typeof r == "number" && r > 0 && (n[o] = r);
  }
  return Object.freeze(n);
}
function Br(e) {
  const t = e.requestTimeoutMs;
  return Number.isFinite(t) && t > 0 ? Math.max(1, Math.floor(t / 2e3)) : void 0;
}
function Ur(e) {
  const t = Br(e);
  return { ...Number.isFinite(e.maxMemoryBytes) && e.maxMemoryBytes > 0 ? { maxMemoryBytes: e.maxMemoryBytes } : {}, ...t !== void 0 ? { guardSeconds: t } : {} };
}
const Hr = (e) => {
  const t = e.part;
  return t && typeof t.faces == "function" ? t : void 0;
};
function Xr(e, t) {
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
function Wr(e, t, n = "all") {
  const o = Hr(e);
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
    const f = Xr(r, n);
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
  return { edges: s, curvedEdges: i, faces: r.length, weightedEdges: s - i + Mn * i };
}
function jr(e, t, n, o) {
  if (!Number.isFinite(o.maxFeatureEdges) && !Number.isFinite(o.maxShellFaces))
    return;
  const r = Wr(e, t, n);
  if (r) {
    if (t === "shell") {
      if (r.faces > o.maxShellFaces)
        throw new A("unsupported", N`Shelling a body with ${r.faces} faces is too much for the exact kernel on this device, which allows ${o.maxShellFaces}. Shell a simpler body, or add the holes after shelling.`);
    } else if (r.weightedEdges > o.maxFeatureEdges) {
      const a = Math.floor(o.maxFeatureEdges / Mn), s = o.maxFeatureEdges;
      throw new A("unsupported", t === "fillet" ? N`Rounding ${r.edges} edges (${r.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${a} curved or ${s} straight edges per feature. Choose a face with fewer edges.` : N`Beveling ${r.edges} edges (${r.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${a} curved or ${s} straight edges per feature. Choose a face with fewer edges.`);
    }
    return r;
  }
}
const kr = 8, ne = (e, t, n) => (t.x - e.x) * (n.y - e.y) - (t.y - e.y) * (n.x - e.x), De = (e, t) => e.x === t.x && e.y === t.y;
function Gr(e, t) {
  let n = 0;
  for (let o = 0, r = t.length - 1; o < t.length; r = o++)
    n += e[2 * t[r]] * e[2 * t[o] + 1] - e[2 * t[o]] * e[2 * t[r] + 1];
  return n / 2;
}
function Xt(e, t, n) {
  let o, r;
  for (const a of t) {
    const s = { i: a, x: e[2 * a], y: e[2 * a + 1], removed: !1 };
    o ? (r.next = s, s.prev = r) : o = s, r = s, n.push(s);
  }
  return r.next = o, o.prev = r, o;
}
function at(e, t) {
  const n = e.prev, o = e.next;
  return ne(n, e, o) >= 0 ? ne(e, o, t) > 0 && ne(e, t, n) > 0 : !(ne(e, n, t) > 0 && ne(e, t, o) > 0);
}
function bn(e, t, n, o, r) {
  const a = ne(e, t, o), s = ne(t, n, o), i = ne(n, e, o);
  return r ? a > 0 && s > 0 && i > 0 : a >= 0 && s >= 0 && i >= 0;
}
function Vr(e, t, n) {
  const o = { ...e }, r = { ...t }, a = e.next, s = t.prev;
  e.next = t, t.prev = e, o.next = a, a.prev = o, r.next = o, o.prev = r, s.next = r, r.prev = s, n.push(o, r);
}
function Kr(e, t) {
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
      if (r !== n && !De(r, n) && bn(l, u, c, r, !1) && !(r.x === e.x && r.y === e.y)) {
        const d = Math.hypot(r.x - e.x, r.y - e.y), y = (r.x - e.x) / d;
        (y > i || y === i && d < f) && at(r, e) && (s = r, i = y, f = d);
      }
      r = r.next;
    } while (r !== t);
  }
  if (!at(s, e)) {
    r = t;
    do {
      if (De(r, s) && at(r, e))
        return r;
      r = r.next;
    } while (r !== t);
    return;
  }
  return s;
}
function Yr(e, t) {
  if (!t.length || t.some((x) => x.length < 3))
    return null;
  const n = [], o = t.map((x) => Gr(e, x));
  if (!(Math.abs(o[0]) > 0))
    return null;
  const r = t.map((x, M) => M === 0 == o[M] > 0 ? x : [...x].reverse()), a = Xt(e, r[0], n), s = r.slice(1).map((x) => {
    const M = Xt(e, x, n);
    let T = M, P = M.next;
    for (; P !== M; )
      (P.x > T.x || P.x === T.x && P.y > T.y) && (T = P), P = P.next;
    return T;
  });
  s.sort((x, M) => M.x - x.x || M.y - x.y);
  for (const x of s) {
    const M = Kr(x, a);
    if (!M)
      return null;
    Vr(M, x, n);
  }
  let i = 1 / 0, f = 1 / 0, l = -1 / 0, u = -1 / 0;
  for (const x of n)
    x.x < i && (i = x.x), x.y < f && (f = x.y), x.x > l && (l = x.x), x.y > u && (u = x.y);
  const c = Math.max(1, Math.min(1024, Math.ceil(Math.sqrt(n.length / 2)))), d = (l - i) / c || 1, y = (u - f) / c || 1, w = (x, M, T) => Math.min(c - 1, Math.max(0, Math.floor((x - M) / T))), g = Array.from({ length: c * c }, () => []);
  for (const x of n)
    g[w(x.y, f, y) * c + w(x.x, i, d)].push(x);
  const m = (x, M) => {
    const T = x.prev, P = x.next, C = ne(T, x, P);
    if (M ? C < 0 : C <= 0)
      return !1;
    const R = w(Math.min(T.x, x.x, P.x), i, d), D = w(Math.max(T.x, x.x, P.x), i, d), O = w(Math.min(T.y, x.y, P.y), f, y), W = w(Math.max(T.y, x.y, P.y), f, y);
    for (let B = O; B <= W; B++)
      for (let z = R; z <= D; z++)
        for (const L of g[B * c + z])
          if (!(L.removed || L === T || L === x || L === P || De(L, T) || De(L, x) || De(L, P)) && bn(T, x, P, L, !1))
            return !1;
    return !0;
  }, h = [];
  let p = a, b = p, I = !1, E = 0;
  {
    let x = a;
    do
      E++, x = x.next;
    while (x !== a);
  }
  for (; E > 3; ) {
    if (m(p, I)) {
      h.push(p.prev.i, p.i, p.next.i), p.removed = !0, p.prev.next = p.next, p.next.prev = p.prev, E--, p = p.next, b = p, I = !1;
      continue;
    }
    if (p = p.next, p === b) {
      if (I)
        return null;
      I = !0;
    }
  }
  if (ne(p.prev, p, p.next) < 0)
    return null;
  h.push(p.prev.i, p.i, p.next.i);
  const v = o.reduce((x, M, T) => x + (T === 0 ? Math.abs(M) : -Math.abs(M)), 0);
  let S = 0;
  for (let x = 0; x < h.length; x += 3) {
    const M = h[x], T = h[x + 1], P = h[x + 2];
    S += ((e[2 * T] - e[2 * M]) * (e[2 * P + 1] - e[2 * M + 1]) - (e[2 * T + 1] - e[2 * M + 1]) * (e[2 * P] - e[2 * M])) / 2;
  }
  return Math.abs(S - v) <= 1e-9 * Math.abs(o[0]) + 1e-12 ? h : null;
}
const En = (e) => {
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
const me = (e, t) => e * 67108864 + t, tt = class tt {
  constructor() {
    J(this, "positions", []);
    J(this, "cells", new Ue());
  }
  add(t, n, o) {
    const r = tt.Q, a = Math.round(t / r), s = Math.round(n / r), i = Math.round(o / r);
    let f = this.cells.get(a, s, i);
    if (f !== void 0)
      return f;
    const l = t / r - a, u = n / r - s, c = o / r - i, d = Math.abs(l) > 0.4 ? Math.sign(l) : 0, y = Math.abs(u) > 0.4 ? Math.sign(u) : 0, w = Math.abs(c) > 0.4 ? Math.sign(c) : 0;
    if (d || y || w) {
      for (const g of d ? [0, d] : [0])
        for (const m of y ? [0, y] : [0])
          for (const h of w ? [0, w] : [0])
            if (f = this.cells.get(a + g, s + m, i + h), f !== void 0)
              return this.cells.set(a, s, i, f), f;
    }
    return f = this.positions.length / 3, this.positions.push(t, n, o), this.cells.set(a, s, i, f), f;
  }
};
J(tt, "Q", 1e-6);
let ht = tt;
function Zr(e) {
  const t = En(e);
  if (!t)
    return !1;
  for (const n of t.faces())
    if (n.geomType === "plane" && n.wires().length >= kr)
      return !0;
  return !1;
}
function He(e, t, n) {
  const o = En(t);
  if (!o)
    return;
  const r = [...o.faces()], a = new ht(), s = [], i = n.faces ? [] : void 0, f = i ? new Map(r.map((h, p) => [h._identity(), p])) : void 0;
  let l = 0;
  const u = (h) => {
    if (i && f)
      for (l = f.get(h._identity()); i.length < s.length / 3; )
        i.push(l);
  }, c = /* @__PURE__ */ new Map(), d = (h) => {
    const p = new Uint32Array(h.vertices.length / 3);
    for (let E = 0; E < p.length; E++)
      p[E] = a.add(h.vertices[3 * E], h.vertices[3 * E + 1], h.vertices[3 * E + 2]);
    const b = /* @__PURE__ */ new Set(), I = [];
    for (let E = 0; E < h.triangles.length; E += 3) {
      const v = p[h.triangles[E]], S = p[h.triangles[E + 1]], x = p[h.triangles[E + 2]];
      v === S || S === x || x === v || (s.push(v, S, x), b.add(me(v, S)), b.add(me(S, x)), b.add(me(x, v)));
    }
    for (const E of b) {
      const v = Math.floor(E / 67108864), S = E - v * 67108864;
      b.has(me(S, v)) || I.push([v, S]);
    }
    return I;
  }, y = [], w = n.bands !== !1 ? Jr(r, n) : /* @__PURE__ */ new Map();
  for (const h of r) {
    if (h.geomType === "plane") {
      y.push(h);
      continue;
    }
    c.set(h._identity(), d(w.get(h._identity()) ?? h.mesh(n.tolerance, n.angleDeg))), u(h);
  }
  const g = w.size;
  let m = 0;
  for (const h of y) {
    const p = es(h, a, c), b = h.normalAt(), I = [b.x, b.y, b.z], E = Math.abs(I[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], v = nt(Ee(E, I)), S = Ee(I, v);
    let x = null;
    if (p && p.length === h.wires().length) {
      const M = [...new Set(p.flat())], T = new Map(M.map((R, D) => [R, D])), P = new Float64Array(2 * M.length);
      M.forEach((R, D) => {
        const O = a.positions;
        P[2 * D] = O[3 * R] * v[0] + O[3 * R + 1] * v[1] + O[3 * R + 2] * v[2], P[2 * D + 1] = O[3 * R] * S[0] + O[3 * R + 1] * S[1] + O[3 * R + 2] * S[2];
      });
      const C = Yr(P, p.map((R) => R.map((D) => T.get(D))));
      C && (x = C.map((R) => M[R]));
    }
    x ? s.push(...x) : (m++, d(h.mesh(n.tolerance, n.angleDeg))), u(h);
  }
  return { positions: a.positions, indices: s, planar: y.length - m, planarFallbacks: m, bands: g, ...i ? { faceOf: i } : {} };
}
const Qr = (e, t) => `${Math.round(e.x * 1e6)},${Math.round(e.y * 1e6)},${Math.round(e.z * 1e6)},${Math.round(t * 1e6)}`, ve = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], _e = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]];
function Jr(e, t) {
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
      const y = [...d.faces()].filter((h) => h._identity() !== i);
      if (y.length !== 1)
        break;
      const w = d.arcCenter, g = d.normal, m = d.radius;
      if (!(m > 0))
        break;
      f.push({ center: [w.x, w.y, w.z], radius: m, normal: nt([g.x, g.y, g.z]) }), l.push(Qr(w, m)), u.push(y[0]);
    }
    if (f.length !== 2 || l[0] === l[1] || Math.abs(ve(f[0].normal, f[1].normal)) < 1 - 1e-9)
      continue;
    let c;
    try {
      c = [0.5, 0.1, 0.25, 0.4, 0.6, 0.75, 0.9].map((d) => {
        const y = r.positionAt(d, d);
        return [y.x, y.y, y.z];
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
      const l = qr(f, t);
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
function qr(e, t) {
  const n = e[0].circles[0].center, o = e[0].circles[0].normal, r = Math.max(1, ...e.flatMap((m) => m.circles.map((h) => h.radius))), a = (m) => {
    const h = _e(m, n), p = ve(h, o);
    return [Math.hypot(h[0] - p * o[0], h[1] - p * o[1], h[2] - p * o[2]), p];
  }, s = t.angleDeg * Math.PI / 180, i = /* @__PURE__ */ new Map();
  for (const m of e) {
    for (const B of m.circles) {
      if (Math.abs(ve(B.normal, o)) < 1 - 1e-9)
        return;
      const z = _e(B.center, n), L = ve(z, o);
      if (Math.hypot(z[0] - L * o[0], z[1] - L * o[1], z[2] - L * o[2]) > 1e-7 * r)
        return;
    }
    const [h, p] = [m.circles[0].radius, ve(_e(m.circles[0].center, n), o)], [b, I] = [m.circles[1].radius, ve(_e(m.circles[1].center, n), o)], E = 1e-6 * r, v = m.samples.map(a), [S, x] = v[0];
    let M;
    const T = b - h, P = I - p, C = S - h, R = x - p, D = 2 * (T * R - P * C), O = Math.hypot(T, P);
    if (!(O > E))
      return;
    const W = Math.abs(D) / O <= 2 * E;
    if (W || m.face.geomType === "cylinder" || m.face.geomType === "cone") {
      if (!W)
        return;
      for (const [B, z] of v)
        if (Math.abs((B - h) * P - (z - p) * T) / O > E)
          return;
      if (m.face.geomType === "cylinder" && (Math.abs(h - b) > E || Math.abs(m.face.radius - h) > E))
        return;
      M = [[h, p], [b, I]];
    } else {
      const B = T * T + P * P, z = C * C + R * R, L = (R * B - P * z) / D, ge = (T * z - C * B) / D, ot = h + L, rt = p + ge, Te = Math.hypot(L, ge);
      if (!(Te > E) || !Number.isFinite(Te))
        return;
      for (const [ae, ee] of v)
        if (Math.abs(Math.hypot(ae - ot, ee - rt) - Te) > E)
          return;
      const Re = (ae, ee) => Math.atan2(ee - rt, ae - ot), We = (ae) => (ae % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), Ae = Re(h, p);
      let ye = We(Re(b, I) - Ae);
      We(Re(S, x) - Ae) > ye && (ye -= 2 * Math.PI);
      for (const [ae, ee] of v)
        if ((ye > 0 ? We(Re(ae, ee) - Ae) : We(Ae - Re(ae, ee))) > Math.abs(ye) + 1e-9)
          return;
      const Pn = Math.min(s, 2 * Math.acos(Math.max(-1, 1 - t.tolerance / Te))), je = Math.max(1, Math.ceil(Math.abs(ye) / Pn - 1e-9));
      M = Array.from({ length: je + 1 }, (ae, ee) => ee === 0 ? [h, p] : ee === je ? [b, I] : [ot + Te * Math.cos(Ae + ye * ee / je), rt + Te * Math.sin(Ae + ye * ee / je)]);
    }
    if (M.some(([B]) => !(B > E)))
      return;
    i.set(m.id, M);
  }
  const f = [...i.values()].flat().map(([m]) => m), l = Math.max(8, Math.ceil(360 / t.angleDeg - 1e-9), ...f.map((m) => Math.ceil(Math.PI / Math.max(Math.acos(Math.max(-1, 1 - t.tolerance / m)), 1e-9))));
  if (l > 4096)
    return;
  const u = Math.abs(o[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], c = nt(Ee(u, o)), d = Ee(o, c), y = Array.from({ length: l }, (m, h) => Math.cos(2 * Math.PI * h / l)), w = Array.from({ length: l }, (m, h) => Math.sin(2 * Math.PI * h / l)), g = /* @__PURE__ */ new Map();
  for (const m of e) {
    const h = i.get(m.id), p = new Float64Array(3 * l * h.length);
    h.forEach(([O, W], B) => {
      for (let z = 0; z < l; z++)
        for (let L = 0; L < 3; L++)
          p[3 * (B * l + z) + L] = n[L] + W * o[L] + O * (y[z] * c[L] + w[z] * d[L]);
    });
    const b = Math.floor((h.length - 1) / 2), I = b * l, E = I + 1, v = I + l + 1, S = (O) => [p[3 * O], p[3 * O + 1], p[3 * O + 2]], x = S(I), M = S(E), T = S(v), P = [0, 1, 2].map((O) => (x[O] + M[O] + T[O]) / 3);
    let C;
    try {
      C = m.face.normalAt(P);
    } catch {
      return;
    }
    const R = ve(Ee(_e(M, x), _e(T, x)), [C.x, C.y, C.z]);
    if (!R)
      return;
    const D = new Uint32Array(6 * l * (h.length - 1));
    for (let O = 0; O + 1 < h.length; O++)
      for (let W = 0; W < l; W++) {
        const B = O * l + W, z = O * l + (W + 1) % l, L = B + l, ge = z + l;
        D.set(R > 0 ? [B, z, ge, B, ge, L] : [B, ge, z, B, L, ge], 6 * (O * l + W));
      }
    g.set(m.id, { vertices: p, triangles: D });
  }
  return g;
}
const Ee = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], nt = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return e.map((n) => n / t);
};
function es(e, t, n) {
  const o = e._identity(), r = e.normalAt(), a = /* @__PURE__ */ new Set(), s = t.positions;
  let i;
  const f = /* @__PURE__ */ new Set();
  for (const E of e.edges()) {
    const v = [...E.faces()].filter((x) => x._identity() !== o);
    if (v.length !== 1)
      return;
    const S = v[0];
    if (S.geomType === "plane") {
      if (!(E._isStraight ? E._isStraight() : E.geomType === "line"))
        return;
      const x = E.start, M = E.end, T = t.add(x.x, x.y, x.z), P = t.add(M.x, M.y, M.z);
      i ?? (i = r.x * x.x + r.y * x.y + r.z * x.z), T !== P && a.add(T < P ? `${T},${P}` : `${P},${T}`);
    } else if (f.add(S._identity()), i === void 0) {
      const x = E.start;
      i = r.x * x.x + r.y * x.y + r.z * x.z;
    }
  }
  if (i === void 0)
    return;
  const l = 2e-5 + 1e-9 * Math.abs(i), u = (E) => Math.abs(r.x * s[3 * E] + r.y * s[3 * E + 1] + r.z * s[3 * E + 2] - i) <= l;
  for (const E of f) {
    const v = n.get(E);
    if (!v)
      return;
    for (const [S, x] of v)
      u(S) && u(x) && a.add(S < x ? `${S},${x}` : `${x},${S}`);
  }
  const c = /* @__PURE__ */ new Map();
  for (const E of a) {
    const [v, S] = E.split(",").map(Number);
    for (const [x, M] of [[v, S], [S, v]]) {
      const T = c.get(x);
      T ? T.push(M) : c.set(x, [M]);
    }
  }
  for (const E of c.values())
    if (E.length !== 2)
      return;
  const d = [], y = /* @__PURE__ */ new Set();
  for (const E of c.keys()) {
    if (y.has(E))
      continue;
    const v = [E];
    y.add(E);
    let S = E, x = c.get(E)[0];
    for (; x !== E; ) {
      if (y.has(x))
        return;
      v.push(x), y.add(x);
      const [M, T] = c.get(x), P = M === S ? T : M;
      S = x, x = P;
    }
    if (v.length < 3)
      return;
    d.push(v);
  }
  const w = Math.abs(r.x) < 0.9 ? [1, 0, 0] : [0, 1, 0], g = [r.x, r.y, r.z], m = nt(Ee(w, g)), h = Ee(g, m), p = (E) => {
    let v = 0;
    for (let S = 0, x = E.length - 1; S < E.length; x = S++) {
      const M = E[x], T = E[S], P = s[3 * M] * m[0] + s[3 * M + 1] * m[1] + s[3 * M + 2] * m[2], C = s[3 * M] * h[0] + s[3 * M + 1] * h[1] + s[3 * M + 2] * h[2], R = s[3 * T] * m[0] + s[3 * T + 1] * m[1] + s[3 * T + 2] * m[2], D = s[3 * T] * h[0] + s[3 * T + 1] * h[1] + s[3 * T + 2] * h[2];
      v += P * D - R * C;
    }
    return Math.abs(v);
  }, b = d.map(p), I = b.indexOf(Math.max(...b));
  return [d[I], ...d.filter((E, v) => v !== I)];
}
const it = (e) => {
  const t = Math.round(e * 1e6) / 1e6;
  return Object.is(t, -0) ? 0 : t;
};
function Wt(e, t) {
  const n = [], o = [], r = new Ue(), a = new Uint32Array(e.positions.length / 3);
  for (let i = 0; i < a.length; i++) {
    const f = Math.round(e.positions[3 * i] * 1e6), l = Math.round(e.positions[3 * i + 1] * 1e6), u = Math.round(e.positions[3 * i + 2] * 1e6);
    let c = r.get(f, l, u);
    c === void 0 && (c = n.length / 3, r.set(f, l, u, c), n.push(it(e.positions[3 * i]), it(e.positions[3 * i + 1]), it(e.positions[3 * i + 2]))), a[i] = c;
  }
  const s = /* @__PURE__ */ new Map();
  for (let i = 0; i < e.indices.length; i += 3) {
    const f = a[e.indices[i]], l = a[e.indices[i + 1]], u = a[e.indices[i + 2]];
    if (!(f === l || l === u || u === f)) {
      o.push(f, l, u);
      for (const c of [me(f, l), me(l, u), me(u, f)])
        s.set(c, (s.get(c) ?? 0) + 1);
    }
  }
  for (const [i, f] of s) {
    const l = Math.floor(i / 67108864), u = i - l * 67108864;
    if (f !== 1 || s.get(me(u, l)) !== 1)
      throw new A("kernel-failure", N`${t}: the exact tessellation is not a closed surface, so it cannot be displayed.`);
  }
  if (n.length > Dn || o.length > Fn)
    throw new A("unsupported", N`${t}: the exact display mesh exceeds 250000 vertices or 500000 triangles.`);
  if (o.length < 12)
    throw new A("kernel-failure", N`${t}: the exact result has no displayable solid.`);
  return { positions: n, indices: o };
}
function Sn(e, t, n, o = Cn) {
  if (Zr(t))
    for (const r of [!0, !1])
      try {
        const a = He(e, t, { ...o, bands: r });
        if (!a)
          break;
        if (a.bands && a.planarFallbacks)
          continue;
        return Wt(a, n);
      } catch (a) {
        if (a instanceof A && a.code === "unsupported")
          throw a;
      }
  return Wt(e.tessellate(t, o), n);
}
function ts(e, t, n, o = {}) {
  const r = t.nodes[n];
  if (r?.kind !== "exact-feature")
    throw new A("invalid-input", N`${n} is not an exact feature`);
  const a = pt(e, t, n, { local: !0, limits: o.limits, breps: o.breps });
  if (!e.isValid(a))
    throw new A("kernel-failure", N`${r.name}: the exact result is not a valid closed solid.`);
  const s = Sn(e, a, r.name);
  return { display: { sourceKey: zn(t, n), ...s }, volume: e.volume(a) };
}
const jt = 1e-7, kt = 1e-6, ns = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, Gt = (e, t) => Math.abs(e - t) / Math.max(Math.abs(t), 1e-12), Vt = (e) => [e[0], e[1], e[2]], os = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function Tn(e) {
  if (!(e instanceof A))
    return e;
  const t = e.message;
  let n, o;
  return /^This is not a STEP file/.test(t) ? o = N("This is not a STEP file: it does not start with ISO-10303-21.") : /^The STEP file is incomplete/.test(t) ? o = N("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).") : /^STEP input must not be empty/.test(t) ? o = N("The STEP file is empty.") : /^The STEP file holds no solid/.test(t) ? o = N("The STEP file holds no solid (no B-rep body).") : (n = /^The STEP file is malformed: ([\s\S]*)$/.exec(t)) ? o = N`The STEP file is malformed: ${n[1]}` : (n = /^The STEP file cannot be read exactly: ([\s\S]*)$/.exec(t)) ? o = N`The STEP file cannot be read exactly, so nothing was imported: ${n[1]}` : (n = /^The STEP file's (.*) is an open surface \(a sheet\), not a closed solid\.$/.exec(t)) ? o = N`The STEP file's ${n[1]} is an open surface (a sheet), not a closed solid, so nothing was imported.` : (n = /^The STEP file's (.*) is not a valid closed solid, even after repair\.$/.exec(t)) ? o = N`The STEP file's ${n[1]} is not a valid closed solid, even after repair, so nothing was imported.` : (n = /^The STEP file holds (\d+) bodies; at most (\d+) can be imported\.$/.exec(t)) && (o = N`The STEP file holds ${n[1]} bodies; at most ${n[2]} can be imported at once.`), o ? new A(e.code, o, { cause: e }) : e;
}
function rs(e, t, n, o) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new A("invalid-input", N("The STEP file is empty."));
  if (t.byteLength > Qe)
    throw new A("unsupported", N`The STEP file is larger than ${Qe / 1048576} MiB.`);
  let r;
  o?.({ phase: "read", done: 0, total: 1 });
  try {
    r = e.importStepBodies(t, { maxBodies: sn });
  } catch (f) {
    throw Tn(f);
  }
  const a = n.replace(/\.(step|stp)$/i, "") || "STEP body", s = r.bodies.length, i = r.bodies.map(({ solid: f, name: l, color: u, occurrence: c }, d) => {
    o?.({ phase: "body", done: d, total: s });
    const y = os(l) || (s > 1 ? `${a} ${d + 1}` : a);
    return { name: y, occurrence: c ? c.map((w) => ({ product: w.product, instance: w.instance })) : null, color: ns(u), body: ss(e, f, y) };
  });
  return o?.({ phase: "body", done: s, total: s }), { bodies: i, notes: r.notes };
}
function ss(e, t, n) {
  const o = e.volume(t), r = e.area(t), a = e.bbox(t), s = e.exportStep(t);
  if (s.length > vt)
    throw new A("unsupported", N`${n}: its exact B-rep is larger than ${vt / 1048576} MiB as STEP, so it cannot be stored in the model.`);
  return { brep: { format: "step", text: s }, measures: { volume: o, area: r, min: Vt(a.min), max: Vt(a.max) }, display: Sn(e, t, n, Ln) };
}
function as(e, t, n) {
  const o = e.importStepBodies(t.brep.text, { maxBodies: 1 });
  if (o.bodies.length !== 1)
    throw new A("kernel-failure", N`${n}: the stored exact B-rep does not hold exactly one solid.`);
  const r = o.bodies[0].solid, a = e.bbox(r), s = t.measures;
  if (Gt(e.volume(r), s.volume) > jt || Gt(e.area(r), s.area) > jt || [0, 1, 2].some((i) => Math.abs(a.min[i] - s.min[i]) > kt || Math.abs(a.max[i] - s.max[i]) > kt))
    throw r.dispose(), new A("kernel-failure", N`${n}: its stored exact B-rep does not read back as it was imported (volume, area or box differ), so exact work on it is refused. Import the STEP file again.`);
  return r;
}
function An(e, t = 16) {
  const n = /* @__PURE__ */ new Map(), o = (a, s) => as(e, a, s), r = (a) => `${Bn(a)}|${JSON.stringify(a.measures)}`;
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
class Fe extends A {
  constructor(n, o) {
    super(n.code, n.message, o);
    J(this, "diagnostic");
    this.diagnostic = n, this.name = "ExactLoweringError";
  }
}
const ze = (e) => {
  throw new A("unsupported", e);
};
function Kt(e, t, n) {
  if (!n?.some((r) => r !== 0))
    return Mt([...t]), e.profile.polygon([t]);
  Mt([...t], [...n]);
  const o = t.map((r, a) => {
    const s = t[(a + 1) % t.length], i = n[a] ?? 0;
    return i ? { kind: "arc", via: Jn(r, s, i), to: s } : { kind: "line", to: s };
  });
  return e.profile.path(t[0], o);
}
const Yt = (e, t, n) => {
  const o = e.profile.circle(n);
  return t[0] || t[1] ? e.profile.translate(o, [t[0], t[1]]) : o;
};
function Zt(e, t, n) {
  const o = t.profile;
  switch (o.kind) {
    case "rectangle":
      return e.profile.rectangle(xe(o.width, n), xe(o.depth, n), !0);
    case "circle":
      return Yt(e, o.center ?? [0, 0], xe(o.radius, n));
    case "outline":
      return Kt(e, o.points, o.bulges);
    case "region": {
      Xn(o.loops, (s) => xe(s, n));
      const r = (s) => s.kind === "circle" ? Yt(e, [xe(s.center[0], n), xe(s.center[1], n)], xe(s.radius, n)) : Kt(e, s.points, s.bulges), a = o.loops.map(r).map((s) => ({ profile: s, area: e.profile.area(s) })).sort((s, i) => i.area - s.area);
      return e.profile.subtract(a[0].profile, ...a.slice(1).map((s) => s.profile));
    }
    case "path":
      return ze("Close the sketch path before creating a solid.");
    default:
      return ze(`Sketch profile '${o.kind}' has no exact lowering.`);
  }
}
function Ce(e, t, n) {
  let o = t;
  return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((r, a) => {
    n[a] && (o = e.rotate(o, r, n[a]));
  }), o;
}
const is = /* @__PURE__ */ new Set(["box", "cylinder", "sphere", "hole", "code", "extrusion", "revolution", "exact-body"]), cs = (e, t, n) => e.nameFaces(t, e.topology(t).faces.map((o) => eo(n, o.index))), ls = (e, t, n, o) => e.nameFaces(t, e.topology(t).faces.map((r) => cn(r.name) ? qn(n, o, r.name) : null));
function fs(e, t) {
  try {
    const { copies: n, node: o, face: r } = Un(t), a = N`${e.nodes[o]?.name ?? o} face ${r + 1}`;
    return n.length ? a + " (" + n.map(({ pattern: s, copy: i }) => N`copy ${i + 1} of ${e.nodes[s]?.name ?? s}`).join(", ") + ")" : a;
  } catch {
    return t;
  }
}
function us(e, t, n, o) {
  return Hn(e.topology(n), o, (r) => fs(t, r));
}
function ue(e, t, n, o, r, a, s = !1, i) {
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
        c = e.revolve(e.profile.polygon([Zn(u)]), 360);
        break;
      case "code": {
        const g = xt(e, rn(u.program).shape);
        if (!g)
          throw new A("invalid-input", "Code produces no printable solid.");
        c = g;
        break;
      }
      case "extrusion": {
        const { distance: g, start: m, plane: h } = Yn(u, t);
        c = e.extrude(Zt(e, t.sketches[u.sketchId], t), g), m && (c = e.translate(c, [0, 0, m])), h === "XZ" ? c = Ce(e, c, [90, 0, 0]) : h === "YZ" && (c = Ce(e, c, [90, 0, 90]));
        break;
      }
      case "revolution": {
        const { plane: g, angle: m, axisOffset: h } = Kn(u, t);
        let p = Zt(e, t.sketches[u.sketchId], t);
        h && (p = e.profile.translate(p, [-h, 0])), c = vn(e, p, m), g === "XY" ? c = Ce(e, c, [-90, 0, 0]) : g === "YZ" && (c = Ce(e, c, [0, 0, 90])), h && (c = e.translate(c, g === "YZ" ? [0, h, 0] : [h, 0, 0]));
        break;
      }
      case "mirror": {
        const { axis: g, offset: m } = Vn(u, t), h = [0, 0, 0];
        if (h[g] = 1, c = e.mirror(ue(e, t, u.source, o, r, a, s, i), h), m) {
          const p = [0, 0, 0];
          p[g] = 2 * m, c = e.translate(c, p);
        }
        break;
      }
      case "split": {
        const { normal: g, offset: m } = Gn(u, t), h = ue(e, t, u.source, o, r, a, s, i), p = () => new A("invalid-input", u.side === "positive" ? N("Nothing of the body lies on the + side of the split plane") : N("Nothing of the body lies on the − side of the split plane"));
        let b;
        try {
          b = e.splitByPlane(h, g, m);
        } catch (I) {
          throw I instanceof Error && /nothing of the part lies/i.test(I.message) ? p() : I;
        }
        if (c = u.side === "positive" ? b[0] : b[1], e.solidCount(c) < 1 || !(e.volume(c) > 1e-8))
          throw p();
        break;
      }
      case "pattern": {
        const g = kn(u, t), m = ue(e, t, u.source, o, r, a, s, i), h = [m];
        if (g.mode === "linear")
          for (let p = 1; p < g.count; p++) {
            const b = [0, 0, 0];
            b[g.axis] = p * g.spacing, h.push(e.translate(m, b));
          }
        else {
          const p = g.sweep / (Math.abs(g.sweep) === 360 ? g.count : g.count - 1), b = [0, 0, 0];
          b[g.axis] = 1;
          for (let I = 1; I < g.count; I++)
            h.push(e.rotate(m, b, I * p, g.center));
        }
        s && h.forEach((p, b) => {
          h[b] = ls(e, p, n, b);
        }), c = e.union(h[0], ...h.slice(1));
        break;
      }
      case "boolean": {
        const g = u.inputs.map((m) => ue(e, t, m, o, r, a, s, i));
        if (u.useHoleRoles) {
          const m = g.filter((b, I) => t.nodes[u.inputs[I]].role !== "hole"), h = g.filter((b, I) => t.nodes[u.inputs[I]].role === "hole");
          m.length || ze("A combination of holes only has no solid to export.");
          const p = m.length > 1 ? e.union(m[0], ...m.slice(1)) : m[0];
          c = h.length ? e.subtract(p, ...h) : p;
        } else
          c = u.operation === "union" ? e.union(g[0], ...g.slice(1)) : u.operation === "subtract" ? e.subtract(g[0], ...g.slice(1)) : e.intersect(g[0], ...g.slice(1));
        break;
      }
      case "exact-feature": {
        const g = Wn(u, t), m = jn(g.edges) ? g.edges.references : void 0, h = ue(e, t, u.source, o, r, a, s || !!m, i), p = m ? { edgeIndices: us(e, t, h, m) } : g.edges;
        a && jr(h, g.operation, p, a), c = g.operation === "fillet" ? e.fillet(h, g.size, p) : g.operation === "chamfer" ? e.chamfer(h, g.size, p) : e.shell(h, g.size, g.openFaces);
        break;
      }
      case "exact-body":
        c = i ? i.solid(u) : An(e, 0).solid(u);
        break;
      case "instance": {
        const g = t.nodes[u.source], m = (s ? "named:" : "") + "local:" + u.source;
        let h = r.get(m);
        if (!h) {
          const p = { ...t, nodes: { ...t.nodes, [g.id]: { ...g, transform: { ...an(), scale: [...g.transform.scale] } } } };
          h = ue(e, p, g.id, o, /* @__PURE__ */ new Map(), a, s, i), r.set(m, h);
        }
        c = h;
        break;
      }
      case "mesh":
        return ze(u.surface ? "Reference surfaces have no exact solid." : "Imported meshes have no exact B-rep; only bodies built from primitives, sketches, features and CAD Script can be exported or measured exactly.");
      default:
        return ze(`'${u.kind}' has no exact lowering.`);
    }
    s && is.has(u.kind) && (c = cs(e, c, n));
    const { scale: d, rotation: y, position: w } = u.transform;
    d.some((g) => g !== 1) && (c = e.scale(c, d)), c = Ce(e, c, y), w.some((g) => g !== 0) && (c = e.translate(c, w));
  } catch (d) {
    if (d instanceof Fe)
      throw d;
    const y = d instanceof A ? d.code : "invalid-input";
    if (d instanceof Qn)
      throw new Fe({ code: "invalid-input", bodyId: o, nodeId: n, feature: u.kind, reason: d.code, message: `${u.name}: ${d.message}` }, { cause: d });
    let w = d instanceof Error ? d.message : String(d);
    const g = /the kernel did not finish within ([\d.]+) s/.exec(w);
    throw g && (w = N`The exact kernel stopped this step at its own ${g[1]} s limit, so it was not built. The model was not changed. Try a simpler body.`), new Fe({ code: y, bodyId: o, nodeId: n, feature: u.kind, message: `${u.name} (${u.kind}): ${w}` }, { cause: d });
  }
  return r.set(f, c), c;
}
function wt(e, t, n, o = {}) {
  if (!t.roots.includes(n))
    throw new A("invalid-input", `${n} is not a top-level body.`);
  return ue(e, t, n, n, /* @__PURE__ */ new Map(), o.limits, !!o.named, o.breps);
}
function pt(e, t, n, o = {}) {
  const r = t.nodes[n];
  if (!r)
    throw new A("invalid-input", `${n} is not a node of this model.`);
  const a = o.local ? { ...t, nodes: { ...t.nodes, [n]: { ...r, transform: an() } } } : t, s = t.roots.find((i) => i === n) ?? n;
  return ue(e, a, n, s, /* @__PURE__ */ new Map(), o.limits, o.named, o.breps);
}
const Qt = 2e3, Jt = 6e3, mt = 4e5;
function In(e) {
  const t = Math.hypot(...e.max.map((n, o) => n - e.min[o]));
  return Math.min(0.05, Math.max(0.01, t * 2e-4));
}
const ds = (e) => e.flatMap((t) => [t[0], t[1], t[2]]);
function hs(e, t, n, o, r = { triangles: mt }) {
  const a = e.topology(t);
  if (a.faces.length > Qt || a.edges.length > Jt)
    throw new A("unsupported", N`${o} has ${a.faces.length} faces and ${a.edges.length} edges, more than an exact drawing takes (${Qt} and ${Jt}).`);
  const s = e.bbox(t), i = { min: [...s.min], max: [...s.max] }, f = In(i);
  let l = He(e, t, { tolerance: f, angleDeg: 10, faces: !0 });
  if (l?.bands && l.planarFallbacks && (l = He(e, t, { tolerance: f, angleDeg: 10, bands: !1, faces: !0 })), !l?.faceOf)
    throw new A("unsupported", N`${o}: the exact kernel did not mesh the body face by face.`);
  const u = l.indices.length / 3;
  if (u > r.triangles)
    throw new A("unsupported", N`${o}: the exact drawing would need more than ${mt} triangles.`);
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
      points: ds(c.points),
      closed: c.closed,
      length: c.length,
      ...c.curve === "circle" && c.radius !== void 0 && c.center && c.axis ? { circle: { center: [...c.center], radius: c.radius, axis: [...c.axis] } } : {}
    })),
    mesh: { positions: Float64Array.from(l.positions), indices: Uint32Array.from(l.indices), faceOf: Uint32Array.from(l.faceOf) }
  };
}
function ps(e, t, n, o) {
  const r = [], a = [], s = { triangles: mt };
  for (const i of n) {
    const f = t.nodes[i].name;
    try {
      r.push(e.scope(() => {
        const l = wt(e, t, i, { limits: o.limits, breps: o.breps, named: !0 });
        if (!e.isValid(l))
          throw new A("kernel-failure", N`${f}: the exact result is not a valid closed solid.`);
        return hs(e, l, i, f, s);
      }));
    } catch (l) {
      if (o.fatal(l))
        throw l;
      const u = l instanceof Fe ? l.diagnostic.code : l instanceof A ? l.code : "kernel-failure";
      a.push({ id: i, name: f, code: u, message: l instanceof Error ? l.message : String(l) });
    }
  }
  return { bodies: r, failures: a };
}
const ms = 5, qt = 4e3, en = (e) => ({
  surface: e.surface,
  point: [...e.point],
  normal: [...e.normal],
  ...e.radius !== void 0 ? { radius: e.radius } : {},
  ...e.axis ? { axis: { origin: [...e.axis.origin], direction: [...e.axis.direction] } } : {}
});
function gs(e, t, n, o) {
  const r = e.bbox(t), a = r.max[n] - r.min[n], s = Math.max(1e-9, a * 1e-12);
  if (!(o > r.min[n] + s && o < r.max[n] - s))
    return [];
  const i = [n === 0 ? 1 : 0, n === 1 ? 1 : 0, 0];
  let f;
  try {
    f = e.splitByPlane(t, i, o);
  } catch (d) {
    if (d instanceof A && /nothing of the part lies/.test(d.message))
      return [];
    throw d;
  }
  const l = e.topology(f[0]), u = new Set(l.faces.filter((d) => d.surface === "plane" && d.normal[n] < -1 + 1e-9 && Math.abs(d.point[n] - o) <= Math.max(1e-7, Math.abs(o) * 1e-12)).map((d) => d.index));
  if (!u.size)
    return [];
  const c = l.edges.filter((d) => d.faces.some((y) => u.has(y)) && !d.faces.every((y) => u.has(y)));
  if (c.length > qt)
    throw new A("unsupported", N`The section's cut face has ${c.length} edges, more than ${qt}.`);
  return c.map((d) => {
    const y = d.faces.find((m) => u.has(m)), w = d.faces.find((m) => !u.has(m)), g = [en(l.faces[y]), ...w !== void 0 ? [en(l.faces[w])] : []];
    return {
      curve: d.curve,
      faces: g.map((m, h) => h),
      points: d.points.flatMap((m) => [m[0], m[1], m[2]]),
      closed: d.closed,
      length: d.length,
      surfaces: g,
      ...d.curve === "circle" && d.radius !== void 0 && d.center && d.axis ? { circle: { center: [...d.center], radius: d.radius, axis: [...d.axis] } } : {}
    };
  });
}
function ys(e, t, n, o, r) {
  if (o.axis !== 0 && o.axis !== 1 || !Array.isArray(o.positions) || !o.positions.length || o.positions.length > ms || !o.positions.every((i) => typeof i == "number" && Number.isFinite(i) && Math.abs(i) <= 1e5))
    throw new A("invalid-input", N("Give the section axis and up to five cut positions."));
  const a = [], s = [];
  for (const i of n) {
    const f = t.nodes[i].name;
    try {
      a.push(e.scope(() => {
        const l = wt(e, t, i, { limits: r.limits, breps: r.breps });
        if (!e.isValid(l))
          throw new A("kernel-failure", N`${f}: the exact result is not a valid closed solid.`);
        return { id: i, name: f, legs: o.positions.map((u) => gs(e, l, o.axis, u)) };
      }));
    } catch (l) {
      if (r.fatal(l))
        throw l;
      const u = l instanceof Fe ? l.diagnostic.code : l instanceof A ? l.code : "kernel-failure";
      s.push({ id: i, name: f, code: u, message: l instanceof Error ? l.message : String(l) });
    }
  }
  return { axis: o.axis, positions: [...o.positions], bodies: a, failures: s };
}
const xs = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, ws = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function tn(e, t, n) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new A("invalid-input", N("The STEP file is empty."));
  if (t.byteLength > Qe)
    throw new A("unsupported", N`The STEP file is larger than ${Qe / 1048576} MiB.`);
  let o;
  try {
    o = e.importStepBodies(t, { maxBodies: sn });
  } catch (i) {
    throw Tn(i);
  }
  const r = n.replace(/\.(step|stp)$/i, "") || "STEP body", a = o.bodies.map(({ solid: i, name: f, color: l }, u) => {
    var m, h;
    const c = e.topology(i), d = e.bbox(i), y = e.massProperties(i), w = {}, g = {};
    for (const p of c.faces) {
      const b = w[m = p.surface] ?? (w[m] = { count: 0, areaMm2: 0 });
      b.count++, b.areaMm2 += p.area;
    }
    for (const p of c.edges) {
      const b = g[h = p.curve] ?? (g[h] = { count: 0, lengthMm: 0 });
      b.count++, b.lengthMm += p.length;
    }
    return {
      name: ws(f) || (o.bodies.length > 1 ? `${r} ${u + 1}` : r),
      color: xs(l),
      valid: e.isValid(i),
      solids: e.solidCount(i),
      volumeMm3: e.volume(i),
      areaMm2: e.area(i),
      bounds: { min: [...d.min], max: [...d.max] },
      centroid: [...y.centroid],
      principalMoments: [...y.principalMoments].sort((p, b) => p - b),
      faces: { total: c.faces.length, bySurface: w, smallestMm2: c.faces.length ? Math.min(...c.faces.map((p) => p.area)) : 0 },
      edges: {
        total: c.edges.length,
        byCurve: g,
        closed: c.edges.filter((p) => p.closed).length,
        free: c.edges.filter((p) => p.faces.length !== 2).length,
        shortestMm: c.edges.length ? Math.min(...c.edges.map((p) => p.length)) : 0
      }
    };
  }), s = new TextDecoder("latin1").decode(t.subarray(0, 64 * 1024));
  return {
    version: so,
    file: { name: n, bytes: t.byteLength, sha256: ln(t), header: ao(s) },
    bodies: a,
    notes: [...o.notes],
    totals: { volumeMm3: a.reduce((i, f) => i + f.volumeMm3, 0), areaMm2: a.reduce((i, f) => i + f.areaMm2, 0), faces: a.reduce((i, f) => i + f.faces.total, 0), edges: a.reduce((i, f) => i + f.edges.total, 0) },
    disclaimer: N("Evidence from the exact kernel’s reading of the file: measures and topology as read, not a certificate of the design or of the exporting system.")
  };
}
const de = 64, vs = 64 * 1024 * 1024, ct = 5e3, Ms = 4e5;
function bs(e, t) {
  let n;
  if (t?.length) {
    n = [...new Set(t)];
    for (const o of n) {
      if (!e.roots.includes(o))
        throw new A("invalid-input", N`Unknown object id: ${o}`);
      const r = e.nodes[o];
      if (r.reference)
        throw new A("invalid-input", N`${r.name} is a reference body and is never exported or measured.`);
      if (r.role === "hole")
        throw new A("invalid-input", N`${r.name} is a hole body; combine it with a solid first.`);
    }
  } else
    n = oo(e).filter((o) => !e.nodes[o].reference && e.nodes[o].role !== "hole");
  if (!n.length)
    throw new A("invalid-input", N("The design has no solid bodies to export"));
  if (n.length > de)
    throw new A("invalid-input", N`Exact commands are limited to ${de} bodies.`);
  return n;
}
function Ve(e, t) {
  const n = /* @__PURE__ */ new Set(), o = (r) => {
    n.has(r) || (n.add(r), ro(e.nodes[r]).forEach(o));
  };
  return t.forEach(o), [...n].map((r) => e.nodes[r]);
}
const Es = (e) => [1, 3, 5].map((t) => parseInt(e.slice(t, t + 2), 16) / 255), Ss = (e) => e.length > 0 && e.length <= 1e3 && ![...e].some((t) => t.charCodeAt(0) < 32 || t.charCodeAt(0) === 127);
function Ts(e, t = e.maxMemoryBytes) {
  const n = Object.freeze({ ...Ar, smlib: e.version, licence: e.licence }), o = An(e), r = (s, i) => {
    const f = ke(s), l = bs(f, i);
    return o.warm(Ve(f, l)), { doc: f, targets: l };
  }, a = ({ doc: s, targets: i }, f = {}) => ({ doc: s, targets: i, solids: i.map((l) => {
    const u = wt(e, s, l, { ...f, breps: o });
    if (!e.isValid(u))
      throw new A("kernel-failure", N`${s.nodes[l].name}: the exact result is not a valid closed solid.`);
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
        return { kernel: n, bodies: d.map((y, w) => {
          const g = e.bbox(y), m = e.massProperties(y);
          return { id: c[w], name: u.nodes[c[w]].name, volume: e.volume(y), area: e.area(y), bounds: { min: [...g.min], max: [...g.max] }, centroid: [...m.centroid], solids: e.solidCount(y) };
        }) };
      });
    },
    edges(s, i, f = {}) {
      const l = ke(s), u = [...new Set(i)];
      if (!u.length)
        throw new A("invalid-input", N("Name or select the bodies whose edges to list."));
      if (u.length > de)
        throw new A("invalid-input", N`Exact commands are limited to ${de} bodies.`);
      for (const c of u)
        if (!l.nodes[c] || !l.roots.includes(c) && !Object.values(l.nodes).some((d) => d.kind === "exact-feature" && d.source === c))
          throw new A("invalid-input", N`Unknown object id: ${c}`);
      return o.warm(Ve(l, u)), { kernel: n, bodies: u.map((c) => e.scope(() => {
        const d = pt(e, l, c, { named: !0, limits: f.limits, breps: o }), y = e.topology(d);
        if (y.edges.length > ct)
          throw new A("unsupported", N`${l.nodes[c].name} has ${y.edges.length} edges, more than ${ct} can be listed. Fillet every edge or a face instead.`);
        const w = bt(y);
        return { id: c, name: l.nodes[c].name, edges: y.edges.map((g, m) => {
          const h = w[m];
          return { number: m + 1, curve: g.curve, length: g.length, points: g.points.map((p) => [...p]), ...h.reference ? { reference: h.reference } : { unreferable: h.reason } };
        }) };
      })) };
    },
    featureDisplays(s, i, f = {}) {
      const l = ke(s), u = i?.length ? [...new Set(i)] : no(l);
      if (u.length > de)
        throw new A("invalid-input", N`Exact commands are limited to ${de} bodies.`);
      for (const c of u)
        if (l.nodes[c]?.kind !== "exact-feature")
          throw new A("invalid-input", N`${c} is not an exact feature`);
      return o.warm(Ve(l, u)), { kernel: n, features: u.map((c) => e.scope(() => ({ id: c, name: l.nodes[c].name, ...ts(e, l, c, { ...f, breps: o }) }))) };
    },
    drawing(s, i, f = {}) {
      const { doc: l, targets: u } = r(s, i);
      return { kernel: n, ...ps(e, l, u, { limits: f.limits, breps: o, fatal: nn }) };
    },
    section(s, i, f, l = {}) {
      const { doc: u, targets: c } = r(s, i);
      return { kernel: n, ...ys(e, u, c, f, { limits: l.limits, breps: o, fatal: nn }) };
    },
    faces(s, i, f = {}, l = !1) {
      const u = ke(s), c = [...new Set(i)];
      if (!c.length)
        throw new A("invalid-input", N("Name or select the bodies whose faces to list."));
      if (c.length > de)
        throw new A("invalid-input", N`Exact commands are limited to ${de} bodies.`);
      for (const w of c)
        if (!u.roots.includes(w))
          throw new A("invalid-input", N`Unknown object id: ${w}`);
      o.warm(Ve(u, c));
      const d = { triangles: Ms }, y = (w, g, m) => {
        const h = e.bbox(w), p = In({ min: [...h.min], max: [...h.max] });
        let b = He(e, w, { tolerance: p, angleDeg: 15, faces: !0 });
        if (b?.bands && b.planarFallbacks && (b = He(e, w, { tolerance: p, angleDeg: 15, bands: !1, faces: !0 })), !b?.faceOf || b.indices.length / 3 > m.triangles)
          return {};
        m.triangles -= b.indices.length / 3;
        const I = new Map(g.map((S, x) => [S.name, x])), v = e.topology(w).faces.map((S) => S.name ? I.get(S.name) ?? -1 : -1);
        return { mesh: { positions: Float32Array.from(b.positions), indices: Uint32Array.from(b.indices), face: Int32Array.from(b.faceOf, (S) => v[S] ?? -1) } };
      };
      return { kernel: n, bodies: c.map((w) => e.scope(() => {
        const g = pt(e, u, w, { named: !0, limits: f.limits, breps: o }), m = /* @__PURE__ */ new Map(), h = e.topology(g);
        let p = 0;
        for (const E of h.faces) {
          if (!E.name || !cn(E.name)) {
            p++;
            continue;
          }
          const v = m.get(E.name), S = { name: E.name, surface: E.surface, area: E.area, point: [...E.point], normal: [...E.normal], ...E.radius !== void 0 ? { radius: E.radius } : {}, ...E.axis ? { axis: { origin: [...E.axis.origin], direction: [...E.axis.direction] } } : {} };
          v ? m.set(E.name, { ...S.area > v.area ? S : v, area: v.area + S.area }) : m.set(E.name, S);
        }
        const b = [...m.values()];
        let I;
        if (h.edges.length <= ct) {
          const E = bt(h);
          I = h.edges.flatMap((v, S) => {
            const x = E[S].reference;
            if (!x)
              return [];
            const M = { name: to(x), number: S + 1, length: v.length };
            if (v.curve === "line" && v.points.length >= 2) {
              const T = v.points[0], P = v.points[v.points.length - 1], C = [P[0] - T[0], P[1] - T[1], P[2] - T[2]], R = Math.hypot(C[0], C[1], C[2]);
              return R > 1e-12 ? [{ ...M, curve: "line", point: [T[0], T[1], T[2]], direction: [C[0] / R, C[1] / R, C[2] / R] }] : [];
            }
            return v.curve === "circle" && v.center && v.axis && v.radius !== void 0 ? [{ ...M, curve: "circle", point: [...v.center], direction: [...v.axis], radius: v.radius }] : [];
          });
        }
        return { id: w, name: u.nodes[w].name, faces: b, ...I ? { edges: I } : {}, unnamed: p, ...l ? y(g, b, d) : {} };
      })) };
    },
    importStep(s, i, f = {}) {
      const l = f.limits?.maxStepImportBytes;
      if (l !== void 0 && s.byteLength > l)
        throw new A("unsupported", N`${i} is ${(s.byteLength / 1048576).toFixed(1)} MiB; this device imports STEP files of up to ${Math.round(l / 1048576)} MiB. Import it on a computer, or split the assembly.`);
      return { kernel: n, ...e.scope(() => rs(e, s, i, f.progress)) };
    },
    stepEvidence(s, i = {}) {
      if ("bytes" in s) {
        const h = i.limits?.maxStepImportBytes;
        if (h !== void 0 && s.bytes.byteLength > h)
          throw new A("unsupported", N`${s.file} is ${(s.bytes.byteLength / 1048576).toFixed(1)} MiB; this device reads STEP files of up to ${Math.round(h / 1048576)} MiB.`);
        return { kernel: n, evidence: e.scope(() => tn(e, s.bytes, s.file)) };
      }
      const f = this.measure(s.doc, s.ids, i), l = f.bodies.map((h) => {
        const p = this.exportStep(s.doc, [h.id], i).step, b = new TextEncoder().encode(p);
        return { id: h.id, bytes: b, evidence: e.scope(() => tn(e, b, h.name + ".step")) };
      });
      for (const h of l)
        if (h.evidence.bodies.length !== 1)
          throw new A("kernel-failure", N`The STEP file read back with ${h.evidence.bodies.length} bodies instead of ${1}.`);
      const u = (s.doc.title.replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, "-").trim().slice(0, 230) || "design") + ".step", c = new Uint8Array(l.reduce((h, p) => h + p.bytes.byteLength, 0));
      let d = 0;
      for (const h of l)
        c.set(h.bytes, d), d += h.bytes.byteLength;
      const y = l.map((h) => h.evidence.bodies[0]), w = {
        ...l[0].evidence,
        file: { name: u, bytes: c.byteLength, sha256: ln(c), header: l[0].evidence.file.header },
        bodies: y,
        notes: l.flatMap((h) => h.evidence.notes),
        totals: { volumeMm3: y.reduce((h, p) => h + p.volumeMm3, 0), areaMm2: y.reduce((h, p) => h + p.areaMm2, 0), faces: y.reduce((h, p) => h + p.faces.total, 0), edges: y.reduce((h, p) => h + p.edges.total, 0) }
      }, g = (h, p) => Math.abs(h - p) / Math.max(Math.abs(h), 1e-12), m = f.bodies.map((h, p) => {
        const b = y[p], I = g(h.volume, b.volumeMm3), E = g(h.area, b.areaMm2);
        return { id: h.id, name: h.name, volumeMm3: h.volume, readVolumeMm3: b.volumeMm3, areaMm2: h.area, readAreaMm2: b.areaMm2, volumeDeviation: I, areaDeviation: E, pass: b.valid && I <= st && E <= st };
      });
      return { kernel: n, evidence: { ...w, roundTrip: { tolerance: st, bodies: m, pass: m.every((h) => h.pass) } } };
    },
    exportStep(s, i, f) {
      const l = r(s, i);
      return e.scope(() => {
        const { doc: u, targets: c, solids: d } = a(l, f);
        if (d.length > 1) {
          const g = d.reduce((h, p) => h + e.solidCount(p), 0), m = e.union(d[0], ...d.slice(1));
          if (e.solidCount(m) !== g) {
            for (let h = 0; h < d.length; h++)
              for (let p = h + 1; p < d.length; p++)
                if (e.solidCount(e.union(d[h], d[p])) < e.solidCount(d[h]) + e.solidCount(d[p]))
                  throw new A("unsupported", N`${u.nodes[c[h]].name} and ${u.nodes[c[p]].name} touch or overlap, so one STEP file would merge them. Export them separately or combine them first.`);
            throw new A("unsupported", N("Selected bodies touch or overlap, so one STEP file would merge them. Export them separately or combine them first."));
          }
        }
        const y = e.exportStep(c.map((g, m) => ({ solid: d[m], name: u.nodes[g].name, color: Es(u.nodes[g].color) })), c.length > 1 && Ss(u.title) ? { product: u.title } : {}), w = new TextEncoder().encode(y).byteLength;
        if (w > vs)
          throw new A("unsupported", N("The STEP file exceeds 64 MiB."));
        return { kernel: n, bodies: c.map((g) => ({ id: g, name: u.nodes[g].name })), step: y, bytes: w };
      });
    }
  };
}
let Ke;
function As(e = {}) {
  return Ke ?? (Ke = br(e).then((t) => Ts(t), (t) => {
    throw Ke = void 0, t;
  })), Ke;
}
function nn(e) {
  for (let t = e, n = 0; t && n < 8; t = t.cause, n++) {
    if (typeof WebAssembly < "u" && t instanceof WebAssembly.RuntimeError || t instanceof RangeError && /memory|allocat/i.test(t.message))
      return !0;
    const o = t instanceof Error ? t.message : typeof t == "string" ? t : "";
    if (/\bAborted\(|out of memory|memory access out of bounds|bad_alloc|Cannot enlarge memory|memory may be damaged|kernel crashed/i.test(o))
      return !0;
  }
  return !1;
}
const Is = (e) => {
  if (!e.section)
    throw new A("invalid-input", N("Give the section axis and up to five cut positions."));
  return e.section;
}, on = (e) => {
  const t = e.step?.bytes;
  if (t instanceof Uint8Array)
    return t;
  if (t instanceof ArrayBuffer)
    return new Uint8Array(t);
  throw new A("invalid-input", N("Give the STEP file to import."));
};
function Ps(e, t, n = 0, o = {}) {
  const r = performance.now();
  return { ...t.operation === "measure" ? { operation: "measure", ...e.measure(t.document, t.bodies, o) } : t.operation === "feature-display" ? { operation: "feature-display", ...e.featureDisplays(t.document, t.bodies, o) } : t.operation === "edges" ? { operation: "edges", ...e.edges(t.document, t.bodies, o) } : t.operation === "drawing" ? { operation: "drawing", ...e.drawing(t.document, t.bodies, o) } : t.operation === "section" ? { operation: "section", ...e.section(t.document, t.bodies, Is(t), o) } : t.operation === "import-step" ? { operation: "import-step", ...e.importStep(on(t), t.step.name, o) } : t.operation === "faces" ? { operation: "faces", ...e.faces(t.document, t.bodies, o, t.faceMesh === !0) } : t.operation === "step-evidence" ? { operation: "step-evidence", ...e.stepEvidence(t.step ? { bytes: on(t), file: t.step.name } : { doc: t.document, ids: t.bodies }, o) } : { operation: "export-step", ...e.exportStep(t.document, t.bodies, o) }, timing: { loadMs: n, runMs: performance.now() - r, memoryBytes: e.kernel.memory().heap } };
}
function zs(e = {}) {
  const { limits: t, ...n } = e, o = { ...t && typeof t.maxMemoryBytes == "number" && typeof t.requestTimeoutMs == "number" ? Ur(t) : {}, ...n }, r = () => new Error(N("Request cancelled"));
  return {
    async run(a, s) {
      if (s?.aborted)
        throw r();
      const i = performance.now(), f = await As(o), l = performance.now();
      if (s?.aborted || (await new Promise((c) => setTimeout(c, 0)), s?.aborted))
        throw r();
      const u = Ps(f, a, l - i, { limits: t });
      if (s?.aborted)
        throw r();
      return u;
    }
  };
}
export {
  Mn as CURVED_EDGE_WEIGHT,
  Tr as EXACT_KERNEL_ID,
  Er as EXACT_KERNEL_PACKAGE,
  Sr as EXACT_KERNEL_VERSION,
  Cs as EXACT_LIMITS_DESKTOP,
  Ds as EXACT_LIMITS_NONE,
  Lr as EXACT_LIMITS_TABLET,
  A as ExactKernelError,
  Fe as ExactLoweringError,
  kr as MANY_LOOPS,
  Jt as MAX_DRAWING_EDGES,
  Qt as MAX_DRAWING_FACES,
  mt as MAX_DRAWING_TRIANGLES,
  de as MAX_EXACT_BODIES,
  ct as MAX_LISTED_EDGES,
  Ms as MAX_PICK_TRIANGLES,
  Ut as MAX_POLYHEDRON_FACES,
  qt as MAX_SECTION_EDGES,
  ms as MAX_SECTION_PLANES,
  vs as MAX_STEP_BYTES,
  Bt as MIN_EXACT_SEGMENTS,
  Rs as cadScript,
  jr as checkExactFeatureCost,
  An as createBrepCache,
  As as createExactBackend,
  Ts as createExactBackendFromKernel,
  zs as createInThreadExactHost,
  fs as describeExactFace,
  Wt as displayMesh,
  Sn as displayTessellation,
  In as drawingMeshTolerance,
  Os as evaluateCadScript,
  hs as exactDrawingBody,
  ps as exactDrawingData,
  Wr as exactFeatureCost,
  ts as exactFeatureDisplay,
  Br as exactGuardSeconds,
  Ar as exactKernelIdentity,
  Ur as exactKernelOptions,
  ys as exactSectionData,
  bs as exactTargets,
  He as facewiseMesh,
  rs as importStepBodies,
  nn as isFatalExactError,
  xt as lowerCodeShape,
  wt as lowerDocumentBody,
  pt as lowerDocumentNode,
  as as readStoredBody,
  Fs as resolveExactLimits,
  us as resolveFeatureEdges,
  vn as revolveProfile,
  Ps as runExactRequest,
  gs as sectionEdges,
  Zt as sketchProfile,
  tn as stepFileEvidence,
  ss as storedBody,
  Yr as triangulatePolygon
};
