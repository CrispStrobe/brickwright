// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// A virtual HTTP endpoint: a `fetch` double that answers the requests an extension sends to a brick
// or a bridge on the network (ev3dev's on-brick server, the Powered Up / BOOST HTTP bridge), from a
// handler in the page, so the Robot Lab's virtual brick is what answers. Every other URL goes to the
// fetch that was there before.
//
// The CrispStrobe extensions call `Scratch.fetch`, which lite's adapter forwards to the global fetch
// (overlay/scratch-vm/src/extensions/crispstrobe/adapter.js), so the double is installed on the host's
// `fetch`. It honours an AbortSignal (ev3dev's fetchWithTimeout aborts after its timeout).

import {createHostPropertyLeases} from './host-property-lease.js';
import {findVirtualEndpoint} from './virtual-endpoint-scope.js';

const endpoints = [];
const acquireFetch = createHostPropertyLeases();
const abortError = () => new DOMException('The virtual connection was closed.', 'AbortError');

const removeEndpoint = entry => {
    if (!entry.active) return;
    entry.active = false;
    const i = endpoints.indexOf(entry);
    if (i >= 0) endpoints.splice(i, 1);
    for (const cancel of [...entry.pending]) cancel();
};

const loopback = host => ['localhost', '127.0.0.1', '[::1]', '::1'].includes(host);

/**
 * @param {{host?: string, port: number, protocols?: string[],
 *          handle: (request: {method: string, url: URL, path: string, query: URLSearchParams,
 *                             headers: object, body: string|null, json: () => any}) => any}} endpoint
 *   host defaults to loopback; handle returns {status?, json?, body?} (or a Promise of one)
 * @param {{scopeHost?: object}} [options] restrict this endpoint to wrappers on one host
 * @returns {() => void} the removal
 */
export const registerVirtualHttp = (endpoint, {scopeHost} = {}) => {
    if (!endpoint || !Number.isInteger(endpoint.port) || endpoint.port < 1 || endpoint.port > 65535 || typeof endpoint.handle !== 'function') {
        throw new TypeError('a virtual HTTP endpoint needs a port and handle()');
    }
    if (endpoint.matches !== undefined && typeof endpoint.matches !== 'function') {
        throw new TypeError('a virtual HTTP endpoint path matcher must be a function');
    }
    const entry = {endpoint, scopeHost, active: true, pending: new Set()};
    endpoints.push(entry);
    return () => removeEndpoint(entry);
};

export const clearVirtualHttpForTest = () => { for (const entry of [...endpoints]) removeEndpoint(entry); };

const httpEntryFor = (value, scopeHost) => {
    let url;
    try { url = new URL(String(value)); } catch { return null; }
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    const port = Number(url.port || (url.protocol === 'https:' ? 443 : 80));
    return findVirtualEndpoint(endpoints, scopeHost, e => e.port === port && (e.host ? e.host === url.hostname : loopback(url.hostname)) &&
        (!e.protocols || e.protocols.includes(url.protocol.slice(0, -1))) && (!e.matches || e.matches(url)));
};

export const httpEndpointFor = (value, scopeHost) => httpEntryFor(value, scopeHost)?.endpoint || null;

const readBody = async (request, signal) => {
    if (!request.body) return null;
    const reader = request.body.getReader();
    const cancel = () => { reader.cancel(signal.reason).catch(() => {}); };
    const decoder = new TextDecoder();
    const chunks = [];
    signal.addEventListener('abort', cancel, {once: true});
    try {
        signal.throwIfAborted();
        for (;;) {
            const {done, value} = await reader.read();
            signal.throwIfAborted();
            if (done) break;
            chunks.push(decoder.decode(value, {stream: true}));
        }
        chunks.push(decoder.decode());
        return chunks.join('');
    } finally {
        signal.removeEventListener('abort', cancel);
        reader.releaseLock();
    }
};

const toResponse = (reply, method) => {
    const status = reply?.status ?? 200;
    const headers = new Headers(reply?.headers);
    const json = reply?.json !== undefined;
    if (json && !headers.has('content-type')) headers.set('content-type', 'application/json');
    const withoutBody = method === 'HEAD' || [204, 205, 304].includes(status);
    const content = withoutBody ? null : json ? JSON.stringify(reply.json) : reply?.body ?? null;
    return new Response(content, {status, headers, statusText: reply?.statusText});
};

/** Wraps host.fetch. Returns a restore. */
export const installVirtualFetch = ({host = typeof window === 'undefined' ? globalThis : window} = {}) => {
    return acquireFetch(host, 'fetch', (before, active, onRelease) => {
        const pending = new Set();
        onRelease(() => { for (const cancel of [...pending]) cancel(); });
        const wrapped = async function fetch (...args) {
            const [input, init] = args;
            const href = typeof input === 'string' || input instanceof URL ? String(input) : input?.url;
            const entry = active() ? httpEntryFor(href, host) : null;
            if (!entry) {
                if (typeof before !== 'function') throw new TypeError('fetch failed');
                return before.apply(host, args);
            }
            if (!entry.active || !active()) throw abortError();
            const incoming = new Request(input, init);
            incoming.signal.throwIfAborted();
            const controller = new AbortController();
            const {signal} = controller;
            const cancel = () => controller.abort(abortError());
            const onInputAbort = () => controller.abort(incoming.signal.reason);
            let stopWaiting;
            const stopped = new Promise((resolve, reject) => {
                stopWaiting = () => reject(signal.reason);
            });
            signal.addEventListener('abort', stopWaiting, {once: true});
            incoming.signal.addEventListener('abort', onInputAbort, {once: true});
            entry.pending.add(cancel);
            pending.add(cancel);
            try {
                const answer = Promise.resolve().then(async () => {
                    if (!entry.active || !active()) throw abortError();
                    signal.throwIfAborted();
                    const body = typeof init?.body === 'string' ? init.body : incoming.body ? await readBody(incoming, signal) : null;
                    if (!entry.active || !active()) throw abortError();
                    signal.throwIfAborted();
                    const url = new URL(incoming.url);
                    return entry.endpoint.handle({
                        method: incoming.method, url, path: url.pathname, query: url.searchParams,
                        headers: Object.fromEntries(incoming.headers), body, signal,
                        json: () => (body ? JSON.parse(body) : null)
                    });
                });
                const reply = await Promise.race([answer, stopped]);
                const response = toResponse(reply, incoming.method);
                signal.throwIfAborted();
                if (!entry.active || !active()) throw abortError();
                return response;
            } finally {
                entry.pending.delete(cancel);
                pending.delete(cancel);
                signal.removeEventListener('abort', stopWaiting);
                incoming.signal.removeEventListener('abort', onInputAbort);
            }
        };
        wrapped.__brickwrightVirtualHttp = true;
        return wrapped;
    });
};
