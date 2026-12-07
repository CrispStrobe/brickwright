import {evaluateProgram} from './model.js';
import {validateWorkspace} from './workspace.js';

export const LOGIKUS_TEST_WIDGET = 'logikus_test';
export const LOGIKUS_SWITCH_WIDGETS = Object.freeze(Array.from({length: 10}, (_, index) => `logikus_S${index}`));
export const LOGIKUS_LAMP_WIDGETS = Object.freeze(Array.from({length: 10}, (_, index) => `logikus_L${index}`));

const definitions = [
    ...LOGIKUS_SWITCH_WIDGETS.map((name, index) => ({name, type: 'slider', index})),
    ...LOGIKUS_LAMP_WIDGETS.map((name, index) => ({name, type: 'bargraph', index})),
    {name: LOGIKUS_TEST_WIDGET, type: 'button'}
];
const byName = new Map(definitions.map(control => [control.name, control]));
const controlFor = (widget, legacyName = widget?.name) => {
    if (widget?.config.logikus !== true) return null;
    const control = byName.get(widget.config.logikusControl ?? legacyName);
    return control?.type === widget.type ? control : null;
};

export function logikusWidgetBindings (panel) {
    const bindings = new Map();
    for (const widget of panel.getWidgets()) {
        const control = controlFor(widget);
        if (control && !bindings.has(control.name)) bindings.set(control.name, widget);
    }
    return bindings;
}
const equalInputs = (a, b) => a && b && a.button === b.button &&
    a.switches.every((value, index) => value === b.switches[index]);

/**
 * The GUI owns this connection, independently of the Lab and Widgets views.
 * install() explicitly adds missing controls; sync() only updates controls
 * already present, so restoring a project cannot resurrect a deleted layout.
 */
