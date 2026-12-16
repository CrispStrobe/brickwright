// SPDX-License-Identifier: BSD-3-Clause
// Differential tests execute the pinned mouse algorithms in a small C
// harness. The separate SDL app suite exercises event pumping/worker lifetime.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {splitPkgConfigFlags} from '../scripts/compiled-app-sdl-build.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const required = process.env.CRISPBASIC_REQUIRE_APP_SDL === '1';
const digest = value => createHash('sha256').update(value).digest('hex');

function run(command, args, options = {}) {
    const result = spawnSync(command, args, {cwd: root, encoding: 'utf8',
        timeout: 60000, maxBuffer: 8 << 20, ...options});
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr?.toString());
    assert.equal(result.status, 0, `${command}: ${result.stderr?.toString() || result.stdout?.toString()}`);
    return result.stdout;
}

function flags(name, pkgArgument) {
    if (!process.env[name]) return splitPkgConfigFlags(run(process.env.PKG_CONFIG || 'pkg-config', [pkgArgument, 'sdl2']));
    const value = JSON.parse(process.env[name]);
    assert.ok(Array.isArray(value) && value.every(item => typeof item === 'string' && !item.includes('\0')),
        `${name} must be a JSON string array`);
    return value;
}

function between(source, begin, end) {
    const start = source.indexOf(begin);
    assert.ok(start >= 0 && source.indexOf(begin, start + begin.length) < 0, `one pinned ${begin} marker`);
    const finish = source.indexOf(end, start + begin.length);
    assert.ok(finish > start, `pinned ${end} closing marker`);
    return source.slice(start + begin.length, finish);
}

