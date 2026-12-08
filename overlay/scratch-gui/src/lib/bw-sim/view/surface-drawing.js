// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
// Virtual paper and marker attachments; ink is sampled from simulated part poses, never a preset curve.
import {CircleGeometry, CylinderGeometry, DoubleSide, Group, LineBasicMaterial, Mesh, MeshBasicMaterial, Quaternion, Vector3} from 'three';
import {lduToWorld, LDU_M} from '../contracts.js';
import {createInkTrace} from './ink-trace.js';
const STEP = 0.0003;
const MAX_POINTS = 50000;
const GAP = 0.0012;

export const createSurfaceDrawing = ({model, built}) => {
    if (!model.drawings?.length) return null;
    built.scene.updateMatrixWorld(true);
    const traces = [];
    for (const d of model.drawings) {
        const surface = built.partMeshes.get(d.surface);
        const pen = built.partMeshes.get(d.pen);
        if (!surface?.parent || !pen?.parent) continue;
        // In large models the source meshes are invisible instancing proxies. Attach visuals
        // beside them in the body group, so their children are not hidden with the proxy.
        const anchor = proxy => {
            const group = new Group(); group.matrix.copy(proxy.matrix); group.matrixAutoUpdate = false;
            proxy.parent.add(group); return group;
        };
        const surfaceAnchor = anchor(surface); const penAnchor = anchor(pen);
        const paper = new Group(); paper.name = `paper:${d.surface}`;
        paper.position.fromArray(lduToWorld(d.center)); surfaceAnchor.add(paper);
        const radius = d.radiusLdu * LDU_M;
        const disk = new Mesh(new CircleGeometry(radius, 96), new MeshBasicMaterial({color: '#fffdf7', side: DoubleSide}));
        disk.rotation.x = -Math.PI / 2; disk.renderOrder = 3; paper.add(disk);
        const tip = new Vector3(...lduToWorld(d.tip));
        // A non-LEGO marker attachment is drawn up from the nib along the paper normal.
        const normal = new Vector3(0, 1, 0).applyQuaternion(surface.getWorldQuaternion(new Quaternion()))
            .applyQuaternion(pen.getWorldQuaternion(new Quaternion()).invert());
        const marker = new Mesh(new CylinderGeometry(0.0016, 0.0016, 0.12, 12), new MeshBasicMaterial({color: '#242936'}));
        marker.position.copy(tip).addScaledVector(normal, 0.06);
        marker.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), normal); penAnchor.add(marker);
        const material = new LineBasicMaterial({color: '#9f1239'});
        const ink = createInkTrace({parent: paper, material, height: 0.00015, step: STEP});
        traces.push({surface, pen, tip, paper, disk, marker, surfaceAnchor, penAnchor, radius, ink});
    }
    if (!traces.length) return null;
    let total = 0;
    const p = new Vector3();
    const syncAnchor = (anchor, part) => {
        if (part.matrixAutoUpdate) part.updateMatrix();
        anchor.matrix.copy(part.matrix);
        anchor.matrixWorldNeedsUpdate = true;
    };
    const readTip = t => {
        syncAnchor(t.surfaceAnchor, t.surface);
        p.copy(t.tip);
        t.pen.localToWorld(p);
        return t.paper.worldToLocal(p);
    };
    return {
        update ({sampleInk = true} = {}) {
            for (const t of traces) {
                syncAnchor(t.penAnchor, t.pen);
                const {x, y, z} = readTip(t);
                if (!sampleInk) continue;
                if (![x, y, z].every(Number.isFinite) || Math.abs(y) > GAP || Math.hypot(x, z) > t.radius) {
                    t.ink.lift();
                    continue;
                }
                if (total < MAX_POINTS && t.ink.append(x, z)) total++;
            }
        },
        // Metres relative to the paper centre. Floor drawings retain world x/z coordinates.
        strokes: () => traces.flatMap(t => t.ink.strokes()),
        heights: () => traces.map(t => readTip(t).y),
        get count () { return traces.length; },
        get pointCount () { return total; },
        dispose () {
            for (const t of traces) {
                t.ink.dispose();
                t.disk.geometry.dispose();
                t.disk.material.dispose();
                t.marker.geometry.dispose();
                t.marker.material.dispose();
                t.surfaceAnchor.removeFromParent();
                t.penAnchor.removeFromParent();
            }
            traces.length = 0;
            total = 0;
        }
    };
};
