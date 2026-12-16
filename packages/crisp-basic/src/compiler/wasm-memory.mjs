// SPDX-License-Identifier: BSD-3-Clause
// The compiled WASM memory profile uses logical BASIC addresses for
// static words, @dir$ storage and the guarded EVAL snapshot.
import {GRAPHICS_OPERATIONS} from '../graphics-protocol.mjs';

export const wasmPaletteRuntime = String.raw`
/* The mailbox takes a palette offset, never a renderer pointer. */
static int32_t cb_web_palette_offset(cb_value offset) {
    int64_t bytes;
    if (offset.string) {
        cb_release(offset);
        cb_basic_error(6, cb_string_value((const unsigned char *)"Type mismatch", 13));
    }
    bytes = cb_as_int64(offset);
    if (bytes < 0 || bytes > 1020 || bytes % 4)
        cb_basic_error(8, cb_string_value((const unsigned char *)"Address out of range", 20));
    return (int32_t)bytes;
}
static cb_value cb_web_palette_get(int32_t offset) {
    int32_t result[1] = {0};
    cb_platform_graphics_request(${GRAPHICS_OPERATIONS.PALETTE_WORD_GET}, &offset, 1, result, 1);
    return cb_integer_value(result[0]);
}
static void cb_web_palette_set(int32_t offset, cb_value value) {
    cb_var word = {1, 0, {0}};
    int32_t args[2];
    cb_set(&word, value);
    args[0] = offset;
    args[1] = (int32_t)word.value.whole;
    cb_platform_graphics_request(${GRAPHICS_OPERATIONS.PALETTE_WORD_SET}, args, 2, NULL, 0);
}
`;

/* Whole-array handles sit above routine handles and below tokenized text.
 * The registration borrows storage from live BASIC bindings. */
export const wasmArrayBindingRuntime = String.raw`
#define CB_WASM_ARRAY_BASE INT64_C(0x03800000)
#define CB_WASM_ARRAY_LIMIT INT64_C(0x04000000)
typedef struct cb_wasm_array_binding {
    struct cb_wasm_array_binding *next;
    int64_t address;
    cb_array array;
} cb_wasm_array_binding;
static cb_wasm_array_binding *cb_wasm_array_bindings;
static int64_t cb_wasm_array_next = CB_WASM_ARRAY_BASE;

static void cb_wasm_array_error(int code, const char *message) {
    cb_basic_error(code, cb_string_value((const unsigned char *)message, strlen(message)));
}
static void cb_wasm_array_named(const cb_array *array) {
    if (!array->dimensions && array->kind >= 0) cb_wasm_array_error(26, "No such variable");
}
static int64_t cb_wasm_array_pointer(const cb_array *array) {
    if (!array->dimensions) return array->kind == -1 ? 1 : 0;
    for (cb_wasm_array_binding *entry = cb_wasm_array_bindings; entry; entry = entry->next)
        if (entry->array.items == array->items) return entry->address;
    if (cb_wasm_array_next == CB_WASM_ARRAY_LIMIT) cb_wasm_array_error(0, "No room");
    cb_wasm_array_binding *entry = cb_allocate(sizeof *entry);
    entry->address = cb_wasm_array_next;
    cb_wasm_array_next += 4;
    entry->array = *array;
    entry->next = cb_wasm_array_bindings;
    cb_wasm_array_bindings = entry;
    return entry->address;
}
static int64_t cb_wasm_ptr_array(const cb_array *array) {
    cb_wasm_array_named(array);
    return cb_wasm_array_pointer(array);
}
static int64_t cb_wasm_array_argument_pointer(cb_array *array) {
    if (!array->dimensions && array->kind == -1) cb_wasm_array_error(14, "Bad use of array");
    if (!array->dimensions && array->kind >= 0) array->kind = -2;
    return cb_wasm_array_pointer(array);
}
static void cb_wasm_array_forget(cb_var *items) {
    cb_wasm_array_binding **link = &cb_wasm_array_bindings;
    while (*link && (*link)->array.items != items) link = &(*link)->next;
    if (*link) {
        cb_wasm_array_binding *entry = *link;
        *link = entry->next;
        free(entry);
    }
}
static void cb_wasm_array_repoint(cb_array *array, int kind, cb_value value) {
    if (value.string) {
        cb_release(value);
        cb_wasm_array_error(6, "Type mismatch");
    }
    if (!value.integer && !(value.number >= 0 && value.number < CB_WASM_ARRAY_LIMIT))
        cb_wasm_array_error(8, "Address out of range");
    const int64_t address = cb_as_int64(value);
    if (address == 0 || address == 1) {
        cb_array empty = {address ? -1 : -2, 0, 0, NULL, NULL};
        cb_bind_array(array, empty);
        return;
    }
    for (cb_wasm_array_binding *entry = cb_wasm_array_bindings; entry; entry = entry->next) {
        if (entry->address != address) continue;
        if (entry->array.kind != kind) cb_wasm_array_error(6, "Type mismatch");
        cb_bind_array(array, cb_copy_array(&entry->array));
        return;
    }
    cb_wasm_array_error(8, "Address out of range");
}
`;

