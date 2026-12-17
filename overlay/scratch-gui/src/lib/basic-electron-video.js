// SPDX-License-Identifier: BSD-3-Clause
import {electronAddress, electronSpan} from '../../../../packages/crisp-basic/src/assembler/bw-board/electron.js';

// The supplier owns the address calculation, including mode 3/6 blank lines
// and display start wrap. Zoom follows a video write until a pixel is selected.
export const inspectPixel = (frame, writes, selected) => {
    const {width, height} = frame;
    let focus = selected;
    for (let i = writes.length - 1; !focus && i >= 0; i--) focus = electronSpan(frame, writes[i].address);
    const x = Math.min(width - 1, Math.max(0, focus?.x || 0));
    const y = Math.min(height - 1, Math.max(0, focus?.y || 0));
    return {x, y, colour: frame.pixels[y * width + x], addr: electronAddress(frame, x, y)};
};

export const electronRgbaFrame = ({width, height, pixels}) => {
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < pixels.length; i++) {
        const rgb = pixels[i];
        rgba[i * 4] = rgb & 1 ? 255 : 0;
        rgba[i * 4 + 1] = rgb & 2 ? 255 : 0;
        rgba[i * 4 + 2] = rgb & 4 ? 255 : 0;
        rgba[i * 4 + 3] = 255;
    }
    return {width, height, pixels: rgba};
};

export const paintDisplay = (canvas, frame) => {
    const context = canvas.getContext('2d');
    if (!context) return;
    const {width, height, pixels} = electronRgbaFrame(frame);
    const image = context.createImageData(width, height);
    image.data.set(pixels);
    context.putImageData(image, 0, 0);
};

// Use the unscaled canvas for a genuine crop. No interpolation, overlays
// or crosshairs may hide single-pixel changes in the byte being studied.
export const paintDetail = (canvas, display, x, y) => {
    const context = canvas.getContext('2d');
    if (!context) return;
    const {width, height} = canvas;
    const left = Math.max(0, Math.min(display.width - width, x - width / 2));
    const top = Math.max(0, Math.min(display.height - height, y - height / 2));
    context.drawImage(display, left, top, width, height, 0, 0, width, height);
};
