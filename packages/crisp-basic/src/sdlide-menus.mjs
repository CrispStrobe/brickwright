// SPDX-License-Identifier: BSD-3-Clause
export function loadSDLIDEKeywords(source) {
    const header = 'INPUT #F%,tip$ : INPUT #F%,tip$';
    const row = 'INPUT #F%, tip$ : IF ASCtip$ = &A tip$ = MID$(tip$, 2)';
    if (source.split(header).length !== 2 || source.split(row).length !== 2)
        throw new Error('Locked SDLIDE keyword reader no longer matches');
    return source.replace(header, 'tip$ = FNcrisp_keywordline(F%) : tip$ = FNcrisp_keywordline(F%)')
        .replace(row, 'tip$ = FNcrisp_keywordline(F%)') + `
DEF FNcrisp_keywordline(channel%)
LOCAL byte%, line$
WHILE NOT EOF#channel%
byte%=BGET#channel%
IF byte%=10 THEN =line$
IF byte%<>13 THEN line$+=CHR$byte%
ENDWHILE
=line$
`;
}

export function readableSDLIDEMenus(source) {
    const start = source.indexOf('DEF FNmenu(D%, m$(), m%(), X%, Y%)');
    const end = source.indexOf('\nDEF ', start + 1);
    if (start < 0 || end < 0) throw new Error('Locked SDLIDE menu procedure not found');
    const menu = source.slice(start, end);
    const text = 'ELSE\nT% = INSTR(a$,CHR$9)\nIF T% THEN\nPRINT LEFT$(a$,T%-1);';
    const overlay = 'IF m%(I%) AND &1000 THEN\n' +
        'IF Darkmode% GCOL 2,128 + COL_DISABLED ELSE GCOL 1,128 + COL_DISABLED\n' +
        'PLOT 99,W%,@vdu%!220*2\nPLOT 0,-W%,-@vdu%!220*2\nENDIF';
    const draw = '*REFRESH OFF\nGCOL 128 + COL_GUIBKGD';
    const drawn = 'NEXT\n*REFRESH';
    if (![text, overlay, draw, drawn].every(anchor => menu.split(anchor).length === 2))
        throw new Error('Locked SDLIDE menu drawing no longer matches the contrast adjustment');
    // Draw the disabled label directly, then restore the toolbar mask before
    // drawing any controls. The menu bitmap has already captured its RGB.
    const adjusted = menu.replace(draw, draw + '\n' +
        'IF Darkmode% THEN COLOUR COL_DISABLED,&B8,&B8,&B8 ELSE COLOUR COL_DISABLED,&68,&68,&68')
        .replace(text, text.replace('ELSE\n',
            'ELSE\nIF m%(I%) AND &1000 THEN GCOL COL_DISABLED ELSE GCOL COL_GUITEXT\n'))
        .replace(overlay, '')
        .replace(drawn, 'NEXT\n' +
            'IF Darkmode% THEN COLOUR COL_DISABLED,&7F,&7F,&7F ELSE COLOUR COL_DISABLED,&B0,&B0,&B0\n*REFRESH');
    return source.slice(0, start) + adjusted + source.slice(end);
}

