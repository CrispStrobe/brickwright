// Auto-generated code. Do not edit.
namespace myTiles {
    //% fixedInstance jres blockIdentity=images._tile
    export const clear = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const blocked = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const opened = image.ofBuffer(hex``);

    helpers._registerFactory("tilemap", function(name: string) {
        switch(helpers.stringTrim(name)) {
            case "Workshop":
            case "levelA":return tiles.createTilemap(hex`0e000900000002000000000000000000000000000001000000000000000000000000000000000000020000000000000000000000020000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000`, img`
. . . . . . . . . . . . . .
. . . 2 . . . . . . . . . .
. . . . . . . . . . . . . .
. . . . . . . . . . . . . .
. . . . . . . . . . . . . .
. . . . . . . . . . . . . .
. . . . . . . . . . . . . .
. . . . . . . . . . . . . .
. . . . . . . . . . . . . .
`, [myTiles.clear,myTiles.blocked,myTiles.opened], TileScale.Sixteen);
        }
        return null;
    })

    helpers._registerFactory("tile", function(name: string) {
        switch(helpers.stringTrim(name)) {
            case "Empty":
            case "clear":return clear;
            case "Closed gate":
            case "blocked":return blocked;
            case "Open gate":
            case "opened":return opened;
        }
        return null;
    })

}
// Auto-generated code. Do not edit.
