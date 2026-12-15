// SPDX-License-Identifier: BSD-3-Clause
// Routine addresses and indirect PROC/FN calls (roadmap P20-C3).
// Original implementation; no interpreter code is incorporated. The rules
// follow the pinned BBCSDL sources, named where a rule comes from:
//
// - bbmain.c getdef()/locate(): ^PROCname and ^FNname( yield the address of
//   the routine's entry in the interpreter's PROC/FN list, the word that
//   holds its DEF pointer (a pointer into the program text). The name is
//   matched with its opening parenthesis, so ^FNx() names DEF FNx(...) and
//   ^FNx names DEF FNx; anything else is "No such FN/PROC". The list is
//   filled by the DEF scan (bbexec.c defscan), which runs at the first call
//   of any PROC/FN, at INSTALL and when an indirect call finds a zero entry.
//   Before it has run, ^PROCname is error 29. Raising HIMEM above the
//   library base empties the lists (THIMEML); the next scan creates new
//   entries at new addresses.
// - bbexec.c argue(): an FNx() or PROCx() actual given to a RETURN formal
//   loads the entry as a pointer (ATYPE), so the formal receives the DEF
//   pointer; on return the formal is stored back into the entry.
// - bbmain.c getdef() '(' branch and bbexec.c procfn(): PROC(p) and FN(p)
//   evaluate the item p; below &10000 is error 8. A zero 32-bit word at p
//   runs the DEF scan and raises error 29. Otherwise the pointer-sized word
//   at p is the DEF pointer, and argue() binds the arguments: a call with
//   arguments to a routine without parameters is error 16, and a count
//   mismatch is error 31 after the common arguments were evaluated.
//
// Compiled model (validation/ide-indirect-20261204/README.md):
// - Each routine whose address a program can obtain gets a slot in the
//   profile-1 heap (one block per DEF-scan generation) and, per library load,
//   a token: a heap address standing for its DEF pointer. Dispatch maps a
//   slot or a token to the compiled routine; every other value is refused at
//   run time, because the reference would execute whatever bytes it names.
// - Slot and token bytes are refused to raw memory access: the reference
//   would read its own list and program text, which compiled programs do
//   not have.
// Native routine addresses use raw-memory admission. WASM dispatch uses its
// own checked handles and the logical HIMEM rules for library lifetime.
export function admitRoutine(parser, t, feature) {
    if (parser.wasmTarget && !parser.guest) {
        parser.memoryProfile(t);
        return;
    }
    if (parser.memoryRefusal !== null)
        parser.error(parser.memoryRefusal.replace(/^PAGE and HIMEM need/, `${feature} needs`), t, 'unsupported-memory-profile');
    parser.memoryToken ??= t;
    parser.rawMemoryToken ??= t;
}

const adjacent = (left, right) => left && right && left.line === right.line &&
    right.column === left.column + String(left.value).length;
const isOperator = (token, value) => token?.kind === 'operator' && token.value === value;

/** ^PROCname, ^FNname, ^PROCname() and ^FNname() (the parenthesis directly
 * after the name, then directly closed). `t` is the ^ token. */
export function parseRoutineAddress(parser, t) {
    const name = parser.tokens[parser.i++];
    let paren = false;
    if (isOperator(parser.token, '(') && adjacent(name, parser.token)) {
        if (!isOperator(parser.tokens[parser.i + 1], ')'))
            parser.error(`^${name.value}( must be followed directly by ); the reference reads the rest as an expression`, name,
                'unsupported-indirect-call');
        parser.i += 2;
        paren = true;
    }
    parser.hasRoutines = true;
    return {kind: 'routine-address', name: name.value, paren, t: name, carets: t};
}

/** A PROCname() or FNname() actual: a routine reference, meaningful for a
 * RETURN formal (argue() loads the list entry). Returns null otherwise. */