export const wasmMemoryLayout = String.raw`
#define CB_WASM_PAGE INT64_C(0x31C00)
#define CB_WASM_STATIC_BASE INT64_C(0x10000)
#define CB_WASM_DIRECTORY_DESCRIPTOR INT64_C(0x10100)
#define CB_WASM_DIRECTORY_BYTES (CB_WASM_PAGE - INT64_C(0x500))
#define CB_WASM_ACCUMULATOR INT64_C(0x20000)
#define CB_WASM_LINE_BUFFER (CB_WASM_ACCUMULATOR + INT64_C(65536))
static int64_t cb_wasm_address(cb_value value) {
    if (value.string) {
        cb_release(value);
        cb_fail("type mismatch: address must be numeric");
    }
    return cb_as_int64(value);
}
`;

export const wasmAccumulatorLocalsRuntime = String.raw`
#ifdef CB_HAS_EVAL
typedef struct {
    size_t length;
    unsigned long serial, guard;
    int window;
    unsigned char bytes[];
} cb_wasm_saved_accumulator;

static void cb_wasm_restore_accumulator(void *saved) {
    cb_wasm_saved_accumulator *state = saved;
    if (state->length) memcpy(cb_eval_accs, state->bytes, state->length);
    cb_eval_snapshot = state->length;
    cb_eval_serial = state->serial;
    cb_eval_guard = state->guard;
    cb_eval_window = state->window;
    free(state);
}
#endif

static void cb_wasm_local_accumulator(cb_scope_record **scope, cb_value operand) {
    if (operand.string) {
        cb_release(operand);
        cb_basic_error(6, cb_string_value((const unsigned char *)"Type mismatch", 13));
    }
    if (cb_as_int64(operand) != CB_WASM_ACCUMULATOR)
        cb_basic_error(8, cb_string_value((const unsigned char *)"Address out of range", 20));
#ifdef CB_HAS_EVAL
    /* BBCSDL's LOCAL $$ saves through the first NUL. Only an intact,
     * readable EVAL snapshot is visible in the compiled memory profile. */
    const size_t length = memchr(cb_eval_accs, 0, cb_eval_snapshot) ? 0 : cb_eval_snapshot;
    cb_wasm_saved_accumulator *saved = cb_allocate(sizeof *saved + length);
    cb_scope_record *record = cb_allocate(sizeof *record);
    saved->length = length;
    saved->serial = cb_eval_serial;
    saved->guard = cb_eval_guard;
    saved->window = cb_eval_window;
    if (length) memcpy(saved->bytes, cb_eval_accs, length);
    record->array = 9;
    record->address = saved;
    record->next = *scope;
    *scope = record;
    cb_eval_accs[0] = 0;
    cb_eval_snapshot = 0;
    cb_eval_window = 0;
#else
    (void)scope;
#endif
}
`;

export const wasmMemoryProfileRuntime = String.raw`
/* Pinned BBCSDL WASM layout, bin/wasm/bbcsdl.h and include/version.h.
 * PAGE starts above the accumulator and working buffers. HIMEM tracks
 * the BASIC ceiling independently of the generated program's C heap. */
static int64_t cb_wasm_himem = CB_WASM_PAGE + INT64_C(0x2000000);
static int64_t cb_memory_page(void) { return CB_WASM_PAGE; }
static int64_t cb_memory_himem_value(void) { return cb_wasm_himem; }
#ifdef CB_HAS_LIBRARIES
static int64_t cb_library_current_himem(void) { return cb_memory_himem_value(); }
#endif
static void cb_memory_set_himem(int64_t request) {
    int64_t aligned = request & ~INT64_C(3);
    if (aligned < CB_WASM_PAGE + 512 || aligned > INT64_C(0x3000000))
        cb_basic_error(0, cb_string_value((const unsigned char *)"No room", 7));
    cb_wasm_himem = aligned;
#ifdef CB_HAS_LIBRARIES
    cb_library_himem((uint64_t)aligned);
#endif
}
`;

