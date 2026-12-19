import { n as ce, S as ee, a as ae, b as ue, c as de, d as me } from "./geometry.worker-CXu7fbYA.js";
const ge = [
  { id: "generic-marlin", label: "Generic Marlin" },
  { id: "generic-klipper", label: "Generic Klipper" },
  { id: "bambu-a1", label: "Bambu Lab A1" },
  { id: "bambu-p1s", label: "Bambu Lab P1S / X1" },
  { id: "prusa-mk3s", label: "Prusa i3 MK3S+" },
  { id: "prusa-mini", label: "Prusa MINI" },
  { id: "creality-ender3", label: "Creality Ender 3" }
];
let F;
async function fe() {
  return F || (F = (async () => {
    typeof globalThis.self > "u" && (globalThis.self = globalThis);
    const [u, i] = await Promise.all([
      import("./kiri-fdm-engine-BkzB-_wU.js"),
      import("./kiri-fdm-profiles-Cg3rNOyv.js")
    ]), e = i.default ?? i;
    return { engine: u, profiles: e };
  })()), F;
}
function pe(u) {
  switch (u) {
    case "gyroid":
      return "gyroid";
    case "hex":
      return "hex";
    case "cubic":
      return "cubic";
    case "rectilinear":
      return "linear";
    case "lines":
      return "linear";
    default:
      return "grid";
  }
}
function be(u) {
  if (!u)
    return ee;
  const i = u.toLowerCase();
  return i.includes("infill") || i.includes("sparse") || i.includes("support") ? ae : i.includes("solid") || i.includes("top") || i.includes("bottom") || i.includes("skin") ? ue : i.includes("inner") ? de : i.includes("brim") || i.includes("skirt") || i.includes("raft") ? me : ee;
}
async function Me(u, i = {}) {
  const e = ce(i), { engine: te, profiles: _ } = await fe(), { FDM: p, newWidget: ie, conf: C, POLY: P } = te;
  let z = 0, d = 1 / 0, b = -1 / 0, h = 1 / 0, y = -1 / 0, m = 1 / 0, L = -1 / 0;
  for (const t of u) {
    const r = t.positions, c = t.indices;
    if (!(!r.length || !c.length)) {
      z += Math.floor(c.length / 3);
      for (let n = 0; n < r.length; n += 3) {
        const s = r[n], o = -r[n + 2], l = r[n + 1];
        s < d && (d = s), s > b && (b = s), o < h && (h = o), o > y && (y = o), l < m && (m = l), l > L && (L = l);
      }
    }
  }
  if (z === 0 || !Number.isFinite(d))
    throw new Error("Build a solid before slicing");
  const N = b - d, D = y - h, B = L - m, O = (d + b) / 2, W = (h + y) / 2, S = new Float32Array(z * 9);
  let k = 0;
  for (const t of u) {
    const r = t.positions, c = t.indices;
    for (let n = 0; n + 2 < c.length; n += 3)
      for (let s = 0; s < 3; s++) {
        const o = c[n + s] * 3;
        S[k++] = r[o] - O, S[k++] = -r[o + 2] - W, S[k++] = r[o + 1] - m;
      }
  }
  const re = i.printerProfile ?? (e.flavor === "bambu" ? "bambu-a1" : e.flavor === "klipper" ? "generic-klipper" : "generic-marlin"), R = _[re] ?? _["generic-marlin"], x = Object.assign(structuredClone(C.defaults.fdm.d), R?.device ? structuredClone(R.device) : {}), H = Number(x.bedWidth ?? e.bedSizeMm[0]), K = Number(x.bedDepth ?? e.bedSizeMm[1]), A = Number(x.maxHeight ?? e.bedSizeMm[2]), ne = Object.assign(structuredClone(C.defaults.fdm.p), {
    sliceHeight: e.layerHeightMm,
    firstSliceHeight: e.firstLayerHeightMm,
    sliceLineWidth: e.lineWidthMm,
    sliceShells: e.walls,
    sliceTopLayers: e.topLayers,
    sliceBottomLayers: e.bottomLayers,
    sliceFillSparse: e.infillPercent / 100,
    sliceFillType: pe(e.infillPattern),
    sliceSupportEnable: !!i.supports,
    sliceSupportDensity: Math.max(0.05, Math.min(0.5, (i.supportDensityPercent ?? 15) / 100)),
    firstLayerBrim: e.brimMm > 0 ? Math.max(1, Math.round(e.brimMm / e.lineWidthMm)) : 0,
    outputTemp: e.nozzleTempC,
    outputBedTemp: e.bedTempC,
    firstLayerNozzleTemp: e.nozzleTempC,
    firstLayerBedTemp: e.bedTempC,
    outputFeedrate: e.printSpeedMmS,
    firstLayerRate: e.firstLayerSpeedMmS,
    outputSeekrate: e.travelSpeedMmS,
    outputRetractDist: e.retractMm,
    outputRetractSpeed: e.retractSpeedMmS,
    zHopDistance: e.zHopMm
  }), I = {
    mode: "FDM",
    controller: { threaded: !1 },
    render: !1,
    filter: { FDM: R?.label ?? "Generic" },
    device: x,
    process: ne
  }, g = ie("cad-1");
  g.loadVertices(S), g.settings = I;
  const T = globalThis, se = T.self.kiri_worker, $ = {
    current: { print: null, mode: "FDM" },
    setPrint(t) {
      return this.current.print = t, t;
    },
    minions: {
      running: !1,
      concurrent: 0,
      setPoints() {
      },
      broadcast() {
      },
      subtract({ a: t, b: r, outA: c, outB: n, z: s, area: o, wasm: l }) {
        return P.subtract(t, r, c, n, s, o, { wasm: l }), Promise.resolve();
      },
      union(t, r) {
        return Promise.resolve(P.union(t, r, !0));
      },
      fill(t, r, c, n, s, o) {
        const l = P.fillArea(t, r, c, [], s, o);
        return n && n.push(...l), Promise.resolve(l);
      }
    },
    cache: { "cad-1": g }
  };
  T.self.kiri_worker = $;
  try {
    await new Promise((a, f) => {
      p.slice(I, g, () => {
      }, (M) => M ? f(M) : a());
    }), p.slicePost && p.slicePost(I, () => {
    }), await p.prepare([g], I, () => {
    });
    const t = $.current.print;
    if (!t)
      throw new Error("Kiri:Moto produced no print output");
    const r = [];
    await p.export(t, (a) => {
      a !== void 0 && r.push(a);
    });
    const c = r.join(`
`) + `
`, n = [], s = t.output ?? [];
    for (let a = 0; a < s.length; a++) {
      const f = s[a], M = [], Y = [];
      let j = 0, Z = 0, V = 0, U = !1;
      for (let E = 0; E < f.length; E++) {
        const v = f[E], w = v.point;
        if (!w)
          continue;
        const q = w.x + O, J = w.z + m, Q = -(w.y + W);
        U && v.emit > 0 && (M.push(j, Z, V, q, J, Q), Y.push(be(v.type))), j = q, Z = J, V = Q, U = !0;
      }
      const le = Number(f.z ?? f.slice?.z ?? (a + 1) * e.layerHeightMm);
      n.push({
        index: a,
        zMm: le,
        segments: new Float32Array(M),
        roles: new Uint8Array(Y)
      });
    }
    const o = Math.PI * (e.filamentDiameterMm / 2) ** 2, l = Number(t.distance || 0), oe = l * o / 1e3 * e.densityGcm3, G = N <= H + 0.01 && D <= K + 0.01 && B <= A + 0.01, X = [];
    return G || X.push(`Model (${N.toFixed(1)} × ${D.toFixed(1)} × ${B.toFixed(1)} mm) exceeds bed (${H} × ${K} × ${A} mm).`), {
      gcode: c,
      layers: n,
      warnings: X,
      settings: e,
      stats: {
        layers: n.length,
        filamentMm: l,
        filamentGrams: oe,
        estimatedSeconds: Math.max(1, Math.round(Number(t.time || 0))),
        boundsMm: { min: [d, h, m], max: [b, y, L] },
        fitsBed: G
      }
    };
  } finally {
    T.self.kiri_worker = se;
  }
}
export {
  ge as KIRI_PRINTER_PROFILES,
  Me as sliceBodiesWithKiri
};
