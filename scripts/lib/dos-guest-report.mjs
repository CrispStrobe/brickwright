// SPDX-License-Identifier: BSD-3-Clause

const usage = 'Usage: node scripts/verify-dos-guests.mjs [--list] [--json] [--require-all] [guest …]';

export async function reportDosGuests (guests, {
    argv = [], missing = new Map(), boardPin, log = console.log, diagnostic = console.error, now = () => performance.now()
} = {}) {
    const list = argv.includes('--list');
    const json = argv.includes('--json');
    const requireAll = argv.includes('--require-all');
    const requested = [...new Set(argv.filter(arg => !['--list', '--json', '--require-all'].includes(arg)))];

    if (argv.includes('--help') && argv.length === 1) {
        log(usage);
        return 0;
    }
    const unknown = requested.filter(id => !guests.has(id));
    if ((list && requireAll) || unknown.length) {
        diagnostic(unknown.length ? `Unknown DOS guest or option: ${unknown.join(', ')}` : '--require-all applies to a run, not --list.');
        diagnostic(usage);
        diagnostic(`Guests: ${[...guests.keys()].join(', ')}`);
        return 2;
    }

    const selection = requested.length ? requested : [...guests.keys()];
    if (list) {
        const routes = selection.map(id => missing.has(id)
            ? {id, available: false, reason: missing.get(id)}
            : {id, available: true});
        if (json) log(JSON.stringify({boardPin, routes}, null, 2));
        else for (const {id, available, reason} of routes) log(available ? id : `${id} — ${reason}`);
        return 0;
    }

    const progress = json ? diagnostic : log;
    const counts = {passed: 0, failed: 0, skipped: 0};
    const results = [];
    for (const id of selection) {
        if (missing.has(id)) {
            const reason = missing.get(id);
            const status = (requested.length || requireAll) ? 'failed' : 'skipped';
            counts[status]++;
            results.push({id, status, reason});
            (status === 'failed' ? diagnostic : progress)(`${status === 'failed' ? 'FAIL' : 'SKIP'} ${id}: ${reason}`);
            continue;
        }

        progress(`Starting ${id}`);
        const startedAt = now();
        let message;
        try {
            message = await guests.get(id)();
        } catch (error) {
            const reason = error?.message || String(error);
            counts.failed++;
            results.push({id, status: 'failed', elapsedMs: Math.round(now() - startedAt), reason});
            diagnostic(`FAIL ${id}: ${error?.stack || reason}`);
            continue;
        }
        counts.passed++;
        results.push({id, status: 'passed', elapsedMs: Math.round(now() - startedAt), message});
        progress(`PASS ${id}: ${message}`);
    }

    if (json) log(JSON.stringify({boardPin, counts, results}, null, 2));
    else log(`${results.length} routes: ${counts.passed} passed, ${counts.failed} failed, ${counts.skipped} skipped`);
    return counts.failed ? 1 : 0;
}
