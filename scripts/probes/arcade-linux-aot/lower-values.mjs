// SPDX-License-Identifier: BSD-3-Clause

export const TILE_LOCATION = 'tile location';
const TYPES = {number: 'int32_t', boolean: 'bool', [TILE_LOCATION]: 'struct arcade_tile_location'};

export function arcadeValues (ts, file, refuse, reserved, arcadeExpression) {
    const kinds = ts.SyntaxKind;
    const arithmetic = new Map([[kinds.PlusToken, '+'], [kinds.MinusToken, '-'], [kinds.AsteriskToken, '*']]);
    const ordered = new Map([[kinds.LessThanToken, '<'], [kinds.LessThanEqualsToken, '<='],
        [kinds.GreaterThanToken, '>'], [kinds.GreaterThanEqualsToken, '>=']]);
    const equality = new Map([[kinds.EqualsEqualsEqualsToken, '=='], [kinds.ExclamationEqualsEqualsToken, '!=']]);
    const logical = new Map([[kinds.AmpersandAmpersandToken, '&&'], [kinds.BarBarToken, '||']]);
    let nextSlot = 0;

    function requireType (node, value, type) {
        if (value.type !== type) refuse(node, `Expected an Arcade ${type} value.`);
        return value.code;
    }

    function declaredType (node, required) {
        if (!node && !required) return null;
        if (node?.kind === kinds.NumberKeyword) return 'number';
        if (node?.kind === kinds.BooleanKeyword) return 'boolean';
        if (node?.getText(file) === 'tiles.Location') return TILE_LOCATION;
        refuse(node || required, 'Use an explicit number, boolean or tiles.Location type.');
    }

    function binding (node, scope) {
        const name = node.text;
        if (scope.has(name) || reserved.has(name)) refuse(node, `A value named “${name}” is already in scope.`);
        return {name, symbol: 'value_' + nextSlot++};
    }

    function lookup (node, scope) {
        if (!scope.has(node.text)) refuse(node, `Arcade value “${node.text}” is outside this scope.`);
        return scope.get(node.text);
    }

    const checked = (left, op, right) => `arcade_checked_number((int64_t)(${left}) ${op} (${right}), __FILE__, __LINE__)`;

    function expression (node, scope) {
        if (ts.isParenthesizedExpression(node)) return expression(node.expression, scope);
        if (ts.isCallExpression(node) || ts.isPropertyAccessExpression(node) || ts.isIdentifier(node)) {
            const result = arcadeExpression(node, scope);
            if (result) return result;
        }
        if (ts.isIdentifier(node)) {
            const found = lookup(node, scope);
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
        if (ts.isBinaryExpression(node)) {
            const left = expression(node.left, scope);
            const right = expression(node.right, scope);
            const op = node.operatorToken.kind;
            if (arithmetic.has(op) || ordered.has(op)) {
                const a = requireType(node.left, left, 'number');
                const b = requireType(node.right, right, 'number');
                return arithmetic.has(op) ? {type: 'number', code: checked(a, arithmetic.get(op), b)} :
                    {type: 'boolean', code: `((${a}) ${ordered.get(op)} (${b}))`};
            }
            if (equality.has(op)) {
                requireType(node.right, right, left.type);
                if (left.type === TILE_LOCATION) {
                    if (!left.isNull && !right.isNull) refuse(node, 'Compare Arcade tile locations only with null.');
                    const present = `(${(left.isNull ? right : left).code}).valid`;
                    return {type: 'boolean', code: op === kinds.EqualsEqualsEqualsToken ? `!${present}` : present};
                }
                return {type: 'boolean', code: `((${left.code}) ${equality.get(op)} (${right.code}))`};
            }
            if (logical.has(op)) {
                const a = requireType(node.left, left, 'boolean');
                const b = requireType(node.right, right, 'boolean');
                return {type: 'boolean', code: `((${a}) ${logical.get(op)} (${b}))`};
            }
        }
        refuse(node, 'Expected a supported integer or Boolean expression.');
    }

    function declaration (statement, scope) {
        const [node] = statement.declarationList.declarations;
        if (statement.modifiers || statement.declarationList.declarations.length !== 1 ||
            !(statement.declarationList.flags & (ts.NodeFlags.Let | ts.NodeFlags.Const)) ||
            !ts.isIdentifier(node.name) || !node.initializer || node.exclamationToken) {
            refuse(statement, 'Declare one initialized let or const value.');
        }
        const initial = expression(node.initializer, scope);
        const type = declaredType(node.type) || initial.type;
        const value = {...binding(node.name, scope), type, mutable: !(statement.declarationList.flags & ts.NodeFlags.Const),
            initializer: requireType(node.initializer, initial, type)};
        scope.set(value.name, value);
        return value;
    }

    function parameter (node, scope) {
        if (!ts.isIdentifier(node.name) || node.dotDotDotToken || node.questionToken || node.initializer || node.modifiers) {
            refuse(node, 'Use a required number, boolean or tiles.Location parameter.');
        }
        const value = {...binding(node.name, scope), type: declaredType(node.type, node), mutable: true};
        scope.set(value.name, value);
        return value;
    }

    function assignment (node, scope) {
        const value = lookup(node.left, scope);
        if (!value.mutable) refuse(node.left, `“${value.name}” is a const value.`);
        const op = node.operatorToken.kind;
        const right = expression(node.right, scope);
        if (op === kinds.EqualsToken) return `${value.symbol} = ${requireType(node.right, right, value.type)};`;
        if (op === kinds.PlusEqualsToken || op === kinds.MinusEqualsToken) {
            if (value.type !== 'number') refuse(node.left, 'An arithmetic assignment needs an integer value.');
            const rhs = requireType(node.right, right, 'number');
            return `${value.symbol} = ${checked(value.symbol, op === kinds.PlusEqualsToken ? '+' : '-', rhs)};`;
        }
        refuse(node, 'Use =, += or -= for value assignments.');
    }

    return {expression, requireType, declaration, parameter, assignment, cType: type => TYPES[type]};
}
