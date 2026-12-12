// SPDX-License-Identifier: BSD-3-Clause
import {StreamLanguage} from '@codemirror/language';
import {basic6502Cpu} from './basic-6502-profiles.js';
import {scanAssembly} from '../../../../packages/crisp-basic/src/assembler/editor.mjs';

const tags = {
    name: 'variableName', keyword: 'keyword', number: 'number', bracket: 'bracket',
    opcode: 'operatorKeyword', register: 'typeName', label: 'labelName', string: 'string', comment: 'comment'
};

// Reuse the supplier's incomplete-source lexer. Carry only the block state
// between rows. A synthetic preceding record opens the block when needed,
// leaving line numbers, labels and statement starts on the real row intact.
export const bbc6502 = (profile = 'bbc6502') => StreamLanguage.define({
    name: profile,
    startState: () => ({inside: false}),
    copyState: state => ({inside: state.inside}),
    token (stream, state) {
        if (stream.sol()) {
            const prefix = state.inside ? '[\n' : '';
            const {rows} = scanAssembly(`${prefix}${stream.string}\n`, basic6502Cpu(profile));
            state.row = rows[rows.length - 2];
            state.inside = rows[rows.length - 1].inside;
            state.index = 0;
        }
        const token = state.row.tokens[state.index];
        if (!token) {
            stream.skipToEnd();
            return null;
        }
        const start = token.start - state.row.offset;
        if (stream.pos < start) {
            stream.pos = start;
            return null;
        }
        state.index++;
        stream.pos = start + token.text.length;
        return tags[token.kind] || null;
    }
});
