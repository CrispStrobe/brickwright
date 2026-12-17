// SPDX-License-Identifier: BSD-3-Clause

export const IMAGE_REFERENCE = 'Image';
export const TILE_LOCATION = 'tile location';
export const SPRITE_REFERENCE = 'sprite reference';
export const NUMBER_PAIR_HANDLER = 'number pair handler';
const TYPES = {number: 'int32_t', wide: 'int64_t', real: 'double', boolean: 'bool',
    [IMAGE_REFERENCE]: 'const struct arcade_image *', [TILE_LOCATION]: 'struct arcade_tile_location',
    [SPRITE_REFERENCE]: 'struct arcade_sprite_ref', [NUMBER_PAIR_HANDLER]: 'arcade_number_pair_handler'};

export function arcadeValues (ts, file, refuse, reserved, arcadeExpression, sequence, numericEnums, namespaceBinding) {
    const kinds = ts.SyntaxKind;
    const arithmetic = new Map([[kinds.PlusToken, '+'], [kinds.MinusToken, '-'], [kinds.AsteriskToken, '*']]);
    const compound = new Map([[kinds.PlusEqualsToken, '+'], [kinds.MinusEqualsToken, '-'],
        [kinds.AsteriskEqualsToken, '*'], [kinds.PercentEqualsToken, '%']]);
    const ordered = new Map([[kinds.LessThanToken, '<'], [kinds.LessThanEqualsToken, '<='],
        [kinds.GreaterThanToken, '>'], [kinds.GreaterThanEqualsToken, '>=']]);
    const equality = new Map([[kinds.EqualsEqualsEqualsToken, '=='], [kinds.ExclamationEqualsEqualsToken, '!='],
        [kinds.EqualsEqualsToken, '=='], [kinds.ExclamationEqualsToken, '!=']]);
    const logical = new Map([[kinds.AmpersandAmpersandToken, '&&'], [kinds.BarBarToken, '||']]);
    let nextSlot = 0;

    function requireType (node, value, type) {
        if (value.type !== type) refuse(node, `Expected an Arcade ${type} value.`);
        return value.code;
    }

    function declaredType (node, required) {
        if (!node && !required) return null;
        if (node?.kind === kinds.NumberKeyword || node && numericEnums.has(node.getText(file))) return 'number';
        if (node?.kind === kinds.BooleanKeyword) return 'boolean';
        if (node?.getText(file) === 'tiles.Location') return TILE_LOCATION;
        if (node?.getText(file) === 'Image') return IMAGE_REFERENCE;
        refuse(node || required, 'Use an explicit number, boolean or tiles.Location type.');
    }

    function binding (node, scope) {
        const name = node.text;
        if (scope.has(name) || reserved.has(name)) refuse(node, `A value named “${name}” is already in scope.`);
        return {name, symbol: 'value_' + nextSlot++};
    }

    function lookup (node, scope) {
        const value = namespaceBinding(node, scope) ?? (ts.isIdentifier(node) ? scope.get(node.text) : null);
        if (!value) refuse(node, `Arcade value “${node.getText(file)}” is outside this scope.`);
        return value;
    }

    function undefinedValue (node, scope) {
        if (ts.isParenthesizedExpression(node)) return undefinedValue(node.expression, scope);
        return ts.isIdentifier(node) && node.text === 'undefined' && !scope.has(node.text) && !namespaceBinding(node, scope);
    }

    function readBinding (value) {
        if (!value.state) return value.symbol;
        const read = `arcade_read_state(&${value.symbol}, __FILE__, __LINE__)`;
        return value.type === 'boolean' ? `((bool)(${read}))` : read;
    }

    function writeBinding (value, code) {
        return value.state ? `arcade_write_state(&${value.symbol}, ${code});` : `${value.symbol} = ${code};`;
    }


    const checked = (left, op, right) => `arcade_checked_number((int64_t)(${left}) ${op} (${right}), __FILE__, __LINE__)`;

    const remainder = (left, right) => `arcade_remainder(${left}, ${right}, __FILE__, __LINE__)`;

    function expression (node, scope) {
        if (ts.isParenthesizedExpression(node)) return expression(node.expression, scope);
        const state = namespaceBinding(node, scope);
        if (state) {
            if (state.type === NUMBER_PAIR_HANDLER) refuse(node, 'Use an Arcade handler in an assignment or call.');
            return {type: state.type, code: readBinding(state)};
        }
        if (isUpdate(node)) return {type: 'number', code: increment(node, scope)};
        if (ts.isBinaryExpression(node) && equality.has(node.operatorToken.kind)) {
            const candidate = undefinedValue(node.right, scope) ? node.left :
                undefinedValue(node.left, scope) ? node.right : null;
            const binding = candidate && namespaceBinding(candidate, scope);
            if (binding && binding.type !== NUMBER_PAIR_HANDLER) {
                return {type: 'boolean', code: equality.get(node.operatorToken.kind) === '==' ?
                    `!${binding.symbol}.defined` : `${binding.symbol}.defined`};
            }
        }
        if (ts.isCallExpression(node) || ts.isPropertyAccessExpression(node) || ts.isIdentifier(node) ||
            ts.isBinaryExpression(node) || ts.isTaggedTemplateExpression(node)) {
            const result = arcadeExpression(node, scope);
            if (result) return result;
        }
        if (ts.isIdentifier(node)) {
            const found = lookup(node, scope);
            if (found.type === NUMBER_PAIR_HANDLER) refuse(node, 'Use an Arcade handler in an assignment or call.');
            return {type: found.type, code: found.symbol};
        }
        if (node.kind === kinds.NullKeyword) {
            return {type: TILE_LOCATION, code: '(struct arcade_tile_location){0}', isNull: true};
        }
        if (node.kind === kinds.TrueKeyword || node.kind === kinds.FalseKeyword) {
            return {type: 'boolean', code: node.kind === kinds.TrueKeyword ? 'true' : 'false'};
        }
        const negativeLiteral = ts.isPrefixUnaryExpression(node) && node.operator === kinds.MinusToken &&
            ts.isNumericLiteral(node.operand);
        if (ts.isNumericLiteral(node) || negativeLiteral) {
            const value = Number(negativeLiteral ? node.operand.text : node.text) * (negativeLiteral ? -1 : 1);
            if (!Number.isInteger(value) || value < -2147483648 || value > 2147483647) {
                refuse(node, 'Expected a signed 32-bit integer literal.');
            }
            return {type: 'number', code: value === -2147483648 ? 'INT32_MIN' : String(value)};
        }
        if (ts.isPrefixUnaryExpression(node)) {
            const value = expression(node.operand, scope);
            if (node.operator === kinds.ExclamationToken) {
                return {type: 'boolean', code: `!(${requireType(node.operand, value, 'boolean')})`};
            }
            if (node.operator === kinds.MinusToken) {
                return {type: 'number', code: checked('0', '-', requireType(node.operand, value, 'number'))};
            }
        }
        if (ts.isConditionalExpression(node)) {
            const condition = requireType(node.condition, expression(node.condition, scope), 'boolean');
            const yes = expression(node.whenTrue, scope);
            const no = requireType(node.whenFalse, expression(node.whenFalse, scope), yes.type);
            if (yes.type === TILE_LOCATION || yes.type === SPRITE_REFERENCE) refuse(node, 'Use number or boolean values in an Arcade conditional expression.');
            return {type: yes.type, code: `((${condition}) ? (${yes.code}) : (${no}))`};
        }
        if (ts.isBinaryExpression(node)) {
            const left = expression(node.left, scope);
            const right = expression(node.right, scope);
            const op = node.operatorToken.kind;
            const orderedPair = emit => sequence([node.left, node.right], [left, right], emit);
            if (op === kinds.PercentToken) {
                requireType(node.left, left, 'number');
                requireType(node.right, right, 'number');
                return {type: 'number', code: orderedPair(([a, b]) => remainder(a, b))};
            }
            if (arithmetic.has(op) || ordered.has(op)) {
                requireType(node.left, left, 'number');
                requireType(node.right, right, 'number');
                return arithmetic.has(op) ? {type: 'number', code: orderedPair(([a, b]) => checked(a, arithmetic.get(op), b))} :
                    {type: 'boolean', code: orderedPair(([a, b]) => `((${a}) ${ordered.get(op)} (${b}))`)};
            }
            if (equality.has(op)) {
                if (left.type === IMAGE_REFERENCE || right.type === IMAGE_REFERENCE) {
                    refuse(node, 'Compare Arcade image pixels instead of image identity.');
                }
                requireType(node.right, right, left.type);
                if (left.type === TILE_LOCATION) {
                    if (!left.isNull && !right.isNull) refuse(node, 'Compare Arcade tile locations only with null.');
                    const present = `(${(left.isNull ? right : left).code}).valid`;
                    return {type: 'boolean', code: equality.get(op) === '==' ? `!${present}` : present};
                }
                if (left.type === SPRITE_REFERENCE) refuse(node, 'Compare Arcade Sprite parameters only with null.');
                return {type: 'boolean', code: orderedPair(([a, b]) => `((${a}) ${equality.get(op)} (${b}))`)};
            }
            if (logical.has(op)) {
                const a = requireType(node.left, left, 'boolean');
                const b = requireType(node.right, right, 'boolean');
                return {type: 'boolean', code: `((${a}) ${logical.get(op)} (${b}))`};
            }
        }
        refuse(node, 'Expected a supported integer or Boolean expression.');
    }

    function inferResult (definition, callType, imageSource) {
        const inferredBindings = new Map();
        function bindingType (node) {
            if (inferredBindings.has(node)) return inferredBindings.get(node);
            inferredBindings.set(node, null);
            const annotation = node.type?.getText(file);
            let type = null;
            if (annotation === 'Image') type = IMAGE_REFERENCE;
            else if (node.type?.kind === kinds.BooleanKeyword) type = 'boolean';
            else if (node.type?.kind === kinds.NumberKeyword || numericEnums.has(annotation)) type = 'number';
            else if (!annotation && node.initializer) type = infer(node.initializer);
            inferredBindings.set(node, type);
            return type;
        }

        function identifierType (node) {
            for (let parent = node.parent; parent; parent = parent.parent) {
                for (const statement of parent.statements ?? []) {
                    if (!ts.isVariableStatement(statement)) continue;
                    const binding = statement.declarationList.declarations.find(item =>
                        ts.isIdentifier(item.name) && item.name.text === node.text);
                    if (binding) return bindingType(binding);
                }
                if (ts.isForStatement(parent) && parent.initializer && ts.isVariableDeclarationList(parent.initializer)) {
                    const binding = parent.initializer.declarations.find(item =>
                        ts.isIdentifier(item.name) && item.name.text === node.text);
                    if (binding) return bindingType(binding);
                }
                if (parent === definition) {
                    const parameter = definition.parameters.find(item =>
                        ts.isIdentifier(item.name) && item.name.text === node.text);
                    if (parameter) return bindingType(parameter);
                }
            }
            return null;
        }

        function infer (node) {
            if (ts.isParenthesizedExpression(node)) return infer(node.expression);
            if (ts.isNumericLiteral(node) || isUpdate(node)) return 'number';
            if (node.kind === kinds.TrueKeyword || node.kind === kinds.FalseKeyword) return 'boolean';
            if (ts.isIdentifier(node)) return identifierType(node);
            if (imageSource(node)) return IMAGE_REFERENCE;
            if (ts.isPropertyAccessExpression(node) && ['width', 'height'].includes(node.name.text) &&
                infer(node.expression) === IMAGE_REFERENCE) return 'number';
            if (ts.isCallExpression(node)) {
                const target = node.expression;
                if (ts.isPropertyAccessExpression(target) && target.name.text === 'getPixel' &&
                    infer(target.expression) === IMAGE_REFERENCE) return 'number';
                return callType(node);
            }
            if (ts.isPrefixUnaryExpression(node)) {
                if (node.operator === kinds.ExclamationToken) return 'boolean';
                if (node.operator === kinds.MinusToken) return 'number';
            }
            if (ts.isBinaryExpression(node)) {
                const op = node.operatorToken.kind;
                if (ordered.has(op) || equality.has(op) || logical.has(op)) return 'boolean';
                if (op === kinds.PlusToken) {
                    return infer(node.left) === 'number' && infer(node.right) === 'number' ? 'number' : null;
                }
                if (arithmetic.has(op) || op === kinds.PercentToken) return 'number';
            }
            if (ts.isConditionalExpression(node)) {
                const yes = infer(node.whenTrue);
                return yes === infer(node.whenFalse) ? yes : null;
            }
            return null;
        }

        let type = null;
        let unsupported = null;
        function visit (node) {
            if (ts.isFunctionLike(node) || unsupported) return;
            if (ts.isReturnStatement(node) && node.expression) {
                const returned = infer(node.expression);
                if (returned && (!type || type === returned)) type = returned;
                else unsupported = node.expression;
            }
            ts.forEachChild(node, visit);
        }
        visit(definition.body);
        return {type: unsupported ? null : type, unsupported};
    }

    function declare (list, scope) {
        const [node] = list.declarations;
        if (list.declarations.length !== 1 ||
            !(list.flags & (ts.NodeFlags.Let | ts.NodeFlags.Const)) ||
            !ts.isIdentifier(node.name) || !node.initializer || node.exclamationToken) {
            refuse(list, 'Declare one initialized let or const value.');
        }
        const initial = expression(node.initializer, scope);
        const type = declaredType(node.type) || initial.type;
        const value = {...binding(node.name, scope), type, mutable: !(list.flags & ts.NodeFlags.Const),
            initializer: requireType(node.initializer, initial, type)};
        scope.set(value.name, value);
        return value;
    }

    function tileIteratorBinding (list, scope) {
        const [node] = list.declarations;
        if (!(list.flags & (ts.NodeFlags.Let | ts.NodeFlags.Const)) || list.declarations.length !== 1 ||
            !ts.isIdentifier(node.name) || node.initializer || node.type && declaredType(node.type) !== TILE_LOCATION) {
            refuse(list, 'Use one let or const tile location as the loop binding.');
        }
        const value = {...binding(node.name, scope), type: TILE_LOCATION, mutable: !(list.flags & ts.NodeFlags.Const)};
        scope.set(value.name, value);
        return value;
    }

    function declaration (statement, scope) {
        if (statement.modifiers) refuse(statement, 'Declare one initialized let or const value.');
        return declare(statement.declarationList, scope);
    }

    function stateDeclaration (statement, scope, symbol) {
        const {declarations, flags} = statement.declarationList;
        const [node] = declarations;
        const mutable = Boolean(flags & ts.NodeFlags.Let);
        if (declarations.length !== 1 || !(flags & (ts.NodeFlags.Let | ts.NodeFlags.Const)) ||
            !ts.isIdentifier(node.name) || node.exclamationToken ||
            statement.modifiers?.some(modifier => modifier.kind !== kinds.ExportKeyword)) {
            refuse(statement, 'Declare one Arcade namespace number or boolean using let or const.');
        }
        const uninitialized = !node.initializer || undefinedValue(node.initializer, scope);
        if (uninitialized && (!mutable || !node.type)) {
            refuse(node, 'Declare an uninitialized Arcade namespace variable with an explicit number or boolean type.');
        }
        const initial = uninitialized ? null : expression(node.initializer, scope);
        const type = declaredType(node.type) ?? initial.type;
        if (type !== 'number' && type !== 'boolean') refuse(node, 'Use a number or boolean for Arcade namespace state.');
        const value = {name: node.name.text, symbol, type, mutable, state: true};
        const initializer = initial ? writeBinding(value, requireType(node.initializer, initial, type)) :
            node.initializer ? `${symbol}.defined = false;` : null;
        const inertInitializer = !initial || /^(?:-?\d+|INT32_MIN|true|false)$/.test(initial.code);
        return {...value, initializer, inertInitializer};
    }

    function handlerType (node) {
        if (node.typeParameters || node.type.kind !== kinds.VoidKeyword || node.parameters.length !== 2 ||
            !node.parameters.every(param => ts.isIdentifier(param.name) && param.type?.kind === kinds.NumberKeyword &&
                !param.dotDotDotToken && !param.questionToken && !param.initializer && !param.modifiers)) {
            refuse(node, 'Use a synchronous Arcade handler with two required number arguments and a void result.');
        }
        return NUMBER_PAIR_HANDLER;
    }

    function parameterType (node, enumName = null) {
        if (!ts.isIdentifier(node.name) || node.dotDotDotToken || node.questionToken || node.initializer || node.modifiers) {
            refuse(node, 'Use a required number, boolean, tiles.Location or Sprite parameter.');
        }
        if (node.type && ts.isFunctionTypeNode(node.type)) return handlerType(node.type);
        return node.type?.getText(file) === 'Sprite' ? SPRITE_REFERENCE :
            enumName && numericEnums.has(enumName) ? 'number' : declaredType(node.type, node);
    }

    function parameter (node, scope, type) {
        const value = {...binding(node.name, scope), type, mutable: true};
        scope.set(value.name, value);
        return value;
    }

    function mutableValue (node, scope) {
        const value = lookup(node, scope);
        if (!value.mutable) refuse(node, `“${value.name}” is a const value.`);
        return value;
    }

    function isUpdate (node) {
        return (ts.isPrefixUnaryExpression(node) || ts.isPostfixUnaryExpression(node)) &&
            (node.operator === kinds.PlusPlusToken || node.operator === kinds.MinusMinusToken);
    }

    function increment (node, scope, statement = false) {
        if (!ts.isIdentifier(node.operand) && !namespaceBinding(node.operand, scope)) {
            refuse(node, 'Increment or decrement a named integer value.');
        }
        const value = mutableValue(node.operand, scope);
        if (value.type !== 'number') refuse(node, 'Increment or decrement a named integer value.');
        const increasing = node.operator === kinds.PlusPlusToken;
        if (statement && !value.state) return `${value.symbol} = ${checked(value.symbol, increasing ? '+' : '-', '1')}`;
        const target = value.state ? `${value.symbol}.value` : value.symbol;
        const postfix = !statement && ts.isPostfixUnaryExpression(node);
        const update = `arcade_update_number(&${target}, ${increasing ? 1 : -1}, ${postfix}, __FILE__, __LINE__)`;
        return value.state ? `((void)${readBinding(value)}, ${update})` : update;
    }

    function update (node, scope) {
        return isUpdate(node) ? increment(node, scope, true) + ';' : null;
    }

    function assignment (node, scope) {
        const value = mutableValue(node.left, scope);
        const op = node.operatorToken.kind;
        if (op === kinds.EqualsToken && value.state && undefinedValue(node.right, scope)) {
            return `${value.symbol}.defined = false;`;
        }
        const right = expression(node.right, scope);
        if (op === kinds.EqualsToken) return writeBinding(value, requireType(node.right, right, value.type));
        if (compound.has(op)) {
            if (value.type !== 'number') refuse(node.left, 'An arithmetic assignment needs an integer value.');
            requireType(node.right, right, 'number');
            const symbol = compound.get(op);
            const result = sequence([node.left, node.right], [{type: 'number', code: readBinding(value)}, right],
                ([left, rhs]) => symbol === '%' ? remainder(left, rhs) : checked(left, symbol, rhs));
            return writeBinding(value, result);
        }
        refuse(node, 'Use =, +=, -=, *= or %= for value assignments.');
    }

    function assignNamespace (node, scope) {
        return ts.isBinaryExpression(node) && namespaceBinding(node.left, scope) ? assignment(node, scope) : null;
    }

    return {expression, inferResult, requireType, declaration, declare, stateDeclaration, parameter, parameterType, handlerType,
        assignment, assignNamespace, update, isUpdate, tileIteratorBinding, cType: type => TYPES[type]};
}
