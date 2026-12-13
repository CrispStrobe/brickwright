import {WIDGET_TYPES} from 'bw-board/controller.js';
import {bindPanelToBoard} from 'bw-board/controller-binding.js';
import {subscribeProjectStop} from './project-stop.js';

/** Physical button inputs share ownership, so releasing a mouse does not release
 * a key still held on the keyboard. Program writes use the existing panel API.
 */
const dpadDirections = ['up', 'down', 'left', 'right'];

export function releaseMomentaryControls(panel, name) {
    for (const widget of panel.getWidgets()) {
        if (name !== undefined && widget.name !== name) continue;
        if (widget.type === 'button' && !widget.config.toggle && widget.state.pressed) {
            panel.setButtonInput(widget.name, false);
        } else if (widget.type === 'dpad') {
            for (const direction of dpadDirections) {
                if (widget.state[direction]) panel.setDpadInput(widget.name, direction, false);
            }
        } else if (widget.type === 'joystick' && (widget.state.x || widget.state.y)) {
            panel.setJoystickInput(widget.name, 0, 0);
        }
    }
}

/** Project bindings survive closing the Widgets pane; UI input capture does not. */
export function connectControllerBoard(panel, board, runtime) {
    let binding = null;
    let disposed = false;
    const stop = () => releaseMomentaryControls(panel);
    const detach = () => {
        if (!binding) return;
        stop();
        binding.dispose();
        binding = null;
    };
    const refresh = () => {
        detach();
        if (panel.mode === 'play' && board) {
            binding = bindPanelToBoard(panel, board);
            binding.sync();
        }
    };
    const changed = kind => {
        if (kind === 'mode') refresh();
        if (kind === 'bind') binding?.sync();
    };
    panel.addListener(changed);
    const unsubscribe = subscribeProjectStop(runtime, stop);
    refresh();
    return {dispose() {
        if (disposed) return;
        disposed = true;
        panel.removeListener(changed);
        unsubscribe();
        detach();
    }};
}

export function clearControllerPanel(panel) {
    releaseMomentaryControls(panel);
    // A replacement must re-enter Play so the existing view rebinds/synchronizes
    // the restored controls, even if the previous layout was already in Play.
    panel.setMode('edit');
    for (const name of panel.getWidgetNames()) panel.removeWidget(name);
}

const widgetTypes = new Set(Object.values(WIDGET_TYPES));
const exampleLayoutOwners = new WeakMap();
const objectRecord = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const sameExample = (left, right) => left === right || Boolean(left?.id && left.id === right?.id &&
    left.files?.controller && left.files.controller === right.files?.controller);

/** Validate the incoming records before touching the live panel or its board bindings. */
export function installControllerLayout(runtime, input, {example, ownerNames, required = false} = {}) {
    const panel = runtime?.controllerPanel;
    if (!panel || !Array.isArray(input?.widgets)) throw new Error('Invalid Controller layout.');
    if (input.version != null && input.version !== 1) throw new Error('Unsupported Controller layout version.');
    const skipped = [];
    const names = new Set();
    const widgets = [];
    for (const widget of input.widgets) {
        const {name, type, config, layout, binding} = widget || {};
        if (typeof name !== 'string' || !name.trim() || names.has(name) || !widgetTypes.has(type) ||
            [config, layout, binding].some(value => value != null && !objectRecord(value))) {
            skipped.push(typeof name === 'string' && name.trim() ? name : 'unnamed widget');
            continue;
        }
        names.add(name);
        widgets.push({name, type, config: {...config}, layout: {...layout}, binding: binding ? {...binding} : null});
    }
    const warning = skipped.length ? `Controller layout skipped: ${skipped.join(', ')}.` : '';
    if (skipped.length && (required || !widgets.length)) throw new Error(warning);

    clearControllerPanel(panel);
    const added = new Map();
    for (const widget of widgets) {
        const live = panel.addWidget(widget.name, widget.type, widget.config, widget.layout);
        if (widget.binding) live.binding = {...widget.binding};
        if (!ownerNames || ownerNames.includes(widget.name)) added.set(widget.name, live);
    }
    const mode = input.mode === 'play' ? 'play' : 'edit';
    const layout = {version: 1, widgets, mode, ...(input.hideBindings === true && {hideBindings: true})};
    panel.setHideBindings?.(layout.hideBindings === true);
    panel.setMode(mode);
    if (runtime.stc) runtime.stc.controller = layout;
    if (example && added.size) exampleLayoutOwners.set(runtime, {example, panel, added});
    else exampleLayoutOwners.delete(runtime);
    return {applied: widgets.length > 0, warning};
}

