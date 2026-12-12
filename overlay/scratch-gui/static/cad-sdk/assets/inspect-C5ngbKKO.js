import { c as D } from "./printability-CUOvQpql.js";
import "./geometry.worker-BfOf9C_-.js";
function L(q) {
  return q.filter((t) => !t.reference && !t.hole).map((t) => {
    const o = t.positions, M = t.indices;
    let s = 0, l = 0;
    const u = [0, 0, 0], n = [0, 0, 0, 0, 0, 0];
    for (let e = 0; e < M.length; e += 3) {
      const m = M[e] * 3, a = M[e + 1] * 3, p = M[e + 2] * 3, r = o[m], h = o[m + 1], f = o[m + 2], x = o[a], k = o[a + 1], v = o[a + 2], z = o[p], g = o[p + 1], b = o[p + 2], A = (r * (k * b - v * g) - h * (x * b - v * z) + f * (x * g - k * z)) / 6;
      s += A, u[0] += A * (r + x + z) / 4, u[1] += A * (h + k + g) / 4, u[2] += A * (f + v + b) / 4;
      const P = r + x + z, y = h + k + g, B = f + v + b, w = A / 20;
      n[0] += w * (r * r + x * x + z * z + P * P), n[1] += w * (h * h + k * k + g * g + y * y), n[2] += w * (f * f + v * v + b * b + B * B), n[3] += w * (r * h + x * k + z * g + P * y), n[4] += w * (h * f + k * v + g * b + y * B), n[5] += w * (f * r + v * x + b * z + B * P);
      const E = x - r, G = k - h, I = v - f, K = z - r, T = g - h, C = b - f;
      l += Math.hypot(G * C - I * T, I * K - E * C, E * T - G * K) / 2;
    }
    const i = D({ triangles: M }), c = Math.abs(s) > 1e-12 ? u.map((e) => e / s) : [0, 0, 0], d = [
      n[0] - s * c[0] * c[0],
      n[1] - s * c[1] * c[1],
      n[2] - s * c[2] * c[2],
      n[3] - s * c[0] * c[1],
      n[4] - s * c[1] * c[2],
      n[5] - s * c[2] * c[0]
    ];
    return {
      id: t.id,
      name: t.name,
      color: t.color,
      triangles: M.length / 3,
      volumeMm3: s,
      surfaceAreaMm2: l,
      boundsMm: { min: [...t.bounds.min], max: [...t.bounds.max] },
      sizeMm: t.bounds.max.map((e, m) => e - t.bounds.min[m]),
      centroidMm: Math.abs(s) > 1e-12 ? u.map((e) => e / s) : t.bounds.min.map((e, m) => (e + t.bounds.max[m]) / 2),
      topology: i,
      secondMomentsMm5: d
    };
  });
}
function N(q, t) {
  const o = t * 1e-9, [M, s, l, u, n, i] = q.secondMomentsMm5.map((m) => m * o), c = [[s + l, -u, -i], [-u, M + l, -n], [-i, -n, M + s]], { values: d, vectors: e } = F(c);
  return { densityKgM3: t, massG: q.volumeMm3 * o * 1e3, centroidMm: [...q.centroidMm], inertiaKgMm2: c, principalMomentsKgMm2: d, principalAxes: e };
}
function F(q) {
  const t = q.map((s) => [...s]), o = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let s = 0; s < 50; s++) {
    const l = Math.abs(t[0][1]) + Math.abs(t[0][2]) + Math.abs(t[1][2]), u = Math.abs(t[0][0]) + Math.abs(t[1][1]) + Math.abs(t[2][2]);
    if (l <= 1e-15 * Math.max(u, 1e-300))
      break;
    for (const [n, i] of [[0, 1], [0, 2], [1, 2]]) {
      if (t[n][i] === 0)
        continue;
      const c = (t[i][i] - t[n][n]) / (2 * t[n][i]), d = Math.sign(c || 1) / (Math.abs(c) + Math.sqrt(c * c + 1)), e = 1 / Math.sqrt(d * d + 1), m = d * e;
      for (let a = 0; a < 3; a++) {
        const p = t[a][n], r = t[a][i];
        t[a][n] = e * p - m * r, t[a][i] = m * p + e * r;
      }
      for (let a = 0; a < 3; a++) {
        const p = t[n][a], r = t[i][a];
        t[n][a] = e * p - m * r, t[i][a] = m * p + e * r;
      }
      for (let a = 0; a < 3; a++) {
        const p = o[a][n], r = o[a][i];
        o[a][n] = e * p - m * r, o[a][i] = m * p + e * r;
      }
    }
  }
  const M = [0, 1, 2].sort((s, l) => t[s][s] - t[l][l]);
  return { values: M.map((s) => t[s][s]), vectors: M.map((s) => [o[0][s], o[1][s], o[2][s]]) };
}
export {
  L as inspectBodies,
  N as massProperties,
  F as symmetricEigen
};
