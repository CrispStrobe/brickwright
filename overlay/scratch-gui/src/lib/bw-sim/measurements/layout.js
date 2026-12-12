// SPDX-License-Identifier: BSD-3-Clause
// Place monospace labels without covering readings anchored to the same assembly.
export const placeMeasurementLabel = (anchor, text, width, height, occupied) => {
    if (width <= 4 || height < 16) return null;
    const w = Math.min(width - 4, text.length * 8 + 8);
    const x = Math.max(2, Math.min(width - w - 2, anchor[0] + 6));
    const preferred = Math.max(14, Math.min(height - 2, anchor[1] - 8));
    const neighbors = occupied.filter(b => x < b.x + b.w && x + w > b.x);
    const candidates = [preferred, ...neighbors.flatMap(b => [b.y + b.h + 14, b.y - 2])];
    candidates.sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred));
    const y = candidates.find(baseline => baseline >= 14 && baseline <= height - 2 &&
        neighbors.every(b => baseline - 14 >= b.y + b.h || baseline + 2 <= b.y));
    if (y === undefined) return null;
    occupied.push({x, y: y - 14, w, h: 16});
    return [x, y];
};