export function parseRoutineReference(parser) {
    const t = parser.token, open = parser.tokens[parser.i + 1], close = parser.tokens[parser.i + 2],
        after = parser.tokens[parser.i + 3];
    if (t.kind !== 'name' || !/^(PROC|FN)/.test(t.value) || !isOperator(open, '(') || !adjacent(t, open) ||
        !isOperator(close, ')') || !(isOperator(after, ',') || isOperator(after, ')')))
        return null;
    parser.i += 3;
    parser.hasRoutines = true;
    return {kind: 'routine-ref', name: t.value, paren: true, args: [], endLine: close.line, callEndLine: close.line,
        callLvalue: false, t};
}

/** PROC(item)[(arguments)] as a statement and FN(item)[(arguments)] as an
 * item. getdef() reads the character directly after the keyword. */
export function parseIndirectCall(parser) {
    const t = parser.tokens[parser.i++];
    if (!isOperator(parser.token, '(') || !adjacent(t, parser.token))
        parser.error(`${t.value} must be followed directly by a name or by (`, t, 'syntax');
    admitRoutine(parser, t, 'indirect PROC/FN call');
    parser.i++;
    const pointer = cellPointer(parser) ?? parser.expression();
    parser.expect(')');
    let args = [], paren = false;
    if (parser.is('(')) {
        if (isOperator(parser.tokens[parser.i + 1], ')'))
            parser.error(`${t.value}(...)() has an empty argument list, which the reference rejects (Syntax error)`, parser.token,
                'unsupported-indirect-call');
        parser.i++;
        paren = true;
        args = parser.list(')', () => parser.callArgument());
    }
    parser.hasRoutines = true;
    return {kind: t.value === 'PROC' ? 'indirect-procedure' : 'indirect-call', pointer, args, paren,
        endLine: parser.tokens[parser.i - 1].line, t};
}

// PROC(^v%%) and FN(^s.m%%): the call reads the variable's own bytes, so
// the dispatch reads its value (ILOAD = low 32 bits, VLOAD = pointer bits).
function cellPointer(parser) {
    const caret = parser.token, name = parser.tokens[parser.i + 1];
    if (!isOperator(caret, '^') || name?.kind !== 'name' || /^(PROC|FN)/.test(name.value)) return null;
    const saved = parser.i;
    parser.i += 2;
    let target = null;
    if (parser.is('.') || parser.is('{')) {
        try {
            const node = parser.parseStructAccess(name);
            if (node.kind === 'struct-member' && !node.indices && node.name.endsWith('%%')) target = node;
        } catch (error) {
            parser.i = saved;
            return null;
        }
    } else if (name.value.endsWith('%%') && !parser.is('('))
        target = {kind: 'variable', name: name.value, indices: null, t: name};
    if (!target || !parser.is(')')) {
        parser.i = saved;
        return null;
    }
    return {kind: 'routine-cell', target, t: caret};
}

/** Every node that can run an arbitrary routine of the table. */
export const isIndirectNode = node => node?.kind === 'indirect-call' || node?.kind === 'indirect-procedure';

/** C declarations of the routine table, before routineRuntime. */
export function routineTable(gen) {
    const defs = gen.routines.length ? gen.routines : [null];
    const names = defs.map(def => def ? JSON.stringify(def.key ?? (def.name + (def.params.length ? '(' : ''))) : '""');
    return `#define CB_HAS_ROUTINES 1
#define CB_ROUTINE_COUNT ${defs.length}
static const int cb_routine_units[CB_ROUTINE_COUNT] = {${defs.map(def => def ? gen.routineUnit(def) : -1).join(', ')}};
static const unsigned char cb_routine_fn[CB_ROUTINE_COUNT] = {${defs.map(def => def?.name.startsWith('FN') ? 1 : 0).join(', ')}};
static const char *const cb_routine_names[CB_ROUTINE_COUNT] = {${names.join(', ')}};
`;
}

export const routinePrototypes = String.raw`
#ifdef CB_HAS_ROUTINES
static int cb_routine_scanned;
static void cb_routine_check_raw(uintptr_t address, size_t width);
static void cb_routine_installed(int unit);
static void cb_routine_discard(void);
#endif
`;

