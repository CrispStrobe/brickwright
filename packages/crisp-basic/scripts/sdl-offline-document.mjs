// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {channel} from 'node:diagnostics_channel';

export function verifyOfflineDocument(network, url, engine) {
    assert.deepEqual(network.received, [{method: 'GET', path: '/'}],
        'the bundle server must receive exactly one GET for the document');
    assert.deepEqual(network.navigations, [url], 'the browser must commit one top-level document');
    const expected = {url, method: 'GET', type: 'document', mainNavigation: true, loading: true};
    assert.ok(network.requests.length > 0, 'the initial document request must be visible');
    for (const request of network.requests) {
        assert.deepEqual(request, expected, 'only the initial main-document navigation may request HTTP');
    }
    // WebKit reports COOP navigations across a process swap. Its provisional
    // page can announce that same navigation again. A second wire GET or a
    // second committed navigation above still fails, even at the identical URL.
    const limit = engine === 'webkit' ? 2 : 1;
    assert.ok(network.requests.length <= limit, 'unexpected number of initial document request events');
}

export function observeOfflineDocument(page, server, record) {
    const network = {received: [], navigations: [], requests: []};
    record.network = network; // Retain all observations in failed receipts too.
    let loading = true;
    const requests = channel('http.server.request.start');
    const receive = ({request}) => {
        if (request.socket.localPort === server.port)
            network.received.push({method: request.method, path: request.url});
    };
    requests.subscribe(receive);
    page.once('close', () => requests.unsubscribe(receive));
    page.on('framenavigated', frame => {
        if (frame === page.mainFrame()) network.navigations.push(frame.url());
    });
    page.on('request', request => {
        if (!/^https?:/.test(request.url())) return;
        network.requests.push({url: request.url(), method: request.method(), type: request.resourceType(),
            mainNavigation: request.isNavigationRequest() && request.frame() === page.mainFrame(), loading});
    });
    return {
        async load() {
            await page.goto(server.url);
            loading = false;
        },
        verify(engine) { verifyOfflineDocument(network, server.url, engine); }
    };
}
