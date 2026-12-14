import { c as j, w as C, t as D } from "./geometry.worker-CnyBvn5e.js";
function J(u) {
  return u.filter((e) => !e.reference && !e.hole).map((e) => {
    const o = e.positions, l = e.indices;
    let n = 0, M = 0;
    const f = [0, 0, 0], t = [0, 0, 0, 0, 0, 0];
    for (let a = 0; a < l.length; a += 3) {
      const m = l[a] * 3, s = l[a + 1] * 3, p = l[a + 2] * 3, c = o[m], h = o[m + 1], g = o[m + 2], d = o[s], x = o[s + 1], k = o[s + 2], v = o[p], z = o[p + 1], w = o[p + 2], b = (c * (x * w - k * z) - h * (d * w - k * v) + g * (d * z - x * v)) / 6;
      n += b, f[0] += b * (c + d + v) / 4, f[1] += b * (h + x + z) / 4, f[2] += b * (g + k + w) / 4;
      const $ = c + d + v, I = h + x + z, T = g + k + w, E = b / 20;
      t[0] += E * (c * c + d * d + v * v + $ * $), t[1] += E * (h * h + x * x + z * z + I * I), t[2] += E * (g * g + k * k + w * w + T * T), t[3] += E * (c * h + d * x + v * z + $ * I), t[4] += E * (h * g + x * k + z * w + I * T), t[5] += E * (g * c + k * d + w * v + T * $);
      const A = d - c, P = x - h, B = k - g, G = v - c, K = z - h, N = w - g;
      M += Math.hypot(P * N - B * K, B * G - A * N, A * K - P * G) / 2;
    }
    const i = j(C(e)), r = Math.abs(n) > 1e-12 ? f.map((a) => a / n) : [0, 0, 0], q = [
      t[0] - n * r[0] * r[0],
      t[1] - n * r[1] * r[1],
      t[2] - n * r[2] * r[2],
      t[3] - n * r[0] * r[1],
      t[4] - n * r[1] * r[2],
      t[5] - n * r[2] * r[0]
    ];
    return {
      id: e.id,
      name: e.name,
      color: e.color,
      triangles: l.length / 3,
      volumeMm3: n,
      surfaceAreaMm2: M,
      boundsMm: { min: [...e.bounds.min], max: [...e.bounds.max] },
      sizeMm: e.bounds.max.map((a, m) => a - e.bounds.min[m]),
      centroidMm: Math.abs(n) > 1e-12 ? f.map((a) => a / n) : e.bounds.min.map((a, m) => (a + e.bounds.max[m]) / 2),
      topology: i,
      secondMomentsMm5: q
    };
  });
}
function L(u, e) {
  const o = e * 1e-9, [l, n, M, f, t, i] = u.secondMomentsMm5.map((m) => m * o), r = [[n + M, -f, -i], [-f, l + M, -t], [-i, -t, l + n]], { values: q, vectors: a } = F(r);
  return { densityKgM3: e, massG: u.volumeMm3 * o * 1e3, centroidMm: [...u.centroidMm], inertiaKgMm2: r, principalMomentsKgMm2: q, principalAxes: a };
}
function F(u) {
  const e = u.map((n) => [...n]), o = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let n = 0; n < 50; n++) {
    const M = Math.abs(e[0][1]) + Math.abs(e[0][2]) + Math.abs(e[1][2]), f = Math.abs(e[0][0]) + Math.abs(e[1][1]) + Math.abs(e[2][2]);
    if (M <= 1e-15 * Math.max(f, 1e-300))
      break;
    for (const [t, i] of [[0, 1], [0, 2], [1, 2]]) {
      if (e[t][i] === 0)
        continue;
      const r = (e[i][i] - e[t][t]) / (2 * e[t][i]), q = Math.sign(r || 1) / (Math.abs(r) + Math.sqrt(r * r + 1)), a = 1 / Math.sqrt(q * q + 1), m = q * a;
      for (let s = 0; s < 3; s++) {
        const p = e[s][t], c = e[s][i];
        e[s][t] = a * p - m * c, e[s][i] = m * p + a * c;
      }
      for (let s = 0; s < 3; s++) {
        const p = e[t][s], c = e[i][s];
        e[t][s] = a * p - m * c, e[i][s] = m * p + a * c;
      }
      for (let s = 0; s < 3; s++) {
        const p = o[s][t], c = o[s][i];
        o[s][t] = a * p - m * c, o[s][i] = m * p + a * c;
      }
    }
  }
  const l = [0, 1, 2].sort((n, M) => e[n][n] - e[M][M]);
  return { values: l.map((n) => e[n][n]), vectors: l.map((n) => [o[0][n], o[1][n], o[2][n]]) };
}
function O(u) {
  return u.filter((e) => !e.reference && !e.hole && e.indices.length).flatMap((e) => {
    const { openEdges: o, nonManifoldEdges: l, degenerateTriangles: n, watertight: M } = j(C(e));
    return M ? [] : [{ id: e.id, name: e.name, openEdges: o, nonManifoldEdges: l, degenerateTriangles: n }];
  });
}
function Q(u) {
  return u.map((e) => D`Not a closed solid after welding, check before printing: ${e.name} (${e.openEdges} open, ${e.nonManifoldEdges} non-manifold edges, ${e.degenerateTriangles} degenerate triangles)`).join(`
`);
}
export {
  O as exportMeshIssues,
  Q as formatExportMeshIssues,
  J as inspectBodies,
  L as massProperties,
  F as symmetricEigen
};
