var _a = Object.defineProperty;
var Fa = (e, t, n) => t in e ? _a(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var Pe = (e, t, n) => Fa(e, typeof t != "symbol" ? t + "" : t, n);
import { G as bi, t as p, ad as Ba, a8 as Tr, ae as Ie, e as Dt, af as Ot, o as yn, ag as pt, a2 as vr, J as Po, ah as wi, ai as tr, a9 as Zt, aj as Nr, ak as xi, al as za, am as Ua, an as as, ao as Zr, ap as Ja, aq as qa, ar as Va, as as Xt, at as cs, au as Mo, av as Ya, aw as $r, ax as Mi, ay as vi, az as Wa, aA as Za, f as kr, aB as ls, aC as Ka, aD as us, aE as fs, aF as ds, aG as Xa, aH as Ga, aI as Ha, aJ as Qa, aK as $i, aL as ki, aM as on, aN as ec, aO as Lo, aP as tc, aQ as nr, aR as hs, aS as Si, aT as nc, aU as Fn, aV as rr, aW as rc, aX as Ei, aY as vo, V as at, aZ as ps, a_ as oc, a$ as or, b0 as $o, b1 as sc, b2 as ic, b3 as ms, b4 as ac, b5 as cc, b6 as lc, b7 as uc, b8 as fc, b9 as dc, ba as gs, bb as ys, bc as hc, bd as bs, be as ws, bf as xs, bg as Ms, bh as pc, bi as mc, bj as gc, bk as yc, bl as vs, bm as bc, bn as $s, bo as wc, bp as xc, bq as Mc, br as vc, bs as $c, bt as ks, bu as kc, bv as Sc, A as Ec, bw as Ai, bx as Ci, by as Ii, bz as ji, W as Ac, bA as Cc, u as Ic, bB as Nn, C as jn, bC as gr, bD as Oi, bE as yr, bF as Ss, bG as jc, bH as Oc, bI as Dc, bJ as Tc, bK as Gt, bL as Ro, bM as Di, bN as Nc, bO as Pc, bP as Lc, bQ as Rc, bR as Ti, bS as At, bT as _c, bU as Es, bV as Fc, bW as Bc, bX as wt, bY as zc, bZ as Uc, b_ as Sr, b$ as Jc, c0 as qc, c1 as mn, c2 as ko, c3 as Vc, c4 as Yc, c5 as As, c6 as Kr, c7 as Wc } from "./geometry.worker-AVvr9tNI.js";
import { c8 as qf, c9 as Vf, ca as Yf, cb as Wf, c as Zf, cc as Kf, cd as Xf, ce as Gf, cf as Hf, cg as Qf, ch as ed, ci as td, cj as nd } from "./geometry.worker-AVvr9tNI.js";
import { D as od, P as sd, T as id, b as ad, c as cd } from "./printability-DOpV4xYc.js";
import { exportMeshIssues as ud, formatExportMeshIssues as fd, inspectBodies as dd, massProperties as hd, symmetricEigen as pd } from "./inspect-CzIeP20g.js";
import { MAX_MANUFACTURING_FINDINGS as gd, checkManufacturing as yd } from "./manufacturing-Cm-RmVXP.js";
import { inspectSurfaceBlends as wd } from "./blends-u8uP5ktG.js";
import { MAX_OVERLAP_BODIES as Md, materialMeasures as vd } from "./materials-CN9CC_pL.js";
import { checkMechanism as kd } from "./mechanism-BfbcpTEA.js";
import { measureDesign as Ed } from "./design-measure-CnOiVm2O.js";
const Cs = { mit: "MIT", "apache-2.0": "Apache-2.0", "apache 2.0": "Apache-2.0", "bsd-2-clause": "BSD-2-Clause", "bsd-3-clause": "BSD-3-Clause" };
function _o(e) {
  const t = e.trim().toLowerCase().replace(/\s+/g, " ");
  if (Cs[t] || t === "mit license") {
    const a = Cs[t] ?? "MIT";
    return { id: a, url: `https://spdx.org/licenses/${a}.html`, attribution: !0, shareAlike: !1, nonCommercial: !1, noDerivatives: !1 };
  }
  if (/\bcc[ -]?0\b|publicdomain\/zero|public domain dedication/.test(t))
    return { id: "CC0-1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/", attribution: !1, shareAlike: !1, nonCommercial: !1, noDerivatives: !1 };
  if (!/^cc[ -]?by\b|creative ?commons/.test(t))
    return;
  const n = /(?:^|[^0-9.])([234]\.[05])(?:[^0-9]|$)/.exec(t)?.[1];
  if (!n)
    return;
  const o = /\bnc\b|non-?\s?commercial/.test(t), r = /\bnd\b|no-?\s?deriv/.test(t), i = /\bsa\b|share-?\s?alike/.test(t), s = ["BY", ...o ? ["NC"] : [], ...r ? ["ND"] : [], ...i ? ["SA"] : []];
  return { id: `CC-${s.join("-")}-${n}`, url: `https://creativecommons.org/licenses/${s.join("-").toLowerCase()}/${n}/`, attribution: !0, shareAlike: i, nonCommercial: o, noDerivatives: r };
}
class Pr extends Error {
  constructor(n, o) {
    super(o === "import" ? p`${n.join(", ")}: this licence allows non-commercial use only. Confirm that you use it non-commercially to import it.` : p`Contains parts licensed for non-commercial use only: ${n.join(", ")}. Confirm that this export is for non-commercial use.`);
    Pe(this, "items");
    Pe(this, "code", "non-commercial-confirmation");
    this.items = n, this.name = "NonCommercialUseError";
  }
}
function Fo(e, t, n = {}) {
  const o = _o(e);
  if (!o)
    throw new Error(p`${t}: the licence “${e}” is not one CrispCAD knows. Ask the author, or import it under a Creative Commons, MIT, BSD or Apache licence they gave you.`);
  if (o.noDerivatives)
    throw new Error(p`${t}: ${o.id} does not allow sharing changed versions, so CrispCAD does not import it as an editable model.`);
  if (!Ba.includes(o.id))
    throw new Error(p`${t}: ${o.id} is not supported.`);
  if (o.nonCommercial && !n.nonCommercial)
    throw new Pr([`${t} (${o.id})`], "import");
  return o;
}
const Kn = 56, Xr = (e, t) => e.replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, t);
function Ni(e, t, n, o = /* @__PURE__ */ new Date()) {
  const r = Xr(e.title, 240) || p("Untitled"), i = Xr(e.author ?? "", 1e3) || "not stated", s = Tr(t.bytes), a = `urn:sha256:${s}`, c = e.sourceUrl?.trim() || a;
  if (c !== a && !/^https:\/\/[^\s]+$/.test(c))
    throw new Error(p("The source address must start with https://"));
  const l = { url: c, format: t.format, sha256: s, bytes: t.bytes.length }, h = {
    id: `declared-${s.slice(0, 24)}`,
    version: "as imported",
    title: r,
    author: i,
    sourceUrl: c,
    licence: { spdx: e.licence.id, scope: "asset", attribution: `“${r}” by ${i}${c === a ? "" : ` (${c})`}, licensed under ${e.licence.id} (${e.licence.url})`, evidenceUrl: e.licence.url, capturedOn: o.toISOString().slice(0, 10), review: "declared", reviewer: "Stated by the imported file or the user; not verified" },
    original: l,
    derivatives: [],
    modificationNotes: "None recorded at import",
    conversion: { sourceUnits: "mm", unitAssumption: "Millimetres, as modelled in CrispCAD.", sourceUpAxis: "Z", toMillimetresZUp: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }
  };
  return { id: Ie(), asset: h, selectedFile: structuredClone(l), modificationNotes: Xr(n, 4096) || "unchanged" };
}
function Zc(e, t) {
  if (e.version < 5 || !e.provenance)
    return [];
  const n = /* @__PURE__ */ new Set(), o = /* @__PURE__ */ new Set(), r = (i) => {
    if (o.has(i))
      return;
    o.add(i);
    const s = e.nodes[i];
    s && (s.provenance?.forEach((a) => n.add(a)), bi(s).forEach(r));
  };
  return (t ?? e.roots.filter((i) => !e.nodes[i].reference && e.nodes[i].role !== "hole")).forEach(r), e.provenance.records.filter((i) => n.has(i.id));
}
function Pi(e) {
  const t = e.map((s) => ({ title: s.asset.title, terms: _o(s.asset.licence.spdx) })).filter((s) => !!s.terms), n = (s) => [...new Set(s)], o = n(t.filter((s) => s.terms.shareAlike).map((s) => s.terms.id)), r = t.filter((s) => s.terms.nonCommercial && !s.terms.shareAlike), i = o.filter((s) => !s.includes("-NC-"));
  return {
    nonCommercial: n(t.filter((s) => s.terms.nonCommercial).map((s) => `${s.title} (${s.terms.id})`)),
    obligations: [
      ...t.some((s) => s.terms.attribution) ? [p("Keep the credits with every copy you share: authors, sources, licences and your changes.")] : [],
      ...t.filter((s) => /^(MIT|BSD|Apache)/.test(s.terms.id)).slice(0, 1).map((s) => p`${s.terms.id}: include the author’s copyright notice and the licence text.`),
      ...t.some((s) => s.terms.nonCommercial) ? [p("Do not sell the file or prints of it, and do not use it commercially in another way.")] : [],
      ...o.map((s) => p`If you share it, share it under ${s}.`)
    ],
    conflicts: [
      ...o.length > 1 ? [p`These share-alike licences each ask for themselves and cannot be combined in one shared model: ${o.join(", ")}.`] : [],
      ...i.length && r.length ? [p`${i.join(", ")} does not allow the non-commercial limit that ${n(r.map((s) => s.terms.id)).join(", ")} adds, so this combination cannot be shared.`] : []
    ]
  };
}
const Kc = /* @__PURE__ */ new Set(["__proto__", "prototype", "constructor"]), lt = (e) => !!e && typeof e == "object" && !Array.isArray(e) && (Object.getPrototypeOf(e) === Object.prototype || Object.getPrototypeOf(e) === null);
function Re(e) {
  throw new Error(`Invalid session command: ${e}`);
}
const bn = (e) => typeof e == "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}$/.test(e) && !Kc.has(e);
function Rt(e, t) {
  Object.keys(e).some((n) => !t.includes(n)) && Re("unsupported property");
}
function Is(e) {
  (!Array.isArray(e) || e.length > 2e3 || !Array.from(e).every(bn) || new Set(e).size !== e.length) && Re("expected distinct object identifiers");
}
function Xc(e) {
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
    for (const i of Array.isArray(r.value) ? r.value : Object.values(r.value))
      o(i);
  }
}
function js(e) {
  (!lt(e) || typeof e.present != "boolean") && Re("expected a before/after value"), Rt(e, e.present ? ["present", "value"] : ["present"]), e.present && (Object.hasOwn(e, "value") || Re("missing value"), Xc(e.value));
}
const Li = (e) => typeof e == "string" && /^[a-zA-Z0-9_-]{1,96}$/.test(e);
function Os(e) {
  (!Array.isArray(e) || e.length > 2e3) && Re("expected joint relationships");
  const t = /* @__PURE__ */ new Set();
  for (const n of e)
    lt(n) || Re("expected joint relationship"), Rt(n, ["id", "bodyA", "bodyB"]), (!Li(n.id) || t.has(n.id) || !bn(n.bodyA) || !bn(n.bodyB) || n.bodyA === n.bodyB) && Re("invalid joint relationship"), t.add(n.id);
}
const Gc = /^[A-Za-z0-9@][A-Za-z0-9@/._+-]{0,127}$/;
function Ri(e) {
  lt(e) || Re("expected kernel identity"), Rt(e, ["id", "package", "version"]), [e.id, e.package, e.version].every((t) => typeof t == "string" && Gc.test(t)) || Re("invalid kernel identity");
}
function Hc(e) {
  if (lt(e) || Re("expected command context"), Rt(e, ["sketchJoints", "bodyOperations", "kernel"]), e.sketchJoints === void 0 && e.bodyOperations === void 0 && e.kernel === void 0 && Re("expected command read dependencies"), e.kernel !== void 0 && Ri(e.kernel), e.sketchJoints !== void 0) {
    (!Array.isArray(e.sketchJoints) || !e.sketchJoints.length || e.sketchJoints.length > 256) && Re("expected sketch joint context");
    const t = /* @__PURE__ */ new Set();
    for (const n of e.sketchJoints)
      lt(n) || Re("expected sketch joint context"), Rt(n, ["sketchId", "joints"]), (!bn(n.sketchId) || t.has(n.sketchId)) && Re("expected distinct sketch identifiers"), t.add(n.sketchId), Os(n.joints);
  }
  if (e.bodyOperations !== void 0) {
    (!Array.isArray(e.bodyOperations) || !e.bodyOperations.length || e.bodyOperations.length > 2e3) && Re("expected body operation context");
    const t = /* @__PURE__ */ new Set();
    for (const n of e.bodyOperations) {
      lt(n) || Re("expected body operation context"), Rt(n, ["bodyId", "kind", "joints", "tracers"]), (!bn(n.bodyId) || t.has(n.bodyId) || n.kind !== "mirror" && n.kind !== "pattern") && Re("expected distinct body operation identifiers"), t.add(n.bodyId), Os(n.joints), (!Array.isArray(n.tracers) || n.tracers.length > 32) && Re("expected tracer relationships");
      const o = /* @__PURE__ */ new Set();
      for (const r of n.tracers)
        lt(r) || Re("expected tracer relationship"), Rt(r, ["id", "bodyId"]), (!Li(r.id) || o.has(r.id) || !bn(r.bodyId)) && Re("invalid tracer relationship"), o.add(r.id);
    }
  }
}
function Er(e) {
  if ((!lt(e) || e.version !== 1) && Re("unsupported command version"), e.kind === "undo" || e.kind === "redo")
    return Rt(e, ["version", "kind"]), { version: 1, kind: e.kind };
  if (e.kind === "select")
    return Rt(e, ["version", "kind", "ids"]), Is(e.ids), { version: 1, kind: "select", ids: [...e.ids] };
  e.kind !== "apply" && Re("unknown command kind"), Rt(e, ["version", "kind", "projectId", "label", "changes", "selection", "context"]), (!bn(e.projectId) || typeof e.label != "string") && Re("missing project identity or label"), Is(e.selection), e.context !== void 0 && Hc(e.context), (!Array.isArray(e.changes) || !e.changes.length) && Re("expected document changes");
  const t = [];
  for (const r of e.changes) {
    lt(r) || Re("expected a property change"), Rt(r, ["path", "before", "after"]);
    const i = r.path;
    (!Array.isArray(i) || !i.length || i.length > 128 || !Array.from(i).every((s) => typeof s == "string")) && Re("invalid property path"), i[0] === "id" && Re("commands must preserve the project identity"), js(r.before), js(r.after), Vt(r.before, r.after) && Re("empty property change"), t.push(i);
  }
  const n = t.map((r) => JSON.stringify(r)).sort();
  new Set(n).size !== n.length && Re("duplicate property path");
  const o = new Set(n);
  for (const r of t)
    for (let i = 1; i < r.length; i++)
      o.has(JSON.stringify(r.slice(0, i))) && Re("overlapping property paths");
  return structuredClone(e);
}
function Qc(e) {
  const t = Er(e);
  return t.kind === "undo" || t.kind === "redo" ? t.kind : t.kind === "select" ? `select ${JSON.stringify(t.ids)}` : `apply ${JSON.stringify(t)}`;
}
function el(e) {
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
    return Er({ version: 1, kind: "select", ids: r });
  const i = Er(r);
  return i.kind !== "apply" && Re("apply requires a document command"), i;
}
const _i = (e) => JSON.parse(JSON.stringify(e)), Ds = (e) => e === void 0 ? { present: !1 } : { present: !0, value: _i(e) };
function Vt(e, t) {
  if (e === t)
    return !0;
  const n = (a) => typeof a == "number" && !Number.isFinite(a) ? null : a && typeof a == "object" && !Array.isArray(a) && !lt(a) ? _i(a) : a, o = n(e), r = n(t);
  if (o === r)
    return !0;
  if (Array.isArray(o) || Array.isArray(r)) {
    if (!Array.isArray(o) || !Array.isArray(r) || o.length !== r.length)
      return !1;
    for (let a = 0; a < o.length; a++)
      if (!Vt(o[a] === void 0 ? null : o[a], r[a] === void 0 ? null : r[a]))
        return !1;
    return !0;
  }
  if (!lt(o) || !lt(r))
    return !1;
  const i = Object.keys(o).filter((a) => o[a] !== void 0), s = Object.keys(r).filter((a) => r[a] !== void 0);
  return i.length === s.length && i.every((a) => Object.hasOwn(r, a) && Vt(o[a], r[a]));
}
function Fi(e, t) {
  const n = /* @__PURE__ */ new Map();
  function o(r) {
    if (n.has(r))
      return n.get(r);
    const i = e.nodes[r], s = !!i && (i.kind === "extrusion" || i.kind === "revolution" ? i.sketchId === t : Dt(i).some(o));
    return n.set(r, s), s;
  }
  return (e.joints ?? []).filter((r) => o(r.bodyA) || o(r.bodyB)).map(({ id: r, bodyA: i, bodyB: s }) => ({ id: r, bodyA: i, bodyB: s })).sort((r, i) => r.id < i.id ? -1 : r.id > i.id ? 1 : 0);
}
function Bi(e, t) {
  const n = /* @__PURE__ */ new Map();
  function o(i) {
    if (n.has(i))
      return n.get(i);
    const s = i === t || Dt(e.nodes[i]).some(o);
    return n.set(i, s), s;
  }
  const r = (i, s) => i.id < s.id ? -1 : i.id > s.id ? 1 : 0;
  return {
    joints: (e.joints ?? []).filter((i) => o(i.bodyA) || o(i.bodyB)).map(({ id: i, bodyA: s, bodyB: a }) => ({ id: i, bodyA: s, bodyB: a })).sort(r),
    tracers: (e.tracers ?? []).filter((i) => o(i.bodyId)).map(({ id: i, bodyId: s }) => ({ id: i, bodyId: s })).sort(r)
  };
}
function Ts(e) {
  if (e?.kind === "mirror")
    return { kind: e.kind, source: e.source, plane: e.plane, offset: e.offset };
  if (e?.kind === "pattern")
    return { kind: e.kind, source: e.source, pattern: e.pattern };
}
function tl(e, t, n, o, r) {
  e.id !== t.id && Re("commands must preserve the project identity");
  const i = [];
  function s(l, h, y) {
    if (!Vt(l, h)) {
      if (lt(l) && lt(h) && y.length < 128) {
        for (const x of /* @__PURE__ */ new Set([...Object.keys(l), ...Object.keys(h)]))
          s(Object.hasOwn(l, x) ? l[x] : void 0, Object.hasOwn(h, x) ? h[x] : void 0, [...y, x]);
        return;
      }
      i.push({ path: y, before: Ds(l), after: Ds(h) });
    }
  }
  s(e, t, []);
  const a = Object.entries(e.sketches ?? {}).filter(([l, h]) => !Vt(h, t.sketches?.[l])).map(([l]) => ({ sketchId: l, joints: Fi(e, l) })), c = Object.values(e.nodes).flatMap((l) => l.kind !== "mirror" && l.kind !== "pattern" || Vt(Ts(l), Ts(t.nodes[l.id])) ? [] : [{ bodyId: l.id, kind: l.kind, ...Bi(e, l.id) }]);
  return {
    version: 1,
    kind: "apply",
    projectId: e.id,
    label: n,
    changes: i,
    selection: [...o],
    ...a.length || c.length || r ? { context: {
      ...a.length ? { sketchJoints: a } : {},
      ...c.length ? { bodyOperations: c } : {},
      ...r ? { kernel: { id: r.id, package: r.package, version: r.version } } : {}
    } } : {}
  };
}
function Ns(e, t) {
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
function nl(e, t = {}) {
  const n = e.context?.kernel;
  if (!n)
    return;
  const o = (t.kernels ?? []).find((r) => r.id === n.id && r.package === n.package);
  if (!o)
    throw new Error(`Recorded command was built with the ${n.id} kernel (${n.package} ${n.version}), which this host does not provide`);
  if (o.version !== n.version)
    throw new Error(`Recorded command is stale: it was built with ${n.package} ${n.version}, but this host has ${o.version}`);
}
function rl(e, t, n = {}) {
  if (t.projectId !== e.id)
    throw new Error("Recorded command belongs to a different project");
  nl(t, n);
  for (const r of t.context?.sketchJoints ?? [])
    if (!e.sketches || !Object.hasOwn(e.sketches, r.sketchId) || !Vt(Fi(e, r.sketchId), r.joints))
      throw new Error(`Recorded command is stale: joint relationships changed for sketch ${r.sketchId}`);
  for (const r of t.context?.bodyOperations ?? [])
    if (e.nodes[r.bodyId]?.kind !== r.kind || !Vt(Bi(e, r.bodyId), { joints: r.joints, tracers: r.tracers }))
      throw new Error(`Recorded command is stale: joint or tracer relationships changed for ${r.kind} ${r.bodyId}`);
  for (const r of t.changes) {
    const { parent: i, key: s } = Ns(e, r.path), a = Object.hasOwn(i, s) ? i[s] : void 0;
    if (r.before.present ? a === void 0 || !Vt(a, r.before.value) : a !== void 0)
      throw new Error(`Recorded command is stale at ${r.path.join(".")}`);
  }
  const o = structuredClone(e);
  for (const r of t.changes) {
    const { parent: i, key: s } = Ns(o, r.path);
    r.after.present ? Object.defineProperty(i, s, { value: structuredClone(r.after.value), enumerable: !0, writable: !0, configurable: !0 }) : delete i[s];
  }
  return o.id !== e.id && Re("commands must preserve the project identity"), (!lt(o.nodes) || !t.selection.every((r) => Object.hasOwn(o.nodes, r))) && Re("selection refers to a missing object"), o;
}
function Ps(e, t) {
  const n = Qc(e);
  function o(r) {
    if (!(!r || typeof r != "object" || Object.isFrozen(r))) {
      Object.freeze(r);
      for (const i of Object.values(r))
        o(i);
    }
  }
  return o(e), Object.freeze({ command: e, text: n, summary: t });
}
const Gr = /* @__PURE__ */ new WeakMap();
function Bo(e) {
  if (Gr.has(e))
    return Gr.get(e);
  let t;
  try {
    const n = yn(e);
    t = { loft: n.usesLoft, smooth: n.usesSmoothLoft, pairing: n.usesLoftPairing };
  } catch {
    t = void 0;
  }
  return t !== void 0 && Object.isFrozen(e) && Gr.set(e, t), t;
}
function zi(e) {
  return Bo(e)?.loft;
}
function Ui(e) {
  return Bo(e)?.smooth;
}
function Ji(e) {
  return Bo(e)?.pairing;
}
function qi(e) {
  return e.version === 1 && zi(e) === !0;
}
function ol(e, t) {
  let n = !1, o = !1, r = !1;
  for (const [i, s] of Object.entries(t.nodes)) {
    if (s.kind !== "code")
      continue;
    o || (o = Ui(s.program) === !0), r || (r = Ji(s.program) === !0);
    const a = e.nodes[i], c = a?.kind === "code" ? a.program : void 0;
    if (c && (c === s.program || Ot(c, s.program))) {
      n || (n = s.program.version === 2);
      continue;
    }
    let l = s.program.version;
    c && l === 1 && !qi(c) && (l = 2), l === 2 && zi(s.program) === !1 && (l = 1), l !== s.program.version && (t.nodes[i] = { ...s, program: { ...s.program, version: l } }), n || (n = l === 2);
  }
  n && t.version < 42 && (t.version = 42), o && t.version < 43 && (t.version = 43), r && t.version < 46 && (t.version = 46);
}
function sl(e, t) {
  const [n, o, r] = e.scale, i = Math.abs(n - o) < 1e-9 && Math.abs(o - r) < 1e-9, s = t.rotation.some((y) => Math.abs(y) > 1e-9);
  if (!i && s)
    throw new Error(p("The feature was stretched after it was made, so it cannot be removed. Reset its scale first."));
  const a = vr(e.rotation), c = vr(t.rotation), l = [0, 1, 2].flatMap((y) => [0, 1, 2].map((x) => a[3 * y] * c[x] + a[3 * y + 1] * c[3 + x] + a[3 * y + 2] * c[6 + x])), h = e.rotation.every((y) => y === 0) ? [...t.rotation] : s ? Po(l) : [...e.rotation];
  return { position: wi(t.position, e), rotation: h, scale: t.scale.map((y, x) => y * e.scale[x]) };
}
function il(e, t) {
  const n = e.nodes[t];
  if (n?.kind !== "exact-feature")
    throw new Error(p("Select an exact feature"));
  const o = e.nodes[n.source], r = e.roots.indexOf(t), i = (h) => h === t ? o.id : Array.isArray(h) ? h.map(i) : h && typeof h == "object" ? Object.fromEntries(Object.entries(h).map(([y, x]) => [y, i(x)])) : h, { physics: s, role: a, ...c } = o, l = new Set(e.roots.filter((h) => h !== t).map((h) => e.nodes[h].name));
  e.nodes[o.id] = {
    ...c,
    color: n.color,
    transform: sl(n.transform, o.transform),
    ...n.physics ? { physics: n.physics } : {},
    ...n.role ? { role: n.role } : {},
    ...r >= 0 ? { name: pt(o.name, l) } : {}
  };
  for (const h of Object.values(e.nodes))
    h.id !== t && ("source" in h && h.source === t || Dt(h).includes(t)) && (e.nodes[h.id] = { ...h, ..."source" in h && h.source === t ? { source: o.id } : {}, ..."inputs" in h ? { inputs: h.inputs.map((y) => y === t ? o.id : y) } : {} });
  r >= 0 && (e.roots[r] = o.id), delete e.nodes[t], e.parametric && (e.parametric.bindings = e.parametric.bindings.filter((h) => h.nodeId !== t));
  for (const h of ["assembly", "joints", "tracers", "drawings"])
    e[h] && (e[h] = i(e[h]));
  return o.id;
}
function Vi(e, t, n) {
  const o = [];
  for (const i of e) {
    const s = { ...structuredClone(i), id: Ie(), bodyA: t.get(i.bodyA), bodyB: t.get(i.bodyB) };
    s.control && [...n, ...o].some((a) => a.control?.port === s.control.port) && (s.control = { port: Si([...n, ...o]) }), o.push(s);
  }
  const r = new Map(e.map((i, s) => [i.id, o[s].id]));
  for (const i of o)
    if (i.gearMesh) {
      const s = r.get(i.gearMesh.joint);
      s ? i.gearMesh = { ...i.gearMesh, joint: s } : delete i.gearMesh;
    }
  return o;
}
function ot(e, t) {
  if (!(e.version >= t)) {
    if (Xt(e), e.version < 6 && Object.hasOwn(e, "modelSource"))
      throw new Error(p("Legacy modelSource data cannot be overwritten"));
    on(e), e.version = t;
  }
}
function qn(e, t) {
  if (t.kind === "region" && t.edgeMatches !== void 0)
    ot(e, 38);
  else if (t.kind === "region" && t.placements !== void 0)
    ot(e, Array.isArray(t.placements) && t.placements.some((n) => n?.referenceEdge !== void 0 || n?.targetEdge !== void 0) ? 37 : 36);
  else if (t.kind === "region" && tc(t))
    ot(e, 35);
  else if (t.kind === "outline" && t.relations !== void 0) {
    const n = new Set(t.relations.map((o) => o.kind));
    ot(e, n.has("arc-tangent") ? 34 : n.has("tangent") ? 33 : n.has("radius") ? 32 : 31);
  } else t.kind === "path" ? ot(e, t.segmentConstraints !== void 0 ? 28 : t.anchors !== void 0 || t.vertexIds !== void 0 ? 16 : 15) : e.version < 3 && (e.version = 3);
}
function Ls(e, t, n, o, r) {
  return ot(e, 12), e.nodes[t] = {
    id: t,
    kind: "revolution",
    featureVersion: 1,
    sketchId: n,
    angle: o.angle,
    ...o.axisOffset === void 0 ? {} : { axisOffset: o.axisOffset },
    name: pt(p("Revolution"), new Set(e.roots.map((i) => e.nodes[i].name))),
    color: "#eea52b",
    transform: { ...at(), position: r }
  }, e.roots.push(t), [t];
}
const Yi = (e) => e === "split" ? {
  selection: p("Select one top-level body to split"),
  joints: p("Detach this body’s joints before splitting it"),
  tracers: p("Remove this body’s motion tracers before splitting it")
} : e === "mirror" ? {
  selection: p("Select one top-level body to mirror"),
  joints: p("Detach this body’s joints before mirroring"),
  tracers: p("Remove this body’s motion tracers before mirroring")
} : e === "exact-feature" ? {
  selection: p("Select a top-level body for the exact feature"),
  joints: p("Detach this body’s joints before adding an exact feature"),
  tracers: p("Remove this body’s motion tracers before adding an exact feature")
} : {
  selection: p("Select one top-level body to pattern"),
  joints: p("Detach this body’s joints before patterning"),
  tracers: p("Remove this body’s motion tracers before patterning")
}, al = (e, t) => e === "fillet" ? p`Fillet of ${t}` : e === "chamfer" ? p`Chamfer of ${t}` : e === "shell" ? p`Shell of ${t}` : e === "draft" ? p`Draft of ${t}` : e === "sheet" ? p`Sheet of ${t}` : e === "flange" ? p("Flange") : e === "bend" ? p("Bend") : p("Cut-out"), Wi = (e) => Ii(e) ? Ai : ji(e) ? $r : Ac(e.edges) ? Ci : 41;
function sr(e, t, n) {
  const { kind: o, source: r } = n, i = e.nodes[r], s = e.roots.indexOf(r), a = Yi(o);
  if (s < 0 || !i || i.reference)
    throw new Error(a.selection);
  if (e.joints?.some((h) => h.bodyA === r || h.bodyB === r))
    throw new Error(a.joints);
  if (e.tracers?.some((h) => h.bodyId === r))
    throw new Error(a.tracers);
  ot(e, o === "mirror" ? 13 : o === "pattern" ? 14 : Wi(n));
  const c = i.physics, l = o === "mirror" ? p`Mirror of ${i.name}` : o === "pattern" ? p`Pattern of ${i.name}` : al(n.operation, i.name);
  return e.nodes[t] = {
    ...n,
    id: t,
    name: pt(l, new Set(e.roots.map((h) => e.nodes[h].name))),
    color: i.color,
    transform: at(),
    ...i.role ? { role: i.role } : {},
    ...c ? { physics: {
      version: 1,
      motion: c.motion,
      densityKgM3: c.densityKgM3,
      friction: c.friction,
      restitution: c.restitution,
      intent: "rigid",
      ...c.material ? { material: c.material } : {}
    } } : {}
  }, e.roots[s] = t, [t];
}
function Bn(e, t, n) {
  pn(e, t);
  const o = Yi(n), r = (i, s = /* @__PURE__ */ new Set()) => i === t ? !0 : s.has(i) ? !1 : (s.add(i), Dt(e.nodes[i]).some((a) => r(a, s)));
  if (e.joints?.some((i) => r(i.bodyA) || r(i.bodyB)))
    throw new Error(o.joints);
  if (e.tracers?.some((i) => r(i.bodyId)))
    throw new Error(o.tracers);
}
const Zi = (e, t, n) => t === n || Dt(e.nodes[t]).some((o) => Zi(e, o, n));
function Hr(e) {
  return Object.fromEntries($o.filter((t) => e[t] !== void 0).map((t) => [t, structuredClone(e[t])]));
}
const br = (e) => ({
  ...e,
  ...e.provenance !== void 0 ? { provenance: structuredClone(e.provenance) } : {},
  transform: { position: [...e.transform.position], rotation: [...e.transform.rotation], scale: [...e.transform.scale] },
  ...e.kind === "box" ? { size: [...e.size] } : {},
  ...e.kind === "boolean" ? { inputs: [...e.inputs] } : {},
  ...e.kind === "split" ? { normal: [...e.normal] } : {}
}), cl = (e, t) => e.kind === "mesh" && t.kind === "mesh" ? e.positions !== t.positions && (e.positions.length !== t.positions.length || !e.positions.every((n, o) => n === t.positions[o])) || e.indices !== t.indices && (e.indices.length !== t.indices.length || !e.indices.every((n, o) => n === t.indices[o])) ? !1 : Ot({ ...e, positions: null, indices: null }, { ...t, positions: null, indices: null }) : Ot(e, t);
function Qr(e, t) {
  for (const n of Object.keys(e))
    delete e[n];
  for (const [n, o] of Object.entries(t))
    Object.defineProperty(e, n, { value: o, enumerable: !0, writable: !0, configurable: !0 });
}
function pn(e, t) {
  for (const n of Object.values(e.nodes)) {
    if (!n.generator || n.id === t)
      continue;
    const o = /* @__PURE__ */ new Set(), r = (i) => {
      if (i === t)
        return !0;
      if (o.has(i))
        return !1;
      o.add(i);
      const s = e.nodes[i];
      return Dt(s).some(r);
    };
    if (r(n.id))
      throw new Error(p`Edit ${n.name} through its shape parameters, or detach its generator first`);
  }
}
function wr(e, t) {
  const n = (o) => {
    const r = e.nodes[o];
    return Lo(r) ? r.sketchId === t : Dt(r).some(n);
  };
  if (e.joints?.some((o) => n(o.bodyA) || n(o.bodyB)))
    throw new Error(p("Detach joints before editing their sketches"));
}
function ir(e, t, n) {
  const o = e.sketches?.[t];
  if (!o)
    throw new Error(p("Sketch does not exist"));
  wr(e, t);
  const r = { ...o, ...structuredClone(n) };
  if (r.profile.id !== o.profile.id || r.profile.kind !== o.profile.kind)
    throw new Error(p("Keep sketch profile identity and kind when editing"));
  n.profile && (qn(e, r.profile), ec(o.profile, r.profile, Ie)), r.artworkProfile !== void 0 && e.version < 40 ? e.version = 40 : r.artworkSourceId !== void 0 && e.version < 39 && (e.version = 39), e.sketches[t] = r;
}
function eo(e) {
  const t = [];
  for (const [n, o] of Object.entries(e.sketches ?? {})) {
    if (o.profile?.kind !== "region" || o.profile.placements === void 0)
      continue;
    const r = Ha(o.profile, (i) => kr(i, e));
    r !== o.profile && (e.sketches[n] = { ...o, profile: r }, t.push(n));
  }
  return t;
}
function ar(e, t) {
  return Object.values(t.sketches ?? {}).flatMap((n) => us(n.profile).flatMap((o) => {
    if (!o.relations?.length)
      return [];
    const r = e.sketches?.[n.id]?.profile, i = r && us(r).find((y) => y.id === o.id), s = o === i || Ot(o, i);
    if (s && t.parametric === e.parametric)
      return [];
    const a = fs(o, (y) => kr(y, t));
    if (s && Ot(a, fs(o, (y) => kr(y, e))))
      return [];
    const c = { points: o.points, constraints: a.filter((y) => !ds(y)) }, l = a.filter(ds), h = vi(c, o.points);
    return h && Xa(o.points, o.bulges, l) ? [] : [{ sketch: n, profile: o, request: c, curves: l, chordsSatisfied: h }];
  }));
}
function Rs(e, t, n, o, r = !1) {
  const i = new Map(Object.keys(t.nodes).map((h) => [h, Ie()]));
  Math.max(e.version, t.version) >= 5 && (Xt(e), Xt(t)), t.version >= 8 && e.version < 8 && on(e), !e.roots.length && e.simulation === void 0 && t.version >= 8 && t.simulation && (e.simulation = structuredClone(t.simulation)), e.version = Math.max(e.version, t.version);
  const s = new Map((t.version >= 5 ? t.provenance?.records ?? [] : []).map((h) => [h.id, Ie()]));
  t.version >= 5 && t.provenance && (e.provenance = { version: 1, records: [...e.provenance?.records ?? [], ...t.provenance.records.map((h) => ({ ...structuredClone(h), id: s.get(h.id) }))] });
  const a = new Map(Object.keys(t.sketches ?? {}).map((h) => [h, Ie()]));
  for (const [h, y] of Object.entries(t.sketches ?? {})) {
    e.sketches ?? (e.sketches = {});
    const x = structuredClone(y);
    x.id = a.get(h), x.profile.id = Ie(), delete x.artworkSourceId, delete x.artworkProfile, e.sketches[x.id] = x;
  }
  const c = new Set(e.roots.map((h) => e.nodes[h].name));
  for (const [h, y] of Object.entries(t.nodes)) {
    const x = br(y);
    t.version >= 5 && x.provenance && (x.provenance = x.provenance.map((v) => s.get(v))), x.id = i.get(h), Lo(x) && (x.sketchId = a.get(x.sketchId)), x.kind === "boolean" && (x.inputs = x.inputs.map((v) => i.get(v))), (x.kind === "mirror" || x.kind === "split" || x.kind === "pattern" || x.kind === "exact-feature" || x.kind === "instance") && (x.source = i.get(x.source)), x.kind === "exact-feature" && Object.assign(x, vo(x, (v) => i.get(v))), t.roots.includes(h) && n(x), e.nodes[x.id] = x;
  }
  t.parametric || Ei(t, e, i);
  const l = t.roots.map((h) => i.get(h));
  e.roots.push(...l);
  for (const h of l)
    e.nodes[h].name = pt(e.nodes[h].name, c), c.add(e.nodes[h].name);
  if (o && kc(e, t, i, o, a), t.version >= 8 && t.tracers?.length && (e.version < 8 && on(e), e.tracers = [...e.tracers ?? [], ...t.tracers.map((h) => ({ ...structuredClone(h), id: Ie(), bodyId: i.get(h.bodyId) }))]), t.joints?.length && (e.joints = [...e.joints ?? [], ...Vi(t.joints, i, e.joints ?? [])]), t.assembly?.groups?.length) {
    const h = new Map(t.assembly.groups.map((v) => [v.id, Ie()])), y = e.assembly ?? { version: 1 }, x = (t.assembly.views ?? []).map((v) => ({ ...structuredClone(v), id: Ie(), steps: v.steps.map((m) => ({ ...structuredClone(m), id: Ie(), ...m.group !== void 0 ? { group: h.get(m.group) } : {}, ...m.bodies ? { bodies: m.bodies.map((L) => i.get(L)) } : {} })) }));
    e.assembly = { ...y, groups: [...y.groups ?? [], ...t.assembly.groups.map((v) => ({ ...structuredClone(v), id: h.get(v.id), members: v.members.map((m) => i.get(m)), ...v.parent !== void 0 ? { parent: h.get(v.parent) } : {} }))], ...x.length ? { views: [...y.views ?? [], ...x] } : {} };
  }
  if (t.assembly?.mates?.length) {
    const h = e.assembly ?? { version: 1 };
    e.assembly = { ...h, mates: [...h.mates ?? [], ...Sc(t.assembly.mates, i, Ie)] };
  }
  if (r && t.assembly?.suppressed?.length) {
    const h = e.assembly ?? { version: 1 };
    e.assembly = { ...h, suppressed: [...h.suppressed ?? [], ...t.assembly.suppressed.map((y) => i.get(y))] };
  }
  return l;
}
function ll(e, t) {
  const n = wi(t.position, { ...e, scale: [1, 1, 1] });
  return t.rotation.every((o) => o === 0) ? { position: n, rotation: [...e.rotation], scale: [...t.scale] } : { position: n, rotation: Po(ul(vr(e.rotation), vr(t.rotation))), scale: [...t.scale] };
}
const ul = (e, t) => {
  const n = new Array(9).fill(0);
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 3; i++)
        n[o * 3 + r] += e[o * 3 + i] * t[i * 3 + r];
  return n;
}, Pt = (e) => e.assembly ?? { version: 1 };
function fl(e, t, n) {
  ot(e, 50);
  const o = Pt(e), r = t.map(() => Ie()), i = t.map((s, a) => {
    if (s.parent !== void 0 && !(s.parent >= 0 && s.parent < a))
      throw new Error("Import groups must list parents first");
    return { id: r[a], name: s.name.trim().slice(0, 160) || p("STEP assembly"), members: s.members.map((c) => n[c]), ...s.parent !== void 0 ? { parent: r[s.parent] } : {}, ...s.source ? { source: structuredClone(s.source) } : {} };
  });
  e.assembly = { ...o, groups: [...o.groups ?? [], ...i] };
}
function dl(e, t) {
  if (!e.roots.some((r) => e.nodes[r]?.kind === "instance"))
    return;
  const n = new Set(e.roots), o = (r) => r.transform.scale.every((i) => i === 1);
  for (const r of [...e.roots]) {
    const i = e.nodes[r];
    if (i?.kind !== "instance" || n.has(i.source) && e.nodes[i.source].kind !== "instance")
      continue;
    const s = i.source, a = e.nodes[s];
    if (a) {
      const l = e.roots.filter((x) => Dt(e.nodes[x]).includes(s)), h = l.length === 1 ? e.nodes[l[0]] : void 0;
      if (!!h && o(h) && (h.kind === "exact-feature" || h.kind === "boolean" && h.inputs[0] === s && (h.operation === "subtract" || !!h.useHoleRoles && h.inputs.slice(1).every((x) => e.nodes[x].role === "hole")))) {
        e.nodes[r] = { ...i, source: h.id, transform: Qa(i.transform, a.transform) };
        continue;
      }
    }
    const c = $i(e, r, a ? e : t, Ie);
    e.assembly?.mates?.length && (e.assembly = { ...e.assembly, mates: ki(e.assembly.mates, r, (l) => c.get(l)) });
  }
}
function Lr(e = Nr(), t = {}) {
  const n = Object.freeze((t.kernels ?? []).map((d) => (Ri(d), Object.freeze({ id: d.id, package: d.package, version: d.version }))));
  let o;
  function r(d, b, w) {
    const M = d.nodes[b];
    if (M?.kind !== "exact-feature")
      throw new Error(p("Select an exact feature"));
    if (!o)
      throw new Error(p("Exact display meshes can only be committed by the exact kernel."));
    if (w.sourceKey !== Ec(d, b))
      throw new Error(p("The model changed while the exact kernel was running. Recompute the exact features again."));
    d.nodes[b] = { ...M, display: { sourceKey: w.sourceKey, positions: Array.from(w.positions), indices: Array.from(w.indices) } };
  }
  let i = tr(Zt(e)), s = [], a = 0, c = "Opened", l = !1, h = !1;
  const y = [], x = [], v = /* @__PURE__ */ new Set(), m = /* @__PURE__ */ new Set(), L = (d) => {
    for (const b of [...m])
      try {
        b(d);
      } catch {
      }
  }, A = (d, b) => {
    m.size && L(Ps(d, b));
  }, N = () => ({ document: i, selection: Object.freeze([...s]), revision: a, canUndo: !!y.length, canRedo: !!x.length, label: c }), q = () => {
    for (const d of [...v])
      d(N());
  }, z = () => ({ document: i, selection: [...s], label: c });
  function S(d, b, w) {
    const M = { ...i, ...i.version >= 8 && i.tracers ? { tracers: structuredClone(i.tracers) } : {}, roots: [...i.roots], ...i.joints ? { joints: structuredClone(i.joints) } : {}, ...i.parametric ? { parametric: structuredClone(i.parametric) } : {}, ...i.sketches ? { sketches: structuredClone(i.sketches) } : {}, nodes: Object.fromEntries(Object.entries(i.nodes).map(([xe, G]) => [xe, br(G)])) }, $ = b(M);
    dl(M, i);
    const F = eo(M);
    qa(M), ol(i, M), Va(M), (l || M.version >= 6 && M.modelSource) && (Xt(M), M.version = Math.max(6, M.version), M.modelSource = { version: 1, language: "brickwright-design", source: cs(M.modelSource?.source, M) }), M.version < Mo && Ya(M) && ot(M, Mo), M.version < $r && Mi(M) && ot(M, $r), Zr(M);
    for (const xe of F)
      wr(M, xe);
    if (w && !Ot(M, w))
      throw new Error("Recorded command no longer matches the current model rules");
    for (const [xe, G] of Object.entries(M.nodes)) {
      const Y = i.nodes[xe];
      Y && cl(G, Y) && (M.nodes[xe] = Y);
    }
    const W = (xe) => {
      const { nodes: G, ...Y } = xe;
      return Y;
    };
    if (Vt(W(M), W(i)) && Object.keys(M.nodes).length === Object.keys(i.nodes).length && Object.entries(M.nodes).every(([xe, G]) => i.nodes[xe] === G))
      return;
    const ie = tr(M), re = $ ?? s.filter((xe) => !!ie.nodes[xe]), be = m.size ? Ps(tl(i, ie, d, re, o), d) : void 0;
    y.push(z()), y.length > 100 && y.shift(), x.length = 0, i = ie, s = re, c = d, a++, be && L(be), q();
  }
  function E(d, b = /* @__PURE__ */ new Map()) {
    S("Edit parameters", (w) => {
      w.version === 1 && (w.version = 2), w.version < ls && d.bindings.some((M) => Ka(M.property) !== void 0) && (Xt(w), w.version = ls), w.parametric = structuredClone(d);
      for (const [M, $] of b)
        ir(w, M, { profile: $ });
    });
  }
  function V(d, b) {
    if (b.throwIfAborted(), h || a !== d)
      throw new Error(p("The model changed while solving outline constraints. Apply again."));
  }
  async function Z(d, b, w, M, $) {
    V($, M);
    const F = /* @__PURE__ */ new Map();
    for (const { sketch: W, profile: ie, request: re, curves: be, chordsSatisfied: xe } of ar(d, b))
      try {
        const G = xe ? ie.points : await w(structuredClone(re), M);
        if (V($, M), !vi(re, G))
          throw new Error(p("The solved outline did not meet every constraint."));
        const Y = Wa(G, ie.bulges, be), se = { ...ie, points: structuredClone(G), ...Y ? { bulges: Y } : {} }, le = F.get(W.id) ?? W.profile;
        F.set(W.id, le.kind === "region" ? { ...le, loops: le.loops.map((ge) => ge.id === ie.id ? se : ge) } : se);
      } catch (G) {
        V($, M);
        const Y = G instanceof Error ? G.message : String(G);
        throw new Error(p`Outline “${W.name}”: ${Y}`);
      }
    for (const W of Object.values(b.sketches ?? {})) {
      const ie = F.get(W.id) ?? W.profile;
      if (!(ie?.kind !== "region" || ie.edgeMatches === void 0))
        try {
          const re = await Za(ie, (be) => kr(be, b), async (be, xe) => (V($, xe), w(be, xe)), M);
          V($, M), re !== ie && F.set(W.id, re);
        } catch (re) {
          V($, M);
          const be = re instanceof Error ? re.message : String(re);
          throw new Error(p`Outline “${W.name}”: ${be}`);
        }
    }
    return F;
  }
  const H = /* @__PURE__ */ new WeakSet(), R = () => {
    if (i.version < 6 && Object.hasOwn(i, "modelSource"))
      throw new Error(p("Legacy modelSource data cannot be overwritten"));
    Xt(i);
  };
  function J(d, b) {
    if (R(), b.expectedRevision !== void 0 && b.expectedRevision !== a)
      throw new Error(p("The design changed while editing source. Reload or merge your draft."));
    let w = Ga(d, i, { regenerate: b.regenerate });
    for (const [F, W] of Object.entries(i.nodes)) {
      const ie = w.nodes[F];
      if (ie && i.version >= 5 && W.provenance?.some((re) => !ie.provenance?.includes(re)))
        throw new Error(p("Keep source attribution on retained geometry"));
    }
    for (const F of Object.values(w.nodes))
      if (F.kind === "boolean" && F.inputs.some((W) => w.nodes[W]?.reference))
        throw new Error(p("Reference helpers cannot be combined into printable solids"));
    const M = [], $ = (F) => {
      const { name: W, color: ie, transform: re, physics: be, provenance: xe, generator: G, ...Y } = F;
      return Y;
    };
    for (const [F, W] of Object.entries(i.nodes)) {
      const ie = w.nodes[F];
      if (!W.generator || !ie?.generator)
        continue;
      const re = /* @__PURE__ */ new Set(), be = (xe) => {
        if (re.has(xe))
          return;
        re.add(xe);
        const G = i.nodes[xe];
        Dt(G).forEach(be);
      };
      be(F);
      for (const xe of re)
        if (xe !== F && !Ot(i.nodes[xe], w.nodes[xe]))
          throw new Error(p("Edit generated construction through its recipe, or detach the generator"));
      if (!Ot($(W), $(ie)))
        throw new Error(p("Edit generated construction through its recipe, or detach the generator"));
      Ot(W.generator, ie.generator) || M.push(F);
    }
    for (const [F, W] of Object.entries(w.nodes))
      W.generator && !i.nodes[F]?.generator && M.push(F);
    for (const [F, W] of Object.entries(i.nodes))
      W.generator && w.nodes[F] && !w.nodes[F].generator && w.nodes[F].physics && (w.nodes[F].physics = { ...w.nodes[F].physics, sourcePreset: void 0 });
    if (M.length) {
      if (!b.regenerate)
        throw new Error(p("Generator source edits need the shape reconstruction callback"));
      const F = { ...w };
      delete F.modelSource;
      const W = Lr(F);
      try {
        for (const ie of M)
          W.replaceGenerated(ie, b.regenerate(w.nodes[ie].generator, w.nodes[ie].name));
        w = structuredClone(W.state.document);
      } finally {
        W.dispose();
      }
    }
    return delete w.modelSource, w;
  }
  function ee(d, b, w) {
    if (h || a !== w)
      throw new Error(p("The design changed while editing source. Reload or merge your draft."));
    b.modelSource = { version: 1, language: "brickwright-design", source: cs(d, b) };
    const M = Object.freeze({ document: tr(Zt(b)), revision: w });
    return H.add(M), M;
  }
  function te(d, b = {}) {
    const w = a, M = i, $ = J(d, b);
    if (as($), ar(M, $).length)
      throw new Error(p("This source edit requires solving its outline constraints."));
    const F = eo($);
    Zr($);
    for (const W of F)
      wr($, W);
    return ee(d, $, w);
  }
  const Q = {
    get state() {
      return N();
    },
    // Labels describe the actions restored by each undo/redo, without copying geometry.
    get history() {
      return { past: y.map((d, b) => y[b + 1]?.label ?? c), future: [...x].reverse().map((d) => d.label) };
    },
    /** The model as it was `steps` Undo steps ago (1: before the last edit), read-only; undefined
     * past the start of the history. For comparisons (`diff undo <n>`); it changes nothing. */
    pastDocument(d) {
      return Number.isSafeInteger(d) && d >= 1 ? y[y.length - d]?.document : void 0;
    },
    get modelSource() {
      return i.version >= 6 && i.modelSource ? i.modelSource.source : Ja(i);
    },
    enableModelSource() {
      R(), l = !0;
    },
    /** True after `enableModelSource`: every commit keeps the model source up to date. */
    get modelSourceLive() {
      return l;
    },
    prepareModelSource: te,
    async prepareModelSourceWithOutlineSolve(d, b, w, M) {
      const $ = a, F = i;
      V($, M);
      const W = J(d, b);
      as(W);
      const ie = await Z(F, W, w, M, $);
      V($, M);
      for (const [be, xe] of ie)
        W.sketches[be] = { ...W.sketches[be], profile: xe };
      const re = eo(W);
      Zr(W);
      for (const be of /* @__PURE__ */ new Set([...ie.keys(), ...re]))
        wr(W, be);
      return ee(d, W, $);
    },
    applyPreparedModelSource(d) {
      if (h || !H.has(d) || d.revision !== a)
        throw new Error(p("The design changed while editing source. Reload or merge your draft."));
      const b = a;
      return S("Edit model source", (w) => (Qr(w, structuredClone(d.document)), s.filter((M) => !!w.nodes[M]))), H.delete(d), a !== b;
    },
    applyModelSource(d, b = {}) {
      return Q.applyPreparedModelSource(te(d, b));
    },
    subscribe(d) {
      return v.add(d), () => {
        v.delete(d);
      };
    },
    /** Stream accepted model actions; this transient journal is not saved in the model. */
    subscribeCommands(d) {
      return m.add(d), () => {
        m.delete(d);
      };
    },
    /** Kernels this session accepts in recorded commands. */
    get kernels() {
      return n;
    },
    /** Commits made while `run` executes contain this kernel's output; their records carry its
     * identity so replay can refuse another kernel version. The kernel must be one of `kernels`. */
    withKernel(d, b) {
      const w = n.find(($) => $.id === d.id && $.package === d.package && $.version === d.version);
      if (!w)
        throw new Error(`This session does not provide the ${d.id} kernel (${d.package} ${d.version})`);
      if (o && o !== w)
        throw new Error("Only one kernel can record an edit");
      const M = o;
      o = w;
      try {
        return b();
      } finally {
        o = M;
      }
    },
    /** Replay data through the same validation and Undo boundary used by the GUI. */
    executeCommand(d) {
      const b = typeof d == "string" ? el(d) : Er(d), w = a;
      if (b.kind === "undo")
        return Q.undo(), a !== w;
      if (b.kind === "redo")
        return Q.redo(), a !== w;
      if (b.kind === "select") {
        if (!b.ids.every((W) => Object.hasOwn(i.nodes, W)))
          throw new Error("Select existing objects");
        const F = !Ot(s, b.ids);
        return Q.select(b.ids), F;
      }
      const M = rl(i, b, { kernels: n }), $ = () => S(b.label, (F) => (Qr(F, structuredClone(M)), [...b.selection]), M);
      return b.context?.kernel ? Q.withKernel(b.context.kernel, $) : $(), a !== w;
    },
    select(d) {
      const b = [...new Set(d)].filter((w) => Object.hasOwn(i.nodes, w));
      Ot(b, s) || (s = b, A({ version: 1, kind: "select", ids: [...s] }, s.length ? `Select ${s.length} object${s.length === 1 ? "" : "s"}` : "Clear selection"), q());
    },
    /** Record reviewed source metadata for existing geometry; no fetching or insertion. */
    attachProvenance(d, b) {
      S("Record model provenance", (w) => {
        if (!d.length || !d.every((F) => Object.hasOwn(w.nodes, F)))
          throw new Error("Select existing objects for model provenance");
        Xt(w);
        const M = structuredClone(b), $ = w.provenance?.records.find((F) => F.id === M.id);
        if ($ && JSON.stringify($) !== JSON.stringify(M))
          throw new Error("Source record identity already exists with different metadata");
        w.version = Math.max(w.version, 5), w.provenance = { version: 1, records: [...w.provenance?.records ?? [], ...$ ? [] : [M]] };
        for (const F of d)
          w.nodes[F].provenance = [.../* @__PURE__ */ new Set([...w.nodes[F].provenance ?? [], M.id])];
      });
    },
    rename(d) {
      S("Rename design", (b) => {
        b.title = d;
      });
    },
    /** One atomic assembly edit, preserving project identity and all prior Undo.
     * A fully mutable candidate keeps extension code away from frozen snapshots. */
    editAssembly(d, b, w = {}) {
      if (w.expectedRevision !== void 0 && w.expectedRevision !== a)
        throw new Error(p("The design changed before this edit could be applied."));
      const M = structuredClone(i);
      if (b(M) !== void 0)
        throw new Error("Assembly edits must finish synchronously");
      if (M.id !== i.id)
        throw new Error("Assembly edits must keep the project identity");
      S(d, (F) => {
        Qr(F, M);
      });
    },
    /** Groups top-level bodies under a name, in one Undo step (document version 50). The bodies
     * leave any group they were in. Returns the new group's id. */
    groupBodies(d, b, w = {}) {
      const M = Ie();
      return S("Group bodies", ($) => {
        const F = [...new Set(b)];
        if (!F.length || !F.every((be) => $.roots.includes(be)))
          throw new Error(p("Select top-level bodies to group"));
        const W = d.trim();
        if (!W || W.length > 160 || /[\u0000-\u001f]/.test(W))
          throw new Error(p("Name the group (at most 160 characters)"));
        ot($, 50);
        const ie = Pt($);
        if (w.parent !== void 0 && !ie.groups?.some((be) => be.id === w.parent))
          throw new Error(p("The parent group does not exist"));
        const re = (ie.groups ?? []).map((be) => ({ ...be, members: be.members.filter((xe) => !F.includes(xe)) }));
        return re.push({ id: M, name: W, members: F, ...w.parent !== void 0 ? { parent: w.parent } : {} }), $.assembly = { ...ie, groups: re }, F;
      }), M;
    },
    renameGroup(d, b) {
      S("Rename group", (w) => {
        const M = b.trim();
        if (!M || M.length > 160 || /[\u0000-\u001f]/.test(M))
          throw new Error(p("Name the group (at most 160 characters)"));
        const $ = Pt(w);
        if (!$.groups?.some((F) => F.id === d))
          throw new Error(p("The group does not exist"));
        w.assembly = { ...$, groups: $.groups.map((F) => F.id === d ? { ...F, name: M } : F) };
      });
    },
    /** Linked instances of a top-level body (document version 51), one per placement (rotation and
     * position; an instance of an instance links to its source). One Undo step; returns the ids. */
    addInstances(d, b, w = {}) {
      const M = b.map(() => Ie());
      return S("Add linked instances", ($) => {
        const F = $.nodes[d];
        if (!F || !$.roots.includes(d))
          throw new Error(p("Select a top-level body to link"));
        const W = F.kind === "instance" ? $.nodes[F.source] : F;
        if (W.reference || W.role === "hole")
          throw new Error(p("Reference helpers and holes cannot have linked instances"));
        if (!b.length)
          throw new Error(p("Give at least one placement"));
        if (Object.values($.nodes).filter((re) => re.kind === "instance").length + b.length > ks)
          throw new Error(p`At most ${ks} linked instances`);
        ot($, ms);
        const ie = new Set($.roots.map((re) => $.nodes[re].name));
        return b.forEach((re, be) => {
          const xe = pt(w.names?.[be]?.trim() || p`${W.name} instance`, ie);
          ie.add(xe), $.nodes[M[be]] = { id: M[be], kind: "instance", instanceVersion: 1, source: W.id, name: xe, color: W.color, transform: { position: [...re.position], rotation: [...re.rotation], scale: [1, 1, 1] }, ...W.physics ? { physics: structuredClone(W.physics) } : {} }, $.roots.push(M[be]);
        }), M;
      }), M;
    },
    /** Makes linked instances independent copies of their source (same shape and place), in one Undo step. */
    unlinkInstances(d) {
      S("Unlink instances", (b) => {
        const w = [...new Set(d)];
        if (!w.length || !w.every((M) => b.nodes[M]?.kind === "instance"))
          throw new Error(p("Select linked instances"));
        for (const M of w) {
          const $ = $i(b, M, b, Ie);
          b.assembly?.mates?.length && (b.assembly = { ...b.assembly, mates: ki(b.assembly.mates, M, (F) => $.get(F)) });
        }
        return w;
      });
    },
    /** Replaces the mates (document version 51) and moves bodies to the placements solved for them,
     * in one Undo step. */
    setMates(d, b, w = []) {
      S(d, (M) => {
        b.length && ot(M, $c(b));
        const $ = Pt(M), F = { ...$ };
        b.length ? F.mates = structuredClone([...b]) : delete F.mates, M.assembly = F;
        for (const { id: W, transform: ie } of w) {
          if (!M.roots.includes(W))
            throw new Error(p("Object does not exist"));
          const re = { ...M.nodes[W], transform: structuredClone(ie) };
          or(M, re), M.nodes[W] = re;
        }
      });
    },
    /** Sets the bodies the mates never move (document version 53). With none, each connected set
     * of mated bodies keeps the first body of its first mate in place, as before. Moves nothing. */
    setGroundedBodies(d) {
      S("Ground bodies", (b) => {
        const w = [...new Set(d)];
        if (w.some((F) => !b.roots.includes(F)))
          throw new Error(p("Object does not exist"));
        const M = Pt(b), $ = { ...M };
        w.length ? (ot(b, vc), $.grounded = w) : delete $.grounded, b.assembly = $;
      });
    },
    /** Dissolves a group: its bodies and subgroups move to its parent (or the top level). */
    ungroup(d) {
      S("Ungroup", (b) => {
        const w = Pt(b), M = w.groups?.find((W) => W.id === d);
        if (!M)
          throw new Error(p("The group does not exist"));
        let $ = w.groups.filter((W) => W.id !== d).map((W) => W.parent === d ? M.parent !== void 0 ? { ...W, parent: M.parent } : (({ parent: ie, ...re }) => re)(W) : W);
        M.parent !== void 0 && ($ = $.map((W) => W.id === M.parent ? { ...W, members: [...W.members, ...M.members] } : W));
        const F = w.views?.map((W) => ({ ...W, steps: W.steps.flatMap((ie) => {
          if (ie.group !== d)
            return [ie];
          const re = Mc(w, d);
          return re.length ? [{ id: ie.id, bodies: re, direction: ie.direction, distance: ie.distance }] : [];
        }) }));
        b.assembly = { ...w, groups: $, ...F ? { views: F } : {} };
      });
    },
    /** Adds an exploded view, or replaces the one with the same id. */
    setExplodedView(d) {
      S("Edit exploded view", (b) => {
        ot(b, 50);
        const w = Pt(b), M = w.views ?? [], $ = structuredClone(d);
        b.assembly = { ...w, views: M.some((F) => F.id === d.id) ? M.map((F) => F.id === d.id ? $ : F) : [...M, $] };
      });
    },
    removeExplodedView(d) {
      S("Remove exploded view", (b) => {
        const w = Pt(b);
        if (!w.views?.some((M) => M.id === d))
          throw new Error(p("The exploded view does not exist"));
        b.assembly = { ...w, views: w.views.filter((M) => M.id !== d) };
      });
    },
    /** Leaves top-level bodies out of the model (or puts them back), in one Undo step. */
    setSuppressed(d, b) {
      S(b ? "Suppress bodies" : "Unsuppress bodies", (w) => {
        const M = [...new Set(d)];
        if (!M.length || !M.every((ie) => w.roots.includes(ie)))
          throw new Error(p("Select top-level bodies"));
        b && ot(w, 50);
        const $ = Pt(w), F = new Set($.suppressed ?? []);
        for (const ie of M)
          b ? F.add(ie) : F.delete(ie);
        if (b && w.roots.every((ie) => F.has(ie)))
          throw new Error(p("At least one body must stay in the model"));
        const W = { ...$ };
        F.size ? W.suppressed = w.roots.filter((ie) => F.has(ie)) : delete W.suppressed, w.assembly = W;
      });
    },
    /** Saves the current parameters and suppression as a named configuration (replacing one of
     * that name), and makes it the active one. Returns its id. */
    saveConfiguration(d) {
      let b = Ie();
      return S("Save configuration", (w) => {
        ot(w, 50);
        const M = Pt(w), $ = M.configurations?.find((W) => W.name === d.trim());
        $ && (b = $.id);
        const F = xc(w, d, b);
        if (!$ && (M.configurations?.length ?? 0) >= 64)
          throw new Error(p("At most 64 configurations"));
        w.assembly = { ...M, configurations: $ ? M.configurations.map((W) => W.id === b ? F : W) : [...M.configurations ?? [], F], active: b };
      }), b;
    },
    /** Switches to a configuration: its parameter values and suppressed bodies, in one Undo step. */
    useConfiguration(d) {
      const b = i.assembly?.configurations?.find((w) => w.id === d || w.name === d);
      if (!b)
        throw new Error(p`Unknown configuration: ${d}`);
      if (ar(i, { ...i, parametric: i.parametric ? { ...i.parametric, parameters: Object.fromEntries(Object.entries(i.parametric.parameters).map(([w, M]) => [w, b.parameters[w] !== void 0 ? { ...M, expression: b.parameters[w] } : M])) } : void 0 }).length)
        throw new Error(p("This configuration changes parameters that drive constrained outlines; apply it from the Parameters panel."));
      S("Use configuration", (w) => {
        wc(w, b);
      });
    },
    removeConfiguration(d) {
      S("Remove configuration", (b) => {
        const w = Pt(b), M = w.configurations?.find((F) => F.id === d || F.name === d);
        if (!M)
          throw new Error(p`Unknown configuration: ${d}`);
        const $ = { ...w, configurations: w.configurations.filter((F) => F !== M) };
        $.active === M.id && delete $.active, b.assembly = $;
      });
    },
    /** `newSheetId`: the id of a new sheet (a replayed `drawing new`); otherwise a fresh one. */
    saveDrawingSheet(d, b, w) {
      const M = b ?? w ?? Ie();
      return S(b ? "Edit drawing sheet" : "Add drawing sheet", ($) => {
        const F = gs(d.source), W = gs(d.source) ? void 0 : ys($, d.source);
        if (F ? !hc($) : !W)
          throw new Error(p("Choose an available drawing source."));
        const ie = $.drawings ?? [];
        if (b && !ie.some((O) => O.id === M))
          throw new Error(p("Drawing sheet does not exist."));
        if (!b && ie.some((O) => O.id === M))
          throw new Error(p`A drawing sheet with id ${M} exists.`);
        const re = { ...structuredClone(d), id: M }, be = re.annotations?.filter((O) => [O.from, O.to].some((T) => bs(T) || ws(T))) ?? [], xe = be.filter((O) => O.sketchId === W?.sketch.id), G = re.dimensionSets?.filter((O) => O.sketchId === W?.sketch.id && [O.origin, ...O.anchors].some(bs)) ?? [];
        if (W && (xe.length || G.length)) {
          const O = xs(W.sketch.profile, Ie);
          for (const T of xe)
            T.from = O.get(T.from) ?? T.from, T.to && (T.to = O.get(T.to) ?? T.to);
          for (const T of G)
            T.origin = O.get(T.origin) ?? T.origin, T.anchors = T.anchors.map((U) => O.get(U) ?? U);
        }
        const Y = /* @__PURE__ */ new Map(), se = (Array.isArray(re.distanceDimensions) ? re.distanceDimensions : []).flatMap((O) => [O?.from, O?.to]).flatMap((O) => O && "curve" in O ? [{ bodyId: O.bodyId, source: O.curve }] : []);
        for (const O of [...Array.isArray(re.curveDimensions) ? re.curveDimensions : [], ...se]) {
          const T = O?.source;
          if (!T || T === "cylinder" || Ms(T) || !ws(T.anchor))
            continue;
          const U = ys($, { ...T, featureId: O.bodyId });
          if (!U)
            continue;
          let fe = Y.get(T.sketchId);
          fe || (fe = xs(U.sketch.profile, Ie), Y.set(T.sketchId, fe)), T.anchor = fe.get(T.anchor) ?? T.anchor;
        }
        const le = re.annotations?.some((O) => O.kind === "aligned"), ge = re.annotations?.some((O) => O.kind === "radius" || O.kind === "arc-length"), we = re.explode !== void 0 ? 50 : re.exactEdges !== void 0 || re.autoDimensions !== void 0 ? pc : re.titleBlock !== void 0 ? 29 : F ? re.curveDimensions !== void 0 ? 27 : re.section?.additionalJogs !== void 0 ? 26 : re.edgeDimensions !== void 0 ? 25 : re.section?.jog !== void 0 ? 24 : re.section !== void 0 ? 23 : re.partsList === void 0 ? 21 : 22 : ge ? 20 : le ? 19 : be.length ? 18 : re.section?.jog !== void 0 ? 17 : re.annotations !== void 0 ? 11 : re.section ? 10 : 9, ke = re.dimensionSets !== void 0 ? mc : re.zones !== void 0 ? gc : re.datums !== void 0 || re.tolerances !== void 0 ? yc : we;
        $.version < ke && ($.version = ke), (re.distanceDimensions !== void 0 || Array.isArray(re.edgeDimensions) && re.edgeDimensions.some((O) => O?.faces !== void 0) || Array.isArray(re.curveDimensions) && re.curveDimensions.some((O) => O?.source && Ms(O.source))) && $.version < vs && ($.version = vs), bc(re) && $.version < $s && ($.version = $s), $.drawings = b ? ie.map((O) => O.id === M ? re : O) : [...ie, re];
      }), M;
    },
    removeDrawingSheet(d) {
      S("Remove drawing sheet", (b) => {
        if (!b.drawings?.some((w) => w.id === d))
          throw new Error(p("Drawing sheet does not exist."));
        b.drawings = b.drawings.filter((w) => w.id !== d);
      });
    },
    setParametric(d) {
      if (ar(i, { ...i, parametric: d }).length)
        throw new Error(p("This parameter edit requires solving its outline constraints."));
      E(d);
    },
    async setParametricWithOutlineSolve(d, b, w) {
      const M = a, $ = structuredClone(d), F = await Z(i, { ...i, parametric: $ }, b, w, M);
      V(M, w), E($, F);
    },
    detachGenerator(d) {
      S("Detach shape generator", (b) => {
        if (!b.nodes[d]?.generator)
          throw new Error(p("No generator to detach"));
        if (dc(b.nodes[d]))
          throw new Error(p("Cube edges are linked; use a Box for independent dimensions"));
        delete b.nodes[d].generator, b.nodes[d].physics && (b.nodes[d].physics = { ...b.nodes[d].physics, sourcePreset: void 0 });
      });
    },
    replaceGenerated(d, b, w = {}) {
      const M = Zt(b);
      if (M.roots.length !== 1 || M.joints?.length || M.parametric || M.sketches || M.version >= 5 && M.provenance)
        throw new Error(p("Expected one generated body"));
      S(w.label ?? "Edit shape parameters", ($) => {
        $.version >= 5 && Xt(M);
        const F = $.nodes[d];
        if (!F)
          throw new Error(p("Object does not exist"));
        if (w.resetScale && $.parametric?.bindings.some((Y) => Y.nodeId === d && ["scaleX", "scaleY", "scaleZ"].includes(Y.property)))
          throw new Error(p("Detach driving scale expressions before rebuilding"));
        if (w.resetScale) {
          const Y = /* @__PURE__ */ new Set(), se = (le) => {
            if (!Y.has(le)) {
              Y.add(le);
              for (const ge of Object.values($.nodes))
                if (Dt(ge).includes(le)) {
                  if (ge.transform.scale.some((we) => Math.abs(we - 1) > 1e-9))
                    throw new Error(p("Reset parent scaling before rebuilding this body"));
                  se(ge.id);
                }
            }
          };
          se(d);
        }
        const W = /* @__PURE__ */ new Set(), ie = (Y) => {
          if (W.has(Y))
            return;
          W.add(Y);
          const se = $.nodes[Y];
          Dt(se).forEach(ie);
        };
        if (ie(d), $.parametric?.bindings.some((Y) => W.has(Y.nodeId) && Y.nodeId !== d))
          throw new Error(p("Detach driving expressions on the construction operands before regenerating"));
        const re = (Y, se = /* @__PURE__ */ new Set()) => {
          if (Y === d)
            return !0;
          if (se.has(Y))
            return !1;
          se.add(Y);
          const le = $.nodes[Y];
          return Dt(le).some((ge) => re(ge, se));
        };
        if ($.joints?.some((Y) => re(Y.bodyA) || re(Y.bodyB)))
          throw new Error(p("Detach joints before regenerating their bodies"));
        const be = new Map(Object.keys(M.nodes).map((Y) => [Y, Y === M.roots[0] ? d : Ie()]));
        for (const [Y, se] of Object.entries(M.nodes)) {
          const le = br(se);
          le.id = be.get(Y), le.kind === "boolean" && (le.inputs = le.inputs.map((ge) => be.get(ge))), (le.kind === "mirror" || le.kind === "split" || le.kind === "pattern" || le.kind === "exact-feature") && (le.source = be.get(le.source)), le.kind === "exact-feature" && Object.assign(le, vo(le, (ge) => be.get(ge))), $.nodes[le.id] = le;
        }
        const xe = $.version >= 5 ? [...new Set([...W].flatMap((Y) => i.nodes[Y]?.provenance ?? []))] : [];
        $.version < 5 && Object.hasOwn(F, "provenance") && ($.nodes[d].provenance = structuredClone(F.provenance));
        const G = $.nodes[d];
        return xe.length && (G.provenance = xe), G.name = F.name, G.color = F.color, F.role && (G.role = F.role), G.transform = structuredClone(F.transform), w.resetScale && (G.transform.scale = [1, 1, 1]), F.physics && G.physics && (G.physics = { ...G.physics, densityKgM3: F.physics.densityKgM3, friction: F.physics.friction, restitution: F.physics.restitution, motion: F.physics.motion }), $.version === 1 && ($.version = 2), rr($), [d];
      });
    },
    addCode(d, b = "Code object", w = {}) {
      const M = Ie();
      return S("Add code object", ($) => ($.version = Math.max($.version, 4), $.nodes[M] = { id: M, kind: "code", program: structuredClone(d), name: pt(b, new Set($.roots.map((F) => $.nodes[F].name))), color: "#76b7ce", transform: { ...at(), position: w.position ?? [0, 0, 0] } }, $.roots.push(M), [M])), M;
    },
    updateCode(d, b) {
      S("Edit code object", (w) => {
        const M = w.nodes[d];
        if (M?.kind !== "code")
          throw new Error(p("Select a code object"));
        pn(w, d);
        const $ = { ...M, program: structuredClone(b) };
        or(w, $), $.physics && !Ot(M.program, b) && ($.physics = { ...$.physics }, delete $.physics.collisionAssembly), w.nodes[d] = $;
      });
    },
    /** Rebuild the revision-1 (triangulated) lofts of these code objects, or of every code object,
     * as ruled surfaces (CAD Script revision 2): one Undo step that changes their geometry. */
    upgradeLofts(d) {
      let b = [];
      return S("Upgrade lofts to ruled surfaces", (w) => {
        const M = d ? [...new Set(d)] : Object.keys(w.nodes);
        if (d && M.some(($) => w.nodes[$]?.kind !== "code"))
          throw new Error(p("Select a code object"));
        if (b = M.filter(($) => {
          const F = w.nodes[$];
          return F.kind === "code" && qi(F.program);
        }), !b.length)
          throw new Error(p("No triangulated lofts to upgrade"));
        for (const $ of b) {
          pn(w, $);
          const F = w.nodes[$], W = { ...F, program: { ...structuredClone(F.program), version: 2 } };
          W.physics && (W.physics = { ...W.physics }, delete W.physics.collisionAssembly), w.nodes[$] = W;
        }
      }), b;
    },
    addSketch(d, b = {}) {
      const w = Ie();
      return S("Add sketch", (M) => {
        qn(M, d), M.sketches ?? (M.sketches = {});
        const $ = b.artworkSourceId === void 0 ? {} : { artworkSourceId: b.artworkSourceId };
        b.artworkProfile !== void 0 && M.version < 40 ? M.version = 40 : b.artworkSourceId !== void 0 && M.version < 39 && (M.version = 39), M.sketches[w] = {
          version: 1,
          id: w,
          name: b.name ?? "Sketch",
          plane: b.plane ?? "XY",
          profile: structuredClone(d),
          ...$,
          ...b.artworkProfile === void 0 ? {} : { artworkProfile: structuredClone(b.artworkProfile) }
        };
      }), w;
    },
    extrudeSketch(d, b = {}) {
      const w = Ie();
      return S("Extrude sketch", (M) => (M.version = Math.max(M.version, 3), M.nodes[w] = { id: w, kind: "extrusion", featureVersion: 1, sketchId: d, distance: b.distance ?? 10, symmetric: b.symmetric ?? !1, name: pt(p("Extrusion"), new Set(M.roots.map(($) => M.nodes[$].name))), color: "#eea52b", transform: at() }, M.roots.push(w), [w])), w;
    },
    addSketchExtrusion(d, b = {}) {
      const w = Ie(), M = Ie();
      return S("Add sketch extrusion", ($) => (qn($, d), $.sketches ?? ($.sketches = {}), $.sketches[w] = { version: 1, id: w, name: b.name ?? "Sketch", plane: b.plane ?? "XY", profile: structuredClone(d) }, $.nodes[M] = { id: M, kind: "extrusion", featureVersion: 1, sketchId: w, distance: b.distance ?? 10, symmetric: b.symmetric ?? !1, name: pt(p("Extrusion"), new Set($.roots.map((F) => $.nodes[F].name))), color: "#eea52b", transform: { ...at(), position: b.position ?? [0, 0, 0] } }, $.roots.push(M), [M])), M;
    },
    revolveSketch(d, b) {
      const w = Ie();
      return S("Revolve sketch", (M) => Ls(M, w, d, b, b.position ?? [0, 0, 0])), w;
    },
    addSketchRevolution(d, b) {
      const w = Ie(), M = Ie();
      return S("Revolve sketch", ($) => (qn($, d), $.sketches ?? ($.sketches = {}), $.sketches[M] = { version: 1, id: M, name: b.name, plane: b.plane, profile: structuredClone(d) }, Ls($, w, M, b, b.position ?? [0, 0, 0]))), w;
    },
    editRevolution(d, b) {
      S("Edit sketch revolution", (w) => {
        const M = w.nodes[d];
        if (M?.kind !== "revolution")
          throw new Error(p("Object is not a revolution"));
        pn(w, d), b.sketch && ir(w, M.sketchId, b.sketch), M.angle = b.angle, b.axisOffset === void 0 ? delete M.axisOffset : M.axisOffset = b.axisOffset;
      });
    },
    closeSketchPath(d, b, w) {
      S("Close sketch path", (M) => {
        const $ = M.sketches?.[d];
        if ($?.profile.kind !== "path" || $.profile.id !== b.id)
          throw new Error(p("Select an open sketch path"));
        uc({ ...$, ...w, profile: b }, M);
        const F = fc(b, M);
        M.sketches[d] = { ...$, name: w.name, plane: w.plane, profile: F };
      });
    },
    removeSketchPath(d) {
      S("Delete sketch path", (b) => {
        if (b.sketches?.[d]?.profile.kind !== "path")
          throw new Error(p("Select an open sketch path"));
        delete b.sketches[d];
      });
    },
    updateSketch(d, b) {
      S("Edit sketch", (w) => {
        ir(w, d, b);
      });
    },
    editExtrusion(d, b) {
      S("Edit sketch extrusion", (w) => {
        const M = w.nodes[d];
        if (M?.kind !== "extrusion")
          throw new Error(p("Object is not an extrusion"));
        pn(w, d), b.sketch && ir(w, M.sketchId, b.sketch), M.distance = b.distance, M.symmetric = b.symmetric;
      });
    },
    mirrorBody(d, b) {
      const w = Ie();
      return S("Mirror body", (M) => sr(M, w, { kind: "mirror", source: d, plane: b.plane, offset: b.offset })), w;
    },
    editMirror(d, b) {
      S("Edit mirror", (w) => {
        const M = w.nodes[d];
        if (M?.kind !== "mirror")
          throw new Error(p("Select a mirrored body"));
        Bn(w, d, M.kind), M.plane = b.plane, M.offset = b.offset;
      });
    },
    /** Split a top-level body at the plane `dot(point, n) = offset` (n the normalised `normal`,
     * world millimetres) into split nodes on the same source (document version 49), in one Undo
     * step: `both` (the default) replaces the body with its two sides, `positive` or `negative`
     * keeps one. Returns the new body ids, positive side first. */
    splitBody(d, b) {
      const w = !b.keep || b.keep === "both" ? ["positive", "negative"] : [b.keep], M = w.map(() => Ie());
      return S("Split body", ($) => {
        const F = $.nodes[d], W = $.roots.indexOf(d);
        if (W < 0 || !F || F.reference)
          throw new Error(p("Select one top-level body to split"));
        if (F.role === "hole")
          throw new Error(p("Hole cutters cannot be split; split the body they cut"));
        if ($.joints?.some((be) => be.bodyA === d || be.bodyB === d))
          throw new Error(p("Detach this body’s joints before splitting it"));
        if ($.tracers?.some((be) => be.bodyId === d))
          throw new Error(p("Remove this body’s motion tracers before splitting it"));
        if (!(Math.hypot(...b.normal) > 1e-9) || !b.normal.every(Number.isFinite))
          throw new Error(p("The split plane needs a non-zero normal"));
        ot($, cc);
        const ie = new Set($.roots.map((be) => $.nodes[be].name)), re = F.physics;
        return w.forEach((be, xe) => {
          const G = pt(lc(F.name, be), ie);
          ie.add(G), $.nodes[M[xe]] = {
            id: M[xe],
            kind: "split",
            splitVersion: 1,
            source: d,
            normal: [...b.normal],
            offset: b.offset,
            side: be,
            name: G,
            color: F.color,
            transform: at(),
            ...re ? { physics: { version: 1, motion: re.motion, densityKgM3: re.densityKgM3, friction: re.friction, restitution: re.restitution, intent: "rigid", ...re.material ? { material: re.material } : {} } } : {}
          };
        }), $.roots.splice(W, 1, ...M), M;
      }), M;
    },
    /** Move a split's plane. The other side of the same split (a split node on the same source
     * with the same plane) moves with it, so the two halves stay complementary. */
    editSplit(d, b) {
      S("Edit split", (w) => {
        const M = w.nodes[d];
        if (M?.kind !== "split")
          throw new Error(p("Select a split body"));
        if (!(Math.hypot(...b.normal) > 1e-9) || !b.normal.every(Number.isFinite))
          throw new Error(p("The split plane needs a non-zero normal"));
        const $ = (W) => W.kind === "split" && W.source === M.source && W.offset === M.offset && W.normal.every((ie, re) => ie === M.normal[re]), F = Object.values(w.nodes).filter($);
        for (const W of F) {
          Bn(w, W.id, "split");
          const ie = w.nodes[W.id];
          ie.normal = [...b.normal], ie.offset = b.offset;
        }
      });
    },
    patternBody(d, b) {
      const w = Ie();
      return S("Pattern body", (M) => sr(M, w, { kind: "pattern", source: d, pattern: structuredClone(b) })), w;
    },
    editPattern(d, b) {
      S("Edit pattern", (w) => {
        const M = w.nodes[d];
        if (M?.kind !== "pattern")
          throw new Error(p("Select a patterned body"));
        Bn(w, d, M.kind), M.pattern = structuredClone(b);
      });
    },
    /** Exact fillet, chamfer, shell or draft of top-level bodies, in one Undo step (document version 41).
     * A `display` mesh is accepted only inside `withKernel` and only for the current model. */
    addExactFeatures(d) {
      if (!d.length)
        throw new Error(p("Select a top-level body for the exact feature"));
      const b = d.map(($) => $.id ?? Ie()), M = new Set(d.map(($) => $.settings.operation)).size === 1 ? d[0].settings.operation : void 0;
      return S(M === "fillet" ? "Fillet body" : M === "chamfer" ? "Chamfer body" : M === "shell" ? "Shell body" : M === "draft" ? "Draft body" : M === "sheet" ? "Make sheet metal" : M === "flange" ? "Add flange" : M === "bend" ? "Bend sheet" : M === "cutout" ? "Cut sheet" : "Add exact features", ($) => (d.forEach((F, W) => {
        if (Object.hasOwn($.nodes, b[W]))
          throw new Error(p("Object identity already exists"));
        sr($, b[W], { kind: "exact-feature", featureVersion: 1, source: F.source, ...Hr(F.settings) }), F.display && r($, b[W], F.display);
      }), b)), b;
    },
    /** A plate of sheet metal in one Undo step (document version 61): a closed sketch extruded by the thickness,
     * as a sheet with its bend radius and K-factor. `sketch` is one of the model, or a new outline. */
    addSheetPlate(d) {
      const b = d.id ?? Ie(), w = d.plateId ?? Ie(), M = typeof d.sketch == "string" ? d.sketch : d.sketchId ?? Ie();
      return S("Make sheet metal", ($) => {
        if ([b, w].some((F) => Object.hasOwn($.nodes, F)))
          throw new Error(p("Object identity already exists"));
        return typeof d.sketch != "string" && (qn($, d.sketch), $.sketches ?? ($.sketches = {}), $.sketches[M] = { version: 1, id: M, name: p("Plate"), plane: "XY", profile: structuredClone(d.sketch) }), $.version = Math.max($.version, 3), $.nodes[w] = { id: w, kind: "extrusion", featureVersion: 1, sketchId: M, distance: d.thickness, symmetric: !1, name: pt(p("Plate"), new Set($.roots.map((F) => $.nodes[F].name))), color: "#9aa7b4", transform: { ...at(), ...d.position ? { position: [...d.position] } : {} }, ...d.physics ? { physics: structuredClone(d.physics) } : {} }, $.roots.push(w), sr($, b, { kind: "exact-feature", featureVersion: 1, source: w, ...Hr(d.settings) }), $.nodes[b].name = pt(p("Sheet"), new Set($.roots.filter((F) => F !== b).map((F) => $.nodes[F].name))), d.display && r($, b, d.display), [b];
      }), b;
    },
    /** Change an exact feature's settings. Without a new display the old mesh is dropped (stale). */
    /** `above`: features made on it, computed again for the new settings, in the same Undo step. `thickness`: of the plate a sheet is made of. */
    editExactFeature(d, b, w, M = [], $) {
      S("Edit exact feature", (F) => {
        const W = F.nodes[d];
        if (W?.kind !== "exact-feature")
          throw new Error(p("Select an exact feature"));
        Bn(F, d, W.kind), ot(F, Wi(b));
        const ie = { ...W };
        delete ie.display;
        for (const re of $o)
          delete ie[re];
        if (F.nodes[d] = { ...ie, ...Hr(b) }, $ !== void 0) {
          const re = F.nodes[W.source];
          if (re.kind !== "extrusion")
            throw new Error(p("Only a plate drawn as a sketch has a thickness to change here. Change the body the sheet was made of."));
          F.nodes[re.id] = { ...re, distance: $ };
        }
        w && r(F, d, w);
        for (const re of M)
          r(F, re.id, re.display);
      });
    },
    /** Take an exact feature out again: its source takes its place. `above`: the features made on it, computed again. */
    removeExactFeature(d, b = []) {
      S("Remove exact feature", (w) => {
        if (w.nodes[d]?.kind !== "exact-feature")
          throw new Error(p("Select an exact feature"));
        Bn(w, d, "exact-feature");
        const M = w.roots.find((F) => Zi(w, F, d)), $ = il(w, d);
        for (const { id: F, display: W } of b)
          r(w, F, W);
        return [M === void 0 || M === d ? $ : M];
      });
    },
    /** Bodies read from a STEP file by the exact kernel, as `exact-body` nodes in one Undo step
     * (document version 45). Only inside `withKernel`: the B-rep and display are the kernel's. */
    /** With `groups` (a STEP file's product structure), the bodies are grouped as the file
     * assembles them: each group lists the indices of its entries and of its parent group. */
    addExactBodies(d, b = "Import STEP", w = []) {
      if (!d.length)
        throw new Error(p("The STEP file holds no solid to import."));
      if (!o)
        throw new Error(p("Imported exact bodies can only be committed by the exact kernel."));
      d.forEach(($, F) => {
        if ($.copyOf && !(Number.isInteger($.copyOf.source) && $.copyOf.source >= 0 && $.copyOf.source < F && !d[$.copyOf.source].copyOf))
          throw new Error(p("A repeated part must follow the body it repeats."));
      });
      const M = d.map(($) => $.id ?? Ie());
      return S(b, ($) => {
        ot($, d.some((W) => W.copyOf) ? ms : 45);
        const F = new Set($.roots.map((W) => $.nodes[W].name));
        return d.forEach((W, ie) => {
          if (Object.hasOwn($.nodes, M[ie]))
            throw new Error(p("Object identity already exists"));
          const re = pt(W.name.trim() || p("STEP body"), F);
          F.add(re);
          const be = W.color && /^#[0-9a-fA-F]{6}$/.test(W.color) ? W.color : "#9aa7b4";
          if (W.copyOf) {
            const { position: xe, rotation: G } = W.copyOf.transform;
            $.nodes[M[ie]] = { id: M[ie], kind: "instance", instanceVersion: 1, source: M[W.copyOf.source], name: re, color: be, transform: { position: [...xe], rotation: [...G], scale: [1, 1, 1] } };
          } else
            $.nodes[M[ie]] = {
              ...ac(W.body),
              id: M[ie],
              name: re,
              color: be,
              transform: { ...at(), position: W.position ? [...W.position] : [0, 0, 0] }
            };
          $.roots.push(M[ie]);
        }), w.length && fl($, w, M), M;
      }), M;
    },
    /** Commit display meshes the exact kernel computed for the current model, in one Undo step. */
    /** With `edges`, the feature's edges as they are named now (it was chosen before document version 59). */
    setExactFeatureDisplays(d) {
      d.length && S("Recompute exact features", (b) => {
        for (const { id: w, edges: M } of d)
          if (M) {
            const $ = b.nodes[w];
            if ($?.kind !== "exact-feature")
              throw new Error(p("Select an exact feature"));
            b.nodes[w] = { ...$, edges: ic(M) };
          }
        for (const { id: w, display: M } of d)
          r(b, w, M);
      });
    },
    fragment(d = s) {
      return Ua(i, d);
    },
    insert(d, b = [0, 0, 0], w = {}) {
      const M = Zt(d);
      if (M.parametric && !w.mergeParameters)
        throw new Error(p("Enable parameter namespace merging when inserting a parametric model"));
      const $ = w.replace ?? [];
      S(w.label ?? "Add shape", (F) => {
        if ($.length) {
          if ($.some((W) => !F.roots.includes(W)))
            throw new Error(p("Select a top-level body"));
          F.roots = F.roots.filter((W) => !$.includes(W)), F.joints && (F.joints = nr(F.joints.filter((W) => F.roots.includes(W.bodyA) && F.roots.includes(W.bodyB)))), rr(F);
        }
        return Rs(F, M, (W) => {
          W.transform.position = W.transform.position.map((ie, re) => ie + b[re]);
        }, w.mergeParameters ? b : void 0, w.keepSuppressed);
      });
    },
    /** Records where bodies come from and under which licence (document version 56). Exports carry it. */
    recordLicence(d, b) {
      if (!d.length || d.some((w) => !i.roots.includes(w)))
        throw new Error(p("Select top-level bodies, or name them"));
      S("Record source and licence", (w) => {
        Xt(w), w.version = Math.max(Kn, w.version);
        const M = new TextEncoder().encode(JSON.stringify(d.map((F) => i.nodes[F]))), $ = Ni(b, { bytes: M, format: "crispcad-body" }, "Recorded for the body as it was in CrispCAD at this time");
        w.provenance = { version: 1, records: [...(w.provenance?.records ?? []).map((F) => structuredClone(F)), $] };
        for (const F of d)
          w.nodes[F] = { ...w.nodes[F], provenance: [...w.nodes[F].provenance ?? [], $.id] };
        return [...d];
      });
    },
    /** Takes back licences the user recorded. Records from a library or an imported file stay. */
    clearRecordedLicence(d) {
      const b = new Set((i.version >= 5 ? i.provenance?.records ?? [] : []).filter((M) => M.asset.licence.review === "declared" && M.selectedFile.format === "crispcad-body").map((M) => M.id)), w = d.filter((M) => i.nodes[M]?.provenance?.some(($) => b.has($)));
      return w.length && S("Remove recorded licence", (M) => {
        for (const $ of w) {
          const { provenance: F, ...W } = M.nodes[$], ie = F.filter((re) => !b.has(re));
          M.nodes[$] = { ...W, ...ie.length ? { provenance: ie } : {} };
        }
        return ps(M), M.provenance?.records.length || delete M.provenance, [...d];
      }), w.length;
    },
    /** Standard parts (fasteners.ts) placed by world transforms, in one Undo step. Each fragment
     * root gets `transform` composed with its own. Returns the new root ids. */
    insertPlaced(d, b = "Insert standard parts") {
      if (!d.length)
        throw new Error(p("Nothing to insert"));
      const w = d.map(($) => Zt($.fragment));
      if (w.some(($) => $.parametric))
        throw new Error(p("Enable parameter namespace merging when inserting a parametric model"));
      let M = [];
      return S(b, ($) => (M = w.flatMap((F, W) => Rs($, F, (ie) => {
        ie.transform = ll(d[W].transform, ie.transform);
      })), M)), M;
    },
    /** Standard holes (`hole` nodes, document version 47) in one Undo step. With `target`, the
     * holes cut that top-level body: they join it when it is already a solid/hole union, otherwise
     * the body and the holes become one. Returns the hole ids. */
    addStandardHoles(d, b, w = "Add standard hole") {
      if (!d.length)
        throw new Error(p("Nothing to insert"));
      const M = d.map(() => Ie());
      return S(w, ($) => {
        ot($, 47);
        const F = new Set(Object.values($.nodes).map((xe) => xe.name));
        if (d.forEach((xe, G) => {
          const Y = pt(xe.name ?? p`${xe.hole.standard.thread} hole`, F);
          F.add(Y), $.nodes[M[G]] = { ...structuredClone(xe.hole), id: M[G], name: Y, color: "#7d8794", role: "hole", transform: structuredClone(xe.transform) };
        }), b === void 0)
          return $.roots.push(...M), M;
        const W = $.nodes[b];
        if (!W || !$.roots.includes(b))
          throw new Error(p("Choose a top-level body for the hole"));
        if (W.reference || W.role === "hole")
          throw new Error(p("Holes cut solid bodies, not reference helpers or other holes"));
        const ie = JSON.stringify(W.transform) === JSON.stringify(at());
        if (W.kind === "boolean" && W.useHoleRoles && ie && W.inputs.length + M.length <= 100)
          return W.inputs = [...W.inputs, ...M], M;
        if ($.joints?.some((xe) => xe.bodyA === b || xe.bodyB === b))
          throw new Error(p("Detach the selected bodies’ joints before combining them"));
        const re = Ie(), be = W.physics ?? Fn();
        return $.nodes[re] = { id: re, kind: "boolean", operation: "union", inputs: [b, ...M], useHoleRoles: !0, name: W.name, color: W.color, transform: at(), physics: { ...be, intent: "rigid", parameters: void 0, sourcePreset: void 0, collisionHint: void 0 } }, W.name = pt(p`${W.name} body`, F), $.roots.splice($.roots.indexOf(b), 1, re), M;
      }), M;
    },
    add(d, b = {}) {
      const w = Ie();
      return S(`Add ${d.kind}`, (M) => (M.nodes[w] = { ...structuredClone(d), id: w, name: pt(b.name ?? `${d.kind[0].toUpperCase()}${d.kind.slice(1)}`, new Set(M.roots.map(($) => M.nodes[$].name))), color: b.color ?? "#eea52b", transform: structuredClone(b.transform ?? at()) }, M.roots.push(w), [w])), w;
    },
    update(d, b) {
      S("Edit object", (w) => {
        if (!w.nodes[d])
          throw new Error(p("Object does not exist"));
        if (pn(w, d), w.version >= 5 && "provenance" in b)
          throw new Error("Use attachProvenance to record sources");
        if ("program" in b)
          throw new Error(p("Use updateCode to edit a code program"));
        if ("generator" in b)
          throw new Error(p("Use shape regeneration to change generator inputs"));
        if (w.nodes[d].kind === "exact-body" && ["brep", "display", "measures", "origin", "bodyVersion"].some(($) => $ in b))
          throw new Error(p("An imported exact body keeps its B-rep; import the STEP file again to replace it"));
        if (w.nodes[d].kind === "exact-feature" && ["display", "source", "featureVersion", ...$o].some(($) => $ in b))
          throw new Error(p("Edit an exact feature with Edit exact feature, or recompute it with the exact kernel"));
        if (b.id && b.id !== d || b.kind && b.kind !== w.nodes[d].kind)
          throw new Error(p("Cannot change object identity or kind"));
        const M = sc(w.nodes[d], { ...w.nodes[d], ...structuredClone(b) });
        or(w, M), w.nodes[d] = M;
      });
    },
    transform(d) {
      S("Transform selection", (b) => {
        for (const { id: w, transform: M } of d) {
          if (!b.nodes[w])
            throw new Error(p("Object does not exist"));
          pn(b, w);
          const $ = { ...b.nodes[w], transform: oc(b.nodes[w], structuredClone(M)) };
          or(b, $), b.nodes[w] = $;
        }
      });
    },
    setRole(d, b = s) {
      S("Change solid/hole role", (w) => {
        const M = [...new Set(b)];
        if (!M.length || !M.every(($) => w.roots.includes($)))
          throw new Error(p("Select a top-level body"));
        if (M.some(($) => w.nodes[$].reference))
          throw new Error(p("Reference helpers cannot be hole cutters"));
        if (d === "hole" && w.joints?.some(($) => M.includes($.bodyA) || M.includes($.bodyB)))
          throw new Error(p("Detach the selected bodies’ joints before changing them to holes"));
        w.version = Math.max(w.version, 7);
        for (const $ of M)
          w.nodes[$] = { ...w.nodes[$], role: d };
        rr(w);
      });
    },
    combine(d, b = s) {
      const w = [...new Set(b)], M = Ie();
      return S(d === "subtract" ? "Subtract (first selected is the base)" : d, ($) => {
        if (w.length < 2 || !w.every((Y) => $.roots.includes(Y)))
          throw new Error(p("Select at least two top-level bodies"));
        if (w.some((Y) => $.nodes[Y].reference))
          throw new Error(p("Reference helpers cannot be combined into printable solids"));
        if ($.joints?.some((Y) => w.includes(Y.bodyA) || w.includes(Y.bodyB)))
          throw new Error(p("Detach the selected bodies’ joints before combining them"));
        const F = d === "union" ? w.filter((Y) => $.nodes[Y].role === "hole") : [], W = w.filter((Y) => !F.includes(Y)), ie = F.length > 0, re = W.length ? W : w, be = re[0], xe = $.nodes[be].physics ?? Fn();
        if (re.some((Y) => {
          const se = $.nodes[Y].physics ?? Fn();
          return se.densityKgM3 !== xe.densityKgM3 || se.friction !== xe.friction || se.restitution !== xe.restitution || se.motion !== xe.motion;
        }))
          throw new Error(p("Combined solids must share density, contact material and motion type. Keep different materials as separate bodies."));
        $.nodes[M] = { id: M, kind: "boolean", operation: d, inputs: w, ...ie ? { useHoleRoles: !0, ...W.length ? {} : { role: "hole" } } : {}, name: d[0].toUpperCase() + d.slice(1), color: $.nodes[be].color, transform: at(), physics: { ...xe, intent: "rigid", parameters: void 0, sourcePreset: void 0, collisionHint: void 0 } }, ie && ($.version = Math.max($.version, 7));
        const G = Math.min(...w.map((Y) => $.roots.indexOf(Y)));
        return $.roots = $.roots.filter((Y) => !w.includes(Y)), $.roots.splice(G, 0, M), [M];
      }), M;
    },
    separate(d) {
      S("Separate operands", (b) => {
        const w = b.nodes[d];
        if (w?.kind !== "boolean" || !b.roots.includes(d))
          throw new Error(p("Select a top-level operation"));
        if (b.joints?.some((M) => M.bodyA === d || M.bodyB === d))
          throw new Error(p("Detach this body’s joints before separating its operands"));
        if (JSON.stringify(w.transform) !== JSON.stringify(at()))
          throw new Error(p("Reset the operation transform before separating its operands"));
        if (b.version >= 5 && w.provenance)
          for (const M of w.inputs)
            b.nodes[M].provenance = [.../* @__PURE__ */ new Set([...b.nodes[M].provenance ?? [], ...w.provenance])];
        return b.roots.splice(b.roots.indexOf(d), 1, ...w.inputs), delete b.nodes[d], ps(b), b.parametric && (b.parametric.bindings = b.parametric.bindings.filter((M) => M.nodeId !== d)), [...w.inputs];
      });
    },
    duplicate(d = s) {
      S("Duplicate", (b) => {
        const w = d.filter((ie) => b.roots.includes(ie));
        if (!w.length)
          throw new Error(p("Select a top-level body"));
        const M = b.parametric?.bindings.slice() ?? [], $ = [], F = /* @__PURE__ */ new Map(), W = /* @__PURE__ */ new Map();
        for (const ie of w) {
          const re = /* @__PURE__ */ new Map(), be = (Y) => {
            if (re.has(Y))
              return re.get(Y);
            const se = Ie();
            re.set(Y, se);
            const le = br(b.nodes[Y]);
            if (le.id = se, le.kind === "boolean" && (le.inputs = le.inputs.map(be)), (le.kind === "mirror" || le.kind === "split" || le.kind === "pattern" || le.kind === "exact-feature") && (le.source = be(le.source)), le.kind === "exact-feature" && Object.assign(le, vo(le, (ge) => re.get(ge))), Lo(le)) {
              let ge = F.get(le.sketchId);
              if (!ge) {
                ge = Ie(), F.set(le.sketchId, ge);
                const we = structuredClone(b.sketches[le.sketchId]);
                we.id = ge, we.profile.id = Ie(), delete we.artworkSourceId, delete we.artworkProfile, b.sketches[ge] = we;
              }
              le.sketchId = ge;
            }
            return b.nodes[se] = le, se;
          }, xe = be(ie), G = b.nodes[xe];
          G.name = pt(G.name.replace(/(?: copy| Kopie)(?: \d+)?$/, "") + p(" copy"), new Set(b.roots.map((Y) => b.nodes[Y].name))), G.transform.position[0] += 10, b.roots.push(xe), $.push(xe);
          for (const [Y, se] of re)
            W.set(Y, se);
          b.parametric && b.parametric.bindings.push(...M.filter((Y) => re.has(Y.nodeId)).map((Y) => ({ ...Y, nodeId: re.get(Y.nodeId), expression: Y.nodeId === ie && Y.property === "positionX" ? rc(Y.expression, b.parametric, 10) : Y.expression })));
        }
        if (Ei(b, b, W), b.version >= 8 && b.tracers) {
          const ie = b.tracers.slice();
          b.tracers.push(...ie.filter((re) => W.has(re.bodyId)).map((re) => ({ ...structuredClone(re), id: Ie(), bodyId: W.get(re.bodyId) })));
        }
        return b.joints && b.joints.push(...Vi(b.joints.filter((ie) => w.includes(ie.bodyA) && w.includes(ie.bodyB)), W, b.joints)), $;
      });
    },
    remove(d = s, b = "Delete") {
      S(b, (w) => {
        if (!d.some((M) => w.roots.includes(M)))
          throw new Error(p("Select a top-level body"));
        return w.roots = w.roots.filter((M) => !d.includes(M)), w.joints && (w.joints = nr(w.joints.filter((M) => w.roots.includes(M.bodyA) && w.roots.includes(M.bodyB)))), rr(w), [];
      });
    },
    setInitialVelocity(d, b, w) {
      S("Set initial velocity", (M) => {
        if (on(M), !M.roots.includes(d))
          throw new Error(p("Select a top-level body"));
        M.nodes[d].physics = { ...M.nodes[d].physics ?? Fn(), initialVelocityMmS: [...b], initialAngularVelocityDps: [...w] };
      });
    },
    setSimulation(d) {
      S("Configure simulation", (b) => {
        on(b), b.simulation = structuredClone(d);
      });
    },
    applyPhysicsMaterial(d, b = s) {
      S("Change physics material", (w) => {
        if (!b.length)
          throw new Error(p("Select a top-level body"));
        for (const M of b) {
          if (!w.roots.includes(M) || w.nodes[M].reference || w.nodes[M].role === "hole")
            throw new Error(p("Select a top-level body"));
          w.nodes[M].physics = nc(w.nodes[M].physics ?? Fn(), d);
        }
      });
    },
    addJoint(d, b, w, M, $, F = {}) {
      let W = "";
      return S("Add connector", (ie) => {
        on(ie);
        const re = hs(ie, d, b, w, M, $, F);
        ["hinge", "slider"].includes(d) && (re.control = { port: Si(ie.joints ?? []) }), W = re.id, (ie.joints ?? (ie.joints = [])).push(re);
      }), W;
    },
    moveJoint(d, b, w) {
      S("Move connector", (M) => {
        const $ = M.joints?.find((W) => W.id === d);
        if (!$)
          throw new Error(p("Unknown connector"));
        const F = hs(M, $.kind, $.bodyA, $.bodyB, b, w);
        for (const W of ["anchorA", "anchorB", "axisA", "axisB"])
          $[W] = F[W];
      });
    },
    updateJoint(d, b) {
      S("Edit connector", (w) => {
        const M = w.joints?.find(($) => $.id === d);
        if (!M)
          throw new Error(p("Unknown connector"));
        Object.assign(M, structuredClone(b));
      });
    },
    removeJoint(d) {
      S("Remove connector", (b) => {
        b.joints && (b.joints = nr(b.joints.filter((w) => w.id !== d)));
      });
    },
    /** Couple two hinges as meshing gears: ω(second) = ratio · ω(first), relative to each hinge frame. */
    meshGears(d, b, w) {
      S("Mesh gears", (M) => {
        const $ = M.joints?.find((W) => W.id === d), F = M.joints?.find((W) => W.id === b);
        if ($?.kind !== "hinge" || F?.kind !== "hinge" || $ === F)
          throw new Error(p("Choose two different hinge connectors"));
        if (!Number.isFinite(w) || Math.abs(w) < 1e-3 || Math.abs(w) > 1e3)
          throw new Error(p("Gear ratio must be between 0.001 and 1000 in magnitude"));
        on(M), delete F.gearMesh, $.gearMesh = { joint: F.id, ratio: w };
      });
    },
    unmeshGears(d) {
      S("Unmesh gears", (b) => {
        const w = b.joints?.find((M) => M.id === d);
        if (!w?.gearMesh)
          throw new Error(p("This connector has no gear mesh"));
        delete w.gearMesh;
      });
    },
    addTracer(d, b, w = "#ef8354") {
      let M = "";
      return S("Add motion tracer", ($) => {
        on($), M = Ie(), ($.tracers ?? ($.tracers = [])).push({ id: M, bodyId: d, point: [...b], color: w });
      }), M;
    },
    removeTracer(d) {
      S("Remove motion tracer", (b) => {
        b.version >= 8 && (b.tracers = b.tracers?.filter((w) => w.id !== d));
      });
    },
    setMotorPort(d, b) {
      S("Configure motor port", (w) => {
        const M = w.joints?.find(($) => $.id === d);
        if (!M || !["hinge", "slider"].includes(M.kind))
          throw new Error(p("Unknown hinge joint"));
        b === null ? delete M.control : M.control = { port: b };
      });
    },
    detachJoints(d = s) {
      S("Detach joints", (b) => {
        b.joints && (b.joints = nr(b.joints.filter((w) => !d.includes(w.bodyA) && !d.includes(w.bodyB))));
      });
    },
    undo() {
      const d = y.pop();
      if (!d)
        return;
      const b = c;
      x.push(z()), { document: i, selection: s, label: c } = d, a++, A({ version: 1, kind: "undo" }, `Undo: ${b}`), q();
    },
    redo() {
      const d = x.pop();
      d && (y.push(z()), { document: i, selection: s, label: c } = d, a++, A({ version: 1, kind: "redo" }, `Redo: ${c}`), q());
    },
    /** Takes another state of this project (from a connected agent) as one Undo step. */
    replaceDocument(d, b) {
      const w = Zt(d);
      if (w.id !== i.id)
        throw new Error(p("The change belongs to another project."));
      S(b, (M) => {
        const $ = M;
        for (const F of Object.keys($))
          delete $[F];
        return Object.assign($, structuredClone(w)), s.filter((F) => w.roots.includes(F));
      });
    },
    load(d) {
      i = tr(typeof d == "string" ? za(d) : Zt(d)), l = !1, s = [], y.length = 0, x.length = 0, c = "Opened", a++, q();
    },
    serialize() {
      return xi(i);
    },
    dispose() {
      h = !0, v.clear(), m.clear(), y.length = 0, x.length = 0;
    }
  };
  return Q;
}
const hl = { stl: "sidecar", "3mf": "embedded", obj: "comments", step: "comments", ldraw: "comments", dxf: "comments" }, So = (e, t) => e.roots.includes(t) && !e.nodes[t].reference && e.nodes[t].role !== "hole", Ki = (e) => typeof e == "string" && !!e.trim() && e.length <= 4096 && !/[\u0000-\u001f]/.test(e);
function Xi(e, t, n) {
  const o = Zt(e), r = (n?.length ? n : o.roots).filter((y) => So(o, y)), i = [], s = /* @__PURE__ */ new Set(), a = /* @__PURE__ */ new Set();
  if (o.version >= 5) {
    const y = (x) => {
      if (s.has(x))
        return;
      s.add(x);
      const v = o.nodes[x], m = [...v.provenance ?? []];
      i.push({ id: x, provenanceIds: m }), m.forEach((L) => a.add(L)), bi(v).forEach(y);
    };
    r.forEach(y);
  }
  const c = (o.version >= 5 ? o.provenance?.records ?? [] : []).filter((y) => a.has(y.id)), l = c.length > 0, h = hl[t];
  return { format: t, rootIds: r, attributed: l, records: c, nodes: i, carrier: h, terms: Pi(c), notesRequired: l && (h === "sidecar" || h === "embedded") };
}
function pl(e, t, n = {}) {
  const o = Xi(e, t, n.rootIds);
  if (o.terms.nonCommercial.length && !n.nonCommercial)
    throw new Pr(o.terms.nonCommercial, "export");
  if (o.notesRequired && !Ki(n.modificationNotes))
    throw new Error(p("Describe changes since insertion accurately (modificationNotes), including when unchanged."));
  return o;
}
const On = { value: -1 / 0, exact: !0 }, Ar = { value: 1 / 0, exact: !1 }, cr = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], zo = (e) => 1e-9 * (1 + Math.abs(e)), _s = /* @__PURE__ */ new WeakMap();
function ml(e) {
  let t = _s.get(e);
  return t || (t = Ic(e), _s.set(e, t)), t;
}
function Eo(e) {
  if (!e.length)
    return On;
  const t = Math.max(...e.map((n) => n.value));
  return { value: t, exact: t === -1 / 0 || e.some((n) => n.exact && n.value >= t - zo(t)) };
}
function Gi(e) {
  const [t, ...n] = e;
  return !t || t.value === -1 / 0 ? On : { value: t.value, exact: t.exact && n.every((o) => o.value < t.value - zo(t.value)) };
}
const Hi = (e) => ({ value: e.reduce((t, n) => t + n.value, 0), exact: e.every((t) => t.exact) }), Qi = (e) => e.length === 1 ? e[0] : { value: Math.min(...e.map((t) => t.value)), exact: !1 };
function gl(e) {
  const t = e * Math.PI / 180;
  return [Math.cos(t), -Math.sin(t), Math.sin(t), Math.cos(t)];
}
function Fs(e, t) {
  const n = Math.hypot(...e), [o, r, i] = e.map((h) => h / n), s = t * Math.PI / 180, a = Math.cos(s), c = Math.sin(s), l = 1 - a;
  return [l * o * o + a, l * o * r - c * i, l * o * i + c * r, l * o * r + c * i, l * r * r + a, l * r * i - c * o, l * o * i - c * r, l * r * i + c * o, l * i * i + a];
}
const to = (e, t) => [e[0] * t[0] + e[3] * t[1] + e[6] * t[2], e[1] * t[0] + e[4] * t[1] + e[7] * t[2], e[2] * t[0] + e[5] * t[1] + e[8] * t[2]];
function Ct(e, t) {
  const [n, o] = t;
  switch (e.kind) {
    case "empty":
      return On;
    case "polygon": {
      let r = -1 / 0;
      for (const i of e.contours)
        for (const s of i)
          r = Math.max(r, s[0] * n + s[1] * o);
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
      const [r, i, s, a] = gl(e.angle);
      return Ct(e.profile, [r * n + s * o, i * n + a * o]);
    }
    case "affine": {
      const r = e.matrix, i = Ct(e.profile, [r[0] * n + r[3] * o, r[1] * n + r[4] * o]);
      return { value: i.value + n * r[2] + o * r[5], exact: i.exact };
    }
    case "offset": {
      const r = Ct(e.profile, t);
      return e.distance >= 0 && e.round ? { value: r.value + e.distance * Math.hypot(n, o), exact: r.exact } : e.distance <= 0 ? { value: r.value, exact: e.distance === 0 && r.exact } : Ar;
    }
    case "union":
    case "hull":
      return Eo(e.profiles.map((r) => Ct(r, t)));
    case "subtract":
      return Gi(e.profiles.map((r) => Ct(r, t)));
    case "intersect":
      return Qi(e.profiles.map((r) => Ct(r, t)));
    case "minkowski":
      return Hi(e.profiles.map((r) => Ct(r, t)));
    default:
      return Ar;
  }
}
function vt(e, t) {
  const [n, o, r] = t, i = Math.hypot(n, o);
  switch (e.kind) {
    case "empty":
      return On;
    case "box":
      return { value: Math.abs(n) * e.size[0] / 2 + Math.abs(o) * e.size[1] / 2 + Math.abs(r) * e.size[2] / 2, exact: !0 };
    case "cylinder":
      return { value: e.radius * i + Math.abs(r) * e.height / 2, exact: !0 };
    case "frustum":
      return { value: Math.max(e.bottom * i - r * e.height / 2, e.top * i + r * e.height / 2), exact: !0 };
    case "sphere":
      return { value: e.radius * Math.hypot(n, o, r), exact: !0 };
    case "polyhedron": {
      if (e.smooth)
        return { value: Cc(ml(e.smooth), t), exact: !0 };
      let s = -1 / 0;
      for (const a of e.points)
        s = Math.max(s, cr(a, t));
      return { value: s, exact: !0 };
    }
    case "extrude": {
      let s = -1 / 0;
      for (const a of e.points)
        s = Math.max(s, a[0] * n + a[1] * o);
      return { value: s + Math.max(0, r * e.height), exact: !0 };
    }
    case "profile-extrude": {
      if (e.twist !== 0 || e.scaleTop[0] !== 1 || e.scaleTop[1] !== 1)
        return Ar;
      const s = Ct(e.profile, [n, o]);
      return { value: s.value + Math.max(0, r * e.height), exact: s.exact };
    }
    case "revolve": {
      if (e.angle === 0)
        return On;
      const s = Math.min(Math.abs(e.angle), 360) * Math.PI / 180, [a, c] = e.angle > 0 ? [0, s] : [-s, 0], l = (A) => n * Math.cos(A) + o * Math.sin(A), h = Math.atan2(o, n), y = (A) => s >= 2 * Math.PI - 1e-12 || [A - 2 * Math.PI, A, A + 2 * Math.PI].some((N) => N >= a && N <= c), x = y(h) ? i : Math.max(l(a), l(c)), v = y(h + Math.PI) ? -i : Math.min(l(a), l(c)), m = Eo([Ct(e.profile, [x, r]), Ct(e.profile, [v, r])]), L = Ct(e.profile, [-1, 0]);
      return { value: m.value, exact: m.exact && L.exact && L.value <= zo(0) };
    }
    case "move": {
      const s = vt(e.shape, t);
      return { value: s.value + cr(t, e.vector), exact: s.exact };
    }
    case "scale":
      return vt(e.shape, [n * e.vector[0], o * e.vector[1], r * e.vector[2]]);
    case "rotate": {
      let s = t;
      for (const [a, c] of [[[0, 0, 1], e.vector[2]], [[0, 1, 0], e.vector[1]], [[1, 0, 0], e.vector[0]]])
        c && (s = to(Fs(a, c), s));
      return vt(e.shape, s);
    }
    case "axisRotate":
      return vt(e.shape, to(Fs(e.vector, e.angle), t));
    case "mirror": {
      const s = Math.hypot(...e.vector);
      if (s < 1e-12)
        return vt(e.shape, t);
      const a = e.vector.map((l) => l / s), c = 2 * cr(a, t);
      return vt(e.shape, [n - c * a[0], o - c * a[1], r - c * a[2]]);
    }
    case "affine": {
      const s = e.matrix, a = vt(e.shape, to([s[0], s[1], s[2], s[4], s[5], s[6], s[8], s[9], s[10]], t));
      return { value: a.value + n * s[3] + o * s[7] + r * s[11], exact: a.exact };
    }
    case "repeat": {
      if (e.count < 1)
        return On;
      const s = vt(e.shape, t);
      return { value: s.value + Math.max(0, (e.count - 1) * cr(t, e.step)), exact: s.exact };
    }
    case "union":
    case "hull":
      return Eo(e.shapes.map((s) => vt(s, t)));
    case "subtract":
      return Gi(e.shapes.map((s) => vt(s, t)));
    case "intersect":
      return Qi(e.shapes.map((s) => vt(s, t)));
    case "minkowski":
      return Hi(e.shapes.map((s) => vt(s, t)));
    default:
      return Ar;
  }
}
function Bs(e) {
  const t = [], n = [], o = { min: [], max: [] };
  for (let r = 0; r < 3; r++) {
    const i = [0, 0, 0];
    i[r] = 1;
    const s = vt(e, i);
    i[r] = -1;
    const a = vt(e, i);
    n.push(s.exact && Number.isFinite(s.value) ? s.value : void 0), t.push(a.exact && Number.isFinite(a.value) ? -a.value : void 0), o.max.push(s.value), o.min.push(-a.value);
  }
  return { min: t, max: n, limit: o };
}
async function ea(e, t) {
  const n = Zt(e);
  if (n.version < 5)
    throw new Error("No recorded library provenance for selected geometry; legacy fields are opaque.");
  if (!["stl", "3mf"].includes(t.format) || typeof t.filename != "string" || !t.filename.trim() || t.filename.length > 240 || /[\u0000-\u001f\u007f/\\]/.test(t.filename) || !(t.format === "stl" ? /\.stl$/i : /\.model$/i).test(t.filename))
    throw new Error("Attribution requires an STL or 3MF model part filename without a path.");
  if (!(t.bytes instanceof Uint8Array) || !t.bytes.byteLength)
    throw new Error("Attribution requires nonempty export bytes.");
  if (!Ki(t.modificationNotes))
    throw new Error("Explicit export modification notes are required.");
  const o = [...t.rootIds ?? n.roots.filter((m) => So(n, m))];
  if (!o.length || new Set(o).size !== o.length || o.some((m) => !So(n, m)))
    throw new Error("Attribution requires distinct printable document roots.");
  const r = Xi(n, t.format, o), i = [...r.records], s = r.nodes.map(({ id: m, provenanceIds: L }) => ({ id: m, provenanceIds: [...L] }));
  if (!i.length)
    throw new Error("No recorded library provenance for selected geometry.");
  const a = t.bytes.slice(), { filename: c, format: l } = t, h = t.modificationNotes, y = new TextEncoder().encode(xi(n)), [x, v] = await Promise.all([Nn(a), Nn(y)]);
  return {
    format: "brickwright-model-attribution",
    version: 1,
    scope: "recorded-library-provenance",
    geometryBinding: "caller-supplied-export",
    output: { filename: c, format: l, sha256: x, bytes: a.byteLength, units: "mm", modificationNotes: h },
    project: { id: n.id, title: n.title, sha256: v, hashEncoding: "utf8-serializeDocument" },
    rootIds: o,
    nodes: s,
    records: i,
    ...r.terms.nonCommercial.length ? { nonCommercialUseConfirmed: !0 } : {}
  };
}
function yl(e) {
  const t = [
    `Credits and licences for: ${e.project.title}`,
    "",
    `This model contains ${e.records.length} recorded source${e.records.length === 1 ? "" : "s"}. Keep these credits with the model when you share it.`,
    `Changes before this export: ${e.output.modificationNotes}`,
    ""
  ], n = Pi(e.records);
  n.nonCommercial.length && t.push(`Non-commercial use only: ${n.nonCommercial.join(", ")}. Exported after the user confirmed non-commercial use.`, "");
  for (const { asset: o, selectedFile: r, modificationNotes: i } of e.records)
    t.push(`${o.title} (version ${o.version})`, `  Author: ${o.author}`, `  Licence: ${o.licence.spdx}`, `  Attribution: ${o.licence.attribution}`, `  Source: ${o.sourceUrl}`, `  File: ${r.url ?? r.path} (SHA-256 ${r.sha256})`, `  Changes when inserted: ${i}`, "");
  return t.join(`
`);
}
class zs {
  constructor(t, n) {
    Pe(this, "source");
    Pe(this, "color");
    this.source = t, this.color = n;
  }
}
class Nt {
  constructor(t, n) {
    Pe(this, "points");
    Pe(this, "source");
    this.points = t, this.source = n ?? `polygon2d([${t.map((o) => "[" + o.join(", ") + "]").join(", ")}])`;
  }
}
class lr {
  constructor(t) {
    Pe(this, "points");
    this.points = t;
  }
}
let ln = class {
  constructor(t, n) {
    Pe(this, "node");
    Pe(this, "scope");
    this.node = t, this.scope = n;
  }
}, Yt = class {
  constructor(t, n) {
    Pe(this, "path");
    Pe(this, "receiver");
    this.path = t, this.receiver = n;
  }
}, bl = class {
  constructor(t) {
    Pe(this, "value");
    this.value = t;
  }
}, ur = class {
  constructor(t) {
    Pe(this, "parent");
    Pe(this, "values", /* @__PURE__ */ new Map());
    Pe(this, "constants", /* @__PURE__ */ new Set());
    this.parent = t;
  }
  find(t) {
    return this.values.has(t) ? this : this.parent?.find(t);
  }
};
const no = Object.freeze({ steps: 2e4, loopIterations: 64, arrayItems: 256, callDepth: 32, astDepth: 128, astNodes: 8192 });
function wl(e, t = {}, n = {}) {
  if (typeof e != "string")
    throw new jn(p("Expected source text"), 0, "");
  let o = 0, r = 0, i = 0, s = !1, a = !1;
  const c = (O, T, U = "invalid-source") => {
    throw new jn(O, T?.start ?? i, e, U);
  }, l = (O, T) => c(p`Unsupported JSCAD feature “${O}”`, T, "unsupported-feature"), h = (O) => {
    i = O.start, ++o > no.steps && c(p("JSCAD evaluation budget exceeded"), O, "resource-limit");
  };
  new TextEncoder().encode(e).length > gr.sourceBytes && c(p("Source exceeds 32 KiB"));
  let y;
  try {
    y = Oi(e, { ecmaVersion: 2022, sourceType: "module" });
  } catch (O) {
    return O instanceof RangeError && c(p("JSCAD syntax nesting limit exceeded"), void 0, "resource-limit"), c(p("Invalid JavaScript syntax"), { start: O.pos ?? 0 });
  }
  const x = [{ node: y, depth: 0 }];
  let v = 0;
  for (; x.length; ) {
    const O = x.pop();
    (++v > 8192 || O.depth > 128) && c(p("JSCAD syntax tree limit exceeded"), O.node, "resource-limit");
    for (const T of Object.values(O.node))
      for (const U of Array.isArray(T) ? T : [T])
        U && typeof U == "object" && typeof U.type == "string" && x.push({ node: U, depth: O.depth + 1 });
  }
  const m = (O) => (["__proto__", "prototype", "constructor"].includes(O) && l(O), O), L = () => /* @__PURE__ */ Object.create(null), A = (O) => typeof O == "object" && O !== null && Object.getPrototypeOf(O) === null, N = (O) => ((typeof O != "number" || !Number.isFinite(O) || Math.abs(O) > 1e9) && c(p("Expected a finite JSCAD number")), O), q = (O) => ((!Array.isArray(O) || O.length > no.arrayItems) && c(p("Expected a bounded JSCAD array")), O), z = (O, T = 3) => {
    const U = q(O);
    return U.length !== T && c(p`Expected a JSCAD vector with ${T} components`), U.map(N);
  }, S = (O) => (O.length > no.arrayItems && c(p("JSCAD array limit exceeded"), void 0, "resource-limit"), O), E = (O, T) => (O.length > gr.sourceBytes && c(p("JSCAD expanded source limit exceeded"), void 0, "resource-limit"), new zs(O, T));
  function V(O) {
    const T = [], U = (fe, P = 0) => {
      if (P > 32 && c(p("JSCAD array nesting limit exceeded"), void 0, "resource-limit"), Array.isArray(fe))
        for (const ne of fe)
          U(ne, P + 1);
      else fe instanceof zs ? T.push(fe) : c(p("Expected JSCAD solid geometry"));
      T.length > 256 && c(p("JSCAD array limit exceeded"), void 0, "resource-limit");
    };
    for (const fe of O)
      U(fe);
    return T;
  }
  const Z = (O) => (O.length > gr.sourceBytes && c(p("JSCAD generated profile exceeds source budget"), void 0, "resource-limit"), new Nt([], O)), H = (O, T) => (T.length || c(p("JSCAD construction returned no solids")), T.length === 1 && O !== "hull" ? T[0] : E(`${O}(${T.map((U) => U.source).join(", ")})`)), R = new ur(), J = L(), ee = L();
  J.exports = ee, R.values.set("module", J), R.values.set("exports", ee), R.values.set("require", new Yt("require")), R.values.set("Math", new Yt("Math")), R.values.set("undefined", void 0);
  function te(O, T) {
    m(T);
    const U = O.find(T);
    return U || c(p`Unknown JSCAD name “${T}”`), U.values.get(T);
  }
  function Q(O, T) {
    if (m(T), O instanceof Yt)
      return O.path === "Math" && T === "PI" ? Math.PI : O.path === "Math" && T === "E" ? Math.E : new Yt(O.path ? `${O.path}.${T}` : T);
    if (Array.isArray(O)) {
      if (T === "length")
        return O.length;
      if (["push", "concat", "map", "slice"].includes(T))
        return new Yt(`array.${T}`, O);
      if (/^\d+$/.test(T))
        return O[Number(T)];
    }
    return A(O) ? O[T] : l(`property ${T}`);
  }
  function d(O, T) {
    const U = O.computed ? $(O.property, T) : O.property.name;
    return typeof U != "string" && typeof U != "number" && l("computed property", O), m(String(U));
  }
  function b(O, T, U, fe = !1) {
    if (O.type === "Identifier") {
      m(O.name), U.values.set(O.name, T), fe && U.constants.add(O.name);
      return;
    }
    if (O.type === "AssignmentPattern") {
      b(O.left, T === void 0 ? $(O.right, U) : T, U, fe);
      return;
    }
    if (O.type === "ObjectPattern") {
      for (const P of O.properties)
        (P.type !== "Property" || P.computed) && l("destructuring", P), b(P.value, Q(T, String(P.key.name ?? P.key.value)), U, fe);
      return;
    }
    if (O.type === "ArrayPattern") {
      const P = q(T);
      O.elements.forEach((ne, ae) => {
        ne && b(ne, P[ae], U, fe);
      });
      return;
    }
    l(O.type, O);
  }
  function w(O, T, U) {
    if (O.type === "Identifier") {
      const fe = U.find(m(O.name));
      fe || c(p`Unknown JSCAD name “${O.name}”`, O), fe.constants.has(O.name) && l("const reassignment", O), fe.values.set(O.name, T);
      return;
    }
    if (O.type === "MemberExpression") {
      const fe = $(O.object, U), P = d(O, U);
      if (A(fe)) {
        fe[P] = T;
        return;
      }
      if (Array.isArray(fe) && /^\d+$/.test(P) && Number(P) < 256) {
        fe[Number(P)] = T;
        return;
      }
    }
    l("assignment target", O);
  }
  function M(O, T, U) {
    if (["===", "=="].includes(O))
      return T === U;
    if (["!==", "!="].includes(O))
      return T !== U;
    const fe = N(T), P = N(U);
    switch (O) {
      case "+":
        return N(fe + P);
      case "-":
        return N(fe - P);
      case "*":
        return N(fe * P);
      case "/":
        return N(fe / P);
      case "%":
        return N(fe % P);
      case "**":
        return N(fe ** P);
      case "<":
        return fe < P;
      case "<=":
        return fe <= P;
      case ">":
        return fe > P;
      case ">=":
        return fe >= P;
    }
    return l(O);
  }
  function $(O, T) {
    switch (h(O), O.type) {
      case "Literal":
        return O.value === null || ["boolean", "string", "number"].includes(typeof O.value) ? (typeof O.value == "number" && N(O.value), typeof O.value == "string" && O.value.length > 1024 && l("long string", O), O.value) : l("literal", O);
      case "Identifier":
        return te(T, O.name);
      case "ArrayExpression": {
        const U = [];
        for (const fe of O.elements)
          fe || l("array holes", O), fe.type === "SpreadElement" ? U.push(...q($(fe.argument, T))) : U.push($(fe, T)), S(U);
        return U;
      }
      case "ObjectExpression": {
        const U = L();
        for (const fe of O.properties) {
          if (fe.type === "SpreadElement") {
            const P = $(fe.argument, T);
            if (!A(P))
              return l("object spread requires a record", fe);
            for (const [ne, ae] of Object.entries(P))
              U[m(ne)] = ae;
            continue;
          }
          (fe.type !== "Property" || fe.kind !== "init" || fe.method || fe.computed) && l("object property", fe), U[m(String(fe.key.name ?? fe.key.value))] = $(fe.value, T);
        }
        return U;
      }
      case "MemberExpression":
        return Q($(O.object, T), d(O, T));
      case "ArrowFunctionExpression":
      case "FunctionExpression":
        return (O.async || O.generator) && l("async/generator", O), new ln(O, T);
      case "CallExpression": {
        const U = $(O.callee, T), fe = [];
        for (const P of O.arguments)
          P.type === "SpreadElement" ? fe.push(...q($(P.argument, T))) : fe.push($(P, T)), S(fe);
        return i = O.start, ie(U, fe);
      }
      case "BinaryExpression":
        return M(O.operator, $(O.left, T), $(O.right, T));
      case "LogicalExpression": {
        const U = $(O.left, T);
        return O.operator === "&&" ? U && $(O.right, T) : O.operator === "||" ? U || $(O.right, T) : U ?? $(O.right, T);
      }
      case "ConditionalExpression":
        return $($(O.test, T) ? O.consequent : O.alternate, T);
      case "UnaryExpression": {
        const U = $(O.argument, T);
        return O.operator === "!" ? !U : O.operator === "-" ? N(-N(U)) : O.operator === "+" ? N(U) : l(O.operator, O);
      }
      case "AssignmentExpression": {
        const U = O.operator === "=" ? $(O.right, T) : M(O.operator.slice(0, -1), $(O.left, T), $(O.right, T));
        return w(O.left, U, T), U;
      }
      case "UpdateExpression": {
        const U = N($(O.argument, T)), fe = U + (O.operator === "++" ? 1 : -1);
        return w(O.argument, fe, T), O.prefix ? fe : U;
      }
      default:
        return l(O.type, O);
    }
  }
  function F(O, T) {
    for (const U of O)
      U.type === "FunctionDeclaration" && ((U.async || U.generator) && l("async/generator", U), T.values.set(m(U.id.name), new ln(U, T)));
    for (const U of O) {
      const fe = W(U, T);
      if (fe)
        return fe;
    }
  }
  function W(O, T) {
    switch (h(O), O.type) {
      case "VariableDeclaration":
        for (const U of O.declarations)
          b(U.id, U.init ? $(U.init, T) : void 0, T, O.kind === "const");
        return;
      case "FunctionDeclaration":
        return;
      case "ExpressionStatement":
        $(O.expression, T);
        return;
      case "ReturnStatement":
        return new bl(O.argument ? $(O.argument, T) : void 0);
      case "BlockStatement":
        return F(O.body, new ur(T));
      case "EmptyStatement":
        return;
      case "IfStatement":
        return $(O.test, T) ? W(O.consequent, T) : O.alternate ? W(O.alternate, T) : void 0;
      case "ForStatement": {
        const U = new ur(T);
        O.init && (O.init.type === "VariableDeclaration" ? W(O.init, U) : $(O.init, U));
        let fe = 0;
        for (; !O.test || $(O.test, U); ) {
          ++fe > 64 && c(p("JSCAD loop limit exceeded"), O, "resource-limit");
          const P = W(O.body, U);
          if (P)
            return P;
          O.update && $(O.update, U);
        }
        return;
      }
      case "ImportDeclaration":
        if (O.source.value !== "@jscad/modeling")
          return l(`import ${O.source.value}`, O);
        for (const U of O.specifiers)
          b(U.local, U.type === "ImportSpecifier" ? Q(new Yt(""), U.imported.name) : new Yt(""), T);
        return;
      case "ExportNamedDeclaration":
        if (O.source)
          return l("re-export", O);
        if (O.declaration) {
          W(O.declaration, T);
          const U = J.exports;
          if (!A(U))
            return l("module exports", O);
          if (O.declaration.type === "VariableDeclaration")
            for (const fe of O.declaration.declarations) {
              if (fe.id.type !== "Identifier")
                return l("export destructuring", fe);
              U[fe.id.name] = te(T, fe.id.name);
            }
          else
            U[O.declaration.id.name] = te(T, O.declaration.id.name);
        } else
          for (const U of O.specifiers) {
            if (!A(J.exports))
              return l("module exports", O);
            J.exports[U.exported.name] = te(T, U.local.name);
          }
        return;
      case "ExportDefaultDeclaration": {
        if (!A(J.exports))
          return l("module exports", O);
        J.exports.main = O.declaration.type === "FunctionDeclaration" ? new ln(O.declaration, T) : $(O.declaration, T);
        return;
      }
      default:
        return l(O.type, O);
    }
  }
  function ie(O, T) {
    ++r > 32 && c(p("JSCAD call depth exceeded"), void 0, "resource-limit");
    try {
      if (O instanceof ln) {
        const P = new ur(O.scope);
        return O.node.id && P.values.set(O.node.id.name, O), O.node.params.forEach((ne, ae) => b(ne, T[ae], P)), O.node.body.type === "BlockStatement" ? F(O.node.body.body, P)?.value : $(O.node.body, P);
      }
      if (!(O instanceof Yt))
        return l("call target");
      let U = O.path;
      if (U === "require")
        return T.length !== 1 || T[0] !== "@jscad/modeling" ? l("require outside @jscad/modeling") : new Yt("");
      if (/^transforms\.(mirror|scale)[XYZ]$/.test(U)) {
        const P = "XYZ".indexOf(U.at(-1));
        if (U.startsWith("transforms.mirror")) {
          const ne = L();
          ne.normal = [0, 0, 0].map((ae, ce) => ce === P ? 1 : 0), T = [ne, ...T], U = "transforms.mirror";
        } else {
          const ne = N(T[0]);
          if (ne <= 0)
            return l("axis scale requires a positive factor");
          T = [[1, 1, 1].map((ae, ce) => ce === P ? ne : 1), ...T.slice(1)], U = "transforms.scale";
        }
      }
      if (U.startsWith("transforms.")) {
        const P = [], ne = (ae, ce = 0) => {
          ce > 32 && c(p("JSCAD array nesting limit exceeded"), void 0, "resource-limit"), Array.isArray(ae) ? ae.forEach((de) => ne(de, ce + 1)) : (P.push(ae), S(P));
        };
        T.slice(1).forEach((ae) => ne(ae)), T = [T[0], ...P];
      }
      if (U.startsWith("Math.")) {
        const ne = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2, sqrt: Math.sqrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, min: Math.min, max: Math.max, pow: Math.pow, hypot: Math.hypot }[U.slice(5)];
        return ne ? N(ne(...T.map(N))) : l(U);
      }
      if (U === "utils.degToRad")
        return N(T[0]) * Math.PI / 180;
      if (U === "utils.radToDeg")
        return N(T[0]) * 180 / Math.PI;
      if (O.receiver) {
        const P = O.receiver;
        switch (U) {
          case "array.push":
            return S([...P, ...T]), P.push(...T), P.length;
          case "array.concat":
            return S(P.concat(...T.map((ne) => Array.isArray(ne) ? ne : [ne])));
          case "array.slice":
            return P.slice(T[0] === void 0 ? 0 : N(T[0]), T[1] === void 0 ? void 0 : N(T[1]));
          case "array.map":
            return S(P.map((ne, ae) => ie(T[0], [ne, ae, P])));
        }
        return l(U);
      }
      if (U.startsWith("maths.vec2.")) {
        const P = U.slice(11);
        if (P === "create")
          return [0, 0];
        const ne = q(T[0]);
        if (ne.length !== 2)
          return l(U);
        let ae;
        if (P === "fromAngleRadians") {
          const ce = N(T[1]);
          ae = [Math.cos(ce), Math.sin(ce)];
        } else if (P === "normal") {
          const ce = z(T[1], 2);
          ae = [-ce[1], ce[0]];
        } else if (P === "scale") {
          const ce = z(T[1], 2), de = N(T[2]);
          ae = ce.map((je) => je * de);
        } else
          return l(U);
        return ne[0] = N(ae[0]), ne[1] = N(ae[1]), ne;
      }
      if (["primitives.rectangle", "primitives.circle", "primitives.ellipse"].includes(U)) {
        const P = T[0] === void 0 ? L() : T[0];
        if (!A(P) || T.length > 1)
          return l(`${U} arguments`);
        const ne = U === "primitives.rectangle", ae = ne ? ["size", "center"] : ["radius", "center", "segments"];
        for (const Ee of Object.keys(P))
          if (!ae.includes(Ee))
            return l(`${U}.${Ee}`);
        const ce = z(P.center ?? [0, 0], 2), de = ne ? z(P.size ?? [2, 2], 2) : U === "primitives.circle" ? [N(P.radius ?? 1), N(P.radius ?? 1)] : z(P.radius ?? [1, 1], 2);
        if (de.some((Ee) => Ee <= 0) && c(p("Expected positive JSCAD profile dimensions")), ne) {
          const [Ee, Ve] = de.map((Be) => Be / 2);
          return new Nt([[-Ee, -Ve], [Ee, -Ve], [Ee, Ve], [-Ee, Ve]].map((Be) => Be.map((He, et) => N(He + ce[et]))));
        }
        const je = N(P.segments ?? 32);
        return (!Number.isInteger(je) || je < 3 || je > 256) && c(p("JSCAD profile segments must be an integer from 3 to 256")), new Nt(Array.from({ length: je }, (Ee, Ve) => {
          const Be = 2 * Math.PI * Ve / je;
          return [N(ce[0] + de[0] * Math.cos(Be)), N(ce[1] + de[1] * Math.sin(Be))];
        }));
      }
      if (U.startsWith("transforms.") && T.slice(1).some((P) => P instanceof Nt)) {
        const P = T.slice(1);
        if (!P.length || !P.every((Ee) => Ee instanceof Nt))
          return l(`${U} mixed profiles/solids`);
        if (U === "transforms.transform") {
          const Ee = q(T[0]).map(N);
          if (Ee.length !== 16 || [Ee[2], Ee[6], Ee[14]].some((Be) => Be !== 0) || Ee[3] !== 0 || Ee[7] !== 0 || Ee[11] !== 0 || Ee[15] !== 1)
            return l("profile affine matrix");
          const Ve = P.map((Be) => Z(`affine2d(${[Ee[0], Ee[4], Ee[12], Ee[1], Ee[5], Ee[13]].join(",")}, ${Be.source})`));
          return Ve.length === 1 ? Ve[0] : Ve;
        }
        if (U === "transforms.mirror") {
          const Ee = T[0];
          if (!A(Ee) || Object.keys(Ee).some((Mn) => !["normal", "origin"].includes(Mn)))
            return l(U + " options");
          const Ve = z(Ee.normal ?? [0, 0, 1]), Be = z(Ee.origin ?? [0, 0, 0]);
          if (Be[2] !== 0 || Ve[2] !== 0 && (Ve[0] !== 0 || Ve[1] !== 0))
            return l("profile mirror outside XY plane");
          if (Ve[2] !== 0)
            return T.length === 2 ? T[1] : T.slice(1);
          const [He, et] = Ve, yt = He * He + et * et;
          yt || c(p("Transform axis must be nonzero"));
          const dt = [1 - 2 * He * He / yt, -2 * He * et / yt, 0, -2 * He * et / yt, 1 - 2 * et * et / yt, 0];
          dt[2] = Be[0] - dt[0] * Be[0] - dt[1] * Be[1], dt[5] = Be[1] - dt[3] * Be[0] - dt[4] * Be[1];
          const an = P.map((Mn) => Z(`affine2d(${dt.join(",")}, ${Mn.source})`));
          return an.length === 1 ? an[0] : an;
        }
        const ne = U.slice(11);
        let ae = [0, 0], ce = [1, 1], de = 0;
        if (ne === "translate") {
          const Ee = q(T[0]);
          Ee.length === 3 && N(Ee[2]) === 0 ? ae = z(Ee.slice(0, 2), 2) : ae = z(Ee, 2);
        } else if (ne === "translateX" || ne === "translateY")
          ae[ne === "translateX" ? 0 : 1] = N(T[0]);
        else if (ne === "scale") {
          const Ee = q(T[0]);
          if (Ee.length > 3)
            return l("scale factor vector");
          if (ce = z([...Ee, ...Array(3 - Ee.length).fill(1)]).slice(0, 2), ce.some((Ve) => Ve === 0))
            return new Nt([]);
        } else if (ne === "rotateZ")
          de = N(T[0]);
        else if (ne === "rotate") {
          const Ee = z(T[0]);
          if (Ee[0] !== 0 || Ee[1] !== 0)
            return l("profile rotation outside XY plane");
          de = Ee[2];
        } else
          return l(U);
        const je = P.map((Ee) => Z(`move2d(${ae.join(", ")}, rotate2d(${de * 180 / Math.PI}, scale2d(${ce.join(", ")}, ${Ee.source})))`));
        return je.length === 1 ? je[0] : je;
      }
      if (U === "geometries.geom3.create")
        return T.length ? l("geom3.create with polygons") : E("empty()");
      if (U === "primitives.polyhedron") {
        const P = T[0];
        if (!A(P) || Object.keys(P).some((de) => !["points", "faces", "orientation"].includes(de)) || T.length !== 1)
          return l("polyhedron options");
        const ne = q(P.points).map((de) => z(de)), ae = q(P.faces).map((de) => q(de).map(N)), ce = P.orientation ?? "outward";
        return ["outward", "inward"].includes(ce) ? E(`polyhedron([${ne.map((de) => "[" + de.join(",") + "]").join(",")}],[${ae.map((de) => "[" + (ce === "inward" ? [...de].reverse() : de).join(",") + "]").join(",")}])`) : l("polyhedron orientation");
      }
      if (U === "primitives.polygon") {
        const P = T[0];
        return !A(P) || Object.keys(P).some((ne) => !["points", "closed"].includes(ne)) || P.closed === !1 ? l("primitives.polygon options") : new Nt(q(P.points).map((ne) => z(ne, 2)));
      }
      if (["maths.mat4.create", "maths.mat4.fromTranslation", "maths.mat4.fromScaling"].includes(U)) {
        const P = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
        if (U === "maths.mat4.create")
          return T.length ? l(U) : P;
        const ne = q(T[0]), ae = z(T[1]);
        if (ne.length !== 16 || T.length !== 2)
          return l(U);
        if (U === "maths.mat4.fromTranslation")
          for (let ce = 0; ce < 3; ce++)
            P[12 + ce] = ae[ce];
        else
          for (let ce = 0; ce < 3; ce++)
            P[ce * 5] = ae[ce];
        return P.forEach((ce, de) => ne[de] = ce), ne;
      }
      if (U === "extrusions.slice.transform") {
        const P = q(T[0]).map(N), ne = T[1];
        return T.length !== 2 || !(ne instanceof lr) || P.length !== 16 || P[3] !== 0 || P[7] !== 0 || P[11] !== 0 || P[15] !== 1 ? l("slice affine matrix") : new lr(ne.points.map((ae) => [0, 1, 2].map((ce) => N(P[ce] * ae[0] + P[4 + ce] * ae[1] + P[8 + ce] * ae[2] + P[12 + ce]))));
      }
      if (U === "extrusions.slice.fromPoints") {
        if (T.length !== 1)
          return l(U);
        const P = q(T[0]).map((ne) => {
          const ae = q(ne);
          return ae.length === 2 ? [...z(ae, 2), 0] : z(ae);
        });
        return P.length < 3 && c(p("Loft needs matching planar XY sections ordered along Z")), new lr(P);
      }
      if (U === "extrusions.extrudeFromSlices") {
        const P = T[0];
        if (!A(P) || T.length !== 2 || Object.keys(P).some((de) => !["numberOfSlices", "callback", "capStart", "capEnd", "close", "repair"].includes(de)) || !(P.callback instanceof ln))
          return l("extrudeFromSlices options/callback");
        if (P.capStart !== void 0 && P.capStart !== !0 || P.capEnd !== void 0 && P.capEnd !== !0 || P.close !== void 0 && P.close !== !1 || P.repair !== void 0 && typeof P.repair != "boolean")
          return l("uncapped or closed slice loft");
        const ne = N(P.numberOfSlices ?? 2);
        (!Number.isInteger(ne) || ne < 2) && c(p("Loft needs matching planar XY sections ordered along Z")), ne > 128 && c(p("Loft exceeds the section or vertex budget"), void 0, "resource-limit");
        const ae = [];
        let ce = 0;
        for (let de = 0; de < ne; de++) {
          const je = ie(P.callback, [de / (ne - 1), de, T[1]]);
          if (je === null) {
            if (de === 0 || de === ne - 1)
              return l("skipped loft end cap");
            continue;
          }
          if (!(je instanceof lr))
            return l("extrudeFromSlices callback must return a slice or null");
          ae.push(je.points), ce += je.points.length, ce > 4096 && c(p("Loft exceeds the section or vertex budget"), void 0, "resource-limit");
        }
        if (ae.length >= 2) {
          const de = ae[0], je = de[0];
          if (de.reduce((Ve, Be, He) => {
            const et = de[(He + 1) % de.length];
            return Ve + (Be[0] - je[0]) * (et[1] - je[1]) - (et[0] - je[0]) * (Be[1] - je[1]);
          }, 0) * (ae.at(-1)[0][2] - je[2]) < 0)
            return l("inside-out slice loft");
        }
        return E(`loft([${ae.map((de) => "[" + de.map((je) => "[" + je.join(",") + "]").join(",") + "]").join(",")}])`);
      }
      if (U === "extrusions.extrudeLinear") {
        const P = T[0], ne = T[1];
        return !A(P) || !(ne instanceof Nt) || Object.keys(P).some((ae) => !["height", "twistAngle", "twistSteps"].includes(ae)) || T.length !== 2 ? l("extrusions.extrudeLinear options/profile") : (N(P.twistAngle ?? 0) !== 0 && (a = !0), E(`extrudeProfile(${N(P.height ?? 1)}, ${ne.source}, ${N(P.twistAngle ?? 0) * 180 / Math.PI}, ${N(P.twistSteps ?? 1)})`));
      }
      if (U === "extrusions.extrudeRotate") {
        const P = T[0], ne = T[1];
        if (!A(P) || !(ne instanceof Nt) || Object.keys(P).some((de) => !["angle", "startAngle", "segments", "overflow"].includes(de)) || T.length !== 2 || P.overflow !== void 0 && P.overflow !== "cap")
          return l("extrusions.extrudeRotate options/profile");
        a = !0;
        const ae = N(P.angle ?? 2 * Math.PI), ce = N(P.startAngle ?? 0);
        return ae <= 0 || ae > 2 * Math.PI || ce < 0 || ce + ae > 2 * Math.PI + 1e-10 ? l("extrudeRotate angle interval") : E(`rotate([0,0,${ce * 180 / Math.PI}], revolve(${ne.source}, ${ae * 180 / Math.PI}, ${N(P.segments ?? 12)}))`);
      }
      if (U === "geometries.geom2.create")
        return T.length ? l("geom2.create with sides") : Z("union2d()");
      if (["hulls.hull", "hulls.hullChain", "booleans.union", "booleans.subtract", "booleans.intersect"].includes(U)) {
        const P = [], ne = (ae) => {
          Array.isArray(ae) ? ae.forEach(ne) : P.push(ae);
        };
        if (T.forEach(ne), P.some((ae) => ae instanceof Nt)) {
          if (!P.every((de) => de instanceof Nt))
            return l("mixed 2D profiles and 3D solids");
          const ae = P, ce = U === "hulls.hull" ? "hull2d" : U === "booleans.subtract" ? "subtract2d" : U === "booleans.intersect" ? "intersect2d" : "union2d";
          return U === "hulls.hullChain" ? ae.length < 2 ? l("hullChain needs two profiles") : Z(`union2d(${ae.slice(1).map((de, je) => `hull2d(${ae[je].source},${de.source})`).join(",")})`) : Z(`${ce}(${ae.map((de) => de.source).join(",")})`);
        }
        if (U === "hulls.hullChain") {
          const ae = V(T);
          return ae.length < 2 ? l("hullChain needs two solids") : H("union", ae.slice(1).map((ce, de) => H("hull", [ae[de], ce])));
        }
      }
      if (U === "hulls.hull")
        return H("hull", V(T));
      const fe = { "booleans.union": "union", "booleans.subtract": "subtract", "booleans.intersect": "intersect" };
      if (fe[U])
        return H(fe[U], V(T));
      if (U === "colors.colorize") {
        s = !0;
        const P = z(T[0], Array.isArray(T[0]) ? T[0].length : 3);
        if (P.length < 3 || P.length > 4 || P.some((ce) => ce < 0 || ce > 1) || P.length === 4 && P[3] !== 1)
          return l("colorize alpha/color");
        const ne = "#" + P.slice(0, 3).map((ce) => Math.round(ce * 255).toString(16).padStart(2, "0")).join(""), ae = V(T.slice(1)).map((ce) => E(ce.source, ne));
        return ae.length === 1 ? ae[0] : ae;
      }
      if (U === "primitives.torus") {
        const P = T[0] === void 0 ? L() : T[0];
        if (!A(P) || T.length > 1 || Object.keys(P).some((ce) => !["innerRadius", "outerRadius", "innerSegments", "outerSegments", "innerRotation", "outerRotation", "startAngle"].includes(ce)))
          return l("torus options");
        const ne = N(P.outerRotation ?? 2 * Math.PI), ae = N(P.startAngle ?? 0);
        return ne <= 0 || ne > 2 * Math.PI || ae < 0 || ae >= 2 * Math.PI ? l("torus angle interval") : E(`torus(${N(P.outerRadius ?? 4)},${N(P.innerRadius ?? 1)},${N(P.innerSegments ?? 32)},${N(P.outerSegments ?? 32)},${N(P.innerRotation ?? 0) * 180 / Math.PI},${ne * 180 / Math.PI},${ae * 180 / Math.PI})`);
      }
      if (U === "primitives.ellipsoid" || U === "primitives.roundedCylinder") {
        const P = T[0] === void 0 ? L() : T[0], ne = U === "primitives.ellipsoid";
        if (!A(P) || T.length > 1 || Object.keys(P).some((ce) => !(ne ? ["radius", "center", "segments"] : ["radius", "height", "roundRadius", "center", "segments"]).includes(ce)))
          return l(U + " options");
        let ae = ne ? `ellipsoid(${z(P.radius ?? [1, 1, 1]).join(",")},${N(P.segments ?? 32)})` : `roundedCylinder(${N(P.radius ?? 1)},${N(P.height ?? 2)},${N(P.roundRadius ?? 0.2)},${N(P.segments ?? 32)})`;
        return !ne && P.roundRadius === 0 && (ae = `cylinder(${N(P.radius ?? 1)},${N(P.height ?? 2)},32)`), P.center !== void 0 && (ae = `move([${z(P.center).join(",")}],${ae})`), E(ae);
      }
      if (U.startsWith("primitives.")) {
        const P = T[0] === void 0 ? L() : T[0];
        if (!A(P) || T.length > 1)
          return l(`${U} arguments`);
        const ne = U.slice(11), ae = ne === "cuboid" ? ["size", "center"] : ne === "cube" ? ["size", "center"] : ne === "cylinder" ? ["radius", "height", "segments", "center"] : ne === "sphere" ? ["radius", "segments", "center"] : ne === "cylinderElliptic" ? ["startRadius", "endRadius", "height", "segments", "center", "startAngle", "endAngle"] : [];
        if (!ae.length)
          return l(U);
        for (const je of Object.keys(P))
          if (!ae.includes(je))
            return l(`${U}.${je}`);
        const ce = N(P.segments ?? 32);
        let de;
        if (ne === "cube") {
          const je = N(P.size ?? 2);
          de = `box(${je}, ${je}, ${je})`;
        } else if (ne === "cuboid")
          de = `box(${z(P.size ?? [2, 2, 2]).join(", ")})`;
        else if (ne === "cylinderElliptic") {
          const je = z(P.startRadius ?? [1, 1], 2), Ee = z(P.endRadius ?? [1, 1], 2), Ve = P.startAngle !== void 0 || P.endAngle !== void 0;
          if ([je, Ee].some((Be) => Be.some((He) => He === 0) && Be.some((He) => He > 0)))
            return l("cylinderElliptic line end");
          if (Ve || je[0] !== je[1] || Ee[0] !== Ee[1]) {
            if (!Number.isInteger(ce))
              return l("fractional elliptic tessellation");
            const Be = N(P.startAngle ?? 0), He = N(P.endAngle ?? 2 * Math.PI);
            if (Be < 0 || He < 0)
              return l(p("Negative elliptical angles are not supported"));
            const et = 2 * Math.PI;
            let yt = He % et - Be % et;
            yt <= 0 && (yt += et);
            const dt = Math.floor(ce * yt / et);
            if (dt < 1)
              return l(p("Elliptical sector needs at least one angular segment"));
            de = `ellipticFrustum(${je.join(",")},${Ee.join(",")},${N(P.height ?? 2)},${ce}${Ve ? `,${Be * 180 / Math.PI},${(yt === et ? Be : He) * 180 / Math.PI},${dt}` : ""})`;
          } else
            de = `frustum(${je[0]},${Ee[0]},${N(P.height ?? 2)},${ce})`;
        } else ne === "cylinder" ? de = `cylinder(${N(P.radius ?? 1)}, ${N(P.height ?? 2)}, ${ce})` : de = `sphere(${N(P.radius ?? 1)}, ${ce})`;
        return P.center !== void 0 && (de = `move([${z(P.center).join(", ")}], ${de})`), E(de);
      }
      if (U === "transforms.transform") {
        const P = q(T[0]).map(N);
        if (P.length !== 16 || P[3] !== 0 || P[7] !== 0 || P[11] !== 0 || P[15] !== 1)
          return l("affine matrix");
        const ne = [P[0], P[4], P[8], P[12], P[1], P[5], P[9], P[13], P[2], P[6], P[10], P[14]], ae = V(T.slice(1)).map((ce) => E(`affine([${ne.join(",")}],${ce.source})`, ce.color));
        return ae.length === 1 ? ae[0] : ae;
      }
      if (U === "transforms.mirror") {
        const P = T[0];
        if (!A(P) || Object.keys(P).some((de) => !["normal", "origin"].includes(de)))
          return l(U + " options");
        const ne = z(P.normal ?? [0, 0, 1]), ae = z(P.origin ?? [0, 0, 0]), ce = V(T.slice(1)).map((de) => E(`move([${ae.join(",")}],mirror([${ne.join(",")}],move([${ae.map((je) => -je).join(",")}],${de.source})))`, de.color));
        return ce.length === 1 ? ce[0] : ce;
      }
      if (U.startsWith("transforms.")) {
        const P = U.slice(11), ne = P.startsWith("translate") ? "move" : P.startsWith("rotate") ? "rotate" : P === "scale" ? "scale" : void 0;
        if (!ne)
          return l(U);
        let ae;
        if (P === "scale") {
          const de = q(T[0]);
          if (de.length > 3)
            return l("scale factor vector");
          ae = z([...de, ...Array(3 - de.length).fill(1)]);
        } else if (["translate", "rotate"].includes(P))
          ae = z(T[0]);
        else if (/^(translate|rotate)[XYZ]$/.test(P))
          ae = [0, 0, 0], ae["XYZ".indexOf(P.at(-1))] = N(T[0]);
        else
          return l(U);
        ne === "rotate" && (ae = ae.map((de) => de * 180 / Math.PI));
        const ce = V(T.slice(1)).map((de) => E(`${ne}([${ae.join(", ")}], ${de.source})`, de.color));
        return ce.length === 1 ? ce[0] : ce;
      }
      return l(U);
    } finally {
      r--;
    }
  }
  F(y.body, R);
  const re = m(n.entryPoint ?? "main"), be = J.exports, xe = be instanceof ln && re === "main" ? be : A(be) ? be[re] : void 0;
  xe instanceof ln || c(p`JSCAD file must export the function “${re}”`);
  const G = L(), Y = {}, se = /* @__PURE__ */ new Map();
  if (A(be) && be.getParameterDefinitions) {
    const O = q(ie(be.getParameterDefinitions, []));
    for (const T of O)
      (!A(T) || typeof T.name != "string") && c(p("Invalid JSCAD parameter definition")), T.type !== "group" && (m(T.name), ["number", "boolean", "string"].includes(typeof T.initial) || c(p("JSCAD parameter needs a scalar initial value")), Object.hasOwn(G, T.name) && c(p("Duplicate JSCAD parameter definition")), se.set(T.name, T), G[T.name] = T.initial, Y[T.name] = T.initial);
  }
  for (const [O, T] of Object.entries(t)) {
    Object.hasOwn(G, O) || c(p`Unknown JSCAD parameter “${O}”`);
    let U = T;
    typeof G[O] == "number" && typeof T == "string" && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(T.trim()) && (U = Number(T)), typeof G[O] == "boolean" && typeof T == "string" && ["true", "false"].includes(T.trim()) && (U = T.trim() === "true"), typeof U != typeof G[O] && c(p`Invalid JSCAD parameter “${O}”`), typeof U == "number" && N(U), G[O] = U, Y[O] = U;
  }
  for (const [O, T] of se) {
    const U = G[O];
    typeof U == "number" && (T.type === "int" && !Number.isInteger(U) || typeof T.min == "number" && U < T.min || typeof T.max == "number" && U > T.max) && c(p`JSCAD parameter “${O}” is outside its declared range`), Array.isArray(T.values) && !T.values.includes(U) && c(p`Invalid JSCAD parameter “${O}”`);
  }
  const le = n.arguments ? [...n.arguments] : [G];
  if (n.arguments) {
    le.length > 64 && c(p("JSCAD argument limit exceeded"));
    for (const O of le)
      typeof O == "number" ? N(O) : (typeof O != "string" && typeof O != "boolean" || typeof O == "string" && O.length > 1024) && c(p("Invalid JSCAD entry argument"));
  }
  const ge = V([ie(xe, le)]);
  ge.length || c(p("JSCAD construction returned no solids"));
  const we = [p("JSCAD conversion is an evaluated snapshot; keep the original source for parametric edits.")];
  a && we.push(p("Curved and twisted extrusion meshes use native tessellation; coarse slice counts can differ from JSCAD.")), ge.length > 1 && we.push(p("Multiple JSCAD outputs are combined into one rigid body in the code editor.")), s && we.push(p("Only whole-output JSCAD colours are retained in conversion metadata; face colours are not converted."));
  const ke = we.map((O, T) => ({ id: T === 0 ? "jscad.parameters.snapshot" : O === p("Curved and twisted extrusion meshes use native tessellation; coarse slice counts can differ from JSCAD.") ? "jscad.extrusion.tessellation" : O === p("Multiple JSCAD outputs are combined into one rigid body in the code editor.") ? "jscad.outputs.combined" : "jscad.appearance.face-colours", message: O })), Ce = (O) => {
    const T = { version: 1, language: "brickwright-cad-script", parameters: {}, source: `// Converted JSCAD snapshot. Units: millimetres; rotations converted to degrees.
${ke.map((U) => "// Import notice: " + JSON.stringify(U)).join(`
`)}
return ${O.source.replace(/,\s*(?=(?:box|cylinder|sphere|move|rotate|scale|union|subtract|intersect)\()/g, `,
  `)};
` };
    try {
      yn(T);
    } catch (U) {
      c(p`Converted JSCAD construction: ${U instanceof jn ? U.detail : U instanceof Error ? U.message : String(U)}`, xe.node);
    }
    return T;
  };
  return { program: Ce(H("union", ge)), outputs: ge.map((O) => ({ program: Ce(O), ...O.color ? { color: O.color } : {} })), warnings: we, notices: ke, parameters: Y, evaluatedSnapshot: !0 };
}
const Vn = 60, xl = /* @__PURE__ */ new Set([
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
function Ml(e) {
  let t = 0;
  const n = () => {
    for (; /\s/.test(e[t] ?? ""); )
      t++;
  };
  function o() {
    n();
    const s = t, a = /^[A-Za-z][A-Za-z0-9_]*/.exec(e.slice(t, t + 64))?.[0];
    if (a && e[t + a.length] === "(") {
      const c = r(a);
      if (n(), t >= e.length || e[t] === "," || e[t] === ")")
        return c;
      t = s;
    }
    for (let c = 0; t < e.length; t++) {
      const l = e[t];
      if (l === '"') {
        for (t++; t < e.length && e[t] !== '"'; t++)
          e[t] === "\\" && t++;
        continue;
      }
      if (l === "(" || l === "[")
        c++;
      else if (l === ")" || l === "]") {
        if (!c)
          break;
        c--;
      } else if (l === "," && !c)
        break;
    }
    return e.slice(s, t).trim();
  }
  function r(s) {
    t += s.length + 1;
    const a = [];
    if (n(), e[t] === ")")
      t++;
    else
      for (; ; ) {
        a.push(o()), n();
        const c = e[t++];
        if (c === ")")
          break;
        if (c !== ",")
          throw new SyntaxError("Unexpected end of a CAD Script call");
      }
    return In(s, a);
  }
  const i = o();
  if (typeof i == "string")
    throw new SyntaxError("Expected a CAD Script call");
  return i;
}
const In = (e, t) => ({ name: e, args: t, text: `${e}(${t.map((n) => typeof n == "string" ? n : n.text).join(", ")})` });
function xr(e) {
  const t = e.args.map((n) => typeof n == "string" ? n : xr(n));
  if (e.name === "union" && t.length > Vn)
    return xr(In("union", Us(t).map((n) => n.length === 1 ? n[0] : In("union", n))));
  if (e.name === "subtract" && t.length > Vn) {
    const [n, ...o] = t;
    return In("subtract", [n, ...Us(o).map((r) => r.length === 1 ? r[0] : xr(In("union", r)))]);
  }
  return In(e.name, t);
}
const Us = (e) => Array.from({ length: Math.ceil(e.length / Vn) }, (t, n) => e.slice(n * Vn, (n + 1) * Vn));
function vl(e) {
  const t = xr(Ml(e)), n = /* @__PURE__ */ new Map(), o = (l) => {
    const h = (n.get(l.text) ?? 0) + 1;
    if (n.set(l.text, h), h === 1)
      for (const y of l.args)
        typeof y != "string" && o(y);
  };
  o(t);
  const r = /* @__PURE__ */ new Map(), i = [], s = gr.statements - 1, a = (l) => {
    const h = r.get(l.text);
    if (h)
      return h;
    const y = `${l.name}(${l.args.map((v) => typeof v == "string" ? v : a(v)).join(", ")})`;
    if (l === t || n.get(l.text) < 2 || !xl.has(l.name) || y.length < 24 || i.length >= s)
      return y;
    const x = `part${r.size + 1}`;
    return r.set(l.text, x), i.push(`let ${x} = ${y};`), x;
  }, c = a(t);
  return [...i, `return ${c};`].join(`
`);
}
const Cr = 24, kt = (e, t) => [e[0] - t[0], e[1] - t[1]], xn = (e) => Math.hypot(e[0], e[1]), Ht = (e) => {
  const t = xn(e);
  return [e[0] / t, e[1] / t];
};
function ta(e, t, n, o) {
  const r = xn(kt(e, n)), i = Math.atan2(e[1] - n[1], e[0] - n[0]), s = Math.max(2, Math.ceil(Cr * Math.abs(o) / Math.PI)), a = kt(t, n), c = Math.sign(o);
  return { points: Array.from({ length: s }, (l, h) => h === s - 1 ? t : [n[0] + r * Math.cos(i + o * (h + 1) / s), n[1] + r * Math.sin(i + o * (h + 1) / s)]), tangent: Ht([-a[1] * c, a[0] * c]) };
}
function Uo(e, t, n) {
  const o = kt(t, e), r = xn(o), i = Ht(o);
  if (Math.abs(n) < 1e-12)
    return { points: [t], tangent: i };
  const s = Math.abs(n), a = (r * r / 4 + s * s) / (2 * s), c = [-i[1], i[0]], l = Math.sign(n), h = [(e[0] + t[0]) / 2, (e[1] + t[1]) / 2], y = [h[0] + c[0] * l * (s - a), h[1] + c[1] * l * (s - a)];
  return ta(e, t, y, -l * 4 * Math.atan(2 * s / r));
}
const $l = (e, t, n) => Uo(e, t, -n * xn(kt(t, e)) / 2);
function kl(e, t, n) {
  const o = xn(kt(t, e)) / 2, r = Math.abs(n);
  if (!(o < 1e-9 || r < o - 1e-9))
    return Uo(e, t, Math.sign(n) * (r - Math.sqrt(Math.max(0, r * r - o * o))));
}
function Sl(e, t, n) {
  const o = Ht(n), r = kt(t, e), i = [-o[1], o[0]], s = i[0] * r[0] + i[1] * r[1], a = o[0] * r[0] + o[1] * r[1];
  if (Math.abs(s) < 1e-9 * Math.max(1, xn(r)) && a > 0)
    return { points: [t], tangent: o };
  const c = (r[0] * r[0] + r[1] * r[1]) / (2 * s), l = [e[0] + i[0] * c, e[1] + i[1] * c];
  return ta(e, t, l, 2 * Math.atan2(s, a));
}
function El(e) {
  const n = Array.from({ length: 32 }, (r, i) => {
    let s = e;
    const a = (i + 1) / 32;
    for (; s.length > 1; )
      s = s.slice(1).map((c, l) => [s[l][0] + (c[0] - s[l][0]) * a, s[l][1] + (c[1] - s[l][1]) * a]);
    return s[0];
  });
  n[31] = e.at(-1);
  let o = e.length - 2;
  for (; o > 0 && xn(kt(e.at(-1), e[o])) < 1e-12; )
    o--;
  return { points: n, tangent: Ht(kt(e.at(-1), e[o])) };
}
function Al(e, t, n, o, r, i) {
  const s = r * Math.PI / 180, a = Math.cos(s), c = Math.sin(s);
  return Array.from({ length: i }, (l, h) => {
    const y = 2 * Math.PI * h / i, x = n * Math.cos(y), v = o * Math.sin(y);
    return [e + x * a - v * c, t + x * c + v * a];
  });
}
function Cl(e, t, n, o, r, i, s) {
  const a = r * Math.PI / 180, c = Math.cos(a), l = Math.sin(a), h = (e[0] - t[0]) / 2, y = (e[1] - t[1]) / 2, x = c * h + l * y, v = -l * h + c * y, m = Math.max(1, Math.sqrt(x * x / (n * n) + v * v / (o * o)));
  n *= m, o *= m;
  const L = Math.sqrt(Math.max(0, (n * n * o * o - n * n * v * v - o * o * x * x) / (n * n * v * v + o * o * x * x))) * (i === !s ? -1 : 1), A = L * n * v / o, N = -L * o * x / n, q = [c * A - l * N + (e[0] + t[0]) / 2, l * A + c * N + (e[1] + t[1]) / 2], z = Math.atan2((v - N) / o, (x - A) / n), S = Math.atan2((-v - N) / o, (-x - A) / n);
  let E = S - z;
  s && E > 0 && (E -= 2 * Math.PI), !s && E < 0 && (E += 2 * Math.PI);
  const V = (ee) => [q[0] + n * Math.cos(ee) * c - o * Math.sin(ee) * l, q[1] + n * Math.cos(ee) * l + o * Math.sin(ee) * c], Z = Math.max(2, Math.ceil(Cr * Math.abs(E) / Math.PI)), H = Math.sign(E), R = -n * Math.sin(S) * H, J = o * Math.cos(S) * H;
  return { points: Array.from({ length: Z }, (ee, te) => te === Z - 1 ? t : V(z + E * (te + 1) / Z)), tangent: Ht([R * c - J * l, R * l + J * c]) };
}
function Il(e, t, n, o, r) {
  const i = r * Math.PI / 180, s = Math.cos(i), a = Math.sin(i), c = n / 2, l = [];
  for (const [h, y] of [[o / 2, -Math.PI / 2], [-o / 2, Math.PI / 2]])
    for (let x = 0; x <= Cr; x++) {
      const v = y + Math.PI * x / Cr, m = h + c * Math.cos(v), L = c * Math.sin(v);
      l.push([e + m * s - L * a, t + m * a + L * s]);
    }
  return l;
}
const jl = (e) => e.reduce((t, n, o) => {
  const r = e[(o + 1) % e.length];
  return t + n[0] * r[1] - r[0] * n[1];
}, 0) / 2;
function Ol(e, t) {
  const n = Math.sign(jl(e)), o = e.length, r = e.map((i, s) => {
    const a = Ht(kt(i, e[(s + o - 1) % o])), c = Ht(kt(e[(s + 1) % o], i)), l = [-a[1] * n, a[0] * n], h = [-c[1] * n, c[0] * n], y = 1 + l[0] * h[0] + l[1] * h[1];
    return y < 1e-6 ? [NaN, NaN] : [i[0] + t * (l[0] + h[0]) / y, i[1] + t * (l[1] + h[1]) / y];
  });
  for (let i = 0; i < o; i++) {
    const s = kt(e[(i + 1) % o], e[i]), a = kt(r[(i + 1) % o], r[i]);
    if (!(s[0] * a[0] + s[1] * a[1] > 1e-9))
      return;
  }
  return r;
}
function Dl(e, t) {
  const n = t / 2, o = [], r = [];
  for (let i = 0; i < e.length; i++) {
    const s = i ? Ht(kt(e[i], e[i - 1])) : void 0, a = i + 1 < e.length ? Ht(kt(e[i + 1], e[i])) : void 0, c = s ?? a, l = a ?? s, h = 1 + c[0] * l[0] + c[1] * l[1];
    if (h < 2 / 64)
      return;
    const y = [-(c[1] + l[1]) * n / h, (c[0] + l[0]) * n / h];
    o.push([e[i][0] + y[0], e[i][1] + y[1]]), r.unshift([e[i][0] - y[0], e[i][1] - y[1]]);
  }
  return [...o, ...r];
}
const na = (e, t, n = 1) => [e[0] + n * t[0], e[1] + n * t[1], e[2] + n * t[2]], Js = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Tl = (e) => Math.hypot(e[0], e[1], e[2]), Nl = (e) => {
  const t = Tl(e);
  return t > 1e-12 ? e.map((n) => n / t) : [0, 0, 0];
}, zt = (e) => {
  const t = Math.abs(e) < 1e-12 ? 0 : Number(e.toFixed(6));
  return String(Object.is(t, -0) ? 0 : t);
};
function Pl(e, t, n) {
  const o = [], r = (a, c, l) => [[e, t][a][0], [e, t][c][1], [e, t][l][2]], i = (a, c, l) => o.push({ owners: [], slot: a, patch: { kind: "segment", a: c, b: l } });
  for (const [a, c] of [[0, 0], [1, 0], [1, 1], [0, 1]])
    i("corner", r(a, c, 0), r(a, c, 1));
  for (const [a, c] of [[1, "top-perimeter"], [0, "bottom-perimeter"]])
    i(c, r(0, 0, a), r(1, 0, a)), i(c, r(1, 0, a), r(1, 1, a)), i(c, r(1, 1, a), r(0, 1, a)), i(c, r(0, 1, a), r(0, 0, a));
  const s = [["left", 0, -1], ["right", 0, 1], ["front", 1, -1], ["back", 1, 1], ["bottom", 2, -1], ["top", 2, 1]].map(([a, c, l]) => {
    const h = [0, 0, 0];
    return h[c] = l, { owners: [], slot: `side:${a}`, patch: { kind: "plane", origin: [...l > 0 ? t : e], normal: h } };
  });
  return { origin: n, labels: [...o, ...s] };
}
function Ll({ diameter: e, counterbore: t, countersink: n, tip: o }, r, i, s) {
  const a = (l, h, y) => `move([0, 0, ${zt((h + y) / 2)}], cylinder(${zt(l)}, ${zt(h - y)}))`, c = [a(e / 2, i, -r - s)];
  if (t && c.push(a(t.diameter / 2, i, -t.depth)), n) {
    const { diameter: h, slope: y } = n, x = (h - e) / 2 / y + 0.01;
    c.push(`move([0, 0, ${zt(0.01 - x / 2)}], frustum(${zt(e / 2)}, ${zt(h / 2 + 0.01 * y)}, ${zt(x)}))`);
  }
  return o !== void 0 && c.push(`move([0, 0, ${zt(-r - o / 2)}], frustum(0, ${zt(e / 2)}, ${zt(o)}))`), c;
}
function Rl(e, t, n, o, r, i) {
  const s = e.diameter / 2, a = (x) => na(n, o, x), c = (x, v) => ({ owners: t, slot: x, patch: v }), l = (x, v, m) => c(x, { kind: "circle", center: a(v), axis: o, radius: m }), h = e.countersink?.diameter ?? e.counterbore?.diameter ?? e.diameter, y = [
    // The far part of a through bore has another name in kernelCAD.
    c("wall", { kind: "cylinder", origin: n, axis: o, radius: s, from: 0, to: i ? 0.75 * r : r }),
    l("entry-rim", 0, h / 2)
  ];
  if (i ? y.push(l("exit-rim", r, s)) : e.tip !== void 0 ? y.push(c("floor", { kind: "cone", origin: n, axis: o, radius: s, from: r - 0.05, to: r + e.tip })) : y.push(c("floor", { kind: "disc", origin: a(r), normal: o, radius: s }), l("floor-rim", r, s)), e.counterbore) {
    const { diameter: x, depth: v } = e.counterbore;
    y.push(c("counterbore-wall", { kind: "cylinder", origin: n, axis: o, radius: x / 2, from: 0, to: v }), c("counterbore-floor", { kind: "disc", origin: a(v), normal: o, radius: x / 2 }));
  }
  return e.countersink && y.push(c("countersink-cone", { kind: "cone", origin: n, axis: o, radius: e.countersink.diameter / 2, from: 0, to: r })), y;
}
function _l(e, t, n, o, r, i, s, a) {
  const c = Math.max(0, ...t.flat().map((l) => Math.hypot(l[0], l[1])));
  return [{ owners: e, slot: "wall", patch: { kind: "prism", origin: n, x: o, y: r, axis: i, from: 1e-3, to: s - 1e-3, outlines: t } }, ...a ? [] : [{ owners: e, slot: "floor", patch: { kind: "disc", origin: na(n, i, s), normal: i, radius: c } }]];
}
function Fl(e) {
  const t = [0, 1, 2].find((o) => Math.abs(e[o]) > 0.999);
  if (t !== void 0)
    return t === 2 ? { u: [1, 0, 0], v: [0, 1, 0] } : t === 0 ? { u: [0, 1, 0], v: [0, 0, 1] } : { u: [1, 0, 0], v: [0, 0, 1] };
  const n = Nl(Js(Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], e));
  return { u: n, v: Js(e, n) };
}
class ht {
  constructor(t, n, o = !1) {
    Pe(this, "target");
    Pe(this, "ast");
    Pe(this, "lenient");
    this.target = t, this.ast = n, this.lenient = o;
  }
}
const qs = ["face", "edge", "vertex", "connector", "part", "solid"];
function Bl(e, t) {
  return t.length ? new ht(e, { op: "entityFilter", query: t.length === 1 ? t[0].ast : { op: "intersection", queries: t.map((n) => n.ast) }, kind: e }) : new ht(e, { op: "everything", kind: e });
}
function zl(e) {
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
const En = /\bkcadFeature_(\d+)\b/, ro = (e) => `kcadFeature_${e}`;
function ra(e, t, n, o = /* @__PURE__ */ new Set()) {
  if (e.includes(t))
    return !0;
  for (const r of e.matchAll(/\bkcadFeature_(\d+)\b/g)) {
    const i = Number(r[1]);
    if (!o.has(i) && (o.add(i), n[i] && ra(n[i].source, t, n, o)))
      return !0;
  }
  return !1;
}
const rn = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1]);
function oa(e, t, n, o) {
  let r = t;
  for (; r < n - 1 && e[r + 1] <= o; )
    r++;
  const i = [1], s = [], a = [];
  for (let c = 1; c <= t; c++) {
    s[c] = o - e[r + 1 - c], a[c] = e[r + c] - o;
    let l = 0;
    for (let h = 0; h < c; h++) {
      const y = a[h + 1] + s[c - h], x = y ? i[h] / y : 0;
      i[h] = l + a[h + 1] * x, l = s[c - h] * x;
    }
    i[c] = l;
  }
  return { first: r - t, values: i };
}
function Ul(e, t) {
  const n = e.length, o = e.map((r, i) => [...r, ...t[i]]);
  for (let r = 0; r < n; r++) {
    let i = r;
    for (let s = r + 1; s < n; s++)
      Math.abs(o[s][r]) > Math.abs(o[i][r]) && (i = s);
    if (Math.abs(o[i][r]) < 1e-12)
      return;
    [o[r], o[i]] = [o[i], o[r]];
    for (let s = r + 1; s < n; s++) {
      const a = o[s][r] / o[r][r];
      if (a)
        for (let c = r; c < o[s].length; c++)
          o[s][c] -= a * o[r][c];
    }
  }
  for (let r = n - 1; r >= 0; r--)
    for (let i = n; i < o[r].length; i++) {
      for (let s = r + 1; s < n; s++)
        o[r][i] -= o[r][s] * o[s][i];
      o[r][i] /= o[r][r];
    }
  return o.map((r) => r.slice(n));
}
function oo(e, t, n, o, r) {
  const i = e.length + (r ? 2 : 0), s = (h) => {
    const { first: y, values: x } = oa(n, o, i, h), v = Array(i).fill(0);
    return x.forEach((m, L) => {
      v[y + L] = m;
    }), v;
  }, a = t.map(s), c = e.map((h) => [...h]);
  if (r) {
    const h = (v, m) => {
      const L = Array(i).fill(0);
      return L[v] = -1, L[m] = 1, L;
    }, y = n[o + 1] / o, x = (1 - n[n.length - o - 2]) / o;
    a.splice(1, 0, h(0, 1)), c.splice(1, 0, r[0].map((v) => v * y)), a.splice(a.length - 1, 0, h(i - 2, i - 1)), c.splice(c.length - 1, 0, r[1].map((v) => v * x));
  }
  const l = Ul(a, c);
  return l && { degree: o, knots: n, points: l };
}
function Jl(e, t, n) {
  const o = e.length, r = e.slice(1).map((l, h) => rn(l, e[h])), i = r.reduce((l, h) => l + h, 0);
  if (o < 2 || r.some((l) => !(l > 1e-9)))
    return;
  const s = [0];
  for (const l of r)
    s.push(s[s.length - 1] + l / i);
  s[o - 1] = 1;
  const a = (l, h) => [...Array(l + 1).fill(0), ...h, ...Array(l + 1).fill(1)];
  if (t || n) {
    const l = Math.min(3, Math.max(1, o - 1)), h = (m, L, A) => {
      const N = m ?? [A[0] - L[0], A[1] - L[1]], q = Math.hypot(N[0], N[1]);
      return q > 1e-12 ? N.map((z) => z / q * rn(L, A)) : void 0;
    }, y = h(t, e[0], e[1]), x = h(n, e[o - 2], e[o - 1]);
    if (!y || !x)
      return;
    const v = Array.from({ length: o - l + 1 }, (m, L) => s.slice(L, L + l).reduce((A, N) => A + N, 0) / l);
    return oo(e, s, a(l, v), l, [y, x]);
  }
  if (o === 2)
    return { degree: 1, knots: [0, 0, 1, 1], points: e };
  if (o === 3) {
    const l = s[1], h = (v) => {
      const m = [0, 1].map((A) => e[0][A] * (2 * v - l - 1) / l + e[1][A] * (2 * v - 1) / (l * (l - 1)) + e[2][A] * (2 * v - l) / (1 - l)), L = Math.hypot(m[0], m[1]);
      return L > 1e-12 ? m.map((A) => A / L * i) : void 0;
    }, y = h(0), x = h(1);
    return y && x && oo(e, s, a(3, [l]), 3, [y, x]);
  }
  const c = Array.from({ length: o - 4 }, (l, h) => {
    const y = (o - 1) * (h + 1) / (o - 3), x = Math.floor(y);
    return s[x] + (y - x) * ((s[x + 1] ?? 1) - s[x]);
  });
  return oo(e, s, a(3, c), 3);
}
function ql(e, t = 3, n, o) {
  const r = e.length;
  if (!Number.isInteger(t) || t < 1 || t > 25 || r < t + 1 || n && (n.length !== r || n.some((s) => !(s > 0))))
    return;
  const i = o ?? [...Array(t + 1).fill(0), ...Array.from({ length: r - t - 1 }, (s, a) => (a + 1) / (r - t)), ...Array(t + 1).fill(1)];
  if (!(i.length !== r + t + 1 || i.some((s, a) => !Number.isFinite(s) || a > 0 && s < i[a - 1]) || !(i[r] > i[t])))
    return { degree: t, knots: i, points: e, ...n ? { weights: n } : {} };
}
const Vl = (e, t, n, o) => ({ degree: 3, knots: [0, 0, 0, 0, 1, 1, 1, 1], points: [e, t, n, o] });
function fr({ degree: e, knots: t, points: n, weights: o }, r) {
  const { first: i, values: s } = oa(t, e, n.length, r), a = n[0].map(() => 0);
  let c = 0;
  return s.forEach((l, h) => {
    const y = l * (o?.[i + h] ?? 1);
    c += y, n[i + h].forEach((x, v) => {
      a[v] += y * x;
    });
  }), a.map((l) => l / c);
}
function Yl(e, t = 64) {
  const { degree: n, knots: o, points: r } = e, i = o[n], s = o[r.length], a = fr(e, s), c = fr(e, i), l = r.reduce((L, A) => Math.max(L, Math.abs((A[0] - c[0]) * (a[1] - c[1]) - (A[1] - c[1]) * (a[0] - c[0])) / (rn(c, a) || 1)), 0), h = r.reduce((L, A) => Math.max(L, rn(A, c)), 0);
  if (n === 1 && r.length === 2 || rn(c, a) > 1e-9 * h && l < 1e-9 * h)
    return [a];
  const y = [...new Set(o.slice(n, r.length + 1))], x = Math.max(3, Math.ceil(t / (y.length - 1))), v = [];
  for (let L = 1; L < y.length; L++)
    for (let A = 1; A <= x; A++)
      v.push(A === x ? fr(e, y[L]) : fr(e, y[L - 1] + (y[L] - y[L - 1]) * A / x));
  const m = [c, ...v];
  return v.map((L, A) => {
    if (A === v.length - 1)
      return L;
    const N = m[A], q = v[A + 1], z = rn(N, L), S = rn(L, q), E = rn(N, q);
    if (!(z > 0 && S > 0 && E > 0))
      return L;
    const V = -(q[1] - N[1]) / E, Z = (q[0] - N[0]) / E, H = (L[0] - N[0]) * V + (L[1] - N[1]) * Z, R = H * (z * z - z * S + S * S) / (6 * z * S);
    return [L[0] + R * V, L[1] + R * Z];
  });
}
const Zn = 1e-7, Vs = 0.1, ft = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]], $t = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], mt = (e, t) => [e[0] * t, e[1] * t, e[2] * t], ct = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2], sa = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], Ir = (e) => Math.sqrt(ct(e, e)), Lt = (e, t) => Ir(ft(e, t)), Jo = (e) => mt(e, 1 / Ir(e));
function Wl(e, t, n, o) {
  const r = ft(e, t), i = Math.cos(o), s = Math.sin(o);
  return $t(t, $t($t(mt(r, i), mt(sa(n, r), s)), mt(n, ct(n, r) * (1 - i))));
}
function jr(e) {
  let t = 0, n = [0, 0, 0], o = [0, 0, 0];
  for (let r = 0; r < e.length; r++) {
    const i = e[r], s = e[(r + 1) % e.length], a = Lt(i, s);
    t += a, n = $t(n, mt($t(i, s), a / 2)), o = $t(o, [(i[1] - s[1]) * (i[2] + s[2]), (i[2] - s[2]) * (i[0] + s[0]), (i[0] - s[0]) * (i[1] + s[1])]);
  }
  return { pos: mt(n, 1 / t), axis: Jo(o) };
}
function Ys(e, t, n) {
  let o = $t(e, ft(n.pos, t.pos)), r = t.axis, i = n.axis;
  const s = Math.acos(Math.max(-1, Math.min(1, ct(r, i))));
  if (s <= 1e-4 || s >= Math.PI - 1e-4)
    return o;
  const a = ft(n.pos, t.pos);
  ct(a, r) < -1e-7 && (r = mt(r, -1)), ct(a, i) < 1e-7 && (i = mt(i, -1));
  const c = sa(r, i), l = $t(mt(i, ct(a, r)), mt(r, -ct(a, i))), h = ct(l, r), y = ct(l, i), x = h * y > 0 && Math.abs(h) > 1e-4 && Math.abs(y) > 1e-4 ? -1 : 1, v = Math.acos(Math.max(-1, Math.min(1, ct(r, i) / (Ir(r) * Ir(i)))));
  return o = Wl(o, n.pos, Jo(c), v * x), o;
}
function Zl(e, t, n, o) {
  const r = ft(t, e), i = ft(o, n), s = ft(e, n), a = ct(r, r), c = ct(r, i), l = ct(i, i), h = ct(r, s), y = ct(i, s), x = a * l - c * c;
  if (!(x <= 1e-24 * a * l))
    return { s: (c * y - l * h) / x, t: (a * y - c * h) / x };
}
function Ws(e, t, n) {
  const o = ft(n, t);
  return ct(ft(e, t), o) / ct(o, o);
}
function Kl(e, t, n) {
  const o = [1 / 0, 1 / 0, 1 / 0], r = [-1 / 0, -1 / 0, -1 / 0];
  for (const { p: y } of e)
    for (let x = 0; x < 3; x++)
      o[x] = Math.min(o[x], y[x]), r[x] = Math.max(r[x], y[x]);
  const i = Math.hypot(r[0] - o[0], r[1] - o[1], r[2] - o[2]), s = $t(t, mt(Jo(ft(n, t)), i)), a = [], c = (y) => y > 0 && y < 1;
  for (const y of e)
    for (const x of [t, s])
      a.push({ vertex: y, p: y.p, d: Lt(x, y.p) });
  for (let y = 0; y < e.length; y++) {
    const x = e[y].p, v = e[(y + 1) % e.length].p;
    for (const m of [t, s]) {
      const L = Ws(m, x, v);
      if (c(L)) {
        const A = $t(x, mt(ft(v, x), L));
        a.push({ edge: y, t: L, p: A, d: Lt(m, A) });
      }
    }
  }
  for (const y of e) {
    const x = Ws(y.p, t, s);
    c(x) && a.push({ vertex: y, p: y.p, d: Lt(y.p, $t(t, mt(ft(s, t), x))) });
  }
  for (let y = 0; y < e.length; y++) {
    const x = e[y].p, v = e[(y + 1) % e.length].p, m = Zl(t, s, x, v);
    if (!m || !c(m.s) || !c(m.t))
      continue;
    const L = $t(x, mt(ft(v, x), m.t));
    a.push({ edge: y, t: m.t, p: L, d: Lt(L, $t(t, mt(ft(s, t), m.s))) });
  }
  if (!a.length)
    return;
  const l = Math.min(...a.map((y) => y.d));
  let h;
  for (const y of a)
    y.d <= l + Zn && (!h || Lt(n, y.p) < Lt(n, h.p)) && (h = y);
  return h;
}
function Zs(e, t, n, o, r) {
  const i = Kl(e, t, n);
  if (!i)
    return;
  if (i.vertex)
    return i.vertex;
  const s = i.edge, a = e[s], c = e[(s + 1) % e.length], l = i.t;
  let h;
  if (l < Vs ? h = a : 1 - l < Vs && (h = c), h && !o(h))
    return h;
  const y = Lt(a.p, c.p);
  if (l * y < Zn || (1 - l) * y < Zn)
    return h;
  const x = { id: r(), p: i.p };
  return e.splice(s + 1, 0, x), x;
}
function Ks(e, t = "authored") {
  const n = e.length;
  if (n < 2)
    return e.map((A) => [...A]);
  if (e.every((A) => A.length === e[0].length))
    return t === "closest" ? ia(e) : e.map((A) => [...A]);
  let o = 0;
  const r = () => o++, i = e.map((A) => A.map((N) => ({ id: r(), p: N }))), s = e.map(jr), a = e.reduce((A, N) => A + N.length, 0), c = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Set();
  for (let A = n - 1; A > 0; A--) {
    const N = [...i[A]];
    if (N.length > a)
      return;
    for (const q of N) {
      const z = Ys(q.p, s[A], s[A - 1]);
      if (Lt(z, s[A - 1].pos) <= Zn)
        continue;
      const S = Zs(i[A - 1], s[A - 1].pos, z, (E) => l.has(E.id), r);
      if (!S)
        return;
      c.set(q.id, S.id), l.add(S.id);
    }
  }
  const h = /* @__PURE__ */ new Map();
  for (const [A, N] of c)
    h.has(N) || h.set(N, A);
  const y = /* @__PURE__ */ new Map(), x = /* @__PURE__ */ new Map();
  for (const A of i[0]) {
    const N = [A.id];
    x.set(A.id, A.id);
    let q = A.id;
    for (; N.length < n && h.has(q) && (q = h.get(q), q !== A.id); )
      N.push(q), x.set(q, A.id);
    y.set(A.id, N);
  }
  const v = i[0].length;
  for (let A = 0; A < n - 1; A++) {
    const N = [...i[A]];
    if (N.length > a || N.length > v)
      return;
    for (const q of N) {
      const z = x.get(q.id);
      if (z === void 0)
        return;
      const S = y.get(z), E = new Set(i[A + 1].map((H) => H.id));
      if (S.some((H) => E.has(H)))
        continue;
      const V = Ys(q.p, s[A], s[A + 1]);
      if (Lt(V, s[A + 1].pos) <= Zn)
        continue;
      const Z = Zs(i[A + 1], s[A + 1].pos, V, (H) => x.has(H.id), r);
      if (!Z)
        return;
      S.push(Z.id), x.set(Z.id, z);
    }
  }
  const m = i[0], L = [m.map((A) => A.p)];
  for (let A = 1; A < n; A++) {
    const N = i[A];
    if (N.length !== m.length)
      return;
    const q = y.get(m[0].id)?.[A], z = y.get(m[1].id)?.[A], S = N.findIndex((H) => H.id === q), E = N.findIndex((H) => H.id === z);
    if (S < 0 || E < 0)
      return;
    const V = N.length, Z = (S + 1) % V === E ? 1 : (E + 1) % V === S ? -1 : 0;
    if (!Z)
      return;
    L.push(Array.from({ length: V }, (H, R) => N[((S + Z * R) % V + V) % V].p));
  }
  return L;
}
function ia(e) {
  const t = jr(e[0]), n = [[...e[0]]];
  let o = t.pos;
  for (let r = 1; r < e.length; r++) {
    const i = e[r], s = i.length, a = n[r - 1];
    let c = jr(i).pos;
    const l = ft(c, o);
    c = ft(c, mt(t.axis, ct(l, t.axis)));
    const h = ft(o, c);
    let y = 1 / 0, x = 0, v = !0;
    const m = (L) => {
      let A = 0;
      for (let N = 0; N < s; N++)
        A += Lt(a[N], $t(i[L(N)], h));
      return A;
    };
    for (let L = 0; L < s; L++) {
      const A = m((q) => (L + q) % s);
      A < y && (y = A, x = L, v = !0);
      const N = m((q) => ((L - q) % s + s) % s);
      N < y && (y = N, x = L, v = !1);
    }
    n.push(Array.from({ length: s }, (L, A) => i[v ? (x + A) % s : ((x - A) % s + s) % s])), o = c;
  }
  return n;
}
const Xs = (e) => jr(e).pos;
class so {
  constructor(t) {
    Pe(this, "regex");
    this.regex = t;
  }
}
class io {
  constructor() {
    Pe(this, "map", /* @__PURE__ */ new Map());
  }
}
class Wt {
  constructor(t, n, o, r) {
    Pe(this, "source");
    Pe(this, "color");
    Pe(this, "op");
    Pe(this, "frame");
    this.source = t, this.color = n, this.op = o, this.frame = r;
  }
}
class Ge {
  constructor(t, n, o, r = [], i) {
    Pe(this, "contours");
    Pe(this, "circle");
    Pe(this, "expression");
    Pe(this, "labels");
    Pe(this, "ring");
    this.contours = t, this.circle = n, this.expression = o, this.labels = r, this.ring = i;
  }
}
class Gs {
  constructor(t, n) {
    Pe(this, "shape");
    Pe(this, "edges");
    this.shape = t, this.edges = n;
  }
}
class ao {
  constructor() {
    Pe(this, "contours", []);
    /** Per contour, the points at which a drawn line or curve starts. */
    Pe(this, "starts", []);
    /** Direction at the pen, for tangentArc. */
    Pe(this, "tangent");
    /** Named segments. */
    Pe(this, "labels", []);
  }
}
class zn {
  constructor(t) {
    Pe(this, "name");
    Pe(this, "parts", []);
    this.name = t;
  }
}
class Un {
  constructor(t, n) {
    Pe(this, "node");
    Pe(this, "scope");
    this.node = t, this.scope = n;
  }
}
class nt {
  constructor(t, n) {
    Pe(this, "path");
    Pe(this, "receiver");
    this.path = t, this.receiver = n;
  }
}
class un {
  constructor(t, n) {
    Pe(this, "lower");
    Pe(this, "upper");
    this.lower = t, this.upper = n;
  }
}
class co {
  constructor(t) {
    Pe(this, "value");
    this.value = t;
  }
}
class tn {
  constructor(t) {
    Pe(this, "parent");
    Pe(this, "values", /* @__PURE__ */ new Map());
    Pe(this, "constants", /* @__PURE__ */ new Set());
    this.parent = t;
  }
  find(t) {
    return this.values.has(t) ? this : this.parent?.find(t);
  }
}
const Ke = Object.freeze({ sourceBytes: 65536, expandedBytes: 2 * 1024 * 1024, steps: 4e5, loopIterations: 1024, arrayItems: 4096, callDepth: 64, astNodes: 4e4, arcSegments: 16, defaultSegments: 48 }), ye = (e) => {
  const t = Math.abs(e) < 1e-12 ? 0 : Number(e.toFixed(6));
  return String(Object.is(t, -0) ? 0 : t);
}, Xe = (e) => `[${e.map(ye).join(", ")}]`, Jn = (e) => String(Object.is(e, -0) ? 0 : e);
function lo(e) {
  const t = `return ${e};`;
  try {
    return yn({ version: yr, language: "brickwright-cad-script", parameters: {}, source: t }), t;
  } catch (n) {
    if (!(n instanceof jn) || n.code !== "resource-limit")
      throw n;
    return vl(e);
  }
}
function Xl(e, t = {}, n = {}) {
  if (typeof e != "string")
    throw new jn(p("Expected source text"), 0, "");
  let o = 0, r = 0, i = 0, s;
  const a = /* @__PURE__ */ new Set(), c = [], l = [], h = [], y = [], x = { hole: 0, holes: 0, cutout: 0 }, v = (u, f, C = "invalid-source") => {
    throw new jn(u, f?.start ?? i, e, C);
  }, m = (u, f) => v(p`Unsupported kernelCAD feature “${u}”`, f, "unsupported-feature"), L = (u) => {
    i = u.start, ++o > Ke.steps && v(p("kernelCAD evaluation budget exceeded"), u, "resource-limit");
  };
  new TextEncoder().encode(e).length > Ke.sourceBytes && v(p("kernelCAD source exceeds 64 KiB"));
  const A = e.replace(/^export default /m, "return         ");
  let N;
  try {
    N = Oi(A, { ecmaVersion: 2022, sourceType: "script", allowReturnOutsideFunction: !0, allowAwaitOutsideFunction: !0 });
  } catch (u) {
    return u instanceof RangeError && v(p("kernelCAD syntax nesting limit exceeded"), void 0, "resource-limit"), v(p("Invalid JavaScript syntax; strip TypeScript annotations first"), { start: u.pos ?? 0 });
  }
  {
    const u = [N];
    let f = 0;
    for (; u.length; ) {
      const C = u.pop();
      ++f > Ke.astNodes && v(p("kernelCAD syntax tree limit exceeded"), C, "resource-limit");
      for (const k of Object.values(C))
        for (const g of Array.isArray(k) ? k : [k])
          g && typeof g == "object" && typeof g.type == "string" && u.push(g);
    }
  }
  const q = (u) => (["__proto__", "prototype", "constructor"].includes(u) && m(u), u), z = () => /* @__PURE__ */ Object.create(null), S = (u) => typeof u == "object" && u !== null && Object.getPrototypeOf(u) === null, E = (u) => (u instanceof un && m("shape.boundingBox side of a cut, intersected or partially revolved solid whose extreme is not certain"), typeof u == "string" && u.trim() !== "" && Number.isFinite(Number(u)) ? Number(u) : ((typeof u != "number" || !Number.isFinite(u) || Math.abs(u) > 1e9) && v(p("Expected a finite kernelCAD number")), u)), V = (u) => typeof u == "number" && (u === 1 / 0 || u === -1 / 0) ? u : E(u), Z = (u) => typeof u == "number" && Number.isFinite(u) && Math.abs(u) <= Number.MAX_SAFE_INTEGER ? u : E(u), H = (u) => Array.isArray(u) ? u.map(H) : u !== null && typeof u == "object" ? Object.assign(z(), Object.fromEntries(Object.entries(u).filter(([f, C]) => q(f) && C !== void 0).map(([f, C]) => [f, H(C)]))) : u, R = (u) => ((!Array.isArray(u) || u.length > Ke.arrayItems) && v(p("Expected a bounded kernelCAD array")), u), J = (u, f = 3) => {
    const C = R(u);
    return C.length !== f && v(p`Expected a kernelCAD vector with ${f} components`), C.map(E);
  }, ee = (u) => (u.length > Ke.arrayItems && v(p("kernelCAD array limit exceeded"), void 0, "resource-limit"), u), te = (u, f, C, k) => (u.length > Ke.expandedBytes && v(p("kernelCAD expanded source limit exceeded"), void 0, "resource-limit"), new Wt(u, f, C, k)), Q = (u) => (u instanceof Wt || v(p("Expected kernelCAD solid geometry")), u), d = (u, f, C) => {
    if (u === void 0)
      return z();
    if (!S(u))
      return m(`${C} options`);
    for (const k of Object.keys(u))
      f.includes(k) || m(`${C} option ${k}`);
    return u;
  }, b = (u) => {
    if (u === void 0)
      return Ke.defaultSegments;
    const f = Math.round(E(u));
    return (f < 3 || f > 512) && v(p("kernelCAD segment count must be from 3 to 512")), f;
  };
  let w;
  const M = /* @__PURE__ */ Object.create(null), $ = new tn();
  for (const u of ["Math", "Object", "Number", "String", "Array", "meta", "param", "params", "presets", "assembly", "sheetMetal", "box", "cylinder", "sphere", "torus", "path", "helix", "extrudePolygon", "extrudeRect", "extrudeCircle", "extrudeRoundedRect", "filletPolygon", "prismSide", "prismSideY", "prismFront", "prismPlan", "union", "rib", "sketch", "spurGear", "Promise", "dfmSpec", "setCameraTarget", "setCameraDistance", "setRenderEnvironment", "animationView", "selectEdges", "JSON", "spring"])
    $.values.set(u, new nt(u));
  $.values.set("undefined", void 0), $.values.set("q", new nt("q")), $.values.set("kc", new nt("kc")), $.values.set("Infinity", 1 / 0);
  function F(u, f) {
    q(f);
    const C = u.find(f);
    return C || v(p`Unknown kernelCAD name “${f}”`), C.values.get(f);
  }
  function W(u, f, C) {
    if (q(f), u instanceof nt) {
      if (u.path === "Math" && f in { PI: 1, E: 1, SQRT2: 1, SQRT1_2: 1 })
        return Math[f];
      if (u.path === "kc" && f === "q")
        return new nt("q");
      if (u.receiver === void 0)
        return new nt(`${u.path}.${f}`);
    }
    if ((typeof u == "number" || typeof u == "string" || typeof u == "boolean") && f === "value")
      return u;
    if (typeof u == "string") {
      if (f === "length")
        return u.length;
      if (/^\d+$/.test(f))
        return u[Number(f)];
      if (["startsWith", "endsWith", "includes", "toUpperCase", "toLowerCase", "slice", "padStart", "split", "replace", "replaceAll", "trim"].includes(f))
        return new nt(`string.${f}`, u);
    }
    if (typeof u == "number" && ["toFixed", "add", "subtract", "multiply", "divide", "negate", "min", "max", "abs", "clamp"].includes(f))
      return new nt(`number.${f}`, u);
    if (u instanceof so && f === "test")
      return new nt("pattern.test", u);
    if (u instanceof io) {
      if (f === "size")
        return u.map.size;
      if (["get", "set", "has", "keys", "values", "entries", "forEach"].includes(f))
        return new nt(`map.${f}`, u);
    }
    if (Array.isArray(u)) {
      if (f === "length")
        return u.length;
      if (["push", "concat", "map", "forEach", "slice", "filter", "reduce", "some", "every", "find", "findIndex", "includes", "indexOf", "splice", "join", "flatMap", "flat", "reverse", "fill", "at", "entries", "unshift", "sort"].includes(f))
        return new nt(`array.${f}`, u);
      if (/^\d+$/.test(f))
        return u[Number(f)];
    }
    if (u instanceof ht)
      return f === "_kind" ? "kc.query" : f === "target" ? u.target : f === "lenient" ? u.lenient || void 0 : f === "ast" ? H(u.ast) : ["and", "or", "minus", "asLenient", "nth", "toString", "toJSON"].includes(f) ? new nt(`Query.${f}`, u) : m(`query ${f}`, C);
    if (u instanceof Wt && f === "id") {
      let g = y.indexOf(u.source);
      return g < 0 && (g = y.push(u.source) - 1), `shape-${g + 1}`;
    }
    const k = u instanceof Wt ? "Shape" : u instanceof Ge ? "Sketch" : u instanceof ao ? "PathBuilder" : u instanceof zn ? "Assembly" : void 0;
    return k ? new nt(`${k}.${f}`, u) : S(u) ? u[f] : u == null ? v(p`Cannot read “${f}” of nothing`, C) : m(`property ${f}`, C);
  }
  function ie(u, f) {
    const C = u.computed ? G(u.property, f) : u.property.name;
    return typeof C != "string" && typeof C != "number" && m("computed property", u), q(String(C));
  }
  function re(u, f, C, k = !1) {
    if (u.type === "Identifier") {
      q(u.name), C.values.set(u.name, f), k && C.constants.add(u.name);
      return;
    }
    if (u.type === "AssignmentPattern") {
      re(u.left, f === void 0 ? G(u.right, C) : f, C, k);
      return;
    }
    if (u.type === "ObjectPattern") {
      for (const g of u.properties)
        (g.type !== "Property" || g.computed) && m("destructuring", g), re(g.value, W(f, String(g.key.name ?? g.key.value)), C, k);
      return;
    }
    if (u.type === "ArrayPattern") {
      const g = R(f);
      u.elements.forEach((D, j) => {
        D && (D.type === "RestElement" ? re(D.argument, g.slice(j), C, k) : re(D, g[j], C, k));
      });
      return;
    }
    m(u.type, u);
  }
  function be(u, f, C) {
    if (u.type === "Identifier") {
      const k = C.find(q(u.name));
      k || v(p`Unknown kernelCAD name “${u.name}”`, u), k.constants.has(u.name) && m("const reassignment", u), k.values.set(u.name, f);
      return;
    }
    if (u.type === "MemberExpression") {
      const k = G(u.object, C), g = ie(u, C);
      if (S(k)) {
        k[g] = f;
        return;
      }
      if (Array.isArray(k) && /^\d+$/.test(g) && Number(g) < Ke.arrayItems) {
        k[Number(g)] = f;
        return;
      }
    }
    m("assignment target", u);
  }
  function xe(u, f, C) {
    if (u === "===")
      return f === C;
    if (u === "!==")
      return f !== C;
    if (u === "==")
      return f == C;
    if (u === "!=")
      return f != C;
    if (u === "+" && (typeof f == "string" || typeof C == "string"))
      return String(f) + String(C);
    const k = ["<", "<=", ">", ">="].includes(u), g = k ? V(f) : Z(f), D = k ? V(C) : Z(C);
    switch (u) {
      case "+":
        return g + D;
      case "-":
        return g - D;
      case "*":
        return g * D;
      case "/":
        return g / D;
      case "%":
        return g % D;
      case "**":
        return g ** D;
      case "<":
        return g < D;
      case "<=":
        return g <= D;
      case ">":
        return g > D;
      case ">=":
        return g >= D;
    }
    return m(u);
  }
  function G(u, f) {
    switch (L(u), u.type) {
      case "Literal":
        if (u.value === null || ["boolean", "string", "number"].includes(typeof u.value))
          return u.value;
        if (u.regex) {
          const { pattern: C, flags: k } = u.regex;
          return (C.length > 1024 || !/^[gimsu]*$/.test(k)) && m("regular expression", u), new so(new RegExp(C, k.replace("g", "")));
        }
        return m("literal", u);
      case "TemplateLiteral":
        return u.quasis.map((C, k) => C.value.cooked + (k < u.expressions.length ? String(G(u.expressions[k], f)) : "")).join("");
      case "Identifier":
        return F(f, u.name);
      case "ArrayExpression": {
        const C = [];
        for (const k of u.elements)
          k || m("array holes", u), k.type === "SpreadElement" ? C.push(...R(G(k.argument, f))) : C.push(G(k, f)), ee(C);
        return C;
      }
      case "ObjectExpression": {
        const C = z();
        for (const k of u.properties) {
          if (k.type === "SpreadElement") {
            const D = G(k.argument, f);
            if (!S(D))
              return m("object spread", k);
            for (const [j, I] of Object.entries(D))
              C[q(j)] = I;
            continue;
          }
          (k.type !== "Property" || k.kind !== "init" || k.method) && m("object property", k);
          const g = k.computed ? String(G(k.key, f)) : String(k.key.name ?? k.key.value);
          C[q(g)] = G(k.value, f);
        }
        return C;
      }
      case "MemberExpression": {
        const C = G(u.object, f);
        return u.optional && C == null ? void 0 : W(C, ie(u, f), u);
      }
      case "ChainExpression":
        return G(u.expression, f);
      case "ArrowFunctionExpression":
      case "FunctionExpression":
        return u.generator && m("generator", u), new Un(u, f);
      case "CallExpression": {
        const C = G(u.callee, f);
        if (u.optional && C == null)
          return;
        const k = [];
        for (const g of u.arguments)
          g.type === "SpreadElement" ? k.push(...R(G(g.argument, f))) : k.push(G(g, f)), ee(k);
        return i = u.start, rt(C, k);
      }
      case "NewExpression": {
        if (u.callee.type === "Identifier" && u.callee.name === "Array") {
          const k = u.arguments.map((g) => G(g, f));
          return rt(new nt("Array"), k);
        }
        if (u.callee.type !== "Identifier" || u.callee.name !== "Map")
          return m("new", u);
        const C = new io();
        if (u.arguments[0])
          for (const k of R(G(u.arguments[0], f))) {
            const [g, D] = R(k);
            typeof g != "string" && typeof g != "number" && m("Map key", u), C.map.set(g, D);
          }
        return C;
      }
      case "BinaryExpression":
        if (u.operator === "in") {
          const C = G(u.left, f), k = G(u.right, f);
          return (typeof C == "string" || typeof C == "number") && S(k) ? Object.hasOwn(k, q(String(C))) : typeof C == "number" && Array.isArray(k) ? Number.isInteger(C) && C >= 0 && C < k.length : m("in", u);
        }
        return u.operator === "instanceof" ? m(u.operator, u) : xe(u.operator, G(u.left, f), G(u.right, f));
      case "LogicalExpression": {
        const C = G(u.left, f);
        return u.operator === "&&" ? C && G(u.right, f) : u.operator === "||" ? C || G(u.right, f) : C ?? G(u.right, f);
      }
      case "ConditionalExpression":
        return G(G(u.test, f) ? u.consequent : u.alternate, f);
      case "UnaryExpression": {
        const C = G(u.argument, f);
        return u.operator === "!" ? !C : u.operator === "void" ? void 0 : u.operator === "-" ? -E(C) : u.operator === "+" ? E(C) : u.operator === "typeof" ? C instanceof Un || C instanceof nt ? "function" : C === null ? "object" : typeof C : m(u.operator, u);
      }
      case "AssignmentExpression": {
        if (["&&=", "||=", "??="].includes(u.operator))
          return m(u.operator, u);
        const C = u.operator === "=" ? G(u.right, f) : xe(u.operator.slice(0, -1), G(u.left, f), G(u.right, f));
        return be(u.left, C, f), C;
      }
      case "UpdateExpression": {
        const C = E(G(u.argument, f)), k = C + (u.operator === "++" ? 1 : -1);
        return be(u.argument, k, f), u.prefix ? k : C;
      }
      case "AwaitExpression":
        return G(u.argument, f);
      // every value is already evaluated; await is the identity
      case "SequenceExpression": {
        let C;
        for (const k of u.expressions)
          C = G(k, f);
        return C;
      }
      default:
        return m(u.type, u);
    }
  }
  function Y(u, f) {
    for (const C of u)
      C.type === "FunctionDeclaration" && (C.generator && m("generator", C), f.values.set(q(C.id.name), new Un(C, f)));
    for (const C of u) {
      const k = le(C, f);
      if (k)
        return k;
    }
  }
  function se(u, f) {
    const C = le(u, f);
    if (C !== "continue")
      return C;
  }
  function le(u, f) {
    switch (L(u), u.type) {
      case "VariableDeclaration":
        for (const C of u.declarations)
          re(C.id, C.init ? G(C.init, f) : void 0, f, u.kind === "const");
        return;
      case "FunctionDeclaration":
        return;
      case "ExpressionStatement":
        s = G(u.expression, f);
        return;
      case "ReturnStatement":
        return new co(u.argument ? G(u.argument, f) : void 0);
      case "BlockStatement":
        return Y(u.body, new tn(f));
      case "EmptyStatement":
        return;
      case "BreakStatement":
        return u.label && m("labelled break", u), "break";
      case "ContinueStatement":
        return u.label && m("labelled continue", u), "continue";
      case "IfStatement":
        return G(u.test, f) ? le(u.consequent, f) : u.alternate ? le(u.alternate, f) : void 0;
      case "ForStatement": {
        const C = new tn(f);
        u.init && (u.init.type === "VariableDeclaration" ? le(u.init, C) : G(u.init, C));
        const k = u.init?.type === "VariableDeclaration" && u.init.kind === "let", g = (I) => {
          if (!k)
            return I;
          const B = new tn(f);
          for (const [_, K] of I.values)
            B.values.set(_, K);
          return B;
        };
        let D = g(C), j = 0;
        for (; !u.test || G(u.test, D); ) {
          ++j > Ke.loopIterations && v(p("kernelCAD loop limit exceeded"), u, "resource-limit");
          const I = se(u.body, D);
          if (I === "break")
            break;
          if (I)
            return I;
          D = g(D), u.update && G(u.update, D);
        }
        return;
      }
      case "ForOfStatement": {
        const C = G(u.right, f), k = typeof C == "string" ? [...C] : R(C);
        k.length > Ke.loopIterations && v(p("kernelCAD loop limit exceeded"), u, "resource-limit");
        for (const g of k) {
          const D = new tn(f);
          u.left.type !== "VariableDeclaration" && m("for-of target", u), re(u.left.declarations[0].id, g, D, u.left.kind === "const");
          const j = se(u.body, D);
          if (j === "break")
            break;
          if (j)
            return j;
        }
        return;
      }
      case "WhileStatement": {
        let C = 0;
        for (; G(u.test, f); ) {
          ++C > Ke.loopIterations && v(p("kernelCAD loop limit exceeded"), u, "resource-limit");
          const k = se(u.body, new tn(f));
          if (k === "break")
            break;
          if (k)
            return k;
        }
        return;
      }
      case "ThrowStatement":
        return v(p("kernelCAD source threw an error"), u);
      case "SwitchStatement": {
        const C = G(u.discriminant, f), k = new tn(f);
        let g = !1;
        for (const D of u.cases) {
          if (g || (g = D.test === null ? !1 : G(D.test, k) === C), !g)
            continue;
          const j = Y(D.consequent, k);
          if (j === "break")
            return;
          if (j)
            return j;
        }
        if (!g) {
          const D = u.cases.findIndex((j) => j.test === null);
          if (D >= 0)
            for (const j of u.cases.slice(D)) {
              const I = Y(j.consequent, k);
              if (I === "break")
                return;
              if (I)
                return I;
            }
        }
        return;
      }
      default:
        return m(u.type, u);
    }
  }
  const ge = (u) => E(u);
  function we(u, f, C, k) {
    Math.hypot(...f) < 1e-12 && v(p("Transform axis must be nonzero"));
    let g = `axisRotate(${Xe(f)}, ${ye(C)}, ${u.source})`;
    if (k !== void 0) {
      const D = J(k);
      g = `move(${Xe(D)}, axisRotate(${Xe(f)}, ${ye(C)}, move(${Xe(D.map((j) => -j))}, ${u.source})))`;
    }
    return te(g, u.color);
  }
  function ke(u, f, C) {
    const [k, g] = u, [D, j] = C, [I, B] = f, _ = 2 * (k * (j - B) + D * (B - g) + I * (g - j));
    if (Math.abs(_) < 1e-12)
      return [f];
    const K = ((k * k + g * g) * (j - B) + (D * D + j * j) * (B - g) + (I * I + B * B) * (g - j)) / _, X = ((k * k + g * g) * (I - D) + (D * D + j * j) * (k - I) + (I * I + B * B) * (D - k)) / _, oe = Math.hypot(k - K, g - X), he = (Le, _e) => Math.atan2(_e - X, Le - K), me = he(k, g), ue = (Le) => {
      for (; Le < 0; )
        Le += 2 * Math.PI;
      for (; Le >= 2 * Math.PI; )
        Le -= 2 * Math.PI;
      return Le;
    }, pe = ue(he(D, j) - me), Oe = ue(he(I, B) - me), Se = pe <= Oe ? Oe : Oe - 2 * Math.PI, Ae = Math.max(2, Math.ceil(Ke.arcSegments * Math.abs(Se) / Math.PI));
    return Array.from({ length: Ae }, (Le, _e) => _e === Ae - 1 ? f : [K + oe * Math.cos(me + Se * (_e + 1) / Ae), X + oe * Math.sin(me + Se * (_e + 1) / Ae)]);
  }
  const Ce = (u) => `polygonGenerated2d(pointConcat(${Array.from({ length: Math.ceil(u.length / 256) }, (f, C) => `pointConcat(${u.slice(C * 256, C * 256 + 256).map((k) => `point(${ye(k[0])}, ${ye(k[1])})`).join(", ")})`).join(", ")}))`;
  function O(u) {
    if (u.length > 1024)
      return [u];
    let f = 0;
    for (const I of u)
      f = Math.max(f, Math.abs(I[0]), Math.abs(I[1]));
    const C = 1e-9 * Math.max(1, f), k = u.slice();
    for (let I = 0, B = !0; B && I < 64; I++) {
      B = !1;
      for (let _ = 0; _ < k.length && !B; _++)
        for (let K = 0; K < k.length && !B; K++) {
          const X = k[K], oe = k[(K + 1) % k.length];
          if (_ === K || _ === (K + 1) % k.length)
            continue;
          const he = oe[0] - X[0], me = oe[1] - X[1], ue = he * he + me * me;
          if (ue < C * C)
            continue;
          const pe = ((k[_][0] - X[0]) * he + (k[_][1] - X[1]) * me) / ue;
          pe <= 1e-9 || pe >= 1 - 1e-9 || Math.hypot(X[0] + pe * he - k[_][0], X[1] + pe * me - k[_][1]) < C && (k.splice(K + 1, 0, [...k[_]]), B = !0);
        }
    }
    const g = (I) => I.reduce((B, _, K) => {
      const X = I[(K + 1) % I.length];
      return B + _[0] * X[1] - X[0] * _[1];
    }, 0) / 2, D = (I, B) => {
      const _ = I.filter((K, X) => Math.hypot(K[0] - I[(X + 1) % I.length][0], K[1] - I[(X + 1) % I.length][1]) >= C);
      if (_.length < 3 || Math.abs(g(_)) < C)
        return [];
      if (B < 64) {
        for (let K = 0; K < _.length; K++)
          for (let X = K + 2; X < _.length; X++)
            if (!(K === 0 && X === _.length - 1) && Math.hypot(_[K][0] - _[X][0], _[K][1] - _[X][1]) < C)
              return [...D(_.slice(K, X), B + 1), ...D([..._.slice(X), ..._.slice(0, K)], B + 1)];
      }
      return [_];
    }, j = D(k, 0);
    return j.length ? j : [u];
  }
  const T = (u) => {
    if (u.expression)
      return u.expression;
    if (!u.circle && u.contours.length === 1) {
      const f = O(u.contours[0]);
      if (f.length > 1 || f[0] !== u.contours[0] && f[0].length !== u.contours[0].length)
        return U(new Ge(f));
    }
    return U(u);
  }, U = (u) => u.circle ? `move2d(${ye(u.circle.cx)}, ${ye(u.circle.cy)}, circle2d(${ye(u.circle.r)}))` : u.contours.length === 1 && u.contours[0].length > 256 ? Ce(u.contours[0]) : u.contours.length === 1 ? `polygon2d(${JSON.stringify(u.contours[0].map((f) => f.map((C) => Number(ye(C)))))})` : `polygon2d(${JSON.stringify(u.contours.flat().map((f) => f.map((C) => Number(ye(C)))))}, ${JSON.stringify(u.contours.reduce((f, C) => {
    const k = f.flat().length;
    return f.push(C.map((g, D) => k + D)), f;
  }, []))})`;
  function fe(u, f, C) {
    if (u.length < 3 || f === 0)
      return u;
    const k = [];
    for (let g = 0; g < u.length; g++) {
      const D = u[(g + u.length - 1) % u.length], j = u[g], I = u[(g + 1) % u.length], B = [D[0] - j[0], D[1] - j[1]], _ = [I[0] - j[0], I[1] - j[1]], K = Math.hypot(...B), X = Math.hypot(..._);
      if (K < 1e-12 || X < 1e-12) {
        k.push(j);
        continue;
      }
      const oe = [B[0] / K, B[1] / K], he = [_[0] / X, _[1] / X], me = Math.max(-1, Math.min(1, oe[0] * he[0] + oe[1] * he[1])), ue = Math.acos(me);
      if (ue < 1e-6 || Math.PI - ue < 1e-6) {
        k.push(j);
        continue;
      }
      let pe = f / Math.tan(ue / 2);
      pe = Math.min(pe, K / 2, X / 2);
      const Oe = pe * Math.tan(ue / 2), Se = [j[0] + oe[0] * pe, j[1] + oe[1] * pe], Ae = [j[0] + he[0] * pe, j[1] + he[1] * pe], Le = [oe[0] + he[0], oe[1] + he[1]], _e = Math.hypot(...Le), Ue = Oe / Math.sin(ue / 2), ze = [j[0] + Le[0] / _e * Ue, j[1] + Le[1] / _e * Ue], ve = Math.atan2(Se[1] - ze[1], Se[0] - ze[0]);
      let Me = Math.atan2(Ae[1] - ze[1], Ae[0] - ze[0]) - ve;
      for (; Me > Math.PI; )
        Me -= 2 * Math.PI;
      for (; Me < -Math.PI; )
        Me += 2 * Math.PI;
      for (let Te = 0; Te <= C; Te++)
        k.push([ze[0] + Oe * Math.cos(ve + Me * Te / C), ze[1] + Oe * Math.sin(ve + Me * Te / C)]);
    }
    return k.length > Ke.arrayItems && v(p("kernelCAD array limit exceeded"), void 0, "resource-limit"), k;
  }
  const P = /* @__PURE__ */ new WeakMap(), ne = /* @__PURE__ */ new WeakMap(), ae = (u) => u.reduce((f, C, k) => {
    const g = u[(k + 1) % u.length];
    return f + C[0] * g[1] - g[0] * C[1];
  }, 0);
  function ce(u, f, C = 6) {
    const k = ae(u) < 0 ? u.slice().reverse() : u, g = k.length;
    k.some((_) => f.radius + _[0] <= 0) && v(p("kernelCAD helix sweep profile crosses the helix axis"));
    const D = Math.max(2, Math.ceil(f.turns * 24)), j = Math.max(1, Math.min(Math.floor((512 - 2 * g) / (2 * g)), Math.floor((512 - g) / g) - 1)), I = (_) => {
      const K = 2 * Math.PI * f.turns * _ / D, X = f.start + K, oe = Math.cos(X), he = Math.sin(X), me = f.pitch * K / (2 * Math.PI);
      return k.map(([ue, pe]) => [(f.radius + ue) * oe, (f.radius + ue) * he, pe + me]);
    }, B = [];
    for (let _ = 0; _ < D; _ += j) {
      const K = Math.min(D, _ + j), X = [], oe = [];
      for (let ue = _; ue <= K; ue++)
        X.push(...I(ue));
      for (let ue = 0; ue < K - _; ue++)
        for (let pe = 0; pe < g; pe++) {
          const Oe = (pe + 1) % g, Se = ue * g + pe, Ae = ue * g + Oe, Le = (ue + 1) * g + Oe, _e = (ue + 1) * g + pe;
          oe.push([Se, Ae, Le], [Se, Le, _e]);
        }
      const he = (K - _) * g;
      oe.push(Array.from({ length: g }, (ue, pe) => g - 1 - pe), Array.from({ length: g }, (ue, pe) => he + pe));
      let me = 0;
      for (const ue of oe)
        for (let pe = 1; pe + 1 < ue.length; pe++) {
          const [Oe, Se, Ae] = [X[ue[0]], X[ue[pe]], X[ue[pe + 1]]];
          me += Oe[0] * (Se[1] * Ae[2] - Se[2] * Ae[1]) - Oe[1] * (Se[0] * Ae[2] - Se[2] * Ae[0]) + Oe[2] * (Se[0] * Ae[1] - Se[1] * Ae[0]);
        }
      if (me < 0)
        for (const ue of oe)
          ue.reverse();
      B.push(`polyhedron(${JSON.stringify(X.map((ue) => ue.map((pe) => C === 6 ? Number(ye(pe)) : Number(pe.toFixed(C)) + 0)))}, ${JSON.stringify(oe)})`);
    }
    return B.length === 1 ? B[0] : `union(${B.join(", ")})`;
  }
  function de(u, f) {
    const C = 2 * Math.PI, k = (I) => (I % C + C) % C, g = u.map((I, B) => {
      const _ = Xs(I), K = ae(I) > 0, X = (ue) => k(Math.atan2(ue[1] - _[1], ue[0] - _[0])), oe = K ? I : I.slice().reverse(), he = new Set(K ? f[B] : f[B].map((ue) => I.length - 1 - ue)), me = oe.map(X);
      return { points: oe, corners: he, angles: me, seen: oe.every((ue, pe) => {
        const Oe = k(me[(pe + 1) % oe.length] - me[pe]);
        return Oe > 1e-9 && Oe < Math.PI;
      }) };
    });
    if (g.some((I) => !I.seen))
      return;
    const D = [];
    for (const I of g)
      for (const B of I.corners)
        D.some((_) => Math.abs(k(_ - I.angles[B] + Math.PI) - Math.PI) < 1e-6) || D.push(I.angles[B]);
    if (D.sort((I, B) => I - B), D.length < 3 || D.length > 256)
      return;
    const j = g.map(({ points: I, corners: B, angles: _ }) => {
      const K = [], X = [], oe = [];
      D.forEach((me, ue) => {
        const pe = k(D[(ue + 1) % D.length] - me) || C;
        X.push(K.length);
        const Oe = _.findIndex((Se) => Math.abs(k(Se - me + Math.PI) - Math.PI) < 1e-6);
        if (Oe >= 0)
          K.push(I[Oe]), oe.push(Oe);
        else {
          const Se = _.findIndex((Te, Ne) => k(me - Te) < k(_[(Ne + 1) % _.length] - Te)), Ae = I[Se], Le = I[(Se + 1) % I.length], _e = [-Math.sin(me), Math.cos(me)], Ue = Xs(I), ze = (Ae[0] - Ue[0]) * _e[0] + (Ae[1] - Ue[1]) * _e[1], ve = (Le[0] - Ue[0]) * _e[0] + (Le[1] - Ue[1]) * _e[1], Me = ze / (ze - ve);
          K.push(Ae.map((Te, Ne) => Te + (Le[Ne] - Te) * Me)), oe.push(Se + Me);
        }
        _.map((Se, Ae) => ({ i: Ae, d: k(Se - me) })).filter((Se) => Se.d > 1e-6 && Se.d < pe - 1e-6 && !B.has(Se.i)).sort((Se, Ae) => Se.d - Ae.d).forEach((Se) => {
          K.push(I[Se.i]), oe.push(Se.i);
        });
      });
      const he = I.length;
      return { ring: K, marks: X, at: oe.map((me) => me % he) };
    });
    return { rings: j.map((I) => I.ring), starts: j.map((I) => I.marks), at: j.map((I) => I.at) };
  }
  function je(u, f, C, k) {
    const g = f.map((_, K) => _.map((X) => [u[K][X][0], u[K][X][1], u[K][X][2]])), D = !C && g[0].length > 2 ? ia(g) : g, j = g[0].length, I = u.map((_, K) => {
      const X = D[K].map((he) => g[K].indexOf(he)), oe = (X[1] - X[0] + j) % j === 1;
      return X.map((he, me) => {
        const ue = f[K][oe ? he : X[(me + 1) % j]], pe = f[K][oe ? (he + 1) % j : he], Oe = (pe - ue + _.length) % _.length || _.length, Se = Array.from({ length: Oe + 1 }, (Ae, Le) => {
          const _e = (ue + Le) % _.length;
          return { p: _[_e], f: Le / Oe, w: C?.[K][_e] };
        });
        if (C && Oe > 1) {
          const Ae = k[K], Le = Se[0].w, _e = (ze) => ((ze - Le) % Ae + Ae) % Ae || 0, Ue = _e(Se[Oe].w) || Ae;
          for (const ze of Se.slice(1, -1))
            ze.f = _e(ze.w) / Ue;
        }
        return oe ? Se : Se.reverse().map((Ae) => ({ ...Ae, f: 1 - Ae.f }));
      });
    }), B = (_, K) => {
      let X = 0;
      for (; X < _.length - 2 && _[X + 1].f <= K + 1e-12; )
        X++;
      const oe = (K - _[X].f) / (_[X + 1].f - _[X].f);
      return oe < 1e-9 ? _[X].p : _[X].p.map((he, me) => he + (_[X + 1].p[me] - he) * oe);
    };
    return I.map((_) => _.flatMap((K, X) => {
      const oe = Math.max(...I.map((he) => he[X].length - 1));
      return Array.from({ length: oe }, (he, me) => B(K, me / oe));
    }));
  }
  function Ee(u, f, C) {
    const k = Ks(u, "closest");
    if (!k)
      return m("loft sections that the polar rule cannot match");
    const g = [], D = [], j = (X) => g.push([...X]) - 1, I = k.map((X) => X.map(j)), B = I[0].length;
    for (let X = 0; X + 1 < k.length; X++)
      for (let oe = 0; oe < B; oe++) {
        const he = (oe + 1) % B, me = I[X][oe], ue = I[X][he], pe = I[X + 1][he], Oe = I[X + 1][oe];
        if (Oc(g[me], g[ue], g[pe], g[Oe])) {
          const Se = j([0, 1, 2].map((Ae) => (g[me][Ae] + g[ue][Ae] + g[pe][Ae] + g[Oe][Ae]) / 4));
          D.push([me, ue, Se], [ue, pe, Se], [pe, Oe, Se], [Oe, me, Se]);
        } else
          D.push([me, ue, pe], [me, pe, Oe]);
      }
    const _ = (X, oe, he) => {
      const me = j(oe ?? [0, 1, 2].map((ue) => X.reduce((pe, Oe) => pe + g[Oe][ue], 0) / X.length));
      for (let ue = 0; ue < B; ue++) {
        const pe = [X[ue], X[(ue + 1) % B], me];
        D.push(he ? pe.reverse() : pe);
      }
    };
    if (_(I[0], f, !0), _(I.at(-1), C, !1), g.length > 512 || D.length > 512)
      return m("loft over the CAD Script polyhedron limits");
    let K = 0;
    for (const [X, oe, he] of D) {
      const [me, ue, pe] = [g[X], g[oe], g[he]];
      K += me[0] * (ue[1] * pe[2] - ue[2] * pe[1]) - me[1] * (ue[0] * pe[2] - ue[2] * pe[0]) + me[2] * (ue[0] * pe[1] - ue[1] * pe[0]);
    }
    if (K < 0)
      for (const X of D)
        X.reverse();
    return `polyhedron(${JSON.stringify(g.map((X) => X.map((oe) => Number(ye(oe)))))}, ${JSON.stringify(D)})`;
  }
  function Ve(u, f, C) {
    const k = () => m("sweep along a rail other than an exact helix");
    if (C.section !== void 0 || C.spine !== void 0 && C.spine !== "polyline" && C.spine !== "smooth" || C.transitionMode !== void 0 && C.transitionMode !== "right" && C.transitionMode !== "round" || !Array.isArray(f))
      return k();
    const g = ($e, De, Ye = 1) => $e.map((Ze, qe) => Ze + De[qe] * Ye), D = ($e, De) => $e.reduce((Ye, Ze, qe) => Ye + Ze * De[qe], 0), j = ($e) => Math.hypot(...$e), I = ($e) => $e.map((De) => De / j($e)), B = ($e, De) => [$e[1] * De[2] - $e[2] * De[1], $e[2] * De[0] - $e[0] * De[2], $e[0] * De[1] - $e[1] * De[0]], _ = f.map(($e) => J($e)), K = E(C.bendRadius ?? 0);
    if (_.length < 2 || _.length > 256)
      return k();
    if (C.spine === "smooth" && _.length > 2)
      return m("sweep along a smooth rail");
    if (j(_[0]) > 1e-9)
      return m("sweep along a rail that does not start at the origin");
    const X = _.slice(1).map(($e, De) => g($e, _[De], -1));
    X.some(($e) => j($e) < 1e-9) && v(p("A kernelCAD rail needs distinct points"));
    const oe = X.map(I), he = !u.circle && !u.expression && u.contours.length === 1 && P.has(u.contours[0]) ? u.contours[0] : void 0, me = he ? Math.hypot(he[0][0], he[0][1]) : 0, pe = !!he && me > 0 && he.every(($e, De) => {
      const Ye = he[(De + 1) % he.length], Ze = Math.abs($e[0] * Ye[1] - $e[1] * Ye[0]) / me ** 2;
      return Math.abs(Math.hypot($e[0], $e[1]) - me) < 1e-9 * me && Ze < Math.sin(Math.PI / 12) && $e[0] * Ye[0] + $e[1] * Ye[1] > 0;
    }) ? me : u.circle && Math.hypot(u.circle.cx, u.circle.cy) < 1e-9 ? u.circle.r : void 0, Oe = Math.abs(oe[0][2]) > 1 - 1e-12, Se = ($e) => Math.max(96, Math.min(256, Math.ceil(12 * Math.PI / $e))), Ae = 0.2, Le = ($e, De, Ye) => {
      const Ze = D(De, Ye), qe = B(De, Ye), st = j(qe);
      if (st < 1e-12)
        return $e;
      const Mt = qe.map((Tt) => Tt / st);
      return g(g($e.map((Tt) => Tt * Ze), B(Mt, $e), st), Mt, D(Mt, $e) * (1 - Ze));
    };
    let _e = [0, 0];
    if (pe === void 0 && !u.ring && !Oe) {
      if (u.expression || u.contours.length !== 1)
        return m("sweep of a profile with holes to the side");
      const $e = u.contours[0], De = P.get($e)?.map((Ye) => $e[Ye]) ?? $e;
      _e = u.circle ? [u.circle.cx, u.circle.cy] : [0, 1].map((Ye) => De.reduce((Ze, qe) => Ze + qe[Ye], 0) / De.length);
    }
    const Ue = oe[0].map(($e) => -$e), ze = ($e) => Oe ? $e : Le($e, [0, 0, 1], Ue);
    let ve = ze([1, 0, 0]), Me = ze([0, 1, 0]), Te = g([_e[0], _e[1], 0], ze([-_e[0], -_e[1], 0]));
    const Ne = D(Te, oe[0]);
    Te = g(Te, oe[0], -Ne);
    const Fe = u.contours[0]?.length && !u.expression ? u.contours.flat() : void 0, tt = ($e) => g(g(Te, ve, $e[0]), Me, $e[1]), xt = pe ?? u.ring?.outer ?? (Fe ? Math.max(...Fe.map(($e) => j(tt($e)))) : void 0), Ft = ($e, De, Ye, Ze, qe) => `affine([${[0, 1, 2].flatMap((st) => [De[st], Ye[st], Ze[st], $e[st]]).map((st) => Jn(Math.abs(st) < 1e-15 ? 0 : st)).join(", ")}], ${qe})`, is = ($e) => {
      const De = I(B($e, Math.abs($e[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
      return [De, B($e, De)];
    }, Ln = X.map(($e, De) => [De ? 0 : Ne, j($e) + (De === X.length - 1 ? Ne : 0)]), Wr = X.map(() => 0), Gn = X.map(() => []), en = [], Hn = [], cn = 4 * ((xt ?? 0) + Math.abs(Ne) + X.reduce(($e, De) => $e + j(De), 0)), Qn = pe === void 0 ? T(u) : `circle2d(${ye(pe)}, ${Ke.defaultSegments})`;
    Hn.push({ x: ve, y: Me, at: Te });
    for (let $e = 1; $e < X.length; $e++) {
      const De = oe[$e - 1], Ye = oe[$e], Ze = Math.acos(Math.max(-1, Math.min(1, D(De, Ye)))), qe = Hn[$e - 1];
      if (Hn.push({ x: Le(qe.x, De, Ye), y: Le(qe.y, De, Ye), at: Le(qe.at, De, Ye) }), Ze < 1e-9)
        continue;
      if (Math.PI - Ze < 0.02)
        return m("sweep rail that turns back on itself");
      if (xt === void 0)
        return m("sweep of a combined profile round a corner");
      const st = I(g(Ye, De, -D(De, Ye))), Mt = st.map((it) => -it), Tt = B(Mt, De), Rn = (it) => `affine2d(${[D(qe.x, Mt), D(qe.y, Mt), it + D(qe.at, Mt), D(qe.x, Tt), D(qe.y, Tt), D(qe.at, Tt)].map((Bt) => Jn(Math.abs(Bt) < 1e-15 ? 0 : Bt)).join(", ")}, ${Qn})`, Sn = pe !== void 0;
      if (K > 0 && Ze >= 0.08) {
        K <= (Sn ? pe : Fe ? Math.max(...Fe.map((Bt) => D(g(g(qe.at, qe.x, Bt[0]), qe.y, Bt[1]), st))) : xt) && v(p("The kernelCAD bend radius must be larger than the pipe"));
        const it = K * Math.tan(Ze / 2);
        Wr[$e - 1] += it, Wr[$e] += it, Ln[$e - 1][1] -= it, Ln[$e][0] += it, en.push(Ft(g(g(_[$e], De, -it), st, K), Mt, De, Tt, `revolve(${Sn ? `move2d(${ye(K)}, 0, ${Qn})` : Rn(K)}, ${ye(Ze * 180 / Math.PI)}, ${Se(Ze)})`));
      } else if (C.transitionMode === "round" && Ze >= Ae) {
        if (!Fe && pe === void 0 && !u.ring)
          return k();
        (Sn || !Fe || Fe.some((it) => D(g(g(qe.at, qe.x, it[0]), qe.y, it[1]), Mt) > 1e-9)) && en.push(Ft(_[$e], Mt, De, Tt, `revolve(intersect2d(${Sn ? Qn : Rn(0)}, move2d(${ye(cn / 2)}, 0, rectangle2d(${ye(cn)}, ${ye(2 * cn)}, true))), ${ye(Ze * 180 / Math.PI)}, ${Se(Ze)})`));
      } else {
        const it = I(g(De, Ye)), Bt = xt * Math.tan(Ze / 2) + xt / 10, er = (_n) => {
          const [La, Ra] = is(_n);
          return Ft(g(_[$e], _n, cn / 2), La, Ra, _n, `box(${ye(cn)}, ${ye(cn)}, ${ye(cn)})`);
        };
        Ln[$e - 1][1] += Bt, Ln[$e][0] -= Bt, Gn[$e - 1].push(er(it)), Gn[$e].push(er(it.map((_n) => -_n)));
      }
    }
    return X.some(($e, De) => Wr[De] > j($e) + 1e-9) && v(p("A leg of the kernelCAD rail is too short for its bends")), X.forEach(($e, De) => {
      const [Ye, Ze] = Ln[De], qe = Ze - Ye;
      if (qe < 1e-9)
        return;
      const { x: st, y: Mt, at: Tt } = Hn[De], Rn = B(st, Mt), Sn = D(Rn, oe[De]) > 0, it = pe !== void 0 ? (() => {
        const [Bt, er] = is(oe[De]);
        return Ft(g(_[De], oe[De], (Ye + Ze) / 2), Bt, er, oe[De], `cylinder(${ye(pe)}, ${ye(qe)})`);
      })() : Ft(g(g(_[De], Tt), oe[De], Sn ? Ye : Ze), st, Mt, Rn, `extrudeProfile(${ye(qe)}, ${Qn})`);
      en.push(Gn[De].length ? `subtract(${it}, ${Gn[De].join(", ")})` : it);
    }), te(en.length === 1 ? en[0] : `union(${en.join(", ")})`, void 0, en.length === 1 ? void 0 : { kind: "union", items: en });
  }
  const Be = { xy: [0, 0, 1], xz: [0, 1, 0], yz: [1, 0, 0] };
  function He(u, f) {
    if (typeof u == "string" && Be[u])
      return { normal: Be[u], origin: [0, 0, 0] };
    if (S(u) && typeof u.plane == "string" && Be[u.plane] && Object.keys(u).every((C) => C === "plane" || C === "offset")) {
      const C = Be[u.plane], k = E(u.offset ?? 0);
      return { normal: C, origin: C.map((g) => g * k) };
    }
    if (f === "mirror" && S(u) && u.normal !== void 0 && Object.keys(u).every((C) => C === "normal" || C === "origin")) {
      const C = J(u.normal);
      return Math.hypot(...C) < 1e-12 && v(p("Transform axis must be nonzero")), { normal: C, origin: J(u.origin) };
    }
    return m(`${f} plane`);
  }
  const et = (u, { normal: f, origin: C }) => C.every((k) => k === 0) ? `mirror(${Xe(f)}, ${u.source})` : `move(${Xe(C)}, mirror(${Xe(f)}, move(${Xe(C.map((k) => -k))}, ${u.source})))`, yt = (u, f, C, k) => u.expression ? new Ge([], void 0, C(u.expression)) : new Ge(u.contours.map((g) => {
    const D = g.map(f), j = P.get(g);
    return j && P.set(D, j), D;
  }), u.circle && k?.(u.circle));
  function dt(u, f, C, k) {
    const g = d(C, k === "extrude" ? ["twistAngle", "taperDeg", "symmetric", "faceLabels"] : ["twistAngle", "faceLabels"], k), D = E(g.twistAngle ?? 0), j = E(g.taperDeg ?? 0), I = g.symmetric === !0;
    if (f <= 0 && v(p("Expected a positive kernelCAD extrusion depth")), (D !== 0 || I) && j !== 0 || D !== 0 && I)
      return m(`${k} with two of twistAngle, taperDeg and symmetric`);
    let B;
    if (j !== 0) {
      Math.abs(j) >= 90 && v(p("Expected a kernelCAD taper between -90 and 90 degrees"));
      const K = f * Math.tan(j * Math.PI / 180);
      if (u.circle) {
        const X = u.circle.r - K;
        X <= 0 && v(p("The kernelCAD taper closes the profile")), B = `move(${Xe([u.circle.cx, u.circle.cy, f / 2])}, frustum(${ye(u.circle.r)}, ${ye(X)}, ${ye(f)}))`;
      } else {
        if (u.expression || u.contours.length !== 1 || u.contours[0].length > 256)
          return m(`${k} taperDeg of a profile with holes`);
        const X = Ol(u.contours[0], K);
        if (!X)
          return v(p("The kernelCAD taper closes the profile"));
        B = `loft([[${u.contours[0].map((oe) => Xe([oe[0], oe[1], 0])).join(", ")}], [${X.map((oe) => Xe([oe[0], oe[1], f])).join(", ")}]])`;
      }
    } else
      B = D === 0 ? `extrudeProfile(${ye(f)}, ${T(u)})` : `extrudeProfile(${ye(f)}, ${T(u)}, ${ye(D)}, ${Math.min(4096, Math.max(1, Math.ceil(Math.abs(D))))})`;
    const _ = te(I ? `move(${Xe([0, 0, -f / 2])}, ${B})` : B);
    for (const { name: K, from: X, to: oe } of u.labels) {
      const he = (me, ue) => [0, 1].map((pe) => me(X[pe], oe[pe]) + ue);
      h.push({ origin: _.source, name: K, edges: { within: { min: [...he(Math.min, -1e-3), -1e-3], max: [...he(Math.max, 1e-3), f + 1e-3] } } });
    }
    return an(_.source, g.faceLabels), _;
  }
  function an(u, f) {
    if (f !== void 0) {
      if (!S(f))
        return m("faceLabels");
      for (const [C, k] of Object.entries(f))
        h.push({ origin: u, name: C, face: St(k, "faceLabels") });
    }
  }
  function Mn(u, f) {
    if (En.test(u.source))
      return m(`${f} after a fillet, chamfer, shell or draft`);
    let C;
    try {
      C = yn({ version: yr, language: "brickwright-cad-script", parameters: {}, source: lo(u.source) }).shape;
    } catch {
      return m(`${f} of a part over the CAD Script limits`);
    }
    const k = Bs(C);
    return [...k.min, ...k.max].some((g) => g === void 0) ? m(`${f} of a cut or intersected solid whose bounds are not certain`) : { min: k.min, max: k.max };
  }
  const _r = { top: [2, 1, 0, 1], bottom: [2, -1, 0, 1], front: [1, -1, 0, 2], back: [1, 1, 0, 2], left: [0, -1, 1, 2], right: [0, 1, 1, 2] }, Go = (u, f, C, k) => k ? !1 : n.features ? !0 : m(typeof C == "string" && C in _r ? `shape.${f} on a solid other than a box or cylinder` : `${f} face ${typeof C == "string" ? C : "selector"}`);
  function Ho(u, f) {
    if (typeof f != "string" || !u.frame)
      return;
    const C = h.filter((K) => K.name === f && K.face && ra(u.source, K.origin, c)), k = C.length === 1 ? C[0].face : void 0, g = k && "side" in k ? k.side : f, D = _r[g];
    if (!D)
      return;
    const [j, I, B, _] = D;
    return { frame: u.frame, n: j, sign: I, ua: B, va: _ };
  }
  const Qo = (u, f, C) => u === 2 ? f > 0 ? C : `axisRotate([1, 0, 0], 180, ${C})` : u === 1 ? `axisRotate([1, 0, 0], ${f > 0 ? -90 : 90}, ${C})` : f > 0 ? `axisRotate([1, 1, 1], 120, ${C})` : `axisRotate([0, 0, 1], 90, axisRotate([1, 0, 0], -90, ${C}))`, Fr = (u, f, C, k) => Array.from({ length: k }, (g, D) => [u + C * Math.cos(2 * Math.PI * D / k), f + C * Math.sin(2 * Math.PI * D / k)]), Ia = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] }, vn = (u, f) => {
    if (typeof u == "string") {
      const k = /^([+-]?)([xyz])$/i.exec(u);
      return k ? Ia[k[2].toUpperCase()].map((g) => k[1] === "-" ? -g : g) : m(`${f} ${u}`);
    }
    const C = J(u);
    return Math.hypot(...C) < 1e-12 && v(p("Transform axis must be nonzero")), C;
  }, es = (u) => {
    const f = ["atX", "atY", "atZ"].map((C) => u[C] === void 0 ? void 0 : E(u[C]));
    return f.some((C) => C !== void 0) ? { at: f } : {};
  }, Pn = (u, f) => u[f] === void 0 ? {} : { [f]: E(u[f]) }, ja = { PLANE: "plane", CYLINDER: "cylinder", CYLINDRE: "cylinder", CONE: "cone", SPHERE: "sphere", TORUS: "torus" };
  function St(u, f) {
    if (u instanceof ht)
      return u.target !== "face" && u.target !== "any" ? m(`${f} face by a query for ${u.target}s`) : { query: u.ast };
    if (typeof u == "string") {
      if (u in _r)
        return { side: u };
      const j = /^@kc\[([^/\]]+)\/(?:face|edge)\/([^/\]]+)\]$/.exec(u), I = /^([A-Za-z][\w-]*)\.(.+)$/.exec(u);
      return j ? { label: j[2], ...j[1] === "base" ? {} : { owner: j[1] } } : I ? { label: I[2], owner: I[1] } : /^[\w-]+$/.test(u) ? { label: u } : m(`${f} at the named face '${u}'`);
    }
    const C = S(u) ? d(u, ["atX", "atY", "atZ", "containsPoint", "byNormal", "parallelTo", "parallel", "extreme", "minArea", "maxArea", "ofSurfaceType", "tolerance"], `${f} face`) : m(`${f} face`), k = C.parallelTo ?? C.parallel, g = { XY: [0, 0, 1], XZ: [0, 1, 0], YZ: [1, 0, 0] }, D = C.ofSurfaceType === void 0 ? void 0 : ja[String(C.ofSurfaceType)] ?? m(`${f} face of type ${String(C.ofSurfaceType)}`);
    return {
      ...es(C),
      ...C.containsPoint === void 0 ? {} : { contains: J(C.containsPoint) },
      ...C.byNormal === void 0 ? {} : { normal: vn(C.byNormal, `${f} face normal`) },
      ...k === void 0 ? {} : { parallel: typeof k == "string" && g[k] || vn(k, `${f} face`) },
      ...C.extreme === void 0 ? {} : { extreme: vn(C.extreme, `${f} face`) },
      ...Pn(C, "minArea"),
      ...Pn(C, "maxArea"),
      ...Pn(C, "tolerance"),
      ...D ? { surface: D } : {}
    };
  }
  const Oa = { LINE: "line", CIRCLE: "circle", ELLIPSE: "ellipse" };
  function Br(u, f, C) {
    if (u === void 0)
      return { all: !0 };
    if (u instanceof ht)
      return u.target === "edge" ? { query: u.ast } : { faces: [St(u, f)] };
    if (u instanceof Gs)
      return C && u.shape.source === C.source ? u.edges : m(`${f} edges selected on another shape`);
    if (typeof u == "string")
      return { faces: [St(u, f)] };
    if (!S(u))
      return m(`${f} edges chosen by a query object or an earlier selection`);
    if ("face" in u)
      return d(u, ["face"], `${f} edges`), { faces: (Array.isArray(u.face) ? u.face : [u.face]).map((_) => St(_, f)) };
    const k = d(u, ["atX", "atY", "atZ", "near", "within", "parallel", "parallelTo", "perpendicular", "perpendicularTo", "convex", "concave", "ofCurveType", "tolerance", "angleTolerance", "ofFace"], `${f} edges`), g = k.parallel ?? k.parallelTo, D = k.perpendicular ?? k.perpendicularTo, j = k.ofCurveType === void 0 ? void 0 : Oa[String(k.ofCurveType)] ?? m(`${f} edges of type ${String(k.ofCurveType)}`);
    for (const _ of ["convex", "concave"])
      if (k[_] !== void 0 && typeof k[_] != "boolean")
        return m(`${f} edges option ${_}`);
    const I = k.convex !== void 0 ? k.convex : k.concave !== void 0 ? !k.concave : void 0;
    if (k.convex !== void 0 && k.concave !== void 0 && k.convex === k.concave)
      return m(`${f} edges both convex and concave`);
    let B;
    if (k.within !== void 0) {
      const _ = d(k.within, ["min", "max", "xMin", "xMax", "yMin", "yMax", "zMin", "zMax"], `${f} edges within`), K = (X, oe) => _[X] !== void 0 ? J(_[X]) : ["x", "y", "z"].map((he) => _[he + oe] === void 0 ? void 0 : E(_[he + oe]));
      B = { min: K("min", "Min"), max: K("max", "Max") };
    }
    return {
      ...es(k),
      ...g === void 0 ? {} : { parallel: vn(g, `${f} edges along`) },
      ...D === void 0 ? {} : { perpendicular: vn(D, `${f} edges across`) },
      ...I === void 0 ? {} : { convex: I },
      ...j ? { curve: j } : {},
      ...Pn(k, "tolerance"),
      ...Pn(k, "angleTolerance"),
      ...B ? { within: B } : {},
      ...k.ofFace === void 0 ? {} : { ofFace: St(k.ofFace, f) }
    };
  }
  function Da(u, f, C) {
    const k = `shape.${f}`, g = e.slice(0, i).split(`
`).length, D = (B) => {
      const _ = E(B);
      return _ >= 0.01 && _ <= 1e4 || v(p("Fillet and chamfer sizes must be between 0.01 and 10000 mm")), _;
    };
    if (f === "draft") {
      const B = d(C[1], ["face", "neutralPlane", "pullDir"], k), _ = E(C[0]);
      if (Math.abs(_) >= 0.01 && Math.abs(_) <= 89 || v(p("The draft angle must be between 0.01 and 89 degrees, or negative to tilt the other way")), B.face === void 0)
        return m(`${k} without a face`);
      c.push({ operation: f, source: u.source, line: g, draft: { angle: _, faces: (Array.isArray(B.face) ? B.face : [B.face]).map((K) => St(K, k)), ...B.neutralPlane === void 0 ? {} : { neutral: St(B.neutralPlane, k) }, ...B.pullDir === void 0 ? {} : { pull: vn(B.pullDir, `${k} pull direction`) } } });
    } else if (f === "shell") {
      const B = d(C[1], ["face", "direction", "closed"], k);
      if (B.direction !== void 0 && B.direction !== "inward" && B.direction !== "outward")
        return m(`${k} direction ${String(B.direction)}`);
      if (B.face === void 0 != (B.closed === !0))
        return m(`${k} without an open face`);
      c.push({ operation: f, source: u.source, wall: D(C[0]), open: B.face === void 0 ? [] : (Array.isArray(B.face) ? B.face : [B.face]).map((_) => St(_, k)), ...B.direction === "outward" ? { outward: !0 } : {}, line: g });
    } else if (Array.isArray(C[0])) {
      const B = f === "fillet" ? "radius" : "distance";
      C[0].length || v(p("Expected a bounded kernelCAD array")), c.push({ operation: f, source: u.source, line: g, groups: C[0].map((_) => {
        const K = d(_, ["edges", B], `${k} group`);
        return { size: D(K[B]), edges: Br(K.edges, k, u) };
      }) });
    } else {
      if (S(C[0]) || f === "fillet" && C.length > 2)
        return m(`${k} with a radius that changes along the edge`);
      let B;
      if (C[2] !== void 0) {
        const _ = d(C[2], ["distance2", "angleDeg", "face"], k);
        if (_.distance2 === void 0 == (_.angleDeg === void 0))
          return m(`${k} without one second leg`);
        const K = _.face ?? (typeof C[1] == "string" ? C[1] : S(C[1]) && Object.keys(C[1]).length === 1 ? C[1].face : void 0);
        if (K === void 0 || Array.isArray(K))
          return m(`${k} with two legs and no face to measure on`);
        B = { ..._.distance2 !== void 0 ? { distance2: D(_.distance2) } : { angle: E(_.angleDeg) }, on: St(K, k) };
      }
      c.push({ operation: f, source: u.source, line: g, groups: [{ size: D(C[0]), edges: Br(C[1], k, u) }], ...B ? { leg: B } : {} });
    }
    c.length > 64 && v(p("kernelCAD array limit exceeded"), void 0, "resource-limit");
    const j = c.at(-1).groups, I = f !== "shell" && f !== "draft" && j?.length === 1 && ("all" in j[0].edges || Object.keys(j[0].edges).every((B) => ["parallel", "convex", "tolerance", "angleTolerance"].includes(B)));
    return te(ro(c.length - 1), u.color, void 0, I ? u.frame : void 0);
  }
  function ts(u, f) {
    return c.push({ operation: f.pad ? "pad" : "cut", source: u.source, line: e.slice(0, i).split(`
`).length, place: f }), c.length > 64 && v(p("kernelCAD array limit exceeded"), void 0, "resource-limit"), te(ro(c.length - 1), u.color, void 0, f.pad ? void 0 : u.frame);
  }
  const Qt = (u) => u instanceof ht ? u : m("query argument");
  function zr(u, f, C) {
    const k = (j) => typeof j == "string" ? j : m(`query ${u} argument`), g = (j) => new ht("any", j), D = (j) => j === void 0 ? {} : { kind: qs.find((I) => I === j) ?? m("query kind") };
    if (C) {
      if (u === "asLenient")
        return new ht(C.target, C.ast, !0);
      if (u === "toString")
        return zl(C);
      if (u === "toJSON")
        return H({ _kind: "kc.query", target: C.target, ast: C.ast, ...C.lenient ? { lenient: !0 } : {} });
      if (u === "nth")
        return new ht(C.target, { op: "nthElement", query: C.ast, index: E(f[0]) }, C.lenient);
      const j = Qt(f[0]).ast;
      return new ht(C.target, u === "minus" ? { op: "subtraction", a: C.ast, b: j } : { op: u === "and" ? "intersection" : "union", queries: [C.ast, j] }, C.lenient);
    }
    if (qs.some((j) => j === u))
      return Bl(u, f.map(Qt));
    switch (u) {
      case "nothing":
        return g({ op: "nothing" });
      case "everything": {
        const j = D(f[0]).kind;
        return j ? new ht(j, { op: "everything", kind: j }) : m("query kind");
      }
      case "createdBy":
      case "newSince":
      case "derivedFrom":
        return g({ op: u, id: k(f[0]), ...D(f[1]) });
      case "ownedByPart":
        return g({ op: u, query: Qt(f[0]).ast });
      case "ownerPart":
        return new ht("part", { op: u, query: Qt(f[0]).ast });
      case "union":
      case "intersection": {
        const j = f.map(Qt);
        return j.length ? new ht(j[0].target, { op: u, queries: j.map((I) => I.ast) }) : m(`query ${u} of nothing`);
      }
      case "subtraction": {
        const [j, I] = [Qt(f[0]), Qt(f[1])];
        return new ht(j.target, { op: u, a: j.ast, b: I.ast });
      }
      case "containsPoint":
        return g({ op: u, query: { op: "nothing" }, point: J(f[0]) });
      case "closestTo":
        return g({ op: u, query: { op: "nothing" }, point: J(f[0]), ...f[1] === void 0 ? {} : { k: E(f[1]) } });
      case "geometryType":
        return g({ op: u, query: { op: "nothing" }, geomType: k(f[0]) });
      case "withLabel":
        return g({ op: u, query: { op: "nothing" }, label: k(f[0]) });
      case "withFeatureName":
        return g({ op: u, query: { op: "nothing" }, name: k(f[0]) });
      case "nthElement": {
        const j = Qt(f[0]);
        return new ht(j.target, { op: u, query: j.ast, index: E(f[1]) });
      }
      case "fromString":
        return g({ op: u, ref: k(f[0]) });
      default:
        return m(`query ${u}`);
    }
  }
  const Xn = (u) => u instanceof ht ? Xn(zr("toJSON", [], u)) : Array.isArray(u) ? u.map(Xn) : S(u) ? Object.fromEntries(Object.entries(u).map(([f, C]) => [f, Xn(C)])) : u == null || ["number", "string", "boolean"].includes(typeof u) ? u : m("JSON.stringify of a shape"), ns = /* @__PURE__ */ new Map();
  function Ta(u) {
    const f = d(u[1], ["thickness", "kFactor", "faceLabels"], "sheetMetal");
    if (!(u[0] instanceof Ge))
      return m("sheetMetal of something other than a closed profile");
    const C = E(f.kFactor);
    C >= 0 && C <= 1 || v(p("The K-factor must be between 0 (inside) and 1 (outside)."));
    const k = dt(u[0], E(f.thickness), void 0, "sheetMetal");
    return ns.set(k.source, C), k;
  }
  function Na(u, f) {
    const C = e.slice(0, i).split(`
`).length;
    if (!S(f[0]) || Object.keys(f[0]).length !== 1 || f[0].atX === void 0 && f[0].atY === void 0)
      return m("shape.bend at something other than { atX } or { atY }");
    const k = f[0].atX !== void 0 ? "x" : "y", g = E(f[0].atX ?? f[0].atY), D = E(f[1]), j = E(f[2]);
    let I = u.source, B = !0;
    for (let K = En.exec(I); K; K = En.exec(I)) {
      const X = c[Number(K[1])];
      X.bend && (B = !1), I = X.source;
    }
    const _ = [...ns].filter(([K]) => I.includes(K));
    return _.length !== 1 ? m("shape.bend of something other than one sheetMetal() blank") : (c.push({ operation: "bend", source: u.source, line: C, bend: { axis: k, at: g, angle: D, radius: j, kFactor: _[0][1], first: B } }), c.length > 64 && v(p("kernelCAD array limit exceeded"), void 0, "resource-limit"), te(ro(c.length - 1), u.color));
  }
  function rt(u, f) {
    ++r > Ke.callDepth && v(p("kernelCAD call depth exceeded"), void 0, "resource-limit");
    try {
      if (u instanceof Un) {
        const g = new tn(u.scope);
        if (u.node.id && g.values.set(u.node.id.name, u), u.node.params.forEach((j, I) => {
          j.type === "RestElement" ? re(j.argument, f.slice(I), g) : re(j, f[I], g);
        }), u.node.body.type !== "BlockStatement")
          return G(u.node.body, g);
        const D = Y(u.node.body.body, g);
        return D instanceof co ? D.value : void 0;
      }
      if (!(u instanceof nt))
        return m("call target");
      const C = u.path, k = u.receiver;
      if (C.startsWith("Math.")) {
        const D = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, trunc: Math.trunc, sign: Math.sign, min: Math.min, max: Math.max, pow: Math.pow, hypot: Math.hypot, exp: Math.exp, log: Math.log, log2: Math.log2, log10: Math.log10, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh }[C.slice(5)];
        if (!D)
          return m(C);
        if ((C === "Math.min" || C === "Math.max") && f.some((j) => j instanceof un)) {
          const j = f.filter((K) => !(K instanceof un)).map(V), I = f.filter((K) => K instanceof un), B = C === "Math.min", _ = B ? Math.min(...j) : Math.max(...j);
          return j.length && I.every((K) => B ? K.lower >= _ : K.upper <= _) ? _ : new un(B ? Math.min(_, ...I.map((K) => K.lower)) : Math.max(_, ...I.map((K) => K.lower)), B ? Math.min(_, ...I.map((K) => K.upper)) : Math.max(_, ...I.map((K) => K.upper)));
        }
        return D(...f.map(V));
      }
      if (C.startsWith("q."))
        return zr(C.slice(2), f);
      if (C.startsWith("Query."))
        return zr(C.slice(6), f, k);
      switch (C) {
        case "JSON.stringify":
          return f.length !== 1 ? m("JSON.stringify options") : JSON.stringify(Xn(f[0]));
        case "JSON.parse": {
          if (f.length !== 1 || typeof f[0] != "string")
            return m("JSON.parse options");
          let g;
          try {
            g = JSON.parse(f[0]);
          } catch {
            return v(p("kernelCAD source threw an error"));
          }
          return H(g);
        }
        case "spring": {
          const g = d(f[0], ["length", "coilRadius", "wireRadius", "turns", "axis", "endStyle", "pointsPerTurn"], "spring"), [D, j, I, B] = ["length", "coilRadius", "wireRadius", "turns"].map((Ue) => E(g[Ue])), _ = g.axis ?? "Z", K = D / B;
          if (D > 0 && I > 0 && B > 0 && j > I || v(p("Expected a kernelCAD spring with positive sizes and a wire thinner than its coil")), g.endStyle !== void 0 && g.endStyle !== "open" || !["X", "Y", "Z"].includes(_))
            return m("spring option endStyle or axis");
          const X = Math.atan(K / (2 * Math.PI * j));
          if (K * Math.cos(X) <= 2 * I)
            return m("spring whose coils touch");
          const oe = Math.ceil(B * 3 - 1e-9), he = B / oe, me = Math.max(2, Math.ceil(he * 24 - 1e-9)), ue = (Ue) => Math.sqrt(Ue / Math.sin(Ue)), pe = ue(2 * Math.PI * he / me), Oe = I * ue(Math.PI / 10);
          if (oe > 400)
            return m("spring with more than 133 turns");
          const Se = Array.from({ length: 20 }, (Ue, ze) => {
            const ve = 2 * Math.PI * ze / 20, Me = j + Oe * Math.cos(ve), Te = -Oe * Math.sin(ve) * Math.sin(X), Ne = Oe * Math.sin(ve) * Math.cos(X);
            return [Math.hypot(Me, Te) * pe - j, Ne - K * Math.atan2(Te, Me) / (2 * Math.PI)];
          }), Ae = ce(Se, { radius: j, pitch: K, turns: he, start: 0 }, 10), Le = Array.from({ length: oe }, (Ue, ze) => ze ? `move([0, 0, ${Jn(ze * he * K)}], axisRotate([0, 0, 1], ${Jn(ze * he * 360)}, ${Ae}))` : Ae), _e = Le.length === 1 ? Ae : `union(${Le.join(", ")})`;
          return te(_ === "Z" ? _e : _ === "X" ? `axisRotate([0, 1, 0], 90, ${_e})` : `axisRotate([1, 0, 0], -90, ${_e})`);
        }
        case "selectEdges": {
          if (!n.features)
            return m("selectEdges");
          const g = Q(f[0]);
          return new Gs(g, Br(f[1], "selectEdges", g));
        }
        case "Array": {
          if (f.length !== 1 || typeof f[0] != "number")
            return ee([...f]);
          const g = f[0];
          return (!Number.isInteger(g) || g < 0 || g > Ke.arrayItems) && v(p("kernelCAD array limit exceeded"), void 0, "resource-limit"), Array.from({ length: g }, () => {
          });
        }
        case "Number":
          return Number(f[0]);
        case "String":
          return String(f[0]);
        case "Number.isFinite":
          return typeof f[0] == "number" && Number.isFinite(f[0]);
        case "Array.isArray":
          return Array.isArray(f[0]);
        case "Array.from": {
          const g = f[0];
          if (!S(g) || typeof g.length != "number")
            return m("Array.from source");
          const D = E(g.length);
          return (D < 0 || D > Ke.arrayItems) && v(p("kernelCAD array limit exceeded"), void 0, "resource-limit"), Array.from({ length: D }, (j, I) => f[1] === void 0 ? void 0 : rt(f[1], [void 0, I]));
        }
        case "Object.entries":
          return S(f[0]) ? Object.entries(f[0]).map(([g, D]) => [g, D]) : m("Object.entries source");
        case "Object.keys":
          return S(f[0]) ? Object.keys(f[0]) : m("Object.keys source");
        case "Object.values":
          return S(f[0]) ? Object.values(f[0]) : m("Object.values source");
        case "meta":
          if (!S(f[0]))
            return m("meta arguments");
          w = f[0];
          return;
        case "presets":
          return;
        case "param": {
          const g = f[0];
          if (typeof g != "string")
            return m("param name");
          const D = Object.hasOwn(t, g) ? t[g] : f[1];
          if (!["number", "string", "boolean"].includes(typeof D))
            return m("param default");
          const j = S(f[2]) ? f[2] : void 0;
          return typeof D == "number" && j && (typeof j.min == "number" && D < j.min || typeof j.max == "number" && D > j.max) && v(p`kernelCAD parameter “${g}” is outside its declared range`), M[g] = D, D;
        }
        case "params": {
          if (!S(f[0]))
            return m("params declaration");
          const g = z();
          for (const [D, j] of Object.entries(f[0])) {
            const I = Object.hasOwn(t, D) ? t[D] : S(j) ? j.default : j;
            if (!["number", "string", "boolean"].includes(typeof I))
              return m("params default");
            M[D] = I, g[D] = I;
          }
          return g;
        }
        case "Promise.all":
          return f[0];
        case "Promise.resolve":
          return f[0];
        case "assembly":
          return new zn(typeof f[0] == "string" ? f[0] : "model");
        case "box": {
          const [g, D, j] = f.slice(0, 3).map(E);
          (g === 0 || D === 0 || j === 0) && v(p("Expected nonzero kernelCAD box dimensions"));
          const I = f[4] === void 0 ? void 0 : d(f[4], ["faceLabels"], "box").faceLabels, B = `box(${ye(Math.abs(g))}, ${ye(Math.abs(D))}, ${ye(Math.abs(j))})`, _ = [g, D, j], K = f[3] === !0 ? { min: _.map((oe) => -Math.abs(oe) / 2), max: _.map((oe) => Math.abs(oe) / 2) } : { min: _.map((oe) => Math.min(0, oe)), max: _.map((oe) => Math.max(0, oe)) }, X = te(f[3] === !0 ? B : `move(${Xe([g / 2, D / 2, j / 2])}, ${B})`, void 0, void 0, K);
          return l.push(Pl(K.min, K.max, X.source)), an(X.source, I), X;
        }
        case "cylinder": {
          const g = E(f[0]), D = E(f[1]);
          (g <= 0 || D <= 0) && v(p("Expected positive kernelCAD cylinder dimensions")), S(f[2]) && m("cylinder options in the segments argument");
          const j = f[3] === void 0 ? void 0 : d(f[3], ["faceLabels"], "cylinder").faceLabels, I = te(`move([0, 0, ${ye(g / 2)}], cylinder(${ye(D)}, ${ye(g)}))`, void 0, void 0, { min: [-D, -D, 0], max: [D, D, g] });
          return an(I.source, j), l.push({ origin: I.source, labels: [["top", g, 1], ["bottom", 0, -1]].map(([B, _, K]) => ({ owners: [], slot: `side:${B}`, patch: { kind: "plane", origin: [0, 0, _], normal: [0, 0, K] } })) }), I;
        }
        case "sphere": {
          const g = E(f[0]);
          return g <= 0 && v(p("Expected a positive kernelCAD sphere radius")), te(`sphere(${ye(g)}, ${Ke.defaultSegments})`);
        }
        case "torus": {
          const g = E(f[0]), D = E(f[1]);
          return (g <= D || D <= 0) && v(p("Expected a kernelCAD torus with a positive tube inside its ring")), f[2] === void 0 ? te(`torus(${ye(g)}, ${ye(D)})`) : te(`revolve(${T(new Ge([Fr(g, 0, D, b(f[2]))]))}, 360)`);
        }
        case "extrudePolygon": {
          const g = R(f[0]).map((j) => J(j, 2)), D = E(f[1]);
          return dt(new Ge([g]), D, f[2], "extrudePolygon");
        }
        case "extrudeRect": {
          const [g, D, j] = f.slice(0, 3).map(E);
          return dt(new Ge([], void 0, `rectangle2d(${ye(g)}, ${ye(D)}, true)`), j, f[3], "extrudeRect");
        }
        case "extrudeCircle": {
          const [g, D] = f.slice(0, 2).map(E);
          return dt(new Ge([], void 0, `circle2d(${ye(g)}, ${Ke.defaultSegments})`), D, f[2], "extrudeCircle");
        }
        case "sheetMetal":
          return Ta(f);
        case "path":
          return new ao();
        case "union": {
          const g = f.flat().map(Q);
          return g.length || v(p("Expected kernelCAD solid geometry")), g.length === 1 ? g[0] : rt(new nt("Shape.union", g[0]), g.slice(1));
        }
        case "dfmSpec":
        case "setCameraTarget":
        case "setCameraDistance":
        case "setRenderEnvironment":
        case "animationView":
          a.add(p`Ignored kernelCAD metadata ${C}()`);
          return;
        case "spurGear": {
          const g = d(f[0], ["module", "teeth", "faceWidth", "bore", "backlash", "pressureAngle", "faceLabels"], "spurGear"), D = E(g.faceWidth), j = E(g.bore ?? 0), I = `spurGear2d(${ye(E(g.module))}, ${ye(E(g.teeth))}, ${ye(E(g.pressureAngle ?? 20))}, ${ye(E(g.backlash ?? 0.05 * E(g.module)))})`;
          return D > 0 || v(p("Expected a positive kernelCAD extrusion depth")), te(`extrudeProfile(${ye(D)}, ${j > 0 ? `subtract2d(${I}, circle2d(${ye(j / 2)}, ${Ke.defaultSegments}))` : I})`);
        }
        case "sketch.text": {
          if (typeof f[0] != "string" || !f[0].trim())
            return m("sketch.text content");
          const g = d(f[1], ["size", "align", "position", "rotation"], "sketch.text"), D = E(g.size), j = g.align === void 0 ? "left" : String(g.align), [I, B] = g.position === void 0 ? [0, 0] : J(g.position, 2);
          return (D <= 0 || !["left", "center", "right"].includes(j)) && v(p("Invalid kernelCAD text size or alignment")), a.add(p("Text is drawn in CrispCAD’s own sans font; letter shapes and widths can differ from kernelCAD’s")), new Ge([], void 0, `move2d(${ye(I)}, ${ye(B)}, rotate2d(${ye(E(g.rotation ?? 0))}, text2d(${JSON.stringify(f[0])}, ${ye(D)}, "sans", "${j}", "baseline", 1, 8)))`);
        }
        case "rib": {
          const g = Q(f[0]), D = R(f[1]).map((_) => J(_, 2)), j = d(f[2], ["thickness", "height", "startZ"], "rib"), I = E(j.startZ ?? 0);
          (D.length < 2 || !(E(j.thickness) > 0 && E(j.height) > 0)) && v(p("Invalid kernelCAD rib"));
          const B = Dl(D, E(j.thickness));
          return B ? rt(new nt("Shape.union", g), [te(`move(${Xe([0, 0, I])}, extrudeProfile(${ye(E(j.height))}, ${T(new Ge([B]))}))`)]) : m("rib with a bend too sharp to mitre");
        }
        // helix(): the rail points as the source builds them, remembered as a helix for sweep(rail, {spine:'helix'}).
        case "helix": {
          const g = d(f[0], ["radius", "pitch", "turns", "axis", "pointsPerTurn", "startAngle"], "helix"), D = E(g.radius), j = E(g.pitch), I = E(g.turns), B = g.pointsPerTurn === void 0 ? 32 : E(g.pointsPerTurn), _ = g.startAngle === void 0 ? 0 : E(g.startAngle), K = g.axis === void 0 ? "Z" : String(g.axis);
          if (D > 0 && j > 0 && I > 0 && B >= 1 || v(p("Expected a kernelCAD helix with positive radius, pitch and turns")), K !== "Z")
            return m("helix axis other than Z");
          const X = Math.round(I * B) + 1;
          if (X > 4096)
            return m("helix with more than 4,096 rail points");
          const oe = Array.from({ length: X }, (he, me) => {
            const ue = 2 * Math.PI * me / B + _;
            return [D * Math.cos(ue), D * Math.sin(ue), j * me / B];
          });
          return ne.set(oe, { radius: D, pitch: j, turns: I, start: _ }), oe;
        }
        case "extrudeRoundedRect": {
          const [g, D, j, I] = f.slice(0, 4).map(E), B = d(f[4], ["axis", "twistAngle", "faceLabels"], "extrudeRoundedRect"), _ = B.axis === void 0 ? "z" : B.axis;
          if (B.twistAngle !== void 0 && E(B.twistAngle) !== 0 && m("extrudeRoundedRect twistAngle"), _ !== "x" && _ !== "y" && _ !== "z")
            return m(`extrudeRoundedRect axis ${String(_)}`);
          (g <= 0 || D <= 0 || I <= 0 || j < 0) && v(p("Invalid kernelCAD rounded rectangle"));
          const K = Math.min(j, Math.min(g, D) / 2 * 0.9999), X = K === 0 ? `extrudeProfile(${ye(I)}, rectangle2d(${ye(g)}, ${ye(D)}, true))` : `extrudeProfile(${ye(I)}, offset2d(${ye(K)}, 1, ${Ke.defaultSegments}, rectangle2d(${ye(g - 2 * K)}, ${ye(D - 2 * K)}, true)))`;
          return te(_ === "z" ? X : _ === "x" ? `axisRotate([1, 1, 1], 120, ${X})` : `axisRotate([1, 0, 0], -90, ${X})`);
        }
        // Mask prisms: a polygon extruded by the span between two bounds, then turned onto its view.
        case "prismSide":
        case "prismSideY":
        case "prismFront":
        case "prismPlan": {
          const g = R(f[0]).map((K) => J(K, 2));
          g.length < 3 && v(p("kernelCAD path needs at least three points"));
          const D = C === "prismSide" ? f[1] === void 0 ? 1200 : E(f[1]) : 0, [j, I] = C === "prismSide" ? [-D, D] : [E(f[1]), E(f[2])];
          I - j > 0 || v(p("Expected a positive kernelCAD extrusion depth"));
          const B = te(`extrudeProfile(${ye(I - j)}, ${T(new Ge([g]))})`);
          if (C === "prismPlan")
            return te(`move(${Xe([0, 0, j])}, ${B.source})`);
          const _ = we(B, [1, 0, 0], 90);
          return te(C === "prismFront" ? `move(${Xe([j, 0, 0])}, ${we(_, [0, 0, 1], 90).source})` : `move(${Xe([0, I, 0])}, ${_.source})`);
        }
        case "filletPolygon": {
          const g = R(f[0]).map((B) => J(B, 2)), D = E(f[1]), j = d(f[2], ["segments"], "filletPolygon"), I = j.segments === void 0 ? 8 : Math.max(1, Math.min(64, Math.round(E(j.segments))));
          return D < 0 && v(p("Invalid kernelCAD fillet radius")), fe(g, D, I);
        }
      }
      if (k instanceof ao) {
        const g = k.contours, D = () => {
          const j = g.at(-1);
          return j?.length || v(p("kernelCAD path needs moveTo first")), k.starts.at(-1).push(j.length - 1), j;
        };
        switch (C) {
          case "PathBuilder.moveTo":
            return g.push([[E(f[0]), E(f[1])]]), k.starts.push([]), k.tangent = void 0, k;
          case "PathBuilder.lineTo": {
            const j = D(), I = j.at(-1), B = [E(f[0]), E(f[1])];
            return Math.hypot(B[0] - I[0], B[1] - I[1]) > 1e-12 && (k.tangent = [B[0] - I[0], B[1] - I[1]]), j.push(B), k;
          }
          case "PathBuilder.threePointsArc": {
            const j = D(), I = j.at(-1), B = [E(f[0]), E(f[1])], _ = [E(f[2]), E(f[3])];
            j.push(...ke(I, B, _));
            const K = [B[0] - I[0], B[1] - I[1]], X = [_[0] - I[0], _[1] - I[1]], oe = [B[0] - _[0], B[1] - _[1]], he = Math.atan2(X[0] * oe[1] - X[1] * oe[0], X[0] * oe[0] + X[1] * oe[1]), me = Math.cos(he), ue = Math.sin(he);
            return k.tangent = [K[0] * me - K[1] * ue, K[0] * ue + K[1] * me], k;
          }
          case "PathBuilder.spline":
          case "PathBuilder.nurbsSegment":
          case "PathBuilder.smoothSpline": {
            const j = D(), I = j.at(-1), B = C.slice(12), _ = (oe) => oe === void 0 ? void 0 : J(oe, 2);
            let K, X;
            if (B === "smoothSpline") {
              const oe = d(f[2], ["startTangent", "endTangent"], B), he = [E(f[0]), E(f[1])], me = Math.hypot(he[0] - I[0], he[1] - I[1]) / 4, ue = (Se) => {
                const Ae = Math.hypot(Se[0], Se[1]);
                return Ae > 1e-9 ? Se.map((Le) => Le / Ae) : v(p("Transform axis must be nonzero"));
              }, pe = ue(_(oe.startTangent) ?? k.tangent ?? [1, 0]), Oe = ue(_(oe.endTangent) ?? [1, 0]);
              me < 1e-9 && v(p("A kernelCAD arc needs two different end points")), K = Vl(I, [I[0] + pe[0] * me, I[1] + pe[1] * me], [he[0] - Oe[0] * me, he[1] - Oe[1] * me], he), X = Oe;
            } else {
              const oe = R(f[0]).map((ue) => J(ue, 2)), he = d(f[1], B === "spline" ? ["startTangent", "endTangent", "tension"] : ["degree", "weights", "knots"], `path.${B}`);
              (!oe.length || Math.hypot(oe[0][0] - I[0], oe[0][1] - I[1]) > 1e-6) && v(p("A kernelCAD spline must start where the path is")), oe.length > 512 && v(p("kernelCAD array limit exceeded"), void 0, "resource-limit");
              const me = (ue) => ue === void 0 ? void 0 : R(ue).map(E);
              K = B === "spline" ? Jl(oe, _(he.startTangent), _(he.endTangent)) : ql(oe, he.degree === void 0 ? 3 : E(he.degree), me(he.weights), me(he.knots));
            }
            return K ? (j.push(...Yl(K)), k.tangent = X, k) : m(`path.${B} with these points`);
          }
          case "PathBuilder.sagittaArc":
          case "PathBuilder.bulgeArc":
          case "PathBuilder.radiusArc":
          case "PathBuilder.tangentArc":
          case "PathBuilder.bezierTo":
          case "PathBuilder.quadraticTo":
          case "PathBuilder.ellipseArc": {
            const j = D(), I = j.at(-1), B = C.slice(12);
            let _;
            if (B === "bezierTo" || B === "quadraticTo")
              _ = El([I, ...f.slice(0, B === "bezierTo" ? 3 : 2).map((K) => J(K, 2))]);
            else {
              const K = [E(f[0]), E(f[1])];
              if (Math.hypot(K[0] - I[0], K[1] - I[1]) < 1e-9 && v(p("A kernelCAD arc needs two different end points")), B === "tangentArc")
                k.tangent || v(p("kernelCAD tangentArc needs a segment before it")), _ = Sl(I, K, k.tangent);
              else if (B === "ellipseArc") {
                const X = d(f[4], ["rotationDeg", "largeArc", "clockwise"], "ellipseArc"), oe = E(f[2]), he = E(f[3]);
                (oe <= 0 || he <= 0) && v(p("Expected positive kernelCAD ellipse radii")), _ = Cl(I, K, oe, he, E(X.rotationDeg ?? 0), X.largeArc === !0, X.clockwise === !0);
              } else
                _ = B === "sagittaArc" ? Uo(I, K, E(f[2])) : B === "bulgeArc" ? $l(I, K, E(f[2])) : kl(I, K, E(f[2]));
              if (!_)
                return v(p("The radius of a kernelCAD radiusArc is smaller than half its chord"));
            }
            return j.push(..._.points), k.tangent = _.tangent, k;
          }
          case "PathBuilder.ellipse": {
            const [j, I, B, _] = f.slice(0, 4).map(E), K = d(f[4], ["rotationDeg"], "ellipse");
            return (B <= 0 || _ <= 0) && v(p("Expected positive kernelCAD ellipse radii")), new Ge([Al(j, I, B, _, E(K.rotationDeg ?? 0), Ke.defaultSegments)]);
          }
          case "PathBuilder.slot": {
            const j = d(f[2], ["width", "centerDistance", "length", "angleDeg"], "slot"), I = E(j.width);
            j.length === void 0 == (j.centerDistance === void 0) && v(p("A kernelCAD slot takes either centerDistance or length"));
            const B = j.length === void 0 ? E(j.centerDistance) : E(j.length) - I;
            return I > 0 && B > 0 || v(p("Expected a kernelCAD slot longer than it is wide")), new Ge([Il(E(f[0]), E(f[1]), I, B, E(j.angleDeg ?? 0))]);
          }
          case "PathBuilder.label": {
            const j = g.at(-1), I = k.starts.at(-1)?.at(-1), B = I === void 0 ? void 0 : j?.[I], _ = j?.at(-1);
            return typeof f[0] == "string" && B && _ && k.labels.push({ name: f[0], from: [...B], to: [..._] }), k;
          }
          case "PathBuilder.close": {
            const j = g.map((I, B) => {
              const _ = I.slice(), K = k.starts[B].slice();
              return _.length > 1 && Math.hypot(_[0][0] - _.at(-1)[0], _[0][1] - _.at(-1)[1]) < 1e-9 ? _.pop() : K.push(_.length - 1), _.length < 3 && v(p("kernelCAD path needs at least three points")), K.length < _.length && P.set(_, K), _;
            });
            return j.length || v(p("kernelCAD path needs moveTo first")), new Ge(j, void 0, void 0, [...k.labels]);
          }
          case "PathBuilder.circle": {
            const [j, I, B] = f.slice(0, 3).map(E);
            return B <= 0 && v(p("Expected a positive kernelCAD circle radius")), new Ge([Fr(j, I, B, b(f[3]))], f[3] === void 0 ? { cx: j, cy: I, r: B } : void 0);
          }
        }
        return m(C.replace("PathBuilder.", "path."));
      }
      if (k instanceof Ge) {
        switch (C) {
          // A sweep along an exact helix is a screw motion of the section (the source places it, then turns it
          // about Z while it rises pitch per turn). A transverse section (in XY, origin on the axis) is a twisted
          // extrusion; an axial one (x radial from the helix start point, y along the axis) is written as the
          // swept polyhedron, in pieces within the polyhedron limits.
          case "Sketch.sweep": {
            const g = d(f[1], ["spine", "section", "bendRadius", "transitionMode", "frenet", "faceLabels"], "sweep"), D = Array.isArray(f[0]) ? ne.get(f[0]) : void 0;
            if (g.spine !== "helix" || !D)
              return Ve(k, f[0], g);
            const j = g.section === void 0 ? "axial" : String(g.section), I = D.pitch * D.turns, B = D.start * 180 / Math.PI;
            return j === "transverse" ? te(`axisRotate([0, 0, 1], ${ye(B)}, extrudeProfile(${ye(I)}, ${T(k)}, ${ye(360 * D.turns)}, ${Math.min(4096, Math.max(1, Math.ceil(D.turns * 360)))}))`) : (j !== "axial" && v(p("Expected a kernelCAD sweep section of axial or transverse")), k.expression || k.circle || k.contours.length !== 1 || k.contours[0].length > 64 ? m("axial helix sweep of a profile with holes or over 64 points") : te(ce(k.contours[0], D)));
          }
          case "Sketch.extrude":
            return dt(k, E(f[0]), f[1], "extrude");
          case "Sketch.translate": {
            const g = E(f[0]), D = E(f[1]);
            return yt(k, (j) => [j[0] + g, j[1] + D], (j) => `move2d(${ye(g)}, ${ye(D)}, ${j})`, (j) => ({ ...j, cx: j.cx + g, cy: j.cy + D }));
          }
          case "Sketch.rotate": {
            const g = E(f[0]), [D, j] = f[1] === void 0 ? [0, 0] : J(f[1], 2), I = Math.cos(g * Math.PI / 180), B = Math.sin(g * Math.PI / 180), _ = (K, X) => [D + (K - D) * I - (X - j) * B, j + (K - D) * B + (X - j) * I];
            return yt(k, (K) => _(K[0], K[1]), (K) => `move2d(${ye(D)}, ${ye(j)}, rotate2d(${ye(g)}, move2d(${ye(-D)}, ${ye(-j)}, ${K})))`, (K) => {
              const [X, oe] = _(K.cx, K.cy);
              return { ...K, cx: X, cy: oe };
            });
          }
          case "Sketch.scale": {
            const g = E(f[0]), [D, j] = f[1] === void 0 ? [0, 0] : J(f[1], 2);
            return g <= 0 && v(p("Expected a positive kernelCAD scale")), yt(k, (I) => [D + (I[0] - D) * g, j + (I[1] - j) * g], (I) => `move2d(${ye(D * (1 - g))}, ${ye(j * (1 - g))}, scale2d(${ye(g)}, ${ye(g)}, ${I}))`, (I) => ({ cx: D + (I.cx - D) * g, cy: j + (I.cy - j) * g, r: I.r * g }));
          }
          case "Sketch.reflect": {
            const g = typeof f[0] == "string" ? { axis: f[0], offset: 0 } : S(f[0]) ? f[0] : z(), D = g.axis, j = E(g.offset ?? 0);
            if (D !== "x" && D !== "y")
              return m("sketch.reflect axis");
            const I = D === "y";
            return yt(k, (B) => I ? [2 * j - B[0], B[1]] : [B[0], 2 * j - B[1]], (B) => `move2d(${I ? ye(2 * j) : 0}, ${I ? 0 : ye(2 * j)}, scale2d(${I ? -1 : 1}, ${I ? 1 : -1}, ${B}))`, (B) => I ? { ...B, cx: 2 * j - B.cx } : { ...B, cy: 2 * j - B.cy });
          }
          case "Sketch.offset": {
            const g = E(f[0]), D = d(f[1], ["corners"], "offset"), j = D.corners === void 0 ? "round" : D.corners;
            if (j !== "round" && j !== "sharp")
              return m("offset corners");
            if (g === 0)
              return k;
            if (k.circle) {
              k.circle.r + g <= 0 && v(p("The kernelCAD offset leaves nothing of the profile"));
              const I = { ...k.circle, r: k.circle.r + g };
              return new Ge([Fr(I.cx, I.cy, I.r, Ke.defaultSegments)], I);
            }
            return new Ge([], void 0, `offset2d(${ye(g)}, ${j === "round" ? 1 : 0}, ${Ke.defaultSegments}, ${T(k)})`);
          }
          case "Sketch.union":
          case "Sketch.subtract":
          case "Sketch.intersect": {
            const g = f.flat();
            if (!g.length || !g.every((_) => _ instanceof Ge))
              return m(`${C.slice(7)} of something other than sketches`);
            const D = (_) => _.circle && Math.hypot(_.circle.cx, _.circle.cy) < 1e-9 ? _.circle.r : 0, [j, I] = [k, g[0]].map(D), B = C === "Sketch.subtract" && g.length === 1 && I > 0 && j > I ? { outer: j, inner: I } : void 0;
            return new Ge([], void 0, `${C.slice(7)}2d(${[k, ...g].map(T).join(", ")})`, [], B);
          }
          case "Sketch.revolve": {
            const g = d(f[0], ["angleDeg", "symmetric", "axis", "faceLabels"], "revolve"), D = g.angleDeg === void 0 ? 360 : E(g.angleDeg), j = `revolve(${T(k)}, ${ye(D)}, ${Ke.defaultSegments})`;
            if (g.axis !== void 0) {
              const I = d(g.axis, ["through", "direction"], "revolve axis"), [B, _] = J(I.through ?? [0, 0], 2), K = J(I.direction, 2), X = Math.hypot(K[0], K[1]);
              if (D !== 360 || X < 1e-12)
                return m("part turn about a given axis");
              const [oe, he] = [K[0] / X, K[1] / X];
              if (k.expression || !k.contours.length)
                return m("revolve of a combined profile about a given axis");
              const me = k.contours.flat().map(([pe, Oe]) => (pe - B) * he - (Oe - _) * oe), ue = Math.min(...me) < -1e-9 ? -1 : 1;
              return ue < 0 && Math.max(...me) > 1e-9 ? m("revolve of a profile that crosses its axis") : te(`affine([${[ue * he, 0, oe, B, -ue * oe, 0, he, _, 0, -ue, 0, 0].map(ye).join(", ")}], revolve(affine2d(${[ue * he, -ue * oe, -ue * (B * he - _ * oe), oe, he, -(B * oe + _ * he)].map(ye).join(", ")}, ${T(k)}), 360, ${Ke.defaultSegments}))`);
            }
            return te(g.symmetric === !0 && D !== 360 ? `axisRotate([0, 0, 1], ${ye(-D / 2)}, ${j})` : j);
          }
          case "Sketch.loft": {
            const g = Array.isArray(f[0]) ? f[0] : [f[0]], D = d(f[1], ["spacing", "planes", "ruled", "startPoint", "endPoint", "twistCenter"], "loft"), j = D.spacing === void 0 ? 10 : E(D.spacing), I = [k, ...g];
            if (I.length === 2 && D.planes === void 0 && D.startPoint === void 0 && D.endPoint === void 0 && I.every((ve) => ve instanceof Ge && ve.ring)) {
              const [ve, Me] = I.map((Ne) => Ne.ring), Te = (Ne, Fe) => `frustum(${ye(Ne)}, ${ye(Fe)}, ${ye(j)})`;
              return te(`move([0, 0, ${ye(j / 2)}], subtract(${Te(ve.outer, Me.outer)}, ${Te(ve.inner, Me.inner)}))`);
            }
            if (!I.every((ve) => ve instanceof Ge && ve.contours.length === 1))
              return m("loft sections");
            let B = I.map(() => 0);
            const _ = D.twistCenter === void 0 ? [0, 0] : J(D.twistCenter, 2), K = ([ve, Me], Te) => {
              if (!Te)
                return [ve, Me];
              const Ne = Te * Math.PI / 180, Fe = Math.cos(Ne), tt = Math.sin(Ne), xt = ve - _[0], Ft = Me - _[1];
              return [_[0] + xt * Fe - Ft * tt, _[1] + xt * tt + Ft * Fe];
            };
            let X = "XY", oe = I.map((ve, Me) => [0, 0, Me * j]);
            if (D.planes !== void 0) {
              const ve = R(D.planes).map((Me) => !S(Me) || !["XY", "YZ", "XZ"].includes(Me.plane) || Object.keys(Me).some((Te) => !["plane", "origin", "rotationDeg"].includes(Te)) ? m("loft plane options") : { plane: Me.plane, origin: Me.origin === void 0 ? [0, 0, 0] : J(Me.origin), turn: Me.rotationDeg === void 0 ? 0 : E(Me.rotationDeg) });
              if (ve.length === I.length ? B = ve.map((Me) => Me.turn) : ve.length === I.length - 1 && (B = [0, ...ve.map((Me) => Me.turn)]), new Set(ve.map((Me) => Me.plane)).size > 1)
                return m("loft through planes of different orientations");
              if (X = ve[0]?.plane ?? "XY", ve.length === I.length)
                oe = ve.map((Me) => Me.origin);
              else if (ve.length === I.length - 1)
                oe = [[0, 0, 0], ...ve.map((Me) => Me.origin)];
              else
                return m("loft plane count");
            }
            const he = (ve, Me, [Te, Ne, Fe]) => X === "XY" ? [ve + Te, Me + Ne, Fe] : X === "YZ" ? [ve + Ne, Me + Fe, Te] : [ve + Te, Me + Fe, -Ne], me = (ve) => X === "XY" ? ve : X === "YZ" ? `axisRotate([1, 1, 1], 120, ${ve})` : `axisRotate([1, 0, 0], 90, ${ve})`;
            let ue = I.map((ve, Me) => ve.contours[0].map((Te) => {
              const [Ne, Fe] = K(Te, B[Me]);
              return he(Ne, Fe, oe[Me]);
            }));
            const pe = I.map((ve) => P.get(ve.contours[0]));
            let Oe = !1;
            const Se = I.map((ve) => !!ve.circle);
            if (pe.some(Boolean) || Se.some(Boolean) && !Se.every(Boolean)) {
              const ve = ue.map((Me, Te) => Se[Te] ? [0] : pe[Te] ?? Me.map((Ne, Fe) => Fe));
              if (ve.every((Me) => Me.length === ve[0].length))
                ve[0].length > 1 && (ue = je(ue, ve), Oe = !0);
              else {
                const Me = de(ue, ve);
                Me && (ue = je(Me.rings, Me.starts, Me.at, ue.map((Te) => Te.length)), Oe = !0);
              }
            }
            const Ae = D.ruled !== !0 && I.length > 2, Le = ue.map((ve) => ve[0][2]), _e = Le.every((ve, Me) => Me === 0 || ve > Le[Me - 1]) || Le.every((ve, Me) => Me === 0 || ve < Le[Me - 1]);
            if (D.startPoint !== void 0 || D.endPoint !== void 0 || !_e) {
              if (Ae)
                return m("smooth loft with point ends or sections out of order");
              const ve = [D.startPoint, D.endPoint].map((Me) => {
                if (Me === void 0)
                  return;
                const [Te, Ne, Fe] = J(Me);
                return X === "XY" ? [Te, Ne, Fe] : X === "YZ" ? [Ne, Fe, Te] : [Te, Fe, -Ne];
              });
              return te(me(Ee(ue, ve[0], ve[1])));
            }
            if (Oe)
              return te(me(`${Ae ? "smoothLoft" : "loft"}([${ue.map((ve) => `[${ve.map((Me) => Xe(Me)).join(", ")}]`).join(", ")}])`));
            if (new Set(ue.map((ve) => ve.length)).size !== 1) {
              const ve = Ks(ue);
              return ve ? (ue = ve.map((Me) => Me.map((Te) => [...Te])), te(me(`${Ae ? "smoothLoft" : "loft"}([${ue.map((Me) => `[${Me.map((Te) => Xe(Te)).join(", ")}]`).join(", ")}])`))) : m("loft sections with different point counts that the polar rule cannot match");
            }
            const Ue = ue.map((ve) => ve.map((Me) => Me.map((Te) => Number(ye(Te))))), ze = JSON.stringify(Ss(ue)) !== JSON.stringify(Ss(Ue));
            return te(me(`${Ae ? "smoothLoft" : "loft"}([${ue.map((ve) => `[${ve.map((Me) => ze ? `[${Me.map(Jn).join(", ")}]` : Xe(Me)).join(", ")}]`).join(", ")}], {pairing: "closest"})`));
          }
        }
        return m(C.replace("Sketch.", "sketch."));
      }
      if (k instanceof Wt) {
        switch (C) {
          case "Shape.translate": {
            const g = Array.isArray(f[0]) ? J(f[0]) : [0, 1, 2].map((D) => E(f[D] ?? 0));
            return te(`move(${Xe(g)}, ${k.source})`, k.color, void 0, k.frame && { min: k.frame.min.map((D, j) => D + g[j]), max: k.frame.max.map((D, j) => D + g[j]) });
          }
          case "Shape.rotate":
            return we(k, J(f[0]), ge(f[1]), f[2]);
          case "Shape.rotateX":
            return we(k, [1, 0, 0], ge(f[0]), f[1]);
          case "Shape.rotateY":
            return we(k, [0, 1, 0], ge(f[0]), f[1]);
          case "Shape.rotateZ":
            return we(k, [0, 0, 1], ge(f[0]), f[1]);
          case "Shape.alongAxis": {
            const g = J(f[0]), D = Math.hypot(...g);
            D < 1e-12 && v(p("Transform axis must be nonzero"));
            const [j, I, B] = g.map((_) => _ / D);
            return B > 1 - 1e-12 ? k : B < -1 + 1e-12 ? we(k, [1, 0, 0], 180) : we(k, [-I, j, 0], Math.acos(B) * 180 / Math.PI);
          }
          case "Shape.scale": {
            const g = Array.isArray(f[0]) ? J(f[0]) : f.length >= 3 ? f.slice(0, 3).map(E) : Array(3).fill(E(f[0]));
            return g.every((D) => D === 1) ? k : te(`scale(${Xe(g)}, ${k.source})`, k.color);
          }
          case "Shape.color":
            return typeof f[0] != "string" ? m("color value") : te(k.source, f[0], k.op, k.frame);
          case "Shape.union":
          case "Shape.subtract":
          case "Shape.intersect": {
            const g = f.flat().map(Q);
            if (!g.length)
              return k;
            const D = C.slice(6);
            if (D === "intersect")
              return te(`intersect(${[k, ...g].map((_) => _.source).join(", ")})`, k.color);
            const j = k.op?.kind === D ? k.op.items : [k.source], I = g.flatMap((_) => D === "union" && _.op?.kind === "union" ? _.op.items : [_.source]), B = [...j, ...I];
            return te(`${D}(${B.join(", ")})`, k.color, { kind: D, items: B });
          }
          case "Shape.hole":
          case "Shape.holes":
          case "Shape.threadedHole": {
            const g = C.slice(6), D = Ho(k, f[0]), j = ["diameter", "depth", "name", "counterbore", "countersink", "drillPoint", "thread", "upToFace", "enabled"], I = d(f[1], C === "Shape.hole" ? ["u", "v", "at", ...j] : C === "Shape.holes" ? ["positions", ...j] : ["u", "v", "spec", "depth", "name", "modeled"], g), B = g === "holes" ? "holes" : "hole", _ = [`${B}${++x[B]}`, ...typeof I.name == "string" ? [I.name] : []];
            if (I.enabled === !1)
              return k;
            if (I.enabled !== void 0 && I.enabled !== !0)
              return m(`${g} option enabled`);
            const K = C === "Shape.holes" ? R(I.positions).map((Ne) => S(Ne) ? [E(Ne.u ?? 0), E(Ne.v ?? 0)] : m("holes position")) : [[E(I.u ?? 0), E(I.v ?? 0)]];
            let X;
            if (C === "Shape.threadedHole" || I.thread !== void 0 && I.thread !== !1) {
              const Ne = C === "Shape.threadedHole" ? /^M(\d+(?:\.\d+)?)(?:x(\d+(?:\.\d+)?))?$/.exec(String(I.spec)) : null, Fe = S(I.thread) ? I.thread : z();
              if (C === "Shape.threadedHole" && !Ne)
                return m(`thread ${String(I.spec)}`);
              if (I.modeled === !0 || Fe.modeled === !0)
                return m("modelled thread in a hole");
              X = Ne ? Number(Ne[1]) : E(I.diameter);
              const tt = jc[`M${X}`]?.pitch, xt = Ne?.[2] ? Number(Ne[2]) : Fe.pitch === void 0 ? tt : E(Fe.pitch);
              if (!xt)
                return m(`thread pitch of M${X}`);
              X -= 1.0825 * xt, a.add(p("Tapped holes are drilled to the thread’s minor diameter; the thread itself is not modelled"));
            } else
              X = E(I.diameter);
            X > 0 || v(p("Expected a positive kernelCAD hole diameter"));
            const oe = I.upToFace === void 0 && (I.depth === void 0 || I.depth === "through"), he = oe || I.upToFace !== void 0 ? void 0 : E(I.depth);
            he !== void 0 && !(he > 0) && v(p("Expected a positive kernelCAD hole depth"));
            const me = { diameter: X };
            if (I.counterbore !== void 0) {
              const Ne = d(I.counterbore, ["diameter", "depth"], "counterbore"), Fe = E(Ne.diameter), tt = E(Ne.depth);
              Fe > X && tt > 0 || v(p("A kernelCAD counterbore must be wider than its hole")), me.counterbore = { diameter: Fe, depth: tt };
            }
            if (I.countersink !== void 0) {
              const Ne = d(I.countersink, ["diameter", "angleDeg"], "countersink"), Fe = E(Ne.diameter), tt = Math.tan(E(Ne.angleDeg ?? 90) * Math.PI / 360);
              Fe > X && tt > 0 || v(p("A kernelCAD countersink must be wider than its hole")), me.countersink = { diameter: Fe, slope: tt };
            }
            if (I.drillPoint !== void 0 && I.drillPoint !== !1) {
              he === void 0 && v(p("A kernelCAD drill point needs a numeric depth"));
              const Ne = I.drillPoint === !0 ? z() : d(I.drillPoint, ["angleDeg"], "drillPoint");
              me.tip = X / 2 / Math.tan(E(Ne.angleDeg ?? 118) * Math.PI / 360);
            }
            if (Go(k, g, f[0], !!D && I.at === void 0 && I.upToFace === void 0)) {
              const Ne = I.at === void 0 ? void 0 : S(I.at) ? (() => {
                const Fe = d(I.at, ["angleDeg", "z"], "hole at");
                return { angle: E(Fe.angleDeg), z: E(Fe.z) };
              })() : J(I.at);
              return ts(k, { face: St(f[0], g), owners: _, hole: me, ...Ne ? { at: Ne } : { positions: K }, ...he !== void 0 ? { depth: he } : {}, ...I.upToFace === void 0 ? {} : { upTo: St(I.upToFace, g) } });
            }
            const { frame: ue, n: pe, sign: Oe, ua: Se, va: Ae } = D, Le = ue.max[pe] - ue.min[pe], _e = he ?? Le, Ue = Math.min(_e, Le), ze = Ll(me, Ue, 1, _e >= Le ? 1 : 0), ve = [0, 0, 0];
            ve[pe] = -Oe;
            const Me = K.flatMap(([Ne, Fe]) => {
              const tt = [0, 0, 0];
              tt[Se] = (ue.min[Se] + ue.max[Se]) / 2 + Ne, tt[Ae] = (ue.min[Ae] + ue.max[Ae]) / 2 + Fe, tt[pe] = Oe > 0 ? ue.max[pe] : ue.min[pe], (tt[Se] < ue.min[Se] || tt[Se] > ue.max[Se] || tt[Ae] < ue.min[Ae] || tt[Ae] > ue.max[Ae]) && v(p("kernelCAD hole centre lies off its face"));
              const xt = ze.map((Ft) => `move(${Xe(tt)}, ${Qo(pe, Oe, Ft)})`);
              return l.push({ origin: xt[0], labels: Rl(me, _, tt, ve, Ue, _e >= Le) }), xt;
            }), Te = [...k.op?.kind === "subtract" ? k.op.items : [k.source], ...Me];
            return te(`subtract(${Te.join(", ")})`, k.color, { kind: "subtract", items: Te }, ue);
          }
          case "Shape.cutout":
          case "Shape.pad": {
            const g = C === "Shape.pad", D = C.slice(6), j = f[0], I = d(f[1], ["face", "depth", "name", "enabled", "upToFace"], D);
            if (!(j instanceof Ge))
              return m(`${D} of something other than a closed profile`);
            const B = g ? [] : [`cutout${++x.cutout}`, ...typeof I.name == "string" ? [I.name] : []];
            if (I.enabled === !1)
              return k;
            if (I.enabled !== void 0 && I.enabled !== !0)
              return m(`${D} option enabled`);
            const _ = Ho(k, I.face), K = !g && I.upToFace === void 0 && (I.depth === void 0 || I.depth === "through"), X = K || I.upToFace !== void 0 ? void 0 : E(I.depth);
            if (X !== void 0 && !(X > 0) && v(p("Expected a positive kernelCAD hole depth")), Go(k, D, I.face, !!_ && I.upToFace === void 0))
              return ts(k, { face: St(I.face, D), owners: B, profile: T(j), outlines: j.expression ? [] : j.contours, ...g ? { pad: g } : {}, ...X !== void 0 ? { depth: X } : {}, ...I.upToFace === void 0 ? {} : { upTo: St(I.upToFace, D) } });
            const { frame: oe, n: he, sign: me, ua: ue, va: pe } = _, Oe = oe.max[he] - oe.min[he], Se = X ?? Oe + 1, Ae = [0, 0, 0];
            Ae[ue] = (oe.min[ue] + oe.max[ue]) / 2, Ae[pe] = (oe.min[pe] + oe.max[pe]) / 2, Ae[he] = me > 0 ? oe.max[he] : oe.min[he];
            const Le = `extrudeProfile(${ye(Se + (g ? 0.01 : 1))}, ${T(j)})`, _e = `move(${Xe(Ae)}, ${Qo(he, me, `move(${Xe([0, 0, g ? -0.01 : -Se])}, ${Le})`)})`;
            if (g)
              return te(`union(${[...k.op?.kind === "union" ? k.op.items : [k.source], _e].join(", ")})`, k.color);
            const Ue = [0, 0, 0];
            Ue[he] = me;
            const { u: ze } = Fl(Ue), ve = [Ue[1] * ze[2] - Ue[2] * ze[1], Ue[2] * ze[0] - Ue[0] * ze[2], Ue[0] * ze[1] - Ue[1] * ze[0]];
            j.expression || l.push({ origin: _e, labels: _l(B, j.contours, Ae, ze, ve, Ue.map((Te) => -Te), Math.min(Se, Oe), Se >= Oe) });
            const Me = [...k.op?.kind === "subtract" ? k.op.items : [k.source], _e];
            return te(`subtract(${Me.join(", ")})`, k.color, { kind: "subtract", items: Me }, oe);
          }
          case "Shape.fillet":
          case "Shape.chamfer":
          case "Shape.shell":
          case "Shape.draft":
            return n.features ? Da(k, C.slice(6), f) : m(C.replace("Shape.", "shape."));
          case "Shape.bend":
            return n.features ? Na(k, f) : m("shape.bend");
          case "Shape.flattenPattern":
            return m("shape.flattenPattern (leave it out: sheetmetal flat unfolds the converted part)");
          case "Shape.finish": {
            const g = S(f[1]) ? f[1] : z();
            return a.add(p`Ignored kernelCAD metadata ${C.slice(6)}()`), typeof g.color == "string" ? te(k.source, g.color, k.op, k.frame) : k;
          }
          case "Shape.mirror":
            return te(`union(${k.source}, ${et(k, He(f[0], "mirror"))})`, k.color);
          case "Shape.reflect":
            return te(et(k, He(f[0], "reflect")), k.color);
          case "Shape.patternLinear":
          case "Shape.patternGrid":
          case "Shape.patternCircular": {
            const g = [], D = (B) => g.push(B.every((_) => _ === 0) ? k.source : `move(${Xe(B)}, ${k.source})`), j = (B) => {
              const _ = E(B);
              return (!Number.isInteger(_) || _ < 1) && v(p("Expected a whole kernelCAD pattern count")), _;
            }, I = (B) => {
              const _ = d(B, ["count", "direction", "spacing"], "pattern"), K = J(_.direction), X = E(_.spacing);
              return { n: j(_.count), step: K.map((oe) => oe * X) };
            };
            if (C === "Shape.patternLinear") {
              const { n: B, step: _ } = I(f[0]);
              for (let K = 0; K < B; K++)
                D(_.map((X) => X * K));
            } else if (C === "Shape.patternGrid") {
              const B = d(f[0], ["x", "y"], "patternGrid"), _ = I(B.x), K = I(B.y);
              for (let X = 0; X < _.n; X++)
                for (let oe = 0; oe < K.n; oe++)
                  D(_.step.map((he, me) => he * X + K.step[me] * oe));
            } else {
              const B = d(f[0], ["count", "axis", "angleDeg", "pivot"], "patternCircular"), _ = j(B.count), K = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], "-X": [-1, 0, 0], "-Y": [0, -1, 0], "-Z": [0, 0, -1] }, X = typeof B.axis == "string" ? K[B.axis] ?? m("pattern axis") : J(B.axis), oe = E(B.angleDeg ?? 360);
              for (let he = 0; he < _; he++)
                g.push(he ? we(k, X, oe / _ * he, B.pivot).source : k.source);
            }
            return g.length === 1 ? k : te(`union(${g.join(", ")})`, k.color, { kind: "union", items: g });
          }
          // The half space of a plane as a block far larger than any part within the CAD Script limits.
          case "Shape.splitByPlane": {
            const g = J(f[0]), D = Math.hypot(...g), j = E(f[1]);
            D < 1e-12 && v(p("Transform axis must be nonzero"));
            const I = g.map((X) => X / D), B = 2e4, _ = te(`move([0, 0, ${B / 2}], box(${B}, ${B}, ${B}))`), K = `move(${Xe(I.map((X) => X * j / D))}, ${rt(new nt("Shape.alongAxis", _), [I]).source})`;
            return [te(`intersect(${k.source}, ${K})`, k.color), te(`subtract(${k.source}, ${K})`, k.color)];
          }
          case "Shape.split": {
            const g = Q(f[0]), D = d(f[1], ["keep"], "split");
            return D.keep === "intersection" ? te(`intersect(${k.source}, ${g.source})`, k.color) : D.keep === "a_only" ? te(`subtract(${k.source}, ${g.source})`, k.color) : D.keep === "b_only" ? te(`subtract(${g.source}, ${k.source})`, g.color) : m("shape.split that keeps all parts");
          }
          case "Shape.recenter": {
            const g = d(f[0], ["x", "y", "z"], "recenter"), D = Mn(k, "shape.recenter");
            return rt(new nt("Shape.translate", k), ["x", "y", "z"].map((j, I) => g[j] === !1 ? 0 : -(D.min[I] + D.max[I]) / 2));
          }
          case "Shape.seatOnFloor": {
            const g = d(f[0], ["center"], "seatOnFloor"), D = Mn(k, "shape.seatOnFloor"), j = g.center !== !1;
            return rt(new nt("Shape.translate", k), [j ? -(D.min[0] + D.max[0]) / 2 : 0, j ? -(D.min[1] + D.max[1]) / 2 : 0, -D.min[2]]);
          }
          case "Shape.boundingBox": {
            if (d(f[0], ["exact"], "boundingBox").exact !== !0)
              return m("shape.boundingBox without { exact: true } (padded kernel bounds)");
            if (En.test(k.source))
              return m("shape.boundingBox after a fillet, chamfer, shell or draft");
            let D;
            try {
              D = yn({ version: yr, language: "brickwright-cad-script", parameters: {}, source: lo(k.source) }).shape;
            } catch {
              return m("shape.boundingBox of a part over the CAD Script limits");
            }
            const j = Bs(D), I = (K, X, oe) => K === void 0 ? new un(X, oe) : Number(ye(K)), B = (K) => j.min.map((X, oe) => X === void 0 || j.max[oe] === void 0 ? new un(-1 / 0, 1 / 0) : Number(ye(K(X, j.max[oe])))), _ = z();
            return _.min = j.min.map((K, X) => I(K, j.limit.min[X], 1 / 0)), _.max = j.max.map((K, X) => I(K, -1 / 0, j.limit.max[X])), _.size = B((K, X) => X - K), _.center = B((K, X) => (K + X) / 2), _;
          }
          case "Shape.name":
          case "Shape.label":
          case "Shape.material":
          case "Shape.tag":
          case "Shape.datum":
          case "Shape.tolerance":
          case "Shape.dimension":
            return a.add(p`Ignored kernelCAD metadata ${C.slice(6)}()`), k;
        }
        return m(C.replace("Shape.", "shape."));
      }
      if (k instanceof zn) {
        switch (C) {
          case "Assembly.part": {
            const g = f[0];
            if (typeof g != "string")
              return m("part name");
            const D = f[1] instanceof Un ? rt(f[1], []) : f[1];
            if (D instanceof zn)
              return m("nested assembly");
            if (S(f[2]) && f[2].connect !== void 0)
              return m("assembly part option connect");
            const j = S(f[2]) && f[2].at !== void 0 ? rt(new nt("Shape.translate", Q(D)), [J(f[2].at)]) : Q(D);
            return k.parts.push({ name: g, shape: j }), k;
          }
          case "Assembly.model":
            return k;
          // Connectors only name frames for mates; a mate at pose 0 is the as-built placement, so both
          // leave the converted geometry unchanged. Another pose would move parts and is refused.
          case "Assembly.connector":
            return a.add(p`Ignored kernelCAD assembly ${C.slice(9)}(); parts keep their authored placement`), k;
          case "Assembly.mate": {
            const g = f.find(S);
            if (g && g.pose !== void 0 && E(g.pose) !== 0)
              return m("assembly.mate with a nonzero pose");
          }
          // falls through
          case "Assembly.place":
            return a.add(p`Ignored kernelCAD assembly ${C.slice(9)}(); parts keep their authored placement`), k;
        }
        return m(C.replace("Assembly.", "assembly."));
      }
      if (Array.isArray(k)) {
        const g = k, D = f[0];
        switch (C) {
          case "array.push":
            return ee([...g, ...f]), g.push(...f), g.length;
          case "array.concat":
            return ee(g.concat(...f.map((j) => Array.isArray(j) ? j : [j])));
          case "array.slice":
            return g.slice(f[0] === void 0 ? 0 : E(f[0]), f[1] === void 0 ? void 0 : E(f[1]));
          case "array.map":
            return g.map((j, I) => rt(D, [j, I, g]));
          case "array.flatMap":
            return ee(g.flatMap((j, I) => {
              const B = rt(D, [j, I, g]);
              return Array.isArray(B) ? B : [B];
            }));
          case "array.forEach":
            g.forEach((j, I) => rt(D, [j, I, g]));
            return;
          case "array.filter":
            return g.filter((j, I) => rt(D, [j, I, g]));
          case "array.some":
            return g.some((j, I) => rt(D, [j, I, g]));
          case "array.every":
            return g.every((j, I) => rt(D, [j, I, g]));
          case "array.find":
            return g.find((j, I) => rt(D, [j, I, g]));
          case "array.findIndex":
            return g.findIndex((j, I) => rt(D, [j, I, g]));
          case "array.splice": {
            const j = E(f[0]), I = f.length > 1 ? E(f[1]) : g.length;
            return ee([...g, ...f.slice(2)]), g.splice(j, I, ...f.slice(2));
          }
          case "array.reduce": {
            let j = f.length > 1 ? f[1] : g[0];
            for (let I = f.length > 1 ? 0 : 1; I < g.length; I++)
              j = rt(D, [j, g[I], I, g]);
            return j;
          }
          case "array.includes":
            return g.includes(f[0]);
          case "array.indexOf":
            return g.indexOf(f[0]);
          case "array.join":
            return g.map(String).join(f[0] === void 0 ? "," : String(f[0]));
          case "array.flat":
            return ee(g.flat());
          case "array.reverse":
            return g.reverse();
          case "array.at":
            return g.at(E(f[0]));
          case "array.fill":
            return g.fill(f[0]);
          case "array.entries":
            return g.map((j, I) => [I, j]);
          case "array.unshift":
            return ee([...f, ...g]), g.unshift(...f), g.length;
          case "array.sort":
            return D === void 0 ? !g.every((j) => typeof j == "number") && !g.every((j) => typeof j == "string") ? m("sort without comparator") : g.sort() : g.sort((j, I) => E(rt(D, [j, I])));
        }
      }
      if (typeof k == "string") {
        const g = k;
        switch (C) {
          case "string.startsWith":
            return g.startsWith(String(f[0]));
          case "string.endsWith":
            return g.endsWith(String(f[0]));
          case "string.includes":
            return g.includes(String(f[0]));
          case "string.toUpperCase":
            return g.toUpperCase();
          case "string.toLowerCase":
            return g.toLowerCase();
          case "string.trim":
            return g.trim();
          case "string.slice":
            return g.slice(f[0] === void 0 ? 0 : E(f[0]), f[1] === void 0 ? void 0 : E(f[1]));
          case "string.padStart":
            return g.padStart(E(f[0]), f[1] === void 0 ? " " : String(f[1]));
          case "string.split":
            return g.split(String(f[0]));
          case "string.replace":
          case "string.replaceAll":
            return typeof f[0] != "string" || typeof f[1] != "string" ? m(`${C} with a non-string pattern or replacement`) : C === "string.replace" ? g.replace(f[0], f[1]) : g.replaceAll(f[0], f[1]);
        }
      }
      if (C === "number.toFixed")
        return E(k).toFixed(f[0] === void 0 ? 0 : E(f[0]));
      if (typeof k == "number" && C.startsWith("number.")) {
        const g = k, D = () => E(f[0]);
        switch (C) {
          case "number.add":
            return g + D();
          case "number.subtract":
            return g - D();
          case "number.multiply":
            return g * D();
          case "number.divide":
            return g / D();
          case "number.negate":
            return -g;
          case "number.abs":
            return Math.abs(g);
          case "number.min":
            return Math.min(g, D());
          case "number.max":
            return Math.max(g, D());
          case "number.clamp":
            return Math.max(D(), Math.min(E(f[1]), g));
        }
      }
      if (k instanceof so && C === "pattern.test") {
        const g = String(f[0]);
        return g.length > 256 ? m("long regular-expression subject") : k.regex.test(g);
      }
      if (k instanceof io) {
        const g = k.map, D = (j) => typeof j != "string" && typeof j != "number" ? m("Map key") : j;
        switch (C) {
          case "map.get":
            return g.get(D(f[0]));
          case "map.has":
            return g.has(D(f[0]));
          case "map.set":
            return g.size >= Ke.arrayItems && v(p("kernelCAD array limit exceeded"), void 0, "resource-limit"), g.set(D(f[0]), f[1]), k;
          case "map.keys":
            return [...g.keys()];
          case "map.values":
            return [...g.values()];
          case "map.entries":
            return [...g.entries()].map(([j, I]) => [j, I]);
          case "map.forEach":
            g.forEach((j, I) => rt(f[0], [j, I]));
            return;
        }
      }
      return m(C);
    } finally {
      r--;
    }
  }
  const Ur = Y(N.body, $), rs = typeof w?.license == "string" ? w.license : n.ownWork ? "" : "CC-BY-4.0", $n = (u) => typeof u == "string" && u.trim() ? u : void 0, Jr = rs ? Fo(rs, $n(w?.title) ?? $n(w?.name) ?? p("kernelCAD script"), n) : void 0, Pa = N.body.at(-1), It = Ur instanceof co ? Ur.value : !Ur && Pa?.type === "ExpressionStatement" && s instanceof Wt ? s : void 0, os = (Array.isArray(It) && It.length && It.every((u) => u instanceof Wt) ? It.map((u, f) => ({ name: `part ${f + 1}`, shape: u })) : S(It) && Object.keys(It).length && Object.values(It).every((u) => u instanceof Wt) ? Object.entries(It).map(([u, f]) => ({ name: u, shape: f })) : void 0) ?? (It instanceof zn ? It.parts : It instanceof Wt ? [{ name: typeof w?.name == "string" ? w.name : "model", shape: It }] : v(p("kernelCAD source must return a shape or an assembly model"))), qr = [], Vr = [], ss = [], Yr = os.some((u) => En.test(u.shape.source));
  for (const u of os) {
    if (Yr && ss.push({ name: u.name, ...u.shape.color ? { color: u.shape.color } : {}, expression: u.shape.source }), En.test(u.shape.source))
      continue;
    const f = { version: yr, language: "brickwright-cad-script", parameters: {}, source: lo(u.shape.source) };
    try {
      yn(f).usesLoft || (f.version = 1), qr.push({ name: u.name, ...u.shape.color ? { color: u.shape.color } : {}, program: f });
    } catch (C) {
      Vr.push({ name: u.name, reason: C instanceof Error ? C.message : String(C) });
    }
  }
  !qr.length && !Yr && v(p`No kernelCAD part fits the CAD Script limits: ${Vr[0]?.reason ?? ""}`, void 0, "resource-limit");
  const kn = (u) => typeof u == "string" ? u : void 0;
  return { ...kn(w?.name) ? { name: kn(w?.name) } : {}, ...kn(w?.title) ? { title: kn(w?.title) } : {}, ...kn(w?.description) ? { description: kn(w?.description) } : {}, license: Jr?.id ?? "", ...Jr ? { terms: Jr } : {}, ...$n(w?.author) ? { author: $n(w?.author) } : {}, .../^https:\/\/\S+$/.test($n(w?.source) ?? "") ? { sourceUrl: $n(w?.source) } : {}, parts: qr, skippedParts: Vr, warnings: [...a], parameters: { ...M }, ...Yr ? { features: c, featureParts: ss, labels: { births: l, aliases: h, ids: y } } : {} };
}
const Gl = (e) => typeof e == "string" && /^#[0-9a-fA-F]{6}$/.test(e);
function Hl(e, t, n = {}) {
  const o = {}, r = new Map(e.params.map((s) => [s.name, s])), i = (s, a) => {
    const c = r.get(s);
    c && (c.type === "number" && typeof a == "number" && Number.isFinite(a) ? o[s] = Math.min(c.max, Math.max(c.min, a)) : c.type === "color" && Gl(a) ? o[s] = a.toLowerCase() : (c.type === "choice" && typeof a == "string" && c.choices.includes(a) || c.type === "boolean" && typeof a == "boolean") && (o[s] = a));
  };
  for (const s of e.params)
    o[s.name] = s.default;
  if (t !== void 0) {
    const s = e.presets[t];
    if (!s)
      throw new Error(p`Unknown preset ${t}`);
    for (const [a, c] of Object.entries(s))
      i(a, c);
  }
  for (const [s, a] of Object.entries(n))
    i(s, a);
  return o;
}
async function Ql(e, t) {
  if (await Nn(new TextEncoder().encode(e.script)) !== e.scriptSha256)
    throw new Error(p("Model catalog file does not match its SHA-256"));
  const n = Xl(e.script, t);
  if (n.license !== "CC0-1.0")
    throw new Error(p`kernelCAD content licence ${n.license} is not accepted; only CC0-1.0 and MIT models can be imported`);
  return n;
}
function eu(e, t, n) {
  const { commit: o, committedOn: r, repository: i } = e.source, s = e.kits.find((c) => c.id === t.kit), a = `${i}/blob/${o}/${n.path}`;
  return {
    id: `kcad-${t.kit}-${t.id}`.slice(0, 96),
    version: `${i.split("/").pop()}@${o.slice(0, 12)}`,
    title: t.title,
    author: "CrispCAD kernel lab catalog contributors",
    sourceUrl: a,
    sourceRevision: { repositoryUrl: i, commit: o },
    licence: {
      spdx: "CC0-1.0",
      scope: "asset",
      attribution: `“${t.title}” (${s?.title ?? t.kit} kit) from the CrispCAD kernel lab model catalog, ${n.path} at ${o}. Dedicated to the public domain under CC0-1.0, as declared by the model's meta().`,
      evidenceUrl: a,
      capturedOn: r,
      review: "accepted",
      reviewer: "Catalog build licence gate (scripts/build-kcad-catalog.mjs): the lab index and meta() declare CC0-1.0"
    },
    original: { url: a, format: "kcad-ts", sha256: n.sourceSha256, bytes: n.sourceBytes },
    derivatives: [],
    modificationNotes: "TypeScript annotations and comments stripped when the catalog was built; the script is converted by the bounded interpreter to editable CAD Script (an evaluated snapshot at the chosen parameters), one code body per assembly part.",
    conversion: { sourceUnits: "mm", unitAssumption: "Catalog models are authored in millimetres with Z up.", sourceUpAxis: "Z", toMillimetresZUp: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }
  };
}
const Hs = "#76b7ce", Qs = (e) => {
  if (!e)
    return Hs;
  const t = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(e);
  return t ? `#${t[1]}${t[1]}${t[2]}${t[2]}${t[3]}${t[3]}`.toLowerCase() : /^#[0-9a-f]{6}$/i.test(e) ? e.toLowerCase() : Hs;
};
function tu(e, t, n = {}) {
  const o = Ie(), r = {}, i = [];
  if (e.features && !n.built)
    throw new Error(p("This kernelCAD script uses fillets, chamfers, shells or drafts, which need the exact kernel."));
  let s = n.provenance ? n.provenance.asset.licence.review === "declared" ? Kn : 5 : 4;
  const a = (l) => {
    l.version === 2 && (s = Math.max(s, 42)), Ui(l) && (s = Math.max(s, 43)), Ji(l) && (s = Math.max(s, 46));
  }, c = (l, h) => h === 1 ? t : `${t} · ${l}`;
  for (const l of n.built ?? []) {
    s = Math.max(s, Ci, ...Object.values(l.nodes).some((h) => h.kind === "exact-feature" && Dc(h.edges)) ? [Mo] : [], ...Object.values(l.nodes).some((h) => h.kind === "exact-feature" && ji(h)) || Mi({ nodes: l.nodes }) ? [$r] : [], ...Object.values(l.nodes).some((h) => h.kind === "exact-feature" && Ii(h)) ? [Ai] : []);
    for (const [h, y] of Object.entries(l.nodes)) {
      const x = h === l.root, v = { ...y, ...x ? { name: c(l.name, n.built.length), color: Qs(l.color) } : {}, ...n.provenance ? { provenance: [o] } : {} };
      v.kind === "code" && a(v.program), r[h] = v;
    }
    i.push(l.root);
  }
  for (const l of n.built ? [] : e.parts) {
    const h = Ie(), y = n.header ? { ...l.program, source: `${n.header}${l.program.source}` } : l.program;
    a(y), r[h] = { id: h, kind: "code", program: y, name: c(l.name, e.parts.length), color: Qs(l.color), transform: at(), ...n.provenance ? { provenance: [o] } : {} }, i.push(h);
  }
  return {
    format: "brickwright-cad",
    id: Ie(),
    version: s,
    title: t,
    units: "mm",
    roots: i,
    nodes: r,
    ...n.provenance ? { provenance: { version: 1, records: [{ id: o, ...n.provenance }] } } : {}
  };
}
const aa = 8 * 1024 * 1024, dr = (e) => !!e && typeof e == "object" && !Array.isArray(e);
function nu(e, t, n = {}) {
  const o = (v) => new Error(p`The credits in this 3MF (Metadata/attribution.json) are damaged: ${v}. Nothing was imported, so that no credit is lost.`);
  if (e.byteLength > aa)
    throw o(p("too large"));
  let r;
  try {
    r = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(e));
  } catch {
    throw o(p("not readable JSON"));
  }
  if (!dr(r) || r.format !== "brickwright-model-attribution")
    return;
  if (r.version !== 1 || !Array.isArray(r.records) || !r.records.length || r.records.length > 1e3)
    throw o(p("unknown version or no records"));
  let i;
  try {
    const v = r.records.map((m) => dr(m) ? m.id : void 0);
    Tc({ version: Kn, nodes: { body: { provenance: v } }, provenance: { version: 1, records: r.records } }), i = structuredClone(r.records);
  } catch (v) {
    throw o(v instanceof Error ? v.message.slice(0, 300) : String(v));
  }
  const s = [];
  for (const { asset: v } of i) {
    const m = Fo(v.licence.spdx, v.title, { nonCommercial: !0 });
    m.nonCommercial && s.push(`${v.title} (${m.id})`), v.licence.review = "declared", v.licence.reviewer = "Stated by the imported 3MF; not verified again";
  }
  if (s.length && !n.nonCommercial)
    throw new Pr([...new Set(s)], "import");
  const a = new Set(i.map((v) => v.id)), c = [...a], l = dr(r.output) ? r.output : {}, h = l.sha256 !== t, y = /* @__PURE__ */ new Map();
  let x = !h && Array.isArray(r.objects);
  if (x)
    for (const v of r.objects) {
      if (!dr(v) || !Number.isSafeInteger(v.object) || !Array.isArray(v.provenanceIds) || !v.provenanceIds.every((m) => typeof m == "string" && a.has(m))) {
        x = !1;
        break;
      }
      y.set(String(v.object), [...new Set(v.provenanceIds)]);
    }
  return { records: i, changed: h, recordsOf: (v) => x ? y.get(v) ?? c : c };
}
function ru(e) {
  e = e.filter((i) => !i.reference && !i.hole);
  const t = e.reduce((i, s) => i + s.indices.length / 3, 0);
  if (!t)
    throw new Error(p("The design has no solid triangles to export"));
  const n = new Uint8Array(84 + t * 50), o = new DataView(n.buffer);
  n.set(new TextEncoder().encode("Brickwright CAD | millimetres")), o.setUint32(80, t, !0);
  let r = 84;
  for (const i of e)
    for (let s = 0; s < i.indices.length; s += 3) {
      const a = [0, 1, 2].map((x) => Array.from(i.positions.subarray(i.indices[s + x] * 3, i.indices[s + x] * 3 + 3))), c = a[1].map((x, v) => x - a[0][v]), l = a[2].map((x, v) => x - a[0][v]), h = [c[1] * l[2] - c[2] * l[1], c[2] * l[0] - c[0] * l[2], c[0] * l[1] - c[1] * l[0]], y = Math.hypot(...h) || 1;
      [...h.map((x) => x / y), ...a.flat()].forEach((x, v) => o.setFloat32(r + v * 4, x, !0)), r += 50;
    }
  return n;
}
function ca(e) {
  if (e.byteLength > 16 * 1024 * 1024)
    throw new Error(p("STL exceeds 16 MiB"));
  const t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = [], o = e.length >= 84 ? t.getUint32(80, !0) : 0;
  if (o && e.length === 84 + o * 50)
    for (let i = 0; i < o; i++)
      for (let s = 0; s < 9; s++)
        n.push(t.getFloat32(84 + i * 50 + 12 + s * 4, !0));
  else {
    const i = new TextDecoder().decode(e);
    if (!/^\s*solid\b/i.test(i) || !/endsolid/i.test(i))
      throw new Error(p("Not a valid binary or ASCII STL"));
    const s = [...i.matchAll(/\bvertex\s+([^\s]+)\s+([^\s]+)\s+([^\s]+)/gi)];
    for (const a of s)
      n.push(Number(a[1]), Number(a[2]), Number(a[3]));
  }
  if (n.length < 36 || n.length % 9 || n.length > 75e4 || n.some((i) => !Number.isFinite(i) || Math.abs(i) > 1e6))
    throw new Error(p("STL has invalid or excessive triangle data"));
  const r = la(n);
  return { positions: n, indices: Array.from({ length: n.length / 3 }, (i, s) => s), ...r ? { reoriented: r } : {} };
}
function la(e) {
  const t = e.length / 9, n = (A) => `${e[3 * A]},${e[3 * A + 1]},${e[3 * A + 2]}`, o = /* @__PURE__ */ new Map(), r = (A) => {
    const N = n(A);
    let q = o.get(N);
    return q === void 0 && (q = o.size, o.set(N, q)), q;
  }, i = Array.from({ length: t }, (A, N) => [r(3 * N), r(3 * N + 1), r(3 * N + 2)]), s = Array.from({ length: o.size }, (A, N) => N), a = (A) => {
    for (; s[A] !== A; )
      A = s[A] = s[s[A]];
    return A;
  };
  for (const [A, N, q] of i)
    s[a(N)] = a(A), s[a(q)] = a(A);
  const c = /* @__PURE__ */ new Map();
  if (i.forEach(([A], N) => {
    const q = a(A), z = c.get(q);
    z ? z.push(N) : c.set(q, [N]);
  }), c.size < 2)
    return 0;
  const l = (A, N) => [e[9 * A + 3 * N], e[9 * A + 3 * N + 1], e[9 * A + 3 * N + 2]], h = (A) => {
    const N = /* @__PURE__ */ new Map();
    for (const q of A)
      for (let z = 0; z < 3; z++) {
        const S = i[q][z], E = i[q][(z + 1) % 3], V = S < E ? `${S}|${E}` : `${E}|${S}`;
        N.set(V, (N.get(V) ?? 0) + 1);
      }
    return [...N.values()].every((q) => q === 2);
  }, y = (A) => {
    let N = 0;
    for (const q of A) {
      const [z, S, E] = [0, 1, 2].map((V) => l(q, V));
      N += z[0] * (S[1] * E[2] - S[2] * E[1]) - z[1] * (S[0] * E[2] - S[2] * E[0]) + z[2] * (S[0] * E[1] - S[1] * E[0]);
    }
    return N / 6;
  }, x = [0.8017837, 0.5345225, 0.2672612], v = (A, N) => {
    let q = 0;
    for (const z of N) {
      const [S, E, V] = [0, 1, 2].map((b) => l(z, b)), Z = [E[0] - S[0], E[1] - S[1], E[2] - S[2]], H = [V[0] - S[0], V[1] - S[1], V[2] - S[2]], R = [x[1] * H[2] - x[2] * H[1], x[2] * H[0] - x[0] * H[2], x[0] * H[1] - x[1] * H[0]], J = Z[0] * R[0] + Z[1] * R[1] + Z[2] * R[2];
      if (Math.abs(J) < 1e-12)
        continue;
      const ee = [A[0] - S[0], A[1] - S[1], A[2] - S[2]], te = (ee[0] * R[0] + ee[1] * R[1] + ee[2] * R[2]) / J;
      if (te < 0 || te > 1)
        continue;
      const Q = [ee[1] * Z[2] - ee[2] * Z[1], ee[2] * Z[0] - ee[0] * Z[2], ee[0] * Z[1] - ee[1] * Z[0]], d = (x[0] * Q[0] + x[1] * Q[1] + x[2] * Q[2]) / J;
      d < 0 || te + d > 1 || (H[0] * Q[0] + H[1] * Q[1] + H[2] * Q[2]) / J > 1e-9 && q++;
    }
    return q % 2 === 1;
  }, m = [...c.values()].filter(h);
  let L = 0;
  for (const A of m) {
    const N = l(A[0], 0), q = m.filter((z) => z !== A && v(N, z)).length;
    if (y(A) > 0 != (q % 2 === 0)) {
      for (const z of A)
        for (let S = 0; S < 3; S++) {
          const E = 9 * z + 3 + S, V = 9 * z + 6 + S;
          [e[E], e[V]] = [e[V], e[E]];
        }
      L++;
    }
  }
  return L;
}
const ei = (e) => e.replace(/[<>&"']/g, (t) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[t]), ti = (e) => /^#[0-9a-f]{6}$/i.test(e) ? e.toUpperCase() : "#CCCCCC";
function ua(e, t = []) {
  if (e = e.filter((s) => !s.reference && !s.hole && s.indices.length > 0), !e.some((s) => s.indices.length))
    throw new Error(p("The design has no solid triangles to export"));
  const n = [...new Set(e.map((s) => ti(s.color)))], r = `<basematerials id="1">${n.map((s) => `<base name="${s}" displaycolor="${s}"/>`).join("")}</basematerials>` + e.map((s, a) => `<object id="${a + 2}" type="model" name="${ei(s.name)}" pid="1" pindex="${n.indexOf(ti(s.color))}"><mesh><vertices>${Array.from({ length: s.positions.length / 3 }, (c, l) => `<vertex x="${s.positions[l * 3]}" y="${s.positions[l * 3 + 1]}" z="${s.positions[l * 3 + 2]}"/>`).join("")}</vertices><triangles>${Array.from({ length: s.indices.length / 3 }, (c, l) => `<triangle v1="${s.indices[l * 3]}" v2="${s.indices[l * 3 + 1]}" v3="${s.indices[l * 3 + 2]}"/>`).join("")}</triangles></mesh></object>`).join(""), i = `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">${t.map(([s, a]) => `<metadata name="${s}">${ei(a)}</metadata>`).join("")}<resources>${r}</resources><build>${e.map((s, a) => `<item objectid="${a + 2}"/>`).join("")}</build></model>`;
  return Gt(i);
}
const Ao = '<?xml version="1.0"?>', Co = "http://schemas.openxmlformats.org/package/2006/relationships";
function fa(e, t = "", n = {}) {
  return Ro({ "[Content_Types].xml": Gt(`${Ao}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>${t}</Types>`), "_rels/.rels": Gt(`${Ao}<Relationships xmlns="${Co}"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`), "3D/3dmodel.model": e, ...n });
}
function $f(e) {
  return fa(ua(e));
}
const Io = Object.freeze({ credits: "Metadata/credits.txt", manifest: "Metadata/attribution.json" });
async function kf(e, t, n, o) {
  const r = [...new Set(n.records.map((x) => x.asset.author))].join("; "), i = [...new Set(n.records.map((x) => x.asset.licence.spdx))].join(", "), s = ua(t, [
    ["Title", e.title],
    ["Application", "CrispCAD"],
    ["Copyright", `Contains sources by: ${r}`],
    ["LicenseTerms", `Contains sources under ${i}. Full credits, licences and changes: ${Io.credits} in this package.`]
  ]), a = await ea(e, { filename: "3dmodel.model", format: "3mf", bytes: s, modificationNotes: o, rootIds: n.rootIds });
  a.objects = t.filter((x) => !x.reference && !x.hole && x.indices.length > 0).map((x, v) => ({ object: v + 2, provenanceIds: Zc(e, [x.id]).map((m) => m.id) }));
  const c = `${Co}/mustpreserve`, { credits: l, manifest: h } = Io, y = fa(s, '<Default Extension="txt" ContentType="text/plain"/><Default Extension="json" ContentType="application/json"/>', {
    "3D/_rels/3dmodel.model.rels": Gt(`${Ao}<Relationships xmlns="${Co}"><Relationship Target="/${l}" Id="credits" Type="${c}"/><Relationship Target="/${h}" Id="attribution" Type="${c}"/></Relationships>`),
    [l]: Gt(yl(a)),
    [h]: Gt(JSON.stringify(a, null, 2))
  });
  if (y.byteLength > 64 * 1024 * 1024)
    throw new Error(p("The 3MF with its attribution exceeds 64 MiB; no export was delivered."));
  return { bytes: y, sidecar: a };
}
async function Sf(e, t, n, o) {
  const r = ru(t), i = await ea(e, { filename: n, format: "stl", bytes: r, modificationNotes: o }), s = Gt(JSON.stringify(i, null, 2));
  if (r.byteLength + s.byteLength > 64 * 1024 * 1024)
    throw new Error(p("STL and attribution exceed 64 MiB; no export was delivered."));
  const a = Ro({ [n]: r, [`${n}.attribution.json`]: s });
  if (a.byteLength > 64 * 1024 * 1024)
    throw new Error(p("STL and attribution exceed 64 MiB; no export was delivered."));
  return a;
}
const ou = "brickwright-stl-quality/1", Or = 16 * 1024 * 1024, Dn = 83333, uo = "[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?", su = new RegExp(`^(${uo})\\s+(${uo})\\s+(${uo})$`);
function da(e) {
  const t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = e.length >= 84 ? t.getUint32(80, !0) : 0;
  if (n && e.length === 84 + n * 50) {
    if (n > Dn)
      throw new Error("Triangle analysis budget exceeded.");
    const c = [];
    for (let l = 0; l < n; l++)
      for (let h = 0; h < 12; h++) {
        const y = t.getFloat32(84 + l * 50 + h * 4, !0);
        if (!Number.isFinite(y))
          throw new Error("Non-finite STL data.");
        h >= 3 && c.push(y);
      }
    return c;
  }
  const r = new TextDecoder("utf-8", { fatal: !0 }).decode(e).split(/\r?\n/).map((c) => c.trim()).filter(Boolean);
  let i = 0;
  if (!/^solid(?:\s.*)?$/i.test(r[i++] ?? ""))
    throw new Error("Invalid STL header or binary length.");
  const s = [], a = (c) => {
    const l = r[i++] ?? "", h = c.exec(l), y = h && su.exec(l.slice(h[0].length));
    if (!y)
      throw new Error("Invalid ASCII STL facet.");
    const x = y.slice(1).map(Number);
    if (!x.every(Number.isFinite))
      throw new Error("Non-finite STL data.");
    return x;
  };
  for (; /^facet\b/i.test(r[i] ?? ""); ) {
    if (s.length / 9 >= Dn)
      throw new Error("Triangle analysis budget exceeded.");
    if (a(/^facet\s+normal\s+/i), !/^outer\s+loop$/i.test(r[i++] ?? ""))
      throw new Error("Missing STL outer loop.");
    for (let c = 0; c < 3; c++)
      s.push(...a(/^vertex\s+/i));
    if (!/^endloop$/i.test(r[i++] ?? "") || !/^endfacet$/i.test(r[i++] ?? ""))
      throw new Error("Incomplete STL facet.");
  }
  if (!s.length || !/^endsolid(?:\s.*)?$/i.test(r[i++] ?? "") || i !== r.length)
    throw new Error("Incomplete STL or trailing data.");
  return s;
}
async function iu(e, t) {
  const n = Array.from(t.toMillimetresZUp), o = t.checkedOn, r = t.maxTriangles ?? Dn, i = t.maxExtentMm ?? 1e3, s = n[0] * (n[5] * n[10] - n[9] * n[6]) - n[4] * (n[1] * n[10] - n[9] * n[2]) + n[8] * (n[1] * n[6] - n[5] * n[2]);
  if (n.length !== 16 || !n.every(Number.isFinite) || n[3] !== 0 || n[7] !== 0 || n[11] !== 0 || n[15] !== 1 || !Number.isFinite(s) || s === 0)
    throw new Error("An invertible source-to-mm affine conversion is required.");
  if (!Number.isSafeInteger(r) || r < 1 || r > Dn || !Number.isFinite(i) || i <= 0)
    throw new Error("Invalid mesh admission limits.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o) || !Number.isFinite(Date.parse(o)) || new Date(o).toISOString().slice(0, 10) !== o)
    throw new Error("A valid quality capture date is required.");
  if (e.byteLength > Or)
    throw new Error("STL exceeds the 16 MiB analysis budget.");
  const a = new Uint8Array(e), c = {
    fileSha256: await Nn(a),
    toolVersion: ou,
    checkedOn: o,
    policy: { maxTriangles: r, maxExtentMm: i, toMillimetresZUp: n, maxAnalysisBytes: Or, maxAnalysisTriangles: Dn },
    checks: { parseable: "unchecked", closedPositiveVolume: "unchecked", withinSizeLimits: "unchecked", withinTriangleLimits: "unchecked" },
    diagnostics: []
  };
  let l;
  try {
    l = da(a);
  } catch (z) {
    const S = z instanceof Error ? z.message : "STL parse failed.";
    return S.includes("budget exceeded") ? c.checks.withinTriangleLimits = "fail" : c.checks.parseable = "fail", c.diagnostics.push(S), c;
  }
  c.checks.parseable = "pass", c.triangles = l.length / 9, c.checks.withinTriangleLimits = c.triangles <= r ? "pass" : "fail";
  const h = [], y = /* @__PURE__ */ new Map(), x = [], v = [1 / 0, 1 / 0, 1 / 0], m = [-1 / 0, -1 / 0, -1 / 0];
  for (let z = 0; z < l.length; z += 3) {
    const [S, E, V] = l.slice(z, z + 3), Z = [0, 1, 2].map((J) => n[J] * S + n[J + 4] * E + n[J + 8] * V + n[J + 12]);
    if (!Z.every(Number.isFinite))
      return c.checks.withinSizeLimits = "fail", c.diagnostics.push("Conversion exceeds finite coordinate range."), c;
    for (let J = 0; J < 3; J++)
      v[J] = Math.min(v[J], Z[J]), m[J] = Math.max(m[J], Z[J]);
    const H = Z.join(",");
    let R = y.get(H);
    R === void 0 && (R = h.length, y.set(H, R), h.push(Z)), z % 9 === 0 && x.push([]), x[x.length - 1].push(R);
  }
  c.boundsMm = { min: v, max: m }, c.checks.withinSizeLimits = m.every((z, S) => z - v[S] <= i) ? "pass" : "fail";
  const L = /* @__PURE__ */ new Map(), A = h.map(() => /* @__PURE__ */ new Map());
  let N = !0, q = 0;
  for (const z of x) {
    const [S, E, V] = z.map((R) => h[R].map((J, ee) => J - v[ee])), Z = E.map((R, J) => R - S[J]), H = V.map((R, J) => R - S[J]);
    Math.hypot(Z[1] * H[2] - Z[2] * H[1], Z[2] * H[0] - Z[0] * H[2], Z[0] * H[1] - Z[1] * H[0]) === 0 && (N = !1), q += (S[0] * (E[1] * V[2] - E[2] * V[1]) + S[1] * (E[2] * V[0] - E[0] * V[2]) + S[2] * (E[0] * V[1] - E[1] * V[0])) / 6;
    for (let R = 0; R < 3; R++) {
      const J = z[R], ee = z[(R + 1) % 3], te = z[(R + 2) % 3], Q = J < ee ? `${J},${ee}` : `${ee},${J}`, d = L.get(Q) ?? { count: 0, direction: 0 };
      d.count++, d.direction += J < ee ? 1 : -1, L.set(Q, d);
      for (const [b, w] of [[ee, te], [te, ee]]) {
        const M = A[J].get(b) ?? [];
        M.push(w), A[J].set(b, M);
      }
    }
  }
  [...L.values()].some((z) => z.count !== 2 || z.direction !== 0) && (N = !1);
  for (const z of A) {
    if ([...z.values()].some((V) => V.length !== 2)) {
      N = !1;
      break;
    }
    const S = /* @__PURE__ */ new Set(), E = [z.keys().next().value];
    for (; E.length; ) {
      const V = E.pop();
      S.has(V) || (S.add(V), E.push(...z.get(V)));
    }
    if (S.size !== z.size) {
      N = !1;
      break;
    }
  }
  return c.signedVolumeMm3 = q, c.checks.closedPositiveVolume = N && Number.isFinite(q) && q > 0 ? "pass" : "fail", c.checks.closedPositiveVolume === "fail" && c.diagnostics.push("Mesh must have nondegenerate, consistently oriented closed manifold topology and positive signed volume."), Object.values(c.checks).every((z) => z !== "unchecked") && (c.quality = {
    fileSha256: c.fileSha256,
    toolVersion: c.toolVersion,
    checkedOn: c.checkedOn,
    screeningPolicy: structuredClone(c.policy),
    parseable: !0,
    closedPositiveVolume: c.checks.closedPositiveVolume === "pass",
    withinSizeLimits: c.checks.withinSizeLimits === "pass",
    withinTriangleLimits: c.checks.withinTriangleLimits === "pass"
  }), c;
}
async function Ef(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const i = r.signal, s = e.state, a = Di(t);
  if (!a.valid)
    throw new Error(`Invalid model library catalogue: ${a.errors.join(" ")}`);
  const c = a.catalogue.assets.find((te) => te.id === n.assetId);
  if (!c)
    throw new Error("Unknown model library asset.");
  const l = n.file, h = l === "original" ? c.original : l && typeof l == "object" && Number.isInteger(l.derivative) && l.derivative >= 0 ? c.derivatives[l.derivative] : void 0;
  if (!h || h.format !== "stl")
    throw new Error("Select one original or derivative STL file.");
  if (h.bytes > Or || o.byteLength > Or)
    throw new Error("STL exceeds the 16 MiB analysis budget.");
  if (o.byteLength !== h.bytes)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const y = c.quality, x = y?.screeningPolicy;
  if (!y || y.fileSha256 !== h.sha256 || !y.parseable || !y.closedPositiveVolume || !y.withinSizeLimits || !y.withinTriangleLimits || !x)
    throw new Error("Selected STL requires passing curated quality and a reproducible screening policy.");
  if (o.byteLength > x.maxAnalysisBytes)
    throw new Error("STL exceeds its curated analysis byte budget.");
  const v = Array.from(r.toMillimetresZUp);
  if (JSON.stringify(v) !== JSON.stringify(x.toMillimetresZUp))
    throw new Error("Selected STL conversion must match its curated screening policy.");
  const m = r.checkedOn, L = r.modificationNotes, A = r.evaluate;
  if (typeof L != "string" || !L.trim() || L.length > 4096 || /[\u0000-\u001f]/.test(L))
    throw new Error("Explicit incorporation modification notes are required.");
  const N = r.maxTriangles ?? Math.min(x.maxTriangles, x.maxAnalysisTriangles, Dn), q = r.maxExtentMm ?? x.maxExtentMm;
  if (N > x.maxTriangles || q > x.maxExtentMm)
    throw new Error("Insertion limits cannot relax the curated screening policy.");
  const z = new Uint8Array(o);
  if (await Nn(z) !== h.sha256)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const S = await iu(z, { toMillimetresZUp: v, checkedOn: m, maxTriangles: N, maxExtentMm: q });
  if (!Object.values(S.checks).every((te) => te === "pass"))
    throw new Error(`Selected STL failed fresh quality screening. ${S.diagnostics.join(" ")}`);
  i?.throwIfAborted();
  const E = da(z), V = [];
  for (let te = 0; te < E.length; te += 3) {
    const [Q, d, b] = E.slice(te, te + 3);
    for (let w = 0; w < 3; w++)
      V.push(v[w] * Q + v[w + 4] * d + v[w + 8] * b + v[w + 12]);
  }
  const Z = Ie(), H = Ie(), R = { format: "brickwright-cad", id: Ie(), version: 5, title: c.title, units: "mm", roots: [Z], nodes: {
    [Z]: {
      id: Z,
      kind: "mesh",
      name: c.title,
      color: "#eea52b",
      transform: at(),
      positions: V,
      indices: Array.from({ length: V.length / 3 }, (te, Q) => Q),
      provenance: [H]
    }
  }, provenance: { version: 1, records: [{ id: H, asset: c, selectedFile: h, modificationNotes: L }] } }, J = Lr(s.document);
  try {
    J.insert(R, [0, 0, 0], { label: "Insert library model" });
    const Q = (await A(J.state.document)).bodies.find((d) => d.id === J.state.selection[0]);
    if (!Q || !Number.isFinite(Q.volume) || Q.volume <= 0 || !Q.indices.length || !Q.positions.every(Number.isFinite))
      throw new Error("Selected STL did not produce a finite positive-volume kernel body.");
  } finally {
    J.dispose();
  }
  i?.throwIfAborted();
  const ee = e.state;
  if (ee.document !== s.document || ee.revision !== s.revision)
    throw new Error("Project changed during model library insertion; retry against the current revision.");
  return e.insert(R, [0, 0, 0], { label: "Insert library model" }), S;
}
async function Af(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const i = e.state, s = r.signal, a = r.evaluate, c = r.modificationNotes;
  if (typeof c != "string" || !c.trim() || c.length > 4096 || /[\u0000-\u001f]/.test(c))
    throw new Error("Explicit incorporation modification notes are required.");
  const l = Di(t);
  if (!l.valid)
    throw new Error(`Invalid model library catalogue: ${l.errors.join(" ")}`);
  const h = l.catalogue.assets.find((R) => R.id === n.assetId);
  if (!h)
    throw new Error("Unknown model library asset.");
  const y = n.file === "original" ? h.original : n.file === "editableSource" ? h.editableSource : void 0;
  if (!y?.path || !["cad-script", "openscad", "jscad"].includes(y.format))
    throw new Error("Select a local editable CAD Script, supported OpenSCAD or JSCAD source.");
  if (y.bytes > 32768 || o.byteLength !== y.bytes)
    throw new Error("Source exceeds 32 KiB or file size mismatch.");
  if (JSON.stringify(h.conversion.toMillimetresZUp) !== JSON.stringify([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) || h.conversion.sourceUnits !== "mm" || h.conversion.sourceUpAxis !== "Z")
    throw new Error("Editable source requires millimetres/Z-up identity conversion.");
  const x = o.slice();
  if (await Nn(x) !== y.sha256)
    throw new Error("Model library file size or SHA-256 mismatch.");
  const v = new TextDecoder("utf-8", { fatal: !0, ignoreBOM: !0 }).decode(x), m = y.format === "jscad" ? wl(v) : void 0, L = h.sourceBundle, A = L?.dependencies.map((R) => {
    const J = r.sourceFiles?.get(R.file.path);
    if (!J || J.byteLength !== R.file.bytes)
      throw new Error("OpenSCAD dependency is not available offline or its size differs.");
    return { path: R.path, source: new TextDecoder("utf-8", { fatal: !0, ignoreBOM: !0 }).decode(J.slice()), sha256: R.file.sha256 };
  }), N = L ? await Nc({ version: 1, rootPath: L.rootPath, files: [{ path: L.rootPath, source: v, sha256: y.sha256 }, ...A] }) : void 0;
  s?.throwIfAborted();
  const q = N ? N.program : m ? m.program : y.format === "openscad" ? Pc(v) : { version: 1, language: "brickwright-cad-script", source: v, parameters: {} }, z = y.format === "openscad" ? Lc(q) : m?.warnings ?? [], S = c + (y.format === "openscad" ? " OpenSCAD translated to editable CAD Script by the supported subset importer." : m ? ` JSCAD converted by the bounded subset interpreter to an editable CAD Script evaluated snapshot with default parameters ${JSON.stringify(m.parameters)}. Original JavaScript parameter definitions are not retained in the code node; no collision qualification.` : "") + (z.length ? " " + z.join(" ") : "");
  if (S.length > 4096)
    throw new Error("Incorporation modification notes exceed the provenance limit after recording source conversion.");
  yn(q);
  const E = Ie(), V = Ie(), Z = { format: "brickwright-cad", id: Ie(), version: 5, title: h.title, units: "mm", roots: [E], nodes: {
    [E]: { id: E, kind: "code", program: q, name: h.title, color: "#76b7ce", transform: at(), provenance: [V] }
  }, provenance: { version: 1, records: [{ id: V, asset: h, selectedFile: y, modificationNotes: S }] } }, H = Lr(i.document);
  try {
    H.insert(Z, [0, 0, 0], { label: "Insert library source" }), s?.throwIfAborted();
    const J = (await a(H.state.document)).bodies.find((ee) => ee.id === H.state.selection[0]);
    if (!J || !Number.isFinite(J.volume) || J.volume <= 0 || !J.indices.length || !J.positions.every(Number.isFinite))
      throw new Error("Selected source did not produce a finite positive-volume kernel body.");
  } finally {
    H.dispose();
  }
  if (s?.throwIfAborted(), e.state.document !== i.document || e.state.revision !== i.revision)
    throw new Error("Project changed during model library insertion; retry against the current revision.");
  e.insert(Z, [0, 0, 0], { label: "Insert library source" });
}
async function au(e, t, n, o = {}) {
  if (n.id !== t.id)
    throw new Error(p("Catalog entry and model differ"));
  const r = Hl(n, o.preset, o.values), i = await Ql(n, r), s = eu(e, t, n), a = Object.entries(r).filter(([h, y]) => n.params.find((x) => x.name === h)?.default !== y), c = [
    `Converted at ${a.length ? `parameters ${JSON.stringify(Object.fromEntries(a))}` : "the default parameters"}${o.preset ? ` (preset ${o.preset})` : ""} into ${i.parts.length} CAD Script code bod${i.parts.length === 1 ? "y" : "ies"}.`,
    i.skippedParts.length ? `Parts over CAD Script limits left out: ${i.skippedParts.map((h) => h.name).join(", ")}.` : "",
    o.notes?.trim() ?? ""
  ].filter(Boolean).join(" ").replace(/[\u0000-\u001f]/g, " ").slice(0, 4e3);
  return { fragment: tu(i, t.title, { provenance: { asset: s, selectedFile: s.original, modificationNotes: c } }), skipped: i.skippedParts, values: r };
}
async function Cf(e, t, n, o, r) {
  r.signal?.throwIfAborted();
  const i = e.state, { fragment: s, skipped: a, values: c } = await au(t, n, o, r), l = Lr(i.document);
  try {
    l.insert(s, [0, 0, 0], { label: "Insert catalog model" }), r.signal?.throwIfAborted();
    const h = new Set(l.state.selection), x = (await r.evaluate(l.state.document)).bodies.filter((v) => h.has(v.id));
    if (x.length !== s.roots.length || x.some((v) => !Number.isFinite(v.volume) || v.volume <= 0 || !v.indices.length))
      throw new Error(p("The catalog model did not produce a finite positive-volume body for every part."));
  } finally {
    l.dispose();
  }
  if (r.signal?.throwIfAborted(), e.state.document !== i.document || e.state.revision !== i.revision)
    throw new Error(p("Project changed during model library insertion; retry against the current revision."));
  return e.insert(s, [0, 0, 0], { label: "Insert catalog model" }), { ids: [...e.state.selection], parts: s.roots.length, skipped: a, values: c };
}
const cu = ["iso", "top", "front", "right", "back", "left", "bottom"], lu = {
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
}, fo = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], fn = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2];
function uu(e) {
  const t = /^#?([0-9a-f]{6})$/i.exec(e), n = t ? parseInt(t[1], 16) : 10135476;
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
let ho;
function fu(e) {
  ho ?? (ho = Uint32Array.from({ length: 256 }, (n, o) => {
    let r = o;
    for (let i = 0; i < 8; i++)
      r = r & 1 ? 3988292384 ^ r >>> 1 : r >>> 1;
    return r >>> 0;
  }));
  let t = 4294967295;
  for (const n of e)
    t = ho[(t ^ n) & 255] ^ t >>> 8;
  return (t ^ 4294967295) >>> 0;
}
function ni(e, t, n) {
  const o = new Uint8Array((e * 4 + 1) * t);
  for (let h = 0; h < t; h++)
    o[h * (e * 4 + 1)] = 0, o.set(n.subarray(h * e * 4, (h + 1) * e * 4), h * (e * 4 + 1) + 1);
  const r = (h, y) => {
    const x = new Uint8Array(12 + y.length), v = new DataView(x.buffer);
    return v.setUint32(0, y.length), x.set(new TextEncoder().encode(h), 4), x.set(y, 8), v.setUint32(8 + y.length, fu(x.subarray(4, 8 + y.length))), x;
  }, i = new Uint8Array(13), s = new DataView(i.buffer);
  s.setUint32(0, e), s.setUint32(4, t), i.set([8, 6, 0, 0, 0], 8);
  const a = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), r("IHDR", i), r("IDAT", Rc(o)), r("IEND", new Uint8Array())], c = new Uint8Array(a.reduce((h, y) => h + y.length, 0));
  let l = 0;
  for (const h of a)
    c.set(h, l), l += h.length;
  return c;
}
function If(e, t = "iso", n = 512) {
  if (!cu.includes(t))
    throw new RangeError("Unknown render view");
  if (!Number.isInteger(n) || n < 64 || n > 1024)
    throw new RangeError("Render size must be an integer from 64 to 1024");
  const { eye: o, up: r } = lu[t], i = hr(o), s = hr(fo(r, i)), a = fo(i, s), c = hr([0.4, -0.6, 1]), l = e.filter((S) => !S.hole && S.indices.length);
  let h = 1 / 0, y = -1 / 0, x = 1 / 0, v = -1 / 0;
  for (const S of l)
    for (let E = 0; E < S.positions.length; E += 3) {
      const V = [S.positions[E], S.positions[E + 1], S.positions[E + 2]], Z = fn(V, s), H = fn(V, a);
      h = Math.min(h, Z), y = Math.max(y, Z), x = Math.min(x, H), v = Math.max(v, H);
    }
  const m = new Uint8Array(n * n * 4), L = new Float64Array(n * n).fill(-1 / 0);
  for (let S = 0; S < n * n; S++)
    m.set([238, 242, 247, 255], S * 4);
  if (!l.length)
    return ni(n, n, m);
  const A = Math.max(y - h, v - x, 1e-9), N = n * 0.9 / A, q = (h + y) / 2, z = (x + v) / 2;
  for (const S of l) {
    const E = S.reference ? [150, 150, 150] : uu(S.color), V = S.positions, Z = S.indices;
    for (let H = 0; H < Z.length; H += 3) {
      const R = [Z[H], Z[H + 1], Z[H + 2]].map((F) => [V[F * 3], V[F * 3 + 1], V[F * 3 + 2]]), J = hr(fo(R[1].map((F, W) => F - R[0][W]), R[2].map((F, W) => F - R[0][W])));
      if (!J.every(Number.isFinite) || fn(J, i) <= 0)
        continue;
      const ee = 0.35 + 0.65 * Math.max(0, fn(J, c)), te = E.map((F) => Math.min(255, Math.round(F * ee))), Q = R.map((F) => [n / 2 + (fn(F, s) - q) * N, n / 2 - (fn(F, a) - z) * N, fn(F, i)]), d = Math.max(0, Math.floor(Math.min(Q[0][0], Q[1][0], Q[2][0]))), b = Math.min(n - 1, Math.ceil(Math.max(Q[0][0], Q[1][0], Q[2][0]))), w = Math.max(0, Math.floor(Math.min(Q[0][1], Q[1][1], Q[2][1]))), M = Math.min(n - 1, Math.ceil(Math.max(Q[0][1], Q[1][1], Q[2][1]))), $ = (Q[1][0] - Q[0][0]) * (Q[2][1] - Q[0][1]) - (Q[2][0] - Q[0][0]) * (Q[1][1] - Q[0][1]);
      if (!(Math.abs($) < 1e-12))
        for (let F = w; F <= M; F++)
          for (let W = d; W <= b; W++) {
            const ie = W + 0.5, re = F + 0.5, be = ((Q[1][0] - ie) * (Q[2][1] - re) - (Q[2][0] - ie) * (Q[1][1] - re)) / $, xe = ((Q[2][0] - ie) * (Q[0][1] - re) - (Q[0][0] - ie) * (Q[2][1] - re)) / $, G = 1 - be - xe;
            if (be < -1e-9 || xe < -1e-9 || G < -1e-9)
              continue;
            const Y = be * Q[0][2] + xe * Q[1][2] + G * Q[2][2], se = F * n + W;
            Y <= L[se] || (L[se] = Y, m.set([te[0], te[1], te[2], 255], se * 4));
          }
    }
  }
  return ni(n, n, m);
}
const jf = ["obj", "ply", "3mf"], ha = 16 * 1024 * 1024, wn = 75e4, ri = 256, qo = (e, t, n) => "#" + [e, t, n].map((o) => Math.max(0, Math.min(255, Math.round(o))).toString(16).padStart(2, "0")).join("");
function Vo(e, t) {
  const n = e.filter((r) => r.positions.length >= 9);
  if (!n.length)
    throw new Error(p`The ${t} file has no triangles.`);
  if (n.length > ri)
    throw new Error(p`The ${t} file has more than ${ri} objects.`);
  if (n.reduce((r, i) => r + i.positions.length, 0) > wn || n.some((r) => r.positions.some((i) => !Number.isFinite(i) || Math.abs(i) > 1e6)))
    throw new Error(p`The ${t} file has invalid or excessive triangle data.`);
  return n.map((r) => {
    const i = la(r.positions);
    return { ...r, indices: Array.from({ length: r.positions.length / 3 }, (s, a) => a), ...i ? { reoriented: i } : {} };
  });
}
const Yo = (e, t) => {
  if (e.byteLength > ha)
    throw new Error(p`The ${t} file exceeds 16 MiB.`);
};
function pa(e, t, n = {}) {
  const o = /\.(obj|ply|3mf)$/i.exec(e)?.[1].toLowerCase();
  return o === "obj" ? pu(t, n.mtl) : o === "ply" ? yu(t) : o === "3mf" ? vu(t) : void 0;
}
function Of(e, t, n = {}) {
  const o = e.replace(/^.*[\\/]/, "").replace(/\.(stl|obj|ply|3mf)$/i, "");
  let r;
  if (/\.stl$/i.test(e)) {
    if (t.byteLength > ha)
      throw new Error(p`The ${"STL"} file exceeds 16 MiB.`);
    const { positions: h, indices: y, reoriented: x } = ca(t);
    r = [{ name: o, positions: h, indices: y, ...x ? { reoriented: x } : {} }];
  } else
    r = pa(e, t, n);
  if (!r)
    return;
  const i = /\.3mf$/i.test(e) ? du(t, n) : void 0, s = /* @__PURE__ */ new Set(), a = Nr(o), c = /* @__PURE__ */ new Set();
  let l = 0;
  for (const h of r) {
    const y = Ie(), x = (h.name.trim() || o).slice(0, 150);
    let v = x;
    for (let L = 2; c.has(v); L++)
      v = `${x} ${L}`;
    c.add(v), a.nodes[y] = { positions: h.positions, indices: h.indices, id: y, kind: "mesh", name: v, color: h.color ?? "#eea52b", transform: at() };
    const m = i?.recordsOf(h.objectId ?? "") ?? [];
    m.length && (a.nodes[y].provenance = [...m], m.forEach((L) => s.add(L))), a.roots.push(y), l += h.reoriented ?? 0;
  }
  return s.size && (a.version = Kn, a.provenance = { version: 1, records: i.records.filter((h) => s.has(h.id)) }), { fragment: a, reoriented: l, ...s.size ? { attribution: { records: s.size, changed: i.changed } } : {} };
}
function du(e, t) {
  const n = Io.manifest.toLowerCase(), o = "3d/3dmodel.model", r = (l) => l.replace(/^\/+/, "").toLowerCase(), i = (l) => {
    if (l > aa)
      throw new Error(p("The credits in this 3MF (Metadata/attribution.json) are too large to read. Nothing was imported, so that no credit is lost."));
    return !0;
  }, s = Ti(e, { filter: (l) => r(l.name) === o || r(l.name) === n && i(l.originalSize) }), a = (l) => Object.entries(s).find(([h]) => r(h) === l)?.[1], c = a(n);
  return c && nu(c, Tr(a(o) ?? new Uint8Array()), t);
}
function hu(e) {
  const t = /* @__PURE__ */ new Map();
  let n;
  for (const o of e.split(/\r?\n/)) {
    const r = o.trim(), [i, ...s] = r.split(/\s+/);
    if (i === "newmtl")
      n = s.join(" ");
    else if (i === "Kd" && n !== void 0) {
      const [a, c, l] = s.map(Number);
      [a, c, l].every(Number.isFinite) && t.set(n, qo(a * 255, c * 255, l * 255));
    }
  }
  return t;
}
function pu(e, t) {
  Yo(e, "OBJ");
  const n = new TextDecoder().decode(e), o = t ? hu(t) : /* @__PURE__ */ new Map(), r = [], i = [], s = [];
  let a, c = "", l, h = !1;
  const y = () => (a || (a = { name: c, positions: [], indices: [] }, l && o.has(l) && (a.color = o.get(l)), s.push(a)), a), x = (v) => {
    const m = Number(v.split("/")[0]), L = m < 0 ? r.length / 3 + m : m - 1;
    if (!Number.isInteger(m) || m === 0 || L < 0 || L >= r.length / 3)
      throw new Error(p("The OBJ file has a face that references a missing vertex."));
    return L;
  };
  for (const v of n.split(/\r?\n/)) {
    const m = v.replace(/#.*/, "").trim();
    if (!m)
      continue;
    const [L, ...A] = m.split(/\s+/);
    if (L === "v") {
      const N = A.map(Number);
      if (N.length < 3 || N.slice(0, 3).some((q) => !Number.isFinite(q)))
        throw new Error(p("The OBJ file has an invalid vertex."));
      if (r.push(N[0], N[1], N[2]), i.push(N.length >= 6 && N.slice(3, 6).every(Number.isFinite) ? N.slice(3, 6) : void 0), r.length > wn * 4)
        throw new Error(p`The ${"OBJ"} file has invalid or excessive triangle data.`);
    } else if (L === "o" || L === "g") {
      const N = A.join(" ").trim();
      a && a.positions.length && (a = void 0), c = N, a && (a.name = N);
    } else if (L === "usemtl")
      l = A.join(" "), a && a.positions.length && o.has(l) && a.color !== o.get(l) ? a = void 0 : a && !a.positions.length && o.has(l) && (a.color = o.get(l));
    else if (L === "f") {
      const N = A.map(x);
      if (N.length < 3)
        continue;
      const q = y();
      h = !0;
      for (let z = 1; z + 1 < N.length; z++)
        for (const S of [N[0], N[z], N[z + 1]]) {
          q.positions.push(r[3 * S], r[3 * S + 1], r[3 * S + 2]);
          const E = i[S];
          E && (q.colorSum ?? (q.colorSum = [0, 0, 0]), q.colorCount = (q.colorCount ?? 0) + 1, E.forEach((V, Z) => q.colorSum[Z] += V));
        }
      if (q.positions.length > wn)
        throw new Error(p`The ${"OBJ"} file has invalid or excessive triangle data.`);
    }
  }
  if (!h)
    throw new Error(p`The ${"OBJ"} file has no triangles.`);
  return Vo(s.map(({ colorSum: v, colorCount: m, ...L }) => ({ ...L, ...!L.color && v && m ? { color: qo(...v.map((A) => A / m * 255)) } : {} })), "OBJ");
}
function mu(e, t = "model.mtl") {
  if (e = e.filter((c) => !c.reference && !c.hole && c.indices.length > 0), !e.length)
    throw new Error(p("The design has no solid triangles to export"));
  const n = [...new Set(e.map((c) => (/^#[0-9a-f]{6}$/i.test(c.color) ? c.color : "#cccccc").toLowerCase()))], o = (c) => "color_" + c.slice(1), r = ["# CrispCAD OBJ, millimetres", `mtllib ${t}`];
  let i = 1;
  const s = (c) => String(+c.toPrecision(9));
  for (const c of e) {
    const l = (/^#[0-9a-f]{6}$/i.test(c.color) ? c.color : "#cccccc").toLowerCase();
    r.push(`o ${c.name.replace(/[\r\n]+/g, " ") || "Body"}`, `usemtl ${o(l)}`);
    for (let h = 0; h < c.positions.length; h += 3)
      r.push(`v ${s(c.positions[h])} ${s(c.positions[h + 1])} ${s(c.positions[h + 2])}`);
    for (let h = 0; h < c.indices.length; h += 3)
      r.push(`f ${c.indices[h] + i} ${c.indices[h + 1] + i} ${c.indices[h + 2] + i}`);
    i += c.positions.length / 3;
  }
  const a = ["# CrispCAD materials", ...n.flatMap((c) => {
    const [l, h, y] = [1, 3, 5].map((x) => parseInt(c.slice(x, x + 2), 16) / 255);
    return [`newmtl ${o(c)}`, `Kd ${+l.toFixed(6)} ${+h.toFixed(6)} ${+y.toFixed(6)}`, "Ka 0 0 0", "Ks 0 0 0", "d 1", "illum 1", ""];
  })];
  return { obj: r.join(`
`) + `
`, mtl: a.join(`
`) };
}
function Df(e, t, n = []) {
  const { obj: o, mtl: r } = mu(e, `${t}.mtl`);
  return Ro({ [`${t}.obj`]: Gt(n.map((i) => `# ${i}
`).join("") + o), [`${t}.mtl`]: Gt(r) });
}
const jo = { char: 1, int8: 1, uchar: 1, uint8: 1, short: 2, int16: 2, ushort: 2, uint16: 2, int: 4, int32: 4, uint: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 }, gu = {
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
}, po = (e) => Object.hasOwn(jo, e), bt = (e) => new Error(p`The PLY file cannot be read: ${e}`);
function yu(e) {
  Yo(e, "PLY");
  const t = new TextDecoder("latin1").decode(e.subarray(0, Math.min(e.length, 1048576))), n = t.search(/^end_header[ \t]*\r?$/m);
  if (!/^﻿?ply\r?\n/.test(t) || n < 0)
    throw bt("no ply header");
  const o = t.indexOf(`
`, n) + 1;
  let r;
  const i = [];
  for (const ee of t.slice(0, o).split(/\r?\n/).map((te) => te.trim()).slice(1)) {
    if (!ee || ee === "end_header" || /^(comment|obj_info)\b/.test(ee))
      continue;
    const te = ee.split(/\s+/);
    if (te[0] === "format") {
      if (!["ascii", "binary_little_endian", "binary_big_endian"].includes(te[1]) || te[2] !== "1.0")
        throw bt(ee);
      r = te[1];
    } else if (te[0] === "element") {
      const Q = Number(te[2]);
      if (te.length !== 3 || !Number.isSafeInteger(Q) || Q < 0)
        throw bt(ee);
      i.push({ name: te[1], count: Q, properties: [] });
    } else if (te[0] === "property") {
      const Q = i.at(-1);
      if (!Q)
        throw bt(ee);
      if (te[1] === "list") {
        if (te.length !== 5 || !po(te[2]) || !po(te[3]))
          throw bt(ee);
        Q.properties.push({ kind: "list", countType: te[2], itemType: te[3], name: te[4] });
      } else {
        if (te.length !== 3 || !po(te[1]))
          throw bt(ee);
        Q.properties.push({ kind: "scalar", type: te[1], name: te[2] });
      }
    } else
      throw bt(ee);
  }
  if (!r)
    throw bt("no format");
  const s = i.find((ee) => ee.name === "vertex"), a = i.find((ee) => ee.name === "face");
  if (!s?.count || !a?.count)
    throw bt(p("it needs vertex and face elements"));
  if (s.count * 3 > wn * 4)
    throw new Error(p`The ${"PLY"} file has invalid or excessive triangle data.`);
  const c = (ee) => s.properties.findIndex((te) => te.kind === "scalar" && te.name === ee), [l, h, y, x, v, m] = ["x", "y", "z", "red", "green", "blue"].map(c);
  if (l < 0 || h < 0 || y < 0)
    throw bt(p("vertices need x, y and z"));
  const L = a.properties.findIndex((ee) => ee.kind === "list" && (ee.name === "vertex_indices" || ee.name === "vertex_index"));
  if (L < 0)
    throw bt(p("faces need vertex_indices"));
  const A = r === "ascii" ? new TextDecoder().decode(e.subarray(o)).split(/\s+/).filter(Boolean) : void 0, N = new DataView(e.buffer, e.byteOffset, e.byteLength), q = r === "binary_little_endian";
  let z = 0, S = o;
  const E = (ee) => {
    let te;
    if (A) {
      if (z >= A.length)
        throw bt(p("the data ends early"));
      te = Number(A[z++]);
    } else {
      if (S + jo[ee] > N.byteLength)
        throw bt(p("the data ends early"));
      te = gu[ee](N, S, q), S += jo[ee];
    }
    if (!Number.isFinite(te))
      throw bt(p("a value is not a number"));
    return te;
  }, V = [], Z = new Float64Array(s.count * 3), H = [0, 0, 0];
  let R = 0;
  const J = x >= 0 && s.properties[x].type.startsWith("float") ? 255 : 1;
  for (const ee of i)
    for (let te = 0; te < ee.count; te++) {
      const Q = [];
      let d;
      for (const [b, w] of ee.properties.entries()) {
        if (w.kind === "scalar") {
          Q[b] = E(w.type);
          continue;
        }
        const M = E(w.countType);
        if (!Number.isSafeInteger(M) || M < 0 || M > 1e6)
          throw bt(p("a list has an invalid length"));
        const $ = [];
        for (let F = 0; F < M; F++)
          $.push(E(w.itemType));
        ee === a && b === L && (d = $);
      }
      if (ee === s)
        Z.set([Q[l], Q[h], Q[y]], 3 * te), x >= 0 && v >= 0 && m >= 0 && (H[0] += Q[x] * J, H[1] += Q[v] * J, H[2] += Q[m] * J, R++);
      else if (ee === a && d) {
        if (d.some((b) => !Number.isInteger(b) || b < 0 || b >= s.count))
          throw new Error(p("The PLY file has a face that references a missing vertex."));
        for (let b = 1; b + 1 < d.length; b++)
          for (const w of [d[0], d[b], d[b + 1]])
            V.push(Z[3 * w], Z[3 * w + 1], Z[3 * w + 2]);
        if (V.length > wn)
          throw new Error(p`The ${"PLY"} file has invalid or excessive triangle data.`);
      }
    }
  return Vo([{ name: "", positions: V, indices: [], ...R ? { color: qo(H[0] / R, H[1] / R, H[2] / R) } : {} }], "PLY");
}
const bu = { micron: 1e-3, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1e3 }, dn = `(?:[^<>"']|"[^"<]*"|'[^'<]*')*`;
function Qe(e, t) {
  for (const n of e.matchAll(/(?:^|\s)([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))
    if (n[1] === t)
      return n[2] ?? n[3];
}
const wu = (e) => e.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
function mo(e) {
  if (e === void 0)
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  const t = e.trim().split(/\s+/).map(Number);
  if (t.length !== 12 || t.some((n) => !Number.isFinite(n)))
    throw new Error(p("The 3MF file has an invalid transform."));
  return [t[0], t[3], t[6], t[9], t[1], t[4], t[7], t[10], t[2], t[5], t[8], t[11]];
}
function xu(e, t) {
  const n = new Array(12).fill(0);
  for (let o = 0; o < 3; o++) {
    for (let r = 0; r < 3; r++)
      n[o * 4 + r] = e[o * 4] * t[r] + e[o * 4 + 1] * t[4 + r] + e[o * 4 + 2] * t[8 + r];
    n[o * 4 + 3] = e[o * 4] * t[3] + e[o * 4 + 1] * t[7] + e[o * 4 + 2] * t[11] + e[o * 4 + 3];
  }
  return n;
}
const oi = (e) => e[0] * (e[5] * e[10] - e[6] * e[9]) - e[1] * (e[4] * e[10] - e[6] * e[8]) + e[2] * (e[4] * e[9] - e[5] * e[8]), Mu = (e) => e && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(e) ? e.slice(0, 7).toLowerCase() : void 0;
function vu(e) {
  Yo(e, "3MF");
  let t;
  try {
    t = Ti(e);
  } catch {
    throw new Error(p("The 3MF file is not a readable ZIP archive."));
  }
  const n = (m) => `/${m.replace(/^\/+/, "")}`.toLowerCase(), o = new Map(Object.keys(t).map((m) => [n(m), m])), r = (m) => {
    const L = o.get(n(m));
    return L === void 0 ? void 0 : new TextDecoder().decode(t[L]);
  };
  let i;
  const s = r("_rels/.rels");
  if (s)
    for (const m of s.matchAll(/<Relationship\b([^>]*)\/?>/gi)) {
      const L = Qe(m[1], "Target");
      if (L && /3dmodel$/.test(Qe(m[1], "Type") ?? "") && o.has(n(L))) {
        i = L;
        break;
      }
    }
  if (i ?? (i = o.has(n("3D/3dmodel.model")) ? "3D/3dmodel.model" : void 0), !i || r(i) === void 0)
    throw new Error(p("The 3MF file has no 3D model part."));
  const a = /* @__PURE__ */ new Map(), c = (m) => {
    const L = a.get(n(m));
    if (L)
      return L;
    const A = r(m);
    if (A === void 0)
      throw new Error(p`The 3MF file is missing the model part ${m}.`);
    const N = new RegExp(`<model\\b(${dn})>`, "i").exec(A)?.[1] ?? "", q = bu[Qe(N, "unit") ?? "millimeter"];
    if (q === void 0)
      throw new Error(p("The 3MF file uses an unsupported unit."));
    const z = [...N.matchAll(/(?:^|\s)xmlns:([A-Za-z_][\w.-]*)\s*=\s*"([^"]*)"/g)].find((R) => R[2] === "http://schemas.microsoft.com/3dmanufacturing/production/2015/06")?.[1], S = /* @__PURE__ */ new Map();
    for (const R of A.matchAll(new RegExp(`<(?:[\\w]+:)?(basematerials|colorgroup)\\b(${dn})>([\\s\\S]*?)</(?:[\\w]+:)?\\1\\s*>`, "gi"))) {
      const J = Qe(R[2], "id");
      J && S.set(J, [...R[3].matchAll(new RegExp(`<(?:[\\w]+:)?(?:base|color)\\b(${dn})/?>`, "gi"))].map((ee) => Mu(Qe(ee[1], "displaycolor") ?? Qe(ee[1], "color")) ?? ""));
    }
    const E = (R, J) => R === void 0 ? void 0 : S.get(R)?.[Number(J ?? 0)] || void 0, V = /* @__PURE__ */ new Map();
    for (const R of A.matchAll(new RegExp(`<object\\b(${dn})>([\\s\\S]*?)</object\\s*>`, "gi"))) {
      const J = Qe(R[1], "id");
      if (!J)
        continue;
      const ee = { name: Qe(R[1], "name") !== void 0 ? wu(Qe(R[1], "name")) : void 0, color: E(Qe(R[1], "pid"), Qe(R[1], "pindex")) }, te = /<mesh\b[^>]*>([\s\S]*?)<\/mesh\s*>/i.exec(R[2])?.[1];
      if (te !== void 0) {
        const Q = [];
        for (const w of te.matchAll(/<vertex\b([^>]*)\/?\s*>/gi))
          Q.push(...["x", "y", "z"].map((M) => Number(Qe(w[1], M))));
        if (Q.some((w) => !Number.isFinite(w)))
          throw new Error(p("The 3MF file has invalid vertex coordinates."));
        const d = [], b = [];
        for (const w of te.matchAll(/<triangle\b([^>]*)\/?\s*>/gi)) {
          const M = ["v1", "v2", "v3"].map(($) => Number(Qe(w[1], $)));
          if (M.some(($) => !Number.isInteger($) || $ < 0 || $ >= Q.length / 3))
            throw new Error(p("The 3MF file has a triangle that references a missing vertex."));
          if (d.push(M), b.push(E(Qe(w[1], "pid") ?? Qe(R[1], "pid"), Qe(w[1], "p1"))), d.length * 9 > wn)
            throw new Error(p`The ${"3MF"} file has invalid or excessive triangle data.`);
        }
        ee.mesh = { vertices: Q, triangles: d, colors: b };
      } else {
        const Q = /<components\b[^>]*>([\s\S]*?)<\/components\s*>/i.exec(R[2])?.[1] ?? "";
        ee.components = [...Q.matchAll(new RegExp(`<component\\b(${dn})>`, "gi"))].map((d) => ({ objectId: Qe(d[1], "objectid") ?? "", ...z && Qe(d[1], `${z}:path`) ? { path: Qe(d[1], `${z}:path`) } : {}, transform: mo(Qe(d[1], "transform")) }));
      }
      V.set(J, ee);
    }
    const Z = new RegExp(`<build\\b${dn}(?:/\\s*>|>([\\s\\S]*?)</build\\s*>)`, "i").exec(A), H = { unit: q, objects: V, ...Z ? { build: Z[1] ?? "" } : {}, ...z ? { pathAttribute: `${z}:path` } : {} };
    return a.set(n(m), H), H;
  }, l = c(i), h = [];
  let y = 0;
  const x = (m, L, A, N, q) => {
    if (q > 64)
      throw new Error(p("The 3MF file nests components too deeply."));
    const z = L ? c(L) : l, S = z.objects.get(m);
    if (!S)
      throw new Error(p`The 3MF file references a missing object ${m}.`);
    if (N.color ?? (N.color = S.color), S.components) {
      for (const H of S.components)
        x(H.objectId, H.path ?? L, xu(A, H.transform), N, q + 1);
      return;
    }
    const E = S.mesh, V = oi(A) < 0, Z = l.unit;
    if (oi(A) === 0)
      throw new Error(p("The 3MF file has an invalid transform."));
    if (N.color ?? (N.color = E.colors.find(Boolean)), y += E.triangles.length, y * 9 > wn)
      throw new Error(p`The ${"3MF"} file has invalid or excessive triangle data.`);
    for (const [H, R, J] of E.triangles)
      for (const ee of V ? [H, J, R] : [H, R, J]) {
        const te = E.vertices[3 * ee], Q = E.vertices[3 * ee + 1], d = E.vertices[3 * ee + 2];
        N.positions.push((A[0] * te + A[1] * Q + A[2] * d + A[3]) * Z, (A[4] * te + A[5] * Q + A[6] * d + A[7]) * Z, (A[8] * te + A[9] * Q + A[10] * d + A[11]) * Z);
      }
  }, v = l.build !== void 0 ? [...l.build.matchAll(new RegExp(`<item\\b(${dn})>`, "gi"))].map((m) => ({ objectId: Qe(m[1], "objectid") ?? "", path: l.pathAttribute ? Qe(m[1], l.pathAttribute) : void 0, transform: mo(Qe(m[1], "transform")) })) : [...l.objects.keys()].map((m) => ({ objectId: m, path: void 0, transform: mo(void 0) }));
  for (const m of v) {
    const A = { name: (m.path ? c(m.path) : l).objects.get(m.objectId)?.name?.trim() || p`Object ${m.objectId}`, positions: [], indices: [], ...m.path ? {} : { objectId: m.objectId } };
    x(m.objectId, m.path, m.transform, A, 0), h.push(A);
  }
  return Vo(h, "3MF");
}
const Jt = 1048576, Tf = Object.freeze({ maxFileBytes: 16 * Jt, maxProjectJsonBytes: 16 * Jt, maxEntries: 4096, maxExpandedBytes: 64 * Jt, maxEntryBytes: 16 * Jt, maxRatio: 1e3, maxNodes: 2e3, maxStates: 5001, maxDepth: 16, maxMeshCoordinates: 75e4 }), ma = Object.freeze({ maxFileBytes: 64 * Jt, maxProjectJsonBytes: 64 * Jt, maxEntries: 4096, maxExpandedBytes: 256 * Jt, maxEntryBytes: 64 * Jt, maxRatio: 1e3, maxNodes: 1e4, maxStates: 5001, maxDepth: 32, maxMeshCoordinates: 3e6 }), $u = ["com.layerling.project", "com.sketchforge.project"], go = 4, Et = (e) => !!e && typeof e == "object" && !Array.isArray(e), Ut = (e, t = 512) => typeof e == "string" && e.length > 0 && e.length <= t, Je = (e) => {
  throw new At(p`The .lyl file is malformed: ${e}.`);
}, ku = ["x", "z", "elevation", "rotation", "rotationX", "rotationZ"], Su = ["width", "depth", "height"];
function Eu(e, t = ma) {
  if (!e.byteLength)
    throw new At(p("The .lyl file is empty."));
  if (e.byteLength > t.maxFileBytes)
    throw new At(p`The .lyl file is larger than ${Math.floor(t.maxFileBytes / Jt)} MiB.`);
  if (e.find((R) => R > 32) === 123)
    throw new At(p("This is a plain-JSON layerling prototype file (format version 0). Open it in layerling and save it again to get a current .lyl file."));
  const o = _c(e, t), r = o.get("project.json") ?? Je(p("project.json is missing"));
  if (r.size > t.maxProjectJsonBytes)
    throw new At(p`project.json in the .lyl file is larger than ${Math.floor(t.maxProjectJsonBytes / Jt)} MiB.`);
  let i;
  try {
    i = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(Es(e, r)));
  } catch (R) {
    if (R instanceof At)
      throw R;
    Je(p("project.json is not valid JSON"));
  }
  Et(i) || Je(p("project.json is not an object"));
  const s = i;
  if (!$u.includes(s.schema))
    throw new At(p`The .lyl file is not a layerling project (schema ${String(s.schema).slice(0, 60)}).`);
  const a = s.formatVersion, c = s.minimumReaderVersion ?? a;
  if ((!Number.isInteger(a) || a < 1 || !Number.isInteger(c) || c < 1) && Je(p("the format version")), a > go || c > go)
    throw new At(p`The .lyl file needs a reader for format version ${Math.max(a, c)}; CrispCAD reads versions 1 to ${go}.`);
  const l = Et(s.metadata) ? s.metadata : {};
  s.assets !== void 0 && !Array.isArray(s.assets) && Je(p("the asset list"));
  const h = /* @__PURE__ */ new Map(), y = /* @__PURE__ */ new Map();
  for (const R of s.assets ?? []) {
    (!Et(R) || !Ut(R.id, 200) || !Ut(R.kind, 64) || !Ut(R.path, 400) || !Number.isInteger(R.byteLength) || R.byteLength < 0 || typeof R.sha256 != "string" || !/^[0-9a-f]{64}$/.test(R.sha256)) && Je(p("an asset record"));
    const J = R;
    h.has(J.id) && Je(p`asset ${J.id} is listed twice`), J.path.startsWith("assets/") || Je(p`asset ${J.id} lies outside assets/`);
    const ee = o.get(J.path) ?? Je(p`asset ${J.id} is missing`);
    ee.size !== J.byteLength && Je(p`asset ${J.id} has the wrong length`), J.kind === "attachment" && a < 3 && Je(p("attachments in a package older than version 3")), h.set(J.id, J), y.set(J.id, ee);
  }
  const x = /* @__PURE__ */ new Map();
  for (const [R, J] of y) {
    const ee = Es(e, J);
    Tr(ee) !== h.get(R).sha256 && Je(p`asset ${R} does not match its SHA-256`), (h.get(R).kind === "derived-mesh" || h.get(R).kind === "source") && x.set(R, ee);
  }
  const v = (R) => x.get(R) ?? Je(p`asset ${R} is not geometry`);
  s.attachments !== void 0 && (Array.isArray(s.attachments) || Je(p("the attachment list")), a < 3 && s.attachments.length && Je(p("attachments in a package older than version 3"))), (!Array.isArray(s.states) || !s.states.length) && Je(p("the state list"));
  const m = s.states;
  if (m.length > t.maxStates)
    throw new At(p`The .lyl file has more than ${t.maxStates} undo states.`);
  const L = /* @__PURE__ */ new Set();
  for (const R of m)
    (!Et(R) || !Ut(R.id, 200)) && Je(p("a state")), L.has(R.id) && Je(p("a state is listed twice")), L.add(R.id);
  let A = s.sceneStateId;
  if (A === void 0 && Et(s.history) && Array.isArray(s.history.entries) && Number.isInteger(s.history.index)) {
    const R = s.history.entries[s.history.index];
    Et(R) && (A = R.stateId);
  }
  A === void 0 && m.length === 1 && (A = m[0].id), (!Ut(A, 200) || !L.has(A)) && Je(p("the current state is missing"));
  const N = m.find((R) => R.id === A);
  if ((!Array.isArray(N.nodes) || !Array.isArray(N.rootNodeIds)) && Je(p("the current state has no nodes")), N.nodes.length > t.maxNodes)
    throw new At(p`The .lyl file has more than ${t.maxNodes} objects.`);
  const q = /* @__PURE__ */ new Map();
  for (const R of N.nodes) {
    (!Et(R) || !Ut(R.nodeId, 1024) || !Et(R.definition)) && Je(p("an object node"));
    const J = R, ee = J.definition;
    q.has(J.nodeId) && Je(p`object ${String(J.nodeId).slice(0, 80)} is listed twice`), Ut(ee.kind, 64) || Je(p`object ${String(ee.name ?? J.nodeId).slice(0, 80)} has no kind`);
    for (const Q of ku)
      ee[Q] !== void 0 && (typeof ee[Q] != "number" || !Number.isFinite(ee[Q]) || Math.abs(ee[Q]) > 1e7) && Je(p`object ${String(ee.name ?? J.nodeId).slice(0, 80)} has an invalid ${Q}`);
    for (const Q of Su)
      (typeof ee[Q] != "number" || !Number.isFinite(ee[Q]) || ee[Q] < 0 || ee[Q] > 1e7) && Je(p`object ${String(ee.name ?? J.nodeId).slice(0, 80)} has an invalid ${Q}`);
    if (J.importedMesh !== void 0) {
      Et(J.importedMesh) || Je(p("an imported mesh record"));
      const Q = J.importedMesh;
      for (const d of ["meshAssetId", "sourceAssetId"])
        Q[d] !== void 0 && (!Ut(Q[d], 200) || !h.has(Q[d])) && Je(p`object ${String(ee.name ?? J.nodeId).slice(0, 80)} refers to a missing asset`);
    }
    const te = J.groupedShapeNodeIds ?? [];
    (!Array.isArray(te) || te.some((Q) => !Ut(Q, 1024))) && Je(p("a group member list")), q.set(J.nodeId, { nodeId: J.nodeId, objectType: typeof J.objectType == "string" ? J.objectType : "native", definition: ee, ...J.importedMesh ? { importedMesh: J.importedMesh } : {}, children: te, raw: J });
  }
  const z = N.rootNodeIds;
  z.some((R) => typeof R != "string" || !q.has(R)) && Je(p("a top-level object is missing")), new Set(z).size !== z.length && Je(p("a top-level object is listed twice"));
  const S = /* @__PURE__ */ new Map();
  for (const R of q.values())
    for (const J of R.children)
      q.has(J) || Je(p`group ${String(R.definition.name ?? R.nodeId).slice(0, 80)} has a missing member`), (S.has(J) || z.includes(J)) && Je(p("an object belongs to two groups")), S.set(J, R.nodeId);
  const E = (R) => {
    let J = 0;
    for (let ee = R; ee !== void 0 && !(++J > t.maxDepth + 1); ee = S.get(ee))
      ;
    return J;
  };
  for (const R of q.keys())
    if (E(R) > t.maxDepth)
      throw new At(p`Groups in the .lyl file nest deeper than ${t.maxDepth} levels (or form a cycle).`);
  const V = /* @__PURE__ */ new Set(), Z = (R) => {
    if (!V.has(R)) {
      V.add(R);
      for (const J of q.get(R).children)
        Z(J);
    }
  };
  z.forEach((R) => Z(R));
  for (const R of q.keys())
    V.has(R) || Je(p("an object belongs to no group and is not top-level"));
  const H = (R) => Array.isArray(R) ? R : [];
  return {
    name: Ut(l.projectName, 200) ? l.projectName : "",
    formatVersion: a,
    schema: s.schema,
    ...typeof s.createdWithVersion == "string" ? { createdWithVersion: s.createdWithVersion.slice(0, 40) } : {},
    ...typeof l.units == "string" ? { units: l.units } : {},
    roots: z,
    nodes: q,
    assets: h,
    groups: H(s.groups).filter(Et),
    features: H(s.features).filter(Et),
    sketches: H(s.sketches).length,
    exactCad: H(s.exactCad).length,
    attachments: H(s.attachments).length,
    states: m.length,
    workplanes: H(s.workplanes).filter((R) => Et(R) && R.kind !== "base").length,
    editor: Et(s.editor) ? s.editor : void 0,
    thumbnail: o.has("thumbnail.png"),
    asset: v
  };
}
const ga = [1, 0, 0, 0, 1, 0, 0, 0, 1], Tn = (e, t) => {
  const n = new Array(9).fill(0);
  for (let o = 0; o < 3; o++)
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 3; i++)
        n[o * 3 + r] += e[o * 3 + i] * t[i * 3 + r];
  return n;
}, Dr = (e, t) => [e[0] * t[0] + e[1] * t[1] + e[2] * t[2], e[3] * t[0] + e[4] * t[1] + e[5] * t[2], e[6] * t[0] + e[7] * t[1] + e[8] * t[2]], ya = (e, t) => [e[0] + t[0], e[1] + t[1], e[2] + t[2]], ba = (e) => [e[0], e[3], e[6], e[1], e[4], e[7], e[2], e[5], e[8]];
function yo(e, t) {
  const n = t * Math.PI / 180, o = Math.cos(n), r = Math.sin(n);
  return e === "x" ? [1, 0, 0, 0, o, -r, 0, r, o] : e === "y" ? [o, 0, r, 0, 1, 0, -r, 0, o] : [o, -r, 0, r, o, 0, 0, 0, 1];
}
const Oo = [1, 0, 0, 0, 0, -1, 0, 1, 0], Au = (e) => Dr(Oo, e), Yn = (e) => Math.abs(e) < 1e-9 ? 0 : Number(e.toFixed(9)), Cu = { origin: [0, 0, 0], R: ga, scale: [1, 1, 1] }, We = (e, t, n = 0) => typeof e[t] == "number" && Number.isFinite(e[t]) ? e[t] : n, Iu = (e) => typeof e.color == "string" && /^#[0-9a-fA-F]{6}$/.test(e.color) ? e.color.toLowerCase() : "#9aa7b4", ju = (e, t) => (typeof e.name == "string" && e.name.trim() ? e.name.trim() : t).replace(/[\u0000-\u001f]/g, " ").slice(0, 150), Ou = /* @__PURE__ */ new Set(["id", "name", "kind", "color", "x", "z", "elevation", "size", "width", "depth", "height", "rotation", "rotationX", "rotationZ", "locked", "hidden", "hole", "steps", "segments", "transparent"]), wa = (e) => e == null || e === !1 || e === 0 || e === "" || Array.isArray(e) && !e.length || typeof e == "object" && e !== null && !Array.isArray(e) && !Object.keys(e).length, jt = (e, t) => {
  const n = Fc(e);
  return Bc({ ...n, values: { ...n.values, ...t } });
}, nn = 32, Du = {
  box: { keys: ["radius"], build: (e, t, n, o) => ({ node: { kind: "box", size: [t, o, n] } }) },
  cylinder: { keys: [], build: (e, t, n, o, r) => Math.abs(t - o) < 1e-9 ? { node: { kind: "cylinder", radius: t / 2, height: n, segments: 64 } } : r(jt("ellipse", { width: t, depth: o, height: n, segments: nn })) },
  ellipse: { keys: [], build: (e, t, n, o, r) => r(jt("ellipse", { width: t, depth: o, height: n, segments: nn })) },
  sphere: { keys: [], build: (e, t, n, o) => ({ node: { kind: "sphere", radius: t / 2, segments: 48 }, scale: [1, o / t, n / t] }) },
  cone: { keys: ["topRadius", "baseRadius"], build: (e, t, n, o, r) => {
    const i = We(e, "baseRadius", t / 2), s = i > 0 ? We(e, "topRadius", 0) / i * t / 2 : 0, a = s > 1e-9 ? r(jt("frustum", { bottomDiameter: t, topDiameter: 2 * s, height: n, segments: nn })) : r(jt("cone", { diameter: t, height: n, segments: nn }));
    return a && { ...a, scale: [1, o / t, 1] };
  } },
  halfSphere: { keys: [], build: (e, t, n, o, r) => {
    const i = r(jt("hemisphere", { radius: t / 2, profileSegments: 16, segments: nn }));
    return i && { ...i, scale: [1, o / t, n / (t / 2)] };
  } },
  paraboloid: { keys: [], build: (e, t, n, o, r) => {
    const i = r(jt("paraboloid", { diameter: t, height: n, profileSegments: 16, segments: nn }));
    return i && { ...i, scale: [1, o / t, 1] };
  } },
  torus: { keys: ["torusTubeRatio"], build: (e, t, n, o, r) => {
    const i = n / 2, s = t / 2 - i;
    if (!(s > i * 0.05))
      return;
    const a = r(jt("torus", { majorRadius: s, tubeRadius: i, segments: nn, tubeSegments: 24 }));
    return a && { ...a, scale: [1, o / t, 1] };
  } },
  tube: { keys: ["bevel"], build: (e, t, n, o, r) => {
    const i = We(e, "bevel", t / 4);
    if (!(i > 0 && i < t / 2))
      return;
    const s = r(jt("tube", { outerDiameter: t, wallThickness: i, height: n, segments: nn }));
    return s && { ...s, scale: [1, o / t, 1] };
  } },
  polygon: { keys: ["sides", "polygonRoof"], build: (e, t, n, o, r) => {
    const i = Math.round(We(e, "sides", 6));
    if (i < 3 || i > 32)
      return;
    const s = r(jt("polygon", { diameter: 2, height: n, sides: i }));
    if (!s)
      return;
    const a = Array.from({ length: i }, (y, x) => Math.sin(2 * Math.PI * x / i)), c = Array.from({ length: i }, (y, x) => -Math.cos(2 * Math.PI * x / i)), l = Math.max(...a) - Math.min(...a), h = Math.max(...c) - Math.min(...c);
    return { ...s, scale: [t / l, o / h, 1] };
  } },
  pyramid: { keys: ["sides", "topWidth", "topDepth"], build: (e, t, n, o, r) => Math.round(We(e, "sides", 4)) === 4 && !We(e, "topWidth") && !We(e, "topDepth") ? r(jt("pyramid", { width: t, depth: o, height: n })) : void 0 },
  wedge: { keys: [], build: (e, t, n, o, r) => r(jt("wedge", { width: t, depth: o, height: n })) },
  // Layerling rounds the upright edges only (topBottomFillet rounds top and bottom, listed if set);
  // CrispCAD's rounded-box rounds every edge, so the body is built as a prism mesh of that outline.
  roundedBox: { keys: ["cornerFillet", "roundedBoxQuality"], build: (e, t, n, o) => ({ node: Tu(t, o, n, Math.min(Math.max(We(e, "cornerFillet", 0), 0), t / 2, o / 2), Math.max(2, Math.min(32, Math.round(We(e, "roundedBoxQuality", 8))))), mesh: !0 }) },
  slot: { keys: ["bevel"], build: (e, t, n, o, r) => t >= o ? r(jt("capsule", { length: t, width: o, height: n, segments: 24 })) : void 0 }
};
function Tu(e, t, n, o, r) {
  const i = [], s = [[e / 2 - o, t / 2 - o, 0], [-e / 2 + o, t / 2 - o, 90], [-e / 2 + o, -t / 2 + o, 180], [e / 2 - o, -t / 2 + o, 270]];
  for (const [y, x, v] of s)
    for (let m = 0; m <= (o > 0 ? r : 0); m++) {
      const L = (v + 90 * m / r) * Math.PI / 180;
      i.push([y + o * Math.cos(L), x + o * Math.sin(L)]);
    }
  const a = [], c = i.length, l = -n / 2, h = n / 2;
  for (let y = 0; y < c; y++) {
    const [x, v] = i[y], [m, L] = i[(y + 1) % c];
    a.push(0, 0, h, x, v, h, m, L, h, 0, 0, l, m, L, l, x, v, l, x, v, l, m, L, l, m, L, h, x, v, l, m, L, h, x, v, h);
  }
  return { kind: "mesh", positions: a.map(Yn), indices: Ma(a) };
}
function Nu(e, t) {
  const n = [];
  return e === "box" && We(t, "radius") > 0 && n.push(p("rounded edges")), ["cylinder", "ellipse", "slot"].includes(e) && We(t, "bevel") > 0 && n.push(p("bevelled edges")), e === "roundedBox" && We(t, "topBottomFillet") > 0 && n.push(p("rounded top and bottom")), n;
}
function ut(e, t, n, o = 1) {
  const r = e.get(t) ?? { count: 0, names: [] };
  r.count += o, r.names.length < 5 && n && !r.names.includes(n) && r.names.push(n), e.set(t, r);
}
function Pu(e, t) {
  const n = Tn(Tn(yo("x", We(e, "rotationX")), yo("y", We(e, "rotation"))), yo("z", We(e, "rotationZ"))), o = t.scale, r = Math.abs(o[0] - o[1]) < 1e-9 && Math.abs(o[1] - o[2]) < 1e-9;
  let i = [We(e, "width"), We(e, "height"), We(e, "depth")], s = !0;
  if (r)
    i = [i[0] * o[0], i[1] * o[0], i[2] * o[0]];
  else if (n.every((l) => Math.abs(l) < 1e-9 || Math.abs(Math.abs(l) - 1) < 1e-9)) {
    const l = ba(n).map(Math.abs), h = Dr(l, o);
    i = [i[0] * h[0], i[1] * h[1], i[2] * h[2]];
  } else
    s = !1;
  const a = [We(e, "x") * o[0], (We(e, "elevation") + We(e, "height") / 2) * o[1], We(e, "z") * o[2]];
  return { centre: ya(t.origin, Dr(t.R, a)), R: Tn(t.R, n), size: i, scaled: !r || Math.abs(o[0] - 1) > 1e-9, ok: s };
}
function si(e, t, n = [1, 1, 1], o = ga) {
  const r = Po(Tn(Tn(Tn(Oo, t), ba(Oo)), o));
  return { position: Au(e).map(Yn), rotation: r.map(Yn), scale: n.map((i) => Yn(i)) };
}
function Lu(e) {
  if (e.length < 16)
    return;
  const t = new TextDecoder().decode(e.subarray(0, 8));
  if (t !== "LYLMSH1\0" && t !== "SKFMSH1\0")
    return;
  const n = new DataView(e.buffer, e.byteOffset, e.byteLength), o = n.getUint32(8, !0), r = n.getUint32(12, !0);
  if (o % 9 || o === 0 || r !== 0 && r !== o || e.length !== 16 + 8 * (o + r))
    return;
  const i = new Array(o);
  for (let s = 0; s < o; s++) {
    const a = n.getFloat64(16 + 8 * s, !0);
    if (!Number.isFinite(a) || Math.abs(a) > 1e7)
      return;
    i[s] = a;
  }
  return i;
}
function xa(e) {
  const t = [1 / 0, 1 / 0, 1 / 0], n = [-1 / 0, -1 / 0, -1 / 0];
  for (let o = 0; o < e.length; o += 3)
    for (let r = 0; r < 3; r++)
      t[r] = Math.min(t[r], e[o + r]), n[r] = Math.max(n[r], e[o + r]);
  return { min: t, max: n };
}
function Ru(e, t) {
  const n = xa(e), o = n.min.map((a, c) => (a + n.max[c]) / 2), r = n.min.map((a, c) => n.max[c] - a), i = [t[0], t[2], t[1]], s = r.map((a, c) => a > 1e-12 ? i[c] / a : 1);
  return e.map((a, c) => Yn((a - o[c % 3]) * s[c % 3]));
}
const Ma = (e) => Array.from({ length: e.length / 3 }, (t, n) => n);
function _u(e, t) {
  const n = t.importedMesh, o = t.definition, r = typeof n?.meshAssetId == "string" ? n.meshAssetId : void 0, i = typeof n?.sourceAssetId == "string" ? n.sourceAssetId : void 0;
  if (i) {
    const s = e.project.assets.get(i), a = String(s.sourceFormat ?? s.path.split(".").pop() ?? "").toLowerCase(), c = e.project.asset(i);
    if (["stl", "obj", "3mf"].includes(a)) {
      let l;
      try {
        a === "stl" ? l = ca(c).positions : l = (pa(`source.${a}`, c) ?? []).flatMap((h) => h.positions);
      } catch {
        if (!r)
          return { reason: p`${a.toUpperCase()} source that cannot be read` };
        l = [];
      }
      if (l.length) {
        const h = [We(n, "baseWidth", NaN), We(n, "baseDepth", NaN), We(n, "baseHeight", NaN)], y = xa(l), x = y.min.map((m, L) => y.max[L] - m), v = (m) => h.every((L, A) => !Number.isFinite(L) || Math.abs(L - m[A]) <= 1e-3 * Math.max(1, L));
        if (!v(x) && v([x[0], x[2], x[1]]))
          for (let m = 0; m < l.length; m += 3) {
            const L = l[m + 1];
            l[m + 1] = -l[m + 2], l[m + 2] = L;
          }
        return { positions: l };
      }
    } else if (!r)
      return { reason: p`${a.toUpperCase() || "?"} source (import it on its own)` };
  }
  if (r) {
    const s = Lu(e.project.asset(r));
    if (!s)
      return { reason: p("mesh asset in an unknown layout") };
    const a = new Array(s.length);
    for (let c = 0; c < s.length; c += 3)
      a[c] = s[c], a[c + 1] = -s[c + 2], a[c + 2] = s[c + 1];
    return { positions: a };
  }
  return { reason: p`${String(o.kind)} without geometry` };
}
function pr(e, t) {
  const n = Ie();
  return e.fragment.nodes[n] = { ...t, id: n }, n;
}
function Fu(e) {
  return (t) => {
    if (!e.generated)
      return;
    const n = e.generated(t, t.preset), o = n.nodes[n.roots[0]];
    if (n.roots.length !== 1 || !o)
      return;
    const { id: r, name: i, color: s, transform: a, ...c } = o;
    return { node: c, version: n.version, preset: !0 };
  };
}
function ii(e, t, n, o) {
  for (const [r, i] of Object.entries(t))
    Ou.has(r) || o.includes(r) || r.startsWith("grouped") || r === "groupOperation" || r === "multicolor" || wa(i) || ut(e.simplified, p`setting ${r}`, n);
}
function Do(e, t, n, o, r) {
  const i = e.project.nodes.get(t), s = i.definition, a = String(s.kind), c = ju(s, a), l = Pu(s, n), h = Iu(s), y = s.hole === !0 ? { role: "hole" } : {};
  s.locked === !0 && ut(e.simplified, p("lock"), c), s.hidden === !0 && o && ut(e.simplified, p("hidden state of a group member"), c);
  const x = e.project.features.some((S) => S.outputObjectId === s.id && !["group", "boolean-subtraction", "boolean-intersection", "boolean-union"].includes(String(S.type))), v = i.children.length > 0, m = (S) => {
    const E = _u(e, i);
    if ("reason" in E)
      return ut(e.skipped, S ?? E.reason, c), [];
    if (!l.ok)
      return ut(e.skipped, p("turned member of a group resized out of proportion"), c), [];
    if (e.coordinates += E.positions.length, e.coordinates > e.limits.maxMeshCoordinates)
      throw new At(p`The meshes in the .lyl file have more than ${e.limits.maxMeshCoordinates / 3} vertices.`);
    const V = Ru(E.positions, l.size);
    return e.meshes++, S && ut(e.simplified, S, c), [pr(e, { kind: "mesh", positions: V, indices: Ma(V), name: c, color: h, ...y, transform: si(l.centre, l.R) })];
  };
  if (v) {
    const S = String(s.groupOperation ?? "group"), E = e.project.groups.find((d) => d.objectId === s.id || d.nodeId === t), V = String(E?.operation ?? ""), Z = { origin: ya(l.centre, Dr(l.R, [0, -l.size[1] / 2, 0])), R: l.R, scale: [1, 1, 1].map((d, b) => {
      const w = We(s, ["groupedBaseWidth", "groupedBaseHeight", "groupedBaseDepth"][b], NaN), M = [We(s, "width"), We(s, "height"), We(s, "depth")][b];
      return Number.isFinite(w) && w > 1e-12 ? l.size[b] / w : l.size[b] / Math.max(M, 1e-12);
    }) };
    if (S === "bundle" && !o) {
      if (x)
        return m(p("bundle with a baked edge treatment, kept as a mesh"));
      const d = Ie(), b = [];
      e.groupsOut.push({ id: d, name: c, members: b, ...r ? { parent: r } : {} }), e.bundles++;
      for (const w of i.children)
        b.push(...Do(e, w, Z, !1, d));
      return s.hidden === !0 && e.suppressed.push(...b), [];
    }
    const H = S === "intersect" || S === "intersection" || V === "boolean-intersection";
    if (x || !(S === "group" || S === "bundle" || H))
      return m(x ? p("group with a baked edge treatment, kept as a mesh") : p`group operation ${S}, kept as a mesh`);
    const J = { nodes: new Set(Object.keys(e.fragment.nodes)), skipped: structuredClone([...e.skipped]), simplified: structuredClone([...e.simplified]), counts: [e.editable, e.meshes, e.groups, e.coordinates] }, ee = i.children.flatMap((d) => Do(e, d, Z, !0));
    if (ee.length !== i.children.length || S === "bundle" && i.children.some((d) => e.project.nodes.get(d).definition.hole === !0)) {
      for (const d of Object.keys(e.fragment.nodes))
        J.nodes.has(d) || delete e.fragment.nodes[d];
      e.skipped.clear();
      for (const [d, b] of J.skipped)
        e.skipped.set(d, b);
      e.simplified.clear();
      for (const [d, b] of J.simplified)
        e.simplified.set(d, b);
      return [e.editable, e.meshes, e.groups, e.coordinates] = J.counts, m(p("group with parts that cannot be rebuilt, kept as a mesh"));
    }
    e.groups++;
    const Q = ee.some((d) => e.fragment.nodes[d].role === "hole");
    if (H)
      return [pr(e, { kind: "boolean", operation: "intersect", inputs: ee, name: c, color: h, ...y, transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } })];
    if (S === "bundle")
      for (const d of ee)
        delete e.fragment.nodes[d].role;
    return [pr(e, { kind: "boolean", operation: "union", inputs: ee, ...Q ? { useHoleRoles: !0 } : {}, name: c, color: h, ...y, transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } })];
  }
  if (i.importedMesh && (i.importedMesh.sourceAssetId || i.importedMesh.meshAssetId) || a === "mesh")
    return ii(e, s, c, []), m(x ? p("baked edge treatment, kept as a mesh") : void 0);
  const L = Du[a];
  if (!L)
    return ut(e.skipped, p`shape ${a}`, c), [];
  if (!l.ok)
    return ut(e.skipped, p("turned member of a group resized out of proportion"), c), [];
  const [A, N, q] = l.size;
  if (!(A > 0 && N > 0 && q > 0))
    return ut(e.skipped, p`${a} without size`, c), [];
  let z;
  try {
    z = L.build(s, A, N, q, Fu(e));
  } catch {
    z = void 0;
  }
  if (!z)
    return ut(e.skipped, e.generated ? p`shape ${a} with these settings` : p`shape ${a} (no shape generator in this host)`, c), [];
  ii(e, s, c, L.keys);
  for (const S of Nu(a, s))
    ut(e.simplified, `${a}: ${S}`, c);
  return z.version && (e.version = Math.max(e.version, z.version)), z.mesh ? (e.meshes++, e.coordinates += z.node.positions.length) : e.editable++, [pr(e, { ...z.node, name: c, color: h, ...y, transform: si(l.centre, l.R, z.scale ?? [1, 1, 1], z.local) })];
}
function Nf(e, t, n = {}) {
  const o = n.limits ?? ma, r = Eu(t, o), i = (r.name || e.replace(/^.*[\\/]/, "").replace(/\.(lyl|skf)$/i, "") || "Layerling").slice(0, 150), s = Nr(i), a = { project: r, limits: o, ...n.generated ? { generated: n.generated } : {}, fragment: s, skipped: /* @__PURE__ */ new Map(), simplified: /* @__PURE__ */ new Map(), coordinates: 0, editable: 0, meshes: 0, groups: 0, bundles: 0, version: 7, groupsOut: [], suppressed: [] };
  for (const y of r.roots) {
    const x = Do(a, y, Cu, !1);
    s.roots.push(...x), r.nodes.get(y).definition.hidden === !0 && a.suppressed.push(...x);
  }
  for (const y of a.groupsOut)
    for (const x of y.members)
      s.roots.includes(x) || s.roots.push(x);
  const c = a.groupsOut.filter((y) => y.members.length || a.groupsOut.some((x) => x.parent === y.id));
  (c.length || a.suppressed.length) && (a.version = Math.max(a.version, 50), s.assembly = { version: 1, ...c.length ? { groups: c.map((y) => ({ id: y.id, name: y.name, members: y.members, ...y.parent ? { parent: y.parent } : {} })) } : {}, ...a.suppressed.length ? { suppressed: [...a.suppressed] } : {} }), s.version = a.version, r.states > 1 && ut(a.skipped, p("undo states"), "", r.states - 1), r.sketches && ut(a.skipped, p("sketch records"), "", r.sketches), r.exactCad && ut(a.skipped, p("exact B-rep records"), "", r.exactCad), r.attachments && ut(a.skipped, p("attachments"), "", r.attachments), r.workplanes && ut(a.skipped, p("offset workplanes"), "", r.workplanes);
  const l = r.editor ?? {};
  for (const y of ["tapeMeasurements", "savedViews", "cornerRulers", "notes"])
    wa(l[y]) || ut(a.skipped, p`editor state ${y}`, "");
  if (!s.roots.length)
    throw new At(p("The .lyl file holds no object CrispCAD can import."));
  const h = (y) => [...y].map(([x, v]) => ({ kind: x, count: v.count, names: v.names }));
  return { fragment: s, report: { project: i, formatVersion: r.formatVersion, ...r.createdWithVersion ? { createdWithVersion: r.createdWithVersion } : {}, bodies: s.roots.length, editable: a.editable, meshes: a.meshes, groups: a.groups, bundles: a.bundles, suppressed: a.suppressed.length, skipped: h(a.skipped), simplified: h(a.simplified) } };
}
function Pf(e) {
  const t = [p`Imported ${e.project} (layerling format ${e.formatVersion}): ${e.bodies} bodies; ${e.editable} editable shapes, ${e.meshes} meshes, ${e.groups} groups rebuilt from their parts, ${e.bundles} bundles as assembly groups.`];
  e.suppressed && t.push(p`${e.suppressed} hidden bodies imported suppressed.`);
  const n = (o) => `${o.kind} (${o.count})${o.names.length ? ": " + o.names.join(", ") : ""}`;
  return e.skipped.length && t.push(p("Not carried over:"), ...e.skipped.map((o) => "  " + n(o))), e.simplified.length && t.push(p("Carried over, but without:"), ...e.simplified.map((o) => "  " + n(o))), t.join(`
`);
}
const Wo = "https://library.ldraw.org", Zo = { "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/", "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/" }, va = "Not affiliated with or endorsed by LDraw.org or the LEGO Group. LEGO(R) is a trademark of the LEGO Group. LDraw(TM) is a trademark of the Estate of James Jessiman.", Ko = "The LDraw files were combined and converted to a triangle mesh in millimetres (1 LDU = 0.4 mm, Z up) by CrispCAD; vertices were welded, T-junctions split and open loops capped so that each part is a closed solid where possible.", Bu = ["parts/s/", "parts/", "p/48/", "p/8/", "p/", "models/"], ai = (e) => {
  const t = Bu.findIndex((n) => e.startsWith(n));
  return t === 1 ? 0 : t === 0 ? 1 : t < 0 ? 9 : t;
}, zu = (e) => Object.keys(Zo).filter((t) => e?.includes(t)), Kt = (e) => e.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
function ci(e) {
  const t = e.filter((s) => s.source === "library").sort((s, a) => ai(s.rel) - ai(a.rel) || s.rel.localeCompare(a.rel)).map((s) => ({
    rel: s.rel,
    title: Kt(s.header.title),
    author: Kt(s.header.author ?? "unknown"),
    editors: s.header.editors.map(Kt),
    license: Kt(s.header.license ?? "see CAreadme.txt"),
    licenses: zu(s.header.license),
    url: `${Wo}/library/${/^Unofficial_/i.test(s.header.org ?? "") ? "unofficial" : "official"}/${s.rel}`
  })), n = /* @__PURE__ */ new Map();
  for (const s of t) {
    const a = /^(.*?)\s*\[([^\]]+)\]$/.exec(s.author);
    a && a[1] && n.set(a[2].toLowerCase(), s.author);
  }
  for (const s of t)
    s.editors = [...new Set(s.editors.map((a) => n.get(a.toLowerCase()) ?? a))].filter((a) => a !== s.author);
  const o = e.filter((s) => s.source === "local").map((s) => ({ name: s.name, title: Kt(s.header.title), author: s.header.author ? Kt(s.header.author) : null, license: s.header.license ? Kt(s.header.license) : null })), r = [...new Set(t.flatMap((s) => [s.author, ...s.editors]))].sort((s, a) => s.localeCompare(a)), i = [...new Set(t.flatMap((s) => s.licenses))];
  return { library: t, local: o, authors: r, licenses: i, unlicensed: t.filter((s) => !s.licenses.includes("CC BY 4.0")).map((s) => s.rel) };
}
function Uu(e, { title: t, libraryDate: n = "" }) {
  const o = [`Credits and licences for: ${t}`, ""];
  if (e.library.length) {
    o.push(`This 3D model is an adaptation of ${e.library.length} files of the LDraw.org Parts Library`, `(${Wo}${n ? `, library update ${n}` : ""}), made with CrispCAD.`, "", `Changes: ${Ko}`, "", "The source files are licensed as stated on each file below:", ...e.licenses.map((r) => `  ${r}: ${Zo[r]}`), "  (CC BY 2.0 and CC BY 4.0: parts of the file are under either licence, see CAreadme.txt in the library)", "", `Authors: ${e.authors.join(", ")}`, "", "Files used (path - title - author [later edits] - licence - source):");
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
  return o.push(va, ""), o.join(`
`);
}
function bo(e, t, n = ", ") {
  let o = "";
  for (let r = 0; r < e.length; r++) {
    const i = e.length - r, s = ` and ${i} more`, a = (o ? o + n : "") + e[r];
    if (a.length + (i > 1 ? ` and ${i - 1} more`.length : 0) > t)
      return o ? o + s : e[0].slice(0, Math.max(0, t - s.length)) + s;
    o = a;
  }
  return o;
}
const Ju = (e = /* @__PURE__ */ new Date()) => e.toISOString().slice(0, 10);
function qu(e, t, n, o) {
  if (!e.library.length || e.unlicensed.length)
    return null;
  const r = e.library.find((N) => N.rel === t.rel) ?? e.library[0], i = n(r.rel);
  if (!i)
    return null;
  const s = new TextEncoder().encode(i), a = Kt(t.title || r.title || r.rel).slice(0, 200) || r.rel, c = o.libraryDate ? `library update ${o.libraryDate}` : "LDraw.org Parts Library", l = e.licenses.includes("CC BY 2.0"), h = `"${a}" (${r.rel}) adapted from ${e.library.length} file${e.library.length === 1 ? "" : "s"} of the LDraw.org Parts Library (${Wo}, ${c}). Licensed under CC BY 4.0 (${Zo["CC BY 4.0"]})${l ? "; some files also under CC BY 2.0 (see CAreadme.txt)" : ""}. Authors: `, y = ". Files: ", x = `. ${va}`, v = 4e3 - h.length - y.length - x.length, m = bo(e.authors, Math.floor(v * 0.6)), L = bo(e.library.map((N) => N.rel), v - m.length);
  return {
    id: `ldraw-${r.rel.replace(/\.dat$/i, "").replace(/[^a-zA-Z0-9_-]+/g, "-")}`.replace(/-+$/, "").slice(0, 96),
    version: Kt(o.libraryDate ? `LDraw.org Parts Library ${o.libraryDate}` : "LDraw.org Parts Library").slice(0, 96),
    title: a,
    author: bo(e.authors, 1e3) || "unknown",
    sourceUrl: r.url,
    licence: {
      spdx: "CC-BY-4.0",
      scope: "asset",
      attribution: h + m + y + L + x,
      evidenceUrl: r.url,
      capturedOn: o.date,
      review: "accepted",
      reviewer: "CrispCAD LDraw import licence gate: every library file used carries a !LICENSE line naming CC BY 4.0"
    },
    // The original is the main library file exactly as it was read.
    original: { url: r.url, format: "ldraw", sha256: Tr(s), bytes: s.length },
    derivatives: [],
    modificationNotes: Ko,
    conversion: { sourceUnits: "ldu", unitAssumption: "1 LDU = 0.4 mm (LDraw convention).", sourceUpAxis: "-Y", toMillimetresZUp: [0.4, 0, 0, 0, 0, 0, -0.4, 0, 0, 0.4, 0, 0, 0, 0, 0, 1] }
  };
}
function Vu(e) {
  const t = [...e.matchAll(/\bCC0\b(?:[ -]?1\.0)?|\bCC[ -]BY(?:[ -](?:NC|ND|SA))*[ -]\d\.\d\b/gi)].map((n) => n[0]);
  return t.length ? t : /^redistributable under ccal version 2\.0\b/i.test(e) ? ["CC BY 2.0"] : [e.replace(/\s*:\s*see \S+\s*$/i, "")];
}
const li = (e) => Number(e.noDerivatives) * 4 + Number(e.nonCommercial) * 2 + Number(e.shareAlike);
function Yu(e, t) {
  const n = e.header.license?.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  if (!n)
    return { kind: "none" };
  const o = n.length > 120 ? n.slice(0, 119) + "…" : n;
  if (/\bnot\s+redistributable\b|\ball rights reserved\b|\bno redistribution\b/i.test(n))
    throw new wt(p`${t}: its licence line says “${o}”, so it must not be passed on, and CrispCAD does not import it. Ask its author for another licence, or use another part.`);
  const r = Vu(n), i = r.map(_o);
  if (e.source === "library" && /^(?!Unofficial_)/i.test(e.header.org ?? "Unofficial_") && i.every((c) => c && /^CC-BY-[24]\.0$/.test(c.id)) && i.some((c) => c.id === "CC-BY-4.0"))
    return { kind: "official" };
  const a = r.map((c, l) => ({ id: i[l] ? c : o, terms: i[l] })).sort((c, l) => (l.terms ? li(l.terms) : 9) - (c.terms ? li(c.terms) : 9))[0];
  return { kind: "stated", terms: Fo(a.id, t, { nonCommercial: !0 }) };
}
function Wu(e, t) {
  const n = /* @__PURE__ */ new Map(), o = [];
  for (const { name: r, title: i, origin: s } of e) {
    const a = Yu(s, i);
    n.set(r, a), a.kind === "stated" && a.terms.nonCommercial && o.push(`${i} (${a.terms.id})`);
  }
  if (o.length && !t.nonCommercial) {
    const r = [...new Set(o)];
    throw new Pr(r.length > 20 ? [...r.slice(0, 20), p`${r.length - 20} more`] : r, "import");
  }
  return n;
}
function Zu(e, t = 1) {
  const n = Sr * t;
  return e.map(({ c: o, v: r, p: i }) => {
    const s = new Array(9);
    for (let a = 0; a < 3; a++)
      s[a * 3] = r[a * 3] * n, s[a * 3 + 1] = r[a * 3 + 2] * n, s[a * 3 + 2] = -r[a * 3 + 1] * n;
    return { c: o, v: s, p: i };
  });
}
function To(e) {
  const t = [1 / 0, 1 / 0, 1 / 0], n = [-1 / 0, -1 / 0, -1 / 0];
  for (const { v: o } of e)
    for (let r = 0; r < 9; r++)
      t[r % 3] = Math.min(t[r % 3], o[r]), n[r % 3] = Math.max(n[r % 3], o[r]);
  return { min: t, max: n, size: n.map((o, r) => o - t[r]) };
}
function gt(e) {
  const t = e[3] - e[0], n = e[4] - e[1], o = e[5] - e[2], r = e[6] - e[0], i = e[7] - e[1], s = e[8] - e[2], a = n * s - o * i, c = o * r - t * s, l = t * i - n * r, h = Math.hypot(a, c, l);
  return h === 0 ? null : [a / h, c / h, l / h, h / 2];
}
function $a(e, t) {
  const n = /* @__PURE__ */ new Map(), o = [], r = [], i = (s, a, c) => {
    const l = Math.round(s / t), h = Math.round(a / t), y = Math.round(c / t);
    for (let L = -1; L <= 1; L++)
      for (let A = -1; A <= 1; A++)
        for (let N = -1; N <= 1; N++) {
          const q = n.get(`${l + L},${h + A},${y + N}`);
          if (q)
            for (const z of q) {
              const S = o[z];
              if (Math.abs(S[0] - s) <= t && Math.abs(S[1] - a) <= t && Math.abs(S[2] - c) <= t)
                return z;
            }
        }
    const x = o.length;
    o.push([s, a, c]);
    const v = `${l},${h},${y}`;
    let m = n.get(v);
    return m || n.set(v, m = []), m.push(x), x;
  };
  for (const s of e) {
    const a = i(s.v[0], s.v[1], s.v[2]), c = i(s.v[3], s.v[4], s.v[5]), l = i(s.v[6], s.v[7], s.v[8]);
    a === c || c === l || a === l || r.push([a, c, l, s.c]);
  }
  return { verts: o, faces: r };
}
const _t = (e, t) => e < t ? `${e},${t}` : `${t},${e}`;
function Rr(e) {
  const t = /* @__PURE__ */ new Map();
  for (const [n, o, r] of e)
    for (const [i, s] of [[n, o], [o, r], [r, n]])
      t.set(_t(i, s), (t.get(_t(i, s)) ?? 0) + 1);
  return t;
}
function Ku(e, t) {
  const { verts: n } = e;
  let o = e.faces;
  for (let r = 0; r < 8; r++) {
    const i = Rr(o), s = (m, L) => i.get(_t(m, L)) === 1, a = /* @__PURE__ */ new Set();
    for (const [m, L] of i)
      if (L === 1)
        for (const A of m.split(","))
          a.add(+A);
    const c = 2, l = /* @__PURE__ */ new Map();
    for (const m of a) {
      const L = n[m].map((N) => Math.floor(N / c)).join(",");
      let A = l.get(L);
      A || l.set(L, A = []), A.push(m);
    }
    const h = (m, L) => {
      const A = [0, 1, 2].map((z) => Math.floor((Math.min(m[z], L[z]) - t) / c)), N = [0, 1, 2].map((z) => Math.floor((Math.max(m[z], L[z]) + t) / c));
      if ((N[0] - A[0] + 1) * (N[1] - A[1] + 1) * (N[2] - A[2] + 1) > l.size)
        return a;
      const q = [];
      for (let z = A[0]; z <= N[0]; z++)
        for (let S = A[1]; S <= N[1]; S++)
          for (let E = A[2]; E <= N[2]; E++) {
            const V = l.get(`${z},${S},${E}`);
            V && q.push(...V);
          }
      return q;
    }, y = (m, L) => {
      const A = n[m], N = n[L], q = [N[0] - A[0], N[1] - A[1], N[2] - A[2]], z = q[0] * q[0] + q[1] * q[1] + q[2] * q[2], S = [];
      for (const E of h(A, N)) {
        if (E === m || E === L)
          continue;
        const V = n[E], Z = [V[0] - A[0], V[1] - A[1], V[2] - A[2]], H = (Z[0] * q[0] + Z[1] * q[1] + Z[2] * q[2]) / z;
        if (H <= 1e-6 || H >= 1 - 1e-6)
          continue;
        const R = [Z[0] - H * q[0], Z[1] - H * q[1], Z[2] - H * q[2]];
        R[0] * R[0] + R[1] * R[1] + R[2] * R[2] < t * t && S.push([H, E]);
      }
      return S.sort((E, V) => E[0] - V[0]).map((E) => E[1]);
    };
    let x = 0;
    const v = [];
    for (const m of o) {
      const [L, A, N, q] = m;
      let z = null;
      for (const [R, J, ee] of [[L, A, N], [A, N, L], [N, L, A]]) {
        if (!s(R, J))
          continue;
        const te = y(R, J);
        if (te.length) {
          z = [R, J, ee, te];
          break;
        }
      }
      if (!z) {
        v.push(m);
        continue;
      }
      const [S, E, V, Z] = z, H = [S, ...Z, E];
      for (let R = 0; R + 1 < H.length; R++)
        v.push([H[R], H[R + 1], V, q]);
      x++;
    }
    if (o = v, !x)
      break;
  }
  return { verts: n, faces: o };
}
function ui(e) {
  const { verts: t, faces: n } = e, o = /* @__PURE__ */ new Map(), r = (S, E) => n[S][E % 3];
  n.forEach((S, E) => {
    for (let V = 0; V < 3; V++) {
      const Z = _t(r(E, V), r(E, V + 1)), H = { face: E, at: V, forward: r(E, V) < r(E, V + 1) }, R = o.get(Z);
      R ? R.push(H) : o.set(Z, [H]);
    }
  });
  const i = [...o.values()].filter((S) => S.length > 2 || S.length === 2 && S[0].forward === S[1].forward);
  if (!i.length)
    return e;
  const s = new Set(i.flatMap(([{ face: S, at: E }]) => [r(S, E), r(S, E + 1)])), a = Array.from({ length: n.length * 3 }, (S, E) => E), c = (S) => {
    for (; a[S] !== S; )
      S = a[S] = a[a[S]];
    return S;
  }, l = (S, E) => {
    a[c(S.face * 3 + S.at)] = c(E.face * 3 + (E.at + 1) % 3), a[c(S.face * 3 + (S.at + 1) % 3)] = c(E.face * 3 + E.at);
  }, h = [], y = (S, E) => [S[0] - E[0], S[1] - E[1], S[2] - E[2]], x = (S, E) => S[0] * E[0] + S[1] * E[1] + S[2] * E[2];
  for (const S of o.values()) {
    if (S.length === 2 && S[0].forward !== S[1].forward) {
      l(S[0], S[1]);
      continue;
    }
    if (S.length < 2)
      continue;
    const [E] = S, V = t[r(E.face, E.at)], Z = y(t[r(E.face, E.at + 1)], V), H = x(Z, Z), R = S.map(({ face: te, at: Q }) => {
      const d = n[te], b = y(t[r(te, Q + 2)], V), w = x(b, Z) / H, M = b.map((W, ie) => W - w * Z[ie]), $ = gt([...t[d[0]], ...t[d[1]], ...t[d[2]]]) ?? [0, 0, 1, 0], F = Math.hypot(M[0], M[1], M[2]) || 1;
      return { d: M.map((W) => W / F), n: $ };
    }), J = [];
    S.forEach((te, Q) => {
      te.forward && S.forEach((d, b) => {
        if (d.forward)
          return;
        const w = Math.atan2(-x(R[b].d, R[Q].n), x(R[b].d, R[Q].d));
        J.push([w > 1e-6 ? w : w + 2 * Math.PI, Q, b]);
      });
    });
    const ee = /* @__PURE__ */ new Set();
    for (const [, te, Q] of J.sort((d, b) => d[0] - b[0]))
      ee.has(te) || ee.has(Q) || (ee.add(te), ee.add(Q), l(S[te], S[Q]), h.push([S[te], S[Q]]));
  }
  const v = [...t], m = /* @__PURE__ */ new Map(), L = /* @__PURE__ */ new Set(), A = (S, E) => {
    if (!s.has(S))
      return S;
    const V = c(E);
    let Z = m.get(V);
    return Z === void 0 && (L.has(S) ? (Z = v.length, v.push([...t[S]])) : (Z = S, L.add(S)), m.set(V, Z)), Z;
  }, N = n.map(([S, E, V, Z], H) => [A(S, H * 3), A(E, H * 3 + 1), A(V, H * 3 + 2), Z]), q = /* @__PURE__ */ new Set(), z = /* @__PURE__ */ new Map();
  for (const [S, E] of h) {
    const V = N[S.face][S.at], Z = N[S.face][(S.at + 1) % 3], H = _t(V, Z);
    if (!q.has(H)) {
      q.add(H);
      continue;
    }
    const R = v.length;
    v.push(v[V].map((J, ee) => (J + v[Z][ee]) / 2));
    for (const [J, ee, te] of [[S.face, V, Z], [E.face, Z, V]]) {
      const Q = z.get(J) ?? [N[J]], d = Q.findIndex(($) => [0, 1, 2].some((F) => $[F] === ee && $[(F + 1) % 3] === te));
      if (d < 0)
        continue;
      const b = Q[d], w = [0, 1, 2].find(($) => b[$] === ee && b[($ + 1) % 3] === te), M = b[(w + 2) % 3];
      Q.splice(d, 1, [ee, R, M, b[3]], [R, te, M, b[3]]), z.set(J, Q);
    }
  }
  return z.size ? { verts: v, faces: [...N.map((S, E) => z.get(E)?.[0] ?? S), ...[...z.values()].flatMap((S) => S.slice(1))] } : { verts: v, faces: N };
}
const Xu = 30, ka = [{ across: !0, rings: !0 }, { across: !1, rings: !0 }, { across: !0, rings: !1 }, { across: !1, rings: !1 }];
function Gu({ verts: e, faces: t }, n) {
  const o = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map();
  t.forEach(([l, h, y], x) => {
    for (const [v, m] of [[l, h], [h, y], [y, l]]) {
      const L = _t(v, m);
      let A = o.get(L);
      A || o.set(L, A = [[], []]), A[v < m ? 0 : 1].push({ p: v, q: m, face: x });
    }
  });
  for (const [l, h] of o.values())
    for (const y of l.length > h.length ? l.slice(h.length) : h.slice(l.length)) {
      const x = r.get(y.p);
      x ? x.push(y) : r.set(y.p, [y]);
    }
  const i = (l, h) => {
    const y = r.get(h);
    if (!y?.length)
      return;
    let x = y.length - 1;
    if (n && l && y.length > 1) {
      const v = e[h], m = e[l.p].map((E, V) => E - v[V]), [L, A, N] = t[l.face], q = gt([...e[L], ...e[A], ...e[N]]) ?? [0, 0, 1, 0], z = [q[1] * m[2] - q[2] * m[1], q[2] * m[0] - q[0] * m[2], q[0] * m[1] - q[1] * m[0]];
      let S = 1 / 0;
      y.forEach(({ q: E }, V) => {
        const Z = e[E].map((J, ee) => J - v[ee]), H = Math.atan2(z[0] * Z[0] + z[1] * Z[1] + z[2] * Z[2], m[0] * Z[0] + m[1] * Z[1] + m[2] * Z[2]), R = H >= -1e-9 ? H : H + 2 * Math.PI;
        R < S && (S = R, x = V);
      });
    }
    return y.splice(x, 1)[0];
  }, s = [], a = [];
  let c = 0;
  for (const l of r.keys())
    for (; r.get(l).length; ) {
      const h = [l], y = [], x = /* @__PURE__ */ new Map([[l, 0]]);
      for (; ; ) {
        const v = i(y[y.length - 1], h[h.length - 1]);
        if (!v) {
          h.length > 1 && c++;
          break;
        }
        y.push(v);
        const m = x.get(v.q);
        if (m === void 0) {
          x.set(v.q, h.length), h.push(v.q);
          continue;
        }
        const L = h.splice(m + 1);
        s.push([v.q, ...L]), a.push(t[y[m].face][3]), y.length = m;
        for (const A of L)
          x.delete(A);
        if (h.length === 1)
          break;
      }
    }
  return { loops: s, colours: a, stray: c };
}
function Hu(e, t, n) {
  let o = 0;
  for (let r = 0; r < t.length; r++) {
    const i = t[r].map((a, c) => a - e[c]), s = t[(r + 1) % t.length].map((a, c) => a - e[c]);
    o += Math.atan2((i[1] * s[2] - i[2] * s[1]) * n[0] + (i[2] * s[0] - i[0] * s[2]) * n[1] + (i[0] * s[1] - i[1] * s[0]) * n[2], i[0] * s[0] + i[1] * s[1] + i[2] * s[2]);
  }
  return Math.abs(o) > Math.PI;
}
const Sa = 320;
function wo(e, t, n, o = !1) {
  const r = e.length;
  if (r < 3 || r > Sa)
    return null;
  const i = e.map((y) => t[y]), s = new Float64Array(r * r).fill(1 / 0), a = new Int16Array(r * r).fill(-1), c = (y, x) => x - y === 1 || y === 0 && x === r - 1 || !n(e[y], e[x]);
  for (let y = 0; y + 1 < r; y++)
    s[y * r + y + 1] = 0;
  for (let y = 2; y < r; y++)
    for (let x = 0; x + y < r; x++) {
      const v = x + y;
      if (c(x, v))
        for (let m = x + 1; m < v; m++) {
          const L = s[x * r + m] + s[m * r + v];
          if (!(L < s[x * r + v]))
            continue;
          const A = gt([...i[x], ...i[m], ...i[v]])?.[3] ?? 0;
          A < 1e-9 && !o || L + A < s[x * r + v] && (s[x * r + v] = L + A, a[x * r + v] = m);
        }
    }
  if (!Number.isFinite(s[r - 1]))
    return null;
  const l = [], h = [[0, r - 1]];
  for (; h.length; ) {
    const [y, x] = h.pop();
    if (x - y < 2)
      continue;
    const v = a[y * r + x];
    l.push([y, v, x]), h.push([y, v], [v, x]);
  }
  return l;
}
function Qu(e, t, n = ka[0]) {
  const o = [], r = [...e.verts], i = [...e.faces], { loops: s, colours: a, stray: c } = Gu({ verts: r, faces: i }, n.across), l = [], h = new Set(Rr(i).keys()), y = (A, N) => h.has(_t(A, N));
  let x = c;
  const v = (A, N) => {
    l.push([i.length, i.length + A.length]);
    for (const [q, z, S] of A) {
      i.push([q, z, S, N]);
      for (const [E, V] of [[q, z], [z, S], [S, q]])
        h.add(_t(E, V));
    }
  }, m = (A) => {
    const N = A.map((Z) => r[Z]), q = [0, 1, 2].map((Z) => N.reduce((H, R) => H + R[Z], 0) / N.length), z = [0, 0, 0];
    for (let Z = 0; Z < N.length; Z++) {
      const H = N[Z], R = N[(Z + 1) % N.length];
      z[0] += (H[1] - R[1]) * (H[2] + R[2]), z[1] += (H[2] - R[2]) * (H[0] + R[0]), z[2] += (H[0] - R[0]) * (H[1] + R[1]);
    }
    const S = Math.hypot(z[0], z[1], z[2]), E = z.map((Z) => Z / (S || 1)), V = (Z) => Math.abs((Z[0] - q[0]) * E[0] + (Z[1] - q[1]) * E[1] + (Z[2] - q[2]) * E[2]);
    return { P: N, cen: q, len: S, u: E, off: V, flat: S > 0 && N.every((Z) => V(Z) < t) };
  }, L = /* @__PURE__ */ new Set();
  if (n.rings) {
    const A = s.map(m), N = s.map((z, S) => S).filter((z) => A[z].flat).sort((z, S) => A[z].len - A[S].len), q = /* @__PURE__ */ new Map();
    for (const z of N) {
      const S = A[z], E = N.find((V) => A[V].len > S.len && A[V].u.reduce((Z, H, R) => Z + H * S.u[R], 0) < -0.999 && S.P.every((Z) => A[V].off(Z) < t * 2) && Hu(S.P[0], A[V].P, A[V].u));
      if (E !== void 0) {
        const V = q.get(E);
        V ? V.push(z) : q.set(E, [z]), L.add(z);
      }
    }
    for (const [z, S] of q) {
      if (L.has(z)) {
        S.forEach((Z) => L.delete(Z));
        continue;
      }
      let E = s[z];
      for (const Z of S) {
        let H = [0, 0], R = 1 / 0;
        E.forEach((Q, d) => s[Z].forEach((b, w) => {
          const M = Math.hypot(...r[Q].map(($, F) => $ - r[b][F]));
          M < R && (R = M, H = [d, w]);
        }));
        const [J, ee] = H, te = s[Z];
        E = [...E.slice(0, J + 1), ...te.slice(ee), ...te.slice(0, ee + 1), ...E.slice(J)];
      }
      const V = hi(E.map((Z) => r[Z]), A[z].u);
      if (!V) {
        S.forEach((Z) => L.delete(Z));
        continue;
      }
      o.push(s[z]), v(V.map(([Z, H, R]) => [E[Z], E[R], E[H]]), a[z]), L.add(z);
    }
  }
  return s.forEach((A, N) => {
    if (L.has(N))
      return;
    const q = a[N];
    if (A.length < 3) {
      x++;
      return;
    }
    const { P: z, cen: S, len: E, u: V, off: Z, flat: H } = m(A);
    if (H && z.every((Q, d) => {
      const b = gt([...S, ...Q, ...z[(d + 1) % z.length]]);
      return !!b && b[0] * V[0] + b[1] * V[1] + b[2] * V[2] > 0.5;
    })) {
      const Q = r.length;
      r.push(S), o.push(A), v(A.map((d, b) => [Q, A[(b + 1) % A.length], d]), q);
      return;
    }
    const J = E > 0 && z.every((Q) => Z(Q) < t * 5) ? hi(z, V) : null, te = J?.every(([Q, d, b]) => [[Q, d], [d, b], [b, Q]].every(([w, M]) => Math.abs(w - M) === 1 || Math.abs(w - M) === A.length - 1 || !y(A[w], A[M]))) ? J : wo(A, r, y) ?? J ?? wo(A, r, () => !1) ?? wo(A, r, () => !1, !0);
    if (!te) {
      if (!(E > 0 && z.every((d, b) => {
        const w = gt([...S, ...d, ...z[(b + 1) % z.length]]);
        return !!w && w[0] * V[0] + w[1] * V[1] + w[2] * V[2] > 0.05;
      }))) {
        x++;
        return;
      }
      const Q = r.length;
      r.push(S), o.push(A), v(A.map((d, b) => [Q, A[(b + 1) % A.length], d]), q);
      return;
    }
    o.push(A), v(te.map(([Q, d, b]) => [A[Q], A[b], A[d]]), q);
  }), { verts: r, faces: i, capped: l.length, skipped: x, caps: l, loops: o };
}
const fi = /* @__PURE__ */ new WeakMap();
function gn(e) {
  let t = fi.get(e.faces);
  return t || fi.set(e.faces, t = new qc(e)), t;
}
const sn = (e, t) => gn(e).winding(t), qt = 0.1, Mr = 5e-3, ef = 0.05;
function di(e, t, n) {
  let o = 0;
  for (const r of e) {
    const i = n[r];
    let s = 1 / 0;
    t.forEach((a, c) => {
      const l = n[a], h = n[t[(c + 1) % t.length]], y = h.map((m, L) => m - l[L]), x = y[0] * y[0] + y[1] * y[1] + y[2] * y[2], v = x ? Math.max(0, Math.min(1, ((i[0] - l[0]) * y[0] + (i[1] - l[1]) * y[1] + (i[2] - l[2]) * y[2]) / x)) : 0;
      s = Math.min(s, Math.hypot(...i.map((m, L) => m - l[L] - v * y[L])));
    }), o = Math.max(o, s);
  }
  return o;
}
function Ea(e, t, n, o) {
  return o.faces.length > 0 && e.every((r) => {
    const i = gt(r);
    return !i || i[3] < 1e-6 ? !0 : [[1 / 3, 1 / 3, 1 / 3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6], [0.06, 0.47, 0.47], [0.47, 0.06, 0.47], [0.47, 0.47, 0.06]].every(([s, a, c]) => {
      const l = [0, 1, 2].map((h) => r[h] * s + r[h + 3] * a + r[h + 6] * c);
      return sn(o, l.map((h, y) => h + i[y] * qt)) > 0.5 || gn({ verts: t, faces: n }).near(l, qt);
    });
  });
}
function tf(e, t, n, o, r) {
  const i = e.length;
  if (i < 4 || i > Sa || !o.faces.length)
    return null;
  const s = e.map((y) => t[y]), a = [0, 1, 2].map((y) => s.reduce((x, v) => x + v[y], 0) / i), c = [0, 0, 0];
  for (let y = 0; y < i; y++) {
    const x = s[y], v = s[(y + 1) % i];
    c[0] += (x[1] - v[1]) * (x[2] + v[2]), c[1] += (x[2] - v[2]) * (x[0] + v[0]), c[2] += (x[0] - v[0]) * (x[1] + v[1]);
  }
  const l = Math.hypot(c[0], c[1], c[2]);
  if (!l)
    return null;
  const h = Math.max(...s.map((y) => Math.hypot(...y.map((x, v) => x - a[v]))));
  for (let y = 0; y <= 20; y++)
    for (const x of y ? [1, -1] : [1]) {
      const v = a.map((L, A) => L + c[A] / l * x * y * 0.05 * h);
      if (sn(o, v) < 0.5 || !Ea(s.map((L, A) => [...v, ...s[(A + 1) % i], ...L]), t, n, o))
        continue;
      const m = t.length;
      return t.push(v), e.map((L, A) => [m, e[(A + 1) % i], L, r]);
    }
  return null;
}
function nf(e, t, n, o, r) {
  const i = e.length, s = [...t].reverse(), a = s.length, c = (A, N) => Math.hypot(...n[e[A % i]].map((q, z) => q - n[s[N % a]][z]));
  if (di(e, t, n) > o || di(t, e, n) > o)
    return null;
  let l = 0, h = 0, y = 1 / 0;
  for (let A = 0; A < i; A++)
    for (let N = 0; N < a; N++)
      c(A, N) < y && (y = c(A, N), l = A, h = N);
  const x = [];
  let v = 0, m = 0;
  for (; v < i || m < a; ) {
    const A = m >= a || v < i && c(l + v + 1, h + m) <= c(l + v, h + m + 1), N = e[(l + v) % i], q = s[(h + m) % a];
    A ? (x.push([e[(l + v + 1) % i], N, q, r]), v++) : (x.push([N, q, s[(h + m + 1) % a], r]), m++);
  }
  const L = x.filter(([A, N, q]) => A !== N && N !== q && A !== q);
  return L.length ? L : null;
}
const hn = 2.5, Aa = 0.1, Xo = 0.2;
function rf(e, t, n, o) {
  const r = { dropped: 0, thickened: 0, areaMm2: 0, from: 1 / 0 }, { verts: i, caps: s, loops: a } = t, c = { count: 0, areaMm2: 0 };
  let { faces: l, skipped: h } = t;
  const y = l, x = e.faces, v = { verts: i, faces: x }, m = (Y, ...se) => {
    const le = Y.map(([T, U, fe]) => ({ c: [0, 1, 2].map((P) => (i[T][P] + i[U][P] + i[fe][P]) / 3), n: gt([...i[T], ...i[U], ...i[fe]]) })).flatMap(({ c: T, n: U }) => U ? [{ c: T, n: U }] : []).sort((T, U) => U.n[3] - T.n[3]), ge = le.reduce((T, U) => T + U.n[3], 0);
    let we = 0, ke = 0, Ce = !1;
    for (const { c: T, n: U } of le.slice(0, a.length > 200 ? 4 : 8)) {
      if (gn(v).near(T, qt))
        continue;
      const fe = T.map((ne, ae) => ne + U[ae] * qt), P = sn(v, fe);
      if (!(P > 0.9)) {
        se.reduce((ne, ae) => ne + sn({ verts: i, faces: ae }, fe), P) <= 0.5 && (Ce = !0);
        for (const ne of Jc) {
          const ae = ne[0] * U[0] + ne[1] * U[1] + ne[2] * U[2];
          if (ae < 0.15 || gn(v).ray(fe, ne, !0))
            continue;
          we++;
          const ce = gn(v).ray(T, ne.map((de) => -de));
          (!ce || !ce.back && ce.far * ae > qt * 2) && ke++;
        }
      }
    }
    const O = we > 0;
    return { shows: Ce || O, seen: O, founded: ke <= 0.1 * we || ge <= ef, area: ge };
  };
  let L = 0;
  const A = (Y) => {
    Y.seen ? (c.count++, c.areaMm2 += Y.area) : Y.shows && (L += Y.area);
  }, N = l.map((Y, se) => se), q = (Y) => {
    for (; N[Y] !== Y; )
      Y = N[Y] = N[N[Y]];
    return Y;
  }, z = /* @__PURE__ */ new Map();
  l.forEach((Y, se) => {
    for (const [le, ge] of [[Y[0], Y[1]], [Y[1], Y[2]], [Y[2], Y[0]]]) {
      const we = _t(le, ge), ke = z.get(we);
      ke === void 0 ? z.set(we, se) : N[q(se)] = q(ke);
    }
  });
  const S = /* @__PURE__ */ new Map();
  s.length && l.forEach(([Y, se, le], ge) => {
    const we = q(ge), ke = i[l[we][0]], [Ce, O, T] = [Y, se, le].map((fe) => i[fe].map((P, ne) => P - ke[ne])), U = S.get(we) ?? { volume: 0, area: 0 };
    U.volume += (Ce[0] * (O[1] * T[2] - O[2] * T[1]) - Ce[1] * (O[0] * T[2] - O[2] * T[0]) + Ce[2] * (O[0] * T[1] - O[1] * T[0])) / 6, U.area += gt([...i[Y], ...i[se], ...i[le]])?.[3] ?? 0, S.set(we, U);
  });
  const E = a.map((Y) => {
    const se = [1 / 0, 1 / 0, 1 / 0], le = [-1 / 0, -1 / 0, -1 / 0];
    for (const ge of Y)
      for (let we = 0; we < 3; we++)
        se[we] = Math.min(se[we], i[ge][we]), le[we] = Math.max(le[we], i[ge][we]);
    return { min: se, max: le };
  }), V = (Y, se) => {
    const le = a[Y], ge = le.length;
    if (a[se].length !== ge)
      return;
    const [we, ke] = [E[Y], E[se]];
    if ([0, 1, 2].some((ce) => Math.abs(we.max[ce] - we.min[ce] - ke.max[ce] + ke.min[ce]) > 2 * hn + 0.1) || [0, 1, 2].some((ce) => Math.abs(we.max[ce] - we.min[ce] - ke.max[ce] + ke.min[ce]) > 0.1) && [0, 1, 2].some((ce) => Math.abs(we.max[ce] - ke.max[ce]) > hn + 0.1 || Math.abs(we.min[ce] - ke.min[ce]) > hn + 0.1))
      return;
    const Ce = [...a[se]].reverse();
    let O;
    for (let ce = 0; ce < ge; ce++) {
      const de = le.map((Ee, Ve) => Ce[(Ve + ce) % ge]), je = le.reduce((Ee, Ve, Be) => Ee + Math.hypot(...i[Ve].map((He, et) => He - i[de[Be]][et])), 0) / ge;
      (!O || je < O.far) && (O = { b: de, far: je });
    }
    if (!O || O.far <= Mr)
      return;
    const { b: T, far: U } = O, fe = [0, 1, 2].map((ce) => le.reduce((de, je, Ee) => de + i[T[Ee]][ce] - i[je][ce], 0) / ge), P = Math.max(0.02, 0.05 * U), ne = le.every((ce, de) => Math.hypot(...fe.map((je, Ee) => i[T[de]][Ee] - i[ce][Ee] - je)) <= P), ae = !ne && U <= hn && le.every((ce, de) => Math.abs(Math.hypot(...i[ce].map((je, Ee) => je - i[T[de]][Ee])) - U) <= Math.max(0.05, 0.15 * U));
    return ne || ae ? O : void 0;
  }, Z = s.map(([Y, se]) => l.slice(Y, se)), H = Z.flat(), R = (Y, se) => {
    const le = a[Y].join();
    let ge = o.get(le);
    return ge || o.set(le, ge = se()), ge;
  }, J = s.map(([Y], se) => {
    const { volume: le, area: ge } = S.get(q(Y));
    return Math.abs(le) < Mr * ge ? void 0 : R(se, () => m(Z[se], H));
  }), ee = new Set(Z.flatMap((Y, se) => {
    const le = Y.map(([ge, we, ke]) => gt([...i[ge], ...i[we], ...i[ke]])).filter((ge) => !!ge);
    return J[se] && (J[se].seen || n.has(se)) && le.some((ge) => ge[0] * le[0][0] + ge[1] * le[0][1] + ge[2] * le[0][2] < 0.999) ? [se] : [];
  })), te = /* @__PURE__ */ new Set(), Q = s.map(([Y]) => q(Y)), d = l.map((Y, se) => q(se));
  for (let Y = ee.size > 0; Y; ) {
    Y = !1;
    const se = new Set([...ee].map((we) => Q[we])), le = [];
    l.forEach((we, ke) => {
      ke < x.length && !se.has(d[ke]) && le.push(we);
    }), Z.forEach((we, ke) => {
      se.has(Q[ke]) || le.push(...we);
    });
    const ge = { verts: i, faces: le };
    for (const we of [...ee]) {
      const ke = Z[we].map((O) => [0, 1, 2].flatMap((T) => i[O[T]])), Ce = !n.has(we) && Ea(ke, i, x, ge) ? Z[we] : tf(a[we], i, x, ge, Z[we][0][3]);
      Ce && (Z[we] = Ce, J[we] = { shows: !1, seen: !1, founded: !0, area: 0 }, ee.delete(we), te.add(we), Y = !0);
    }
  }
  const b = Z.flat();
  for (const Y of ee)
    J[Y] = m(Z[Y], b);
  const w = J.map((Y, se) => !Y?.founded || n.has(se) && !te.has(se)), M = [], $ = [], F = /* @__PURE__ */ new Map();
  s.forEach((Y, se) => {
    if (w[se])
      M.push(se);
    else {
      $.push(Z[se]);
      for (const le of Z[se])
        F.set(le, se);
      A(J[se]);
    }
  });
  const W = /* @__PURE__ */ new Set(), ie = /* @__PURE__ */ new Map(), re = (Y) => {
    const se = i[Y[0][0]];
    let le = 0, ge = 0;
    for (const [we, ke, Ce] of Y) {
      const [O, T, U] = [we, ke, Ce].map((fe) => i[fe].map((P, ne) => P - se[ne]));
      le += (O[0] * (T[1] * U[2] - T[2] * U[1]) - O[1] * (T[0] * U[2] - T[2] * U[0]) + O[2] * (T[0] * U[1] - T[1] * U[0])) / 6, ge += gt([...O, ...T, ...U])?.[3] ?? 0;
    }
    return Math.abs(le) < Mr * ge;
  }, be = (Y, se, le, ge = !1) => {
    if (Q[Y] !== Q[se] || ge && !re([...x.filter((ke, Ce) => d[Ce] === Q[Y]), ...Z.flatMap((ke, Ce) => Ce !== Y && Ce !== se && Q[Ce] === Q[Y] ? ke : []), ...le]))
      return !1;
    let we = ie.get(Q[Y]);
    return we || ie.set(Q[Y], we = { verts: i, faces: x.filter((ke, Ce) => d[Ce] === Q[Y]) }), le.every(([ke, Ce, O]) => gn(we).near([0, 1, 2].map((T) => (i[ke][T] + i[Ce][T] + i[O][T]) / 3), qt));
  };
  let xe = $.length;
  const G = c.areaMm2;
  if (M.length) {
    const Y = [], se = (ke) => {
      const Ce = a[ke], O = Ce.reduce((U, fe, P) => U + Math.hypot(...i[fe].map((ne, ae) => ne - i[Ce[(P + 1) % Ce.length]][ae])), 0);
      return Z[ke].reduce((U, [fe, P, ne]) => U + (gt([...i[fe], ...i[P], ...i[ne]])?.[3] ?? 0), 0) < O / 2 * Aa;
    };
    for (const ke of M)
      for (const Ce of M) {
        const O = Ce > ke && !se(ke) && !se(Ce) ? V(ke, Ce) : void 0;
        O && Y.push({ i: ke, j: Ce, ...O });
      }
    const le = W, ge = [];
    for (const ke of M)
      if (!(le.has(ke) || !J[ke]))
        for (let Ce = 0; Ce < s.length; Ce++) {
          if (Ce === ke || le.has(Ce) || !J[Ce] || [0, 1, 2].some((fe) => Math.abs(E[ke].min[fe] - E[Ce].min[fe]) > hn || Math.abs(E[ke].max[fe] - E[Ce].max[fe]) > hn))
            continue;
          const O = nf(a[ke], a[Ce], i, hn, y[s[ke][0]][3]);
          if (!O || be(ke, Ce, O, !0))
            continue;
          const T = m(O, H, O);
          if (!T.founded)
            continue;
          const U = $.indexOf(Z[Ce]);
          if (U >= 0) {
            $.splice(U, 1);
            const fe = J[Ce];
            fe.seen ? (c.count--, c.areaMm2 -= fe.area) : fe.shows && (L -= fe.area);
          }
          le.add(ke), le.add(Ce), ge.push(...O), A(T);
          break;
        }
    const we = [...x, ...$.flat(), ...ge];
    for (const { i: ke, j: Ce, b: O } of Y.sort((T, U) => T.far - U.far)) {
      if (le.has(ke) || le.has(Ce))
        continue;
      const T = a[ke], U = T.length, fe = y[s[ke][0]][3], P = T.flatMap((ae, ce) => {
        const de = (ce + 1) % U;
        return [[T[de], ae, O[ce], fe], [T[de], O[ce], O[de], fe]];
      });
      if (P.some(([ae, ce, de]) => ae === ce || ce === de || ae === de) || be(ke, Ce, P))
        continue;
      const ne = m(P, H, P);
      ne.founded && (le.add(ke), le.add(Ce), we.push(...P), A(ne), xe++);
    }
    h += M.filter((ke) => !le.has(ke)).length, l = we;
  } else
    l = [...x, ...$.flat()];
  if (M.length) {
    const Y = /* @__PURE__ */ new Map();
    for (const se of M)
      if (!W.has(se) && !J[se]) {
        const le = q(s[se][0]), ge = Y.get(le);
        ge ? ge.push(se) : Y.set(le, [se]);
      }
    if (Y.size) {
      const se = of(i, l, x.length, q, Y);
      l = se.faces, r.dropped = se.dropped, r.thickened = se.thickened, r.areaMm2 = se.areaMm2, r.from = se.from, h -= [...Y.values()].reduce((le, ge) => le + ge.length, 0);
    }
  }
  return { verts: i, faces: l, capped: xe, skipped: h, visible: c, capsMm2: G, unseenMm2: L, sheets: r, capOf: F, covers: M.some((Y) => !!J[Y] && !W.has(Y)) };
}
function of(e, t, n, o, r) {
  const i = /* @__PURE__ */ new Map(), s = [];
  t.forEach((x, v) => {
    const m = v < n ? o(v) : -1;
    if (r.has(m)) {
      const L = i.get(m);
      L ? L.push(x) : i.set(m, [x]);
    } else
      s.push(x);
  });
  const a = { verts: e, faces: s }, c = [...s];
  let l = 0, h = 0, y = 0;
  for (const x of i.values()) {
    const v = x.map(([V, Z, H]) => ({ c: [0, 1, 2].map((R) => (e[V][R] + e[Z][R] + e[H][R]) / 3), n: gt([...e[V], ...e[Z], ...e[H]]) })).flatMap(({ c: V, n: Z }) => Z ? [{ c: V, n: Z }] : []).sort((V, Z) => Z.n[3] - V.n[3]), m = v.reduce((V, Z) => V + Z.n[3], 0), L = Rr(x), A = [...L].filter(([, V]) => V === 1).reduce((V, [Z]) => {
      const [H, R] = Z.split(",").map(Number);
      return V + Math.hypot(...e[H].map((J, ee) => J - e[R][ee]));
    }, 0);
    if (!v.length || m < A / 2 * Aa) {
      l++;
      continue;
    }
    const N = v.slice(0, 8).map(({ c: V, n: Z }) => ({ near: gn(a).near(V, qt), front: sn(a, V.map((H, R) => H + Z[R] * qt)), back: sn(a, V.map((H, R) => H - Z[R] * qt)) }));
    if (N.every((V) => V.near || V.front > 0.5 && V.back > 0.5)) {
      l++;
      continue;
    }
    const q = v[0].n, z = N.reduce((V, Z) => V + Z.front - Z.back, 0) > 0.5 * N.length ? 1 : -1, S = /* @__PURE__ */ new Map(), E = (V) => {
      let Z = S.get(V);
      return Z === void 0 && (Z = e.length, e.push(e[V].map((H, R) => H + z * q[R] * Xo)), S.set(V, Z)), Z;
    };
    for (const [V, Z, H, R] of x) {
      const J = [E(V), E(H), E(Z), R];
      z < 0 ? c.push([V, Z, H, R], J) : c.push([V, H, Z, R], [J[0], J[2], J[1], R]);
    }
    for (const [V, Z, H, R] of x)
      for (const [J, ee] of [[V, Z], [Z, H], [H, V]])
        if (L.get(_t(J, ee)) === 1) {
          const [te, Q] = [E(J), E(ee)];
          z < 0 ? c.push([ee, J, te, R], [ee, te, Q, R]) : c.push([J, ee, Q, R], [J, Q, te, R]);
        }
    h++, y += m;
  }
  return { faces: c, dropped: l, thickened: h, areaMm2: y, from: s.length };
}
function hi(e, t) {
  const n = Math.abs(t[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  let o = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
  const r = Math.hypot(o[0], o[1], o[2]);
  o = o.map((y) => y / r);
  const i = [t[1] * o[2] - t[2] * o[1], t[2] * o[0] - t[0] * o[2], t[0] * o[1] - t[1] * o[0]], s = e.map((y) => [y[0] * o[0] + y[1] * o[1] + y[2] * o[2], y[0] * i[0] + y[1] * i[1] + y[2] * i[2]]), a = (y, x, v) => (x[0] - y[0]) * (v[1] - y[1]) - (x[1] - y[1]) * (v[0] - y[0]), c = s.map((y, x) => x), l = [];
  let h = c.length * c.length;
  for (; c.length > 3 && h-- > 0; ) {
    let y = !1;
    for (let x = 0; x < c.length; x++) {
      const v = c[(x + c.length - 1) % c.length], m = c[x], L = c[(x + 1) % c.length], [A, N, q] = [s[v], s[m], s[L]];
      if (a(A, N, q) <= 1e-12)
        continue;
      const z = (E, V) => E[0] === V[0] && E[1] === V[1];
      if (!c.some((E) => {
        if (E === v || E === m || E === L)
          return !1;
        const V = s[E];
        return z(V, A) || z(V, N) || z(V, q) ? !1 : a(A, N, V) >= 0 && a(N, q, V) >= 0 && a(q, A, V) >= 0;
      })) {
        l.push([v, m, L]), c.splice(x, 1), y = !0;
        break;
      }
    }
    if (!y)
      return null;
  }
  if (c.length === 3) {
    if (a(s[c[0]], s[c[1]], s[c[2]]) <= 1e-12)
      return null;
    l.push([c[0], c[1], c[2]]);
  }
  return l.length === e.length - 2 ? l : null;
}
function sf(e, t) {
  if (!af(e))
    return 0;
  const { min: n, max: o } = No(e), r = (o[0] - n[0]) * (o[1] - n[1]) * (o[2] - n[2]), i = 4e3;
  let s = 0;
  for (let a = 1; a <= i; a++) {
    const c = sn(e, [0.8191725133961645, 0.6710436067037893, 0.5497004779019703].map((l, h) => n[h] + (0.5 + a * l) % 1 * (o[h] - n[h])));
    c > 1.5 && (s += Math.round(c) - 1);
  }
  return t > 0 ? s / i * r / t : 0;
}
function af(e) {
  const t = e.faces.map(([a, c, l]) => gt([...e.verts[a], ...e.verts[c], ...e.verts[l]])), n = t.reduce((a, c) => a + (c ? c[3] : 0), 0);
  if (!n)
    return 0;
  const o = 120;
  let r = 0, i = n / o / 2, s = 0;
  return e.faces.forEach(([a, c, l], h) => {
    const y = t[h];
    if (!y || (r += y[3], r < i))
      return;
    const x = Math.floor((r - i) / (n / o)) + 1;
    i += x * n / o;
    const v = [0, 1, 2].map((m) => (e.verts[a][m] + e.verts[c][m] + e.verts[l][m]) / 3 - y[m] * qt);
    sn(e, v) > 1.5 && (s += x);
  }), s / o;
}
function No({ verts: e, faces: t }) {
  const n = [1 / 0, 1 / 0, 1 / 0], o = [-1 / 0, -1 / 0, -1 / 0];
  for (const r of t)
    for (let i = 0; i < 3; i++)
      for (let s = 0; s < 3; s++) {
        const a = e[r[i]][s];
        n[s] = Math.min(n[s], a), o[s] = Math.max(o[s], a);
      }
  return { min: n, max: o };
}
const Ca = 2e-3;
function pi({ faces: e }) {
  const t = /* @__PURE__ */ new Map();
  for (const [n, o, r] of e)
    for (const [i, s] of [[n, o], [o, r], [r, n]]) {
      const a = _t(i, s), c = t.get(a) ?? 0, l = i < s ? 1 : 2;
      if (c & l)
        return !1;
      t.set(a, c | l);
    }
  return [...t.values()].every((n) => n === 3);
}
function Wn({ verts: e, faces: t }) {
  const n = Rr(t), o = /* @__PURE__ */ new Map();
  for (const [y, x, v] of t)
    for (const [m, L] of [[y, x], [x, v], [v, y]])
      o.set(`${m},${L}`, (o.get(`${m},${L}`) ?? 0) + 1);
  let r = 0, i = 0, s = 0;
  for (const y of n.values())
    y === 1 ? r++ : y > 2 && i++;
  for (const y of o.values())
    y > 1 && s++;
  const a = [1 / 0, 1 / 0, 1 / 0], c = [-1 / 0, -1 / 0, -1 / 0];
  for (const y of e)
    for (let x = 0; x < 3; x++)
      a[x] = Math.min(a[x], y[x]), c[x] = Math.max(c[x], y[x]);
  let l = 0, h = 0;
  for (const [y, x, v] of t) {
    const [m, L, A] = [e[y], e[x], e[v]];
    h += gt([...m, ...L, ...A])?.[3] ?? 0, l += (m[0] * (L[1] * A[2] - L[2] * A[1]) - m[1] * (L[0] * A[2] - L[2] * A[0]) + m[2] * (L[0] * A[1] - L[1] * A[0])) / 6;
  }
  return {
    volume: l,
    triangles: t.length,
    vertices: e.length,
    edges: n.size,
    boundaryEdges: r,
    nonManifoldEdges: i,
    inconsistentlyOrientedEdges: s,
    watertight: r === 0 && i === 0 && s === 0 && l > Mr * h,
    sizeMm: c.map((y, x) => +(y - a[x]).toFixed(2))
  };
}
function cf(e, { names: t = /* @__PURE__ */ new Map(), base: n = "model", weldMm: o = 0.015, repair: r = !0, placements: i, shift: s = [0, 0, 0] } = {}) {
  const a = /* @__PURE__ */ new Map(), c = /* @__PURE__ */ new Map();
  for (const l of e) {
    let h = a.get(l.p);
    h || a.set(l.p, h = []), h.push(l);
  }
  return [...a].map(([l, h]) => {
    const y = i?.get(l), x = y && `${t.get(l)?.toLowerCase()} ${y.colour}`, v = x === void 0 ? void 0 : c.get(x);
    if (v && v.triangles === h.length) {
      const R = zc(v.matrix, y.matrix);
      if (R) {
        const J = Sr, te = { verts: v.shell.mesh.verts.map((Q) => {
          const d = (Q[0] - s[0]) / J, b = -(Q[2] - s[2]) / J, w = (Q[1] - s[1]) / J, [M, $, F] = [0, 4, 8].map((W) => R[W] * d + R[W + 1] * b + R[W + 2] * w + R[W + 3]);
          return [M * J + s[0], F * J + s[1], -$ * J + s[2]];
        }), faces: v.shell.mesh.faces };
        return { ...v.shell, mesh: te, instance: l, report: Wn(te) };
      }
    }
    let m = $a(h, o), L = { capped: 0, leftOpen: 0 }, A = { count: 0, areaMm2: 0 }, N, q;
    if (r) {
      const R = ui(Ku(m, 5e-3)), J = No(R);
      let ee, te = !1, Q = !1;
      const d = /* @__PURE__ */ new Set(), b = /* @__PURE__ */ new Map();
      for (const w of ka) {
        const M = Qu(R, 0.02, w), $ = /* @__PURE__ */ new Set(), F = M.loops.map((W) => W.join()).join(";") + M.skipped;
        if (!d.has(F)) {
          d.add(F);
          for (let W = 0; W < 5; W++) {
            const ie = rf(R, { ...M, verts: [...M.verts] }, $, b), re = ui({ verts: ie.verts, faces: ie.faces });
            if (!pi(re)) {
              ie.covers && (te = !0), Q = ie.skipped > Xu;
              break;
            }
            const be = No(re), xe = 0.02 + (ie.sheets.thickened ? Xo : 0), G = [0, 1, 2].some((se) => J.min[se] - be.min[se] > xe || be.max[se] - J.max[se] > xe || be.min[se] - J.min[se] > 0.02 || J.max[se] - be.max[se] > 0.02), Y = Uc(R, re, ie.sheets.from);
            if (G || Y.shape > Ca) {
              te = !0;
              const se = $.size;
              for (const le of Y.covering) {
                const ge = ie.capOf.get(ie.faces[le]);
                ge !== void 0 && $.add(ge);
              }
              if ($.size > se)
                continue;
              break;
            }
            (!ee || Y.shape + Y.unfinished < ee.look.shape + ee.look.unfinished) && (ee = { mesh: re, settled: ie, look: Y });
            break;
          }
          if (Q || ee && !ee.look.shape && !ee.look.unfinished)
            break;
        }
      }
      if (ee) {
        const { settled: w, look: M } = ee;
        m = ee.mesh, L = { capped: w.capped, leftOpen: 0 }, A = w.visible, q = { look: M, unseenMm2: w.unseenMm2, sheets: w.sheets };
      } else
        m = R, pi(R) || (N = te ? "opening" : "unclosed");
    }
    let z = Wn(m), S = !1;
    z.boundaryEdges === 0 && z.nonManifoldEdges === 0 && z.inconsistentlyOrientedEdges === 0 && z.volume < 0 && (m = { verts: m.verts, faces: m.faces.map(([R, J, ee, te]) => [R, ee, J, te]) }, z = Wn(m), S = !0);
    const E = z.watertight ? sf(m, z.volume) : 0, V = /* @__PURE__ */ new Map();
    for (const [R, J, ee, te] of m.faces) {
      const Q = gt([...m.verts[R], ...m.verts[J], ...m.verts[ee]]);
      V.set(te, (V.get(te) ?? 0) + (Q ? Q[3] : 0));
    }
    const Z = [...V].sort((R, J) => J[1] - R[1])[0]?.[0] ?? "16", H = { mesh: m, holes: L, visible: A, doubled: E, ...q ? { repair: q } : {}, ...N && !z.watertight ? { reason: N } : {}, colour: Z, instance: l, name: t.get(l) ?? n, report: z, turned: S };
    return x !== void 0 && !v && c.set(x, { shell: H, matrix: y.matrix, triangles: h.length }), H;
  });
}
const lf = Object.freeze({ maxModelBytes: 16 * 1048576, maxFiles: 6e3, maxFileBytes: 8 * 1048576, maxTotalBytes: 128 * 1048576, maxTriangles: 15e5, maxParts: 3e3 }), Lf = Object.freeze({ maxModelBytes: 4 * 1048576, maxFiles: 2e3, maxFileBytes: 4 * 1048576, maxTotalBytes: 32 * 1048576, maxTriangles: 4e5, maxParts: 600 });
class mi extends wt {
  constructor(n, o) {
    const r = n.slice(0, 12).join(", ") + (n.length > 12 ? ", …" : "");
    super(o ? p`The LDraw library and the model do not have ${n.length} needed files: ${r}. Nothing was imported.` : p`The model needs LDraw library files (${r}), and no LDraw library is chosen. Nothing was imported.`);
    Pe(this, "missing");
    Pe(this, "hadLibrary");
    this.missing = n, this.hadLibrary = o, this.name = "LdrawMissingError";
  }
}
const gi = /* @__PURE__ */ new WeakMap();
async function uf(e) {
  if (!e)
    return /* @__PURE__ */ new Map();
  let t = gi.get(e);
  return t || gi.set(e, t = e.has("ldconfig.ldr") ? Wc(await e.read("ldconfig.ldr")) : /* @__PURE__ */ new Map()), t;
}
const mr = (e) => e.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/^[~_=|]+/, "").replace(/\s+/g, " ").trim(), xo = (e) => {
  const t = Math.round(e * 1e4) / 1e4;
  return t === 0 ? 0 : t;
};
function ff(e) {
  const t = e.trim().replace(/\.dat$/i, "").toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(t))
    throw new wt(p`${e.slice(0, 80)} is not an LDraw part number (for example 3001 or 3062b).`);
  return `${t}.dat`;
}
async function Rf(e, t, n, o = 256) {
  const r = /^\s*0\s+FILE\s/m.test(t) ? ko(t) : null, i = new Set(r ? r.files.keys() : [mn(e)]), s = [], a = /* @__PURE__ */ new Set(), c = Kr(t.split(/\r?\n/));
  for (; c.length; ) {
    const l = c.pop(), h = mn(l);
    if (i.has(h) || a.has(h))
      continue;
    a.add(h);
    const y = await n(l);
    if (y === null)
      continue;
    if (s.length >= o)
      throw new wt(p`The model uses more than ${o} files beside it.`);
    const x = /^\s*0\s+FILE\s/m.test(y) ? ko(y) : null, v = x ? x.files.get(x.main) : y;
    if (s.push(`0 FILE ${h}
${v}
0 NOFILE`), c.push(...Kr(v.split(/\r?\n/))), x)
      for (const [m, L] of x.files)
        m !== x.main && !i.has(m) && !a.has(m) && (a.add(m), s.push(`0 FILE ${m}
${L}
0 NOFILE`), c.push(...Kr(L.split(/\r?\n/))));
  }
  return s.length ? [r ? t : `0 FILE ${mn(e)}
${t}
0 NOFILE`, ...s].join(`
`) : t;
}
const df = 5e-3, An = "__root__";
async function _f(e, t, n = {}) {
  const o = n.limits ?? lf, r = new Map([...n.local ?? []].map(([G, Y]) => [mn(G), Y])), i = n.colour ?? ("part" in t ? "71" : "16");
  if (!/^(?:\d{1,5}|0x2[0-9A-Fa-f]{6})$/.test(i))
    throw new wt(p`${i} is not an LDraw colour code.`);
  if (n.at && !n.at.every((G) => Number.isFinite(G) && Math.abs(G) <= 1e5))
    throw new wt(p("The position needs three numbers in millimetres."));
  let s, a;
  if ("part" in t) {
    if (a = ff(t.part), s = a.replace(/\.dat$/, ""), !e)
      throw new mi([a], !1);
    if (!e.has("parts/" + a))
      throw new wt(p`Part ${s} is not in the LDraw library (${e.label}).`);
  } else {
    if (new TextEncoder().encode(t.text).length > o.maxModelBytes)
      throw new wt(p`The LDraw model is larger than ${Math.floor(o.maxModelBytes / 1048576)} MiB.`);
    if (t.text.includes("\0") || !/^\s*[0-5]\s/m.test(t.text))
      throw new wt(p("This is not an LDraw file: no line starts with an LDraw line type (0 to 5)."));
    s = mr(t.name.replace(/^.*[\\/]/, "").replace(/\.(ldr|mpd|dat)$/i, "")) || "LDraw", a = An;
    const G = /^\s*0\s+FILE\s/m.test(t.text) ? ko(t.text) : null;
    if (G)
      for (const [Y, se] of G.files)
        r.set(Y, se);
    r.set(An, G ? G.files.get(G.main) : t.text);
  }
  const c = [`1 ${i} 0 0 0 1 0 0 0 1 0 0 0 1 ${a}`], l = new Vc(e, { local: r, ...n.loadLocal ? { loadLocal: n.loadLocal } : {}, limits: o });
  await l.prefetch(c);
  const h = { uncertified: 0, missing: /* @__PURE__ */ new Set(), names: /* @__PURE__ */ new Map([[0, s]]), instances: 0, placements: /* @__PURE__ */ new Map(), containers: /* @__PURE__ */ new Map() }, y = Yc(l, c, h, o);
  if (h.missing.size)
    throw new mi([...h.missing], !!e);
  const x = (G) => {
    const Y = l.origin.get(G)?.header, se = mr(Y?.title ?? ""), le = G === An ? s : G;
    return se && se !== le ? `${se} (${le})` : le;
  }, v = Wu([...l.origin].map(([G, Y]) => ({ name: G, title: x(G), origin: Y })), { nonCommercial: n.nonCommercial });
  if (!y.length)
    throw new wt(p("The LDraw model has no surfaces."));
  const m = Zu(y), L = To(m), A = n.at ?? [0, 0, 0], N = [A[0] - (L.min[0] + L.max[0]) / 2, A[1] - (L.min[1] + L.max[1]) / 2, A[2] - L.min[2]];
  for (const { v: G } of m)
    for (let Y = 0; Y < 9; Y++)
      G[Y] += N[Y % 3];
  const q = cf(m, { names: h.names, base: s, placements: h.placements, shift: N }).filter((G) => G.mesh.faces.length), z = await uf(e);
  if (!q.length)
    throw new wt(p("The LDraw model has no surfaces."));
  const S = (G) => [...G].filter((Y) => Y !== An).flatMap((Y) => {
    const se = l.origin.get(Y);
    return se ? [{ name: Y, ...se }] : [];
  }), E = n.date ?? Ju(), V = e?.date, Z = new Map([...l.origin.values()].filter((G) => G.source === "library").map((G) => [G.rel, G.text])), H = /* @__PURE__ */ new Map(), R = Nr(s), J = { version: 1, records: [] }, ee = (G) => mr(l.origin.get(mn(G.instance ? G.name : a))?.header.title ?? ""), te = /* @__PURE__ */ new Set(), Q = /* @__PURE__ */ new Map();
  for (const [G, Y] of h.names)
    G && te.add(mn(Y));
  const d = (G, Y) => {
    let se = H.get(G);
    if (se)
      return se;
    const le = Y();
    return le ? (se = Ie(), H.set(G, se), J.records.push({ ...le, id: se }), se) : null;
  }, b = (G) => {
    const Y = G.instance ? mn(G.name) : a, se = G.instance ? h.containers.get(G.instance) ?? [] : [], le = [G.instance ? Y : "", ...se].join(`
`), ge = Q.get(le);
    if (ge)
      return ge;
    const we = [.../* @__PURE__ */ new Set([...l.closure(Y, G.instance ? void 0 : te), ...se])], ke = (fe) => v.get(fe), Ce = [], O = ci(S(we.filter((fe) => ke(fe)?.kind === "official"))), T = l.origin.get(Y);
    if (O.library.length) {
      const fe = ke(Y)?.kind === "official", P = d(`official
${fe ? Y : ""}
${O.library.map((ne) => ne.rel).join(`
`)}`, () => {
        const ne = qu(O, { title: fe ? ee(G) || s : "", ...fe ? { rel: T.rel } : {} }, (ae) => Z.get(ae), { date: E, ...V ? { libraryDate: V } : {} });
        return ne && { asset: ne, selectedFile: { ...ne.original }, modificationNotes: ne.modificationNotes };
      });
      P && Ce.push(P);
    }
    const U = /* @__PURE__ */ new Map();
    for (const fe of we) {
      const P = ke(fe);
      if (P?.kind === "stated") {
        const ne = U.get(P.terms.id);
        ne ? ne.push(fe) : U.set(P.terms.id, [fe]);
      }
    }
    for (const [fe, P] of U)
      Ce.push(d(`${fe}
${P.slice().sort().join(`
`)}`, () => {
        const ne = l.origin.get(P[0]), ae = [...new Set(P.map((de) => mr(l.origin.get(de).header.author ?? "")).filter(Boolean))], ce = v.get(P[0]);
        return Ni({ title: P.length > 1 ? `${x(P[0])} and ${P.length - 1} more files` : x(P[0]), author: ae.join("; "), licence: ce.terms }, { bytes: new TextEncoder().encode(ne.text), format: "ldraw" }, `${Ko} Files: ${P.map((de) => de === An ? s : de).join(", ")}`, /* @__PURE__ */ new Date(`${E}T00:00:00Z`));
      }));
    return Q.set(le, Ce), Ce;
  }, w = /* @__PURE__ */ new Set(), M = [], $ = [], F = (G, Y, se, le) => {
    let ge = Y.slice(0, 150) || s;
    for (let P = 2; w.has(ge); P++)
      ge = `${Y.slice(0, 140)} ${P}`;
    w.add(ge);
    const we = [], ke = [];
    for (const { mesh: P } of G) {
      const ne = we.length;
      for (const ae of P.verts)
        we.push(ae);
      for (const [ae, ce, de] of P.faces)
        ke.push(ae + ne, ce + ne, de + ne);
    }
    const Ce = [1 / 0, 1 / 0, 1 / 0], O = [-1 / 0, -1 / 0, -1 / 0];
    for (const P of we)
      for (let ne = 0; ne < 3; ne++)
        Ce[ne] = Math.min(Ce[ne], P[ne]), O[ne] = Math.max(O[ne], P[ne]);
    const T = Ce.map((P, ne) => xo((P + O[ne]) / 2)), U = Ie(), fe = [...new Set(G.flatMap(b))];
    if (R.nodes[U] = {
      id: U,
      kind: "mesh",
      name: ge,
      color: `#${As(z, se).hex.toLowerCase()}`,
      transform: { ...at(), position: T },
      positions: we.flatMap((P) => P.map((ne, ae) => xo(ne - T[ae]))),
      indices: ke,
      ...le ? { surface: !0 } : {},
      ...le || n.reference ? { reference: !0 } : {},
      ...fe.length ? { provenance: fe } : {}
    }, R.roots.push(U), !le) {
      const P = (de) => +G.reduce((je, Ee) => je + de(Ee), 0).toFixed(2), ne = G.reduce((de, je) => de + je.report.volume, 0), ae = G.reduce((de, je) => de + je.doubled * je.report.volume, 0) / ne, ce = { name: ge, closedSide: G.some((de) => de.visible.count > 0 || (de.repair?.look.unfinished ?? 0) > Ca), closedMm2: P((de) => de.visible.areaMm2), hiddenMm2: P((de) => de.repair?.unseenMm2 ?? 0), sheetsMm2: P((de) => de.repair?.sheets.areaMm2 ?? 0), countedTwice: ae >= df ? +(ae * 100).toFixed(1) : 0 };
      (ce.closedSide || ce.hiddenMm2 >= 1 || ce.sheetsMm2 || ce.countedTwice) && $.push(ce);
    }
    le && (M.push({ name: ge, openEdges: G.reduce((P, ne) => P + ne.report.boundaryEdges + ne.report.nonManifoldEdges, 0), reason: G[0].reason ?? "unclosed" }), R.version = 30);
  }, W = (G) => G.report.watertight && Wn({ ...G.mesh, verts: G.mesh.verts.map((Y) => Y.map(xo)) }).watertight, ie = (G) => {
    const Y = ee(G), se = G.instance ? G.name.replace(/^.*[\\/]/, "").replace(/\.(dat|ldr)$/i, "") : "";
    return Y && se ? `${Y} (${se})` : se || s;
  };
  if (n.split === "colour") {
    const G = /* @__PURE__ */ new Map();
    for (const Y of q)
      if (W(Y)) {
        const se = G.get(Y.colour);
        se ? se.push(Y) : G.set(Y.colour, [Y]);
      }
    for (const [Y, se] of G)
      F(se, `${s} ${As(z, Y).name.replace(/_/g, " ")}`, Y, !1);
    for (const Y of q)
      W(Y) || F([Y], ie(Y), Y.colour, !0);
  } else
    for (const G of q)
      F([G], ie(G), G.colour, !W(G));
  if (J.records.length) {
    R.provenance = J;
    const G = J.records.some((Y) => Y.asset.licence.review === "declared");
    R.version = Math.max(R.version, G ? Kn : 5);
  }
  const re = l.origin.get(An), be = ci([...S(l.origin.keys()), ...re?.header.license ? [{ name: s, ...re }] : []]), xe = {
    title: s,
    bodies: R.roots.length,
    parts: h.instances,
    triangles: q.reduce((G, Y) => G + Y.mesh.faces.length, 0),
    sizeMm: L.size.map((G) => +G.toFixed(2)),
    holesCapped: q.reduce((G, Y) => G + Y.holes.capped, 0),
    surfaces: M,
    approximate: $,
    multicoloured: q.filter((G) => new Set(G.mesh.faces.map((Y) => Y[3])).size > 1).length,
    uncertifiedFaces: h.uncertified,
    ...e ? { library: e.label } : {},
    filesRead: l.fetched,
    credits: {
      files: be.library.length,
      authors: be.authors,
      licences: be.licenses,
      unlicensed: [...v].filter(([G, Y]) => Y.kind === "none" && l.origin.get(G).source === "library").map(([G]) => l.origin.get(G).rel),
      own: be.local.filter((G) => v.get(G.name)?.kind === "none").map((G) => G.name),
      stated: [...v].flatMap(([G, Y]) => Y.kind === "stated" ? [{ name: x(G), licence: Y.terms.id }] : [])
    }
  };
  return { fragment: R, report: xe, creditsText: Uu(be, { title: s, ...V ? { libraryDate: V } : {} }) };
}
function Ff(e) {
  const t = (o, r = 8) => o.slice(0, r).join(", ") + (o.length > r ? ", …" : ""), n = (o, r) => o.length ? [r(t(o))] : [];
  return [
    p`Imported ${e.title} (LDraw): ${e.bodies} bodies from ${e.parts} parts, ${e.triangles} triangles, ${e.sizeMm.join(" × ")} mm.`,
    ...e.surfaces.length ? [p`${e.surfaces.length} parts came in as reference surfaces (shown, not printed or exported).`] : [],
    ...n(e.surfaces.filter((o) => o.reason === "opening").map((o) => o.name), (o) => p`Open, because closing them would cover something one can see: ${o}.`),
    ...n(e.surfaces.filter((o) => o.reason === "unclosed").map((o) => o.name), (o) => p`Open, because their gaps do not bound a surface: ${o}.`),
    ...n(e.approximate.filter((o) => o.closedSide).map((o) => o.closedMm2 ? `${o.name} (${o.closedMm2} mm²)` : o.name), (o) => p`Closed where the file leaves a side open, so the volume is approximate: ${o}.`),
    ...n(e.approximate.filter((o) => o.hiddenMm2 >= 1).map((o) => `${o.name} (${o.hiddenMm2} mm²)`), (o) => p`Closed inside, where nobody sees it, so the volume is approximate: ${o}.`),
    ...n(e.approximate.filter((o) => o.sheetsMm2).map((o) => `${o.name} (${o.sheetsMm2} mm²)`), (o) => p`Sheets without thickness made ${Xo} mm thick: ${o}.`),
    ...n(e.approximate.filter((o) => o.countedTwice).map((o) => `${o.name} (${o.countedTwice} %)`), (o) => p`Volume too large by what overlapping shapes count twice: ${o}.`),
    ...e.multicoloured ? [p`${e.multicoloured} parts have several colours; each body has the one with the largest area.`] : [],
    ...e.uncertifiedFaces ? [p`${e.uncertifiedFaces} faces came from files without BFC certification (winding as authored).`] : [],
    ...e.library && e.filesRead ? [p`Library: ${e.library}, ${e.filesRead} files read.`] : [],
    ...e.credits.files ? [p`Credits: ${e.credits.files} files of the LDraw.org Parts Library (${e.credits.licences.join(", ")}) by ${t(e.credits.authors, 12)}. Keep the credits with the mesh when you share it; they are saved with the bodies.`] : [],
    ...e.credits.unlicensed.length ? [p`Library files without a licence line, so without recorded credits: ${t(e.credits.unlicensed)}. Check their licence before sharing.`] : [],
    ...e.credits.stated.length ? [p`Licences the files state, recorded with the bodies and not verified: ${t(e.credits.stated.map((o) => `${o.name}: ${o.licence}`))}.`] : []
  ].join(`
`);
}
const yi = 5e5, Cn = (e, t = 240) => e.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim().slice(0, t);
function hf(e) {
  const t = (Math.round(e * 1e4) / 1e4).toFixed(4).replace(/\.?0+$/, "");
  return t === "-0" ? "0" : t;
}
function pf(e) {
  return `${e.replace(/\.dat$/i, "").normalize("NFKD").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).toLowerCase() || "part"}.dat`;
}
function mf(e, t = {}) {
  const n = e.filter((m) => m.indices.length);
  if (!n.length)
    throw new wt(p("There is no solid body to export as an LDraw part."));
  if (n.reduce((m, L) => m + L.indices.length / 3, 0) > yi)
    throw new wt(p`The bodies have more than ${yi} triangles, the limit for an LDraw part.`);
  const o = t.edgeAngle ?? 30;
  if (!Number.isFinite(o) || o < 0 || o > 180)
    throw new wt(p("The edge angle must be between 0 and 180 degrees."));
  const r = new Set(n.map((m) => m.color.toLowerCase())).size > 1, i = 1 / Sr, s = n.map((m) => {
    const L = r && /^#[0-9a-f]{6}$/i.test(m.color) ? `0x2${m.color.slice(1).toUpperCase()}` : "16", A = m.positions, N = [];
    for (let q = 0; q < m.indices.length; q += 3) {
      const z = [];
      for (let S = 0; S < 3; S++) {
        const E = m.indices[q + S] * 3;
        z.push(A[E] * i, -A[E + 2] * i, A[E + 1] * i);
      }
      N.push({ c: L, v: z });
    }
    return N;
  }), a = s.flat();
  if ((t.origin ?? "bottom-center") === "bottom-center") {
    const { min: m, max: L } = To(a), A = [-(m[0] + L[0]) / 2, -L[1], -(m[2] + L[2]) / 2];
    for (const { v: N } of a)
      for (let q = 0; q < 9; q++)
        N[q] += A[q % 3];
  }
  const { size: c } = To(a), l = pf(t.name ?? t.title ?? n[0].name), h = [`0 ${Cn(t.title ?? n[0].name) || "Part"}`, `0 Name: ${l}`, `0 Author: ${Cn(t.author ?? "") || "CrispCAD user"}`, "0 !LDRAW_ORG Unofficial_Part"];
  t.license && Cn(t.license) && h.push(`0 !LICENSE ${Cn(t.license)}`), h.push("", "0 BFC CERTIFY CCW", "", "0 // Exported by CrispCAD");
  for (const m of t.credits ?? [])
    for (const L of m.split(/\r?\n/))
      Cn(L, 4100) && h.push(`0 // ${Cn(L, 4100)}`);
  const y = { triangles: 0, edgeLines: 0, conditionalLines: 0, sizeLdu: c.map((m) => +m.toFixed(2)), sizeMm: [c[0], c[2], c[1]].map((m) => +(m * Sr).toFixed(2)), watertight: !0, boundaryEdges: 0, nonManifoldEdges: 0, inconsistentlyOrientedEdges: 0 }, x = [], v = Math.cos(o * Math.PI / 180);
  for (const m of s) {
    const L = $a(m, 1e-3), { verts: A, faces: N } = L, q = (V) => A[V].map(hf).join(" "), z = Wn(L);
    y.triangles += N.length, y.boundaryEdges += z.boundaryEdges, y.nonManifoldEdges += z.nonManifoldEdges, y.inconsistentlyOrientedEdges += z.inconsistentlyOrientedEdges, z.watertight || (y.watertight = !1);
    for (const [V, Z, H, R] of N)
      h.push(`3 ${R} ${q(V)} ${q(Z)} ${q(H)}`);
    const S = N.map(([V, Z, H]) => gt([...A[V], ...A[Z], ...A[H]])), E = /* @__PURE__ */ new Map();
    N.forEach(([V, Z, H], R) => {
      for (const [J, ee, te] of [[V, Z, H], [Z, H, V], [H, V, Z]]) {
        const Q = J < ee ? `${J},${ee}` : `${ee},${J}`;
        let d = E.get(Q);
        d || E.set(Q, d = { p: J, q: ee, faces: [] }), d.faces.push({ f: R, opposite: te });
      }
    });
    for (const V of E.values()) {
      const Z = S[V.faces[0].f], H = V.faces[1] && S[V.faces[1].f], R = Z && H ? Z[0] * H[0] + Z[1] * H[1] + Z[2] * H[2] : 1;
      V.faces.length !== 2 || R < v ? (x.push(`2 24 ${q(V.p)} ${q(V.q)}`), y.edgeLines++) : t.conditionalLines && R < 0.99999 && (x.push(`5 24 ${q(V.p)} ${q(V.q)} ${q(V.faces[0].opposite)} ${q(V.faces[1].opposite)}`), y.conditionalLines++);
    }
  }
  return x.length && h.push(""), { name: l, mime: "application/x-ldraw", text: [...h, ...x].join(`\r
`) + `\r
`, report: y };
}
function Bf(e) {
  const t = e.report;
  return [
    p`${e.name}: ${t.triangles} triangles, ${t.edgeLines} edge lines, ${t.conditionalLines} conditional lines, ${t.sizeMm.join(" × ")} mm (${t.sizeLdu.join(" × ")} LDU).`,
    ...t.watertight ? [] : [p`Not a closed solid: ${t.boundaryEdges} open, ${t.nonManifoldEdges} non-manifold edges.`]
  ].join(`
`);
}
function zf(e, t, n, o = {}) {
  const r = n.length ? t.filter((y) => n.includes(y.id)) : t.filter((y) => !y.reference && !y.hole), i = r.find((y) => y.reference || y.hole);
  if (i)
    throw new wt(p`${i.name} is a reference body or a hole and cannot be exported as an LDraw part.`);
  const s = pl(e, "ldraw", { rootIds: r.map((y) => y.id), nonCommercial: o.nonCommercial }).records.flatMap(({ asset: y, modificationNotes: x }) => [
    `Contains "${y.title}" by ${y.author} (${y.sourceUrl}), licence ${y.licence.spdx}.`,
    `Attribution: ${y.licence.attribution}`,
    `Changes: ${x} Exported from a CrispCAD model, possibly edited further.`
  ]), a = o.title ?? (r.length === 1 ? r[0].name : e.title), { keepOrigin: c, nonCommercial: l, ...h } = o;
  return mf(r, { ...h, title: a, ...c ? { origin: "keep" } : {}, credits: s });
}
export {
  Io as ATTRIBUTION_3MF_PARTS,
  od as DEFAULT_PRINTABILITY_SETTINGS,
  qf as GeometryResourceLimitError,
  lf as LDRAW_LIMITS_DESKTOP,
  Lf as LDRAW_LIMITS_TABLET,
  Vf as LDRAW_MIRROR_URL,
  ma as LYL_LIMITS_DESKTOP,
  Tf as LYL_LIMITS_TABLET,
  go as LYL_READER_VERSION,
  $u as LYL_SCHEMAS,
  wt as LdrawError,
  mi as LdrawMissingError,
  At as LylError,
  gd as MAX_MANUFACTURING_FINDINGS,
  Md as MAX_OVERLAP_BODIES,
  jf as MESH_IMPORT_FORMATS,
  ou as MODEL_LIBRARY_MESH_CHECK_VERSION,
  Or as MODEL_LIBRARY_MESH_MAX_BYTES,
  Dn as MODEL_LIBRARY_MESH_MAX_TRIANGLES,
  sd as PRINTABILITY_CHECK_VERSION,
  cu as RENDER_VIEWS,
  id as TriangleBvh,
  Yf as assemblyCutJogs,
  Wf as blobSource,
  yd as checkManufacturing,
  kd as checkMechanism,
  Zf as checkMeshTopology,
  ad as checkMinWall,
  iu as checkModelLibrarySTL,
  cd as checkPrintability,
  Kf as createGeometryKernel,
  ni as encodePNG,
  Xf as entriesLdrawLibrary,
  $f as export3MF,
  kf as exportAttributed3MF,
  Sf as exportAttributedSTL,
  zf as exportDocumentLdraw,
  mf as exportLdrawPart,
  ud as exportMeshIssues,
  mu as exportOBJ,
  Df as exportOBJArchive,
  ru as exportSTL,
  fd as formatExportMeshIssues,
  Bf as formatLdrawExport,
  Ff as formatLdrawReport,
  Pf as formatLylReport,
  Gf as getBundledFontData,
  vu as import3MF,
  pa as importMeshFile,
  pu as importOBJ,
  yu as importPLY,
  ca as importSTL,
  Cf as insertKcadCatalogModel,
  Ef as insertModelLibrarySTL,
  Af as insertModelLibrarySource,
  dd as inspectBodies,
  wd as inspectSurfaceBlends,
  au as kcadCatalogFragment,
  pf as ldrawFileName,
  _f as ldrawImport,
  Hf as ldrawLibraryPath,
  ff as ldrawPartName,
  Nf as lylImport,
  hd as massProperties,
  vd as materialMeasures,
  Ed as measureDesign,
  Of as meshFileFragment,
  Qf as openLdrawMirror,
  ed as openZipLdrawLibrary,
  la as orientShells,
  Rf as packLdrawModel,
  hu as parseMTL,
  td as probeSections,
  Lu as readLylMesh,
  Eu as readLylProject,
  If as renderBodies,
  nd as sectionFrame,
  pd as symmetricEigen
};
