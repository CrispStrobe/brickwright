// SPDX-License-Identifier: BSD-3-Clause
import {CP1_WORKSPACE_KEY, validateCp1Workspace} from './cp1-project.js';
import {CARDIAC_WORKSPACE_KEY, validateCardiacWorkspace} from './cardiac-project.js';

/** Return a guard for the approved listing and deck, or null if the replacement was refused. */
export async function confirmTrainerDraftReplacement ({storage, kind, source, inputDeck = '', german, confirmAsync, isCurrent}) {
    const cp1 = kind === 'cp1';
    const key = cp1 ? CP1_WORKSPACE_KEY : CARDIAC_WORKSPACE_KEY;
    const validate = cp1 ? validateCp1Workspace : validateCardiacWorkspace;
    const read = () => {
        try {
            const draft = validate(JSON.parse(storage?.getItem(key))).project;
            return {source: draft?.source ?? '', deck: draft?.inputDeck ?? ''};
        } catch (error) { return {source: '', deck: ''}; }
    };
    const before = read();
    const unchanged = () => {
        const draft = read();
        return draft.source === before.source && draft.deck === before.deck;
    };
    if ((before.source.trim() && before.source !== source) || (before.deck.trim() && before.deck !== inputDeck)) {
        const prompt = german ? 'Den aktuellen Trainer-Entwurf durch dieses Beispiel ersetzen?' :
            'Replace the current trainer draft with this example?';
        if (!await confirmAsync(prompt)) return null;
    }
    return isCurrent() && unchanged() ? unchanged : null;
}
