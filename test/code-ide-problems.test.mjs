// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const gui = createRequire(process.env.BW_INTEGRATED_ROOT ?
    pathToFileURL(resolve(process.env.BW_INTEGRATED_ROOT, 'package.json')) :
    new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = gui('react'), {create, act} = gui('react-test-renderer');
const code = gui('@babel/core').transformSync(readFileSync(new URL(
    '../overlay/scratch-gui/src/components/tw-pseudocode/code-ide-problems.jsx', import.meta.url), 'utf8'), {
    filename: 'code-ide-problems.jsx', babelrc: false, configFile: false,
    presets: [gui.resolve('@babel/preset-react')],
    plugins: [gui.resolve('@babel/plugin-transform-modules-commonjs')]
}).code;
const module = {exports: {}};
new Function('require', 'module', 'exports', code)(gui, module, module.exports);
const Problems = module.exports.default;
const words = node => typeof node === 'string' ? node : (node?.children || []).map(words).join(' ');

const example = (patch = {}) => ({id: 'conversion-1', sourceIdentity: 'source-1', language: 'python',
    producer: 'python-to-blocks', severity: 'error', message: 'Floor division is not supported by this conversion.',
    code: 'python-floor-division', sourceKind: 'authored', filename: 'editor.py', line: 2, column: 7,
    from: 15, to: 17, ...patch});

function fixture (properties = {}) {
    const selected = [];
    let renderer;
    let props = {locale: 'en', problems: [example()], batchId: 1, onSelect: row => selected.push(row), ...properties};
    const update = patch => {
        props = {...props, ...patch};
        act(() => {
            const element = React.createElement(Problems, props);
            if (renderer) renderer.update(element);
            else renderer = create(element);
        });
    };
    update({});
    const find = id => renderer.root.findByProps({'data-testid': id});
    return {selected, update, find, root: () => renderer.root, json: () => renderer.toJSON(),
        close: () => act(() => renderer.unmount())};
}

test('Problems names the producer and navigates only validated ranges with native buttons', () => {
    const source = example();
    const external = example({id: 'library-error', filename: 'lib.bas', from: null, to: null,
        producer: 'crispbasic-compiler', message: 'A library could not be compiled.'});
    const generated = example({id: 'generated-error', sourceKind: 'generated', producer: 'generated-c', filename: 'generated.c',
        from: null, to: null, message: 'Generated output failed.'});
    const f = fixture({problems: [source, external, generated]});
    try {
        const link = f.find('bw-code-problem-link');
        assert.equal(link.type, 'button');
        assert.equal(link.props.type, 'button');
        assert.match(words(link), /Error\s*:.*Floor division/);
        assert.match(words(link), /Python → Blocks conversion/);
        assert.match(words(link), /editor\.py.*Line 2, column 7.*python-floor-division/);
        act(() => { link.props.onClick(); });
        assert.deepEqual(f.selected, [source], 'the exact published row reaches the editor bridge');
        const messages = f.root().findAllByProps({'data-testid': 'bw-code-problem-message'});
        assert.equal(messages.length, 2);
        assert.ok(messages.every(node => node.type === 'div' && node.props.onClick === undefined));
        assert.match(words(messages[1]), /Generated C build.*Generated source.*generated\.c/);
        const toggle = f.find('bw-code-problems-toggle');
        assert.equal(toggle.props['aria-expanded'], true);
        assert.equal(f.root().findByType('ul').props.id, toggle.props['aria-controls']);
        assert.match(words(toggle), /3 errors/);
    } finally { f.close(); }
});

test('Problems collapse survives rerenders and reopens only for a new nonempty result', () => {
    const f = fixture();
    try {
        act(() => f.find('bw-code-problems-toggle').props.onClick());
        assert.equal(f.find('bw-code-problems-toggle').props['aria-expanded'], false);
        assert.equal(f.root().findByType('ul').props.hidden, true);
        f.update({onSelect () {}});
        assert.equal(f.find('bw-code-problems-toggle').props['aria-expanded'], false);
        f.update({problems: [example({id: 'next'})], batchId: 2});
        assert.equal(f.find('bw-code-problems-toggle').props['aria-expanded'], true);
        assert.equal(f.root().findByType('ul').props.hidden, false);
        f.update({problems: []});
        assert.equal(f.json(), null, 'an empty result uses no editor height');
        f.update({problems: [example({id: 'after-empty'})]});
        assert.equal(f.find('bw-code-problems-toggle').props['aria-expanded'], true);
    } finally { f.close(); }
});

test('Problems localizes labels and announces concise severity counts', () => {
    const f = fixture({locale: 'de-DE', problems: [example(), example({id: 'warning', severity: 'warning'}),
        example({id: 'info', severity: 'info'}), example({id: 'hint', severity: 'hint'})]});
    try {
        assert.equal(f.find('bw-code-problems').props['aria-label'], 'Probleme');
        const status = f.root().findByProps({role: 'status'});
        assert.equal(status.props['aria-live'], 'polite');
        assert.equal(status.props['aria-atomic'], 'true');
        assert.equal(words(status), '1 Fehler · 1 Warnung · 2 Hinweise');
        const links = f.root().findAllByProps({'data-testid': 'bw-code-problem-link'});
        assert.match(words(links[0]), /Python → Blöcke: Umwandlung.*Zeile 2, Spalte 7/);
        assert.equal(f.root().findAllByProps({role: 'alert'}).length, 0, 'long messages are not a repeated alert region');
        f.update({problems: [example({producer: 'generated-c'}), example({id: 'conversion', producer: 'to-blocks'})]});
        const builds = f.root().findAllByProps({'data-testid': 'bw-code-problem-link'});
        assert.match(words(builds[0]), /Erstellen des erzeugten C-Codes/);
        assert.match(words(builds[1]), /Umwandlung in Blöcke/);
    } finally { f.close(); }
});

test('Problems keeps unlocated messages readable and never invents navigation', () => {
    const problems = [{id: 'network', severity: 'error', message: '<script>not executable</script>',
        producer: 'compiler service', from: null, to: null}, example({id: 'backward', from: 8, to: 7}),
        example({id: 'negative', from: -1}), example({id: 'text-offset', from: '2'})];
    const f = fixture({problems, batchId: undefined});
    try {
        assert.equal(f.root().findAllByProps({'data-testid': 'bw-code-problem-link'}).length, 0);
        assert.equal(f.root().findAllByType('script').length, 0);
        const messages = f.root().findAllByProps({'data-testid': 'bw-code-problem-message'});
        assert.match(words(messages[0]), /<script>not executable<\/script>/);
        assert.doesNotMatch(words(messages[0]), /Line/);
        assert.match(words(messages[0]), /Build/);
        assert.doesNotMatch(words(messages[0]), /compiler service/);
        act(() => f.find('bw-code-problems-toggle').props.onClick());
        f.update({problems: [example()]});
        assert.equal(f.find('bw-code-problems-toggle').props['aria-expanded'], true,
            'without an explicit batch id, a fresh array denotes the next result');
    } finally { f.close(); }
});
