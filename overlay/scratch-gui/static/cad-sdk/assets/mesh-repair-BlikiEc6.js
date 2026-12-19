import { k as Ze, l as et, o as He, D as tt, I as De, t as je, q as _e } from "./geometry.worker-B6CuyHQO.js";
function Et(e, s = 1) {
  const w = He * s;
  return e.map(({ c: g, v: l, p: r }) => {
    const n = new Array(9);
    for (let h = 0; h < 3; h++)
      n[h * 3] = l[h * 3] * w, n[h * 3 + 1] = l[h * 3 + 2] * w, n[h * 3 + 2] = -l[h * 3 + 1] * w;
    return { c: g, v: n, p: r };
  });
}
function It(e) {
  const s = [1 / 0, 1 / 0, 1 / 0], w = [-1 / 0, -1 / 0, -1 / 0];
  for (const { v: g } of e)
    for (let l = 0; l < 9; l++)
      s[l % 3] = Math.min(s[l % 3], g[l]), w[l % 3] = Math.max(w[l % 3], g[l]);
  return { min: s, max: w, size: w.map((g, l) => g - s[l]) };
}
function ie(e) {
  const s = e[3] - e[0], w = e[4] - e[1], g = e[5] - e[2], l = e[6] - e[0], r = e[7] - e[1], n = e[8] - e[2], h = w * n - g * r, p = g * l - s * n, d = s * r - w * l, b = Math.hypot(h, p, d);
  return b === 0 ? null : [h / b, p / b, d / b, b / 2];
}
function nt(e, s) {
  const w = /* @__PURE__ */ new Map(), g = [], l = [], r = (n, h, p) => {
    const d = Math.round(n / s), b = Math.round(h / s), i = Math.round(p / s);
    for (let t = -1; t <= 1; t++)
      for (let u = -1; u <= 1; u++)
        for (let y = -1; y <= 1; y++) {
          const I = w.get(`${d + t},${b + u},${i + y}`);
          if (I)
            for (const _ of I) {
              const m = g[_];
              if (Math.abs(m[0] - n) <= s && Math.abs(m[1] - h) <= s && Math.abs(m[2] - p) <= s)
                return _;
            }
        }
    const f = g.length;
    g.push([n, h, p]);
    const a = `${d},${b},${i}`;
    let o = w.get(a);
    return o || w.set(a, o = []), o.push(f), f;
  };
  for (const n of e) {
    const h = r(n.v[0], n.v[1], n.v[2]), p = r(n.v[3], n.v[4], n.v[5]), d = r(n.v[6], n.v[7], n.v[8]);
    h === p || p === d || h === d || l.push([h, p, d, n.c]);
  }
  return { verts: g, faces: l };
}
const de = (e, s) => e < s ? `${e},${s}` : `${s},${e}`;
function Se(e) {
  const s = /* @__PURE__ */ new Map();
  for (const [w, g, l] of e)
    for (const [r, n] of [[w, g], [g, l], [l, w]])
      s.set(de(r, n), (s.get(de(r, n)) ?? 0) + 1);
  return s;
}
function Ve(e, s) {
  const { verts: w } = e;
  let g = e.faces;
  for (let l = 0; l < 8; l++) {
    const r = Se(g), n = (o, t) => r.get(de(o, t)) === 1, h = /* @__PURE__ */ new Set();
    for (const [o, t] of r)
      if (t === 1)
        for (const u of o.split(","))
          h.add(+u);
    const p = 2, d = /* @__PURE__ */ new Map();
    for (const o of h) {
      const t = w[o].map((y) => Math.floor(y / p)).join(",");
      let u = d.get(t);
      u || d.set(t, u = []), u.push(o);
    }
    const b = (o, t) => {
      const u = [0, 1, 2].map((_) => Math.floor((Math.min(o[_], t[_]) - s) / p)), y = [0, 1, 2].map((_) => Math.floor((Math.max(o[_], t[_]) + s) / p));
      if ((y[0] - u[0] + 1) * (y[1] - u[1] + 1) * (y[2] - u[2] + 1) > d.size)
        return h;
      const I = [];
      for (let _ = u[0]; _ <= y[0]; _++)
        for (let m = u[1]; m <= y[1]; m++)
          for (let x = u[2]; x <= y[2]; x++) {
            const k = d.get(`${_},${m},${x}`);
            k && I.push(...k);
          }
      return I;
    }, i = (o, t) => {
      const u = w[o], y = w[t], I = [y[0] - u[0], y[1] - u[1], y[2] - u[2]], _ = I[0] * I[0] + I[1] * I[1] + I[2] * I[2], m = [];
      for (const x of b(u, y)) {
        if (x === o || x === t)
          continue;
        const k = w[x], v = [k[0] - u[0], k[1] - u[1], k[2] - u[2]], M = (v[0] * I[0] + v[1] * I[1] + v[2] * I[2]) / _;
        if (M <= 1e-6 || M >= 1 - 1e-6)
          continue;
        const c = [v[0] - M * I[0], v[1] - M * I[1], v[2] - M * I[2]];
        c[0] * c[0] + c[1] * c[1] + c[2] * c[2] < s * s && m.push([M, x]);
      }
      return m.sort((x, k) => x[0] - k[0]).map((x) => x[1]);
    };
    let f = 0;
    const a = [];
    for (const o of g) {
      const [t, u, y, I] = o;
      let _ = null;
      for (const [c, E, z] of [[t, u, y], [u, y, t], [y, t, u]]) {
        if (!n(c, E))
          continue;
        const $ = i(c, E);
        if ($.length) {
          _ = [c, E, z, $];
          break;
        }
      }
      if (!_) {
        a.push(o);
        continue;
      }
      const [m, x, k, v] = _, M = [m, ...v, x];
      for (let c = 0; c + 1 < M.length; c++)
        a.push([M[c], M[c + 1], k, I]);
      f++;
    }
    if (g = a, !f)
      break;
  }
  return { verts: w, faces: g };
}
function Ie(e) {
  const { verts: s, faces: w } = e, g = /* @__PURE__ */ new Map(), l = (m, x) => w[m][x % 3];
  w.forEach((m, x) => {
    for (let k = 0; k < 3; k++) {
      const v = de(l(x, k), l(x, k + 1)), M = { face: x, at: k, forward: l(x, k) < l(x, k + 1) }, c = g.get(v);
      c ? c.push(M) : g.set(v, [M]);
    }
  });
  const r = [...g.values()].filter((m) => m.length > 2 || m.length === 2 && m[0].forward === m[1].forward);
  if (!r.length)
    return e;
  const n = new Set(r.flatMap(([{ face: m, at: x }]) => [l(m, x), l(m, x + 1)])), h = Array.from({ length: w.length * 3 }, (m, x) => x), p = (m) => {
    for (; h[m] !== m; )
      m = h[m] = h[h[m]];
    return m;
  }, d = (m, x) => {
    h[p(m.face * 3 + m.at)] = p(x.face * 3 + (x.at + 1) % 3), h[p(m.face * 3 + (m.at + 1) % 3)] = p(x.face * 3 + x.at);
  }, b = [], i = (m, x) => [m[0] - x[0], m[1] - x[1], m[2] - x[2]], f = (m, x) => m[0] * x[0] + m[1] * x[1] + m[2] * x[2];
  for (const m of g.values()) {
    if (m.length === 2 && m[0].forward !== m[1].forward) {
      d(m[0], m[1]);
      continue;
    }
    if (m.length < 2)
      continue;
    const [x] = m, k = s[l(x.face, x.at)], v = i(s[l(x.face, x.at + 1)], k), M = f(v, v), c = m.map(({ face: $, at: A }) => {
      const j = w[$], P = i(s[l($, A + 2)], k), R = f(P, v) / M, C = P.map((Q, U) => Q - R * v[U]), H = ie([...s[j[0]], ...s[j[1]], ...s[j[2]]]) ?? [0, 0, 1, 0], K = Math.hypot(C[0], C[1], C[2]) || 1;
      return { d: C.map((Q) => Q / K), n: H };
    }), E = [];
    m.forEach(($, A) => {
      $.forward && m.forEach((j, P) => {
        if (j.forward)
          return;
        const R = Math.atan2(-f(c[P].d, c[A].n), f(c[P].d, c[A].d));
        E.push([R > 1e-6 ? R : R + 2 * Math.PI, A, P]);
      });
    });
    const z = /* @__PURE__ */ new Set();
    for (const [, $, A] of E.sort((j, P) => j[0] - P[0]))
      z.has($) || z.has(A) || (z.add($), z.add(A), d(m[$], m[A]), b.push([m[$], m[A]]));
  }
  const a = [...s], o = /* @__PURE__ */ new Map(), t = /* @__PURE__ */ new Set(), u = (m, x) => {
    if (!n.has(m))
      return m;
    const k = p(x);
    let v = o.get(k);
    return v === void 0 && (t.has(m) ? (v = a.length, a.push([...s[m]])) : (v = m, t.add(m)), o.set(k, v)), v;
  }, y = w.map(([m, x, k, v], M) => [u(m, M * 3), u(x, M * 3 + 1), u(k, M * 3 + 2), v]), I = /* @__PURE__ */ new Set(), _ = /* @__PURE__ */ new Map();
  for (const [m, x] of b) {
    const k = y[m.face][m.at], v = y[m.face][(m.at + 1) % 3], M = de(k, v);
    if (!I.has(M)) {
      I.add(M);
      continue;
    }
    const c = a.length;
    a.push(a[k].map((E, z) => (E + a[v][z]) / 2));
    for (const [E, z, $] of [[m.face, k, v], [x.face, v, k]]) {
      const A = _.get(E) ?? [y[E]], j = A.findIndex((H) => [0, 1, 2].some((K) => H[K] === z && H[(K + 1) % 3] === $));
      if (j < 0)
        continue;
      const P = A[j], R = [0, 1, 2].find((H) => P[H] === z && P[(H + 1) % 3] === $), C = P[(R + 2) % 3];
      A.splice(j, 1, [z, c, C, P[3]], [c, $, C, P[3]]), _.set(E, A);
    }
  }
  return _.size ? { verts: a, faces: [...y.map((m, x) => _.get(x)?.[0] ?? m), ...[..._.values()].flatMap((m) => m.slice(1))] } : { verts: a, faces: y };
}
const st = 30, Ke = [{ across: !0, rings: !0 }, { across: !1, rings: !0 }, { across: !0, rings: !1 }, { across: !1, rings: !1 }];
function ot({ verts: e, faces: s }, w) {
  const g = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map();
  s.forEach(([d, b, i], f) => {
    for (const [a, o] of [[d, b], [b, i], [i, d]]) {
      const t = de(a, o);
      let u = g.get(t);
      u || g.set(t, u = [[], []]), u[a < o ? 0 : 1].push({ p: a, q: o, face: f });
    }
  });
  for (const [d, b] of g.values())
    for (const i of d.length > b.length ? d.slice(b.length) : b.slice(d.length)) {
      const f = l.get(i.p);
      f ? f.push(i) : l.set(i.p, [i]);
    }
  const r = (d, b) => {
    const i = l.get(b);
    if (!i?.length)
      return;
    let f = i.length - 1;
    if (w && d && i.length > 1) {
      const a = e[b], o = e[d.p].map((x, k) => x - a[k]), [t, u, y] = s[d.face], I = ie([...e[t], ...e[u], ...e[y]]) ?? [0, 0, 1, 0], _ = [I[1] * o[2] - I[2] * o[1], I[2] * o[0] - I[0] * o[2], I[0] * o[1] - I[1] * o[0]];
      let m = 1 / 0;
      i.forEach(({ q: x }, k) => {
        const v = e[x].map((E, z) => E - a[z]), M = Math.atan2(_[0] * v[0] + _[1] * v[1] + _[2] * v[2], o[0] * v[0] + o[1] * v[1] + o[2] * v[2]), c = M >= -1e-9 ? M : M + 2 * Math.PI;
        c < m && (m = c, f = k);
      });
    }
    return i.splice(f, 1)[0];
  }, n = [], h = [];
  let p = 0;
  for (const d of l.keys())
    for (; l.get(d).length; ) {
      const b = [d], i = [], f = /* @__PURE__ */ new Map([[d, 0]]);
      for (; ; ) {
        const a = r(i[i.length - 1], b[b.length - 1]);
        if (!a) {
          b.length > 1 && p++;
          break;
        }
        i.push(a);
        const o = f.get(a.q);
        if (o === void 0) {
          f.set(a.q, b.length), b.push(a.q);
          continue;
        }
        const t = b.splice(o + 1);
        n.push([a.q, ...t]), h.push(s[i[o].face][3]), i.length = o;
        for (const u of t)
          f.delete(u);
        if (b.length === 1)
          break;
      }
    }
  return { loops: n, colours: h, stray: p };
}
function at(e, s, w) {
  let g = 0;
  for (let l = 0; l < s.length; l++) {
    const r = s[l].map((h, p) => h - e[p]), n = s[(l + 1) % s.length].map((h, p) => h - e[p]);
    g += Math.atan2((r[1] * n[2] - r[2] * n[1]) * w[0] + (r[2] * n[0] - r[0] * n[2]) * w[1] + (r[0] * n[1] - r[1] * n[0]) * w[2], r[0] * n[0] + r[1] * n[1] + r[2] * n[2]);
  }
  return Math.abs(g) > Math.PI;
}
const Ge = 320;
function Ae(e, s, w, g = !1) {
  const l = e.length;
  if (l < 3 || l > Ge)
    return null;
  const r = e.map((i) => s[i]), n = new Float64Array(l * l).fill(1 / 0), h = new Int16Array(l * l).fill(-1), p = (i, f) => f - i === 1 || i === 0 && f === l - 1 || !w(e[i], e[f]);
  for (let i = 0; i + 1 < l; i++)
    n[i * l + i + 1] = 0;
  for (let i = 2; i < l; i++)
    for (let f = 0; f + i < l; f++) {
      const a = f + i;
      if (p(f, a))
        for (let o = f + 1; o < a; o++) {
          const t = n[f * l + o] + n[o * l + a];
          if (!(t < n[f * l + a]))
            continue;
          const u = ie([...r[f], ...r[o], ...r[a]])?.[3] ?? 0;
          u < 1e-9 && !g || t + u < n[f * l + a] && (n[f * l + a] = t + u, h[f * l + a] = o);
        }
    }
  if (!Number.isFinite(n[l - 1]))
    return null;
  const d = [], b = [[0, l - 1]];
  for (; b.length; ) {
    const [i, f] = b.pop();
    if (f - i < 2)
      continue;
    const a = h[i * l + f];
    d.push([i, a, f]), b.push([i, a], [a, f]);
  }
  return d;
}
function Qe(e, s, w = Ke[0]) {
  const g = [], l = [...e.verts], r = [...e.faces], { loops: n, colours: h, stray: p } = ot({ verts: l, faces: r }, w.across), d = [], b = new Set(Se(r).keys()), i = (u, y) => b.has(de(u, y));
  let f = p;
  const a = (u, y) => {
    d.push([r.length, r.length + u.length]);
    for (const [I, _, m] of u) {
      r.push([I, _, m, y]);
      for (const [x, k] of [[I, _], [_, m], [m, I]])
        b.add(de(x, k));
    }
  }, o = (u) => {
    const y = u.map((v) => l[v]), I = [0, 1, 2].map((v) => y.reduce((M, c) => M + c[v], 0) / y.length), _ = [0, 0, 0];
    for (let v = 0; v < y.length; v++) {
      const M = y[v], c = y[(v + 1) % y.length];
      _[0] += (M[1] - c[1]) * (M[2] + c[2]), _[1] += (M[2] - c[2]) * (M[0] + c[0]), _[2] += (M[0] - c[0]) * (M[1] + c[1]);
    }
    const m = Math.hypot(_[0], _[1], _[2]), x = _.map((v) => v / (m || 1)), k = (v) => Math.abs((v[0] - I[0]) * x[0] + (v[1] - I[1]) * x[1] + (v[2] - I[2]) * x[2]);
    return { P: y, cen: I, len: m, u: x, off: k, flat: m > 0 && y.every((v) => k(v) < s) };
  }, t = /* @__PURE__ */ new Set();
  if (w.rings) {
    const u = n.map(o), y = n.map((x, k) => k).filter((x) => u[x].flat).sort((x, k) => u[x].len - u[k].len), I = n.map((x) => {
      const k = [1 / 0, 1 / 0, 1 / 0], v = [-1 / 0, -1 / 0, -1 / 0];
      for (const M of x)
        for (let c = 0; c < 3; c++) {
          const E = l[M][c];
          E < k[c] && (k[c] = E), E > v[c] && (v[c] = E);
        }
      return { min: k, max: v };
    }), _ = /* @__PURE__ */ new Map(), m = s * 2;
    for (let x = 0; x < y.length; x++) {
      const k = y[x], v = u[k], M = I[k];
      let c;
      for (let E = x + 1; E < y.length; E++) {
        const z = y[E];
        if (u[z].len <= v.len)
          continue;
        const $ = I[z];
        if (!(M.min[0] < $.min[0] - m || M.max[0] > $.max[0] + m || M.min[1] < $.min[1] - m || M.max[1] > $.max[1] + m || M.min[2] < $.min[2] - m || M.max[2] > $.max[2] + m) && u[z].u[0] * v.u[0] + u[z].u[1] * v.u[1] + u[z].u[2] * v.u[2] < -0.999 && v.P.every((A) => u[z].off(A) < m) && at(v.P[0], u[z].P, u[z].u)) {
          c = z;
          break;
        }
      }
      if (c !== void 0) {
        const E = _.get(c);
        E ? E.push(k) : _.set(c, [k]), t.add(k);
      }
    }
    for (const [x, k] of _) {
      if (t.has(x)) {
        k.forEach((c) => t.delete(c));
        continue;
      }
      let v = n[x];
      for (const c of k) {
        let E = [0, 0], z = 1 / 0;
        v.forEach((P, R) => n[c].forEach((C, H) => {
          const K = Math.hypot(...l[P].map((Q, U) => Q - l[C][U]));
          K < z && (z = K, E = [R, H]);
        }));
        const [$, A] = E, j = n[c];
        v = [...v.slice(0, $ + 1), ...j.slice(A), ...j.slice(0, A + 1), ...v.slice($)];
      }
      const M = Le(v.map((c) => l[c]), u[x].u);
      if (!M) {
        k.forEach((c) => t.delete(c));
        continue;
      }
      g.push(n[x]), a(M.map(([c, E, z]) => [v[c], v[z], v[E]]), h[x]), t.add(x);
    }
  }
  return n.forEach((u, y) => {
    if (t.has(y))
      return;
    const I = h[y];
    if (u.length < 3) {
      f++;
      return;
    }
    const { P: _, cen: m, len: x, u: k, off: v, flat: M } = o(u);
    if (M && _.every((A, j) => {
      const P = ie([...m, ...A, ..._[(j + 1) % _.length]]);
      return !!P && P[0] * k[0] + P[1] * k[1] + P[2] * k[2] > 0.5;
    })) {
      const A = l.length;
      l.push(m), g.push(u), a(u.map((j, P) => [A, u[(P + 1) % u.length], j]), I);
      return;
    }
    const E = x > 0 && _.every((A) => v(A) < s * 5) ? Le(_, k) : null, $ = E?.every(([A, j, P]) => [[A, j], [j, P], [P, A]].every(([R, C]) => Math.abs(R - C) === 1 || Math.abs(R - C) === u.length - 1 || !i(u[R], u[C]))) ? E : Ae(u, l, i) ?? E ?? Ae(u, l, () => !1) ?? Ae(u, l, () => !1, !0);
    if (!$) {
      if (!(x > 0 && _.every((j, P) => {
        const R = ie([...m, ...j, ..._[(P + 1) % _.length]]);
        return !!R && R[0] * k[0] + R[1] * k[1] + R[2] * k[2] > 0.05;
      }))) {
        f++;
        return;
      }
      const A = l.length;
      l.push(m), g.push(u), a(u.map((j, P) => [A, u[(P + 1) % u.length], j]), I);
      return;
    }
    g.push(u), a($.map(([A, j, P]) => [u[A], u[P], u[j]]), I);
  }), { verts: l, faces: r, capped: d.length, skipped: f, caps: d, loops: g };
}
const Pe = /* @__PURE__ */ new WeakMap();
function Me(e) {
  let s = Pe.get(e.faces);
  return s || Pe.set(e.faces, s = new De(e)), s;
}
const me = (e, s) => Me(e).winding(s), pe = 0.1, ke = 5e-3, rt = 0.05;
function Re(e, s, w) {
  let g = 0;
  for (const l of e) {
    const r = w[l];
    let n = 1 / 0;
    s.forEach((h, p) => {
      const d = w[h], b = w[s[(p + 1) % s.length]], i = b.map((o, t) => o - d[t]), f = i[0] * i[0] + i[1] * i[1] + i[2] * i[2], a = f ? Math.max(0, Math.min(1, ((r[0] - d[0]) * i[0] + (r[1] - d[1]) * i[1] + (r[2] - d[2]) * i[2]) / f)) : 0;
      n = Math.min(n, Math.hypot(...r.map((o, t) => o - d[t] - a * i[t])));
    }), g = Math.max(g, n);
  }
  return g;
}
function Ue(e, s, w, g) {
  return g.faces.length > 0 && e.every((l) => {
    const r = ie(l);
    return !r || r[3] < 1e-6 ? !0 : [[1 / 3, 1 / 3, 1 / 3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6], [0.06, 0.47, 0.47], [0.47, 0.06, 0.47], [0.47, 0.47, 0.06]].every(([n, h, p]) => {
      const d = [0, 1, 2].map((b) => l[b] * n + l[b + 3] * h + l[b + 6] * p);
      return me(g, d.map((b, i) => b + r[i] * pe)) > 0.5 || Me({ verts: s, faces: w }).near(d, pe);
    });
  });
}
function ct(e, s, w, g, l) {
  const r = e.length;
  if (r < 4 || r > Ge || !g.faces.length)
    return null;
  const n = e.map((i) => s[i]), h = [0, 1, 2].map((i) => n.reduce((f, a) => f + a[i], 0) / r), p = [0, 0, 0];
  for (let i = 0; i < r; i++) {
    const f = n[i], a = n[(i + 1) % r];
    p[0] += (f[1] - a[1]) * (f[2] + a[2]), p[1] += (f[2] - a[2]) * (f[0] + a[0]), p[2] += (f[0] - a[0]) * (f[1] + a[1]);
  }
  const d = Math.hypot(p[0], p[1], p[2]);
  if (!d)
    return null;
  const b = Math.max(...n.map((i) => Math.hypot(...i.map((f, a) => f - h[a]))));
  for (let i = 0; i <= 20; i++)
    for (const f of i ? [1, -1] : [1]) {
      const a = h.map((t, u) => t + p[u] / d * f * i * 0.05 * b);
      if (me(g, a) < 0.5 || !Ue(n.map((t, u) => [...a, ...n[(u + 1) % r], ...t]), s, w, g))
        continue;
      const o = s.length;
      return s.push(a), e.map((t, u) => [o, e[(u + 1) % r], t, l]);
    }
  return null;
}
function Ce(e, s, w, g, l) {
  const r = e.length, n = [...s].reverse(), h = n.length, p = (u, y) => Math.hypot(...w[e[u % r]].map((I, _) => I - w[n[y % h]][_]));
  if (Re(e, s, w) > g || Re(s, e, w) > g)
    return null;
  let d = 0, b = 0, i = 1 / 0;
  for (let u = 0; u < r; u++)
    for (let y = 0; y < h; y++)
      p(u, y) < i && (i = p(u, y), d = u, b = y);
  const f = [];
  let a = 0, o = 0;
  for (; a < r || o < h; ) {
    const u = o >= h || a < r && p(d + a + 1, b + o) <= p(d + a, b + o + 1), y = e[(d + a) % r], I = n[(b + o) % h];
    u ? (f.push([e[(d + a + 1) % r], y, I, l]), a++) : (f.push([y, I, n[(b + o + 1) % h], l]), o++);
  }
  const t = f.filter(([u, y, I]) => u !== y && y !== I && u !== I);
  return t.length ? t : null;
}
const ue = 2.5, it = 12, We = 0.1, Xe = 0.2;
function ft(e, s, w, g) {
  const l = { dropped: 0, thickened: 0, areaMm2: 0, from: 1 / 0 }, { verts: r, caps: n, loops: h } = s, p = { count: 0, areaMm2: 0 };
  let { faces: d, skipped: b } = s;
  const i = d, f = e.faces, a = { verts: r, faces: f }, o = (S, ...O) => {
    const N = S.map(([X, q, B]) => ({ c: [0, 1, 2].map((G) => (r[X][G] + r[q][G] + r[B][G]) / 3), n: ie([...r[X], ...r[q], ...r[B]]) })).flatMap(({ c: X, n: q }) => q ? [{ c: X, n: q }] : []).sort((X, q) => q.n[3] - X.n[3]), T = N.reduce((X, q) => X + q.n[3], 0);
    let V = 0, Y = 0, ce = !1;
    for (const { c: X, n: q } of N.slice(0, h.length > 200 ? 4 : 8)) {
      if (Me(a).near(X, pe))
        continue;
      const B = X.map((F, W) => F + q[W] * pe), G = me(a, B);
      if (!(G > 0.9)) {
        O.reduce((F, W) => F + me({ verts: r, faces: W }, B), G) <= 0.5 && (ce = !0);
        for (const F of tt) {
          const W = F[0] * q[0] + F[1] * q[1] + F[2] * q[2];
          if (W < 0.15 || Me(a).ray(B, F, !0))
            continue;
          V++;
          const L = Me(a).ray(X, F.map((ne) => -ne));
          (!L || !L.back && L.far * W > pe * 2) && Y++;
        }
      }
    }
    const ee = V > 0;
    return { shows: ce || ee, seen: ee, founded: Y <= 0.1 * V || T <= rt, area: T };
  };
  let t = 0;
  const u = (S) => {
    S.seen ? (p.count++, p.areaMm2 += S.area) : S.shows && (t += S.area);
  }, y = d.map((S, O) => O), I = (S) => {
    for (; y[S] !== S; )
      S = y[S] = y[y[S]];
    return S;
  }, _ = /* @__PURE__ */ new Map();
  d.forEach((S, O) => {
    for (const [N, T] of [[S[0], S[1]], [S[1], S[2]], [S[2], S[0]]]) {
      const V = de(N, T), Y = _.get(V);
      Y === void 0 ? _.set(V, O) : y[I(O)] = I(Y);
    }
  });
  const m = /* @__PURE__ */ new Map();
  n.length && d.forEach(([S, O, N], T) => {
    const V = I(T), Y = r[d[V][0]], [ce, ee, X] = [S, O, N].map((B) => r[B].map((G, F) => G - Y[F])), q = m.get(V) ?? { volume: 0, area: 0 };
    q.volume += (ce[0] * (ee[1] * X[2] - ee[2] * X[1]) - ce[1] * (ee[0] * X[2] - ee[2] * X[0]) + ce[2] * (ee[0] * X[1] - ee[1] * X[0])) / 6, q.area += ie([...r[S], ...r[O], ...r[N]])?.[3] ?? 0, m.set(V, q);
  });
  const x = h.map((S) => {
    const O = [1 / 0, 1 / 0, 1 / 0], N = [-1 / 0, -1 / 0, -1 / 0];
    for (const T of S)
      for (let V = 0; V < 3; V++)
        O[V] = Math.min(O[V], r[T][V]), N[V] = Math.max(N[V], r[T][V]);
    return { min: O, max: N };
  }), k = (S, O) => {
    const N = h[S], T = N.length;
    if (h[O].length !== T)
      return;
    const [V, Y] = [x[S], x[O]];
    if ([0, 1, 2].some((L) => Math.abs(V.max[L] - V.min[L] - Y.max[L] + Y.min[L]) > 2 * ue + 0.1) || [0, 1, 2].some((L) => Math.abs(V.max[L] - V.min[L] - Y.max[L] + Y.min[L]) > 0.1) && [0, 1, 2].some((L) => Math.abs(V.max[L] - Y.max[L]) > ue + 0.1 || Math.abs(V.min[L] - Y.min[L]) > ue + 0.1))
      return;
    const ce = [...h[O]].reverse();
    let ee;
    for (let L = 0; L < T; L++) {
      const ne = N.map((J, re) => ce[(re + L) % T]), te = N.reduce((J, re, fe) => J + Math.hypot(...r[re].map((Ye, Je) => Ye - r[ne[fe]][Je])), 0) / T;
      (!ee || te < ee.far) && (ee = { b: ne, far: te });
    }
    if (!ee || ee.far <= ke)
      return;
    const { b: X, far: q } = ee, B = [0, 1, 2].map((L) => N.reduce((ne, te, J) => ne + r[X[J]][L] - r[te][L], 0) / T), G = Math.max(0.02, 0.05 * q), F = N.every((L, ne) => Math.hypot(...B.map((te, J) => r[X[ne]][J] - r[L][J] - te)) <= G), W = !F && q <= ue && N.every((L, ne) => Math.abs(Math.hypot(...r[L].map((te, J) => te - r[X[ne]][J])) - q) <= Math.max(0.05, 0.15 * q));
    return F || W ? ee : void 0;
  }, v = n.map(([S, O]) => d.slice(S, O)), M = v.flat(), c = (S, O) => {
    const N = h[S].join();
    let T = g.get(N);
    return T || g.set(N, T = O()), T;
  }, E = n.map(([S], O) => {
    const { volume: N, area: T } = m.get(I(S));
    return Math.abs(N) < ke * T ? void 0 : c(O, () => o(v[O], M));
  }), z = new Set(v.flatMap((S, O) => {
    const N = S.map(([T, V, Y]) => ie([...r[T], ...r[V], ...r[Y]])).filter((T) => !!T);
    return E[O] && (E[O].seen || w.has(O)) && N.some((T) => T[0] * N[0][0] + T[1] * N[0][1] + T[2] * N[0][2] < 0.999) ? [O] : [];
  })), $ = /* @__PURE__ */ new Set(), A = n.map(([S]) => I(S)), j = d.map((S, O) => I(O));
  for (let S = z.size > 0; S; ) {
    S = !1;
    const O = new Set([...z].map((V) => A[V])), N = [];
    d.forEach((V, Y) => {
      Y < f.length && !O.has(j[Y]) && N.push(V);
    }), v.forEach((V, Y) => {
      O.has(A[Y]) || N.push(...V);
    });
    const T = { verts: r, faces: N };
    for (const V of [...z]) {
      const Y = v[V].map((ee) => [0, 1, 2].flatMap((X) => r[ee[X]])), ce = !w.has(V) && Ue(Y, r, f, T) ? v[V] : ct(h[V], r, f, T, v[V][0][3]);
      ce && (v[V] = ce, E[V] = { shows: !1, seen: !1, founded: !0, area: 0 }, z.delete(V), $.add(V), S = !0);
    }
  }
  const P = v.flat();
  for (const S of z)
    E[S] = o(v[S], P);
  const R = E.map((S, O) => !S?.founded || w.has(O) && !$.has(O)), C = [], H = [], K = /* @__PURE__ */ new Map();
  n.forEach((S, O) => {
    if (R[O])
      C.push(O);
    else {
      H.push(v[O]);
      for (const N of v[O])
        K.set(N, O);
      u(E[O]);
    }
  });
  const Q = /* @__PURE__ */ new Set(), U = /* @__PURE__ */ new Map(), oe = /* @__PURE__ */ new Map();
  if (C.length)
    for (let S = 0; S < f.length; S++) {
      const O = j[S], N = oe.get(O);
      N ? N.push(f[S]) : oe.set(O, [f[S]]);
    }
  const ae = (S) => {
    const O = r[S[0][0]];
    let N = 0, T = 0;
    for (const [V, Y, ce] of S) {
      const [ee, X, q] = [V, Y, ce].map((B) => r[B].map((G, F) => G - O[F]));
      N += (ee[0] * (X[1] * q[2] - X[2] * q[1]) - ee[1] * (X[0] * q[2] - X[2] * q[0]) + ee[2] * (X[0] * q[1] - X[1] * q[0])) / 6, T += ie([...ee, ...X, ...q])?.[3] ?? 0;
    }
    return Math.abs(N) < ke * T;
  }, Z = (S, O, N, T = !1) => {
    if (A[S] !== A[O])
      return !1;
    const V = oe.get(A[S]) ?? [];
    if (T && !ae([...V, ...v.flatMap((ce, ee) => ee !== S && ee !== O && A[ee] === A[S] ? ce : []), ...N]))
      return !1;
    let Y = U.get(A[S]);
    return Y || U.set(A[S], Y = { verts: r, faces: V }), N.every(([ce, ee, X]) => Me(Y).near([0, 1, 2].map((q) => (r[ce][q] + r[ee][q] + r[X][q]) / 3), pe));
  };
  let se = H.length;
  const D = p.areaMm2;
  if (C.length) {
    const S = [], O = (q) => {
      const B = h[q], G = B.reduce((W, L, ne) => W + Math.hypot(...r[L].map((te, J) => te - r[B[(ne + 1) % B.length]][J])), 0);
      return v[q].reduce((W, [L, ne, te]) => W + (ie([...r[L], ...r[ne], ...r[te]])?.[3] ?? 0), 0) < G / 2 * We;
    }, N = /* @__PURE__ */ new Map();
    for (const q of C) {
      if (O(q))
        continue;
      const B = h[q].length, G = N.get(B);
      G ? G.push(q) : N.set(B, [q]);
    }
    for (const q of N.values())
      for (let B = 0; B < q.length; B++)
        for (let G = B + 1; G < q.length; G++) {
          const F = q[B], W = q[G], L = k(F, W);
          L && S.push({ i: F, j: W, ...L });
        }
    const T = Q, V = [], Y = n.map((q, B) => B).filter((q) => !!E[q]).sort((q, B) => x[q].min[0] - x[B].min[0]), ce = (q) => {
      let B = 0, G = Y.length;
      for (; B < G; ) {
        const F = B + G >> 1;
        x[Y[F]].min[0] < q ? B = F + 1 : G = F;
      }
      return B;
    };
    for (const q of C) {
      if (T.has(q) || !E[q])
        continue;
      const B = x[q];
      for (let G = ce(B.min[0] - ue); G < Y.length; G++) {
        const F = Y[G], W = x[F];
        if (W.min[0] > B.min[0] + ue)
          break;
        if (F === q || T.has(F) || Math.abs(B.max[0] - W.max[0]) > ue || Math.abs(B.min[1] - W.min[1]) > ue || Math.abs(B.max[1] - W.max[1]) > ue || Math.abs(B.min[2] - W.min[2]) > ue || Math.abs(B.max[2] - W.max[2]) > ue)
          continue;
        const L = Ce(h[q], h[F], r, ue, i[n[q][0]][3]);
        if (!L || Z(q, F, L, !0))
          continue;
        const ne = o(L, M, L);
        if (!ne.founded)
          continue;
        const te = H.indexOf(v[F]);
        if (te >= 0) {
          H.splice(te, 1);
          const J = E[F];
          J.seen ? (p.count--, p.areaMm2 -= J.area) : J.shows && (t -= J.area);
        }
        T.add(q), T.add(F), V.push(...L), u(ne);
        break;
      }
    }
    const ee = C.filter((q) => !T.has(q) && !!E[q]);
    if (ee.length) {
      const q = /* @__PURE__ */ new Map();
      for (let B = 0; B < n.length; B++) {
        if (T.has(B) || !E[B])
          continue;
        const G = h[B], F = G.map((te) => r[te]), W = [0, 0, 0], L = [0, 0, 0];
        for (let te = 0; te < F.length; te++) {
          const J = F[te], re = F[(te + 1) % F.length];
          W[0] += J[0], W[1] += J[1], W[2] += J[2], L[0] += (J[1] - re[1]) * (J[2] + re[2]), L[1] += (J[2] - re[2]) * (J[0] + re[0]), L[2] += (J[0] - re[0]) * (J[1] + re[1]);
        }
        W[0] /= F.length, W[1] /= F.length, W[2] /= F.length;
        const ne = Math.hypot(L[0], L[1], L[2]);
        ne > 1e-9 && q.set(B, { cen: W, u: [L[0] / ne, L[1] / ne, L[2] / ne] });
      }
      for (const B of ee) {
        const G = q.get(B);
        if (!(T.has(B) || !G))
          for (const [F, W] of q) {
            if (F === B || T.has(F) || G.u[0] * W.u[0] + G.u[1] * W.u[1] + G.u[2] * W.u[2] > -0.99)
              continue;
            const L = [G.cen[0] - W.cen[0], G.cen[1] - W.cen[1], G.cen[2] - W.cen[2]];
            if (Math.abs(L[0] * G.u[0] + L[1] * G.u[1] + L[2] * G.u[2]) > 0.5 || Math.hypot(L[0], L[1], L[2]) > 0.5)
              continue;
            const te = Ce(h[B], h[F], r, it, i[n[B][0]][3]);
            if (!te || Z(B, F, te, !0))
              continue;
            const J = o(te, M, te);
            if (!J.founded)
              continue;
            const re = H.indexOf(v[F]);
            if (re >= 0) {
              H.splice(re, 1);
              const fe = E[F];
              fe.seen ? (p.count--, p.areaMm2 -= fe.area) : fe.shows && (t -= fe.area);
            }
            T.add(B), T.add(F), V.push(...te), u(J);
            break;
          }
      }
    }
    const X = [...f, ...H.flat(), ...V];
    for (const { i: q, j: B, b: G } of S.sort((F, W) => F.far - W.far)) {
      if (T.has(q) || T.has(B))
        continue;
      const F = h[q], W = F.length, L = i[n[q][0]][3], ne = F.flatMap((J, re) => {
        const fe = (re + 1) % W;
        return [[F[fe], J, G[re], L], [F[fe], G[re], G[fe], L]];
      });
      if (ne.some(([J, re, fe]) => J === re || re === fe || J === fe) || Z(q, B, ne))
        continue;
      const te = o(ne, M, ne);
      te.founded && (T.add(q), T.add(B), X.push(...ne), u(te), se++);
    }
    b += C.filter((q) => !T.has(q)).length, d = X;
  } else
    d = [...f, ...H.flat()];
  if (C.length) {
    const S = /* @__PURE__ */ new Map();
    for (const O of C)
      if (!Q.has(O) && !E[O]) {
        const N = I(n[O][0]), T = S.get(N);
        T ? T.push(O) : S.set(N, [O]);
      }
    if (S.size) {
      const O = lt(r, d, f.length, I, S);
      d = O.faces, l.dropped = O.dropped, l.thickened = O.thickened, l.areaMm2 = O.areaMm2, l.from = O.from, b -= [...S.values()].reduce((N, T) => N + T.length, 0);
    }
  }
  return { verts: r, faces: d, capped: se, skipped: b, visible: p, capsMm2: D, unseenMm2: t, sheets: l, capOf: K, covers: C.some((S) => !!E[S] && !Q.has(S)) };
}
function lt(e, s, w, g, l) {
  const r = /* @__PURE__ */ new Map(), n = [];
  s.forEach((f, a) => {
    const o = a < w ? g(a) : -1;
    if (l.has(o)) {
      const t = r.get(o);
      t ? t.push(f) : r.set(o, [f]);
    } else
      n.push(f);
  });
  const h = { verts: e, faces: n }, p = [...n];
  let d = 0, b = 0, i = 0;
  for (const f of r.values()) {
    const a = f.map(([k, v, M]) => ({ c: [0, 1, 2].map((c) => (e[k][c] + e[v][c] + e[M][c]) / 3), n: ie([...e[k], ...e[v], ...e[M]]) })).flatMap(({ c: k, n: v }) => v ? [{ c: k, n: v }] : []).sort((k, v) => v.n[3] - k.n[3]), o = a.reduce((k, v) => k + v.n[3], 0), t = Se(f), u = [...t].filter(([, k]) => k === 1).reduce((k, [v]) => {
      const [M, c] = v.split(",").map(Number);
      return k + Math.hypot(...e[M].map((E, z) => E - e[c][z]));
    }, 0);
    if (!a.length || o < u / 2 * We) {
      d++;
      continue;
    }
    const y = a.slice(0, 8).map(({ c: k, n: v }) => ({ near: Me(h).near(k, pe), front: me(h, k.map((M, c) => M + v[c] * pe)), back: me(h, k.map((M, c) => M - v[c] * pe)) }));
    if (y.every((k) => k.near || k.front > 0.5 && k.back > 0.5)) {
      d++;
      continue;
    }
    const I = a[0].n, _ = y.reduce((k, v) => k + v.front - v.back, 0) > 0.5 * y.length ? 1 : -1, m = /* @__PURE__ */ new Map(), x = (k) => {
      let v = m.get(k);
      return v === void 0 && (v = e.length, e.push(e[k].map((M, c) => M + _ * I[c] * Xe)), m.set(k, v)), v;
    };
    for (const [k, v, M, c] of f) {
      const E = [x(k), x(M), x(v), c];
      _ < 0 ? p.push([k, v, M, c], E) : p.push([k, M, v, c], [E[0], E[2], E[1], c]);
    }
    for (const [k, v, M, c] of f)
      for (const [E, z] of [[k, v], [v, M], [M, k]])
        if (t.get(de(E, z)) === 1) {
          const [$, A] = [x(E), x(z)];
          _ < 0 ? p.push([z, E, $, c], [z, $, A, c]) : p.push([E, z, A, c], [E, A, $, c]);
        }
    b++, i += o;
  }
  return { faces: p, dropped: d, thickened: b, areaMm2: i, from: n.length };
}
function Le(e, s) {
  const w = Math.abs(s[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  let g = [s[1] * w[2] - s[2] * w[1], s[2] * w[0] - s[0] * w[2], s[0] * w[1] - s[1] * w[0]];
  const l = Math.hypot(g[0], g[1], g[2]);
  g = g.map((i) => i / l);
  const r = [s[1] * g[2] - s[2] * g[1], s[2] * g[0] - s[0] * g[2], s[0] * g[1] - s[1] * g[0]], n = e.map((i) => [i[0] * g[0] + i[1] * g[1] + i[2] * g[2], i[0] * r[0] + i[1] * r[1] + i[2] * r[2]]), h = (i, f, a) => (f[0] - i[0]) * (a[1] - i[1]) - (f[1] - i[1]) * (a[0] - i[0]), p = n.map((i, f) => f), d = [];
  let b = p.length * p.length;
  for (; p.length > 3 && b-- > 0; ) {
    let i = !1;
    for (let f = 0; f < p.length; f++) {
      const a = p[(f + p.length - 1) % p.length], o = p[f], t = p[(f + 1) % p.length], [u, y, I] = [n[a], n[o], n[t]];
      if (h(u, y, I) <= 1e-12)
        continue;
      const _ = (x, k) => x[0] === k[0] && x[1] === k[1];
      if (!p.some((x) => {
        if (x === a || x === o || x === t)
          return !1;
        const k = n[x];
        return _(k, u) || _(k, y) || _(k, I) ? !1 : h(u, y, k) >= 0 && h(y, I, k) >= 0 && h(I, u, k) >= 0;
      })) {
        d.push([a, o, t]), p.splice(f, 1), i = !0;
        break;
      }
    }
    if (!i)
      return null;
  }
  if (p.length === 3) {
    if (h(n[p[0]], n[p[1]], n[p[2]]) <= 1e-12)
      return null;
    d.push([p[0], p[1], p[2]]);
  }
  return d.length === e.length - 2 ? d : null;
}
function ut(e, s) {
  if (!ht(e))
    return 0;
  const { min: w, max: g } = $e(e), l = (g[0] - w[0]) * (g[1] - w[1]) * (g[2] - w[2]), r = 4e3;
  let n = 0;
  for (let h = 1; h <= r; h++) {
    const p = me(e, [0.8191725133961645, 0.6710436067037893, 0.5497004779019703].map((d, b) => w[b] + (0.5 + h * d) % 1 * (g[b] - w[b])));
    p > 1.5 && (n += Math.round(p) - 1);
  }
  return s > 0 ? n / r * l / s : 0;
}
function ht(e) {
  const s = e.faces.map(([h, p, d]) => ie([...e.verts[h], ...e.verts[p], ...e.verts[d]])), w = s.reduce((h, p) => h + (p ? p[3] : 0), 0);
  if (!w)
    return 0;
  const g = 120;
  let l = 0, r = w / g / 2, n = 0;
  return e.faces.forEach(([h, p, d], b) => {
    const i = s[b];
    if (!i || (l += i[3], l < r))
      return;
    const f = Math.floor((l - r) / (w / g)) + 1;
    r += f * w / g;
    const a = [0, 1, 2].map((o) => (e.verts[h][o] + e.verts[p][o] + e.verts[d][o]) / 3 - i[o] * pe);
    me(e, a) > 1.5 && (n += f);
  }), n / g;
}
function $e({ verts: e, faces: s }) {
  const w = [1 / 0, 1 / 0, 1 / 0], g = [-1 / 0, -1 / 0, -1 / 0];
  for (const l of s)
    for (let r = 0; r < 3; r++)
      for (let n = 0; n < 3; n++) {
        const h = e[l[r]][n];
        w[n] = Math.min(w[n], h), g[n] = Math.max(g[n], h);
      }
  return { min: w, max: g };
}
const dt = 2e-3;
function Ne({ faces: e }) {
  const s = /* @__PURE__ */ new Map();
  for (const [w, g, l] of e)
    for (const [r, n] of [[w, g], [g, l], [l, w]]) {
      const h = de(r, n), p = s.get(h) ?? 0, d = r < n ? 1 : 2;
      if (p & d)
        return !1;
      s.set(h, p | d);
    }
  return [...s.values()].every((w) => w === 3);
}
function ze({ verts: e, faces: s }) {
  const w = Se(s), g = /* @__PURE__ */ new Map();
  for (const [i, f, a] of s)
    for (const [o, t] of [[i, f], [f, a], [a, i]])
      g.set(`${o},${t}`, (g.get(`${o},${t}`) ?? 0) + 1);
  let l = 0, r = 0, n = 0;
  for (const i of w.values())
    i === 1 ? l++ : i > 2 && r++;
  for (const i of g.values())
    i > 1 && n++;
  const h = [1 / 0, 1 / 0, 1 / 0], p = [-1 / 0, -1 / 0, -1 / 0];
  for (const i of e)
    for (let f = 0; f < 3; f++)
      h[f] = Math.min(h[f], i[f]), p[f] = Math.max(p[f], i[f]);
  let d = 0, b = 0;
  for (const [i, f, a] of s) {
    const [o, t, u] = [e[i], e[f], e[a]];
    b += ie([...o, ...t, ...u])?.[3] ?? 0, d += (o[0] * (t[1] * u[2] - t[2] * u[1]) - o[1] * (t[0] * u[2] - t[2] * u[0]) + o[2] * (t[0] * u[1] - t[1] * u[0])) / 6;
  }
  return {
    volume: d,
    triangles: s.length,
    vertices: e.length,
    edges: w.size,
    boundaryEdges: l,
    nonManifoldEdges: r,
    inconsistentlyOrientedEdges: n,
    watertight: l === 0 && r === 0 && n === 0 && d > ke * b,
    sizeMm: p.map((i, f) => +(i - h[f]).toFixed(2))
  };
}
function St(e, { names: s = /* @__PURE__ */ new Map(), base: w = "model", weldMm: g = 0.015, repair: l = !0, placements: r, shift: n = [0, 0, 0] } = {}) {
  const h = /* @__PURE__ */ new Map(), p = /* @__PURE__ */ new Map();
  for (const d of e) {
    let b = h.get(d.p);
    b || h.set(d.p, b = []), b.push(d);
  }
  return [...h].map(([d, b]) => {
    const i = r?.get(d), f = i && `${s.get(d)?.toLowerCase()} ${i.colour}`, a = f === void 0 ? void 0 : p.get(f);
    if (a && a.triangles === b.length) {
      const c = Ze(a.matrix, i.matrix);
      if (c) {
        const E = He, $ = { verts: a.shell.mesh.verts.map((A) => {
          const j = (A[0] - n[0]) / E, P = -(A[2] - n[2]) / E, R = (A[1] - n[1]) / E, [C, H, K] = [0, 4, 8].map((Q) => c[Q] * j + c[Q + 1] * P + c[Q + 2] * R + c[Q + 3]);
          return [C * E + n[0], K * E + n[1], -H * E + n[2]];
        }), faces: a.shell.mesh.faces };
        return { ...a.shell, mesh: $, instance: d, report: ze($) };
      }
    }
    let o = nt(b, g), t = { capped: 0, leftOpen: 0 }, u = { count: 0, areaMm2: 0 }, y, I;
    if (l) {
      const c = Ie(Ve(o, 5e-3)), E = $e(c);
      let z, $ = !1, A = !1;
      const j = /* @__PURE__ */ new Set(), P = /* @__PURE__ */ new Map();
      for (const R of Ke) {
        const C = Qe(c, 0.02, R), H = /* @__PURE__ */ new Set(), K = C.loops.map((Q) => Q.join()).join(";") + C.skipped;
        if (!j.has(K)) {
          j.add(K);
          for (let Q = 0; Q < 5; Q++) {
            const U = ft(c, { ...C, verts: [...C.verts] }, H, P), oe = Ie({ verts: U.verts, faces: U.faces });
            if (!Ne(oe)) {
              U.covers && ($ = !0), A = U.skipped > st;
              break;
            }
            const ae = $e(oe), Z = 0.02 + (U.sheets.thickened ? Xe : 0), se = [0, 1, 2].some((S) => E.min[S] - ae.min[S] > Z || ae.max[S] - E.max[S] > Z || ae.min[S] - E.min[S] > 0.02 || E.max[S] - ae.max[S] > 0.02), D = et(c, oe, U.sheets.from);
            if (se || D.shape > dt) {
              $ = !0;
              const S = H.size;
              for (const O of D.covering) {
                const N = U.capOf.get(U.faces[O]);
                N !== void 0 && H.add(N);
              }
              if (H.size > S)
                continue;
              break;
            }
            (!z || D.shape + D.unfinished < z.look.shape + z.look.unfinished) && (z = { mesh: oe, settled: U, look: D });
            break;
          }
          if (A || z && !z.look.shape && !z.look.unfinished)
            break;
        }
      }
      if (z) {
        const { settled: R, look: C } = z;
        o = z.mesh, t = { capped: R.capped, leftOpen: 0 }, u = R.visible, I = { look: C, unseenMm2: R.unseenMm2, sheets: R.sheets };
      } else
        o = c, Ne(c) || (y = $ ? "opening" : "unclosed");
    }
    let _ = ze(o), m = !1;
    _.boundaryEdges === 0 && _.nonManifoldEdges === 0 && _.inconsistentlyOrientedEdges === 0 && _.volume < 0 && (o = { verts: o.verts, faces: o.faces.map(([c, E, z, $]) => [c, z, E, $]) }, _ = ze(o), m = !0);
    const x = _.watertight ? ut(o, _.volume) : 0, k = /* @__PURE__ */ new Map();
    for (const [c, E, z, $] of o.faces) {
      const A = ie([...o.verts[c], ...o.verts[E], ...o.verts[z]]);
      k.set($, (k.get($) ?? 0) + (A ? A[3] : 0));
    }
    const v = [...k].sort((c, E) => E[1] - c[1])[0]?.[0] ?? "16", M = { mesh: o, holes: t, visible: u, doubled: x, ...I ? { repair: I } : {}, ...y && !_.watertight ? { reason: y } : {}, colour: v, instance: d, name: s.get(d) ?? w, report: _, turned: m };
    return f !== void 0 && !a && p.set(f, { shell: M, matrix: i.matrix, triangles: b.length }), M;
  });
}
const Te = 25e4, Be = ["joined-corners", "degenerate", "duplicate", "inner-pair", "t-junction", "touching-edge", "turned-triangles", "closed-opening", "loose-piece", "turned-shell", "merged-shells"], pt = 5e-3, gt = 5e-3, he = (e, s) => e < s ? `${e},${s}` : `${s},${e}`, be = (e, [s, w, g]) => ie([...e[s], ...e[w], ...e[g]])?.[3] ?? 0;
function Ee(e, s) {
  let w = 0;
  for (const [g, l, r] of s) {
    const n = e[g], h = e[l], p = e[r];
    w += n[0] * (h[1] * p[2] - h[2] * p[1]) - n[1] * (h[0] * p[2] - h[2] * p[0]) + n[2] * (h[0] * p[1] - h[1] * p[0]);
  }
  return w / 6;
}
function Fe(e) {
  const s = /* @__PURE__ */ new Map();
  let w = 0, g = 0;
  for (const d of e.faces) {
    const [b, i, f] = d;
    if (b === i || i === f || f === b) {
      w++;
      continue;
    }
    const a = be(e.verts, d);
    g += a, a <= 0 && w++;
    for (const [o, t] of [[b, i], [i, f], [f, b]]) {
      const u = he(o, t), y = s.get(u) ?? [0, 0];
      y[o < t ? 0 : 1]++, s.set(u, y);
    }
  }
  let l = 0, r = 0, n = 0;
  for (const [d, b] of s.values())
    d + b === 1 ? l++ : d + b > 2 ? r++ : d !== 1 && n++;
  const h = Ee(e.verts, e.faces), p = new Set(e.faces.flatMap((d) => [d[0], d[1], d[2]]));
  return {
    triangles: e.faces.length,
    vertices: p.size,
    shells: Oe(e.faces).length,
    openEdges: l,
    nonManifoldEdges: r,
    flippedEdges: n,
    degenerateTriangles: w,
    closed: !l && !r && !n && !w && h > 0,
    volumeMm3: h,
    areaMm2: g
  };
}
function Oe(e) {
  const s = e.map((r, n) => n), w = (r) => {
    for (; s[r] !== r; )
      r = s[r] = s[s[r]];
    return r;
  }, g = /* @__PURE__ */ new Map();
  e.forEach(([r, n, h], p) => {
    for (const [d, b] of [[r, n], [n, h], [h, r]]) {
      const i = he(d, b), f = g.get(i);
      f === void 0 ? g.set(i, p) : s[w(p)] = w(f);
    }
  });
  const l = /* @__PURE__ */ new Map();
  return e.forEach((r, n) => {
    const h = w(n), p = l.get(h);
    p ? p.push(n) : l.set(h, [n]);
  }), [...l.values()];
}
const xe = (e, s) => [0, 1, 2].map((w) => (e[s[0]][w] + e[s[1]][w] + e[s[2]][w]) / 3), ye = (e) => e.map((s) => Math.round(s * 1e3) / 1e3);
function mt(e) {
  const s = /* @__PURE__ */ new Map();
  e.forEach(([p, d, b], i) => {
    for (const [f, a] of [[p, d], [d, b], [b, p]]) {
      const o = he(f, a), t = s.get(o);
      t ? t.push(i) : s.set(o, [i]);
    }
  });
  const w = (p, d, b) => [0, 1, 2].some((i) => p[i] === d && p[(i + 1) % 3] === b), g = new Int8Array(e.length).fill(-1), l = [...e];
  let r = 0, n = 0, h;
  for (let p = 0; p < e.length; p++) {
    if (g[p] >= 0)
      continue;
    const d = [p];
    g[p] = 0;
    let b = !1;
    for (let a = 0; a < d.length; a++) {
      const o = d[a], [t, u, y] = e[o];
      for (const [I, _] of [[t, u], [u, y], [y, t]]) {
        const m = s.get(he(I, _));
        if (m.length !== 2)
          continue;
        const x = m[0] === o ? m[1] : m[0], k = w(e[x], I, _), v = g[o] ^ (k ? 1 : 0);
        g[x] < 0 ? (g[x] = v, d.push(x)) : g[x] !== v && (b = !0);
      }
    }
    if (b) {
      n++, h ?? (h = d[0]);
      for (const a of d)
        g[a] = 0;
      continue;
    }
    const i = d.filter((a) => g[a] === 1).length, f = i * 2 > d.length;
    for (const a of d)
      if (g[a] === 1 !== f) {
        const [t, u, y, I] = e[a];
        l[a] = [t, y, u, I], r++;
      }
  }
  return { input: e, faces: l, turned: r, oneSided: n, ...h !== void 0 ? { oneSidedAt: h } : {} };
}
const ve = (e, s, w) => (Math.imul(e | 0, 73856093) ^ Math.imul(s | 0, 19349663) ^ Math.imul(w | 0, 83492791)) >>> 0;
function Mt(e, s) {
  const w = /* @__PURE__ */ new Map(), g = [], l = [], r = (n, h, p) => {
    const d = Math.round(n / s), b = Math.round(h / s), i = Math.round(p / s);
    for (let t = -1; t <= 1; t++)
      for (let u = -1; u <= 1; u++)
        for (let y = -1; y <= 1; y++) {
          const I = w.get(ve(d + t, b + u, i + y));
          if (I)
            for (const _ of I) {
              const m = g[_];
              if (Math.abs(m[0] - n) <= s && Math.abs(m[1] - h) <= s && Math.abs(m[2] - p) <= s)
                return _;
            }
        }
    const f = g.length, a = ve(d, b, i);
    g.push([n, h, p]);
    const o = w.get(a);
    return o ? o.push(f) : w.set(a, [f]), f;
  };
  for (const { v: n } of e) {
    const h = r(n[0], n[1], n[2]), p = r(n[3], n[4], n[5]), d = r(n[6], n[7], n[8]);
    h !== p && p !== d && h !== d && l.push([h, p, d, "0"]);
  }
  return { verts: g, faces: l };
}
function yt(e, s, w = 2e3) {
  const g = s.length;
  if (g < 2)
    return [];
  const l = new Float64Array(g * 6);
  let r = 0;
  s.forEach((b, i) => {
    for (let f = 0; f < 3; f++) {
      const a = e[b[0]][f], o = e[b[1]][f], t = e[b[2]][f];
      l[i * 6 + f] = Math.min(a, o, t), l[i * 6 + 3 + f] = Math.max(a, o, t), r += l[i * 6 + 3 + f] - l[i * 6 + f];
    }
  });
  const n = Math.max(r / (3 * g) * 2, 1e-6), h = /* @__PURE__ */ new Map(), p = [], d = (b) => Math.floor(b / n);
  for (let b = 0; b < g; b++) {
    const i = [0, 1, 2].map((a) => d(l[b * 6 + a])), f = [0, 1, 2].map((a) => d(l[b * 6 + 3 + a]));
    if (!((f[0] - i[0] + 1) * (f[1] - i[1] + 1) * (f[2] - i[2] + 1) > 4096))
      for (let a = i[0]; a <= f[0]; a++)
        for (let o = i[1]; o <= f[1]; o++)
          for (let t = i[2]; t <= f[2]; t++) {
            const u = ve(a, o, t), y = h.get(u);
            y ? y.push(b) : h.set(u, [b]);
          }
  }
  for (const b of h.values())
    for (let i = 0; i < b.length; i++)
      for (let f = i + 1; f < b.length; f++) {
        const a = b[i], o = b[f];
        if (a === o || [0, 1, 2].some((m) => l[a * 6 + m] > l[o * 6 + 3 + m] || l[o * 6 + m] > l[a * 6 + 3 + m]))
          continue;
        const t = d(Math.max(l[a * 6], l[o * 6])), u = d(Math.max(l[a * 6 + 1], l[o * 6 + 1])), y = d(Math.max(l[a * 6 + 2], l[o * 6 + 2]));
        if (h.get(ve(t, u, y)) !== b)
          continue;
        const I = s[a], _ = s[o];
        if (![0, 1, 2].some((m) => _[0] === I[m] || _[1] === I[m] || _[2] === I[m]) && wt(e[I[0]], e[I[1]], e[I[2]], e[_[0]], e[_[1]], e[_[2]]) && (p.push(a < o ? [a, o] : [o, a]), p.length >= w))
          return p;
      }
  return [...new Map(p.map((b) => [b[0] * g + b[1], b])).values()];
}
const ge = (e, s) => [e[0] - s[0], e[1] - s[1], e[2] - s[2]], le = (e, s) => e[0] * s[0] + e[1] * s[1] + e[2] * s[2], qe = (e, s) => [e[1] * s[2] - e[2] * s[1], e[2] * s[0] - e[0] * s[2], e[0] * s[1] - e[1] * s[0]];
function we(e, s, w, g, l) {
  const r = ge(s, e), n = ge(g, w), h = ge(l, w), p = qe(r, h), d = le(n, p), b = Math.sqrt(le(n, n) * le(h, h) * le(r, r));
  if (Math.abs(d) <= 1e-9 * b)
    return !1;
  const i = ge(e, w), f = le(i, p) / d;
  if (f <= 1e-7 || f >= 1 - 1e-7)
    return !1;
  const a = qe(i, n), o = le(r, a) / d;
  if (o <= 1e-7 || f + o >= 1 - 1e-7)
    return !1;
  const t = le(h, a) / d;
  return t > 1e-7 && t < 1 - 1e-7;
}
function wt(e, s, w, g, l, r) {
  return we(e, s, g, l, r) || we(s, w, g, l, r) || we(w, e, g, l, r) || we(g, l, e, s, w) || we(l, r, e, s, w) || we(r, g, e, s, w);
}
function bt(e, s, w, g, l, r, n, h, p, d) {
  if (le(g, p) > -0.999 || Math.abs(le(g, r) - l) > d || Math.abs(le(g, n) - l) > d || Math.abs(le(g, h) - l) > d)
    return !1;
  const b = Math.abs(g[0]) >= Math.abs(g[1]) && Math.abs(g[0]) >= Math.abs(g[2]) ? 0 : Math.abs(g[1]) >= Math.abs(g[2]) ? 1 : 2, i = (b + 1) % 3, f = (b + 2) % 3, a = (y) => [y[i], y[f]], o = [a(e), a(s), a(w)];
  (o[1][0] - o[0][0]) * (o[2][1] - o[0][1]) - (o[1][1] - o[0][1]) * (o[2][0] - o[0][0]) < 0 && ([o[1], o[2]] = [o[2], o[1]]);
  let t = [a(r), a(n), a(h)];
  for (let y = 0; y < 3; y++) {
    const I = o[y], _ = o[(y + 1) % 3], m = _[0] - I[0], x = _[1] - I[1], k = (M) => m * (M[1] - I[1]) - x * (M[0] - I[0]), v = [];
    for (let M = 0; M < t.length; M++) {
      const c = t[M], E = t[(M + 1) % t.length], z = k(c), $ = k(E);
      if (z >= 0) {
        if (v.push(c), $ < 0) {
          const A = z / (z - $);
          v.push([c[0] + A * (E[0] - c[0]), c[1] + A * (E[1] - c[1])]);
        }
      } else if ($ >= 0) {
        const A = z / (z - $);
        v.push([c[0] + A * (E[0] - c[0]), c[1] + A * (E[1] - c[1])]);
      }
    }
    if (t = v, t.length < 3)
      return !1;
  }
  let u = 0;
  for (let y = 0; y < t.length; y++) {
    const I = t[y], _ = t[(y + 1) % t.length];
    u += I[0] * _[1] - _[0] * I[1];
  }
  return Math.abs(u) * 0.5 > d * d * 10;
}
function vt(e, s, w, g) {
  const l = s.length, r = /* @__PURE__ */ new Set();
  if (l < 2)
    return r;
  const n = new Float64Array(l * 6), h = new Float64Array(l * 4);
  let p = 0;
  s.forEach((a, o) => {
    const t = e[a[0]], u = e[a[1]], y = e[a[2]], I = qe(ge(u, t), ge(y, t)), _ = Math.hypot(I[0], I[1], I[2]);
    _ > 0 && (h[o * 4] = I[0] / _, h[o * 4 + 1] = I[1] / _, h[o * 4 + 2] = I[2] / _, h[o * 4 + 3] = le([h[o * 4], h[o * 4 + 1], h[o * 4 + 2]], t));
    for (let m = 0; m < 3; m++)
      n[o * 6 + m] = Math.min(t[m], u[m], y[m]) - g, n[o * 6 + 3 + m] = Math.max(t[m], u[m], y[m]) + g, p += n[o * 6 + 3 + m] - n[o * 6 + m];
  });
  const d = Math.max(p / (3 * l) * 2, g * 4, 1e-6), b = /* @__PURE__ */ new Map(), i = (a) => Math.floor(a / d);
  for (let a = 0; a < l; a++) {
    if (!h[a * 4] && !h[a * 4 + 1] && !h[a * 4 + 2])
      continue;
    const o = [0, 1, 2].map((u) => i(n[a * 6 + u])), t = [0, 1, 2].map((u) => i(n[a * 6 + 3 + u]));
    if (!((t[0] - o[0] + 1) * (t[1] - o[1] + 1) * (t[2] - o[2] + 1) > 4096))
      for (let u = o[0]; u <= t[0]; u++)
        for (let y = o[1]; y <= t[1]; y++)
          for (let I = o[2]; I <= t[2]; I++) {
            const _ = ve(u, y, I), m = b.get(_);
            m ? m.push(a) : b.set(_, [a]);
          }
  }
  const f = /* @__PURE__ */ new Set();
  for (const a of b.values())
    for (let o = 0; o < a.length; o++)
      for (let t = o + 1; t < a.length; t++) {
        const u = a[o], y = a[t], I = w[u], _ = w[y];
        if (I === _)
          continue;
        const m = I < _ ? `${I},${_}` : `${_},${I}`;
        if (f.has(m) || [0, 1, 2].some((E) => n[u * 6 + E] > n[y * 6 + 3 + E] || n[y * 6 + E] > n[u * 6 + 3 + E]))
          continue;
        const x = i(Math.max(n[u * 6], n[y * 6])), k = i(Math.max(n[u * 6 + 1], n[y * 6 + 1])), v = i(Math.max(n[u * 6 + 2], n[y * 6 + 2]));
        if (b.get(ve(x, k, v)) !== a)
          continue;
        const M = s[u], c = s[y];
        bt(e[M[0]], e[M[1]], e[M[2]], [h[u * 4], h[u * 4 + 1], h[u * 4 + 2]], h[u * 4 + 3], e[c[0]], e[c[1]], e[c[2]], [h[y * 4], h[y * 4 + 1], h[y * 4 + 2]], g) && (f.add(m), r.add(I), r.add(_));
      }
  return r;
}
function xt(e, s, w = {}) {
  if (e.length % 3 || s.length % 3 || e.length > Te * 3)
    throw new Error(je("The mesh has invalid or excessive triangle data."));
  const g = e.length / 3;
  for (let M = 0; M < s.length; M++)
    if (!Number.isInteger(s[M]) || s[M] < 0 || s[M] >= g)
      throw new Error(je("The mesh has invalid or excessive triangle data."));
  const l = [];
  for (let M = 0; M < s.length; M += 3) {
    const c = [];
    for (let E = 0; E < 3; E++)
      for (let z = 0; z < 3; z++)
        c.push(e[s[M + E] * 3 + z]);
    l.push({ c: "0", v: c });
  }
  const r = [1 / 0, 1 / 0, 1 / 0], n = [-1 / 0, -1 / 0, -1 / 0];
  for (let M = 0; M < e.length; M++)
    r[M % 3] = Math.min(r[M % 3], e[M]), n[M % 3] = Math.max(n[M % 3], e[M]);
  const h = Math.hypot(...n.map((M, c) => M - r[c])) || 1, p = w.weldMm ?? Math.min(1e-3, Math.max(1e-5, h * 2e-6)), d = /* @__PURE__ */ new Map(), b = { verts: [], faces: [] };
  for (const M of l) {
    const c = [0, 1, 2].map((E) => {
      const z = M.v.slice(E * 3, E * 3 + 3), $ = z.join();
      let A = d.get($);
      return A === void 0 && (A = b.verts.length, b.verts.push(z), d.set($, A)), A;
    });
    b.faces.push([c[0], c[1], c[2], "0"]);
  }
  const i = Fe(b), f = [], a = [], o = (M) => {
    M.count > 0 && f.push(M);
  };
  let t = Mt(l, p);
  o({ kind: "joined-corners", count: b.verts.length - t.verts.length });
  let u = l.length - t.faces.length;
  t = { verts: t.verts, faces: t.faces.filter((M) => {
    const [c, E, z] = [M[0], M[1], M[2]].map((j) => t.verts[j]), $ = Math.max(Math.hypot(...ge(c, E)), Math.hypot(...ge(E, z)), Math.hypot(...ge(z, c))), A = be(t.verts, M) > p * $ * 0.5;
    return A || u++, A;
  }) }, o({ kind: "degenerate", count: u });
  {
    const M = /* @__PURE__ */ new Map();
    t.faces.forEach(([$, A, j], P) => {
      const R = [$, A, j].sort((Q, U) => Q - U), C = $ === R[0] && A === R[1] || A === R[0] && j === R[1] || j === R[0] && $ === R[1], H = R.join(), K = M.get(H);
      K ? K.push({ i: P, even: C }) : M.set(H, [{ i: P, even: C }]);
    });
    const c = /* @__PURE__ */ new Set();
    let E = 0, z = 0;
    for (const $ of M.values()) {
      if ($.length < 2)
        continue;
      const A = $.filter((C) => C.even), j = $.filter((C) => !C.even), P = Math.min(A.length, j.length);
      for (let C = 0; C < P; C++)
        c.add(A[C].i), c.add(j[C].i);
      z += P;
      const R = A.length > j.length ? A.slice(P) : j.slice(P);
      for (const C of R.slice(1))
        c.add(C.i), E++;
    }
    c.size && (t = { verts: t.verts, faces: t.faces.filter(($, A) => !c.has(A)) }), o({ kind: "duplicate", count: E }), o({ kind: "inner-pair", count: z });
  }
  {
    const M = new Set(t.faces), c = Ve(t, Math.max(p * 10, h * 1e-6));
    o({ kind: "t-junction", count: t.faces.length - c.faces.filter((E) => M.has(E)).length }), t = c;
  }
  const y = mt(t.faces);
  t = { verts: t.verts, faces: y.faces }, o({ kind: "turned-triangles", count: y.turned, ...y.turned ? { at: ye(xe(t.verts, t.faces[y.faces.findIndex((M, c) => M !== y.input[c])])) } : {} }), y.oneSided && a.push({ kind: "one-sided", count: y.oneSided, ...y.oneSidedAt !== void 0 ? { at: ye(xe(t.verts, t.faces[y.oneSidedAt])) } : {} });
  {
    const M = /* @__PURE__ */ new Map();
    for (const [E, z, $] of t.faces)
      for (const [A, j] of [[E, z], [z, $], [$, E]])
        M.set(he(A, j), (M.get(he(A, j)) ?? 0) + 1);
    const c = [...M.values()].filter((E) => E > 2).length;
    c && (t = Ie(t), o({ kind: "touching-edge", count: c }));
  }
  const I = t.faces.reduce((M, c) => M + be(t.verts, c), 0), _ = /* @__PURE__ */ new Map();
  {
    const M = Math.max(p * 20, h * 1e-5), c = Qe(t, M), E = w.largestOpeningShare ?? 0.05, z = /* @__PURE__ */ new Set();
    c.caps.forEach(([A, j], P) => {
      const R = c.loops[P], C = c.faces.slice(A, j), H = C.reduce((D, S) => D + be(c.verts, S), 0), K = R.map((D) => c.verts[D]), Q = [0, 1, 2].map((D) => K.reduce((S, O) => S + O[D], 0) / K.length), U = [0, 0, 0];
      for (let D = 0; D < K.length; D++) {
        const S = K[D], O = K[(D + 1) % K.length];
        U[0] += (S[1] - O[1]) * (S[2] + O[2]), U[1] += (S[2] - O[2]) * (S[0] + O[0]), U[2] += (S[0] - O[0]) * (S[1] + O[1]);
      }
      const oe = Math.hypot(...U) || 1, ae = K.every((D) => Math.abs(le(ge(D, Q), U)) / oe < M * 5), Z = ye(Q);
      if (!ae && H > E * I) {
        for (let D = A; D < j; D++)
          z.add(D);
        a.push({ kind: "large-opening", count: 1, areaMm2: H, edges: R.length, at: Z });
        return;
      }
      const se = { kind: "closed-opening", count: 1, areaMm2: H, edges: R.length, flat: ae, at: Z };
      f.push(se);
      for (const D of C)
        _.set(D, se);
    }), c.skipped && a.push({ kind: "open-walk", count: c.skipped }), t = { verts: c.verts, faces: c.faces.filter((A, j) => !z.has(j)) };
    const $ = /* @__PURE__ */ new Map();
    for (const [A, j, P] of t.faces)
      for (const [R, C] of [[A, j], [j, P], [P, A]])
        $.set(he(R, C), ($.get(he(R, C)) ?? 0) + 1);
    if ([...$.values()].some((A) => A > 2)) {
      const A = t.faces, j = Ie(t);
      j.faces.forEach((P, R) => {
        const C = A[R], H = C && _.get(C);
        H && P !== C && _.set(P, H);
      }), t = j;
    }
  }
  {
    const M = Oe(t.faces), c = [], E = /* @__PURE__ */ new Set();
    let z = 0, $ = 0, A = 0, j;
    const P = (H) => {
      const K = /* @__PURE__ */ new Map();
      for (const Q of H) {
        const [U, oe, ae] = t.faces[Q];
        for (const [Z, se] of [[U, oe], [oe, ae], [ae, U]]) {
          const D = he(Z, se), S = Z < se ? 1 : 2, O = K.get(D) ?? 0;
          if (O & S)
            return !1;
          K.set(D, O | S);
        }
      }
      return [...K.values()].every((Q) => Q === 3);
    };
    for (const H of M) {
      const K = H.reduce((Z, se) => Z + be(t.verts, t.faces[se]), 0), Q = Math.abs(Ee(t.verts, H.map((Z) => t.faces[Z])));
      if (P(H) && Q > gt * K) {
        c.push(H);
        continue;
      }
      const U = H.filter((Z) => !_.has(t.faces[Z])), oe = U.reduce((Z, se) => Z + be(t.verts, t.faces[se]), 0);
      for (const Z of H) {
        const se = _.get(t.faces[Z]);
        if (se) {
          E.add(Z);
          const D = f.indexOf(se);
          D >= 0 && f.splice(D, 1);
        }
      }
      if (oe < pt * I) {
        z++, $ += oe, U.forEach((Z) => E.add(Z));
        continue;
      }
      const ae = /* @__PURE__ */ new Map();
      for (const Z of U) {
        const [se, D, S] = t.faces[Z];
        for (const [O, N] of [[se, D], [D, S], [S, se]])
          ae.set(he(O, N), (ae.get(he(O, N)) ?? 0) + 1);
      }
      A += [...ae.values()].filter((Z) => Z === 1).length, j ?? (j = ye(xe(t.verts, t.faces[U[0]])));
    }
    z && f.push({ kind: "loose-piece", count: z, areaMm2: $ });
    const R = [...t.faces];
    let C = 0;
    if (c.length) {
      const H = c.length > 1 && c.length <= 200 ? c.map((K) => new De({ verts: t.verts, faces: K.map((Q) => R[Q]) })) : void 0;
      c.forEach((K, Q) => {
        const U = [...new Set(K.flatMap((D) => [R[D][0], R[D][1], R[D][2]]))], oe = Math.max(1, Math.floor(U.length / 16)), ae = U.filter((D, S) => S % oe === 0).slice(0, 16).map((D) => t.verts[D]), Z = H ? H.filter((D, S) => S !== Q && ae.every((O) => Math.abs(D.winding(O)) > 0.5)).length : 0;
        if (Ee(t.verts, K.map((D) => R[D])) > 0 != (Z % 2 === 0)) {
          for (const D of K) {
            const [S, O, N, T] = R[D];
            R[D] = [S, N, O, T];
          }
          C++;
        }
      });
    }
    o({ kind: "turned-shell", count: C }), t = { verts: t.verts, faces: R.filter((H, K) => !E.has(K)) }, A && a.push({ kind: "still-open", count: A, ...j ? { at: j } : {} });
  }
  let m;
  {
    const M = Oe(t.faces), c = new Int32Array(t.faces.length);
    M.forEach((P, R) => P.forEach((C) => {
      c[C] = R;
    }));
    const E = yt(t.verts, t.faces), z = E.filter(([P, R]) => c[P] === c[R]), $ = E.filter(([P, R]) => c[P] !== c[R]), A = !a.some((P) => P.kind === "still-open" || P.kind === "one-sided" || P.kind === "large-opening" || P.kind === "open-walk"), j = M.length > 1 && A && !z.length && w.union ? vt(t.verts, t.faces, c, Math.max(p * 10, h * 1e-5)) : /* @__PURE__ */ new Set();
    if ($.length || j.size) {
      const P = /* @__PURE__ */ new Set([...$.flatMap(([K, Q]) => [c[K], c[Q]]), ...j]), R = A && !z.length ? w.union : void 0, C = M.map((K) => {
        const Q = K.map((U) => t.faces[U]);
        return { list: K, faces: Q, volume: Ee(t.verts, Q) };
      }), H = R?.(C.map(({ faces: K, volume: Q }) => {
        const U = /* @__PURE__ */ new Map(), oe = [], ae = [];
        for (const Z of K)
          for (let se = 0; se < 3; se++) {
            const D = Z[se];
            let S = U.get(D);
            S === void 0 && (S = U.size, U.set(D, S), oe.push(...t.verts[D])), ae.push(S);
          }
        return { positions: oe, indices: ae, inward: Q < 0 };
      }));
      H && H.indices.length ? (m = H, f.push({ kind: "merged-shells", count: P.size, volumeBeforeMm3: C.reduce((K, Q) => K + Q.volume, 0), volumeAfterMm3: H.volume })) : $.length && a.push({ kind: "overlapping-shells", count: new Set($.flatMap(([K, Q]) => [c[K], c[Q]])).size, at: ye(xe(t.verts, t.faces[$[0][0]])) });
    }
    z.length && a.push({ kind: "crosses-itself", count: z.length, at: ye(xe(t.verts, t.faces[z[0][0]])) });
  }
  let x;
  if (m)
    x = m;
  else {
    const M = /* @__PURE__ */ new Map(), c = [], E = [];
    for (const z of t.faces)
      for (let $ = 0; $ < 3; $++) {
        const A = z[$];
        let j = M.get(A);
        j === void 0 && (j = M.size, M.set(A, j), c.push(...t.verts[A])), E.push(j);
      }
    x = { positions: c, indices: E };
  }
  if (x.positions.length > Te * 3)
    return { version: _e, positions: Array.from(e), indices: Array.from(s), changes: [], refused: [{ kind: "too-large", count: 1 }], before: i, after: i, solid: !1 };
  f.sort((M, c) => Be.indexOf(M.kind) - Be.indexOf(c.kind));
  const k = { verts: Array.from({ length: x.positions.length / 3 }, (M, c) => x.positions.slice(c * 3, c * 3 + 3)), faces: Array.from({ length: x.indices.length / 3 }, (M, c) => [x.indices[c * 3], x.indices[c * 3 + 1], x.indices[c * 3 + 2], "0"]) }, v = Fe(k);
  return f.length ? { version: _e, positions: x.positions, indices: x.indices, changes: f, refused: a, before: i, after: v, solid: v.closed } : { version: _e, positions: Array.from(e), indices: Array.from(s), changes: f, refused: a, before: i, after: i, solid: i.closed };
}
var _t = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  repairMesh: xt
});
export {
  dt as S,
  St as a,
  It as b,
  Xe as c,
  _t as d,
  ze as m,
  ie as n,
  xt as r,
  Et as t,
  nt as w
};
