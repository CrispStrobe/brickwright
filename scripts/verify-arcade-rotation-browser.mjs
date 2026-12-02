#!/usr/bin/env node
import {openCodeActions as openCodeMenu, closeCodeActions as closeCodeMenu, waitForArcadeImport, waitForBlocksLoaded} from './lib-code-actions.mjs';
import {pixelControl} from './lib-pixel-controls.mjs';
// Real Code -> Blocks -> controller -> restart -> export/file reimport journey.
// VM access below observes state/renderer only; it does not install or steer code.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';
import {ARCADE_PALETTE} from '../overlay/scratch-gui/src/lib/bw-makecode/arcade-assets.js';
import {arcadeToPseudocode} from '../overlay/scratch-gui/src/lib/bw-makecode/arcade-translate.js';
import {LEGACY_TILE_COLLISIONS_SOURCE} from '../test/fixtures/arcade-legacy-tile-collisions.mjs';
import {LEGACY_TILE_VALUES_SOURCE} from '../test/fixtures/arcade-legacy-tile-values.mjs';
import {LEGACY_TILEMAP_SOURCE} from '../test/fixtures/arcade-legacy-tilemap.mjs';
import {MULTIPLAYER_STATE_SOURCE} from '../test/fixtures/arcade-multiplayer-state.mjs';
import {MULTIPLAYER_BUTTONS_SOURCE} from '../test/fixtures/arcade-multiplayer-buttons.mjs';
import {SPRITE_FOLLOW_SOURCE} from '../test/fixtures/arcade-sprite-follow.mjs';
import {SPRITE_LAYER_ROUTING_SOURCE} from '../test/fixtures/arcade-sprite-layer-routing.mjs';
import {LITERAL_ARRAY_VALUES_SOURCE} from '../test/fixtures/arcade-literal-array-values.mjs';
import {CAMERA_SHAKE_SOURCE} from '../test/fixtures/arcade-camera-shake.mjs';
import {TRUNCATE_NUMBER_SOURCE} from '../test/fixtures/arcade-truncate-number.mjs';
import {SIGN_NUMBER_SOURCE} from '../test/fixtures/arcade-sign-number.mjs';
import {IMAGE_COPY_SOURCE} from '../test/fixtures/arcade-image-copyfrom.mjs';
import {IMAGE_SCROLL_SOURCE} from '../test/fixtures/arcade-image-scroll.mjs';
import {DIRECT_CONTROLLERS_SOURCE} from '../test/fixtures/arcade-direct-controllers.mjs';
import {MULTIPLAYER_MOVEMENT_SOURCE} from '../test/fixtures/arcade-multiplayer-movement.mjs';
import {MULTIPLAYER_PLAYERS_SOURCE} from '../test/fixtures/arcade-multiplayer-players.mjs';
import {ARRAY_PICK_RANDOM_SOURCE} from '../test/fixtures/arcade-array-pick-random.mjs';
import {NAMESPACE_AUGMENTATION_SOURCE} from '../test/fixtures/arcade-namespace-augmentation.mjs';
import {STATIC_CALLBACK_SOURCE} from '../test/fixtures/arcade-static-callback-helpers.mjs';
import {TYPED_HELPER_SOURCE} from '../test/fixtures/arcade-typed-helper.mjs';
import {MULTIFILE_ARCADE_FILES} from '../test/fixtures/arcade-multifile-source.mjs';
import {DESTROY_KIND_CONTROLLER_SOURCE} from '../test/fixtures/arcade-destroy-kind.mjs';
import {DISCARDED_PROJECTILE_SOURCE} from '../test/fixtures/arcade-discarded-projectiles.mjs';
import {makeCodeProjectFile} from '../overlay/scratch-gui/src/lib/bw-makecode/project-file.js';
import {ROTATION_CONTROLLER_SOURCE, ROTATION_CONTROLLER_INITIAL_PIXELS} from '../test/fixtures/arcade-rotation-controller.mjs';

const imported = arcadeToPseudocode(ROTATION_CONTROLLER_SOURCE);
assert.deepEqual(imported.unsupported, [], 'fixture imports without named gaps');
const option = name => process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined;
const out = path.resolve(option('--out') || process.env.BW_ROTATION_REPORT ||
    'test-results/arcade-rotation-browser-current.json');
await fs.mkdir(path.dirname(out), {recursive: true});
const browser = await chromium.launch(process.env.BW_BROWSER ?
    {executablePath: process.env.BW_BROWSER} : {});
const report = {generatedAt: new Date().toISOString(),
    authoring: 'visible Code entry → To blocks → controller → Stop/restart → From blocks → Arcade download → file reimport',
    unsupported: imported.unsupported, skinBoundary: 'visible renderer skin only; transient allocation boundedness is covered by rotation-viewport runtime tests',
    samples: [], errors: [], consoleErrors: [], failedRequests: []};