export function exampleControllerNames(runtime, example) {
    const owner = runtime && exampleLayoutOwners.get(runtime);
    if (!owner || !sameExample(owner.example, example) || owner.panel !== runtime.controllerPanel) return [];
    return [...owner.added].filter(([name, widget]) => owner.panel.getWidget(name) === widget).map(([name]) => name);
}

/** A Code example can retire its own controls while leaving manually added controls in place. */
export function retireExampleController(runtime, example) {
    const owner = runtime && exampleLayoutOwners.get(runtime);
    if (!owner || !sameExample(owner.example, example)) return false;
    exampleLayoutOwners.delete(runtime);
    const {panel, added} = owner;
    if (panel !== runtime.controllerPanel) return false;
    let removed = false;
    for (const [name, widget] of added) {
        if (panel.getWidget(name) !== widget) continue;
        releaseMomentaryControls(panel, name);
        panel.removeWidget(name);
        removed = true;
    }
    if (!removed) return false;
    if (!panel.getWidgetNames().length) {
        panel.setMode('edit');
        panel.setHideBindings?.(false);
        if (runtime.stc) delete runtime.stc.controller;
    } else if (runtime.stc) runtime.stc.controller = serializeControllerPanel(panel);
    return true;
}

/** Tuning settings persist; held keys and other transient input do not. */
export function serializeControllerPanel(panel) {
    const data = panel.toJSON();
    for (const widget of data.widgets) {
        const live = panel.getWidget(widget.name);
        if (widget.type === 'button') delete widget.config.inputDisabled;
        if (['slider', 'dial'].includes(widget.type) && Number.isFinite(live?.state.value)) {
            widget.config.value = live.state.value;
        }
    }
    return data;
}

const normalizedKey = value => String(value || '').toLowerCase();
const keyIdentity = event => event.code && event.code !== 'Unidentified' ? event.code : normalizedKey(event.key);
const isTyping = target => !!target?.closest?.(
    'input:not([type="range"]), textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], .cm-editor, .CodeMirror'
);

