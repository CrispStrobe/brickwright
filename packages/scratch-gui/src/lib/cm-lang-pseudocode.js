/**
 * Minimal CodeMirror 6 language mode for BrickWright pseudocode.
 * StreamLanguage — no Lezer grammar needed for keyword + string + comment highlighting.
 */
import {LanguageSupport, StreamLanguage, indentService} from '@codemirror/language';

const STRUCTURAL = /^(SPRITE|STAGE|GLOBAL|LOCAL|LIST|SHAPE|COSTUME|BACKDROP|SOUND|WHEN|DEFINE|DEVICE|PIN|CLOCK)$/;
const CONTROL = /^(IF|THEN|ELSE|FOREVER|REPEAT|UNTIL|FAST|STOP)$/;
const KEYWORD = /^(set|change|say|think|ask|wait|move|turn|go|glide|point|broadcast|create|delete|stop|add|insert|replace|call|play|hide|show|switch|next|when|and|or|not|of|to|by|until|contains|mod|join|item|pick|random|round|sqrt|length|clone|myself|OUTPUT|INPUT|ANALOG|ACTIVE|LOW|HIGH)$/i;

const pseudocodeMode = {
    startState: () => ({}),
    token (stream) {
        // Comments
        if (stream.match(/^#.*/)) return 'comment';
        // Strings
        if (stream.match(/^"(?:[^"\\]|\\.)*"/)) return 'string';
        if (stream.match(/^'(?:[^'\\]|\\.)*'/)) return 'string';
        // Numbers
        if (stream.match(/^0x[0-9a-fA-F]+/)) return 'number';
        if (stream.match(/^\d+(\.\d+)?/)) return 'number';
        // Words
        if (stream.match(/^[A-Za-z_]\w*/)) {
            const word = stream.current();
            if (STRUCTURAL.test(word)) return 'keyword';
            if (CONTROL.test(word)) return 'keyword';
            if (KEYWORD.test(word)) return 'variableName';
            return null;
        }
        stream.next();
        return null;
    },
    languageData: {
        commentTokens: {line: '#'}
    }
};

// Only a colon outside a string or comment opens an indented body. Keep
// incomplete strings local to this line while the user is still typing.
const opensBlock = text => {
    let quote = null;
    let escaped = false;
    let last = '';
    for (const char of text) {
        if (quote) {
            if (escaped) escaped = false;
            else if (char === '\\') escaped = true;
            else if (char === quote) quote = null;
        } else if (char === '#') {
            break;
        } else if (char === '"' || char === "'") {
            quote = char;
            last = char;
        } else if (/\S/.test(char)) {
            last = char;
        }
    }
    return !quote && last === ':';
};

const newlineIndent = indentService.of((context, pos) => {
    // Enter asks for indentation with a simulated line break. Let its normal
    // command insert the newline and spaces together, as one undoable edit.
    // Pasting and other indentation commands do not run this rule.
    if (context.simulatedBreak !== pos) return undefined;
    const before = context.lineAt(pos, -1);
    // Between paired brackets CodeMirror simulates two breaks and an empty
    // middle line. Take the base indentation from the original line start.
    const lineStart = context.state.doc.lineAt(pos).from;
    return context.lineIndent(lineStart, -1) + (opensBlock(before.text) ? context.unit : 0);
});

export const pseudocode = () => new LanguageSupport(StreamLanguage.define(pseudocodeMode), newlineIndent);
