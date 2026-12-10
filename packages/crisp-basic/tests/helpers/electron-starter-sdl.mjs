// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareSource} from '../../src/source.mjs';
import {hostSDLTarget, sdlNativeTarget} from '../../scripts/sdl-native-targets.mjs';
import {definitions, suiteRoot} from './electron-starter.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const target = sdlNativeTarget(process.env.CRISP_BASIC_TEST_NATIVE_TARGET || hostSDLTarget());
const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', target.name, 'runtime'));
const runner = process.env.CRISP_BASIC_TEST_NATIVE_RUNNER ? JSON.parse(process.env.CRISP_BASIC_TEST_NATIVE_RUNNER) : undefined;

export async function runSDL(t, name, body, {keys = '', capture = false, main = false, de = false, programPath,
    transformDefinitions, recordAudio = false, expectedOutput = /STARTER_OK/} = {}) {
    const directory = await mkdtemp(join(tmpdir(), 'crisp-starter-sdl-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const filename = programPath || fileURLToPath(new URL(`${name}.bas`, suiteRoot));
    const sourceFile = join(directory, 'prepared.bas');
    const captureFile = join(directory, 'frame.bmp');
    const audioFile = join(directory, 'audio.raw');
    const keyInput = [...keys].map(ch => `SYS "putkey",${ch.charCodeAt(0)}`).join('\n');
    const epilogue = `${capture ? `OSCLI "SCREENSAVE ${captureFile}"\n` : ''}PRINT "STARTER_OK"\nEND\n`;
    const language = 'lang%=' + (de ? 1 : 0);
    let source;
    if (main) {
        const original = await readFile(new URL(`${name}.bas`, suiteRoot), 'utf8');
        const entry = /^lang%=0\r?\nPROCmain\r?\nEND$/m;
        assert.match(original, entry);
        source = original.replace(entry, `${language}\n${keyInput}\nPROCmain\n${epilogue}`);
    } else {
        const procedures = await definitions(name);
        source = `${language}\n${keyInput}\n${body}\n${epilogue}${transformDefinitions ? transformDefinitions(procedures) : procedures}`;
    }
    await writeFile(sourceFile, prepareSource(source, {filename}).numberedSource, 'latin1');
    const runtime = join(pack, target.runtime);
    const result = spawnSync(runner?.executable || runtime,
        runner ? [...(runner.args || []), runtime, filename] : [filename], {
            cwd: directory, timeout: 20000, maxBuffer: 8 << 20,
            env: {...process.env,
                ...(target.platform === 'linux' ? {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'offscreen'} : {}),
                SDL_RENDER_DRIVER: process.env.SDL_RENDER_DRIVER || 'software',
                SDL_AUDIODRIVER: recordAudio ? 'disk' : (process.env.SDL_AUDIODRIVER || 'dummy'),
                ...(recordAudio ? {SDL_DISKAUDIOFILE: audioFile, SDL_DISKAUDIODELAY: '10'} : {}),
                LD_LIBRARY_PATH: pack, CRISP_BASIC_VDU_STDOUT: '1',
                CRISP_BASIC_SOURCE: sourceFile, CRISP_BASIC_PROGRAM_PATH: filename,
                CRISP_BASIC_CWD: directory, CRISP_BASIC_BATCH: '1'}
        });
    assert.ifError(result.error);
    const text = result.stdout.toString('latin1');
    assert.equal(result.status, 0, `${name}: ${result.stderr.toString()} ${JSON.stringify(text.slice(-1000))}`);
    // CHAIN replaces the wrapper, including its completion marker. Those
    // journeys must instead prove that the loaded program produced its output.
    assert.match(text, expectedOutput, `${name}: missing expected output from its real BASIC procedures`);
    return {text, frame: capture ? await readFile(captureFile) : null,
        audio: recordAudio ? await readFile(audioFile) : null};
}
