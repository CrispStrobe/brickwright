// SPDX-License-Identifier: BSD-3-Clause
// Line-level debugging of MicroPython typed in Code, on the settrace-enabled
// micro:bit simulator firmware.
//
// A tracer installed with sys.settrace sees no line events of the frame that
// was already running when it was installed (CPython and MicroPython's
// profiler alike). Typed programs are mostly top-level code, so the prelude
// installs the tracer and then runs the editor text, embedded verbatim as a
// string, with exec() in a fresh globals dictionary. That is a new frame, its
// line numbers are the editor's own lines, and its code is named '<string>'.
// The serial protocol is the generated-program debugger's: `\x1eL<line>` per
// traced line, a halt at breakpoint lines or while stepping that dumps
// variables (`\x1eV`) and the call chain (`\x1eK`), then `s`/`c` to resume.
// While halted, `\x1eb<line>,<line>` replaces the breakpoint set; the tracer
// never reads serial input while the program runs (its own input() owns it).

// A copy of the serializer the generated-program debugger uses (sb3-creator's
// BW_JSON_PY): the simulator firmware ships no `json` module. Kept here
// because sb3-creator.js is vendored from its pinned upstream.
const JSON_HELPER = Object.freeze([
    "def _bw_json(o):",
    "    # The sim firmware ships no `json` module (measured 2026-08-19),",
    "    # so the dumps serialize themselves. Output is strict JSON for the",
    "    # plain shapes state actually takes; anything exotic goes through",
    "    # repr as a string.",
    "    if o is None:",
    "        return 'null'",
    "    if o is True:",
    "        return 'true'",
    "    if o is False:",
    "        return 'false'",
    "    if isinstance(o, int) or isinstance(o, float):",
    "        return str(o)",
    "    if isinstance(o, str):",
    "        r = '\"'",
    "        for ch in o:",
    "            if ch == '\"' or ch == '\\\\':",
    "                r += '\\\\' + ch",
    "            elif ch == '\\n':",
    "                r += '\\\\n'",
    "            elif ch == '\\r':",
    "                r += '\\\\r'",
    "            elif ch == '\\t':",
    "                r += '\\\\t'",
    "            else:",
    "                r += ch",
    "        return r + '\"'",
    "    if isinstance(o, list) or isinstance(o, tuple):",
    "        return '[' + ','.join([_bw_json(x) for x in o]) + ']'",
    "    if isinstance(o, dict):",
    "        return '{' + ','.join([_bw_json(str(k)) + ':' + _bw_json(o[k]) for k in o]) + '}'",
    "    return _bw_json(repr(o))"
]);

export function withAuthoredTrace (source, {breakpoints = [], jsonHelper = JSON_HELPER} = {}) {
    if (!Array.isArray(jsonHelper) || !jsonHelper.length) throw new TypeError('the trace needs its JSON helper');
    const text = String(source).replace(/\r\n?/g, '\n');
    const authoredLines = text.split('\n').length;
    const prelude = [
        '# --- BrickWright source trace (prelude; your program starts below) ---',
        'import sys',
        '_bw_step = 0',
        '_bw_last = 0  # @bw-last',
        '_bw_bl = set()  # @bw-breaks',
        "_bw_g = {'__name__': '__main__'}",
        'def _bw_stack(frame):',
        '    k = []',
        '    f = frame',
        '    while f:',
        '        try:',
        '            k.append(f.f_code.co_name)',
        '        except Exception:',
        "            k.append('?')",
        '        f = f.f_back',
        '    return k',
        ...jsonHelper,
        '# Plain, user-named values only: at module level f_locals is the',
        '# globals dict itself, builtins included.',
        'def _bw_vars(d, v):',
        '    try:',
        '        for k in d:',
        "            if not k.startswith('_'):",
        '                x = d[k]',
        '                if x is None or isinstance(x, (bool, int, float, str, list, tuple, dict)):',
        '                    v[k] = x',
        '    except Exception:',
        '        pass',
        'def _bw_halt(frame):',
        '    global _bw_step, _bw_bl',
        '    _bw_step = 0',
        '    v = {}',
        '    _bw_vars(_bw_g, v)',
        '    try:',
        '        _bw_vars(frame.f_locals, v)',
        '    except Exception:',
        '        pass',
        '    try:',
        "        print('\\x1eV' + _bw_json(v))",
        '    except Exception:',
        '        pass',
        '    try:',
        "        print('\\x1eK' + _bw_json(_bw_stack(frame)))",
        '    except Exception:',
        '        pass',
        '    while True:',
        '        try:',
        '            c = input()',
        '        except Exception:',
        '            return',
        '        # Only our commands arrive while halted. The simulator may drop the',
        '        # \\x1e marker, so strip it and read the command letter.',
        "        c = c.replace('\\x1e', '').strip()",
        "        if c[:1] == 'b':",
        '            # Breakpoints changed while paused: b<line>,<line>...',
        "            _bw_bl = set(int(x) for x in c[1:].split(',') if x.strip().isdigit())",
        '            continue',
        '        c = c[-1:]',
        "        if c == 's':",
        '            _bw_step = 1',
        '            return',
        "        if c == 'c':",
        '            return',
        'def _bw_tr(frame, event, arg):',
        "    if event == 'line':",
        '        n = frame.f_lineno',
        '        try:',
        "            mine = frame.f_code.co_filename == '<string>'",
        '        except Exception:',
        '            mine = True',
        '        if mine and 1 <= n <= _bw_last:',
        "            print('\\x1eL' + str(n))",
        '            if _bw_step or n in _bw_bl:',
        '                _bw_halt(frame)',
        '    return _bw_tr',
        'try:',
        '    sys.settrace(_bw_tr)',
        'except AttributeError:',
        "    print('\\x1eE' + 'this firmware has no sys.settrace')",
        // A JSON string literal is a valid Python string literal.
        `_bw_src = ${JSON.stringify(text)}`,
        'exec(_bw_src, _bw_g)'
    ];
    const traced = [...new Set(breakpoints.filter(line => Number.isSafeInteger(line) && line >= 1 &&
        line <= authoredLines))].sort((a, b) => a - b);
    const resolved = prelude.map(line => line.endsWith('# @bw-last') ? `_bw_last = ${authoredLines}` :
        line.endsWith('# @bw-breaks') ? `_bw_bl = ${traced.length ? `set((${traced.join(', ')},))` : 'set()'}` : line);
    // The controller maps traced lines to blocks; authored lines have none.
    const lineMap = Object.fromEntries(Array.from({length: authoredLines}, (_, i) => [i + 1, null]));
    return {code: `${resolved.join('\n')}\n`, offset: 0, lines: authoredLines, lineMap, breakpoints: traced};
}
