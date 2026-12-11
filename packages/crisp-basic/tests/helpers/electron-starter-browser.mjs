// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';

// Listen to the real master gain without replacing the Web Audio player.
export function monitorAudio() {
    const connect = AudioNode.prototype.connect;
    window.meters = [];
    AudioNode.prototype.connect = function (destination, ...args) {
        if (destination === this.context.destination) {
            const analyser = this.context.createAnalyser();
            analyser.fftSize = 8192;
            connect.call(this, analyser);
            window.meters.push(analyser);
        }
        return connect.call(this, destination, ...args);
    };
    window.peak = () => {
        const meter = window.meters.at(-1);
        if (!meter) return 0;
        const samples = new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(samples);
        return samples.reduce((peak, s) => Math.max(peak, Math.abs(s)), 0);
    };
}

export async function playStarter(page, url) {
    await page.addInitScript(monitorAudio);
    await page.goto(url);
    page.setDefaultTimeout(8000);
    const choose = async id => {
        await page.evaluate(() => { window.meters.length = 0; });
        await page.selectOption('#activity', id);
        await page.click('#start');
        await page.waitForFunction(() => {
            const ctx = document.querySelector('canvas').getContext('2d');
            const pixels = new Uint32Array(ctx.getImageData(0, 0, 640, 512).data.buffer);
            return pixels.some(p => p !== pixels[0]);
        });
    };
    const finish = async (id, status) => {
        await page.waitForFunction(() => !document.querySelector('#start').disabled);
        assert.equal(await page.textContent('#status'), status, id);
        assert.equal(await page.textContent('#warning'), '', id);
    };
    // The served player fetches the manifest and menu after module startup.
    await page.waitForSelector('#activity:enabled');
    const ids = await page.locator('#activity option').evaluateAll(options => options.map(o => o.value));
    assert.equal(new Set(ids).size, 18);
    await page.selectOption('#activity', ids[0]);
    await page.click('#prev');
    assert.equal(await page.inputValue('#activity'), ids.at(-1));
    await page.click('#next');
    assert.equal(await page.inputValue('#activity'), ids[0]);
    for (const de of [false, true]) {
        if (de) await page.click('#language');
        for (const id of ids) {
            await choose(id);
            const listing = await page.inputValue('#listing');
            assert.match(listing, de ? /^lang%=1$/m : /^lang%=0$/m, id);
            assert.match(listing, /^DEF FNtr\$\(en\$,de\$\)$/m, id);
            const press = key => page.keyboard.press(key);
            if (id === 'piano') {
                if (de) assert.match(await page.inputValue('#listing'), /Rücktaste löscht/);
                // First white key. A real pointer gesture must start the audio.
                const box = await page.locator('canvas').boundingBox();
                await page.mouse.click(box.x + box.width * 0.15, box.y + box.height * 0.85);
                await page.waitForFunction(() => window.peak() > 0.005);
                await press('Tab');
                await page.locator('#pad').getByText('V', {exact: true}).click();
                await press('Space');
                await press('Enter');
                await page.waitForFunction(() => window.meters.length > 0 && window.peak() === 0);
            } else if (id === 'bugzap') {
                await press('Space');
                await press('Space');
                await page.waitForFunction(() => window.peak() > 0.005);
            } else if (id === 'gomoku') {
                await press('t'); await press('v'); await press('h'); await press('Space');
                await page.waitForFunction(() => window.peak() > 0.005);
            } else if (id === 'marslander') {
                await press('s'); await press('v');
            } else if (id === 'sketch') {
                await press('f');
                await press('ArrowRight');
                await page.waitForFunction(() => {
                    const context = document.querySelector('canvas').getContext('2d');
                    const sample = x => context.getImageData(x, 271, 1, 2).data;
                    return sample(300)[0] === 255 && sample(300)[4] === 0 && sample(20)[0] === 0;
                });
                // Undo the span, restore line mode and try the drawing lesson.
                // The interpreter streams VDU bytes, so the canvas must check
                // blank seeds and flood four independent regions itself.
                for (const k of [...'ufrrr++6tkkk', 'Enter', ...'8nn5g', 'Enter']) await press(k);
                const panes = painted => {
                    const ctx = document.querySelector('canvas').getContext('2d');
                    const rgb = (x,y) => ctx.getImageData(x,y,1,1).data.slice(0,3).join(',');
                    return rgb(320,256) === '78,222,218' && rgb(160,160) === '0,0,0' &&
                        [[300,251],[340,251],[300,291],[340,291]].every(([x,y]) =>
                            rgb(x,y) === (painted ? '238,132,229' : '0,0,0'));
                };
                await page.waitForFunction(panes, true);
                await press('u');
                await page.waitForFunction(panes, false);
                await press('y');
                await page.waitForFunction(panes, true);
            } else if (id === 'solver') {
                await press('9');
                await press('Enter');
                await page.click('#type');
                await page.fill('#entry', 'LAB');
                await press('Enter');
                await press('Space');
                await press('Enter');
            } else if (id === 'turtle') {
                for (const command of ['TO BOX REPEAT 4 [F N; R 90]', 'DO BOX 120']) {
                    await page.locator('#prompts').getByText(command, {exact: true}).click();
                    assert.equal(await page.inputValue('#entry'), command);
                    await press('Enter');
                }
                await page.waitForFunction(() => {
                    const ctx = document.querySelector('canvas').getContext('2d');
                    return [[350,223],[350,283],[320,253],[380,253]].every(([x,y]) =>
                        ctx.getImageData(x,y,1,1).data[1] === 215);
                });
            }
            if (id === 'clock' || id === 'biorhythms') {
                await page.fill('#entry', 'Q');
                await press('Enter');
            } else {
                await press('q');
                if (id === 'turtle' || id === 'greeter') await press('Enter');
            }
            await finish(id, de ? 'Fertig' : 'Finished');
        }
    }
    assert.match(await page.textContent('#progress'), /18 besucht/);
    await choose('island');
    await page.click('#stop');
    await finish('island', 'Gestoppt');

    // Edits are held per language, executed by the worker and reversible.
    const german = await page.inputValue('#listing');
    await page.click('#editor summary');
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
    const {readFile} = await import('node:fs/promises');
    assert.equal(download.suggestedFilename(), 'de-island.bas');
    assert.equal(await readFile(await download.path(), 'utf8'), german);
    const program = 'MODE 1\nCOLOUR 0,12,34,56\nCLS\nPRINT "Grüße"\nEND\n';
    await page.fill('#listing', program);
    await page.click('#language');
    await page.waitForFunction(() => document.querySelector('#start').disabled === false);
    assert.equal(await page.inputValue('#listing'), german.replace(/^lang%=1$/m, 'lang%=0'));
    await page.click('#language');
    await page.waitForFunction(() => document.querySelector('#start').disabled === false);
    assert.equal(await page.inputValue('#listing'), program);
    await page.click('#test');
    await finish('edited island', 'Fertig');
    assert.deepEqual(await page.evaluate(() => Array.from(document.querySelector('canvas')
        .getContext('2d').getImageData(100, 100, 1, 1).data)), [12,34,56,255]);
    await page.fill('#listing', 'PRINT 1\nERROR 42,"Testing editor"\n');
    await page.click('#test');
    await page.waitForFunction(() => !document.querySelector('#start').disabled);
    assert.match(await page.textContent('#status'), /Testing editor/);
    assert.equal(await page.locator('#listing').evaluate(el => el.value.slice(el.selectionStart, el.selectionEnd)),
        'ERROR 42,"Testing editor"');
    page.once('dialog', dialog => dialog.accept());
    await page.click('#restore');
    assert.equal(await page.inputValue('#listing'), german);
}