export function fastSDLIDEMenus(source, {browser = false} = {}) {
    const start = source.indexOf('DEF FNmenu(D%, m$(), m%(), X%, Y%)');
    const end = source.indexOf('\nDEF ', start + 1);
    if (start < 0 || end < 0) throw new Error('Locked SDLIDE menu procedure not found');
    const menu = source.slice(start, end);
    const font = 'OSCLI "FONT " + GUIFont$';
    const restoreFont = 'OSCLI "FONT " + EditFont$';
    const width = 'FN_stringwidth(';
    const rowHeight = 'IF m%(I%) = 0 H% += 20 ELSE H% += @vdu%!220 * 2';
    const draw = 'REPEAT\n*REFRESH OFF\nGCOL 128 + COL_GUIBKGD';
    const drawEnd = '*REFRESH\n\nN% = DIM(m%(),1) + 1';
    const foreground = 'VDU 16,30,23,16,64|';
    if (menu.split(font).length !== 2 || menu.split(restoreFont).length !== 2 ||
        menu.split(width).length !== 6 || menu.split(rowHeight).length !== 2 ||
        menu.split(draw).length !== 2 || menu.split(drawEnd).length !== 2 || menu.split(foreground).length !== 2)
        throw new Error('Locked SDLIDE menu measurement no longer matches');
    // The GUI font stays selected through drawing and pointer tracking.
    // Cursor restoration reads the editor font's height after switching back.
    const fontStart = menu.indexOf(font), restoreAt = menu.indexOf(restoreFont);
    const cached = menu.slice(0, fontStart) +
        menu.slice(fontStart, restoreAt).replaceAll('@vdu%!220', 'crispMenuCharHeight%') + menu.slice(restoreAt);
    const metrics = browser
        ? `LOCAL crispDrawn%, crispMenuCharHeight%, crispLeft$, crispRight$, crispPrefix$, crispLetter$
LOCAL crispRightWidth%, crispPrefixWidth%, crispLetterWidth%, crispMenuPrefix%(), crispMenuUnderline%()
DIM crispMenuPrefix%(DIM(m$(),1)), crispMenuUnderline%(DIM(m$(),1))
crispDrawn%=-2`
        : `LOCAL crispWidths%%, crispFast%, crispDrawn%, crispMenuCharHeight%
DIM crispWidths%% LOCAL 379
crispFast%=FALSE
crispDrawn%=-2
IF SYS("crisp_sdl_graphics_text_advances") THEN SYS "crisp_sdl_graphics_text_advances", crispWidths%%, @memhdc% TO crispFast%`;
    const sized = cached.replace(font, `${font}
${metrics}
VDU 5
crispMenuCharHeight%=@vdu%!220`)
        .replace(draw, draw.replace('REPEAT\n', 'REPEAT\nIF S%<>crispDrawn% OR Resized% THEN\ncrispDrawn%=S%\n'))
        .replace(foreground, foreground + '\nGCOL COL_GUITEXT')
        .replace(drawEnd, drawEnd.replace('*REFRESH\n', '*REFRESH\nENDIF\n'));
    const adjusted = browser ? useBrowserMenuBackdrop(batchBrowserMenuWidths(sized)) :
        sized.replaceAll(width, 'FN_crisp_menuwidth(crispWidths%%, crispFast%, ');
    const measure = `
DEF FN_crisp_menuwidth(widths%%, fast%, text$)
LOCAL j%, ch%, total%
IF NOT fast% THEN =FN_stringwidth(text$)
IF LEN(text$)=0 THEN =0
FOR j%=1 TO LEN(text$)
ch%=ASCMID$(text$,j%)
IF ch%<32 OR ch%>126 THEN =FN_stringwidth(text$)
total%+=widths%%!((ch%-32)*4)
NEXT
=total%
`;
    const withMenu = source.slice(0, start) + adjusted + (browser ? '\n' : measure) + source.slice(end);
    const withToolbar = browser ? reuseBrowserToolbarPosition(withMenu) : withMenu;
    const hitTest = `CASE TRUE OF
WHEN FN_ptinrect(X%, Y%, ComboBox{}):
B% = IDCOMBO
WHEN Y% < 2*@vdu%!212 - BMPHEIGHT OR Y% >= 2*(@vdu%!212 - 1) OR X% <= 0:
B% = -1
WHEN Y% > 2*@vdu%!212 - MENUBARHEIGHT:`;
    if (withToolbar.split(hitTest).length !== 2)
        throw new Error('Locked SDLIDE menu hit testing no longer matches');
    // Use one viewport height for the bounds and menu/toolbar decision.
    return withToolbar.replace(hitTest, `IF FN_ptinrect(X%, Y%, ComboBox{}) THEN =IDCOMBO
LOCAL crispViewportHeight%
crispViewportHeight%=@vdu%!212
CASE TRUE OF
WHEN Y% < 2*crispViewportHeight% - BMPHEIGHT OR Y% >= 2*(crispViewportHeight% - 1) OR X% <= 0:
B% = -1
WHEN Y% > 2*crispViewportHeight% - MENUBARHEIGHT:`);
}

function reuseBrowserToolbarPosition(source) {
    const open = 'DEF PROChilite(N%)\n';
    const start = source.indexOf(open);
    const end = source.indexOf('\nDEF ', start + open.length);
    const toolbar = source.slice(start, end);
    const suspend = '*REFRESH OFF\n';
    const display = '2*@vdu%!212 - BMPHEIGHT';
    const button = '2 * @vdu%!212 - BMPHEIGHT + 8';
    if (start < 0 || end < 0 || toolbar.split(suspend).length !== 2 ||
        toolbar.split(display).length !== 3 || toolbar.split(button).length !== 4)
        throw new Error('Locked SDLIDE toolbar positions no longer match');
    // Both toolbar bitmaps and all button overlays use the same height.
    // Read it before drawing so later button rectangles need no VDU fence.
    const adjusted = toolbar.replaceAll(display, 'crispToolbarY%').replaceAll(button, 'crispToolbarY% + 8')
        .replace(suspend, suspend + 'LOCAL crispToolbarY%\ncrispToolbarY% = ' + display + '\n');
    return source.slice(0, start) + adjusted + source.slice(end);
}

