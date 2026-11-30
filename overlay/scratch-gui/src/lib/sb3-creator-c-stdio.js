// A small, lossless subset of handwritten C for the Scratch stage.
const string = String.raw`"(?:[^"\\\r\n]|\\["\\nrt])*"`;
const output = new RegExp(
    String.raw`\s*(?:puts\s*\(\s*(${string})|printf\s*\(\s*(${string})\s*(?:,\s*(${string}))?)\s*\)\s*;`,
    'y'
);

export function readStdioC (source) {
    const main = /^\s*#\s*include\s*<stdio\.h>[^\S\r\n]*\r?\n\s*int\s+main\s*\(\s*(?:void\s*)?\)\s*\{/.exec(source);
    if (!main) return null;
    const body = source.slice(main[0].length);
    const calls = new RegExp(output);
    const messages = [];
    let end = 0;
    for (let call; (call = calls.exec(body));) {
        const [, puts, format, argument] = call;
        if (puts) {
            messages.push(JSON.parse(puts) + '\n');
        } else {
            const specifiers = JSON.parse(format).match(/%[\s\S]?/g) || [];
            if (specifiers.some(token => token !== '%%' && token !== '%s') ||
                specifiers.filter(token => token === '%s').length !== Number(argument !== undefined)) return null;
            messages.push(JSON.parse(format).replace(/%%|%s/g, token => token === '%%' ? '%' : JSON.parse(argument)));
        }
        end = calls.lastIndex;
    }
    if (!messages.length || !/^\s*(?:return\s+0\s*;\s*)?\}\s*$/.test(body.slice(end))) return null;
    return {pseudocode: `SPRITE Main:\n  WHEN flag clicked:\n    say ${JSON.stringify(messages.join('').replace(/\r?\n$/, ''))}\n`};
}
