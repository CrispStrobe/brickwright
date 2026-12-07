// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ControllerPanel} from 'bw-board/controller.js';
import {addCp1Face, isCp1Face} from '../overlay/scratch-gui/src/lib/controller-machine-faces.js';

test('the CP1 keypad and display are one removable, deduplicated Controller widget', () => {
    const panel = new ControllerPanel();
    const button = panel.addWidget('button', 'button', {}, {x: 24, y: 30, h: 70});
    const face = addCp1Face(panel);
    assert.equal(isCp1Face(face), true);
    assert.equal(isCp1Face(button), false);
    assert.ok(face.layout.y >= button.layout.y + button.layout.h);
    const placement = {x: 112, y: 188, w: 360};
    panel.setWidgetLayout(face.name, placement);
    assert.equal(addCp1Face(panel), undefined);
    for (const [key, value] of Object.entries(placement)) assert.equal(panel.getWidget(face.name).layout[key], value);

    const restored = ControllerPanel.fromJSON(panel.toJSON());
    assert.deepEqual(restored.getWidget(face.name).layout, face.layout);
    assert.equal(isCp1Face(restored.getWidget(face.name)), true);
    restored.removeWidget(face.name);
    assert.deepEqual(restored.getWidgets().map(widget => widget.name), [button.name]);
    assert.ok(addCp1Face(restored));
});
