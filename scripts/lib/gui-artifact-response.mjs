import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// HEAD proves resource metadata only. It cannot attest bytes, and it must not
// be counted as a JavaScript/SDK body observed by the production browser.
export async function inspectGuiArtifactResponse(response, {name, sha256, bytes}) {
    assert.match(sha256 || '', /^[0-9a-f]{64}$/, `Unlisted production asset ${name}`);
    assert.ok(Number.isSafeInteger(bytes) && bytes >= 0, `Missing admitted artifact length ${name}`);
    const method = response.request().method();
    assert.equal(response.status(), 200, `Production asset ${method} ${name} must succeed`);
    if (method === 'HEAD') {
        const headers = await response.allHeaders();
        assert.match(headers['content-length'] || '', /^\d+$/, `HEAD ${name} must report its resource length`);
        const contentLength = Number(headers['content-length']);
        assert.ok(Number.isSafeInteger(contentLength), `HEAD ${name} resource length must be an exact safe integer`);
        const contentEncoding = headers['content-encoding'] || 'identity';
        if (contentEncoding === 'identity') assert.equal(contentLength, bytes, `HEAD ${name} must match admitted artifact length`);
        return {name, method, status: 200, contentLength, contentEncoding};
    }
    assert.equal(method, 'GET', `Unexpected production asset method ${method} ${name}`);
    const body = await response.body();
    assert.equal(body.length, bytes, `Actual served production asset ${name} must match admitted length`);
    const observed = createHash('sha256').update(body).digest('hex');
    assert.equal(observed, sha256, `Actual served production asset ${name} must match admitted artifact bytes`);
    return {name, method, status: 200, sha256: observed, bytes: body.length};
}

// Production JavaScript and the Arcade SDK target bundle, named the way the
// admitted receipt inventories them (path below the served build root).
export function guiArtifactName(requestUrl, base) {
    const url = new URL(requestUrl), prefix = new URL(base);
    if (url.origin !== prefix.origin || !(/\.js$/.test(url.pathname) || /\/makecode\/arcade\/target\.json$/.test(url.pathname))) return null;
    return decodeURIComponent(url.pathname.slice(prefix.pathname.endsWith('/') ? prefix.pathname.length : prefix.pathname.lastIndexOf('/') + 1));
}

// Attest bodies only once the browser reports the load complete. Reading the
// body at the 'response' event waits for a completion that may never come: a
// Web Worker terminated mid-download (the MakeCode compiler worker fetches
// target.json and importScripts pxtworker.js) leaves Playwright's response
// unfinished, and response.body() has no timeout, so it stays pending for as
// long as the page lives. A gate awaiting it hangs silently until the CI job
// is cancelled. A load that never completed delivered nothing the page could
// run; it is recorded as unfinished, not attested and not hidden.
export function trackGuiArtifactResponses({base, receipt, report, inspect = inspectGuiArtifactResponse}) {
    const pending = new Map();
    let next = 0;
    const track = (name, run) => {
        const key = ++next;
        const check = run().then(observed => {
            if (observed.method === 'HEAD') (report.bundleHeaders ||= []).push(observed);
            else report.bundleObservations.push(observed);
        }).catch(error => { (report.bundleFailures ||= []).push(`${name}: ${String(error)}`); })
            .finally(() => pending.delete(key));
        pending.set(key, {name, check});
    };
    const expectation = name => ({name, sha256: receipt.assets[name], bytes: receipt.assetBytes[name]});
    const attach = page => {
        // HEAD carries metadata only and is read from its headers; the app
        // may abandon it once they arrive, so it never has to finish.
        page.on('response', response => {
            if (response.request().method() !== 'HEAD') return;
            const name = guiArtifactName(response.url(), base);
            if (name !== null) track(name, () => inspect(response, expectation(name)));
        });
        page.on('requestfinished', request => {
            if (request.method() === 'HEAD') return;
            const name = guiArtifactName(request.url(), base);
            if (name === null) return;
            track(name, async () => {
                const response = await request.response();
                assert.ok(response, `Finished production asset ${request.method()} ${name} must have a response`);
                return inspect(response, expectation(name));
            });
        });
        page.on('requestfailed', request => {
            if (request.method() === 'HEAD') return;
            const name = guiArtifactName(request.url(), base);
            if (name !== null) (report.bundleUnfinished ||= []).push({name, method: request.method(), failure: request.failure()?.errorText ?? null});
        });
    };
    // Settle every check started so far. A finished load's body is already in
    // the browser, so this is one protocol read per asset; the deadline only
    // turns an unexpected stall into a failure that names the asset.
    const drain = async ({timeout = 60000} = {}) => {
        const waiting = [...pending.values()];
        if (!waiting.length) return;
        let timer;
        const expired = new Promise(resolve => { timer = setTimeout(resolve, timeout, 'expired'); });
        try {
            if (await Promise.race([Promise.allSettled(waiting.map(entry => entry.check)), expired]) === 'expired') {
                throw new Error(`Production asset body checks did not settle within ${timeout} ms: ` +
                    [...pending.values()].map(entry => entry.name).join(', '));
            }
        } finally { clearTimeout(timer); }
    };
    return {attach, drain, pendingNames: () => [...pending.values()].map(entry => entry.name)};
}
