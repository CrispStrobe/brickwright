// SPDX-License-Identifier: BSD-3-Clause
export const COWGOL_CANVAS_WIDTH = 480;
export const COWGOL_CANVAS_HEIGHT = 360;

export function createCowgolCanvasBindings (draw) {
    let x = 0, y = 0, heading = 90, pen = false, ink = 0, width = 1;
    const direction = angle => ((angle + 179) % 360 + 360) % 360 - 179;
    const moveTo = (nextX, nextY) => {
        if (pen) draw('line', [240 + x, 180 - y, 240 + nextX, 180 - nextY, ink, width]);
        x = nextX;
        y = nextY;
    };
    return {
        canvas_clear: colour => draw('clear', [colour]),
        canvas_pixel: (...args) => draw('pixel', args),
        canvas_line: (...args) => draw('line', args),
        canvas_rect: (...args) => draw('rect', args),
        canvas_circle: (...args) => draw('circle', args),
        canvas_text: (...args) => draw('text', args),
        canvas_present: () => draw('present', []),
        go_to: moveTo,
        pen_down: () => { pen = true; },
        pen_up: () => { pen = false; },
        pen_colour: colour => { ink = colour; },
        pen_size: size => { width = Math.min(256, Math.max(1, size)); },
        move: distance => {
            const radians = heading * Math.PI / 180;
            moveTo(x + Math.sin(radians) * distance, y + Math.cos(radians) * distance);
        },
        turn: degrees => { heading = direction(heading + degrees); },
        point_direction: degrees => { heading = direction(degrees); },
        x: () => Math.round(x) | 0,
        y: () => Math.round(y) | 0,
        direction: () => heading
    };
}
