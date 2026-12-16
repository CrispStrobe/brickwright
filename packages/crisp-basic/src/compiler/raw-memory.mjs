// SPDX-License-Identifier: BSD-3-Clause
// Hosted memory profile 1, raw memory (roadmap P20-C2, inventory item W3).
// Original C99 support code for compiled programs; no interpreter code is
// incorporated. The semantics follow the pinned BBCSDL sources (bbmain.c
// getvar/allocs, bbeval.c loadn/loads/PTR/^, bbexec.c storen/stores/DIM),
// which the comments name where a rule comes from.
//
// Model (validation/ide-memory-20261204/README.md has the full contract):
// - The profile-1 reservation becomes readable and writable. Below PAGE it is
//   the interpreter's workspace: the string accumulator (]332) at the base,
//   then its buffers. Programs may not touch it, except LOCAL $$ on the
//   accumulator, which saves and restores it as a unit.
// - From PAGE up is BASIC's heap. LOMEM = PAGE + 3, the reference's LOMEM
//   for an empty program; [PAGE, LOMEM) stands for the program image and is
//   refused. pfree grows with DIM blocks, exposed variables and their string
//   bytes. DIM LOCAL blocks grow down from HIMEM.
// - Compiled variables stay in host storage. Taking an address (^x, PTR(a$),
//   ^a(i), PTR(a())) gives the variable an *image* in the heap with the
//   reference's byte layout. The variable stays the single source of truth:
//   every raw access first re-encodes elements whose value changed since they
//   were last encoded, and every raw write decodes the touched elements back.
//   An image element that was written raw keeps its exact bytes until the
//   program assigns a new value.
// - A string element's descriptor {32-bit offset, 32-bit length} names bytes
//   in the heap, allocated with the reference's allocs() size classes and
//   free lists. Raw writes into those bytes update every string whose
//   descriptor names them.
// - Static integer variables @%, A%..Z% live in a host block laid out like
//   the reference's stavar; addresses below &400 refer to it. Its other
//   interpreter fields are either modelled read-only values (vpage, lomem,
//   pfree, himem, liston, the accumulator pointer) or refused by name.
// - Every address must lie in the reservation, the static block or a region
//   a native-call provider registered (cb_raw_foreign_register). Anything
//   else is refused at run time: the reference would read arbitrary memory.

import {admitRoutine, parseRoutineAddress, routinePrototypes} from './routines.mjs';
import {SYS_POINTER_PARAMS} from './sys-call.mjs';
const maxSysPointerBytes = Math.max(...Object.values(SYS_POINTER_PARAMS).map(({bytes}) => bytes));
const memoryKindWidth = String.raw`
static size_t cb_raw_kind_width(int kind) {
    switch (kind) { case 0: return 10; case 1: return 4; case 2: return 8; case 3: return 8; case 4: return 8; default: return 1; }
}`;
const structureLayoutSize = String.raw`
/* ---- Structure byte layout (bbexec.c structure()) ----
 * Members in format order with no padding: & 1, % 4, # 8, variant 10, %% 8,
 * $ 8 (a descriptor), arrays inline row-major, nested structures inline. */
static size_t cb_struct_layout_size(const cb_struct *s) {
    size_t i, total = 0, end;
    if (!s) cb_fail("Unknown structure");
    for (i = 0; i < s->count; i++) {
        const cb_struct_field *f = &s->fields[i];
        size_t size = f->kind == 0 ? cb_raw_kind_width(f->scalar.kind)
            : f->kind == 1 ? f->array.count * cb_raw_kind_width(f->array.kind) : cb_struct_layout_size(f->sub);
        if (s->offsets) { end = s->offsets[i] + size; if (end > total) total = end; }
        else total += size;
    }
    return total;
}`;
const memoryDiagnostics = String.raw`static void cb_raw_refuse(const char *reason, uint64_t address) {
    fprintf(stderr, "BASIC line %lu: unsupported-memory-access: %s (address &%llX)\n", cb_line, reason,
        (unsigned long long)address);
    exit(1);
}
static void cb_raw_error(int32_t code, const char *text) {
    cb_basic_error(code, cb_string_value((const unsigned char *)text, strlen(text)));
}`;

const memoryGrow = String.raw`static void *cb_raw_grow(void *items, size_t *capacity, size_t needed, size_t size) {
    size_t next = *capacity ? *capacity : 16;
    void *grown;
    while (next < needed) { if (next > SIZE_MAX / 2 / size) cb_fail("out of memory"); next *= 2; }
    if (next == *capacity) return items;
    grown = realloc(items, next * size);
    if (!grown) cb_fail("out of memory");
    *capacity = next;
    return grown;
}`;

const memorySameValue = String.raw`static int cb_raw_same_value(cb_value a, cb_value b) {
    if (a.string || b.string) return a.string == b.string && a.text == b.text;
    if (a.integer != b.integer) return 0;
    if (a.integer) return a.whole == b.whole;
    if (isnan(a.number) || isnan(b.number)) return isnan(a.number) && isnan(b.number);
    return a.number == b.number && !signbit(a.number) == !signbit(b.number);
}`;

const memoryNumericCells = String.raw`/* ---- Encoding (storen/stores) and decoding (loadn/loads) ---- */
static void cb_raw_encode_number(unsigned char *p, int kind, cb_value v) {
    switch (kind) {
        case 5: p[0] = (unsigned char)(v.integer ? v.whole : (int64_t)v.number); break;
        case 1: { int32_t n = (int32_t)(v.integer ? v.whole : (int64_t)v.number); memcpy(p, &n, 4); break; }
        case 4: { int64_t n = v.integer ? v.whole : (int64_t)v.number; memcpy(p, &n, 8); break; }
        case 3: {
            double d = v.integer ? (double)v.whole : (double)v.number;
            uint64_t bits;
            memcpy(&bits, &d, 8);
            if ((bits >> 32) == 0) bits = 0; /* storen type 8: a zero high word stores zero */
            memcpy(p, &bits, 8);
            break;
        }
        default: {
            uint16_t tag = 0;
            if (v.integer) memcpy(p, &v.whole, 8);
            else {
#ifdef CB_REAL_BINARY64
                double d = (double)v.number;
                memcpy(p, &d, 8);
                tag = 1; /* ARM variants mark reals with a type word of 1 */
#else
                long double x = v.number;
                memcpy(p, &x, 10);
                memcpy(&tag, p + 8, 2);
#endif
            }
            memcpy(p + 8, &tag, 2);
        }
    }
}
#ifndef CB_REAL_BINARY64
/* BBCSDL's x87 variant reserves a zero tag for integers and 0xffff for
 * strings. A remaining nonzero exponent requires an explicit integer bit.
 * Inspect bytes before loading a representation the FPU cannot evaluate. */
static int cb_raw_x87_unnormal(const unsigned char *p) {
    uint16_t tag;
    memcpy(&tag, p + 8, 2);
    return tag != 0xffffu && (tag & 0x7fffu) != 0 && (p[7] & 0x80u) == 0;
}
#define CB_RAW_X87_REASON "numeric use of an x87 variant with a nonzero exponent and a clear integer bit"
#endif
static cb_value cb_raw_decode_number(const unsigned char *p, int kind) {
    switch (kind) {
        case 5: return cb_integer_value(p[0]);
        case 1: { int32_t n; memcpy(&n, p, 4); return cb_integer_value(n); }
        case 4: { int64_t n; memcpy(&n, p, 8); return cb_integer_value(n); }
        case 3: {
            int32_t low, high; double d;
            memcpy(&low, p, 4); memcpy(&high, p + 4, 4);
            if (high == 0) return cb_integer_value(low); /* loadn type 8 */
            memcpy(&d, p, 8);
            return cb_number_value(d);
        }
        default: {
            uint16_t tag;
            memcpy(&tag, p + 8, 2);
            if (tag == 0) { int64_t n; memcpy(&n, p, 8); return cb_integer_value(n); }
            if (tag == 0xFFFFu) cb_raw_refuse("variant bytes carry the string type word", 0);
            {
#ifdef CB_REAL_BINARY64
                double d; memcpy(&d, p, 8); return cb_number_value(d);
#else
                long double x;
                if (cb_raw_x87_unnormal(p)) cb_raw_refuse(CB_RAW_X87_REASON, 0);
                memset(&x, 0, sizeof x); memcpy(&x, p, 10); return cb_number_value(x);
#endif
            }
        }
    }
}
static void cb_raw_set_var(cb_var *variable, cb_value value) {
    if (variable->defined) cb_release(variable->value);
    variable->value = value; variable->defined = 1;
}`;

const memoryCurrentValue = String.raw`static cb_value cb_raw_current(cb_var *variable) {
    if (!variable->defined) { variable->value = cb_zero(variable->kind); variable->defined = 1; }
    return variable->value;
}`;

const structureMemberOffset = String.raw`static size_t cb_struct_member_offset(const cb_struct *s, size_t index) {
    size_t i, offset = 0;
    if (s->offsets) return s->offsets[index];
    for (i = 0; i < index; i++) {
        const cb_struct_field *f = &s->fields[i];
        offset += f->kind == 0 ? cb_raw_kind_width(f->scalar.kind)
            : f->kind == 1 ? f->array.count * cb_raw_kind_width(f->array.kind) : cb_struct_layout_size(f->sub);
    }
    return offset;
}`;

const structureViewSetup = (wasm = false) => String.raw`/* ---- Struct views: structures whose data is raw memory ----
 * BBCSDL keeps a structure as {format, data pointer}. A struct used as a
 * value, PTR(s{}) and PTR(s{}) = expose or move that data pointer, and
 * libraries (dlglib's PROC_setptr, SDLIDE's compare) then lay several
 * formats over the same bytes, in BASIC's heap or in blocks the renderer's
 * SDL_malloc returned. A compiled structure becomes *bound* when its data
 * gets an address: from then on the bytes are the single source of truth.
 * Every access to a member reads its bytes into the member variable
 * (bbeval.c loadn/loads at data + offset) and tracks it; a tracked member
 * whose value changed is written back (bbexec.c storen/stores, allocs()
 * for strings) before any other member access, any raw-memory access, any
 * SYS call and the next statement, which is before anything could observe
 * the bytes. Views over the same bytes therefore agree, whatever their
 * formats. An unbound structure keeps its host variables. */
typedef struct { cb_struct *owner; cb_var *var; int64_t address; cb_value snap; } cb_view_entry;
static cb_view_entry *cb_views;
static size_t cb_view_count, cb_view_capacity;
static void cb_view_bind(cb_struct *s, int64_t data) {
    size_t i;
    s->bound = 1; s->data = data;
    for (i = 0; i < s->count; i++)
        if (s->fields[i].kind == 2) cb_view_bind(s->fields[i].sub, ${wasm ? 'data ? ' : ''}(int64_t)((uint64_t)data + cb_struct_member_offset(s, i))${wasm ? ' : 0' : ''});
}
static int64_t cb_view_address(const cb_struct *s, size_t offset) {
    uint64_t a = (uint64_t)s->data + offset;
    /* bbmain.c getvar(): a member below &10000 is 'Bad use of structure'. */
    if (a < UINT64_C(0x10000)) cb_raw_error(56, "Bad use of structure");
    return (int64_t)a;
}`;

const structureViewAccess = String.raw`static void cb_view_track(cb_struct *owner, cb_var *var, int64_t address) {
    size_t i;
    for (i = 0; i < cb_view_count && cb_views[i].var != var; i++) {}
    if (i == cb_view_count) {
        cb_views = cb_raw_grow(cb_views, &cb_view_capacity, cb_view_count + 1, sizeof *cb_views);
        cb_view_count++;
    } else cb_release(cb_views[i].snap);
    cb_views[i].owner = owner; cb_views[i].var = var; cb_views[i].address = address;
    cb_views[i].snap = cb_copy(cb_raw_current(var));
}
/* Write back every tracked member whose value changed. The snapshot is
 * updated first: the write re-enters through cb_raw_begin. */
static void cb_view_flush(void) {
    size_t i;
    for (i = 0; i < cb_view_count; i++) {
        cb_view_entry *e = &cb_views[i];
        cb_value now = cb_raw_current(e->var);
        if (cb_raw_same_value(now, e->snap)) continue;
        cb_release(e->snap);
        e->snap = cb_copy(now);
        cb_view_store(e->address, e->var->kind, now);
    }
}
static void cb_view_load_var(cb_struct *owner, cb_var *var, int64_t address) {
    cb_view_flush();
    cb_raw_set_var(var, cb_view_load(address, var->kind));
    cb_view_track(owner, var, address);
}
static void cb_view_field(cb_struct *s, size_t index) {
    cb_struct_field *f = &s->fields[index];
    size_t j, width;
    int64_t at;
    if (f->kind == 2) { (void)cb_view_address(f->sub, 0); return; }
    at = cb_view_address(s, cb_struct_member_offset(s, index));
    if (f->kind == 0) { cb_view_load_var(s, &f->scalar, at); return; }
    width = cb_raw_kind_width(f->array.kind);
    for (j = 0; j < f->array.count; j++) cb_view_load_var(s, &f->array.items[j], (int64_t)((uint64_t)at + j * width));
}
static void cb_view_whole(cb_struct *s) {
    size_t i;
    if (!s || !s->bound) return;
    for (i = 0; i < s->count; i++) {
        if (s->fields[i].kind == 2) cb_view_whole(s->fields[i].sub);
        else cb_view_field(s, i);
    }
}
static void cb_view_forget(cb_struct *s) {
    size_t i, kept = 0;
    cb_view_flush();
    for (i = 0; i < cb_view_count; i++) {
        if (cb_views[i].owner == s) cb_release(cb_views[i].snap);
        else cb_views[kept++] = cb_views[i];
    }
    cb_view_count = kept;
}
/* Write every member of a structure that is becoming bound. */
static void cb_view_store_all(cb_struct *s) {
    size_t i, j;
    for (i = 0; i < s->count; i++) {
        cb_struct_field *f = &s->fields[i];
        int64_t at = s->data + (int64_t)cb_struct_member_offset(s, i);
        if (f->kind == 0) {
            cb_view_store(at, f->scalar.kind, cb_raw_current(&f->scalar));
            cb_view_track(s, &f->scalar, at);
        } else if (f->kind == 1) {
            size_t width = cb_raw_kind_width(f->array.kind);
            for (j = 0; j < f->array.count; j++) {
                int64_t element = (int64_t)((uint64_t)at + j * width);
                cb_view_store(element, f->array.kind, cb_raw_current(&f->array.items[j]));
                cb_view_track(s, &f->array.items[j], element);
            }
        } else cb_view_store_all(f->sub);
    }
}
/* A member of a bound structure given to a RETURN formal (bbexec.c argue,
 * unret): argue() takes the member's address when the call starts and
 * unret() stores the formal there when it returns, whatever the structure
 * points at by then and whatever the callee wrote to those bytes. */
static int64_t cb_view_member_address(cb_struct *s, size_t index) {
    return cb_view_address(s, cb_struct_member_offset(s, index));
}
static void cb_view_return_store(int64_t address, cb_var *cell) {
    cb_view_flush();
    cb_view_store(address, cell->kind, cb_raw_current(cell));
}`;

const structureSubOffset = String.raw`/* a.b{} as a value: the nested structure's offset in its parent's data
 * (getvar returns the format entry; its second word is the offset). */
static int64_t cb_struct_sub_offset(cb_struct *s, const char *name) {
    size_t i;
    if (!s) cb_raw_error(56, "Bad use of structure");
    for (i = 0; i < s->count; i++)
        if (s->fields[i].kind == 2 && !strcmp(s->fields[i].name, name)) return (int64_t)cb_struct_member_offset(s, i);
    cb_raw_error(26, "No such variable");
    return 0;
}`;

