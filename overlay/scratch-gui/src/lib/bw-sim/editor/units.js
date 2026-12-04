// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// Units: what a builder takes out of the box as one thing but LDraw (and so the Robot Lab's
// mechanism) knows as several parts — a linear actuator's body, spindle and piston, a pneumatic
// cylinder's body and rod, a turntable's two rings. The palette offers the unit, not its parts;
// the Build view carries it as one held set and places it as one undo step, its parts grouped.
// Inside the model they stay separate parts, as the mechanism needs them (they slide and turn
// against each other).
//
// Each unit lists its parts with their poses in the unit's frame (LDraw units, row-major
// rotations), the first at the origin, unturned: its "lead", the part the unit is placed by. The
// poses are where a model of the project builds them (static/sim-lab/models) or LDraw's own
// assembly (92693c01-f1.dat), and the compiler joins every unit's parts into one mechanism
// (test/bw-sim-part-units.test.mjs).
//
// A hub's own battery is already part of the hub that the palette offers (LDraw draws the SPIKE
// Prime hub as 45601c01, hub and battery; 67351c01 and 19071 include theirs), so the battery is
// not offered on its own either.

import {mul3, mulVec3, cleanRotation} from './transform-math.js';

const I = Object.freeze([1, 0, 0, 0, 1, 0, 0, 0, 1]);
/** A palette id that names a unit, never an LDraw file. */
export const UNIT_PREFIX = 'unit:';

const unit = (key, category, name, nameDe, parts) => Object.freeze({
    id: `${UNIT_PREFIX}${key}`, category, name, nameDe,
    parts: Object.freeze(parts.map(([part, position = [0, 0, 0], rotation = I]) => Object.freeze({part, position, rotation})))
});

export const PART_UNITS = Object.freeze([
    // LDraw 92693c01-f1.dat: the actuator drawn contracted.
    unit('linear-actuator', 'other', 'Technic linear actuator 4 x 1 x 1', 'Technic-Linearantrieb 4 x 1 x 1',
        [['92693c01.dat'], ['92695.dat', [0, 0, 30]], ['92696.dat', [0, 0, 120]]]),
    // static/sim-lab/models/air-budget.ldr: the rod 140 LDU out of the body.
    unit('pneumatic-pump', 'other', 'Technic pneumatic pump 1 x 1 x 6', 'Technic-Pneumatikpumpe 1 x 1 x 6',
        [['2943bc01.dat'], ['2944c02.dat', [0, -140, 0]]]),
    // static/sim-lab/models/pneumatic-press.ldr.
    unit('pneumatic-cylinder', 'other', 'Technic pneumatic cylinder 1 x 11', 'Technic-Pneumatikzylinder 1 x 11',
        [['u9145c01.dat'], ['21828c01.dat', [0, -200, 0]]]),
    // static/sim-lab/models/rimrun-swapped.ldr.
    unit('shock-absorber-9l', 'other', 'Technic shock absorber 9L', 'Technic-Stoßdämpfer 9L',
        [['2909.dat'], ['2910.dat', [0, 120, 0]]]),
    // The top ring on the bottom ring, one origin (static/sim-lab/models/stroke-shift.ldr builds the 60 tooth one so;
    // the compiler makes the two rings' hinge at that pose only).
    unit('turntable-28', 'gear', 'Technic turntable 28 tooth', 'Technic-Drehkranz 28 Zähne',
        [['99009.dat'], ['99010.dat']]),
    unit('turntable-60', 'gear', 'Technic turntable 60 tooth', 'Technic-Drehkranz 60 Zähne',
        [['18939.dat'], ['18938.dat']])
]);

const BY_ID = new Map(PART_UNITS.map(u => [u.id, u]));

/** A hub's own battery: inside the hub the palette offers (see above). */
export const HUB_BATTERIES = Object.freeze(['45610.dat', '66757.dat', '19079.dat', '24849c01.dat']);

/** Parts the palette does not offer on their own: every unit's parts and the hubs' own batteries. */
export const PALETTE_HIDDEN = new Set([...PART_UNITS.flatMap(u => u.parts.map(p => p.part)), ...HUB_BATTERIES]);

/** The unit a palette id names, or null (an LDraw part). */
export const unitOf = id => (typeof id === 'string' && BY_ID.get(id)) || null;

/** The part a palette id places first: a unit's lead, or the part itself. */
export const leadPart = id => {
    const u = unitOf(id);
    return u ? u.parts[0].part : id;
};

/** Whether every part of a unit is in `catalog` (a unit is offered only then). */
export const unitAvailable = (u, catalog) => u.parts.every(p => catalog.has(p.part));

const tidy = v => {
    const r = Math.round(v * 1e6) / 1e6;
    return Object.is(r, -0) ? 0 : r;
};

/**
 * The placed poses of what palette id `id` puts down with its lead at `position`/`rotation`:
 * a unit's parts carried along, or the one part.
 * @returns {{part: string, position: number[], rotation: number[]}[]}
 */
export const unitPoses = (id, position, rotation) => {
    const u = unitOf(id);
    if (!u) return [{part: id, position: position.slice(), rotation: rotation.slice()}];
    return u.parts.map(p => ({
        part: p.part,
        position: mulVec3(rotation, p.position).map((v, k) => tidy(v + position[k])),
        rotation: cleanRotation(mul3(rotation, p.rotation))
    }));
};
