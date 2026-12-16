// SPDX-License-Identifier: BSD-3-Clause
// @fn%(), CALL and the one-instruction inline assembler sortlib needs
// (validation/ide-rest-20261204/README.md). Original implementation; no
// interpreter code is incorporated. The rules follow the pinned BBCSDL
// sources, named where a rule comes from:
//
// - bbdata_*.s fnarr: @fn%( is a one-dimensional array of 22 entry points
//   of the interpreter (loadn ... RedefineChar). Entries 14 and 15 are
//   sortup and sortdn, the shell sort sortlib returns on CPUs whose code it
//   does not assemble itself (64-bit ARM, wasm). A subscript outside 0..21 is
//   error 15.
// - bbexec.c TCALL: CALL evaluates its address, then each ", variable"
//   with getvar() (a parameter block of {type, address} pairs), then calls
//   the address with A%..F% and the block. &8000..&FFFF are OS calls.
// - bbccos.c / sort.c shellsort(): C% elements from each parameter, compared
//   in parameter order (the first that differs decides), every parameter
//   swapped together; the exact gap sequence and comparisons are reproduced
//   here, so the element order (ties, stability) is the reference's.
// - bbasmb_arm_64.c / bbasmb_x86_64.c assemble(): OPT sets the high nibble
//   of liston (?419); NOP is &D503201F after aligning P% to 4 (AArch64) or
//   &90 (x86-64), poked at P% + Q% << 32; ']' resets liston's high nibble
//   to 3.
//
// Compiled model: @fn%(n) is the address of a byte in a table inside the
// compiled program (raw access to it is refused: the reference would read
// its own code). CALL of entry 14 or 15 runs the compiled shell sort; any
// other address is refused at run time, because the reference would
// execute whatever bytes it names.

const callParameters = String.raw`/* One getvar() parameter of CALL: a scalar or an array element. */
typedef struct { cb_var *scalar; cb_array *array; size_t index; int type; } cb_call_parameter;
static int cb_call_type(int kind) {
    switch (kind) { case 5: return 1; case 1: return 4; case 2: return 136; case 3: return 8; case 4: return 40; default: return 10; }
}
`;

const shellSort = boundsFailure => String.raw`static void cb_shellsort(int dir, int32_t ecx, const cb_call_parameter *p, size_t count) {
    uint32_t gap = 0xFFFFFFFFu, edx, esi, edi;
    size_t k;
    if (ecx <= 0) return;
    /* The reference walks C% elements from each parameter's address. */
    for (k = 0; k < count; k++) {
        size_t available = p[k].array ? p[k].array->count - p[k].index : 1;
        if ((uint32_t)ecx > available)
            ${boundsFailure};
    }
    do gap >>= 1; while (gap >= (uint32_t)ecx);
    do {
        edx = 0; esi = 0; edi = esi + gap;
        do {
            int result = 0;
            for (k = 0; k < count; k++) {
                result = cb_sort_compare(&p[k], esi, edi);
                if (result) break;
            }
            if (dir ? result > 0 : result < 0) {
                for (k = 0; k < count; k++) cb_swap(cb_call_element(&p[k], esi), cb_call_element(&p[k], edi));
                if (esi >= gap) { edi = esi; esi -= gap; continue; }
            }
            edx += 1; esi = edx; edi = esi + gap;
        } while (edi < (uint32_t)ecx);
        gap >>= 1;
    } while (gap);
}
`;

