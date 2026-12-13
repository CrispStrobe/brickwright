// SPDX-License-Identifier: BSD-3-Clause
import {createRequire} from 'node:module';
import {arcadeValues} from './lower-values.mjs';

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
    const intervals = [];
    const globals = new Map();
    const functions = new Map();
    const reserved = new Set(['scene', 'sprites', 'controller', 'music', 'game', 'img', 'SpriteKind', 'ControllerButtonEvent']);
    const values = arcadeValues(ts, file, refuse, reserved, spriteOverlap);
    const located = (node, statement) => `#line ${file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1} ${JSON.stringify(filename)}\n${statement}`;
    const integerExpression = (node, scope) => values.requireType(node, values.expression(node, scope), 'number');
    const sprites = new Map();
    const imageCall = (image, slot, runtime) => {
        if (!ts.isTaggedTemplateExpression(image) || name(image.tag) !== 'img' ||
            !ts.isNoSubstitutionTemplateLiteral(image.template)) {
            refuse(image, 'Expected a literal Arcade img image.');
        }
        const rows = image.template.text.trim().split(/\r?\n/).map(row => row.replace(/\s/g, ''));
        const width = rows[0].length;
        if (!width || width > 16 || rows.length > 16 || rows.some(row => row.length !== width || !/^[.0-9a-f]+$/i.test(row))) {
            refuse(image, 'Expected a rectangular Arcade image up to 16 × 16 pixels.');
        }
        const pixels = Array.from(rows.join(''), pixel => pixel === '.' ? 0 : parseInt(pixel, 16));
        return body([`static const unsigned char pixels[] = {${pixels.join(', ')}};`,
            `${runtime}(${slot}, ${width}, ${rows.length}, pixels);`]);
    };
    const createSprite = (form, slot) => {
        if (!ts.isCallExpression(form) || name(form.expression) !== 'sprites.create') {
            refuse(form, 'Expected sprites.create with a literal player image.');
        }
        const [image, kind] = call(form, 2);
        if (name(kind) !== 'SpriteKind.Player') refuse(kind, 'Expected SpriteKind.Player.');
        return imageCall(image, slot, 'game_sprite');
    };
    const spriteMember = node => {
        if (!ts.isPropertyAccessExpression(node) || node.questionDotToken || !ts.isIdentifier(node.expression)) return null;
        const slot = sprites.get(node.expression.text);
        return slot === undefined ? null : {slot, member: node.name.text};
    };
    function spriteOverlap (form) {
        const target = spriteMember(form.expression);
        if (target?.member !== 'overlapsWith') return null;
        const [other] = call(form, 1);
        const slot = ts.isIdentifier(other) ? sprites.get(other.text) : undefined;
        if (slot === undefined) refuse(other, 'Expected a named Arcade sprite to test for overlap.');
        return `game_overlaps(${target.slot}, ${slot})`;
    }
    const spriteCall = form => {
        const target = spriteMember(form.expression);
        if (target?.member === 'setPosition') {
            const [x, y] = call(form, 2);
            return `game_position(${target.slot}, ${integer(x, 0, 159)}, ${integer(y, 0, 119)});`;
        }
        if (target?.member === 'setImage') {
            const [image] = call(form, 1);
            return imageCall(image, target.slot, 'game_image');
        }
        if (target?.member === 'destroy') {
            call(form, 0);
            return `game_destroy(${target.slot});`;
        }
        return null;
    };
    for (const statement of file.statements) {
        if (ts.isFunctionDeclaration(statement)) {
            if (!statement.name || !statement.body || statement.modifiers || statement.asteriskToken ||
                statement.typeParameters || statement.type && statement.type.kind !== ts.SyntaxKind.VoidKeyword ||
                reserved.has(statement.name.text) || globals.has(statement.name.text)) {
                refuse(statement, 'Declare a unique synchronous procedure with no result.');
            }
            const procedure = statement.name.text;
            functions.set(procedure, {definition: statement, symbol: 'arcade_procedure_' + functions.size});
            reserved.add(procedure);
            continue;
        }
        if (ts.isVariableStatement(statement)) {
            const [declaration] = statement.declarationList.declarations;
            const initializesSprite = declaration.initializer && ts.isCallExpression(declaration.initializer) &&
                name(declaration.initializer.expression) === 'sprites.create';
            if (!initializesSprite) {
                const value = values.declaration(statement, globals);
                start.push(located(statement, `${value.symbol} = ${value.initializer};`));
                continue;
            }
            if (statement.modifiers || !(statement.declarationList.flags & ts.NodeFlags.Let) ||
                statement.declarationList.declarations.length !== 1 || !ts.isIdentifier(declaration.name) ||
                declaration.type) refuse(statement, 'Declare each sprite in its own let statement.');
            if (sprites.size === 8) refuse(statement, 'This probe supports up to eight named sprites.');
            const sprite = declaration.name.text;
            if (reserved.has(sprite) || globals.has(sprite)) refuse(declaration, 'Declare a unique sprite name.');
            const slot = sprites.size;
            sprites.set(sprite, slot);
            reserved.add(sprite);
            start.push(located(statement, createSprite(declaration.initializer, slot)));
            continue;
        }
        const form = expression(statement);
        if (!ts.isCallExpression(form)) refuse(form, 'Expected a supported top-level Arcade call.');
        const api = name(form.expression);
        if (api === 'scene.setBackgroundColor') {
            const [color] = call(form, 1);
            start.push(`game_background(${integer(color, 0, 15)});`);
        } else if (api === 'game.onUpdateInterval') {
            const [period, callback] = call(form, 2);
            if (intervals.length === 8) refuse(form, 'This probe supports up to eight periodic callbacks.');
            if (!syncCallback(callback)) refuse(callback, 'Expected a synchronous, parameterless periodic callback.');
            intervals.push({period: integer(period, 1, 60000), block: callback.body});
        } else if (BUTTONS.has(api)) {
            const button = BUTTONS.get(api);
            const [event, handler] = call(form, 2);
            if (handlers.has(button) || name(event) !== 'ControllerButtonEvent.Pressed' ||
                !syncCallback(handler)) {
                refuse(form, 'Add one synchronous Pressed callback per supported button.');
            }
            handlers.set(button, handler.body);
        } else {
            const operation = spriteCall(form);
            if (!operation) refuse(form, `Arcade operation ${api} is outside this probe.`);
            start.push(located(statement, operation));
        }
    }
    if (!sprites.size) refuse(file, 'Declare a player sprite.');
    for (const procedure of functions.values()) {
        procedure.scope = new Map(globals);
        procedure.parameters = procedure.definition.parameters.map(node => values.parameter(node, procedure.scope));
    }

    function syncCallback (node) {
        return (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) &&
            !node.name && !node.parameters.length && !node.modifiers && !node.asteriskToken &&
            !node.typeParameters && !node.type && ts.isBlock(node.body);
    }

    function statements (block, scope, callback = false, allowTone = false) {
        return block.statements.map((statement, index) => {
            if (ts.isVariableStatement(statement)) {
                const value = values.declaration(statement, scope);
                return located(statement, `${values.cType(value.type)} ${value.symbol} = ${value.initializer}; (void)${value.symbol};`);
            }
            if (ts.isIfStatement(statement)) {
                const condition = values.requireType(statement.expression, values.expression(statement.expression, scope), 'boolean');
                const then = braced(statement.thenStatement, scope, callback);
                const otherwise = statement.elseStatement ? ' else ' + braced(statement.elseStatement, scope, callback) : '';
                return located(statement, `if (${condition}) ${then}${otherwise}`);
            }
            const operation = expression(statement);
            if (ts.isBinaryExpression(operation)) {
                const target = spriteMember(operation.left);
                const operator = operation.operatorToken.kind;
                if (operator === ts.SyntaxKind.PlusEqualsToken &&
                    (target?.member === 'x' || target?.member === 'y')) {
                    const step = integerExpression(operation.right, scope);
                    const offset = target.member === 'x' ? `${step}, 0` : `0, ${step}`;
                    return located(statement, `game_move(${target.slot}, ${offset});`);
                }
                if (ts.isIdentifier(operation.left)) {
                    const slot = sprites.get(operation.left.text);
                    if (slot !== undefined) {
                        const previous = block.statements[index - 1];
                        const priorCall = previous && ts.isExpressionStatement(previous) && previous.expression;
                        const priorTarget = priorCall && ts.isCallExpression(priorCall) && spriteMember(priorCall.expression);
                        if (operator !== ts.SyntaxKind.EqualsToken || priorTarget?.slot !== slot || priorTarget.member !== 'destroy') {
                            refuse(operation, 'Recreate a named sprite immediately after destroying it in the same block.');
                        }
                        return located(statement, createSprite(operation.right, slot));
                    }
                    return located(statement, values.assignment(operation, scope));
                }
            }
            if (ts.isCallExpression(operation)) {
                const spriteOperation = spriteCall(operation);
                if (spriteOperation) return located(statement, spriteOperation);
                const api = name(operation.expression);
                if (api === 'music.playTone') {
                    if (!allowTone || index !== block.statements.length - 1) {
                        refuse(operation, 'A tone is supported only as the final statement of a button callback.');
                    }
                    const [pitch, duration] = call(operation, 2);
                    return located(statement, `game_tone(${integer(pitch, 100, 4000)}, ${integer(duration, 1, 200)});`);
                }
                const procedure = functions.get(api);
                if (procedure) {
                    if (!callback) refuse(operation, 'Procedure calls are available only in button or periodic callbacks.');
                    const args = call(operation, procedure.parameters.length).map((argument, position) =>
                        values.requireType(argument, values.expression(argument, scope), procedure.parameters[position].type));
                    return located(statement, `${procedure.symbol}(${args.join(', ')});`);
                }
            }
            refuse(operation, 'A callback can move the sprite and end with one literal tone. This Arcade operation is outside the value subset.');
        });
    }

    function braced (block, scope, callback) {
        if (!ts.isBlock(block)) refuse(block, 'Use braces for Arcade conditional branches.');
        return body(statements(block, new Map(scope), callback));
    }

    function body (lines) {
        return `{\n${lines.map(line => '    ' + line).join('\n')}\n}`;
    }
    const functionCode = (name, lines, parameters = []) =>
        `void ${name}(${parameters.map(value => values.cType(value.type) + ' ' + value.symbol).join(', ') || 'void'}) ${body(lines)}`;
    const declared = [...globals.values()].map(value => `static ${values.cType(value.type)} ${value.symbol};`);
    const procedures = [...functions.values()].map(procedure => functionCode(procedure.symbol, [
        ...procedure.parameters.map(value => `(void)${value.symbol};`),
        ...statements(procedure.definition.body, procedure.scope)
    ], procedure.parameters));
    const ticks = intervals.flatMap(({period, block}, index) => {
        const deadline = 'next_interval_' + index;
        return [`static uint64_t ${deadline};`, `if (millis >= ${deadline}) ${body([
            `${deadline} = millis + ${period};`,
            ...statements(block, new Map(globals), true)
        ])}`];
    });
    return ['#include "host.h"\n#include "values.h"', ...declared, ...procedures, functionCode('arcade_start', start),
        `void arcade_tick(uint64_t millis) ${body(ticks.length ? ticks : ['(void)millis;'])}`,
        ...Array.from(BUTTONS.values(), button => functionCode('arcade_' + button,
            handlers.has(button) ? statements(handlers.get(button), new Map(globals), true, true) : []))
    ].join('\n\n') + '\n';
}
