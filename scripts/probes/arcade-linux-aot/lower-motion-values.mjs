// SPDX-License-Identifier: BSD-3-Clause

export const MOTION_MATH = new Map([
    ['Math.abs', {functionName: 'fabs', arity: 1, alwaysReal: false}],
    ['Math.sqrt', {functionName: 'sqrt', arity: 1, alwaysReal: true}],
    ['Math.sin', {functionName: 'sin', arity: 1, alwaysReal: true}],
    ['Math.cos', {functionName: 'cos', arity: 1, alwaysReal: true}],
    ['Math.atan2', {functionName: 'atan2', arity: 2, alwaysReal: true}]
]);

// Track which bindings receive fractional motion or math values before
// choosing their C storage, even when their first initializer is an integer.
export function motionValueDeclarations (ts, file, coordinates, arithmetic) {
    const declarations = new Set();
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

    function inspect (node) {
        if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer &&
            (!node.type || node.type.kind === ts.SyntaxKind.NumberKeyword) &&
            !(ts.isVariableStatement(node.parent.parent) && ts.isModuleBlock(node.parent.parent.parent))) {
            declarations.add(node);
            writes.push([node, node.initializer]);
        } else if (ts.isBinaryExpression(node) && ts.isIdentifier(node.left) &&
            node.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && node.operatorToken.kind <= ts.SyntaxKind.LastAssignment) {
            writes.push([binding(node.left), node.right]);
        }
        ts.forEachChild(node, inspect);
    }

    inspect(file);
    const motion = new Set();
    function readsMotion (node) {
        if (ts.isIdentifier(node)) return motion.has(binding(node));
        if (ts.isParenthesizedExpression(node)) return readsMotion(node.expression);
        if (ts.isPropertyAccessExpression(node) && !node.questionDotToken) return coordinates.has(node.name.text);
        if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken) return readsMotion(node.operand);
        if (ts.isBinaryExpression(node) && arithmetic.has(node.operatorToken.getText(file))) {
            return readsMotion(node.left) || readsMotion(node.right);
        }
        if (!ts.isCallExpression(node) || node.questionDotToken || node.typeArguments) return false;
        const math = MOTION_MATH.get(node.expression.getText(file));
        return math && node.arguments.length === math.arity && (math.alwaysReal || node.arguments.some(readsMotion));
    }

    let previousSize;
    do {
        previousSize = motion.size;
        for (const [declaration, source] of writes) {
            if (declarations.has(declaration) && !motion.has(declaration) && readsMotion(source)) motion.add(declaration);
        }
    } while (motion.size !== previousSize);
    return motion;
}
