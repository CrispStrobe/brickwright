// SPDX-License-Identifier: BSD-3-Clause

export const MOTION_MATH = new Map([
    ['Math.abs', {functionName: 'fabs', arity: 1, alwaysReal: false}],
    ['Math.min', {functionName: 'arcade_real_min', arity: 2, alwaysReal: false}],
    ['Math.max', {functionName: 'arcade_real_max', arity: 2, alwaysReal: false}],
    ['Math.sqrt', {functionName: 'sqrt', arity: 1, alwaysReal: true}],
    ['Math.sin', {functionName: 'sin', arity: 1, alwaysReal: true}],
    ['Math.cos', {functionName: 'cos', arity: 1, alwaysReal: true}],
    ['Math.atan2', {functionName: 'atan2', arity: 2, alwaysReal: true}]
]);

// Track which bindings receive fractional motion or math values before
// choosing their C storage, even when their first initializer is an integer.
export function motionValueDeclarations (ts, file, coordinates, arithmetic, procedures, resolveProcedure) {
    const declarations = new Set();
    const motion = new Set();
    const writes = [];
    const scopeBindings = new WeakMap();

    function binding (identifier) {
        for (let scope = identifier.parent; scope; scope = scope.parent) {
            if (!scopeBindings.has(scope)) {
                const variables = (scope.statements ?? []).flatMap(statement =>
                    ts.isVariableStatement(statement) ? [...statement.declarationList.declarations] : []);
                if (ts.isForStatement(scope) && scope.initializer && ts.isVariableDeclarationList(scope.initializer)) {
                    variables.push(...scope.initializer.declarations);
                }
                const bindings = [...(scope.parameters ?? []), ...variables];
                scopeBindings.set(scope, new Map(bindings.filter(node => ts.isIdentifier(node.name))
                    .map(node => [node.name.text, node])));
            }
            const declaration = scopeBindings.get(scope).get(identifier.text);
            if (declaration) return declaration;
        }
        return null;
    }

    const numericResults = new Set();
    for (const {definition} of procedures) {
        for (const parameter of definition.parameters) {
            if (parameter.type?.kind === ts.SyntaxKind.NumberKeyword) declarations.add(parameter);
        }
        if (!definition.type || definition.type.kind === ts.SyntaxKind.NumberKeyword) numericResults.add(definition);
    }

    function calledDefinition (node) {
        if (node.questionDotToken || node.typeArguments ||
            ts.isIdentifier(node.expression) && binding(node.expression)) return null;
        return resolveProcedure(node)?.definition ?? null;
    }

    function inspect (node, owner) {
        if (ts.isFunctionLike(node)) owner = node;
        if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer &&
            (!node.type || node.type.kind === ts.SyntaxKind.NumberKeyword) &&
            !(ts.isVariableStatement(node.parent.parent) && ts.isModuleBlock(node.parent.parent.parent))) {
            declarations.add(node);
            let literal = node.initializer;
            while (ts.isParenthesizedExpression(literal)) literal = literal.expression;
            if (ts.isPrefixUnaryExpression(literal) && literal.operator === ts.SyntaxKind.MinusToken) {
                literal = literal.operand;
                while (ts.isParenthesizedExpression(literal)) literal = literal.expression;
            }
            if (owner && ts.isNumericLiteral(literal)) {
                const value = Number(literal.text);
                if (Number.isFinite(value) && !Number.isInteger(value)) motion.add(node);
            }
            // A local const quotient carries its fractional result into later uses.
            const localQuotient = Boolean(owner && (node.parent.flags & ts.NodeFlags.Const) &&
                ts.isBinaryExpression(literal) && literal.operatorToken.kind === ts.SyntaxKind.SlashToken);
            writes.push([node, node.initializer, localQuotient]);
        } else if (ts.isBinaryExpression(node) && ts.isIdentifier(node.left) &&
            node.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && node.operatorToken.kind <= ts.SyntaxKind.LastAssignment) {
            const target = binding(node.left);
            if (target) writes.push([target, node.right, ts.isParameter(target)]);
        } else if (ts.isReturnStatement(node) && node.expression && numericResults.has(owner)) {
            writes.push([owner, node.expression, true]);
        } else if (ts.isCallExpression(node)) {
            const callee = calledDefinition(node);
            if (callee && node.arguments.length <= callee.parameters.length) {
                for (const [index, argument] of node.arguments.entries()) {
                    if (declarations.has(callee.parameters[index])) writes.push([callee.parameters[index], argument, true]);
                }
            }
        }
        ts.forEachChild(node, child => inspect(child, owner));
    }

    inspect(file, null);
    function readsMotion (node, boundary = false) {
        if (ts.isIdentifier(node)) return motion.has(binding(node));
        if (ts.isNumericLiteral(node)) return boundary && !Number.isInteger(Number(node.text));
        if (ts.isParenthesizedExpression(node)) return readsMotion(node.expression, boundary);
        if (ts.isPropertyAccessExpression(node) && !node.questionDotToken) {
            return coordinates.has(node.name.text) || (node.name.text === 'PI' &&
                ts.isIdentifier(node.expression) && node.expression.text === 'Math' && !binding(node.expression));
        }
        if (ts.isPrefixUnaryExpression(node) &&
            [ts.SyntaxKind.MinusToken, ts.SyntaxKind.PlusPlusToken, ts.SyntaxKind.MinusMinusToken].includes(node.operator)) {
            return readsMotion(node.operand, boundary);
        }
        if (ts.isPostfixUnaryExpression(node)) return readsMotion(node.operand, boundary);
        if (ts.isConditionalExpression(node)) {
            return readsMotion(node.whenTrue, boundary) || readsMotion(node.whenFalse, boundary);
        }
        if (ts.isBinaryExpression(node)) {
            if (node.operatorToken.kind === ts.SyntaxKind.BarBarToken) {
                return readsMotion(node.left, true) || readsMotion(node.right, true);
            }
            if (node.operatorToken.kind === ts.SyntaxKind.AsteriskAsteriskToken) return true;
            if (arithmetic.has(node.operatorToken.getText(file))) {
                return boundary && node.operatorToken.kind === ts.SyntaxKind.SlashToken ||
                    readsMotion(node.left, boundary) || readsMotion(node.right, boundary);
            }
        }
        if (!ts.isCallExpression(node) || node.questionDotToken || node.typeArguments) return false;
        const callee = calledDefinition(node);
        if (callee) return motion.has(callee);
        const math = MOTION_MATH.get(node.expression.getText(file));
        return math && node.arguments.length === math.arity &&
            (math.alwaysReal || node.arguments.some(argument => readsMotion(argument, boundary)));
    }

    let previousSize;
    do {
        previousSize = motion.size;
        for (const [declaration, source, boundary] of writes) {
            if ((declarations.has(declaration) || numericResults.has(declaration)) &&
                !motion.has(declaration) && readsMotion(source, boundary)) motion.add(declaration);
        }
    } while (motion.size !== previousSize);
    return {motion, readsMotion};
}
