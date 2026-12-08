// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
import {BufferGeometry, Float32BufferAttribute, Line} from 'three';

const makeGeometry = positions => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    return geometry;
};

/** Keep recorded points separate from the GPU buffer so the two can grow and retire together. */
export const createInkTrace = ({parent, material, height, step}) => {
    const strokes = [];
    const lines = [];
    let current = null;
    let line = null;
    let disposed = false;
    return {
        append (x, z) {
            if (disposed || !Number.isFinite(x) || !Number.isFinite(z)) return false;
            if (!current) {
                current = [[x, z]];
                strokes.push(current);
                return true;
            }
            const [lastX, lastZ] = current.at(-1);
            if (Math.hypot(x - lastX, z - lastZ) < step) return false;
            if (!line) {
                // A stationary touch has no visible line. Allocate only when it moves.
                line = new Line(makeGeometry(new Float32Array(32 * 3)), material);
                line.frustumCulled = false;
                line.renderOrder = 5;
                line.geometry.getAttribute('position').setXYZ(0, lastX, height, lastZ);
                parent.add(line);
                lines.push(line);
            }

            const index = current.length;
            current.push([x, z]);
            let position = line.geometry.getAttribute('position');
            if (index >= position.count) {
                const larger = new Float32Array(position.array.length * 2);
                larger.set(position.array);
                // Disposing the old geometry lets Three release its uploaded position buffer.
                line.geometry.dispose();
                line.geometry = makeGeometry(larger);
                position = line.geometry.getAttribute('position');
            }
            position.setXYZ(index, x, height, z);
            position.needsUpdate = true;
            line.geometry.setDrawRange(0, current.length);
            return true;
        },
        lift () {
            if (current?.length === 1) strokes.pop();
            current = null;
            line = null;
        },
        strokes: () => strokes.filter(stroke => stroke.length > 1).map(stroke => stroke.map(point => point.slice())),
        dispose () {
            if (disposed) return;
            disposed = true;
            strokes.length = 0;
            current = null;
            line = null;
            for (const drawn of lines) {
                drawn.geometry.dispose();
                drawn.removeFromParent();
            }
            lines.length = 0;
            material.dispose();
        }
    };
};