export const wasmStructSizeRuntime = (vduSnapshots = false) => memoryKindWidth + '\n' + structureLayoutSize + String.raw`
static size_t cb_struct_dim_size(const cb_struct *s) {
    if (!s) cb_basic_error(56, cb_string_value((const unsigned char *)"Bad use of structure", 20));${vduSnapshots ? '\n    if (s->web_vdu_format) return 80;' : ''}
    return cb_struct_layout_size(s);
}
`;
export const structureViewPrototypes = String.raw`/* Structures whose data is raw memory (struct views, below). */
#define CB_STRUCT_VIEWS 1
static void cb_view_field(cb_struct *s, size_t index);
static void cb_view_whole(cb_struct *s);
static void cb_view_forget(cb_struct *s);
static void cb_view_flush(void);
static int64_t cb_view_member_address(cb_struct *s, size_t index);
static void cb_view_return_store(int64_t address, cb_var *cell);
`;

const wasmStructureStorage = (vduSnapshots = false) => String.raw`
/* Structures materialized in BASIC's address range survive rebinding, just
 * as their original DIM blocks do. SDL_free only sees the separate SDL heap. */
typedef struct cb_wasm_struct_string {
    struct cb_wasm_struct_string *next;
    size_t offset;
    cb_value value;
} cb_wasm_struct_string;
typedef struct cb_wasm_struct_block {
    struct cb_wasm_struct_block *next;
    cb_wasm_struct_string *strings;
    int64_t address;
    size_t size;
    unsigned char bytes[];
} cb_wasm_struct_block;
static cb_wasm_struct_block *cb_wasm_struct_blocks;
static int64_t cb_wasm_struct_next = CB_WASM_PAGE + 8;

static cb_wasm_struct_block *cb_wasm_struct_block_at(int64_t address, size_t width) {
    const int64_t limit = cb_memory_himem_value();
    if (address >= CB_WASM_PAGE && address < limit && width <= (uint64_t)(limit - address)) {
        for (cb_wasm_struct_block *block = cb_wasm_struct_blocks; block; block = block->next) {
            if (address < block->address) continue;
            uint64_t offset = (uint64_t)(address - block->address);
            if (offset >= block->size || width > block->size - offset) continue;
            return block;
        }
    }
    cb_wasm_text_heap_fault();
    return NULL;
}
static unsigned char *cb_wasm_struct_bytes(int64_t address, size_t width) {
    if (address >= CB_WASM_TEXT_HEAP_BASE) {
        size_t available = 0;
        unsigned char *bytes = cb_wasm_text_heap_at(address, &available);
        if (width > available) cb_wasm_text_heap_fault();
        return bytes;
    }
    cb_wasm_struct_block *block = cb_wasm_struct_block_at(address, width);
    return block->bytes + (address - block->address);
}
static int64_t cb_wasm_struct_allocate(size_t size, int dim) {
    int64_t limit = cb_memory_himem_value();
    if (cb_wasm_struct_next >= limit || size > (uint64_t)(limit - cb_wasm_struct_next))
        cb_raw_error(dim ? 11 : 0, dim ? "DIM space" : "No room");
    cb_wasm_struct_block *block = calloc(1, sizeof *block + size);
    if (!block) cb_raw_error(dim ? 11 : 0, dim ? "DIM space" : "No room");
    block->address = cb_wasm_struct_next;
    block->size = size;
    block->next = cb_wasm_struct_blocks;
    cb_wasm_struct_blocks = block;
    cb_wasm_struct_next += (int64_t)size;
    return block->address;
}
static int64_t cb_wasm_struct_dim(cb_value size) {
    const int64_t upper = cb_as_int64(size);
    if (upper < 0) cb_raw_error(10, "Bad DIM statement");
    if (upper >= cb_memory_himem_value() - cb_wasm_struct_next) cb_raw_error(11, "DIM space");
    return cb_wasm_struct_allocate((size_t)upper + 1, 1);
}
static void cb_wasm_struct_check_format(const cb_struct *s, int external) {${vduSnapshots ? '\n    if (s->web_vdu_format) cb_raw_refuse("VDU snapshots have no BASIC byte address", 0);' : ''}
    if (!external) return;
    for (size_t i = 0; i < s->count; i++) {
        const cb_struct_field *field = &s->fields[i];
        if (field->kind == 2) cb_wasm_struct_check_format(field->sub, external);
        else if ((field->kind == 0 ? field->scalar.kind : field->array.kind) == 2)
            cb_raw_refuse("SDL heap structure views require numeric members", 0);
    }
}
/* String descriptors are private to each BASIC allocation. Overlapping
 * numeric views cannot reinterpret their bytes as values or addresses. */
static cb_wasm_struct_string *cb_wasm_struct_string_at(cb_wasm_struct_block *block, size_t offset,
        size_t width, int string) {
    const size_t descriptor = cb_raw_kind_width(2);
    for (cb_wasm_struct_string *field = block->strings; field; field = field->next) {
        if (string && field->offset == offset) return field;
        if (offset < field->offset + descriptor && field->offset < offset + width)
            cb_raw_error(6, "Type mismatch");
    }
    return NULL;
}
static cb_value cb_view_load(int64_t address, int kind) {
    const size_t width = cb_raw_kind_width(kind);
    if (address >= CB_WASM_TEXT_HEAP_BASE && kind != 2)
        return cb_raw_decode_number(cb_wasm_struct_bytes(address, width), kind);
    cb_wasm_struct_block *block = cb_wasm_struct_block_at(address, width);
    const size_t offset = (size_t)(address - block->address);
    cb_wasm_struct_string *field = cb_wasm_struct_string_at(block, offset, width, kind == 2);
    if (kind == 2) return field ? cb_copy(field->value) : cb_zero(2);
    return cb_raw_decode_number(block->bytes + offset, kind);
}
static void cb_view_store(int64_t address, int kind, cb_value value) {
    const size_t width = cb_raw_kind_width(kind);
    if (address >= CB_WASM_TEXT_HEAP_BASE && kind != 2) {
        cb_raw_encode_number(cb_wasm_struct_bytes(address, width), kind, value);
        return;
    }
    cb_wasm_struct_block *block = cb_wasm_struct_block_at(address, width);
    const size_t offset = (size_t)(address - block->address);
    cb_wasm_struct_string *field = cb_wasm_struct_string_at(block, offset, width, kind == 2);
    if (kind != 2) {
        cb_raw_encode_number(block->bytes + offset, kind, value);
        return;
    }
    if (!field) {
        field = cb_allocate(sizeof *field);
        field->offset = offset;
        field->value = cb_zero(2);
        field->next = block->strings;
        block->strings = field;
    }
    cb_value stored = cb_copy(value);
    cb_release(field->value);
    field->value = stored;
}
`;

export const wasmStructureViewRuntime = (vduSnapshots = false) => [
    wasmStructSizeRuntime(vduSnapshots), memoryDiagnostics, memoryGrow, memorySameValue, memoryNumericCells, memoryCurrentValue,
    structureMemberOffset, structureViewSetup(true), wasmStructureStorage(vduSnapshots), structureViewAccess, structureSubOffset,
    String.raw`
static int64_t cb_struct_data(cb_struct *s) {
    if (!s) cb_raw_error(56, "Bad use of structure");
    if (!s->bound) {
        cb_wasm_struct_check_format(s, 0);
        size_t size = cb_struct_layout_size(s);
        cb_view_bind(s, cb_wasm_struct_allocate(size ? size : 1, 0));
        cb_view_store_all(s);
    }
    return s->data;
}
static void cb_struct_repoint(cb_struct_var *slot, cb_value value) {
    int64_t address = cb_wasm_address(value);
    cb_struct **at = cb_struct_resolve(slot, 0);
    if (!*at) cb_raw_error(56, "Bad use of structure");
    if (address) {
        cb_wasm_struct_check_format(*at, address >= CB_WASM_TEXT_HEAP_BASE);
        size_t size = cb_struct_layout_size(*at);
        (void)cb_wasm_struct_bytes(address, size ? size : 1);
    }
    cb_struct *view = cb_struct_clone_zero(*at);
    cb_view_bind(view, address);
    cb_struct_bind(slot, view);
    cb_struct_release(view);
}
`
].join('\n');

export const rawMemoryPrototypes = routinePrototypes + String.raw`
#ifdef CB_HAS_RAW_MEMORY
static size_t cb_raw_pending;
static void cb_raw_forget(const cb_var *items);
static void cb_raw_restore_record(void *record);
static void cb_raw_pending_var(cb_var *variable, int assigning);
static void cb_raw_pending_array(const cb_array *array);
#ifdef CB_HAS_SYSSTR
static int cb_sysstr_ready;
static void cb_sysstr_init(void);
static cb_value cb_sysstr_value(int32_t selector);
#endif
#ifdef CB_HAS_STRUCTS
${structureViewPrototypes}#endif
#endif
`;

