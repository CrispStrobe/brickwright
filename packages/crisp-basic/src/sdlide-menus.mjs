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

export function fastSDLIDEMenus(source) {
    const start = source.indexOf('DEF FNmenu(D%, m$(), m%(), X%, Y%)');
    const end = source.indexOf('\nDEF ', start + 1);
    if (start < 0 || end < 0) throw new Error('Locked SDLIDE menu procedure not found');
    const menu = source.slice(start, end);
    const font = 'OSCLI "FONT " + GUIFont$';
    const width = 'FN_stringwidth(';
    const draw = 'REPEAT\n*REFRESH OFF\nGCOL 128 + COL_GUIBKGD';
    const drawEnd = '*REFRESH\n\nN% = DIM(m%(),1) + 1';
    const foreground = 'VDU 16,30,23,16,64|';
    if (menu.split(font).length !== 2 || menu.split(width).length !== 6 ||
        menu.split(draw).length !== 2 || menu.split(drawEnd).length !== 2 || menu.split(foreground).length !== 2)
        throw new Error('Locked SDLIDE menu measurement no longer matches');
    const adjusted = menu.replace(font, `${font}
LOCAL crispWidths%%, crispFast%, crispDrawn%
DIM crispWidths%% LOCAL 379
crispFast%=FALSE
crispDrawn%=-2
IF SYS("crisp_sdl_graphics_text_advances") THEN SYS "crisp_sdl_graphics_text_advances", crispWidths%%, @memhdc% TO crispFast%
VDU 5`).replaceAll(width, 'FN_crisp_menuwidth(crispWidths%%, crispFast%, ')
        .replace(draw, draw.replace('REPEAT\n', 'REPEAT\nIF S%<>crispDrawn% OR Resized% THEN\ncrispDrawn%=S%\n'))
        .replace(foreground, foreground + '\nGCOL COL_GUITEXT')
        .replace(drawEnd, drawEnd.replace('*REFRESH\n', '*REFRESH\nENDIF\n'));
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
    return source.slice(0, start) + adjusted + measure + source.slice(end);
}
