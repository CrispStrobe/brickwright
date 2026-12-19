// SPDX-License-Identifier: BSD-3-Clause
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {arcadeValues, BACKGROUND_WORKER, BUFFER_LIST, BUFFER_REFERENCE, IMAGE_LIST, IMAGE_REFERENCE, LIST_ELEMENTS, NUMBER_LIST, SCENE_KIND_INDEX, SPRITE_LIST, SPRITE_REFERENCE, LEGACY_TILE_LOCATION, TILE_LOCATION, TILEMAP_DATA} from './lower-values.mjs';
import {arcadeMusic} from './lower-music.mjs';
import {decodePackedArcadeImage} from '../../../overlay/scratch-gui/src/lib/bw-makecode/arcade-assets.js';
import {MOTION_MATH, motionValueDeclarations} from './lower-motion-values.mjs';
import {lowerMovementPath} from './lower-movement.mjs';
import {ARCADE_TEXT_SPEC, ARCADE_TILEMAPS_SPEC, ARCADE_TIMERS_SPEC, arcadeProjectAssetLookup, arcadeProjectSources} from './project.mjs';
import {lowerArcadeTilemap, lowerProjectTilemap, paletteIndex} from './lower-tilemap.mjs';

const requireGui = createRequire(new URL('../../../packages/scratch-gui/package.json', import.meta.url));
const ts = requireGui('typescript');
const hostHeader = readFileSync(new URL('./host.h', import.meta.url), 'utf8');
const maxTileOverlapHandlers = Number(hostHeader.match(/^#define ARCADE_MAX_TILE_OVERLAP_HANDLERS (\d+)$/m)[1]);
const maxWorldMaps = Number(hostHeader.match(/^#define ARCADE_MAX_WORLD_MAPS (\d+)$/m)[1]);
const fixedSpriteCapacity = Number(hostHeader.match(/\bARCADE_NAMED_SPRITES = (\d+)/)[1]);

const dialogFontPath = '../../../overlay/scratch-vm/src/extensions/crispstrobe/arcade/speech-fonts.json';
const dialogFontSHA = '37b0229f75cbbe613390f03a6213790a62a2fe3825e93d675af725b9974575cb';
const legacyDialogGlyph = code => (code >= 32 && code <= 126) || (code >= 0xa0 && code <= 0x17f);

function pinnedText (path, sha) {
    const bytes = readFileSync(new URL(path, import.meta.url));
    if (createHash('sha256').update(bytes).digest('hex') !== sha) {
        throw new Error('Pinned Arcade dialog font input has changed: ' + path);
    }
    return bytes.toString('utf8');
}

let dialogFonts;
function dialogFontGlyphs () {
    if (!dialogFonts) {
        const fonts = JSON.parse(pinnedText(dialogFontPath, dialogFontSHA));
        dialogFonts = new Map([8, 12].map(height => {
            const {data, charWidth} = fonts['font' + height];
            const bytes = Buffer.from(data, 'base64');
            const byteHeight = Math.ceil(height / 8);
            const stride = 2 + charWidth * byteHeight;
            const glyphs = new Map();
            for (let offset = 0; offset < bytes.length; offset += stride) {
                const code = bytes.readUInt16LE(offset);
                const columns = Array.from({length: charWidth}, (_column, index) => {
                    const address = offset + 2 + index * byteHeight;
                    return byteHeight === 1 ? bytes[address] : bytes.readUInt16LE(address);
                });
                glyphs.set(code, columns);
            }
            return [height, glyphs];
        }));
    }
    return dialogFonts;
}

function emitDialogGlyphs (codes) {
    if (![...codes].some(code => !legacyDialogGlyph(code))) return null;
    const fonts = dialogFontGlyphs();
    const wide = [...codes].some(code => code > 0x2000);
    // Runtime substitutions can add digits, signs and English primitive names.
    if (wide) for (let code = 32; code <= 126; code++) codes.add(code);
    const entries = [];
    for (const height of wide ? [8, 12] : [8]) {
        const glyphs = fonts.get(height);
        for (const code of [...codes].sort((a, b) => a - b)) {
            if (height === 8 && legacyDialogGlyph(code)) continue;
            const columns = glyphs.get(code);
            if (columns) entries.push(`    {${height * 65536 + code}, {${columns.join(', ')}}}`);
        }
    }
    const notices = [pinnedText('../../../overlay/scratch-gui/static/licenses/pxt-common-packages.MIT.txt',
        'a77a6a5073e272043c1242fca5c5a6dbf04a7629f50c2055ac26f57693a6a41e')];
    if (wide) notices.push(pinnedText('../../../overlay/scratch-gui/static/licenses/pxt-speech-font12.OFL.txt',
        'a6382124148b41b6fdc552e0a030f785d2227c50f74ed7fd6485bf5100d6e3d8'));
    const license = notices.join('\n').split('\n').map(line => '// ' + line).join('\n');
    return `// MakeCode dialog glyph subset from speech-fonts.json
// Source SHA-256 ${dialogFontSHA}
${license}
static const struct arcade_dialog_glyph arcade_dialog_glyphs[] = {
${entries.join(',\n')}
};`;
}

const PAUSE_CALLS = new Set(['pause', 'basic.pause', 'loops.pause']);
const FOREVER_CALLS = new Set(['forever', 'basic.forever', 'game.forever']);
const BUTTONS = new Map(
    [...['left', 'right', 'A', 'up', 'down', 'B'].map(button => ['controller.' + button, button.toLowerCase()]),
        ['controller.anyButton', 'any_button']]
);

const CONTROLLER_BUTTONS = new Map([
    ['Left', 'left'], ['Right', 'right'], ['Up', 'up'], ['Down', 'down'], ['A', 'a'], ['B', 'b']
]);

function buttonTarget (path) {
    if (BUTTONS.has(path)) return {player: 1, button: BUTTONS.get(path)};
    const match = /^controller\.player([1-4])\.(left|right|up|down|A|B)$/.exec(path);
    return match && {player: Number(match[1]), button: match[2].toLowerCase()};
}

const BUFFER_CONSTRUCTORS = new Set(['pins.createBuffer', 'control.createBuffer']);
const usesListStorage = type => type === BUFFER_REFERENCE || LIST_ELEMENTS.has(type);

const CENTER_ROUNDING = new Map([
    ['Math.floor', 'ARCADE_FLOOR'], ['Math.ceil', 'ARCADE_CEIL'], ['Math.round', 'ARCADE_ROUND'],
    ['Math.trunc', 'ARCADE_TRUNC']
]);

const EDGES = new Map([
    ['left', 'ARCADE_EDGE_LEFT'], ['right', 'ARCADE_EDGE_RIGHT'],
    ['top', 'ARCADE_EDGE_TOP'], ['bottom', 'ARCADE_EDGE_BOTTOM']
]);
const TILE_OFFSETS = new Map([
    ['TileDirection.Left', [-1, 0]], ['TileDirection.Right', [1, 0]], ['TileDirection.Top', [0, -1]],
    ['TileDirection.Bottom', [0, 1]], ['TileDirection.Center', [0, 0]]
]);
const BEAT_FRACTIONS = new Map([
    ['Whole', [1, 1]], ['Half', [1, 2]], ['Quarter', [1, 4]], ['Eighth', [1, 8]],
    ['Sixteenth', [1, 16]], ['Double', [2, 1]], ['Breve', [4, 1]], ['Triplet', [1, 3]]
]);
const COORDINATES = new Set(['x', 'y', 'left', 'right', 'top', 'bottom', 'vx', 'vy']);
const COORDINATE_ARITHMETIC = new Set(['+', '-', '*', '/', '%', '**']);
const ASSIGN_MODE = new Map([
    [ts.SyntaxKind.EqualsToken, 0], [ts.SyntaxKind.PlusEqualsToken, 1], [ts.SyntaxKind.MinusEqualsToken, -1]
]);
const INTEGER_MATH = new Map([
    ['Math.abs', ['arcade_abs', 1, true]],
    ['Math.clamp', ['arcade_clamp', 3, false]],
    ['Math.idiv', ['arcade_idiv', 2, false]],
    ['Math.sign', ['arcade_sign', 1, false]],
    ['Math.min', ['arcade_min', 2, false]],
    ['Math.max', ['arcade_max', 2, false]]
]);

const RANDOM_CALLS = new Set(['randint', 'Math.randomRange', 'Math.percentChance', 'tiles.getRandomTileByType', 'tiles.placeOnRandomTile']);

const INFO_VALUE_CALLS = new Map([
    ['info.score', ['game_info_value', 'SCORE', 'number']], ['info.life', ['game_info_value', 'LIFE', 'number']],
    ['info.hasScore', ['game_info_has', 'SCORE', 'boolean']], ['info.hasLife', ['game_info_has', 'LIFE', 'boolean']]
]);
const INFO_VALUE_WRITES = new Map([
    ['info.setScore', ['SCORE', false]], ['info.changeScoreBy', ['SCORE', true]],
    ['info.setLife', ['LIFE', false]], ['info.changeLifeBy', ['LIFE', true]]
]);

const COUNTDOWN_COMPARISONS = new Map([
    ['<', '<'], ['<=', '<='], ['>', '>'], ['>=', '>='],
    ['==', '=='], ['===', '=='], ['!=', '!='], ['!==', '!=']
]);

const SPRITE_KINDS = new Map([
    ['SpriteKind.Player', 1000], ['SpriteKind.Projectile', 1], ['SpriteKind.Food', 1001], ['SpriteKind.Enemy', 1002]
]);
const SPRITE_CREATORS = new Set([
    'sprites.create', 'sprites.createProjectile', 'sprites.createProjectileFromSide', 'sprites.createProjectileFromSprite', 'statusbars.create', 'textsprite.create'
]);
const TEXT_SPRITE_METHODS = new Set(['setText', 'setMaxFontHeight', 'setIcon', 'setOutline', 'setBorder']);
const MAX_SPRITE_IMAGE = Number(hostHeader.match(/\bARCADE_MAX_SPRITE_IMAGE = (\d+)/)[1]);
const MAX_ANIMATION_FRAME = 64;
const MAX_ACTION_ANIMATIONS = 32;

const SPRITE_FLAGS = new Map([
    ['SpriteFlag.Invisible', 'ARCADE_INVISIBLE'],
    ['SpriteFlag.GhostThroughSprites', 'ARCADE_GHOST_THROUGH_SPRITES'],
    ['SpriteFlag.Ghost', 'ARCADE_GHOST_THROUGH_SPRITES | ARCADE_GHOST_THROUGH_WALLS | ARCADE_GHOST_THROUGH_TILES'],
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
    return lowerArcadeProbeResult(source, filename, projectFiles).code;
}

export function lowerArcadeProbeResult (source, filename = 'game.ts', projectFiles = null) {
    // Source and project assets identify the score file independently of the
    // compiler version, the binary's location and the authored file path.
    const projectIdentity = projectFiles ? Object.keys(projectFiles).sort()
        .map(name => [name, name === 'main.ts' ? source : projectFiles[name]]) : [];
    const scoreId = createHash('sha256')
        .update(JSON.stringify(['brickwright-arcade-score-v1', source, projectIdentity]))
        .digest('hex');
    const segments = [];
    let combined = '';
    for (const entry of arcadeProjectSources(source, filename, projectFiles)) {
        const firstLine = segments.length ? segments.at(-1).nextLine : 0;
        const text = entry.source.replace(/\r\n?/g, '\n');
        segments.push({filename: entry.filename, authoredLocation: entry.authoredLocation, firstOffset: combined.length,
            firstLine, nextLine: firstLine + text.split('\n').length + 1});
        combined += text + '\n;\n';
    }
    const file = ts.createSourceFile(filename, combined, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const sourceLocation = position => {
        const {line, character} = file.getLineAndCharacterOfPosition(position);
        const segment = segments.findLast(entry => entry.firstLine <= line);
        return segment.authoredLocation?.(position - segment.firstOffset) ??
            {filename: segment.filename, line: line - segment.firstLine + 1, column: character + 1};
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
    function namespaceDeclaration (node) {
        for (let parent = node.parent; parent; parent = parent.parent) {
            if (ts.isModuleBlock(parent) && ts.isModuleDeclaration(parent.parent)) return parent.parent;
        }
        return null;
    }
    const namespaceOf = node => namespaceDeclaration(node)?.name.text ?? null;
    const start = [];
    const startupWaits = [];
    const startupPredicates = [];
    const dialogLayouts = ['Bottom', 'Left', 'Right', 'Top', 'Center', 'Full'];
    const dialogCodes = new Set();
    const dialogLiteral = (node, text, multiline, limit) => {
        if (text.length > limit || !/^[\x20-\x7e\u00a0-\ud7ff\ue000-\ufffd\n]*$/.test(text) ||
            (!multiline && text.includes('\n'))) {
            refuse(node, 'Use bounded dialog text with characters from the pinned Arcade fonts.');
        }
        for (const char of text) {
            if (char === '\n') continue;
            const code = char.charCodeAt(0);
            if (!legacyDialogGlyph(code) && ![...dialogFontGlyphs().values()].some(font => font.has(code))) {
                refuse(node, `Arcade dialog character “${char}” is outside the pinned fonts.`);
            }
            dialogCodes.add(code);
        }
        // C11 UTF-16 literals give the renderer one code unit per supported glyph.
        return 'u' + JSON.stringify(text).replaceAll('?', '\\?').replace(/[\u00a0-\ufffd]/g,
            glyph => '\\u' + glyph.charCodeAt(0).toString(16).padStart(4, '0'));
    };
    const handlers = new Map();
    const frameRegistrations = new Map();
    const renderCallbacks = [];
    const intervalOwners = new Map();
    const intervalDeclarations = [];
    const spriteFilters = [];
    const spriteFilterExpressions = new WeakMap();
    const intervalLayouts = new Map();
    let intervalActivation = null;
    const backgroundFibers = new Map();
    const timerCallbacks = new Map(), debounceKeys = new Map(), throttleKeys = new Map();
    let layerCount = 0;
    const overlaps = [];
    const spriteEvents = [];
    const statusEvents = [];
    const infoEvents = [];
    const tileOverlaps = [];
    const wallHits = [];
    let contact;
    let callbackSprites = new Map();
    let statusCallbackNames = new Set();
    let inSpriteCallback = false;
    let inDeferredOverlap = false;
    let tileLoopCount = 0;
    let spriteLocalCount = 0;
    const globals = new Map();
    const publicNamespaceState = new Map(), privateNamespaceState = new WeakMap(), namespaceStates = [];
    let inertNamespaceStores = 0;
    const handlerSlots = [];
    const namedHandlerTargets = new Set();
    const inlineHandlers = new Map();
    const enumValues = new Map();
    const numericEnums = new Set();
    const tilemaps = new Map();
    const worldmaps = new Map();
    const worldmapLists = new Map();
    const worldmapInitializers = [];
    const mapDefinitions = [];
    const emittedImages = new Map();
    const animationFrames = [];
    const movementPaths = [];
    const namespaceImageRoots = [], namespaceListRoots = [];
    const namedAnimations = new Map();
    const actionAnimations = new Map();
    const emittedAnimations = new Map();
    const functions = new Map();
    const reserved = new Set(['scene', 'sprites', 'controller', 'music', 'game', 'img', 'assets', 'hex', 'tiles', 'tilemap', 'animation', 'Math', 'TileScale', 'TileDirection', 'screen', 'info', 'SpriteKind', 'SpriteFlag', 'CameraProperty', 'CollisionDirection', 'randint', 'ControllerButtonEvent', 'BackgroundAlignment', 'statusbars', 'StatusBarKind', 'StatusBarFlag', 'StatusBarSprite', 'mp', 'MultiplayerState', 'textsprite']);
    const sequenceSlots = [];
    const randomness = new WeakMap();
    const drawsRandom = node => {
        if (!randomness.has(node)) {
            const random = (ts.isCallExpression(node) && RANDOM_CALLS.has(name(node.expression))) ||
                Boolean(ts.forEachChild(node, child => drawsRandom(child) || undefined));
            randomness.set(node, random);
        }
        return randomness.get(node);
    };
    const coordinateCalls = new WeakSet();
    const hasEvaluationEffect = node => coordinateCalls.has(node) || values.isUpdate(node) ||
        isSpriteImageMember(node) ||
        (ts.isCallExpression(node) && (functions.get(procedureId(node))?.resultType ||
            name(node.expression) === 'image.create' || BUFFER_CONSTRUCTORS.has(name(node.expression)) ||
            ts.isPropertyAccessExpression(node.expression) && ['clone', 'blit', 'shift', '_pickRandom', 'filter'].includes(node.expression.name.text))) ||
        Boolean(ts.forEachChild(node, child => hasEvaluationEffect(child) || undefined));
    const temporary = type => {
        const slot = 'arcade_argument_' + sequenceSlots.length;
        sequenceSlots.push({slot, declaration: `static ${values.cType(type)} ${slot};`});
        return slot;
    };
    const sequence = (nodes, operands, emit) => {
        const codes = operands.map(operand => operand.code);
        // C sequences comma operands but leaves the order of call arguments and most operators
        // unspecified. Save the original operands before invoking any callback-capable host call.
        const orderedEffect = codes.length > 1 && nodes.some(node => node && hasEvaluationEffect(node));
        const randomEffect = nodes.some(node => node && drawsRandom(node)) &&
            codes.filter(code => !/^-?[A-Za-z0-9_]+$/.test(String(code))).length >= 2;
        if (!orderedEffect && !randomEffect) return emit(codes);
        const slots = operands.map(({type}) => temporary(type));
        return `(${slots.map((slot, index) => `(${slot} = (${codes[index]}))`).join(', ')}, ${emit(slots)})`;
    };
    function namespaceBinding (node, scope) {
        if (ts.isParenthesizedExpression(node)) return namespaceBinding(node.expression, scope);
        if (ts.isIdentifier(node)) {
            const variable = scope.get(node.text);
            if ((variable && variable !== globals.get(node.text)) ||
                callbackSprites.has(node.text) || contact?.name === node.text) return null;
            const declaration = namespaceDeclaration(node);
            if (!declaration) return null;
            return privateNamespaceState.get(declaration)?.get(node.text) ??
                publicNamespaceState.get(declaration.name.text + '.' + node.text);
        }
        if (ts.isPropertyAccessExpression(node) && !node.questionDotToken &&
            ts.isIdentifier(node.expression) && !scope.has(node.expression.text)) {
            return publicNamespaceState.get(node.expression.text + '.' + node.name.text);
        }
        return null;
    }
    const values = arcadeValues(ts, file, refuse, reserved, arcadeExpression, sequence, temporary, numericEnums,
        namespaceBinding, (node, scope) => hasImageValue(node, scope), node => motionValues.has(node),
        (node, scope) => coordinateOperand(node, scope) ? coordinateExpression(node, scope) : null);
    const playerVisibility = (node, scope) => {
        if (!ts.isBinaryExpression(node)) return null;
        const match = /^info\.player([1-4])\.(showPlayer|showScore|showLife)$/.exec(name(node.left));
        if (!match) return null;
        if (node.operatorToken.kind !== ts.SyntaxKind.EqualsToken) refuse(node, 'Assign Arcade HUD visibility with =.');
        const [, player, field] = match;
        const visible = booleanCondition(node.right, scope);
        return field === 'showLife' ? `game_player_show_life(${player}, ${visible});` :
            `game_player_show(${player}, ${field === 'showPlayer'}, ${visible});`;
    };
    const isFinishCall = node => ts.isCallExpression(node) &&
        ['game.gameOver', 'game.over', 'game.gameOverPlayerWin', 'mp.gameOverPlayerWin'].includes(name(node.expression));
    const hasFinishCall = node => isFinishCall(node) ||
        Boolean(ts.forEachChild(node, child => hasFinishCall(child) || undefined));
    const authoredFinish = hasFinishCall(file);
    const implicitFinishCalls = new Set(['info.setLife', 'info.changeLifeBy', 'info.player1.setLife',
        'info.player1.changeLifeBy', 'info.startCountdown', 'info.changeCountdownBy']);
    const hasImplicitFinish = node => (ts.isCallExpression(node) && implicitFinishCalls.has(name(node.expression))) ||
        Boolean(ts.forEachChild(node, child => hasImplicitFinish(child) || undefined));
    const located = (node, statement) => {
        const location = sourceLocation(node.getStart(file));
        // These effects can synchronously invoke a user callback that ends the game.
        const terminal = authoredFinish && /(?:^|[\s(])(?:game_info_set|game_set_player_score|game_write_status|game_(?:create_text_sprite|spawn_text_sprite|spawn_sprite|spawn_projectile|sprite|destroy(?:_ref|_effect)?|projectile(?:_from)?))\(/.test(statement) ?
            ' if (game_has_ended()) goto arcade_script_end;' : '';
        return `#line ${location.line} ${JSON.stringify(location.filename)}\n${statement}${terminal}`;
    };
    const integerExpression = (node, scope) => values.requireType(node, values.expression(node, scope), 'number');
    const orderedIntegers = (nodes, scope, emit, defaults = []) => sequence(nodes, nodes.map((node, index) => ({
        type: 'number', code: node ? integerExpression(node, scope) : defaults[index]
    })), emit);
    const music = arcadeMusic(ts, {name, call, integer, refuse}, projectFiles);
    const isLegacyTone = node => ts.isCallExpression(node) && name(node.expression) === 'music.playTone';
    const isMusicRest = node => ts.isCallExpression(node) && name(node.expression) === 'music.rest';
    const blocksOnMusic = node => ts.isCallExpression(node) &&
        (isLegacyTone(node) || isMusicRest(node) || music.waits(node));
    const waitsInTileHandler = node => isEntryPrompt(node) || isDialog(node) || isPause(node) || isPauseUntil(node) || blocksOnMusic(node);
    const procedureBodies = new Map();
    const procedureDeclarations = new WeakMap();
    const namespacePrivate = new WeakMap();
    const privateQualified = new Map();
    for (const statement of file.statements) {
        const members = ts.isModuleDeclaration(statement) && statement.body && ts.isModuleBlock(statement.body) ?
            statement.body.statements : [statement];
        for (const member of members) {
            const namespace = member === statement ? null : statement.name.text;
            if (ts.isEnumDeclaration(member)) {
                numericEnums.add(namespace ? namespace + '.' + member.name.text : member.name.text);
            }
            if (!ts.isFunctionDeclaration(member) || !member.name || !member.body) continue;
            const qualified = namespace ? namespace + '.' + member.name.text : member.name.text;
            const exported = Boolean(member.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword));
            const local = namespace && !exported;
            let key = qualified;
            if (local) {
                if (!namespacePrivate.has(statement)) namespacePrivate.set(statement, new Map());
                const privateMembers = namespacePrivate.get(statement);
                if (privateMembers.has(member.name.text)) refuse(member, 'Declare a unique synchronous Arcade procedure.');
                key = qualified + '#' + functions.size;
                privateMembers.set(member.name.text, key);
                if (!privateQualified.has(qualified)) privateQualified.set(qualified, key);
            }
            if (functions.has(key)) refuse(member, 'Declare a unique synchronous Arcade procedure.');
            const resultType = member.type?.kind === ts.SyntaxKind.NumberKeyword ? 'number' :
                member.type?.kind === ts.SyntaxKind.BooleanKeyword ? 'boolean' :
                    member.type?.kind === ts.SyntaxKind.StringKeyword ? 'text' :
                        member.type && name(member.type) === 'Image' ? IMAGE_REFERENCE :
                            member.type && name(member.type) === TILEMAP_DATA ? TILEMAP_DATA : values.listType(member.type);
            const procedure = {id: key, definition: member, symbol: 'arcade_procedure_' + functions.size,
                namespace, privateScope: local ? statement : null, resultType};
            functions.set(key, procedure);
            procedureDeclarations.set(member, procedure);
            procedureBodies.set(key, member.body);
        }
    }
    function procedureId (operation) {
        const target = operation.expression;
        const id = procedureReference(target);
        if (!functions.has(id) || !ts.isIdentifier(target)) return id;
        for (let parent = operation.parent; parent; parent = parent.parent) {
            if (!ts.isFunctionLike(parent)) continue;
            const parameter = parent.parameters.find(candidate =>
                ts.isIdentifier(candidate.name) && candidate.name.text === target.text);
            if (!parameter) continue;
            if (parameter.type && ts.isFunctionTypeNode(parameter.type)) return null;
            refuse(target, 'Call an Arcade procedure without shadowing its name.');
        }
        return id;
    }
    function procedureReference (node) {
        const api = name(node);
        const namespace = ts.isIdentifier(node) ? namespaceDeclaration(node) : null;
        const own = namespace && namespacePrivate.get(namespace)?.get(api);
        if (own) return own;
        const scoped = namespace && namespace.name.text + '.' + api;
        if (scoped && procedureBodies.has(scoped)) return scoped;
        const id = functions.has(api) ? api : privateQualified.get(api) ?? api;
        if (functions.has(id) && ts.isPropertyAccessExpression(node)) {
            let receiver = node.expression;
            while (ts.isPropertyAccessExpression(receiver)) receiver = receiver.expression;
            // A parameter may have the same name as an authored namespace.
            // In that scope its methods are instance calls, not namespace procedures.
            if (ts.isIdentifier(receiver)) {
                for (let parent = node.parent; parent; parent = parent.parent) {
                    if (ts.isFunctionLike(parent) && parent.parameters.some(parameter =>
                        ts.isIdentifier(parameter.name) && parameter.name.text === receiver.text)) return null;
                }
            }
        }
        return id;
    }
    const {motion: motionValues, readsMotion: inferredMotion} = motionValueDeclarations(
        ts, file, COORDINATES, COORDINATE_ARITHMETIC, functions.values(),
        operation => functions.get(procedureId(operation)));
    const procedureEffect = new Map();
    const activeProcedures = new Set();
    function analyzeProcedure (id, node) {
        if (activeProcedures.has(id)) refuse(node, 'Arcade procedures cannot call themselves directly or through another procedure.');
        if (procedureEffect.has(id)) return procedureEffect.get(id);
        activeProcedures.add(id);
        const effects = {moves: false, waits: false, finishes: false, callees: new Set()};
        function visit (child) {
            if (ts.isFunctionLike(child)) return;
            if (ts.isCallExpression(child)) {
                const api = name(child.expression);
                // Sprite-list iteration executes its callback synchronously.
                // Include its procedure calls in recursion and effect checks.
                if (ts.isPropertyAccessExpression(child.expression) && child.expression.name.text === 'forEach') {
                    const callback = child.arguments[0] && unwrapHandler(child.arguments[0]);
                    if (callback && ts.isFunctionLike(callback) && callback.body) visit(callback.body);
                }
                // Other callback bodies run in their own script. The interval argument runs here.
                if (api === 'game.onUpdate' || api === 'game.onUpdateInterval' || isBackgroundRegistration(api)) {
                    if (api === 'game.onUpdateInterval' && child.arguments.length) visit(child.arguments[0]);
                    return;
                }
            }
            if (isExplicitMove(child)) effects.moves = true;
            if (waitsInTileHandler(child)) effects.waits = true;
            if (isFinishCall(child) || (ts.isCallExpression(child) && implicitFinishCalls.has(name(child.expression)))) {
                effects.finishes = true;
            }
            if (ts.isCallExpression(child)) {
                const callee = procedureId(child);
                if (procedureBodies.has(callee)) {
                    effects.callees.add(callee);
                    const nested = analyzeProcedure(callee, child);
                    effects.moves ||= nested.moves;
                    effects.waits ||= nested.waits;
                    effects.finishes ||= nested.finishes;
                }
            }
            ts.forEachChild(child, visit);
        }
        visit(procedureBodies.get(id));
        activeProcedures.delete(id);
        // Insert after visiting callees so their C definitions precede calls.
        procedureEffect.set(id, effects);
        return effects;
    }
    for (const id of procedureBodies.keys()) analyzeProcedure(id, procedureBodies.get(id));
    const nestedProcedureWait = node => ts.isCallExpression(node) && procedureEffect.get(procedureId(node))?.waits;
    const tileHandlerBodies = new Map();
    for (const statement of file.statements) {
        if (!ts.isExpressionStatement(statement) || !ts.isCallExpression(statement.expression)) continue;
        const form = statement.expression;
        const callback = form.arguments[2];
        if (name(form.expression) === 'scene.onOverlapTile' && callback &&
            (ts.isFunctionExpression(callback) || ts.isArrowFunction(callback)) && ts.isBlock(callback.body)) {
            tileHandlerBodies.set(statement, callback.body);
        }
    }
    const firstWaitingTileHandler = file.statements.find(statement => {
        const block = tileHandlerBodies.get(statement);
        return block && containsOperation(block, node => waitsInTileHandler(node) || nestedProcedureWait(node));
    });
    const tileWaits = Boolean(firstWaitingTileHandler);
    const startupProcedure = node => ts.isCallExpression(node) && procedureBodies.has(procedureId(node));
    const afterTileRegistration = statement => firstWaitingTileHandler && statement.pos > firstWaitingTileHandler.pos;
    const isStartupMove = (statement, form) => afterTileRegistration(statement) && isExplicitMove(form);
    const startupMotion = node => {
        if (isExplicitMove(node)) return true;
        return startupProcedure(node) && procedureEffect.get(procedureId(node)).moves;
    };
    const usesStartupControl = statement => isLoop(statement) || ts.isIfStatement(statement) || ts.isSwitchStatement(statement);
    const startupWait = node => waitsInTileHandler(node) || nestedProcedureWait(node);
    const startupMaySuspend = file.statements.some(statement => {
        if (ts.isVariableStatement(statement)) {
            return statement.declarationList.declarations.some(({initializer}) => initializer && promptCall(initializer));
        }
        if (usesStartupControl(statement)) {
            return containsOperation(statement, node => startupWait(node) ||
                (afterTileRegistration(statement) && startupMotion(node)));
        }
        if (!ts.isExpressionStatement(statement)) return false;
        const form = statement.expression;
        return Boolean(promptAssignment(form) || promptCall(form) || speechPromptProcedure(form)) ||
            (afterTileRegistration(statement) && startupMotion(form)) || (ts.isCallExpression(form) &&
            (music.preparesBackgroundSong(form) || startupWait(form)));
    });
    const startupScript = (statement, binding = null) => {
        const index = startupWaits.length;
        const resume = 'arcade_resume_start_' + index;
        const symbol = 'arcade_startup_script_' + index;
        start.push(located(statement, `${symbol}_start();`));
        const scope = new Map(globals);
        if (binding) scope.delete(binding.name);
        startupWaits.push({resume, next: start.length, script: {symbol, statement, scope, binding}});
    };
    const startupMove = (statement, form, code) => {
        if (isStartupMove(statement, form)) {
            const resume = 'arcade_resume_start_' + startupWaits.length;
            start.push(located(statement, `${code}
game_continue_after_tile_move(${resume});`));
            startupWaits.push({resume, next: start.length});
        } else start.push(located(statement, code));
    };
    const registrationFlags = [];
    function registerDispatch (statement) {
        if (!startupMaySuspend) return null;
        const flag = 'arcade_registration_' + registrationFlags.length;
        registrationFlags.push(`static bool ${flag};`);
        start.push(located(statement, `${flag} = true;`));
        return flag;
    }
    const bareCountdown = node => {
        while (ts.isParenthesizedExpression(node)) node = node.expression;
        if (!ts.isCallExpression(node) || name(node.expression) !== 'info.countdown') return false;
        call(node, 0);
        return true;
    };
    const countdownMilliseconds = (node, scope) => {
        if (ts.isParenthesizedExpression(node)) return countdownMilliseconds(node.expression, scope);
        const negative = ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken &&
            ts.isNumericLiteral(node.operand);
        if (negative || ts.isNumericLiteral(node)) {
            const millis = Number(negative ? node.operand.text : node.text) * (negative ? -1000 : 1000);
            if (!Number.isInteger(millis) || millis < -2147483648 || millis > 2147483647) {
                refuse(node, 'Use an Arcade countdown duration representable in signed 32-bit milliseconds.');
            }
            return String(millis);
        }
        return '(int64_t)(' + integerExpression(node, scope) + ') * 1000';
    };
    const sprites = new Map();
    const pendingSprites = new Set();
    const spriteKinds = new Map(SPRITE_KINDS);
    let nextKind = 1003;
    const projectDependencies = projectFiles?.['pxt.json'] ? JSON.parse(projectFiles['pxt.json']).dependencies : null;
    const arcadeText = projectDependencies?.['arcade-text'] === ARCADE_TEXT_SPEC;
    if (arcadeText) spriteKinds.set('SpriteKind.Text', nextKind++);
    const arcadeTilemaps = projectDependencies?.tilemaps === ARCADE_TILEMAPS_SPEC;
    const coverSpriteKind = arcadeTilemaps ? nextKind++ : null;
    if (arcadeTilemaps) spriteKinds.set('SpriteKind._TileSprite', coverSpriteKind);
    const statusKinds = new Map(['Health', 'Energy', 'Magic', 'EnemyHealth'].map((kind, index) =>
        ['StatusBarKind.' + kind, index + 1]));
    let nextStatusKind = 5;
    const imageAssets = new Map();
    const sourceImageBindings = new Map();
    function isSpriteImageMember (node) {
        return ts.isPropertyAccessExpression(node) && !node.questionDotToken &&
            node.name.text === 'image' && name(node.expression) !== 'assets';
    }
    const usesColorCodedTilemap = projectDependencies?.['color-coded-tilemap'] === '*';
    const usesMutableImageAssets = containsOperation(file, node => isSpriteImageMember(node) ||
        usesColorCodedTilemap && ts.isCallExpression(node) && ['scene.setTileMap', 'scene.setTile'].includes(name(node.expression)));
    let projectAssets;
    const isProjectImage = node => node && ts.isTaggedTemplateExpression(node) &&
        ['assets.image', 'assets.tile'].includes(name(node.tag));
    const isSdkImage = asset => asset?.startsWith('sprites.') || asset?.startsWith('myTiles.');
    const isPackedImage = node => node && ts.isCallExpression(node) && name(node.expression) === 'image.ofBuffer';
    const isImageInitializer = node => node && (isPackedImage(node) || isSdkImage(imageAssetName(node)) ||
        (ts.isTaggedTemplateExpression(node) && (name(node.tag) === 'img' || isProjectImage(node))));
    const isEmptyImageTemplate = node => ts.isTaggedTemplateExpression(node) && name(node.tag) === 'img' &&
        ts.isNoSubstitutionTemplateLiteral(node.template) && !node.template.text.trim();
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
    const isActionAnimation = node => node && ts.isCallExpression(node) && name(node.expression) === 'animation.createAnimation';
    const actionAnimationNames = new Set(file.statements.flatMap(statement =>
        ts.isVariableStatement(statement) ? statement.declarationList.declarations.filter(item =>
            ts.isIdentifier(item.name) && isActionAnimation(item.initializer)).map(item => item.name.text) : []));
    // A dotted legacy asset namespace can contribute static artwork without
    // admitting executable nested namespace state.
    function dottedImageGallery (statement) {
        if (!ts.isModuleDeclaration(statement) || !statement.body || !ts.isModuleDeclaration(statement.body)) return null;
        const names = [];
        let module = statement;
        while (ts.isModuleDeclaration(module) && ts.isIdentifier(module.name) && module.body) {
            names.push(module.name.text);
            module = module.body;
        }
        if (!ts.isModuleBlock(module) || !module.statements.length || !module.statements.every(member =>
            ts.isVariableStatement(member) && member.modifiers?.some(modifier =>
                modifier.kind === ts.SyntaxKind.ExportKeyword) &&
            member.declarationList.declarations.every(item => isPackedImage(item.initializer)))) return null;
        return {name: names.join('.'), declarations: module.statements};
    }
    const knownNamespaceImages = new Set();
    for (const statement of file.statements) {
        if (!ts.isModuleDeclaration(statement) || !statement.body) continue;
        const dotted = dottedImageGallery(statement);
        const members = dotted?.declarations ?? (ts.isModuleBlock(statement.body) ? statement.body.statements : []);
        const imageNamespace = dotted?.name ?? statement.name.text;
        for (const member of members) {
            if (!ts.isVariableStatement(member) || !member.modifiers?.some(modifier =>
                modifier.kind === ts.SyntaxKind.ExportKeyword)) continue;
            for (const item of member.declarationList.declarations) {
                if (ts.isIdentifier(item.name) && (item.type && name(item.type) === 'Image' || isImageInitializer(item.initializer))) {
                    knownNamespaceImages.add(imageNamespace + '.' + item.name.text);
                }
            }
        }
    }
    for (const id of procedureEffect.keys()) {
        const procedure = functions.get(id);
        if (procedure.definition.type) {
            if (procedure.resultType === 'number' && motionValues.has(procedure.definition)) procedure.resultType = 'real';
            continue;
        }
        const {type, unsupported} = values.inferResult(procedure.definition, operation => {
            const callee = functions.get(procedureId(operation));
            if (callee) return callee.resultType;
            const api = name(operation.expression);
            if (api === 'image.create') return IMAGE_REFERENCE;
            if (BUFFER_CONSTRUCTORS.has(api)) return BUFFER_REFERENCE;
            if (api === 'sprites.allOfKind' || indexedSpriteSetCall(operation)) return SPRITE_LIST;
            const member = operation.expression;
            if (ts.isPropertyAccessExpression(member) && member.name.text === 'blit') return 'boolean';
            if (ts.isPropertyAccessExpression(member) && ts.isIdentifier(member.expression) &&
                actionAnimationNames.has(member.expression.text)) {
                if (member.name.text === 'getImage') return IMAGE_REFERENCE;
                if (['getAction', 'getInterval'].includes(member.name.text)) return 'number';
            }
            if (INTEGER_MATH.has(api) || CENTER_ROUNDING.has(api) || api === 'Math.constrain' ||
                api === 'randint' || api === 'Math.randomRange') return 'number';
            return api === 'Math.percentChance' ? 'boolean' : null;
        }, node => isImageInitializer(node) || isSpriteImageMember(node) || knownNamespaceImages.has(imageAssetName(node)),
        node => inferredMotion(node, true));
        procedure.resultType = type;
        procedure.unsupportedResult = unsupported;
    }
    let periodicSites = 0, updateSites = 0;
    function collectFrameRegistrations (node) {
        const api = ts.isCallExpression(node) && name(node.expression);
        const periodic = api === 'game.onUpdateInterval';
        if (periodic || api === 'game.onUpdate') {
            if (periodic && periodicSites++ === 64) refuse(node, 'This probe supports up to 64 periodic callback sites.');
            if (!periodic && updateSites++ === 8) refuse(node, 'This probe supports up to eight frame callbacks.');
            const args = call(node, periodic ? 2 : 1);
            const period = periodic ? args[0] : null;
            const callback = unwrapHandler(args.at(-1));
            const inline = syncCallback(callback);
            const procedure = inline ? null : functions.get(procedureReference(callback));
            if (!inline && (!procedure || procedure.definition.parameters.length || procedure.resultType ||
                procedure.unsupportedResult || ![undefined, ts.SyntaxKind.VoidKeyword].includes(procedure.definition.type?.kind) ||
                procedure.privateScope && (!ts.isIdentifier(callback) || namespaceDeclaration(callback) !== procedure.privateScope))) {
                refuse(callback, periodic ? 'Expected a synchronous, parameterless periodic callback.' :
                    'Expected a synchronous, parameterless frame callback.');
            }
            const block = procedure ? procedure.definition.body : callback.body;
            frameRegistrations.set(node, {site: frameRegistrations.size + 1, callback, procedure, block, period});
            if (inline) collectCaptureCandidates(node, block);
        } else if (ts.isCallExpression(node)) {
            const parameters = functions.get(procedureId(node))?.definition.parameters;
            for (const [index, argument] of node.arguments.entries()) {
                if (isBackgroundRegistration(api) || values.isWorkerType(parameters?.[index]?.type)) {
                    const callback = unwrapHandler(argument);
                    if (syncCallback(callback, 0, true)) collectCaptureCandidates(node, callback.body);
                }
            }
        }
        ts.forEachChild(node, collectFrameRegistrations);
    }
    function collectCaptureCandidates (registration, block) {
        let owner = registration.parent;
        while (owner && !ts.isFunctionLike(owner)) owner = owner.parent;
        if (!owner || !ts.isFunctionDeclaration(owner)) return;
        if (!intervalOwners.has(owner)) intervalOwners.set(owner, new Set());
        const candidates = intervalOwners.get(owner);
        containsOperation(block, child => {
            if (isIntervalIdentifier(child)) candidates.add(child.text);
            return false;
        });
    }
    collectFrameRegistrations(file);
    const indexedRows = ({width, height, pixels}) => Array.from({length: height}, (_, y) =>
        Array.from(pixels.subarray(y * width, (y + 1) * width), pixel => pixel.toString(16)).join(''));
    const literalImage = (image, maxWidth, maxHeight) => {
        const assetName = imageAssetName(image);
        const namespace = ts.isIdentifier(image) && namespaceOf(image);
        let rows = (namespace && imageAssets.get(namespace + '.' + assetName)) || imageAssets.get(assetName);
        if (!rows && isSdkImage(assetName)) {
            const asset = assetLookup(image).tileImage(assetName);
            if (asset && asset.width <= maxWidth && asset.height <= maxHeight) rows = indexedRows(asset);
            else if (asset) refuse(image, `Expected a rectangular Arcade image up to ${maxWidth} × ${maxHeight} pixels.`);
        }
        if (!rows) {
            if (assetName) refuse(image, `Unknown Arcade image asset “${assetName}”.`);
            if (isPackedImage(image)) {
                const [hex] = call(image, 1);
                if (!ts.isTaggedTemplateExpression(hex) || name(hex.tag) !== 'hex' ||
                    !ts.isNoSubstitutionTemplateLiteral(hex.template)) {
                    refuse(hex, 'Use a hex template without substitutions for a constant Arcade image buffer.');
                }
                const source = hex.template.text;
                const pairs = source.match(/[0-9a-f]{2}/gi) || [];
                if (!pairs.length || /[^\s.]/.test(source.replace(/[0-9a-f]{2}/gi, '')) ||
                    (/^e[14]/i.test(pairs[0]) && !/^[0-9a-f]+$/i.test(source))) {
                    refuse(hex, 'Use complete hexadecimal byte pairs for the Arcade image buffer and a contiguous legacy buffer.');
                }
                const asset = decodePackedArcadeImage(Buffer.from(pairs.join(''), 'hex'));
                if (!asset) refuse(hex, 'Invalid packed Arcade image header, dimensions or payload length.');
                if (asset.width > maxWidth || asset.height > maxHeight) {
                    refuse(image, `Expected a rectangular Arcade image up to ${maxWidth} × ${maxHeight} pixels.`);
                }
                rows = indexedRows(asset);
            } else if (!isImageInitializer(image) || !ts.isNoSubstitutionTemplateLiteral(image.template)) {
                refuse(image, 'Expected a literal Arcade img image, a project assets.image template or a constant image name.');
            } else if (isProjectImage(image)) {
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
    const declareEnum = (statement, namespace = null) => {
        const key = namespace ? namespace + '.' + statement.name.text : statement.name.text;
        const exported = statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword);
        if (reserved.has(key) || globals.has(key) || Boolean(exported) !== Boolean(namespace) ||
            statement.modifiers?.some(modifier =>
                ![ts.SyntaxKind.ConstKeyword, ts.SyntaxKind.ExportKeyword].includes(modifier.kind))) {
            refuse(statement, 'Declare a unique numeric Arcade enum.');
        }
        reserved.add(key);
        numericEnums.add(key);
        let nextValue = 0;
        for (const member of statement.members) {
            if (!ts.isIdentifier(member.name)) refuse(member.name, 'Use an identifier for each Arcade enum member.');
            const memberName = key + '.' + member.name.text;
            const init = member.initializer;
            if (init) {
                const negative = ts.isPrefixUnaryExpression(init) && init.operator === ts.SyntaxKind.MinusToken;
                const literal = negative ? init.operand : init;
                if (!ts.isNumericLiteral(literal)) refuse(init, 'Initialize each Arcade enum member with an integer literal.');
                nextValue = Number(literal.text) * (negative ? -1 : 1);
            }
            if (!Number.isInteger(nextValue) || nextValue < -2147483648 || nextValue > 2147483647 ||
                enumValues.has(memberName)) refuse(member, 'Use a unique enum member with a signed 32-bit value.');
            enumValues.set(memberName, nextValue === -2147483648 ? 'INT32_MIN' : String(nextValue));
            nextValue++;
        }
    };
    const isStaticImageDeclaration = statement => statement.declarationList.declarations.some(item =>
        isImageInitializer(item.initializer) && !isEmptyImageTemplate(item.initializer) &&
        !(item.type && name(item.type) === 'Image' && (statement.declarationList.flags & ts.NodeFlags.Let)));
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
        imageAssets.set(key, literalImage(declaration.initializer, MAX_SPRITE_IMAGE, MAX_SPRITE_IMAGE));
        if (!namespace) reserved.add(key);
    };
    const imageCall = (image, runtime, slot, suffix = [], scope = globals) => {
        const backdrop = runtime === 'game_backdrop' || runtime === 'game_parallax';
        const maxWidth = backdrop ? 160 : MAX_SPRITE_IMAGE;
        const maxHeight = runtime === 'game_parallax' ? 120 : maxWidth;
        const sourceArt = (usesMutableImageAssets || isEmptyImageTemplate(image)) && constantImage(image, scope);
        if (sourceArt || hasImageValue(image, scope) && !constantImage(image, scope)) {
            const receiver = runtime === 'game_image';
            const args = slot === undefined ? [] : [receiver ? resolveSprite('image_target') : 'image_target'];
            const invoke = extra => `${runtime}(${[...args, 'art->width', 'art->height', 'art->pixels', ...extra].join(', ')})`;
            const operation = typeof suffix === 'function' ? suffix(invoke) : invoke(suffix);
            const setup = slot === undefined ? [] : receiver ?
                [`const struct arcade_sprite_ref image_target = game_capture_sprite(${slot});`] :
                [`const unsigned image_target = ${slot};`];
            if (runtime === 'game_backdrop' || receiver) {
                const value = values.requireType(image, values.expression(image, scope, IMAGE_REFERENCE), IMAGE_REFERENCE);
                const empty = receiver ? '}' : '} else game_backdrop(0, 0, NULL);';
                return body([...setup, `const struct arcade_image *art = ${value};`, 'if (arcade_image_present(art)) {',
                    `    arcade_checked_image(art, ${maxWidth}, ${maxHeight}, __FILE__, __LINE__);`,
                    '    ' + operation + ';', empty]);
            }
            return body([...setup, `const struct arcade_image *art = ${checkedImage(image, scope, maxWidth, maxHeight)};`,
                operation + ';']);
        }
        const rows = literalImage(image, maxWidth, maxHeight);
        const width = rows[0].length;
        const pixelValues = row => Array.from(row, paletteIndex).join(', ');
        const pixels = backdrop ? '\n    ' + rows.map(pixelValues).join(',\n    ') + '\n' : pixelValues(rows.join(''));
        const args = slot === undefined ? [width, rows.length] : [slot, width, rows.length];
        const invoke = extra => `${runtime}(${[...args, 'pixels', ...extra].join(', ')})`;
        const operation = typeof suffix === 'function' ? suffix(invoke) : invoke(suffix);
        return body([`static const unsigned char pixels[] = {${pixels}};`, operation + ';']);
    };
    const numericEnumMember = (node, scope) => {
        if (!ts.isPropertyAccessExpression(node) || node.questionDotToken ||
            scope.has(name(node.expression).split('.')[0])) return undefined;
        const namespace = namespaceOf(node);
        return (namespace ? enumValues.get(namespace + '.' + name(node)) : undefined) ?? enumValues.get(name(node));
    };
    const spriteKind = (node, scope = globals) => {
        if (ts.isCallExpression(node) && name(node.expression) === 'mp.getPlayerProperty') {
            return multiplayerProperty(node, scope);
        }
        const kind = spriteKinds.get(name(node)) ?? numericEnumMember(node, scope);
        if (kind === undefined) refuse(node, 'Expected a declared Arcade sprite kind or numeric enum member.');
        return kind;
    };
    const isSpriteInitializer = node => node && ts.isCallExpression(node) && SPRITE_CREATORS.has(name(node.expression));
    const statusBindingNames = new Set();
    const isStatusInitializer = node => node && ts.isCallExpression(node) && name(node.expression) === 'statusbars.create';
    const isStatusLookup = node => node && ts.isCallExpression(node) &&
        name(node.expression) === 'statusbars.getStatusBarAttachedTo';
    const managedSpriteNames = new Set();
    const startupSpriteWrites = new Set();
    const startupSpriteNames = new Set();
    for (const statement of file.statements) {
        if (!ts.isVariableStatement(statement)) continue;
        for (const {name: id, initializer, type} of statement.declarationList.declarations) {
            if (!ts.isIdentifier(id)) continue;
            if (isSpriteInitializer(initializer)) startupSpriteNames.add(id.text);
            if (isStatusInitializer(initializer) || type && name(type) === 'StatusBarSprite') statusBindingNames.add(id.text);
        }
    }
    const precedingDestroy = (statement, key) => {
        if (!statement || !ts.isExpressionStatement(statement) || !ts.isCallExpression(statement.expression)) return false;
        return name(statement.expression.expression) === key + '.destroy';
    };
    const tileSpriteBodies = new Set();
    function collectTileSpriteBodies (block) {
        if (tileSpriteBodies.has(block)) return;
        tileSpriteBodies.add(block);
        function visit (node) {
            if (ts.isCallExpression(node)) {
                const callee = procedureBodies.get(procedureId(node));
                if (callee) collectTileSpriteBodies(callee);
            }
            ts.forEachChild(node, visit);
        }
        visit(block);
    }
    for (const block of tileHandlerBodies.values()) collectTileSpriteBodies(block);

    const usesSpriteLists = containsOperation(file, node =>
        ts.isArrayTypeNode(node) && name(node.elementType) === 'Sprite' ||
        ts.isCallExpression(node) && name(node.expression) === 'sprites.allOfKind' &&
            !(ts.isPropertyAccessExpression(node.parent) && node.parent.name.text === 'length'));
    function classifySpriteWrites (node, inTileCallback = false) {
        inTileCallback ||= tileSpriteBodies.has(node);
        if (ts.isBinaryExpression(node) && ts.isIdentifier(node.left) &&
            node.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
            const key = node.left.text;
            if (node.right.kind === ts.SyntaxKind.NullKeyword || ts.isIdentifier(node.right)) {
                managedSpriteNames.add(key);
            }
            else if (isSpriteInitializer(node.right)) {
                const statement = node.parent;
                const container = statement?.parent;
                if (container === file) {
                    if (startupSpriteNames.has(key) || startupSpriteWrites.has(key)) managedSpriteNames.add(key);
                    startupSpriteWrites.add(key);
                } else {
                    const list = container && ts.isBlock(container) ? container.statements : [];
                    if (usesSpriteLists || inTileCallback || !precedingDestroy(list[list.indexOf(statement) - 1], key)) {
                        managedSpriteNames.add(key);
                    }
                }
            }
        }
        ts.forEachChild(node, child => { classifySpriteWrites(child, inTileCallback); });
    }
    classifySpriteWrites(file);

    const isPlayerSelector = node => node && ts.isCallExpression(node) &&
        ['mp.playerSelector', 'mp.getPlayerByNumber', 'mp.getPlayerByIndex'].includes(name(node.expression));
    const isPlayerSpriteLookup = node => node && ts.isCallExpression(node) && name(node.expression) === 'mp.getPlayerSprite';
    function selectedPlayer (node, scope) {
        if (ts.isIdentifier(node) && scope.get(node.text)?.type === 'player') return scope.get(node.text).player;
        if (isPlayerSelector(node)) {
            const [number] = call(node, 1);
            const selector = name(node.expression);
            if (selector === 'mp.playerSelector') {
                const index = ['One', 'Two', 'Three', 'Four'].findIndex(member => name(number) === 'mp.PlayerNumber.' + member);
                if (index >= 0) return index + 1;
            } else if (selector === 'mp.getPlayerByIndex') {
                return integer(number, 0, 3) + 1;
            }
            return integer(number, 1, 4);
        }
        refuse(node, 'Select a local Arcade player by a fixed number or use the multiplayer callback player.');
    }

    function declarePlayer (statement, scope) {
        const [declaration] = statement.declarationList.declarations;
        if (statement.modifiers || !(statement.declarationList.flags & ts.NodeFlags.Const) ||
            statement.declarationList.declarations.length !== 1 || !ts.isIdentifier(declaration.name) ||
            (declaration.type && name(declaration.type) !== 'mp.Player') ||
            scope.has(declaration.name.text) || reserved.has(declaration.name.text)) {
            refuse(statement, 'Declare one constant local Arcade player with a unique name.');
        }
        scope.set(declaration.name.text, {type: 'player', player: selectedPlayer(declaration.initializer, scope)});
    }

    function multiplayerProperty (form, scope) {
        const [player, property] = call(form, 2);
        const id = selectedPlayer(player, scope);
        if (name(property) === 'mp.PlayerProperty.Index') return id - 1;
        if (name(property) === 'mp.PlayerProperty.Number') return id;
        refuse(property, 'Use the multiplayer player Index or Number property.');
    }

    function multiplayerButton (node) {
        const match = /^mp\.MultiplayerButton\.(\w+)$/.exec(name(node));
        const button = match && CONTROLLER_BUTTONS.get(match[1]);
        if (!button) refuse(node, 'Use an Arcade multiplayer direction or A or B button.');
        return button;
    }

    function multiplayerState (node) {
        const match = /^MultiplayerState\.(score|life)$/.exec(name(node));
        if (!match) refuse(node, 'Use the built-in multiplayer score or life state.');
        return match[1];
    }

    function playerSprite (form, scope) {
        const [player] = call(form, 1);
        return `game_mp_player_sprite(${selectedPlayer(player, scope)})`;
    }

    const localSpriteRef = (node, scope) => {
        const local = ts.isIdentifier(node) && scope.get(node.text);
        return local?.type === SPRITE_REFERENCE ? local.symbol : local?.ref;
    };
    const resolveSprite = ref => `game_resolve_sprite(${ref}, __FILE__, __LINE__)`;
    const namedSprite = (node, message, optional = false, scope = globals) => {
        if (isPlayerSpriteLookup(node)) {
            const ref = playerSprite(node, scope);
            return optional ? `game_optional_sprite(${ref})` : `game_resolve_sprite(${ref}, __FILE__, __LINE__)`;
        }
        const local = listItem(node, scope, SPRITE_REFERENCE)?.code ?? localSpriteRef(node, scope);
        if (local) return optional ? `game_optional_sprite(${local})` : resolveSprite(local);
        const slot = ts.isIdentifier(node) ? (optional ? optionalSpriteSlot(node.text) : spriteSlot(node.text)) : undefined;
        if (slot === undefined) refuse(node, message);
        return slot;
    };
    const createSprite = (initializer, actor, scope) => {
        if (!isSpriteInitializer(initializer)) refuse(initializer, 'Expected an Arcade sprite or projectile initializer.');
        const api = name(initializer.expression);
        const arity = initializer.arguments.length;
        const managed = !actor || actor.managed;
        const slot = managed ? undefined : actor.slot;
        const source = sourceLocation(initializer.getStart(file));
        const location = managed ? [JSON.stringify(source.filename), source.line] : [];
        const bind = actor?.managed ? actor.slot + ' = ' : '';
        if (api === 'textsprite.create') {
            requireArcadeText(initializer);
            const [value, bg, fg] = call(initializer, Math.max(1, Math.min(3, arity)));
            const text = textSpriteArgument(value, scope);
            const kind = spriteKinds.get('SpriteKind.Text');
            const invoke = orderedIntegers([bg, fg], scope, args => managed ?
                `${bind}game_spawn_text_sprite(${[text.code, ...args, kind, ...location].join(', ')})` :
                `game_create_text_sprite(${[slot, text.code, ...args, kind].join(', ')})`, [0, 1]) + ';';
            return text.setup ? body([text.setup, invoke]) : invoke;
        }
        if (api === 'statusbars.create') {
            const [width, height, kind] = call(initializer, 3);
            return bind + orderedIntegers([width, height, kind], scope, args => managed ?
                `game_spawn_status(${[...args, ...location].join(', ')})` : `game_create_status(${[slot, ...args].join(', ')})`) + ';';
        }
        if (api === 'sprites.create' && arity >= 1 && arity <= 2) {
            const [image, kind] = call(initializer, arity);
            const value = kind ? integerExpression(kind, scope) : -1;
            return imageCall(image, managed ? 'game_spawn_sprite' : 'game_sprite', slot, invoke => bind + invoke([value, ...location]), scope);
        }
        let image, vx, vy, from, customKind;
        if (api === 'sprites.createProjectileFromSide') {
            [image, vx, vy] = call(initializer, 3);
        } else if (api === 'sprites.createProjectileFromSprite') {
            [image, from, vx, vy] = call(initializer, 4);
        } else if (api === 'sprites.createProjectile' && arity >= 3 && arity <= 5) {
            [image, vx, vy, customKind, from] = call(initializer, arity);
        } else {
            refuse(initializer, 'Use an image and the documented optional kind or projectile arguments.');
        }
        const origin = from && from.kind !== ts.SyntaxKind.NullKeyword ?
            namedSprite(from, 'Launch a projectile from a named Arcade sprite.', true, scope) : -1;
        return imageCall(image, managed ? 'game_spawn_projectile' : 'game_projectile', slot, invoke => {
            const nodes = [vx, vy, customKind];
            const emit = ([x, y, kind]) => invoke([kind, x, y, origin, ...location]);
            if (![vx, vy].some(node => coordinateOperand(node, scope))) {
                return bind + orderedIntegers(nodes, scope, emit, [0, 0, 1]);
            }
            return bind + sequence(nodes, [
                {type: 'real', code: coordinateExpression(vx, scope)},
                {type: 'real', code: coordinateExpression(vy, scope)},
                {type: 'number', code: customKind ? integerExpression(customKind, scope) : 1}
            ], emit);
        }, scope);
    };
    let fixedSpriteSlots = 0;
    const spriteBindings = [];
    const spriteBindingRoots = [];
    const declareSprite = (statement, key, initializer, mutable, requiresReference) => {
        // Extra names use the existing spawned pool and generation checks.
        const managed = requiresReference || fixedSpriteSlots >= fixedSpriteCapacity;
        const slot = managed ? 'arcade_sprite_binding_' + spriteBindings.length : fixedSpriteSlots++;
        const actor = {slot, mutable, managed};
        if (managed) {
            spriteBindings.push(`static struct arcade_sprite_ref ${slot};`);
            spriteBindingRoots.push(`&${slot}`);
        }
        // Initializer arguments still resolve the previous values and bindings.
        const create = isPlayerSpriteLookup(initializer) ? `${actor.slot} = ${playerSprite(initializer, globals)};` :
            initializer && createSprite(initializer, actor, globals);
        sprites.set(key, actor);
        if (create) start.push(located(statement, create));
    };
    const rebindSprite = (operation, actor, scope) => {
        if (!actor.mutable) refuse(operation.left, 'A const sprite binding cannot be reassigned.');
        if (operation.operatorToken.kind !== ts.SyntaxKind.EqualsToken) {
            refuse(operation, 'Assign sprites and null using =.');
        }
        if (actor.managed && operation.right.kind === ts.SyntaxKind.NullKeyword) {
            return `${actor.slot} = (struct arcade_sprite_ref){0};`;
        }
        if (actor.managed && (isPlayerSpriteLookup(operation.right) || ts.isIdentifier(operation.right))) {
            return `${actor.slot} = ${spriteArgument(operation.right, scope)};`;
        }
        return createSprite(operation.right, actor, scope);
    };
    const declareSpriteKinds = (namespace, status = false) => {
        const owner = status ? 'StatusBarKind' : 'SpriteKind';
        const kinds = status ? statusKinds : spriteKinds;
        for (const statement of namespace.body.statements) {
            if (ts.isEmptyStatement(statement)) continue;
            if (!ts.isVariableStatement(statement) || statement.modifiers?.length !== 1 ||
                statement.modifiers[0].kind !== ts.SyntaxKind.ExportKeyword ||
                !(statement.declarationList.flags & ts.NodeFlags.Const)) {
                refuse(statement, 'Declare custom sprite kinds as exported const values.');
            }
            for (const declaration of statement.declarationList.declarations) {
                const initializer = declaration.initializer;
                if (!ts.isIdentifier(declaration.name) || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(declaration.name.text) ||
                    (declaration.type && declaration.type.kind !== ts.SyntaxKind.NumberKeyword) ||
                    !initializer || !ts.isCallExpression(initializer) || name(initializer.expression) !== owner + '.create') {
                    refuse(declaration, `Initialize each custom kind with ${owner}.create().`);
                }
                call(initializer, 0);
                const kind = owner + '.' + declaration.name.text;
                if (kinds.has(kind)) refuse(declaration.name, 'Declare a unique Arcade sprite kind.');
                kinds.set(kind, status ? nextStatusKind++ : nextKind++);
            }
        }
    };
    const resolvedSpriteSlot = actor => !actor?.managed ? actor?.slot :
        `game_resolve_sprite(${actor.slot}, __FILE__, __LINE__)`;
    const spriteSlot = key => callbackSprites.get(key) ?? resolvedSpriteSlot(sprites.get(key));
    const optionalSpriteSlot = key => {
        const actor = sprites.get(key);
        return actor?.managed && !callbackSprites.has(key) ? `game_optional_sprite(${actor.slot})` : spriteSlot(key);
    };
    const managedSpriteRef = (node, scope) => {
        if (isPlayerSpriteLookup(node)) return playerSprite(node, scope);
        if (node.kind === ts.SyntaxKind.NullKeyword) return '(struct arcade_sprite_ref){0}';
        const local = listItem(node, scope, SPRITE_REFERENCE)?.code ?? localSpriteRef(node, scope);
        if (local) return local;
        const actor = ts.isIdentifier(node) && sprites.get(node.text);
        return actor?.managed && !callbackSprites.has(node.text) ? actor.slot : null;
    };
    function isSceneKindIndex (node) {
        return ts.isPropertyAccessExpression(node) && !node.questionDotToken &&
            node.name.text === 'spritesByKind' && ts.isCallExpression(node.expression) &&
            !node.expression.questionDotToken && !node.expression.typeArguments &&
            !node.expression.arguments.length && name(node.expression.expression) === 'game.currentScene';
    }

    function indexedSpriteSetCall (node) {
        const member = node.expression;
        if (!node.questionDotToken && ts.isPropertyAccessExpression(member) && !member.questionDotToken &&
            member.name.text === 'sprites' && ts.isElementAccessExpression(member.expression) &&
            !member.expression.questionDotToken) return member.expression;
        return null;
    }

    function indexedSpriteSet (node, scope, snapshot) {
        if (!ts.isElementAccessExpression(node) || node.questionDotToken) return null;
        const table = node.expression;
        const binding = ts.isIdentifier(table) && scope.get(table.text);
        const index = binding?.type === SCENE_KIND_INDEX ? binding.symbol :
            isSceneKindIndex(table) ? 'game_scene_kind_index()' : null;
        if (!index) return null;
        const key = node.argumentExpression;
        return sequence([table, key], [{type: SCENE_KIND_INDEX, code: index},
            {type: 'number', code: integerExpression(key, scope)}], ([scene, kind]) => snapshot ?
            `game_snapshot_sprite_kind(${scene}, ${kind}, __FILE__, __LINE__)` :
            `game_has_sprite_kind(${scene}, ${kind})`);
    }

    function listExpression (node, scope) {
        if (ts.isParenthesizedExpression(node)) return listExpression(node.expression, scope);
        if (ts.isArrayLiteralExpression(node) && node.elements.length &&
            node.elements.every(item => hasImageValue(item, scope))) return listLiteral(node, scope, IMAGE_LIST);
        if (ts.isArrayLiteralExpression(node) && node.elements.length &&
            node.elements.every(item => bufferOperand(item, scope))) return listLiteral(node, scope, BUFFER_LIST);
        const binding = namespaceBinding(node, scope) ?? (ts.isIdentifier(node) && scope.get(node.text));
        if (binding && LIST_ELEMENTS.has(binding.type)) return {type: binding.type, code: binding.symbol};
        const row = listItem(node, scope, NUMBER_LIST);
        if (row) return row;
        if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) &&
            node.expression.name.text === 'filter' && !node.expression.questionDotToken) {
            let scopes = spriteFilterExpressions.get(node);
            if (scopes?.has(scope)) return scopes.get(scope);
            const list = listExpression(node.expression.expression, scope);
            if (list?.type === SPRITE_LIST) {
                if (!scopes) {
                    scopes = new WeakMap();
                    spriteFilterExpressions.set(node, scopes);
                }
                const filter = spriteListFilter(node, list, scope);
                // Type probes and emission can lower the same expression in one scope.
                scopes.set(scope, filter);
                return filter;
            }
        }
        if (ts.isCallExpression(node)) {
            const set = indexedSpriteSetCall(node);
            const snapshot = set && indexedSpriteSet(set, scope, true);
            if (snapshot) {
                call(node, 0);
                return {type: SPRITE_LIST, code: snapshot};
            }
            const procedure = functions.get(procedureId(node));
            if (procedure && LIST_ELEMENTS.has(procedure.resultType)) {
                const {nodes, args} = procedureArguments(node, procedure, scope);
                return {type: procedure.resultType, code: invokeProcedure(procedure, nodes, args)};
            }
        }
        if (ts.isCallExpression(node) && name(node.expression) === 'sprites.allOfKind' &&
            !functions.has('sprites.allOfKind') && !scope.has('sprites')) {
            const [kind] = call(node, 1);
            const code = `game_sprites_of_kind(${integerExpression(kind, scope)}, __FILE__, __LINE__)`;
            return {type: SPRITE_LIST, code};
        }
        return null;
    }

    function listItemSource (node, scope) {
        if (ts.isParenthesizedExpression(node)) return listItemSource(node.expression, scope);
        if (ts.isElementAccessExpression(node) && !node.questionDotToken) {
            const list = listExpression(node.expression, scope);
            if (list) return {node, list, target: node.expression, index: node.argumentExpression};
        }
        if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) &&
            ['shift', '_pickRandom'].includes(node.expression.name.text) && !node.expression.questionDotToken) {
            const target = node.expression.expression;
            const list = listExpression(target, scope);
            if (list) return {node, list, target, random: node.expression.name.text === '_pickRandom'};
        }
        return null;
    }

    function listItem (node, scope, expectedType) {
        const source = listItemSource(node, scope);
        if (!source) return null;
        const {list, target, index} = source;
        const {type, field} = LIST_ELEMENTS.get(list.type);
        if (expectedType && type !== expectedType) return null;
        if (!index) {
            call(source.node, 0);
            const effect = source.random ? listPickRandom(list) :
                `game_list_shift(${list.code}, false, __FILE__, __LINE__)`;
            return {type, code: effect + '.' + field};
        }
        const code = sequence([target, index], [list, {type: 'number', code: integerExpression(index, scope)}],
            ([receiver, offset]) => type === IMAGE_REFERENCE ?
                `game_list_image_at(${receiver}, ${offset}, __FILE__, __LINE__)` :
                `game_list_get(${receiver}, ${offset}, __FILE__, __LINE__).${field}`);
        return {type, code, numericListItem: type === 'number'};
    }

    const listValue = (node, scope, type) => ({
        type, code: type === SPRITE_REFERENCE ? spriteArgument(node, scope) :
            values.requireType(node, values.expression(node, scope, type), type)
    });
    const packListValue = (field, code) => `(struct arcade_list_item){.${field} = ${code}}`;

    function listLiteral (node, scope, listType) {
        const {type, field} = LIST_ELEMENTS.get(listType);
        const entries = node.elements.map(item => listValue(item, scope, type));
        const numeric = field === 'number';
        const kind = field === 'list' ? 'ROWS' : field.toUpperCase();
        const code = sequence(node.elements, entries, items => {
            const storage = numeric ? '(int32_t[]) {' + items.join(', ') + '}' :
                '(struct arcade_list_item[]) {' + items.map(item => `{.${field} = ${item}}`).join(', ') + '}';
            return `game_create_list(ARCADE_LIST_${kind}, ${items.length}, ${items.length ? storage : 'NULL'}, __FILE__, __LINE__)`;
        });
        return {type: listType, code};
    }

    function listPickRandom (list, allowEmpty = list.type !== NUMBER_LIST) {
        return `game_list_pick_random(${list.code}, ${allowEmpty}, __FILE__, __LINE__)`;
    }

    function bufferOperand (node, scope) {
        while (ts.isParenthesizedExpression(node)) node = node.expression;
        const binding = namespaceBinding(node, scope) ?? (ts.isIdentifier(node) && scope.get(node.text));
        if (binding?.type === BUFFER_REFERENCE) return {type: BUFFER_REFERENCE, code: binding.symbol};
        const item = listItem(node, scope, BUFFER_REFERENCE);
        if (item) return item;
        if (ts.isCallExpression(node) &&
            (BUFFER_CONSTRUCTORS.has(name(node.expression)) || functions.get(procedureId(node))?.resultType === BUFFER_REFERENCE)) {
            const value = values.expression(node, scope);
            if (value.type === BUFFER_REFERENCE) return value;
        }
        return null;
    }

    function bufferItem (node, scope, value = null) {
        if (!ts.isElementAccessExpression(node) || node.questionDotToken) return null;
        const buffer = bufferOperand(node.expression, scope);
        if (!buffer) return null;
        const index = node.argumentExpression;
        const nodes = [node.expression, index];
        const args = [buffer, {type: 'number', code: integerExpression(index, scope)}];
        if (value) {
            nodes.push(value);
            args.push({type: 'number', code: integerExpression(value, scope)});
        }
        return sequence(nodes, args, ordered =>
            `game_buffer_${value ? 'set' : 'get'}(${ordered.join(', ')})`);
    }

    function listAssignment (operation, scope) {
        if (!ts.isBinaryExpression(operation) || !ts.isElementAccessExpression(operation.left)) return null;
        const writeBuffer = bufferItem(operation.left, scope, operation.right);
        if (writeBuffer) {
            if (operation.operatorToken.kind !== ts.SyntaxKind.EqualsToken) {
                refuse(operation, 'Assign an Arcade Buffer byte with =.');
            }
            return writeBuffer + ';';
        }
        const source = listItemSource(operation.left, scope);
        if (!source) return null;
        if (operation.operatorToken.kind !== ts.SyntaxKind.EqualsToken) {
            refuse(operation, 'Assign an Arcade list element with =.');
        }
        const {list, target, index} = source;
        const {type, field} = LIST_ELEMENTS.get(list.type);
        const args = [list, {type: 'number', code: integerExpression(index, scope)}, listValue(operation.right, scope, type)];
        return sequence([target, index, operation.right], args, ([receiver, offset, value]) =>
            `game_list_set(${receiver}, ${offset}, ${packListValue(field, value)}, __FILE__, __LINE__)`) + ';';
    }

    function listIndexOf (form, list, scope) {
        const [item, from] = call(form, form.arguments.length === 2 ? 2 : 1);
        if (list.type !== NUMBER_LIST) refuse(form, 'Use indexOf on a numeric Arcade list.');
        const nodes = [form.expression.expression, item];
        const args = [list, listValue(item, scope, 'number')];
        if (from) {
            nodes.push(from);
            args.push(listValue(from, scope, 'number'));
        }
        const code = sequence(nodes, args, ([receiver, value, start = '0']) =>
            `game_list_number_index_of(${receiver}, ${value}, ${start}, __FILE__, __LINE__)`);
        return {type: 'number', code};
    }

    function spriteListFilter (form, list, scope) {
        const [predicate] = call(form, 1);
        const callback = unwrapHandler(predicate);
        if (!ts.isArrowFunction(callback) || ts.isBlock(callback.body) || callback.parameters.length !== 1 ||
            callback.modifiers || callback.typeParameters) {
            refuse(callback, 'Use an Arcade Sprite filter with one parameter and a Boolean expression.');
        }
        const parameter = callback.parameters[0];
        if (!ts.isIdentifier(parameter.name) || parameter.dotDotDotToken || parameter.initializer ||
            parameter.questionToken || parameter.type && name(parameter.type) !== 'Sprite') {
            refuse(parameter, 'Use a Sprite parameter for the Arcade list filter.');
        }
        const filterScope = new Map(globals);
        const item = parameter.name.text;
        filterScope.set(item, {name: item, type: SPRITE_REFERENCE, symbol: 'item.sprite', mutable: false});
        const nodes = [form.expression.expression], args = [list];
        const fields = ['struct arcade_list *source'];
        const captures = new Set([item]);
        containsOperation(callback.body, node => {
            if (!isIntervalIdentifier(node) || captures.has(node.text)) return false;
            if (callbackSprites.has(node.text) || contact?.name === node.text) {
                refuse(node, 'Pass collision participants through a named Arcade procedure before filtering.');
            }
            const value = scope.get(node.text);
            if (!value || value === globals.get(node.text)) return false;
            captures.add(node.text);
            const symbol = 'captured_' + fields.length;
            const type = value.type === 'sprite' ? SPRITE_REFERENCE : value.type;
            if (!values.cType(type)) refuse(node, 'Capture a typed Arcade value in the Sprite list filter.');
            nodes.push(node);
            args.push(listValue(node, scope, type));
            fields.push(`${values.cType(type)} ${symbol}`);
            filterScope.set(node.text, {...value, type, symbol, state: false, mutable: false});
            return false;
        });
        const symbol = 'arcade_sprite_filter_' + spriteFilters.length;
        const entry = {prototype: `static struct arcade_list *${symbol}(${fields.join(', ')});`};
        spriteFilters.push(entry);
        const keep = booleanCondition(callback.body, filterScope);
        entry.definition = `static struct arcade_list *${symbol}(${fields.join(', ')}) {
    if (!source) {
        fprintf(stderr, "%s:%d: Filter an initialized Arcade Sprite list.\\n", __FILE__, __LINE__);
        exit(EXIT_FAILURE);
    }
    struct arcade_list *result = game_create_list(ARCADE_LIST_SPRITE, 0, NULL, __FILE__, __LINE__);
    const int32_t length = game_list_length(source);
    for (int32_t index = 0; index < length && index < game_list_length(source); index++) {
        arcade_loop_step(arcade_loop_budget, arcade_loop_budget == &arcade_startup_loop_budget, __FILE__, __LINE__);
        const struct arcade_list_item item = game_list_get(source, index, __FILE__, __LINE__);
        if (${keep}) game_list_push(result, item, __FILE__, __LINE__);
    }
    return result;
}`;
        return {type: SPRITE_LIST, code: sequence(nodes, args, ordered => `${symbol}(${ordered.join(', ')})`)};
    }

    function spriteListForEach (form, list, parentScope) {
        const [callback] = call(form, 1);
        if (!syncCallback(callback, 1, false, true)) {
            refuse(callback, 'Use a synchronous Arcade Sprite list forEach callback block.');
        }
        const parameter = callback.parameters[0];
        if (!ts.isIdentifier(parameter.name) || parameter.dotDotDotToken || parameter.questionToken ||
            parameter.initializer || parameter.modifiers || (parameter.type && name(parameter.type) !== 'Sprite') ||
            reserved.has(parameter.name.text)) {
            refuse(parameter, 'Use a named Sprite parameter for the Arcade list forEach callback.');
        }
        const scope = new Map(parentScope);
        const site = spriteLocalCount++;
        const source = `arcade_each_list_${site}`;
        const index = `arcade_each_index_${site}`;
        const length = `arcade_each_length_${site}`;
        const item = `arcade_each_item_${site}`;
        const end = `arcade_each_return_${site}`;
        scope.set(parameter.name.text, {name: parameter.name.text, type: SPRITE_REFERENCE, symbol: item, mutable: true,
            spriteParameter: parameter});
        const previous = procedureReturn;
        procedureReturn = {type: null, exit: `goto ${end};`};
        let effects;
        try {
            effects = statements(callback.body, scope, true);
        } finally {
            procedureReturn = previous;
        }
        const loop = body([
            located(form, loopStep),
            `struct arcade_sprite_ref ${item} = ${index} < game_list_length(${source}) ?
    game_list_get(${source}, ${index}, __FILE__, __LINE__).sprite : (struct arcade_sprite_ref){0};`,
            `(void)${item};`,
            ...effects,
            ...(effects.some(effect => effect.includes(`goto ${end};`)) ? [`${end}:;`] : [])
        ]);
        return body([
            `struct arcade_list *${source} = ${list.code};`,
            `if (!${source}) {
    fprintf(stderr, "%s:%d: Iterate an initialized Arcade Sprite list.\\n", __FILE__, __LINE__);
    exit(EXIT_FAILURE);
}`,
            `const int32_t ${length} = game_list_length(${source});`,
            `for (int32_t ${index} = 0; ${index} < ${length}; ${index}++) ${loop}`
        ]);
    }

    function listMethod (form, scope) {
        const method = form.expression;
        if (!ts.isPropertyAccessExpression(method)) return null;
        const list = listExpression(method.expression, scope);
        if (!list) return null;
        if (method.questionDotToken) refuse(method, 'Update an Arcade list directly.');
        if (method.name.text === 'forEach' && list.type === SPRITE_LIST) return spriteListForEach(form, list, scope);
        if (method.name.text === 'indexOf') return '(void)' + listIndexOf(form, list, scope).code + ';';
        if (method.name.text === 'shift') {
            call(form, 0);
            return `(void)game_list_shift(${list.code}, true, __FILE__, __LINE__);`;
        }
        if (method.name.text === '_pickRandom') {
            call(form, 0);
            return '(void)' + listPickRandom(list, true) + ';';
        }
        if (method.name.text !== 'push') refuse(method, 'Use push or shift to update an Arcade list.');
        const [item] = call(form, 1);
        const {type, field} = LIST_ELEMENTS.get(list.type);
        return sequence([method.expression, item], [list, listValue(item, scope, type)], ([target, value]) =>
            `game_list_push(${target}, ${packListValue(field, value)}, __FILE__, __LINE__)`) + ';';
    }

    function spriteIdentity (node, scope) {
        if (ts.isParenthesizedExpression(node)) return spriteIdentity(node.expression, scope);
        if (!ts.isIdentifier(node) && !isPlayerSpriteLookup(node)) return null;
        const ref = managedSpriteRef(node, scope);
        if (ref) return ref;
        const slot = ts.isIdentifier(node) && !scope.has(node.text) ? spriteSlot(node.text) : undefined;
        return slot === undefined ? null : `game_capture_sprite(${slot})`;
    }

    function spriteArgument (node, scope) {
        if (ts.isParenthesizedExpression(node)) return spriteArgument(node.expression, scope);
        const ref = managedSpriteRef(node, scope);
        if (ref) return ref;
        const slot = namedSprite(node, 'Pass a named Arcade Sprite to this procedure.', false, scope);
        return `game_capture_sprite(${slot})`;
    }
    const destroySprite = (key, allowNull) => {
        const actor = sprites.get(key);
        return actor?.managed && !callbackSprites.has(key) ?
            `game_destroy_ref(${actor.slot}, ${allowNull}, __FILE__, __LINE__);` : `game_destroy(${spriteSlot(key)});`;
    };
    const statusLookup = (node, scope) => {
        const [kind, actor] = call(node, 2);
        return `game_find_status(${integerExpression(kind, scope)}, ${namedSprite(actor, 'Find a status bar on a named Arcade sprite.', false, scope)})`;
    };
    const spriteMember = (node, scope) => {
        if (!ts.isPropertyAccessExpression(node) || node.questionDotToken) return null;
        const member = node.name.text;
        if (isStatusLookup(node.expression)) return {
            slot: `game_resolve_sprite(${statusLookup(node.expression, scope)}, __FILE__, __LINE__)`, member, status: true
        };
        if (isPlayerSpriteLookup(node.expression)) return {
            slot: `game_resolve_sprite(${playerSprite(node.expression, scope)}, __FILE__, __LINE__)`, member, status: false
        };
        const item = listItem(node.expression, scope, SPRITE_REFERENCE)?.code;
        if (item) return {slot: resolveSprite(item), member, status: false, local: true};
        if (!ts.isIdentifier(node.expression)) return null;
        const key = node.expression.text;
        const local = scope.get(key);
        if (local?.type === SPRITE_REFERENCE) return {slot: resolveSprite(local.symbol), member, status: false, local: true};
        if (local && ['status', 'sprite'].includes(local.type)) return {slot: local.symbol, member, status: local.type === 'status', local: true};
        const slot = spriteSlot(key);
        const status = callbackSprites.has(key) ? statusCallbackNames.has(key) : statusBindingNames.has(key);
        return slot === undefined ? null : {slot, member, key, status};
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
    const constantImage = (node, scope) => {
        if (isPackedImage(node)) return !scope.has('image');
        if (ts.isTaggedTemplateExpression(node)) return isImageInitializer(node);
        const key = imageAssetName(node);
        if (!key || scope.has(key.split('.')[0]) || namespaceBinding(node, scope)) return false;
        const namespace = ts.isIdentifier(node) && namespaceOf(node);
        return (namespace && imageAssets.has(namespace + '.' + key)) || imageAssets.has(key) || isSdkImage(key);
    };
    const authoredImageValue = (node, materialize = false) => {
        if (isEmptyImageTemplate(node)) return '&arcade_null_image';
        const seed = imageReference(node, MAX_SPRITE_IMAGE);
        if (!usesMutableImageAssets && !materialize) return seed;
        const key = imageAssetName(node);
        const namespace = ts.isIdentifier(node) && namespaceOf(node);
        const scopedKey = namespace && namespace + '.' + key;
        const identity = imageAssets.has(scopedKey) ? scopedKey : key;
        const clone = `game_clone_image(${seed}, __FILE__, __LINE__)`;
        if (!imageAssets.has(identity)) return clone;
        if (!sourceImageBindings.has(identity)) {
            sourceImageBindings.set(identity, 'arcade_source_image_' + sourceImageBindings.size);
        }
        const symbol = sourceImageBindings.get(identity);
        return `(${symbol} ? ${symbol} : (${symbol} = ${clone}))`;
    };
    const actionAnimationBinding = (node, scope) => ts.isIdentifier(node) && !scope.has(node.text) ?
        actionAnimations.get(node.text) : undefined;
    const actionAnimationMember = (node, scope) => ts.isPropertyAccessExpression(node) ?
        actionAnimationBinding(node.expression, scope) : undefined;
    const hasImageValue = (node, scope) => {
        if (ts.isParenthesizedExpression(node)) return hasImageValue(node.expression, scope);
        if (isSpriteImageMember(node) && spriteMember(node, scope)) return true;
        if (namespaceBinding(node, scope)?.type === IMAGE_REFERENCE ||
            ts.isIdentifier(node) && scope.get(node.text)?.type === IMAGE_REFERENCE) return true;
        const list = listItemSource(node, scope);
        if (list && LIST_ELEMENTS.get(list.list.type).type === IMAGE_REFERENCE) return true;
        if (ts.isCallExpression(node)) {
            const member = node.expression;
            return constantImage(node, scope) || name(member) === 'image.create' ||
                functions.get(procedureId(node))?.resultType === IMAGE_REFERENCE ||
                ts.isPropertyAccessExpression(member) && member.name.text === 'clone' && hasImageValue(member.expression, scope) ||
                actionAnimationMember(member, scope) !== undefined && member.name.text === 'getImage';
        }
        if (ts.isConditionalExpression(node)) return hasImageValue(node.whenTrue, scope) || hasImageValue(node.whenFalse, scope);
        if (ts.isBinaryExpression(node) && [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken].includes(node.operatorToken.kind)) {
            return hasImageValue(node.left, scope) || hasImageValue(node.right, scope);
        }
        return constantImage(node, scope);
    };
    const checkedImage = (node, scope, maxWidth = MAX_SPRITE_IMAGE, maxHeight = maxWidth) =>
        `arcade_checked_image(${values.requireType(node, values.expression(node, scope, IMAGE_REFERENCE), IMAGE_REFERENCE)}, ${maxWidth}, ${maxHeight}, __FILE__, __LINE__)`;
    const imageReference = (node, maxSize = 32, scope = null) =>
        scope && hasImageValue(node, scope) && !constantImage(node, scope) ?
            checkedImage(node, scope, maxSize) : imageRowsReference(literalImage(node, maxSize, maxSize));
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
        if (resource.width > MAX_ANIMATION_FRAME || resource.height > MAX_ANIMATION_FRAME) {
            refuse(node, 'Expected Arcade animation frames up to 64 × 64 pixels.');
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
        return emitAnimation(node.elements.map(image => imageReference(image, MAX_ANIMATION_FRAME)));
    };
    function preciseTileAxis (node, scope) {
        return !node.questionDotToken && ['column', 'row'].includes(node.name.text) &&
            name(node.expression) !== contact?.name && isLocation(node.expression, scope);
    }

    function coordinateOperand (node, scope) {
        if (ts.isParenthesizedExpression(node)) return coordinateOperand(node.expression, scope);
        if (ts.isNumericLiteral(node)) return !Number.isInteger(Number(node.text));
        if (ts.isIdentifier(node)) return scope.get(node.text)?.type === 'real';
        if (values.isUpdate(node)) return ts.isIdentifier(node.operand) && scope.get(node.operand.text)?.type === 'real';
        if (ts.isPropertyAccessExpression(node)) {
            return isMathPi(node, scope) || preciseTileAxis(node, scope) || COORDINATES.has(spriteMember(node, scope)?.member);
        }
        if (motionMath(node, scope) || realProcedureCall(node, scope)) return true;
        if (ts.isConditionalExpression(node)) {
            return coordinateOperand(node.whenTrue, scope) || coordinateOperand(node.whenFalse, scope);
        }
        if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken) {
            return coordinateOperand(node.operand, scope);
        }
        if (!ts.isBinaryExpression(node)) return false;
        const operator = name(node.operatorToken);
        return operator === '/' || operator === '**' || (operator === '||' || COORDINATE_ARITHMETIC.has(operator)) &&
            (coordinateOperand(node.left, scope) || coordinateOperand(node.right, scope));
    }

    function isMathPi (node, scope) {
        return !node.questionDotToken && node.name.text === 'PI' && ts.isIdentifier(node.expression) &&
            node.expression.text === 'Math' && !scope.has('Math') && !namespaceBinding(node, scope);
    }

    function motionMath (node, scope) {
        if (!ts.isCallExpression(node) || scope.has('Math')) return null;
        const api = name(node.expression);
        const math = MOTION_MATH.get(api);
        if (!math || functions.has(api)) return null;
        if (math.alwaysReal || node.arguments.some(argument => coordinateOperand(argument, scope))) return math;
        return null;
    }

    function realProcedureCall (node, scope) {
        return ts.isCallExpression(node) && !(ts.isIdentifier(node.expression) && scope.has(node.expression.text)) &&
            functions.get(procedureId(node))?.resultType === 'real';
    }

    function readsMotionValue (node, scope) {
        if (ts.isParenthesizedExpression(node)) return readsMotionValue(node.expression, scope);
        if (ts.isIdentifier(node)) return scope.get(node.text)?.type === 'real';
        if (values.isUpdate(node)) return ts.isIdentifier(node.operand) && scope.get(node.operand.text)?.type === 'real';
        if (ts.isPropertyAccessExpression(node)) {
            return isMathPi(node, scope) || preciseTileAxis(node, scope) || COORDINATES.has(spriteMember(node, scope)?.member);
        }
        if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken) {
            return readsMotionValue(node.operand, scope);
        }
        if (ts.isBinaryExpression(node)) {
            if (node.operatorToken.kind === ts.SyntaxKind.BarBarToken || node.operatorToken.kind === ts.SyntaxKind.AsteriskAsteriskToken) {
                return coordinateOperand(node, scope);
            }
            if (COORDINATE_ARITHMETIC.has(name(node.operatorToken))) {
                return readsMotionValue(node.left, scope) || readsMotionValue(node.right, scope);
            }
        }
        return Boolean(motionMath(node, scope) || realProcedureCall(node, scope));
    }

    function coordinateExpression (node, scope) {
        if (!coordinateOperand(node, scope)) return `(double)(${integerExpression(node, scope)})`;
        if (ts.isIdentifier(node) || values.isUpdate(node) || realProcedureCall(node, scope)) {
            return values.requireType(node, values.expression(node, scope), 'real');
        }
        if (ts.isConditionalExpression(node)) {
            const test = booleanCondition(node.condition, scope);
            const yes = coordinateExpression(node.whenTrue, scope);
            const no = coordinateExpression(node.whenFalse, scope);
            return `((${test}) ? (${yes}) : (${no}))`;
        }
        const math = motionMath(node, scope);
        if (math) {
            return orderedCoordinates(call(node, math.arity), scope,
                args => `${math.functionName}(${args.join(', ')})`);
        }
        if (ts.isParenthesizedExpression(node)) return coordinateExpression(node.expression, scope);
        if (ts.isNumericLiteral(node)) {
            const literal = Number(node.text);
            if (!Number.isFinite(literal)) refuse(node, 'Expected a finite Arcade number.');
            return String(literal);
        }
        if (ts.isPrefixUnaryExpression(node)) return `-(${coordinateExpression(node.operand, scope)})`;
        if (ts.isPropertyAccessExpression(node)) {
            if (isMathPi(node, scope)) return '3.141592653589793';
            if (preciseTileAxis(node, scope)) {
                return `game_tile_location_axis(${tileLocation(node.expression, scope)}, ${node.name.text === 'column'}, __FILE__, __LINE__)`;
            }
            const {slot, member} = spriteMember(node, scope);
            return `game_sprite_coordinate(${slot}, ARCADE_COORD_${member.toUpperCase()})`;
        }
        const operator = name(node.operatorToken);
        if (operator === '**') {
            if (!ts.isNumericLiteral(node.right) || Number(node.right.text) !== 2) {
                refuse(node.right, 'Use an Arcade squared distance with a literal exponent of 2.');
            }
            return `pow(${coordinateExpression(node.left, scope)}, 2.0)`;
        }
        if (operator === '||') {
            return values.numericFallback(coordinateExpression(node.left, scope), coordinateExpression(node.right, scope), 'real').code;
        }
        return orderedCoordinates([node.left, node.right], scope, ([left, right]) =>
            operator === '%' ? `fmod((${left}), (${right}))` : `((${left}) ${operator} (${right}))`);
    }

    function orderedCoordinates (nodes, scope, emit) {
        return sequence(nodes, nodes.map(node => ({type: 'real', code: coordinateExpression(node, scope)})), emit);
    }

    function coordinateCall (form, scope, integerCall, preciseCall) {
        const nodes = call(form, 2);
        return nodes.some(node => coordinateOperand(node, scope)) ?
            orderedCoordinates(nodes, scope, preciseCall) : orderedIntegers(nodes, scope, integerCall);
    }

    function tilemapDataValue (node, scope) {
        node = unwrapHandler(node);
        if (!ts.isIdentifier(node)) return null;
        const binding = scope.get(node.text);
        if (binding) return binding.type === TILEMAP_DATA ? binding.symbol : null;
        const map = tilemaps.get(node.text);
        if (!map) return null;
        map.used = true;
        return `&${map.symbol}`;
    }

    function arcadeExpression (form, scope, expectedType) {
        if (ts.isIdentifier(form) && scope.get(form.text)?.coordinateClosure) {
            refuse(form, 'Call this local Arcade coordinate function directly.');
        }
        if (ts.isCallExpression(form) && ts.isIdentifier(form.expression)) {
            const closure = scope.get(form.expression.text)?.coordinateClosure;
            if (closure) return callCoordinateClosure(form, closure, scope);
        }
        if (ts.isIdentifier(form)) {
            const map = tilemapDataValue(form, scope);
            if (map) return {type: TILEMAP_DATA, code: map};
        }
        if (ts.isPropertyAccessExpression(form) && !form.questionDotToken) {
            const map = tilemapDataValue(form.expression, scope);
            if (map) {
                const {text: field} = form.name;
                if (field === 'width' || field === 'height') return {type: 'number', code: `(${map})->${field}`};
                if (field === 'scale') return {type: 'number', code: `game_tilemap_data_scale(${map})`};
                refuse(form, 'Read width, height or scale from an Arcade TileMapData value.');
            }
        }
        if (isSceneKindIndex(form)) return {type: SCENE_KIND_INDEX, code: 'game_scene_kind_index()'};
        if (expectedType === 'boolean') {
            const present = indexedSpriteSet(form, scope, false);
            if (present) return {type: 'boolean', code: present};
        }
        if (isEntryPrompt(form)) {
            refuse(form, {
                'game.askForNumber': 'Use an Arcade number prompt directly in a numeric declaration, assignment or statement.',
                'game.askForString': 'Use an Arcade string prompt directly in a string declaration, assignment or statement.',
                'game.ask': 'Use an Arcade confirmation directly in a Boolean declaration, assignment or statement.'
            }[name(form.expression)]);
        }
        if (ts.isArrayLiteralExpression(form)) {
            return LIST_ELEMENTS.has(expectedType) ? listLiteral(form, scope, expectedType) : listExpression(form, scope);
        }
        const byte = bufferItem(form, scope);
        if (byte) return {type: 'number', code: byte};
        const collection = listItem(form, scope) ?? listExpression(form, scope);
        if (collection) return collection;
        if ((expectedType === 'text' && (ts.isStringLiteralLike(form) || ts.isTemplateExpression(form))) ||
            (isDialogConcatenation(form, scope) && (expectedType === 'text' || usesTextBinding(form, scope)))) {
            return {type: 'text', code: textValue(form, scope)};
        }
        if (constantImage(form, scope)) {
            return {type: IMAGE_REFERENCE, code: authoredImageValue(form, expectedType === IMAGE_REFERENCE)};
        }
        if (ts.isBinaryExpression(form)) {
            const operator = name(form.operatorToken);
            if (operator === '|' && ts.isNumericLiteral(form.right) && Number(form.right.text) === 0) {
                return {type: 'number', code: `game_to_int32(${coordinateExpression(form.left, scope)})`};
            }
            if ((operator === '||' && coordinateOperand(form, scope)) ||
                (COORDINATE_ARITHMETIC.has(operator) && readsMotionValue(form, scope))) {
                return {type: 'real', code: coordinateExpression(form, scope)};
            }
            const compare = COUNTDOWN_COMPARISONS.get(operator);
            if (compare === '==' || compare === '!=') {
                const left = unwrapHandler(form.left), right = unwrapHandler(form.right);
                const nullOnLeft = left.kind === ts.SyntaxKind.NullKeyword;
                const candidate = nullOnLeft ? right : right.kind === ts.SyntaxKind.NullKeyword ? left : null;
                if (candidate && ts.isIdentifier(candidate)) {
                    const ref = localSpriteRef(candidate, scope);
                    if (ref) return {type: 'boolean', code: `(${ref}.generation ${compare} 0)`};
                    const actor = sprites.get(candidate.text);
                    if (actor && !callbackSprites.has(candidate.text)) {
                        const code = actor.managed ? `(${actor.slot}.generation ${compare} 0)` : String(compare === '!=');
                        return {type: 'boolean', code};
                    }
                }
                const nodes = [form.left, form.right];
                const refs = nodes.map(node => spriteIdentity(node, scope));
                if (refs.some(Boolean)) {
                    if (candidate) {
                        const ref = nullOnLeft ? refs[1] : refs[0];
                        return {type: 'boolean', code: `((${ref}).generation ${compare} 0)`};
                    }
                    const operands = nodes.map((node, index) => refs[index] ?
                        {type: SPRITE_REFERENCE, code: refs[index]} :
                        {type: SPRITE_REFERENCE, code: values.requireType(node,
                            values.expression(node, scope), SPRITE_REFERENCE)});
                    const code = sequence(nodes, operands, ([left, right]) =>
                        `${compare === '!=' ? '!' : ''}game_same_sprite(${left}, ${right})`);
                    return {type: 'boolean', code};
                }
            }
            const comparison = COUNTDOWN_COMPARISONS.get(form.operatorToken.getText(file));
            if (!comparison) return null;
            const leftTimer = bareCountdown(form.left), rightTimer = bareCountdown(form.right);
            if (!leftTimer && !rightTimer) {
                const args = [form.left, form.right];
                if (!args.some(node => coordinateOperand(node, scope))) return null;
                return {type: 'boolean', code: orderedCoordinates(args, scope,
                    ([left, right]) => `((${left}) ${comparison} (${right}))`)};
            }
            const left = leftTimer ? 'game_info_countdown_ms()' : countdownMilliseconds(form.left, scope);
            const right = rightTimer ? 'game_info_countdown_ms()' : countdownMilliseconds(form.right, scope);
            return {type: 'boolean', code: sequence([form.left, form.right], [
                {type: 'wide', code: left}, {type: 'wide', code: right}
            ], ([a, b]) => `((${a}) ${comparison} (${b}))`)};
        }
        if (ts.isIdentifier(form)) {
            if (scope.get(form.text)?.type === 'player') refuse(form, 'Use the player as a multiplayer API argument.');
            return form.text === contact?.name ? {type: TILE_LOCATION,
                code: `(struct arcade_tile_location){${contact.prefix}_column, ${contact.prefix}_row, true}`} : null;
        }
        if (ts.isPropertyAccessExpression(form)) {
            if (isMathPi(form, scope)) return {type: 'real', code: coordinateExpression(form, scope)};
            if (!form.questionDotToken && hasImageValue(form.expression, scope)) {
                if (['width', 'height'].includes(form.name.text)) {
                    return {type: 'number', code: `${checkedImage(form.expression, scope)}->${form.name.text}`};
                }
                refuse(form, 'Read width, height or pixels from a read-only Arcade image.');
            }
            if (!form.questionDotToken && contact && name(form.expression) === contact.name) {
                if (form.name.text === 'column' || form.name.text === 'row') {
                    return {type: 'number', code: `${contact.prefix}_${form.name.text}`};
                }
                if (!['x', 'y'].includes(form.name.text)) refuse(form, `Use column or row, or x or y to read the ${contact.kind} location.`);
            }
            if (!form.questionDotToken && isLocation(form.expression, scope)) {
                const field = form.name.text;
                if (!['column', 'row', 'x', 'y'].includes(field)) refuse(form, 'Use column or row, or x or y to read an Arcade tile location.');
                const axis = field === 'column' || field === 'row';
                const accessor = axis ? 'game_tile_location_axis' : 'game_tile_location_pixel';
                return {type: axis ? 'real' : 'number', code:
                    `${accessor}(${tileLocation(form.expression, scope)}, ${field === 'column' || field === 'x'}, __FILE__, __LINE__)`};
            }
            const screenProperty = name(form);
            const controllerConnected = /^controller\.player([1-4])\.connected$/.exec(screenProperty);
            if (controllerConnected) return {type: 'boolean', code: `game_player_connected(${controllerConnected[1]})`};
            const playerLifeVisible = /^info\.player([1-4])\.showLife$/.exec(screenProperty);
            if (playerLifeVisible) return {type: 'boolean', code: `game_player_life_visible(${playerLifeVisible[1]})`};
            const playerNumber = /^info\.player([1-4])\.number$/.exec(screenProperty);
            if (playerNumber) return {type: 'number', code: playerNumber[1]};
            const enumMember = numericEnumMember(form, scope);
            if (enumMember !== undefined) return {type: 'number', code: enumMember};
            if (spriteKinds.has(screenProperty)) return {type: 'number', code: String(spriteKinds.get(screenProperty))};
            if (statusKinds.has(screenProperty)) return {type: 'number', code: String(statusKinds.get(screenProperty))};
            if (screenProperty === 'screen.width' || screenProperty === 'screen.height') {
                return {type: 'number', code: `game_screen_dimension(${screenProperty === 'screen.width'})`};
            }
            if (form.name.text === 'length' && !form.questionDotToken && ts.isCallExpression(form.expression)) {
                const producer = name(form.expression.expression);
                if (producer === 'sprites.allOfKind') {
                    const [kind] = call(form.expression, 1);
                    return {type: 'number', code: `game_count_sprites(${integerExpression(kind, scope)})`};
                }
                if (producer === 'tiles.getTilesByType') {
                    const [image] = call(form.expression, 1);
                    return {type: 'number', code: `game_tile_count(${imageReference(image, 32, scope)})`};
                }
            }
            if (form.name.text === 'length' && !form.questionDotToken) {
                const list = bufferOperand(form.expression, scope) ?? listExpression(form.expression, scope);
                if (list) return {type: 'number', code: `game_list_length(${list.code})`};
            }
            const target = spriteMember(form, scope);
            if (target?.member === 'image') {
                const {filename, line} = sourceLocation(form.getStart(file));
                return {type: IMAGE_REFERENCE, code: `game_sprite_image(${target.slot}, ${JSON.stringify(filename)}, ${line})`};
            }
            if (target?.status && ['value', 'max'].includes(target.member)) {
                return {type: 'number', code: `game_status_value(${target.slot}, ${target.member === 'max'})`};
            }
            const edge = EDGES.get(target?.member);
            if (edge) return {type: 'number', code: `game_sprite_edge(${target.slot}, ${edge}, __FILE__, __LINE__)`};
            if (target?.member === 'z') return {type: 'number', code: `game_sprite_z(${target.slot})`};
            if (target?.member === 'lifespan') {
                return {type: 'number', code: `game_sprite_lifespan(${target.slot}, __FILE__, __LINE__)`};
            }
            if (target?.member === 'vx' || target?.member === 'vy') {
                return {type: 'number', code: `game_sprite_velocity(${target.slot}, ${target.member === 'vx'}, __FILE__, __LINE__)`};
            }
            if (target?.member === 'x' || target?.member === 'y') {
                return {type: 'real', code: coordinateExpression(form, scope)};
            }
            if (target && /^[af][xy]$/.test(target.member)) {
                return {type: 'number', code: `game_sprite_motion_rate(${target.slot}, ${target.member.endsWith('x')}, ${target.member.startsWith('f')})`};
            }
            if (target?.member === 'width' || target?.member === 'height') {
                return {type: 'number', code: `game_sprite_size(${target.slot}, ${target.member === 'width'})`};
            }
            return null;
        }
        if (!ts.isCallExpression(form)) return null;
        const api = name(form.expression);
        const member = form.expression;
        if (api.startsWith('sprites.') && scope.has('sprites')) {
            refuse(form, 'Use a supported Arcade Sprite list operation on the local sprites value.');
        }
        if (ts.isPropertyAccessExpression(member) && member.name.text === 'indexOf') {
            const list = listExpression(member.expression, scope);
            if (list) {
                if (member.questionDotToken) refuse(member, 'Search an Arcade list directly.');
                return listIndexOf(form, list, scope);
            }
        }
        if (motionMath(form, scope)) return {type: 'real', code: coordinateExpression(form, scope)};
        const bufferNamespace = BUFFER_CONSTRUCTORS.has(api) && name(member.expression);
        if (bufferNamespace && !functions.has(api) && !scope.has(bufferNamespace) && !sprites.has(bufferNamespace) &&
            !callbackSprites.has(bufferNamespace) && !namespaceBinding(member.expression, scope)) {
            const [length] = call(form, 1);
            return {type: BUFFER_REFERENCE,
                code: `game_create_buffer(${integerExpression(length, scope)}, __FILE__, __LINE__)`};
        }
        if (api === 'image.create' && !functions.has(api) && !scope.has('image') && !sprites.has('image') &&
            !callbackSprites.has('image') && !namespaceBinding(member.expression, scope) && !imageAssets.has('image')) {
            const code = orderedIntegers(call(form, 2), scope, ([width, height]) =>
                `game_create_image(${width}, ${height}, __FILE__, __LINE__)`);
            return {type: IMAGE_REFERENCE, code};
        }
        if (ts.isPropertyAccessExpression(member) && hasImageValue(member.expression, scope)) {
            if (member.questionDotToken) refuse(member, 'Access an Arcade image directly.');
            if (member.name.text === 'clone') {
                call(form, 0);
                const image = values.requireType(member.expression, values.expression(member.expression, scope), IMAGE_REFERENCE);
                return {type: IMAGE_REFERENCE, code: `game_clone_image(${image}, __FILE__, __LINE__)`};
            }
            if (member.name.text === 'blit') {
                const args = call(form, 11);
                const operands = [{type: IMAGE_REFERENCE, code: checkedImage(member.expression, scope)},
                    ...args.map((node, index) => {
                        if (index === 4) return {type: IMAGE_REFERENCE, code: checkedImage(node, scope)};
                        if (index >= 9) return {type: 'boolean', code: booleanCondition(node, scope)};
                        return {type: 'number', code: integerExpression(node, scope)};
                    })];
                const code = sequence([member.expression, ...args], operands, ([dst, x, y, width, height, src, ...rest]) =>
                    `game_image_blit(${[dst, src, x, y, width, height, ...rest].join(', ')}, __FILE__, __LINE__)`);
                return {type: 'boolean', code};
            }
            if (member.name.text !== 'getPixel') refuse(member, 'Use getPixel, blit or clone as an Arcade image expression.');
            const [x, y] = call(form, 2);
            const code = sequence([member.expression, x, y], [
                {type: IMAGE_REFERENCE, code: checkedImage(member.expression, scope)},
                {type: 'number', code: integerExpression(x, scope)},
                {type: 'number', code: integerExpression(y, scope)}
            ], args => `arcade_image_pixel(${args.join(', ')})`);
            return {type: 'number', code};
        }
        const actionAnimation = actionAnimationMember(member, scope);
        if (actionAnimation !== undefined && ['getAction', 'getInterval', 'getImage'].includes(member.name.text)) {
            if (member.questionDotToken) refuse(member, 'Read a named Arcade action animation directly.');
            call(form, 0);
            if (member.name.text === 'getImage') {
                return {type: IMAGE_REFERENCE, code: `game_action_animation_frame(${actionAnimation}, __FILE__, __LINE__)`};
            }
            return {type: 'number', code: `game_action_animation_value(${actionAnimation}, ${member.name.text === 'getInterval'}, __FILE__, __LINE__)`};
        }
        const procedure = functions.get(procedureId(form));
        if (procedure?.resultType) {
            const {nodes, args} = procedureArguments(form, procedure, scope);
            return {type: procedure.resultType, code: invokeProcedure(procedure, nodes, args)};
        }
        const infoValue = INFO_VALUE_CALLS.get(api);
        if (infoValue) {
            call(form, 0);
            const [functionName, field, type] = infoValue;
            return {type, code: functionName + '(ARCADE_INFO_' + field + ')'};
        }
        if (api === 'mp.getPlayerProperty') return {type: 'number', code: String(multiplayerProperty(form, scope))};
        if (api === 'mp.isConnected') {
            const [player] = call(form, 1);
            return {type: 'boolean', code: `game_player_connected(${selectedPlayer(player, scope)})`};
        }
        if (api === 'mp.isButtonPressed') {
            const [player, button] = call(form, 2);
            return {type: 'boolean', code: `game_player_button_pressed(${selectedPlayer(player, scope)}, ARCADE_BUTTON_${multiplayerButton(button).toUpperCase()})`};
        }
        if (api === 'mp.getPlayerState') {
            const [player, state] = call(form, 2);
            return {type: 'number', code: `game_player_${multiplayerState(state)}(${selectedPlayer(player, scope)})`};
        }
        const playerNumber = /^info\.player([1-4])\.id$/.exec(api);
        if (playerNumber) {
            call(form, 0);
            return {type: 'number', code: playerNumber[1]};
        }
        const playerInfo = /^info\.player([1-4])\.(score|life|hasScore|hasLife)$/.exec(api);
        if (playerInfo) {
            call(form, 0);
            const [, player, member] = playerInfo;
            const presence = member.startsWith('has');
            const method = presence ? 'has_' + member.slice(3).toLowerCase() : member;
            return {type: presence ? 'boolean' : 'number', code: `game_player_${method}(${player})`};
        }
        if (api === 'info.highScore') {
            call(form, 0);
            return {type: 'number', code: 'game_info_best_score()'};
        }
        const infoColor = /^info\.(border|background|font)Color$/.exec(api);
        if (infoColor) {
            call(form, 0);
            return {type: 'number', code: 'game_info_get_color(ARCADE_INFO_' + infoColor[1].toUpperCase() + ')'};
        }
        if (api === 'music.tempo') {
            call(form, 0);
            return {type: 'number', code: 'game_music_tempo()'};
        }
        if (api === 'music.beat') {
            const [fraction] = call(form, form.arguments.length ? 1 : 0);
            const key = !fraction || fraction.kind === ts.SyntaxKind.NullKeyword ? 'BeatFraction.Whole' : name(fraction);
            const ratio = key.startsWith('BeatFraction.') && BEAT_FRACTIONS.get(key.slice('BeatFraction.'.length));
            if (!ratio) refuse(fraction, 'Use a named Arcade BeatFraction.');
            return {type: 'number', code: `game_music_beat(${ratio.join(', ')})`};
        }
        if (api === 'music.volume') {
            call(form, 0);
            return {type: 'number', code: 'game_music_volume()'};
        }
        if (api === 'info.countdown') {
            call(form, 0);
            return {type: 'number', code: 'game_info_countdown(ARCADE_EXACT, __FILE__, __LINE__)'};
        }
        const target = spriteMember(form.expression, scope);
        if (target?.member === 'kind') {
            call(form, 0);
            return {type: 'number', code: 'game_sprite_kind(' + target.slot + ')'};
        }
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
            return {type: TILE_LOCATION, code: `game_random_tile(${imageReference(image, 32, scope)})`};
        }
        if (INTEGER_MATH.has(api)) {
            const [helper, arity, diagnostic] = INTEGER_MATH.get(api);
            const nodes = call(form, arity);
            return {type: 'number', code: orderedIntegers(nodes, scope, args =>
                `${helper}(${[...args, ...(diagnostic ? ['__FILE__', '__LINE__'] : [])].join(', ')})`)};
        }
        if (api === 'Math.percentChance') {
            const [percentage] = call(form, 1);
            return {type: 'boolean', code: `game_percent_chance(${coordinateExpression(percentage, scope)})`};
        }
        if (api === 'Math.constrain') {
            return {type: 'number', code: orderedIntegers(call(form, 3), scope,
                args => `arcade_constrain(${args.join(', ')})`)};
        }
        if (api === 'randint' || api === 'Math.randomRange') {
            return {type: 'number', code: orderedIntegers(call(form, 2), scope, args => `game_randint(${args.join(', ')})`)};
        }
        if (api === 'scene.screenWidth' || api === 'scene.screenHeight') {
            call(form, 0);
            return {type: 'number', code: `game_screen_dimension(${api === 'scene.screenWidth'})`};
        }
        if (api === 'scene.backgroundColor') {
            call(form, 0);
            return {type: 'number', code: 'game_background_color()'};
        }
        if (api === 'tiles.tileWidth' || api === 'tiles.tilemapRows' || api === 'tiles.tilemapColumns') {
            requireArcadeTilemaps(form);
            call(form, 0);
            const dimension = api === 'tiles.tileWidth' ? 'game_tilemap_width()' :
                `game_tilemap_dimension(${api === 'tiles.tilemapColumns'})`;
            return {type: 'number', code: dimension};
        }
        if (api === 'tiles.getTileLocation') {
            const emit = args => `game_tile_location(${args.join(', ')})`;
            return {type: TILE_LOCATION, code: coordinateCall(form, scope, emit, emit)};
        }
        if (api === 'tiles.tileAtLocationEquals') {
            const [location, image] = call(form, 2);
            const code = sequence([location, image], [
                {type: TILE_LOCATION, code: tileLocation(location, scope)},
                {type: IMAGE_REFERENCE, code: imageReference(image, 32, scope)}
            ], args => `game_tile_equals(${args.join(', ')})`);
            return {type: 'boolean', code};
        }
        if (api === 'tiles.tileAtLocationIsWall') {
            const [location] = call(form, 1);
            return {type: 'boolean', code: `game_tile_is_wall(${tileLocation(location, scope)})`};
        }
        const rounding = CENTER_ROUNDING.get(api);
        if (rounding) {
            const [coordinate] = call(form, 1);
            if (ts.isCallExpression(coordinate) && name(coordinate.expression) === 'info.countdown') {
                call(coordinate, 0);
                return {type: 'number', code: 'game_info_countdown(' + rounding + ', __FILE__, __LINE__)'};
            }
            const target = spriteMember(coordinate, scope);
            if (target?.member === 'vx' || target?.member === 'vy') {
                return {type: 'number', code:
                    `game_sprite_velocity_rounded(${target.slot}, ${target.member === 'vx'}, ${rounding})`};
            }
            const edge = EDGES.get(target?.member);
            if (edge) return {type: 'number', code: `game_sprite_edge_rounded(${target.slot}, ${edge}, ${rounding})`};
            if (target?.member !== 'x' && target?.member !== 'y') {
                return {type: 'number', code:
                    `game_number_round(${coordinateExpression(coordinate, scope)}, ${rounding}, __FILE__, __LINE__)`};
            }
            return {type: 'number', code:
                `game_sprite_center(${target.slot}, ${target.member === 'x'}, ${rounding})`};
        }
        if (api === 'game.runtime') {
            call(form, 0);
            return {type: 'number', code: 'arcade_checked_number(game_runtime_ms(), __FILE__, __LINE__)'};
        }
        const controllerRead = /^controller\.player([1-4])\.isPressed$/.exec(api);
        if (controllerRead) {
            const [member] = call(form, 1);
            return readControllerButton(Number(controllerRead[1]), controllerButtonMember(member));
        }
        const targetButton = api.endsWith('.isPressed') && buttonTarget(api.slice(0, -'.isPressed'.length));
        if (targetButton) {
            call(form, 0);
            return readControllerButton(targetButton.player, targetButton.button);
        }
        if (target?.member === 'tileKindAt') {
            const [direction, image] = call(form, 2);
            const offset = TILE_OFFSETS.get(name(direction));
            if (!offset) refuse(direction, 'Use an Arcade TileDirection.');
            return {type: 'boolean', code: `game_sprite_tile_kind_at(${target.slot}, ${offset.join(', ')}, ${imageReference(image, 32, scope)})`};
        }
        if (target?.member === 'isHittingTile') {
            const [direction] = call(form, 1);
            const match = /^CollisionDirection\.(Left|Right|Top|Bottom)$/.exec(name(direction));
            if (!match) refuse(direction, 'Use an Arcade CollisionDirection for a tile collision query.');
            return {type: 'boolean', code: `game_is_hitting_tile(${target.slot}, ARCADE_EDGE_${match[1].toUpperCase()})`};
        }
        if (target?.member !== 'overlapsWith') return null;
        const [other] = call(form, 1);
        const slot = namedSprite(other, 'Expected a named Arcade sprite to test for overlap.', false, scope);
        return {type: 'boolean', code: `game_overlaps(${target.slot}, ${slot})`};
    }
    const setSpriteProperty = (operation, scope) => {
        if (!ts.isBinaryExpression(operation)) return null;
        const target = spriteMember(operation.left, scope);
        if (!target) return null;
        const operator = operation.operatorToken.kind;
        if (target.status && ['value', 'max'].includes(target.member)) {
            if (!ASSIGN_MODE.has(operator)) refuse(operation, 'Assign or increment a status bar value with =, += or -=.');
            return `game_write_status(${target.slot}, ${target.member === 'max'}, ${integerExpression(operation.right, scope)}, ${ASSIGN_MODE.get(operator)});`;
        }
        if (target.member === 'lifespan') {
            if (operator !== ts.SyntaxKind.EqualsToken) refuse(operation, 'Assign an integer Arcade sprite lifespan with =.');
            return `game_set_lifespan(${target.slot}, ${integerExpression(operation.right, scope)});`;
        }
        if (target.member === 'z' && operator === ts.SyntaxKind.EqualsToken) {
            return `game_z(${target.slot}, ${integerExpression(operation.right, scope)});`;
        }
        if (target.member === 'vx' || target.member === 'vy') {
            if (contact?.kind === 'wall') refuse(operation, 'Change sprite velocity outside the synchronous wall callback.');
            if (!ASSIGN_MODE.has(operator)) refuse(operation, 'Use =, += or -= to change this Arcade sprite velocity.');
            if (operator === ts.SyntaxKind.EqualsToken && !coordinateOperand(operation.right, scope)) {
                return `game_set_velocity_axis(${target.slot}, ${target.member === 'vx'}, ${integerExpression(operation.right, scope)});`;
            }
            return writeCoordinate(target, operation, scope);
        }
        if (/^[af][xy]$/.test(target.member)) {
            if (contact) refuse(operation, `Change sprite acceleration or friction outside the synchronous ${contact.kind} callback.`);
            if (operator !== ts.SyntaxKind.EqualsToken) refuse(operation, 'Assign an integer Arcade sprite acceleration or friction with =.');
            return `game_set_motion_rate(${target.slot}, ${target.member.endsWith('x')}, ${target.member.startsWith('f')}, ${integerExpression(operation.right, scope)});`;
        }
        const edge = EDGES.get(target.member);
        if (target.member !== 'x' && target.member !== 'y' && !edge) return null;
        if (contact?.kind === 'wall') refuse(operation, 'Move sprites outside the synchronous wall callback.');
        if (operator !== ts.SyntaxKind.EqualsToken && operator !== ts.SyntaxKind.PlusEqualsToken &&
            operator !== ts.SyntaxKind.MinusEqualsToken) {
            refuse(operation, 'Use =, += or -= to change this Arcade sprite coordinate.');
        }
        if (coordinateOperand(operation.right, scope)) return writeCoordinate(target, operation, scope);
        const amount = integerExpression(operation.right, scope);
        const horizontal = ['x', 'left', 'right'].includes(target.member);
        if (operator === ts.SyntaxKind.EqualsToken) {
            return edge ? `game_set_edge(${target.slot}, ${edge}, ${amount});` :
                `game_set_axis(${target.slot}, ${horizontal}, ${amount});`;
        }
        const step = operator === ts.SyntaxKind.MinusEqualsToken ? `-(int64_t)(${amount})` : amount;
        return `game_move(${target.slot}, ${horizontal ? `${step}, 0` : `0, ${step}`});`;
    };
    const writeCoordinate = (target, operation, scope) =>
        `game_write_coordinate(${target.slot}, ARCADE_COORD_${target.member.toUpperCase()}, ${coordinateExpression(operation.right, scope)}, ${ASSIGN_MODE.get(operation.operatorToken.kind)});`;
    const projectTilemap = (form, fresh) => {
        if (!ts.isNoSubstitutionTemplateLiteral(form.template)) refuse(form, 'Expected a literal Arcade project tilemap name.');
        const key = form.template.text.trim();
        const lookup = assetLookup(form);
        if (lookup.unavailableTilemap(key)) refuse(form, `Arcade tilemap “${key}” has a nonfinite scale in its saved factory.`);
        const entry = lookup.tilemap(key);
        if (!entry) refuse(form, `Unknown Arcade project tilemap “${key}”.`);
        return lowerProjectTilemap(entry, form, mapDefinitions.length, lookup, refuse, fresh);
    };
    const createTilemap = (form, fresh = false) => {
        const limit = arcadeTilemaps ? maxWorldMaps : 8;
        if (mapDefinitions.length === limit) refuse(form, `This probe supports up to ${arcadeTilemaps ? limit : 'eight'} tilemap instances.`);
        const map = isProjectMap(form) ? projectTilemap(form, fresh) :
            lowerArcadeTilemap(ts, form, mapDefinitions.length, {name, call, refuse, literalImage});
        mapDefinitions.push(map);
        return map;
    };
    function requireArcadeTilemaps (form) {
        if (!arcadeTilemaps) refuse(form, 'Declare the pinned Tilemaps v1.12.0 dependency in pxt.json.');
    }

    const isWorldmap = form => form && ts.isCallExpression(form) &&
        ['tiles.createMap', 'tiles.createSmallMap'].includes(name(form.expression));
    const createWorldmap = (form, fresh) => {
        requireArcadeTilemaps(form);
        if (!isWorldmap(form)) refuse(form, 'Expected a declared tiles.WorldMap or an inline tiles.createMap or tiles.createSmallMap.');
        const [map] = call(form, 1);
        if (!ts.isIdentifier(map)) return createTilemap(map, fresh);
        const reference = tilemaps.get(map.text);
        if (!reference) refuse(map, 'Expected a declared Arcade tilemap.');
        return reference;
    };
    const initializeWorldmapList = (node, symbol) => {
        if (!node || !ts.isArrayLiteralExpression(node) || node.elements.length > maxWorldMaps) {
            refuse(node || file, `Use a WorldMap array literal with at most ${maxWorldMaps} entries.`);
        }
        if (!node.elements.length) return '';
        const entries = node.elements.map(element => {
            const map = ts.isIdentifier(element) ? worldmaps.get(element.text) : createWorldmap(element, false);
            if (!map) refuse(element, 'Expected a declared tiles.WorldMap as an array entry.');
            map.used = true;
            return `&${map.symbol}`;
        });
        const table = `arcade_worldmap_initial_${worldmapInitializers.length}`;
        worldmapInitializers.push(`static struct arcade_tilemap *const ${table}[] = {${entries.join(', ')}};`);
        return `game_init_worldmap_list(&${symbol}, ${table}, ${entries.length}, __FILE__, __LINE__);`;
    };
    const assignWorldmapList = operation => {
        if (!ts.isBinaryExpression(operation) || !ts.isIdentifier(operation.left)) return null;
        const binding = worldmapLists.get(operation.left.text);
        if (!binding) return null;
        if (!binding.mutable || operation.operatorToken.kind !== ts.SyntaxKind.EqualsToken) {
            refuse(operation, 'Initialize a mutable WorldMap array with = and a map list.');
        }
        if (ts.isArrayLiteralExpression(operation.right) && !operation.right.elements.length) {
            refuse(operation.right, 'Use an empty WorldMap array only in its declaration.');
        }
        return initializeWorldmapList(operation.right, binding.symbol);
    };
    const activateTilemap = reference => {
        reference.used = true;
        const {symbol, imageCount} = reference;
        return reference.fresh ?
            `game_set_fresh_tilemap(&${symbol}, ${symbol}_cells_initial, ${symbol}_walls_initial, ${imageCount});` :
            `game_set_tilemap(&${symbol});`;
    };

    function controllerButtonMember (node) {
        const match = /^ControllerButton\.([A-Za-z]+)$/.exec(name(node));
        const button = match && CONTROLLER_BUTTONS.get(match[1]);
        if (!button) refuse(node, 'Use an admitted Arcade ControllerButton member.');
        return button;
    }

    function readControllerButton (player, button) {
        if (button === 'any_button') return {type: 'boolean', code: 'game_any_button_pressed()'};
        const member = 'ARCADE_BUTTON_' + button.toUpperCase();
        return {type: 'boolean', code: player === 1 ? `game_button_pressed(${member})` :
            `game_player_button_pressed(${player}, ${member})`};
    }

    const effectKinds = new Map([
        ['none', 'NONE'], ['spray', 'SPRAY'], ['trail', 'TRAIL'], ['fountain', 'FOUNTAIN'],
        ['fire', 'FIRE'], ['warmRadial', 'WARM_RADIAL'], ['coolRadial', 'COOL_RADIAL'],
        ['halo', 'HALO'], ['ashes', 'ASHES'], ['disintegrate', 'DISINTEGRATE'], ['rings', 'RINGS'],
        ['confetti', 'CONFETTI'], ['hearts', 'HEARTS'], ['smiles', 'SMILES'], ['blizzard', 'BLIZZARD'],
        ['starField', 'STARS'], ['bubbles', 'BUBBLES'], ['clouds', 'CLOUDS']
    ]);
    const screenEffects = new Set(['none', 'confetti', 'hearts', 'smiles', 'blizzard', 'starField', 'bubbles', 'clouds']);
    const finishEffect = effect => {
        if (!effect || effect.kind === ts.SyntaxKind.NullKeyword) return 'ARCADE_EFFECT_NONE';
        const key = /^effects\.([a-zA-Z]+)$/.exec(name(effect))?.[1];
        if (key === 'melt') return 'ARCADE_EFFECT_MELT';
        if (key === 'dissolve') return 'ARCADE_EFFECT_DISSOLVE';
        if (key === 'slash') return 'ARCADE_EFFECT_SLASH';
        if (key === 'splatter') return 'ARCADE_EFFECT_SPLATTER';
        if (!screenEffects.has(key)) refuse(effect, 'Use an admitted MakeCode ending screen effect.');
        return 'ARCADE_EFFECT_' + effectKinds.get(key);
    };
    const particleActions = new Map([['particles.clearAll', 'CLEAR'], ['particles.disableAll', 'DISABLE'],
        ['particles.enableAll', 'ENABLE']]);
    const effectKind = node => {
        const match = /^effects\.([a-zA-Z]+)$/.exec(name(node));
        const kind = match && effectKinds.get(match[1]);
        if (!kind) refuse(node, 'Use an admitted MakeCode particle effect.');
        return 'ARCADE_EFFECT_' + kind;
    };
    const screenEffect = (form, api, scope) => {
        const match = /^effects\.([a-zA-Z]+)\.(startScreenEffect|endScreenEffect)$/.exec(api);
        if (!match) return null;
        const [, effect, method] = match;
        if (!screenEffects.has(effect)) refuse(form, 'Use an admitted MakeCode screen particle effect.');
        const kind = 'ARCADE_EFFECT_' + effectKinds.get(effect);
        if (method === 'endScreenEffect') {
            call(form, 0);
            return `game_end_screen_effect(${kind});`;
        }
        const [duration, rate] = call(form, Math.min(2, form.arguments.length));
        return orderedIntegers([duration, rate], scope,
            args => `game_start_effect(${kind}, 0, ${args.join(', ')}, true)`, [0, 0]) + ';';
    };
    function wallMotionSlot (slot, operation, velocity = false) {
        if (contact?.kind !== 'wall') return slot;
        if (slot === contact.spriteSlot || (!velocity && tileWaits)) {
            refuse(operation, velocity ? 'Change sprite velocity outside the synchronous wall callback.' :
                'Move sprites outside the synchronous wall callback.');
        }
        // Aliases and nested wall callbacks may reach an active collision sprite.
        return `game_require_other_wall_sprite(${slot}, __FILE__, __LINE__)`;
    }

    const canCreateInCallback = initializer => !inSpriteCallback || inDeferredOverlap ||
        (contact?.kind === 'tile overlap' && name(initializer.expression) === 'sprites.create');
    const timedDestroy = (slot, kind, duration, scope) => orderedIntegers([duration], scope,
        args => `game_destroy_effect(${slot}, ${effectKind(kind)}, ${args[0]})`, [0]) + ';';
    const statusFlags = new Map([
        ['SmoothTransition', 'SMOOTH'], ['LabelAtEnd', 'LABEL_AT_END'], ['ConstrainAssignedValue', 'CLAMP'],
        ['InvertFillDirection', 'INVERT'], ['HideTargetPreview', 'HIDE_PREVIEW'], ['NoAutoDestroy', 'KEEP'],
        ['IgnoreValueEvents', 'IGNORE_EVENTS']
    ].map(([flag, native]) => ['StatusBarFlag.' + flag, 'ARCADE_STATUS_' + native]));
    const statusMethods = new Map([
        ['setBarBorder', 'game_status_border'], ['setBarSize', 'game_status_size'], ['setOffsetPadding', 'game_status_padding']
    ]);
    const statusCall = (form, target, scope) => {
        const slot = target.slot;
        const method = target.member;
        const native = statusMethods.get(method);
        if (native) return orderedIntegers(call(form, 2), scope, args => `${native}(${slot}, ${args.join(', ')})`) + ';';
        if (method === 'setColor') {
            const [fill, background, drain] = call(form, Math.max(2, Math.min(3, form.arguments.length)));
            return orderedIntegers([fill, background, drain], scope,
                ([a, b, d]) => `game_status_colors(${slot}, ${a}, ${b}, ${Boolean(drain)}, ${d})`, [0, 0, 0]) + ';';
        }
        if (method === 'setLabel') {
            const [label, ink] = call(form, Math.max(1, Math.min(2, form.arguments.length)));
            if (!ts.isStringLiteralLike(label) || !/^[ -~]{0,20}$/.test(label.text)) {
                refuse(label, 'Use an ASCII status bar label of up to 20 characters.');
            }
            const text = JSON.stringify(label.text).replaceAll('?', String.raw`\?`);
            return `game_status_label(${slot}, ${text}, ${ink ? integerExpression(ink, scope) : 0});`;
        }
        if (method === 'attachToSprite') {
            const [actor, padding, offset] = call(form, Math.max(1, Math.min(3, form.arguments.length)));
            const attached = actor.kind === ts.SyntaxKind.NullKeyword ? -1 :
                namedSprite(actor, 'Attach a status bar to a named Arcade sprite or null.', true, scope);
            return orderedIntegers([padding, offset], scope,
                ([p, o]) => `game_attach_status(${slot}, ${attached}, ${Boolean(padding)}, ${p}, ${o})`, [0, 0]) + ';';
        }
        if (method === 'positionDirection') {
            const [direction] = call(form, 1);
            const match = /^CollisionDirection\.(Left|Right|Top|Bottom)$/.exec(name(direction));
            if (!match) refuse(direction, 'Use an Arcade CollisionDirection for a status bar.');
            return `game_status_direction(${slot}, ARCADE_EDGE_${match[1].toUpperCase()});`;
        }
        if (method === 'setStatusBarFlag') {
            const [flag, enabled] = call(form, 2);
            const constant = statusFlags.get(name(flag));
            if (!constant) refuse(flag, 'Use an admitted StatusBarFlag.');
            const value = values.requireType(enabled, values.expression(enabled, scope), 'boolean');
            return `game_status_flag(${slot}, ${constant}, ${value});`;
        }
        return null;
    };
    function lifecycleRegistration (form, scope) {
        if (inSpriteCallback) refuse(form, 'Register sprite lifecycle callbacks outside sprite callbacks.');
        const [kind, callback] = call(form, 2);
        if (!syncCallback(callback, 1)) refuse(callback, 'Expected a synchronous lifecycle callback with one sprite parameter.');
        const parameter = name(callback.parameters[0].name);
        const capturesLocal = node => ts.isIdentifier(node) && node.text !== parameter &&
            !(ts.isPropertyAccessExpression(node.parent) && node.parent.name === node) &&
            scope.has(node.text) && scope.get(node.text) !== globals.get(node.text);
        if (containsOperation(callback.body, capturesLocal)) {
            refuse(callback, 'Use global state or the sprite parameter in a lifecycle callback.');
        }
        let event = spriteEvents.find(entry => entry.form === form);
        if (!event) {
            if (spriteEvents.length === 16) refuse(form, 'Use up to 16 Arcade lifecycle registrations.');
            event = {form, callback, symbol: 'arcade_sprite_event_' + spriteEvents.length};
            spriteEvents.push(event);
        }
        const created = name(form.expression) === 'sprites.onCreated';
        return `game_register_sprite_event(${spriteKind(kind, scope)}, ${created}, ${event.symbol});`;
    }


    function timeoutCall (form, scope) {
        const [callback, delay] = call(form, 2);
        if (!syncCallback(callback)) refuse(callback, 'Use a parameterless Arcade timeout callback block.');
        const captures = new Map();
        containsOperation(callback.body, node => {
            if (!isIntervalIdentifier(node)) return false;
            const value = scope.get(node.text);
            if (callbackSprites.has(node.text) || contact?.name === node.text) {
                refuse(node, 'Pass the Arcade event sprite through a Sprite parameter before scheduling a timeout.');
            }
            if (!value || value === globals.get(node.text) || captures.has(node.text)) return false;
            // A stable Sprite parameter can be copied into the worker without
            // changing PXT's lexical binding behavior. Mutable bindings need a
            // shared activation and must not silently use a stale copy.
            const parameter = value.spriteParameter;
            if (!parameter || containsOperation(parameter.parent.body, operation => {
                if (values.isUpdate(operation)) return ts.isIdentifier(operation.operand) && operation.operand.text === node.text;
                return ts.isBinaryExpression(operation) && ts.isIdentifier(operation.left) && operation.left.text === node.text &&
                    operation.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
                    operation.operatorToken.kind <= ts.SyntaxKind.LastAssignment;
            })) refuse(node, 'Capture an unchanged Arcade Sprite parameter in a timeout.');
            captures.set(node.text, value);
            return false;
        });
        let entry = timerCallbacks.get(form);
        if (!entry) {
            entry = {callback, method: 'timeout', captures: [...captures.keys()], symbol: 'arcade_timer_' + timerCallbacks.size};
            timerCallbacks.set(form, entry);
        }
        const duration = coordinateExpression(delay, scope);
        return `${entry.symbol}_schedule(${[duration, ...entry.captures.map(key => captures.get(key).symbol)].join(', ')});`;
    }

    function timerCall (form, scope, api) {
        if (api === 'setTimeout' && !scope.has('setTimeout') && !functions.has(procedureId(form))) return timeoutCall(form, scope);
        const method = /^timer\.(after|background|debounce|throttle)$/.exec(api)?.[1];
        if (!method) return null;
        if (projectDependencies?.Timers !== ARCADE_TIMERS_SPEC || scope.has('timer')) {
            refuse(form, 'Declare the pinned Arcade Timers v1.1.0 package to call timer methods.');
        }
        const keyed = method === 'debounce' || method === 'throttle';
        const args = call(form, keyed ? 3 : method === 'background' ? 1 : 2);
        const callback = args.at(-1);
        if (!syncCallback(callback)) refuse(callback, 'Use a parameterless Arcade timer callback block.');
        const delay = method === 'background' ? '0' : integerExpression(args.at(-2), scope);
        let state = null;
        if (keyed) {
            const key = args[0];
            if (!ts.isStringLiteralLike(key)) refuse(key, 'Use a literal Arcade debounce or throttle key.');
            const keys = method === 'debounce' ? debounceKeys : throttleKeys;
            if (!keys.has(key.text)) keys.set(key.text, 'arcade_' + method + '_key_' + keys.size);
            state = keys.get(key.text);
        }
        let entry = timerCallbacks.get(form);
        if (!entry) {
            entry = {callback, method, symbol: 'arcade_timer_' + timerCallbacks.size};
            timerCallbacks.set(form, entry);
        }
        return `${entry.symbol}_schedule(${delay}, ${state ? '&' + state : 'NULL'});`;
    }

    const imageWriters = new Map([
        ['fill', ['game_fill_image', 1]],
        ['setPixel', ['game_set_image_pixel', 3]],
        ['fillRect', ['game_fill_image_rect', 5]],
        ['replace', ['game_replace_image_color', 2]],
        ['flipX', ['game_flip_image', 0, true]],
        ['flipY', ['game_flip_image', 0, false]],
        ['drawRect', ['game_draw_image_rect', 5]],
        ['drawImage', ['game_draw_image', 3, true]],
        ['drawTransparentImage', ['game_draw_image', 3, false]]
    ]);
    const visualCall = (form, scope) => {
        const updateList = listMethod(form, scope);
        if (updateList) return updateList;
        const member = form.expression;
        if (ts.isPropertyAccessExpression(member) && hasImageValue(member.expression, scope)) {
            if (['getRows', 'setRows'].includes(member.name.text)) {
                if (member.questionDotToken) refuse(member, 'Access an Arcade image directly.');
                const [column, buffer] = call(form, 2);
                const image = member.expression;
                const read = member.name.text === 'getRows';
                const operands = [
                    {type: IMAGE_REFERENCE, code: checkedImage(image, scope)},
                    {type: 'number', code: integerExpression(column, scope)},
                    {type: BUFFER_REFERENCE, code: values.requireType(buffer, values.expression(buffer, scope), BUFFER_REFERENCE)}
                ];
                return sequence([image, column, buffer], operands, args =>
                    `game_image_${read ? 'get' : 'set'}_rows(${args.join(', ')}, __FILE__, __LINE__)`) + ';';
            }
            const writer = imageWriters.get(member.name.text);
            if (!writer) return `(void)(${arcadeExpression(form, scope).code});`;
            if (member.questionDotToken) refuse(member, 'Update an Arcade image directly.');
            const image = member.expression;
            if (!usesMutableImageAssets && constantImage(image, scope)) refuse(image, 'Clone the read-only Arcade image before changing its pixels.');
            const [method, arity, ...options] = writer;
            const args = call(form, arity);
            const art = values.requireType(image, values.expression(image, scope), IMAGE_REFERENCE);
            const operands = [{type: IMAGE_REFERENCE, code: art},
                ...args.map((node, index) => method === 'game_draw_image' && index === 0 ?
                    {type: IMAGE_REFERENCE, code: checkedImage(node, scope)} :
                    {type: 'number', code: integerExpression(node, scope)})];
            return sequence([image, ...args], operands, ordered =>
                `${method}(${[...ordered, ...options].join(', ')}, __FILE__, __LINE__)`) + ';';
        }
        const api = name(form.expression);
        if ((api === 'game.onPaint' || api === 'game.onShade') && !scope.has('game') && !functions.has(api)) {
            const [callback] = call(form, 1);
            if (form.parent.parent !== file || !syncCallback(callback)) {
                refuse(form, 'Register a parameterless Arcade paint callback at the top level.');
            }
            if (renderCallbacks.length === 16) refuse(form, 'Use at most 16 Arcade paint callbacks.');
            const symbol = 'arcade_render_' + renderCallbacks.length;
            renderCallbacks.push({symbol, callback});
            return `game_register_render_callback(${symbol}, ${api === 'game.onShade'});`;
        }
        if (/^screen\.(?:fill|fillRect|print|clearScreen|printString)$/.test(api) && !scope.has('screen') && !functions.has(api)) {
            refuse(form, 'Draw with screen.fill, screen.fillRect or screen.print inside game.onPaint or game.onShade.');
        }
        if (api === 'helpers.imageFillPolygon4' && !scope.has('helpers') && !functions.has(api)) {
            const nodes = call(form, 10);
            const [image, ...coordinates] = nodes;
            if (!usesMutableImageAssets && constantImage(image, scope)) refuse(image, 'Clone the read-only Arcade image before changing its pixels.');
            const operands = [{type: IMAGE_REFERENCE, code: checkedImage(image, scope)},
                ...coordinates.map(node => ({type: 'number', code: coordinateOperand(node, scope) ?
                    `game_to_int32(${coordinateExpression(node, scope)})` : integerExpression(node, scope)}))];
            return sequence(nodes, operands, ([target, ...points]) =>
                `game_fill_image_polygon4(${target}, (int32_t[8]){${points.slice(0, -1).join(', ')}}, ${points.at(-1)}, __FILE__, __LINE__)`) + ';';
        }
        if (frameRegistrations.has(form)) return registerFrameCallback(form, scope);
        if (isBackgroundRegistration(api)) return registerBackground(form, scope);
        const timer = timerCall(form, scope, api);
        if (timer) return timer;
        if (api === 'sprites.onCreated' || api === 'sprites.onDestroyed') return lifecycleRegistration(form, scope);
        const effect = screenEffect(form, api, scope);
        if (effect) return effect;
        if (particleActions.has(api)) {
            call(form, 0);
            return `game_particle_control(ARCADE_PARTICLES_${particleActions.get(api)});`;
        }
        if (api === 'effects.clearParticles') {
            const [actor] = call(form, 1);
            const slot = namedSprite(actor, 'Clear effects from a named Arcade sprite.', true, scope);
            return `game_clear_sprite_effects(${slot});`;
        }
        if (api === 'music.setTempo' || api === 'music.changeTempoBy') {
            const [bpm] = call(form, 1);
            return `game_set_music_tempo(${integerExpression(bpm, scope)}, ${api === 'music.changeTempoBy'});`;
        }
        if (api === 'music.setVolume') {
            const [ink] = call(form, 1);
            return `game_set_music_volume(${integerExpression(ink, scope)});`;
        }
        if (api === 'music.stopAllSounds') {
            call(form, 0);
            return 'game_stop_music();';
        }
        const played = music.emit(form);
        if (played) return played;
        if (api === 'game.gameOverPlayerWin' || api === 'mp.gameOverPlayerWin') {
            const [player] = call(form, 1);
            const number = api === 'mp.gameOverPlayerWin' ? selectedPlayer(player, scope) :
                ts.isNumericLiteral(player) ? integer(player, 1, 4) : integerExpression(player, scope);
            return `game_finish_player(${number}); goto arcade_script_end;`;
        }
        if (api === 'game.gameOver' || api === 'game.over') {
            const legacy = api === 'game.over';
            const [win, effect] = call(form, legacy ? Math.min(form.arguments.length, 2) : 1);
            const outcome = win ? booleanCondition(win, scope) : 'false';
            return (legacy ? `game_finish_legacy(${outcome}, ${finishEffect(effect)});` : `game_finish(${outcome});`) +
                ' goto arcade_script_end;';
        }
        if (api === 'game.setGameOverPlayable' || api === 'game.setGameOverSound') {
            const legacy = api === 'game.setGameOverSound';
            const [win, item, loop] = call(form, legacy ? 2 : 3);
            const [score, volume] = music.finishScore(form, item, loop && loop.kind !== ts.SyntaxKind.FalseKeyword, legacy);
            const flags = [win, loop].map(argument => ({
                type: 'boolean', code: argument ? booleanCondition(argument, scope) : 'false'
            }));
            return sequence([win, loop], flags, ([outcome, looping]) =>
                'game_set_finish_score(' + [outcome, score, volume, looping].join(', ') + ');');
        }
        if (api === 'game.setGameOverEffect') {
            const [win, effect] = call(form, 2);
            return `game_set_finish_effect(${booleanCondition(win, scope)}, ${finishEffect(effect)});`;
        }
        if (api === 'game.setGameOverScoringType') {
            const [type] = call(form, 1);
            const modes = new Map([['game.ScoringType.HighScore', 'HIGH'], ['game.ScoringType.LowScore', 'LOW'],
                ['game.ScoringType.None', 'NONE']]);
            const mode = modes.get(name(type));
            if (!mode) refuse(type, 'Use a MakeCode game-over scoring mode.');
            return `game_set_finish_scoring(ARCADE_SCORE_${mode});`;
        }
        if (api === 'game.setGameOverMessage') {
            const [win, message] = call(form, 2);
            const condition = booleanCondition(win, scope);
            const text = dialogArgument(message, scope, 'message', false, 120);
            if (!text.setup) return `game_set_finish_message(${condition}, ${text.code});`;
            return `{ const bool dialog_win = ${condition}; ${text.setup} game_set_finish_message(dialog_win, ${text.code}); }`;
        }
        if (api === 'game.setDialogTextColor') {
            const [ink] = call(form, 1);
            return `game_set_dialog_text_color(${integerExpression(ink, scope)});`;
        }
        if (api === 'game.setDialogFrame' || api === 'game.setDialogCursor') {
            const [image] = call(form, 1);
            const frame = api === 'game.setDialogFrame';
            const rows = literalImage(image, frame ? 36 : 24, frame ? 36 : 24);
            if (frame && (rows[0].length !== rows.length || rows.length % 3)) {
                refuse(image, 'Use a square dialog frame with a width divisible by three.');
            }
            return `game_set_dialog_art(${frame}, ${imageRowsReference(rows)});`;
        }
        if (api === 'scene.place' && !scope.has('scene') && !functions.has(api)) {
            const [location, sprite] = call(form, 2);
            const binding = ts.isIdentifier(location) && scope.get(location.text);
            if (!binding || binding.type !== LEGACY_TILE_LOCATION) {
                refuse(location, 'Place a sprite on a tile from a color-coded tile selection loop.');
            }
            const slot = sprite.kind === ts.SyntaxKind.NullKeyword ? -1 :
                namedSprite(sprite, 'Expected a sprite or null for a color-coded tile placement.', true, scope);
            return `game_place_on_legacy_tile(${wallMotionSlot(slot, form)}, ${binding.symbol}, __FILE__, __LINE__);`;
        }
        if (['scene.setTileMap', 'scene.setTile', 'scene.placeOnRandomTile'].includes(api) &&
                !scope.has('scene') && !functions.has(api)) {
            if (!usesColorCodedTilemap) refuse(form, 'Enable the bundled color-coded-tilemap dependency for legacy tile operations.');
            if (contact?.kind === 'wall') {
                refuse(form, 'Place sprites and edit color-coded tiles outside suspending tile contact paths.');
            }
            const args = call(form, form.arguments.length);
            if (api === 'scene.setTileMap') {
                const [image, scale] = args;
                if (!image || args.length > 2) refuse(form, 'Use scene.setTileMap(image, optional TileScale).');
                const sizes = {'TileScale.Four': 4, 'TileScale.Eight': 8, 'TileScale.Sixteen': 16, 'TileScale.ThirtyTwo': 32};
                const size = scale ? sizes[name(scale)] : 16;
                if (!size) refuse(scale, 'Use TileScale.Four, Eight, Sixteen or ThirtyTwo.');
                const art = image.kind === ts.SyntaxKind.NullKeyword ? 'NULL' : checkedImage(image, scope, 256);
                return `game_set_legacy_tilemap(${art}, ${size}, __FILE__, __LINE__);`;
            }
            if (api === 'scene.setTile') {
                const [index, image, wall] = args;
                if (!image || args.length > 3) refuse(form, 'Use scene.setTile(color, image, optional wall flag).');
                const operands = [
                    {type: 'number', code: integerExpression(index, scope)},
                    {type: IMAGE_REFERENCE, code: checkedImage(image, scope)},
                    {type: 'boolean', code: wall ? booleanCondition(wall, scope) : 'false'}
                ];
                return sequence([index, image, wall], operands,
                    ordered => `game_define_legacy_tile(${ordered.join(', ')})`) + ';';
            }
            const [sprite, index] = call(form, 2);
            const slot = sprite.kind === ts.SyntaxKind.NullKeyword ? -1 :
                namedSprite(sprite, 'Expected a sprite or null for a color-coded tile placement.', true, scope);
            return sequence([sprite, index], [{type: 'number', code: slot},
                {type: 'number', code: integerExpression(index, scope)}],
                ordered => `game_place_on_legacy_color(${ordered.join(', ')})`) + ';';
        }
        if (api === 'tiles.setCurrentTilemap' || api === 'tiles.setTilemap') {
            if (contact?.kind === 'wall') refuse(form, 'Switch the tilemap outside the synchronous wall callback.');
            const [map] = call(form, 1);
            if (map.kind === ts.SyntaxKind.NullKeyword) {
                if (contact) refuse(map, 'Clear the tilemap outside a tile-overlap callback.');
                return 'game_set_tilemap(0);';
            }
            const reference = ts.isIdentifier(map) ? tilemaps.get(map.text) : createTilemap(map, true);
            if (!reference) refuse(map, 'Expected a declared Arcade tilemap.');
            return activateTilemap(reference);
        }
        if (api === 'tiles.loadMap') {
            requireArcadeTilemaps(form);
            if (contact?.kind === 'wall') refuse(form, 'Switch the tilemap outside the synchronous wall callback.');
            const [map] = call(form, 1);
            const cleanup = `game_destroy_sprites(${coverSpriteKind});`;
            if (map.kind === ts.SyntaxKind.NullKeyword) refuse(map, 'Unloading a Tilemaps world can retain its rendered layer and is outside this profile.');
            if (ts.isElementAccessExpression(map) && ts.isIdentifier(map.expression) && worldmapLists.has(map.expression.text)) {
                if (map.questionDotToken) refuse(map, 'Use a plain index into an initialized WorldMap array.');
                const {symbol} = worldmapLists.get(map.expression.text);
                return `{ struct arcade_tilemap *next_map = game_worldmap_at(&${symbol}, ${integerExpression(map.argumentExpression, scope)}, __FILE__, __LINE__); ${cleanup} game_set_tilemap(next_map); }`;
            }
            const reference = ts.isIdentifier(map) ? worldmaps.get(map.text) : createWorldmap(map, true);
            if (!reference) refuse(map, 'Expected a declared tiles.WorldMap.');
            return cleanup + ' ' + activateTilemap(reference);
        }
        if (api === 'tiles.destroySpritesOfKind') {
            requireArcadeTilemaps(form);
            if (contact?.kind === 'tile overlap') refuse(form, 'Destroy sprites outside the synchronous tile overlap callback.');
            const [kind] = call(form, 1);
            return `game_destroy_sprites(${integerExpression(kind, scope)});`;
        }
        if (api === 'tiles.placeOnRandomTile') {
            const [sprite, image] = call(form, 2);
            const slot = wallMotionSlot(sprite.kind === ts.SyntaxKind.NullKeyword ? -1 :
                namedSprite(sprite, 'Expected a named Arcade sprite or null to place on a tile.', true, scope), form);
            return `game_place_on_random_tile(${slot}, ${imageReference(image, 32, scope)});`;
        }
        if (api === 'tiles.placeOnTile') {
            const [sprite, location] = call(form, 2);
            const slot = wallMotionSlot(sprite.kind === ts.SyntaxKind.NullKeyword ? -1 :
                namedSprite(sprite, 'Expected a named Arcade sprite or null to place on a tile.', true, scope), form);
            return `game_place_on_tile(${slot}, ${tileLocation(location, scope)});`;
        }
        if (api === 'tiles.setTileAt' || api === 'tiles.setWallAt') {
            if (contact?.kind === 'wall') refuse(form, 'Edit tiles outside the synchronous wall callback.');
            const [location, value] = call(form, 2);
            const cell = tileLocation(location, scope);
            if (api === 'tiles.setTileAt') return sequence([location, value], [
                {type: TILE_LOCATION, code: cell}, {type: IMAGE_REFERENCE, code: imageReference(value, 32, scope)}
            ], args => `game_set_tile(${args.join(', ')})`) + ';';
            const on = values.requireType(value, values.expression(value, scope), 'boolean');
            return sequence([location, value], [{type: TILE_LOCATION, code: cell}, {type: 'boolean', code: on}],
                ([target, state]) => `game_set_wall(${target}, ${state})`) + ';';
        }
        const actionAnimation = actionAnimationMember(member, scope);
        if (actionAnimation !== undefined && ['addAnimationFrame', 'setInterval'].includes(member.name.text)) {
            if (member.questionDotToken) refuse(member, 'Update a named Arcade action animation directly.');
            const [argument] = call(form, 1);
            if (member.name.text === 'setInterval') {
                return `game_set_action_interval(${actionAnimation}, ${integerExpression(argument, scope)}, __FILE__, __LINE__);`;
            }
            return `game_add_action_frame(${actionAnimation}, ${imageReference(argument, MAX_ANIMATION_FRAME, scope)}, __FILE__, __LINE__);`;
        }
        if (api === 'animation.attachAnimation') {
            const [sprite, animation] = call(form, 2);
            const id = actionAnimationBinding(animation, scope);
            if (id === undefined) refuse(animation, 'Attach a named Arcade action animation.');
            return `game_attach_action_animation(${spriteArgument(sprite, scope)}, ${id}, __FILE__, __LINE__);`;
        }
        if (api === 'animation.setAction') {
            const [sprite, action] = call(form, 2);
            return sequence([sprite, action], [
                {type: SPRITE_REFERENCE, code: spriteArgument(sprite, scope)},
                {type: 'number', code: integerExpression(action, scope)}
            ], args => `game_set_sprite_action(${args.join(', ')}, __FILE__, __LINE__)`) + ';';
        }
        if (api === 'animation.runImageAnimation') {
            if (form.arguments.length < 2 || form.arguments.length > 4) {
                refuse(form, 'Expected a sprite, animation frames, and optional interval and loop settings.');
            }
            const [sprite, frames, interval, loop] = call(form, form.arguments.length);
            const ref = managedSpriteRef(sprite, scope);
            const slot = ref ?? namedSprite(sprite, 'Expected a named Arcade sprite to animate.', false, scope);
            const repeat = loop ? values.requireType(loop, values.expression(loop, scope), 'boolean') : 'false';
            // A literal frame table keeps the existing static animation route.
            const collection = ts.isArrayLiteralExpression(unwrapHandler(frames)) ? null : listExpression(frames, scope);
            if (collection?.type === IMAGE_LIST) {
                return sequence([sprite, frames, interval, loop], [
                    {type: SPRITE_REFERENCE, code: ref ?? `game_capture_sprite(${slot})`}, collection,
                    {type: 'number', code: interval ? integerExpression(interval, scope) : 500},
                    {type: 'boolean', code: repeat}
                ], args => `game_start_list_image_animation(${args.join(', ')}, __FILE__, __LINE__)`) + ';';
            }
            const {symbol, count} = animationReference(frames);
            const period = interval ? integer(interval, 0, 60000) || 500 : 500;
            const args = [slot, symbol, count, period, repeat];
            return ref ? `game_start_ref_image_animation(${[...args, '__FILE__', '__LINE__'].join(', ')});` :
                `game_start_image_animation(${args.join(', ')});`;
        }
        if (api === 'animation.runMovementAnimation') {
            if (form.arguments.length < 3 || form.arguments.length > 4) {
                refuse(form, 'Expected a sprite, movement path, duration and optional loop setting.');
            }
            const [sprite, path, duration, loop] = call(form, form.arguments.length);
            const ref = managedSpriteRef(sprite, scope);
            const slot = ref ?? namedSprite(sprite, 'Expected a named Arcade sprite to animate.', false, scope);
            const nodes = lowerMovementPath(path, ts, {name, call, refuse});
            const symbol = `arcade_movement_${movementPaths.length}`;
            movementPaths.push(`static const struct arcade_path_node ${symbol}[] = {\n    ${nodes.join(',\n    ')}\n};`);
            const repeat = loop ? values.requireType(loop, values.expression(loop, scope), 'boolean') : 'false';
            return sequence([duration, loop], [
                {type: 'real', code: coordinateExpression(duration, scope)}, {type: 'boolean', code: repeat}
            ], ([period, looping]) => {
                const args = [slot, symbol, nodes.length, period, looping];
                return ref ? `game_start_ref_movement_animation(${[...args, '__FILE__', '__LINE__'].join(', ')})` :
                    `game_start_movement_animation(${args.join(', ')})`;
            }) + ';';
        }
        if (api === 'animation.stopAnimation') {
            const [type, sprite] = call(form, 2);
            const kinds = new Map([
                ['animation.AnimationTypes.ImageAnimation', ['image']],
                ['animation.AnimationTypes.MovementAnimation', ['movement']],
                ['animation.AnimationTypes.All', ['image', 'movement']]
            ]).get(name(type));
            if (!kinds) refuse(type, 'Use ImageAnimation, MovementAnimation or All to stop an Arcade animation.');
            const ref = sprite.kind === ts.SyntaxKind.NullKeyword ? '(struct arcade_sprite_ref){0}' : managedSpriteRef(sprite, scope);
            const slot = ref ?? namedSprite(sprite, 'Expected a named Arcade sprite to stop animating.', false, scope);
            return kinds.map(kind => {
                if (!ref) return `game_stop_${kind}_animation(${slot});`;
                const source = kind === 'image' ? ', __FILE__, __LINE__' : '';
                return `game_stop_ref_${kind}_animation(${ref}${source});`;
            }).join(' ');
        }
        if (api === 'mp.setPlayerSprite') {
            if (contact) refuse(form, 'Bind multiplayer sprites outside synchronous tile and wall callbacks.');
            const [player, sprite] = call(form, 2);
            const id = selectedPlayer(player, scope);
            if (isSpriteInitializer(sprite)) {
                if (inSpriteCallback && !inDeferredOverlap) refuse(sprite, 'Create Arcade sprites outside synchronous contact callbacks.');
                const ref = 'arcade_player_binding_' + spriteLocalCount++;
                return body([`struct arcade_sprite_ref ${ref};`, createSprite(sprite, {managed: true, slot: ref}, scope),
                    `game_mp_bind_sprite(${id}, ${ref});`]);
            }
            const ref = managedSpriteRef(sprite, scope) ??
                `game_capture_sprite(${namedSprite(sprite, 'Bind a named Arcade sprite to a player.', false, scope)})`;
            return `game_mp_bind_sprite(${id}, ${ref});`;
        }
        if (api === 'mp.moveWithButtons') {
            if (contact) refuse(form, 'Change multiplayer movement outside synchronous tile and wall callbacks.');
            const [player, x, y] = call(form, Math.max(1, Math.min(3, form.arguments.length)));
            const id = selectedPlayer(player, scope);
            return orderedIntegers([x, y], scope, args => `game_mp_move_with_buttons(${id}, ${args.join(', ')})`, [100, 100]) + ';';
        }
        if (api === 'mp.setPlayerState' || api === 'mp.changePlayerStateBy') {
            const [player, state, value] = call(form, 3);
            return `game_set_player_${multiplayerState(state)}(${selectedPlayer(player, scope)}, ${integerExpression(value, scope)}, ${api === 'mp.changePlayerStateBy'});`;
        }
        if (api === 'mp.setPlayerIndicatorsVisible') {
            const [visible] = call(form, 1);
            if (visible.kind !== ts.SyntaxKind.FalseKeyword) refuse(visible, 'The Linux Arcade runner supports hidden multiplayer indicators.');
            return '(void)0;';
        }
        const controllerMove = /^controller(?:\.player([1-4]))?\.moveSprite$/.exec(api);
        if (controllerMove) {
            if (contact?.kind === 'wall') refuse(form, 'Change sprite velocity outside the synchronous wall callback.');
            if (form.arguments.length < 1 || form.arguments.length > 3) {
                refuse(form, 'Expected a sprite and optional horizontal and vertical speeds.');
            }
            const [sprite, x, y] = call(form, form.arguments.length);
            const slot = sprite.kind === ts.SyntaxKind.NullKeyword ? -1 :
                namedSprite(sprite, 'Expected a named Arcade sprite for controller movement.', true, scope);
            const player = Number(controllerMove[1] || 1);
            const prefix = player === 1 ? 'game_control_sprite(' : `game_control_player_sprite(${player}, `;
            return orderedIntegers([x, y], scope, args => `${prefix}${slot}, ${args.join(', ')})`, [100, 100]) + ';';
        }
        const stopController = /^controller\.player([1-4])\.stopControllingSprite$/.exec(api);
        if (stopController) {
            if (contact) refuse(form, `Change sprite control outside the synchronous ${contact.kind} callback.`);
            const [sprite] = call(form, 1);
            const slot = sprite.kind === ts.SyntaxKind.NullKeyword ? -1 :
                namedSprite(sprite, 'Expected a named Arcade sprite or null for controller movement.', true, scope);
            const player = Number(stopController[1]);
            return player === 1 ? `game_stop_control(${slot});` : `game_stop_player_control(${player}, ${slot});`;
        }
        if (api === 'sprites.destroyAllSpritesOfKind') {
            if (contact?.kind === 'tile overlap') refuse(form, 'Destroy sprites outside the synchronous tile overlap callback.');
            const [kind, animation, duration] = call(form, Math.max(1, Math.min(3, form.arguments.length)));
            if (animation) return orderedIntegers([kind, duration], scope,
                ([group, time]) => `game_destroy_sprites_effect(${group}, ${effectKind(animation)}, ${time})`, [0, 0]) + ';';
            return `game_destroy_sprites(${integerExpression(kind, scope)});`;
        }
        const playerInfo = /^info\.player([1-4])\.(\w+)$/.exec(api);
        const infoWrite = INFO_VALUE_WRITES.get(playerInfo ? 'info.' + playerInfo[2] : api);
        if (infoWrite) {
            const [amount] = call(form, 1);
            const [field, relative] = infoWrite;
            const value = !relative && bareCountdown(amount) ? 'game_info_countdown(ARCADE_TRUNC, __FILE__, __LINE__)' :
                integerExpression(amount, scope);
            if (playerInfo) return `game_set_player_${field.toLowerCase()}(${playerInfo[1]}, ${value}, ${relative});`;
            return 'game_info_set(ARCADE_INFO_' + field + ', ' + value + ', ' + relative + ');';
        }
        const infoShow = /^info\.show(Score|Life|Countdown)$/.exec(api);
        if (infoShow) {
            const [visible] = call(form, 1);
            const value = values.requireType(visible, values.expression(visible, scope), 'boolean');
            return 'game_info_show(ARCADE_INFO_' + infoShow[1].toUpperCase() + ', ' + value + ');';
        }
        const infoColor = /^info\.set(Border|Background|Font)Color$/.exec(api);
        if (infoColor) {
            const [ink] = call(form, 1);
            return 'game_info_color(ARCADE_INFO_' + infoColor[1].toUpperCase() + ', ' + integerExpression(ink, scope) + ');';
        }
        if (api === 'info.setLifeImage') {
            const [image] = call(form, 1);
            return 'game_info_heart(' + imageReference(image, 8, scope) + ');';
        }
        if (api === 'info.startCountdown' || api === 'info.changeCountdownBy') {
            const [seconds] = call(form, 1);
            return 'game_info_timer(' + countdownMilliseconds(seconds, scope) + ', ' + (api === 'info.changeCountdownBy') + ');';
        }
        if (api === 'info.stopCountdown') {
            call(form, 0);
            return 'game_info_stop_timer();';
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
            return values.emptyImage(image, scope) ? 'game_backdrop(0, 0, 0);' :
                imageCall(image, 'game_backdrop', undefined, [], scope);
        }
        if (api === 'scene.centerCameraAt') {
            return coordinateCall(form, scope, args => `game_camera_at(${args.join(', ')})`,
                args => `game_camera_precise(${args.join(', ')})`) + ';';
        }
        if (api === 'scene.cameraShake') {
            if (form.arguments.length > 2) refuse(form, 'Expected optional Arcade camera shake amplitude and duration.');
            const [amplitude, duration] = call(form, form.arguments.length);
            return orderedIntegers([amplitude, duration], scope,
                args => `game_camera_shake(${args.join(', ')})`, [4, 500]) + ';';
        }
        if (api === 'scene.cameraFollowSprite') {
            const [sprite] = call(form, 1);
            const slot = sprite.kind === ts.SyntaxKind.NullKeyword ? -1 :
                namedSprite(sprite, 'Expected a named Arcade sprite or null for camera follow.', true, scope);
            return `game_camera_follow(${slot});`;
        }
        if (api === 'scene.addBackgroundLayer') refuse(form, 'Register parallax background layers at startup.');
        const target = spriteMember(form.expression, scope);
        if (target && TEXT_SPRITE_METHODS.has(target.member)) return textSpriteCall(form, target, scope);
        if (target?.status) {
            const statusOperation = statusCall(form, target, scope);
            if (statusOperation) return statusOperation;
        }
        if (target?.member === 'follow' || target?.member === 'unfollow') {
            if (target.member === 'unfollow') {
                call(form, 0);
                return `game_follow_sprite(${target.slot}, -1, 0, 0);`;
            }
            const [actor, speed, turn] = call(form, Math.max(1, Math.min(3, form.arguments.length)));
            const slot = actor.kind === ts.SyntaxKind.NullKeyword ? -1 :
                namedSprite(actor, 'Expected a named Arcade sprite or null to follow.', true, scope);
            const operands = [speed, turn];
            const defaults = [100, 400];
            const follow = args => `game_follow_sprite(${target.slot}, ${slot}, ${args.join(', ')})`;
            const update = operands.some(node => node && coordinateOperand(node, scope)) ?
                sequence(operands, operands.map((node, index) => ({
                    type: 'real', code: node ? coordinateExpression(node, scope) : String(defaults[index])
                })), follow) : orderedIntegers(operands, scope, follow, defaults);
            return update + ';';
        }
        if (target?.member === 'sayText') return speechCall(form, target, scope);
        if (target?.member === 'say') return legacySpeechCall(form, target, scope);
        if (target?.member === 'setKind') {
            const [kind] = call(form, 1);
            return 'game_set_sprite_kind(' + target.slot + ', ' + integerExpression(kind, scope) + ');';
        }
        if (isSpriteInitializer(form)) {
            if (!canCreateInCallback(form)) refuse(form, 'This sprite creation is outside the callback subset.');
            return createSprite(form, null, scope);
        }
        if (api === 'sprites.destroy') {
            const [sprite, kind, duration] = call(form, Math.max(1, Math.min(3, form.arguments.length)));
            if (sprite.kind === ts.SyntaxKind.NullKeyword) {
                if (kind) effectKind(kind);
                return '(void)0;';
            }
            const slot = namedSprite(sprite, 'Destroy a named Arcade sprite.', true, scope);
            if (kind) return timedDestroy(slot, kind, duration, scope);
            const ref = managedSpriteRef(sprite, scope);
            return ref ? `game_destroy_ref(${ref}, true, __FILE__, __LINE__);` : `game_destroy(${slot});`;
        }
        if (target?.member === 'setVelocity') {
            const slot = wallMotionSlot(target.slot, form, true);
            return coordinateCall(form, scope, args => `game_set_velocity(${slot}, ${args.join(', ')})`,
                args => `game_velocity_precise(${slot}, ${args.join(', ')})`) + ';';
        }
        if (target?.member === 'setPosition') {
            const slot = wallMotionSlot(target.slot, form);
            return coordinateCall(form, scope, args => `game_position(${slot}, ${args.join(', ')})`,
                args => `game_position_precise(${slot}, ${args.join(', ')})`) + ';';
        }
        if (target?.member === 'setImage') {
            const [image] = call(form, 1);
            return values.emptyImage(image, scope) ? `(void)(${target.slot});` :
                imageCall(image, 'game_image', target.slot, [], scope);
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
        if (target?.member === 'startEffect') {
            const [kind, duration] = call(form, Math.max(1, Math.min(2, form.arguments.length)));
            return orderedIntegers([duration], scope,
                args => `game_start_effect(${effectKind(kind)}, ${target.slot}, ${args[0]}, 0, false)`, [0]) + ';';
        }
        if (target?.member === 'destroy') {
            const [kind, duration] = call(form, Math.min(2, form.arguments.length));
            if (kind) return timedDestroy(target.slot, kind, duration, scope);
            return target.local || !target.key ? `game_destroy(${target.slot});` : destroySprite(target.key, false);
        }
        return null;
    };
    function declareNamespaceState (member, declaration, namespace, packedImage = false) {
        const exported = Boolean(member.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword));
        if (!privateNamespaceState.has(declaration)) privateNamespaceState.set(declaration, new Map());
        const privateMembers = privateNamespaceState.get(declaration);
        const symbol = 'arcade_namespace_value_' + (namespaceStates.length + handlerSlots.length);
        const item = member.declarationList.declarations[0];
        let value;
        if (item.type && ts.isFunctionTypeNode(item.type)) {
            const type = values.handlerType(item.type);
            if (member.declarationList.declarations.length !== 1 || !ts.isIdentifier(item.name) ||
                !(member.declarationList.flags & ts.NodeFlags.Let) || item.exclamationToken || item.initializer ||
                member.modifiers?.some(modifier => modifier.kind !== ts.SyntaxKind.ExportKeyword)) {
                refuse(item, 'Declare one Arcade namespace handler with let and assign it separately.');
            }
            value = {name: item.name.text, symbol, type, mutable: true};
        } else value = values.stateDeclaration(member, globals, symbol, packedImage);
        const qualified = namespace + '.' + value.name;
        if (privateMembers.has(value.name) || namespacePrivate.get(declaration)?.has(value.name) ||
            publicNamespaceState.get(qualified)?.declaration === declaration ||
            (exported && (reserved.has(qualified) || functions.has(qualified)))) {
            refuse(member, 'Declare a unique Arcade namespace value.');
        }
        if (exported) {
            value.declaration = declaration;
            publicNamespaceState.set(qualified, value);
            reserved.add(qualified);
        } else privateMembers.set(value.name, value);
        if (value.type === IMAGE_REFERENCE) namespaceImageRoots.push(symbol);
        if (LIST_ELEMENTS.has(value.type)) namespaceListRoots.push(symbol);
        if (values.handlerArity(value.type)) handlerSlots.push(value);
        else namespaceStates.push(value.type === IMAGE_REFERENCE || LIST_ELEMENTS.has(value.type) ? `static ${values.cType(value.type)} ${symbol};` :
            `static struct arcade_scalar_state ${symbol};`);
        if (value.initializer) {
            start.push(located(member, value.initializer));
            if (value.inertInitializer) inertNamespaceStores++;
        }
    }

    const flowNext = 1;
    const flowReturn = 2;
    const flowBreak = 4;
    const flowContinue = 8;
    let nextSwitch = 0;
    const guardedEnumSwitches = new WeakSet();

    function statementListFlow (body) {
        let flow = flowNext;
        for (const statement of body) {
            if (!(flow & flowNext)) break;
            flow = (flow & ~flowNext) | statementFlow(statement);
        }
        return flow;
    }

    function statementFlow (statement) {
        if (ts.isReturnStatement(statement)) return flowReturn;
        if (ts.isBreakStatement(statement)) return flowBreak;
        if (ts.isContinueStatement(statement)) return flowContinue;
        if (ts.isBlock(statement)) return statementListFlow(statement.statements);
        if (ts.isIfStatement(statement)) {
            return statementFlow(statement.thenStatement) |
                (statement.elseStatement ? statementFlow(statement.elseStatement) : flowNext);
        }
        if (ts.isSwitchStatement(statement)) {
            let suffix = flowNext;
            let entries = 0;
            let hasDefault = false;
            for (const clause of [...statement.caseBlock.clauses].reverse()) {
                const flow = statementListFlow(clause.statements);
                suffix = (flow & ~flowNext) | (flow & flowNext ? suffix : 0);
                entries |= suffix;
                hasDefault ||= ts.isDefaultClause(clause);
            }
            if ((!hasDefault && !guardedEnumSwitches.has(statement)) || entries & flowBreak) entries |= flowNext;
            return entries & ~flowBreak;
        }
        return flowNext;
    }

    function alwaysReturns (statement) {
        return statementFlow(statement) === flowReturn;
    }
    function guardExhaustiveResultSwitch (procedure) {
        const {definition, namespace} = procedure;
        const [statement] = definition.body.statements;
        if (procedure.resultType !== 'number' || definition.body.statements.length !== 1 ||
            !ts.isSwitchStatement(statement)) return;
        const selector = unwrapHandler(statement.expression);
        if (!ts.isIdentifier(selector)) return;
        const parameter = definition.parameters.find(item => ts.isIdentifier(item.name) && item.name.text === selector.text);
        const annotation = parameter?.type && name(parameter.type);
        if (!annotation) return;
        const localEnum = namespace && namespace + '.' + annotation;
        const key = numericEnums.has(localEnum) ? localEnum : annotation;
        if (!numericEnums.has(key)) return;
        const members = new Set([...enumValues].filter(([member]) => member.startsWith(key + '.'))
            .map(([, value]) => value));
        if (!members.size) return;
        for (const clause of statement.caseBlock.clauses) {
            if (!ts.isCaseClause(clause)) return;
            members.delete(numericEnumMember(unwrapHandler(clause.expression), globals));
        }
        if (!members.size) guardedEnumSwitches.add(statement);
    }

    function declareProcedure (statement, namespace = null) {
        const procedure = procedureDeclarations.get(statement);
        const id = procedure?.id;
        if (!procedure || statement.asteriskToken || statement.typeParameters ||
            statement.modifiers?.some(modifier => !namespace || modifier.kind !== ts.SyntaxKind.ExportKeyword) ||
            reserved.has(id) || globals.has(id)) {
            refuse(statement, 'Declare a unique synchronous Arcade procedure.');
        }
        if (statement.type && statement.type.kind !== ts.SyntaxKind.VoidKeyword && !procedure.resultType) {
            refuse(statement.type, 'Use a void, number, boolean, string, Image, TileMapData or typed list Arcade procedure result.');
        }
        if (procedure.unsupportedResult) refuse(procedure.unsupportedResult, 'Return compatible numbers, booleans, strings, images, tilemap data or typed lists from this Arcade procedure.');
        if (procedure.resultType) {
            checkResultEffects(statement, procedure);
            if (!alwaysReturns(statement.body)) guardExhaustiveResultSwitch(procedure);
            if (!alwaysReturns(statement.body)) refuse(statement, 'Return a result on every Arcade procedure path.');
        }
        reserved.add(id);
    }
    const loopStep = 'arcade_loop_step(arcade_loop_budget, arcade_loop_budget == &arcade_startup_loop_budget, __FILE__, __LINE__);';

    const namespaces = new Set();
    for (const statement of file.statements) {
        if (ts.isEmptyStatement(statement)) continue;
        if (ts.isEnumDeclaration(statement)) {
            declareEnum(statement);
            continue;
        }
        if (ts.isFunctionDeclaration(statement)) {
            declareProcedure(statement);
            continue;
        }
        if (ts.isModuleDeclaration(statement)) {
            const dotted = dottedImageGallery(statement);
            if (dotted && !statement.modifiers) {
                for (const member of dotted.declarations) declareImage(member, dotted.name);
                continue;
            }
            if (statement.modifiers || !ts.isIdentifier(statement.name) || !statement.body ||
                !ts.isModuleBlock(statement.body)) refuse(statement, 'Declare an Arcade namespace with a body.');
            const namespace = statement.name.text;
            if (namespace === 'SpriteKind' || namespace === 'StatusBarKind') {
                declareSpriteKinds(statement, namespace === 'StatusBarKind');
                continue;
            }
            if (!namespaces.has(namespace)) {
                if (reserved.has(namespace) || globals.has(namespace)) refuse(statement, 'Declare an Arcade namespace with a unique name.');
                reserved.add(namespace);
                namespaces.add(namespace);
            }
            for (const member of statement.body.statements) {
                if (ts.isInterfaceDeclaration(member)) continue;
                if (ts.isFunctionDeclaration(member)) declareProcedure(member, namespace);
                else if (ts.isEnumDeclaration(member)) declareEnum(member, namespace);
                else if (ts.isVariableStatement(member)) {
                    const [item] = member.declarationList.declarations;
                    const privatePackedImage = !member.modifiers?.length &&
                        Boolean(member.declarationList.flags & ts.NodeFlags.Const) &&
                        (!item.type || name(item.type) === 'Image') && isPackedImage(item.initializer);
                    if (isStaticImageDeclaration(member) && !privatePackedImage) {
                        declareImage(member, namespace);
                    } else declareNamespaceState(member, statement, namespace, privatePackedImage);
                }
                else refuse(member, 'Use procedures, exported numeric enums or exported const images in an Arcade namespace.');
            }
            continue;
        }
        if (ts.isVariableStatement(statement)) {
            if (statement.declarationList.declarations.length !== 1) {
                refuse(statement, 'Declare each top-level Arcade value in its own statement.');
            }
            const [declaration] = statement.declarationList.declarations;
            const initializer = declaration.initializer;
            const prompt = initializer && promptCall(initializer);
            if (prompt) {
                const value = values.declaration(statement, globals, promptInitializer(prompt));
                startupScript(statement, value);
                continue;
            }
            if (declaration.type && ts.isArrayTypeNode(declaration.type) &&
                name(declaration.type.elementType) === 'tiles.WorldMap') {
                requireArcadeTilemaps(declaration);
                const flags = statement.declarationList.flags;
                const id = declaration.name;
                if (statement.modifiers || statement.declarationList.declarations.length !== 1 || !ts.isIdentifier(id) ||
                    !(flags & (ts.NodeFlags.Const | ts.NodeFlags.Let)) || reserved.has(id.text) || globals.has(id.text)) {
                    refuse(statement, 'Declare one uniquely named top-level tiles.WorldMap[] binding with let or const.');
                }
                if (!initializer) refuse(declaration, 'Initialize the WorldMap array with a literal.');
                const symbol = `arcade_worldmap_list_${worldmapLists.size}`;
                worldmapLists.set(id.text, {symbol, mutable: Boolean(flags & ts.NodeFlags.Let)});
                reserved.add(id.text);
                // Keep empty initializers at their source position as well.
                start.push(located(statement, `${symbol} = (struct arcade_worldmap_list){0}; ${initializeWorldmapList(initializer, symbol)}`));
                continue;
            }
            if (isPlayerSelector(initializer)) {
                declarePlayer(statement, globals);
                continue;
            }
            if (isActionAnimation(initializer)) {
                const id = declaration.name;
                if (statement.modifiers || statement.declarationList.declarations.length !== 1 || !ts.isIdentifier(id) ||
                    !(statement.declarationList.flags & (ts.NodeFlags.Let | ts.NodeFlags.Const)) ||
                    (declaration.type && name(declaration.type) !== 'animation.Animation') ||
                    reserved.has(id.text) || functions.has(id.text) || globals.has(id.text)) {
                    refuse(statement, 'Declare one uniquely named top-level Arcade action animation.');
                }
                if (actionAnimations.size === MAX_ACTION_ANIMATIONS) refuse(statement, `Declare up to ${MAX_ACTION_ANIMATIONS} Arcade action animations.`);
                const index = actionAnimations.size;
                actionAnimations.set(id.text, index);
                reserved.add(id.text);
                const create = orderedIntegers(call(initializer, 2), globals,
                    args => `game_create_action_animation(${index}, ${args.join(', ')});`);
                start.push(located(statement, create));
                continue;
            }
            if (isStaticImageDeclaration(statement)) {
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
            const initializesWorldmap = isWorldmap(initializer);
            if (initializesWorldmap || isProjectMap(initializer) ||
                (initializer && ts.isCallExpression(initializer) && name(initializer.expression) === 'tiles.createTilemap')) {
                if (statement.modifiers || !(statement.declarationList.flags & ts.NodeFlags.Const) ||
                    statement.declarationList.declarations.length !== 1 || !ts.isIdentifier(declaration.name) ||
                    (declaration.type && name(declaration.type) !== (initializesWorldmap ? 'tiles.WorldMap' : 'tiles.TileMapData')) ||
                    reserved.has(declaration.name.text) || globals.has(declaration.name.text)) {
                    refuse(statement, 'Declare each named tilemap in its own const statement.');
                }
                const mapName = declaration.name.text;
                if (initializesWorldmap) worldmaps.set(mapName, createWorldmap(initializer, false));
                else tilemaps.set(mapName, createTilemap(initializer));
                reserved.add(mapName);
                continue;
            }
            const playerLookup = isPlayerSpriteLookup(initializer);
            const initializesSprite = playerLookup || isSpriteInitializer(initializer);
            const type = declaration.type && name(declaration.type);
            const nullSprite = ['Sprite', 'StatusBarSprite', 'TextSprite'].includes(type) && (!initializer || initializer.kind === ts.SyntaxKind.NullKeyword);
            if (!initializesSprite && !nullSprite) {
                const value = values.declaration(statement, globals);
                start.push(located(statement, `${value.symbol} = ${value.initializer};`));
                continue;
            }
            const flags = statement.declarationList.flags;
            const mutable = Boolean(flags & ts.NodeFlags.Let);
            if (statement.modifiers || (!mutable && (!(flags & ts.NodeFlags.Const) || nullSprite)) ||
                statement.declarationList.declarations.length !== 1 || !ts.isIdentifier(declaration.name) ||
                (type && !['Sprite', 'StatusBarSprite', 'TextSprite'].includes(type))) refuse(statement, 'Declare one named sprite with let or const.');
            const sprite = declaration.name.text;
            if (reserved.has(sprite) || globals.has(sprite)) refuse(declaration, 'Declare a unique sprite name.');
            reserved.add(sprite);
            const managed = playerLookup || managedSpriteNames.has(sprite) || (nullSprite && !startupSpriteWrites.has(sprite));
            if (nullSprite && !managed) pendingSprites.add(sprite);
            else declareSprite(statement, sprite, nullSprite ? null : initializer, mutable, managed);
            continue;
        }
        if (usesStartupControl(statement)) {
            const canMove = afterTileRegistration(statement);
            if (containsOperation(statement, node => startupWait(node) || startupProcedure(node) ||
                (canMove && isExplicitMove(node)))) {
                startupScript(statement);
            } else start.push(...statements({statements: [statement]}, new Map(globals)));
            continue;
        }
        const form = expression(statement);
        if (promptAssignment(form) || promptCall(form) || speechPromptProcedure(form)) {
            startupScript(statement);
            continue;
        }
        const update = listAssignment(form, globals) ?? assignWorldmapList(form) ?? assignHandler(form, globals) ?? values.assignNamespace(form, globals) ?? values.update(form, globals);
        if (update) {
            start.push(located(statement, update));
            continue;
        }
        const visibility = playerVisibility(form, globals);
        if (visibility) {
            start.push(located(statement, visibility));
            continue;
        }
        const property = setSpriteProperty(form, globals);
        if (property) {
            startupMove(statement, form, property);
            continue;
        }
        if (ts.isBinaryExpression(form) && ts.isIdentifier(form.left)) {
            const key = form.left.text;
            if (pendingSprites.has(key)) {
                if (form.operatorToken.kind !== ts.SyntaxKind.EqualsToken) {
                    refuse(form, 'Initialize the named Arcade sprite with an assignment.');
                }
                declareSprite(statement, key, form.right, true, false);
                pendingSprites.delete(key);
                continue;
            }
            if (sprites.has(key)) {
                start.push(located(statement, rebindSprite(form, sprites.get(key), globals)));
                continue;
            }
            if (globals.has(key)) {
                start.push(located(statement, values.assignment(form, globals)));
                continue;
            }
        }
        if (!ts.isCallExpression(form)) refuse(form, 'Expected an Arcade call or a supported sprite assignment.');
        const api = name(form.expression);
        const preparesSong = music.preparesBackgroundSong(form);
        const handler = invokeHandler(form, globals);
        if (handler) {
            start.push(located(statement, handler));
        } else if (startupProcedure(form) || blocksOnMusic(form)) {
            startupScript(statement);
        } else if (preparesSong || isPauseUntil(form) || suspends(form)) {
            const resume = 'arcade_resume_start_' + startupWaits.length;
            const begin = preparesSong ? `game_after_frame_then(${resume});` :
                isPauseUntil(form) ? startupConditionWait(form, resume, globals) : suspensionCall(form, resume, globals);
            start.push(located(statement, begin));
            startupWaits.push({resume, next: start.length, beginScore: preparesSong ? located(statement, music.emit(form)) : null});
        } else if (isBackgroundRegistration(api)) {
            start.push(located(statement, registerBackground(form, globals)));
        } else if (api === 'mp.onButtonEvent' || api === 'mp.onControllerEvent') {
            const controllerEvent = api === 'mp.onControllerEvent';
            const [first, second, third] = call(form, controllerEvent ? 2 : 3);
            const handler = controllerEvent ? second : third;
            let event;
            if (controllerEvent) {
                event = /^ControllerEvent\.(Connected|Disconnected)$/.exec(name(first))?.[1]?.toLowerCase();
                if (!event) refuse(first, 'Use a Connected or Disconnected multiplayer controller event.');
            } else {
                const type = name(second);
                if (!['ControllerButtonEvent.Pressed', 'ControllerButtonEvent.Released'].includes(type)) {
                    refuse(second, 'Use a Pressed or Released multiplayer button event.');
                }
                event = multiplayerButton(first) + (type.endsWith('.Released') ? '_released' : '');
            }
            const arity = handler.parameters?.length ?? -1;
            if (arity > 1 || !syncCallback(handler, arity) ||
                handler.parameters.some(param => !ts.isIdentifier(param.name) || param.initializer ||
                    param.dotDotDotToken || param.questionToken || (param.type && name(param.type) !== 'mp.Player'))) {
                refuse(handler, 'Use a synchronous multiplayer callback with an optional player parameter.');
            }
            const parameter = handler.parameters[0]?.name;
            const ready = registerDispatch(statement);
            for (let player = 1; player <= 4; player++) {
                const registration = !controllerEvent && player === 1 ? event : `player${player}_${event}`;
                if (handlers.has(registration)) refuse(form, 'Register one callback per local player and controller event.');
                handlers.set(registration, {block: handler.body, ready, player, parameter});
            }
        } else if (api === 'sprites.onOverlap') {
            if (overlaps.length === 16) refuse(form, 'Use up to 16 sprite overlap registrations.');
            const [a, b, callback] = call(form, 3);
            const kinds = [spriteKind(a), spriteKind(b)];
            if (!syncCallback(callback, 2)) {
                refuse(callback, 'Expected a synchronous overlap callback with two named sprite parameters.');
            }
            const symbol = 'arcade_overlap_' + overlaps.length;
            const registration = located(statement, 'game_register_overlap(' + [...kinds, symbol].join(', ') + ');');
            if (startupMaySuspend) start.push(registration);
            overlaps.push({callback, symbol, registration});
        } else if (api === 'sprites.onCreated' || api === 'sprites.onDestroyed') {
            start.push(located(statement, lifecycleRegistration(form, globals)));
        } else if (api === 'statusbars.onZero' || api === 'statusbars.onStatusReached') {
            if (statusEvents.length === 32) refuse(form, 'Use up to 32 status bar event registrations.');
            const zero = api === 'statusbars.onZero';
            const args = call(form, zero ? 2 : 5);
            const callback = args.at(-1);
            if (!syncCallback(callback, 1)) refuse(callback, 'Use a synchronous status bar callback with one parameter.');
            const symbol = 'arcade_status_event_' + statusEvents.length;
            statusEvents.push({callback, symbol});
            let comparison = 'ZERO', percentage = false, threshold = 0;
            if (!zero) {
                const match = /^statusbars\.StatusComparison\.(EQ|NEQ|LT|LTE|GT|GTE)$/.exec(name(args[1]));
                if (!match) refuse(args[1], 'Use a statusbars.StatusComparison member.');
                comparison = match[1];
                const type = name(args[2]);
                if (!['statusbars.ComparisonType.Percentage', 'statusbars.ComparisonType.Fixed'].includes(type)) {
                    refuse(args[2], 'Use Percentage or Fixed status bar comparison.');
                }
                percentage = type.endsWith('.Percentage');
                threshold = integerExpression(args[3], globals);
            }
            const kind = integerExpression(args[0], globals);
            start.push(located(statement, `game_register_status(${kind}, ARCADE_STATUS_${comparison}, ${percentage}, ${threshold}, ${symbol});`));
        } else if (/^info\.(?:player[1-4]\.)?on(?:Score|LifeZero)$/.test(api) ||
                api === 'info.onCountdownEnd') {
            const player = /^info\.player([1-4])\./.exec(api)?.[1];
            const scoreEvent = api.endsWith('.onScore');
            const args = call(form, scoreEvent ? 2 : 1);
            const callback = args.at(-1);
            if (!syncCallback(callback)) refuse(callback, 'Expected a synchronous, parameterless Arcade HUD callback.');
            const symbol = 'arcade_info_event_' + infoEvents.length;
            infoEvents.push({callback, symbol});
            const prefix = player ? `game_player_on_score(${player}, ` : 'game_info_on_score(';
            const registration = scoreEvent ? prefix + integerExpression(args[0], globals) :
                player ? `game_player_on_life_zero(${player}` : 'game_info_on_end(' + (api === 'info.onCountdownEnd');
            start.push(located(statement, registration + ', ' + symbol + ');'));
        } else if (api === 'scene.onHitTile') {
            if (!usesColorCodedTilemap) refuse(form, 'Enable the bundled color-coded-tilemap dependency for indexed wall callbacks.');
            if (wallHits.length === 16) refuse(form, 'Use up to 16 wall hit registrations.');
            const [kind, index, callback] = call(form, 3);
            if (!syncCallback(callback, 1)) refuse(callback, 'Use a synchronous color-coded wall callback with one Sprite parameter.');
            addContact(wallHits, 'legacy_wall_hit', spriteKind(kind), callback, statement, integerExpression(index, globals));
        } else if (api === 'scene.onHitWall') {
            if (wallHits.length === 16) refuse(form, 'Use up to 16 wall hit registrations.');
            const [kind, callback] = call(form, 2);
            if (!syncCallback(callback, 2)) {
                refuse(callback, 'Expected a synchronous wall callback with sprite and location parameters.');
            }
            addContact(wallHits, 'wall_hit', spriteKind(kind), callback, statement);
        } else if (api === 'scene.onOverlapTile') {
            if (tileOverlaps.length === maxTileOverlapHandlers) refuse(form, `Use up to ${maxTileOverlapHandlers} tile overlap registrations.`);
            const [kind, image, callback] = call(form, 3);
            if (!syncCallback(callback, 2)) {
                refuse(callback, 'Expected a synchronous tile overlap callback with sprite and location parameters.');
            }
            addContact(tileOverlaps, 'tile_overlap', spriteKind(kind), callback, statement, imageReference(image));
        } else if (api === 'scene.addBackgroundLayer') {
            if (layerCount === 4) refuse(form, 'This probe supports up to four parallax background layers.');
            if (form.arguments.length < 1 || form.arguments.length > 3) {
                refuse(form, 'Expected a parallax image with optional distance and alignment.');
            }
            const [image, distance, alignment] = call(form, form.arguments.length);
            const amount = !distance ? 100 : Math.max(1, integer(distance, -2147483648, 2147483647) || 100);
            const edge = alignment ? LAYER_ALIGNMENTS.get(name(alignment)) : 'ARCADE_ALIGN_BOTTOM';
            if (!edge) refuse(alignment, 'Expected an Arcade background alignment.');
            start.push(located(statement, imageCall(image, 'game_parallax', undefined, [amount, edge], globals)));
            layerCount++;
        } else {
            const button = api.endsWith('.onEvent') && buttonTarget(api.slice(0, -'.onEvent'.length));
            const player = /^controller\.player([1-4])\.(onEvent|onButtonEvent)$/.exec(api);
            if (button || player) {
                registerControllerEvent(form, statement, button, player);
                continue;
            }
            const operation = visualCall(form, globals);
            if (!operation) refuse(form, `Arcade operation ${api} is outside this probe.`);
            startupMove(statement, form, operation);
        }
    }
    for (const [id, procedure] of functions) {
        procedure.scope = new Map(globals);
        const types = procedureParameterTypes(procedure);
        procedure.parameters = procedure.definition.parameters.map((node, index) =>
            values.parameter(node, procedure.scope, types[index], globals,
                ts.isIdentifier(node.name) &&
                    (functions.has(node.name.text) || (types[index] === SPRITE_REFERENCE && namespaces.has(node.name.text)))));
        procedure.moves = tileWaits && procedureEffect.get(id).moves;
        procedure.waits = procedureEffect.get(id).waits;
    }

    function checkResultEffects (node, procedure) {
        const effects = procedureEffect.get(procedure.id);
        if (effects.waits || (tileWaits && effects.moves)) refuse(node, 'Use an Arcade result procedure that completes without waiting.');
        if (effects.finishes) refuse(node, 'End the game from a statement instead of an Arcade result procedure.');
    }

    function procedureParameterTypes (procedure) {
        return procedure.parameterTypes ??= procedure.definition.parameters.map(node => {
            const enumName = procedure.namespace && node.type && procedure.namespace + '.' + name(node.type);
            const type = values.parameterType(node, enumName);
            if (node.initializer) {
                const value = node.initializer;
                const literal = (type === 'number' && ts.isNumericLiteral(value)) ||
                    (type === 'boolean' && [ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword].includes(value.kind));
                if (!literal) refuse(value, 'Use a number or boolean literal for an Arcade parameter default.');
            }
            return type === 'number' && motionValues.has(node) ? 'real' : type;
        });
    }

    function procedureArguments (form, procedure, scope, prepare = null) {
        if (procedure.privateScope &&
            (!ts.isIdentifier(form.expression) || namespaceDeclaration(form) !== procedure.privateScope)) {
            refuse(form, 'Call a private Arcade procedure only inside its namespace.');
        }
        if (ts.isIdentifier(form.expression) && scope.has(form.expression.text)) {
            refuse(form, 'Call an Arcade procedure without shadowing its name.');
        }
        const types = procedureParameterTypes(procedure);
        const parameters = procedure.definition.parameters;
        const required = parameters.findLastIndex(parameter => !parameter.initializer) + 1;
        let nodes;
        if (required === types.length) {
            nodes = call(form, types.length);
        } else {
            if (form.questionDotToken || form.typeArguments || form.arguments.length < required ||
                form.arguments.length > types.length) {
                refuse(form, `Expected an Arcade call with ${required} to ${types.length} arguments.`);
            }
            nodes = parameters.map((parameter, index) => form.arguments[index] ?? parameter.initializer);
        }
        const args = nodes.map((node, index) => {
            const type = types[index];
            const lower = () => procedureArgument(node, type, scope);
            return prepare ? prepare(node, type, lower, index) : lower();
        });
        return {nodes, args};
    }

    function procedureArgument (node, type, scope) {
        if (type === SPRITE_REFERENCE) return {type, code: spriteArgument(node, scope)};
        if (values.handlerArity(type)) return {type, code: handlerValue(node, type, scope)};
        if (type === BACKGROUND_WORKER) return {type, code: workerValue(node, scope)};
        return {type, code: values.requireType(node, values.expression(node, scope, type), type)};
    }

    function unwrapHandler (node) {
        while (ts.isParenthesizedExpression(node)) node = node.expression;
        return node;
    }

    function isIntervalIdentifier (node) {
        return ts.isIdentifier(node) && !(ts.isPropertyAccessExpression(node.parent) && node.parent.name === node);
    }

    function intervalBinding (value, region = intervalActivation?.region) {
        if (!region || !intervalActivation.candidates.has(value.name) ||
            !(['number', 'real', 'boolean', 'text', SPRITE_REFERENCE, IMAGE_REFERENCE, BACKGROUND_WORKER].includes(value.type) || usesListStorage(value.type))) return false;
        // The same callback site can be reached from several inline call sites.
        value.intervalMember = 'field_' + region.fields.length;
        value.intervalRegion = region;
        region.fields.push({type: value.type, storage: storageType(value), member: value.intervalMember});
        value.symbol = `${region.context}->${value.intervalMember}`;
        return true;
    }

    function capturePromotion (capture) {
        const chain = [];
        for (let region = capture.region; region; region = region.parent) chain.unshift(region);
        return '(' + chain.flatMap(({parent, context, storage, type, promoted}) => [
            ...(parent ? [`(${context}->parent = ${parent.context})`] : []),
            promoted ? `(${promoted} ? ${promoted} : (${promoted} = game_promote_callback_locals(
                &${storage}, sizeof(${storage}), &${type}_roots), ${storage} = (struct ${type}){0}, ${promoted}))` :
                `(${context} == &${storage} ? (${context} = game_promote_callback_locals(${context}, sizeof(*${context}), &${type}_roots)) : ${context})`
        ]).join(', ') + ')';
    }

    function isBackgroundRegistration (api) {
        return FOREVER_CALLS.has(api) || api === 'control.runInParallel';
    }

    function captureCallback (callback, scope) {
        const bindings = new Map();
        containsOperation(callback.body, child => {
            if (!isIntervalIdentifier(child)) return false;
            const value = scope.get(child.text);
            if (callbackSprites.has(child.text) || contact?.name === child.text ||
                value && value !== globals.get(child.text) && (!intervalActivation || !value.intervalRegion)) {
                refuse(child, 'Capture a number, Boolean, Sprite, Image or typed list local from a named Arcade setup procedure.');
            }
            if (value && value !== globals.get(child.text)) bindings.set(child.text, value);
            return false;
        });
        if (!bindings.size) return null;
        const capturedRegions = new Set([...bindings.values()].map(value => value.intervalRegion));
        const region = intervalActivation.regions.findLast(candidate => capturedRegions.has(candidate));
        for (let ancestor = region; ancestor; ancestor = ancestor.parent) ancestor.retained = true;
        return {region, type: region.type, bindings};
    }

    function declareBackground (key, block, capture, procedure = null, asValue = false) {
        let entry = backgroundFibers.get(key);
        if (!entry) {
            if (backgroundFibers.size === 16) refuse(key, 'Use up to 16 Arcade background callbacks.');
            entry = {block, capture, procedure, asValue, symbol: 'arcade_background_' + backgroundFibers.size};
            backgroundFibers.set(key, entry);
        }
        return entry.symbol;
    }

    function workerBlock (callback) {
        if (ts.isBlock(callback.body)) return callback.body;
        // A concise arrow's call is executed for its effects by a void worker.
        const expression = unwrapHandler(callback.body);
        const statement = ts.setTextRange(ts.factory.createExpressionStatement(expression), expression);
        return ts.setTextRange(ts.factory.createBlock([statement]), callback.body);
    }

    function workerValue (node, scope) {
        node = unwrapHandler(node);
        const bound = namespaceBinding(node, scope) ?? (ts.isIdentifier(node) && scope.get(node.text));
        if (bound?.type === BACKGROUND_WORKER) return bound.symbol;
        if (syncCallback(node, 0, true)) {
            const capture = captureCallback(node, scope);
            const symbol = declareBackground(node, workerBlock(node), capture, null, true);
            const context = capture ? capturePromotion(capture) : 'NULL';
            return `${symbol}_worker(${context})`;
        }
        const procedure = functions.get(procedureReference(node));
        const qualifier = ts.isPropertyAccessExpression(node) ? node.expression : node;
        if (!procedure || ts.isIdentifier(qualifier) && scope.has(qualifier.text) ||
            procedure.privateScope && (!ts.isIdentifier(node) || namespaceDeclaration(node) !== procedure.privateScope) ||
            procedure.resultType || procedure.unsupportedResult || procedure.definition.parameters.length ||
            ![undefined, ts.SyntaxKind.VoidKeyword].includes(procedure.definition.type?.kind)) {
            refuse(node, 'Use a parameterless Arcade background callback with a void result.');
        }
        const symbol = declareBackground(procedure.definition, procedure.definition.body, null, procedure, true);
        return `${symbol}_worker(NULL)`;
    }

    function registerBackground (form, scope) {
        const [argument] = call(form, 1);
        const callback = unwrapHandler(argument);
        const repeat = FOREVER_CALLS.has(name(form.expression));
        if (!syncCallback(callback, 0, true)) {
            return `game_start_worker(${workerValue(callback, scope)}, ${repeat}, __FILE__, __LINE__);`;
        }
        const capture = captureCallback(callback, scope);
        const symbol = declareBackground(form, workerBlock(callback), capture);
        if (!capture) return `${symbol}_start(${repeat}, false);`;
        return `(void)${capturePromotion(capture)};\n${symbol}_start(${repeat}, ${capture.region.context});`;
    }

    function installCapturedBindings (scope, capture, storage) {
        for (const [name, value] of capture.bindings) {
            let access = storage;
            for (let region = capture.region; region !== value.intervalRegion; region = region.parent) {
                access = `((struct ${region.parent.type} *)${access}->parent)`;
            }
            scope.set(name, {...value, symbol: `${access}->${value.intervalMember}`});
        }
    }

    function registerFrameCallback (form, scope) {
        const registration = frameRegistrations.get(form);
        const {site, callback, procedure, period} = registration;
        if (procedure) {
            const receiver = ts.isPropertyAccessExpression(callback) ? callback.expression : callback;
            if (ts.isIdentifier(receiver) && scope.has(receiver.text)) {
                refuse(callback, 'Register an Arcade frame callback without shadowing its name.');
            }
        }
        const capture = procedure ? null : captureCallback(callback, scope);
        registration.emitted = true;
        registration.capture = capture;
        const api = period ? 'game_register_interval' : 'game_register_frame';
        const args = period ? [coordinateOperand(period, scope) ?
            coordinateExpression(period, scope) : integerExpression(period, scope), site] : [site];
        const start = args.join(', ');
        if (!capture) return `${api}(${start}, __FILE__, __LINE__);`;
        const {type, region} = capture;
        if (!region.parent && !region.fiber) {
            return `${region.context} = ${api}_context(${start}, ${region.context},
        ${region.context} == &${region.storage}, sizeof(struct ${type}), &${type}_roots, __FILE__, __LINE__);`;
        }
        const registrationArgs = `${site}, ${capturePromotion(capture)}, false, 0, NULL, __FILE__, __LINE__`;
        if (!period) return `game_register_frame_context(${registrationArgs});`;
        return body([
            `const double arcade_interval_period = ${args[0]};`,
            `if (!(arcade_interval_period < 0)) game_register_interval_context(arcade_interval_period, ${registrationArgs});`
        ]);
    }

    function handlerBinding (node, scope) {
        node = unwrapHandler(node);
        const value = namespaceBinding(node, scope) ?? (ts.isIdentifier(node) && scope.get(node.text));
        if (!values.handlerArity(value?.type)) return null;
        value.used = true;
        return value;
    }

    function handlerValue (node, type, scope) {
        node = unwrapHandler(node);
        const arity = values.handlerArity(type);
        const mismatch = `Use a synchronous Arcade handler with ${arity} required number argument(s) and a void result.`;
        const bound = handlerBinding(node, scope);
        if (bound) {
            if (bound.type !== type) refuse(node, mismatch);
            return bound.symbol;
        }
        if (syncCallback(node, arity, false, true)) {
            if (inlineHandlers.has(node)) return inlineHandlers.get(node).symbol;
            const ownNames = new Set(node.parameters.map(param => param.name.text));
            if (node.parameters.some(param => !ts.isIdentifier(param.name) || param.dotDotDotToken || param.modifiers ||
                param.initializer || param.questionToken || (param.type && param.type.kind !== ts.SyntaxKind.NumberKeyword))) {
                refuse(node, mismatch);
            }
            if (containsOperation(node.body, child => {
                if (!ts.isIdentifier(child) || ownNames.has(child.text) ||
                    ts.isPropertyAccessExpression(child.parent) && child.parent.name === child) return false;
                return (scope.has(child.text) && scope.get(child.text) !== globals.get(child.text)) ||
                    callbackSprites.has(child.text) || contact?.name === child.text;
            })) refuse(node, 'An Arcade namespace handler can retain globals and namespace state only.');
            if (containsOperation(node.body, child => {
                if (waitsInTileHandler(child) || isFinishCall(child) || (tileWaits && isExplicitMove(child))) return true;
                if (!ts.isCallExpression(child)) return false;
                const effects = procedureEffect.get(procedureId(child));
                return implicitFinishCalls.has(name(child.expression)) ||
                    effects && (effects.waits || effects.finishes || (tileWaits && effects.moves));
            })) refuse(node, 'Use an Arcade namespace handler that completes without waiting or ending the game.');
            const symbol = 'arcade_inline_handler_' + inlineHandlers.size;
            inlineHandlers.set(node, {symbol, definition: node, arity, resultType: null});
            return symbol;
        }

        const procedure = functions.get(procedureReference(node));
        const shadowed = ts.isIdentifier(node) && scope.has(node.text);
        if (!procedure || shadowed ||
            procedure.privateScope && (!ts.isIdentifier(node) || namespaceDeclaration(node) !== procedure.privateScope) ||
            procedure.resultType || procedure.unsupportedResult ||
            ![undefined, ts.SyntaxKind.VoidKeyword].includes(procedure.definition.type?.kind) ||
            procedure.definition.parameters.some(parameter => parameter.initializer) ||
            procedure.definition.parameters.length !== arity ||
            procedureParameterTypes(procedure).some(type => type !== 'number')) {
            refuse(node, mismatch);
        }
        const effects = procedureEffect.get(procedure.id);
        if (effects.waits || effects.finishes || (tileWaits && effects.moves)) {
            refuse(node, 'Use an Arcade namespace handler that completes without waiting or ending the game.');
        }
        namedHandlerTargets.add(procedure);
        return procedure.symbol;
    }

    function assignHandler (node, scope) {
        if (!ts.isBinaryExpression(node)) return null;
        const target = handlerBinding(node.left, scope);
        if (!target) return null;
        if (node.operatorToken.kind !== ts.SyntaxKind.EqualsToken) refuse(node, 'Assign an Arcade namespace handler with =.');
        const reset = unwrapHandler(node.right);
        const value = ts.isIdentifier(reset) && reset.text === 'undefined' && !scope.has(reset.text) &&
            !namespaceBinding(reset, scope) ? 'NULL' : handlerValue(node.right, target.type, scope);
        return `${target.symbol} = ${value};`;
    }

    function invokeHandler (form, scope) {
        const target = unwrapHandler(form.expression);
        const either = ts.isBinaryExpression(target) && target.operatorToken.kind === ts.SyntaxKind.BarBarToken;
        const bound = handlerBinding(either ? target.left : target, scope);
        if (!bound) return null;
        const fallback = either ? handlerValue(target.right, bound.type, scope) : 'NULL';
        const args = call(form, values.handlerArity(bound.type)).map(node => integerExpression(node, scope));
        // Snapshot the callee before its arguments can assign a replacement.
        return body([
            `${bound.type} chosen = ${bound.symbol}; if (!chosen) chosen = ${fallback};`,
            ...args.map((code, index) => `int32_t argument_${index} = ${code};`),
            'arcade_begin_number_handler(chosen != NULL, __FILE__, __LINE__);',
            `chosen(${args.map((_, index) => 'argument_' + index).join(', ')});`,
            'arcade_end_number_handler();'
        ]);
    }

    function invokeProcedure (procedure, nodes, args) {
        return sequence(nodes, args, ordered => `${procedure.symbol}(${ordered.join(', ')})`);
    }

    function registerControllerEvent (form, statement, direct, playerEvent) {
        let registration, handler, label;
        if (playerEvent?.[2] === 'onEvent') {
            const [event, callback] = call(form, 2);
            const type = /^ControllerEvent\.(Connected|Disconnected)$/.exec(name(event))?.[1];
            if (!type) refuse(event, 'Use an Arcade Connected or Disconnected controller event.');
            registration = `player${playerEvent[1]}_${type.toLowerCase()}`;
            label = type;
            handler = callback;
        } else {
            const [member, event, callback] = direct ? [null, ...call(form, 2)] : call(form, 3);
            const player = direct?.player || Number(playerEvent[1]);
            const button = direct?.button || controllerButtonMember(member);
            label = /^ControllerButtonEvent\.(Pressed|Released|Repeated)$/.exec(name(event))?.[1];
            if (!label) refuse(event, 'Use a Pressed, Released or Repeated controller event.');
            const suffix = label === 'Pressed' ? '' : '_' + label.toLowerCase();
            registration = (player === 1 ? '' : `player${player}_`) + button + suffix;
            handler = callback;
        }
        if (handlers.has(registration) || !syncCallback(handler)) {
            refuse(form, `Add one synchronous ${label} callback per supported controller event.`);
        }
        handlers.set(registration, {block: handler.body, ready: registerDispatch(statement)});
    }

    function addContact (handlers, api, kind, callback, statement, image) {
        const symbol = `arcade_${api}_${handlers.length}`;
        const args = [kind, ...(image ? [image] : []), symbol];
        const registration = located(statement, `game_register_${api}(${args.join(', ')});`);
        if (startupMaySuspend) start.push(registration);
        handlers.push({callback, symbol, registration});
    }

    function suspends (form) {
        return isPause(form) || isDialog(form) || music.waits(form);
    }

    function suspensionCall (form, resume, scope) {
        if (isPause(form)) return `game_pause_then(${pauseMillis(form, scope)}, ${resume});`;
        return isDialog(form) ? dialogCall(form, resume, scope) : music.emit(form, resume);
    }

    function isPause (node) {
        return ts.isCallExpression(node) && PAUSE_CALLS.has(name(node.expression));
    }

    function isPauseUntil (form) {
        return ts.isCallExpression(form) && name(form.expression) === 'pauseUntil';
    }

    function conditionWait (form, scope) {
        if (form.arguments.length < 1 || form.arguments.length > 2) {
            refuse(form, 'Use an Arcade pauseUntil predicate and optional timeout.');
        }
        const [callback, timeout] = call(form, form.arguments.length);
        if (!(ts.isArrowFunction(callback) || ts.isFunctionExpression(callback)) || callback.name ||
            callback.parameters.length || callback.modifiers || callback.asteriskToken || callback.typeParameters) {
            refuse(callback, 'Use a parameterless Boolean Arcade pauseUntil predicate.');
        }
        let condition = callback.body;
        if (ts.isBlock(condition)) {
            const [statement] = condition.statements;
            if (condition.statements.length !== 1 || !ts.isReturnStatement(statement) || !statement.expression) {
                refuse(condition, 'Return one Boolean expression from the Arcade pauseUntil predicate.');
            }
            condition = statement.expression;
        }
        if (drawsRandom(condition)) refuse(condition, 'Keep Arcade pauseUntil predicates free of random draws.');
        return [booleanCondition(condition, scope), timeout ? integerExpression(timeout, scope) : 0];
    }

    function startupConditionWait (form, resume, scope) {
        const [condition, timeout] = conditionWait(form, scope);
        const predicate = resume + '_condition';
        startupPredicates.push(`static bool ${predicate}(const struct arcade_fiber *fiber) { (void)fiber; return ${condition}; }`);
        return `game_wait_until(${predicate}, ${timeout}, ${resume});`;
    }

    function pauseMillis (form, scope) {
        const [duration] = call(form, 1);
        return integerExpression(duration, scope);
    }

    function containsPause (node) {
        return containsOperation(node, isPause);
    }

    function isExplicitMove (node) {
        if (ts.isBinaryExpression(node) && ASSIGN_MODE.has(node.operatorToken.kind) && ts.isPropertyAccessExpression(node.left)) {
            const member = node.left.name.text;
            return member === 'x' || member === 'y' || EDGES.has(member);
        }
        if (!ts.isCallExpression(node)) return false;
        const api = name(node.expression);
        return api === 'tiles.placeOnTile' || api === 'tiles.placeOnRandomTile' || api === 'scene.placeOnRandomTile' || api === 'scene.place' ||
            (ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'setPosition');
    }

    function maySuspendOnMotion (node) {
        return isExplicitMove(node) || (ts.isCallExpression(node) && functions.get(name(node.expression))?.moves);
    }

    function containsOperation (node, predicate) {
        return predicate(node) || Boolean(ts.forEachChild(node, child => containsOperation(child, predicate) || undefined));
    }

    function isEntryPrompt (node) {
        return ts.isCallExpression(node) && ['game.askForNumber', 'game.askForString', 'game.ask'].includes(name(node.expression));
    }

    function promptCall (node) {
        while (ts.isParenthesizedExpression(node)) node = node.expression;
        return isEntryPrompt(node) ? node : null;
    }

    function promptAssignment (node) {
        return ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken ?
            promptCall(node.right) : null;
    }

    function promptInitializer (form) {
        const api = name(form.expression);
        if (api === 'game.askForString') return {type: 'text', code: '(struct arcade_text_value){0}'};
        if (api === 'game.ask') return {type: 'boolean', code: 'false'};
        return {type: 'number', code: '0'};
    }

    function confirmPromptEffect (form, scope, fiber, binding) {
        if (binding && binding.type !== 'boolean') refuse(form, 'Store an Arcade confirmation in a Boolean binding.');
        if (form.arguments.length < 1 || form.arguments.length > 2) {
            refuse(form, 'Use an Arcade confirmation title and an optional subtitle.');
        }
        const [title, subtitle] = call(form, form.arguments.length);
        const first = dialogArgument(title, scope, 'confirm_title', false, 160);
        const second = subtitle ? dialogArgument(subtitle, scope, 'confirm_subtitle', false, 160, true) : {code: 'NULL'};
        const open = body([first.setup, second.setup, `game_dialog_confirm(${first.code}, ${second.code});`].filter(Boolean));
        const wait = waitCheckpoint(open, fiber, 'game_fiber_wait_for_dialog');
        return binding ? wait + '\n' + values.writeBinding(binding, '(game_fiber_number_answer(fiber) != 0)') : wait;
    }

    function entryPromptEffect (form, scope, fiber, binding) {
        const api = name(form.expression);
        const textAnswer = api === 'game.askForString';
        const kind = api === 'game.ask' ? 'confirmation' : textAnswer ? 'string' : 'number';
        if (!fiber || functions.has(api) || scope.has('game')) {
            refuse(form, `Ask for a ${kind} from an Arcade script that can suspend.`);
        }
        if (api === 'game.ask') return confirmPromptEffect(form, scope, fiber, binding);
        const types = textAnswer ? ['text'] : ['number', 'real'];
        if (binding && !types.includes(binding.type)) {
            refuse(form, textAnswer ? 'Store an Arcade string prompt answer in a string binding.' :
                'Store an Arcade number prompt answer in a numeric binding.');
        }
        if (form.arguments.length < 1 || form.arguments.length > 3) {
            refuse(form, `Use an Arcade ${kind} prompt message, optional length and optional keyboard flag.`);
        }
        const [message, length, keyboard] = call(form, form.arguments.length);
        const text = dialogArgument(message, scope, 'prompt', true, 160);
        const cells = length ? integerExpression(length, scope) : textAnswer ? 12 : 6;
        const onScreen = keyboard ? booleanCondition(keyboard, scope) : 'false';
        const start = sequence([length, keyboard], [
            {type: 'number', code: cells}, {type: 'boolean', code: onScreen}
        ], ([size, flag]) => `game_dialog_${kind}(${text.code}, ${size}, ${flag})`) + ';';
        const open = text.setup ? body([text.setup, start]) : start;
        const wait = waitCheckpoint(open, fiber, 'game_fiber_wait_for_dialog');
        if (!binding) return wait;
        const answer = textAnswer ? 'game_fiber_text_answer(fiber)' :
            binding.type === 'real' ? 'game_fiber_number_answer(fiber)' :
                'game_fiber_integer_answer(fiber, __FILE__, __LINE__)';
        return wait + '\n' + values.writeBinding(binding, answer);
    }

    function legacySpeechCall (form, target, scope) {
        const [value, duration, foreground, background] = call(form, Math.max(1, Math.min(4, form.arguments.length)));
        const text = value.kind === ts.SyntaxKind.NullKeyword || (ts.isIdentifier(value) && value.text === 'undefined') ?
            {code: 'NULL'} : dialogArgument(value, scope, 'legacy_speech', true, 128, false, textSpriteLiteral);
        const omitted = node => !node || (ts.isIdentifier(node) && node.text === 'undefined');
        const invoke = orderedIntegers([duration, foreground, background].map(node => omitted(node) ? null : node), scope,
            args => `game_sprite_say_legacy(${target.slot}, ${text.code}, ${args.join(', ')})`, ['INT32_MIN', 15, 1]) + ';';
        return text.setup ? body([text.setup, invoke]) : invoke;
    }

    function speechCall (form, target, scope, prepared = null) {
        const [value, duration, animated, foreground, background] = call(form, Math.max(1, Math.min(5, form.arguments.length)));
        const text = prepared || (value.kind === ts.SyntaxKind.NullKeyword ? {code: 'u""'} :
            dialogArgument(value, scope, 'speech', true, 128, false, textSpriteLiteral));
        let invoke;
        if (animated && animated.kind !== ts.SyntaxKind.FalseKeyword) {
            invoke = sequence([duration, animated, foreground, background], [
                {type: 'number', code: duration ? integerExpression(duration, scope) : -1},
                {type: 'boolean', code: booleanCondition(animated, scope)},
                {type: 'number', code: foreground ? integerExpression(foreground, scope) : 15},
                {type: 'number', code: background ? integerExpression(background, scope) : 1}
            ], args => `game_sprite_say_text_with_animation(${target.slot}, ${text.code}, ${args.join(', ')})`);
        } else {
            invoke = orderedIntegers([duration, foreground, background], scope,
                args => `game_sprite_say_text(${target.slot}, ${text.code}, ${args.join(', ')})`, [-1, 15, 1]);
        }
        const operation = invoke + ';';
        return text.setup ? body([text.setup, operation]) : operation;
    }

    function speechPromptProcedure (form) {
        if (!ts.isCallExpression(form) || !ts.isPropertyAccessExpression(form.expression) ||
            form.expression.name.text !== 'sayText' || !form.arguments.length) return null;
        const argument = unwrapHandler(form.arguments[0]);
        return ts.isCallExpression(argument) && argument.arguments.some(promptCall) ? argument : null;
    }

    function speechAfterPrompts (form, callWithPrompts, scope, fiber) {
        const target = spriteMember(form.expression, scope);
        const procedure = functions.get(procedureId(callWithPrompts));
        if (!target || !fiber || procedure?.resultType !== 'text') {
            refuse(form, 'Use prompt arguments in a synchronous string procedure passed to Arcade sayText.');
        }
        checkResultEffects(callWithPrompts, procedure);
        const site = procedureCallCount++;
        const receiver = {symbol: 'arcade_speech_receiver_' + site, type: SPRITE_REFERENCE};
        persistFiberValue(fiber, receiver);
        const setup = [`${receiver.symbol} = game_capture_sprite(${target.slot});`];
        const {args} = procedureArguments(callWithPrompts, procedure, scope, (node, type, lower, index) => {
            const binding = {type, symbol: `arcade_speech_argument_${site}_${index}`};
            persistFiberValue(fiber, binding);
            const prompt = promptCall(node);
            setup.push(prompt ? entryPromptEffect(prompt, scope, fiber, binding) :
                `${binding.symbol} = ${lower().code};`);
            return {type, code: binding.symbol};
        });
        const message = 'arcade_speech_message_' + site;
        return body([
            ...setup,
            `const struct arcade_text_value ${message} = ${procedure.symbol}(${args.map(arg => arg.code).join(', ')});`,
            speechCall(form, {slot: resolveSprite(receiver.symbol)}, scope, {code: message + '.data'})
        ]);
    }

    function isDialog (node) {
        return ts.isCallExpression(node) && ['game.splash', 'game.showLongText'].includes(name(node.expression));
    }

    function usesTextBinding (node, scope) {
        if (ts.isIdentifier(node)) return scope.get(node.text)?.type === 'text';
        if (ts.isCallExpression(node)) return functions.get(procedureId(node))?.resultType === 'text';
        if (ts.isParenthesizedExpression(node)) return usesTextBinding(node.expression, scope);
        return ts.isBinaryExpression(node) && (usesTextBinding(node.left, scope) || usesTextBinding(node.right, scope));
    }

    function isDialogConcatenation (node, scope) {
        return ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken &&
            (isDialogString(node.left, scope) || isDialogString(node.right, scope));
    }

    function isDialogString (node, scope) {
        if (ts.isParenthesizedExpression(node)) return isDialogString(node.expression, scope);
        return ts.isStringLiteralLike(node) || ts.isTemplateExpression(node) ||
            ts.isIdentifier(node) && scope.get(node.text)?.type === 'text' ||
            ts.isCallExpression(node) && functions.get(procedureId(node))?.resultType === 'text' ||
            isDialogConcatenation(node, scope);
    }

    function textValue (node, scope) {
        const literal = (part, text) => `(struct arcade_text_value){${textSpriteLiteral(part, text, true, 128)}}`;
        const join = (left, right) => `game_text_join(${left}, ${right}, __FILE__, __LINE__)`;
        function operand (part) {
            const value = values.expression(part, scope, 'text');
            if (value.type === 'text') return value;
            if (value.type === 'boolean') return {type: 'text', code:
                `((${value.code}) ? (struct arcade_text_value){u"true"} : (struct arcade_text_value){u"false"})`};
            if (['number', 'real'].includes(value.type)) return {type: 'text', code:
                `game_text_number(${value.code}, __FILE__, __LINE__)`};
            refuse(part, 'Use text, numbers or booleans inside an Arcade string.');
        }
        if (ts.isStringLiteralLike(node)) return literal(node, node.text);
        if (ts.isBinaryExpression(node)) {
            const parts = [node.left, node.right];
            return sequence(parts, parts.map(operand), ([left, right]) => join(left, right));
        }
        let code = literal(node.head, node.head.text);
        for (const {expression, literal: suffix} of node.templateSpans) {
            code = sequence([node, expression], [{type: 'text', code}, operand(expression)],
                ([left, right]) => join(join(left, right), literal(suffix, suffix.text)));
        }
        return code;
    }

    function dialogArgument (node, scope, label, multiline, limit, optional = false, encode = dialogLiteral) {
        if (ts.isStringLiteralLike(node)) return {code: encode(node, node.text, multiline, limit)};
        const data = `dialog_${label}`, buffer = data + '_buffer';
        const setup = [`char16_t ${data}[${limit + 1}] = {0};`,
            `struct arcade_dialog_buffer ${buffer} = {${data}, 0, ${limit + 1}};`];
        const appendText = code => setup.push(`game_dialog_append_text(&${buffer}, ${code}, __FILE__, __LINE__);`);
        const appendLiteral = (literal, text) => appendText(encode(literal, text, multiline, limit));
        let code = data;
        function append (part, testPresence = false) {
            if (ts.isParenthesizedExpression(part)) return append(part.expression, testPresence);
            if (ts.isStringLiteralLike(part)) return appendLiteral(part, part.text);
            if (ts.isTemplateExpression(part)) {
                appendLiteral(part.head, part.head.text);
                for (const span of part.templateSpans) {
                    append(span.expression);
                    appendLiteral(span.literal, span.literal.text);
                }
                return;
            }
            if (isDialogConcatenation(part, scope)) {
                append(part.left);
                append(part.right);
                return;
            }
            const value = coordinateOperand(part, scope) ?
                {type: 'real', code: coordinateExpression(part, scope)} : values.expression(part, scope);
            if (value.type === 'text') {
                appendText(`(${value.code}).data`);
                if (testPresence) code = `(${data}[0] ? ${data} : NULL)`;
                return;
            }
            if (!['boolean', 'number', 'real'].includes(value.type)) {
                refuse(part, 'Use text, numbers or booleans in an Arcade dialog.');
            }
            let scalar = value.code;
            const boolean = value.type === 'boolean';
            if (testPresence) {
                scalar = data + '_value';
                setup.push(`const ${boolean ? 'bool' : 'double'} ${scalar} = ${value.code};`);
                code = boolean ? `(${scalar} ? ${data} : NULL)` : `(${scalar} != 0 && !isnan(${scalar}) ? ${data} : NULL)`;
            }
            if (boolean) appendText(`((${scalar}) ? u"true" : u"false")`);
            else setup.push(`game_dialog_append_number(&${buffer}, ${scalar}, __FILE__, __LINE__);`);
        }
        append(node, optional);
        return {code, setup: setup.join(' ')};
    }

    function requireArcadeText (node) {
        if (!arcadeText) refuse(node, 'Declare the pinned Arcade Text v1.3.0 dependency in pxt.json.');
    }

    function textSpriteLiteral (node, text, _multiline, limit) {
        if (text.length > limit || !/^[\t\n\r\x20-\x7e\u00a0-\ud7ff\ue000-\ufffd]*$/.test(text)) {
            refuse(node, 'Use up to 128 basic multilingual plane characters in an Arcade text sprite.');
        }
        for (const char of text) if (char.charCodeAt(0) >= 32) dialogCodes.add(char.charCodeAt(0));
        return 'u' + JSON.stringify(text).replaceAll('?', '\\?').replace(/[\u00a0-\ufffd]/g,
            char => '\\u' + char.charCodeAt(0).toString(16).padStart(4, '0'));
    }

    function textSpriteArgument (node, scope, allowNull = false) {
        if (allowNull && node.kind === ts.SyntaxKind.NullKeyword) return {code: 'u""'};
        if (!isDialogString(node, scope)) refuse(node, 'Use an Arcade text literal, concatenation, template or string parameter.');
        return dialogArgument(node, scope, 'sprite_text', true, 128, false, textSpriteLiteral);
    }

    function textSpriteCall (form, {member, slot}, scope) {
        requireArcadeText(form);
        if (member === 'setText') {
            const [value] = call(form, 1);
            const text = textSpriteArgument(value, scope, true);
            const operation = `game_text_sprite_set_text(${slot}, ${text.code});`;
            return text.setup ? body([text.setup, operation]) : operation;
        }
        if (member === 'setIcon') {
            const [image] = call(form, 1);
            const icon = image.kind === ts.SyntaxKind.NullKeyword ? 'NULL' : imageReference(image, MAX_SPRITE_IMAGE, scope);
            return `game_text_sprite_set_icon(${slot}, ${icon});`;
        }
        if (member === 'setMaxFontHeight') {
            const [height] = call(form, 1);
            return `game_text_sprite_set_height(${slot}, ${integerExpression(height, scope)});`;
        }
        const border = member === 'setBorder';
        const [width, color, padding] = call(form, border ? Math.max(2, Math.min(3, form.arguments.length)) : 2);
        return orderedIntegers(border ? [width, color, padding] : [width, color], scope,
            args => `game_text_sprite_set_${border ? 'border' : 'outline'}(${[slot, ...args].join(', ')})`, [0, 0, 0]) + ';';
    }

    function dialogCall (form, resume, scope) {
        const splash = name(form.expression) === 'game.splash';
        const [first, second] = call(form, splash && form.arguments.length === 1 ? 1 : 2);
        const text = dialogArgument(first, scope, 'title', !splash, splash ? 160 : 2048);
        let option;
        if (splash) option = second ? dialogArgument(second, scope, 'subtitle', false, 160, true) : {code: 'NULL'};
        else {
            const layout = dialogLayouts.find(value => name(second) === 'DialogLayout.' + value);
            if (!layout) refuse(second, 'Use an Arcade DialogLayout member.');
            option = {code: 'ARCADE_DIALOG_' + layout.toUpperCase()};
        }
        const callDialog = `game_dialog_${splash ? 'splash' : 'text'}(${text.code}, ${option.code}, ${resume});`;
        const setup = [text.setup, option.setup].filter(Boolean).join(' ');
        return setup ? `{ ${setup} ${callDialog} }` : callDialog;
    }

    function syncCallback (node, parameterCount = 0, allowCall = false, allowExplicitVoid = false) {
        return (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) &&
            node.parameters.length === parameterCount && !node.modifiers && !node.asteriskToken &&
            !node.typeParameters && (!node.type || allowExplicitVoid && node.type.kind === ts.SyntaxKind.VoidKeyword) &&
            (ts.isBlock(node.body) ||
                allowCall && ts.isArrowFunction(node) && ts.isCallExpression(unwrapHandler(node.body))) &&
            (!node.name || !containsOperation(node.body, child => ts.isIdentifier(child) && child.text === node.name.text));
    }

    function isLoop (statement) {
        return ts.isForOfStatement(statement) || ts.isForStatement(statement) || ts.isWhileStatement(statement) || ts.isDoStatement(statement);
    }

    function booleanCondition (test, scope) {
        return values.condition(test, scope);
    }

    function loopStatement (statement, parentScope, callback, fiber) {
        const parent = intervalActivation?.region;
        const index = intervalActivation?.regions.length;
        const region = parent && intervalRegion(`${parent.type}_loop_${index}`, `_loop_${index}`,
            intervalActivation.suffix, fiber, parent);
        if (region) {
            intervalActivation.regions.push(region);
            intervalActivation.region = region;
        }
        try {
            return lowerLoop(statement, parentScope, callback, fiber, region);
        } finally {
            if (region) intervalActivation.region = parent;
        }
    }

    function intervalRegion (type, suffix, callSite, fiber, parent = null) {
        const storageField = `interval${suffix}_storage${callSite}`;
        const promotedField = `interval${suffix}_promoted${callSite}`;
        const storage = fiber ? `locals->${storageField}` : storageField;
        const promoted = fiber ? `locals->${promotedField}` : null;
        const context = fiber ? `(${promoted} ? (struct ${type} *)${promoted} : &${storage})` : `interval${suffix}_context${callSite}`;
        return {type, fiber, parent, fields: [], storageField, promotedField, storage, promoted, context};
    }

    function usesIntervalStorage (region) {
        return region && (region.fields.length || region.retained);
    }

    function intervalStorage (region) {
        if (!usesIntervalStorage(region) || region.fiber) return [];
        const {type, storage, context} = region;
        return [`struct ${type} ${storage} = {0};`, `struct ${type} *${context} = &${storage};`];
    }

    function resetInterval (region) {
        if (!usesIntervalStorage(region)) return [];
        const {type, storage, context, promoted} = region;
        return [`${storage} = (struct ${type}){0};`, promoted ? `${promoted} = NULL;` : `${context} = &${storage};`];
    }

    function loopIteration (region, effects) {
        return body([...resetInterval(region), ...effects]);
    }

    function loopUpdate (node, scope) {
        node = unwrapHandler(node);
        if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.CommaToken) {
            return `${loopUpdate(node.left, scope)}, ${loopUpdate(node.right, scope)}`;
        }
        const update = values.update(node, scope) || (ts.isBinaryExpression(node) && ts.isIdentifier(node.left) ?
            values.assignment(node, scope) : null);
        if (!update) refuse(node, 'Update a named Arcade integer in the for loop.');
        return update.slice(0, -1);
    }

    function lowerLoop (statement, parentScope, callback, fiber, region) {
        const scope = new Map(parentScope);
        const block = statement.statement;
        if (!ts.isBlock(block)) refuse(block, 'Use braces for Arcade loop bodies.');
        if (ts.isForOfStatement(statement)) {
            const list = listExpression(statement.expression, scope);
            return list ? listForOf(statement, list, scope, callback, fiber, region) :
                tileForOf(statement, scope, callback, fiber, region);
        }
        const effects = () => [located(statement, loopStep), ...statements(block, new Map(scope), callback, false, true, fiber)];
        const withStorage = loop => {
            const storage = intervalStorage(region);
            const discard = fiber ? resetInterval(region) : [];
            return located(statement, storage.length || discard.length ? body([...storage, loop, ...discard]) : loop);
        };
        if (ts.isForStatement(statement)) {
            const {initializer, condition, incrementor} = statement;
            if (!initializer || !ts.isVariableDeclarationList(initializer) || !condition || !incrementor) {
                refuse(statement, 'Use a for loop with one initialized binding, a Boolean condition and an update.');
            }
            const value = values.declare(initializer, scope);
            if (value.type !== 'number') refuse(initializer, 'Use an integer for-loop counter.');
            // MakeCode shares the initializer binding throughout a classic for loop.
            const captured = intervalBinding(value, region?.parent);
            if (fiber && !captured) persistFiberValue(fiber, value);
            const test = booleanCondition(condition, scope);
            const update = loopUpdate(incrementor, scope);
            const declaration = fiber || captured ? '' : 'int32_t ';
            return withStorage(`for (${declaration}${value.symbol} = ${value.initializer}; ${test}; ${update}) ${loopIteration(region, effects())}`);
        }
        const test = booleanCondition(statement.expression, scope);
        const loopBody = loopIteration(region, effects());
        if (ts.isDoStatement(statement)) {
            return withStorage(`do ${loopBody}
${located(statement.expression, `while (${test});`)}`);
        }
        return withStorage(`while (${test}) ${loopBody}`);
    }

    function listForOf (statement, list, scope, callback, fiber, region) {
        const {initializer, statement: block} = statement;
        if (statement.awaitModifier || !ts.isVariableDeclarationList(initializer)) {
            refuse(statement, 'Use for…of with a declared value and an Arcade list.');
        }
        const {type, field, annotation} = LIST_ELEMENTS.get(list.type);
        const item = values.iteratorBinding(initializer, scope, type, annotation, true);
        const sequenceId = spriteLocalCount++;
        const source = {type: list.type, symbol: 'arcade_list_' + sequenceId};
        const index = {type: 'number', symbol: 'arcade_list_index_' + sequenceId};
        const bindings = intervalBinding(item) ? [source, index] : [source, index, item];
        const locals = fiber ? [] : bindings.map(binding => `${values.cType(binding.type)} ${binding.symbol};`);
        if (fiber) for (const binding of bindings) persistFiberValue(fiber, binding);
        const load = `${item.symbol} = game_list_get(${source.symbol}, ${index.symbol}, __FILE__, __LINE__).${field}; (void)${item.symbol};`;
        const loop = loopIteration(region, [
            located(statement, loopStep), load, ...statements(block, scope, callback, false, true, fiber)
        ]);
        return located(statement, body([
            ...locals,
            ...intervalStorage(region),
            `${source.symbol} = ${list.code};`,
            `for (${index.symbol} = 0; ${index.symbol} < game_list_length(${source.symbol}); ${index.symbol}++) ${loop}`,
            ...(fiber ? resetInterval(region) : [])
        ]));
    }

    function tileForOf (statement, scope, callback, fiber, region) {
        const {initializer, expression: source, statement: block} = statement;
        const api = ts.isCallExpression(source) && name(source.expression);
        const legacy = usesColorCodedTilemap && api === 'scene.getTilesByType' &&
            !scope.has('scene') && !functions.has(api);
        if (statement.awaitModifier || !ts.isVariableDeclarationList(initializer) ||
            (!legacy && api !== 'tiles.getTilesByType')) {
            refuse(statement, 'Use for…of with tiles.getTilesByType and a declared location.');
        }
        const [tile] = call(source, 1);
        const selection = {symbol: 'arcade_tile_selection_' + tileLoopCount++};
        const type = legacy ? LEGACY_TILE_LOCATION : TILE_LOCATION;
        const location = values.iteratorBinding(initializer, scope, type, legacy ? 'tiles.Tile' : 'tiles.Location');
        const selectionType = 'struct arcade_tile_selection';
        const locationType = values.cType(type);
        const selector = legacy ? 'game_select_legacy_tiles' : 'game_select_tiles';
        const selectionArgument = legacy ? integerExpression(tile, scope) : imageReference(tile);
        const locals = fiber ? [] : [`${selectionType} ${selection.symbol};`, `${locationType} ${location.symbol};`];
        if (fiber) {
            persistFiberValue(fiber, selection, selectionType);
            persistFiberValue(fiber, location);
        }
        const loop = loopIteration(region, [
            located(statement, loopStep),
            ...statements(block, scope, callback, false, true, fiber)
        ]);
        return located(statement, body([
            ...locals,
            ...intervalStorage(region),
            `${selector}(&${selection.symbol}, ${selectionArgument});`,
            `while ((${location.symbol} = game_next_selected_tile(&${selection.symbol})).valid) ${loop}`,
            ...(fiber ? resetInterval(region) : [])
        ]));
    }

    function storageType (value) {
        return value.state ? 'struct arcade_scalar_state' : values.cType(value.type);
    }

    function persistFiberValue (fiber, value, type = storageType(value)) {
        fiber.fields.push(`${type} ${value.symbol};`);
        if (type === 'struct arcade_sprite_ref') (fiber.spriteFields ||= []).push(value.symbol);
        if (value.type === IMAGE_REFERENCE) (fiber.imageFields ||= []).push(value.symbol);
        if (usesListStorage(value.type)) (fiber.listFields ||= []).push(value.symbol);
        if (value.type === BACKGROUND_WORKER) (fiber.workerFields ||= []).push(value.symbol);
        value.symbol = 'locals->' + value.symbol;
    }

    function waitCheckpoint (code, fiber, waitFunction, args = []) {
        const step = ++fiber.steps;
        return `${code ? code + '\n' : ''}if (${waitFunction}(fiber, ${[...args, step].join(', ')})) goto arcade_fiber_return;
arcade_resume_${step}:;
if (game_has_ended()) goto arcade_script_end;`;
    }

    function explicitMove (operation, code, fiber) {
        return fiber && tileWaits && isExplicitMove(operation) ?
            waitCheckpoint(code, fiber, 'game_fiber_wait_for_tile') : code;
    }

    let procedureCallCount = 0;
    let procedureReturn;
    const intervalRootKinds = [
        ['sprite', type => type === SPRITE_REFERENCE], ['image', type => type === IMAGE_REFERENCE],
        ['list', usesListStorage], ['worker', type => type === BACKGROUND_WORKER]
    ];

    function trackIntervalStorage (region) {
        if (!region.fiber || !usesIntervalStorage(region)) return;
        const {fiber, type, storageField, promotedField, fields} = region;
        fiber.fields.push(`struct ${type} ${storageField};`, `void *${promotedField};`);
        (fiber.contextFields ||= []).push(promotedField);
        for (const [kind, matches] of intervalRootKinds) {
            for (const field of fields.filter(field => matches(field.type))) {
                (fiber[kind + 'Fields'] ||= []).push(`${storageField}.${field.member}`);
            }
        }
    }

    function declareIntervalRegion (region) {
        const {type, fields, parent, retained} = region;
        if (!usesIntervalStorage(region)) return;
        const layout = JSON.stringify({fields, parent: parent?.type});
        const previous = intervalLayouts.get(type);
        if (previous && previous !== layout) throw new Error('Inconsistent Arcade callback environment for ' + type);
        if (previous) return;
        intervalLayouts.set(type, layout);
        // The host follows the first field of a promoted child during collection.
        const members = [...(parent ? ['void *parent;'] : []), ...fields.map(field => `${field.storage} ${field.member};`)];
        intervalDeclarations.push(`struct ${type} ${body(members.length ? members : ['unsigned char reserved;'])};`);
        if (!retained) return;
        const roots = parent ? ['.has_parent = true,'] : [];
        for (const [kind, matches] of intervalRootKinds) {
            const members = fields.filter(field => matches(field.type));
            if (!members.length) continue;
            const array = `${type}_${kind}_offsets`;
            const offsets = members.map(({member}) => `offsetof(struct ${type}, ${member})`).join(', ');
            intervalDeclarations.push(`static const size_t ${array}[] = {${offsets}};`);
            roots.push(`.${kind}_offsets = ${array}, .${kind}_count = ${members.length},`);
        }
        intervalDeclarations.push(`static const struct arcade_callback_roots ${type}_roots ${roots.length ?
            '= ' + body(roots) + ';' : '= {0};'}`);
    }

    function procedureStatements (procedure, scope, fiber, end) {
        const previous = procedureReturn, callerActivation = intervalActivation;
        const candidates = intervalOwners.get(procedure.definition);
        const type = `arcade_interval_context_${procedure.symbol}`;
        const suffix = end ? '_' + end : '';
        const root = intervalRegion(type, '', suffix, fiber);
        intervalActivation = candidates ? {candidates, region: root, regions: [root], suffix} : null;
        const copyParameters = [];
        if (intervalActivation) {
            for (const parameter of procedure.parameters) {
                const binding = {...scope.get(parameter.name)};
                const previousSymbol = binding.symbol;
                if (intervalBinding(binding)) {
                    scope.set(binding.name, binding);
                    copyParameters.push(`${binding.symbol} = ${previousSymbol};`);
                }
            }
        }
        const callerSprites = callbackSprites, callerStatus = statusCallbackNames, callerContact = contact;
        const callerParameters = [...callerSprites.keys()];
        if (callerContact?.name) callerParameters.push(callerContact.name);
        // Inline the C body in the caller's continuation, preserving the procedure's lexical scope.
        for (const key of callerParameters) reserved.delete(key);
        callbackSprites = new Map();
        statusCallbackNames = new Set();
        if (contact) contact = {...contact, name: null};
        procedureReturn = {type: procedure.resultType, exit: end ? `goto ${end};` : 'return;'};
        try {
            const lines = statements(procedure.definition.body, scope, false, false, false, fiber);
            if (lines.some(line => line.includes('arcade_begin_number_handler('))) procedure.dispatchesHandler = true;
            if (end && lines.some(line => line.includes(`goto ${end};`))) lines.push(`${end}:;`);
            if (!intervalActivation) return lines;
            const regions = intervalActivation.regions;
            for (const region of regions) {
                trackIntervalStorage(region);
                declareIntervalRegion(region);
            }
            return [
                ...(fiber ? resetInterval(root) : intervalStorage(root)), ...copyParameters, ...lines,
                ...(fiber ? regions.flatMap(resetInterval) : [])
            ];
        } finally {
            intervalActivation = callerActivation;
            procedureReturn = previous;
            contact = callerContact;
            statusCallbackNames = callerStatus;
            callbackSprites = callerSprites;
            for (const key of callerParameters) reserved.add(key);
        }
    }

    function inlineProcedure (procedure, nodes, args, fiber) {
        const scope = new Map(procedure.scope);
        const site = procedureCallCount++;
        const bindings = procedure.parameters.map((parameter, index) => {
            const value = {...parameter, symbol: `${parameter.symbol}_call_${site}`};
            if (fiber) persistFiberValue(fiber, value);
            scope.set(value.name, value);
            const declaration = fiber ? '' : values.cType(value.type) + ' ';
            return located(nodes[index], `${declaration}${value.symbol} = ${args[index].code}; (void)${value.symbol};`);
        });
        const end = `arcade_procedure_return_${site}`;
        // An inlined procedure keeps its own lexical view of global sprites.
        const shadowed = [...callbackSprites].filter(([key]) => sprites.has(key));
        for (const [key] of shadowed) callbackSprites.delete(key);
        const effects = procedureStatements(procedure, scope, fiber, end);
        for (const [key, slot] of shadowed) callbackSprites.set(key, slot);
        return body([...bindings, ...effects]);
    }

    function coordinateClosureOwner (node) {
        while (node.parent && !ts.isFunctionLike(node)) node = node.parent;
        return node;
    }

    function declareCoordinateClosure (bar, arrow, scope) {
        if (!(bar.parent.flags & ts.NodeFlags.Const) || !ts.isIdentifier(bar.name) || bar.type ||
            scope.has(bar.name.text) || reserved.has(bar.name.text) || arrow.modifiers?.length ||
            arrow.typeParameters?.length || arrow.type && arrow.type.kind !== ts.SyntaxKind.NumberKeyword) {
            refuse(bar, 'Declare an Arcade coordinate arrow as a uniquely named local const.');
        }
        const names = new Set([bar.name.text]);
        const parameters = arrow.parameters.map(parameter => {
            const type = parameter.type?.kind === ts.SyntaxKind.NumberKeyword ? 'number' :
                parameter.type?.kind === ts.SyntaxKind.BooleanKeyword ? 'boolean' : null;
            if (!type || !ts.isIdentifier(parameter.name) || names.has(parameter.name.text) ||
                reserved.has(parameter.name.text) || parameter.dotDotDotToken || parameter.modifiers?.length ||
                parameter.questionToken && (type !== 'boolean' || parameter.initializer)) {
                refuse(parameter, 'Give Arcade coordinate arrows named number or Boolean parameters.');
            }
            const fallback = parameter.initializer;
            if (fallback && (type === 'number' ? !ts.isNumericLiteral(fallback) :
                ![ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword].includes(fallback.kind))) {
                refuse(fallback, 'Use a number or Boolean literal for an Arcade coordinate default.');
            }
            const key = parameter.name.text;
            names.add(key);
            return {key, type, optional: Boolean(parameter.questionToken), fallback};
        });
        const optional = new Set(parameters.filter(parameter => parameter.optional).map(parameter => parameter.key));
        function check (node) {
            if (ts.isFunctionLike(node) || values.isUpdate(node) || ts.isBinaryExpression(node) &&
                node.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && node.operatorToken.kind <= ts.SyntaxKind.LastAssignment) {
                refuse(node, 'Use a read-only expression in an Arcade coordinate arrow.');
            }
            if (ts.isCallExpression(node) && !(INTEGER_MATH.has(name(node.expression)) ||
                MOTION_MATH.has(name(node.expression)) || CENTER_ROUNDING.has(name(node.expression)))) {
                refuse(node, 'Use a supported numeric Math operation in an Arcade coordinate arrow.');
            }
            if (ts.isIdentifier(node) && optional.has(node.text)) {
                let condition = node;
                while (ts.isParenthesizedExpression(condition.parent)) condition = condition.parent;
                if (!ts.isConditionalExpression(condition.parent) || condition.parent.condition !== condition) {
                    refuse(node, 'Use an optional Arcade Boolean only as a conditional expression test.');
                }
            }
            ts.forEachChild(node, check);
        }
        check(arrow.body);
        const capture = new Map(scope);
        const owner = coordinateClosureOwner(bar);
        scope.set(bar.name.text, {name: bar.name.text, coordinateClosure: {arrow, parameters, capture, owner}});
        return '';
    }

    function callCoordinateClosure (form, closure, scope) {
        const {arrow, parameters, capture, owner} = closure;
        if (coordinateClosureOwner(form) !== owner) {
            refuse(form, 'Call this Arcade coordinate function within its declaring procedure or callback.');
        }
        const required = parameters.findLastIndex(parameter => !parameter.optional && !parameter.fallback) + 1;
        if (form.questionDotToken || form.typeArguments || form.arguments.length < required ||
            form.arguments.length > parameters.length) {
            refuse(form, `Expected an Arcade coordinate call with ${required} to ${parameters.length} arguments.`);
        }
        const local = new Map(capture);
        const bindings = parameters.map(({key, type, fallback}, index) => {
            const source = form.arguments[index];
            const code = source ? procedureArgument(source, type, scope).code :
                fallback ? procedureArgument(fallback, type, capture).code : 'false';
            const symbol = temporary(type);
            local.set(key, {name: key, type, symbol, mutable: false});
            return `(${symbol} = (${code}))`;
        });
        const result = values.requireType(arrow.body, values.expression(arrow.body, local), 'number');
        coordinateCalls.add(form);
        return {type: 'number', code: `(${[...bindings, result].join(', ')})`};
    }

    function localDeclaration (bar, statement, scope, fiber) {
        const arrow = bar.initializer && unwrapHandler(bar.initializer);
        if (arrow && ts.isArrowFunction(arrow) && !ts.isBlock(arrow.body)) {
            return declareCoordinateClosure(bar, arrow, scope);
        }
        const source = statement.declarationList.declarations.length === 1 ? statement : bar;
        const prompt = bar.initializer && promptCall(bar.initializer);
        if (prompt) {
            const promptScope = new Map(scope);
            const value = values.declareBinding(bar, scope, promptInitializer(prompt), true);
            if (fiber && !intervalBinding(value)) persistFiberValue(fiber, value);
            return located(source, entryPromptEffect(prompt, promptScope, fiber, value));
        }
        if (isPlayerSelector(bar.initializer)) {
            if (statement.declarationList.declarations.length !== 1) {
                refuse(bar, 'Declare the Arcade player in its own statement.');
            }
            declarePlayer(statement, scope);
            return '';
        }
        if (bar.initializer && ts.isCallExpression(bar.initializer) && scope.has('sprites') &&
            SPRITE_CREATORS.has(name(bar.initializer.expression)) && name(bar.initializer.expression).startsWith('sprites.')) {
            refuse(bar.initializer, 'Use a supported Arcade Sprite list operation on the local sprites value.');
        }
        const playerLookup = isPlayerSpriteLookup(bar.initializer);
        if (playerLookup || isStatusInitializer(bar.initializer) || isStatusLookup(bar.initializer) || isSpriteInitializer(bar.initializer)) {
            const status = isStatusInitializer(bar.initializer) || isStatusLookup(bar.initializer);
            if (!ts.isIdentifier(bar.name) ||
                scope.has(bar.name.text) || reserved.has(bar.name.text) ||
                bar.type && !['Sprite', status ? 'StatusBarSprite' : 'TextSprite'].includes(name(bar.type))) {
                refuse(statement, 'Declare one local Arcade sprite or status bar with a unique name.');
            }
            const storage = {name: bar.name.text, type: SPRITE_REFERENCE, mutable: false,
                symbol: (status ? 'arcade_local_status_' : 'arcade_local_sprite_') + spriteLocalCount++};
            const captured = !status && intervalBinding(storage);
            if (fiber && !captured) persistFiberValue(fiber, storage, 'struct arcade_sprite_ref');
            const id = storage.symbol;
            const lookup = playerLookup || isStatusLookup(bar.initializer);
            if (!lookup && !canCreateInCallback(bar.initializer)) {
                refuse(statement, 'This sprite creation is outside the callback subset.');
            }
            const symbol = `game_resolve_sprite(${id}, __FILE__, __LINE__)`;
            const init = lookup ? `${id} = ${playerLookup ? playerSprite(bar.initializer, scope) : statusLookup(bar.initializer, scope)};` :
                createSprite(bar.initializer, {managed: true, slot: id}, scope);
            scope.set(bar.name.text, captured ? storage :
                {name: bar.name.text, symbol, ref: id, type: status ? 'status' : 'sprite', mutable: false});
            const declaration = fiber || captured ? '' : lookup ? 'struct arcade_sprite_ref ' : `struct arcade_sprite_ref ${id}; `;
            return located(source, declaration + init + ` (void)${id};`);
        }
        const value = values.declareBinding(bar, scope, undefined, true);
        const type = storageType(value);
        const captured = intervalBinding(value);
        if (fiber && !captured) persistFiberValue(fiber, value);
        return located(source, `${fiber || captured ? '' : type + ' '}${value.symbol} = ${value.initializer}; (void)${value.symbol};`);
    }

    function statements (block, scope, callback = false, allowTone = false, inLoop = false, fiber = null, inSwitch = false) {
        // The supported game-over operation ends the script. A branch gets its own block.
        const finish = block.statements.findIndex(statement =>
            ts.isExpressionStatement(statement) && isFinishCall(statement.expression));
        const reachable = finish < 0 ? block.statements : block.statements.slice(0, finish + 1);
        return reachable.map((statement, index) => {
            if (ts.isVariableStatement(statement)) {
                if (statement.modifiers) refuse(statement, 'Declare local Arcade values with let or const.');
                return statement.declarationList.declarations.map(node => localDeclaration(node, statement, scope, fiber)).join('\n');
            }
            if (isLoop(statement)) return loopStatement(statement, scope, callback, fiber);
            if (ts.isReturnStatement(statement)) {
                const value = statement.expression;
                if (procedureReturn?.type) {
                    if (!value) refuse(statement, 'Return a value from this Arcade result procedure.');
                    const result = values.requireType(value, values.expression(value, scope, procedureReturn.type), procedureReturn.type);
                    return located(statement, `return ${result};`);
                }
                if (!value && procedureReturn) return located(statement, procedureReturn.exit);
                if (!value && fiber && !fiber.frame && !fiber.startup) return located(statement, 'goto arcade_script_end;');
                refuse(statement, 'Return a value only from an Arcade result procedure.');
            }
            if (ts.isBreakStatement(statement)) {
                if ((!inLoop && !inSwitch) || statement.label) refuse(statement, 'Use an unlabelled break inside an Arcade loop or switch.');
                return located(statement, 'break;');
            }
            if (ts.isContinueStatement(statement)) {
                if (!inLoop || statement.label) refuse(statement, 'Use an unlabelled continue inside an Arcade loop.');
                return located(statement, 'continue;');
            }
            if (ts.isBlock(statement)) return braced(statement, scope, callback, inLoop, fiber, inSwitch);
            if (ts.isIfStatement(statement)) {
                const condition = booleanCondition(statement.expression, scope);
                const then = braced(statement.thenStatement, scope, callback, inLoop, fiber, inSwitch);
                const otherwise = statement.elseStatement ?
                    ' else ' + braced(statement.elseStatement, scope, callback, inLoop, fiber, inSwitch) : '';
                return located(statement, `if (${condition}) ${then}${otherwise}`);
            }
            if (ts.isSwitchStatement(statement)) return switchStatement(statement, scope, callback, inLoop, fiber);
            const operation = expression(statement);
            const prompt = promptAssignment(operation);
            if (prompt) return located(statement,
                entryPromptEffect(prompt, scope, fiber, values.mutableValue(operation.left, scope)));
            if (promptCall(operation)) return located(statement, entryPromptEffect(promptCall(operation), scope, fiber));
            const speechProcedure = speechPromptProcedure(operation);
            if (speechProcedure) return located(statement, speechAfterPrompts(operation, speechProcedure, scope, fiber));
            const update = listAssignment(operation, scope) ?? assignWorldmapList(operation) ?? assignHandler(operation, scope) ?? values.assignNamespace(operation, scope) ?? values.update(operation, scope);
            if (update) return located(statement, update);
            if (ts.isBinaryExpression(operation)) {
                const visibility = playerVisibility(operation, scope);
                if (visibility) return located(statement, visibility);
                const property = setSpriteProperty(operation, scope);
                if (property) return located(statement, explicitMove(operation, property, fiber));
                if (ts.isIdentifier(operation.left)) {
                    if (operation.left.text === contact?.name) refuse(operation.left, 'Keep the callback tile location binding unchanged.');
                    const local = scope.get(operation.left.text);
                    if (local?.type === SPRITE_REFERENCE) {
                        if (!local.mutable || operation.operatorToken.kind !== ts.SyntaxKind.EqualsToken) {
                            refuse(operation, 'Assign a mutable Arcade Sprite parameter with =.');
                        }
                        return located(statement, `${local.symbol} = ${spriteArgument(operation.right, scope)};`);
                    }
                    const actor = sprites.get(operation.left.text);
                    const safeRebind = operation.right.kind === ts.SyntaxKind.NullKeyword ||
                        (isSpriteInitializer(operation.right) && name(operation.right.expression) === 'sprites.create');
                    if (callbackSprites.has(operation.left.text) ||
                        (actor && inSpriteCallback && !(actor.managed && (inDeferredOverlap || safeRebind)))) {
                        refuse(operation, 'A collision callback can change a sprite in place but cannot replace its binding.');
                    }
                    if (actor) {
                        if (!actor.mutable) refuse(operation.left, 'A const sprite binding cannot be reassigned.');
                        if (!actor.managed && !precedingDestroy(block.statements[index - 1], operation.left.text)) {
                            refuse(operation, 'Recreate a fixed-slot Arcade sprite immediately after destroying it.');
                        }
                        return located(statement, rebindSprite(operation, actor, scope));
                    }
                    return located(statement, values.assignment(operation, scope));
                }
            }
            if (ts.isCallExpression(operation)) {
                if (isPause(operation)) {
                    if (!fiber || fiber.frame) refuse(operation, 'Pause is supported in startup, controller, background and overlap scripts.');
                    const step = ++fiber.steps;
                    return located(statement, `game_fiber_pause(fiber, ${pauseMillis(operation, scope)}, ${step}); goto arcade_fiber_return;
arcade_resume_${step}:;`);
                }
                if ((fiber?.startup || fiber?.tile) && isPauseUntil(operation)) {
                    const [condition, timeout] = conditionWait(operation, scope);
                    const predicate = `${fiber.symbol}_condition_${fiber.steps + 1}`;
                    fiber.predicates.push({predicate, condition});
                    return located(statement, waitCheckpoint('', fiber, 'game_fiber_wait_until', [predicate, timeout]));
                }
                if (fiber && isDialog(operation)) {
                    const open = dialogCall(operation, 'NULL', scope);
                    return located(statement, waitCheckpoint(open, fiber, 'game_fiber_wait_for_dialog'));
                }
                if (fiber && blocksOnMusic(operation)) {
                    const step = ++fiber.steps;
                    let playback;
                    if (isMusicRest(operation)) {
                        const [duration] = call(operation, 1);
                        playback = `game_fiber_play_tone(fiber, 0, arcade_max(20, ${integerExpression(duration, scope)}), ${step}, __FILE__, __LINE__);`;
                    } else if (isLegacyTone(operation)) {
                        playback = orderedIntegers(call(operation, 2), scope, args =>
                            `game_fiber_play_tone(fiber, ${args.join(', ')}, ${step}, __FILE__, __LINE__);`);
                    } else playback = music.emit(operation, null, step, Boolean(fiber.musicUnderDialog));
                    return located(statement, `${playback} goto arcade_fiber_return;
arcade_resume_${step}:;`);
                }
                const handler = invokeHandler(operation, scope);
                if (handler) return located(statement, handler);
                const visual = visualCall(operation, scope);
                if (visual) return located(statement, explicitMove(operation, visual, fiber));
                const api = name(operation.expression);
                if (api === 'music.playTone') {
                    if (!allowTone || index !== reachable.length - 1) {
                        refuse(operation, 'Play a blocking tone from an Arcade script that can suspend.');
                    }
                    const [pitch, duration] = call(operation, 2);
                    return located(statement, `game_tone(${integer(pitch, 100, 4000)}, ${integer(duration, 1, 200)});`);
                }
                const procedure = functions.get(procedureId(operation));
                if (procedure) {
                    if (procedure.waits && !fiber) refuse(operation, 'Call a suspending Arcade procedure from a supported script.');
                    const {nodes, args} = procedureArguments(operation, procedure, scope);
                    if (!procedure.resultType && (procedure.waits || inSpriteCallback || (fiber && procedure.moves))) {
                        return located(statement, inlineProcedure(procedure, nodes, args, fiber));
                    }
                    const invocation = invokeProcedure(procedure, nodes, args);
                    return located(statement, invocation + '; if (game_has_ended()) goto arcade_script_end;');
                }
            }
            refuse(operation, 'A callback can move the sprite and end with one literal tone. This Arcade operation is outside the value subset.');
        });
    }

    function switchStatement (statement, scope, callback, inLoop, fiber) {
        const discriminant = integerExpression(statement.expression, scope);
        const labels = new Set();
        const switchId = nextSwitch++;
        const clauseLabel = index => `arcade_switch_${switchId}_${index}`;
        const clauses = statement.caseBlock.clauses.map((clause, index, list) => {
            let label = 'default';
            if (ts.isCaseClause(clause)) {
                const term = unwrapHandler(clause.expression);
                const negative = ts.isPrefixUnaryExpression(term) && term.operator === ts.SyntaxKind.MinusToken &&
                    ts.isNumericLiteral(term.operand);
                const number = ts.isNumericLiteral(term) || negative ? integer(term, -2147483648, 2147483647) :
                    numericEnumMember(term, scope);
                if (number === undefined) refuse(term, 'Use a signed integer literal or numeric enum member as an Arcade case.');
                label = 'case ' + (number === -2147483648 ? 'INT32_MIN' : number);
            }
            if (labels.has(label)) refuse(clause, 'Use unique Arcade switch cases and at most one default.');
            labels.add(label);
            const declaration = clause.statements.find(ts.isVariableStatement);
            if (declaration) refuse(declaration, 'Place an Arcade switch case declaration inside braces.');
            const effects = statements(clause, new Map(scope), callback, false, inLoop, fiber, true);
            // Give fallthrough an explicit destination so C compilers can retain source lines
            // on both sides of the edge without treating it as accidental fallthrough.
            if (index && (statementListFlow(list[index - 1].statements) & flowNext)) {
                effects.unshift(`${clauseLabel(index)}:;`);
            }
            if (index + 1 < list.length && (statementListFlow(clause.statements) & flowNext)) {
                effects.push(`goto ${clauseLabel(index + 1)};`);
            }
            return located(clause, `${label}: ${body(effects)}`);
        });
        if (guardedEnumSwitches.has(statement)) clauses.push('default: arcade_invalid_enum_case(__FILE__, __LINE__);');
        return located(statement, `switch (${discriminant}) ${body(clauses)}`);
    }

    function braced (block, scope, callback, inLoop, fiber, inSwitch = false) {
        const branch = ts.isBlock(block) ? block : {statements: [block]};
        return body(statements(branch, new Map(scope), callback, false, inLoop, fiber, inSwitch));
    }

    function body (lines) {
        return `{\n${lines.map(line => '    ' + line).join('\n')}\n}`;
    }
    const cleanup = lines => lines.some(line => /goto arcade_script_end;\s*(?:\n|$)/.test(line)) ? ['arcade_script_end:;'] : [];
    // Startup work shares a counter across pauses. An event dispatched from startup gets its own counter.
    const beginLoopBudget = (startup = false) => [
        'unsigned *arcade_previous_loop_budget = arcade_loop_budget;',
        ...(startup ? ['arcade_loop_budget = &arcade_startup_loop_budget;'] : [
            'unsigned arcade_event_loop_budget = ARCADE_LOOP_LIMIT;',
            'if (!arcade_loop_budget || arcade_loop_budget == &arcade_startup_loop_budget) arcade_loop_budget = &arcade_event_loop_budget;'
        ])
    ];
    const restoreLoopBudget = 'arcade_loop_budget = arcade_previous_loop_budget;';
    const dispatch = (lines, startup = false) => [
        'if (game_has_ended()) return;',
        ...beginLoopBudget(startup),
        ...lines,
        ...cleanup(lines),
        restoreLoopBudget
    ];
    const functionSignature = (name, parameters, resultType, declaration = false) => {
        const types = parameters.map(({type, symbol}) => declaration ? values.cType(type) : `${values.cType(type)} ${symbol}`);
        return `${resultType ? values.cType(resultType) : 'void'} ${name}(${types.join(', ') || 'void'})`;
    };
    const functionCode = (name, lines, parameters = [], resultType = null) =>
        `${functionSignature(name, parameters, resultType)} ${body(lines)}`;
    const declared = [...globals.values()].filter(value => value.type !== 'player')
        .map(value => `static ${values.cType(value.type)} ${value.symbol};`);
    const synchronousProcedures = [...procedureEffect.keys()].map(id => functions.get(id)).filter(procedure => !procedure.waits);
    const procedureSignatures = synchronousProcedures.map(({symbol, parameters, resultType}) =>
        `${functionSignature(symbol, parameters, resultType, true)};`);
    const procedures = synchronousProcedures.map(procedure => {
        const effects = procedureStatements(procedure, new Map(procedure.scope));
        const end = cleanup(effects);
        if (end.length && procedure.resultType) {
            const type = procedure.resultType;
            const fallback = type === 'boolean' ? 'false' :
                type === 'text' ? '(struct arcade_text_value){0}' :
                    type === IMAGE_REFERENCE || usesListStorage(type) ? 'NULL' : '0';
            end.push(`return ${fallback};`);
        }
        return functionCode(procedure.symbol, [
            ...procedure.parameters.map(value => `(void)${value.symbol};`),
            ...effects, ...end
        ], procedure.parameters, procedure.resultType);
    });
    const changesTilemap = containsOperation(file, node => ts.isCallExpression(node) &&
        ['tiles.setCurrentTilemap', 'tiles.setTilemap', 'tiles.loadMap'].includes(name(node.expression)));

    const modalCompatibleCalls = new Set([
        'music.tonePlayable', 'music.melodyPlayable', 'music.createSong', 'music.createSoundEffect',
        'scene.backgroundColor', 'scene.setBackgroundColor', 'scene.setBackgroundImage', 'scene.addBackgroundLayer',
        'scene.centerCameraAt', 'scene.cameraFollowSprite', 'scene.cameraProperty', 'scene.cameraLeft', 'scene.cameraTop',
        'scene.cameraShake',
        'animation.runImageAnimation', 'animation.runMovementAnimation', 'animation.animationPresets', 'animation.stopAnimation',
        'sprites.onCreated', 'sprites.onDestroyed', 'sprites.allOfKind',
        'game.setDialogTextColor', 'game.setDialogFrame', 'game.setDialogCursor'
    ]);

    // A PXT dialog substitutes the current scene while keeping the parent
    // visible. Only allow effects whose dialog-scene ownership is modeled.
    function canResumeMusicUnderDialog (blocks) {
        if (authoredFinish || changesTilemap || wallHits.length || tileOverlaps.length || overlaps.length ||
            statusEvents.length || infoEvents.length) return false;
        return blocks.every(block => !containsOperation(block, node => {
            if (ts.isCallExpression(node)) {
                const api = name(node.expression);
                if (SPRITE_CREATORS.has(api) && api !== 'statusbars.create') {
                    const parent = node.parent;
                    const initializer = ts.isVariableDeclaration(parent) && parent.initializer === node;
                    const assignment = ts.isBinaryExpression(parent) && parent.right === node &&
                        parent.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isIdentifier(parent.left);
                    return !ts.isExpressionStatement(parent) && !initializer && !assignment;
                }
                if (api === 'sprites.destroyAllSpritesOfKind' || api === 'sprites.destroy') return node.arguments.length !== 1;
                if (ts.isPropertyAccessExpression(node.expression)) {
                    const member = node.expression.name.text;
                    if (member === 'setPosition' || member === 'setKind') return false;
                    if (member === 'destroy') return node.arguments.length !== 0;
                }
                return !isDialog(node) && !blocksOnMusic(node) && !modalCompatibleCalls.has(api);
            }
            if (!ts.isBinaryExpression(node) || !ASSIGN_MODE.has(node.operatorToken.kind) ||
                !ts.isPropertyAccessExpression(node.left)) return false;
            return !['x', 'y'].includes(node.left.name.text);
        }));
    }

    const frameBlocks = [...frameRegistrations.values()].map(({block}) => block);
    const frameCanSuspend = frameBlocks.some(block =>
        containsOperation(block, node => isEntryPrompt(node) || isDialog(node) || blocksOnMusic(node) ||
            nestedProcedureWait(node) || (tileWaits && maySuspendOnMotion(node))));
    const frameFiber = frameCanSuspend ? {fields: [], steps: 0, frame: true,
        musicUnderDialog: canResumeMusicUnderDialog(frameBlocks)} : null;
    const frameCursor = {symbol: 'frame_cursor'};
    if (frameFiber && frameRegistrations.size) persistFiberValue(frameFiber, frameCursor, 'unsigned');
    const frameBranches = new Map();
    function lowerFrameBranch ({site, block, procedure, capture}) {
        if (procedure) return `case ${site}: ${body([inlineProcedure(procedure, [], [], frameFiber), 'break;'])}`;
        const scope = new Map(globals), setup = [];
        if (capture) {
            const context = {symbol: `interval_context_${site}`};
            const type = `struct ${capture.type} *`;
            if (frameFiber) persistFiberValue(frameFiber, context, type);
            setup.push(`${frameFiber ? '' : type}${context.symbol} = game_frame_callback_locals(${frameCursor.symbol});`);
            installCapturedBindings(scope, capture, context.symbol);
        }
        const previous = procedureReturn, end = `arcade_frame_callback_return_${site}`;
        procedureReturn = {type: null, exit: `goto ${end};`};
        let lines;
        try {
            lines = statements(block, scope, true, false, false, frameFiber);
        } finally {
            procedureReturn = previous;
        }
        if (lines.some(line => line.includes(`goto ${end};`))) lines.push(`${end}:;`);
        return `case ${site}: ${body([...setup, ...lines, 'break;'])}`;
    }

    const fiberStep = (fiber, symbol, effects, setup = []) => {
        const locals = `${symbol}_locals`;
        const steps = Array.from({length: fiber.steps}, (_, index) =>
            `case ${index + 1}: goto arcade_resume_${index + 1};`);
        return [
            ...(fiber.fields.length ? [`struct ${locals} ${body(fiber.fields)};`] : []),
            ...(fiber.predicates || []).map(({predicate, condition}) =>
                `static bool ${predicate}(const struct arcade_fiber *fiber) ${body([
                    ...(condition.includes('locals->') ?
                        [`const struct ${locals} *locals = game_fiber_locals(fiber);`] : ['(void)fiber;']),
                    `return ${condition};`
                ])}`),
            `static void ${symbol}_step(struct arcade_fiber *fiber) ${body([
                ...setup,
                ...(fiber.fields.length ? [`struct ${locals} *locals = game_fiber_locals(fiber); (void)locals;`] : []),
                ...(fiber.spriteFields ? [
                    `static const size_t sprite_offsets[] = {${fiber.spriteFields.map(field => `offsetof(struct ${locals}, ${field})`).join(', ')}};`,
                    `game_track_fiber_sprites(fiber, sprite_offsets, ${fiber.spriteFields.length});`
                ] : []),
                ...(fiber.imageFields ? [
                    `static const size_t image_offsets[] = {${fiber.imageFields.map(field => `offsetof(struct ${locals}, ${field})`).join(', ')}};`,
                    `game_track_fiber_images(fiber, image_offsets, ${fiber.imageFields.length});`
                ] : []),
                ...(fiber.listFields ? [
                    `static const size_t list_offsets[] = {${fiber.listFields.map(field => `offsetof(struct ${locals}, ${field})`).join(', ')}};`,
                    `game_track_fiber_lists(fiber, list_offsets, ${fiber.listFields.length});`
                ] : []),
                ...(fiber.workerFields ? [
                    `static const size_t worker_offsets[] = {${fiber.workerFields.map(field => `offsetof(struct ${locals}, ${field})`).join(', ')}};`,
                    `game_track_fiber_workers(fiber, worker_offsets, ${fiber.workerFields.length});`
                ] : []),
                ...(fiber.contextFields ? [
                    `static const size_t context_offsets[] = {${fiber.contextFields.map(field => `offsetof(struct ${locals}, ${field})`).join(', ')}};`,
                    `game_track_fiber_contexts(fiber, context_offsets, ${fiber.contextFields.length});`
                ] : []),
                ...beginLoopBudget(fiber.startup),
                ...(steps.length ? [`switch (game_fiber_step(fiber)) ${body([...steps, 'default: break;'])}`] : []),
                ...effects,
                ...(effects.some(line => line.includes('goto arcade_script_end;')) ? ['arcade_script_end:;'] : []),
                restoreLoopBudget,
                'game_fiber_complete(fiber);',
                ...(steps.length ? ['return;', 'arcade_fiber_return:;', restoreLoopBudget] : [])
            ])}`
        ];
    };
    const generatedFrame = () => {
        const branches = [...frameRegistrations.values()].filter(({site}) => frameBranches.has(site))
            .map(({site}) => frameBranches.get(site));
        const frame = branches.length ? [
            `${frameFiber ? '' : 'unsigned '}${frameCursor.symbol} = 0;`,
            `for (;;) ${body([`switch (game_next_frame_callback(&${frameCursor.symbol}, millis)) ${body([
                ...branches, 'default: goto arcade_frame_callbacks_done;'
            ])}`])}`,
            'arcade_frame_callbacks_done:;'
        ] : ['(void)millis;'];
        if (!frameFiber) return [`void arcade_tick(uint64_t millis) ${body(dispatch(frame))}`];
        const withLocals = frameFiber.fields.length > 0;
        return [
            ...fiberStep(frameFiber, 'arcade_frame', frame, ['const uint64_t millis = game_runtime_ms();']),
            `void arcade_tick(uint64_t millis) ${body([
                '(void)millis;',
                ...(withLocals ? [
                    'static struct arcade_frame_locals locals;',
                    'locals = (struct arcade_frame_locals){0};'
                ] : []),
                `game_start_frame_script(arcade_frame_step, ${withLocals ? '&locals' : 'NULL'});`
            ])}`
        ];
    };
    const lowerFiber = (block, symbol, allowTone, scope = globals) => {
        const fiber = {fields: [], steps: 0, musicUnderDialog: canResumeMusicUnderDialog([block])};
        const effects = statements(block, new Map(scope), true, allowTone, false, fiber);
        return [
            ...fiberStep(fiber, symbol, effects),
            `static void ${symbol}_start(bool repeat, bool immediate) ${body([
                `game_start_fiber(${symbol}_step, ${fiber.fields.length ? 'sizeof(struct ' + symbol + '_locals)' : 0}, repeat, immediate);`
            ])}`
        ];
    };
    const generatedBackground = [], backgroundDeclarations = [];
    function lowerBackground ({block, symbol, capture, procedure, asValue}) {
        const fiber = {fields: [], steps: 0, musicUnderDialog: canResumeMusicUnderDialog([block])};
        const scope = new Map(globals), setup = [];
        if (capture) {
            installCapturedBindings(scope, capture, 'capture');
            setup.push(`struct ${capture.type} *capture = game_fiber_callback_locals(fiber);`);
        }
        const previous = procedureReturn;
        procedureReturn = {type: null, exit: 'goto arcade_script_end;'};
        let effects;
        try {
            effects = procedure ?
                [procedure.waits || procedure.moves ? inlineProcedure(procedure, [], [], fiber) : `${procedure.symbol}();`] :
                statements(block, scope, true, false, false, fiber);
        } finally {
            procedureReturn = previous;
        }
        const size = fiber.fields.length ? `sizeof(struct ${symbol}_locals)` : '0';
        if (asValue) {
            backgroundDeclarations.push(`static struct arcade_worker ${symbol}_worker(void *capture);`);
            generatedBackground.push(...fiberStep(fiber, symbol, effects, setup),
                `static struct arcade_worker ${symbol}_worker(void *capture) {
    return (struct arcade_worker){.run = ${symbol}_step, .local_size = ${size}, .capture = capture};
}`);
            return;
        }
        const params = capture ? 'bool repeat, void *capture' : 'bool repeat, bool immediate';
        const start = capture ? `game_start_captured_fiber(${symbol}_step, ${size}, repeat, capture);` :
            `game_start_fiber(${symbol}_step, ${size}, repeat, immediate);`;
        backgroundDeclarations.push(`static void ${symbol}_start(${params});`);
        generatedBackground.push(...fiberStep(fiber, symbol, effects, setup),
            `static void ${symbol}_start(${params}) ${body([start])}`);
    }
    const lowerButton = event => {
        const symbol = 'arcade_' + event;
        const handler = handlers.get(event);
        if (!handler) return [functionCode(symbol, [])];
        const scope = new Map(globals);
        if (handler.parameter) {
            if (scope.has(handler.parameter.text) || reserved.has(handler.parameter.text)) {
                refuse(handler.parameter, 'Choose a unique multiplayer callback player name.');
            }
            scope.set(handler.parameter.text, {type: 'player', player: handler.player});
        }
        const last = handler.block.statements.at(-1);
        const finalCall = last && ts.isExpressionStatement(last) ? last.expression : null;
        // A short literal final tone retains the original direct playback path.
        const terminalTone = finalCall && isLegacyTone(finalCall) && finalCall.arguments.length === 2 &&
            finalCall.arguments.every(ts.isNumericLiteral) &&
            Number(finalCall.arguments[0].text) >= 100 && Number(finalCall.arguments[0].text) <= 4000 &&
            Number(finalCall.arguments[1].text) >= 1 && Number(finalCall.arguments[1].text) <= 200 ? finalCall : null;
        const explicitMotion = tileWaits && containsOperation(handler.block, maySuspendOnMotion);
        if (containsPause(handler.block) || containsOperation(handler.block, isEntryPrompt) || explicitMotion ||
            containsOperation(handler.block, node => (node !== terminalTone && blocksOnMusic(node)) || nestedProcedureWait(node))) {
            const internal = symbol + '_fiber';
            return [...lowerFiber(handler.block, internal, true, scope), functionCode(symbol, [
                'if (game_has_ended()) return;',
                ...(handler.ready ? [`if (!${handler.ready}) return;`] : []),
                `${internal}_start(false, true);`
            ])];
        }
        const segments = [];
        let current = [];
        for (const statement of handler.block.statements) {
            if (ts.isExpressionStatement(statement) && ts.isCallExpression(statement.expression) && suspends(statement.expression)) {
                if (current.some(ts.isVariableStatement)) {
                    refuse(statement, 'Declare button callback locals after a blocking dialog, or use global state.');
                }
                const resume = symbol + '_resume_' + segments.length;
                segments.push({current, resume, statement});
                current = [];
            } else current.push(statement);
        }
        const effects = (list, allowTone) => statements({statements: list}, new Map(scope), true, allowTone);
        const active = handler.ready ? [`if (!${handler.ready}) return;`] : [];
        if (!segments.length) return [functionCode(symbol, [...active, ...dispatch(effects(current, true))])];
        const entry = symbol + '_entry';
        const queue = symbol + '_queue';
        const code = [
            `static struct arcade_button_queue ${queue};`,
            `static void ${entry}(void);`,
            'static ' + functionCode(segments.at(-1).resume, [
                ...dispatch(effects(current, true)),
                `if (game_button_event_continue(&${queue})) ${entry}();`
            ])
        ];
        for (let index = segments.length - 1; index >= 0; index--) {
            const {current: preceding, resume, statement} = segments[index];
            code.push('static ' + functionCode(segments[index - 1]?.resume || entry, dispatch([
                ...effects(preceding, false), located(statement, suspensionCall(statement.expression, resume, scope))
            ])));
        }
        code.push(functionCode(symbol, [...active, `if (game_button_event_enter(&${queue})) ${entry}();`]));
        return code;
    };
    const primaryEvents = [...BUTTONS.values()].flatMap(button => [button, button + '_released']);
    const playerEvents = [...handlers.keys()].filter(event => event.startsWith('player'));
    const primaryRepeats = [...BUTTONS.values()].map(button => button + '_repeated')
        .filter(event => handlers.has(event));
    const controllerHandlers = [...primaryEvents, ...primaryRepeats, ...playerEvents].flatMap(lowerButton);
    const playerRows = [];
    for (let player = 1; player <= 4; player++) {
        const prefix = `player${player}_`;
        const fields = [];
        for (const [field, suffix] of [['pressed', ''], ['released', '_released'], ['repeated', '_repeated']]) {
            const buttonPrefix = player === 1 && field === 'repeated' ? '' : prefix;
            const events = [...CONTROLLER_BUTTONS.values()].filter(button => handlers.has(buttonPrefix + button + suffix));
            if (events.length) fields.push(`.${field} = {${events.map(button =>
                `[ARCADE_BUTTON_${button.toUpperCase()}] = arcade_${buttonPrefix + button + suffix}`).join(', ')}}`);
        }
        if (player === 1 && handlers.has('any_button_repeated')) fields.push('.any_repeated = arcade_any_button_repeated');
        for (const event of ['connected', 'disconnected']) {
            if (handlers.has(prefix + event)) fields.push(`.${event} = arcade_${prefix + event}`);
        }
        if (fields.length) playerRows.push(`    [${player - 1}] = {${fields.join(', ')}}`);
    }
    const controllerTable = playerRows.length ? `{\n${playerRows.join(',\n')}\n}` : '{0}';
    const conflictingCallbackName = (key, sprite) =>
        callbackSprites.has(key) || globals.has(key) || (reserved.has(key) && !(sprite && sprites.has(key)));
    const clearCallbackSprites = () => {
        for (const key of callbackSprites.keys()) {
            if (!sprites.has(key)) reserved.delete(key);
        }
        callbackSprites.clear();
    };
    const spriteCallback = (definition, symbol, deferred = false, status = false) => {
        const resumes = deferred && containsOperation(definition.body, node =>
            isPause(node) || isEntryPrompt(node) || isDialog(node) || blocksOnMusic(node) ||
            nestedProcedureWait(node) || (tileWaits && maySuspendOnMotion(node)));
        const fiber = resumes ? {fields: [], steps: 0, musicUnderDialog: canResumeMusicUnderDialog([definition.body])} : null;
        const slots = definition.parameters.map((parameter, index) => {
            const id = parameter.name;
            if (!ts.isIdentifier(id) || parameter.dotDotDotToken || parameter.questionToken ||
                parameter.initializer || parameter.modifiers || (parameter.type && name(parameter.type) !== (status ? 'StatusBarSprite' : 'Sprite')) ||
                conflictingCallbackName(id.text, true)) {
                refuse(parameter, 'Give each callback parameter a unique sprite name.');
            }
            const slot = 'actor_' + index;
            reserved.add(id.text);
            callbackSprites.set(id.text, resumes ? `game_overlap_actor(fiber, ${index})` : slot);
            if (status) statusCallbackNames.add(id.text);
            return slot;
        });
        inSpriteCallback = true;
        inDeferredOverlap = deferred;
        const effects = statements(definition.body, new Map(globals), true, false, false, fiber);
        inDeferredOverlap = false;
        inSpriteCallback = false;
        clearCallbackSprites();
        statusCallbackNames.clear();
        const header = 'static void ' + symbol + '(' + slots.map(slot => 'unsigned ' + slot).join(', ') + ') ';
        if (!resumes) return [header + body(dispatch([...slots.map(slot => '(void)' + slot + ';'), ...effects]))];
        const size = fiber.fields.length ? `sizeof(struct ${symbol}_locals)` : 0;
        return [...fiberStep(fiber, symbol, effects),
            header + body([`game_start_overlap_script(${symbol}_step, ${size}, actor_0, actor_1);`])];
    };
    const hudHandlers = infoEvents.map(({callback, symbol}) => 'static ' +
        functionCode(symbol, dispatch(statements(callback.body, new Map(globals), true))));
    const statusHandlers = statusEvents.flatMap(({callback, symbol}) => spriteCallback(callback, symbol, false, true));
    const overlapHandlers = overlaps.flatMap(({callback, symbol, registration}) => {
        if (!startupMaySuspend) start.push(registration);
        return spriteCallback(callback, symbol, true);
    });
    const locationCallback = (handler, kind, prefix, slot, fiber = null) => {
        contact = {kind, prefix, spriteSlot: slot};
        for (const [index, parameter] of handler.callback.parameters.entries()) {
            const id = parameter.name;
            const type = index === 0 ? 'Sprite' : 'tiles.Location';
            if (!ts.isIdentifier(id) || parameter.dotDotDotToken || parameter.questionToken ||
                parameter.initializer || parameter.modifiers || (parameter.type && name(parameter.type) !== type) ||
                conflictingCallbackName(id.text, index === 0)) {
                refuse(parameter, `Give the ${kind} sprite and location distinct parameter names.`);
            }
            reserved.add(id.text);
            if (index === 0) callbackSprites.set(id.text, slot);
            else contact.name = id.text;
        }
        inSpriteCallback = true;
        const scope = new Map(globals);
        const effects = statements(handler.callback.body, scope, true, false, false, fiber);
        inSpriteCallback = false;
        if (contact.name) reserved.delete(contact.name);
        clearCallbackSprites();
        contact = null;
        return effects;
    };
    const contactHandlers = (handlers, kind, prefix) => handlers.flatMap(handler => {
        if (!startupMaySuspend) start.push(handler.registration);
        const {symbol} = handler;
        const [slot, column, row] = ['slot', 'column', 'row'].map(member => `${prefix}_${member}`);
        const header = `static void ${symbol}(unsigned ${slot}, int32_t ${column}, int32_t ${row})`;
        const block = handler.callback.body;
        if (kind !== 'tile overlap' ||
            !containsOperation(block, node => waitsInTileHandler(node) || nestedProcedureWait(node) ||
                (tileWaits && maySuspendOnMotion(node)))) {
            const effects = locationCallback(handler, kind, prefix, slot);
            return [header + ' ' + body(dispatch([
                `(void)${slot};`, `(void)${column};`, `(void)${row};`, ...effects
            ]))];
        }

        const fiber = {
            tile: true, symbol, predicates: [],
            fields: ['struct arcade_sprite_ref contact_sprite;', 'int32_t contact_column;', 'int32_t contact_row;'],
            spriteFields: ['contact_sprite'],
            steps: 0
        };
        const actor = 'game_resolve_contact_sprite(locals->contact_sprite, __FILE__, __LINE__)';
        const effects = locationCallback(handler, kind, 'locals->contact', actor, fiber);
        const locals = `${symbol}_locals`;
        return [
            ...fiberStep(fiber, symbol, effects),
            header + ' ' + body([
                `const struct ${locals} locals = {`,
                `    .contact_sprite = game_capture_sprite(${slot}), .contact_column = ${column}, .contact_row = ${row}`,
                '};',
                `game_start_tile_script(${symbol}_step, &locals, sizeof locals);`
            ])
        ];
    });
    const wallHandlers = contactHandlers(wallHits, 'wall', 'wall');
    const tileHandlers = contactHandlers(tileOverlaps, 'tile overlap', 'tile');
    const startupContinuationSafety = new Map();
    if (startupWaits.some(wait => wait.script)) {
        let safe = true;
        for (let index = file.statements.length - 1; index >= 0; index--) {
            const statement = file.statements[index];
            startupContinuationSafety.set(statement, safe);
            if (!ts.isFunctionDeclaration(statement) && !ts.isModuleDeclaration(statement)) {
                safe = safe && canResumeMusicUnderDialog([statement]);
            }
        }
    }
    const startup = startupWaits.map(({resume, next, beginScore, script}, index) => {
        const code = ['static ' + functionCode(resume, dispatch([
            ...(beginScore ? [beginScore] : []),
            ...start.slice(next, startupWaits[index + 1]?.next)
        ], true))];
        if (script) {
            const {symbol, statement, scope, binding} = script;
            const continueUnderDialog = startupContinuationSafety.get(statement);
            const fiber = {fields: [], steps: 0, startup: true, symbol, predicates: [],
                musicUnderDialog: canResumeMusicUnderDialog([statement])};
            const effects = binding ? [located(statement, entryPromptEffect(
                promptCall(statement.declarationList.declarations[0].initializer), scope, fiber, binding))] :
                statements({statements: [statement]}, scope, true, false, false, fiber);
            const locals = `${symbol}_locals`;
            code.push(...fiberStep(fiber, symbol, effects), 'static ' + functionCode(symbol + '_start', [
                ...(fiber.fields.length ? [
                    `static struct ${locals} locals;`,
                    `locals = (struct ${locals}){0};`
                ] : []),
                `game_start_startup_script(${symbol}_step, ${fiber.fields.length ? '&locals' : 'NULL'}, ${resume}, ${continueUnderDialog});`
            ]));
        }
        return code;
    }).reverse().flat();
    const lifecycleHandlers = [], timerDeclarations = [], timerCode = [];
    const compiledHandlers = new Map();
    const compiledTimers = new Set();
    // Lowering one callback may discover another registration.
    const backgroundEntries = backgroundFibers.values();
    for (let nextLifecycle = 0, nextBackground = 0;;) {
        if (nextBackground < backgroundFibers.size) {
            lowerBackground(backgroundEntries.next().value);
            nextBackground++;
            continue;
        }
        if (nextLifecycle < spriteEvents.length) {
            const {callback, symbol} = spriteEvents[nextLifecycle++];
            lifecycleHandlers.push(...spriteCallback(callback, symbol));
            continue;
        }
        const interval = [...frameRegistrations.values()].find(entry => entry.emitted && !frameBranches.has(entry.site));
        if (interval) {
            frameBranches.set(interval.site, lowerFrameBranch(interval));
            continue;
        }
        const timer = [...timerCallbacks.values()].find(candidate => !compiledTimers.has(candidate));
        if (!timer) {
            const handler = [...inlineHandlers.values()].find(candidate => !compiledHandlers.has(candidate.symbol));
            if (!handler) break;
            const scope = new Map(globals);
            const params = handler.definition.parameters.map(param => values.parameter(param, scope, 'number', globals));
            const lines = procedureStatements(handler, scope);
            compiledHandlers.set(handler.symbol, 'static ' + functionCode(handler.symbol, [
                ...params.map(param => `(void)${param.symbol};`), ...lines, ...cleanup(lines)
            ], params));
            continue;
        }
        compiledTimers.add(timer);
        const {callback, method, symbol} = timer;
        const fiber = {fields: [], steps: 0, musicUnderDialog: true};
        if (method === 'timeout') {
            const scope = new Map(globals);
            const context = symbol + '_capture';
            const captures = timer.captures.map((name, index) => {
                const field = 'sprite_' + index;
                scope.set(name, {name, type: SPRITE_REFERENCE, symbol: 'capture->' + field, mutable: false});
                return field;
            });
            const setup = captures.length ?
                [`const struct ${context} *capture = game_fiber_callback_locals(fiber);`] : [];
            const effects = statements(callback.body, scope, true, false, false, fiber);
            const size = fiber.fields.length ? `sizeof(struct ${symbol}_locals)` : '0';
            const params = ['double delay', ...captures.map(field => `struct arcade_sprite_ref ${field}`)].join(', ');
            timerDeclarations.push(`static void ${symbol}_schedule(${params});`);
            const captureDefinitions = captures.length ? [
                `struct ${context} ${body(captures.map(field => `struct arcade_sprite_ref ${field};`))};`,
                `static const size_t ${context}_offsets[] = {${captures.map(field => `offsetof(struct ${context}, ${field})`).join(', ')}};`,
                `static const struct arcade_callback_roots ${context}_roots = {.sprite_offsets = ${context}_offsets, .sprite_count = ${captures.length}};`
            ] : [];
            timerCode.push(...captureDefinitions, ...fiberStep(fiber, symbol, effects, setup),
                `static void ${symbol}_schedule(${params}) ${body([
                    ...(captures.length ? [`struct ${context} capture = {${captures.join(', ')}};`] : []),
                    `game_schedule_timeout(${symbol}_step, ${size}, delay, ${captures.length ?
                        `&capture, sizeof(capture), &${context}_roots` : 'NULL, 0, NULL'});`
                ])}`);
            continue;
        }
        const effects = statements(callback.body, new Map(globals), true, false, false, fiber);
        const throttle = method === 'throttle';
        if (throttle && fiber.steps) refuse(callback, 'Use a throttle callback that completes without waiting.');
        const state = throttle ? 'uint64_t *state' : 'struct arcade_fiber **state';
        const size = fiber.fields.length ? 'sizeof(struct ' + symbol + '_locals)' : '0';
        const schedule = throttle ? 'game_throttle_timer' : 'game_schedule_timer';
        timerDeclarations.push(`static void ${symbol}_schedule(int32_t delay, ${state});`);
        timerCode.push(...fiberStep(fiber, symbol, effects), `static void ${symbol}_schedule(int32_t delay, ${state}) ${body([
            `${schedule}(${symbol}_step, ${size}, delay, state);`
        ])}`);
    }
    const frameCode = generatedFrame();
    const lifecycleDeclarations = spriteEvents.map(({symbol}) => `static void ${symbol}(unsigned);`);
    const timerKeys = [
        ...[...debounceKeys.values()].map(symbol => `static struct arcade_fiber *${symbol};`),
        ...[...throttleKeys.values()].map(symbol => `static uint64_t ${symbol};`)
    ];
    function renderStatement (node) {
        const scope = globals;
        const readOnly = expression => {
            if (containsOperation(expression, child => ts.isCallExpression(child) ||
                values.isUpdate(child) || ts.isBinaryExpression(child) &&
                child.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
                child.operatorToken.kind <= ts.SyntaxKind.LastAssignment)) {
                refuse(expression, 'Use side-effect-free Arcade paint expressions.');
            }
        };
        if (ts.isBlock(node)) return body(node.statements.map(renderStatement));
        if (ts.isIfStatement(node)) {
            readOnly(node.expression);
            const test = booleanCondition(node.expression, scope);
            return `if (${test}) ${body([renderStatement(node.thenStatement)])}` +
                (node.elseStatement ? ` else ${body([renderStatement(node.elseStatement)])}` : '');
        }
        if (!ts.isExpressionStatement(node) || !ts.isCallExpression(node.expression) || scope.has('screen')) {
            refuse(node, 'Draw with screen.fill, screen.fillRect or screen.print inside an Arcade paint callback.');
        }
        const form = node.expression;
        const api = name(form.expression);
        for (const operand of form.arguments) readOnly(operand);
        const integer = operand => coordinateOperand(operand, scope) ?
            `game_to_int32(${coordinateExpression(operand, scope)})` : integerExpression(operand, scope);
        let effect;
        if (api === 'screen.fill') {
            const [color] = call(form, 1);
            effect = `game_render_fill(target, 0, 0, 160, 120, ${integer(color)});`;
        } else if (api === 'screen.fillRect') {
            effect = `game_render_fill(target, ${call(form, 5).map(integer).join(', ')});`;
        } else if (api === 'screen.print' && form.arguments.length >= 3 && form.arguments.length <= 4) {
            const [message, x, y, color] = call(form, form.arguments.length);
            const text = textSpriteArgument(message, scope);
            const print = `game_render_print(target, ${text.code}, ${integer(x)}, ${integer(y)}, ${color ? integer(color) : 1});`;
            effect = text.setup ? body([text.setup, print]) : print;
        } else {
            refuse(form, 'Use screen.fill, screen.fillRect or screen.print with the default font in an Arcade paint callback.');
        }
        return located(node, effect);
    }
    const renderDefinitions = renderCallbacks.map(({symbol, callback}) =>
        `static void ${symbol}(void *target) ${body(['(void)target;', renderStatement(callback.body)])}`);
    const glyphs = emitDialogGlyphs(dialogCodes);
    const registerGlyphs = glyphs ?
        ['game_set_dialog_glyphs(arcade_dialog_glyphs, sizeof(arcade_dialog_glyphs) / sizeof(*arcade_dialog_glyphs));'] : [];
    const trackSpriteBindings = spriteBindingRoots.length ?
        [`static const struct arcade_sprite_ref *const sprite_bindings[] = {${spriteBindingRoots.join(', ')}};`,
            `game_track_sprite_bindings(sprite_bindings, ${spriteBindingRoots.length});`] : [];
    const imageRoots = [...namespaceImageRoots,
        ...[...globals.values()].filter(value => value.type === IMAGE_REFERENCE).map(value => value.symbol),
        ...sourceImageBindings.values()];
    const trackImageBindings = imageRoots.length ? [
        `static const struct arcade_image *const *const image_bindings[] = {${imageRoots.map(symbol => '&' + symbol).join(', ')}};`,
        `game_track_image_bindings(image_bindings, ${imageRoots.length});`
    ] : [];
    const listRoots = [...namespaceListRoots,
        ...[...globals.values()].filter(value => usesListStorage(value.type)).map(value => value.symbol)];
    const trackLists = listRoots.length ? [
        `static struct arcade_list *const *const lists[] = {${listRoots.map(symbol => '&' + symbol).join(', ')}};`,
        `game_track_lists(lists, ${listRoots.length});`
    ] : [];
    const finishDefaults = authoredFinish || hasImplicitFinish(file) ? music.finishDefaults(file) : [];
    startup.push(functionCode('arcade_start', dispatch([
        'arcade_startup_loop_budget = ARCADE_STARTUP_LOOP_LIMIT;',
        ...trackSpriteBindings, ...trackImageBindings, ...trackLists, ...registerGlyphs, ...finishDefaults, ...start.slice(0, startupWaits[0]?.next)
    ], true)));
    const hasEntryPoint = Boolean(start.length > inertNamespaceStores || handlers.size ||
        overlaps.length || wallHits.length || tileOverlaps.length || statusEvents.length || infoEvents.length);
    // A handler may replace its slot. Dispatching another handler could re-enter a
    // procedure while its generated argument temporaries are still live.
    for (const id of procedureEffect.keys()) {
        const procedure = functions.get(id);
        procedure.dispatchesHandler ||= [...procedureEffect.get(id).callees].some(callee =>
            functions.get(callee).dispatchesHandler);
    }
    const rejectNestedHandlerDispatch = procedure => {
        if (procedure.dispatchesHandler) refuse(procedure.definition, 'An Arcade namespace handler cannot dispatch another handler.');
    };
    for (const procedure of namedHandlerTargets) rejectNestedHandlerDispatch(procedure);
    for (const handler of inlineHandlers.values()) {
        handler.dispatchesHandler ||= containsOperation(handler.definition.body, node =>
            ts.isCallExpression(node) && functions.get(procedureId(node))?.dispatchesHandler);
        rejectNestedHandlerDispatch(handler);
    }
    const handlerParameters = arity => Array(arity).fill('int32_t').join(', ');
    const handlerDeclarations = [
        ...handlerSlots.filter(slot => slot.used).map(slot => `static ${slot.type} ${slot.symbol};`),
        ...[...inlineHandlers.values()].map(({symbol, arity}) => `static void ${symbol}(${handlerParameters(arity)});`)
    ];
    const handlerTypes = [...values.handlerTypes].map(([type, arity]) =>
        `typedef void (*${type})(${handlerParameters(arity)});`);
    const declarations = ['#include "host.h"\n#include "values.h"', ...handlerTypes, `const char arcade_score_id[65] = "${scoreId}";`,
        ...(glyphs ? [glyphs] : []), ...mapDefinitions.filter(map => map.used).flatMap(map => map.declarations),
        ...[...worldmapLists.values()].map(({symbol}) => `static struct arcade_worldmap_list ${symbol};`),
        ...worldmapInitializers, ...[...emittedImages.values()].flatMap(image => image.declarations),
        ...[...sourceImageBindings.values()].map(symbol => `static const struct arcade_image *${symbol};`),
        ...animationFrames, ...movementPaths, ...music.declarations, ...registrationFlags, ...intervalDeclarations,
        ...spriteFilters.map(filter => filter.prototype),
        ...renderCallbacks.map(({symbol}) => `static void ${symbol}(void *);`),
        'static unsigned *arcade_loop_budget, arcade_startup_loop_budget;'
    ];
    const definitions = [
        ...spriteBindings, ...declared, ...namespaceStates, ...handlerDeclarations, ...lifecycleDeclarations,
        ...timerKeys, ...timerDeclarations, ...backgroundDeclarations, ...procedureSignatures, ...procedures, ...spriteFilters.map(filter => filter.definition), ...compiledHandlers.values(), ...hudHandlers,
        ...lifecycleHandlers, ...statusHandlers, ...overlapHandlers, ...wallHandlers, ...tileHandlers,
        ...generatedBackground, ...startupPredicates, ...renderDefinitions, ...startup, ...frameCode, ...timerCode, ...controllerHandlers,
        `const struct arcade_player_input arcade_player_inputs[ARCADE_PLAYERS] = ${controllerTable};`
    ].join('\n\n');
    // Operand inspection can reserve a temporary while deciding how to
    // lower an expression. Declare only the temporaries used by emitted C.
    const referenced = new Set(definitions.match(/\barcade_argument_\d+\b/g));
    const temporaries = sequenceSlots.filter(({slot}) => referenced.has(slot)).map(({declaration}) => declaration);
    const code = [...declarations, ...temporaries, definitions].join('\n\n') + '\n';
    return {code, hasEntryPoint};
}