export function wasmSortRuntime(descriptors) {
    const sourceLength = descriptors ? 'source_length' : 'source->length';
    const destinationLength = descriptors ? 'destination_length' : 'destination->length';
    return String.raw`
/* WASM CALL admits only the two compiled sort handles. */
static const unsigned char cb_fn_entries[2] = {0};
static int64_t cb_fn_entry(cb_value index) {
    int32_t n = cb_as_int32(index);
    cb_release(index);
    if (n < 0 || n > 21) cb_fail("array subscript out of range");
    if (n != 14 && n != 15) cb_fail("@fn%() outside the WASM sort entries");
    return (int64_t)(intptr_t)&cb_fn_entries[n - 14];
}
${callParameters}static cb_var *cb_call_element(const cb_call_parameter *p, size_t i) {
    return p->array ? &p->array->items[p->index + i] : p->scalar;
}
static int cb_sort_compare(const cb_call_parameter *p, size_t si, size_t di) {
    const cb_value s = cb_call_element(p, si)->value, d = cb_call_element(p, di)->value;
    if (p->type == 136) {
        const cb_string *source = s.text, *destination = d.text;${descriptors ? `
        const size_t source_length = cb_wasm_descriptor_visible_length(cb_call_element(p, si));
        const size_t destination_length = cb_wasm_descriptor_visible_length(cb_call_element(p, di));` : ''}
        size_t length = ${sourceLength} < ${destinationLength} ? ${sourceLength} : ${destinationLength}, i;
        for (i = 0; i < length; i++) {
            /* The pinned WASM interpreter sorts strings by signed char. */
            const int sc = (int8_t)source->data[i], dc = (int8_t)destination->data[i];
            if (sc != dc) return (dc > sc) - (dc < sc);
        }
        return (${destinationLength} > ${sourceLength}) - (${destinationLength} < ${sourceLength});
    }
    return cb_compare(d, s);
}
${shellSort('cb_fail("CALL sort count extends beyond a parameter")')}static void cb_call(cb_value target, const cb_call_parameter *p, size_t count, int32_t c) {
    size_t i;
    int descending = target.integer && target.whole == (int64_t)(intptr_t)&cb_fn_entries[1];
    if (!descending && (!target.integer || target.whole != (int64_t)(intptr_t)&cb_fn_entries[0]))
        cb_fail("CALL on WASM requires a compiled sort entry from @fn%()");
    for (i = 0; i < count; i++)
        if (p[i].scalar && !p[i].scalar->defined) cb_fail("no such variable");
    cb_shellsort(descending, c, p, count);
}
`;
}

