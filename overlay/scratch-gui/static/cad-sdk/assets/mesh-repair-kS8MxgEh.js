import { e as Ye, l as Je, f as Le, D as Ze, I as He, t as ze, g as Ie } from "./geometry.worker-C4Fc2KZ9.js";
function vt(e, t = 1) {
  const M = Le * t;
  return e.map(({ c: g, v: c, p: n }) => {
    const a = new Array(9);
    for (let d = 0; d < 3; d++)
      a[d * 3] = c[d * 3] * M, a[d * 3 + 1] = c[d * 3 + 2] * M, a[d * 3 + 2] = -c[d * 3 + 1] * M;
    return { c: g, v: a, p: n };
  });
}
function bt(e) {
  const t = [1 / 0, 1 / 0, 1 / 0], M = [-1 / 0, -1 / 0, -1 / 0];
  for (const { v: g } of e)
    for (let c = 0; c < 9; c++)
      t[c % 3] = Math.min(t[c % 3], g[c]), M[c % 3] = Math.max(M[c % 3], g[c]);
  return { min: t, max: M, size: M.map((g, c) => g - t[c]) };
}
function se(e) {
  const t = e[3] - e[0], M = e[4] - e[1], g = e[5] - e[2], c = e[6] - e[0], n = e[7] - e[1], a = e[8] - e[2], d = M * a - g * n, h = g * c - t * a, u = t * n - M * c, y = Math.hypot(d, h, u);
  return y === 0 ? null : [d / y, h / y, u / y, y / 2];
}
function et(e, t) {
  const M = /* @__PURE__ */ new Map(), g = [], c = [], n = (a, d, h) => {
    const u = Math.round(a / t), y = Math.round(d / t), s = Math.round(h / t);
    for (let o = -1; o <= 1; o++)
      for (let p = -1; p <= 1; p++)
        for (let k = -1; k <= 1; k++) {
          const O = M.get(`${u + o},${y + p},${s + k}`);
          if (O)
            for (const I of O) {
              const m = g[I];
              if (Math.abs(m[0] - a) <= t && Math.abs(m[1] - d) <= t && Math.abs(m[2] - h) <= t)
                return I;
            }
        }
    const r = g.length;
    g.push([a, d, h]);
    const f = `${u},${y},${s}`;
    let l = M.get(f);
    return l || M.set(f, l = []), l.push(r), r;
  };
  for (const a of e) {
    const d = n(a.v[0], a.v[1], a.v[2]), h = n(a.v[3], a.v[4], a.v[5]), u = n(a.v[6], a.v[7], a.v[8]);
    d === h || h === u || d === u || c.push([d, h, u, a.c]);
  }
  return { verts: g, faces: c };
}
const ae = (e, t) => e < t ? `${e},${t}` : `${t},${e}`;
function Ee(e) {
  const t = /* @__PURE__ */ new Map();
  for (const [M, g, c] of e)
    for (const [n, a] of [[M, g], [g, c], [c, M]])
      t.set(ae(n, a), (t.get(ae(n, a)) ?? 0) + 1);
  return t;
}
function De(e, t) {
  const { verts: M } = e;
  let g = e.faces;
  for (let c = 0; c < 8; c++) {
    const n = Ee(g), a = (l, o) => n.get(ae(l, o)) === 1, d = /* @__PURE__ */ new Set();
    for (const [l, o] of n)
      if (o === 1)
        for (const p of l.split(","))
          d.add(+p);
    const h = 2, u = /* @__PURE__ */ new Map();
    for (const l of d) {
      const o = M[l].map((k) => Math.floor(k / h)).join(",");
      let p = u.get(o);
      p || u.set(o, p = []), p.push(l);
    }
    const y = (l, o) => {
      const p = [0, 1, 2].map((I) => Math.floor((Math.min(l[I], o[I]) - t) / h)), k = [0, 1, 2].map((I) => Math.floor((Math.max(l[I], o[I]) + t) / h));
      if ((k[0] - p[0] + 1) * (k[1] - p[1] + 1) * (k[2] - p[2] + 1) > u.size)
        return d;
      const O = [];
      for (let I = p[0]; I <= k[0]; I++)
        for (let m = p[1]; m <= k[1]; m++)
          for (let x = p[2]; x <= k[2]; x++) {
            const E = u.get(`${I},${m},${x}`);
            E && O.push(...E);
          }
      return O;
    }, s = (l, o) => {
      const p = M[l], k = M[o], O = [k[0] - p[0], k[1] - p[1], k[2] - p[2]], I = O[0] * O[0] + O[1] * O[1] + O[2] * O[2], m = [];
      for (const x of y(p, k)) {
        if (x === l || x === o)
          continue;
        const E = M[x], b = [E[0] - p[0], E[1] - p[1], E[2] - p[2]], w = (b[0] * O[0] + b[1] * O[1] + b[2] * O[2]) / I;
        if (w <= 1e-6 || w >= 1 - 1e-6)
          continue;
        const i = [b[0] - w * O[0], b[1] - w * O[1], b[2] - w * O[2]];
        i[0] * i[0] + i[1] * i[1] + i[2] * i[2] < t * t && m.push([w, x]);
      }
      return m.sort((x, E) => x[0] - E[0]).map((x) => x[1]);
    };
    let r = 0;
    const f = [];
    for (const l of g) {
      const [o, p, k, O] = l;
      let I = null;
      for (const [i, A, $] of [[o, p, k], [p, k, o], [k, o, p]]) {
        if (!a(i, A))
          continue;
        const P = s(i, A);
        if (P.length) {
          I = [i, A, $, P];
          break;
        }
      }
      if (!I) {
        f.push(l);
        continue;
      }
      const [m, x, E, b] = I, w = [m, ...b, x];
      for (let i = 0; i + 1 < w.length; i++)
        f.push([w[i], w[i + 1], E, O]);
      r++;
    }
    if (g = f, !r)
      break;
  }
  return { verts: M, faces: g };
}
function be(e) {
  const { verts: t, faces: M } = e, g = /* @__PURE__ */ new Map(), c = (m, x) => M[m][x % 3];
  M.forEach((m, x) => {
    for (let E = 0; E < 3; E++) {
      const b = ae(c(x, E), c(x, E + 1)), w = { face: x, at: E, forward: c(x, E) < c(x, E + 1) }, i = g.get(b);
      i ? i.push(w) : g.set(b, [w]);
    }
  });
  const n = [...g.values()].filter((m) => m.length > 2 || m.length === 2 && m[0].forward === m[1].forward);
  if (!n.length)
    return e;
  const a = new Set(n.flatMap(([{ face: m, at: x }]) => [c(m, x), c(m, x + 1)])), d = Array.from({ length: M.length * 3 }, (m, x) => x), h = (m) => {
    for (; d[m] !== m; )
      m = d[m] = d[d[m]];
    return m;
  }, u = (m, x) => {
    d[h(m.face * 3 + m.at)] = h(x.face * 3 + (x.at + 1) % 3), d[h(m.face * 3 + (m.at + 1) % 3)] = h(x.face * 3 + x.at);
  }, y = [], s = (m, x) => [m[0] - x[0], m[1] - x[1], m[2] - x[2]], r = (m, x) => m[0] * x[0] + m[1] * x[1] + m[2] * x[2];
  for (const m of g.values()) {
    if (m.length === 2 && m[0].forward !== m[1].forward) {
      u(m[0], m[1]);
      continue;
    }
    if (m.length < 2)
      continue;
    const [x] = m, E = t[c(x.face, x.at)], b = s(t[c(x.face, x.at + 1)], E), w = r(b, b), i = m.map(({ face: P, at: _ }) => {
      const z = M[P], j = s(t[c(P, _ + 2)], E), C = r(j, b) / w, R = j.map((K, G) => K - C * b[G]), H = se([...t[z[0]], ...t[z[1]], ...t[z[2]]]) ?? [0, 0, 1, 0], F = Math.hypot(R[0], R[1], R[2]) || 1;
      return { d: R.map((K) => K / F), n: H };
    }), A = [];
    m.forEach((P, _) => {
      P.forward && m.forEach((z, j) => {
        if (z.forward)
          return;
        const C = Math.atan2(-r(i[j].d, i[_].n), r(i[j].d, i[_].d));
        A.push([C > 1e-6 ? C : C + 2 * Math.PI, _, j]);
      });
    });
    const $ = /* @__PURE__ */ new Set();
    for (const [, P, _] of A.sort((z, j) => z[0] - j[0]))
      $.has(P) || $.has(_) || ($.add(P), $.add(_), u(m[P], m[_]), y.push([m[P], m[_]]));
  }
  const f = [...t], l = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Set(), p = (m, x) => {
    if (!a.has(m))
      return m;
    const E = h(x);
    let b = l.get(E);
    return b === void 0 && (o.has(m) ? (b = f.length, f.push([...t[m]])) : (b = m, o.add(m)), l.set(E, b)), b;
  }, k = M.map(([m, x, E, b], w) => [p(m, w * 3), p(x, w * 3 + 1), p(E, w * 3 + 2), b]), O = /* @__PURE__ */ new Set(), I = /* @__PURE__ */ new Map();
  for (const [m, x] of y) {
    const E = k[m.face][m.at], b = k[m.face][(m.at + 1) % 3], w = ae(E, b);
    if (!O.has(w)) {
      O.add(w);
      continue;
    }
    const i = f.length;
    f.push(f[E].map((A, $) => (A + f[b][$]) / 2));
    for (const [A, $, P] of [[m.face, E, b], [x.face, b, E]]) {
      const _ = I.get(A) ?? [k[A]], z = _.findIndex((H) => [0, 1, 2].some((F) => H[F] === $ && H[(F + 1) % 3] === P));
      if (z < 0)
        continue;
      const j = _[z], C = [0, 1, 2].find((H) => j[H] === $ && j[(H + 1) % 3] === P), R = j[(C + 2) % 3];
      _.splice(z, 1, [$, i, R, j[3]], [i, P, R, j[3]]), I.set(A, _);
    }
  }
  return I.size ? { verts: f, faces: [...k.map((m, x) => I.get(x)?.[0] ?? m), ...[...I.values()].flatMap((m) => m.slice(1))] } : { verts: f, faces: k };
}
const tt = 30, Fe = [{ across: !0, rings: !0 }, { across: !1, rings: !0 }, { across: !0, rings: !1 }, { across: !1, rings: !1 }];
function nt({ verts: e, faces: t }, M) {
  const g = /* @__PURE__ */ new Map(), c = /* @__PURE__ */ new Map();
  t.forEach(([u, y, s], r) => {
    for (const [f, l] of [[u, y], [y, s], [s, u]]) {
      const o = ae(f, l);
      let p = g.get(o);
      p || g.set(o, p = [[], []]), p[f < l ? 0 : 1].push({ p: f, q: l, face: r });
    }
  });
  for (const [u, y] of g.values())
    for (const s of u.length > y.length ? u.slice(y.length) : y.slice(u.length)) {
      const r = c.get(s.p);
      r ? r.push(s) : c.set(s.p, [s]);
    }
  const n = (u, y) => {
    const s = c.get(y);
    if (!s?.length)
      return;
    let r = s.length - 1;
    if (M && u && s.length > 1) {
      const f = e[y], l = e[u.p].map((x, E) => x - f[E]), [o, p, k] = t[u.face], O = se([...e[o], ...e[p], ...e[k]]) ?? [0, 0, 1, 0], I = [O[1] * l[2] - O[2] * l[1], O[2] * l[0] - O[0] * l[2], O[0] * l[1] - O[1] * l[0]];
      let m = 1 / 0;
      s.forEach(({ q: x }, E) => {
        const b = e[x].map((A, $) => A - f[$]), w = Math.atan2(I[0] * b[0] + I[1] * b[1] + I[2] * b[2], l[0] * b[0] + l[1] * b[1] + l[2] * b[2]), i = w >= -1e-9 ? w : w + 2 * Math.PI;
        i < m && (m = i, r = E);
      });
    }
    return s.splice(r, 1)[0];
  }, a = [], d = [];
  let h = 0;
  for (const u of c.keys())
    for (; c.get(u).length; ) {
      const y = [u], s = [], r = /* @__PURE__ */ new Map([[u, 0]]);
      for (; ; ) {
        const f = n(s[s.length - 1], y[y.length - 1]);
        if (!f) {
          y.length > 1 && h++;
          break;
        }
        s.push(f);
        const l = r.get(f.q);
        if (l === void 0) {
          r.set(f.q, y.length), y.push(f.q);
          continue;
        }
        const o = y.splice(l + 1);
        a.push([f.q, ...o]), d.push(t[s[l].face][3]), s.length = l;
        for (const p of o)
          r.delete(p);
        if (y.length === 1)
          break;
      }
    }
  return { loops: a, colours: d, stray: h };
}
function st(e, t, M) {
  let g = 0;
  for (let c = 0; c < t.length; c++) {
    const n = t[c].map((d, h) => d - e[h]), a = t[(c + 1) % t.length].map((d, h) => d - e[h]);
    g += Math.atan2((n[1] * a[2] - n[2] * a[1]) * M[0] + (n[2] * a[0] - n[0] * a[2]) * M[1] + (n[0] * a[1] - n[1] * a[0]) * M[2], n[0] * a[0] + n[1] * a[1] + n[2] * a[2]);
  }
  return Math.abs(g) > Math.PI;
}
const Ve = 320;
function Se(e, t, M, g = !1) {
  const c = e.length;
  if (c < 3 || c > Ve)
    return null;
  const n = e.map((s) => t[s]), a = new Float64Array(c * c).fill(1 / 0), d = new Int16Array(c * c).fill(-1), h = (s, r) => r - s === 1 || s === 0 && r === c - 1 || !M(e[s], e[r]);
  for (let s = 0; s + 1 < c; s++)
    a[s * c + s + 1] = 0;
  for (let s = 2; s < c; s++)
    for (let r = 0; r + s < c; r++) {
      const f = r + s;
      if (h(r, f))
        for (let l = r + 1; l < f; l++) {
          const o = a[r * c + l] + a[l * c + f];
          if (!(o < a[r * c + f]))
            continue;
          const p = se([...n[r], ...n[l], ...n[f]])?.[3] ?? 0;
          p < 1e-9 && !g || o + p < a[r * c + f] && (a[r * c + f] = o + p, d[r * c + f] = l);
        }
    }
  if (!Number.isFinite(a[c - 1]))
    return null;
  const u = [], y = [[0, c - 1]];
  for (; y.length; ) {
    const [s, r] = y.pop();
    if (r - s < 2)
      continue;
    const f = d[s * c + r];
    u.push([s, f, r]), y.push([s, f], [f, r]);
  }
  return u;
}
function Be(e, t, M = Fe[0]) {
  const g = [], c = [...e.verts], n = [...e.faces], { loops: a, colours: d, stray: h } = nt({ verts: c, faces: n }, M.across), u = [], y = new Set(Ee(n).keys()), s = (p, k) => y.has(ae(p, k));
  let r = h;
  const f = (p, k) => {
    u.push([n.length, n.length + p.length]);
    for (const [O, I, m] of p) {
      n.push([O, I, m, k]);
      for (const [x, E] of [[O, I], [I, m], [m, O]])
        y.add(ae(x, E));
    }
  }, l = (p) => {
    const k = p.map((b) => c[b]), O = [0, 1, 2].map((b) => k.reduce((w, i) => w + i[b], 0) / k.length), I = [0, 0, 0];
    for (let b = 0; b < k.length; b++) {
      const w = k[b], i = k[(b + 1) % k.length];
      I[0] += (w[1] - i[1]) * (w[2] + i[2]), I[1] += (w[2] - i[2]) * (w[0] + i[0]), I[2] += (w[0] - i[0]) * (w[1] + i[1]);
    }
    const m = Math.hypot(I[0], I[1], I[2]), x = I.map((b) => b / (m || 1)), E = (b) => Math.abs((b[0] - O[0]) * x[0] + (b[1] - O[1]) * x[1] + (b[2] - O[2]) * x[2]);
    return { P: k, cen: O, len: m, u: x, off: E, flat: m > 0 && k.every((b) => E(b) < t) };
  }, o = /* @__PURE__ */ new Set();
  if (M.rings) {
    const p = a.map(l), k = a.map((I, m) => m).filter((I) => p[I].flat).sort((I, m) => p[I].len - p[m].len), O = /* @__PURE__ */ new Map();
    for (const I of k) {
      const m = p[I], x = k.find((E) => p[E].len > m.len && p[E].u.reduce((b, w, i) => b + w * m.u[i], 0) < -0.999 && m.P.every((b) => p[E].off(b) < t * 2) && st(m.P[0], p[E].P, p[E].u));
      if (x !== void 0) {
        const E = O.get(x);
        E ? E.push(I) : O.set(x, [I]), o.add(I);
      }
    }
    for (const [I, m] of O) {
      if (o.has(I)) {
        m.forEach((b) => o.delete(b));
        continue;
      }
      let x = a[I];
      for (const b of m) {
        let w = [0, 0], i = 1 / 0;
        x.forEach((_, z) => a[b].forEach((j, C) => {
          const R = Math.hypot(...c[_].map((H, F) => H - c[j][F]));
          R < i && (i = R, w = [z, C]);
        }));
        const [A, $] = w, P = a[b];
        x = [...x.slice(0, A + 1), ...P.slice($), ...P.slice(0, $ + 1), ...x.slice(A)];
      }
      const E = Pe(x.map((b) => c[b]), p[I].u);
      if (!E) {
        m.forEach((b) => o.delete(b));
        continue;
      }
      g.push(a[I]), f(E.map(([b, w, i]) => [x[b], x[i], x[w]]), d[I]), o.add(I);
    }
  }
  return a.forEach((p, k) => {
    if (o.has(k))
      return;
    const O = d[k];
    if (p.length < 3) {
      r++;
      return;
    }
    const { P: I, cen: m, len: x, u: E, off: b, flat: w } = l(p);
    if (w && I.every((_, z) => {
      const j = se([...m, ..._, ...I[(z + 1) % I.length]]);
      return !!j && j[0] * E[0] + j[1] * E[1] + j[2] * E[2] > 0.5;
    })) {
      const _ = c.length;
      c.push(m), g.push(p), f(p.map((z, j) => [_, p[(j + 1) % p.length], z]), O);
      return;
    }
    const A = x > 0 && I.every((_) => b(_) < t * 5) ? Pe(I, E) : null, P = A?.every(([_, z, j]) => [[_, z], [z, j], [j, _]].every(([C, R]) => Math.abs(C - R) === 1 || Math.abs(C - R) === p.length - 1 || !s(p[C], p[R]))) ? A : Se(p, c, s) ?? A ?? Se(p, c, () => !1) ?? Se(p, c, () => !1, !0);
    if (!P) {
      if (!(x > 0 && I.every((z, j) => {
        const C = se([...m, ...z, ...I[(j + 1) % I.length]]);
        return !!C && C[0] * E[0] + C[1] * E[1] + C[2] * E[2] > 0.05;
      }))) {
        r++;
        return;
      }
      const _ = c.length;
      c.push(m), g.push(p), f(p.map((z, j) => [_, p[(j + 1) % p.length], z]), O);
      return;
    }
    g.push(p), f(P.map(([_, z, j]) => [p[_], p[j], p[z]]), O);
  }), { verts: c, faces: n, capped: u.length, skipped: r, caps: u, loops: g };
}
const $e = /* @__PURE__ */ new WeakMap();
function pe(e) {
  let t = $e.get(e.faces);
  return t || $e.set(e.faces, t = new He(e)), t;
}
const he = (e, t) => pe(e).winding(t), ce = 0.1, we = 5e-3, ot = 0.05;
function qe(e, t, M) {
  let g = 0;
  for (const c of e) {
    const n = M[c];
    let a = 1 / 0;
    t.forEach((d, h) => {
      const u = M[d], y = M[t[(h + 1) % t.length]], s = y.map((l, o) => l - u[o]), r = s[0] * s[0] + s[1] * s[1] + s[2] * s[2], f = r ? Math.max(0, Math.min(1, ((n[0] - u[0]) * s[0] + (n[1] - u[1]) * s[1] + (n[2] - u[2]) * s[2]) / r)) : 0;
      a = Math.min(a, Math.hypot(...n.map((l, o) => l - u[o] - f * s[o])));
    }), g = Math.max(g, a);
  }
  return g;
}
function Ke(e, t, M, g) {
  return g.faces.length > 0 && e.every((c) => {
    const n = se(c);
    return !n || n[3] < 1e-6 ? !0 : [[1 / 3, 1 / 3, 1 / 3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6], [0.06, 0.47, 0.47], [0.47, 0.06, 0.47], [0.47, 0.47, 0.06]].every(([a, d, h]) => {
      const u = [0, 1, 2].map((y) => c[y] * a + c[y + 3] * d + c[y + 6] * h);
      return he(g, u.map((y, s) => y + n[s] * ce)) > 0.5 || pe({ verts: t, faces: M }).near(u, ce);
    });
  });
}
function rt(e, t, M, g, c) {
  const n = e.length;
  if (n < 4 || n > Ve || !g.faces.length)
    return null;
  const a = e.map((s) => t[s]), d = [0, 1, 2].map((s) => a.reduce((r, f) => r + f[s], 0) / n), h = [0, 0, 0];
  for (let s = 0; s < n; s++) {
    const r = a[s], f = a[(s + 1) % n];
    h[0] += (r[1] - f[1]) * (r[2] + f[2]), h[1] += (r[2] - f[2]) * (r[0] + f[0]), h[2] += (r[0] - f[0]) * (r[1] + f[1]);
  }
  const u = Math.hypot(h[0], h[1], h[2]);
  if (!u)
    return null;
  const y = Math.max(...a.map((s) => Math.hypot(...s.map((r, f) => r - d[f]))));
  for (let s = 0; s <= 20; s++)
    for (const r of s ? [1, -1] : [1]) {
      const f = d.map((o, p) => o + h[p] / u * r * s * 0.05 * y);
      if (he(g, f) < 0.5 || !Ke(a.map((o, p) => [...f, ...a[(p + 1) % n], ...o]), t, M, g))
        continue;
      const l = t.length;
      return t.push(f), e.map((o, p) => [l, e[(p + 1) % n], o, c]);
    }
  return null;
}
function at(e, t, M, g, c) {
  const n = e.length, a = [...t].reverse(), d = a.length, h = (p, k) => Math.hypot(...M[e[p % n]].map((O, I) => O - M[a[k % d]][I]));
  if (qe(e, t, M) > g || qe(t, e, M) > g)
    return null;
  let u = 0, y = 0, s = 1 / 0;
  for (let p = 0; p < n; p++)
    for (let k = 0; k < d; k++)
      h(p, k) < s && (s = h(p, k), u = p, y = k);
  const r = [];
  let f = 0, l = 0;
  for (; f < n || l < d; ) {
    const p = l >= d || f < n && h(u + f + 1, y + l) <= h(u + f, y + l + 1), k = e[(u + f) % n], O = a[(y + l) % d];
    p ? (r.push([e[(u + f + 1) % n], k, O, c]), f++) : (r.push([k, O, a[(y + l + 1) % d], c]), l++);
  }
  const o = r.filter(([p, k, O]) => p !== k && k !== O && p !== O);
  return o.length ? o : null;
}
const de = 2.5, Ue = 0.1, Ge = 0.2;
function ct(e, t, M, g) {
  const c = { dropped: 0, thickened: 0, areaMm2: 0, from: 1 / 0 }, { verts: n, caps: a, loops: d } = t, h = { count: 0, areaMm2: 0 };
  let { faces: u, skipped: y } = t;
  const s = u, r = e.faces, f = { verts: n, faces: r }, l = (v, ...S) => {
    const q = v.map(([V, B, X]) => ({ c: [0, 1, 2].map((ee) => (n[V][ee] + n[B][ee] + n[X][ee]) / 3), n: se([...n[V], ...n[B], ...n[X]]) })).flatMap(({ c: V, n: B }) => B ? [{ c: V, n: B }] : []).sort((V, B) => B.n[3] - V.n[3]), L = q.reduce((V, B) => V + B.n[3], 0);
    let T = 0, N = 0, D = !1;
    for (const { c: V, n: B } of q.slice(0, d.length > 200 ? 4 : 8)) {
      if (pe(f).near(V, ce))
        continue;
      const X = V.map((J, oe) => J + B[oe] * ce), ee = he(f, X);
      if (!(ee > 0.9)) {
        S.reduce((J, oe) => J + he({ verts: n, faces: oe }, X), ee) <= 0.5 && (D = !0);
        for (const J of Ze) {
          const oe = J[0] * B[0] + J[1] * B[1] + J[2] * B[2];
          if (oe < 0.15 || pe(f).ray(X, J, !0))
            continue;
          T++;
          const Q = pe(f).ray(V, J.map((ne) => -ne));
          (!Q || !Q.back && Q.far * oe > ce * 2) && N++;
        }
      }
    }
    const U = T > 0;
    return { shows: D || U, seen: U, founded: N <= 0.1 * T || L <= ot, area: L };
  };
  let o = 0;
  const p = (v) => {
    v.seen ? (h.count++, h.areaMm2 += v.area) : v.shows && (o += v.area);
  }, k = u.map((v, S) => S), O = (v) => {
    for (; k[v] !== v; )
      v = k[v] = k[k[v]];
    return v;
  }, I = /* @__PURE__ */ new Map();
  u.forEach((v, S) => {
    for (const [q, L] of [[v[0], v[1]], [v[1], v[2]], [v[2], v[0]]]) {
      const T = ae(q, L), N = I.get(T);
      N === void 0 ? I.set(T, S) : k[O(S)] = O(N);
    }
  });
  const m = /* @__PURE__ */ new Map();
  a.length && u.forEach(([v, S, q], L) => {
    const T = O(L), N = n[u[T][0]], [D, U, V] = [v, S, q].map((X) => n[X].map((ee, J) => ee - N[J])), B = m.get(T) ?? { volume: 0, area: 0 };
    B.volume += (D[0] * (U[1] * V[2] - U[2] * V[1]) - D[1] * (U[0] * V[2] - U[2] * V[0]) + D[2] * (U[0] * V[1] - U[1] * V[0])) / 6, B.area += se([...n[v], ...n[S], ...n[q]])?.[3] ?? 0, m.set(T, B);
  });
  const x = d.map((v) => {
    const S = [1 / 0, 1 / 0, 1 / 0], q = [-1 / 0, -1 / 0, -1 / 0];
    for (const L of v)
      for (let T = 0; T < 3; T++)
        S[T] = Math.min(S[T], n[L][T]), q[T] = Math.max(q[T], n[L][T]);
    return { min: S, max: q };
  }), E = (v, S) => {
    const q = d[v], L = q.length;
    if (d[S].length !== L)
      return;
    const [T, N] = [x[v], x[S]];
    if ([0, 1, 2].some((Q) => Math.abs(T.max[Q] - T.min[Q] - N.max[Q] + N.min[Q]) > 2 * de + 0.1) || [0, 1, 2].some((Q) => Math.abs(T.max[Q] - T.min[Q] - N.max[Q] + N.min[Q]) > 0.1) && [0, 1, 2].some((Q) => Math.abs(T.max[Q] - N.max[Q]) > de + 0.1 || Math.abs(T.min[Q] - N.min[Q]) > de + 0.1))
      return;
    const D = [...d[S]].reverse();
    let U;
    for (let Q = 0; Q < L; Q++) {
      const ne = q.map((fe, ke) => D[(ke + Q) % L]), ie = q.reduce((fe, ke, Qe) => fe + Math.hypot(...n[ke].map((We, Xe) => We - n[ne[Qe]][Xe])), 0) / L;
      (!U || ie < U.far) && (U = { b: ne, far: ie });
    }
    if (!U || U.far <= we)
      return;
    const { b: V, far: B } = U, X = [0, 1, 2].map((Q) => q.reduce((ne, ie, fe) => ne + n[V[fe]][Q] - n[ie][Q], 0) / L), ee = Math.max(0.02, 0.05 * B), J = q.every((Q, ne) => Math.hypot(...X.map((ie, fe) => n[V[ne]][fe] - n[Q][fe] - ie)) <= ee), oe = !J && B <= de && q.every((Q, ne) => Math.abs(Math.hypot(...n[Q].map((ie, fe) => ie - n[V[ne]][fe])) - B) <= Math.max(0.05, 0.15 * B));
    return J || oe ? U : void 0;
  }, b = a.map(([v, S]) => u.slice(v, S)), w = b.flat(), i = (v, S) => {
    const q = d[v].join();
    let L = g.get(q);
    return L || g.set(q, L = S()), L;
  }, A = a.map(([v], S) => {
    const { volume: q, area: L } = m.get(O(v));
    return Math.abs(q) < we * L ? void 0 : i(S, () => l(b[S], w));
  }), $ = new Set(b.flatMap((v, S) => {
    const q = v.map(([L, T, N]) => se([...n[L], ...n[T], ...n[N]])).filter((L) => !!L);
    return A[S] && (A[S].seen || M.has(S)) && q.some((L) => L[0] * q[0][0] + L[1] * q[0][1] + L[2] * q[0][2] < 0.999) ? [S] : [];
  })), P = /* @__PURE__ */ new Set(), _ = a.map(([v]) => O(v)), z = u.map((v, S) => O(S));
  for (let v = $.size > 0; v; ) {
    v = !1;
    const S = new Set([...$].map((T) => _[T])), q = [];
    u.forEach((T, N) => {
      N < r.length && !S.has(z[N]) && q.push(T);
    }), b.forEach((T, N) => {
      S.has(_[N]) || q.push(...T);
    });
    const L = { verts: n, faces: q };
    for (const T of [...$]) {
      const N = b[T].map((U) => [0, 1, 2].flatMap((V) => n[U[V]])), D = !M.has(T) && Ke(N, n, r, L) ? b[T] : rt(d[T], n, r, L, b[T][0][3]);
      D && (b[T] = D, A[T] = { shows: !1, seen: !1, founded: !0, area: 0 }, $.delete(T), P.add(T), v = !0);
    }
  }
  const j = b.flat();
  for (const v of $)
    A[v] = l(b[v], j);
  const C = A.map((v, S) => !v?.founded || M.has(S) && !P.has(S)), R = [], H = [], F = /* @__PURE__ */ new Map();
  a.forEach((v, S) => {
    if (C[S])
      R.push(S);
    else {
      H.push(b[S]);
      for (const q of b[S])
        F.set(q, S);
      p(A[S]);
    }
  });
  const K = /* @__PURE__ */ new Set(), G = /* @__PURE__ */ new Map(), te = (v) => {
    const S = n[v[0][0]];
    let q = 0, L = 0;
    for (const [T, N, D] of v) {
      const [U, V, B] = [T, N, D].map((X) => n[X].map((ee, J) => ee - S[J]));
      q += (U[0] * (V[1] * B[2] - V[2] * B[1]) - U[1] * (V[0] * B[2] - V[2] * B[0]) + U[2] * (V[0] * B[1] - V[1] * B[0])) / 6, L += se([...U, ...V, ...B])?.[3] ?? 0;
    }
    return Math.abs(q) < we * L;
  }, Z = (v, S, q, L = !1) => {
    if (_[v] !== _[S] || L && !te([...r.filter((N, D) => z[D] === _[v]), ...b.flatMap((N, D) => D !== v && D !== S && _[D] === _[v] ? N : []), ...q]))
      return !1;
    let T = G.get(_[v]);
    return T || G.set(_[v], T = { verts: n, faces: r.filter((N, D) => z[D] === _[v]) }), q.every(([N, D, U]) => pe(T).near([0, 1, 2].map((V) => (n[N][V] + n[D][V] + n[U][V]) / 3), ce));
  };
  let W = H.length;
  const Y = h.areaMm2;
  if (R.length) {
    const v = [], S = (N) => {
      const D = d[N], U = D.reduce((B, X, ee) => B + Math.hypot(...n[X].map((J, oe) => J - n[D[(ee + 1) % D.length]][oe])), 0);
      return b[N].reduce((B, [X, ee, J]) => B + (se([...n[X], ...n[ee], ...n[J]])?.[3] ?? 0), 0) < U / 2 * Ue;
    };
    for (const N of R)
      for (const D of R) {
        const U = D > N && !S(N) && !S(D) ? E(N, D) : void 0;
        U && v.push({ i: N, j: D, ...U });
      }
    const q = K, L = [];
    for (const N of R)
      if (!(q.has(N) || !A[N]))
        for (let D = 0; D < a.length; D++) {
          if (D === N || q.has(D) || !A[D] || [0, 1, 2].some((X) => Math.abs(x[N].min[X] - x[D].min[X]) > de || Math.abs(x[N].max[X] - x[D].max[X]) > de))
            continue;
          const U = at(d[N], d[D], n, de, s[a[N][0]][3]);
          if (!U || Z(N, D, U, !0))
            continue;
          const V = l(U, w, U);
          if (!V.founded)
            continue;
          const B = H.indexOf(b[D]);
          if (B >= 0) {
            H.splice(B, 1);
            const X = A[D];
            X.seen ? (h.count--, h.areaMm2 -= X.area) : X.shows && (o -= X.area);
          }
          q.add(N), q.add(D), L.push(...U), p(V);
          break;
        }
    const T = [...r, ...H.flat(), ...L];
    for (const { i: N, j: D, b: U } of v.sort((V, B) => V.far - B.far)) {
      if (q.has(N) || q.has(D))
        continue;
      const V = d[N], B = V.length, X = s[a[N][0]][3], ee = V.flatMap((oe, Q) => {
        const ne = (Q + 1) % B;
        return [[V[ne], oe, U[Q], X], [V[ne], U[Q], U[ne], X]];
      });
      if (ee.some(([oe, Q, ne]) => oe === Q || Q === ne || oe === ne) || Z(N, D, ee))
        continue;
      const J = l(ee, w, ee);
      J.founded && (q.add(N), q.add(D), T.push(...ee), p(J), W++);
    }
    y += R.filter((N) => !q.has(N)).length, u = T;
  } else
    u = [...r, ...H.flat()];
  if (R.length) {
    const v = /* @__PURE__ */ new Map();
    for (const S of R)
      if (!K.has(S) && !A[S]) {
        const q = O(a[S][0]), L = v.get(q);
        L ? L.push(S) : v.set(q, [S]);
      }
    if (v.size) {
      const S = ft(n, u, r.length, O, v);
      u = S.faces, c.dropped = S.dropped, c.thickened = S.thickened, c.areaMm2 = S.areaMm2, c.from = S.from, y -= [...v.values()].reduce((q, L) => q + L.length, 0);
    }
  }
  return { verts: n, faces: u, capped: W, skipped: y, visible: h, capsMm2: Y, unseenMm2: o, sheets: c, capOf: F, covers: R.some((v) => !!A[v] && !K.has(v)) };
}
function ft(e, t, M, g, c) {
  const n = /* @__PURE__ */ new Map(), a = [];
  t.forEach((r, f) => {
    const l = f < M ? g(f) : -1;
    if (c.has(l)) {
      const o = n.get(l);
      o ? o.push(r) : n.set(l, [r]);
    } else
      a.push(r);
  });
  const d = { verts: e, faces: a }, h = [...a];
  let u = 0, y = 0, s = 0;
  for (const r of n.values()) {
    const f = r.map(([E, b, w]) => ({ c: [0, 1, 2].map((i) => (e[E][i] + e[b][i] + e[w][i]) / 3), n: se([...e[E], ...e[b], ...e[w]]) })).flatMap(({ c: E, n: b }) => b ? [{ c: E, n: b }] : []).sort((E, b) => b.n[3] - E.n[3]), l = f.reduce((E, b) => E + b.n[3], 0), o = Ee(r), p = [...o].filter(([, E]) => E === 1).reduce((E, [b]) => {
      const [w, i] = b.split(",").map(Number);
      return E + Math.hypot(...e[w].map((A, $) => A - e[i][$]));
    }, 0);
    if (!f.length || l < p / 2 * Ue) {
      u++;
      continue;
    }
    const k = f.slice(0, 8).map(({ c: E, n: b }) => ({ near: pe(d).near(E, ce), front: he(d, E.map((w, i) => w + b[i] * ce)), back: he(d, E.map((w, i) => w - b[i] * ce)) }));
    if (k.every((E) => E.near || E.front > 0.5 && E.back > 0.5)) {
      u++;
      continue;
    }
    const O = f[0].n, I = k.reduce((E, b) => E + b.front - b.back, 0) > 0.5 * k.length ? 1 : -1, m = /* @__PURE__ */ new Map(), x = (E) => {
      let b = m.get(E);
      return b === void 0 && (b = e.length, e.push(e[E].map((w, i) => w + I * O[i] * Ge)), m.set(E, b)), b;
    };
    for (const [E, b, w, i] of r) {
      const A = [x(E), x(w), x(b), i];
      I < 0 ? h.push([E, b, w, i], A) : h.push([E, w, b, i], [A[0], A[2], A[1], i]);
    }
    for (const [E, b, w, i] of r)
      for (const [A, $] of [[E, b], [b, w], [w, E]])
        if (o.get(ae(A, $)) === 1) {
          const [P, _] = [x(A), x($)];
          I < 0 ? h.push([$, A, P, i], [$, P, _, i]) : h.push([A, $, _, i], [A, _, P, i]);
        }
    y++, s += l;
  }
  return { faces: h, dropped: u, thickened: y, areaMm2: s, from: a.length };
}
function Pe(e, t) {
  const M = Math.abs(t[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  let g = [t[1] * M[2] - t[2] * M[1], t[2] * M[0] - t[0] * M[2], t[0] * M[1] - t[1] * M[0]];
  const c = Math.hypot(g[0], g[1], g[2]);
  g = g.map((s) => s / c);
  const n = [t[1] * g[2] - t[2] * g[1], t[2] * g[0] - t[0] * g[2], t[0] * g[1] - t[1] * g[0]], a = e.map((s) => [s[0] * g[0] + s[1] * g[1] + s[2] * g[2], s[0] * n[0] + s[1] * n[1] + s[2] * n[2]]), d = (s, r, f) => (r[0] - s[0]) * (f[1] - s[1]) - (r[1] - s[1]) * (f[0] - s[0]), h = a.map((s, r) => r), u = [];
  let y = h.length * h.length;
  for (; h.length > 3 && y-- > 0; ) {
    let s = !1;
    for (let r = 0; r < h.length; r++) {
      const f = h[(r + h.length - 1) % h.length], l = h[r], o = h[(r + 1) % h.length], [p, k, O] = [a[f], a[l], a[o]];
      if (d(p, k, O) <= 1e-12)
        continue;
      const I = (x, E) => x[0] === E[0] && x[1] === E[1];
      if (!h.some((x) => {
        if (x === f || x === l || x === o)
          return !1;
        const E = a[x];
        return I(E, p) || I(E, k) || I(E, O) ? !1 : d(p, k, E) >= 0 && d(k, O, E) >= 0 && d(O, p, E) >= 0;
      })) {
        u.push([f, l, o]), h.splice(r, 1), s = !0;
        break;
      }
    }
    if (!s)
      return null;
  }
  if (h.length === 3) {
    if (d(a[h[0]], a[h[1]], a[h[2]]) <= 1e-12)
      return null;
    u.push([h[0], h[1], h[2]]);
  }
  return u.length === e.length - 2 ? u : null;
}
function it(e, t) {
  if (!lt(e))
    return 0;
  const { min: M, max: g } = Ae(e), c = (g[0] - M[0]) * (g[1] - M[1]) * (g[2] - M[2]), n = 4e3;
  let a = 0;
  for (let d = 1; d <= n; d++) {
    const h = he(e, [0.8191725133961645, 0.6710436067037893, 0.5497004779019703].map((u, y) => M[y] + (0.5 + d * u) % 1 * (g[y] - M[y])));
    h > 1.5 && (a += Math.round(h) - 1);
  }
  return t > 0 ? a / n * c / t : 0;
}
function lt(e) {
  const t = e.faces.map(([d, h, u]) => se([...e.verts[d], ...e.verts[h], ...e.verts[u]])), M = t.reduce((d, h) => d + (h ? h[3] : 0), 0);
  if (!M)
    return 0;
  const g = 120;
  let c = 0, n = M / g / 2, a = 0;
  return e.faces.forEach(([d, h, u], y) => {
    const s = t[y];
    if (!s || (c += s[3], c < n))
      return;
    const r = Math.floor((c - n) / (M / g)) + 1;
    n += r * M / g;
    const f = [0, 1, 2].map((l) => (e.verts[d][l] + e.verts[h][l] + e.verts[u][l]) / 3 - s[l] * ce);
    he(e, f) > 1.5 && (a += r);
  }), a / g;
}
function Ae({ verts: e, faces: t }) {
  const M = [1 / 0, 1 / 0, 1 / 0], g = [-1 / 0, -1 / 0, -1 / 0];
  for (const c of t)
    for (let n = 0; n < 3; n++)
      for (let a = 0; a < 3; a++) {
        const d = e[c[n]][a];
        M[a] = Math.min(M[a], d), g[a] = Math.max(g[a], d);
      }
  return { min: M, max: g };
}
const ut = 2e-3;
function je({ faces: e }) {
  const t = /* @__PURE__ */ new Map();
  for (const [M, g, c] of e)
    for (const [n, a] of [[M, g], [g, c], [c, M]]) {
      const d = ae(n, a), h = t.get(d) ?? 0, u = n < a ? 1 : 2;
      if (h & u)
        return !1;
      t.set(d, h | u);
    }
  return [...t.values()].every((M) => M === 3);
}
function _e({ verts: e, faces: t }) {
  const M = Ee(t), g = /* @__PURE__ */ new Map();
  for (const [s, r, f] of t)
    for (const [l, o] of [[s, r], [r, f], [f, s]])
      g.set(`${l},${o}`, (g.get(`${l},${o}`) ?? 0) + 1);
  let c = 0, n = 0, a = 0;
  for (const s of M.values())
    s === 1 ? c++ : s > 2 && n++;
  for (const s of g.values())
    s > 1 && a++;
  const d = [1 / 0, 1 / 0, 1 / 0], h = [-1 / 0, -1 / 0, -1 / 0];
  for (const s of e)
    for (let r = 0; r < 3; r++)
      d[r] = Math.min(d[r], s[r]), h[r] = Math.max(h[r], s[r]);
  let u = 0, y = 0;
  for (const [s, r, f] of t) {
    const [l, o, p] = [e[s], e[r], e[f]];
    y += se([...l, ...o, ...p])?.[3] ?? 0, u += (l[0] * (o[1] * p[2] - o[2] * p[1]) - l[1] * (o[0] * p[2] - o[2] * p[0]) + l[2] * (o[0] * p[1] - o[1] * p[0])) / 6;
  }
  return {
    volume: u,
    triangles: t.length,
    vertices: e.length,
    edges: M.size,
    boundaryEdges: c,
    nonManifoldEdges: n,
    inconsistentlyOrientedEdges: a,
    watertight: c === 0 && n === 0 && a === 0 && u > we * y,
    sizeMm: h.map((s, r) => +(s - d[r]).toFixed(2))
  };
}
function xt(e, { names: t = /* @__PURE__ */ new Map(), base: M = "model", weldMm: g = 0.015, repair: c = !0, placements: n, shift: a = [0, 0, 0] } = {}) {
  const d = /* @__PURE__ */ new Map(), h = /* @__PURE__ */ new Map();
  for (const u of e) {
    let y = d.get(u.p);
    y || d.set(u.p, y = []), y.push(u);
  }
  return [...d].map(([u, y]) => {
    const s = n?.get(u), r = s && `${t.get(u)?.toLowerCase()} ${s.colour}`, f = r === void 0 ? void 0 : h.get(r);
    if (f && f.triangles === y.length) {
      const i = Ye(f.matrix, s.matrix);
      if (i) {
        const A = Le, P = { verts: f.shell.mesh.verts.map((_) => {
          const z = (_[0] - a[0]) / A, j = -(_[2] - a[2]) / A, C = (_[1] - a[1]) / A, [R, H, F] = [0, 4, 8].map((K) => i[K] * z + i[K + 1] * j + i[K + 2] * C + i[K + 3]);
          return [R * A + a[0], F * A + a[1], -H * A + a[2]];
        }), faces: f.shell.mesh.faces };
        return { ...f.shell, mesh: P, instance: u, report: _e(P) };
      }
    }
    let l = et(y, g), o = { capped: 0, leftOpen: 0 }, p = { count: 0, areaMm2: 0 }, k, O;
    if (c) {
      const i = be(De(l, 5e-3)), A = Ae(i);
      let $, P = !1, _ = !1;
      const z = /* @__PURE__ */ new Set(), j = /* @__PURE__ */ new Map();
      for (const C of Fe) {
        const R = Be(i, 0.02, C), H = /* @__PURE__ */ new Set(), F = R.loops.map((K) => K.join()).join(";") + R.skipped;
        if (!z.has(F)) {
          z.add(F);
          for (let K = 0; K < 5; K++) {
            const G = ct(i, { ...R, verts: [...R.verts] }, H, j), te = be({ verts: G.verts, faces: G.faces });
            if (!je(te)) {
              G.covers && (P = !0), _ = G.skipped > tt;
              break;
            }
            const Z = Ae(te), W = 0.02 + (G.sheets.thickened ? Ge : 0), Y = [0, 1, 2].some((S) => A.min[S] - Z.min[S] > W || Z.max[S] - A.max[S] > W || Z.min[S] - A.min[S] > 0.02 || A.max[S] - Z.max[S] > 0.02), v = Je(i, te, G.sheets.from);
            if (Y || v.shape > ut) {
              P = !0;
              const S = H.size;
              for (const q of v.covering) {
                const L = G.capOf.get(G.faces[q]);
                L !== void 0 && H.add(L);
              }
              if (H.size > S)
                continue;
              break;
            }
            (!$ || v.shape + v.unfinished < $.look.shape + $.look.unfinished) && ($ = { mesh: te, settled: G, look: v });
            break;
          }
          if (_ || $ && !$.look.shape && !$.look.unfinished)
            break;
        }
      }
      if ($) {
        const { settled: C, look: R } = $;
        l = $.mesh, o = { capped: C.capped, leftOpen: 0 }, p = C.visible, O = { look: R, unseenMm2: C.unseenMm2, sheets: C.sheets };
      } else
        l = i, je(i) || (k = P ? "opening" : "unclosed");
    }
    let I = _e(l), m = !1;
    I.boundaryEdges === 0 && I.nonManifoldEdges === 0 && I.inconsistentlyOrientedEdges === 0 && I.volume < 0 && (l = { verts: l.verts, faces: l.faces.map(([i, A, $, P]) => [i, $, A, P]) }, I = _e(l), m = !0);
    const x = I.watertight ? it(l, I.volume) : 0, E = /* @__PURE__ */ new Map();
    for (const [i, A, $, P] of l.faces) {
      const _ = se([...l.verts[i], ...l.verts[A], ...l.verts[$]]);
      E.set(P, (E.get(P) ?? 0) + (_ ? _[3] : 0));
    }
    const b = [...E].sort((i, A) => A[1] - i[1])[0]?.[0] ?? "16", w = { mesh: l, holes: o, visible: p, doubled: x, ...O ? { repair: O } : {}, ...k && !I.watertight ? { reason: k } : {}, colour: b, instance: u, name: t.get(u) ?? M, report: I, turned: m };
    return r !== void 0 && !f && h.set(r, { shell: w, matrix: s.matrix, triangles: y.length }), w;
  });
}
const Re = 25e4, Ce = ["joined-corners", "degenerate", "duplicate", "inner-pair", "t-junction", "touching-edge", "turned-triangles", "closed-opening", "loose-piece", "turned-shell", "merged-shells"], ht = 5e-3, dt = 5e-3, re = (e, t) => e < t ? `${e},${t}` : `${t},${e}`, Me = (e, [t, M, g]) => se([...e[t], ...e[M], ...e[g]])?.[3] ?? 0;
function ve(e, t) {
  let M = 0;
  for (const [g, c, n] of t) {
    const a = e[g], d = e[c], h = e[n];
    M += a[0] * (d[1] * h[2] - d[2] * h[1]) - a[1] * (d[0] * h[2] - d[2] * h[0]) + a[2] * (d[0] * h[1] - d[1] * h[0]);
  }
  return M / 6;
}
function Ne(e) {
  const t = /* @__PURE__ */ new Map();
  let M = 0, g = 0;
  for (const u of e.faces) {
    const [y, s, r] = u;
    if (y === s || s === r || r === y) {
      M++;
      continue;
    }
    const f = Me(e.verts, u);
    g += f, f <= 0 && M++;
    for (const [l, o] of [[y, s], [s, r], [r, y]]) {
      const p = re(l, o), k = t.get(p) ?? [0, 0];
      k[l < o ? 0 : 1]++, t.set(p, k);
    }
  }
  let c = 0, n = 0, a = 0;
  for (const [u, y] of t.values())
    u + y === 1 ? c++ : u + y > 2 ? n++ : u !== 1 && a++;
  const d = ve(e.verts, e.faces), h = new Set(e.faces.flatMap((u) => [u[0], u[1], u[2]]));
  return {
    triangles: e.faces.length,
    vertices: h.size,
    shells: Oe(e.faces).length,
    openEdges: c,
    nonManifoldEdges: n,
    flippedEdges: a,
    degenerateTriangles: M,
    closed: !c && !n && !a && !M && d > 0,
    volumeMm3: d,
    areaMm2: g
  };
}
function Oe(e) {
  const t = e.map((n, a) => a), M = (n) => {
    for (; t[n] !== n; )
      n = t[n] = t[t[n]];
    return n;
  }, g = /* @__PURE__ */ new Map();
  e.forEach(([n, a, d], h) => {
    for (const [u, y] of [[n, a], [a, d], [d, n]]) {
      const s = re(u, y), r = g.get(s);
      r === void 0 ? g.set(s, h) : t[M(h)] = M(r);
    }
  });
  const c = /* @__PURE__ */ new Map();
  return e.forEach((n, a) => {
    const d = M(a), h = c.get(d);
    h ? h.push(a) : c.set(d, [a]);
  }), [...c.values()];
}
const ye = (e, t) => [0, 1, 2].map((M) => (e[t[0]][M] + e[t[1]][M] + e[t[2]][M]) / 3), ge = (e) => e.map((t) => Math.round(t * 1e3) / 1e3);
function pt(e) {
  const t = /* @__PURE__ */ new Map();
  e.forEach(([h, u, y], s) => {
    for (const [r, f] of [[h, u], [u, y], [y, h]]) {
      const l = re(r, f), o = t.get(l);
      o ? o.push(s) : t.set(l, [s]);
    }
  });
  const M = (h, u, y) => [0, 1, 2].some((s) => h[s] === u && h[(s + 1) % 3] === y), g = new Int8Array(e.length).fill(-1), c = [...e];
  let n = 0, a = 0, d;
  for (let h = 0; h < e.length; h++) {
    if (g[h] >= 0)
      continue;
    const u = [h];
    g[h] = 0;
    let y = !1;
    for (let f = 0; f < u.length; f++) {
      const l = u[f], [o, p, k] = e[l];
      for (const [O, I] of [[o, p], [p, k], [k, o]]) {
        const m = t.get(re(O, I));
        if (m.length !== 2)
          continue;
        const x = m[0] === l ? m[1] : m[0], E = M(e[x], O, I), b = g[l] ^ (E ? 1 : 0);
        g[x] < 0 ? (g[x] = b, u.push(x)) : g[x] !== b && (y = !0);
      }
    }
    if (y) {
      a++, d ?? (d = u[0]);
      for (const f of u)
        g[f] = 0;
      continue;
    }
    const s = u.filter((f) => g[f] === 1).length, r = s * 2 > u.length;
    for (const f of u)
      if (g[f] === 1 !== r) {
        const [o, p, k, O] = e[f];
        c[f] = [o, k, p, O], n++;
      }
  }
  return { input: e, faces: c, turned: n, oneSided: a, ...d !== void 0 ? { oneSidedAt: d } : {} };
}
const xe = (e, t, M) => (Math.imul(e | 0, 73856093) ^ Math.imul(t | 0, 19349663) ^ Math.imul(M | 0, 83492791)) >>> 0;
function gt(e, t) {
  const M = /* @__PURE__ */ new Map(), g = [], c = [], n = (a, d, h) => {
    const u = Math.round(a / t), y = Math.round(d / t), s = Math.round(h / t);
    for (let o = -1; o <= 1; o++)
      for (let p = -1; p <= 1; p++)
        for (let k = -1; k <= 1; k++) {
          const O = M.get(xe(u + o, y + p, s + k));
          if (O)
            for (const I of O) {
              const m = g[I];
              if (Math.abs(m[0] - a) <= t && Math.abs(m[1] - d) <= t && Math.abs(m[2] - h) <= t)
                return I;
            }
        }
    const r = g.length, f = xe(u, y, s);
    g.push([a, d, h]);
    const l = M.get(f);
    return l ? l.push(r) : M.set(f, [r]), r;
  };
  for (const { v: a } of e) {
    const d = n(a[0], a[1], a[2]), h = n(a[3], a[4], a[5]), u = n(a[6], a[7], a[8]);
    d !== h && h !== u && d !== u && c.push([d, h, u, "0"]);
  }
  return { verts: g, faces: c };
}
function mt(e, t, M = 2e3) {
  const g = t.length;
  if (g < 2)
    return [];
  const c = new Float64Array(g * 6);
  let n = 0;
  t.forEach((y, s) => {
    for (let r = 0; r < 3; r++) {
      const f = e[y[0]][r], l = e[y[1]][r], o = e[y[2]][r];
      c[s * 6 + r] = Math.min(f, l, o), c[s * 6 + 3 + r] = Math.max(f, l, o), n += c[s * 6 + 3 + r] - c[s * 6 + r];
    }
  });
  const a = Math.max(n / (3 * g) * 2, 1e-6), d = /* @__PURE__ */ new Map(), h = [], u = (y) => Math.floor(y / a);
  for (let y = 0; y < g; y++) {
    const s = [0, 1, 2].map((f) => u(c[y * 6 + f])), r = [0, 1, 2].map((f) => u(c[y * 6 + 3 + f]));
    if (!((r[0] - s[0] + 1) * (r[1] - s[1] + 1) * (r[2] - s[2] + 1) > 4096))
      for (let f = s[0]; f <= r[0]; f++)
        for (let l = s[1]; l <= r[1]; l++)
          for (let o = s[2]; o <= r[2]; o++) {
            const p = xe(f, l, o), k = d.get(p);
            k ? k.push(y) : d.set(p, [y]);
          }
  }
  for (const y of d.values())
    for (let s = 0; s < y.length; s++)
      for (let r = s + 1; r < y.length; r++) {
        const f = y[s], l = y[r];
        if (f === l || [0, 1, 2].some((m) => c[f * 6 + m] > c[l * 6 + 3 + m] || c[l * 6 + m] > c[f * 6 + 3 + m]))
          continue;
        const o = u(Math.max(c[f * 6], c[l * 6])), p = u(Math.max(c[f * 6 + 1], c[l * 6 + 1])), k = u(Math.max(c[f * 6 + 2], c[l * 6 + 2]));
        if (d.get(xe(o, p, k)) !== y)
          continue;
        const O = t[f], I = t[l];
        if (![0, 1, 2].some((m) => I[0] === O[m] || I[1] === O[m] || I[2] === O[m]) && Mt(e[O[0]], e[O[1]], e[O[2]], e[I[0]], e[I[1]], e[I[2]]) && (h.push(f < l ? [f, l] : [l, f]), h.length >= M))
          return h;
      }
  return [...new Map(h.map((y) => [y[0] * g + y[1], y])).values()];
}
const ue = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], le = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Te = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
function me(e, t, M, g, c) {
  const n = ue(t, e), a = ue(g, M), d = ue(c, M), h = Te(n, d), u = le(a, h), y = Math.sqrt(le(a, a) * le(d, d) * le(n, n));
  if (Math.abs(u) <= 1e-9 * y)
    return !1;
  const s = ue(e, M), r = le(s, h) / u;
  if (r <= 1e-7 || r >= 1 - 1e-7)
    return !1;
  const f = Te(s, a), l = le(n, f) / u;
  if (l <= 1e-7 || r + l >= 1 - 1e-7)
    return !1;
  const o = le(d, f) / u;
  return o > 1e-7 && o < 1 - 1e-7;
}
function Mt(e, t, M, g, c, n) {
  return me(e, t, g, c, n) || me(t, M, g, c, n) || me(M, e, g, c, n) || me(g, c, e, t, M) || me(c, n, e, t, M) || me(n, g, e, t, M);
}
function yt(e, t, M = {}) {
  if (e.length % 3 || t.length % 3 || e.length > Re * 3)
    throw new Error(ze("The mesh has invalid or excessive triangle data."));
  const g = e.length / 3;
  for (let w = 0; w < t.length; w++)
    if (!Number.isInteger(t[w]) || t[w] < 0 || t[w] >= g)
      throw new Error(ze("The mesh has invalid or excessive triangle data."));
  const c = [];
  for (let w = 0; w < t.length; w += 3) {
    const i = [];
    for (let A = 0; A < 3; A++)
      for (let $ = 0; $ < 3; $++)
        i.push(e[t[w + A] * 3 + $]);
    c.push({ c: "0", v: i });
  }
  const n = [1 / 0, 1 / 0, 1 / 0], a = [-1 / 0, -1 / 0, -1 / 0];
  for (let w = 0; w < e.length; w++)
    n[w % 3] = Math.min(n[w % 3], e[w]), a[w % 3] = Math.max(a[w % 3], e[w]);
  const d = Math.hypot(...a.map((w, i) => w - n[i])) || 1, h = M.weldMm ?? Math.min(1e-3, Math.max(1e-5, d * 2e-6)), u = /* @__PURE__ */ new Map(), y = { verts: [], faces: [] };
  for (const w of c) {
    const i = [0, 1, 2].map((A) => {
      const $ = w.v.slice(A * 3, A * 3 + 3), P = $.join();
      let _ = u.get(P);
      return _ === void 0 && (_ = y.verts.length, y.verts.push($), u.set(P, _)), _;
    });
    y.faces.push([i[0], i[1], i[2], "0"]);
  }
  const s = Ne(y), r = [], f = [], l = (w) => {
    w.count > 0 && r.push(w);
  };
  let o = gt(c, h);
  l({ kind: "joined-corners", count: y.verts.length - o.verts.length });
  let p = c.length - o.faces.length;
  o = { verts: o.verts, faces: o.faces.filter((w) => {
    const [i, A, $] = [w[0], w[1], w[2]].map((z) => o.verts[z]), P = Math.max(Math.hypot(...ue(i, A)), Math.hypot(...ue(A, $)), Math.hypot(...ue($, i))), _ = Me(o.verts, w) > h * P * 0.5;
    return _ || p++, _;
  }) }, l({ kind: "degenerate", count: p });
  {
    const w = /* @__PURE__ */ new Map();
    o.faces.forEach(([P, _, z], j) => {
      const C = [P, _, z].sort((K, G) => K - G), R = P === C[0] && _ === C[1] || _ === C[0] && z === C[1] || z === C[0] && P === C[1], H = C.join(), F = w.get(H);
      F ? F.push({ i: j, even: R }) : w.set(H, [{ i: j, even: R }]);
    });
    const i = /* @__PURE__ */ new Set();
    let A = 0, $ = 0;
    for (const P of w.values()) {
      if (P.length < 2)
        continue;
      const _ = P.filter((R) => R.even), z = P.filter((R) => !R.even), j = Math.min(_.length, z.length);
      for (let R = 0; R < j; R++)
        i.add(_[R].i), i.add(z[R].i);
      $ += j;
      const C = _.length > z.length ? _.slice(j) : z.slice(j);
      for (const R of C.slice(1))
        i.add(R.i), A++;
    }
    i.size && (o = { verts: o.verts, faces: o.faces.filter((P, _) => !i.has(_)) }), l({ kind: "duplicate", count: A }), l({ kind: "inner-pair", count: $ });
  }
  {
    const w = new Set(o.faces), i = De(o, Math.max(h * 10, d * 1e-6));
    l({ kind: "t-junction", count: o.faces.length - i.faces.filter((A) => w.has(A)).length }), o = i;
  }
  const k = pt(o.faces);
  o = { verts: o.verts, faces: k.faces }, l({ kind: "turned-triangles", count: k.turned, ...k.turned ? { at: ge(ye(o.verts, o.faces[k.faces.findIndex((w, i) => w !== k.input[i])])) } : {} }), k.oneSided && f.push({ kind: "one-sided", count: k.oneSided, ...k.oneSidedAt !== void 0 ? { at: ge(ye(o.verts, o.faces[k.oneSidedAt])) } : {} });
  {
    const w = /* @__PURE__ */ new Map();
    for (const [A, $, P] of o.faces)
      for (const [_, z] of [[A, $], [$, P], [P, A]])
        w.set(re(_, z), (w.get(re(_, z)) ?? 0) + 1);
    const i = [...w.values()].filter((A) => A > 2).length;
    i && (o = be(o), l({ kind: "touching-edge", count: i }));
  }
  const O = o.faces.reduce((w, i) => w + Me(o.verts, i), 0), I = /* @__PURE__ */ new Map();
  {
    const w = Math.max(h * 20, d * 1e-5), i = Be(o, w), A = M.largestOpeningShare ?? 0.05, $ = /* @__PURE__ */ new Set();
    i.caps.forEach(([_, z], j) => {
      const C = i.loops[j], R = i.faces.slice(_, z), H = R.reduce((v, S) => v + Me(i.verts, S), 0), F = C.map((v) => i.verts[v]), K = [0, 1, 2].map((v) => F.reduce((S, q) => S + q[v], 0) / F.length), G = [0, 0, 0];
      for (let v = 0; v < F.length; v++) {
        const S = F[v], q = F[(v + 1) % F.length];
        G[0] += (S[1] - q[1]) * (S[2] + q[2]), G[1] += (S[2] - q[2]) * (S[0] + q[0]), G[2] += (S[0] - q[0]) * (S[1] + q[1]);
      }
      const te = Math.hypot(...G) || 1, Z = F.every((v) => Math.abs(le(ue(v, K), G)) / te < w * 5), W = ge(K);
      if (!Z && H > A * O) {
        for (let v = _; v < z; v++)
          $.add(v);
        f.push({ kind: "large-opening", count: 1, areaMm2: H, edges: C.length, at: W });
        return;
      }
      const Y = { kind: "closed-opening", count: 1, areaMm2: H, edges: C.length, flat: Z, at: W };
      r.push(Y);
      for (const v of R)
        I.set(v, Y);
    }), i.skipped && f.push({ kind: "open-walk", count: i.skipped }), o = { verts: i.verts, faces: i.faces.filter((_, z) => !$.has(z)) };
    const P = /* @__PURE__ */ new Map();
    for (const [_, z, j] of o.faces)
      for (const [C, R] of [[_, z], [z, j], [j, _]])
        P.set(re(C, R), (P.get(re(C, R)) ?? 0) + 1);
    if ([...P.values()].some((_) => _ > 2)) {
      const _ = o.faces, z = be(o);
      z.faces.forEach((j, C) => {
        const R = _[C], H = R && I.get(R);
        H && j !== R && I.set(j, H);
      }), o = z;
    }
  }
  {
    const w = Oe(o.faces), i = [], A = /* @__PURE__ */ new Set();
    let $ = 0, P = 0, _ = 0, z;
    const j = (H) => {
      const F = /* @__PURE__ */ new Map();
      for (const K of H) {
        const [G, te, Z] = o.faces[K];
        for (const [W, Y] of [[G, te], [te, Z], [Z, G]]) {
          const v = re(W, Y), S = W < Y ? 1 : 2, q = F.get(v) ?? 0;
          if (q & S)
            return !1;
          F.set(v, q | S);
        }
      }
      return [...F.values()].every((K) => K === 3);
    };
    for (const H of w) {
      const F = H.reduce((W, Y) => W + Me(o.verts, o.faces[Y]), 0), K = Math.abs(ve(o.verts, H.map((W) => o.faces[W])));
      if (j(H) && K > dt * F) {
        i.push(H);
        continue;
      }
      const G = H.filter((W) => !I.has(o.faces[W])), te = G.reduce((W, Y) => W + Me(o.verts, o.faces[Y]), 0);
      for (const W of H) {
        const Y = I.get(o.faces[W]);
        if (Y) {
          A.add(W);
          const v = r.indexOf(Y);
          v >= 0 && r.splice(v, 1);
        }
      }
      if (te < ht * O) {
        $++, P += te, G.forEach((W) => A.add(W));
        continue;
      }
      const Z = /* @__PURE__ */ new Map();
      for (const W of G) {
        const [Y, v, S] = o.faces[W];
        for (const [q, L] of [[Y, v], [v, S], [S, Y]])
          Z.set(re(q, L), (Z.get(re(q, L)) ?? 0) + 1);
      }
      _ += [...Z.values()].filter((W) => W === 1).length, z ?? (z = ge(ye(o.verts, o.faces[G[0]])));
    }
    $ && r.push({ kind: "loose-piece", count: $, areaMm2: P });
    const C = [...o.faces];
    let R = 0;
    if (i.length) {
      const H = i.length > 1 && i.length <= 200 ? i.map((F) => new He({ verts: o.verts, faces: F.map((K) => C[K]) })) : void 0;
      i.forEach((F, K) => {
        const G = [...new Set(F.flatMap((v) => [C[v][0], C[v][1], C[v][2]]))], te = Math.max(1, Math.floor(G.length / 16)), Z = G.filter((v, S) => S % te === 0).slice(0, 16).map((v) => o.verts[v]), W = H ? H.filter((v, S) => S !== K && Z.every((q) => Math.abs(v.winding(q)) > 0.5)).length : 0;
        if (ve(o.verts, F.map((v) => C[v])) > 0 != (W % 2 === 0)) {
          for (const v of F) {
            const [S, q, L, T] = C[v];
            C[v] = [S, L, q, T];
          }
          R++;
        }
      });
    }
    l({ kind: "turned-shell", count: R }), o = { verts: o.verts, faces: C.filter((H, F) => !A.has(F)) }, _ && f.push({ kind: "still-open", count: _, ...z ? { at: z } : {} });
  }
  let m;
  {
    const w = Oe(o.faces), i = new Int32Array(o.faces.length);
    w.forEach((z, j) => z.forEach((C) => {
      i[C] = j;
    }));
    const A = mt(o.verts, o.faces), $ = A.filter(([z, j]) => i[z] === i[j]), P = A.filter(([z, j]) => i[z] !== i[j]), _ = !f.some((z) => z.kind === "still-open" || z.kind === "one-sided" || z.kind === "large-opening" || z.kind === "open-walk");
    if (P.length) {
      const z = new Set(P.flatMap(([F, K]) => [i[F], i[K]])), j = ge(ye(o.verts, o.faces[P[0][0]])), C = _ && !$.length ? M.union : void 0, R = w.map((F) => {
        const K = F.map((G) => o.faces[G]);
        return { list: F, faces: K, volume: ve(o.verts, K) };
      }), H = C?.(R.map(({ faces: F, volume: K }) => {
        const G = /* @__PURE__ */ new Map(), te = [], Z = [];
        for (const W of F)
          for (let Y = 0; Y < 3; Y++) {
            const v = W[Y];
            let S = G.get(v);
            S === void 0 && (S = G.size, G.set(v, S), te.push(...o.verts[v])), Z.push(S);
          }
        return { positions: te, indices: Z, inward: K < 0 };
      }));
      H && H.indices.length ? (m = H, r.push({ kind: "merged-shells", count: z.size, volumeBeforeMm3: R.reduce((F, K) => F + K.volume, 0), volumeAfterMm3: H.volume })) : f.push({ kind: "overlapping-shells", count: z.size, at: j });
    }
    $.length && f.push({ kind: "crosses-itself", count: $.length, at: ge(ye(o.verts, o.faces[$[0][0]])) });
  }
  let x;
  if (m)
    x = m;
  else {
    const w = /* @__PURE__ */ new Map(), i = [], A = [];
    for (const $ of o.faces)
      for (let P = 0; P < 3; P++) {
        const _ = $[P];
        let z = w.get(_);
        z === void 0 && (z = w.size, w.set(_, z), i.push(...o.verts[_])), A.push(z);
      }
    x = { positions: i, indices: A };
  }
  if (x.positions.length > Re * 3)
    return { version: Ie, positions: Array.from(e), indices: Array.from(t), changes: [], refused: [{ kind: "too-large", count: 1 }], before: s, after: s, solid: !1 };
  r.sort((w, i) => Ce.indexOf(w.kind) - Ce.indexOf(i.kind));
  const E = { verts: Array.from({ length: x.positions.length / 3 }, (w, i) => x.positions.slice(i * 3, i * 3 + 3)), faces: Array.from({ length: x.indices.length / 3 }, (w, i) => [x.indices[i * 3], x.indices[i * 3 + 1], x.indices[i * 3 + 2], "0"]) }, b = Ne(E);
  return r.length ? { version: Ie, positions: x.positions, indices: x.indices, changes: r, refused: f, before: s, after: b, solid: b.closed } : { version: Ie, positions: Array.from(e), indices: Array.from(t), changes: r, refused: f, before: s, after: s, solid: s.closed };
}
var Et = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  repairMesh: yt
});
export {
  ut as S,
  xt as a,
  bt as b,
  Ge as c,
  Et as d,
  _e as m,
  se as n,
  yt as r,
  vt as t,
  et as w
};
