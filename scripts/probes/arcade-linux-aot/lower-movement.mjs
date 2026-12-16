// SPDX-License-Identifier: BSD-3-Clause
import {readFileSync} from 'node:fs';

const argumentCounts = new Map([
    ['M', 2], ['L', 2], ['H', 1], ['V', 1], ['Q', 4], ['T', 2], ['C', 6], ['S', 4], ['A', 7], ['Z', 0]
]);
const coordinate = /^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:e[+-]?[0-9]+)?$/i;
let presets;

function movementPreset (name) {
    if (!presets) {
        const bundle = new URL('../../../packages/scratch-gui/static/makecode/arcade/target.json', import.meta.url);
        const source = JSON.parse(readFileSync(bundle, 'utf8')).bundledpkgs.game['animation.ts'];
        presets = new Map(Array.from(source.matchAll(/export const (\w+) = new PathPreset\("([^"]*)"\);/g),
            ([, key, path]) => [key, path]));
    }
    return presets.get(name);
}

export function lowerMovementPath (node, ts, {name, call, refuse}) {
    let path;
    if (ts.isStringLiteralLike(node)) {
        path = node.text;
    } else if (ts.isCallExpression(node) && name(node.expression) === 'animation.animationPresets') {
        const [preset] = call(node, 1);
        const key = /^animation\.(\w+)$/.exec(name(preset))?.[1];
        path = key && movementPreset(key);
        if (!path) refuse(preset, 'Use a movement preset from the bundled MakeCode Arcade SDK.');
    } else {
        refuse(node, 'Use a literal Arcade movement path or animation.animationPresets.');
    }

    // The pinned SDK reads space-separated command and coordinate tokens.
    const tokens = path.split(' ').filter(Boolean);
    if (!tokens.length) refuse(node, 'Use at least one Arcade movement path command.');
    const commands = [];
    let hasControl = false;
    for (let index = 0; index < tokens.length;) {
        const spelling = tokens[index++];
        const command = spelling.toUpperCase();
        const count = argumentCounts.get(command);
        if (count === undefined || (spelling !== command && spelling !== command.toLowerCase())) {
            refuse(node, `Unknown Arcade movement path command “${spelling}”.`);
        }
        if ((command === 'S' || command === 'T') && !hasControl) {
            refuse(node, `Arcade movement command “${spelling}” needs a preceding curve.`);
        }
        const args = tokens.slice(index, index + count);
        if (args.length !== count || args.some(arg => !coordinate.test(arg) || !Number.isFinite(Number(arg)))) {
            refuse(node, `Arcade movement command “${spelling}” requires ${count} finite coordinates.`);
        }
        commands.push(`{'${command}', ${command !== spelling}, {${args.length ? args.map(Number).join(', ') : '0'}}}`);
        // The SDK parses arc nodes but does not execute them or clear their incoming control point.
        if (command !== 'A') hasControl = ['Q', 'T', 'C', 'S'].includes(command);
        index += count;
    }
    return commands;
}