export const wasmDirectoryRuntime = String.raw`
/* The five host strings are read normally until code takes @dir$'s address.
 * The directory descriptor stores its data offset and length separately. */
static unsigned char cb_wasm_directory_bytes[256];
static int32_t cb_wasm_directory_length;
static void cb_wasm_directory_init(void) {
    cb_value value;
    const cb_string *text;
    if (cb_wasm_directory_ready) return;
    value = cb_host_string(2);
    text = cb_text(value);
    if (text->length >= sizeof cb_wasm_directory_bytes) {
        cb_release(value);
        cb_fail("string too long");
    }
    memcpy(cb_wasm_directory_bytes, text->data, text->length);
    cb_wasm_directory_length = (int32_t)text->length;
    cb_release(value);
    cb_wasm_directory_ready = 1;
}
static cb_value cb_wasm_directory_value(void) {
    return cb_string_value(cb_wasm_directory_bytes, (size_t)cb_wasm_directory_length);
}
static int64_t cb_wasm_directory_address(int data) {
    cb_wasm_directory_init();
    return data ? CB_WASM_DIRECTORY_BYTES : CB_WASM_DIRECTORY_DESCRIPTOR;
}
static size_t cb_wasm_directory_index(int64_t address) {
    if (address < CB_WASM_DIRECTORY_BYTES || address >= CB_WASM_DIRECTORY_BYTES + (int64_t)sizeof cb_wasm_directory_bytes)
        cb_fail("WASM string indirection requires an address in the @dir$ slot");
    cb_wasm_directory_init();
    return (size_t)(address - CB_WASM_DIRECTORY_BYTES);
}
static cb_value cb_wasm_string_peek(int64_t address) {
    if (address >= CB_WASM_ACCUMULATOR && address < CB_WASM_LINE_BUFFER) {
#ifdef CB_HAS_EVAL
        const size_t offset = (size_t)(address - CB_WASM_ACCUMULATOR);
        if (cb_eval_window && offset < cb_eval_snapshot) {
            const unsigned char *start = cb_eval_accs + offset;
            const unsigned char *end = memchr(start, 13, cb_eval_snapshot - offset);
            if (end) return cb_string_value(start, (size_t)(end - start));
        }
#endif
        cb_fail("the interpreter's string accumulator has no compiled contents");
    }
    const size_t index = cb_wasm_directory_index(address);
    const unsigned char *start = cb_wasm_directory_bytes + index;
    const unsigned char *end = memchr(start, 13, sizeof cb_wasm_directory_bytes - index);
    if (!end) cb_fail("WASM indirect string has no CR inside the @dir$ slot");
    return cb_string_value(start, (size_t)(end - start));
}
static void cb_wasm_string_poke(int64_t address, cb_value value) {
    const size_t index = cb_wasm_directory_index(address);
    const cb_string *text = cb_text(value);
    if (text->length >= sizeof cb_wasm_directory_bytes - index) cb_fail("string too long");
    memcpy(cb_wasm_directory_bytes + index, text->data, text->length);
    cb_wasm_directory_bytes[index + text->length] = 13;
}
`;

export function wasmProgramTextRuntime(bytes, directory) {
    const records = [];
    for (let i = 0; i < bytes.length; i += 32)
        records.push('    ' + bytes.subarray(i, i + 32).join(', ') + ',');
    return String.raw`
/* Check logical addresses before reading the preserved BBC file records. */
#define CB_WASM_PROGRAM_TEXT_BASE INT64_C(0x04000000)
static const unsigned char cb_wasm_program_text[] = {
${records.join('\n')}
};
static cb_value cb_wasm_program_text_read(int64_t address) {
    if (address < CB_WASM_PROGRAM_TEXT_BASE ||
        address - CB_WASM_PROGRAM_TEXT_BASE >= (int64_t)sizeof cb_wasm_program_text)
        cb_basic_error(8, cb_string_value((const unsigned char *)"Address out of range", 20));
    const size_t offset = (size_t)(address - CB_WASM_PROGRAM_TEXT_BASE);
    const unsigned char *start = cb_wasm_program_text + offset;
    const unsigned char *end = memchr(start, 13, sizeof cb_wasm_program_text - offset);
    if (!end || end - start > 0xFFFFFF)
        cb_basic_error(19, cb_string_value((const unsigned char *)"String too long", 15));
    return cb_string_value(start, (size_t)(end - start));
}

${directory ? String.raw`static cb_value cb_wasm_program_or_directory_read(int64_t address) {
    if (address >= CB_WASM_PROGRAM_TEXT_BASE) return cb_wasm_program_text_read(address);
    return cb_wasm_string_peek(address);
}
` : ''}
`;
}

// Function handles occupy the gap above the HIMEM ceiling and below program text.
export const wasmHeapFunctionHandles = new Map([
    ['SDL_malloc', 0x03000010],
    ['SDL_free', 0x03000020]
]);

