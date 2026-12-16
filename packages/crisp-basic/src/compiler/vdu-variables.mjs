// SPDX-License-Identifier: BSD-3-Clause
// The renderer's VDU system variables (inventory item W1b): @vdu%, @vdu{},
// @char{} and @size{}. Their bytes live in the native SDL renderer process
// (the pinned BBCSDL interpreter that owns the window), so the compiler turns
// every member into an indirection at a renderer address, and the raw-memory
// runtime carries the access to the renderer (graphics ABI revision 5,
// operations 50-53).
//
// The layout is the pinned 64-bit one (BBCSDL 6c302988, src/bbdata_arm_64.s
// and bbdata_x86_64.nas; offsets from 64 on agree with bin/wasm/bbcsdl.h):
// @vdu% points at vduvar (origx). @vdu{} is the 88 bytes from _hrect, eight
// bytes below vduvar, to _sndqw; its format (vdufmt) lists hr%% after hf%%
// although hr%% is at offset 0. @size{} is sizex/sizey at vduvar+208 and
// @char{} is charx/chary at vduvar+216, both with the {x%,y%} format (ptfmt).

import {GRAPHICS_OPERATIONS} from '../graphics-protocol.mjs';

const point = Object.freeze([['x%', 0], ['y%', 4]]);
const bytes4 = Object.freeze([['a&', 0], ['b&', 1], ['c&', 2], ['d&', 3]]);
const scalar = (name, offset) => Object.freeze({name, offset});
const nested = (name, offset, members) => Object.freeze({name, offset, members});

/** Each system structure: the offset of its data from @vdu% (vduvar), its
 * length, and its members in format order with data offsets. */
export const VDU_STRUCTURES = Object.freeze({
    '@vdu': Object.freeze({index: 0, base: -8, size: 88, members: Object.freeze([
        nested('o', 8, point), nested('l', 16, point), nested('p', 24, point),
        scalar('tl%', 32), scalar('tr%', 36), scalar('tt%', 40), scalar('tb%', 44),
        nested('d', 48, point), nested('c', 56, point),
        scalar('hf%%', 64), scalar('hr%%', 0),
        nested('g', 72, bytes4), nested('t', 76, bytes4), nested('m', 80, bytes4), nested('w', 84, bytes4)
    ])}),
    '@size': Object.freeze({index: 1, base: 208, size: 8, members: point.map(([name, offset]) => scalar(name, offset))}),
    '@char': Object.freeze({index: 2, base: 216, size: 8, members: point.map(([name, offset]) => scalar(name, offset))})
});

/** The system variable tokens this module owns. */
export function isVduVariable(name) {
    return name === '@vdu%' || Object.hasOwn(VDU_STRUCTURES, name);
}

// bbmain.c scanll() over a member list (base == NULL): a full match, a
// nested structure name followed by '.', or a source name ending in % that
// names a %% member ("hf%" finds "hf%%"), unless an array subscript follows.
function matchMember(list, name, nextIsDot) {
    for (const entry of list) {
        if (entry.members) { if (nextIsDot && entry.name === name) return entry; continue; }
        if (nextIsDot) continue;
        if (entry.name === name || (name.endsWith('%') && entry.name === name + '%')) return entry;
    }
    return null;
}

/** Resolve a member path such as ['l', 'x%'] or ['hf%']. Returns
 * {offset (from @vdu%), type (1, 4 or 40)} or {error}. */
export function resolveVduMember(structure, path) {
    const layout = VDU_STRUCTURES[structure];
    let list = layout.members.map(m => m.members
        ? {name: m.name, offset: m.offset, members: m.members.map(([name, offset]) => ({name, offset}))} : m);
    let offset = layout.base;
    for (let i = 0; i < path.length; i++) {
        const last = i === path.length - 1;
        const entry = matchMember(list, path[i], !last);
        if (!entry) return {error: `${structure}{} has no member ${path.slice(0, i + 1).join('.')}`};
        offset += entry.offset;
        if (last) {
            const name = entry.name;
            return {offset, type: name.endsWith('%%') ? 40 : name.endsWith('&') ? 1 : 4, name};
        }
        list = entry.members;
    }
    return {error: `${structure}{} member path is incomplete`};
}

/** Save a browser renderer field in the ordinary BASIC scope chain. */
export function webVduLocalRuntime(saveAndClear) {
    return String.raw`
static void cb_local_web_vdu(cb_scope_record **scope, int32_t field) {
    int32_t previous${saveAndClear ? '' : ', reset[2] = {field, 0}'};
    cb_scope_record *record;
    cb_platform_graphics_request(${saveAndClear ? 77 : 64}, &field, 1, &previous, 1);
    record = cb_allocate(sizeof *record);
    record->array = 8;
    record->address = NULL;
    record->saved.web_vdu[0] = field;
    record->saved.web_vdu[1] = previous;
    record->next = *scope;
    *scope = record;${saveAndClear ? '' : '\n    cb_platform_graphics_request(65, reset, 2, NULL, 0);'}
}
`;
}