export const routineRuntime = String.raw`
/* ---- Routine addresses and indirect PROC/FN calls (P20-C3) ---- */
typedef struct {
    uintptr_t start; size_t length;
    int routine;                /* -1: a block of list entries (slots) */
    unsigned long generation;   /* DEF-scan generation it belongs to */
} cb_routine_area;
static unsigned long cb_routine_generation;
static cb_routine_area *cb_routine_areas;
static size_t cb_routine_area_count, cb_routine_area_capacity;
static uintptr_t cb_routine_slots;
static unsigned long cb_routine_slots_generation;
static uintptr_t cb_routine_tokens[CB_ROUTINE_COUNT];
static unsigned long cb_routine_token_generation[CB_ROUTINE_COUNT], cb_routine_token_load[CB_ROUTINE_COUNT];
#ifdef CB_HAS_LIBRARIES
static unsigned long cb_routine_loads[CB_LIBRARY_COUNT];
#endif
static void cb_routine_refuse(const char *reason, int routine) {
    fprintf(stderr, "BASIC line %lu: unsupported-indirect-call: %s%s\n", cb_line, reason,
        routine >= 0 ? cb_routine_names[routine] : "");
    exit(1);
}
static void cb_routine_area_add(uintptr_t start, size_t length, int routine) {
    cb_routine_areas = cb_raw_grow(cb_routine_areas, &cb_routine_area_capacity, cb_routine_area_count + 1, sizeof *cb_routine_areas);
    cb_routine_areas[cb_routine_area_count].start = start;
    cb_routine_areas[cb_routine_area_count].length = length;
    cb_routine_areas[cb_routine_area_count].routine = routine;
    cb_routine_areas[cb_routine_area_count].generation = cb_routine_generation;
    cb_routine_area_count++;
}
static void cb_routine_check_raw(uintptr_t address, size_t width) {
    size_t i;
    for (i = 0; i < cb_routine_area_count; i++) {
        const cb_routine_area *area = &cb_routine_areas[i];
        if (address < area->start + area->length && address + (width ? width : 1) > area->start)
            cb_raw_refuse(area->routine < 0 ?
                "a PROC/FN list entry holds the interpreter's pointer into the program text, which compiled programs do not have" :
                "a PROC/FN definition pointer addresses program text, which compiled programs do not have", (uint64_t)address);
    }
}
/* TINSTALL: a new library load rescans every DEF; HIMEM above the library
 * base (THIMEML) empties the PROC/FN lists. */
static void cb_routine_installed(int unit) {
    cb_routine_scanned = 1;
#ifdef CB_HAS_LIBRARIES
    cb_routine_loads[unit]++;
#else
    (void)unit;
#endif
}
static void cb_routine_discard(void) {
    cb_routine_scanned = 0;
    cb_routine_generation++;
}
/* locate(): the name is in the list once a DEF scan has seen it. */
static void cb_routine_require(int routine) {
    int visible = cb_routine_scanned;
#ifdef CB_HAS_LIBRARIES
    if (cb_routine_units[routine] >= 0 && !cb_library_installed[cb_routine_units[routine]]) visible = 0;
#endif
    if (!visible) cb_raw_error(29, "No such FN/PROC");
}
/* ^PROCname, ^FNname(: the routine's list entry in this scan generation. */
static int64_t cb_routine_address(int routine) {
    cb_routine_require(routine);
    if (!cb_routine_slots || cb_routine_slots_generation != cb_routine_generation) {
        cb_routine_slots = cb_raw_heap((size_t)CB_ROUTINE_COUNT * CB_RAW_POINTER_BYTES, 0);
        cb_routine_slots_generation = cb_routine_generation;
        cb_routine_area_add(cb_routine_slots, (size_t)CB_ROUTINE_COUNT * CB_RAW_POINTER_BYTES, -1);
    }
    return cb_raw_as_value(cb_routine_slots + (uintptr_t)routine * CB_RAW_POINTER_BYTES);
}
/* The DEF pointer: one token per program routine, and one per load of a
 * library (a second INSTALL spelling loads a second copy). */
static uintptr_t cb_routine_token(int routine) {
    unsigned long load = 0, generation = 0;
#ifdef CB_HAS_LIBRARIES
    if (cb_routine_units[routine] >= 0) {
        load = cb_routine_loads[cb_routine_units[routine]];
        generation = cb_routine_generation;
    }
#endif
    if (!cb_routine_tokens[routine] || cb_routine_token_load[routine] != load || cb_routine_token_generation[routine] != generation) {
        uintptr_t token = cb_raw_heap(8, 0);
        /* procfn() treats a zero low word as an empty entry. */
        if (!(token & 0xFFFFFFFFu)) token = cb_raw_heap(8, 0);
        cb_routine_area_add(token, 8, routine);
        cb_routine_tokens[routine] = token;
        cb_routine_token_load[routine] = load;
        cb_routine_token_generation[routine] = generation;
    }
    return cb_routine_tokens[routine];
}
/* argue(): FNname() given to a RETURN formal loads the entry (ATYPE). */
static int64_t cb_routine_value(int routine) {
    cb_routine_require(routine);
    return cb_raw_as_value(cb_routine_token(routine));
}
/* unret(): the formal is stored back into the entry. A different value
 * would redirect every later call of the routine in the reference. */
static void cb_routine_written(int routine, int64_t loaded, cb_value value) {
    if ((uint64_t)cb_raw_pointer(cb_raw_integer(value)) != (uint64_t)cb_raw_pointer(loaded))
        cb_routine_refuse("a RETURN parameter changed the PROC/FN list entry it was given, which redirects every later call of ", routine);
}
static int cb_routine_from_token(uint64_t token) {
    size_t i;
    for (i = 0; i < cb_routine_area_count; i++) {
        const cb_routine_area *area = &cb_routine_areas[i];
        if (area->routine < 0 || token != (uint64_t)area->start) continue;
#ifdef CB_HAS_LIBRARIES
        if (cb_routine_units[area->routine] >= 0 &&
                (area->generation != cb_routine_generation || !cb_library_installed[cb_routine_units[area->routine]]))
            cb_routine_refuse("the pointer names a copy of a library that HIMEM discarded: ", area->routine);
#endif
        return area->routine;
    }
    cb_routine_refuse("the pointer does not lead to a PROC/FN definition this program created; the reference would execute the bytes it names", -1);
    return -1;
}
/* PROC(p), FN(p): getdef() then procfn(). */
static int cb_routine_at(int64_t pointer) {
    uint64_t address = cb_raw_pointer(pointer);
    unsigned char bytes[8];
    uint32_t low;
    uintptr_t word;
    size_t i;
    if (address < 0x10000u) cb_raw_error(8, "Address out of range");
    for (i = 0; i < cb_routine_area_count; i++) {
        const cb_routine_area *area = &cb_routine_areas[i];
        size_t offset;
        if (area->routine >= 0 || address < area->start || address - area->start >= area->length) continue;
        offset = (size_t)(address - area->start);
        if (offset % CB_RAW_POINTER_BYTES)
            cb_routine_refuse("the pointer addresses the middle of a PROC/FN list entry", -1);
        if (area->generation != cb_routine_generation) {
#ifdef CB_HAS_LIBRARIES
            if (cb_routine_units[offset / CB_RAW_POINTER_BYTES] >= 0)
                cb_routine_refuse("the list entry predates a HIMEM change that discarded the library of ", (int)(offset / CB_RAW_POINTER_BYTES));
#endif
            return (int)(offset / CB_RAW_POINTER_BYTES);
        }
        cb_routine_require((int)(offset / CB_RAW_POINTER_BYTES));
        return (int)(offset / CB_RAW_POINTER_BYTES);
    }
    cb_raw_read(address, bytes, 4, 1);
    memcpy(&low, bytes, 4);
    if (!low) {
        cb_routine_scanned = 1;
        cb_raw_error(29, "No such FN/PROC");
    }
    cb_raw_read(address, bytes, CB_RAW_POINTER_BYTES, 1);
    memcpy(&word, bytes, CB_RAW_POINTER_BYTES);
    return cb_routine_from_token((uint64_t)word);
}
/* PROC(^v%%), FN(^s.m%%): the words procfn() reads are the variable's own. */
static int cb_routine_at_value(int64_t value) {
    uint64_t bits = (uint64_t)value;
    unsigned char bytes[8];
    uint32_t low;
    uintptr_t word;
    memcpy(bytes, &bits, 8);
    memcpy(&low, bytes, 4);
    if (!low) {
        cb_routine_scanned = 1;
        cb_raw_error(29, "No such FN/PROC");
    }
    memcpy(&word, bytes, CB_RAW_POINTER_BYTES);
    return cb_routine_from_token((uint64_t)word);
}
static void cb_routine_mismatch(int routine, int fn_site, int arguments) {
    if (cb_routine_fn[routine] != fn_site)
        cb_routine_refuse(fn_site ? "FN(...) reached a procedure, whose body the reference runs as a function until it fails: " :
            "PROC(...) reached a function, whose body the reference runs as a procedure until it fails: ", routine);
    if (!arguments)
        cb_routine_refuse("a call without arguments reached a routine with parameters; the reference runs its parameter list as a statement: ", routine);
    cb_routine_refuse("the arguments cannot be bound to the parameters of ", routine);
}
`;

