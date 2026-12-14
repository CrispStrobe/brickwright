import { t as l } from "./geometry.worker-B9zynb_2.js";
import { c as ot, T as rt, a as Ve } from "./printability-CV3l6WYJ.js";
const ct = 1, lt = Object.freeze(["fdm", "cnc", "laser", "molding", "sheet-metal"]), He = Object.freeze(["+x", "-x", "+y", "-y", "+z", "-z"]), ft = Object.freeze({
  process: "cnc",
  exact: !0,
  nozzleMm: 0.4,
  minHoleMm: 2,
  maxOverhangDeg: 45,
  maxBridgeMm: 10,
  bedSizeMm: Object.freeze({ x: 220, y: 220, z: 250 }),
  toolDiameterMm: 6,
  approachAxes: Object.freeze(["+z"]),
  maxUndercutAreaMm2: 1,
  maxPocketDepthRatio: 4,
  dogbones: !1,
  pullAxis: "+z",
  minDraftDeg: 1,
  wallVariation: 0.4,
  edgeBreak: "none",
  minBendRadiusRatio: 1,
  minFlangeThicknesses: 4,
  minDrillMm: 1,
  kFactor: 0.44
}), re = (e, n = 1e5) => typeof e == "number" && Number.isFinite(e) && e > 0 && e <= n;
function ht(e = {}) {
  const n = ft, t = { ...n, ...Object.fromEntries(Object.entries(e).filter(([, r]) => r !== void 0)), bedSizeMm: { ...n.bedSizeMm, ...e.bedSizeMm } };
  if (!lt.includes(t.process))
    throw new RangeError(l("Choose the process fdm, cnc, laser, molding or sheet-metal."));
  for (const [r, u] of [["nozzleMm", t.nozzleMm], ["minHoleMm", t.minHoleMm], ["maxBridgeMm", t.maxBridgeMm], ["toolDiameterMm", t.toolDiameterMm], ["minDrillMm", t.minDrillMm], ["bedSizeMm.x", t.bedSizeMm.x], ["bedSizeMm.y", t.bedSizeMm.y], ["bedSizeMm.z", t.bedSizeMm.z]])
    if (!re(u))
      throw new RangeError(l`${r} must be a positive number of millimetres.`);
  for (const [r, u] of [["minWallMm", t.minWallMm], ["maxWallMm", t.maxWallMm], ["minRadiusMm", t.minRadiusMm], ["maxRadiusMm", t.maxRadiusMm]])
    if (u !== void 0 && !re(u))
      throw new RangeError(l`${r} must be a positive number of millimetres.`);
  if (!(typeof t.maxUndercutAreaMm2 == "number" && t.maxUndercutAreaMm2 >= 0 && Number.isFinite(t.maxUndercutAreaMm2)))
    throw new RangeError(l("The tolerated undercut area must be zero or more square millimetres."));
  if (!(t.maxOverhangDeg > 0 && t.maxOverhangDeg < 90))
    throw new RangeError(l("The overhang angle must be between 0 and 90 degrees."));
  if (!re(t.minBendRadiusRatio, 100))
    throw new RangeError(l("The bend radius ratio must be a positive number of sheet thicknesses."));
  if (!(typeof t.kFactor == "number" && t.kFactor > 0 && t.kFactor <= 0.5))
    throw new RangeError(l("The K-factor must be more than 0 and at most 0.5."));
  if (!re(t.minFlangeThicknesses, 1e3))
    throw new RangeError(l("The flange length must be a positive number of sheet thicknesses."));
  if (!re(t.maxPocketDepthRatio, 1e3))
    throw new RangeError(l("The pocket depth ratio must be a positive number of tool diameters."));
  if (!(typeof t.minDraftDeg == "number" && t.minDraftDeg >= 0 && t.minDraftDeg < 45))
    throw new RangeError(l("The draft angle must be from 0 to 45 degrees."));
  if (!(typeof t.wallVariation == "number" && t.wallVariation > 0 && t.wallVariation < 1))
    throw new RangeError(l("The wall variation must be a fraction between 0 and 1."));
  if (!He.includes(t.pullAxis))
    throw new RangeError(l("The pull direction is +x, -x, +y, -y, +z or -z."));
  if (t.minWallMm !== void 0 && t.maxWallMm !== void 0 && t.minWallMm > t.maxWallMm)
    throw new RangeError(l("The minimum wall is thicker than the maximum wall."));
  if (t.minRadiusMm !== void 0 && t.maxRadiusMm !== void 0 && t.minRadiusMm > t.maxRadiusMm)
    throw new RangeError(l("The minimum radius is larger than the maximum radius."));
  if (!["none", "external", "internal", "all"].includes(t.edgeBreak))
    throw new RangeError(l("Edge breaks are none, external, internal or all."));
  const o = [...new Set(t.approachAxes)];
  if (!o.length || o.some((r) => !He.includes(r)))
    throw new RangeError(l("Tool approach axes are +x, -x, +y, -y, +z or -z."));
  return Object.freeze({ ...t, exact: t.exact !== !1, dogbones: t.dogbones === !0, approachAxes: Object.freeze(o), bedSizeMm: Object.freeze({ ...t.bedSizeMm }) });
}
const Ee = 25, dt = 6e3, Ke = 4e4, Re = 1e-4, ut = 0.5, mt = 12, H = 0.98, ae = 0.2, V = 1e-6, gt = 0.035, fe = Math.PI / 180, y = (e, n) => [e[0] - n[0], e[1] - n[1], e[2] - n[2]], I = (e, n) => [e[0] + n[0], e[1] + n[1], e[2] + n[2]], N = (e, n) => [e[0] * n, e[1] * n, e[2] * n], w = (e, n) => e[0] * n[0] + e[1] * n[1] + e[2] * n[2], G = (e, n) => [e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]], P = (e) => Math.hypot(e[0], e[1], e[2]), C = (e) => {
  const n = P(e);
  return n > 0 ? [e[0] / n, e[1] / n, e[2] / n] : [0, 0, 0];
}, pt = (e, n) => Math.acos(Math.min(1, Math.max(-1, w(e, n)))), g = (e) => Number(e.toFixed(3)).toLocaleString(void 0, { maximumFractionDigits: 3 }), Xe = { "+x": [1, 0, 0], "-x": [-1, 0, 0], "+y": [0, 1, 0], "-y": [0, -1, 0], "+z": [0, 0, 1], "-z": [0, 0, -1] }, le = (e, n) => [e.positions[3 * n], e.positions[3 * n + 1], e.positions[3 * n + 2]], Z = (e, n) => [le(e, e.indices[3 * n]), le(e, e.indices[3 * n + 1]), le(e, e.indices[3 * n + 2])], X = (e, n) => [e.normal[3 * n], e.normal[3 * n + 1], e.normal[3 * n + 2]], Y = (e, n) => [e.centroid[3 * n], e.centroid[3 * n + 1], e.centroid[3 * n + 2]];
function Ye(e, n, t) {
  const o = n.length / 3, r = new Float64Array(3 * o), u = new Float64Array(3 * o), p = new Float64Array(o), x = { positions: e, indices: n };
  let M = 0;
  const h = [1 / 0, 1 / 0, 1 / 0], c = [-1 / 0, -1 / 0, -1 / 0];
  for (let s = 0; s < o; s++) {
    const [f, i, m] = Z(x, s), a = G(y(i, f), y(m, f)), d = P(a);
    M += w(f, G(i, m)) / 6;
    for (const b of [f, i, m])
      for (let k = 0; k < 3; k++)
        h[k] = Math.min(h[k], b[k]), c[k] = Math.max(c[k], b[k]);
    d > 0 && r.set([a[0] / d, a[1] / d, a[2] / d], 3 * s), u.set([(f[0] + i[0] + m[0]) / 3, (f[1] + i[1] + m[1]) / 3, (f[2] + i[2] + m[2]) / 3], 3 * s), p[s] = d / 2;
  }
  if (M < 0)
    for (let s = 0; s < r.length; s++)
      r[s] = -r[s];
  return { positions: e, indices: n, normal: r, centroid: u, area: p, count: o, bvh: new rt({ vertices: e, triangles: n }), diagonal: o ? P(y(c, h)) : 0, ...t ? { faceOf: t } : {} };
}
function Ae(e) {
  if (!e.axis)
    return 1;
  const n = C(e.axis.direction), t = y(e.point, e.axis.origin), o = y(t, N(n, w(t, n)));
  return w(e.normal, o) >= 0 ? 1 : -1;
}
function xe(e, n, t) {
  const o = C(n), r = y(t, e);
  return C(y(r, N(o, w(r, o))));
}
function De(e, n, t) {
  const o = e.faces[n];
  switch (o.surface) {
    case "plane":
      return [...o.normal];
    case "cylinder":
      return o.axis ? N(xe(o.axis.origin, o.axis.direction, t), Ae(o)) : void 0;
    case "cone": {
      if (!o.axis)
        return;
      const r = C(o.axis.direction), u = xe(o.axis.origin, r, o.point), p = w(o.normal, u), x = w(o.normal, r);
      return C(I(N(xe(o.axis.origin, r, t), p), N(r, x)));
    }
    case "sphere": {
      if (!o.axis)
        return;
      const r = o.axis.origin, u = w(o.normal, y(o.point, r)) >= 0 ? 1 : -1;
      return N(C(y(t, r)), u);
    }
    case "torus": {
      if (!o.axis || o.radius === void 0)
        return;
      const r = o.axis.origin, u = C(o.axis.direction), p = [1, -1].map((f) => ({ s: f, c: y(o.point, N(o.normal, f * o.radius)) })), { s: x, c: M } = p.sort((f, i) => Math.abs(w(y(f.c, r), u)) - Math.abs(w(y(i.c, r), u)))[0], h = y(M, r), c = P(y(h, N(u, w(h, u)))), s = I(r, N(xe(r, u, t), c));
      return N(C(y(t, s)), x);
    }
    default:
      return;
  }
}
function ke(e, n, t) {
  let o = -1, r = 1 / 0;
  for (const u of e.faceTris[n] ?? []) {
    const [p, x, M] = Z(e.surface, u), h = Ve(t, p, x, M), c = P(y(h, t));
    c < r && (r = c, o = u);
  }
  return o;
}
function Ue(e, n, t) {
  const o = De(e.body, n, t);
  if (o && P(o) > 0)
    return { n: o, exact: !0 };
  const r = ke(e, n, t);
  return { n: r >= 0 ? X(e.surface, r) : [...e.body.faces[n].normal], exact: !1 };
}
const xt = (e, n) => {
  const t = Math.max(1, e.radius);
  if (Math.abs(e.radius - n.radius) > 1e-6 * t || P(G(e.direction, n.direction)) > 1e-6)
    return !1;
  const o = y(n.origin, e.origin);
  return P(y(o, N(e.direction, w(o, e.direction)))) < 1e-5 * t;
};
function bt(e) {
  const n = Ye(e.mesh.positions, e.mesh.indices, e.mesh.faceOf), t = e.faces.map(() => []), o = e.faces.map(() => 0);
  for (let c = 0; c < n.count; c++) {
    const s = e.mesh.faceOf[c];
    t[s]?.push(c), o[s] += n.area[c];
  }
  const r = e.faces.map(() => []);
  e.edges.forEach((c, s) => new Set(c.faces).forEach((f) => r[f]?.push(s)));
  const u = { body: e, surface: n, faceTris: t }, p = [], x = /* @__PURE__ */ new Map();
  e.faces.forEach((c, s) => {
    if (c.surface !== "cylinder" || !c.axis || c.radius === void 0)
      return;
    const f = { radius: c.radius, origin: [...c.axis.origin], direction: C(c.axis.direction) };
    let i = p.find((m) => xt(m, f) && m.concave === Ae(c) < 0);
    i || (i = { faces: [], ...f, concave: Ae(c) < 0, full: !1, hMin: 1 / 0, hMax: -1 / 0, span: 0 }, p.push(i)), i.faces.push(s), x.set(s, i);
  });
  for (let c = 0; c < p.length; c++) {
    const s = p[c], f = s.direction, i = C(G(Math.abs(f[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], f)), m = G(f, i), a = new Uint8Array(720);
    let d = 1 / 0, b = -1 / 0;
    for (const R of s.faces)
      for (const A of t[R]) {
        const v = Z(n, A).map((F) => {
          const z = y(F, s.origin), W = w(z, f);
          return d = Math.min(d, W), b = Math.max(b, W), (Math.atan2(w(z, m), w(z, i)) + 2 * Math.PI) % (2 * Math.PI);
        }).sort((F, z) => F - z), S = [v[1] - v[0], v[2] - v[1], v[0] + 2 * Math.PI - v[2]], T = S.indexOf(Math.max(...S)), D = v[(T + 1) % 3], B = 2 * Math.PI - S[T];
        for (let F = 0; F < 720; F++)
          ((F + 0.5) * Math.PI / 360 - D + 4 * Math.PI) % (2 * Math.PI) <= B && (a[F] = 1);
      }
    const k = (720 - a.reduce((R, A) => R + A, 0)) * Math.PI / 360, $ = { ...s, full: k < gt, hMin: d, hMax: b, span: 2 * Math.PI - k };
    p[c] = $;
    for (const R of $.faces)
      x.set(R, $);
  }
  const M = (c, s) => {
    const f = e.faces[c], i = e.faces[s];
    return x.get(c) && x.get(c) === x.get(s) ? !0 : f.surface === "plane" && i.surface === "plane" ? w(f.normal, i.normal) > 1 - 1e-9 && Math.abs(w(f.normal, y(i.point, f.point))) < 1e-6 : f.surface === i.surface && f.surface !== "plane" && f.axis && i.axis && f.radius !== void 0 && f.radius === i.radius ? P(y(f.axis.origin, i.axis.origin)) < 1e-6 && P(G(C(f.axis.direction), C(i.axis.direction))) < 1e-6 : !1;
  }, h = e.edges.map((c, s) => {
    const f = c.points.length / 3, i = (U) => [c.points[3 * U], c.points[3 * U + 1], c.points[3 * U + 2]], m = Math.floor((f - 1) / 2), a = f === 2 ? N(I(i(0), i(1)), 0.5) : i(m), d = C(y(i(Math.min(m + 1, f - 1)), i(Math.max(m - 1, 0)))), b = y(i(f - 1), i(0)), k = P(b), $ = c.curve === "line" || !c.closed && k > 1e-9 && Array.from({ length: f }, (U, L) => L).every((U) => {
      const L = y(i(U), i(0));
      return P(y(L, N(b, w(L, b) / k ** 2))) < 1e-6 * Math.max(1, k);
    });
    if (c.faces.length !== 2 || c.faces[0] === c.faces[1])
      return { index: s, kind: "seam", point: a, tangent: d, angleDeg: 0, approximate: !1, line: $ };
    const [R, A] = c.faces;
    if (M(R, A))
      return { index: s, kind: "seam", point: a, tangent: d, angleDeg: 0, approximate: !1, line: $ };
    const v = Ue(u, R, a), S = Ue(u, A, a), T = pt(v.n, S.n) / fe, D = !v.exact || !S.exact, B = [v.n, S.n];
    if (T < (D ? mt : ut))
      return { index: s, kind: "tangent", point: a, tangent: d, normals: B, angleDeg: T, approximate: D, line: $ };
    const F = ke(u, R, a), z = ke(u, A, a), W = (F >= 0 ? w(S.n, y(Y(n, F), a)) : 0) + (z >= 0 ? w(v.n, y(Y(n, z), a)) : 0);
    return { index: s, kind: W > 0 ? "concave" : "convex", point: a, tangent: d, normals: B, angleDeg: T, approximate: D, line: $ };
  });
  return { body: e, surface: n, faceTris: t, faceArea: o, faceEdges: r, edges: h, cylinders: p, cylinderOf: x };
}
function ee(e, n) {
  const t = [];
  for (const o of n.slice(0, dt))
    for (const r of Z(e, o))
      t.push(r[0], r[1], r[2]);
  return t;
}
const he = (e, n) => Array.from(e.body.edges[n].points);
function j(e, n, t = {}) {
  return { lines: [...[...new Set(n.flatMap((r) => e.faceEdges[r]))].map((r) => he(e, r)), ...t.lines ?? []], triangles: ee(e.surface, n.flatMap((r) => e.faceTris[r])), points: [...t.points ?? []] };
}
const Ze = (e, n) => ({ lines: n.map((t) => he(e, t)), triangles: [], points: [] }), O = (e) => [e[0], e[1], e[2]];
function q(e, n) {
  let t = 0;
  const o = [0, 0, 0];
  for (const r of n)
    for (const u of e.faceTris[r]) {
      const p = e.surface.area[u];
      t += p;
      for (let x = 0; x < 3; x++)
        o[x] += p * e.surface.centroid[3 * u + x];
    }
  return t > 0 ? N(o, 1 / t) : [...e.body.faces[n[0]].point];
}
function E(e, n, t, o, r, u = [], p = {}) {
  return { id: e, label: n, status: o, summary: r, geometry: t, ...p, findings: u.slice(0, Ee), more: Math.max(0, u.length - Ee) };
}
const _ = (e, n, t, o) => E(e, n, t, "not-checked", o);
function Se(e, n, t) {
  const o = e.faces[n];
  if (o.surface === "plane")
    return y(t, N(o.normal, w(o.normal, y(t, o.point))));
  if (o.surface === "cylinder" && o.axis && o.radius !== void 0) {
    const r = C(o.axis.direction), u = y(t, o.axis.origin), p = w(u, r), x = y(u, N(r, p));
    return P(x) > 0 ? I(I(o.axis.origin, N(r, p)), N(C(x), o.radius)) : t;
  }
  if (o.surface === "sphere" && o.axis && o.radius !== void 0) {
    const r = y(t, o.axis.origin);
    return P(r) > 0 ? I(o.axis.origin, N(C(r), o.radius)) : t;
  }
  return t;
}
function Mt(e, n, t, o, r) {
  const u = e.faces[n], p = 4 * e.tolerance + 1e-6, x = (h) => {
    const c = h.filter(Number.isFinite).sort((s, f) => Math.abs(s - r) - Math.abs(f - r))[0];
    return c !== void 0 && Math.abs(c - r) <= p ? c : r;
  };
  if (u.surface === "plane") {
    const h = w(u.normal, o);
    return Math.abs(h) < 1e-12 ? r : x([w(u.normal, y(u.point, t)) / h]);
  }
  const M = (h, c, s) => {
    const f = c * c - 4 * h * s;
    if (h < 1e-15 || f < 0)
      return [];
    const i = Math.sqrt(f);
    return [(-c - i) / (2 * h), (-c + i) / (2 * h)];
  };
  if (u.surface === "cylinder" && u.axis && u.radius !== void 0) {
    const h = C(u.axis.direction), c = y(t, u.axis.origin), s = y(o, N(h, w(o, h))), f = y(c, N(h, w(c, h)));
    return x(M(w(s, s), 2 * w(s, f), w(f, f) - u.radius ** 2));
  }
  if (u.surface === "sphere" && u.axis && u.radius !== void 0) {
    const h = y(t, u.axis.origin);
    return x(M(w(o, o), 2 * w(o, h), w(h, h) - u.radius ** 2));
  }
  return r;
}
function Te(e, n, t = {}) {
  const o = t.budget ?? Ke, r = [];
  for (let i = 0; i < e.count; i++)
    e.area[i] > 1e-12 && (!t.filter || t.filter(i)) && r.push(i);
  const u = r.map((i) => {
    const [m, a, d] = Z(e, i);
    return Math.max(P(y(a, m)), P(y(d, a)), P(y(m, d)));
  });
  let p = Math.max(n, e.diagonal / 200, 1e-3);
  const x = () => u.map((i) => Math.min(12, Math.max(1, Math.ceil(i / p))));
  let M = x();
  for (; M.reduce((i, m) => i + m * (m + 1) / 2, 0) > o && p < e.diagonal; )
    p *= 1.5, M = x();
  const h = t.model;
  let c = 1 / 0, s = 0;
  const f = [];
  return r.forEach((i, m) => {
    const [a, d, b] = Z(e, i), k = M[m], $ = y(d, a), R = y(b, a);
    for (let A = 0; A < k; A++)
      for (let v = 0; A + v < k; v++) {
        if (s >= o * 1.2)
          return;
        const S = I(a, I(N($, (A + 1 / 3) / k), N(R, (v + 1 / 3) / k))), T = h ? h.body.mesh.faceOf[i] : -1, D = h ? Se(h.body, T, S) : S, B = (h ? De(h.body, T, D) : void 0) ?? X(e, i), F = N(B, -1), z = y(D, N(B, Re));
        s++;
        const W = e.bvh.raycast(z, F, { tMin: Re, skipTri: i });
        if (!W)
          continue;
        const U = h ? Mt(h.body, h.body.mesh.faceOf[W.triIndex], z, F, W.t) : W.t, L = U + Re;
        if (!t.collect && L >= c && L >= n)
          continue;
        const te = I(z, N(F, U / 2));
        if (e.bvh.pointInside(te)) {
          if (t.collect) {
            const ue = Math.min(L, 2 * (e.bvh.closestPoint(te)?.distance ?? 1 / 0));
            t.collect.push({ thickness: ue, from: D, to: I(z, N(F, U)), tri: i, hitTri: W.triIndex, weight: e.area[i] / (k * (k + 1) / 2) });
          }
          c = Math.min(c, L), L < n - 1e-9 && f.push({ thickness: L, from: D, to: I(z, N(F, U)), tri: i, hitTri: W.triIndex });
        }
      }
  }), { thinnest: c, samples: s, thin: f };
}
function kt(e, n, t, o) {
  const r = e.body.faces[n], u = e.body.faces[t], p = 2 * e.body.tolerance + 1e-6, x = (i, m) => {
    const a = ke(e, i, m);
    if (a < 0)
      return !1;
    const [d, b, k] = Z(e.surface, a);
    return P(y(Ve(m, d, b, k), m)) <= p;
  }, M = (i, m, a) => i > 0 && i <= o.thickness + 1e-6 && x(n, m) && x(t, a) ? { thickness: i, from: m, to: a } : void 0, h = (i) => {
    const m = e.cylinderOf.get(i);
    return m && m.concave ? m : void 0;
  };
  if (r.surface === "plane" && u.surface === "plane") {
    if (w(r.normal, u.normal) > -1 + 1e-9)
      return;
    const i = Math.abs(w(r.normal, y(u.point, r.point))), m = Se(e.body, n, o.from);
    return M(i, m, y(m, N(r.normal, i)));
  }
  const c = (i, m, a) => {
    const d = e.body.faces[i], b = h(m);
    if (!b || Math.abs(w(d.normal, b.direction)) > 1e-9)
      return;
    const k = a ? o.from : o.to, $ = w(y(k, b.origin), b.direction), R = I(b.origin, N(b.direction, $)), A = w(d.normal, y(d.point, R)), v = N(d.normal, Math.sign(A)), S = y(R, N(d.normal, w(d.normal, y(R, d.point)))), T = I(R, N(v, b.radius)), D = Math.abs(A) - b.radius;
    return a ? M(D, T, S) : M(D, S, T);
  };
  if (r.surface === "plane" && u.surface === "cylinder")
    return c(n, t, !1);
  if (r.surface === "cylinder" && u.surface === "plane")
    return c(t, n, !0);
  const s = h(n), f = h(t);
  if (s && f && P(G(s.direction, f.direction)) < 1e-9) {
    const i = w(y(o.from, s.origin), s.direction), m = I(s.origin, N(s.direction, i)), a = y(f.origin, m), d = y(f.origin, N(s.direction, w(a, s.direction))), b = C(y(d, m));
    return M(P(y(d, m)) - s.radius - f.radius, I(m, N(b, s.radius)), y(d, N(b, f.radius)));
  }
}
function Me(e, n, t, o, r, u = {}) {
  const p = r ? "exact" : "mesh", x = Te(t, o, { model: r, filter: u.filter }), { samples: M, thin: h } = x;
  let c = x.thinnest;
  if (!M)
    return _(e, n, p, l("No faces to measure."));
  h.sort((a, d) => a.thickness - d.thickness);
  const s = [];
  for (const a of h) {
    const d = r ? [r.body.mesh.faceOf[a.tri], r.body.mesh.faceOf[a.hitTri]].sort((k, $) => k - $).join("|") : "", b = r ? s.find((k) => k.key === d) : s.find((k) => P(y(k.worst.from, a.from)) < 2 * o);
    b ? (b.tris.add(a.tri), b.tris.add(a.hitTri)) : s.push({ key: d, worst: a, tris: /* @__PURE__ */ new Set([a.tri, a.hitTri]) });
  }
  let f = c;
  const i = s.map(({ key: a, worst: d, tris: b }) => {
    const k = r ? [...new Set(a.split("|").map(Number))] : void 0, $ = r ? [r.body.mesh.faceOf[d.tri], r.body.mesh.faceOf[d.hitTri]] : void 0, R = r && $ && $[0] !== $[1] ? kt(r, $[0], $[1], d) : void 0, A = R ? { ...d, ...R } : d;
    f = Math.min(f, A.thickness);
    const v = { lines: [[...A.from, ...A.to]], points: [...A.from, ...A.to] };
    return {
      text: R ? l`${g(A.thickness)} mm thick (limit ${g(o)} mm), exact between the two faces` : l`${g(A.thickness)} mm thick (limit ${g(o)} mm)`,
      value: A.thickness,
      location: O(A.from),
      ...k ? { faces: k } : {},
      mark: r && k ? j(r, k, v) : { ...v, triangles: ee(t, [...b]) }
    };
  });
  i.sort((a, d) => (a.value ?? 0) - (d.value ?? 0)), c = f;
  const m = u.what ?? l("Walls");
  return Number.isFinite(c) ? i.length ? E(e, n, p, u.status ?? "fail", l`${m} as thin as ${g(c)} mm, below ${g(o)} mm, in ${i.length} places (${M} samples).`, i, { value: c, limit: o, unit: "mm" }) : E(e, n, p, "pass", l`${m} are at least ${g(o)} mm; thinnest ${g(c)} mm (${M} samples).`, [], { value: c, limit: o, unit: "mm" }) : E(e, n, p, "info", l`No opposite wall found within the part (${M} samples).`, [], { limit: o, unit: "mm" });
}
function $t(e) {
  const { body: n, edges: t } = e, o = [], r = [], u = /* @__PURE__ */ new Set(), p = (c) => e.faceEdges[c].some((s) => t[s].kind === "tangent"), x = /* @__PURE__ */ new Set();
  n.faces.forEach((c, s) => {
    if (x.has(s) || c.radius === void 0 || !["cylinder", "torus", "sphere"].includes(c.surface))
      return;
    const f = e.cylinderOf.get(s);
    if (f?.full)
      return;
    const i = f ? f.faces : [s];
    i.forEach((m) => x.add(m)), i.some(p) && o.push({ faces: i, radius: c.radius, convex: f ? !f.concave : Qe(n, s), surface: c.surface });
  });
  const M = (c) => t[c].kind === "convex" && t[c].angleDeg >= 10 && t[c].angleDeg <= 80;
  n.faces.forEach((c, s) => {
    const f = e.faceEdges[s];
    if (c.surface === "plane") {
      const i = f.filter((m) => t[m].line && M(m)).sort((m, a) => n.edges[a].length - n.edges[m].length);
      for (let m = 0; m < i.length; m++)
        for (let a = m + 1; a < i.length; a++) {
          const d = t[i[m]], b = t[i[a]];
          if (Math.abs(w(d.tangent, b.tangent)) < 0.999)
            continue;
          const k = y(b.point, d.point), $ = P(y(k, N(d.tangent, w(k, d.tangent))));
          if (!($ <= 0 || $ >= 0.5 * Math.min(n.edges[i[m]].length, n.edges[i[a]].length) || [i[m], i[a]].map((A) => n.edges[A].faces.find((v) => v !== s)).some((A) => e.faceArea[A] <= e.faceArea[s]))) {
            r.push({ face: s, rails: [i[m], i[a]], widthMm: $ }), u.add(i[m]), u.add(i[a]);
            return;
          }
        }
    } else if (c.surface === "cone") {
      const i = f.filter((m) => t[m].kind !== "seam");
      i.length && i.every(M) && i.some((m) => n.edges[m].curve === "circle") && (r.push({ face: s, rails: i }), i.forEach((m) => u.add(m)));
    }
  });
  const h = new Set(r.map((c) => c.face));
  return e.edges.forEach((c) => {
    const s = n.edges[c.index].faces;
    s.length === 2 && s.every((f) => h.has(f)) && u.add(c.index);
  }), { blends: o, chamfers: r, broken: u };
}
function Qe(e, n) {
  const t = e.faces[n];
  if (t.surface === "sphere" && t.axis)
    return w(t.normal, y(t.point, t.axis.origin)) > 0;
  if (t.surface === "torus" && t.axis && t.radius !== void 0) {
    const o = t.axis.origin, r = C(t.axis.direction);
    return [1, -1].map((p) => ({ s: p, c: y(t.point, N(t.normal, p * t.radius)) })).sort((p, x) => Math.abs(w(y(p.c, o), r)) - Math.abs(w(y(x.c, o), r)))[0].s > 0;
  }
  return !0;
}
function wt(e, n) {
  const t = l("Edge radius"), { blends: o, chamfers: r, broken: u } = $t(e), p = e.edges.filter(($) => ($.kind === "convex" || $.kind === "concave") && !u.has($.index)), x = p.filter(($) => $.kind === "convex"), M = p.filter(($) => $.kind === "concave"), h = [], c = ($) => ($.convex ? l("Round") : l("Fillet")) + ` R${g($.radius)}`;
  for (const $ of o)
    n.minRadiusMm !== void 0 && $.radius < n.minRadiusMm - V && h.push({ text: l`${c($)} below the minimum R${g(n.minRadiusMm)}`, value: $.radius, location: O(q(e, $.faces)), faces: $.faces, mark: j(e, $.faces) }), n.maxRadiusMm !== void 0 && $.radius > n.maxRadiusMm + V && h.push({ text: l`${c($)} above the maximum R${g(n.maxRadiusMm)}`, value: $.radius, location: O(q(e, $.faces)), faces: $.faces, mark: j(e, $.faces) });
  const s = n.edgeBreak === "all" ? p : n.edgeBreak === "external" ? x : n.edgeBreak === "internal" ? M : [];
  for (const $ of s)
    h.push({ text: $.kind === "convex" ? l`Sharp external edge, ${g(e.body.edges[$.index].length)} mm long` : l`Sharp internal edge, ${g(e.body.edges[$.index].length)} mm long`, value: 0, location: O($.point), edges: [$.index], faces: [...e.body.edges[$.index].faces], mark: Ze(e, [$.index]) });
  const f = o.map(($) => $.radius), i = g(Math.min(...f)), m = g(Math.max(...f)), a = f.length ? i === m ? `R${i}` : `R${i}–R${m}` : "", d = [
    o.length ? l`${o.length} fillets and rounds (${a})` : l("no fillets or rounds"),
    l`${r.length} chamfers`,
    l`${x.length} sharp external and ${M.length} sharp internal edges`
  ].join(", ") + ".", b = n.minRadiusMm !== void 0 || n.maxRadiusMm !== void 0 || n.edgeBreak !== "none", k = e.edges.some(($) => $.approximate && $.kind !== "seam") ? " " + l("Edges on cones of revolution or freeform faces were classified at the mesh tolerance.") : "";
  return b ? h.length ? E("edges.radius", t, "exact", "fail", d + k, h, { value: Math.min(...h.map(($) => $.value ?? 0)), ...n.minRadiusMm !== void 0 ? { limit: n.minRadiusMm } : {}, unit: "mm" }) : E("edges.radius", t, "exact", "pass", d + k, [], { ...f.length ? { value: Math.min(...f) } : {}, ...n.minRadiusMm !== void 0 ? { limit: n.minRadiusMm } : {}, unit: "mm" }) : E("edges.radius", t, "exact", "info", d + " " + l("No edge rules set.") + k);
}
const $e = (e, n, t) => e.bvh.raycast(n, t, { tMin: 1e-6 }) === null, de = (e) => e.map((n) => Xe[n]);
function Je(e, n) {
  const t = de(n.approachAxes), o = /* @__PURE__ */ new Map();
  for (const u of e.edges) {
    if (u.kind !== "concave" || !u.line || !u.normals)
      continue;
    const [p, x] = u.normals, M = C(I(p, x)), h = I(u.point, N(M, 1e-3));
    if (t.some((k) => Math.abs(w(u.tangent, k)) < 1 - H && (w(p, k) > H && Math.abs(w(x, k)) < ae || w(x, k) > H && Math.abs(w(p, k)) < ae) && $e(e.surface, h, k)))
      continue;
    const s = t.find((k) => Math.abs(w(u.tangent, k)) > H && Math.abs(w(p, k)) < ae && Math.abs(w(x, k)) < ae && $e(e.surface, h, k));
    if (!s)
      continue;
    const f = e.body.edges[u.index].length, i = e.body.edges[u.index].points;
    let m = 1 / 0, a = -1 / 0;
    for (let k = 0; k < i.length; k += 3) {
      const $ = i[k] * s[0] + i[k + 1] * s[1] + i[k + 2] * s[2];
      m = Math.min(m, $), a = Math.max(a, $);
    }
    const d = [...y(u.point, N(s, w(u.point, s)))].map((k) => Math.round(k * 1e4)).join(","), b = o.get(d);
    b ? (b.edges.push(u.index), b.length += f, b.lo = Math.min(b.lo, m), b.hi = Math.max(b.hi, a)) : o.set(d, { edges: [u.index], length: f, point: u.point, axis: s, normals: [p, x], lo: m, hi: a });
  }
  const r = e.cylinders.filter((u) => u.concave && !u.full && t.some((p) => Math.abs(w(u.direction, p)) > H));
  return { sharp: [...o.values()], fillets: r };
}
function vt(e, n) {
  const t = l("Internal corner radius"), o = n.toolDiameterMm / 2, r = [], u = [], { sharp: p, fillets: x } = Je(e, n);
  for (const s of p)
    r.push({ text: l`Sharp internal corner (radius 0), ${g(s.length)} mm long; the R${g(o)} tool leaves a radius`, value: 0, location: O(s.point), edges: s.edges, faces: [...new Set(s.edges.flatMap((f) => e.body.edges[f].faces))], mark: Ze(e, s.edges) });
  let M = 1 / 0;
  for (const s of x) {
    M = Math.min(M, s.radius);
    const f = s.hMax - s.hMin, i = O(q(e, s.faces));
    s.radius < o - V ? r.push({ text: l`Corner fillet R${g(s.radius)} below the R${g(o)} tool radius (Ø${g(n.toolDiameterMm)} end mill)`, value: s.radius, location: i, faces: s.faces, mark: j(e, s.faces) }) : s.radius < f / 3 - V && u.push({ text: l`Corner fillet R${g(s.radius)} is ${g(f)} mm deep: below a third of its depth (R${g(f / 3)}), which needs a long, slender tool`, value: s.radius, location: i, faces: s.faces, mark: j(e, s.faces) });
  }
  const h = p.length ? 0 : Number.isFinite(M) ? M : void 0, c = { ...h !== void 0 ? { value: h } : {}, limit: o, unit: "mm" };
  if (r.length) {
    const s = [p.length ? l`${p.length} sharp internal corners (radius 0)` : "", r.length - p.length ? l`${r.length - p.length} corner fillets as small as R${g(M)}` : ""].filter(Boolean).join(l(" and "));
    return E("cnc.internal-corners", t, "exact", "fail", l`${s} below the R${g(o)} tool radius (Ø${g(n.toolDiameterMm)} end mill); add fillets ≥ R${g(o)} or use a smaller tool.`, [...r, ...u], c);
  }
  return u.length ? E("cnc.internal-corners", t, "exact", "warn", l`All internal corners along the tool axes are ≥ R${g(o)}, but ${u.length} are deeper than three times their radius.`, u, c) : E("cnc.internal-corners", t, "exact", "pass", l`All internal corners along the tool axes are ≥ R${g(o)}.`, [], c);
}
function _e(e, n, t, o = 32) {
  const r = C(G(Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], n)), u = G(n, r), p = [];
  for (let x = 0; x <= o; x++) {
    const M = 2 * Math.PI * x / o;
    p.push(...I(e, I(N(r, t * Math.cos(M)), N(u, t * Math.sin(M)))));
  }
  return p;
}
const se = (e, n, t) => I(e, N(n, t - w(e, n)));
function yt(e, n) {
  const t = l("Dogbones"), o = n.toolDiameterMm / 2, { sharp: r, fillets: u } = Je(e, n), p = [], x = u.filter((s) => s.span > 0.8 * Math.PI && s.radius >= o - V).length, M = (s, f, i, m, a, d) => {
    const b = I(s, N(f, o)), k = se(b, i, (m + a) / 2);
    return { centre: k, mark: { lines: [...d, _e(se(b, i, m), i, o), _e(se(b, i, a), i, o), [...se(b, i, m), ...se(b, i, a)]], triangles: [], points: [...k] } };
  };
  for (const s of r) {
    const f = I(s.normals[0], s.normals[1]), i = C(y(f, N(s.axis, w(f, s.axis)))), m = s.edges.map((b) => he(e, b)), a = [...new Set(s.edges.flatMap((b) => e.body.edges[b].faces))], d = se(s.point, s.axis, (s.lo + s.hi) / 2);
    if (n.dogbones) {
      const { centre: b, mark: k } = M(s.point, i, s.axis, s.lo, s.hi, m);
      p.push({ text: l`Sharp internal corner, ${g(s.length)} mm long: dogbone Ø${g(n.toolDiameterMm)} centred at ${Le(b)}`, value: 0, location: O(b), edges: s.edges, faces: a, mark: k });
    } else
      p.push({ text: l`Sharp internal corner, ${g(s.length)} mm long: the tool leaves R${g(o)}, so a square-cornered part does not seat`, value: 0, location: O(d), edges: s.edges, faces: a, mark: { lines: m, triangles: [], points: [] } });
  }
  for (const s of u) {
    if (s.radius >= o - V)
      continue;
    const f = q(e, s.faces), i = w(y(f, s.origin), s.direction), m = I(s.origin, N(s.direction, i)), a = C(y(f, m)), d = I(m, N(a, s.radius / Math.max(0.1, Math.cos(s.span / 2)))), b = w(s.origin, s.direction) + s.hMin, k = w(s.origin, s.direction) + s.hMax, $ = s.direction;
    if (n.dogbones) {
      const { centre: R, mark: A } = M(d, N(a, -1), $, b, k, []), v = j(e, s.faces);
      p.push({ text: l`Corner fillet R${g(s.radius)}, ${g(k - b)} mm deep: dogbone Ø${g(n.toolDiameterMm)} centred at ${Le(R)}`, value: s.radius, location: O(R), faces: s.faces, mark: { lines: [...v.lines, ...A.lines], triangles: v.triangles, points: A.points } });
    } else
      p.push({ text: l`Corner fillet R${g(s.radius)} below the R${g(o)} the tool leaves: a square-cornered part does not seat`, value: s.radius, location: O(f), faces: s.faces, mark: j(e, s.faces) });
  }
  const h = x ? " " + l`${x} corners are already relieved.` : "";
  if (!p.length)
    return E("cnc.dogbones", t, "exact", "pass", (r.length + u.length ? l`No internal corner along the tool axes is tighter than the R${g(o)} tool.` : l("No internal corners along the tool axes.")) + h, [], { limit: o, unit: "mm" });
  const c = n.dogbones ? l`Suggested dogbones are holes of the tool's Ø${g(n.toolDiameterMm)} whose edge passes through the corner.` : l("Turn on Suggest dogbones to list where to put them.");
  return E("cnc.dogbones", t, "exact", "warn", l`${p.length} internal corners need a dogbone where a square-cornered part must fit (the Ø${g(n.toolDiameterMm)} end mill leaves R${g(o)}).` + " " + c + h, p, { value: Math.min(...p.map((s) => s.value ?? 0)), limit: o, unit: "mm" });
}
const Le = (e) => `[${e.map((n) => g(n)).join(", ")}]`;
function Rt(e, n) {
  const t = e.faceEdges[n].filter((m) => e.edges[m].kind !== "seam"), o = (m) => m.map((a) => Math.round(a * 1e5)).join(","), r = /* @__PURE__ */ new Map(), u = (m) => {
    let a = m;
    for (; r.get(a) !== a; )
      a = r.get(a);
    return r.set(m, a), a;
  }, p = t.map((m) => {
    const a = e.body.edges[m].points, d = a.length / 3, b = o([a[0], a[1], a[2]]), k = e.body.edges[m].closed ? b : o([a[3 * d - 3], a[3 * d - 2], a[3 * d - 1]]);
    for (const $ of [b, k])
      r.has($) || r.set($, $);
    return r.set(u(b), u(k)), b;
  }), x = /* @__PURE__ */ new Map();
  t.forEach((m, a) => {
    const d = u(p[a]);
    x.set(d, [...x.get(d) ?? [], m]);
  });
  const M = [...x.values()], h = e.body.faces[n].normal, c = C(G(Math.abs(h[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], h)), s = G(h, c), f = (m) => {
    let a = 1 / 0, d = -1 / 0, b = 1 / 0, k = -1 / 0;
    for (const $ of m) {
      const R = e.body.edges[$].points;
      for (let A = 0; A < R.length; A += 3) {
        const v = [R[A], R[A + 1], R[A + 2]];
        a = Math.min(a, w(v, c)), d = Math.max(d, w(v, c)), b = Math.min(b, w(v, s)), k = Math.max(k, w(v, s));
      }
    }
    return (d - a) * (k - b);
  };
  let i = 0;
  return M.forEach((m, a) => {
    f(m) > f(M[i]) && (i = a);
  }), { loops: M, outer: i };
}
function Be(e, n) {
  const t = de(n.approachAxes), { body: o, edges: r } = e, u = (M, h) => {
    let c = -1 / 0;
    for (const s of M)
      for (const f of e.faceTris[s])
        for (const i of Z(e.surface, f))
          c = Math.max(c, w(i, h));
    return c;
  }, p = /* @__PURE__ */ new Map();
  o.faces.forEach((M, h) => {
    if (M.surface !== "plane" || !e.faceTris[h].length)
      return;
    const c = t.find((k) => w(M.normal, k) > H);
    if (!c)
      return;
    const { loops: s, outer: f } = Rt(e, h);
    if (!s.length || s[f].some((k) => r[k].kind !== "concave" && r[k].kind !== "tangent"))
      return;
    const i = [...e.faceTris[h]].sort((k, $) => e.surface.area[$] - e.surface.area[k])[0];
    if (!$e(e.surface, I(Y(e.surface, i), N(c, 1e-3)), c))
      return;
    const m = /* @__PURE__ */ new Set(), a = [], d = (k, $) => {
      for (const R of o.edges[k].faces) {
        if (R === h || R === $ || m.has(R))
          continue;
        const A = o.faces[R];
        A.surface === "plane" && w(A.normal, c) > H || (m.add(R), a.push(R));
      }
    };
    for (const k of s[f])
      d(k, h);
    for (; a.length && m.size < 500; ) {
      const k = a.pop();
      for (const $ of e.faceEdges[k])
        (r[$].kind === "concave" || r[$].kind === "tangent") && d($, k);
    }
    if (!m.size)
      return;
    const b = u(m, c) - w(M.point, c);
    b > 1e-6 && p.set(h, { floor: h, own: b, walls: [...m], axis: c, loops: s, outer: f });
  });
  for (const M of p.values())
    for (const h of M.walls)
      for (const c of e.faceEdges[h]) {
        if (r[c].kind !== "convex")
          continue;
        const s = o.edges[c].faces.find((f) => f !== h && f !== M.floor && p.has(f) && p.get(f).axis === M.axis);
        s !== void 0 && (M.parent = s);
      }
  const x = (M, h = /* @__PURE__ */ new Set()) => {
    const c = p.get(M);
    return c.parent === void 0 || h.has(M) ? c.own : (h.add(M), c.own + x(c.parent, h));
  };
  return [...p.values()].map((M) => ({ ...M, depth: x(M.floor) }));
}
function Et(e, n) {
  const t = l("Pocket depth"), o = n.toolDiameterMm, r = n.maxPocketDepthRatio * o, u = Be(e, n), p = { limit: r, unit: "mm" };
  if (!u.length)
    return E("cnc.pocket-depth", t, "exact", "pass", l("No pockets along the tool axes."), [], p);
  const x = Math.max(...u.map((h) => h.depth)), M = u.filter((h) => h.depth > r + V).sort((h, c) => c.depth - h.depth).map((h) => ({
    text: (h.parent !== void 0 ? l`Pocket ${g(h.depth)} mm deep (${g(h.own)} mm below the pocket around it)` : l`Pocket ${g(h.depth)} mm deep`) + ": " + l`${g(h.depth / o)} × the Ø${g(o)} end mill, beyond ${g(n.maxPocketDepthRatio)} ×`,
    value: h.depth,
    location: O(q(e, [h.floor])),
    faces: [h.floor, ...h.walls],
    mark: j(e, [h.floor])
  }));
  return M.length ? E("cnc.pocket-depth", t, "exact", "fail", l`${M.length} of ${u.length} pockets deeper than ${g(n.maxPocketDepthRatio)} × the Ø${g(o)} end mill (${g(r)} mm), the deepest ${g(x)} mm; use a larger or long-reach tool, or a shallower pocket.`, M, { ...p, value: x }) : E("cnc.pocket-depth", t, "exact", "pass", l`${u.length} pockets, the deepest ${g(x)} mm (limit ${g(n.maxPocketDepthRatio)} × Ø${g(o)} = ${g(r)} mm).`, [], { ...p, value: x });
}
function et(e, n, t) {
  const { body: o, edges: r } = e;
  if (r[t].kind !== "tangent")
    return 0;
  const u = o.edges[t].faces.find((h) => h !== n);
  if (u === void 0)
    return 0;
  const p = o.faces[n].normal, x = (h) => {
    const c = o.faces[h];
    return c.surface === "cylinder" && c.radius !== void 0 && c.axis && Math.abs(w(C(c.axis.direction), p)) < 1 - H || c.surface === "torus" && c.radius !== void 0 && !Qe(o, h) ? c.radius : void 0;
  }, M = x(u);
  if (M !== void 0)
    return M;
  for (const h of e.faceEdges[u])
    if (r[h].kind === "tangent")
      for (const c of o.edges[h].faces) {
        if (c === u || c === n)
          continue;
        const s = x(c);
        if (s !== void 0)
          return s;
      }
  return 0;
}
function At(e, n) {
  const t = l("Pocket width"), o = n.toolDiameterMm, { body: r, edges: u } = e, p = Be(e, n), x = { limit: o, unit: "mm" };
  if (!p.length)
    return E("cnc.pocket-width", t, "exact", "pass", l("No pockets along the tool axes."), [], x);
  const M = p.map((s) => {
    const f = r.faces[s.floor].normal, i = C(G(Math.abs(f[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], f)), m = G(f, i), a = w(r.faces[s.floor].point, f), d = (S) => S.every((T) => u[T].kind === "concave" || u[T].kind === "tangent"), b = [], k = [];
    s.loops.forEach((S, T) => {
      if (!(T !== s.outer && !d(S)))
        for (const D of S) {
          const B = r.edges[D].points, F = et(e, s.floor, D);
          for (let z = 3; z < B.length; z += 3) {
            const W = [B[z - 3], B[z - 2], B[z - 1]], U = [B[z], B[z + 1], B[z + 2]], L = [w(W, i), w(W, m), w(U, i), w(U, m)];
            Math.hypot(L[2] - L[0], L[3] - L[1]) > 1e-9 && (b.push(L), k.push(F));
          }
        }
    });
    const $ = (S, T) => {
      let D = !1;
      for (const [B, F, z, W] of b)
        F > T != W > T && S < B + (T - F) * (z - B) / (W - F) && (D = !D);
      return D;
    }, R = 1e-4 * Math.max(1, e.surface.diagonal * 1e-3);
    let A;
    b.forEach(([S, T, D, B], F) => {
      const z = Math.hypot(D - S, B - T), W = (D - S) / z, U = (B - T) / z, L = Math.max(1, Math.ceil(z / (o / 2)));
      for (let te = 0; te < L; te++) {
        const ue = (te + 0.5) / L, ie = S + ue * (D - S), oe = T + ue * (B - T);
        let Q = -U, J = W;
        if (!$(ie + R * Q, oe + R * J) && (Q = -Q, J = -J, !$(ie + R * Q, oe + R * J)))
          continue;
        let ne = 1 / 0, me = 0;
        if (b.forEach(([ze, Fe, st, at], Ce) => {
          if (Ce === F)
            return;
          const ge = st - ze, pe = at - Fe, it = Math.hypot(ge, pe);
          if (Math.abs((ge * W + pe * U) / it) < Math.SQRT1_2)
            return;
          const ve = Q * pe - J * ge;
          if (Math.abs(ve) < 1e-12)
            return;
          const Oe = ze - ie, Pe = Fe - oe, ye = (Oe * pe - Pe * ge) / ve, We = (Oe * J - Pe * Q) / ve;
          ye > R && We >= -1e-9 && We <= 1 + 1e-9 && ye < ne && (ne = ye, me = k[Ce]);
        }), !Number.isFinite(ne))
          continue;
        const we = k[F], Ie = ne + we + me;
        (!A || Ie < A.w) && (A = { w: Ie, from: [ie - we * Q, oe - we * J], to: [ie + (ne + me) * Q, oe + (ne + me) * J] });
      }
    });
    const v = ([S, T]) => I(I(N(i, S), N(m, T)), N(f, a));
    return A ? { pocket: s, width: A.w, from: v(A.from), to: v(A.to) } : void 0;
  }).filter((s) => s !== void 0);
  if (!M.length)
    return E("cnc.pocket-width", t, "exact", "info", l("No facing walls found across the pockets."), [], x);
  const h = Math.min(...M.map((s) => s.width)), c = M.filter((s) => s.width < o - V).sort((s, f) => s.width - f.width).map((s) => ({
    text: l`Pocket ${g(s.width)} mm wide: narrower than the Ø${g(o)} end mill`,
    value: s.width,
    location: O(I(s.from, N(y(s.to, s.from), 0.5))),
    faces: [s.pocket.floor, ...s.pocket.walls],
    mark: j(e, [s.pocket.floor], { lines: [[...s.from, ...s.to]], points: [...s.from, ...s.to] })
  }));
  return c.length ? E("cnc.pocket-width", t, "exact", "fail", l`${c.length} of ${M.length} pockets narrower than the Ø${g(o)} end mill, the narrowest ${g(h)} mm; use a smaller tool, or widen the pocket.`, c, { ...x, value: h }) : E("cnc.pocket-width", t, "exact", "pass", l`${M.length} pockets, the narrowest ${g(h)} mm (the Ø${g(o)} end mill fits).`, [], { ...x, value: h });
}
const je = [0.2, 0.25, 0.3, 0.4, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5, 6];
function Nt(e, n) {
  const t = l("Floor fillets"), o = n.toolDiameterMm, r = o / 2, { body: u, edges: p } = e, x = /* @__PURE__ */ new Map();
  for (const i of Be(e, n))
    i.loops.forEach((m, a) => {
      if (!(a !== i.outer && !m.every((d) => p[d].kind === "concave" || p[d].kind === "tangent")))
        for (const d of m) {
          const b = et(e, i.floor, d);
          if (b <= 0)
            continue;
          const k = i.floor + "|" + Math.round(b * 1e5), $ = u.edges[d].faces.find((A) => A !== i.floor), R = x.get(k) ?? { radius: b, floor: i.floor, faces: /* @__PURE__ */ new Set() };
          R.faces.add($), x.set(k, R);
        }
    });
  const M = [...x.values()];
  if (!M.length)
    return E("cnc.floor-radius", t, "exact", "pass", l("No floor fillets in the pockets: a flat end mill leaves a sharp edge at the floor."));
  const h = (i, m) => Math.abs(i - m) <= 1e-4 * Math.max(1, m), c = [];
  for (const i of M.sort((m, a) => a.radius - m.radius)) {
    if (h(i.radius, r) || i.radius < r && je.some((d) => h(i.radius, d)))
      continue;
    const m = [...i.faces], a = je.filter((d) => d <= r).sort((d, b) => Math.abs(d - i.radius) - Math.abs(b - i.radius))[0] ?? r;
    c.push({
      text: i.radius > r ? l`Floor fillet R${g(i.radius)} is larger than the Ø${g(o)} end mill's R${g(r)}: a larger ball-nose, or 3D finishing in steps` : l`Floor fillet R${g(i.radius)} is not a standard corner radius (nearest R${g(a)}): a special tool`,
      value: i.radius,
      location: O(q(e, m)),
      faces: [i.floor, ...m],
      mark: j(e, m)
    });
  }
  const s = [...new Set(M.map((i) => g(i.radius)))].map((i) => "R" + i).join(", "), f = { unit: "mm", value: Math.max(...M.map((i) => i.radius)), limit: r };
  return c.length ? E("cnc.floor-radius", t, "exact", "warn", l`${c.length} of ${M.length} floor fillets need a special tool or 3D finishing (${s}); use a standard corner radius up to R${g(r)}.`, c, f) : E("cnc.floor-radius", t, "exact", "pass", l`${M.length} floor fillets (${s}), each a standard bull-nose corner or the Ø${g(o)} ball-nose.`, [], f);
}
function Dt(e, n) {
  const t = l("Hole size"), o = n.toolDiameterMm, r = n.minDrillMm, u = de(n.approachAxes), p = e.cylinders.filter((a) => a.concave && a.full), x = { limit: r, unit: "mm" };
  if (!p.length)
    return E("cnc.holes", t, "exact", "pass", l("No round holes."), [], x);
  const M = [], h = [];
  let c = 0, s = 0;
  const f = (a, d) => ({ text: d, value: 2 * a.radius, location: O(q(e, a.faces)), faces: a.faces, mark: j(e, a.faces) });
  for (const a of [...p].sort((d, b) => d.radius - b.radius)) {
    const d = 2 * a.radius, b = a.hMax - a.hMin;
    if (!u.some((R) => Math.abs(w(a.direction, R)) > H)) {
      h.push(f(a, l`Hole Ø${g(d)} along no tool axis (${n.approachAxes.join(", ")}): another setup`));
      continue;
    }
    if (d >= o - V) {
      s++;
      continue;
    }
    if (c++, d < r - V) {
      M.push(f(a, l`Hole Ø${g(d)} below the smallest drill Ø${g(r)}`));
      continue;
    }
    const k = d <= 13 ? 0.1 : 0.5, $ = Math.round(d / k) * k;
    Math.abs(d - $) > 1e-3 && h.push(f(a, l`Hole Ø${g(d)} is not a standard drill size (nearest Ø${g($)}): a special drill or a reamer`)), b > 10 * d + V && h.push(f(a, l`Hole Ø${g(d)} is ${g(b)} mm deep, ${g(b / d)} × its diameter: peck drilling or a long drill`));
  }
  const i = Math.min(...p.map((a) => 2 * a.radius)), m = [...M, ...h];
  return M.length ? E("cnc.holes", t, "exact", "fail", l`${M.length} of ${p.length} round holes below the smallest drill Ø${g(r)} (smallest Ø${g(i)}); enlarge them, or make them another way.`, m, { ...x, value: i }) : h.length ? E("cnc.holes", t, "exact", "warn", l`${h.length} holes need another setup, a special drill or a long drill (${p.length} round holes, the smallest Ø${g(i)}).`, m, { ...x, value: i }) : E("cnc.holes", t, "exact", "pass", l`${p.length} round holes: ${c} drilled, ${s} milled with the Ø${g(o)} end mill; the smallest Ø${g(i)}.`, [], { ...x, value: i });
}
function qe(e, n, t, o = !1) {
  const r = l("Undercuts"), u = t ? "exact" : "mesh", p = o ? [n.pullAxis, (n.pullAxis[0] === "+" ? "-" : "+") + n.pullAxis[1]] : n.approachAxes, x = de(p), M = p.join(", "), h = o ? "mold.undercuts" : "cnc.undercuts", c = x.map((a) => {
    let d = 1 / 0;
    for (let b = 0; b < e.positions.length; b += 3)
      d = Math.min(d, e.positions[b] * a[0] + e.positions[b + 1] * a[1] + e.positions[b + 2] * a[2]);
    return d;
  }), s = [];
  let f = 0;
  for (let a = 0; a < e.count; a++) {
    if (e.area[a] <= 1e-12)
      continue;
    const d = X(e, a), b = Y(e, a);
    x.some(($, R) => {
      const A = w(d, $);
      return !o && A < -H && Z(e, a).every((v) => w(v, $) - c[R] < 1e-3) ? !0 : A < -1e-3 ? !1 : e.bvh.raycast(I(b, N(d, 1e-3)), $, { tMin: 1e-6, skipTri: a }) === null;
    }) || (s.push(a), f += e.area[a]);
  }
  const i = [];
  if (t) {
    const a = /* @__PURE__ */ new Map();
    for (const d of s) {
      const b = t.body.mesh.faceOf[d];
      a.set(b, [...a.get(b) ?? [], d]);
    }
    for (const [d, b] of a) {
      const k = b.reduce(($, R) => $ + e.area[R], 0);
      i.push({ text: o ? l`${g(k)} mm² of this face does not release toward ${M}` : l`${g(k)} mm² of this face cannot be reached from ${M}`, value: k, location: O(q(t, [d])), faces: [d], mark: { lines: t.faceEdges[d].map(($) => he(t, $)), triangles: ee(e, b), points: [] } });
    }
    i.sort((d, b) => (b.value ?? 0) - (d.value ?? 0));
  } else if (s.length) {
    const a = [...s].sort((d, b) => e.area[b] - e.area[d])[0];
    i.push({ text: o ? l`${g(f)} mm² of surface does not release toward ${M}` : l`${g(f)} mm² of surface cannot be reached from ${M}`, value: f, location: O(Y(e, a)), mark: { lines: [], triangles: ee(e, s), points: [] } });
  }
  const m = { value: f, limit: n.maxUndercutAreaMm2, unit: "mm2" };
  return o ? f > n.maxUndercutAreaMm2 ? E(h, r, u, "fail", l`${g(f)} mm² of surface is locked in the mould opening along ${M}; it needs a side action (slide or lifter), another parting direction or a redesign.`, i, m) : E(h, r, u, "pass", l`No undercuts: every surface releases toward ${M}.`, [], m) : f > n.maxUndercutAreaMm2 ? E(h, r, u, "fail", l`${g(f)} mm² of surface cannot be reached from ${M}; it needs another setup, a 4/5-axis machine or a redesign.`, i, m) : E(h, r, u, "pass", l`No undercuts: every surface is reachable from ${M}.`, [], m);
}
function St(e, n) {
  const t = l("Internal corner radius"), o = de(n.approachAxes), r = /* @__PURE__ */ new Map(), u = (M) => [0, 1, 2].map((h) => Math.round(e.positions[3 * M + h] * 1e4)).join(",");
  for (let M = 0; M < e.count; M++)
    for (let h = 0; h < 3; h++) {
      const c = u(e.indices[3 * M + h]), s = u(e.indices[3 * M + (h + 1) % 3]), f = c < s ? c + "|" + s : s + "|" + c;
      r.set(f, [...r.get(f) ?? [], M, e.indices[3 * M + h], e.indices[3 * M + (h + 1) % 3]]);
    }
  const p = [];
  for (const M of r.values()) {
    if (M.length !== 6)
      continue;
    const [h, c, s, f] = M, i = X(e, h), m = X(e, f);
    if (w(i, m) > Math.cos(60 * fe))
      continue;
    const a = le(e, c), d = le(e, s), b = C(y(d, a)), k = N(I(a, d), 0.5);
    if (w(m, y(Y(e, h), k)) <= 1e-6)
      continue;
    const $ = C(I(i, m)), R = I(k, N($, 1e-3));
    o.find((v) => Math.abs(w(b, v)) > H && Math.abs(w(i, v)) < ae && Math.abs(w(m, v)) < ae && $e(e, R, v)) && p.push({ text: l`Sharp internal corner, ${g(P(y(d, a)))} mm long`, value: 0, location: O(k), mark: { lines: [[...a, ...d]], triangles: [], points: [] } });
  }
  const x = l("Fillet radii cannot be measured on a mesh; only creases sharper than 60° were looked for.");
  return p.length ? E("cnc.internal-corners", t, "mesh", "fail", l`${p.length} sharp internal corners (mesh edges) along the tool axes.` + " " + x, p, { value: 0, limit: n.toolDiameterMm / 2, unit: "mm" }) : E("cnc.internal-corners", t, "mesh", "info", l("No sharp internal corners along the tool axes.") + " " + x);
}
function tt(e, n, t, o, r, u) {
  const p = l("Hole size"), x = n.cylinders.filter((s) => s.concave && s.full && (!u || Math.abs(w(s.direction, u)) > H));
  if (!x.length)
    return E(e, p, "exact", "pass", l("No round holes."), [], { limit: t, unit: "mm" });
  const M = x.filter((s) => 2 * s.radius < t - V).sort((s, f) => s.radius - f.radius), h = Math.min(...x.map((s) => 2 * s.radius)), c = M.map((s) => ({ text: l`Hole Ø${g(2 * s.radius)} below Ø${g(t)}`, value: 2 * s.radius, location: O(q(n, s.faces)), faces: s.faces, mark: j(n, s.faces) }));
  return c.length ? E(e, p, "exact", o, l`${c.length} of ${x.length} round holes below Ø${g(t)} (smallest Ø${g(h)}); ${r}`, c, { value: h, limit: t, unit: "mm" }) : E(e, p, "exact", "pass", l`${x.length} round holes, the smallest Ø${g(h)} (limit Ø${g(t)}).`, [], { value: h, limit: t, unit: "mm" });
}
function nt(e, n) {
  let t;
  if (n)
    n.body.faces.forEach((x, M) => {
      x.surface === "plane" && (!t || n.faceArea[M] > t.area) && (t = { n: [...x.normal], area: n.faceArea[M] });
    });
  else
    for (let x = 0; x < e.count; x++)
      (!t || e.area[x] > t.area) && (t = { n: X(e, x), area: e.area[x] });
  if (!t)
    return { offending: [] };
  const o = t.n, r = [], u = [], p = (x, M, h) => {
    const c = w(x, o);
    if (Math.abs(c) > 1 - 1e-6) {
      const s = w(M, o), f = r.find((i) => Math.abs(i.h - s) < 1e-6);
      f ? f.ids.push(h) : r.push({ h: s, ids: [h] });
      return;
    }
    Math.abs(c) > 1e-6 && u.push(h);
  };
  if (n)
    n.body.faces.forEach((x, M) => {
      x.surface === "plane" ? p([...x.normal], [...x.point], M) : x.surface === "cylinder" && x.axis ? Math.abs(w(C(x.axis.direction), o)) < 1 - 1e-6 && u.push(M) : n.faceTris[M].some((h) => Math.abs(w(X(e, h), o)) > 1e-3) && u.push(M);
    });
  else
    for (let x = 0; x < e.count; x++)
      e.area[x] > 1e-12 && p(X(e, x), Y(e, x), x);
  r.sort((x, M) => x.h - M.h);
  for (const x of r.slice(1, -1))
    u.push(...x.ids);
  return r.length < 2 || u.length ? { offending: u } : { sheet: { axis: o, thickness: r[r.length - 1].h - r[0].h }, offending: u };
}
function Tt(e, n, t) {
  const o = t ? "exact" : "mesh", r = l("Flat sheet"), { sheet: u, offending: p } = nt(e, t);
  if (!u) {
    const s = t ? p.slice(0, Ee * 4).map((i) => ({ text: l`Face not perpendicular to the sheet (${t.body.faces[i].surface})`, location: O(q(t, [i])), faces: [i], mark: j(t, [i]) })) : p.length ? [{ text: l("Surface not perpendicular to the sheet"), location: O(Y(e, p[0])), mark: { lines: [], triangles: ee(e, p), points: [] } }] : [], f = l("Not a flat sheet of one thickness: a laser cuts straight through a sheet, so every face must be one of its two sides or perpendicular to them.");
    return [E("laser.sheet", r, o, "fail", f, s), _("laser.min-web", l("Minimum web"), o, l("Not a flat sheet.")), ...t ? [_("laser.min-hole", l("Hole size"), o, l("Not a flat sheet."))] : []];
  }
  const x = u.axis, M = Math.abs(x[0]) > H ? "X" : Math.abs(x[1]) > H ? "Y" : Math.abs(x[2]) > H ? "Z" : x.map((s) => g(s)).join(", "), h = [E("laser.sheet", r, o, "pass", l`A flat sheet ${g(u.thickness)} mm thick, normal along ${M}.`, [], { value: u.thickness, unit: "mm" })], c = n.minWallMm ?? u.thickness;
  return h.push(Me("laser.min-web", l("Minimum web"), e, c, t, { filter: (s) => Math.abs(w(X(e, s), x)) < 0.5, status: "warn", what: l("Webs between cuts") })), t && h.push(tt("laser.min-hole", t, Math.max(u.thickness, n.minWallMm ?? 0), "warn", l("holes smaller than the sheet thickness cut poorly."), x)), h;
}
const K = 1e-3;
function Bt(e) {
  const n = (o, r) => Math.abs(w(o.direction, r.direction)) > 0.999999999 && P(G(y(r.origin, o.origin), o.direction)) < 1e-6, t = [];
  for (const o of e.cylinders.filter((r) => r.concave && !r.full)) {
    const r = e.cylinders.filter((u) => !u.concave && !u.full && u.radius > o.radius + K && n(o, u)).sort((u, p) => u.radius - p.radius)[0];
    r && t.push({ inner: o, outer: r, radius: o.radius, thickness: r.radius - o.radius, angleDeg: o.span / fe });
  }
  return t;
}
function It(e, n) {
  const t = [];
  return n.forEach((o, r) => {
    const u = /* @__PURE__ */ new Set([...o.inner.faces, ...o.outer.faces]);
    for (const p of e.edges) {
      if (p.kind !== "tangent")
        continue;
      const [x, M] = e.body.edges[p.index].faces, h = u.has(x) && !u.has(M) ? M : u.has(M) && !u.has(x) ? x : void 0;
      if (h === void 0 || e.body.faces[h].surface !== "plane" || t.some((m) => m.bend === r && m.face === h))
        continue;
      const c = e.body.faces[h].normal, s = p.point;
      let f = C(G(o.inner.direction, c));
      w(y(q(e, [h]), s), f) < 0 && (f = N(f, -1));
      let i = 0;
      for (const m of e.faceEdges[h]) {
        const a = e.body.edges[m].points;
        for (let d = 0; d + 2 < a.length; d += 3)
          i = Math.max(i, w(y([a[d], a[d + 1], a[d + 2]], s), f));
      }
      t.push({ bend: r, face: h, side: f, origin: s, straight: i });
    }
  }), t;
}
function zt(e, n, t, o) {
  const r = n.inner.direction, u = o === "max" ? n.inner.hMax : n.inner.hMin, p = o === "max" ? 1 : -1, x = (c) => p * (w(y(c, n.inner.origin), r) - u), M = (c) => w(y(c, t.origin), t.side);
  let h = 1 / 0;
  for (const c of e.faceEdges[t.face]) {
    const s = e.body.edges[c].points;
    for (let f = 0; f + 5 < s.length; f += 3) {
      const i = [s[f], s[f + 1], s[f + 2]], m = [s[f + 3], s[f + 4], s[f + 5]], a = M(i), d = M(m);
      let b = 0, k = 1;
      if (Math.abs(d - a) < 1e-12) {
        if (a < -K || a > n.thickness + K)
          continue;
      } else {
        const D = (-K - a) / (d - a), B = (n.thickness + K - a) / (d - a);
        if (b = Math.max(0, Math.min(D, B)), k = Math.min(1, Math.max(D, B)), b > k)
          continue;
      }
      const $ = x(i), R = x(m), A = $ + (R - $) * b, v = $ + (R - $) * k, S = Math.min(A, v);
      Math.max(A, v) <= K || (h = Math.min(h, Math.max(S, 0)));
    }
  }
  return h;
}
function Ft(e, n, t) {
  const o = l("Sheet metal"), r = l("Bend radius"), u = l("Flange length"), p = l("Bend relief"), x = l("Holes near bends"), M = l("Flat blank");
  if (!t)
    return [
      _("sheet.sheet", o, "mesh", l("Bends need the exact B-rep.")),
      _("sheet.bend-radius", r, "mesh", l("Bends need the exact B-rep.")),
      _("sheet.flange", u, "mesh", l("Bends need the exact B-rep.")),
      _("sheet.relief", p, "mesh", l("Bends need the exact B-rep.")),
      _("sheet.hole-bend", x, "mesh", l("Bends need the exact B-rep.")),
      _("sheet.flat", M, "mesh", l("Bends need the exact B-rep."))
    ];
  const h = Bt(t);
  if (!h.length) {
    const { sheet: v } = nt(e, t);
    return v ? [
      E("sheet.sheet", o, "exact", "pass", l`A flat sheet ${g(v.thickness)} mm thick, without bends.`, [], { value: v.thickness, unit: "mm" }),
      E("sheet.bend-radius", r, "exact", "pass", l("No bends.")),
      E("sheet.flange", u, "exact", "pass", l("No bends.")),
      E("sheet.relief", p, "exact", "pass", l("No bends.")),
      E("sheet.hole-bend", x, "exact", "pass", l("No bends.")),
      E("sheet.flat", M, "exact", "info", l("No bends: the blank is the part itself."))
    ] : [
      E("sheet.sheet", o, "exact", "fail", l("Not a sheet-metal part: no bends (a pair of cylinders on one axis, the outer one sheet thickness larger) and not a flat sheet of one thickness.")),
      _("sheet.bend-radius", r, "exact", l("Not a sheet-metal part.")),
      _("sheet.flange", u, "exact", l("Not a sheet-metal part.")),
      _("sheet.relief", p, "exact", l("Not a sheet-metal part.")),
      _("sheet.hole-bend", x, "exact", l("Not a sheet-metal part.")),
      _("sheet.flat", M, "exact", l("Not a sheet-metal part."))
    ];
  }
  const c = Math.min(...h.map((v) => v.thickness)), s = Math.max(...h.map((v) => v.thickness)), f = [];
  if (s - c > K) {
    const v = h.filter((S) => S.thickness - c > K).map((S) => ({ text: l`Bend ${g(S.thickness)} mm thick`, value: S.thickness, location: O(q(t, S.outer.faces)), faces: [...S.inner.faces, ...S.outer.faces], mark: j(t, [...S.inner.faces, ...S.outer.faces]) }));
    f.push(E("sheet.sheet", o, "exact", "fail", l`The bends are not one sheet thickness: from ${g(c)} to ${g(s)} mm.`, v, { value: s, unit: "mm" }));
  } else
    f.push(E("sheet.sheet", o, "exact", "pass", l`A sheet ${g(c)} mm thick with ${h.length} bends.`, [], { value: c, unit: "mm" }));
  const i = n.minBendRadiusRatio * c, m = h.filter((v) => v.radius < i - V), a = Math.min(...h.map((v) => v.radius)), d = m.map((v) => ({ text: l`Bend of ${g(v.angleDeg)}° with inner radius ${g(v.radius)} mm`, value: v.radius, location: O(q(t, v.inner.faces)), faces: v.inner.faces, mark: j(t, v.inner.faces) }));
  f.push(d.length ? E("sheet.bend-radius", r, "exact", "fail", l`${d.length} of ${h.length} bends tighter than R${g(i)} (${g(n.minBendRadiusRatio)} × ${g(c)} mm thickness), as tight as R${g(a)}; the outside of the bend can crack.`, d, { value: a, limit: i, unit: "mm" }) : E("sheet.bend-radius", r, "exact", "pass", l`${h.length} bends, the tightest R${g(a)} (limit R${g(i)}, ${g(n.minBendRadiusRatio)} × thickness).`, [], { value: a, limit: i, unit: "mm" }));
  const b = It(t, h), k = n.minFlangeThicknesses * c, $ = [];
  for (const v of b) {
    const S = h[v.bend], T = v.straight + S.radius + S.thickness, D = $.find((B) => B.bend === v.bend && w(B.leg.side, v.side) > H);
    D ? T > D.length && (D.length = T, D.leg = v) : $.push({ bend: v.bend, length: T, leg: v });
  }
  if (!$.length)
    f.push(E("sheet.flange", u, "exact", "info", l("No flat legs found next to the bends.")));
  else {
    const v = $.filter((D) => D.length < k - V).sort((D, B) => D.length - B.length), S = Math.min(...$.map((D) => D.length)), T = v.map((D) => ({ text: l`Flange ${g(D.length)} mm from the outside of the bend`, value: D.length, location: O(I(D.leg.origin, N(D.leg.side, D.leg.straight / 2))), faces: [D.leg.face], mark: j(t, [D.leg.face]) }));
    f.push(T.length ? E("sheet.flange", u, "exact", "fail", l`${T.length} of ${$.length} flanges shorter than ${g(k)} mm (${g(n.minFlangeThicknesses)} × thickness), the shortest ${g(S)} mm; it will not sit on the press-brake die.`, T, { value: S, limit: k, unit: "mm" }) : E("sheet.flange", u, "exact", "pass", l`${$.length} flanges, the shortest ${g(S)} mm from the outside of its bend (limit ${g(k)} mm).`, [], { value: S, limit: k, unit: "mm" }));
  }
  const R = [];
  let A = 1 / 0;
  return h.forEach((v, S) => {
    for (const T of ["min", "max"]) {
      let D = 1 / 0, B;
      for (const W of b.filter((U) => U.bend === S)) {
        const U = zt(t, v, W, T);
        U < D && (D = U, B = W);
      }
      if (!B || D === 1 / 0 || (A = Math.min(A, D), D >= v.thickness - K))
        continue;
      const F = I(v.inner.origin, N(v.inner.direction, T === "max" ? v.inner.hMax : v.inner.hMin)), z = I(B.origin, N(v.inner.direction, w(y(F, B.origin), v.inner.direction)));
      R.push({ text: D < K ? l("No bend relief: the leg goes on past the end of the bend") : l`Bend relief ${g(D)} mm wide`, value: D, location: O(z), faces: [B.face], mark: { ...j(t, v.inner.faces), points: [...z] } });
    }
  }), f.push(R.length ? E("sheet.relief", p, "exact", "warn", l`${R.length} bend ends where a leg goes on past the bend without a relief at least ${g(c)} mm wide (the sheet thickness) and reaching ${g(c)} mm into the leg; the sheet tears or bulges there.`, R, { value: A, limit: c, unit: "mm" }) : E("sheet.relief", p, "exact", "pass", A === 1 / 0 ? l("Every bend runs the full width of its legs.") : l`Every bend end next to material has a relief at least ${g(c)} mm wide.`, [], { limit: c, unit: "mm" })), f.push(Ct(t, h, b, c), Ot(t, h, c, n.kFactor)), f;
}
const Ge = 2;
function Ct(e, n, t, o) {
  const r = l("Holes near bends"), u = Ge * o, p = { limit: u, unit: "mm" }, x = e.cylinders.filter((f) => f.concave && f.full), M = (f, i) => f.faces.some((m) => e.faceEdges[m].some((a) => e.body.edges[a].faces.includes(i))), h = [];
  for (const f of x) {
    let i;
    for (const m of t) {
      if (Math.abs(w(f.direction, e.body.faces[m.face].normal)) < H || !M(f, m.face))
        continue;
      const a = n[m.bend], d = a.inner.direction, b = w(y(f.origin, a.inner.origin), d);
      if (b < a.inner.hMin - f.radius || b > a.inner.hMax + f.radius)
        continue;
      const k = w(y(f.origin, m.origin), m.side) - f.radius;
      (!i || k < i.distance) && (i = { distance: k, bend: a, leg: m });
    }
    i && h.push({ hole: f, ...i });
  }
  if (!h.length)
    return E("sheet.hole-bend", r, "exact", "pass", l("No holes in the flanges next to the bends."), [], p);
  const c = Math.min(...h.map((f) => f.distance)), s = h.filter((f) => f.distance < u - V).sort((f, i) => f.distance - i.distance).map((f) => ({
    text: l`Hole Ø${g(2 * f.hole.radius)} ${g(Math.max(0, f.distance))} mm from the bend`,
    value: f.distance,
    location: O(q(e, f.hole.faces)),
    faces: [...f.hole.faces, f.leg.face],
    mark: j(e, f.hole.faces)
  }));
  return s.length ? E("sheet.hole-bend", r, "exact", "warn", l`${s.length} of ${h.length} holes closer than ${g(u)} mm (${Ge} × thickness) to where their flange bends; they are pulled out of round. Move them away or cut them after bending.`, s, { ...p, value: c }) : E("sheet.hole-bend", r, "exact", "pass", l`${h.length} holes in the flanges, the nearest ${g(c)} mm from its bend (limit ${g(u)} mm).`, [], { ...p, value: c });
}
function Ot(e, n, t, o) {
  const r = l("Flat blank"), { positions: u, indices: p } = e.body.mesh, x = (d) => Number(d.toFixed(1)).toLocaleString(void 0, { maximumFractionDigits: 1 });
  let M = 0;
  for (let d = 0; d < p.length; d += 3) {
    const b = (k) => [u[3 * p[d + k]], u[3 * p[d + k] + 1], u[3 * p[d + k] + 2]];
    M += w(b(0), G(b(1), b(2))) / 6;
  }
  M = Math.abs(M);
  const h = (d) => d.inner.hMax - d.inner.hMin, c = (d) => d.angleDeg * fe, s = M / t + n.reduce((d, b) => d + c(b) * t * (o - 0.5) * h(b), 0), f = n.map((d) => l`${g(d.angleDeg)}° R${g(d.radius)}: ${g(c(d) * (d.radius + o * t))} mm`).join(", "), i = h(n[0]), a = n.every((d) => Math.abs(h(d) - i) < K && Math.abs(w(d.inner.direction, n[0].inner.direction)) > H) && i > 0 ? l` Developed length about ${x(s / i)} mm over the ${g(i)} mm width.` : "";
  return E("sheet.flat", r, "exact", "info", l`About ${x(s)} mm² of ${g(t)} mm sheet with K-factor ${g(o)}.${a} Bend allowances θ·(r + K·t): ${f}.`, [], { value: s, unit: "mm2" });
}
function Pt(e, n, t) {
  const o = l("Draft angle"), r = t ? "exact" : "mesh", u = Xe[n.pullAxis], p = n.minDraftDeg, x = { limit: p, unit: "deg" };
  if (p <= 0)
    return E("mold.draft", o, r, "info", l("No minimum draft set."), [], x);
  const M = /* @__PURE__ */ new Map();
  let h = 0, c = 90, s = 90;
  for (let i = 0; i < e.count; i++) {
    if (e.area[i] <= 1e-12)
      continue;
    const m = t ? t.body.mesh.faceOf[i] : -1, a = Y(e, i), d = (t ? De(t.body, m, Se(t.body, m, a)) : void 0) ?? X(e, i), b = Math.asin(Math.min(1, Math.abs(w(d, u)))) / fe;
    if (s = Math.min(s, b), b >= p - 1e-9)
      continue;
    const k = M.get(m) ?? { tris: [], area: 0, least: 90 };
    k.tris.push(i), k.area += e.area[i], k.least = Math.min(k.least, b), M.set(m, k), h += e.area[i], c = Math.min(c, b);
  }
  const f = [];
  for (const [i, m] of M)
    if (t) {
      if (m.area < 1e-6)
        continue;
      f.push({ text: l`${g(m.area)} mm² of this face (${t.body.faces[i].surface}) has ${g(m.least)}° draft, below ${g(p)}°`, value: m.least, location: O(q(t, [i])), faces: [i], mark: { lines: t.faceEdges[i].map((a) => he(t, a)), triangles: ee(e, m.tris), points: [] } });
    } else
      f.push({ text: l`${g(m.area)} mm² of surface with ${g(m.least)}° draft, below ${g(p)}°`, value: m.least, location: O(Y(e, m.tris[0])), mark: { lines: [], triangles: ee(e, m.tris), points: [] } });
  return f.sort((i, m) => (i.value ?? 0) - (m.value ?? 0)), f.length ? E("mold.draft", o, r, "fail", l`${g(h)} mm² of surface has less than ${g(p)}° draft along ${n.pullAxis} (as little as ${g(c)}°), in ${f.length} places; add draft so the part ejects.`, f, { ...x, value: c }) : E("mold.draft", o, r, "pass", l`Every face has at least ${g(p)}° draft along ${n.pullAxis}; the least ${g(s)}°.`, [], { ...x, value: s });
}
function Ne(e) {
  const n = [...e].sort((r, u) => r.thickness - u.thickness), t = n.reduce((r, u) => r + u.weight, 0);
  let o = 0;
  for (const r of n)
    if (o += r.weight, o >= t / 2)
      return r.thickness;
  return n.length ? n[n.length - 1].thickness : NaN;
}
function Wt(e, n, t) {
  const o = l("Wall uniformity"), r = t ? "exact" : "mesh", u = n.wallVariation, p = n.maxWallMm ?? 4, x = [];
  Te(e, 1 / 0, { model: t, collect: x, budget: Ke / 2 });
  const M = x.filter((b) => Number.isFinite(b.thickness) && b.thickness > 0);
  if (!M.length)
    return E("mold.wall-uniformity", o, r, "info", l("No opposite wall found within the part."), [], { unit: "mm" });
  const h = Ne(M), c = Math.min(...M.map((b) => b.thickness)), s = Math.max(...M.map((b) => b.thickness)), f = [], i = Math.max(2 * h, e.diagonal / 50);
  for (const b of M) {
    const k = t ? t.body.mesh.faceOf[b.tri] : -1, $ = t ? f.find((R) => R.key === k) : f.find((R) => P(y(R.centre, b.from)) < i);
    $ ? $.samples.push(b) : f.push({ key: k, samples: [b], centre: b.from });
  }
  const m = [];
  for (const b of f) {
    const k = Ne(b.samples), $ = k / h - 1, R = k > p + 1e-9, A = Math.abs($) > u + 1e-9;
    if (!R && !A)
      continue;
    const v = [...b.samples].sort((B, F) => Math.abs(F.thickness - h) - Math.abs(B.thickness - h))[0], S = R ? l`thicker than the ${g(p)} mm maximum` : $ > 0 ? l`${g(100 * $)} % thicker than nominal` : l`${g(-100 * $)} % thinner than nominal`, T = l`Wall ${g(k)} mm against ${g(h)} mm nominal: ${S}`, D = { lines: [[...v.from, ...v.to]], points: [...v.from] };
    m.push({
      text: T,
      value: k,
      location: O(t ? q(t, [b.key]) : b.centre),
      ...t ? { faces: [b.key] } : {},
      mark: t ? j(t, [b.key], D) : { ...D, triangles: ee(e, [...new Set(b.samples.map((B) => B.tri))]) }
    });
  }
  m.sort((b, k) => Math.abs((k.value ?? h) - h) - Math.abs((b.value ?? h) - h));
  const a = { value: h, unit: "mm" }, d = l`nominal ${g(h)} mm (median of ${M.length} samples), from ${g(c)} to ${g(s)} mm`;
  return m.length ? E("mold.wall-uniformity", o, r, "warn", l`Walls are uneven: ${d}; ${m.length} regions differ by more than ${g(100 * u)} % or exceed ${g(p)} mm, which risks sink marks, voids and warping.`, m, a) : E("mold.wall-uniformity", o, r, "pass", l`Walls are even: ${d}, within ${g(100 * u)} % and at most ${g(p)} mm.`, [], a);
}
const ce = 0.6, be = 3;
function Ht(e) {
  const n = l("Ribs and bosses"), { body: t, edges: o } = e, r = (a, d) => {
    const b = /* @__PURE__ */ new Set();
    for (const k of e.faceEdges[a])
      if (o[k].kind === d)
        for (const $ of t.edges[k].faces)
          $ !== a && b.add($);
    return b;
  }, u = /* @__PURE__ */ new Map(), p = (a) => {
    if (!u.has(a)) {
      const d = [];
      Te(e.surface, 1 / 0, { model: e, collect: d, budget: 2e3, filter: (k) => t.mesh.faceOf[k] === a });
      const b = d.filter((k) => Number.isFinite(k.thickness) && k.thickness > 0);
      u.set(a, b.length ? Ne(b) : NaN);
    }
    return u.get(a);
  }, x = t.faces.map((a, d) => a.surface === "plane" && e.faceTris[d].length ? d : -1).filter((a) => a >= 0), M = [];
  for (const a of x)
    for (const d of x) {
      if (d <= a)
        continue;
      const b = t.faces[a].normal, k = t.faces[d].normal;
      if (w(b, k) > -H)
        continue;
      const $ = w(y(t.faces[a].point, t.faces[d].point), b);
      if (!($ > 1e-6))
        continue;
      const R = [...r(a, "concave")].filter((v) => r(d, "concave").has(v) && t.faces[v].surface === "plane" && Math.abs(w(t.faces[v].normal, b)) < 1 - H), A = [...r(a, "convex")].filter((v) => r(d, "convex").has(v) && t.faces[v].surface === "plane");
      for (const v of R) {
        const S = t.faces[v].normal, T = A.find((B) => w(t.faces[B].normal, S) > H);
        if (T === void 0)
          continue;
        const D = w(y(t.faces[T].point, t.faces[v].point), S);
        if (!(!(D > 0) || e.faceArea[a] / D < 2 * $)) {
          M.push({ kind: "rib", faces: [a, d, T], base: v, wall: p(v), thickness: $, height: D });
          break;
        }
      }
    }
  for (const a of e.cylinders) {
    if (a.concave || !a.full)
      continue;
    const d = [...new Set(a.faces.flatMap(($) => [...r($, "concave")]))].find(($) => t.faces[$].surface === "plane" && Math.abs(w(t.faces[$].normal, a.direction)) > H);
    if (d === void 0)
      continue;
    const b = ($) => {
      const R = y($, a.origin);
      return P(y(R, N(a.direction, w(R, a.direction))));
    }, k = e.cylinders.find(($) => $.concave && $.full && $.radius < a.radius && Math.abs(w($.direction, a.direction)) > H && b($.origin) < 1e-4 * Math.max(1, a.radius));
    M.push({ kind: "boss", faces: [...a.faces, ...k ? k.faces : []], base: d, wall: p(d), thickness: k ? a.radius - k.radius : 2 * a.radius, diameter: 2 * a.radius, solid: !k });
  }
  const h = { unit: "mm" };
  if (!M.length)
    return E("mold.ribs", n, "exact", "pass", l("No ribs or bosses."), [], h);
  const c = [], s = (a, d, b) => c.push({ text: d, value: b, location: O(q(e, a.faces)), faces: [a.base, ...a.faces], mark: j(e, a.faces) }), f = (a, d) => a > d * 1.01;
  for (const a of M) {
    if (!Number.isFinite(a.wall))
      continue;
    const d = ce * a.wall;
    a.kind === "rib" ? (f(a.thickness, d) && s(a, l`Rib ${g(a.thickness)} mm thick on a ${g(a.wall)} mm wall: ${g(a.thickness / a.wall)} × the wall, above ${g(ce)} ×; it leaves a sink mark opposite`, a.thickness), f(a.height, be * a.wall) && s(a, l`Rib ${g(a.height)} mm tall on a ${g(a.wall)} mm wall: ${g(a.height / a.wall)} × the wall, above ${g(be)} ×; it is hard to fill and to eject`, a.height)) : a.solid ? f(a.diameter, d) && s(a, l`Solid boss Ø${g(a.diameter)} on a ${g(a.wall)} mm wall: a thick section; core it out to a wall of at most ${g(d)} mm`, a.diameter) : f(a.thickness, d) && s(a, l`Boss Ø${g(a.diameter)} with a ${g(a.thickness)} mm wall on a ${g(a.wall)} mm wall: above ${g(ce)} ×; it leaves a sink mark opposite`, a.thickness);
  }
  const i = M.filter((a) => a.kind === "rib").length, m = M.length - i;
  return c.length ? E("mold.ribs", n, "exact", "warn", l`${c.length} findings on ${i} ribs and ${m} bosses: make rib and boss walls at most ${g(ce)} × the wall they stand on, and ribs at most ${g(be)} × as tall, to avoid sink marks and short shots.`, c, h) : E("mold.ribs", n, "exact", "pass", l`${i} ribs and ${m} bosses, each wall at most ${g(ce)} × the wall it stands on and each rib at most ${g(be)} × as tall.`, [], h);
}
function Ut(e, n) {
  const t = [];
  t.push(e.topology.watertight ? E("fdm.watertight", l("Watertight mesh"), "mesh", "pass", l("Closed, manifold mesh.")) : E("fdm.watertight", l("Watertight mesh"), "mesh", "fail", l`${e.topology.openEdges} open, ${e.topology.nonManifoldEdges} non-manifold edges`));
  const o = e.current, r = e.orientations?.[0];
  if (o && r) {
    const u = o.overhangs.map((x) => ({ text: l`${g(x.areaMm2)} mm² overhang up to ${g(x.maxOverhangDeg)}°${x.spanMm !== void 0 ? l` (bridge ${g(x.spanMm)} mm)` : ""}`, value: x.areaMm2, location: O(N(I(x.bboxMin, x.bboxMax), 0.5)), mark: { lines: [_t(x.bboxMin, x.bboxMax)], triangles: [], points: [] } }));
    t.push(E("fdm.overhangs", l("Overhangs as modelled"), "mesh", o.unsupportedAreaMm2 > 0 ? "warn" : "pass", o.unsupportedAreaMm2 > 0 ? l`${g(o.unsupportedAreaMm2)} mm² unsupported steeper than ${g(n.maxOverhangDeg)}° in ${o.unsupportedRegions} regions.` : l`No unsupported overhang steeper than ${g(n.maxOverhangDeg)}°.`, u, { value: o.unsupportedAreaMm2, unit: "mm2" }));
    const p = Math.abs(r.rotation.deg) < 1e-9 ? l("as modelled") : l`rotate ${g(r.rotation.deg)}° about ${r.rotation.axis[0] ? "X" : r.rotation.axis[1] ? "Y" : "Z"}`;
    t.push(E("fdm.orientation", l("Print orientation"), "mesh", r.fitsBed ? r.unsupportedAreaMm2 > 0 ? "warn" : "pass" : "fail", r.fitsBed ? l`Best: ${r.label ?? ""} up (${p}), ${g(r.unsupportedAreaMm2)} mm² unsupported.` : l`Does not fit the ${n.bedSizeMm.x} × ${n.bedSizeMm.y} × ${n.bedSizeMm.z} mm bed in any axis orientation.`)), (r.bedContactLow || r.tipRisk) && t.push(E("fdm.bed-contact", l("Bed adhesion"), "mesh", "warn", r.tipRisk ? l("Tall part on a small base may tip") : l("Small bed contact area")));
  }
  return t;
}
const _t = (e, n) => {
  const t = (o, r, u) => [o ? n[0] : e[0], r ? n[1] : e[1], u ? n[2] : e[2]];
  return [t(0, 0, 0), t(1, 0, 0), t(1, 1, 0), t(0, 1, 0), t(0, 0, 0), t(0, 0, 1), t(1, 0, 1), t(1, 1, 1), t(0, 1, 1), t(0, 0, 1)].flat();
};
function qt(e, n = {}) {
  const t = ht(n), o = e.meshes.filter((p) => !p.reference && !p.hole && p.indices.length > 0 && (!e.bodies?.length || e.bodies.includes(p.id))), r = e.bodies?.filter((p) => !e.meshes.some((x) => x.id === p)) ?? [];
  if (r.length)
    throw new RangeError(l`Unknown object id: ${r[0]}`);
  const u = o.map((p) => {
    const x = t.exact ? e.exact?.bodies.find((m) => m.id === p.id) : void 0, M = e.exact?.failures.find((m) => m.id === p.id), h = x ? void 0 : t.exact ? M ? l`no exact B-rep: ${M.message}` : e.exactUnavailable ? l`exact kernel unavailable: ${e.exactUnavailable}` : l("no exact B-rep for this body") : l("exact geometry not requested"), c = x ? bt(x) : void 0, f = c ? c.surface : Ye(p.positions, p.indices), i = [];
    if (t.process === "fdm") {
      const m = ot([p], { nozzleMm: t.nozzleMm, minWallMm: t.minWallMm ?? 2 * t.nozzleMm, maxOverhangDeg: t.maxOverhangDeg, maxBridgeMm: t.maxBridgeMm, bedSizeMm: t.bedSizeMm }).bodies[0], a = t.minWallMm ?? 2 * t.nozzleMm;
      if (c)
        i.push(Me("fdm.min-wall", l("Minimum wall thickness"), f, a, c));
      else {
        const d = m.minWall, b = d.violations.map((k) => ({ text: l`${g(k.thicknessMm)} mm thick (limit ${g(a)} mm)`, value: k.thicknessMm, location: k.location, mark: { lines: [], triangles: [], points: [...k.location] } }));
        i.push(d.thinnestMm === null ? E("fdm.min-wall", l("Minimum wall thickness"), "mesh", "info", l("No opposite wall found within the part.")) : E("fdm.min-wall", l("Minimum wall thickness"), "mesh", b.length ? "fail" : "pass", b.length ? l`Walls as thin as ${g(d.thinnestMm)} mm, below ${g(a)} mm (${d.sampleCount} samples).` : l`Walls are at least ${g(a)} mm; thinnest ${g(d.thinnestMm)} mm (${d.sampleCount} samples).`, b, { value: d.thinnestMm, limit: a, unit: "mm" }));
      }
      i.push(c ? tt("fdm.min-hole", c, t.minHoleMm, "fail", l("they print undersized or close up.")) : _("fdm.min-hole", l("Hole size"), "mesh", l("Hole diameters need the exact B-rep."))), i.push(...Ut(m, t));
    } else t.process === "cnc" ? (i.push(c ? vt(c, t) : St(f, t)), i.push(c ? Et(c, t) : _("cnc.pocket-depth", l("Pocket depth"), "mesh", l("Pocket floors and walls need the exact B-rep."))), i.push(c ? At(c, t) : _("cnc.pocket-width", l("Pocket width"), "mesh", l("Pocket floors and walls need the exact B-rep."))), i.push(c ? Nt(c, t) : _("cnc.floor-radius", l("Floor fillets"), "mesh", l("Pocket floors and walls need the exact B-rep."))), i.push(c ? Dt(c, t) : _("cnc.holes", l("Hole size"), "mesh", l("Hole diameters need the exact B-rep."))), i.push(c ? yt(c, t) : _("cnc.dogbones", l("Dogbones"), "mesh", l("Corner radii need the exact B-rep; the mesh check lists sharp internal corners."))), i.push(qe(f, t, c)), i.push(Me("cnc.min-wall", l("Minimum wall thickness"), f, t.minWallMm ?? 0.8, c))) : t.process === "molding" ? (i.push(Pt(f, t, c)), i.push(qe(f, t, c, !0)), i.push(Me("mold.min-wall", l("Minimum wall thickness"), f, t.minWallMm ?? 0.8, c)), i.push(Wt(f, t, c)), i.push(c ? Ht(c) : _("mold.ribs", l("Ribs and bosses"), "mesh", l("Ribs and bosses need the exact B-rep.")))) : t.process === "sheet-metal" ? i.push(...Ft(f, t, c)) : i.push(...Tt(f, t, c));
    return i.push(c ? wt(c, t) : _("edges.radius", l("Edge radius"), "mesh", l("Fillet radii and sharp edges need the exact B-rep."))), { id: p.id, name: p.name, geometry: c ? "exact" : "mesh", ...h ? { reason: h } : {}, checks: i };
  });
  return {
    version: ct,
    process: t.process,
    settings: t,
    bodies: u,
    ...e.kernel && u.some((p) => p.geometry === "exact") ? { kernel: e.kernel } : {},
    disclaimer: l("Design screening against rules of thumb, not a quote or a guarantee that the part can be made. Wall thickness is sampled; exact checks use the B-rep, mesh checks the tessellation.")
  };
}
export {
  Ee as MAX_MANUFACTURING_FINDINGS,
  bt as buildExactModel,
  qt as checkManufacturing,
  $t as edgeBreaks,
  Ze as edgeMark,
  q as faceCentre,
  j as faceMark
};
