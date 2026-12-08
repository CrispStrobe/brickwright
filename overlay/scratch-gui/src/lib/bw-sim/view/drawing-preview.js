// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 CrispStrobe
// A view of measured floor ink, independent of the machine camera or occlusion.
const NS = 'http://www.w3.org/2000/svg';

export const drawingPaths = strokes => {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const stroke of strokes) for (const point of stroke) {
        const [x, y] = Array.isArray(point) ? point : [];
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
    }
    if (!Number.isFinite(minX)) return [];

    // Compute half-spans first so even finite coordinates at opposite extremes can be fitted.
    const halfSpan = Math.max(maxX / 2 - minX / 2, maxY / 2 - minY / 2, 0.0005);
    const cx = minX / 2 + maxX / 2;
    const cy = minY / 2 + maxY / 2;
    const paths = [];
    for (const stroke of strokes) {
        let path = [];
        for (const point of stroke) {
            const [x, y] = Array.isArray(point) ? point : [];
            if (!Number.isFinite(x) || !Number.isFinite(y)) {
                if (path.length) paths.push(path.join(' '));
                path = [];
                continue;
            }
            const sx = 90 + 78 * ((x - cx) / halfSpan);
            const sy = 90 + 78 * ((y - cy) / halfSpan);
            path.push(`${path.length ? 'L' : 'M'}${sx.toFixed(2)},${sy.toFixed(2)}`);
        }
        if (path.length) paths.push(path.join(' '));
    }
    return paths;
};

export const createDrawingPreview = ({container, pens, label}) => {
    const doc = container.ownerDocument;
    const root = doc.createElement('details');
    const summary = doc.createElement('summary');
    root.setAttribute('data-testid', 'bw-sim-drawing-preview');
    root.open = true;
    Object.assign(root.style, {position: 'absolute', right: '10px', bottom: '10px', zIndex: 2, background: '#fff',
        border: '1px solid #94a3b8', borderRadius: '6px', padding: '4px', maxWidth: '28%'});
    summary.textContent = '✎';
    summary.title = label;
    summary.setAttribute('aria-label', label);
    summary.style.cursor = 'pointer';
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 180 180');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
    svg.setAttribute('style', 'display:block;width:160px;max-width:100%;height:auto');
    const ink = doc.createElementNS(NS, 'path');
    ink.setAttribute('fill', 'none');
    ink.setAttribute('stroke', '#1e293b');
    ink.setAttribute('stroke-width', '1.5');
    svg.appendChild(ink);
    root.appendChild(summary);
    root.appendChild(svg);
    container.appendChild(root);
    let count = -1;
    let disposed = false;
    const update = () => {
        if (disposed || !root.open || count === pens.pointCount) return;
        const paths = drawingPaths(pens.strokes());
        ink.setAttribute('d', paths.join(' '));
        count = pens.pointCount;
    };
    root.addEventListener('toggle', update);
    return {
        update,
        dispose () {
            disposed = true;
            root.removeEventListener('toggle', update);
            root.parentNode?.removeChild(root);
        }
    };
};