export const wasmRoutineRuntime = String.raw`
/* Compiled BASIC handles in the gap between the keyboard queue and the
 * program text region. Slots and RETURN definition values are distinct.
 * No indirect call reads C pointers or executes bytes from guest memory. */
#define CB_WASM_ROUTINE_BASE INT64_C(0x03001000)
#define CB_WASM_ROUTINE_LIMIT INT64_C(0x03800000)
static uint64_t cb_wasm_routine_generation;
static int64_t cb_wasm_routine_issued[2][CB_ROUTINE_COUNT];
static void cb_wasm_routine_error(int code, const char *message) {
    cb_basic_error(code, cb_string_value((const unsigned char *)message, strlen(message)));
}
static int64_t cb_wasm_routine_integer(cb_value value) {
    if (value.string) {
        cb_release(value);
        cb_wasm_routine_error(6, "Type mismatch");
    }
    const cb_real number = value.number;
    if (value.integer) return value.whole;
    if (!(number >= -9223372036854775808.0L && number < 9223372036854775808.0L))
        cb_wasm_routine_error(20, "Number too big");
    return (int64_t)number;
}
static void cb_routine_refuse(const char *reason, int routine) {
    char message[256];
    snprintf(message, sizeof message, "%s%s", reason, routine >= 0 ? cb_routine_names[routine] : "");
    cb_wasm_routine_error(255, message);
}
static void cb_routine_installed(int unit) {
    (void)unit;
    cb_routine_scanned = 1;
}
static void cb_routine_discard(void) {
    cb_routine_scanned = 0;
    cb_wasm_routine_generation++;
    for (int routine = 0; routine < CB_ROUTINE_COUNT; routine++) {
        if (cb_routine_units[routine] < 0) continue;
        cb_wasm_routine_issued[0][routine] = 0;
        cb_wasm_routine_issued[1][routine] = 0;
    }
}
static void cb_routine_require(int routine) {
    int visible = cb_routine_scanned;
#ifdef CB_HAS_LIBRARIES
    if (cb_routine_units[routine] >= 0 && !cb_library_installed[cb_routine_units[routine]]) visible = 0;
#endif
    if (!visible) cb_wasm_routine_error(29, "No such FN/PROC");
}
static int64_t cb_wasm_routine_handle(int routine, int definition) {
    cb_routine_require(routine);
    const uint64_t generation = cb_routine_units[routine] < 0 ? 0 : cb_wasm_routine_generation;
    const uint64_t index = generation * CB_ROUTINE_COUNT + (unsigned)routine;
    const uint64_t offset = 8 * index + (definition ? 4 : 0);
    if (offset >= CB_WASM_ROUTINE_LIMIT - CB_WASM_ROUTINE_BASE)
        cb_wasm_routine_error(0, "No room");
    const int64_t handle = CB_WASM_ROUTINE_BASE + (int64_t)offset;
    cb_wasm_routine_issued[definition][routine] = handle;
    return handle;
}
static int64_t cb_routine_address(int routine) { return cb_wasm_routine_handle(routine, 0); }
static int64_t cb_routine_value(int routine) { return cb_wasm_routine_handle(routine, 1); }
static void cb_routine_written(int routine, int64_t loaded, cb_value value) {
    if (cb_wasm_routine_integer(value) != loaded)
        cb_routine_refuse("a RETURN parameter changed the compiled routine definition: ", routine);
}
static int cb_wasm_routine_decode(int64_t address, int definition) {
    if (definition && !address) {
        cb_routine_scanned = 1;
        cb_wasm_routine_error(29, "No such FN/PROC");
    }
    if (address < CB_WASM_ROUTINE_BASE || address >= CB_WASM_ROUTINE_LIMIT || (address & 7) != (definition ? 4 : 0))
        cb_wasm_routine_error(8, "Address out of range");
    const uint64_t index = (uint64_t)(address - CB_WASM_ROUTINE_BASE) / 8;
    const int routine = (int)(index % CB_ROUTINE_COUNT);
    if (cb_wasm_routine_issued[definition][routine] != address)
        cb_wasm_routine_error(8, "Address out of range");
    return routine;
}
static int cb_routine_at(int64_t address) { return cb_wasm_routine_decode(address, 0); }
static int cb_routine_at_value(int64_t value) { return cb_wasm_routine_decode(value, 1); }
static void cb_routine_mismatch(int routine, int fn_site, int arguments) {
    if (cb_routine_fn[routine] != fn_site || !arguments) cb_wasm_routine_error(16, "Syntax error");
    cb_wasm_routine_error(31, "Incorrect arguments");
}
`;

