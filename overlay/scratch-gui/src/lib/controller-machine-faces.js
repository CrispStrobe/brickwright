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

export const isMicrobitSimFace = widget => widget.type === 'machine' && widget.config.face === 'microbit-sim';
export const addMicrobitSimFace = panel => addMachineFace(panel, 'microbit-sim', 'micro:bit / Calliope', undefined, 456);
// Screen faces: one widget design for every program or machine screen. The
// session a face shows is bound by face id (one running session per id);
// without one the face hides outside edit mode, like CHIP-8 and ACE KIM.
export const CODE_SCREEN_FACE = 'code-screen';
// Face titles by locale (machine names are the same in both).
const FACE_TITLES = Object.freeze({
    en: Object.freeze({[CODE_SCREEN_FACE]: 'Program screen', cpc: 'Amstrad CPC 6128', c64: 'Commodore 64', electron: 'Acorn Electron',
        zx: 'ZX Spectrum', pc: 'PC screen', tms9918: 'CP/M · TMS9918'}),
    de: Object.freeze({[CODE_SCREEN_FACE]: 'Programmbildschirm', cpc: 'Amstrad CPC 6128', c64: 'Commodore 64', electron: 'Acorn Electron',
        zx: 'ZX Spectrum', pc: 'PC-Bildschirm', tms9918: 'CP/M · TMS9918'})
});
const faceTitles = face => ({label: FACE_TITLES.en[face], labelDe: FACE_TITLES.de[face]});
export const SCREEN_FACES = Object.freeze({
    [CODE_SCREEN_FACE]: Object.freeze(faceTitles(CODE_SCREEN_FACE)),
    cpc: Object.freeze(faceTitles('cpc')),
    c64: Object.freeze(faceTitles('c64')),
    electron: Object.freeze(faceTitles('electron'))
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

// Machine screens mirrored from a runner's video() into a `simplevga` widget
// (the ZX Spectrum, the PC/DOS benches, CP/M TMS9918, LabWired displays) are
// shown in the same screen-face chrome, laid out among the other widgets
// instead of taking over the panel. The face id picks title and aspect; the
// widget stays the frame store (video-mirror.js, setVgaFrame).
export const MACHINE_SCREEN_FACES = Object.freeze({
    zx: Object.freeze({...faceTitles('zx'), aspect: 4 / 3}),
    pc: Object.freeze({...faceTitles('pc'), aspect: 4 / 3}),
    tms9918: Object.freeze({...faceTitles('tms9918'), aspect: 4 / 3})
});
export const machineScreenFaceLabel = (face, locale) => {
    const spec = MACHINE_SCREEN_FACES[face];
    return spec ? (/^de/i.test(locale || '') ? spec.labelDe : spec.label) : face;
};
/** The face of a machine mirror payload: an explicit known `face`, else by keyboard set. */
export const machineScreenFace = payload => {
    if (Object.prototype.hasOwnProperty.call(MACHINE_SCREEN_FACES, payload?.face)) return payload.face;
    if (payload?.keyboardSet === 'spectrum') return 'zx';
    return null;
};
/** Display aspect of a mirrored machine screen: the declared one, else the face's, else the frame's. */
export const machineScreenAspect = (widget, face) => {
    const declared = widget?.config?.displayAspect;
    if (Number.isFinite(declared) && declared > 0) return declared;
    return MACHINE_SCREEN_FACES[face]?.aspect || null;
};

const widgetBottom = widget => widget.layout.y + (widget.layout.h || 180);
const overlaps = (a, b) => {
    const aw = a.layout.w || 280;
    const bw = b.layout.w || 280;
    return a.layout.x < b.layout.x + bw && b.layout.x < a.layout.x + aw &&
        a.layout.y < widgetBottom(b) && b.layout.y < widgetBottom(a);
};

/**
 * Lay out a mirrored machine screen the mirror has just created: it takes the
 * place of an unbound screen face if one is laid out, else it goes below the
 * other widgets, at the screen-face height.
 */
export function placeMachineScreen (panel, widget, label) {
    if (!panel || !widget || panel.getWidget(widget.name) !== widget) return null;
    const others = panel.getWidgets().filter(other => other !== widget);
    const slot = others.find(isScreenFace);
    const y = others.length ? Math.max(...others.map(widgetBottom)) + 16 : 8;
    const layout = slot ? {x: slot.layout.x, y: slot.layout.y, h: slot.layout.h || SCREEN_WIDGET_HEIGHT,
        ...(slot.layout.w ? {w: slot.layout.w} : {})} : {x: 8, y, h: SCREEN_WIDGET_HEIGHT};
    return panel.setWidgetLayout(widget.name, {...layout, ...(label ? {label} : {})});
}

/** Move a widget below the others when it overlaps one of them. */
export function placeClear (panel, widget) {
    if (!panel || !widget || panel.getWidget(widget.name) !== widget) return null;
    const others = panel.getWidgets().filter(other => other !== widget);
    if (!others.some(other => overlaps(widget, other))) return widget;
    return panel.setWidgetLayout(widget.name, {y: Math.max(...others.map(widgetBottom)) + 16});
}

/** A Machines boot can echo its own target back through Code after it starts. */
export function controllerRouteRetiresSession (detail, vm, media) {
    if (!vm || detail?.vm !== vm || !detail.deviceChanged) return false;
    const device = vm.runtime?.bwCodeDebuggerTarget?.device;
    const bootedByMachines = media?.kind && !media.codeRoute &&
        (media.kind === device || (device === 'pico' && media.kind === 'rp2040js'));
    return !bootedByMachines;
}

const controllerDockDevices = {
    microbit: ['microbit', 'microbit-v2', 'calliopemini'],
    cpx: ['cpx'],
    arduboy: ['arduboy'],
    arcade: ['arcade', 'pybadge', 'pybadge-lc', 'samd51']
};

export function controllerDockForDevice (dock, device) {
    const devices = Object.hasOwn(controllerDockDevices, dock) && controllerDockDevices[dock];
    return devices && !devices.includes(device) ? 'controller' : dock;
}
