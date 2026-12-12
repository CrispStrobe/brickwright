// SPDX-License-Identifier: BSD-3-Clause
// The shared console lessons on the Pascal-P5 Stage profile. Their Pascal is
// ISO 7185 (program header, integer arithmetic, `:1` field widths), which P5
// compiles unchanged, so Stage Pascal-P5 has the same twelve lessons as ACK.
import {ackClassicConsoleLessons} from './code-example-ack-frontends.js';
import {PASCAL_P5_ACTION} from './code-source-document.js';

export default ackClassicConsoleLessons.filter(({programs}) => programs.pascal).map(({id, title, programs}) => ({
    id: `pascal-p5-${id}`, key: `code:pascal-p5-${id}`, title, language: 'pascal', kind: 'stage', origin: 'code',
    pascalEngine: 'pascal-p5', routes: ['pascal-p5'], runProfile: PASCAL_P5_ACTION,
    pascalProvider: 'standalone-pascal', source: programs.pascal.trimEnd() + '\n'
}));