export function createWidgetButtonInputs(panel, {window: host = globalThis.window,
    document: doc = globalThis.document} = {}) {
    const held = new Map();
    const keyboard = new Map();
    const joystickPointers = new Map();
    let disposed = false;

    const startJoystick = (widget, pointerId) => {
        if (disposed || panel.mode !== 'play' || doc?.hidden || widget.type !== 'joystick' ||
            panel.getWidget(widget.name) !== widget || joystickPointers.has(widget)) return false;
        joystickPointers.set(widget, pointerId);
        return true;
    };
    const isJoystickHeld = widget => joystickPointers.has(widget);
    const moveJoystick = (widget, pointerId, x, y) => {
        if (panel.mode === 'play' && joystickPointers.get(widget) === pointerId &&
            panel.getWidget(widget.name) === widget) panel.setJoystickInput(widget.name, x, y);
    };
    const releaseJoystick = (widget, pointerId) => {
        if (pointerId !== undefined && joystickPointers.get(widget) !== pointerId) return;
        if (joystickPointers.delete(widget) && panel.getWidget(widget.name) === widget) {
            panel.setJoystickInput(widget.name, 0, 0);
        }
    };

    const press = (name, source, direction = null) => {
        const widget = panel.getWidget(name);
        if (disposed || panel.mode !== 'play' ||
            (direction === null ? widget?.type !== 'button' || widget.config.inputDisabled :
                widget?.type !== 'dpad' || !dpadDirections.includes(direction))) return;
        let sources = held.get(name);
        if (!sources) { sources = new Map(); held.set(name, sources); }
        if (sources.has(source)) return;
        const alreadyHeld = [...sources.values()].includes(direction);
        sources.set(source, direction);
        if (alreadyHeld) return;
        if (direction === null) panel.setButtonInput(name, true);
        else panel.setDpadInput(name, direction, true);
    };
    const release = (name, source) => {
        const sources = held.get(name);
        if (!sources) return;
        if (source === undefined) {
            held.delete(name);
            releaseMomentaryControls(panel, name);
            return;
        }
        if (!sources.has(source)) return;
        const direction = sources.get(source);
        sources.delete(source);
        if (!sources.size) held.delete(name);
        if ([...sources.values()].includes(direction)) return;
        const widget = panel.getWidget(name);
        if (direction === null && widget?.type === 'button' && !widget.config.toggle && widget.state.pressed) {
            panel.setButtonInput(name, false);
        } else if (widget?.type === 'dpad' && widget.state[direction]) {
            panel.setDpadInput(name, direction, false);
        }
    };
    const releaseAll = () => {
        for (const name of [...held.keys()]) release(name);
        for (const widget of joystickPointers.keys()) releaseJoystick(widget);
        keyboard.clear();
    };
    const keyDown = event => {
        if (event.defaultPrevented || event.isComposing || event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
            panel.mode !== 'play' || doc?.hidden || isTyping(event.target)) return;
        if (event.target?.closest?.('input[type="range"]') &&
            /^(Arrow|Home$|End$|PageUp$|PageDown$| $)/.test(event.key)) return;
        const key = normalizedKey(event.key);
        const identity = keyIdentity(event);
        if (!key || keyboard.has(identity)) return;
        const names = panel.getWidgets().filter(w => w.type === 'button' && !w.config.inputDisabled && w.config.key &&
            normalizedKey(w.config.key) === key).map(w => w.name);
        if (!names.length) return;
        keyboard.set(identity, names);
        for (const name of names) press(name, `key:${identity}`);
        event.preventDefault();
    };
    const keyUp = event => {
        const identity = keyIdentity(event);
        const names = keyboard.get(identity);
        if (!names) return;
        for (const name of names) release(name, `key:${identity}`);
        keyboard.delete(identity);
        event.preventDefault();
    };
    const visibility = () => { if (doc.hidden) releaseAll(); };
    const forgetKeyAssignments = name => {
        for (const [key, names] of keyboard) {
            const remaining = names.filter(assigned => assigned !== name);
            if (remaining.length) keyboard.set(key, remaining);
            else keyboard.delete(key);
        }
    };
    const changed = (kind, detail) => {
        if (panel.mode !== 'play') releaseAll();
        if (kind === 'remove') {
            for (const widget of joystickPointers.keys()) {
                if (widget.name === detail.name) releaseJoystick(widget);
            }
            held.delete(detail.name);
            forgetKeyAssignments(detail.name);
        }
        if (kind === 'rename') {
            releaseJoystick(panel.getWidget(detail.newName));
            if (held.delete(detail.oldName)) {
                releaseMomentaryControls(panel, detail.newName);
                forgetKeyAssignments(detail.oldName);
            }
        }
        if (kind === 'config' && panel.getWidget(detail.name)?.config.inputDisabled) {
            release(detail.name);
            forgetKeyAssignments(detail.name);
        }
    };
    host?.addEventListener('keydown', keyDown);
    host?.addEventListener('keyup', keyUp);
    host?.addEventListener('blur', releaseAll);
    doc?.addEventListener('visibilitychange', visibility);
    panel.addListener(changed);
    return {press, release, releaseAll, startJoystick, isJoystickHeld, moveJoystick, releaseJoystick, dispose() {
        if (disposed) return;
        releaseAll();
        disposed = true;
        panel.removeListener(changed);
        host?.removeEventListener('keydown', keyDown);
        host?.removeEventListener('keyup', keyUp);
        host?.removeEventListener('blur', releaseAll);
        doc?.removeEventListener('visibilitychange', visibility);
    }};
}
