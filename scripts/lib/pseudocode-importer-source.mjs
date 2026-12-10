// SPDX-License-Identifier: BSD-3-Clause
/**
 * The Code tab's PseudocodeImporter class as one source text.
 *
 * Its async action methods (run, compile, flash, export…) live in
 * pseudocode-importer-actions.jsx, so the tab's first paint neither downloads
 * nor parses them. They moved verbatim; the importer keeps one forwarding stub
 * per method. Source tests and harnesses that read or extract class methods use
 * readPseudocodeImporterSource(), which puts each method back in place of its
 * stub, so they see the class as the browser runs it.
 */
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const root = new URL('../../', import.meta.url);
const guiRequire = createRequire(new URL('packages/scratch-gui/package.json', root));

export const PSEUDOCODE_DIR = new URL('overlay/scratch-gui/src/components/tw-pseudocode/', root);
export const IMPORTER_FILE = 'pseudocode-importer.jsx';
export const IMPORTER_ACTIONS_FILE = 'pseudocode-importer-actions.jsx';
export const IMPORTER_ACTIONS_OBJECT = 'pseudocodeImporterActions';

/** The importer's stub line for a moved method. */
export const importerActionStub = name =>
    `    ${name} (...args) { return importerAction(this, '${name}', args); }`;

const parse = text => guiRequire('@babel/parser').parse(text, {sourceType: 'module', plugins: ['jsx']});

/**
 * Each moved method's text, keyed by name: its leading comments and the method,
 * exactly the span its stub replaced in the importer.
 */
export const importerActionRegions = actionsText => {
    const ast = parse(actionsText);
    const declaration = ast.program.body.find(node => node.type === 'VariableDeclaration' &&
        node.declarations[0]?.id?.name === IMPORTER_ACTIONS_OBJECT);
    const object = declaration?.declarations[0].init;
    if (object?.type !== 'ObjectExpression') throw new Error(`${IMPORTER_ACTIONS_OBJECT} is not an object literal`);
    const regions = new Map();
    let previousEnd = object.start + 1;
    for (const property of object.properties) {
        if (property.type !== 'ObjectMethod' || property.computed || !property.async) {
            throw new Error(`${IMPORTER_ACTIONS_OBJECT} holds a member that is not an async method`);
        }
        const start = actionsText.indexOf('\n', previousEnd) + 1;
        regions.set(property.key.name, actionsText.slice(start, property.end));
        previousEnd = property.end;
    }
    return regions;
};

export const readImporterSources = (directory = PSEUDOCODE_DIR) => ({
    importer: readFileSync(new URL(IMPORTER_FILE, directory), 'utf8'),
    actions: readFileSync(new URL(IMPORTER_ACTIONS_FILE, directory), 'utf8')
});

/** The importer with every stub replaced by the method it forwards to. */
export const joinImporterSources = ({importer, actions}) => {
    let joined = importer;
    for (const [name, region] of importerActionRegions(actions)) {
        const stub = importerActionStub(name);
        const at = joined.indexOf(stub);
        if (at < 0 || joined.indexOf(stub, at + 1) >= 0) throw new Error(`expected one importer stub for ${name}`);
        joined = joined.slice(0, at) + region + joined.slice(at + stub.length);
    }
    return joined;
};

export const readPseudocodeImporterSource = (directory = PSEUDOCODE_DIR) =>
    joinImporterSources(readImporterSources(directory));
