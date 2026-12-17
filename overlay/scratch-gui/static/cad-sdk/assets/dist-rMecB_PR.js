var Va = Object.defineProperty;
var qa = (e, t, n) => t in e ? Va(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var Te = (e, t, n) => qa(e, typeof t != "symbol" ? t + "" : t, n);
import { h as wt, b0 as Ot, U as Zt, t as h, b1 as st, aC as vr, a9 as To, b2 as $i, b3 as nr, aW as qt, b4 as Or, b5 as Mi, b6 as Ya, aL as Me, b7 as Wa, b8 as Ka, b9 as ss, ba as Jr, bb as Za, bc as is, bd as rr, be as as, bf as cs, bg as Si, bh as ls, bi as Vr, bj as Xa, bk as Wt, bl as us, bm as po, bn as Ga, bo as $r, bp as Ei, bq as mo, br as Ha, bs as fs, bt as Ai, bu as Qa, bv as ec, i as An, bw as ds, bx as tc, by as go, bz as hs, bA as ps, bB as nc, bC as rc, bD as oc, bE as sc, bF as Ci, bG as Ii, bH as on, ah as ic, a3 as ac, bI as cc, bJ as No, bK as lc, bL as uc, bM as fc, bN as or, bO as ji, bP as Oi, bQ as dc, bR as ms, bS as hc, bT as gs, bU as Di, bV as pc, bW as Ln, bX as sr, bY as mc, bZ as Ti, b_ as bo, b$ as Ni, au as rt, c0 as bs, c1 as gc, c2 as ir, c3 as bc, c4 as yo, c5 as yc, c6 as Xn, c7 as Pi, c8 as wc, c9 as ys, ca as ws, cb as xs, cc as ks, cd as Ri, ce as wo, cf as Li, cg as xc, a$ as _n, al as vs, ch as $s, ci as kc, cj as vc, ck as $c, cl as Mc, cm as Sc, cn as Ms, co as Ss, cp as Ec, cq as Es, cr as As, cs as Cs, ct as Is, cu as Ac, cv as Cc, cw as Ic, cx as jc, cy as js, cz as Oc, cA as Os, cB as Ds, cC as Dc, cD as Tc, cE as Nc, cF as Pc, cG as Rc, aQ as Ts, cH as Lc, cI as _c, cJ as Fc, cK as Bc, cL as Uc, cM as zc, cN as Jc, cO as _i, cP as Fi, cQ as Vc, cR as qc, cS as Yc, cT as Wc, cU as Kc, cV as Zc, cW as Bi, cX as Ui, am as Xc, cY as Gc, cZ as Hc, c_ as Qc, N as Po, c$ as zi, a6 as Ji, d0 as el, Y as tl, d1 as Dn, V as Cn, d2 as mr, d3 as Vi, d4 as Ro, d5 as gr, d6 as Ns, d7 as nl, d8 as rl, d9 as ol, da as sl, db as il, dc as Xt, dd as Lo, de as qi, df as al, dg as cl, dh as ll, z as ul, di as Yi, aK as _o, w as fl, c as dl, dj as At, dk as hl, dl as Ps, dm as pl, dn as ml, dp as yt, dq as gl, dr as Kt, ds as xo, dt as bl, du as yl, dv as qr, dw as Yn, dx as wl, dy as xl, dz as kl, dA as vl, dB as $l, f as Rs } from "./geometry.worker-C4Fc2KZ9.js";
import { aO as $d, aI as Md, dC as Sd, aJ as Ed, dD as Ad, x as Cd, dE as Id, dF as jd, dG as Od, dH as Dd, dI as Td, dJ as Nd, dK as Pd, dL as Rd, dM as Ld, dN as _d, dO as Fd, dP as Bd, dQ as Ud, aN as zd, aH as Jd, dR as Vd } from "./geometry.worker-C4Fc2KZ9.js";
import { D as Yd, P as Wd, T as Kd, b as Zd, c as Xd } from "./printability-BxL9XMeM.js";
import { t as Ml, b as ko, a as Sl, m as Wi, S as El, c as Al, w as Cl, n as Il } from "./mesh-repair-kS8MxgEh.js";
import { r as Hd } from "./mesh-repair-kS8MxgEh.js";
import { exportMeshIssues as eh, formatExportMeshIssues as th, inspectBodies as nh, massProperties as rh, symmetricEigen as oh } from "./inspect-UoM7tGf8.js";
import { MAX_MANUFACTURING_FINDINGS as ih, checkManufacturing as ah } from "./manufacturing-GUN7JZya.js";
import { inspectSurfaceBlends as lh } from "./blends-Bz5LTkAt.js";
import { MAX_OVERLAP_BODIES as fh, materialMeasures as dh } from "./materials-CN9CC_pL.js";
import { checkMechanism as ph } from "./mechanism-Cb4egadE.js";
import { measureDesign as gh } from "./design-measure-BGAxv4eu.js";
import { D as yh, b as wh, r as xh } from "./booklet-CtpWIJki.js";
import { c as vh, i as $h, a as Mh, p as Sh, r as Eh, s as Ah, b as Ch } from "./exact/index-cZuPtlQk.js";
const jl = /* @__PURE__ */ new Set(["__proto__", "prototype", "constructor"]), lt = (e) => !!e && typeof e == "object" && !Array.isArray(e) && (Object.getPrototypeOf(e) === Object.prototype || Object.getPrototypeOf(e) === null);
function Re(e) {
  throw new Error(`Invalid session command: ${e}`);
}
const hn = (e) => typeof e == "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}$/.test(e) && !jl.has(e);
function Rt(e, t) {
  Object.keys(e).some((n) => !t.includes(n)) && Re("unsupported property");
}
function Ls(e) {
  (!Array.isArray(e) || e.length > 2e3 || !Array.from(e).every(hn) || new Set(e).size !== e.length) && Re("expected distinct object identifiers");
}
function Ol(e) {
  const t = /* @__PURE__ */ new Set(), n = [];
  function o(r) {
    if (!(r === null || typeof r == "string" || typeof r == "boolean")) {
      if (typeof r == "number") {
        Number.isFinite(r) || Re("numbers must be finite");
        return;
      }
      !Array.isArray(r) && !lt(r) && Re("values must be JSON data"), n.push({ value: r });
    }
  }
  for (o(e); n.length; ) {
    const r = n.pop();
    if (r.exit) {
      t.delete(r.value);
      continue;
    }
    t.has(r.value) && Re("values must not be cyclic"), t.add(r.value), n.push({ value: r.value, exit: !0 });
    for (const s of Array.isArray(r.value) ? r.value : Object.values(r.value))
      o(s);
  }
}
function _s(e) {
  (!lt(e) || typeof e.present != "boolean") && Re("expected a before/after value"), Rt(e, e.present ? ["present", "value"] : ["present"]), e.present && (Object.hasOwn(e, "value") || Re("missing value"), Ol(e.value));
}
const Ki = (e) => typeof e == "string" && /^[a-zA-Z0-9_-]{1,96}$/.test(e);
function Fs(e) {
  (!Array.isArray(e) || e.length > 2e3) && Re("expected joint relationships");
  const t = /* @__PURE__ */ new Set();
  for (const n of e)
    lt(n) || Re("expected joint relationship"), Rt(n, ["id", "bodyA", "bodyB"]), (!Ki(n.id) || t.has(n.id) || !hn(n.bodyA) || !hn(n.bodyB) || n.bodyA === n.bodyB) && Re("invalid joint relationship"), t.add(n.id);
}
const Dl = /^[A-Za-z0-9@][A-Za-z0-9@/._+-]{0,127}$/;
function Zi(e) {
  lt(e) || Re("expected kernel identity"), Rt(e, ["id", "package", "version"]), [e.id, e.package, e.version].every((t) => typeof t == "string" && Dl.test(t)) || Re("invalid kernel identity");
}
function Tl(e) {
  if (lt(e) || Re("expected command context"), Rt(e, ["sketchJoints", "bodyOperations", "kernel"]), e.sketchJoints === void 0 && e.bodyOperations === void 0 && e.kernel === void 0 && Re("expected command read dependencies"), e.kernel !== void 0 && Zi(e.kernel), e.sketchJoints !== void 0) {
    (!Array.isArray(e.sketchJoints) || !e.sketchJoints.length || e.sketchJoints.length > 256) && Re("expected sketch joint context");
    const t = /* @__PURE__ */ new Set();
    for (const n of e.sketchJoints)
      lt(n) || Re("expected sketch joint context"), Rt(n, ["sketchId", "joints"]), (!hn(n.sketchId) || t.has(n.sketchId)) && Re("expected distinct sketch identifiers"), t.add(n.sketchId), Fs(n.joints);
  }
  if (e.bodyOperations !== void 0) {
    (!Array.isArray(e.bodyOperations) || !e.bodyOperations.length || e.bodyOperations.length > 2e3) && Re("expected body operation context");
    const t = /* @__PURE__ */ new Set();
    for (const n of e.bodyOperations) {
      lt(n) || Re("expected body operation context"), Rt(n, ["bodyId", "kind", "joints", "tracers"]), (!hn(n.bodyId) || t.has(n.bodyId) || n.kind !== "mirror" && n.kind !== "pattern") && Re("expected distinct body operation identifiers"), t.add(n.bodyId), Fs(n.joints), (!Array.isArray(n.tracers) || n.tracers.length > 32) && Re("expected tracer relationships");
      const o = /* @__PURE__ */ new Set();
      for (const r of n.tracers)
        lt(r) || Re("expected tracer relationship"), Rt(r, ["id", "bodyId"]), (!Ki(r.id) || o.has(r.id) || !hn(r.bodyId)) && Re("invalid tracer relationship"), o.add(r.id);
    }
  }
}
function Mr(e) {
  if ((!lt(e) || e.version !== 1) && Re("unsupported command version"), e.kind === "undo" || e.kind === "redo")
    return Rt(e, ["version", "kind"]), { version: 1, kind: e.kind };
  if (e.kind === "select")
    return Rt(e, ["version", "kind", "ids"]), Ls(e.ids), { version: 1, kind: "select", ids: [...e.ids] };
  e.kind !== "apply" && Re("unknown command kind"), Rt(e, ["version", "kind", "projectId", "label", "changes", "selection", "context"]), (!hn(e.projectId) || typeof e.label != "string") && Re("missing project identity or label"), Ls(e.selection), e.context !== void 0 && Tl(e.context), (!Array.isArray(e.changes) || !e.changes.length) && Re("expected document changes");
  const t = [];
  for (const r of e.changes) {
    lt(r) || Re("expected a property change"), Rt(r, ["path", "before", "after"]);
    const s = r.path;
    (!Array.isArray(s) || !s.length || s.length > 128 || !Array.from(s).every((i) => typeof i == "string")) && Re("invalid property path"), s[0] === "id" && Re("commands must preserve the project identity"), _s(r.before), _s(r.after), zt(r.before, r.after) && Re("empty property change"), t.push(s);
  }
  const n = t.map((r) => JSON.stringify(r)).sort();
  new Set(n).size !== n.length && Re("duplicate property path");
  const o = new Set(n);
  for (const r of t)
    for (let s = 1; s < r.length; s++)
      o.has(JSON.stringify(r.slice(0, s))) && Re("overlapping property paths");
  return structuredClone(e);
}
function Nl(e) {
  const t = Mr(e);
  return t.kind === "undo" || t.kind === "redo" ? t.kind : t.kind === "select" ? `select ${JSON.stringify(t.ids)}` : `apply ${JSON.stringify(t)}`;
}
function Pl(e) {
  const t = /^(\S+)(?:\s+([\s\S]*))?$/.exec(e.trim());
  t || Re("expected a command");
  const n = t[1].toLowerCase(), o = t[2];
  if (n === "undo" || n === "redo")
    return o && Re(`${n} does not accept arguments`), { version: 1, kind: n };
  n !== "apply" && n !== "select" && Re("expected apply, select, undo or redo"), o || Re("missing JSON arguments");
  let r;
  try {
    r = JSON.parse(o);
  } catch {
    Re("malformed JSON arguments");
  }
  if (n === "select")
    return Mr({ version: 1, kind: "select", ids: r });
  const s = Mr(r);
  return s.kind !== "apply" && Re("apply requires a document command"), s;
}
const Xi = (e) => JSON.parse(JSON.stringify(e)), Bs = (e) => e === void 0 ? { present: !1 } : { present: !0, value: Xi(e) };
function zt(e, t) {
  if (e === t)
    return !0;
  const n = (l) => typeof l == "number" && !Number.isFinite(l) ? null : l && typeof l == "object" && !Array.isArray(l) && !lt(l) ? Xi(l) : l, o = n(e), r = n(t);
  if (o === r)
    return !0;
  if (Array.isArray(o) || Array.isArray(r)) {
    if (!Array.isArray(o) || !Array.isArray(r) || o.length !== r.length)
      return !1;
    for (let l = 0; l < o.length; l++)
      if (!zt(o[l] === void 0 ? null : o[l], r[l] === void 0 ? null : r[l]))
        return !1;
    return !0;
  }
  if (!lt(o) || !lt(r))
    return !1;
  const s = Object.keys(o).filter((l) => o[l] !== void 0), i = Object.keys(r).filter((l) => r[l] !== void 0);
  return s.length === i.length && s.every((l) => Object.hasOwn(r, l) && zt(o[l], r[l]));
}
function Gi(e, t) {
  const n = /* @__PURE__ */ new Map();
  function o(r) {
    if (n.has(r))
      return n.get(r);
    const s = e.nodes[r], i = !!s && (s.kind === "extrusion" || s.kind === "revolution" ? s.sketchId === t : wt(s).some(o));
    return n.set(r, i), i;
  }
  return (e.joints ?? []).filter((r) => o(r.bodyA) || o(r.bodyB)).map(({ id: r, bodyA: s, bodyB: i }) => ({ id: r, bodyA: s, bodyB: i })).sort((r, s) => r.id < s.id ? -1 : r.id > s.id ? 1 : 0);
}
function Hi(e, t) {
  const n = /* @__PURE__ */ new Map();
  function o(s) {
    if (n.has(s))
      return n.get(s);
    const i = s === t || wt(e.nodes[s]).some(o);
    return n.set(s, i), i;
  }
  const r = (s, i) => s.id < i.id ? -1 : s.id > i.id ? 1 : 0;
  return {
    joints: (e.joints ?? []).filter((s) => o(s.bodyA) || o(s.bodyB)).map(({ id: s, bodyA: i, bodyB: l }) => ({ id: s, bodyA: i, bodyB: l })).sort(r),
    tracers: (e.tracers ?? []).filter((s) => o(s.bodyId)).map(({ id: s, bodyId: i }) => ({ id: s, bodyId: i })).sort(r)
  };
}
function Us(e) {
  if (e?.kind === "mirror")
    return { kind: e.kind, source: e.source, plane: e.plane, offset: e.offset };
  if (e?.kind === "pattern")
    return { kind: e.kind, source: e.source, pattern: e.pattern };
}
function Rl(e, t, n, o, r) {
  e.id !== t.id && Re("commands must preserve the project identity");
  const s = [];
  function i(u, y, v) {
    if (!zt(u, y)) {
      if (lt(u) && lt(y) && v.length < 128) {
        for (const E of /* @__PURE__ */ new Set([...Object.keys(u), ...Object.keys(y)]))
          i(Object.hasOwn(u, E) ? u[E] : void 0, Object.hasOwn(y, E) ? y[E] : void 0, [...v, E]);
        return;
      }
      s.push({ path: v, before: Bs(u), after: Bs(y) });
    }
  }
  i(e, t, []);
  const l = Object.entries(e.sketches ?? {}).filter(([u, y]) => !zt(y, t.sketches?.[u])).map(([u]) => ({ sketchId: u, joints: Gi(e, u) })), d = Object.values(e.nodes).flatMap((u) => u.kind !== "mirror" && u.kind !== "pattern" || zt(Us(u), Us(t.nodes[u.id])) ? [] : [{ bodyId: u.id, kind: u.kind, ...Hi(e, u.id) }]);
  return {
    version: 1,
    kind: "apply",
    projectId: e.id,
    label: n,
    changes: s,
    selection: [...o],
    ...l.length || d.length || r ? { context: {
      ...l.length ? { sketchJoints: l } : {},
      ...d.length ? { bodyOperations: d } : {},
      ...r ? { kernel: { id: r.id, package: r.package, version: r.version } } : {}
    } } : {}
  };
}
function zs(e, t) {
  let n = e;
  for (const o of t.slice(0, -1)) {
    if (!lt(n) || !Object.hasOwn(n, o))
      throw new Error(`Recorded command is stale at ${t.join(".")}`);
    n = n[o];
  }
  if (!lt(n))
    throw new Error(`Recorded command is stale at ${t.join(".")}`);
  return { parent: n, key: t[t.length - 1] };
}
function Ll(e, t = {}) {
  const n = e.context?.kernel;
  if (!n)
    return;
  const o = (t.kernels ?? []).find((r) => r.id === n.id && r.package === n.package);
  if (!o)
    throw new Error(`Recorded command was built with the ${n.id} kernel (${n.package} ${n.version}), which this host does not provide`);
  if (o.version !== n.version)
    throw new Error(`Recorded command is stale: it was built with ${n.package} ${n.version}, but this host has ${o.version}`);
}
function _l(e, t, n = {}) {
  if (t.projectId !== e.id)
    throw new Error("Recorded command belongs to a different project");
  Ll(t, n);
  for (const r of t.context?.sketchJoints ?? [])
    if (!e.sketches || !Object.hasOwn(e.sketches, r.sketchId) || !zt(Gi(e, r.sketchId), r.joints))
      throw new Error(`Recorded command is stale: joint relationships changed for sketch ${r.sketchId}`);
  for (const r of t.context?.bodyOperations ?? [])
    if (e.nodes[r.bodyId]?.kind !== r.kind || !zt(Hi(e, r.bodyId), { joints: r.joints, tracers: r.tracers }))
      throw new Error(`Recorded command is stale: joint or tracer relationships changed for ${r.kind} ${r.bodyId}`);
  for (const r of t.changes) {
    const { parent: s, key: i } = zs(e, r.path), l = Object.hasOwn(s, i) ? s[i] : void 0;
    if (r.before.present ? l === void 0 || !zt(l, r.before.value) : l !== void 0)
      throw new Error(`Recorded command is stale at ${r.path.join(".")}`);
  }
  const o = structuredClone(e);
  for (const r of t.changes) {
    const { parent: s, key: i } = zs(o, r.path);
    r.after.present ? Object.defineProperty(s, i, { value: structuredClone(r.after.value), enumerable: !0, writable: !0, configurable: !0 }) : delete s[i];
  }
  return o.id !== e.id && Re("commands must preserve the project identity"), (!lt(o.nodes) || !t.selection.every((r) => Object.hasOwn(o.nodes, r))) && Re("selection refers to a missing object"), o;
}
function Js(e, t) {
  const n = Nl(e);
  function o(r) {
    if (!(!r || typeof r != "object" || Object.isFrozen(r))) {
      Object.freeze(r);
      for (const s of Object.values(r))
        o(s);
    }
  }
  return o(e), Object.freeze({ command: e, text: n, summary: t });
}
const Yr = /* @__PURE__ */ new WeakMap();
function Fo(e) {
  if (Yr.has(e))
    return Yr.get(e);
  let t;
  try {
    const n = Zt(e);
    t = { loft: n.usesLoft, smooth: n.usesSmoothLoft, pairing: n.usesLoftPairing };
  } catch {
    t = void 0;
  }
  return t !== void 0 && Object.isFrozen(e) && Yr.set(e, t), t;
}
function Qi(e) {
  return Fo(e)?.loft;
}
function ea(e) {
  return Fo(e)?.smooth;
}
function ta(e) {
  return Fo(e)?.pairing;
}
function na(e) {
  return e.version === 1 && Qi(e) === !0;
}
function Fl(e, t) {
  let n = !1, o = !1, r = !1;
  for (const [s, i] of Object.entries(t.nodes)) {
    if (i.kind !== "code")
      continue;
    o || (o = ea(i.program) === !0), r || (r = ta(i.program) === !0);
    const l = e.nodes[s], d = l?.kind === "code" ? l.program : void 0;
    if (d && (d === i.program || Ot(d, i.program))) {
      n || (n = i.program.version === 2);
      continue;
    }
    let u = i.program.version;
    d && u === 1 && !na(d) && (u = 2), u === 2 && Qi(i.program) === !1 && (u = 1), u !== i.program.version && (t.nodes[s] = { ...i, program: { ...i.program, version: u } }), n || (n = u === 2);
  }
  n && t.version < 42 && (t.version = 42), o && t.version < 43 && (t.version = 43), r && t.version < 46 && (t.version = 46);
}
function Bl(e) {
  if (e) {
    if (e.kind === "boolean")
      return e.inputs[0];
    if (e.kind === "exact-feature" || e.kind === "mirror" || e.kind === "pattern" || e.kind === "split")
      return e.source;
  }
}
function Vs(e, t) {
  const n = [];
  for (let o = t, r = 0; !e.roots.includes(o) && r < 64; r++) {
    const s = Object.values(e.nodes).find((i) => wt(i).includes(o));
    if (!s)
      break;
    n.push(s.id), o = s.id;
  }
  return n;
}
function Ul(e, t, n, o = 0) {
  const r = structuredClone(e), s = r.nodes[t];
  if (!s)
    throw new Error(h`Step not found: ${t}`);
  const i = s.kind === "boolean" ? s.inputs[o] : Bl(s);
  if (i) {
    const u = n(i);
    return r.nodes[u.id] = u, s.kind === "boolean" ? s.inputs = s.inputs.map((y, v) => v === o ? u.id : y) : (s.kind === "exact-feature" || s.kind === "mirror" || s.kind === "pattern" || s.kind === "split") && (s.source = u.id), { document: r, insertedId: u.id, downstream: [t, ...Vs(r, t)] };
  }
  const l = n(t);
  r.nodes[l.id] = l;
  const d = Object.values(r.nodes).find((u) => u.id !== l.id && wt(u).includes(t));
  return d ? (d.kind === "boolean" ? d.inputs = d.inputs.map((u) => u === t ? l.id : u) : d.kind === "exact-feature" ? (d.source === t && (d.source = l.id), d.others && (d.others = d.others.map((u) => u === t ? l.id : u))) : (d.kind === "mirror" || d.kind === "pattern" || d.kind === "split") && d.source === t && (d.source = l.id), { document: r, insertedId: l.id, downstream: [d.id, ...Vs(r, d.id)] }) : (r.roots = r.roots.map((u) => u === t ? l.id : u), { document: r, insertedId: l.id, downstream: [] });
}
function zl(e, t) {
  const [n, o, r] = e.scale, s = Math.abs(n - o) < 1e-9 && Math.abs(o - r) < 1e-9, i = t.rotation.some((v) => Math.abs(v) > 1e-9);
  if (!s && i)
    throw new Error(h("The feature was stretched after it was made, so it cannot be removed. Reset its scale first."));
  const l = vr(e.rotation), d = vr(t.rotation), u = [0, 1, 2].flatMap((v) => [0, 1, 2].map((E) => l[3 * v] * d[E] + l[3 * v + 1] * d[3 + E] + l[3 * v + 2] * d[6 + E])), y = e.rotation.every((v) => v === 0) ? [...t.rotation] : i ? To(u) : [...e.rotation];
  return { position: $i(t.position, e), rotation: y, scale: t.scale.map((v, E) => v * e.scale[E]) };
}
function Jl(e, t) {
  const n = e.nodes[t];
  if (n?.kind !== "exact-feature")
    throw new Error(h("Select an exact feature"));
  const o = e.nodes[n.source], r = e.roots.indexOf(t), s = (y) => y === t ? o.id : Array.isArray(y) ? y.map(s) : y && typeof y == "object" ? Object.fromEntries(Object.entries(y).map(([v, E]) => [v, s(E)])) : y, { physics: i, role: l, ...d } = o, u = new Set(e.roots.filter((y) => y !== t).map((y) => e.nodes[y].name));
  e.nodes[o.id] = {
    ...d,
    color: n.color,
    transform: zl(n.transform, o.transform),
    ...n.physics ? { physics: n.physics } : {},
    ...n.role ? { role: n.role } : {},
    ...r >= 0 ? { name: st(o.name, u) } : {}
  };
  for (const y of Object.values(e.nodes))
    y.id !== t && ("source" in y && y.source === t || wt(y).includes(t)) && (e.nodes[y.id] = { ...y, ..."source" in y && y.source === t ? { source: o.id } : {}, ..."inputs" in y ? { inputs: y.inputs.map((v) => v === t ? o.id : v) } : {} });
  r >= 0 && (e.roots[r] = o.id), delete e.nodes[t];
  for (const y of n.others ?? [])
    !e.roots.includes(y) && !Object.values(e.nodes).some((v) => wt(v).includes(y)) && e.roots.splice(r >= 0 ? e.roots.indexOf(o.id) + 1 : e.roots.length, 0, y);
  e.parametric && (e.parametric.bindings = e.parametric.bindings.filter((y) => y.nodeId !== t));
  for (const y of ["assembly", "joints", "tracers", "drawings"])
    e[y] && (e[y] = s(e[y]));
  return o.id;
}
function ra(e, t, n) {
  const o = [];
  for (const s of e) {
    const i = { ...structuredClone(s), id: Me(), bodyA: t.get(s.bodyA), bodyB: t.get(s.bodyB) };
    i.control && [...n, ...o].some((l) => l.control?.port === i.control.port) && (i.control = { port: Di([...n, ...o]) }), o.push(i);
  }
  const r = new Map(e.map((s, i) => [s.id, o[i].id]));
  for (const s of o)
    if (s.gearMesh) {
      const i = r.get(s.gearMesh.joint);
      i ? s.gearMesh = { ...s.gearMesh, joint: i } : delete s.gearMesh;
    }
  return o;
}
function Ue(e, t) {
  if (!(e.version >= t)) {
    if (Wt(e), e.version < 6 && Object.hasOwn(e, "modelSource"))
      throw new Error(h("Legacy modelSource data cannot be overwritten"));
    on(e), e.version = t;
  }
}
function dn(e, t) {
  if (go(t).some((n) => lc(n.relations)) && Ue(e, uc), t.kind === "region" && t.edgeMatches !== void 0)
    Ue(e, 38);
  else if (t.kind === "region" && t.placements !== void 0)
    Ue(e, Array.isArray(t.placements) && t.placements.some((n) => n?.referenceEdge !== void 0 || n?.targetEdge !== void 0) ? 37 : 36);
  else if (t.kind === "region" && fc(t))
    Ue(e, 35);
  else if (t.kind === "outline" && t.relations !== void 0) {
    const n = new Set(t.relations.map((o) => o.kind));
    Ue(e, n.has("arc-tangent") ? 34 : n.has("tangent") ? 33 : n.has("radius") ? 32 : 31);
  } else t.kind === "path" ? Ue(e, t.segmentConstraints !== void 0 ? 28 : t.anchors !== void 0 || t.vertexIds !== void 0 ? 16 : 15) : e.version < 3 && (e.version = 3);
}
function qs(e, t, n, o, r) {
  return Ue(e, 12), e.nodes[t] = {
    id: t,
    kind: "revolution",
    featureVersion: 1,
    sketchId: n,
    angle: o.angle,
    ...o.axisOffset === void 0 ? {} : { axisOffset: o.axisOffset },
    name: st(h("Revolution"), new Set(e.roots.map((s) => e.nodes[s].name))),
    color: "#eea52b",
    transform: { ...rt(), position: r }
  }, e.roots.push(t), [t];
}
const oa = (e) => e === "split" ? {
  selection: h("Select one top-level body to split"),
  joints: h("Detach this body’s joints before splitting it"),
  tracers: h("Remove this body’s motion tracers before splitting it")
} : e === "mirror" ? {
  selection: h("Select one top-level body to mirror"),
  joints: h("Detach this body’s joints before mirroring"),
  tracers: h("Remove this body’s motion tracers before mirroring")
} : e === "exact-feature" ? {
  selection: h("Select a top-level body for the exact feature"),
  joints: h("Detach this body’s joints before adding an exact feature"),
  tracers: h("Remove this body’s motion tracers before adding an exact feature")
} : {
  selection: h("Select one top-level body to pattern"),
  joints: h("Detach this body’s joints before patterning"),
  tracers: h("Remove this body’s motion tracers before patterning")
}, vo = (e, t) => e === "thicken" ? h`Thickened ${t}` : e === "join" ? h`Join of ${t}` : e === "split" ? h`${t}, cut` : e === "sheet-fillet" ? h`Fillet of ${t}` : e === "trim" ? h`${t} trimmed` : e === "fillet" ? h`Fillet of ${t}` : e === "chamfer" ? h`Chamfer of ${t}` : e === "shell" ? h`Shell of ${t}` : e === "draft" ? h`Draft of ${t}` : e === "sheet" ? h`Sheet of ${t}` : e === "flange" ? h("Flange") : e === "bend" ? h("Bend") : e === "hem" ? h("Hem") : e === "extrude" ? h`Extrusion on ${t}` : e === "cut" ? h`Cut in ${t}` : h("Cut-out"), $o = (e) => Li(e) ? Ri : Vc(e) ? Bc : qc(e) ? Uc : Yc(e) ? zc : Wc(e) ? Jc : Kc(e) ? wo : Zc(e) ? mo : Bi(e) ? _i : Ui(e) ? $r : Xc(e.edges) ? Fi : 41;
function Fn(e, t, n) {
  const { kind: o, source: r } = n, s = e.nodes[r], i = e.roots.indexOf(r), l = oa(o);
  if (i < 0 || !s || s.reference)
    throw new Error(l.selection);
  if (e.joints?.some((y) => y.bodyA === r || y.bodyB === r))
    throw new Error(l.joints);
  if (e.tracers?.some((y) => y.bodyId === r))
    throw new Error(l.tracers);
  Ue(e, o === "mirror" ? 13 : o === "pattern" ? 14 : $o(n));
  const d = s.physics, u = o === "mirror" ? h`Mirror of ${s.name}` : o === "pattern" ? h`Pattern of ${s.name}` : vo(n.operation, s.name);
  return e.nodes[t] = {
    ...n,
    id: t,
    name: st(u, new Set(e.roots.map((y) => e.nodes[y].name))),
    color: s.color,
    transform: rt(),
    ...s.role ? { role: s.role } : {},
    ...d ? { physics: {
      version: 1,
      motion: d.motion,
      densityKgM3: d.densityKgM3,
      friction: d.friction,
      restitution: d.restitution,
      intent: "rigid",
      ...d.material ? { material: d.material } : {}
    } } : {}
  }, e.roots[i] = t, [t];
}
function Bn(e, t, n) {
  nn(e, t);
  const o = oa(n), r = (s, i = /* @__PURE__ */ new Set()) => s === t ? !0 : i.has(s) ? !1 : (i.add(s), wt(e.nodes[s]).some((l) => r(l, i)));
  if (e.joints?.some((s) => r(s.bodyA) || r(s.bodyB)))
    throw new Error(o.joints);
  if (e.tracers?.some((s) => r(s.bodyId)))
    throw new Error(o.tracers);
}
const sa = (e, t, n) => t === n || wt(e.nodes[t]).some((o) => sa(e, o, n));
function kn(e) {
  return Object.fromEntries(yo.filter((t) => e[t] !== void 0).map((t) => [t, structuredClone(e[t])]));
}
const br = (e) => ({
  ...e,
  ...e.provenance !== void 0 ? { provenance: structuredClone(e.provenance) } : {},
  transform: { position: [...e.transform.position], rotation: [...e.transform.rotation], scale: [...e.transform.scale] },
  ...e.kind === "box" ? { size: [...e.size] } : {},
  ...e.kind === "boolean" ? { inputs: [...e.inputs] } : {},
  ...e.kind === "split" ? { normal: [...e.normal] } : {}
}), Vl = (e, t) => e.kind === "mesh" && t.kind === "mesh" ? e.positions !== t.positions && (e.positions.length !== t.positions.length || !e.positions.every((n, o) => n === t.positions[o])) || e.indices !== t.indices && (e.indices.length !== t.indices.length || !e.indices.every((n, o) => n === t.indices[o])) ? !1 : Ot({ ...e, positions: null, indices: null }, { ...t, positions: null, indices: null }) : Ot(e, t);
function Wr(e, t) {
  for (const n of Object.keys(e))
    delete e[n];
  for (const [n, o] of Object.entries(t))
    Object.defineProperty(e, n, { value: o, enumerable: !0, writable: !0, configurable: !0 });
}
function nn(e, t) {
  for (const n of Object.values(e.nodes)) {
    if (!n.generator || n.id === t)
      continue;
    const o = /* @__PURE__ */ new Set(), r = (s) => {
      if (s === t)
        return !0;
      if (o.has(s))
        return !1;
      o.add(s);
      const i = e.nodes[s];
      return wt(i).some(r);
    };
    if (r(n.id))
      throw new Error(h`Edit ${n.name} through its shape parameters, or detach its generator first`);
  }
}
function yr(e, t) {
  const n = (o) => {
    const r = e.nodes[o];
    return No(r) ? r.sketchId === t : wt(r).some(n);
  };
  if (e.joints?.some((o) => n(o.bodyA) || n(o.bodyB)))
    throw new Error(h("Detach joints before editing their sketches"));
}
function Un(e, t, n) {
  const o = e.sketches?.[t];
  if (!o)
    throw new Error(h("Sketch does not exist"));
  yr(e, t);
  const r = { ...o, ...structuredClone(n) };
  if (r.profile.id !== o.profile.id || r.profile.kind !== o.profile.kind)
    throw new Error(h("Keep sketch profile identity and kind when editing"));
  n.profile && (dn(e, r.profile), cc(o.profile, r.profile, Me)), r.artworkProfile !== void 0 && e.version < 40 ? e.version = 40 : r.artworkSourceId !== void 0 && e.version < 39 && (e.version = 39), e.sketches[t] = r;
}
function Kr(e) {
  const t = [];
  for (const [n, o] of Object.entries(e.sketches ?? {})) {
    if (o.profile?.kind !== "region" || o.profile.placements === void 0)
      continue;
    const r = oc(o.profile, (s) => An(s, e));
    r !== o.profile && (e.sketches[n] = { ...o, profile: r }, t.push(n));
  }
  return t;
}
function ar(e, t) {
  return Object.values(t.sketches ?? {}).flatMap((n) => go(n.profile).flatMap((o) => {
    if (!o.relations?.length)
      return [];
    const r = e.sketches?.[n.id]?.profile, s = r && go(r).find((v) => v.id === o.id), i = o === s || Ot(o, s);
    if (i && t.parametric === e.parametric)
      return [];
    const l = hs(o, (v) => An(v, t), (v) => An(v, t, "deg"));
    if (i && Ot(l, hs(o, (v) => An(v, e), (v) => An(v, e, "deg"))))
      return [];
    const d = { points: o.points, constraints: l.filter((v) => !ps(v)) }, u = l.filter(ps), y = Ai(d, o.points);
    return y && nc(o.points, o.bulges, u) ? [] : [{ sketch: n, profile: o, request: d, curves: u, chordsSatisfied: y }];
  }));
}
function Ys(e, t, n, o, r = !1) {
  const s = new Map(Object.keys(t.nodes).map((y) => [y, Me()]));
  Math.max(e.version, t.version) >= 5 && (Wt(e), Wt(t)), t.version >= 8 && e.version < 8 && on(e), !e.roots.length && e.simulation === void 0 && t.version >= 8 && t.simulation && (e.simulation = structuredClone(t.simulation)), e.version = Math.max(e.version, t.version);
  const i = new Map((t.version >= 5 ? t.provenance?.records ?? [] : []).map((y) => [y.id, Me()]));
  t.version >= 5 && t.provenance && (e.provenance = { version: 1, records: [...e.provenance?.records ?? [], ...t.provenance.records.map((y) => ({ ...structuredClone(y), id: i.get(y.id) }))] });
  const l = new Map(Object.keys(t.sketches ?? {}).map((y) => [y, Me()]));
  for (const [y, v] of Object.entries(t.sketches ?? {})) {
    e.sketches ?? (e.sketches = {});
    const E = structuredClone(v);
    E.id = l.get(y), E.profile.id = Me(), delete E.artworkSourceId, delete E.artworkProfile, typeof E.plane == "object" && (E.plane = { face: Ni(E.plane.face, (C) => s.get(C)) }), e.sketches[E.id] = E;
  }
  const d = new Set(e.roots.map((y) => e.nodes[y].name));
  for (const [y, v] of Object.entries(t.nodes)) {
    const E = br(v);
    t.version >= 5 && E.provenance && (E.provenance = E.provenance.map((C) => i.get(C))), E.id = s.get(y), No(E) && (E.sketchId = l.get(E.sketchId)), E.kind === "exact-feature" && E.sketchId && (E.sketchId = l.get(E.sketchId)), E.kind === "boolean" && (E.inputs = E.inputs.map((C) => s.get(C))), (E.kind === "mirror" || E.kind === "split" || E.kind === "pattern" || E.kind === "exact-feature" || E.kind === "instance") && (E.source = s.get(E.source)), E.kind === "exact-feature" && Object.assign(E, bo(E, (C) => s.get(C))), t.roots.includes(y) && n(E), e.nodes[E.id] = E;
  }
  t.parametric || Ti(t, e, s);
  const u = t.roots.map((y) => s.get(y));
  e.roots.push(...u);
  for (const y of u)
    e.nodes[y].name = st(e.nodes[y].name, d), d.add(e.nodes[y].name);
  if (o && Lc(e, t, s, o, l), t.version >= 8 && t.tracers?.length && (e.version < 8 && on(e), e.tracers = [...e.tracers ?? [], ...t.tracers.map((y) => ({ ...structuredClone(y), id: Me(), bodyId: s.get(y.bodyId) }))]), t.joints?.length && (e.joints = [...e.joints ?? [], ...ra(t.joints, s, e.joints ?? [])]), t.assembly?.groups?.length) {
    const y = new Map(t.assembly.groups.map((C) => [C.id, Me()])), v = e.assembly ?? { version: 1 }, E = (t.assembly.views ?? []).map((C) => ({ ...structuredClone(C), id: Me(), steps: C.steps.map((k) => ({ ...structuredClone(k), id: Me(), ...k.group !== void 0 ? { group: y.get(k.group) } : {}, ...k.bodies ? { bodies: k.bodies.map((J) => s.get(J)) } : {} })) }));
    e.assembly = { ...v, groups: [...v.groups ?? [], ...t.assembly.groups.map((C) => ({ ...structuredClone(C), id: y.get(C.id), members: C.members.map((k) => s.get(k)), ...C.parent !== void 0 ? { parent: y.get(C.parent) } : {} }))], ...E.length ? { views: [...v.views ?? [], ...E] } : {} };
  }
  if (t.assembly?.mates?.length) {
    const y = e.assembly ?? { version: 1 };
    e.assembly = { ...y, mates: [...y.mates ?? [], ..._c(t.assembly.mates, s, Me)] };
  }
  if (t.instructions && (e.instructions = Fc(e.instructions, t.instructions, s, Me)), r && t.assembly?.suppressed?.length) {
    const y = e.assembly ?? { version: 1 };
    e.assembly = { ...y, suppressed: [...y.suppressed ?? [], ...t.assembly.suppressed.map((v) => s.get(v))] };
  }
  return u;
}
function ql(e, t) {
  const n = $i(t.position, { ...e, scale: [1, 1, 1] });
  return t.rotation.every((o) => o === 0) ? { position: n, rotation: [...e.rotation], scale: [...t.scale] } : { position: n, rotation: To(Yl(vr(e.rotation), vr(t.rotation))), scale: [...t.scale] };
}
const Yl = (e, t) => {
  const n = new Array(9).fill(0);
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 3; r++)
      for (let s = 0; s < 3; s++)
        n[o * 3 + r] += e[o * 3 + s] * t[s * 3 + r];
  return n;
}, Nt = (e) => e.assembly ?? { version: 1 };
function Wl(e, t, n) {
  Ue(e, 50);
  const o = Nt(e), r = t.map(() => Me()), s = t.map((i, l) => {
    if (i.parent !== void 0 && !(i.parent >= 0 && i.parent < l))
      throw new Error("Import groups must list parents first");
    return { id: r[l], name: i.name.trim().slice(0, 160) || h("STEP assembly"), members: i.members.map((d) => n[d]), ...i.parent !== void 0 ? { parent: r[i.parent] } : {}, ...i.source ? { source: structuredClone(i.source) } : {} };
  });
  e.assembly = { ...o, groups: [...o.groups ?? [], ...s] };
}
function Kl(e, t) {
  if (!e.roots.some((r) => e.nodes[r]?.kind === "instance"))
    return;
  const n = new Set(e.roots), o = (r) => r.transform.scale.every((s) => s === 1);
  for (const r of [...e.roots]) {
    const s = e.nodes[r];
    if (s?.kind !== "instance" || n.has(s.source) && e.nodes[s.source].kind !== "instance")
      continue;
    const i = s.source, l = e.nodes[i];
    if (l) {
      const u = e.roots.filter((E) => wt(e.nodes[E]).includes(i)), y = u.length === 1 ? e.nodes[u[0]] : void 0;
      if (!!y && o(y) && (y.kind === "exact-feature" || y.kind === "boolean" && y.inputs[0] === i && (y.operation === "subtract" || !!y.useHoleRoles && y.inputs.slice(1).every((E) => e.nodes[E].role === "hole")))) {
        e.nodes[r] = { ...s, source: y.id, transform: sc(s.transform, l.transform) };
        continue;
      }
    }
    const d = Ci(e, r, l ? e : t, Me);
    e.assembly?.mates?.length && (e.assembly = { ...e.assembly, mates: Ii(e.assembly.mates, r, (u) => d.get(u)) });
  }
}
const ia = (e) => /\bfit\s*"/.test(e.source), vn = /* @__PURE__ */ new Map();
function wr(e) {
  if (!ia(e))
    return;
  if (vn.has(e.source))
    return vn.get(e.source);
  let t;
  try {
    t = Zt({ ...e, parameters: {} }).fits;
  } catch {
    t = void 0;
  }
  return vn.size > 64 && vn.delete(vn.keys().next().value), vn.set(e.source, t), t;
}
function Zl(e, t) {
  const n = Gc(e), o = n ? wr(t) : void 0;
  if (!(!n || !o))
    for (const [r, s] of Object.entries(o)) {
      const i = Si(s);
      if (!i)
        throw new Error(h`There is no fit “${s}”; printer fits lists them.`);
      const l = t.parameters[r];
      if (l !== void 0 && l.replace(/\s+/g, " ").trim() !== Hc(Qc(n, i).value))
        throw new Error(h`${r} comes from the printer profile ${n.name} (fit “${i.name}”); change it there.`);
    }
}
function Dr(e = Or(), t = {}) {
  const n = Object.freeze((t.kernels ?? []).map((g) => (Zi(g), Object.freeze({ id: g.id, package: g.package, version: g.version }))));
  let o;
  function r(g, p, b) {
    const f = g.nodes[p];
    if (f?.kind !== "exact-feature" && f?.kind !== "surface")
      throw new Error(h("Select an exact feature"));
    if (!o)
      throw new Error(h("Exact display meshes can only be committed by the exact kernel."));
    if (b.sourceKey !== (f.kind === "surface" ? ic(g, p) : ac(g, p)))
      throw new Error(h("The model changed while the exact kernel was running. Recompute the exact features again."));
    const w = b.sheet ? { sheet: !0, ...b.openEdges?.length ? { openEdges: b.openEdges.map((X) => Array.from(X)) } : {} } : {}, D = b.fit ? { fit: { maxDistance: b.fit.maxDistance, rmsDistance: b.fit.rmsDistance } } : {}, F = { ...f, display: { sourceKey: b.sourceKey, positions: Array.from(b.positions), indices: Array.from(b.indices), ...w, ...D } };
    f.kind === "exact-feature" && f.operation === "join" && (b.sheet ? F.reference = !0 : delete F.reference), g.nodes[p] = F;
  }
  let s = nr(qt(e)), i = [], l = 0, d = "Opened", u = !1, y = !1;
  const v = [], E = [], C = /* @__PURE__ */ new Set(), k = /* @__PURE__ */ new Set(), J = (g) => {
    for (const p of [...k])
      try {
        p(g);
      } catch {
      }
  }, R = (g, p) => {
    k.size && J(Js(g, p));
  }, L = () => ({ document: s, selection: Object.freeze([...i]), revision: l, canUndo: !!v.length, canRedo: !!E.length, label: d }), Z = () => {
    for (const g of [...C])
      g(L());
  }, W = () => ({ document: s, selection: [...i], label: d });
  function I(g, p, b) {
    const f = { ...s, ...s.version >= 8 && s.tracers ? { tracers: structuredClone(s.tracers) } : {}, roots: [...s.roots], ...s.joints ? { joints: structuredClone(s.joints) } : {}, ...s.parametric ? { parametric: structuredClone(s.parametric) } : {}, ...s.sketches ? { sketches: structuredClone(s.sketches) } : {}, nodes: Object.fromEntries(Object.entries(s.nodes).map(([K, ke]) => [K, br(ke)])) }, w = p(f);
    Kl(f, s);
    const D = Kr(f);
    is(f), (f.printers || Object.values(f.nodes).some((K) => K.kind === "code" && ia(K.program) || K.kind === "hole" && !!K.standard.printerFit)) && (f.version < rr && Ue(f, rr), as(f, wr)), f.printers && f.version < cs && f.printers.profiles.some((K) => Object.keys(K.fits).some((ke) => Si(ke)?.kind === "play")) && Ue(f, cs), f.version < ls && (f.printers?.profiles.some((K) => Object.keys(K.fits).some(Vr)) || Object.values(f.nodes).some((K) => K.kind === "hole" && !!K.standard.printerFit && Vr(K.standard.printerFit) || K.kind === "code" && Object.values(wr(K.program) ?? {}).some(Vr))) && Ue(f, ls), Fl(s, f), Xa(f), (u || f.version >= 6 && f.modelSource) && (Wt(f), f.version = Math.max(6, f.version), f.modelSource = { version: 1, language: "brickwright-design", source: us(f.modelSource?.source, f) }), f.version < po && Ga(f) && Ue(f, po), f.version < $r && Ei(f) && Ue(f, $r), f.version < mo && Ha(f) && Ue(f, mo), Jr(f);
    for (const K of D)
      yr(f, K);
    if (b && !Ot(f, b))
      throw new Error("Recorded command no longer matches the current model rules");
    for (const [K, ke] of Object.entries(f.nodes)) {
      const pe = s.nodes[K];
      pe && Vl(ke, pe) && (f.nodes[K] = pe);
    }
    const F = (K) => {
      const { nodes: ke, ...pe } = K;
      return pe;
    };
    if (zt(F(f), F(s)) && Object.keys(f.nodes).length === Object.keys(s.nodes).length && Object.entries(f.nodes).every(([K, ke]) => s.nodes[K] === ke))
      return;
    const X = nr(f), Y = w ?? i.filter((K) => !!X.nodes[K]), se = k.size ? Js(Rl(s, X, g, Y, o), g) : void 0;
    v.push(W()), v.length > 100 && v.shift(), E.length = 0, s = X, i = Y, d = g, l++, se && J(se), Z();
  }
  function O(g, p, b = []) {
    I(g, (f) => {
      const w = structuredClone(f.printers ?? { profiles: [] });
      if (p(w), w.profiles.length > fs)
        throw new Error(h`At most ${fs} printer profiles`);
      if (w.active !== void 0 && !w.profiles.some((D) => D.id === w.active) && delete w.active, w.profiles.length ? f.printers = w : delete f.printers, b.length) {
        f.version < rr && Ue(f, rr), as(f, wr);
        for (const { id: D, display: F } of b)
          r(f, D, F);
      }
    });
  }
  function te(g, p = /* @__PURE__ */ new Map(), b = []) {
    I("Edit parameters", (f) => {
      f.version === 1 && (f.version = 2), f.version < ds && g.bindings.some((w) => tc(w.property) !== void 0) && (Wt(f), f.version = ds), f.parametric = structuredClone(g);
      for (const [w, D] of p)
        Un(f, w, { profile: D });
      if (b.length) {
        is(f);
        for (const { id: w, display: D } of b)
          r(f, w, D);
      }
    });
  }
  function ce(g, p) {
    if (p.throwIfAborted(), y || l !== g)
      throw new Error(h("The model changed while solving outline constraints. Apply again."));
  }
  async function ue(g, p, b, f, w) {
    ce(w, f);
    const D = /* @__PURE__ */ new Map();
    for (const { sketch: F, profile: X, request: Y, curves: se, chordsSatisfied: K } of ar(g, p))
      try {
        const ke = K ? X.points : await b(structuredClone(Y), f);
        if (ce(w, f), !Ai(Y, ke))
          throw new Error(h("The solved outline did not meet every constraint."));
        const pe = Qa(ke, X.bulges, se), H = { ...X, points: structuredClone(ke), ...pe ? { bulges: pe } : {} }, ne = D.get(F.id) ?? F.profile;
        D.set(F.id, ne.kind === "region" ? { ...ne, loops: ne.loops.map((me) => me.id === X.id ? H : me) } : H);
      } catch (ke) {
        ce(w, f);
        const pe = ke instanceof Error ? ke.message : String(ke);
        throw new Error(h`Outline “${F.name}”: ${pe}`);
      }
    for (const F of Object.values(p.sketches ?? {})) {
      const X = D.get(F.id) ?? F.profile;
      if (!(X?.kind !== "region" || X.edgeMatches === void 0))
        try {
          const Y = await ec(X, (se) => An(se, p), async (se, K) => (ce(w, K), b(se, K)), f);
          ce(w, f), Y !== X && D.set(F.id, Y);
        } catch (Y) {
          ce(w, f);
          const se = Y instanceof Error ? Y.message : String(Y);
          throw new Error(h`Outline “${F.name}”: ${se}`);
        }
    }
    return D;
  }
  const z = /* @__PURE__ */ new WeakSet(), q = () => {
    if (s.version < 6 && Object.hasOwn(s, "modelSource"))
      throw new Error(h("Legacy modelSource data cannot be overwritten"));
    Wt(s);
  };
  function ee(g, p) {
    if (q(), p.expectedRevision !== void 0 && p.expectedRevision !== l)
      throw new Error(h("The design changed while editing source. Reload or merge your draft."));
    let b = rc(g, s, { regenerate: p.regenerate });
    for (const [D, F] of Object.entries(s.nodes)) {
      const X = b.nodes[D];
      if (X && s.version >= 5 && F.provenance?.some((Y) => !X.provenance?.includes(Y)))
        throw new Error(h("Keep source attribution on retained geometry"));
    }
    for (const D of Object.values(b.nodes))
      if (D.kind === "boolean" && D.inputs.some((F) => b.nodes[F]?.reference))
        throw new Error(h("Reference helpers cannot be combined into printable solids"));
    const f = [], w = (D) => {
      const { name: F, color: X, transform: Y, physics: se, provenance: K, generator: ke, ...pe } = D;
      return pe;
    };
    for (const [D, F] of Object.entries(s.nodes)) {
      const X = b.nodes[D];
      if (!F.generator || !X?.generator)
        continue;
      const Y = /* @__PURE__ */ new Set(), se = (K) => {
        if (Y.has(K))
          return;
        Y.add(K);
        const ke = s.nodes[K];
        wt(ke).forEach(se);
      };
      se(D);
      for (const K of Y)
        if (K !== D && !Ot(s.nodes[K], b.nodes[K]))
          throw new Error(h("Edit generated construction through its recipe, or detach the generator"));
      if (!Ot(w(F), w(X)))
        throw new Error(h("Edit generated construction through its recipe, or detach the generator"));
      Ot(F.generator, X.generator) || f.push(D);
    }
    for (const [D, F] of Object.entries(b.nodes))
      F.generator && !s.nodes[D]?.generator && f.push(D);
    for (const [D, F] of Object.entries(s.nodes))
      F.generator && b.nodes[D] && !b.nodes[D].generator && b.nodes[D].physics && (b.nodes[D].physics = { ...b.nodes[D].physics, sourcePreset: void 0 });
    if (f.length) {
      if (!p.regenerate)
        throw new Error(h("Generator source edits need the shape reconstruction callback"));
      const D = { ...b };
      delete D.modelSource;
      const F = Dr(D);
      try {
        for (const X of f)
          F.replaceGenerated(X, p.regenerate(b.nodes[X].generator, b.nodes[X].name));
        b = structuredClone(F.state.document);
      } finally {
        F.dispose();
      }
    }
    return delete b.modelSource, b;
  }
  function Q(g, p, b) {
    if (y || l !== b)
      throw new Error(h("The design changed while editing source. Reload or merge your draft."));
    p.modelSource = { version: 1, language: "brickwright-design", source: us(g, p) };
    const f = Object.freeze({ document: nr(qt(p)), revision: b });
    return z.add(f), f;
  }
  function ae(g, p = {}) {
    const b = l, f = s, w = ee(g, p);
    if (ss(w), ar(f, w).length)
      throw new Error(h("This source edit requires solving its outline constraints."));
    const D = Kr(w);
    Jr(w);
    for (const F of D)
      yr(w, F);
    return Q(g, w, b);
  }
  const re = {
    get state() {
      return L();
    },
    // Labels describe the actions restored by each undo/redo, without copying geometry.
    get history() {
      return { past: v.map((g, p) => v[p + 1]?.label ?? d), future: [...E].reverse().map((g) => g.label) };
    },
    /** The model as it was `steps` Undo steps ago (1: before the last edit), read-only; undefined
     * past the start of the history. For comparisons (`diff undo <n>`); it changes nothing. */
    pastDocument(g) {
      return Number.isSafeInteger(g) && g >= 1 ? v[v.length - g]?.document : void 0;
    },
    get modelSource() {
      return s.version >= 6 && s.modelSource ? s.modelSource.source : Za(s);
    },
    enableModelSource() {
      q(), u = !0;
    },
    /** True after `enableModelSource`: every commit keeps the model source up to date. */
    get modelSourceLive() {
      return u;
    },
    prepareModelSource: ae,
    async prepareModelSourceWithOutlineSolve(g, p, b, f) {
      const w = l, D = s;
      ce(w, f);
      const F = ee(g, p);
      ss(F);
      const X = await ue(D, F, b, f, w);
      ce(w, f);
      for (const [se, K] of X)
        F.sketches[se] = { ...F.sketches[se], profile: K };
      const Y = Kr(F);
      Jr(F);
      for (const se of /* @__PURE__ */ new Set([...X.keys(), ...Y]))
        yr(F, se);
      return Q(g, F, w);
    },
    applyPreparedModelSource(g) {
      if (y || !z.has(g) || g.revision !== l)
        throw new Error(h("The design changed while editing source. Reload or merge your draft."));
      const p = l;
      return I("Edit model source", (b) => (Wr(b, structuredClone(g.document)), i.filter((f) => !!b.nodes[f]))), z.delete(g), l !== p;
    },
    applyModelSource(g, p = {}) {
      return re.applyPreparedModelSource(ae(g, p));
    },
    subscribe(g) {
      return C.add(g), () => {
        C.delete(g);
      };
    },
    /** Stream accepted model actions; this transient journal is not saved in the model. */
    subscribeCommands(g) {
      return k.add(g), () => {
        k.delete(g);
      };
    },
    /** Kernels this session accepts in recorded commands. */
    get kernels() {
      return n;
    },
    /** Commits made while `run` executes contain this kernel's output; their records carry its
     * identity so replay can refuse another kernel version. The kernel must be one of `kernels`. */
    withKernel(g, p) {
      const b = n.find((w) => w.id === g.id && w.package === g.package && w.version === g.version);
      if (!b)
        throw new Error(`This session does not provide the ${g.id} kernel (${g.package} ${g.version})`);
      if (o && o !== b)
        throw new Error("Only one kernel can record an edit");
      const f = o;
      o = b;
      try {
        return p();
      } finally {
        o = f;
      }
    },
    /** Replay data through the same validation and Undo boundary used by the GUI. */
    executeCommand(g) {
      const p = typeof g == "string" ? Pl(g) : Mr(g), b = l;
      if (p.kind === "undo")
        return re.undo(), l !== b;
      if (p.kind === "redo")
        return re.redo(), l !== b;
      if (p.kind === "select") {
        if (!p.ids.every((F) => Object.hasOwn(s.nodes, F)))
          throw new Error("Select existing objects");
        const D = !Ot(i, p.ids);
        return re.select(p.ids), D;
      }
      const f = _l(s, p, { kernels: n }), w = () => I(p.label, (D) => (Wr(D, structuredClone(f)), [...p.selection]), f);
      return p.context?.kernel ? re.withKernel(p.context.kernel, w) : w(), l !== b;
    },
    select(g) {
      const p = [...new Set(g)].filter((b) => Object.hasOwn(s.nodes, b));
      Ot(p, i) || (i = p, R({ version: 1, kind: "select", ids: [...i] }, i.length ? `Select ${i.length} object${i.length === 1 ? "" : "s"}` : "Clear selection"), Z());
    },
    /** Record reviewed source metadata for existing geometry; no fetching or insertion. */
    attachProvenance(g, p) {
      I("Record model provenance", (b) => {
        if (!g.length || !g.every((D) => Object.hasOwn(b.nodes, D)))
          throw new Error("Select existing objects for model provenance");
        Wt(b);
        const f = structuredClone(p), w = b.provenance?.records.find((D) => D.id === f.id);
        if (w && JSON.stringify(w) !== JSON.stringify(f))
          throw new Error("Source record identity already exists with different metadata");
        b.version = Math.max(b.version, 5), b.provenance = { version: 1, records: [...b.provenance?.records ?? [], ...w ? [] : [f]] };
        for (const D of g)
          b.nodes[D].provenance = [.../* @__PURE__ */ new Set([...b.nodes[D].provenance ?? [], f.id])];
      });
    },
    rename(g) {
      I("Rename design", (p) => {
        p.title = g;
      });
    },
    /** One atomic assembly edit, preserving project identity and all prior Undo.
     * A fully mutable candidate keeps extension code away from frozen snapshots. */
    editAssembly(g, p, b = {}) {
      if (b.expectedRevision !== void 0 && b.expectedRevision !== l)
        throw new Error(h("The design changed before this edit could be applied."));
      const f = structuredClone(s);
      if (p(f) !== void 0)
        throw new Error("Assembly edits must finish synchronously");
      if (f.id !== s.id)
        throw new Error("Assembly edits must keep the project identity");
      I(g, (D) => {
        Wr(D, f);
      });
    },
    /** Groups top-level bodies under a name, in one Undo step (document version 50). The bodies
     * leave any group they were in. Returns the new group's id. */
    groupBodies(g, p, b = {}) {
      const f = Me();
      return I("Group bodies", (w) => {
        const D = [...new Set(p)];
        if (!D.length || !D.every((se) => w.roots.includes(se)))
          throw new Error(h("Select top-level bodies to group"));
        const F = g.trim();
        if (!F || F.length > 160 || /[\u0000-\u001f]/.test(F))
          throw new Error(h("Name the group (at most 160 characters)"));
        Ue(w, 50);
        const X = Nt(w);
        if (b.parent !== void 0 && !X.groups?.some((se) => se.id === b.parent))
          throw new Error(h("The parent group does not exist"));
        const Y = (X.groups ?? []).map((se) => ({ ...se, members: se.members.filter((K) => !D.includes(K)) }));
        return Y.push({ id: f, name: F, members: D, ...b.parent !== void 0 ? { parent: b.parent } : {} }), w.assembly = { ...X, groups: Y }, D;
      }), f;
    },
    renameGroup(g, p) {
      I("Rename group", (b) => {
        const f = p.trim();
        if (!f || f.length > 160 || /[\u0000-\u001f]/.test(f))
          throw new Error(h("Name the group (at most 160 characters)"));
        const w = Nt(b);
        if (!w.groups?.some((D) => D.id === g))
          throw new Error(h("The group does not exist"));
        b.assembly = { ...w, groups: w.groups.map((D) => D.id === g ? { ...D, name: f } : D) };
      });
    },
    /** Linked instances of a top-level body (document version 51), one per placement (rotation and
     * position; an instance of an instance links to its source). One Undo step; returns the ids. */
    addInstances(g, p, b = {}) {
      const f = p.map(() => Me());
      return I("Add linked instances", (w) => {
        const D = w.nodes[g];
        if (!D || !w.roots.includes(g))
          throw new Error(h("Select a top-level body to link"));
        const F = D.kind === "instance" ? w.nodes[D.source] : D;
        if (F.reference || F.role === "hole")
          throw new Error(h("Reference helpers and holes cannot have linked instances"));
        if (!p.length)
          throw new Error(h("Give at least one placement"));
        if (Object.values(w.nodes).filter((Y) => Y.kind === "instance").length + p.length > Ts)
          throw new Error(h`At most ${Ts} linked instances`);
        Ue(w, xs);
        const X = new Set(w.roots.map((Y) => w.nodes[Y].name));
        return p.forEach((Y, se) => {
          const K = st(b.names?.[se]?.trim() || h`${F.name} instance`, X);
          X.add(K), w.nodes[f[se]] = { id: f[se], kind: "instance", instanceVersion: 1, source: F.id, name: K, color: F.color, transform: { position: [...Y.position], rotation: [...Y.rotation], scale: [1, 1, 1] }, ...F.physics ? { physics: structuredClone(F.physics) } : {} }, w.roots.push(f[se]);
        }), f;
      }), f;
    },
    /** Makes linked instances independent copies of their source (same shape and place), in one Undo step. */
    unlinkInstances(g) {
      I("Unlink instances", (p) => {
        const b = [...new Set(g)];
        if (!b.length || !b.every((f) => p.nodes[f]?.kind === "instance"))
          throw new Error(h("Select linked instances"));
        for (const f of b) {
          const w = Ci(p, f, p, Me);
          p.assembly?.mates?.length && (p.assembly = { ...p.assembly, mates: Ii(p.assembly.mates, f, (D) => w.get(D)) });
        }
        return b;
      });
    },
    /** Replaces the mates (document version 51) and moves bodies to the placements solved for them,
     * in one Undo step. */
    setMates(g, p, b = []) {
      I(g, (f) => {
        p.length && Ue(f, Rc(p));
        const w = Nt(f), D = { ...w };
        p.length ? D.mates = structuredClone([...p]) : delete D.mates, f.assembly = D;
        for (const { id: F, transform: X } of b) {
          if (!f.roots.includes(F))
            throw new Error(h("Object does not exist"));
          const Y = { ...f.nodes[F], transform: structuredClone(X) };
          ir(f, Y), f.nodes[F] = Y;
        }
      });
    },
    /** Sets the bodies the mates never move (document version 53). With none, each connected set
     * of mated bodies keeps the first body of its first mate in place, as before. Moves nothing. */
    setGroundedBodies(g) {
      I("Ground bodies", (p) => {
        const b = [...new Set(g)];
        if (b.some((D) => !p.roots.includes(D)))
          throw new Error(h("Object does not exist"));
        const f = Nt(p), w = { ...f };
        b.length ? (Ue(p, Pc), w.grounded = b) : delete w.grounded, p.assembly = w;
      });
    },
    /** Dissolves a group: its bodies and subgroups move to its parent (or the top level). */
    ungroup(g) {
      I("Ungroup", (p) => {
        const b = Nt(p), f = b.groups?.find((F) => F.id === g);
        if (!f)
          throw new Error(h("The group does not exist"));
        let w = b.groups.filter((F) => F.id !== g).map((F) => F.parent === g ? f.parent !== void 0 ? { ...F, parent: f.parent } : (({ parent: X, ...Y }) => Y)(F) : F);
        f.parent !== void 0 && (w = w.map((F) => F.id === f.parent ? { ...F, members: [...F.members, ...f.members] } : F));
        const D = b.views?.map((F) => ({ ...F, steps: F.steps.flatMap((X) => {
          if (X.group !== g)
            return [X];
          const Y = Nc(b, g);
          return Y.length ? [{ id: X.id, bodies: Y, direction: X.direction, distance: X.distance }] : [];
        }) }));
        p.assembly = { ...b, groups: w, ...D ? { views: D } : {} };
      });
    },
    /** Adds an exploded view, or replaces the one with the same id. */
    setExplodedView(g) {
      I("Edit exploded view", (p) => {
        Ue(p, 50);
        const b = Nt(p), f = b.views ?? [], w = structuredClone(g);
        p.assembly = { ...b, views: f.some((D) => D.id === g.id) ? f.map((D) => D.id === g.id ? w : D) : [...f, w] };
      });
    },
    removeExplodedView(g) {
      I("Remove exploded view", (p) => {
        const b = Nt(p);
        if (!b.views?.some((f) => f.id === g))
          throw new Error(h("The exploded view does not exist"));
        p.assembly = { ...b, views: b.views.filter((f) => f.id !== g) };
      });
    },
    /** Leaves top-level bodies out of the model (or puts them back), in one Undo step. */
    setSuppressed(g, p) {
      I(p ? "Suppress bodies" : "Unsuppress bodies", (b) => {
        const f = [...new Set(g)];
        if (!f.length || !f.every((X) => b.roots.includes(X)))
          throw new Error(h("Select top-level bodies"));
        p && Ue(b, 50);
        const w = Nt(b), D = new Set(w.suppressed ?? []);
        for (const X of f)
          p ? D.add(X) : D.delete(X);
        if (p && b.roots.every((X) => D.has(X)))
          throw new Error(h("At least one body must stay in the model"));
        const F = { ...w };
        D.size ? F.suppressed = b.roots.filter((X) => D.has(X)) : delete F.suppressed, b.assembly = F;
      });
    },
    /** Saves the current parameters and suppression as a named configuration (replacing one of
     * that name), and makes it the active one. Returns its id. */
    saveConfiguration(g) {
      let p = Me();
      return I("Save configuration", (b) => {
        Ue(b, 50);
        const f = Nt(b), w = f.configurations?.find((F) => F.name === g.trim());
        w && (p = w.id);
        const D = Tc(b, g, p);
        if (!w && (f.configurations?.length ?? 0) >= 64)
          throw new Error(h("At most 64 configurations"));
        b.assembly = { ...f, configurations: w ? f.configurations.map((F) => F.id === p ? D : F) : [...f.configurations ?? [], D], active: p };
      }), p;
    },
    /** Switches to a configuration: its parameter values and suppressed bodies, in one Undo step. */
    useConfiguration(g) {
      const p = s.assembly?.configurations?.find((b) => b.id === g || b.name === g);
      if (!p)
        throw new Error(h`Unknown configuration: ${g}`);
      if (ar(s, { ...s, parametric: s.parametric ? { ...s.parametric, parameters: Object.fromEntries(Object.entries(s.parametric.parameters).map(([b, f]) => [b, p.parameters[b] !== void 0 ? { ...f, expression: p.parameters[b] } : f])) } : void 0 }).length)
        throw new Error(h("This configuration changes parameters that drive constrained outlines; apply it from the Parameters panel."));
      I("Use configuration", (b) => {
        Dc(b, p);
      });
    },
    removeConfiguration(g) {
      I("Remove configuration", (p) => {
        const b = Nt(p), f = b.configurations?.find((D) => D.id === g || D.name === g);
        if (!f)
          throw new Error(h`Unknown configuration: ${g}`);
        const w = { ...b, configurations: b.configurations.filter((D) => D !== f) };
        w.active === f.id && delete w.active, p.assembly = w;
      });
    },
    /** `newSheetId`: the id of a new sheet (a replayed `drawing new`); otherwise a fresh one. */
    saveDrawingSheet(g, p, b) {
      const f = p ?? b ?? Me();
      return I(p ? "Edit drawing sheet" : "Add drawing sheet", (w) => {
        const D = Ms(g.source), F = Ms(g.source) ? void 0 : Ss(w, g.source);
        if (D ? !Ec(w) : !F)
          throw new Error(h("Choose an available drawing source."));
        const X = w.drawings ?? [];
        if (p && !X.some((j) => j.id === f))
          throw new Error(h("Drawing sheet does not exist."));
        if (!p && X.some((j) => j.id === f))
          throw new Error(h`A drawing sheet with id ${f} exists.`);
        const Y = { ...structuredClone(g), id: f }, se = Y.annotations?.filter((j) => [j.from, j.to].some((B) => Es(B) || As(B))) ?? [], K = se.filter((j) => j.sketchId === F?.sketch.id), ke = Y.dimensionSets?.filter((j) => j.sketchId === F?.sketch.id && [j.origin, ...j.anchors].some(Es)) ?? [];
        if (F && (K.length || ke.length)) {
          const j = Cs(F.sketch.profile, Me);
          for (const B of K)
            B.from = j.get(B.from) ?? B.from, B.to && (B.to = j.get(B.to) ?? B.to);
          for (const B of ke)
            B.origin = j.get(B.origin) ?? B.origin, B.anchors = B.anchors.map((we) => j.get(we) ?? we);
        }
        const pe = /* @__PURE__ */ new Map(), H = (Array.isArray(Y.distanceDimensions) ? Y.distanceDimensions : []).flatMap((j) => [j?.from, j?.to]).flatMap((j) => j && "curve" in j ? [{ bodyId: j.bodyId, source: j.curve }] : []);
        for (const j of [...Array.isArray(Y.curveDimensions) ? Y.curveDimensions : [], ...H]) {
          const B = j?.source;
          if (!B || B === "cylinder" || Is(B) || !As(B.anchor))
            continue;
          const we = Ss(w, { ...B, featureId: j.bodyId });
          if (!we)
            continue;
          let _ = pe.get(B.sketchId);
          _ || (_ = Cs(we.sketch.profile, Me), pe.set(B.sketchId, _)), B.anchor = _.get(B.anchor) ?? B.anchor;
        }
        const ne = Y.annotations?.some((j) => j.kind === "aligned"), me = Y.annotations?.some((j) => j.kind === "radius" || j.kind === "arc-length"), Ve = Y.explode !== void 0 ? 50 : Y.exactEdges !== void 0 || Y.autoDimensions !== void 0 ? Ac : Y.titleBlock !== void 0 ? 29 : D ? Y.curveDimensions !== void 0 ? 27 : Y.section?.additionalJogs !== void 0 ? 26 : Y.edgeDimensions !== void 0 ? 25 : Y.section?.jog !== void 0 ? 24 : Y.section !== void 0 ? 23 : Y.partsList === void 0 ? 21 : 22 : me ? 20 : ne ? 19 : se.length ? 18 : Y.section?.jog !== void 0 ? 17 : Y.annotations !== void 0 ? 11 : Y.section ? 10 : 9, ut = Y.dimensionSets !== void 0 ? Cc : Y.zones !== void 0 ? Ic : Y.datums !== void 0 || Y.tolerances !== void 0 ? jc : Ve;
        w.version < ut && (w.version = ut), (Y.distanceDimensions !== void 0 || Array.isArray(Y.edgeDimensions) && Y.edgeDimensions.some((j) => j?.faces !== void 0) || Array.isArray(Y.curveDimensions) && Y.curveDimensions.some((j) => j?.source && Is(j.source))) && w.version < js && (w.version = js), Oc(Y) && w.version < Os && (w.version = Os), Y.bendTable !== void 0 && w.version < Ds && (w.version = Ds), w.drawings = p ? X.map((j) => j.id === f ? Y : j) : [...X, Y];
      }), f;
    },
    removeDrawingSheet(g) {
      I("Remove drawing sheet", (p) => {
        if (!p.drawings?.some((b) => b.id === g))
          throw new Error(h("Drawing sheet does not exist."));
        p.drawings = p.drawings.filter((b) => b.id !== g);
      });
    },
    setParametric(g, p) {
      if (ar(s, { ...s, parametric: g }).length)
        throw new Error(h("This parameter edit requires solving its outline constraints."));
      te(g, /* @__PURE__ */ new Map(), p);
    },
    async setParametricWithOutlineSolve(g, p, b) {
      const f = l, w = structuredClone(g), D = await ue(s, { ...s, parametric: w }, p, b, f);
      ce(f, b), te(w, D);
    },
    detachGenerator(g) {
      I("Detach shape generator", (p) => {
        if (!p.nodes[g]?.generator)
          throw new Error(h("No generator to detach"));
        if (Sc(p.nodes[g]))
          throw new Error(h("Cube edges are linked; use a Box for independent dimensions"));
        delete p.nodes[g].generator, p.nodes[g].physics && (p.nodes[g].physics = { ...p.nodes[g].physics, sourcePreset: void 0 });
      });
    },
    replaceGenerated(g, p, b = {}) {
      const f = qt(p);
      if (f.roots.length !== 1 || f.joints?.length || f.parametric || f.sketches || f.version >= 5 && f.provenance)
        throw new Error(h("Expected one generated body"));
      I(b.label ?? "Edit shape parameters", (w) => {
        w.version >= 5 && Wt(f);
        const D = w.nodes[g];
        if (!D)
          throw new Error(h("Object does not exist"));
        if (b.resetScale && w.parametric?.bindings.some((pe) => pe.nodeId === g && ["scaleX", "scaleY", "scaleZ"].includes(pe.property)))
          throw new Error(h("Detach driving scale expressions before rebuilding"));
        if (b.resetScale) {
          const pe = /* @__PURE__ */ new Set(), H = (ne) => {
            if (!pe.has(ne)) {
              pe.add(ne);
              for (const me of Object.values(w.nodes))
                if (wt(me).includes(ne)) {
                  if (me.transform.scale.some((Ve) => Math.abs(Ve - 1) > 1e-9))
                    throw new Error(h("Reset parent scaling before rebuilding this body"));
                  H(me.id);
                }
            }
          };
          H(g);
        }
        const F = /* @__PURE__ */ new Set(), X = (pe) => {
          if (F.has(pe))
            return;
          F.add(pe);
          const H = w.nodes[pe];
          wt(H).forEach(X);
        };
        if (X(g), w.parametric?.bindings.some((pe) => F.has(pe.nodeId) && pe.nodeId !== g))
          throw new Error(h("Detach driving expressions on the construction operands before regenerating"));
        const Y = (pe, H = /* @__PURE__ */ new Set()) => {
          if (pe === g)
            return !0;
          if (H.has(pe))
            return !1;
          H.add(pe);
          const ne = w.nodes[pe];
          return wt(ne).some((me) => Y(me, H));
        };
        if (w.joints?.some((pe) => Y(pe.bodyA) || Y(pe.bodyB)))
          throw new Error(h("Detach joints before regenerating their bodies"));
        const se = new Map(Object.keys(f.nodes).map((pe) => [pe, pe === f.roots[0] ? g : Me()]));
        for (const [pe, H] of Object.entries(f.nodes)) {
          const ne = br(H);
          ne.id = se.get(pe), ne.kind === "boolean" && (ne.inputs = ne.inputs.map((me) => se.get(me))), (ne.kind === "mirror" || ne.kind === "split" || ne.kind === "pattern" || ne.kind === "exact-feature") && (ne.source = se.get(ne.source)), ne.kind === "exact-feature" && Object.assign(ne, bo(ne, (me) => se.get(me))), w.nodes[ne.id] = ne;
        }
        const K = w.version >= 5 ? [...new Set([...F].flatMap((pe) => s.nodes[pe]?.provenance ?? []))] : [];
        w.version < 5 && Object.hasOwn(D, "provenance") && (w.nodes[g].provenance = structuredClone(D.provenance));
        const ke = w.nodes[g];
        return K.length && (ke.provenance = K), ke.name = D.name, ke.color = D.color, D.role && (ke.role = D.role), ke.transform = structuredClone(D.transform), b.resetScale && (ke.transform.scale = [1, 1, 1]), D.physics && ke.physics && (ke.physics = { ...ke.physics, densityKgM3: D.physics.densityKgM3, friction: D.physics.friction, restitution: D.physics.restitution, motion: D.physics.motion }), w.version === 1 && (w.version = 2), sr(w), [g];
      });
    },
    addCode(g, p = "Code object", b = {}) {
      const f = Me();
      return I("Add code object", (w) => (w.version = Math.max(w.version, 4), w.nodes[f] = { id: f, kind: "code", program: structuredClone(g), name: st(p, new Set(w.roots.map((D) => w.nodes[D].name))), color: "#76b7ce", transform: { ...rt(), position: b.position ?? [0, 0, 0] } }, w.roots.push(f), [f])), f;
    },
    /** `above`: exact features built on the object, computed again for the new program, in the same Undo step. */
    updateCode(g, p, b = []) {
      I("Edit code object", (f) => {
        Zl(f, p);
        const w = f.nodes[g];
        if (w?.kind !== "code")
          throw new Error(h("Select a code object"));
        nn(f, g);
        const D = { ...w, program: structuredClone(p) };
        ir(f, D), D.physics && !Ot(w.program, p) && (D.physics = { ...D.physics }, delete D.physics.collisionAssembly), f.nodes[g] = D;
        for (const { id: F, display: X } of b)
          r(f, F, X);
      });
    },
    /** Rebuild the revision-1 (triangulated) lofts of these code objects, or of every code object,
     * as ruled surfaces (CAD Script revision 2): one Undo step that changes their geometry. */
    upgradeLofts(g) {
      let p = [];
      return I("Upgrade lofts to ruled surfaces", (b) => {
        const f = g ? [...new Set(g)] : Object.keys(b.nodes);
        if (g && f.some((w) => b.nodes[w]?.kind !== "code"))
          throw new Error(h("Select a code object"));
        if (p = f.filter((w) => {
          const D = b.nodes[w];
          return D.kind === "code" && na(D.program);
        }), !p.length)
          throw new Error(h("No triangulated lofts to upgrade"));
        for (const w of p) {
          nn(b, w);
          const D = b.nodes[w], F = { ...D, program: { ...structuredClone(D.program), version: 2 } };
          F.physics && (F.physics = { ...F.physics }, delete F.physics.collisionAssembly), b.nodes[w] = F;
        }
      }), p;
    },
    addSketch(g, p = {}) {
      const b = Me();
      return I("Add sketch", (f) => {
        dn(f, g), f.sketches ?? (f.sketches = {});
        const w = p.artworkSourceId === void 0 ? {} : { artworkSourceId: p.artworkSourceId };
        p.artworkProfile !== void 0 && f.version < 40 ? f.version = 40 : p.artworkSourceId !== void 0 && f.version < 39 && (f.version = 39), f.sketches[b] = {
          version: 1,
          id: b,
          name: p.name ?? "Sketch",
          plane: p.plane ?? "XY",
          profile: structuredClone(g),
          ...w,
          ...p.artworkProfile === void 0 ? {} : { artworkProfile: structuredClone(p.artworkProfile) }
        };
      }), b;
    },
    extrudeSketch(g, p = {}) {
      const b = Me();
      return I("Extrude sketch", (f) => (f.version = Math.max(f.version, 3), f.nodes[b] = { id: b, kind: "extrusion", featureVersion: 1, sketchId: g, distance: p.distance ?? 10, symmetric: p.symmetric ?? !1, name: st(h("Extrusion"), new Set(f.roots.map((w) => f.nodes[w].name))), color: "#eea52b", transform: rt() }, f.roots.push(b), [b])), b;
    },
    addSketchExtrusion(g, p = {}) {
      const b = Me(), f = Me();
      return I("Add sketch extrusion", (w) => (dn(w, g), w.sketches ?? (w.sketches = {}), w.sketches[b] = { version: 1, id: b, name: p.name ?? "Sketch", plane: p.plane ?? "XY", profile: structuredClone(g) }, w.nodes[f] = { id: f, kind: "extrusion", featureVersion: 1, sketchId: b, distance: p.distance ?? 10, symmetric: p.symmetric ?? !1, name: st(h("Extrusion"), new Set(w.roots.map((D) => w.nodes[D].name))), color: "#eea52b", transform: { ...rt(), position: p.position ?? [0, 0, 0] } }, w.roots.push(f), [f])), f;
    },
    revolveSketch(g, p) {
      const b = Me();
      return I("Revolve sketch", (f) => qs(f, b, g, p, p.position ?? [0, 0, 0])), b;
    },
    addSketchRevolution(g, p) {
      const b = Me(), f = Me();
      return I("Revolve sketch", (w) => (dn(w, g), w.sketches ?? (w.sketches = {}), w.sketches[f] = { version: 1, id: f, name: p.name, plane: p.plane, profile: structuredClone(g) }, qs(w, b, f, p, p.position ?? [0, 0, 0]))), b;
    },
    editRevolution(g, p) {
      I("Edit sketch revolution", (b) => {
        const f = b.nodes[g];
        if (f?.kind !== "revolution")
          throw new Error(h("Object is not a revolution"));
        nn(b, g), p.sketch && Un(b, f.sketchId, p.sketch), f.angle = p.angle, p.axisOffset === void 0 ? delete f.axisOffset : f.axisOffset = p.axisOffset;
      });
    },
    closeSketchPath(g, p, b) {
      I("Close sketch path", (f) => {
        const w = f.sketches?.[g];
        if (w?.profile.kind !== "path" || w.profile.id !== p.id)
          throw new Error(h("Select an open sketch path"));
        $c({ ...w, ...b, profile: p }, f);
        const D = Mc(p, f);
        f.sketches[g] = { ...w, name: b.name, plane: b.plane, profile: D };
      });
    },
    removeSketchPath(g) {
      I("Delete sketch path", (p) => {
        if (p.sketches?.[g]?.profile.kind !== "path")
          throw new Error(h("Select an open sketch path"));
        delete p.sketches[g];
      });
    },
    updateSketch(g, p) {
      I("Edit sketch", (b) => {
        Un(b, g, p);
      });
    },
    editExtrusion(g, p) {
      I("Edit sketch extrusion", (b) => {
        const f = b.nodes[g];
        if (f?.kind !== "extrusion")
          throw new Error(h("Object is not an extrusion"));
        nn(b, g), p.sketch && Un(b, f.sketchId, p.sketch), f.distance = p.distance, f.symmetric = p.symmetric;
      });
    },
    mirrorBody(g, p) {
      const b = Me();
      return I("Mirror body", (f) => Fn(f, b, { kind: "mirror", source: g, plane: p.plane, offset: p.offset })), b;
    },
    editMirror(g, p) {
      I("Edit mirror", (b) => {
        const f = b.nodes[g];
        if (f?.kind !== "mirror")
          throw new Error(h("Select a mirrored body"));
        Bn(b, g, f.kind), f.plane = p.plane, f.offset = p.offset;
      });
    },
    /** Split a top-level body at the plane `dot(point, n) = offset` (n the normalised `normal`,
     * world millimetres) into split nodes on the same source (document version 49), in one Undo
     * step: `both` (the default) replaces the body with its two sides, `positive` or `negative`
     * keeps one. Returns the new body ids, positive side first. */
    splitBody(g, p) {
      const b = !p.keep || p.keep === "both" ? ["positive", "negative"] : [p.keep], f = b.map(() => Me());
      return I("Split body", (w) => {
        const D = w.nodes[g], F = w.roots.indexOf(g);
        if (F < 0 || !D || D.reference)
          throw new Error(h("Select one top-level body to split"));
        if (D.role === "hole")
          throw new Error(h("Hole cutters cannot be split; split the body they cut"));
        if (w.joints?.some((se) => se.bodyA === g || se.bodyB === g))
          throw new Error(h("Detach this body’s joints before splitting it"));
        if (w.tracers?.some((se) => se.bodyId === g))
          throw new Error(h("Remove this body’s motion tracers before splitting it"));
        if (!(Math.hypot(...p.normal) > 1e-9) || !p.normal.every(Number.isFinite))
          throw new Error(h("The split plane needs a non-zero normal"));
        Ue(w, kc);
        const X = new Set(w.roots.map((se) => w.nodes[se].name)), Y = D.physics;
        return b.forEach((se, K) => {
          const ke = st(vc(D.name, se), X);
          X.add(ke), w.nodes[f[K]] = {
            id: f[K],
            kind: "split",
            splitVersion: 1,
            source: g,
            normal: [...p.normal],
            offset: p.offset,
            side: se,
            name: ke,
            color: D.color,
            transform: rt(),
            ...Y ? { physics: { version: 1, motion: Y.motion, densityKgM3: Y.densityKgM3, friction: Y.friction, restitution: Y.restitution, intent: "rigid", ...Y.material ? { material: Y.material } : {} } } : {}
          };
        }), w.roots.splice(F, 1, ...f), f;
      }), f;
    },
    /** Move a split's plane. The other side of the same split (a split node on the same source
     * with the same plane) moves with it, so the two halves stay complementary. */
    editSplit(g, p) {
      I("Edit split", (b) => {
        const f = b.nodes[g];
        if (f?.kind !== "split")
          throw new Error(h("Select a split body"));
        if (!(Math.hypot(...p.normal) > 1e-9) || !p.normal.every(Number.isFinite))
          throw new Error(h("The split plane needs a non-zero normal"));
        const w = (F) => F.kind === "split" && F.source === f.source && F.offset === f.offset && F.normal.every((X, Y) => X === f.normal[Y]), D = Object.values(b.nodes).filter(w);
        for (const F of D) {
          Bn(b, F.id, "split");
          const X = b.nodes[F.id];
          X.normal = [...p.normal], X.offset = p.offset;
        }
      });
    },
    patternBody(g, p) {
      const b = Me();
      return I("Pattern body", (f) => Fn(f, b, { kind: "pattern", source: g, pattern: structuredClone(p) })), b;
    },
    editPattern(g, p) {
      I("Edit pattern", (b) => {
        const f = b.nodes[g];
        if (f?.kind !== "pattern")
          throw new Error(h("Select a patterned body"));
        Bn(b, g, f.kind), f.pattern = structuredClone(p);
      });
    },
    /** Exact fillet, chamfer, shell or draft of top-level bodies, in one Undo step (document version 41).
     * A `display` mesh is accepted only inside `withKernel` and only for the current model. */
    addExactFeatures(g) {
      if (!g.length)
        throw new Error(h("Select a top-level body for the exact feature"));
      const p = g.map((w) => w.id ?? Me()), f = new Set(g.map((w) => w.settings.operation)).size === 1 ? g[0].settings.operation : void 0;
      return I(f === "fillet" ? "Fillet body" : f === "chamfer" ? "Chamfer body" : f === "shell" ? "Shell body" : f === "draft" ? "Draft body" : f === "sheet" ? "Make sheet metal" : f === "flange" ? "Add flange" : f === "bend" ? "Bend sheet" : f === "cutout" ? "Cut sheet" : f === "extrude" ? "Extrude on face" : f === "cut" ? "Cut into face" : "Add exact features", (w) => (g.forEach((D, F) => {
        if (Object.hasOwn(w.nodes, p[F]))
          throw new Error(h("Object identity already exists"));
        Fn(w, p[F], { kind: "exact-feature", featureVersion: 1, source: D.source, ...kn(D.settings) }), D.display && r(w, p[F], D.display);
      }), p)), p;
    },
    /** Insert a new exact feature before `targetId` in one Undo step (P19, no new document version). */
    insertExactFeatureBefore(g, p, b = []) {
      const f = p.id ?? Me();
      let w = [];
      return I("Insert exact feature before step", (D) => {
        if (Object.hasOwn(D.nodes, f))
          throw new Error(h("Object identity already exists"));
        const F = D.nodes[g];
        if (!F)
          throw new Error(h`Step not found: ${g}`);
        Ue(D, $o(p.settings));
        const X = Ul(D, g, (se) => {
          const K = D.nodes[se], ke = new Set(Object.values(D.nodes).map((pe) => pe.name));
          return {
            kind: "exact-feature",
            featureVersion: 1,
            id: f,
            source: se,
            ...kn(p.settings),
            name: st(vo(p.settings.operation, K?.name ?? F.name), ke),
            color: K?.color ?? F.color,
            transform: rt()
          };
        });
        D.nodes = X.document.nodes, D.roots = X.document.roots, w = X.downstream, p.display && r(D, f, p.display);
        for (const se of b)
          r(D, se.id, se.display);
        const Y = new Set(b.map((se) => se.id));
        for (const se of w) {
          const K = D.nodes[se];
          K?.kind === "exact-feature" && !Y.has(se) && delete K.display;
        }
      }), { id: f, downstream: w };
    },
    /** A plate of sheet metal in one Undo step (document version 61): a closed sketch extruded by the thickness,
     * as a sheet with its bend radius and K-factor. `sketch` is one of the model, or a new outline. */
    addSheetPlate(g) {
      const p = g.id ?? Me(), b = g.plateId ?? Me(), f = typeof g.sketch == "string" ? g.sketch : g.sketchId ?? Me();
      return I("Make sheet metal", (w) => {
        if ([p, b].some((D) => Object.hasOwn(w.nodes, D)))
          throw new Error(h("Object identity already exists"));
        return typeof g.sketch != "string" && (dn(w, g.sketch), w.sketches ?? (w.sketches = {}), w.sketches[f] = { version: 1, id: f, name: h("Plate"), plane: "XY", profile: structuredClone(g.sketch) }), w.version = Math.max(w.version, 3), w.nodes[b] = { id: b, kind: "extrusion", featureVersion: 1, sketchId: f, distance: g.thickness, symmetric: !1, name: st(h("Plate"), new Set(w.roots.map((D) => w.nodes[D].name))), color: "#9aa7b4", transform: { ...rt(), ...g.position ? { position: [...g.position] } : {} }, ...g.physics ? { physics: structuredClone(g.physics) } : {} }, w.roots.push(b), Fn(w, p, { kind: "exact-feature", featureVersion: 1, source: b, ...kn(g.settings) }), w.nodes[p].name = st(h("Sheet"), new Set(w.roots.filter((D) => D !== p).map((D) => w.nodes[D].name))), g.display && r(w, p, g.display), [p];
      }), p;
    },
    /** A sketch on a face of a top-level body, extruded from it or cut into it, in one Undo step (document version 62).
     * `sketch` is a sketch of the model that lies on a face of `source`, or a new one. */
    addFaceSketchFeature(g) {
      const p = g.id ?? Me(), b = typeof g.sketch == "string" ? g.sketch : g.sketchId ?? Me();
      if (!Ka(g.settings.operation))
        throw new Error(h("Extrude or cut a sketch on a face."));
      return I(g.settings.operation === "cut" ? "Cut into face" : "Extrude on face", (f) => {
        if (Object.hasOwn(f.nodes, p))
          throw new Error(h("Object identity already exists"));
        if (typeof g.sketch != "string") {
          if (f.sketches?.[b])
            throw new Error(h("Object identity already exists"));
          dn(f, g.sketch.profile), f.sketches ?? (f.sketches = {}), f.sketches[b] = { version: 1, id: b, name: g.sketch.name ?? h("Sketch on face"), plane: ks(g.sketch.plane), profile: structuredClone(g.sketch.profile) };
        }
        return Fn(f, p, { kind: "exact-feature", featureVersion: 1, source: g.source, ...kn({ ...g.settings, sketchId: b }) }), g.display && r(f, p, g.display), [p];
      }), p;
    },
    /** A sheet (document version 63) made from points or curves, as a reference body in one Undo step. */
    addSurface(g) {
      const p = g.id ?? Me();
      return I("Add surface", (b) => {
        if (Object.hasOwn(b.nodes, p))
          throw new Error(h("Object identity already exists"));
        Ue(b, wo);
        const f = $s(g.definition, b);
        delete f.distanceValue;
        const w = st(g.name?.trim() || h("Surface"), new Set(b.roots.map((D) => b.nodes[D].name)));
        return b.nodes[p] = { id: p, kind: "surface", surfaceVersion: 1, ...f, name: w, color: g.color ?? "#5fa8d3", reference: !0, transform: rt() }, b.roots.push(p), g.display && r(b, p, g.display), [p];
      }), p;
    },
    /** Change what a surface is made from. `above`: what is made of it, computed again, in the same Undo step. */
    editSurface(g, p, b, f = []) {
      I("Edit surface", (w) => {
        const D = w.nodes[g];
        if (D?.kind !== "surface")
          throw new Error(h("Select a surface"));
        nn(w, g);
        const F = $s(p, w);
        delete F.distanceValue;
        const { id: X, name: Y, color: se, transform: K, reference: ke, provenance: pe, physics: H } = D;
        w.nodes[g] = { id: g, kind: "surface", surfaceVersion: 1, ...F, name: Y, color: se, transform: K, reference: ke, ...pe ? { provenance: pe } : {}, ...H ? { physics: H } : {} }, b && r(w, g, b);
        for (const ne of f)
          r(w, ne.id, ne.display);
      });
    },
    /** Thicken, join or split with sheets (document version 63), in one Undo step. The bodies an entry uses (`source`, `others`)
     * leave the top level; the new ones take the place of the first. Two cuts may share their source and sheet (both sides). */
    addSurfaceFeatures(g) {
      if (!g.length)
        throw new Error(h("Select a sheet"));
      const p = g.map((f) => f.id ?? Me()), b = g[0].settings.operation;
      return I(b === "thicken" ? "Thicken sheet" : b === "join" ? "Join sheets" : b === "sheet-fillet" ? "Fillet sheets" : b === "trim" ? "Trim sheet" : "Cut with a sheet", (f) => {
        const w = [...new Set(g.flatMap((Y) => [Y.source, ...Y.others ?? []]))], D = new Set(f.roots.map((Y) => f.nodes[Y].name));
        for (const Y of w) {
          if (!f.roots.includes(Y))
            throw new Error(h("Select top-level bodies"));
          if (f.joints?.some((se) => se.bodyA === Y || se.bodyB === Y))
            throw new Error(h("Detach this body’s joints before adding an exact feature"));
          if (f.tracers?.some((se) => se.bodyId === Y))
            throw new Error(h("Remove this body’s motion tracers before adding an exact feature"));
          if (f.nodes[Y].role === "hole")
            throw new Error(h("Hole cutters cannot be split; split the body they cut"));
        }
        Ue(f, g.some((Y) => Li(Y.settings)) ? Ri : wo);
        const F = f.roots.indexOf(g[0].source), X = [];
        return g.forEach((Y, se) => {
          const { operation: K } = Y.settings, ke = f.nodes[Y.source], pe = K === "split" ? Y.others ?? [] : K === "trim" ? [Y.source] : [Y.source, ...Y.others ?? []];
          if (!xc(K))
            throw new Error(h("Choose thicken, join or cut"));
          if (Object.hasOwn(f.nodes, p[se]))
            throw new Error(h("Object identity already exists"));
          for (const me of pe)
            if (_n(f, me) === !1)
              throw new Error(h`${f.nodes[me].name} is a solid, not a sheet. Thicken, join and cut take sheets.`);
          if (K === "split" && (_n(f, Y.source) !== !1 || ke.reference))
            throw new Error(_n(f, Y.source) ? vs(ke) : h("Reference helpers cannot be combined into printable solids"));
          if (K === "trim") {
            const me = Y.others?.[0] ? f.nodes[Y.others[0]] : void 0;
            if (!me || _n(f, me.id) !== !1 || me.reference)
              throw new Error(me && _n(f, me.id) ? vs(me) : h("Reference helpers cannot be combined into printable solids"));
          }
          const H = ke.physics, ne = st(K === "join" && !Y.others?.length ? h`${ke.name}, closed` : K === "split" ? Y.settings.keep === "below" ? h`${ke.name} below the sheet` : h`${ke.name} above the sheet` : vo(K, ke.name), D);
          D.add(ne), f.nodes[p[se]] = {
            kind: "exact-feature",
            featureVersion: 1,
            source: Y.source,
            ...Y.others?.length ? { others: [...Y.others] } : {},
            ...kn(Y.settings),
            id: p[se],
            name: ne,
            color: K === "thicken" ? "#8fa3b5" : ke.color,
            transform: rt(),
            ...K === "join" || K === "sheet-fillet" || K === "trim" ? { reference: !0 } : {},
            ...H && K === "split" ? { physics: structuredClone(H) } : {}
          }, Y.display && r(f, p[se], Y.display), X.push(p[se]);
        }), f.roots = f.roots.filter((Y) => !w.includes(Y)), f.roots.splice(Math.min(F, f.roots.length), 0, ...X), p;
      }), p;
    },
    /** Change an exact feature's settings. Without a new display the old mesh is dropped (stale). */
    /** `above`: features made on it, computed again for the new settings, in the same Undo step. `thickness`: of the plate a sheet is made of. */
    editExactFeature(g, p, b, f = [], w, D) {
      I("Edit exact feature", (F) => {
        const X = F.nodes[g];
        if (X?.kind !== "exact-feature")
          throw new Error(h("Select an exact feature"));
        if (D) {
          if (!X.sketchId)
            throw new Error(h("Only an extrusion or cut on a face has a sketch"));
          if (D.plane !== void 0 && typeof D.plane != "object")
            throw new Error(h("Choose another face; the sketch stays on a face."));
          const se = F.sketches?.[X.sketchId];
          let K = D.plane ? { ...D, plane: ks(D.plane) } : { ...D };
          if (K.profile && se && K.profile.kind !== se.profile.kind) {
            dn(F, K.profile), F.sketches[X.sketchId] = { ...se, profile: { ...structuredClone(K.profile), id: se.profile.id } };
            const { profile: ke, ...pe } = K;
            K = pe;
          } else K.profile && se && (K = { ...K, profile: { ...K.profile, id: se.profile.id } });
          Un(F, X.sketchId, K);
        }
        Bn(F, g, X.kind), Ue(F, $o(p));
        const Y = { ...X };
        delete Y.display;
        for (const se of yo)
          delete Y[se];
        if (F.nodes[g] = { ...Y, ...kn(p) }, w !== void 0) {
          const se = F.nodes[X.source];
          if (se.kind !== "extrusion")
            throw new Error(h("Only a plate drawn as a sketch has a thickness to change here. Change the body the sheet was made of."));
          F.nodes[se.id] = { ...se, distance: w };
        }
        b && r(F, g, b);
        for (const se of f)
          r(F, se.id, se.display);
      });
    },
    /** Take an exact feature out again: its source takes its place. `above`: the features made on it, computed again. */
    removeExactFeature(g, p = []) {
      I("Remove exact feature", (b) => {
        if (b.nodes[g]?.kind !== "exact-feature")
          throw new Error(h("Select an exact feature"));
        Bn(b, g, "exact-feature");
        const f = b.roots.find((D) => sa(b, D, g)), w = Jl(b, g);
        for (const { id: D, display: F } of p)
          r(b, D, F);
        return [f === void 0 || f === g ? w : f];
      });
    },
    /** Bodies read from a STEP file by the exact kernel, as `exact-body` nodes in one Undo step
     * (document version 45). Only inside `withKernel`: the B-rep and display are the kernel's. */
    /** With `groups` (a STEP file's product structure), the bodies are grouped as the file
     * assembles them: each group lists the indices of its entries and of its parent group. */
    addExactBodies(g, p = "Import STEP", b = []) {
      if (!g.length)
        throw new Error(h("The STEP file holds no solid to import."));
      if (!o)
        throw new Error(h("Imported exact bodies can only be committed by the exact kernel."));
      g.forEach((w, D) => {
        if (w.copyOf && !(Number.isInteger(w.copyOf.source) && w.copyOf.source >= 0 && w.copyOf.source < D && !g[w.copyOf.source].copyOf))
          throw new Error(h("A repeated part must follow the body it repeats."));
      });
      const f = g.map((w) => w.id ?? Me());
      return I(p, (w) => {
        const D = g.some((X) => !X.copyOf && X.body.freeform) ? ys : g.some((X) => X.copyOf) ? xs : 45;
        Ue(w, D);
        const F = new Set(w.roots.map((X) => w.nodes[X].name));
        return g.forEach((X, Y) => {
          if (Object.hasOwn(w.nodes, f[Y]))
            throw new Error(h("Object identity already exists"));
          const se = st(X.name.trim() || h("STEP body"), F);
          F.add(se);
          const K = X.color && /^#[0-9a-fA-F]{6}$/.test(X.color) ? X.color : "#9aa7b4";
          if (X.copyOf) {
            const { position: ke, rotation: pe } = X.copyOf.transform;
            w.nodes[f[Y]] = { id: f[Y], kind: "instance", instanceVersion: 1, source: f[X.copyOf.source], name: se, color: K, transform: { position: [...ke], rotation: [...pe], scale: [1, 1, 1] } };
          } else
            w.nodes[f[Y]] = {
              ...ws(X.body),
              id: f[Y],
              name: se,
              color: K,
              transform: { ...rt(), position: X.position ? [...X.position] : [0, 0, 0] }
            };
          w.roots.push(f[Y]);
        }), b.length && Wl(w, b, f), f;
      }), f;
    },
    /** Replace an existing exact-body's B-rep, display and saved freeform cage in one Undo step (P12d slice 1). */
    updateExactBody(g, p, b = "Edit freeform") {
      if (!o)
        throw new Error(h("Imported exact bodies can only be committed by the exact kernel."));
      I(b, (f) => {
        const w = f.nodes[g];
        if (w?.kind !== "exact-body")
          throw new Error(h("Select an exact body"));
        p.freeform && Ue(f, ys);
        const { name: D, color: F, transform: X, reference: Y, role: se, provenance: K, physics: ke } = w;
        f.nodes[g] = { ...ws(p), id: g, name: D, color: F, transform: X, ...Y ? { reference: Y } : {}, ...se ? { role: se } : {}, ...K ? { provenance: K } : {}, ...ke ? { physics: ke } : {} };
      });
    },
    /** Commit display meshes the exact kernel computed for the current model, in one Undo step. */
    /** With `edges`, the feature's edges as they are named now (it was chosen before document version 59). */
    setExactFeatureDisplays(g) {
      g.length && I("Recompute exact features", (p) => {
        for (const { id: b, edges: f } of g)
          if (f) {
            const w = p.nodes[b];
            if (w?.kind !== "exact-feature")
              throw new Error(h("Select an exact feature"));
            p.nodes[b] = { ...w, edges: wc(f, !0) };
          }
        for (const { id: b, display: f } of g)
          r(p, b, f);
      });
    },
    fragment(g = i) {
      return Wa(s, g);
    },
    insert(g, p = [0, 0, 0], b = {}) {
      const f = qt(g);
      if (f.parametric && !b.mergeParameters)
        throw new Error(h("Enable parameter namespace merging when inserting a parametric model"));
      const w = b.replace ?? [];
      I(b.label ?? "Add shape", (D) => {
        if (w.length) {
          if (w.some((F) => !D.roots.includes(F)))
            throw new Error(h("Select a top-level body"));
          D.roots = D.roots.filter((F) => !w.includes(F)), D.joints && (D.joints = or(D.joints.filter((F) => D.roots.includes(F.bodyA) && D.roots.includes(F.bodyB)))), sr(D);
        }
        return Ys(D, f, (F) => {
          F.transform.position = F.transform.position.map((X, Y) => X + p[Y]);
        }, b.mergeParameters ? p : void 0, b.keepSuppressed);
      });
    },
    /** Records where bodies come from and under which licence (document version 56). Exports carry it. */
    recordLicence(g, p) {
      if (!g.length || g.some((b) => !s.roots.includes(b)))
        throw new Error(h("Select top-level bodies, or name them"));
      I("Record source and licence", (b) => {
        Wt(b), b.version = Math.max(Xn, b.version);
        const f = new TextEncoder().encode(JSON.stringify(g.map((D) => s.nodes[D]))), w = Pi(p, { bytes: f, format: "crispcad-body" }, "Recorded for the body as it was in CrispCAD at this time");
        b.provenance = { version: 1, records: [...(b.provenance?.records ?? []).map((D) => structuredClone(D)), w] };
        for (const D of g)
          b.nodes[D] = { ...b.nodes[D], provenance: [...b.nodes[D].provenance ?? [], w.id] };
        return [...g];
      });
    },
    /** Takes back licences the user recorded. Records from a library or an imported file stay. */
    clearRecordedLicence(g) {
      const p = new Set((s.version >= 5 ? s.provenance?.records ?? [] : []).filter((f) => f.asset.licence.review === "declared" && f.selectedFile.format === "crispcad-body").map((f) => f.id)), b = g.filter((f) => s.nodes[f]?.provenance?.some((w) => p.has(w)));
      return b.length && I("Remove recorded licence", (f) => {
        for (const w of b) {
          const { provenance: D, ...F } = f.nodes[w], X = D.filter((Y) => !p.has(Y));
          f.nodes[w] = { ...F, ...X.length ? { provenance: X } : {} };
        }
        return bs(f), f.provenance?.records.length || delete f.provenance, [...g];
      }), b.length;
    },
    /** Standard parts (fasteners.ts) placed by world transforms, in one Undo step. Each fragment
     * root gets `transform` composed with its own. Returns the new root ids. */
    insertPlaced(g, p = "Insert standard parts") {
      if (!g.length)
        throw new Error(h("Nothing to insert"));
      const b = g.map((w) => qt(w.fragment));
      if (b.some((w) => w.parametric))
        throw new Error(h("Enable parameter namespace merging when inserting a parametric model"));
      let f = [];
      return I(p, (w) => (f = b.flatMap((D, F) => Ys(w, D, (X) => {
        X.transform = ql(g[F].transform, X.transform);
      })), f)), f;
    },
    /** Standard holes (`hole` nodes, document version 47) in one Undo step. With `target`, the
     * holes cut that top-level body: they join it when it is already a solid/hole union, otherwise
     * the body and the holes become one. Returns the hole ids. */
    addStandardHoles(g, p, b = "Add standard hole") {
      if (!g.length)
        throw new Error(h("Nothing to insert"));
      const f = g.map(() => Me());
      return I(b, (w) => {
        Ue(w, 47);
        const D = new Set(Object.values(w.nodes).map((K) => K.name));
        if (g.forEach((K, ke) => {
          const pe = st(K.name ?? h`${K.hole.standard.thread} hole`, D);
          D.add(pe), w.nodes[f[ke]] = { ...structuredClone(K.hole), id: f[ke], name: pe, color: "#7d8794", role: "hole", transform: structuredClone(K.transform) };
        }), p === void 0)
          return w.roots.push(...f), f;
        const F = w.nodes[p];
        if (!F || !w.roots.includes(p))
          throw new Error(h("Choose a top-level body for the hole"));
        if (F.reference || F.role === "hole")
          throw new Error(h("Holes cut solid bodies, not reference helpers or other holes"));
        const X = JSON.stringify(F.transform) === JSON.stringify(rt());
        if (F.kind === "boolean" && F.useHoleRoles && X && F.inputs.length + f.length <= 100)
          return F.inputs = [...F.inputs, ...f], f;
        if (w.joints?.some((K) => K.bodyA === p || K.bodyB === p))
          throw new Error(h("Detach the selected bodies’ joints before combining them"));
        const Y = Me(), se = F.physics ?? Ln();
        return w.nodes[Y] = { id: Y, kind: "boolean", operation: "union", inputs: [p, ...f], useHoleRoles: !0, name: F.name, color: F.color, transform: rt(), physics: { ...se, intent: "rigid", parameters: void 0, sourcePreset: void 0, collisionHint: void 0 } }, F.name = st(h`${F.name} body`, D), w.roots.splice(w.roots.indexOf(p), 1, Y), f;
      }), f;
    },
    add(g, p = {}) {
      const b = Me();
      return I(`Add ${g.kind}`, (f) => (f.nodes[b] = { ...structuredClone(g), id: b, name: st(p.name ?? `${g.kind[0].toUpperCase()}${g.kind.slice(1)}`, new Set(f.roots.map((w) => f.nodes[w].name))), color: p.color ?? "#eea52b", transform: structuredClone(p.transform ?? rt()) }, f.roots.push(b), [b])), b;
    },
    update(g, p) {
      I("Edit object", (b) => {
        if (!b.nodes[g])
          throw new Error(h("Object does not exist"));
        if (nn(b, g), b.version >= 5 && "provenance" in p)
          throw new Error("Use attachProvenance to record sources");
        if ("program" in p)
          throw new Error(h("Use updateCode to edit a code program"));
        if ("generator" in p)
          throw new Error(h("Use shape regeneration to change generator inputs"));
        if (b.nodes[g].kind === "exact-body" && ["brep", "display", "measures", "origin", "bodyVersion"].some((w) => w in p))
          throw new Error(h("An imported exact body keeps its B-rep; import the STEP file again to replace it"));
        if (b.nodes[g].kind === "surface" && ["display", "surfaceVersion", "reference", ...bc].some((w) => w in p))
          throw new Error(h("A surface is a sheet: it stays a reference body. Change what it is made from with surface edit."));
        if (b.nodes[g].kind === "exact-feature" && ["display", "source", "others", "featureVersion", ...yo].some((w) => w in p))
          throw new Error(h("Edit an exact feature with Edit exact feature, or recompute it with the exact kernel"));
        if (p.id && p.id !== g || p.kind && p.kind !== b.nodes[g].kind)
          throw new Error(h("Cannot change object identity or kind"));
        const f = yc(b.nodes[g], { ...b.nodes[g], ...structuredClone(p) });
        ir(b, f), b.nodes[g] = f;
      });
    },
    transform(g) {
      I("Transform selection", (p) => {
        for (const { id: b, transform: f } of g) {
          if (!p.nodes[b])
            throw new Error(h("Object does not exist"));
          nn(p, b);
          const w = { ...p.nodes[b], transform: gc(p.nodes[b], structuredClone(f)) };
          ir(p, w), p.nodes[b] = w;
        }
      });
    },
    setRole(g, p = i) {
      I("Change solid/hole role", (b) => {
        const f = [...new Set(p)];
        if (!f.length || !f.every((w) => b.roots.includes(w)))
          throw new Error(h("Select a top-level body"));
        if (f.some((w) => b.nodes[w].reference))
          throw new Error(h("Reference helpers cannot be hole cutters"));
        if (g === "hole" && b.joints?.some((w) => f.includes(w.bodyA) || f.includes(w.bodyB)))
          throw new Error(h("Detach the selected bodies’ joints before changing them to holes"));
        b.version = Math.max(b.version, 7);
        for (const w of f)
          b.nodes[w] = { ...b.nodes[w], role: g };
        sr(b);
      });
    },
    combine(g, p = i) {
      const b = [...new Set(p)], f = Me();
      return I(g === "subtract" ? "Subtract (first selected is the base)" : g, (w) => {
        if (b.length < 2 || !b.every((pe) => w.roots.includes(pe)))
          throw new Error(h("Select at least two top-level bodies"));
        if (b.some((pe) => w.nodes[pe].reference))
          throw new Error(h("Reference helpers cannot be combined into printable solids"));
        if (w.joints?.some((pe) => b.includes(pe.bodyA) || b.includes(pe.bodyB)))
          throw new Error(h("Detach the selected bodies’ joints before combining them"));
        const D = g === "union" ? b.filter((pe) => w.nodes[pe].role === "hole") : [], F = b.filter((pe) => !D.includes(pe)), X = D.length > 0, Y = F.length ? F : b, se = Y[0], K = w.nodes[se].physics ?? Ln();
        if (Y.some((pe) => {
          const H = w.nodes[pe].physics ?? Ln();
          return H.densityKgM3 !== K.densityKgM3 || H.friction !== K.friction || H.restitution !== K.restitution || H.motion !== K.motion;
        }))
          throw new Error(h("Combined solids must share density, contact material and motion type. Keep different materials as separate bodies."));
        w.nodes[f] = { id: f, kind: "boolean", operation: g, inputs: b, ...X ? { useHoleRoles: !0, ...F.length ? {} : { role: "hole" } } : {}, name: g[0].toUpperCase() + g.slice(1), color: w.nodes[se].color, transform: rt(), physics: { ...K, intent: "rigid", parameters: void 0, sourcePreset: void 0, collisionHint: void 0 } }, X && (w.version = Math.max(w.version, 7));
        const ke = Math.min(...b.map((pe) => w.roots.indexOf(pe)));
        return w.roots = w.roots.filter((pe) => !b.includes(pe)), w.roots.splice(ke, 0, f), [f];
      }), f;
    },
    separate(g) {
      I("Separate operands", (p) => {
        const b = p.nodes[g];
        if (b?.kind !== "boolean" || !p.roots.includes(g))
          throw new Error(h("Select a top-level operation"));
        if (p.joints?.some((f) => f.bodyA === g || f.bodyB === g))
          throw new Error(h("Detach this body’s joints before separating its operands"));
        if (JSON.stringify(b.transform) !== JSON.stringify(rt()))
          throw new Error(h("Reset the operation transform before separating its operands"));
        if (p.version >= 5 && b.provenance)
          for (const f of b.inputs)
            p.nodes[f].provenance = [.../* @__PURE__ */ new Set([...p.nodes[f].provenance ?? [], ...b.provenance])];
        return p.roots.splice(p.roots.indexOf(g), 1, ...b.inputs), delete p.nodes[g], bs(p), p.parametric && (p.parametric.bindings = p.parametric.bindings.filter((f) => f.nodeId !== g)), [...b.inputs];
      });
    },
    duplicate(g = i) {
      I("Duplicate", (p) => {
        const b = g.filter((X) => p.roots.includes(X));
        if (!b.length)
          throw new Error(h("Select a top-level body"));
        const f = p.parametric?.bindings.slice() ?? [], w = [], D = /* @__PURE__ */ new Map(), F = /* @__PURE__ */ new Map();
        for (const X of b) {
          const Y = /* @__PURE__ */ new Map(), se = (pe) => {
            if (Y.has(pe))
              return Y.get(pe);
            const H = Me();
            Y.set(pe, H);
            const ne = br(p.nodes[pe]);
            if (ne.id = H, ne.kind === "boolean" && (ne.inputs = ne.inputs.map(se)), (ne.kind === "mirror" || ne.kind === "split" || ne.kind === "pattern" || ne.kind === "exact-feature") && (ne.source = se(ne.source)), ne.kind === "exact-feature" && Object.assign(ne, bo(ne, (me) => Y.get(me))), ne.kind === "exact-feature" && ne.sketchId && p.sketches?.[ne.sketchId]) {
              const me = structuredClone(p.sketches[ne.sketchId]);
              me.id = Me(), me.profile.id = Me(), delete me.artworkSourceId, delete me.artworkProfile, typeof me.plane == "object" && (me.plane = { face: Ni(me.plane.face, (Ve) => Y.get(Ve)) }), p.sketches[me.id] = me, ne.sketchId = me.id;
            }
            if (No(ne)) {
              let me = D.get(ne.sketchId);
              if (!me) {
                me = Me(), D.set(ne.sketchId, me);
                const Ve = structuredClone(p.sketches[ne.sketchId]);
                Ve.id = me, Ve.profile.id = Me(), delete Ve.artworkSourceId, delete Ve.artworkProfile, p.sketches[me] = Ve;
              }
              ne.sketchId = me;
            }
            return p.nodes[H] = ne, H;
          }, K = se(X), ke = p.nodes[K];
          ke.name = st(ke.name.replace(/(?: copy| Kopie)(?: \d+)?$/, "") + h(" copy"), new Set(p.roots.map((pe) => p.nodes[pe].name))), ke.transform.position[0] += 10, p.roots.push(K), w.push(K);
          for (const [pe, H] of Y)
            F.set(pe, H);
          p.parametric && p.parametric.bindings.push(...f.filter((pe) => Y.has(pe.nodeId)).map((pe) => ({ ...pe, nodeId: Y.get(pe.nodeId), expression: pe.nodeId === X && pe.property === "positionX" ? mc(pe.expression, p.parametric, 10) : pe.expression })));
        }
        if (Ti(p, p, F), p.version >= 8 && p.tracers) {
          const X = p.tracers.slice();
          p.tracers.push(...X.filter((Y) => F.has(Y.bodyId)).map((Y) => ({ ...structuredClone(Y), id: Me(), bodyId: F.get(Y.bodyId) })));
        }
        return p.joints && p.joints.push(...ra(p.joints.filter((X) => b.includes(X.bodyA) && b.includes(X.bodyB)), F, p.joints)), w;
      });
    },
    remove(g = i, p = "Delete") {
      I(p, (b) => {
        if (!g.some((f) => b.roots.includes(f)))
          throw new Error(h("Select a top-level body"));
        return b.roots = b.roots.filter((f) => !g.includes(f)), b.joints && (b.joints = or(b.joints.filter((f) => b.roots.includes(f.bodyA) && b.roots.includes(f.bodyB)))), sr(b), [];
      });
    },
    setInitialVelocity(g, p, b) {
      I("Set initial velocity", (f) => {
        if (on(f), !f.roots.includes(g))
          throw new Error(h("Select a top-level body"));
        f.nodes[g].physics = { ...f.nodes[g].physics ?? Ln(), initialVelocityMmS: [...p], initialAngularVelocityDps: [...b] };
      });
    },
    setSimulation(g) {
      I("Configure simulation", (p) => {
        on(p), p.simulation = structuredClone(g);
      });
    },
    applyPhysicsMaterial(g, p = i) {
      I("Change physics material", (b) => {
        if (!p.length)
          throw new Error(h("Select a top-level body"));
        for (const f of p) {
          if (!b.roots.includes(f) || b.nodes[f].reference || b.nodes[f].role === "hole")
            throw new Error(h("Select a top-level body"));
          b.nodes[f].physics = pc(b.nodes[f].physics ?? Ln(), g);
        }
      });
    },
    addJoint(g, p, b, f, w, D = {}) {
      let F = "";
      return I("Add connector", (X) => {
        on(X);
        const Y = gs(X, g, p, b, f, w, D);
        ["hinge", "slider"].includes(g) && (Y.control = { port: Di(X.joints ?? []) }), F = Y.id, (X.joints ?? (X.joints = [])).push(Y);
      }), F;
    },
    moveJoint(g, p, b) {
      I("Move connector", (f) => {
        const w = f.joints?.find((F) => F.id === g);
        if (!w)
          throw new Error(h("Unknown connector"));
        const D = gs(f, w.kind, w.bodyA, w.bodyB, p, b);
        for (const F of ["anchorA", "anchorB", "axisA", "axisB"])
          w[F] = D[F];
      });
    },
    updateJoint(g, p) {
      I("Edit connector", (b) => {
        const f = b.joints?.find((w) => w.id === g);
        if (!f)
          throw new Error(h("Unknown connector"));
        Object.assign(f, structuredClone(p));
      });
    },
    /** Printer profiles (document version 69): one Undo step each. The active one sizes every script parameter that names a fit. */
    editPrinters(g, p, b = []) {
      O(g, p, b);
    },
    addPrinterProfile(g, p = !0) {
      const b = g.id ?? Me();
      return O("Add printer profile", (f) => {
        if (f.profiles.some((w) => w.id === b))
          throw new Error(h("That printer profile exists already"));
        f.profiles.push(structuredClone({ ...g, id: b })), p && (f.active = b);
      }), b;
    },
    /** Requirements kept in the model (document version 64): one Undo step each; returns the new one's id. */
    addRequirement(g) {
      const p = g.id ?? Me();
      return I("Add requirement", (b) => {
        Ue(b, g.face !== void 0 || g.direction !== void 0 ? ms : hc), b.requirements = [...b.requirements ?? [], structuredClone({ ...g, id: p })];
      }), p;
    },
    updateRequirement(g, p) {
      I("Edit requirement", (b) => {
        const f = b.requirements ?? [], w = f.findIndex((F) => F.id === g);
        if (w < 0)
          throw new Error(h("No such requirement"));
        const D = { ...f[w], ...structuredClone(p) };
        for (const F of Object.keys(D))
          D[F] === void 0 && delete D[F];
        (D.face !== void 0 || D.direction !== void 0) && Ue(b, ms), b.requirements = f.map((F, X) => X === w ? D : F);
      });
    },
    /** Building instructions (document version 66): the whole block replaced in one Undo step; undefined removes it. */
    setInstructions(g, p = "Edit building steps") {
      I(p, (b) => {
        if (!g) {
          delete b.instructions;
          return;
        }
        Ue(b, g.steps.some((f) => f.view !== void 0) ? ji : Oi), b.instructions = structuredClone(g), dc(b);
      });
    },
    removeRequirement(g) {
      I("Remove requirement", (p) => {
        const b = p.requirements ?? [];
        if (!b.some((w) => w.id === g))
          throw new Error(h("No such requirement"));
        const f = b.filter((w) => w.id !== g);
        f.length ? p.requirements = f : delete p.requirements;
      });
    },
    removeJoint(g) {
      I("Remove connector", (p) => {
        p.joints && (p.joints = or(p.joints.filter((b) => b.id !== g)));
      });
    },
    /** Couple two hinges as meshing gears: ω(second) = ratio · ω(first), relative to each hinge frame. */
    meshGears(g, p, b) {
      I("Mesh gears", (f) => {
        const w = f.joints?.find((F) => F.id === g), D = f.joints?.find((F) => F.id === p);
        if (w?.kind !== "hinge" || D?.kind !== "hinge" || w === D)
          throw new Error(h("Choose two different hinge connectors"));
        if (!Number.isFinite(b) || Math.abs(b) < 1e-3 || Math.abs(b) > 1e3)
          throw new Error(h("Gear ratio must be between 0.001 and 1000 in magnitude"));
        on(f), delete D.gearMesh, w.gearMesh = { joint: D.id, ratio: b };
      });
    },
    unmeshGears(g) {
      I("Unmesh gears", (p) => {
        const b = p.joints?.find((f) => f.id === g);
        if (!b?.gearMesh)
          throw new Error(h("This connector has no gear mesh"));
        delete b.gearMesh;
      });
    },
    addTracer(g, p, b = "#ef8354") {
      let f = "";
      return I("Add motion tracer", (w) => {
        on(w), f = Me(), (w.tracers ?? (w.tracers = [])).push({ id: f, bodyId: g, point: [...p], color: b });
      }), f;
    },
    removeTracer(g) {
      I("Remove motion tracer", (p) => {
        p.version >= 8 && (p.tracers = p.tracers?.filter((b) => b.id !== g));
      });
    },
    setMotorPort(g, p) {
      I("Configure motor port", (b) => {
        const f = b.joints?.find((w) => w.id === g);
        if (!f || !["hinge", "slider"].includes(f.kind))
          throw new Error(h("Unknown hinge joint"));
        p === null ? delete f.control : f.control = { port: p };
      });
    },
    detachJoints(g = i) {
      I("Detach joints", (p) => {
        p.joints && (p.joints = or(p.joints.filter((b) => !g.includes(b.bodyA) && !g.includes(b.bodyB))));
      });
    },
    undo() {
      const g = v.pop();
      if (!g)
        return;
      const p = d;
      E.push(W()), { document: s, selection: i, label: d } = g, l++, R({ version: 1, kind: "undo" }, `Undo: ${p}`), Z();
    },
    redo() {
      const g = E.pop();
      g && (v.push(W()), { document: s, selection: i, label: d } = g, l++, R({ version: 1, kind: "redo" }, `Redo: ${d}`), Z());
    },
    /** Takes another state of this project (from a connected agent) as one Undo step. */
    replaceDocument(g, p) {
      const b = qt(g);
      if (b.id !== s.id)
        throw new Error(h("The change belongs to another project."));
      I(p, (f) => {
        const w = f;
        for (const D of Object.keys(w))
          delete w[D];
        return Object.assign(w, structuredClone(b)), i.filter((D) => b.roots.includes(D));
      });
    },
    load(g) {
      s = nr(typeof g == "string" ? Ya(g) : qt(g)), u = !1, i = [], v.length = 0, E.length = 0, d = "Opened", l++, Z();
    },
    serialize() {
      return Mi(s);
    },
    dispose() {
      y = !0, C.clear(), k.clear(), v.length = 0, E.length = 0;
    }
  };
  return re;
}
const Xl = { stl: "sidecar", "3mf": "embedded", obj: "comments", step: "comments", ldraw: "comments", dxf: "comments" }, Mo = (e, t) => e.roots.includes(t) && !e.nodes[t].reference && e.nodes[t].role !== "hole", aa = (e) => typeof e == "string" && !!e.trim() && e.length <= 4096 && !/[\u0000-\u001f]/.test(e);
function ca(e, t, n) {
  const o = qt(e), r = (n?.length ? n : o.roots).filter((v) => Mo(o, v)), s = [], i = /* @__PURE__ */ new Set(), l = /* @__PURE__ */ new Set();
  if (o.version >= 5) {
    const v = (E) => {
      if (i.has(E))
        return;
      i.add(E);
      const C = o.nodes[E], k = [...C.provenance ?? []];
      s.push({ id: E, provenanceIds: k }), k.forEach((J) => l.add(J)), Ji(C).forEach(v);
    };
    r.forEach(v);
  }
  const d = (o.version >= 5 ? o.provenance?.records ?? [] : []).filter((v) => l.has(v.id)), u = d.length > 0, y = Xl[t];
  return { format: t, rootIds: r, attributed: u, records: d, nodes: s, carrier: y, terms: zi(d), notesRequired: u && (y === "sidecar" || y === "embedded") };
}
function Gl(e, t, n = {}) {
  const o = ca(e, t, n.rootIds);
  if (o.terms.nonCommercial.length && !n.nonCommercial)
    throw new Po(o.terms.nonCommercial, "export");
  if (o.notesRequired && !aa(n.modificationNotes))
    throw new Error(h("Describe changes since insertion accurately (modificationNotes), including when unchanged."));
  return o;
}
const In = { value: -1 / 0, exact: !0 }, Sr = { value: 1 / 0, exact: !1 }, cr = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], Bo = (e) => 1e-9 * (1 + Math.abs(e)), Ws = /* @__PURE__ */ new WeakMap();
function Hl(e) {
  let t = Ws.get(e);
  return t || (t = tl(e), Ws.set(e, t)), t;
}
function So(e) {
  if (!e.length)
    return In;
  const t = Math.max(...e.map((n) => n.value));
  return { value: t, exact: t === -1 / 0 || e.some((n) => n.exact && n.value >= t - Bo(t)) };
}
function la(e) {
  const [t, ...n] = e;
  return !t || t.value === -1 / 0 ? In : { value: t.value, exact: t.exact && n.every((o) => o.value < t.value - Bo(t.value)) };
}
const ua = (e) => ({ value: e.reduce((t, n) => t + n.value, 0), exact: e.every((t) => t.exact) }), fa = (e) => e.length === 1 ? e[0] : { value: Math.min(...e.map((t) => t.value)), exact: !1 };
function Ql(e) {
  const t = e * Math.PI / 180;
  return [Math.cos(t), -Math.sin(t), Math.sin(t), Math.cos(t)];
}
function Ks(e, t) {
  const n = Math.hypot(...e), [o, r, s] = e.map((y) => y / n), i = t * Math.PI / 180, l = Math.cos(i), d = Math.sin(i), u = 1 - l;
  return [u * o * o + l, u * o * r - d * s, u * o * s + d * r, u * o * r + d * s, u * r * r + l, u * r * s - d * o, u * o * s - d * r, u * r * s + d * o, u * s * s + l];
}
const Zr = (e, t) => [e[0] * t[0] + e[3] * t[1] + e[6] * t[2], e[1] * t[0] + e[4] * t[1] + e[7] * t[2], e[2] * t[0] + e[5] * t[1] + e[8] * t[2]];
function Ct(e, t) {
  const [n, o] = t;
  switch (e.kind) {
    case "empty":
      return In;
    case "polygon": {
      let r = -1 / 0;
      for (const s of e.contours)
        for (const i of s)
          r = Math.max(r, i[0] * n + i[1] * o);
      return { value: r, exact: !0 };
    }
    case "circle":
      return { value: e.radius * Math.hypot(n, o), exact: !0 };
    case "rectangle":
      return e.center ? { value: Math.abs(n) * e.size[0] / 2 + Math.abs(o) * e.size[1] / 2, exact: !0 } : { value: Math.max(0, n * e.size[0]) + Math.max(0, o * e.size[1]), exact: !0 };
    case "move": {
      const r = Ct(e.profile, t);
      return { value: r.value + n * e.vector[0] + o * e.vector[1], exact: r.exact };
    }
    case "scale":
      return Ct(e.profile, [n * e.vector[0], o * e.vector[1]]);
    case "rotate": {
      const [r, s, i, l] = Ql(e.angle);
      return Ct(e.profile, [r * n + i * o, s * n + l * o]);
    }
    case "affine": {
      const r = e.matrix, s = Ct(e.profile, [r[0] * n + r[3] * o, r[1] * n + r[4] * o]);
      return { value: s.value + n * r[2] + o * r[5], exact: s.exact };
    }
    case "offset": {
      const r = Ct(e.profile, t);
      return e.distance >= 0 && e.round ? { value: r.value + e.distance * Math.hypot(n, o), exact: r.exact } : e.distance <= 0 ? { value: r.value, exact: e.distance === 0 && r.exact } : Sr;
    }
    case "union":
    case "hull":
      return So(e.profiles.map((r) => Ct(r, t)));
    case "subtract":
      return la(e.profiles.map((r) => Ct(r, t)));
    case "intersect":
      return fa(e.profiles.map((r) => Ct(r, t)));
    case "minkowski":
      return ua(e.profiles.map((r) => Ct(r, t)));
    default:
      return Sr;
  }
}
function vt(e, t) {
  const [n, o, r] = t, s = Math.hypot(n, o);
  switch (e.kind) {
    case "empty":
      return In;
    case "box":
      return { value: Math.abs(n) * e.size[0] / 2 + Math.abs(o) * e.size[1] / 2 + Math.abs(r) * e.size[2] / 2, exact: !0 };
    case "cylinder":
      return { value: e.radius * s + Math.abs(r) * e.height / 2, exact: !0 };
    case "frustum":
      return { value: Math.max(e.bottom * s - r * e.height / 2, e.top * s + r * e.height / 2), exact: !0 };
    case "sphere":
      return { value: e.radius * Math.hypot(n, o, r), exact: !0 };
    case "polyhedron": {
      if (e.smooth)
        return { value: el(Hl(e.smooth), t), exact: !0 };
      let i = -1 / 0;
      for (const l of e.points)
        i = Math.max(i, cr(l, t));
      return { value: i, exact: !0 };
    }
    case "extrude": {
      let i = -1 / 0;
      for (const l of e.points)
        i = Math.max(i, l[0] * n + l[1] * o);
      return { value: i + Math.max(0, r * e.height), exact: !0 };
    }
    case "profile-extrude": {
      if (e.twist !== 0 || e.scaleTop[0] !== 1 || e.scaleTop[1] !== 1)
        return Sr;
      const i = Ct(e.profile, [n, o]);
      return { value: i.value + Math.max(0, r * e.height), exact: i.exact };
    }
    case "revolve": {
      if (e.angle === 0)
        return In;
      const i = Math.min(Math.abs(e.angle), 360) * Math.PI / 180, [l, d] = e.angle > 0 ? [0, i] : [-i, 0], u = (R) => n * Math.cos(R) + o * Math.sin(R), y = Math.atan2(o, n), v = (R) => i >= 2 * Math.PI - 1e-12 || [R - 2 * Math.PI, R, R + 2 * Math.PI].some((L) => L >= l && L <= d), E = v(y) ? s : Math.max(u(l), u(d)), C = v(y + Math.PI) ? -s : Math.min(u(l), u(d)), k = So([Ct(e.profile, [E, r]), Ct(e.profile, [C, r])]), J = Ct(e.profile, [-1, 0]);
      return { value: k.value, exact: k.exact && J.exact && J.value <= Bo(0) };
    }
    case "move": {
      const i = vt(e.shape, t);
      return { value: i.value + cr(t, e.vector), exact: i.exact };
    }
    case "scale":
      return vt(e.shape, [n * e.vector[0], o * e.vector[1], r * e.vector[2]]);
    case "rotate": {
      let i = t;
      for (const [l, d] of [[[0, 0, 1], e.vector[2]], [[0, 1, 0], e.vector[1]], [[1, 0, 0], e.vector[0]]])
        d && (i = Zr(Ks(l, d), i));
      return vt(e.shape, i);
    }
    case "axisRotate":
      return vt(e.shape, Zr(Ks(e.vector, e.angle), t));
    case "mirror": {
      const i = Math.hypot(...e.vector);
      if (i < 1e-12)
        return vt(e.shape, t);
      const l = e.vector.map((u) => u / i), d = 2 * cr(l, t);
      return vt(e.shape, [n - d * l[0], o - d * l[1], r - d * l[2]]);
    }
    case "affine": {
      const i = e.matrix, l = vt(e.shape, Zr([i[0], i[1], i[2], i[4], i[5], i[6], i[8], i[9], i[10]], t));
      return { value: l.value + n * i[3] + o * i[7] + r * i[11], exact: l.exact };
    }
    case "repeat": {
      if (e.count < 1)
        return In;
      const i = vt(e.shape, t);
      return { value: i.value + Math.max(0, (e.count - 1) * cr(t, e.step)), exact: i.exact };
    }
    case "union":
    case "hull":
      return So(e.shapes.map((i) => vt(i, t)));
    case "subtract":
      return la(e.shapes.map((i) => vt(i, t)));
    case "intersect":
      return fa(e.shapes.map((i) => vt(i, t)));
    case "minkowski":
      return ua(e.shapes.map((i) => vt(i, t)));
    default:
      return Sr;
  }
}
function Zs(e) {
  const t = [], n = [], o = { min: [], max: [] };
  for (let r = 0; r < 3; r++) {
    const s = [0, 0, 0];
    s[r] = 1;
    const i = vt(e, s);
    s[r] = -1;
    const l = vt(e, s);
    n.push(i.exact && Number.isFinite(i.value) ? i.value : void 0), t.push(l.exact && Number.isFinite(l.value) ? -l.value : void 0), o.max.push(i.value), o.min.push(-l.value);
  }
  return { min: t, max: n, limit: o };
}
async function da(e, t) {
  const n = qt(e);
  if (n.version < 5)
    throw new Error("No recorded library provenance for selected geometry; legacy fields are opaque.");
  if (!["stl", "3mf"].includes(t.format) || typeof t.filename != "string" || !t.filename.trim() || t.filename.length > 240 || /[\u0000-\u001f\u007f/\\]/.test(t.filename) || !(t.format === "stl" ? /\.stl$/i : /\.model$/i).test(t.filename))
    throw new Error("Attribution requires an STL or 3MF model part filename without a path.");
  if (!(t.bytes instanceof Uint8Array) || !t.bytes.byteLength)
    throw new Error("Attribution requires nonempty export bytes.");
  if (!aa(t.modificationNotes))
    throw new Error("Explicit export modification notes are required.");
  const o = [...t.rootIds ?? n.roots.filter((k) => Mo(n, k))];
  if (!o.length || new Set(o).size !== o.length || o.some((k) => !Mo(n, k)))
    throw new Error("Attribution requires distinct printable document roots.");
  const r = ca(n, t.format, o), s = [...r.records], i = r.nodes.map(({ id: k, provenanceIds: J }) => ({ id: k, provenanceIds: [...J] }));
  if (!s.length)
    throw new Error("No recorded library provenance for selected geometry.");
  const l = t.bytes.slice(), { filename: d, format: u } = t, y = t.modificationNotes, v = new TextEncoder().encode(Mi(n)), [E, C] = await Promise.all([Dn(l), Dn(v)]);
  return {
    format: "brickwright-model-attribution",
    version: 1,
    scope: "recorded-library-provenance",
    geometryBinding: "caller-supplied-export",
    output: { filename: d, format: u, sha256: E, bytes: l.byteLength, units: "mm", modificationNotes: y },
    project: { id: n.id, title: n.title, sha256: C, hashEncoding: "utf8-serializeDocument" },
    rootIds: o,
    nodes: i,
    records: s,
    ...r.terms.nonCommercial.length ? { nonCommercialUseConfirmed: !0 } : {}
  };
}
function eu(e) {
  const t = [
    `Credits and licences for: ${e.project.title}`,
    "",
    `This model contains ${e.records.length} recorded source${e.records.length === 1 ? "" : "s"}. Keep these credits with the model when you share it.`,
    `Changes before this export: ${e.output.modificationNotes}`,
    ""
  ], n = zi(e.records);
  n.nonCommercial.length && t.push(`Non-commercial use only: ${n.nonCommercial.join(", ")}. Exported after the user confirmed non-commercial use.`, "");
  for (const { asset: o, selectedFile: r, modificationNotes: s } of e.records)
    t.push(`${o.title} (version ${o.version})`, `  Author: ${o.author}`, `  Licence: ${o.licence.spdx}`, `  Attribution: ${o.licence.attribution}`, `  Source: ${o.sourceUrl}`, `  File: ${r.url ?? r.path} (SHA-256 ${r.sha256})`, `  Changes when inserted: ${s}`, "");
  return t.join(`
`);
}
class Xs {
  constructor(t, n) {
    Te(this, "source");
    Te(this, "color");
    this.source = t, this.color = n;
  }
}
class Tt {
  constructor(t, n) {
    Te(this, "points");
    Te(this, "source");
    this.points = t, this.source = n ?? `polygon2d([${t.map((o) => "[" + o.join(", ") + "]").join(", ")}])`;
  }
}
class lr {
  constructor(t) {
    Te(this, "points");
    this.points = t;
  }
}
let cn = class {
  constructor(t, n) {
    Te(this, "node");
    Te(this, "scope");
    this.node = t, this.scope = n;
  }
}, Jt = class {
  constructor(t, n) {
    Te(this, "path");
    Te(this, "receiver");
    this.path = t, this.receiver = n;
  }
}, tu = class {
  constructor(t) {
    Te(this, "value");
    this.value = t;
  }
}, ur = class {
  constructor(t) {
    Te(this, "parent");
    Te(this, "values", /* @__PURE__ */ new Map());
    Te(this, "constants", /* @__PURE__ */ new Set());
    this.parent = t;
  }
  find(t) {
    return this.values.has(t) ? this : this.parent?.find(t);
  }
};
const Xr = Object.freeze({ steps: 2e4, loopIterations: 64, arrayItems: 256, callDepth: 32, astDepth: 128, astNodes: 8192 });
function nu(e, t = {}, n = {}) {
  if (typeof e != "string")
    throw new Cn(h("Expected source text"), 0, "");
  let o = 0, r = 0, s = 0, i = !1, l = !1;
  const d = (N, j, B = "invalid-source") => {
    throw new Cn(N, j?.start ?? s, e, B);
  }, u = (N, j) => d(h`Unsupported JSCAD feature “${N}”`, j, "unsupported-feature"), y = (N) => {
    s = N.start, ++o > Xr.steps && d(h("JSCAD evaluation budget exceeded"), N, "resource-limit");
  };
  new TextEncoder().encode(e).length > mr.sourceBytes && d(h("Source exceeds 32 KiB"));
  let v;
  try {
    v = Vi(e, { ecmaVersion: 2022, sourceType: "module" });
  } catch (N) {
    return N instanceof RangeError && d(h("JSCAD syntax nesting limit exceeded"), void 0, "resource-limit"), d(h("Invalid JavaScript syntax"), { start: N.pos ?? 0 });
  }
  const E = [{ node: v, depth: 0 }];
  let C = 0;
  for (; E.length; ) {
    const N = E.pop();
    (++C > 8192 || N.depth > 128) && d(h("JSCAD syntax tree limit exceeded"), N.node, "resource-limit");
    for (const j of Object.values(N.node))
      for (const B of Array.isArray(j) ? j : [j])
        B && typeof B == "object" && typeof B.type == "string" && E.push({ node: B, depth: N.depth + 1 });
  }
  const k = (N) => (["__proto__", "prototype", "constructor"].includes(N) && u(N), N), J = () => /* @__PURE__ */ Object.create(null), R = (N) => typeof N == "object" && N !== null && Object.getPrototypeOf(N) === null, L = (N) => ((typeof N != "number" || !Number.isFinite(N) || Math.abs(N) > 1e9) && d(h("Expected a finite JSCAD number")), N), Z = (N) => ((!Array.isArray(N) || N.length > Xr.arrayItems) && d(h("Expected a bounded JSCAD array")), N), W = (N, j = 3) => {
    const B = Z(N);
    return B.length !== j && d(h`Expected a JSCAD vector with ${j} components`), B.map(L);
  }, I = (N) => (N.length > Xr.arrayItems && d(h("JSCAD array limit exceeded"), void 0, "resource-limit"), N), O = (N, j) => (N.length > mr.sourceBytes && d(h("JSCAD expanded source limit exceeded"), void 0, "resource-limit"), new Xs(N, j));
  function te(N) {
    const j = [], B = (we, _ = 0) => {
      if (_ > 32 && d(h("JSCAD array nesting limit exceeded"), void 0, "resource-limit"), Array.isArray(we))
        for (const fe of we)
          B(fe, _ + 1);
      else we instanceof Xs ? j.push(we) : d(h("Expected JSCAD solid geometry"));
      j.length > 256 && d(h("JSCAD array limit exceeded"), void 0, "resource-limit");
    };
    for (const we of N)
      B(we);
    return j;
  }
  const ce = (N) => (N.length > mr.sourceBytes && d(h("JSCAD generated profile exceeds source budget"), void 0, "resource-limit"), new Tt([], N)), ue = (N, j) => (j.length || d(h("JSCAD construction returned no solids")), j.length === 1 && N !== "hull" ? j[0] : O(`${N}(${j.map((B) => B.source).join(", ")})`)), z = new ur(), q = J(), ee = J();
  q.exports = ee, z.values.set("module", q), z.values.set("exports", ee), z.values.set("require", new Jt("require")), z.values.set("Math", new Jt("Math")), z.values.set("undefined", void 0);
  function Q(N, j) {
    k(j);
    const B = N.find(j);
    return B || d(h`Unknown JSCAD name “${j}”`), B.values.get(j);
  }
  function ae(N, j) {
    if (k(j), N instanceof Jt)
      return N.path === "Math" && j === "PI" ? Math.PI : N.path === "Math" && j === "E" ? Math.E : new Jt(N.path ? `${N.path}.${j}` : j);
    if (Array.isArray(N)) {
      if (j === "length")
        return N.length;
      if (["push", "concat", "map", "slice"].includes(j))
        return new Jt(`array.${j}`, N);
      if (/^\d+$/.test(j))
        return N[Number(j)];
    }
    return R(N) ? N[j] : u(`property ${j}`);
  }
  function re(N, j) {
    const B = N.computed ? f(N.property, j) : N.property.name;
    return typeof B != "string" && typeof B != "number" && u("computed property", N), k(String(B));
  }
  function g(N, j, B, we = !1) {
    if (N.type === "Identifier") {
      k(N.name), B.values.set(N.name, j), we && B.constants.add(N.name);
      return;
    }
    if (N.type === "AssignmentPattern") {
      g(N.left, j === void 0 ? f(N.right, B) : j, B, we);
      return;
    }
    if (N.type === "ObjectPattern") {
      for (const _ of N.properties)
        (_.type !== "Property" || _.computed) && u("destructuring", _), g(_.value, ae(j, String(_.key.name ?? _.key.value)), B, we);
      return;
    }
    if (N.type === "ArrayPattern") {
      const _ = Z(j);
      N.elements.forEach((fe, le) => {
        fe && g(fe, _[le], B, we);
      });
      return;
    }
    u(N.type, N);
  }
  function p(N, j, B) {
    if (N.type === "Identifier") {
      const we = B.find(k(N.name));
      we || d(h`Unknown JSCAD name “${N.name}”`, N), we.constants.has(N.name) && u("const reassignment", N), we.values.set(N.name, j);
      return;
    }
    if (N.type === "MemberExpression") {
      const we = f(N.object, B), _ = re(N, B);
      if (R(we)) {
        we[_] = j;
        return;
      }
      if (Array.isArray(we) && /^\d+$/.test(_) && Number(_) < 256) {
        we[Number(_)] = j;
        return;
      }
    }
    u("assignment target", N);
  }
  function b(N, j, B) {
    if (["===", "=="].includes(N))
      return j === B;
    if (["!==", "!="].includes(N))
      return j !== B;
    const we = L(j), _ = L(B);
    switch (N) {
      case "+":
        return L(we + _);
      case "-":
        return L(we - _);
      case "*":
        return L(we * _);
      case "/":
        return L(we / _);
      case "%":
        return L(we % _);
      case "**":
        return L(we ** _);
      case "<":
        return we < _;
      case "<=":
        return we <= _;
      case ">":
        return we > _;
      case ">=":
        return we >= _;
    }
    return u(N);
  }
  function f(N, j) {
    switch (y(N), N.type) {
      case "Literal":
        return N.value === null || ["boolean", "string", "number"].includes(typeof N.value) ? (typeof N.value == "number" && L(N.value), typeof N.value == "string" && N.value.length > 1024 && u("long string", N), N.value) : u("literal", N);
      case "Identifier":
        return Q(j, N.name);
      case "ArrayExpression": {
        const B = [];
        for (const we of N.elements)
          we || u("array holes", N), we.type === "SpreadElement" ? B.push(...Z(f(we.argument, j))) : B.push(f(we, j)), I(B);
        return B;
      }
      case "ObjectExpression": {
        const B = J();
        for (const we of N.properties) {
          if (we.type === "SpreadElement") {
            const _ = f(we.argument, j);
            if (!R(_))
              return u("object spread requires a record", we);
            for (const [fe, le] of Object.entries(_))
              B[k(fe)] = le;
            continue;
          }
          (we.type !== "Property" || we.kind !== "init" || we.method || we.computed) && u("object property", we), B[k(String(we.key.name ?? we.key.value))] = f(we.value, j);
        }
        return B;
      }
      case "MemberExpression":
        return ae(f(N.object, j), re(N, j));
      case "ArrowFunctionExpression":
      case "FunctionExpression":
        return (N.async || N.generator) && u("async/generator", N), new cn(N, j);
      case "CallExpression": {
        const B = f(N.callee, j), we = [];
        for (const _ of N.arguments)
          _.type === "SpreadElement" ? we.push(...Z(f(_.argument, j))) : we.push(f(_, j)), I(we);
        return s = N.start, F(B, we);
      }
      case "BinaryExpression":
        return b(N.operator, f(N.left, j), f(N.right, j));
      case "LogicalExpression": {
        const B = f(N.left, j);
        return N.operator === "&&" ? B && f(N.right, j) : N.operator === "||" ? B || f(N.right, j) : B ?? f(N.right, j);
      }
      case "ConditionalExpression":
        return f(f(N.test, j) ? N.consequent : N.alternate, j);
      case "UnaryExpression": {
        const B = f(N.argument, j);
        return N.operator === "!" ? !B : N.operator === "-" ? L(-L(B)) : N.operator === "+" ? L(B) : u(N.operator, N);
      }
      case "AssignmentExpression": {
        const B = N.operator === "=" ? f(N.right, j) : b(N.operator.slice(0, -1), f(N.left, j), f(N.right, j));
        return p(N.left, B, j), B;
      }
      case "UpdateExpression": {
        const B = L(f(N.argument, j)), we = B + (N.operator === "++" ? 1 : -1);
        return p(N.argument, we, j), N.prefix ? we : B;
      }
      default:
        return u(N.type, N);
    }
  }
  function w(N, j) {
    for (const B of N)
      B.type === "FunctionDeclaration" && ((B.async || B.generator) && u("async/generator", B), j.values.set(k(B.id.name), new cn(B, j)));
    for (const B of N) {
      const we = D(B, j);
      if (we)
        return we;
    }
  }
  function D(N, j) {
    switch (y(N), N.type) {
      case "VariableDeclaration":
        for (const B of N.declarations)
          g(B.id, B.init ? f(B.init, j) : void 0, j, N.kind === "const");
        return;
      case "FunctionDeclaration":
        return;
      case "ExpressionStatement":
        f(N.expression, j);
        return;
      case "ReturnStatement":
        return new tu(N.argument ? f(N.argument, j) : void 0);
      case "BlockStatement":
        return w(N.body, new ur(j));
      case "EmptyStatement":
        return;
      case "IfStatement":
        return f(N.test, j) ? D(N.consequent, j) : N.alternate ? D(N.alternate, j) : void 0;
      case "ForStatement": {
        const B = new ur(j);
        N.init && (N.init.type === "VariableDeclaration" ? D(N.init, B) : f(N.init, B));
        let we = 0;
        for (; !N.test || f(N.test, B); ) {
          ++we > 64 && d(h("JSCAD loop limit exceeded"), N, "resource-limit");
          const _ = D(N.body, B);
          if (_)
            return _;
          N.update && f(N.update, B);
        }
        return;
      }
      case "ImportDeclaration":
        if (N.source.value !== "@jscad/modeling")
          return u(`import ${N.source.value}`, N);
        for (const B of N.specifiers)
          g(B.local, B.type === "ImportSpecifier" ? ae(new Jt(""), B.imported.name) : new Jt(""), j);
        return;
      case "ExportNamedDeclaration":
        if (N.source)
          return u("re-export", N);
        if (N.declaration) {
          D(N.declaration, j);
          const B = q.exports;
          if (!R(B))
            return u("module exports", N);
          if (N.declaration.type === "VariableDeclaration")
            for (const we of N.declaration.declarations) {
              if (we.id.type !== "Identifier")
                return u("export destructuring", we);
              B[we.id.name] = Q(j, we.id.name);
            }
          else
            B[N.declaration.id.name] = Q(j, N.declaration.id.name);
        } else
          for (const B of N.specifiers) {
            if (!R(q.exports))
              return u("module exports", N);
            q.exports[B.exported.name] = Q(j, B.local.name);
          }
        return;
      case "ExportDefaultDeclaration": {
        if (!R(q.exports))
          return u("module exports", N);
        q.exports.main = N.declaration.type === "FunctionDeclaration" ? new cn(N.declaration, j) : f(N.declaration, j);
        return;
      }
      default:
        return u(N.type, N);
    }
  }
  function F(N, j) {
    ++r > 32 && d(h("JSCAD call depth exceeded"), void 0, "resource-limit");
    try {
      if (N instanceof cn) {
        const _ = new ur(N.scope);
        return N.node.id && _.values.set(N.node.id.name, N), N.node.params.forEach((fe, le) => g(fe, j[le], _)), N.node.body.type === "BlockStatement" ? w(N.node.body.body, _)?.value : f(N.node.body, _);
      }
      if (!(N instanceof Jt))
        return u("call target");
      let B = N.path;
      if (B === "require")
        return j.length !== 1 || j[0] !== "@jscad/modeling" ? u("require outside @jscad/modeling") : new Jt("");
      if (/^transforms\.(mirror|scale)[XYZ]$/.test(B)) {
        const _ = "XYZ".indexOf(B.at(-1));
        if (B.startsWith("transforms.mirror")) {
          const fe = J();
          fe.normal = [0, 0, 0].map((le, ie) => ie === _ ? 1 : 0), j = [fe, ...j], B = "transforms.mirror";
        } else {
          const fe = L(j[0]);
          if (fe <= 0)
            return u("axis scale requires a positive factor");
          j = [[1, 1, 1].map((le, ie) => ie === _ ? fe : 1), ...j.slice(1)], B = "transforms.scale";
        }
      }
      if (B.startsWith("transforms.")) {
        const _ = [], fe = (le, ie = 0) => {
          ie > 32 && d(h("JSCAD array nesting limit exceeded"), void 0, "resource-limit"), Array.isArray(le) ? le.forEach((de) => fe(de, ie + 1)) : (_.push(le), I(_));
        };
        j.slice(1).forEach((le) => fe(le)), j = [j[0], ..._];
      }
      if (B.startsWith("Math.")) {
        const fe = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2, sqrt: Math.sqrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, min: Math.min, max: Math.max, pow: Math.pow, hypot: Math.hypot }[B.slice(5)];
        return fe ? L(fe(...j.map(L))) : u(B);
      }
      if (B === "utils.degToRad")
        return L(j[0]) * Math.PI / 180;
      if (B === "utils.radToDeg")
        return L(j[0]) * 180 / Math.PI;
      if (N.receiver) {
        const _ = N.receiver;
        switch (B) {
          case "array.push":
            return I([..._, ...j]), _.push(...j), _.length;
          case "array.concat":
            return I(_.concat(...j.map((fe) => Array.isArray(fe) ? fe : [fe])));
          case "array.slice":
            return _.slice(j[0] === void 0 ? 0 : L(j[0]), j[1] === void 0 ? void 0 : L(j[1]));
          case "array.map":
            return I(_.map((fe, le) => F(j[0], [fe, le, _])));
        }
        return u(B);
      }
      if (B.startsWith("maths.vec2.")) {
        const _ = B.slice(11);
        if (_ === "create")
          return [0, 0];
        const fe = Z(j[0]);
        if (fe.length !== 2)
          return u(B);
        let le;
        if (_ === "fromAngleRadians") {
          const ie = L(j[1]);
          le = [Math.cos(ie), Math.sin(ie)];
        } else if (_ === "normal") {
          const ie = W(j[1], 2);
          le = [-ie[1], ie[0]];
        } else if (_ === "scale") {
          const ie = W(j[1], 2), de = L(j[2]);
          le = ie.map((Ce) => Ce * de);
        } else
          return u(B);
        return fe[0] = L(le[0]), fe[1] = L(le[1]), fe;
      }
      if (["primitives.rectangle", "primitives.circle", "primitives.ellipse"].includes(B)) {
        const _ = j[0] === void 0 ? J() : j[0];
        if (!R(_) || j.length > 1)
          return u(`${B} arguments`);
        const fe = B === "primitives.rectangle", le = fe ? ["size", "center"] : ["radius", "center", "segments"];
        for (const Ee of Object.keys(_))
          if (!le.includes(Ee))
            return u(`${B}.${Ee}`);
        const ie = W(_.center ?? [0, 0], 2), de = fe ? W(_.size ?? [2, 2], 2) : B === "primitives.circle" ? [L(_.radius ?? 1), L(_.radius ?? 1)] : W(_.radius ?? [1, 1], 2);
        if (de.some((Ee) => Ee <= 0) && d(h("Expected positive JSCAD profile dimensions")), fe) {
          const [Ee, Ne] = de.map((Le) => Le / 2);
          return new Tt([[-Ee, -Ne], [Ee, -Ne], [Ee, Ne], [-Ee, Ne]].map((Le) => Le.map((He, ot) => L(He + ie[ot]))));
        }
        const Ce = L(_.segments ?? 32);
        return (!Number.isInteger(Ce) || Ce < 3 || Ce > 256) && d(h("JSCAD profile segments must be an integer from 3 to 256")), new Tt(Array.from({ length: Ce }, (Ee, Ne) => {
          const Le = 2 * Math.PI * Ne / Ce;
          return [L(ie[0] + de[0] * Math.cos(Le)), L(ie[1] + de[1] * Math.sin(Le))];
        }));
      }
      if (B.startsWith("transforms.") && j.slice(1).some((_) => _ instanceof Tt)) {
        const _ = j.slice(1);
        if (!_.length || !_.every((Ee) => Ee instanceof Tt))
          return u(`${B} mixed profiles/solids`);
        if (B === "transforms.transform") {
          const Ee = Z(j[0]).map(L);
          if (Ee.length !== 16 || [Ee[2], Ee[6], Ee[14]].some((Le) => Le !== 0) || Ee[3] !== 0 || Ee[7] !== 0 || Ee[11] !== 0 || Ee[15] !== 1)
            return u("profile affine matrix");
          const Ne = _.map((Le) => ce(`affine2d(${[Ee[0], Ee[4], Ee[12], Ee[1], Ee[5], Ee[13]].join(",")}, ${Le.source})`));
          return Ne.length === 1 ? Ne[0] : Ne;
        }
        if (B === "transforms.mirror") {
          const Ee = j[0];
          if (!R(Ee) || Object.keys(Ee).some((gn) => !["normal", "origin"].includes(gn)))
            return u(B + " options");
          const Ne = W(Ee.normal ?? [0, 0, 1]), Le = W(Ee.origin ?? [0, 0, 0]);
          if (Le[2] !== 0 || Ne[2] !== 0 && (Ne[0] !== 0 || Ne[1] !== 0))
            return u("profile mirror outside XY plane");
          if (Ne[2] !== 0)
            return j.length === 2 ? j[1] : j.slice(1);
          const [He, ot] = Ne, gt = He * He + ot * ot;
          gt || d(h("Transform axis must be nonzero"));
          const ht = [1 - 2 * He * He / gt, -2 * He * ot / gt, 0, -2 * He * ot / gt, 1 - 2 * ot * ot / gt, 0];
          ht[2] = Le[0] - ht[0] * Le[0] - ht[1] * Le[1], ht[5] = Le[1] - ht[3] * Le[0] - ht[4] * Le[1];
          const sn = _.map((gn) => ce(`affine2d(${ht.join(",")}, ${gn.source})`));
          return sn.length === 1 ? sn[0] : sn;
        }
        const fe = B.slice(11);
        let le = [0, 0], ie = [1, 1], de = 0;
        if (fe === "translate") {
          const Ee = Z(j[0]);
          Ee.length === 3 && L(Ee[2]) === 0 ? le = W(Ee.slice(0, 2), 2) : le = W(Ee, 2);
        } else if (fe === "translateX" || fe === "translateY")
          le[fe === "translateX" ? 0 : 1] = L(j[0]);
        else if (fe === "scale") {
          const Ee = Z(j[0]);
          if (Ee.length > 3)
            return u("scale factor vector");
          if (ie = W([...Ee, ...Array(3 - Ee.length).fill(1)]).slice(0, 2), ie.some((Ne) => Ne === 0))
            return new Tt([]);
        } else if (fe === "rotateZ")
          de = L(j[0]);
        else if (fe === "rotate") {
          const Ee = W(j[0]);
          if (Ee[0] !== 0 || Ee[1] !== 0)
            return u("profile rotation outside XY plane");
          de = Ee[2];
        } else
          return u(B);
        const Ce = _.map((Ee) => ce(`move2d(${le.join(", ")}, rotate2d(${de * 180 / Math.PI}, scale2d(${ie.join(", ")}, ${Ee.source})))`));
        return Ce.length === 1 ? Ce[0] : Ce;
      }
      if (B === "geometries.geom3.create")
        return j.length ? u("geom3.create with polygons") : O("empty()");
      if (B === "primitives.polyhedron") {
        const _ = j[0];
        if (!R(_) || Object.keys(_).some((de) => !["points", "faces", "orientation"].includes(de)) || j.length !== 1)
          return u("polyhedron options");
        const fe = Z(_.points).map((de) => W(de)), le = Z(_.faces).map((de) => Z(de).map(L)), ie = _.orientation ?? "outward";
        return ["outward", "inward"].includes(ie) ? O(`polyhedron([${fe.map((de) => "[" + de.join(",") + "]").join(",")}],[${le.map((de) => "[" + (ie === "inward" ? [...de].reverse() : de).join(",") + "]").join(",")}])`) : u("polyhedron orientation");
      }
      if (B === "primitives.polygon") {
        const _ = j[0];
        return !R(_) || Object.keys(_).some((fe) => !["points", "closed"].includes(fe)) || _.closed === !1 ? u("primitives.polygon options") : new Tt(Z(_.points).map((fe) => W(fe, 2)));
      }
      if (["maths.mat4.create", "maths.mat4.fromTranslation", "maths.mat4.fromScaling"].includes(B)) {
        const _ = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
        if (B === "maths.mat4.create")
          return j.length ? u(B) : _;
        const fe = Z(j[0]), le = W(j[1]);
        if (fe.length !== 16 || j.length !== 2)
          return u(B);
        if (B === "maths.mat4.fromTranslation")
          for (let ie = 0; ie < 3; ie++)
            _[12 + ie] = le[ie];
        else
          for (let ie = 0; ie < 3; ie++)
            _[ie * 5] = le[ie];
        return _.forEach((ie, de) => fe[de] = ie), fe;
      }
      if (B === "extrusions.slice.transform") {
        const _ = Z(j[0]).map(L), fe = j[1];
        return j.length !== 2 || !(fe instanceof lr) || _.length !== 16 || _[3] !== 0 || _[7] !== 0 || _[11] !== 0 || _[15] !== 1 ? u("slice affine matrix") : new lr(fe.points.map((le) => [0, 1, 2].map((ie) => L(_[ie] * le[0] + _[4 + ie] * le[1] + _[8 + ie] * le[2] + _[12 + ie]))));
      }
      if (B === "extrusions.slice.fromPoints") {
        if (j.length !== 1)
          return u(B);
        const _ = Z(j[0]).map((fe) => {
          const le = Z(fe);
          return le.length === 2 ? [...W(le, 2), 0] : W(le);
        });
        return _.length < 3 && d(h("Loft needs matching planar XY sections ordered along Z")), new lr(_);
      }
      if (B === "extrusions.extrudeFromSlices") {
        const _ = j[0];
        if (!R(_) || j.length !== 2 || Object.keys(_).some((de) => !["numberOfSlices", "callback", "capStart", "capEnd", "close", "repair"].includes(de)) || !(_.callback instanceof cn))
          return u("extrudeFromSlices options/callback");
        if (_.capStart !== void 0 && _.capStart !== !0 || _.capEnd !== void 0 && _.capEnd !== !0 || _.close !== void 0 && _.close !== !1 || _.repair !== void 0 && typeof _.repair != "boolean")
          return u("uncapped or closed slice loft");
        const fe = L(_.numberOfSlices ?? 2);
        (!Number.isInteger(fe) || fe < 2) && d(h("Loft needs matching planar XY sections ordered along Z")), fe > 128 && d(h("Loft exceeds the section or vertex budget"), void 0, "resource-limit");
        const le = [];
        let ie = 0;
        for (let de = 0; de < fe; de++) {
          const Ce = F(_.callback, [de / (fe - 1), de, j[1]]);
          if (Ce === null) {
            if (de === 0 || de === fe - 1)
              return u("skipped loft end cap");
            continue;
          }
          if (!(Ce instanceof lr))
            return u("extrudeFromSlices callback must return a slice or null");
          le.push(Ce.points), ie += Ce.points.length, ie > 4096 && d(h("Loft exceeds the section or vertex budget"), void 0, "resource-limit");
        }
        if (le.length >= 2) {
          const de = le[0], Ce = de[0];
          if (de.reduce((Ne, Le, He) => {
            const ot = de[(He + 1) % de.length];
            return Ne + (Le[0] - Ce[0]) * (ot[1] - Ce[1]) - (ot[0] - Ce[0]) * (Le[1] - Ce[1]);
          }, 0) * (le.at(-1)[0][2] - Ce[2]) < 0)
            return u("inside-out slice loft");
        }
        return O(`loft([${le.map((de) => "[" + de.map((Ce) => "[" + Ce.join(",") + "]").join(",") + "]").join(",")}])`);
      }
      if (B === "extrusions.extrudeLinear") {
        const _ = j[0], fe = j[1];
        return !R(_) || !(fe instanceof Tt) || Object.keys(_).some((le) => !["height", "twistAngle", "twistSteps"].includes(le)) || j.length !== 2 ? u("extrusions.extrudeLinear options/profile") : (L(_.twistAngle ?? 0) !== 0 && (l = !0), O(`extrudeProfile(${L(_.height ?? 1)}, ${fe.source}, ${L(_.twistAngle ?? 0) * 180 / Math.PI}, ${L(_.twistSteps ?? 1)})`));
      }
      if (B === "extrusions.extrudeRotate") {
        const _ = j[0], fe = j[1];
        if (!R(_) || !(fe instanceof Tt) || Object.keys(_).some((de) => !["angle", "startAngle", "segments", "overflow"].includes(de)) || j.length !== 2 || _.overflow !== void 0 && _.overflow !== "cap")
          return u("extrusions.extrudeRotate options/profile");
        l = !0;
        const le = L(_.angle ?? 2 * Math.PI), ie = L(_.startAngle ?? 0);
        return le <= 0 || le > 2 * Math.PI || ie < 0 || ie + le > 2 * Math.PI + 1e-10 ? u("extrudeRotate angle interval") : O(`rotate([0,0,${ie * 180 / Math.PI}], revolve(${fe.source}, ${le * 180 / Math.PI}, ${L(_.segments ?? 12)}))`);
      }
      if (B === "geometries.geom2.create")
        return j.length ? u("geom2.create with sides") : ce("union2d()");
      if (["hulls.hull", "hulls.hullChain", "booleans.union", "booleans.subtract", "booleans.intersect"].includes(B)) {
        const _ = [], fe = (le) => {
          Array.isArray(le) ? le.forEach(fe) : _.push(le);
        };
        if (j.forEach(fe), _.some((le) => le instanceof Tt)) {
          if (!_.every((de) => de instanceof Tt))
            return u("mixed 2D profiles and 3D solids");
          const le = _, ie = B === "hulls.hull" ? "hull2d" : B === "booleans.subtract" ? "subtract2d" : B === "booleans.intersect" ? "intersect2d" : "union2d";
          return B === "hulls.hullChain" ? le.length < 2 ? u("hullChain needs two profiles") : ce(`union2d(${le.slice(1).map((de, Ce) => `hull2d(${le[Ce].source},${de.source})`).join(",")})`) : ce(`${ie}(${le.map((de) => de.source).join(",")})`);
        }
        if (B === "hulls.hullChain") {
          const le = te(j);
          return le.length < 2 ? u("hullChain needs two solids") : ue("union", le.slice(1).map((ie, de) => ue("hull", [le[de], ie])));
        }
      }
      if (B === "hulls.hull")
        return ue("hull", te(j));
      const we = { "booleans.union": "union", "booleans.subtract": "subtract", "booleans.intersect": "intersect" };
      if (we[B])
        return ue(we[B], te(j));
      if (B === "colors.colorize") {
        i = !0;
        const _ = W(j[0], Array.isArray(j[0]) ? j[0].length : 3);
        if (_.length < 3 || _.length > 4 || _.some((ie) => ie < 0 || ie > 1) || _.length === 4 && _[3] !== 1)
          return u("colorize alpha/color");
        const fe = "#" + _.slice(0, 3).map((ie) => Math.round(ie * 255).toString(16).padStart(2, "0")).join(""), le = te(j.slice(1)).map((ie) => O(ie.source, fe));
        return le.length === 1 ? le[0] : le;
      }
      if (B === "primitives.torus") {
        const _ = j[0] === void 0 ? J() : j[0];
        if (!R(_) || j.length > 1 || Object.keys(_).some((ie) => !["innerRadius", "outerRadius", "innerSegments", "outerSegments", "innerRotation", "outerRotation", "startAngle"].includes(ie)))
          return u("torus options");
        const fe = L(_.outerRotation ?? 2 * Math.PI), le = L(_.startAngle ?? 0);
        return fe <= 0 || fe > 2 * Math.PI || le < 0 || le >= 2 * Math.PI ? u("torus angle interval") : O(`torus(${L(_.outerRadius ?? 4)},${L(_.innerRadius ?? 1)},${L(_.innerSegments ?? 32)},${L(_.outerSegments ?? 32)},${L(_.innerRotation ?? 0) * 180 / Math.PI},${fe * 180 / Math.PI},${le * 180 / Math.PI})`);
      }
      if (B === "primitives.ellipsoid" || B === "primitives.roundedCylinder") {
        const _ = j[0] === void 0 ? J() : j[0], fe = B === "primitives.ellipsoid";
        if (!R(_) || j.length > 1 || Object.keys(_).some((ie) => !(fe ? ["radius", "center", "segments"] : ["radius", "height", "roundRadius", "center", "segments"]).includes(ie)))
          return u(B + " options");
        let le = fe ? `ellipsoid(${W(_.radius ?? [1, 1, 1]).join(",")},${L(_.segments ?? 32)})` : `roundedCylinder(${L(_.radius ?? 1)},${L(_.height ?? 2)},${L(_.roundRadius ?? 0.2)},${L(_.segments ?? 32)})`;
        return !fe && _.roundRadius === 0 && (le = `cylinder(${L(_.radius ?? 1)},${L(_.height ?? 2)},32)`), _.center !== void 0 && (le = `move([${W(_.center).join(",")}],${le})`), O(le);
      }
      if (B.startsWith("primitives.")) {
        const _ = j[0] === void 0 ? J() : j[0];
        if (!R(_) || j.length > 1)
          return u(`${B} arguments`);
        const fe = B.slice(11), le = fe === "cuboid" ? ["size", "center"] : fe === "cube" ? ["size", "center"] : fe === "cylinder" ? ["radius", "height", "segments", "center"] : fe === "sphere" ? ["radius", "segments", "center"] : fe === "cylinderElliptic" ? ["startRadius", "endRadius", "height", "segments", "center", "startAngle", "endAngle"] : [];
        if (!le.length)
          return u(B);
        for (const Ce of Object.keys(_))
          if (!le.includes(Ce))
            return u(`${B}.${Ce}`);
        const ie = L(_.segments ?? 32);
        let de;
        if (fe === "cube") {
          const Ce = L(_.size ?? 2);
          de = `box(${Ce}, ${Ce}, ${Ce})`;
        } else if (fe === "cuboid")
          de = `box(${W(_.size ?? [2, 2, 2]).join(", ")})`;
        else if (fe === "cylinderElliptic") {
          const Ce = W(_.startRadius ?? [1, 1], 2), Ee = W(_.endRadius ?? [1, 1], 2), Ne = _.startAngle !== void 0 || _.endAngle !== void 0;
          if ([Ce, Ee].some((Le) => Le.some((He) => He === 0) && Le.some((He) => He > 0)))
            return u("cylinderElliptic line end");
          if (Ne || Ce[0] !== Ce[1] || Ee[0] !== Ee[1]) {
            if (!Number.isInteger(ie))
              return u("fractional elliptic tessellation");
            const Le = L(_.startAngle ?? 0), He = L(_.endAngle ?? 2 * Math.PI);
            if (Le < 0 || He < 0)
              return u(h("Negative elliptical angles are not supported"));
            const ot = 2 * Math.PI;
            let gt = He % ot - Le % ot;
            gt <= 0 && (gt += ot);
            const ht = Math.floor(ie * gt / ot);
            if (ht < 1)
              return u(h("Elliptical sector needs at least one angular segment"));
            de = `ellipticFrustum(${Ce.join(",")},${Ee.join(",")},${L(_.height ?? 2)},${ie}${Ne ? `,${Le * 180 / Math.PI},${(gt === ot ? Le : He) * 180 / Math.PI},${ht}` : ""})`;
          } else
            de = `frustum(${Ce[0]},${Ee[0]},${L(_.height ?? 2)},${ie})`;
        } else fe === "cylinder" ? de = `cylinder(${L(_.radius ?? 1)}, ${L(_.height ?? 2)}, ${ie})` : de = `sphere(${L(_.radius ?? 1)}, ${ie})`;
        return _.center !== void 0 && (de = `move([${W(_.center).join(", ")}], ${de})`), O(de);
      }
      if (B === "transforms.transform") {
        const _ = Z(j[0]).map(L);
        if (_.length !== 16 || _[3] !== 0 || _[7] !== 0 || _[11] !== 0 || _[15] !== 1)
          return u("affine matrix");
        const fe = [_[0], _[4], _[8], _[12], _[1], _[5], _[9], _[13], _[2], _[6], _[10], _[14]], le = te(j.slice(1)).map((ie) => O(`affine([${fe.join(",")}],${ie.source})`, ie.color));
        return le.length === 1 ? le[0] : le;
      }
      if (B === "transforms.mirror") {
        const _ = j[0];
        if (!R(_) || Object.keys(_).some((de) => !["normal", "origin"].includes(de)))
          return u(B + " options");
        const fe = W(_.normal ?? [0, 0, 1]), le = W(_.origin ?? [0, 0, 0]), ie = te(j.slice(1)).map((de) => O(`move([${le.join(",")}],mirror([${fe.join(",")}],move([${le.map((Ce) => -Ce).join(",")}],${de.source})))`, de.color));
        return ie.length === 1 ? ie[0] : ie;
      }
      if (B.startsWith("transforms.")) {
        const _ = B.slice(11), fe = _.startsWith("translate") ? "move" : _.startsWith("rotate") ? "rotate" : _ === "scale" ? "scale" : void 0;
        if (!fe)
          return u(B);
        let le;
        if (_ === "scale") {
          const de = Z(j[0]);
          if (de.length > 3)
            return u("scale factor vector");
          le = W([...de, ...Array(3 - de.length).fill(1)]);
        } else if (["translate", "rotate"].includes(_))
          le = W(j[0]);
        else if (/^(translate|rotate)[XYZ]$/.test(_))
          le = [0, 0, 0], le["XYZ".indexOf(_.at(-1))] = L(j[0]);
        else
          return u(B);
        fe === "rotate" && (le = le.map((de) => de * 180 / Math.PI));
        const ie = te(j.slice(1)).map((de) => O(`${fe}([${le.join(", ")}], ${de.source})`, de.color));
        return ie.length === 1 ? ie[0] : ie;
      }
      return u(B);
    } finally {
      r--;
    }
  }
  w(v.body, z);
  const X = k(n.entryPoint ?? "main"), Y = q.exports, se = Y instanceof cn && X === "main" ? Y : R(Y) ? Y[X] : void 0;
  se instanceof cn || d(h`JSCAD file must export the function “${X}”`);
  const K = J(), ke = {}, pe = /* @__PURE__ */ new Map();
  if (R(Y) && Y.getParameterDefinitions) {
    const N = Z(F(Y.getParameterDefinitions, []));
    for (const j of N)
      (!R(j) || typeof j.name != "string") && d(h("Invalid JSCAD parameter definition")), j.type !== "group" && (k(j.name), ["number", "boolean", "string"].includes(typeof j.initial) || d(h("JSCAD parameter needs a scalar initial value")), Object.hasOwn(K, j.name) && d(h("Duplicate JSCAD parameter definition")), pe.set(j.name, j), K[j.name] = j.initial, ke[j.name] = j.initial);
  }
  for (const [N, j] of Object.entries(t)) {
    Object.hasOwn(K, N) || d(h`Unknown JSCAD parameter “${N}”`);
    let B = j;
    typeof K[N] == "number" && typeof j == "string" && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(j.trim()) && (B = Number(j)), typeof K[N] == "boolean" && typeof j == "string" && ["true", "false"].includes(j.trim()) && (B = j.trim() === "true"), typeof B != typeof K[N] && d(h`Invalid JSCAD parameter “${N}”`), typeof B == "number" && L(B), K[N] = B, ke[N] = B;
  }
  for (const [N, j] of pe) {
    const B = K[N];
    typeof B == "number" && (j.type === "int" && !Number.isInteger(B) || typeof j.min == "number" && B < j.min || typeof j.max == "number" && B > j.max) && d(h`JSCAD parameter “${N}” is outside its declared range`), Array.isArray(j.values) && !j.values.includes(B) && d(h`Invalid JSCAD parameter “${N}”`);
  }
  const H = n.arguments ? [...n.arguments] : [K];
  if (n.arguments) {
    H.length > 64 && d(h("JSCAD argument limit exceeded"));
    for (const N of H)
      typeof N == "number" ? L(N) : (typeof N != "string" && typeof N != "boolean" || typeof N == "string" && N.length > 1024) && d(h("Invalid JSCAD entry argument"));
  }
  const ne = te([F(se, H)]);
  ne.length || d(h("JSCAD construction returned no solids"));
  const me = [h("JSCAD conversion is an evaluated snapshot; keep the original source for parametric edits.")];
  l && me.push(h("Curved and twisted extrusion meshes use native tessellation; coarse slice counts can differ from JSCAD.")), ne.length > 1 && me.push(h("Multiple JSCAD outputs are combined into one rigid body in the code editor.")), i && me.push(h("Only whole-output JSCAD colours are retained in conversion metadata; face colours are not converted."));
  const Ve = me.map((N, j) => ({ id: j === 0 ? "jscad.parameters.snapshot" : N === h("Curved and twisted extrusion meshes use native tessellation; coarse slice counts can differ from JSCAD.") ? "jscad.extrusion.tessellation" : N === h("Multiple JSCAD outputs are combined into one rigid body in the code editor.") ? "jscad.outputs.combined" : "jscad.appearance.face-colours", message: N })), ut = (N) => {
    const j = { version: 1, language: "brickwright-cad-script", parameters: {}, source: `// Converted JSCAD snapshot. Units: millimetres; rotations converted to degrees.
${Ve.map((B) => "// Import notice: " + JSON.stringify(B)).join(`
`)}
return ${N.source.replace(/,\s*(?=(?:box|cylinder|sphere|move|rotate|scale|union|subtract|intersect)\()/g, `,
  `)};
` };
    try {
      Zt(j);
    } catch (B) {
      d(h`Converted JSCAD construction: ${B instanceof Cn ? B.detail : B instanceof Error ? B.message : String(B)}`, se.node);
    }
    return j;
  };
  return { program: ut(ue("union", ne)), outputs: ne.map((N) => ({ program: ut(N), ...N.color ? { color: N.color } : {} })), warnings: me, notices: Ve, parameters: ke, evaluatedSnapshot: !0 };
}
const Wn = 60, ru = /* @__PURE__ */ new Set([
  "box",
  "cylinder",
  "frustum",
  "sphere",
  "torus",
  "ellipsoid",
  "roundedCylinder",
  "ellipticFrustum",
  "extrude",
  "extrudeProfile",
  "revolve",
  "loft",
  "smoothLoft",
  "polyhedron",
  "hull",
  "minkowski",
  "union",
  "subtract",
  "intersect",
  "move",
  "rotate",
  "scale",
  "mirror",
  "axisRotate",
  "resize",
  "affine",
  "repeat"
]);
function ou(e) {
  let t = 0;
  const n = () => {
    for (; /\s/.test(e[t] ?? ""); )
      t++;
  };
  function o() {
    n();
    const i = t, l = /^[A-Za-z][A-Za-z0-9_]*/.exec(e.slice(t, t + 64))?.[0];
    if (l && e[t + l.length] === "(") {
      const d = r(l);
      if (n(), t >= e.length || e[t] === "," || e[t] === ")")
        return d;
      t = i;
    }
    for (let d = 0; t < e.length; t++) {
      const u = e[t];
      if (u === '"') {
        for (t++; t < e.length && e[t] !== '"'; t++)
          e[t] === "\\" && t++;
        continue;
      }
      if (u === "(" || u === "[")
        d++;
      else if (u === ")" || u === "]") {
        if (!d)
          break;
        d--;
      } else if (u === "," && !d)
        break;
    }
    return e.slice(i, t).trim();
  }
  function r(i) {
    t += i.length + 1;
    const l = [];
    if (n(), e[t] === ")")
      t++;
    else
      for (; ; ) {
        l.push(o()), n();
        const d = e[t++];
        if (d === ")")
          break;
        if (d !== ",")
          throw new SyntaxError("Unexpected end of a CAD Script call");
      }
    return En(i, l);
  }
  const s = o();
  if (typeof s == "string")
    throw new SyntaxError("Expected a CAD Script call");
  return s;
}
const En = (e, t) => ({ name: e, args: t, text: `${e}(${t.map((n) => typeof n == "string" ? n : n.text).join(", ")})` });
function xr(e) {
  const t = e.args.map((n) => typeof n == "string" ? n : xr(n));
  if (e.name === "union" && t.length > Wn)
    return xr(En("union", Gs(t).map((n) => n.length === 1 ? n[0] : En("union", n))));
  if (e.name === "subtract" && t.length > Wn) {
    const [n, ...o] = t;
    return En("subtract", [n, ...Gs(o).map((r) => r.length === 1 ? r[0] : xr(En("union", r)))]);
  }
  return En(e.name, t);
}
const Gs = (e) => Array.from({ length: Math.ceil(e.length / Wn) }, (t, n) => e.slice(n * Wn, (n + 1) * Wn));
function su(e) {
  const t = xr(ou(e)), n = /* @__PURE__ */ new Map(), o = (u) => {
    const y = (n.get(u.text) ?? 0) + 1;
    if (n.set(u.text, y), y === 1)
      for (const v of u.args)
        typeof v != "string" && o(v);
  };
  o(t);
  const r = /* @__PURE__ */ new Map(), s = [], i = mr.statements - 1, l = (u) => {
    const y = r.get(u.text);
    if (y)
      return y;
    const v = `${u.name}(${u.args.map((C) => typeof C == "string" ? C : l(C)).join(", ")})`;
    if (u === t || n.get(u.text) < 2 || !ru.has(u.name) || v.length < 24 || s.length >= i)
      return v;
    const E = `part${r.size + 1}`;
    return r.set(u.text, E), s.push(`let ${E} = ${v};`), E;
  }, d = l(t);
  return [...s, `return ${d};`].join(`
`);
}
const Er = 24, Mt = (e, t) => [e[0] - t[0], e[1] - t[1]], mn = (e) => Math.hypot(e[0], e[1]), Gt = (e) => {
  const t = mn(e);
  return [e[0] / t, e[1] / t];
};
function ha(e, t, n, o) {
  const r = mn(Mt(e, n)), s = Math.atan2(e[1] - n[1], e[0] - n[0]), i = Math.max(2, Math.ceil(Er * Math.abs(o) / Math.PI)), l = Mt(t, n), d = Math.sign(o);
  return { points: Array.from({ length: i }, (u, y) => y === i - 1 ? t : [n[0] + r * Math.cos(s + o * (y + 1) / i), n[1] + r * Math.sin(s + o * (y + 1) / i)]), tangent: Gt([-l[1] * d, l[0] * d]) };
}
function Uo(e, t, n) {
  const o = Mt(t, e), r = mn(o), s = Gt(o);
  if (Math.abs(n) < 1e-12)
    return { points: [t], tangent: s };
  const i = Math.abs(n), l = (r * r / 4 + i * i) / (2 * i), d = [-s[1], s[0]], u = Math.sign(n), y = [(e[0] + t[0]) / 2, (e[1] + t[1]) / 2], v = [y[0] + d[0] * u * (i - l), y[1] + d[1] * u * (i - l)];
  return ha(e, t, v, -u * 4 * Math.atan(2 * i / r));
}
const iu = (e, t, n) => Uo(e, t, -n * mn(Mt(t, e)) / 2);
function au(e, t, n) {
  const o = mn(Mt(t, e)) / 2, r = Math.abs(n);
  if (!(o < 1e-9 || r < o - 1e-9))
    return Uo(e, t, Math.sign(n) * (r - Math.sqrt(Math.max(0, r * r - o * o))));
}
function cu(e, t, n) {
  const o = Gt(n), r = Mt(t, e), s = [-o[1], o[0]], i = s[0] * r[0] + s[1] * r[1], l = o[0] * r[0] + o[1] * r[1];
  if (Math.abs(i) < 1e-9 * Math.max(1, mn(r)) && l > 0)
    return { points: [t], tangent: o };
  const d = (r[0] * r[0] + r[1] * r[1]) / (2 * i), u = [e[0] + s[0] * d, e[1] + s[1] * d];
  return ha(e, t, u, 2 * Math.atan2(i, l));
}
function lu(e) {
  const n = Array.from({ length: 32 }, (r, s) => {
    let i = e;
    const l = (s + 1) / 32;
    for (; i.length > 1; )
      i = i.slice(1).map((d, u) => [i[u][0] + (d[0] - i[u][0]) * l, i[u][1] + (d[1] - i[u][1]) * l]);
    return i[0];
  });
  n[31] = e.at(-1);
  let o = e.length - 2;
  for (; o > 0 && mn(Mt(e.at(-1), e[o])) < 1e-12; )
    o--;
  return { points: n, tangent: Gt(Mt(e.at(-1), e[o])) };
}
function uu(e, t, n, o, r, s) {
  const i = r * Math.PI / 180, l = Math.cos(i), d = Math.sin(i);
  return Array.from({ length: s }, (u, y) => {
    const v = 2 * Math.PI * y / s, E = n * Math.cos(v), C = o * Math.sin(v);
    return [e + E * l - C * d, t + E * d + C * l];
  });
}
function fu(e, t, n, o, r, s, i) {
  const l = r * Math.PI / 180, d = Math.cos(l), u = Math.sin(l), y = (e[0] - t[0]) / 2, v = (e[1] - t[1]) / 2, E = d * y + u * v, C = -u * y + d * v, k = Math.max(1, Math.sqrt(E * E / (n * n) + C * C / (o * o)));
  n *= k, o *= k;
  const J = Math.sqrt(Math.max(0, (n * n * o * o - n * n * C * C - o * o * E * E) / (n * n * C * C + o * o * E * E))) * (s === !i ? -1 : 1), R = J * n * C / o, L = -J * o * E / n, Z = [d * R - u * L + (e[0] + t[0]) / 2, u * R + d * L + (e[1] + t[1]) / 2], W = Math.atan2((C - L) / o, (E - R) / n), I = Math.atan2((-C - L) / o, (-E - R) / n);
  let O = I - W;
  i && O > 0 && (O -= 2 * Math.PI), !i && O < 0 && (O += 2 * Math.PI);
  const te = (ee) => [Z[0] + n * Math.cos(ee) * d - o * Math.sin(ee) * u, Z[1] + n * Math.cos(ee) * u + o * Math.sin(ee) * d], ce = Math.max(2, Math.ceil(Er * Math.abs(O) / Math.PI)), ue = Math.sign(O), z = -n * Math.sin(I) * ue, q = o * Math.cos(I) * ue;
  return { points: Array.from({ length: ce }, (ee, Q) => Q === ce - 1 ? t : te(W + O * (Q + 1) / ce)), tangent: Gt([z * d - q * u, z * u + q * d]) };
}
function du(e, t, n, o, r) {
  const s = r * Math.PI / 180, i = Math.cos(s), l = Math.sin(s), d = n / 2, u = [];
  for (const [y, v] of [[o / 2, -Math.PI / 2], [-o / 2, Math.PI / 2]])
    for (let E = 0; E <= Er; E++) {
      const C = v + Math.PI * E / Er, k = y + d * Math.cos(C), J = d * Math.sin(C);
      u.push([e + k * i - J * l, t + k * l + J * i]);
    }
  return u;
}
const hu = (e) => e.reduce((t, n, o) => {
  const r = e[(o + 1) % e.length];
  return t + n[0] * r[1] - r[0] * n[1];
}, 0) / 2;
function pu(e, t) {
  const n = Math.sign(hu(e)), o = e.length, r = e.map((s, i) => {
    const l = Gt(Mt(s, e[(i + o - 1) % o])), d = Gt(Mt(e[(i + 1) % o], s)), u = [-l[1] * n, l[0] * n], y = [-d[1] * n, d[0] * n], v = 1 + u[0] * y[0] + u[1] * y[1];
    return v < 1e-6 ? [NaN, NaN] : [s[0] + t * (u[0] + y[0]) / v, s[1] + t * (u[1] + y[1]) / v];
  });
  for (let s = 0; s < o; s++) {
    const i = Mt(e[(s + 1) % o], e[s]), l = Mt(r[(s + 1) % o], r[s]);
    if (!(i[0] * l[0] + i[1] * l[1] > 1e-9))
      return;
  }
  return r;
}
function mu(e, t) {
  const n = t / 2, o = [], r = [];
  for (let s = 0; s < e.length; s++) {
    const i = s ? Gt(Mt(e[s], e[s - 1])) : void 0, l = s + 1 < e.length ? Gt(Mt(e[s + 1], e[s])) : void 0, d = i ?? l, u = l ?? i, y = 1 + d[0] * u[0] + d[1] * u[1];
    if (y < 2 / 64)
      return;
    const v = [-(d[1] + u[1]) * n / y, (d[0] + u[0]) * n / y];
    o.push([e[s][0] + v[0], e[s][1] + v[1]]), r.unshift([e[s][0] - v[0], e[s][1] - v[1]]);
  }
  return [...o, ...r];
}
const pa = (e, t, n = 1) => [e[0] + n * t[0], e[1] + n * t[1], e[2] + n * t[2]], Hs = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], gu = (e) => Math.hypot(e[0], e[1], e[2]), bu = (e) => {
  const t = gu(e);
  return t > 1e-12 ? e.map((n) => n / t) : [0, 0, 0];
}, Ft = (e) => {
  const t = Math.abs(e) < 1e-12 ? 0 : Number(e.toFixed(6));
  return String(Object.is(t, -0) ? 0 : t);
};
function yu(e, t, n) {
  const o = [], r = (l, d, u) => [[e, t][l][0], [e, t][d][1], [e, t][u][2]], s = (l, d, u) => o.push({ owners: [], slot: l, patch: { kind: "segment", a: d, b: u } });
  for (const [l, d] of [[0, 0], [1, 0], [1, 1], [0, 1]])
    s("corner", r(l, d, 0), r(l, d, 1));
  for (const [l, d] of [[1, "top-perimeter"], [0, "bottom-perimeter"]])
    s(d, r(0, 0, l), r(1, 0, l)), s(d, r(1, 0, l), r(1, 1, l)), s(d, r(1, 1, l), r(0, 1, l)), s(d, r(0, 1, l), r(0, 0, l));
  const i = [["left", 0, -1], ["right", 0, 1], ["front", 1, -1], ["back", 1, 1], ["bottom", 2, -1], ["top", 2, 1]].map(([l, d, u]) => {
    const y = [0, 0, 0];
    return y[d] = u, { owners: [], slot: `side:${l}`, patch: { kind: "plane", origin: [...u > 0 ? t : e], normal: y } };
  });
  return { origin: n, labels: [...o, ...i] };
}
function wu({ diameter: e, counterbore: t, countersink: n, tip: o }, r, s, i) {
  const l = (u, y, v) => `move([0, 0, ${Ft((y + v) / 2)}], cylinder(${Ft(u)}, ${Ft(y - v)}))`, d = [l(e / 2, s, -r - i)];
  if (t && d.push(l(t.diameter / 2, s, -t.depth)), n) {
    const { diameter: y, slope: v } = n, E = (y - e) / 2 / v + 0.01;
    d.push(`move([0, 0, ${Ft(0.01 - E / 2)}], frustum(${Ft(e / 2)}, ${Ft(y / 2 + 0.01 * v)}, ${Ft(E)}))`);
  }
  return o !== void 0 && d.push(`move([0, 0, ${Ft(-r - o / 2)}], frustum(0, ${Ft(e / 2)}, ${Ft(o)}))`), d;
}
function xu(e, t, n, o, r, s) {
  const i = e.diameter / 2, l = (E) => pa(n, o, E), d = (E, C) => ({ owners: t, slot: E, patch: C }), u = (E, C, k) => d(E, { kind: "circle", center: l(C), axis: o, radius: k }), y = e.countersink?.diameter ?? e.counterbore?.diameter ?? e.diameter, v = [
    // The far part of a through bore has another name in kernelCAD.
    d("wall", { kind: "cylinder", origin: n, axis: o, radius: i, from: 0, to: s ? 0.75 * r : r }),
    u("entry-rim", 0, y / 2)
  ];
  if (s ? v.push(u("exit-rim", r, i)) : e.tip !== void 0 ? v.push(d("floor", { kind: "cone", origin: n, axis: o, radius: i, from: r - 0.05, to: r + e.tip })) : v.push(d("floor", { kind: "disc", origin: l(r), normal: o, radius: i }), u("floor-rim", r, i)), e.counterbore) {
    const { diameter: E, depth: C } = e.counterbore;
    v.push(d("counterbore-wall", { kind: "cylinder", origin: n, axis: o, radius: E / 2, from: 0, to: C }), d("counterbore-floor", { kind: "disc", origin: l(C), normal: o, radius: E / 2 }));
  }
  return e.countersink && v.push(d("countersink-cone", { kind: "cone", origin: n, axis: o, radius: e.countersink.diameter / 2, from: 0, to: r })), v;
}
function ku(e, t, n, o, r, s, i, l) {
  const d = Math.max(0, ...t.flat().map((u) => Math.hypot(u[0], u[1])));
  return [{ owners: e, slot: "wall", patch: { kind: "prism", origin: n, x: o, y: r, axis: s, from: 1e-3, to: i - 1e-3, outlines: t } }, ...l ? [] : [{ owners: e, slot: "floor", patch: { kind: "disc", origin: pa(n, s, i), normal: s, radius: d } }]];
}
function vu(e) {
  const t = [0, 1, 2].find((o) => Math.abs(e[o]) > 0.999);
  if (t !== void 0)
    return t === 2 ? { u: [1, 0, 0], v: [0, 1, 0] } : t === 0 ? { u: [0, 1, 0], v: [0, 0, 1] } : { u: [1, 0, 0], v: [0, 0, 1] };
  const n = bu(Hs(Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], e));
  return { u: n, v: Hs(e, n) };
}
class pt {
  constructor(t, n, o = !1) {
    Te(this, "target");
    Te(this, "ast");
    Te(this, "lenient");
    this.target = t, this.ast = n, this.lenient = o;
  }
}
const Qs = ["face", "edge", "vertex", "connector", "part", "solid"];
function $u(e, t) {
  return t.length ? new pt(e, { op: "entityFilter", query: t.length === 1 ? t[0].ast : { op: "intersection", queries: t.map((n) => n.ast) }, kind: e }) : new pt(e, { op: "everything", kind: e });
}
function Mu(e) {
  const t = (n) => {
    switch (n.op) {
      case "nothing":
        return "nothing()";
      case "everything":
        return `everything(${n.kind})`;
      case "createdBy":
      case "newSince":
      case "derivedFrom":
        return `${n.op}("${n.id}"${n.kind ? `, ${n.kind}` : ""})`;
      case "containsPoint":
        return `containsPoint([${n.point.join(",")}])`;
      case "closestTo":
        return `closestTo([${n.point.join(",")}]${n.k !== void 0 ? `, ${n.k}` : ""})`;
      case "geometryType":
        return `geometryType(${n.geomType})`;
      case "withLabel":
        return `withLabel("${n.label}")`;
      case "withFeatureName":
        return `withFeatureName("${n.name}")`;
      case "fromString":
        return `fromString("${n.ref}")`;
      case "ownedByPart":
      case "ownerPart":
        return `${n.op}(${t(n.query)})`;
      case "union":
      case "intersection":
        return `${n.op}(${n.queries.map(t).join(", ")})`;
      case "subtraction":
        return `subtraction(${t(n.a)}, ${t(n.b)})`;
      case "nthElement":
        return `nthElement(${t(n.query)}, ${n.index})`;
      case "entityFilter":
        return n.query.op === "intersection" ? `${n.kind}(${n.query.queries.map(t).join(", ")})` : n.query.op === "everything" && n.query.kind === n.kind ? `${n.kind}()` : `${n.kind}(${t(n.query)})`;
    }
  };
  return `@kcq[${t(e.ast)}]`;
}
const $n = /\bkcadFeature_(\d+)\b/, Gr = (e) => `kcadFeature_${e}`;
function ma(e, t, n, o = /* @__PURE__ */ new Set()) {
  if (e.includes(t))
    return !0;
  for (const r of e.matchAll(/\bkcadFeature_(\d+)\b/g)) {
    const s = Number(r[1]);
    if (!o.has(s) && (o.add(s), n[s] && ma(n[s].source, t, n, o)))
      return !0;
  }
  return !1;
}
const rn = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1]);
function ga(e, t, n, o) {
  let r = t;
  for (; r < n - 1 && e[r + 1] <= o; )
    r++;
  const s = [1], i = [], l = [];
  for (let d = 1; d <= t; d++) {
    i[d] = o - e[r + 1 - d], l[d] = e[r + d] - o;
    let u = 0;
    for (let y = 0; y < d; y++) {
      const v = l[y + 1] + i[d - y], E = v ? s[y] / v : 0;
      s[y] = u + l[y + 1] * E, u = i[d - y] * E;
    }
    s[d] = u;
  }
  return { first: r - t, values: s };
}
function Su(e, t) {
  const n = e.length, o = e.map((r, s) => [...r, ...t[s]]);
  for (let r = 0; r < n; r++) {
    let s = r;
    for (let i = r + 1; i < n; i++)
      Math.abs(o[i][r]) > Math.abs(o[s][r]) && (s = i);
    if (Math.abs(o[s][r]) < 1e-12)
      return;
    [o[r], o[s]] = [o[s], o[r]];
    for (let i = r + 1; i < n; i++) {
      const l = o[i][r] / o[r][r];
      if (l)
        for (let d = r; d < o[i].length; d++)
          o[i][d] -= l * o[r][d];
    }
  }
  for (let r = n - 1; r >= 0; r--)
    for (let s = n; s < o[r].length; s++) {
      for (let i = r + 1; i < n; i++)
        o[r][s] -= o[r][i] * o[i][s];
      o[r][s] /= o[r][r];
    }
  return o.map((r) => r.slice(n));
}
function Hr(e, t, n, o, r) {
  const s = e.length + (r ? 2 : 0), i = (y) => {
    const { first: v, values: E } = ga(n, o, s, y), C = Array(s).fill(0);
    return E.forEach((k, J) => {
      C[v + J] = k;
    }), C;
  }, l = t.map(i), d = e.map((y) => [...y]);
  if (r) {
    const y = (C, k) => {
      const J = Array(s).fill(0);
      return J[C] = -1, J[k] = 1, J;
    }, v = n[o + 1] / o, E = (1 - n[n.length - o - 2]) / o;
    l.splice(1, 0, y(0, 1)), d.splice(1, 0, r[0].map((C) => C * v)), l.splice(l.length - 1, 0, y(s - 2, s - 1)), d.splice(d.length - 1, 0, r[1].map((C) => C * E));
  }
  const u = Su(l, d);
  return u && { degree: o, knots: n, points: u };
}
function Eu(e, t, n) {
  const o = e.length, r = e.slice(1).map((u, y) => rn(u, e[y])), s = r.reduce((u, y) => u + y, 0);
  if (o < 2 || r.some((u) => !(u > 1e-9)))
    return;
  const i = [0];
  for (const u of r)
    i.push(i[i.length - 1] + u / s);
  i[o - 1] = 1;
  const l = (u, y) => [...Array(u + 1).fill(0), ...y, ...Array(u + 1).fill(1)];
  if (t || n) {
    const u = Math.min(3, Math.max(1, o - 1)), y = (k, J, R) => {
      const L = k ?? [R[0] - J[0], R[1] - J[1]], Z = Math.hypot(L[0], L[1]);
      return Z > 1e-12 ? L.map((W) => W / Z * rn(J, R)) : void 0;
    }, v = y(t, e[0], e[1]), E = y(n, e[o - 2], e[o - 1]);
    if (!v || !E)
      return;
    const C = Array.from({ length: o - u + 1 }, (k, J) => i.slice(J, J + u).reduce((R, L) => R + L, 0) / u);
    return Hr(e, i, l(u, C), u, [v, E]);
  }
  if (o === 2)
    return { degree: 1, knots: [0, 0, 1, 1], points: e };
  if (o === 3) {
    const u = i[1], y = (C) => {
      const k = [0, 1].map((R) => e[0][R] * (2 * C - u - 1) / u + e[1][R] * (2 * C - 1) / (u * (u - 1)) + e[2][R] * (2 * C - u) / (1 - u)), J = Math.hypot(k[0], k[1]);
      return J > 1e-12 ? k.map((R) => R / J * s) : void 0;
    }, v = y(0), E = y(1);
    return v && E && Hr(e, i, l(3, [u]), 3, [v, E]);
  }
  const d = Array.from({ length: o - 4 }, (u, y) => {
    const v = (o - 1) * (y + 1) / (o - 3), E = Math.floor(v);
    return i[E] + (v - E) * ((i[E + 1] ?? 1) - i[E]);
  });
  return Hr(e, i, l(3, d), 3);
}
function Au(e, t = 3, n, o) {
  const r = e.length;
  if (!Number.isInteger(t) || t < 1 || t > 25 || r < t + 1 || n && (n.length !== r || n.some((i) => !(i > 0))))
    return;
  const s = o ?? [...Array(t + 1).fill(0), ...Array.from({ length: r - t - 1 }, (i, l) => (l + 1) / (r - t)), ...Array(t + 1).fill(1)];
  if (!(s.length !== r + t + 1 || s.some((i, l) => !Number.isFinite(i) || l > 0 && i < s[l - 1]) || !(s[r] > s[t])))
    return { degree: t, knots: s, points: e, ...n ? { weights: n } : {} };
}
const Cu = (e, t, n, o) => ({ degree: 3, knots: [0, 0, 0, 0, 1, 1, 1, 1], points: [e, t, n, o] });
function fr({ degree: e, knots: t, points: n, weights: o }, r) {
  const { first: s, values: i } = ga(t, e, n.length, r), l = n[0].map(() => 0);
  let d = 0;
  return i.forEach((u, y) => {
    const v = u * (o?.[s + y] ?? 1);
    d += v, n[s + y].forEach((E, C) => {
      l[C] += v * E;
    });
  }), l.map((u) => u / d);
}
function Iu(e, t = 64) {
  const { degree: n, knots: o, points: r } = e, s = o[n], i = o[r.length], l = fr(e, i), d = fr(e, s), u = r.reduce((J, R) => Math.max(J, Math.abs((R[0] - d[0]) * (l[1] - d[1]) - (R[1] - d[1]) * (l[0] - d[0])) / (rn(d, l) || 1)), 0), y = r.reduce((J, R) => Math.max(J, rn(R, d)), 0);
  if (n === 1 && r.length === 2 || rn(d, l) > 1e-9 * y && u < 1e-9 * y)
    return [l];
  const v = [...new Set(o.slice(n, r.length + 1))], E = Math.max(3, Math.ceil(t / (v.length - 1))), C = [];
  for (let J = 1; J < v.length; J++)
    for (let R = 1; R <= E; R++)
      C.push(R === E ? fr(e, v[J]) : fr(e, v[J - 1] + (v[J] - v[J - 1]) * R / E));
  const k = [d, ...C];
  return C.map((J, R) => {
    if (R === C.length - 1)
      return J;
    const L = k[R], Z = C[R + 1], W = rn(L, J), I = rn(J, Z), O = rn(L, Z);
    if (!(W > 0 && I > 0 && O > 0))
      return J;
    const te = -(Z[1] - L[1]) / O, ce = (Z[0] - L[0]) / O, ue = (J[0] - L[0]) * te + (J[1] - L[1]) * ce, z = ue * (W * W - W * I + I * I) / (6 * W * I);
    return [J[0] + z * te, J[1] + z * ce];
  });
}
const Zn = 1e-7, ei = 0.1, dt = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], $t = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], mt = (e, t) => [e[0] * t, e[1] * t, e[2] * t], ct = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], ba = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Ar = (e) => Math.sqrt(ct(e, e)), Pt = (e, t) => Ar(dt(e, t)), zo = (e) => mt(e, 1 / Ar(e));
function ju(e, t, n, o) {
  const r = dt(e, t), s = Math.cos(o), i = Math.sin(o);
  return $t(t, $t($t(mt(r, s), mt(ba(n, r), i)), mt(n, ct(n, r) * (1 - s))));
}
function Cr(e) {
  let t = 0, n = [0, 0, 0], o = [0, 0, 0];
  for (let r = 0; r < e.length; r++) {
    const s = e[r], i = e[(r + 1) % e.length], l = Pt(s, i);
    t += l, n = $t(n, mt($t(s, i), l / 2)), o = $t(o, [(s[1] - i[1]) * (s[2] + i[2]), (s[2] - i[2]) * (s[0] + i[0]), (s[0] - i[0]) * (s[1] + i[1])]);
  }
  return { pos: mt(n, 1 / t), axis: zo(o) };
}
function ti(e, t, n) {
  let o = $t(e, dt(n.pos, t.pos)), r = t.axis, s = n.axis;
  const i = Math.acos(Math.max(-1, Math.min(1, ct(r, s))));
  if (i <= 1e-4 || i >= Math.PI - 1e-4)
    return o;
  const l = dt(n.pos, t.pos);
  ct(l, r) < -1e-7 && (r = mt(r, -1)), ct(l, s) < 1e-7 && (s = mt(s, -1));
  const d = ba(r, s), u = $t(mt(s, ct(l, r)), mt(r, -ct(l, s))), y = ct(u, r), v = ct(u, s), E = y * v > 0 && Math.abs(y) > 1e-4 && Math.abs(v) > 1e-4 ? -1 : 1, C = Math.acos(Math.max(-1, Math.min(1, ct(r, s) / (Ar(r) * Ar(s)))));
  return o = ju(o, n.pos, zo(d), C * E), o;
}
function Ou(e, t, n, o) {
  const r = dt(t, e), s = dt(o, n), i = dt(e, n), l = ct(r, r), d = ct(r, s), u = ct(s, s), y = ct(r, i), v = ct(s, i), E = l * u - d * d;
  if (!(E <= 1e-24 * l * u))
    return { s: (d * v - u * y) / E, t: (l * v - d * y) / E };
}
function ni(e, t, n) {
  const o = dt(n, t);
  return ct(dt(e, t), o) / ct(o, o);
}
function Du(e, t, n) {
  const o = [1 / 0, 1 / 0, 1 / 0], r = [-1 / 0, -1 / 0, -1 / 0];
  for (const { p: v } of e)
    for (let E = 0; E < 3; E++)
      o[E] = Math.min(o[E], v[E]), r[E] = Math.max(r[E], v[E]);
  const s = Math.hypot(r[0] - o[0], r[1] - o[1], r[2] - o[2]), i = $t(t, mt(zo(dt(n, t)), s)), l = [], d = (v) => v > 0 && v < 1;
  for (const v of e)
    for (const E of [t, i])
      l.push({ vertex: v, p: v.p, d: Pt(E, v.p) });
  for (let v = 0; v < e.length; v++) {
    const E = e[v].p, C = e[(v + 1) % e.length].p;
    for (const k of [t, i]) {
      const J = ni(k, E, C);
      if (d(J)) {
        const R = $t(E, mt(dt(C, E), J));
        l.push({ edge: v, t: J, p: R, d: Pt(k, R) });
      }
    }
  }
  for (const v of e) {
    const E = ni(v.p, t, i);
    d(E) && l.push({ vertex: v, p: v.p, d: Pt(v.p, $t(t, mt(dt(i, t), E))) });
  }
  for (let v = 0; v < e.length; v++) {
    const E = e[v].p, C = e[(v + 1) % e.length].p, k = Ou(t, i, E, C);
    if (!k || !d(k.s) || !d(k.t))
      continue;
    const J = $t(E, mt(dt(C, E), k.t));
    l.push({ edge: v, t: k.t, p: J, d: Pt(J, $t(t, mt(dt(i, t), k.s))) });
  }
  if (!l.length)
    return;
  const u = Math.min(...l.map((v) => v.d));
  let y;
  for (const v of l)
    v.d <= u + Zn && (!y || Pt(n, v.p) < Pt(n, y.p)) && (y = v);
  return y;
}
function ri(e, t, n, o, r) {
  const s = Du(e, t, n);
  if (!s)
    return;
  if (s.vertex)
    return s.vertex;
  const i = s.edge, l = e[i], d = e[(i + 1) % e.length], u = s.t;
  let y;
  if (u < ei ? y = l : 1 - u < ei && (y = d), y && !o(y))
    return y;
  const v = Pt(l.p, d.p);
  if (u * v < Zn || (1 - u) * v < Zn)
    return y;
  const E = { id: r(), p: s.p };
  return e.splice(i + 1, 0, E), E;
}
function oi(e, t = "authored") {
  const n = e.length;
  if (n < 2)
    return e.map((R) => [...R]);
  if (e.every((R) => R.length === e[0].length))
    return t === "closest" ? ya(e) : e.map((R) => [...R]);
  let o = 0;
  const r = () => o++, s = e.map((R) => R.map((L) => ({ id: r(), p: L }))), i = e.map(Cr), l = e.reduce((R, L) => R + L.length, 0), d = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Set();
  for (let R = n - 1; R > 0; R--) {
    const L = [...s[R]];
    if (L.length > l)
      return;
    for (const Z of L) {
      const W = ti(Z.p, i[R], i[R - 1]);
      if (Pt(W, i[R - 1].pos) <= Zn)
        continue;
      const I = ri(s[R - 1], i[R - 1].pos, W, (O) => u.has(O.id), r);
      if (!I)
        return;
      d.set(Z.id, I.id), u.add(I.id);
    }
  }
  const y = /* @__PURE__ */ new Map();
  for (const [R, L] of d)
    y.has(L) || y.set(L, R);
  const v = /* @__PURE__ */ new Map(), E = /* @__PURE__ */ new Map();
  for (const R of s[0]) {
    const L = [R.id];
    E.set(R.id, R.id);
    let Z = R.id;
    for (; L.length < n && y.has(Z) && (Z = y.get(Z), Z !== R.id); )
      L.push(Z), E.set(Z, R.id);
    v.set(R.id, L);
  }
  const C = s[0].length;
  for (let R = 0; R < n - 1; R++) {
    const L = [...s[R]];
    if (L.length > l || L.length > C)
      return;
    for (const Z of L) {
      const W = E.get(Z.id);
      if (W === void 0)
        return;
      const I = v.get(W), O = new Set(s[R + 1].map((ue) => ue.id));
      if (I.some((ue) => O.has(ue)))
        continue;
      const te = ti(Z.p, i[R], i[R + 1]);
      if (Pt(te, i[R + 1].pos) <= Zn)
        continue;
      const ce = ri(s[R + 1], i[R + 1].pos, te, (ue) => E.has(ue.id), r);
      if (!ce)
        return;
      I.push(ce.id), E.set(ce.id, W);
    }
  }
  const k = s[0], J = [k.map((R) => R.p)];
  for (let R = 1; R < n; R++) {
    const L = s[R];
    if (L.length !== k.length)
      return;
    const Z = v.get(k[0].id)?.[R], W = v.get(k[1].id)?.[R], I = L.findIndex((ue) => ue.id === Z), O = L.findIndex((ue) => ue.id === W);
    if (I < 0 || O < 0)
      return;
    const te = L.length, ce = (I + 1) % te === O ? 1 : (O + 1) % te === I ? -1 : 0;
    if (!ce)
      return;
    J.push(Array.from({ length: te }, (ue, z) => L[((I + ce * z) % te + te) % te].p));
  }
  return J;
}
function ya(e) {
  const t = Cr(e[0]), n = [[...e[0]]];
  let o = t.pos;
  for (let r = 1; r < e.length; r++) {
    const s = e[r], i = s.length, l = n[r - 1];
    let d = Cr(s).pos;
    const u = dt(d, o);
    d = dt(d, mt(t.axis, ct(u, t.axis)));
    const y = dt(o, d);
    let v = 1 / 0, E = 0, C = !0;
    const k = (J) => {
      let R = 0;
      for (let L = 0; L < i; L++)
        R += Pt(l[L], $t(s[J(L)], y));
      return R;
    };
    for (let J = 0; J < i; J++) {
      const R = k((Z) => (J + Z) % i);
      R < v && (v = R, E = J, C = !0);
      const L = k((Z) => ((J - Z) % i + i) % i);
      L < v && (v = L, E = J, C = !1);
    }
    n.push(Array.from({ length: i }, (J, R) => s[C ? (E + R) % i : ((E - R) % i + i) % i])), o = d;
  }
  return n;
}
const si = (e) => Cr(e).pos;
class Qr {
  constructor(t) {
    Te(this, "regex");
    this.regex = t;
  }
}
class eo {
  constructor() {
    Te(this, "map", /* @__PURE__ */ new Map());
  }
}
class Vt {
  constructor(t, n, o, r) {
    Te(this, "source");
    Te(this, "color");
    Te(this, "op");
    Te(this, "frame");
    this.source = t, this.color = n, this.op = o, this.frame = r;
  }
}
class Ge {
  constructor(t, n, o, r = [], s) {
    Te(this, "contours");
    Te(this, "circle");
    Te(this, "expression");
    Te(this, "labels");
    Te(this, "ring");
    this.contours = t, this.circle = n, this.expression = o, this.labels = r, this.ring = s;
  }
}
class ii {
  constructor(t, n) {
    Te(this, "shape");
    Te(this, "edges");
    this.shape = t, this.edges = n;
  }
}
class to {
  constructor() {
    Te(this, "contours", []);
    /** Per contour, the points at which a drawn line or curve starts. */
    Te(this, "starts", []);
    /** Direction at the pen, for tangentArc. */
    Te(this, "tangent");
    /** Named segments. */
    Te(this, "labels", []);
  }
}
class zn {
  constructor(t) {
    Te(this, "name");
    Te(this, "parts", []);
    this.name = t;
  }
}
class Jn {
  constructor(t, n) {
    Te(this, "node");
    Te(this, "scope");
    this.node = t, this.scope = n;
  }
}
class tt {
  constructor(t, n) {
    Te(this, "path");
    Te(this, "receiver");
    this.path = t, this.receiver = n;
  }
}
class ln {
  constructor(t, n) {
    Te(this, "lower");
    Te(this, "upper");
    this.lower = t, this.upper = n;
  }
}
class no {
  constructor(t) {
    Te(this, "value");
    this.value = t;
  }
}
class en {
  constructor(t) {
    Te(this, "parent");
    Te(this, "values", /* @__PURE__ */ new Map());
    Te(this, "constants", /* @__PURE__ */ new Set());
    this.parent = t;
  }
  find(t) {
    return this.values.has(t) ? this : this.parent?.find(t);
  }
}
const Ze = Object.freeze({ sourceBytes: 65536, expandedBytes: 2 * 1024 * 1024, steps: 4e5, loopIterations: 1024, arrayItems: 4096, callDepth: 64, astNodes: 4e4, arcSegments: 16, defaultSegments: 48 }), ye = (e) => {
  const t = Math.abs(e) < 1e-12 ? 0 : Number(e.toFixed(6));
  return String(Object.is(t, -0) ? 0 : t);
}, Xe = (e) => `[${e.map(ye).join(", ")}]`, Vn = (e) => String(Object.is(e, -0) ? 0 : e);
function ro(e) {
  const t = `return ${e};`;
  try {
    return Zt({ version: gr, language: "brickwright-cad-script", parameters: {}, source: t }), t;
  } catch (n) {
    if (!(n instanceof Cn) || n.code !== "resource-limit")
      throw n;
    return su(e);
  }
}
function Tu(e, t = {}, n = {}) {
  if (typeof e != "string")
    throw new Cn(h("Expected source text"), 0, "");
  let o = 0, r = 0, s = 0, i;
  const l = /* @__PURE__ */ new Set(), d = [], u = [], y = [], v = [], E = { hole: 0, holes: 0, cutout: 0 }, C = (a, c, $ = "invalid-source") => {
    throw new Cn(a, c?.start ?? s, e, $);
  }, k = (a, c) => C(h`Unsupported kernelCAD feature “${a}”`, c, "unsupported-feature"), J = (a) => {
    s = a.start, ++o > Ze.steps && C(h("kernelCAD evaluation budget exceeded"), a, "resource-limit");
  };
  new TextEncoder().encode(e).length > Ze.sourceBytes && C(h("kernelCAD source exceeds 64 KiB"));
  const R = e.replace(/^export default /m, "return         ");
  let L;
  try {
    L = Vi(R, { ecmaVersion: 2022, sourceType: "script", allowReturnOutsideFunction: !0, allowAwaitOutsideFunction: !0 });
  } catch (a) {
    return a instanceof RangeError && C(h("kernelCAD syntax nesting limit exceeded"), void 0, "resource-limit"), C(h("Invalid JavaScript syntax; strip TypeScript annotations first"), { start: a.pos ?? 0 });
  }
  {
    const a = [L];
    let c = 0;
    for (; a.length; ) {
      const $ = a.pop();
      ++c > Ze.astNodes && C(h("kernelCAD syntax tree limit exceeded"), $, "resource-limit");
      for (const x of Object.values($))
        for (const m of Array.isArray(x) ? x : [x])
          m && typeof m == "object" && typeof m.type == "string" && a.push(m);
    }
  }
  const Z = (a) => (["__proto__", "prototype", "constructor"].includes(a) && k(a), a), W = () => /* @__PURE__ */ Object.create(null), I = (a) => typeof a == "object" && a !== null && Object.getPrototypeOf(a) === null, O = (a) => (a instanceof ln && k("shape.boundingBox side of a cut, intersected or partially revolved solid whose extreme is not certain"), typeof a == "string" && a.trim() !== "" && Number.isFinite(Number(a)) ? Number(a) : ((typeof a != "number" || !Number.isFinite(a) || Math.abs(a) > 1e9) && C(h("Expected a finite kernelCAD number")), a)), te = (a) => typeof a == "number" && (a === 1 / 0 || a === -1 / 0) ? a : O(a), ce = (a) => typeof a == "number" && Number.isFinite(a) && Math.abs(a) <= Number.MAX_SAFE_INTEGER ? a : O(a), ue = (a) => Array.isArray(a) ? a.map(ue) : a !== null && typeof a == "object" ? Object.assign(W(), Object.fromEntries(Object.entries(a).filter(([c, $]) => Z(c) && $ !== void 0).map(([c, $]) => [c, ue($)]))) : a, z = (a) => ((!Array.isArray(a) || a.length > Ze.arrayItems) && C(h("Expected a bounded kernelCAD array")), a), q = (a, c = 3) => {
    const $ = z(a);
    return $.length !== c && C(h`Expected a kernelCAD vector with ${c} components`), $.map(O);
  }, ee = (a) => (a.length > Ze.arrayItems && C(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), a), Q = (a, c, $, x) => (a.length > Ze.expandedBytes && C(h("kernelCAD expanded source limit exceeded"), void 0, "resource-limit"), new Vt(a, c, $, x)), ae = (a) => (a instanceof Vt || C(h("Expected kernelCAD solid geometry")), a), re = (a, c, $) => {
    if (a === void 0)
      return W();
    if (!I(a))
      return k(`${$} options`);
    for (const x of Object.keys(a))
      c.includes(x) || k(`${$} option ${x}`);
    return a;
  }, g = (a) => {
    if (a === void 0)
      return Ze.defaultSegments;
    const c = Math.round(O(a));
    return (c < 3 || c > 512) && C(h("kernelCAD segment count must be from 3 to 512")), c;
  };
  let p;
  const b = /* @__PURE__ */ Object.create(null), f = new en();
  for (const a of ["Math", "Object", "Number", "String", "Array", "meta", "param", "params", "presets", "assembly", "sheetMetal", "box", "cylinder", "sphere", "torus", "path", "helix", "extrudePolygon", "extrudeRect", "extrudeCircle", "extrudeRoundedRect", "filletPolygon", "prismSide", "prismSideY", "prismFront", "prismPlan", "union", "rib", "sketch", "spurGear", "Promise", "dfmSpec", "setCameraTarget", "setCameraDistance", "setRenderEnvironment", "animationView", "selectEdges", "JSON", "spring"])
    f.values.set(a, new tt(a));
  f.values.set("undefined", void 0), f.values.set("q", new tt("q")), f.values.set("kc", new tt("kc")), f.values.set("Infinity", 1 / 0);
  function w(a, c) {
    Z(c);
    const $ = a.find(c);
    return $ || C(h`Unknown kernelCAD name “${c}”`), $.values.get(c);
  }
  function D(a, c, $) {
    if (Z(c), a instanceof tt) {
      if (a.path === "Math" && c in { PI: 1, E: 1, SQRT2: 1, SQRT1_2: 1 })
        return Math[c];
      if (a.path === "kc" && c === "q")
        return new tt("q");
      if (a.receiver === void 0)
        return new tt(`${a.path}.${c}`);
    }
    if ((typeof a == "number" || typeof a == "string" || typeof a == "boolean") && c === "value")
      return a;
    if (typeof a == "string") {
      if (c === "length")
        return a.length;
      if (/^\d+$/.test(c))
        return a[Number(c)];
      if (["startsWith", "endsWith", "includes", "toUpperCase", "toLowerCase", "slice", "padStart", "split", "replace", "replaceAll", "trim"].includes(c))
        return new tt(`string.${c}`, a);
    }
    if (typeof a == "number" && ["toFixed", "add", "subtract", "multiply", "divide", "negate", "min", "max", "abs", "clamp"].includes(c))
      return new tt(`number.${c}`, a);
    if (a instanceof Qr && c === "test")
      return new tt("pattern.test", a);
    if (a instanceof eo) {
      if (c === "size")
        return a.map.size;
      if (["get", "set", "has", "keys", "values", "entries", "forEach"].includes(c))
        return new tt(`map.${c}`, a);
    }
    if (Array.isArray(a)) {
      if (c === "length")
        return a.length;
      if (["push", "concat", "map", "forEach", "slice", "filter", "reduce", "some", "every", "find", "findIndex", "includes", "indexOf", "splice", "join", "flatMap", "flat", "reverse", "fill", "at", "entries", "unshift", "sort"].includes(c))
        return new tt(`array.${c}`, a);
      if (/^\d+$/.test(c))
        return a[Number(c)];
    }
    if (a instanceof pt)
      return c === "_kind" ? "kc.query" : c === "target" ? a.target : c === "lenient" ? a.lenient || void 0 : c === "ast" ? ue(a.ast) : ["and", "or", "minus", "asLenient", "nth", "toString", "toJSON"].includes(c) ? new tt(`Query.${c}`, a) : k(`query ${c}`, $);
    if (a instanceof Vt && c === "id") {
      let m = v.indexOf(a.source);
      return m < 0 && (m = v.push(a.source) - 1), `shape-${m + 1}`;
    }
    const x = a instanceof Vt ? "Shape" : a instanceof Ge ? "Sketch" : a instanceof to ? "PathBuilder" : a instanceof zn ? "Assembly" : void 0;
    return x ? new tt(`${x}.${c}`, a) : I(a) ? a[c] : a == null ? C(h`Cannot read “${c}” of nothing`, $) : k(`property ${c}`, $);
  }
  function F(a, c) {
    const $ = a.computed ? K(a.property, c) : a.property.name;
    return typeof $ != "string" && typeof $ != "number" && k("computed property", a), Z(String($));
  }
  function X(a, c, $, x = !1) {
    if (a.type === "Identifier") {
      Z(a.name), $.values.set(a.name, c), x && $.constants.add(a.name);
      return;
    }
    if (a.type === "AssignmentPattern") {
      X(a.left, c === void 0 ? K(a.right, $) : c, $, x);
      return;
    }
    if (a.type === "ObjectPattern") {
      for (const m of a.properties)
        (m.type !== "Property" || m.computed) && k("destructuring", m), X(m.value, D(c, String(m.key.name ?? m.key.value)), $, x);
      return;
    }
    if (a.type === "ArrayPattern") {
      const m = z(c);
      a.elements.forEach((A, S) => {
        A && (A.type === "RestElement" ? X(A.argument, m.slice(S), $, x) : X(A, m[S], $, x));
      });
      return;
    }
    k(a.type, a);
  }
  function Y(a, c, $) {
    if (a.type === "Identifier") {
      const x = $.find(Z(a.name));
      x || C(h`Unknown kernelCAD name “${a.name}”`, a), x.constants.has(a.name) && k("const reassignment", a), x.values.set(a.name, c);
      return;
    }
    if (a.type === "MemberExpression") {
      const x = K(a.object, $), m = F(a, $);
      if (I(x)) {
        x[m] = c;
        return;
      }
      if (Array.isArray(x) && /^\d+$/.test(m) && Number(m) < Ze.arrayItems) {
        x[Number(m)] = c;
        return;
      }
    }
    k("assignment target", a);
  }
  function se(a, c, $) {
    if (a === "===")
      return c === $;
    if (a === "!==")
      return c !== $;
    if (a === "==")
      return c == $;
    if (a === "!=")
      return c != $;
    if (a === "+" && (typeof c == "string" || typeof $ == "string"))
      return String(c) + String($);
    const x = ["<", "<=", ">", ">="].includes(a), m = x ? te(c) : ce(c), A = x ? te($) : ce($);
    switch (a) {
      case "+":
        return m + A;
      case "-":
        return m - A;
      case "*":
        return m * A;
      case "/":
        return m / A;
      case "%":
        return m % A;
      case "**":
        return m ** A;
      case "<":
        return m < A;
      case "<=":
        return m <= A;
      case ">":
        return m > A;
      case ">=":
        return m >= A;
    }
    return k(a);
  }
  function K(a, c) {
    switch (J(a), a.type) {
      case "Literal":
        if (a.value === null || ["boolean", "string", "number"].includes(typeof a.value))
          return a.value;
        if (a.regex) {
          const { pattern: $, flags: x } = a.regex;
          return ($.length > 1024 || !/^[gimsu]*$/.test(x)) && k("regular expression", a), new Qr(new RegExp($, x.replace("g", "")));
        }
        return k("literal", a);
      case "TemplateLiteral":
        return a.quasis.map(($, x) => $.value.cooked + (x < a.expressions.length ? String(K(a.expressions[x], c)) : "")).join("");
      case "Identifier":
        return w(c, a.name);
      case "ArrayExpression": {
        const $ = [];
        for (const x of a.elements)
          x || k("array holes", a), x.type === "SpreadElement" ? $.push(...z(K(x.argument, c))) : $.push(K(x, c)), ee($);
        return $;
      }
      case "ObjectExpression": {
        const $ = W();
        for (const x of a.properties) {
          if (x.type === "SpreadElement") {
            const A = K(x.argument, c);
            if (!I(A))
              return k("object spread", x);
            for (const [S, M] of Object.entries(A))
              $[Z(S)] = M;
            continue;
          }
          (x.type !== "Property" || x.kind !== "init" || x.method) && k("object property", x);
          const m = x.computed ? String(K(x.key, c)) : String(x.key.name ?? x.key.value);
          $[Z(m)] = K(x.value, c);
        }
        return $;
      }
      case "MemberExpression": {
        const $ = K(a.object, c);
        return a.optional && $ == null ? void 0 : D($, F(a, c), a);
      }
      case "ChainExpression":
        return K(a.expression, c);
      case "ArrowFunctionExpression":
      case "FunctionExpression":
        return a.generator && k("generator", a), new Jn(a, c);
      case "CallExpression": {
        const $ = K(a.callee, c);
        if (a.optional && $ == null)
          return;
        const x = [];
        for (const m of a.arguments)
          m.type === "SpreadElement" ? x.push(...z(K(m.argument, c))) : x.push(K(m, c)), ee(x);
        return s = a.start, nt($, x);
      }
      case "NewExpression": {
        if (a.callee.type === "Identifier" && a.callee.name === "Array") {
          const x = a.arguments.map((m) => K(m, c));
          return nt(new tt("Array"), x);
        }
        if (a.callee.type !== "Identifier" || a.callee.name !== "Map")
          return k("new", a);
        const $ = new eo();
        if (a.arguments[0])
          for (const x of z(K(a.arguments[0], c))) {
            const [m, A] = z(x);
            typeof m != "string" && typeof m != "number" && k("Map key", a), $.map.set(m, A);
          }
        return $;
      }
      case "BinaryExpression":
        if (a.operator === "in") {
          const $ = K(a.left, c), x = K(a.right, c);
          return (typeof $ == "string" || typeof $ == "number") && I(x) ? Object.hasOwn(x, Z(String($))) : typeof $ == "number" && Array.isArray(x) ? Number.isInteger($) && $ >= 0 && $ < x.length : k("in", a);
        }
        return a.operator === "instanceof" ? k(a.operator, a) : se(a.operator, K(a.left, c), K(a.right, c));
      case "LogicalExpression": {
        const $ = K(a.left, c);
        return a.operator === "&&" ? $ && K(a.right, c) : a.operator === "||" ? $ || K(a.right, c) : $ ?? K(a.right, c);
      }
      case "ConditionalExpression":
        return K(K(a.test, c) ? a.consequent : a.alternate, c);
      case "UnaryExpression": {
        const $ = K(a.argument, c);
        return a.operator === "!" ? !$ : a.operator === "void" ? void 0 : a.operator === "-" ? -O($) : a.operator === "+" ? O($) : a.operator === "typeof" ? $ instanceof Jn || $ instanceof tt ? "function" : $ === null ? "object" : typeof $ : k(a.operator, a);
      }
      case "AssignmentExpression": {
        if (["&&=", "||=", "??="].includes(a.operator))
          return k(a.operator, a);
        const $ = a.operator === "=" ? K(a.right, c) : se(a.operator.slice(0, -1), K(a.left, c), K(a.right, c));
        return Y(a.left, $, c), $;
      }
      case "UpdateExpression": {
        const $ = O(K(a.argument, c)), x = $ + (a.operator === "++" ? 1 : -1);
        return Y(a.argument, x, c), a.prefix ? x : $;
      }
      case "AwaitExpression":
        return K(a.argument, c);
      // every value is already evaluated; await is the identity
      case "SequenceExpression": {
        let $;
        for (const x of a.expressions)
          $ = K(x, c);
        return $;
      }
      default:
        return k(a.type, a);
    }
  }
  function ke(a, c) {
    for (const $ of a)
      $.type === "FunctionDeclaration" && ($.generator && k("generator", $), c.values.set(Z($.id.name), new Jn($, c)));
    for (const $ of a) {
      const x = H($, c);
      if (x)
        return x;
    }
  }
  function pe(a, c) {
    const $ = H(a, c);
    if ($ !== "continue")
      return $;
  }
  function H(a, c) {
    switch (J(a), a.type) {
      case "VariableDeclaration":
        for (const $ of a.declarations)
          X($.id, $.init ? K($.init, c) : void 0, c, a.kind === "const");
        return;
      case "FunctionDeclaration":
        return;
      case "ExpressionStatement":
        i = K(a.expression, c);
        return;
      case "ReturnStatement":
        return new no(a.argument ? K(a.argument, c) : void 0);
      case "BlockStatement":
        return ke(a.body, new en(c));
      case "EmptyStatement":
        return;
      case "BreakStatement":
        return a.label && k("labelled break", a), "break";
      case "ContinueStatement":
        return a.label && k("labelled continue", a), "continue";
      case "IfStatement":
        return K(a.test, c) ? H(a.consequent, c) : a.alternate ? H(a.alternate, c) : void 0;
      case "ForStatement": {
        const $ = new en(c);
        a.init && (a.init.type === "VariableDeclaration" ? H(a.init, $) : K(a.init, $));
        const x = a.init?.type === "VariableDeclaration" && a.init.kind === "let", m = (M) => {
          if (!x)
            return M;
          const P = new en(c);
          for (const [T, U] of M.values)
            P.values.set(T, U);
          return P;
        };
        let A = m($), S = 0;
        for (; !a.test || K(a.test, A); ) {
          ++S > Ze.loopIterations && C(h("kernelCAD loop limit exceeded"), a, "resource-limit");
          const M = pe(a.body, A);
          if (M === "break")
            break;
          if (M)
            return M;
          A = m(A), a.update && K(a.update, A);
        }
        return;
      }
      case "ForOfStatement": {
        const $ = K(a.right, c), x = typeof $ == "string" ? [...$] : z($);
        x.length > Ze.loopIterations && C(h("kernelCAD loop limit exceeded"), a, "resource-limit");
        for (const m of x) {
          const A = new en(c);
          a.left.type !== "VariableDeclaration" && k("for-of target", a), X(a.left.declarations[0].id, m, A, a.left.kind === "const");
          const S = pe(a.body, A);
          if (S === "break")
            break;
          if (S)
            return S;
        }
        return;
      }
      case "WhileStatement": {
        let $ = 0;
        for (; K(a.test, c); ) {
          ++$ > Ze.loopIterations && C(h("kernelCAD loop limit exceeded"), a, "resource-limit");
          const x = pe(a.body, new en(c));
          if (x === "break")
            break;
          if (x)
            return x;
        }
        return;
      }
      case "ThrowStatement":
        return C(h("kernelCAD source threw an error"), a);
      case "SwitchStatement": {
        const $ = K(a.discriminant, c), x = new en(c);
        let m = !1;
        for (const A of a.cases) {
          if (m || (m = A.test === null ? !1 : K(A.test, x) === $), !m)
            continue;
          const S = ke(A.consequent, x);
          if (S === "break")
            return;
          if (S)
            return S;
        }
        if (!m) {
          const A = a.cases.findIndex((S) => S.test === null);
          if (A >= 0)
            for (const S of a.cases.slice(A)) {
              const M = ke(S.consequent, x);
              if (M === "break")
                return;
              if (M)
                return M;
            }
        }
        return;
      }
      default:
        return k(a.type, a);
    }
  }
  const ne = (a) => O(a);
  function me(a, c, $, x) {
    Math.hypot(...c) < 1e-12 && C(h("Transform axis must be nonzero"));
    let m = `axisRotate(${Xe(c)}, ${ye($)}, ${a.source})`;
    if (x !== void 0) {
      const A = q(x);
      m = `move(${Xe(A)}, axisRotate(${Xe(c)}, ${ye($)}, move(${Xe(A.map((S) => -S))}, ${a.source})))`;
    }
    return Q(m, a.color);
  }
  function Ve(a, c, $) {
    const [x, m] = a, [A, S] = $, [M, P] = c, T = 2 * (x * (S - P) + A * (P - m) + M * (m - S));
    if (Math.abs(T) < 1e-12)
      return [c];
    const U = ((x * x + m * m) * (S - P) + (A * A + S * S) * (P - m) + (M * M + P * P) * (m - S)) / T, V = ((x * x + m * m) * (M - A) + (A * A + S * S) * (x - M) + (M * M + P * P) * (A - x)) / T, G = Math.hypot(x - U, m - V), he = (Pe, _e) => Math.atan2(_e - V, Pe - U), be = he(x, m), oe = (Pe) => {
      for (; Pe < 0; )
        Pe += 2 * Math.PI;
      for (; Pe >= 2 * Math.PI; )
        Pe -= 2 * Math.PI;
      return Pe;
    }, ge = oe(he(A, S) - be), Ie = oe(he(M, P) - be), Se = ge <= Ie ? Ie : Ie - 2 * Math.PI, Ae = Math.max(2, Math.ceil(Ze.arcSegments * Math.abs(Se) / Math.PI));
    return Array.from({ length: Ae }, (Pe, _e) => _e === Ae - 1 ? c : [U + G * Math.cos(be + Se * (_e + 1) / Ae), V + G * Math.sin(be + Se * (_e + 1) / Ae)]);
  }
  const ut = (a) => `polygonGenerated2d(pointConcat(${Array.from({ length: Math.ceil(a.length / 256) }, (c, $) => `pointConcat(${a.slice($ * 256, $ * 256 + 256).map((x) => `point(${ye(x[0])}, ${ye(x[1])})`).join(", ")})`).join(", ")}))`;
  function N(a) {
    if (a.length > 1024)
      return [a];
    let c = 0;
    for (const M of a)
      c = Math.max(c, Math.abs(M[0]), Math.abs(M[1]));
    const $ = 1e-9 * Math.max(1, c), x = a.slice();
    for (let M = 0, P = !0; P && M < 64; M++) {
      P = !1;
      for (let T = 0; T < x.length && !P; T++)
        for (let U = 0; U < x.length && !P; U++) {
          const V = x[U], G = x[(U + 1) % x.length];
          if (T === U || T === (U + 1) % x.length)
            continue;
          const he = G[0] - V[0], be = G[1] - V[1], oe = he * he + be * be;
          if (oe < $ * $)
            continue;
          const ge = ((x[T][0] - V[0]) * he + (x[T][1] - V[1]) * be) / oe;
          ge <= 1e-9 || ge >= 1 - 1e-9 || Math.hypot(V[0] + ge * he - x[T][0], V[1] + ge * be - x[T][1]) < $ && (x.splice(U + 1, 0, [...x[T]]), P = !0);
        }
    }
    const m = (M) => M.reduce((P, T, U) => {
      const V = M[(U + 1) % M.length];
      return P + T[0] * V[1] - V[0] * T[1];
    }, 0) / 2, A = (M, P) => {
      const T = M.filter((U, V) => Math.hypot(U[0] - M[(V + 1) % M.length][0], U[1] - M[(V + 1) % M.length][1]) >= $);
      if (T.length < 3 || Math.abs(m(T)) < $)
        return [];
      if (P < 64) {
        for (let U = 0; U < T.length; U++)
          for (let V = U + 2; V < T.length; V++)
            if (!(U === 0 && V === T.length - 1) && Math.hypot(T[U][0] - T[V][0], T[U][1] - T[V][1]) < $)
              return [...A(T.slice(U, V), P + 1), ...A([...T.slice(V), ...T.slice(0, U)], P + 1)];
      }
      return [T];
    }, S = A(x, 0);
    return S.length ? S : [a];
  }
  const j = (a) => {
    if (a.expression)
      return a.expression;
    if (!a.circle && a.contours.length === 1) {
      const c = N(a.contours[0]);
      if (c.length > 1 || c[0] !== a.contours[0] && c[0].length !== a.contours[0].length)
        return B(new Ge(c));
    }
    return B(a);
  }, B = (a) => a.circle ? `move2d(${ye(a.circle.cx)}, ${ye(a.circle.cy)}, circle2d(${ye(a.circle.r)}))` : a.contours.length === 1 && a.contours[0].length > 256 ? ut(a.contours[0]) : a.contours.length === 1 ? `polygon2d(${JSON.stringify(a.contours[0].map((c) => c.map(($) => Number(ye($)))))})` : `polygon2d(${JSON.stringify(a.contours.flat().map((c) => c.map(($) => Number(ye($)))))}, ${JSON.stringify(a.contours.reduce((c, $) => {
    const x = c.flat().length;
    return c.push($.map((m, A) => x + A)), c;
  }, []))})`;
  function we(a, c, $) {
    if (a.length < 3 || c === 0)
      return a;
    const x = [];
    for (let m = 0; m < a.length; m++) {
      const A = a[(m + a.length - 1) % a.length], S = a[m], M = a[(m + 1) % a.length], P = [A[0] - S[0], A[1] - S[1]], T = [M[0] - S[0], M[1] - S[1]], U = Math.hypot(...P), V = Math.hypot(...T);
      if (U < 1e-12 || V < 1e-12) {
        x.push(S);
        continue;
      }
      const G = [P[0] / U, P[1] / U], he = [T[0] / V, T[1] / V], be = Math.max(-1, Math.min(1, G[0] * he[0] + G[1] * he[1])), oe = Math.acos(be);
      if (oe < 1e-6 || Math.PI - oe < 1e-6) {
        x.push(S);
        continue;
      }
      let ge = c / Math.tan(oe / 2);
      ge = Math.min(ge, U / 2, V / 2);
      const Ie = ge * Math.tan(oe / 2), Se = [S[0] + G[0] * ge, S[1] + G[1] * ge], Ae = [S[0] + he[0] * ge, S[1] + he[1] * ge], Pe = [G[0] + he[0], G[1] + he[1]], _e = Math.hypot(...Pe), ze = Ie / Math.sin(oe / 2), Be = [S[0] + Pe[0] / _e * ze, S[1] + Pe[1] / _e * ze], ve = Math.atan2(Se[1] - Be[1], Se[0] - Be[0]);
      let xe = Math.atan2(Ae[1] - Be[1], Ae[0] - Be[0]) - ve;
      for (; xe > Math.PI; )
        xe -= 2 * Math.PI;
      for (; xe < -Math.PI; )
        xe += 2 * Math.PI;
      for (let Oe = 0; Oe <= $; Oe++)
        x.push([Be[0] + Ie * Math.cos(ve + xe * Oe / $), Be[1] + Ie * Math.sin(ve + xe * Oe / $)]);
    }
    return x.length > Ze.arrayItems && C(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), x;
  }
  const _ = /* @__PURE__ */ new WeakMap(), fe = /* @__PURE__ */ new WeakMap(), le = (a) => a.reduce((c, $, x) => {
    const m = a[(x + 1) % a.length];
    return c + $[0] * m[1] - m[0] * $[1];
  }, 0);
  function ie(a, c, $ = 6) {
    const x = le(a) < 0 ? a.slice().reverse() : a, m = x.length;
    x.some((T) => c.radius + T[0] <= 0) && C(h("kernelCAD helix sweep profile crosses the helix axis"));
    const A = Math.max(2, Math.ceil(c.turns * 24)), S = Math.max(1, Math.min(Math.floor((512 - 2 * m) / (2 * m)), Math.floor((512 - m) / m) - 1)), M = (T) => {
      const U = 2 * Math.PI * c.turns * T / A, V = c.start + U, G = Math.cos(V), he = Math.sin(V), be = c.pitch * U / (2 * Math.PI);
      return x.map(([oe, ge]) => [(c.radius + oe) * G, (c.radius + oe) * he, ge + be]);
    }, P = [];
    for (let T = 0; T < A; T += S) {
      const U = Math.min(A, T + S), V = [], G = [];
      for (let oe = T; oe <= U; oe++)
        V.push(...M(oe));
      for (let oe = 0; oe < U - T; oe++)
        for (let ge = 0; ge < m; ge++) {
          const Ie = (ge + 1) % m, Se = oe * m + ge, Ae = oe * m + Ie, Pe = (oe + 1) * m + Ie, _e = (oe + 1) * m + ge;
          G.push([Se, Ae, Pe], [Se, Pe, _e]);
        }
      const he = (U - T) * m;
      G.push(Array.from({ length: m }, (oe, ge) => m - 1 - ge), Array.from({ length: m }, (oe, ge) => he + ge));
      let be = 0;
      for (const oe of G)
        for (let ge = 1; ge + 1 < oe.length; ge++) {
          const [Ie, Se, Ae] = [V[oe[0]], V[oe[ge]], V[oe[ge + 1]]];
          be += Ie[0] * (Se[1] * Ae[2] - Se[2] * Ae[1]) - Ie[1] * (Se[0] * Ae[2] - Se[2] * Ae[0]) + Ie[2] * (Se[0] * Ae[1] - Se[1] * Ae[0]);
        }
      if (be < 0)
        for (const oe of G)
          oe.reverse();
      P.push(`polyhedron(${JSON.stringify(V.map((oe) => oe.map((ge) => $ === 6 ? Number(ye(ge)) : Number(ge.toFixed($)) + 0)))}, ${JSON.stringify(G)})`);
    }
    return P.length === 1 ? P[0] : `union(${P.join(", ")})`;
  }
  function de(a, c) {
    const $ = 2 * Math.PI, x = (M) => (M % $ + $) % $, m = a.map((M, P) => {
      const T = si(M), U = le(M) > 0, V = (oe) => x(Math.atan2(oe[1] - T[1], oe[0] - T[0])), G = U ? M : M.slice().reverse(), he = new Set(U ? c[P] : c[P].map((oe) => M.length - 1 - oe)), be = G.map(V);
      return { points: G, corners: he, angles: be, seen: G.every((oe, ge) => {
        const Ie = x(be[(ge + 1) % G.length] - be[ge]);
        return Ie > 1e-9 && Ie < Math.PI;
      }) };
    });
    if (m.some((M) => !M.seen))
      return;
    const A = [];
    for (const M of m)
      for (const P of M.corners)
        A.some((T) => Math.abs(x(T - M.angles[P] + Math.PI) - Math.PI) < 1e-6) || A.push(M.angles[P]);
    if (A.sort((M, P) => M - P), A.length < 3 || A.length > 256)
      return;
    const S = m.map(({ points: M, corners: P, angles: T }) => {
      const U = [], V = [], G = [];
      A.forEach((be, oe) => {
        const ge = x(A[(oe + 1) % A.length] - be) || $;
        V.push(U.length);
        const Ie = T.findIndex((Se) => Math.abs(x(Se - be + Math.PI) - Math.PI) < 1e-6);
        if (Ie >= 0)
          U.push(M[Ie]), G.push(Ie);
        else {
          const Se = T.findIndex((Oe, De) => x(be - Oe) < x(T[(De + 1) % T.length] - Oe)), Ae = M[Se], Pe = M[(Se + 1) % M.length], _e = [-Math.sin(be), Math.cos(be)], ze = si(M), Be = (Ae[0] - ze[0]) * _e[0] + (Ae[1] - ze[1]) * _e[1], ve = (Pe[0] - ze[0]) * _e[0] + (Pe[1] - ze[1]) * _e[1], xe = Be / (Be - ve);
          U.push(Ae.map((Oe, De) => Oe + (Pe[De] - Oe) * xe)), G.push(Se + xe);
        }
        T.map((Se, Ae) => ({ i: Ae, d: x(Se - be) })).filter((Se) => Se.d > 1e-6 && Se.d < ge - 1e-6 && !P.has(Se.i)).sort((Se, Ae) => Se.d - Ae.d).forEach((Se) => {
          U.push(M[Se.i]), G.push(Se.i);
        });
      });
      const he = M.length;
      return { ring: U, marks: V, at: G.map((be) => be % he) };
    });
    return { rings: S.map((M) => M.ring), starts: S.map((M) => M.marks), at: S.map((M) => M.at) };
  }
  function Ce(a, c, $, x) {
    const m = c.map((T, U) => T.map((V) => [a[U][V][0], a[U][V][1], a[U][V][2]])), A = !$ && m[0].length > 2 ? ya(m) : m, S = m[0].length, M = a.map((T, U) => {
      const V = A[U].map((he) => m[U].indexOf(he)), G = (V[1] - V[0] + S) % S === 1;
      return V.map((he, be) => {
        const oe = c[U][G ? he : V[(be + 1) % S]], ge = c[U][G ? (he + 1) % S : he], Ie = (ge - oe + T.length) % T.length || T.length, Se = Array.from({ length: Ie + 1 }, (Ae, Pe) => {
          const _e = (oe + Pe) % T.length;
          return { p: T[_e], f: Pe / Ie, w: $?.[U][_e] };
        });
        if ($ && Ie > 1) {
          const Ae = x[U], Pe = Se[0].w, _e = (Be) => ((Be - Pe) % Ae + Ae) % Ae || 0, ze = _e(Se[Ie].w) || Ae;
          for (const Be of Se.slice(1, -1))
            Be.f = _e(Be.w) / ze;
        }
        return G ? Se : Se.reverse().map((Ae) => ({ ...Ae, f: 1 - Ae.f }));
      });
    }), P = (T, U) => {
      let V = 0;
      for (; V < T.length - 2 && T[V + 1].f <= U + 1e-12; )
        V++;
      const G = (U - T[V].f) / (T[V + 1].f - T[V].f);
      return G < 1e-9 ? T[V].p : T[V].p.map((he, be) => he + (T[V + 1].p[be] - he) * G);
    };
    return M.map((T) => T.flatMap((U, V) => {
      const G = Math.max(...M.map((he) => he[V].length - 1));
      return Array.from({ length: G }, (he, be) => P(U, be / G));
    }));
  }
  function Ee(a, c, $) {
    const x = oi(a, "closest");
    if (!x)
      return k("loft sections that the polar rule cannot match");
    const m = [], A = [], S = (V) => m.push([...V]) - 1, M = x.map((V) => V.map(S)), P = M[0].length;
    for (let V = 0; V + 1 < x.length; V++)
      for (let G = 0; G < P; G++) {
        const he = (G + 1) % P, be = M[V][G], oe = M[V][he], ge = M[V + 1][he], Ie = M[V + 1][G];
        if (rl(m[be], m[oe], m[ge], m[Ie])) {
          const Se = S([0, 1, 2].map((Ae) => (m[be][Ae] + m[oe][Ae] + m[ge][Ae] + m[Ie][Ae]) / 4));
          A.push([be, oe, Se], [oe, ge, Se], [ge, Ie, Se], [Ie, be, Se]);
        } else
          A.push([be, oe, ge], [be, ge, Ie]);
      }
    const T = (V, G, he) => {
      const be = S(G ?? [0, 1, 2].map((oe) => V.reduce((ge, Ie) => ge + m[Ie][oe], 0) / V.length));
      for (let oe = 0; oe < P; oe++) {
        const ge = [V[oe], V[(oe + 1) % P], be];
        A.push(he ? ge.reverse() : ge);
      }
    };
    if (T(M[0], c, !0), T(M.at(-1), $, !1), m.length > 512 || A.length > 512)
      return k("loft over the CAD Script polyhedron limits");
    let U = 0;
    for (const [V, G, he] of A) {
      const [be, oe, ge] = [m[V], m[G], m[he]];
      U += be[0] * (oe[1] * ge[2] - oe[2] * ge[1]) - be[1] * (oe[0] * ge[2] - oe[2] * ge[0]) + be[2] * (oe[0] * ge[1] - oe[1] * ge[0]);
    }
    if (U < 0)
      for (const V of A)
        V.reverse();
    return `polyhedron(${JSON.stringify(m.map((V) => V.map((G) => Number(ye(G)))))}, ${JSON.stringify(A)})`;
  }
  function Ne(a, c, $) {
    const x = () => k("sweep along a rail other than an exact helix");
    if ($.section !== void 0 || $.spine !== void 0 && $.spine !== "polyline" && $.spine !== "smooth" || $.transitionMode !== void 0 && $.transitionMode !== "right" && $.transitionMode !== "round" || !Array.isArray(c))
      return x();
    const m = ($e, je, Ye = 1) => $e.map((Ke, qe) => Ke + je[qe] * Ye), A = ($e, je) => $e.reduce((Ye, Ke, qe) => Ye + Ke * je[qe], 0), S = ($e) => Math.hypot(...$e), M = ($e) => $e.map((je) => je / S($e)), P = ($e, je) => [$e[1] * je[2] - $e[2] * je[1], $e[2] * je[0] - $e[0] * je[2], $e[0] * je[1] - $e[1] * je[0]], T = c.map(($e) => q($e)), U = O($.bendRadius ?? 0);
    if (T.length < 2 || T.length > 256)
      return x();
    if ($.spine === "smooth" && T.length > 2)
      return k("sweep along a smooth rail");
    if (S(T[0]) > 1e-9)
      return k("sweep along a rail that does not start at the origin");
    const V = T.slice(1).map(($e, je) => m($e, T[je], -1));
    V.some(($e) => S($e) < 1e-9) && C(h("A kernelCAD rail needs distinct points"));
    const G = V.map(M), he = !a.circle && !a.expression && a.contours.length === 1 && _.has(a.contours[0]) ? a.contours[0] : void 0, be = he ? Math.hypot(he[0][0], he[0][1]) : 0, ge = !!he && be > 0 && he.every(($e, je) => {
      const Ye = he[(je + 1) % he.length], Ke = Math.abs($e[0] * Ye[1] - $e[1] * Ye[0]) / be ** 2;
      return Math.abs(Math.hypot($e[0], $e[1]) - be) < 1e-9 * be && Ke < Math.sin(Math.PI / 12) && $e[0] * Ye[0] + $e[1] * Ye[1] > 0;
    }) ? be : a.circle && Math.hypot(a.circle.cx, a.circle.cy) < 1e-9 ? a.circle.r : void 0, Ie = Math.abs(G[0][2]) > 1 - 1e-12, Se = ($e) => Math.max(96, Math.min(256, Math.ceil(12 * Math.PI / $e))), Ae = 0.2, Pe = ($e, je, Ye) => {
      const Ke = A(je, Ye), qe = P(je, Ye), it = S(qe);
      if (it < 1e-12)
        return $e;
      const kt = qe.map((Dt) => Dt / it);
      return m(m($e.map((Dt) => Dt * Ke), P(kt, $e), it), kt, A(kt, $e) * (1 - Ke));
    };
    let _e = [0, 0];
    if (ge === void 0 && !a.ring && !Ie) {
      if (a.expression || a.contours.length !== 1)
        return k("sweep of a profile with holes to the side");
      const $e = a.contours[0], je = _.get($e)?.map((Ye) => $e[Ye]) ?? $e;
      _e = a.circle ? [a.circle.cx, a.circle.cy] : [0, 1].map((Ye) => je.reduce((Ke, qe) => Ke + qe[Ye], 0) / je.length);
    }
    const ze = G[0].map(($e) => -$e), Be = ($e) => Ie ? $e : Pe($e, [0, 0, 1], ze);
    let ve = Be([1, 0, 0]), xe = Be([0, 1, 0]), Oe = m([_e[0], _e[1], 0], Be([-_e[0], -_e[1], 0]));
    const De = A(Oe, G[0]);
    Oe = m(Oe, G[0], -De);
    const Fe = a.contours[0]?.length && !a.expression ? a.contours.flat() : void 0, et = ($e) => m(m(Oe, ve, $e[0]), xe, $e[1]), xt = ge ?? a.ring?.outer ?? (Fe ? Math.max(...Fe.map(($e) => S(et($e)))) : void 0), Lt = ($e, je, Ye, Ke, qe) => `affine([${[0, 1, 2].flatMap((it) => [je[it], Ye[it], Ke[it], $e[it]]).map((it) => Vn(Math.abs(it) < 1e-15 ? 0 : it)).join(", ")}], ${qe})`, os = ($e) => {
      const je = M(P($e, Math.abs($e[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
      return [je, P($e, je)];
    }, Nn = V.map(($e, je) => [je ? 0 : De, S($e) + (je === V.length - 1 ? De : 0)]), zr = V.map(() => 0), Hn = V.map(() => []), Qt = [], Qn = [], an = 4 * ((xt ?? 0) + Math.abs(De) + V.reduce(($e, je) => $e + S(je), 0)), er = ge === void 0 ? j(a) : `circle2d(${ye(ge)}, ${Ze.defaultSegments})`;
    Qn.push({ x: ve, y: xe, at: Oe });
    for (let $e = 1; $e < V.length; $e++) {
      const je = G[$e - 1], Ye = G[$e], Ke = Math.acos(Math.max(-1, Math.min(1, A(je, Ye)))), qe = Qn[$e - 1];
      if (Qn.push({ x: Pe(qe.x, je, Ye), y: Pe(qe.y, je, Ye), at: Pe(qe.at, je, Ye) }), Ke < 1e-9)
        continue;
      if (Math.PI - Ke < 0.02)
        return k("sweep rail that turns back on itself");
      if (xt === void 0)
        return k("sweep of a combined profile round a corner");
      const it = M(m(Ye, je, -A(je, Ye))), kt = it.map((at) => -at), Dt = P(kt, je), Pn = (at) => `affine2d(${[A(qe.x, kt), A(qe.y, kt), at + A(qe.at, kt), A(qe.x, Dt), A(qe.y, Dt), A(qe.at, Dt)].map((_t) => Vn(Math.abs(_t) < 1e-15 ? 0 : _t)).join(", ")}, ${er})`, xn = ge !== void 0;
      if (U > 0 && Ke >= 0.08) {
        U <= (xn ? ge : Fe ? Math.max(...Fe.map((_t) => A(m(m(qe.at, qe.x, _t[0]), qe.y, _t[1]), it))) : xt) && C(h("The kernelCAD bend radius must be larger than the pipe"));
        const at = U * Math.tan(Ke / 2);
        zr[$e - 1] += at, zr[$e] += at, Nn[$e - 1][1] -= at, Nn[$e][0] += at, Qt.push(Lt(m(m(T[$e], je, -at), it, U), kt, je, Dt, `revolve(${xn ? `move2d(${ye(U)}, 0, ${er})` : Pn(U)}, ${ye(Ke * 180 / Math.PI)}, ${Se(Ke)})`));
      } else if ($.transitionMode === "round" && Ke >= Ae) {
        if (!Fe && ge === void 0 && !a.ring)
          return x();
        (xn || !Fe || Fe.some((at) => A(m(m(qe.at, qe.x, at[0]), qe.y, at[1]), kt) > 1e-9)) && Qt.push(Lt(T[$e], kt, je, Dt, `revolve(intersect2d(${xn ? er : Pn(0)}, move2d(${ye(an / 2)}, 0, rectangle2d(${ye(an)}, ${ye(2 * an)}, true))), ${ye(Ke * 180 / Math.PI)}, ${Se(Ke)})`));
      } else {
        const at = M(m(je, Ye)), _t = xt * Math.tan(Ke / 2) + xt / 10, tr = (Rn) => {
          const [za, Ja] = os(Rn);
          return Lt(m(T[$e], Rn, an / 2), za, Ja, Rn, `box(${ye(an)}, ${ye(an)}, ${ye(an)})`);
        };
        Nn[$e - 1][1] += _t, Nn[$e][0] -= _t, Hn[$e - 1].push(tr(at)), Hn[$e].push(tr(at.map((Rn) => -Rn)));
      }
    }
    return V.some(($e, je) => zr[je] > S($e) + 1e-9) && C(h("A leg of the kernelCAD rail is too short for its bends")), V.forEach(($e, je) => {
      const [Ye, Ke] = Nn[je], qe = Ke - Ye;
      if (qe < 1e-9)
        return;
      const { x: it, y: kt, at: Dt } = Qn[je], Pn = P(it, kt), xn = A(Pn, G[je]) > 0, at = ge !== void 0 ? (() => {
        const [_t, tr] = os(G[je]);
        return Lt(m(T[je], G[je], (Ye + Ke) / 2), _t, tr, G[je], `cylinder(${ye(ge)}, ${ye(qe)})`);
      })() : Lt(m(m(T[je], Dt), G[je], xn ? Ye : Ke), it, kt, Pn, `extrudeProfile(${ye(qe)}, ${er})`);
      Qt.push(Hn[je].length ? `subtract(${at}, ${Hn[je].join(", ")})` : at);
    }), Q(Qt.length === 1 ? Qt[0] : `union(${Qt.join(", ")})`, void 0, Qt.length === 1 ? void 0 : { kind: "union", items: Qt });
  }
  const Le = { xy: [0, 0, 1], xz: [0, 1, 0], yz: [1, 0, 0] };
  function He(a, c) {
    if (typeof a == "string" && Le[a])
      return { normal: Le[a], origin: [0, 0, 0] };
    if (I(a) && typeof a.plane == "string" && Le[a.plane] && Object.keys(a).every(($) => $ === "plane" || $ === "offset")) {
      const $ = Le[a.plane], x = O(a.offset ?? 0);
      return { normal: $, origin: $.map((m) => m * x) };
    }
    if (c === "mirror" && I(a) && a.normal !== void 0 && Object.keys(a).every(($) => $ === "normal" || $ === "origin")) {
      const $ = q(a.normal);
      return Math.hypot(...$) < 1e-12 && C(h("Transform axis must be nonzero")), { normal: $, origin: q(a.origin) };
    }
    return k(`${c} plane`);
  }
  const ot = (a, { normal: c, origin: $ }) => $.every((x) => x === 0) ? `mirror(${Xe(c)}, ${a.source})` : `move(${Xe($)}, mirror(${Xe(c)}, move(${Xe($.map((x) => -x))}, ${a.source})))`, gt = (a, c, $, x) => a.expression ? new Ge([], void 0, $(a.expression)) : new Ge(a.contours.map((m) => {
    const A = m.map(c), S = _.get(m);
    return S && _.set(A, S), A;
  }), a.circle && x?.(a.circle));
  function ht(a, c, $, x) {
    const m = re($, x === "extrude" ? ["twistAngle", "taperDeg", "symmetric", "faceLabels"] : ["twistAngle", "faceLabels"], x), A = O(m.twistAngle ?? 0), S = O(m.taperDeg ?? 0), M = m.symmetric === !0;
    if (c <= 0 && C(h("Expected a positive kernelCAD extrusion depth")), (A !== 0 || M) && S !== 0 || A !== 0 && M)
      return k(`${x} with two of twistAngle, taperDeg and symmetric`);
    let P;
    if (S !== 0) {
      Math.abs(S) >= 90 && C(h("Expected a kernelCAD taper between -90 and 90 degrees"));
      const U = c * Math.tan(S * Math.PI / 180);
      if (a.circle) {
        const V = a.circle.r - U;
        V <= 0 && C(h("The kernelCAD taper closes the profile")), P = `move(${Xe([a.circle.cx, a.circle.cy, c / 2])}, frustum(${ye(a.circle.r)}, ${ye(V)}, ${ye(c)}))`;
      } else {
        if (a.expression || a.contours.length !== 1 || a.contours[0].length > 256)
          return k(`${x} taperDeg of a profile with holes`);
        const V = pu(a.contours[0], U);
        if (!V)
          return C(h("The kernelCAD taper closes the profile"));
        P = `loft([[${a.contours[0].map((G) => Xe([G[0], G[1], 0])).join(", ")}], [${V.map((G) => Xe([G[0], G[1], c])).join(", ")}]])`;
      }
    } else
      P = A === 0 ? `extrudeProfile(${ye(c)}, ${j(a)})` : `extrudeProfile(${ye(c)}, ${j(a)}, ${ye(A)}, ${Math.min(4096, Math.max(1, Math.ceil(Math.abs(A))))})`;
    const T = Q(M ? `move(${Xe([0, 0, -c / 2])}, ${P})` : P);
    for (const { name: U, from: V, to: G } of a.labels) {
      const he = (be, oe) => [0, 1].map((ge) => be(V[ge], G[ge]) + oe);
      y.push({ origin: T.source, name: U, edges: { within: { min: [...he(Math.min, -1e-3), -1e-3], max: [...he(Math.max, 1e-3), c + 1e-3] } } });
    }
    return sn(T.source, m.faceLabels), T;
  }
  function sn(a, c) {
    if (c !== void 0) {
      if (!I(c))
        return k("faceLabels");
      for (const [$, x] of Object.entries(c))
        y.push({ origin: a, name: $, face: St(x, "faceLabels") });
    }
  }
  function gn(a, c) {
    if ($n.test(a.source))
      return k(`${c} after a fillet, chamfer, shell or draft`);
    let $;
    try {
      $ = Zt({ version: gr, language: "brickwright-cad-script", parameters: {}, source: ro(a.source) }).shape;
    } catch {
      return k(`${c} of a part over the CAD Script limits`);
    }
    const x = Zs($);
    return [...x.min, ...x.max].some((m) => m === void 0) ? k(`${c} of a cut or intersected solid whose bounds are not certain`) : { min: x.min, max: x.max };
  }
  const Tr = { top: [2, 1, 0, 1], bottom: [2, -1, 0, 1], front: [1, -1, 0, 2], back: [1, 1, 0, 2], left: [0, -1, 1, 2], right: [0, 1, 1, 2] }, Zo = (a, c, $, x) => x ? !1 : n.features ? !0 : k(typeof $ == "string" && $ in Tr ? `shape.${c} on a solid other than a box or cylinder` : `${c} face ${typeof $ == "string" ? $ : "selector"}`);
  function Xo(a, c) {
    if (typeof c != "string" || !a.frame)
      return;
    const $ = y.filter((U) => U.name === c && U.face && ma(a.source, U.origin, d)), x = $.length === 1 ? $[0].face : void 0, m = x && "side" in x ? x.side : c, A = Tr[m];
    if (!A)
      return;
    const [S, M, P, T] = A;
    return { frame: a.frame, n: S, sign: M, ua: P, va: T };
  }
  const Go = (a, c, $) => a === 2 ? c > 0 ? $ : `axisRotate([1, 0, 0], 180, ${$})` : a === 1 ? `axisRotate([1, 0, 0], ${c > 0 ? -90 : 90}, ${$})` : c > 0 ? `axisRotate([1, 1, 1], 120, ${$})` : `axisRotate([0, 0, 1], 90, axisRotate([1, 0, 0], -90, ${$}))`, Nr = (a, c, $, x) => Array.from({ length: x }, (m, A) => [a + $ * Math.cos(2 * Math.PI * A / x), c + $ * Math.sin(2 * Math.PI * A / x)]), Pa = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] }, bn = (a, c) => {
    if (typeof a == "string") {
      const x = /^([+-]?)([xyz])$/i.exec(a);
      return x ? Pa[x[2].toUpperCase()].map((m) => x[1] === "-" ? -m : m) : k(`${c} ${a}`);
    }
    const $ = q(a);
    return Math.hypot(...$) < 1e-12 && C(h("Transform axis must be nonzero")), $;
  }, Ho = (a) => {
    const c = ["atX", "atY", "atZ"].map(($) => a[$] === void 0 ? void 0 : O(a[$]));
    return c.some(($) => $ !== void 0) ? { at: c } : {};
  }, Tn = (a, c) => a[c] === void 0 ? {} : { [c]: O(a[c]) }, Ra = { PLANE: "plane", CYLINDER: "cylinder", CYLINDRE: "cylinder", CONE: "cone", SPHERE: "sphere", TORUS: "torus" };
  function St(a, c) {
    if (a instanceof pt)
      return a.target !== "face" && a.target !== "any" ? k(`${c} face by a query for ${a.target}s`) : { query: a.ast };
    if (typeof a == "string") {
      if (a in Tr)
        return { side: a };
      const S = /^@kc\[([^/\]]+)\/(?:face|edge)\/([^/\]]+)\]$/.exec(a), M = /^([A-Za-z][\w-]*)\.(.+)$/.exec(a);
      return S ? { label: S[2], ...S[1] === "base" ? {} : { owner: S[1] } } : M ? { label: M[2], owner: M[1] } : /^[\w-]+$/.test(a) ? { label: a } : k(`${c} at the named face '${a}'`);
    }
    const $ = I(a) ? re(a, ["atX", "atY", "atZ", "containsPoint", "byNormal", "parallelTo", "parallel", "extreme", "minArea", "maxArea", "ofSurfaceType", "tolerance"], `${c} face`) : k(`${c} face`), x = $.parallelTo ?? $.parallel, m = { XY: [0, 0, 1], XZ: [0, 1, 0], YZ: [1, 0, 0] }, A = $.ofSurfaceType === void 0 ? void 0 : Ra[String($.ofSurfaceType)] ?? k(`${c} face of type ${String($.ofSurfaceType)}`);
    return {
      ...Ho($),
      ...$.containsPoint === void 0 ? {} : { contains: q($.containsPoint) },
      ...$.byNormal === void 0 ? {} : { normal: bn($.byNormal, `${c} face normal`) },
      ...x === void 0 ? {} : { parallel: typeof x == "string" && m[x] || bn(x, `${c} face`) },
      ...$.extreme === void 0 ? {} : { extreme: bn($.extreme, `${c} face`) },
      ...Tn($, "minArea"),
      ...Tn($, "maxArea"),
      ...Tn($, "tolerance"),
      ...A ? { surface: A } : {}
    };
  }
  const La = { LINE: "line", CIRCLE: "circle", ELLIPSE: "ellipse" };
  function Pr(a, c, $) {
    if (a === void 0)
      return { all: !0 };
    if (a instanceof pt)
      return a.target === "edge" ? { query: a.ast } : { faces: [St(a, c)] };
    if (a instanceof ii)
      return $ && a.shape.source === $.source ? a.edges : k(`${c} edges selected on another shape`);
    if (typeof a == "string")
      return { faces: [St(a, c)] };
    if (!I(a))
      return k(`${c} edges chosen by a query object or an earlier selection`);
    if ("face" in a)
      return re(a, ["face"], `${c} edges`), { faces: (Array.isArray(a.face) ? a.face : [a.face]).map((T) => St(T, c)) };
    const x = re(a, ["atX", "atY", "atZ", "near", "within", "parallel", "parallelTo", "perpendicular", "perpendicularTo", "convex", "concave", "ofCurveType", "tolerance", "angleTolerance", "ofFace"], `${c} edges`), m = x.parallel ?? x.parallelTo, A = x.perpendicular ?? x.perpendicularTo, S = x.ofCurveType === void 0 ? void 0 : La[String(x.ofCurveType)] ?? k(`${c} edges of type ${String(x.ofCurveType)}`);
    for (const T of ["convex", "concave"])
      if (x[T] !== void 0 && typeof x[T] != "boolean")
        return k(`${c} edges option ${T}`);
    const M = x.convex !== void 0 ? x.convex : x.concave !== void 0 ? !x.concave : void 0;
    if (x.convex !== void 0 && x.concave !== void 0 && x.convex === x.concave)
      return k(`${c} edges both convex and concave`);
    let P;
    if (x.within !== void 0) {
      const T = re(x.within, ["min", "max", "xMin", "xMax", "yMin", "yMax", "zMin", "zMax"], `${c} edges within`), U = (V, G) => T[V] !== void 0 ? q(T[V]) : ["x", "y", "z"].map((he) => T[he + G] === void 0 ? void 0 : O(T[he + G]));
      P = { min: U("min", "Min"), max: U("max", "Max") };
    }
    return {
      ...Ho(x),
      ...m === void 0 ? {} : { parallel: bn(m, `${c} edges along`) },
      ...A === void 0 ? {} : { perpendicular: bn(A, `${c} edges across`) },
      ...M === void 0 ? {} : { convex: M },
      ...S ? { curve: S } : {},
      ...Tn(x, "tolerance"),
      ...Tn(x, "angleTolerance"),
      ...P ? { within: P } : {},
      ...x.ofFace === void 0 ? {} : { ofFace: St(x.ofFace, c) }
    };
  }
  function _a(a, c, $) {
    const x = `shape.${c}`, m = e.slice(0, s).split(`
`).length, A = (P) => {
      const T = O(P);
      return T >= 0.01 && T <= 1e4 || C(h("Fillet and chamfer sizes must be between 0.01 and 10000 mm")), T;
    };
    if (c === "draft") {
      const P = re($[1], ["face", "neutralPlane", "pullDir"], x), T = O($[0]);
      if (Math.abs(T) >= 0.01 && Math.abs(T) <= 89 || C(h("The draft angle must be between 0.01 and 89 degrees, or negative to tilt the other way")), P.face === void 0)
        return k(`${x} without a face`);
      d.push({ operation: c, source: a.source, line: m, draft: { angle: T, faces: (Array.isArray(P.face) ? P.face : [P.face]).map((U) => St(U, x)), ...P.neutralPlane === void 0 ? {} : { neutral: St(P.neutralPlane, x) }, ...P.pullDir === void 0 ? {} : { pull: bn(P.pullDir, `${x} pull direction`) } } });
    } else if (c === "shell") {
      const P = re($[1], ["face", "direction", "closed"], x);
      if (P.direction !== void 0 && P.direction !== "inward" && P.direction !== "outward")
        return k(`${x} direction ${String(P.direction)}`);
      if (P.face === void 0 != (P.closed === !0))
        return k(`${x} without an open face`);
      d.push({ operation: c, source: a.source, wall: A($[0]), open: P.face === void 0 ? [] : (Array.isArray(P.face) ? P.face : [P.face]).map((T) => St(T, x)), ...P.direction === "outward" ? { outward: !0 } : {}, line: m });
    } else if (Array.isArray($[0])) {
      const P = c === "fillet" ? "radius" : "distance";
      $[0].length || C(h("Expected a bounded kernelCAD array")), d.push({ operation: c, source: a.source, line: m, groups: $[0].map((T) => {
        const U = re(T, ["edges", P], `${x} group`);
        return { size: A(U[P]), edges: Pr(U.edges, x, a) };
      }) });
    } else {
      if (I($[0]) || c === "fillet" && $.length > 2)
        return k(`${x} with a radius that changes along the edge`);
      let P;
      if ($[2] !== void 0) {
        const T = re($[2], ["distance2", "angleDeg", "face"], x);
        if (T.distance2 === void 0 == (T.angleDeg === void 0))
          return k(`${x} without one second leg`);
        const U = T.face ?? (typeof $[1] == "string" ? $[1] : I($[1]) && Object.keys($[1]).length === 1 ? $[1].face : void 0);
        if (U === void 0 || Array.isArray(U))
          return k(`${x} with two legs and no face to measure on`);
        P = { ...T.distance2 !== void 0 ? { distance2: A(T.distance2) } : { angle: O(T.angleDeg) }, on: St(U, x) };
      }
      d.push({ operation: c, source: a.source, line: m, groups: [{ size: A($[0]), edges: Pr($[1], x, a) }], ...P ? { leg: P } : {} });
    }
    d.length > 64 && C(h("kernelCAD array limit exceeded"), void 0, "resource-limit");
    const S = d.at(-1).groups, M = c !== "shell" && c !== "draft" && S?.length === 1 && ("all" in S[0].edges || Object.keys(S[0].edges).every((P) => ["parallel", "convex", "tolerance", "angleTolerance"].includes(P)));
    return Q(Gr(d.length - 1), a.color, void 0, M ? a.frame : void 0);
  }
  function Qo(a, c) {
    return d.push({ operation: c.pad ? "pad" : "cut", source: a.source, line: e.slice(0, s).split(`
`).length, place: c }), d.length > 64 && C(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), Q(Gr(d.length - 1), a.color, void 0, c.pad ? void 0 : a.frame);
  }
  const Ht = (a) => a instanceof pt ? a : k("query argument");
  function Rr(a, c, $) {
    const x = (S) => typeof S == "string" ? S : k(`query ${a} argument`), m = (S) => new pt("any", S), A = (S) => S === void 0 ? {} : { kind: Qs.find((M) => M === S) ?? k("query kind") };
    if ($) {
      if (a === "asLenient")
        return new pt($.target, $.ast, !0);
      if (a === "toString")
        return Mu($);
      if (a === "toJSON")
        return ue({ _kind: "kc.query", target: $.target, ast: $.ast, ...$.lenient ? { lenient: !0 } : {} });
      if (a === "nth")
        return new pt($.target, { op: "nthElement", query: $.ast, index: O(c[0]) }, $.lenient);
      const S = Ht(c[0]).ast;
      return new pt($.target, a === "minus" ? { op: "subtraction", a: $.ast, b: S } : { op: a === "and" ? "intersection" : "union", queries: [$.ast, S] }, $.lenient);
    }
    if (Qs.some((S) => S === a))
      return $u(a, c.map(Ht));
    switch (a) {
      case "nothing":
        return m({ op: "nothing" });
      case "everything": {
        const S = A(c[0]).kind;
        return S ? new pt(S, { op: "everything", kind: S }) : k("query kind");
      }
      case "createdBy":
      case "newSince":
      case "derivedFrom":
        return m({ op: a, id: x(c[0]), ...A(c[1]) });
      case "ownedByPart":
        return m({ op: a, query: Ht(c[0]).ast });
      case "ownerPart":
        return new pt("part", { op: a, query: Ht(c[0]).ast });
      case "union":
      case "intersection": {
        const S = c.map(Ht);
        return S.length ? new pt(S[0].target, { op: a, queries: S.map((M) => M.ast) }) : k(`query ${a} of nothing`);
      }
      case "subtraction": {
        const [S, M] = [Ht(c[0]), Ht(c[1])];
        return new pt(S.target, { op: a, a: S.ast, b: M.ast });
      }
      case "containsPoint":
        return m({ op: a, query: { op: "nothing" }, point: q(c[0]) });
      case "closestTo":
        return m({ op: a, query: { op: "nothing" }, point: q(c[0]), ...c[1] === void 0 ? {} : { k: O(c[1]) } });
      case "geometryType":
        return m({ op: a, query: { op: "nothing" }, geomType: x(c[0]) });
      case "withLabel":
        return m({ op: a, query: { op: "nothing" }, label: x(c[0]) });
      case "withFeatureName":
        return m({ op: a, query: { op: "nothing" }, name: x(c[0]) });
      case "nthElement": {
        const S = Ht(c[0]);
        return new pt(S.target, { op: a, query: S.ast, index: O(c[1]) });
      }
      case "fromString":
        return m({ op: a, ref: x(c[0]) });
      default:
        return k(`query ${a}`);
    }
  }
  const Gn = (a) => a instanceof pt ? Gn(Rr("toJSON", [], a)) : Array.isArray(a) ? a.map(Gn) : I(a) ? Object.fromEntries(Object.entries(a).map(([c, $]) => [c, Gn($)])) : a == null || ["number", "string", "boolean"].includes(typeof a) ? a : k("JSON.stringify of a shape"), es = /* @__PURE__ */ new Map();
  function Fa(a) {
    const c = re(a[1], ["thickness", "kFactor", "faceLabels"], "sheetMetal");
    if (!(a[0] instanceof Ge))
      return k("sheetMetal of something other than a closed profile");
    const $ = O(c.kFactor);
    $ >= 0 && $ <= 1 || C(h("The K-factor must be between 0 (inside) and 1 (outside)."));
    const x = ht(a[0], O(c.thickness), void 0, "sheetMetal");
    return es.set(x.source, $), x;
  }
  function Ba(a, c) {
    const $ = e.slice(0, s).split(`
`).length;
    if (!I(c[0]) || Object.keys(c[0]).length !== 1 || c[0].atX === void 0 && c[0].atY === void 0)
      return k("shape.bend at something other than { atX } or { atY }");
    const x = c[0].atX !== void 0 ? "x" : "y", m = O(c[0].atX ?? c[0].atY), A = O(c[1]), S = O(c[2]);
    let M = a.source, P = !0;
    for (let U = $n.exec(M); U; U = $n.exec(M)) {
      const V = d[Number(U[1])];
      V.bend && (P = !1), M = V.source;
    }
    const T = [...es].filter(([U]) => M.includes(U));
    return T.length !== 1 ? k("shape.bend of something other than one sheetMetal() blank") : (d.push({ operation: "bend", source: a.source, line: $, bend: { axis: x, at: m, angle: A, radius: S, kFactor: T[0][1], first: P } }), d.length > 64 && C(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), Q(Gr(d.length - 1), a.color));
  }
  function nt(a, c) {
    ++r > Ze.callDepth && C(h("kernelCAD call depth exceeded"), void 0, "resource-limit");
    try {
      if (a instanceof Jn) {
        const m = new en(a.scope);
        if (a.node.id && m.values.set(a.node.id.name, a), a.node.params.forEach((S, M) => {
          S.type === "RestElement" ? X(S.argument, c.slice(M), m) : X(S, c[M], m);
        }), a.node.body.type !== "BlockStatement")
          return K(a.node.body, m);
        const A = ke(a.node.body.body, m);
        return A instanceof no ? A.value : void 0;
      }
      if (!(a instanceof tt))
        return k("call target");
      const $ = a.path, x = a.receiver;
      if ($.startsWith("Math.")) {
        const A = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, trunc: Math.trunc, sign: Math.sign, min: Math.min, max: Math.max, pow: Math.pow, hypot: Math.hypot, exp: Math.exp, log: Math.log, log2: Math.log2, log10: Math.log10, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh }[$.slice(5)];
        if (!A)
          return k($);
        if (($ === "Math.min" || $ === "Math.max") && c.some((S) => S instanceof ln)) {
          const S = c.filter((U) => !(U instanceof ln)).map(te), M = c.filter((U) => U instanceof ln), P = $ === "Math.min", T = P ? Math.min(...S) : Math.max(...S);
          return S.length && M.every((U) => P ? U.lower >= T : U.upper <= T) ? T : new ln(P ? Math.min(T, ...M.map((U) => U.lower)) : Math.max(T, ...M.map((U) => U.lower)), P ? Math.min(T, ...M.map((U) => U.upper)) : Math.max(T, ...M.map((U) => U.upper)));
        }
        return A(...c.map(te));
      }
      if ($.startsWith("q."))
        return Rr($.slice(2), c);
      if ($.startsWith("Query."))
        return Rr($.slice(6), c, x);
      switch ($) {
        case "JSON.stringify":
          return c.length !== 1 ? k("JSON.stringify options") : JSON.stringify(Gn(c[0]));
        case "JSON.parse": {
          if (c.length !== 1 || typeof c[0] != "string")
            return k("JSON.parse options");
          let m;
          try {
            m = JSON.parse(c[0]);
          } catch {
            return C(h("kernelCAD source threw an error"));
          }
          return ue(m);
        }
        case "spring": {
          const m = re(c[0], ["length", "coilRadius", "wireRadius", "turns", "axis", "endStyle", "pointsPerTurn"], "spring"), [A, S, M, P] = ["length", "coilRadius", "wireRadius", "turns"].map((ze) => O(m[ze])), T = m.axis ?? "Z", U = A / P;
          if (A > 0 && M > 0 && P > 0 && S > M || C(h("Expected a kernelCAD spring with positive sizes and a wire thinner than its coil")), m.endStyle !== void 0 && m.endStyle !== "open" || !["X", "Y", "Z"].includes(T))
            return k("spring option endStyle or axis");
          const V = Math.atan(U / (2 * Math.PI * S));
          if (U * Math.cos(V) <= 2 * M)
            return k("spring whose coils touch");
          const G = Math.ceil(P * 3 - 1e-9), he = P / G, be = Math.max(2, Math.ceil(he * 24 - 1e-9)), oe = (ze) => Math.sqrt(ze / Math.sin(ze)), ge = oe(2 * Math.PI * he / be), Ie = M * oe(Math.PI / 10);
          if (G > 400)
            return k("spring with more than 133 turns");
          const Se = Array.from({ length: 20 }, (ze, Be) => {
            const ve = 2 * Math.PI * Be / 20, xe = S + Ie * Math.cos(ve), Oe = -Ie * Math.sin(ve) * Math.sin(V), De = Ie * Math.sin(ve) * Math.cos(V);
            return [Math.hypot(xe, Oe) * ge - S, De - U * Math.atan2(Oe, xe) / (2 * Math.PI)];
          }), Ae = ie(Se, { radius: S, pitch: U, turns: he, start: 0 }, 10), Pe = Array.from({ length: G }, (ze, Be) => Be ? `move([0, 0, ${Vn(Be * he * U)}], axisRotate([0, 0, 1], ${Vn(Be * he * 360)}, ${Ae}))` : Ae), _e = Pe.length === 1 ? Ae : `union(${Pe.join(", ")})`;
          return Q(T === "Z" ? _e : T === "X" ? `axisRotate([0, 1, 0], 90, ${_e})` : `axisRotate([1, 0, 0], -90, ${_e})`);
        }
        case "selectEdges": {
          if (!n.features)
            return k("selectEdges");
          const m = ae(c[0]);
          return new ii(m, Pr(c[1], "selectEdges", m));
        }
        case "Array": {
          if (c.length !== 1 || typeof c[0] != "number")
            return ee([...c]);
          const m = c[0];
          return (!Number.isInteger(m) || m < 0 || m > Ze.arrayItems) && C(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), Array.from({ length: m }, () => {
          });
        }
        case "Number":
          return Number(c[0]);
        case "String":
          return String(c[0]);
        case "Number.isFinite":
          return typeof c[0] == "number" && Number.isFinite(c[0]);
        case "Array.isArray":
          return Array.isArray(c[0]);
        case "Array.from": {
          const m = c[0];
          if (!I(m) || typeof m.length != "number")
            return k("Array.from source");
          const A = O(m.length);
          return (A < 0 || A > Ze.arrayItems) && C(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), Array.from({ length: A }, (S, M) => c[1] === void 0 ? void 0 : nt(c[1], [void 0, M]));
        }
        case "Object.entries":
          return I(c[0]) ? Object.entries(c[0]).map(([m, A]) => [m, A]) : k("Object.entries source");
        case "Object.keys":
          return I(c[0]) ? Object.keys(c[0]) : k("Object.keys source");
        case "Object.values":
          return I(c[0]) ? Object.values(c[0]) : k("Object.values source");
        case "meta":
          if (!I(c[0]))
            return k("meta arguments");
          p = c[0];
          return;
        case "presets":
          return;
        case "param": {
          const m = c[0];
          if (typeof m != "string")
            return k("param name");
          const A = Object.hasOwn(t, m) ? t[m] : c[1];
          if (!["number", "string", "boolean"].includes(typeof A))
            return k("param default");
          const S = I(c[2]) ? c[2] : void 0;
          return typeof A == "number" && S && (typeof S.min == "number" && A < S.min || typeof S.max == "number" && A > S.max) && C(h`kernelCAD parameter “${m}” is outside its declared range`), b[m] = A, A;
        }
        case "params": {
          if (!I(c[0]))
            return k("params declaration");
          const m = W();
          for (const [A, S] of Object.entries(c[0])) {
            const M = Object.hasOwn(t, A) ? t[A] : I(S) ? S.default : S;
            if (!["number", "string", "boolean"].includes(typeof M))
              return k("params default");
            b[A] = M, m[A] = M;
          }
          return m;
        }
        case "Promise.all":
          return c[0];
        case "Promise.resolve":
          return c[0];
        case "assembly":
          return new zn(typeof c[0] == "string" ? c[0] : "model");
        case "box": {
          const [m, A, S] = c.slice(0, 3).map(O);
          (m === 0 || A === 0 || S === 0) && C(h("Expected nonzero kernelCAD box dimensions"));
          const M = c[4] === void 0 ? void 0 : re(c[4], ["faceLabels"], "box").faceLabels, P = `box(${ye(Math.abs(m))}, ${ye(Math.abs(A))}, ${ye(Math.abs(S))})`, T = [m, A, S], U = c[3] === !0 ? { min: T.map((G) => -Math.abs(G) / 2), max: T.map((G) => Math.abs(G) / 2) } : { min: T.map((G) => Math.min(0, G)), max: T.map((G) => Math.max(0, G)) }, V = Q(c[3] === !0 ? P : `move(${Xe([m / 2, A / 2, S / 2])}, ${P})`, void 0, void 0, U);
          return u.push(yu(U.min, U.max, V.source)), sn(V.source, M), V;
        }
        case "cylinder": {
          const m = O(c[0]), A = O(c[1]);
          (m <= 0 || A <= 0) && C(h("Expected positive kernelCAD cylinder dimensions")), I(c[2]) && k("cylinder options in the segments argument");
          const S = c[3] === void 0 ? void 0 : re(c[3], ["faceLabels"], "cylinder").faceLabels, M = Q(`move([0, 0, ${ye(m / 2)}], cylinder(${ye(A)}, ${ye(m)}))`, void 0, void 0, { min: [-A, -A, 0], max: [A, A, m] });
          return sn(M.source, S), u.push({ origin: M.source, labels: [["top", m, 1], ["bottom", 0, -1]].map(([P, T, U]) => ({ owners: [], slot: `side:${P}`, patch: { kind: "plane", origin: [0, 0, T], normal: [0, 0, U] } })) }), M;
        }
        case "sphere": {
          const m = O(c[0]);
          return m <= 0 && C(h("Expected a positive kernelCAD sphere radius")), Q(`sphere(${ye(m)}, ${Ze.defaultSegments})`);
        }
        case "torus": {
          const m = O(c[0]), A = O(c[1]);
          return (m <= A || A <= 0) && C(h("Expected a kernelCAD torus with a positive tube inside its ring")), c[2] === void 0 ? Q(`torus(${ye(m)}, ${ye(A)})`) : Q(`revolve(${j(new Ge([Nr(m, 0, A, g(c[2]))]))}, 360)`);
        }
        case "extrudePolygon": {
          const m = z(c[0]).map((S) => q(S, 2)), A = O(c[1]);
          return ht(new Ge([m]), A, c[2], "extrudePolygon");
        }
        case "extrudeRect": {
          const [m, A, S] = c.slice(0, 3).map(O);
          return ht(new Ge([], void 0, `rectangle2d(${ye(m)}, ${ye(A)}, true)`), S, c[3], "extrudeRect");
        }
        case "extrudeCircle": {
          const [m, A] = c.slice(0, 2).map(O);
          return ht(new Ge([], void 0, `circle2d(${ye(m)}, ${Ze.defaultSegments})`), A, c[2], "extrudeCircle");
        }
        case "sheetMetal":
          return Fa(c);
        case "path":
          return new to();
        case "union": {
          const m = c.flat().map(ae);
          return m.length || C(h("Expected kernelCAD solid geometry")), m.length === 1 ? m[0] : nt(new tt("Shape.union", m[0]), m.slice(1));
        }
        case "dfmSpec":
        case "setCameraTarget":
        case "setCameraDistance":
        case "setRenderEnvironment":
        case "animationView":
          l.add(h`Ignored kernelCAD metadata ${$}()`);
          return;
        case "spurGear": {
          const m = re(c[0], ["module", "teeth", "faceWidth", "bore", "backlash", "pressureAngle", "faceLabels"], "spurGear"), A = O(m.faceWidth), S = O(m.bore ?? 0), M = `spurGear2d(${ye(O(m.module))}, ${ye(O(m.teeth))}, ${ye(O(m.pressureAngle ?? 20))}, ${ye(O(m.backlash ?? 0.05 * O(m.module)))})`;
          return A > 0 || C(h("Expected a positive kernelCAD extrusion depth")), Q(`extrudeProfile(${ye(A)}, ${S > 0 ? `subtract2d(${M}, circle2d(${ye(S / 2)}, ${Ze.defaultSegments}))` : M})`);
        }
        case "sketch.text": {
          if (typeof c[0] != "string" || !c[0].trim())
            return k("sketch.text content");
          const m = re(c[1], ["size", "align", "position", "rotation"], "sketch.text"), A = O(m.size), S = m.align === void 0 ? "left" : String(m.align), [M, P] = m.position === void 0 ? [0, 0] : q(m.position, 2);
          return (A <= 0 || !["left", "center", "right"].includes(S)) && C(h("Invalid kernelCAD text size or alignment")), l.add(h("Text is drawn in CrispCAD’s own sans font; letter shapes and widths can differ from kernelCAD’s")), new Ge([], void 0, `move2d(${ye(M)}, ${ye(P)}, rotate2d(${ye(O(m.rotation ?? 0))}, text2d(${JSON.stringify(c[0])}, ${ye(A)}, "sans", "${S}", "baseline", 1, 8)))`);
        }
        case "rib": {
          const m = ae(c[0]), A = z(c[1]).map((T) => q(T, 2)), S = re(c[2], ["thickness", "height", "startZ"], "rib"), M = O(S.startZ ?? 0);
          (A.length < 2 || !(O(S.thickness) > 0 && O(S.height) > 0)) && C(h("Invalid kernelCAD rib"));
          const P = mu(A, O(S.thickness));
          return P ? nt(new tt("Shape.union", m), [Q(`move(${Xe([0, 0, M])}, extrudeProfile(${ye(O(S.height))}, ${j(new Ge([P]))}))`)]) : k("rib with a bend too sharp to mitre");
        }
        // helix(): the rail points as the source builds them, remembered as a helix for sweep(rail, {spine:'helix'}).
        case "helix": {
          const m = re(c[0], ["radius", "pitch", "turns", "axis", "pointsPerTurn", "startAngle"], "helix"), A = O(m.radius), S = O(m.pitch), M = O(m.turns), P = m.pointsPerTurn === void 0 ? 32 : O(m.pointsPerTurn), T = m.startAngle === void 0 ? 0 : O(m.startAngle), U = m.axis === void 0 ? "Z" : String(m.axis);
          if (A > 0 && S > 0 && M > 0 && P >= 1 || C(h("Expected a kernelCAD helix with positive radius, pitch and turns")), U !== "Z")
            return k("helix axis other than Z");
          const V = Math.round(M * P) + 1;
          if (V > 4096)
            return k("helix with more than 4,096 rail points");
          const G = Array.from({ length: V }, (he, be) => {
            const oe = 2 * Math.PI * be / P + T;
            return [A * Math.cos(oe), A * Math.sin(oe), S * be / P];
          });
          return fe.set(G, { radius: A, pitch: S, turns: M, start: T }), G;
        }
        case "extrudeRoundedRect": {
          const [m, A, S, M] = c.slice(0, 4).map(O), P = re(c[4], ["axis", "twistAngle", "faceLabels"], "extrudeRoundedRect"), T = P.axis === void 0 ? "z" : P.axis;
          if (P.twistAngle !== void 0 && O(P.twistAngle) !== 0 && k("extrudeRoundedRect twistAngle"), T !== "x" && T !== "y" && T !== "z")
            return k(`extrudeRoundedRect axis ${String(T)}`);
          (m <= 0 || A <= 0 || M <= 0 || S < 0) && C(h("Invalid kernelCAD rounded rectangle"));
          const U = Math.min(S, Math.min(m, A) / 2 * 0.9999), V = U === 0 ? `extrudeProfile(${ye(M)}, rectangle2d(${ye(m)}, ${ye(A)}, true))` : `extrudeProfile(${ye(M)}, offset2d(${ye(U)}, 1, ${Ze.defaultSegments}, rectangle2d(${ye(m - 2 * U)}, ${ye(A - 2 * U)}, true)))`;
          return Q(T === "z" ? V : T === "x" ? `axisRotate([1, 1, 1], 120, ${V})` : `axisRotate([1, 0, 0], -90, ${V})`);
        }
        // Mask prisms: a polygon extruded by the span between two bounds, then turned onto its view.
        case "prismSide":
        case "prismSideY":
        case "prismFront":
        case "prismPlan": {
          const m = z(c[0]).map((U) => q(U, 2));
          m.length < 3 && C(h("kernelCAD path needs at least three points"));
          const A = $ === "prismSide" ? c[1] === void 0 ? 1200 : O(c[1]) : 0, [S, M] = $ === "prismSide" ? [-A, A] : [O(c[1]), O(c[2])];
          M - S > 0 || C(h("Expected a positive kernelCAD extrusion depth"));
          const P = Q(`extrudeProfile(${ye(M - S)}, ${j(new Ge([m]))})`);
          if ($ === "prismPlan")
            return Q(`move(${Xe([0, 0, S])}, ${P.source})`);
          const T = me(P, [1, 0, 0], 90);
          return Q($ === "prismFront" ? `move(${Xe([S, 0, 0])}, ${me(T, [0, 0, 1], 90).source})` : `move(${Xe([0, M, 0])}, ${T.source})`);
        }
        case "filletPolygon": {
          const m = z(c[0]).map((P) => q(P, 2)), A = O(c[1]), S = re(c[2], ["segments"], "filletPolygon"), M = S.segments === void 0 ? 8 : Math.max(1, Math.min(64, Math.round(O(S.segments))));
          return A < 0 && C(h("Invalid kernelCAD fillet radius")), we(m, A, M);
        }
      }
      if (x instanceof to) {
        const m = x.contours, A = () => {
          const S = m.at(-1);
          return S?.length || C(h("kernelCAD path needs moveTo first")), x.starts.at(-1).push(S.length - 1), S;
        };
        switch ($) {
          case "PathBuilder.moveTo":
            return m.push([[O(c[0]), O(c[1])]]), x.starts.push([]), x.tangent = void 0, x;
          case "PathBuilder.lineTo": {
            const S = A(), M = S.at(-1), P = [O(c[0]), O(c[1])];
            return Math.hypot(P[0] - M[0], P[1] - M[1]) > 1e-12 && (x.tangent = [P[0] - M[0], P[1] - M[1]]), S.push(P), x;
          }
          case "PathBuilder.threePointsArc": {
            const S = A(), M = S.at(-1), P = [O(c[0]), O(c[1])], T = [O(c[2]), O(c[3])];
            S.push(...Ve(M, P, T));
            const U = [P[0] - M[0], P[1] - M[1]], V = [T[0] - M[0], T[1] - M[1]], G = [P[0] - T[0], P[1] - T[1]], he = Math.atan2(V[0] * G[1] - V[1] * G[0], V[0] * G[0] + V[1] * G[1]), be = Math.cos(he), oe = Math.sin(he);
            return x.tangent = [U[0] * be - U[1] * oe, U[0] * oe + U[1] * be], x;
          }
          case "PathBuilder.spline":
          case "PathBuilder.nurbsSegment":
          case "PathBuilder.smoothSpline": {
            const S = A(), M = S.at(-1), P = $.slice(12), T = (G) => G === void 0 ? void 0 : q(G, 2);
            let U, V;
            if (P === "smoothSpline") {
              const G = re(c[2], ["startTangent", "endTangent"], P), he = [O(c[0]), O(c[1])], be = Math.hypot(he[0] - M[0], he[1] - M[1]) / 4, oe = (Se) => {
                const Ae = Math.hypot(Se[0], Se[1]);
                return Ae > 1e-9 ? Se.map((Pe) => Pe / Ae) : C(h("Transform axis must be nonzero"));
              }, ge = oe(T(G.startTangent) ?? x.tangent ?? [1, 0]), Ie = oe(T(G.endTangent) ?? [1, 0]);
              be < 1e-9 && C(h("A kernelCAD arc needs two different end points")), U = Cu(M, [M[0] + ge[0] * be, M[1] + ge[1] * be], [he[0] - Ie[0] * be, he[1] - Ie[1] * be], he), V = Ie;
            } else {
              const G = z(c[0]).map((oe) => q(oe, 2)), he = re(c[1], P === "spline" ? ["startTangent", "endTangent", "tension"] : ["degree", "weights", "knots"], `path.${P}`);
              (!G.length || Math.hypot(G[0][0] - M[0], G[0][1] - M[1]) > 1e-6) && C(h("A kernelCAD spline must start where the path is")), G.length > 512 && C(h("kernelCAD array limit exceeded"), void 0, "resource-limit");
              const be = (oe) => oe === void 0 ? void 0 : z(oe).map(O);
              U = P === "spline" ? Eu(G, T(he.startTangent), T(he.endTangent)) : Au(G, he.degree === void 0 ? 3 : O(he.degree), be(he.weights), be(he.knots));
            }
            return U ? (S.push(...Iu(U)), x.tangent = V, x) : k(`path.${P} with these points`);
          }
          case "PathBuilder.sagittaArc":
          case "PathBuilder.bulgeArc":
          case "PathBuilder.radiusArc":
          case "PathBuilder.tangentArc":
          case "PathBuilder.bezierTo":
          case "PathBuilder.quadraticTo":
          case "PathBuilder.ellipseArc": {
            const S = A(), M = S.at(-1), P = $.slice(12);
            let T;
            if (P === "bezierTo" || P === "quadraticTo")
              T = lu([M, ...c.slice(0, P === "bezierTo" ? 3 : 2).map((U) => q(U, 2))]);
            else {
              const U = [O(c[0]), O(c[1])];
              if (Math.hypot(U[0] - M[0], U[1] - M[1]) < 1e-9 && C(h("A kernelCAD arc needs two different end points")), P === "tangentArc")
                x.tangent || C(h("kernelCAD tangentArc needs a segment before it")), T = cu(M, U, x.tangent);
              else if (P === "ellipseArc") {
                const V = re(c[4], ["rotationDeg", "largeArc", "clockwise"], "ellipseArc"), G = O(c[2]), he = O(c[3]);
                (G <= 0 || he <= 0) && C(h("Expected positive kernelCAD ellipse radii")), T = fu(M, U, G, he, O(V.rotationDeg ?? 0), V.largeArc === !0, V.clockwise === !0);
              } else
                T = P === "sagittaArc" ? Uo(M, U, O(c[2])) : P === "bulgeArc" ? iu(M, U, O(c[2])) : au(M, U, O(c[2]));
              if (!T)
                return C(h("The radius of a kernelCAD radiusArc is smaller than half its chord"));
            }
            return S.push(...T.points), x.tangent = T.tangent, x;
          }
          case "PathBuilder.ellipse": {
            const [S, M, P, T] = c.slice(0, 4).map(O), U = re(c[4], ["rotationDeg"], "ellipse");
            return (P <= 0 || T <= 0) && C(h("Expected positive kernelCAD ellipse radii")), new Ge([uu(S, M, P, T, O(U.rotationDeg ?? 0), Ze.defaultSegments)]);
          }
          case "PathBuilder.slot": {
            const S = re(c[2], ["width", "centerDistance", "length", "angleDeg"], "slot"), M = O(S.width);
            S.length === void 0 == (S.centerDistance === void 0) && C(h("A kernelCAD slot takes either centerDistance or length"));
            const P = S.length === void 0 ? O(S.centerDistance) : O(S.length) - M;
            return M > 0 && P > 0 || C(h("Expected a kernelCAD slot longer than it is wide")), new Ge([du(O(c[0]), O(c[1]), M, P, O(S.angleDeg ?? 0))]);
          }
          case "PathBuilder.label": {
            const S = m.at(-1), M = x.starts.at(-1)?.at(-1), P = M === void 0 ? void 0 : S?.[M], T = S?.at(-1);
            return typeof c[0] == "string" && P && T && x.labels.push({ name: c[0], from: [...P], to: [...T] }), x;
          }
          case "PathBuilder.close": {
            const S = m.map((M, P) => {
              const T = M.slice(), U = x.starts[P].slice();
              return T.length > 1 && Math.hypot(T[0][0] - T.at(-1)[0], T[0][1] - T.at(-1)[1]) < 1e-9 ? T.pop() : U.push(T.length - 1), T.length < 3 && C(h("kernelCAD path needs at least three points")), U.length < T.length && _.set(T, U), T;
            });
            return S.length || C(h("kernelCAD path needs moveTo first")), new Ge(S, void 0, void 0, [...x.labels]);
          }
          case "PathBuilder.circle": {
            const [S, M, P] = c.slice(0, 3).map(O);
            return P <= 0 && C(h("Expected a positive kernelCAD circle radius")), new Ge([Nr(S, M, P, g(c[3]))], c[3] === void 0 ? { cx: S, cy: M, r: P } : void 0);
          }
        }
        return k($.replace("PathBuilder.", "path."));
      }
      if (x instanceof Ge) {
        switch ($) {
          // A sweep along an exact helix is a screw motion of the section (the source places it, then turns it
          // about Z while it rises pitch per turn). A transverse section (in XY, origin on the axis) is a twisted
          // extrusion; an axial one (x radial from the helix start point, y along the axis) is written as the
          // swept polyhedron, in pieces within the polyhedron limits.
          case "Sketch.sweep": {
            const m = re(c[1], ["spine", "section", "bendRadius", "transitionMode", "frenet", "faceLabels"], "sweep"), A = Array.isArray(c[0]) ? fe.get(c[0]) : void 0;
            if (m.spine !== "helix" || !A)
              return Ne(x, c[0], m);
            const S = m.section === void 0 ? "axial" : String(m.section), M = A.pitch * A.turns, P = A.start * 180 / Math.PI;
            return S === "transverse" ? Q(`axisRotate([0, 0, 1], ${ye(P)}, extrudeProfile(${ye(M)}, ${j(x)}, ${ye(360 * A.turns)}, ${Math.min(4096, Math.max(1, Math.ceil(A.turns * 360)))}))`) : (S !== "axial" && C(h("Expected a kernelCAD sweep section of axial or transverse")), x.expression || x.circle || x.contours.length !== 1 || x.contours[0].length > 64 ? k("axial helix sweep of a profile with holes or over 64 points") : Q(ie(x.contours[0], A)));
          }
          case "Sketch.extrude":
            return ht(x, O(c[0]), c[1], "extrude");
          case "Sketch.translate": {
            const m = O(c[0]), A = O(c[1]);
            return gt(x, (S) => [S[0] + m, S[1] + A], (S) => `move2d(${ye(m)}, ${ye(A)}, ${S})`, (S) => ({ ...S, cx: S.cx + m, cy: S.cy + A }));
          }
          case "Sketch.rotate": {
            const m = O(c[0]), [A, S] = c[1] === void 0 ? [0, 0] : q(c[1], 2), M = Math.cos(m * Math.PI / 180), P = Math.sin(m * Math.PI / 180), T = (U, V) => [A + (U - A) * M - (V - S) * P, S + (U - A) * P + (V - S) * M];
            return gt(x, (U) => T(U[0], U[1]), (U) => `move2d(${ye(A)}, ${ye(S)}, rotate2d(${ye(m)}, move2d(${ye(-A)}, ${ye(-S)}, ${U})))`, (U) => {
              const [V, G] = T(U.cx, U.cy);
              return { ...U, cx: V, cy: G };
            });
          }
          case "Sketch.scale": {
            const m = O(c[0]), [A, S] = c[1] === void 0 ? [0, 0] : q(c[1], 2);
            return m <= 0 && C(h("Expected a positive kernelCAD scale")), gt(x, (M) => [A + (M[0] - A) * m, S + (M[1] - S) * m], (M) => `move2d(${ye(A * (1 - m))}, ${ye(S * (1 - m))}, scale2d(${ye(m)}, ${ye(m)}, ${M}))`, (M) => ({ cx: A + (M.cx - A) * m, cy: S + (M.cy - S) * m, r: M.r * m }));
          }
          case "Sketch.reflect": {
            const m = typeof c[0] == "string" ? { axis: c[0], offset: 0 } : I(c[0]) ? c[0] : W(), A = m.axis, S = O(m.offset ?? 0);
            if (A !== "x" && A !== "y")
              return k("sketch.reflect axis");
            const M = A === "y";
            return gt(x, (P) => M ? [2 * S - P[0], P[1]] : [P[0], 2 * S - P[1]], (P) => `move2d(${M ? ye(2 * S) : 0}, ${M ? 0 : ye(2 * S)}, scale2d(${M ? -1 : 1}, ${M ? 1 : -1}, ${P}))`, (P) => M ? { ...P, cx: 2 * S - P.cx } : { ...P, cy: 2 * S - P.cy });
          }
          case "Sketch.offset": {
            const m = O(c[0]), A = re(c[1], ["corners"], "offset"), S = A.corners === void 0 ? "round" : A.corners;
            if (S !== "round" && S !== "sharp")
              return k("offset corners");
            if (m === 0)
              return x;
            if (x.circle) {
              x.circle.r + m <= 0 && C(h("The kernelCAD offset leaves nothing of the profile"));
              const M = { ...x.circle, r: x.circle.r + m };
              return new Ge([Nr(M.cx, M.cy, M.r, Ze.defaultSegments)], M);
            }
            return new Ge([], void 0, `offset2d(${ye(m)}, ${S === "round" ? 1 : 0}, ${Ze.defaultSegments}, ${j(x)})`);
          }
          case "Sketch.union":
          case "Sketch.subtract":
          case "Sketch.intersect": {
            const m = c.flat();
            if (!m.length || !m.every((T) => T instanceof Ge))
              return k(`${$.slice(7)} of something other than sketches`);
            const A = (T) => T.circle && Math.hypot(T.circle.cx, T.circle.cy) < 1e-9 ? T.circle.r : 0, [S, M] = [x, m[0]].map(A), P = $ === "Sketch.subtract" && m.length === 1 && M > 0 && S > M ? { outer: S, inner: M } : void 0;
            return new Ge([], void 0, `${$.slice(7)}2d(${[x, ...m].map(j).join(", ")})`, [], P);
          }
          case "Sketch.revolve": {
            const m = re(c[0], ["angleDeg", "symmetric", "axis", "faceLabels"], "revolve"), A = m.angleDeg === void 0 ? 360 : O(m.angleDeg), S = `revolve(${j(x)}, ${ye(A)}, ${Ze.defaultSegments})`;
            if (m.axis !== void 0) {
              const M = re(m.axis, ["through", "direction"], "revolve axis"), [P, T] = q(M.through ?? [0, 0], 2), U = q(M.direction, 2), V = Math.hypot(U[0], U[1]);
              if (A !== 360 || V < 1e-12)
                return k("part turn about a given axis");
              const [G, he] = [U[0] / V, U[1] / V];
              if (x.expression || !x.contours.length)
                return k("revolve of a combined profile about a given axis");
              const be = x.contours.flat().map(([ge, Ie]) => (ge - P) * he - (Ie - T) * G), oe = Math.min(...be) < -1e-9 ? -1 : 1;
              return oe < 0 && Math.max(...be) > 1e-9 ? k("revolve of a profile that crosses its axis") : Q(`affine([${[oe * he, 0, G, P, -oe * G, 0, he, T, 0, -oe, 0, 0].map(ye).join(", ")}], revolve(affine2d(${[oe * he, -oe * G, -oe * (P * he - T * G), G, he, -(P * G + T * he)].map(ye).join(", ")}, ${j(x)}), 360, ${Ze.defaultSegments}))`);
            }
            return Q(m.symmetric === !0 && A !== 360 ? `axisRotate([0, 0, 1], ${ye(-A / 2)}, ${S})` : S);
          }
          case "Sketch.loft": {
            const m = Array.isArray(c[0]) ? c[0] : [c[0]], A = re(c[1], ["spacing", "planes", "ruled", "startPoint", "endPoint", "twistCenter"], "loft"), S = A.spacing === void 0 ? 10 : O(A.spacing), M = [x, ...m];
            if (M.length === 2 && A.planes === void 0 && A.startPoint === void 0 && A.endPoint === void 0 && M.every((ve) => ve instanceof Ge && ve.ring)) {
              const [ve, xe] = M.map((De) => De.ring), Oe = (De, Fe) => `frustum(${ye(De)}, ${ye(Fe)}, ${ye(S)})`;
              return Q(`move([0, 0, ${ye(S / 2)}], subtract(${Oe(ve.outer, xe.outer)}, ${Oe(ve.inner, xe.inner)}))`);
            }
            if (!M.every((ve) => ve instanceof Ge && ve.contours.length === 1))
              return k("loft sections");
            let P = M.map(() => 0);
            const T = A.twistCenter === void 0 ? [0, 0] : q(A.twistCenter, 2), U = ([ve, xe], Oe) => {
              if (!Oe)
                return [ve, xe];
              const De = Oe * Math.PI / 180, Fe = Math.cos(De), et = Math.sin(De), xt = ve - T[0], Lt = xe - T[1];
              return [T[0] + xt * Fe - Lt * et, T[1] + xt * et + Lt * Fe];
            };
            let V = "XY", G = M.map((ve, xe) => [0, 0, xe * S]);
            if (A.planes !== void 0) {
              const ve = z(A.planes).map((xe) => !I(xe) || !["XY", "YZ", "XZ"].includes(xe.plane) || Object.keys(xe).some((Oe) => !["plane", "origin", "rotationDeg"].includes(Oe)) ? k("loft plane options") : { plane: xe.plane, origin: xe.origin === void 0 ? [0, 0, 0] : q(xe.origin), turn: xe.rotationDeg === void 0 ? 0 : O(xe.rotationDeg) });
              if (ve.length === M.length ? P = ve.map((xe) => xe.turn) : ve.length === M.length - 1 && (P = [0, ...ve.map((xe) => xe.turn)]), new Set(ve.map((xe) => xe.plane)).size > 1)
                return k("loft through planes of different orientations");
              if (V = ve[0]?.plane ?? "XY", ve.length === M.length)
                G = ve.map((xe) => xe.origin);
              else if (ve.length === M.length - 1)
                G = [[0, 0, 0], ...ve.map((xe) => xe.origin)];
              else
                return k("loft plane count");
            }
            const he = (ve, xe, [Oe, De, Fe]) => V === "XY" ? [ve + Oe, xe + De, Fe] : V === "YZ" ? [ve + De, xe + Fe, Oe] : [ve + Oe, xe + Fe, -De], be = (ve) => V === "XY" ? ve : V === "YZ" ? `axisRotate([1, 1, 1], 120, ${ve})` : `axisRotate([1, 0, 0], 90, ${ve})`;
            let oe = M.map((ve, xe) => ve.contours[0].map((Oe) => {
              const [De, Fe] = U(Oe, P[xe]);
              return he(De, Fe, G[xe]);
            }));
            const ge = M.map((ve) => _.get(ve.contours[0]));
            let Ie = !1;
            const Se = M.map((ve) => !!ve.circle);
            if (ge.some(Boolean) || Se.some(Boolean) && !Se.every(Boolean)) {
              const ve = oe.map((xe, Oe) => Se[Oe] ? [0] : ge[Oe] ?? xe.map((De, Fe) => Fe));
              if (ve.every((xe) => xe.length === ve[0].length))
                ve[0].length > 1 && (oe = Ce(oe, ve), Ie = !0);
              else {
                const xe = de(oe, ve);
                xe && (oe = Ce(xe.rings, xe.starts, xe.at, oe.map((Oe) => Oe.length)), Ie = !0);
              }
            }
            const Ae = A.ruled !== !0 && M.length > 2, Pe = oe.map((ve) => ve[0][2]), _e = Pe.every((ve, xe) => xe === 0 || ve > Pe[xe - 1]) || Pe.every((ve, xe) => xe === 0 || ve < Pe[xe - 1]);
            if (A.startPoint !== void 0 || A.endPoint !== void 0 || !_e) {
              if (Ae)
                return k("smooth loft with point ends or sections out of order");
              const ve = [A.startPoint, A.endPoint].map((xe) => {
                if (xe === void 0)
                  return;
                const [Oe, De, Fe] = q(xe);
                return V === "XY" ? [Oe, De, Fe] : V === "YZ" ? [De, Fe, Oe] : [Oe, Fe, -De];
              });
              return Q(be(Ee(oe, ve[0], ve[1])));
            }
            if (Ie)
              return Q(be(`${Ae ? "smoothLoft" : "loft"}([${oe.map((ve) => `[${ve.map((xe) => Xe(xe)).join(", ")}]`).join(", ")}])`));
            if (new Set(oe.map((ve) => ve.length)).size !== 1) {
              const ve = oi(oe);
              return ve ? (oe = ve.map((xe) => xe.map((Oe) => [...Oe])), Q(be(`${Ae ? "smoothLoft" : "loft"}([${oe.map((xe) => `[${xe.map((Oe) => Xe(Oe)).join(", ")}]`).join(", ")}])`))) : k("loft sections with different point counts that the polar rule cannot match");
            }
            const ze = oe.map((ve) => ve.map((xe) => xe.map((Oe) => Number(ye(Oe))))), Be = JSON.stringify(Ns(oe)) !== JSON.stringify(Ns(ze));
            return Q(be(`${Ae ? "smoothLoft" : "loft"}([${oe.map((ve) => `[${ve.map((xe) => Be ? `[${xe.map(Vn).join(", ")}]` : Xe(xe)).join(", ")}]`).join(", ")}], {pairing: "closest"})`));
          }
        }
        return k($.replace("Sketch.", "sketch."));
      }
      if (x instanceof Vt) {
        switch ($) {
          case "Shape.translate": {
            const m = Array.isArray(c[0]) ? q(c[0]) : [0, 1, 2].map((A) => O(c[A] ?? 0));
            return Q(`move(${Xe(m)}, ${x.source})`, x.color, void 0, x.frame && { min: x.frame.min.map((A, S) => A + m[S]), max: x.frame.max.map((A, S) => A + m[S]) });
          }
          case "Shape.rotate":
            return me(x, q(c[0]), ne(c[1]), c[2]);
          case "Shape.rotateX":
            return me(x, [1, 0, 0], ne(c[0]), c[1]);
          case "Shape.rotateY":
            return me(x, [0, 1, 0], ne(c[0]), c[1]);
          case "Shape.rotateZ":
            return me(x, [0, 0, 1], ne(c[0]), c[1]);
          case "Shape.alongAxis": {
            const m = q(c[0]), A = Math.hypot(...m);
            A < 1e-12 && C(h("Transform axis must be nonzero"));
            const [S, M, P] = m.map((T) => T / A);
            return P > 1 - 1e-12 ? x : P < -1 + 1e-12 ? me(x, [1, 0, 0], 180) : me(x, [-M, S, 0], Math.acos(P) * 180 / Math.PI);
          }
          case "Shape.scale": {
            const m = Array.isArray(c[0]) ? q(c[0]) : c.length >= 3 ? c.slice(0, 3).map(O) : Array(3).fill(O(c[0]));
            return m.every((A) => A === 1) ? x : Q(`scale(${Xe(m)}, ${x.source})`, x.color);
          }
          case "Shape.color":
            return typeof c[0] != "string" ? k("color value") : Q(x.source, c[0], x.op, x.frame);
          case "Shape.union":
          case "Shape.subtract":
          case "Shape.intersect": {
            const m = c.flat().map(ae);
            if (!m.length)
              return x;
            const A = $.slice(6);
            if (A === "intersect")
              return Q(`intersect(${[x, ...m].map((T) => T.source).join(", ")})`, x.color);
            const S = x.op?.kind === A ? x.op.items : [x.source], M = m.flatMap((T) => A === "union" && T.op?.kind === "union" ? T.op.items : [T.source]), P = [...S, ...M];
            return Q(`${A}(${P.join(", ")})`, x.color, { kind: A, items: P });
          }
          case "Shape.hole":
          case "Shape.holes":
          case "Shape.threadedHole": {
            const m = $.slice(6), A = Xo(x, c[0]), S = ["diameter", "depth", "name", "counterbore", "countersink", "drillPoint", "thread", "upToFace", "enabled"], M = re(c[1], $ === "Shape.hole" ? ["u", "v", "at", ...S] : $ === "Shape.holes" ? ["positions", ...S] : ["u", "v", "spec", "depth", "name", "modeled"], m), P = m === "holes" ? "holes" : "hole", T = [`${P}${++E[P]}`, ...typeof M.name == "string" ? [M.name] : []];
            if (M.enabled === !1)
              return x;
            if (M.enabled !== void 0 && M.enabled !== !0)
              return k(`${m} option enabled`);
            const U = $ === "Shape.holes" ? z(M.positions).map((De) => I(De) ? [O(De.u ?? 0), O(De.v ?? 0)] : k("holes position")) : [[O(M.u ?? 0), O(M.v ?? 0)]];
            let V;
            if ($ === "Shape.threadedHole" || M.thread !== void 0 && M.thread !== !1) {
              const De = $ === "Shape.threadedHole" ? /^M(\d+(?:\.\d+)?)(?:x(\d+(?:\.\d+)?))?$/.exec(String(M.spec)) : null, Fe = I(M.thread) ? M.thread : W();
              if ($ === "Shape.threadedHole" && !De)
                return k(`thread ${String(M.spec)}`);
              if (M.modeled === !0 || Fe.modeled === !0)
                return k("modelled thread in a hole");
              V = De ? Number(De[1]) : O(M.diameter);
              const et = nl[`M${V}`]?.pitch, xt = De?.[2] ? Number(De[2]) : Fe.pitch === void 0 ? et : O(Fe.pitch);
              if (!xt)
                return k(`thread pitch of M${V}`);
              V -= 1.0825 * xt, l.add(h("Tapped holes are drilled to the thread’s minor diameter; the thread itself is not modelled"));
            } else
              V = O(M.diameter);
            V > 0 || C(h("Expected a positive kernelCAD hole diameter"));
            const G = M.upToFace === void 0 && (M.depth === void 0 || M.depth === "through"), he = G || M.upToFace !== void 0 ? void 0 : O(M.depth);
            he !== void 0 && !(he > 0) && C(h("Expected a positive kernelCAD hole depth"));
            const be = { diameter: V };
            if (M.counterbore !== void 0) {
              const De = re(M.counterbore, ["diameter", "depth"], "counterbore"), Fe = O(De.diameter), et = O(De.depth);
              Fe > V && et > 0 || C(h("A kernelCAD counterbore must be wider than its hole")), be.counterbore = { diameter: Fe, depth: et };
            }
            if (M.countersink !== void 0) {
              const De = re(M.countersink, ["diameter", "angleDeg"], "countersink"), Fe = O(De.diameter), et = Math.tan(O(De.angleDeg ?? 90) * Math.PI / 360);
              Fe > V && et > 0 || C(h("A kernelCAD countersink must be wider than its hole")), be.countersink = { diameter: Fe, slope: et };
            }
            if (M.drillPoint !== void 0 && M.drillPoint !== !1) {
              he === void 0 && C(h("A kernelCAD drill point needs a numeric depth"));
              const De = M.drillPoint === !0 ? W() : re(M.drillPoint, ["angleDeg"], "drillPoint");
              be.tip = V / 2 / Math.tan(O(De.angleDeg ?? 118) * Math.PI / 360);
            }
            if (Zo(x, m, c[0], !!A && M.at === void 0 && M.upToFace === void 0)) {
              const De = M.at === void 0 ? void 0 : I(M.at) ? (() => {
                const Fe = re(M.at, ["angleDeg", "z"], "hole at");
                return { angle: O(Fe.angleDeg), z: O(Fe.z) };
              })() : q(M.at);
              return Qo(x, { face: St(c[0], m), owners: T, hole: be, ...De ? { at: De } : { positions: U }, ...he !== void 0 ? { depth: he } : {}, ...M.upToFace === void 0 ? {} : { upTo: St(M.upToFace, m) } });
            }
            const { frame: oe, n: ge, sign: Ie, ua: Se, va: Ae } = A, Pe = oe.max[ge] - oe.min[ge], _e = he ?? Pe, ze = Math.min(_e, Pe), Be = wu(be, ze, 1, _e >= Pe ? 1 : 0), ve = [0, 0, 0];
            ve[ge] = -Ie;
            const xe = U.flatMap(([De, Fe]) => {
              const et = [0, 0, 0];
              et[Se] = (oe.min[Se] + oe.max[Se]) / 2 + De, et[Ae] = (oe.min[Ae] + oe.max[Ae]) / 2 + Fe, et[ge] = Ie > 0 ? oe.max[ge] : oe.min[ge], (et[Se] < oe.min[Se] || et[Se] > oe.max[Se] || et[Ae] < oe.min[Ae] || et[Ae] > oe.max[Ae]) && C(h("kernelCAD hole centre lies off its face"));
              const xt = Be.map((Lt) => `move(${Xe(et)}, ${Go(ge, Ie, Lt)})`);
              return u.push({ origin: xt[0], labels: xu(be, T, et, ve, ze, _e >= Pe) }), xt;
            }), Oe = [...x.op?.kind === "subtract" ? x.op.items : [x.source], ...xe];
            return Q(`subtract(${Oe.join(", ")})`, x.color, { kind: "subtract", items: Oe }, oe);
          }
          case "Shape.cutout":
          case "Shape.pad": {
            const m = $ === "Shape.pad", A = $.slice(6), S = c[0], M = re(c[1], ["face", "depth", "name", "enabled", "upToFace"], A);
            if (!(S instanceof Ge))
              return k(`${A} of something other than a closed profile`);
            const P = m ? [] : [`cutout${++E.cutout}`, ...typeof M.name == "string" ? [M.name] : []];
            if (M.enabled === !1)
              return x;
            if (M.enabled !== void 0 && M.enabled !== !0)
              return k(`${A} option enabled`);
            const T = Xo(x, M.face), U = !m && M.upToFace === void 0 && (M.depth === void 0 || M.depth === "through"), V = U || M.upToFace !== void 0 ? void 0 : O(M.depth);
            if (V !== void 0 && !(V > 0) && C(h("Expected a positive kernelCAD hole depth")), Zo(x, A, M.face, !!T && M.upToFace === void 0))
              return Qo(x, { face: St(M.face, A), owners: P, profile: j(S), outlines: S.expression ? [] : S.contours, ...m ? { pad: m } : {}, ...V !== void 0 ? { depth: V } : {}, ...M.upToFace === void 0 ? {} : { upTo: St(M.upToFace, A) } });
            const { frame: G, n: he, sign: be, ua: oe, va: ge } = T, Ie = G.max[he] - G.min[he], Se = V ?? Ie + 1, Ae = [0, 0, 0];
            Ae[oe] = (G.min[oe] + G.max[oe]) / 2, Ae[ge] = (G.min[ge] + G.max[ge]) / 2, Ae[he] = be > 0 ? G.max[he] : G.min[he];
            const Pe = `extrudeProfile(${ye(Se + (m ? 0.01 : 1))}, ${j(S)})`, _e = `move(${Xe(Ae)}, ${Go(he, be, `move(${Xe([0, 0, m ? -0.01 : -Se])}, ${Pe})`)})`;
            if (m)
              return Q(`union(${[...x.op?.kind === "union" ? x.op.items : [x.source], _e].join(", ")})`, x.color);
            const ze = [0, 0, 0];
            ze[he] = be;
            const { u: Be } = vu(ze), ve = [ze[1] * Be[2] - ze[2] * Be[1], ze[2] * Be[0] - ze[0] * Be[2], ze[0] * Be[1] - ze[1] * Be[0]];
            S.expression || u.push({ origin: _e, labels: ku(P, S.contours, Ae, Be, ve, ze.map((Oe) => -Oe), Math.min(Se, Ie), Se >= Ie) });
            const xe = [...x.op?.kind === "subtract" ? x.op.items : [x.source], _e];
            return Q(`subtract(${xe.join(", ")})`, x.color, { kind: "subtract", items: xe }, G);
          }
          case "Shape.fillet":
          case "Shape.chamfer":
          case "Shape.shell":
          case "Shape.draft":
            return n.features ? _a(x, $.slice(6), c) : k($.replace("Shape.", "shape."));
          case "Shape.bend":
            return n.features ? Ba(x, c) : k("shape.bend");
          case "Shape.flattenPattern":
            return k("shape.flattenPattern (leave it out: sheetmetal flat unfolds the converted part)");
          case "Shape.finish": {
            const m = I(c[1]) ? c[1] : W();
            return l.add(h`Ignored kernelCAD metadata ${$.slice(6)}()`), typeof m.color == "string" ? Q(x.source, m.color, x.op, x.frame) : x;
          }
          case "Shape.mirror":
            return Q(`union(${x.source}, ${ot(x, He(c[0], "mirror"))})`, x.color);
          case "Shape.reflect":
            return Q(ot(x, He(c[0], "reflect")), x.color);
          case "Shape.patternLinear":
          case "Shape.patternGrid":
          case "Shape.patternCircular": {
            const m = [], A = (P) => m.push(P.every((T) => T === 0) ? x.source : `move(${Xe(P)}, ${x.source})`), S = (P) => {
              const T = O(P);
              return (!Number.isInteger(T) || T < 1) && C(h("Expected a whole kernelCAD pattern count")), T;
            }, M = (P) => {
              const T = re(P, ["count", "direction", "spacing"], "pattern"), U = q(T.direction), V = O(T.spacing);
              return { n: S(T.count), step: U.map((G) => G * V) };
            };
            if ($ === "Shape.patternLinear") {
              const { n: P, step: T } = M(c[0]);
              for (let U = 0; U < P; U++)
                A(T.map((V) => V * U));
            } else if ($ === "Shape.patternGrid") {
              const P = re(c[0], ["x", "y"], "patternGrid"), T = M(P.x), U = M(P.y);
              for (let V = 0; V < T.n; V++)
                for (let G = 0; G < U.n; G++)
                  A(T.step.map((he, be) => he * V + U.step[be] * G));
            } else {
              const P = re(c[0], ["count", "axis", "angleDeg", "pivot"], "patternCircular"), T = S(P.count), U = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], "-X": [-1, 0, 0], "-Y": [0, -1, 0], "-Z": [0, 0, -1] }, V = typeof P.axis == "string" ? U[P.axis] ?? k("pattern axis") : q(P.axis), G = O(P.angleDeg ?? 360);
              for (let he = 0; he < T; he++)
                m.push(he ? me(x, V, G / T * he, P.pivot).source : x.source);
            }
            return m.length === 1 ? x : Q(`union(${m.join(", ")})`, x.color, { kind: "union", items: m });
          }
          // The half space of a plane as a block far larger than any part within the CAD Script limits.
          case "Shape.splitByPlane": {
            const m = q(c[0]), A = Math.hypot(...m), S = O(c[1]);
            A < 1e-12 && C(h("Transform axis must be nonzero"));
            const M = m.map((V) => V / A), P = 2e4, T = Q(`move([0, 0, ${P / 2}], box(${P}, ${P}, ${P}))`), U = `move(${Xe(M.map((V) => V * S / A))}, ${nt(new tt("Shape.alongAxis", T), [M]).source})`;
            return [Q(`intersect(${x.source}, ${U})`, x.color), Q(`subtract(${x.source}, ${U})`, x.color)];
          }
          case "Shape.split": {
            const m = ae(c[0]), A = re(c[1], ["keep"], "split");
            return A.keep === "intersection" ? Q(`intersect(${x.source}, ${m.source})`, x.color) : A.keep === "a_only" ? Q(`subtract(${x.source}, ${m.source})`, x.color) : A.keep === "b_only" ? Q(`subtract(${m.source}, ${x.source})`, m.color) : k("shape.split that keeps all parts");
          }
          case "Shape.recenter": {
            const m = re(c[0], ["x", "y", "z"], "recenter"), A = gn(x, "shape.recenter");
            return nt(new tt("Shape.translate", x), ["x", "y", "z"].map((S, M) => m[S] === !1 ? 0 : -(A.min[M] + A.max[M]) / 2));
          }
          case "Shape.seatOnFloor": {
            const m = re(c[0], ["center"], "seatOnFloor"), A = gn(x, "shape.seatOnFloor"), S = m.center !== !1;
            return nt(new tt("Shape.translate", x), [S ? -(A.min[0] + A.max[0]) / 2 : 0, S ? -(A.min[1] + A.max[1]) / 2 : 0, -A.min[2]]);
          }
          case "Shape.boundingBox": {
            if (re(c[0], ["exact"], "boundingBox").exact !== !0)
              return k("shape.boundingBox without { exact: true } (padded kernel bounds)");
            if ($n.test(x.source))
              return k("shape.boundingBox after a fillet, chamfer, shell or draft");
            let A;
            try {
              A = Zt({ version: gr, language: "brickwright-cad-script", parameters: {}, source: ro(x.source) }).shape;
            } catch {
              return k("shape.boundingBox of a part over the CAD Script limits");
            }
            const S = Zs(A), M = (U, V, G) => U === void 0 ? new ln(V, G) : Number(ye(U)), P = (U) => S.min.map((V, G) => V === void 0 || S.max[G] === void 0 ? new ln(-1 / 0, 1 / 0) : Number(ye(U(V, S.max[G])))), T = W();
            return T.min = S.min.map((U, V) => M(U, S.limit.min[V], 1 / 0)), T.max = S.max.map((U, V) => M(U, -1 / 0, S.limit.max[V])), T.size = P((U, V) => V - U), T.center = P((U, V) => (U + V) / 2), T;
          }
          case "Shape.name":
          case "Shape.label":
          case "Shape.material":
          case "Shape.tag":
          case "Shape.datum":
          case "Shape.tolerance":
          case "Shape.dimension":
            return l.add(h`Ignored kernelCAD metadata ${$.slice(6)}()`), x;
        }
        return k($.replace("Shape.", "shape."));
      }
      if (x instanceof zn) {
        switch ($) {
          case "Assembly.part": {
            const m = c[0];
            if (typeof m != "string")
              return k("part name");
            const A = c[1] instanceof Jn ? nt(c[1], []) : c[1];
            if (A instanceof zn)
              return k("nested assembly");
            if (I(c[2]) && c[2].connect !== void 0)
              return k("assembly part option connect");
            const S = I(c[2]) && c[2].at !== void 0 ? nt(new tt("Shape.translate", ae(A)), [q(c[2].at)]) : ae(A);
            return x.parts.push({ name: m, shape: S }), x;
          }
          case "Assembly.model":
            return x;
          // Connectors only name frames for mates; a mate at pose 0 is the as-built placement, so both
          // leave the converted geometry unchanged. Another pose would move parts and is refused.
          case "Assembly.connector":
            return l.add(h`Ignored kernelCAD assembly ${$.slice(9)}(); parts keep their authored placement`), x;
          case "Assembly.mate": {
            const m = c.find(I);
            if (m && m.pose !== void 0 && O(m.pose) !== 0)
              return k("assembly.mate with a nonzero pose");
          }
          // falls through
          case "Assembly.place":
            return l.add(h`Ignored kernelCAD assembly ${$.slice(9)}(); parts keep their authored placement`), x;
        }
        return k($.replace("Assembly.", "assembly."));
      }
      if (Array.isArray(x)) {
        const m = x, A = c[0];
        switch ($) {
          case "array.push":
            return ee([...m, ...c]), m.push(...c), m.length;
          case "array.concat":
            return ee(m.concat(...c.map((S) => Array.isArray(S) ? S : [S])));
          case "array.slice":
            return m.slice(c[0] === void 0 ? 0 : O(c[0]), c[1] === void 0 ? void 0 : O(c[1]));
          case "array.map":
            return m.map((S, M) => nt(A, [S, M, m]));
          case "array.flatMap":
            return ee(m.flatMap((S, M) => {
              const P = nt(A, [S, M, m]);
              return Array.isArray(P) ? P : [P];
            }));
          case "array.forEach":
            m.forEach((S, M) => nt(A, [S, M, m]));
            return;
          case "array.filter":
            return m.filter((S, M) => nt(A, [S, M, m]));
          case "array.some":
            return m.some((S, M) => nt(A, [S, M, m]));
          case "array.every":
            return m.every((S, M) => nt(A, [S, M, m]));
          case "array.find":
            return m.find((S, M) => nt(A, [S, M, m]));
          case "array.findIndex":
            return m.findIndex((S, M) => nt(A, [S, M, m]));
          case "array.splice": {
            const S = O(c[0]), M = c.length > 1 ? O(c[1]) : m.length;
            return ee([...m, ...c.slice(2)]), m.splice(S, M, ...c.slice(2));
          }
          case "array.reduce": {
            let S = c.length > 1 ? c[1] : m[0];
            for (let M = c.length > 1 ? 0 : 1; M < m.length; M++)
              S = nt(A, [S, m[M], M, m]);
            return S;
          }
          case "array.includes":
            return m.includes(c[0]);
          case "array.indexOf":
            return m.indexOf(c[0]);
          case "array.join":
            return m.map(String).join(c[0] === void 0 ? "," : String(c[0]));
          case "array.flat":
            return ee(m.flat());
          case "array.reverse":
            return m.reverse();
          case "array.at":
            return m.at(O(c[0]));
          case "array.fill":
            return m.fill(c[0]);
          case "array.entries":
            return m.map((S, M) => [M, S]);
          case "array.unshift":
            return ee([...c, ...m]), m.unshift(...c), m.length;
          case "array.sort":
            return A === void 0 ? !m.every((S) => typeof S == "number") && !m.every((S) => typeof S == "string") ? k("sort without comparator") : m.sort() : m.sort((S, M) => O(nt(A, [S, M])));
        }
      }
      if (typeof x == "string") {
        const m = x;
        switch ($) {
          case "string.startsWith":
            return m.startsWith(String(c[0]));
          case "string.endsWith":
            return m.endsWith(String(c[0]));
          case "string.includes":
            return m.includes(String(c[0]));
          case "string.toUpperCase":
            return m.toUpperCase();
          case "string.toLowerCase":
            return m.toLowerCase();
          case "string.trim":
            return m.trim();
          case "string.slice":
            return m.slice(c[0] === void 0 ? 0 : O(c[0]), c[1] === void 0 ? void 0 : O(c[1]));
          case "string.padStart":
            return m.padStart(O(c[0]), c[1] === void 0 ? " " : String(c[1]));
          case "string.split":
            return m.split(String(c[0]));
          case "string.replace":
          case "string.replaceAll":
            return typeof c[0] != "string" || typeof c[1] != "string" ? k(`${$} with a non-string pattern or replacement`) : $ === "string.replace" ? m.replace(c[0], c[1]) : m.replaceAll(c[0], c[1]);
        }
      }
      if ($ === "number.toFixed")
        return O(x).toFixed(c[0] === void 0 ? 0 : O(c[0]));
      if (typeof x == "number" && $.startsWith("number.")) {
        const m = x, A = () => O(c[0]);
        switch ($) {
          case "number.add":
            return m + A();
          case "number.subtract":
            return m - A();
          case "number.multiply":
            return m * A();
          case "number.divide":
            return m / A();
          case "number.negate":
            return -m;
          case "number.abs":
            return Math.abs(m);
          case "number.min":
            return Math.min(m, A());
          case "number.max":
            return Math.max(m, A());
          case "number.clamp":
            return Math.max(A(), Math.min(O(c[1]), m));
        }
      }
      if (x instanceof Qr && $ === "pattern.test") {
        const m = String(c[0]);
        return m.length > 256 ? k("long regular-expression subject") : x.regex.test(m);
      }
      if (x instanceof eo) {
        const m = x.map, A = (S) => typeof S != "string" && typeof S != "number" ? k("Map key") : S;
        switch ($) {
          case "map.get":
            return m.get(A(c[0]));
          case "map.has":
            return m.has(A(c[0]));
          case "map.set":
            return m.size >= Ze.arrayItems && C(h("kernelCAD array limit exceeded"), void 0, "resource-limit"), m.set(A(c[0]), c[1]), x;
          case "map.keys":
            return [...m.keys()];
          case "map.values":
            return [...m.values()];
          case "map.entries":
            return [...m.entries()].map(([S, M]) => [S, M]);
          case "map.forEach":
            m.forEach((S, M) => nt(c[0], [S, M]));
            return;
        }
      }
      return k($);
    } finally {
      r--;
    }
  }
  const Lr = ke(L.body, f), ts = typeof p?.license == "string" ? p.license : n.ownWork ? "" : "CC-BY-4.0", yn = (a) => typeof a == "string" && a.trim() ? a : void 0, _r = ts ? Ro(ts, yn(p?.title) ?? yn(p?.name) ?? h("kernelCAD script"), n) : void 0, Ua = L.body.at(-1), It = Lr instanceof no ? Lr.value : !Lr && Ua?.type === "ExpressionStatement" && i instanceof Vt ? i : void 0, ns = (Array.isArray(It) && It.length && It.every((a) => a instanceof Vt) ? It.map((a, c) => ({ name: `part ${c + 1}`, shape: a })) : I(It) && Object.keys(It).length && Object.values(It).every((a) => a instanceof Vt) ? Object.entries(It).map(([a, c]) => ({ name: a, shape: c })) : void 0) ?? (It instanceof zn ? It.parts : It instanceof Vt ? [{ name: typeof p?.name == "string" ? p.name : "model", shape: It }] : C(h("kernelCAD source must return a shape or an assembly model"))), Fr = [], Br = [], rs = [], Ur = ns.some((a) => $n.test(a.shape.source));
  for (const a of ns) {
    if (Ur && rs.push({ name: a.name, ...a.shape.color ? { color: a.shape.color } : {}, expression: a.shape.source }), $n.test(a.shape.source))
      continue;
    const c = { version: gr, language: "brickwright-cad-script", parameters: {}, source: ro(a.shape.source) };
    try {
      Zt(c).usesLoft || (c.version = 1), Fr.push({ name: a.name, ...a.shape.color ? { color: a.shape.color } : {}, program: c });
    } catch ($) {
      Br.push({ name: a.name, reason: $ instanceof Error ? $.message : String($) });
    }
  }
  !Fr.length && !Ur && C(h`No kernelCAD part fits the CAD Script limits: ${Br[0]?.reason ?? ""}`, void 0, "resource-limit");
  const wn = (a) => typeof a == "string" ? a : void 0;
  return { ...wn(p?.name) ? { name: wn(p?.name) } : {}, ...wn(p?.title) ? { title: wn(p?.title) } : {}, ...wn(p?.description) ? { description: wn(p?.description) } : {}, license: _r?.id ?? "", ..._r ? { terms: _r } : {}, ...yn(p?.author) ? { author: yn(p?.author) } : {}, .../^https:\/\/\S+$/.test(yn(p?.source) ?? "") ? { sourceUrl: yn(p?.source) } : {}, parts: Fr, skippedParts: Br, warnings: [...l], parameters: { ...b }, ...Ur ? { features: d, featureParts: rs, labels: { births: u, aliases: y, ids: v } } : {} };
}
const Nu = (e) => typeof e == "string" && /^#[0-9a-fA-F]{6}$/.test(e);
function Pu(e, t, n = {}) {
  const o = {}, r = new Map(e.params.map((i) => [i.name, i])), s = (i, l) => {
    const d = r.get(i);
    d && (d.type === "number" && typeof l == "number" && Number.isFinite(l) ? o[i] = Math.min(d.max, Math.max(d.min, l)) : d.type === "color" && Nu(l) ? o[i] = l.toLowerCase() : (d.type === "choice" && typeof l == "string" && d.choices.includes(l) || d.type === "boolean" && typeof l == "boolean") && (o[i] = l));
  };
  for (const i of e.params)
    o[i.name] = i.default;
  if (t !== void 0) {
    const i = e.presets[t];
    if (!i)
      throw new Error(h`Unknown preset ${t}`);
    for (const [l, d] of Object.entries(i))
      s(l, d);
  }
  for (const [i, l] of Object.entries(n))
    s(i, l);
  return o;
}
async function Ru(e, t) {
  if (await Dn(new TextEncoder().encode(e.script)) !== e.scriptSha256)
    throw new Error(h("Model catalog file does not match its SHA-256"));
  const n = Tu(e.script, t);
  if (n.license !== "CC0-1.0")
    throw new Error(h`kernelCAD content licence ${n.license} is not accepted; only CC0-1.0 and MIT models can be imported`);
  return n;
}
function Lu(e, t, n) {
  const { commit: o, committedOn: r, repository: s } = e.source, i = e.kits.find((d) => d.id === t.kit), l = `${s}/blob/${o}/${n.path}`;
  return {
    id: `kcad-${t.kit}-${t.id}`.slice(0, 96),
    version: `${s.split("/").pop()}@${o.slice(0, 12)}`,
    title: t.title,
    author: "CrispCAD kernel lab catalog contributors",
    sourceUrl: l,
    sourceRevision: { repositoryUrl: s, commit: o },
    licence: {
      spdx: "CC0-1.0",
      scope: "asset",
      attribution: `“${t.title}” (${i?.title ?? t.kit} kit) from the CrispCAD kernel lab model catalog, ${n.path} at ${o}. Dedicated to the public domain under CC0-1.0, as declared by the model's meta().`,
      evidenceUrl: l,
      capturedOn: r,
      review: "accepted",
      reviewer: "Catalog build licence gate (scripts/build-kcad-catalog.mjs): the lab index and meta() declare CC0-1.0"
    },
    original: { url: l, format: "kcad-ts", sha256: n.sourceSha256, bytes: n.sourceBytes },
    derivatives: [],
    modificationNotes: "TypeScript annotations and comments stripped when the catalog was built; the script is converted by the bounded interpreter to editable CAD Script (an evaluated snapshot at the chosen parameters), one code body per assembly part.",
    conversion: { sourceUnits: "mm", unitAssumption: "Catalog models are authored in millimetres with Z up.", sourceUpAxis: "Z", toMillimetresZUp: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }
  };
}
const ai = "#76b7ce", ci = (e) => {
  if (!e)
    return ai;
  const t = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(e);
  return t ? `#${t[1]}${t[1]}${t[2]}${t[2]}${t[3]}${t[3]}`.toLowerCase() : /^#[0-9a-f]{6}$/i.test(e) ? e.toLowerCase() : ai;
};
function _u(e, t, n = {}) {
  const o = Me(), r = {}, s = [];
  if (e.features && !n.built)
    throw new Error(h("This kernelCAD script uses fillets, chamfers, shells or drafts, which need the exact kernel."));
  let i = n.provenance ? n.provenance.asset.licence.review === "declared" ? Xn : 5 : 4;
  const l = (u) => {
    u.version === 2 && (i = Math.max(i, 42)), ea(u) && (i = Math.max(i, 43)), ta(u) && (i = Math.max(i, 46));
  }, d = (u, y) => y === 1 ? t : `${t} · ${u}`;
  for (const u of n.built ?? []) {
    i = Math.max(i, Fi, ...Object.values(u.nodes).some((y) => y.kind === "exact-feature" && ol(y.edges)) ? [po] : [], ...Object.values(u.nodes).some((y) => y.kind === "exact-feature" && Ui(y)) || Ei({ nodes: u.nodes }) ? [$r] : [], ...Object.values(u.nodes).some((y) => y.kind === "exact-feature" && Bi(y)) ? [_i] : []);
    for (const [y, v] of Object.entries(u.nodes)) {
      const E = y === u.root, C = { ...v, ...E ? { name: d(u.name, n.built.length), color: ci(u.color) } : {}, ...n.provenance ? { provenance: [o] } : {} };
      C.kind === "code" && l(C.program), r[y] = C;
    }
    s.push(u.root);
  }
  for (const u of n.built ? [] : e.parts) {
    const y = Me(), v = n.header ? { ...u.program, source: `${n.header}${u.program.source}` } : u.program;
    l(v), r[y] = { id: y, kind: "code", program: v, name: d(u.name, e.parts.length), color: ci(u.color), transform: rt(), ...n.provenance ? { provenance: [o] } : {} }, s.push(y);
  }
  return {
    format: "brickwright-cad",
    id: Me(),
    version: i,
    title: t,
    units: "mm",
    roots: s,
    nodes: r,
    ...n.provenance ? { provenance: { version: 1, records: [{ id: o, ...n.provenance }] } } : {}
  };
}
const wa = 8 * 1024 * 1024, dr = (e) => !!e && typeof e == "object" && !Array.isArray(e);
function Fu(e, t, n = {}) {
  const o = (C) => new Error(h`The credits in this 3MF (Metadata/attribution.json) are damaged: ${C}. Nothing was imported, so that no credit is lost.`);
  if (e.byteLength > wa)
    throw o(h("too large"));
  let r;
  try {
    r = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(e));
  } catch {
    throw o(h("not readable JSON"));
  }
  if (!dr(r) || r.format !== "brickwright-model-attribution")
    return;
  if (r.version !== 1 || !Array.isArray(r.records) || !r.records.length || r.records.length > 1e3)
    throw o(h("unknown version or no records"));
  let s;
  try {
    const C = r.records.map((k) => dr(k) ? k.id : void 0);
    sl({ version: Xn, nodes: { body: { provenance: C } }, provenance: { version: 1, records: r.records } }), s = structuredClone(r.records);
  } catch (C) {
    throw o(C instanceof Error ? C.message.slice(0, 300) : String(C));
  }
  const i = [];
  for (const { asset: C } of s) {
    const k = Ro(C.licence.spdx, C.title, { nonCommercial: !0 });
    k.nonCommercial && i.push(`${C.title} (${k.id})`), C.licence.review = "declared", C.licence.reviewer = "Stated by the imported 3MF; not verified again";
  }
  if (i.length && !n.nonCommercial)
    throw new Po([...new Set(i)], "import");
  const l = new Set(s.map((C) => C.id)), d = [...l], u = dr(r.output) ? r.output : {}, y = u.sha256 !== t, v = /* @__PURE__ */ new Map();
  let E = !y && Array.isArray(r.objects);
  if (E)
    for (const C of r.objects) {
      if (!dr(C) || !Number.isSafeInteger(C.object) || !Array.isArray(C.provenanceIds) || !C.provenanceIds.every((k) => typeof k == "string" && l.has(k))) {
        E = !1;
        break;
      }
      v.set(String(C.object), [...new Set(C.provenanceIds)]);
    }
  return { records: s, changed: y, recordsOf: (C) => E ? v.get(C) ?? d : d };
}
function Bu(e) {
  e = e.filter((s) => !s.reference && !s.hole);
  const t = e.reduce((s, i) => s + i.indices.length / 3, 0);
  if (!t)
    throw new Error(h("The design has no solid triangles to export"));
  const n = new Uint8Array(84 + t * 50), o = new DataView(n.buffer);
  n.set(new TextEncoder().encode("Brickwright CAD | millimetres")), o.setUint32(80, t, !0);
  let r = 84;
  for (const s of e)
    for (let i = 0; i < s.indices.length; i += 3) {
      const l = [0, 1, 2].map((E) => Array.from(s.positions.subarray(s.indices[i + E] * 3, s.indices[i + E] * 3 + 3))), d = l[1].map((E, C) => E - l[0][C]), u = l[2].map((E, C) => E - l[0][C]), y = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], v = Math.hypot(...y) || 1;
      [...y.map((E) => E / v), ...l.flat()].forEach((E, C) => o.setFloat32(r + C * 4, E, !0)), r += 50;
    }
  return n;
}
function xa(e) {
  if (e.byteLength > 16 * 1024 * 1024)
    throw new Error(h("STL exceeds 16 MiB"));
  const t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = [], o = e.length >= 84 ? t.getUint32(80, !0) : 0;
  if (o && e.length === 84 + o * 50)
    for (let s = 0; s < o; s++)
      for (let i = 0; i < 9; i++)
        n.push(t.getFloat32(84 + s * 50 + 12 + i * 4, !0));
  else {
    const s = new TextDecoder().decode(e);
    if (!/^\s*solid\b/i.test(s) || !/endsolid/i.test(s))
      throw new Error(h("Not a valid binary or ASCII STL"));
    const i = [...s.matchAll(/\bvertex\s+([^\s]+)\s+([^\s]+)\s+([^\s]+)/gi)];
    for (const l of i)
      n.push(Number(l[1]), Number(l[2]), Number(l[3]));
  }
  if (n.length < 36 || n.length % 9 || n.length > 75e4 || n.some((s) => !Number.isFinite(s) || Math.abs(s) > 1e6))
    throw new Error(h("STL has invalid or excessive triangle data"));
  const r = ka(n);
  return { positions: n, indices: Array.from({ length: n.length / 3 }, (s, i) => i), ...r ? { reoriented: r } : {} };
}
function ka(e) {
  const t = e.length / 9, n = (R) => `${e[3 * R]},${e[3 * R + 1]},${e[3 * R + 2]}`, o = /* @__PURE__ */ new Map(), r = (R) => {
    const L = n(R);
    let Z = o.get(L);
    return Z === void 0 && (Z = o.size, o.set(L, Z)), Z;
  }, s = Array.from({ length: t }, (R, L) => [r(3 * L), r(3 * L + 1), r(3 * L + 2)]), i = Array.from({ length: o.size }, (R, L) => L), l = (R) => {
    for (; i[R] !== R; )
      R = i[R] = i[i[R]];
    return R;
  };
  for (const [R, L, Z] of s)
    i[l(L)] = l(R), i[l(Z)] = l(R);
  const d = /* @__PURE__ */ new Map();
  if (s.forEach(([R], L) => {
    const Z = l(R), W = d.get(Z);
    W ? W.push(L) : d.set(Z, [L]);
  }), d.size < 2)
    return 0;
  const u = (R, L) => [e[9 * R + 3 * L], e[9 * R + 3 * L + 1], e[9 * R + 3 * L + 2]], y = (R) => {
    const L = /* @__PURE__ */ new Map();
    for (const Z of R)
      for (let W = 0; W < 3; W++) {
        const I = s[Z][W], O = s[Z][(W + 1) % 3], te = I < O ? `${I}|${O}` : `${O}|${I}`;
        L.set(te, (L.get(te) ?? 0) + 1);
      }
    return [...L.values()].every((Z) => Z === 2);
  }, v = (R) => {
    let L = 0;
    for (const Z of R) {
      const [W, I, O] = [0, 1, 2].map((te) => u(Z, te));
      L += W[0] * (I[1] * O[2] - I[2] * O[1]) - W[1] * (I[0] * O[2] - I[2] * O[0]) + W[2] * (I[0] * O[1] - I[1] * O[0]);
    }
    return L / 6;
  }, E = [0.8017837, 0.5345225, 0.2672612], C = (R, L) => {
    let Z = 0;
    for (const W of L) {
      const [I, O, te] = [0, 1, 2].map((g) => u(W, g)), ce = [O[0] - I[0], O[1] - I[1], O[2] - I[2]], ue = [te[0] - I[0], te[1] - I[1], te[2] - I[2]], z = [E[1] * ue[2] - E[2] * ue[1], E[2] * ue[0] - E[0] * ue[2], E[0] * ue[1] - E[1] * ue[0]], q = ce[0] * z[0] + ce[1] * z[1] + ce[2] * z[2];
      if (Math.abs(q) < 1e-12)
        continue;
      const ee = [R[0] - I[0], R[1] - I[1], R[2] - I[2]], Q = (ee[0] * z[0] + ee[1] * z[1] + ee[2] * z[2]) / q;
      if (Q < 0 || Q > 1)
        continue;
      const ae = [ee[1] * ce[2] - ee[2] * ce[1], ee[2] * ce[0] - ee[0] * ce[2], ee[0] * ce[1] - ee[1] * ce[0]], re = (E[0] * ae[0] + E[1] * ae[1] + E[2] * ae[2]) / q;
      re < 0 || Q + re > 1 || (ue[0] * ae[0] + ue[1] * ae[1] + ue[2] * ae[2]) / q > 1e-9 && Z++;
    }
    return Z % 2 === 1;
  }, k = [...d.values()].filter(y);
  let J = 0;
  for (const R of k) {
    const L = u(R[0], 0), Z = k.filter((W) => W !== R && C(L, W)).length;
    if (v(R) > 0 != (Z % 2 === 0)) {
      for (const W of R)
        for (let I = 0; I < 3; I++) {
          const O = 9 * W + 3 + I, te = 9 * W + 6 + I;
          [e[O], e[te]] = [e[te], e[O]];
        }
      J++;
    }
  }
  return J;
}
const li = (e) => e.replace(/[<>&"']/g, (t) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[t]), ui = (e) => /^#[0-9a-f]{6}$/i.test(e) ? e.toUpperCase() : "#CCCCCC";
function va(e, t = []) {
  if (e = e.filter((i) => !i.reference && !i.hole && i.indices.length > 0), !e.some((i) => i.indices.length))
    throw new Error(h("The design has no solid triangles to export"));
  const n = [...new Set(e.map((i) => ui(i.color)))], r = `<basematerials id="1">${n.map((i) => `<base name="${i}" displaycolor="${i}"/>`).join("")}</basematerials>` + e.map((i, l) => `<object id="${l + 2}" type="model" name="${li(i.name)}" pid="1" pindex="${n.indexOf(ui(i.color))}"><mesh><vertices>${Array.from({ length: i.positions.length / 3 }, (d, u) => `<vertex x="${i.positions[u * 3]}" y="${i.positions[u * 3 + 1]}" z="${i.positions[u * 3 + 2]}"/>`).join("")}</vertices><triangles>${Array.from({ length: i.indices.length / 3 }, (d, u) => `<triangle v1="${i.indices[u * 3]}" v2="${i.indices[u * 3 + 1]}" v3="${i.indices[u * 3 + 2]}"/>`).join("")}</triangles></mesh></object>`).join(""), s = `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">${t.map(([i, l]) => `<metadata name="${i}">${li(l)}</metadata>`).join("")}<resources>${r}</resources><build>${e.map((i, l) => `<item objectid="${l + 2}"/>`).join("")}</build></model>`;
  return Xt(s);
}
const Eo = '<?xml version="1.0"?>', Ao = "http://schemas.openxmlformats.org/package/2006/relationships";
function $a(e, t = "", n = {}) {
  return Lo({ "[Content_Types].xml": Xt(`${Eo}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>${t}</Types>`), "_rels/.rels": Xt(`${Eo}<Relationships xmlns="${Ao}"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`), "3D/3dmodel.model": e, ...n });
}
function Qf(e) {
  return $a(va(e));
}
const Co = Object.freeze({ credits: "Metadata/credits.txt", manifest: "Metadata/attribution.json" });
async function ed(e, t, n, o) {
  const r = [...new Set(n.records.map((E) => E.asset.author))].join("; "), s = [...new Set(n.records.map((E) => E.asset.licence.spdx))].join(", "), i = va(t, [
    ["Title", e.title],
    ["Application", "CrispCAD"],
    ["Copyright", `Contains sources by: ${r}`],
    ["LicenseTerms", `Contains sources under ${s}. Full credits, licences and changes: ${Co.credits} in this package.`]
  ]), l = await da(e, { filename: "3dmodel.model", format: "3mf", bytes: i, modificationNotes: o, rootIds: n.rootIds });
  l.objects = t.filter((E) => !E.reference && !E.hole && E.indices.length > 0).map((E, C) => ({ object: C + 2, provenanceIds: il(e, [E.id]).map((k) => k.id) }));
  const d = `${Ao}/mustpreserve`, { credits: u, manifest: y } = Co, v = $a(i, '<Default Extension="txt" ContentType="text/plain"/><Default Extension="json" ContentType="application/json"/>', {
    "3D/_rels/3dmodel.model.rels": Xt(`${Eo}<Relationships xmlns="${Ao}"><Relationship Target="/${u}" Id="credits" Type="${d}"/><Relationship Target="/${y}" Id="attribution" Type="${d}"/></Relationships>`),
    [u]: Xt(eu(l)),
    [y]: Xt(JSON.stringify(l, null, 2))
  });
  if (v.byteLength > 64 * 1024 * 1024)
    throw new Error(h("The 3MF with its attribution exceeds 64 MiB; no export was delivered."));
  return { bytes: v, sidecar: l };
}
async function td(e, t, n, o) {
  const r = Bu(t), s = await da(e, { filename: n, format: "stl", bytes: r, modificationNotes: o }), i = Xt(JSON.stringify(s, null, 2));
  if (r.byteLength + i.byteLength > 64 * 1024 * 1024)
    throw new Error(h("STL and attribution exceed 64 MiB; no export was delivered."));
  const l = Lo({ [n]: r, [`${n}.attribution.json`]: i });
  if (l.byteLength > 64 * 1024 * 1024)
    throw new Error(h("STL and attribution exceed 64 MiB; no export was delivered."));
  return l;
}
const Uu = "brickwright-stl-quality/1", Ir = 16 * 1024 * 1024, jn = 83333, oo = "[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?", zu = new RegExp(`^(${oo})\\s+(${oo})\\s+(${oo})$`);
function Ma(e) {
  const t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = e.length >= 84 ? t.getUint32(80, !0) : 0;
  if (n && e.length === 84 + n * 50) {
    if (n > jn)
      throw new Error("Triangle analysis budget exceeded.");
    const d = [];
    for (let u = 0; u < n; u++)
      for (let y = 0; y < 12; y++) {
        const v = t.getFloat32(84 + u * 50 + y * 4, !0);
        if (!Number.isFinite(v))
          throw new Error("Non-finite STL data.");
        y >= 3 && d.push(v);
      }
    return d;
  }
  const r = new TextDecoder("utf-8", { fatal: !0 }).decode(e).split(/\r?\n/).map((d) => d.trim()).filter(Boolean);
  let s = 0;
  if (!/^solid(?:\s.*)?$/i.test(r[s++] ?? ""))
    throw new Error("Invalid STL header or binary length.");
  const i = [], l = (d) => {
    const u = r[s++] ?? "", y = d.exec(u), v = y && zu.exec(u.slice(y[0].length));
    if (!v)
      throw new Error("Invalid ASCII STL facet.");
    const E = v.slice(1).map(Number);
    if (!E.every(Number.isFinite))
      throw new Error("Non-finite STL data.");
    return E;
  };
  for (; /^facet\b/i.test(r[s] ?? ""); ) {
    if (i.length / 9 >= jn)
      throw new Error("Triangle analysis budget exceeded.");
    if (l(/^facet\s+normal\s+/i), !/^outer\s+loop$/i.test(r[s++] ?? ""))
      throw new Error("Missing STL outer loop.");
    for (let d = 0; d < 3; d++)
      i.push(...l(/^vertex\s+/i));
    if (!/^endloop$/i.test(r[s++] ?? "") || !/^endfacet$/i.test(r[s++] ?? ""))
      throw new Error("Incomplete STL facet.");
  }
  if (!i.length || !/^endsolid(?:\s.*)?$/i.test(r[s++] ?? "") || s !== r.length)
    throw new Error("Incomplete STL or trailing data.");
  return i;
}
async function Ju(e, t) {
  const n = Array.from(t.toMillimetresZUp), o = t.checkedOn, r = t.maxTriangles ?? jn, s = t.maxExtentMm ?? 1e3, i = n[0] * (n[5] * n[10] - n[9] * n[6]) - n[4] * (n[1] * n[10] - n[9] * n[2]) + n[8] * (n[1] * n[6] - n[5] * n[2]);
  if (n.length !== 16 || !n.every(Number.isFinite) || n[3] !== 0 || n[7] !== 0 || n[11] !== 0 || n[15] !== 1 || !Number.isFinite(i) || i === 0)
    throw new Error("An invertible source-to-mm affine conversion is required.");
  if (!Number.isSafeInteger(r) || r < 1 || r > jn || !Number.isFinite(s) || s <= 0)
    throw new Error("Invalid mesh admission limits.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o) || !Number.isFinite(Date.parse(o)) || new Date(o).toISOString().slice(0, 10) !== o)
    throw new Error("A valid quality capture date is required.");
  if (e.byteLength > Ir)
    throw new Error("STL exceeds the 16 MiB analysis budget.");
  const l = new Uint8Array(e), d = {
    fileSha256: await Dn(l),
    toolVersion: Uu,
    checkedOn: o,
    policy: { maxTriangles: r, maxExtentMm: s, toMillimetresZUp: n, maxAnalysisBytes: Ir, maxAnalysisTriangles: jn },
    checks: { parseable: "unchecked", closedPositiveVolume: "unchecked", withinSizeLimits: "unchecked", withinTriangleLimits: "unchecked" },
    diagnostics: []
  };
  let u;
  try {
    u = Ma(l);
  } catch (W) {
    const I = W instanceof Error ? W.message : "STL parse failed.";
    return I.includes("budget exceeded") ? d.checks.withinTriangleLimits = "fail" : d.checks.parseable = "fail", d.diagnostics.push(I), d;
  }
  d.checks.parseable = "pass", d.triangles = u.length / 9, d.checks.withinTriangleLimits = d.triangles <= r ? "pass" : "fail";
  const y = [], v = /* @__PURE__ */ new Map(), E = [], C = [1 / 0, 1 / 0, 1 / 0], k = [-1 / 0, -1 / 0, -1 / 0];
  for (let W = 0; W < u.length; W += 3) {
    const [I, O, te] = u.slice(W, W + 3), ce = [0, 1, 2].map((q) => n[q] * I + n[q + 4] * O + n[q + 8] * te + n[q + 12]);
    if (!ce.every(Number.isFinite))
      return d.checks.withinSizeLimits = "fail", d.diagnostics.push("Conversion exceeds finite coordinate range."), d;
    for (let q = 0; q < 3; q++)
      C[q] = Math.min(C[q], ce[q]), k[q] = Math.max(k[q], ce[q]);
    const ue = ce.join(",");
    let z = v.get(ue);
    z === void 0 && (z = y.length, v.set(ue, z), y.push(ce)), W % 9 === 0 && E.push([]), E[E.length - 1].push(z);
  }
  d.boundsMm = { min: C, max: k }, d.checks.withinSizeLimits = k.every((W, I) => W - C[I] <= s) ? "pass" : "fail";
  const J = /* @__PURE__ */ new Map(), R = y.map(() => /* @__PURE__ */ new Map());
  let L = !0, Z = 0;
  for (const W of E) {
    const [I, O, te] = W.map((z) => y[z].map((q, ee) => q - C[ee])), ce = O.map((z, q) => z - I[q]), ue = te.map((z, q) => z - I[q]);
    Math.hypot(ce[1] * ue[2] - ce[2] * ue[1], ce[2] * ue[0] - ce[0] * ue[2], ce[0] * ue[1] - ce[1] * ue[0]) === 0 && (L = !1), Z += (I[0] * (O[1] * te[2] - O[2] * te[1]) + I[1] * (O[2] * te[0] - O[0] * te[2]) + I[2] * (O[0] * te[1] - O[1] * te[0])) / 6;
    for (let z = 0; z < 3; z++) {
      const q = W[z], ee = W[(z + 1) % 3], Q = W[(z + 2) % 3], ae = q < ee ? `${q},${ee}` : `${ee},${q}`, re = J.get(ae) ?? { count: 0, direction: 0 };
      re.count++, re.direction += q < ee ? 1 : -1, J.set(ae, re);
      for (const [g, p] of [[ee, Q], [Q, ee]]) {
        const b = R[q].get(g) ?? [];
        b.push(p), R[q].set(g, b);
      }
    }
  }
  [...J.values()].some((W) => W.count !== 2 || W.direction !== 0) && (L = !1);
  for (const W of R) {
    if ([...W.values()].some((te) => te.length !== 2)) {
      L = !1;
      break;
    }
    const I = /* @__PURE__ */ new Set(), O = [W.keys().next().value];
    for (; O.length; ) {
      const te = O.pop();
      I.has(te) || (I.add(te), O.push(...W.get(te)));
    }
    if (I.size !== W.size) {
      L = !1;
      break;
    }
  }
  return d.signedVolumeMm3 = Z, d.checks.closedPositiveVolume = L && Number.isFinite(Z) && Z > 0 ? "pass" : "fail", d.checks.closedPositiveVolume === "fail" && d.diagnostics.push("Mesh must have nondegenerate, consistently oriented closed manifold topology and positive signed volume."), Object.values(d.checks).every((W) => W !== "unchecked") && (d.quality = {
    fileSha256: d.fileSha256,
    toolVersion: d.toolVersion,
    checkedOn: d.checkedOn,
    screeningPolicy: structuredClone(d.policy),
    parseable: !0,
    closedPositiveVolume: d.checks.closedPositiveVolume === "pass",
    withinSizeLimits: d.checks.withinSizeLimits === "pass",
    withinTriangleLimits: d.checks.withinTriangleLimits === "pass"
  }), d;
}
async function nd(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const s = r.signal, i = e.state, l = qi(t);
  if (!l.valid)
    throw new Error(`Invalid model library catalogue: ${l.errors.join(" ")}`);
  const d = l.catalogue.assets.find((Q) => Q.id === n.assetId);
  if (!d)
    throw new Error("Unknown model library asset.");
  const u = n.file, y = u === "original" ? d.original : u && typeof u == "object" && Number.isInteger(u.derivative) && u.derivative >= 0 ? d.derivatives[u.derivative] : void 0;
  if (!y || y.format !== "stl")
    throw new Error("Select one original or derivative STL file.");
  if (y.bytes > Ir || o.byteLength > Ir)
    throw new Error("STL exceeds the 16 MiB analysis budget.");
  if (o.byteLength !== y.bytes)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const v = d.quality, E = v?.screeningPolicy;
  if (!v || v.fileSha256 !== y.sha256 || !v.parseable || !v.closedPositiveVolume || !v.withinSizeLimits || !v.withinTriangleLimits || !E)
    throw new Error("Selected STL requires passing curated quality and a reproducible screening policy.");
  if (o.byteLength > E.maxAnalysisBytes)
    throw new Error("STL exceeds its curated analysis byte budget.");
  const C = Array.from(r.toMillimetresZUp);
  if (JSON.stringify(C) !== JSON.stringify(E.toMillimetresZUp))
    throw new Error("Selected STL conversion must match its curated screening policy.");
  const k = r.checkedOn, J = r.modificationNotes, R = r.evaluate;
  if (typeof J != "string" || !J.trim() || J.length > 4096 || /[\u0000-\u001f]/.test(J))
    throw new Error("Explicit incorporation modification notes are required.");
  const L = r.maxTriangles ?? Math.min(E.maxTriangles, E.maxAnalysisTriangles, jn), Z = r.maxExtentMm ?? E.maxExtentMm;
  if (L > E.maxTriangles || Z > E.maxExtentMm)
    throw new Error("Insertion limits cannot relax the curated screening policy.");
  const W = new Uint8Array(o);
  if (await Dn(W) !== y.sha256)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const I = await Ju(W, { toMillimetresZUp: C, checkedOn: k, maxTriangles: L, maxExtentMm: Z });
  if (!Object.values(I.checks).every((Q) => Q === "pass"))
    throw new Error(`Selected STL failed fresh quality screening. ${I.diagnostics.join(" ")}`);
  s?.throwIfAborted();
  const O = Ma(W), te = [];
  for (let Q = 0; Q < O.length; Q += 3) {
    const [ae, re, g] = O.slice(Q, Q + 3);
    for (let p = 0; p < 3; p++)
      te.push(C[p] * ae + C[p + 4] * re + C[p + 8] * g + C[p + 12]);
  }
  const ce = Me(), ue = Me(), z = { format: "brickwright-cad", id: Me(), version: 5, title: d.title, units: "mm", roots: [ce], nodes: {
    [ce]: {
      id: ce,
      kind: "mesh",
      name: d.title,
      color: "#eea52b",
      transform: rt(),
      positions: te,
      indices: Array.from({ length: te.length / 3 }, (Q, ae) => ae),
      provenance: [ue]
    }
  }, provenance: { version: 1, records: [{ id: ue, asset: d, selectedFile: y, modificationNotes: J }] } }, q = Dr(i.document);
  try {
    q.insert(z, [0, 0, 0], { label: "Insert library model" });
    const ae = (await R(q.state.document)).bodies.find((re) => re.id === q.state.selection[0]);
    if (!ae || !Number.isFinite(ae.volume) || ae.volume <= 0 || !ae.indices.length || !ae.positions.every(Number.isFinite))
      throw new Error("Selected STL did not produce a finite positive-volume kernel body.");
  } finally {
    q.dispose();
  }
  s?.throwIfAborted();
  const ee = e.state;
  if (ee.document !== i.document || ee.revision !== i.revision)
    throw new Error("Project changed during model library insertion; retry against the current revision.");
  return e.insert(z, [0, 0, 0], { label: "Insert library model" }), I;
}
async function rd(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const s = e.state, i = r.signal, l = r.evaluate, d = r.modificationNotes;
  if (typeof d != "string" || !d.trim() || d.length > 4096 || /[\u0000-\u001f]/.test(d))
    throw new Error("Explicit incorporation modification notes are required.");
  const u = qi(t);
  if (!u.valid)
    throw new Error(`Invalid model library catalogue: ${u.errors.join(" ")}`);
  const y = u.catalogue.assets.find((z) => z.id === n.assetId);
  if (!y)
    throw new Error("Unknown model library asset.");
  const v = n.file === "original" ? y.original : n.file === "editableSource" ? y.editableSource : void 0;
  if (!v?.path || !["cad-script", "openscad", "jscad"].includes(v.format))
    throw new Error("Select a local editable CAD Script, supported OpenSCAD or JSCAD source.");
  if (v.bytes > 32768 || o.byteLength !== v.bytes)
    throw new Error("Source exceeds 32 KiB or file size mismatch.");
  if (JSON.stringify(y.conversion.toMillimetresZUp) !== JSON.stringify([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) || y.conversion.sourceUnits !== "mm" || y.conversion.sourceUpAxis !== "Z")
    throw new Error("Editable source requires millimetres/Z-up identity conversion.");
  const E = o.slice();
  if (await Dn(E) !== v.sha256)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const C = new TextDecoder("utf-8", { fatal: !0, ignoreBOM: !0 }).decode(E), k = v.format === "jscad" ? nu(C) : void 0, J = y.sourceBundle, R = J?.dependencies.map((z) => {
    const q = r.sourceFiles?.get(z.file.path);
    if (!q || q.byteLength !== z.file.bytes)
      throw new Error("OpenSCAD dependency is not available offline or its size differs.");
    return { path: z.path, source: new TextDecoder("utf-8", { fatal: !0, ignoreBOM: !0 }).decode(q.slice()), sha256: z.file.sha256 };
  }), L = J ? await al({ version: 1, rootPath: J.rootPath, files: [{ path: J.rootPath, source: C, sha256: v.sha256 }, ...R] }) : void 0;
  i?.throwIfAborted();
  const Z = L ? L.program : k ? k.program : v.format === "openscad" ? cl(C) : { version: 1, language: "brickwright-cad-script", source: C, parameters: {} }, W = v.format === "openscad" ? ll(Z) : k?.warnings ?? [], I = d + (v.format === "openscad" ? " OpenSCAD translated to editable CAD Script by the supported subset importer." : k ? ` JSCAD converted by the bounded subset interpreter to an editable CAD Script evaluated snapshot with default parameters ${JSON.stringify(k.parameters)}. Original JavaScript parameter definitions are not retained in the code node; no collision qualification.` : "") + (W.length ? " " + W.join(" ") : "");
  if (I.length > 4096)
    throw new Error("Incorporation modification notes exceed the provenance limit after recording source conversion.");
  Zt(Z);
  const O = Me(), te = Me(), ce = { format: "brickwright-cad", id: Me(), version: 5, title: y.title, units: "mm", roots: [O], nodes: {
    [O]: { id: O, kind: "code", program: Z, name: y.title, color: "#76b7ce", transform: rt(), provenance: [te] }
  }, provenance: { version: 1, records: [{ id: te, asset: y, selectedFile: v, modificationNotes: I }] } }, ue = Dr(s.document);
  try {
    ue.insert(ce, [0, 0, 0], { label: "Insert library source" }), i?.throwIfAborted();
    const q = (await l(ue.state.document)).bodies.find((ee) => ee.id === ue.state.selection[0]);
    if (!q || !Number.isFinite(q.volume) || q.volume <= 0 || !q.indices.length || !q.positions.every(Number.isFinite))
      throw new Error("Selected source did not produce a finite positive-volume kernel body.");
  } finally {
    ue.dispose();
  }
  if (i?.throwIfAborted(), e.state.document !== s.document || e.state.revision !== s.revision)
    throw new Error("Project changed during model library insertion; retry against the current revision.");
  e.insert(ce, [0, 0, 0], { label: "Insert library source" });
}
async function Vu(e, t, n, o = {}) {
  if (n.id !== t.id)
    throw new Error(h("Catalog entry and model differ"));
  const r = Pu(n, o.preset, o.values), s = await Ru(n, r), i = Lu(e, t, n), l = Object.entries(r).filter(([y, v]) => n.params.find((E) => E.name === y)?.default !== v), d = [
    `Converted at ${l.length ? `parameters ${JSON.stringify(Object.fromEntries(l))}` : "the default parameters"}${o.preset ? ` (preset ${o.preset})` : ""} into ${s.parts.length} CAD Script code bod${s.parts.length === 1 ? "y" : "ies"}.`,
    s.skippedParts.length ? `Parts over CAD Script limits left out: ${s.skippedParts.map((y) => y.name).join(", ")}.` : "",
    o.notes?.trim() ?? ""
  ].filter(Boolean).join(" ").replace(/[\u0000-\u001f]/g, " ").slice(0, 4e3);
  return { fragment: _u(s, t.title, { provenance: { asset: i, selectedFile: i.original, modificationNotes: d } }), skipped: s.skippedParts, values: r };
}
async function od(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const s = e.state, { fragment: i, skipped: l, values: d } = await Vu(t, n, o, r), u = Dr(s.document);
  try {
    u.insert(i, [0, 0, 0], { label: "Insert catalog model" }), r.signal?.throwIfAborted();
    const y = new Set(u.state.selection), E = (await r.evaluate(u.state.document)).bodies.filter((C) => y.has(C.id));
    if (E.length !== i.roots.length || E.some((C) => !Number.isFinite(C.volume) || C.volume <= 0 || !C.indices.length))
      throw new Error(h("The catalog model did not produce a finite positive-volume body for every part."));
  } finally {
    u.dispose();
  }
  if (r.signal?.throwIfAborted(), e.state.document !== s.document || e.state.revision !== s.revision)
    throw new Error(h("Project changed during model library insertion; retry against the current revision."));
  return e.insert(i, [0, 0, 0], { label: "Insert catalog model" }), { ids: [...e.state.selection], parts: i.roots.length, skipped: l, values: d };
}
const qu = ["iso", "top", "front", "right", "back", "left", "bottom"], Yu = {
  iso: { eye: [1, -1, 0.8], up: [0, 0, 1] },
  top: { eye: [0, 0, 1], up: [0, 1, 0] },
  bottom: { eye: [0, 0, -1], up: [0, -1, 0] },
  front: { eye: [0, -1, 0], up: [0, 0, 1] },
  back: { eye: [0, 1, 0], up: [0, 0, 1] },
  right: { eye: [1, 0, 0], up: [0, 0, 1] },
  left: { eye: [-1, 0, 0], up: [0, 0, 1] }
}, hr = (e) => {
  const t = Math.hypot(...e);
  return e.map((n) => n / t);
}, so = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], un = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2];
function Wu(e) {
  const t = /^#?([0-9a-f]{6})$/i.exec(e), n = t ? parseInt(t[1], 16) : 10135476;
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
let io;
function Ku(e) {
  io ?? (io = Uint32Array.from({ length: 256 }, (n, o) => {
    let r = o;
    for (let s = 0; s < 8; s++)
      r = r & 1 ? 3988292384 ^ r >>> 1 : r >>> 1;
    return r >>> 0;
  }));
  let t = 4294967295;
  for (const n of e)
    t = io[(t ^ n) & 255] ^ t >>> 8;
  return (t ^ 4294967295) >>> 0;
}
function fi(e, t, n) {
  const o = new Uint8Array((e * 4 + 1) * t);
  for (let y = 0; y < t; y++)
    o[y * (e * 4 + 1)] = 0, o.set(n.subarray(y * e * 4, (y + 1) * e * 4), y * (e * 4 + 1) + 1);
  const r = (y, v) => {
    const E = new Uint8Array(12 + v.length), C = new DataView(E.buffer);
    return C.setUint32(0, v.length), E.set(new TextEncoder().encode(y), 4), E.set(v, 8), C.setUint32(8 + v.length, Ku(E.subarray(4, 8 + v.length))), E;
  }, s = new Uint8Array(13), i = new DataView(s.buffer);
  i.setUint32(0, e), i.setUint32(4, t), s.set([8, 6, 0, 0, 0], 8);
  const l = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), r("IHDR", s), r("IDAT", ul(o)), r("IEND", new Uint8Array())], d = new Uint8Array(l.reduce((y, v) => y + v.length, 0));
  let u = 0;
  for (const y of l)
    d.set(y, u), u += y.length;
  return d;
}
function sd(e, t = "iso", n = 512) {
  if (!qu.includes(t))
    throw new RangeError("Unknown render view");
  if (!Number.isInteger(n) || n < 64 || n > 1024)
    throw new RangeError("Render size must be an integer from 64 to 1024");
  const { eye: o, up: r } = Yu[t], s = hr(o), i = hr(so(r, s)), l = so(s, i), d = hr([0.4, -0.6, 1]), u = e.filter((I) => !I.hole && I.indices.length);
  let y = 1 / 0, v = -1 / 0, E = 1 / 0, C = -1 / 0;
  for (const I of u)
    for (let O = 0; O < I.positions.length; O += 3) {
      const te = [I.positions[O], I.positions[O + 1], I.positions[O + 2]], ce = un(te, i), ue = un(te, l);
      y = Math.min(y, ce), v = Math.max(v, ce), E = Math.min(E, ue), C = Math.max(C, ue);
    }
  const k = new Uint8Array(n * n * 4), J = new Float64Array(n * n).fill(-1 / 0);
  for (let I = 0; I < n * n; I++)
    k.set([238, 242, 247, 255], I * 4);
  if (!u.length)
    return fi(n, n, k);
  const R = Math.max(v - y, C - E, 1e-9), L = n * 0.9 / R, Z = (y + v) / 2, W = (E + C) / 2;
  for (const I of u) {
    const O = I.reference ? [150, 150, 150] : Wu(I.color), te = I.positions, ce = I.indices;
    for (let ue = 0; ue < ce.length; ue += 3) {
      const z = [ce[ue], ce[ue + 1], ce[ue + 2]].map((w) => [te[w * 3], te[w * 3 + 1], te[w * 3 + 2]]), q = hr(so(z[1].map((w, D) => w - z[0][D]), z[2].map((w, D) => w - z[0][D])));
      if (!q.every(Number.isFinite) || un(q, s) <= 0)
        continue;
      const ee = 0.35 + 0.65 * Math.max(0, un(q, d)), Q = O.map((w) => Math.min(255, Math.round(w * ee))), ae = z.map((w) => [n / 2 + (un(w, i) - Z) * L, n / 2 - (un(w, l) - W) * L, un(w, s)]), re = Math.max(0, Math.floor(Math.min(ae[0][0], ae[1][0], ae[2][0]))), g = Math.min(n - 1, Math.ceil(Math.max(ae[0][0], ae[1][0], ae[2][0]))), p = Math.max(0, Math.floor(Math.min(ae[0][1], ae[1][1], ae[2][1]))), b = Math.min(n - 1, Math.ceil(Math.max(ae[0][1], ae[1][1], ae[2][1]))), f = (ae[1][0] - ae[0][0]) * (ae[2][1] - ae[0][1]) - (ae[2][0] - ae[0][0]) * (ae[1][1] - ae[0][1]);
      if (!(Math.abs(f) < 1e-12))
        for (let w = p; w <= b; w++)
          for (let D = re; D <= g; D++) {
            const F = D + 0.5, X = w + 0.5, Y = ((ae[1][0] - F) * (ae[2][1] - X) - (ae[2][0] - F) * (ae[1][1] - X)) / f, se = ((ae[2][0] - F) * (ae[0][1] - X) - (ae[0][0] - F) * (ae[2][1] - X)) / f, K = 1 - Y - se;
            if (Y < -1e-9 || se < -1e-9 || K < -1e-9)
              continue;
            const ke = Y * ae[0][2] + se * ae[1][2] + K * ae[2][2], pe = w * n + D;
            ke <= J[pe] || (J[pe] = ke, k.set([Q[0], Q[1], Q[2], 255], pe * 4));
          }
    }
  }
  return fi(n, n, k);
}
const Zu = 5e-3;
function Xu({ positions: e, indices: t }) {
  const n = /* @__PURE__ */ new Map(), o = new Int32Array(e.length / 3);
  for (let l = 0; l < o.length; l++) {
    const d = `${e[3 * l]},${e[3 * l + 1]},${e[3 * l + 2]}`;
    let u = n.get(d);
    u === void 0 && (u = n.size, n.set(d, u)), o[l] = u;
  }
  const r = Int32Array.from({ length: n.size }, (l, d) => d), s = (l) => {
    for (; r[l] !== l; )
      r[l] = r[r[l]], l = r[l];
    return l;
  };
  for (let l = 0; l < t.length; l += 3) {
    const d = s(o[t[l]]);
    for (const u of [1, 2]) {
      const y = s(o[t[l + u]]);
      d !== y && (r[y] = d);
    }
  }
  const i = /* @__PURE__ */ new Set();
  for (let l = 0; l < t.length; l++)
    i.add(s(o[t[l]]));
  return i.size;
}
const Gu = { polygon: "polygon2d", circle: "circle2d", rectangle: "rectangle2d", text: "text2d" };
function Io(e, t, n) {
  const o = Gu[e.kind];
  if (o && t.set(o, (t.get(o) ?? 0) + n), "profiles" in e)
    for (const r of e.profiles)
      Io(r, t, n);
  else "profile" in e && Io(e.profile, t, n);
}
function kr(e, t = /* @__PURE__ */ new Map(), n = 1) {
  const o = (r) => t.set(r, (t.get(r) ?? 0) + n);
  switch (e.kind) {
    case "box":
    case "cylinder":
    case "frustum":
    case "sphere":
    case "polyhedron":
    case "extrude":
      o(e.kind);
      break;
    case "profile-extrude":
    case "revolve":
      Io(e.profile, t, n);
      break;
    case "repeat":
      kr(e.shape, t, n * e.count);
      break;
    default:
      if ("shapes" in e)
        for (const r of e.shapes)
          kr(r, t, n);
      else "shape" in e && kr(e.shape, t, n);
  }
  return t;
}
const di = (e, t) => {
  const n = e.nodes[t];
  if (n?.kind === "code")
    try {
      return kr(Zt(n.program).shape);
    } catch {
      return;
    }
};
function id(e, t) {
  const n = (u) => new Map(u.bodies.map((y) => [y.id, { volume: y.volume, pieces: Xu(y) }])), o = n(e), r = n(t), s = [], i = [], l = /* @__PURE__ */ new Set(), d = (u) => {
    l.has(u) || !t.document.nodes[u] || (l.add(u), Ji(t.document.nodes[u]).forEach(d));
  };
  t.document.roots.forEach(d);
  for (const u of e.document.roots) {
    const y = e.document.nodes[u], v = o.get(u);
    if (!y)
      continue;
    const E = v?.volume ?? 0, C = v?.pieces ?? 0;
    if (!t.document.roots.includes(u)) {
      l.has(u) || s.push({ id: u, name: y.name, kind: "body", volumeBefore: E, piecesBefore: C });
      continue;
    }
    const k = r.get(u);
    if (!v || !k)
      continue;
    const J = k.volume < v.volume * (1 - Zu), R = k.pieces < v.pieces;
    if (k.pieces > v.pieces && i.push({ id: u, name: t.document.nodes[u].name, piecesBefore: v.pieces, piecesAfter: k.pieces }), !J && !R)
      continue;
    const L = di(e.document, u), Z = di(t.document, u);
    if (L && Z) {
      const W = [...L].filter(([I, O]) => (Z.get(I) ?? 0) < O).map(([I, O]) => `${I} ${O} → ${Z.get(I) ?? 0}`);
      W.length && s.push({ id: u, name: y.name, kind: "part", parts: W, volumeBefore: E, volumeAfter: k.volume, piecesBefore: C, piecesAfter: k.pieces });
    } else R && J && s.push({ id: u, name: y.name, kind: "part", volumeBefore: E, volumeAfter: k.volume, piecesBefore: C, piecesAfter: k.pieces });
  }
  for (const u of t.document.roots)
    if (!e.document.roots.includes(u)) {
      const y = r.get(u);
      y && y.pieces > 1 && i.push({ id: u, name: t.document.nodes[u].name, piecesAfter: y.pieces });
    }
  return { losses: s, pieces: i };
}
function ad(e) {
  if (e.kind === "body")
    return h`${e.name} (${e.id}) is gone.`;
  const t = e.volumeAfter === void 0 ? "" : h` Volume ${e.volumeBefore.toFixed(1)} → ${e.volumeAfter.toFixed(1)} mm³.`, n = e.piecesAfter !== void 0 && e.piecesAfter !== e.piecesBefore ? h` Separate pieces ${e.piecesBefore} → ${e.piecesAfter}.` : "";
  return (e.parts?.length ? h`${e.name} (${e.id}) has fewer parts: ${e.parts.join(", ")}.` : h`${e.name} (${e.id}) has lost a piece.`) + t + n;
}
function cd(e) {
  return e.piecesBefore === void 0 ? h`${e.name} (${e.id}) consists of ${e.piecesAfter} separate pieces.` : h`${e.name} (${e.id}) now consists of ${e.piecesAfter} separate pieces (before: ${e.piecesBefore}).`;
}
const ld = ["obj", "ply", "3mf"], Sa = 16 * 1024 * 1024, pn = 75e4, hi = 256, Jo = (e, t, n) => "#" + [e, t, n].map((o) => Math.max(0, Math.min(255, Math.round(o))).toString(16).padStart(2, "0")).join("");
function Vo(e, t) {
  const n = e.filter((r) => r.positions.length >= 9);
  if (!n.length)
    throw new Error(h`The ${t} file has no triangles.`);
  if (n.length > hi)
    throw new Error(h`The ${t} file has more than ${hi} objects.`);
  if (n.reduce((r, s) => r + s.positions.length, 0) > pn || n.some((r) => r.positions.some((s) => !Number.isFinite(s) || Math.abs(s) > 1e6)))
    throw new Error(h`The ${t} file has invalid or excessive triangle data.`);
  return n.map((r) => {
    const s = ka(r.positions);
    return { ...r, indices: Array.from({ length: r.positions.length / 3 }, (i, l) => l), ...s ? { reoriented: s } : {} };
  });
}
const qo = (e, t) => {
  if (e.byteLength > Sa)
    throw new Error(h`The ${t} file exceeds 16 MiB.`);
};
function Ea(e, t, n = {}) {
  const o = /\.(obj|ply|3mf)$/i.exec(e)?.[1].toLowerCase();
  return o === "obj" ? tf(t, n.mtl) : o === "ply" ? of(t) : o === "3mf" ? uf(t) : void 0;
}
function ud(e, t, n = {}) {
  const o = e.replace(/^.*[\\/]/, "").replace(/\.(stl|obj|ply|3mf)$/i, "");
  let r;
  if (/\.stl$/i.test(e)) {
    if (t.byteLength > Sa)
      throw new Error(h`The ${"STL"} file exceeds 16 MiB.`);
    const { positions: v, indices: E, reoriented: C } = xa(t);
    r = [{ name: o, positions: v, indices: E, ...C ? { reoriented: C } : {} }];
  } else
    r = Ea(e, t, n);
  if (!r)
    return;
  const s = /\.3mf$/i.test(e) ? Hu(t, n) : void 0, i = /* @__PURE__ */ new Set(), l = Or(o), d = /* @__PURE__ */ new Set(), u = [];
  let y = 0;
  for (const v of r) {
    const E = Me(), C = (v.name.trim() || o).slice(0, 150);
    let k = C;
    for (let R = 2; d.has(k); R++)
      k = `${C} ${R}`;
    d.add(k), l.nodes[E] = { positions: v.positions, indices: v.indices, id: E, kind: "mesh", name: k, color: v.color ?? "#eea52b", transform: rt() }, Qu(v) || (Object.assign(l.nodes[E], { reference: !0, surface: !0 }), u.push(k), l.version = Math.max(l.version, 30));
    const J = s?.recordsOf(v.objectId ?? "") ?? [];
    J.length && (l.nodes[E].provenance = [...J], J.forEach((R) => i.add(R))), l.roots.push(E), y += v.reoriented ?? 0;
  }
  return i.size && (l.version = Xn, l.provenance = { version: 1, records: s.records.filter((v) => i.has(v.id)) }), { fragment: l, reoriented: y, ...u.length ? { open: u } : {}, ...i.size ? { attribution: { records: i.size, changed: s.changed } } : {} };
}
function Hu(e, t) {
  const n = Co.manifest.toLowerCase(), o = "3d/3dmodel.model", r = (u) => u.replace(/^\/+/, "").toLowerCase(), s = (u) => {
    if (u > wa)
      throw new Error(h("The credits in this 3MF (Metadata/attribution.json) are too large to read. Nothing was imported, so that no credit is lost."));
    return !0;
  }, i = Yi(e, { filter: (u) => r(u.name) === o || r(u.name) === n && s(u.originalSize) }), l = (u) => Object.entries(i).find(([y]) => r(y) === u)?.[1], d = l(n);
  return d && Fu(d, _o(l(o) ?? new Uint8Array()), t);
}
function Qu(e) {
  const t = fl({ positions: new Float32Array(e.positions), indices: new Uint32Array(e.indices) });
  if (!dl(t).watertight)
    return !1;
  const n = t.vertices, o = t.triangles;
  let r = 0;
  for (let s = 0; s < o.length; s += 3) {
    const i = o[s] * 3, l = o[s + 1] * 3, d = o[s + 2] * 3;
    r += n[i] * (n[l + 1] * n[d + 2] - n[l + 2] * n[d + 1]) - n[i + 1] * (n[l] * n[d + 2] - n[l + 2] * n[d]) + n[i + 2] * (n[l] * n[d + 1] - n[l + 1] * n[d]);
  }
  return r > 0;
}
function ef(e) {
  const t = /* @__PURE__ */ new Map();
  let n;
  for (const o of e.split(/\r?\n/)) {
    const r = o.trim(), [s, ...i] = r.split(/\s+/);
    if (s === "newmtl")
      n = i.join(" ");
    else if (s === "Kd" && n !== void 0) {
      const [l, d, u] = i.map(Number);
      [l, d, u].every(Number.isFinite) && t.set(n, Jo(l * 255, d * 255, u * 255));
    }
  }
  return t;
}
function tf(e, t) {
  qo(e, "OBJ");
  const n = new TextDecoder().decode(e), o = t ? ef(t) : /* @__PURE__ */ new Map(), r = [], s = [], i = [];
  let l, d = "", u, y = !1;
  const v = () => (l || (l = { name: d, positions: [], indices: [] }, u && o.has(u) && (l.color = o.get(u)), i.push(l)), l), E = (C) => {
    const k = Number(C.split("/")[0]), J = k < 0 ? r.length / 3 + k : k - 1;
    if (!Number.isInteger(k) || k === 0 || J < 0 || J >= r.length / 3)
      throw new Error(h("The OBJ file has a face that references a missing vertex."));
    return J;
  };
  for (const C of n.split(/\r?\n/)) {
    const k = C.replace(/#.*/, "").trim();
    if (!k)
      continue;
    const [J, ...R] = k.split(/\s+/);
    if (J === "v") {
      const L = R.map(Number);
      if (L.length < 3 || L.slice(0, 3).some((Z) => !Number.isFinite(Z)))
        throw new Error(h("The OBJ file has an invalid vertex."));
      if (r.push(L[0], L[1], L[2]), s.push(L.length >= 6 && L.slice(3, 6).every(Number.isFinite) ? L.slice(3, 6) : void 0), r.length > pn * 4)
        throw new Error(h`The ${"OBJ"} file has invalid or excessive triangle data.`);
    } else if (J === "o" || J === "g") {
      const L = R.join(" ").trim();
      l && l.positions.length && (l = void 0), d = L, l && (l.name = L);
    } else if (J === "usemtl")
      u = R.join(" "), l && l.positions.length && o.has(u) && l.color !== o.get(u) ? l = void 0 : l && !l.positions.length && o.has(u) && (l.color = o.get(u));
    else if (J === "f") {
      const L = R.map(E);
      if (L.length < 3)
        continue;
      const Z = v();
      y = !0;
      for (let W = 1; W + 1 < L.length; W++)
        for (const I of [L[0], L[W], L[W + 1]]) {
          Z.positions.push(r[3 * I], r[3 * I + 1], r[3 * I + 2]);
          const O = s[I];
          O && (Z.colorSum ?? (Z.colorSum = [0, 0, 0]), Z.colorCount = (Z.colorCount ?? 0) + 1, O.forEach((te, ce) => Z.colorSum[ce] += te));
        }
      if (Z.positions.length > pn)
        throw new Error(h`The ${"OBJ"} file has invalid or excessive triangle data.`);
    }
  }
  if (!y)
    throw new Error(h`The ${"OBJ"} file has no triangles.`);
  return Vo(i.map(({ colorSum: C, colorCount: k, ...J }) => ({ ...J, ...!J.color && C && k ? { color: Jo(...C.map((R) => R / k * 255)) } : {} })), "OBJ");
}
function nf(e, t = "model.mtl") {
  if (e = e.filter((d) => !d.reference && !d.hole && d.indices.length > 0), !e.length)
    throw new Error(h("The design has no solid triangles to export"));
  const n = [...new Set(e.map((d) => (/^#[0-9a-f]{6}$/i.test(d.color) ? d.color : "#cccccc").toLowerCase()))], o = (d) => "color_" + d.slice(1), r = ["# CrispCAD OBJ, millimetres", `mtllib ${t}`];
  let s = 1;
  const i = (d) => String(+d.toPrecision(9));
  for (const d of e) {
    const u = (/^#[0-9a-f]{6}$/i.test(d.color) ? d.color : "#cccccc").toLowerCase();
    r.push(`o ${d.name.replace(/[\r\n]+/g, " ") || "Body"}`, `usemtl ${o(u)}`);
    for (let y = 0; y < d.positions.length; y += 3)
      r.push(`v ${i(d.positions[y])} ${i(d.positions[y + 1])} ${i(d.positions[y + 2])}`);
    for (let y = 0; y < d.indices.length; y += 3)
      r.push(`f ${d.indices[y] + s} ${d.indices[y + 1] + s} ${d.indices[y + 2] + s}`);
    s += d.positions.length / 3;
  }
  const l = ["# CrispCAD materials", ...n.flatMap((d) => {
    const [u, y, v] = [1, 3, 5].map((E) => parseInt(d.slice(E, E + 2), 16) / 255);
    return [`newmtl ${o(d)}`, `Kd ${+u.toFixed(6)} ${+y.toFixed(6)} ${+v.toFixed(6)}`, "Ka 0 0 0", "Ks 0 0 0", "d 1", "illum 1", ""];
  })];
  return { obj: r.join(`
`) + `
`, mtl: l.join(`
`) };
}
function fd(e, t, n = []) {
  const { obj: o, mtl: r } = nf(e, `${t}.mtl`);
  return Lo({ [`${t}.obj`]: Xt(n.map((s) => `# ${s}
`).join("") + o), [`${t}.mtl`]: Xt(r) });
}
const jo = { char: 1, int8: 1, uchar: 1, uint8: 1, short: 2, int16: 2, ushort: 2, uint16: 2, int: 4, int32: 4, uint: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 }, rf = {
  char: (e, t) => e.getInt8(t),
  int8: (e, t) => e.getInt8(t),
  uchar: (e, t) => e.getUint8(t),
  uint8: (e, t) => e.getUint8(t),
  short: (e, t, n) => e.getInt16(t, n),
  int16: (e, t, n) => e.getInt16(t, n),
  ushort: (e, t, n) => e.getUint16(t, n),
  uint16: (e, t, n) => e.getUint16(t, n),
  int: (e, t, n) => e.getInt32(t, n),
  int32: (e, t, n) => e.getInt32(t, n),
  uint: (e, t, n) => e.getUint32(t, n),
  uint32: (e, t, n) => e.getUint32(t, n),
  float: (e, t, n) => e.getFloat32(t, n),
  float32: (e, t, n) => e.getFloat32(t, n),
  double: (e, t, n) => e.getFloat64(t, n),
  float64: (e, t, n) => e.getFloat64(t, n)
}, ao = (e) => Object.hasOwn(jo, e), bt = (e) => new Error(h`The PLY file cannot be read: ${e}`);
function of(e) {
  qo(e, "PLY");
  const t = new TextDecoder("latin1").decode(e.subarray(0, Math.min(e.length, 1048576))), n = t.search(/^end_header[ \t]*\r?$/m);
  if (!/^﻿?ply\r?\n/.test(t) || n < 0)
    throw bt("no ply header");
  const o = t.indexOf(`
`, n) + 1;
  let r;
  const s = [];
  for (const ee of t.slice(0, o).split(/\r?\n/).map((Q) => Q.trim()).slice(1)) {
    if (!ee || ee === "end_header" || /^(comment|obj_info)\b/.test(ee))
      continue;
    const Q = ee.split(/\s+/);
    if (Q[0] === "format") {
      if (!["ascii", "binary_little_endian", "binary_big_endian"].includes(Q[1]) || Q[2] !== "1.0")
        throw bt(ee);
      r = Q[1];
    } else if (Q[0] === "element") {
      const ae = Number(Q[2]);
      if (Q.length !== 3 || !Number.isSafeInteger(ae) || ae < 0)
        throw bt(ee);
      s.push({ name: Q[1], count: ae, properties: [] });
    } else if (Q[0] === "property") {
      const ae = s.at(-1);
      if (!ae)
        throw bt(ee);
      if (Q[1] === "list") {
        if (Q.length !== 5 || !ao(Q[2]) || !ao(Q[3]))
          throw bt(ee);
        ae.properties.push({ kind: "list", countType: Q[2], itemType: Q[3], name: Q[4] });
      } else {
        if (Q.length !== 3 || !ao(Q[1]))
          throw bt(ee);
        ae.properties.push({ kind: "scalar", type: Q[1], name: Q[2] });
      }
    } else
      throw bt(ee);
  }
  if (!r)
    throw bt("no format");
  const i = s.find((ee) => ee.name === "vertex"), l = s.find((ee) => ee.name === "face");
  if (!i?.count || !l?.count)
    throw bt(h("it needs vertex and face elements"));
  if (i.count * 3 > pn * 4)
    throw new Error(h`The ${"PLY"} file has invalid or excessive triangle data.`);
  const d = (ee) => i.properties.findIndex((Q) => Q.kind === "scalar" && Q.name === ee), [u, y, v, E, C, k] = ["x", "y", "z", "red", "green", "blue"].map(d);
  if (u < 0 || y < 0 || v < 0)
    throw bt(h("vertices need x, y and z"));
  const J = l.properties.findIndex((ee) => ee.kind === "list" && (ee.name === "vertex_indices" || ee.name === "vertex_index"));
  if (J < 0)
    throw bt(h("faces need vertex_indices"));
  const R = r === "ascii" ? new TextDecoder().decode(e.subarray(o)).split(/\s+/).filter(Boolean) : void 0, L = new DataView(e.buffer, e.byteOffset, e.byteLength), Z = r === "binary_little_endian";
  let W = 0, I = o;
  const O = (ee) => {
    let Q;
    if (R) {
      if (W >= R.length)
        throw bt(h("the data ends early"));
      Q = Number(R[W++]);
    } else {
      if (I + jo[ee] > L.byteLength)
        throw bt(h("the data ends early"));
      Q = rf[ee](L, I, Z), I += jo[ee];
    }
    if (!Number.isFinite(Q))
      throw bt(h("a value is not a number"));
    return Q;
  }, te = [], ce = new Float64Array(i.count * 3), ue = [0, 0, 0];
  let z = 0;
  const q = E >= 0 && i.properties[E].type.startsWith("float") ? 255 : 1;
  for (const ee of s)
    for (let Q = 0; Q < ee.count; Q++) {
      const ae = [];
      let re;
      for (const [g, p] of ee.properties.entries()) {
        if (p.kind === "scalar") {
          ae[g] = O(p.type);
          continue;
        }
        const b = O(p.countType);
        if (!Number.isSafeInteger(b) || b < 0 || b > 1e6)
          throw bt(h("a list has an invalid length"));
        const f = [];
        for (let w = 0; w < b; w++)
          f.push(O(p.itemType));
        ee === l && g === J && (re = f);
      }
      if (ee === i)
        ce.set([ae[u], ae[y], ae[v]], 3 * Q), E >= 0 && C >= 0 && k >= 0 && (ue[0] += ae[E] * q, ue[1] += ae[C] * q, ue[2] += ae[k] * q, z++);
      else if (ee === l && re) {
        if (re.some((g) => !Number.isInteger(g) || g < 0 || g >= i.count))
          throw new Error(h("The PLY file has a face that references a missing vertex."));
        for (let g = 1; g + 1 < re.length; g++)
          for (const p of [re[0], re[g], re[g + 1]])
            te.push(ce[3 * p], ce[3 * p + 1], ce[3 * p + 2]);
        if (te.length > pn)
          throw new Error(h`The ${"PLY"} file has invalid or excessive triangle data.`);
      }
    }
  return Vo([{ name: "", positions: te, indices: [], ...z ? { color: Jo(ue[0] / z, ue[1] / z, ue[2] / z) } : {} }], "PLY");
}
const sf = { micron: 1e-3, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1e3 }, fn = `(?:[^<>"']|"[^"<]*"|'[^'<]*')*`;
function Qe(e, t) {
  for (const n of e.matchAll(/(?:^|\s)([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))
    if (n[1] === t)
      return n[2] ?? n[3];
}
const af = (e) => e.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
function co(e) {
  if (e === void 0)
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  const t = e.trim().split(/\s+/).map(Number);
  if (t.length !== 12 || t.some((n) => !Number.isFinite(n)))
    throw new Error(h("The 3MF file has an invalid transform."));
  return [t[0], t[3], t[6], t[9], t[1], t[4], t[7], t[10], t[2], t[5], t[8], t[11]];
}
function cf(e, t) {
  const n = new Array(12).fill(0);
  for (let o = 0; o < 3; o++) {
    for (let r = 0; r < 3; r++)
      n[o * 4 + r] = e[o * 4] * t[r] + e[o * 4 + 1] * t[4 + r] + e[o * 4 + 2] * t[8 + r];
    n[o * 4 + 3] = e[o * 4] * t[3] + e[o * 4 + 1] * t[7] + e[o * 4 + 2] * t[11] + e[o * 4 + 3];
  }
  return n;
}
const pi = (e) => e[0] * (e[5] * e[10] - e[6] * e[9]) - e[1] * (e[4] * e[10] - e[6] * e[8]) + e[2] * (e[4] * e[9] - e[5] * e[8]), lf = (e) => e && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(e) ? e.slice(0, 7).toLowerCase() : void 0;
function uf(e) {
  qo(e, "3MF");
  let t;
  try {
    t = Yi(e);
  } catch {
    throw new Error(h("The 3MF file is not a readable ZIP archive."));
  }
  const n = (k) => `/${k.replace(/^\/+/, "")}`.toLowerCase(), o = new Map(Object.keys(t).map((k) => [n(k), k])), r = (k) => {
    const J = o.get(n(k));
    return J === void 0 ? void 0 : new TextDecoder().decode(t[J]);
  };
  let s;
  const i = r("_rels/.rels");
  if (i)
    for (const k of i.matchAll(/<Relationship\b([^>]*)\/?>/gi)) {
      const J = Qe(k[1], "Target");
      if (J && /3dmodel$/.test(Qe(k[1], "Type") ?? "") && o.has(n(J))) {
        s = J;
        break;
      }
    }
  if (s ?? (s = o.has(n("3D/3dmodel.model")) ? "3D/3dmodel.model" : void 0), !s || r(s) === void 0)
    throw new Error(h("The 3MF file has no 3D model part."));
  const l = /* @__PURE__ */ new Map(), d = (k) => {
    const J = l.get(n(k));
    if (J)
      return J;
    const R = r(k);
    if (R === void 0)
      throw new Error(h`The 3MF file is missing the model part ${k}.`);
    const L = new RegExp(`<model\\b(${fn})>`, "i").exec(R)?.[1] ?? "", Z = sf[Qe(L, "unit") ?? "millimeter"];
    if (Z === void 0)
      throw new Error(h("The 3MF file uses an unsupported unit."));
    const W = [...L.matchAll(/(?:^|\s)xmlns:([A-Za-z_][\w.-]*)\s*=\s*"([^"]*)"/g)].find((z) => z[2] === "http://schemas.microsoft.com/3dmanufacturing/production/2015/06")?.[1], I = /* @__PURE__ */ new Map();
    for (const z of R.matchAll(new RegExp(`<(?:[\\w]+:)?(basematerials|colorgroup)\\b(${fn})>([\\s\\S]*?)</(?:[\\w]+:)?\\1\\s*>`, "gi"))) {
      const q = Qe(z[2], "id");
      q && I.set(q, [...z[3].matchAll(new RegExp(`<(?:[\\w]+:)?(?:base|color)\\b(${fn})/?>`, "gi"))].map((ee) => lf(Qe(ee[1], "displaycolor") ?? Qe(ee[1], "color")) ?? ""));
    }
    const O = (z, q) => z === void 0 ? void 0 : I.get(z)?.[Number(q ?? 0)] || void 0, te = /* @__PURE__ */ new Map();
    for (const z of R.matchAll(new RegExp(`<object\\b(${fn})>([\\s\\S]*?)</object\\s*>`, "gi"))) {
      const q = Qe(z[1], "id");
      if (!q)
        continue;
      const ee = { name: Qe(z[1], "name") !== void 0 ? af(Qe(z[1], "name")) : void 0, color: O(Qe(z[1], "pid"), Qe(z[1], "pindex")) }, Q = /<mesh\b[^>]*>([\s\S]*?)<\/mesh\s*>/i.exec(z[2])?.[1];
      if (Q !== void 0) {
        const ae = [];
        for (const p of Q.matchAll(/<vertex\b([^>]*)\/?\s*>/gi))
          ae.push(...["x", "y", "z"].map((b) => Number(Qe(p[1], b))));
        if (ae.some((p) => !Number.isFinite(p)))
          throw new Error(h("The 3MF file has invalid vertex coordinates."));
        const re = [], g = [];
        for (const p of Q.matchAll(/<triangle\b([^>]*)\/?\s*>/gi)) {
          const b = ["v1", "v2", "v3"].map((f) => Number(Qe(p[1], f)));
          if (b.some((f) => !Number.isInteger(f) || f < 0 || f >= ae.length / 3))
            throw new Error(h("The 3MF file has a triangle that references a missing vertex."));
          if (re.push(b), g.push(O(Qe(p[1], "pid") ?? Qe(z[1], "pid"), Qe(p[1], "p1"))), re.length * 9 > pn)
            throw new Error(h`The ${"3MF"} file has invalid or excessive triangle data.`);
        }
        ee.mesh = { vertices: ae, triangles: re, colors: g };
      } else {
        const ae = /<components\b[^>]*>([\s\S]*?)<\/components\s*>/i.exec(z[2])?.[1] ?? "";
        ee.components = [...ae.matchAll(new RegExp(`<component\\b(${fn})>`, "gi"))].map((re) => ({ objectId: Qe(re[1], "objectid") ?? "", ...W && Qe(re[1], `${W}:path`) ? { path: Qe(re[1], `${W}:path`) } : {}, transform: co(Qe(re[1], "transform")) }));
      }
      te.set(q, ee);
    }
    const ce = new RegExp(`<build\\b${fn}(?:/\\s*>|>([\\s\\S]*?)</build\\s*>)`, "i").exec(R), ue = { unit: Z, objects: te, ...ce ? { build: ce[1] ?? "" } : {}, ...W ? { pathAttribute: `${W}:path` } : {} };
    return l.set(n(k), ue), ue;
  }, u = d(s), y = [];
  let v = 0;
  const E = (k, J, R, L, Z) => {
    if (Z > 64)
      throw new Error(h("The 3MF file nests components too deeply."));
    const W = J ? d(J) : u, I = W.objects.get(k);
    if (!I)
      throw new Error(h`The 3MF file references a missing object ${k}.`);
    if (L.color ?? (L.color = I.color), I.components) {
      for (const ue of I.components)
        E(ue.objectId, ue.path ?? J, cf(R, ue.transform), L, Z + 1);
      return;
    }
    const O = I.mesh, te = pi(R) < 0, ce = u.unit;
    if (pi(R) === 0)
      throw new Error(h("The 3MF file has an invalid transform."));
    if (L.color ?? (L.color = O.colors.find(Boolean)), v += O.triangles.length, v * 9 > pn)
      throw new Error(h`The ${"3MF"} file has invalid or excessive triangle data.`);
    for (const [ue, z, q] of O.triangles)
      for (const ee of te ? [ue, q, z] : [ue, z, q]) {
        const Q = O.vertices[3 * ee], ae = O.vertices[3 * ee + 1], re = O.vertices[3 * ee + 2];
        L.positions.push((R[0] * Q + R[1] * ae + R[2] * re + R[3]) * ce, (R[4] * Q + R[5] * ae + R[6] * re + R[7]) * ce, (R[8] * Q + R[9] * ae + R[10] * re + R[11]) * ce);
      }
  }, C = u.build !== void 0 ? [...u.build.matchAll(new RegExp(`<item\\b(${fn})>`, "gi"))].map((k) => ({ objectId: Qe(k[1], "objectid") ?? "", path: u.pathAttribute ? Qe(k[1], u.pathAttribute) : void 0, transform: co(Qe(k[1], "transform")) })) : [...u.objects.keys()].map((k) => ({ objectId: k, path: void 0, transform: co(void 0) }));
  for (const k of C) {
    const R = { name: (k.path ? d(k.path) : u).objects.get(k.objectId)?.name?.trim() || h`Object ${k.objectId}`, positions: [], indices: [], ...k.path ? {} : { objectId: k.objectId } };
    E(k.objectId, k.path, k.transform, R, 0), y.push(R);
  }
  return Vo(y, "3MF");
}
const Ut = 1048576, dd = Object.freeze({ maxFileBytes: 16 * Ut, maxProjectJsonBytes: 16 * Ut, maxEntries: 4096, maxExpandedBytes: 64 * Ut, maxEntryBytes: 16 * Ut, maxRatio: 1e3, maxNodes: 2e3, maxStates: 5001, maxDepth: 16, maxMeshCoordinates: 75e4 }), Aa = Object.freeze({ maxFileBytes: 64 * Ut, maxProjectJsonBytes: 64 * Ut, maxEntries: 4096, maxExpandedBytes: 256 * Ut, maxEntryBytes: 64 * Ut, maxRatio: 1e3, maxNodes: 1e4, maxStates: 5001, maxDepth: 32, maxMeshCoordinates: 3e6 }), ff = ["com.layerling.project", "com.sketchforge.project"], lo = 4, Et = (e) => !!e && typeof e == "object" && !Array.isArray(e), Bt = (e, t = 512) => typeof e == "string" && e.length > 0 && e.length <= t, Je = (e) => {
  throw new At(h`The .lyl file is malformed: ${e}.`);
}, df = ["x", "z", "elevation", "rotation", "rotationX", "rotationZ"], hf = ["width", "depth", "height"];
function pf(e, t = Aa) {
  if (!e.byteLength)
    throw new At(h("The .lyl file is empty."));
  if (e.byteLength > t.maxFileBytes)
    throw new At(h`The .lyl file is larger than ${Math.floor(t.maxFileBytes / Ut)} MiB.`);
  if (e.find((z) => z > 32) === 123)
    throw new At(h("This is a plain-JSON layerling prototype file (format version 0). Open it in layerling and save it again to get a current .lyl file."));
  const o = hl(e, t), r = o.get("project.json") ?? Je(h("project.json is missing"));
  if (r.size > t.maxProjectJsonBytes)
    throw new At(h`project.json in the .lyl file is larger than ${Math.floor(t.maxProjectJsonBytes / Ut)} MiB.`);
  let s;
  try {
    s = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(Ps(e, r)));
  } catch (z) {
    if (z instanceof At)
      throw z;
    Je(h("project.json is not valid JSON"));
  }
  Et(s) || Je(h("project.json is not an object"));
  const i = s;
  if (!ff.includes(i.schema))
    throw new At(h`The .lyl file is not a layerling project (schema ${String(i.schema).slice(0, 60)}).`);
  const l = i.formatVersion, d = i.minimumReaderVersion ?? l;
  if ((!Number.isInteger(l) || l < 1 || !Number.isInteger(d) || d < 1) && Je(h("the format version")), l > lo || d > lo)
    throw new At(h`The .lyl file needs a reader for format version ${Math.max(l, d)}; CrispCAD reads versions 1 to ${lo}.`);
  const u = Et(i.metadata) ? i.metadata : {};
  i.assets !== void 0 && !Array.isArray(i.assets) && Je(h("the asset list"));
  const y = /* @__PURE__ */ new Map(), v = /* @__PURE__ */ new Map();
  for (const z of i.assets ?? []) {
    (!Et(z) || !Bt(z.id, 200) || !Bt(z.kind, 64) || !Bt(z.path, 400) || !Number.isInteger(z.byteLength) || z.byteLength < 0 || typeof z.sha256 != "string" || !/^[0-9a-f]{64}$/.test(z.sha256)) && Je(h("an asset record"));
    const q = z;
    y.has(q.id) && Je(h`asset ${q.id} is listed twice`), q.path.startsWith("assets/") || Je(h`asset ${q.id} lies outside assets/`);
    const ee = o.get(q.path) ?? Je(h`asset ${q.id} is missing`);
    ee.size !== q.byteLength && Je(h`asset ${q.id} has the wrong length`), q.kind === "attachment" && l < 3 && Je(h("attachments in a package older than version 3")), y.set(q.id, q), v.set(q.id, ee);
  }
  const E = /* @__PURE__ */ new Map();
  for (const [z, q] of v) {
    const ee = Ps(e, q);
    _o(ee) !== y.get(z).sha256 && Je(h`asset ${z} does not match its SHA-256`), (y.get(z).kind === "derived-mesh" || y.get(z).kind === "source") && E.set(z, ee);
  }
  const C = (z) => E.get(z) ?? Je(h`asset ${z} is not geometry`);
  i.attachments !== void 0 && (Array.isArray(i.attachments) || Je(h("the attachment list")), l < 3 && i.attachments.length && Je(h("attachments in a package older than version 3"))), (!Array.isArray(i.states) || !i.states.length) && Je(h("the state list"));
  const k = i.states;
  if (k.length > t.maxStates)
    throw new At(h`The .lyl file has more than ${t.maxStates} undo states.`);
  const J = /* @__PURE__ */ new Set();
  for (const z of k)
    (!Et(z) || !Bt(z.id, 200)) && Je(h("a state")), J.has(z.id) && Je(h("a state is listed twice")), J.add(z.id);
  let R = i.sceneStateId;
  if (R === void 0 && Et(i.history) && Array.isArray(i.history.entries) && Number.isInteger(i.history.index)) {
    const z = i.history.entries[i.history.index];
    Et(z) && (R = z.stateId);
  }
  R === void 0 && k.length === 1 && (R = k[0].id), (!Bt(R, 200) || !J.has(R)) && Je(h("the current state is missing"));
  const L = k.find((z) => z.id === R);
  if ((!Array.isArray(L.nodes) || !Array.isArray(L.rootNodeIds)) && Je(h("the current state has no nodes")), L.nodes.length > t.maxNodes)
    throw new At(h`The .lyl file has more than ${t.maxNodes} objects.`);
  const Z = /* @__PURE__ */ new Map();
  for (const z of L.nodes) {
    (!Et(z) || !Bt(z.nodeId, 1024) || !Et(z.definition)) && Je(h("an object node"));
    const q = z, ee = q.definition;
    Z.has(q.nodeId) && Je(h`object ${String(q.nodeId).slice(0, 80)} is listed twice`), Bt(ee.kind, 64) || Je(h`object ${String(ee.name ?? q.nodeId).slice(0, 80)} has no kind`);
    for (const ae of df)
      ee[ae] !== void 0 && (typeof ee[ae] != "number" || !Number.isFinite(ee[ae]) || Math.abs(ee[ae]) > 1e7) && Je(h`object ${String(ee.name ?? q.nodeId).slice(0, 80)} has an invalid ${ae}`);
    for (const ae of hf)
      (typeof ee[ae] != "number" || !Number.isFinite(ee[ae]) || ee[ae] < 0 || ee[ae] > 1e7) && Je(h`object ${String(ee.name ?? q.nodeId).slice(0, 80)} has an invalid ${ae}`);
    if (q.importedMesh !== void 0) {
      Et(q.importedMesh) || Je(h("an imported mesh record"));
      const ae = q.importedMesh;
      for (const re of ["meshAssetId", "sourceAssetId"])
        ae[re] !== void 0 && (!Bt(ae[re], 200) || !y.has(ae[re])) && Je(h`object ${String(ee.name ?? q.nodeId).slice(0, 80)} refers to a missing asset`);
    }
    const Q = q.groupedShapeNodeIds ?? [];
    (!Array.isArray(Q) || Q.some((ae) => !Bt(ae, 1024))) && Je(h("a group member list")), Z.set(q.nodeId, { nodeId: q.nodeId, objectType: typeof q.objectType == "string" ? q.objectType : "native", definition: ee, ...q.importedMesh ? { importedMesh: q.importedMesh } : {}, children: Q, raw: q });
  }
  const W = L.rootNodeIds;
  W.some((z) => typeof z != "string" || !Z.has(z)) && Je(h("a top-level object is missing")), new Set(W).size !== W.length && Je(h("a top-level object is listed twice"));
  const I = /* @__PURE__ */ new Map();
  for (const z of Z.values())
    for (const q of z.children)
      Z.has(q) || Je(h`group ${String(z.definition.name ?? z.nodeId).slice(0, 80)} has a missing member`), (I.has(q) || W.includes(q)) && Je(h("an object belongs to two groups")), I.set(q, z.nodeId);
  const O = (z) => {
    let q = 0;
    for (let ee = z; ee !== void 0 && !(++q > t.maxDepth + 1); ee = I.get(ee))
      ;
    return q;
  };
  for (const z of Z.keys())
    if (O(z) > t.maxDepth)
      throw new At(h`Groups in the .lyl file nest deeper than ${t.maxDepth} levels (or form a cycle).`);
  const te = /* @__PURE__ */ new Set(), ce = (z) => {
    if (!te.has(z)) {
      te.add(z);
      for (const q of Z.get(z).children)
        ce(q);
    }
  };
  W.forEach((z) => ce(z));
  for (const z of Z.keys())
    te.has(z) || Je(h("an object belongs to no group and is not top-level"));
  const ue = (z) => Array.isArray(z) ? z : [];
  return {
    name: Bt(u.projectName, 200) ? u.projectName : "",
    formatVersion: l,
    schema: i.schema,
    ...typeof i.createdWithVersion == "string" ? { createdWithVersion: i.createdWithVersion.slice(0, 40) } : {},
    ...typeof u.units == "string" ? { units: u.units } : {},
    roots: W,
    nodes: Z,
    assets: y,
    groups: ue(i.groups).filter(Et),
    features: ue(i.features).filter(Et),
    sketches: ue(i.sketches).length,
    exactCad: ue(i.exactCad).length,
    attachments: ue(i.attachments).length,
    states: k.length,
    workplanes: ue(i.workplanes).filter((z) => Et(z) && z.kind !== "base").length,
    editor: Et(i.editor) ? i.editor : void 0,
    thumbnail: o.has("thumbnail.png"),
    asset: C
  };
}
const Ca = [1, 0, 0, 0, 1, 0, 0, 0, 1], On = (e, t) => {
  const n = new Array(9).fill(0);
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 3; r++)
      for (let s = 0; s < 3; s++)
        n[o * 3 + r] += e[o * 3 + s] * t[s * 3 + r];
  return n;
}, jr = (e, t) => [e[0] * t[0] + e[1] * t[1] + e[2] * t[2], e[3] * t[0] + e[4] * t[1] + e[5] * t[2], e[6] * t[0] + e[7] * t[1] + e[8] * t[2]], Ia = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], ja = (e) => [e[0], e[3], e[6], e[1], e[4], e[7], e[2], e[5], e[8]];
function uo(e, t) {
  const n = t * Math.PI / 180, o = Math.cos(n), r = Math.sin(n);
  return e === "x" ? [1, 0, 0, 0, o, -r, 0, r, o] : e === "y" ? [o, 0, r, 0, 1, 0, -r, 0, o] : [o, -r, 0, r, o, 0, 0, 0, 1];
}
const Oo = [1, 0, 0, 0, 0, -1, 0, 1, 0], mf = (e) => jr(Oo, e), Kn = (e) => Math.abs(e) < 1e-9 ? 0 : Number(e.toFixed(9)), gf = { origin: [0, 0, 0], R: Ca, scale: [1, 1, 1] }, We = (e, t, n = 0) => typeof e[t] == "number" && Number.isFinite(e[t]) ? e[t] : n, bf = (e) => typeof e.color == "string" && /^#[0-9a-fA-F]{6}$/.test(e.color) ? e.color.toLowerCase() : "#9aa7b4", yf = (e, t) => (typeof e.name == "string" && e.name.trim() ? e.name.trim() : t).replace(/[\u0000-\u001f]/g, " ").slice(0, 150), wf = /* @__PURE__ */ new Set(["id", "name", "kind", "color", "x", "z", "elevation", "size", "width", "depth", "height", "rotation", "rotationX", "rotationZ", "locked", "hidden", "hole", "steps", "segments", "transparent"]), Oa = (e) => e == null || e === !1 || e === 0 || e === "" || Array.isArray(e) && !e.length || typeof e == "object" && e !== null && !Array.isArray(e) && !Object.keys(e).length, jt = (e, t) => {
  const n = pl(e);
  return ml({ ...n, values: { ...n.values, ...t } });
}, tn = 32, xf = {
  box: { keys: ["radius"], build: (e, t, n, o) => ({ node: { kind: "box", size: [t, o, n] } }) },
  cylinder: { keys: [], build: (e, t, n, o, r) => Math.abs(t - o) < 1e-9 ? { node: { kind: "cylinder", radius: t / 2, height: n, segments: 64 } } : r(jt("ellipse", { width: t, depth: o, height: n, segments: tn })) },
  ellipse: { keys: [], build: (e, t, n, o, r) => r(jt("ellipse", { width: t, depth: o, height: n, segments: tn })) },
  sphere: { keys: [], build: (e, t, n, o) => ({ node: { kind: "sphere", radius: t / 2, segments: 48 }, scale: [1, o / t, n / t] }) },
  cone: { keys: ["topRadius", "baseRadius"], build: (e, t, n, o, r) => {
    const s = We(e, "baseRadius", t / 2), i = s > 0 ? We(e, "topRadius", 0) / s * t / 2 : 0, l = i > 1e-9 ? r(jt("frustum", { bottomDiameter: t, topDiameter: 2 * i, height: n, segments: tn })) : r(jt("cone", { diameter: t, height: n, segments: tn }));
    return l && { ...l, scale: [1, o / t, 1] };
  } },
  halfSphere: { keys: [], build: (e, t, n, o, r) => {
    const s = r(jt("hemisphere", { radius: t / 2, profileSegments: 16, segments: tn }));
    return s && { ...s, scale: [1, o / t, n / (t / 2)] };
  } },
  paraboloid: { keys: [], build: (e, t, n, o, r) => {
    const s = r(jt("paraboloid", { diameter: t, height: n, profileSegments: 16, segments: tn }));
    return s && { ...s, scale: [1, o / t, 1] };
  } },
  torus: { keys: ["torusTubeRatio"], build: (e, t, n, o, r) => {
    const s = n / 2, i = t / 2 - s;
    if (!(i > s * 0.05))
      return;
    const l = r(jt("torus", { majorRadius: i, tubeRadius: s, segments: tn, tubeSegments: 24 }));
    return l && { ...l, scale: [1, o / t, 1] };
  } },
  tube: { keys: ["bevel"], build: (e, t, n, o, r) => {
    const s = We(e, "bevel", t / 4);
    if (!(s > 0 && s < t / 2))
      return;
    const i = r(jt("tube", { outerDiameter: t, wallThickness: s, height: n, segments: tn }));
    return i && { ...i, scale: [1, o / t, 1] };
  } },
  polygon: { keys: ["sides", "polygonRoof"], build: (e, t, n, o, r) => {
    const s = Math.round(We(e, "sides", 6));
    if (s < 3 || s > 32)
      return;
    const i = r(jt("polygon", { diameter: 2, height: n, sides: s }));
    if (!i)
      return;
    const l = Array.from({ length: s }, (v, E) => Math.sin(2 * Math.PI * E / s)), d = Array.from({ length: s }, (v, E) => -Math.cos(2 * Math.PI * E / s)), u = Math.max(...l) - Math.min(...l), y = Math.max(...d) - Math.min(...d);
    return { ...i, scale: [t / u, o / y, 1] };
  } },
  pyramid: { keys: ["sides", "topWidth", "topDepth"], build: (e, t, n, o, r) => Math.round(We(e, "sides", 4)) === 4 && !We(e, "topWidth") && !We(e, "topDepth") ? r(jt("pyramid", { width: t, depth: o, height: n })) : void 0 },
  wedge: { keys: [], build: (e, t, n, o, r) => r(jt("wedge", { width: t, depth: o, height: n })) },
  // Layerling rounds the upright edges only (topBottomFillet rounds top and bottom, listed if set);
  // CrispCAD's rounded-box rounds every edge, so the body is built as a prism mesh of that outline.
  roundedBox: { keys: ["cornerFillet", "roundedBoxQuality"], build: (e, t, n, o) => ({ node: kf(t, o, n, Math.min(Math.max(We(e, "cornerFillet", 0), 0), t / 2, o / 2), Math.max(2, Math.min(32, Math.round(We(e, "roundedBoxQuality", 8))))), mesh: !0 }) },
  slot: { keys: ["bevel"], build: (e, t, n, o, r) => t >= o ? r(jt("capsule", { length: t, width: o, height: n, segments: 24 })) : void 0 }
};
function kf(e, t, n, o, r) {
  const s = [], i = [[e / 2 - o, t / 2 - o, 0], [-e / 2 + o, t / 2 - o, 90], [-e / 2 + o, -t / 2 + o, 180], [e / 2 - o, -t / 2 + o, 270]];
  for (const [v, E, C] of i)
    for (let k = 0; k <= (o > 0 ? r : 0); k++) {
      const J = (C + 90 * k / r) * Math.PI / 180;
      s.push([v + o * Math.cos(J), E + o * Math.sin(J)]);
    }
  const l = [], d = s.length, u = -n / 2, y = n / 2;
  for (let v = 0; v < d; v++) {
    const [E, C] = s[v], [k, J] = s[(v + 1) % d];
    l.push(0, 0, y, E, C, y, k, J, y, 0, 0, u, k, J, u, E, C, u, E, C, u, k, J, u, k, J, y, E, C, u, k, J, y, E, C, y);
  }
  return { kind: "mesh", positions: l.map(Kn), indices: Ta(l) };
}
function vf(e, t) {
  const n = [];
  return e === "box" && We(t, "radius") > 0 && n.push(h("rounded edges")), ["cylinder", "ellipse", "slot"].includes(e) && We(t, "bevel") > 0 && n.push(h("bevelled edges")), e === "roundedBox" && We(t, "topBottomFillet") > 0 && n.push(h("rounded top and bottom")), n;
}
function ft(e, t, n, o = 1) {
  const r = e.get(t) ?? { count: 0, names: [] };
  r.count += o, r.names.length < 5 && n && !r.names.includes(n) && r.names.push(n), e.set(t, r);
}
function $f(e, t) {
  const n = On(On(uo("x", We(e, "rotationX")), uo("y", We(e, "rotation"))), uo("z", We(e, "rotationZ"))), o = t.scale, r = Math.abs(o[0] - o[1]) < 1e-9 && Math.abs(o[1] - o[2]) < 1e-9;
  let s = [We(e, "width"), We(e, "height"), We(e, "depth")], i = !0;
  if (r)
    s = [s[0] * o[0], s[1] * o[0], s[2] * o[0]];
  else if (n.every((u) => Math.abs(u) < 1e-9 || Math.abs(Math.abs(u) - 1) < 1e-9)) {
    const u = ja(n).map(Math.abs), y = jr(u, o);
    s = [s[0] * y[0], s[1] * y[1], s[2] * y[2]];
  } else
    i = !1;
  const l = [We(e, "x") * o[0], (We(e, "elevation") + We(e, "height") / 2) * o[1], We(e, "z") * o[2]];
  return { centre: Ia(t.origin, jr(t.R, l)), R: On(t.R, n), size: s, scaled: !r || Math.abs(o[0] - 1) > 1e-9, ok: i };
}
function mi(e, t, n = [1, 1, 1], o = Ca) {
  const r = To(On(On(On(Oo, t), ja(Oo)), o));
  return { position: mf(e).map(Kn), rotation: r.map(Kn), scale: n.map((s) => Kn(s)) };
}
function Mf(e) {
  if (e.length < 16)
    return;
  const t = new TextDecoder().decode(e.subarray(0, 8));
  if (t !== "LYLMSH1\0" && t !== "SKFMSH1\0")
    return;
  const n = new DataView(e.buffer, e.byteOffset, e.byteLength), o = n.getUint32(8, !0), r = n.getUint32(12, !0);
  if (o % 9 || o === 0 || r !== 0 && r !== o || e.length !== 16 + 8 * (o + r))
    return;
  const s = new Array(o);
  for (let i = 0; i < o; i++) {
    const l = n.getFloat64(16 + 8 * i, !0);
    if (!Number.isFinite(l) || Math.abs(l) > 1e7)
      return;
    s[i] = l;
  }
  return s;
}
function Da(e) {
  const t = [1 / 0, 1 / 0, 1 / 0], n = [-1 / 0, -1 / 0, -1 / 0];
  for (let o = 0; o < e.length; o += 3)
    for (let r = 0; r < 3; r++)
      t[r] = Math.min(t[r], e[o + r]), n[r] = Math.max(n[r], e[o + r]);
  return { min: t, max: n };
}
function Sf(e, t) {
  const n = Da(e), o = n.min.map((l, d) => (l + n.max[d]) / 2), r = n.min.map((l, d) => n.max[d] - l), s = [t[0], t[2], t[1]], i = r.map((l, d) => l > 1e-12 ? s[d] / l : 1);
  return e.map((l, d) => Kn((l - o[d % 3]) * i[d % 3]));
}
const Ta = (e) => Array.from({ length: e.length / 3 }, (t, n) => n);
function Ef(e, t) {
  const n = t.importedMesh, o = t.definition, r = typeof n?.meshAssetId == "string" ? n.meshAssetId : void 0, s = typeof n?.sourceAssetId == "string" ? n.sourceAssetId : void 0;
  if (s) {
    const i = e.project.assets.get(s), l = String(i.sourceFormat ?? i.path.split(".").pop() ?? "").toLowerCase(), d = e.project.asset(s);
    if (["stl", "obj", "3mf"].includes(l)) {
      let u;
      try {
        l === "stl" ? u = xa(d).positions : u = (Ea(`source.${l}`, d) ?? []).flatMap((y) => y.positions);
      } catch {
        if (!r)
          return { reason: h`${l.toUpperCase()} source that cannot be read` };
        u = [];
      }
      if (u.length) {
        const y = [We(n, "baseWidth", NaN), We(n, "baseDepth", NaN), We(n, "baseHeight", NaN)], v = Da(u), E = v.min.map((k, J) => v.max[J] - k), C = (k) => y.every((J, R) => !Number.isFinite(J) || Math.abs(J - k[R]) <= 1e-3 * Math.max(1, J));
        if (!C(E) && C([E[0], E[2], E[1]]))
          for (let k = 0; k < u.length; k += 3) {
            const J = u[k + 1];
            u[k + 1] = -u[k + 2], u[k + 2] = J;
          }
        return { positions: u };
      }
    } else if (!r)
      return { reason: h`${l.toUpperCase() || "?"} source (import it on its own)` };
  }
  if (r) {
    const i = Mf(e.project.asset(r));
    if (!i)
      return { reason: h("mesh asset in an unknown layout") };
    const l = new Array(i.length);
    for (let d = 0; d < i.length; d += 3)
      l[d] = i[d], l[d + 1] = -i[d + 2], l[d + 2] = i[d + 1];
    return { positions: l };
  }
  return { reason: h`${String(o.kind)} without geometry` };
}
function pr(e, t) {
  const n = Me();
  return e.fragment.nodes[n] = { ...t, id: n }, n;
}
function Af(e) {
  return (t) => {
    if (!e.generated)
      return;
    const n = e.generated(t, t.preset), o = n.nodes[n.roots[0]];
    if (n.roots.length !== 1 || !o)
      return;
    const { id: r, name: s, color: i, transform: l, ...d } = o;
    return { node: d, version: n.version, preset: !0 };
  };
}
function gi(e, t, n, o) {
  for (const [r, s] of Object.entries(t))
    wf.has(r) || o.includes(r) || r.startsWith("grouped") || r === "groupOperation" || r === "multicolor" || Oa(s) || ft(e.simplified, h`setting ${r}`, n);
}
function Do(e, t, n, o, r) {
  const s = e.project.nodes.get(t), i = s.definition, l = String(i.kind), d = yf(i, l), u = $f(i, n), y = bf(i), v = i.hole === !0 ? { role: "hole" } : {};
  i.locked === !0 && ft(e.simplified, h("lock"), d), i.hidden === !0 && o && ft(e.simplified, h("hidden state of a group member"), d);
  const E = e.project.features.some((I) => I.outputObjectId === i.id && !["group", "boolean-subtraction", "boolean-intersection", "boolean-union"].includes(String(I.type))), C = s.children.length > 0, k = (I) => {
    const O = Ef(e, s);
    if ("reason" in O)
      return ft(e.skipped, I ?? O.reason, d), [];
    if (!u.ok)
      return ft(e.skipped, h("turned member of a group resized out of proportion"), d), [];
    if (e.coordinates += O.positions.length, e.coordinates > e.limits.maxMeshCoordinates)
      throw new At(h`The meshes in the .lyl file have more than ${e.limits.maxMeshCoordinates / 3} vertices.`);
    const te = Sf(O.positions, u.size);
    return e.meshes++, I && ft(e.simplified, I, d), [pr(e, { kind: "mesh", positions: te, indices: Ta(te), name: d, color: y, ...v, transform: mi(u.centre, u.R) })];
  };
  if (C) {
    const I = String(i.groupOperation ?? "group"), O = e.project.groups.find((re) => re.objectId === i.id || re.nodeId === t), te = String(O?.operation ?? ""), ce = { origin: Ia(u.centre, jr(u.R, [0, -u.size[1] / 2, 0])), R: u.R, scale: [1, 1, 1].map((re, g) => {
      const p = We(i, ["groupedBaseWidth", "groupedBaseHeight", "groupedBaseDepth"][g], NaN), b = [We(i, "width"), We(i, "height"), We(i, "depth")][g];
      return Number.isFinite(p) && p > 1e-12 ? u.size[g] / p : u.size[g] / Math.max(b, 1e-12);
    }) };
    if (I === "bundle" && !o) {
      if (E)
        return k(h("bundle with a baked edge treatment, kept as a mesh"));
      const re = Me(), g = [];
      e.groupsOut.push({ id: re, name: d, members: g, ...r ? { parent: r } : {} }), e.bundles++;
      for (const p of s.children)
        g.push(...Do(e, p, ce, !1, re));
      return i.hidden === !0 && e.suppressed.push(...g), [];
    }
    const ue = I === "intersect" || I === "intersection" || te === "boolean-intersection";
    if (E || !(I === "group" || I === "bundle" || ue))
      return k(E ? h("group with a baked edge treatment, kept as a mesh") : h`group operation ${I}, kept as a mesh`);
    const q = { nodes: new Set(Object.keys(e.fragment.nodes)), skipped: structuredClone([...e.skipped]), simplified: structuredClone([...e.simplified]), counts: [e.editable, e.meshes, e.groups, e.coordinates] }, ee = s.children.flatMap((re) => Do(e, re, ce, !0));
    if (ee.length !== s.children.length || I === "bundle" && s.children.some((re) => e.project.nodes.get(re).definition.hole === !0)) {
      for (const re of Object.keys(e.fragment.nodes))
        q.nodes.has(re) || delete e.fragment.nodes[re];
      e.skipped.clear();
      for (const [re, g] of q.skipped)
        e.skipped.set(re, g);
      e.simplified.clear();
      for (const [re, g] of q.simplified)
        e.simplified.set(re, g);
      return [e.editable, e.meshes, e.groups, e.coordinates] = q.counts, k(h("group with parts that cannot be rebuilt, kept as a mesh"));
    }
    e.groups++;
    const ae = ee.some((re) => e.fragment.nodes[re].role === "hole");
    if (ue)
      return [pr(e, { kind: "boolean", operation: "intersect", inputs: ee, name: d, color: y, ...v, transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } })];
    if (I === "bundle")
      for (const re of ee)
        delete e.fragment.nodes[re].role;
    return [pr(e, { kind: "boolean", operation: "union", inputs: ee, ...ae ? { useHoleRoles: !0 } : {}, name: d, color: y, ...v, transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } })];
  }
  if (s.importedMesh && (s.importedMesh.sourceAssetId || s.importedMesh.meshAssetId) || l === "mesh")
    return gi(e, i, d, []), k(E ? h("baked edge treatment, kept as a mesh") : void 0);
  const J = xf[l];
  if (!J)
    return ft(e.skipped, h`shape ${l}`, d), [];
  if (!u.ok)
    return ft(e.skipped, h("turned member of a group resized out of proportion"), d), [];
  const [R, L, Z] = u.size;
  if (!(R > 0 && L > 0 && Z > 0))
    return ft(e.skipped, h`${l} without size`, d), [];
  let W;
  try {
    W = J.build(i, R, L, Z, Af(e));
  } catch {
    W = void 0;
  }
  if (!W)
    return ft(e.skipped, e.generated ? h`shape ${l} with these settings` : h`shape ${l} (no shape generator in this host)`, d), [];
  gi(e, i, d, J.keys);
  for (const I of vf(l, i))
    ft(e.simplified, `${l}: ${I}`, d);
  return W.version && (e.version = Math.max(e.version, W.version)), W.mesh ? (e.meshes++, e.coordinates += W.node.positions.length) : e.editable++, [pr(e, { ...W.node, name: d, color: y, ...v, transform: mi(u.centre, u.R, W.scale ?? [1, 1, 1], W.local) })];
}
function hd(e, t, n = {}) {
  const o = n.limits ?? Aa, r = pf(t, o), s = (r.name || e.replace(/^.*[\\/]/, "").replace(/\.(lyl|skf)$/i, "") || "Layerling").slice(0, 150), i = Or(s), l = { project: r, limits: o, ...n.generated ? { generated: n.generated } : {}, fragment: i, skipped: /* @__PURE__ */ new Map(), simplified: /* @__PURE__ */ new Map(), coordinates: 0, editable: 0, meshes: 0, groups: 0, bundles: 0, version: 7, groupsOut: [], suppressed: [] };
  for (const v of r.roots) {
    const E = Do(l, v, gf, !1);
    i.roots.push(...E), r.nodes.get(v).definition.hidden === !0 && l.suppressed.push(...E);
  }
  for (const v of l.groupsOut)
    for (const E of v.members)
      i.roots.includes(E) || i.roots.push(E);
  const d = l.groupsOut.filter((v) => v.members.length || l.groupsOut.some((E) => E.parent === v.id));
  (d.length || l.suppressed.length) && (l.version = Math.max(l.version, 50), i.assembly = { version: 1, ...d.length ? { groups: d.map((v) => ({ id: v.id, name: v.name, members: v.members, ...v.parent ? { parent: v.parent } : {} })) } : {}, ...l.suppressed.length ? { suppressed: [...l.suppressed] } : {} }), i.version = l.version, r.states > 1 && ft(l.skipped, h("undo states"), "", r.states - 1), r.sketches && ft(l.skipped, h("sketch records"), "", r.sketches), r.exactCad && ft(l.skipped, h("exact B-rep records"), "", r.exactCad), r.attachments && ft(l.skipped, h("attachments"), "", r.attachments), r.workplanes && ft(l.skipped, h("offset workplanes"), "", r.workplanes);
  const u = r.editor ?? {};
  for (const v of ["tapeMeasurements", "savedViews", "cornerRulers", "notes"])
    Oa(u[v]) || ft(l.skipped, h`editor state ${v}`, "");
  if (!i.roots.length)
    throw new At(h("The .lyl file holds no object CrispCAD can import."));
  const y = (v) => [...v].map(([E, C]) => ({ kind: E, count: C.count, names: C.names }));
  return { fragment: i, report: { project: s, formatVersion: r.formatVersion, ...r.createdWithVersion ? { createdWithVersion: r.createdWithVersion } : {}, bodies: i.roots.length, editable: l.editable, meshes: l.meshes, groups: l.groups, bundles: l.bundles, suppressed: l.suppressed.length, skipped: y(l.skipped), simplified: y(l.simplified) } };
}
function pd(e) {
  const t = [h`Imported ${e.project} (layerling format ${e.formatVersion}): ${e.bodies} bodies; ${e.editable} editable shapes, ${e.meshes} meshes, ${e.groups} groups rebuilt from their parts, ${e.bundles} bundles as assembly groups.`];
  e.suppressed && t.push(h`${e.suppressed} hidden bodies imported suppressed.`);
  const n = (o) => `${o.kind} (${o.count})${o.names.length ? ": " + o.names.join(", ") : ""}`;
  return e.skipped.length && t.push(h("Not carried over:"), ...e.skipped.map((o) => "  " + n(o))), e.simplified.length && t.push(h("Carried over, but without:"), ...e.simplified.map((o) => "  " + n(o))), t.join(`
`);
}
const Yo = "https://library.ldraw.org", Wo = { "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/", "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/" }, Na = "Not affiliated with or endorsed by LDraw.org. LEGO® and Technic are trademarks of the LEGO Group, which does not sponsor, authorize or endorse this project. LDraw™ is a trademark of the Estate of James Jessiman.", Ko = "The LDraw files were combined and converted to a triangle mesh in millimetres (1 LDU = 0.4 mm, Z up) by CrispCAD; vertices were welded, T-junctions split and open loops capped so that each part is a closed solid where possible.", Cf = ["parts/s/", "parts/", "p/48/", "p/8/", "p/", "models/"], bi = (e) => {
  const t = Cf.findIndex((n) => e.startsWith(n));
  return t === 1 ? 0 : t === 0 ? 1 : t < 0 ? 9 : t;
}, If = (e) => Object.keys(Wo).filter((t) => e?.includes(t)), Yt = (e) => e.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
function yi(e) {
  const t = e.filter((i) => i.source === "library").sort((i, l) => bi(i.rel) - bi(l.rel) || i.rel.localeCompare(l.rel)).map((i) => ({
    rel: i.rel,
    title: Yt(i.header.title),
    author: Yt(i.header.author ?? "unknown"),
    editors: i.header.editors.map(Yt),
    license: Yt(i.header.license ?? "see CAreadme.txt"),
    licenses: If(i.header.license),
    url: `${Yo}/library/${/^Unofficial_/i.test(i.header.org ?? "") ? "unofficial" : "official"}/${i.rel}`
  })), n = /* @__PURE__ */ new Map();
  for (const i of t) {
    const l = /^(.*?)\s*\[([^\]]+)\]$/.exec(i.author);
    l && l[1] && n.set(l[2].toLowerCase(), i.author);
  }
  for (const i of t)
    i.editors = [...new Set(i.editors.map((l) => n.get(l.toLowerCase()) ?? l))].filter((l) => l !== i.author);
  const o = e.filter((i) => i.source === "local").map((i) => ({ name: i.name, title: Yt(i.header.title), author: i.header.author ? Yt(i.header.author) : null, license: i.header.license ? Yt(i.header.license) : null })), r = [...new Set(t.flatMap((i) => [i.author, ...i.editors]))].sort((i, l) => i.localeCompare(l)), s = [...new Set(t.flatMap((i) => i.licenses))];
  return { library: t, local: o, authors: r, licenses: s, unlicensed: t.filter((i) => !i.licenses.includes("CC BY 4.0")).map((i) => i.rel) };
}
function jf(e, { title: t, libraryDate: n = "" }) {
  const o = [`Credits and licences for: ${t}`, ""];
  if (e.library.length) {
    o.push(`This 3D model is an adaptation of ${e.library.length} files of the LDraw.org Parts Library`, `(${Yo}${n ? `, library update ${n}` : ""}), made with CrispCAD.`, "", `Changes: ${Ko}`, "", "The source files are licensed as stated on each file below:", ...e.licenses.map((r) => `  ${r}: ${Wo[r]}`), "  (CC BY 2.0 and CC BY 4.0: parts of the file are under either licence, see CAreadme.txt in the library)", "", `Authors: ${e.authors.join(", ")}`, "", "Files used (path - title - author [later edits] - licence - source):");
    for (const r of e.library)
      o.push(`  ${r.rel} - ${r.title} - ${r.author}${r.editors.length ? ` [edits: ${r.editors.join(", ")}]` : ""} - ${r.license} - ${r.url}`);
    o.push("");
  }
  if (e.local.length) {
    o.push("Files of the model itself (not from the LDraw library; a licence is what the file states):");
    for (const r of e.local)
      o.push(`  ${r.name}${r.title ? ` - ${r.title}` : ""}${r.author ? ` - ${r.author}` : ""}${r.license ? ` - ${r.license}` : ""}`);
    o.push("");
  }
  return o.push(Na, ""), o.join(`
`);
}
function fo(e, t, n = ", ") {
  let o = "";
  for (let r = 0; r < e.length; r++) {
    const s = e.length - r, i = ` and ${s} more`, l = (o ? o + n : "") + e[r];
    if (l.length + (s > 1 ? ` and ${s - 1} more`.length : 0) > t)
      return o ? o + i : e[0].slice(0, Math.max(0, t - i.length)) + i;
    o = l;
  }
  return o;
}
const Of = (e = /* @__PURE__ */ new Date()) => e.toISOString().slice(0, 10);
function Df(e, t, n, o) {
  if (!e.library.length || e.unlicensed.length)
    return null;
  const r = e.library.find((L) => L.rel === t.rel) ?? e.library[0], s = n(r.rel);
  if (!s)
    return null;
  const i = new TextEncoder().encode(s), l = Yt(t.title || r.title || r.rel).slice(0, 200) || r.rel, d = o.libraryDate ? `library update ${o.libraryDate}` : "LDraw.org Parts Library", u = e.licenses.includes("CC BY 2.0"), y = `"${l}" (${r.rel}) adapted from ${e.library.length} file${e.library.length === 1 ? "" : "s"} of the LDraw.org Parts Library (${Yo}, ${d}). Licensed under CC BY 4.0 (${Wo["CC BY 4.0"]})${u ? "; some files also under CC BY 2.0 (see CAreadme.txt)" : ""}. Authors: `, v = ". Files: ", E = `. ${Na}`, C = 4e3 - y.length - v.length - E.length, k = fo(e.authors, Math.floor(C * 0.6)), J = fo(e.library.map((L) => L.rel), C - k.length);
  return {
    id: `ldraw-${r.rel.replace(/\.dat$/i, "").replace(/[^a-zA-Z0-9_-]+/g, "-")}`.replace(/-+$/, "").slice(0, 96),
    version: Yt(o.libraryDate ? `LDraw.org Parts Library ${o.libraryDate}` : "LDraw.org Parts Library").slice(0, 96),
    title: l,
    author: fo(e.authors, 1e3) || "unknown",
    sourceUrl: r.url,
    licence: {
      spdx: "CC-BY-4.0",
      scope: "asset",
      attribution: y + k + v + J + E,
      evidenceUrl: r.url,
      capturedOn: o.date,
      review: "accepted",
      reviewer: "CrispCAD LDraw import licence gate: every library file used carries a !LICENSE line naming CC BY 4.0"
    },
    // The original is the main library file exactly as it was read.
    original: { url: r.url, format: "ldraw", sha256: _o(i), bytes: i.length },
    derivatives: [],
    modificationNotes: Ko,
    conversion: { sourceUnits: "ldu", unitAssumption: "1 LDU = 0.4 mm (LDraw convention).", sourceUpAxis: "-Y", toMillimetresZUp: [0.4, 0, 0, 0, 0, 0, -0.4, 0, 0, 0.4, 0, 0, 0, 0, 0, 1] }
  };
}
function Tf(e) {
  const t = [...e.matchAll(/\bCC0\b(?:[ -]?1\.0)?|\bCC[ -]BY(?:[ -](?:NC|ND|SA))*[ -]\d\.\d\b/gi)].map((n) => n[0]);
  return t.length ? t : /^redistributable under ccal version 2\.0\b/i.test(e) ? ["CC BY 2.0"] : [e.replace(/\s*:\s*see \S+\s*$/i, "")];
}
const wi = (e) => Number(e.noDerivatives) * 4 + Number(e.nonCommercial) * 2 + Number(e.shareAlike);
function Nf(e, t) {
  const n = e.header.license?.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  if (!n)
    return { kind: "none" };
  const o = n.length > 120 ? n.slice(0, 119) + "…" : n;
  if (/\bnot\s+redistributable\b|\ball rights reserved\b|\bno redistribution\b/i.test(n))
    throw new yt(h`${t}: its licence line says “${o}”, so it must not be passed on, and CrispCAD does not import it. Ask its author for another licence, or use another part.`);
  const r = Tf(n), s = r.map(gl);
  if (e.source === "library" && /^(?!Unofficial_)/i.test(e.header.org ?? "Unofficial_") && s.every((d) => d && /^CC-BY-[24]\.0$/.test(d.id)) && s.some((d) => d.id === "CC-BY-4.0"))
    return { kind: "official" };
  const l = r.map((d, u) => ({ id: s[u] ? d : o, terms: s[u] })).sort((d, u) => (u.terms ? wi(u.terms) : 9) - (d.terms ? wi(d.terms) : 9))[0];
  return { kind: "stated", terms: Ro(l.id, t, { nonCommercial: !0 }) };
}
function Pf(e, t) {
  const n = /* @__PURE__ */ new Map(), o = [];
  for (const { name: r, title: s, origin: i } of e) {
    const l = Nf(i, s);
    n.set(r, l), l.kind === "stated" && l.terms.nonCommercial && o.push(`${s} (${l.terms.id})`);
  }
  if (o.length && !t.nonCommercial) {
    const r = [...new Set(o)];
    throw new Po(r.length > 20 ? [...r.slice(0, 20), h`${r.length - 20} more`] : r, "import");
  }
  return n;
}
const Rf = Object.freeze({ maxModelBytes: 16 * 1048576, maxFiles: 6e3, maxFileBytes: 8 * 1048576, maxTotalBytes: 128 * 1048576, maxTriangles: 15e5, maxParts: 3e3 }), md = Object.freeze({ maxModelBytes: 4 * 1048576, maxFiles: 2e3, maxFileBytes: 4 * 1048576, maxTotalBytes: 32 * 1048576, maxTriangles: 4e5, maxParts: 600 });
class xi extends yt {
  constructor(n, o) {
    const r = n.slice(0, 12).join(", ") + (n.length > 12 ? ", …" : "");
    super(o ? h`The LDraw library and the model do not have ${n.length} needed files: ${r}. Nothing was imported.` : h`The model needs LDraw library files (${r}), and no LDraw library is chosen. Nothing was imported.`);
    Te(this, "missing");
    Te(this, "hadLibrary");
    this.missing = n, this.hadLibrary = o, this.name = "LdrawMissingError";
  }
}
const ki = /* @__PURE__ */ new WeakMap();
async function Lf(e) {
  if (!e)
    return /* @__PURE__ */ new Map();
  let t = ki.get(e);
  return t || ki.set(e, t = e.has("ldconfig.ldr") ? wl(await e.read("ldconfig.ldr")) : /* @__PURE__ */ new Map()), t;
}
const qn = (e) => e.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/^[~_=|]+/, "").replace(/\s+/g, " ").trim(), ho = (e) => {
  const t = Math.round(e * 1e4) / 1e4;
  return t === 0 ? 0 : t;
};
function _f(e) {
  const t = e.trim().replace(/\.dat$/i, "").toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(t))
    throw new yt(h`${e.slice(0, 80)} is not an LDraw part number (for example 3001 or 3062b).`);
  return `${t}.dat`;
}
async function gd(e, t, n, o = 256) {
  const r = /^\s*0\s+FILE\s/m.test(t) ? xo(t) : null, s = new Set(r ? r.files.keys() : [Kt(e)]), i = [], l = /* @__PURE__ */ new Set(), d = Yn(t.split(/\r?\n/));
  for (; d.length; ) {
    const u = d.pop(), y = Kt(u);
    if (s.has(y) || l.has(y))
      continue;
    l.add(y);
    const v = await n(u);
    if (v === null)
      continue;
    if (i.length >= o)
      throw new yt(h`The model uses more than ${o} files beside it.`);
    const E = /^\s*0\s+FILE\s/m.test(v) ? xo(v) : null, C = E ? E.files.get(E.main) : v;
    if (i.push(`0 FILE ${y}
${C}
0 NOFILE`), d.push(...Yn(C.split(/\r?\n/))), E)
      for (const [k, J] of E.files)
        k !== E.main && !s.has(k) && !l.has(k) && (l.add(k), i.push(`0 FILE ${k}
${J}
0 NOFILE`), d.push(...Yn(J.split(/\r?\n/))));
  }
  return i.length ? [r ? t : `0 FILE ${Kt(e)}
${t}
0 NOFILE`, ...i].join(`
`) : t;
}
const Ff = 5e-3, Mn = "__root__";
async function bd(e, t, n = {}) {
  const o = n.limits ?? Rf, r = new Map([...n.local ?? []].map(([H, ne]) => [Kt(H), ne])), s = n.colour ?? ("part" in t ? "71" : "16");
  if (!/^(?:\d{1,5}|0x2[0-9A-Fa-f]{6})$/.test(s))
    throw new yt(h`${s} is not an LDraw colour code.`);
  if (n.at && !n.at.every((H) => Number.isFinite(H) && Math.abs(H) <= 1e5))
    throw new yt(h("The position needs three numbers in millimetres."));
  let i, l;
  if ("part" in t) {
    if (l = _f(t.part), i = l.replace(/\.dat$/, ""), !e)
      throw new xi([l], !1);
    if (!e.has("parts/" + l))
      throw new yt(h`Part ${i} is not in the LDraw library (${e.label}).`);
  } else {
    if (new TextEncoder().encode(t.text).length > o.maxModelBytes)
      throw new yt(h`The LDraw model is larger than ${Math.floor(o.maxModelBytes / 1048576)} MiB.`);
    if (t.text.includes("\0") || !/^\s*[0-5]\s/m.test(t.text))
      throw new yt(h("This is not an LDraw file: no line starts with an LDraw line type (0 to 5)."));
    i = qn(t.name.replace(/^.*[\\/]/, "").replace(/\.(ldr|mpd|dat)$/i, "")) || "LDraw", l = Mn;
    const H = /^\s*0\s+FILE\s/m.test(t.text) ? xo(t.text) : null;
    if (H)
      for (const [ne, me] of H.files)
        r.set(ne, me);
    r.set(Mn, H ? H.files.get(H.main) : t.text);
  }
  const d = [`1 ${s} 0 0 0 1 0 0 0 1 0 0 0 1 ${l}`], u = new bl(e, { local: r, ...n.loadLocal ? { loadLocal: n.loadLocal } : {}, limits: o });
  await u.prefetch(d);
  const y = { uncertified: 0, missing: /* @__PURE__ */ new Set(), names: /* @__PURE__ */ new Map([[0, i]]), instances: 0, placements: /* @__PURE__ */ new Map(), containers: /* @__PURE__ */ new Map(), steps: /* @__PURE__ */ new Map() }, v = yl(u, d, y, o);
  if (y.missing.size)
    throw new xi([...y.missing], !!e);
  const E = (H) => {
    const ne = u.origin.get(H)?.header, me = qn(ne?.title ?? ""), Ve = H === Mn ? i : H;
    return me && me !== Ve ? `${me} (${Ve})` : Ve;
  }, C = Pf([...u.origin].map(([H, ne]) => ({ name: H, title: E(H), origin: ne })), { nonCommercial: n.nonCommercial });
  if (!v.length)
    throw new yt(h("The LDraw model has no surfaces."));
  const k = Ml(v), J = ko(k), R = n.at ?? [0, 0, 0], L = [R[0] - (J.min[0] + J.max[0]) / 2, R[1] - (J.min[1] + J.max[1]) / 2, R[2] - J.min[2]];
  for (const { v: H } of k)
    for (let ne = 0; ne < 9; ne++)
      H[ne] += L[ne % 3];
  const Z = Sl(k, { names: y.names, base: i, placements: y.placements, shift: L }).filter((H) => H.mesh.faces.length), W = await Lf(e);
  if (!Z.length)
    throw new yt(h("The LDraw model has no surfaces."));
  const I = (H) => [...H].filter((ne) => ne !== Mn).flatMap((ne) => {
    const me = u.origin.get(ne);
    return me ? [{ name: ne, ...me }] : [];
  }), O = n.date ?? Of(), te = e?.date, ce = new Map([...u.origin.values()].filter((H) => H.source === "library").map((H) => [H.rel, H.text])), ue = /* @__PURE__ */ new Map(), z = Or(i), q = { version: 1, records: [] }, ee = (H) => qn(u.origin.get(Kt(H.instance ? H.name : l))?.header.title ?? ""), Q = /* @__PURE__ */ new Set(), ae = /* @__PURE__ */ new Map();
  for (const [H, ne] of y.names)
    H && Q.add(Kt(ne));
  const re = (H, ne) => {
    let me = ue.get(H);
    if (me)
      return me;
    const Ve = ne();
    return Ve ? (me = Me(), ue.set(H, me), q.records.push({ ...Ve, id: me }), me) : null;
  }, g = (H) => {
    const ne = H.instance ? Kt(H.name) : l, me = H.instance ? y.containers.get(H.instance) ?? [] : [], Ve = [H.instance ? ne : "", ...me].join(`
`), ut = ae.get(Ve);
    if (ut)
      return ut;
    const N = [.../* @__PURE__ */ new Set([...u.closure(ne, H.instance ? void 0 : Q), ...me])], j = (le) => C.get(le), B = [], we = yi(I(N.filter((le) => j(le)?.kind === "official"))), _ = u.origin.get(ne);
    if (we.library.length) {
      const le = j(ne)?.kind === "official", ie = re(`official
${le ? ne : ""}
${we.library.map((de) => de.rel).join(`
`)}`, () => {
        const de = Df(we, { title: le ? ee(H) || i : "", ...le ? { rel: _.rel } : {} }, (Ce) => ce.get(Ce), { date: O, ...te ? { libraryDate: te } : {} });
        return de && { asset: de, selectedFile: { ...de.original }, modificationNotes: de.modificationNotes };
      });
      ie && B.push(ie);
    }
    const fe = /* @__PURE__ */ new Map();
    for (const le of N) {
      const ie = j(le);
      if (ie?.kind === "stated") {
        const de = fe.get(ie.terms.id);
        de ? de.push(le) : fe.set(ie.terms.id, [le]);
      }
    }
    for (const [le, ie] of fe)
      B.push(re(`${le}
${ie.slice().sort().join(`
`)}`, () => {
        const de = u.origin.get(ie[0]), Ce = [...new Set(ie.map((Ne) => qn(u.origin.get(Ne).header.author ?? "")).filter(Boolean))], Ee = C.get(ie[0]);
        return Pi({ title: ie.length > 1 ? `${E(ie[0])} and ${ie.length - 1} more files` : E(ie[0]), author: Ce.join("; "), licence: Ee.terms }, { bytes: new TextEncoder().encode(de.text), format: "ldraw" }, `${Ko} Files: ${ie.map((Ne) => Ne === Mn ? i : Ne).join(", ")}`, /* @__PURE__ */ new Date(`${O}T00:00:00Z`));
      }));
    return ae.set(Ve, B), B;
  }, p = /* @__PURE__ */ new Set(), b = [], f = /* @__PURE__ */ new Map(), w = {}, D = [], F = (H, ne, me, Ve) => {
    let ut = ne.slice(0, 150) || i;
    for (let ie = 2; p.has(ut); ie++)
      ut = `${ne.slice(0, 140)} ${ie}`;
    p.add(ut);
    const N = [], j = [];
    for (const { mesh: ie } of H) {
      const de = N.length;
      for (const Ce of ie.verts)
        N.push(Ce);
      for (const [Ce, Ee, Ne] of ie.faces)
        j.push(Ce + de, Ee + de, Ne + de);
    }
    const B = [1 / 0, 1 / 0, 1 / 0], we = [-1 / 0, -1 / 0, -1 / 0];
    for (const ie of N)
      for (let de = 0; de < 3; de++)
        B[de] = Math.min(B[de], ie[de]), we[de] = Math.max(we[de], ie[de]);
    const _ = B.map((ie, de) => ho((ie + we[de]) / 2)), fe = Me(), le = [...new Set(H.flatMap(g))];
    if (z.nodes[fe] = {
      id: fe,
      kind: "mesh",
      name: ut,
      color: `#${qr(W, me).hex.toLowerCase()}`,
      transform: { ...rt(), position: _ },
      positions: N.flatMap((ie) => ie.map((de, Ce) => ho(de - _[Ce]))),
      indices: j,
      ...Ve ? { surface: !0 } : {},
      ...Ve || n.reference ? { reference: !0 } : {},
      ...le.length ? { provenance: le } : {}
    }, z.roots.push(fe), H.length === 1 && n.split !== "colour") {
      const ie = H[0];
      f.set(ie.instance, fe);
      const de = ie.instance ? Kt(ie.name).replace(/\.dat$/, "") : "", Ce = qr(W, me), Ee = ee(ie);
      de && xl.test(de) && kl.test(me) && (w[fe] = { part: de, colour: me, colourName: Ce.name.slice(0, 64), ...Ee ? { title: Ee.slice(0, 160) } : {} });
    }
    if (!Ve) {
      const ie = (Ne) => +H.reduce((Le, He) => Le + Ne(He), 0).toFixed(2), de = H.reduce((Ne, Le) => Ne + Le.report.volume, 0), Ce = H.reduce((Ne, Le) => Ne + Le.doubled * Le.report.volume, 0) / de, Ee = { name: ut, closedSide: H.some((Ne) => Ne.visible.count > 0 || (Ne.repair?.look.unfinished ?? 0) > El), closedMm2: ie((Ne) => Ne.visible.areaMm2), hiddenMm2: ie((Ne) => Ne.repair?.unseenMm2 ?? 0), sheetsMm2: ie((Ne) => Ne.repair?.sheets.areaMm2 ?? 0), countedTwice: Ce >= Ff ? +(Ce * 100).toFixed(1) : 0 };
      (Ee.closedSide || Ee.hiddenMm2 >= 1 || Ee.sheetsMm2 || Ee.countedTwice) && D.push(Ee);
    }
    Ve && (b.push({ name: ut, openEdges: H.reduce((ie, de) => ie + de.report.boundaryEdges + de.report.nonManifoldEdges, 0), reason: H[0].reason ?? "unclosed" }), z.version = 30);
  }, X = (H) => H.report.watertight && Wi({ ...H.mesh, verts: H.mesh.verts.map((ne) => ne.map(ho)) }).watertight, Y = (H) => {
    const ne = ee(H), me = H.instance ? H.name.replace(/^.*[\\/]/, "").replace(/\.(dat|ldr)$/i, "") : "";
    return ne && me ? `${ne} (${me})` : me || i;
  };
  if (n.split === "colour") {
    const H = /* @__PURE__ */ new Map();
    for (const ne of Z)
      if (X(ne)) {
        const me = H.get(ne.colour);
        me ? me.push(ne) : H.set(ne.colour, [ne]);
      }
    for (const [ne, me] of H)
      F(me, `${i} ${qr(W, ne).name.replace(/_/g, " ")}`, ne, !1);
    for (const ne of Z)
      X(ne) || F([ne], Y(ne), ne.colour, !0);
  } else
    for (const H of Z)
      F([H], Y(H), H.colour, !X(H));
  const se = n.split === "colour" ? null : Uf(y.steps, f, z.roots, (H) => u.get(H) ?? [], u, (H) => qn(u.origin.get(H)?.header.title ?? "") || H.replace(/\.(ldr|dat|mpd)$/i, ""), l);
  if (se && (!("part" in t) && se.steps.length || Object.keys(w).length)) {
    const H = "part" in t ? [] : se.steps, ne = H.some((me) => me.view !== void 0);
    z.instructions = { version: 1, steps: H, ...se.subassemblies.length && !("part" in t) ? { subassemblies: se.subassemblies } : {}, ...Object.keys(w).length ? { parts: w } : {} }, z.version = Math.max(z.version, ne ? ji : Oi);
  }
  if (q.records.length) {
    z.provenance = q;
    const H = q.records.some((ne) => ne.asset.licence.review === "declared");
    z.version = Math.max(z.version, H ? Xn : 5);
  }
  const K = u.origin.get(Mn), ke = yi([...I(u.origin.keys()), ...K?.header.license ? [{ name: i, ...K }] : []]), pe = {
    title: i,
    bodies: z.roots.length,
    parts: y.instances,
    triangles: Z.reduce((H, ne) => H + ne.mesh.faces.length, 0),
    sizeMm: J.size.map((H) => +H.toFixed(2)),
    holesCapped: Z.reduce((H, ne) => H + ne.holes.capped, 0),
    surfaces: b,
    approximate: D,
    multicoloured: Z.filter((H) => new Set(H.mesh.faces.map((ne) => ne[3])).size > 1).length,
    uncertifiedFaces: y.uncertified,
    ...e ? { library: e.label } : {},
    filesRead: u.fetched,
    credits: {
      files: ke.library.length,
      authors: ke.authors,
      licences: ke.licenses,
      unlicensed: [...C].filter(([H, ne]) => ne.kind === "none" && u.origin.get(H).source === "library").map(([H]) => u.origin.get(H).rel),
      own: ke.local.filter((H) => C.get(H.name)?.kind === "none").map((H) => H.name),
      stated: [...C].flatMap(([H, ne]) => ne.kind === "stated" ? [{ name: E(H), licence: ne.terms.id }] : [])
    },
    steps: se && !("part" in t) ? se.fileSteps : 0,
    subassemblies: se && !("part" in t) ? se.subassemblies.length : 0
  };
  return { fragment: z, report: pe, creditsText: jf(ke, { title: i, ...te ? { libraryDate: te } : {} }) };
}
function Bf(e) {
  let t = 0, n = !1;
  for (const o of e)
    $l(o) ? (n && t++, n = !1) : /^\s*1\s/.test(o) && (n = !0);
  return t + (n ? 1 : 0);
}
function Uf(e, t, n, o, r, s, i) {
  const l = /* @__PURE__ */ new Map(), d = (W, I = 0) => {
    const O = l.get(W);
    if (O !== void 0)
      return O;
    if (I > 64)
      return 0;
    let te = 0;
    for (const ce of Yn(o(W)))
      te += r.isPart(ce) ? 1 : d(Kt(ce), I + 1);
    return l.set(W, te), te;
  }, u = /* @__PURE__ */ new Map(), y = /* @__PURE__ */ new Map(), v = (W, I, O) => {
    let te = y.get(W);
    te || y.set(W, te = /* @__PURE__ */ new Map());
    const ce = te.get(I);
    ce ? ce.push(O) : te.set(I, [O]);
  }, E = /* @__PURE__ */ new Set();
  for (const [W, I] of [...t].sort((O, te) => O[0] - te[0])) {
    const O = (e.get(W) ?? []).filter((z) => z.file !== "");
    if (!O.length) {
      v("", 0, I), E.add(I);
      continue;
    }
    let te = "", ce = O[0].step, ue;
    for (let z = 1; z < O.length && !ue; z++) {
      const q = O[z].file;
      if (r.origin.get(q)?.source === "local" && Yn(o(O[z - 1].file)).length < 2) {
        ce = O[z].step;
        continue;
      }
      if (r.origin.get(q)?.source !== "local" || d(q) < 2)
        continue;
      const ee = `${te}>${ce}>${q}`;
      let Q = u.get(ee);
      if (Q || u.set(ee, Q = { key: ee, file: q, parent: te, step: ce, uses: [], copies: [], id: Me() }), Q.uses.includes(O[z].use) || Q.uses.push(O[z].use), O[z].use !== Q.uses[0]) {
        ue = Q;
        break;
      }
      te = ee, ce = O[z].step;
    }
    ue ? ue.copies.push(I) : v(te, ce, I), E.add(I);
  }
  for (const W of n)
    E.has(W) || v("", 0, W);
  const C = /* @__PURE__ */ new Map(), k = (W, I) => {
    let O = C.get(W);
    return O || C.set(W, O = vl(o(W))), O.get(I);
  }, J = [], R = [], L = (W, I, O = 0) => {
    if (O > 64)
      return;
    const te = y.get(W) ?? /* @__PURE__ */ new Map(), ce = [...u.values()].filter((q) => q.parent === W), ue = [.../* @__PURE__ */ new Set([...te.keys(), ...ce.map((q) => q.step)])].sort((q, ee) => q - ee), z = I ? I.file : i;
    for (const q of ue) {
      const ee = ce.filter((re) => re.step === q);
      for (const re of ee)
        R.push({ id: re.id, name: s(re.file).slice(0, 160), ...re.uses.length > 1 ? { count: Math.min(re.uses.length, 999) } : {}, ...re.copies.length ? { copies: re.copies } : {} }), L(re.key, re, O + 1);
      const Q = te.get(q) ?? [], ae = k(z, q);
      (Q.length || ee.length) && J.push({ id: Me(), bodies: Q, ...I ? { sub: I.id } : {}, ...ee.length ? { add: ee.map((re) => re.id) } : {}, ...ae ? { view: ae } : {} });
    }
  };
  L("");
  const Z = [...r.origin].some(([W, I]) => I.source === "local" && Bf(o(W)) > 1);
  return { steps: J, subassemblies: R, fileSteps: Z ? J.length : 0 };
}
function yd(e) {
  const t = (o, r = 8) => o.slice(0, r).join(", ") + (o.length > r ? ", …" : ""), n = (o, r) => o.length ? [r(t(o))] : [];
  return [
    h`Imported ${e.title} (LDraw): ${e.bodies} bodies from ${e.parts} parts, ${e.triangles} triangles, ${e.sizeMm.join(" × ")} mm.`,
    ...e.surfaces.length ? [h`${e.surfaces.length} parts came in as reference surfaces (shown, not printed or exported).`] : [],
    ...n(e.surfaces.filter((o) => o.reason === "opening").map((o) => o.name), (o) => h`Open, because closing them would cover something one can see: ${o}.`),
    ...n(e.surfaces.filter((o) => o.reason === "unclosed").map((o) => o.name), (o) => h`Open, because their gaps do not bound a surface: ${o}.`),
    ...n(e.approximate.filter((o) => o.closedSide).map((o) => o.closedMm2 ? `${o.name} (${o.closedMm2} mm²)` : o.name), (o) => h`Closed where the file leaves a side open, so the volume is approximate: ${o}.`),
    ...n(e.approximate.filter((o) => o.hiddenMm2 >= 1).map((o) => `${o.name} (${o.hiddenMm2} mm²)`), (o) => h`Closed inside, where nobody sees it, so the volume is approximate: ${o}.`),
    ...n(e.approximate.filter((o) => o.sheetsMm2).map((o) => `${o.name} (${o.sheetsMm2} mm²)`), (o) => h`Sheets without thickness made ${Al} mm thick: ${o}.`),
    ...n(e.approximate.filter((o) => o.countedTwice).map((o) => `${o.name} (${o.countedTwice} %)`), (o) => h`Volume too large by what overlapping shapes count twice: ${o}.`),
    ...e.multicoloured ? [h`${e.multicoloured} parts have several colours; each body has the one with the largest area.`] : [],
    ...e.steps ? [h`Building steps: ${e.steps} in the file${e.subassemblies ? h`, ${e.subassemblies} sub-assemblies` : ""}; steps lists them, the instructions panel makes a booklet.`] : e.subassemblies ? [h`No building steps in the file; ${e.subassemblies} sub-models became sub-assemblies. Order the steps by hand (steps).`] : [],
    ...e.uncertifiedFaces ? [h`${e.uncertifiedFaces} faces came from files without BFC certification (winding as authored).`] : [],
    ...e.library && e.filesRead ? [h`Library: ${e.library}, ${e.filesRead} files read.`] : [],
    ...e.credits.files ? [h`Credits: ${e.credits.files} files of the LDraw.org Parts Library (${e.credits.licences.join(", ")}) by ${t(e.credits.authors, 12)}. Keep the credits with the mesh when you share it; they are saved with the bodies.`] : [],
    ...e.credits.unlicensed.length ? [h`Library files without a licence line, so without recorded credits: ${t(e.credits.unlicensed)}. Check their licence before sharing.`] : [],
    ...e.credits.stated.length ? [h`Licences the files state, recorded with the bodies and not verified: ${t(e.credits.stated.map((o) => `${o.name}: ${o.licence}`))}.`] : []
  ].join(`
`);
}
const vi = 5e5, Sn = (e, t = 240) => e.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim().slice(0, t);
function zf(e) {
  const t = (Math.round(e * 1e4) / 1e4).toFixed(4).replace(/\.?0+$/, "");
  return t === "-0" ? "0" : t;
}
function Jf(e) {
  return `${e.replace(/\.dat$/i, "").normalize("NFKD").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).toLowerCase() || "part"}.dat`;
}
function Vf(e, t = {}) {
  const n = e.filter((k) => k.indices.length);
  if (!n.length)
    throw new yt(h("There is no solid body to export as an LDraw part."));
  if (n.reduce((k, J) => k + J.indices.length / 3, 0) > vi)
    throw new yt(h`The bodies have more than ${vi} triangles, the limit for an LDraw part.`);
  const o = t.edgeAngle ?? 30;
  if (!Number.isFinite(o) || o < 0 || o > 180)
    throw new yt(h("The edge angle must be between 0 and 180 degrees."));
  const r = new Set(n.map((k) => k.color.toLowerCase())).size > 1, s = 1 / Rs, i = n.map((k) => {
    const J = r && /^#[0-9a-f]{6}$/i.test(k.color) ? `0x2${k.color.slice(1).toUpperCase()}` : "16", R = k.positions, L = [];
    for (let Z = 0; Z < k.indices.length; Z += 3) {
      const W = [];
      for (let I = 0; I < 3; I++) {
        const O = k.indices[Z + I] * 3;
        W.push(R[O] * s, -R[O + 2] * s, R[O + 1] * s);
      }
      L.push({ c: J, v: W });
    }
    return L;
  }), l = i.flat();
  if ((t.origin ?? "bottom-center") === "bottom-center") {
    const { min: k, max: J } = ko(l), R = [-(k[0] + J[0]) / 2, -J[1], -(k[2] + J[2]) / 2];
    for (const { v: L } of l)
      for (let Z = 0; Z < 9; Z++)
        L[Z] += R[Z % 3];
  }
  const { size: d } = ko(l), u = Jf(t.name ?? t.title ?? n[0].name), y = [`0 ${Sn(t.title ?? n[0].name) || "Part"}`, `0 Name: ${u}`, `0 Author: ${Sn(t.author ?? "") || "CrispCAD user"}`, "0 !LDRAW_ORG Unofficial_Part"];
  t.license && Sn(t.license) && y.push(`0 !LICENSE ${Sn(t.license)}`), y.push("", "0 BFC CERTIFY CCW", "", "0 // Exported by CrispCAD");
  for (const k of t.credits ?? [])
    for (const J of k.split(/\r?\n/))
      Sn(J, 4100) && y.push(`0 // ${Sn(J, 4100)}`);
  const v = { triangles: 0, edgeLines: 0, conditionalLines: 0, sizeLdu: d.map((k) => +k.toFixed(2)), sizeMm: [d[0], d[2], d[1]].map((k) => +(k * Rs).toFixed(2)), watertight: !0, boundaryEdges: 0, nonManifoldEdges: 0, inconsistentlyOrientedEdges: 0 }, E = [], C = Math.cos(o * Math.PI / 180);
  for (const k of i) {
    const J = Cl(k, 1e-3), { verts: R, faces: L } = J, Z = (te) => R[te].map(zf).join(" "), W = Wi(J);
    v.triangles += L.length, v.boundaryEdges += W.boundaryEdges, v.nonManifoldEdges += W.nonManifoldEdges, v.inconsistentlyOrientedEdges += W.inconsistentlyOrientedEdges, W.watertight || (v.watertight = !1);
    for (const [te, ce, ue, z] of L)
      y.push(`3 ${z} ${Z(te)} ${Z(ce)} ${Z(ue)}`);
    const I = L.map(([te, ce, ue]) => Il([...R[te], ...R[ce], ...R[ue]])), O = /* @__PURE__ */ new Map();
    L.forEach(([te, ce, ue], z) => {
      for (const [q, ee, Q] of [[te, ce, ue], [ce, ue, te], [ue, te, ce]]) {
        const ae = q < ee ? `${q},${ee}` : `${ee},${q}`;
        let re = O.get(ae);
        re || O.set(ae, re = { p: q, q: ee, faces: [] }), re.faces.push({ f: z, opposite: Q });
      }
    });
    for (const te of O.values()) {
      const ce = I[te.faces[0].f], ue = te.faces[1] && I[te.faces[1].f], z = ce && ue ? ce[0] * ue[0] + ce[1] * ue[1] + ce[2] * ue[2] : 1;
      te.faces.length !== 2 || z < C ? (E.push(`2 24 ${Z(te.p)} ${Z(te.q)}`), v.edgeLines++) : t.conditionalLines && z < 0.99999 && (E.push(`5 24 ${Z(te.p)} ${Z(te.q)} ${Z(te.faces[0].opposite)} ${Z(te.faces[1].opposite)}`), v.conditionalLines++);
    }
  }
  return E.length && y.push(""), { name: u, mime: "application/x-ldraw", text: [...y, ...E].join(`\r
`) + `\r
`, report: v };
}
function wd(e) {
  const t = e.report;
  return [
    h`${e.name}: ${t.triangles} triangles, ${t.edgeLines} edge lines, ${t.conditionalLines} conditional lines, ${t.sizeMm.join(" × ")} mm (${t.sizeLdu.join(" × ")} LDU).`,
    ...t.watertight ? [] : [h`Not a closed solid: ${t.boundaryEdges} open, ${t.nonManifoldEdges} non-manifold edges.`]
  ].join(`
`);
}
function xd(e, t, n, o = {}) {
  const r = n.length ? t.filter((v) => n.includes(v.id)) : t.filter((v) => !v.reference && !v.hole), s = r.find((v) => v.reference || v.hole);
  if (s)
    throw new yt(h`${s.name} is a reference body or a hole and cannot be exported as an LDraw part.`);
  const i = Gl(e, "ldraw", { rootIds: r.map((v) => v.id), nonCommercial: o.nonCommercial }).records.flatMap(({ asset: v, modificationNotes: E }) => [
    `Contains "${v.title}" by ${v.author} (${v.sourceUrl}), licence ${v.licence.spdx}.`,
    `Attribution: ${v.licence.attribution}`,
    `Changes: ${E} Exported from a CrispCAD model, possibly edited further.`
  ]), l = o.title ?? (r.length === 1 ? r[0].name : e.title), { keepOrigin: d, nonCommercial: u, ...y } = o;
  return Vf(r, { ...y, title: l, ...d ? { origin: "keep" } : {}, credits: i });
}
export {
  Co as ATTRIBUTION_3MF_PARTS,
  $d as BrepFormatError,
  Yd as DEFAULT_PRINTABILITY_SETTINGS,
  yh as DEFAULT_VIEW,
  Md as FREECAD_LIMITS_DESKTOP,
  Sd as FREECAD_LIMITS_TABLET,
  Ed as FreecadError,
  Ad as GeometryResourceLimitError,
  Cd as IDENTITY_PLACEMENT,
  Rf as LDRAW_LIMITS_DESKTOP,
  md as LDRAW_LIMITS_TABLET,
  Id as LDRAW_MIRROR_URL,
  Zu as LOST_VOLUME_SHARE,
  Aa as LYL_LIMITS_DESKTOP,
  dd as LYL_LIMITS_TABLET,
  lo as LYL_READER_VERSION,
  ff as LYL_SCHEMAS,
  yt as LdrawError,
  xi as LdrawMissingError,
  At as LylError,
  ih as MAX_MANUFACTURING_FINDINGS,
  fh as MAX_OVERLAP_BODIES,
  ld as MESH_IMPORT_FORMATS,
  Uu as MODEL_LIBRARY_MESH_CHECK_VERSION,
  Ir as MODEL_LIBRARY_MESH_MAX_BYTES,
  jn as MODEL_LIBRARY_MESH_MAX_TRIANGLES,
  Wd as PRINTABILITY_CHECK_VERSION,
  qu as RENDER_VIEWS,
  Kd as TriangleBvh,
  jd as assemblyCutJogs,
  Od as blobSource,
  wh as bookletPdf,
  ah as checkManufacturing,
  ph as checkMechanism,
  dl as checkMeshTopology,
  Zd as checkMinWall,
  Ju as checkModelLibrarySTL,
  Xd as checkPrintability,
  id as compareModelChange,
  vh as composePlacements,
  Dd as createGeometryKernel,
  ad as describeLoss,
  cd as describePieces,
  fi as encodePNG,
  Td as entriesLdrawLibrary,
  Qf as export3MF,
  ed as exportAttributed3MF,
  td as exportAttributedSTL,
  xd as exportDocumentLdraw,
  Vf as exportLdrawPart,
  eh as exportMeshIssues,
  nf as exportOBJ,
  fd as exportOBJArchive,
  Bu as exportSTL,
  Nd as firstMaterial,
  th as formatExportMeshIssues,
  wd as formatLdrawExport,
  yd as formatLdrawReport,
  pd as formatLylReport,
  Pd as getBundledFontData,
  uf as import3MF,
  Ea as importMeshFile,
  tf as importOBJ,
  of as importPLY,
  xa as importSTL,
  od as insertKcadCatalogModel,
  nd as insertModelLibrarySTL,
  rd as insertModelLibrarySource,
  nh as inspectBodies,
  lh as inspectSurfaceBlends,
  $h as invertPlacement,
  Rd as isFreecadFileName,
  Mh as isIdentityPlacement,
  Vu as kcadCatalogFragment,
  Jf as ldrawFileName,
  bd as ldrawImport,
  Ld as ldrawLibraryPath,
  _f as ldrawPartName,
  hd as lylImport,
  rh as massProperties,
  dh as materialMeasures,
  gh as measureDesign,
  ud as meshFileFragment,
  Xu as meshPieces,
  _d as openLdrawMirror,
  Fd as openZipLdrawLibrary,
  ka as orientShells,
  gd as packLdrawModel,
  Bd as packedColor,
  ef as parseMTL,
  Sh as planFreecadImport,
  Ud as probeSections,
  xh as rasterize,
  zd as readBrepTopology,
  Jd as readFreecadDocument,
  Mf as readLylMesh,
  pf as readLylProject,
  sd as renderBodies,
  Hd as repairMesh,
  Eh as rotateVector,
  kr as scriptParts,
  Vd as sectionFrame,
  Ah as sketchIslands,
  Ch as sketchLoops,
  oh as symmetricEigen
};
