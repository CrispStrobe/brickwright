var gt = Object.defineProperty;
var xt = (l, t, i) => t in l ? gt(l, t, { enumerable: !0, configurable: !0, writable: !0, value: i }) : l[t] = i;
var _ = (l, t, i) => xt(l, typeof t != "symbol" ? t + "" : t, i);
import { t as dt, w as bt, e as It } from "./geometry.worker-B6CuyHQO.js";
const G = (l, t) => l[0] * t[0] + l[1] * t[1] + l[2] * t[2], $ = (l, t) => [l[0] - t[0], l[1] - t[1], l[2] - t[2]], j = (l, t) => G($(l, t), $(l, t));
function H(l, t, i, o) {
  const e = $(i, t), n = $(o, t), s = $(l, t), r = e[1] * n[2] - e[2] * n[1], c = e[2] * n[0] - e[0] * n[2], f = e[0] * n[1] - e[1] * n[0], a = r * r + c * c + f * f;
  if (a > 0) {
    const h = ((s[1] * n[2] - s[2] * n[1]) * r + (s[2] * n[0] - s[0] * n[2]) * c + (s[0] * n[1] - s[1] * n[0]) * f) / a, M = ((e[1] * s[2] - e[2] * s[1]) * r + (e[2] * s[0] - e[0] * s[2]) * c + (e[0] * s[1] - e[1] * s[0]) * f) / a;
    if (h >= 0 && M >= 0 && h + M <= 1)
      return [t[0] + h * e[0] + M * n[0], t[1] + h * e[1] + M * n[1], t[2] + h * e[2] + M * n[2]];
  }
  let u = t, d = 1 / 0;
  for (const [h, M] of [[t, i], [i, o], [o, t]]) {
    const m = $(M, h), y = G(m, m), g = y > 0 ? Math.max(0, Math.min(1, G($(l, h), m) / y)) : 0, x = [h[0] + g * m[0], h[1] + g * m[1], h[2] + g * m[2]], b = j(l, x);
    b < d && (u = x, d = b);
  }
  return u;
}
function pt(l, t, i, o) {
  const e = [t[0] - l[0], t[1] - l[1], t[2] - l[2]], n = [o[0] - i[0], o[1] - i[1], o[2] - i[2]], s = [l[0] - i[0], l[1] - i[1], l[2] - i[2]], r = e[0] ** 2 + e[1] ** 2 + e[2] ** 2, c = n[0] ** 2 + n[1] ** 2 + n[2] ** 2, f = n[0] * s[0] + n[1] * s[1] + n[2] * s[2];
  let a = 0, u = 0;
  if (r <= 1e-30 && c <= 1e-30)
    return [l, i];
  if (r <= 1e-30)
    u = Math.max(0, Math.min(1, f / c));
  else {
    const d = e[0] * s[0] + e[1] * s[1] + e[2] * s[2];
    if (c <= 1e-30)
      a = Math.max(0, Math.min(1, -d / r));
    else {
      const h = e[0] * n[0] + e[1] * n[1] + e[2] * n[2], M = r * c - h * h;
      M !== 0 && (a = Math.max(0, Math.min(1, (h * f - d * c) / M))), u = (h * a + f) / c, u < 0 ? (u = 0, a = Math.max(0, Math.min(1, -d / r))) : u > 1 && (u = 1, a = Math.max(0, Math.min(1, (h - d) / r)));
    }
  }
  return [
    [l[0] + e[0] * a, l[1] + e[1] * a, l[2] + e[2] * a],
    [i[0] + n[0] * u, i[1] + n[1] * u, i[2] + n[2] * u]
  ];
}
function st(l, t, i, o, e) {
  const n = [t[0] - l[0], t[1] - l[1], t[2] - l[2]], s = [o[0] - i[0], o[1] - i[1], o[2] - i[2]], r = [e[0] - i[0], e[1] - i[1], e[2] - i[2]], c = [n[1] * r[2] - n[2] * r[1], n[2] * r[0] - n[0] * r[2], n[0] * r[1] - n[1] * r[0]], f = s[0] * c[0] + s[1] * c[1] + s[2] * c[2], a = Math.hypot(...s), u = Math.hypot(...r), d = Math.hypot(...n);
  if (Math.abs(f) <= Number.EPSILON * 16 * a * u * d)
    return null;
  const h = 1 / f, M = [l[0] - i[0], l[1] - i[1], l[2] - i[2]], m = (M[0] * c[0] + M[1] * c[1] + M[2] * c[2]) * h;
  if (m < 0 || m > 1)
    return null;
  const y = [M[1] * s[2] - M[2] * s[1], M[2] * s[0] - M[0] * s[2], M[0] * s[1] - M[1] * s[0]], g = (n[0] * y[0] + n[1] * y[1] + n[2] * y[2]) * h, x = (r[0] * y[0] + r[1] * y[1] + r[2] * y[2]) * h;
  return g < 0 || m + g > 1 || x < 0 || x > 1 ? null : [l[0] + x * n[0], l[1] + x * n[1], l[2] + x * n[2]];
}
const it = 1e-12, zt = 1e-12, X = 1e-9, wt = 1e-9, W = 1e-7, At = [
  [1, Math.SQRT2 - 1, (Math.sqrt(5) - 1) / 2],
  [(Math.sqrt(5) - 1) / 2, 1, Math.sqrt(3) - 1],
  [Math.SQRT2 - 1, Math.sqrt(3) - 1, 1]
], St = 8;
function Tt(l, t, i) {
  return l >= t ? l >= i ? 0 : 2 : t >= i ? 1 : 2;
}
class mt {
  constructor(t, i) {
    /** Number of non-degenerate triangles indexed by the BVH. */
    _(this, "triangleCount");
    // Packed triangle vertices: 9 doubles per valid triangle (v0 v1 v2),
    // ordered by build slot. Cache-friendly at intersection time.
    _(this, "triVerts");
    // Build slot -> original triangle index in mesh.triangles.
    _(this, "srcIndex");
    // Permutation of build slots; leaves reference contiguous ranges of it.
    _(this, "triOrder");
    // Flat node storage. Node n: bounds[6n..6n+5] = minX minY minZ maxX maxY
    // maxZ; count[n] > 0 marks a leaf holding triOrder[start[n] ..
    // start[n]+count[n]); internal nodes have count 0, left child at n+1,
    // right child at rightChild[n].
    _(this, "bounds");
    _(this, "start");
    _(this, "count");
    _(this, "rightChild");
    _(this, "nodeCount", 0);
    // Reusable traversal stack shared by raycast/allHits. Queries are
    // synchronous and non-reentrant (pointInside -> allHits is sequential,
    // never nested), so a single per-instance buffer is safe and avoids a
    // fresh Int32Array allocation per query. Depth 128 covers any tree this
    // layout can produce (worst-case depth ~ 2*log2(n) << 128).
    _(this, "traversalStack", new Int32Array(128));
    // Set by intersectTri when a forward hit lies on a triangle edge or vertex.
    _(this, "grazed", !1);
    // Parallel stack of node ENTRY t (raycast only): lets a popped node be
    // discarded with one comparison when bestT shrank below its entry after
    // it was pushed.
    _(this, "traversalTStack", new Float64Array(128));
    _(this, "consumeBuildWork");
    this.consumeBuildWork = i ?? (() => {
    });
    const { vertices: o, triangles: e } = t, n = e.length / 3 | 0;
    i?.(n * 3);
    const s = new Float64Array(n * 9), r = new Int32Array(n);
    let c = 0;
    for (let d = 0; d < n; d++) {
      const h = e[3 * d] * 3, M = e[3 * d + 1] * 3, m = e[3 * d + 2] * 3, y = o[h], g = o[h + 1], x = o[h + 2], b = o[M], I = o[M + 1], p = o[M + 2], z = o[m], A = o[m + 1], C = o[m + 2], E = b - y, O = I - g, T = p - x, v = z - y, B = A - g, P = C - x, k = O * P - T * B, w = T * v - E * P, L = E * B - O * v;
      if (!(0.5 * Math.sqrt(k * k + w * w + L * L) >= zt))
        continue;
      const S = c * 9;
      s[S] = y, s[S + 1] = g, s[S + 2] = x, s[S + 3] = b, s[S + 4] = I, s[S + 5] = p, s[S + 6] = z, s[S + 7] = A, s[S + 8] = C, r[c] = d, c++;
    }
    this.triangleCount = c, this.triVerts = s.subarray(0, c * 9), this.srcIndex = r.subarray(0, c);
    const f = new Float64Array(c * 3);
    for (let d = 0; d < c; d++) {
      const h = d * 9;
      f[3 * d] = (s[h] + s[h + 3] + s[h + 6]) / 3, f[3 * d + 1] = (s[h + 1] + s[h + 4] + s[h + 7]) / 3, f[3 * d + 2] = (s[h + 2] + s[h + 5] + s[h + 8]) / 3;
    }
    const a = new Int32Array(c);
    for (let d = 0; d < c; d++)
      a[d] = d;
    this.triOrder = a;
    const u = Math.max(1, 2 * c);
    this.bounds = new Float64Array(u * 6), this.start = new Int32Array(u), this.count = new Int32Array(u), this.rightChild = new Int32Array(u), c > 0 ? this.buildNode(0, c, f) : (this.nodeCount = 1, this.bounds.set([1 / 0, 1 / 0, 1 / 0, -1 / 0, -1 / 0, -1 / 0], 0), this.count[0] = 0);
  }
  /** Vertex bounds and centroid bounds over triOrder[lo, hi). */
  computeNodeBounds(t, i, o) {
    let e = 1 / 0, n = 1 / 0, s = 1 / 0, r = -1 / 0, c = -1 / 0, f = -1 / 0, a = 1 / 0, u = 1 / 0, d = 1 / 0, h = -1 / 0, M = -1 / 0, m = -1 / 0;
    for (let y = t; y < i; y++) {
      this.consumeBuildWork();
      const g = this.triOrder[y], x = g * 9;
      for (let z = 0; z < 9; z += 3) {
        const A = this.triVerts[x + z], C = this.triVerts[x + z + 1], E = this.triVerts[x + z + 2];
        A < e && (e = A), A > r && (r = A), C < n && (n = C), C > c && (c = C), E < s && (s = E), E > f && (f = E);
      }
      const b = o[3 * g], I = o[3 * g + 1], p = o[3 * g + 2];
      b < a && (a = b), b > h && (h = b), I < u && (u = I), I > M && (M = I), p < d && (d = p), p > m && (m = p);
    }
    return { minX: e, minY: n, minZ: s, maxX: r, maxY: c, maxZ: f, cMinX: a, cMinY: u, cMinZ: d, cMaxX: h, cMaxY: M, cMaxZ: m };
  }
  /** Allocate and fill the subtree over triOrder[lo, hi). Returns the node
   *  index. Recursive at build time only (depth ~ log2(n / leafSize)). */
  buildNode(t, i, o) {
    this.consumeBuildWork();
    const e = this.nodeCount++, n = this.bounds, s = e * 6, r = this.computeNodeBounds(t, i, o);
    n[s] = r.minX, n[s + 1] = r.minY, n[s + 2] = r.minZ, n[s + 3] = r.maxX, n[s + 4] = r.maxY, n[s + 5] = r.maxZ;
    const c = i - t, f = r.cMaxX - r.cMinX, a = r.cMaxY - r.cMinY, u = r.cMaxZ - r.cMinZ;
    if (c <= St || f <= 0 && a <= 0 && u <= 0)
      return this.start[e] = t, this.count[e] = c, e;
    const d = Tt(f, a, u), h = t + (c >> 1);
    return this.selectNth(t, i, h, d, o), this.count[e] = 0, this.buildNode(t, h, o), this.rightChild[e] = this.buildNode(h, i, o), e;
  }
  /** Hoare quickselect: partition triOrder[lo, hi) so the element at `nth`
   *  is in sorted position by centroid[axis]. O(n) expected per call. */
  selectNth(t, i, o, e, n) {
    const s = this.triOrder, r = (a) => (this.consumeBuildWork(), n[3 * s[a] + e]);
    let c = t, f = i - 1;
    for (; c < f; ) {
      const a = c + f >> 1, u = r(c), d = r(a), h = r(f), M = u < d ? d < h ? d : u < h ? h : u : u < h ? u : d < h ? h : d;
      let m = c, y = f;
      for (; m <= y; ) {
        for (; r(m) < M; )
          m++;
        for (; r(y) > M; )
          y--;
        if (m <= y) {
          const g = s[m];
          s[m] = s[y], s[y] = g, m++, y--;
        }
      }
      if (o <= y)
        f = y;
      else if (o >= m)
        c = m;
      else
        break;
    }
  }
  /** Möller–Trumbore against the packed triangle at build slot `s`.
   *  Returns t, or NaN on miss. Inclusive barycentric bounds (±1e-9) so
   *  exact edge/vertex piercings register. */
  intersectTri(t, i, o, e, n, s, r) {
    const c = this.triVerts, f = t * 9, a = c[f], u = c[f + 1], d = c[f + 2], h = c[f + 3] - a, M = c[f + 4] - u, m = c[f + 5] - d, y = c[f + 6] - a, g = c[f + 7] - u, x = c[f + 8] - d, b = s * x - r * g, I = r * y - n * x, p = n * g - s * y, z = h * b + M * I + m * p;
    if (z > -it && z < it)
      return NaN;
    const A = 1 / z, C = i - a, E = o - u, O = e - d, T = (C * b + E * I + O * p) * A;
    if (T < -X || T > 1 + X)
      return NaN;
    const v = E * m - O * M, B = O * h - C * m, P = C * M - E * h, k = (n * v + s * B + r * P) * A;
    if (k < -X || T + k > 1 + X)
      return NaN;
    const w = (y * v + g * B + x * P) * A;
    return w > 0 && (T < W || k < W || T + k > 1 - W) && (this.grazed = !0), w;
  }
  /** Ray/AABB slab test for node `node` over the t interval [tMin, tMax].
   *  Returns the clipped ENTRY t (>= tMin) on overlap, Infinity on miss.
   *  NaN lanes (origin exactly on a slab plane with zero direction) drop
   *  out of the comparisons, which is conservative-correct. */
  nodeEnterT(t, i, o, e, n, s, r, c, f) {
    const a = this.bounds, u = t * 6;
    let d = c, h = f, M = (a[u] - i) * n, m = (a[u + 3] - i) * n;
    if (M > m) {
      const y = M;
      M = m, m = y;
    }
    if (M > d && (d = M), m < h && (h = m), d > h)
      return 1 / 0;
    if (M = (a[u + 1] - o) * s, m = (a[u + 4] - o) * s, M > m) {
      const y = M;
      M = m, m = y;
    }
    if (M > d && (d = M), m < h && (h = m), d > h)
      return 1 / 0;
    if (M = (a[u + 2] - e) * r, m = (a[u + 5] - e) * r, M > m) {
      const y = M;
      M = m, m = y;
    }
    return M > d && (d = M), m < h && (h = m), d <= h ? d : 1 / 0;
  }
  /** Tighten (bestT, bestTri) over the triangles of leaf `node`. */
  scanLeaf(t, i, o, e, n, s, r, c, f, a, u) {
    const d = this.start[t], h = this.count[t];
    for (let M = d; M < d + h; M++) {
      const m = this.triOrder[M];
      if (this.srcIndex[m] === u)
        continue;
      const y = this.intersectTri(m, i, o, e, n, s, r);
      y > c && y < f && (f = y, a = this.srcIndex[m]);
    }
    return { bestT: f, bestTri: a };
  }
  /** Push the two children of internal `node` with the FARTHER child first
   *  (so it is popped last) and return the updated stack pointer. */
  pushNodeChildren(t, i, o, e, n, s, r, c, f, a) {
    const u = this.traversalStack, d = this.traversalTStack;
    let h = t + 1, M = this.rightChild[t], m = this.nodeEnterT(h, i, o, e, n, s, r, c, f), y = this.nodeEnterT(M, i, o, e, n, s, r, c, f);
    if (y < m) {
      const g = h;
      h = M, M = g;
      const x = m;
      m = y, y = x;
    }
    return y < 1 / 0 && (u[a] = M, d[a] = y, a++), m < 1 / 0 && (u[a] = h, d[a] = m, a++), a;
  }
  /** Nearest hit with t > tMin (default 0), optionally skipping one source
   *  triangle (original-mesh index, e.g. the triangle a sample ray was
   *  launched from). Direction need not be normalized; t is in units of
   *  |dir|.
   *
   *  Traversal is near-child-first: at each internal node both children's
   *  entry t is computed and the FARTHER child is pushed first, so the
   *  nearer subtree is explored before the farther one and bestT shrinks as
   *  early as possible. Each stack slot carries its node's entry t; a
   *  popped node whose entry is already >= bestT is discarded with one
   *  comparison. */
  raycast(t, i, o) {
    if (this.triangleCount === 0)
      return null;
    const e = o?.tMin ?? 0, n = o?.skipTri ?? -1, [s, r, c] = t, [f, a, u] = i, d = 1 / f, h = 1 / a, M = 1 / u;
    let m = 1 / 0, y = -1;
    const g = this.traversalStack, x = this.traversalTStack;
    let b = 0;
    const I = this.nodeEnterT(0, s, r, c, d, h, M, e, 1 / 0);
    for (I < 1 / 0 && (g[0] = 0, x[0] = I, b = 1); b > 0; ) {
      if (b--, x[b] >= m)
        continue;
      const p = g[b];
      if (this.count[p] > 0) {
        const z = this.scanLeaf(p, s, r, c, f, a, u, e, m, y, n);
        m = z.bestT, y = z.bestTri;
      } else
        b = this.pushNodeChildren(p, s, r, c, d, h, M, e, m, b);
    }
    return y >= 0 ? { t: m, triIndex: y } : null;
  }
  /** Every hit along the ray with t > tMin, ascending t. Slab traversal
   *  with no early-out — every intersected leaf is visited. */
  allHits(t, i, o = 0) {
    if (this.triangleCount === 0)
      return [];
    const [e, n, s] = t, [r, c, f] = i, a = 1 / r, u = 1 / c, d = 1 / f, h = [], M = this.traversalStack;
    let m = 0;
    for (M[m++] = 0; m > 0; ) {
      const y = M[--m];
      if (this.nodeEnterT(y, e, n, s, a, u, d, o, 1 / 0) === 1 / 0)
        continue;
      const g = this.count[y];
      if (g > 0) {
        const x = this.start[y];
        for (let b = x; b < x + g; b++) {
          const I = this.triOrder[b], p = this.intersectTri(I, e, n, s, r, c, f);
          p > o && h.push({ t: p, triIndex: this.srcIndex[I] });
        }
      } else
        M[m++] = y + 1, M[m++] = this.rightChild[y];
    }
    return h.sort((y, g) => y.t - g.t), h;
  }
  /** Visit triangles intersecting an AABB, using the existing spatial tree.
   * Charge every visited node and leaf triangle, including rejected bounds.
   * Yield lazily so a collision caller can stop at its first blocker. */
  *overlappingTriangles(t, i) {
    if (this.triangleCount === 0)
      return;
    const o = [0];
    for (; o.length; ) {
      i();
      const e = o.pop(), n = e * 6;
      let s = !0;
      for (let r = 0; r < 3; r++)
        (this.bounds[n + r] > t.max[r] || this.bounds[n + r + 3] < t.min[r]) && (s = !1);
      if (s) {
        if (this.count[e] === 0) {
          o.push(e + 1, this.rightChild[e]);
          continue;
        }
        for (let r = this.start[e]; r < this.start[e] + this.count[e]; r++) {
          i();
          const c = this.triOrder[r], f = c * 9;
          let a = !0;
          for (let u = 0; u < 3; u++) {
            const d = this.triVerts[f + u], h = this.triVerts[f + 3 + u], M = this.triVerts[f + 6 + u];
            (Math.min(d, h, M) > t.max[u] || Math.max(d, h, M) < t.min[u]) && (a = !1);
          }
          a && (yield this.srcIndex[c]);
        }
      }
    }
  }
  /** Nearest point on any indexed triangle, pruned by point/AABB distance.
   * Empty/degenerate trees have no closest point. Ties use original index. */
  closestPoint(t) {
    if (!t.every(Number.isFinite))
      throw new Error("Closest-point query must be finite.");
    if (this.triangleCount === 0)
      return null;
    let i = 1 / 0, o = null;
    const e = this.traversalStack;
    let n = 0;
    for (e[n++] = 0; n > 0; ) {
      const s = e[--n];
      if (!(this.nodeDistanceSquared(s, t) > i))
        if (this.count[s] > 0) {
          const r = this.start[s] + this.count[s];
          for (let c = this.start[s]; c < r; c++) {
            const f = this.triOrder[c], a = f * 9, u = this.triVerts, d = H(t, [u[a], u[a + 1], u[a + 2]], [u[a + 3], u[a + 4], u[a + 5]], [u[a + 6], u[a + 7], u[a + 8]]), h = j(t, d);
            (h < i || h === i && this.srcIndex[f] < o.triIndex) && (i = h, o = { point: d, distance: Math.sqrt(h), triIndex: this.srcIndex[f] });
          }
        } else {
          const r = s + 1, c = this.rightChild[s], f = this.nodeDistanceSquared(r, t), a = this.nodeDistanceSquared(c, t), u = f <= a ? r : c, d = f <= a ? c : r;
          Math.max(f, a) <= i && (e[n++] = d), Math.min(f, a) <= i && (e[n++] = u);
        }
    }
    return o;
  }
  /** Closest surface points between two meshes, using node-pair AABB
   *  distance to prune triangle-pair work. */
  closestPoints(t) {
    if (this.triangleCount === 0 || t.triangleCount === 0)
      return null;
    const i = { best2: 1 / 0, best: null }, o = [[0, 0]];
    for (; o.length; ) {
      const [e, n] = o.pop();
      if (this.nodePairDistanceSquared(e, t, n) > i.best2)
        continue;
      const s = this.count[e] > 0, r = t.count[n] > 0;
      if (s && r) {
        if (this.refineClosestFromLeaves(t, e, n, i))
          return i.best;
      } else !s && (r || this.nodeExtentSquared(e) >= t.nodeExtentSquared(n)) ? o.push([e + 1, n], [this.rightChild[e], n]) : o.push([e, n + 1], [e, t.rightChild[n]]);
    }
    return i.best;
  }
  refineClosestFromLeaves(t, i, o, e) {
    const n = this.start[i] + this.count[i], s = t.start[o] + t.count[o];
    for (let r = this.start[i]; r < n; r++) {
      const c = this.triOrder[r], f = c * 9, a = [
        [this.triVerts[f], this.triVerts[f + 1], this.triVerts[f + 2]],
        [this.triVerts[f + 3], this.triVerts[f + 4], this.triVerts[f + 5]],
        [this.triVerts[f + 6], this.triVerts[f + 7], this.triVerts[f + 8]]
      ];
      for (let u = t.start[o]; u < s; u++) {
        const d = t.triOrder[u], h = d * 9, M = [
          [t.triVerts[h], t.triVerts[h + 1], t.triVerts[h + 2]],
          [t.triVerts[h + 3], t.triVerts[h + 4], t.triVerts[h + 5]],
          [t.triVerts[h + 6], t.triVerts[h + 7], t.triVerts[h + 8]]
        ];
        if (this.considerClosestTrianglePair(t, a, M, c, d, e))
          return !0;
      }
    }
    return !1;
  }
  considerClosestTrianglePair(t, i, o, e, n, s) {
    const r = (c, f) => {
      const a = j(c, f);
      a < s.best2 && (s.best2 = a, s.best = {
        pointA: c,
        pointB: f,
        distance: Math.sqrt(a),
        triIndexA: this.srcIndex[e],
        triIndexB: t.srcIndex[n]
      });
    };
    for (const c of i)
      r(c, H(c, o[0], o[1], o[2]));
    if (s.best2 === 0)
      return !0;
    for (const c of o)
      r(H(c, i[0], i[1], i[2]), c);
    if (s.best2 === 0)
      return !0;
    for (let c = 0; c < 3; c++)
      for (let f = 0; f < 3; f++) {
        const a = pt(i[c], i[(c + 1) % 3], o[f], o[(f + 1) % 3]);
        if (r(a[0], a[1]), s.best2 === 0)
          return !0;
      }
    for (let c = 0; c < 3; c++) {
      const f = st(i[c], i[(c + 1) % 3], o[0], o[1], o[2]);
      if (f && r(f, f), s.best2 === 0)
        return !0;
      const a = st(o[c], o[(c + 1) % 3], i[0], i[1], i[2]);
      if (a && r(a, a), s.best2 === 0)
        return !0;
    }
    return !1;
  }
  nodePairDistanceSquared(t, i, o) {
    let e = 0;
    for (let n = 0; n < 3; n++) {
      const s = Math.max(this.bounds[6 * t + n] - i.bounds[6 * o + n + 3], 0, i.bounds[6 * o + n] - this.bounds[6 * t + n + 3]);
      e += s * s;
    }
    return e;
  }
  nodeExtentSquared(t) {
    const i = t * 6, o = this.bounds[i + 3] - this.bounds[i], e = this.bounds[i + 4] - this.bounds[i + 1], n = this.bounds[i + 5] - this.bounds[i + 2];
    return o * o + e * e + n * n;
  }
  nodeDistanceSquared(t, i) {
    let o = 0;
    for (let e = 0; e < 3; e++) {
      const n = Math.max(this.bounds[6 * t + e] - i[e], 0, i[e] - this.bounds[6 * t + e + 3]);
      o += n * n;
    }
    return o;
  }
  /** Ray-parity inside test: odd number of surface crossings along the
   *  parity axis ⇒ inside. Welded watertight input (meshShapeForExport)
   *  makes parity reliable; grazing hits through shared edges/vertices are
   *  deduplicated by t (within 1e-9) before counting, since every incident
   *  triangle reports the same crossing.
   *
   *  The parity ray runs along the root-bounds axis with the SMALLEST
   *  extent (ties prefer x, then y): the infinite ray then pierces the
   *  fewest tree cells — a thin slab is probed through its thickness in a
   *  point-location-style descent instead of swept across its span. Axis
   *  choice is per-mesh deterministic, and parity is axis-invariant on
   *  watertight input.
   *
   *  A ray that meets a triangle on an edge or vertex gives no reliable
   *  parity: a ray in a face plane touches the neighbour faces on their
   *  shared edges and counts them as crossings. Such a query is repeated
   *  along the tilted PARITY_RETRY_DIRS and the first ray with no graze
   *  decides. If every ray grazes, the majority decides and a tie keeps the
   *  axis-ray answer. */
  pointInside(t) {
    if (this.triangleCount === 0)
      return !1;
    const i = this.bounds, o = i[3] - i[0], e = i[4] - i[1], n = i[5] - i[2], s = o <= e ? o <= n ? [1, 0, 0] : [0, 0, 1] : e <= n ? [0, 1, 0] : [0, 0, 1], r = this.rayParityInside(t, s);
    if (!this.grazed)
      return r;
    let c = r ? 1 : -1;
    for (const f of At) {
      const a = this.rayParityInside(t, f);
      if (!this.grazed)
        return a;
      c += a ? 1 : -1;
    }
    return c === 0 ? r : c > 0;
  }
  /** Odd number of distinct forward crossings along `dir`. Leaves
   *  `this.grazed` set when a crossing lies on a triangle edge or vertex. */
  rayParityInside(t, i) {
    this.grazed = !1;
    const o = this.allHits(t, i, 0);
    let e = 0, n = -1 / 0;
    for (const s of o)
      s.t - n > wt && e++, n = s.t;
    return (e & 1) === 1;
  }
}
const Y = 1e-4, ot = 15e4, rt = 10, Ct = 1e-12;
function Et(l, t, i, o, e, n) {
  const s = t[3 * i] * 3, r = t[3 * i + 1] * 3, c = t[3 * i + 2] * 3, f = l[r] - l[s], a = l[r + 1] - l[s + 1], u = l[r + 2] - l[s + 2], d = l[c] - l[s], h = l[c + 1] - l[s + 1], M = l[c + 2] - l[s + 2], m = a * M - u * h, y = u * d - f * M, g = f * h - a * d, x = Math.sqrt(m * m + y * y + g * g);
  return x > 0 ? (m * o + y * e + g * n) / x : 0;
}
function kt(l, t, i) {
  const o = t[3 * i], e = t[3 * i + 1], n = t[3 * i + 2], s = o * 3, r = e * 3, c = n * 3, f = l[s], a = l[s + 1], u = l[s + 2], d = l[r] - f, h = l[r + 1] - a, M = l[r + 2] - u, m = l[c] - f, y = l[c + 1] - a, g = l[c + 2] - u;
  let x = h * g - M * y, b = M * m - d * g, I = d * y - h * m;
  const p = Math.sqrt(x * x + b * b + I * I);
  if (!(p / 2 >= Ct))
    return;
  x /= p, b /= p, I /= p;
  const z = (f + l[r] + l[c]) / 3, A = (a + l[r + 1] + l[c + 1]) / 3, C = (u + l[r + 2] + l[c + 2]) / 3;
  return { va: o, vb: e, vc: n, nx: x, ny: b, nz: I, cx: z, cy: A, cz: C };
}
function Rt(l, t, i, o, e, n, s, r, c) {
  const f = l.t;
  if (f < i || f < e) {
    if (o !== void 0 && -Et(n, s, l.triIndex, t.nx, t.ny, t.nz) < o)
      return e;
    const a = Y + f / 2, u = [t.cx - t.nx * a, t.cy - t.ny * a, t.cz - t.nz * a];
    if (!r.pointInside(u))
      return e;
    if (f < i && c.push({ t: f, location: [t.cx, t.cy, t.cz], va: t.va, vb: t.vb, vc: t.vc }), f < e)
      return f;
  }
  return e;
}
function _t(l, t, i) {
  const o = i?.bvh ?? new mt(l), { vertices: e, triangles: n } = l, s = n.length / 3 | 0, r = s > ot ? Math.ceil(s / ot) : 1, c = i?.maxWedgeDeg !== void 0 ? Math.cos(i.maxWedgeDeg * Math.PI / 180) : void 0;
  let f = 0, a = 1 / 0;
  const u = [];
  for (let M = 0; M < s; M += r) {
    const m = kt(e, n, M);
    if (m === void 0)
      continue;
    f++;
    const y = [
      m.cx - m.nx * Y,
      m.cy - m.ny * Y,
      m.cz - m.nz * Y
    ], g = [-m.nx, -m.ny, -m.nz], x = o.raycast(y, g, { skipTri: M, tMin: Y });
    x !== null && (a = Rt(x, m, t, c, a, e, n, o, u));
  }
  const { clusters: d, truncated: h } = Pt(u, t);
  return {
    violations: d,
    truncated: h,
    sampleCount: f,
    thinnestMm: a
  };
}
function Pt(l, t) {
  l.sort((f, a) => f.t - a.t);
  const i = 2 * t, o = i * i, e = [], n = [], s = (f) => {
    for (; n[f] !== f; )
      n[f] = n[n[f]], f = n[f];
    return f;
  }, r = /* @__PURE__ */ new Map();
  for (const f of l) {
    let a = -1;
    for (const u of [f.va, f.vb, f.vc]) {
      const d = r.get(u);
      if (d === void 0)
        continue;
      const h = s(d);
      if (a === -1 || h === a) {
        a = h;
        continue;
      }
      const M = Math.min(h, a), m = Math.max(h, a);
      n[m] = M, e[m].thicknessMm < e[M].thicknessMm && (e[M].thicknessMm = e[m].thicknessMm, e[M].location = e[m].location), e[M].sampleCount += e[m].sampleCount, a = M;
    }
    if (a === -1)
      for (let u = 0; u < e.length; u++) {
        const d = e[u].location, h = f.location[0] - d[0], M = f.location[1] - d[1], m = f.location[2] - d[2];
        if (h * h + M * M + m * m <= o) {
          a = s(u);
          break;
        }
      }
    a === -1 && (a = e.length, n.push(a), e.push({ thicknessMm: f.t, location: f.location, sampleCount: 0 })), e[a].sampleCount++, r.has(f.va) || r.set(f.va, a), r.has(f.vb) || r.set(f.vb, a), r.has(f.vc) || r.set(f.vc, a);
  }
  const c = e.filter((f, a) => s(a) === a);
  return {
    clusters: c.slice(0, rt),
    truncated: c.length > rt
  };
}
const Nt = 0.1, Ot = 8, vt = 0.01;
function ct(l, t) {
  return Math.abs(l - t) <= Math.max(1, 0.01 * Math.max(l, t));
}
function Bt(l, t) {
  return Math.abs(l - t) <= Math.max(0.1, 5e-3 * Math.max(l, t));
}
const Dt = Math.cos(0.5 * Math.PI / 180), Lt = Math.cos(1 * Math.PI / 180), J = 1e-12, U = 1e-9, Vt = 1e-9, Ft = 256, at = 36, $t = 8, tt = {
  "+z": { dir: [0, 0, 1], rows: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], rotation: { axis: [0, 0, 1], deg: 0, apply: "" } },
  "-z": { dir: [0, 0, -1], rows: [[1, 0, 0], [0, -1, 0], [0, 0, -1]], rotation: { axis: [1, 0, 0], deg: 180, apply: ".rotateX(180)" } },
  "+x": { dir: [1, 0, 0], rows: [[0, 0, -1], [0, 1, 0], [1, 0, 0]], rotation: { axis: [0, 1, 0], deg: -90, apply: ".rotateY(-90)" } },
  "-x": { dir: [-1, 0, 0], rows: [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], rotation: { axis: [0, 1, 0], deg: 90, apply: ".rotateY(90)" } },
  "+y": { dir: [0, 1, 0], rows: [[1, 0, 0], [0, 0, -1], [0, 1, 0]], rotation: { axis: [1, 0, 0], deg: 90, apply: ".rotateX(90)" } },
  "-y": { dir: [0, -1, 0], rows: [[1, 0, 0], [0, 0, 1], [0, -1, 0]], rotation: { axis: [1, 0, 0], deg: -90, apply: ".rotateX(-90)" } }
}, K = ["+z", "-z", "+x", "-x", "+y", "-y"];
function Yt(l) {
  for (const t of K) {
    const i = tt[t].dir;
    if (Math.abs(l[0] - i[0]) < 1e-9 && Math.abs(l[1] - i[1]) < 1e-9 && Math.abs(l[2] - i[2]) < 1e-9)
      return t;
  }
}
function Xt(l) {
  const t = Yt(l);
  if (t !== void 0) {
    const u = tt[t];
    return { rows: u.rows, rotation: u.rotation, label: t };
  }
  const i = l[1], o = -l[0], e = Math.hypot(i, o), n = l[2], s = i / e, r = o / e, c = 1 - n, f = [
    [c * s * s + n, c * s * r, e * r],
    [c * s * r, c * r * r + n, -e * s],
    [-e * r, e * s, n]
  ], a = Math.atan2(e, n) * 180 / Math.PI;
  return {
    rows: f,
    rotation: { axis: [s, r, 0], deg: a, apply: `.rotate([${Z(s)}, ${Z(r)}, 0], ${Z(a)})` }
  };
}
function Z(l) {
  return Math.round(l * 1e6) / 1e6 + 0;
}
function qt(l) {
  const { vertices: t, triangles: i } = l, o = i.length / 3 | 0, e = t.length / 3 | 0, n = new Float64Array(o * 3), s = new Float64Array(o);
  for (let a = 0; a < o; a++) {
    const u = i[3 * a] * 3, d = i[3 * a + 1] * 3, h = i[3 * a + 2] * 3, M = t[d] - t[u], m = t[d + 1] - t[u + 1], y = t[d + 2] - t[u + 2], g = t[h] - t[u], x = t[h + 1] - t[u + 1], b = t[h + 2] - t[u + 2], I = m * b - y * x, p = y * g - M * b, z = M * x - m * g, A = Math.hypot(I, p, z);
    s[a] = A / 2, A / 2 > J && (n[3 * a] = I / A, n[3 * a + 1] = p / A, n[3 * a + 2] = z / A);
  }
  const r = /* @__PURE__ */ new Map(), c = (a, u) => a < u ? a * e + u : u * e + a;
  for (let a = 0; a < o; a++)
    for (let u = 0; u < 3; u++) {
      const d = c(i[3 * a + u], i[3 * a + (u + 1) % 3]), h = r.get(d);
      h === void 0 ? r.set(d, [a]) : h.push(a);
    }
  const f = new Int32Array(o * 3).fill(-1);
  for (let a = 0; a < o; a++)
    for (let u = 0; u < 3; u++) {
      const d = r.get(c(i[3 * a + u], i[3 * a + (u + 1) % 3]));
      d.length === 2 && (f[3 * a + u] = d[0] === a ? d[1] : d[0]);
    }
  return { mesh: l, triCount: o, normals: n, areas: s, neighbors: f };
}
function Ht(l, t, i, o, e) {
  const n = new Float64Array(t), s = new Float64Array(t), r = new Float64Array(t);
  let c = 1 / 0, f = -1 / 0, a = 1 / 0, u = -1 / 0, d = 1 / 0, h = -1 / 0;
  for (let m = 0; m < t; m++) {
    const y = l[3 * m], g = l[3 * m + 1], x = l[3 * m + 2], b = i[0] * y + i[1] * g + i[2] * x, I = o[0] * y + o[1] * g + o[2] * x, p = e[0] * y + e[1] * g + e[2] * x;
    n[m] = b, s[m] = I, r[m] = p, b < c && (c = b), b > f && (f = b), I < a && (a = I), I > u && (u = I), p < d && (d = p), p > h && (h = p);
  }
  t === 0 && (c = f = a = u = d = h = 0);
  const M = { x: f - c, y: u - a, z: h - d };
  return { pu: n, pv: s, pw: r, wMin: d, sizeMm: M };
}
function Wt(l, t, i, o, e, n, s, r) {
  const c = new Uint8Array(t), f = new Uint8Array(t);
  let a = 0;
  const u = [];
  for (let d = 0; d < t; d++) {
    if (i[d] <= J)
      continue;
    const h = n(d), M = l[3 * d], m = l[3 * d + 1], y = l[3 * d + 2];
    if (h > Dt && s(M) && s(m) && s(y)) {
      c[d] = 1, a += i[d], u.push(o[M], e[M], o[m], e[m], o[y], e[y]);
      continue;
    }
    h > r && (f[d] = 1);
  }
  return { isBed: c, isSteep: f, contactArea: a, contactPts: u };
}
function Zt(l, t, i, o, e, n) {
  const s = new Array(i * 2);
  for (let h = 0; h < i; h++)
    s[2 * h] = l[h], s[2 * h + 1] = t[h];
  const r = on(lt(s)), c = lt(e), f = o > 0 ? rn(c) : 0, a = r > J ? o / r : 0, u = f > 0 ? n / f : 1 / 0;
  return { bedContact: { areaMm2: o, footprintMm2: r, ratio: a, minBaseMm: f, heightMm: n, tipRatio: u }, ratio: a, tipRatio: u };
}
function Gt(l, t, i, o, e) {
  let n = 0;
  for (let s = 0; s < l; s++) {
    if (!t[s] || o[s] !== -1)
      continue;
    const r = [s];
    o[s] = n;
    for (let c = 0; c < r.length; c++) {
      const f = r[c];
      for (let a = 0; a < 3; a++) {
        const u = i[3 * f + a];
        u >= 0 && t[u] && o[u] === -1 && (o[u] = n, r.push(u));
      }
    }
    e(r, n), n++;
  }
}
function jt(l, t, i, o) {
  const { T: e, V: n, rw: s, isBed: r, onBed: c } = l;
  if (c(t) && c(i))
    return !0;
  if (o < 0)
    return !1;
  if (r[o])
    return !0;
  const f = e[3 * o], a = e[3 * o + 1], u = e[3 * o + 2], d = f !== t && f !== i ? f : a !== t && a !== i ? a : u, h = n[3 * i] - n[3 * t], M = n[3 * i + 1] - n[3 * t + 1], m = n[3 * i + 2] - n[3 * t + 2], y = Math.hypot(h, M, m);
  if (y <= 0)
    return !1;
  const g = n[3 * d] - n[3 * t], x = n[3 * d + 1] - n[3 * t + 1], b = n[3 * d + 2] - n[3 * t + 2], I = (g * h + x * M + b * m) / (y * y), p = g - I * h, z = x - I * M, A = b - I * m, C = Math.hypot(p, z, A), E = p * s[0] + z * s[1] + A * s[2];
  return C > 0 && E < -1e-3 * C;
}
function Ut(l, t, i) {
  const { mesh: o, T: e, V: n, areas: s, pu: r, pv: c, pw: f, wMin: a, neighbors: u, regionOf: d, settings: h, downOf: M } = l;
  let m = 0, y = 0, g = 0, x = !0;
  const b = /* @__PURE__ */ new Map(), I = [1 / 0, 1 / 0, 1 / 0], p = [-1 / 0, -1 / 0, -1 / 0], z = [], A = [], C = Math.max(1, Math.ceil(t.length * 4 / Ft));
  t.forEach((w, L) => {
    m += s[w];
    const V = M(w);
    V > y && (y = V), V < Lt && (x = !1);
    const S = o.faceOfTri[w];
    b.set(S, (b.get(S) ?? 0) + s[w]);
    const R = [e[3 * w], e[3 * w + 1], e[3 * w + 2]];
    for (const N of R) {
      f[N] - a > g && (g = f[N] - a);
      for (let D = 0; D < 3; D++) {
        const F = n[3 * N + D];
        F < I[D] && (I[D] = F), F > p[D] && (p[D] = F);
      }
    }
    const nt = (r[R[0]] + r[R[1]] + r[R[2]]) / 3, et = (c[R[0]] + c[R[1]] + c[R[2]]) / 3;
    if (L % C === 0) {
      A.push(nt, et);
      for (const N of R)
        A.push(0.75 * r[N] + 0.25 * nt, 0.75 * c[N] + 0.25 * et);
    }
    for (let N = 0; N < 3; N++) {
      const D = u[3 * w + N];
      if (D >= 0 && d[D] === i)
        continue;
      const F = R[N], q = R[(N + 1) % 3];
      z.push({ ax: r[F], ay: c[F], bx: r[q], by: c[q], anchored: jt(l, F, q, D) });
    }
  });
  let E, O = -1;
  for (const [w, L] of [...b.entries()].sort((V, S) => V[0] - S[0]))
    L > O && (O = L, E = o.faceRefs[w]);
  const T = {
    status: "unsupported",
    areaMm2: m,
    maxOverhangDeg: Math.asin(Math.min(1, y)) * 180 / Math.PI,
    horizontal: x,
    bboxMin: I,
    bboxMax: p,
    ...E !== void 0 ? { faceRef: E } : {}
  }, v = z.filter((w) => w.anchored);
  if (v.length === 0)
    return T.reachMm = 1 / 0, T;
  if (g <= h.nozzleMm + U)
    return T.status = "first-layer", T;
  const B = Jt(A, z, v);
  if (Number.isFinite(B))
    return T.spanMm = B, T.status = B <= h.maxBridgeMm + Vt ? "bridged" : "unsupported", T;
  const P = A.slice();
  for (const w of z)
    w.anchored || P.push(w.ax, w.ay, w.bx, w.by);
  let k = 0;
  for (let w = 0; w < P.length; w += 2)
    k = Math.max(k, sn(P[w], P[w + 1], v));
  return T.reachMm = k, T.status = k <= h.nozzleMm + U ? "short-reach" : "unsupported", T;
}
function Kt(l, t, i) {
  const { mesh: o, triCount: e, normals: n, areas: s, neighbors: r } = l, c = o.vertices, f = o.triangles, a = c.length / 3 | 0, u = Xt(t), [d, h, M] = u.rows, { pu: m, pv: y, pw: g, wMin: x, sizeMm: b } = Ht(c, a, d, h, M), I = (S) => g[S] - x <= vt, p = Math.sin(i.maxOverhangDeg * Math.PI / 180) + U, z = (S) => -(n[3 * S] * M[0] + n[3 * S + 1] * M[1] + n[3 * S + 2] * M[2]), { isBed: A, isSteep: C, contactArea: E, contactPts: O } = Wt(f, e, s, m, y, z, I, p), { bedContact: T, ratio: v, tipRatio: B } = Zt(m, y, a, E, O, b.z), P = new Int32Array(e).fill(-1), k = [], w = {
    mesh: o,
    T: f,
    V: c,
    areas: s,
    pu: m,
    pv: y,
    pw: g,
    wMin: x,
    neighbors: r,
    regionOf: P,
    rw: M,
    isBed: A,
    settings: i,
    downOf: z,
    onBed: I
  };
  Gt(e, C, r, P, (S, R) => {
    k.push(Ut(w, S, R));
  }), k.sort((S, R) => R.areaMm2 - S.areaMm2);
  const L = k.filter((S) => S.status === "unsupported").reduce((S, R) => S + R.areaMm2, 0), V = !(b.x > i.bedSizeMm.x || b.y > i.bedSizeMm.y || b.z > i.bedSizeMm.z);
  return {
    buildDirection: [...t],
    ...u.label !== void 0 ? { label: u.label } : {},
    rotation: u.rotation,
    sizeMm: b,
    fitsBed: V,
    unsupportedAreaMm2: L,
    overhangs: k,
    bedContact: T,
    bedContactLow: v < Nt,
    tipRisk: E > 0 && B > Ot
  };
}
function Qt(l, t) {
  const i = K.map((e) => Kt(l, tt[e].dir, t)), o = new Map(K.map((e, n) => [e, n]));
  return i.slice().sort((e, n) => {
    if (e.fitsBed !== n.fitsBed)
      return e.fitsBed ? -1 : 1;
    const s = e.unsupportedAreaMm2, r = n.unsupportedAreaMm2;
    return ct(s, r) ? e.bedContactLow !== n.bedContactLow ? e.bedContactLow ? 1 : -1 : Bt(e.sizeMm.z, n.sizeMm.z) ? ct(e.bedContact.areaMm2, n.bedContact.areaMm2) ? o.get(e.label) - o.get(n.label) : n.bedContact.areaMm2 - e.bedContact.areaMm2 : e.sizeMm.z - n.sizeMm.z : s - r;
  });
}
function Jt(l, t, i) {
  const o = [];
  for (let r = 0; r < at; r++)
    o.push(r * Math.PI / at);
  const e = i.map((r) => ({ s: r, len: Math.hypot(r.bx - r.ax, r.by - r.ay) })).sort((r, c) => c.len - r.len).slice(0, $t);
  for (const { s: r } of e) {
    let c = Math.atan2(r.by - r.ay, r.bx - r.ax) + Math.PI / 2;
    c = (c % Math.PI + Math.PI) % Math.PI, o.push(c);
  }
  const n = [...new Set(o.map((r) => Math.round(r * 1e9) / 1e9))].sort((r, c) => r - c);
  let s = 1 / 0;
  for (const r of n) {
    const c = Math.cos(r), f = Math.sin(r);
    let a = 0, u = !0;
    for (let d = 0; d < l.length && u; d += 2) {
      const h = en(l[d], l[d + 1], c, f, t);
      h === void 0 ? u = !1 : h > a && (a = h, a >= s && (u = !1));
    }
    u && (s = a);
  }
  return s;
}
function tn(l, t, i, o, e) {
  const n = [];
  for (const s of e) {
    const r = s.bx - s.ax, c = s.by - s.ay, f = i * c - o * r;
    if (Math.abs(f) < 1e-12)
      continue;
    const a = s.ax - l, u = s.ay - t, d = (a * c - u * r) / f, h = (a * o - u * i) / f;
    h < -1e-9 || h > 1 + 1e-9 || n.push({ t: d, anchored: s.anchored });
  }
  return n;
}
function ft(l, t, i) {
  return l === void 0 || t < l.t - 1e-7 ? { t, anchored: i } : t <= l.t + 1e-7 ? { t: l.t, anchored: l.anchored && i } : l;
}
function nn(l) {
  let t, i;
  for (const o of l)
    o.t > 1e-9 ? t = ft(t, o.t, o.anchored) : o.t < -1e-9 && (i = ft(i, -o.t, o.anchored));
  return { fwd: t, back: i };
}
function en(l, t, i, o, e) {
  const n = tn(l, t, i, o, e), { fwd: s, back: r } = nn(n);
  if (!(s === void 0 || r === void 0) && !(!s.anchored || !r.anchored))
    return s.t + r.t;
}
function sn(l, t, i) {
  let o = 1 / 0;
  for (const e of i) {
    const n = e.bx - e.ax, s = e.by - e.ay, r = n * n + s * s;
    let c = r > 0 ? ((l - e.ax) * n + (t - e.ay) * s) / r : 0;
    c = Math.max(0, Math.min(1, c));
    const f = Math.hypot(l - (e.ax + c * n), t - (e.ay + c * s));
    f < o && (o = f);
  }
  return o;
}
function lt(l) {
  const t = [];
  for (let n = 0; n + 1 < l.length; n += 2)
    t.push([l[n], l[n + 1]]);
  if (t.sort((n, s) => n[0] - s[0] || n[1] - s[1]), t.length < 3)
    return t.flat();
  const i = (n, s, r) => (s[0] - n[0]) * (r[1] - n[1]) - (s[1] - n[1]) * (r[0] - n[0]), o = [];
  for (const n of t) {
    for (; o.length >= 2 && i(o[o.length - 2], o[o.length - 1], n) <= 1e-12; )
      o.pop();
    o.push(n);
  }
  const e = [];
  for (let n = t.length - 1; n >= 0; n--) {
    const s = t[n];
    for (; e.length >= 2 && i(e[e.length - 2], e[e.length - 1], s) <= 1e-12; )
      e.pop();
    e.push(s);
  }
  return [...o.slice(0, -1), ...e.slice(0, -1)].flat();
}
function on(l) {
  let t = 0;
  const i = l.length / 2;
  for (let o = 0; o < i; o++) {
    const e = (o + 1) % i;
    t += l[2 * o] * l[2 * e + 1] - l[2 * e] * l[2 * o + 1];
  }
  return Math.abs(t) / 2;
}
function rn(l) {
  const t = l.length / 2;
  if (t < 3)
    return 0;
  let i = 1 / 0;
  for (let o = 0; o < t; o++) {
    const e = (o + 1) % t, n = l[2 * e] - l[2 * o], s = l[2 * e + 1] - l[2 * o + 1], r = Math.hypot(n, s);
    if (r <= 0)
      continue;
    let c = 0;
    for (let f = 0; f < t; f++) {
      const a = Math.abs((l[2 * f] - l[2 * o]) * s - (l[2 * f + 1] - l[2 * o + 1]) * n) / r;
      a > c && (c = a);
    }
    c < i && (i = c);
  }
  return Number.isFinite(i) ? i : 0;
}
const Mt = 1, Q = Object.freeze({
  nozzleMm: 0.4,
  maxOverhangDeg: 45,
  maxBridgeMm: 10,
  minWallMm: 0.8,
  bedSizeMm: Object.freeze({ x: 220, y: 220, z: 250 })
}), ut = 5e5, yt = 10, ht = { unsupported: 0, "short-reach": 1, "first-layer": 2, bridged: 3 };
function cn(l, t = yt) {
  return {
    ...l.label !== void 0 ? { label: l.label } : {},
    buildDirection: l.buildDirection,
    rotation: { axis: l.rotation.axis, deg: l.rotation.deg },
    sizeMm: l.sizeMm,
    fitsBed: l.fitsBed,
    unsupportedAreaMm2: l.unsupportedAreaMm2,
    overhangRegions: l.overhangs.length,
    unsupportedRegions: l.overhangs.filter((i) => i.status === "unsupported").length,
    overhangsOmitted: Math.max(0, l.overhangs.length - t),
    overhangs: [...l.overhangs].sort((i, o) => ht[i.status] - ht[o.status] || o.areaMm2 - i.areaMm2).slice(0, t).map(({ status: i, areaMm2: o, maxOverhangDeg: e, spanMm: n, reachMm: s, bboxMin: r, bboxMax: c }) => ({ status: i, areaMm2: o, maxOverhangDeg: e, ...n !== void 0 ? { spanMm: n } : {}, ...s !== void 0 && Number.isFinite(s) ? { reachMm: s } : {}, bboxMin: r, bboxMax: c })),
    bedContactMm2: l.bedContact.areaMm2,
    bedContactLow: l.bedContactLow,
    tipRisk: l.tipRisk
  };
}
function an(l) {
  const t = { ...Q, ...l, bedSizeMm: { ...Q.bedSizeMm, ...l.bedSizeMm } };
  if ([t.nozzleMm, t.maxBridgeMm, t.minWallMm, t.bedSizeMm.x, t.bedSizeMm.y, t.bedSizeMm.z].some((o) => !Number.isFinite(o) || o <= 0 || o > 1e5) || !Number.isFinite(t.maxOverhangDeg) || t.maxOverhangDeg <= 0 || t.maxOverhangDeg >= 90)
    throw new RangeError(dt("Printability settings must be finite positive millimetres and an overhang angle between 0 and 90 degrees"));
  return t;
}
function fn(l, { allOverhangs: t, ...i } = {}) {
  const o = an(i), e = l.filter((c) => !c.reference && !c.hole && c.indices.length > 0), n = e.reduce((c, f) => c + f.indices.length / 3, 0);
  if (n > ut)
    throw new RangeError(dt`Printability check is limited to ${ut} triangles; the design has ${n}`);
  const s = [], r = e.map((c) => {
    const f = bt(c), a = It(f), u = _t(f, o.minWallMm, { bvh: new mt(f) }), d = {
      id: c.id,
      name: c.name,
      triangles: f.triangles.length / 3,
      topology: a,
      minWall: { thresholdMm: o.minWallMm, thinnestMm: Number.isFinite(u.thinnestMm) ? u.thinnestMm : null, violations: u.violations, truncated: u.truncated, sampleCount: u.sampleCount }
    };
    if (!a.watertight)
      s.push(`${c.name}: mesh is not watertight (${a.openEdges} open, ${a.nonManifoldEdges} non-manifold edges)`);
    else {
      const h = f.triangles.length / 3, M = qt({ vertices: f.vertices, triangles: f.triangles, faceOfTri: Array.from({ length: h }, (g, x) => x), faceRefs: [] }), m = Qt(M, o).map((g) => cn(g, t ? 1e3 : yt));
      d.orientations = m, d.current = m.find((g) => g.label === "+z");
      const y = m[0];
      y.fitsBed ? y.unsupportedAreaMm2 > 0 && s.push(`${c.name}: needs support in every axis orientation (best ${y.label}: ${y.unsupportedAreaMm2.toFixed(1)} mm² unsupported)`) : s.push(`${c.name}: does not fit the ${o.bedSizeMm.x}×${o.bedSizeMm.y}×${o.bedSizeMm.z} mm bed in any axis orientation`), d.current && y.label !== "+z" && d.current.unsupportedAreaMm2 > y.unsupportedAreaMm2 && s.push(`${c.name}: printing with ${y.label} up reduces unsupported area`);
    }
    return u.violations.length && s.push(`${c.name}: walls thinner than ${o.minWallMm} mm (thinnest ${u.thinnestMm.toFixed(2)} mm)`), d;
  });
  return { version: Mt, settings: o, bodies: r, issues: s, disclaimer: "Sampled engineering screening of the tessellated mesh, not a guarantee of a successful print." };
}
var hn = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  DEFAULT_PRINTABILITY_SETTINGS: Q,
  PRINTABILITY_CHECK_VERSION: Mt,
  checkPrintability: fn
});
export {
  Q as D,
  Mt as P,
  mt as T,
  H as a,
  _t as b,
  fn as c,
  hn as p
};
