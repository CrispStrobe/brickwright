// The DOS tokenizer accepts lower-case keywords and expects a numbered
// listing. Adapt the input at the execution boundary and keep the editor text.
export function ubasicSource (source) {
    const lines = source.split(/\r\n|\r|\n/).filter(line => line.trim());
    const numbered = lines.filter(line => /^\s*\d+(?:\s|[a-z]|$)/i.test(line)).length;
    if (numbered && numbered !== lines.length) {
        throw new Error('uBASIC needs either every line numbered or every line unnumbered.');
    }
    return lines.map((line, index) => {
        const text = line.trim().replace(/"[^"\r\n]*"|[A-Z]+/g,
            token => token.startsWith('"') ? token : token.toLowerCase());
        return numbered ? text : `${(index + 1) * 10} ${text}`;
    }).join('\n') + '\n';
}
