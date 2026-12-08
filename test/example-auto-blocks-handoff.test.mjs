import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../overlay/scratch-gui/src/containers/lazy-pseudocode-importer.jsx',
    import.meta.url), 'utf8');
// Execute the shipped host lifecycle and handlers, stopping before JSX render.
const declaration = source.slice(source.indexOf('class LazyPseudocodeImporter'), source.indexOf('    render () {'));
const fixture = () => {
    const events = new EventTarget();
    class Component {
        constructor (props) { this.props = props; }
        setState (patch) { this.state = {...this.state, ...(typeof patch === 'function' ? patch(this.state) : patch)}; }
    }
    const Host = new Function('React', 'createLazyImporter', 'window', 'CustomEvent',
        `${declaration}}\nreturn LazyPseudocodeImporter;`)(
        {Component}, () => () => null, events, CustomEvent);
    const host = new Host({isVisible: false, vm: {runtime: {}}});
    host.componentDidMount();
    const send = detail => events.dispatchEvent(new CustomEvent('bw-load-pseudocode', {detail}));
    return {host, events, send};
};

test('ordinary startup and malformed handoffs keep Code lazy', () => {
    const {host, send} = fixture();
    assert.equal(host.state.activated, false);
    send({source: 'sim-lab'});
    assert.equal(host.state.activated, false);
    host.componentWillUnmount();
});

test('cold example selection wakes Code and replays only the latest program once ready', () => {
    const {host, events, send} = fixture();
    const received = [];
    send({code: 'first'});
    send({code: 'latest', source: 'sim-lab:example'});
    assert.equal(host.state.activated, true);
    events.addEventListener('bw-load-pseudocode', e => received.push(e.detail));
    host.handleImporterReady();
    host.handleImporterReady();
    assert.deepEqual(received, [{code: 'latest', source: 'sim-lab:example'}]);
    send({code: 'already mounted'});
    host.handleImporterReady();
    assert.deepEqual(received.map(d => d.code), ['latest', 'already mounted']);
    host.componentWillUnmount();
});

test('a lazy chunk retry preserves the selected example and unmount removes its listener', () => {
    const {host, events, send} = fixture();
    send({code: 'pending'});
    host.handleRetry();
    const received = [];
    events.addEventListener('bw-load-pseudocode', e => received.push(e.detail.code));
    host.handleImporterReady();
    assert.deepEqual(received, ['pending']);
    host.componentWillUnmount();
    host.importerReady = false;
    send({code: 'after unmount'});
    assert.equal(host.pendingPseudocodeDetail, null);
});

test('superseded and closed handoffs release their loading callers', () => {
    const {host, send} = fixture();
    const completed = [];
    send({code: 'old', onComplete: result => completed.push(['old', result.ok])});
    send({code: 'new', onComplete: result => completed.push(['new', result.ok])});
    assert.deepEqual(completed, [['old', false]]);
    host.componentWillUnmount();
    assert.deepEqual(completed, [['old', false], ['new', false]]);
});

test('aborting a cold example completes it once and prevents replay', () => {
    const {host, events, send} = fixture();
    const abort = new AbortController();
    const completed = [];
    send({code: 'cancelled source', signal: abort.signal, onComplete: result => completed.push(result)});
    abort.abort();
    assert.equal(host.pendingPseudocodeDetail, null);
    events.addEventListener('bw-load-pseudocode', () => assert.fail('aborted source was replayed'));
    host.handleImporterReady();
    host.componentWillUnmount();
    assert.equal(completed.length, 1);
    assert.equal(completed[0].cancelled, true);
});

for (const invalidate of ['the owner stopped', 'the VM changed']) {
    test(`a queued example is discarded when ${invalidate}`, () => {
        const {host, events, send} = fixture();
        let current = true;
        let result;
        send({code: 'old source', isCurrent: () => current, onComplete: value => { result = value; }});
        if (invalidate === 'the VM changed') {
            const previous = host.props;
            host.props = {...previous, vm: {runtime: {}}};
            host.componentDidUpdate(previous);
        } else current = false;
        events.addEventListener('bw-load-pseudocode', () => assert.fail('old source was replayed'));
        host.handleImporterReady();
        assert.equal(result?.cancelled, true);
        host.componentWillUnmount();
    });
}

test('an editor load failure settles its caller and does not replay the failed request after retry', () => {
    const {host, events, send} = fixture();
    const completed = [];
    send({code: 'pending', onComplete: result => completed.push(result)});
    const error = new Error('Code failed to load');
    const logError = console.error;
    try {
        console.error = () => {};
        host.componentDidCatch(error, {});
    } finally { console.error = logError; }
    host.handleRetry();
    events.addEventListener('bw-load-pseudocode', () => assert.fail('failed request was replayed'));
    host.handleImporterReady();
    host.componentWillUnmount();
    assert.deepEqual(completed, [{ok: false, message: error.message}]);
});

test('a ready host leaves completion of an expired request to the mounted editor', () => {
    const {host, send} = fixture();
    host.handleImporterReady();
    send({code: 'expired', isCurrent: () => false, onComplete: () => assert.fail('lazy host also acknowledged the request')});
    assert.equal(host.pendingPseudocodeDetail, null);
    host.componentWillUnmount();
});