export const rawMemoryRuntime = String.raw`
/* ---- Hosted memory profile 1: raw memory ---- */
#define CB_RAW_ACCSLEN 0x10000u
#define CB_RAW_STATIC_SIZE 0x400u
#define CB_RAW_STRING_MAX 0xFFFFFFu
#define CB_RAW_PAGE_SHIFT 10
#if UINTPTR_MAX == UINT32_MAX
#define CB_RAW_POINTER_BYTES 4
#else
#define CB_RAW_POINTER_BYTES 8
#endif
#if !defined(CB_REAL_BINARY64) && (LDBL_MANT_DIG != 64)
#error "hosted memory profile 1 needs the reference's 80-bit variant on this host"
#endif
typedef struct cb_raw_image {
    cb_var *items;              /* contiguous variables (scalar or array storage) */
    cb_var **refs;              /* the static block: per-element binding, may be NULL */
    size_t count, stride;
    int kind;                   /* compiled variable kind: 0 variant, 1 %, 2 $, 3 #, 4 %%, 5 & */
    uintptr_t start, address;   /* [start, address) is a read-only array descriptor */
    cb_value *snap;             /* value each element's bytes encode */
    unsigned char *valid;       /* 0 uninitialised, 1 synchronised, 2 pending raw bytes */
    uintptr_t *span;            /* string elements: the bytes their descriptor names */
    size_t *span_length;
    size_t *bounds, dimensions; /* an array image: its storage's extents (bounds[-1] counts references) */
} cb_raw_image;
typedef struct cb_raw_watch {
    uintptr_t page; cb_raw_image *image; size_t index; struct cb_raw_watch *next;
} cb_raw_watch;
typedef struct cb_raw_free_node { uintptr_t address; struct cb_raw_free_node *next; } cb_raw_free_node;
typedef struct cb_raw_foreign { uintptr_t address; size_t length; int writable; } cb_raw_foreign;
typedef struct cb_raw_saved { int what; int type; int64_t address; cb_value value; uintptr_t stack; } cb_raw_saved;
typedef struct { unsigned char *host; uintptr_t canonical; size_t available; int area; } cb_raw_place;
enum { CB_RAW_RANGE = 1, CB_RAW_STATIC = 2, CB_RAW_FOREIGN = 3, CB_RAW_REMOTE = 4 };
static union { unsigned char bytes[CB_RAW_STATIC_SIZE]; uint64_t align; } cb_raw_static_block;
static int cb_raw_ready, cb_raw_privileged;
static uintptr_t cb_raw_zero, cb_raw_page, cb_raw_lomem, cb_raw_free, cb_raw_stack, cb_raw_limit;
#ifdef _WIN32
static uintptr_t cb_raw_committed;
#endif
static cb_raw_image **cb_raw_images;
static size_t cb_raw_image_count, cb_raw_image_capacity;
static cb_raw_image *cb_raw_static_image;
static cb_raw_watch **cb_raw_watches;
static size_t cb_raw_watch_buckets, cb_raw_watch_entries;
static cb_raw_free_node *cb_raw_free_lists[33];
static cb_raw_foreign *cb_raw_foreigns;
static size_t cb_raw_foreign_count, cb_raw_foreign_capacity;
static cb_var *cb_raw_static_binding(int index);
/* ^a(): the pointer slot of an array name (bbeval.c '^' on getput). */
typedef struct { cb_array *array; uintptr_t address; int kind, kept; uint64_t written; } cb_raw_slot;
static cb_raw_slot *cb_raw_slots;
static size_t cb_raw_slot_count, cb_raw_slot_capacity;
static void cb_raw_slots_prepare(uintptr_t a, size_t w, int write);
static void cb_raw_slots_after_write(uintptr_t a, size_t w);

${memoryDiagnostics}
${memoryGrow}
static unsigned char *cb_raw_host(uintptr_t address) { return (unsigned char *)address; }


#ifdef CB_HAS_REMOTE_MEMORY
/* ---- Renderer memory (graphics ABI revision 5, operations 50-53) ----
 * The VDU variables, the palette and the blocks SDL allocates belong to the
 * native SDL renderer process. An address that is not in this program's
 * reservation, static block or a registered native region is the renderer's:
 * every access becomes an ordered request, so it observes all output written
 * before it, and a store is visible to all output written after it, exactly
 * where the reference's own load or store would be. Nothing is cached except
 * the two constant addresses the renderer reports when the window opens. The
 * provider admits only regions it knows (VDU variables, palette, SDL_malloc
 * and SDL_GetClipboardText blocks) and refuses any that overlap this
 * program's own address ranges, which it receives here. */
static int cb_remote_opened;
static int64_t cb_remote_vdu, cb_remote_palette;
static int64_t cb_remote_join(int32_t low, int32_t high) {
    uint64_t bits = ((uint64_t)(uint32_t)high << 32) | (uint64_t)(uint32_t)low;
    return bits <= (uint64_t)INT64_MAX ? (int64_t)bits : -(int64_t)(UINT64_MAX - bits) - 1;
}
static void cb_remote_split(int32_t *words, uint64_t value) {
    words[0] = (int32_t)(uint32_t)(value & 0xFFFFFFFFu);
    words[1] = (int32_t)(uint32_t)(value >> 32);
}
static void cb_remote_open(uintptr_t base, uintptr_t limit, uintptr_t statics) {
    int32_t args[6], results[4] = {0, 0, 0, 0};
    if (cb_remote_opened) return;
    cb_remote_opened = 1;
    cb_remote_split(args, (uint64_t)base);
    cb_remote_split(args + 2, (uint64_t)limit);
    cb_remote_split(args + 4, (uint64_t)statics);
    cb_platform_graphics_request(50, args, 6, results, 4);
    cb_remote_vdu = cb_remote_join(results[0], results[1]);
    cb_remote_palette = cb_remote_join(results[2], results[3]);
}
static void cb_remote_read(uint64_t address, unsigned char *bytes, size_t length) {
    while (length) {
        int32_t args[3], results[16];
        size_t chunk = length < 64u ? length : 64u, i;
        cb_remote_split(args, address);
        args[2] = (int32_t)chunk;
        cb_platform_graphics_request(51, args, 3, results, 16);
        for (i = 0; i < chunk; i++) bytes[i] = (unsigned char)(((uint32_t)results[i / 4] >> (8 * (i % 4))) & 255u);
        bytes += chunk; address += chunk; length -= chunk;
    }
}
static void cb_remote_write(uint64_t address, const unsigned char *bytes, size_t length) {
    static unsigned char payload[8 + 4096];
    while (length) {
        size_t chunk = length < 4096u ? length : 4096u;
        int i;
        for (i = 0; i < 8; i++) payload[i] = (unsigned char)((address >> (8 * i)) & 255u);
        memcpy(payload + 8, bytes, chunk);
        cb_platform_graphics_request(52, (const int32_t *)(const void *)payload, (int32_t)(8 + chunk), NULL, 0);
        bytes += chunk; address += chunk; length -= chunk;
    }
}
/* Bytes before the terminator, or -1 when the region ends first. */
static int32_t cb_remote_string_length(uint64_t address, int terminator) {
    int32_t args[3], result[1] = {0};
    cb_remote_split(args, address);
    args[2] = terminator;
    cb_platform_graphics_request(53, args, 3, result, 1);
    return result[0];
}
#endif
/* The reservation becomes the reference's user memory. POSIX maps it
 * readable and writable at once (MAP_NORESERVE keeps it lazy); Windows
 * commits pages as accesses reach them. */
static void cb_raw_init(void) {
    if (cb_raw_ready) return;
    cb_memory_reserve();
#ifdef _WIN32
    cb_raw_committed = cb_memory_base;
#else
    if (mprotect((void *)cb_memory_base, (size_t)cb_memory_maximum, PROT_READ | PROT_WRITE) != 0) {
        fprintf(stderr, "BASIC line %lu: Couldn't allocate memory\n", cb_line);
        exit(9);
    }
#endif
#if CB_RAW_POINTER_BYTES == 4
    cb_raw_zero = 0;
#else
    cb_raw_zero = cb_memory_base;
#endif
    cb_raw_page = cb_memory_base + (uintptr_t)CB_MEMORY_PAGE_OFFSET;
    /* bbmain.c clear(): an empty program is the byte 0 at PAGE followed by
     * &FF &FF, and LOMEM = TOP + 3. Compiled programs have no program image,
     * so their heap starts where an empty program's would. */
    cb_raw_lomem = cb_raw_free = cb_raw_page + 3;
    cb_raw_stack = cb_memory_base + (uintptr_t)cb_memory_himem;
    cb_raw_limit = cb_memory_base + (uintptr_t)cb_memory_maximum;
    cb_raw_ready = 1;
#ifdef CB_HAS_REMOTE_MEMORY
    cb_remote_open(cb_memory_base, cb_raw_limit, (uintptr_t)cb_raw_static_block.bytes);
#endif
}
static void cb_raw_commit(uintptr_t address, size_t width) {
#ifdef _WIN32
    if (address + width > cb_raw_committed) {
        uintptr_t top = (address + width + 0xFFFFu) & ~(uintptr_t)0xFFFFu;
        if (top > cb_raw_limit) top = cb_raw_limit;
        if (!VirtualAlloc((void *)cb_raw_committed, (SIZE_T)(top - cb_raw_committed), MEM_COMMIT, PAGE_READWRITE)) {
            fprintf(stderr, "BASIC line %lu: Couldn't allocate memory\n", cb_line);
            exit(9);
        }
        cb_raw_committed = top;
    }
#else
    (void)address; (void)width;
#endif
}
/* END and the stack pointer for HIMEM = (bbexec.c THIMEML). */
static uintptr_t cb_raw_end(void) { return cb_raw_ready ? cb_raw_free : cb_memory_base + (uintptr_t)CB_MEMORY_PAGE_OFFSET; }
static void cb_raw_himem_moved(uintptr_t old_himem, uintptr_t new_himem) {
    if (cb_raw_ready && cb_raw_stack == old_himem) cb_raw_stack = new_himem;
}

/* ---- Address resolution ---- */
static size_t cb_raw_foreign_find(uintptr_t address) {
    size_t i;
    for (i = 0; i < cb_raw_foreign_count; i++)
        if (address >= cb_raw_foreigns[i].address && address - cb_raw_foreigns[i].address < cb_raw_foreigns[i].length) return i;
    return SIZE_MAX;
}
/* getvar(): a unary address below &10000 is an offset into the static block
 * and must be below &400 ('Address out of range'); an infix address below
 * &10000 is used as an offset without that check. */
static cb_raw_place cb_raw_resolve(uint64_t requested, size_t width, int binary, int write) {
    cb_raw_place place;
    uintptr_t a = (uintptr_t)requested;
    size_t f;
    cb_raw_init();
    if (a < 0x10000u) {
        if (!binary && a >= CB_RAW_STATIC_SIZE) cb_raw_error(8, "Address out of range");
        a += (uintptr_t)cb_raw_static_block.bytes;
    }
    if (a >= (uintptr_t)cb_raw_static_block.bytes && a - (uintptr_t)cb_raw_static_block.bytes < CB_RAW_STATIC_SIZE) {
        place.available = CB_RAW_STATIC_SIZE - (size_t)(a - (uintptr_t)cb_raw_static_block.bytes);
        place.area = CB_RAW_STATIC;
    } else if (a >= cb_memory_base && a < cb_raw_limit) {
        if (a < cb_raw_lomem) {
#ifdef CB_HAS_EVAL
            /* IF EVAL(...) v$ = $(address): the tokenised text EVAL left in
             * the accumulator, read-only, within that one statement. */
            if (!write && cb_eval_window && cb_eval_snapshot && a - cb_memory_base < cb_eval_snapshot) {
                cb_raw_commit(cb_memory_base, cb_eval_snapshot);
                memcpy(cb_raw_host(cb_memory_base), cb_eval_accs, cb_eval_snapshot);
                place.available = (size_t)(cb_memory_base + cb_eval_snapshot - a);
            } else
#endif
#ifdef CB_HAS_SYSSTR
            /* The five host string slots, [PAGE-&500, PAGE): readable and
             * writable as in the reference, where they are BASIC memory. */
            if (a >= cb_raw_page - 0x500u && a < cb_raw_page) {
                cb_sysstr_init();
                place.available = (size_t)(cb_raw_page - a);
            } else
#endif
            {
                if (!(cb_raw_privileged && a - cb_memory_base < CB_RAW_ACCSLEN))
                    cb_raw_refuse(a - cb_memory_base < CB_RAW_ACCSLEN ?
                        "the interpreter's string accumulator has no compiled contents" :
                        a < cb_raw_page ? "memory below PAGE is the interpreter's workspace" :
                        "memory between PAGE and LOMEM is the program image, which compiled programs do not have", (uint64_t)a);
                place.available = (size_t)(cb_memory_base + CB_RAW_ACCSLEN - a);
            }
        } else place.available = (size_t)(cb_raw_limit - a);
#ifdef CB_HAS_ROUTINES
        cb_routine_check_raw(a, width);
#endif
        place.area = CB_RAW_RANGE;
    } else if ((f = cb_raw_foreign_find(a)) != SIZE_MAX) {
        if (write && !cb_raw_foreigns[f].writable) cb_raw_refuse("native memory registered read-only", (uint64_t)a);
        place.available = cb_raw_foreigns[f].length - (size_t)(a - cb_raw_foreigns[f].address);
        place.area = CB_RAW_FOREIGN;
    } else {
#ifdef CB_HAS_REMOTE_MEMORY
        /* The renderer's memory: its provider checks the region. */
        place.canonical = a; place.host = NULL; place.available = SIZE_MAX; place.area = CB_RAW_REMOTE;
        return place;
#else
        cb_raw_refuse("outside the reserved range and every region this program owns", (uint64_t)a);
        place.available = 0; place.area = 0;
#endif
    }
    if (width > place.available) cb_raw_refuse("the access crosses the end of its memory region", (uint64_t)a);
    if (place.area == CB_RAW_RANGE) cb_raw_commit(a, width);
    place.canonical = a;
    place.host = cb_raw_host(a);
    return place;
}

/* ---- Images ---- */${memoryKindWidth}
static cb_var *cb_raw_element(const cb_raw_image *image, size_t index) {
    return image->items ? &image->items[index] : image->refs[index];
}
static uintptr_t cb_raw_image_end(const cb_raw_image *image) { return image->address + image->count * image->stride; }
${memorySameValue}
/* The heap grows from pfree; 'No room' (fatal error 0) as check() reports. */
static uintptr_t cb_raw_heap(size_t size, uintptr_t align_or) {
    uintptr_t address;
    cb_raw_init();
    address = cb_raw_free | align_or;
    if (cb_raw_stack < address || size > cb_raw_stack - address || cb_raw_stack - address - size < CB_MEMORY_STACK_NEEDED)
        cb_raw_error(0, "No room");
    cb_raw_commit(address, size);
    cb_raw_free = address + size;
    return address;
}
static void cb_raw_image_insert(cb_raw_image *image) {
    size_t at = cb_raw_image_count;
    cb_raw_images = cb_raw_grow(cb_raw_images, &cb_raw_image_capacity, cb_raw_image_count + 1, sizeof *cb_raw_images);
    while (at && cb_raw_images[at - 1]->start > image->start) { cb_raw_images[at] = cb_raw_images[at - 1]; at--; }
    cb_raw_images[at] = image;
    cb_raw_image_count++;
}
static cb_raw_image *cb_raw_image_new(cb_var *items, cb_var **refs, size_t count, int kind, uintptr_t start, uintptr_t address) {
    cb_raw_image *image = cb_allocate(sizeof *image);
    image->items = items; image->refs = refs; image->count = count; image->kind = kind;
    image->stride = cb_raw_kind_width(kind);
    image->start = start; image->address = address;
    image->bounds = NULL; image->dimensions = 0;
    image->snap = calloc(count ? count : 1, sizeof *image->snap);
    image->valid = calloc(count ? count : 1, 1);
    image->span = kind == 2 ? calloc(count ? count : 1, sizeof *image->span) : NULL;
    image->span_length = kind == 2 ? calloc(count ? count : 1, sizeof *image->span_length) : NULL;
    if (!image->snap || !image->valid || (kind == 2 && (!image->span || !image->span_length))) cb_fail("out of memory");
    cb_raw_image_insert(image);
    return image;
}
static cb_raw_image *cb_raw_last_image;
static cb_raw_image *cb_raw_find_items(const cb_var *items) {
    size_t i;
    if (cb_raw_last_image && cb_raw_last_image->items == items) return cb_raw_last_image;
    for (i = 0; i < cb_raw_image_count; i++) if (cb_raw_images[i]->items == items) return cb_raw_last_image = cb_raw_images[i];
    return NULL;
}
/* The image and element a variable belongs to, if any. */
static cb_raw_image *cb_raw_owner(const cb_var *variable, size_t *index) {
    size_t i;
    uintptr_t address = (uintptr_t)variable;
    for (i = 0; i < cb_raw_image_count; i++) {
        cb_raw_image *image = cb_raw_images[i];
        uintptr_t start = (uintptr_t)image->items;
        /* A pending cell may belong to another allocation entirely. */
        if (image->items && address >= start && (address - start) / sizeof *variable < image->count) {
            *index = (size_t)((address - start) / sizeof *variable);
            return image;
        }
    }
    return NULL;
}
static void cb_raw_static_init(void) {
    static cb_var *refs[27];
    int i;
    if (cb_raw_static_image) return;
    cb_raw_init();
    for (i = 0; i < 27; i++) refs[i] = cb_raw_static_binding(i);
    cb_raw_static_image = cb_raw_image_new(NULL, refs, 27, 1, (uintptr_t)cb_raw_static_block.bytes,
        (uintptr_t)cb_raw_static_block.bytes);
}

/* ---- Watched string bytes ---- */
static size_t cb_raw_watch_hash(uintptr_t page) {
    return (size_t)(((uint64_t)page * UINT64_C(0x9E3779B97F4A7C15)) >> 20) & (cb_raw_watch_buckets - 1);
}
static void cb_raw_watch_resize(void) {
    size_t buckets = cb_raw_watch_buckets ? cb_raw_watch_buckets * 2 : 1024, i;
    cb_raw_watch **table = calloc(buckets, sizeof *table);
    if (!table) cb_fail("out of memory");
    for (i = 0; i < cb_raw_watch_buckets; i++) {
        cb_raw_watch *entry = cb_raw_watches[i];
        while (entry) {
            cb_raw_watch *next = entry->next;
            size_t h = (size_t)(((uint64_t)entry->page * UINT64_C(0x9E3779B97F4A7C15)) >> 20) & (buckets - 1);
            entry->next = table[h]; table[h] = entry; entry = next;
        }
    }
    free(cb_raw_watches);
    cb_raw_watches = table; cb_raw_watch_buckets = buckets;
}
static void cb_raw_watch_add(cb_raw_image *image, size_t index) {
    uintptr_t page, last;
    if (!image->span_length[index]) return;
    page = image->span[index] >> CB_RAW_PAGE_SHIFT;
    last = (image->span[index] + image->span_length[index] - 1) >> CB_RAW_PAGE_SHIFT;
    for (;; page++) {
        cb_raw_watch *entry;
        size_t h;
        if (cb_raw_watch_entries >= cb_raw_watch_buckets * 2) cb_raw_watch_resize();
        entry = cb_allocate(sizeof *entry);
        h = cb_raw_watch_hash(page);
        entry->page = page; entry->image = image; entry->index = index;
        entry->next = cb_raw_watches[h]; cb_raw_watches[h] = entry; cb_raw_watch_entries++;
        if (page == last) break;
    }
}
static void cb_raw_watch_remove(cb_raw_image *image, size_t index) {
    uintptr_t page, last;
    if (!image->span_length[index]) return;
    page = image->span[index] >> CB_RAW_PAGE_SHIFT;
    last = (image->span[index] + image->span_length[index] - 1) >> CB_RAW_PAGE_SHIFT;
    for (;; page++) {
        cb_raw_watch **link = &cb_raw_watches[cb_raw_watch_hash(page)];
        while (*link) {
            cb_raw_watch *entry = *link;
            if (entry->page == page && entry->image == image && entry->index == index) {
                *link = entry->next; free(entry); cb_raw_watch_entries--; break;
            }
            link = &entry->next;
        }
        if (page == last) break;
    }
    image->span_length[index] = 0;
}
typedef struct { cb_raw_image *image; size_t index; } cb_raw_ref;
typedef struct { cb_raw_ref *items; size_t count, capacity; } cb_raw_refs;
static void cb_raw_refs_add(cb_raw_refs *refs, cb_raw_image *image, size_t index) {
    size_t i;
    for (i = 0; i < refs->count; i++) if (refs->items[i].image == image && refs->items[i].index == index) return;
    refs->items = cb_raw_grow(refs->items, &refs->capacity, refs->count + 1, sizeof *refs->items);
    refs->items[refs->count].image = image; refs->items[refs->count].index = index; refs->count++;
}
/* Strings whose bytes overlap [a, a+w). */
static void cb_raw_watchers(uintptr_t a, size_t w, cb_raw_refs *out) {
    uintptr_t page, last;
    out->count = 0;
    if (!w || !cb_raw_watch_entries) return;
    page = a >> CB_RAW_PAGE_SHIFT; last = (a + w - 1) >> CB_RAW_PAGE_SHIFT;
    for (;; page++) {
        cb_raw_watch *entry;
        for (entry = cb_raw_watches[cb_raw_watch_hash(page)]; entry; entry = entry->next) {
            uintptr_t s = entry->image->span[entry->index];
            if (entry->page == page && s < a + w && a < s + entry->image->span_length[entry->index])
                cb_raw_refs_add(out, entry->image, entry->index);
        }
        if (page == last) break;
    }
}

${memoryNumericCells}
static void cb_raw_mark_pending(cb_raw_image *image, size_t index) {
    if (image->valid[index] == 2) return;
    if (image->valid[index] == 1) cb_release(image->snap[index]);
    image->valid[index] = 2; cb_raw_pending++;
}
static void cb_raw_set_snap(cb_raw_image *image, size_t index, cb_value value) {
    if (image->valid[index] == 2) cb_raw_pending--;
    if (image->valid[index] == 1) cb_release(image->snap[index]);
    image->snap[index] = cb_copy(value); image->valid[index] = 1;
}
static void cb_raw_prepare(uintptr_t a, size_t w, int write, cb_raw_image *skip, size_t skip_index);
static void cb_raw_after_write(uintptr_t a, size_t w, cb_raw_image *skip, size_t skip_index);
/* Write bytes the program or an encoder produced, keeping images coherent. */
static void cb_raw_store_bytes(uintptr_t a, const unsigned char *bytes, size_t n, cb_raw_image *skip, size_t skip_index) {
    if (!n) return;
    cb_raw_prepare(a, n, 1, skip, skip_index);
    memmove(cb_raw_host(a), bytes, n);
    cb_raw_after_write(a, n, skip, skip_index);
}
static int cb_raw_class(uint32_t length) { int c = 0; while (length) { c++; length >>= 1; } return c; }
static void cb_raw_free_push(int size_class, uintptr_t address) {
    cb_raw_free_node *node;
    /* Only blocks in BASIC's heap are reused. A descriptor the program
     * pointed elsewhere keeps its bytes, as a leaked block would. */
    if (address < cb_raw_lomem || address >= cb_raw_free) return;
    node = cb_allocate(sizeof *node);
    node->address = address; node->next = cb_raw_free_lists[size_class]; cb_raw_free_lists[size_class] = node;
}
/* bbmain.c allocs(): free the descriptor's old allocation into its size
 * class and allocate 2^n - 1 bytes for the new length, preferring a free
 * block, then growing the block at the heap top, then the heap. The free
 * lists' nodes live in host memory here, not in BASIC's heap. */
static uintptr_t cb_raw_allocs(unsigned char *descriptor, uint32_t length) {
    uint32_t p, l, size;
    int new_class = cb_raw_class(length), old_class;
    memcpy(&p, descriptor, 4); memcpy(&l, descriptor + 4, 4);
    old_class = cb_raw_class(l);
    memcpy(descriptor + 4, &length, 4);
    if (old_class == new_class) return cb_raw_zero + p;
    if (!new_class) { cb_raw_free_push(old_class, cb_raw_zero + p); return cb_raw_zero + p; }
    size = (uint32_t)((UINT64_C(1) << new_class) - 1);
    if (cb_raw_free_lists[new_class]) {
        cb_raw_free_node *node = cb_raw_free_lists[new_class];
        uintptr_t address = node->address;
        cb_raw_free_lists[new_class] = node->next; free(node);
        if (old_class) cb_raw_free_push(old_class, cb_raw_zero + p);
        p = (uint32_t)(address - cb_raw_zero); memcpy(descriptor, &p, 4);
        return address;
    }
    if (old_class && cb_raw_zero + p + ((UINT64_C(1) << old_class) - 1) == cb_raw_free) {
        uintptr_t address = cb_raw_zero + p;
        if (cb_raw_stack < address || cb_raw_stack - address < CB_MEMORY_STACK_NEEDED ||
                size > cb_raw_stack - address - CB_MEMORY_STACK_NEEDED) cb_raw_error(0, "No room");
        cb_raw_commit(address, size);
        cb_raw_free = address + size;
        return address;
    }
    if (old_class) cb_raw_free_push(old_class, cb_raw_zero + p);
    {
        uintptr_t address = (cb_raw_free + 1) & ~(uintptr_t)1;
        if (cb_raw_stack < address || size > cb_raw_stack - address || cb_raw_stack - address - size < CB_MEMORY_STACK_NEEDED)
            cb_raw_error(0, "No room");
        cb_raw_commit(address, size);
        cb_raw_free = address + size;
        p = (uint32_t)(address - cb_raw_zero); memcpy(descriptor, &p, 4);
        return address;
    }
}
${memoryCurrentValue}
static int cb_raw_stale(cb_raw_image *image, size_t index) {
    cb_var *variable = cb_raw_element(image, index);
    if (!variable || image->valid[index] == 2) return 0;
    return !image->valid[index] || !cb_raw_same_value(cb_raw_current(variable), image->snap[index]);
}
/* Whether [a, a+w) can be read without a refusal. */
static int cb_raw_readable(uintptr_t a, size_t w) {
    if (a >= cb_raw_lomem && a < cb_raw_limit) return w <= cb_raw_limit - a;
    if (a >= (uintptr_t)cb_raw_static_block.bytes && a - (uintptr_t)cb_raw_static_block.bytes < CB_RAW_STATIC_SIZE) return 0;
    {
        size_t f = cb_raw_foreign_find(a);
        return f != SIZE_MAX && w <= cb_raw_foreigns[f].length - (size_t)(a - cb_raw_foreigns[f].address);
    }
}
/* Encode one element from its variable (bbexec.c storen/stores). */
static void cb_raw_refresh(cb_raw_image *image, size_t index) {
    cb_var *variable;
    cb_value value;
    unsigned char *p;
    if (!cb_raw_stale(image, index)) return;
    variable = cb_raw_element(image, index);
    value = cb_raw_current(variable);
    p = cb_raw_host(image->address + index * image->stride);
    if (image->kind == 2) {
        cb_string *text = value.text;
        uintptr_t chars;
        if (text->length > CB_RAW_STRING_MAX) cb_raw_error(19, "String too long");
        cb_raw_watch_remove(image, index);
        cb_raw_set_snap(image, index, value);
        chars = cb_raw_allocs(p, (uint32_t)text->length);
        cb_raw_store_bytes(chars, text->data, text->length, image, index);
        image->span[index] = chars; image->span_length[index] = text->length;
        cb_raw_watch_add(image, index);
    } else {
        cb_raw_encode_number(p, image->kind, value);
        cb_raw_set_snap(image, index, value);
    }
}
/* Decode one element after its bytes changed (bbeval.c loadn/loads). */
static void cb_raw_decode(cb_raw_image *image, size_t index) {
    cb_var *variable = cb_raw_element(image, index);
    unsigned char *p = cb_raw_host(image->address + index * image->stride);
    cb_value value;
    if (!variable) return;
    if (image->kind == 2) {
        uint32_t offset; int32_t length; uintptr_t chars;
        memcpy(&offset, p, 4); memcpy(&length, p + 4, 4);
        if (length < 0 || (uint32_t)length > CB_RAW_STRING_MAX)
            cb_raw_refuse("a string descriptor's length is outside 0 to &FFFFFF", (uint64_t)(image->address + index * image->stride));
        chars = cb_raw_zero + offset;
        cb_raw_watch_remove(image, index);
        if (length && !cb_raw_readable(chars, (size_t)length)) {
            /* The descriptor names the interpreter's workspace or no memory
             * at all; the IDEs pass through such a state between writing a
             * descriptor's offset and its length. The variable keeps its
             * value until the descriptor is completed, and any use of it
             * (or of its array) before then is refused. */
            cb_raw_mark_pending(image, index);
            return;
        }
        if (length) {
            cb_raw_place place = cb_raw_resolve((uint64_t)chars, (size_t)length, 0, 0);
            cb_raw_prepare(place.canonical, (size_t)length, 0, image, index);
            value = cb_string_value(place.host, (size_t)length);
        } else value = cb_string_value((const unsigned char *)"", 0);
        cb_raw_set_var(variable, value);
        cb_raw_set_snap(image, index, value);
        image->span[index] = chars; image->span_length[index] = (size_t)length;
        cb_raw_watch_add(image, index);
    } else {
#ifndef CB_REAL_BINARY64
        if (image->kind == 0 && cb_raw_x87_unnormal(p)) {
            /* Several byte writes can form a valid value. Preserve the bytes
             * and require a numeric representation only when the cell is read. */
            cb_raw_mark_pending(image, index);
            return;
        }
#endif
        value = cb_raw_decode_number(p, image->kind);
        cb_raw_set_var(variable, value);
        cb_raw_set_snap(image, index, value);
    }
}

/* ---- The static block (stavar and the interpreter fields after it) ---- */
static const struct { unsigned short offset, size; const char *name; } cb_raw_static_fields[] = {
    {108, 216, "dynvar, the dynamic variable lists"}, {324, 4, "fnptr, the FN list"}, {328, 4, "proptr, the PROC list"},
    {332, 8, "accs, the string accumulator pointer"}, {340, 4, "vpage (PAGE)"}, {344, 4, "tracen, the TRACE limit"},
    {348, 4, "lomem (LOMEM)"}, {352, 4, "pfree, the heap top"}, {356, 4, "himem (HIMEM)"}, {360, 4, "libase, the library base"},
    {364, 8, "errtxt, the REPORT text pointer"}, {372, 4, "errtrp, the ON ERROR pointer"}, {376, 4, "datptr, the DATA pointer"},
    {380, 4, "vcount (COUNT)"}, {384, 4, "curlin, the current statement"}, {388, 24, "the ON TIME/CLOSE/MOVE/SYS/MOUSE and ERL pointers"},
    {412, 5, "prand, the RND state"}, {417, 1, "vwidth (WIDTH)"}, {418, 1, "errnum (ERR)"}, {419, 1, "liston (*FLOAT/*HEX/*LOWERCASE/OPT)"},
    {420, 8, "path, the filename buffer pointer"}, {428, 8, "keybdq, the keyboard queue pointer"}, {436, 8, "keyptr, the *KEY expansion pointer"},
    {444, 3, "lstopt, sclflg and optval"}, {447, 577, "OS-module data after the absolutely-addressed variables"}
};
static int cb_raw_static_modelled(size_t offset) {
#if defined(CB_HAS_REMOTE_MEMORY) && CB_RAW_POINTER_BYTES == 8
    if (offset >= 428 && offset < 444) return 1;
#endif
    return (offset >= 332 && offset < 344) || (offset >= 348 && offset < 360) || offset == 419;
}
static void cb_raw_static_refuse(size_t offset) {
    size_t i;
    for (i = 0; i < sizeof cb_raw_static_fields / sizeof cb_raw_static_fields[0]; i++)
        if (offset >= cb_raw_static_fields[i].offset && offset < (size_t)cb_raw_static_fields[i].offset + cb_raw_static_fields[i].size) {
            char reason[160];
            snprintf(reason, sizeof reason, "static block offset %u is the interpreter's %s", (unsigned)offset, cb_raw_static_fields[i].name);
            cb_raw_refuse(reason, (uint64_t)offset);
        }
    cb_raw_refuse("static block offset outside every interpreter field", (uint64_t)offset);
}
/* liston: bits 0-2 (*FLOAT, *HEX) keep the default, which compiled programs
 * rely on; bit 3 is *LOWERCASE (cb_lowercase); the high nibble is the
 * assembler's OPT (bbasmb assemble()), which LOCAL ?419 and OPT may change.
 * A write must leave the low nibble as it is. */
static unsigned char cb_raw_liston = 0x30;
static unsigned char cb_raw_liston_get(void) { return (unsigned char)((cb_raw_liston & 0xF7) | (cb_lowercase ? 8 : 0)); }
static void cb_raw_liston_set(unsigned char value) { cb_raw_liston = value; }
/* Fill the modelled fields with their current values. */
static void cb_raw_static_synthesize(void) {
    unsigned char *s = cb_raw_static_block.bytes;
    uint32_t value;
#if CB_RAW_POINTER_BYTES == 8
    uint64_t accs = (uint64_t)cb_memory_base;
    memcpy(s + 332, &accs, 8);
#else
    uint32_t accs = (uint32_t)cb_memory_base, buffer = (uint32_t)(cb_memory_base + CB_RAW_ACCSLEN);
    memcpy(s + 332, &accs, 4); memcpy(s + 336, &buffer, 4);
#endif
    value = (uint32_t)(cb_raw_page - cb_raw_zero); memcpy(s + 340, &value, 4);
    value = (uint32_t)(cb_raw_lomem - cb_raw_zero); memcpy(s + 348, &value, 4);
    value = (uint32_t)(cb_raw_free - cb_raw_zero); memcpy(s + 352, &value, 4);
    value = (uint32_t)(cb_memory_base + (uintptr_t)cb_memory_himem - cb_raw_zero); memcpy(s + 356, &value, 4);
    s[419] = cb_raw_liston_get(); /* bbmain.c: liston = 0x30 */
}
static void cb_raw_static_check(size_t offset, size_t width, int write, const unsigned char *bytes) {
    size_t i;
    if (offset + width <= 108) return;
    cb_raw_static_synthesize();
#if defined(CB_HAS_REMOTE_MEMORY) && CB_RAW_POINTER_BYTES == 8
    if (!write && offset < 444 && offset + width > 428) {
        size_t field;
        for (field = 428; field < 444; field += 8) {
            if (offset < field + 8 && offset + width > field) {
                int32_t args[2] = {field == 428 ? 9 : 8, 0}, results[3];
                cb_platform_graphics_request(41, args, 2, results, 3);
                if (results[0] != 8) cb_fail("renderer did not report keyboard state");
                memcpy(cb_raw_static_block.bytes + field, results + 1, 8);
            }
        }
    }
#endif
    for (i = offset < 108 ? 108 : offset; i < offset + width; i++) {
        if (!cb_raw_static_modelled(i)) cb_raw_static_refuse(i);
        if (write && i == 419 && (bytes[i - offset] & 0x0F) == (cb_raw_liston_get() & 0x0F)) {
            cb_raw_liston = bytes[i - offset];
            continue;
        }
        if (write && (i != 419 || bytes[i - offset] != cb_raw_static_block.bytes[i])) {
            char reason[160];
            snprintf(reason, sizeof reason, "static block offset %u is a read-only value in compiled programs", (unsigned)i);
            cb_raw_refuse(reason, (uint64_t)i);
        }
    }
}

/* ---- Coherence around an access ---- */
static size_t cb_raw_first_image(uintptr_t a) {
    size_t lo = 0, hi = cb_raw_image_count;
    while (lo < hi) { size_t mid = lo + (hi - lo) / 2; if (cb_raw_image_end(cb_raw_images[mid]) <= a) lo = mid + 1; else hi = mid; }
    return lo;
}
static void cb_raw_prepare(uintptr_t a, size_t w, int write, cb_raw_image *skip, size_t skip_index) {
    size_t at;
    cb_raw_refs watchers = {NULL, 0, 0};
    if (!w) return;
    if (cb_raw_slot_count) cb_raw_slots_prepare(a, w, write);
    for (at = cb_raw_first_image(a); at < cb_raw_image_count && cb_raw_images[at]->start < a + w; at++) {
        cb_raw_image *image = cb_raw_images[at];
        size_t first, last, i;
        if (a < image->address && a + w > image->start && write)
            cb_raw_refuse("array descriptors are read-only in compiled programs", (uint64_t)a);
        if (a + w <= image->address) continue;
        first = a > image->address ? (size_t)(a - image->address) / image->stride : 0;
        last = (size_t)(a + w - 1 - image->address) / image->stride;
        if (last >= image->count) last = image->count - 1;
        for (i = first; i <= last; i++) if (!(image == skip && i == skip_index)) cb_raw_refresh(image, i);
    }
    cb_raw_watchers(a, w, &watchers);
    for (at = 0; at < watchers.count; at++) {
        cb_raw_image *image = watchers.items[at].image;
        size_t i = watchers.items[at].index;
        if (!(image == skip && i == skip_index) && cb_raw_stale(image, i)) cb_raw_refresh(image, i);
    }
    free(watchers.items);
}
static void cb_raw_after_write(uintptr_t a, size_t w, cb_raw_image *skip, size_t skip_index) {
    size_t at;
    cb_raw_refs touched = {NULL, 0, 0}, watchers = {NULL, 0, 0};
    if (cb_raw_slot_count) cb_raw_slots_after_write(a, w);
    for (at = cb_raw_first_image(a); at < cb_raw_image_count && cb_raw_images[at]->start < a + w; at++) {
        cb_raw_image *image = cb_raw_images[at];
        size_t first, last, i;
        if (a + w <= image->address) continue;
        first = a > image->address ? (size_t)(a - image->address) / image->stride : 0;
        last = (size_t)(a + w - 1 - image->address) / image->stride;
        if (last >= image->count) last = image->count - 1;
        for (i = first; i <= last; i++) if (!(image == skip && i == skip_index)) cb_raw_refs_add(&touched, image, i);
    }
    cb_raw_watchers(a, w, &watchers);
    for (at = 0; at < watchers.count; at++)
        if (!(watchers.items[at].image == skip && watchers.items[at].index == skip_index))
            cb_raw_refs_add(&touched, watchers.items[at].image, watchers.items[at].index);
    free(watchers.items);
    for (at = 0; at < touched.count; at++) cb_raw_decode(touched.items[at].image, touched.items[at].index);
    free(touched.items);
}
static cb_raw_place cb_raw_begin(uint64_t address, size_t width, int binary, int write, const unsigned char *bytes) {
    cb_raw_place place;
#ifdef CB_STRUCT_VIEWS
    cb_view_flush();
#endif
    place = cb_raw_resolve(address, width, binary, write);
    if (place.area == CB_RAW_STATIC) {
        cb_raw_static_init();
        cb_raw_static_check((size_t)(place.canonical - (uintptr_t)cb_raw_static_block.bytes), width, write, bytes);
    }
    if (place.area != CB_RAW_FOREIGN && place.area != CB_RAW_REMOTE) cb_raw_prepare(place.canonical, width, write, NULL, 0);
    return place;
}
static void cb_raw_write(uint64_t address, const unsigned char *bytes, size_t width, int binary) {
    cb_raw_place place;
    if (!width) return;
    place = cb_raw_begin(address, width, binary, 1, bytes);
#ifdef CB_HAS_REMOTE_MEMORY
    if (place.area == CB_RAW_REMOTE) { cb_remote_write((uint64_t)place.canonical, bytes, width); return; }
#endif
    memmove(place.host, bytes, width);
    if (place.area != CB_RAW_FOREIGN) cb_raw_after_write(place.canonical, width, NULL, 0);
}
static void cb_raw_read(uint64_t address, unsigned char *bytes, size_t width, int binary) {
    cb_raw_place place = cb_raw_begin(address, width, binary, 0, NULL);
#ifdef CB_HAS_REMOTE_MEMORY
    if (place.area == CB_RAW_REMOTE) { cb_remote_read((uint64_t)place.canonical, bytes, width); return; }
#endif
    memcpy(bytes, place.host, width);
}

/* ---- Operators ---- */
/* bbeval.c itemi()/expri(): truncate a real; 'Number too big' only when it
 * is outside the 64-bit range; a string is 'Type mismatch'. */
static int64_t cb_raw_integer(cb_value value) {
    cb_real whole;
    if (value.string) { cb_release(value); cb_raw_error(6, "Type mismatch"); }
    if (value.integer) return value.whole;
    whole = truncl(value.number);
    if (!(whole >= -9223372036854775808.0L && whole < 9223372036854775808.0L)) cb_raw_error(20, "Number too big");
    return (int64_t)whole;
}
/* getvar(): base variable value (loadi) plus the item, in address arithmetic. */
static int64_t cb_raw_offset(cb_value base, cb_value offset) {
    uint64_t b = (uint64_t)cb_raw_integer(base), o = (uint64_t)cb_raw_integer(offset);
    uint64_t sum = b + o;
#if CB_RAW_POINTER_BYTES == 4
    sum &= UINT64_C(0xFFFFFFFF);
#endif
    return sum <= INT64_MAX ? (int64_t)sum : -(int64_t)(UINT64_MAX - sum) - 1;
}
static uint64_t cb_raw_pointer(int64_t address) {
#if CB_RAW_POINTER_BYTES == 4
    return (uint64_t)address & UINT64_C(0xFFFFFFFF);
#else
    return (uint64_t)address;
#endif
}
static int64_t cb_raw_as_value(uintptr_t address) { return (int64_t)(uint64_t)address; }
/* Types as getvar() assigns them: 1 ?, 4 !, 5 | (*FLOAT 40, the only
 * setting compiled programs have), 40 ], 128 $, 130 $$. */
static size_t cb_raw_type_width(int type) { return type == 1 ? 1 : type == 4 ? 4 : type == 5 ? 5 : 8; }
static cb_value cb_raw_load_float40(const unsigned char *p) {
    int32_t mantissa; uint32_t exponent = p[4], shifted, high, low; uint64_t bits; double d;
    memcpy(&mantissa, p, 4);
    if (!exponent) return cb_integer_value(mantissa);
    shifted = (uint32_t)mantissa << 1;
    high = ((exponent + 895u) << 20) | (shifted >> 12);
    low = shifted << 20;
    if (mantissa < 0) high |= 0x80000000u;
    bits = (uint64_t)high << 32 | low;
    memcpy(&d, &bits, 8);
    return cb_number_value(d);
}
static void cb_raw_store_float40(unsigned char *p, cb_value value) {
    double d = value.integer ? (double)value.whole : (double)value.number;
    uint64_t bits; int64_t l; int e;
    memcpy(&bits, &d, 8);
    l = (int64_t)(((bits & UINT64_C(0x7FFFFFFFFFFFFFFF)) + 0x100000u) >> 21);
    e = (int)(l >> 31) - 895;
    if (d < 0) l |= INT64_C(0x80000000); else l &= INT64_C(0x7FFFFFFF);
    if (e > 255) cb_raw_error(20, "Number too big");
    if (e <= 0) memset(p, 0, 5);
    else { uint32_t low = (uint32_t)l; memcpy(p, &low, 4); p[4] = (unsigned char)e; }
}
static cb_value cb_raw_peek(int64_t address, int type, int binary) {
    uint64_t a = cb_raw_pointer(address);
    if (type >= 128) {
        /* bbeval.c loads(): CR-terminated within &1000000 bytes, or NUL-terminated. */
        cb_raw_place place = cb_raw_begin(a, 1, binary, 0, NULL);
        size_t length = 0, chunk;
        unsigned char terminator = type == 128 ? 0x0D : 0;
#ifdef CB_HAS_REMOTE_MEMORY
        if (place.area == CB_RAW_REMOTE) {
            int32_t found = cb_remote_string_length((uint64_t)place.canonical, terminator);
            unsigned char *buffer;
            cb_value text;
            if (found < 0) cb_raw_refuse("an indirect string runs past the end of its memory region", a);
            if ((uint32_t)found > CB_RAW_STRING_MAX) cb_raw_error(19, "String too long");
            buffer = cb_allocate((size_t)found + 1);
            cb_remote_read((uint64_t)place.canonical, buffer, (size_t)found);
            text = cb_string_value(buffer, (size_t)found);
            free(buffer);
            return text;
        }
#endif
        for (;;) {
            unsigned char *found;
            chunk = place.available - length < 256 ? place.available - length : 256;
            if (!chunk) cb_raw_refuse("an indirect string runs past the end of its memory region", a);
            if (place.area == CB_RAW_STATIC)
                cb_raw_static_check((size_t)(place.canonical + length - (uintptr_t)cb_raw_static_block.bytes), chunk, 0, NULL);
            if (place.area != CB_RAW_FOREIGN) cb_raw_prepare(place.canonical + length, chunk, 0, NULL, 0);
            found = memchr(place.host + length, terminator, chunk);
            if (found) { length = (size_t)(found - place.host); break; }
            length += chunk;
            if (type == 128 && length > CB_RAW_STRING_MAX) cb_raw_error(19, "String too long");
        }
        if (length > CB_RAW_STRING_MAX) cb_raw_error(19, "String too long");
        return cb_string_value(place.host, length);
    } else {
        unsigned char bytes[8];
        cb_raw_read(a, bytes, cb_raw_type_width(type), binary);
        switch (type) {
            case 1: return cb_integer_value(bytes[0]);
            case 4: { int32_t n; memcpy(&n, bytes, 4); return cb_integer_value(n); }
            case 5: return cb_raw_load_float40(bytes);
            default: { int64_t n; memcpy(&n, bytes, 8); return cb_integer_value(n); }
        }
    }
}
/* bbexec.c storen()/stores(). */
static void cb_raw_poke(int64_t address, int type, int binary, cb_value value) {
    uint64_t a = cb_raw_pointer(address);
    unsigned char bytes[8];
    if (type >= 128) {
        cb_string *text;
        unsigned char *buffer;
        size_t length;
        if (!value.string) cb_raw_error(6, "Type mismatch");
        text = value.text;
        length = text->length;
        buffer = cb_allocate(length + 1);
        if (length) memcpy(buffer, text->data, length);
        buffer[length] = type == 128 ? 0x0D : 0;
        cb_release(value);
        cb_raw_write(a, buffer, length + 1, binary);
        free(buffer);
        return;
    }
    if (value.string) { cb_release(value); cb_raw_error(6, "Type mismatch"); }
    if (type == 5) cb_raw_store_float40(bytes, value);
    else {
        int64_t n;
        if (value.integer) n = value.whole;
        else {
            cb_real whole = truncl(value.number);
            if (!(whole >= -9223372036854775808.0L && whole < 9223372036854775808.0L)) {
#if defined(__aarch64__) || defined(_M_ARM64)
                /* bbexec.c storen(): "long long t = v.f" saturates on arm64
                 * (fcvtzs), and the reference build folds away the t !=
                 * truncl(v.f) check, so an out-of-range ] store saturates.
                 * ?/! still fail their 32-bit check below. */
                n = whole != whole ? 0 : whole < 0 ? INT64_MIN : INT64_MAX;
#else
                cb_raw_error(20, "Number too big");
#endif
            } else n = (int64_t)whole;
        }
        if (type != 40 && (n < INT32_MIN || n > INT32_MAX)) cb_raw_error(20, "Number too big");
        if (type == 1) bytes[0] = (unsigned char)(n & 255);
        else if (type == 4) { int32_t narrow = (int32_t)n; memcpy(bytes, &narrow, 4); }
        else memcpy(bytes, &n, 8);
    }
    cb_raw_write(a, bytes, cb_raw_type_width(type), binary);
}

/* ---- Address-of and PTR() ---- */
static cb_raw_image *cb_raw_expose(cb_var *items, size_t count, int kind, size_t dimensions, const size_t *extents) {
    cb_raw_image *image = cb_raw_find_items(items);
    uintptr_t start, address;
    size_t header = dimensions ? 1 + 4 * dimensions : 0, stride = cb_raw_kind_width(kind), d;
    if (image) return image;
    if (count > (SIZE_MAX - header) / stride) cb_raw_error(0, "No room");
    /* bbexec.c DIM: an array descriptor starts at pfree | 3. */
    start = cb_raw_heap(header + count * stride, dimensions ? 3 : 0);
    address = start + header;
    if (dimensions) {
        unsigned char *h = cb_raw_host(start);
        h[0] = (unsigned char)dimensions;
        for (d = 0; d < dimensions; d++) { uint32_t extent = (uint32_t)extents[d]; memcpy(h + 1 + 4 * d, &extent, 4); }
    }
    memset(cb_raw_host(address), 0, count * stride);
    image = cb_raw_image_new(items, NULL, count, kind, start, address);
    if (dimensions) { image->bounds = (size_t *)extents; image->dimensions = dimensions; }
    return image;
}
static void cb_raw_forget(const cb_var *items) {
    cb_raw_image *image;
    size_t i, at;
    if (!cb_raw_image_count || !items || !(image = cb_raw_find_items(items))) return;
    /* The bytes outlive the storage: the reference never frees a heap array,
     * so a pointer kept to it (PTR(a()) stored in memory) still names these
     * values when an array is re-pointed at it later. */
    if (image->dimensions) for (i = 0; i < image->count; i++) cb_raw_refresh(image, i);
    for (i = 0; i < image->count; i++) {
        if (image->kind == 2) cb_raw_watch_remove(image, i);
        if (image->valid[i] == 1) cb_release(image->snap[i]);
    }
    free(image->snap); image->snap = NULL;
    for (at = 0; at < cb_raw_image_count && cb_raw_images[at] != image; at++) {}
    for (; at + 1 < cb_raw_image_count; at++) cb_raw_images[at] = cb_raw_images[at + 1];
    cb_raw_image_count--;
    for (i = 0; i < image->count; i++) if (image->valid[i] == 2) cb_raw_pending--;
    free(image->valid); free(image->span); free(image->span_length);
    if (cb_raw_last_image == image) cb_raw_last_image = NULL;
    free(image);
}
static uintptr_t cb_raw_element_address(cb_raw_image *image, size_t index) {
    cb_raw_prepare(image->address + index * image->stride, image->stride, 0, NULL, 0);
    return image->address + index * image->stride;
}
/* ^x for a scalar variable: getput() creates it; its value's address. */
static int64_t cb_raw_address_of(cb_var *variable) {
    cb_raw_image *image;
    cb_raw_current(variable);
    image = cb_raw_expose(variable, 1, variable->kind, 0, NULL);
    return cb_raw_as_value(cb_raw_element_address(image, 0));
}
static int64_t cb_raw_address_of_element(const cb_array *array, cb_var *element) {
    cb_raw_image *image = cb_raw_expose(array->items, array->count, array->kind, array->dimensions, array->bounds);
    return cb_raw_as_value(cb_raw_element_address(image, (size_t)(element - array->items)));
}
/* PTR(a$): zero + the descriptor's offset (bbeval.c TPTRR). */
static int64_t cb_raw_string_pointer(cb_raw_image *image, size_t index) {
    uint32_t offset;
    cb_raw_element_address(image, index);
    memcpy(&offset, cb_raw_host(image->address + index * image->stride), 4);
    return cb_raw_as_value(cb_raw_zero + offset);
}
static int64_t cb_raw_ptr_string(cb_var *variable) {
    if (!variable->defined) cb_raw_error(26, "No such variable");
    return cb_raw_string_pointer(cb_raw_expose(variable, 1, 2, 0, NULL), 0);
}
static int64_t cb_raw_ptr_string_element(const cb_array *array, cb_var *element) {
    cb_raw_image *image = cb_raw_expose(array->items, array->count, array->kind, array->dimensions, array->bounds);
    return cb_raw_string_pointer(image, (size_t)(element - array->items));
}
/* An array name's pointer: its descriptor's address, 0 for a name with no
 * array and 1 for a LOCAL marker (bbexec.c LOCAL stores 1). */
static int64_t cb_raw_array_pointer(const cb_array *array) {
    if (!array->dimensions) return array->kind == -1 ? 1 : 0;
    return cb_raw_as_value(cb_raw_expose(array->items, array->count, array->kind, array->dimensions, array->bounds)->start);
}
/* PTR(a()): getvar() fails with 'No such variable' for an unknown name. */
static int64_t cb_raw_ptr_array(const cb_array *array) {
    if (!array->dimensions && array->kind >= 0) cb_raw_error(26, "No such variable");
    return cb_raw_array_pointer(array);
}
/* ^a(): getput() creates the name; the slot is 8 (or 4) bytes in the heap
 * that read as the current pointer. A write re-points the array as
 * PTR(a()) = does. stringlib's '!^a$() = 0' clears only the low word: DIM
 * tests that word (ILOAD), so the name is then undimensioned, and the slot
 * keeps the written bytes until the array changes again. */
static int64_t cb_raw_address_of_array(cb_array *array, int kind) {
    size_t i;
    if (!array->dimensions && array->kind >= 0) array->kind = -2;
    for (i = 0; i < cb_raw_slot_count; i++) if (cb_raw_slots[i].array == array) break;
    if (i == cb_raw_slot_count) {
        uintptr_t address = cb_raw_heap(CB_RAW_POINTER_BYTES, 0);
        cb_raw_slots = cb_raw_grow(cb_raw_slots, &cb_raw_slot_capacity, cb_raw_slot_count + 1, sizeof *cb_raw_slots);
        cb_raw_slots[i].array = array; cb_raw_slots[i].address = address; cb_raw_slots[i].kind = kind;
        cb_raw_slots[i].kept = 0; cb_raw_slots[i].written = 0;
        cb_raw_slot_count++;
    }
    return cb_raw_as_value(cb_raw_slots[i].address);
}
static void cb_raw_slots_prepare(uintptr_t a, size_t w, int write) {
    size_t i;
    for (i = 0; i < cb_raw_slot_count; i++) {
        uintptr_t at = cb_raw_slots[i].address;
        if (at >= a + w || at + CB_RAW_POINTER_BYTES <= a) continue;
        (void)write;
        {
            const cb_array *array = cb_raw_slots[i].array;
            int kept = cb_raw_slots[i].kept && !array->dimensions && array->kind == -2;
#if CB_RAW_POINTER_BYTES == 8
            uint64_t value = kept ? cb_raw_slots[i].written : (uint64_t)cb_raw_array_pointer(array);
#else
            uint32_t value = kept ? (uint32_t)cb_raw_slots[i].written : (uint32_t)cb_raw_array_pointer(array);
#endif
            cb_raw_slots[i].kept = kept;
            memcpy(cb_raw_host(at), &value, sizeof value);
        }
    }
}
#ifdef CB_ARRAY_REFERENCES
static void cb_raw_array_repoint(cb_array *array, int kind, cb_value value);
#endif
static void cb_raw_slots_after_write(uintptr_t a, size_t w) {
    size_t i;
    for (i = 0; i < cb_raw_slot_count; i++) {
        uintptr_t at = cb_raw_slots[i].address;
        uint64_t value;
        cb_array *array = cb_raw_slots[i].array;
        if (at >= a + w || at + CB_RAW_POINTER_BYTES <= a) continue;
#if CB_RAW_POINTER_BYTES == 8
        memcpy(&value, cb_raw_host(at), 8);
#else
        { uint32_t narrow; memcpy(&narrow, cb_raw_host(at), 4); value = narrow; }
#endif
        if (value == (uint64_t)cb_raw_array_pointer(array)) continue;
        if (!(uint32_t)value) {
            cb_array none;
            memset(&none, 0, sizeof none); none.kind = -2;
            cb_free_array(array); *array = none;
            cb_raw_slots[i].kept = value != 0; cb_raw_slots[i].written = value;
            continue;
        }
        cb_raw_slots[i].kept = 0;
#ifdef CB_ARRAY_REFERENCES
        cb_raw_array_repoint(array, cb_raw_slots[i].kind, cb_integer_value((int64_t)value));
#endif
    }
}
#ifdef CB_ARRAY_REFERENCES
/* PTR(a()) = p (bbexec.c TPTRL): getvar() first, 'No such variable' for an
 * unknown name. */
static void cb_raw_array_named(const cb_array *array) {
    if (!array->dimensions && array->kind >= 0) cb_raw_error(26, "No such variable");
}
static void cb_raw_array_install(cb_array *array, cb_array next) {
    cb_free_array(array);
    *array = next;
}
/* The array name now holds p. 0 is no array and 1 a LOCAL marker. A p that
 * is another array's descriptor shares that array's storage, so both names
 * see every element. Any other p is a descriptor in the heap (arrlen()'s
 * layout: dimension count, uint32 extents, row-major data); the array takes
 * its values from those bytes and keeps them coherent as an image does. */
static void cb_raw_array_repoint(cb_array *array, int kind, cb_value value) {
    int64_t requested;
    uintptr_t a, data, end;
    unsigned char header[1 + 4 * 32];
    size_t dimensions, count = 1, stride = cb_raw_kind_width(kind), d, i;
    cb_raw_image *image;
    cb_array next;
    if (value.string) { cb_release(value); cb_raw_error(6, "Type mismatch"); }
    requested = cb_raw_integer(value);
    if (requested == 0 || requested == 1) {
        memset(&next, 0, sizeof next);
        next.kind = requested ? -1 : -2;
        cb_raw_array_install(array, next);
        return;
    }
    a = (uintptr_t)cb_raw_pointer(requested);
#ifdef CB_STRUCT_VIEWS
    cb_view_flush();
#endif
    for (i = 0; i < cb_raw_image_count; i++) {
        image = cb_raw_images[i];
        if (image->dimensions && image->start == a) {
            if (image->kind != kind)
                cb_raw_refuse("PTR() = names another array's descriptor with a different element type", (uint64_t)a);
            next.kind = kind; next.dimensions = image->dimensions; next.count = image->count;
            next.bounds = image->bounds; next.items = image->items;
            cb_raw_array_install(array, cb_copy_array(&next));
            return;
        }
    }
    if (a < 0x10000u || cb_raw_resolve((uint64_t)a, 1, 1, 0).area != CB_RAW_RANGE)
        cb_raw_refuse("PTR() = names an array descriptor outside the program's heap", (uint64_t)a);
    for (i = 0; i < cb_raw_image_count; i++)
        if (cb_raw_images[i]->start <= a && cb_raw_image_end(cb_raw_images[i]) > a)
            cb_raw_refuse("PTR() = names bytes that overlap a compiled variable's image", (uint64_t)a);
    cb_raw_read((uint64_t)a, header, 1, 1);
    dimensions = header[0];
    if (!dimensions || dimensions > 32)
        cb_raw_refuse("PTR() = names bytes whose dimension count is not 1 to 32", (uint64_t)a);
    cb_raw_read((uint64_t)a + 1, header + 1, 4 * dimensions, 1);
    for (d = 0; d < dimensions; d++) {
        uint32_t extent;
        memcpy(&extent, header + 1 + 4 * d, 4);
        if (!extent || extent > (uint32_t)INT32_MAX || extent > SIZE_MAX / count)
            cb_raw_refuse("PTR() = names a descriptor with an extent outside the compiled array range", (uint64_t)a);
        count *= extent;
    }
    data = a + 1 + 4 * dimensions;
    if (count > (SIZE_MAX - data) / stride)
        cb_raw_refuse("PTR() = names a descriptor whose data would pass the end of memory", (uint64_t)a);
    end = data + count * stride;
    (void)cb_raw_resolve((uint64_t)data, count * stride, 1, 0);
    for (i = 0; i < cb_raw_image_count; i++)
        if (cb_raw_images[i]->start < end && cb_raw_image_end(cb_raw_images[i]) > a)
            cb_raw_refuse("PTR() = names bytes that overlap a compiled variable's image", (uint64_t)a);
    for (i = 0; i < cb_raw_slot_count; i++)
        if (cb_raw_slots[i].address < end && cb_raw_slots[i].address + CB_RAW_POINTER_BYTES > a)
            cb_raw_refuse("PTR() = names bytes that overlap an array's pointer slot", (uint64_t)a);
    cb_raw_prepare(data, count * stride, 0, NULL, 0);
    if (count > SIZE_MAX / sizeof(cb_var)) cb_raw_error(0, "No room");
    next.bounds = cb_allocate((dimensions + 1) * sizeof(size_t));
    *next.bounds++ = 1;
    for (d = 0; d < dimensions; d++) { uint32_t extent; memcpy(&extent, header + 1 + 4 * d, 4); next.bounds[d] = extent; }
    next.items = cb_allocate(count * sizeof(cb_var));
    for (i = 0; i < count; i++) { next.items[i].kind = kind; next.items[i].defined = 0; next.items[i].value = cb_integer_value(0); }
    next.kind = kind; next.dimensions = dimensions; next.count = count;
    image = cb_raw_image_new(next.items, NULL, count, kind, a, data);
    image->bounds = next.bounds; image->dimensions = dimensions;
    for (i = 0; i < count; i++) {
        cb_raw_decode(image, i);
        /* A string whose descriptor is pending stays "" until assigned. */
        if (!next.items[i].defined) { next.items[i].value = cb_zero(kind); next.items[i].defined = 1; }
    }
    cb_raw_array_install(array, next);
}
/* A whole array given to a RETURN scalar parameter: its pointer (procfn()
 * loads the slot as ATYPE; a LOCAL marker is 'Bad use of array'). */
static int64_t cb_raw_array_argument_pointer(cb_array *array) {
    if (!array->dimensions && array->kind == -1) cb_raw_error(14, "Bad use of array");
    if (!array->dimensions && array->kind >= 0) array->kind = -2;
    return cb_raw_array_pointer(array);
}
#endif
static int64_t cb_raw_static_address(int index) {
    cb_raw_static_init();
    return cb_raw_as_value((uintptr_t)cb_raw_static_block.bytes + 4u * (unsigned)index);
}
/* ^?x and ^!x: getvar() maps a low address into the static block. */
static int64_t cb_raw_canonical(int64_t address, int binary) {
    uint64_t a = cb_raw_pointer(address);
    if (a < 0x10000u) {
        if (!binary && a >= CB_RAW_STATIC_SIZE) cb_raw_error(8, "Address out of range");
        return cb_raw_as_value((uintptr_t)cb_raw_static_block.bytes + (uintptr_t)a);
    }
    return address;
}

/* ---- DIM blocks ---- */
/* DIM v n: n+1 zero bytes at pfree, 'DIM space' (error 11) when they would
 * reach the stack; 'Bad DIM statement' for n < -1. */
static int64_t cb_raw_dim(cb_value size) {
    int32_t n = (int32_t)(uint32_t)((uint64_t)cb_raw_integer(size) + 1u);
    uintptr_t address;
    if (n < 0) cb_raw_error(10, "Bad DIM statement");
    cb_raw_init();
    address = cb_raw_free;
    if (cb_raw_stack < address || (uintptr_t)n + CB_MEMORY_STACK_NEEDED > cb_raw_stack - address)
        cb_raw_error(11, "DIM space");
    cb_raw_commit(address, (size_t)n);
    cb_raw_free = address + (uintptr_t)n;
    if (n) {
        unsigned char *zero = calloc((size_t)n, 1);
        if (!zero) cb_fail("out of memory");
        cb_raw_store_bytes(address, zero, (size_t)n, NULL, 0);
        free(zero);
    }
    return cb_raw_as_value(address);
}
/* DIM v LOCAL n: (n + 1 + 7) & -8 bytes below the stack pointer, released
 * when the FN or PROC returns; 'No room' (fatal) when the heap is reached. */
static int64_t cb_raw_dim_local(cb_scope_record **scope, cb_value size, int in_routine) {
    int32_t n = (int32_t)(uint32_t)((uint64_t)cb_raw_integer(size) + 1u);
    uintptr_t address;
    if (n < 0) cb_raw_error(10, "Bad DIM statement");
    cb_raw_init();
    if (n > 0) {
        cb_raw_saved *saved;
        cb_scope_record *record;
        if (!in_routine) cb_fail("Not in a FN or PROC");
        n = (int32_t)(((uint32_t)n + 7u) & ~7u);
        if (cb_raw_stack < cb_raw_free || (uintptr_t)n > cb_raw_stack - cb_raw_free - CB_MEMORY_STACK_NEEDED)
            cb_raw_error(0, "No room");
        saved = cb_allocate(sizeof *saved);
        saved->what = 1; saved->stack = cb_raw_stack;
        record = cb_allocate(sizeof *record);
        record->array = 6; record->address = saved; record->next = *scope; *scope = record;
        cb_raw_stack -= (uintptr_t)n;
        cb_raw_commit(cb_raw_stack, (size_t)n);
        {
            unsigned char *zero = calloc((size_t)n, 1);
            if (!zero) cb_fail("out of memory");
            cb_raw_store_bytes(cb_raw_stack, zero, (size_t)n, NULL, 0);
            free(zero);
        }
    }
    address = cb_raw_stack;
    return cb_raw_as_value(address);
}
/* LOCAL ?a, !a, |a, ]a, $a, $$a: save the value, store zero or "", restore
 * on return. LOCAL $$ of the string accumulator saves it as a unit. */
static void cb_raw_local(cb_scope_record **scope, int64_t address, int type, int binary) {
    cb_raw_saved *saved = cb_allocate(sizeof *saved);
    cb_scope_record *record;
    uint64_t a = cb_raw_pointer(address);
    int accumulator = type == 130 && a >= cb_memory_base && a - cb_memory_base < CB_RAW_ACCSLEN;
    saved->what = 2; saved->type = type; saved->address = address; saved->stack = (uintptr_t)binary;
    if (accumulator) cb_raw_privileged = 1;
    saved->value = cb_raw_peek(address, type, binary);
    cb_raw_poke(address, type, binary, type >= 128 ? cb_string_value((const unsigned char *)"", 0) : cb_integer_value(0));
    cb_raw_privileged = 0;
    record = cb_allocate(sizeof *record);
    record->array = 6; record->address = saved; record->next = *scope; *scope = record;
}
static void cb_raw_restore_record(void *record) {
    cb_raw_saved *saved = record;
    if (saved->what == 1) cb_raw_stack = saved->stack;
    else {
        uint64_t a = cb_raw_pointer(saved->address);
        if (saved->type == 130 && a >= cb_memory_base && a - cb_memory_base < CB_RAW_ACCSLEN) cb_raw_privileged = 1;
        cb_raw_poke(saved->address, saved->type, (int)saved->stack, saved->value);
        cb_raw_privileged = 0;
    }
    free(saved);
}

/* ---- Pending raw images (see cb_raw_decode) ---- */
static void cb_raw_pending_refuse(void) {
    cb_raw_refuse("a string is used while its descriptor names memory outside the program's heap", 0);
}
static void cb_raw_pending_var(cb_var *variable, int assigning) {
    size_t index;
    cb_raw_image *image = cb_raw_owner(variable, &index);
    if (!image || image->valid[index] != 2) return;
    if (!assigning) {
#ifndef CB_REAL_BINARY64
        if (image->kind == 0) cb_raw_refuse(CB_RAW_X87_REASON, (uint64_t)(image->address + index * image->stride));
#endif
        cb_raw_pending_refuse();
    }
    image->valid[index] = 0; cb_raw_pending--;
}
static void cb_raw_pending_array(const cb_array *array) {
    cb_raw_image *image = array->items ? cb_raw_find_items(array->items) : NULL;
    size_t i;
    /* String reductions consume descriptors directly. Numeric operations
     * fetch individual cells via cb_get, so neighbours and raw element
     * addresses stay available while a numeric image is incomplete. */
    if (!image || image->kind != 2) return;
    for (i = 0; i < image->count; i++) if (image->valid[i] == 2) cb_raw_pending_refuse();
}

#ifdef CB_HAS_STRUCTS${structureLayoutSize}
${structureMemberOffset}
/* DIM(s{}): the format's length; an undimensioned structure is error 56. */
static size_t cb_struct_dim_size(const cb_struct *s) {
    if (!s) cb_raw_error(56, "Bad use of structure");
    return cb_struct_layout_size(s);
}
static void cb_struct_string_refuse(void) {
    cb_raw_refuse("a structure string member's descriptor names this program's heap; its bytes cannot be copied", 0);
}
static void cb_struct_encode(cb_struct *s, unsigned char *out) {
    size_t i, j;
    cb_view_whole(s);
    for (i = 0; i < s->count; i++) {
        cb_struct_field *f = &s->fields[i];
        unsigned char *p = out + cb_struct_member_offset(s, i);
        if (f->kind == 0) {
            if (f->scalar.kind == 2) cb_struct_string_refuse();
            cb_raw_encode_number(p, f->scalar.kind, cb_raw_current(&f->scalar));
        } else if (f->kind == 1) {
            size_t width = cb_raw_kind_width(f->array.kind);
            if (f->array.kind == 2) cb_struct_string_refuse();
            for (j = 0; j < f->array.count; j++) cb_raw_encode_number(p + j * width, f->array.kind, cb_raw_current(&f->array.items[j]));
        } else cb_struct_encode(f->sub, p);
    }
}
static void cb_struct_decode(cb_struct *s, const unsigned char *in) {
    size_t i, j;
    cb_view_whole(s);
    for (i = 0; i < s->count; i++) {
        cb_struct_field *f = &s->fields[i];
        const unsigned char *p = in + cb_struct_member_offset(s, i);
        if (f->kind == 0) {
            if (f->scalar.kind == 2) cb_struct_string_refuse();
            cb_raw_set_var(&f->scalar, cb_raw_decode_number(p, f->scalar.kind));
        } else if (f->kind == 1) {
            size_t width = cb_raw_kind_width(f->array.kind);
            if (f->array.kind == 2) cb_struct_string_refuse();
            for (j = 0; j < f->array.count; j++) cb_raw_set_var(&f->array.items[j], cb_raw_decode_number(p + j * width, f->array.kind));
        } else cb_struct_decode(f->sub, p);
    }
    cb_view_flush();
}

${structureViewSetup()}
static void cb_view_string_place(int64_t address) {
    cb_raw_place place = cb_raw_resolve((uint64_t)address, 8, 1, 0);
    if (place.area == CB_RAW_REMOTE)
        cb_raw_refuse("a string member of a structure in renderer memory would name the renderer's heap", (uint64_t)address);
}
static cb_value cb_view_load(int64_t address, int kind) {
    unsigned char bytes[10];
    if (kind == 2) {
        uint32_t offset; int32_t length;
        unsigned char *text;
        cb_value value;
        cb_view_string_place(address);
        cb_raw_read((uint64_t)address, bytes, 8, 1);
        memcpy(&offset, bytes, 4); memcpy(&length, bytes + 4, 4);
        if (length < 0 || (uint32_t)length > CB_RAW_STRING_MAX)
            cb_raw_refuse("a string descriptor's length is outside 0 to &FFFFFF", (uint64_t)address);
        if (!length) return cb_string_value((const unsigned char *)"", 0);
        text = cb_allocate((size_t)length);
        cb_raw_read((uint64_t)(cb_raw_zero + offset), text, (size_t)length, 1);
        value = cb_string_value(text, (size_t)length);
        free(text);
        return value;
    }
    cb_raw_read((uint64_t)address, bytes, cb_raw_kind_width(kind), 1);
    return cb_raw_decode_number(bytes, kind);
}
static void cb_view_store(int64_t address, int kind, cb_value value) {
    unsigned char bytes[10];
    if (kind == 2) {
        cb_string *text = value.text;
        uintptr_t chars;
        if (text->length > CB_RAW_STRING_MAX) cb_raw_error(19, "String too long");
        cb_view_string_place(address);
        cb_raw_read((uint64_t)address, bytes, 8, 1);
        chars = cb_raw_allocs(bytes, (uint32_t)text->length);
        if (text->length) cb_raw_write((uint64_t)chars, text->data, text->length, 1);
        cb_raw_write((uint64_t)address, bytes, 8, 1);
        return;
    }
    memset(bytes, 0, sizeof bytes);
    cb_raw_encode_number(bytes, kind, value);
    cb_raw_write((uint64_t)address, bytes, cb_raw_kind_width(kind), 1);
}
${structureViewAccess}
/* s{} as a value and PTR(s{}): the data pointer (bbeval.c, TPTRR STYPE).
 * A structure that has no address yet gets its bytes in BASIC's heap, as
 * DIM would have put them there. */
static int64_t cb_struct_data(cb_struct *s) {
    if (!s) cb_raw_error(56, "Bad use of structure");
    if (!s->bound) {
        size_t n = cb_struct_layout_size(s);
        uintptr_t address = cb_raw_heap(n ? n : 1, 0);
        memset(cb_raw_host(address), 0, n ? n : 1);
        cb_view_bind(s, cb_raw_as_value(address));
        cb_view_store_all(s);
    }
    return s->data;
}
${structureSubOffset}
/* ^s.m (bbeval.c '^' on getput()): the member's address in the structure's
 * data, which the structure gets here if it has none yet. */
static int64_t cb_struct_member_address(cb_struct *s, const char *name) {
    size_t index = (size_t)(cb_struct_find(s, name, 0) - s->fields);
    (void)cb_struct_data(s);
    return cb_view_address(s, cb_struct_member_offset(s, index));
}
/* PTR(s{}) = address (bbexec.c TPTRL STYPE): the same format, new data. */
static void cb_struct_repoint(cb_struct_var *slot, cb_value value) {
    int64_t data = cb_raw_integer(value);
    cb_struct **at = cb_struct_resolve(slot, 0), *view;
    if (!*at) cb_raw_refuse("PTR() = names a structure that has no format yet", (uint64_t)data);
    view = cb_struct_clone_zero(*at);
    cb_view_bind(view, data);
    cb_struct_bind(slot, view);
    cb_struct_release(view);
}
#endif
#ifdef CB_HAS_REMOTE_MEMORY
/* @vdu%: the renderer's vduvar address, reported when the window opened. */
static int64_t cb_vdu_pointer(void) { cb_raw_init(); return cb_remote_vdu; }
#ifdef CB_HAS_SYS
/* A block of n bytes in the renderer, from its SDL_malloc, which the
 * provider then admits as renderer memory; SDL_free releases it. */
static int64_t cb_sys_block(size_t n, const char *what) {
    static int64_t allocate;
    cb_value size = cb_integer_value((int64_t)(n ? n : 1));
    int64_t block;
    cb_raw_init();
    if (!allocate) allocate = cb_sys_resolve("SDL_malloc", 10);
    if (!allocate) cb_raw_refuse(what, 0);
    block = cb_sys_call(allocate, &size, 1);
    if (!block) cb_raw_refuse(what, (uint64_t)n);
    return block;
}
static void cb_sys_block_free(int64_t block) {
    static int64_t release;
    cb_value pointer = cb_integer_value(block);
    if (!release) release = cb_sys_resolve("SDL_free", 8);
    if (release) (void)cb_sys_call(release, &pointer, 1);
}
/* A fixed-width pointer parameter (see sys-call.mjs). NULL and renderer
 * addresses pass unchanged; the provider checks the region. An address in
 * this program's own memory (^W%, ^rc.w%, a DIM block) names bytes the
 * renderer cannot reach, so they are copied into a renderer block, whose
 * address the function receives; *local keeps the original address (0 when
 * nothing was copied). An address below &10000 would be dereferenced as it
 * is by the reference's callee and is refused. */
static int64_t cb_sys_pointer_in(cb_value *value, size_t n, int64_t *local) {
    unsigned char bytes[${maxSysPointerBytes}];
    cb_raw_place place;
    int64_t address, block;
    *local = 0;
    if (value->string || !value->integer) return 0;
    address = value->whole;
    if (!address) return 0;
    if ((uint64_t)address < UINT64_C(0x10000))
        cb_sys_refuse("a SYS pointer argument below &10000 is not an address the function can use");
    place = cb_raw_resolve(cb_raw_pointer(address), n, 1, 1);
    if (place.area == CB_RAW_REMOTE) return 0;
    cb_raw_read((uint64_t)address, bytes, n, 1);
    block = cb_sys_block(n, "SDL_malloc could not allocate renderer memory for a SYS pointer argument");
    cb_remote_write((uint64_t)block, bytes, n);
    *local = address;
    *value = cb_integer_value(block);
    return block;
}
/* After the call: a written parameter's bytes come back into this
 * program's memory (raw writes update the variables they encode). */
static void cb_sys_pointer_out(int64_t local, int64_t block, size_t n, int written) {
    unsigned char bytes[${maxSysPointerBytes}];
    if (!block) return;
    if (written) {
        cb_remote_read((uint64_t)block, bytes, n);
        cb_raw_write((uint64_t)local, bytes, n, 1);
    }
    cb_sys_block_free(block);
}
/* Two copied arguments over the same bytes would each get their own block,
 * so the callee could not see its own writes through the other one. */
static void cb_sys_pointer_disjoint(int64_t a, size_t an, int64_t b, size_t bn) {
    if (a && b && (uint64_t)a < (uint64_t)b + bn && (uint64_t)b < (uint64_t)a + an)
        cb_sys_refuse("two SYS pointer arguments name overlapping bytes of this program's memory");
}
#ifdef CB_HAS_STRUCTS
static void cb_sys_pointer_struct_disjoint(int64_t a, size_t an, cb_struct *s) {
    if (a && s && s->bound) cb_sys_pointer_disjoint(a, an, s->data, cb_struct_layout_size(s));
}
/* SYS with a structure argument: BBCSDL passes the structure's data
 * address. The callee runs in the renderer, so the bytes go to a block that
 * SDL_malloc allocates there (the provider admits it as renderer memory),
 * the call receives that block's address, and the bytes come back into the
 * structure afterwards; SDL_free releases the block. */
static int64_t cb_sys_struct_in(cb_struct *s, size_t *length) {
    unsigned char *bytes;
    int64_t block;
    size_t n;
    if (!s) cb_raw_error(56, "Bad use of structure");
    n = cb_struct_layout_size(s);
    bytes = cb_allocate(n ? n : 1);
    cb_struct_encode(s, bytes);
    block = cb_sys_block(n, "SDL_malloc could not allocate renderer memory for a structure argument");
    if (n) cb_remote_write((uint64_t)block, bytes, n);
    free(bytes);
    *length = n;
    return block;
}
static void cb_sys_struct_out(cb_struct *s, int64_t block, size_t n) {
    if (n) {
        unsigned char *bytes = cb_allocate(n);
        cb_remote_read((uint64_t)block, bytes, n);
        cb_struct_decode(s, bytes);
        free(bytes);
    }
    cb_sys_block_free(block);
}
#endif
#endif
#endif

/* ---- Native-call provider interface (see the validation README) ---- */
/* Make [address, address + length) current for a native callee and return
 * its host pointer. Call cb_raw_native_end afterwards with written != 0 if
 * the callee may have written, so images and strings see the new bytes. */
static void *cb_raw_native_begin(int64_t address, size_t length, int writable) {
    cb_raw_place place;
    if (!length) length = 1;
    place = cb_raw_resolve(cb_raw_pointer(address), length, 0, writable);
    if (place.area == CB_RAW_REMOTE) cb_raw_refuse("renderer memory has no address in this process", (uint64_t)place.canonical);
    if (place.area == CB_RAW_STATIC) { cb_raw_static_init(); cb_raw_static_check((size_t)(place.canonical - (uintptr_t)cb_raw_static_block.bytes), length, writable, place.host); }
    if (place.area != CB_RAW_FOREIGN) cb_raw_prepare(place.canonical, length, writable, NULL, 0);
    return place.host;
}
static void cb_raw_native_end(int64_t address, size_t length, int written) {
    cb_raw_place place;
    if (!written || !length) return;
    place = cb_raw_resolve(cb_raw_pointer(address), length, 0, 1);
    if (place.area != CB_RAW_FOREIGN && place.area != CB_RAW_REMOTE) cb_raw_after_write(place.canonical, length, NULL, 0);
}
/* Admit memory a native callee returned (for example SDL_GetClipboardText)
 * until it is released; overlapping registrations are refused. */
static void cb_raw_foreign_register(const void *pointer, size_t length, int writable) {
    uintptr_t a = (uintptr_t)pointer;
    size_t i;
    cb_raw_init();
    if (!pointer || !length) return;
    if ((a < cb_raw_limit && a + length > cb_memory_base) || a < 0x10000u)
        cb_raw_refuse("native memory overlaps the reserved range or low addresses", (uint64_t)a);
    for (i = 0; i < cb_raw_foreign_count; i++)
        if (a < cb_raw_foreigns[i].address + cb_raw_foreigns[i].length && cb_raw_foreigns[i].address < a + length)
            cb_raw_refuse("native memory registered twice", (uint64_t)a);
    cb_raw_foreigns = cb_raw_grow(cb_raw_foreigns, &cb_raw_foreign_capacity, cb_raw_foreign_count + 1, sizeof *cb_raw_foreigns);
    cb_raw_foreigns[cb_raw_foreign_count].address = a;
    cb_raw_foreigns[cb_raw_foreign_count].length = length;
    cb_raw_foreigns[cb_raw_foreign_count].writable = writable;
    cb_raw_foreign_count++;
}
static void cb_raw_foreign_release(const void *pointer) {
    size_t i = cb_raw_foreign_find((uintptr_t)pointer);
    if (i == SIZE_MAX || cb_raw_foreigns[i].address != (uintptr_t)pointer) return;
    cb_raw_foreigns[i] = cb_raw_foreigns[--cb_raw_foreign_count];
}
/* Encode every exposed element (before a callee with unknown extent) and
 * decode every one afterwards. */
static void cb_raw_sync_out(void) {
    size_t at, i;
    for (at = 0; at < cb_raw_image_count; at++)
        for (i = 0; i < cb_raw_images[at]->count; i++) cb_raw_refresh(cb_raw_images[at], i);
}
static void cb_raw_sync_in(void) {
    size_t at, i;
    for (at = 0; at < cb_raw_image_count; at++)
        for (i = 0; i < cb_raw_images[at]->count; i++) if (cb_raw_images[at]->valid[i]) cb_raw_decode(cb_raw_images[at], i);
}

`;

