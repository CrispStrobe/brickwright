// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource} from '../src/compiler/index.mjs';
import {createNativeSession} from '../src/native-session.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

const fixtures = [
    ['1900', '-2208988800', 'UTC0', 'Mon.01 Jan 1900,00:00:00'],
    ['negative epoch', '-1', 'UTC0', 'Wed.31 Dec 1969,23:59:59'],
    ['Unix epoch', '0', 'UTC0', 'Thu.01 Jan 1970,00:00:00'],
    ['last second of 1999', '946684799', 'UTC0', 'Fri.31 Dec 1999,23:59:59'],
    ['new millennium', '946684800', 'UTC0', 'Sat.01 Jan 2000,00:00:00'],
    ['Gregorian leap day', '951827696', 'UTC0', 'Tue.29 Feb 2000,12:34:56'],
    ['last second before DST', '1772953199', 'EST5EDT,M3.2.0/2,M11.1.0/2', 'Sun.08 Mar 2026,01:59:59'],
    ['first second after DST', '1772953200', 'EST5EDT,M3.2.0/2,M11.1.0/2', 'Sun.08 Mar 2026,03:00:00'],
    ['last second before autumn fallback', '1793512799', 'EST5EDT,M3.2.0/2,M11.1.0/2', 'Sun.01 Nov 2026,01:59:59'],
    ['first second after autumn fallback', '1793512800', 'EST5EDT,M3.2.0/2,M11.1.0/2', 'Sun.01 Nov 2026,01:00:00'],
    ['past signed 32-bit epoch', '2147483648', 'UTC0', 'Tue.19 Jan 2038,03:14:08'],
    ['quarter-hour timezone', '0', 'NPT-5:45', 'Thu.01 Jan 1970,05:45:00'],
    ['timezone crossing the preceding date', '0', 'UTC12', 'Wed.31 Dec 1969,12:00:00'],
    ...[
        ['January', '1767571200', 'Mon.05 Jan 2026,00:00:00'],
        ['February', '1770249600', 'Thu.05 Feb 2026,00:00:00'],
        ['March', '1772668800', 'Thu.05 Mar 2026,00:00:00'],
        ['April', '1775347200', 'Sun.05 Apr 2026,00:00:00'],
        ['May', '1777939200', 'Tue.05 May 2026,00:00:00'],
        ['June', '1780617600', 'Fri.05 Jun 2026,00:00:00'],
        ['July', '1783209600', 'Sun.05 Jul 2026,00:00:00'],
        ['August', '1785888000', 'Wed.05 Aug 2026,00:00:00'],
        ['September', '1788566400', 'Sat.05 Sep 2026,00:00:00'],
        ['October', '1791158400', 'Mon.05 Oct 2026,00:00:00'],
        ['November', '1793836800', 'Thu.05 Nov 2026,00:00:00'],
        ['December', '1796428800', 'Sat.05 Dec 2026,00:00:00']
    ].map(([label, epoch, expected]) => [label, epoch, 'UTC0', expected])
];

const source = [
    's$=TIME$', 'TIME=123', 'PRINT ;LEN(s$);"|";s$', 'PRINT TIME$',
    'PRINT FNclock', 'END', 'DEF FNclock=TIME$'
].join('\n') + '\n';

// Only the wall-clock provider is controlled. The interpreter and generated
// program retain real calendar conversion and independently format the result.
// The monotonic runtime deadline and numeric TIME clock are not replaced.
const clockProvider = `
#include <stdlib.h>
#include <time.h>
static time_t fixture_time(time_t *output) {
    const char *text = getenv("CRISPBASIC_TEST_EPOCH");
    time_t value;
    if (!text) abort();
    value = (time_t)strtoll(text, NULL, 10);
    if (output) *output = value;
    return value;
}
`;

for (const numericProfile of ['native-bbcsdl', 'binary64', 'extended']) {
    test(`TIME$ / native BBCSDL: 25 controlled clock anchors in ${numericProfile}`, async t => {
        const options = nativeOptions();
        // The native parity workflow builds and runs the pinned Linux oracle
        // directly on x64 and ARM64. A foreign-CPU runner needs a matching
        // provider library and is qualified by its separate CPU test suite.
        if (process.platform !== 'linux' || options.runner) {
            t.skip('the controlled native clock oracle requires a direct Linux native session');
            return;
        }
        const directory = await workspace(t), librarySource = join(directory, 'clock.c'),
            library = join(directory, 'clock.so'), cPath = join(directory, 'program.c'),
            binary = join(directory, 'program');
        const cc = process.env.CRISP_BASIC_C99_CC || 'gcc';
        await writeFile(librarySource, clockProvider + '\ntime_t time(time_t *output) { return fixture_time(output); }\n');
        const providerBuild = spawnSync(cc, ['-std=c99', '-pedantic-errors', '-fPIC', '-shared',
            librarySource, '-o', library], {encoding: 'utf8', timeout: 30000});
        assert.ifError(providerBuild.error);
        assert.equal(providerBuild.status, 0, providerBuild.stderr);
        // A local time() replacement keeps ASan first in the generated
        // executable's loader order while giving it exactly the same clock.
        await writeFile(cPath, clockProvider + '\n#define time fixture_time\n' +
            compileSource(source, {numericProfile, filename: 'time-string.bas'}).c);
        const built = spawnSync(cc, ['-std=c99', '-pedantic-errors', '-O1', '-g',
            '-fsanitize=address,undefined', '-fno-sanitize-recover=all', cPath, '-lm', '-o', binary],
        {encoding: 'utf8', timeout: 30000});
        assert.ifError(built.error);
        assert.equal(built.status, 0, built.stderr);

        for (const [label, epoch, timezone, expected] of fixtures) {
            const text = `24|${expected}\r\n${expected}\r\n${expected}\r\n`;
            const session = createNativeSession({...options, runner: {executable: 'env', args: [
                `LD_PRELOAD=${library}${process.env.LD_PRELOAD ? ':' + process.env.LD_PRELOAD : ''}`,
                `CRISPBASIC_TEST_EPOCH=${epoch}`, `TZ=${timezone}`, 'LC_ALL=C'
            ]}});
            try {
                const reference = await session.run(source, {filename: 'time-string.bas'});
                assert.equal(reference.status, 'completed', `${label}: ${JSON.stringify(reference)}`);
                assert.deepEqual(Buffer.from(reference.output), Buffer.from(text), label + ' pinned oracle');
                const run = spawnSync(binary, [], {encoding: 'buffer', timeout: 5000,
                    env: {...process.env, CRISPBASIC_TEST_EPOCH: epoch, TZ: timezone,
                        LC_ALL: 'C', ASAN_OPTIONS: 'detect_leaks=0'}});
                assert.ifError(run.error);
                assert.equal(run.status, 0, `${label}: ${run.stderr.toString()}`);
                assert.deepEqual(run.stdout, Buffer.from(reference.output), label + ' generated C');
                assert.equal(run.stderr.length, 0, label);
            } finally {
                await session.dispose();
            }
        }
    });
}
