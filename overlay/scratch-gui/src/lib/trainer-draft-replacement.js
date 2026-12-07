// SPDX-License-Identifier: BSD-3-Clause
import {CP1_WORKSPACE_KEY, validateCp1Workspace} from './cp1-project.js';
import {CARDIAC_WORKSPACE_KEY, validateCardiacWorkspace} from './cardiac-project.js';

/** Return a guard for the approved workspace, or null if the replacement was refused. */
export async function confirmTrainerDraftReplacement ({
    storage, kind, source, inputDeck = '', inputMode = 'manual', configuration, german, confirmAsync, isCurrent
}) {
    const cp1 = kind === 'cp1';
    const key = cp1 ? CP1_WORKSPACE_KEY : CARDIAC_WORKSPACE_KEY;
    const validate = cp1 ? validateCp1Workspace : validateCardiacWorkspace;
    const read = () => {
        let raw;
        try { raw = storage?.getItem(key); }
        catch (error) { return {snapshot: undefined}; }
        if (raw == null) return {snapshot: null};
        let draft;
        try { draft = validate(JSON.parse(raw)).project; }
        catch (error) { return {snapshot: raw, unrecognized: true}; }
        if (!draft) return {snapshot: raw, unrecognized: true};
        // Opening the CARDIAC host updates active independently of draft edits.
        const {active, ...contents} = draft;
        return {snapshot: JSON.stringify(contents), draft};
    };
    const before = read();
    const unchanged = () => read().snapshot === before.snapshot;
    const {draft} = before;
    const sourceChanges = draft?.source.trim() && draft.source !== source;
    const settingsChange = cp1 ? configuration && draft && (draft.rom ||
        draft.configuration.expansion !== configuration.expansion || draft.configuration.clockHz !== configuration.clockHz) :
        draft && (draft.loadedProgram || draft.inputMode !== inputMode ||
            (draft.inputDeck.trim() && draft.inputDeck !== inputDeck));
    if (before.unrecognized || sourceChanges || settingsChange) {
        const prompt = german ? 'Den aktuellen Trainer-Entwurf durch dieses Beispiel ersetzen?' :
            'Replace the current trainer draft with this example?';
        if (!await confirmAsync(prompt)) return null;
    }
    return isCurrent() && unchanged() ? unchanged : null;
}