/* Host strings as reference memory (P20-C5): PTR(@dir$) and ^@dir$. Placed
 * after the host value runtime, whose cb_host_string gives each initial
 * value. Until the program first takes such an address (or touches the
 * slots), the values are read as before; from then on every read of the
 * five strings goes through its descriptor, as the reference's does. */
export const systemStringRuntime = String.raw`
#ifdef CB_HAS_SYSSTR
/* Index selector-1: @lib$ @dir$ @usr$ @tmp$ @cmd$. The descriptors are
 * {uint32 offset from zero, int32 length}, as STR in BBC.h. */
static struct { uint32_t offset; int32_t length; } cb_sysstr_desc[5];
static const uint32_t cb_sysstr_below_page[5] = {0x400u, 0x500u, 0x300u, 0x200u, 0x100u};
static int cb_sysstr_starting;
static uintptr_t cb_sysstr_slot(int index) { return cb_raw_page - cb_sysstr_below_page[index]; }
static void cb_sysstr_init(void) {
    int i;
    if (cb_sysstr_ready || cb_sysstr_starting) return;
    cb_sysstr_starting = 1;
    cb_raw_init();
    for (i = 0; i < 5; i++) {
        cb_value value = cb_host_string(i + 1);
        cb_string *text = cb_text(value);
        unsigned char *slot = cb_raw_host(cb_sysstr_slot(i));
        /* The reference's slots hold 255 bytes and a NUL; @cmd$ beyond that
         * moves PAGE, a layout compiled programs do not have. */
        if (text->length > 255) cb_raw_refuse("a host string longer than 255 bytes does not fit its reference slot below PAGE", (uint64_t)cb_sysstr_slot(i));
        cb_raw_commit(cb_sysstr_slot(i), 256);
        if (text->length) memcpy(slot, text->data, text->length);
        slot[text->length] = 0;
        cb_sysstr_desc[i].offset = (uint32_t)(cb_sysstr_slot(i) - cb_raw_zero);
        cb_sysstr_desc[i].length = (int32_t)text->length;
        cb_release(value);
        cb_raw_foreign_register(&cb_sysstr_desc[i], sizeof cb_sysstr_desc[i], 1);
    }
    cb_sysstr_ready = 1;
    cb_sysstr_starting = 0;
}
/* bbeval.c loads(): the length bytes at zero + offset. */
static cb_value cb_sysstr_value(int32_t selector) {
    uint32_t offset = cb_sysstr_desc[selector - 1].offset;
    int32_t length = cb_sysstr_desc[selector - 1].length;
    unsigned char *bytes;
    cb_value value;
    if (length < 0 || length > 65535)
        cb_raw_refuse("a host string descriptor holds a length outside 0 to 65535", (uint64_t)(uintptr_t)&cb_sysstr_desc[selector - 1]);
    bytes = cb_allocate(length ? (size_t)length : 1);
    if (length) cb_raw_read((uint64_t)(cb_raw_zero + offset), bytes, (size_t)length, 1);
    value = cb_string_value(bytes, (size_t)length);
    free(bytes);
    return value;
}
/* PTR(@dir$): zero + the descriptor's offset (TPTRR). */
static int64_t cb_sysstr_ptr(int32_t selector) {
    cb_sysstr_init();
    return cb_raw_as_value(cb_raw_zero + cb_sysstr_desc[selector - 1].offset);
}
/* ^@dir$: the descriptor itself, in this program's data like the
 * reference's diradr/dirlen. Its address is host-assigned. */
static int64_t cb_sysstr_address(int32_t selector) {
    cb_sysstr_init();
    return cb_raw_as_value((uintptr_t)&cb_sysstr_desc[selector - 1]);
}
#endif
`;

