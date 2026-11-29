// SPDX-License-Identifier: BSD-3-Clause
import SB3Creator from '../sb3-creator-register-art.js';
import {generateCowgol as emitCowgol} from '../sb3-creator-cowgol.js';
import {validateCrispBasicProject, crispBasicModeError} from '../sb3-creator-crispbasic-mode.js';

export {default} from '../sb3-creator-cowgol-reader.js';

export function generateCowgol(project, options) {
    if (validateCrispBasicProject(project)) throw crispBasicModeError('Cowgol');
    return emitCowgol(new SB3Creator(), project, options);
}