export const webVduMetricScopeRuntime = String.raw`
static void cb_local_web_metric(cb_scope_record **scope, int32_t field) {
    const int32_t args[2] = {field, 0};
    cb_scope_record *record = cb_allocate(sizeof *record);
    record->array = 10;
    record->address = NULL;
    record->saved.web_vdu[0] = field;
    record->saved.web_vdu[1] = 0;
    record->next = *scope;
    *scope = record;
    cb_platform_graphics_request(${GRAPHICS_OPERATIONS.VDU_METRIC_SCOPE}, args, 2, &record->saved.web_vdu[1], 1);
    if (!record->saved.web_vdu[1])
        cb_basic_error(0, cb_string_value((const unsigned char *)"No room", 7));
}
static void cb_finish_web_metric(cb_scope_record *record, int restore) {
    const int32_t ticket = record->saved.web_vdu[1];
    const int32_t args[2] = {record->saved.web_vdu[0], restore ? ticket : -ticket};
    free(record);
    if (!ticket) return;
    int32_t done = 0;
    cb_platform_graphics_request(${GRAPHICS_OPERATIONS.VDU_METRIC_SCOPE}, args, 2, &done, 1);
    if (!done) cb_basic_error(8, cb_string_value((const unsigned char *)"Address out of range", 20));
}
`;

export const webVduSnapshotRuntime = String.raw`
static cb_struct *cb_web_vdu_template(void) {
    static cb_struct *format;
    if (!format) {
        format = cb_struct_new(0);
        format->web_vdu_format = 1;
    }
    return format;
}
static int32_t cb_web_vdu_snapshot_request(int32_t action, int32_t ticket) {
    const int32_t args[2] = {action, ticket};
    int32_t result = 0;
    cb_platform_graphics_request(${GRAPHICS_OPERATIONS.VDU_SNAPSHOT}, args, 2, &result, 1);
    return result;
}
static void cb_release_web_vdu_snapshot(int32_t ticket) {
    const int32_t args[2] = {2, ticket};
    int32_t result;
    (void)cb_platform_graphics_call(${GRAPHICS_OPERATIONS.VDU_SNAPSHOT}, args, 2, &result, 1);
}
static void cb_capture_web_vdu_snapshot(cb_struct *s) {
    if (!s || !s->web_vdu_format) cb_fail("VDU snapshots need a DIM prototype of @vdu{}");
    const int32_t ticket = cb_web_vdu_snapshot_request(0, 0), previous = s->web_vdu_ticket;
    if (!ticket) cb_basic_error(0, cb_string_value((const unsigned char *)"No room", 7));
    s->web_vdu_ticket = ticket;
    if (previous) cb_release_web_vdu_snapshot(previous);
}
static void cb_restore_web_vdu_snapshot(const cb_struct *s) {
    if (!s || !s->web_vdu_format) cb_fail("VDU snapshots need a DIM prototype of @vdu{}");
    if (!s->web_vdu_ticket || !cb_web_vdu_snapshot_request(1, s->web_vdu_ticket))
        cb_basic_error(56, cb_string_value((const unsigned char *)"Bad use of structure", 20));
}
`;

export const webVduRegionRuntime = String.raw`
static void cb_web_copy_vdu_region(cb_struct *s, int32_t region, int writing) {
    const size_t count = region == 0 ? 16 : 4;
    if (!s || s->count != 1 || s->fields[0].kind != 1 || s->fields[0].array.kind != 1 ||
        s->fields[0].array.dimensions != 1 || s->fields[0].array.count != count)
        cb_basic_error(6, cb_string_value((const unsigned char *)"Type mismatch", 13));
    cb_array *array = cb_struct_field_array(s, s->fields[0].name);
    if (writing) {
        int32_t payload[17], result = 0;
        unsigned char *bytes = (unsigned char *)payload;
        bytes[0] = (unsigned char)region;
        for (size_t i = 0; i < count; ++i) {
            const int32_t word = cb_as_int32(cb_get(&array->items[i]));
            memcpy(bytes + 1 + 4 * i, &word, 4);
        }
        cb_platform_graphics_request(${GRAPHICS_OPERATIONS.VDU_REGION_SET}, payload, (int32_t)(1 + 4 * count), &result, 1);
        if (result) return;
    } else {
        int32_t words[16];
        for (size_t i = 0; i < count; i += 4) {
            const int32_t args[2] = {region, (int32_t)(i / 4)};
            cb_platform_graphics_request(${GRAPHICS_OPERATIONS.VDU_REGION_GET}, args, 2, words + i, 4);
        }
        if (region == 0 || (words[2] > 0 && words[3] > 0)) {
            for (size_t i = 0; i < count; ++i) cb_set(&array->items[i], cb_integer_value(words[i]));
            return;
        }
    }
    cb_basic_error(8, cb_string_value((const unsigned char *)"Address out of range", 20));
}
`;