// ---- Parser helpers (called from Parser in index.mjs) ----

// getvar() types: ? 1, ! 4, | 5 (*FLOAT 40 is the only compiled setting),
// ] 40, $ 128, $$ 130.
const unaryTypes = {'?': 1, '!': 4, '|': 5, ']': 40};
export const rawUnaryOperators = new Set(['?', '!', '|', ']', '$']);
const adjacent = (left, right) => left && right && left.line === right.line &&
    right.column === left.column + String(left.value).length;

/** Admit raw memory under hosted memory profile 1, or refuse with the route's reason. */
export function admitRawMemory(parser, t, feature) {
    if (parser.memoryRefusal !== null)
        parser.error(parser.memoryRefusal.replace(/^PAGE and HIMEM need/, `${feature} needs`), t, 'unsupported-memory-profile');
    parser.memoryToken ??= t;
    parser.rawMemoryToken ??= t;
}

/** Unary ?a !a |a ]a $a $$a; the operand is one item, as itemi() reads it. */
export function parseRawUnary(parser) {
    const t = parser.tokens[parser.i++];
    let type = unaryTypes[t.value] ?? 128;
    if (t.value === '$' && parser.is('$') && adjacent(t, parser.token)) {
        parser.i++;
        type = 130;
    }
    admitRawMemory(parser, t, 'indirection');
    return {kind: 'raw-peek', type, address: parser.primary(), base: null, offset: null, t};
}

