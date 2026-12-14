// SPDX-License-Identifier: BSD-3-Clause
import {createRequire} from 'node:module';
import {arcadeValues, TILE_LOCATION} from './lower-values.mjs';
import {arcadeProjectAssetLookup, arcadeProjectSources} from './project.mjs';
import {lowerArcadeTilemap, lowerProjectTilemap, paletteIndex} from './lower-tilemap.mjs';

const requireGui = createRequire(new URL('../../../packages/scratch-gui/package.json', import.meta.url));
const ts = requireGui('typescript');

const BUTTONS = new Map(
    ['left', 'right', 'A', 'up', 'down', 'B'].map(button => ['controller.' + button, button.toLowerCase()])
);

const CENTER_ROUNDING = new Map([
    ['Math.floor', 'ARCADE_FLOOR'], ['Math.ceil', 'ARCADE_CEIL'], ['Math.round', 'ARCADE_ROUND']
]);

const EDGES = new Map([
    ['left', 'ARCADE_EDGE_LEFT'], ['right', 'ARCADE_EDGE_RIGHT'],
    ['top', 'ARCADE_EDGE_TOP'], ['bottom', 'ARCADE_EDGE_BOTTOM']
]);
const RANDOM_CALLS = new Set(['randint', 'Math.randomRange', 'tiles.getRandomTileByType', 'tiles.placeOnRandomTile']);

const SPRITE_KINDS = new Set(['SpriteKind.Player', 'SpriteKind.Enemy', 'SpriteKind.Food', 'SpriteKind.Projectile']);

const SPRITE_FLAGS = new Map([
    ['SpriteFlag.Invisible', 'ARCADE_INVISIBLE'],
    ['SpriteFlag.GhostThroughSprites', 'ARCADE_GHOST_THROUGH_SPRITES'],
    ['SpriteFlag.RelativeToCamera', 'ARCADE_RELATIVE_TO_CAMERA'],
    ['SpriteFlag.GhostThroughWalls', 'ARCADE_GHOST_THROUGH_WALLS'],
    ['SpriteFlag.GhostThroughTiles', 'ARCADE_GHOST_THROUGH_TILES'],
    ['SpriteFlag.StayInScreen', 'ARCADE_STAY_IN_SCREEN'],
    ['SpriteFlag.BounceOnWall', 'ARCADE_BOUNCE_ON_WALL'],
    ['SpriteFlag.DestroyOnWall', 'ARCADE_DESTROY_ON_WALL'],
    ['SpriteFlag.AutoDestroy', 'ARCADE_AUTO_DESTROY']
]);

const LAYER_ALIGNMENTS = new Map([
    ['BackgroundAlignment.Left', 'ARCADE_ALIGN_LEFT'], ['BackgroundAlignment.Right', 'ARCADE_ALIGN_RIGHT'],
    ['BackgroundAlignment.Top', 'ARCADE_ALIGN_TOP'], ['BackgroundAlignment.Bottom', 'ARCADE_ALIGN_BOTTOM'],
    ['BackgroundAlignment.Center', 'ARCADE_ALIGN_CENTER']
]);

