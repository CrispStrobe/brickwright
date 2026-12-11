import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectRightPaneView} from './lib/right-pane-view.mjs';

const url = process.argv[2];
if (!url) throw new Error('Supply the local Brickwright build URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1700, height: 1000}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 90000});
    const show = page.getByRole('button', {name: 'Show right panel'});
    if (await show.isVisible()) await show.click();
    await selectRightPaneView(page, 'Controller', {timeout: 60000});
    const byId = id => page.getByTestId(id);
    const inspector = byId('bw-ctl-inspector');
    const card = byId('bw-ctl-widget-text1');
    const layout = (name = 'text1') => page.evaluate(widgetName =>
        window.__widgetPanel.getWidget(widgetName).layout, name);
    const saves = () => page.evaluate(() => window.__widgetSaves);
    await byId('bw-ctl-mode-edit').click();
    await page.getByRole('button', {name: '+ Add Widget', exact: true}).click();
    await page.getByRole('button', {name: 'text', exact: true}).click();
    await card.waitFor();
    await page.evaluate(() => {
        window.__widgetPanel = window.__brickwrightStore.getState().scratchGui.vm.runtime.controllerPanel;
        window.__widgetPanel.setWidgetLayout('text1', {x: 40, y: 80, w: 120, h: 64});
        window.__widgetSaves = 0;
        window.addEventListener('bw-controller-changed', () => window.__widgetSaves++);
    });

    await card.click({button: 'right'});
    assert.equal(await inspector.count(), 0, 'secondary click stays out of the editor');
    await card.click();
    await inspector.waitFor();
    assert.equal(await saves(), 0, 'selecting a widget creates no save');
    assert.equal(await card.evaluate(el => document.activeElement === el), true);

    await card.press('ArrowRight');
    assert.equal((await layout()).x, 48, 'keyboard move uses the grid');
    await byId('bw-ctl-resize-text1').press('ArrowDown');
    assert.equal((await layout()).h, 72, 'keyboard resize uses the grid');
    await byId('bw-ctl-rotate-text1').press('ArrowRight');
    assert.equal((await layout()).rotation, 15, 'keyboard rotation uses 15 degree increments');

    const pointer = (target, type, pointerId, clientX, clientY) =>
        target.dispatchEvent(type, {pointerId, button: 0, clientX, clientY, isPrimary: pointerId === 7});
    let before = await layout();
    let count = await saves();
    await pointer(card, 'pointerdown', 7, 100, 100);
    await pointer(card, 'pointermove', 8, 170, 190);
    await pointer(card, 'pointerup', 8, 170, 190);
    assert.deepEqual(await layout(), before, 'a second pointer has no effect');
    await pointer(card, 'pointermove', 7, 120, 100);
    assert.equal((await layout()).x, 72);
    await pointer(card, 'pointercancel', 7, 120, 100);
    assert.deepEqual(await layout(), before, 'pointer cancellation restores the placement');
    assert.equal(await saves(), count);
    await pointer(card, 'pointerdown', 7, 100, 100);
    await pointer(card, 'pointermove', 7, 120, 100);
    await pointer(card, 'pointermove', 7, 100, 100);
    await pointer(card, 'pointerup', 7, 100, 100);
    assert.deepEqual(await layout(), before, 'dragging back to the start restores the placement');
    assert.equal(await saves(), count);

    await byId('bw-ctl-insp-rotation').fill('90');
    before = await layout();
    await pointer(byId('bw-ctl-resize-text1'), 'pointerdown', 7, 150, 100);
    await pointer(card, 'pointermove', 7, 150, 124);
    await pointer(card, 'pointerup', 7, 150, 124);
    assert.equal((await layout()).w, before.w + 24, 'a rotated resize follows the widget axes');
    assert.equal((await layout()).h, before.h);

    const label = byId('bw-ctl-insp-label');
    await label.fill('Permanent');
    await byId('bw-ctl-insp-ok').click();
    await card.focus();
    await label.fill('Temporary');
    const name = byId('bw-ctl-insp-name');
    await name.fill('  note  ');
    await name.press('Enter');
    assert.equal(await name.inputValue(), 'note', 'rename keeps the inspector open and uses the canonical name');
    await byId('bw-ctl-insp-cancel').click();
    assert.equal((await layout()).label, 'Permanent', 'cancel returns to the reopened inspector baseline');
    assert.equal(await byId('bw-ctl-widget-note').count(), 0);
    assert.deepEqual(errors, []);
    console.log('PASS real Controller selection, keyboard move/resize/rotate, pointer isolation/cancel/return, rotated resize, trimmed rename and reopened Cancel');
} finally {
    await browser.close();
}
