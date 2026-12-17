// SPDX-License-Identifier: BSD-3-Clause
// Exact owned-mixer comparison with the hash-locked x64 BBCSDL algorithms.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {splitPkgConfigFlags} from '../scripts/compiled-app-sdl-build.mjs';
import {audioCommand, buildPinnedAudioReference} from './helpers/compiled-app-sdl-audio-reference.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const required = process.env.CRISPBASIC_REQUIRE_APP_SDL === '1';
const digest = value => createHash('sha256').update(value).digest('hex');
const flags = (name, query) => process.env[name] ? JSON.parse(process.env[name]) :
    splitPkgConfigFlags(audioCommand(process.env.PKG_CONFIG || 'pkg-config', [query, 'sdl2']));

test('owned SOUND and ENVELOPE PCM matches the pinned x64 mixer under sanitizers', {
    skip: !required && 'Set CRISPBASIC_REQUIRE_APP_SDL=1 with the Linux x64 SDL2 development dependencies',
    timeout: 180000
}, () => {
    const parent = join(root, '.build/native-sdl-qualification/compiled-app-sdl-audio-map');
    mkdirSync(parent, {recursive: true}); rmSync(join(parent, 'qualification.json'), {force: true});
    const directory = mkdtempSync(join(parent, 'run-'));
    const reference = buildPinnedAudioReference(directory, {sanitized: true});
    const harness = String.raw`#include <assert.h>
#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <SDL.h>
#include "audio.h"
void reference_init(void);
int reference_request(int operation, const int32_t *args);
void reference_render(unsigned char *pcm, size_t count);
static struct cb_sdl_audio *audio;
static uint64_t pulls, pcm_bytes, requests, pending, refused, nonzero;
static const char *phase;
static void reset(void) {
    cb_sdl_audio_destroy(audio); audio = cb_sdl_audio_create(1); assert(audio);
    reference_init();
}
static int request_(int operation, const int32_t *args, int count) {
    int expected = reference_request(operation, args);
    int actual = cb_sdl_audio_request(audio, operation, args, count, 0);
    if (actual != expected) {
        fprintf(stderr, "%s request=%" PRIu64 " op=%d got=%d want=%d %s\n",
            phase, requests, operation, actual, expected, cb_sdl_audio_error(audio)); abort();
    }
    ++requests; if (actual == CB_SDL_AUDIO_PENDING) ++pending;
    return actual;
}
static void sound_(int32_t channel, int32_t amplitude, int32_t pitch, int32_t duration) {
    int32_t args[] = {channel, amplitude, pitch, duration}; assert(request_(7, args, 4) == 0);
}
static void quiet_(void) { assert(request_(9, NULL, 0) == 0); }
static void pull(size_t count) {
    unsigned char expected[32768] __attribute__((aligned(16)));
    unsigned char storage[32800] __attribute__((aligned(16)));
    assert(count <= sizeof expected); memset(storage, 0xD5, sizeof storage);
    unsigned char *actual = storage + 16;
    reference_render(expected, count); assert(cb_sdl_audio_render(audio, actual, count) == 0);
    for (size_t i = 0; i < count; ++i) {
        if (actual[i] != expected[i]) {
            fprintf(stderr, "%s pull=%" PRIu64 " byte=%zu count=%zu got=%u want=%u\n",
                phase, pulls, i, count, actual[i], expected[i]); abort();
        }
        if (actual[i]) ++nonzero;
    }
    for (size_t i = 0; i < 16; ++i) assert(storage[i] == 0xD5);
    for (size_t i = count + 16; i < sizeof storage; ++i) assert(storage[i] == 0xD5);
    ++pulls; pcm_bytes += count;
}
static void blocks(unsigned count) { while (count--) pull(CB_SDL_AUDIO_BLOCK_BYTES); }
static void rejected(int op, const int32_t *args, int count, int result_count) {
    assert(cb_sdl_audio_request(audio, op, args, count, result_count) == CB_SDL_AUDIO_ERROR); ++refused;
}
int main(void) {
    phase = "initial silence"; reset(); pull(0); pull(17); blocks(1);
    phase = "pitch and fixed level";
    for (unsigned channel = 0; channel < 4; ++channel) {
        for (unsigned pitch = 0; pitch < 256; ++pitch) {
            quiet_(); sound_(channel, -1 - (pitch % 15), pitch, 1 + (pitch % 3)); blocks(2);
        }
    }
    phase = "callback boundaries"; quiet_(); sound_(1, -15, 89, 255);
    static const unsigned chunks[] = {0, 1, 3, 4, 7, 17, 441, 1024, 1764, 4096, 8819, 8820, 8821, 16384, 32767};
    for (unsigned round = 0; round < 4; ++round)
        for (unsigned i = 0; i < sizeof chunks / sizeof *chunks; ++i) pull(chunks[i]);
    phase = "OFF discards surplus"; quiet_(); pull(32767);
    sound_(2, -8, 201, 2); pull(4093); quiet_(); pull(32767);
    sound_(3, -12, 27, 1); blocks(3);

    phase = "full queues and flush";
    for (unsigned channel = 0; channel < 4; ++channel) {
        quiet_();
        for (unsigned i = 0; i < 4; ++i) sound_(channel, -15, 20 + i, 255);
        int32_t blocked[] = {(int32_t)channel, -8, 99, 1};
        for (unsigned i = 0; i < 8; ++i) {
            assert(request_(7, blocked, 4) == CB_SDL_AUDIO_PENDING); pull(4096);
        }
        sound_(0x10 | channel, -8, 99, 1); blocks(3);
        assert(request_(7, blocked, 4) == 0); blocks(2);
    }
    phase = "all channel sync combinations";
    for (unsigned mask = 0; mask < 256; ++mask) {
        quiet_();
        for (unsigned channel = 0; channel < 4; ++channel) {
            sound_(channel | (((mask >> (channel * 2)) & 3) << 8), -8 - channel, 53 + channel * 17, 2);
            blocks(1);
        }
        blocks(4);
    }
    phase = "hold flush ignored and narrowing"; quiet_();
    sound_(1, -15, 53, 1); sound_(0x1001, 0, 201, 1); sound_(0x1001, 0, 0, 0);
    sound_(1, -8, 100, 2); blocks(8);
    sound_(0x2001, -128, 99, 255); sound_(0xE002, -128, 53, 255); blocks(1);
    sound_(65537, 241, 53 + 256, 1 + 256); blocks(3);
    sound_(3, -15 + 256, -1, -1); pull(8192); quiet_();

    phase = "envelopes and live redefinition";
    for (unsigned number = 0; number < 32; ++number) {
        quiet_();
        int32_t env[] = {(int32_t)number, number % 3 ? 1 : 129,
            1, -2, 3, 2, 3, 4, 12, -3, -1, -8, 120, 60};
        assert(request_(8, env, 14) == 0);
        sound_(1, (number & 15) ? (number & 15) : 16, 250, 3);
        blocks(2);
        env[1] = 0; env[2] = -128; env[3] = 127; env[4] = -1;
        env[5] = 1; env[6] = 0; env[7] = 1;
        assert(request_(8, env, 14) == 0); blocks(8);
        env[0] += 256; env[1] = 127; env[12] = 127; env[13] = 0;
        assert(request_(8, env, 14) == 0);
        sound_(2, ((number & 15) ? (number & 15) : 16) + 32, 1, 1); blocks(4);
    }
    phase = "zero maximum and infinite duration"; quiet_();
    sound_(1, -15, 1, 0); sound_(1, -15, 53, 254); sound_(1, -15, 89, 1);
    blocks(260); sound_(3, -15, 1, 255); blocks(10); quiet_();

    phase = "malformed requests preserve state"; reset(); sound_(1, -15, 89, 255);
    int32_t args[14] = {1, -15, 89, 1};
    rejected(0, args, 4, 0); rejected(7, NULL, 4, 0); rejected(7, args, -1, 0);
    rejected(7, args, 3, 0); rejected(7, args, 5, 0); rejected(7, args, 4, 1);
    rejected(8, NULL, 14, 0); rejected(8, args, 13, 0); rejected(8, args, 15, 0);
    rejected(9, args, 1, 0); rejected(9, NULL, 0, 1);
    for (int amplitude = -128; amplitude < -15; ++amplitude) {
        args[1] = amplitude; rejected(7, args, 4, 0);
    }
    for (unsigned target = 128; target < 256; ++target) {
        memset(args, 0, sizeof args); args[0] = 1; args[12] = target;
        rejected(8, args, 14, 0); args[12] = 127; args[13] = target;
        rejected(8, args, 14, 0);
    }
    blocks(5);
    assert(cb_sdl_audio_request(NULL, 9, NULL, 0, 0) == CB_SDL_AUDIO_ERROR); ++refused;
    assert(cb_sdl_audio_render(audio, NULL, 1) == CB_SDL_AUDIO_ERROR); ++refused;
    quiet_(); blocks(1); cb_sdl_audio_destroy(audio); audio = NULL;
    cb_sdl_audio_quiet(NULL); cb_sdl_audio_destroy(NULL);
    /* Actual SDL callback/device lifetime is independent of offline parity.
     * Only this test build exposes the owned device ID for removal events. */
    assert(SDL_setenv("SDL_AUDIODRIVER", "dummy", 1) == 0);
    assert(SDL_Init(SDL_INIT_EVENTS) == 0);
    for (unsigned cycle = 0; cycle < 3; ++cycle) {
        assert((SDL_WasInit(SDL_INIT_AUDIO) & SDL_INIT_AUDIO) == 0);
        struct cb_sdl_audio *live = cb_sdl_audio_create(0); assert(live);
        assert(cb_sdl_audio_device_for_test(live) == 0);
        int32_t ignored[] = {0x2001, -128, 89, 255};
        assert(cb_sdl_audio_request(live, 7, ignored, 4, 0) == 0);
        assert((SDL_WasInit(SDL_INIT_AUDIO) & SDL_INIT_AUDIO) == 0);
        int32_t note[] = {1, -15, 89, 255};
        assert(cb_sdl_audio_request(live, 7, note, 4, 0) == 0);
        uint32_t device = cb_sdl_audio_device_for_test(live); assert(device);
        assert(SDL_WasInit(SDL_INIT_AUDIO) & SDL_INIT_AUDIO);
        SDL_Delay(30);
        assert(cb_sdl_audio_device_removed(live, device ^ UINT32_C(0x80000000)) == 0);
        assert(cb_sdl_audio_device_for_test(live) == device);
        for (unsigned i = 0; i < 3; ++i) assert(cb_sdl_audio_request(live, 7, note, 4, 0) == 0);
        assert(cb_sdl_audio_request(live, 7, note, 4, 0) == CB_SDL_AUDIO_PENDING);
        assert(cb_sdl_audio_render(live, (unsigned char *)note, 1) == CB_SDL_AUDIO_ERROR);
        assert(cb_sdl_audio_device_removed(live, device) == 1);
        assert(cb_sdl_audio_device_for_test(live) == 0);
        assert(cb_sdl_audio_request(live, 7, note, 4, 0) == CB_SDL_AUDIO_ERROR);
        assert(cb_sdl_audio_device_removed(live, device) == 0);
        cb_sdl_audio_destroy(live);
        assert((SDL_WasInit(SDL_INIT_AUDIO) & SDL_INIT_AUDIO) == 0);
    }
    SDL_Quit();
    printf("{\"pulls\":%" PRIu64 ",\"pcmBytes\":%" PRIu64 ",\"requests\":%" PRIu64
        ",\"pending\":%" PRIu64 ",\"refused\":%" PRIu64 ",\"nonzeroBytes\":%" PRIu64 ",\"liveDeviceCycles\":3}\n",
        pulls, pcm_bytes, requests, pending, refused, nonzero);
    return 0;
}
`;
    const filename = join(directory, 'audio-map.c'), executable = join(directory, 'audio-map');
    writeFileSync(filename, harness);
    const cc = process.env.CC || 'cc', args = ['-std=c99', '-O1', '-Wall', '-Wextra', '-Werror', '-UNDEBUG',
        '-fsanitize=address,undefined', '-fno-sanitize-recover=undefined', '-fno-omit-frame-pointer', '-fno-pie', '-no-pie',
        '-DCRISPBASIC_SDL_APP_TEST_HOOK=1', '-I', join(root, 'sdl/app'), ...flags('CRISPBASIC_APP_SDL_CFLAGS', '--cflags'),
        filename, join(root, 'sdl/app/audio.c'), reference.object,
        ...flags('CRISPBASIC_APP_SDL_LIBS', '--libs'), '-lm', '-o', executable];
    audioCommand(cc, args);
    const stdout = audioCommand(executable, [], {timeout: 120000,
        env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0:abort_on_error=1:symbolize=0'}});
    const result = JSON.parse(stdout);
    assert.ok(result.pulls > 4000); assert.ok(result.pcmBytes > 35_000_000);
    assert.ok(result.requests > 3500); assert.equal(result.pending, 32);
    assert.equal(result.refused, 382); assert.ok(result.nonzeroBytes > 10_000_000);
    assert.equal(result.liveDeviceCycles, 3);
    writeFileSync(join(directory, 'stdout.json'), stdout);
    writeFileSync(join(parent, 'qualification.json'), JSON.stringify({schemaVersion: 1,
        kind: 'crispbasic-sdl-audio-pcm', passed: true,
        scope: 'Exact x64 pinned mixer comparison; owned provider ASan/UBSan; no physical audio device claim',
        reference, compiler: audioCommand(cc, ['--version']).split(/\r?\n/)[0],
        providerInputs: ['sdl/app/audio.c', 'sdl/app/audio.h', 'tests/compiled-app-sdl-audio-map.test.mjs',
            'tests/helpers/compiled-app-sdl-audio-reference.mjs'].map(path => ({path, sha256: digest(readFileSync(join(root, path)))})),
        directory: relative(root, directory), harnessSha256: digest(harness),
        executableSha256: digest(readFileSync(executable)), command: {cc, args}, result
    }, null, 2) + '\n');
});
