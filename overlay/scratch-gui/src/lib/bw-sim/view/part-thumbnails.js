// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// Small pictures of parts for the Build palette (Tinkercad's shape panel): each
// part drawn from its real LDraw geometry, in the colour it is placed in, with
// its LDraw edge lines, from the front-right above (editor/palette.js
// `thumbnailCamera` frames it). ONE offscreen WebGL renderer draws them all, a
// part at a time, when the pane asks for it (an item scrolled into view or a
// category opened); a picture is kept per part, colour and size. Build also keeps
// useful pictures across reloads of the same release.
// Without WebGL `createPartThumbnails` returns null and the palette shows names.
// The building instructions' "parts needed" callouts use the same pictures, each
// in the colour the part has in the model (`render(part, color)`).

import {Box3, Group, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, TorusGeometry, WebGLRenderer} from 'three';
import {partVisual} from './part-geometry.js';
import {PART_SURFACE, addEdgeLines, addPartLights, edgeMaterials} from './part-style.js';
import {webglAvailable} from './sim-view3d.js';
import {thumbnailCamera} from '../editor/palette.js';
import {BANDS, BAND_RADIUS_LDU} from '../editor/belt-path.js';
import {LDU_M} from '../contracts.js';
import {isPartThumbnail, readPartThumbnail, writePartThumbnail} from './part-thumbnail-cache.js';
import {unitOf, unitPoses} from '../editor/units.js';

/** A placed pose (LDraw, LDU) as the world matrix the part's geometry (metres, y up) is drawn with. */
const poseMatrix = (position, r) => new Matrix4().set(
    r[0], -r[1], -r[2], position[0] * LDU_M,
    -r[3], r[4], r[5], -position[1] * LDU_M,
    -r[6], r[7], r[8], -position[2] * LDU_M,
    0, 0, 0, 1);

/** Marks the thumbnail renderer's canvas (and, for scripts/verify-boot-payload.mjs, this module's chunk). */
export const THUMBNAIL_TESTID = 'bw-sim-part-thumbnails';
/** Pixels per side of a thumbnail (shown at about half that, so it stays sharp on a 2x screen). */
export const THUMBNAIL_PX = 128;

/** Stock palette pictures are reusable across Build visits, even when disk caching is disabled. */
const libraryPictures = new Map();
const remember = (cache, key, image) => {
    cache.set(key, image);
    if (cache.size > 512) cache.delete(cache.keys().next().value);
};

/** Unstretched band thumbnail, drawn from the native diameter and section rather than external part geometry. */
export const bandThumbnailGeometry = part => {
    const band = BANDS.find(b => b.part === part);
    if (!band) return null;
    const geometry = new TorusGeometry(band.mm / 2000, BAND_RADIUS_LDU * LDU_M, 8, 64);
    // The shared thumbnail mesh has an array of materials. Three draws that
    // form only through geometry groups; a native torus starts without any.
    geometry.addGroup(0, geometry.index.count, 0);
    return geometry;
};

/**
 * @param {object} options
 * @param {Function} options.read LDraw file reader
 * @param {Map} options.colors LDraw colours (parseLDConfig)
 * @param {number} options.color LDraw colour code the parts are drawn in unless a call names another
 * @param {number} [options.size] pixels per side
 * @param {boolean|((part: string) => boolean)} [options.persistent] share stock library pictures across views and reloads
 * @returns {object|null} render and restore accept {transient: true} for catalogue results that depend on the current source
 *          null when this browser has no WebGL 2
 */