/** Infix a?b and a!b directly after a numeric variable (getvar() reads the
 * operator character with no space skipping). */
export function parseRawInfix(parser, variable) {
    const previous = parser.tokens[parser.i - 1];
    if (!(parser.is('?') || parser.is('!')) || !adjacent(previous, parser.token)) return variable;
    if (variable.kind !== 'variable' || variable.name.endsWith('$') || variable.indices?.length === 0) return variable;
    const t = parser.tokens[parser.i++];
    admitRawMemory(parser, t, 'indirection');
    return {kind: 'raw-peek', type: t.value === '?' ? 1 : 4, address: null, base: variable, offset: parser.primary(), t};
}

/** ^x: address-of (bbeval.c, getput()). */
export function parseAddressOf(parser) {
    const t = parser.tokens[parser.i++];
    const target = parser.token;
    if (parser.wasmTarget && !parser.guest && target.kind === 'name' && /^(?:PROC|FN)/.test(target.value)) {
        admitRoutine(parser, t, 'address-of ^');
        return parseRoutineAddress(parser, t);
    }
    admitRawMemory(parser, t, 'address-of ^');
    if (target.kind === 'operator' && rawUnaryOperators.has(target.value))
        return {kind: 'raw-address', target: parseRawUnary(parser), t};
    if (target.kind === 'name' && /^(?:PROC|FN)/.test(target.value)) return parseRoutineAddress(parser, t);
    if (target.kind === 'sysvar' && Object.hasOwn(SYSTEM_STRING_SELECTORS, target.value))
        return {kind: 'raw-address', target: systemStringTarget(parser), t};
    if (target.kind === 'sysvar')
        parser.error(`^ of system variable ${target.value} needs its own host layout`, target, 'unsupported-system-variable');
    if (target.kind !== 'name') parser.error('^ requires a variable', target, 'syntax');
    const next = parser.tokens[parser.i + 1];
    if (next?.kind === 'operator' && next.value === '.' && adjacent(target, next)) {
        // ^s.m%: the member's address in the structure's data (getput()).
        parser.i++;
        const member = parser.parseStructAccess(target);
        if (member.kind !== 'struct-member' || member.indices !== null || member.baseIndices || member.path.length)
            parser.error('^ of a nested structure member, an array member or a structure-array element is outside the compiled subset',
                target, 'unsupported-raw-memory');
        parser.hasStructViews = true;
        return {kind: 'struct-member-address', ref: {kind: 'struct-ref', base: member.base, baseIndices: null, path: [], t: target},
            field: member.field, t};
    }
    const variable = parseRawTarget(parser, '^');
    return {kind: 'raw-address', target: parseRawInfix(parser, variable), t};
}

