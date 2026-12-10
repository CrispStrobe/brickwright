// SPDX-License-Identifier: BSD-3-Clause
// The host owns guest RAM. No host or WASM address crosses this interface.
import {guestModules} from '../assembler/format.mjs';
export function guestRuntime(assembler) {
    const cmos = assembler === 'w65c02', z80 = assembler === 'z80';
    const cpu = z80 ? 'Z80' : '6502';
    return String.raw`
#define CB_GUEST(name) __attribute__((import_module("${guestModules[assembler]}"), import_name(name)))
CB_GUEST("alloc") extern int32_t cb_guest_alloc(int32_t);
CB_GUEST("load") extern int32_t cb_guest_load(int32_t, int32_t, int32_t);
CB_GUEST("store") extern int32_t cb_guest_store(int32_t, int32_t, int32_t, int32_t);
CB_GUEST("emit") extern int32_t cb_guest_emit(int32_t, int32_t, int32_t, int32_t, int32_t,
    int32_t, int32_t, int32_t, int32_t${cmos ? ', int32_t' : ''});
CB_GUEST("call") extern int32_t cb_guest_call(int32_t, int32_t, int32_t, int32_t, int32_t, int32_t);
static int32_t cb_guest_opt = 3, cb_guest_deferred;
static int32_t cb_guest_int(cb_value v) {
    int64_t n = cb_as_int64(v);
    if (n < INT32_MIN || n > INT32_MAX) cb_fail("guest operand exceeds signed 32 bits");
    return (int32_t)n;
}
static cb_value cb_guest_symbol(cb_var *v) {
    if (!v->defined && !(cb_guest_opt & 2)) {
        cb_guest_deferred = 1;
        return cb_integer_value(0);
    }
    return cb_get(v);
}
static void cb_guest_label(cb_var *label, cb_var *p, int32_t *phase) {
    int32_t pc = cb_guest_int(cb_get(p));
    if (pc < 0 || pc > 65535) cb_fail("assembler label outside guest memory");
    if (cb_guest_opt & 2) {
        if (*phase >= 0 && *phase != pc) cb_fail("assembler label moved between passes");
        *phase = -1;
    } else *phase = pc;
    cb_set(label, cb_integer_value(pc));
}
static void cb_guest_option(cb_value v) {
    cb_guest_opt = cb_guest_int(v);
    if (cb_guest_opt < 0 || cb_guest_opt > 7) cb_fail("expected OPT 0 to 7");
}
static void cb_guest_bytecode(cb_var *p, cb_var *o, int32_t id, cb_value operand,
                              int32_t line, int32_t basic, int32_t column${cmos || z80 ? ', int32_t second' : ''}) {
    int32_t pc = cb_guest_int(cb_get(p));
    int32_t dest = (cb_guest_opt & 4) ? cb_guest_int(cb_get(o)) : pc;
    cb_string *s = id == -5 ? cb_text(operand) : NULL;
    size_t index, count = s ? s->length : 1;
    if (count > 65536 || pc < 0 || dest < 0 || pc > 65535 || dest > 65535 ||
        count > 65536u - (unsigned)pc || count > 65536u - (unsigned)dest)
        cb_fail("assembler address out of bounds");
    for (index = 0; index < count; ++index) {
        int32_t n = s ? s->data[index] : cb_guest_int(operand);
        int32_t width = cb_guest_emit(s ? -1 : id, pc, dest, cb_guest_opt, n, ${z80 ? 'second' : 'cb_guest_deferred'},
                                      line, basic, column${cmos ? ', second' : ''});
        if (cb_guest_opt & 1) {
            int32_t i;
            char buf[16];
            snprintf(buf, sizeof buf, "%04X", (unsigned)pc);
            cb_bytes((const unsigned char *)buf, 4);
            for (i = 0; i < width; ++i) {
                snprintf(buf, sizeof buf, " %02X", (unsigned)cb_guest_load(dest, i, 1));
                cb_bytes((const unsigned char *)buf, 3);
            }
            cb_newline();
        }
        pc += width;
        dest += width;
    }
    cb_release(operand);
    cb_set(p, cb_integer_value(pc));
    if (cb_guest_opt & 4) cb_set(o, cb_integer_value(dest));
}
static cb_value cb_guest_read_string(int32_t base) {
    unsigned char data[256];
    int32_t n;
    for (n = 0; n < 256; ++n) {
        int32_t ch = cb_guest_load(base, n, 1);
        if (ch == 13) return cb_string_value(data, (size_t)n);
        data[n] = (unsigned char)ch;
    }
    cb_fail("unterminated ${cpu} string");
    return cb_integer_value(0);
}
static void cb_guest_write_string(int32_t base, cb_value value) {
    cb_string *s = cb_text(value);
    size_t i;
    if (base < 0 || base >= 65536 || s->length > 255 || s->length >= 65536u - (unsigned)base)
        cb_fail("${cpu} string exceeds memory or 255 bytes");
    for (i = 0; i < s->length; i++) cb_guest_store(base, (int32_t)i, 1, s->data[i]);
    cb_guest_store(base, (int32_t)i, 1, 13);
    cb_release(value);
}

/* BBC Micro or BBCZ80 parameter block. A CALL mirrors each distinct BASIC allocation
 * once. Only guest addresses enter RAM. The table and string pointers are
 * checked against the retained bindings before any BASIC value is replaced. */
#define CB_GUEST_Z80 ${z80 ? 1 : 0}
enum {
    CB_GUEST_POINTER = ${z80 ? '0x602' : '0x601'}, CB_GUEST_TYPE = ${z80 ? '0x601' : '0x603'},
    CB_GUEST_LENGTH = ${z80 ? 0 : 3}, CB_GUEST_CAPACITY = ${z80 ? 1 : 2}, CB_GUEST_DATA = ${z80 ? 2 : 0},
    CB_GUEST_BIAS = ${z80 ? 127 : 128}
};
typedef struct {
    cb_var *items;
    size_t count, index;
    int32_t address, type, base, owner;
#if CB_GUEST_Z80
    const cb_array *whole;
    int32_t header;
#endif
} cb_guest_arg;

static int32_t cb_guest_address(int32_t base, int32_t offset) {
    int64_t p = (int64_t)base + offset;
    if (p < 0 || p > 65535) cb_fail("${cpu} CALL address outside memory");
    return (int32_t)p;
}
static void cb_guest_check_direct(const cb_guest_arg *arg) {
    int32_t i, p = arg->address;
    int32_t limit = arg->type == 128 ? 256 : arg->type == 4 ? 4 : 1;
    for (i = 0; i < limit; i++) {
        if (p + i > 65535 || (${z80 ? 'p + i >= 0xfffc && p + i < 0xfffe' : 'p + i >= 0x100 && p + i < 0x200'}) ||
            (p + i >= 0x600 && p + i < 0x2000))
            cb_fail("${cpu} CALL argument crosses memory or workspace boundary");
        if (arg->type == 128 && cb_guest_load(p, i, 1) == 13) return;
    }
    if (arg->type == 128) cb_fail("unterminated ${cpu} CALL string");
}
static int32_t cb_guest_width(int32_t type) {
    return type <= 1 ? 1 : type == 5 ? 5 : 4;
}
static void cb_guest_put16(int32_t p, int32_t value) {
    cb_guest_store(p, 0, 1, value);
    cb_guest_store(p, 1, 1, value >> 8);
}
static int32_t cb_guest_get16(int32_t p) {
    return cb_guest_load(p, 0, 1) | (cb_guest_load(p, 1, 1) << 8);
}

/* 6502 stores exponent first, then sign and fraction, MSB first.
 * BBCZ80 stores the fraction first, LSB first. A zero exponent on
 * BBCZ80 carries a signed integer in the remaining four bytes.
 * Keep the original higher precision value if the guest image is unchanged. */
static uint64_t cb_guest_real_bits(cb_value value) {
    double x = (double)cb_number(value);
    int exp;
    uint64_t m;
    if (!x) return 0;
    if (!isfinite(x)) cb_fail("invalid ${cpu} CALL real");
#if CB_GUEST_Z80
    if (x >= INT32_MIN && x <= INT32_MAX && (double)(int32_t)x == x) return (uint32_t)(int32_t)x;
#endif
    m = (uint64_t)(frexp(fabs(x), &exp) * 4294967296.0 + 0.5);
    if (m == UINT64_C(4294967296)) { m >>= 1; ++exp; }
    if (exp + CB_GUEST_BIAS < 1 || exp + CB_GUEST_BIAS > 255) cb_fail("${cpu} CALL real out of range");
    if (x > 0) m &= UINT64_C(0x7fffffff);
    return ((uint64_t)(exp + CB_GUEST_BIAS) << 32) | m;
}
static void cb_guest_export_cell(cb_var *cell, int32_t type, int32_t p, int32_t data) {
    if (!cell->defined) cb_fail("undefined ${cpu} CALL parameter");
    if (type == 129) {
        cb_string *s = cb_text(cell->value);
        size_t k;
        if (s->length > 255) cb_fail("${cpu} CALL string exceeds 255 bytes");
        cb_guest_put16(p + CB_GUEST_DATA, data);
        cb_guest_store(p, CB_GUEST_CAPACITY, 1, 255);
        cb_guest_store(p, CB_GUEST_LENGTH, 1, (int32_t)s->length);
        for (k = 0; k < 255; ++k)
            cb_guest_store(data, (int32_t)k, 1, k < s->length ? s->data[k] : 0);
    } else if (type == 5) {
        uint64_t bits = cb_guest_real_bits(cell->value);
        int k;
        for (k = 4; k >= 0; k--, bits >>= 8) cb_guest_store(p, CB_GUEST_Z80 ? 4-k : k, 1, (uint8_t)bits);
    } else cb_guest_store(p, 0, cb_guest_width(type), cb_as_int32(cell->value));
}
static void cb_guest_import_cell(cb_var *cell, int32_t type, int32_t p) {
    if (type == 129) {
        unsigned char s[255];
        int32_t k, data = cb_guest_get16(p + CB_GUEST_DATA), n = cb_guest_load(p, CB_GUEST_LENGTH, 1);
        for (k = 0; k < n; ++k) s[k] = (unsigned char)cb_guest_load(data, k, 1);
        cb_set(cell, cb_string_value(s, (size_t)n));
    } else if (type == 5) {
        uint64_t bits = 0;
        int k;
        for (k = 0; k < 5; ++k) bits = (bits << 8) | (uint8_t)cb_guest_load(p, CB_GUEST_Z80 ? 4-k : k, 1);
        if (bits != cb_guest_real_bits(cell->value)) {
            int exp = (int)(bits >> 32);
            uint32_t m = (uint32_t)bits;
            double x = exp ? ldexp((double)(m | 0x80000000u), exp - CB_GUEST_BIAS - 32) : 0;
            if (CB_GUEST_Z80 && !exp) {
                cb_set(cell, cb_integer_value((int32_t)m));
                return;
            }
            cb_set(cell, cb_number_value(m >> 31 ? -x : x));
        }
    } else cb_set(cell, cb_integer_value(cb_guest_load(p, 0, cb_guest_width(type))));
}

/* BBCZ80 bit 6 marks a whole-array descriptor. A cell argument and its
 * array still share one allocation, whichever argument is seen first. */
static int32_t cb_guest_type(const cb_guest_arg *arg) {
#if CB_GUEST_Z80
    if (arg->whole) return arg->type | 0x40;
#endif
    return arg->type;
}
#if CB_GUEST_Z80
static int32_t cb_guest_header(cb_guest_arg *arg, int32_t next, int32_t remaining) {
    int32_t j;
    for (j = 0; j < remaining; ++j) {
        const cb_array *array = arg[j].whole;
        if (array && array->items == arg->items) {
            size_t k;
            int32_t length = 3 + 2 * (int32_t)array->dimensions;
            if (next > 0x2000 - length) cb_fail("Z80 CALL workspace exhausted");
            arg->header = next;
            cb_guest_put16(next, next + 2);
            cb_guest_store(next, 2, 1, (int32_t)array->dimensions);
            for (k = 0; k < array->dimensions; ++k)
                cb_guest_put16(next + 3 + 2 * (int32_t)k, (int32_t)array->bounds[k]);
            return next + length;
        }
    }
    return next;
}
#endif
static void cb_guest_prepare(cb_guest_arg *args, int32_t n) {
    int32_t i, j, next = 0x700;
    cb_guest_store(0x600, 0, 1, n);
    for (i = 0; i < n; ++i) {
        cb_guest_arg *arg = args + i;
        if (!arg->items) cb_guest_check_direct(arg);
        else {
            int32_t width, bytes;
            switch (arg->items->kind) {
                case 0: arg->type = 5; break;
                case 1: arg->type = 4; break;
                case 2: arg->type = 129; break;
                case 5: arg->type = CB_GUEST_Z80 ? 1 : 0; break;
                default: cb_fail("unsupported ${cpu} CALL variable"); return;
            }
            width = cb_guest_width(arg->type);
            bytes = width + (arg->type == 129 ? 255 : 0);
            for (j = 0; j < i; ++j) if (args[j].items == arg->items) break;
            if (j < i) {
                arg->base = args[j].base;
#if CB_GUEST_Z80
                arg->header = args[j].header;
#endif
            } else {
                size_t k;
#if CB_GUEST_Z80
                next = cb_guest_header(arg, next, n - i);
#endif
                if (arg->count > (size_t)((0x2000 - next) / bytes))
                    cb_fail("${cpu} CALL workspace exhausted");
                arg->owner = 1;
                arg->base = next;
                next += (int32_t)arg->count * bytes;
                for (k = 0; k < arg->count; ++k)
                    cb_guest_export_cell(&arg->items[k], arg->type, arg->base + width * (int32_t)k,
                                         arg->base + width * (int32_t)arg->count + 255 * (int32_t)k);
            }
            arg->address = arg->base + width * (int32_t)arg->index;
#if CB_GUEST_Z80
            if (arg->whole) arg->address = arg->header;
#endif
        }
        cb_guest_put16(CB_GUEST_POINTER + 3 * i, arg->address);
        cb_guest_store(CB_GUEST_TYPE, 3 * i, 1, cb_guest_type(arg));
    }
}
static void cb_guest_finish(cb_guest_arg *args, int32_t n) {
    int32_t i;
    size_t k;
    if (cb_guest_load(0x600, 0, 1) != n) cb_fail("damaged ${cpu} CALL count");
    for (i = 0; i < n; ++i) {
        cb_guest_arg *arg = args + i;
        if (cb_guest_get16(CB_GUEST_POINTER + 3 * i) != arg->address ||
            cb_guest_load(CB_GUEST_TYPE, 3 * i, 1) != cb_guest_type(arg))
            cb_fail("damaged ${cpu} CALL descriptor");
#if CB_GUEST_Z80
        if (arg->whole) {
            int32_t p = arg->header;
            if (cb_guest_get16(p) != p + 2 || cb_guest_load(p, 2, 1) != (int32_t)arg->whole->dimensions)
                cb_fail("damaged Z80 CALL array descriptor");
            for (k = 0; k < arg->whole->dimensions; ++k)
                if (cb_guest_get16(p + 3 + 2 * (int32_t)k) != (int32_t)arg->whole->bounds[k])
                    cb_fail("damaged Z80 CALL array descriptor");
        }
#endif
        if (!arg->items) cb_guest_check_direct(arg);
        if (arg->owner && arg->type == 129) {
            for (k = 0; k < arg->count; ++k) {
                int32_t p = arg->base + 4 * (int32_t)k;
                int32_t data = arg->base + 4 * (int32_t)arg->count + 255 * (int32_t)k;
                if (cb_guest_get16(p + CB_GUEST_DATA) != data || cb_guest_load(p, CB_GUEST_CAPACITY, 1) != 255)
                    cb_fail("damaged ${cpu} CALL string descriptor");
            }
        }
    }
    for (i = 0; i < n; ++i) {
        cb_guest_arg *arg = args + i;
        int32_t width = cb_guest_width(arg->type);
        if (!arg->owner) continue;
#if CB_GUEST_Z80
        if (arg->header)
            for (int32_t p = arg->header; p < arg->base; ++p) cb_guest_store(p, 0, 1, 0);
#endif
        for (k = 0; k < arg->count; ++k)
            cb_guest_import_cell(&arg->items[k], arg->type, arg->base + width * (int32_t)k);
        for (k = 0; k < arg->count * (width + (arg->type == 129 ? 255 : 0)); ++k)
            cb_guest_store(arg->base, (int32_t)k, 1, 0);
    }
    for (i = 0; i <= 3 * n; ++i) cb_guest_store(0x600, i, 1, 0);
}
`;
}
