// SPDX-License-Identifier: BSD-3-Clause
import {createRequire} from 'node:module';

const requireGui = createRequire(new URL('../../../packages/scratch-gui/package.json', import.meta.url));
const ts = requireGui('typescript');

const BUTTONS = new Map([
    ['controller.left.onEvent', 'left'], ['controller.right.onEvent', 'right'],
    ['controller.A.onEvent', 'a']
]);

export function lowerArcadeProbe (source, filename = 'game.ts') {
    const file = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const at = position => {
        const {line, character} = file.getLineAndCharacterOfPosition(position);
        return `${filename}:${line + 1}:${character + 1}`;
    };
    const refuse = (node, message) => { throw new Error(`${at(node.getStart(file))} ${message}`); };
    if (file.parseDiagnostics.length) {
        throw new Error(file.parseDiagnostics.map(diagnostic =>
            `${at(diagnostic.start)} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`).join('\n'));
    }
    const integer = (node, min, max) => {
        const negative = ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken;
        const value = negative ? node.operand : node;
        if (!ts.isNumericLiteral(value)) refuse(node, 'Expected an integer literal.');
        const number = Number(value.text) * (negative ? -1 : 1);
        if (!Number.isInteger(number) || number < min || number > max) refuse(node, `Integer must be between ${min} and ${max}.`);
        return number;
    };
    const expression = statement => {
        if (!ts.isExpressionStatement(statement)) refuse(statement, 'Expected an Arcade call or a supported sprite assignment.');
        return statement.expression;
    };
    const call = (node, count) => {
        if (!ts.isCallExpression(node) || node.questionDotToken || node.typeArguments || node.arguments.length !== count) {
            refuse(node, `Expected an Arcade call with ${count} argument(s).`);
        }
        return node.arguments;
    };
    const name = node => node.getText(file);
    const start = [];
    const handlers = new Map();
    let sprite;
    for (const statement of file.statements) {
        if (ts.isVariableStatement(statement)) {
            const [declaration] = statement.declarationList.declarations;
            if (sprite || statement.modifiers || !(statement.declarationList.flags & ts.NodeFlags.Let) ||
                statement.declarationList.declarations.length !== 1 || !ts.isIdentifier(declaration.name) ||
                declaration.type || !declaration.initializer) refuse(statement, 'Declare one sprite with let.');
            const [image, kind] = call(declaration.initializer, 2);
            if (name(declaration.initializer.expression) !== 'sprites.create' || name(kind) !== 'SpriteKind.Player' ||
                !ts.isTaggedTemplateExpression(image) || name(image.tag) !== 'img' ||
                !ts.isNoSubstitutionTemplateLiteral(image.template)) refuse(declaration, 'Expected sprites.create with a literal player image.');
            const rows = image.template.text.trim().split(/\r?\n/).map(row => row.replace(/\s/g, ''));
            const width = rows[0].length;
            if (!width || width > 16 || rows.length > 16 || rows.some(row => row.length !== width || !/^[.0-9a-f]+$/i.test(row))) {
                refuse(image, 'Expected a rectangular Arcade image up to 16 × 16 pixels.');
            }
            const pixels = Array.from(rows.join(''), pixel => pixel === '.' ? 0 : parseInt(pixel, 16));
            sprite = name(declaration.name);
            start.push(`static const unsigned char pixels[] = {${pixels.join(', ')}};`,
                `game_sprite(${width}, ${rows.length}, pixels);`);
            continue;
        }
        const form = expression(statement);
        if (!ts.isCallExpression(form)) refuse(form, 'Expected a supported top-level Arcade call.');
        const api = name(form.expression);
        if (api === 'scene.setBackgroundColor') {
            const [color] = call(form, 1);
            start.push(`game_background(${integer(color, 0, 15)});`);
        } else if (sprite && api === `${sprite}.setPosition`) {
            const [x, y] = call(form, 2);
            start.push(`game_position(${integer(x, 0, 159)}, ${integer(y, 0, 119)});`);
        } else if (sprite && BUTTONS.has(api)) {
            const button = BUTTONS.get(api);
            const [event, handler] = call(form, 2);
            if (handlers.has(button) || name(event) !== 'ControllerButtonEvent.Pressed' ||
                !ts.isFunctionExpression(handler) || handler.name || handler.parameters.length ||
                handler.modifiers || handler.asteriskToken || handler.typeParameters || handler.type) {
                refuse(form, 'Add one synchronous Pressed callback per supported button.');
            }
            const operations = handler.body.statements.map((item, index, body) => {
                const operation = expression(item);
                if (ts.isBinaryExpression(operation) && operation.operatorToken.kind === ts.SyntaxKind.PlusEqualsToken) {
                    const axis = name(operation.left);
                    if (axis === `${sprite}.x` || axis === `${sprite}.y`) {
                        const step = integer(operation.right, -160, 160);
                        return axis.endsWith('.x') ? `game_move(${step}, 0);` : `game_move(0, ${step});`;
                    }
                }
                if (ts.isCallExpression(operation) && name(operation.expression) === 'music.playTone' && index === body.length - 1) {
                    const [pitch, duration] = call(operation, 2);
                    return `game_tone(${integer(pitch, 100, 4000)}, ${integer(duration, 1, 200)});`;
                }
                refuse(operation, 'A callback can move the sprite and end with one literal tone.');
            });
            handlers.set(button, operations);
        } else refuse(form, `Arcade operation ${api} is outside this probe.`);
    }
    if (!sprite) refuse(file, 'Declare a player sprite.');
    const functionCode = (name, lines) => `void ${name}(void) {\n${lines.map(line => '    ' + line).join('\n')}\n}`;
    return ['#include "host.h"', functionCode('arcade_start', start),
        ...Array.from(BUTTONS.values(), button => functionCode('arcade_' + button, handlers.get(button) || []))
    ].join('\n\n') + '\n';
}
