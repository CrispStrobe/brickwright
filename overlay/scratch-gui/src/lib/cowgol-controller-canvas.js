// SPDX-License-Identifier: BSD-3-Clause
import {COWGOL_CANVAS_WIDTH, COWGOL_CANVAS_HEIGHT} from '../../static/cowgol-application/canvas-bindings.mjs';

const colour = value => `#${(value & 0xffffff).toString(16).padStart(6, '0')}`;

export function createCowgolControllerCanvas () {
    const makeCanvas = () => Object.assign(document.createElement('canvas'), {
        width: COWGOL_CANVAS_WIDTH, height: COWGOL_CANVAS_HEIGHT
    });
    const canvas = makeCanvas();
    const back = makeCanvas();
    const context = back.getContext('2d', {alpha: false});
    const front = canvas.getContext('2d', {alpha: false});
    if (!context || !front) throw new Error('The Cowgol canvas is unavailable.');
    canvas.setAttribute('aria-label', 'Cowgol canvas');
    canvas.style.display = 'block';
    canvas.style.maxWidth = '100%';
    canvas.style.height = 'auto';
    const present = () => front.drawImage(back, 0, 0);
    return {canvas, present, draw (operation, args) {
        const [x, y, a, b, ink, flag] = args;
        context.lineWidth = 1;
        switch (operation) {
        case 'clear':
            context.fillStyle = colour(x);
            context.fillRect(0, 0, back.width, back.height);
            break;
        case 'pixel':
            context.fillStyle = colour(a);
            context.fillRect(x, y, 1, 1);
            break;
        case 'line':
            context.strokeStyle = colour(ink);
            context.lineWidth = flag ?? 1;
            context.beginPath();
            context.moveTo(x, y);
            context.lineTo(a, b);
            context.stroke();
            break;
        case 'rect':
            context.fillStyle = context.strokeStyle = colour(ink);
            if (flag) context.fillRect(x, y, a, b);
            else context.strokeRect(x, y, a, b);
            break;
        case 'circle':
            context.fillStyle = context.strokeStyle = colour(b);
            context.beginPath();
            context.arc(x, y, Math.max(0, a), 0, 2 * Math.PI);
            if (ink) context.fill();
            else context.stroke();
            break;
        case 'text':
            context.fillStyle = colour(b);
            context.font = '12px monospace';
            context.textBaseline = 'top';
            context.fillText(a, x, y);
            break;
        case 'present':
            present();
            break;
        }
    }};
}
