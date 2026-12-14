// SPDX-License-Identifier: BSD-3-Clause
import SB3Creator from './sb3-creator-register-art.js';
import {loadSb3} from './sb3-creator-game-export.js';

class GameSourceCreator extends SB3Creator {
    blockLines = {};
    assetLines = {};

    generateId () {
        const id = 'source-' + this.usedIds.size;
        this.usedIds.add(id);
        this.blockLines[id] = this._lineIndex + 1;
        return id;
    }

    generateAssetId () {
        const id = this.usedIds.size.toString(16).padStart(32, '0');
        this.usedIds.add(id);
        this.assetLines[id] = this._lineIndex;
        return id;
    }

    // References to existing costumes and sounds resolve after the saved
    // media has been attached to the newly parsed targets.
    validateReferences () {}

    validateGameReferences () {
        super.validateReferences();
    }
}

const mediaEntry = (descriptor, entries) => ({descriptor, entries});
const targetKey = target => target.isStage ? '\0stage' : target.name;

function applyMedia (generated, live, key, files, liveFiles, hasRecipe) {
    const authored = generated[key] || [];
    const retained = (live?.[key] || []).map(descriptor => mediaEntry(descriptor, liveFiles));
    if (!retained.length) return authored.map(descriptor => mediaEntry(descriptor, files));

    // An explicit SHAPE replaces the base costume, even when it was
    // renamed in the paint editor. Extra declarations replace by name.
    const [base, ...declared] = authored;
    if (key === 'costumes' && base?._shapeSpec) retained[0] = mediaEntry(base, files);
    const names = new Set();
    for (const descriptor of declared) {
        const matches = retained.flatMap((entry, index) => entry.descriptor.name === descriptor.name ? [index] : []);
        if (names.has(descriptor.name) || matches.length > 1) {
            throw new Error(`Ambiguous ${key === 'costumes' ? 'costume' : 'sound'} “${descriptor.name}” on ${generated.name}.`);
        }
        names.add(descriptor.name);
        if (!matches.length) retained.push(mediaEntry(descriptor, files));
        else if (hasRecipe(descriptor)) retained[matches[0]] = mediaEntry(descriptor, files);
    }
    return retained;
}

export async function buildPseudocodeGameSource (code, live) {
    const creator = new GameSourceCreator();
    const project = creator.parse(code);
    const lines = code.split(/\r\n?|\n/);
    if (project.stc?.device || project.boards?.length || project.crispbasicSource) {
        throw new Error('This game export requires Scratch Stage Pseudocode.');
    }
    const generated = await loadSb3(await (await creator.generateSB3()).arrayBuffer());
    const liveTargets = new Map();
    for (const target of live.project.targets) {
        const key = targetKey(target);
        if (liveTargets.has(key)) liveTargets.set(key, null);
        else liveTargets.set(key, target);
    }
    const files = Object.create(null);
    const issues = [];
    const blockLines = {};
    for (const target of project.targets) {
        const previous = liveTargets.get(targetKey(target));
        if (previous === null) throw new Error(`Several current targets are named “${target.name}”. Rename them before exporting.`);
        for (const key of ['costumes', 'sounds']) {
            const hasRecipe = key === 'costumes' ?
                descriptor => creator.tokenizeCostumeSpec(descriptor._spec || '').length > 1 :
                descriptor => /^\s*SOUND\s+.+?\s+\d+\s*$/i.test(
                    creator.stripComment(lines[creator.assetLines[descriptor.assetId]] || ''));
            const media = applyMedia(target, previous, key, generated.files, live.files, hasRecipe);
            target[key] = media.map(({descriptor, entries}) => {
                const path = descriptor.md5ext || `${descriptor.assetId}.${descriptor.dataFormat}`;
                const bytes = entries[path];
                if (!bytes?.byteLength) issues.push(`${target.name} · missing ${key === 'costumes' ? 'costume' : 'sound'} “${descriptor.name}”`);
                else if (files[path] && files[path] !== bytes &&
                    (files[path].length !== bytes.length || bytes.some((byte, index) => files[path][index] !== byte))) {
                    issues.push(`${target.name} · conflicting media bytes for “${descriptor.name}”`);
                } else files[path] = bytes;
                return descriptor;
            });
        }
        target.currentCostume = Math.max(0, Math.min(previous?.currentCostume || 0, target.costumes.length - 1));
        for (const id of Object.keys(target.blocks)) blockLines[id] = creator.blockLines[id];
    }
    creator.validateGameReferences();
    const {errors, parsingWarnings} = creator.validate();
    const diagnostics = [...new Set([...issues, ...errors, ...parsingWarnings])];
    if (diagnostics.length) throw new Error(diagnostics.join('\n'));
    return {project, files, blockLines};
}