function useBrowserMenuBackdrop(menu) {
    const save = /^OSCLI "GSAVE "[^\n]*\\\n\\[^\n]*$/m;
    const restore = /^OSCLI "DISPLAY "[^\n]*$/m;
    const firstPointer = `GCOL COL_BORDERS
RECTANGLE X%, Y%, W%, -H%

S% = -1
O% = -2
Z% = TIME + 50
MOUSE P%, Q%, B%`;
    if (!save.test(menu) || !restore.test(menu) || menu.split(firstPointer).length !== 2)
        throw new Error('Locked SDLIDE menu backdrop or pointer setup no longer matches');
    // Keep the bitmap path for targets that cannot capture this rectangle,
    // such as a menu extending outside the drawable area.
    // Drawing the border does not change the mouse coordinate transform.
    // Sample before submitting the border so it need not wait for that draw.
    return menu.replace(firstPointer, `S% = -1
O% = -2
Z% = TIME + 50
MOUSE P%, Q%, B%
GCOL COL_BORDERS
RECTANGLE X%, Y%, W%, -H%`)
        .replace(save, command => `LOCAL crispBackdrop%, crispBackdropResult%
SYS "crisp_sdl_capture_backdrop", X%, Y%-H%, W%+2, H%+2 TO crispBackdrop%
IF crispBackdrop%=0 THEN
${command}
ENDIF`)
        .replace(restore, command => `IF crispBackdrop% THEN
SYS "crisp_sdl_restore_backdrop", crispBackdrop%, X%, Y%-H% TO crispBackdropResult%
ELSE
${command}
ENDIF`);
}

function batchBrowserMenuWidths(menu) {
    const layout = `T% = INSTR(a$, CHR$9)
IF T% THEN
N% = FN_stringwidth(LEFT$(a$,T%-1))
IF N% > L% L% = N%
N% = FN_stringwidth(MID$(a$,T%+1)) + 20
IF N% > R% R% = N%
ELSE
N% = FN_stringwidth(a$)
IF N% > L% L% = N%
ENDIF
NEXT`;
    const underline = `T% = FN_stringwidth(LEFT$(a$,U%-1))
U% = FN_stringwidth(MID$(a$,U%,1)) - 2`;
    const metrics = 'crispMenuCharHeight%=@vdu%!220';
    const mnemonic = 'IF T% a$ = LEFT$(a$,T%-1) + MID$(a$,T%+1)';
    if ([layout, underline, mnemonic, metrics].some(anchor => menu.split(anchor).length !== 2))
        throw new Error('Locked SDLIDE menu width calls no longer match');

    // The browser host stages its default face in /lib for the session.
    // Keep exact measurements keyed by the row packet, encoding and font height.
    // Popups, custom fonts and a failed *FONT use the ordinary measurement path.
    return menu.replace(metrics, `${metrics}
LOCAL crispRow$, crispRowKey$, crispSlot%, crispCacheMode$, crispFontFlags%, crispCached%
PRIVATE crispCacheReady%, crispRowKeys$(), crispRowWidths%()
IF D%>=IDMENU1 AND D%<=IDMENU6 AND DIM(m$(),1)<32 AND GUIFont$="""" + @lib$ + "DejaVuSans"",12" THEN
crispFontFlags%=@vdu.m.c& AND &C0
IF crispFontFlags% AND &40 THEN
IF NOT crispCacheReady% THEN
DIM crispRowKeys$(191), crispRowWidths%(191,3)
crispCacheReady%=TRUE
ENDIF
crispCacheMode$=STR$crispMenuCharHeight%+CHR$crispFontFlags%
ENDIF
ENDIF`)
        .replace(mnemonic, mnemonic + '\nU% = T%')
        .replace(layout, `T% = INSTR(a$, CHR$9)
crispLeft$ = a$ : crispRight$ = ""
IF T% crispLeft$ = LEFT$(a$,T%-1) : crispRight$ = MID$(a$,T%+1)
crispPrefix$ = "" : crispLetter$ = ""
IF U% AND m%(I%) <> 0 crispPrefix$ = LEFT$(a$,U%-1) : crispLetter$ = MID$(a$,U%,1)
crispRow$ = crispLeft$ + CHR$0 + crispRight$ + CHR$0 + crispPrefix$ + CHR$0 + crispLetter$
crispRowKey$ = ""
IF crispCacheMode$ <> "" THEN
crispSlot% = (D%-IDMENU1)*32 + I%
crispRowKey$ = crispCacheMode$ + crispRow$
ENDIF
crispCached% = FALSE
IF crispRowKey$ <> "" crispCached% = crispRowKey$ = crispRowKeys$(crispSlot%)
IF crispCached% THEN
N% = crispRowWidths%(crispSlot%,0)
crispRightWidth% = crispRowWidths%(crispSlot%,1)
crispPrefixWidth% = crispRowWidths%(crispSlot%,2)
crispLetterWidth% = crispRowWidths%(crispSlot%,3)
ELSE
SYS "crisp_sdl_width_batch", crispRow$, ^N%, ^crispRightWidth%, ^crispPrefixWidth%, ^crispLetterWidth%
IF crispRowKey$ <> "" THEN
crispRowKeys$(crispSlot%) = crispRowKey$
crispRowWidths%(crispSlot%,0) = N%
crispRowWidths%(crispSlot%,1) = crispRightWidth%
crispRowWidths%(crispSlot%,2) = crispPrefixWidth%
crispRowWidths%(crispSlot%,3) = crispLetterWidth%
ENDIF
ENDIF
IF N% > L% L% = N%
IF T% IF crispRightWidth% + 20 > R% R% = crispRightWidth% + 20
crispMenuPrefix%(I%) = crispPrefixWidth%
crispMenuUnderline%(I%) = crispLetterWidth% - 2
NEXT`)
        .replace(underline, 'T% = crispMenuPrefix%(I%)\nU% = crispMenuUnderline%(I%)');
}