// Real file downloads, local imports and keyboard control over worker handoffs.
export async function workshops(page, url) {
    const {readFile} = await import('node:fs/promises');
    await page.goto(url);
    page.setDefaultTimeout(10000);
    const press = async (...keys) => { for (const name of keys) await page.keyboard.press(name); };
    const end = async () => {
        await page.click('#stop');
        await page.waitForSelector('#start:enabled');
    };
    const saved = async () => {
        const [file] = await Promise.all([page.waitForEvent('download'), page.click('#saveWork')]);
        const buffer = await readFile(await file.path());
        return {buffer, name:file.suggestedFilename(), mimeType:'application/json'};
    };
    const restore = async project => {
        await page.setInputFiles('#projectFile', project);
        await page.waitForSelector('#saveWork:visible');
    };
    const stopAt = async id => {
        await page.waitForFunction(id => document.querySelector('#trip').textContent.startsWith(id) &&
            document.activeElement === document.querySelector('canvas'), id);
        assert.equal(await page.textContent('#warning'), '');
    };
    await page.selectOption('#slot', '2');
    await page.click('#tape');
    await stopAt('INTRO');
    assert.match(await page.textContent('#trip'),/Learner 2/);
    assert.equal(await page.isDisabled('#slot'), true);
    await press('t');
    await page.fill('#entry','12:34:45');
    await press('Enter','Space','n','n','Space');
    await stopAt('PIANO');
    await press('c','v','4','b','Space','+');
    const song = await saved();
    assert.equal(song.name, 'piano.json');
    const data = JSON.parse(song.buffer);
    assert.deepEqual(data.items, [[0,4,1],[2,4,1],[4,4,2],[-1,4,2]]);
    assert.equal(data.tempo, 160);
    assert.equal(data.wide, 1);
    await press('q');
    await stopAt('INTRO');
    await press('l');
    await page.waitForFunction(() => document.documentElement.lang === 'de' &&
        document.activeElement === document.querySelector('canvas'));
    await press('n','n','Space');
    await stopAt('CLOCK');
    await press('l','0','9','1','5','Enter','l','q');
    await stopAt('INTRO');
    assert.match(await page.textContent('#trip'), /2 besucht/);
    await end();
    await page.selectOption('#activity','piano');
    await page.waitForSelector('#openWork:visible');
    await restore(song);
    await press('1','ArrowRight','m');
    const changed = JSON.parse((await saved()).buffer);
    assert.deepEqual(changed.items, [[0,4,1],[7,4,1],[4,4,2],[-1,4,2]]);
    await end();
    await page.selectOption('#activity','sketch');
    await page.waitForSelector('#openWork:visible');
    await page.setInputFiles('#projectFile', song);
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('SKETCH-Datei'));
    assert.equal(await page.isEnabled('#start'), true);
    await page.click('#play');
    await press(...'rrr++6tkkk','Enter',...'8nn5g','Enter');
    const picture = await saved();
    assert.equal(picture.name, 'sketch.json');
    assert.equal(JSON.parse(picture.buffer).items.length, 2);
    await end();
    await page.click('#language');
    await page.waitForSelector('#openWork:visible');
    await restore(picture);
    await page.waitForFunction(() => {
        const ctx = document.querySelector('canvas').getContext('2d');
        return ctx.getImageData(345,245,1,1).data[0] === 238;
    });
    const [png] = await Promise.all([page.waitForEvent('download'), page.click('#photo')]);
    assert.equal(png.suggestedFilename(), 'en-sketch.png');
    const bytes = await readFile(await png.path());
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [640,512]);
    await press('u');
    const undone = JSON.parse((await saved()).buffer);
    assert.deepEqual(undone.items, JSON.parse(picture.buffer).items.slice(0,1));
    // Pick blue from the BASIC palette. Draw a box and fill it with a tap.
    await press('c');
    await page.locator('canvas').scrollIntoViewIfNeeded();
    const box = await page.locator('canvas').boundingBox();
    const point = (x,y) => [box.x + box.width * x / 1280, box.y + box.height * (1-y/1024)];
    await page.mouse.click(...point(650,112));
    await press('b');
    await page.mouse.move(...point(300,700));
    await page.mouse.down();
    await page.mouse.move(...point(900,250), {steps:5});
    await page.mouse.up();
    await press('2','g');
    await page.mouse.click(...point(620,490));
    const drawn = JSON.parse((await saved()).buffer);
    assert.deepEqual(drawn.items.map(row => row.slice(4,6)), [[4,2],[2,7]]);
    assert.ok(drawn.items[0].slice(0,4).every((v,i) => Math.abs(v-[300,700,900,250][i]) <= 4));
    await page.waitForFunction(() => {
        const ctx = document.querySelector('canvas').getContext('2d');
        return ctx.getImageData(250,240,1,1).data[1] === 222 && ctx.getImageData(90,240,1,1).data[1] === 0;
    });
    await press('u');
    await page.mouse.move(...point(400,350));
    await page.mouse.down();
    await page.mouse.move(...point(600,400));
    await page.mouse.up();
    const line = JSON.parse((await saved()).buffer);
    assert.deepEqual(line.items.map(row => row.slice(4,6)), [[4,2],[2,0]]);
    await end();
    await page.click('#book');
    await stopAt('INTRO');
    await press('Space','n','n','Space');
    await stopAt('TURTLE');
    await page.locator('#prompts button').first().click();
    assert.equal(await page.inputValue('#entry'), 'F 3; R 90; F 5');
    await press('Enter','q','Enter');
    await stopAt('INTRO');
    await end();
}