export const wasmTextHeapRuntime = String.raw`
/* These SDL calls operate on program-owned byte buffers. BASIC addresses
 * index this list and are never cast to C or renderer pointers. */
#define CB_WASM_TEXT_HEAP_BASE INT64_C(0x08000000)
#define CB_WASM_TEXT_HEAP_LIMIT INT64_C(0x10000000)
typedef struct cb_wasm_text_block {
    struct cb_wasm_text_block *next;
    int64_t address;
    size_t size;
    unsigned char bytes[];
} cb_wasm_text_block;
static cb_wasm_text_block *cb_wasm_text_blocks;

static void cb_wasm_text_heap_fault(void) {
    cb_basic_error(8, cb_string_value((const unsigned char *)"Address out of range", 20));
}
static unsigned char *cb_wasm_text_heap_at(int64_t address, size_t *available) {
    for (cb_wasm_text_block *block = cb_wasm_text_blocks; block; block = block->next) {
        if (address < block->address || address >= block->address + (int64_t)block->size) continue;
        const size_t offset = (size_t)(address - block->address);
        *available = block->size - offset;
        return block->bytes + offset;
    }
    cb_wasm_text_heap_fault();
    return NULL;
}
static int64_t cb_wasm_text_heap_allocate(cb_value size) {
    const int64_t requested = cb_as_int64(size);
    if (requested < 0 || requested > CB_WASM_TEXT_HEAP_LIMIT - CB_WASM_TEXT_HEAP_BASE - 8) return 0;
    const int64_t span = (requested + 8) & ~INT64_C(7);
    int64_t address = CB_WASM_TEXT_HEAP_BASE;
    cb_wasm_text_block **link = &cb_wasm_text_blocks;
    while (*link && address + span > (*link)->address) {
        address = (*link)->address + (((int64_t)(*link)->size + 8) & ~INT64_C(7));
        link = &(*link)->next;
    }
    if (span > CB_WASM_TEXT_HEAP_LIMIT - address) return 0;
    cb_wasm_text_block *block = calloc(1, sizeof *block + (size_t)requested);
    if (!block) return 0;
    block->address = address;
    block->size = (size_t)requested;
    block->next = *link;
    *link = block;
    return address;
}
static int64_t cb_wasm_text_heap_clipboard(void) {
    return cb_wasm_text_heap_allocate(cb_integer_value(1));
}
static int64_t cb_wasm_text_heap_free(cb_value pointer) {
    const int64_t address = cb_as_int64(pointer);
    if (address) {
        cb_wasm_text_block **link = &cb_wasm_text_blocks;
        while (*link && (*link)->address != address) link = &(*link)->next;
        if (!*link) cb_wasm_text_heap_fault();
        cb_wasm_text_block *block = *link;
        *link = block->next;
        free(block);
    }
    return 0;
}
static int64_t cb_wasm_text_heap_copy(cb_value destination, cb_value source, cb_value count) {
    const int64_t address = cb_as_int64(destination), length = cb_as_int64(count);
    const cb_string *text = cb_text(source);
    if (length < 0 || (uint64_t)length > text->length + 1u) cb_wasm_text_heap_fault();
    if (length) {
        size_t available = 0;
        unsigned char *bytes = cb_wasm_text_heap_at(address, &available);
        if ((uint64_t)length > available) cb_wasm_text_heap_fault();
        memcpy(bytes, text->data, (size_t)length);
    }
    return address;
}
static cb_value cb_wasm_text_heap_peek(int64_t address) {
    size_t available = 0;
    const unsigned char *start = cb_wasm_text_heap_at(address, &available);
    const unsigned char *end = memchr(start, 0, available);
    if (!end) cb_wasm_text_heap_fault();
    return cb_string_value(start, (size_t)(end - start));
}
static void cb_wasm_text_heap_poke(int64_t address, cb_value value) {
    size_t available = 0;
    unsigned char *start = cb_wasm_text_heap_at(address, &available);
    const cb_string *text = cb_text(value);
    if (text->length >= available) cb_wasm_text_heap_fault();
    memcpy(start, text->data, text->length + 1u);
}
`;

export const wasmIndirectHeapRuntime = String.raw`
/* Check the handle before BASIC evaluates any arguments, as for a bad
 * address in SYS. The result selects one of the two local heap operations. */
static int cb_wasm_text_heap_is_allocate(cb_value value) {
    const int64_t address = cb_wasm_address(value);
    if (address == INT64_C(${wasmHeapFunctionHandles.get('SDL_malloc')})) return 1;
    if (address == INT64_C(${wasmHeapFunctionHandles.get('SDL_free')})) return 0;
    cb_wasm_text_heap_fault();
    return 0;
}
`;

