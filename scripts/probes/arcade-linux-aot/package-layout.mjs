// SPDX-License-Identifier: BSD-3-Clause
export const legacyRuntimeFiles = Object.freeze(['host.c', 'host.h', 'values.h']);
export const previousRuntimeFiles = Object.freeze([...legacyRuntimeFiles,
    'particle-host.inc', 'particle-host.LICENSE', 'status-bar-host.inc', 'status-bar-host.LICENSE'].sort());

export const endingRuntimeFiles = Object.freeze([...previousRuntimeFiles, 'finish-host.inc', 'movement-animation-host.inc'].sort());
export const scoreRuntimeFiles = Object.freeze([...endingRuntimeFiles, 'score-store.inc'].sort());
export const runtimeFiles = Object.freeze([...scoreRuntimeFiles,
    'action-animation-host.inc', 'list-host.inc', 'mutable-image-host.inc', 'number-prompt-host.inc'].sort());

export function packagePaths (runtime = runtimeFiles) {
    return ['LICENSE', 'README.md', 'arcade-probe', 'generated/game.c',
        ...runtime.map(name => 'runtime/' + name), 'source/game.ts'].sort();
}
