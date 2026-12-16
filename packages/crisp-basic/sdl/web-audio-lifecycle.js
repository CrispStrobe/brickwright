// SPDX-License-Identifier: BSD-3-Clause
// The pinned SDL port asks Emscripten to register resume listeners when it
// creates an AudioContext. Keep the registrations with this SDL module.
addToLibrary({
    $crispAudioUnlockListeners: [],
    $crispRemoveAudioUnlockListeners__deps: ['$crispAudioUnlockListeners'],
    $crispRemoveAudioUnlockListeners: function() {
        for (const [target, event, resume] of crispAudioUnlockListeners)
            target.removeEventListener(event, resume);
        crispAudioUnlockListeners.length = 0;
    },
    $autoResumeAudioContext__deps: ['$crispRemoveAudioUnlockListeners', '$crispAudioUnlockListeners'],
    $autoResumeAudioContext: function(context, elements) {
        crispRemoveAudioUnlockListeners();
        if (context.state !== 'suspended') return;
        const resume = () => {
            if (context.state === 'suspended') context.resume().catch(() => {});
        };
        for (const target of elements || [document, Module['canvas']]) {
            if (!target) continue;
            for (const event of ['keydown', 'mousedown', 'touchstart']) {
                target.addEventListener(event, resume, {once: true});
                crispAudioUnlockListeners.push([target, event, resume]);
            }
        }
    }
});