export const hostRoutineRuntime = String.raw`
/* ---- @fn%(), CALL and the inline assembler (host-routines.mjs) ---- */
static const unsigned char cb_fn_entries[22] = {0};
static int64_t cb_fn_entry(cb_value index) {
    int32_t n;
    if (index.string) { cb_release(index); cb_fail("type mismatch: number required"); }
    n = cb_as_int32(index); cb_release(index);
    if (n < 0 || n > 21) cb_raw_error(15, "Bad subscript");
    return (int64_t)(intptr_t)&cb_fn_entries[n];
}
${callParameters}static cb_var *cb_call_element(const cb_call_parameter *p, size_t i) {
    cb_var *v = p->array ? &p->array->items[p->index + i] : p->scalar;
    if (cb_raw_pending) cb_raw_pending_var(v, 0);
    return v;
}
/* compare(src, dst, type): (dst > src) - (dst < src) on the stored bytes. */
static int cb_sort_compare(const cb_call_parameter *p, size_t si, size_t di) {
    cb_var *sv = cb_call_element(p, si), *dv = cb_call_element(p, di);
    if (p->type == 136) {
        const cb_string *s = cb_raw_current(sv).text, *d = cb_raw_current(dv).text;
        size_t len = s->length < d->length ? s->length : d->length, i;
        for (i = 0; i < len; i++) {
            /* The reference compares plain char: its signedness is the host's. */
            char dc = (char)d->data[i], sc = (char)s->data[i];
            int r = (dc > sc) - (dc < sc);
            if (r) return r;
        }
        return (d->length > s->length) - (d->length < s->length);
    }
    {
        unsigned char sb[10], db[10];
        memset(sb, 0, sizeof sb); memset(db, 0, sizeof db);
        cb_raw_encode_number(sb, sv->kind, cb_raw_current(sv));
        cb_raw_encode_number(db, dv->kind, cb_raw_current(dv));
        switch (p->type) {
        case 1: return (db[0] > sb[0]) - (db[0] < sb[0]);
        case 4: { int32_t d, s; memcpy(&d, db, 4); memcpy(&s, sb, 4); return (d > s) - (d < s); }
        case 8: { double d, s; memcpy(&d, db, 8); memcpy(&s, sb, 8); return (d > s) - (d < s); }
        case 10: {
            uint16_t dt, st;
            memcpy(&dt, db + 8, 2); memcpy(&st, sb + 8, 2);
            if (dt || st) {
                cb_real d, s;
                if (!dt) { int64_t w; memcpy(&w, db, 8); d = (cb_real)w; }
#ifdef CB_REAL_BINARY64
                else { double x; memcpy(&x, db, 8); d = x; }
#else
                else { long double x; memset(&x, 0, sizeof x); memcpy(&x, db, 10); d = x; }
#endif
                if (!st) { int64_t w; memcpy(&w, sb, 8); s = (cb_real)w; }
#ifdef CB_REAL_BINARY64
                else { double x; memcpy(&x, sb, 8); s = x; }
#else
                else { long double x; memset(&x, 0, sizeof x); memcpy(&x, sb, 10); s = x; }
#endif
                return (d > s) - (d < s);
            }
        }
        /* fall through: both integers */
        default: { int64_t d, s; memcpy(&d, db, 8); memcpy(&s, sb, 8); return (d > s) - (d < s); }
        }
    }
}
${shellSort('cb_raw_refuse("CALL of the sort routine with C% beyond the end of a parameter reads and writes past it", (uint64_t)(uint32_t)ecx)')}static void cb_call(cb_value target, const cb_call_parameter *p, size_t count, int32_t c) {
    uint64_t n;
    if (target.string) { cb_release(target); cb_raw_refuse("CALL with a string loads and runs a file", 0); }
    n = target.integer ? (uint64_t)target.whole : (uint64_t)(int64_t)target.number;
    if (n == (uint64_t)(intptr_t)&cb_fn_entries[14]) { cb_shellsort(0, c, p, count); return; }
    if (n == (uint64_t)(intptr_t)&cb_fn_entries[15]) { cb_shellsort(1, c, p, count); return; }
    if (n >= 0x8000u && n <= 0xFFFFu) cb_raw_refuse("CALL of an OS address runs the interpreter's OS call emulation", n);
    cb_raw_refuse("CALL executes the machine code at its address", n);
}
/* The inline assembler: OPT and NOP. P% (and Q%, the high half on 64-bit
 * hosts) is the program counter. */
static void cb_asm_opt(cb_value value) {
    int32_t n;
    if (value.string) { cb_release(value); cb_fail("type mismatch: number required"); }
    n = cb_as_int32(value); cb_release(value);
    cb_raw_liston_set((unsigned char)((cb_raw_liston_get() & 0x0F) | (((uint32_t)n << 4) & 0xF0)));
}
/* assemble()'s loop top: OPT bit 3 checks P% (or O%) against L%. */
static void cb_asm_check(void) {
    unsigned char liston = cb_raw_liston_get();
    if (liston & 0x80) cb_raw_refuse("assembler OPT with a limit (L%, bit 3)", liston >> 4);
}
static void cb_asm_end_statement(void) {
    /* A listing is printed at each ':' while OPT has bit 0 set. */
    if (cb_raw_liston_get() & 0x10) cb_raw_refuse("assembler listing (OPT with bit 0 set)", cb_raw_liston_get() >> 4);
}
static void cb_asm_close(void) { cb_raw_liston_set((unsigned char)((cb_raw_liston_get() & 0x0F) | 0x30)); }
static void cb_asm_nop(cb_var *pc, cb_var *high) {
    uint32_t low;
    uint64_t address;
    if (cb_raw_liston_get() & 0x40) cb_raw_refuse("assembler OPT with offset assembly (O%, bit 2)", cb_raw_liston_get() >> 4);
    low = (uint32_t)cb_as_int32(cb_raw_current(pc));
#if defined(__aarch64__)
    {
        static const unsigned char code[4] = {0x1F, 0x20, 0x03, 0xD5};
        while (low & 3u) low++;
        cb_set(pc, cb_integer_value((int32_t)low));
        address = (uint64_t)low + ((uint64_t)(uint32_t)cb_as_int32(cb_raw_current(high)) << 32);
        cb_raw_write(address, code, 4, 1);
        cb_set(pc, cb_integer_value((int32_t)(low + 4u)));
    }
#elif defined(__x86_64__) || defined(_M_X64)
    {
        static const unsigned char code[1] = {0x90};
        address = (uint64_t)low + ((uint64_t)(uint32_t)cb_as_int32(cb_raw_current(high)) << 32);
        cb_raw_write(address, code, 1, 1);
        cb_set(pc, cb_integer_value((int32_t)(low + 1u)));
    }
#else
    (void)high; (void)address;
    cb_raw_refuse("the inline assembler is compiled for AArch64 and x86-64 hosts only", low);
#endif
}
`;