let page;
try {
    page = await browser.newPage({viewport: {width: 1600, height: 1000}, acceptDownloads: true});
    page.on('pageerror', error => report.errors.push(error.message));
    page.on('console', message => { if (['error', 'warning'].includes(message.type())) report.consoleErrors.push(message.text()); });
    page.on('requestfailed', request => report.failedRequests.push({url: request.url(), reason: request.failure()?.errorText}));
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
        localStorage.setItem('bw-debug-dock', 'arcade');
    });
    await page.goto(process.env.BW_BASE_URL || process.env.PROOF_URL || 'http://127.0.0.1:8620/',
        {waitUntil: 'domcontentloaded', timeout: 90000});
    report.pageScripts = await page.locator('script[src]').evaluateAll(nodes => nodes.map(node => node.getAttribute('src')));
    if (process.env.BW_EXPECT_GUI_BUNDLE) assert.ok(report.pageScripts.some(src => src.endsWith(process.env.BW_EXPECT_GUI_BUNDLE)),
        'browser must load the qualified production GUI bundle');
    await page.waitForFunction(() => Boolean(window.__brickwrightStore?.getState()?.scratchGui?.vm),
        null, {timeout: 60000});
    await page.evaluate(() => {
        const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
        const ownDescriptor=Object.getOwnPropertyDescriptor,own=Object.hasOwn,define=Object.defineProperty;
        const summaryFields=['rootIndex','rootLabel','keyKind','key','symbolPosition','comparison','changedField',
            'actualType','savedType','actualFlag','savedFlag'];
        const intrinsicSummary=error=>{try{
            // No property getters, primitive calls, stack reads or coercion.
            // Constraint signals wrap the newly-created native error as cause.
            const direct=error&&(typeof error==='object'||typeof error==='function')?ownDescriptor(error,'bwArrayIntrinsicMismatch'):null;
            const cause=error&&(typeof error==='object'||typeof error==='function')?ownDescriptor(error,'cause'):null;
            const source=direct&&own(direct,'value')?direct:
                cause&&own(cause,'value')&&cause.value&&typeof cause.value==='object'?ownDescriptor(cause.value,'bwArrayIntrinsicMismatch'):null;
            if(!source||!own(source,'value')||!source.value||typeof source.value!=='object')return null;
            const copy={};
            for(let i=0;i<summaryFields.length;i++){
                const key=summaryFields[i],descriptor=ownDescriptor(source.value,key);
                if(!descriptor||!own(descriptor,'value'))return null;
                const value=descriptor.value;
                if(value!==null&&typeof value!=='string'&&typeof value!=='number'&&typeof value!=='boolean')return null;
                define(copy,key,{value,enumerable:true});
            }
            return copy;
        }catch(_observationFailure){return null;}};
        window.__bwRotationObservation = {blockErrors: [], intrinsicRefusals: [], diagnostics: []};
        runtime.on('BLOCKS_ERROR', error => {
            const observation=window.__bwRotationObservation;
            observation.intrinsicRefusals.push(intrinsicSummary(error));
            observation.blockErrors.push(String(error));
        });
        runtime.on('ARCADE_RUNTIME_DIAGNOSTIC', issue => window.__bwRotationObservation.diagnostics.push(issue));
    });
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const editor = page.locator('[data-testid="bw-code-editor"] .cm-content');
    await editor.waitFor({state: 'visible', timeout: 30000});
    await page.getByTestId('bw-device-select').selectOption('arcade');
    // Retargeting applies its existing buffer asynchronously before publishing
    // the selected device; wait for completion before authoring the new game.
    await page.waitForFunction(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.bwDeviceId === 'arcade',
        null, {timeout: 30000});
    await editor.fill(imported.code);
    const apply = async () => {
        await page.getByRole('button', {name: '⇦ To blocks', exact: true}).click();
        await page.waitForFunction(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.targets
            .some(target => Object.values(target.blocks._blocks).some(block =>
                block.opcode === 'arcade_setSpriteProperty' &&
                ['rotation', 'rotationDegrees'].includes(block.fields?.PROPERTY?.value))),
        null, {timeout: 30000});
        await waitForBlocksLoaded(page, {timeout: 30000});
        await page.waitForFunction(() => {
            const vm = window.__brickwrightStore.getState().scratchGui.vm;
            return vm.extensionManager.isExtensionLoaded('arcade') &&
                typeof vm.runtime._primitives.arcade_createImage === 'function' &&
                typeof vm.runtime._primitives.arcade_setSpriteProperty === 'function';
        }, null, {timeout: 30000});
    };
    await apply();
    // Prove the successful apply survives leaving Code: the editor must actually
    // disappear before using the generated Blocks project's console controls.
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await editor.waitFor({state: 'hidden', timeout: 30000});
    // Select the product's actual console view after DEVICE ARCADE is applied.
    await page.getByTitle('Game Console', {exact: true}).click();
    const flag = page.locator('[class*="green-flag_green-flag"]').first();
    const stop = page.locator('[class*="stop-all_stop-all"]').first();
    const waitPhase = phase => page.waitForFunction(expected => {
        const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
        return runtime.targets.flatMap(target => Object.values(target.variables)).some(variable =>
            variable.name.replace(/^(?:Game_)+/, '') === 'phase' && variable.value === expected);
    }, phase, {timeout: 30000});
    const observe = () => page.evaluate(palette => {
        const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
        const variables = Object.fromEntries(runtime.targets.flatMap(target => Object.values(target.variables))
            .map(variable => [variable.name.replace(/^(?:Game_)+/, ''), variable.value]));
        const world = runtime.bwArcadeDeviceState;
        const actor = world?.sprites?.[variables.actor];
        const target = world?.spriteTargets?.[variables.actor];
        const drawable = runtime.renderer._allDrawables[target?.drawableID];
        const skin = drawable?.skin || drawable?._skin;
        runtime.renderer.draw();
        const canvas = runtime.renderer.canvas;
        const copy = document.createElement('canvas');
        copy.width = canvas.width; copy.height = canvas.height;
        const context = copy.getContext('2d');
        context.drawImage(canvas, 0, 0);
        const pixels = context.getImageData(0, 0, copy.width, copy.height).data;
        const rgb = palette.map(colour => colour ? colour.match(/[0-9a-f]{2}/gi).map(v => parseInt(v, 16)) : null);
        const histogram = Array(16).fill(0);
        let hash = 2166136261;
        for (let index = 0; index < pixels.length; index += 4) {
            const colour = rgb.findIndex(value => value && value.every((channel, offset) => pixels[index + offset] === channel));
            if (colour >= 0) histogram[colour]++;
            for (let offset = 0; offset < 4; offset++) hash = Math.imul(hash ^ pixels[index + offset], 16777619);
        }
        const paletteScreen = [], offPaletteSamples = [];
        for (let y = 0; y < 120; y++) for (let x = 0; x < 160; x++) {
            const px = Math.floor((x + 0.5) * copy.width / 160);
            const py = Math.floor((y + 0.5) * copy.height / 120);
            const offset = (py * copy.width + px) * 4;
            const colour = rgb.findIndex(value => value && value.every((channel, i) => pixels[offset + i] === channel));
            paletteScreen.push(colour);
            if (colour < 0) offPaletteSamples.push({x, y, rgba: Array.from(pixels.slice(offset, offset + 4))});
        }
        return {phase: variables.phase, data: actor?.data, rotation: actor?.rotation,
            rotationDegrees: actor?.rotationDegrees, width: actor?.width, height: actor?.height,
            skin: skin?.size ? Array.from(skin.size) : null,
            canvas: [copy.width, copy.height], histogram, hash: hash >>> 0, paletteScreen, offPaletteSamples,
            blockErrors: window.__bwRotationObservation.blockErrors,
            diagnostics: window.__bwRotationObservation.diagnostics};
    }, ARCADE_PALETTE);
    const sample = async (label, phase, data, angle, huge = false) => {
        await waitPhase(phase);
        await page.waitForFunction(expected => {
            const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
            const vars = Object.fromEntries(runtime.targets.flatMap(t => Object.values(t.variables))
                .map(v => [v.name.replace(/^(?:Game_)+/, ''), v.value]));
            return runtime.bwArcadeDeviceState?.sprites?.[vars.actor]?.data === expected;
        }, data, {timeout: 30000});
        // VM assignments finish before the browser decodes the new SVG. Wait
        // for the actual renderer resource, including slow/shared CI hosts.
        await page.waitForFunction(() => {
            const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
            const vars = Object.fromEntries(runtime.targets.flatMap(t => Object.values(t.variables))
                .map(v => [v.name.replace(/^(?:Game_)+/, ''), v.value]));
            const target = runtime.bwArcadeDeviceState?.spriteTargets?.[vars.actor];
            const drawable = runtime.renderer._allDrawables[target?.drawableID];
            const skin = drawable?.skin || drawable?._skin;
            return skin?._svgImageLoaded === true;
        }, null, {timeout: 30000});
        const actual = await observe();
        report.samples.push({label, ...actual});
        assert.deepEqual(actual.blockErrors, [], `${label}: no VM block errors`);
        assert.deepEqual(actual.diagnostics, [], `${label}: no runtime diagnostics`);
        assert.equal(actual.data, data, `${label}: sprite data survives without numeric coercion`);
        assert.ok(Math.abs(actual.rotation - angle) < 1e-9, `${label}: angle`);
        assert.ok(actual.skin && actual.skin[0] <= 640 && actual.skin[1] <= 480,
            `${label}: actual SVG skin fits160×120 palette pixels at4SVG units/pixel`);
        if (huge) {
            assert.ok(actual.width > 10000 && actual.height > 10000, 'logical rotated sprite really is huge');
            assert.ok([2, 5, 9, 7, 8, 10].some(index => actual.histogram[index] > 0), 'huge sprite visibly renders');
        } else {
            for (const colour of [2, 5, 9, 7, 8, 10]) assert.ok(actual.histogram[colour] > 0,
                `${label}: asymmetric source colour${colour} is visible`);
        }
        return actual;
    };
    const press = async name => page.getByTestId(`bw-arcade-${name}`).click();
    await flag.click();
    await page.getByTestId('bw-arcade-a').waitFor({state: 'visible', timeout: 30000});
    const initial = await sample('initial', 0, 'ready', 0);
    const mismatchPixels = initial.paletteScreen.reduce((count, colour, index) =>
        count + Number(colour !== ROTATION_CONTROLLER_INITIAL_PIXELS[index]), 0);
    report.originalPixelComparison = {oracle: 'pinned PXT Arcade4.2.1 full-stage exported fixture',
        pixels: ROTATION_CONTROLLER_INITIAL_PIXELS.length, mismatchPixels};
    assert.equal(mismatchPixels, 0, 'full-stage pixels match original PXT, including footprint outside the rotated bbox');
    assert.deepEqual(initial.offPaletteSamples, [], 'logical pixel centres remain palette colours');
    for (let cycle = 0; cycle < 2; cycle++) {
        await press('a');
        const quarter = await sample(`quarter${cycle}`, 1, 'quarter', Math.PI / 2);
        await press('b');
        const half = await sample(`half${cycle}`, 2, 'half', Math.PI);
        assert.notEqual(quarter.hash, initial.hash, '90degree rotation changes asymmetric visible pixels');
        assert.notEqual(half.hash, initial.hash, '180degree rotation changes asymmetric visible pixels');
        assert.notEqual(quarter.hash, half.hash, 'different angles produce distinct visible arrangements');
        await press('right');
        await sample(`huge${cycle}`, 3, 'huge', 0.6, true);
        await press('down');
        const restored = await sample(`restored${cycle}`, 0, 'ready', 0);
        assert.equal(restored.hash, initial.hash, 'reset restores exact rendered pixels');
    }
    await stop.click();
    await flag.click();
    const restarted = await sample('restarted', 0, 'ready', 0);
    assert.equal(restarted.hash, initial.hash, 'Stop/restart restores exact pixels');
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.getByRole('button', {name: 'From blocks ⇨', exact: true}).click();
    await page.waitForFunction(() => {
        const element = document.querySelector('[data-testid="bw-code-editor"] .cm-content');
        const code = element?.cmTile?.root?.view?.state?.doc?.toString();
        return code?.includes('rotationDegrees') && code.includes('quarter');
    }, null, {timeout: 30000});
    const decompiled = await editor.evaluate(element => element.cmTile.root.view.state.doc.toString());
    assert.match(decompiled, /\bdata\b/);
    assert.match(decompiled, /4096/);
    const actions = page.getByTestId('bw-code-actions');
    await openCodeMenu(page);
    const [download] = await Promise.all([
        page.waitForEvent('download', {timeout: 30000}),
        page.getByTestId('bw-makecode-arcade-export').click()
    ]);
    assert.match(download.suggestedFilename(), /\.mkcd$/);
    const downloadedPath = path.join(path.dirname(out), 'arcade-rotation-export.mkcd');
    await download.saveAs(downloadedPath);
    const bytes = await fs.readFile(downloadedPath);
    assert.ok(bytes.length > 100, 'actual exported project downloaded');
    await openCodeMenu(page);
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name: 'arcade-rotation-export.mkcd', mimeType: 'application/octet-stream', buffer: bytes});
    await waitForArcadeImport(page, /Imported the Arcade game.*arcade-rotation-export\.mkcd/, {timeout: 30000});
    const reimportedCode = await editor.evaluate(element => element.cmTile.root.view.state.doc.toString());
    assert.match(reimportedCode, /rotationDegrees/);
    assert.doesNotMatch(reimportedCode, /# unsupported/i);
    await closeCodeMenu(page);
    await apply();
    await flag.click();
    const reimported = await sample('reimported', 0, 'ready', 0);
    assert.equal(reimported.hash, initial.hash, 'download/file reimport restores exact initial image');
    await press('a');
    const reimportQuarter = await sample('reimport-quarter', 1, 'quarter', Math.PI / 2);
    assert.equal(reimportQuarter.hash, report.samples.find(s => s.label === 'quarter0').hash,
        'exported/reimported controller rotation preserves pixels');
    report.export = {filename: download.suggestedFilename(), bytes: bytes.length};
    // Creation reporters used as statements must survive the actual native
    // file importer and remain executable consumers in the Blocks workspace.
    await stop.click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const discardedSource = DISCARDED_PROJECTILE_SOURCE.replace('origin.setPosition(40,50)', 'origin.setPosition(80,60)') + `
controller.B.onEvent(ControllerButtonEvent.Pressed, function() {
    sprites.createProjectileFromSprite(img\`7 7 7\n7 7 7\`,origin,0,0)
})
let discardedReady=true`;
    const project = makeCodeProjectFile({'main.ts': discardedSource, 'pxt.json': JSON.stringify({
        name: 'Discarded projectiles', dependencies: {device: '*'}, files: ['main.ts']})},
    {target: 'arcade', name: 'Discarded projectiles'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name: 'discarded-projectiles.mkcd', mimeType: 'application/json', buffer: Buffer.from(project)});
    await waitForArcadeImport(page, /Imported the Arcade game.*discarded-projectiles/);
    assert.doesNotMatch(await editor.evaluate(element => element.cmTile.root.view.state.doc.toString()), /# unsupported/i);
    const oldStage = await page.evaluate(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage().id);
    await page.getByRole('button', {name: '⇦ To blocks', exact: true}).click();
    await page.waitForFunction(id => {
        const stage = window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage();
        return stage && stage.id !== id;
    }, oldStage);
    await waitForBlocksLoaded(page);
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await flag.click();
    const count = n => page.waitForFunction(expected => window.__brickwrightStore.getState().scratchGui.vm.runtime.targets
        .flatMap(t => Object.values(t.variables)).some(v => v.name === 'created' && v.value === expected), n);
    await count(3);
    // Creation callbacks run before the suspended caller continues. Observe the
    // authored setup completion after its B handler registration, then count
    // live sprites and consumers; the callback counter alone is not that barrier.
    await page.waitForFunction(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.targets
        .flatMap(target => Object.values(target.variables)).some(variable =>
            variable.name.replace(/^(?:Game_)+/, '') === 'discardedReady' && variable.value === true));
    const initialCreation = await page.evaluate(() => {
        const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
        return {count: Object.values(runtime.bwArcadeDeviceState.sprites).filter(s => s.id).length,
            consumers: runtime.targets.flatMap(t => Object.values(t.blocks._blocks)).filter(b => b.opcode === 'arcade_spawnProjectile').length};
    });
    assert.equal(initialCreation.count, 4);assert.equal(initialCreation.consumers, 4);
    await page.getByTestId('bw-arcade-b').click();await count(4);
    await page.waitForFunction(() => {
        const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
        runtime.renderer.draw();const canvas = runtime.renderer.canvas, copy = document.createElement('canvas');
        copy.width = canvas.width;copy.height = canvas.height;const ctx = copy.getContext('2d');ctx.drawImage(canvas, 0, 0);
        const rgba = ctx.getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1).data;
        return rgba[0] === 120 && rgba[1] === 220 && rgba[2] === 82;
    });
    report.discardedProjectiles = {nativeFileImport: true, allThreeApis: true, initial: initialCreation,
        controllerCreatesExactlyOnce: true, visibleCenterRgb: [120, 220, 82], sourceNameCollisionsCoveredByUnitRoundtrip: true};
    await page.screenshot({path: out.replace(/\.json$/, '') + '-discarded-projectiles.png'});
    // Import a new native project, then exercise the collection loop through
    // visible Code/Blocks controls and the real controller pane.
    await stop.click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const destructionSource = DESTROY_KIND_CONTROLLER_SOURCE + '\nplayer.setImage(img`7 7 7\n7 7 7`)';
    const destruction = arcadeToPseudocode(destructionSource);
    assert.deepEqual(destruction.unsupported, []);
    const assignedBinding = /arcade set image of player to arcade copy image \(arcade frame image array "([^"]+)" index \(0\) template "([^"]+)" start 0 count 1\)/.exec(destruction.code);
    assert.ok(assignedBinding, 'assigned literal has a source frame binding and fresh Image evaluation');
    const assignedCarrier = destruction.costumes.find(costume => costume.sprite === assignedBinding[2]);
    assert.ok(assignedCarrier, 'assigned source frame has editable artwork');
    assert.equal(assignedCarrier.mode, 'replace');
    const destructionProject = makeCodeProjectFile({'main.ts': destructionSource,
        'pxt.json': JSON.stringify({name: 'Destroy kind', dependencies: {device: '*'}, files: ['main.ts']})},
    {target: 'arcade', name: 'Destroy kind'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name: 'destroy-kind.mkcd', mimeType: 'application/json', buffer: Buffer.from(destructionProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*destroy-kind/);
    assert.doesNotMatch(await editor.evaluate(element => element.cmTile.root.view.state.doc.toString()), /# unsupported/i);
    const beforeDestructionStage = await page.evaluate(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage().id);
    await page.getByRole('button', {name: '⇦ To blocks', exact: true}).click();
    await page.waitForFunction(id => window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage()?.id && window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage().id !== id,
        beforeDestructionStage);
    await waitForBlocksLoaded(page);
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    // Select and edit the actual literal carrier through the visible sprite and
    // Pixel controls. VM access below only observes the selected target/assets.
    await page.getByTitle('Scratch Stage', {exact: true}).click();
    const assignedSelector = page.locator('[class*="sprite-selector-item_sprite-selector-item"]')
        .filter({has: page.getByText(assignedBinding[2], {exact: true})});
    await assignedSelector.waitFor({state: 'visible'});
    await assignedSelector.click();
    await page.waitForFunction(name => window.__brickwrightStore.getState().scratchGui.vm.editingTarget.getName() === name,
        assignedBinding[2]);
    await page.locator('[role="tab"]', {hasText: /Costume|Kost/}).first().click();
    if (!(await page.getByTestId('bw-pixel-canvas').isVisible())) await page.getByTestId('bw-pixel-toggle').click();
    const assignedCanvas = page.getByTestId('bw-pixel-canvas');
    await assignedCanvas.waitFor({state: 'visible'});
    await (await pixelControl(page, 'bw-pixel-colour-9')).click();
    await page.getByTestId('bw-pixel-tool-pencil').click();
    const beforePaint = await assignedCanvas.evaluate(canvas => canvas.toDataURL());
    const assignedBox = await assignedCanvas.boundingBox();
    assert.ok(assignedBox);
    await page.mouse.click(assignedBox.x + assignedBox.width / 6, assignedBox.y + assignedBox.height / 4);
    assert.notEqual(await assignedCanvas.evaluate(canvas => canvas.toDataURL()), beforePaint, 'visible Pixel edit changes the assigned literal');
    const beforeAssignedAsset = await page.evaluate(() => window.__brickwrightStore.getState().scratchGui.vm.editingTarget.sprite.costumes[0].asset.assetId);
    await page.getByTestId('bw-pixel-save').click();
    await page.waitForFunction(asset => window.__brickwrightStore.getState().scratchGui.vm.editingTarget.sprite.costumes[0].asset.assetId !== asset,
        beforeAssignedAsset);
    const editedAssignedAsset = await page.evaluate(() => window.__brickwrightStore.getState().scratchGui.vm.editingTarget.sprite.costumes[0].asset.assetId);
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await page.getByTitle('Game Console', {exact: true}).click();
    const waitAssignedPixels = () => page.waitForFunction(() => Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)
        .some(sprite => sprite.id && sprite.image?.width === 3 && sprite.image?.height === 2 &&
            Array.from(sprite.image.pixels).join(',') === '9,7,7,7,7,7'));
    await flag.click();
    await waitAssignedPixels();
    await stop.click();
    await flag.click();
    await waitAssignedPixels();
    // A saved project must retain the edited source carrier, rather than only
    // the current rendered Sprite image.
    await stop.click();
    await page.getByText('File', {exact: true}).click();
    const [assignedDownload] = await Promise.all([
        page.waitForEvent('download'),
        page.getByText('Save to your computer', {exact: true}).click()
    ]);
    const assignedPath = path.join(path.dirname(out), 'arcade-assigned-image-edit.sb3');
    await assignedDownload.saveAs(assignedPath);
    const assignedBytes = await fs.readFile(assignedPath);
    const beforeAssignedReloadStage = await page.evaluate(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage().id);
    await page.getByText('File', {exact: true}).click();
    const assignedChooser = page.waitForEvent('filechooser');
    await page.getByText('Load from your computer', {exact: true}).click();
    // The real uploader asks before replacing edited work. Playwright dismisses
    // an unhandled confirm, leaving the old project in place.
    const confirmAssignedReload = async dialog => {
        report.assignedReloadDialog = {type: dialog.type(), message: dialog.message()};
        if (dialog.type() === 'confirm') await dialog.accept();
        else await dialog.dismiss();
    };
    page.once('dialog', confirmAssignedReload);
    await (await assignedChooser).setFiles(assignedPath);
    await page.waitForFunction(({name, asset, stage}) => window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage()?.id &&
        window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage().id !== stage &&
        window.__brickwrightStore.getState().scratchGui.vm.runtime.targets.some(target => target.isOriginal && target.getName() === name && target.sprite.costumes[0]?.asset.assetId === asset),
    {name: assignedBinding[2], asset: editedAssignedAsset, stage: beforeAssignedReloadStage});
    page.off('dialog', confirmAssignedReload);
    if (report.assignedReloadDialog) assert.equal(report.assignedReloadDialog.type, 'confirm');
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await flag.click();
    await waitAssignedPixels();
    await stop.click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    // Loading an SB3 rebuilds the Code tab; open its real actions menu again.
    await openCodeMenu(page);
    // Handle both promises immediately so a timeout reaches the failure report.
    const [assignedExport] = await Promise.all([
        page.waitForEvent('download'),
        page.getByTestId('bw-makecode-arcade-export').click()
    ]);
    const assignedExportPath = path.join(path.dirname(out), 'arcade-assigned-image-edit.mkcd');
    await assignedExport.saveAs(assignedExportPath);
    const assignedExportBytes = await fs.readFile(assignedExportPath);
    const beforeAssignedImportStage = await page.evaluate(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage().id);
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name: 'arcade-assigned-image-edit.mkcd', mimeType: 'application/octet-stream', buffer: assignedExportBytes});
    await waitForArcadeImport(page, /Imported the Arcade game.*arcade-assigned-image-edit/);
    const assignedReimportCode = await editor.evaluate(element => element.cmTile.root.view.state.doc.toString());
    assert.doesNotMatch(assignedReimportCode, /# unsupported/i);
    const assignedReimportBinding = /arcade copy image \(arcade frame image array "([^"]+)" index \(0\) template "([^"]+)" start 0 count 1\)/.exec(assignedReimportCode);
    assert.ok(assignedReimportBinding, 'edited export retains fresh Image source binding');
    await page.getByRole('button', {name: '⇦ To blocks', exact: true}).click();
    await page.waitForFunction(id => {
        const stage = window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage();
        return Boolean(stage && stage.id !== id);
    }, beforeAssignedImportStage);
    await waitForBlocksLoaded(page);
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await flag.click();
    await waitAssignedPixels();
    report.assignedImageArtwork = {carrier: assignedBinding[2], visiblePixelEdit: true, editedPixels: [9, 7, 7, 7, 7, 7],
        freshEvaluationOnRestart: true, savedProjectReload: true, exportedFileReimport: true, savedBytes: assignedBytes.length, exportedBytes: assignedExportBytes.length};
    const destructionState = async (live, destroyed) => {
        await page.waitForFunction(({live, destroyed}) => {
            const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
            return Object.values(runtime.bwArcadeDeviceState.sprites).filter(s => s.id).length === live &&
                runtime.targets.flatMap(t => Object.values(t.variables)).some(v => v.name === 'destroyed' && v.value === destroyed);
        }, {live, destroyed});
    };
    await destructionState(2, 0);
    await page.getByTestId('bw-arcade-b').click();await destructionState(1, 1);
    await page.getByTestId('bw-arcade-a').click();await destructionState(2, 1);
    await page.getByTestId('bw-arcade-b').click();await destructionState(1, 2);
    report.destroyKind = {nativeFileImport: true, codeToBlocks: true, controllerCycles: 2, otherKindSurvives: true, callbacks: 2};
    await page.screenshot({path: out.replace(/\.json$/, '') + '-destroy-kind.png'});
    // Applied import artwork belongs to the live project. Pasting a fresh
    // program must not replay uploads addressed to templates it no longer has.
    await stop.click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const snapshotArt = () => page.evaluate(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.targets
        .filter(t => t.isOriginal).map(t => ({name: t.getName(), costumes: t.sprite.costumes.map(c =>
            ({assetId: c.asset.assetId, bytes: Array.from(c.asset.data)}))})));
    const beforeRepeat = await snapshotArt();
    assert.equal(beforeRepeat.find(target => target.name === assignedReimportBinding[2])?.costumes.length, 1,
        'reimported literal retains its actual editable source carrier');
    const applyArtworkCode = async () => {
        const priorStage = await page.evaluate(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage().id);
        await page.getByRole('button', {name: '⇦ To blocks', exact: true}).click();
        await page.waitForFunction(id => {
            const stage = window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage();
            return stage && stage.id !== id;
        }, priorStage);
        await waitForBlocksLoaded(page);
    };
    await applyArtworkCode();
    assert.deepEqual(await snapshotArt(), beforeRepeat, 'repeat conversion preserves exact imported costume bytes');
    await editor.fill('DEVICE ARCADE\nSPRITE Fresh:\nWHEN flag clicked:\n  set freshValue to 37');
    await applyArtworkCode();
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await flag.click();
    await page.waitForFunction(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.targets
        .flatMap(t => Object.values(t.variables)).some(v => v.name === 'freshValue' && Number(v.value) === 37));
    report.codeArtworkOwnership = {editedAssignedLiteralCarrier: true, repeatExactCostumeBytes: true, freshPastedProgramLoadsWithoutStaleUploadWarnings: true};
    await stop.click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const multifileProject = makeCodeProjectFile(MULTIFILE_ARCADE_FILES, {target: 'arcade', name: 'Multi file'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name: 'multifile.mkcd', mimeType: 'application/json', buffer: Buffer.from(multifileProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*multifile/);
    assert.doesNotMatch(await editor.evaluate(element => element.cmTile.root.view.state.doc.toString()), /# unsupported/i);
    await applyArtworkCode();
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await flag.click();
    const waitMultifile = expected => page.waitForFunction(expected => {
        const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
        const values = Object.fromEntries(runtime.targets.flatMap(t => Object.values(t.variables))
            .map(v => [v.name.replace(/^(?:Game_)+/, ''), v.value]));
        return Object.entries(expected).every(([name, value]) => values[name] === value);
    }, expected);
    const initialMultifile = {observed: 1243, finalOrder: 1243, first: 6, second: 39, third: 8, actorX: 23, callbackValue: 0};
    await waitMultifile(initialMultifile);
    await page.getByTestId('bw-arcade-b').click();
    await waitMultifile({callbackValue: 43});
    await page.waitForFunction(() => Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)
        .some(sprite => sprite.id && sprite.x === 43));
    report.multifileSource = {nativeFileImport: true, codeToBlocks: true, initial: initialMultifile,
        controllerValue: 43, controllerMovesSprite: true, unlistedSourceIgnored: true};
    await page.screenshot({path: out.replace(/\.json$/, '') + '-multifile.png'});
    await stop.click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const typedProject = makeCodeProjectFile({'main.ts': TYPED_HELPER_SOURCE,
        'pxt.json': JSON.stringify({name: 'Typed helper', dependencies: {device: '*'}, files: ['main.ts']})},
    {target: 'arcade', name: 'Typed helper'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name: 'typed-helper.mkcd', mimeType: 'application/json', buffer: Buffer.from(typedProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*typed-helper/);
    assert.doesNotMatch(await editor.evaluate(element => element.cmTile.root.view.state.doc.toString()), /# unsupported/i);
    await applyArtworkCode();
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await flag.click();
    await waitMultifile({observed: 363, removed: 40, remaining: 3, controllerValue: 0, actorX: 0});
    await page.getByTestId('bw-arcade-b').click();
    await waitMultifile({controllerValue: 120, remaining: 2, actorX: 89.5});
    report.typedHelper = {nativeFileImport: true, codeToBlocks: true, arrayAliasPreserved: true,
        observed: 363, initialLength: 3, controllerShift: 120, remainingLength: 2, spriteX: 89.5};
    await page.screenshot({path: out.replace(/\.json$/, '') + '-typed-helper.png'});
    await stop.click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const callbackProject = makeCodeProjectFile({'main.ts': STATIC_CALLBACK_SOURCE,
        'pxt.json': JSON.stringify({name: 'Callback helpers', dependencies: {device: '*'}, files: ['main.ts']})},
    {target: 'arcade', name: 'Callback helpers'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name: 'callback-helpers.mkcd', mimeType: 'application/json', buffer: Buffer.from(callbackProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*callback-helpers/);
    assert.doesNotMatch(await editor.evaluate(element => element.cmTile.root.view.state.doc.toString()), /# unsupported/i);
    await applyArtworkCode();
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await flag.click();
    await waitMultifile({trace: 123, total: 12, recursive: 20, chosen: 12, buttonResult: 0});
    await page.getByTestId('bw-arcade-b').click();
    await waitMultifile({buttonResult: 50});
    await page.waitForFunction(() => Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)
        .some(sprite => sprite.id && sprite.x === 27));
    report.staticCallbackHelpers = {nativeFileImport: true, codeToBlocks: true, trace: 123, total: 12,
        recursive: 20, chosen: 12, controllerResult: 50, spriteX: 27};
    await page.screenshot({path: out.replace(/\.json$/, '') + '-callback-helpers.png'});
    await stop.click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const namespaceProject = makeCodeProjectFile({'main.ts': NAMESPACE_AUGMENTATION_SOURCE,
        'pxt.json': JSON.stringify({name: 'Namespace augmentation', dependencies: {device: '*'}, files: ['main.ts']})},
    {target: 'arcade', name: 'Namespace augmentation'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name: 'namespace-augmentation.mkcd', mimeType: 'application/json', buffer: Buffer.from(namespaceProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*namespace-augmentation/);
    assert.doesNotMatch(await editor.evaluate(element => element.cmTile.root.view.state.doc.toString()), /# unsupported/i);
    await applyArtworkCode();
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await flag.click();
    await waitMultifile({observed: 192, observedScore: 7});
    await page.getByTestId('bw-arcade-b').click();
    await waitMultifile({observed: 197, observedScore: 9});
    await page.waitForFunction(() => Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)
        .some(sprite => sprite.id && sprite.x === 36));
    report.namespaceAugmentation = {nativeFileImport: true, codeToBlocks: true,
        initialObserved: 192, initialScore: 7, controllerObserved: 197, controllerScore: 9, spriteX: 36};
    await page.screenshot({path: out.replace(/\.json$/, '') + '-namespace-augmentation.png'});
    await stop.click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const randomProject = makeCodeProjectFile({'main.ts': ARRAY_PICK_RANDOM_SOURCE,
        'pxt.json': JSON.stringify({name: 'Array random', dependencies: {device: '*'}, files: ['main.ts']})},
    {target: 'arcade', name: 'Array random'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name: 'array-random.mkcd', mimeType: 'application/json', buffer: Buffer.from(randomProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*array-random/);
    assert.doesNotMatch(await editor.evaluate(element => element.cmTile.root.view.state.doc.toString()), /# unsupported/i);
    await applyArtworkCode();
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await flag.click();
    await waitMultifile({calls: 1, pixel: 5, observedX: 41, length: 2, membership: 40});
    await page.getByTestId('bw-arcade-b').click();
    await waitMultifile({observedX: 45});
    await page.waitForFunction(() => Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)
        .some(sprite => sprite.id && sprite.x === 45));
    report.arrayPickRandom = {nativeFileImport: true, codeToBlocks: true, calls: 1, pixel: 5,
        nestedArrayLength: 2, membershipChecks: 40, initialSpriteX: 41, controllerSpriteX: 45};
    await page.screenshot({path: out.replace(/\.json$/, '') + '-array-random.png'});
    await stop.click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const multiplayerProject = makeCodeProjectFile({'main.ts': MULTIPLAYER_PLAYERS_SOURCE,
        'pxt.json': JSON.stringify({name: 'Multiplayer players', dependencies: {device: '*', multiplayer: '*'}, files: ['main.ts']})},
    {target: 'arcade', name: 'Multiplayer players'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name: 'multiplayer-players.mkcd', mimeType: 'application/json', buffer: Buffer.from(multiplayerProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*multiplayer-players/);
    assert.doesNotMatch(await editor.evaluate(element => element.cmTile.root.view.state.doc.toString()), /# unsupported/i);
    await applyArtworkCode();
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await flag.click();
    await waitMultifile({count: 4, number: 3, index: 1, fourth: 4, copied: 4, restored: true});
    const playerBefore = await page.evaluate(() => {
        const vars=window.__brickwrightStore.getState().scratchGui.vm.runtime.targets.flatMap(t=>Object.values(t.variables));
        return vars.find(v=>v.name.replace(/^Game_/,'')==='observedX').value;
    });
    await page.getByTestId('bw-arcade-b').click();
    await waitMultifile({observedX: playerBefore + 5});
    await page.waitForFunction(x => Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)
        .some(sprite => sprite.id && sprite.x === x), playerBefore + 5);
    report.multiplayerPlayers = {nativeFileImport: true, codeToBlocks: true, count: 4,
        number: 3, index: 1, copiedArrayLength: 4, initialSpriteX: playerBefore, controllerSpriteX: playerBefore + 5,
        boundary: 'Controller B runs a callback using player sprite lookup; mp.moveWithButtons is not implemented by this journey'};
    await page.screenshot({path: out.replace(/\.json$/, '') + '-multiplayer-players.png'});
    await stop.click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const movementProject = makeCodeProjectFile({'main.ts': MULTIPLAYER_MOVEMENT_SOURCE,
        'pxt.json': JSON.stringify({name: 'Multiplayer movement', dependencies: {device: '*', multiplayer: '*'}, files: ['main.ts']})},
    {target: 'arcade', name: 'Multiplayer movement'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name: 'multiplayer-movement.mkcd', mimeType: 'application/json', buffer: Buffer.from(movementProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*multiplayer-movement/);
    assert.doesNotMatch(await editor.evaluate(element => element.cmTile.root.view.state.doc.toString()), /# unsupported/i);
    await applyArtworkCode();
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await flag.click();
    const playerSelect = page.getByTestId('bw-arcade-player');
    const movementState = () => page.evaluate(() => Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)
        .map(sprite => ({x: sprite.x, vx: sprite.vx})));
    await page.waitForFunction(() => Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites).length === 3);
    await playerSelect.selectOption('2');
    const right = page.getByTestId('bw-arcade-right');
    const holdRight = async () => {await right.hover();await page.mouse.down();};
    const waitMoving = index => page.waitForFunction(index => Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)[index].vx === 60,index);
    await holdRight();await waitMoving(1);
    const separate = await movementState();assert.equal(separate[0].vx,0);assert.equal(separate[2].vx,0);
    // Changing controller releases buttons held on the previous controller.
    await playerSelect.selectOption('1');await page.mouse.up();
    await page.waitForFunction(() => Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)[1].vx === 0);
    await page.getByTestId('bw-arcade-b').click();
    await page.waitForFunction(() => {
        const state=window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState;
        return state.controlledSprites[2][0].sprite === Object.values(state.sprites)[2];
    });
    await playerSelect.selectOption('2');await holdRight();await waitMoving(2);
    const rebound = await movementState();assert.equal(rebound[0].vx,0);assert.equal(rebound[1].vx,0);
    await page.mouse.up();
    await page.waitForFunction(() => Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)[2].vx === 0);
    report.multiplayerMovement = {nativeFileImport: true, codeToBlocks: true, selectedPlayer: 2,
        independentSpeed: 60, otherPlayersStationary: true, releasedOnSelectionChange: true,
        reboundToReplacement: true, releasedOnPointerUp: true};
    await page.screenshot({path: out.replace(/\.json$/, '') + '-multiplayer-movement.png'});
    await playerSelect.selectOption('1');
    await stop.click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const directProject = makeCodeProjectFile({'main.ts': DIRECT_CONTROLLERS_SOURCE,
        'pxt.json': JSON.stringify({name:'Direct controllers',dependencies:{device:'*'},files:['main.ts']})},
    {target:'arcade',name:'Direct controllers'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name:'direct-controllers.mkcd',mimeType:'application/json',buffer:Buffer.from(directProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*direct-controllers/);
    assert.doesNotMatch(await editor.evaluate(element=>element.cmTile.root.view.state.doc.toString()),/# unsupported/i);
    await applyArtworkCode();
    await page.getByRole('tab',{name:'Blocks',exact:true}).click();await flag.click();
    await page.waitForFunction(()=>Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites).length===4);
    const directSpeeds=[30,100,60,80];
    for(let index=0;index<4;index++){
        await playerSelect.selectOption(String(index+1));await holdRight();
        await page.waitForFunction(({index,speed})=>Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)[index].vx===speed,{index,speed:directSpeeds[index]});
        const moving=await movementState();
        for(let other=0;other<4;other++)if(other!==index)assert.equal(moving[other].vx,0);
        await page.mouse.up();
        await page.waitForFunction(index=>Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)[index].vx===0,index);
    }
    await playerSelect.selectOption('2');await holdRight();
    await page.waitForFunction(()=>Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)[1].vx===100);
    // A physical player-one keyboard button detaches player two while it moves.
    await page.keyboard.down('z');
    await page.waitForFunction(()=>window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.controlledSprites[2].length===0);
    await page.keyboard.up('z');
    await page.mouse.up();await playerSelect.selectOption('1');
    assert.equal((await movementState())[1].vx,100);
    report.directControllers={nativeFileImport:true,codeToBlocks:true,controllers:[1,2,3,4],speeds:directSpeeds,
        inputIsolation:true,releasedOnPointerUp:true,stopRetainsVelocity:true};
    await page.screenshot({path:out.replace(/\.json$/,'')+'-direct-controllers.png'});
    await stop.click();await page.getByRole('tab',{name:'Code',exact:true}).click();
    const truncationProject=makeCodeProjectFile({'main.ts':TRUNCATE_NUMBER_SOURCE,
        'pxt.json':JSON.stringify({name:'Number truncation',dependencies:{device:'*'},files:['main.ts']})},
    {target:'arcade',name:'Number truncation'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name:'number-truncation.mkcd',mimeType:'application/json',buffer:Buffer.from(truncationProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*number-truncation/);
    assert.doesNotMatch(await editor.evaluate(element=>element.cmTile.root.view.state.doc.toString()),/# unsupported/i);
    await applyArtworkCode();await page.getByRole('tab',{name:'Blocks',exact:true}).click();await flag.click();
    await waitMultifile({calls:1,sample:-3});
    await page.getByTestId('bw-arcade-a').click();await waitMultifile({calls:2,sample:-3});
    const truncatedSprite=await page.evaluate(()=>Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)[0]);
    assert.equal(truncatedSprite.x,35);assert.equal(truncatedSprite.y,40);
    report.numberTruncation={nativeFileImport:true,codeToBlocks:true,buttonTrigger:true,negativeResult:-3,
        argumentCalls:2,spriteX:35,spriteY:40};
    await page.screenshot({path:out.replace(/\.json$/,'')+'-number-truncation.png'});
    await stop.click();await page.getByRole('tab',{name:'Code',exact:true}).click();
    const arrayProject=makeCodeProjectFile({'main.ts':LITERAL_ARRAY_VALUES_SOURCE,
        'pxt.json':JSON.stringify({name:'Literal array values',dependencies:{device:'*'},files:['main.ts']})},
    {target:'arcade',name:'Literal array values'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name:'literal-array-values.mkcd',mimeType:'application/json',buffer:Buffer.from(arrayProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*literal-array-values/);
    assert.doesNotMatch(await editor.evaluate(element=>element.cmTile.root.view.state.doc.toString()),/# unsupported/i);
    await applyArtworkCode();await page.getByRole('tab',{name:'Blocks',exact:true}).click();await flag.click();
    await waitMultifile({arraysReady:true,calls:0,order:0,result:''});
    await page.getByTestId('bw-arcade-a').click();await waitMultifile({calls:2,order:12,result:'Hi!there'});
    report.literalArrayValues={nativeFileImport:true,codeToBlocks:true,buttonTrigger:true,
        argumentCalls:2,evaluationOrder:12,result:'Hi!there'};
    await page.screenshot({path:out.replace(/\.json$/,'')+'-literal-array-values.png'});
    await stop.click();await page.getByRole('tab',{name:'Code',exact:true}).click();
    const shakeProject=makeCodeProjectFile({'main.ts':CAMERA_SHAKE_SOURCE,
        'pxt.json':JSON.stringify({name:'Camera shake',dependencies:{device:'*'},files:['main.ts']})},
    {target:'arcade',name:'Camera shake'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name:'camera-shake.mkcd',mimeType:'application/json',buffer:Buffer.from(shakeProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*camera-shake/);
    assert.doesNotMatch(await editor.evaluate(element=>element.cmTile.root.view.state.doc.toString()),/# unsupported/i);
    await applyArtworkCode();await page.getByRole('tab',{name:'Blocks',exact:true}).click();await flag.click();
    await waitMultifile({shakeReady:true,shakes:0,cameraX:80,cameraY:60});
    await page.getByTestId('bw-arcade-a').click();await waitMultifile({shakes:1});
    await page.waitForFunction(()=>{
        const camera=window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.camera;
        return camera.shakeStartTime!==undefined && (camera.drawOffsetX!==camera.offsetX || camera.drawOffsetY!==camera.offsetY);
    });
    const shaken=await page.evaluate(()=>{
        const state=window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState;
        return {camera:{...state.camera},sprites:Object.values(state.sprites).map(sprite=>({x:sprite.x,y:sprite.y}))};
    });
    assert.equal(shaken.camera.offsetX,0);assert.equal(shaken.camera.offsetY,0);
    assert.deepEqual(shaken.sprites,[{x:60,y:60},{x:10,y:10}]);
    await page.screenshot({path:out.replace(/\.json$/,'')+'-camera-shake.png'});
    await page.waitForFunction(()=>{
        const camera=window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.camera;
        return camera.shakeStartTime===undefined && camera.drawOffsetX===0 && camera.drawOffsetY===0;
    });
    report.cameraShake={nativeFileImport:true,codeToBlocks:true,buttonTrigger:true,
        drawOffsetChanged:true,logicalCameraStable:true,worldCoordinatesStable:true,expiredToBase:true};
    await stop.click();await page.getByRole('tab',{name:'Code',exact:true}).click();
    const followProject=makeCodeProjectFile({'main.ts':SPRITE_FOLLOW_SOURCE,
        'pxt.json':JSON.stringify({name:'Sprite following',dependencies:{device:'*'},files:['main.ts']})},
    {target:'arcade',name:'Sprite following'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name:'sprite-following.mkcd',mimeType:'application/json',buffer:Buffer.from(followProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*sprite-following/);
    assert.doesNotMatch(await editor.evaluate(element=>element.cmTile.root.view.state.doc.toString()),/# unsupported/i);
    await applyArtworkCode();await page.getByRole('tab',{name:'Blocks',exact:true}).click();await flag.click();
    await waitMultifile({followReady:true,stopped:false});
    await page.waitForFunction(()=>{
        const sprites=Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites);
        return sprites[1].x>40 && sprites[1].y>30 && sprites[1].vx>0;
    });
    await page.getByTestId('bw-arcade-a').click();
    await page.waitForFunction(()=>Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)[0].y===30);
    await page.getByTestId('bw-arcade-b').click();await waitMultifile({stopped:true});
    const followState=await page.evaluate(()=>{
        const state=window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState;
        const enemy=Object.values(state.sprites)[1];return {vx:enemy.vx,vy:enemy.vy,bindings:state.followingSprites.length};
    });
    assert.deepEqual(followState,{vx:0,vy:0,bindings:0});
    report.spriteFollowing={nativeFileImport:true,codeToBlocks:true,momentumMovement:true,
        targetMovedByController:true,stoppedByController:true,stoppedVelocity:followState};
    await page.screenshot({path:out.replace(/\.json$/,'')+'-sprite-following.png'});
    await stop.click();await page.getByRole('tab',{name:'Code',exact:true}).click();
    const layerProject=makeCodeProjectFile({'main.ts':SPRITE_LAYER_ROUTING_SOURCE,
        'pxt.json':JSON.stringify({name:'Sprite layers',dependencies:{device:'*'},files:['main.ts']})},
    {target:'arcade',name:'Sprite layers'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name:'sprite-layers.mkcd',mimeType:'application/json',buffer:Buffer.from(layerProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*sprite-layers/);
    assert.doesNotMatch(await editor.evaluate(element=>element.cmTile.root.view.state.doc.toString()),/# unsupported/i);
    await applyArtworkCode();await page.getByRole('tab',{name:'Blocks',exact:true}).click();await flag.click();
    await waitMultifile({layerReady:true,layerPhase:0});
    const waitLayerPixel=rgb=>page.waitForFunction(expected=>{
        const runtime=window.__brickwrightStore.getState().scratchGui.vm.runtime;
        runtime.renderer.draw();const canvas=runtime.renderer.canvas,copy=document.createElement('canvas');
        copy.width=canvas.width;copy.height=canvas.height;const context=copy.getContext('2d');context.drawImage(canvas,0,0);
        const pixel=context.getImageData(Math.floor(canvas.width/2),Math.floor(canvas.height/2),1,1).data;
        return expected.every((channel,index)=>pixel[index]===channel);
    },rgb);
    await waitLayerPixel([255,33,33]);
    await page.getByTestId('bw-arcade-a').click();await waitMultifile({layerPhase:1});await waitLayerPixel([255,246,9]);
    await page.getByTestId('bw-arcade-b').click();await waitMultifile({layerPhase:2});await waitLayerPixel([255,33,33]);
    report.spriteLayers={nativeFileImport:true,codeToBlocks:true,initialRedInFront:true,
        controllerMovesRedBehindYellow:true,controllerRestoresRedInFront:true};
    await page.screenshot({path:out.replace(/\.json$/,'')+'-sprite-layers.png'});
    await stop.click();await page.getByRole('tab',{name:'Code',exact:true}).click();
    const signProject=makeCodeProjectFile({'main.ts':SIGN_NUMBER_SOURCE,
        'pxt.json':JSON.stringify({name:'Numeric sign',dependencies:{device:'*'},files:['main.ts']})},
    {target:'arcade',name:'Numeric sign'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name:'numeric-sign.mkcd',mimeType:'application/json',buffer:Buffer.from(signProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*numeric-sign/);
    assert.doesNotMatch(await editor.evaluate(element=>element.cmTile.root.view.state.doc.toString()),/# unsupported/i);
    await applyArtworkCode();await page.getByRole('tab',{name:'Blocks',exact:true}).click();await flag.click();
    await waitMultifile({signReady:true,calls:1,sample:-1});
    await page.getByTestId('bw-arcade-a').click();await waitMultifile({calls:2,sample:-1});
    await page.waitForFunction(()=>Object.values(window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sprites)[0].x===76);
    report.numericSign={nativeFileImport:true,codeToBlocks:true,sample:-1,argumentCalls:2,controllerSpriteX:76};
    await page.screenshot({path:out.replace(/\.json$/,'')+'-numeric-sign.png'});
    await stop.click();await page.getByRole('tab',{name:'Code',exact:true}).click();
    const scrollProject=makeCodeProjectFile({'main.ts':IMAGE_SCROLL_SOURCE,
        'pxt.json':JSON.stringify({name:'Image scrolling',dependencies:{device:'*'},files:['main.ts']})},
    {target:'arcade',name:'Image scrolling'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name:'image-scroll.mkcd',mimeType:'application/json',buffer:Buffer.from(scrollProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*image-scroll/);
    assert.doesNotMatch(await editor.evaluate(element=>element.cmTile.root.view.state.doc.toString()),/# unsupported/i);
    await applyArtworkCode();await page.getByRole('tab',{name:'Blocks',exact:true}).click();await flag.click();
    await waitMultifile({scrollReady:true,scrollPhase:0,initialPixel:2});
    const waitScrollPixels=pixels=>page.waitForFunction(expected=>{
        const state=window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState;
        const actual=Object.values(state.sprites)[0]?.image?.pixels;
        return actual && expected.every((pixel,index)=>actual[index]===pixel);
    },pixels);
    await waitScrollPixels([2,0,0,0,5,0,0,0,7]);
    await page.getByTestId('bw-arcade-a').click();await waitMultifile({scrollPhase:1});await waitScrollPixels([0,2,0,0,0,5,0,0,0]);
    await page.getByTestId('bw-arcade-b').click();await waitMultifile({scrollPhase:2});await waitScrollPixels([0,0,5,0,0,0,0,0,0]);
    await page.waitForFunction(()=>{
        const runtime=window.__brickwrightStore.getState().scratchGui.vm.runtime;
        const actor=Object.values(runtime.bwArcadeDeviceState.sprites)[0];runtime.renderer.draw();
        const canvas=runtime.renderer.canvas,copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;
        const context=copy.getContext('2d');context.drawImage(canvas,0,0);
        const x=Math.floor(actor.x-actor.width/2)+2,y=Math.floor(actor.y-actor.height/2);
        const rgba=context.getImageData(Math.floor((x+.5)*canvas.width/160),Math.floor((y+.5)*canvas.height/120),1,1).data;
        return rgba[0]===255 && rgba[1]===246 && rgba[2]===9;
    });
    report.imageScroll={nativeFileImport:true,codeToBlocks:true,controllerHorizontal:true,controllerVertical:true,
        clippedPixels:[0,0,5,0,0,0,0,0,0],renderedRemainingPixelRgb:[255,246,9]};
    await page.screenshot({path:out.replace(/\.json$/,'')+'-image-scroll.png'});
    await stop.click();await page.getByRole('tab',{name:'Code',exact:true}).click();
    const copyProject=makeCodeProjectFile({'main.ts':IMAGE_COPY_SOURCE,
        'pxt.json':JSON.stringify({name:'Image copying',dependencies:{device:'*'},files:['main.ts']})},
    {target:'arcade',name:'Image copying'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name:'image-copyfrom.mkcd',mimeType:'application/json',buffer:Buffer.from(copyProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*image-copyfrom/);
    assert.doesNotMatch(await editor.evaluate(element=>element.cmTile.root.view.state.doc.toString()),/# unsupported/i);
    await applyArtworkCode();await page.getByRole('tab',{name:'Blocks',exact:true}).click();await flag.click();
    await waitMultifile({copyReady:true,copyPhase:0});await waitScrollPixels([2,2,2,2,2,2]);
    await page.getByTestId('bw-arcade-a').click();await waitMultifile({copyPhase:1});await waitScrollPixels([0,7,0,7,0,7]);
    await page.getByTestId('bw-arcade-b').click();await waitMultifile({copyPhase:2});await waitScrollPixels([0,7,0,7,0,7]);
    await page.waitForFunction(()=>{
        const runtime=window.__brickwrightStore.getState().scratchGui.vm.runtime;
        const actor=Object.values(runtime.bwArcadeDeviceState.sprites)[0];runtime.renderer.draw();
        const canvas=runtime.renderer.canvas,copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;
        const context=copy.getContext('2d');context.drawImage(canvas,0,0);
        const x=Math.floor(actor.x-actor.width/2)+1,y=Math.floor(actor.y-actor.height/2);
        const rgba=context.getImageData(Math.floor((x+.5)*canvas.width/160),Math.floor((y+.5)*canvas.height/120),1,1).data;
        return rgba[0]===120 && rgba[1]===220 && rgba[2]===82;
    });
    await page.waitForFunction(()=>{
        const state=window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState;
        const actor=Object.values(state.sprites)[0],frame=state.sceneFrame;
        if(!actor || !frame)return false;
        const left=Math.floor(actor.x-actor.width/2),top=Math.floor(actor.y-actor.height/2);
        return frame.pixels[top*160+left]===0 && frame.pixels[top*160+left+1]===7 &&
            frame.coverage.includes('sprites') && frame.remaining.includes('hud');
    });
    report.imageCopy={nativeFileImport:true,codeToBlocks:true,controllerCopy:true,mismatchNoOp:true,indexedSceneFrame:true,
        copiedPixels:[0,7,0,7,0,7],renderedPixelRgb:[120,220,82]};
    await page.screenshot({path:out.replace(/\.json$/,'')+'-image-copyfrom.png'});
    await stop.click();await page.getByRole('tab',{name:'Code',exact:true}).click();
    const buttonsProject = makeCodeProjectFile({'main.ts': MULTIPLAYER_BUTTONS_SOURCE,
        'pxt.json': JSON.stringify({name: 'Multiplayer buttons', dependencies: {device: '*', multiplayer: '*'}, files: ['main.ts']})},
    {target: 'arcade', name: 'Multiplayer buttons'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name: 'multiplayer-buttons.mkcd', mimeType: 'application/json', buffer: Buffer.from(buttonsProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*multiplayer-buttons/);
    assert.doesNotMatch(await editor.evaluate(element => element.cmTile.root.view.state.doc.toString()), /# unsupported/i);
    await applyArtworkCode();
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await flag.click();await waitMultifile({pressed: 0, released: 0, quick: 0});
    await playerSelect.selectOption('2');
    await page.getByTestId('bw-arcade-a').hover();await page.mouse.down();
    await waitMultifile({pressed: 4, observed: 2, identity: true, held: true});
    await page.mouse.up();await waitMultifile({released: 2});
    await playerSelect.selectOption('1');await page.getByTestId('bw-arcade-a').click();
    await waitMultifile({legacy: 1, pressed: 4, released: 3});
    await playerSelect.selectOption('4');await page.getByTestId('bw-arcade-b').click();
    await waitMultifile({quick: 44});
    const buttonsSprites=await movementState();assert.equal(buttonsSprites[0].x,45);
    report.multiplayerButtons = {nativeFileImport: true, codeToBlocks: true, playerTwoIdentity: true,
        capturedWeight: 4, pressedQuery: true, playerOneOverride: true, releaseNumberSum: 3,
        playerFourTapBothEdges: 44, spriteX: 45};
    await page.screenshot({path: out.replace(/\.json$/, '') + '-multiplayer-buttons.png'});
    await playerSelect.selectOption('1');
    await stop.click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const stateProject = makeCodeProjectFile({'main.ts': MULTIPLAYER_STATE_SOURCE,
        'pxt.json': JSON.stringify({name: 'Multiplayer state', dependencies: {device: '*', multiplayer: '*'}, files: ['main.ts']})},
    {target: 'arcade', name: 'Multiplayer state'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name: 'multiplayer-state.mkcd', mimeType: 'application/json', buffer: Buffer.from(stateProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*multiplayer-state/);
    assert.doesNotMatch(await editor.evaluate(element => element.cmTile.root.view.state.doc.toString()), /# unsupported/i);
    await applyArtworkCode();await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await flag.click();await waitMultifile({key: 2, otherKey: 3, custom: 7.75, observedScore: 12, sharedScore: 15,
        sharedLife: 8, allocated: 4, next: 5, activeScore: 41, restoredScore: 15});
    await playerSelect.selectOption('2');await page.getByTestId('bw-arcade-a').click();
    await waitMultifile({custom: 9.75, sharedScore: 16});
    const stateSprites=await movementState();assert.equal(stateSprites[0].x,49.75);
    report.multiplayerState = {nativeFileImport: true, codeToBlocks: true, customKeys: [2,3],
        allocatedKeys: [4,5], initialCustom: 7.75, controllerCustom: 9.75,
        sharedScore: 16, sharedLife: 8, childSceneScore: 41, restoredScore: 15, spriteX: 49.75};
    await page.screenshot({path: out.replace(/\.json$/, '') + '-multiplayer-state.png'});
    await playerSelect.selectOption('1');
    await stop.click();await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const legacyProject=makeCodeProjectFile({'main.ts':LEGACY_TILEMAP_SOURCE,
        'pxt.json':JSON.stringify({name:'Legacy tilemap',dependencies:{device:'*','color-coded-tilemap':'*'},files:['main.ts']})},
    {target:'arcade',name:'Legacy tilemap'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name:'legacy-tilemap.mkcd',mimeType:'application/json',buffer:Buffer.from(legacyProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*legacy-tilemap/);
    assert.doesNotMatch(await editor.evaluate(element=>element.cmTile.root.view.state.doc.toString()), /# unsupported/i);
    await applyArtworkCode();await page.getByRole('tab',{name:'Blocks',exact:true}).click();await flag.click();
    await waitMultifile({initialIndex:2,aliasIndex:1,replacementCenter:12,childUndefined:true,restoredWall:true,restoredIndex:2});
    const legacyPixels=()=>page.evaluate(()=>{
        const map=window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.tilemap;
        return {tileSize:map.tileSize,exact:map.image?.pixels[0],padded:map.image?.pixels[4]};
    });
    await page.waitForFunction(()=>window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.tilemap?.image?.pixels[0]===7);
    assert.deepEqual(await legacyPixels(),{tileSize:4,exact:7,padded:5});
    await page.getByTestId('bw-arcade-a').click();
    await page.waitForFunction(()=>window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.tilemap?.image?.pixels[0]===8);
    assert.deepEqual(await legacyPixels(),{tileSize:4,exact:8,padded:5});
    await page.waitForFunction(()=>{
        const frame=window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.sceneFrame;
        return frame?.pixels[0]===8 && frame.coverage.includes('tilemap') && !frame.remaining.includes('tilemap');
    });
    const legacySprites=await movementState();assert.equal(legacySprites[0].x,3);
    report.legacyTilemap={nativeFileImport:true,codeToBlocks:true,liveMapAlias:true,sceneRestoration:true,
        tileSize:4,initialExactPixel:7,controllerExactPixel:8,indexedFramePixel:8,paddedCachedPixel:5,spriteX:3};
    await page.screenshot({path:out.replace(/\.json$/,'')+'-legacy-tilemap.png'});
    await stop.click();await page.getByRole('tab',{name:'Code',exact:true}).click();
    const legacyValuesProject=makeCodeProjectFile({'main.ts':LEGACY_TILE_VALUES_SOURCE,
        'pxt.json':JSON.stringify({name:'Legacy Tile values',dependencies:{device:'*','color-coded-tilemap':'*'},files:['main.ts']})},
    {target:'arcade',name:'Legacy Tile values'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name:'legacy-tile-values.mkcd',mimeType:'application/json',buffer:Buffer.from(legacyValuesProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*legacy-tile-values/);
    assert.doesNotMatch(await editor.evaluate(element=>element.cmTile.root.view.state.doc.toString()), /# unsupported/i);
    await applyArtworkCode();await page.getByRole('tab',{name:'Blocks',exact:true}).click();await flag.click();
    await waitMultifile({count:4,fourthX:20,fourthY:4,fresh:true,freshElement:true,childPixel:6,
        originalRetainedIndex:4,restoredIndex:4,rescaledX:10,disabledX:20,placementBefore:10});
    await page.getByTestId('bw-arcade-a').click();
    await page.waitForFunction(()=>window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.tilemap?.indices[2]===9);
    const legacyValueSprites=await movementState();assert.equal(legacyValueSprites[0].x,11);
    report.legacyTileValues={nativeFileImport:true,codeToBlocks:true,columnFirstList:true,freshIdentity:true,
        retainedMapAcrossScenes:true,crossScaleMutation:6,controllerIndex:9,spriteX:11};
    await page.screenshot({path:out.replace(/\.json$/,'')+'-legacy-tile-values.png'});
    await stop.click();await page.getByRole('tab',{name:'Code',exact:true}).click();
    const collisionProject=makeCodeProjectFile({'main.ts':LEGACY_TILE_COLLISIONS_SOURCE,
        'pxt.json':JSON.stringify({name:'Legacy tile collisions',dependencies:{device:'*','color-coded-tilemap':'*'},files:['main.ts']})},
    {target:'arcade',name:'Legacy tile collisions'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name:'legacy-tile-collisions.mkcd',mimeType:'application/json',buffer:Buffer.from(collisionProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*legacy-tile-collisions/);
    assert.doesNotMatch(await editor.evaluate(element=>element.cmTile.root.view.state.doc.toString()),/# unsupported/i);
    await applyArtworkCode();await page.getByRole('tab',{name:'Blocks',exact:true}).click();await flag.click();
    await waitMultifile({count:12,hitDuring:2,hitAfterEdit:2,childHits:1,parentBeforeController:0,returned:true});
    await page.getByTestId('bw-arcade-a').click();await waitMultifile({count:25,parentSceneHits:1});
    const collisionValues=await page.evaluate(()=>Object.fromEntries(window.__brickwrightStore.getState().scratchGui.vm.runtime.targets.flatMap(t=>Object.values(t.variables)).map(v=>[v.name.replace(/^Game_/,''),v.value])));
    assert.equal(collisionValues.order,'ABCABC');assert.equal(collisionValues.firstFilter,'ABF');assert.equal(collisionValues.secondFilter,'ABFABLF');
    report.legacyTileCollisions={nativeFileImport:true,codeToBlocks:true,order:collisionValues.order,
        count:collisionValues.count,hitIndex:collisionValues.hitDuring,afterMapEdit:collisionValues.hitAfterEdit,
        parentSceneHits:collisionValues.parentSceneHits,kindMutationOrder:collisionValues.secondFilter};
    await page.screenshot({path:out.replace(/\.json$/,'')+'-legacy-tile-collisions.png'});
    // Palette changes must reach existing and newly created indexed template
    // clones through authored code and the actual controller pane.
    await stop.click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const templatePaletteHex = '000000123456' + ARCADE_PALETTE.slice(2).map(color => color.slice(1)).join('');
    const templatePaletteSource = `let hero=sprites.create(img\`1 1 1\n1 1 1\n1 1 1\`,SpriteKind.Player)
controller.A.onEvent(ControllerButtonEvent.Pressed,function(){image.setPalette(hex\`${templatePaletteHex}\`)})
controller.B.onEvent(ControllerButtonEvent.Pressed,function(){sprites.create(img\`1 1 1\n1 1 1\n1 1 1\`,SpriteKind.Player)})
let paletteReady=true`;
    const templatePaletteImport = arcadeToPseudocode(templatePaletteSource);
    assert.deepEqual(templatePaletteImport.unsupported, []);
    const templatePaletteProject = makeCodeProjectFile({'main.ts': templatePaletteSource,
        'pxt.json': JSON.stringify({name: 'Template palette', dependencies: {device: '*'}, files: ['main.ts']})},
    {target: 'arcade', name: 'Template palette'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
        name: 'template-palette.mkcd', mimeType: 'application/json', buffer: Buffer.from(templatePaletteProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*template-palette/);
    const oldPaletteStage = await page.evaluate(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage().id);
    await page.getByRole('button', {name: '⇦ To blocks', exact: true}).click();
    await page.waitForFunction(id => window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage()?.id && window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage().id !== id, oldPaletteStage);
    await waitForBlocksLoaded(page);
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    await flag.click();
    await page.waitForFunction(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.targets
        .flatMap(target => Object.values(target.variables)).some(variable => variable.name.replace(/^(?:Game_)+/, '') === 'paletteReady' && variable.value === true));
    await page.getByTestId('bw-arcade-a').click();
    await page.waitForFunction(() => {
        const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
        runtime.renderer.draw();const canvas = runtime.renderer.canvas, copy = document.createElement('canvas');
        copy.width = canvas.width;copy.height = canvas.height;const ctx = copy.getContext('2d');ctx.drawImage(canvas, 0, 0);
        const rgba = ctx.getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1).data;
        return rgba[0] === 18 && rgba[1] === 52 && rgba[2] === 86;
    });
    await page.getByTestId('bw-arcade-b').click();
    await page.waitForFunction(() => {
        const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
        const sprites = Object.values(runtime.bwArcadeDeviceState.sprites);
        return sprites.length === 2 && sprites.every(sprite => sprite.image?.pixels.length === 9 &&
            Array.from(sprite.image.pixels).every(color => color === 1));
    });
    report.templatePalette = {nativeFileImport:true,controllerRecolorsExisting:true,controllerCreatesUnderActivePalette:true,
        liveSprites:2,visibleCenterRgb:[18,52,86],freshHostedQualificationRequired:true};
    await page.screenshot({path:out.replace(/\.json$/, '')+'-template-palette.png'});
    // The actual dialog UI suspends the authored caller and returns a boolean.
    await stop.click();await page.getByRole('tab', {name:'Code',exact:true}).click();
    const questionSource = 'let chosen=game.ask("Play?","Choose yes or no")\nlet branch=0\nif(chosen){branch=1}else{branch=2}\nlet questionReady=true';
    assert.deepEqual(arcadeToPseudocode(questionSource).unsupported, []);
    const questionProject = makeCodeProjectFile({'main.ts':questionSource,'pxt.json':JSON.stringify({name:'Boolean question',dependencies:{device:'*'},files:['main.ts']})},
        {target:'arcade',name:'Boolean question'});
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({name:'boolean-question.mkcd',mimeType:'application/json',buffer:Buffer.from(questionProject)});
    await waitForArcadeImport(page, /Imported the Arcade game.*boolean-question/);
    const oldQuestionStage = await page.evaluate(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage().id);
    await page.getByRole('button',{name:'⇦ To blocks',exact:true}).click();
    await page.waitForFunction(id => window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage()?.id && window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage().id !== id, oldQuestionStage);
    await waitForBlocksLoaded(page);
    await page.getByRole('tab',{name:'Blocks',exact:true}).click();
    for (const [choice,branch] of [['yes',1],['no',2]]) {
        await flag.click();const button = page.getByTestId(`bw-arcade-question-${choice}`);await button.waitFor({state:'visible'});
        await button.click();
        await page.waitForFunction(expected => window.__brickwrightStore.getState().scratchGui.vm.runtime.targets
            .flatMap(target => Object.values(target.variables)).some(variable => variable.name.replace(/^(?:Game_)+/,'')==='branch' && variable.value===expected), branch);
        assert.equal(await page.locator('[data-testid="bw-arcade-question-yes"]').count(), 0);
        await stop.click();
    }
    report.booleanQuestion = {nativeFileImport:true,visibleYesNo:true,yesBranch:1,noBranch:2,restart:true};
    assert.deepEqual(report.errors, []);
    assert.deepEqual(report.consoleErrors.filter(message =>
        /Workspace Update Error|Extension ["']arcade["'] did not load|Built-in extension arcade failed/.test(message)),
    [], 'Blocks workspace and Arcade loader report no failures');
    report.status = 'passed';
} catch (error) {
    report.status = 'failed';
    report.failure = error.stack || String(error);
    if (page) {
        report.failureUrl = page.url();
        report.failureRuntime = await page.evaluate(() => {
            const runtime = window.__brickwrightStore?.getState()?.scratchGui?.vm?.runtime;
            return {variables: runtime?.targets.flatMap(t => Object.values(t.variables))
                .map(v => ({name: v.name, value: v.value})),
                sprites: Object.entries(runtime?.bwArcadeDeviceState?.sprites || {})
                    .map(([id, s]) => ({id, data: s.data, rotation: s.rotation, width: s.width, height: s.height})),
                observation: window.__bwRotationObservation, device: runtime?.bwDeviceId,
                loadedExtensions: Array.from(window.__brickwrightStore?.getState()?.scratchGui?.vm?.extensionManager?._loadedExtensions?.keys() || []),
                pendingExtensions: Array.from(window.__brickwrightStore?.getState()?.scratchGui?.vm?.extensionManager?._pendingBuiltinLoads?.keys() || []),
                stepping: Boolean(runtime?._steppingInterval), vmStatus: window.__brickwrightStore?.getState()?.scratchGui?.vmStatus,
                threads: runtime?.threads.map(t => ({status: t.status, stack: t.stack})),
                primitives: ['arcade_createImage', 'arcade_setSpriteProperty', 'arcade_createImageSprite']
                    .map(op => [op, typeof runtime?._primitives?.[op]]),
                targets: runtime?.targets.map(t => ({name: t.getName(), isOriginal: t.isOriginal,
                    hats: Object.values(t.blocks._blocks).filter(b => b.topLevel)
                        .map(b => ({id:b.id, opcode:b.opcode, next:b.next}))}))};
        }).catch(error => ({error: String(error)}));
        report.failureText = (await page.locator('body').innerText().catch(() => '')).slice(-12000);
        await page.screenshot({path: out.replace(/\.json$/, '') + '-failure.png'}).catch(() => {});
    }
    throw error;
} finally {
    await fs.writeFile(out, `${JSON.stringify(report, null, 2)}\n`);
    await browser.close();
    console.log(JSON.stringify({status: report.status, samples: report.samples.length, report: path.basename(out)}));
}