// The host strings @lib$ @dir$ @usr$ @tmp$ @cmd$ (selectors as operation
// 41's). In the reference each is a string variable whose descriptor
// {offset, length} sits in the interpreter's data segment and whose bytes
// are a 256-byte slot below PAGE (bbcsdl.c/bbccon.c: szLoadDir = PAGE-&500,
// szLibrary -&400, szUserDir -&300, szTempDir -&200, szCmdLine -&100).
// PTR(@dir$) and ^@dir$ give the program those addresses (P20-C5, the
// TouchIDE @dir$ hand-over before CHAIN); the runtime models them in
// cb_sysstr_* below.
const SYSTEM_STRING_SELECTORS = Object.freeze({'@lib$': 1, '@dir$': 2, '@usr$': 3, '@tmp$': 4, '@cmd$': 5});
function systemStringTarget(parser) {
    const t = parser.tokens[parser.i++];
    parser.hasSystemStrings = true;
    parser.hasHostValues = true;
    parser.hasOSCommands = true;
    if (t.value === '@usr$') parser.readsUserDirectory = true;
    return {kind: 'host-value', name: t.value, selector: SYSTEM_STRING_SELECTORS[t.value], endLine: t.line, t};
}

function parseRawTarget(parser, what) {
    const t = parser.token;
    parser.i++;
    if (parser.is('{') || parser.is('.'))
        parser.error(`${what} of a structure needs raw-backed structures, which compiled programs do not have yet`, t, 'unsupported-raw-memory');
    let indices = null, indexStartLine;
    if (parser.take('(')) {
        indexStartLine = parser.token.line;
        indices = parser.is(')') ? [] : null;
        if (indices) parser.i++;
        else indices = parser.list(')', () => parser.expression());
    }
    return {kind: 'variable', name: t.value, indices, indexStartLine, t};
}

