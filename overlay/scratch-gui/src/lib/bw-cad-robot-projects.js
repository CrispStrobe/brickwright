// SPDX-License-Identifier: BSD-3-Clause
import {setProjectTitle} from '../reducers/project-title';
import {nativeMessage} from './native-dialog';
import {CAD_ROBOT_EXAMPLES} from './bw-cad-robot-catalog.js';
import loadProjectFile from './bw-project-load.js';
import {inspectBrickwrightState} from './bw-project-bundle.js';

export const ROBOT_PROJECT_OPENED = 'bw-cad-robot-project-opened';

export async function openCadRobotProject (vm, id, locale = 'en', {signal, isCurrent, onCommit} = {}) {
    const current = () => !signal?.aborted && isCurrent?.() !== false;
    if (!current()) return false;
    const item = CAD_ROBOT_EXAMPLES.find(entry => entry.id === id);
    if (!item) throw new Error('This shape has no complete robot project');
    const de = locale.startsWith('de');
    const note = de ? item.simulationNoteDe : item.simulationNote;
    const question = de ?
        `${item.name} als komplettes Projekt öffnen? Modell, Programm, Schaltung und Widgets werden ersetzt. Speichere zuerst deine Arbeit.` :
        `Open ${item.name} as a complete project? This replaces the model, program, circuit and widgets. Save your work first.`;
    let committing = false;
    try {
        if (!await nativeMessage(note ? `${note}\n\n${question}` : question, true) || !current()) return false;
        const response = await fetch(new URL(`static/cad-robots/${item.file}`, document.baseURI), {signal});
        if (!current()) return false;
        if (!response.ok) throw new Error(de ?
            'Roboterprojekt konnte nicht geladen werden.' : 'Robot project could not be loaded.');
        const bytes = await response.arrayBuffer();
        if (!current()) return false;
        const inspection = await inspectBrickwrightState(bytes);
        if (!current()) return false;
        if (inspection.outcome !== 'loaded' || JSON.parse(inspection.cadText || 'null')?.id !== id ||
            !inspection.state?.['bw-ctl-widgets'] || !inspection.state?.['bw-circuit-autosave']) {
            throw new Error('Incomplete or incompatible robot project');
        }
        await loadProjectFile(vm, bytes, item.file, {beforeCommit: () => {
            if (!current()) throw new DOMException('CAD robot project opening was cancelled.', 'AbortError');
            committing = true;
            onCommit?.();
            vm.stopAll();
        }});
    } catch (error) {
        if (!committing && !current()) return false;
        throw error;
    }
    window.__brickwrightStore?.dispatch(setProjectTitle(item.name));
    window.dispatchEvent(new CustomEvent(ROBOT_PROJECT_OPENED, {detail: {id, name: item.name}}));
    return true;
}