/** The generator's routine table: definitions whose address or DEF pointer
 * the program can obtain. */
export function resolveRoutine(gen, node) {
    const key = node.name + (node.paren ? '(' : '');
    const def = gen.parser.definitions.find(d => gen.routineKeyOf(d) === key);
    if (!def) {
        const other = gen.parser.definitions.find(d => d.name === node.name && !d.key);
        gen.error(other ? `${node.name}${node.paren ? '()' : ''} names no routine: DEF ${node.name} ${other.params.length ? 'has' : 'has no'} parameters, ` +
            'and the reference matches the name with its parenthesis (No such FN/PROC)' : `undefined ${node.name}`, node.t, 'undefined-procedure');
    }
    let index = gen.routines.indexOf(def);
    if (index < 0) {
        index = gen.routines.length;
        gen.routines.push(def);
    }
    return index;
}

/** Expression ^PROCname / ^FNname(. */
export function routineAddressExpression(gen, e) {
    const index = resolveRoutine(gen, e);
    return gen.temp(`cb_integer_value(cb_routine_address(${index}))`);
}

/** Before generation: every routine a program names by ^ or as an FNx() /
 * PROCx() actual, so each dispatch site can list the complete table.
 * Names that do not resolve are left to the site's own diagnostic. */
export function collectRoutines(gen, roots) {
    const seen = new Set();
    const walk = node => {
        if (!node || typeof node !== 'object' || seen.has(node)) return;
        seen.add(node);
        if (Array.isArray(node)) { node.forEach(walk); return; }
        if (node.kind === 'routine-address' || node.kind === 'routine-ref') {
            const key = node.name + (node.paren ? '(' : '');
            const def = gen.parser.definitions.find(d => gen.routineKeyOf(d) === key);
            if (def && !gen.routines.includes(def)) gen.routines.push(def);
        }
        for (const [key, value] of Object.entries(node)) if (key !== 't' && key !== 'carets') walk(value);
    };
    walk(roots);
}

