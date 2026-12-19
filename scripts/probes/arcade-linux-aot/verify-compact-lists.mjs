// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {compileArcadeProbeHost} from './build.mjs';
import {lowerArcadeProbe} from './lower.mjs';

const [destination] = process.argv.slice(2);
if (!destination || process.argv.length !== 3) throw new Error('Usage: node verify-compact-lists.mjs output-directory');
const output = resolve(destination);
await mkdir(output);
const {cc, flags, libraries, object} = compileArcadeProbeHost(join(output, 'host.o'));
const source = 'scene.setBackgroundColor(8)';
const game = lowerArcadeProbe(source, 'compact-list-stress.ts');
const start = 'void arcade_start(void) {';
assert.ok(game.includes(start));
const testCode = `
    const int32_t entries_per_row = 1825520;
    const bool overflow = getenv("BW_ARCADE_TEST_LIST_OVERFLOW") != NULL;
    const struct arcade_list_item zero = {.number = 0};
    struct arcade_list_item rows[7] = {0};
    if (overflow) {
        const int32_t capacity = 2 * 1024 * 1024;
        int32_t *zeros = calloc((size_t)capacity, sizeof(*zeros));
        assert(zeros);
        for (int32_t index = 0; index < 8; ++index) {
            (void)game_create_list(ARCADE_LIST_NUMBER, (size_t)capacity, zeros, __FILE__, __LINE__);
        }
        free(zeros);
        struct arcade_list *extra = game_create_list(ARCADE_LIST_NUMBER, 0, NULL, __FILE__, __LINE__);
        game_list_push(extra, zero, __FILE__, __LINE__);
        assert(false && "Numeric storage budget should have refused the append");
    }
    for (int32_t column = 0; column < 7; ++column) {
        rows[column].list = game_create_list(ARCADE_LIST_NUMBER, 0, NULL, __FILE__, __LINE__);
        for (int32_t index = 0; index < entries_per_row; ++index) {
            const struct arcade_list_item entry = {.number = -(column * entries_per_row + index)};
            game_list_push(rows[column].list, entry, __FILE__, __LINE__);
        }
    }
    struct arcade_list *table = game_create_list(ARCADE_LIST_ROWS, 7, rows, __FILE__, __LINE__);
    for (int32_t column = 0; column < 7; ++column) {
        struct arcade_list *row = game_list_get(table, column, __FILE__, __LINE__).list;
        assert(row == rows[column].list);
        assert(game_list_length(row) == entries_per_row);
        assert(game_list_get(row, 0, __FILE__, __LINE__).number == -column * entries_per_row);
        assert(game_list_number_index_of(row, -(column * entries_per_row + entries_per_row - 1), -5,
                                        __FILE__, __LINE__) == entries_per_row - 1);
    }
    struct arcade_list *last = rows[6].list;
    game_list_set(last, 1, (struct arcade_list_item){.number = INT32_MIN}, __FILE__, __LINE__);
    assert(game_list_shift(last, false, __FILE__, __LINE__).number == -6 * entries_per_row);
    assert(game_list_get(last, 0, __FILE__, __LINE__).number == INT32_MIN);
    assert(game_list_length(last) == entries_per_row - 1);
    struct rusage usage;
    assert(getrusage(RUSAGE_SELF, &usage) == 0);
    fprintf(stderr, "peak-rss-kib %ld\\n", usage.ru_maxrss);
`;
const gamePath = join(output, 'game.c');
const includes = '#include <assert.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <sys/resource.h>\n';
await writeFile(gamePath, includes + game.replace(start, start + '\n' + testCode));
const executable = join(output, 'arcade-probe');
execFileSync(cc, [...flags, gamePath, object, ...libraries, '-lm', '-o', executable]);
const elfArgs = ['--probe', output];
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
delete env.BW_ARCADE_TEST_LIST_OVERFLOW;
const started = performance.now();
const timed = spawnSync(executable, elfArgs, {env, encoding: 'utf8', timeout: 10000});
const elapsedSeconds = Math.round(performance.now() - started) / 1000;
assert.equal(timed.status, 0, timed.stderr || timed.error?.message);
const peakRSSKiB = Number(/peak-rss-kib (\d+)/.exec(timed.stderr)?.[1]);
assert.ok(Number.isFinite(peakRSSKiB) && peakRSSKiB > 0 && peakRSSKiB < 105000, timed.stderr);
const budget = spawnSync(executable, elfArgs, {env: {...env, BW_ARCADE_TEST_LIST_OVERFLOW: '1'}, encoding: 'utf8', timeout: 10000});
assert.equal(budget.status, 1, budget.stderr || budget.error?.message);
assert.match(budget.stderr, /Arcade numeric lists exceed 67108864 bytes/);
const receipt = {rows: 7, entriesPerRow: 1825520, peakRSSKiB, elapsedSeconds, budgetDiagnostic: budget.stderr.trim()};
await writeFile(join(output, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt));
