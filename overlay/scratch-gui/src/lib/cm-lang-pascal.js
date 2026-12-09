// SPDX-License-Identifier: BSD-3-Clause
/**
 * Common Pascal lexical colouring for the existing Pascal editor profiles.
 * This is not a dialect validator: compiler/runtime admission stays with the
 * selected profile. Extension keywords and comment/string forms need an
 * explicit dialect mode rather than changing the common mode for every user.
 */
import {StreamLanguage} from '@codemirror/language';

const keywords = /^(and|array|begin|case|const|div|do|downto|else|end|file|for|function|goto|if|in|label|mod|nil|not|of|or|packed|procedure|program|record|repeat|set|then|to|type|until|var|while|with)$/i;
const types = /^(boolean|char|integer|real|text)$/i;

const comment = (stream, state) => {
    while (!stream.eol()) {
        if (stream.match(state.commentEnd)) {
            state.commentEnd = null;
            break;
        }
        stream.next();
    }
    return 'comment';
};

const pascalMode = {
    name: 'pascal',
    startState: () => ({commentEnd: null}),
    token (stream, state) {
        if (state.commentEnd) return comment(stream, state);
        if (stream.eatSpace()) return null;
        if (stream.match('(*')) {
            state.commentEnd = '*)';
            return comment(stream, state);
        }
        if (stream.eat('{')) {
            state.commentEnd = '}';
            return comment(stream, state);
        }
        if (stream.eat("'")) {
            // A doubled apostrophe is part of the string. An unfinished
            // string ends at this line so one missing quote cannot colour
            // the rest of the document as a string while the user edits.
            while (!stream.eol()) {
                if (stream.next() === "'" && !stream.eat("'")) break;
            }
            return 'string';
        }
        // Require a digit after a decimal point: 1..10 is a subrange, and
        // the program's terminating dot is never part of an integer token.
        if (stream.match(/^\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/)) return 'number';
        if (stream.match(/^[A-Za-z_][A-Za-z_0-9]*/)) {
            const word = stream.current();
            return keywords.test(word) ? 'keyword' : types.test(word) ? 'typeName' :
                /^(true|false)$/i.test(word) ? 'bool' : 'variableName';
        }
        if (stream.match(/^(?::=|<>|<=|>=|\.\.|[+*/=<>^-])/)) return 'operator';
        if (stream.match(/^[()[\]]/)) return 'bracket';
        if (stream.match(/^[;:,.]/)) return 'punctuation';
        stream.next();
        return null;
    },
    languageData: {commentTokens: {block: {open: '{', close: '}'}}}
};

export const pascal = () => StreamLanguage.define(pascalMode);
