var Gl = Object.defineProperty;
var jl = (e, t, n) => t in e ? Gl(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var Se = (e, t, n) => jl(e, typeof t != "symbol" ? t + "" : t, n);
import { cC as Fn, t as $, cD as Ys, cE as Rr, cF as Vo, cG as Dn, cH as ts, cI as En, cJ as vn, cK as ns, cL as ja, cM as gi, cN as Cs, cO as bi, cP as Qn, cQ as Sn, cR as Zs, cS as Va, cT as Vl, cU as Xa, u as Ha, bJ as Xl, cV as yi, cW as Hl, bH as Kl, cX as Dr, cY as Ka, cZ as Wa, c_ as Ya, c$ as qs, d0 as St, al as $s, d1 as Za, d2 as Wl, bF as qa, d3 as os, d4 as _o, y as zr, d5 as ss, d6 as Js, d7 as Yl, d8 as Zl, d9 as ql, da as Jl, db as Lr, i as _t, ak as Ql, dc as Co, dd as eu, de as ao, aT as Br, bA as Ur, df as tu, dg as nu, dh as ou, di as su, dj as ru, dk as Ja, dl as wi, aD as Ge, dm as xi, dn as iu, dp as au, dq as cu, dr as lu, ds as uu, dt as fu, x as Qs, du as hu, dv as du, dw as mu, dx as Os, q as pu, cA as gu, ci as bu, ck as yu, b$ as Gr, H as fe, dy as jr, cz as wu, ch as xu, dz as Vr, C as pn, dA as Do, dB as Mi, dC as Mu, dD as vu, aS as $u, a as Eu } from "../geometry.worker-DTWwnw9B.js";
const Su = 1, Fs = 1e-6, zo = (e) => [...e.matchAll(/'((?:[^']|'')*)'/g)].map((t) => t[1].replace(/''/g, "'"));
function Tu(e) {
  const t = /HEADER\s*;([\s\S]*?)ENDSEC\s*;/i.exec(e.slice(0, 65536))?.[1] ?? "", n = (u) => new RegExp(`${u}\\s*\\(([\\s\\S]*?)\\)\\s*;`, "i").exec(t)?.[1], o = n("FILE_DESCRIPTION"), s = n("FILE_NAME"), r = n("FILE_SCHEMA"), i = s ? zo(s) : [], a = o ? zo(o) : [], c = (u, h) => h && h.trim() ? { [u]: h.trim().slice(0, 200) } : {}, l = s ? [...s.matchAll(/\(([^()]*)\)/g)].map((u) => u[0]) : [], f = s ? zo(s.replace(/\([^()]*\)/g, "")) : [];
  return {
    schema: r ? zo(r).map((u) => u.trim()).filter(Boolean) : [],
    ...c("description", a[0]),
    ...c("name", i[0]),
    ...c("timestamp", i[1]),
    ...l.length >= 2 ? { ...c("preprocessor", f[2]), ...c("originatingSystem", f[3]) } : {}
  };
}
const co = (e, t, n = 1) => e.map((o, s) => o + n * t[s]), Au = (e, t, n) => e.map((o, s) => o + (t[s] - o) * n);
function rs(e, t, n) {
  const o = [...new Set(n)].filter((s) => Number.isInteger(s) && (t ? s >= 0 && s < e : s > 0 && s < e - 1)).sort((s, r) => s - r);
  if (t && !o.length)
    return [{ indices: Array.from({ length: e }, (s, r) => r), periodic: !0 }];
  if (!t) {
    const s = [0, ...o, e - 1];
    return s.slice(1).map((r, i) => ({ indices: Array.from({ length: r - s[i] + 1 }, (a, c) => s[i] + c), periodic: !1 }));
  }
  return o.map((s, r) => {
    const i = r + 1 < o.length ? o[r + 1] : o[0] + e;
    return { indices: Array.from({ length: i - s + 1 }, (a, c) => (s + c) % e), periodic: !1 };
  });
}
function is(e, t) {
  const n = e.indices.map(t);
  if (e.periodic)
    return [...n, n[0], n[1], n[2]].map((s) => [...s]);
  const o = n.length - 1;
  return [co(n[0], co(n[0], n[1], -1)), ...n.map((s) => [...s]), co(n[o], co(n[o], n[o - 1], -1))];
}
const Qa = (e) => {
  const t = 1 - e;
  return [t * t * t / 6, (3 * e * e * e - 6 * e * e + 4) / 6, (-3 * e * e * e + 3 * e * e + 3 * e + 1) / 6, e * e * e / 6];
};
function Xr(e) {
  const t = e.points.length, n = e.points[0].length, o = [];
  for (const s of rs(t, !1, e.creaseRows))
    for (const r of rs(n, e.closed, e.creaseColumns)) {
      const i = s.indices.map((f) => is(r, (u) => e.points[f][u])), a = i[0].length, c = Array.from({ length: a }, (f, u) => is({ indices: i.map((h, d) => d), periodic: !1 }, (h) => i[h][u])), l = Array.from({ length: c[0].length }, (f, u) => c.map((h) => h[u]));
      o.push({ grid: l, rows: s, columns: r });
    }
  return o;
}
function Iu(e, t = 8) {
  const n = [], o = [], s = [], r = Xr(e), i = Array.from({ length: t + 1 }, (a, c) => Qa(c / t));
  for (const { grid: a } of r) {
    const c = a.length - 3, l = a[0].length - 3, f = c * t + 1, u = l * t + 1, h = n.length / 3;
    for (let m = 0; m < f; m++) {
      const p = Math.min(c - 1, Math.floor(m / t)), g = i[m - p * t];
      for (let y = 0; y < u; y++) {
        const v = Math.min(l - 1, Math.floor(y / t)), M = i[y - v * t];
        let x = 0, w = 0, S = 0;
        for (let T = 0; T < 4; T++)
          for (let b = 0; b < 4; b++) {
            const E = a[p + T][v + b], A = g[T] * M[b];
            x += A * E[0], w += A * E[1], S += A * E[2];
          }
        n.push(x, w, S);
      }
    }
    for (let m = 0; m < f - 1; m++)
      for (let p = 0; p < u - 1; p++) {
        const g = h + m * u + p;
        o.push(g, g + 1, g + u + 1, g, g + u + 1, g + u);
      }
    const d = (m, p) => {
      const g = 3 * (h + m * u + p);
      return [n[g], n[g + 1], n[g + 2]];
    };
    s.push(Array.from({ length: u }, (m, p) => d(0, p)), Array.from({ length: u }, (m, p) => d(f - 1, p)), Array.from({ length: f }, (m, p) => d(p, 0)), Array.from({ length: f }, (m, p) => d(p, u - 1)));
  }
  return { positions: n, indices: o, pieces: r.length, edges: s };
}
function Nu(e, t, n) {
  let s = e.length - 3 - 2;
  for (; s > 3 && e[s] > n; )
    s--;
  for (; s + 1 < e.length - 3 - 1 && e[s + 1] <= n; )
    s++;
  const r = [];
  for (let i = 0; i <= t.length; i++)
    if (i <= s - 3)
      r.push(t[i]);
    else if (i <= s) {
      const a = (n - e[i]) / (e[i + 3] - e[i]);
      r.push(Au(t[i - 1], t[i], a));
    } else
      r.push(t[i - 1]);
  return { knots: [...e.slice(0, s + 1), n, ...e.slice(s + 1)], points: r };
}
function er(e, t, n) {
  let o = Array.from({ length: e.length + 4 }, (f, u) => u), s = e;
  const r = (f) => o.filter((u) => u === f).length;
  for (const f of [t, n])
    for (; r(f) < 3; )
      ({ knots: o, points: s } = Nu(o, s, f));
  const i = o.indexOf(t), a = o.lastIndexOf(n), c = s.slice(i - 1, a - 3 + 1), l = o.slice(i - 1, a + 2);
  return l[0] = t, l[l.length - 1] = n, { knots: l.map((f) => f - t), points: c };
}
function ku(e, t) {
  const n = e.periodic ? e.indices.length : e.indices.length - 1;
  if (!t || n < 2)
    return [[3, 3 + n]];
  const o = Math.floor(n / 2);
  return [[3, 3 + o], [3 + o, 3 + n]];
}
function ec(e) {
  const t = [];
  for (const n of Xr(e)) {
    const { grid: o } = n, s = n.columns.periodic || e.closed && n.columns.indices[0] === n.columns.indices[n.columns.indices.length - 1];
    for (const [r, i] of ku(n.columns, s)) {
      const a = o[0].map((m, p) => o.flatMap((g) => g[p])), c = er(a, r, i), l = o.length, f = Array.from({ length: l }, (m, p) => c.points.flatMap((g) => g.slice(3 * p, 3 * p + 3))), u = er(f, 3, 3 + (o.length - 3)), h = c.points.length, d = Array.from({ length: h }, (m, p) => u.points.map((g) => [g[3 * p], g[3 * p + 1], g[3 * p + 2]]));
      t.push({ degrees: [3, 3], knots: [c.knots, u.knots], points: d });
    }
  }
  return t;
}
function vi(e, t, n) {
  const o = (l, f, u) => {
    const d = l[l.length - 1];
    let m = 3;
    if (f >= d)
      m = u - 1;
    else
      for (; m < u - 1 && l[m + 1] <= f; )
        m++;
    const p = [1], g = [], y = [];
    for (let v = 1; v <= 3; v++) {
      g[v] = f - l[m + 1 - v], y[v] = l[m + v] - f;
      let M = 0;
      for (let x = 0; x < v; x++) {
        const w = y[x + 1] + g[v - x], S = w ? p[x] / w : 0;
        p[x] = M + y[x + 1] * S, M = g[v - x] * S;
      }
      p[v] = M;
    }
    return { k: m, N: p };
  }, s = e.points.length, r = e.points[0].length, i = o(e.knots[0], t, s), a = o(e.knots[1], n, r), c = [0, 0, 0];
  for (let l = 0; l <= 3; l++)
    for (let f = 0; f <= 3; f++) {
      const u = e.points[i.k - 3 + l][a.k - 3 + f], h = i.N[l] * a.N[f];
      c[0] += h * u[0], c[1] += h * u[1], c[2] += h * u[2];
    }
  return c;
}
const Pu = (e) => ({ points: e.points.map((t) => t.map((n) => [...n])), closed: e.closed, creaseRows: [...e.creaseRows], creaseColumns: [...e.creaseColumns] });
function _u(e, t = 24) {
  const n = Iu(e, t), { positions: o, indices: s } = n;
  let r = 0;
  const i = (a, c, l) => {
    r += a[0] * (c[1] * l[2] - c[2] * l[1]) - a[1] * (c[0] * l[2] - c[2] * l[0]) + a[2] * (c[0] * l[1] - c[1] * l[0]);
  };
  for (let a = 0; a < s.length; a += 3)
    i(o.slice(3 * s[a], 3 * s[a] + 3), o.slice(3 * s[a + 1], 3 * s[a + 1] + 3), o.slice(3 * s[a + 2], 3 * s[a + 2] + 3));
  return e.closed && [0, e.points.length - 1].map((c) => Cu(e, c, t)).forEach((c, l) => {
    const f = [0, 1, 2].map((u) => c.reduce((h, d) => h + d[u], 0) / c.length);
    for (let u = 0; u < c.length; u++) {
      const h = c[u], d = c[(u + 1) % c.length];
      l === 0 ? i(f, d, h) : i(f, h, d);
    }
  }), Math.abs(r / 6);
}
function Cu(e, t, n = 16) {
  const o = [], s = Array.from({ length: n }, (i, a) => Qa(a / n)), r = rs(e.points[0].length, e.closed, e.creaseColumns);
  return r.forEach((i, a) => {
    const c = is(i, (f) => e.points[t][f]), l = c.length - 3;
    for (let f = 0; f < l; f++)
      for (const u of s) {
        const h = [0, 0, 0];
        for (let d = 0; d < 4; d++)
          for (let m = 0; m < 3; m++)
            h[m] += u[d] * c[f + d][m];
        o.push(h);
      }
    if (!e.closed && a === r.length - 1) {
      const f = c[c.length - 2];
      o.push([f[0], f[1], f[2]]);
    }
  }), o;
}
function $i(e, t, n) {
  const o = t === "row" && e.closed, s = t === "row" ? e.points[0].length : e.points.length, r = (i) => t === "row" ? e.points[n][i] : e.points[i][n];
  return rs(s, o, t === "row" ? e.creaseColumns : e.creaseRows).map((i) => {
    const a = is(i, r), c = er(a, 3, a.length);
    return { degree: 3, knots: c.knots, points: c.points.map((l) => [l[0], l[1], l[2]]) };
  });
}
function Ou(e, t) {
  const n = e.points.length, o = e.points[0].length, s = Array.from({ length: n }, () => Array.from({ length: o }, () => [])), r = [1 / 6, 4 / 6, 1 / 6], i = [-0.5, 0, 0.5];
  for (const { grid: c, rows: l, columns: f } of Xr(e))
    l.indices.forEach((u, h) => f.indices.forEach((d, m) => {
      if (f.periodic && m >= o)
        return;
      const p = [0, 0, 0], g = [0, 0, 0];
      for (let M = 0; M < 3; M++)
        for (let x = 0; x < 3; x++) {
          const w = c[h + M][m + x];
          for (let S = 0; S < 3; S++)
            p[S] += r[M] * i[x] * w[S], g[S] += i[M] * r[x] * w[S];
        }
      const y = [p[1] * g[2] - p[2] * g[1], p[2] * g[0] - p[0] * g[2], p[0] * g[1] - p[1] * g[0]], v = Math.hypot(...y);
      v > 1e-12 && s[u][d].push(y.map((M) => M / v));
    }));
  const a = Pu(e);
  for (let c = 0; c < n; c++)
    for (let l = 0; l < o; l++) {
      const f = s[c][l];
      if (!f.length)
        continue;
      const u = [0, 1, 2].map((p) => f.reduce((g, y) => g + y[p], 0)), h = Math.hypot(...u);
      if (h < 1e-9)
        continue;
      const d = u.map((p) => p / h), m = Math.max(0.35, Math.min(...f.map((p) => p[0] * d[0] + p[1] * d[1] + p[2] * d[2])));
      a.points[c][l] = co(a.points[c][l], d, t / m);
    }
  return a;
}
const no = (e, t) => e.map((n, o) => n - t[o]), Lo = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Ei = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
function Fu(e, t) {
  const n = (s) => [t.positions[3 * s], t.positions[3 * s + 1], t.positions[3 * s + 2]];
  let o = 1 / 0;
  for (let s = 0; s < t.indices.length; s += 3) {
    const r = [n(t.indices[s]), n(t.indices[s + 1]), n(t.indices[s + 2])], i = Ei(no(r[1], r[0]), no(r[2], r[0])), a = Math.hypot(...i);
    if (a < 1e-18)
      continue;
    let c = !0;
    for (let l = 0; l < 3; l++) {
      const f = r[l], u = no(r[(l + 1) % 3], f), h = no([...e], f);
      Lo(Ei(u, h), i) < 0 && (c = !1);
      const d = Math.max(0, Math.min(1, Lo(h, u) / (Lo(u, u) || 1)));
      o = Math.min(o, Math.hypot(...h.map((m, p) => m - d * u[p])));
    }
    c && (o = Math.min(o, Math.abs(Lo(no([...e], r[0]), i)) / a));
  }
  return o;
}
const yt = (e) => {
  const t = Number(e);
  return Number.isFinite(t) ? t : NaN;
};
function Ru(e, t = { maxLoops: 16, maxPoints: 256 }) {
  const n = Fn(e.properties.get("Geometry")?.element, "GeometryList");
  if (!n)
    return { problem: $("the sketch has no geometry") };
  const o = [], s = [], r = /* @__PURE__ */ new Set();
  for (const u of Ys(n, "Geometry")) {
    const h = u.attributes.type ?? "";
    if (!(Fn(u, "Construction")?.attributes.value === "1" || /1.$/.test(Ys(Fn(u, "GeoExtensions"), "GeoExtension").find((m) => m.attributes.type === "Sketcher::SketchGeometryExtension")?.attributes.geometryModeFlags ?? "") || h === "Part::GeomPoint"))
      if (h === "Part::GeomLineSegment") {
        const m = Fn(u, "LineSegment");
        if (!m) {
          r.add(h);
          continue;
        }
        const p = [yt(m.attributes.StartX), yt(m.attributes.StartY)], g = [yt(m.attributes.EndX), yt(m.attributes.EndY)];
        if ([...p, ...g].some(Number.isNaN))
          return { problem: $("a line of the sketch has no valid ends") };
        if (Math.hypot(g[0] - p[0], g[1] - p[1]) < 1e-9)
          continue;
        o.push({ a: p, b: g, bulge: 0 });
      } else if (h === "Part::GeomArcOfCircle" || h === "Part::GeomCircle") {
        const m = Fn(u, h === "Part::GeomCircle" ? "Circle" : "ArcOfCircle");
        if (!m) {
          r.add(h);
          continue;
        }
        const p = [yt(m.attributes.CenterX), yt(m.attributes.CenterY)], g = yt(m.attributes.Radius), y = yt(m.attributes.NormalZ), v = yt(m.attributes.AngleXU) || 0;
        if (p.some(Number.isNaN) || !(g > 0))
          return { problem: $("an arc of the sketch has no valid centre or radius") };
        if (Math.abs(yt(m.attributes.NormalX) || 0) > 1e-9 || Math.abs(yt(m.attributes.NormalY) || 0) > 1e-9 || !(Math.abs(y) > 0.999999))
          return { problem: $("an arc of the sketch does not lie in the sketch plane") };
        if (h === "Part::GeomCircle") {
          s.push({ kind: "circle", center: p, radius: g });
          continue;
        }
        const M = y > 0 ? 1 : -1, x = yt(m.attributes.StartAngle), w = yt(m.attributes.EndAngle);
        if (Number.isNaN(x) || Number.isNaN(w))
          return { problem: $("an arc of the sketch has no valid angles") };
        let S = w - x;
        for (; S <= 0; )
          S += 2 * Math.PI;
        for (; S > 2 * Math.PI; )
          S -= 2 * Math.PI;
        const T = (b) => {
          const E = v + M * b;
          return [p[0] + g * Math.cos(E), p[1] + g * Math.sin(E)];
        };
        o.push({ a: T(x), b: T(x + S), bulge: M * Math.tan(S / 4) });
      } else
        r.add(h.replace(/^Part::Geom/, ""));
  }
  if (r.size)
    return { problem: $`the sketch has geometry CrispCAD does not replay (${[...r].join(", ")})` };
  const a = 1e-6 * Math.max(1, ...o.flatMap((u) => [...u.a, ...u.b].map(Math.abs))), c = [...s], l = new Array(o.length).fill(!1), f = (u, h) => Math.hypot(u[0] - h[0], u[1] - h[1]) <= a;
  for (let u = 0; u < o.length; u++) {
    if (l[u])
      continue;
    l[u] = !0;
    const h = [o[u].a], d = [o[u].bulge];
    let m = o[u].b;
    for (let p = 0; !f(m, h[0]); p++) {
      if (p > o.length)
        return { problem: $("the sketch outline does not close") };
      const g = [];
      for (let M = 0; M < o.length; M++)
        !l[M] && (f(o[M].a, m) || f(o[M].b, m)) && g.push(M);
      if (g.length !== 1)
        return { problem: g.length ? $("the sketch outline branches (more than two sides meet at a point)") : $("the sketch outline does not close") };
      const y = g[0], v = o[y];
      l[y] = !0, f(v.a, m) ? (h.push(v.a), d.push(v.bulge), m = v.b) : (h.push(v.b), d.push(v.bulge ? -v.bulge : 0), m = v.a);
    }
    if (h.length < 2 || h.length === 2 && d.every((p) => p === 0))
      return { problem: $("the sketch outline does not enclose an area") };
    if (h.length > t.maxPoints)
      return { problem: $`a sketch outline has more than ${t.maxPoints} corners` };
    c.push({ kind: "outline", points: h, bulges: d });
  }
  for (const u of c)
    if (u.kind === "outline") {
      for (let h = 0; h < u.points.length; h++)
        for (let d = h + 1; d < u.points.length; d++)
          if (f(u.points[h], u.points[d]))
            return { problem: $("the sketch outline touches itself") };
    }
  return c.length ? c.length > t.maxLoops ? { problem: $`the sketch has more than ${t.maxLoops} closed outlines` } : { loops: c } : { problem: $("the sketch has no closed outline") };
}
function Du(e) {
  if (e.kind === "circle")
    return Array.from({ length: 48 }, (n, o) => [e.center[0] + e.radius * Math.cos(o * Math.PI / 24), e.center[1] + e.radius * Math.sin(o * Math.PI / 24)]);
  const t = [];
  return e.points.forEach((n, o) => {
    t.push(n);
    const s = e.points[(o + 1) % e.points.length], r = e.bulges[o];
    r && t.push([(n[0] + s[0] + (s[1] - n[1]) * r) / 2, (n[1] + s[1] - (s[0] - n[0]) * r) / 2]);
  }), t;
}
const zu = ([e, t], n) => {
  let o = !1;
  for (let s = 0, r = n.length - 1; s < n.length; r = s++) {
    const [i, a] = n[s], [c, l] = n[r];
    a > t != l > t && e < i + (t - a) * (c - i) / (l - a) && (o = !o);
  }
  return o;
}, Lu = (e) => Math.abs(e.reduce((t, [n, o], s) => {
  const [r, i] = e[(s + 1) % e.length];
  return t + n * i - r * o;
}, 0) / 2);
function Bu(e) {
  const t = e.map(Du), n = t.map(Lu), o = (a) => e[a].kind === "circle" ? [e[a].center[0] + e[a].radius, e[a].center[1]] : t[a][0], s = e.map((a, c) => e.map((l, f) => f).filter((l) => l !== c && n[l] > n[c] && zu(o(c), t[l]))), r = s.map((a) => a.length), i = /* @__PURE__ */ new Map();
  return e.forEach((a, c) => {
    r[c] % 2 === 0 && i.set(c, [a]);
  }), e.forEach((a, c) => {
    if (r[c] % 2 === 0)
      return;
    const l = s[c].filter((f) => r[f] === r[c] - 1).sort((f, u) => n[f] - n[u])[0];
    i.get(l)?.push(a);
  }), [...i.values()];
}
const Uu = /^(App::(Origin|Line|Plane|Point)|Part::Datum|PartDesign::(Plane|Line|Point|CoordinateSystem|ShapeBinder|SubShapeBinder))/, Xo = /* @__PURE__ */ new Set(["App::Part", "App::DocumentObjectGroup", "App::DocumentObjectGroupPython"]), Gu = /* @__PURE__ */ new Set(["mm", "cm", "m", "in", "deg", "rad"]), tr = (e, t) => [
  e[3] * t[0] + e[0] * t[3] + e[1] * t[2] - e[2] * t[1],
  e[3] * t[1] - e[0] * t[2] + e[1] * t[3] + e[2] * t[0],
  e[3] * t[2] + e[0] * t[1] - e[1] * t[0] + e[2] * t[3],
  e[3] * t[3] - e[0] * t[0] - e[1] * t[1] - e[2] * t[2]
], tc = (e, t) => {
  const n = tr(tr(e, [t[0], t[1], t[2], 0]), [-e[0], -e[1], -e[2], e[3]]);
  return [n[0], n[1], n[2]];
};
function ho(e, t) {
  const n = tc(e.rotation, t.position);
  return { position: [n[0] + e.position[0], n[1] + e.position[1], n[2] + e.position[2]], rotation: tr(e.rotation, t.rotation) };
}
const a0 = (e) => e.position.every((t) => Math.abs(t) < 1e-12) && Math.abs(Math.abs(e.rotation[3]) - 1) < 1e-12;
function ju(e, t) {
  let n = e.replace(/[^A-Za-z0-9_]/g, "_").replace(/^[^A-Za-z]+/, "").slice(0, 36) || "p";
  (Gu.has(n) || ["constructor", "prototype"].includes(n)) && (n = `${n}_`);
  let o = n;
  for (let s = 2; t.has(o); s++)
    o = `${n.slice(0, 34)}_${s}`;
  return t.add(o), o;
}
const Vu = { "": { unit: "scalar", factor: 1 }, mm: { unit: "mm", factor: 1 }, cm: { unit: "mm", factor: 10 }, m: { unit: "mm", factor: 1e3 }, in: { unit: "mm", factor: 25.4 }, '"': { unit: "mm", factor: 25.4 }, ft: { unit: "mm", factor: 304.8 }, "°": { unit: "deg", factor: 1 }, deg: { unit: "deg", factor: 1 }, rad: { unit: "deg", factor: 180 / Math.PI } };
function Xu(e) {
  const t = /^=?\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)\s*(mm|cm|m|in|"|ft|°|deg|rad)?\s*$/.exec(e.trim());
  if (!t)
    return;
  const n = Vu[t[2] ?? ""];
  return { value: Number(t[1]) * n.factor, unit: n.unit };
}
function Hu(e) {
  const t = [], n = /* @__PURE__ */ new Map(), o = [], s = /* @__PURE__ */ new Set(), r = (i, a, c, l) => {
    const f = ju(a, s);
    t.push({ name: f, source: `${i.label}.${a}`, value: c, unit: l });
    for (const u of /* @__PURE__ */ new Set([i.name, i.label]))
      for (const h of [`${u}.${a}`, `<<${u}>>.${a}`])
        n.set(h, f);
  };
  for (const i of e.objects)
    if (i.type === "Spreadsheet::Sheet") {
      const a = Fn(i.properties.get("cells")?.element, "Cells"), c = [];
      for (const l of Ys(a, "Cell")) {
        const f = l.attributes.alias, u = l.attributes.content ?? "", h = l.attributes.address ?? "";
        if (!f)
          continue;
        const d = i.properties.get(f) ?? i.properties.get(h);
        let m = En(d), p = /Length|Distance/.test(d?.type ?? "") ? "mm" : /Angle/.test(d?.type ?? "") ? "deg" : "scalar";
        const g = Xu(u);
        if (m === void 0 && g ? (m = g.value, p = g.unit) : g && p === "scalar" && (p = g.unit), m === void 0) {
          c.push(f);
          continue;
        }
        r(i, f, m, p);
      }
      c.length && o.push($`${i.label}: ${c.length} aliased cells hold no number and were not made parameters (${c.slice(0, 6).join(", ")}).`);
    } else if (i.type === "App::VarSet")
      for (const a of i.properties.values()) {
        if (["Label", "Label2", "ExpressionEngine", "Visibility"].includes(a.name) || !/Float|Length|Distance|Angle|Integer|Quantity|Percent/.test(a.type))
          continue;
        const c = En(a);
        c !== void 0 && r(i, a.name, c, /Length|Distance/.test(a.type) ? "mm" : /Angle/.test(a.type) ? "deg" : "scalar");
      }
  return { params: t, refs: n, notes: o };
}
function Ku(e, t, n) {
  let o = "", s = e.trim(), r = !1;
  const i = /^(<<[^>]{1,120}>>|[A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z_][A-Za-z0-9_]*)/;
  for (; s.length; ) {
    let a;
    if (a = /^\s+/.exec(s)) {
      o += " ", s = s.slice(a[0].length);
      continue;
    }
    if (a = i.exec(s)) {
      const c = t.get(`${a[1]}.${a[2]}`);
      if (!c)
        return;
      o += c, r = !0, s = s.slice(a[0].length);
      continue;
    }
    if (a = /^((?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)\s*(mm|cm|m|in|deg|°|rad)?(?![A-Za-z_])/.exec(s)) {
      o += a[2] ? `${a[1]} ${a[2] === "°" ? "deg" : a[2]}` : a[1], s = s.slice(a[0].length);
      continue;
    }
    if (a = /^[-+*/()]/.exec(s)) {
      o += a[0], s = s.slice(1);
      continue;
    }
    return;
  }
  if (r)
    return o.replace(/\s+/g, " ").trim();
}
function Rs(e, t, n, o) {
  const s = En(e.properties.get(t)) ?? 0, r = ja(e).get(t);
  if (r === void 0)
    return { value: s };
  const i = Ku(r, n);
  return i ? { value: s, expression: i } : { value: s, unbound: r };
}
function Wu(e, t, n) {
  const o = Vo(t.properties.get("Shape")), s = t.type, r = Vo(t.properties.get("AddSubShape")), i = /^PartDesign::(Pocket|Groove|Hole|Subtractive)/.test(s) ? "subtract" : /^PartDesign::(Pad|Revolution|Additive|Loft|Pipe|Helix)/.test(s) ? "union" : void 0, a = r && i ? { tool: { shape: r, operation: i } } : {};
  if (s === "PartDesign::Pad" || s === "PartDesign::Pocket") {
    const c = gi(t.properties.get("Profile")), l = c ? e.byName.get(c.object) : void 0, f = ts(l?.properties.get("Placement")) ?? Dn;
    let u;
    const h = l ? l.type !== "Sketcher::SketchObject" ? { problem: $`its profile is a ${l.type}, not a sketch` } : c.subs.some((v) => v) ? { problem: $("it uses only some faces of its sketch") } : Ru(l) : { problem: $("its profile is missing") };
    Math.abs(En(t.properties.get("TaperAngle")) ?? 0) > 1e-9 || Math.abs(En(t.properties.get("TaperAngle2")) ?? 0) > 1e-9 ? u = $("it is tapered") : vn(t.properties.get("UseCustomVector")) ? u = $("it runs along a custom direction") : Math.abs(En(t.properties.get("Offset")) ?? 0) > 1e-9 && (u = $("it has an offset"));
    const d = Cs(t.properties.get("SideType")) ?? "0", m = /two/i.test(d) || d === "1", p = /symm/i.test(d) || d === "2", g = m ? "TwoLengths" : Cs(t.properties.get("Type")) ?? "0", y = l ? [...new Set([...bi(l.properties.get("AttachmentSupport")), ...bi(l.properties.get("Support"))].map((v) => v.object))] : [];
    return {
      kind: s === "PartDesign::Pad" ? "pad" : "pocket",
      object: t,
      shape: o,
      sketch: l,
      loops: h,
      plane: f,
      type: g,
      length: Rs(t, "Length", n),
      length2: Rs(t, "Length2", n),
      midplane: p || !!vn(t.properties.get("Midplane")),
      reversed: !!vn(t.properties.get("Reversed")),
      ...y.length === 1 ? { attachedTo: y[0] } : {},
      ...u ? { problem: u } : {},
      ...a
    };
  }
  if (s === "PartDesign::Fillet" || s === "PartDesign::Chamfer") {
    const c = gi(t.properties.get("Base")), l = !!vn(t.properties.get("UseAllEdges")), f = s === "PartDesign::Chamfer" ? Cs(t.properties.get("ChamferType")) : void 0, u = c ? Vo(e.byName.get(c.object)?.properties.get("Shape")) : void 0;
    return {
      kind: s === "PartDesign::Fillet" ? "fillet" : "chamfer",
      object: t,
      shape: o,
      base: c?.object,
      ...u ? { baseShape: u } : {},
      edges: c?.subs.filter((h) => h) ?? [],
      allEdges: l,
      size: Rs(t, s === "PartDesign::Fillet" ? "Radius" : "Size", n),
      ...f !== void 0 ? { chamferType: f } : {}
    };
  }
  return { kind: "other", object: t, shape: o, ...a };
}
function Yu(e, t, n, o) {
  const s = e.byName.get(ns(t.properties.get("Tip")) ?? "");
  if (!s)
    return;
  const r = [];
  for (let c = s; c; ) {
    if (r.includes(c) || r.length > 1e4)
      return;
    r.unshift(c);
    const l = ns(c.properties.get("BaseFeature"));
    if (c = l ? e.byName.get(l) : void 0, c && !Rr(t.properties.get("Group")).includes(c.name)) {
      r.unshift(c);
      break;
    }
  }
  const i = r.filter((c) => !vn(c.properties.get("Suppressed"))).map((c) => Wu(e, c, n)), a = r.filter((c) => vn(c.properties.get("Suppressed")));
  return a.length && o.push($`${t.label}: ${a.length} suppressed features are left out, as in FreeCAD (${a.map((c) => c.label).slice(0, 6).join(", ")}).`), i;
}
function nc(e, t, n = 0) {
  const o = (c) => En(e.properties.get(c)), s = ts(e.properties.get("Placement")) ?? Dn, r = [...ja(e).values()], i = (c, l) => {
    const f = o(c);
    return f === void 0 || Math.abs(f - l) < 1e-9;
  };
  if (e.type === "Part::Box") {
    const c = o("Length"), l = o("Width"), f = o("Height");
    if (c && l && f && c > 0 && l > 0 && f > 0)
      return { kind: "box", size: [c, l, f], placement: s, unbound: r };
  }
  if (e.type === "Part::Cylinder" && i("Angle", 360)) {
    const c = o("Radius"), l = o("Height");
    if (c && l && c > 0 && l > 0)
      return { kind: "cylinder", radius: c, height: l, placement: s, unbound: r };
  }
  if (e.type === "Part::Sphere" && i("Angle1", -90) && i("Angle2", 90) && i("Angle3", 360)) {
    const c = o("Radius");
    if (c && c > 0)
      return { kind: "sphere", radius: c, placement: s, unbound: r };
  }
  const a = e.type === "Part::Cut" ? "subtract" : e.type === "Part::Fuse" || e.type === "Part::MultiFuse" ? "union" : e.type === "Part::Common" || e.type === "Part::MultiCommon" ? "intersect" : void 0;
  if (a && t && n < 8) {
    const l = (e.properties.has("Shapes") ? Rr(e.properties.get("Shapes")) : [ns(e.properties.get("Base")), ns(e.properties.get("Tool"))].filter((u) => !!u)).map((u) => t.byName.get(u));
    if (l.length < 2 || l.some((u) => !u))
      return;
    const f = l.map((u) => nc(u, t, n + 1));
    return f.some((u) => !u) ? void 0 : { kind: "boolean", operation: a, operands: f, labels: l.map((u) => u.label), placement: s, unbound: r };
  }
}
function Zu(e) {
  const t = /* @__PURE__ */ new Set();
  for (const n of e.objects)
    if (!(Xo.has(n.type) || n.type === "PartDesign::Body"))
      for (const o of n.properties.values()) {
        if (!/^App::PropertyLink/.test(o.type) || /Hidden|Child/.test(o.type) || ["ExpressionEngine", "AttachmentSupport", "Support", "MapPathParameter"].includes(o.name))
          continue;
        const s = o.element.children[0];
        if (s)
          if (s.name === "Link" || s.name === "LinkSub")
            s.attributes.value && t.add(s.attributes.value);
          else
            for (const r of s.children) {
              const i = r.attributes.value ?? r.attributes.obj;
              i && t.add(i);
            }
      }
  return t;
}
function qu(e) {
  const t = [], n = [], o = [], { params: s, refs: r, notes: i } = Hu(e);
  t.push(...i);
  const a = /* @__PURE__ */ new Map();
  for (const m of e.objects)
    if (Xo.has(m.type) || m.type === "PartDesign::Body")
      for (const p of Rr(m.properties.get("Group")))
        a.has(p) || a.set(p, m);
  const c = (m) => {
    const p = [];
    for (let g = a.get(m.name); g && p.length < 64 && !p.includes(g); g = a.get(g.name))
      p.unshift(g);
    return p;
  }, l = Zu(e);
  let f = 0, u = 0;
  const h = /* @__PURE__ */ new Set(), d = (m) => e.views.get(m.name)?.visible ?? vn(m.properties.get("Visibility"));
  for (const m of e.objects) {
    const p = m.type, g = c(m), y = g.some((E) => E.type === "PartDesign::Body");
    if (Uu.test(p) || y || Xo.has(p)) {
      Xo.has(p) || f++;
      continue;
    }
    if (p === "Spreadsheet::Sheet" || p === "App::VarSet" || p === "App::TextDocument" || p === "App::MaterialObjectPython" || p.startsWith("TechDraw::"))
      continue;
    if (p === "Sketcher::SketchObject") {
      l.has(m.name) || n.push({ label: m.label, type: p, reason: $("a sketch on its own (no solid)") });
      continue;
    }
    const v = Vo(m.properties.get("Shape")), M = p === "PartDesign::Body";
    if (!m.properties.has("Shape")) {
      p.startsWith("App::Link") ? n.push({ label: m.label, type: p, reason: $("links to other objects are not imported yet") }) : (u++, h.add(p));
      continue;
    }
    const x = d(m);
    if (!M && l.has(m.name) && x !== !0)
      continue;
    if (!v) {
      n.push({ label: m.label, type: p, reason: $("the file holds no shape for it (save it in FreeCAD after a recompute)") });
      continue;
    }
    let w = Dn;
    for (const E of g)
      E.type === "App::Part" && (w = ho(w, ts(E.properties.get("Placement")) ?? Dn));
    const S = e.views.get(m.name), T = M ? Yu(e, m, r, t) : void 0, b = nc(m, e);
    o.push({
      object: m,
      name: m.label,
      ...S?.color ? { color: S.color } : {},
      shape: v,
      placement: w,
      bodyPlacement: M ? ts(m.properties.get("Placement")) ?? Dn : Dn,
      hidden: x === !1,
      ...T ? { steps: T } : {},
      groups: g.map((E) => E.label),
      ...b ? { primitive: b } : {}
    });
  }
  return u && t.push($`${u} objects without a shape (${[...h].slice(0, 8).join(", ")}) are not imported.`), { bodies: o, parameters: s, leftOut: n, construction: f, notes: t };
}
var F = class extends Error {
  constructor(t, n, o) {
    super(n, o);
    Se(this, "code");
    this.name = "ExactKernelError", this.code = t;
  }
}, oc = class {
  constructor(e) {
    Se(this, "id");
    this.id = e;
  }
}, Ju = class {
  constructor(e) {
    Se(this, "name");
    this.name = e;
  }
}, Qu = class {
  constructor(e, t) {
    Se(this, "type");
    Se(this, "value");
    this.type = e, this.value = t;
  }
}, ef = /^(PRODUCT|PRODUCT_DEFINITION|PRODUCT_DEFINITION_FORMATION|PRODUCT_DEFINITION_FORMATION_WITH_SPECIFIED_SOURCE|PRODUCT_DEFINITION_SHAPE|SHAPE_DEFINITION_REPRESENTATION|NEXT_ASSEMBLY_USAGE_OCCURRENCE|ASSEMBLY_USAGE_OCCURRENCE|PRODUCT_DEFINITION_USAGE|CONTEXT_DEPENDENT_SHAPE_REPRESENTATION|SHAPE_REPRESENTATION_RELATIONSHIP|REPRESENTATION_RELATIONSHIP|CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP|MAPPED_ITEM|REPRESENTATION_MAP|MANIFOLD_SOLID_BREP|BREP_WITH_VOIDS|SHELL_BASED_SURFACE_MODEL|[A-Z_]*REPRESENTATION)$/, Si = ["SHAPE_REPRESENTATION_RELATIONSHIP", "REPRESENTATION_RELATIONSHIP", "CONSTRUCTIVE_GEOMETRY_REPRESENTATION_RELATIONSHIP"], tf = /* @__PURE__ */ new Set(["MANIFOLD_SOLID_BREP", "BREP_WITH_VOIDS", "SHELL_BASED_SURFACE_MODEL"]), Ti = class {
  constructor(e) {
    Se(this, "text");
    Se(this, "at", 0);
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
      return this.at += o[0].length, new oc(Number(o[1]));
    }
    if (e === "'") return this.string();
    if (e === ".") {
      const o = this.text.indexOf(".", this.at + 1);
      if (o < 0) throw new SyntaxError("bad enumeration");
      const s = this.text.slice(this.at + 1, o);
      return this.at = o + 1, new Ju(s);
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
      return new Qu(t[0].toUpperCase(), o.length === 1 ? o[0] : o);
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
      return nf(e);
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
function nf(e) {
  return e.includes("\\") ? e.replace(/\\X2\\((?:[0-9A-Fa-f]{4})*)\\X0\\/g, (t, n) => String.fromCharCode(...(n.match(/.{4}/g) ?? []).map((o) => parseInt(o, 16)))).replace(/\\X4\\((?:[0-9A-Fa-f]{8})*)\\X0\\/g, (t, n) => String.fromCodePoint(...(n.match(/.{8}/g) ?? []).map((o) => parseInt(o, 16)))).replace(/\\X\\([0-9A-Fa-f]{2})/g, (t, n) => String.fromCharCode(parseInt(n, 16))).replace(/\\S\\(.)/g, (t, n) => String.fromCharCode(n.charCodeAt(0) + 128)).replace(/\\\\/g, "\\") : e;
}
function of(e) {
  const t = e.replace(/\/\*[\s\S]*?\*\//g, ""), n = t.search(/\bDATA\s*(\([^)]*\))?\s*;/);
  if (n < 0) throw new SyntaxError("no DATA section");
  const o = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map();
  let r = t.indexOf(";", n) + 1;
  const i = t.length;
  for (; r < i; ) {
    let a = r, c = !1;
    for (; a < i; a++) {
      const p = t.charCodeAt(a);
      if (p === 39) c = !c;
      else if (p === 59 && !c) break;
    }
    const l = t.slice(r, a).trim();
    if (r = a + 1, !l.startsWith("#")) {
      if (/^ENDSEC$/.test(l)) break;
      continue;
    }
    const f = /^#(\d+)\s*=\s*/.exec(l);
    if (!f) continue;
    const u = Number(f[1]), h = l.slice(f[0].length);
    if (h.startsWith("(")) {
      if (!/REPRESENTATION_RELATIONSHIP|REPRESENTATION\s*\(/.test(h)) continue;
      const p = new Ti(h);
      p.at = 1;
      const g = /* @__PURE__ */ new Map();
      for (; p.space(), !(h[p.at] === ")" || p.at >= h.length); ) {
        const y = /^[A-Za-z_][A-Za-z0-9_]*/.exec(h.slice(p.at, p.at + 200));
        if (!y) break;
        p.at += y[0].length, p.space(), g.set(y[0].toUpperCase(), p.list());
      }
      s.set(u, g);
      continue;
    }
    const d = /^[A-Za-z_][A-Za-z0-9_]*/.exec(h)?.[0].toUpperCase();
    if (!d || !ef.test(d)) continue;
    const m = new Ti(h);
    m.at = d.length, m.space(), o.set(u, { type: d, args: m.list() });
  }
  return { simple: o, complex: s };
}
var Be = (e) => e instanceof oc ? e.id : void 0, kn = (e) => typeof e == "string" && e.trim() ? e : void 0;
function sf(e) {
  const { simple: t, complex: n } = of(e), o = (T) => T === void 0 ? void 0 : t.get(T), s = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map(), i = (T, b) => {
    if (!Array.isArray(b)) return;
    const E = /* @__PURE__ */ new Set();
    for (const A of b) {
      const P = Be(A);
      if (P === void 0) continue;
      E.add(P);
      const C = r.get(P);
      C ? C.push(T) : r.set(P, [T]);
    }
    s.set(T, E);
  };
  for (const [T, b] of t) b.type.endsWith("REPRESENTATION") && b.args.length >= 2 && i(T, b.args[1]);
  for (const [T, b] of n) for (const [E, A] of b) if (E.endsWith("REPRESENTATION") && A.length >= 2 && !s.has(T)) {
    const P = /* @__PURE__ */ new Set();
    for (const C of Array.isArray(A[1]) ? A[1] : []) {
      const O = Be(C);
      O !== void 0 && P.add(O);
    }
    s.set(T, P);
  }
  const a = (T) => {
    const b = o(T);
    if (!b || !b.type.includes("PRODUCT_DEFINITION") || b.type.includes("SHAPE")) return null;
    const E = o(Be(b.args[2])), A = o(Be(E?.args[2]));
    return A ? kn(A.args[1]) ?? kn(A.args[0]) ?? null : null;
  }, c = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map();
  for (const [, T] of t) {
    if (T.type !== "SHAPE_DEFINITION_REPRESENTATION") continue;
    const b = o(Be(T.args[0])), E = Be(T.args[1]);
    if (!b || E === void 0) continue;
    const A = Be(b.args[2]), P = o(A);
    if (!P || !P.type.includes("PRODUCT_DEFINITION") || P.type.includes("SHAPE")) continue;
    b.type === "PRODUCT_DEFINITION_SHAPE" && (c.set(A, E), f.set(E, A));
    const C = a(A);
    C && l.set(E, C);
  }
  for (let T = 0; T < 4; T++) {
    let b = !1;
    for (const [, E] of t) {
      if (!Si.includes(E.type) || E.args.length < 4) continue;
      const A = Be(E.args[2]), P = Be(E.args[3]);
      if (!(A === void 0 || P === void 0))
        for (const [C, O] of [[A, P], [P, A]]) !l.has(C) && l.has(O) && (l.set(C, l.get(O)), b = !0);
    }
    if (!b) break;
  }
  const u = /* @__PURE__ */ new Map();
  for (const [, T] of t) {
    if (T.type !== "CONTEXT_DEPENDENT_SHAPE_REPRESENTATION") continue;
    const b = Be(T.args[0]), E = o(Be(T.args[1])), A = o(Be(E?.args[2]));
    b !== void 0 && A && (A.type.includes("ASSEMBLY_USAGE_OCCURRENCE") || A.type === "PRODUCT_DEFINITION_USAGE") && u.set(b, A);
  }
  const h = /* @__PURE__ */ new Map(), d = (T, b, E) => {
    const A = h.get(T);
    A ? A.push([b, E]) : h.set(T, [[b, E]]);
  };
  for (const [T, b] of n) {
    const E = b.get("REPRESENTATION_RELATIONSHIP"), A = b.get("REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION");
    if (!E || !A) continue;
    const P = Be(E[2]), C = Be(E[3]);
    if (P === void 0 || C === void 0) continue;
    const O = o(Be(A[0]));
    if (O && O.type !== "ITEM_DEFINED_TRANSFORMATION") continue;
    let z = P, N = C;
    const I = u.get(T);
    if (I) {
      const _ = Be(I.args[3]), R = Be(I.args[4]);
      (_ !== void 0 && c.get(_) === P || R !== void 0 && c.get(R) === C) && ([z, N] = [C, P]);
    }
    const k = I ? { product: a(Be(I.args[4])) ?? l.get(z) ?? null, instance: kn(I.args[1]) ?? kn(I.args[0]) ?? null } : { product: l.get(z) ?? null, instance: null };
    d(z, N, k);
  }
  const m = new Set(c.values());
  for (const [T, b] of t)
    if (Si.includes(b.type) && b.args.length >= 4) {
      const E = Be(b.args[2]), A = Be(b.args[3]);
      if (E === void 0 || A === void 0) continue;
      m.has(E) && !m.has(A) ? d(A, E, null) : m.has(A) && !m.has(E) ? d(E, A, null) : d(A, E, null);
    } else if (b.type === "MAPPED_ITEM") {
      const E = o(Be(b.args[1])), A = Be(E?.args[1]);
      if (A === void 0) continue;
      for (const [P, C] of s) C.has(T) && d(A, P, { product: l.get(A) ?? null, instance: kn(b.args[0]) ?? null });
    }
  const p = /* @__PURE__ */ new Map(), g = (T, b = 0) => {
    const E = p.get(T);
    if (E) return E;
    const A = h.get(T);
    if (b > 32 || !A) return [[{ product: l.get(T) ?? null, instance: null }]];
    const P = [];
    for (const [O, z] of A) for (const N of g(O, b + 1)) P.push([...N, z]);
    const C = P.length ? P : [[{ product: l.get(T) ?? null, instance: null }]];
    return p.set(T, C), C;
  }, y = /* @__PURE__ */ new Map(), v = (T, b = 0) => {
    if (!y.has(T)) {
      y.set(T, !1);
      let E = m.has(T);
      if (!E && b < 32) {
        for (const [A] of h.get(T) ?? []) if (v(A, b + 1)) {
          E = !0;
          break;
        }
      }
      y.set(T, E);
    }
    return y.get(T);
  }, M = [], x = [], w = [];
  let S = !1;
  for (const [T, b] of t) {
    if (!tf.has(b.type)) continue;
    const E = r.get(T) ?? [], A = E.filter((I) => v(I)), P = A.length ? A : E;
    let C = "";
    for (const I of P) {
      const k = l.get(I);
      if (k !== void 0) {
        C = k;
        break;
      }
    }
    const O = kn(b.args[0]) ?? (C || null), z = /* @__PURE__ */ new Set(), N = [];
    for (const I of P) for (const k of g(I)) {
      const _ = k.filter((B) => B !== null), R = JSON.stringify(_);
      z.has(R) || (z.add(R), N.push(_));
    }
    N.length || N.push([{ product: C || null, instance: null }]);
    for (const I of N)
      I.length > 1 && (S = !0), M.push(I), x.push(O), w.push(T);
  }
  return { bodies: M, names: x, solids: w, assembly: S };
}
var as = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
function cs(e, t) {
  const n = new Array(12);
  for (let o = 0; o < 3; o++) for (let s = 0; s < 4; s++)
    n[o * 4 + s] = e[o * 4] * t[s] + e[o * 4 + 1] * t[4 + s] + e[o * 4 + 2] * t[8 + s] + (s === 3 ? e[o * 4 + 3] : 0);
  return n;
}
function rf(e) {
  const [t, n, o, , s, r, i, , a, c, l] = e, f = t * (r * l - i * c) - n * (s * l - i * a) + o * (s * c - r * a);
  if (!Number.isFinite(f) || Math.abs(f) < 1e-300) throw new cn("a location of the .brep file cannot be inverted");
  const u = [(r * l - i * c) / f, (o * c - n * l) / f, (n * i - o * r) / f, (i * a - s * l) / f, (t * l - o * a) / f, (o * s - t * i) / f, (s * c - r * a) / f, (n * a - t * c) / f, (t * r - n * s) / f], h = [e[3], e[7], e[11]];
  return [u[0], u[1], u[2], -(u[0] * h[0] + u[1] * h[1] + u[2] * h[2]), u[3], u[4], u[5], -(u[3] * h[0] + u[4] * h[1] + u[5] * h[2]), u[6], u[7], u[8], -(u[6] * h[0] + u[7] * h[1] + u[8] * h[2])];
}
function af(e, t) {
  const n = t < 0 ? rf(e) : e;
  let o = as;
  for (let s = Math.abs(t); s > 0; s--) o = cs(o, n);
  return o;
}
var Ai = (e, t) => e.every((n, o) => Math.abs(n - as[o]) <= (o % 4 === 3 ? t : 1e-9)), cn = class extends Error {
}, Ii = 2e6, cf = 1e3, lf = /* @__PURE__ */ new Set(["Ve", "Ed", "Wi", "Fa", "Sh", "So", "CS", "Co"]), uf = /^[01]{7}$/, Ni = /^([+\-ie])(\d+)$/;
function ff(e, t) {
  const n = Number(/^Locations\s+(\d+)\s*$/.exec(e[t])[1]), o = [];
  let s = t + 1;
  for (; s < e.length && !/^Curve2ds\b/.test(e[s]); ) o.push(...e[s++].trim().split(/\s+/).filter(Boolean));
  const r = [as];
  let i = 0;
  const a = () => {
    if (i >= o.length) throw new cn("the Locations section of the .brep file is cut short");
    return Number(o[i++]);
  };
  for (let c = 0; c < n; c++) {
    const l = a();
    if (l === 1) {
      const f = [];
      for (let u = 0; u < 12; u++) f.push(a());
      if (f.some((u) => !Number.isFinite(u))) throw new cn(`location ${c + 1} of the .brep file is not a matrix of numbers`);
      r.push(f);
    } else if (l === 2) {
      let f = as;
      for (let u = a(); u !== 0; u = a()) {
        const h = a();
        if (!Number.isInteger(u) || u < 1 || u > c || !Number.isInteger(h) || Math.abs(h) > cf) throw new cn(`location ${c + 1} of the .brep file refers to a location that is not above it`);
        f = cs(af(r[u], h), f);
      }
      r.push(f);
    } else throw new cn(`location ${c + 1} of the .brep file is of an unknown kind (${l})`);
  }
  if (i !== o.length) throw new cn("the Locations section of the .brep file holds more than it lists");
  return { matrices: r, end: s };
}
var ki = (e) => (Object.is(e, -0) ? 0 : e).toPrecision(17);
function Pi(e) {
  const t = e.split(/\r?\n/), n = t.findIndex((N) => /^Locations\s+\d+\s*$/.test(N)), o = t.findIndex((N) => /^TShapes\s+\d+\s*$/.test(N));
  if (n < 0 || o < 0 || o < n) return e;
  const s = Number(/CASCADE Topology V(\d+)/.exec(e)?.[1] ?? 1), { matrices: r, end: i } = ff(t, n);
  if (r.length === 1) return e;
  const a = Number(/^TShapes\s+(\d+)/.exec(t[o])[1]), c = [];
  let l = o + 1;
  const f = (N) => {
    throw new cn(`the shapes section of the .brep file ${N}`);
  };
  for (; c.length < a; ) {
    for (; l < t.length && !t[l].trim(); ) l++;
    const N = t[l]?.trim();
    (!N || !lf.has(N)) && f(`has "${N ?? "end of file"}" where shape ${c.length + 1} of ${a} should begin`), l++;
    const I = [];
    for (; l < t.length && !uf.test(t[l].trim()); ) I.push(t[l++]);
    l >= t.length && f(`is cut short in shape ${c.length + 1}`);
    const k = t[l++].trim(), _ = [];
    for (; ; ) {
      l >= t.length && f(`is cut short in shape ${c.length + 1}`);
      const R = t[l++].trim().split(/\s+/).filter(Boolean);
      let B = !1;
      for (let U = 0; U < R.length; U++) {
        if (R[U] === "*") {
          B = !0, U !== R.length - 1 && f(`has text after the end of shape ${c.length + 1}`);
          break;
        }
        const ne = Ni.exec(R[U]), ee = Number(R[U + 1]);
        (!ne || !Number.isInteger(ee) || ee < 0 || ee >= r.length) && f(`has a malformed sub-shape in shape ${c.length + 1}`);
        const H = Number(ne[2]);
        (H < 1 || H > a) && f(`refers to shape ${H} of ${a}`), _.push({ orientation: ne[1], shape: H, location: ee }), U++;
      }
      if (B) break;
    }
    c.push({ kind: N, data: I, flags: k, uses: _ });
  }
  let u = t.length - 1;
  for (; u >= l && !t[u].trim(); ) u--;
  const h = (t[u] ?? "").trim().split(/\s+/), d = Ni.exec(h[0] ?? ""), m = Number(h[1]);
  if (u < l || h.length !== 2 || !d || !Number.isInteger(m) || m < 0 || m >= r.length) return e;
  const p = Number(d[2]);
  if (p < 1 || p > a || !m && c.every((N) => N.uses.every((I) => !I.location))) return e;
  const g = (N) => a - N, y = 1e-9 * Math.max(1, ...r.map((N) => Math.max(Math.abs(N[3]), Math.abs(N[7]), Math.abs(N[11])))), v = (N, I) => N.every((k, _) => Math.abs(k - I[_]) <= (_ % 4 === 3 ? y : 1e-9)), M = [], x = (N) => {
    if (Ai(N, y)) return 0;
    for (let k = 1; k < r.length; k++) if (v(r[k], N)) return k;
    const I = M.findIndex((k) => v(k, N));
    return I >= 0 ? r.length + I : (M.push(N), r.length + M.length - 1);
  }, w = (N, I) => {
    const k = Number(I);
    return (!Number.isInteger(k) || k < 0 || k >= r.length) && f(`names location ${I}, which is not listed`), String(x(cs(N, r[k])));
  };
  function S(N, I) {
    const k = [], _ = N.data;
    if (N.kind === "Ve") {
      let R = 0;
      for (; R < _.length && !_[R].trim(); ) k.push(_[R++]);
      k.push(_[R++]);
      const B = _[R++].trim().split(/\s+/).map(Number);
      for ((B.length !== 3 || B.some((U) => !Number.isFinite(U))) && f("has a vertex without a point"), k.push([0, 1, 2].map((U) => ki(I[U * 4] * B[0] + I[U * 4 + 1] * B[1] + I[U * 4 + 2] * B[2] + I[U * 4 + 3])).join(" ")); R < _.length; R++) {
        const U = _[R].trim().split(/\s+/).filter(Boolean);
        U.length >= 4 && !(U.length === 2 && U[0] === "0") ? (U[U.length - 1] = w(I, U[U.length - 1]), k.push(U.join(" "))) : k.push(_[R]);
      }
      return k;
    }
    if (N.kind === "Ed") {
      let R = 0;
      for (; R < _.length && !_[R].trim(); ) k.push(_[R++]);
      for (k.push(_[R++]); R < _.length; R++) {
        const B = _[R].trim().split(/\s+/).filter(Boolean), U = B[0];
        if (B.length === 1 && U === "0") {
          k.push(_[R]);
          continue;
        }
        if (!B.length) {
          k.push(_[R]);
          continue;
        }
        if (!(U === "5" || U === "6" || U === "7")) {
          if (U === "1" || U === "2" || U === "3") {
            B[B.length - 3] = w(I, B[B.length - 3]), k.push(B.join(" ")), (U === "2" || U === "3") && s >= 2 && R + 1 < _.length && _[R + 1].trim().split(/\s+/).length === 4 && k.push(_[++R]);
            continue;
          }
          if (U === "4") {
            B[B.length - 1] = w(I, B[B.length - 1]), B[B.length - 3] = w(I, B[B.length - 3]), k.push(B.join(" "));
            continue;
          }
          f(`has an edge representation of an unknown kind (${U})`);
        }
      }
      return k;
    }
    if (N.kind === "Fa") {
      let R = 0;
      for (; R < _.length && !_[R].trim(); ) k.push(_[R++]);
      const B = _[R++].trim().split(/\s+/);
      for (B.length !== 4 && f("has a face without its surface"), B[3] = w(I, B[3]), k.push(B.join(" ")); R < _.length; R++) /^\s*2\s+\d+\s*$/.test(_[R]) || k.push(_[R]);
      return k;
    }
    return _;
  }
  const T = [], b = c.map(() => []);
  let E = 0;
  const A = (N, I) => {
    const k = b[N].find((U) => v(U.place, I));
    if (k) return k.index;
    ++E > Ii && f(`uses its shapes at more than ${Ii} places`);
    const _ = c[N], R = _.uses.map((U) => (g(U.shape) >= N && f(`lists shape ${U.shape} after its parent`), { orientation: U.orientation, shape: A(g(U.shape), cs(I, r[U.location])), location: 0 })), B = Ai(I, y) ? _.data : S(_, I);
    return T.push({ shape: _, data: B, uses: R }), b[N].push({ place: I, index: T.length - 1 }), T.length - 1;
  }, P = A(g(p), r[m]), C = T.length, O = (N) => C - N, z = t.slice(0, n);
  z.push(`Locations ${r.length - 1 + M.length}`, ...t.slice(n + 1, i));
  for (const N of M) z.push("1", ...[0, 1, 2].map((I) => [0, 1, 2, 3].map((k) => ki(N[I * 4 + k])).join(" ")));
  z.push(...t.slice(i, o), `TShapes ${C}`);
  for (const { shape: N, data: I, uses: k } of T)
    z.push(N.kind, ...I, N.flags, `${k.map((_) => `${_.orientation}${O(_.shape)} 0`).join(" ")}${k.length ? " " : ""}*`);
  return z.push("", `${d[1]}${O(P)} 0`, ""), z.join(`
`);
}
function hf(e) {
  const t = e.map((s) => [...s]), n = [0, 1, 2, 3].map((s) => [0, 1, 2, 3].map((r) => s === r ? 1 : 0));
  for (let s = 0; s < 100; s++) {
    let r = 0;
    for (let i = 0; i < 4; i++) for (let a = i + 1; a < 4; a++) r += Math.abs(t[i][a]);
    if (r < 1e-300) break;
    for (let i = 0; i < 4; i++) for (let a = i + 1; a < 4; a++) {
      if (Math.abs(t[i][a]) < 1e-300) continue;
      const c = (t[a][a] - t[i][i]) / (2 * t[i][a]), l = Math.sign(c || 1) / (Math.abs(c) + Math.sqrt(c * c + 1)), f = 1 / Math.sqrt(l * l + 1), u = l * f;
      for (let h = 0; h < 4; h++) {
        const d = t[h][i], m = t[h][a];
        t[h][i] = f * d - u * m, t[h][a] = u * d + f * m;
      }
      for (let h = 0; h < 4; h++) {
        const d = t[i][h], m = t[a][h];
        t[i][h] = f * d - u * m, t[a][h] = u * d + f * m;
      }
      for (let h = 0; h < 4; h++) {
        const d = n[h][i], m = n[h][a];
        n[h][i] = f * d - u * m, n[h][a] = u * d + f * m;
      }
    }
  }
  let o = 0;
  for (let s = 1; s < 4; s++) t[s][s] > t[o][o] && (o = s);
  return [n[0][o], n[1][o], n[2][o], n[3][o]];
}
function df(e, t) {
  const n = e.length, o = [0, 0, 0], s = [0, 0, 0];
  for (let T = 0; T < n; T++) for (let b = 0; b < 3; b++)
    o[b] += e[T][b] / n, s[b] += t[T][b] / n;
  const r = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let T = 0; T < n; T++) for (let b = 0; b < 3; b++) for (let E = 0; E < 3; E++) r[b][E] += (e[T][b] - o[b]) * (t[T][E] - s[E]);
  const [[i, a, c], [l, f, u], [h, d, m]] = r, p = hf([
    [i + f + m, u - d, h - c, a - l],
    [u - d, i - f - m, a + l, h + c],
    [h - c, a + l, -i + f - m, u + d],
    [a - l, h + c, u + d, -i - f + m]
  ]), g = Math.hypot(...p), [y, v, M, x] = p.map((T) => T / g), w = [
    [1 - 2 * (M * M + x * x), 2 * (v * M - y * x), 2 * (v * x + y * M)],
    [2 * (v * M + y * x), 1 - 2 * (v * v + x * x), 2 * (M * x - y * v)],
    [2 * (v * x - y * M), 2 * (M * x + y * v), 1 - 2 * (v * v + M * M)]
  ], S = sc(w, o);
  return { rotation: w, translation: [s[0] - S[0], s[1] - S[1], s[2] - S[2]] };
}
var sc = (e, t) => [
  e[0][0] * t[0] + e[0][1] * t[1] + e[0][2] * t[2],
  e[1][0] * t[0] + e[1][1] * t[1] + e[1][2] * t[2],
  e[2][0] * t[0] + e[2][1] * t[1] + e[2][2] * t[2]
], _i = (e, t) => {
  const n = sc(e.rotation, t);
  return [n[0] + e.translation[0], n[1] + e.translation[1], n[2] + e.translation[2]];
};
function mf(e, t) {
  if (e.length < 3) return !1;
  const n = e[0];
  let o = n, s = 0;
  for (const i of e) {
    const a = Math.hypot(i[0] - n[0], i[1] - n[1], i[2] - n[2]);
    a > s && (s = a, o = i);
  }
  if (s < 1e-6 * t) return !1;
  const r = [o[0] - n[0], o[1] - n[1], o[2] - n[2]];
  for (const i of e) {
    const a = [i[0] - n[0], i[1] - n[1], i[2] - n[2]], c = [r[1] * a[2] - r[2] * a[1], r[2] * a[0] - r[0] * a[2], r[0] * a[1] - r[1] * a[0]];
    if (Math.hypot(c[0], c[1], c[2]) / s > 1e-6 * t) return !0;
  }
  return !1;
}
function pf(e, t, n = 1e-6) {
  if (e.faces !== t.faces || e.edges !== t.edges || e.vertices.length !== t.vertices.length || Math.abs(e.volume - t.volume) > n * Math.max(Math.abs(e.volume), 1)) return null;
  let o = 0;
  for (const u of [...e.vertices, ...t.vertices]) o = Math.max(o, Math.abs(u[0]), Math.abs(u[1]), Math.abs(u[2]));
  o = Math.max(1, o);
  const s = [...e.vertices, e.centroid], r = [...t.vertices, t.centroid];
  if (!mf(s, o)) return null;
  const i = df(s, r), a = n * o, c = (u, h) => Math.hypot(u[0] - h[0], u[1] - h[1], u[2] - h[2]);
  if (e.vertices.some((u, h) => c(_i(i, u), t.vertices[h]) > a) || c(_i(i, e.centroid), t.centroid) > a) return null;
  const l = i.rotation;
  let f = 0;
  for (const u of e.inertia) for (const h of u) f = Math.max(f, Math.abs(h));
  for (let u = 0; u < 3; u++) for (let h = 0; h < 3; h++) {
    let d = 0;
    for (let m = 0; m < 3; m++) for (let p = 0; p < 3; p++) d += l[u][m] * e.inertia[m][p] * l[h][p];
    if (Math.abs(d - t.inertia[u][h]) > 1e-5 * Math.max(f, 1e-12)) return null;
  }
  return i;
}
var L = (e) => {
  throw new F("invalid-input", e);
};
function he(e, ...t) {
  for (const n of t) (typeof n != "number" || !Number.isFinite(n)) && L(`${e} must be finite numbers (got ${String(n)}).`);
}
function Ae(e, ...t) {
  he(e, ...t);
  for (const n of t) n > 0 || L(`${e} must be positive (got ${n}).`);
}
function on(e, t) {
  if (!Array.isArray(t) || t.length !== 3) return L(`${e} must be a 3-vector.`);
  he(e, ...t);
  const n = Math.hypot(t[0], t[1], t[2]);
  return n > 1e-12 || L(`${e} must be a non-zero vector.`), [t[0] / n, t[1] / n, t[2] / n];
}
function Tt(e, t) {
  return !Array.isArray(t) || t.length !== 3 ? L(`${e} must be a 3D point.`) : (he(e, ...t), t);
}
function gf(e) {
  const t = e.map((o) => [...o]), n = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let o = 0; o < 64 && !(Math.abs(t[0][1]) + Math.abs(t[0][2]) + Math.abs(t[1][2]) < 1e-30); o++)
    for (const [r, i] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(t[r][i]) < 1e-300) continue;
      const a = (t[i][i] - t[r][r]) / (2 * t[r][i]), c = Math.sign(a || 1) / (Math.abs(a) + Math.sqrt(a * a + 1)), l = 1 / Math.sqrt(c * c + 1), f = c * l;
      for (let u = 0; u < 3; u++) {
        const h = t[u][r], d = t[u][i];
        t[u][r] = l * h - f * d, t[u][i] = f * h + l * d;
      }
      for (let u = 0; u < 3; u++) {
        const h = t[r][u], d = t[i][u];
        t[r][u] = l * h - f * d, t[i][u] = f * h + l * d;
      }
      for (let u = 0; u < 3; u++) {
        const h = n[u][r], d = n[u][i];
        n[u][r] = l * h - f * d, n[u][i] = f * h + l * d;
      }
    }
  return { values: [t[0][0], t[1][1], t[2][2]], vectors: [0, 1, 2].map((o) => [n[0][o], n[1][o], n[2][o]]) };
}
function rc(e, t) {
  const n = new Float64Array(e.length);
  for (let o = 0; o < t.length; o += 3) {
    const s = t[o] * 3, r = t[o + 1] * 3, i = t[o + 2] * 3, a = e[r] - e[s], c = e[r + 1] - e[s + 1], l = e[r + 2] - e[s + 2], f = e[i] - e[s], u = e[i + 1] - e[s + 1], h = e[i + 2] - e[s + 2], d = c * h - l * u, m = l * f - a * h, p = a * u - c * f;
    for (const g of [s, r, i])
      n[g] += d, n[g + 1] += m, n[g + 2] += p;
  }
  for (let o = 0; o < n.length; o += 3) {
    const s = Math.hypot(n[o], n[o + 1], n[o + 2]);
    s > 0 && (n[o] /= s, n[o + 1] /= s, n[o + 2] /= s);
  }
  return n;
}
var Rt = (e) => ({ part: e, dispose: () => e.dispose() }), it = (e, t, n) => ({ sketch: e, outline: t, polygon: n, dispose: () => {
  e.dispose(), t?.dispose();
} }), lo = (e) => ({ shell: e, dispose: () => e.dispose() }), ie = (e) => {
  const t = e;
  return t?.part ?? L(t?.shell ? "This is an open sheet, not a solid." : "Not a solid of this kernel.");
}, nt = (e) => {
  const t = e;
  return t?.shell ?? L(t?.part ? "This is a solid, not a sheet." : "Not a sheet of this kernel.");
}, Hr = (e) => {
  const t = e;
  return t?.part ?? t?.shell ?? L("Not a solid or sheet of this kernel.");
}, Ue = (e) => e?.sketch ?? L("Not a profile of this kernel."), ls = (e) => e?.outline, Ci = (e) => e?.polygon, ge = (e) => [e[0], e[1], e[2]];
function G(e, t) {
  try {
    return t();
  } catch (n) {
    if (n instanceof F) throw n;
    const o = n instanceof Error ? n.message : String(n);
    throw new F("kernel-failure", `SMLib ${e} failed: ${o}`, { cause: n });
  }
}
var bf = (e) => Array.isArray(e) && typeof e[0] == "number" || !!e && typeof e == "object" && "faceNormal" in e;
function Es(e, t) {
  const n = [...e.faces()];
  return (!Array.isArray(t) || !t.length) && L("Select at least one face."), new Set(t).size !== t.length && L("Each face may be selected once."), t.map((o) => Number.isInteger(o) && n[o] || L(`Face index ${o} is not a face of this body (it has ${n.length}).`));
}
function yf(e) {
  const t = (r, i) => {
    if (!(i instanceof e.Part)) throw new F("kernel-failure", `SMLib ${r} did not produce a solid (got ${i?.constructor?.name ?? typeof i}).`);
    return Rt(i);
  }, n = (r, i) => {
    const { faceNormal: a, outermost: c } = Array.isArray(i) ? { faceNormal: i, outermost: !1 } : i, l = on("Face normal", a), f = (h) => {
      const d = h.center();
      return d.x * l[0] + d.y * l[1] + d.z * l[2];
    }, u = [...r.faces()].filter((h) => {
      if (!h.isPlanar) return !1;
      const d = h.normalAt();
      return d.x * l[0] + d.y * l[1] + d.z * l[2] > 1 - 1e-9;
    });
    return c && u.length ? u.sort((h, d) => f(d) - f(h))[0] : (u.length !== 1 && L(`Expected exactly one planar face with outward normal [${l.join(", ")}], found ${u.length}.`), u[0]);
  };
  return { sm: e, solid: t, face: n, faces: (r, i) => {
    if (i && typeof i == "object" && "faceIndices" in i) return Es(r, i.faceIndices);
    const a = bf(i) ? [i] : i;
    return Array.isArray(a) || L("Select faces by a normal, a { faceNormal } selector, a list of those, or { faceIndices }."), a.map((c) => n(r, c));
  }, sheet: (r, i) => {
    if (!(i instanceof e.Shell)) throw new F("kernel-failure", `SMLib ${r} did not produce a sheet (got ${i?.constructor?.name ?? typeof i}).`);
    return lo(i);
  } };
}
var vo = 1e-7, Oi = 0.1, Je = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], dt = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], ot = (e, t) => [e[0] * t, e[1] * t, e[2] * t], We = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], ic = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], us = (e) => Math.sqrt(We(e, e)), Ct = (e, t) => us(Je(e, t)), Kr = (e) => ot(e, 1 / us(e));
function wf(e, t, n, o) {
  const s = Je(e, t), r = Math.cos(o), i = Math.sin(o);
  return dt(t, dt(dt(ot(s, r), ot(ic(n, s), i)), ot(n, We(n, s) * (1 - r))));
}
function ac(e) {
  let t = 0, n = [0, 0, 0], o = [0, 0, 0];
  for (let s = 0; s < e.length; s++) {
    const r = e[s], i = e[(s + 1) % e.length], a = Ct(r, i);
    t += a, n = dt(n, ot(dt(r, i), a / 2)), o = dt(o, [(r[1] - i[1]) * (r[2] + i[2]), (r[2] - i[2]) * (r[0] + i[0]), (r[0] - i[0]) * (r[1] + i[1])]);
  }
  return { pos: ot(n, 1 / t), axis: Kr(o) };
}
function Fi(e, t, n) {
  let o = dt(e, Je(n.pos, t.pos)), s = t.axis, r = n.axis;
  const i = Math.acos(Math.max(-1, Math.min(1, We(s, r))));
  if (i <= 1e-4 || i >= Math.PI - 1e-4) return o;
  const a = Je(n.pos, t.pos);
  We(a, s) < -1e-7 && (s = ot(s, -1)), We(a, r) < 1e-7 && (r = ot(r, -1));
  const c = ic(s, r), l = dt(ot(r, We(a, s)), ot(s, -We(a, r))), f = We(l, s), u = We(l, r), h = f * u > 0 && Math.abs(f) > 1e-4 && Math.abs(u) > 1e-4 ? -1 : 1, d = Math.acos(Math.max(-1, Math.min(1, We(s, r) / (us(s) * us(r)))));
  return o = wf(o, n.pos, Kr(c), d * h), o;
}
function xf(e, t, n, o) {
  const s = Je(t, e), r = Je(o, n), i = Je(e, n), a = We(s, s), c = We(s, r), l = We(r, r), f = We(s, i), u = We(r, i), h = a * l - c * c;
  if (!(h <= 1e-24 * a * l))
    return { s: (c * u - l * f) / h, t: (a * u - c * f) / h };
}
function Ri(e, t, n) {
  const o = Je(n, t);
  return We(Je(e, t), o) / We(o, o);
}
function Mf(e, t, n) {
  const o = [1 / 0, 1 / 0, 1 / 0], s = [-1 / 0, -1 / 0, -1 / 0];
  for (const { p: u } of e) for (let h = 0; h < 3; h++)
    o[h] = Math.min(o[h], u[h]), s[h] = Math.max(s[h], u[h]);
  const r = Math.hypot(s[0] - o[0], s[1] - o[1], s[2] - o[2]), i = dt(t, ot(Kr(Je(n, t)), r)), a = [], c = (u) => u > 0 && u < 1;
  for (const u of e) for (const h of [t, i]) a.push({ vertex: u, p: u.p, d: Ct(h, u.p) });
  for (let u = 0; u < e.length; u++) {
    const h = e[u].p, d = e[(u + 1) % e.length].p;
    for (const m of [t, i]) {
      const p = Ri(m, h, d);
      if (c(p)) {
        const g = dt(h, ot(Je(d, h), p));
        a.push({ edge: u, t: p, p: g, d: Ct(m, g) });
      }
    }
  }
  for (const u of e) {
    const h = Ri(u.p, t, i);
    c(h) && a.push({ vertex: u, p: u.p, d: Ct(u.p, dt(t, ot(Je(i, t), h))) });
  }
  for (let u = 0; u < e.length; u++) {
    const h = e[u].p, d = e[(u + 1) % e.length].p, m = xf(t, i, h, d);
    if (!m || !c(m.s) || !c(m.t)) continue;
    const p = dt(h, ot(Je(d, h), m.t));
    a.push({ edge: u, t: m.t, p, d: Ct(p, dt(t, ot(Je(i, t), m.s))) });
  }
  if (!a.length) return;
  const l = Math.min(...a.map((u) => u.d));
  let f;
  for (const u of a) u.d <= l + vo && (!f || Ct(n, u.p) < Ct(n, f.p)) && (f = u);
  return f;
}
function Di(e, t, n, o, s) {
  const r = Mf(e, t, n);
  if (!r) return;
  if (r.vertex) return r.vertex;
  const i = r.edge, a = e[i], c = e[(i + 1) % e.length], l = r.t;
  let f;
  if (l < Oi ? f = a : 1 - l < Oi && (f = c), f && !o(f)) return f;
  const u = Ct(a.p, c.p);
  if (l * u < vo || (1 - l) * u < vo) return f;
  const h = { id: s(), p: r.p };
  return e.splice(i + 1, 0, h), h;
}
function vf(e, t = "authored") {
  const n = e.length;
  if (n < 2) return e.map((g) => [...g]);
  if (e.every((g) => g.length === e[0].length)) return t === "closest" ? $f(e) : e.map((g) => [...g]);
  let o = 0;
  const s = () => o++, r = e.map((g) => g.map((y) => ({ id: s(), p: y }))), i = e.map(ac), a = e.reduce((g, y) => g + y.length, 0), c = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Set();
  for (let g = n - 1; g > 0; g--) {
    const y = [...r[g]];
    if (y.length > a) return;
    for (const v of y) {
      const M = Fi(v.p, i[g], i[g - 1]);
      if (Ct(M, i[g - 1].pos) <= vo) continue;
      const x = Di(r[g - 1], i[g - 1].pos, M, (w) => l.has(w.id), s);
      if (!x) return;
      c.set(v.id, x.id), l.add(x.id);
    }
  }
  const f = /* @__PURE__ */ new Map();
  for (const [g, y] of c) f.has(y) || f.set(y, g);
  const u = /* @__PURE__ */ new Map(), h = /* @__PURE__ */ new Map();
  for (const g of r[0]) {
    const y = [g.id];
    h.set(g.id, g.id);
    let v = g.id;
    for (; y.length < n && f.has(v) && (v = f.get(v), v !== g.id); )
      y.push(v), h.set(v, g.id);
    u.set(g.id, y);
  }
  const d = r[0].length;
  for (let g = 0; g < n - 1; g++) {
    const y = [...r[g]];
    if (y.length > a || y.length > d) return;
    for (const v of y) {
      const M = h.get(v.id);
      if (M === void 0) return;
      const x = u.get(M), w = new Set(r[g + 1].map((b) => b.id));
      if (x.some((b) => w.has(b))) continue;
      const S = Fi(v.p, i[g], i[g + 1]);
      if (Ct(S, i[g + 1].pos) <= vo) continue;
      const T = Di(r[g + 1], i[g + 1].pos, S, (b) => h.has(b.id), s);
      if (!T) return;
      x.push(T.id), h.set(T.id, M);
    }
  }
  const m = r[0], p = [m.map((g) => g.p)];
  for (let g = 1; g < n; g++) {
    const y = r[g];
    if (y.length !== m.length) return;
    const v = u.get(m[0].id)?.[g], M = u.get(m[1].id)?.[g], x = y.findIndex((b) => b.id === v), w = y.findIndex((b) => b.id === M);
    if (x < 0 || w < 0) return;
    const S = y.length, T = (x + 1) % S === w ? 1 : (w + 1) % S === x ? -1 : 0;
    if (!T) return;
    p.push(Array.from({ length: S }, (b, E) => y[((x + T * E) % S + S) % S].p));
  }
  return p;
}
function $f(e) {
  return lc(e).map((t, n) => cc(e[n], t));
}
var cc = (e, { start: t, forward: n }) => Array.from({ length: e.length }, (o, s) => e[n ? (t + s) % e.length : ((t - s) % e.length + e.length) % e.length]);
function lc(e, t = e.map(ac)) {
  const n = t[0], o = [{ start: 0, forward: !0 }];
  let s = e[0], r = n.pos;
  for (let i = 1; i < e.length; i++) {
    const a = e[i], c = a.length;
    let l = t[i].pos;
    const f = Je(l, r);
    l = Je(l, ot(n.axis, We(f, n.axis)));
    const u = Je(r, l);
    let h = 1 / 0, d = 0, m = !0;
    const p = (y) => {
      let v = 0;
      for (let M = 0; M < c; M++) v += Ct(s[M], dt(a[y(M)], u));
      return v;
    };
    for (let y = 0; y < c; y++) {
      const v = p((x) => (y + x) % c);
      v < h && (h = v, d = y, m = !0);
      const M = p((x) => ((y - x) % c + c) % c);
      M < h && (h = M, d = y, m = !1);
    }
    const g = { start: d, forward: m };
    o.push(g), s = cc(a, g), r = l;
  }
  return o;
}
var Wr = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], nr = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], jt = (e) => [e.x, e.y, e.z], $o = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return t > 1e-15 ? [e[0] / t, e[1] / t, e[2] / t] : null;
}, en = (e, ...t) => {
  const n = [e[0], e[1], e[2]];
  for (const [o, s] of t)
    n[0] += o * s[0], n[1] += o * s[1], n[2] += o * s[2];
  return n;
};
function uc(e) {
  const t = e.bbox(), n = Math.max(1, t.diagonal), o = 1e-7 * n, s = { min: [1 / 0, 1 / 0, 1 / 0], max: [-1 / 0, -1 / 0, -1 / 0], tol: o };
  for (const r of e.vertices()) Dt(s, [r.x, r.y, r.z]);
  for (const r of e.edges({ seams: !0 })) Ef(r, s);
  for (const r of e.faces()) If(r, s);
  return Number.isFinite(s.min[0]) ? { min: s.min, max: s.max } : { min: [t.min.x, t.min.y, t.min.z], max: [t.max.x, t.max.y, t.max.z] };
}
function Dt(e, t) {
  for (let n = 0; n < 3; n++)
    t[n] < e.min[n] && (e.min[n] = t[n]), t[n] > e.max[n] && (e.max[n] = t[n]);
}
var Oo = (e, t) => t.some((n, o) => n < e.min[o] - e.tol || n > e.max[o] + e.tol), fc = (e, t) => t.some((n) => Oo(e, [n.x, n.y, n.z]));
function Ef(e, t) {
  Dt(t, jt(e.start)), Dt(t, jt(e.end));
  const n = e.geomType;
  if (n === "line" || n === "circle" && Sf(e, t)) return;
  let o = null;
  try {
    if (o = e.nurbs(), !fc(t, o.points)) return;
  } catch {
  }
  zi(n === "bspline" && o ? Af(o) : { t0: 0, t1: 1, spans: 1, at: (s) => jt(e.pointAt(s)) }, t);
}
function Sf(e, t) {
  const n = jt(e.arcCenter), o = $o(jt(e.normal)), s = e.radius;
  if (!o) return !1;
  for (const r of Wr) {
    const i = $o(en(r, [-nr(r, o), o]));
    if (i)
      for (const a of [1, -1]) {
        const c = en(n, [a * s, i]);
        Oo(t, c) && (e.isClosed || e.distanceTo(c) <= t.tol) && Dt(t, c);
      }
  }
  return !0;
}
function zi(e, t) {
  const n = Math.min(1024, Math.max(64, 8 * e.spans)), o = (e.t1 - e.t0) / n, s = [], r = (i) => i === n ? e.t1 : e.t0 + i * o;
  for (let i = 0; i <= n; i++) {
    const a = e.at(r(i));
    s.push(a), Dt(t, a);
  }
  for (let i = 0; i < 3; i++) for (const a of [1, -1]) {
    let c = 0;
    for (let f = 1; f <= n; f++) a * s[f][i] > a * s[c][i] && (c = f);
    Tf((f) => {
      const u = e.at(f);
      return Dt(t, u), a * u[i];
    }, r(Math.max(0, c - 1)), r(Math.min(n, c + 1)));
  }
}
function Tf(e, t, n) {
  const o = (Math.sqrt(5) - 1) / 2, s = 1e-12 * Math.max(1, Math.abs(t), Math.abs(n));
  let r = n - o * (n - t), i = t + o * (n - t), a = e(r), c = e(i);
  for (let l = 0; l < 60 && n - t > s; l++)
    a < c ? (t = r, r = i, a = c, i = t + o * (n - t), c = e(i)) : (n = i, i = r, c = a, r = n - o * (n - t), a = e(r));
}
function Af(e) {
  const t = e.degree, n = e.knots, o = e.points.length - 1, s = e.weights, r = e.points.map((u, h) => {
    const d = s ? s[h] : 1;
    return [u.x * d, u.y * d, u.z * d, d];
  }), i = n[t], a = n[o + 1];
  let c = 0;
  for (let u = t; u <= o; u++) n[u + 1] > n[u] && c++;
  const l = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]), f = (u) => {
    u = Math.min(a, Math.max(i, u));
    let h = t;
    for (; h < o && n[h + 1] <= u; ) h++;
    for (let m = 0; m <= t; m++) for (let p = 0; p < 4; p++) l[m][p] = r[m + h - t][p];
    for (let m = 1; m <= t; m++) for (let p = t; p >= m; p--) {
      const g = n[p + h - t], y = n[p + 1 + h - m] - g, v = y > 0 ? (u - g) / y : 0;
      for (let M = 0; M < 4; M++) l[p][M] = (1 - v) * l[p - 1][M] + v * l[p][M];
    }
    const d = l[t];
    return [d[0] / d[3], d[1] / d[3], d[2] / d[3]];
  };
  return { t0: i, t1: a, spans: Math.max(1, c), at: f };
}
function If(e, t) {
  const n = e.geomType;
  if (n === "plane" || n === "cylinder" || n === "cone" || n === "extrusion") return;
  const o = (s) => Oo(t, s) && e.distanceTo(s) <= t.tol;
  if (n === "sphere") return Nf(e, t, o);
  if (!(n === "torus" && kf(e, t, o)) && !e.isPlanar) {
    try {
      const s = e.nurbs();
      if (s.degrees[0] === 1 || s.degrees[1] === 1 || !fc(t, s.points.flat())) return;
    } catch {
    }
    _f(e, t);
  }
}
function Nf(e, t, n) {
  const o = jt(e.axis.origin), s = e.radius;
  for (const r of Wr) for (const i of [1, -1]) {
    const a = en(o, [i * s, r]);
    n(a) && Dt(t, a);
  }
}
function kf(e, t, n) {
  const o = e.axis, s = jt(o.origin), r = $o(jt(o.direction)), i = e.majorRadius, a = e.radius;
  if (!r) return !1;
  for (const c of Wr) {
    const l = $o(en(c, [-nr(c, r), r]));
    if (l && Math.abs(nr(c, r)) < 1 - 1e-12)
      for (const f of [1, -1]) for (const u of [1, -1]) {
        const h = en(s, [f * i, l], [u * a, c]);
        n(h) && Dt(t, h);
      }
    else Pf(s, r, i, a, t, n);
  }
  return !0;
}
function Pf(e, t, n, o, s, r) {
  const i = $o(Math.abs(t[0]) < 0.9 ? en([1, 0, 0], [-t[0], t]) : en([0, 1, 0], [-t[1], t])), a = [t[1] * i[2] - t[2] * i[1], t[2] * i[0] - t[0] * i[2], t[0] * i[1] - t[1] * i[0]];
  for (const c of [1, -1])
    if (Oo(s, en(e, [c * o, t])))
      for (let l = 0; l < 72; l++) {
        const f = 2 * Math.PI * l / 72, u = en(e, [n * Math.cos(f), i], [n * Math.sin(f), a], [c * o, t]);
        if (r(u)) {
          Dt(s, u);
          break;
        }
      }
}
function _f(e, t) {
  const o = [];
  for (let s = 0; s <= 24; s++) for (let r = 0; r <= 24; r++) o.push({ u: s / 24, v: r / 24, p: jt(e.positionAt(s / 24, r / 24)) });
  for (let s = 0; s < 3; s++) for (const r of [1, -1]) {
    const a = o.filter((l) => Oo(t, l.p)).sort((l, f) => r * f.p[s] - r * l.p[s]).find((l) => e.distanceTo(l.p) <= t.tol);
    if (!a) continue;
    Dt(t, a.p);
    const c = Cf(e, a, s, r, 1 / 24);
    e.distanceTo(c) <= t.tol && Dt(t, c);
  }
}
function Cf(e, t, n, o, s) {
  let { u: r, v: i } = t, a = o * t.p[n], c = t.p;
  for (let l = s; l > 1e-9; l /= 2)
    for (let f = !0, u = 0; f && u < 64; u++) {
      f = !1;
      for (const [h, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const m = Math.min(1, Math.max(0, r + h * l)), p = Math.min(1, Math.max(0, i + d * l)), g = jt(e.positionAt(m, p));
        o * g[n] > a && (r = m, i = p, a = o * g[n], c = g, f = !0);
      }
    }
  return c;
}
var Li = 1024, ln = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], pt = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], fs = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
function hc(e) {
  const n = 1e-9 * Math.max(1, ...e.flatMap((r) => r.map(Math.abs))), o = Of(e, n);
  if (o.length > Li) throw new F("unsupported", `Hull of ${o.length} distinct vertices exceeds the exact hull budget (${Li}).`);
  if (o.length < 4) throw new F("invalid-input", "A hull needs at least four non-coplanar points.");
  const s = Ff(o, n);
  return Rf(o, s, Math.min(n, 1e-9));
}
function Of(e, t) {
  const n = Math.max(t * 4, 1e-300), o = /* @__PURE__ */ new Map(), s = [];
  for (const r of e) {
    const i = r.map((l) => Math.floor(l / n));
    let a = !1;
    for (let l = -1; l <= 1 && !a; l++) for (let f = -1; f <= 1 && !a; f++) for (let u = -1; u <= 1 && !a; u++)
      for (const h of o.get(`${i[0] + l},${i[1] + f},${i[2] + u}`) ?? []) if (Math.hypot(...ln(r, h)) <= t) {
        a = !0;
        break;
      }
    if (a) continue;
    const c = i.join(",");
    (o.get(c) ?? o.set(c, []).get(c)).push(r), s.push(r);
  }
  return s;
}
function Bi(e, t, n, o) {
  const s = fs(ln(e[n], e[t]), ln(e[o], e[t])), r = Math.hypot(...s), i = r > 0 ? [s[0] / r, s[1] / r, s[2] / r] : [0, 0, 0], a = [(e[t][0] + e[n][0] + e[o][0]) / 3, (e[t][1] + e[n][1] + e[o][1]) / 3, (e[t][2] + e[n][2] + e[o][2]) / 3];
  return { v: [t, n, o], n: i, d: pt(i, a), area: r / 2, alive: !0 };
}
function Ff(e, t) {
  const n = e.length;
  let o = 0;
  for (let y = 1; y < n; y++) e[y][0] < e[o][0] && (o = y);
  let s = -1, r = -1;
  for (let y = 0; y < n; y++) {
    const v = Math.hypot(...ln(e[y], e[o]));
    v > r && (r = v, s = y);
  }
  let i = -1;
  r = -1;
  const a = ln(e[s], e[o]);
  for (let y = 0; y < n; y++) {
    const v = Math.hypot(...fs(a, ln(e[y], e[o])));
    v > r && (r = v, i = y);
  }
  if (!(r > t * Math.hypot(...a))) throw new F("invalid-input", "The hull is flat (all points collinear).");
  const c = Bi(e, o, s, i);
  let l = -1;
  r = -1;
  for (let y = 0; y < n; y++) {
    const v = Math.abs(pt(c.n, e[y]) - c.d);
    v > r && (r = v, l = y);
  }
  if (!(r > t)) throw new F("invalid-input", "The hull is flat (all points coplanar).");
  const f = [], u = /* @__PURE__ */ new Map(), h = (y, v, M) => {
    const x = Bi(e, y, v, M), w = f.length;
    return f.push(x), u.set(y * n + v, w), u.set(v * n + M, w), u.set(M * n + y, w), w;
  }, d = (y) => {
    const v = f[y];
    v.alive = !1;
    const [M, x, w] = v.v;
    for (const S of [M * n + x, x * n + w, w * n + M]) u.get(S) === y && u.delete(S);
  };
  pt(c.n, e[l]) - c.d > 0 ? (h(o, i, s), h(o, s, l), h(s, i, l), h(i, o, l)) : (h(o, s, i), h(o, l, s), h(s, l, i), h(i, l, o));
  const m = /* @__PURE__ */ new Set([o, s, i, l]), p = e.reduce((y, v) => [y[0] + v[0] / n, y[1] + v[1] / n, y[2] + v[2] / n], [0, 0, 0]), g = [...e.keys()].filter((y) => !m.has(y)).sort((y, v) => Math.hypot(...ln(e[v], p)) - Math.hypot(...ln(e[y], p)));
  for (const y of g) {
    const v = e[y];
    let M = -1, x = t;
    for (let b = 0; b < f.length; b++) {
      const E = f[b];
      if (!E.alive) continue;
      const A = pt(E.n, v) - E.d;
      A > x && (x = A, M = b);
    }
    if (M < 0) continue;
    const w = /* @__PURE__ */ new Set([M]), S = [M];
    for (; S.length; ) {
      const b = S.pop(), [E, A, P] = f[b].v;
      for (const [C, O] of [[E, A], [A, P], [P, E]]) {
        const z = u.get(O * n + C);
        z === void 0 || w.has(z) || pt(f[z].n, v) - f[z].d > t && (w.add(z), S.push(z));
      }
    }
    const T = [];
    for (const b of w) {
      const [E, A, P] = f[b].v;
      for (const [C, O] of [[E, A], [A, P], [P, E]]) {
        const z = u.get(O * n + C);
        (z === void 0 || !w.has(z)) && T.push([C, O]);
      }
    }
    for (const b of w) d(b);
    for (const [b, E] of T) h(b, E, y);
  }
  return f.filter((y) => y.alive);
}
function Rf(e, t, n) {
  const o = e.length, s = /* @__PURE__ */ new Map();
  t.forEach((h, d) => {
    const [m, p, g] = h.v;
    s.set(m * o + p, d), s.set(p * o + g, d), s.set(g * o + m, d);
  });
  const r = new Array(t.length).fill(-1), i = [], a = [...t.keys()].sort((h, d) => t[d].area - t[h].area);
  for (const h of a) {
    if (r[h] >= 0) continue;
    const { n: d, d: m } = t[h], p = i.length, g = [h];
    r[h] = p;
    for (let v = 0; v < g.length; v++) {
      const [M, x, w] = t[g[v]].v;
      for (const [S, T] of [[M, x], [x, w], [w, M]]) {
        const b = s.get(T * o + S);
        if (b === void 0 || r[b] >= 0) continue;
        const E = t[b];
        pt(E.n, d) < 1 - 1e-6 || E.v.some((A) => Math.abs(pt(d, e[A]) - m) > n) || (r[b] = p, g.push(b));
      }
    }
    const y = g.length > 1 ? Df(g.map((v) => t[v].v), o) : t[h].v.slice();
    if (y) i.push(y);
    else {
      r[h] = p, i.push(t[h].v.slice());
      for (const v of g.slice(1))
        r[v] = i.length, i.push(t[v].v.slice());
    }
  }
  const c = /* @__PURE__ */ new Map();
  for (const h of i) for (const d of h) c.set(d, (c.get(d) ?? 0) + 1);
  const l = i.map((h) => {
    const d = h.filter((m) => (c.get(m) ?? 0) > 2);
    return d.length >= 3 ? d : h;
  }), f = [...new Set(l.flat())].sort((h, d) => h - d), u = new Map(f.map((h, d) => [h, d]));
  return { points: f.map((h) => e[h]), faces: l.map((h) => h.map((d) => u.get(d))) };
}
function Df(e, t) {
  const n = /* @__PURE__ */ new Set();
  for (const [i, a, c] of e) for (const [l, f] of [[i, a], [a, c], [c, i]]) n.add(l * t + f);
  const o = /* @__PURE__ */ new Map();
  for (const i of n) {
    const a = Math.floor(i / t), c = i % t;
    if (!n.has(c * t + a)) {
      if (o.has(a)) return null;
      o.set(a, c);
    }
  }
  const s = o.keys().next().value, r = [s];
  for (let i = o.get(s); i !== s; i = o.get(i)) {
    if (i === void 0 || r.length > o.size) return null;
    r.push(i);
  }
  return r.length === o.size ? r : null;
}
function zf(e, t, n = 1e-9) {
  const o = [];
  for (const s of t) {
    const r = Lf(e, s);
    if (s.length === 3 || !r) {
      o.push([...s]);
      continue;
    }
    const i = s.reduce((a, c) => a + pt(r, e[c]), 0) / s.length;
    if (s.every((a) => Math.abs(pt(r, e[a]) - i) <= n)) {
      o.push([...s]);
      continue;
    }
    o.push(...Bf(e, s, r));
  }
  return o;
}
function Lf(e, t) {
  const n = [0, 0, 0];
  for (let s = 0; s < t.length; s++) {
    const r = e[t[s]], i = e[t[(s + 1) % t.length]];
    n[0] += (r[1] - i[1]) * (r[2] + i[2]), n[1] += (r[2] - i[2]) * (r[0] + i[0]), n[2] += (r[0] - i[0]) * (r[1] + i[1]);
  }
  const o = Math.hypot(...n);
  return o > 0 ? [n[0] / o, n[1] / o, n[2] / o] : null;
}
function Bf(e, t, n) {
  const o = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], s = fs(n, o), r = Math.hypot(...s), i = [s[0] / r, s[1] / r, s[2] / r], a = fs(n, i), c = new Map(t.map((m) => [m, [pt(e[m], i), pt(e[m], a)]])), l = (m, p, g) => {
    const [y, v] = c.get(m), [M, x] = c.get(p), [w, S] = c.get(g);
    return (M - y) * (S - v) - (x - v) * (w - y);
  }, f = (m, p, g, y) => l(p, g, m) >= 0 && l(g, y, m) >= 0 && l(y, p, m) >= 0, u = [...t], h = [];
  let d = 0;
  for (; u.length > 3 && d++ < 10 * t.length * t.length; ) {
    let m = !1;
    for (let p = 0; p < u.length; p++) {
      const g = u[(p + u.length - 1) % u.length], y = u[p], v = u[(p + 1) % u.length];
      if (!(l(g, y, v) <= 0) && !u.some((M) => M !== g && M !== y && M !== v && f(M, g, y, v))) {
        h.push([g, y, v]), u.splice(p, 1), m = !0;
        break;
      }
    }
    if (!m) break;
  }
  if (u.length > 3)
    for (let m = 1; m + 1 < u.length; m++) h.push([u[0], u[m], u[m + 1]]);
  else h.push(u);
  return h;
}
function Uf(e, t) {
  const n = Math.max(1, ...e.flatMap((s) => s.map(Math.abs))), o = 1e-9 * n;
  for (const s of t) {
    const r = [0, 0, 0];
    for (let l = 0; l < s.length; l++) {
      const f = e[s[l]], u = e[s[(l + 1) % s.length]];
      r[0] += (f[1] - u[1]) * (f[2] + u[2]), r[1] += (f[2] - u[2]) * (f[0] + u[0]), r[2] += (f[0] - u[0]) * (f[1] + u[1]);
    }
    const i = Math.hypot(...r);
    if (!(i > 0)) return !1;
    const a = [r[0] / i, r[1] / i, r[2] / i], c = pt(a, e[s[0]]);
    if (s.some((l) => Math.abs(pt(a, e[l]) - c) > o) || e.some((l) => pt(a, l) - c > o)) return !1;
  }
  return !0;
}
var Zt = (e) => [e.x, e.y, e.z], Ui = (e) => e._identity(), Gi = 48;
function Gf(e) {
  const t = e.degree, n = e.knots, o = e.points.length - 1, s = e.weights, r = e.points.map((l, f) => {
    const u = s ? s[f] : 1;
    return [l.x * u, l.y * u, l.z * u, u];
  }), i = n[t], a = n[o + 1], c = Array.from({ length: t + 1 }, () => [0, 0, 0, 0]);
  return (l) => {
    const f = Math.min(a, Math.max(i, i + l * (a - i)));
    let u = t;
    for (; u < o && n[u + 1] <= f; ) u++;
    for (let d = 0; d <= t; d++) for (let m = 0; m < 4; m++) c[d][m] = r[d + u - t][m];
    for (let d = 1; d <= t; d++) for (let m = t; m >= d; m--) {
      const p = n[m + u - t], g = n[m + 1 + u - d] - p, y = g > 0 ? (f - p) / g : 0;
      for (let v = 0; v < 4; v++) c[m][v] = (1 - y) * c[m - 1][v] + y * c[m][v];
    }
    const h = c[t];
    return [h[0] / h[3], h[1] / h[3], h[2] / h[3]];
  };
}
function jf(e, t) {
  const n = Zt(e.start), o = Zt(e.end);
  if (t === "line") return [n, o];
  let s = (a) => Zt(e.pointAt(a)), r = 16;
  if (t === "circle") {
    const a = e.length / (2 * Math.PI * Math.max(e.radius, 1e-12));
    r = Math.max(4, Math.min(Gi, Math.ceil(48 * a)));
  } else if (t === "bspline")
    try {
      const a = e.nurbs(), c = Gf(a), l = c(0), f = (u, h) => Math.hypot(u[0] - h[0], u[1] - h[1], u[2] - h[2]);
      s = f(l, n) <= f(l, o) ? c : (u) => c(1 - u), r = Math.max(8, Math.min(Gi, 4 * (a.points.length - a.degree)));
    } catch {
    }
  const i = [n];
  for (let a = 1; a < r; a++) i.push(s(a / r));
  return i.push(o), i;
}
function dc(e) {
  const t = [...e.faces()], n = /* @__PURE__ */ new Map(), o = t.map((r, i) => {
    n.set(Ui(r), i);
    const a = r.geomType, c = r.interiorPoint(), l = { index: i, name: r.name, surface: a, area: r.area, point: Zt(c), normal: Zt(r.normalAt(c)) };
    if (a === "cylinder" || a === "cone" || a === "sphere" || a === "torus") {
      const f = r.axis;
      return { ...l, radius: r.radius, axis: { origin: Zt(f.origin), direction: Zt(f.direction) } };
    }
    return l;
  }), s = [...e.edges()].map((r, i) => {
    const a = r.geomType, c = jf(r, a), l = [...r.faces()].map((u) => n.get(Ui(u))).filter((u) => u !== void 0), f = { index: i, curve: a, faces: l, length: r.length, closed: r.isClosed, points: c };
    return a === "circle" ? { ...f, radius: r.radius, center: Zt(r.arcCenter), axis: Zt(r.normal) } : f;
  });
  return { faces: o, edges: s };
}
function Vf(e, t) {
  const n = [...e.faces()];
  if (t.length !== n.length) throw new RangeError(`nameFaces: ${t.length} names for ${n.length} faces.`);
  const o = t.flatMap((r, i) => r === null ? [] : [i]);
  return o.length ? e._withFaceAttrs("named", o.map((r) => n[r]), null, o.map((r) => t[r])) : e;
}
function Yr(e, t) {
  const n = [...e.edges()];
  if (!t.length) throw new RangeError("Select at least one edge.");
  if (new Set(t).size !== t.length) throw new RangeError("Each edge may be selected once.");
  return t.map((o) => {
    if (!Number.isInteger(o) || o < 0 || o >= n.length) throw new RangeError(`Edge index ${o} is not an edge of this solid (it has ${n.length}).`);
    return n[o];
  });
}
var ji = 1e-6;
function mc(e, t, n, o) {
  const [s, r] = o;
  return s || r ? e.Spline([t, ...n], { tangents: [s ?? null, r ?? null] }) : e.Spline(t, ...n);
}
function or(e, t, n, o) {
  (!Number.isInteger(o) || o < 1 || o > 32) && L(`${e}: the degree must be a whole number from 1 to 32.`), (!Array.isArray(t) || t.length !== n + o + 1) && L(`${e}: ${n} control points of degree ${o} need ${n + o + 1} knots.`), he(`${e} knots`, ...t), t.some((s, r) => r > 0 && s < t[r - 1]) && L(`${e}: the knots must not decrease.`);
}
function pc(e, t, n) {
  const o = n.points.map((c) => Tt("NURBS point", c));
  or("A NURBS curve", n.knots, o.length, n.degree), n.weights && (n.weights.length !== o.length && L("A NURBS curve needs one weight per control point."), Ae("NURBS weights", ...n.weights));
  const s = e.Edge.fromNurbs({ degree: n.degree, knots: [...n.knots], points: o.map(ge), weights: n.weights ? [...n.weights] : null }), r = s.pointAt(0), i = s.pointAt(1), a = o.at(-1);
  return Math.hypot(r.x - t[0], r.y - t[1], r.z - t[2]) > ji && L("A NURBS curve must start where the path before it ends."), Math.hypot(i.x - a[0], i.y - a[1], i.z - a[2]) > ji && L("A NURBS curve must end at its last control point (repeat the end knots degree + 1 times)."), s;
}
function Xf(e, t, n) {
  if (n.kind === "line") {
    const o = ge(Tt("Curve point", n.to));
    return { edge: e.Line(t, o), to: o };
  }
  if (n.kind === "arc") {
    const o = ge(Tt("Curve point", n.to));
    return { edge: e.ThreePointArc(t, ge(Tt("Arc point", n.via)), o), to: o };
  }
  if (n.kind === "spline") {
    (!Array.isArray(n.through) || !n.through.length) && L("A spline needs at least one point.");
    const o = n.through.map((r) => ge(Tt("Spline point", r))), s = [n.startTangent, n.endTangent].map((r) => r && on("Spline tangent", r));
    return { edge: mc(e, t, o, s), to: o.at(-1) };
  }
  return n.kind === "nurbs" ? (n.curve?.points?.length || L("A NURBS curve needs control points."), { edge: pc(e, t, n.curve), to: ge(n.curve.points.at(-1)) }) : L(`Unknown curve segment kind '${n.kind}'.`);
}
function Hf(e, t) {
  (!Array.isArray(t.segments) || !t.segments.length) && L("A curve needs at least one segment.");
  let n = ge(Tt("Curve start", t.start));
  return t.segments.map((o) => {
    const { edge: s, to: r } = Xf(e, n, o);
    return n = r, s;
  });
}
var Kf = (e) => !!e && typeof e == "object" && "edgeIndices" in e;
function gc(e, t) {
  if ((!t || typeof t != "object") && L("A curve is { start, segments } or { body, edgeIndices }."), !Kf(t)) return Hf(e, t);
  try {
    return Yr(Hr(t.body), t.edgeIndices);
  } catch (n) {
    if (n instanceof RangeError) return L(n.message);
    throw n;
  }
}
function sr(e, t) {
  const n = gc(e, t);
  return n.length === 1 ? n[0] : new e.Wire(n);
}
function Wf(e) {
  if (e === void 0) return null;
  if (!Array.isArray(e) || e.length < 2) return L("The sweep scale must be [start, end] or [fraction, scale] pairs.");
  if (!Array.isArray(e[0]))
    return e.length !== 2 && L("The sweep scale must be [start, end] or [fraction, scale] pairs."), Ae("Sweep scale", ...e), [...e];
  const t = e;
  for (const [n, o] of t)
    he("Sweep scale fraction", n), (n < 0 || n > 1) && L("Sweep scale fractions run from 0 to 1."), Ae("Sweep scale", o);
  return t.some(([n], o) => o > 0 && n <= t[o - 1][0]) && L("Sweep scale fractions must increase."), t.map(([n, o]) => [n, o]);
}
function Yf(e) {
  const { up: t, twist: n, anchor: o, orient: s, corners: r } = e, i = {};
  t === "fixed" ? i.translational = !0 : t === "frenet" ? i.up = "frenet" : t !== void 0 && (i.up = on("Sweep up direction", t)), n !== void 0 && (he("Sweep twist", n), i.twist = n);
  const a = Wf(e.scale);
  return a && (i.scale = a), o === "origin" ? i.anchor = [0, 0, 0] : o === "centre" ? i.anchor = "center" : o !== void 0 && ((!Array.isArray(o) || o.length !== 2) && L("The sweep anchor must be 'centre', 'origin' or a 2D point."), he("Sweep anchor", ...o), i.anchor = [o[0], o[1], 0]), s !== void 0 && (i.orient = s), r !== void 0 && r !== "mitre" && r !== "pieces" && L("Sweep corners must be 'mitre' or 'pieces'."), r !== void 0 && (i.sharpCorners = r === "mitre"), i;
}
var Vi = (e) => Array.isArray(e);
function Zf({ sm: e, solid: t }, n, o, s) {
  if (Vi(o)) {
    o.length < 2 && L("A sweep rail needs at least two points.");
    for (const i of o) he("Sweep rail points", ...i);
  } else (!o || typeof o != "object") && L("A sweep rail is a list of points or { start, segments }.");
  const r = Yf(s);
  return G("sweep", () => e.scope(() => {
    const i = Vi(o) ? o.length === 2 ? e.Line(ge(o[0]), ge(o[1])) : e.Polyline(o.map(ge)) : sr(e, o);
    return t("sweep", e.sweep(Ue(n), i, r));
  }));
}
function qf(e) {
  const t = e.length;
  if (t < 4) return null;
  let n = 1;
  for (const s of e) n = Math.max(n, Math.abs(s[0]), Math.abs(s[1]));
  const o = Jf(e, 1e-9 * n);
  for (let s = 0; s < t; s++) {
    for (let r = s + 2; r < t; r++) {
      const i = s === 0 && r === t - 1 ? null : o.edgesCross(s, r);
      if (i) return { edges: [s, r], at: i };
    }
    for (let r = 0; r < t; r++) if (o.passesThrough(s, r)) return { edges: [s, (r - 1 + t) % t], at: [e[r][0], e[r][1]] };
  }
  return null;
}
function Jf(e, t) {
  const n = e.length, o = (a) => e[(a % n + n) % n], s = (a, c, l) => {
    const f = Math.hypot(c[0] - a[0], c[1] - a[1]), u = f <= t ? 0 : ((c[0] - a[0]) * (l[1] - a[1]) - (c[1] - a[1]) * (l[0] - a[0])) / f;
    return Math.abs(u) <= t ? 0 : Math.sign(u);
  }, r = (a, c, l) => {
    const f = Math.hypot(c[0] - a[0], c[1] - a[1]), u = ((l[0] - a[0]) * (c[0] - a[0]) + (l[1] - a[1]) * (c[1] - a[1])) / f;
    return u > t && u < f - t;
  }, i = (a, c, l, f) => {
    for (let u = 1; u < n; u++) {
      const h = s(a, c, o(l + f * u));
      if (h) return h;
    }
    return 0;
  };
  return {
    /** Where edges i and j cross in their interiors, or null. */
    edgesCross(a, c) {
      const l = o(a), f = o(a + 1), u = o(c), h = o(c + 1);
      if (s(l, f, u) * s(l, f, h) >= 0 || s(u, h, l) * s(u, h, f) >= 0) return null;
      const d = (f[0] - l[0]) * (h[1] - u[1]) - (f[1] - l[1]) * (h[0] - u[0]), m = ((u[0] - l[0]) * (h[1] - u[1]) - (u[1] - l[1]) * (h[0] - u[0])) / d;
      return [l[0] + m * (f[0] - l[0]), l[1] + m * (f[1] - l[1])];
    },
    /** Whether vertex k lies inside edge i and the outline passes there from one side to the other. */
    passesThrough(a, c) {
      if (c === a || c === (a + 1) % n) return !1;
      const l = o(a), f = o(a + 1), u = o(c);
      return s(l, f, u) !== 0 || !r(l, f, u) ? !1 : i(l, f, c, -1) * i(l, f, c, 1) < 0;
    }
  };
}
var et = (e) => [e[0], e[1], 0];
function Qf(e, t) {
  return e.kind === "spline" ? t("Spline point", e.through.at(-1) ?? L("A spline needs at least one point.")) : e.kind === "nurbs" ? t("NURBS point", e.points?.at(-1) ?? L("A NURBS curve needs control points.")) : t("Path point", e.to);
}
function eh(e, t, n) {
  let o = t;
  const s = [], r = (i, a) => ((!Array.isArray(a) || a.length !== 2) && L(`${i} must be a 2D point.`), he(i, a[0], a[1]), a);
  for (const i of n) {
    const a = Qf(i, r);
    i.kind === "line" ? s.push(e.Line(et(o), et(a))) : i.kind === "arc" ? s.push(e.ThreePointArc(et(o), et(r("Arc point", i.via)), et(a))) : i.kind === "radiusArc" ? (he("Arc radius", i.radius), s.push(e.RadiusArc(et(o), et(a), i.radius))) : i.kind === "sagittaArc" ? (he("Arc sagitta", i.sagitta), s.push(e.SagittaArc(et(o), et(a), i.sagitta))) : i.kind === "spline" ? s.push(mc(e, et(o), i.through.map((c) => et(r("Spline point", c))), [i.startTangent, i.endTangent].map((c) => c && et(r("Spline tangent", c))))) : i.kind === "nurbs" ? s.push(pc(e, et(o), { ...i, points: i.points.map((c) => et(r("NURBS point", c))) })) : L(`Unknown path segment kind '${i.kind}'.`), o = a;
  }
  return Math.hypot(o[0] - t[0], o[1] - t[1]) > 1e-9 && s.push(e.Line(et(o), et(t))), s;
}
function Xi(e, t) {
  const n = qf(t);
  if (!n) return;
  const [o, s] = n.at.map((r) => +r.toPrecision(6));
  L(`The ${e} crosses itself at (${o}, ${s}), so it bounds no region. Reorder its points so no edges cross, or give each region its own contour.`);
}
function th(e) {
  const t = [];
  for (const n of e) {
    const o = n.pointAt(0), s = n.pointAt(1), i = Math.abs(n.length - Math.hypot(s.x - o.x, s.y - o.y)) <= 1e-9 * Math.max(1, n.length) ? 1 : 32;
    for (let a = 0; a < i; a++) {
      const c = a ? n.pointAt(a / i) : o;
      t.push([c.x, c.y]);
    }
  }
  return t;
}
function nh(e) {
  return {
    polygon(t) {
      (!Array.isArray(t) || !t.length) && L("A polygon profile needs at least one contour.");
      for (const n of t) {
        (!Array.isArray(n) || n.length < 3) && L("Each polygon contour needs at least three points.");
        for (const o of n) he("Polygon points", o[0], o[1]);
        Xi("polygon contour", n);
      }
      return G("Polygon", () => {
        const n = t.map((s) => e.Polygon(s.map((r) => [r[0], r[1]]))).sort((s, r) => r.area - s.area), o = t.length === 1 ? t[0].filter((s, r, i) => r < i.length - 1 || s[0] !== i[0][0] || s[1] !== i[0][1]) : void 0;
        return it(n.length === 1 ? n[0] : e.xor(n[0], ...n.slice(1)), void 0, o?.map((s) => [s[0], s[1], 0]));
      });
    },
    circle(t) {
      return Ae("Circle radius", t), G("Circle", () => it(e.Circle(t)));
    },
    rectangle(t, n, o) {
      return Ae("Rectangle size", t, n), G("Rectangle", () => it(o ? e.Rectangle(t, n) : e.Rectangle(t, n, { align: "min" })));
    },
    roundedRectangle(t, n, o) {
      return Ae("Rounded rectangle size and radius", t, n, o), o >= Math.min(t, n) / 2 && L("The corner radius must be below half the short side."), G("RoundedRectangle", () => it(e.RoundedRectangle(t, n, o)));
    },
    path(t, n) {
      return (!Array.isArray(n) || !n.length) && L("A path profile needs at least one segment."), he("Path start", ...Array.isArray(t) ? t : [NaN]), G("path", () => {
        const o = eh(e, t, n), s = th(o);
        Xi("path outline", s);
        const r = s.length === o.length ? s.map(([i, a]) => [i, a, 0]) : void 0;
        return it(e.makeFace(new e.Wire(o)), new e.Wire(o), r);
      });
    },
    text(t, n) {
      (typeof t != "string" || !t.length) && L("Text must be a non-empty string."), Ae("Text size", n);
      try {
        return it(e.Text(t, n));
      } catch (o) {
        if (o instanceof e.FontError) throw new F("unsupported", `Text needs a font, and this package ships none (the upstream default font is left out): ${o.message}`, { cause: o });
        return G("Text", () => {
          throw o;
        });
      }
    },
    union: (t, ...n) => G("fuse (2D)", () => it(n.length ? e.fuse(Ue(t), ...n.map(Ue)) : Ue(t))),
    subtract: (t, ...n) => G("cut (2D)", () => it(n.length ? e.cut(Ue(t), ...n.map(Ue)) : Ue(t))),
    intersect: (t, ...n) => G("intersect (2D)", () => it(n.length ? e.intersect(Ue(t), ...n.map(Ue)) : Ue(t))),
    hull: (...t) => (t.length || L("A hull needs at least one profile."), G("Hull (2D)", () => it(e.Hull(...t.map(Ue))))),
    translate: (t, [n, o]) => (he("Profile offset", n, o), G("translate (2D)", () => it(Ue(t).translate([n, o, 0])))),
    rotate: (t, n) => (he("Profile angle", n), G("rotate (2D)", () => it(Ue(t).rotate(e.Axis.Z, n)))),
    scale: (t, [n, o]) => (he("Profile scale", n, o), (n === 0 || o === 0) && L("A zero profile scale flattens the profile."), G("scale (2D)", () => it(Ue(t).scale([n, o, 1])))),
    offset: (t, n, o) => (he("Profile offset distance", n), G("offset (2D)", () => it(e.offset(Ue(t), n, { corners: o ? "round" : "sharp" })))),
    bounds: (t) => {
      const n = Ue(t).bbox();
      return { min: [n.min.x, n.min.y], max: [n.max.x, n.max.y] };
    },
    area: (t) => G("area (2D)", () => Ue(t).area)
  };
}
var oo = (e) => [e.x, e.y, e.z], hs = 1e5;
function bc(e, t, n) {
  return !Array.isArray(t) || t.length < n || t.some((o) => !Array.isArray(o) || o.length !== t[0].length) || t[0].length < n ? L(`${e} needs at least ${n} x ${n} points, in rows of equal length.`) : (t.length * t[0].length > hs && L(`${e} takes at most ${hs.toLocaleString("en")} points.`), t.map((o) => o.map((s) => ge(Tt(`${e} points`, s)))));
}
function oh({ sm: e, sheet: t }) {
  return {
    grid: (n, o = {}) => {
      const s = bc("A surface grid", n, 4);
      return G("surface", () => t("surface", e.surface(s, { interpolate: o.interpolate ?? !0 })));
    },
    fitPoints: (n, o = {}) => {
      (!Array.isArray(n) || n.length < 4 || n.length > hs) && L(`A point cloud needs from 4 to ${hs.toLocaleString("en")} points.`);
      const s = n.map((i) => ge(Tt("Cloud points", i))), r = sh(o);
      return G("surface", () => {
        const [i, a] = e.surface(s, { ...r, report: !0 }), c = { maxDistance: a.maxDistance, rmsDistance: a.rmsDistance, distances: [...a.distances] };
        return { sheet: t("surface", i), report: c };
      });
    },
    nurbs: (n) => {
      const o = rh(n);
      return G("nurbsSurface", () => t("nurbsSurface", e.Shell.fromNurbs(o)));
    },
    ruled: (n, o) => G("ruled", () => e.scope(() => t("ruled", e.ruled(sr(e, n), sr(e, o))))),
    fill: (n, o = {}) => {
      (!Array.isArray(n) || !n.length) && L("A fill needs the curves around it.");
      const s = o.tangent ?? n.every((r) => "edgeIndices" in r);
      return G("fill", () => e.scope(() => t("fill", e.fill(n.flatMap((r) => gc(e, r)), { tangent: s }))));
    },
    facesOf: (n, o) => G("stitch", () => {
      const s = Es(Hr(n), o), r = e.stitch(...s);
      return r instanceof e.Part && L("These faces close around a volume: they are a solid, not a sheet."), t("stitch", r);
    })
  };
}
function sh({ controls: e, smoothing: t }) {
  const n = e === void 0 ? [] : typeof e == "number" ? [e] : [...e];
  return (n.some((o) => !Number.isInteger(o) || o < 4 || o > 64) || n.length > 2) && L("A fitted surface takes from 4 to 64 control points each way."), t !== void 0 && !(t >= 0 && t <= 1) && L("The smoothing must lie between 0 and 1."), { ...e === void 0 ? {} : { controls: typeof e == "number" ? e : [e[0], e[1]] }, ...t === void 0 ? {} : { smoothing: t } };
}
function rh(e) {
  if (!e || !Array.isArray(e.degrees) || !Array.isArray(e.knots)) return L("NURBS surface data is { degrees, knots, points, weights }.");
  const t = bc("A NURBS surface", e.points, 2), [n, o] = e.degrees;
  or("A NURBS surface along u", e.knots[0], t.length, n), or("A NURBS surface along v", e.knots[1], t[0].length, o);
  const s = e.weights ?? null;
  if (s) {
    (s.length !== t.length || s.some((r) => r.length !== t[0].length)) && L("A NURBS surface needs one weight per control point, in the same rows.");
    for (const r of s) Ae("NURBS weights", ...r);
  }
  return { degrees: [n, o], knots: [[...e.knots[0]], [...e.knots[1]]], points: t, weights: s?.map((r) => [...r]) ?? null };
}
function ih({ sm: e, sheet: t, solid: n }) {
  return {
    stitch: (o, s = {}) => ((!Array.isArray(o) || !o.length) && L("Stitching needs at least one sheet."), s.tolerance !== void 0 && Ae("Stitch tolerance", s.tolerance), G("stitch", () => {
      const [r, i] = e.stitch(...o.map(nt), { tolerance: s.tolerance ?? null, report: !0 }), a = { sewnEdges: i.sewnEdges, openEdges: i.openEdges, maxGap: i.maxGap, turnedFaces: i.turnedFaces, tolerance: i.tolerance };
      return r instanceof e.Part ? { kind: "solid", solid: Rt(r), report: a } : { kind: "sheet", sheet: t("stitch", r), report: a };
    })),
    fillet: (o, s, r, i = {}) => {
      Ae("Surface fillet radius", r);
      const { radius2: a, shape: c = "round", sides: l = [1, 1], trim: f = !1 } = i;
      return c !== "round" && c !== "chamfer" && L("A surface fillet's shape must be 'round' or 'chamfer'."), a !== void 0 && (Ae("Surface fillet radius2", a), c !== "chamfer" && L("Only a chamfer takes a second distance.")), (!Array.isArray(l) || l.length !== 2 || l.some((u) => u !== 1 && u !== -1)) && L("The sides of a surface fillet are 1 or -1, one per face."), G("surfaceFillet", () => t("surfaceFillet", e.surfaceFillet(nt(o), nt(s), r, { radius2: a ?? null, shape: c, sides: [l[0], l[1]], trim: f })));
    },
    thicken: (o, s, r = {}) => (he("Sheet thickness", s), s === 0 && L("The sheet thickness must not be 0."), G("thicken", () => n("thicken", e.thicken(nt(o), s, { both: r.both ?? !1 })))),
    split: (o, s) => G("split", () => {
      const [r, i] = e.split(ie(o), nt(s), "both");
      return [n("split", r), n("split", i)];
    }),
    trim: (o, s, r) => (r !== "outside" && r !== "inside" && L("Trim keeps the part 'outside' or 'inside' the solid."), G("trim", () => {
      const i = nt(o), a = ie(s), c = r === "outside" ? e.cut(i, a) : e.intersect(i, a);
      return [...c.faces()].length || L(`Nothing of the sheet lies ${r} the solid.`), t("trim", c);
    }))
  };
}
function ah({ sm: e }) {
  return {
    translate: (t, n) => (he("Translation", ...n), G("translate", () => lo(nt(t).translate(ge(n))))),
    rotate: (t, n, o, s = [0, 0, 0]) => {
      const r = on("Rotation axis", n);
      return he("Rotation angle and pivot", o, ...s), G("rotate", () => lo(nt(t).rotate(new e.Axis(ge(s), r), o)));
    },
    mirror: (t, n, o = [0, 0, 0]) => {
      const s = on("Mirror normal", n);
      return he("Mirror origin", ...o), G("mirror", () => lo(nt(t).mirror(new e.Plane(ge(o), void 0, s))));
    },
    scale: (t, n) => (he("Scale factors", ...n), n.some((o) => o === 0) && L("A zero scale factor flattens the sheet."), G("scale", () => lo(nt(t).scale(ge(n), [0, 0, 0]))))
  };
}
function ch({ sm: e }, t) {
  const n = (o, s) => Es(Hr(o), [s])[0];
  return {
    area: (o) => G("area", () => nt(o).area),
    // The box takes its points from faces, edges and vertices, which a sheet has as a solid does.
    bbox: (o) => G("bbox", () => uc(nt(o))),
    problems: (o) => G("check", () => nt(o).check().map((s) => s.message)),
    topology: (o) => G("topology", () => e.scope(() => dc(nt(o)))),
    tessellate: (o, s = {}) => {
      const { tolerance: r, angle: i } = t(s);
      return G("mesh", () => e.scope(() => {
        const a = nt(o).mesh(r, i), c = Float64Array.from(a.vertices), l = Uint32Array.from(a.triangles);
        return { positions: c, normals: rc(c, l), indices: l };
      }));
    },
    exportStep: (o, s = {}) => {
      const r = s.name ?? "sheet";
      return (typeof r != "string" || !r || r.length > 1e3) && L("The sheet name must have 1 to 1,000 characters."), G("toStep", () => e.toStep(nt(o), { name: r }));
    },
    nurbsOf: (o, s) => G("nurbs", () => {
      const r = n(o, s).nurbs();
      return { degrees: [r.degrees[0], r.degrees[1]], knots: [[...r.knots[0]], [...r.knots[1]]], points: r.points.map((i) => i.map(oo)), weights: r.weights?.map((i) => [...i]) ?? null };
    }),
    curvatureAt: (o, s, r) => {
      const i = r === void 0 ? null : ge(Tt("Curvature point", r));
      return G("curvatureAt", () => {
        const a = n(o, s).curvatureAt(i);
        return { k1: a.k1, k2: a.k2, direction1: oo(a.dir1), direction2: oo(a.dir2), normal: oo(a.normal), point: oo(a.point), mean: a.mean, gaussian: a.gaussian };
      });
    }
  };
}
function lh(e, t) {
  return { ...oh(e), ...ih(e), ...ah(e), ...ch(e, t) };
}
var Eo = (e) => [e.x, e.y, e.z], uh = 0.44, Hi = 0.11, fh = (e, t) => Math.min(0.5, Math.max(0, (0.65 + 0.5 * Math.log10(e / t)) / 2));
function mo(e) {
  return (typeof e != "number" || !(e >= 0 && e <= 1)) && L(`A K-factor lies between 0 and 1 (got ${String(e)}).`), e;
}
function yc(e) {
  if (e === void 0) return null;
  if (typeof e == "number") return mo(e);
  if (e === "din6935") return e;
  if (Array.isArray(e)) {
    const n = e;
    (!n.length || n.some((o) => !Array.isArray(o) || o.length !== 2)) && L("A K-factor table holds [radius / thickness, k] pairs.");
    for (const [o, s] of n)
      Ae("K-factor table ratios", o), mo(s);
    return n.map(([o, s]) => [o, s]);
  }
  const t = e?.byRadius;
  return !t || typeof t != "object" ? L("The K-factor must be a number, 'din6935', [radius / thickness, k] pairs or { byRadius }.") : new Map(Object.entries(t).map(([n, o]) => (Ae("K-factor radii", Number(n)), [Number(n), mo(o)])));
}
var Ki = (e) => e === void 0 ? {} : { kFactor: mo(e) };
function Wi(e) {
  he("Bend radius", e), e < Hi && L(`The inside bend radius must be at least ${Hi} mm.`);
}
function Yi(e, t) {
  try {
    return Yr(e, t);
  } catch (n) {
    if (n instanceof RangeError) return L(n.message);
    throw n;
  }
}
var wc = (e) => ({
  angle: e.angle,
  radius: e.radius,
  thickness: e.thickness,
  kFactor: e.kFactor,
  length: e.length,
  allowance: e.allowance,
  axis: e.axis ? { origin: Eo(e.axis.origin), direction: Eo(e.axis.direction) } : null
});
function hh(e) {
  const t = e.line ?? L("The flat pattern gives a bend without a line.");
  return { ...wc(e), line: [Eo(t.start), Eo(t.end)], direction: e.direction === "down" ? "down" : "up" };
}
function Zi(e, t) {
  return { kFactor: yc(t.kFactor), fixed: t.fixedFace === void 0 ? null : Es(e, [t.fixedFace])[0] };
}
function dh({ sm: e, solid: t }) {
  const n = (o, s, r) => {
    if (s && typeof s == "object" && "edgeIndex" in s) return Yi(o, [s.edgeIndex])[0];
    if (!Array.isArray(s) || s.length !== 2) return L("A fold line is two points or { edgeIndex }.");
    const [i, a] = s.map((l) => ge(Tt("Fold line points", l))), c = [a[0] - i[0], a[1] - i[1], a[2] - i[2]];
    return Math.hypot(...c) > 1e-9 || L("The two points of a fold line must differ."), r ? e.Line(i, a) : new e.Axis(i, c);
  };
  return {
    fold: (o, s, r, i) => {
      he("Fold angle", r), (r === 0 || Math.abs(r) > 180) && L("The fold angle must lie between -180 and 180 degrees and not be 0."), Wi(i?.radius);
      const { radius: a, kFactor: c, partial: l = !1 } = i, f = i.fixed === void 0 ? null : ge(Tt("Fixed point", i.fixed));
      return G("fold", () => {
        const u = ie(o);
        return t("fold", e.fold(u, n(u, s, l), r, { radius: a, ...Ki(c), fixed: f, partial: l }));
      });
    },
    flange: (o, s, r, i) => {
      Ae("Flange length", r), Wi(i?.radius);
      const { radius: a, angle: c = 90, kFactor: l } = i;
      return he("Flange angle", c), (c === 0 || Math.abs(c) >= 180) && L("The flange angle must lie between -180 and 180 degrees and not be 0."), G("flange", () => {
        const f = ie(o), u = Yi(f, s);
        return t("flange", e.flange(f, u.length === 1 ? u[0] : new e.ShapeList(...u), r, { radius: a, angle: c, ...Ki(l) }));
      });
    }
  };
}
function mh(e, t) {
  const n = e.includes(`\r
`) ? `\r
` : `
`, o = e.split(n), s = [];
  for (let g = 0; g + 1 < o.length; g += 2) s.push([o[g], o[g + 1]]);
  const r = (g, y, v) => s[g]?.[0].trim() === y && (v === void 0 || s[g][1] === v), i = (g, y, v) => {
    for (let M = g; M < s.length; M++) if (r(M, y, v)) return M;
    throw new Error(`the DXF writer wrote no ${v}`);
  };
  let a = 0;
  for (let g = i(0, "2", "ENTITIES"); !r(g, "0", "ENDSEC"); g++) r(g, "8", "0") && (s[g][1] = t[a++] ?? "0");
  if (a !== t.length) throw new Error(`the DXF writer wrote ${a} bend lines of ${t.length}`);
  const c = i(0, "2", "LAYER"), l = i(c, "2", "0"), f = i(0, "9", "$HANDSEED") + 1;
  let u = l, h = l + 1;
  for (; !r(u, "0"); ) u--;
  for (; !r(h, "0"); ) h++;
  let d = parseInt(s[f][1], 16);
  const m = [...new Set(t)].flatMap((g) => s.slice(u, h).map(([y, v]) => [y, y.trim() === "5" ? (d++).toString(16).toUpperCase() : y.trim() === "2" ? g : v])), p = s.findIndex((g, y) => y > c && r(y, "70"));
  return s[p][1] = String(Number(s[p][1]) + new Set(t).size), s[f][1] = d.toString(16).toUpperCase(), s.splice(h, 0, ...m), s.flat().join(n) + n;
}
function ph({ sm: e, solid: t }) {
  return {
    bends: (n, o = {}) => G("bends", () => ie(n).bends({ kFactor: yc(o.kFactor) }).map(wc)),
    unfold: (n, o = {}) => G("unfold", () => {
      const s = ie(n);
      return t("unfold", e.unfold(s, Zi(s, o)));
    }),
    flatPattern: (n, o = {}) => G("flatPattern", () => {
      const s = ie(n), r = e.flatPattern(s, Zi(s, o)), i = Rt(r.part), a = it(r.outline);
      return {
        solid: i,
        outline: a,
        bends: r.bends.map(hh),
        thickness: r.thickness,
        kFactor: r.kFactor,
        size: Eo(r.size),
        dispose: () => {
          i.dispose(), a.dispose();
        }
      };
    }),
    flatPatternDxf: (n, o = {}) => {
      const { unit: s = "mm", curves: r = "exact", bendLines: i = !0 } = o;
      return ["mm", "cm", "m", "inch", "ft"].includes(s) || L("The DXF unit must be mm, cm, m, inch or ft."), r !== "exact" && r !== "arcs" && L("DXF curves must be 'exact' or 'arcs'."), G("toDxf", () => e.scope(() => {
        const a = i ? n.bends : [], c = e.toDxf([Ue(n.outline).named("OUTLINE"), ...a.map((l) => e.Line(ge(l.line[0]), ge(l.line[1])))], { unit: s, curves: r });
        return a.length ? mh(c, a.map((l) => l.direction === "up" ? "BEND_UP" : "BEND_DOWN")) : c;
      }));
    }
  };
}
function gh({ sm: e }) {
  const t = (n, o) => {
    Ae("Bend angle, radius and thickness", n, o?.radius, o?.thickness);
    const { radius: s, thickness: r } = o;
    return { radius: s, thickness: r, kFactor: o.kFactor === "din6935" ? fh(s, r) : mo(o.kFactor ?? uh) };
  };
  return {
    bendAllowance: (n, o) => {
      const s = t(n, o);
      return G("bendAllowance", () => e.bendAllowance(n, s));
    },
    bendDeduction: (n, o) => {
      const s = t(n, o);
      return n >= 180 && L("A bend deduction exists below 180 degrees only."), G("bendDeduction", () => e.bendDeduction(n, s));
    }
  };
}
var bh = (e) => ({ ...dh(e), ...ph(e), ...gh(e) }), yh = 0.01, wh = 10, xh = "MIT AND Apache-2.0", xn = 65536, rr, Pn, Mh = () => new URL("" + new URL("smlibwasm-BqML84lg.wasm", import.meta.url).href, import.meta.url);
async function vh(e) {
  if (e.wasmModule) return e.wasmModule;
  if (e.wasmBinary) return e.wasmBinary;
  const t = Mh(), n = e.locateFile ? e.locateFile("smlibwasm.wasm", new URL(".", t).href) : t.href, o = !!globalThis.process?.versions?.node;
  if (n.startsWith("file:") || o && !/^[a-z]+:/i.test(n)) {
    const { readFile: r } = await import("../geometry.worker-DTWwnw9B.js").then(function(a) {
      return a.dE;
    }), { fileURLToPath: i } = await import("../geometry.worker-DTWwnw9B.js").then(function(a) {
      return a.dE;
    });
    return r(n.startsWith("file:") ? i(n) : n);
  }
  const s = await fetch(n);
  if (!s.ok) throw new Error(`fetching ${n}: ${s.status} ${s.statusText}`);
  return new Uint8Array(await s.arrayBuffer());
}
var Kt = { module: "a", name: "D" };
function $h(e, t, n) {
  const o = Math.floor(t / xn);
  return (s, r) => {
    let i;
    const a = s[Kt.module], c = a?.[Kt.name];
    return a && typeof c == "function" && (a[Kt.name] = (l) => {
      i = l >>> 0;
      try {
        return c(l);
      } finally {
        i = void 0;
      }
    }), (async () => {
      if (!a || typeof c != "function") throw new Error(`the loader has no heap-resize import ${Kt.module}.${Kt.name} to hold the memory ceiling with`);
      const l = await vh(e), f = l instanceof WebAssembly.Module ? l : await WebAssembly.compile(l);
      if (!WebAssembly.Module.imports(f).some((m) => m.module === Kt.module && m.name === Kt.name && m.kind === "function"))
        throw new Error(`the module imports no function ${Kt.module}.${Kt.name}: it is not the pinned smlibwasm build`);
      const u = await WebAssembly.instantiate(f, s), h = Object.values(u.exports).find((m) => m instanceof WebAssembly.Memory);
      if (!h) throw new Error("the module exports no memory");
      if (h.buffer.byteLength > o * xn) throw new Error(`the memory ceiling ${t} bytes is below the module's initial ${h.buffer.byteLength} bytes`);
      const d = h.grow.bind(h);
      Object.defineProperty(h, "grow", {
        configurable: !0,
        value: (m) => {
          const p = h.buffer.byteLength / xn;
          if (i === void 0 || Math.ceil(i / xn) > o || p >= o) throw new RangeError(`WebAssembly memory ceiling of ${o * xn} bytes reached`);
          return d(Math.min(m, o - p));
        }
      }), r(u);
    })().catch((l) => n(l instanceof Error ? l : new Error(String(l)))), {};
  };
}
async function Eh(e) {
  const { init: t } = await import("./chunk-WNM5TYC5-5-A5LTcp.js").then(function(r) {
    return r.c;
  }), { maxMemoryBytes: n, ...o } = e, s = { ...o };
  delete s.guardSeconds;
  try {
    if (n === void 0) return await t(s);
    (!(n > 0) || !Number.isFinite(n)) && L("maxMemoryBytes must be a positive number of bytes.");
    const r = Math.floor(n / xn) * xn;
    if (Pn)
      return r !== Pn.bytes && L(`The kernel was loaded with a memory ceiling of ${Pn.bytes} bytes; it loads once per process or worker.`), await Pn.loaded;
    let i = () => {
    };
    const a = new Promise((l, f) => {
      i = f;
    }), c = Promise.race([t({ instantiateWasm: $h(s, n, i) }), a]);
    Pn = { bytes: r, loaded: c };
    try {
      const l = await c;
      return rr = r, l;
    } catch (l) {
      throw Pn = void 0, l;
    }
  } catch (r) {
    throw r instanceof F ? r : new F("invalid-input", `Could not load SMLib: ${r instanceof Error ? r.message : String(r)}`, { cause: r });
  }
}
var ir = (e) => {
  const t = e.tolerance ?? yh, n = e.angleDeg ?? wh;
  return Ae("Tessellation tolerance and angle", t, n), { tolerance: t, angle: n };
};
function Sh({ sm: e, solid: t }) {
  return {
    box(n) {
      return Ae("Box size", ...n), G("Box", () => t("Box", e.Box(n[0], n[1], n[2])));
    },
    cylinder(n, o) {
      return Ae("Cylinder radius and height", n, o), G("Cylinder", () => t("Cylinder", e.Cylinder(n, o)));
    },
    cone(n, o, s) {
      return he("Cone radii", n, o), Ae("Cone height", s), (n < 0 || o < 0 || !(n > 0 || o > 0)) && L("Cone radii must be non-negative and not both zero."), G("Cone", () => t("Cone", n === o ? e.Cylinder(n, s) : e.Cone(n, o, s)));
    },
    sphere(n) {
      return Ae("Sphere radius", n), G("Sphere", () => t("Sphere", e.Sphere(n)));
    },
    torus(n, o) {
      return Ae("Torus radii", n, o), o >= n && L("The tube radius must be smaller than the major radius."), G("Torus", () => t("Torus", e.Torus(n, o)));
    },
    polyhedron(n, o) {
      (!Array.isArray(n) || n.length < 4 || !Array.isArray(o) || o.length < 4) && L("A polyhedron needs at least four points and four faces.");
      for (const s of n) he("Polyhedron points", s[0], s[1], s[2]);
      for (const s of o) (!Array.isArray(s) || s.length < 3 || s.some((r) => !Number.isInteger(r) || r < 0 || r >= n.length)) && L("Polyhedron faces must index at least three existing points.");
      return G("stitch (polyhedron)", () => e.scope(() => {
        const s = zf(n, o).map((i) => {
          const a = i.map((c) => ge(n[c]));
          return e.makeFace(e.Polyline(...a, a[0]));
        }), r = e.stitch(...s);
        return (!(r instanceof e.Part) || !r.isValid()) && L("The polyhedron faces do not close around a valid solid."), Rt(r);
      }));
    }
  };
}
function xc(e, t, n) {
  return (vf(t, n) ?? L("The loft sections cannot be matched vertex to vertex.")).map((s) => new e.Wire(s.map((r, i) => e.Line(ge(r), ge(s[(i + 1) % s.length])))));
}
var Th = 1e-6, gn = (e) => [e.x, e.y, e.z];
function Ah(e, t) {
  const n = t.map((a, c) => Ih(a, c));
  if (n.every((a) => a.every((c) => c.geomType === "line")))
    return xc(e, n.map((a) => a.map((c) => gn(c.start))), "closest");
  if (n.some((a) => a.length !== n[0].length))
    throw new F("unsupported", `Loft pairing 'closest' matches sections with different edge counts (${n.map((a) => a.length).join(", ")}) only when every edge is straight; these have curved edges. Use pairing 'authored', or give the sections equal edge counts.`);
  const o = (a) => a.some((c, l) => {
    const f = a[(l + a.length - 1) % a.length].tangentAt(1), u = c.tangentAt(0);
    return Math.acos(Math.max(-1, Math.min(1, f.x * u.x + f.y * u.y + f.z * u.z))) > Th;
  });
  if (!n.some(o)) return;
  const s = n.map((a) => ({ pos: Nh(a), axis: [0, 0, 1] })), r = lc(n.map((a) => a.map((c) => gn(c.start))), s), i = t.map((a) => !!ls(a.profile));
  return n.map((a, c) => {
    const { start: l, forward: f } = r[c], u = a.length, h = Array.from({ length: u }, (d, m) => f ? a[(l + m) % u] : a[((l - 1 - m) % u + u) % u]);
    return new e.Wire(h.map((d) => {
      const [m, p] = f ? [d.start, d.end] : [d.end, d.start];
      if (d.geomType === "line") return e.Line(gn(m), gn(p));
      if (d.geomType === "circle") return e.ThreePointArc(gn(m), gn(d.pointAt(0.5)), gn(p));
      if (f && i[c]) return d;
      throw new F("unsupported", `Loft pairing 'closest' would run section ${c + 1} ${f ? "from another vertex" : "the other way round"}, and it has a ${d.geomType} edge, which this kernel re-starts only as drawn in a path profile; it re-starts lines and circular arcs. Use pairing 'authored', or draw the section from the vertex and in the direction it pairs with.`);
    }));
  });
}
function Ih(e, t) {
  const n = (i) => {
    throw new F("unsupported", `Loft pairing 'closest' needs single-outline sections; section ${t + 1} ${i}. Use pairing 'authored' for it.`);
  };
  let o = ls(e.profile);
  if (!o) {
    const i = [...Ue(e.profile).faces()];
    i.length !== 1 && n(`has ${i.length} regions`), [...i[0].innerWires()].length && n("has holes"), o = i[0].outerWire();
  }
  const s = [...o.translate(ge(e.at)).edges()], r = (i, a) => Math.hypot(i.x - a.x, i.y - a.y, i.z - a.z) <= 1e-7;
  for (let i = 0; i < s.length; i++) {
    const a = s[i], c = s[(i + 1) % s.length];
    r(a.end, c.start) || n("is not one closed chain of edges"), a.isClosed && s.length > 1 && n("has a closed edge among others");
  }
  return s;
}
function Nh(e) {
  let n = 0;
  const o = [0, 0, 0];
  for (const s of e) {
    const r = s.length;
    for (let i = 0; i <= 64; i++) {
      const a = (i === 0 || i === 64 ? 1 : i % 2 ? 4 : 2) * r / 192, c = s.pointAt(i / 64);
      o[0] += a * c.x, o[1] += a * c.y, o[2] += a * c.z;
    }
    n += r;
  }
  return [o[0] / n, o[1] / n, o[2] / n];
}
function kh(e) {
  const { sm: t, solid: n } = e;
  return {
    extrude(o, s) {
      return Ae("Extrusion height", s), G("extrude", () => n("extrude", t.extrude(Ue(o), s)));
    },
    revolve(o, s) {
      return he("Revolution angle", s), (s === 0 || Math.abs(s) > 360) && L("Revolution angle must be in (0, 360] degrees in magnitude."), G("revolve", () => t.scope(() => {
        const r = Ue(o).rotate(t.Axis.X, 90), i = t.revolve(r, t.Axis.Z, Math.abs(s));
        return n("revolve", s < 0 ? i.mirror(new t.Plane([0, 0, 0], void 0, [0, 1, 0])) : i);
      }));
    },
    loft(o, s = {}) {
      (!Array.isArray(o) || o.length < 2) && L("A loft needs at least two sections.");
      for (const i of o) he("Loft section position", ...i.at);
      const r = s.pairing ?? "authored";
      return r !== "authored" && r !== "closest" && L(`Unknown loft pairing '${String(r)}' (authored or closest).`), G("loft", () => t.scope(() => {
        const i = !!s.ruled, a = o.map((u) => Ci(u.profile)?.length), c = a.some((u) => u !== a[0]);
        if (a.every((u) => u !== void 0) && (c || r === "closest"))
          return n("loft", t.loft(xc(t, o.map((u) => Ci(u.profile).map((h) => [h[0] + u.at[0], h[1] + u.at[1], h[2] + u.at[2]])), r), { ruled: i }));
        if (r === "closest") {
          const u = Ah(t, o);
          if (u) return n("loft", t.loft(u, { ruled: i }));
        }
        const f = (o.every((u) => ls(u.profile)) ? o.map((u) => ls(u.profile).translate(ge(u.at))) : void 0) ?? o.map((u) => Ue(u.profile).translate(ge(u.at)));
        return n("loft", t.loft(f, { ruled: i }));
      }));
    },
    sweep: (o, s, r = {}) => Zf(e, o, s, r)
  };
}
function Ph({ sm: e, solid: t }) {
  return {
    union: (n, ...o) => G("fuse", () => t("fuse", o.length ? e.fuse(ie(n), ...o.map(ie)) : ie(n))),
    subtract: (n, ...o) => G("cut", () => t("cut", o.length ? e.cut(ie(n), ...o.map(ie)) : ie(n))),
    intersect: (n, ...o) => G("intersect", () => t("intersect", o.length ? e.intersect(ie(n), ...o.map(ie)) : ie(n))),
    splitByPlane: (n, o, s) => {
      const r = on("Split normal", o);
      return he("Split offset", s), G("split", () => {
        const [i, a] = e.split(ie(n), new e.Plane([r[0] * s, r[1] * s, r[2] * s], void 0, r), "both");
        return [t("split", i), t("split", a)];
      });
    },
    translate: (n, o) => (he("Translation", ...o), G("translate", () => Rt(ie(n).translate(ge(o))))),
    rotate: (n, o, s, r = [0, 0, 0]) => {
      const i = on("Rotation axis", o);
      return he("Rotation angle and pivot", s, ...r), G("rotate", () => Rt(ie(n).rotate(new e.Axis(ge(r), i), s)));
    },
    mirror: (n, o, s = [0, 0, 0]) => {
      const r = on("Mirror normal", o);
      return he("Mirror origin", ...s), G("mirror", () => Rt(ie(n).mirror(new e.Plane(ge(s), void 0, r))));
    },
    scale: (n, o) => (he("Scale factors", ...o), o.some((s) => s === 0) && L("A zero scale factor flattens the solid."), G("scale", () => Rt(ie(n).scale(ge(o), [0, 0, 0]))))
  };
}
function _h(e) {
  const { sm: t, solid: n, face: o, faces: s } = e, r = (i, a) => {
    if (a === "all") return i.edges();
    if (a && typeof a == "object" && "edgeIndices" in a) {
      Array.isArray(a.edgeIndices) || L("edgeIndices must be an array of edge indices.");
      try {
        return Yr(i, a.edgeIndices);
      } catch (c) {
        throw c instanceof RangeError && L(c.message), c;
      }
    }
    return o(i, a).edges();
  };
  return {
    fillet: (i, a, c = "all") => (Ae("Fillet radius", a), G("fillet", () => n("fillet", t.fillet(r(ie(i), c), a)))),
    chamfer: (i, a, c = "all", l) => (Ae("Chamfer distance", a), l && Ch(l), G("chamfer", () => {
      const f = ie(i), u = r(f, c);
      return l ? n("chamfer", t.chamfer(u, a, { length2: l.distance2 ?? null, angle: l.angle ?? null, reference: s(f, l.reference) })) : n("chamfer", t.chamfer(u, a));
    })),
    draft: (i, a, c, l) => {
      he("Draft angle", c), (c === 0 || Math.abs(c) >= 90) && L("The draft angle must lie between -90 and 90 degrees and not be 0.");
      const f = on("Pull direction", l?.normal), u = Tt("Neutral plane origin", l.origin);
      return G("draft", () => {
        const h = ie(i), d = s(h, a);
        return d.length || L("Select at least one face."), n("draft", t.draft(h, d, c, new t.Plane(ge(u), void 0, f)));
      });
    },
    topology: (i) => G("topology", () => t.scope(() => dc(ie(i)))),
    nameFaces: (i, a) => ((!Array.isArray(a) || a.some((c) => c !== null && typeof c != "string")) && L("Face names must be strings or null."), G("named", () => {
      try {
        return n("named", Vf(ie(i), a));
      } catch (c) {
        throw c instanceof RangeError && L(c.message), c;
      }
    })),
    shell: (i, a, c = [], l = {}) => {
      Ae("Shell thickness", a);
      const { direction: f = "inward", corners: u } = l;
      return f !== "inward" && f !== "outward" && L("The shell direction must be 'inward' or 'outward'."), u !== void 0 && u !== "round" && u !== "sharp" && L("Shell corners must be 'round' or 'sharp'."), G("shell", () => {
        const h = ie(i), d = s(h, c);
        return n("shell", t.shell(h, a, d.length ? d : null, { outward: f === "outward", corners: u ?? null }));
      });
    }
  };
}
function Ch(e) {
  e.distance2 === void 0 == (e.angle === void 0) && L("An asymmetric chamfer takes either distance2 or angle."), e.distance2 !== void 0 && Ae("Chamfer distance2", e.distance2), e.angle !== void 0 && !(e.angle > 0 && e.angle < 90) && L("The chamfer angle must lie between 0 and 90 degrees."), e.reference || L("An asymmetric chamfer needs the reference face its distance is measured on.");
}
function Oh({ sm: e }) {
  return {
    volume: (t) => G("volume", () => ie(t).volume),
    area: (t) => G("area", () => ie(t).area),
    // Not SMLib's bbox(): it misses interior extremes of some rotated spheres (see bbox.ts).
    bbox: (t) => G("bbox", () => uc(ie(t))),
    massProperties: (t) => G("massProperties", () => {
      const n = ie(t).massProperties(1), o = n.inertia, s = (c, l) => (o[c][l] + o[l][c]) / 2, r = [[o[0][0], s(0, 1), s(0, 2)], [s(0, 1), o[1][1], s(1, 2)], [s(0, 2), s(1, 2), o[2][2]]], { values: i, vectors: a } = gf(r);
      return { volume: n.volume, centroid: [n.center.x, n.center.y, n.center.z], inertia: r, principalMoments: i, principalAxes: a };
    }),
    isValid: (t) => G("isValid", () => ie(t).isValid()),
    solidCount: (t) => G("solids", () => e.scope(() => ie(t).solids().length)),
    components: (t) => G("solids", () => [...ie(t).solids()].map(Rt))
  };
}
var Zr = () => {
}, qi = 1e3, Fh = "ISO-10303-21", Rh = /END-ISO-10303-21;\s*$/;
function Dh(e) {
  let t = e.length;
  for (; t > 0 && (e.charCodeAt(t - 1) === 0 || e.charCodeAt(t - 1) === 26); ) t--;
  return e.slice(0, t);
}
function Mc(e) {
  if (typeof e == "string") return e;
  if (e instanceof Uint8Array) {
    let t = "";
    for (let n = 0; n < e.length; n += 32768) t += String.fromCharCode(...e.subarray(n, n + 32768));
    return t;
  }
  return L("STEP input must be text or bytes (a Uint8Array).");
}
function zh(e, t, n) {
  const o = Mc(t);
  o.length || L("STEP input must not be empty."), o.replace(/^\uFEFF|^\xEF\xBB\xBF/, "").trimStart().startsWith(Fh) || L("This is not a STEP file: it does not start with ISO-10303-21."), Rh.test(Dh(o)) || L("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).");
  const s = [];
  let r;
  e.setWarningHandler((f) => {
    s.push(String(f));
  });
  try {
    r = e.fromStep(o, { strict: !0 });
  } catch (f) {
    const u = f instanceof Error ? f.message : String(f);
    throw f instanceof e.KernelError ? new F("kernel-failure", `SMLib fromStep failed: ${u}`, { cause: f }) : f instanceof e.ModelingError ? new F("unsupported", /holds no B-rep/.test(u) ? "The STEP file holds no solid (no B-rep body)." : `The STEP file cannot be read exactly: ${u.replace(/^import STEP: /, "")}`, { cause: f }) : new F("invalid-input", `The STEP file is malformed: ${u}`, { cause: f });
  } finally {
    e.setWarningHandler(Zr);
  }
  const i = Array.isArray(r) ? [...r] : [r], a = () => i.forEach((f) => f?.dispose?.());
  try {
    if (!i.length) throw new F("unsupported", "The STEP file holds no solid (no B-rep body).");
    if (i.length > n) throw new F("unsupported", `The STEP file holds ${i.length} bodies; at most ${n} can be imported.`);
    const f = (u, h) => u.name ? `body ${h + 1} ('${u.name}')` : `body ${h + 1}`;
    i.forEach((u, h) => {
      if (!(u instanceof e.Part)) {
        const p = u instanceof e.Shell ? "an open surface (a sheet), not a closed solid" : `not a solid (${u?.constructor?.name ?? typeof u})`;
        throw new F("unsupported", `The STEP file's ${f(u, h)} is ${p}.`);
      }
      const d = G("isValid", () => u.isValid()), m = d ? G("volume", () => u.volume) : 0;
      if (!d || !(m > 0)) throw new F("unsupported", `The STEP file's ${f(u, h)} is not a valid closed solid, even after repair.`);
    });
  } catch (f) {
    throw a(), f;
  }
  const c = i.map((f) => {
    const u = f.color;
    return { solid: Rt(f), name: typeof f.name == "string" && f.name ? f.name : null, color: u ? [Number(u[0]), Number(u[1]), Number(u[2])] : null, occurrence: null, instanceOf: null, placement: null };
  });
  let l = "unknown";
  try {
    const f = sf(o);
    f.bodies.length === c.length && f.names.every((u, h) => u === c[h].name) ? (c.forEach((u, h) => {
      u.occurrence = f.bodies[h];
    }), l = f.assembly ? "assembly" : "flat", Hh(e, i, f.solids, c, s)) : s.push(`The product structure was not kept: it lists ${f.bodies.length} bodies where the reader built ${c.length}, or names them differently; the bodies are imported without it.`);
  } catch (f) {
    s.push(`The product structure was not kept: ${f instanceof Error ? f.message : String(f)}.`);
  }
  return { bodies: c, notes: s, structure: l };
}
var Lh = (e) => (e instanceof Error ? e.message : String(e)).replace(/^fromBrep: /, "");
function Bh(e) {
  return String.fromCharCode(...e.subarray(0, 512)).includes("CASCADE Topology");
}
function Ji(e, t, n) {
  const o = [];
  let s;
  e.setWarningHandler((c) => {
    o.push(String(c).replace(/^fromBrep: /, ""));
  });
  try {
    s = e.fromBrep(t, { strict: !0, check: !0, heal: n });
  } finally {
    e.setWarningHandler(Zr);
  }
  const r = Array.isArray(s) ? [...s] : [s], i = r.filter((c) => c instanceof e.Part);
  r.filter((c) => !(c instanceof e.Part)).forEach((c) => c?.dispose?.());
  const a = i.filter((c) => G("isValid", () => c.isValid()) && G("volume", () => c.volume) > 0).length;
  return { parts: i, valid: a, shells: r.length - i.length, notes: o };
}
function Uh(e, t) {
  const n = Lh(t);
  return t instanceof e.KernelError ? new F("kernel-failure", `SMLib fromBrep failed: ${n}`, { cause: t }) : t instanceof e.ModelingError ? new F("unsupported", `The .brep file cannot be read exactly: ${n}`, { cause: t }) : /holds no solid, shell or face/.test(n) ? new F("unsupported", "The .brep file holds no faces (only wires, edges or points).", { cause: t }) : /has no "CASCADE Topology" banner/.test(n) ? new F("invalid-input", 'This is not a .brep file: it has no "CASCADE Topology" banner.', { cause: t }) : /the shape is broken/.test(n) ? new F("unsupported", `The .brep file cannot be read exactly: ${n}`, { cause: t }) : new F("invalid-input", `The .brep file is malformed: ${n}`, { cause: t });
}
function Gh(e, t, n) {
  typeof t != "string" && !(t instanceof Uint8Array) && L(".brep input must be text or bytes (a Uint8Array)."), t.length || L("The .brep file is empty.");
  let o = t;
  try {
    typeof t == "string" ? o = Pi(t) : Bh(t) && (o = Pi(Mc(t)));
  } catch (u) {
    throw u instanceof cn ? new F("invalid-input", `The .brep file is malformed: ${u.message}.`, { cause: u }) : u;
  }
  const s = (u) => u.forEach((h) => h.dispose());
  let r, i;
  try {
    r = Ji(e, o, !1);
  } catch (u) {
    i = Uh(e, u);
  }
  if (i ? /cannot be read exactly: the shape is broken/.test(i.message) : r.shells > 0 || r.valid < r.parts.length) {
    let u;
    try {
      u = Ji(e, o, !0);
    } catch {
    }
    const h = r ? { parts: r.parts.length, valid: r.valid, shells: r.shells } : { parts: 0, valid: 0, shells: 0 };
    if (u && u.valid === u.parts.length && u.parts.length >= h.parts && u.valid > h.valid && u.parts.length + u.shells >= h.parts + h.shells) {
      r && s(r.parts);
      const d = i ? `refused it (${i.message.replace(/^The \.brep file cannot be read exactly: /, "")})` : `gave ${h.valid} valid solids, ${h.parts - h.valid} invalid and ${h.shells} shells`;
      u.notes.unshift(`Read with the kernel's healer: the reader alone ${d}; healed, ${u.valid} valid solids and ${u.shells} shells.`), r = u, i = void 0;
    } else u && s(u.parts);
  }
  if (i) throw i;
  const { parts: c, shells: l, notes: f } = r;
  try {
    if (c.length > n) throw new F("unsupported", `The .brep file holds ${c.length} solids; at most ${n} can be imported.`);
    c.forEach((u, h) => {
      const d = G("isValid", () => u.isValid()), m = d ? G("volume", () => u.volume) : 0;
      if (!d || !(m > 0)) throw new F("unsupported", `The .brep file's solid ${h + 1} is not a valid closed solid.`);
    });
  } catch (u) {
    throw s(c), u;
  }
  return { bodies: c.map((u) => ({ solid: Rt(u) })), sheets: l, notes: f };
}
function jh(e, t) {
  const n = () => L(`The placement of STEP body ${t + 1} must be { rotation: 3 rows of 3 numbers, proper and orthonormal, translation: [x, y, z] }.`);
  (!e || typeof e != "object" || !Array.isArray(e.rotation) || e.rotation.length !== 3 || !Array.isArray(e.translation) || e.translation.length !== 3) && n();
  const o = e.rotation;
  (o.some((r) => !Array.isArray(r) || r.length !== 3 || r.some((i) => typeof i != "number" || !Number.isFinite(i))) || e.translation.some((r) => typeof r != "number" || !Number.isFinite(r))) && n();
  for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) {
    const a = o[0][r] * o[0][i] + o[1][r] * o[1][i] + o[2][r] * o[2][i];
    Math.abs(a - (r === i ? 1 : 0)) > 1e-9 && n();
  }
  return o[0][0] * (o[1][1] * o[2][2] - o[1][2] * o[2][1]) - o[0][1] * (o[1][0] * o[2][2] - o[1][2] * o[2][0]) + o[0][2] * (o[1][0] * o[2][1] - o[1][1] * o[2][0]) < 0 && n(), e;
}
var Ds = (e) => (Object.is(e, -0) ? 0 : e).toPrecision(17).replace("e", "E"), Vh = (e) => `'${e.replace(/'/g, "''")}'`;
function Xh(e, t, n) {
  const s = G("toStep", () => e.scope(() => {
    const d = /* @__PURE__ */ new Map(), m = t.map(({ part: p, name: g, color: y, solid: v }) => {
      let M = d.get(v);
      if (!M) {
        let x = g === void 0 ? p : p.named(g);
        y !== void 0 && (x = x.colored([y[0], y[1], y[2]])), d.set(v, M = x);
      }
      return M;
    });
    return e.toStep(m, { name: n ?? "assembly", assembly: !0 });
  })).split(`
`), r = /^#(\d+)=(.*);$/, i = /* @__PURE__ */ new Map();
  let a = 0;
  s.forEach((d, m) => {
    const p = r.exec(d);
    p && (i.set(Number(p[1]), m), a = Math.max(a, Number(p[1])));
  });
  const c = s.lastIndexOf("ENDSEC;"), l = [], f = [];
  if (s.forEach((d, m) => {
    /^#\d+=ITEM_DEFINED_TRANSFORMATION\(/.test(d) ? l.push(m) : /^#\d+=NEXT_ASSEMBLY_USAGE_OCCURRENCE\(/.test(d) && f.push(m);
  }), l.length !== t.length || f.length !== t.length || c < 0)
    throw new F("kernel-failure", `exportStep: the assembly writer wrote ${l.length} placements for ${t.length} bodies.`);
  const u = [], h = (d) => (u.push(`#${++a}=${d};`), a);
  return t.forEach((d, m) => {
    const p = d.placement;
    if (p) {
      const g = /,#(\d+)\);$/.exec(s[l[m]]), y = g ? i.get(Number(g[1])) : void 0;
      if (y === void 0 || !/^#\d+=AXIS2_PLACEMENT_3D\(/.test(s[y])) throw new F("kernel-failure", "exportStep: unexpected assembly placement.");
      const v = p.rotation, M = p.translation, x = h(`CARTESIAN_POINT('',(${M.map(Ds).join(",")}))`), w = h(`DIRECTION('',(${[v[0][2], v[1][2], v[2][2]].map(Ds).join(",")}))`), S = h(`DIRECTION('',(${[v[0][0], v[1][0], v[2][0]].map(Ds).join(",")}))`);
      s[y] = s[y].replace(/=AXIS2_PLACEMENT_3D\(.*\);$/, `=AXIS2_PLACEMENT_3D('',#${x},#${w},#${S});`);
    }
    d.name !== void 0 && (s[f[m]] = s[f[m]].replace(/^(#\d+=NEXT_ASSEMBLY_USAGE_OCCURRENCE\('[^']*',)'(?:[^']|'')*'/, (g, y) => y + Vh(d.name)));
  }), s.splice(c, 0, ...u), s.join(`
`);
}
function Hh(e, t, n, o, s) {
  const r = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), a = new Set(n.filter((f, u) => n.indexOf(f) !== u)), c = (f) => {
    let u = i.get(f);
    return u || (u = G("massProperties", () => e.scope(() => {
      const h = t[f], d = h.massProperties(1), m = d.inertia;
      return {
        vertices: [...h.vertices()].map((p) => {
          const g = p.point;
          return [g.x, g.y, g.z];
        }),
        edges: h.edges().length,
        faces: h.faces().length,
        volume: d.volume,
        centroid: [d.center.x, d.center.y, d.center.z],
        inertia: [0, 1, 2].map((p) => [0, 1, 2].map((g) => (m[p][g] + m[g][p]) / 2))
      };
    })), i.set(f, u)), u;
  };
  let l = 0;
  n.forEach((f, u) => {
    if (!a.has(f)) return;
    const h = r.get(f);
    if (h === void 0) {
      r.set(f, u);
      return;
    }
    const d = pf(c(h), c(u));
    d ? (o[u].instanceOf = h, o[u].placement = d) : l++;
  }), l && s.push(`${l} occurrences of repeated parts are not placed copies of their first occurrence on the geometry (mirrored, or read differently); they are imported as bodies of their own.`);
}
var Qi = 1e3;
function ea(e, t) {
  if (e !== void 0)
    return (typeof e != "string" || !e.length || e.length > Qi || [...e].some((n) => n.charCodeAt(0) < 32 || n.charCodeAt(0) === 127)) && L(`${t} must be a non-empty string of at most ${Qi} characters without control characters.`), e;
}
function Kh(e, t, n) {
  (!n || typeof n != "object") && L("exportStep options must be an object.");
  const o = ea(n.product, "The STEP product name");
  if (!Array.isArray(t)) {
    const i = ie(t);
    return G("toStep", () => e.toStep(i, o === void 0 ? {} : { name: o }));
  }
  const s = t;
  s.length || L("exportStep needs at least one body.");
  const r = s.map((i, a) => {
    (!i || typeof i != "object") && L(`exportStep body ${a + 1} must be { solid, name?, color? }.`);
    const c = ie(i.solid), l = ea(i.name, `The name of STEP body ${a + 1}`), f = i.color;
    f !== void 0 && (!Array.isArray(f) || f.length !== 3 || f.some((h) => typeof h != "number" || !(h >= 0 && h <= 1))) && L(`The colour of STEP body ${a + 1} must be [r, g, b] with each from 0 to 1.`);
    const u = i.placement === void 0 ? void 0 : jh(i.placement, a);
    return { part: c, name: l, color: f, placement: u, solid: i.solid };
  });
  return r.some((i) => i.placement !== void 0) ? Xh(e, r, o) : G("toStep", () => e.scope(() => {
    const i = r.map(({ part: c, name: l, color: f }) => {
      let u = l === void 0 ? c : c.named(l);
      return f !== void 0 && (u = u.colored([f[0], f[1], f[2]])), u;
    }), a = o ?? (r.length === 1 ? r[0].name : void 0);
    return e.toStep(i, a === void 0 ? {} : { name: a });
  }));
}
function Wh({ sm: e, solid: t }) {
  return {
    tessellate: (n, o = {}) => {
      const { tolerance: s, angle: r } = ir(o);
      return G("mesh", () => e.scope(() => {
        const i = ie(n).mesh(s, r), a = Float64Array.from(i.vertices), c = Uint32Array.from(i.triangles);
        return { positions: a, normals: rc(a, c), indices: c };
      }));
    },
    exportStl: (n, o = {}) => {
      const { tolerance: s, angle: r } = ir(o);
      return G("toStl", () => e.toStl(ie(n), { tolerance: s, angle: r }));
    },
    exportStep: (n, o = {}) => Kh(e, n, o),
    importStep: (n) => ((typeof n != "string" || !n.length) && L("STEP input must be non-empty text."), G("fromStep", () => {
      const o = e.fromStep(n);
      if (Array.isArray(o) && o.length && o.every((s) => s instanceof e.Part)) {
        const s = o;
        return t("fromStep", s.length === 1 ? s[0] : e.fuse(s[0], ...s.slice(1)));
      }
      return t("fromStep", o);
    })),
    importStepBodies: (n, o = {}) => {
      const s = o.maxBodies ?? qi;
      return (!Number.isInteger(s) || s < 1) && L("maxBodies must be a positive whole number."), zh(e, n, s);
    },
    importBrepBodies: (n, o = {}) => {
      const s = o.maxBodies ?? qi;
      return (!Number.isInteger(s) || s < 1) && L("maxBodies must be a positive whole number."), Gh(e, n, s);
    }
  };
}
async function Yh(e = {}) {
  const t = await Eh(e);
  e.guardSeconds !== void 0 && (e.guardSeconds >= 0 || L("guardSeconds must be 0 or more."), t.setGuardSeconds(e.guardSeconds)), t.setWarningHandler(Zr);
  const n = yf(t);
  return {
    name: "@classcad/smlibwasm",
    version: t.version,
    licence: xh,
    profile: nh(t),
    ...Sh(n),
    ...kh(n),
    ...Ph(n),
    ..._h(n),
    sheet: lh(n, ir),
    sheetMetal: bh(n),
    ...Oh(n),
    ...Wh(n),
    memory: () => {
      const o = t.memoryUsage();
      return { used: o.used, heap: o.heap, handles: o.handles };
    },
    scope: (o) => t.scope(o),
    setGuardSeconds: (o) => (Number(o) >= 0 || L("The guard must be 0 or more seconds."), t.setGuardSeconds(o)),
    guardSeconds: () => t.GUARD_SECONDS,
    ...rr !== void 0 ? { maxMemoryBytes: rr } : {}
  };
}
const vc = "@crispcad/exact-kernel", $c = "0.1.17", Ec = "smlib", Sc = Object.freeze({ id: Ec, package: vc, version: $c }), Zh = 1e-6, Tc = (e, t) => e ? t && t.d < e.d - Zh ? t : e : t, qh = (e, t) => e && { d: e.d, id: t + e.id, ...e.corner ? { corner: t + e.corner } : {} };
function Ac(e, t, n) {
  const o = n[0] - t[0], s = n[1] - t[1], r = o * o + s * s, i = r ? ((e[0] - t[0]) * o + (e[1] - t[1]) * s) / r : 0, a = Math.max(0, Math.min(1, i));
  return { d: Math.hypot(e[0] - t[0] - a * o, e[1] - t[1] - a * s), corner: a !== i || a === 0 || a === 1 };
}
function Jh(e, t, n, o) {
  const [s, r] = t, i = n[0] - s, a = n[1] - r, c = o[0] - s, l = o[1] - r, f = 2 * (i * l - a * c);
  if (Math.abs(f) < 1e-12)
    return Ac(e, t, o);
  const u = s + (l * (i * i + a * a) - a * (c * c + l * l)) / f, h = r + (i * (c * c + l * l) - c * (i * i + a * a)) / f, d = Math.hypot(s - u, r - h), m = (M) => Math.atan2(M[1] - h, M[0] - u), p = (M) => (M % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), g = m(t), y = p(m(n) - g) < p(m(o) - g), v = (M) => p(y ? m(M) - g : g - m(M));
  return v(e) <= v(o) ? { d: Math.abs(Math.hypot(e[0] - u, e[1] - h) - d), corner: !1 } : { d: Math.min(Math.hypot(e[0] - t[0], e[1] - t[1]), Math.hypot(e[0] - o[0], e[1] - o[1])), corner: !0 };
}
const Tn = (e, t = "", n) => (o) => {
  let s;
  const r = e.length;
  for (let i = 0; i < r; i++) {
    const a = e[i], c = e[(i + 1) % r], l = n?.[i] ?? 0, { d: f, corner: u } = l ? Jh(o, a, Xa(e[i], e[(i + 1) % r], l), c) : Ac(o, a, c), h = Math.hypot(o[0] - a[0], o[1] - a[1]) <= Math.hypot(o[0] - c[0], o[1] - c[1]) ? i : (i + 1) % r;
    s = Tc(s, { d: f, id: `${t}${i}.${r}`, ...u ? { corner: `${t}${h}.${r}` } : {} });
  }
  return s;
}, ar = (e, t, n) => (o) => ({ d: Math.abs(Math.hypot(o[0] - e, o[1] - t) - n), id: "c" }), Ho = (e) => (t, n) => e.reduce((o, { source: s, prefix: r }) => Tc(o, qh(s(t, n), r)), void 0);
function ds(e, t) {
  const n = e.profile, o = t;
  switch (n.kind) {
    case "rectangle": {
      const s = o(n.width) / 2, r = o(n.depth) / 2;
      return Tn([[-s, -r], [s, -r], [s, r], [-s, r]], "s");
    }
    case "circle":
      return ar(n.center?.[0] ?? 0, n.center?.[1] ?? 0, o(n.radius));
    case "outline":
      return Tn(n.points, "s", n.bulges);
    case "region":
      return Ho(n.loops.map((s, r) => ({ prefix: `l${r}.${n.loops.length}.`, source: s.kind === "circle" ? ar(o(s.center[0]), o(s.center[1]), o(s.radius)) : Tn(s.points, "s", s.bulges) })));
    default:
      return () => {
      };
  }
}
const Ic = (e) => Tn(e, "s"), Qh = (e, t) => (n, o) => e([n[0] - t, n[1]], o && [[o[0][0] - t, o[0][1]], [o[1][0] - t, o[1][1]]]);
function zn(e, t) {
  const n = (o, s, r) => {
    const i = zn(o, t);
    return (a, c) => {
      const l = i(s(a), c && [s(c[0]), s(c[1])]);
      return l && { ...l, d: l.d * r };
    };
  };
  switch (e.kind) {
    case "polygon":
      return e.contours.length === 1 ? Tn(e.contours[0], "s") : Ho(e.contours.map((o, s) => ({ prefix: "", source: Tn(o, `s${s}.`) })));
    case "circle":
      return ar(0, 0, e.radius);
    case "rectangle": {
      const [o, s] = e.size, r = e.center ? -o / 2 : 0, i = e.center ? -s / 2 : 0;
      return Tn([[r, i], [r + o, i], [r + o, i + s], [r, i + s]], "s");
    }
    case "move":
      return n(e.profile, (o) => [o[0] - e.vector[0], o[1] - e.vector[1]], 1);
    case "scale":
      return n(e.profile, (o) => [o[0] / e.vector[0], o[1] / e.vector[1]], Math.sqrt(Math.abs(e.vector[0] * e.vector[1])));
    case "rotate": {
      const o = e.angle * Math.PI / 180, s = Math.cos(o), r = Math.sin(o);
      return n(e.profile, (i) => [s * i[0] + r * i[1], s * i[1] - r * i[0]], 1);
    }
    case "affine": {
      const [o, s, r, i, a, c] = e.matrix, l = o * a - s * i;
      return n(e.profile, (f) => {
        const u = f[0] - r, h = f[1] - c;
        return [(a * u - s * h) / l, (o * h - i * u) / l];
      }, Math.sqrt(Math.abs(l)));
    }
    case "resize": {
      const o = t(e.profile), s = t(e);
      if (!o || !s)
        return () => {
        };
      const r = [0, 1].map((i) => (s.max[i] - s.min[i]) / (o.max[i] - o.min[i]));
      return n(e.profile, (i) => [i[0] / r[0], i[1] / r[1]], Math.sqrt(r[0] * r[1]));
    }
    case "union":
    case "subtract":
    case "intersect":
      return Ho(e.profiles.map((o, s) => ({ prefix: `p${s}.`, source: zn(o, t) })));
    case "offset": {
      const o = zn(e.profile, t), s = Math.abs(e.distance);
      return (r) => {
        const i = o(r);
        return i && { d: Math.abs(i.d - s), id: i.corner ? `v.${i.corner}` : `o.${i.id}` };
      };
    }
    case "hull": {
      const o = Ho(e.profiles.map((s, r) => ({ prefix: `p${r}.`, source: zn(s, t) })));
      return (s, r) => {
        const i = o(s);
        if (i && i.d < 1e-5 || !r)
          return i;
        const a = t(e), [c, l] = r, f = a && [(a.min[0] + a.max[0]) / 2, (a.min[1] + a.max[1]) / 2], u = r.map((h) => {
          const d = o(h);
          return d?.corner ?? d?.id ?? "";
        });
        return f && (l[0] - c[0]) * (f[1] - c[1]) - (l[1] - c[1]) * (f[0] - c[0]) < 0 && u.reverse(), { d: 0, id: `h${Qn(u.join("+")).slice(0, 8)}` };
      };
    }
    default:
      return () => {
      };
  }
}
const Nc = (e, t) => e.localeCompare(t, "en", { numeric: !0 }), ed = (e) => e.length === 2 ? e[0].map((t, n) => (t + e[1][n]) / 2) : e[Math.floor(e.length / 2)], _n = (e) => Math.round(e * 1e5) / 1e5 + 0;
function eo(e, t, n, o, s = "") {
  const r = n.faces.map(o), i = qr(n), a = n.faces.map((c, l) => l).filter((c) => !r[c]).sort((c, l) => cr(i[c], i[l]) || n.faces[c].area - n.faces[l].area);
  return a.forEach((c, l) => {
    r[c] = `w${l}.${a.length}`;
  }), e.nameFaces(t, r.map((c) => s + c));
}
const cr = (e, t) => _n(e[0]) - _n(t[0]) || _n(e[1]) - _n(t[1]) || _n(e[2]) - _n(t[2]);
function qr(e) {
  const t = e.faces.map(() => [0, 0, 0]), n = e.faces.map(() => 0);
  for (const o of e.edges) {
    const s = [0, 1, 2].map((r) => o.points.reduce((i, a) => i + a[r], 0) / o.points.length);
    for (const r of o.faces) {
      n[r] += o.length;
      for (let i = 0; i < 3; i++)
        t[r][i] += s[i] * o.length;
    }
  }
  return t.map((o, s) => n[s] ? o.map((r) => r / n[s]) : [...e.faces[s].point]);
}
function So(e, t, n, o = "") {
  const s = e.topology(t), r = s.edges.reduce((c, l) => l.points.reduce((f, u) => Math.max(f, Math.abs(u[0]), Math.abs(u[1]), Math.abs(u[2])), c), 1), i = (c) => Math.abs(c[2]) < 1e-7 * r, a = s.faces.map(() => []);
  for (const c of s.edges) {
    if (!c.points.every(i))
      continue;
    const l = ed(c.points), f = c.points[0], u = c.points.at(-1), h = n([l[0], l[1]], [[f[0], f[1]], [u[0], u[1]]]);
    if (h && h.d < 1e-4 * r)
      for (const d of c.faces)
        a[d].push(h.id);
  }
  return eo(e, t, s, (c) => c.surface === "plane" && Math.abs(c.normal[2]) > 1 - 1e-9 ? i(c.point) ? "b" : "t" : [...new Set(a[c.index])].sort(Nc)[0], o);
}
function lr(e, t, n, o, s = "") {
  const r = e.topology(t), i = o ? -1 : 1;
  return eo(e, t, r, (a) => {
    const [c, l, f] = a.point;
    return a.surface === "plane" && Math.abs(a.normal[2]) < 1e-9 && Math.abs(c * a.normal[0] + l * a.normal[1]) < 1e-6 * Math.max(1, Math.hypot(c, l)) ? Math.abs(l) < 1e-6 * Math.max(1, Math.abs(c)) && c * i > 0 ? "b" : "t" : n([i * Math.hypot(c, l), f])?.id;
  }, s);
}
const kc = (e, t, n = "") => {
  const { faces: o } = e.topology(t);
  return e.nameFaces(t, o.map((s) => `${n}${s.index}.${o.length}`));
}, ur = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], To = (e, t) => e.map((n, o) => n - t[o]), Jt = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2];
function td(e, t, n, o, s = "") {
  const r = e.topology(t), i = n.reduce((u, h) => Math.max(u, ...h.map(Math.abs)), 1), a = 1e-6 * i, c = o.map((u) => {
    let h = [0, 0, 0];
    for (let m = 0; m < u.length; m++) {
      const p = n[u[m]], g = n[u[(m + 1) % u.length]], y = ur(p, g);
      h = h.map((v, M) => v + y[M]);
    }
    const d = Math.hypot(...h) || 1;
    return { normal: h.map((m) => m / d), offset: Jt(h.map((m) => m / d), n[u[0]]) };
  }), l = o.map((u, h) => h), f = (u) => l[u] === u ? u : l[u] = f(l[u]);
  if (r.faces.length !== o.length) {
    const u = /* @__PURE__ */ new Map();
    o.forEach((h, d) => h.forEach((m, p) => {
      const g = h[(p + 1) % h.length], y = m < g ? `${m},${g}` : `${g},${m}`, v = u.get(y);
      if (v === void 0)
        u.set(y, d);
      else if (Jt(c[d].normal, c[v].normal) > 1 - 1e-9 && Math.abs(c[d].offset - c[v].offset) < a) {
        const [M, x] = [f(d), f(v)].sort((w, S) => w - S);
        l[x] = M;
      }
    }));
  }
  return eo(e, t, r, (u) => {
    let h = -1, d = 1 / 0;
    return o.forEach((m, p) => {
      const { normal: g, offset: y } = c[p];
      if (Jt(g, u.normal) < 1 - 1e-6 || Math.abs(Jt(g, u.point) - y) > a)
        return;
      let v = 0;
      for (let M = 0; M < m.length; M++) {
        const x = n[m[M]], w = n[m[(M + 1) % m.length]], S = To(w, x);
        v = Math.max(v, -Jt(ur(S, To(u.point, x)), g) / (Math.hypot(...S) || 1));
      }
      v < d - a && (d = v, h = p);
    }), h < 0 ? void 0 : `p${f(h)}.${o.length}`;
  }, s);
}
function nd(e, t, n, o = "") {
  const s = n.reduce((r, i) => Math.max(r, ...i.map(Math.abs)), 1);
  return eo(e, t, e.topology(t), (r) => {
    const i = n.flatMap((a, c) => Math.abs(Jt(To(a, r.point), r.normal)) < 1e-6 * s ? [c] : []);
    return i.length > 2 ? `h${Qn(i.join()).slice(0, 8)}` : void 0;
  }, o);
}
function ta(e, t, n, o = "") {
  const s = e.topology(t), r = n.flat().reduce((l, f) => Math.max(l, ...f.map(Math.abs)), 1), i = (l, f) => Math.hypot(l[0] - f[0], l[1] - f[1], l[2] - f[2]) < 1e-5 * r, a = s.faces.map(() => []);
  for (const l of s.edges) {
    const f = l.points[0], u = l.points.at(-1);
    n.forEach((h, d) => h.forEach((m, p) => {
      const g = h[0][2], y = (x) => [x[0], x[1], g], v = y(m), M = y(h[(p + 1) % h.length]);
      if (i(f, v) && i(u, M) || i(f, M) && i(u, v))
        for (const x of l.faces)
          a[x].push(`l${d}.${p}.${h.length}`);
    }));
  }
  const c = n[0][0][2];
  return eo(e, t, s, (l) => {
    const f = l.point[2];
    return l.surface === "plane" && Math.abs(l.normal[2]) > 1 - 1e-9 ? Math.abs(f - c) < 1e-5 * r ? "b" : "t" : [...new Set(a[l.index])].sort(Nc)[0];
  }, o);
}
function od(e, t, n = "") {
  const o = e.topology(t), { min: s, max: r } = e.bbox(t), i = qr(o);
  return eo(e, t, o, (a) => "n" + [0, 1, 2].map((c) => {
    const l = (i[a.index][c] - (s[c] + r[c]) / 2) / ((r[c] - s[c]) / 2);
    return l > 0.2 ? "p" : l < -0.2 ? "m" : "o";
  }).join(""), n);
}
const Jr = (e) => e.kind === "hull" ? [] : "shapes" in e ? e.shapes : "shape" in e ? [e.shape] : [];
function sd(e) {
  const t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), o = (s, r, i) => {
    const a = Jr(s), c = `${r}>${Vl(s, !a.length) ?? s.kind}`;
    if (a.length)
      return a.forEach((u, h) => o(u, c, `${i}/${h}`));
    const l = Qn(c).slice(0, 10), f = t.get(l);
    n.set(i, l), f ? f.push(i) : t.set(l, [i]);
  };
  return o(e, "", ""), {
    origins: /* @__PURE__ */ new Map(),
    prefix(s) {
      const r = n.get(s), i = t.get(r);
      return r + (i.length > 1 ? `x${i.indexOf(s)}.${i.length}` : "") + ".";
    }
  };
}
function rd(e, t, n, o, s, r) {
  const i = e.topology(t), a = i.faces.filter((u) => !u.name);
  if (!a.length || a.length > 2e3)
    return t;
  const c = i.faces.map(() => null);
  if (s === "shell") {
    const u = e.topology(n).faces.filter((p) => Sn(p.name)), h = 1e-5 * Math.max(1, r), d = (p, g) => Math.abs(Jt(p, g)) / (Math.hypot(...p) * Math.hypot(...g) || 1) > 1 - 1e-9, m = (p, g) => {
      if (p.surface !== g.surface)
        return !1;
      if (p.surface === "plane")
        return Jt(p.normal, g.normal) < -1 + 1e-9 && Math.abs(Math.abs(Jt(To(g.point, p.point), p.normal)) - r) < h;
      if (!p.axis || !g.axis || p.radius === void 0 || g.radius === void 0 || Math.abs(Math.abs(p.radius - g.radius) - r) > h)
        return !1;
      const y = To(g.axis.origin, p.axis.origin);
      return p.surface === "cylinder" ? d(p.axis.direction, g.axis.direction) && Math.hypot(...ur(y, p.axis.direction)) < h * Math.hypot(...p.axis.direction) : (p.surface === "sphere" || p.surface === "torus" && d(p.axis.direction, g.axis.direction)) && Math.hypot(...y) < h;
    };
    for (const p of a) {
      const g = u.filter((y) => m(y, p));
      g.length === 1 && (c[p.index] = Zs(o, "along", [g[0].name]));
    }
  } else {
    const u = i.faces.map(() => /* @__PURE__ */ new Set());
    for (const h of i.edges)
      if (h.faces.length === 2) {
        const [d, m] = h.faces;
        for (const [p, g] of [[d, m], [m, d]]) {
          const y = i.faces[g].name;
          Sn(y) && u[p].add(y);
        }
      }
    for (const h of a)
      u[h.index].size > 1 && (c[h.index] = Zs(o, "between", [...u[h.index]]));
  }
  const l = /* @__PURE__ */ new Map();
  for (const u of c)
    u && l.set(u, (l.get(u) ?? 0) + 1);
  const f = c.map((u) => u && l.get(u) === 1 && u.length <= Va && Sn(u) ? u : null);
  return f.some(Boolean) ? e.nameFaces(t, f) : t;
}
function Pc(e) {
  const t = qr(e), n = e.faces.map((a, c) => c).filter((a) => !e.faces[a].name).sort((a, c) => cr(t[a], t[c])), o = e.faces.map((a, c) => a.name ?? `w${n.indexOf(c)}.${n.length}`), s = /* @__PURE__ */ new Map();
  o.forEach((a, c) => {
    const l = s.get(a);
    l ? l.push(c) : s.set(a, [c]);
  });
  const r = [...o];
  if ([...s.values()].every((a) => a.length === 1))
    return r;
  const i = e.faces.map(() => /* @__PURE__ */ new Set());
  for (const a of e.edges)
    if (a.faces.length === 2) {
      const [c, l] = a.faces;
      c !== l && (i[c].add(o[l]), i[l].add(o[c]));
    }
  for (const a of s.values()) {
    if (a.length === 1)
      continue;
    const c = a.map((f) => Qn([...i[f]].sort().join("&")).slice(0, 8)), l = /* @__PURE__ */ new Map();
    a.forEach((f, u) => {
      const h = l.get(c[u]);
      h ? h.push(f) : l.set(c[u], [f]);
    });
    for (const [f, u] of l)
      u.length === 1 ? r[u[0]] += `~${f}` : [...u].sort((h, d) => cr(t[h], t[d]) || e.faces[h].area - e.faces[d].area).forEach((h, d) => {
        r[h] += `~${f}~w${d}.${u.length}`;
      });
  }
  return r;
}
function _c(e) {
  return !["extrude", "profile-extrude", "union", "intersect", "hull", "repeat"].includes(e.kind) && Jr(e).every(_c);
}
const fr = 16, hr = 2048, Ye = (e) => {
  throw new F("unsupported", e);
}, Nn = (e) => {
  throw new F("invalid-input", e);
};
function $n(e, t) {
  t < fr && Ye(`${e} with ${t} segments is ambiguous for an exact kernel (a polygon or a circle?); use ${fr}+ segments for a true circle, or polygon2d/polyhedron for a polygonal shape.`);
}
const id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], dr = (e, t) => {
  const n = [];
  for (let o = 0; o < 3; o++)
    for (let s = 0; s < 4; s++)
      n.push(e[o * 4] * t[s] + e[o * 4 + 1] * t[4 + s] + e[o * 4 + 2] * t[8 + s] + (s === 3 ? e[o * 4 + 3] : 0));
  return n;
}, Cn = (e, t) => [0, 1, 2].map((n) => e[n * 4] * t[0] + e[n * 4 + 1] * t[1] + e[n * 4 + 2] * t[2] + e[n * 4 + 3]), na = (e) => [1, 0, 0, e[0], 0, 1, 0, e[1], 0, 0, 1, e[2]], ad = (e) => [e[0], 0, 0, 0, 0, e[1], 0, 0, 0, 0, e[2], 0];
function Ko(e, t) {
  const n = Math.hypot(...e);
  n > 0 || Nn("Rotation axis must be non-zero.");
  const [o, s, r] = e.map((f) => f / n), i = t * Math.PI / 180, a = Math.cos(i), c = Math.sin(i), l = 1 - a;
  return [l * o * o + a, l * o * s - c * r, l * o * r + c * s, 0, l * o * s + c * r, l * s * s + a, l * s * r - c * o, 0, l * o * r - c * s, l * s * r + c * o, l * r * r + a, 0];
}
const cd = (e) => dr(Ko([0, 0, 1], e[2]), dr(Ko([0, 1, 0], e[1]), Ko([1, 0, 0], e[0])));
function ld(e) {
  const t = Math.hypot(...e);
  t > 0 || Nn("Mirror normal must be non-zero.");
  const [n, o, s] = e.map((r) => r / t);
  return [1 - 2 * n * n, -2 * n * o, -2 * n * s, 0, -2 * n * o, 1 - 2 * o * o, -2 * o * s, 0, -2 * n * s, -2 * o * s, 1 - 2 * s * s, 0];
}
function ud(e) {
  const [t, n, o, , s, r, i, , a, c, l] = e, f = Math.max(-1, Math.min(1, (t + r + l - 1) / 2)), u = Math.acos(f);
  if (u < 1e-15)
    return null;
  let h = [c - i, o - a, s - n];
  return Math.hypot(...h) < 1e-9 && (h = [[t + 1, s, a], [n, r + 1, c], [o, i, l + 1]].reduce((m, p) => Math.hypot(...p) > Math.hypot(...m) ? p : m)), { axis: h, degrees: u * 180 / Math.PI };
}
function fd(e) {
  const t = [0, 1, 2].map((i) => [e[i], e[4 + i], e[8 + i]]), n = t.map((i) => Math.hypot(...i));
  n.some((i) => !(i > 1e-12)) && Nn("Affine matrix is singular.");
  for (const [i, a] of [[0, 1], [0, 2], [1, 2]]) {
    const c = t[i][0] * t[a][0] + t[i][1] * t[a][1] + t[i][2] * t[a][2];
    Math.abs(c) > 1e-9 * n[i] * n[a] && Ye("Affine transforms with shear (non-orthogonal columns) have no exact B-rep lowering here.");
  }
  const o = t[0][0] * (t[1][1] * t[2][2] - t[1][2] * t[2][1]) - t[1][0] * (t[0][1] * t[2][2] - t[0][2] * t[2][1]) + t[2][0] * (t[0][1] * t[1][2] - t[0][2] * t[1][1]), s = [n[0], n[1], o < 0 ? -n[2] : n[2]], r = [0, 1, 2].flatMap((i) => [e[i * 4] / s[0], e[i * 4 + 1] / s[1], e[i * 4 + 2] / s[2], 0]);
  return { scale: s, rotation: r, translate: [e[3], e[7], e[11]] };
}
function Cc(e, t, n, o) {
  const s = e.map((i, a) => {
    if (!i)
      return 0;
    const c = o[a] - n[a];
    return c < 1e-12 && Nn("Cannot resize a degenerate shape."), i / c;
  }), r = Math.max(...s) || 1;
  return s.map((i, a) => e[a] ? i : t?.[a] ? r : 1);
}
function Lt(e, t) {
  switch (t.kind) {
    case "empty":
      return null;
    case "polygon":
      return e.profile.polygon(t.contours);
    case "circle":
      return $n("circle2d", t.segments), e.profile.circle(t.radius);
    case "rectangle":
      return e.profile.rectangle(t.size[0], t.size[1], t.center);
    case "move": {
      const n = Lt(e, t.profile);
      return n && e.profile.translate(n, t.vector);
    }
    case "rotate": {
      const n = Lt(e, t.profile);
      return n && e.profile.rotate(n, t.angle);
    }
    case "scale": {
      const n = Lt(e, t.profile);
      return n && e.profile.scale(n, t.vector);
    }
    case "affine": {
      const n = Lt(e, t.profile);
      if (!n)
        return null;
      const [o, s, r, i, a, c] = t.matrix, l = Math.hypot(o, i), f = Math.hypot(s, a);
      l > 1e-12 && f > 1e-12 || Nn("2D affine matrix is singular."), Math.abs(o * s + i * a) > 1e-9 * l * f && Ye("2D affine transforms with shear have no exact lowering here.");
      const u = o * a - s * i;
      return e.profile.translate(e.profile.rotate(e.profile.scale(n, [l, u < 0 ? -f : f]), Math.atan2(i, o) * 180 / Math.PI), [r, c]);
    }
    case "resize": {
      const n = Lt(e, t.profile);
      if (!n)
        return null;
      const o = e.profile.bounds(n), s = Cc(t.size, t.auto, o.min, o.max);
      return e.profile.scale(n, [s[0], s[1]]);
    }
    case "offset": {
      t.round && $n("offset2d", t.segments);
      const n = Lt(e, t.profile);
      return n && e.profile.offset(n, t.distance, t.round);
    }
    case "text":
      return Ye("text2d needs a font outline path, and the exact kernel package ships no font.");
    case "minkowski":
      return Ye("minkowski2d has no exact lowering (planar Minkowski sums of curved profiles are not exposed by this kernel adapter).");
    case "union":
    case "subtract":
    case "intersect":
    case "hull": {
      const n = t.profiles.map((r) => Lt(e, r)), o = n.filter((r) => r !== null);
      if (t.kind === "union")
        return o.length ? e.profile.union(o[0], ...o.slice(1)) : null;
      if (t.kind === "hull")
        return o.length ? e.profile.hull(...o) : null;
      if (t.kind === "intersect")
        return n.some((r) => r === null) || !o.length ? null : e.profile.intersect(o[0], ...o.slice(1));
      if (!n[0])
        return null;
      const s = n.slice(1).filter((r) => r !== null);
      return s.length ? e.profile.subtract(n[0], ...s) : n[0];
    }
    default:
      return Ye(`Profile '${t.kind}' has no exact lowering.`);
  }
}
function Rn(e) {
  switch (e.kind) {
    case "polygon":
      return e.contours.flat();
    case "rectangle": {
      const [t, n] = e.size, o = e.center ? -t / 2 : 0, s = e.center ? -n / 2 : 0;
      return [[o, s], [o + t, s], [o + t, s + n], [o, s + n]];
    }
    case "move":
      return Rn(e.profile).map(([t, n]) => [t + e.vector[0], n + e.vector[1]]);
    case "scale":
      return Rn(e.profile).map(([t, n]) => [t * e.vector[0], n * e.vector[1]]);
    case "rotate": {
      const t = e.angle * Math.PI / 180, n = Math.cos(t), o = Math.sin(t);
      return Rn(e.profile).map(([s, r]) => [n * s - o * r, o * s + n * r]);
    }
    case "affine": {
      const t = e.matrix;
      return Rn(e.profile).map(([n, o]) => [t[0] * n + t[1] * o + t[2], t[3] * n + t[4] * o + t[5]]);
    }
    case "union":
    case "hull":
      return e.profiles.flatMap(Rn);
    case "empty":
      return [];
    default:
      return Ye(`hull of an extruded '${e.kind}' profile has no exact lowering (only straight-edged profiles).`);
  }
}
function mr(e, t, n) {
  const o = (s, r) => mr(r, dr(t, s), n);
  switch (e.kind) {
    case "empty":
      return;
    case "union":
    case "hull":
      for (const s of e.shapes)
        mr(s, t, n);
      return;
    case "move":
      return o(na(e.vector), e.shape);
    case "rotate":
      return o(cd(e.vector), e.shape);
    case "scale":
      return o(ad(e.vector), e.shape);
    case "mirror":
      return o(ld(e.vector), e.shape);
    case "axisRotate":
      return o(Ko(e.vector, e.angle), e.shape);
    case "affine":
      return o(e.matrix.slice(0, 12), e.shape);
    case "repeat":
      for (let s = 0; s < e.count; s++)
        o(na(e.step.map((r) => r * s)), e.shape);
      return;
    case "box": {
      const [s, r, i] = e.size.map((a) => a / 2);
      for (const a of [-s, s])
        for (const c of [-r, r])
          for (const l of [-i, i])
            n.points.push(Cn(t, [a, c, l]));
      return;
    }
    case "polyhedron":
      for (const s of e.points)
        n.points.push(Cn(t, s));
      return;
    case "extrude":
      for (const [s, r] of e.points)
        for (const i of [0, e.height])
          n.points.push(Cn(t, [s, r, i]));
      return;
    case "profile-extrude": {
      e.twist !== 0 && Ye("hull of a twisted extrusion has no exact lowering.");
      for (const [s, r] of Rn(e.profile))
        n.points.push(Cn(t, [s, r, 0])), n.points.push(Cn(t, [s * e.scaleTop[0], r * e.scaleTop[1], e.height]));
      return;
    }
    case "sphere": {
      $n("sphere", e.segments);
      const s = [0, 1, 2].map((r) => Math.hypot(t[r], t[4 + r], t[8 + r]));
      Math.max(...s) - Math.min(...s) > 1e-12 * Math.max(...s) && Ye("hull of a non-uniformly scaled sphere (an ellipsoid) has no exact lowering."), n.spheres.push({ centre: Cn(t, [0, 0, 0]), radius: e.radius * s[0] });
      return;
    }
    default:
      Ye(`hull of '${e.kind}' has no exact lowering (supported: polyhedral solids, or equal spheres at the corners of a box).`);
  }
}
function hd(e, t, n) {
  const o = { points: [], spheres: [] };
  for (const m of t)
    mr(m, id, o);
  if (o.points.length && o.spheres.length && Ye("hull mixing spheres and polyhedral solids has no exact lowering."), o.points.length) {
    const m = hc(o.points), p = e.polyhedron(m.points, m.faces);
    return n === void 0 ? p : nd(e, p, o.points, n);
  }
  if (!o.spheres.length)
    return null;
  const s = o.spheres[0].radius;
  o.spheres.some((m) => Math.abs(m.radius - s) > 1e-12 * s) && Ye("hull of spheres with different radii has no exact lowering.");
  const r = o.spheres.map((m) => m.centre), i = [0, 1, 2].map((m) => Math.min(...r.map((p) => p[m]))), a = [0, 1, 2].map((m) => Math.max(...r.map((p) => p[m]))), c = a.map((m, p) => m - i[p]), l = 1e-9 * Math.max(1, ...c);
  if (c.every((m) => m <= l))
    return e.translate(n === void 0 ? e.sphere(s) : kc(e, e.sphere(s), n), i);
  const f = (m) => [m & 1 ? a[0] : i[0], m & 2 ? a[1] : i[1], m & 4 ? a[2] : i[2]];
  (![0, 1, 2, 3, 4, 5, 6, 7].every((m) => r.some((p) => p.every((g, y) => Math.abs(g - f(m)[y]) <= l))) || c.some((m) => m <= l)) && Ye("hull of spheres is lowered exactly only when the centres span an axis-aligned box (an all-edge fillet).");
  const h = e.box(c.map((m) => m + 2 * s)), d = e.fillet(h, s, "all");
  return e.translate(n === void 0 ? d : od(e, d, n), i.map((m, p) => m + c[p] / 2));
}
function Qr(e, t, n) {
  const o = e.profile.bounds(t), s = o.max[0] <= 0;
  o.min[0] < -1e-8 && !s && Nn("Revolved profiles must stay on one side of the radial axis.");
  const r = Math.abs(n);
  r > 360 && Nn("Revolution angle exceeds 360 degrees.");
  let i = e.revolve(s ? e.profile.scale(t, [-1, 1]) : t, n);
  return s && r !== 360 && (i = e.rotate(i, [0, 0, 1], 180)), i;
}
function dd(e, t, n) {
  const { scale: o, rotation: s, translate: r } = fd(n);
  let i = o.every((c) => Math.abs(c - 1) < 1e-15) ? t : e.scale(t, o);
  const a = ud(s);
  return a && (i = e.rotate(i, a.axis, a.degrees)), r.some((c) => c !== 0) ? e.translate(i, r) : i;
}
function Ss(e, t, n) {
  const o = n && ("names" in n ? n : { names: n, at: "", calls: "" }), s = o && `${o.calls}>${yi(t) ?? ""}`, r = (f) => o && { names: o.names, at: `${o.at}/${f}`, calls: s }, i = (f, u = r(0)) => Ss(e, f, u), a = o && Jr(t).length === 0 ? o.names.prefix(o.at) : void 0, c = (f) => {
    if (a === void 0)
      return f;
    const { faces: u } = e.topology(f), h = Qn(s);
    for (const d of u)
      o.names.origins.set(`${a}${d.index}.${u.length}`, `${h}.${d.index}/${u.length}`);
    return kc(e, f, a);
  }, l = (f) => {
    const u = Lt(e, f);
    return u ? e.profile.bounds(u) : void 0;
  };
  switch (t.kind) {
    case "empty":
      return null;
    case "box":
      return c(e.box(t.size));
    case "cylinder":
      return $n("cylinder", t.segments), c(e.cylinder(t.radius, t.height));
    case "frustum":
      return $n("frustum", t.segments), c(e.cone(t.bottom, t.top, t.height));
    case "sphere":
      return $n("sphere", t.segments), c(e.sphere(t.radius));
    case "extrude": {
      const f = e.extrude(e.profile.polygon([t.points]), t.height);
      return a === void 0 ? f : So(e, f, Ic(t.points), a);
    }
    case "profile-extrude": {
      t.twist !== 0 && Ye("Twisted extrusions (extrudeProfile twist) have no exact lowering yet (would need a helical sweep)."), (t.scaleTop[0] !== 1 || t.scaleTop[1] !== 1) && Ye("Tapered extrusions (extrudeProfile top scale) have no exact lowering yet (would need a ruled loft).");
      const f = Lt(e, t.profile), u = f && e.extrude(f, t.height);
      return u && a !== void 0 ? So(e, u, zn(t.profile, l), a) : u;
    }
    case "revolve": {
      if ($n("revolve", t.segments), t.angle === 0)
        return null;
      const f = Lt(e, t.profile), u = f && Qr(e, f, t.angle);
      return u && a !== void 0 ? lr(e, u, zn(t.profile, l), e.profile.bounds(f).max[0] <= 0, a) : u;
    }
    case "polyhedron": {
      if (t.smooth) {
        const u = gd(e, t.smooth, t.closest);
        return a === void 0 ? u : ta(e, u, t.closest ?? t.smooth, a);
      }
      if (t.ruled) {
        const u = pd(e, t.closest ?? t.ruled, t.points, t.faces, t.closest ? "closest" : "authored");
        return a === void 0 ? u : ta(e, u, t.closest ?? t.ruled, a);
      }
      const f = (u) => a === void 0 ? u : td(e, u, t.points, t.faces, a);
      if (t.faces.length > hr && Ye(`A polyhedron of ${t.faces.length} faces exceeds the exact faceted-solid budget (${hr} faces).`), Uf(t.points, t.faces)) {
        const u = hc(t.points);
        return f(e.polyhedron(u.points, u.faces));
      }
      return f(e.polyhedron(t.points, t.faces));
    }
    case "union":
    case "subtract":
    case "intersect": {
      const f = ([g, y]) => g.kind === "union" ? g.shapes.flatMap((v, M) => f([v, y && { names: y.names, at: `${y.at}/${M}`, calls: `${y.calls}>${yi(g) ?? ""}` }])) : [[g, y]], u = t.shapes.map((g, y) => [g, r(y)]), d = (t.kind === "subtract" ? [u[0], ...u.slice(1).flatMap(f)] : u).map(([g, y]) => i(g, y)), m = d.filter((g) => g !== null);
      if (t.kind === "union")
        return m.length ? e.union(m[0], ...m.slice(1)) : null;
      if (t.kind === "intersect")
        return d.some((g) => g === null) || !m.length ? null : e.intersect(m[0], ...m.slice(1));
      if (!d[0])
        return null;
      const p = d.slice(1).filter((g) => g !== null);
      return p.length ? e.subtract(d[0], ...p) : d[0];
    }
    case "hull":
      return hd(e, t.shapes, a);
    case "minkowski":
      return Ye("minkowski has no exact lowering (a general Minkowski sum is not a B-rep operation of this adapter; use fillet/offset intent instead).");
    case "move": {
      const f = i(t.shape);
      return f && e.translate(f, t.vector);
    }
    case "rotate": {
      const f = i(t.shape);
      if (!f)
        return null;
      let u = f;
      for (const [h, d] of [[[1, 0, 0], t.vector[0]], [[0, 1, 0], t.vector[1]], [[0, 0, 1], t.vector[2]]])
        d && (u = e.rotate(u, h, d));
      return u;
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
      return f && dd(e, f, t.matrix.slice(0, 12));
    }
    case "resize": {
      const f = i(t.shape);
      if (!f)
        return null;
      const u = e.bbox(f);
      return e.scale(f, Cc(t.vector, t.auto, u.min, u.max));
    }
    case "repeat": {
      const f = t.count >= 1 ? i(t.shape) : null;
      if (!f)
        return null;
      const u = o && e.topology(f).faces.map((m) => m.name);
      if (o)
        for (const m of u) {
          const p = m && o.names.origins.get(m);
          if (p)
            for (let g = 0; g < t.count; g++)
              o.names.origins.set(`${m}~${g}`, `${p}~${g}`);
        }
      const h = (m) => u ? e.nameFaces(f, u.map((p) => p && `${p}~${m}`)) : f, d = Array.from({ length: t.count }, (m, p) => p === 0 ? h(p) : e.translate(h(p), t.step.map((g) => g * p)));
      return d.length > 1 ? e.union(d[0], ...d.slice(1)) : d[0];
    }
    default:
      return Ye(`CAD Script '${t.kind}' has no exact lowering.`);
  }
}
function md(e, t) {
  let n = 0;
  for (const o of t)
    for (let s = 1; s + 1 < o.length; s++) {
      const r = e[o[0]], i = e[o[s]], a = e[o[s + 1]];
      n += r[0] * (i[1] * a[2] - i[2] * a[1]) - r[1] * (i[0] * a[2] - i[2] * a[0]) + r[2] * (i[0] * a[1] - i[1] * a[0]);
    }
  return n / 6;
}
function pd(e, t, n, o, s = "authored") {
  const r = e.loft(t.map((c) => ({ profile: e.profile.polygon([c.map((l) => [l[0], l[1]])]), at: [0, 0, c[0][2]] })), s === "closest" ? { ruled: !0, pairing: s } : { ruled: !0 }), i = md(n, o), a = e.volume(r);
  if (!(Math.abs(a - i) <= 1e-7 * Math.abs(i)))
    throw r.dispose(), new F("kernel-failure", `The ruled loft's volume ${a} differs from its faceted volume ${i}; the kernel did not keep the vertex correspondence.`);
  return r;
}
function gd(e, t, n) {
  const o = e.loft((n ?? t).map((i) => ({ profile: e.profile.polygon([i.map((a) => [a[0], a[1]])]), at: [0, 0, i[0][2]] })), n ? { ruled: !1, pairing: "closest" } : { ruled: !1 }), s = Hl(Kl(t)), r = e.volume(o);
  if (!(Math.abs(r - s) <= 1e-7 * Math.abs(s)))
    throw o.dispose(), new F("kernel-failure", `The smooth loft's volume ${r} differs from the volume ${s} of the surface CAD Script defines; the kernel built another surface.`);
  return o;
}
function bd(e, t) {
  let n;
  try {
    n = Ha(t).shape;
  } catch (s) {
    throw s instanceof Xl ? new F("invalid-input", `CAD Script: ${s.message}`, { cause: s }) : s;
  }
  const o = e.scope(() => Ss(e, n));
  if (!o)
    throw new F("invalid-input", "The program produces no solid.");
  if (!(e.volume(o) > 0))
    throw o.dispose(), new F("kernel-failure", "The exact result has no positive volume.");
  return o;
}
const yd = (e) => ({ version: 1, language: "brickwright-cad-script", source: e, parameters: {} }), Oc = 8, Ot = (e, t, n) => (t.x - e.x) * (n.y - e.y) - (t.y - e.y) * (n.x - e.x), po = (e, t) => e.x === t.x && e.y === t.y;
function wd(e, t) {
  let n = 0;
  for (let o = 0, s = t.length - 1; o < t.length; s = o++)
    n += e[2 * t[s]] * e[2 * t[o] + 1] - e[2 * t[o]] * e[2 * t[s] + 1];
  return n / 2;
}
function oa(e, t, n) {
  let o, s;
  for (const r of t) {
    const i = { i: r, x: e[2 * r], y: e[2 * r + 1], removed: !1 };
    o ? (s.next = i, i.prev = s) : o = i, s = i, n.push(i);
  }
  return s.next = o, o.prev = s, o;
}
function zs(e, t) {
  const n = e.prev, o = e.next;
  return Ot(n, e, o) >= 0 ? Ot(e, o, t) > 0 && Ot(e, t, n) > 0 : !(Ot(e, n, t) > 0 && Ot(e, t, o) > 0);
}
function Fc(e, t, n, o, s) {
  const r = Ot(e, t, o), i = Ot(t, n, o), a = Ot(n, e, o);
  return s ? r > 0 && i > 0 && a > 0 : r >= 0 && i >= 0 && a >= 0;
}
function xd(e, t, n) {
  const o = { ...e }, s = { ...t }, r = e.next, i = t.prev;
  e.next = t, t.prev = e, o.next = r, r.prev = o, s.next = o, o.prev = s, i.next = s, s.prev = i, n.push(o, s);
}
function Md(e, t) {
  let n, o = 1 / 0, s = t;
  do {
    const l = s.next;
    if (s.y <= e.y && e.y < l.y || l.y <= e.y && e.y < s.y) {
      const f = s.y === e.y ? s.x : l.y === e.y ? l.x : s.x + (e.y - s.y) * (l.x - s.x) / (l.y - s.y);
      if (f === e.x)
        return;
      f > e.x && f < o && (o = f, n = s.y === e.y ? s : l.y === e.y ? l : s.x > l.x ? s : l);
    }
    s = l;
  } while (s !== t);
  if (!n)
    return;
  const r = { x: o, y: e.y };
  let i = n, a = -1 / 0, c = 1 / 0;
  if (n.x !== o || n.y !== e.y) {
    a = (n.x - e.x) / Math.hypot(n.x - e.x, n.y - e.y), c = Math.hypot(n.x - e.x, n.y - e.y);
    const [l, f, u] = Ot(e, r, n) > 0 ? [e, r, n] : [e, n, r];
    s = t;
    do {
      if (s !== n && !po(s, n) && Fc(l, f, u, s, !1) && !(s.x === e.x && s.y === e.y)) {
        const h = Math.hypot(s.x - e.x, s.y - e.y), d = (s.x - e.x) / h;
        (d > a || d === a && h < c) && zs(s, e) && (i = s, a = d, c = h);
      }
      s = s.next;
    } while (s !== t);
  }
  if (!zs(i, e)) {
    s = t;
    do {
      if (po(s, i) && zs(s, e))
        return s;
      s = s.next;
    } while (s !== t);
    return;
  }
  return i;
}
function Rc(e, t) {
  if (!t.length || t.some((b) => b.length < 3))
    return null;
  const n = [], o = t.map((b) => wd(e, b));
  if (!(Math.abs(o[0]) > 0))
    return null;
  const s = t.map((b, E) => E === 0 == o[E] > 0 ? b : [...b].reverse()), r = oa(e, s[0], n), i = s.slice(1).map((b) => {
    const E = oa(e, b, n);
    let A = E, P = E.next;
    for (; P !== E; )
      (P.x > A.x || P.x === A.x && P.y > A.y) && (A = P), P = P.next;
    return A;
  });
  i.sort((b, E) => E.x - b.x || E.y - b.y);
  for (const b of i) {
    const E = Md(b, r);
    if (!E)
      return null;
    xd(E, b, n);
  }
  let a = 1 / 0, c = 1 / 0, l = -1 / 0, f = -1 / 0;
  for (const b of n)
    b.x < a && (a = b.x), b.y < c && (c = b.y), b.x > l && (l = b.x), b.y > f && (f = b.y);
  const u = Math.max(1, Math.min(1024, Math.ceil(Math.sqrt(n.length / 2)))), h = (l - a) / u || 1, d = (f - c) / u || 1, m = (b, E, A) => Math.min(u - 1, Math.max(0, Math.floor((b - E) / A))), p = Array.from({ length: u * u }, () => []);
  for (const b of n)
    p[m(b.y, c, d) * u + m(b.x, a, h)].push(b);
  const g = (b, E) => {
    const A = b.prev, P = b.next, C = Ot(A, b, P);
    if (E ? C < 0 : C <= 0)
      return !1;
    const O = m(Math.min(A.x, b.x, P.x), a, h), z = m(Math.max(A.x, b.x, P.x), a, h), N = m(Math.min(A.y, b.y, P.y), c, d), I = m(Math.max(A.y, b.y, P.y), c, d);
    for (let k = N; k <= I; k++)
      for (let _ = O; _ <= z; _++)
        for (const R of p[k * u + _])
          if (!(R.removed || R === A || R === b || R === P || po(R, A) || po(R, b) || po(R, P)) && Fc(A, b, P, R, !1))
            return !1;
    return !0;
  }, y = [];
  let v = r, M = v, x = !1, w = 0;
  {
    let b = r;
    do
      w++, b = b.next;
    while (b !== r);
  }
  for (; w > 3; ) {
    if (g(v, x)) {
      y.push(v.prev.i, v.i, v.next.i), v.removed = !0, v.prev.next = v.next, v.next.prev = v.prev, w--, v = v.next, M = v, x = !1;
      continue;
    }
    if (v = v.next, v === M) {
      if (x)
        return null;
      x = !0;
    }
  }
  if (Ot(v.prev, v, v.next) < 0)
    return null;
  y.push(v.prev.i, v.i, v.next.i);
  const S = o.reduce((b, E, A) => b + (A === 0 ? Math.abs(E) : -Math.abs(E)), 0);
  let T = 0;
  for (let b = 0; b < y.length; b += 3) {
    const E = y[b], A = y[b + 1], P = y[b + 2];
    T += ((e[2 * A] - e[2 * E]) * (e[2 * P + 1] - e[2 * E + 1]) - (e[2 * A + 1] - e[2 * E + 1]) * (e[2 * P] - e[2 * E])) / 2;
  }
  return Math.abs(T - S) <= 1e-9 * Math.abs(o[0]) + 1e-12 ? y : null;
}
const Dc = (e) => {
  const t = e.part;
  return t && typeof t.faces == "function" ? t : void 0;
};
class Wn {
  constructor() {
    Se(this, "buckets", /* @__PURE__ */ new Map());
  }
  static hash(t, n, o) {
    return Math.imul(t | 0, 73856093) ^ Math.imul(n | 0, 19349663) ^ Math.imul(o | 0, 83492791) ^ Math.imul(Math.floor(t / 4294967296) | 0, 2654435761);
  }
  get(t, n, o) {
    const s = this.buckets.get(Wn.hash(t, n, o));
    if (s) {
      for (let r = 0; r < s.length; r += 4)
        if (s[r] === t && s[r + 1] === n && s[r + 2] === o)
          return s[r + 3];
    }
  }
  set(t, n, o, s) {
    const r = Wn.hash(t, n, o), i = this.buckets.get(r);
    i ? i.push(t, n, o, s) : this.buckets.set(r, [t, n, o, s]);
  }
}
const fn = (e, t) => e * 67108864 + t, vs = class vs {
  constructor() {
    Se(this, "positions", []);
    Se(this, "cells", new Wn());
  }
  add(t, n, o) {
    const s = vs.Q, r = Math.round(t / s), i = Math.round(n / s), a = Math.round(o / s);
    let c = this.cells.get(r, i, a);
    if (c !== void 0)
      return c;
    const l = t / s - r, f = n / s - i, u = o / s - a, h = Math.abs(l) > 0.4 ? Math.sign(l) : 0, d = Math.abs(f) > 0.4 ? Math.sign(f) : 0, m = Math.abs(u) > 0.4 ? Math.sign(u) : 0;
    if (h || d || m) {
      for (const p of h ? [0, h] : [0])
        for (const g of d ? [0, d] : [0])
          for (const y of m ? [0, m] : [0])
            if (c = this.cells.get(r + p, i + g, a + y), c !== void 0)
              return this.cells.set(r, i, a, c), c;
    }
    return c = this.positions.length / 3, this.positions.push(t, n, o), this.cells.set(r, i, a, c), c;
  }
};
Se(vs, "Q", 1e-6);
let pr = vs;
function vd(e) {
  const t = Dc(e);
  if (!t)
    return !1;
  for (const n of t.faces())
    if (n.geomType === "plane" && n.wires().length >= Oc)
      return !0;
  return !1;
}
function dn(e, t, n) {
  const o = Dc(t);
  if (!o)
    return;
  const s = [...o.faces()], r = new pr(), i = [], a = n.faces ? [] : void 0, c = a ? new Map(s.map((y, v) => [y._identity(), v])) : void 0;
  let l = 0;
  const f = (y) => {
    if (a && c)
      for (l = c.get(y._identity()); a.length < i.length / 3; )
        a.push(l);
  }, u = /* @__PURE__ */ new Map(), h = (y) => {
    const v = new Uint32Array(y.vertices.length / 3);
    for (let w = 0; w < v.length; w++)
      v[w] = r.add(y.vertices[3 * w], y.vertices[3 * w + 1], y.vertices[3 * w + 2]);
    const M = /* @__PURE__ */ new Set(), x = [];
    for (let w = 0; w < y.triangles.length; w += 3) {
      const S = v[y.triangles[w]], T = v[y.triangles[w + 1]], b = v[y.triangles[w + 2]];
      S === T || T === b || b === S || (i.push(S, T, b), M.add(fn(S, T)), M.add(fn(T, b)), M.add(fn(b, S)));
    }
    for (const w of M) {
      const S = Math.floor(w / 67108864), T = w - S * 67108864;
      M.has(fn(T, S)) || x.push([S, T]);
    }
    return x;
  }, d = [], m = n.bands !== !1 ? Ed(s, n) : /* @__PURE__ */ new Map();
  for (const y of s) {
    if (y.geomType === "plane") {
      d.push(y);
      continue;
    }
    u.set(y._identity(), h(m.get(y._identity()) ?? y.mesh(n.tolerance, n.angleDeg))), f(y);
  }
  const p = m.size;
  let g = 0;
  for (const y of d) {
    const v = Td(y, r, u), M = y.normalAt(), x = [M.x, M.y, M.z], w = Math.abs(x[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], S = Ts(An(w, x)), T = An(x, S);
    let b = null;
    if (v && v.length === y.wires().length) {
      const E = [...new Set(v.flat())], A = new Map(E.map((O, z) => [O, z])), P = new Float64Array(2 * E.length);
      E.forEach((O, z) => {
        const N = r.positions;
        P[2 * z] = N[3 * O] * S[0] + N[3 * O + 1] * S[1] + N[3 * O + 2] * S[2], P[2 * z + 1] = N[3 * O] * T[0] + N[3 * O + 1] * T[1] + N[3 * O + 2] * T[2];
      });
      const C = Rc(P, v.map((O) => O.map((z) => A.get(z))));
      C && (b = C.map((O) => E[O]));
    }
    b ? i.push(...b) : (g++, h(y.mesh(n.tolerance, n.angleDeg))), f(y);
  }
  return { positions: r.positions, indices: i, planar: d.length - g, planarFallbacks: g, bands: p, ...a ? { faceOf: a } : {} };
}
const $d = (e, t) => `${Math.round(e.x * 1e6)},${Math.round(e.y * 1e6)},${Math.round(e.z * 1e6)},${Math.round(t * 1e6)}`, yn = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], On = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]];
function Ed(e, t) {
  const n = /* @__PURE__ */ new Map();
  for (const s of e) {
    const r = s.geomType;
    if (r !== "cylinder" && r !== "cone" && r !== "torus" && r !== "revolution")
      continue;
    const i = [...s.edges()], a = s._identity();
    if (i.length !== 2)
      continue;
    const c = [], l = [], f = [];
    for (const h of i) {
      if (h.geomType !== "circle" || !h.isClosed)
        break;
      const d = [...h.faces()].filter((y) => y._identity() !== a);
      if (d.length !== 1)
        break;
      const m = h.arcCenter, p = h.normal, g = h.radius;
      if (!(g > 0))
        break;
      c.push({ center: [m.x, m.y, m.z], radius: g, normal: Ts([p.x, p.y, p.z]) }), l.push($d(m, g)), f.push(d[0]);
    }
    if (c.length !== 2 || l[0] === l[1] || Math.abs(yn(c[0].normal, c[1].normal)) < 1 - 1e-9)
      continue;
    let u;
    try {
      u = [0.5, 0.1, 0.25, 0.4, 0.6, 0.75, 0.9].map((h) => {
        const d = s.positionAt(h, h);
        return [d.x, d.y, d.z];
      });
    } catch {
      continue;
    }
    n.set(a, { face: s, id: a, keys: l, others: f, circles: c, samples: u });
  }
  const o = /* @__PURE__ */ new Map();
  for (; ; ) {
    for (let c = !0; c; ) {
      c = !1;
      for (const [l, f] of n)
        f.others.some((u) => u.geomType !== "plane" && !n.has(u._identity())) && (n.delete(l), c = !0);
    }
    const s = /* @__PURE__ */ new Map(), r = (c) => {
      let l = s.get(c) ?? c;
      for (; l !== (s.get(l) ?? l); )
        l = s.get(l);
      return s.set(c, l), l;
    };
    for (const c of n.values()) {
      const l = r(c.keys[0]), f = r(c.keys[1]);
      l !== f && s.set(l, f);
    }
    const i = /* @__PURE__ */ new Map();
    for (const c of n.values()) {
      const l = r(c.keys[0]), f = i.get(l);
      f ? f.push(c) : i.set(l, [c]);
    }
    const a = [];
    o.clear();
    for (const c of i.values()) {
      const l = Sd(c, t);
      if (l)
        for (const [f, u] of l)
          o.set(f, u);
      else
        a.push(...c.map((f) => f.id));
    }
    if (!a.length)
      return o;
    for (const c of a)
      n.delete(c);
  }
}
function Sd(e, t) {
  const n = e[0].circles[0].center, o = e[0].circles[0].normal, s = Math.max(1, ...e.flatMap((g) => g.circles.map((y) => y.radius))), r = (g) => {
    const y = On(g, n), v = yn(y, o);
    return [Math.hypot(y[0] - v * o[0], y[1] - v * o[1], y[2] - v * o[2]), v];
  }, i = t.angleDeg * Math.PI / 180, a = /* @__PURE__ */ new Map();
  for (const g of e) {
    for (const k of g.circles) {
      if (Math.abs(yn(k.normal, o)) < 1 - 1e-9)
        return;
      const _ = On(k.center, n), R = yn(_, o);
      if (Math.hypot(_[0] - R * o[0], _[1] - R * o[1], _[2] - R * o[2]) > 1e-7 * s)
        return;
    }
    const [y, v] = [g.circles[0].radius, yn(On(g.circles[0].center, n), o)], [M, x] = [g.circles[1].radius, yn(On(g.circles[1].center, n), o)], w = 1e-6 * s, S = g.samples.map(r), [T, b] = S[0];
    let E;
    const A = M - y, P = x - v, C = T - y, O = b - v, z = 2 * (A * O - P * C), N = Math.hypot(A, P);
    if (!(N > w))
      return;
    const I = Math.abs(z) / N <= 2 * w;
    if (I || g.face.geomType === "cylinder" || g.face.geomType === "cone") {
      if (!I)
        return;
      for (const [k, _] of S)
        if (Math.abs((k - y) * P - (_ - v) * A) / N > w)
          return;
      if (g.face.geomType === "cylinder" && (Math.abs(y - M) > w || Math.abs(g.face.radius - y) > w))
        return;
      E = [[y, v], [M, x]];
    } else {
      const k = A * A + P * P, _ = C * C + O * O, R = (O * k - P * _) / z, B = (A * _ - C * k) / z, U = y + R, ne = v + B, ee = Math.hypot(R, B);
      if (!(ee > w) || !Number.isFinite(ee))
        return;
      for (const [te, le] of S)
        if (Math.abs(Math.hypot(te - U, le - ne) - ee) > w)
          return;
      const H = (te, le) => Math.atan2(le - ne, te - U), se = (te) => (te % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), re = H(y, v);
      let oe = se(H(M, x) - re);
      se(H(T, b) - re) > oe && (oe -= 2 * Math.PI);
      for (const [te, le] of S)
        if ((oe > 0 ? se(H(te, le) - re) : se(re - H(te, le))) > Math.abs(oe) + 1e-9)
          return;
      const D = Math.min(i, 2 * Math.acos(Math.max(-1, 1 - t.tolerance / ee))), X = Math.max(1, Math.ceil(Math.abs(oe) / D - 1e-9));
      E = Array.from({ length: X + 1 }, (te, le) => le === 0 ? [y, v] : le === X ? [M, x] : [U + ee * Math.cos(re + oe * le / X), ne + ee * Math.sin(re + oe * le / X)]);
    }
    if (E.some(([k]) => !(k > w)))
      return;
    a.set(g.id, E);
  }
  const c = [...a.values()].flat().map(([g]) => g), l = Math.max(8, Math.ceil(360 / t.angleDeg - 1e-9), ...c.map((g) => Math.ceil(Math.PI / Math.max(Math.acos(Math.max(-1, 1 - t.tolerance / g)), 1e-9))));
  if (l > 4096)
    return;
  const f = Math.abs(o[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], u = Ts(An(f, o)), h = An(o, u), d = Array.from({ length: l }, (g, y) => Math.cos(2 * Math.PI * y / l)), m = Array.from({ length: l }, (g, y) => Math.sin(2 * Math.PI * y / l)), p = /* @__PURE__ */ new Map();
  for (const g of e) {
    const y = a.get(g.id), v = new Float64Array(3 * l * y.length);
    y.forEach(([N, I], k) => {
      for (let _ = 0; _ < l; _++)
        for (let R = 0; R < 3; R++)
          v[3 * (k * l + _) + R] = n[R] + I * o[R] + N * (d[_] * u[R] + m[_] * h[R]);
    });
    const M = Math.floor((y.length - 1) / 2), x = M * l, w = x + 1, S = x + l + 1, T = (N) => [v[3 * N], v[3 * N + 1], v[3 * N + 2]], b = T(x), E = T(w), A = T(S), P = [0, 1, 2].map((N) => (b[N] + E[N] + A[N]) / 3);
    let C;
    try {
      C = g.face.normalAt(P);
    } catch {
      return;
    }
    const O = yn(An(On(E, b), On(A, b)), [C.x, C.y, C.z]);
    if (!O)
      return;
    const z = new Uint32Array(6 * l * (y.length - 1));
    for (let N = 0; N + 1 < y.length; N++)
      for (let I = 0; I < l; I++) {
        const k = N * l + I, _ = N * l + (I + 1) % l, R = k + l, B = _ + l;
        z.set(O > 0 ? [k, _, B, k, B, R] : [k, B, _, k, R, B], 6 * (N * l + I));
      }
    p.set(g.id, { vertices: v, triangles: z });
  }
  return p;
}
const An = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Ts = (e) => {
  const t = Math.hypot(e[0], e[1], e[2]);
  return e.map((n) => n / t);
};
function Td(e, t, n) {
  const o = e._identity(), s = e.normalAt(), r = /* @__PURE__ */ new Set(), i = t.positions;
  let a;
  const c = /* @__PURE__ */ new Set();
  for (const w of e.edges()) {
    const S = [...w.faces()].filter((b) => b._identity() !== o);
    if (S.length !== 1)
      return;
    const T = S[0];
    if (T.geomType === "plane") {
      if (!(w._isStraight ? w._isStraight() : w.geomType === "line"))
        return;
      const b = w.start, E = w.end, A = t.add(b.x, b.y, b.z), P = t.add(E.x, E.y, E.z);
      a ?? (a = s.x * b.x + s.y * b.y + s.z * b.z), A !== P && r.add(A < P ? `${A},${P}` : `${P},${A}`);
    } else if (c.add(T._identity()), a === void 0) {
      const b = w.start;
      a = s.x * b.x + s.y * b.y + s.z * b.z;
    }
  }
  if (a === void 0)
    return;
  const l = 2e-5 + 1e-9 * Math.abs(a), f = (w) => Math.abs(s.x * i[3 * w] + s.y * i[3 * w + 1] + s.z * i[3 * w + 2] - a) <= l;
  for (const w of c) {
    const S = n.get(w);
    if (!S)
      return;
    for (const [T, b] of S)
      f(T) && f(b) && r.add(T < b ? `${T},${b}` : `${b},${T}`);
  }
  const u = /* @__PURE__ */ new Map();
  for (const w of r) {
    const [S, T] = w.split(",").map(Number);
    for (const [b, E] of [[S, T], [T, S]]) {
      const A = u.get(b);
      A ? A.push(E) : u.set(b, [E]);
    }
  }
  for (const w of u.values())
    if (w.length !== 2)
      return;
  const h = [], d = /* @__PURE__ */ new Set();
  for (const w of u.keys()) {
    if (d.has(w))
      continue;
    const S = [w];
    d.add(w);
    let T = w, b = u.get(w)[0];
    for (; b !== w; ) {
      if (d.has(b))
        return;
      S.push(b), d.add(b);
      const [E, A] = u.get(b), P = E === T ? A : E;
      T = b, b = P;
    }
    if (S.length < 3)
      return;
    h.push(S);
  }
  const m = Math.abs(s.x) < 0.9 ? [1, 0, 0] : [0, 1, 0], p = [s.x, s.y, s.z], g = Ts(An(m, p)), y = An(p, g), v = (w) => {
    let S = 0;
    for (let T = 0, b = w.length - 1; T < w.length; b = T++) {
      const E = w[b], A = w[T], P = i[3 * E] * g[0] + i[3 * E + 1] * g[1] + i[3 * E + 2] * g[2], C = i[3 * E] * y[0] + i[3 * E + 1] * y[1] + i[3 * E + 2] * y[2], O = i[3 * A] * g[0] + i[3 * A + 1] * g[1] + i[3 * A + 2] * g[2], z = i[3 * A] * y[0] + i[3 * A + 1] * y[1] + i[3 * A + 2] * y[2];
      S += P * z - O * C;
    }
    return Math.abs(S);
  }, M = h.map(v), x = M.indexOf(Math.max(...M));
  return [h[x], ...h.filter((w, S) => S !== x)];
}
const Ls = (e) => {
  const t = Math.round(e * 1e6) / 1e6;
  return Object.is(t, -0) ? 0 : t;
};
function gr(e, t) {
  const n = [], o = [], s = new Wn(), r = new Uint32Array(e.positions.length / 3);
  for (let a = 0; a < r.length; a++) {
    const c = Math.round(e.positions[3 * a] * 1e6), l = Math.round(e.positions[3 * a + 1] * 1e6), f = Math.round(e.positions[3 * a + 2] * 1e6);
    let u = s.get(c, l, f);
    u === void 0 && (u = n.length / 3, s.set(c, l, f, u), n.push(Ls(e.positions[3 * a]), Ls(e.positions[3 * a + 1]), Ls(e.positions[3 * a + 2]))), r[a] = u;
  }
  const i = /* @__PURE__ */ new Map();
  for (let a = 0; a < e.indices.length; a += 3) {
    const c = r[e.indices[a]], l = r[e.indices[a + 1]], f = r[e.indices[a + 2]];
    if (!(c === l || l === f || f === c)) {
      o.push(c, l, f);
      for (const u of [fn(c, l), fn(l, f), fn(f, c)])
        i.set(u, (i.get(u) ?? 0) + 1);
    }
  }
  for (const [a, c] of i) {
    const l = Math.floor(a / 67108864), f = a - l * 67108864;
    if (c !== 1 || i.get(fn(f, l)) !== 1)
      throw new F("kernel-failure", $`${t}: the exact tessellation is not a closed surface, so it cannot be displayed.`);
  }
  if (n.length > Ka || o.length > Wa)
    throw new F("unsupported", $`${t}: the exact display mesh exceeds 250000 vertices or 500000 triangles.`);
  if (o.length < 12)
    throw new F("kernel-failure", $`${t}: the exact result has no displayable solid.`);
  return { positions: n, indices: o };
}
function tn(e, t, n, o = Dr) {
  if (vd(t))
    for (const s of [!0, !1])
      try {
        const r = dn(e, t, { ...o, bands: s });
        if (!r)
          break;
        if (r.bands && r.planarFallbacks)
          continue;
        return gr(r, n);
      } catch (r) {
        if (r instanceof F && r.code === "unsupported")
          throw r;
      }
  return gr(e.tessellate(t, o), n);
}
function Ao({ positions: e, indices: t }) {
  let n = 0;
  for (let o = 0; o < t.length; o += 3) {
    const [s, r, i] = [3 * t[o], 3 * t[o + 1], 3 * t[o + 2]];
    n += e[s] * (e[r + 1] * e[i + 2] - e[r + 2] * e[i + 1]) - e[s + 1] * (e[r] * e[i + 2] - e[r + 2] * e[i]) + e[s + 2] * (e[r] * e[i + 1] - e[r + 1] * e[i]);
  }
  return n / 6;
}
const Gn = 1048576, ei = 4, zc = Object.freeze({ maxFeatureEdges: 400, maxShellFaces: 160, maxMemoryBytes: 512 * Gn, recycleAboveBytes: 192 * Gn, requestTimeoutMs: 6e4, maxStepImportBytes: 4 * Gn }), Ad = Object.freeze({ maxFeatureEdges: 1e3, maxShellFaces: 500, maxMemoryBytes: 2048 * Gn, recycleAboveBytes: 512 * Gn, requestTimeoutMs: 12e4, maxStepImportBytes: 16 * Gn }), Id = Object.freeze({ maxFeatureEdges: 1 / 0, maxShellFaces: 1 / 0, maxMemoryBytes: 1 / 0, recycleAboveBytes: 1 / 0, requestTimeoutMs: 1 / 0, maxStepImportBytes: 1 / 0 });
function Nd(e, t = zc) {
  const n = { ...t };
  for (const o of Object.keys(t)) {
    const s = e?.[o];
    typeof s == "number" && s > 0 && (n[o] = s);
  }
  return Object.freeze(n);
}
function Lc(e) {
  const t = e.requestTimeoutMs;
  return Number.isFinite(t) && t > 0 ? Math.max(1, Math.floor(t / 2e3)) : void 0;
}
function Bc(e) {
  const t = Lc(e);
  return { ...Number.isFinite(e.maxMemoryBytes) && e.maxMemoryBytes > 0 ? { maxMemoryBytes: e.maxMemoryBytes } : {}, ...t !== void 0 ? { guardSeconds: t } : {} };
}
const kd = (e) => {
  const t = e.part;
  return t && typeof t.faces == "function" ? t : void 0;
};
function Pd(e, t) {
  const [n, o, s] = t.faceNormal, r = Math.hypot(n, o, s);
  if (!(r > 0))
    return;
  const i = [n / r, o / r, s / r], a = e.filter((l) => {
    if (l.isPlanar === !1 || l.isPlanar === void 0 && l.geomType !== "plane")
      return !1;
    const f = l.normalAt();
    return f.x * i[0] + f.y * i[1] + f.z * i[2] > 1 - 1e-9;
  });
  if (!t.outermost)
    return a.length === 1 ? a[0] : void 0;
  const c = (l) => {
    const f = l.center?.();
    return f ? f.x * i[0] + f.y * i[1] + f.z * i[2] : 0;
  };
  return a.sort((l, f) => c(f) - c(l))[0];
}
function Uc(e, t, n = "all") {
  const o = kd(e);
  if (!o)
    return;
  const s = [...o.faces()];
  let r;
  if (t !== "shell" && t !== "draft" && n !== "all" && "edgeIndices" in n) {
    if (!o.edges)
      return;
    const c = [...o.edges()];
    r = n.edgeIndices.map((l) => c[l]).filter(Boolean);
  } else if (t !== "shell" && t !== "draft" && n !== "all") {
    const c = Pd(s, n);
    if (!c)
      return { edges: 0, curvedEdges: 0, faces: s.length, weightedEdges: 0 };
    r = c.edges();
  } else if (o.edges)
    r = o.edges();
  else {
    const c = /* @__PURE__ */ new Map();
    let l = 0;
    for (const f of s)
      for (const u of f.edges())
        c.set(u._identity?.() ?? String(l++), u);
    r = c.values();
  }
  let i = 0, a = 0;
  for (const c of r)
    i++, c.geomType !== "line" && a++;
  return { edges: i, curvedEdges: a, faces: s.length, weightedEdges: i - a + ei * a };
}
function Gc(e, t, n, o) {
  if (!Number.isFinite(o.maxFeatureEdges) && !Number.isFinite(o.maxShellFaces))
    return;
  const s = Uc(e, t, n);
  if (s) {
    if (t === "shell") {
      if (s.faces > o.maxShellFaces)
        throw new F("unsupported", $`Shelling a body with ${s.faces} faces is too much for the exact kernel on this device, which allows ${o.maxShellFaces}. Shell a simpler body, or add the holes after shelling.`);
    } else if (t === "draft") {
      if (s.faces > o.maxShellFaces)
        throw new F("unsupported", $`Drafting a body with ${s.faces} faces is too much for the exact kernel on this device, which allows ${o.maxShellFaces}. Draft a simpler body, or add the details after the draft. The model was not changed.`);
    } else if (s.weightedEdges > o.maxFeatureEdges) {
      const r = Math.floor(o.maxFeatureEdges / ei), i = o.maxFeatureEdges;
      throw new F("unsupported", t === "fillet" ? $`Rounding ${s.edges} edges (${s.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${r} curved or ${i} straight edges per feature. Choose a face with fewer edges.` : $`Beveling ${s.edges} edges (${s.curvedEdges} of them curved) at once is too much for the exact kernel on this device, which allows about ${r} curved or ${i} straight edges per feature. Choose a face with fewer edges.`);
    }
    return s;
  }
}
const Mn = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Bt = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Ft = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], un = (e) => Math.hypot(e[0], e[1], e[2]), Io = (e, t) => [0, 1, 2].map((n) => e.r[n][0] * t[0] + e.r[n][1] * t[1] + e.r[n][2] * t[2] + e.t[n]), Ln = (e, t) => [0, 1, 2].map((n) => e.r[n][0] * t[0] + e.r[n][1] * t[1] + e.r[n][2] * t[2]), sa = (e, t) => ({ r: [0, 1, 2].map((n) => [0, 1, 2].map((o) => e.r[n][0] * t.r[0][o] + e.r[n][1] * t.r[1][o] + e.r[n][2] * t.r[2][o])), t: Io(e, t.t) }), ra = (e) => {
  const t = [0, 1, 2].map((o) => [0, 1, 2].map((s) => e.r[s][o])), n = [0, 1, 2].map((o) => -(t[o][0] * e.t[0] + t[o][1] * e.t[1] + t[o][2] * e.t[2]));
  return { r: t, t: n };
}, Wo = { r: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t: [0, 0, 0] };
function _d(e) {
  const { o: t, u: n, v: o } = e.flat, { origin: s, u: r, v: i } = e.frame, a = [0, 1, 2].map((h) => r[h] * n[0] + i[h] * o[0]), c = [0, 1, 2].map((h) => r[h] * n[1] + i[h] * o[1]), l = Bt(a, c), f = [0, 1, 2].map((h) => [a[h], c[h], l[h]]), u = Ln({ r: f }, [t[0], t[1], 0]);
  return { r: f, t: Ft(s, u) };
}
function Cd(e, t) {
  if (t >= 1)
    return e;
  const n = e.r[0][0] + e.r[1][1] + e.r[2][2], o = Math.acos(Math.max(-1, Math.min(1, (n - 1) / 2)));
  if (o < 1e-9)
    return { r: Wo.r, t: e.t.map((E) => E * t) };
  let s = [e.r[2][1] - e.r[1][2], e.r[0][2] - e.r[2][0], e.r[1][0] - e.r[0][1]];
  un(s) < 1e-9 && (s = [0, 1, 2].map((A) => [0, 1, 2].map((P) => e.r[P][A] + (P === A ? 1 : 0))).sort((A, P) => un(P) - un(A))[0]);
  const r = s.map((E) => E / un(s)), i = Mn(e.t, r), a = Ft(e.t, r.map((E) => E * i)), c = Math.abs(r[0]) < 0.9 ? Bt(r, [1, 0, 0]) : Bt(r, [0, 1, 0]), l = c.map((E) => E / un(c)), f = Bt(r, l), u = Ft(l, Ln(e, l)), h = Ft(f, Ln(e, f)), d = Mn(Bt(u, h), r), m = Mn(Bt(a, h), r) / d, p = Mn(Bt(u, a), r) / d, g = [0, 1, 2].map((E) => l[E] * m + f[E] * p), y = o * t, v = Math.cos(y), M = Math.sin(y), x = [[0, -r[2], r[1]], [r[2], 0, -r[0]], [-r[1], r[0], 0]], w = [0, 1, 2].map((E) => [0, 1, 2].map((A) => (E === A ? v : 0) + M * x[E][A] + (1 - v) * r[E] * r[A])), T = (Mn(Bt(l, Ln(e, l)), r) >= 0 ? 1 : -1) > 0 ? w : [0, 1, 2].map((E) => [0, 1, 2].map((A) => (E === A ? v : 0) - M * x[E][A] + (1 - v) * r[E] * r[A])), b = Ft(g, Ln({ r: T }, g)).map((E, A) => E + r[A] * i * t);
  return { r: T, t: b };
}
function ia(e, t) {
  const [n, o, s] = t, r = Bt(Ft(o, n), Ft(s, n)), i = un(r);
  if (i < 1e-12)
    return !1;
  const a = e.map((c) => Mn(Ft(c, n), r) / i);
  return [0, 1, 2].some((c) => {
    const l = (c + 1) % 3;
    if (!(a[c] > 1e-5 && a[l] < -1e-5 || a[c] < -1e-5 && a[l] > 1e-5))
      return !1;
    const f = a[c] / (a[c] - a[l]), u = [0, 1, 2].map((h) => e[c][h] + (e[l][h] - e[c][h]) * f);
    return [[n, o], [o, s], [s, n]].every(([h, d]) => Mn(Bt(Ft(d, h), Ft(u, h)), r) > -1e-9 * i);
  });
}
function Od(e, t, n, o) {
  const s = [];
  for (const i of e) {
    const a = (i[0][0] + i[1][0] + i[2][0]) / 3, c = (i[0][1] + i[1][1] + i[2][1]) / 3, l = (h) => [h[0] + (a - h[0]) * 1e-3, h[1] + (c - h[1]) * 1e-3, 0], f = i.map(l), u = f.map((h) => [h[0] + n[0] * t * 0.999, h[1] + n[1] * t * 0.999, h[2] + n[2] * t * 0.999]);
    s.push(f.map((h) => Io(o, h)), u.map((h) => Io(o, h)));
  }
  const r = s.map((i) => ({ min: [0, 1, 2].map((a) => Math.min(i[0][a], i[1][a], i[2][a])), max: [0, 1, 2].map((a) => Math.max(i[0][a], i[1][a], i[2][a])) }));
  return { faces: s, boxes: r, min: [0, 1, 2].map((i) => Math.min(...r.map((a) => a.min[i]))), max: [0, 1, 2].map((i) => Math.max(...r.map((a) => a.max[i]))) };
}
const Bs = (e, t) => [0, 1, 2].every((n) => e.min[n] <= t.max[n] && t.min[n] <= e.max[n]), Fd = (e, t) => Bs(e, t) && e.faces.some((n, o) => Bs(e.boxes[o], t) && t.faces.some((s, r) => Bs(e.boxes[o], t.boxes[r]) && (ia(n, s) || ia(s, n))));
function Rd(e, t, n, o = 2e4) {
  const s = e.map(_d), r = t.map((b) => b.from !== b.to && e[b.from] && e[b.to]), i = e.map(() => -1);
  t.forEach((b, E) => {
    r[E] && i[b.to] < 0 && b.to !== 0 && (i[b.to] = E);
  });
  const a = t.map((b, E) => r[E] ? sa(ra(s[b.from]), s[b.to]) : Wo), c = e.map((b, E) => {
    const A = Ln(ra(s[E]), b.frame.n.map((C) => -C)), P = un(A) || 1;
    return A.map((C) => C / P);
  }), l = (b) => {
    const E = [];
    for (let A = b, P = 0; i[A] >= 0 && P < 1e3; P++)
      E.unshift(i[A]), A = t[i[A]].from;
    return E;
  }, f = e.map((b, E) => l(E)), u = (b, E, A, P = 1) => f[b].reduce((C, O) => sa(C, O === A ? Cd(a[O], P) : E.has(O) ? a[O] : Wo), Wo), h = (b, E) => t.some((A, P) => r[P] && (A.from === b && A.to === E || A.from === E && A.to === b));
  let d = 0;
  function m(b, E) {
    const A = e.map((O, z) => f[z].includes(b));
    let P = 0;
    e.forEach((O, z) => {
      if (!A[z])
        return;
      const N = u(z, E, b, 0), I = u(z, E, b, 1);
      for (const k of O.triangles)
        for (const _ of k) {
          const R = [_[0], _[1], 0];
          P = Math.max(P, un(Ft(Io(I, R), Io(N, R))));
        }
    });
    const C = Math.max(4, Math.min(48, Math.ceil(P * 1.6 / Math.max(n, 1e-3))));
    for (let O = 1; O <= C; O++) {
      const z = O / C;
      d++;
      const N = e.map((I, k) => Od(I.triangles, n, c[k], u(k, E, b, z)));
      for (let I = 0; I < e.length; I++)
        if (A[I]) {
          for (let k = 0; k < e.length; k++)
            if (!A[k] && !h(I, k) && Fd(N[I], N[k]))
              return k;
        }
    }
    return -1;
  }
  const p = t.map((b, E) => E).filter((b) => r[b]), g = [], y = /* @__PURE__ */ new Set();
  let v = !0;
  for (const b of p) {
    const E = m(b, y);
    if (E >= 0) {
      g.push({ bend: b, region: E }), v = !1;
      break;
    }
    y.add(b);
  }
  if (v)
    return { steps: p, blocked: g };
  const M = [], x = /* @__PURE__ */ new Set(), w = () => {
    if (M.length === p.length)
      return !0;
    for (const b of p)
      if (!(x.has(b) || d > o) && !(m(b, x) >= 0)) {
        if (x.add(b), M.push(b), w())
          return !0;
        x.delete(b), M.pop();
      }
    return !1;
  };
  if (w())
    return { steps: [...M], blocked: g };
  const S = new Set(p), T = [];
  for (const b of p) {
    S.delete(b);
    const E = m(b, S);
    E >= 0 && T.push({ bend: b, region: E }), S.add(b);
  }
  return { blocked: T.length ? T : g };
}
const j = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Q = (e, t, n = 1) => [e[0] + t[0] * n, e[1] + t[1] * n, e[2] + t[2] * n], q = (e, t) => Q(e, t, -1), Ce = (e, t) => [e[0] * t, e[1] * t, e[2] * t], st = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Mt = (e) => Math.hypot(e[0], e[1], e[2]), Xe = (e) => Ce(e, 1 / (Mt(e) || 1)), gt = Math.PI / 180, ae = (e) => {
  throw new F("invalid-input", e);
}, ct = /* @__PURE__ */ new WeakMap(), Dd = (e) => ct.get(e);
function nn(e, t) {
  const n = e && ct.get(e);
  return n && e !== t && ct.set(t, n), t;
}
function aa(e, t, n, o, s = 1) {
  const r = ct.get(e);
  if (!r)
    return t;
  const i = (c) => [c[0] * s, c[1] * s], a = (c) => ({ origin: o(c.origin), u: n(c.u), v: n(c.v), n: n(c.n) });
  return ct.set(t, {
    ...r,
    thickness: r.thickness * s,
    regions: r.regions.map((c) => ({ ...c, frame: a(c.frame), flat: { ...c.flat, o: i(c.flat.o) } })),
    bends: r.bends.map((c) => ({ ...c, radius: c.radius * s, allowance: c.allowance * s, axis: o(c.axis), along: n(c.along), start: n(c.start), out: n(c.out), strip: { ...c.strip, o: i(c.strip.o), from: c.strip.from * s, to: c.strip.to * s } }))
  }), t;
}
function zd(e, t) {
  const n = ct.get(e)?.bends.find((o) => o.feature === t);
  return n && { radius: n.radius, kFactor: n.kFactor, kSource: n.din ? "din6935" : "feature", allowance: n.allowance, ...n.position ? { bendPosition: n.position, cutBack: n.cutBack ?? 0 } : {} };
}
const Fo = (e, t, n) => [e.o[0] + t * e.u[0] + n * e.v[0], e.o[1] + t * e.u[1] + n * e.v[1]], Yn = (e, t, n) => [t * e.u[0] + n * e.v[0], t * e.u[1] + n * e.v[1]], Zn = (e, t) => {
  const n = q(t, e.origin);
  return [j(n, e.u), j(n, e.v)];
}, br = (e, t, n) => Q(Q(e.origin, e.u, t), e.v, n), mn = (e) => ct.get(e) ?? ae($("This body is not sheet metal. Make a sheet of a flat plate first (sheetmetal plate).")), It = (e, t, n) => Math.abs(e - t) <= 1e-6 * Math.max(1, n);
function Ld(e, t, n) {
  const o = () => ae($("A sheet is a flat plate of one thickness: extrude a closed sketch, and round or bevel its edges after bending."));
  if (e.solidCount(t) !== 1)
    return ae($("A sheet is one piece; this body has several."));
  const { faces: s } = e.topology(t), r = s.filter((y) => y.surface === "plane").sort((y, v) => v.area - y.area)[0];
  if (!r)
    return o();
  const i = s.filter((y) => y.surface === "plane" && j(y.normal, r.normal) < -1 + 1e-9 && It(y.area, r.area, r.area)).sort((y, v) => j(q(r.point, v.point), r.normal) - j(q(r.point, y.point), r.normal))[0], a = i ? j(q(r.point, i.point), r.normal) : 0;
  if (!i || !(a > 0) || !It(e.volume(t), a * r.area, a * r.area))
    return o();
  const c = [0, 1, 2].reduce((y, v) => Math.abs(r.normal[v]) > Math.abs(r.normal[y]) + 1e-9 ? v : y, 0), l = r.normal[c] > 0 ? r : i, f = l === r ? i : r, u = Xe(l.normal);
  if (!l.name || !f.name)
    return o();
  const h = c === 0 ? [0, 1, 0] : [1, 0, 0], d = Xe(Q(h, u, -j(h, u))), m = c === 2 ? [0, 1, 0] : [0, 0, 1], p = Xe(Q(Q(m, u, -j(m, u)), d, -j(m, d))), g = e.nameFaces(t, s.map(() => null));
  return ct.set(g, { thickness: a, radius: n.size, kFactor: n.kFactor ?? Ya, regions: [{ feature: "", a: l.name, b: f.name, frame: { origin: Ce(u, j(u, l.point)), u: d, v: p, n: u }, flat: { o: [0, 0], u: [1, 0], v: [0, 1] } }], bends: [] }), g;
}
function ti(e, t, n, o) {
  const s = n.radius ?? t.radius, r = n.kFactor ?? t.kFactor, { thickness: i } = t;
  s >= qs || ae($`The inside radius of a bend must be at least ${qs} mm.`);
  const a = r === "din6935" ? (e.sheetMetal.bendAllowance(90, { radius: s, thickness: i, kFactor: "din6935" }) / (90 * gt) - s) / i : r;
  return { angle: o, radius: s, kFactor: a, din: r === "din6935", allowance: o * gt * (s + a * i) };
}
const be = (e) => String(Number(e.toFixed(3)));
function ni(e, t) {
  const n = e instanceof Error ? e.message : String(e);
  if (/not cut free/i.test(n))
    return ae($`Beside this bend the sheet stands still, so it would tear. Cut a slot at both ends of the bend first, from the edge to at least ${be(t / 2)} mm past the bend line, or bend along a whole side.`);
  if (/does not cross the sheet/i.test(n))
    return ae($("The bend line does not cross the sheet."));
  if (/does not cut the sheet in two/i.test(n))
    return ae($`The bend does not divide the sheet in two. Keep the line at least ${be(t / 2)} mm away from edges along it, and let it cross the whole sheet.`);
  if (/holds more than the sheet/i.test(n))
    return ae($("Another bend or flange stands where this bend would be. Move the bend line."));
  throw e;
}
const oi = (e, t, n) => {
  const o = e.bbox(t), s = e.bbox(n);
  if ([0, 1, 2].some((i) => o.max[i] <= s.min[i] || s.max[i] <= o.min[i]))
    return 0;
  const r = e.intersect(t, n);
  return Math.abs(e.volume(r));
};
function Xt(e, t, { u: n, v: o }, s) {
  const r = st(n, o), i = [[n[0], o[0], r[0]], [n[1], o[1], r[1]], [n[2], o[2], r[2]]], a = i[0][0] + i[1][1] + i[2][2], c = Math.max(-1, Math.min(1, (a - 1) / 2)), l = [i[2][1] - i[1][2], i[0][2] - i[2][0], i[1][0] - i[0][1]], f = Mt(l) / 2;
  let u = t;
  if (f > 1e-12)
    u = e.rotate(u, Xe(l), Math.atan2(f, c) / gt);
  else if (c < 0) {
    const h = [0, 1, 2].reduce((m, p) => i[p][p] > i[m][m] ? p : m, 0), d = [0, 1, 2].map((m) => (i[m][h] + (h === m ? 1 : 0)) / 2);
    u = e.rotate(u, Xe(d), 180);
  }
  return e.translate(u, [s[0], s[1], s[2]]);
}
function Bd(e, t, n) {
  const o = dn(e, t, { tolerance: 0.02, angleDeg: 10, faces: !0 });
  if (!o?.faceOf)
    return !1;
  const s = [[], []];
  for (let i = 0; i < o.faceOf.length; i++) {
    const a = n(o.faceOf[i]);
    if (a === void 0)
      continue;
    const c = [0, 1, 2].map((l) => {
      const f = 3 * o.indices[3 * i + l];
      return [o.positions[f], o.positions[f + 1], o.positions[f + 2]];
    });
    s[a].push({ p: c, min: [0, 1, 2].map((l) => Math.min(c[0][l], c[1][l], c[2][l])), max: [0, 1, 2].map((l) => Math.max(c[0][l], c[1][l], c[2][l])) });
  }
  const r = (i, a) => {
    const [c, l, f] = a.p, u = st(q(l, c), q(f, c)), h = Mt(u);
    if (h < 1e-12)
      return !1;
    const d = i.p.map((m) => j(q(m, c), u) / h);
    return [0, 1, 2].some((m) => {
      const p = (m + 1) % 3, g = d[m], y = d[p];
      if (!(g > 1e-5 && y < -1e-5 || g < -1e-5 && y > 1e-5))
        return !1;
      const v = Q(i.p[m], q(i.p[p], i.p[m]), g / (g - y));
      return [[c, l], [l, f], [f, c]].every(([M, x]) => j(st(q(x, M), q(v, M)), u) >= 0);
    });
  };
  return s[0].some((i) => s[1].some((a) => [0, 1, 2].every((c) => i.min[c] < a.max[c] && a.min[c] < i.max[c]) && (r(i, a) || r(a, i))));
}
const jc = (e, t, n) => e.name === t.name && e.surface === t.surface && It(e.area, t.area, e.area) && (e.surface !== "plane" ? It(e.radius ?? 0, t.radius ?? 0, n) : j(e.normal, t.normal) > 1 - 1e-9 && Math.abs(j(q(e.point, t.point), e.normal)) < 1e-6 * Math.max(1, n)), qn = (e) => e.edges.reduce((t, n) => n.points.reduce((o, s) => Math.max(o, Math.abs(s[0]), Math.abs(s[1]), Math.abs(s[2])), t), 1);
function As(e, t, n, o, s) {
  const r = n.faces.filter((i, a) => !Sn(s[a] ?? i.name)).sort((i, a) => i.point[0] - a.point[0] || i.point[1] - a.point[1] || i.point[2] - a.point[2]);
  return r.forEach((i, a) => {
    s[i.index] = St(o, `w${a}.${r.length}`);
  }), e.nameFaces(t, s);
}
function ca(e, t, n) {
  const o = t.edges[n], s = o.faces.map((l) => t.faces[l].name), r = e.regions.findIndex((l) => s.includes(l.a) || s.includes(l.b)), i = e.regions[r], a = i && o.faces.find((l) => [i.a, i.b].includes(t.faces[l].name)), c = o.faces.find((l) => l !== a);
  return !i || a === void 0 || c === void 0 || o.curve !== "line" || Math.abs(j(t.faces[c].normal, t.faces[a].normal)) > 1e-6 || t.faces[c].surface !== "plane" ? ae($("A flange stands on a straight edge between a flat side of the sheet and its rim. Choose such an edge.")) : { p: o.points[0], q: o.points.at(-1), region: r, top: t.faces[a].name === i.a };
}
function In(e, t, n, o = [0, 0, 0]) {
  const s = Xe(q(n.q, n.p)), r = Q(n.p, o), i = n.top ? t.regions[n.region].a : t.regions[n.region].b, a = (c) => Mt(st(q(c, r), s)) < 1e-5 * Math.max(1, Mt(r));
  return e.edges.flatMap((c) => c.curve === "line" && c.faces.some((l) => e.faces[l].name === i && e.faces[l].surface === "plane") && a(c.points[0]) && a(c.points.at(-1)) ? [{ index: c.index, p: c.points[0], q: c.points.at(-1) }] : []);
}
function Ud(e, t) {
  const n = [], o = [], s = (i) => o[i] === i ? i : o[i] = s(o[i]), r = (i) => {
    const a = n.findIndex((c) => Mt(q(c, i)) < 1e-6 * Math.max(1, Mt(i)));
    return a >= 0 ? a : (n.push(i), o.push(n.length - 1), n.length - 1);
  };
  for (const i of e.edges)
    i.faces.includes(t) && (o[s(r(i.points[0]))] = s(r(i.points.at(-1))));
  return new Set(o.map((i, a) => s(a))).size;
}
function Vc(e, t, n, o, s, r, i) {
  const a = mn(n), c = e.topology(n), l = 4 * qn(c), f = Xe(q(s.q, s.p)), u = st(r, f), h = (I) => j(q(I, s.p), r), d = Ce(Q(s.p, s.q), 0.5), m = s.top ? a.regions[s.region].a : a.regions[s.region].b, p = (I, k) => Xt(e, e.translate(e.extrude(e.profile.polygon([[[I[0], I[1]], [k[0], I[1]], [k[0], k[1]], [I[0], k[1]]]]), k[2] - I[2]), [0, 0, I[2]]), { u: r, v: f, origin: Q(s.p, [0, 0, 0]) }, s.p), g = e.components(e.intersect(n, p([-i, -l, -l], [1, l, l]))), y = g.find((I) => In(e.topology(I), a, s).some((k) => j(q(k.p, d), f) * j(q(k.q, d), f) <= 0));
  if (!y)
    throw new F("kernel-failure", $("The sheet could not be cut back for this bend. The model was not changed."));
  const v = e.topology(y), M = v.edges.flatMap((I) => I.points), x = new Set(v.faces.map((I) => I.name)), w = () => ae($`The outside size can only stay if the sheet is cut back by ${be(i)} mm for this bend, and there is not that much sheet here. Bend it at the edge (position edge), or use a smaller radius or angle.`);
  for (const I of a.bends)
    if ((x.has(I.inner) || x.has(I.outer)) && Math.abs(j(I.along, r)) < 1 - 1e-7)
      return Math.abs(j(I.along, r)) < 1e-7 ? ae($`The outside size can only stay if the sheet is cut back by ${be(i)} mm, and the bend of ${t.nodes[I.feature]?.name ?? I.feature} lies there. Bend it at the edge (position edge), or use a smaller radius or angle.`) : ae($`This flange meets ${t.nodes[I.feature]?.name ?? I.feature} at a corner that is not square. There the outside size cannot be kept yet. At corners under 90° both can bend at the edge (position edge); at wider ones flanges side by side are not possible yet.`);
  if (M.some((I) => h(I) > 1e-5))
    return ae($`Beside this bend the sheet stands still, so it would tear. Cut a slot at both ends of the bend first, from the edge to at least ${be(i)} mm past where the bend starts, or bend along a whole side.`);
  const S = (I) => {
    const k = I.map((_) => _.name?.split("/").pop().split(":")[0]).map((_) => _ && t.nodes[_]).find((_) => _ && _.kind === "exact-feature");
    return ae($`${k ? k.name : $("A hole")} lies where this flange bends, because the outside size stays and the sheet is cut back by ${be(i)} mm. Move it, or bend at the edge (position edge).`);
  }, T = v.faces.filter((I) => Vd(t, I.name) === "cutout"), b = g.length === 1 ? p([-i, Math.min(...M.map((I) => j(q(I, s.p), f))) - 1, Math.min(...M.map((I) => j(q(I, s.p), u))) - 1], [1, Math.max(...M.map((I) => j(q(I, s.p), f))) + 1, Math.max(...M.map((I) => j(q(I, s.p), u))) + 1]) : y;
  if (In(v, a, s).length > 1 || v.faces.some((I) => I.name === m && I.surface === "plane" && Ud(v, I.index) > 1))
    return S(T);
  let E;
  try {
    E = e.subtract(n, b);
  } catch {
    return w();
  }
  if (!(e.volume(E) > 1e-6) || e.solidCount(E) !== 1)
    return w();
  const A = e.topology(E), P = In(A, a, s, Ce(r, -i));
  if (!P.length)
    return w();
  if (P.length > 1)
    return S(T);
  const C = (I, k) => new Set(I.edges.filter((_) => _.faces.includes(k)).flatMap((_) => _.faces).filter((_) => _ !== k).map((_) => I.faces[_].name)), O = (I, k) => I.faces.filter((_) => _.surface === "plane" && j(_.normal, r) > 1 - 1e-7 && Math.abs(h(_.point) - k) < 1e-5), z = O(c, 0).map((I) => ({ name: I.name, next: C(c, I.index) })), N = A.faces.map(() => null);
  for (const I of O(A, -i)) {
    const k = C(A, I.index);
    let _ = null, R = 0;
    for (const B of z) {
      const U = [...B.next].filter((ne) => ne && k.has(ne)).length;
      U > R && (R = U, _ = B.name);
    }
    _ && (N[I.index] = _);
  }
  return nn(n, As(e, E, A, o, N));
}
function Gd(e, t) {
  const n = Wc(e, e.nodes[t]?.source ?? ""), o = n.map((c) => e.nodes[c]);
  let s = -1;
  o.forEach((c, l) => {
    c?.kind === "exact-feature" && jd(c.operation) && (s = l);
  });
  const r = (c) => c?.kind === "exact-feature" && (c.operation === "fillet" || c.operation === "chamfer") || c?.kind === "boolean" && c.operation === "subtract", i = s < 0 ? [] : o.slice(s + 1), a = [...i].reverse().find((c) => c && !r(c)) ?? i[0];
  a && ae($`${a.name} broke the sheet: after it the body is no longer one sheet of one thickness. Cut sheet metal with Cut-out (sheetmetal cut), straight through a flat part of the sheet, then ${e.nodes[t]?.name ?? t} can follow.`);
}
const jd = (e) => e === "sheet" || e === "flange" || e === "bend" || e === "cutout", Vd = (e, t) => {
  const n = t ? e.nodes[t.split("/").pop().split(":")[0]] : void 0;
  return n?.kind === "exact-feature" ? n.operation : void 0;
};
function Xd(e, t, n, o, s, r, i) {
  const a = mn(n), { thickness: c } = a, l = s.angle, f = ti(e, a, s, l), { radius: u, allowance: h } = f, d = a.regions[r.region], m = (u + c) * Math.tan(l * gt / 2), p = s.size;
  if (p <= m + 1e-6 && ae($`This flange must be longer than ${be(m)} mm: that much of its length is the bend itself (radius ${be(u)}, thickness ${be(c)}, ${be(l)}°).`), s.inset)
    return Hc(e, t, n, o, s, r, i, { steps: [{ arc: l, r: u }, { line: p - m }], reach: s.bendPosition === "inward" ? m : 0, kind: "flange", inset: s.inset, ...s.relief ? { relief: s.relief } : {}, setback: m });
  const g = () => ae($("An earlier flange of this feature took an edge away. Give the edges to separate flange features.")), y = e.topology(n), [v, ...M] = In(y, a, r).filter((Te) => [Te.p, Te.q].every((ut) => j(q(ut, r.p), q(ut, r.q)) < 1e-6));
  if (!v || M.length)
    return g();
  const x = Xe(y.edges[v.index].faces.map((Te) => y.faces[Te]).find((Te) => Te.name !== d.a && Te.name !== d.b).normal), w = s.bendPosition === "inward", S = w ? Vc(e, t, n, o, { ...r, p: v.p, q: v.q }, x, m) : n, T = w ? e.topology(S) : y, b = w ? In(T, a, { ...r, p: v.p, q: v.q }, Ce(x, -m))[0] : v;
  if (!b)
    return g();
  const E = b.index;
  let [A, P] = [b.p, b.q];
  const C = Xe(q(P, A)), O = j(C, d.frame.u), z = j(C, d.frame.v);
  (Math.abs(O) > 1e-9 ? O < 0 : z < 0) && ([A, P] = [P, A]);
  const N = Xe(q(P, A)), I = Mt(q(P, A)), k = r.top ? d.frame.n : Ce(d.frame.n, -1), _ = j(q(A, d.frame.origin), N), R = Math.cos(l * gt), B = Math.sin(l * gt), U = Q(Ce(x, R), k, B), ne = Q(Ce(k, R), x, -B), ee = Q(A, k, u), H = Q(ee, ne, -(r.top ? u : u + c)), se = { origin: Q(H, U, -m), u: N, v: U, n: r.top ? ne : Ce(ne, -1) }, re = { ...se, origin: Q(se.origin, N, -_) }, oe = Math.min(1e-3, c / 100), D = e.translate(e.extrude(e.profile.polygon([[[oe, m + oe], [I - oe, m + oe], [I - oe, p - oe], [oe, p - oe]]]), c - 2 * oe), [0, 0, oe]), X = j(st(se.u, se.v), se.n) > 0 ? Ce(se.n, -c) : [0, 0, 0];
  p - m > 2 * oe && I > 2 * oe && oi(e, Xt(e, D, se, Q(se.origin, X)), S) > 1e-6 && ae($("This flange would run into another part of the sheet. Make it shorter or bend it less."));
  let te;
  try {
    te = e.sheetMetal.flange(S, [E], p, { radius: u, angle: l, kFactor: f.kFactor });
  } catch (Te) {
    return /holds more than the sheet/i.test(Te instanceof Error ? Te.message : "") ? ae($("Another bend or flange reaches beside this edge. At a corner wider than 90° leave a gap between the two flanges: an inset of at least 0.05 mm at that end (--inset).")) : ni(Te, h);
  }
  const le = e.volume(te) - e.volume(S), ye = I * c * (p - m + l * gt * (u + c / 2));
  if (Math.abs(le - ye) > 1e-5 * ye)
    throw new F("kernel-failure", $`The exact kernel built a flange of ${be(le)} mm³ instead of ${be(ye)} mm³. The model was not changed.`);
  const we = e.topology(te), Ne = qn(we), Le = St(o, `fbi${i}`), rt = St(o, `fbo${i}`), zt = we.faces.map((Te) => {
    if (T.faces.some((Y) => jc(Y, Te, Ne)))
      return null;
    const ut = (Y) => St(o, Y + i), Nt = (Y, _e) => Te.surface === "plane" && j(Te.normal, Y) > 1 - 1e-7 && Math.abs(j(q(Te.point, _e), Y)) < 1e-5 * Ne;
    if (Te.surface === "cylinder")
      return It(Te.radius ?? 0, u, Ne) ? Le : It(Te.radius ?? 0, u + c, Ne) ? rt : null;
    const Et = Q(ee, ne, -u);
    if (Nt(ne, Et))
      return ut("fi");
    if (Nt(Ce(ne, -1), Q(ee, ne, -(u + c))))
      return ut("fo");
    if (Nt(U, Q(re.origin, U, p)))
      return ut("fe");
    const Qe = Nt(Ce(N, -1), A) ? "s" : Nt(N, P) ? "z" : void 0, V = we.edges.filter((Y) => Y.faces.includes(Te.index)).flatMap((Y) => Y.faces).map((Y) => we.faces[Y]).filter((Y) => Y.surface === "cylinder");
    return Qe ? ut([u, u + c].every((Y) => V.some((_e) => It(_e.radius ?? 0, Y, Ne))) ? `fb${Qe}` : `f${Qe}`) : null;
  }), xe = As(e, te, we, o, zt), K = d.flat, Z = Zn(d.frame, A), ke = Fo(K, Z[0], Z[1]), Ee = Yn(K, j(N, d.frame.u), j(N, d.frame.v)), Pe = Yn(K, j(x, d.frame.u), j(x, d.frame.v)), Ze = h - m, He = St(o, `fi${i}`), $t = St(o, `fo${i}`);
  return ct.set(xe, {
    ...a,
    regions: [...a.regions, { feature: o, a: r.top ? He : $t, b: r.top ? $t : He, frame: re, flat: { o: [ke[0] + Pe[0] * Ze - Ee[0] * _, ke[1] + Pe[1] * Ze - Ee[1] * _], u: Ee, v: Pe } }],
    bends: [...a.bends, { feature: o, inner: Le, outer: rt, ...f, position: s.bendPosition, cutBack: s.bendPosition === "inward" ? m : 0, axis: ee, along: N, start: Ce(k, -1), out: x, from: r.region, to: a.regions.length, strip: { o: ke, u: Ee, v: Pe, from: 0, to: I }, up: r.top }]
  }), xe;
}
const yr = (e, t) => [e[0] * Math.cos(t) - e[1] * Math.sin(t), e[0] * Math.sin(t) + e[1] * Math.cos(t)];
function si(e, t) {
  let n = [0, 0], o = [1, 0];
  const s = [];
  for (const r of e) {
    const i = [-o[1], o[0]];
    if ("line" in r) {
      s.push({ start: n, d: o, left: i, line: r.line }), n = [n[0] + o[0] * r.line, n[1] + o[1] * r.line];
      continue;
    }
    const a = r.arc > 0, c = a ? r.r : r.r + t, l = a ? [n[0] + i[0] * c, n[1] + i[1] * c] : [n[0] - i[0] * c, n[1] - i[1] * c], f = r.arc * gt;
    s.push({ start: n, d: o, left: i, arc: { center: l, sweep: f, r: r.r, ref: c } });
    const u = yr([n[0] - l[0], n[1] - l[1]], f);
    n = [l[0] + u[0], l[1] + u[1]], o = yr(o, f);
  }
  return { pieces: s, end: n, d: o };
}
function ri(e, { pieces: t }, n) {
  const o = [], s = [];
  let r = [0, -n];
  const i = [r];
  for (const c of t) {
    if (c.line !== void 0) {
      const m = [c.start[0] + c.d[0] * c.line, c.start[1] + c.d[1] * c.line];
      o.push({ kind: "line", to: [m[0], m[1]] }), r = [r[0] + c.d[0] * c.line, r[1] + c.d[1] * c.line], i.push(r), s.push({ kind: "line", to: [0, 0] });
      continue;
    }
    const { center: l, sweep: f, ref: u } = c.arc, h = (m, p) => {
      const g = yr([m[0] - l[0], m[1] - l[1]], f * p);
      return [l[0] + g[0], l[1] + g[1]];
    };
    o.push({ kind: "arc", via: h(c.start, 0.5), to: h(c.start, 1) });
    const d = r;
    r = h(d, 1), i.push(r), s.push({ kind: "arc", via: h(d, 0.5), to: [0, 0] });
  }
  const a = [...o, { kind: "line", to: [i.at(-1)[0], i.at(-1)[1]] }];
  for (let c = s.length - 1; c >= 0; c--) {
    const l = i[c], f = s[c];
    a.push(f.kind === "arc" ? { kind: "arc", via: f.via, to: [l[0], l[1]] } : { kind: "line", to: [l[0], l[1]] });
  }
  return a.push({ kind: "line", to: [0, 0] }), e.profile.path([0, 0], a);
}
function Hd(e, t) {
  const { hem: n, size: o, gap: s = 0, angle: r = 180 } = e;
  if (n === "single" || n === "double") {
    const d = s / 2, m = d + t, p = n === "single" ? o - m : o - 2 * m;
    return p > 1e-6 || ae(n === "single" ? $`This hem must be longer than ${be(m)} mm: that much of its length is the fold (gap ${be(s)}, thickness ${be(t)}).` : $`This double hem must be longer than ${be(2 * m)} mm: that much of its length are its two folds (gap ${be(s)}, thickness ${be(t)}).`), { steps: n === "single" ? [{ arc: 180, r: d }, { line: p }] : [{ arc: 180, r: d }, { line: p }, { arc: -180, r: d }, { line: p + m }], reach: m };
  }
  const i = o, a = i + t;
  if (n === "rolled")
    return { steps: [{ arc: r, r: i }], reach: a };
  const c = r * gt, l = i - i * Math.cos(c), f = i - (i + t) * Math.cos(c), u = Math.min(l, f), h = (u - s) / -Math.sin(c);
  return s < 1e-3 && ae($("A teardrop hem needs a gap between its end and the sheet, at least 0.001 mm: touching, it would not be one solid.")), h > 1e-6 || ae($`At ${be(r)}° the end of this teardrop hem is closer than ${be(s)} mm to the sheet already. Turn it less or make the gap smaller.`), { steps: [{ arc: r, r: i }, { line: h }], reach: a };
}
function Kd(e, t, n, o, s, r, i) {
  const { steps: a, reach: c } = Hd(s, mn(n).thickness);
  return Hc(e, t, n, o, s, r, i, { steps: a, reach: c, kind: "hem" });
}
function Wd(e, t, n, o, s) {
  s.kind === "round" && ae($("A corner relief is rectangular or tear: a round one would have to be wrapped onto the bends, and the exact kernel cannot cut that so that the part still lays flat."));
  const r = mn(n), { thickness: i } = r, a = r.bends.filter((d) => d.feature === o), c = s.kind === "tear" ? Xc / 2 : s.size < 0 ? i : s.size;
  let l = n, f = 0;
  const u = /* @__PURE__ */ new Set(), h = Math.min(0.01, i / 50);
  for (const d of a)
    for (const m of r.bends) {
      if (d === m || d.from !== m.from)
        continue;
      const p = [r.bends.indexOf(d), r.bends.indexOf(m)].sort().join();
      if (u.has(p) || (u.add(p), Math.abs(j(d.along, m.along)) > 1 - 1e-6))
        continue;
      const { frame: g } = r.regions[d.from], y = (H) => Q(H.axis, H.start, H.radius), v = Zn(g, y(d)), M = Zn(g, y(m)), x = [j(d.along, g.u), j(d.along, g.v)], w = [j(m.along, g.u), j(m.along, g.v)], S = x[0] * w[1] - x[1] * w[0];
      if (Math.abs(S) < 1e-9)
        continue;
      const T = ((M[0] - v[0]) * w[1] - (M[1] - v[1]) * w[0]) / S, b = [v[0] + x[0] * T, v[1] + x[1] * T], E = (H) => j(q(br(g, b[0], b[1]), H.axis), H.along), A = (H) => Math.min(Math.abs(E(H) - H.strip.from), Math.abs(E(H) - H.strip.to)) <= c + 2 * (Math.max(d.radius, m.radius) + i) + 1e-6;
      if (!A(d) || !A(m))
        continue;
      const P = [], C = (H) => {
        const se = [j(H.out, g.u), j(H.out, g.v)];
        return [-se[0], -se[1]];
      }, O = C(m), z = C(d), N = [x[0] * (j(O, x) >= 0 ? 1 : -1), x[1] * (j(O, x) >= 0 ? 1 : -1)], I = [w[0] * (j(z, w) >= 0 ? 1 : -1), w[1] * (j(z, w) >= 0 ? 1 : -1)], k = b, _ = c, R = [k, [k[0] + N[0] * _, k[1] + N[1] * _], [k[0] + (N[0] + I[0]) * _, k[1] + (N[1] + I[1]) * _], [k[0] + I[0] * _, k[1] + I[1] * _]], B = j(st(g.u, g.v), g.n) > 0, U = i + 2 * h;
      P.push(Xt(e, e.translate(e.extrude(e.profile.polygon([R.map((H) => [H[0], H[1]])]), U), [0, 0, B ? -i - h : -h]), g, g.origin));
      for (const [H, se] of [[d, N], [m, I]]) {
        const re = H.angle, oe = Ce(H.start, -1), D = H.out, X = st(D, oe), te = E(H), le = Math.sign(se[0] * j(H.along, g.u) + se[1] * j(H.along, g.v)) || 1, ye = te, we = te + le * c, Ne = Math.min(0.5, re / 10), Le = e.extrude(ri(e, si([{ arc: re + Ne, r: H.radius - h }], i + 2 * h), i + 2 * h), c), rt = Q(Q(H.axis, H.start, H.radius - h), H.along, j(X, H.along) > 0 ? Math.min(ye, we) : Math.max(ye, we));
        P.push(e.rotate(Xt(e, Le, { u: D, v: oe }, rt), [H.along[0], H.along[1], H.along[2]], -Ne * (j(st(H.start, H.out), H.along) > 0 ? 1 : -1), [H.axis[0], H.axis[1], H.axis[2]]));
      }
      const ne = e.volume(l), ee = e.subtract(l, ...P);
      e.solidCount(ee) !== 1 && ae($("This corner relief would cut the sheet apart. Make it smaller.")), ne - e.volume(ee) > 1e-9 && (l = nn(n, ee), f++);
    }
  return f || ae($("There is no corner here where this flange meets another: a corner relief needs two bends whose lines meet at their ends.")), l;
}
const Xc = 0.1;
function Hc(e, t, n, o, s, r, i, a) {
  const c = mn(n), { thickness: l } = c, f = c.regions[r.region], { steps: u, reach: h, kind: d } = a, m = d === "hem", p = () => ae(m ? $("An earlier hem of this feature took an edge away. Give the edges to separate hem features.") : $("An earlier flange of this feature took an edge away. Give the edges to separate flange features.")), g = e.topology(n), [y, ...v] = In(g, c, r).filter((K) => [K.p, K.q].every((Z) => j(q(Z, r.p), q(Z, r.q)) < 1e-6));
  if (!y || v.length)
    return p();
  const M = Xe(g.edges[y.index].faces.map((K) => g.faces[K]).find((K) => K.name !== f.a && K.name !== f.b).normal);
  let x, w, S;
  const T = (K, Z) => {
    const ke = Xe(q(Z, K)), Ee = j(ke, f.frame.u), Pe = j(ke, f.frame.v);
    return (Math.abs(Ee) > 1e-9 ? Ee < 0 : Pe < 0) ? [Z, K] : [K, Z];
  }, [b, E] = a.inset ?? [0, 0];
  if (a.inset) {
    [w, S] = T(y.p, y.q);
    const K = Mt(q(S, w));
    if (K - b - E > 1e-3 || ae($`This edge is ${be(K)} mm long: there is nothing left of it between the two insets.`), x = n, h > 0) {
      const Z = a.relief ?? { kind: "rectangular", width: -1, depth: -1 }, ke = Z.kind === "tear" ? Xc : Z.width < 0 ? l : Z.width, Ee = Z.kind === "tear" ? 0 : Z.depth < 0 ? l : Z.depth, Pe = b > 1e-9 ? b - ke : -1, Ze = K - E + (E > 1e-9 ? ke : 1), He = [e.profile.polygon([[[-h, Pe], [1, Pe], [1, Ze], [-h, Ze]]])];
      for (const [Nt, Et, Qe] of [[b, b - ke, b], [E, K - E, K - E + ke]])
        Nt <= 1e-9 || Ee <= 0 || (Z.kind === "round" && Ee > ke / 2 ? He.push(e.profile.polygon([[[-(h + Ee - ke / 2), Et], [-h, Et], [-h, Qe], [-(h + Ee - ke / 2), Qe]]]), e.profile.translate(e.profile.circle(ke / 2), [-(h + Ee - ke / 2), (Et + Qe) / 2])) : He.push(e.profile.polygon([[[-(h + Ee), Et], [-h, Et], [-h, Qe], [-(h + Ee), Qe]]])));
      const $t = 4 * qn(g), Te = Xt(e, e.translate(e.extrude(e.profile.union(He[0], ...He.slice(1)), 2 * $t), [0, 0, -$t]), { u: M, v: Xe(q(S, w)) }, w), ut = e.subtract(n, Te);
      e.solidCount(ut) !== 1 && ae($("The notch for this flange and its reliefs would cut the sheet apart. Make the reliefs smaller, or the insets larger.")), x = nn(n, ut);
    }
    w = Q(w, M, -h), S = Q(S, M, -h);
  } else {
    x = h > 0 ? Vc(e, t, n, o, { ...r, p: y.p, q: y.q }, M, h) : n;
    const K = h > 0 ? In(e.topology(x), c, { ...r, p: y.p, q: y.q }, Ce(M, -h))[0] : y;
    if (!K)
      return p();
    [w, S] = T(K.p, K.q);
  }
  const A = e.topology(x), P = Xe(q(S, w)), C = Mt(q(S, w)), O = C - b - E, z = r.top ? f.frame.n : Ce(f.frame.n, -1), N = j(q(w, f.frame.origin), P), I = si(u, l), k = (K, Z, ke = 0) => Q(Q(Q(w, M, K), z, Z), P, ke), _ = (K) => Q(Ce(M, K[0]), z, K[1]);
  let R;
  try {
    R = e.extrude(ri(e, I, l), O);
  } catch {
    return ae(m ? $("This hem turns so far that it runs into itself. Turn it less, or make it larger.") : $("This flange could not be built. Make it longer, or bend it less."));
  }
  const B = st(M, z);
  R = Xt(e, R, { u: M, v: z }, j(B, P) > 0 ? Q(w, P, b) : Q(S, P, -E)), oi(e, R, x) > 1e-6 && ae(m ? $("This hem would run into another part of the sheet. Make it smaller, or turn it less.") : $("This flange would run into another part of the sheet. Make it shorter or bend it less."));
  const U = e.union(x, R), ne = I.pieces.reduce((K, Z) => K + (Z.line ?? Math.abs(Z.arc.sweep) * (Z.arc.r + l / 2)), 0), ee = e.volume(U) - e.volume(x), H = O * l * ne;
  if (e.solidCount(U) !== 1 || Math.abs(ee - H) > 1e-5 * H)
    throw new F("kernel-failure", m ? $`The exact kernel built a hem of ${be(ee)} mm³ instead of ${be(H)} mm³. The model was not changed.` : $`The exact kernel built a flange of ${be(ee)} mm³ instead of ${be(H)} mm³. The model was not changed.`);
  const se = e.topology(U), re = qn(se), oe = (K) => St(o, `${K}${i}`), D = (K, Z) => m ? St(o, `h${K}${i}.${Z}`) : St(o, `${K === "r" ? "fi" : K === "o" ? "fo" : K === "bi" ? "fbi" : "fbo"}${i}`), X = Yn(f.flat, j(M, f.frame.u), j(M, f.frame.v)), te = Yn(f.flat, j(P, f.frame.u), j(P, f.frame.v)), le = Zn(f.frame, w), ye = Fo(f.flat, le[0], le[1]), we = [], Ne = [];
  let Le = 0, rt = r.region;
  const zt = se.faces.map((K) => {
    if (A.faces.some((Ee) => jc(Ee, K, re)))
      return null;
    for (const [Ee, Pe] of I.pieces.entries()) {
      if (Pe.arc && K.surface === "cylinder" && K.axis && Math.abs(j(Xe(K.axis.direction), P)) > 1 - 1e-9 && Mt(st(q(K.axis.origin, k(...Pe.arc.center)), P)) < 1e-5 * re) {
        if (It(K.radius ?? 0, Pe.arc.r, re))
          return D("bi", Ee);
        if (It(K.radius ?? 0, Pe.arc.r + l, re))
          return D("bo", Ee);
      }
      if (Pe.line !== void 0 && K.surface === "plane") {
        const Ze = _(Pe.left), He = k(...Pe.start), $t = j(q(K.point, He), _(Pe.d));
        if ($t < -1e-6 * re || $t > Pe.line + 1e-6 * re)
          continue;
        if (j(K.normal, Ze) > 1 - 1e-7 && Math.abs(j(q(K.point, He), Ze)) < 1e-5 * re)
          return D("r", Ee);
        if (j(K.normal, Ze) < -1 + 1e-7 && Math.abs(j(q(K.point, Q(He, Ze, -l)), Ze)) < 1e-5 * re)
          return D("o", Ee);
      }
    }
    const Z = I.d, ke = k(...I.end);
    return K.surface === "plane" && j(K.normal, _(Z)) > 1 - 1e-7 && Math.abs(j(q(K.point, ke), _(Z))) < 1e-5 * re ? oe(m ? "he" : "fe") : null;
  }), xe = As(e, U, se, o, zt);
  for (const [K, Z] of I.pieces.entries()) {
    if (Z.line !== void 0) {
      const Qe = !m && !we.length ? a.setback ?? 0 : 0, V = _(Z.left), Y = k(...Z.start), _e = r.top ? Y : Q(Y, V, -l), Ro = _(Z.d), Bl = r.top ? V : Ce(V, -1), Ul = [ye[0] + X[0] * (Le - Qe) - te[0] * N, ye[1] + X[1] * (Le - Qe) - te[1] * N];
      we.push({ feature: o, a: r.top ? D("r", K) : D("o", K), b: r.top ? D("o", K) : D("r", K), frame: { origin: Q(Q(_e, P, -N), Ro, -Qe), u: P, v: Ro, n: Bl }, flat: { o: Ul, u: te, v: X } }), rt = c.regions.length + we.length - 1, Le += Z.line;
      continue;
    }
    const { center: ke, sweep: Ee, r: Pe } = Z.arc, Ze = ti(e, c, { ...s, radius: Pe }, Math.abs(Ee) / gt), He = k(...ke), $t = k(...Z.start), Te = Ee > 0, ut = D("bi", K), Nt = D("bo", K), Et = I.pieces[K + 1]?.line !== void 0 ? c.regions.length + we.length : rt;
    Ne.push({ feature: o, inner: ut, outer: Nt, ...Ze, ...m ? {} : { position: s.bendPosition, cutBack: h }, axis: He, along: P, start: Xe(q($t, He)), out: _(Z.d), from: rt, to: Et, strip: { o: [ye[0] + X[0] * Le, ye[1] + X[1] * Le], u: te, v: X, from: b, to: C - E }, up: Te === r.top }), Le += Ze.allowance;
  }
  return ct.set(xe, { ...c, regions: [...c.regions, ...we], bends: [...c.bends, ...Ne] }), xe;
}
const Yd = (e, t, n) => {
  const o = Math.atan2(j(e, n), j(e, t));
  return o < -1e-9 ? o + 2 * Math.PI : o;
};
function Zd(e, t, { from: n, along: o, normal: s, out: r, allowance: i, radius: a, thickness: c }) {
  const l = Q(n, r, -i / 2), f = 4 * qn(e.topology(t)), u = s, h = (P, C) => Xt(e, e.translate(e.extrude(e.profile.polygon([[[P, -f], [C, -f], [C, f], [P, f]]]), 2 * f), [0, 0, -f]), { u: r, v: o }, l), d = e.intersect(t, h(-f, 0)), m = e.intersect(t, h(0, i)), p = e.intersect(t, h(i, f)), g = e.topology(m).edges.flatMap((P) => P.points).map((P) => j(q(P, l), o)), y = Math.min(...g), v = Math.max(...g), M = v - y;
  if (!(e.volume(d) > 1e-9) || !(e.volume(p) > 1e-9) || !(e.volume(m) > 1e-9))
    return ni(new Error("does not cut the sheet in two"), i);
  (e.solidCount(m) !== 1 || Math.abs(e.volume(m) - M * i * c) > 1e-6 * M * i * c) && ae($("A fold of 180° needs the sheet whole across the bend: no hole or notch may reach into it. Move the line, or fold it less."));
  const x = si([{ arc: 180, r: a }], c);
  let w = Xt(e, e.extrude(ri(e, x, c), M), { u: r, v: u }, l);
  const S = st(r, u), T = j(S, o) > 0;
  w = e.translate(w, Ce(o, T ? y : v));
  const b = Q(l, u, a), E = e.rotate(e.translate(p, Ce(r, -i)), [o[0], o[1], o[2]], 180, [b[0], b[1], b[2]]);
  oi(e, E, d) > 1e-6 && ae($("Folded like this the sheet would run into itself. Bend it less, or move the line."));
  const A = e.union(d, w, E);
  if (e.solidCount(A) !== 1 || !e.isValid(A))
    throw new F("kernel-failure", $("The fold of 180° could not be built as one valid solid. The model was not changed."));
  return A;
}
function qd(e, t, n, o, s) {
  const r = mn(t), { thickness: i } = r, a = o.size, c = ti(e, r, o, a), { radius: l, allowance: f } = c, u = r.regions[s.region], { frame: h } = u, [d, m, p, g] = o.line, y = s.top ? h.n : Ce(h.n, -1), v = s.top ? 0 : -i, M = (V) => Q(V, h.n, v), x = M(br(h, d, m)), w = M(br(h, p, g)), S = Xe(q(w, x)), T = st(S, y), b = o.moves === "left" ? Ce(T, -1) : T, E = e.topology(t), A = Q(x, b, -f);
  let P;
  if (a >= 180 - 1e-9)
    P = Zd(e, t, { from: x, along: S, normal: y, out: b, allowance: f, radius: l, thickness: i });
  else
    try {
      P = e.sheetMetal.fold(t, [x, w], a, { radius: l, kFactor: c.kFactor, fixed: A });
    } catch (V) {
      return ni(V, f);
    }
  const C = Q(x, b, -f / 2), O = Q(C, y, l), z = Math.cos(a * gt), N = Math.sin(a * gt), I = (V) => {
    const Y = j(V, b), _e = j(V, y);
    return Q(Q(Q(V, b, Y * (z - 1) - _e * N), y, _e * (z - 1) + Y * N), S, 0);
  }, k = (V) => Q(O, I(q(Q(V, b, -f), O))), _ = e.volume(t), R = a * gt * i * i * Math.abs(0.5 - c.kFactor), B = e.topology(P), U = qn(B), ne = E.edges.filter((V) => V.faces.some((Y) => E.faces[Y].name === u.a)).flatMap((V) => V.points.map((Y) => j(q(Y, x), S))), ee = Math.min(...ne), H = Math.max(...ne);
  if (Math.abs(e.volume(P) - _) > 3 * R * (H - ee) + 1e-5 * _)
    throw new F("kernel-failure", $`The exact kernel folded ${be(_)} mm³ into ${be(e.volume(P))} mm³. The model was not changed.`);
  const se = (V, Y) => V.surface === "cylinder" && It(V.radius ?? 0, Y, U) && !!V.axis && Math.abs(j(Xe(V.axis.direction), S)) > 1 - 1e-9 && Mt(st(q(V.axis.origin, O), S)) < 1e-5 * U, re = B.faces.map((V) => se(V, l) ? "inner" : se(V, l + i) ? "outer" : "rest"), oe = B.faces.map(() => /* @__PURE__ */ new Set());
  for (const V of B.edges)
    for (const Y of V.faces)
      for (const _e of V.faces)
        Y !== _e && oe[Y].add(_e);
  const D = new Set(B.faces.flatMap((V, Y) => re[Y] !== "rest" || [...oe[Y]].some((_e) => re[_e] === "inner") && [...oe[Y]].some((_e) => re[_e] === "outer") ? [Y] : [])), X = /* @__PURE__ */ new Set(), te = [], le = I(y), ye = k(Q(x, b, f / 2));
  for (B.faces.forEach((V, Y) => {
    if (!(re[Y] !== "rest" || V.surface !== "plane" || ![...oe[Y]].some((_e) => re[_e] !== "rest")))
      for (const [_e, Ro] of [[le, 0], [Ce(le, -1), -i]])
        j(V.normal, _e) > 1 - 1e-7 && Math.abs(j(q(V.point, Q(ye, le, Ro)), _e)) < 1e-5 * U && j(q(V.point, ye), I(b)) > -1e-6 * U && te.push(Y);
  }); te.length; ) {
    const V = te.pop();
    X.has(V) || D.has(V) || (X.add(V), te.push(...oe[V]));
  }
  Bd(e, P, (V) => X.has(V) ? 1 : D.has(V) ? void 0 : 0) && ae($("Folded like this the sheet would run into itself. Bend it less, or move the line."));
  const we = new Set(B.faces.flatMap((V, Y) => !X.has(Y) && !D.has(Y) && V.name ? [V.name] : [])), Ne = (V) => St(n, V), Le = s.top ? u.a : u.b, rt = s.top ? u.b : u.a, zt = new Set(B.faces.flatMap((V, Y) => X.has(Y) && V.name ? [V.name] : [])), xe = Ne("fbi0"), K = Ne("fbo0"), Z = (V, Y) => {
    const _e = Zs(n, V, [Y]);
    return _e.length <= Va && Sn(_e) ? _e : "";
  }, ke = B.faces.map((V, Y) => re[Y] === "inner" ? xe : re[Y] === "outer" ? K : X.has(Y) ? V.name === Le ? Ne("fi0") : V.name === rt ? Ne("fo0") : V.name && we.has(V.name) ? Z("along", V.name) : null : D.has(Y) && V.name && (we.has(V.name) || zt.has(V.name)) ? Z("between", V.name) : null), Ee = As(e, P, B, n, ke), Pe = (V) => ({ origin: k(V.origin), u: I(V.u), v: I(V.v), n: I(V.n) }), Ze = r.regions.map((V, Y) => Y !== s.region && zt.has(V.a) ? { ...V, frame: Pe(V.frame) } : V), He = Ze.length, $t = r.bends.map((V) => zt.has(V.inner) ? { ...V, axis: k(V.axis), along: I(V.along), start: I(V.start), out: I(V.out), from: V.from === s.region ? He : V.from, to: V.to === s.region ? He : V.to } : V), Te = Zn(h, C), ut = Yn(u.flat, j(S, h.u), j(S, h.v)), Nt = Yn(u.flat, j(b, h.u), j(b, h.v)), Et = Ne("fi0"), Qe = Ne("fo0");
  return ct.set(Ee, {
    ...r,
    regions: [...Ze, { feature: n, a: s.top ? Et : Qe, b: s.top ? Qe : Et, frame: Pe(h), flat: u.flat }],
    bends: [...$t, { feature: n, inner: xe, outer: K, ...c, axis: O, along: S, start: Ce(y, -1), out: b, from: s.region, to: He, strip: { o: Fo(u.flat, Te[0], Te[1]), u: ut, v: Nt, from: ee, to: H }, up: s.top }]
  }), Ee;
}
function Kc(e, t) {
  const n = t.reduce((s, [r, i], a) => {
    const [c, l] = t[(a + 1) % t.length];
    return s + r * l - c * i;
  }, 0) < 0 ? -1 : 1;
  let o = [...e];
  for (let s = 0; s < t.length && o.length; s++) {
    const [r, i] = t[s], [a, c] = t[(s + 1) % t.length], l = ([u, h]) => n * ((a - r) * (h - i) - (c - i) * (u - r)), f = [];
    o.forEach((u, h) => {
      const d = o[(h + 1) % o.length], m = l(u), p = l(d);
      if (m >= 0 && f.push(u), m > 0 && p < 0 || m < 0 && p > 0) {
        const g = m / (m - p);
        f.push([u[0] + g * (d[0] - u[0]), u[1] + g * (d[1] - u[1])]);
      }
    }), o = f;
  }
  return Math.abs(o.reduce((s, [r, i], a) => {
    const [c, l] = o[(a + 1) % o.length];
    return s + r * l - c * i;
  }, 0)) / 2;
}
function Jd(e) {
  const { size: t, height: n, loops: o } = e;
  if (!o)
    return n !== void 0 ? { kind: "rectangle", width: t, depth: n } : { kind: "circle", radius: t / 2, segments: 64 };
  const s = o.map((i, a) => i.kind === "circle" ? { kind: "circle", id: `l${a}`, center: [i.center[0] * t, i.center[1] * t], radius: i.radius * t, segments: 64 } : { kind: "outline", id: `l${a}`, points: i.points.map(([c, l]) => [c * t, l * t]), ...i.bulges ? { bulges: i.bulges } : {} });
  if (s.length > 1)
    return { kind: "region", loops: s };
  const [r] = s;
  return r.kind === "circle" ? { kind: "circle", center: r.center, radius: r.radius, segments: 64 } : { kind: "outline", points: r.points, ...r.bulges ? { bulges: r.bulges } : {} };
}
function Qd(e, t, n, o, s, r, i) {
  const a = mn(n), { thickness: c } = a, l = a.regions[r.region], [f, u] = s.at, h = { version: 1, id: "cut", name: "", plane: "XY", profile: Jd(s) }, d = Math.min(0.05, qs / 4), m = e.profile.translate(s.angle ? e.profile.rotate(i(h), s.angle) : i(h), [f, u]), p = e.extrude(i(h), c + 2 * d);
  let g = So(e, p, ds(h, (A) => Number(A)), `${o}:g`);
  s.angle && (g = e.rotate(g, [0, 0, 1], s.angle));
  const { frame: y } = l, v = j(st(y.u, y.v), y.n) > 0, M = Xt(e, e.translate(g, [f, u, 0]), y, Q(y.origin, y.n, v ? -c - d : d)), x = e.tessellate(e.extrude(m, 1), { tolerance: 0.01, angleDeg: 5 }), w = [];
  for (let A = 0; A < x.indices.length; A += 3) {
    const P = [0, 1, 2].map((C) => {
      const O = 3 * x.indices[A + C];
      return [x.positions[O], x.positions[O + 1], x.positions[O + 2]];
    });
    P.every((C) => Math.abs(C[2]) < 1e-9) && w.push(P.map((C) => Fo(l.flat, C[0], C[1])));
  }
  for (const A of a.bends) {
    if (A.from !== r.region && A.to !== r.region)
      continue;
    const { o: P, u: C, v: O, from: z, to: N } = A.strip, I = (_, R) => [P[0] + _ * C[0] + R * O[0], P[1] + _ * C[1] + R * O[1]], k = [I(z, 0), I(N, 0), I(N, A.allowance), I(z, A.allowance)];
    w.reduce((_, R) => _ + Kc(R, k), 0) > 1e-6 && ae($`This cut-out reaches into the bend of ${t.nodes[A.feature]?.name ?? A.feature}. Move it, or cut it into the flat sheet before that bend (a cut-out may run across the line of a later bend).`);
  }
  const S = e.volume(n), T = e.subtract(n, M), b = S - e.volume(T), E = e.profile.area(m) * c;
  if (b > 1e-6 || ae($("This cut-out misses the sheet.")), b > E * (1 + 1e-5) + 1e-6)
    throw new F("kernel-failure", $`The exact kernel cut ${be(b)} mm³ out of the sheet instead of at most ${be(E)} mm³. The model was not changed.`);
  return e.solidCount(T) !== 1 && ae($("This cut-out would cut the sheet into pieces.")), nn(n, T);
}
function em(e, t, n, o, s, r) {
  if (s.operation === "sheet") {
    const c = Ld(e, n, s), l = ct.get(c);
    return ct.set(c, { ...l, regions: l.regions.map((f) => ({ ...f, feature: o })) }), c;
  }
  ct.has(n) || Gd(t, o);
  const i = mn(n);
  if (s.operation === "flange") {
    const c = e.topology(n), f = r.edges().map((u) => ca(i, c, u)).reduce((u, h, d) => Xd(e, t, u, o, s, h, d), n);
    return s.cornerRelief ? Wd(e, t, f, o, s.cornerRelief) : f;
  }
  if (s.operation === "hem") {
    const c = e.topology(n);
    return r.edges().map((f) => ca(i, c, f)).reduce((f, u, h) => Kd(e, t, f, o, s, u, h), n);
  }
  const a = () => {
    if (!s.on)
      return { region: 0, top: !0 };
    const { faces: c } = e.topology(n), l = new Set(r.faces([s.on]).map((u) => c[u].name)), f = i.regions.findIndex((u) => l.has(u.a) || l.has(u.b));
    return f < 0 ? ae($("Choose a flat side of the sheet, not its rim or a bend.")) : { region: f, top: l.has(i.regions[f].a) };
  };
  return s.operation === "bend" ? qd(e, n, o, s, a()) : Qd(e, t, n, o, s, a(), r.profile);
}
function tm(e, t, n) {
  const o = dn(e, t, { tolerance: 0.02, angleDeg: 5, faces: !0 }), { faces: s } = e.topology(t);
  if (!o?.faceOf)
    return [];
  const r = /* @__PURE__ */ new Map();
  o.faceOf.forEach((a, c) => {
    const l = [0, 1, 2].map((u) => {
      const h = 3 * o.indices[3 * c + u];
      return [o.positions[h], o.positions[h + 1], o.positions[h + 2]];
    }), f = r.get(a);
    f ? f.push(l) : r.set(a, [l]);
  });
  const i = (a, c, l, f) => {
    const u = s.filter((m) => m.name === c && m.surface === l).flatMap((m) => r.get(m.index) ?? []), h = u.map((m) => m.map(f)), d = h.flat();
    return { feature: a, triangles: h, bent: u, box: d.reduce((m, [p, g]) => [Math.min(m[0], p), Math.min(m[1], g), Math.max(m[2], p), Math.max(m[3], g)], [1 / 0, 1 / 0, -1 / 0, -1 / 0]) };
  };
  return [
    ...n.regions.map((a) => i(a.feature, a.a, "plane", (c) => {
      const [l, f] = Zn(a.frame, c);
      return Fo(a.flat, l, f);
    })),
    ...n.bends.map((a) => i(a.feature, a.inner, "cylinder", (c) => {
      const l = q(c, a.axis), f = Math.min(1, Yd(l, a.start, a.out) / (a.angle * gt)) * a.allowance, u = j(l, a.along), { o: h, u: d, v: m } = a.strip;
      return [h[0] + u * d[0] + f * m[0], h[1] + u * d[1] + f * m[1]];
    }))
  ];
}
function nm(e, t) {
  const n = /* @__PURE__ */ new Map();
  return t.forEach((o, s) => t.slice(s + 1).forEach((r) => {
    if (o.box[0] >= r.box[2] || r.box[0] >= o.box[2] || o.box[1] >= r.box[3] || r.box[1] >= o.box[3])
      return;
    let i = 0;
    const a = /* @__PURE__ */ new Set();
    if (o.triangles.forEach((f, u) => r.triangles.forEach((h, d) => {
      const m = Kc(f, h);
      m > 1e-6 && (i += m, a.add(o.bent[u]), a.add(r.bent[d]));
    })), i < 0.01)
      return;
    const c = [o.feature, r.feature].sort().join("|"), l = n.get(c);
    if (l) {
      l.area += i;
      for (const f of a)
        l.marks.add(f);
    } else
      n.set(c, { a: o.feature, b: r.feature, area: i, marks: a });
  })), [...n.values()].map(({ a: o, b: s, area: r, marks: i }) => ({ features: [o, s], names: [e.nodes[o]?.name ?? o, e.nodes[s]?.name ?? s], area: r, marks: [...i].flatMap((a) => a.flatMap((c) => [c[0], c[1], c[2]])) }));
}
function om(e, t, n, o, s) {
  const r = ct.get(o), i = e.topology(o), a = t.nodes[n].name, c = r ? { regions: r.regions.map(({ feature: x, a: w, b: S, frame: T }) => ({ feature: x, a: w, b: S, ...T })), defaults: { radius: r.radius, kFactor: r.kFactor } } : {};
  if (s.partsOnly)
    return { id: n, name: a, thickness: r?.thickness ?? 0, size: [0, 0], area: 0, outline: [], bends: [], overlaps: [], ...c };
  const l = r ? tm(e, o, r) : [], f = r ? nm(t, l) : [], u = r && i.faces.filter((x) => x.name === r.regions[0].b && x.surface === "plane").sort((x, w) => w.area - x.area)[0], h = e.sheetMetal.flatPattern(o, { ...u ? { fixedFace: u.index } : {}, ...r ? {} : { kFactor: s.kFactor ?? Ya } }), d = e.sheetMetal.bends(o);
  if (r && !f.length) {
    const x = (T) => {
      const b = /* @__PURE__ */ new Map();
      for (const E of T)
        E.name && E.surface === "plane" && b.set(E.name, (b.get(E.name) ?? 0) + E.area);
      return b;
    }, w = x(i.faces), S = x(e.topology(h.solid).faces);
    for (const T of r.regions)
      for (const b of [T.a, T.b]) {
        const E = w.get(b);
        if (E !== void 0 && !It(E, S.get(b) ?? 0, E))
          throw new F("kernel-failure", $`The flat pattern is not complete: ${t.nodes[T.feature]?.name ?? T.feature} has ${be(E)} mm² on the bent part and ${be(S.get(b) ?? 0)} mm² in the flat.`);
      }
  }
  const m = [], p = h.bends.map((x, w) => {
    const S = d.length === h.bends.length ? d[w]?.axis : void 0, T = S && r?.bends.find((b) => It(b.radius, x.radius, 1) && Math.abs(j(Xe(S.direction), b.along)) > 1 - 1e-7 && Mt(st(q(S.origin, b.axis), b.along)) < 1e-4);
    return m.push(T || void 0), {
      ...T ? { feature: T.feature, name: t.nodes[T.feature]?.name ?? T.feature } : {},
      angle: x.angle,
      radius: x.radius,
      kFactor: x.kFactor,
      kSource: T ? T.din ? "din6935" : "feature" : s.kFactor === "din6935" ? "din6935" : "assumed",
      allowance: x.allowance,
      length: x.length,
      direction: x.direction,
      line: [[x.line[0][0], x.line[0][1]], [x.line[1][0], x.line[1][1]]],
      ...T ? { marks: i.edges.filter((b) => b.faces.some((E) => i.faces[E].name === T.inner || i.faces[E].name === T.outer)).map((b) => b.points.flat()) } : {}
    };
  }), g = e.topology(h.solid), y = g.faces.map((x) => x.surface === "plane" && x.normal[2] < -1 + 1e-9), v = g.edges.filter((x) => x.faces.filter((w) => y[w]).length === 1).map((x) => x.points.flatMap((w) => [w[0], w[1]]));
  let M;
  if (s.order && r && r.bends.length && r.bends.every((x) => m.includes(x))) {
    const x = Rd(r.regions.map((T, b) => ({ frame: T.frame, flat: T.flat, triangles: l[b]?.triangles ?? [] })), r.bends, r.thickness), w = (T) => m.indexOf(r.bends[T]), S = (T) => t.nodes[r.regions[T].feature]?.name ?? r.regions[T].feature;
    M = { ...x.steps ? { steps: x.steps.map(w) } : {}, blocked: x.blocked.map(({ bend: T, region: b }) => ({ bend: w(T), by: S(b) })) };
  }
  return {
    id: n,
    name: a,
    thickness: h.thickness,
    size: [h.size[0], h.size[1]],
    area: e.profile.area(h.outline),
    outline: v,
    bends: p,
    overlaps: f,
    ...c,
    ...M ? { order: M } : {},
    ...s.dxf && !f.length ? { dxf: e.sheetMetal.flatPatternDxf(h, { bendLines: !!s.bendLines }) } : {}
  };
}
function Wc(e, t) {
  const n = [];
  for (let o = t; o && e.nodes[o] && !n.includes(o); ) {
    n.unshift(o);
    const s = e.nodes[o];
    o = s.source ?? s.inputs?.[0];
  }
  return n;
}
function Yc(e, t, n, o = {}) {
  const s = t.nodes[n];
  if (s?.kind !== "exact-feature")
    throw new F("invalid-input", $`${n} is not an exact feature`);
  const r = Yt(e, t, n, { local: !0, limits: o.limits, breps: o.breps });
  if (!e.isValid(r))
    throw new F("kernel-failure", $`${s.name}: the exact result is not a valid closed solid.`);
  const i = tn(e, r, s.name), a = zd(r, n), c = s.sketchId ? e.solidCount(r) : 1;
  return { display: { sourceKey: $s(t, n), ...i }, volume: e.volume(r), ...a ? { bend: a } : {}, ...c > 1 ? { pieces: c } : {} };
}
class Jn extends F {
  constructor(n, o, s, r = $("It was not used, and nothing was changed.")) {
    const i = s ?? $("Change the order in which its parts are joined, or export STL.");
    super("kernel-failure", `${o} ${r} ${i}`);
    Se(this, "bodyName");
    Se(this, "finding");
    Se(this, "wayOut");
    this.bodyName = n, this.finding = o, this.name = "CrossCheckError", this.wayOut = i;
  }
}
const Is = /* @__PURE__ */ new WeakMap();
function Zc(e, t, n) {
  Is.set(e, { mesh: t, ...n ? { observe: n } : {}, volumes: /* @__PURE__ */ new WeakMap(), moved: /* @__PURE__ */ new WeakMap(), seen: /* @__PURE__ */ new Map() });
}
const sm = 64;
function rm(e, t) {
  const n = {}, o = (s) => {
    n[s] || (n[s] = e.nodes[s], qa(e.nodes[s]).forEach(o));
  };
  return o(t), Wl({ ...e, roots: [t], nodes: n, assembly: void 0 });
}
const im = (e) => Is.has(e), la = (e) => {
  const t = Math.abs(e) * 100;
  return t >= 10 ? t.toFixed(0) : t >= 1 ? t.toFixed(1) : t.toPrecision(2);
}, Yo = (e, t) => Math.max(...[0, 1, 2].flatMap((n) => [Math.abs(e.min[n] - t.min[n]), Math.abs(e.max[n] - t.max[n])])), No = (e) => Math.max(...[0, 1, 2].flatMap((t) => [Math.abs(e.min[t]), Math.abs(e.max[t])]));
function qc(e, t) {
  const n = e.bbox(t), o = [...n.min], s = [...n.max], { positions: r } = e.tessellate(t, { tolerance: Math.max(...o.map((i, a) => s[a] - i)) * 2e-4, angleDeg: 5 });
  for (let i = 0; i < r.length; i++)
    o[i % 3] = Math.min(o[i % 3], r[i]), s[i % 3] = Math.max(s[i % 3], r[i]);
  return { min: o, max: s };
}
const am = /* @__PURE__ */ new Set(["plane", "cylinder", "cone", "sphere", "torus"]), cm = (e, t) => e.topology(t).faces.every((n) => am.has(n.surface)) ? e.bbox(t) : qc(e, t);
function Jc(e, t, n, o = "", s = "", r) {
  const i = e.volume(t);
  let a = e.bbox(t);
  const c = e.solidCount(t), l = Math.max(No(a), No(n.bounds)), f = n.area * l * 12e-8 + 1e-7 * n.volume, u = n.faceting.volume + f, h = 4 * n.faceting.sag + l * 1e-6 + 1e-4;
  let d = Yo(a, n.bounds);
  if (d > h && (a = qc(e, t), d = Yo(a, n.bounds)), d > h && r) {
    const v = r(), M = Yo(a, v.bounds);
    v.faceting.sag <= n.faceting.sag / 4 && M <= 0.4 * d && (d = Math.min(M, h));
  }
  const m = i - n.volume, { most: p, least: g } = n.solids, y = Math.abs(m) <= u ? d <= h ? c < g || c > p ? "solids" : void 0 : "box" : m < 0 ? "smaller" : "larger";
  return { id: o, name: s, volume: i, meshVolume: n.volume, volumeLimit: u, boxShift: d, boxLimit: h, solids: c, meshSolids: n.solids, ...y ? { fault: y } : {} };
}
function lm(e) {
  const { name: t, fault: n } = e, o = e.volume / e.meshVolume - 1;
  throw new Jn(t, n === "smaller" ? $`The exact result of “${t}” is ${la(o)} % smaller than the model.` : n === "larger" ? $`The exact result of “${t}” is ${la(o)} % larger than the model.` : n === "box" ? $`The exact result of “${t}” reaches ${e.boxShift.toPrecision(2)} mm further or less far than the model.` : $`The exact result of “${t}” has ${e.solids} separate solids, the model has ${e.meshSolids.most}.`);
}
function um(e, t, n, o, s) {
  const { positions: r, indices: i } = o, a = Ao(o), c = Za(r, i), l = Math.min(1.5 * c.sag, s), f = [1 / 0, 1 / 0, 1 / 0], u = f.map((p) => -p);
  for (let p = 0; p < r.length; p++)
    f[p % 3] = Math.min(f[p % 3], r[p]), u[p % 3] = Math.max(u[p % 3], r[p]);
  const h = No(n), d = l * c.area + h * h * h * 1e-9 + 1e-6 * Math.abs(a), m = Yo(n, { min: f, max: u });
  if (!(Math.abs(t - a) <= d && m <= 4 * s + 1e-6 * h))
    throw new F("kernel-failure", $`${e}: the kernel gives it ${t.toPrecision(6)} mm³, but its surface encloses ${a.toPrecision(6)} mm³, so the body in this file is damaged or was read wrongly. It was not imported. Import it as a mesh (STL, 3MF) instead.`);
}
function fm(e, t, n, o) {
  const s = e.bbox(n), r = Math.max(...[0, 1, 2].map((f) => s.max[f] - s.min[f])), i = e.tessellate(n, { tolerance: r * 2e-5, angleDeg: 2 }), a = Ao(i), c = Za(i.positions, i.indices), l = 1.5 * Math.min(c.sag, r * 2e-5) * c.area + No(s) ** 3 * 1e-9 + 1e-6 * o;
  if (Math.abs(o - a) > l)
    throw new Jn(t, $`The exact volume of “${t}” (${o.toPrecision(7)} mm³) does not fit its own surface, which encloses ${a.toPrecision(7)} mm³.`, $("This happens at rounded corners that are not square. Its shape is right: STEP export works, and the mesh measures are closer."), $("No exact measure is given."));
}
function hm(e) {
  const t = Is.get(e);
  if (!t)
    return;
  const n = /* @__PURE__ */ new Map();
  return {
    body(o, s, r) {
      const i = o.nodes[s];
      if (i.kind === "exact-feature")
        return;
      const a = rm(o, s);
      let c = t.seen.get(a);
      c || (c = t.mesh.witness(o, s, new Map([...n].map(([f, u]) => [f, u()])), e.volume(r)), t.seen.set(a, c), t.seen.size > sm && t.seen.delete(t.seen.keys().next().value));
      const l = Jc(e, r, c, s, i.name, () => t.mesh.witness(o, s, new Map([...n].map(([f, u]) => [f, u()])), e.volume(r) * 1e-3));
      t.observe?.(l), l.fault && lm(l);
    },
    feature(o, s, r, i, a, c) {
      mm(e, s.name, r, i, a);
      let l;
      n.set(s.id, () => l || (l = { ...(s.kind === "exact-feature" && s.display?.sourceKey === $s(o, s.id) ? s.display : void 0) ?? c(), sag: dm }));
    }
  };
}
const dm = 0.01;
function mm(e, t, n, o, s) {
  if (n.sheet || n.sketchId || n.surface)
    return;
  const r = e.volume(o), i = e.volume(s), a = e.bbox(o), c = e.bbox(s), l = Math.max(No(a), 1), f = e.topology(o), u = f.faces.reduce((x, w) => x + w.area, 0), h = f.edges.reduce((x, w) => x + w.length, 0), d = (x) => {
    throw new Jn(t, x, $("Try another size, or choose fewer edges or faces."));
  }, m = Math.max(...[0, 1, 2].flatMap((x) => [a.min[x] - c.min[x], c.max[x] - a.max[x]])), p = n.size, g = 1e-6 * (r + u * l * 0.01) + 1e-6, y = (x, w, S) => {
    i >= x - g && i <= w + g || d($`The exact result of “${t}” has ${i.toPrecision(6)} mm³. From ${r.toPrecision(6)} mm³ this step can make ${Math.max(0, x).toPrecision(6)} to ${w.toPrecision(6)} mm³.`), m > S + 1e-4 + 1e-6 * l && d($`The exact result of “${t}” reaches ${m.toPrecision(2)} mm further than this step can.`), e.solidCount(s) !== e.solidCount(o) && n.operation !== "shell" && d($`The exact result of “${t}” has ${e.solidCount(s)} separate solids, before it there were ${e.solidCount(o)}.`);
  };
  if (n.operation === "fillet" || n.operation === "chamfer") {
    const x = n.operation === "chamfer" ? n.distance2 ?? (n.angle !== void 0 ? p * Math.tan(n.angle * Math.PI / 180) : p) : p, w = 2.5 * p * Math.max(p, x) * h;
    return y(r - w, r + w, 0);
  }
  if (n.operation === "shell") {
    const x = u * p, w = p * p * h * 2 + 8 * p ** 3;
    return n.direction === "outward" ? y(0, x + w, p) : y(0, Math.min(r, x + w), 0);
  }
  const v = Math.hypot(...[0, 1, 2].map((x) => a.max[x] - a.min[x])), M = v * Math.tan(Math.abs(p) * Math.PI / 180);
  y(r - u * M, r + u * M, M);
}
function ii(e) {
  const t = Is.get(e);
  if (!t)
    return e;
  const n = (c) => {
    let l = t.volumes.get(c);
    if (l === void 0) {
      const f = t.moved.get(c);
      l = f ? n(f) : e.volume(c), t.volumes.set(c, l);
    }
    return l;
  }, o = (c) => {
    throw new F("kernel-failure", c);
  }, s = (c, ...l) => {
    const f = e.union(c, ...l);
    if (!l.length)
      return f;
    const u = [c, ...l], h = u.map(n), d = h.reduce((y, v) => y + v, 0), m = Math.max(...h), p = n(f), g = 1e-6 * d;
    return p < m - g && o($`The exact kernel joined ${u.length} parts into a body of ${p.toPrecision(6)} mm³, less than the largest of them (${m.toPrecision(6)} mm³). Change the order in which they are joined, or export STL.`), p > d + g && o($`The exact kernel joined ${u.length} parts into a body of ${p.toPrecision(6)} mm³, more than all of them together (${d.toPrecision(6)} mm³). Change the order in which they are joined, or export STL.`), f;
  }, r = (c, ...l) => {
    const f = e.subtract(c, ...l);
    if (!l.length)
      return f;
    const u = n(c), h = n(f), d = l.reduce((p, g) => p + n(g), 0), m = 1e-6 * u + 1e-6 * Math.min(d, u);
    return (h > u + m || h < u - d - m) && o($`The exact kernel cut a body of ${u.toPrecision(6)} mm³ down to ${h.toPrecision(6)} mm³ with tools of ${d.toPrecision(6)} mm³, which cannot be. Change the order of the cuts, or export STL.`), f;
  }, i = (c, ...l) => {
    const f = e.intersect(c, ...l), u = Math.min(...[c, ...l].map(n)), h = n(f);
    return h > u * (1 + 1e-6) && o($`The exact kernel found a common part of ${h.toPrecision(6)} mm³ for bodies of which one has only ${u.toPrecision(6)} mm³. Export STL instead.`), f;
  }, a = /* @__PURE__ */ new Set(["translate", "rotate", "mirror"]);
  return new Proxy(e, { get: (c, l) => {
    if (l === "union")
      return s;
    if (l === "subtract")
      return r;
    if (l === "intersect")
      return i;
    const f = Reflect.get(c, l, c);
    return a.has(l) ? (u, ...h) => {
      const d = f.call(c, u, ...h);
      return d !== u && t.moved.set(d, u), d;
    } : typeof f == "function" ? f.bind(c) : f;
  } });
}
const ua = 1e-7, fa = 1e-6, pm = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, ha = (e, t) => Math.abs(e - t) / Math.max(Math.abs(t), 1e-12), wr = (e) => [e[0], e[1], e[2]], gm = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function ai(e) {
  if (!(e instanceof F))
    return e;
  const t = e.message;
  let n, o;
  return /^This is not a STEP file/.test(t) ? o = $("This is not a STEP file: it does not start with ISO-10303-21.") : /^The STEP file is incomplete/.test(t) ? o = $("The STEP file is incomplete: it does not end with END-ISO-10303-21; (was it cut short?).") : /^STEP input must not be empty/.test(t) ? o = $("The STEP file is empty.") : /^The STEP file holds no solid/.test(t) ? o = $("The STEP file holds no solid (no B-rep body).") : (n = /^The STEP file is malformed: ([\s\S]*)$/.exec(t)) ? o = $`The STEP file is malformed: ${n[1]}` : (n = /^The STEP file cannot be read exactly: ([\s\S]*)$/.exec(t)) ? o = $`The STEP file cannot be read exactly, so nothing was imported: ${n[1]}` : (n = /^The STEP file's (.*) is an open surface \(a sheet\), not a closed solid\.$/.exec(t)) ? o = $`The STEP file's ${n[1]} is an open surface (a sheet), not a closed solid, so nothing was imported.` : (n = /^The STEP file's (.*) is not a valid closed solid, even after repair\.$/.exec(t)) ? o = $`The STEP file's ${n[1]} is not a valid closed solid, even after repair, so nothing was imported.` : (n = /^The STEP file holds (\d+) bodies; at most (\d+) can be imported\.$/.exec(t)) && (o = $`The STEP file holds ${n[1]} bodies; at most ${n[2]} can be imported at once.`), o ? new F(e.code, o, { cause: e }) : e;
}
function Qc(e, t, n, o) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new F("invalid-input", $("The STEP file is empty."));
  if (t.byteLength > os)
    throw new F("unsupported", $`The STEP file is larger than ${os / 1048576} MiB.`);
  let s;
  o?.({ phase: "read", done: 0, total: 1 });
  try {
    s = e.importStepBodies(t, { maxBodies: _o });
  } catch (c) {
    throw ai(c);
  }
  const r = n.replace(/\.(step|stp)$/i, "") || "STEP body", i = s.bodies.length, a = s.bodies.map(({ solid: c, name: l, color: f, occurrence: u, instanceOf: h, placement: d }, m) => {
    o?.({ phase: "body", done: m, total: i });
    const p = gm(l) || (i > 1 ? `${r} ${m + 1}` : r), g = { name: p, occurrence: u ? u.map((y) => ({ product: y.product, instance: y.instance })) : null, color: pm(f) };
    if (typeof h == "number" && d) {
      const y = d.rotation;
      return { ...g, copyOf: { source: h, transform: { position: wr(d.translation), rotation: zr([y[0][0], y[0][1], y[0][2], y[1][0], y[1][1], y[1][2], y[2][0], y[2][1], y[2][2]]), scale: [1, 1, 1] } } };
    }
    return { ...g, body: vt(e, c, p) };
  });
  return o?.({ phase: "body", done: i, total: i }), { bodies: a, notes: s.notes };
}
function vt(e, t, n) {
  const o = e.volume(t), s = e.area(t), r = e.bbox(t), i = e.exportStep(t);
  if (i.length > ss)
    throw new F("unsupported", $`${n}: its exact B-rep is larger than ${ss / 1048576} MiB as STEP, so it cannot be stored in the model.`);
  const a = tn(e, t, n, Js);
  return um(n, o, r, a, Js.tolerance), { brep: { format: "step", text: i }, measures: { volume: o, area: s, min: wr(r.min), max: wr(r.max) }, display: a };
}
function Ns(e, t, n) {
  const o = e.importStepBodies(t.brep.text, { maxBodies: 1 });
  if (o.bodies.length !== 1)
    throw new F("kernel-failure", $`${n}: the stored exact B-rep does not hold exactly one solid.`);
  const s = o.bodies[0].solid, r = e.bbox(s), i = t.measures;
  if (ha(e.volume(s), i.volume) > ua || ha(e.area(s), i.area) > ua || [0, 1, 2].some((a) => Math.abs(r.min[a] - i.min[a]) > fa || Math.abs(r.max[a] - i.max[a]) > fa))
    throw s.dispose(), new F("kernel-failure", $`${n}: its stored exact B-rep does not read back as it was imported (volume, area or box differ), so exact work on it is refused. Import the STEP file again.`);
  return s;
}
function go(e, t = 16) {
  const n = /* @__PURE__ */ new Map(), o = (r, i) => Ns(e, r, i), s = (r) => `${Yl(r)}|${JSON.stringify(r.measures)}`;
  return {
    /** Read every exact body of `nodes` that is not cached yet. Call outside `k.scope`. The bodies of
     * this request are all kept (a 58-body STEP board measured with only 16 kept read 42 of them
     * twice); older ones are dropped down to `capacity`. */
    warm(r) {
      const i = /* @__PURE__ */ new Set();
      for (const a of r) {
        if (a.kind !== "exact-body")
          continue;
        const c = a, l = s(c), f = n.get(l);
        if (i.add(l), f) {
          n.delete(l), n.set(l, f);
          continue;
        }
        n.set(l, o(c, c.name));
      }
      for (const [a, c] of n) {
        if (n.size <= Math.max(t, i.size))
          break;
        i.has(a) || (n.delete(a), c.dispose());
      }
    },
    /** The cached solid, or one read now (owned by the caller's scope). */
    solid(r) {
      return n.get(s(r)) ?? o(r, r.name);
    },
    get size() {
      return n.size;
    },
    clear() {
      for (const r of n.values())
        r.dispose();
      n.clear();
    }
  };
}
const Bo = (e) => String(Number(e.toPrecision(6))), bm = 1;
function ym(e, t, n, o, s) {
  if (typeof s.plane != "object")
    throw new F("invalid-input", $`${n.name}: its sketch does not lie on a face.`);
  const r = s.plane.face, i = e.topology(o).faces.filter((a) => a.name === r);
  try {
    return ql(t, n.source, r, Jl(i, () => Lr(t, r)));
  } catch (a) {
    throw new F("invalid-input", a instanceof Error ? a.message : String(a));
  }
}
function wm(e, t, n) {
  const { min: o, max: s } = e.bbox(t), r = [0, 1, 2, 3, 4, 5, 6, 7].map((a) => [a & 1 ? s[0] : o[0], a & 2 ? s[1] : o[1], a & 4 ? s[2] : o[2]]), i = (a) => [0, 1, 2].reduce((c, l) => c + (a[l] - n.origin[l]) * n.n[l], 0);
  return Math.max(0, -Math.min(...r.map(i))) + bm;
}
function da(e, t, n, o, s, r, i, a) {
  const c = So(e, e.extrude(s, a - i), ds(o, (l) => _t(l, t)), `${n}:g`);
  return Xt(e, e.translate(c, [0, 0, i]), r, r.origin);
}
function xm(e, t, n, o, s, r) {
  const i = Zl(t, s.sketchId, n.name), a = ym(e, t, n, o, i), c = r(i), l = e.profile.area(c), f = e.volume(o), u = e.solidCount(o), h = (M) => {
    throw new F("invalid-input", M);
  };
  if (s.operation === "extrude") {
    const M = da(e, t, n.id, i, c, a, 0, s.size), x = e.union(o, M), w = e.volume(x) - f, S = l * s.size;
    if (e.solidCount(x) > u && h($("This extrusion does not touch the body: draw the sketch where the face is.")), w > 1e-9 || h($("This extrusion adds nothing to the body: it lies inside it.")), w > S * (1 + 1e-6) + 1e-6)
      throw new F("kernel-failure", $`The exact kernel added ${Bo(w)} mm³ instead of at most ${Bo(S)} mm³. The model was not changed.`);
    return x;
  }
  const d = s.through ? wm(e, o, a) : s.size, m = da(e, t, n.id, i, c, a, -d, 0), p = e.subtract(o, m), g = f - e.volume(p), y = l * d;
  if (g > 1e-9 || h($("This cut misses the body: draw the sketch where the face is.")), g > y * (1 + 1e-6) + 1e-6)
    throw new F("kernel-failure", $`The exact kernel cut ${Bo(g)} mm³ out of the body instead of at most ${Bo(y)} mm³. The model was not changed.`);
  e.volume(p) > 1e-9 || h($("This cut takes away the whole body."));
  const v = Dd(o);
  return v && e.solidCount(p) === u && Math.abs(g - l * v.thickness) <= 1e-6 * Math.max(1, g) && nn(o, p), p;
}
const Ve = (e, t = "invalid-input") => {
  throw new F(t, e);
}, Mm = (e) => {
  const t = [e.start, ...e.segments.map(vm)], n = [];
  for (let o = e.segments.length - 1; o >= 0; o--) {
    const s = e.segments[o], r = t[o];
    n.push(s.kind === "line" ? { kind: "line", to: r } : s.kind === "arc" ? { kind: "arc", via: s.via, to: r } : { kind: "spline", through: [...s.through.slice(0, -1).reverse(), r] });
  }
  return { start: ao(e), segments: n };
}, vm = (e) => e.kind === "spline" ? e.through[e.through.length - 1] : e.to, $m = (e, t) => {
  const n = (o) => [o[0] + t[0], o[1] + t[1], o[2] + t[2]];
  return { start: n(e.start), segments: e.segments.map((o) => o.kind === "line" ? { kind: "line", to: n(o.to) } : o.kind === "arc" ? { kind: "arc", via: n(o.via), to: n(o.to) } : { kind: "spline", through: o.through.map(n) }) };
}, so = (e) => ({ start: e.start, segments: e.segments.map((t) => t.kind === "spline" ? { kind: "spline", through: t.through } : t) }), Qt = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1], e[2] - t[2]);
function Em(e, t) {
  const n = Qt(e.start, t.start) + Qt(ao(e), ao(t));
  return Qt(e.start, ao(t)) + Qt(ao(e), t.start) < n - 1e-9 ? { b: Mm(t), turned: !0 } : { b: t, turned: !1 };
}
function ma(e, t, n) {
  const { scale: o, rotation: s, position: r } = n.transform;
  let i = t;
  return o.some((a) => a !== 1) && (i = e.sheet.scale(i, o)), [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((a, c) => {
    s[c] && (i = e.sheet.rotate(i, a, s[c]));
  }), r.some((a) => a !== 0) && (i = e.sheet.translate(i, r)), i;
}
function el(e, t, n) {
  let o, s, r = !1;
  switch (n.from) {
    case "grid":
      o = e.sheet.grid(n.rows);
      break;
    case "cloud": {
      const i = n.points, a = [0, 1, 2].map((h) => Math.min(...i.map((d) => d[h]))), c = [0, 1, 2].map((h) => Math.max(...i.map((d) => d[h]))), l = Math.hypot(...c.map((h, d) => h - a[d])), f = e.sheet.fitPoints(i, { ...n.controls !== void 0 ? { controls: n.controls } : {}, ...n.smoothing !== void 0 ? { smoothing: n.smoothing } : {} });
      o = f.sheet, s = { maxDistance: f.report.maxDistance, rmsDistance: f.report.rmsDistance };
      const u = n.tolerance ?? eu(l);
      s.maxDistance <= u || Ve($`${n.name}: the points lie up to ${s.maxDistance.toPrecision(3)} mm from the fitted surface, more than the ${u.toPrecision(3)} mm allowed. They are no surface seen from one side (a height field). Give them as rows (a grid), or allow more with --tolerance.`);
      break;
    }
    case "between": {
      const i = Em(n.curves[0], n.curves[1]);
      r = i.turned, o = e.sheet.ruled(so(n.curves[0]), so(i.b));
      break;
    }
    case "along": {
      const i = _t(n.distance, t), a = n.direction.map((c) => c * i);
      o = e.sheet.ruled(so(n.curves[0]), so($m(n.curves[0], a)));
      break;
    }
    case "fill":
      o = e.sheet.fill(n.curves.map(so), { tangent: !1 });
      break;
  }
  return ms(e, n.name, o), { sheet: o, ...s ? { fit: s } : {}, ...r ? { turned: r } : {} };
}
function ms(e, t, n) {
  const o = e.sheet.problems(n);
  o.length && Ve($`${t}: the kernel finds the surface faulty (${o.slice(0, 3).join("; ")}). It was not used.`, "kernel-failure");
  const s = e.sheet.bbox(n), r = Math.max(1e-6, ...[0, 1, 2].map((l) => s.max[l] - s.min[l])), i = e.sheet.area(n), a = e.sheet.tessellate(n, { tolerance: r * 1e-4, angleDeg: 5 }), c = tl(a);
  Math.abs(i - c) <= 0.01 * i + r * r * 1e-9 || Ve($`${t}: the kernel gives the surface ${i.toPrecision(6)} mm², but its mesh has ${c.toPrecision(6)} mm². It was not used.`, "kernel-failure");
}
const tl = ({ positions: e, indices: t }) => {
  let n = 0;
  for (let o = 0; o < t.length; o += 3) {
    const s = 3 * t[o], r = 3 * t[o + 1], i = 3 * t[o + 2], a = [e[r] - e[s], e[r + 1] - e[s + 1], e[r + 2] - e[s + 2]], c = [e[i] - e[s], e[i + 1] - e[s + 1], e[i + 2] - e[s + 2]];
    n += Math.hypot(a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]) / 2;
  }
  return n;
};
function xr(e, t, n, o) {
  const s = o.cache.get(n);
  if (s)
    return s;
  const r = t.nodes[n];
  let i;
  if (r?.kind === "surface")
    i = ma(e, el(e, t, r).sheet, r);
  else if (r?.kind === "exact-feature" && r.operation === "join") {
    const a = ci(e, t, r, Co(r, t).surface, o);
    if (a.kind === "solid")
      return Ve($`${r.name} is closed: it is a solid now, not a sheet. Use it as a body.`);
    i = ma(e, a.sheet, r);
  } else
    return Ve($`${r?.name ?? n} is a solid, not a sheet. Thicken, join and cut take sheets; use Split for a flat cut of a solid.`);
  return o.cache.set(n, i), i;
}
function nl(e) {
  const t = e.edges.filter((a) => a.faces.length === 1), n = new Set(t.map((a) => a.index)), o = [], s = (a) => {
    const c = e.edges[a].points;
    return [c[0], c[c.length - 1]];
  }, r = Math.max(1, ...t.flatMap((a) => a.points.flatMap((c) => c.map(Math.abs)))), i = 1e-6 * r;
  for (; n.size; ) {
    const a = n.values().next().value;
    n.delete(a);
    const c = [a];
    let [l, f] = s(a);
    for (let u = !0; u && Qt(l, f) > i; ) {
      u = !1;
      for (const h of n) {
        const [d, m] = s(h);
        if (Qt(d, f) <= i)
          f = m;
        else if (Qt(m, f) <= i)
          f = d;
        else if (Qt(d, l) <= i)
          l = m;
        else if (Qt(m, l) <= i)
          l = d;
        else
          continue;
        c.push(h), n.delete(h), u = !0;
        break;
      }
    }
    o.push(c);
  }
  return o;
}
function Sm(e, t) {
  const n = t.flatMap((c) => e.edges[c].points), o = n.length, s = [0, 1, 2].map((c) => n.reduce((l, f) => l + f[c], 0) / o), r = [0, 0, 0];
  for (let c = 0; c < o; c++) {
    const l = n[c], f = n[(c + 1) % o];
    r[0] += (l[1] - f[1]) * (l[2] + f[2]), r[1] += (l[2] - f[2]) * (l[0] + f[0]), r[2] += (l[0] - f[0]) * (l[1] + f[1]);
  }
  const i = Math.hypot(...r), a = Math.max(...[0, 1, 2].map((c) => Math.max(...n.map((l) => l[c])) - Math.min(...n.map((l) => l[c]))));
  return i < 1e-12 ? { off: 1 / 0, size: a } : { off: Math.max(...n.map((c) => Math.abs(c.reduce((l, f, u) => l + (f - s[u]) * r[u], 0)) / i)), size: a };
}
function ci(e, t, n, o, s) {
  const r = [n.source, ...n.others ?? []].map((m) => xr(e, t, m, s)), i = o.size;
  let a = e.sheet.stitch(r, { tolerance: i }), c = r.reduce((m, p) => m + e.sheet.area(p), 0);
  if (o.close && a.kind === "sheet") {
    const m = a.sheet, p = e.sheet.topology(m), g = [];
    for (const y of nl(p)) {
      const { off: v, size: M } = Sm(p, y);
      v <= Math.max(1e-6 * M, i) || Ve($`${n.name}: an opening of ${M.toPrecision(3)} mm is not flat (${v === 1 / 0 ? "its edges do not go round" : `${v.toPrecision(2)} mm out of its plane`}), so it cannot be capped. Fill it with a surface (surface fill) and join that.`), g.push(e.sheet.fill([{ body: m, edgeIndices: y }], { tangent: !1 }));
    }
    c += g.reduce((y, v) => y + e.sheet.area(v), 0), g.length && (a = e.sheet.stitch([m, ...g], { tolerance: i }));
  }
  if (a.kind === "sheet")
    return ms(e, n.name, a.sheet), { kind: "sheet", sheet: a.sheet, open: a.report.openEdges };
  const l = a.solid, f = e.volume(l), u = e.bbox(l), h = Math.max(...[0, 1, 2].map((m) => u.max[m] - u.min[m]));
  (!(f > 1e-6 * h ** 3) || !e.isValid(l)) && Ve($`${n.name}: the pieces close, but around no volume (${f.toPrecision(3)} mm³): some lie on each other. Leave out the doubled piece.`);
  const d = e.area(l);
  return Math.abs(d - c) <= 1e-6 * c + 1e-9 || Ve($`${n.name}: the joined body has ${d.toPrecision(7)} mm² of surface, its pieces ${c.toPrecision(7)} mm². It was not used.`, "kernel-failure"), li(e, n.name, l, f), { kind: "solid", solid: l, open: 0 };
}
function Tm(e, t, n, o) {
  li(e, t, n, o);
}
function li(e, t, n, o) {
  const s = e.bbox(n), r = Math.max(...[0, 1, 2].map((f) => s.max[f] - s.min[f])), i = r * 1e-4, a = e.tessellate(n, { tolerance: i, angleDeg: 5 }), c = Ao(a), l = tl(a);
  Math.abs(o - c) <= 1.5 * i * l + 1e-6 * o || Ve($`${t}: the kernel gives it ${o.toPrecision(7)} mm³, but its surface encloses ${c.toPrecision(7)} mm³. It was not used.`, "kernel-failure");
}
function Am(e, t, n, o, s) {
  if (o.operation === "thicken") {
    const p = xr(e, t, n.source, s), g = e.sheet.area(p), y = Math.abs(o.size), v = e.sheet.thicken(p, o.size, o.both ? { both: !0 } : {}), M = e.volume(v), x = e.sheet.bbox(p), w = e.bbox(v);
    (!e.isValid(v) || e.solidCount(v) !== 1) && Ve($`${n.name}: the thickened sheet is not one closed solid.`, "kernel-failure");
    const S = e.sheet.topology(p).edges.reduce((A, P) => A + (P.faces.length === 1 ? P.length : 0), 0), T = (e.area(v) - S * y) / 2, b = T * y;
    M >= 0.5 * g * y && M <= 1.5 * g * y && Math.abs(M - b) <= 0.02 * b || Ve($`${n.name}: a sheet of ${g.toPrecision(6)} mm² thickened by ${y} mm has ${M.toPrecision(6)} mm³; its surface says ${b.toPrecision(6)} mm³. It was not used.`, "kernel-failure");
    const E = Math.max(...[0, 1, 2].flatMap((A) => [x.min[A] - w.min[A], w.max[A] - x.max[A]]));
    return E > y * (1 + 1e-6) + 1e-4 && Ve($`${n.name}: the thickened sheet reaches ${E.toPrecision(3)} mm beyond the sheet, more than its thickness. It was not used.`, "kernel-failure"), li(e, n.name, v, M), v;
  }
  if (o.operation === "join") {
    const p = ci(e, t, n, o, s);
    return p.kind === "sheet" && Ve($`${n.name}: ${p.open} edges are still open, so it is a sheet, not a solid. Join the missing pieces, or close flat openings (surface close). ${Br(n)}`), p.solid;
  }
  const r = s.solid(n.source), i = xr(e, t, n.others[0], s);
  let a;
  try {
    a = e.sheet.split(r, i);
  } catch (p) {
    throw p instanceof Error && /does not cut through/i.test(p.message) && Ve($`${n.name}: the sheet does not cut through the body. Its edges end inside the body or it misses it: make the sheet reach past the body on every side.`), p;
  }
  const c = e.volume(r), [l, f] = a.map((p) => e.volume(p)), u = e.bbox(r), h = Math.max(...[0, 1, 2].map((p) => u.max[p] - u.min[p]));
  l > 1e-9 * h ** 3 && f > 1e-9 * h ** 3 || Ve($`${n.name}: the sheet does not cut through the body, so nothing is cut off.`), Math.abs(l + f - c) <= 1e-6 * c || Ve($`${n.name}: the two sides have ${(l + f).toPrecision(7)} mm³ together, the body had ${c.toPrecision(7)} mm³. It was not used.`, "kernel-failure");
  const d = o.keep === "below" ? a[1] : a[0], m = e.bbox(d);
  return [0, 1, 2].some((p) => m.min[p] < u.min[p] - 1e-6 * h - 1e-6 || m.max[p] > u.max[p] + 1e-6 * h + 1e-6) && Ve($`${n.name}: the side kept reaches out of the body it was cut from. It was not used.`, "kernel-failure"), d;
}
const Im = (e, t, n) => e.nameFaces(t, Pc(e.topology(t)).map((o) => St(n, o)));
function pa(e, t, n) {
  const o = e.sheet.tessellate(t, Dr), s = [], r = [], i = new Wn(), a = new Uint32Array(o.positions.length / 3), c = (f) => {
    const u = Math.round(f * 1e6) / 1e6;
    return Object.is(u, -0) ? 0 : u;
  };
  for (let f = 0; f < a.length; f++) {
    const u = Math.round(o.positions[3 * f] * 1e6), h = Math.round(o.positions[3 * f + 1] * 1e6), d = Math.round(o.positions[3 * f + 2] * 1e6);
    let m = i.get(u, h, d);
    m === void 0 && (m = s.length / 3, i.set(u, h, d, m), s.push(c(o.positions[3 * f]), c(o.positions[3 * f + 1]), c(o.positions[3 * f + 2]))), a[f] = m;
  }
  for (let f = 0; f < o.indices.length; f += 3) {
    const u = a[o.indices[f]], h = a[o.indices[f + 1]], d = a[o.indices[f + 2]];
    u !== h && h !== d && d !== u && r.push(u, h, d);
  }
  r.length || Ve($`${n}: the surface has no area to show.`, "kernel-failure"), (s.length > Ka || r.length > Wa) && Ve($`${n}: the exact display mesh exceeds 250000 vertices or 500000 triangles.`, "unsupported");
  const l = e.sheet.topology(t).edges.filter((f) => f.faces.length === 1).slice(0, 4096).map((f) => f.points.slice(0, 1e3).flatMap((u) => u.map(c)));
  return { positions: s, indices: r, sheet: !0, ...l.length ? { openEdges: l } : {} };
}
function Nm(e, t, n, o) {
  const s = t.nodes[n];
  if (s?.kind === "surface") {
    const i = el(e, t, s);
    return { display: { sourceKey: Ql(t, n), ...pa(e, i.sheet, s.name), ...i.fit ? { fit: i.fit } : {} }, area: e.sheet.area(i.sheet) };
  }
  if (s?.kind !== "exact-feature" || s.operation !== "join")
    return;
  const r = ci(e, t, s, Co(s, t).surface, o);
  if (r.kind !== "solid")
    return { display: { sourceKey: $s(t, n), ...pa(e, r.sheet, s.name) }, area: e.sheet.area(r.sheet) };
}
class jn extends F {
  constructor(n, o) {
    super(n.code, n.message, o);
    Se(this, "diagnostic");
    this.diagnostic = n, this.name = "ExactLoweringError";
  }
}
const Bn = (e) => {
  throw new F("unsupported", e);
};
function ga(e, t, n) {
  if (!n?.some((s) => s !== 0))
    return wi([...t]), e.profile.polygon([t]);
  wi([...t], [...n]);
  const o = t.map((s, r) => {
    const i = t[(r + 1) % t.length], a = n[r] ?? 0;
    return a ? { kind: "arc", via: Xa(s, i, a), to: i } : { kind: "line", to: i };
  });
  return e.profile.path(t[0], o);
}
const ba = (e, t, n) => {
  const o = e.profile.circle(n);
  return t[0] || t[1] ? e.profile.translate(o, [t[0], t[1]]) : o;
};
function uo(e, t, n) {
  const o = t.profile;
  switch (o.kind) {
    case "rectangle":
      return e.profile.rectangle(_t(o.width, n), _t(o.depth, n), !0);
    case "circle":
      return ba(e, o.center ?? [0, 0], _t(o.radius, n));
    case "outline":
      return ga(e, o.points, o.bulges);
    case "region": {
      ru(o.loops, (i) => _t(i, n));
      const s = (i) => i.kind === "circle" ? ba(e, [_t(i.center[0], n), _t(i.center[1], n)], _t(i.radius, n)) : ga(e, i.points, i.bulges), r = o.loops.map(s).map((i) => ({ profile: i, area: e.profile.area(i) })).sort((i, a) => a.area - i.area);
      return e.profile.subtract(r[0].profile, ...r.slice(1).map((i) => i.profile));
    }
    case "path":
      return Bn("Close the sketch path before creating a solid.");
    default:
      return Bn(`Sketch profile '${o.kind}' has no exact lowering.`);
  }
}
function ro(e, t, n) {
  let o = t;
  return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((s, r) => {
    n[r] && (o = e.rotate(o, s, n[r]));
  }), o;
}
const Vn = () => ({ origins: /* @__PURE__ */ new Map(), old: /* @__PURE__ */ new Map() }), km = /* @__PURE__ */ new Set(["box", "cylinder", "sphere", "hole", "code", "extrusion", "revolution", "exact-body"]);
function Pm(e, t, n, o, s) {
  const r = e.topology(t), { faces: i } = r, { id: a } = n;
  if (mu.has(n.kind)) {
    if (n.kind !== "exact-body")
      for (const u of i)
        o.origins.set(Os(a, u.index), `${a}~${n.kind}.${u.index}/${i.length}`);
    return e.nameFaces(t, i.map((u) => Os(a, u.index)));
  }
  const c = Pc(r).map((u) => St(a, u)), l = s ? _c(s.shape) : n.kind !== "extrusion", f = n.kind === "code" ? Qn(n.program.version + n.program.source) : "";
  return l || (o.unsteady = !0), c.forEach((u, h) => {
    o.old.set(Os(a, h), { name: u, sure: l });
    const d = s && i[h].name && s.names.origins.get(i[h].name);
    d && o.origins.set(u, `${a}~${f}.${d}`);
  }), e.nameFaces(t, c);
}
const _m = (e, t, n, o) => e.nameFaces(t, e.topology(t).faces.map((s) => Sn(s.name) ? du(n, o, s.name) : null));
function bo(e, t, n, o) {
  return su(e.topology(n), o, (s) => Lr(t, s));
}
function Cm(e, t) {
  const n = t.lastIndexOf("/") + 1, o = e.old.get(t.slice(n));
  return o ? { name: t.slice(0, n) + o.name, sure: o.sure } : void 0;
}
function ol(e) {
  const t = new Map([...e.old].map(([n, { name: o, sure: s }]) => [o, { name: n, sure: s }]));
  return (n) => {
    const o = n.lastIndexOf("/") + 1, s = t.get(n.slice(o));
    return s && { name: n.slice(0, o) + s.name, sure: s.sure };
  };
}
function ui(e, t, n, o, s, r) {
  const i = Ur(n.edges) ? n.edges.group : void 0;
  if (i)
    return tu(e.topology(o), i, t, n);
  if (!s.some((x) => nu(t, x)))
    return bo(e, t, o, s);
  let a = !0;
  const c = s.map((x) => ({ ...x, faces: x.faces.map((w) => {
    if (!ou(t, w))
      return w;
    const S = Cm(r, w);
    return S?.sure || (a = !1), S?.name ?? w;
  }).sort() }));
  if (a)
    return bo(e, t, o, c);
  const l = () => {
    throw new Ja([], $("Its edges were chosen in an older version by face numbers that can change, and nothing shows any more which edges were meant. Choose the edges again; nothing was rebuilt."));
  }, { display: f } = n;
  if (!f || f.sourceKey !== $s(t, n.id))
    return l();
  const u = e.topology(o), h = u.edges.reduce((x, w) => w.points.reduce((S, T) => Math.max(S, ...T.map(Math.abs)), x), 1), { size: d, operation: m } = Co(n, t), p = 2 * Dr.tolerance, g = u.edges.flatMap((x, w) => {
    const S = x.points.length, T = x.curve === "line", b = T ? [x.points[0].map((E, A) => (E + x.points[S - 1][A]) / 2)] : Array.from({ length: Math.min(5, S) }, (E, A) => x.points[Math.round((S - 1) * (0.3 + 0.1 * A))]);
    return Math.max(...b.map((E) => Fu(E, f))) > (T ? 1e-5 * h : p) ? [w] : [];
  }), y = Ao(f), v = (x) => {
    if (!x.every((w) => g.includes(w)))
      return !1;
    try {
      const w = m === "fillet" ? e.fillet(o, d, { edgeIndices: x }) : e.chamfer(o, d, { edgeIndices: x });
      return Math.abs(Ao(tn(e, w, n.name)) - y) <= 1e-6 * Math.abs(y);
    } catch {
      return !1;
    }
  };
  let M;
  try {
    M = bo(e, t, o, c);
  } catch {
  }
  return M && v(M) ? M : g.length === s.length && v(g) ? g : l();
}
function fi(e, t, n, o) {
  const { faces: s } = e.topology(n), r = /* @__PURE__ */ new Set();
  for (const i of o) {
    let a;
    if ("face" in i) {
      if (a = s.flatMap((c) => c.name === i.face ? [c.index] : []), !a.length)
        throw new F("invalid-input", $`The face ${Lr(t, i.face)} no longer exists after an upstream change. Choose the face again; nothing was rebuilt.`);
    } else {
      const [c, l, f] = i.faceNormal, u = (p) => p[0] * c + p[1] * l + p[2] * f, h = s.filter((p) => p.surface === "plane" && u(p.normal) > 1 - 1e-9), d = Math.max(...h.map((p) => u(p.point))), m = i.outermost ? h.filter((p) => d - u(p.point) < 1e-6 * Math.max(1, Math.abs(d))) : h;
      if (!m.length || !i.outermost && m.length > 1)
        throw new F("invalid-input", m.length ? $`Several flat faces look in the direction ${i.faceNormal.join(", ")}; choose one by its name.` : $`No flat face looks in the direction ${i.faceNormal.join(", ")}.`);
      a = m.map((p) => p.index);
    }
    for (const c of a)
      r.add(c);
  }
  return [...r];
}
function Om(e, t, n, o) {
  if ("origin" in o)
    return o;
  const { faces: s } = e.topology(n), [r, ...i] = fi(e, t, n, [o]).map((c) => s[c]), a = (c) => c.surface === "plane" && c.normal.every((l, f) => Math.abs(l - r.normal[f]) < 1e-9) && Math.abs(c.normal.reduce((l, f, u) => l + f * (c.point[u] - r.point[u]), 0)) < 1e-6;
  if (r.surface !== "plane" || !i.every(a))
    throw new F("invalid-input", $("The face that keeps its size must be flat."));
  return { origin: r.point, normal: r.normal.map((c) => -c) };
}
const Fm = (e) => e === "fillet" || e === "chamfer";
function Rm(e, t, n, o, s) {
  const { operation: r, size: i } = o, a = (c) => ({ faceIndices: fi(e, t, n, c) });
  if (r === "fillet")
    return e.fillet(n, i, s);
  if (r === "chamfer") {
    if (!o.measuredOn)
      return e.chamfer(n, i, s);
    const c = a(o.measuredOn);
    return e.chamfer(n, i, s, o.angle !== void 0 ? { angle: o.angle, reference: c } : { distance2: o.distance2, reference: c });
  }
  if (r === "shell") {
    const { openFaces: c = [], direction: l, corners: f } = o, u = { ...l ? { direction: l } : {}, ...f ? { corners: f } : {} };
    return c.every((h) => "faceNormal" in h) ? e.shell(n, i, c, u) : e.shell(n, i, a(c), u);
  }
  return e.draft(n, a(o.faces), i, Om(e, t, n, o.neutral));
}
const ya = /* @__PURE__ */ new WeakMap(), Dm = (e) => {
  let t = ya.get(e);
  return t || (t = /* @__PURE__ */ new Map(), ya.set(e, t)), t;
};
function rn(e, t, n, o, s, r, i = !1, a, c = Vn(), l) {
  const f = i ? "named:" + n : n, u = s.get(f);
  if (u)
    return u;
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
        const M = fu(h);
        d = e.revolve(e.profile.polygon([M]), 360), i && (d = lr(e, d, Ic(M), !1));
        break;
      }
      case "code": {
        const { shape: M } = Ha(h.program), x = i ? sd(M) : void 0, w = Ss(e, M, x);
        if (x && (m = { shape: M, names: x }), !w)
          throw new F("invalid-input", "Code produces no printable solid.");
        d = w;
        break;
      }
      case "extrusion": {
        const { distance: M, start: x, plane: w } = uu(h, t), S = t.sketches[h.sketchId];
        d = e.extrude(uo(e, S, t), M), i && (d = So(e, d, ds(S, (T) => _t(T, t)))), x && (d = e.translate(d, [0, 0, x])), w === "XZ" ? d = ro(e, d, [90, 0, 0]) : w === "YZ" && (d = ro(e, d, [90, 0, 90]));
        break;
      }
      case "revolution": {
        const { plane: M, angle: x, axisOffset: w } = lu(h, t);
        let S = uo(e, t.sketches[h.sketchId], t);
        w && (S = e.profile.translate(S, [-w, 0])), d = Qr(e, S, x), i && (d = lr(e, d, Qh(ds(t.sketches[h.sketchId], (T) => _t(T, t)), -w), e.profile.bounds(S).max[0] <= 0)), M === "XY" ? d = ro(e, d, [-90, 0, 0]) : M === "YZ" && (d = ro(e, d, [0, 0, 90])), w && (d = e.translate(d, M === "YZ" ? [0, w, 0] : [w, 0, 0]));
        break;
      }
      case "mirror": {
        const { axis: M, offset: x } = cu(h, t), w = [0, 0, 0];
        w[M] = 1;
        const S = rn(e, t, h.source, o, s, r, i, a, c, l);
        if (d = e.mirror(S, w), x) {
          const b = [0, 0, 0];
          b[M] = 2 * x, d = e.translate(d, b);
        }
        const T = (b) => b.map((E, A) => A === M ? -E : E);
        aa(S, d, T, (b) => T(b).map((E, A) => A === M ? E + 2 * x : E));
        break;
      }
      case "split": {
        const { normal: M, offset: x } = au(h, t), w = rn(e, t, h.source, o, s, r, i, a, c, l), S = () => new F("invalid-input", h.side === "positive" ? $("Nothing of the body lies on the + side of the split plane") : $("Nothing of the body lies on the − side of the split plane"));
        let T;
        try {
          T = e.splitByPlane(w, M, x);
        } catch (b) {
          throw b instanceof Error && /nothing of the part lies/i.test(b.message) ? S() : b;
        }
        if (d = h.side === "positive" ? T[0] : T[1], e.solidCount(d) < 1 || !(e.volume(d) > 1e-8))
          throw S();
        nn(w, d);
        break;
      }
      case "pattern": {
        const M = iu(h, t), x = rn(e, t, h.source, o, s, r, i, a, c, l), w = [x];
        if (M.mode === "linear")
          for (let S = 1; S < M.count; S++) {
            const T = [0, 0, 0];
            T[M.axis] = S * M.spacing, w.push(e.translate(x, T));
          }
        else {
          const S = M.sweep / (Math.abs(M.sweep) === 360 ? M.count : M.count - 1), T = [0, 0, 0];
          T[M.axis] = 1;
          for (let b = 1; b < M.count; b++)
            w.push(e.rotate(x, T, b * S, M.center));
        }
        i && w.forEach((S, T) => {
          w[T] = _m(e, S, n, T);
        }), d = e.union(w[0], ...w.slice(1)), c.unsteady = !0;
        break;
      }
      case "boolean": {
        (h.useHoleRoles || h.operation !== "subtract") && (c.unsteady = !0);
        const M = h.inputs.map((x) => rn(e, t, x, o, s, r, i, a, c, l));
        if (h.useHoleRoles) {
          const x = M.filter((T, b) => t.nodes[h.inputs[b]].role !== "hole"), w = M.filter((T, b) => t.nodes[h.inputs[b]].role === "hole");
          x.length || Bn("A combination of holes only has no solid to export.");
          const S = x.length > 1 ? e.union(x[0], ...x.slice(1)) : x[0];
          d = w.length ? e.subtract(S, ...w) : S, x.length === 1 && nn(S, d);
        } else
          d = h.operation === "union" ? e.union(M[0], ...M.slice(1)) : h.operation === "subtract" ? e.subtract(M[0], ...M.slice(1)) : e.intersect(M[0], ...M.slice(1));
        !h.useHoleRoles && h.operation === "subtract" && nn(M[0], d);
        break;
      }
      case "exact-feature": {
        const M = Co(h, t);
        if (M.surface) {
          const T = { solid: (b) => {
            const E = rn(e, t, b, o, s, r, i, a, c, l);
            return l?.body(t, b, E), E;
          }, cache: Dm(s) };
          d = Am(e, t, h, M.surface, T), l?.feature(t, h, M, d, d, () => tn(e, d, h.name)), i && (d = Im(e, d, h.id)), c.unsteady = !0;
          break;
        }
        const x = Ur(M.edges) ? M.edges.references : void 0, w = rn(e, t, h.source, o, s, r, i || !!x || !!M.sheet || !!M.sketchId || xi(M).length > 0, a, c, l);
        if (l?.body(t, h.source, w), M.sheet) {
          d = em(e, t, w, n, M.sheet, { edges: () => bo(e, t, w, x), faces: (T) => fi(e, t, w, T), profile: (T) => uo(e, T, t) }), l?.feature(t, h, M, w, d, () => tn(e, d, h.name));
          break;
        }
        if (M.sketchId) {
          d = xm(e, t, h, w, M, (T) => uo(e, T, t)), l?.feature(t, h, M, w, d, () => tn(e, d, h.name));
          break;
        }
        const S = x ? { edgeIndices: ui(e, t, h, w, x, c) } : M.edges;
        r && Gc(w, M.operation, S, r), d = Rm(e, t, w, M, S), l?.feature(t, h, M, w, d, () => tn(e, d, h.name)), (i || x || xi(M).length) && (d = rd(e, d, w, h.id, M.operation, M.size)), Fm(M.operation) && nn(w, d);
        break;
      }
      case "exact-body":
        d = a ? a.solid(h) : go(e, 0).solid(h);
        break;
      case "instance": {
        const M = t.nodes[h.source], x = (i ? "named:" : "") + "local:" + h.source;
        let w = s.get(x);
        if (!w) {
          const S = { ...t, nodes: { ...t.nodes, [M.id]: { ...M, transform: { ...Ge(), scale: [...M.transform.scale] } } } };
          w = rn(e, S, M.id, o, /* @__PURE__ */ new Map(), r, i, a, c, l), s.set(x, w);
        }
        d = w;
        break;
      }
      case "surface":
        return Bn(Br(h));
      case "mesh":
        return Bn(h.surface ? "Reference surfaces have no exact solid." : "Imported meshes have no exact B-rep; only bodies built from primitives, sketches, features and CAD Script can be exported or measured exactly.");
      default:
        return Bn(`'${h.kind}' has no exact lowering.`);
    }
    i && km.has(h.kind) && (d = Pm(e, d, h, c, m));
    const { scale: p, rotation: g, position: y } = h.transform, v = d;
    if (p.some((M) => M !== 1) && (d = e.scale(d, p)), d = ro(e, d, g), y.some((M) => M !== 0) && (d = e.translate(d, y)), d !== v && p.every((M) => M === p[0])) {
      const M = Qs(g), x = (w) => [0, 1, 2].map((S) => M[3 * S] * w[0] + M[3 * S + 1] * w[1] + M[3 * S + 2] * w[2]);
      aa(v, d, x, (w) => x(w).map((S, T) => S * p[0] + y[T]), p[0]);
    }
  } catch (p) {
    if (p instanceof jn)
      throw p;
    const g = p instanceof F ? p.code : "invalid-input";
    if (p instanceof Ja)
      throw new jn({ code: "invalid-input", bodyId: o, nodeId: n, feature: h.kind, reason: p.code, ...p instanceof hu ? { counts: { chosen: p.count, found: p.found } } : {}, message: `${h.name}: ${p.message}` }, { cause: p });
    let y = p instanceof Error ? p.message : String(p);
    const v = /the kernel did not finish within ([\d.]+) s/.exec(y);
    throw v && (y = $`The exact kernel stopped this step at its own ${v[1]} s limit, so it was not built. The model was not changed. Try a simpler body.`), new jn({ code: g, bodyId: o, nodeId: n, feature: h.kind, message: `${h.name} (${h.kind}): ${y}` }, { cause: p });
  }
  return s.set(f, d), d;
}
function sl(e, t, n, o, s, r) {
  const i = hm(e), a = rn(ii(e), t, n, o, /* @__PURE__ */ new Map(), r.limits, s, r.breps, r.notes, i);
  return i?.body(t, n, a), a;
}
function ks(e, t, n, o = {}) {
  if (!t.roots.includes(n))
    throw new F("invalid-input", `${n} is not a top-level body.`);
  return sl(e, t, n, n, !!o.named, o);
}
function Yt(e, t, n, o = {}) {
  const s = t.nodes[n];
  if (!s)
    throw new F("invalid-input", `${n} is not a node of this model.`);
  const r = o.local ? { ...t, nodes: { ...t.nodes, [n]: { ...s, transform: Ge() } } } : t, i = t.roots.find((a) => a === n) ?? n;
  return sl(e, r, n, i, !!o.named, o);
}
const Mr = 2e3, vr = 6e3, ps = 4e5;
function hi(e) {
  const t = Math.hypot(...e.max.map((n, o) => n - e.min[o]));
  return Math.min(0.05, Math.max(0.01, t * 2e-4));
}
const zm = (e) => e.flatMap((t) => [t[0], t[1], t[2]]);
function Lm(e, t) {
  if (!e || !t)
    return;
  const n = e.lastIndexOf("/") + 1, o = t.get(e.slice(n));
  return o && e.slice(0, n) + o;
}
function rl(e, t, n, o, s = { triangles: ps }, r) {
  const i = r && ol(r), a = e.topology(t);
  if (a.faces.length > Mr || a.edges.length > vr)
    throw new F("unsupported", $`${o} has ${a.faces.length} faces and ${a.edges.length} edges, more than an exact drawing takes (${Mr} and ${vr}).`);
  const c = e.bbox(t), l = { min: [...c.min], max: [...c.max] }, f = hi(l);
  let u = dn(e, t, { tolerance: f, angleDeg: 10, faces: !0 });
  if (u?.bands && u.planarFallbacks && (u = dn(e, t, { tolerance: f, angleDeg: 10, bands: !1, faces: !0 })), !u?.faceOf)
    throw new F("unsupported", $`${o}: the exact kernel did not mesh the body face by face.`);
  const h = u.indices.length / 3;
  if (h > s.triangles)
    throw new F("unsupported", $`${o}: the exact drawing would need more than ${ps} triangles.`);
  return s.triangles -= h, {
    id: n,
    name: o,
    tolerance: f,
    bounds: l,
    faces: a.faces.map((d) => {
      const m = Lm(d.name, r?.origins), p = d.name ? i?.(d.name) : void 0;
      return {
        surface: d.surface,
        ...d.name ? { name: d.name } : {},
        ...m ? { origin: m } : {},
        ...p ? { old: p } : {},
        point: [...d.point],
        normal: [...d.normal],
        ...d.radius !== void 0 ? { radius: d.radius } : {},
        ...d.axis ? { axis: { origin: [...d.axis.origin], direction: [...d.axis.direction] } } : {}
      };
    }),
    edges: a.edges.map((d) => ({
      curve: d.curve,
      faces: [...d.faces],
      points: zm(d.points),
      closed: d.closed,
      length: d.length,
      ...d.curve === "circle" && d.radius !== void 0 && d.center && d.axis ? { circle: { center: [...d.center], radius: d.radius, axis: [...d.axis] } } : {}
    })),
    mesh: { positions: Float64Array.from(u.positions), indices: Uint32Array.from(u.indices), faceOf: Uint32Array.from(u.faceOf) }
  };
}
function il(e, t, n, o) {
  const s = [], r = [], i = { triangles: ps };
  for (const a of n) {
    const c = t.nodes[a].name;
    try {
      s.push(e.scope(() => {
        const l = Vn(), f = ks(e, t, a, { limits: o.limits, breps: o.breps, named: !0, notes: l });
        if (!e.isValid(f))
          throw new F("kernel-failure", $`${c}: the exact result is not a valid closed solid.`);
        return rl(e, f, a, c, i, l);
      }));
    } catch (l) {
      if (o.fatal(l))
        throw l;
      const f = l instanceof jn ? l.diagnostic.code : l instanceof F ? l.code : "kernel-failure";
      r.push({ id: a, name: c, code: f, message: l instanceof Error ? l.message : String(l) });
    }
  }
  return { bodies: s, failures: r };
}
const al = 5, $r = 4e3, wa = (e) => ({
  surface: e.surface,
  point: [...e.point],
  normal: [...e.normal],
  ...e.radius !== void 0 ? { radius: e.radius } : {},
  ...e.axis ? { axis: { origin: [...e.axis.origin], direction: [...e.axis.direction] } } : {}
});
function cl(e, t, n, o) {
  const s = e.bbox(t), r = s.max[n] - s.min[n], i = Math.max(1e-9, r * 1e-12);
  if (!(o > s.min[n] + i && o < s.max[n] - i))
    return [];
  const a = [n === 0 ? 1 : 0, n === 1 ? 1 : 0, 0];
  let c;
  try {
    c = e.splitByPlane(t, a, o);
  } catch (h) {
    if (h instanceof F && /nothing of the part lies/.test(h.message))
      return [];
    throw h;
  }
  const l = e.topology(c[0]), f = new Set(l.faces.filter((h) => h.surface === "plane" && h.normal[n] < -1 + 1e-9 && Math.abs(h.point[n] - o) <= Math.max(1e-7, Math.abs(o) * 1e-12)).map((h) => h.index));
  if (!f.size)
    return [];
  const u = l.edges.filter((h) => h.faces.some((d) => f.has(d)) && !h.faces.every((d) => f.has(d)));
  if (u.length > $r)
    throw new F("unsupported", $`The section's cut face has ${u.length} edges, more than ${$r}.`);
  return u.map((h) => {
    const d = h.faces.find((g) => f.has(g)), m = h.faces.find((g) => !f.has(g)), p = [wa(l.faces[d]), ...m !== void 0 ? [wa(l.faces[m])] : []];
    return {
      curve: h.curve,
      faces: p.map((g, y) => y),
      points: h.points.flatMap((g) => [g[0], g[1], g[2]]),
      closed: h.closed,
      length: h.length,
      surfaces: p,
      ...h.curve === "circle" && h.radius !== void 0 && h.center && h.axis ? { circle: { center: [...h.center], radius: h.radius, axis: [...h.axis] } } : {}
    };
  });
}
function ll(e, t, n, o, s) {
  if (o.axis !== 0 && o.axis !== 1 || !Array.isArray(o.positions) || !o.positions.length || o.positions.length > al || !o.positions.every((a) => typeof a == "number" && Number.isFinite(a) && Math.abs(a) <= 1e5))
    throw new F("invalid-input", $("Give the section axis and up to five cut positions."));
  const r = [], i = [];
  for (const a of n) {
    const c = t.nodes[a].name;
    try {
      r.push(e.scope(() => {
        const l = ks(e, t, a, { limits: s.limits, breps: s.breps });
        if (!e.isValid(l))
          throw new F("kernel-failure", $`${c}: the exact result is not a valid closed solid.`);
        return { id: a, name: c, legs: o.positions.map((f) => cl(e, l, o.axis, f)) };
      }));
    } catch (l) {
      if (s.fatal(l))
        throw l;
      const f = l instanceof jn ? l.diagnostic.code : l instanceof F ? l.code : "kernel-failure";
      i.push({ id: a, name: c, code: f, message: l instanceof Error ? l.message : String(l) });
    }
  }
  return { axis: o.axis, positions: [...o.positions], bodies: r, failures: i };
}
class W extends Error {
  constructor(n, o = "invalid-input") {
    super(n);
    Se(this, "code");
    this.name = "IgesError", this.code = o;
  }
}
const Er = 16 * 1024 * 1024, Sr = 2e5, Bm = 1e6, Um = { 1: 25.4, 2: 1, 4: 304.8, 5: 1609344, 6: 1e3, 7: 1e6, 8: 0.0254, 9: 1e-3, 10: 10, 11: 254e-7 }, Gm = { IN: 25.4, INCH: 25.4, MM: 1, FT: 304.8, MI: 1609344, M: 1e3, KM: 1e6, MIL: 0.0254, UM: 1e-3, MICRON: 1e-3, CM: 10, UIN: 254e-7 };
function yo(e) {
  const t = e.replace(/\s+/g, "").replace(/[dD]/, "E");
  return t ? /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t) ? Number(t) : NaN : NaN;
}
function ul(e, t, n, o = Bm) {
  const s = [];
  let r = 0;
  const i = e.length;
  for (; ; ) {
    if (s.length > o)
      throw new W($`An IGES entity has more than ${o} parameters.`);
    for (; r < i && e[r] === " "; )
      r++;
    const a = /^(\d+)[Hh]/.exec(e.slice(r, r + 12));
    let c;
    if (a) {
      const f = Number(a[1]), u = r + a[0].length;
      if (u + f > i)
        throw new W($("The IGES file is malformed: a Hollerith string runs past the end of its section."));
      for (c = { text: e.slice(u, u + f), string: !0 }, r = u + f; r < i && e[r] === " "; )
        r++;
    } else {
      let f = r;
      for (; f < i && e[f] !== t && e[f] !== n; )
        f++;
      c = { text: e.slice(r, f).trim(), string: !1 }, r = f;
    }
    if (s.push(c), r >= i)
      return { parameters: s, end: i };
    const l = e[r++];
    if (l === n)
      return { parameters: s, end: r };
    if (l !== t)
      throw new W($("The IGES file is malformed: a parameter is followed by text that is not a delimiter."));
  }
}
const Wt = (e, t) => e.slice(t * 8, t * 8 + 8), kt = (e) => {
  const t = e.trim();
  if (!t)
    return 0;
  const n = Number(t);
  return Number.isInteger(n) ? n : NaN;
};
function jm(e) {
  let t = "";
  for (let o = 0; o < e.length; o += 65536)
    t += String.fromCharCode(...e.subarray(o, Math.min(e.length, o + 65536)));
  let n = t.split(/\r\n|\n|\r/);
  return n.length && n[n.length - 1] === "" && n.pop(), n.length === 1 && n[0].length > 80 && n[0].length % 80 === 0 && (n = n[0].match(/[\s\S]{80}/g)), n.map((o) => o.length < 80 ? o.padEnd(80, " ") : o);
}
function fl(e) {
  if (!e.byteLength)
    throw new W($("The IGES file is empty."));
  if (e.byteLength > Er)
    throw new W($`The IGES file is larger than ${Er / 1048576} MiB.`);
  const t = jm(e), n = t[0] ?? "";
  if (n[72] === "B" || n[72] === "C")
    throw new W($("This IGES file uses the binary or compressed form; only the fixed 80-column ASCII form can be read."));
  const o = { S: [], G: [], D: [], P: [], T: [] };
  let s = "";
  for (const h of t) {
    if (h.length > 80 && h.slice(80).trim())
      throw new W($("This is not an IGES file: its records are longer than 80 columns."));
    const d = h[72];
    if (!(d in o))
      throw new W($("This is not an IGES file: a record has no section letter (S, G, D, P or T) in column 73."));
    if (s[s.length - 1] !== d) {
      if (s.includes(d))
        throw new W($("This is not an IGES file: its sections are not in the order Start, Global, Directory, Parameter, Terminate."));
      s += d;
    }
    o[d].push(h);
  }
  if (!/^S?GDPT$/.test(s) && !/^S?GT$/.test(s))
    throw new W(s.includes("T") ? $("This is not an IGES file: its sections are not in the order Start, Global, Directory, Parameter, Terminate.") : $("The IGES file is incomplete: it has no Terminate section (was it cut short?)."));
  const r = o.T[0], i = [0, 1, 2, 3].map((h) => {
    const d = r.slice(h * 8, h * 8 + 8);
    return { letter: d[0], count: kt(d.slice(1)) };
  });
  for (const { letter: h, count: d } of i)
    if (h in o && o[h].length !== d)
      throw new W($`The IGES file is incomplete: its Terminate section counts ${d} ${h} records but the file has ${o[h].length} (was it cut short?).`);
  if (o.D.length % 2)
    throw new W($("The IGES file is malformed: its Directory Entry section has an odd number of records."));
  const a = o.D.length / 2;
  if (a > Sr)
    throw new W($`The IGES file has ${a} entities; at most ${Sr} can be read.`);
  const c = Vm(o.G.map((h) => h.slice(0, 72)).join("")), l = [];
  for (let h = 0; h < a; h++) {
    const d = o.D[2 * h], m = o.D[2 * h + 1], p = Wt(d, 8).trim().padStart(8, "0"), g = {
      de: 2 * h + 1,
      type: kt(Wt(d, 0)),
      form: kt(Wt(m, 4)),
      transform: kt(Wt(d, 6)),
      color: kt(Wt(m, 2)),
      blank: kt(p.slice(0, 2)),
      subordinate: kt(p.slice(2, 4)),
      use: kt(p.slice(4, 6)),
      label: Wt(m, 7).trim(),
      subscript: kt(Wt(m, 8)),
      parameterStart: kt(Wt(d, 1)),
      parameterLines: kt(Wt(m, 3))
    };
    if (![g.type, g.form, g.transform, g.color, g.parameterStart, g.parameterLines].every(Number.isFinite) || g.type < 0)
      throw new W($`The IGES file is malformed: directory entry ${g.de} is not a valid entry.`);
    l.push({ ...g, subscript: Number.isFinite(g.subscript) ? g.subscript : 0 });
  }
  const f = o.P, u = /* @__PURE__ */ new Map();
  return {
    start: o.S.map((h) => h.slice(0, 72).trimEnd()).join(`
`).trim(),
    global: c,
    entities: l,
    entity(h) {
      if (!(!Number.isInteger(h) || h < 1 || h % 2 !== 1))
        return l[(h - 1) / 2];
    },
    parameters(h) {
      const d = u.get(h.de);
      if (d)
        return d;
      if (h.parameterStart < 1 || h.parameterLines < 1 || h.parameterStart - 1 + h.parameterLines > f.length)
        throw new W($`The IGES file is malformed: the parameters of entity ${h.type} (directory entry ${h.de}) lie outside the Parameter Data section.`);
      let m = "";
      for (let v = h.parameterStart - 1; v < h.parameterStart - 1 + h.parameterLines; v++)
        m += f[v].slice(0, 64);
      const { parameters: p } = ul(m, c.parameterDelimiter, c.recordDelimiter);
      if (yo(p[0]?.text ?? "") !== h.type)
        throw new W($`The IGES file is malformed: directory entry ${h.de} names entity ${h.type} but its parameters start with ${p[0]?.text ?? ""}.`);
      const y = p.slice(1);
      return u.set(h.de, y), y;
    }
  };
}
function Vm(e) {
  let t = 0, n = ",", o = ";";
  const s = (d) => {
    if (e.startsWith("1H", t) || e.startsWith("1h", t)) {
      const m = e[t + 2];
      return t += 3, m;
    }
    return d;
  };
  if (n = s(","), e[t] !== n)
    throw new W($("The IGES file is malformed: its Global section does not start with the parameter delimiter."));
  if (t++, o = s(";"), n === o)
    throw new W($("The IGES file is malformed: its parameter and record delimiters are the same character."));
  if (e[t] !== n && e[t] !== o)
    throw new W($("The IGES file is malformed: its Global section does not start with the parameter delimiter."));
  const r = e[t] === o ? [] : ul(e.slice(t + 1), n, o, 64).parameters, i = (d) => r[d - 3], a = (d) => i(d)?.text ?? "", c = (d, m) => {
    const p = i(d);
    if (!p || !p.text)
      return m;
    const g = yo(p.text);
    return Number.isFinite(g) ? g : m;
  }, l = c(14, 1), f = a(15).trim().toUpperCase();
  let u = l === 3 ? Gm[f.replace(/[^A-Z]/g, "")] : Um[l];
  if (u === void 0)
    throw new W(l === 3 ? $`The IGES file's units (${f || "?"}) are not known.` : $`The IGES file's units flag ${l} is not defined.`);
  const h = c(13, 1);
  if (!(h > 0))
    throw new W($("The IGES file is malformed: its model space scale is not positive."));
  return {
    parameterDelimiter: n,
    recordDelimiter: o,
    senderProductId: a(3),
    fileName: a(4),
    system: a(5),
    preprocessor: a(6),
    modelScale: h,
    unitsFlag: l,
    unitsName: f,
    unitMm: u,
    resolution: Math.abs(c(19, 0)),
    maxCoordinate: Math.abs(c(20, 0)),
    version: c(23, 0)
  };
}
const $e = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], Me = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], de = (e, t) => [e[0] * t, e[1] * t, e[2] * t], ve = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], De = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], me = (e) => Math.hypot(e[0], e[1], e[2]), Ie = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1], e[2] - t[2]), Fe = (e) => {
  const t = me(e);
  return t > 0 ? [e[0] / t, e[1] / t, e[2] / t] : [0, 0, 0];
};
function wo(e) {
  const t = Math.abs(e[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  return Fe(De(e, t));
}
const Pt = 2 * Math.PI, Us = { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }, Xm = (e) => ({ m: [e, 0, 0, 0, e, 0, 0, 0, e], t: [0, 0, 0] }), hn = (e, t) => [e.m[0] * t[0] + e.m[1] * t[1] + e.m[2] * t[2], e.m[3] * t[0] + e.m[4] * t[1] + e.m[5] * t[2], e.m[6] * t[0] + e.m[7] * t[1] + e.m[8] * t[2]], xt = (e, t) => $e(hn(e, t), e.t);
function Gs(e, t) {
  const n = [];
  for (let o = 0; o < 3; o++)
    for (let s = 0; s < 3; s++)
      n.push(e.m[3 * o] * t.m[s] + e.m[3 * o + 1] * t.m[3 + s] + e.m[3 * o + 2] * t.m[6 + s]);
  return { m: n, t: xt(e, t.t) };
}
function Hm(e) {
  const t = [0, 1, 2].map((s) => [e.m[s], e.m[3 + s], e.m[6 + s]]), n = me(t[0]);
  return n > 0 && t.every((s) => Math.abs(me(s) - n) <= 1e-9 * n) && Math.abs(ve(t[0], t[1])) <= 1e-9 * n * n && Math.abs(ve(t[0], t[2])) <= 1e-9 * n * n && Math.abs(ve(t[1], t[2])) <= 1e-9 * n * n ? n : null;
}
function gs(e, t, n, o) {
  const s = t, r = n;
  if (o >= e[r])
    return r - 1;
  if (o <= e[s])
    return s;
  let i = s, a = r;
  for (; a - i > 1; ) {
    const c = i + a >> 1;
    o < e[c] ? a = c : i = c;
  }
  for (; i < r - 1 && e[i + 1] <= o; )
    i++;
  return i;
}
function bs(e, t, n, o) {
  const s = [1], r = [0], i = [0];
  for (let a = 1; a <= t; a++) {
    r[a] = o - e[n + 1 - a], i[a] = e[n + a] - o;
    let c = 0;
    for (let l = 0; l < a; l++) {
      const f = i[l + 1] + r[a - l], u = f !== 0 ? s[l] / f : 0;
      s[l] = c + i[l + 1] * u, c = r[a - l] * u;
    }
    s[a] = c;
  }
  return s;
}
function Km(e, t) {
  const n = e.poles.length, o = gs(e.knots, e.degree, n, t), s = bs(e.knots, e.degree, o, t);
  let r = 0, i = 0, a = 0, c = 0;
  for (let l = 0; l <= e.degree; l++) {
    const f = o - e.degree + l, u = (e.weights ? e.weights[f] : 1) * s[l], h = e.poles[f];
    r += h[0] * u, i += h[1] * u, a += h[2] * u, c += u;
  }
  return [r / c, i / c, a / c];
}
function Wm(e, t, n) {
  const o = e.poles.length, s = e.poles[0].length, r = gs(e.knotsU, e.degreeU, o, t), i = gs(e.knotsV, e.degreeV, s, n), a = bs(e.knotsU, e.degreeU, r, t), c = bs(e.knotsV, e.degreeV, i, n);
  let l = 0, f = 0, u = 0, h = 0;
  for (let d = 0; d <= e.degreeU; d++)
    for (let m = 0; m <= e.degreeV; m++) {
      const p = r - e.degreeU + d, g = i - e.degreeV + m, y = (e.weights ? e.weights[p][g] : 1) * a[d] * c[m], v = e.poles[p][g];
      l += v[0] * y, f += v[1] * y, u += v[2] * y, h += y;
    }
  return [l / h, f / h, u / h];
}
function js(e, t, n) {
  const o = e.poles.length, s = e.poles[0].length, r = t === "u", i = r ? e.degreeU : e.degreeV, a = r ? e.knotsU : e.knotsV, l = gs(a, i, r ? o : s, n), f = bs(a, i, l, n), u = r ? s : o, h = [], d = [];
  for (let p = 0; p < u; p++) {
    let g = 0, y = 0, v = 0, M = 0;
    for (let x = 0; x <= i; x++) {
      const w = l - i + x, [S, T] = r ? [w, p] : [p, w], b = (e.weights ? e.weights[S][T] : 1) * f[x], E = e.poles[S][T];
      g += E[0] * b, y += E[1] * b, v += E[2] * b, M += b;
    }
    h.push([g / M, y / M, v / M]), d.push(M);
  }
  const m = d.some((p) => Math.abs(p - d[0]) > 1e-12 * Math.abs(d[0]));
  return { degree: r ? e.degreeV : e.degreeU, knots: r ? [...e.knotsV] : [...e.knotsU], poles: h, weights: m ? d : null };
}
function ht(e) {
  return e.kind === "line" ? [0, 1] : e.kind === "circle" ? [e.a0, e.a1] : [e.t0, e.t1];
}
function Oe(e, t) {
  if (e.kind === "line")
    return $e(e.p, de(Me(e.q, e.p), t));
  if (e.kind === "circle") {
    const n = De(e.n, e.x);
    return $e(e.c, $e(de(e.x, e.r * Math.cos(t)), de(n, e.r * Math.sin(t))));
  }
  return Km(e, t);
}
function hl(e) {
  if (e.kind === "line")
    return 3;
  if (e.kind === "circle")
    return Math.max(5, Math.ceil((e.a1 - e.a0) / Pt * 48) + 1);
  const t = new Set(e.knots.filter((n) => n > e.t0 && n < e.t1)).size + 1;
  return Math.min(400, Math.max(9, t * Math.max(4, 2 * e.degree) + 1));
}
function fo(e, t) {
  if (e.kind === "line")
    return { kind: "line", p: xt(t, e.p), q: xt(t, e.q) };
  if (e.kind === "nurbs")
    return { ...e, poles: e.poles.map((r) => xt(t, r)) };
  const n = Hm(t);
  if (n === null)
    return fo(ys(e), t);
  const o = Fe(hn(t, e.x)), s = Fe(hn(t, De(e.n, e.x)));
  return { kind: "circle", c: xt(t, e.c), n: Fe(De(o, s)), x: o, r: e.r * n, a0: e.a0, a1: e.a1 };
}
function ys(e) {
  const t = e.a1 - e.a0, n = Math.max(1, Math.ceil(t / (Math.PI / 2) - 1e-9)), o = t / n, s = Math.cos(o / 2), r = De(e.n, e.x), i = (f, u) => $e(e.c, $e(de(e.x, u * Math.cos(f)), de(r, u * Math.sin(f)))), a = [], c = [], l = [0, 0, 0];
  for (let f = 0; f < n; f++) {
    const u = e.a0 + f * o;
    f === 0 && (a.push(i(u, e.r)), c.push(1)), a.push(i(u + o / 2, e.r / s)), c.push(s), a.push(i(u + o, e.r)), c.push(1), f > 0 && l.push(f / n, f / n);
  }
  return l.push(1, 1, 1), { kind: "nurbs", degree: 2, knots: l, poles: a, weights: c, t0: 0, t1: 1 };
}
function xa(e) {
  return e.kind === "nurbs" ? e : e.kind === "circle" ? ys(e) : { kind: "nurbs", degree: 1, knots: [0, 0, 1, 1], poles: [e.p, e.q], weights: null, t0: 0, t1: 1 };
}
const Ym = (e, t, n, o) => {
  const s = Me(e, t), r = Math.cos(o), i = Math.sin(o);
  return $e(t, $e($e(de(s, r), de(De(n, s), i)), de(n, ve(n, s) * (1 - r))));
};
function mt(e, t, n) {
  switch (e.kind) {
    case "plane":
      return $e(e.o, $e(de(e.x, t), de(De(e.n, e.x), n)));
    case "cylinder": {
      const o = De(e.z, e.x);
      return $e(e.o, $e($e(de(e.x, e.r * Math.cos(t)), de(o, e.r * Math.sin(t))), de(e.z, n)));
    }
    case "cone": {
      const o = De(e.z, e.x), s = e.r + n * Math.tan(e.semiAngle);
      return $e(e.o, $e($e(de(e.x, s * Math.cos(t)), de(o, s * Math.sin(t))), de(e.z, n)));
    }
    case "sphere": {
      const o = De(e.z, e.x), s = e.r * Math.cos(n);
      return $e(e.o, $e($e(de(e.x, s * Math.cos(t)), de(o, s * Math.sin(t))), de(e.z, e.r * Math.sin(n))));
    }
    case "torus": {
      const o = De(e.z, e.x), s = e.major + e.minor * Math.cos(n);
      return $e(e.o, $e($e(de(e.x, s * Math.cos(t)), de(o, s * Math.sin(t))), de(e.z, e.minor * Math.sin(n))));
    }
    case "revolution":
      return Ym(Oe(e.curve, n), e.p, e.d, t);
    case "extrusion":
      return $e(Oe(e.curve, t), de(e.d, n));
    case "nurbs":
      return Wm(e, t, n);
  }
}
function Ps(e) {
  switch (e.kind) {
    case "revolution": {
      const t = ht(e.curve);
      return { u: [0, Pt], v: t, periodU: Pt, periodV: Ma(e.curve) ? t[1] - t[0] : 0 };
    }
    case "extrusion": {
      const t = ht(e.curve);
      return { u: t, v: [0, 1], periodU: Ma(e.curve) ? t[1] - t[0] : 0, periodV: 0 };
    }
    case "nurbs": {
      const t = [e.knotsU[e.degreeU], e.knotsU[e.poles.length]], n = [e.knotsV[e.degreeV], e.knotsV[e.poles[0].length]], o = Math.max(1e-12, ...e.poles.flat().map((r) => Math.abs(r[0]) + Math.abs(r[1]) + Math.abs(r[2]))), s = (r) => [0, 0.25, 0.5, 0.75, 1].every((i) => {
        const a = r === "u" ? mt(e, t[0], n[0] + i * (n[1] - n[0])) : mt(e, t[0] + i * (t[1] - t[0]), n[0]), c = r === "u" ? mt(e, t[1], n[0] + i * (n[1] - n[0])) : mt(e, t[0] + i * (t[1] - t[0]), n[1]);
        return Ie(a, c) <= 1e-9 * o;
      });
      return { u: t, v: n, periodU: s("u") ? t[1] - t[0] : 0, periodV: s("v") ? n[1] - n[0] : 0 };
    }
    case "torus":
      return { u: [0, Pt], v: [0, Pt], periodU: Pt, periodV: Pt };
    case "sphere":
      return { u: [0, Pt], v: [-Math.PI / 2, Math.PI / 2], periodU: Pt, periodV: 0 };
    case "cylinder":
    case "cone":
      return { u: [0, Pt], v: [-1, 1], periodU: Pt, periodV: 0 };
    case "plane":
      return { u: [-1, 1], v: [-1, 1], periodU: 0, periodV: 0 };
  }
}
function Ma(e) {
  const [t, n] = ht(e), o = Oe(e, t), s = Oe(e, n);
  return Ie(o, s) <= 1e-9 * Math.max(1, me(o));
}
function dl(e, t, n) {
  const o = Ps(e), s = 1e-6 * Math.max(1e-3, o.u[1] - o.u[0]), r = 1e-6 * Math.max(1e-3, o.v[1] - o.v[0]), i = mt(e, t, n), a = (p) => e.kind === "nurbs" ? Math.min(o.u[1], Math.max(o.u[0], p)) : p, c = (p) => e.kind === "nurbs" ? Math.min(o.v[1], Math.max(o.v[0], p)) : p, l = a(t - s), f = a(t + s), u = c(n - r), h = c(n + r), d = de(Me(mt(e, f, n), mt(e, l, n)), 1 / (f - l || 1)), m = de(Me(mt(e, t, h), mt(e, t, u)), 1 / (h - u || 1));
  return { p: i, su: d, sv: m };
}
function Zm(e, t) {
  switch (e.kind) {
    case "plane": {
      const n = Me(t, e.o);
      return [ve(n, e.x), ve(n, De(e.n, e.x))];
    }
    case "cylinder":
    case "cone": {
      const n = Me(t, e.o), o = De(e.z, e.x);
      return [Math.atan2(ve(n, o), ve(n, e.x)), ve(n, e.z)];
    }
    case "sphere": {
      const n = Me(t, e.o), o = De(e.z, e.x);
      return [Math.atan2(ve(n, o), ve(n, e.x)), Math.asin(Math.max(-1, Math.min(1, ve(n, e.z) / e.r)))];
    }
    case "torus": {
      const n = Me(t, e.o), o = De(e.z, e.x), s = ve(n, e.x), r = ve(n, o);
      return [Math.atan2(r, s), Math.atan2(ve(n, e.z), Math.hypot(s, r) - e.major)];
    }
    default:
      return null;
  }
}
function qm(e, t, n, o = 0) {
  const s = Zm(e, t);
  if (s)
    return { u: s[0], v: s[1], gap: Ie(mt(e, s[0], s[1]), t) };
  const r = Ps(e), i = (l, f) => {
    for (let u = 0; u < 40; u++) {
      const { p: h, su: d, sv: m } = dl(e, l, f), p = Me(h, t), g = ve(d, d), y = ve(d, m), v = ve(m, m), M = -ve(d, p), x = -ve(m, p), w = g * v - y * y;
      if (!(Math.abs(w) > 1e-300))
        break;
      let S = (M * v - y * x) / w, T = (g * x - y * M) / w;
      const b = (r.u[1] - r.u[0]) / 2, E = (r.v[1] - r.v[0]) / 2;
      if (Math.abs(S) > b && (S = Math.sign(S) * b), Math.abs(T) > E && (T = Math.sign(T) * E), l += S, f += T, e.kind === "nurbs") {
        if (r.periodU) {
          for (; l < r.u[0]; )
            l += r.periodU;
          for (; l > r.u[1]; )
            l -= r.periodU;
        } else
          l = Math.min(r.u[1], Math.max(r.u[0], l));
        if (r.periodV) {
          for (; f < r.v[0]; )
            f += r.periodV;
          for (; f > r.v[1]; )
            f -= r.periodV;
        } else
          f = Math.min(r.v[1], Math.max(r.v[0], f));
      }
      if (Math.abs(S) < 1e-12 * (r.u[1] - r.u[0] + 1) && Math.abs(T) < 1e-12 * (r.v[1] - r.v[0] + 1))
        break;
    }
    return { u: l, v: f, gap: Ie(mt(e, l, f), t) };
  };
  let a;
  if (n) {
    let [l, f] = n;
    if (e.kind === "nurbs") {
      if (r.periodU) {
        for (; l < r.u[0]; )
          l += r.periodU;
        for (; l > r.u[1]; )
          l -= r.periodU;
      } else
        l = Math.min(r.u[1], Math.max(r.u[0], l));
      if (r.periodV) {
        for (; f < r.v[0]; )
          f += r.periodV;
        for (; f > r.v[1]; )
          f -= r.periodV;
      } else
        f = Math.min(r.v[1], Math.max(r.v[0], f));
    }
    a = i(l, f);
  }
  const c = Math.max(1, me(t));
  if (!a || a.gap > Math.max(o, 1e-7 * c)) {
    let f = [r.u[0], r.v[0]], u = 1 / 0;
    for (let d = 0; d <= 16; d++)
      for (let m = 0; m <= 16; m++) {
        const p = r.u[0] + (r.u[1] - r.u[0]) * d / 16, g = r.v[0] + (r.v[1] - r.v[0]) * m / 16, y = Ie(mt(e, p, g), t);
        y < u && (u = y, f = [p, g]);
      }
    const h = i(f[0], f[1]);
    (!a || h.gap < a.gap) && (a = h);
  }
  return a;
}
function Jm(e, t, n = 0) {
  const o = Ps(e), s = Math.max(1e-9, ...t.map((y) => Ie(y, t[0]))), r = [], i = [];
  let a, c = !1, l = !1, f = 0;
  for (const y of t) {
    const v = qm(e, y, a, n);
    f = Math.max(f, v.gap);
    const { su: M, sv: x } = dl(e, v.u, v.v);
    if (me(De(M, x)) <= 1e-10 * Math.max(me(M) * me(x), 1e-300) || me(M) < 1e-9 * s && o.periodU > 0 || me(x) < 1e-9 * s && o.periodV > 0) {
      c = !0;
      continue;
    }
    let S = v.u, T = v.v;
    a && (o.periodU && (S += Math.round((a[0] - S) / o.periodU) * o.periodU), o.periodV && (T += Math.round((a[1] - T) / o.periodV) * o.periodV)), c && (r.length ? i.push(r.length) : l = !0), c = !1, r.push([S, T]), a = [S, T];
  }
  if (c && (l = !0), r.length < 3)
    return { kind: "closed", area: 0, gap: f };
  const u = r[r.length - 1][0] - r[0][0], h = r[r.length - 1][1] - r[0][1], d = o.periodU ? Math.round(u / o.periodU) : 0, m = o.periodV ? Math.round(h / o.periodV) : 0, p = i.length + (l ? 1 : 0);
  if ((d || m) && p === 1) {
    if (i.length)
      for (let y = i[0]; y < r.length; y++)
        r[y][0] -= d * o.periodU, r[y][1] -= m * o.periodV;
  } else {
    if (d && !m)
      return { kind: "wrap", along: "u", advance: Math.sign(d), across: r.reduce((y, v) => y + v[1], 0) / r.length, gap: f };
    if (m && !d)
      return { kind: "wrap", along: "v", advance: Math.sign(m), across: r.reduce((y, v) => y + v[0], 0) / r.length, gap: f };
  }
  let g = 0;
  for (let y = 0; y < r.length; y++) {
    const v = r[y], M = r[(y + 1) % r.length];
    g += v[0] * M[1] - M[0] * v[1];
  }
  return { kind: "closed", area: g / 2, gap: f };
}
function qe(e) {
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
const Vs = (e) => `'${e.replace(/[^\x20-\x7e]/g, "_").replace(/\\/g, "\\\\").replace(/'/g, "''")}'`, Xs = (e) => e ? ".T." : ".F.";
function Hs(e) {
  const t = [], n = [];
  for (const o of e)
    t.length && o === t[t.length - 1] ? n[n.length - 1]++ : (t.push(o), n.push(1));
  return { values: t, mults: n };
}
function Qm(e, t) {
  const n = [];
  let o = 1;
  const s = (N) => {
    const I = o++;
    return n.push(`#${I}=${N};`), I;
  }, r = (N) => `#${N}`, i = (N) => s(`CARTESIAN_POINT('',(${N.map(qe).join(",")}))`), a = (N) => {
    const I = Fe(N);
    return s(`DIRECTION('',(${I.map(qe).join(",")}))`);
  }, c = (N, I, k) => s(`AXIS2_PLACEMENT_3D('',${r(i(N))},${r(a(I))},${r(a(k))})`), l = s("APPLICATION_CONTEXT('core data for automotive mechanical design processes')");
  s(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${r(l)})`);
  const f = s(`PRODUCT_CONTEXT('',${r(l)},'mechanical')`), u = s(`PRODUCT('iges','iges','',(${r(f)}))`);
  s(`PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(${r(u)}))`);
  const h = s(`PRODUCT_DEFINITION_FORMATION('','',${r(u)})`), d = s(`PRODUCT_DEFINITION_CONTEXT('part definition',${r(l)},'design')`), m = s(`PRODUCT_DEFINITION('design','',${r(h)},${r(d)})`), p = s(`PRODUCT_DEFINITION_SHAPE('','',${r(m)})`), g = s("(LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.))"), y = s("(NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.))"), v = s("(NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT())"), M = s(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-7),${r(g)},'distance_accuracy_value','confusion accuracy')`), x = s(`(GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${r(M)})) GLOBAL_UNIT_ASSIGNED_CONTEXT((${r(g)},${r(y)},${r(v)})) REPRESENTATION_CONTEXT('Context #1','3D Context with UNIT and UNCERTAINTY'))`), w = c([0, 0, 0], [0, 0, 1], [1, 0, 0]), S = (N) => {
    if (N.kind === "line") {
      const R = [N.q[0] - N.p[0], N.q[1] - N.p[1], N.q[2] - N.p[2]], B = me(R);
      return s(`LINE('',${r(i(N.p))},${r(s(`VECTOR('',${r(a(R))},${qe(B)})`))})`);
    }
    if (N.kind === "circle")
      return s(`CIRCLE('',${r(c(N.c, N.n, N.x))},${qe(N.r)})`);
    const I = N.poles.map((R) => r(i(R))).join(","), { values: k, mults: _ } = Hs(N.knots);
    return N.weights ? s(`(BOUNDED_CURVE() B_SPLINE_CURVE(${N.degree},(${I}),.UNSPECIFIED.,.F.,.F.) B_SPLINE_CURVE_WITH_KNOTS((${_.join(",")}),(${k.map(qe).join(",")}),.UNSPECIFIED.) CURVE() GEOMETRIC_REPRESENTATION_ITEM() RATIONAL_B_SPLINE_CURVE((${N.weights.map(qe).join(",")})) REPRESENTATION_ITEM(''))`) : s(`B_SPLINE_CURVE_WITH_KNOTS('',${N.degree},(${I}),.UNSPECIFIED.,.F.,.F.,(${_.join(",")}),(${k.map(qe).join(",")}),.UNSPECIFIED.)`);
  }, T = (N) => {
    switch (N.kind) {
      case "plane":
        return s(`PLANE('',${r(c(N.o, N.n, N.x))})`);
      case "cylinder":
        return s(`CYLINDRICAL_SURFACE('',${r(c(N.o, N.z, N.x))},${qe(N.r)})`);
      case "cone":
        return s(`CONICAL_SURFACE('',${r(c(N.o, N.z, N.x))},${qe(N.r)},${qe(N.semiAngle)})`);
      case "sphere":
        return s(`SPHERICAL_SURFACE('',${r(c(N.o, N.z, N.x))},${qe(N.r)})`);
      case "torus":
        return s(`TOROIDAL_SURFACE('',${r(c(N.o, N.z, N.x))},${qe(N.major)},${qe(N.minor)})`);
      case "revolution":
        return s(`SURFACE_OF_REVOLUTION('',${r(S(N.curve))},${r(s(`AXIS1_PLACEMENT('',${r(i(N.p))},${r(a(N.d))})`))})`);
      case "extrusion":
        return s(`SURFACE_OF_LINEAR_EXTRUSION('',${r(S(N.curve))},${r(s(`VECTOR('',${r(a(N.d))},${qe(me(N.d))})`))})`);
      case "nurbs": {
        const I = `(${N.poles.map((B) => `(${B.map((U) => r(i(U))).join(",")})`).join(",")})`, k = Hs(N.knotsU), _ = Hs(N.knotsV), R = `(${k.mults.join(",")}),(${_.mults.join(",")}),(${k.values.map(qe).join(",")}),(${_.values.map(qe).join(",")})`;
        return N.weights ? s(`(BOUNDED_SURFACE() B_SPLINE_SURFACE(${N.degreeU},${N.degreeV},${I},.UNSPECIFIED.,.F.,.F.,.F.) B_SPLINE_SURFACE_WITH_KNOTS(${R},.UNSPECIFIED.) GEOMETRIC_REPRESENTATION_ITEM() RATIONAL_B_SPLINE_SURFACE((${N.weights.map((B) => `(${B.map(qe).join(",")})`).join(",")})) REPRESENTATION_ITEM('') SURFACE())`) : s(`B_SPLINE_SURFACE_WITH_KNOTS('',${N.degreeU},${N.degreeV},${I},.UNSPECIFIED.,.F.,.F.,.F.,${R},.UNSPECIFIED.)`);
      }
    }
  }, b = /* @__PURE__ */ new Map(), E = /* @__PURE__ */ new Map(), A = (N) => {
    let I = b.get(N);
    return I === void 0 && (I = s(`VERTEX_POINT('',${r(i(e.vertices[N].point))})`), b.set(N, I)), I;
  }, P = (N) => {
    let I = E.get(N);
    if (I === void 0) {
      const k = e.edges[N];
      I = s(`EDGE_CURVE('',${r(A(k.start))},${r(A(k.end))},${r(S(k.curve))},.T.)`), E.set(N, I);
    }
    return I;
  }, C = (N) => {
    const I = N.faces.map((k) => {
      const _ = T(k.surface), R = k.bounds.map((B) => {
        const U = B.edges.map((ee) => s(`ORIENTED_EDGE('',*,*,${r(P(ee.edge))},${Xs(ee.sense)})`)), ne = s(`EDGE_LOOP('',(${U.map(r).join(",")}))`);
        return s(`${B.outer ? "FACE_OUTER_BOUND" : "FACE_BOUND"}('',${r(ne)},${Xs(B.orientation)})`);
      });
      return s(`ADVANCED_FACE('',(${R.map(r).join(",")}),${r(_)},${Xs(k.sameSense)})`);
    });
    return s(`CLOSED_SHELL('',(${I.map(r).join(",")}))`);
  }, O = e.bodies.map((N) => {
    const I = C(N.shell);
    if (!N.voids.length)
      return s(`MANIFOLD_SOLID_BREP(${Vs(N.name)},${r(I)})`);
    const k = N.voids.map((_) => s(`ORIENTED_CLOSED_SHELL('',*,${r(C(_))},.F.)`));
    return s(`BREP_WITH_VOIDS(${Vs(N.name)},${r(I)},(${k.map(r).join(",")}))`);
  }), z = s(`ADVANCED_BREP_SHAPE_REPRESENTATION('iges',(${[w, ...O].map(r).join(",")}),${r(x)})`);
  return s(`SHAPE_DEFINITION_REPRESENTATION(${r(p)},${r(z)})`), [
    "ISO-10303-21;",
    "HEADER;",
    "FILE_DESCRIPTION(('CrispCAD IGES import'),'2;1');",
    `FILE_NAME(${Vs(t)},'',(''),(''),'CrispCAD IGES reader','','');`,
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
const Zo = 64, qo = 2e4, Tr = 1e3, wn = 25e4, Ks = 16, va = 64 * 1024 * 1024, ml = {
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
}, ep = {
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
}, pl = (e) => (pu() === "de" ? ep[e] : ml[e]) ?? $("unknown entity"), J = (e) => $`entity ${e.type} (${pl(e.type)}) at directory entry ${e.de}`, tp = /* @__PURE__ */ new Set([100, 102, 104, 106, 110, 112, 116, 123, 126, 130, 142]), np = /* @__PURE__ */ new Set([108, 118, 120, 122, 128, 143, 144, 190, 192, 194, 196, 198]), op = { 1: "#000000", 2: "#ff0000", 3: "#00ff00", 4: "#0000ff", 5: "#ffff00", 6: "#ff00ff", 7: "#00ffff", 8: "#ffffff" }, ft = (e, t) => {
  const [n, o] = ht(e.curve);
  return Oe(e.curve, e.reversed ? o + (n - o) * t : n + (o - n) * t);
}, Ar = (e) => ({ curve: e.curve, reversed: !e.reversed });
function gl(e, t) {
  const n = fl(e);
  return new sp(n, t).run();
}
class sp {
  constructor(t, n) {
    Se(this, "file");
    Se(this, "fileName");
    Se(this, "unit");
    Se(this, "used", /* @__PURE__ */ new Set());
    Se(this, "matrices", /* @__PURE__ */ new Map());
    Se(this, "instances", 0);
    Se(this, "notes", []);
    this.file = t, this.fileName = n, this.unit = Xm(t.global.unitMm / t.global.modelScale);
  }
  // ------------------------------------------------------------ parameters
  params(t) {
    return this.file.parameters(t);
  }
  num(t, n, o, s) {
    const r = n[o];
    if (!r || r.text === "") {
      if (s !== void 0)
        return s;
      throw new W($`The IGES file is malformed: ${J(t)} is missing parameter ${o + 1}.`);
    }
    const i = yo(r.text);
    if (!Number.isFinite(i) || r.string)
      throw new W($`The IGES file is malformed: parameter ${o + 1} of ${J(t)} is not a number.`);
    return i;
  }
  int(t, n, o, s) {
    const r = this.num(t, n, o, s);
    if (!Number.isInteger(r))
      throw new W($`The IGES file is malformed: parameter ${o + 1} of ${J(t)} is not an integer.`);
    return r;
  }
  count(t, n, o, s) {
    const r = this.int(t, n, o);
    if (r < 0 || r > s)
      throw new W($`The IGES file is malformed: parameter ${o + 1} of ${J(t)} is out of range.`);
    return r;
  }
  ref(t, n, o) {
    const s = Math.abs(this.int(t, n, o)), r = this.file.entity(s);
    if (!r)
      throw new W($`The IGES file is malformed: ${J(t)} points to directory entry ${s}, which does not exist.`);
    return r;
  }
  point(t, n, o) {
    return [this.num(t, n, o), this.num(t, n, o + 1), this.num(t, n, o + 2)];
  }
  unsupported(t, n) {
    throw new W($`${J(t)}: ${n}`, "unsupported");
  }
  // ------------------------------------------------------------ placement
  /** The entity's own transformation (its 124 chain), definition space → parent space. */
  matrix(t, n = 0) {
    if (!t.transform)
      return Us;
    const o = this.matrices.get(t.de);
    if (o)
      return o;
    if (n > Ks)
      throw new W($`The IGES file is malformed: the transformation matrices of ${J(t)} are nested too deep or form a cycle.`);
    const s = this.file.entity(t.transform);
    if (!s || s.type !== 124)
      throw new W($`The IGES file is malformed: ${J(t)} names directory entry ${t.transform} as its transformation, which is not a transformation matrix (124).`);
    this.used.add(s.de);
    const r = this.params(s), i = Array.from({ length: 12 }, (l, f) => this.num(s, r, f)), a = { m: [i[0], i[1], i[2], i[4], i[5], i[6], i[8], i[9], i[10]], t: [i[3], i[7], i[11]] };
    if (!a.m.every(Number.isFinite) || Math.abs(a.m[0] * (a.m[4] * a.m[8] - a.m[5] * a.m[7]) - a.m[1] * (a.m[3] * a.m[8] - a.m[5] * a.m[6]) + a.m[2] * (a.m[3] * a.m[7] - a.m[4] * a.m[6])) < 1e-12)
      throw new W($`${J(s)} is singular, so the geometry it places cannot be read.`, "unsupported");
    const c = Gs(this.matrix(s, n + 1), a);
    return this.matrices.set(t.de, c), c;
  }
  place(t, n) {
    return this.used.add(n.de), Gs(t, this.matrix(n));
  }
  // ------------------------------------------------------------ curves
  /** The curve entity as segments in parent space, in the order and direction it runs. */
  curve(t, n, o = 0) {
    if (o > Ks)
      throw new W($`The IGES file is malformed: composite curves are nested too deep or form a cycle at ${J(t)}.`);
    const s = this.place(n, t), r = this.params(t);
    switch (t.type) {
      case 110:
        return t.form !== 0 && this.unsupported(t, $("an unbounded line cannot bound a face.")), [{ curve: { kind: "line", p: xt(s, this.point(t, r, 0)), q: xt(s, this.point(t, r, 3)) }, reversed: !1 }];
      case 100: {
        const i = this.num(t, r, 0), a = [this.num(t, r, 1), this.num(t, r, 2), i], c = [this.num(t, r, 3), this.num(t, r, 4), i], l = [this.num(t, r, 5), this.num(t, r, 6), i], f = Ie(a, c);
        if (!(f > 0))
          throw new W($`The IGES file is malformed: ${J(t)} has zero radius.`);
        const u = Fe(Me(c, a)), h = De([0, 0, 1], u), d = Me(l, a);
        let m = Math.atan2(ve(d, h), ve(d, u));
        return m <= 1e-12 && (m += 2 * Math.PI), [{ curve: fo({ kind: "circle", c: a, n: [0, 0, 1], x: u, r: f, a0: 0, a1: m }, s), reversed: !1 }];
      }
      case 126:
        return [{ curve: fo(this.bsplineCurve(t, r), s), reversed: !1 }];
      case 102: {
        const i = this.count(t, r, 0, 1e5), a = [];
        for (let c = 0; c < i; c++)
          a.push(...this.curve(this.ref(t, r, 1 + c), s, o + 1));
        return a;
      }
      case 106: {
        const i = this.int(t, r, 0), a = this.count(t, r, 1, 1e6);
        [11, 12, 13, 63].includes(t.form) || this.unsupported(t, $("copious data that is a set of points, not a polyline, cannot bound a face."));
        const c = [];
        if (i === 1) {
          const f = this.num(t, r, 2);
          for (let u = 0; u < a; u++)
            c.push([this.num(t, r, 3 + 2 * u), this.num(t, r, 4 + 2 * u), f]);
        } else if (i === 2)
          for (let f = 0; f < a; f++)
            c.push(this.point(t, r, 2 + 3 * f));
        else if (i === 3)
          for (let f = 0; f < a; f++)
            c.push(this.point(t, r, 2 + 6 * f));
        else
          throw new W($`The IGES file is malformed: ${J(t)} has an unknown interpretation flag.`);
        t.form === 63 && c.length > 1 && Ie(c[0], c[c.length - 1]) > 0 && c.push(c[0]);
        const l = [];
        for (let f = 0; f + 1 < c.length; f++)
          Ie(c[f], c[f + 1]) > 0 && l.push({ curve: { kind: "line", p: xt(s, c[f]), q: xt(s, c[f + 1]) }, reversed: !1 });
        return l;
      }
      case 142:
        return this.int(t, r, 3, 0) || this.unsupported(t, $("the curve on a surface has no model-space curve.")), this.curve(this.ref(t, r, 3), s, o + 1);
      default:
        return this.unsupported(t, $("this curve type is not supported."));
    }
  }
  bsplineCurve(t, n) {
    const o = this.int(t, n, 0), s = this.int(t, n, 1);
    if (o < 1 || s < 1 || s > 25 || o + 1 > wn || s > o)
      throw new W(o + 1 > wn ? $`${J(t)} has more than ${wn} control points.` : $`The IGES file is malformed: ${J(t)} has an invalid degree or control point count.`, o + 1 > wn ? "unsupported" : "invalid-input");
    const r = this.int(t, n, 4, 0) === 1;
    let i = 6;
    const a = [];
    for (let d = 0; d < o + s + 2; d++)
      a.push(this.num(t, n, i++));
    const c = [];
    for (let d = 0; d <= o; d++)
      c.push(this.num(t, n, i++));
    const l = [];
    for (let d = 0; d <= o; d++)
      l.push(this.point(t, n, i)), i += 3;
    const f = this.num(t, n, i), u = this.num(t, n, i + 1);
    if (this.checkKnots(t, a), c.some((d) => !(d > 0)))
      throw new W($`The IGES file is malformed: ${J(t)} has a weight that is not positive.`);
    if (!(u > f) || f < a[s] - 1e-9 * Math.abs(a[s] || 1) || u > a[o + 1] + 1e-9 * Math.abs(a[o + 1] || 1))
      throw new W($`The IGES file is malformed: ${J(t)} has a parameter range outside its knots.`);
    const h = !r && c.some((d) => Math.abs(d - c[0]) > 1e-12 * c[0]);
    return { kind: "nurbs", degree: s, knots: a, poles: l, weights: h ? c : null, t0: Math.max(f, a[s]), t1: Math.min(u, a[o + 1]) };
  }
  checkKnots(t, n) {
    for (let o = 1; o < n.length; o++)
      if (!(n[o] >= n[o - 1]))
        throw new W($`The IGES file is malformed: the knots of ${J(t)} decrease.`);
  }
  /** The one curve a surface is built from; `refusal` says which one is composite. */
  single(t, n, o) {
    n.length !== 1 && this.unsupported(t, o);
    const s = n[0];
    return s.reversed ? Ir(s.curve) : s.curve;
  }
  // ------------------------------------------------------------ surfaces
  /** The surface entity in parent space, and its natural boundary (when it has one). */
  surface(t, n) {
    const o = this.place(n, t), s = this.params(t);
    switch (t.type) {
      case 128: {
        const r = this.int(t, s, 0), i = this.int(t, s, 1), a = this.int(t, s, 2), c = this.int(t, s, 3);
        if (r < 1 || i < 1 || a < 1 || c < 1 || a > 25 || c > 25 || a > r || c > i)
          throw new W($`The IGES file is malformed: ${J(t)} has an invalid degree or control point count.`);
        if ((r + 1) * (i + 1) > wn)
          throw new W($`${J(t)} has more than ${wn} control points.`, "unsupported");
        const l = this.int(t, s, 6, 0) === 1;
        let f = 9;
        const u = [], h = [];
        for (let E = 0; E < r + a + 2; E++)
          u.push(this.num(t, s, f++));
        for (let E = 0; E < i + c + 2; E++)
          h.push(this.num(t, s, f++));
        this.checkKnots(t, u), this.checkKnots(t, h);
        const d = Array.from({ length: r + 1 }, () => []), m = Array.from({ length: r + 1 }, () => []);
        for (let E = 0; E <= i; E++)
          for (let A = 0; A <= r; A++)
            d[A][E] = this.num(t, s, f++);
        for (let E = 0; E <= i; E++)
          for (let A = 0; A <= r; A++)
            m[A][E] = xt(o, this.point(t, s, f)), f += 3;
        if (d.flat().some((E) => !(E > 0)))
          throw new W($`The IGES file is malformed: ${J(t)} has a weight that is not positive.`);
        const p = this.num(t, s, f, u[a]), g = this.num(t, s, f + 1, u[r + 1]), y = this.num(t, s, f + 2, h[c]), v = this.num(t, s, f + 3, h[i + 1]), M = !l && d.flat().some((E) => Math.abs(E - d[0][0]) > 1e-12 * d[0][0]), x = { kind: "nurbs", degreeU: a, degreeV: c, knotsU: u, knotsV: h, poles: m, weights: M ? d : null }, w = Math.max(p, u[a]), S = Math.min(g, u[r + 1]), T = Math.max(y, h[c]), b = Math.min(v, h[i + 1]);
        if (!(S > w && b > T))
          throw new W($`The IGES file is malformed: ${J(t)} has an empty parameter range.`);
        return { surface: x, boundary: () => {
          const E = (A, P, C, O) => ({ curve: { kind: "nurbs", ...js(x, A, P), t0: Math.min(C, O), t1: Math.max(C, O) }, reversed: C > O });
          return [E("v", T, w, S), E("u", S, T, b), E("v", b, S, w), E("u", w, b, T)];
        } };
      }
      case 108: {
        const r = [this.num(t, s, 0), this.num(t, s, 1), this.num(t, s, 2)], i = this.num(t, s, 3), a = me(r);
        if (!(a > 0))
          throw new W($`The IGES file is malformed: ${J(t)} has no normal.`);
        const c = Fe(r), l = de(c, i / a), f = wo(c), u = De(c, f), h = bl(xt(o, l), hn(o, f), hn(o, u)), d = t.form === 1 ? () => (this.int(t, s, 4, 0) || this.unsupported(t, $("the bounded plane has no boundary curve.")), this.curve(this.ref(t, s, 4), o)) : null;
        return { surface: h, boundary: d };
      }
      case 190:
      case 192:
      case 194:
      case 196:
      case 198:
        return { surface: this.analytic(t, s, o), boundary: null };
      case 118:
        return this.ruled(t, s, o);
      case 120:
        return this.revolution(t, s, o);
      case 122: {
        const r = this.single(t, this.curve(this.ref(t, s, 0), o), $("its directrix is a composite curve; only a single line, arc or B-spline curve is supported there.")), [i] = ht(r), a = Oe(r, i), c = xt(o, this.point(t, s, 1)), l = Me(c, a);
        if (!(me(l) > 0))
          throw new W($`The IGES file is malformed: ${J(t)} has a zero-length generatrix.`);
        return { surface: fp(r, l), boundary: () => {
          const f = fo(r, { m: Us.m, t: l }), [u, h] = ht(r), d = Oe(r, u), m = Oe(r, h);
          return [{ curve: r, reversed: !1 }, { curve: { kind: "line", p: m, q: $e(m, l) }, reversed: !1 }, { curve: f, reversed: !0 }, { curve: { kind: "line", p: d, q: $e(d, l) }, reversed: !0 }];
        } };
      }
      default:
        return this.unsupported(t, $("this surface type is not supported."));
    }
  }
  /** 190–198: the analytic surfaces a B-rep face may lie on (unbounded). */
  analytic(t, n, o) {
    const s = (c) => {
      const l = this.ref(t, n, c);
      if (l.type !== 116)
        throw new W($`The IGES file is malformed: ${J(t)} needs a point (116) as parameter ${c + 1}.`);
      return xt(this.place(o, l), this.point(l, this.params(l), 0));
    }, r = (c) => {
      const l = this.ref(t, n, c);
      if (l.type !== 123)
        throw new W($`The IGES file is malformed: ${J(t)} needs a direction (123) as parameter ${c + 1}.`);
      const f = Fe(hn(this.place(o, l), this.point(l, this.params(l), 0)));
      if (!(me(f) > 0))
        throw new W($`The IGES file is malformed: ${J(t)} has a zero direction.`);
      return f;
    }, i = (c, l) => {
      if (!(t.form === 1 && this.int(t, n, l, 0) !== 0))
        return wo(c);
      const u = r(l);
      return Fe(Me(u, de(c, ve(u, c))));
    }, a = lp(o);
    switch (t.type) {
      case 190: {
        const c = s(0), l = r(1), f = i(l, 2);
        return { kind: "plane", o: c, n: l, x: f };
      }
      case 192: {
        const c = s(0), l = r(1), f = this.num(t, n, 2) * a;
        return { kind: "cylinder", o: c, z: l, x: i(l, 3), r: f };
      }
      case 194: {
        const c = s(0), l = r(1), f = this.num(t, n, 2) * a, u = this.num(t, n, 3) * Math.PI / 180;
        if (!(u > 0 && u < Math.PI / 2))
          throw new W($`The IGES file is malformed: ${J(t)} has a semi-angle outside 0°–90°.`);
        return { kind: "cone", o: c, z: l, x: i(l, 4), r: f, semiAngle: u };
      }
      case 196: {
        const c = s(0), l = this.num(t, n, 1) * a, f = t.form === 1 ? r(2) : Fe(hn(o, [0, 0, 1]));
        return { kind: "sphere", o: c, z: f, x: t.form === 1 ? i(f, 3) : wo(f), r: l };
      }
      default: {
        const c = s(0), l = r(1), f = this.num(t, n, 2) * a, u = this.num(t, n, 3) * a;
        return { kind: "torus", o: c, z: l, x: i(l, 4), major: f, minor: u };
      }
    }
  }
  ruled(t, n, o) {
    let s = this.single(t, this.curve(this.ref(t, n, 0), o), $("its first curve is a composite curve; only a single line, arc or B-spline curve is supported there.")), r = this.single(t, this.curve(this.ref(t, n, 1), o), $("its second curve is a composite curve; only a single line, arc or B-spline curve is supported there."));
    this.int(t, n, 2, 0) === 1 && (r = Ir(r));
    const i = this.int(t, n, 3, 0);
    let a, c;
    if (s.kind === "line" && r.kind === "line")
      a = xa(s), c = xa(r);
    else if (s.kind === "circle" && r.kind === "circle" && Math.abs(s.a1 - s.a0 - (r.a1 - r.a0)) < 1e-9)
      a = ys(s), c = ys(r);
    else if (s.kind === "nurbs" && r.kind === "nurbs")
      a = Sa(s), c = Sa(r), (a.degree !== c.degree || a.knots.length !== c.knots.length || a.knots.some((u, h) => Math.abs(u - c.knots[h]) > 1e-9)) && this.unsupported(t, $("its two B-spline curves have different degrees or knots; only compatible curves can be ruled exactly.")), i !== 1 && this.notes.push($`${J(t)}: ruled by equal parameter (the file asks for equal arc length).`);
    else
      return this.unsupported(t, $("it rules curves of different kinds (or arcs of different sweep); only two lines, two arcs of equal sweep or two compatible B-spline curves can be ruled exactly."));
    const l = a.weights || c.weights ? a.poles.map((u, h) => [a.weights?.[h] ?? 1, c.weights?.[h] ?? 1]) : null;
    return { surface: { kind: "nurbs", degreeU: a.degree, degreeV: 1, knotsU: [...a.knots], knotsV: [0, 0, 1, 1], poles: a.poles.map((u, h) => [u, c.poles[h]]), weights: l }, boundary: () => {
      const [, u] = ht(s), [h] = ht(s), [d, m] = ht(r), p = [{ curve: s, reversed: !1 }], g = { curve: { kind: "line", p: Oe(s, u), q: Oe(r, m) }, reversed: !1 }, y = { curve: { kind: "line", p: Oe(s, h), q: Oe(r, d) }, reversed: !0 };
      return p.push(g, { curve: r, reversed: !0 }, y), p;
    } };
  }
  revolution(t, n, o) {
    const s = this.ref(t, n, 0);
    if (s.type !== 110)
      throw new W($`The IGES file is malformed: the axis of ${J(t)} is not a line (110).`);
    const r = this.single(t, this.curve(s, o), $("its axis is a composite curve; only a single line is supported there."));
    if (r.kind !== "line")
      throw new W($`The IGES file is malformed: the axis of ${J(t)} is not a line (110).`);
    const i = this.single(t, this.curve(this.ref(t, n, 1), o), $("its generatrix is a composite curve; only a single line, arc or B-spline curve is supported there.")), a = this.num(t, n, 2, 0), c = this.num(t, n, 3, 2 * Math.PI);
    if (!(c > a) || c - a > 2 * Math.PI + 1e-9)
      throw new W($`The IGES file is malformed: ${J(t)} has invalid start and end angles.`);
    const l = r.p, f = Fe(Me(r.q, r.p));
    if (!(me(Me(r.q, r.p)) > 0))
      throw new W($`The IGES file is malformed: the axis of ${J(t)} has zero length.`);
    return { surface: up(l, f, i), boundary: () => {
      const [h, d] = ht(i), m = Oe(i, h), p = Oe(i, d), g = (w) => fo(i, cp(l, f, w)), y = (w) => {
        const S = $e(l, de(f, ve(Me(w, l), f))), T = Ie(w, S);
        if (T <= 1e-9 * Math.max(1, me(w)))
          return null;
        const b = Fe(Me(w, S));
        return { kind: "circle", c: S, n: f, x: b, r: T, a0: a, a1: c };
      }, v = [], M = y(m), x = y(p);
      return M && v.push({ curve: M, reversed: !1 }), v.push({ curve: g(c), reversed: !1 }), x && v.push({ curve: x, reversed: !0 }), v.push({ curve: g(a), reversed: !0 }), v;
    } };
  }
  // ------------------------------------------------------------ faces
  /** A trimmed (144), bounded (143) or untrimmed surface as one face. */
  face(t, n) {
    const o = this.place(n, t), s = this.params(t);
    if (t.type === 144) {
      const a = this.ref(t, s, 0), { surface: c, boundary: l } = this.surface(a, o), f = this.int(t, s, 1, 0), u = this.count(t, s, 2, 1e5), h = [];
      f === 0 ? (l || this.unsupported(t, $("its surface is unbounded and the trimmed surface gives no outer boundary.")), h.push({ segs: l(), outer: !0 })) : h.push({ segs: this.boundaryCurve(this.ref(t, s, 3), o, c), outer: !0 });
      for (let d = 0; d < u; d++)
        h.push({ segs: this.boundaryCurve(this.ref(t, s, 4 + d), o, c), outer: !1 });
      return { surface: c, loops: h, source: t, color: t.color };
    }
    if (t.type === 143) {
      const a = this.ref(t, s, 1), { surface: c } = this.surface(a, o), l = this.count(t, s, 2, 1e5), f = [];
      for (let u = 0; u < l; u++) {
        const h = this.ref(t, s, 3 + u);
        if (h.type !== 141)
          throw new W($`The IGES file is malformed: ${J(t)} names a boundary that is not a boundary entity (141).`);
        const d = this.place(o, h), m = this.params(h), p = this.count(h, m, 3, 1e5), g = [];
        let y = 4;
        for (let v = 0; v < p; v++) {
          const M = this.ref(h, m, y), x = this.int(h, m, y + 1, 1), w = this.count(h, m, y + 2, 1e3), S = this.curve(M, d);
          g.push(...x === 2 ? S.reverse().map(Ar) : S);
          for (let T = 0; T < w; T++)
            this.used.add(Math.abs(this.int(h, m, y + 3 + T)));
          y += 3 + w;
        }
        f.push({ segs: g, outer: u === 0 });
      }
      return f.length || this.unsupported(t, $("the bounded surface has no boundary.")), { surface: c, loops: f, source: t, color: t.color };
    }
    const { surface: r, boundary: i } = this.surface(t, n);
    return i || this.unsupported(t, $("an unbounded surface cannot be a face on its own.")), { surface: r, loops: [{ segs: i(), outer: !0 }], source: t, color: t.color };
  }
  /** A 142 curve on a surface (or a plain curve) bounding a trimmed surface. */
  boundaryCurve(t, n, o) {
    if (t.type !== 142)
      return this.curve(t, n);
    const s = this.place(n, t), r = this.params(t);
    return this.int(t, r, 3, 0) ? this.curve(this.ref(t, r, 3), s) : ((!this.int(t, r, 2, 0) || o.kind !== "nurbs") && this.unsupported(t, $("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only.")), this.curve(this.ref(t, r, 2), Us).map((l) => {
      const [f, u] = ht(l.curve), h = ft(l, 0), d = ft(l, 1);
      (l.curve.kind !== "line" && !(l.curve.kind === "nurbs" && l.curve.degree === 1 && l.curve.poles.length === 2) || f === u) && this.unsupported(t, $("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only."));
      const m = 1e-9 * Math.max(1, Math.abs(h[0]) + Math.abs(h[1]));
      let p;
      return Math.abs(h[0] - d[0]) <= m ? (p = { kind: "nurbs", ...js(o, "u", h[0]), t0: Math.min(h[1], d[1]), t1: Math.max(h[1], d[1]) }, { curve: p, reversed: h[1] > d[1] }) : Math.abs(h[1] - d[1]) <= m ? (p = { kind: "nurbs", ...js(o, "v", h[1]), t0: Math.min(h[0], d[0]), t1: Math.max(h[0], d[0]) }, { curve: p, reversed: h[0] > d[0] }) : this.unsupported(t, $("the trimming curve has only a parameter-space form, which is supported for straight iso-parameter lines on B-spline surfaces only."));
    }));
  }
  /** The faces of a shell (514), with the file's orientation flags. */
  shellFaces(t, n, o) {
    if (t.type !== 514)
      throw new W($`The IGES file is malformed: ${J(t)} is not a shell (514).`);
    const s = this.place(n, t), r = this.params(t), i = this.count(t, r, 0, qo), a = [];
    for (let c = 0; c < i; c++) {
      const l = this.ref(t, r, 1 + 2 * c), f = this.int(t, r, 2 + 2 * c, 1) !== 0;
      if (l.type !== 510)
        throw new W($`The IGES file is malformed: ${J(t)} names a face that is not a face (510).`);
      a.push(this.brepFace(l, s, f === o));
    }
    return a;
  }
  brepFace(t, n, o) {
    const s = this.place(n, t), r = this.params(t), i = this.ref(t, r, 0), { surface: a } = this.surface(i, s), c = this.count(t, r, 1, 1e5), l = this.int(t, r, 2, 1) !== 0, f = [];
    for (let u = 0; u < c; u++) {
      const h = this.ref(t, r, 3 + u);
      if (h.type !== 508)
        throw new W($`The IGES file is malformed: ${J(t)} names a loop that is not a loop (508).`);
      f.push({ segs: this.brepLoop(h, s), outer: l && u === 0 });
    }
    return { surface: a, loops: f, source: t, color: t.color, ...[128, 108, 190].includes(i.type) ? { outward: o } : {} };
  }
  brepLoop(t, n) {
    const o = this.place(n, t), s = this.params(t), r = this.count(t, s, 0, 1e5), i = [];
    let a = 1;
    for (let c = 0; c < r; c++) {
      const l = this.int(t, s, a), f = this.ref(t, s, a + 1), u = this.int(t, s, a + 2), h = this.int(t, s, a + 3, 1) !== 0, d = this.count(t, s, a + 4, 1e3);
      for (let M = 0; M < d; M++)
        this.used.add(Math.abs(this.int(t, s, a + 6 + 2 * M, 0)));
      if (a += 5 + 2 * d, l === 1) {
        this.used.add(f.de);
        continue;
      }
      if (f.type !== 504)
        throw new W($`The IGES file is malformed: ${J(t)} names an edge list that is not an edge list (504).`);
      const m = this.place(o, f), p = this.params(f), g = this.count(f, p, 0, 1e6);
      if (u < 1 || u > g)
        throw new W($`The IGES file is malformed: ${J(t)} names edge ${u} of a list of ${g}.`);
      const y = 1 + 5 * (u - 1), v = this.curve(this.ref(f, p, y), m);
      for (const M of [y + 1, y + 3])
        this.used.add(Math.abs(this.int(f, p, M, 0)));
      i.push(...h ? v : v.reverse().map(Ar));
    }
    return i;
  }
  // ------------------------------------------------------------ the file
  run() {
    const t = this.file, n = t.global, o = this.roots(), s = [], r = [], i = /* @__PURE__ */ new Map(), a = (w, S) => {
      const T = `${w.type}|${S}`, b = i.get(T) ?? { type: w.type, reason: S, des: [] };
      b.des.push(w.de), i.set(T, b);
    }, c = (w, S, T) => {
      if (w.type === 186) {
        const b = this.place(S, w), E = this.params(w), A = this.int(w, E, 1, 1) !== 0, P = this.count(w, E, 2, 1e3), C = this.shellFaces(this.ref(w, E, 0), b, A), O = [];
        for (let z = 0; z < P; z++)
          O.push(this.shellFaces(this.ref(w, E, 3 + 2 * z), b, this.int(w, E, 4 + 2 * z, 1) !== 0 === A));
        s.push({ faces: C, voids: O, source: w, name: Ta(w), color: w.color });
      } else if (w.type === 514) {
        if (w.form !== 1) {
          a(w, $("an open shell, not a solid"));
          return;
        }
        s.push({ faces: this.shellFaces(w, S, !0), voids: [], source: w, name: Ta(w), color: w.color });
      } else if (w.type === 408) {
        if (++this.instances > Tr)
          throw new W($`The IGES file places more than ${Tr} subfigure instances.`, "unsupported");
        if (T > Ks)
          throw new W($`The IGES file is malformed: subfigures are nested too deep or form a cycle at ${J(w)}.`);
        const b = this.params(w), E = this.ref(w, b, 0);
        if (E.type !== 308)
          throw new W($`The IGES file is malformed: ${J(w)} does not name a subfigure definition (308).`);
        const A = [this.num(w, b, 1, 0), this.num(w, b, 2, 0), this.num(w, b, 3, 0)], P = this.num(w, b, 4, 1);
        if (!(P > 0))
          throw new W($`The IGES file is malformed: ${J(w)} has a scale that is not positive.`);
        const C = Gs(this.place(S, w), { m: [P, 0, 0, 0, P, 0, 0, 0, P], t: A }), O = this.place(C, E), z = this.params(E), N = this.count(E, z, 2, 1e6);
        for (let I = 0; I < N; I++)
          c(this.ref(E, z, 3 + I), O, T + 1);
      } else if (w.type === 308)
        a(w, $("a subfigure definition without an instance"));
      else if (np.has(w.type)) {
        if (w.type === 108 && w.form !== 1 || w.type >= 190) {
          a(w, $("an unbounded surface"));
          return;
        }
        r.push(this.face(w, S));
      } else tp.has(w.type) ? a(w, $("wireframe geometry (curves and points are not imported)")) : w.type === 124 || w.type === 314 || w.type === 406 || w.type === 402 || w.type === 0 ? a(w, $("not geometry")) : w.type >= 200 ? a(w, $("annotation or structure, not geometry")) : a(w, $("not supported by this reader"));
    };
    for (const w of o) {
      if (w.blank === 1 && w.type !== 408) {
        a(w, $("hidden (blanked)"));
        continue;
      }
      if (w.use === 6 || w.use === 5) {
        a(w, $("construction or parameter-space geometry"));
        continue;
      }
      c(w, this.unit, 0);
    }
    const l = [], f = n.unitsFlag === 3 ? n.unitsName : { 1: "inch", 2: "mm", 4: "foot", 5: "mile", 6: "metre", 7: "km", 8: "mil", 9: "micron", 10: "cm", 11: "microinch" }[n.unitsFlag], u = n.unitMm / n.modelScale;
    l.push($`IGES file from ${(n.system || n.preprocessor || "an unnamed system").trim()}: ${t.entities.length} entities, units ${f}${u !== 1 ? $` (× ${xo(u)} to millimetres${n.modelScale !== 1 ? $`, model scale ${xo(n.modelScale)}` : ""})` : ""}.`);
    const h = this.tolerance([...s.flatMap((w) => [...w.faces, ...w.voids.flat()]), ...r]), d = { vertices: [], edges: [], bodies: [] }, m = [], p = this.fileName.replace(/\.(igs|iges)$/i, "") || "IGES body";
    let g = 0;
    const y = (w, S, T, b) => {
      if (g += S.faces.length + T.reduce((E, A) => E + A.faces.length, 0), g > qo)
        throw new W($`The IGES file's solids have more than ${qo} faces.`, "unsupported");
      if (d.bodies.length >= Zo)
        throw new W($`The IGES file holds more than ${Zo} solids; at most ${Zo} can be imported at once.`, "unsupported");
      d.bodies.push({ name: w, shell: S, voids: T }), m.push({ name: w, color: b, faces: S.faces.length });
    }, v = [];
    for (const w of s) {
      const S = new $a(h, d), T = S.shell(w.faces, "solid", J(w.source)), b = w.voids.map((E) => S.shell(E, "solid", J(w.source)));
      y(w.name, T, b, this.color(w.color)), v.push($`${w.faces.length} faces from ${J(w.source)}`);
    }
    if (r.length) {
      const w = new $a(h, d), S = w.groups(r), T = S.filter((b) => !b.closed);
      if (T.length) {
        const b = T.flatMap((A) => A.faces), E = b.slice(0, 6).map((A) => J(A.source)).join("; ");
        throw new W($`${b.length} of the file's ${r.length} surfaces do not close into a solid (${T.reduce((A, P) => A + P.openEdges, 0)} open edges; ${E}${b.length > 6 ? " …" : ""}). The exact kernel imports closed solids only, so nothing was imported.`, "unsupported");
      }
      for (const b of S) {
        const E = w.shell(b.faces, "pool", J(b.faces[0].source)), A = new Set(b.faces.map((P) => P.color));
        y("", E, [], A.size === 1 ? this.color(b.faces[0].color) : null), v.push($`${b.faces.length} surfaces stitched into a closed shell (${[...new Set(b.faces.map((P) => P.source.type))].sort().map((P) => `${P}`).join(", ")})`);
      }
    }
    if (!d.bodies.length) {
      const w = [...i.values()].map((S) => `${S.des.length} × ${S.type}`).join(", ");
      throw new W($`The IGES file holds no solid and no surfaces that close into one${w ? $` (it holds ${w})` : ""}, so nothing was imported.`, "unsupported");
    }
    const M = m.map((w, S) => w.name || (m.length > 1 ? `${p} ${S + 1}` : p));
    m.forEach((w, S) => {
      w.name = M[S];
    }), d.bodies = d.bodies.map((w, S) => ({ ...w, name: M[S] })), l.push($`Closed solids: ${d.bodies.length} (${v.join("; ")}).`);
    for (const w of i.values()) {
      const S = w.des.slice(0, 8).join(", ") + (w.des.length > 8 ? " …" : "");
      l.push($`Not imported: ${w.des.length} × entity ${w.type} (${pl(w.type)}), ${w.reason}: directory entries ${S}.`);
    }
    l.push(...this.notes);
    const x = Qm(d, this.fileName);
    if (x.length > va)
      throw new W($`The IGES file's solids are larger than ${va / 1048576} MiB as STEP.`, "unsupported");
    return { step: x, bodies: m, report: l };
  }
  /** Independent entities not referenced by another entity's structure. */
  roots() {
    const t = /* @__PURE__ */ new Set(), n = (s, r) => {
      const i = this.params(s);
      for (const a of r) {
        const c = yo(i[a]?.text ?? "");
        Number.isInteger(c) && c && t.add(Math.abs(c));
      }
    }, o = (s, r, i = 1) => Array.from({ length: Math.max(0, r) }, (a, c) => s + c * i);
    for (const s of this.file.entities) {
      const r = (i) => {
        const a = yo(this.params(s)[i]?.text ?? "");
        return Number.isInteger(a) ? a : 0;
      };
      try {
        switch (s.type) {
          case 102:
            n(s, o(1, r(0)));
            break;
          case 108:
            s.form === 1 && n(s, [4]);
            break;
          case 118:
            n(s, [0, 1]);
            break;
          case 120:
            n(s, [0, 1]);
            break;
          case 122:
            n(s, [0]);
            break;
          case 142:
            n(s, [1, 2, 3]);
            break;
          case 143:
            n(s, [1, ...o(3, r(2))]);
            break;
          case 144:
            n(s, [0, 3, ...o(4, r(2))]);
            break;
          case 141:
            n(s, [2]);
            break;
          case 186:
            n(s, [0, ...o(3, r(2), 2)]);
            break;
          case 514:
            n(s, o(1, r(0), 2));
            break;
          case 510:
            n(s, [0, ...o(3, r(1))]);
            break;
          case 308:
            n(s, o(3, r(2)));
            break;
          case 408:
            n(s, [0]);
            break;
          case 190:
          case 192:
          case 194:
          case 196:
          case 198:
            n(s, [0, 1, 2, 3, 4].filter((i) => i < this.params(s).length));
            break;
        }
      } catch {
      }
    }
    return this.file.entities.filter((s) => s.subordinate === 0 && !t.has(s.de) && s.type !== 124 && s.type !== 314 && !this.isDependentKind(s));
  }
  isDependentKind(t) {
    return [141, 142, 502, 504, 508, 510].includes(t.type);
  }
  color(t) {
    if (t > 0)
      return op[t] ?? null;
    if (t < 0) {
      const n = this.file.entity(-t);
      if (!n || n.type !== 314)
        return null;
      try {
        const o = this.params(n);
        return "#" + [0, 1, 2].map((r) => Math.round(Math.min(100, Math.max(0, this.num(n, o, r))) * 2.55)).map((r) => r.toString(16).padStart(2, "0")).join("");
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
        for (const c of a.segs)
          for (const l of [ft(c, 0), ft(c, 0.5)])
            for (let f = 0; f < 3; f++)
              n[f] = Math.min(n[f], l[f]), o[f] = Math.max(o[f], l[f]);
    const s = Number.isFinite(n[0]) ? Ie(n, o) : 1, r = this.file.global.resolution * this.file.global.unitMm / this.file.global.modelScale;
    return Math.min(Math.max(r, 1e-6 * s, 1e-9), 1e-3 * s || 1e-3);
  }
}
class $a {
  constructor(t, n) {
    Se(this, "tol");
    Se(this, "model");
    Se(this, "grid", /* @__PURE__ */ new Map());
    Se(this, "edgeIndex", /* @__PURE__ */ new Map());
    this.tol = t, this.model = n;
  }
  vertex(t) {
    const n = this.tol * 4, o = (u, h, d) => `${u},${h},${d}`, s = Math.floor(t[0] / n), r = Math.floor(t[1] / n), i = Math.floor(t[2] / n);
    let a = -1, c = 1 / 0;
    for (let u = -1; u <= 1; u++)
      for (let h = -1; h <= 1; h++)
        for (let d = -1; d <= 1; d++)
          for (const m of this.grid.get(o(s + u, r + h, i + d)) ?? []) {
            const p = Ie(this.model.vertices[m].point, t);
            p <= this.tol && p < c && (a = m, c = p);
          }
    if (a >= 0)
      return a;
    const l = this.model.vertices.length;
    this.model.vertices.push({ point: t });
    const f = o(s, r, i);
    return (this.grid.get(f) ?? this.grid.set(f, []).get(f)).push(l), l;
  }
  /** Loops chained head to tail, without degenerate pieces; each piece with its end vertices. */
  chain(t, n) {
    return t.loops.map((o) => {
      let s = o.segs.map((i) => ({ seg: i, from: this.vertex(ft(i, 0)), to: this.vertex(ft(i, 1)) }));
      if (s = s.filter((i) => !(i.from === i.to && Ie(ft(i.seg, 0.5), this.model.vertices[i.from].point) <= this.tol && Ie(ft(i.seg, 0.25), this.model.vertices[i.from].point) <= this.tol)), !s.length)
        throw new W($`${n}: a face boundary has no length.`, "unsupported");
      const r = (i) => ({ seg: Ar(i.seg), from: i.to, to: i.from });
      s.length > 1 && s[0].to !== s[1].from && s[0].to !== s[1].to && (s[0].from === s[1].from || s[0].from === s[1].to) && (s[0] = r(s[0]));
      for (let i = 1; i < s.length; i++) {
        if (s[i].from === s[i - 1].to)
          continue;
        if (s[i].to === s[i - 1].to) {
          s[i] = r(s[i]);
          continue;
        }
        const a = Math.min(Ie(this.model.vertices[s[i].from].point, this.model.vertices[s[i - 1].to].point), Ie(this.model.vertices[s[i].to].point, this.model.vertices[s[i - 1].to].point));
        throw new W($`${n}: a face boundary is not connected (a gap of ${xo(a)} mm).`, "unsupported");
      }
      if (s[s.length - 1].to !== s[0].from) {
        const i = Ie(this.model.vertices[s[s.length - 1].to].point, this.model.vertices[s[0].from].point);
        throw new W($`${n}: a face boundary does not close (a gap of ${xo(i)} mm).`, "unsupported");
      }
      return s;
    });
  }
  /**
    * Faces that meet at a T-junction (one face's edge runs along two edges of its neighbours, a
    * vertex of theirs lying inside it) share no edge as written: split such pieces at those
    * vertices, so every piece meets exactly one other. Only pieces that match no other are
    * looked at, and only against the ends of other unmatched pieces.
    */
  splitTJunctions(t) {
    const n = Math.max(10 * this.tol, 1e-9), o = (s, r) => Qo(r.seg.curve, ft(s.seg, 0.5)) <= n && Qo(s.seg.curve, ft(r.seg, 0.5)) <= n;
    for (let s = 0; s < 8; s++) {
      const r = [];
      for (const u of t)
        for (const h of u)
          for (const d of h)
            r.push({ piece: d, loop: h });
      const i = /* @__PURE__ */ new Map(), a = (u) => u.from < u.to ? `${u.from}-${u.to}` : `${u.to}-${u.from}`;
      for (const { piece: u } of r)
        (i.get(a(u)) ?? i.set(a(u), []).get(a(u))).push(u);
      const c = r.filter(({ piece: u }) => !(i.get(a(u)) ?? []).some((h) => h !== u && o(u, h)));
      if (!c.length)
        return;
      const l = [...new Set(c.flatMap(({ piece: u }) => [u.from, u.to]))];
      if (c.length * l.length > 2e6)
        return;
      let f = !1;
      for (const { piece: u, loop: h } of c) {
        const d = u.seg.curve, [m, p] = ht(d);
        for (const g of l) {
          if (g === u.from || g === u.to)
            continue;
          const y = this.model.vertices[g].point, v = Jo(d, y);
          if (Ie(Oe(d, v), y) > this.tol || Ie(Oe(d, m), y) <= this.tol || Ie(Oe(d, p), y) <= this.tol)
            continue;
          const M = { curve: Ea(d, m, v), reversed: u.seg.reversed }, x = { curve: Ea(d, v, p), reversed: u.seg.reversed }, w = u.seg.reversed ? [{ seg: x, from: u.from, to: g }, { seg: M, from: g, to: u.to }] : [{ seg: M, from: u.from, to: g }, { seg: x, from: g, to: u.to }];
          h.splice(h.indexOf(u), 1, ...w), f = !0;
          break;
        }
      }
      if (!f)
        return;
    }
  }
  /** The model edge a piece runs along (made on first use), and whether it runs the edge's way. */
  edge(t) {
    const n = t.from < t.to ? `${t.from}-${t.to}` : `${t.to}-${t.from}`, o = ft(t.seg, 0.5), s = Math.max(10 * this.tol, 1e-9);
    for (const a of this.edgeIndex.get(n) ?? []) {
      const c = this.model.edges[a];
      if (Qo(c.curve, o) > s || ap(t.seg, Oe(c.curve, ip(c.curve))) > s)
        continue;
      if (c.start !== c.end)
        return { edge: a, sense: t.from === c.start };
      const l = Jo(c.curve, ft(t.seg, 0.25)), f = Jo(c.curve, ft(t.seg, 0.75));
      return { edge: a, sense: l < f };
    }
    const r = t.seg.reversed ? Ir(t.seg.curve) : t.seg.curve, i = this.model.edges.length;
    return this.model.edges.push({ curve: r, start: t.from, end: t.to }), (this.edgeIndex.get(n) ?? this.edgeIndex.set(n, []).get(n)).push(i), { edge: i, sense: !0 };
  }
  /** Faces grouped by shared edges, each group closed or not. */
  groups(t) {
    const n = t.map((a) => this.chain(a, J(a.source)));
    this.splitTJunctions(n);
    const o = t.map((a, c) => c), s = (a) => o[a] === a ? a : o[a] = s(o[a]), r = /* @__PURE__ */ new Map();
    n.forEach((a, c) => {
      for (const l of a)
        for (const f of l) {
          const { edge: u } = this.edge(f);
          (r.get(u) ?? r.set(u, []).get(u)).push(c);
        }
    });
    for (const a of r.values())
      for (const c of a)
        o[s(c)] = s(a[0]);
    const i = /* @__PURE__ */ new Map();
    t.forEach((a, c) => {
      const l = s(c);
      (i.get(l) ?? i.set(l, { faces: [], closed: !0, openEdges: 0 }).get(l)).faces.push(a);
    });
    for (const [a, c] of r)
      if (c.length !== 2) {
        const l = i.get(s(c[0]));
        l.closed = !1, l.openEdges++;
      }
    return [...i.values()];
  }
  /** One closed shell: faces with their loops oriented on their surfaces and against each other. */
  shell(t, n, o) {
    const s = t.map((m) => this.chain(m, J(m.source)));
    this.splitTJunctions(s);
    const r = /* @__PURE__ */ new Map(), i = s.map((m, p) => m.map((g, y) => ({
      edges: g.map((v, M) => {
        const x = this.edge(v);
        return (r.get(x.edge) ?? r.set(x.edge, []).get(x.edge)).push({ face: p, loop: y, index: M, sense: x.sense }), x;
      }),
      orientation: !0,
      outer: t[p].loops[y].outer
    })));
    let a = 0;
    for (const m of r.values())
      m.length !== 2 && a++;
    if (a)
      throw new W($`${o}: the shell is not closed (${a} edges are not shared by exactly two faces), so it is not a solid.`, "unsupported");
    const c = t.map(() => !0);
    t.forEach((m, p) => {
      const g = s[p].map((M) => {
        const x = [];
        for (const S of M) {
          const T = hl(S.seg.curve);
          for (let b = 0; b < T - 1; b++)
            x.push(ft(S.seg, b / (T - 1)));
        }
        const w = Jm(m.surface, x, this.tol);
        if (w.gap > Math.max(100 * this.tol, 1e-6))
          throw new W($`${J(m.source)}: its boundary lies up to ${xo(w.gap)} mm off its surface.`, "unsupported");
        return w;
      }), y = g.filter((M) => M.kind === "wrap"), v = y.length ? y.reduce((M, x) => M + x.across, 0) / y.length : 0;
      g.forEach((M, x) => {
        const w = i[p][x];
        if (M.kind === "closed")
          Math.abs(M.area) > 0 && (w.orientation = M.area > 0 === (w.outer || g.length === 1));
        else if (y.length > 1) {
          const S = M.across < v, T = M.along === "u" ? S ? 1 : -1 : S ? -1 : 1;
          w.orientation = M.advance === T;
        } else if (n === "solid")
          m.outward === !1 && (c[p] = !1);
        else {
          const S = Ps(m.surface), T = rp(m.surface, M.along, S), b = M.along === "u" ? T : -T;
          w.orientation = M.advance === b;
        }
      });
    });
    const l = t.map(() => 0), f = t.map(() => !1), u = t.map(() => []), h = (m) => m.sense === i[m.face][m.loop].orientation;
    for (const [, m] of r) {
      const [p, g] = m;
      if (p.face === g.face)
        continue;
      const y = h(p) === h(g);
      u[p.face].push({ face: g.face, same: y }), u[g.face].push({ face: p.face, same: y });
    }
    for (let m = 0; m < t.length; m++) {
      if (f[m])
        continue;
      f[m] = !0;
      const p = [m];
      for (; p.length; ) {
        const g = p.pop();
        for (const { face: y, same: v } of u[g]) {
          const M = l[g] ^ (v ? 1 : 0);
          if (!f[y])
            f[y] = !0, l[y] = M, p.push(y);
          else if (l[y] !== M)
            throw new W($`${o}: its faces cannot be oriented consistently (the shell is not orientable or its faces are joined wrongly).`, "unsupported");
        }
      }
    }
    if (n === "solid") {
      let m = 0, p = 0;
      if (t.forEach((g, y) => {
        g.outward !== void 0 && (c[y] !== !!l[y] === g.outward ? m++ : p++);
      }), p > m)
        for (let g = 0; g < l.length; g++)
          l[g] ^= 1;
    }
    return { faces: t.map((m, p) => ({
      surface: m.surface,
      sameSense: c[p] !== !!l[p],
      bounds: i[p].map((g) => ({ edges: g.edges, orientation: g.orientation !== !!l[p], outer: g.outer }))
    })) };
  }
}
function rp(e, t, n) {
  const o = t === "u" ? n.v : n.u, s = (r) => {
    const i = [0, 0.25, 0.5, 0.75].map((a) => t === "u" ? mt(e, n.u[0] + a * (n.u[1] - n.u[0]), r) : mt(e, r, n.v[0] + a * (n.v[1] - n.v[0])));
    return Math.max(...i.map((a) => Ie(a, i[0])));
  };
  return s(o[1]) < s(o[0]) ? 1 : -1;
}
function Ea(e, t, n) {
  return e.kind === "line" ? { kind: "line", p: Oe(e, t), q: Oe(e, n) } : e.kind === "circle" ? { ...e, a0: t, a1: n } : { ...e, t0: t, t1: n };
}
function ip(e) {
  const [t, n] = ht(e);
  return (t + n) / 2;
}
function Jo(e, t) {
  const [n, o] = ht(e), s = Math.max(32, 2 * hl(e));
  let r = n, i = 1 / 0;
  for (let l = 0; l <= s; l++) {
    const f = n + (o - n) * l / s, u = Ie(Oe(e, f), t);
    u < i && (i = u, r = f);
  }
  let a = Math.max(n, r - (o - n) / s), c = Math.min(o, r + (o - n) / s);
  for (let l = 0; l < 60; l++) {
    const f = a + (c - a) * 0.382, u = a + (c - a) * 0.618;
    Ie(Oe(e, f), t) < Ie(Oe(e, u), t) ? c = u : a = f;
  }
  return (a + c) / 2;
}
const Qo = (e, t) => Ie(Oe(e, Jo(e, t)), t), ap = (e, t) => Qo(e.curve, t);
function Ir(e) {
  if (e.kind === "line")
    return { kind: "line", p: e.q, q: e.p };
  if (e.kind === "circle") {
    const r = de(e.n, -1), i = De(e.n, e.x), a = $e(de(e.x, Math.cos(e.a1)), de(i, Math.sin(e.a1)));
    return { kind: "circle", c: e.c, n: r, x: Fe(a), r: e.r, a0: 0, a1: e.a1 - e.a0 };
  }
  const [t, n] = [e.t0, e.t1], o = e.knots.length, s = e.knots.map((r, i) => -e.knots[o - 1 - i]);
  return { kind: "nurbs", degree: e.degree, knots: s, poles: [...e.poles].reverse(), weights: e.weights ? [...e.weights].reverse() : null, t0: -n, t1: -t };
}
function Sa(e) {
  const t = e.knots[e.degree], n = e.knots[e.poles.length];
  return Math.abs(e.t0 - t) > 1e-9 * (Math.abs(t) + 1) || Math.abs(e.t1 - n) > 1e-9 * (Math.abs(n) + 1) ? e : { ...e, knots: e.knots.map((o) => (o - t) / (n - t)), t0: 0, t1: 1 };
}
function cp(e, t, n) {
  const o = Math.cos(n), s = Math.sin(n), [r, i, a] = t, c = 1 - o, l = [o + r * r * c, r * i * c - a * s, r * a * c + i * s, i * r * c + a * s, o + i * i * c, i * a * c - r * s, a * r * c - i * s, a * i * c + r * s, o + a * a * c];
  return { m: l, t: Me(e, hn({ m: l }, e)) };
}
const lp = (e) => Math.cbrt(Math.abs(e.m[0] * (e.m[4] * e.m[8] - e.m[5] * e.m[7]) - e.m[1] * (e.m[3] * e.m[8] - e.m[5] * e.m[6]) + e.m[2] * (e.m[3] * e.m[7] - e.m[4] * e.m[6])));
function bl(e, t, n) {
  const o = Fe(De(t, n));
  return { kind: "plane", o: e, n: o, x: Fe(t) };
}
function up(e, t, n) {
  const o = (s) => $e(e, de(t, ve(Me(s, e), t)));
  if (n.kind === "line") {
    const s = Me(n.q, n.p), r = me(s), i = Fe(s), a = Me(n.p, o(n.p)), c = Math.abs(ve(De(t, a), i)) <= 1e-12 * Math.max(1, me(a)) * r / r, l = ve(i, t);
    if (c && Math.abs(Math.abs(l) - 1) < 1e-12 && me(a) > 0)
      return { kind: "cylinder", o: o(n.p), z: t, x: Fe(a), r: me(a) };
    if (c && Math.abs(l) < 1e-12) {
      const f = o(n.p), u = me(a) > me(Me(n.q, o(n.q))) ? Fe(a) : Fe(Me(n.q, o(n.q)));
      return { kind: "plane", o: f, n: t, x: me(u) > 0 ? u : wo(t) };
    }
    if (c) {
      const f = me(a), u = me(Me(n.q, o(n.q))), h = f >= u ? n.p : n.q, d = f >= u ? n.q : n.p, m = Math.max(f, u);
      if (m > 0) {
        const p = Fe(Me(o(h), o(d))), g = me(p) > 0 ? p : t, y = Math.atan2(Math.abs(f - u), Math.abs(ve(Me(h, d), t)));
        if (y > 1e-12 && y < Math.PI / 2 - 1e-12)
          return { kind: "cone", o: o(h), z: g, x: Fe(Me(h, o(h))), r: m, semiAngle: y };
      }
    }
  }
  if (n.kind === "circle") {
    const s = Math.abs(ve(n.n, t)) < 1e-12, r = Me(n.c, o(n.c)), i = s && Math.abs(ve(Me(n.c, e), n.n)) <= 1e-9 * Math.max(1, n.r);
    if (i && me(r) <= 1e-9 * Math.max(1, n.r))
      return { kind: "sphere", o: n.c, z: t, x: wo(t), r: n.r };
    if (i && me(r) > n.r)
      return { kind: "torus", o: o(n.c), z: t, x: Fe(r), major: me(r), minor: n.r };
  }
  return { kind: "revolution", p: e, d: t, curve: n };
}
function fp(e, t) {
  if (e.kind === "line") {
    const n = Me(e.q, e.p);
    if (me(De(n, t)) > 0)
      return bl(e.p, n, t);
  }
  if (e.kind === "circle" && me(De(e.n, Fe(t))) < 1e-12) {
    const n = Fe(t);
    return { kind: "cylinder", o: e.c, z: n, x: e.x, r: e.r };
  }
  return { kind: "extrusion", curve: e, d: t };
}
const Ta = (e) => {
  const t = e.label.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return t && e.subscript ? `${t} ${e.subscript}` : t;
}, xo = (e) => Number(e.toPrecision(6)).toString(), Nr = (e) => /\.(igs|iges)$/i.test(e);
function hp(e, t) {
  if (!(e instanceof F))
    return e;
  const n = e.message;
  let o, s;
  const r = (i) => t[Number(i) - 1] ?? i;
  return (o = /^The STEP file's body (\d+)[^]*is an open surface/.exec(n)) ? s = $`The IGES file's solid ${r(o[1])} is an open surface (a sheet), not a closed solid, so nothing was imported.` : (o = /^The STEP file's body (\d+)[^]*is not a valid closed solid/.exec(n)) ? s = $`The IGES file's solid ${r(o[1])} is not a valid closed solid, even after repair, so nothing was imported.` : s = $`The exact kernel could not build the IGES file's solids, so nothing was imported: ${n}`, new F(e.code, s, { cause: e });
}
function yl(e, t, n, o) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new F("invalid-input", $("The IGES file is empty."));
  o?.({ phase: "read", done: 0, total: 1 });
  let s;
  try {
    s = gl(t, n);
  } catch (l) {
    throw l instanceof W ? new F(l.code, l.message, { cause: l }) : l;
  }
  const r = s.bodies.map((l) => l.name);
  let i;
  try {
    i = e.importStepBodies(s.step, { maxBodies: _o });
  } catch (l) {
    throw hp(l, r);
  }
  if (i.bodies.length !== s.bodies.length)
    throw new F("kernel-failure", $`The exact kernel built ${i.bodies.length} solids from the IGES file's ${s.bodies.length}, so nothing was imported.`);
  const a = i.bodies.length, c = i.bodies.map(({ solid: l }, f) => {
    o?.({ phase: "body", done: f, total: a });
    const { name: u, color: h } = s.bodies[f], d = e.volume(l), m = e.area(l);
    if (!(d > 0) || !(m > 0))
      throw new F("kernel-failure", $`The IGES file's solid ${u} reads inside out (volume ${d}, area ${m}), so nothing was imported.`);
    return { name: u, occurrence: null, color: h, body: vt(e, l, u) };
  });
  return o?.({ phase: "body", done: a, total: a }), { bodies: c, notes: i.notes, report: [...s.report] };
}
const Aa = 1e-6, Ia = 1e-4, dp = 1e-7, mp = 1e-6;
function Vt(e, t, n) {
  const o = e.volume(t), s = e.volume(n), r = e.bbox(t), i = e.bbox(n), a = Math.abs(o - s) / Math.max(Math.abs(s), 1e-12);
  let c = 0;
  for (let h = 0; h < 3; h++)
    c = Math.max(c, Math.abs(r.min[h] - i.min[h]), Math.abs(r.max[h] - i.max[h]));
  const l = Math.max(...[0, 1, 2].map((h) => i.max[h] - i.min[h]));
  if (a > Aa * 100 || c > Ia * 100 + l * 1e-3)
    return { volume: a, box: c, mismatch: NaN, same: !1 };
  const f = (h, d) => {
    try {
      const m = e.subtract(h, d);
      return e.solidCount(m) ? e.volume(m) : 0;
    } catch (m) {
      if (m instanceof F && /empty|nothing|no solid/i.test(m.message))
        return 0;
      throw m;
    }
  }, u = f(t, n) + f(n, t);
  return { volume: a, box: c, mismatch: u, same: a <= Aa && c <= Ia + l * dp && u <= mp * Math.max(s, 1e-9) };
}
function Re(e) {
  const t = e instanceof Error ? e.message : String(e);
  return /\bAborted\(|out of memory|memory access out of bounds|bad_alloc|Cannot enlarge memory|memory may be damaged|kernel crashed|cancel/i.test(t) || typeof WebAssembly < "u" && e instanceof WebAssembly.RuntimeError ? !0 : e instanceof F ? e.code !== "unsupported" && e.code !== "invalid-input" && e.code !== "kernel-failure" : !(e instanceof Error);
}
function wl(e, t, n) {
  try {
    return e.scope(() => Ns(e, t, n)), !0;
  } catch (o) {
    if (o instanceof F && o.code === "kernel-failure" && !Re(o))
      return !1;
    throw o;
  }
}
const pp = "#ccccd0", gp = (e) => {
  const [t, n, o, s] = e;
  return [1 - 2 * (n * n + o * o), 2 * (t * n - o * s), 2 * (t * o + n * s), 2 * (t * n + o * s), 1 - 2 * (t * t + o * o), 2 * (n * o - t * s), 2 * (t * o - n * s), 2 * (n * o + t * s), 1 - 2 * (t * t + n * n)];
}, Xn = (e) => ({ position: [...e.position], rotation: zr(gp(e.rotation)), scale: [1, 1, 1] }), tt = (e) => String(Number(e.toPrecision(6)) + 0), bp = (e) => e.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "FreeCAD body";
function yp(e, t) {
  if (typeof e.importBrepBodies != "function")
    throw new F("unsupported", $("This exact kernel cannot read FreeCAD shapes (.brep); it needs @crispcad/exact-kernel 0.1.16 or later."));
  return t.byteLength ? e.importBrepBodies(t, { maxBodies: _o }) : { bodies: [], sheets: 0, notes: [] };
}
const Ke = (e, ...t) => ({ constant: e, terms: t.filter(([n]) => n !== 0).map(([n, o]) => ({ factor: n, scalar: o })) }), Ut = (e) => e.constant + e.terms.reduce((t, { factor: n, scalar: o }) => t + n * o.value, 0), wp = (e) => e.terms.some((t) => t.scalar.expression !== void 0);
function Ws(e) {
  if (!wp(e))
    return;
  const t = e.terms.map(({ factor: n, scalar: o }) => {
    const s = o.expression ?? `${tt(o.value)} mm`, r = /^[A-Za-z_][A-Za-z0-9_]*$/.test(s) ? s : `(${s})`;
    return n === 1 ? r : `${tt(n)} * ${r}`;
  });
  return Math.abs(e.constant) > 1e-12 && t.push(`${tt(e.constant)} mm`), t.join(" + ").replace(/\+ -/g, "- ");
}
const xp = (e, t) => ({ constant: e.constant - t.constant, terms: [...e.terms, ...t.terms.map((n) => ({ factor: -n.factor, scalar: n.scalar }))] });
function Mp(e, t) {
  const n = e.length, o = e.length2, s = e.kind === "pocket", r = [], i = (p, g, y) => {
    Ut(g) - Ut(p) > 1e-9 && !r.some((v) => Math.abs(Ut(v.from) - Ut(p)) < 1e-9 && Math.abs(Ut(v.to) - Ut(g)) < 1e-9) && r.push({ from: p, to: g, label: y });
  }, a = (s ? -1 : 1) * (e.reversed ? -1 : 1), c = e.type.toLowerCase(), l = c === "1" && s || /through/.test(c), f = c === "4" || /two/.test(c);
  if (l)
    return e.midplane && i(Ke(-t), Ke(t), $("through all, both ways")), i(a > 0 ? Ke(0) : Ke(-t), a > 0 ? Ke(t) : Ke(0), $("through all")), i(Ke(-t), Ke(t), $("through all, both ways")), r;
  if (!(c === "0" || c === "length" || f))
    return r;
  const u = (p) => p > 0 ? { from: Ke(0), to: Ke(0, [1, n]) } : { from: Ke(0, [-1, n]), to: Ke(0) }, h = { from: Ke(0, [-0.5, n]), to: Ke(0, [0.5, n]) };
  f && i(a > 0 ? Ke(0, [-1, o]) : Ke(0, [-1, n]), a > 0 ? Ke(0, [1, n]) : Ke(0, [1, o]), $("two lengths")), e.midplane && i(h.from, h.to, $("symmetric"));
  const d = u(a);
  i(d.from, d.to, $("one way")), i(h.from, h.to, $("symmetric"));
  const m = u(-a);
  return i(m.from, m.to, $("the other way")), r.slice(0, 4);
}
function vp(e) {
  const t = (n) => n.kind === "circle" ? { kind: "circle", id: fe(), center: [n.center[0], n.center[1]], radius: n.radius, segments: 64 } : { kind: "outline", id: fe(), points: n.points.map((o) => [o[0], o[1]]), bulges: [...n.bulges] };
  return e.length === 1 ? t(e[0]) : { kind: "region", id: fe(), loops: e.map(t) };
}
function $p(e, t, n) {
  const o = 1e-5 * n + 1e-6, s = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) <= o, r = (a, c) => {
    let l = 1 / 0;
    for (let f = 1; f < c.length; f++) {
      const u = c[f - 1], h = c[f], d = [h[0] - u[0], h[1] - u[1], h[2] - u[2]], m = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], p = m ? Math.max(0, Math.min(1, ((a[0] - u[0]) * d[0] + (a[1] - u[1]) * d[1] + (a[2] - u[2]) * d[2]) / m)) : 0;
      l = Math.min(l, Math.hypot(u[0] + p * d[0] - a[0], u[1] + p * d[1] - a[1], u[2] + p * d[2] - a[2]));
    }
    return l;
  }, i = [];
  return e.edges.forEach((a, c) => {
    const l = a.points;
    if (!l.length)
      return;
    const f = l[0], u = l[l.length - 1];
    (s(f, t.start) && s(u, t.end) || s(f, t.end) && s(u, t.start)) && (t.middle && r(t.middle, l) > Math.max(o, 0.02 * a.length) || i.push(c));
  }), i.length === 1 ? i[0] : i.length ? $`more than one edge of the replayed body lies where ${"Edge" + t.index} is` : $`${"Edge" + t.index} has no counterpart on the replayed body`;
}
function xl(e, t, n, o, s = {}) {
  const r = e;
  let i;
  s.progress?.({ phase: "read", done: 0, total: 1 });
  try {
    i = gu(t, s.limits ?? bu);
  } catch (b) {
    throw b instanceof yu ? new F("invalid-input", b.message, { cause: b }) : b;
  }
  const a = qu(i), c = Gr(t), l = { format: "brickwright-cad", version: jr, units: "mm", id: fe(), title: n.replace(/\.fcstd$/i, ""), nodes: {}, roots: [] }, f = [], u = [], h = [], d = [...a.leftOut], m = [], p = /* @__PURE__ */ new Map(), g = [], y = /* @__PURE__ */ new Map(), v = (b) => {
    if (!b)
      return $("the file holds no shape for it");
    const E = y.get(b);
    if (E)
      return E;
    const A = i.file(b);
    if (!A)
      return $`the file lacks its shape ${b}`;
    try {
      const P = yp(r, A);
      return y.set(b, P), P;
    } catch (P) {
      if (Re(P) || !(P instanceof F))
        throw P;
      return P.message.replace(/^The \.brep file/, $("its stored shape"));
    }
  };
  a.parameters.length && (l.parametric = { version: 1, parameters: Object.fromEntries(a.parameters.map((b) => [b.name, { expression: b.unit === "scalar" ? tt(b.value) : `${tt(b.value)} ${b.unit}`, unit: b.unit }])), bindings: [] });
  const M = a.bodies.length;
  if (a.bodies.forEach((b, E) => {
    s.progress?.({ phase: "body", done: E, total: M });
    const A = bp(b.name), P = b.color ?? pp, C = Xn(ho(b.placement, b.bodyPlacement));
    let O = [];
    const z = b.steps?.length ? Sp(r, b, A, P, o, v, (N) => i.file(N), u, l) : void 0;
    if (z?.current) {
      Object.assign(l.nodes, z.nodes), l.sketches = { ...l.sketches ?? {}, ...z.sketches }, z.bindings.length && (l.parametric ?? (l.parametric = { version: 1, parameters: {}, bindings: [] }), l.parametric.bindings.push(...z.bindings)), h.push(...z.features);
      const N = l.nodes[z.current];
      l.nodes[z.current] = { ...N, name: A, color: P, transform: C }, O = [z.current], z.unbound.length && f.push($`${A}: these FreeCAD expressions could not be written as CrispCAD parameters and were imported as their values: ${[...new Set(z.unbound)].slice(0, 6).join("; ")}.`);
    } else {
      const N = v(b.shape);
      if (typeof N == "string") {
        d.push({ label: b.name, type: b.object.type, reason: N });
        return;
      }
      if (!N.bodies.length) {
        d.push({ label: b.name, type: b.object.type, reason: N.sheets ? $("its shape is an open surface, not a closed solid") : $("its shape holds no solid") });
        return;
      }
      if (b.primitive && N.bodies.length === 1) {
        const k = Ep(e, b, A, P, N.bodies[0].solid, o, l, u);
        k && (Object.assign(l.nodes, k.nodes), O.push(k.root.id));
      }
      const I = Xn(b.placement);
      if (!O.length)
        try {
          N.bodies.forEach(({ solid: k }, _) => {
            const R = N.bodies.length > 1 ? `${A} ${_ + 1}` : A, B = fe(), U = vt(e, k, R);
            if (!wl(e, U, R)) {
              l.nodes[B] = { id: B, name: R, color: P, transform: { ...I }, kind: "mesh", positions: [...U.display.positions], indices: [...U.display.indices] }, g.push(R), O.push(B);
              return;
            }
            l.nodes[B] = { id: B, name: R, color: P, transform: { ...I }, kind: "exact-body", bodyVersion: 1, ...U, origin: { file: n.split(/[\\/]/).pop().slice(-255), sha256: c, bytes: t.byteLength, body: E + 1, bodies: Math.max(M, E + 1) } }, O.push(B);
          });
        } catch (k) {
          if (k instanceof F && (k.code === "unsupported" || k.code === "invalid-input")) {
            d.push({ label: b.name, type: b.object.type, reason: k.message });
            for (const _ of O)
              delete l.nodes[_];
            return;
          }
          throw k;
        }
      N.sheets && f.push($`${A}: ${N.sheets} open surfaces of its shape are not imported (only closed solids are).`);
    }
    if (l.roots.push(...O), b.hidden && m.push(...O), b.groups.length) {
      const N = b.groups.join("\0");
      p.set(N, [...p.get(N) ?? [], ...O]);
    }
  }), s.progress?.({ phase: "body", done: M, total: M }), !l.roots.length)
    throw new F("unsupported", a.leftOut.length || d.length ? $`The FreeCAD file holds nothing CrispCAD can import as a solid: ${d.slice(0, 4).map((b) => `${b.label} (${b.reason})`).join("; ")}.` : $("The FreeCAD file holds no solid."));
  if (p.size || m.length) {
    const b = [], E = /* @__PURE__ */ new Map();
    for (const [A, P] of p) {
      const C = A.split("\0");
      let O;
      C.forEach((z, N) => {
        const I = C.slice(0, N + 1).join("\0");
        let k = E.get(I);
        k || (k = fe(), E.set(I, k), b.push({ id: k, name: z.slice(0, 160) || $("FreeCAD part"), members: [], ...O ? { parent: O } : {} })), O = k;
      }), b.find((z) => z.id === O).members.push(...P);
    }
    l.assembly = { version: 1, ...b.length ? { groups: b } : {}, ...m.length ? { suppressed: m } : {} };
  }
  const x = u.filter((b) => b.outcome === "replayed").length, w = u.filter((b) => b.outcome === "tool" || b.outcome === "change").length, S = u.length - x - w;
  f.unshift($`Read ${n} (FreeCAD ${i.programVersion || "?"}): ${l.roots.length} bodies, ${a.parameters.length} parameters.`), u.length && f.push($`PartDesign steps: ${x} replayed as CrispCAD features and matching FreeCAD's stored shapes, ${w} added as FreeCAD's shapes for the step, ${S} taken from the stored shapes or not kept.`);
  for (const b of u) {
    const E = b.difference ? $` (volume ${b.difference.volume.toExponential(1)}, box ${tt(b.difference.box)} mm, difference ${Number.isNaN(b.difference.mismatch) ? "–" : tt(b.difference.mismatch)} mm³)` : "";
    f.push(b.outcome === "replayed" ? b.reason ? $`  ${b.body} › ${b.feature}: replayed (${b.reason})${E}.` : $`  ${b.body} › ${b.feature}: replayed${E}.` : b.outcome === "tool" ? $`  ${b.body} › ${b.feature}: FreeCAD's tool shape for this step, as an exact body, joined or cut by a CrispCAD Boolean (${b.reason ?? ""})${E}.` : b.outcome === "change" ? $`  ${b.body} › ${b.feature}: the change FreeCAD made in this step, as exact bodies joined or cut by CrispCAD Booleans (${b.reason ?? ""})${E}.` : b.outcome === "superseded" ? $`  ${b.body} › ${b.feature}: replayed, but not kept: a later step uses FreeCAD's whole shape.` : $`  ${b.body} › ${b.feature}: stored shape used: ${b.reason ?? ""}${E}.`);
  }
  for (const b of a.parameters)
    f.push($`Parameter ${b.name} = ${tt(b.value)}${b.unit === "scalar" ? "" : " " + b.unit} (from ${b.source}).`);
  for (const b of a.notes)
    f.push(b);
  const T = /* @__PURE__ */ new Map();
  for (const b of d)
    T.set(b.reason, [...T.get(b.reason) ?? [], b.label]);
  for (const [b, E] of T)
    f.push(E.length <= 4 ? $`Not imported: ${E.join(", ")} (${b}).` : $`Not imported: ${E.length} objects (${b}): ${E.slice(0, 6).join(", ")} …`);
  return a.construction && f.push($`${a.construction} construction objects, sketches and features inside bodies are part of the bodies above, not bodies of their own.`), g.length && f.push($`Imported as meshes, not exact bodies (their exact shape does not read back the same once stored, so exact work on them would not be exact): ${g.slice(0, 8).join(", ")}${g.length > 8 ? " …" : ""}.`), i.hasGui || f.push($("The file was saved without its view settings (GuiDocument.xml), so it has no colours.")), { fragment: l, report: f, steps: u, bodies: l.roots.length, features: h };
}
function Ep(e, t, n, o, s, r, i, a) {
  const c = t.primitive, l = {}, f = (p, g) => {
    const y = fe();
    if (p.kind === "boolean") {
      const x = p.operands.map((w, S) => f(w, p.labels[S]).id);
      return l[y] = { id: y, name: g, color: o, transform: Xn(p.placement), kind: "boolean", operation: p.operation, inputs: x };
    }
    const v = p.kind === "box" ? [p.size[0] / 2, p.size[1] / 2, p.size[2] / 2] : p.kind === "cylinder" ? [0, 0, p.height / 2] : [0, 0, 0], M = p.kind === "box" ? { kind: "box", size: [...p.size] } : p.kind === "cylinder" ? { kind: "cylinder", radius: p.radius, height: p.height, segments: 64 } : { kind: "sphere", radius: p.radius, segments: 64 };
    return l[y] = { id: y, name: g, color: o, transform: Xn(ho(p.placement, { position: v, rotation: [0, 0, 0, 1] })), ...M };
  }, u = f(c, n), h = (p) => [...p.unbound, ...p.kind === "boolean" ? p.operands.flatMap(h) : []], d = (p, g, y) => a.push({ body: n, feature: t.object.label, type: t.object.type, outcome: p, ...g ? { reason: g } : {}, ...y ? { difference: y } : {} }), m = c.kind === "boolean" ? $("Boolean") : c.kind;
  try {
    const p = r.lower({ ...i, nodes: l, roots: [u.id], sketches: {} }, u.id, !1), g = Vt(e, p, s), y = { volume: g.volume, box: g.box, mismatch: g.mismatch };
    if (!g.same) {
      d("stored", $`the ${m} differs from the stored shape`, y);
      return;
    }
    const v = h(c);
    d("replayed", v.length ? $`expressions kept as values: ${v.join("; ")}` : void 0, y);
    const M = { ...u, transform: Xn(ho(t.placement, c.kind === "boolean" ? c.placement : ho(c.placement, { position: c.kind === "box" ? [c.size[0] / 2, c.size[1] / 2, c.size[2] / 2] : c.kind === "cylinder" ? [0, 0, c.height / 2] : [0, 0, 0], rotation: [0, 0, 0, 1] }))) };
    return { root: M, nodes: { ...l, [u.id]: M } };
  } catch (p) {
    if (Re(p))
      throw p;
    d("stored", $`the kernel could not build the ${m}: ${ws(p)}`);
    return;
  }
}
function Sp(e, t, n, o, s, r, i, a, c) {
  const l = t.steps, f = [], u = { nodes: {}, sketches: {}, bindings: [], features: [], unbound: [] }, h = () => ({ ...c, nodes: { ...u.nodes }, sketches: { ...u.sketches }, roots: u.current ? [u.current] : [], ...c.parametric ? { parametric: { ...c.parametric, bindings: [...c.parametric.bindings, ...u.bindings] } } : {} }), d = (x) => {
    const w = r(x);
    return typeof w == "string" ? w : w.bodies.length !== 1 ? w.bodies.length ? $`its stored shape holds ${w.bodies.length} solids` : $("its stored shape holds no solid") : w.bodies[0].solid;
  }, m = (x, w, S) => {
    const T = d(x.shape);
    if (f.push({ body: n, feature: x.object.label, type: x.object.type, outcome: "stored", reason: w, ...S ? { difference: S } : {} }), typeof T == "string")
      return !1;
    const b = fe(), E = vt(e, T, x.object.label);
    return wl(e, E, x.object.label) ? (u.nodes = {}, u.sketches = {}, u.bindings = [], u.features = [], u.ends = [], u.nodes[b] = { id: b, name: `${x.object.label}`, color: o, transform: Ge(), kind: "exact-body", bodyVersion: 1, ...E }, u.current = b, !0) : (f[f.length - 1] = { ...f[f.length - 1], reason: $`${w}; its stored shape does not read back exactly, so the body is FreeCAD's result` }, !1);
  }, p = (x, w, S, T) => {
    if (!u.current && w.operation === "subtract")
      return { ok: !1, reason: T };
    const b = d(w.shape);
    if (typeof b == "string")
      return { ok: !1, reason: T };
    const E = fe(), A = { ...u.nodes };
    A[E] = { id: E, name: $`${x.object.label} (FreeCAD shape)`, color: o, transform: Ge(), kind: "exact-body", bodyVersion: 1, ...vt(e, b, x.object.label) };
    let P = E;
    if (u.current) {
      const O = fe();
      A[O] = { id: O, name: x.object.label, color: o, transform: Ge(), kind: "boolean", operation: w.operation, inputs: [u.current, E] }, P = O;
    }
    const C = { nodes: u.nodes, current: u.current };
    try {
      Object.assign(u, { nodes: A, current: P });
      let O;
      try {
        O = s.lower(h(), P, !1);
      } finally {
        Object.assign(u, C);
      }
      const z = Vt(e, O, S), N = { volume: z.volume, box: z.box, mismatch: z.mismatch };
      return z.same ? { ok: !0, state: { ...u, nodes: A, current: P }, difference: N, reason: T } : { ok: !1, reason: T, difference: N };
    } catch (O) {
      if (Re(O))
        throw O;
      return { ok: !1, reason: T };
    }
  }, g = (x, w, S) => {
    if (!u.current)
      return { ok: !1, reason: S };
    let T;
    try {
      T = s.lower(h(), u.current, !1);
    } catch (N) {
      if (Re(N))
        throw N;
      return { ok: !1, reason: S };
    }
    const b = (N) => {
      const I = e.volume(w);
      return e.solidCount(N) ? e.components(N).filter((k) => e.volume(k) > 1e-9 * Math.max(I, 1)) : [];
    };
    let E, A;
    try {
      E = b(e.subtract(w, T)), A = b(e.subtract(T, w));
    } catch (N) {
      if (Re(N))
        throw N;
      return { ok: !1, reason: S };
    }
    if (!E.length && !A.length || E.length + A.length > 64)
      return { ok: !1, reason: S };
    const P = { ...u.nodes }, C = (N, I) => {
      const k = fe();
      return P[k] = { id: k, name: I, color: o, transform: Ge(), kind: "exact-body", bodyVersion: 1, ...vt(e, N, I) }, k;
    };
    let O = u.current;
    try {
      if (A.length) {
        const N = A.map((k, _) => C(k, $`${x.object.label}: removed ${_ + 1}`)), I = fe();
        P[I] = { id: I, name: x.object.label, color: o, transform: Ge(), kind: "boolean", operation: "subtract", inputs: [O, ...N] }, O = I;
      }
      if (E.length) {
        const N = E.map((k, _) => C(k, $`${x.object.label}: added ${_ + 1}`)), I = fe();
        P[I] = { id: I, name: x.object.label, color: o, transform: Ge(), kind: "boolean", operation: "union", inputs: [O, ...N] }, O = I;
      }
    } catch (N) {
      if (N instanceof F && !Re(N))
        return { ok: !1, reason: S };
      throw N;
    }
    const z = { nodes: u.nodes, current: u.current };
    try {
      Object.assign(u, { nodes: P, current: O });
      let N;
      try {
        N = s.lower(h(), O, !1);
      } finally {
        Object.assign(u, z);
      }
      const I = Vt(e, N, w), k = { volume: I.volume, box: I.box, mismatch: I.mismatch };
      return I.same ? { ok: !0, state: { ...u, nodes: P, current: O }, difference: k, reason: S } : { ok: !1, reason: S, difference: k };
    } catch (N) {
      if (Re(N))
        throw N;
      return { ok: !1, reason: S };
    }
  };
  let y = !0;
  for (const x of l) {
    const w = d(x.shape);
    if (typeof w == "string") {
      f.push({ body: n, feature: x.object.label, type: x.object.type, outcome: "stored", reason: w }), y = !1;
      break;
    }
    let S;
    x.kind === "other" ? S = { ok: !1, reason: $`CrispCAD does not replay ${x.object.type.replace(/^PartDesign::/, "")} features yet` } : "problem" in x && x.problem ? S = { ok: !1, reason: x.problem } : S = x.kind === "fillet" || x.kind === "chamfer" ? Ap(e, x, u, h, s, w, o, i) : Tp(e, x, u, h, s, w, o);
    let T = "replayed";
    const b = "tool" in x ? x.tool : void 0;
    if (!S.ok && b) {
      const E = p(x, b, w, S.reason);
      E.ok && (S = E, T = "tool");
    }
    if (!S.ok && u.current) {
      const E = g(x, w, S.reason);
      E.ok && (S = E, T = "change");
    }
    if (S.ok)
      Object.assign(u, S.state), f.push({ body: n, feature: x.object.label, type: x.object.type, outcome: T, difference: S.difference, ...T !== "replayed" && S.reason ? { reason: S.reason } : {} });
    else if (!m(x, S.reason, S.difference)) {
      y = !1;
      break;
    }
  }
  const v = y ? f.map((x) => x.outcome).lastIndexOf("stored") : f.length, M = f.map((x, w) => w < v && x.outcome !== "stored" ? { ...x, outcome: "superseded" } : x);
  return a.push(...M), y && M.some((x) => x.outcome === "replayed" || x.outcome === "tool" || x.outcome === "change") ? u : void 0;
}
const ws = (e) => e instanceof Error ? e.message : String(e);
function Tp(e, t, n, o, s, r, i) {
  if ("problem" in t.loops)
    return { ok: !1, reason: t.loops.problem };
  if (t.kind === "pocket" && !n.current)
    return { ok: !1, reason: $("a pocket without a body before it") };
  const a = e.bbox(r), c = 2 * Math.hypot(a.max[0] - a.min[0], a.max[1] - a.min[1], a.max[2] - a.min[2]) + 10, l = Mp(t, c);
  if (!l.length)
    return { ok: !1, reason: $`CrispCAD does not replay a ${t.kind} of type ${t.type} (up to a face or shape)` };
  const f = tc(t.plane.rotation, [0, 0, 1]), u = [t.length, t.length2].filter((g) => g.unbound).map((g) => g.unbound), h = (g, y) => g[0] * y[0] + g[1] * y[1] + g[2] * y[2], d = h(f, t.plane.position), m = t.attachedTo ? (n.ends ?? []).find((g) => g.feature === t.attachedTo && Math.abs(Math.abs(h(g.normal, f)) - 1) < 1e-9 && Math.abs(h(g.normal, t.plane.position) - g.value) < 1e-6 * Math.max(1, Math.abs(g.value))) : void 0;
  let p;
  for (const g of l) {
    const y = Ut(g.from), v = Ut(g.to) - y, M = t.plane.position.map((I, k) => I + f[k] * y), x = { ...Xn(t.plane), position: M }, w = Ws(xp(g.to, g.from)), S = Ws(g.from), T = Bu(t.loops.loops), b = {}, E = { ...n.nodes }, A = [], P = [];
    T.forEach((I, k) => {
      const _ = fe(), R = fe();
      b[_] = { version: 1, id: _, name: (t.sketch?.label ?? $("Sketch")) + (T.length > 1 ? ` ${k + 1}` : ""), plane: "XY", profile: vp(I) }, E[R] = { id: R, name: t.object.label + (T.length > 1 ? ` ${k + 1}` : ""), color: i, transform: { ...x, position: [...M] }, kind: "extrusion", featureVersion: 1, sketchId: _, distance: w ?? v, symmetric: !1 }, (S || m) && ["positionX", "positionY", "positionZ"].forEach((B, U) => {
        const ne = [`${tt(t.plane.position[U])} mm`];
        S && Math.abs(f[U]) > 1e-12 ? ne.push(`${tt(f[U])} * (${S})`) : Math.abs(f[U] * y) > 1e-12 && ne.push(`${tt(f[U] * y)} mm`), m && Math.abs(m.normal[U]) > 1e-12 && ne.push(`${tt(m.normal[U])} * ((${m.expression}) - ${tt(m.value)} mm)`), ne.length > 1 && A.push({ nodeId: R, property: B, expression: ne.join(" + ") });
      }), P.push(R);
    });
    let C = P[0];
    if (n.current || P.length > 1) {
      const I = fe();
      E[I] = { id: I, name: t.object.label, color: i, transform: Ge(), kind: "boolean", operation: t.kind === "pad" || !n.current ? "union" : "subtract", inputs: n.current ? [n.current, ...P] : P }, C = I;
    }
    const O = m ? `(${m.expression})${h(m.normal, f) < 0 ? " * -1" : ""}` : void 0, z = [...n.ends ?? []];
    for (const I of [g.from, g.to]) {
      const k = Ws(I);
      !k && !O || z.push({ feature: t.object.name, normal: f, value: d + Ut(I), expression: `${O ?? `${tt(d)} mm`} + ${k ?? `${tt(Ut(I))} mm`}` });
    }
    const N = { ...n, nodes: E, sketches: { ...n.sketches, ...b }, bindings: [...n.bindings, ...A], current: C, unbound: [...n.unbound, ...u], ends: z };
    try {
      const I = { nodes: n.nodes, sketches: n.sketches, bindings: n.bindings, current: n.current };
      Object.assign(n, { nodes: N.nodes, sketches: N.sketches, bindings: N.bindings, current: N.current });
      let k;
      try {
        k = s.lower(o(), C, !1);
      } finally {
        Object.assign(n, I);
      }
      const _ = Vt(e, k, r), R = { volume: _.volume, box: _.box, mismatch: _.mismatch };
      if (_.same)
        return { ok: !0, state: N, difference: R };
      p = { ok: !1, reason: $`the replayed ${t.kind} differs from the stored shape (tried: ${l.map((B) => B.label).join(", ")})`, difference: p && !p.ok && p.difference && p.difference.volume < R.volume ? p.difference : R };
    } catch (I) {
      if (Re(I))
        throw I;
      p = { ok: !1, reason: $`the kernel could not build the replayed ${t.kind}: ${ws(I)}` };
    }
  }
  return p;
}
function Ap(e, t, n, o, s, r, i, a) {
  if (!n.current)
    return { ok: !1, reason: $`a ${t.kind} without a body before it` };
  if (t.kind === "chamfer" && t.chamferType !== void 0 && !/^(0|Equal distance)$/i.test(t.chamferType))
    return { ok: !1, reason: $`CrispCAD replays chamfers of equal distances only (this one: ${t.chamferType})` };
  if (!(t.size.value > 0))
    return { ok: !1, reason: $`its size is ${tt(t.size.value)} mm` };
  const c = t.size.unbound ? [t.size.unbound] : [];
  let l;
  if (t.allEdges)
    l = "all";
  else {
    if (!t.edges.length)
      return { ok: !1, reason: $("it names no edges") };
    const m = t.baseShape ? a(t.baseShape) : void 0;
    if (!m)
      return { ok: !1, reason: $("the shape of the feature it rounds is not stored") };
    let p;
    try {
      p = wu(m);
    } catch (w) {
      if (w instanceof xu)
        return { ok: !1, reason: w.message };
      throw w;
    }
    let g, y;
    try {
      g = s.lower(o(), n.current, !0), y = e.topology(g);
    } catch (w) {
      if (Re(w))
        throw w;
      return { ok: !1, reason: $`the kernel could not build the body before it: ${ws(w)}` };
    }
    const v = e.bbox(g), M = Math.max(1, ...[0, 1, 2].map((w) => Math.max(Math.abs(v.min[w]), Math.abs(v.max[w])))), x = [];
    for (const w of t.edges) {
      const S = /^Edge(\d+)$/.exec(w);
      if (!S)
        return { ok: !1, reason: $`it names ${w}, not an edge` };
      const T = p.edges[Number(S[1]) - 1];
      if (!T)
        return { ok: !1, reason: $`${w} does not exist on the stored shape of the feature before it` };
      const b = $p(y, T, M);
      if (typeof b == "string")
        return { ok: !1, reason: b };
      const E = Vr(y, b);
      if (!E.reference)
        return { ok: !1, reason: E.reason === "seam" ? $`${w} is a seam` : $`${w} lies on a face without a stable name (a rounding made before it)` };
      x.push(E.reference);
    }
    l = { references: x };
  }
  const f = fe(), u = { id: f, name: t.object.label, color: i, transform: Ge(), kind: "exact-feature", featureVersion: 1, source: n.current, operation: t.kind, size: t.size.expression ?? t.size.value, edges: l }, h = { ...n, nodes: { ...n.nodes, [f]: u }, current: f, features: [...n.features, f], unbound: [...n.unbound, ...c] }, d = { nodes: n.nodes, current: n.current };
  try {
    Object.assign(n, { nodes: h.nodes, current: f });
    let m;
    try {
      m = s.lower(o(), f, !1);
    } finally {
      Object.assign(n, d);
    }
    const p = Vt(e, m, r), g = { volume: p.volume, box: p.box, mismatch: p.mismatch };
    return p.same ? { ok: !0, state: h, difference: g } : { ok: !1, reason: $`the replayed ${t.kind} differs from the stored shape`, difference: g };
  } catch (m) {
    if (Re(m))
      throw m;
    return { ok: !1, reason: $`the kernel could not build the replayed ${t.kind}: ${ws(m)}` };
  }
}
const kr = 1500, Ip = 6e4, Na = 48, at = 0.2, Np = "#ccccd0", pe = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], ce = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], Ht = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], ze = (e, t) => [e[0] * t, e[1] * t, e[2] * t], lt = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], je = (e) => Math.hypot(e[0], e[1], e[2]), bt = (e) => {
  const t = je(e);
  return [e[0] / t, e[1] / t, e[2] / t];
}, ue = (e) => String(Number(e.toPrecision(6)) + 0), xs = (e) => `${ue(e)} mm`, ka = (e) => Math.abs(e) < 1e-12 ? "0" : e.toExponential(1), Pa = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "", kp = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null;
function Ml(e) {
  const t = bt(e);
  for (const n of t)
    if (Math.abs(n) > 1e-9)
      return n < 0 ? ze(t, -1) : t;
  return t;
}
const At = (e, t, n = 1e-6) => je(lt(e, t)) <= n;
function to(e) {
  const t = Math.abs(e[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  return bt(lt(e, t));
}
function vl(e, t, n, o) {
  const s = [t[0], n[0], o[0], t[1], n[1], o[1], t[2], n[2], o[2]];
  return { position: [...e], rotation: zr(s), scale: [1, 1, 1] };
}
function ko(e, t, n, o, s, r) {
  const i = [[o[0], s[0], r[0]], [o[1], s[1], r[1]], [o[2], s[2], r[2]]], a = i[0][0] + i[1][1] + i[2][2], c = Math.acos(Math.max(-1, Math.min(1, (a - 1) / 2)));
  let l = t;
  if (c > 1e-12) {
    let f = [i[2][1] - i[1][2], i[0][2] - i[2][0], i[1][0] - i[0][1]];
    if (je(f) < 1e-9) {
      const u = [[i[0][0] + 1, i[0][1], i[0][2]], [i[1][0], i[1][1] + 1, i[1][2]], [i[2][0], i[2][1], i[2][2] + 1]], h = [0, 1, 2].map((d) => [u[0][d], u[1][d], u[2][d]]);
      f = h.reduce((d, m) => je(m) > je(d) ? m : d, h[0]);
    }
    l = e.rotate(t, bt(f), c * 180 / Math.PI, [0, 0, 0]);
  }
  return je(n) > 0 ? e.translate(l, n) : l;
}
function _s(e) {
  if (e.curve === "line")
    return e.points.length >= 2;
  if (e.curve !== "bspline" || e.points.length < 2)
    return !1;
  const t = e.points[0], n = e.points[e.points.length - 1], o = ce(n, t), s = je(o);
  if (s < 1e-12)
    return !1;
  const r = ze(o, 1 / s);
  return e.points.every((i) => je(Gt(i, t, r)) <= 1e-7 * Math.max(1, s));
}
function Mo(e, t) {
  const n = e.topology(t), o = n.faces.map(() => []);
  for (const i of n.edges)
    for (const a of i.faces)
      o[a]?.push(i.index);
  const s = e.bbox(t), r = Math.max(1, ...[0, 1, 2].map((i) => s.max[i] - s.min[i]));
  return { topology: n, faceEdges: o, span: r, tol: 1e-6 * r + 1e-7 };
}
const $l = (e, t) => e.faceEdges[t].flatMap((n) => e.topology.edges[n].points);
function Pr(e, t, n, o) {
  let s = 1 / 0, r = -1 / 0;
  for (const i of $l(e, t)) {
    const a = pe(ce(i, n), o);
    s = Math.min(s, a), r = Math.max(r, a);
  }
  return [s, r];
}
const Gt = (e, t, n) => {
  const o = ce(e, t);
  return ce(o, ze(n, pe(o, n)));
};
function El(e) {
  if (!e.axis)
    return !1;
  const t = e.axis.origin, n = bt(e.axis.direction);
  return pe(e.normal, Gt(e.point, t, n)) < 0;
}
function Pp(e, t, n) {
  const o = to(n), s = lt(n, o), r = e.map((a) => {
    const c = Gt(a, t, n);
    return je(c) < 1e-12 ? NaN : Math.atan2(pe(c, s), pe(c, o));
  }).filter((a) => !Number.isNaN(a)).sort((a, c) => a - c);
  if (r.length < 3)
    return !1;
  let i = r[0] + 2 * Math.PI - r[r.length - 1];
  for (let a = 1; a < r.length; a++)
    i = Math.max(i, r[a] - r[a - 1]);
  return i < 40 * Math.PI / 180;
}
function _p(e, t, n, o) {
  for (const s of e.faceEdges[t]) {
    const r = e.topology.edges[s];
    if (r.curve === "circle" && r.center && r.radius !== void 0 && Math.abs(pe(ce(r.center, n.origin), n.dir) - o) <= e.tol * 10)
      return r.radius;
  }
}
function Sl(e) {
  const { topology: t, tol: n } = e, o = t.faces, s = [], r = (c) => {
    const l = Ml(c.axis.direction), f = c.axis.origin;
    return { dir: l, o: f, found: s.find((u) => At(u.dir, l, 1e-6) && je(Gt(f, u.origin, u.dir)) <= n * 100) };
  }, i = [];
  for (const c of o) {
    if (c.surface !== "cylinder" && c.surface !== "cone" || !c.axis)
      continue;
    if (c.surface === "cone" && je(Gt(c.point, c.axis.origin, bt(c.axis.direction))) <= n * 10) {
      i.push(c);
      continue;
    }
    if (!El(c))
      continue;
    const { dir: l, o: f, found: u } = r(c);
    u ? u.faces.push(c.index) : s.push({ origin: ce(f, ze(l, pe(f, l))), dir: l, faces: [c.index] });
  }
  for (const c of i) {
    const l = r(c).found;
    l && e.faceEdges[c.index].some((f) => t.edges[f].faces.some((u) => l.faces.includes(u))) && l.faces.push(c.index);
  }
  const a = [];
  for (const c of s) {
    const l = [];
    for (const h of c.faces) {
      const d = o[h];
      let [m, p] = Pr(e, h, c.origin, c.dir);
      if (d.surface === "cone" && p - m <= n * 10) {
        const x = m, w = _p(e, h, c, x), S = je(Gt(d.normal, [0, 0, 0], c.dir)), T = Math.abs(pe(d.normal, c.dir));
        if (w !== void 0 && T > 1e-9) {
          const b = pe(ce(d.point, c.origin), c.dir), E = x + Math.sign(b - x || 1) * w * S / T;
          m = Math.min(x, E), p = Math.max(x, E);
        }
      }
      const g = (x) => {
        for (const w of e.faceEdges[h]) {
          const S = t.edges[w];
          if (S.curve === "circle" && S.center && S.radius !== void 0 && Math.abs(pe(ce(S.center, c.origin), c.dir) - x) <= n * 10)
            return S.radius;
        }
        return d.surface === "cylinder" ? d.radius : 0;
      }, y = d.surface === "cylinder" ? d.radius : g(m), v = d.surface === "cylinder" ? d.radius : g(p), M = l.find((x) => x.kind === d.surface && Math.abs(x.s0 - m) <= n * 10 && Math.abs(x.s1 - p) <= n * 10 && Math.abs(x.r0 - y) <= n * 10 && Math.abs(x.r1 - v) <= n * 10);
      M ? M.faces.push(h) : l.push({ kind: d.surface, faces: [h], s0: m, s1: p, r0: y, r1: v });
    }
    const f = l.filter((h) => Pp(h.faces.flatMap((d) => $l(e, d)), c.origin, c.dir));
    f.sort((h, d) => h.s0 - d.s0);
    const u = [];
    for (const h of f) {
      const d = u[u.length - 1];
      d && Math.abs(d[d.length - 1].s1 - h.s0) <= n * 10 ? d.push(h) : u.push([h]);
    }
    for (const h of u) {
      const d = h[0], m = h[h.length - 1], p = (I, k, _) => {
        if (I.kind === "cone" && _ <= n * 10)
          return "tip";
        for (const R of I.faces)
          for (const B of e.faceEdges[R]) {
            const U = t.edges[B];
            if (!(U.curve !== "circle" || !U.center || Math.abs(pe(ce(U.center, c.origin), c.dir) - k) > n * 10))
              for (const ne of U.faces) {
                if (I.faces.includes(ne))
                  continue;
                const ee = o[ne];
                if (ee.surface === "plane" && At(ee.normal, c.dir, 1e-6) && e.faceEdges[ne].every((H) => {
                  const se = t.edges[H];
                  return se.curve === "circle" && se.center && je(Gt(se.center, c.origin, c.dir)) <= n * 10 && Math.abs(pe(ce(se.center, c.origin), c.dir) - k) <= n * 10;
                }))
                  return "floor";
              }
          }
        return "open";
      }, g = p(d, d.s0, d.r0), y = p(m, m.s1, m.r1);
      if (g !== "open" && y !== "open")
        continue;
      const v = g === "open" && (y !== "open" ? !0 : d.r0 > m.r1 + n * 10), M = v ? c.dir : ze(c.dir, -1), x = v ? d.s0 : m.s1, w = Ht(c.origin, ze(c.dir, x)), T = (v ? h : [...h].reverse()).map((I) => v ? { kind: I.kind, from: I.s0 - x, to: I.s1 - x, r0: I.r0, r1: I.r1 } : { kind: I.kind, from: x - I.s1, to: x - I.s0, r0: I.r1, r1: I.r0 }), b = g === "open" && y === "open", E = m.s1 - d.s0, A = g === "tip" || y === "tip", P = [];
      let C = T;
      const O = (I, k, _) => !!k && I.kind === "cone" && k.kind === "cylinder" && Math.abs((_ === "in" ? I.r0 - I.r1 : I.r1 - I.r0) - (I.to - I.from)) <= n * 100 && Math.abs((_ === "in" ? I.r1 : I.r0) - k.r0) <= n * 100 && I.to - I.from > n * 100;
      O(C[0], C[1], "in") && (P.push({ at: "mouth", size: C[0].to - C[0].from }), C = C.slice(1));
      const z = C[C.length - 1];
      b && C.length > 1 && O(z, C[C.length - 2], "out") && (P.push({ at: "end", size: z.to - z.from }), C = C.slice(0, -1));
      const N = !A && C.length > 0 && C.every((I) => I.kind === "cylinder") && C.every((I, k) => k === 0 || I.r0 < C[k - 1].r0 - n * 10);
      a.push({ faces: h.flatMap((I) => I.faces), mouth: w, dir: M, segments: T, through: b, length: E, tip: A, plain: N, core: C, rims: P });
    }
  }
  return a;
}
function di(e, t) {
  const n = to(t.dir), o = lt(t.dir, n), s = t.segments.map((r) => {
    const i = r.to - r.from, a = r.kind === "cylinder" ? e.cylinder(r.r0, i) : e.cone(Math.max(r.r0, 0), Math.max(r.r1, 0), i);
    return ko(e, a, Ht(t.mouth, ze(t.dir, (r.from + r.to) / 2)), n, o, t.dir);
  });
  return s.length > 1 ? e.union(s[0], ...s.slice(1)) : s[0];
}
function Tl(e) {
  return e.core.map((t, n) => ({ radius: t.r0, length: at + (e.through && n === e.core.length - 1 ? e.length + at : t.to) }));
}
function Al(e, t) {
  const n = to(t.dir), o = lt(t.dir, n), s = Tl(t).map((r) => ko(e, e.cylinder(r.radius, r.length), Ht(t.mouth, ze(t.dir, r.length / 2 - at)), n, o, t.dir));
  return s.length > 1 ? e.union(s[0], ...s.slice(1)) : s[0];
}
function mi(e, t) {
  const n = to(t.dir), o = lt(t.dir, n), s = di(e, t), r = t.segments[0].r0, i = ko(e, e.cylinder(r, at), Ht(t.mouth, ze(t.dir, -at / 2)), n, o, t.dir);
  let a = e.union(s, i);
  if (t.through) {
    const c = t.segments[t.segments.length - 1];
    a = e.union(a, ko(e, e.cylinder(c.r1, at), Ht(t.mouth, ze(t.dir, t.length + at / 2)), n, o, t.dir));
  }
  return a;
}
const Cp = (e) => `${e.through ? "T" : "B"}|${e.tip ? "P" : ""}|${e.segments.map((t) => `${t.kind[1]}${t.r0.toFixed(4)}/${t.r1.toFixed(4)}@${t.from.toFixed(4)}-${t.to.toFixed(4)}`).join(";")}${e.through ? `|${e.length.toFixed(4)}` : ""}`;
function _a(e, t, n) {
  const { topology: o } = e, s = e.faceEdges[t].map((a) => o.edges[a]).filter((a) => _s(a) && At(bt(ce(a.points[a.points.length - 1], a.points[0])), n, 1e-6)), r = /* @__PURE__ */ new Set();
  for (const a of s)
    for (const c of a.faces)
      c !== t && r.add(c);
  const i = [...r];
  if (i.length === 2 && i.every((a) => o.faces[a].surface === "plane"))
    return [i[0], i[1]];
}
function Ca(e, t, n, o, s) {
  const r = lt(t, o);
  if (je(r) < 1e-9)
    return;
  const i = pe(t, ce(e, s)), a = pe(o, ce(n, s)), c = pe(t, o), l = 1 - c * c, f = (i - c * a) / l, u = (a - c * i) / l;
  return Ht(s, Ht(ze(t, f), ze(o, u)));
}
function Op(e, t) {
  const n = e.topology.faces[t], o = e.tol * 10;
  if (n.surface === "cylinder" && n.axis && n.radius) {
    const s = bt(n.axis.direction), r = n.axis.origin, i = n.radius, a = _a(e, t, s);
    if (!a)
      return;
    const [c, l] = a.map((x) => e.topology.faces[x]), f = pe(ce(r, c.point), c.normal), u = pe(ce(r, l.point), l.normal);
    if (Math.abs(Math.abs(f) - i) > o || Math.abs(Math.abs(u) - i) > o || !At(lt(c.normal, l.normal), s, 1e-4) && je(lt(c.normal, l.normal)) > 1e-9)
      return;
    const h = Ca(c.point, c.normal, l.point, l.normal, r);
    if (!h)
      return;
    const d = ce(r, ze(c.normal, f)), m = ce(r, ze(l.normal, u));
    if (je(Gt(h, r, s)) < 1e-9)
      return;
    const p = Ht(r, ze(bt(Gt(h, r, s)), i)), [g, y] = Pr(e, t, r, s), v = (x) => ce(x, ze(s, pe(ce(x, r), s))), M = v(h);
    return { kind: "fillet", face: t, size: i, corner: M, dir: s, s0: g, s1: y, convex: !El(n), points: [M, v(d), v(m)], arcMiddle: v(p) };
  }
  if (n.surface === "plane") {
    const s = e.faceEdges[t].map((b) => e.topology.edges[b]).filter(_s);
    if (s.length !== 4)
      return;
    const r = [...s].sort((b, E) => E.length - b.length), i = bt(ce(r[0].points[r[0].points.length - 1], r[0].points[0])), a = _a(e, t, i);
    if (!a)
      return;
    const [c, l] = a.map((b) => e.topology.faces[b]);
    if (At(c.normal, n.normal, 1e-6) || At(l.normal, n.normal, 1e-6))
      return;
    const f = r[0].points[0], u = Ca(c.point, c.normal, l.point, l.normal, f);
    if (!u)
      return;
    const h = (b) => {
      const E = s.find((A) => A.faces.includes(b) && At(bt(ce(A.points[A.points.length - 1], A.points[0])), i, 1e-6));
      return E ? E.points[0] : void 0;
    }, d = h(a[0]), m = h(a[1]);
    if (!d || !m)
      return;
    const p = (b) => ce(b, ze(i, pe(ce(b, f), i))), g = p(u), y = p(d), v = p(m), M = je(ce(y, g)), x = je(ce(v, g)), w = pe(n.normal, ce(g, y)) > 0, [S, T] = Pr(e, t, f, i);
    return { kind: "chamfer", face: t, size: Math.min(M, x), ...Math.abs(M - x) > o ? { size2: Math.max(M, x) } : {}, corner: g, dir: i, s0: S, s1: T, convex: w, points: [g, y, v] };
  }
}
function Oa(e, t) {
  const n = t.points[0], o = t.dir, s = pe(lt(ce(t.points[1], n), ce(t.points[2], n)), o), [r, i] = s >= 0 ? [t.points[1], t.points[2]] : [t.points[2], t.points[1]], a = bt(ce(r, n)), c = bt(lt(o, a)), l = (m) => [pe(ce(m, n), a), pe(ce(m, n), c)], f = l(r), u = l(i), h = t.arcMiddle ? [{ kind: "line", to: f }, { kind: "arc", via: l(t.arcMiddle), to: u }, { kind: "line", to: [0, 0] }] : [{ kind: "line", to: f }, { kind: "line", to: u }, { kind: "line", to: [0, 0] }], d = e.profile.path([0, 0], h);
  return ko(e, e.extrude(d, t.s1 - t.s0), Ht(n, ze(o, t.s0)), a, c, o);
}
const Un = (e, t, n) => Math.hypot(e[0] - t[0], e[1] - t[1]) <= n;
function Ms(e) {
  if (e.kind === "circle")
    return Math.PI * e.radius * e.radius;
  let t = 0;
  const n = e.points.length;
  for (let o = 0; o < n; o++) {
    const s = e.points[o], r = e.points[(o + 1) % n], i = e.bulges[o] ?? 0;
    if (t += (s[0] * r[1] - r[0] * s[1]) / 2, i) {
      const a = Math.hypot(r[0] - s[0], r[1] - s[1]), c = 4 * Math.atan(Math.abs(i)), l = a / (2 * Math.sin(c / 2));
      t += Math.sign(i) * l * l / 2 * (c - Math.sin(c));
    }
  }
  return t;
}
function pi(e) {
  if (e.kind === "circle")
    return e;
  let t = e.points, n = e.bulges;
  if (Ms(e) < 0) {
    const s = t.length;
    t = [...t].reverse(), n = t.map((r, i) => -(e.bulges[(s - 2 - i + s) % s] ?? 0));
  }
  let o = 0;
  return t.forEach((s, r) => {
    const i = t[o];
    (s[0] < i[0] - 1e-7 || Math.abs(s[0] - i[0]) <= 1e-7 && s[1] < i[1]) && (o = r);
  }), { kind: "outline", points: [...t.slice(o), ...t.slice(0, o)], bulges: [...n.slice(o), ...n.slice(0, o)] };
}
function Uo(e, t, n) {
  return e.kind !== t.kind ? !1 : e.kind === "circle" && t.kind === "circle" ? Un(e.center, t.center, n) && Math.abs(e.radius - t.radius) <= n : e.kind !== "outline" || t.kind !== "outline" || e.points.length !== t.points.length ? !1 : e.points.every((o, s) => Un(o, t.points[s], n) && Math.abs((e.bulges[s] ?? 0) - (t.bulges[s] ?? 0)) <= 1e-6);
}
function Il(e) {
  if (e.kind === "circle")
    return Array.from({ length: 64 }, (o, s) => [e.center[0] + e.radius * Math.cos(s * Math.PI / 32), e.center[1] + e.radius * Math.sin(s * Math.PI / 32)]);
  const t = [], n = e.points.length;
  for (let o = 0; o < n; o++) {
    const s = e.points[o], r = e.points[(o + 1) % n], i = e.bulges[o] ?? 0;
    if (t.push(s), !i)
      continue;
    const a = 4 * Math.atan(i), c = Math.hypot(r[0] - s[0], r[1] - s[1]), l = c / (2 * Math.sin(Math.abs(a) / 2)), f = [(s[0] + r[0]) / 2, (s[1] + r[1]) / 2], u = -(r[1] - s[1]) / c, h = (r[0] - s[0]) / c, d = l * Math.cos(Math.abs(a) / 2) * Math.sign(a), m = [f[0] + u * d, f[1] + h * d], p = Math.atan2(s[1] - m[1], s[0] - m[0]);
    for (let g = 1; g < 16; g++) {
      const y = p + a * g / 16;
      t.push([m[0] + l * Math.cos(y), m[1] + l * Math.sin(y)]);
    }
  }
  return t;
}
function Fp(e, t) {
  let n = !1;
  for (let o = 0, s = t.length - 1; o < t.length; s = o++) {
    const r = t[o], i = t[s];
    r[1] > e[1] != i[1] > e[1] && e[0] < (i[0] - r[0]) * (e[1] - r[1]) / (i[1] - r[1]) + r[0] && (n = !n);
  }
  return n;
}
function Fa(e, t) {
  if (e.kind === "circle")
    return [...e.center];
  const n = Il(pi(e));
  let o = 0, s = -1;
  for (let l = 0; l < n.length; l++) {
    const f = n[l], u = n[(l + 1) % n.length], h = Math.hypot(u[0] - f[0], u[1] - f[1]);
    h > s && (s = h, o = l);
  }
  const r = n[o], i = n[(o + 1) % n.length], a = s, c = Math.max(t * 100, Math.min(a * 0.01, 0.01));
  return [(r[0] + i[0]) / 2 - (i[1] - r[1]) / a * c, (r[1] + i[1]) / 2 + (i[0] - r[0]) / a * c];
}
const _r = (e, t) => t.kind === "circle" ? Math.hypot(e[0] - t.center[0], e[1] - t.center[1]) < t.radius : Fp(e, Il(t)), Ra = (e, t) => t.some((n) => _r(e, n.outer) && !n.inner.some((o) => _r(e, o)));
function Rp(e, t, n, o, s, r, i) {
  const [, a] = e.splitByPlane(t, n, r), c = Mo(e, a), { topology: l } = c, f = (h) => [pe(h, o), pe(h, s)], u = [];
  for (const h of l.faces) {
    if (h.surface !== "plane" || pe(h.normal, n) < 1 - 1e-9 || Math.abs(pe(h.point, n) - r) > i * 10)
      continue;
    const d = [], m = [];
    for (const g of c.faceEdges[h.index]) {
      const y = l.edges[g], v = y.points;
      if (y.curve === "circle" && y.center && y.radius !== void 0) {
        if (y.closed) {
          m.push({ kind: "circle", center: f(y.center), radius: y.radius });
          continue;
        }
        const M = f(y.center), x = f(v[0]), w = f(v[v.length - 1]), S = f(v[Math.floor(v.length / 2)]), T = (C) => Math.atan2(C[1] - M[1], C[0] - M[0]), b = (C) => (C % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), E = b(T(w) - T(x)), P = b(T(S) - T(x)) < E ? E : -(2 * Math.PI - E);
        d.push({ a: x, b: w, bulge: Math.tan(P / 4) });
      } else if (_s(y))
        d.push({ a: f(v[0]), b: f(v[v.length - 1]), bulge: 0 });
      else
        throw new Error($`its section holds a ${y.curve} curve, which an outline cannot hold`);
    }
    const p = /* @__PURE__ */ new Set();
    for (let g = 0; g < d.length; g++) {
      if (p.has(g))
        continue;
      p.add(g);
      const y = [d[g].a], v = [d[g].bulge];
      let M = d[g].b;
      for (let x = 0; x < d.length && !Un(M, y[0], i * 100); x++) {
        let w = -1, S = !1;
        for (let b = 0; b < d.length && w < 0; b++)
          p.has(b) || (Un(d[b].a, M, i * 100) ? w = b : Un(d[b].b, M, i * 100) && (w = b, S = !0));
        if (w < 0)
          throw new Error($("its section does not close"));
        p.add(w);
        const T = d[w];
        y.push(S ? T.b : T.a), v.push(S ? -T.bulge : T.bulge), M = S ? T.a : T.b;
      }
      if (!Un(M, y[0], i * 100))
        throw new Error($("its section does not close"));
      m.push(pi({ kind: "outline", points: y, bulges: v }));
    }
    m.length && (m.sort((g, y) => Math.abs(Ms(y)) - Math.abs(Ms(g))), u.push({ outer: m[0], inner: m.slice(1) }));
  }
  return u;
}
function Da(e, t, n) {
  return e.topology.faces.map((o) => n.has(o.index) ? "wall" : o.surface === "plane" ? At(o.normal, t, 1e-7) ? "cap" : Math.abs(pe(o.normal, t)) < 1e-7 ? "wall" : "blend" : (o.surface === "cylinder" || o.surface === "extrusion") && o.axis && At(o.axis.direction, t, 1e-7) ? "wall" : o.surface === "cylinder" ? "blend" : "other");
}
function Dp(e) {
  const t = [], n = (o) => {
    const s = Ml(o);
    t.some((r) => At(r, s, 1e-7)) || t.push(s);
  };
  for (const o of e.topology.faces)
    o.surface === "plane" && n(o.normal);
  for (const o of e.topology.faces)
    o.surface === "cylinder" && o.axis && n(o.axis.direction);
  return t.slice(0, 24);
}
function za(e, t, n) {
  const o = [];
  return e.topology.faces.forEach((s, r) => {
    if (n[r] === "cap") {
      const i = pe(s.point, t);
      o.some((a) => Math.abs(a - i) <= e.tol * 10) || o.push(i);
    }
  }), o.sort((s, r) => s - r);
}
function zp(e, t) {
  const n = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], o = n.findIndex((i) => At(i, t, 1e-9));
  if (o >= 0) {
    const i = n[(o + 1) % 3];
    return { u: i, v: lt(t, i) };
  }
  let s;
  for (const i of e.topology.faces)
    i.surface === "plane" && Math.abs(pe(i.normal, t)) < 1e-7 && (!s || i.area > s.area) && (s = i);
  const r = s ? bt(lt(s.normal, t)) : to(t);
  return { u: r, v: lt(t, r) };
}
function Lp(e, t) {
  let n = t.slice(0, 36);
  for (let o = 2; e.used.has(n); o++)
    n = `${t.slice(0, 32)}_${o}`;
  return e.used.add(n), n;
}
function Hn(e, t, n) {
  const o = Lp(e, t);
  return e.parameters[o] = { expression: xs(n), unit: "mm" }, o;
}
function Bp(e, t) {
  const n = (o) => {
    if (o.kind === "circle")
      return { kind: "circle", id: fe(), center: [o.center[0], t ? -o.center[1] : o.center[1]], radius: o.radius, segments: 64 };
    const s = o.points.map((a) => [a[0], t ? -a[1] : a[1]]), r = o.bulges.map((a) => t ? -a : a), i = pi({ kind: "outline", points: s, bulges: r });
    return { kind: "outline", id: fe(), points: i.points.map((a) => [a[0], a[1]]), bulges: [...i.bulges] };
  };
  return e.length === 1 ? n(e[0]) : { kind: "region", id: fe(), loops: e.map(n) };
}
function io(e, t, n, o, s, r, i, a = !1) {
  const c = fe(), l = fe(), { d: f, u, v: h } = s, d = Bp(o, a);
  e.sketches[c] = { version: 1, id: c, name: t, plane: "XY", profile: d };
  const m = a ? ze(f, -1) : f, p = a ? ze(h, -1) : h;
  return e.nodes[l] = { id: l, name: t, color: n, transform: vl(ze(f, r), u, p, m), kind: "extrusion", featureVersion: 1, sketchId: c, distance: i, symmetric: !1 }, l;
}
function Kn(e, t, n, o, s) {
  if (s.length === 1)
    return s[0];
  const r = fe();
  return e.nodes[r] = { id: r, name: t, color: n, transform: Ge(), kind: "boolean", operation: o, inputs: s }, r;
}
function Up(e, t, n, o, s, r) {
  const i = fe(), a = fe(), c = to(o.dir), l = lt(o.dir, c);
  return e.sketches[i] = { version: 1, id: i, name: t, plane: "XY", profile: { kind: "circle", id: fe(), radius: s, segments: 64 } }, e.nodes[a] = { id: a, name: t, color: n, transform: vl(ce(o.mouth, ze(o.dir, at)), c, l, o.dir), kind: "extrusion", featureVersion: 1, sketchId: i, distance: r, symmetric: !1 }, a;
}
function bn(e) {
  if (e.kind === "circle")
    return $`circle Ø${ue(e.radius * 2)} mm`;
  const t = e.points.length, n = e.bulges.filter((o) => Math.abs(o) > 1e-12).length;
  if (t === 4 && !n) {
    const o = e.points.map((r, i) => {
      const a = e.points[(i + 1) % 4];
      return [a[0] - r[0], a[1] - r[1]];
    });
    if (o.every((r, i) => {
      const a = o[(i + 1) % 4];
      return Math.abs(r[0] * a[0] + r[1] * a[1]) <= 1e-6 * Math.hypot(...r) * Math.hypot(...a);
    }))
      return $`rectangle ${ue(Math.hypot(...o[0]))} × ${ue(Math.hypot(...o[1]))} mm`;
  }
  return n ? $`outline of ${t - n} straight sides and ${n} arcs` : $`outline of ${t} sides`;
}
function Gp(e) {
  if (e.kind !== "outline")
    return [];
  const t = [];
  return e.points.forEach((n, o) => {
    const s = e.points[(o + 1) % e.points.length], r = e.bulges[o];
    if (!r)
      return;
    const i = 4 * Math.atan(Math.abs(r)), a = Math.hypot(s[0] - n[0], s[1] - n[1]) / (2 * Math.sin(i / 2));
    t.some((c) => Math.abs(c - a) < 1e-6) || t.push(a);
  }), t;
}
function jp(e, t, n, o, s, r, i) {
  const a = Mo(e, t), c = a.topology.faces.length, l = [], f = (D, X) => {
    const te = fe();
    return { root: te, nodes: { [te]: { id: te, name: n, color: o, transform: Ge(), kind: "exact-body", bodyVersion: 1, ...vt(e, t, n) } }, sketches: {}, parameters: {}, features: [{ body: n, kind: "imported", label: $("the whole body, as imported"), parameters: [], outcome: "imported", reason: D }], body: { name: n, outcome: "imported", faces: c, leftover: c, reason: D, ...X ? { difference: X } : {} }, exactFeatures: [] };
  };
  if (c > kr)
    return f($`it has ${c} faces; features are recognised in parts of up to ${kr}`);
  const u = (D) => i + D, h = performance.now() + Ip, d = [], m = [], p = [];
  for (const D of Sl(a))
    try {
      p.push({ hole: D, fill: di(e, D), cutter: D.plain && !D.rims.length ? Al(e, D) : mi(e, D) });
    } catch (X) {
      if (Re(X))
        throw X;
      m.push({ hole: D, reason: X instanceof Error ? X.message : String(X) });
    }
  const g = (D) => {
    try {
      return Vt(e, e.subtract(e.union(t, ...D.map((X) => X.fill)), ...D.map((X) => X.cutter)), t).same;
    } catch (X) {
      if (Re(X))
        throw X;
      return !1;
    }
  };
  if (p.length && g(p))
    d.push(...p);
  else
    for (const D of p) {
      if (performance.now() > h) {
        m.push({ hole: D.hole, reason: $("not checked: the time for recognising this body ran out") });
        continue;
      }
      g([D]) ? d.push(D) : m.push({ hole: D.hole, reason: $("cutting it again does not give the imported shape (something else lies along its line)") });
    }
  let y = t;
  if (d.length)
    try {
      y = e.union(t, ...d.map((D) => D.fill));
    } catch (D) {
      if (Re(D))
        throw D;
      d.length = 0, y = t;
    }
  const v = d.length ? Mo(e, y) : a;
  let M, x = $("no flat faces to extrude from"), w = [], S = y;
  const T = Dp(v).map((D) => {
    const X = Da(v, D, /* @__PURE__ */ new Set());
    return { d: D, roles: X, others: X.filter((te) => te === "other").length, blends: X.filter((te) => te === "blend").length, levels: za(v, D, X).length };
  }).sort((D, X) => D.others - X.others || D.blends - X.blends || D.levels - X.levels);
  for (const D of T.slice(0, 4)) {
    if (D.others) {
      x = $`${D.others} of its faces are neither flat nor cylinders along one direction`;
      break;
    }
    const X = [];
    let te = 0;
    if (D.roles.forEach((xe, K) => {
      if (xe !== "blend")
        return;
      const Z = Op(v, K);
      Z ? X.push(Z) : te++;
    }), te) {
      x = $`${te} of its faces are curved or sloped in a way not recognised (not a fillet or chamfer of a straight edge between two flat faces)`;
      continue;
    }
    let le = y;
    if (X.length)
      try {
        const xe = X.filter((Z) => Z.convex).map((Z) => Oa(e, Z)), K = X.filter((Z) => !Z.convex).map((Z) => Oa(e, Z));
        xe.length && (le = e.union(le, ...xe)), K.length && (le = e.subtract(le, ...K));
      } catch (xe) {
        if (Re(xe))
          throw xe;
        x = $`its fillets and chamfers could not be filled to sharp edges: ${xe instanceof Error ? xe.message : String(xe)}`;
        continue;
      }
    const ye = X.length ? Mo(e, le) : v, we = Da(ye, D.d, /* @__PURE__ */ new Set()), Ne = we.filter((xe) => xe !== "cap" && xe !== "wall").length;
    if (Ne) {
      x = $`${Ne} of its faces remain after filling its fillets and chamfers (corners where roundings meet)`;
      continue;
    }
    const Le = za(ye, D.d, we);
    if (Le.length < 2) {
      x = $("it has no flat faces across the direction to extrude along");
      continue;
    }
    if (Le.length - 1 > Na) {
      x = $`it has ${Le.length - 1} levels; at most ${Na} are recognised`;
      continue;
    }
    const { u: rt, v: zt } = zp(ye, D.d);
    try {
      const xe = Le.slice(0, -1).map((K, Z) => Rp(e, le, D.d, rt, zt, (K + Le[Z + 1]) / 2, ye.tol));
      M = { d: D.d, u: rt, v: zt, levels: Le, slabs: xe }, w = X, S = le;
      break;
    } catch (xe) {
      if (Re(xe))
        throw xe;
      x = xe instanceof Error ? xe.message : String(xe);
    }
  }
  const b = { nodes: {}, sketches: {}, parameters: {}, used: r }, E = Math.max(a.tol * 100, 1e-5);
  let A, P = [];
  if (M)
    try {
      const D = Vp(b, M, n, o, E, u), X = s.lower(Po(b, D.root), D.root, !1), te = Vt(e, X, S);
      te.same ? (A = D.root, P = D.features.map((le) => ({ ...le, body: n }))) : x = $`its outlines rebuilt differ from it (volume ${te.volume.toExponential(1)}, box ${ue(te.box)} mm)`;
    } catch (D) {
      if (Re(D))
        throw D;
      x = D instanceof Error ? D.message : String(D);
    }
  let C = [], O = [];
  if (A && w.length)
    try {
      const D = Xp(e, b, A, w, n, o, s, u, E);
      A = D.root, C = D.ids, O = D.features;
    } catch (D) {
      if (Re(D))
        throw D;
      x = $`its fillets and chamfers could not be placed on the rebuilt edges: ${D instanceof Error ? D.message : String(D)}`, A = void 0, P = [], C = [];
    }
  const z = fe();
  if (!A) {
    for (const D of Object.keys(b.nodes))
      delete b.nodes[D];
    for (const D of Object.keys(b.sketches))
      delete b.sketches[D];
    for (const D of Object.keys(b.parameters))
      delete b.parameters[D], r.delete(D);
    b.nodes[z] = { id: z, name: d.length ? $`${n} (imported shape, holes filled)` : $`${n} (imported shape)`, color: o, transform: Ge(), kind: "exact-body", bodyVersion: 1, ...vt(e, y, n) }, A = z;
  }
  const N = { nodes: new Set(Object.keys(b.nodes)), sketches: new Set(Object.keys(b.sketches)), parameters: new Set(Object.keys(b.parameters)) };
  let I = Cr(e, b, d.map((D) => D.hole), m, n, o, u), k = !1, _ = I.cutters.length ? Kn(b, n, o, "subtract", [A, ...I.cutters]) : A;
  if (I.rims.length)
    try {
      const D = Nl(e, b, _, I.rims, n, o, s, E);
      _ = D.root, C = [...C, ...D.ids];
    } catch (D) {
      if (Re(D))
        throw D;
      for (const X of Object.keys(b.nodes))
        N.nodes.has(X) || delete b.nodes[X];
      for (const X of Object.keys(b.sketches))
        N.sketches.has(X) || delete b.sketches[X];
      for (const X of Object.keys(b.parameters))
        N.parameters.has(X) || (delete b.parameters[X], r.delete(X));
      I = Cr(e, b, d.map((X) => X.hole), m, n, o, u, !0), k = !0, _ = I.cutters.length ? Kn(b, n, o, "subtract", [A, ...I.cutters]) : A;
    }
  const R = I.features;
  _ === A && b.nodes[_] && (b.nodes[_] = { ...b.nodes[_], name: n });
  const B = (D) => Vt(e, s.lower(Po(b, D), D, !1), t);
  let U;
  try {
    U = B(_);
  } catch (D) {
    if (Re(D))
      throw D;
    const X = $`the rebuilt part could not be built: ${D instanceof Error ? D.message : String(D)}`;
    return A !== z && d.length ? La(e, t, y, n, o, s, r, i, d, m, a, X) : f(X);
  }
  const ne = (D) => ({ volume: D.volume, box: D.box, mismatch: D.mismatch });
  if (!U.same)
    return A !== z && d.length ? La(e, t, y, n, o, s, r, i, d, m, a, $("the rebuilt outline did not hold together with the holes")) : f($`the rebuilt part differs from the imported one (volume ${U.volume.toExponential(1)}, box ${ue(U.box)} mm)`, ne(U));
  const ee = A !== z;
  b.nodes[_] && (b.nodes[_] = { ...b.nodes[_], name: n }), l.push(...ee ? P : [{ body: n, kind: "imported", label: $("the body without its holes, as imported"), parameters: [], outcome: "imported", reason: x }], ...O, ...R);
  const H = [...d.map((D) => D.hole).filter((D) => !D.plain || k && D.rims.length), ...m.map((D) => D.hole)], se = ee ? H.reduce((D, X) => D + X.faces.length, 0) : Math.max(0, c - d.reduce((D, X) => D + X.hole.faces.length, 0)), re = ee && !m.length && R.every((D) => D.outcome === "rebuilt") ? "rebuilt" : d.length || ee ? "partial" : "imported";
  if (re === "imported")
    return f(x, ne(U));
  const oe = ee ? re === "partial" ? $`holes kept as the imported shape: ${H.length}` : void 0 : x;
  return { root: _, nodes: b.nodes, sketches: b.sketches, parameters: b.parameters, features: l, body: { name: n, outcome: re, faces: c, leftover: se, ...oe ? { reason: oe } : {}, difference: ne(U) }, exactFeatures: C };
}
function La(e, t, n, o, s, r, i, a, c, l, f, u) {
  const h = { nodes: {}, sketches: {}, parameters: {}, used: i }, d = fe();
  h.nodes[d] = { id: d, name: $`${o} (imported shape, holes filled)`, color: s, transform: Ge(), kind: "exact-body", bodyVersion: 1, ...vt(e, n, o) };
  const m = Cr(e, h, c.map((w) => w.hole), l, o, s, (w) => a + w), p = m.cutters, g = [{ body: o, kind: "imported", label: $("the body without its holes, as imported"), parameters: [], outcome: "imported", reason: u }, ...m.features];
  let y = Kn(h, o, s, "subtract", [d, ...p]), v = [];
  if (m.rims.length)
    try {
      const w = Nl(e, h, y, m.rims, o, s, r, Math.max(f.tol * 100, 1e-5));
      y = w.root, v = w.ids;
    } catch (w) {
      if (Re(w))
        throw w;
    }
  let M;
  try {
    M = Vt(e, r.lower(Po(h, y), y, !1), t);
  } catch (w) {
    if (Re(w))
      throw w;
    const S = w instanceof Error ? w.message : String(w);
    u.includes(S) || (u = $`${u}; with its holes cut again: ${S}`);
  }
  const x = f.topology.faces.length;
  if (!M?.same) {
    for (const S of Object.keys(h.parameters))
      i.delete(S);
    const w = fe();
    return { root: w, nodes: { [w]: { id: w, name: o, color: s, transform: Ge(), kind: "exact-body", bodyVersion: 1, ...vt(e, t, o) } }, sketches: {}, parameters: {}, features: [{ body: o, kind: "imported", label: $("the whole body, as imported"), parameters: [], outcome: "imported", reason: u }], body: { name: o, outcome: "imported", faces: x, leftover: x, reason: u }, exactFeatures: [] };
  }
  return h.nodes[y] = { ...h.nodes[y], name: o }, { root: y, nodes: h.nodes, sketches: h.sketches, parameters: h.parameters, features: g, body: { name: o, outcome: "partial", faces: x, leftover: Math.max(0, x - c.reduce((w, S) => w + S.hole.faces.length, 0)), reason: u, difference: { volume: M.volume, box: M.box, mismatch: M.mismatch } }, exactFeatures: v };
}
function Nl(e, t, n, o, s, r, i, a) {
  const c = /* @__PURE__ */ new Map();
  for (const { hole: u, rims: h } of o)
    for (const d of h)
      c.set(d.parameter, [...c.get(d.parameter) ?? [], { hole: u, at: d.at }]);
  let l = n;
  const f = [];
  for (const [u, h] of c) {
    const d = e.topology(i.lower(Po(t, l), l, !0)), m = [];
    for (const { hole: y, at: v } of h) {
      const M = v === "mouth" ? y.mouth : Ht(y.mouth, ze(y.dir, y.length)), x = v === "mouth" ? y.core[0].r0 : y.core[y.core.length - 1].r0, w = d.edges.filter((S) => S.curve === "circle" && S.center && S.radius !== void 0 && Math.abs(S.radius - x) <= a * 10 && je(ce(S.center, M)) <= a * 10);
      if (!w.length)
        throw new Error($`the edge of a ${"chamfer"} was not found on the rebuilt part`);
      for (const S of w) {
        const T = Vr(d, S.index);
        if (!T.reference)
          throw new Error($`an edge of a ${"chamfer"} has no stable name on the rebuilt part`);
        m.push(T.reference);
      }
    }
    const p = fe(), g = Number(t.parameters[u].expression.replace(/ mm$/, ""));
    t.nodes[p] = { id: p, name: $`Chamfer ${ue(g)} mm`, color: r, transform: Ge(), kind: "exact-feature", featureVersion: 1, source: l, operation: "chamfer", size: u, edges: { references: m } }, l = p, f.push(p);
  }
  return { root: l, ids: f };
}
function Cr(e, t, n, o, s, r, i, a = !1) {
  const c = /* @__PURE__ */ new Map();
  for (const d of n) {
    const m = Cp(d);
    c.set(m, [...c.get(m) ?? [], d]);
  }
  const l = [], f = [], u = [];
  let h = 0;
  for (const d of c.values()) {
    h++;
    const m = d[0], p = Ba(m, d.length);
    if (!m.plain || a && m.rims.length) {
      d.forEach((x, w) => {
        const S = fe(), T = $`Hole ${h}.${w + 1} (imported shape)`;
        t.nodes[S] = { id: S, name: T, color: r, transform: Ge(), kind: "exact-body", bodyVersion: 1, ...vt(e, mi(e, x), T) }, l.push(S);
      }), f.push({ body: s, kind: "hole", label: p, parameters: [], outcome: "imported", reason: m.plain ? $("its rim chamfers could not be placed on the rebuilt part") : m.tip ? $("a drill point is kept as the imported shape") : $("cones (countersinks) and holes that widen inward are kept as the imported shape") });
      continue;
    }
    const g = [], y = m.core.length, v = m.core.map((x, w) => {
      const S = y === 1 ? "" : w === 0 && y === 2 ? "_cb" : y > 2 ? `_${w + 1}` : "", T = Hn(t, i(`hole${h}${S}_d`), x.r0 * 2);
      g.push(T);
      const b = w === y - 1 && m.through ? void 0 : Hn(t, i(`hole${h}${S}_depth`), x.to);
      return b && g.push(b), { d: T, depth: b };
    });
    d.forEach((x, w) => Tl(x).forEach((S, T) => {
      const { d: b, depth: E } = v[T], A = d.length > 1 ? `${$("Hole")} ${h}.${w + 1}` : `${$("Hole")} ${h}`;
      l.push(Up(t, T === 0 && y > 1 ? `${A} ${$("counterbore")}` : A, r, x, `${b} / 2`, E ? `${E} + ${xs(at)}` : S.length));
    }));
    const M = /* @__PURE__ */ new Map();
    for (const x of m.rims) {
      const w = x.size.toFixed(5);
      if (!M.has(w)) {
        const S = Hn(t, i(`hole${h}_chamfer${M.size ? `_${M.size + 1}` : ""}`), x.size);
        M.set(w, S), g.push(S);
      }
    }
    if (m.rims.length)
      for (const x of d)
        u.push({ hole: x, rims: x.rims.map((w) => ({ ...w, parameter: M.get(w.size.toFixed(5)) })) });
    f.push({ body: s, kind: "hole", label: p, parameters: g, outcome: "rebuilt" });
  }
  for (const { hole: d, reason: m } of o)
    f.push({ body: s, kind: "hole", label: Ba(d, 1), parameters: [], outcome: "imported", reason: m });
  return { cutters: l, features: f, rims: u };
}
function Ba(e, t) {
  const n = t > 1 ? `${t} × ` : "", o = e.through ? $("through") : $`${ue(e.length)} mm deep`, s = e.rims.length ? $`, rim chamfered ${[...new Set(e.rims.map((c) => ue(c.size)))].join("/")} mm` : "";
  if (e.plain) {
    const c = e.core[e.core.length - 1], l = e.core[0];
    return e.core.length === 2 ? $`${n}Ø${ue(c.r0 * 2)} mm, ${o}, counterbore Ø${ue(l.r0 * 2)} mm × ${ue(l.to)} mm` + s : e.core.length === 1 ? $`${n}Ø${ue(c.r0 * 2)} mm, ${o}` + s : $`${n}stepped hole Ø${e.core.map((f) => ue(f.r0 * 2)).join("/")} mm, ${o}` + s;
  }
  const r = e.segments[0], i = e.segments.find((c) => c.kind === "cylinder") ?? r, a = e.segments.filter((c) => c.kind === "cylinder");
  if (e.tip && a.length && e.segments.slice(0, -1).every((c) => c.kind === "cylinder")) {
    const c = $`${ue(a[a.length - 1].to)} mm deep`;
    return a.length === 1 ? $`${n}Ø${ue(a[0].r0 * 2)} mm, ${c}, with a drill point` : $`${n}Ø${a.map((l) => ue(l.r0 * 2)).join("/")} mm, ${c}, with a drill point`;
  }
  return r.kind === "cone" ? $`${n}Ø${ue(i.r0 * 2)} mm, ${o}, countersunk Ø${ue(Math.max(r.r0, r.r1) * 2)} mm` : $`${n}stepped hole Ø${e.segments.map((c) => ue(Math.max(c.r0, c.r1) * 2)).join("/")} mm, ${o}`;
}
function Po(e, t) {
  return {
    format: "brickwright-cad",
    version: jr,
    units: "mm",
    id: "step-features",
    title: "step-features",
    nodes: { ...e.nodes },
    sketches: { ...e.sketches },
    roots: [t],
    ...Object.keys(e.parameters).length ? { parametric: { version: 1, parameters: { ...e.parameters }, bindings: [] } } : {}
  };
}
function Vp(e, t, n, o, s, r) {
  const { slabs: i, levels: a } = t, c = { d: t.d, u: t.u, v: t.v }, l = i.length, f = [];
  let u = 0, h = 0, d = -1;
  i.forEach((I, k) => I.forEach((_, R) => {
    const B = Math.abs(Ms(_.outer));
    B > d && (d = B, u = k, h = R);
  }));
  const m = i[u][h].outer, p = (I) => i[I].some((k) => Uo(k.outer, m, s));
  let g = u, y = u;
  for (; g > 0 && p(g - 1); )
    g--;
  for (; y < l - 1 && p(y + 1); )
    y++;
  const v = a[y + 1] - a[g], M = io(e, $("Base"), o, [m], c, a[g], v), x = Gp(m);
  f.push({ body: n, kind: "base", label: x.length ? $`${bn(m)}, ${ue(v)} mm, rounded corners R${x.map(ue).join("/")} mm in the sketch` : $`${bn(m)}, ${ue(v)} mm`, parameters: [], outcome: "rebuilt" });
  const w = i.map((I, k) => I.map((_) => k >= g && k <= y && Uo(_.outer, m, s))), S = [];
  let T = 0;
  i.forEach((I, k) => I.forEach((_, R) => {
    if (w[k][R])
      return;
    let B = k;
    w[k][R] = !0;
    for (let H = k + 1; H < l; H++) {
      const se = i[H].findIndex((re, oe) => !w[H][oe] && Uo(re.outer, _.outer, s));
      if (se < 0)
        break;
      w[H][se] = !0, B = H;
    }
    T++;
    const U = a[B + 1] - a[k], ne = Hn(e, r(`boss${T}_height`), U), ee = io(e, `${$("Boss")} ${T}`, o, [_.outer], c, a[k], ne);
    S.push({ id: ee, outer: _.outer, slab: k }), f.push({ body: n, kind: "boss", label: $`${bn(_.outer)}, ${ue(U)} mm high, from ${ue(a[k])} mm`, parameters: [ne], outcome: "rebuilt" });
  }));
  const b = i.map((I) => I.map((k) => k.inner.map(() => !1))), E = [];
  let A = 0, P = 0;
  i.forEach((I, k) => I.forEach((_, R) => _.inner.forEach((B, U) => {
    if (b[k][R][U])
      return;
    b[k][R][U] = !0;
    const ne = (ye) => {
      for (let we = 0; we < i[ye].length; we++) {
        const Ne = i[ye][we].inner.findIndex((Le, rt) => !b[ye][we][rt] && Uo(Le, B, s));
        if (Ne >= 0)
          return [we, Ne];
      }
    };
    let ee = k;
    for (let ye = k + 1; ye < l; ye++) {
      const we = ne(ye);
      if (!we)
        break;
      b[ye][we[0]][we[1]] = !0, ee = ye;
    }
    const H = Fa(B, s), se = ee === l - 1 || !Ra(H, i[ee + 1]), re = k === 0 || !Ra(H, i[k - 1]);
    if (!se && !re)
      throw new Error($`a hollow inside it (${bn(B)}) opens to no side`);
    const oe = a[k], D = a[ee + 1];
    if (se && re) {
      P++, E.push({ id: io(e, `${$("Cut-out")} ${P}`, o, [B], c, oe - at, D - oe + 2 * at), loop: B, slabs: [k, ee] }), f.push({ body: n, kind: "cut-out", label: $`${bn(B)}, through ${ue(D - oe)} mm`, parameters: [], outcome: "rebuilt" });
      return;
    }
    A++;
    const X = D - oe, te = Hn(e, r(`pocket${A}_depth`), X), le = se ? io(e, `${$("Pocket")} ${A}`, o, [B], c, D + at, `${te} + ${xs(at)}`, !0) : io(e, `${$("Pocket")} ${A}`, o, [B], c, oe - at, `${te} + ${xs(at)}`);
    E.push({ id: le, loop: B, slabs: [k, ee] }), f.push({ body: n, kind: "pocket", label: se ? $`${bn(B)}, ${ue(X)} mm deep, from the top` : $`${bn(B)}, ${ue(X)} mm deep, from the bottom`, parameters: [te], outcome: "rebuilt" });
  })));
  const C = (I) => E.some((k) => I.slab >= k.slabs[0] && I.slab <= k.slabs[1] + 1 && _r(Fa(I.outer, s), k.loop)), O = S.filter((I) => !C(I)), z = S.filter((I) => C(I));
  let N = Kn(e, $("Base and bosses"), o, "union", [M, ...O.map((I) => I.id)]);
  return E.length && (N = Kn(e, $("Pockets and cut-outs"), o, "subtract", [N, ...E.map((I) => I.id)])), z.length && (N = Kn(e, $("Bosses in pockets"), o, "union", [N, ...z.map((I) => I.id)])), { root: N, features: f };
}
function Xp(e, t, n, o, s, r, i, a, c) {
  const l = /* @__PURE__ */ new Map();
  for (const p of o) {
    if (p.size2 !== void 0)
      throw new Error($`a chamfer of two different distances (${ue(p.size)} and ${ue(p.size2)} mm)`);
    const g = `${p.kind}|${p.size.toFixed(5)}`;
    l.set(g, [...l.get(g) ?? [], p]);
  }
  let f = n;
  const u = [], h = [];
  let d = 0, m = 0;
  for (const p of l.values()) {
    const g = p[0], y = i.lower(Po(t, f), f, !0), v = e.topology(y), M = [];
    for (const T of p) {
      const b = v.edges.filter((E) => {
        if (!_s(E))
          return !1;
        const A = E.points[0], P = E.points[E.points.length - 1];
        if (!At(bt(ce(P, A)), T.dir, 1e-6))
          return !1;
        const C = (N) => je(Gt(N, T.corner, T.dir));
        if (C(A) > c * 10 || C(P) > c * 10)
          return !1;
        const O = pe(ce(A, T.corner), T.dir), z = pe(ce(P, T.corner), T.dir);
        return Math.min(Math.max(O, z), T.s1) - Math.max(Math.min(O, z), T.s0) > c;
      });
      if (!b.length)
        throw new Error($`the edge of a ${T.kind} was not found on the rebuilt part`);
      for (const E of b) {
        const A = Vr(v, E.index);
        if (!A.reference)
          throw new Error($`an edge of a ${T.kind} has no stable name on the rebuilt part`);
        M.some((P) => JSON.stringify(P) === JSON.stringify(A.reference)) || M.push(A.reference);
      }
    }
    const x = g.kind === "fillet" ? ++d : ++m, w = Hn(t, a(g.kind === "fillet" ? `fillet${x}_r` : `chamfer${x}_d`), g.size), S = fe();
    t.nodes[S] = { id: S, name: g.kind === "fillet" ? $`Fillet R${ue(g.size)}` : $`Chamfer ${ue(g.size)} mm`, color: r, transform: Ge(), kind: "exact-feature", featureVersion: 1, source: f, operation: g.kind, size: w, edges: { references: M } }, f = S, u.push(S), h.push({ body: s, kind: g.kind, label: g.kind === "fillet" ? $`R${ue(g.size)} mm on ${M.length} edges` : $`${ue(g.size)} mm on ${M.length} edges`, parameters: [w], outcome: "rebuilt" });
  }
  return { root: f, ids: u, features: h };
}
function kl(e, t, n, o, s = {}) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new F("invalid-input", $("The STEP file is empty."));
  let r;
  s.progress?.({ phase: "read", done: 0, total: 1 });
  try {
    r = e.importStepBodies(t, { maxBodies: _o });
  } catch (p) {
    throw ai(p);
  }
  const i = n.replace(/\.(step|stp)$/i, "") || "STEP body", a = r.bodies.length, c = new Set(s.usedParameters ?? []), l = { format: "brickwright-cad", version: jr, units: "mm", id: fe(), title: i, nodes: {}, roots: [], sketches: {} }, f = {}, u = [], h = [], d = [], m = /* @__PURE__ */ new Set();
  return r.bodies.forEach(({ solid: p, name: g, color: y }, v) => {
    s.progress?.({ phase: "body", done: v, total: a });
    let M = Pa(g) || (a > 1 ? `${i} ${v + 1}` : i);
    for (let T = 2; m.has(M); T++)
      M = `${Pa(g) || i} (${T})`;
    m.add(M);
    const x = a > 1 ? `b${v + 1}_` : "", w = kp(y) ?? Np;
    let S;
    try {
      S = jp(e, p, M, w, o, c, x);
    } catch (T) {
      if (Re(T))
        throw T;
      const b = $`recognising its features failed in the kernel: ${T instanceof Error ? T.message : String(T)}`, E = fe(), A = e.topology(p).faces.length;
      S = { root: E, nodes: { [E]: { id: E, name: M, color: w, transform: Ge(), kind: "exact-body", bodyVersion: 1, ...vt(e, p, M) } }, sketches: {}, parameters: {}, features: [{ body: M, kind: "imported", label: $("the whole body, as imported"), parameters: [], outcome: "imported", reason: b }], body: { name: M, outcome: "imported", faces: A, leftover: A, reason: b }, exactFeatures: [] };
    }
    Object.assign(l.nodes, S.nodes), Object.assign(l.sketches, S.sketches), Object.assign(f, S.parameters), l.roots.push(S.root), u.push(...S.features), h.push(S.body), d.push(...S.exactFeatures);
  }), s.progress?.({ phase: "body", done: a, total: a }), Object.keys(f).length && (l.parametric = { version: 1, parameters: f, bindings: [] }), { fragment: l, report: Pl(n, u, h), features: u, bodies: h, exactFeatures: d };
}
function Pl(e, t, n) {
  const o = n.filter((a) => a.outcome === "rebuilt").length, s = n.filter((a) => a.outcome === "partial").length, r = [$`Read ${e} into features: ${n.length} bodies, ${o} rebuilt from features, ${s} in part, ${n.length - o - s} as imported.`], i = { base: $("Base"), hole: $("Hole"), pocket: $("Pocket"), "cut-out": $("Cut-out"), boss: $("Boss"), fillet: $("Fillet"), chamfer: $("Chamfer"), imported: $("Imported shape") };
  for (const a of n) {
    const c = a.difference ? $` (volume ${ka(a.difference.volume)}, box ${ka(a.difference.box)} mm, difference ${Number.isNaN(a.difference.mismatch) ? "–" : ue(a.difference.mismatch)} mm³)` : "";
    r.push(a.outcome === "rebuilt" ? $`${a.name}: rebuilt from features, matching the imported solid${c}.` : a.outcome === "partial" ? $`${a.name}: in part; ${a.leftover} of ${a.faces} faces stay the imported shape (${a.reason ?? ""})${c}.` : $`${a.name}: imported as it is (${a.reason ?? ""}).`);
    for (const l of t.filter((f) => f.body === a.name)) {
      if (l.kind === "imported" && a.outcome === "imported")
        continue;
      const f = l.parameters.length ? $` · parameters ${l.parameters.join(", ")}` : "";
      r.push(l.outcome === "rebuilt" ? `  ${i[l.kind]}: ${l.label}${f}` : $`  ${i[l.kind]}: ${l.label}, kept as the imported shape (${l.reason ?? ""})`);
    }
  }
  return r;
}
function Hp(e, t) {
  return Sl(Mo(e, t)).map((n) => ({ through: n.through, plain: n.plain, tip: n.tip, segments: n.segments, rims: n.rims, fill: di(e, n), cutter: n.plain && !n.rims.length ? Al(e, n) : mi(e, n) }));
}
const Kp = (e) => e && e.length === 3 && e.every((t) => Number.isFinite(t)) ? "#" + e.map((t) => Math.round(Math.min(1, Math.max(0, t)) * 255).toString(16).padStart(2, "0")).join("") : null, Wp = (e) => e?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "";
function Or(e, t, n) {
  if (!(t instanceof Uint8Array) || !t.byteLength)
    throw new F("invalid-input", $("The STEP file is empty."));
  if (t.byteLength > os)
    throw new F("unsupported", $`The STEP file is larger than ${os / 1048576} MiB.`);
  let o;
  try {
    o = e.importStepBodies(t, { maxBodies: _o });
  } catch (a) {
    throw ai(a);
  }
  const s = n.replace(/\.(step|stp)$/i, "") || "STEP body", r = o.bodies.map(({ solid: a, name: c, color: l }, f) => {
    var g, y;
    const u = e.topology(a), h = e.bbox(a), d = e.massProperties(a), m = {}, p = {};
    for (const v of u.faces) {
      const M = m[g = v.surface] ?? (m[g] = { count: 0, areaMm2: 0 });
      M.count++, M.areaMm2 += v.area;
    }
    for (const v of u.edges) {
      const M = p[y = v.curve] ?? (p[y] = { count: 0, lengthMm: 0 });
      M.count++, M.lengthMm += v.length;
    }
    return {
      name: Wp(c) || (o.bodies.length > 1 ? `${s} ${f + 1}` : s),
      color: Kp(l),
      valid: e.isValid(a),
      solids: e.solidCount(a),
      volumeMm3: e.volume(a),
      areaMm2: e.area(a),
      bounds: { min: [...h.min], max: [...h.max] },
      centroid: [...d.centroid],
      principalMoments: [...d.principalMoments].sort((v, M) => v - M),
      faces: { total: u.faces.length, bySurface: m, smallestMm2: u.faces.length ? Math.min(...u.faces.map((v) => v.area)) : 0 },
      edges: {
        total: u.edges.length,
        byCurve: p,
        closed: u.edges.filter((v) => v.closed).length,
        free: u.edges.filter((v) => v.faces.length !== 2).length,
        shortestMm: u.edges.length ? Math.min(...u.edges.map((v) => v.length)) : 0
      }
    };
  }), i = new TextDecoder("latin1").decode(t.subarray(0, 64 * 1024));
  return {
    version: Su,
    file: { name: n, bytes: t.byteLength, sha256: Gr(t), header: Tu(i) },
    bodies: r,
    notes: [...o.notes],
    totals: { volumeMm3: r.reduce((a, c) => a + c.volumeMm3, 0), areaMm2: r.reduce((a, c) => a + c.areaMm2, 0), faces: r.reduce((a, c) => a + c.faces.total, 0), edges: r.reduce((a, c) => a + c.edges.total, 0) },
    disclaimer: $("Evidence from the exact kernel’s reading of the file: measures and topology as read, not a certificate of the design or of the exporting system.")
  };
}
const wt = (e, t = "kernel-failure") => {
  throw new F(t, e);
}, Ua = 64;
function _l(e, t, n = {}) {
  return e.scope(() => {
    const o = n.name ?? $("Freeform"), s = performance.now(), r = [], i = t.points.length, a = t.points[0]?.length ?? 0;
    (i < 2 || a < (t.closed ? 3 : 2)) && wt($("A cage needs at least two rows and two columns of points (a tube three columns)."), "invalid-input");
    const c = ec(t);
    c.length > Ua && wt($`The cage has ${c.length} pieces between its creases; at most ${Ua} are built.`, "unsupported");
    const l = [];
    let f = 0;
    const u = [0, 1, 2].map((M) => Math.max(...t.points.flat().map((x) => x[M])) - Math.min(...t.points.flat().map((x) => x[M]))), h = Math.max(1, ...u);
    for (const [M, x] of c.entries()) {
      const w = e.sheet.nurbs({ degrees: [3, 3], knots: [x.knots[0], x.knots[1]], points: x.points });
      ms(e, `${o} ${M + 1}`, w);
      const S = e.sheet.nurbsOf(w, 0), T = x.knots[0], b = x.knots[1];
      for (const E of [0, 0.25, 0.5, 0.75, 1])
        for (const A of [0, 0.3, 0.6, 1]) {
          const P = T[0] + (T[T.length - 1] - T[0]) * E, C = b[0] + (b[b.length - 1] - b[0]) * A, O = vi(x, P, C), z = vi({ knots: [S.knots[0], S.knots[1]], points: S.points }, S.knots[0][0] + (S.knots[0][S.knots[0].length - 1] - S.knots[0][0]) * E, S.knots[1][0] + (S.knots[1][S.knots[1].length - 1] - S.knots[1][0]) * A);
          f = Math.max(f, Math.hypot(O[0] - z[0], O[1] - z[1], O[2] - z[2]));
        }
      l.push(w);
    }
    f <= 1e-6 * h || wt($`${o}: the kernel's surface lies ${f.toPrecision(3)} mm from the cage's. It was not used.`), r.push($`${c.length} exact NURBS faces; each passes the kernel's checks, and its points lie within ${Math.max(f, 1e-12).toPrecision(2)} mm of the preview's surface.`);
    const d = 1e-4 * h;
    let m = e.sheet.stitch(l, { tolerance: d }), p;
    if (t.closed) {
      if (m.kind !== "sheet")
        return wt($`${o}: the tube closed without its ends. It was not used.`);
      const M = m.sheet, x = e.sheet.topology(M), w = nl(x);
      w.length !== 2 && wt($`${o}: the surface has ${w.length} open loops where a tube has two (its ends). The cage may cross itself.`);
      const S = w.map((T) => e.sheet.fill([{ body: M, edgeIndices: T }], { tangent: !1 }));
      if (S.forEach((T, b) => {
        try {
          ms(e, `${o} ${$("cap")} ${b + 1}`, T);
        } catch (E) {
          if (!/parallel/i.test(String(E)))
            throw E;
        }
      }), m = e.sheet.stitch([M, ...S], { tolerance: d }), m.kind !== "solid")
        return wt($`${o}: ${m.report.openEdges} edges stay open after its ends were filled, so it is not a solid. Its cage may cross itself.`);
      p = m.solid, r.push($`Sewn into one closed solid: ${m.report.sewnEdges} edges sewn, none open, the widest gap ${m.report.maxGap.toPrecision(2)} mm; both ends filled.`);
    } else {
      if (m.kind !== "sheet")
        return wt($`${o}: the sheet closed on itself. It was not used.`);
      const M = n.thickness ?? 2;
      Math.abs(M) >= 0.2 && Math.abs(M) <= 100 || wt($("Thicken the sheet by 0.2 to 100 mm."), "invalid-input");
      const x = m.sheet, w = e.sheet.area(x), S = e.sheet.topology(x).edges.reduce((C, O) => C + (O.faces.length === 1 ? O.length : 0), 0);
      let T = !1;
      try {
        p = e.sheet.thicken(x, M);
      } catch (C) {
        if (!(C instanceof F))
          throw C;
        p = Yp(e, t, M, o, d), T = !0;
      }
      const b = e.volume(p), E = (e.area(p) - S * Math.abs(M)) / 2, A = E * Math.abs(M), P = T ? 0.08 : 0.02;
      b >= 0.5 * w * Math.abs(M) && b <= 1.5 * w * Math.abs(M) && Math.abs(b - A) <= P * A || wt($`${o}: a sheet of ${w.toPrecision(6)} mm² thickened by ${Math.abs(M)} mm has ${b.toPrecision(6)} mm³; its surface says ${A.toPrecision(6)} mm³. It was not used.`), r.push(T ? $`Sheet of ${w.toFixed(1)} mm² with creases: the kernel cannot offset it, so the cage was moved by ${Math.abs(M)} mm and the two layers closed by walls (the thickness is close to, not exactly, ${Math.abs(M)} mm): ${b.toFixed(1)} mm³, ${(100 * Math.abs(b - A) / A).toFixed(2)} % from area × thickness.` : $`Sheet of ${w.toFixed(1)} mm² thickened by ${Math.abs(M)} mm (an exact offset): ${b.toFixed(1)} mm³, ${(100 * Math.abs(b - A) / A).toFixed(2)} % from area × thickness.`);
    }
    (!e.isValid(p) || e.solidCount(p) !== 1) && wt($`${o}: the result is not one valid closed solid. It was not used.`);
    const g = e.volume(p);
    if (Tm(e, o, p, g), r.push($`One valid solid of ${g.toFixed(1)} mm³, the volume its own fine mesh encloses.`), t.closed) {
      const M = _u(t, 32), x = Math.abs(g - M) / g, w = [0, i - 1].map((b) => {
        const E = t.points[b].map((A) => A[2]);
        return Math.max(...E) - Math.min(...E);
      }), T = 0.01 + Math.max(...w) / Math.max(1e-6, u[2]) * 0.5;
      x <= T || wt($`${o}: the exact solid has ${g.toFixed(1)} mm³, the preview ${M.toFixed(1)} mm³ (${(x * 100).toFixed(1)} % apart). It was not used.`), r.push($`The preview with flat ends encloses ${M.toFixed(1)} mm³: ${(x * 100).toFixed(2)} % from the exact volume.`);
    }
    const y = performance.now(), v = Zp(e, p, o);
    return Ns(e, v, o).dispose(), r.push($`Written as STEP (${Math.round(v.brep.text.length / 1024)} KB) and read back with the same volume, area and box; its display mesh is closed.`), { body: v, kind: t.closed ? "tube" : "sheet", pieces: c.length, checks: r, timing: { buildMs: y - s, checkMs: performance.now() - y } };
  });
}
function Yp(e, t, n, o, s) {
  const r = Ou(t, n), i = [];
  for (const u of [t, r])
    for (const h of ec(u))
      i.push(e.sheet.nurbs({ degrees: [3, 3], knots: [h.knots[0], h.knots[1]], points: h.points }));
  const a = t.points.length, c = t.points[0].length, l = (u) => ({ start: u.points[0], segments: [{ kind: "nurbs", curve: { degree: 3, knots: u.knots, points: u.points } }] });
  for (const [u, h] of [["row", 0], ["row", a - 1], ["column", 0], ["column", c - 1]]) {
    const d = $i(t, u, h), m = $i(r, u, h);
    d.forEach((p, g) => i.push(e.sheet.ruled(l(p), l(m[g]))));
  }
  const f = e.sheet.stitch(i, { tolerance: s });
  return f.kind !== "solid" ? wt($`${o}: the two layers and their walls leave ${f.report.openEdges} edges open, so it is no solid. Thicken it less.`) : f.solid;
}
function Zp(e, t, n) {
  const o = e.volume(t), s = e.area(t), r = e.bbox(t), i = e.exportStep(t);
  i.length > ss && wt($`${n}: its exact B-rep is larger than ${ss / 1048576} MiB as STEP, so it cannot be stored in the model.`, "unsupported");
  const a = tn(e, t, n, Js), c = (l) => [l[0], l[1], l[2]];
  return { brep: { format: "step", text: i }, measures: { volume: o, area: s, min: c(r.min), max: c(r.max) }, display: a };
}
const qt = 64, Cl = 64 * 1024 * 1024, es = 5e3, Ol = 4e5;
function Fl(e, t) {
  let n;
  if (t?.length) {
    n = [...new Set(t)];
    for (const o of n) {
      if (!e.roots.includes(o))
        throw new F("invalid-input", $`Unknown object id: ${o}`);
      const s = e.nodes[o];
      if ($u(e, o))
        throw new F("invalid-input", Br(s));
      if (s.reference)
        throw new F("invalid-input", $`${s.name} is a reference body and is never exported or measured.`);
      if (s.role === "hole")
        throw new F("invalid-input", $`${s.name} is a hole body; combine it with a solid first.`);
    }
  } else
    n = Eu(e).filter((o) => !e.nodes[o].reference && e.nodes[o].role !== "hole");
  if (!n.length)
    throw new F("invalid-input", $("The design has no solid bodies to export"));
  if (n.length > qt)
    throw new F("invalid-input", $`Exact commands are limited to ${qt} bodies.`);
  return n;
}
function sn(e, t) {
  const n = /* @__PURE__ */ new Set(), o = (s) => {
    n.has(s) || (n.add(s), qa(e.nodes[s]).forEach(o));
  };
  return t.forEach(o), [...n].map((s) => e.nodes[s]);
}
const qp = (e) => [1, 3, 5].map((t) => parseInt(e.slice(t, t + 2), 16) / 255), Jp = { rotation: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], translation: [0, 0, 0] };
function Qp(e, t) {
  const n = /* @__PURE__ */ new Map(), o = (s) => [[s[0], s[1], s[2]], [s[3], s[4], s[5]], [s[6], s[7], s[8]]];
  for (const s of t) {
    const r = e.nodes[s];
    if (r?.kind !== "instance" || !t.includes(r.source))
      continue;
    const i = o(Qs(e.nodes[r.source].transform.rotation)), a = o(Qs(r.transform.rotation)), c = [0, 1, 2].map((h) => [0, 1, 2].map((d) => a[h][0] * i[d][0] + a[h][1] * i[d][1] + a[h][2] * i[d][2])), l = e.nodes[r.source].transform.position, f = r.transform.position, u = [0, 1, 2].map((h) => f[h] - (c[h][0] * l[0] + c[h][1] * l[1] + c[h][2] * l[2]));
    n.set(s, { source: r.source, placement: { rotation: c, translation: u } });
  }
  return n.size ? n : void 0;
}
const Fr = (e) => [0, 1, 2].map((t) => Math.round(e.reduce((n, o) => n + o[t], 0) / e.length * 1e5) / 1e5), Rl = (e, t) => e[0] - t[0] || e[1] - t[1] || e[2] - t[2];
function Ga(e, t) {
  const n = e.edges.map((s, r) => r);
  if (!t.unsteady)
    return n;
  const o = e.edges.map((s) => Fr(s.points));
  return n.sort((s, r) => Rl(o[s], o[r]) || e.edges[s].length - e.edges[r].length);
}
function e0(e, t) {
  if (!t.unsteady)
    return e.faces;
  const n = e.faces.map(() => []);
  for (const s of e.edges)
    for (const r of s.faces)
      n[r].push(Fr(s.points));
  const o = n.map((s, r) => s.length ? Fr(s) : [...e.faces[r].point]);
  return e.faces.map((s, r) => r).sort((s, r) => Rl(o[s], o[r]) || e.faces[s].area - e.faces[r].area).map((s) => e.faces[s]);
}
const t0 = (e) => e.length > 0 && e.length <= 1e3 && ![...e].some((t) => t.charCodeAt(0) < 32 || t.charCodeAt(0) === 127);
function Dl(e, t, n = e.maxMemoryBytes) {
  Zc(e, t);
  const o = Object.freeze({ ...Sc, smlib: e.version, licence: e.licence }), s = go(e), r = (a, c) => {
    const l = pn(a), f = Fl(l, c);
    return s.warm(sn(l, f)), { doc: l, targets: f };
  }, i = ({ doc: a, targets: c }, l = {}) => ({ doc: a, targets: c, solids: c.map((f) => {
    const u = ks(e, a, f, { ...l, breps: s });
    if (!e.isValid(u))
      throw new F("kernel-failure", $`${a.nodes[f].name}: the exact result is not a valid closed solid.`);
    return u;
  }) });
  return {
    kernel: e,
    info: o,
    ...n ? { memoryCapBytes: n } : {},
    measure(a, c, l) {
      const f = r(a, c);
      return e.scope(() => {
        const { doc: u, targets: h, solids: d } = i(f, l);
        return { kernel: o, bodies: d.map((m, p) => {
          const g = cm(e, m), y = e.massProperties(m), v = e.volume(m);
          return sn(u, [h[p]]).some((M) => M.kind === "exact-feature") && fm(e, u.nodes[h[p]].name, m, v), { id: h[p], name: u.nodes[h[p]].name, volume: v, area: e.area(m), bounds: { min: [...g.min], max: [...g.max] }, centroid: [...y.centroid], solids: e.solidCount(m) };
        }) };
      });
    },
    edges(a, c, l = {}) {
      const f = pn(a), u = [...new Set(c)];
      if (!u.length)
        throw new F("invalid-input", $("Name or select the bodies whose edges to list."));
      if (u.length > qt)
        throw new F("invalid-input", $`Exact commands are limited to ${qt} bodies.`);
      for (const h of u)
        if (!f.nodes[h] || !f.roots.includes(h) && !Object.values(f.nodes).some((d) => d.kind === "exact-feature" && d.source === h))
          throw new F("invalid-input", $`Unknown object id: ${h}`);
      return s.warm(sn(f, u)), { kernel: o, bodies: u.map((h) => e.scope(() => {
        const d = Vn(), m = Yt(e, f, h, { named: !0, limits: l.limits, breps: s, notes: d }), p = e.topology(m);
        if (p.edges.length > es)
          throw new F("unsupported", $`${f.nodes[h].name} has ${p.edges.length} edges, more than ${es} can be listed. Fillet every edge or a face instead.`);
        const g = Do(p);
        return { id: h, name: f.nodes[h].name, edges: Ga(p, d).map((y, v) => {
          const M = p.edges[y], x = g[y];
          return { number: v + 1, curve: M.curve, length: M.length, points: M.points.map((w) => [...w]), ...x.reference ? { reference: x.reference } : { unreferable: x.reason } };
        }) };
      })) };
    },
    flatPatterns(a, c, l, f = {}) {
      const { doc: u, targets: h } = r(a, c);
      return { kernel: o, bodies: h.map((d) => e.scope(() => {
        const m = Yt(e, u, d, { named: !0, limits: f.limits, breps: s });
        try {
          return om(e, u, d, m, l);
        } catch (p) {
          if (an(p))
            throw p;
          const g = Wc(u, d), y = (S) => {
            try {
              return e.scope(() => {
                const T = Yt(e, u, S, { named: !0, limits: f.limits, breps: s });
                e.sheetMetal.flatPattern(T);
              }), !0;
            } catch (T) {
              if (an(T))
                throw T;
              return !1;
            }
          }, v = g.map(y), M = v.lastIndexOf(!0), x = M >= 0 && M < g.length - 1 ? u.nodes[g[M + 1]] : void 0, w = p instanceof Error ? p.message : String(p);
          throw new F("invalid-input", x ? $`${u.nodes[d].name} cannot be laid flat since ${x.name}: it changes the sheet in a way that has no flat form. Cut sheet metal with a cut-out (sheetmetal cut), straight through the sheet. (${w})` : $`${u.nodes[d].name} cannot be laid flat: it is not a sheet of one thickness with round bends. (${w})`);
        }
      })) };
    },
    edgeNames(a, c, l = {}) {
      const f = pn(a);
      return s.warm(sn(f, c)), { kernel: o, features: c.map((u) => e.scope(() => {
        const h = f.nodes[u];
        if (h?.kind !== "exact-feature")
          throw new F("invalid-input", $`${u} is not an exact feature`);
        const d = Co(h, f).edges;
        if (!Ur(d))
          return { id: u };
        try {
          const m = Vn(), p = Yt(e, f, h.source, { named: !0, limits: l.limits, breps: s, notes: m }), g = d.group ? vu(e.topology(p), d.group, f) : ui(e, f, h, p, d.references, m), y = Do(e.topology(p));
          return { id: u, references: g.map((v) => y[v].reference) };
        } catch (m) {
          if (an(m))
            throw m;
          return { id: u, problem: m instanceof Error ? m.message : String(m) };
        }
      })) };
    },
    featureDisplays(a, c, l = {}) {
      const f = pn(a), u = c?.length ? [...new Set(c)] : Mu(f);
      if (u.length > qt)
        throw new F("invalid-input", $`Exact commands are limited to ${qt} bodies.`);
      for (const h of u)
        if (f.nodes[h]?.kind !== "exact-feature" && f.nodes[h]?.kind !== "surface")
          throw new F("invalid-input", $`${h} is not an exact feature`);
      return s.warm(sn(f, u)), { kernel: o, features: u.map((h) => e.scope(() => {
        const d = { ...f, nodes: { ...f.nodes, [h]: { ...f.nodes[h], transform: Ge() } } }, m = Nm(e, d, h, { cache: /* @__PURE__ */ new Map() });
        return m ? { id: h, name: f.nodes[h].name, display: { ...m.display, sourceKey: m.display.sourceKey }, volume: 0, area: m.area } : { id: h, name: f.nodes[h].name, ...Yc(e, f, h, { ...l, breps: s }) };
      })) };
    },
    drawing(a, c, l = {}) {
      const { doc: f, targets: u } = r(a, c);
      return { kernel: o, ...il(e, f, u, { limits: l.limits, breps: s, fatal: an }) };
    },
    section(a, c, l, f = {}) {
      const { doc: u, targets: h } = r(a, c);
      return { kernel: o, ...ll(e, u, h, l, { limits: f.limits, breps: s, fatal: an }) };
    },
    faces(a, c, l = {}, f = !1) {
      const u = pn(a), h = [...new Set(c)];
      if (!h.length)
        throw new F("invalid-input", $("Name or select the bodies whose faces to list."));
      if (h.length > qt)
        throw new F("invalid-input", $`Exact commands are limited to ${qt} bodies.`);
      for (const p of h)
        if (!u.roots.includes(p))
          throw new F("invalid-input", $`Unknown object id: ${p}`);
      s.warm(sn(u, h));
      const d = { triangles: Ol }, m = (p, g, y) => {
        const v = e.bbox(p), M = hi({ min: [...v.min], max: [...v.max] });
        let x = dn(e, p, { tolerance: M, angleDeg: 15, faces: !0 });
        if (x?.bands && x.planarFallbacks && (x = dn(e, p, { tolerance: M, angleDeg: 15, bands: !1, faces: !0 })), !x?.faceOf || x.indices.length / 3 > y.triangles)
          return {};
        y.triangles -= x.indices.length / 3;
        const w = new Map(g.map((b, E) => [b.name, E])), T = e.topology(p).faces.map((b) => b.name ? w.get(b.name) ?? -1 : -1);
        return { mesh: { positions: Float32Array.from(x.positions), indices: Uint32Array.from(x.indices), face: Int32Array.from(x.faceOf, (b) => T[b] ?? -1) } };
      };
      return { kernel: o, bodies: h.map((p) => e.scope(() => {
        const g = Vn(), y = Yt(e, u, p, { named: !0, limits: l.limits, breps: s, notes: g }), v = /* @__PURE__ */ new Map(), M = e.topology(y), x = ol(g);
        let w = 0;
        for (const b of e0(M, g)) {
          if (!b.name || !Sn(b.name)) {
            w++;
            continue;
          }
          const E = v.get(b.name), A = x(b.name), P = { name: b.name, ...A ? { old: A } : {}, surface: b.surface, area: b.area, point: [...b.point], normal: [...b.normal], ...b.radius !== void 0 ? { radius: b.radius } : {}, ...b.axis ? { axis: { origin: [...b.axis.origin], direction: [...b.axis.direction] } } : {} };
          E ? v.set(b.name, { ...P.area > E.area ? P : E, area: E.area + P.area }) : v.set(b.name, P);
        }
        const S = [...v.values()];
        let T;
        if (M.edges.length <= es) {
          const b = Do(M), E = Do({ faces: M.faces.map((A) => ({ name: A.name && (x(A.name)?.name ?? A.name) })), edges: M.edges }, !0);
          T = Ga(M, g).flatMap((A, P) => {
            const C = M.edges[A], O = b[A].reference;
            if (!O)
              return [];
            const z = E[A].reference, N = C.faces.map((_) => x(M.faces[_].name)), I = z && N.some(Boolean) ? { name: Mi(z), sure: N.every((_) => !_ || _.sure) } : void 0, k = { name: Mi(O), ...I ? { old: I } : {}, number: P + 1, length: C.length };
            if (C.curve === "line" && C.points.length >= 2) {
              const _ = C.points[0], R = C.points[C.points.length - 1], B = [R[0] - _[0], R[1] - _[1], R[2] - _[2]], U = Math.hypot(B[0], B[1], B[2]);
              return U > 1e-12 ? [{ ...k, curve: "line", point: [_[0], _[1], _[2]], direction: [B[0] / U, B[1] / U, B[2] / U] }] : [];
            }
            return C.curve === "circle" && C.center && C.axis && C.radius !== void 0 ? [{ ...k, curve: "circle", point: [...C.center], direction: [...C.axis], radius: C.radius }] : [];
          });
        }
        return { id: p, name: u.nodes[p].name, faces: S, ...T ? { edges: T } : {}, unnamed: w, ...f ? m(y, S, d) : {} };
      })) };
    },
    importStep(a, c, l = {}) {
      const f = l.limits?.maxStepImportBytes;
      if (f !== void 0 && a.byteLength > f)
        throw new F("unsupported", Nr(c) ? $`${c} is ${(a.byteLength / 1048576).toFixed(1)} MiB; this device imports IGES files of up to ${Math.round(f / 1048576)} MiB. Import it on a computer.` : $`${c} is ${(a.byteLength / 1048576).toFixed(1)} MiB; this device imports STEP files of up to ${Math.round(f / 1048576)} MiB. Import it on a computer, or split the assembly.`);
      return Nr(c) ? { kernel: o, ...e.scope(() => yl(e, a, c, l.progress)) } : { kernel: o, ...e.scope(() => Qc(e, a, c, l.progress)) };
    },
    importFreecad(a, c, l = {}) {
      const f = l.limits?.maxStepImportBytes;
      if (f !== void 0 && a.byteLength > f)
        throw new F("unsupported", $`${c} is ${(a.byteLength / 1048576).toFixed(1)} MiB; this device imports FreeCAD files of up to ${Math.round(f / 1048576)} MiB. Import it on a computer.`);
      const u = e.scope(() => {
        const d = go(e, Number.MAX_SAFE_INTEGER);
        return xl(e, a, c, { lower: (m, p, g) => {
          const y = pn(m);
          return d.warm(sn(y, [p])), Yt(e, y, p, { named: g, limits: l.limits, breps: d });
        } }, { progress: l.progress });
      });
      let h = u.fragment;
      if (u.features.length)
        try {
          const d = this.featureDisplays(h, u.features, l).features;
          h = { ...h, nodes: { ...h.nodes } };
          for (const m of d) {
            const p = h.nodes[m.id];
            p?.kind === "exact-feature" && (h.nodes[m.id] = { ...p, display: m.display });
          }
        } catch (d) {
          if (an(d))
            throw d;
        }
      return { kernel: o, fragment: h, report: u.report, steps: u.steps };
    },
    importStepFeatures(a, c, l, f = {}) {
      const u = f.limits?.maxStepImportBytes;
      if (u !== void 0 && a.byteLength > u)
        throw new F("unsupported", $`${c} is ${(a.byteLength / 1048576).toFixed(1)} MiB; this device imports STEP files of up to ${Math.round(u / 1048576)} MiB. Import it on a computer, or split the assembly.`);
      const h = e.scope(() => {
        const m = go(e, Number.MAX_SAFE_INTEGER);
        return kl(e, a, c, { lower: (p, g, y) => {
          const v = pn(p);
          return m.warm(sn(v, [g])), Yt(e, v, g, { named: y, limits: f.limits, breps: m });
        } }, { usedParameters: l, progress: f.progress });
      });
      let d = h.fragment;
      if (h.exactFeatures.length)
        try {
          const m = this.featureDisplays(d, h.exactFeatures, f).features;
          d = { ...d, nodes: { ...d.nodes } };
          for (const p of m) {
            const g = d.nodes[p.id];
            g?.kind === "exact-feature" && (d.nodes[p.id] = { ...g, display: p.display });
          }
        } catch (m) {
          if (an(m))
            throw m;
        }
      return { kernel: o, fragment: d, report: h.report, features: h.features, bodies: h.bodies };
    },
    stepEvidence(a, c = {}) {
      if ("bytes" in a) {
        const v = c.limits?.maxStepImportBytes;
        if (v !== void 0 && a.bytes.byteLength > v)
          throw new F("unsupported", $`${a.file} is ${(a.bytes.byteLength / 1048576).toFixed(1)} MiB; this device reads STEP files of up to ${Math.round(v / 1048576)} MiB.`);
        return { kernel: o, evidence: e.scope(() => Or(e, a.bytes, a.file)) };
      }
      const l = this.measure(a.doc, a.ids, c), f = l.bodies.map((v) => {
        const M = this.exportStep(a.doc, [v.id], c).step, x = new TextEncoder().encode(M);
        return { id: v.id, bytes: x, evidence: e.scope(() => Or(e, x, v.name + ".step")) };
      });
      for (const v of f)
        if (v.evidence.bodies.length !== 1)
          throw new F("kernel-failure", $`The STEP file read back with ${v.evidence.bodies.length} bodies instead of ${1}.`);
      const u = (a.doc.title.replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, "-").trim().slice(0, 230) || "design") + ".step", h = new Uint8Array(f.reduce((v, M) => v + M.bytes.byteLength, 0));
      let d = 0;
      for (const v of f)
        h.set(v.bytes, d), d += v.bytes.byteLength;
      const m = f.map((v) => v.evidence.bodies[0]), p = {
        ...f[0].evidence,
        file: { name: u, bytes: h.byteLength, sha256: Gr(h), header: f[0].evidence.file.header },
        bodies: m,
        notes: f.flatMap((v) => v.evidence.notes),
        totals: { volumeMm3: m.reduce((v, M) => v + M.volumeMm3, 0), areaMm2: m.reduce((v, M) => v + M.areaMm2, 0), faces: m.reduce((v, M) => v + M.faces.total, 0), edges: m.reduce((v, M) => v + M.edges.total, 0) }
      }, g = (v, M) => Math.abs(v - M) / Math.max(Math.abs(v), 1e-12), y = l.bodies.map((v, M) => {
        const x = m[M], w = g(v.volume, x.volumeMm3), S = g(v.area, x.areaMm2);
        return { id: v.id, name: v.name, volumeMm3: v.volume, readVolumeMm3: x.volumeMm3, areaMm2: v.area, readAreaMm2: x.areaMm2, volumeDeviation: w, areaDeviation: S, pass: x.valid && w <= Fs && S <= Fs };
      });
      return { kernel: o, evidence: { ...p, roundTrip: { tolerance: Fs, bodies: y, pass: y.every((v) => v.pass) } } };
    },
    exportStep(a, c, l) {
      const f = r(a, c);
      return e.scope(() => {
        const { doc: u, targets: h, solids: d } = (() => {
          try {
            return i(f, l);
          } catch (y) {
            throw y instanceof Jn ? new Jn(y.bodyName, y.finding, y.wayOut, $("STEP export was stopped; nothing was written.")) : y;
          }
        })(), m = Qp(u, h);
        if (d.length > 1 && !m) {
          const y = d.reduce((M, x) => M + e.solidCount(x), 0), v = ii(e).union(d[0], ...d.slice(1));
          if (e.solidCount(v) !== y) {
            for (let M = 0; M < d.length; M++)
              for (let x = M + 1; x < d.length; x++)
                if (e.solidCount(e.union(d[M], d[x])) < e.solidCount(d[M]) + e.solidCount(d[x]))
                  throw new F("unsupported", $`${u.nodes[h[M]].name} and ${u.nodes[h[x]].name} touch or overlap, so one STEP file would merge them. Export them separately or combine them first.`);
            throw new F("unsupported", $("Selected bodies touch or overlap, so one STEP file would merge them. Export them separately or combine them first."));
          }
        }
        const p = e.exportStep(h.map((y, v) => {
          const M = { name: u.nodes[y].name, color: qp(u.nodes[y].color) }, x = m?.get(y);
          return m ? x ? { ...M, solid: d[h.indexOf(x.source)], placement: x.placement } : { ...M, solid: d[v], placement: Jp } : { ...M, solid: d[v] };
        }), h.length > 1 && t0(u.title) ? { product: u.title } : {}), g = new TextEncoder().encode(p).byteLength;
        if (g > Cl)
          throw new F("unsupported", $("The STEP file exceeds 64 MiB."));
        return { kernel: o, bodies: h.map((y) => ({ id: y, name: u.nodes[y].name })), step: p, bytes: g };
      });
    }
  };
}
let Go;
function zl(e = {}) {
  const { mesh: t, ...n } = e;
  return Go ?? (Go = Promise.all([Yh(n), t ?? import("../dist-S9EpUiw5.js").then((o) => o.createGeometryKernel())]).then(([o, s]) => Dl(o, s), (o) => {
    throw Go = void 0, o;
  })), Go;
}
function an(e) {
  for (let t = e, n = 0; t && n < 8; t = t.cause, n++) {
    if (typeof WebAssembly < "u" && t instanceof WebAssembly.RuntimeError || t instanceof RangeError && /memory|allocat/i.test(t.message))
      return !0;
    const o = t instanceof Error ? t.message : typeof t == "string" ? t : "";
    if (/\bAborted\(|out of memory|memory access out of bounds|bad_alloc|Cannot enlarge memory|memory may be damaged|kernel crashed/i.test(o))
      return !0;
  }
  return !1;
}
const n0 = (e) => {
  if (!e.section)
    throw new F("invalid-input", $("Give the section axis and up to five cut positions."));
  return e.section;
}, jo = (e) => {
  const t = e.step?.bytes;
  if (t instanceof Uint8Array)
    return t;
  if (t instanceof ArrayBuffer)
    return new Uint8Array(t);
  throw new F("invalid-input", $("Give the STEP file to import."));
};
function o0(e, t) {
  if (!t.freeform)
    throw new F("invalid-input", $("Give the cage to build."));
  const { cage: n, thickness: o, name: s } = t.freeform, r = _l(e.kernel, n, { ...o !== void 0 ? { thickness: o } : {}, ...s ? { name: s } : {} });
  return { body: r.body, kind: r.kind, pieces: r.pieces, checks: r.checks, buildMs: r.timing.buildMs, checkMs: r.timing.checkMs };
}
function Ll(e, t, n = 0, o = {}) {
  const s = performance.now();
  return { ...t.operation === "measure" ? { operation: "measure", ...e.measure(t.document, t.bodies, o) } : t.operation === "feature-display" ? { operation: "feature-display", ...e.featureDisplays(t.document, t.bodies, o) } : t.operation === "edge-names" ? { operation: "edge-names", ...e.edgeNames(t.document, t.bodies, o) } : t.operation === "flat-pattern" ? { operation: "flat-pattern", ...e.flatPatterns(t.document, t.bodies, t.flat ?? {}, o) } : t.operation === "edges" ? { operation: "edges", ...e.edges(t.document, t.bodies, o) } : t.operation === "drawing" ? { operation: "drawing", ...e.drawing(t.document, t.bodies, o) } : t.operation === "section" ? { operation: "section", ...e.section(t.document, t.bodies, n0(t), o) } : t.operation === "import-step" ? { operation: "import-step", ...e.importStep(jo(t), t.step.name, o) } : t.operation === "import-freecad" ? { operation: "import-freecad", ...e.importFreecad(jo(t), t.step.name, o) } : t.operation === "import-step-features" ? { operation: "import-step-features", ...e.importStepFeatures(jo(t), t.step.name, Object.keys(t.document.parametric?.parameters ?? {}), o) } : t.operation === "faces" ? { operation: "faces", ...e.faces(t.document, t.bodies, o, t.faceMesh === !0) } : t.operation === "freeform" ? { operation: "freeform", kernel: e.info, ...o0(e, t) } : t.operation === "step-evidence" ? { operation: "step-evidence", ...e.stepEvidence(t.step ? { bytes: jo(t), file: t.step.name } : { doc: t.document, ids: t.bodies }, o) } : { operation: "export-step", ...e.exportStep(t.document, t.bodies, o) }, timing: { loadMs: n, runMs: performance.now() - s, memoryBytes: e.kernel.memory().heap } };
}
function s0(e = {}) {
  const { limits: t, ...n } = e, o = { ...t && typeof t.maxMemoryBytes == "number" && typeof t.requestTimeoutMs == "number" ? Bc(t) : {}, ...n }, s = () => new Error($("Request cancelled"));
  return {
    async run(r, i) {
      if (i?.aborted)
        throw s();
      const a = performance.now(), c = await zl(o), l = performance.now();
      if (i?.aborted || (await new Promise((u) => setTimeout(u, 0)), i?.aborted))
        throw s();
      const f = Ll(c, r, l - a, { limits: t });
      if (i?.aborted)
        throw s();
      return f;
    }
  };
}
var c0 = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  CURVED_EDGE_WEIGHT: ei,
  CrossCheckError: Jn,
  EXACT_KERNEL_ID: Ec,
  EXACT_KERNEL_PACKAGE: vc,
  EXACT_KERNEL_VERSION: $c,
  EXACT_LIMITS_DESKTOP: Ad,
  EXACT_LIMITS_NONE: Id,
  EXACT_LIMITS_TABLET: zc,
  ExactKernelError: F,
  ExactLoweringError: jn,
  IGES_ENTITY_NAMES: ml,
  MANY_LOOPS: Oc,
  MAX_DRAWING_EDGES: vr,
  MAX_DRAWING_FACES: Mr,
  MAX_DRAWING_TRIANGLES: ps,
  MAX_EXACT_BODIES: qt,
  MAX_IGES_BODIES: Zo,
  MAX_IGES_ENTITIES: Sr,
  MAX_IGES_FACES: qo,
  MAX_IGES_IMPORT_BYTES: Er,
  MAX_IGES_INSTANCES: Tr,
  MAX_IGES_POLES: wn,
  MAX_LISTED_EDGES: es,
  MAX_PICK_TRIANGLES: Ol,
  MAX_POLYHEDRON_FACES: hr,
  MAX_RECOGNISED_FACES: kr,
  MAX_SECTION_EDGES: $r,
  MAX_SECTION_PLANES: al,
  MAX_STEP_BYTES: Cl,
  MIN_EXACT_SEGMENTS: fr,
  buildFreeform: _l,
  cadScript: yd,
  checkExactFeatureCost: Gc,
  checkedKernel: ii,
  compareSolids: Vt,
  compareWithMesh: Jc,
  createBrepCache: go,
  createExactBackend: zl,
  createExactBackendFromKernel: Dl,
  createInThreadExactHost: s0,
  displayMesh: gr,
  displayTessellation: tn,
  drawingMeshTolerance: hi,
  evaluateCadScript: bd,
  exactDrawingBody: rl,
  exactDrawingData: il,
  exactFeatureCost: Uc,
  exactFeatureDisplay: Yc,
  exactGuardSeconds: Lc,
  exactKernelIdentity: Sc,
  exactKernelOptions: Bc,
  exactSectionData: ll,
  exactTargets: Fl,
  faceNotes: Vn,
  facewiseMesh: dn,
  featureEdges: ui,
  guardKernel: Zc,
  igesToStep: gl,
  importFreecadFile: xl,
  importIgesBodies: yl,
  importStepBodies: Qc,
  importStepFeatures: kl,
  isFatalExactError: an,
  isGuarded: im,
  isIgesFileName: Nr,
  lowerCodeShape: Ss,
  lowerDocumentBody: ks,
  lowerDocumentNode: Yt,
  readIges: fl,
  readStoredBody: Ns,
  resolveExactLimits: Nd,
  resolveFeatureEdges: bo,
  revolveProfile: Qr,
  runExactRequest: Ll,
  sectionEdges: cl,
  sketchProfile: uo,
  stepFeatureReport: Pl,
  stepFileEvidence: Or,
  stepHoles: Hp,
  storedBody: vt,
  triangulatePolygon: Rc
});
export {
  Ru as a,
  c0 as b,
  ho as c,
  a0 as i,
  qu as p,
  tc as r,
  Bu as s
};