export function cacheSDLIDEDefaultMenuFont(source) {
    const defaultFont = 'GUIFont$ = """"+@lib$+"DejaVuSans"",12"';
    const readWidths = 'IF SYS("crisp_sdl_graphics_text_advances") THEN SYS "crisp_sdl_graphics_text_advances", crispWidths%%, @memhdc% TO crispFast%';
    const measure = `LOCAL crispWidths%%, crispFast%, crispDrawn%, crispMenuCharHeight%
DIM crispWidths%% LOCAL 379
crispFast%=FALSE
crispDrawn%=-2
${readWidths}
VDU 5
crispMenuCharHeight%=@vdu%!220`;
    if (![defaultFont, measure].every(anchor => source.split(anchor).length === 2))
        throw new Error('Locked SDLIDE menu font measurement no longer matches');

    // The preview stages the default face from its bundled fonts. A custom
    // face keeps per-menu measurement. Also refresh the table if the active
    // graphics font reports a different cell height after *FONT.
    return source.replace(defaultFont, () => defaultFont + '\ncrispDefaultMenuFont$=GUIFont$')
        .replace(measure, `LOCAL crispWidths%%, crispFast%, crispDrawn%, crispMenuCharHeight%, crispCacheFont%
PRIVATE crispCachedWidths%%, crispCachedHeight%
crispFast%=FALSE
crispDrawn%=-2
VDU 5
crispMenuCharHeight%=@vdu%!220
crispCacheFont%=GUIFont$=crispDefaultMenuFont$
IF crispCacheFont% THEN
IF crispCachedWidths%%=0 THEN DIM crispCachedWidths%% 379
crispWidths%%=crispCachedWidths%%
crispFast%=crispCachedHeight%>0 AND crispCachedHeight%=crispMenuCharHeight%
ELSE
DIM crispWidths%% LOCAL 379
ENDIF
IF NOT crispFast% THEN
IF crispCacheFont% THEN crispCachedHeight%=0
${readWidths}
IF crispCacheFont% AND crispFast% THEN crispCachedHeight%=crispMenuCharHeight%
ENDIF`);
}

