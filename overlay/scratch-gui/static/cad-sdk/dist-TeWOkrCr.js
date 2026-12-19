import { t, v as f, s as w } from "./sdk-DiLTN674.js";
const y = 64 * 1024 * 1024, p = (n) => w(new TextEncoder().encode(n)), u = (n, s) => p(n + "\0" + s);
function l(n, s) {
  const i = /* @__PURE__ */ Object.create(null);
  for (const [o, d] of Object.entries(n.nodeRefs)) {
    const a = s.get(d);
    if (!a || a.kind !== "node")
      throw new Error(t("History node is missing"));
    const r = JSON.parse(a.value);
    if (r.kind === "mesh") {
      const e = s.get(r.meshAsset);
      if (!e || e.kind !== "mesh")
        throw new Error(t("History mesh data is missing"));
      const { meshAsset: c, ...h } = r;
      i[o] = { ...h, ...JSON.parse(e.value) };
    } else if (r.kind === "exact-body") {
      const e = s.get(r.display?.meshAsset), c = s.get(r.brep?.brepAsset);
      if (!e || e.kind !== "mesh" || !c || c.kind !== "brep")
        throw new Error(t("History exact body data is missing"));
      i[o] = { ...r, brep: { format: r.brep.format, text: c.value }, display: JSON.parse(e.value) };
    } else if ((r.kind === "exact-feature" || r.kind === "surface") && r.display?.meshAsset !== void 0) {
      const e = s.get(r.display.meshAsset);
      if (!e || e.kind !== "mesh")
        throw new Error(t("History mesh data is missing"));
      const { meshAsset: c, ...h } = r.display;
      i[o] = { ...r, display: { ...h, ...JSON.parse(e.value) } };
    } else
      i[o] = r;
  }
  return f({ ...n.header, nodes: i });
}
async function m(n) {
  if (n.byteLength > y)
    throw new Error(t("History backup exceeds 64 MiB"));
  const s = JSON.parse(new TextDecoder().decode(n));
  if (s?.format !== "brickwright-cad-history" || s.version !== 1 || !s.project || !Array.isArray(s.objects) || !Array.isArray(s.revisions) || !s.revisions.length)
    throw new Error(t("Unsupported history backup"));
  if (s.project.trashedAt !== void 0 && (!Number.isSafeInteger(s.project.trashedAt) || s.project.trashedAt <= 0))
    throw new Error(t("Invalid project trash metadata"));
  const i = /* @__PURE__ */ new Map();
  for (const e of s.objects) {
    if (!e || !["node", "mesh", "brep"].includes(e.kind) || typeof e.value != "string" || e.hash !== await u(e.kind, e.value) || i.has(e.hash))
      throw new Error(t("History content hash is invalid"));
    i.set(e.hash, e);
  }
  const o = /* @__PURE__ */ new Set(), d = /* @__PURE__ */ new Set();
  for (const e of s.revisions) {
    if (!e || typeof e.id != "string" || o.has(e.id) || e.projectId !== s.project.id || !Number.isSafeInteger(e.serial) || e.serial < 1 || d.has(e.serial) || !Number.isFinite(e.createdAt) || typeof e.label != "string" || e.label.length > 160)
      throw new Error(t("History revision metadata is invalid"));
    if (o.add(e.id), d.add(e.serial), l(e, i).id !== s.project.id || e.snapshotHash !== await p(JSON.stringify([e.header, e.nodeRefs])))
      throw new Error(t("History snapshot is corrupt"));
  }
  const a = new Map(s.revisions.map((e) => [e.id, e]));
  for (const e of s.revisions)
    if (e.parentId !== null && (!a.has(e.parentId) || a.get(e.parentId).serial >= e.serial))
      throw new Error(t("History ancestry is invalid"));
  const r = a.get(s.project.headId);
  if (!r)
    throw new Error(t("History head is missing"));
  return { archive: s, objects: i, oldHead: r };
}
async function b(n) {
  const { archive: s, objects: i, oldHead: o } = await m(n), d = new Map(s.revisions.map((r) => [r.id, r]));
  return { project: { id: o.projectId, title: o.header.title, headId: o.id, serial: s.revisions.reduce((r, e) => Math.max(r, e.serial), 0), updatedAt: o.createdAt }, revisions: structuredClone(s.revisions), readDocument(r) {
    const e = d.get(r);
    if (!e)
      throw new Error(t("History revision not found"));
    return l(e, i);
  } };
}
export {
  b as readPortableHistory
};
