// SPDX-License-Identifier: BSD-3-Clause

export const IMAGE_REFERENCE = 'Image';
export const BUFFER_REFERENCE = 'Buffer';
export const TILEMAP_DATA = 'tiles.TileMapData';
export const TILE_LOCATION = 'tile location';
export const LEGACY_TILE_LOCATION = 'color-coded tile location';
export const SPRITE_REFERENCE = 'sprite reference';
export const SPRITE_LIST = 'Sprite[]';
export const SCENE_KIND_INDEX = 'scene sprite kinds';
export const IMAGE_LIST = 'Image[]';
export const NUMBER_LIST = 'number[]';
export const NUMBER_LISTS = 'number[][]';
export const BUFFER_LIST = 'Buffer[]';
export const LIST_ELEMENTS = new Map([
    [SPRITE_LIST, {type: SPRITE_REFERENCE, field: 'sprite', annotation: 'Sprite'}],
    [IMAGE_LIST, {type: IMAGE_REFERENCE, field: 'image', annotation: 'Image'}],
    [NUMBER_LIST, {type: 'number', field: 'number', annotation: 'number'}],
    [NUMBER_LISTS, {type: NUMBER_LIST, field: 'list', annotation: NUMBER_LIST}],
    [BUFFER_LIST, {type: BUFFER_REFERENCE, field: 'list', annotation: BUFFER_REFERENCE}]
]);
export const BACKGROUND_WORKER = 'background callback';
const TYPES = {[SCENE_KIND_INDEX]: 'struct arcade_scene_kind_index', number: 'int32_t', wide: 'int64_t', real: 'double', boolean: 'bool', text: 'struct arcade_text_value',
    [IMAGE_REFERENCE]: 'const struct arcade_image *', [BUFFER_REFERENCE]: 'struct arcade_list *',
    [TILE_LOCATION]: 'struct arcade_tile_location', [LEGACY_TILE_LOCATION]: 'struct arcade_tile_location',
    [TILEMAP_DATA]: 'struct arcade_tilemap *',
    [SPRITE_REFERENCE]: 'struct arcade_sprite_ref', [BACKGROUND_WORKER]: 'struct arcade_worker'};