test('SDL mouse coordinates, button bits, warps and cursor aliases match the pinned handlers', {
    skip: !required && 'Set CRISPBASIC_REQUIRE_APP_SDL=1 with the Linux x64 SDL2 development dependencies',
    timeout: 120000
}, () => {
    const parent = join(root, '.build/native-sdl-qualification/compiled-app-sdl-mouse-map');
    mkdirSync(parent, {recursive: true});
    rmSync(join(parent, 'qualification.json'), {force: true});
    assert.equal(process.platform, 'linux'); assert.equal(process.arch, 'x64');
    assert.equal(Boolean(process.env.CRISPBASIC_APP_SDL_CFLAGS), Boolean(process.env.CRISPBASIC_APP_SDL_LIBS),
        'Override SDL compiler and linker flags together');
    const lock = JSON.parse(readFileSync(join(root, 'sdl/upstream.lock.json'), 'utf8')).bbcSDL;
    const upstream = resolve(process.env.CRISP_BASIC_UPSTREAM || join(root, '.build/BBCSDL'));
    const inputs = [];
    const pinned = path => {
        const entry = lock.files.find(file => file.path === path);
        assert.ok(entry, `locked source identity for ${path}`);
        const bytes = existsSync(join(upstream, '.git')) ? run('git', ['-C', upstream, 'show', `${lock.commit}:${path}`], {encoding: null}) :
            readFileSync(join(upstream, path));
        assert.equal(digest(bytes), entry.sha256, `raw pinned ${path} bytes`);
        inputs.push({path, sha256: digest(bytes)});
        return bytes.toString('utf8');
    };
    const mos = pinned('src/bbcmos.c'), sdl = pinned('src/bbcsdl.c'), license = pinned('licence.txt');
    const read = between(sdl, 'case EVT_MOUSE :', 'SDL_SemPost (Sema4)');
    const warp = between(sdl, 'case EVT_MOUSETO :', 'SDL_SemPost (Sema4)');
    const cursor = between(mos, 'void mouseon (int type)\n{', 'cursor = SDL_CreateSystemCursor');
    // Outside the display the point can be negative. Double it by multiplication
    // to avoid undefined signed shifts in the oracle. Leave size_t warps intact.
    assert.equal(read.match(/<< 1/g)?.length, 2);
    assert.match(cursor, /if \(type/);
    const harness = String.raw`/* Altered test extraction from BBCSDL ${lock.commit}.
${license}
*/
#include <assert.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include "mouse.h"

#define BIT0 0x01
#define BIT2 0x04
#define SDL_GetMouseState(px, py) (*(px) = point_x, *(py) = point_y, buttons)
#define SDL_WarpMouseInWindow(window, x, y) do { out[0] = (x); out[1] = (y); } while (0)
static void reference(const struct cb_sdl_mouse_view *v, int to, int point_x, int point_y,
                      int buttons, int *out) {
    const SDL_Rect DestRect = v->dest;
    const int sizex = v->sizex, sizey = v->sizey, offsetx = v->offsetx, offsety = v->offsety;
    const int origx = v->origx, origy = v->origy, winx = v->winx, winy = v->winy;
    const int ptsx = v->ptsx, ptsy = v->ptsy;
    SDL_Event ev;
    if (to) {
        ev.user.data1 = (void *)(intptr_t)point_x;
        ev.user.data2 = (void *)(intptr_t)point_y;
${warp}
    } else {
        int iResult;
        ev.user.data1 = &out[0];
        ev.user.data2 = &out[1];
${read.replaceAll('<< 1', '* 2')}
        out[2] = iResult;
    }
}
#undef SDL_GetMouseState
#undef SDL_WarpMouseInWindow

static int reference_cursor(int type) {
    ${cursor.slice(cursor.indexOf('if (type'))}
    return type;
}

#define COUNT(a) (sizeof(a) / sizeof *(a))
static unsigned reads, warps, cursors, rejections;
static void compare(const struct cb_sdl_mouse_view *v, int to, int x, int y, unsigned buttons) {
    int expected[3] = {0}, got[3] = {0};
    reference(v, to, x, y, buttons, expected);
    int status = to ? cb_sdl_mouse_warp(v, x, y, got) : cb_sdl_mouse_read(v, x, y, buttons, got);
    if (status || got[0] != expected[0] || got[1] != expected[1] || got[2] != expected[2]) {
        fprintf(stderr, "%s %dx%d at (%d,%d) buttons=%u: status %d got %d,%d,%d want %d,%d,%d\n",
            to ? "warp" : "read", v->sizex, v->sizey, x, y, buttons, status,
            got[0], got[1], got[2], expected[0], expected[1], expected[2]);
        exit(1);
    }
    if (to) ++warps; else ++reads;
}

int main(void) {
    /* Destination, BASIC surface, source offset, graphics origin, drawable
     * pixels and window points. Include zoom, pan, odd modes and HiDPI. */
    const struct cb_sdl_mouse_view views[] = {
        {{0,0,640,512}, 640,512, 0,0, 0,0, 640,512, 640,512},
        {{0,0,800,600}, 800,600, 0,0, -33,17, 800,600, 800,600},
        {{-16,21,1280,1024}, 640,512, 0,0, 1,-1, 1280,1024, 640,512},
        {{70,0,960,720}, 640,480, 17,2, -257,99, 1100,720, 1100,720},
        {{-21,-1,1279,718}, 853,479, 7,13, 301,-13, 1200,702, 799,351},
        {{0,0,2048,2048}, 2048,2048, 0,0, -32768,32767, 2048,2048, 1024,1024},
        {{4,9,40,40}, 8,8, 1,0, 127,-136, 48,58, 32,29},
        {{-15,30,400,300}, 800,600, 0,0, 1023,-2049, 399,360, 399,360}
    };
    for (unsigned k = 0; k < COUNT(views); ++k) {
        const struct cb_sdl_mouse_view *v = &views[k];
        /* Include the desktop outside the window, all five button bits and
         * a sixth bit that must not leak into BASIC. */
#define POINTS(n) {-2*(n)-1,-(n),-1,0,1,2,(n)/3,(n)/2-1,(n)/2,(n)/2+1,(n)-2,(n)-1,(n),(n)+1,2*(n),2*(n)+1}
        const int px[] = POINTS(v->ptsx), py[] = POINTS(v->ptsy);
        for (unsigned i = 0; i < COUNT(px); ++i)
            for (unsigned j = 0; j < COUNT(py); ++j)
                for (unsigned b = 0; b < 64; ++b)
                    compare(v, 0, px[i], py[j], b);

        /* Odd/even graphics units at each end and around the midpoint. */
#define UNITS(n) {0,1,2,3,(n)-2,(n)-1,(n),(n)+1,2*(n)-4,2*(n)-3,2*(n)-2,2*(n)-1}
        const int ux[] = UNITS(v->sizex), uy[] = UNITS(v->sizey - v->offsety);
        for (unsigned i = 0; i < COUNT(ux); ++i)
            for (unsigned j = 0; j < COUNT(uy); ++j)
                compare(v, 1, ux[i] + 2*v->offsetx - v->origx, uy[j] - v->origy, 0);
    }

    /* Force size_t wrap. The one-point window keeps the upstream final
     * signed point conversion representable even at extreme coordinates. */
    const struct cb_sdl_mouse_view small = {{-17,23,853,641}, 640,480, 1,3, -7,11, 1,1, 1,1};
    const int edges[] = {INT_MIN, INT_MIN+1, -2049, -1, 0, 1, 2049, INT_MAX-1, INT_MAX};
    for (unsigned i = 0; i < COUNT(edges); ++i)
        for (unsigned j = 0; j < COUNT(edges); ++j)
            compare(&small, 1, edges[i], edges[j], 0);
    for (int type = -1; type <= 255; ++type) {
        assert(cb_sdl_mouse_cursor(type) == reference_cursor(type));
        ++cursors;
    }

    /* No reference execution on invalid dimensions or overflow. Require
     * atomic failure even if only the second axis is invalid. */
    struct cb_sdl_mouse_view bad = views[0];
    int *dims[] = {&bad.dest.w, &bad.dest.h, &bad.sizex, &bad.sizey,
                   &bad.winx, &bad.winy, &bad.ptsx, &bad.ptsy};
    int out[3] = {71, 72, 73};
    for (unsigned i = 0; i < COUNT(dims); ++i) {
        for (int n = -1; n <= 0; ++n) {
            bad = views[0]; *dims[i] = n;
            assert(cb_sdl_mouse_read(&bad, 1, 2, 4, out) != 0);
            assert(cb_sdl_mouse_warp(&bad, 1, 2, out) != 0);
            assert(out[0] == 71 && out[1] == 72 && out[2] == 73);
            rejections += 2;
        }
    }
    assert(cb_sdl_mouse_read(&views[2], INT_MAX, 0, 0, out) == -1);
    assert(cb_sdl_mouse_read(&views[2], 0, INT_MIN, 0, out) == -1);
    assert(out[0] == 71 && out[1] == 72 && out[2] == 73);
    rejections += 2;
    printf("{\"reads\":%u,\"warps\":%u,\"cursorTypes\":%u,\"rejections\":%u}\n",
           reads, warps, cursors, rejections);
    return 0;
}
`;
    const output = mkdtempSync(join(parent, 'run-')), filename = join(output, 'mouse-map.c'), executable = join(output, 'mouse-map');
    writeFileSync(filename, harness);
    writeFileSync(join(output, 'BBCSDL-LICENSE.txt'), license);
    const cflags = flags('CRISPBASIC_APP_SDL_CFLAGS', '--cflags');
    const cc = process.env.CC || 'cc';
    const compiler = run(cc, ['--version']).split(/\r?\n/)[0];
    const args = ['-std=c99', '-O1', '-Wall', '-Wextra', '-Werror',
        ...cflags, '-UNDEBUG', '-fsanitize=undefined', '-fno-sanitize-recover=undefined',
        '-I', join(root, 'sdl/app'), filename, '-o', executable];
    run(cc, args);
    const stdout = run(executable, []), result = JSON.parse(stdout);
    assert.deepEqual(result, {reads: 8 * 16 * 16 * 64, warps: 8 * 12 * 12 + 9 * 9, cursorTypes: 257, rejections: 34});
    writeFileSync(join(output, 'stdout.json'), stdout);
    writeFileSync(join(parent, 'qualification.json'), JSON.stringify({schemaVersion: 1,
        kind: 'crispbasic-sdl-mouse-mapping', passed: true,
        scope: 'Pinned C coordinate and cursor type comparison under UBSan, without device or window execution',
        upstreamCommit: lock.commit, sourceInputs: inputs, compiler,
        providerInputs: ['sdl/app/mouse.h', 'tests/compiled-app-sdl-mouse-map.test.mjs'].map(path =>
            ({path, sha256: digest(readFileSync(join(root, path)))})),
        directory: relative(root, output), harnessSha256: digest(harness),
        executableSha256: digest(readFileSync(executable)), command: {cc, args}, result
    }, null, 2) + '\n');
});