export const createPartThumbnails = ({read, colors, color, size = THUMBNAIL_PX, persistent = false}) => {
    if (!webglAvailable()) return null;
    let renderer;
    try {
        renderer = new WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true});
        renderer.setPixelRatio(1);
        renderer.setSize(size, size, false);
        renderer.setClearColor(0x000000, 0);
        renderer.domElement.dataset.testid = THUMBNAIL_TESTID;
    } catch {
        try { renderer?.dispose(); } catch { /* Context setup may have stopped midway. */ }
        try { renderer?.forceContextLoss(); } catch { /* The context may already be gone. */ }
        return null;
    }
    const scene = new Scene();
    addPartLights(scene);
    const camera = new PerspectiveCamera(30, 1, 0.001, 10);
    const faces = [
        new MeshStandardMaterial({color: '#cccccc', ...PART_SURFACE}),
        new MeshStandardMaterial({color: '#ffffff', ...PART_SURFACE, vertexColors: true})
    ];
    /** Edge-line materials per colour drawn so far. */
    const lineSets = new Map();
    const linesFor = code => {
        if (!lineSets.has(code)) lineSets.set(code, edgeMaterials(code, colors));
        return lineSets.get(code);
    };
    const localPictures = new Map();
    const pending = new Map();
    let disposed = false;
    const key = (part, code) => `${process.env.BW_VERSION || 'local'}:${size}:${part.trim().toLowerCase()}@${code}`;
    const share = (part, transient) => !transient && (typeof persistent === 'function' ? persistent(part) : persistent);
    const get = (part, code = color, {transient = false} = {}) => {
        if (disposed) return null;
        const id = key(part, code);
        return localPictures.get(id) ?? (share(part, transient) ? libraryPictures.get(id) : null) ?? null;
    };
    const restore = async (part, code = color, options = {}) => {
        const image = get(part, code, options);
        if (image || disposed || !share(part, options.transient)) return image;
        const id = key(part, code);
        if (!pending.has(id)) {
            const request = readPartThumbnail(id).then(saved => {
                if (disposed) return null;
                // A draw completed during the disk read takes precedence.
                const fresh = get(part, code, options);
                if (fresh) return fresh;
                if (saved) remember(libraryPictures, id, saved);
                return saved;
            }).finally(() => pending.delete(id));
            pending.set(id, request);
        }
        return pending.get(id);
    };

    /**
     * A palette unit's parts as one group, each at its pose in the unit, and their joint box;
     * null while a part has no faces yet. Its geometry is the part cache's (never disposed here).
     */
    const unitGroup = (part, lines) => {
        const group = new Group();
        const box = new Box3();
        for (const p of unitPoses(part, [0, 0, 0], [1, 0, 0, 0, 1, 0, 0, 0, 1])) {
            const visual = partVisual(p.part, read, colors);
            const g = visual.faces;
            if (!visual.complete || !g.attributes.position?.count) return null;
            if (!g.boundingBox) g.computeBoundingBox();
            const m = new Mesh(g, faces);
            m.matrixAutoUpdate = false;
            m.matrix.copy(poseMatrix(p.position, p.rotation));
            addEdgeLines(m, visual, lines);
            group.add(m);
            box.union(g.boundingBox.clone().applyMatrix4(m.matrix));
        }
        return {group, box};
    };

    const render = (part, code = color, options = {}) => {
        const previous = get(part, code, options);
        if (disposed || previous) return previous;
        let url = null;
        let ring;
        let mesh;
        try {
            const info = colors.get(code) || colors.get(16);
            faces[0].color.set(info ? info.value : '#cccccc');
            const lines = linesFor(code);
            let box;
            if (unitOf(part)) {
                // A palette unit (editor/units.js): its parts drawn together, as they are put down.
                const unit = unitGroup(part, lines);
                if (!unit) return null; // a part's faces are still coming: drawn when asked again
                mesh = unit.group;
                box = unit.box;
            } else {
                ring = bandThumbnailGeometry(part);
                const visual = ring ? null : partVisual(part, read, colors);
                const geometry = ring || visual.faces;
                // No faces yet (a part from the LDraw catalogue whose files are still coming): no
                // picture, and nothing remembered, so it is drawn when asked again.
                if (visual?.complete === false || !geometry.attributes.position?.count) return null;
                if (!geometry.boundingBox) geometry.computeBoundingBox();
                box = geometry.boundingBox;
                mesh = new Mesh(geometry, faces);
                if (visual) addEdgeLines(mesh, visual, lines);
            }
            const min = box.min.toArray();
            const max = box.max.toArray();
            if (![...min, ...max].every(Number.isFinite) || min.some((value, i) => value > max[i])) return null;
            scene.add(mesh);
            const view = thumbnailCamera({min, max}, {fov: camera.fov, aspect: 1});
            camera.position.fromArray(view.position);
            camera.up.fromArray(view.up);
            camera.lookAt(...view.target);
            camera.near = view.near;
            camera.far = view.far;
            camera.updateProjectionMatrix();
            renderer.render(scene, camera);
            url = renderer.domElement.toDataURL('image/png');
        } catch {
            url = null; // An interrupted or unavailable draw remains eligible for retry.
        } finally {
            if (mesh) scene.remove(mesh);
            ring?.dispose(); // Other geometry is shared by the part cache.
        }
        if (!isPartThumbnail(url)) return null;
        const id = key(part, code);
        remember(localPictures, id, url);
        if (share(part, options.transient)) {
            remember(libraryPictures, id, url);
            writePartThumbnail(id, url);
        }
        return url;
    };

    return {
        get,
        has: (part, code = color) => get(part, code) !== null,
        render,
        restore,
        dispose () {
            if (disposed) return;
            disposed = true;
            localPictures.clear();
            pending.clear();
            for (const m of faces) m.dispose();
            for (const lines of lineSets.values()) for (const m of [...lines.edges, ...lines.conditional]) m.dispose();
            try { renderer.dispose(); } finally { renderer.forceContextLoss(); }
        }
    };
};