/** PROC(p)(...) and FN(p)(...): procfn() through a pointer, dispatched over
 * the routine table. Errors 8 and 29 precede the arguments. */
export function indirectCall(gen, e) {
    const fnSite = e.kind === 'indirect-call';
    const selector = gen.fresh('routine');
    const integer = gen.parser.wasmTarget ? 'cb_wasm_routine_integer' : 'cb_raw_integer';
    const errorRoutine = gen.parser.wasmTarget ? 'cb_wasm_routine_error' : 'cb_raw_error';
    if (e.pointer.kind === 'routine-cell') {
        const target = e.pointer.target;
        if (target.kind === 'variable') gen.emit(`cb_ensure(&${gen.name(target)});`);
        const value = gen.expression(target);
        gen.emit(`int ${selector} = cb_routine_at_value(${integer}(${value}));`);
    } else {
        const value = gen.expression(e.pointer);
        gen.emit(`int ${selector} = cb_routine_at(${integer}(${value}));`);
    }
    const result = fnSite ? gen.fresh('indirect_result') : null;
    if (result) gen.emit(`cb_value ${result} = cb_integer_value(0);`);
    gen.emit(`switch (${selector}) {`);
    gen.indent++;
    gen.routines.forEach((def, index) => {
        const fn = def.name.startsWith('FN');
        if (fn !== fnSite) return;
        const count = def.params.length, given = e.args.length;
        if (!given && count) return;
        if (given && !count) {
            gen.emit(`case ${index}: ${errorRoutine}(16, "Syntax error"); break;`);
            return;
        }
        const mark = gen.lines.length, indent = gen.indent;
        try {
            gen.emit(`case ${index}: {`);
            gen.indent++;
            if (given !== count) mismatch(gen, def, e);
            else {
                const value = gen.call({kind: fn ? 'call' : 'procedure', name: def.name, key: gen.routineKeyOf(def),
                    paren: count > 0, args: e.args, endLine: e.endLine, t: e.t});
                if (fn) {
                    gen.emit(`if (${value}.string) { cb_release(${value}); cb_routine_refuse("an indirect FN call is compiled as a numeric item, and it reached a function that returned a string: ", ${index}); }`);
                    gen.emit(`${result} = ${value};`);
                }
            }
            gen.emit('break;');
            gen.indent--;
            gen.emit('}');
        } catch (error) {
            if (!gen.isCompileError(error)) throw error;
            gen.lines.length = mark;
            gen.indent = indent;
            gen.emit(`case ${index}: cb_routine_refuse(${JSON.stringify(`the arguments of this call cannot be bound by compiled code (${error.message.replace(/^\S+:\d+(?::\d+)?: /, '')}): `)}, ${index}); break;`);
        }
    });
    gen.emit(`default: cb_routine_mismatch(${selector}, ${fnSite ? 1 : 0}, ${e.args.length}); break;`);
    gen.indent--;
    gen.emit('}');
    if (fnSite) gen.sourceLine(gen.parser.hasContinuations ? e.endLine : e.t.line);
    return result;
}

// argue(): the common arguments are evaluated (each formal is created
// first), then 'Incorrect arguments'.
function mismatch(gen, def, e) {
    const common = Math.min(def.params.length, e.args.length);
    for (let index = 0; index < common; index++) {
        const parameter = def.params[index], argument = e.args[index];
        if (parameter.array || parameter.struct || parameter.structArray || parameter.returnParameter ||
            ['array-ref', 'struct-ref', 'struct-array-ref', 'routine-ref'].includes(argument.kind))
            gen.error('a count mismatch with a RETURN, array or structure parameter in the evaluated prefix', argument.t, 'unsupported-indirect-call');
        gen.emit(`cb_ensure(&${gen.name(parameter)});`);
        const value = gen.expression(argument);
        gen.emit(`(void)${parameter.name.endsWith('$') ? 'cb_text' : 'cb_number'}(${value}); cb_release(${value});`);
    }
    gen.emit(`${gen.parser.wasmTarget ? 'cb_wasm_routine_error' : 'cb_raw_error'}(31, "Incorrect arguments");`);
}