/** C: the templates `DIM s{} = @vdu{}` clones (with @vdu{}'s explicit
 * member offsets), and loads/stores of a whole system structure. Requires
 * CB_HAS_STRUCTS and the raw-memory runtime with renderer memory. */
export const vduStructureRuntime = String.raw`
#ifdef CB_HAS_STRUCTS
static const size_t cb_vdu_offsets[] = {8, 16, 24, 32, 36, 40, 44, 48, 56, 64, 0, 72, 76, 80, 84};
static const char *const cb_vdu_names[] = {"o", "l", "p", "tl%", "tr%", "tt%", "tb%", "d", "c", "hf%%", "hr%%", "g", "t", "m", "w"};
static cb_struct *cb_vdu_point_format(void) {
    cb_struct *s = cb_struct_new(2);
    cb_struct_init_scalar(s, 0, "x%", 1);
    cb_struct_init_scalar(s, 1, "y%", 1);
    return s;
}
static cb_struct *cb_vdu_bytes_format(void) {
    static const char *const names[] = {"a&", "b&", "c&", "d&"};
    cb_struct *s = cb_struct_new(4);
    size_t i;
    for (i = 0; i < 4; i++) cb_struct_init_scalar(s, i, names[i], 5);
    return s;
}
/* 0 @vdu{}, 1 @size{}, 2 @char{}. Built once; DIM clones them. */
static cb_struct *cb_vdu_template(int which) {
    static cb_struct *templates[3];
    if (!templates[which]) {
        if (which == 0) {
            cb_struct *s = cb_struct_new(15), *point = cb_vdu_point_format(), *bytes = cb_vdu_bytes_format();
            size_t i;
            for (i = 0; i < 15; i++) {
                if (i == 3 || i == 4 || i == 5 || i == 6) cb_struct_init_scalar(s, i, cb_vdu_names[i], 1);
                else if (i == 9 || i == 10) cb_struct_init_scalar(s, i, cb_vdu_names[i], 4);
                else if (i < 11) cb_struct_init_sub(s, i, cb_vdu_names[i], cb_struct_clone_zero(point), 0);
                else cb_struct_init_sub(s, i, cb_vdu_names[i], cb_struct_clone_zero(bytes), 0);
            }
            s->offsets = cb_vdu_offsets;
            cb_struct_release(point); cb_struct_release(bytes);
            templates[0] = s;
        } else templates[which] = cb_vdu_point_format();
    }
    return templates[which];
}
static int64_t cb_vdu_data(int which) {
    return cb_vdu_pointer() + (which == 0 ? -8 : which == 1 ? 208 : 216);
}
static size_t cb_vdu_size(int which) { return which == 0 ? 88u : 8u; }
/* s{} = @vdu{}: bbexec.c LET compares only the two lengths ('Type
 * mismatch'), then copies the bytes. */
static void cb_vdu_struct_load(int which, cb_struct *s) {
    unsigned char bytes[88];
    if (cb_struct_layout_size(s) != cb_vdu_size(which)) cb_raw_error(6, "Type mismatch");
    cb_raw_read((uint64_t)cb_vdu_data(which), bytes, cb_vdu_size(which), 1);
    cb_struct_decode(s, bytes);
}
static void cb_vdu_struct_store(int which, cb_struct *s) {
    unsigned char bytes[88];
    if (cb_struct_layout_size(s) != cb_vdu_size(which)) cb_raw_error(6, "Type mismatch");
    cb_struct_encode(s, bytes);
    cb_raw_write((uint64_t)cb_vdu_data(which), bytes, cb_vdu_size(which), 1);
}
static void cb_vdu_struct_copy(int target, int source) {
    unsigned char bytes[88];
    if (cb_vdu_size(target) != cb_vdu_size(source)) cb_raw_error(6, "Type mismatch");
    cb_raw_read((uint64_t)cb_vdu_data(source), bytes, cb_vdu_size(source), 1);
    cb_raw_write((uint64_t)cb_vdu_data(target), bytes, cb_vdu_size(target), 1);
}
#endif
`;
