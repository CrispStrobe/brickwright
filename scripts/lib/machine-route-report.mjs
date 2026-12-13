// SPDX-License-Identifier: BSD-3-Clause

export async function reportMachineRoutes (routes, {
    script, argv = [], missing = new Map(), boardPin, log = console.log, diagnostic = console.error,
    now = () => performance.now(), execute = run => run()
} = {}) {
    const usage = `Usage: node ${script} [--list] [--json] [--require-all] [route …]`;
    const list = argv.includes('--list');
    const json = argv.includes('--json');
    const requireAll = argv.includes('--require-all');
    const requested = [...new Set(argv.filter(arg => !['--list', '--json', '--require-all'].includes(arg)))];

    if (argv.includes('--help') && argv.length === 1) {
        log(usage);
        return 0;
    }
    const unknown = requested.filter(id => !routes.has(id));
    if ((list && requireAll) || unknown.length) {
        diagnostic(unknown.length ? `Unknown route or option: ${unknown.join(', ')}` : '--require-all applies to a run, not --list.');
        diagnostic(usage);
        diagnostic(`Routes: ${[...routes.keys()].join(', ')}`);
        return 2;
    }

    const selection = requested.length ? requested : [...routes.keys()];
    if (list) {
        const inventory = selection.map(id => missing.has(id)
            ? {id, available: false, reason: missing.get(id)}
            : {id, available: true});
        if (json) log(JSON.stringify({boardPin, routes: inventory}, null, 2));
        else for (const {id, available, reason} of inventory) log(available ? id : `${id} — ${reason}`);
        return 0;
    }

    const progress = json ? diagnostic : log;
    const counts = {passed: 0, failed: 0, skipped: 0};
    const results = [];
    const runRoute = async id => {
        if (missing.has(id)) {
            const reason = missing.get(id);
            const status = (requested.length || requireAll) ? 'failed' : 'skipped';
            counts[status]++;
            results.push({id, status, reason});
            (status === 'failed' ? diagnostic : progress)(`${status === 'failed' ? 'FAIL' : 'SKIP'} ${id}: ${reason}`);
            return;
        }

        progress(`Starting ${id}`);
        const startedAt = now();
        let message;
        try {
            message = await routes.get(id)();
        } catch (error) {
            const reason = error?.message || String(error);
            counts.failed++;
            results.push({id, status: 'failed', elapsedMs: Math.round(now() - startedAt), reason});
            diagnostic(`FAIL ${id}: ${error?.stack || reason}`);
            return;
        }
        counts.passed++;
        results.push({id, status: 'passed', elapsedMs: Math.round(now() - startedAt), message});
        progress(`PASS ${id}: ${message}`);
    };
    await execute(async () => {
        for (const id of selection) await runRoute(id);
    });

    if (json) log(JSON.stringify({boardPin, counts, results}, null, 2));
    else log(`${results.length} routes: ${counts.passed} passed, ${counts.failed} failed, ${counts.skipped} skipped`);
    return counts.failed ? 1 : 0;
}