export function arcadeValues (ts, file, refuse, reserved, arcadeExpression, sequence, temporary, numericEnums, namespaceBinding, hasImageValue, isMotionBinding, coordinateValue) {
    const kinds = ts.SyntaxKind;
    const arithmetic = new Map([[kinds.PlusToken, '+'], [kinds.MinusToken, '-'], [kinds.AsteriskToken, '*']]);
    const compound = new Map([[kinds.PlusEqualsToken, '+'], [kinds.MinusEqualsToken, '-'],
        [kinds.AsteriskEqualsToken, '*'], [kinds.PercentEqualsToken, '%']]);
    const ordered = new Map([[kinds.LessThanToken, '<'], [kinds.LessThanEqualsToken, '<='],
        [kinds.GreaterThanToken, '>'], [kinds.GreaterThanEqualsToken, '>=']]);
    const equality = new Map([[kinds.EqualsEqualsEqualsToken, '=='], [kinds.ExclamationEqualsEqualsToken, '!='],
        [kinds.EqualsEqualsToken, '=='], [kinds.ExclamationEqualsToken, '!=']]);
    const logical = new Map([[kinds.AmpersandAmpersandToken, '&&'], [kinds.BarBarToken, '||']]);
    const bitwise = new Map([[kinds.AmpersandToken, '&'], [kinds.BarToken, '|'], [kinds.CaretToken, '^']]);
    const shifts = new Map([[kinds.LessThanLessThanToken, 'arcade_shift_left'],
        [kinds.GreaterThanGreaterThanToken, 'arcade_shift_right']]);
    const handlerTypes = new Map();
    const handlerArity = type => handlerTypes.get(type);
    let nextSlot = 0;

    function requireType (node, value, type) {
        if (type === 'real' && value.type === 'number') return `(double)(${value.code})`;
        if (value.type !== type) refuse(node, `Expected an Arcade ${type} value.`);
        return value.code;
    }

    function listType (node) {
        if (!node || !ts.isArrayTypeNode(node)) return null;
        const element = ts.isArrayTypeNode(node.elementType) ? listType(node.elementType) : node.elementType.getText(file);
        for (const [type, {annotation}] of LIST_ELEMENTS) if (annotation === element) return type;
        return null;
    }

    function declaredType (node, required) {
        if (!node && !required) return null;
        if (node?.kind === kinds.NumberKeyword || node && numericEnums.has(node.getText(file))) return 'number';
        if (node?.kind === kinds.BooleanKeyword) return 'boolean';
        if (node?.kind === kinds.StringKeyword) return 'text';
        if (node?.getText(file) === 'tiles.Location') return TILE_LOCATION;
        if (node?.getText(file) === TILEMAP_DATA) return TILEMAP_DATA;
        if (node?.getText(file) === 'Image') return IMAGE_REFERENCE;
        if (node?.getText(file) === 'Buffer') return BUFFER_REFERENCE;
        const list = listType(node);
        if (list) return list;
        refuse(node || required, 'Use an explicit number, boolean or tiles.Location type.');
    }

    function binding (node, scope, shadowed, allowBuiltinName = false) {
        const name = node.text;
        if ((!allowBuiltinName && reserved.has(name)) || (scope.has(name) && scope.get(name) !== shadowed)) {
            refuse(node, `A value named “${name}” is already in scope.`);
        }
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

    function emptyImage (node, scope) {
        while (ts.isParenthesizedExpression(node)) node = node.expression;
        if (node.kind === kinds.NullKeyword) return '&arcade_null_image';
        return undefinedValue(node, scope) ? 'NULL' : null;
    }

    function condition (node, scope, allowNumeric = false) {
        if (ts.isParenthesizedExpression(node)) return condition(node.expression, scope, allowNumeric);
        if (ts.isBinaryExpression(node)) {
            const op = logical.get(node.operatorToken.kind);
            if (op) return `((${condition(node.left, scope, true)}) ${op} (${condition(node.right, scope, true)}))`;
        }
        const value = expression(node, scope, 'boolean');
        if (value.type === IMAGE_REFERENCE) return `arcade_image_present(${value.code})`;
        if (value.numericListItem || (allowNumeric && value.type === 'number')) return `((${value.code}) != 0)`;
        if (allowNumeric && value.type === 'real') return `arcade_real_truthy(${value.code})`;
        return requireType(node, value, 'boolean');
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

    function bitwiseOperand (node, scope) {
        const value = expression(node, scope, 'real');
        const code = value.type === 'real' ? `game_to_int32(${value.code})` : requireType(node, value, 'number');
        return {type: 'number', code};
    }

    function numericFallback (left, right, type) {
        const saved = temporary(type);
        const truthy = type === 'real' ? `${saved} != 0 && !isnan(${saved})` : `${saved} != 0`;
        return {type, code: `((${saved} = (${left})), (${truthy}) ? ${saved} : (${right}))`};
    }

    function expression (node, scope, expectedType) {
        if (ts.isParenthesizedExpression(node)) return expression(node.expression, scope, expectedType);
        if (expectedType === 'real') {
            const code = coordinateValue(node, scope);
            if (code !== null) return {type: 'real', code};
        }
        if (expectedType === IMAGE_REFERENCE) {
            const empty = emptyImage(node, scope);
            if (empty) return {type: IMAGE_REFERENCE, code: empty};
        }
        const state = namespaceBinding(node, scope);
        if (state) {
            if (handlerArity(state.type)) refuse(node, 'Use an Arcade handler in an assignment or call.');
            return {type: state.type, code: readBinding(state)};
        }
        if (isUpdate(node)) return {type: lookup(node.operand, scope).type, code: increment(node, scope)};
        if (ts.isBinaryExpression(node) && equality.has(node.operatorToken.kind)) {
            const leftEmpty = emptyImage(node.left, scope);
            const rightEmpty = emptyImage(node.right, scope);
            const image = leftEmpty && hasImageValue(node.right, scope) ? node.right :
                rightEmpty && hasImageValue(node.left, scope) ? node.left : null;
            if (image) {
                const code = requireType(image, expression(image, scope), IMAGE_REFERENCE);
                const operator = node.operatorToken.kind;
                const strict = operator === kinds.EqualsEqualsEqualsToken || operator === kinds.ExclamationEqualsEqualsToken;
                const comparison = equality.get(operator);
                const match = strict ? `(${code}) ${comparison} ${leftEmpty || rightEmpty}` :
                    `${comparison === '==' ? '!' : ''}arcade_image_present(${code})`;
                return {type: 'boolean', code: `(${match})`};
            }
            const candidate = undefinedValue(node.right, scope) ? node.left :
                undefinedValue(node.left, scope) ? node.right : null;
            const binding = candidate && (namespaceBinding(candidate, scope) ??
                (ts.isIdentifier(candidate) ? scope.get(candidate.text) : null));
            if (binding?.state) {
                return {type: 'boolean', code: equality.get(node.operatorToken.kind) === '==' ?
                    `!${binding.symbol}.defined` : `${binding.symbol}.defined`};
            }
            if (binding && LIST_ELEMENTS.has(binding.type)) {
                return {type: 'boolean', code: `(${binding.symbol} ${equality.get(node.operatorToken.kind)} NULL)`};
            }
        }
        if (ts.isCallExpression(node) || ts.isPropertyAccessExpression(node) || ts.isIdentifier(node) ||
            ts.isBinaryExpression(node) || ts.isTaggedTemplateExpression(node) ||
            ts.isElementAccessExpression(node) || ts.isArrayLiteralExpression(node) ||
            (expectedType === 'text' && (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)))) {
            const result = arcadeExpression(node, scope, expectedType);
            if (result) return result;
        }
        if (ts.isIdentifier(node)) {
            const found = lookup(node, scope);
            if (handlerArity(found.type)) refuse(node, 'Use an Arcade handler in an assignment or call.');
            return {type: found.type, code: readBinding(found)};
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
            if (node.operator === kinds.TildeToken) {
                const {code} = bitwiseOperand(node.operand, scope);
                return {type: 'number', code: `arcade_signed_bits(~(uint32_t)(${code}))`};
            }
            if (node.operator === kinds.ExclamationToken) {
                return {type: 'boolean', code: `!(${condition(node.operand, scope)})`};
            }
            if (node.operator === kinds.MinusToken) {
                const operand = expression(node.operand, scope);
                if (operand.type === 'real') return {type: 'real', code: `-(${operand.code})`};
                return {type: 'number', code: checked('0', '-', requireType(node.operand, operand, 'number'))};
            }
        }
        if (ts.isConditionalExpression(node)) {
            const test = condition(node.condition, scope);
            const imageType = expectedType === IMAGE_REFERENCE ||
                hasImageValue(node.whenTrue, scope) || hasImageValue(node.whenFalse, scope) ? IMAGE_REFERENCE : undefined;
            const branchType = expectedType === 'text' || LIST_ELEMENTS.has(expectedType) ? expectedType : imageType;
            const yes = expression(node.whenTrue, scope, branchType);
            const no = requireType(node.whenFalse, expression(node.whenFalse, scope, yes.type), yes.type);
            if (yes.type === TILE_LOCATION || yes.type === SPRITE_REFERENCE) refuse(node, 'Use number or boolean values in an Arcade conditional expression.');
            return {type: yes.type, code: `((${test}) ? (${yes.code}) : (${no}))`};
        }
        if (ts.isBinaryExpression(node)) {
            const op = node.operatorToken.kind;
            if (bitwise.has(op) || shifts.has(op)) {
                const nodes = [node.left, node.right];
                const code = sequence(nodes, nodes.map(part => bitwiseOperand(part, scope)), ([left, right]) =>
                    shifts.has(op) ? `${shifts.get(op)}(${left}, ${right})` :
                        `arcade_signed_bits((uint32_t)(${left}) ${bitwise.get(op)} (uint32_t)(${right}))`);
                return {type: 'number', code};
            }
            if (logical.has(op) && (expectedType === IMAGE_REFERENCE ||
                hasImageValue(node.left, scope) || hasImageValue(node.right, scope))) {
                const leftImage = requireType(node.left, expression(node.left, scope, IMAGE_REFERENCE), IMAGE_REFERENCE);
                const rightImage = requireType(node.right, expression(node.right, scope, IMAGE_REFERENCE), IMAGE_REFERENCE);
                const saved = temporary(IMAGE_REFERENCE);
                const [present, empty] = op === kinds.BarBarToken ? [saved, rightImage] : [rightImage, saved];
                return {type: IMAGE_REFERENCE,
                    code: `((${saved} = (${leftImage})), arcade_image_present(${saved}) ? (${present}) : (${empty}))`};
            }
            const left = expression(node.left, scope);
            const right = expression(node.right, scope);
            if (op === kinds.BarBarToken && [left.type, right.type].every(type => type === 'number' || type === 'real')) {
                const type = left.type === 'real' || right.type === 'real' ? 'real' : 'number';
                return numericFallback(requireType(node.left, left, type), requireType(node.right, right, type), type);
            }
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
                if (left.type === SCENE_KIND_INDEX) refuse(node, 'Test an entry in the Arcade scene sprite kind index.');
                if (left.type === BUFFER_REFERENCE) refuse(node, 'Compare Arcade Buffer bytes instead of Buffer identity.');
                if (left.type === SPRITE_REFERENCE) return {type: 'boolean', code: orderedPair(([a, b]) =>
                    `${equality.get(op) === '!=' ? '!' : ''}game_same_sprite(${a}, ${b})`)};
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

    function inferResult (definition, callType, imageSource, realSource) {
        const empty = Symbol('empty image branch');
        const emptyList = Symbol('empty list branch');
        function combine (left, right) {
            if (left === right) return left;
            if (left === emptyList && LIST_ELEMENTS.has(right)) return right;
            if (right === emptyList && LIST_ELEMENTS.has(left)) return left;
            if ((left === 'number' && right === 'real') || (left === 'real' && right === 'number')) return 'real';
            if ((left === empty && right === IMAGE_REFERENCE) || (right === empty && left === IMAGE_REFERENCE)) return IMAGE_REFERENCE;
            return null;
        }
        const inferredBindings = new Map();
        function bindingType (node) {
            if (inferredBindings.has(node)) return inferredBindings.get(node);
            inferredBindings.set(node, null);
            const annotation = node.type?.getText(file);
            let type = null;
            if (annotation === 'Image') type = IMAGE_REFERENCE;
            else if (annotation === 'Buffer') type = BUFFER_REFERENCE;
            else if (annotation === TILEMAP_DATA) type = TILEMAP_DATA;
            else if (annotation === 'Sprite') type = SPRITE_REFERENCE;
            else if (node.type?.kind === kinds.BooleanKeyword) type = 'boolean';
            else if (node.type?.kind === kinds.NumberKeyword || numericEnums.has(annotation)) type = 'number';
            else if (node.type?.kind === kinds.StringKeyword) type = 'text';
            else if (node.type) type = listType(node.type);
            else if (node.initializer) type = infer(node.initializer);
            else if (ts.isVariableDeclaration(node) && (node.parent.flags & ts.NodeFlags.Let) &&
                ts.isBlock(node.parent.parent.parent)) type = 'number';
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
            if (realSource(node)) return 'real';
            if (ts.isParenthesizedExpression(node)) return infer(node.expression);
            if (ts.isNumericLiteral(node) || isUpdate(node)) return 'number';
            if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) return 'text';
            if (node.kind === kinds.TrueKeyword || node.kind === kinds.FalseKeyword) return 'boolean';
            if (node.kind === kinds.NullKeyword) return empty;
            if (ts.isIdentifier(node)) return identifierType(node) ?? (node.text === 'undefined' ? empty : null);
            if (imageSource(node)) return IMAGE_REFERENCE;
            if (ts.isArrayLiteralExpression(node)) {
                if (!node.elements.length) return emptyList;
                const element = infer(node.elements[0]);
                for (const [type, item] of LIST_ELEMENTS) {
                    if (item.type === element && node.elements.every(entry => infer(entry) === element)) return type;
                }
            }
            if (ts.isPropertyAccessExpression(node)) {
                const receiver = infer(node.expression);
                const field = node.name.text;
                if ((receiver === IMAGE_REFERENCE || receiver === TILEMAP_DATA) && ['width', 'height'].includes(field)) return 'number';
                if (receiver === TILEMAP_DATA && field === 'scale') return 'number';
                if (receiver === BUFFER_REFERENCE && field === 'length') return 'number';
            }
            if (ts.isElementAccessExpression(node) && !node.questionDotToken) {
                const receiver = infer(node.expression);
                return receiver === BUFFER_REFERENCE ? 'number' : LIST_ELEMENTS.get(receiver)?.type ?? null;
            }
            if (ts.isCallExpression(node)) {
                const target = node.expression;
                if (ts.isPropertyAccessExpression(target)) {
                    const receiver = infer(target.expression);
                    if (receiver === IMAGE_REFERENCE) {
                        if (target.name.text === 'getPixel') return 'number';
                        if (target.name.text === 'clone') return IMAGE_REFERENCE;
                    }
                    if (target.name.text === 'shift' || target.name.text === '_pickRandom') {
                        return LIST_ELEMENTS.get(receiver)?.type ?? null;
                    }
                    if (receiver === SPRITE_LIST && target.name.text === 'filter') return SPRITE_LIST;
                    if (receiver === NUMBER_LIST && target.name.text === 'indexOf') return 'number';
                }
                return callType(node);
            }
            if (ts.isPrefixUnaryExpression(node)) {
                if (node.operator === kinds.ExclamationToken) return 'boolean';
                if (node.operator === kinds.MinusToken || node.operator === kinds.TildeToken) return 'number';
            }
            if (ts.isBinaryExpression(node)) {
                const op = node.operatorToken.kind;
                if (ordered.has(op) || equality.has(op)) return 'boolean';
                if (logical.has(op)) {
                    const type = combine(infer(node.left), infer(node.right));
                    if (type === IMAGE_REFERENCE || op === kinds.BarBarToken && (type === 'number' || type === 'real')) return type;
                    return 'boolean';
                }
                if (op === kinds.PlusToken) {
                    const left = infer(node.left), right = infer(node.right);
                    if (left === 'text' || right === 'text') return 'text';
                    return left === 'number' && right === 'number' ? 'number' : null;
                }
                if (arithmetic.has(op) || op === kinds.PercentToken || bitwise.has(op) || shifts.has(op)) return 'number';
            }
            if (ts.isConditionalExpression(node)) {
                return combine(infer(node.whenTrue), infer(node.whenFalse));
            }
            return null;
        }

        let type = null;
        let unsupported = null;
        let emptyReturn = null;
        function visit (node) {
            if (ts.isFunctionLike(node) || unsupported) return;
            if (ts.isReturnStatement(node) && node.expression) {
                const returned = infer(node.expression);
                if (returned === empty || returned === emptyList) emptyReturn ??= node.expression;
                if (returned) type = type ? combine(type, returned) : returned;
                if (!returned || !type) unsupported = node.expression;
            }
            ts.forEachChild(node, visit);
        }
        visit(definition.body);
        if (type === empty || type === emptyList) unsupported = emptyReturn;
        return {type: unsupported ? null : type, unsupported};
    }

    // Tagged templates resolve their tag through the lexical scope.
    function checkImageTag (node) {
        if (ts.isTaggedTemplateExpression(node) && ts.isIdentifier(node.tag) && node.tag.text === 'img') {
            refuse(node.tag, 'Use an Image binding name other than “img” in a scope with img templates.');
        }
        ts.forEachChild(node, checkImageTag);
    }

    function declare (list, scope, suppliedInitializer) {
        if (list.declarations.length !== 1) refuse(list, 'Declare one initialized let or const value.');
        return declareBinding(list.declarations[0], scope, suppliedInitializer);
    }

    function shadowedScalar (node, scope, block) {
        const name = node.name.text;
        const outer = scope.get(name);
        if (!outer?.lexicalBlock || outer.lexicalBlock === block || !ts.isBlock(block) ||
            !['number', 'real', 'boolean'].includes(outer.type)) return undefined;
        for (let ancestor = block.parent; ancestor !== outer.lexicalBlock; ancestor = ancestor.parent) {
            if (!ancestor || ts.isFunctionLike(ancestor)) return undefined;
        }
        // Scope maps are filled in declaration order. Do not resolve a
        // pre-declaration use, including a self-initializer, to the outer value.
        function check (part, captured = false) {
            captured ||= ts.isFunctionLike(part);
            if (ts.isIdentifier(part) && part.text === name && part !== node.name &&
                !(ts.isPropertyAccessExpression(part.parent) && part.parent.name === part)) {
                if (part.pos < node.end) refuse(part, 'Use the shadowed Arcade local after its declaration.');
                if (captured) refuse(part, 'Keep a shadowed Arcade local outside nested callback captures.');
            }
            ts.forEachChild(part, child => { check(child, captured); });
        }
        check(block);
        return outer;
    }

    function declareBinding (node, scope, suppliedInitializer, allowUndefinedScalar = false) {
        const list = node.parent;
        if (!(list.flags & (ts.NodeFlags.Let | ts.NodeFlags.Const)) ||
            !ts.isIdentifier(node.name) || node.exclamationToken) {
            refuse(node, 'Declare an Arcade binding with let or const and an identifier.');
        }
        const block = list.parent.parent;
        const shadowed = shadowedScalar(node, scope, block);
        const annotation = isMotionBinding(node) ? 'real' : declaredType(node.type);
        if (!node.initializer) {
            if (!(list.flags & ts.NodeFlags.Let)) refuse(node, 'Initialize each Arcade const.');
            if (allowUndefinedScalar && (!annotation || annotation === 'number' || annotation === 'boolean')) {
                const type = annotation || 'number';
                const value = {...binding(node.name, scope, shadowed), type, lexicalBlock: ts.isBlock(block) ? block : null, mutable: true, state: true,
                    initializer: '(struct arcade_scalar_state){0}'};
                scope.set(value.name, value);
                return value;
            }
            if (annotation !== IMAGE_REFERENCE) refuse(node, 'Initialize this Arcade value when declaring it.');
        }
        const runtimeImage = !annotation && node.initializer && (list.flags & ts.NodeFlags.Let) &&
            hasImageValue(node.initializer, scope);
        const initial = suppliedInitializer ?? (node.initializer ?
            expression(node.initializer, scope, runtimeImage ? IMAGE_REFERENCE : annotation) :
            {type: IMAGE_REFERENCE, code: 'NULL'});
        const type = annotation || initial.type;
        if (type === SCENE_KIND_INDEX && (!(list.flags & ts.NodeFlags.Const) || !ts.isBlock(block))) {
            refuse(node, 'Capture the Arcade scene sprite kind index in a local const.');
        }
        const localImage = node.name.text === 'img' && type === IMAGE_REFERENCE && ts.isBlock(block);
        if (localImage) checkImageTag(block);
        const localSpriteList = node.name.text === 'sprites' && type === SPRITE_LIST && ts.isBlock(block);
        const value = {...binding(node.name, scope, ['number', 'real', 'boolean'].includes(type) ? shadowed : undefined,
            localImage || localSpriteList), type, lexicalBlock: ts.isBlock(block) ? block : null, mutable: !(list.flags & ts.NodeFlags.Const),
            initializer: requireType(node.initializer, initial, type)};
        scope.set(value.name, value);
        return value;
    }

    function iteratorBinding (list, scope, type, description, shadowOuter = false) {
        const [node] = list.declarations;
        if (!(list.flags & (ts.NodeFlags.Let | ts.NodeFlags.Const)) || list.declarations.length !== 1 ||
            !ts.isIdentifier(node.name) || node.initializer || node.type && node.type.getText(file) !== description) {
            refuse(list, `Use one let or const ${description} as the loop binding.`);
        }
        const shadowed = shadowOuter ? scope.get(node.name.text) : undefined;
        const value = {...binding(node.name, scope, shadowed), type, mutable: !(list.flags & ts.NodeFlags.Const)};
        scope.set(value.name, value);
        return value;
    }

    function declaration (statement, scope, suppliedInitializer) {
        if (statement.modifiers) refuse(statement, 'Declare one initialized let or const value.');
        return declare(statement.declarationList, scope, suppliedInitializer);
    }

    function literalList (node) {
        if (ts.isArrayLiteralExpression(node)) return node.elements.every(literalList);
        return ts.isNumericLiteral(node) || ts.isTaggedTemplateExpression(node) ||
            ts.isPrefixUnaryExpression(node) && node.operator === kinds.MinusToken && ts.isNumericLiteral(node.operand);
    }

    function stateDeclaration (statement, scope, symbol, packedImage = false) {
        const {declarations, flags} = statement.declarationList;
        const [node] = declarations;
        const mutable = Boolean(flags & ts.NodeFlags.Let);
        if (declarations.length !== 1 || !(flags & (ts.NodeFlags.Let | ts.NodeFlags.Const)) ||
            !ts.isIdentifier(node.name) || node.exclamationToken ||
            statement.modifiers?.some(modifier => modifier.kind !== kinds.ExportKeyword)) {
            refuse(statement, 'Declare one Arcade namespace number or boolean using let or const.');
        }
        if (packedImage || node.type?.getText(file) === 'Image') {
            if (!node.initializer && !mutable) refuse(node, 'Initialize an Arcade Image constant.');
            const reference = node.initializer ? requireType(node.initializer, expression(node.initializer, scope, IMAGE_REFERENCE),
                IMAGE_REFERENCE) : 'NULL';
            return {name: node.name.text, symbol, type: IMAGE_REFERENCE, mutable,
                initializer: node.initializer ? `${symbol} = ${reference};` : `(void)${symbol};`,
                inertInitializer: !node.initializer || Boolean(emptyImage(node.initializer, scope)) ||
                    /^&arcade_tile_\d+$/.test(reference)};
        }
        const uninitialized = !node.initializer || undefinedValue(node.initializer, scope);
        const explicitList = listType(node.type);
        if (uninitialized && (!mutable || !node.type)) {
            refuse(node, 'Declare an uninitialized Arcade namespace variable with an explicit number or boolean type.');
        }
        const initial = uninitialized ? null : expression(node.initializer, scope, explicitList);
        const type = declaredType(node.type) ?? initial.type;
        if (LIST_ELEMENTS.has(type)) {
            const code = uninitialized ? 'NULL' : requireType(node.initializer, initial, type);
            const literal = !uninitialized && ts.isArrayLiteralExpression(node.initializer) && literalList(node.initializer);
            return {name: node.name.text, symbol, type, mutable, initializer: `${symbol} = ${code};`,
                inertInitializer: uninitialized || literal};
        }
        if (type !== 'number' && type !== 'boolean') refuse(node, 'Use a number or boolean for Arcade namespace state.');
        const value = {name: node.name.text, symbol, type, mutable, state: true};
        const initializer = initial ? writeBinding(value, requireType(node.initializer, initial, type)) :
            node.initializer ? `${symbol}.defined = false;` : null;
        const inertInitializer = !initial || /^(?:-?\d+|INT32_MIN|true|false)$/.test(initial.code);
        return {...value, initializer, inertInitializer};
    }

    function isWorkerType (node) {
        return node && ts.isFunctionTypeNode(node) && !node.typeParameters &&
            !node.parameters.length && node.type.kind === kinds.VoidKeyword;
    }

    function handlerType (node) {
        if (isWorkerType(node)) return BACKGROUND_WORKER;
        const arity = node.parameters.length;
        if (node.typeParameters || node.type.kind !== kinds.VoidKeyword || !arity ||
            !node.parameters.every(param => ts.isIdentifier(param.name) && param.type?.kind === kinds.NumberKeyword &&
                !param.dotDotDotToken && !param.questionToken && !param.initializer && !param.modifiers)) {
            refuse(node, 'Use a synchronous Arcade handler with required number arguments and a void result.');
        }
        const type = 'arcade_number_handler_' + arity;
        handlerTypes.set(type, arity);
        return type;
    }

    function parameterType (node, enumName = null) {
        if (!ts.isIdentifier(node.name) || node.dotDotDotToken || node.questionToken || node.modifiers) {
            refuse(node, 'Use a named number, boolean, string, tiles.Location or Sprite parameter.');
        }
        if (!node.type && node.initializer) {
            if (ts.isNumericLiteral(node.initializer)) return 'number';
            if ([kinds.TrueKeyword, kinds.FalseKeyword].includes(node.initializer.kind)) return 'boolean';
        }
        if (node.type?.kind === kinds.StringKeyword) return 'text';
        if (node.type && ts.isFunctionTypeNode(node.type)) return handlerType(node.type);
        return node.type?.getText(file) === 'Sprite' ? SPRITE_REFERENCE :
            enumName && numericEnums.has(enumName) ? 'number' : declaredType(node.type, node);
    }

    function parameter (node, scope, type, globals, shadowsProcedure = false) {
        const namedImg = type === IMAGE_REFERENCE && node.name.text === 'img';
        if (namedImg) checkImageTag(node.parent);
        const value = {...binding(node.name, scope, globals.get(node.name.text), namedImg || shadowsProcedure), type, mutable: true};
        if (type === SPRITE_REFERENCE) value.spriteParameter = node;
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
        if (value.type === 'real') {
            const operator = node.operator === kinds.PlusPlusToken ? '++' : '--';
            return ts.isPostfixUnaryExpression(node) ? value.symbol + operator : operator + value.symbol;
        }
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
        if (op === kinds.EqualsToken && LIST_ELEMENTS.has(value.type) && undefinedValue(node.right, scope)) {
            return writeBinding(value, 'NULL');
        }
        const right = expression(node.right, scope, value.type);
        if (op === kinds.EqualsToken) return writeBinding(value, requireType(node.right, right, value.type));
        if (compound.has(op)) {
            if (value.type !== 'number' && value.type !== 'real') refuse(node.left, 'An arithmetic assignment needs a number.');
            const rhs = {type: value.type, code: requireType(node.right, right, value.type)};
            const symbol = compound.get(op);
            const result = sequence([node.left, node.right], [{type: value.type, code: readBinding(value)}, rhs],
                ([left, rightCode]) => value.type === 'real' ?
                    (symbol === '%' ? `fmod((${left}), (${rightCode}))` : `((${left}) ${symbol} (${rightCode}))`) :
                    (symbol === '%' ? remainder(left, rightCode) : checked(left, symbol, rightCode)));
            return writeBinding(value, result);
        }
        refuse(node, 'Use =, +=, -=, *= or %= for value assignments.');
    }

    function assignNamespace (node, scope) {
        return ts.isBinaryExpression(node) && namespaceBinding(node.left, scope) ? assignment(node, scope) : null;
    }

    return {expression, numericFallback, condition, emptyImage, inferResult, requireType, declaration, declare, declareBinding, stateDeclaration, parameter, parameterType, handlerType, handlerArity, handlerTypes, isWorkerType, listType,
        assignment, assignNamespace, update, isUpdate, iteratorBinding, mutableValue, writeBinding, cType: type => LIST_ELEMENTS.has(type) ? 'struct arcade_list *' : handlerArity(type) ? type : TYPES[type]};
}
