// SPDX-License-Identifier: BSD-3-Clause
// Independently compile the hash-locked x64 BBCSDL mixer. The provider under
// test is never read here. This helper also supplies PCM for actual SDL runs.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const digest = value => createHash('sha256').update(value).digest('hex');

export function audioCommand(command, args, options = {}) {
    const result = spawnSync(command, args, {cwd: root, encoding: 'utf8',
        timeout: 60000, maxBuffer: 8 << 20, ...options});
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr?.toString());
    assert.equal(result.status, 0, `${command}: ${result.stderr?.toString() || result.stdout?.toString()}`);
    return result.stdout;
}

function between(source, begin, end) {
    const start = source.indexOf(begin);
    assert.ok(start >= 0 && source.indexOf(begin, start + begin.length) < 0, `one pinned ${begin} marker`);
    const finish = source.indexOf(end, start + begin.length);
    assert.ok(finish > start, `pinned ${end} closing marker`);
    return source.slice(start + begin.length, finish);
}

export function buildPinnedAudioReference(directory, {sanitized = false} = {}) {
    assert.equal(process.platform, 'linux'); assert.equal(process.arch, 'x64');
    const lock = JSON.parse(readFileSync(join(root, 'sdl/upstream.lock.json'), 'utf8')).bbcSDL;
    const upstream = resolve(process.env.CRISP_BASIC_UPSTREAM || join(root, '.build/BBCSDL'));
    const inputs = [];
    const pinned = path => {
        const entry = lock.files.find(file => file.path === path);
        assert.ok(entry, `locked source identity for ${path}`);
        const bytes = existsSync(join(upstream, '.git')) ?
            audioCommand('git', ['-C', upstream, 'show', `${lock.commit}:${path}`], {encoding: null}) :
            readFileSync(join(upstream, path));
        assert.equal(digest(bytes), entry.sha256, `raw pinned ${path} bytes`);
        inputs.push({path, sha256: digest(bytes)});
        return bytes.toString('utf8');
    };
    const mos = pinned('src/bbcmos.c'), sdl = pinned('src/bbcsdl.c');
    const header = pinned('include/bbcsdl.h'), data = pinned('src/bbdata_x86_64.nas');
    const license = pinned('licence.txt');
    // The reference uses precisely the interpreter's zero-initialized state.
    for (const name of ['sndqw', 'sndqr', 'eenvel', 'escale', 'epsect', 'easect', 'epitch', 'ecount', 'voices'])
        assert.match(data, new RegExp(`^${name}:\\s*times 4 db 0`, 'm'));
    const defines = ['BIT0', 'BIT1', 'BIT7', 'SOUNDQE', 'SOUNDQL', 'AUDIOLEN', 'MAX_TEMPO', 'WM_APP', 'WMU_WAVEOPEN', 'WMU_WAVECLOSE']
        .map(name => {
            const match = new RegExp(`^#define\\s+${name}\\s+[^\\n]+`, 'm').exec(header);
            assert.ok(match, `pinned ${name} value`); return match[0];
        }).join('\n');
    const tables = between(mos, 'static unsigned short noises[8] = {', '\n// Sound waveform harmonics:');
    const harmonics = between(mos, 'static float harms[8][9] = {', '}} ;');
    const initialization = 'table = waves ;' + between(mos, '\ttable = waves ;', '\n\tmemset (keystr, 0, 256) ;');
    const tempo = /tempo = (0x[0-9A-Fa-f]+) ;\s*\/\/ Default SOUND tempo/.exec(mos);
    assert.ok(tempo); assert.equal(Number(tempo[1]), 0x45);
    let functions = 'void envel (signed char *env)\n{' +
        between(mos, 'void envel (signed char *env)\n{', '\n// Get a file context from a channel number:');
    assert.equal(functions.split('static unsigned short noise ;').length, 2);
    functions = functions.replace('static unsigned short noise ;', '/* noise promoted to fixture-owned reference state */');
    let callback = 'static void UserAudioCallback(void* userdata, Uint8* stream, int len)\n{' +
        between(sdl, 'static void UserAudioCallback(void* userdata, Uint8* stream, int len)\n{', '\n}\n') + '\n}';
    assert.equal(callback.split('static Uint8 surplus[AUDIOLEN * MAX_TEMPO] ;').length, 2);
    assert.equal(callback.split('static int leftover ;').length, 2);
    callback = callback.replace('static Uint8 surplus[AUDIOLEN * MAX_TEMPO] ;', '/* surplus promoted for fixture reset */')
        .replace('static int leftover ;', '(void) userdata; /* leftover promoted for fixture reset */');
    const source = `/* Altered test extraction from BBCSDL ${lock.commit}.\n${license}\n*/
#include <assert.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <emmintrin.h>
typedef unsigned char Uint8;
${defines}
static unsigned char tempo, sndqr[4], sndqw[4], escale[4], epsect[4], easect[4], epitch[4], elevel[4], ecount[4], soundq[80], voices[4];
static signed char eenvel[4], envelope_storage[256], *envels = envelope_storage;
static unsigned int sacc[4];
static short smix[8] __attribute__((aligned(16)));
static short waveform_storage[65536], *waves = waveform_storage;
static unsigned short noise;
static Uint8 surplus[AUDIOLEN * MAX_TEMPO] __attribute__((aligned(16)));
static int leftover, hwo;
static void pushev(int operation, void *first, void *second) {
    (void)first; (void)second;
    assert(operation == WMU_WAVEOPEN || operation == WMU_WAVECLOSE);
    hwo = operation == WMU_WAVEOPEN;
}
static int waitev(void) { return 0; }
static void SDL_Delay(unsigned milliseconds) { (void)milliseconds; abort(); }
static void trap(void) { abort(); }
static unsigned short noises[8] = {${tables}
static float harms[8][9] = {${harmonics}}} ;
${functions}
${callback}

void reference_init(void) {
    memset(sndqr, 0, sizeof sndqr); memset(sndqw, 0, sizeof sndqw);
    memset(eenvel, 0, sizeof eenvel); memset(escale, 0, sizeof escale);
    memset(epsect, 0, sizeof epsect); memset(easect, 0, sizeof easect);
    memset(epitch, 0, sizeof epitch); memset(elevel, 0, sizeof elevel);
    memset(ecount, 0, sizeof ecount); memset(soundq, 0, sizeof soundq);
    memset(voices, 0, sizeof voices); memset(sacc, 0, sizeof sacc);
    memset(envelope_storage, 0, sizeof envelope_storage);
    noise = 0; leftover = 0; hwo = 0; tempo = ${tempo[1]};
    int i; short *table;
    ${initialization}
}
int reference_request(int operation, const int32_t *args) {
    if (operation == 7) {
        short channel = args[0];
        unsigned ch = channel & 3;
        if (!(channel & 0xE000) && !(channel & 0xF0) &&
                (sndqw[ch] + SOUNDQE) % SOUNDQL == sndqr[ch]) return -1;
        sound(channel, (signed char)args[1], (unsigned char)args[2], (unsigned char)args[3]);
    } else if (operation == 8) {
        signed char env[14]; for (unsigned i = 0; i < 14; ++i) env[i] = args[i];
        envel(env);
    } else { assert(operation == 9); quiet(); leftover = 0; }
    return 0;
}
void reference_render(unsigned char *pcm, size_t count) {
    assert(count <= 1048576);
    if (!hwo) { memset(pcm, 0, count); return; }
    /* Small pulls keep the legacy callback's typed writes in its aligned
     * surplus array, including when qualification splits a sample byte. */
    while (count) {
        int chunk = count > 4096 ? 4096 : (int)count;
        UserAudioCallback(NULL, pcm, chunk); pcm += chunk; count -= chunk;
    }
}
`;
    const filename = join(directory, 'audio-reference.c'), object = join(directory, 'audio-reference.o');
    writeFileSync(filename, source);
    const cc = process.env.CC || 'cc', commands = [];
    const args = ['-std=c99', '-O1', '-Wall', '-Wextra', '-UNDEBUG', '-Wno-incompatible-pointer-types',
        ...(sanitized ? ['-fsanitize=address,undefined', '-fno-sanitize=shift', '-fno-sanitize-recover=undefined',
            '-fno-omit-frame-pointer', '-fno-pie'] : []), '-c', filename, '-o', object];
    commands.push({command: cc, args}); audioCommand(cc, args);
    const driver = join(directory, 'audio-reference-driver.c'), executable = join(directory, 'audio-reference');
    writeFileSync(driver, String.raw`#include <assert.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
void reference_init(void);
int reference_request(int operation, const int32_t *args);
void reference_render(unsigned char *pcm, size_t count);
int main(int argc, char **argv) {
    assert(argc == 7); size_t frames = strtoul(argv[1], NULL, 10);
    assert(frames && frames <= 262144);
    int32_t sound[4]; for (int i = 0; i < 4; ++i) sound[i] = strtol(argv[i + 2], NULL, 10);
    unsigned char *pcm = malloc(frames * 4); assert(pcm);
    reference_init(); assert(reference_request(7, sound) == 0);
    reference_render(pcm, frames * 4);
    FILE *file = fopen(argv[6], "wb"); assert(file);
    assert(fwrite(pcm, 4, frames, file) == frames); assert(fclose(file) == 0);
    free(pcm); return 0;
}
`);
    const linkArgs = ['-std=c99', '-O1', '-Wall', '-Wextra', '-Werror', '-UNDEBUG',
        ...(sanitized ? ['-fsanitize=address,undefined', '-fno-sanitize-recover=undefined',
            '-fno-omit-frame-pointer', '-fno-pie', '-no-pie'] : []), driver, object, '-lm', '-o', executable];
    commands.push({command: cc, args: linkArgs}); audioCommand(cc, linkArgs);
    return {object, executable, sourceInputs: inputs, upstreamCommit: lock.commit,
        sourceSha256: digest(source), executableSha256: digest(readFileSync(executable)), commands,
        adaptations: ['Promote static noise and callback surplus to resettable oracle state',
            'Return pending before calling the blocking upstream SOUND when its queue is full',
            'Discard callback surplus on OFF, matching the owned provider contract',
            ...(sanitized ? ['Disable signed-shift UBSan only for the unmodified legacy oracle mixer; provider instrumentation stays complete'] : [])]};
}