export function fastSDLIDEStatusbar(source) {
    const start = source.indexOf('DEF PROCdrawstatusbar(N%, F%, force%)');
    const end = source.indexOf('\nDEF PROCdrawall(', start);
    if (start < 0 || end < 0 || !source.includes('DEF FN_crisp_menuwidth('))
        throw new Error('Locked SDLIDE status-bar measurement procedure not found');
    const status = source.slice(start, end);
    const definition = 'DEF PROCdrawstatusbar(N%, F%, force%)';
    const menuRestore = 'IF S% >= -1 PROCdrawstatusbar(0, FALSE, FALSE)';
    const position = 'MOVE 10, STATUSBARHEIGHT DIV 2 + @vdu%!220';
    const title = 'PRINT Title$ + ", Â© R.T.Russell " + Year$ + ".  Press F1 for Help";';
    const helper = 'DEF PROCcentretext(RETURN X%, W%, a$)';
    const fields = /^PROCcentretext\(X%, FN_stringwidth\(([^\n]+)\)$/gm;
    if (source.split(menuRestore).length !== 2 || status.split(position).length !== 2 ||
        status.split(title).length !== 2 || status.split(helper).length !== 2 ||
        [...status.matchAll(fields)].length !== 4 || status.split('L% = FN_stringwidth(a$)').length !== 2 ||
        status.slice(status.indexOf(helper)).split('@vdu%!220').length !== 3 ||
        (source.match(/\bPROCcentretext\(/g) ?? []).length !== 5)
        throw new Error('Locked SDLIDE status-bar fields no longer match');

    // The menu restores its status bar while the same GUI font is still
    // selected. Other callers measure after selecting their own font.
    const adjusted = status.replace(definition, `${definition}
PROCcrisp_drawstatusbar(N%, F%, force%, 0, FALSE)
ENDPROC

DEF PROCcrisp_drawstatusbar(N%, F%, force%, crispStatusWidths%%, crispStatusFast%)`)
        .replace(position, `LOCAL crispStatusHeight%
crispStatusHeight%=@vdu%!220
MOVE 10, STATUSBARHEIGHT DIV 2 + crispStatusHeight%`)
        .replace(title, `${title}
IF NOT crispStatusFast% THEN
DIM crispStatusWidths%% LOCAL 379
IF SYS("crisp_sdl_graphics_text_advances") THEN SYS "crisp_sdl_graphics_text_advances", crispStatusWidths%%, @memhdc% TO crispStatusFast%
ENDIF
IF crispStatusFast% THEN VDU 5,23,16,64;0;0;0;`)
        .replace(fields, (_, args) =>
            'PROCcentretext(X%, FN_crisp_menuwidth(crispStatusWidths%%, crispStatusFast%, ' +
            args + ', crispStatusWidths%%, crispStatusFast%, crispStatusHeight%)')
        .replace(helper, 'DEF PROCcentretext(RETURN X%, W%, a$, crispStatusWidths%%, crispStatusFast%, crispStatusHeight%)')
        .replace('L% = FN_stringwidth(a$)', 'L% = FN_crisp_menuwidth(crispStatusWidths%%, crispStatusFast%, a$)')
        .replace(' (W% - L%) DIV 2, @vdu%!220', ' (W% - L%) DIV 2, crispStatusHeight%')
        .replace('STATUSBARHEIGHT DIV 2 - @vdu%!220', 'STATUSBARHEIGHT DIV 2 - crispStatusHeight%');
    return source.slice(0, start).replace(menuRestore,
        'IF S% >= -1 PROCcrisp_drawstatusbar(0, FALSE, FALSE, crispWidths%%, crispFast%)') +
        adjusted + source.slice(end);
}

export function prioritiseSDLIDERun(source) {
    const timer = 'DEF PROCtimer(F%) : LOCAL $$Accs%%\nON TIME LOCAL OFF : REM For tokenizer';
    const repaint = 'IF click%(0) = 137 THEN\nELSE IF Refresh% THEN;';
    const run = 'WHEN 153,350: PROCrun';
    if (![timer, repaint, run].every(anchor => source.split(anchor).length === 2))
        throw new Error('Locked SDLIDE Run dispatch no longer matches');

    // Click% holds the next command. Let the main loop dispatch Run before
    // the timer does input maintenance or the editor repaints a listing.
    // Leaving Refresh% set lets the next iteration perform that repaint.
    return source.replace(timer, () => timer + '\nIF NOT F% IF Click%(0) = 350 THEN ENDPROC')
        .replace(repaint, 'IF click%(0) = 137 OR Click%(0) = 350 THEN\nELSE IF Refresh% THEN;');
}

export function fastSDLIDEToolbar(source) {
    const start = source.indexOf('DEF PROChilite(N%)');
    const end = source.indexOf('\nDEF PROCrefresh(', start);
    const hotspotStart = source.indexOf('DEF PROChotspot(N%, RETURN X%, RETURN Y%, RETURN W%, RETURN H%)');
    const hotspotEnd = source.indexOf('\nDEF ', hotspotStart + 1);
    const call = 'PROChotspot(N%, X%, Y%, W%, H%)';
    const sync = 'IF POS REM SDL thread sync.';
    const height = /2 *\* *@vdu%!212/g;
    const fill = 'GCOL 2, COL_HILITEAND\nRECTANGLE FILL X%, Y%, W%, H%\n' +
        'GCOL 1, COL_HILITEOR\nRECTANGLE FILL X%, Y%, W%, H%';
    const toolbar = source.slice(start, end);
    const hotspot = source.slice(hotspotStart, hotspotEnd);
    if (start < 0 || end < 0 || hotspotStart < end || hotspotEnd < 0 ||
        toolbar.split(call + '\n' + sync).length !== 2 || toolbar.split(fill).length !== 2 ||
        (source.match(/\bPROChotspot\(/g) ?? []).length !== 2 ||
        [...toolbar.matchAll(height)].length !== 5 || [...hotspot.matchAll(height)].length !== 2)
        throw new Error('Locked SDLIDE toolbar geometry no longer matches');

    // The toolbar bitmap, its buttons and the hotspot drawn over them all
    // use one window height for the frame. The next redraw samples it again.
    const adjusted = toolbar.replace(height, 'crispGraphicsHeight%')
        .replace(call + '\n' + sync, `LOCAL crispGraphicsHeight%
${sync}
crispGraphicsHeight%=2*@vdu%!212
PROChotspot(N%, X%, Y%, W%, H%, crispGraphicsHeight%)`)
        // The labels are part of the toolbar bitmap. Keep those pixels
        // intact when drawing the existing focus outline around a menu.
        .replace(fill, `IF N% < IDMENU1 OR N% > IDMENU6 THEN
${fill}
ENDIF`);
    const hotspotAdjusted = hotspot.replace('RETURN H%)', 'RETURN H%, crispGraphicsHeight%)')
        .replace(height, 'crispGraphicsHeight%');
    return source.slice(0, start) + adjusted + source.slice(end, hotspotStart) +
        hotspotAdjusted + source.slice(hotspotEnd);
}

export function writeSDLIDEColourSwatches(source) {
    const savePalette = 'IF BB4W% SYS "GetPaletteEntries", @hpal%, 0, 1, ^savpal% ELSE savpal% = !@hpal%\n';
    const restorePalette = 'IF BB4W% SYS "SetPaletteEntries", @hpal%, 0, 1, ^savpal% ELSE !@hpal% = savpal%\n';
    const draw = 'COLOUR 0, r&, g&, b&\nGCOL 0 : RECTANGLE FILL 0, 0, 32, 32\n';
    const capture = 'OSCLI "gsave """ + bmp$ + """ 0, 0, 32, 32"';
    if (![savePalette, restorePalette, draw, capture].every(anchor => source.split(anchor).length === 2))
        throw new Error('Locked SDLIDE colour swatch construction no longer matches');

    // Match *GSAVE's 24-bit BMP layout. Each row has sixteen BGR pixels
    // and needs no padding. Every row of a solid swatch is identical.
    const size = 16, pixels = size * size, header = Buffer.alloc(54);
    header.write('BM');
    header.writeUInt32LE(header.length + pixels * 3, 2);
    header.writeUInt32LE(header.length, 10);
    header.writeUInt32LE(40, 14);
    header.writeInt32LE(size, 18);
    header.writeInt32LE(size, 22);
    header.writeUInt16LE(1, 26);
    header.writeUInt16LE(24, 28);
    const bytes = header.toString('latin1').match(/\0+|[^\0]/g)
        .map(run => run.length === 1 ? `CHR$${run.charCodeAt(0)}` : `STRING$(${run.length},CHR$0)`).join('+');
    return source.replace(savePalette, '').replace(restorePalette, '').replace(draw, '')
        .replace(capture, 'PROCcrisp_swatch(bmp$, r&, g&, b&)') + `
DEF PROCcrisp_swatch(path$, red%, green%, blue%)
LOCAL channel%, header$
header$=${bytes}
channel%=OPENOUT(path$)
BPUT#channel%,header$+STRING$(${pixels},CHR$blue%+CHR$green%+CHR$red%);
CLOSE#channel%
ENDPROC
`;
}
