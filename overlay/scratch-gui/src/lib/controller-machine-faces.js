export const CARDIAC_FACE = 'cardiac';
export const MACHINE_WIDGET_HEIGHT = 416;

export const hasCardiacFace = panel => panel.getWidgets().some(isCardiacFace);
export const isCardiacFace = widget => widget.type === 'machine' && widget.config.face === CARDIAC_FACE;

export const isChip8Face = widget => widget.type === 'machine' && widget.config.face === 'chip8';
// Without a running CHIP-8 session the face has nothing to show: hide it outside edit mode,
// like ACE KIM, so leaving CHIP-8 for another machine does not leave its panel behind.
export const isChip8FaceVisible = (widget, mode, session) => mode === 'edit' || Boolean(session) || !isChip8Face(widget);
export const isCp1Face = widget => widget.type === 'machine' && widget.config.face === 'cp1';
export const isAceKimFace = widget => widget.type === 'machine' && widget.config.face === 'ace-kim';
export const isAceKimFaceVisible = (widget, mode, session) => mode === 'edit' || Boolean(session) || !isAceKimFace(widget);
export const isKim1VideoFace = widget => widget.type === 'machine' && widget.config.face === 'kim1-video';
export const isKim1Face = widget => widget.type === 'machine' && widget.config.face === 'kim1';
export const isKim1FaceBound = (widget, states) => {
    const state = states.get(widget.config?.partId);
    return isKim1VideoFace(widget) ? Boolean(state?.k1008) : isKim1Face(widget) && Boolean(state);
};
export const isKim1FaceVisible = (widget, mode, states) =>
    mode === 'edit' || !(isKim1Face(widget) || isKim1VideoFace(widget)) || isKim1FaceBound(widget, states);

function addMachineFace(panel, face, label, partId, height = MACHINE_WIDGET_HEIGHT) {
    if (panel.getWidgets().some(widget => widget.type === 'machine' &&
        widget.config.face === face && widget.config.partId === partId)) return;
    let name = face;
    for (let suffix = 1; panel.getWidget(name); suffix++) name = `${face}${suffix}`;
    const widgets = panel.getWidgets();
    const y = widgets.length ? Math.max(...widgets.map(widget => widget.layout.y + (widget.layout.h || 180))) + 16 : 8;
    return panel.addWidget(name, 'machine', {face, ...(partId ? {partId} : {})},
        {x: 8, y, h: height, label});
}

export const addCp1Face = panel => addMachineFace(panel, 'cp1', 'Kosmos CP1');
export const addCardiacFace = panel => addMachineFace(panel, CARDIAC_FACE, 'CARDIAC');
export const addChip8Face = panel => addMachineFace(panel, 'chip8', 'Pulse Panel (CHIP-8)');
export const addAceKimFace = panel => addMachineFace(panel, 'ace-kim', 'ACE KIM', undefined, 310);
export const addKim1Face = (panel, partId) => addMachineFace(panel, 'kim1', 'KIM-1', partId);

export const addKim1VideoFace = (panel, partId) => addMachineFace(panel, 'kim1-video', 'K-1008', partId, 300);

export const isMicrotronicFace = widget => widget.type === 'machine' && widget.config.face === 'microtronic';
export const isMicrotronicFaceBound = (widget, parts) => isMicrotronicFace(widget) &&
    parts.some(part => part.id === widget.config.partId && part.kind === 'busch-microtronic');
export const addMicrotronicFace = (panel, partId) => addMachineFace(panel, 'microtronic', 'Busch Microtronic', partId);

export const isSerialFace = widget => widget.type === 'machine' && widget.config.face === 'serial';
export const addSerialFace = panel => addMachineFace(panel, 'serial', '');

// Screen faces: one widget design for every program or machine screen. The
// session a face shows is bound by face id (one running session per id);
// without one the face hides outside edit mode, like CHIP-8 and ACE KIM.
export const CODE_SCREEN_FACE = 'code-screen';
export const SCREEN_FACES = Object.freeze({
    [CODE_SCREEN_FACE]: Object.freeze({label: 'Program screen', labelDe: 'Programmbildschirm'}),
    cpc: Object.freeze({label: 'Amstrad CPC 6128', labelDe: 'Amstrad CPC 6128'}),
    c64: Object.freeze({label: 'Commodore 64', labelDe: 'Commodore 64'})
});
export const SCREEN_WIDGET_HEIGHT = 360;
export const isScreenFace = widget => widget.type === 'machine' &&
    Object.prototype.hasOwnProperty.call(SCREEN_FACES, widget.config?.face);
/** `sessions` maps a face id to its bound session (or display). */
export const screenFaceSession = (widget, sessions) =>
    (isScreenFace(widget) && sessions?.[widget.config.face]) || null;
export const isScreenFaceVisible = (widget, mode, sessions) =>
    mode === 'edit' || !isScreenFace(widget) || Boolean(screenFaceSession(widget, sessions));
export const screenFaceLabel = (face, locale) => {
    const spec = SCREEN_FACES[face];
    return spec ? (/^de/i.test(locale || '') ? spec.labelDe : spec.label) : face;
};
export const addScreenFace = (panel, face, label = screenFaceLabel(face)) => {
    if (!SCREEN_FACES[face]) throw new Error(`Unknown screen face ${face}`);
    // Only one screen runs at a time and an unbound face hides outside edit
    // mode, so a new screen face takes the place of the one laid out before.
    const slot = panel.getWidgets().find(isScreenFace);
    if (!slot || panel.getWidgets().some(widget => isScreenFace(widget) && widget.config.face === face)) {
        return addMachineFace(panel, face, label, undefined, SCREEN_WIDGET_HEIGHT);
    }
    let name = face;
    for (let suffix = 1; panel.getWidget(name); suffix++) name = `${face}${suffix}`;
    const {x, y, w, h} = slot.layout;
    return panel.addWidget(name, 'machine', {face}, {x, y, ...(w ? {w} : {}), h: h || SCREEN_WIDGET_HEIGHT, label});
};