export const wasmKeyQueueRuntime = String.raw`
/* A byte store targets the logical queue slot. Advancing the write cursor
 * commits that byte through the renderer's bounded queue producer. */
#define CB_WASM_KEY_QUEUE_BASE INT64_C(0x03000100)
static int cb_wasm_key_queue_slot = -1;
static int32_t cb_wasm_key_queue_byte;

static int cb_wasm_key_queue_stage(int64_t address, cb_value value) {
    if (address < CB_WASM_KEY_QUEUE_BASE || address >= CB_WASM_KEY_QUEUE_BASE + 256) return 0;
    cb_var byte = {5, 0, {0}};
    cb_set(&byte, cb_copy(value));
    cb_wasm_key_queue_byte = (int32_t)byte.value.whole;
    cb_wasm_key_queue_slot = (int)(address - CB_WASM_KEY_QUEUE_BASE);
    return 1;
}
static void cb_wasm_key_queue_commit(cb_value value) {
    cb_var cursor = {5, 0, {0}};
    cb_set(&cursor, value);
    const int slot = cb_wasm_key_queue_slot;
    cb_wasm_key_queue_slot = -1;
    if (slot < 0 || ((slot + 1) & 255) != cursor.value.whole)
        cb_basic_error(8, cb_string_value((const unsigned char *)"Address out of range", 20));
    cb_platform_graphics_request(${GRAPHICS_OPERATIONS.KEY_QUEUE_PUSH}, &cb_wasm_key_queue_byte, 1, NULL, 0);
}
`;

export function wasmStringViewRuntime(writable) {
    return String.raw`
/* A view lives as long as its shared string value. Entries are in address
 * order for binary search, with released entries compacted when growing. */
#define CB_WASM_STRING_VIEW_BASE INT64_C(0x40000000)
#define CB_WASM_STRING_VIEW_LIMIT INT64_C(0x80000000)
typedef struct {
    int64_t address;
    cb_string *text;
} cb_wasm_string_view;
static cb_wasm_string_view *cb_wasm_string_views;
static size_t cb_wasm_string_view_count, cb_wasm_string_view_capacity, cb_wasm_string_view_live;
static int64_t cb_wasm_string_view_next = CB_WASM_STRING_VIEW_BASE;

static cb_wasm_string_view *cb_wasm_string_view_lookup(int64_t address) {
    size_t lo = 0, hi = cb_wasm_string_view_count;
    while (lo < hi) {
        const size_t middle = lo + (hi - lo) / 2;
        if (address < cb_wasm_string_views[middle].address) hi = middle;
        else lo = middle + 1;
    }
    return lo ? cb_wasm_string_views + lo - 1 : NULL;
}
static void cb_wasm_string_view_forget(cb_string *text) {
    if (!text->logical_address) return;
    cb_wasm_string_view_lookup(text->logical_address)->text = NULL;
    if (--cb_wasm_string_view_live == 0) cb_wasm_string_view_count = 0;
}
static void cb_wasm_string_view_reserve(void) {
    if (cb_wasm_string_view_count < cb_wasm_string_view_capacity) return;
    if (cb_wasm_string_view_count && cb_wasm_string_view_live <= cb_wasm_string_view_count / 2) {
        size_t used = 0;
        for (size_t i = 0; i < cb_wasm_string_view_count; ++i)
            if (cb_wasm_string_views[i].text) cb_wasm_string_views[used++] = cb_wasm_string_views[i];
        cb_wasm_string_view_count = used;
        return;
    }
    if (cb_wasm_string_view_capacity > SIZE_MAX / sizeof(cb_wasm_string_view) / 2)
        cb_fail("out of memory");
    const size_t capacity = cb_wasm_string_view_capacity ? 2 * cb_wasm_string_view_capacity : 16;
    cb_wasm_string_view *views = realloc(cb_wasm_string_views, capacity * sizeof *views);
    if (!views) cb_fail("out of memory");
    cb_wasm_string_views = views;
    cb_wasm_string_view_capacity = capacity;
}
static int64_t cb_wasm_string_address(cb_var *variable) {
    if (!variable->defined) cb_fail_literal("no such variable");
    cb_string *text = cb_text(variable->value);
    if (!text->logical_address) {${writable ? `
        /* Ordinary BASIC string assignment copies bytes. Detach the
         * compiler's shared value before granting a writable view. */
        if (text->references > 1) {
            const cb_value copy = cb_string_value(text->data, text->length);
            cb_release(variable->value);
            variable->value = copy;
            text = copy.text;
        }` : ''}
        if (text->length + 4u > (uint64_t)(CB_WASM_STRING_VIEW_LIMIT - cb_wasm_string_view_next))
            cb_fail("WASM string address space exhausted");
        cb_wasm_string_view_reserve();
        text->logical_address = cb_wasm_string_view_next;
        cb_wasm_string_view_next += (int64_t)text->length + 4;
        cb_wasm_string_views[cb_wasm_string_view_count++] = (cb_wasm_string_view){text->logical_address, text};
        ++cb_wasm_string_view_live;
    }
    return text->logical_address;
}
static cb_value cb_wasm_string_view_read(int64_t address, size_t width) {
    const cb_wasm_string_view *view = cb_wasm_string_view_lookup(address);
    if (!view || !view->text || address - view->address > (int64_t)view->text->length)
        cb_basic_error(8, cb_string_value((const unsigned char *)"Address out of range", 20));
    const size_t offset = (size_t)(address - view->address);
    const size_t available = view->text->length - offset;
    uint32_t word = 0;
    for (size_t i = 0; i < width && i < available; ++i)
        word |= (uint32_t)view->text->data[offset + i] << (8 * i);
    return cb_integer_value(word <= INT32_MAX ? word : (int64_t)word - INT64_C(4294967296));
}
static cb_value cb_wasm_string_view_byte(int64_t address) {
    return cb_wasm_string_view_read(address, 1);
}
${writable ? String.raw`static void cb_wasm_string_view_poke(int64_t address, cb_value value) {
    const cb_wasm_string_view *view = cb_wasm_string_view_lookup(address);
    if (!view || !view->text || address - view->address >= (int64_t)view->text->length)
        cb_basic_error(8, cb_string_value((const unsigned char *)"Address out of range", 20));
    cb_var byte = {5, 0, {0}};
    if (value.string) cb_fail_literal("type mismatch in assignment");
    cb_set(&byte, value);
    view->text->data[(size_t)(address - view->address)] = (unsigned char)byte.value.whole;
}
` : ''}`;
}

