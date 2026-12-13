// SPDX-License-Identifier: BSD-3-Clause
const TILE_SIZES = new Map([
    ['TileScale.Four', 4], ['TileScale.Eight', 8], ['TileScale.Sixteen', 16], ['TileScale.ThirtyTwo', 32]
]);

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
    if (width < 1 || height < 1 || width > 64 || height > 64) {
        refuse(data, 'Expected tilemap dimensions from 1 through 64 cells per axis.');
    }
    if (encoded.length !== 8 + 2 * width * height) refuse(data, 'Tile data length does not match the map dimensions.');
    const size = TILE_SIZES.get(name(scale));
    if (!size) refuse(scale, 'Expected TileScale.Four, Eight, Sixteen or ThirtyTwo.');
    if (!ts.isArrayLiteralExpression(images) || images.elements.length < 1 || images.elements.length > 64) {
        refuse(images, 'Expected an array of 1 through 64 literal tile images.');
    }
    const mask = literalImage(walls, 64, 64);
    if (mask[0].length !== width || mask.length !== height) refuse(walls, 'Wall mask dimensions must match the tilemap.');
    if (mask.some(row => /[^.02]/.test(row))) refuse(walls, 'Expected empty cells or wall index 2 in the tilemap wall mask.');

    const cells = encoded.slice(8).match(/../g).map(byte => parseInt(byte, 16));
    if (cells.some(tile => tile >= images.elements.length)) refuse(data, 'A tile index exceeds the supplied tileset.');
    const symbol = 'tilemap_' + index;
    const bytes = Array.from({length: height}, (_, y) => cells.slice(y * width, (y + 1) * width).join(', '));
    const declarations = [`static const unsigned char ${symbol}_cells[] = {\n    ${bytes.join(',\n    ')}\n};`];
    const tiles = images.elements.map((image, i) => {
        const rows = literalImage(image, size, size);
        const tile = symbol + '_image_' + i;
        declarations.push(`static const unsigned char ${tile}[] = {\n    ${rows.map(row =>
            Array.from(row, paletteIndex).join(', ')).join(',\n    ')}\n};`);
        return `{${rows[0].length}, ${rows.length}, ${tile}}`;
    });
    declarations.push(`static const struct arcade_tile_image ${symbol}_images[] = {\n    ${tiles.join(',\n    ')}\n};`);
    const solid = mask.some(row => row.includes('2'));
    const wallData = solid ? symbol + '_walls' : '0';
    if (solid) {
        const flags = mask.map(row => Array.from(row, pixel => pixel === '2' ? 1 : 0).join(', '));
        declarations.push(`static const unsigned char ${wallData}[] = {\n    ${flags.join(',\n    ')}\n};`);
    }
    declarations.push(`static const struct arcade_tilemap ${symbol} = {${width}, ${height}, ${size}, ${symbol}_cells, ${symbol}_images, ${wallData}};`);
    return {symbol, declarations};
}
