// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// The Build view's floor is solid. An edit that pushes a part below it (a pin pushed up into a
// plate lying on the floor, a part turned or moved down) lifts that part's whole connected island
// until its lowest point is on the floor, as a real build stands on its lowest point. Before this,
// the floor itself went down to the new lowest point, and every other part of the model was left
// hovering above it. Pure: the view hands in how low a part reaches (its drawn mesh).

import {connectedComponent} from './snap.js';

/** A part may reach this far (LDU) below the floor before its island is lifted. */
export const FLOOR_TOLERANCE_LDU = 0.5;

const tidy = v => {
    const r = Math.round(v * 1e6) / 1e6;
    return Object.is(r, -0) ? 0 : r;
};
const samePose = (a, b) => a.position.every((v, k) => v === b.position[k]) && a.rotation.every((v, k) => v === b.rotation[k]);

/** The parts of `after` that are new or stand elsewhere than in `before`. */
export const touchedParts = (before, after) => {
    const was = new Map(before.parts.map(p => [p.id, p]));
    return after.parts.filter(p => {
        const q = was.get(p.id);
        return !q || (q !== p && !samePose(q, p));
    }).map(p => p.id);
};

/**
 * The moves that lift each island of `model` holding a `touched` part and reaching below the floor
 * so that it rests on the floor. LDraw y points down: `floor` is the floor's y, `lowestOf(part)`
 * the largest y the placed part reaches.
 * @param {{model: object, catalog: Map|object, touched: string[], floor: number, lowestOf: (placed: object) => number}} args
 * @returns {{id: string, position: number[], rotation: number[]}[]}
 */
export const floorLifts = ({model, catalog, touched, floor, lowestOf}) => {
    if (!Number.isFinite(floor) || !touched.length) return [];
    const byId = new Map(model.parts.map(p => [p.id, p]));
    const seen = new Set();
    const moves = [];
    for (const id of touched) {
        if (seen.has(id) || !byId.has(id)) continue;
        const island = connectedComponent(model, catalog, [id]).filter(x => byId.has(x));
        for (const x of island) seen.add(x);
        let lowest = -Infinity;
        for (const x of island) {
            const y = lowestOf(byId.get(x));
            if (Number.isFinite(y)) lowest = Math.max(lowest, y);
        }
        const sink = lowest - floor;
        if (!(sink > FLOOR_TOLERANCE_LDU)) continue;
        for (const x of island) {
            const p = byId.get(x);
            moves.push({id: x, position: [p.position[0], tidy(p.position[1] - sink), p.position[2]], rotation: p.rotation.slice()});
        }
    }
    return moves;
};