export const wasmByteArrayStringRuntime = String.raw`
/* A CR-terminated byte view of the remaining elements of a BASIC array.
 * The array stores independent C variables, so neither operation casts them
 * to a byte buffer or reads a neighboring allocation. */
static cb_value cb_wasm_byte_array_read(const cb_var *items, size_t count) {
    size_t length = 0;
    while (length < count && items[length].value.whole != 13) ++length;
    unsigned char *bytes = cb_allocate(length);
    for (size_t i = 0; i < length; ++i) bytes[i] = (unsigned char)items[i].value.whole;
    const cb_value result = cb_string_value(bytes, length);
    free(bytes);
    return result;
}
static void cb_wasm_byte_array_input(cb_var *items, size_t count, cb_value value) {
    const cb_string *text = cb_text(value);
    if (text->length >= count) {
        cb_release(value);
        cb_basic_error(8, cb_string_value((const unsigned char *)"Address out of range", 20));
    }
    for (size_t i = 0; i < text->length; ++i)
        cb_set(items + i, cb_integer_value(text->data[i]));
    cb_set(items + text->length, cb_integer_value(13));
    cb_release(value);
}
`;

export function wasmArrayDescriptorRuntime(writableStrings) {
    return String.raw`
/* Each exposed array has an eight-byte descriptor slot per element. The
 * first word can transfer the payload between slots without exposing a C
 * pointer. The second word is the visible string length. */
#define CB_WASM_DESCRIPTOR_BASE INT64_C(0x10000000)
#define CB_WASM_DESCRIPTOR_LIMIT INT64_C(0x40000000)
typedef struct cb_wasm_descriptor_image {
    struct cb_wasm_descriptor_image *next;
    cb_var *items;
    size_t count;
    int64_t address, limit;
    /* A zero entry means the current payload length; otherwise length + 1. */
    uint32_t lengths[];
} cb_wasm_descriptor_image;
typedef struct {
    cb_var *element;
    uint32_t *length;
} cb_wasm_descriptor_slot;
static cb_wasm_descriptor_image *cb_wasm_descriptor_images;
static int64_t cb_wasm_descriptor_next = CB_WASM_DESCRIPTOR_BASE;

static void cb_wasm_descriptor_fault(void) {
    cb_basic_error(8, cb_string_value((const unsigned char *)"Address out of range", 20));
}
static int64_t cb_wasm_descriptor_address(const cb_array *array, cb_var *element) {
    if (array->kind != 2) cb_fail("type mismatch: expected a string array");
    cb_wasm_descriptor_image *image = cb_wasm_descriptor_images;
    while (image && image->items != array->items) image = image->next;
    if (!image) {
        if (array->count > (uint64_t)(CB_WASM_DESCRIPTOR_LIMIT - cb_wasm_descriptor_next) / 8 ||
            array->count > (SIZE_MAX - sizeof *image) / sizeof(uint32_t))
            cb_fail("WASM string descriptor space exhausted");
        image = cb_allocate(sizeof *image + array->count * sizeof(uint32_t));
        image->items = array->items;
        image->count = array->count;
        image->address = cb_wasm_descriptor_next;
        image->limit = image->address + (int64_t)array->count * 8;
        memset(image->lengths, 0, array->count * sizeof(uint32_t));
        cb_wasm_descriptor_next = image->limit;
        image->next = cb_wasm_descriptor_images;
        cb_wasm_descriptor_images = image;
    }
    return image->address + (int64_t)(element - array->items) * 8;
}
static void cb_wasm_descriptor_forget(cb_var *items) {
    cb_wasm_descriptor_image **link = &cb_wasm_descriptor_images;
    while (*link && (*link)->items != items) link = &(*link)->next;
    if (*link) {
        cb_wasm_descriptor_image *image = *link;
        for (size_t i = 0; i < image->count; ++i)
            cb_wasm_descriptor_overrides -= image->lengths[i] != 0;
        *link = image->next;
        free(image);
    }
}
static uint32_t *cb_wasm_descriptor_override(cb_var *element) {
    for (cb_wasm_descriptor_image *image = cb_wasm_descriptor_images; image; image = image->next) {
        const uintptr_t base = (uintptr_t)image->items, address = (uintptr_t)element;
        if (address >= base && (address - base) % sizeof(cb_var) == 0) {
            const uintptr_t index = (address - base) / sizeof(cb_var);
            if (index < image->count) return image->lengths + index;
        }
    }
    return NULL;
}
static size_t cb_wasm_descriptor_visible_length(cb_var *variable) {
    const uint32_t *length = cb_wasm_descriptor_overrides ? cb_wasm_descriptor_override(variable) : NULL;
    const size_t bytes = variable->value.text->length;
    if (!length || !*length) return bytes;
    const size_t visible = *length - 1u;
    if (visible > bytes) cb_wasm_descriptor_fault();
    return visible;
}
static cb_value cb_wasm_descriptor_read(cb_var *variable) {
    const size_t length = cb_wasm_descriptor_visible_length(variable);
    const cb_string *payload = variable->value.text;
    return length == payload->length ? ${writableStrings ? 'cb_read_value' : 'cb_copy'}(variable->value) : cb_string_value(payload->data, length);
}
static void cb_wasm_descriptor_reset(cb_var *variable) {
    uint32_t *length = cb_wasm_descriptor_override(variable);
    if (length && *length) {
        --cb_wasm_descriptor_overrides;
        *length = 0;
    }
}
static cb_wasm_descriptor_slot cb_wasm_descriptor_at(int64_t address) {
    cb_wasm_descriptor_image *image = cb_wasm_descriptor_images;
    while (image && (address < image->address || address >= image->limit)) image = image->next;
    if (!image || (address & 3)) {
        cb_wasm_descriptor_fault();
        return (cb_wasm_descriptor_slot){NULL, NULL};
    }
    const size_t index = (size_t)((address - image->address) / 8);
    return (cb_wasm_descriptor_slot){image->items + index, image->lengths + index};
}
static size_t cb_wasm_descriptor_length(cb_wasm_descriptor_slot slot) {
    return *slot.length ? *slot.length - 1u : slot.element->value.text->length;
}
static void cb_wasm_descriptor_set_length(cb_wasm_descriptor_slot slot, size_t length) {
    cb_wasm_descriptor_overrides -= *slot.length != 0;
    *slot.length = length == slot.element->value.text->length ? 0 : (uint32_t)length + 1u;
    cb_wasm_descriptor_overrides += *slot.length != 0;
}
static void cb_wasm_descriptor_set_payload(cb_wasm_descriptor_slot slot, cb_value payload) {
    const size_t length = cb_wasm_descriptor_length(slot);
    cb_release(slot.element->value);
    slot.element->value = payload;
    cb_wasm_descriptor_set_length(slot, length);
}
static cb_value cb_wasm_descriptor_peek(int64_t address) {
    const cb_wasm_descriptor_slot slot = cb_wasm_descriptor_at(address);
    if (!(address & 4)) cb_fail("WASM string descriptor payload requires a direct word copy");
    return cb_integer_value((int64_t)cb_wasm_descriptor_length(slot));
}
static void cb_wasm_descriptor_poke(int64_t address, int32_t word) {
    const cb_wasm_descriptor_slot slot = cb_wasm_descriptor_at(address);
    if (address & 4) {
        if (word < 0 || word > 0xFFFFFF) cb_wasm_descriptor_fault();
        cb_wasm_descriptor_set_length(slot, (size_t)word);
    } else {
        if (word) cb_wasm_descriptor_fault();
        cb_wasm_descriptor_set_payload(slot, cb_zero(2));
    }
}
`;
}

