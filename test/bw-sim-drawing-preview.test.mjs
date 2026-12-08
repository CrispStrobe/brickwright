// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 CrispStrobe
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createDrawingPreview, drawingPaths} from '../overlay/scratch-gui/src/lib/bw-sim/view/drawing-preview.js';
test('live preview preserves measured disconnected strokes, aspect and relative positions', () => {
 const ink=[[[0,0],[.036,0],[.036,.036],[0,.036],[0,0]],[[.01,.03],[.03,.01]]];
 const saved=JSON.stringify(ink), paths=drawingPaths(ink);
 assert.equal(paths.length,2);assert.equal((paths[0].match(/M/g)||[]).length,1);
 assert.equal((paths[0].match(/L/g)||[]).length,4);assert.equal((paths[1].match(/L/g)||[]).length,1);
 assert.match(paths[0],/^M12.00,12.00 L168.00,12.00 L168.00,168.00 L12.00,168.00 L12.00,12.00$/);
 assert.deepEqual(drawingPaths(ink.map(s=>s.map(([x,y])=>[x+.5,y-.7]))),paths,'world translation leaves drawing shape intact');
 assert.equal(JSON.stringify(ink),saved,'preview never edits the physical trace');
 assert.deepEqual(drawingPaths([]),[]);assert.deepEqual(drawingPaths([[[1,2]]]),['M90.00,90.00']);
});

test('bad preview samples break the visible path while valid coordinates still fit', () => {
    const paths = drawingPaths([[], [[0, 0], [1, 0], [NaN, 0], [2, 0], [3, 0], null, {x: 4}]]);
    assert.deepEqual(paths, ['M12.00,90.00 L64.00,90.00', 'M116.00,90.00 L168.00,90.00']);
    assert.deepEqual(drawingPaths([[], [null, [Infinity, 0]]]), []);
});

test('the preview fits finite ranges whose full width overflows JavaScript numbers', () => {
    const limit = Number.MAX_VALUE;
    assert.deepEqual(drawingPaths([[[-limit, 0], [limit, 0]]]), ['M12.00,90.00 L168.00,90.00']);
});

test('updating the preview reuses its SVG path and resumes on reopening after a collapsed update', () => {
    const require = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
    const jsdom = require('jsdom');
    const markup = '<div id="container"></div>';
    const document = jsdom.JSDOM ? new jsdom.JSDOM(markup).window.document : jsdom.jsdom(markup);
    const window = document.defaultView;
    try {
        const container = window.document.querySelector('#container');
        let strokes = [[[0, 0], [1, 0]]];
        let reads = 0;
        const pens = {pointCount: 2, strokes: () => { reads++; return strokes; }};
        const preview = createDrawingPreview({container, pens, label: 'Live ink'});
        preview.update();
        const root = container.querySelector('details');
        const path = root.querySelector('path');
        assert.equal(path.getAttribute('d'), 'M12.00,90.00 L168.00,90.00');
        preview.update();
        assert.equal(reads, 1);
        root.open = false;
        strokes = [[[0, 0], [1, 0]], [[0, 1], [1, 1]]];
        pens.pointCount = 4;
        preview.update();
        assert.equal(reads, 1);
        root.open = true;
        const toggle = document.createEvent('Event');
        toggle.initEvent('toggle', false, false);
        root.dispatchEvent(toggle);
        assert.equal(root.querySelector('path'), path);
        assert.equal(root.querySelectorAll('path').length, 1);
        assert.equal(path.getAttribute('d'), 'M12.00,12.00 L168.00,12.00 M12.00,168.00 L168.00,168.00');
        preview.dispose();
        pens.pointCount = 5;
        preview.update();
        assert.equal(container.children.length, 0);
        assert.equal(reads, 2);
    } finally { window.close(); }
});