export function connectLogikusController (panel, {getWorkspace, onInputs}) {
    let disposed = false;
    let updating = false;
    let lastInputs = null;

    const guarded = action => {
        const previous = updating;
        updating = true;
        try { return action(); } finally { updating = previous; }
    };

    const sync = (input, button = false) => {
        if (disposed) return null;
        const workspace = validateWorkspace(input);
        const inputs = {switches: workspace.switches.slice(), button: Boolean(button)};
        const result = evaluateProgram(workspace.program, inputs);
        lastInputs = inputs;
        if (!workspace.controller) return result;
        const bindings = logikusWidgetBindings(panel);
        guarded(() => {
            for (let index = 0; index < 10; index++) {
                const slider = bindings.get(LOGIKUS_SWITCH_WIDGETS[index]);
                if (slider) {
                    if (slider.layout.label !== workspace.program.switchLabels[index]) {
                        panel.setWidgetLayout(slider.name, {label: workspace.program.switchLabels[index]});
                    }
                    if (slider.state.value !== inputs.switches[index]) panel.setSliderInput(slider.name, inputs.switches[index]);
                }
                const lamp = bindings.get(LOGIKUS_LAMP_WIDGETS[index]);
                const value = result.lamps[index] ? 1 : 0;
                if (lamp) {
                    const label = workspace.program.lampLabels[index];
                    if (lamp.layout.label !== label) panel.setWidgetLayout(lamp.name, {label});
                    if (lamp.config.label !== label) panel.setWidgetConfig(lamp.name, {label});
                    if (lamp.state.value !== value) panel.setBargraphValue(lamp.name, value);
                }
            }
            const test = bindings.get(LOGIKUS_TEST_WIDGET);
            if (test && test.state.pressed !== inputs.button) {
                panel.setButtonInput(test.name, inputs.button);
            }
        });
        return result;
    };

    const install = (input, controlName) => {
        if (disposed) throw new Error('The Logikus controller connection is closed.');
        const workspace = validateWorkspace(input);
        const selected = controlName ? definitions.filter(entry => entry.name === controlName) : definitions;
        if (!selected.length) throw new Error('Unknown Logikus control.');
        const bindings = logikusWidgetBindings(panel);
        // Preflight the selected controls before any widget, label or mode changes.
        for (const {name} of selected) {
            if (!bindings.has(name) && panel.getWidget(name)) {
                throw new Error(`Cannot add Logikus controls: widget "${name}" already belongs to another control. Rename it first.`);
            }
        }
        const existing = panel.getWidgets();
        const baseY = existing.length ? Math.max(...existing.map(widget =>
            (Number.isFinite(widget.layout.y) ? widget.layout.y : 0) +
            (Number.isFinite(widget.layout.h) ? widget.layout.h : 160))) + 24 : 24;
        guarded(() => {
            for (const {name, type, index} of selected) {
                const isSwitch = type === 'slider';
                const label = type === 'button' ? 'Test / T' :
                    (isSwitch ? workspace.program.switchLabels[index] : workspace.program.lampLabels[index]);
                const identity = {logikus: true, logikusControl: name};
                const config = type === 'button' ? {...identity, toggle: false, pressed: false} :
                    {...identity, min: 0, max: 1, value: isSwitch ? workspace.switches[index] : 0,
                        ...(isSwitch ? {step: 1} : {segments: 1, label})};
                const widget = bindings.get(name);
                if (widget) {
                    const changed = Object.fromEntries(Object.entries(config)
                        .filter(([key, value]) => widget.config[key] !== value));
                    if (Object.keys(changed).length) panel.setWidgetConfig(widget.name, changed);
                    if (widget.layout.label !== label) panel.setWidgetLayout(widget.name, {label});
                } else {
                    const layout = controlName ? {x: 24, y: baseY, w: 144, h: isSwitch ? 76 : 64, label} :
                        type === 'button' ? {x: 24, y: baseY + 360, w: 144, h: 64, label} :
                        {x: 24 + (index % 5) * 164, y: baseY + Math.floor(index / 5) * 176 + (isSwitch ? 76 : 0),
                            w: 144, h: isSwitch ? 76 : 64, label};
                    panel.addWidget(name, type, config, layout);
                }
            }
            if (!controlName) panel.setMode('play');
            sync({...workspace, controller: true}, false);
        });
        return {...workspace, controller: true};
    };

    const changed = (kind, detail = {}) => {
        if (disposed || updating) return;
        if (kind === 'rename') {
            const widget = panel.getWidget(detail.newName);
            const control = controlFor(widget, detail.oldName);
            if (control && widget.config.logikusControl === undefined) {
                guarded(() => panel.setWidgetConfig(widget.name, {logikusControl: control.name}));
            }
        }
        const workspace = getWorkspace();
        if (!workspace?.controller) return;
        if (kind === 'input') {
            const widget = panel.getWidget(detail.name);
            const control = controlFor(widget);
            if (panel.mode !== 'play' || !control || control.type === 'bargraph') return;
            const bindings = logikusWidgetBindings(panel);
            if (bindings.get(control.name) !== widget) return;
            const inputs = {
                switches: workspace.switches.map((fallback, index) => {
                    const slider = bindings.get(LOGIKUS_SWITCH_WIDGETS[index]);
                    return Number.isFinite(slider?.state.value) ? (slider.state.value >= 0.5 ? 1 : 0) : fallback;
                }),
                button: Boolean(bindings.get(LOGIKUS_TEST_WIDGET)?.state.pressed)
            };
            if (!equalInputs(inputs, lastInputs)) onInputs(inputs);
            sync({...workspace, switches: inputs.switches}, inputs.button);
        } else if (['add', 'remove', 'rename', 'mode', 'config'].includes(kind)) {
            // Restore handlers add controls one at a time. Each newly added
            // control receives the authoritative workspace value immediately.
            const test = logikusWidgetBindings(panel).get(LOGIKUS_TEST_WIDGET);
            const button = kind !== 'mode' && panel.mode === 'play' && test ?
                Boolean(lastInputs?.button) : false;
            if (lastInputs?.button && !button) onInputs({switches: workspace.switches.slice(), button: false});
            sync(workspace, button);
        }
    };
    panel.addListener(changed);

    return {install, sync, dispose () {
        if (disposed) return;
        panel.removeListener(changed);
        const workspace = getWorkspace();
        // Releasing the button also extinguishes outputs that depend on it.
        if (workspace?.controller) sync(workspace, false);
        disposed = true;
    }};
}