export function wasmWordRuntime(directory, descriptors, infix, stringViews, vduCursor) {
    return String.raw`
${infix ? String.raw`static int64_t cb_wasm_displace(int64_t base, int64_t offset) {
    if ((offset > 0 && base > INT64_MAX - offset) ||
        (offset < 0 && base < INT64_MIN - offset))
        cb_basic_error(8, cb_string_value((const unsigned char *)"Address out of range", 20));
    return base + offset;
}
` : ''}${vduCursor ? String.raw`
#define CB_WASM_VDU_CURSOR_BASE INT64_C(0x10200)
static int32_t cb_wasm_vdu_cursor_offset(int64_t address) {
    switch (address) {
        case CB_WASM_VDU_CURSOR_BASE + 8: return 8;
        case CB_WASM_VDU_CURSOR_BASE + 12: return 12;
        case CB_WASM_VDU_CURSOR_BASE + 48: return 48;
        case CB_WASM_VDU_CURSOR_BASE + 52: return 52;
        default: return -1;
    }
}
` : ''}static cb_var *cb_raw_static_binding(int index);
static cb_var *cb_wasm_static_word(int64_t address) {
    if (address < CB_WASM_STATIC_BASE || address > CB_WASM_STATIC_BASE + 26 * 4 || (address & 3))
        cb_fail("WASM word indirection requires an aligned static variable or @dir$ descriptor field");
    return cb_raw_static_binding((int)((address - CB_WASM_STATIC_BASE) / 4));
}
static cb_value cb_wasm_word_peek(int64_t address) {
    if (address == 332) return cb_integer_value(CB_WASM_ACCUMULATOR);
${vduCursor ? `    const int32_t offset = cb_wasm_vdu_cursor_offset(address);
    if (offset >= 0) {
        int32_t result = 0;
        cb_platform_graphics_request(${GRAPHICS_OPERATIONS.VDU_FIELD_GET}, &offset, 1, &result, 1);
        return cb_integer_value(result);
    }
` : ''}${stringViews ? `    if (address >= CB_WASM_STRING_VIEW_BASE) return cb_wasm_string_view_read(address, 4);
` : ''}${descriptors ? `    if (address >= CB_WASM_DESCRIPTOR_BASE) return cb_wasm_descriptor_peek(address);
` : ''}${directory ? String.raw`    if (address == CB_WASM_DIRECTORY_DESCRIPTOR || address == CB_WASM_DIRECTORY_DESCRIPTOR + 4) {
        cb_wasm_directory_init();
        return cb_integer_value(address == CB_WASM_DIRECTORY_DESCRIPTOR ? CB_WASM_DIRECTORY_BYTES : cb_wasm_directory_length);
    }
` : ''}    return cb_get(cb_wasm_static_word(address));
}
static void cb_wasm_word_poke(int64_t address, cb_value value) {
    if (address == 332) cb_fail("the WASM accumulator pointer is read-only");
    if (value.string) cb_fail("type mismatch in assignment");
${vduCursor ? `    const int32_t offset = cb_wasm_vdu_cursor_offset(address);
    if (offset >= 0) {
        const int32_t arguments[2] = {offset, cb_as_int32(value)};
        cb_platform_graphics_request(${GRAPHICS_OPERATIONS.VDU_FIELD_SET}, arguments, 2, NULL, 0);
        return;
    }
` : ''}${descriptors ? `    if (address >= CB_WASM_DESCRIPTOR_BASE) {
        cb_var checked = {1, 0, {0}};
        cb_set(&checked, value);
        cb_wasm_descriptor_poke(address, (int32_t)checked.value.whole);
        return;
    }
` : ''}${directory ? String.raw`    if (address == CB_WASM_DIRECTORY_DESCRIPTOR + 4) {
        cb_var checked = {1, 0, {0}};
        cb_wasm_directory_init();
        cb_set(&checked, value);
        if (checked.value.whole < 0 || checked.value.whole > 255)
            cb_fail("WASM @dir$ descriptor length must be between 0 and 255");
        cb_wasm_directory_length = (int32_t)checked.value.whole;
        return;
    }
` : ''}    cb_set(cb_wasm_static_word(address), value);
}${descriptors ? String.raw`
static void cb_wasm_word_copy(int64_t destination, int64_t source) {
    if (destination >= CB_WASM_DESCRIPTOR_BASE && destination < CB_WASM_DESCRIPTOR_LIMIT &&
        source >= CB_WASM_DESCRIPTOR_BASE && source < CB_WASM_DESCRIPTOR_LIMIT &&
        !(destination & 4) && !(source & 4)) {
        const cb_wasm_descriptor_slot from = cb_wasm_descriptor_at(source);
        const cb_wasm_descriptor_slot to = cb_wasm_descriptor_at(destination);
        cb_wasm_descriptor_set_payload(to, cb_copy(from.element->value));
        return;
    }
    cb_wasm_word_poke(destination, cb_wasm_word_peek(source));
}` : ''}
`;
}