export function lowerArcadeProbe (source, filename = 'game.ts', projectFiles = null) {
    const segments = [];
    let combined = '';
    for (const entry of arcadeProjectSources(source, filename, projectFiles)) {
        const firstLine = segments.length ? segments.at(-1).nextLine : 0;
        const text = entry.source.replace(/\r\n?/g, '\n');
        segments.push({filename: entry.filename, firstLine, nextLine: firstLine + text.split('\n').length + 1});
        combined += text + '\n;\n';
    }
    const file = ts.createSourceFile(filename, combined, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const sourceLocation = position => {
        const {line, character} = file.getLineAndCharacterOfPosition(position);
        const segment = segments.findLast(entry => entry.firstLine <= line);
        return {filename: segment.filename, line: line - segment.firstLine + 1, column: character + 1};
    };
    const at = position => {
        const {filename, line, column} = sourceLocation(position);
        return `${filename}:${line}:${column}`;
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
    const updates = [];
    let layerCount = 0;
    const overlaps = [];
    const tileOverlaps = [];
    const wallHits = [];
    let contact;
    const callbackSprites = new Map();
    const globals = new Map();
    const tilemaps = new Map();
    const mapDefinitions = [];
    const emittedImages = new Map();
    const animationFrames = [];
    const namedAnimations = new Map();
    const queriedKinds = new Set();
    const emittedAnimations = new Map();
    const functions = new Map();
    const reserved = new Set(['scene', 'sprites', 'controller', 'music', 'game', 'img', 'assets', 'hex', 'tiles', 'tilemap', 'animation', 'Math', 'TileScale', 'SpriteKind', 'SpriteFlag', 'CameraProperty', 'CollisionDirection', 'randint', 'ControllerButtonEvent', 'BackgroundAlignment']);
    const values = arcadeValues(ts, file, refuse, reserved, arcadeExpression);
    const checkDrawOrder = node => {
        let draws = 0, cameraReads = 0;
        function visit (part) {
            if (ts.isFunctionLike(part)) return;
            if (ts.isCallExpression(part)) {
                if (RANDOM_CALLS.has(name(part.expression))) draws++;
                if (name(part.expression) === 'scene.cameraProperty') cameraReads++;
            }
            ts.forEachChild(part, visit);
        }
        visit(node);
        if (draws && draws + cameraReads > 1) refuse(node, 'Evaluate each Arcade random draw in its own statement.');
    };
    const located = (node, statement) => {
        const location = sourceLocation(node.getStart(file));
        return `#line ${location.line} ${JSON.stringify(location.filename)}\n${statement}`;
    };
    const integerExpression = (node, scope) => values.requireType(node, values.expression(node, scope), 'number');
    const sprites = new Map();
    const imageAssets = new Map();
    let projectAssets;
    const isProjectImage = node => node && ts.isTaggedTemplateExpression(node) &&
        ['assets.image', 'assets.tile'].includes(name(node.tag));
    const isSdkImage = asset => asset?.startsWith('sprites.') || asset?.startsWith('myTiles.');
    const isImageInitializer = node => node && (isSdkImage(imageAssetName(node)) ||
        (ts.isTaggedTemplateExpression(node) && (name(node.tag) === 'img' || isProjectImage(node))));
    const isProjectAnimation = node => node && ts.isTaggedTemplateExpression(node) && name(node.tag) === 'assets.animation';
    const isProjectMap = node => node && ts.isTaggedTemplateExpression(node) && name(node.tag) === 'tilemap';
    const assetLookup = node => {
        try {
            return projectAssets ||= arcadeProjectAssetLookup(projectFiles);
        } catch (error) {
            refuse(node, `Could not read Arcade project galleries. ${error.message}`);
        }
    };
    const imageAssetName = node => {
        if (ts.isIdentifier(node)) return node.text;
        if (ts.isPropertyAccessExpression(node) && !node.questionDotToken) {
            const receiver = imageAssetName(node.expression);
            return receiver ? `${receiver}.${node.name.text}` : null;
        }
        return null;
    };
    const indexedRows = ({width, height, pixels}) => Array.from({length: height}, (_, y) =>
        Array.from(pixels.subarray(y * width, (y + 1) * width), pixel => pixel.toString(16)).join(''));
    const literalImage = (image, maxWidth, maxHeight) => {
        const assetName = imageAssetName(image);
        let rows = imageAssets.get(assetName);
        if (!rows && isSdkImage(assetName)) {
            const asset = assetLookup(image).tileImage(assetName);
            if (asset && asset.width <= maxWidth && asset.height <= maxHeight) rows = indexedRows(asset);
            else if (asset) refuse(image, `Expected a rectangular Arcade image up to ${maxWidth} × ${maxHeight} pixels.`);
        }
        if (!rows) {
            if (assetName) refuse(image, `Unknown Arcade image asset “${assetName}”.`);
            if (!isImageInitializer(image) || !ts.isNoSubstitutionTemplateLiteral(image.template)) {
                refuse(image, 'Expected a literal Arcade img image, a project assets.image template or a constant image name.');
            }
            if (isProjectImage(image)) {
                const key = image.template.text.trim();
                const kind = name(image.tag) === 'assets.tile' ? 'tile' : 'image';
                const asset = assetLookup(image).lookup(kind, key);
                if (!asset) refuse(image, `Unknown Arcade project ${kind} “${key}”.`);
                if (asset.width > maxWidth || asset.height > maxHeight) {
                    refuse(image, `Expected a rectangular Arcade image up to ${maxWidth} × ${maxHeight} pixels.`);
                }
                rows = indexedRows(asset);
            } else {
                rows = image.template.text.trim().split(/\r?\n/).map(row => row.replace(/\s/g, ''));
            }
        }
        const width = rows[0].length;
        if (!width || width > maxWidth || rows.length > maxHeight ||
            rows.some(row => row.length !== width || !/^[.0-9a-f]+$/i.test(row))) {
            refuse(image, `Expected a rectangular Arcade image up to ${maxWidth} × ${maxHeight} pixels.`);
        }
        return rows;
    };
    const declareImage = (statement, namespace) => {
        const [declaration] = statement.declarationList.declarations;
        const modifiers = statement.modifiers || [];
        if (!(statement.declarationList.flags & ts.NodeFlags.Const) ||
            statement.declarationList.declarations.length !== 1 || !ts.isIdentifier(declaration.name) ||
            (declaration.type && name(declaration.type) !== 'Image') || !isImageInitializer(declaration.initializer) ||
            (namespace ? modifiers.length !== 1 || modifiers[0].kind !== ts.SyntaxKind.ExportKeyword : modifiers.length)) {
            refuse(statement, namespace ? 'Declare each namespace member as an exported const literal Arcade image.' :
                'Declare each Arcade image as a const literal in its own statement.');
        }
        const key = namespace ? `${namespace}.${declaration.name.text}` : declaration.name.text;
        if (reserved.has(key) || globals.has(key) || imageAssets.has(key)) {
            refuse(declaration.name, 'Declare a unique Arcade image name.');
        }
        imageAssets.set(key, literalImage(declaration.initializer, 160, 120));
        if (!namespace) reserved.add(key);
    };
    const imageCall = (image, runtime, slot, suffix = []) => {
        const backdrop = runtime === 'game_backdrop' || runtime === 'game_parallax';
        const rows = literalImage(image, backdrop ? 160 : 16, backdrop ? 120 : 16);
        const width = rows[0].length;
        const pixelValues = row => Array.from(row, paletteIndex).join(', ');
        const pixels = backdrop ? '\n    ' + rows.map(pixelValues).join(',\n    ') + '\n' : pixelValues(rows.join(''));
        const args = slot === undefined ? [width, rows.length] : [slot, width, rows.length];
        return body([`static const unsigned char pixels[] = {${pixels}};`,
            `${runtime}(${[...args, 'pixels', ...suffix].join(', ')});`]);
    };
    const spriteKind = node => {
        const kind = name(node);
        if (!SPRITE_KINDS.has(kind)) refuse(node, 'Expected a built-in Arcade sprite kind.');
        return kind;
    };
    const kindMask = kindNode => {
        const kind = spriteKind(kindNode);
        queriedKinds.add(kind);
        return 'arcade_kind_' + kind.slice('SpriteKind.'.length);
    };
    const spriteDefinition = form => {
        if (!ts.isCallExpression(form) || name(form.expression) !== 'sprites.create') {
            refuse(form, 'Expected sprites.create with a literal image and a built-in kind.');
        }
        const [image, kind] = call(form, 2);
        return {image, kind: spriteKind(kind)};
    };
    const spriteSlot = key => callbackSprites.get(key) ?? sprites.get(key)?.slot;
    const spriteMember = node => {
        if (!ts.isPropertyAccessExpression(node) || node.questionDotToken || !ts.isIdentifier(node.expression)) return null;
        const slot = spriteSlot(node.expression.text);
        return slot === undefined ? null : {slot, member: node.name.text};
    };
    const tileLocation = (form, scope) => values.requireType(form, values.expression(form, scope), TILE_LOCATION);
    const isLocation = (form, scope) => {
        if (ts.isParenthesizedExpression(form)) return isLocation(form.expression, scope);
        if (ts.isIdentifier(form)) return form.text === contact?.name || scope.get(form.text)?.type === TILE_LOCATION;
        if (!ts.isCallExpression(form)) return false;
        return ['tiles.getTileLocation', 'tiles.getRandomTileByType'].includes(name(form.expression)) ||
            (ts.isPropertyAccessExpression(form.expression) && ['tilemapLocation', 'getNeighboringLocation'].includes(form.expression.name.text));
    };
    const imageRowsReference = rows => {
        const pixels = rows.map(row => Array.from(row, paletteIndex));
        const key = JSON.stringify(pixels);
        let image = emittedImages.get(key);
        if (!image) {
            const symbol = `arcade_tile_${emittedImages.size}`;
            const data = pixels.map(row => row.join(', ')).join(',\n    ');
            image = {
                symbol,
                declarations: [
                    `static const unsigned char ${symbol}_pixels[] = {\n    ${data}\n};`,
                    `static const struct arcade_image ${symbol} = {${rows[0].length}, ${rows.length}, ${symbol}_pixels};`
                ]
            };
            emittedImages.set(key, image);
        }
        return '&' + image.symbol;
    };
    const imageReference = (node, maxSize = 32) => imageRowsReference(literalImage(node, maxSize, maxSize));
    const projectAnimation = node => {
        if (!ts.isNoSubstitutionTemplateLiteral(node.template)) refuse(node, 'Expected a literal Arcade project animation name.');
        const key = node.template.text.trim();
        const lookup = assetLookup(node);
        let resource;
        try {
            resource = lookup.animation(key);
        } catch (error) {
            refuse(node, `Invalid Arcade project animation “${key}”. ${error.message}`);
        }
        if (!resource) refuse(node, `Unknown Arcade project animation “${key}”.`);
        if (resource.width > 16 || resource.height > 16) {
            refuse(node, 'Expected Arcade animation frames up to 16 × 16 pixels.');
        }
        return resource;
    };
    const emitAnimation = frames => {
        const symbol = `arcade_animation_${animationFrames.length}`;
        animationFrames.push(`static const struct arcade_image *const ${symbol}[] = {${frames.join(', ')}};`);
        return {symbol, count: frames.length};
    };
    const animationReference = node => {
        const resource = isProjectAnimation(node) ? projectAnimation(node) :
            ts.isIdentifier(node) ? namedAnimations.get(node.text) : null;
        if (resource) {
            if (!emittedAnimations.has(resource)) {
                emittedAnimations.set(resource, emitAnimation(resource.frames.map(({pixels}) =>
                    imageRowsReference(indexedRows({width: resource.width, height: resource.height, pixels})))));
            }
            return emittedAnimations.get(resource);
        }
        if (!ts.isArrayLiteralExpression(node) || !node.elements.length || node.elements.length > 32) {
            refuse(node, 'Expected a literal array of 1 through 32 Arcade image frames or a project animation.');
        }
        return emitAnimation(node.elements.map(image => imageReference(image, 16)));
    };
    function arcadeExpression (form, scope) {
        if (ts.isIdentifier(form)) {
            return form.text === contact?.name ? {type: TILE_LOCATION,
                code: `(struct arcade_tile_location){${contact.prefix}_column, ${contact.prefix}_row, true}`} : null;
        }
        if (ts.isPropertyAccessExpression(form)) {
            if (!form.questionDotToken && contact && name(form.expression) === contact.name) {
                if (form.name.text === 'column' || form.name.text === 'row') {
                    return {type: 'number', code: `${contact.prefix}_${form.name.text}`};
                }
                if (!['x', 'y'].includes(form.name.text)) refuse(form, `Use column or row, or x or y to read the ${contact.kind} location.`);
            }
            if (!form.questionDotToken && isLocation(form.expression, scope)) {
                const field = form.name.text;
                if (!['column', 'row', 'x', 'y'].includes(field)) refuse(form, 'Use column or row, or x or y to read an Arcade tile location.');
                const accessor = field === 'x' || field === 'y' ? 'game_tile_location_pixel' : 'game_tile_location_axis';
                return {type: 'number', code:
                    `${accessor}(${tileLocation(form.expression, scope)}, ${field === 'column' || field === 'x'}, __FILE__, __LINE__)`};
            }
            if (form.name.text === 'length' && !form.questionDotToken && ts.isCallExpression(form.expression)) {
                const producer = name(form.expression.expression);
                if (producer === 'sprites.allOfKind') {
                    const [kind] = call(form.expression, 1);
                    return {type: 'number', code: `game_count_sprites(${kindMask(kind)})`};
                }
                if (producer === 'tiles.getTilesByType') {
                    const [image] = call(form.expression, 1);
                    return {type: 'number', code: `game_tile_count(${imageReference(image)})`};
                }
            }
            const target = spriteMember(form);
            const edge = EDGES.get(target?.member);
            if (edge) return {type: 'number', code: `game_sprite_edge(${target.slot}, ${edge}, __FILE__, __LINE__)`};
            if (target?.member === 'z') return {type: 'number', code: `game_sprite_z(${target.slot})`};
            if (target?.member === 'lifespan') {
                return {type: 'number', code: `game_sprite_lifespan(${target.slot}, __FILE__, __LINE__)`};
            }
            if (target?.member === 'vx' || target?.member === 'vy') {
                return {type: 'number', code: `game_sprite_velocity(${target.slot}, ${target.member === 'vx'}, __FILE__, __LINE__)`};
            }
            if (target && /^[af][xy]$/.test(target.member)) {
                return {type: 'number', code: `game_sprite_motion_rate(${target.slot}, ${target.member.endsWith('x')}, ${target.member.startsWith('f')})`};
            }
            if (target?.member === 'width' || target?.member === 'height') {
                return {type: 'number', code: `game_sprite_size(${target.slot}, ${target.member === 'width'})`};
            }
            if (target?.member === 'x' || target?.member === 'y') {
                refuse(form, 'A sprite center can be fractional. Use Math.floor, Math.ceil or Math.round to read it as an integer.');
            }
            return null;
        }
        const api = name(form.expression);
        const target = spriteMember(form.expression);
        if (target?.member === 'tilemapLocation') {
            call(form, 0);
            return {type: TILE_LOCATION, code: `game_sprite_tile(${target.slot})`};
        }
        if (ts.isPropertyAccessExpression(form.expression) && form.expression.name.text === 'getNeighboringLocation') {
            const [direction] = call(form, 1);
            const offsets = new Map([
                ['CollisionDirection.Left', '-1, 0'], ['CollisionDirection.Top', '0, -1'],
                ['CollisionDirection.Right', '1, 0'], ['CollisionDirection.Bottom', '0, 1']
            ]);
            const offset = offsets.get(name(direction));
            if (!offset) refuse(direction, 'Use a supported Arcade CollisionDirection.');
            return {type: TILE_LOCATION, code:
                `game_neighbor_tile(${tileLocation(form.expression.expression, scope)}, ${offset}, __FILE__, __LINE__)`};
        }
        if (api === 'scene.cameraProperty' || api === 'scene.cameraLeft' || api === 'scene.cameraTop') {
            let property = api === 'scene.cameraLeft' ? 'DRAW_LEFT' : 'DRAW_TOP';
            if (api === 'scene.cameraProperty') {
                const [argument] = call(form, 1);
                const match = /^CameraProperty\.(X|Y|Left|Right|Top|Bottom)$/.exec(name(argument));
                if (!match) refuse(argument, 'Use a supported Arcade CameraProperty.');
                property = match[1].toUpperCase();
            } else {
                call(form, 0);
            }
            return {type: 'number', code: `arcade_checked_number(game_camera_property(ARCADE_CAMERA_${property}), __FILE__, __LINE__)`};
        }
        if (api === 'tiles.getRandomTileByType') {
            const [image] = call(form, 1);
            return {type: TILE_LOCATION, code: `game_random_tile(${imageReference(image)})`};
        }
        if (api === 'randint' || api === 'Math.randomRange') {
            const [first, second] = call(form, 2);
            return {type: 'number', code: `game_randint(${integerExpression(first, scope)}, ${integerExpression(second, scope)})`};
        }
        if (api === 'scene.screenWidth' || api === 'scene.screenHeight') {
            call(form, 0);
            return {type: 'number', code: `game_screen_dimension(${api === 'scene.screenWidth'})`};
        }
        if (api === 'scene.backgroundColor') {
            call(form, 0);
            return {type: 'number', code: 'game_background_color()'};
        }
        if (api === 'tiles.getTileLocation') {
            const [column, row] = call(form, 2);
            return {type: TILE_LOCATION,
                code: `game_tile_location(${integerExpression(column, scope)}, ${integerExpression(row, scope)})`};
        }
        if (api === 'tiles.tileAtLocationEquals') {
            const [location, image] = call(form, 2);
            return {type: 'boolean', code: `game_tile_equals(${tileLocation(location, scope)}, ${imageReference(image)})`};
        }
        if (api === 'tiles.tileAtLocationIsWall') {
            const [location] = call(form, 1);
            return {type: 'boolean', code: `game_tile_is_wall(${tileLocation(location, scope)})`};
        }
        const rounding = CENTER_ROUNDING.get(api);
        if (rounding) {
            const [coordinate] = call(form, 1);
            const target = spriteMember(coordinate);
            if (target?.member === 'vx' || target?.member === 'vy') {
                return {type: 'number', code:
                    `game_sprite_velocity_rounded(${target.slot}, ${target.member === 'vx'}, ${rounding})`};
            }
            const edge = EDGES.get(target?.member);
            if (edge) return {type: 'number', code: `game_sprite_edge_rounded(${target.slot}, ${edge}, ${rounding})`};
            if (target?.member !== 'x' && target?.member !== 'y') {
                refuse(coordinate, 'Round a named Arcade sprite coordinate or velocity.');
            }
            return {type: 'number', code:
                `game_sprite_center(${target.slot}, ${target.member === 'x'}, ${rounding})`};
        }
        if (api === 'game.runtime') {
            call(form, 0);
            return {type: 'number', code: 'arcade_checked_number(game_runtime_ms(), __FILE__, __LINE__)'};
        }
        const button = api.endsWith('.isPressed') ? BUTTONS.get(api.slice(0, -'.isPressed'.length)) : undefined;
        if (button) {
            call(form, 0);
            return {type: 'boolean', code: `game_button_pressed(ARCADE_BUTTON_${button.toUpperCase()})`};
        }
        if (target?.member !== 'overlapsWith') return null;
        const [other] = call(form, 1);
        const slot = ts.isIdentifier(other) ? spriteSlot(other.text) : undefined;
        if (slot === undefined) refuse(other, 'Expected a named Arcade sprite to test for overlap.');
        return {type: 'boolean', code: `game_overlaps(${target.slot}, ${slot})`};
    }
    const setSpriteProperty = (operation, scope) => {
        if (!ts.isBinaryExpression(operation)) return null;
        const target = spriteMember(operation.left);
        if (!target) return null;
        const operator = operation.operatorToken.kind;
        if (target.member === 'lifespan') {
            if (operator !== ts.SyntaxKind.EqualsToken) refuse(operation, 'Assign an integer Arcade sprite lifespan with =.');
            return `game_set_lifespan(${target.slot}, ${integerExpression(operation.right, scope)});`;
        }
        if (target.member === 'z' && operator === ts.SyntaxKind.EqualsToken) {
            return `game_z(${target.slot}, ${integerExpression(operation.right, scope)});`;
        }
        if (target.member === 'vx' || target.member === 'vy') {
            if (contact) refuse(operation, `Change sprite velocity outside the synchronous ${contact.kind} callback.`);
            if (operator !== ts.SyntaxKind.EqualsToken) refuse(operation, 'Assign an integer Arcade sprite velocity with =.');
            return `game_set_velocity_axis(${target.slot}, ${target.member === 'vx'}, ${integerExpression(operation.right, scope)});`;
        }
        if (/^[af][xy]$/.test(target.member)) {
            if (contact) refuse(operation, `Change sprite acceleration or friction outside the synchronous ${contact.kind} callback.`);
            if (operator !== ts.SyntaxKind.EqualsToken) refuse(operation, 'Assign an integer Arcade sprite acceleration or friction with =.');
            return `game_set_motion_rate(${target.slot}, ${target.member.endsWith('x')}, ${target.member.startsWith('f')}, ${integerExpression(operation.right, scope)});`;
        }
        const edge = EDGES.get(target.member);
        if (target.member !== 'x' && target.member !== 'y' && !edge) return null;
        if (contact) refuse(operation, `Move sprites outside the synchronous ${contact.kind} callback.`);
        if (operator !== ts.SyntaxKind.EqualsToken && operator !== ts.SyntaxKind.PlusEqualsToken &&
            operator !== ts.SyntaxKind.MinusEqualsToken) {
            refuse(operation, 'Use =, += or -= to change this Arcade sprite coordinate.');
        }
        const amount = integerExpression(operation.right, scope);
        const horizontal = ['x', 'left', 'right'].includes(target.member);
        if (operator === ts.SyntaxKind.EqualsToken) {
            return edge ? `game_set_edge(${target.slot}, ${edge}, ${amount});` :
                `game_set_axis(${target.slot}, ${horizontal}, ${amount});`;
        }
        const step = operator === ts.SyntaxKind.MinusEqualsToken ? `-(int64_t)(${amount})` : amount;
        return `game_move(${target.slot}, ${horizontal ? `${step}, 0` : `0, ${step}`});`;
    };
    const projectTilemap = (form, fresh) => {
        if (!ts.isNoSubstitutionTemplateLiteral(form.template)) refuse(form, 'Expected a literal Arcade project tilemap name.');
        const key = form.template.text.trim();
        const lookup = assetLookup(form);
        const entry = lookup.tilemap(key);
        if (!entry) refuse(form, `Unknown Arcade project tilemap “${key}”.`);
        return lowerProjectTilemap(entry, form, mapDefinitions.length, lookup, refuse, fresh);
    };
    const createTilemap = (form, fresh = false) => {
        if (mapDefinitions.length === 8) refuse(form, 'This probe supports up to eight tilemap instances.');
        const map = isProjectMap(form) ? projectTilemap(form, fresh) :
            lowerArcadeTilemap(ts, form, mapDefinitions.length, {name, call, refuse, literalImage});
        mapDefinitions.push(map);
        return map;
    };
    const visualCall = (form, scope) => {
        const api = name(form.expression);
        if (api === 'tiles.setCurrentTilemap' || api === 'tiles.setTilemap') {
            if (contact) refuse(form, `Switch the tilemap outside the synchronous ${contact.kind} callback.`);
            const [map] = call(form, 1);
            if (map.kind === ts.SyntaxKind.NullKeyword) return 'game_set_tilemap(0);';
            const reference = ts.isIdentifier(map) ? tilemaps.get(map.text) : createTilemap(map, true);
            if (!reference) refuse(map, 'Expected a declared Arcade tilemap.');
            reference.used = true;
            const {symbol, imageCount} = reference;
            return reference.fresh ?
                `game_set_fresh_tilemap(&${symbol}, ${symbol}_cells_initial, ${symbol}_walls_initial, ${imageCount});` :
                `game_set_tilemap(&${symbol});`;
        }
        if (api === 'tiles.placeOnRandomTile') {
            if (contact) refuse(form, `Move sprites outside the synchronous ${contact.kind} callback.`);
            const [sprite, image] = call(form, 2);
            const slot = ts.isIdentifier(sprite) ? spriteSlot(sprite.text) : undefined;
            if (slot === undefined) refuse(sprite, 'Expected a named Arcade sprite to place on a tile.');
            return `game_place_on_random_tile(${slot}, ${imageReference(image)});`;
        }
        if (api === 'tiles.placeOnTile') {
            if (contact) refuse(form, `Move sprites outside the synchronous ${contact.kind} callback.`);
            const [sprite, location] = call(form, 2);
            const slot = ts.isIdentifier(sprite) ? spriteSlot(sprite.text) : undefined;
            if (slot === undefined) refuse(sprite, 'Expected a named Arcade sprite to place on a tile.');
            return `game_place_on_tile(${slot}, ${tileLocation(location, scope)});`;
        }
        if (api === 'tiles.setTileAt' || api === 'tiles.setWallAt') {
            if (contact?.prefix === 'wall') refuse(form, 'Edit tiles outside the synchronous wall callback.');
            const [location, value] = call(form, 2);
            const cell = tileLocation(location, scope);
            if (api === 'tiles.setTileAt') return `game_set_tile(${cell}, ${imageReference(value)});`;
            const on = values.requireType(value, values.expression(value, scope), 'boolean');
            return `game_set_wall(${cell}, ${on});`;
        }
        if (api === 'animation.runImageAnimation') {
            if (form.arguments.length < 2 || form.arguments.length > 4) {
                refuse(form, 'Expected a sprite, animation frames, and optional interval and loop settings.');
            }
            const [sprite, frames, interval, loop] = call(form, form.arguments.length);
            const slot = ts.isIdentifier(sprite) ? spriteSlot(sprite.text) : undefined;
            if (slot === undefined) refuse(sprite, 'Expected a named Arcade sprite to animate.');
            const {symbol, count} = animationReference(frames);
            const period = interval ? integer(interval, 0, 60000) || 500 : 500;
            const repeat = loop ? values.requireType(loop, values.expression(loop, scope), 'boolean') : 'false';
            return `game_start_image_animation(${slot}, ${symbol}, ${count}, ${period}, ${repeat});`;
        }
        if (api === 'animation.stopAnimation') {
            const [type, sprite] = call(form, 2);
            if (!['animation.AnimationTypes.ImageAnimation', 'animation.AnimationTypes.All'].includes(name(type))) {
                refuse(type, 'Use ImageAnimation or All to stop an Arcade image animation.');
            }
            const slot = ts.isIdentifier(sprite) ? spriteSlot(sprite.text) : undefined;
            if (slot === undefined) refuse(sprite, 'Expected a named Arcade sprite to stop animating.');
            return `game_stop_image_animation(${slot});`;
        }
        if (api === 'controller.moveSprite') {
            if (contact) refuse(form, `Change sprite velocity outside the synchronous ${contact.kind} callback.`);
            if (form.arguments.length < 1 || form.arguments.length > 3) {
                refuse(form, 'Expected a sprite and optional horizontal and vertical speeds.');
            }
            const [sprite, x, y] = call(form, form.arguments.length);
            const slot = ts.isIdentifier(sprite) ? spriteSlot(sprite.text) : undefined;
            if (slot === undefined) refuse(sprite, 'Expected a named Arcade sprite for controller movement.');
            return `game_control_sprite(${slot}, ${x ? integerExpression(x, scope) : 100}, ${y ? integerExpression(y, scope) : 100});`;
        }
        if (api === 'sprites.destroyAllSpritesOfKind') {
            if (contact?.prefix === 'tile') refuse(form, 'Destroy sprites outside the synchronous tile overlap callback.');
            const [kind] = call(form, 1);
            return `game_destroy_sprites(${kindMask(kind)});`;
        }
        if (api === 'scene.setBackgroundColor') {
            const [color] = call(form, 1);
            if (ts.isNumericLiteral(color) || (ts.isPrefixUnaryExpression(color) && ts.isNumericLiteral(color.operand))) {
                return `game_background(${integer(color, 0, 15)});`;
            }
            return `game_set_background_number(${integerExpression(color, scope)}, __FILE__, __LINE__);`;
        }
        if (api === 'scene.setBackgroundImage') {
            const [image] = call(form, 1);
            return image.kind === ts.SyntaxKind.NullKeyword ? 'game_backdrop(0, 0, 0);' :
                imageCall(image, 'game_backdrop');
        }
        if (api === 'scene.centerCameraAt') {
            const [x, y] = call(form, 2);
            return `game_camera_at(${integerExpression(x, scope)}, ${integerExpression(y, scope)});`;
        }
        if (api === 'scene.cameraShake') {
            if (form.arguments.length > 2) refuse(form, 'Expected optional Arcade camera shake amplitude and duration.');
            const [amplitude, duration] = call(form, form.arguments.length);
            return `game_camera_shake(${amplitude ? integerExpression(amplitude, scope) : 4}, ${duration ? integerExpression(duration, scope) : 500});`;
        }
        if (api === 'scene.cameraFollowSprite') {
            const [sprite] = call(form, 1);
            const slot = sprite.kind === ts.SyntaxKind.NullKeyword ? -1 :
                ts.isIdentifier(sprite) ? spriteSlot(sprite.text) : undefined;
            if (slot === undefined) refuse(sprite, 'Expected a named Arcade sprite or null for camera follow.');
            return `game_camera_follow(${slot});`;
        }
        if (api === 'scene.addBackgroundLayer') refuse(form, 'Register parallax background layers at startup.');
        const target = spriteMember(form.expression);
        if (target?.member === 'setVelocity') {
            if (contact) refuse(form, `Change sprite velocity outside the synchronous ${contact.kind} callback.`);
            const [x, y] = call(form, 2);
            return `game_set_velocity(${target.slot}, ${integerExpression(x, scope)}, ${integerExpression(y, scope)});`;
        }
        if (target?.member === 'setPosition') {
            if (contact) refuse(form, `Move sprites outside the synchronous ${contact.kind} callback.`);
            const [x, y] = call(form, 2);
            return `game_position(${target.slot}, ${integerExpression(x, scope)}, ${integerExpression(y, scope)});`;
        }
        if (target?.member === 'setImage') {
            const [image] = call(form, 1);
            return imageCall(image, 'game_image', target.slot);
        }
        if (target?.member === 'setFlag' || target?.member === 'setStayInScreen' ||
            target?.member === 'setBounceOnWall') {
            let constant, enabled;
            if (target.member === 'setFlag') {
                const [flag, value] = call(form, 2);
                constant = SPRITE_FLAGS.get(name(flag));
                if (!constant) refuse(flag, 'Use a supported SpriteFlag.');
                enabled = value;
            } else {
                [enabled] = call(form, 1);
                constant = target.member === 'setStayInScreen' ? 'ARCADE_STAY_IN_SCREEN' : 'ARCADE_BOUNCE_ON_WALL';
            }
            const value = values.requireType(enabled, values.expression(enabled, scope), 'boolean');
            return `game_flag(${target.slot}, ${constant}, ${value});`;
        }
        if (target?.member === 'destroy') {
            if (contact?.prefix === 'tile') refuse(form, 'Destroy sprites outside the synchronous tile overlap callback.');
            call(form, 0);
            return `game_destroy(${target.slot});`;
        }
        return null;
    };
    for (const statement of file.statements) {
        if (ts.isEmptyStatement(statement)) continue;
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
        if (ts.isModuleDeclaration(statement)) {
            if (statement.modifiers || !ts.isIdentifier(statement.name) || !statement.body ||
                !ts.isModuleBlock(statement.body) || reserved.has(statement.name.text) ||
                globals.has(statement.name.text)) {
                refuse(statement, 'Declare a unique Arcade image namespace.');
            }
            const namespace = statement.name.text;
            reserved.add(namespace);
            for (const member of statement.body.statements) {
                if (!ts.isVariableStatement(member)) refuse(member, 'An Arcade image namespace contains exported const images.');
                declareImage(member, namespace);
            }
            continue;
        }
        if (ts.isVariableStatement(statement)) {
            const [declaration] = statement.declarationList.declarations;
            const initializer = declaration.initializer;
            if (statement.declarationList.declarations.some(item => isImageInitializer(item.initializer))) {
                declareImage(statement);
                continue;
            }
            if (statement.declarationList.declarations.some(item => isProjectAnimation(item.initializer))) {
                const type = declaration.type;
                if (statement.modifiers || !(statement.declarationList.flags & ts.NodeFlags.Const) ||
                    statement.declarationList.declarations.length !== 1 || !ts.isIdentifier(declaration.name) ||
                    (type && (!ts.isArrayTypeNode(type) || name(type.elementType) !== 'Image')) ||
                    reserved.has(declaration.name.text) || globals.has(declaration.name.text)) {
                    refuse(statement, 'Declare each named Arcade animation in its own const statement.');
                }
                const animationName = declaration.name.text;
                namedAnimations.set(animationName, projectAnimation(initializer));
                reserved.add(animationName);
                continue;
            }
            if (isProjectMap(initializer) ||
                (initializer && ts.isCallExpression(initializer) && name(initializer.expression) === 'tiles.createTilemap')) {
                if (statement.modifiers || !(statement.declarationList.flags & ts.NodeFlags.Const) ||
                    statement.declarationList.declarations.length !== 1 || !ts.isIdentifier(declaration.name) ||
                    (declaration.type && name(declaration.type) !== 'tiles.TileMapData') ||
                    reserved.has(declaration.name.text) || globals.has(declaration.name.text)) {
                    refuse(statement, 'Declare each named tilemap in its own const statement.');
                }
                const mapName = declaration.name.text;
                tilemaps.set(mapName, createTilemap(initializer));
                reserved.add(mapName);
                continue;
            }
            const initializesSprite = declaration.initializer && ts.isCallExpression(declaration.initializer) &&
                name(declaration.initializer.expression) === 'sprites.create';
            if (!initializesSprite) {
                if (initializer) checkDrawOrder(initializer);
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
            const {image, kind} = spriteDefinition(declaration.initializer);
            sprites.set(sprite, {slot, kind});
            reserved.add(sprite);
            start.push(located(statement, imageCall(image, 'game_sprite', slot)));
            continue;
        }
        const form = expression(statement);
        checkDrawOrder(form);
        const property = setSpriteProperty(form, globals);
        if (property) {
            start.push(located(statement, property));
            continue;
        }
        if (ts.isBinaryExpression(form) && ts.isIdentifier(form.left) && globals.get(form.left.text)?.type === TILE_LOCATION) {
            start.push(located(statement, values.assignment(form, globals)));
            continue;
        }
        if (!ts.isCallExpression(form)) refuse(form, 'Expected an Arcade call or a supported sprite assignment.');
        const api = name(form.expression);
        if (api === 'sprites.onOverlap') {
            if (overlaps.length === 16) refuse(form, 'Use up to 16 sprite overlap registrations.');
            const [a, b, callback] = call(form, 3);
            const kinds = [spriteKind(a), spriteKind(b)];
            if (kinds[0] === kinds[1]) refuse(b, 'Register two distinct sprite kinds for an overlap event.');
            if (!syncCallback(callback, 2)) {
                refuse(callback, 'Expected a synchronous overlap callback with two named sprite parameters.');
            }
            overlaps.push({kindNodes: [a, b], kinds, callback, statement});
        } else if (api === 'scene.onHitWall') {
            if (wallHits.length === 16) refuse(form, 'Use up to 16 wall hit registrations.');
            const [kind, callback] = call(form, 2);
            if (!syncCallback(callback, 2)) {
                refuse(callback, 'Expected a synchronous wall callback with sprite and location parameters.');
            }
            wallHits.push({node: kind, kind: spriteKind(kind), callback, statement});
        } else if (api === 'scene.onOverlapTile') {
            if (tileOverlaps.length === 16) refuse(form, 'Use up to 16 tile overlap registrations.');
            const [kind, image, callback] = call(form, 3);
            if (!syncCallback(callback, 2)) {
                refuse(callback, 'Expected a synchronous tile overlap callback with sprite and location parameters.');
            }
            tileOverlaps.push({node: kind, kind: spriteKind(kind), callback, image: imageReference(image), statement});
        } else if (api === 'scene.addBackgroundLayer') {
            if (layerCount === 4) refuse(form, 'This probe supports up to four parallax background layers.');
            if (form.arguments.length < 1 || form.arguments.length > 3) {
                refuse(form, 'Expected a parallax image with optional distance and alignment.');
            }
            const [image, distance, alignment] = call(form, form.arguments.length);
            const amount = !distance ? 100 : Math.max(1, integer(distance, -2147483648, 2147483647) || 100);
            const edge = alignment ? LAYER_ALIGNMENTS.get(name(alignment)) : 'ARCADE_ALIGN_BOTTOM';
            if (!edge) refuse(alignment, 'Expected an Arcade background alignment.');
            start.push(located(statement, imageCall(image, 'game_parallax', undefined, [amount, edge])));
            layerCount++;
        } else if (api === 'game.onUpdate') {
            const [callback] = call(form, 1);
            if (updates.length === 8) refuse(form, 'This probe supports up to eight frame callbacks.');
            if (!syncCallback(callback)) refuse(callback, 'Expected a synchronous, parameterless frame callback.');
            updates.push(callback.body);
        } else if (api === 'game.onUpdateInterval') {
            const [period, callback] = call(form, 2);
            if (intervals.length === 8) refuse(form, 'This probe supports up to eight periodic callbacks.');
            if (!syncCallback(callback)) refuse(callback, 'Expected a synchronous, parameterless periodic callback.');
            intervals.push({period: integer(period, 1, 60000), block: callback.body});
        } else if (api.endsWith('.onEvent') && BUTTONS.has(api.slice(0, -'.onEvent'.length))) {
            const button = BUTTONS.get(api.slice(0, -'.onEvent'.length));
            const [event, handler] = call(form, 2);
            const type = name(event);
            if (type !== 'ControllerButtonEvent.Pressed' && type !== 'ControllerButtonEvent.Released') {
                refuse(event, 'Use a Pressed or Released controller event.');
            }
            const registration = type === 'ControllerButtonEvent.Pressed' ? button : button + '_released';
            if (handlers.has(registration) || !syncCallback(handler)) {
                refuse(form, `Add one synchronous ${type.split('.').at(-1)} callback per supported button.`);
            }
            handlers.set(registration, handler.body);
        } else {
            const operation = visualCall(form, globals);
            if (!operation) refuse(form, `Arcade operation ${api} is outside this probe.`);
            start.push(located(statement, operation));
        }
    }
    if (!sprites.size) refuse(file, 'Declare a player sprite.');
    for (const procedure of functions.values()) {
        procedure.scope = new Map(globals);
        procedure.parameters = procedure.definition.parameters.map(node => values.parameter(node, procedure.scope));
    }

    function syncCallback (node, parameterCount = 0) {
        return (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) &&
            !node.name && node.parameters.length === parameterCount && !node.modifiers && !node.asteriskToken &&
            !node.typeParameters && !node.type && ts.isBlock(node.body);
    }

    function statements (block, scope, callback = false, allowTone = false) {
        return block.statements.map((statement, index) => {
            if (ts.isVariableStatement(statement)) {
                for (const declaration of statement.declarationList.declarations) {
                    if (declaration.initializer) checkDrawOrder(declaration.initializer);
                }
                const value = values.declaration(statement, scope);
                return located(statement, `${values.cType(value.type)} ${value.symbol} = ${value.initializer}; (void)${value.symbol};`);
            }
            if (ts.isIfStatement(statement)) {
                checkDrawOrder(statement.expression);
                const condition = values.requireType(statement.expression, values.expression(statement.expression, scope), 'boolean');
                const then = braced(statement.thenStatement, scope, callback);
                const otherwise = statement.elseStatement ? ' else ' + braced(statement.elseStatement, scope, callback) : '';
                return located(statement, `if (${condition}) ${then}${otherwise}`);
            }
            const operation = expression(statement);
            checkDrawOrder(operation);
            if (ts.isBinaryExpression(operation)) {
                const property = setSpriteProperty(operation, scope);
                if (property) return located(statement, property);
                const operator = operation.operatorToken.kind;
                if (ts.isIdentifier(operation.left)) {
                    if (operation.left.text === contact?.name) refuse(operation.left, 'Keep the callback tile location binding unchanged.');
                    const actor = sprites.get(operation.left.text);
                    if (callbackSprites.has(operation.left.text) || (actor && callbackSprites.size)) {
                        refuse(operation, 'A collision callback can change a sprite in place but cannot replace its binding.');
                    }
                    if (actor) {
                        const previous = block.statements[index - 1];
                        const priorCall = previous && ts.isExpressionStatement(previous) && previous.expression;
                        const priorTarget = priorCall && ts.isCallExpression(priorCall) && spriteMember(priorCall.expression);
                        if (operator !== ts.SyntaxKind.EqualsToken || priorTarget?.slot !== actor.slot || priorTarget.member !== 'destroy') {
                            refuse(operation, 'Recreate a named sprite immediately after destroying it in the same block.');
                        }
                        const {image, kind} = spriteDefinition(operation.right);
                        if (kind !== actor.kind) refuse(operation.right, 'A recreated sprite must keep its declared kind.');
                        return located(statement, imageCall(image, 'game_sprite', actor.slot));
                    }
                    return located(statement, values.assignment(operation, scope));
                }
            }
            if (ts.isCallExpression(operation)) {
                const visual = visualCall(operation, scope);
                if (visual) return located(statement, visual);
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
                    if (callbackSprites.size) refuse(operation, 'A collision callback must apply its effects directly.');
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
    const updateCalls = updates.map(block => body(statements(block, new Map(globals), true)));
    const frame = [...(ticks.length ? ticks : ['(void)millis;']), ...updateCalls];
    const controllerHandlers = [...BUTTONS.values()].flatMap(button => [button, button + '_released'])
        .map(event => functionCode('arcade_' + event,
            handlers.has(event) ? statements(handlers.get(event), new Map(globals), true, true) : []));
    const overlapHandlers = overlaps.map((overlap, index) => {
        const handler = `arcade_overlap_${index}`;
        const slots = overlap.kinds.map((kind, index) => {
            const matches = [...sprites.values()].filter(sprite => sprite.kind === kind);
            if (matches.length !== 1) {
                refuse(overlap.kindNodes[index], 'Declare exactly one named sprite of each registered overlap kind.');
            }
            return matches[0].slot;
        });
        for (const [index, parameter] of overlap.callback.parameters.entries()) {
            const id = parameter.name;
            if (!ts.isIdentifier(id) || parameter.dotDotDotToken || parameter.questionToken ||
                parameter.initializer || parameter.modifiers || (parameter.type && name(parameter.type) !== 'Sprite') ||
                reserved.has(id.text) || globals.has(id.text)) {
                refuse(parameter, 'Give each overlap parameter a unique sprite name.');
            }
            reserved.add(id.text);
            callbackSprites.set(id.text, slots[index]);
        }
        const effects = statements(overlap.callback.body, new Map(globals), true);
        start.push(located(overlap.statement, `game_register_overlap(${slots.join(', ')}, ${handler});`));
        for (const key of callbackSprites.keys()) reserved.delete(key);
        callbackSprites.clear();
        return 'static ' + functionCode(handler, effects);
    });
    const contactActors = (handler) => [...sprites.values()].filter(sprite => sprite.kind === handler.kind);
    const locationCallback = (handler, kind, prefix, slot) => {
        for (const [index, parameter] of handler.callback.parameters.entries()) {
            const id = parameter.name;
            const type = index === 0 ? 'Sprite' : 'tiles.Location';
            if (!ts.isIdentifier(id) || parameter.dotDotDotToken || parameter.questionToken ||
                parameter.initializer || parameter.modifiers || (parameter.type && name(parameter.type) !== type) ||
                reserved.has(id.text) || globals.has(id.text)) {
                refuse(parameter, `Give the ${kind} sprite and location distinct parameter names.`);
            }
            reserved.add(id.text);
            if (index === 0) callbackSprites.set(id.text, slot);
            else contact = {name: id.text, kind, prefix};
        }
        const effects = statements(handler.callback.body, new Map(globals), true);
        reserved.delete(contact.name);
        for (const key of callbackSprites.keys()) reserved.delete(key);
        callbackSprites.clear();
        contact = null;
        return effects;
    };
    const contactHandlers = (handlers, kind, prefix, api) => handlers.map((handler, index) => {
        const actors = contactActors(handler);
        if (!actors.length) refuse(handler.node, `Declare at least one named sprite of the registered ${kind} kind.`);
        const mask = actors.reduce((mask, {slot}) => mask | (1 << slot), 0);
        const symbol = `arcade_${api}_${index}`;
        const args = [mask, ...(handler.image ? [handler.image] : []), symbol];
        start.push(located(handler.statement, `game_register_${api}(${args.join(', ')});`));
        const [slot, column, row] = ['slot', 'column', 'row'].map(member => `${prefix}_${member}`);
        return `static void ${symbol}(unsigned ${slot}, int32_t ${column}, int32_t ${row}) ${body([
            `(void)${slot};`, `(void)${column};`, `(void)${row};`,
            ...locationCallback(handler, kind, prefix, slot)
        ])}`;
    });
    const wallHandlers = contactHandlers(wallHits, 'wall', 'wall', 'wall_hit');
    const tileHandlers = contactHandlers(tileOverlaps, 'tile overlap', 'tile', 'tile_overlap');
    const kindMasks = [...queriedKinds].map(kind => {
        const mask = [...sprites.values()].reduce((mask, sprite) => sprite.kind === kind ? mask | (1 << sprite.slot) : mask, 0);
        return `static const unsigned arcade_kind_${kind.slice('SpriteKind.'.length)} = ${mask};`;
    });
    return ['#include "host.h"\n#include "values.h"', ...mapDefinitions.filter(map => map.used).flatMap(map => map.declarations),
        ...[...emittedImages.values()].flatMap(image => image.declarations), ...animationFrames,
        ...kindMasks, ...declared, ...procedures, ...overlapHandlers, ...wallHandlers, ...tileHandlers, functionCode('arcade_start', start),
        `void arcade_tick(uint64_t millis) ${body(frame)}`,
        ...controllerHandlers
    ].join('\n\n') + '\n';
}
