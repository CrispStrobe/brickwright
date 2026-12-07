import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';

const root = join(import.meta.dirname, '..');
const requireGui = createRequire(join(root, 'packages/scratch-gui/package.json'));
const circuit = readFileSync(join(root,
    'overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx'), 'utf8');

test('the debugger and designer keep one identity while their right-pane slots change', () => {
    // f9bd52e2a: the Code-tab debugger dock passes renderDebugPanel(true) (projectRunInDebugger, a
    // plain prop on the same DebugPanel element), so the panel's identity is still the portal key.
    const portal = /ReactDOM\.createPortal\(\s*this\.renderDebugPanel\((?:true|debuggerDock)?\),\s*this\._ensureDebugHost\(\),\s*'([^']+)'\s*\)/g;
    const keys = [...circuit.matchAll(portal)].map(match => match[1]);
    assert.deepEqual(keys, ['debug-panel', 'debug-panel', 'debug-panel'],
        'every tab layout must render the debugger into the same keyed portal');
    const designerKeys = [...circuit.matchAll(/ReactDOM\.createPortal\(content, designerHost, '([^']+)'\)/g)]
        .map(match => match[1]);
    assert.deepEqual(designerKeys, ['circuit-designer']);
    const start = circuit.indexOf('if (!Designer) {');
    const loading = circuit.slice(start, circuit.indexOf('const dock =', start));
    assert.match(loading, /ReactDOM\.createPortal\(\s*this\.renderDebugPanel\(\)/,
        'loading the designer must not unmount a running debugger');
    assert.match(loading, /this\.state\.machineBooted \|\| stcDrives\(stc\)/,
        'the loading view must keep a live machine without eagerly mounting an idle debugger');

    // React reconciles sibling arrays by key. Model the three actual sibling
    // layouts, including the Circuit layout's extra stage portal slot, with
    // a live child whose unmount would destroy a machine runner.
    // Legacy jsdom leaves a timer open on this Node release, so run the DOM
    // reconciliation in a bounded child and exit once its assertions finish.
    const script = `
        const assert = require('node:assert/strict');
        const document = require(${JSON.stringify(requireGui.resolve('jsdom'))})
            .jsdom('<div id="app"></div><div id="debug-host"></div>');
        globalThis.window = document.defaultView;
        globalThis.document = document;
        Object.defineProperty(globalThis, 'navigator',
            {value: document.defaultView.navigator, configurable: true});
        const React = require(${JSON.stringify(requireGui.resolve('react'))});
        const ReactDOM = require(${JSON.stringify(requireGui.resolve('react-dom'))});
        const app = document.getElementById('app');
        const host = document.getElementById('debug-host');
        const designerHost = document.createElement('div');
        let mounts = 0, unmounts = 0;
        let designerMounts = 0, designerUnmounts = 0;
        class ZoomedCanvas extends React.Component {
            constructor(props) { super(props); this.state = {zoom: 175}; }
            componentDidMount() { designerMounts++; }
            componentWillUnmount() { designerUnmounts++; }
            render() { return React.createElement('span', null, this.state.zoom + '%'); }
        }
        class LiveRunner extends React.Component {
            componentDidMount() { mounts++; }
            componentWillUnmount() { unmounts++; }
            render() { return React.createElement('span', null, 'guest still running'); }
        }
        const view = mode => {
            const panel = ReactDOM.createPortal(React.createElement(LiveRunner), host,
                ${JSON.stringify(keys[0])});
            const designer = ReactDOM.createPortal(
                React.createElement(ZoomedCanvas), designerHost, ${JSON.stringify(designerKeys[0])});
            const face = React.createElement('div', {key: mode,
                ref: el => { if (el) el.appendChild(designerHost); }}, mode);
            return React.createElement(React.Fragment, null,
                ...(mode === 'loading' ? [face, panel] : [face, null, designer, panel]));
        };
        for (const mode of ['loading', 'design', 'debugger', 'controller', 'design', 'circuit']) {
            ReactDOM.render(view(mode), app);
            assert.equal(host.textContent, 'guest still running');
            assert.equal(mounts, 1, 'runner remounted entering ' + mode);
            assert.equal(unmounts, 0, 'runner stopped entering ' + mode);
            if (mode !== 'loading') {
                assert.equal(designerHost.textContent, '175%');
                assert.equal(designerMounts, 1, 'designer remounted entering ' + mode);
                assert.equal(designerUnmounts, 0, 'designer lost its camera entering ' + mode);
            }
        }
        ReactDOM.unmountComponentAtNode(app);
        assert.equal(unmounts, 1);
        assert.equal(designerUnmounts, 1);
        document.defaultView.close();
        process.exit(0);
    `;
    execFileSync(process.execPath, ['-e', script], {timeout: 45000, stdio: 'pipe'});
});
