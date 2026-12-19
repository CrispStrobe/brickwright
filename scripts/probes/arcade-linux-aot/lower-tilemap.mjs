// SPDX-License-Identifier: BSD-3-Clause
const TILE_SIZES = new Map([
    ['TileScale.Four', 4], ['TileScale.Eight', 8], ['TileScale.Sixteen', 16], ['TileScale.ThirtyTwo', 32]
]);

const MAX_TILEMAP_AXIS = 256;
const MAX_TILEMAP_CELLS = 16384;
const MAX_TILE_IMAGES = 256;

function checkTilemapSize (width, height, node, refuse) {
    if (width < 1 || height < 1 || width > MAX_TILEMAP_AXIS || height > MAX_TILEMAP_AXIS ||
        width * height > MAX_TILEMAP_CELLS) {
        refuse(node, 'Expected 1 through 256 tiles per axis and at most 16384 cells.');
    }
}

export const paletteIndex = pixel => pixel === '.' ? 0 : parseInt(pixel, 16);

export function lowerArcadeTilemap (ts, form, index, {name, call, refuse, literalImage}) {
    if (!ts.isCallExpression(form) || name(form.expression) !== 'tiles.createTilemap') {
        refuse(form, 'Expected a named Arcade tilemap, literal tiles.createTilemap or null.');
    }
    const [data, walls, images, scale] = call(form, 4);
    if (!ts.isTaggedTemplateExpression(data) || name(data.tag) !== 'hex' ||
        !ts.isNoSubstitutionTemplateLiteral(data.template)) refuse(data, 'Expected literal hex tilemap data.');
    const encoded = data.template.text.replace(/\s/g, '');
    if (encoded.length < 8 || encoded.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(encoded)) {
        refuse(data, 'Expected a four-byte dimension header followed by hexadecimal tile bytes.');
    }
    const read16 = offset => parseInt(encoded.slice(offset, offset + 2), 16) +
        256 * parseInt(encoded.slice(offset + 2, offset + 4), 16);
    const width = read16(0), height = read16(4);
    checkTilemapSize(width, height, data, refuse);
    if (encoded.length !== 8 + 2 * width * height) refuse(data, 'Tile data length does not match the map dimensions.');
    const size = TILE_SIZES.get(name(scale));
    if (!size) refuse(scale, 'Expected TileScale.Four, Eight, Sixteen or ThirtyTwo.');
    if (!ts.isArrayLiteralExpression(images) || images.elements.length < 1 || images.elements.length > MAX_TILE_IMAGES) {
        refuse(images, 'Expected an array of 1 through 256 literal tile images.');
    }
    const mask = literalImage(walls, MAX_TILEMAP_AXIS, MAX_TILEMAP_AXIS);
    if (mask[0].length !== width || mask.length !== height) refuse(walls, 'Wall mask dimensions must match the tilemap.');
    if (mask.some(row => /[^.02]/.test(row))) refuse(walls, 'Expected empty cells or wall index 2 in the tilemap wall mask.');

    const cells = encoded.slice(8).match(/../g).map(byte => parseInt(byte, 16));
    if (cells.some(tile => tile >= images.elements.length)) refuse(data, 'A tile index exceeds the supplied tileset.');
    const tiles = images.elements.map(image =>
        literalImage(image, size, size).map(row => Array.from(row, paletteIndex)));
    const flags = mask.flatMap(row => Array.from(row, pixel => pixel === '2' ? 1 : 0));
    return emitTilemap({width, height, size, cells, flags, tiles}, index);
}

export function lowerProjectTilemap (entry, form, index, lookup, refuse, fresh) {
    // The base64 body encodes hex for the header, cells and packed wall nibbles.
    const maxEncoding = Math.ceil(2 * (5 + MAX_TILEMAP_CELLS + Math.ceil(MAX_TILEMAP_CELLS / 2)) / 3) * 4;
    if (typeof entry.data !== 'string' || entry.data.length > maxEncoding ||
        !Array.isArray(entry.tileset) || !entry.tileset.length || entry.tileset.length > MAX_TILE_IMAGES ||
        entry.tileset.some(id => typeof id !== 'string' || !id)) {
        refuse(form, 'Expected project tilemap data and 1 through 256 tileset entries.');
    }
    let hex;
    try {
        hex = atob(entry.data);
    } catch {
        refuse(form, 'Expected a base64-encoded Arcade project tilemap.');
    }
    if (hex.length < 10 || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
        refuse(form, 'Expected hexadecimal Arcade project tilemap bytes.');
    }
    const data = Buffer.from(hex, 'hex');
    const size = data[0] || 16, width = data.readUInt16LE(1), height = data.readUInt16LE(3);
    if (![4, 8, 16, 32].includes(size)) refuse(form, 'Expected a project tile size of 4, 8, 16 or 32.');
    checkTilemapSize(width, height, form, refuse);
    const cellCount = width * height, end = 5 + cellCount;
    if (data.length !== end + Math.ceil(cellCount / 2) && data.length !== end) {
        refuse(form, 'Project tilemap cells and wall mask must match the map dimensions.');
    }
    const cells = data.subarray(5, end);
    if (cells.some(tile => tile >= entry.tileset.length)) refuse(form, 'A tile index exceeds the supplied tileset.');
    // JRES packs two row-major wall pixels per byte, low nibble first.
    const flags = Array.from({length: cellCount}, (_, index) =>
        ((data[end + (index >> 1)] >> (index % 2 * 4)) & 15) === 2 ? 1 : 0);
    const tiles = entry.tileset.map(id => {
        const image = lookup.tileImage(id);
        if (!image) refuse(form, `Unknown Arcade tileset image “${id}”.`);
        if (image.width > size || image.height > size) refuse(form, `Tileset image “${id}” exceeds the ${size} × ${size} tile size.`);
        return Array.from({length: image.height}, (_, y) =>
            image.pixels.subarray(y * image.width, (y + 1) * image.width));
    });
    return emitTilemap({width, height, size, cells, flags, tiles}, index, fresh);
}

function emitTilemap ({width, height, size, cells, flags, tiles}, index, fresh = false) {
    const symbol = 'tilemap_' + index;
    const declarations = [];
    const storage = (field, values) => {
        const target = `${symbol}_${field}`;
        const rows = Array.from({length: height}, (_, y) => values.slice(y * width, (y + 1) * width).join(', '));
        const valuesC = `{\n    ${rows.join(',\n    ')}\n}`;
        if (fresh) {
            declarations.push(`static const unsigned char ${target}_initial[] = ${valuesC};`);
            declarations.push(`static unsigned char ${target}[${width * height}];`);
        } else {
            declarations.push(`static unsigned char ${target}[] = ${valuesC};`);
        }
    };
    storage('cells', cells);
    const images = tiles.map((rows, index) => {
        const tile = symbol + '_image_' + index;
        declarations.push(`static const unsigned char ${tile}[] = {\n    ${rows.map(row =>
            row.join(', ')).join(',\n    ')}\n};`);
        return `{${rows[0].length}, ${rows.length}, ${tile}}`;
    });
    declarations.push(`static struct arcade_image ${symbol}_images[ARCADE_TILE_LIMIT] = {\n    ${images.join(',\n    ')}\n};`);
    storage('walls', flags);
    declarations.push(`static struct arcade_tilemap ${symbol} = {${width}, ${height}, ${size}, ${symbol}_cells, ${symbol}_images, ${symbol}_walls, ${tiles.length}};`);
    return {symbol, declarations, fresh, imageCount: tiles.length};
}