/** PTR(a$), PTR(a$(i)) and PTR(a()) (bbeval.c TPTRR). */
export function parsePtr(parser) {
    const t = parser.tokens[parser.i++];
    admitRawMemory(parser, t, 'PTR()');
    parser.expect('(');
    const target = parser.token;
    if (target.kind === 'name' && /^(?:PROC|FN)/.test(target.value)) {
        // TPTRR on a PROC/FN list entry (type 36): the DEF pointer, an
        // address in the tokenised program text. Compiled programs have no
        // program text, so the value is refused where it is evaluated
        // (TouchIDE 919 copies PROCinit's tokenised records into a new file).
        parser.i++;
        parser.expect(')');
        return {kind: 'refused-value', reason: `PTR(${target.value}) is the address of ${target.value}'s tokenised program text, which compiled programs do not have`, t: target};
    }
    if (target.kind === 'sysvar' && Object.hasOwn(SYSTEM_STRING_SELECTORS, target.value)) {
        const system = systemStringTarget(parser);
        parser.expect(')');
        return {kind: 'raw-ptr', target: system, t};
    }
    if (target.kind === 'sysvar')
        parser.error(`PTR of system variable ${target.value} needs its own host layout`, target, 'unsupported-system-variable');
    if (target.kind !== 'name') parser.error('PTR() requires a variable', target, 'syntax');
    if (parser.tokens[parser.i + 1]?.kind === 'operator' && parser.tokens[parser.i + 1].value === '{') {
        // PTR(s{}): the structure's data pointer (TPTRR, STYPE).
        parser.i++;
        const ref = parser.parseStructAccess(target);
        if (ref.kind !== 'struct-ref' || ref.baseIndices || ref.path.length)
            parser.error('PTR() of a structure member or structure-array element is outside the compiled subset', target, 'unsupported-raw-memory');
        parser.expect(')');
        parser.hasStructViews = true;
        return {kind: 'struct-value', ref, t};
    }
    const variable = parseRawTarget(parser, 'PTR()');
    parser.expect(')');
    return {kind: 'raw-ptr', target: variable, t};
}

/** PTR(a()) = p (bbexec.c TPTRL): re-points a whole array. The PTR and its
 * '(' are already consumed. */
export function parseArrayRepoint(parser, t) {
    const target = parseRawTarget(parser, 'PTR()');
    if (target.indices?.length !== 0)
        parser.error('PTR() = re-points a whole array or structure; scalars, strings and elements are outside the compiled subset',
            target.t, 'unsupported-raw-memory');
    parser.expect(')');
    parser.expect('=');
    parser.hasArrayRepoint = true;
    return {kind: 'array-repoint', target, value: parser.expression(), t};
}

/** A statement storing through an indirection target. */
export function parseRawStore(parser, target, t) {
    let op;
    if (['=', '+=', '-=', '*=', '/=', '^='].includes(parser.token.value) && parser.token.kind === 'operator')
        op = parser.tokens[parser.i++].value;
    else if (['AND', 'DIV', 'EOR', 'MOD', 'OR'].includes(parser.token.value) && parser.tokens[parser.i + 1]?.value === '=') {
        op = parser.token.value + '=';
        parser.i += 2;
    } else parser.error('expected an assignment operator', parser.token, 'syntax');
    if (target.type >= 128 && op !== '=' && op !== '+=')
        parser.error('only = and += are valid for string assignment', t, 'type');
    return {kind: 'raw-store', target, op, value: parser.expression(), t};
}

/** DIM v n and DIM v LOCAL n after a scalar variable. */
export function parseRawDim(parser, variable) {
    admitRawMemory(parser, variable.t, 'DIM of a memory block');
    if (variable.kind !== 'variable' || variable.indices !== null)
        parser.error('DIM of a memory block into an array element is outside the compiled subset', variable.t, 'unsupported-raw-memory');
    const local = !!parser.take('LOCAL');
    if (local && !parser.context)
        parser.error('DIM LOCAL outside a FN or PROC depends on the interpreter\'s GOSUB stack', variable.t, 'unsupported-raw-memory');
    return {kind: 'raw-dim', variable, local, size: parser.expression(), t: variable.t};
}

// ---- Generator helpers (called from Generator in index.mjs) ----

const staticIndex = name => name === '@%' ? 0 : /^[A-Z]%$/.test(name) ? name.charCodeAt(0) - 64 : -1;

function rawAddress(gen, node) {
    const address = gen.fresh('address');
    if (node.base) {
        const base = gen.expression(node.base), b = gen.fresh('base');
        gen.emit(`int64_t ${b} = cb_raw_integer(${base});`);
        const offset = gen.expression(node.offset);
        gen.emit(`int64_t ${address} = cb_raw_offset(cb_integer_value(${b}), ${offset});`);
    } else {
        const value = gen.expression(node.address);
        gen.emit(`int64_t ${address} = cb_raw_integer(${value});`);
    }
    return address;
}

function elementPointer(gen, variable) {
    const out = {};
    const element = gen.pointer(variable, {readArray: true, arrayOut: out});
    return {element, array: out.array};
}

export function rawExpression(gen, e) {
    if (e.kind === 'raw-peek') {
        const address = rawAddress(gen, e);
        return gen.temp(`cb_raw_peek(${address}, ${e.type}, ${e.base ? 1 : 0})`);
    }
    if (e.target?.kind === 'host-value')
        return gen.temp(`cb_integer_value(cb_sysstr_${e.kind === 'raw-ptr' ? 'ptr' : 'address'}(${e.target.selector}))`);
    if (e.kind === 'raw-address') {
        const target = e.target;
        if (target.kind === 'raw-peek')
            return gen.temp(`cb_integer_value(cb_raw_canonical(${rawAddress(gen, target)}, ${target.base ? 1 : 0}))`);
        if (target.indices === null) {
            const index = staticIndex(target.name);
            if (index >= 0) {
                gen.name(target);
                return gen.temp(`cb_integer_value(cb_raw_static_address(${index}))`);
            }
            return gen.temp(`cb_integer_value(cb_raw_address_of(&${gen.name(target)}))`);
        }
        if (!target.indices.length)
        {
            // A write through the slot re-points the array (needs shared storage).
            gen.parser.hasArrayRepoint = true;
            return gen.temp(`cb_integer_value(cb_raw_address_of_array(&${gen.name({...target, indices: [{}]})}, ${kindOf(target.name)}))`);
        }
        const {element, array} = elementPointer(gen, target);
        return gen.temp(`cb_integer_value(cb_raw_address_of_element(&${array}, ${element}))`);
    }
    // PTR()
    const target = e.target;
    if (target.indices?.length === 0) {
        const name = gen.name({...target, indices: [{}]});
        return gen.temp(`cb_integer_value(cb_raw_ptr_array(&${name}))`);
    }
    if (!target.name.endsWith('$')) {
        // A numeric variable is a 'Type mismatch' (error 6) at run time.
        if (target.indices === null) gen.name(target);
        else elementPointer(gen, target);
        gen.emit('cb_raw_error(6, "Type mismatch");');
        return gen.temp('cb_integer_value(0)');
    }
    if (target.indices === null) return gen.temp(`cb_integer_value(cb_raw_ptr_string(&${gen.name(target)}))`);
    const {element, array} = elementPointer(gen, target);
    return gen.temp(`cb_integer_value(cb_raw_ptr_string_element(&${array}, ${element}))`);
}

const kindOf = name => name.endsWith('$') ? 2 : name.endsWith('%%') ? 4 : name.endsWith('%') ? 1 :
    name.endsWith('#') ? 3 : name.endsWith('&') ? 5 : 0;

export function rawArrayRepoint(gen, s) {
    const name = gen.name({...s.target, indices: [{}]});
    const runtime = gen.parser.wasmTarget ? 'cb_wasm' : 'cb_raw';
    gen.emit(`${runtime}_array_named(&${name});`);
    const value = gen.expression(s.value);
    gen.emit(`${runtime}_array_repoint(&${name}, ${kindOf(s.target.name)}, ${value});`);
}

/** INPUT# into an indirection (bbexec.c TINPUT): a string target ($, $$)
 * reads bytes up to CR, a numeric one a 5-byte record, then stores() or
 * storen() at the address getput() gave before the read. */
export function rawFileInput(gen, target, channel) {
    const address = rawAddress(gen, target), binary = target.base ? 1 : 0;
    const value = gen.temp(`cb_file_input_item(${channel}, ${target.type >= 128 ? 2 : 0})`);
    gen.emit(`cb_raw_poke(${address}, ${target.type}, ${binary}, ${value});`);
}

export function rawStore(gen, s) {
    const address = rawAddress(gen, s.target), binary = s.target.base ? 1 : 0;
    let value = gen.expression(s.value);
    if (s.op !== '=') {
        const old = gen.temp(`cb_raw_peek(${address}, ${s.target.type}, ${binary})`);
        value = gen.temp(`cb_binary(${JSON.stringify(s.op.slice(0, -1))}, ${old}, ${value})`);
    }
    gen.emit(`cb_raw_poke(${address}, ${s.target.type}, ${binary}, ${value});`);
}

export function rawDim(gen, v) {
    const kind = v.variable.name.endsWith('$') ? 2 : v.variable.name.endsWith('&') ? 5 : -1;
    const p = gen.pointer(v.variable, {createArray: true});
    gen.emit(`cb_ensure(${p});`);
    // bbexec.c DIM: a byte or string variable is 'Bad DIM statement' before
    // the size is evaluated.
    if (kind >= 0) gen.emit('cb_raw_error(10, "Bad DIM statement");');
    const size = gen.expression(v.size);
    const call = v.local
        ? `cb_raw_dim_local(&cb_scope, ${size}, ${gen.loops.length ? 0 : 1})`
        : `cb_raw_dim(${size})`;
    gen.emit(`cb_set(${p}, cb_integer_value(${call}));`);
}

export function rawLocal(gen, v) {
    const address = rawAddress(gen, v.target);
    gen.emit(`cb_raw_local(&cb_scope, ${address}, ${v.target.type}, ${v.target.base ? 1 : 0});`);
}

/** The static block's bindings: @% and whichever of A%..Z% the program names. */
export function rawStaticBindings(gen) {
    const cases = ['        case 0: return &cb_format_control;'];
    for (let i = 1; i <= 26; i++) {
        const c = gen.variables.get(String.fromCharCode(64 + i) + '%');
        if (c) cases.push(`        case ${i}: return &${c};`);
    }
    return ['static cb_var *cb_raw_static_binding(int index) {', '    switch (index) {', ...cases,
        '        default: return NULL;', '    }', '}'].join('\n');
}

/** CHAIN keeps @% and A%..Z% (stavar). Named ones are compiled variables;
 * with raw memory an unnamed one is its bytes in the static block. */
export function chainStatics(gen) {
    const cases = ['        case 0: return cb_as_int32(cb_format_control.value);'];
    for (let i = 1; i <= 26; i++) {
        const c = gen.variables.get(String.fromCharCode(64 + i) + '%');
        if (c) cases.push(`        case ${i}: return ${c}.defined ? cb_as_int32(${c}.value) : 0;`);
    }
    return ['static int32_t cb_chain_static(int index) {', '    switch (index) {', ...cases, '    default:',
        '#ifdef CB_HAS_RAW_MEMORY',
        '        { int32_t v; memcpy(&v, cb_raw_static_block.bytes + 4 * index, 4); return v; }',
        '#else', '        return 0;', '#endif', '    }', '}'].join('\n');
}
