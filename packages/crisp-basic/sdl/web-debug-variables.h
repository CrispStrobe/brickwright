/* SPDX-License-Identifier: BSD-3-Clause */
/* Included by bbmain.c so the paused interpreter can use its own variable
 * layout and numeric loader. The browser only reads a published copy. */
VAR loadn(void *, unsigned char);

enum { DEBUG_VARIABLE_BYTES = 16384, DEBUG_VARIABLE_LIMIT = 256, DEBUG_STRING_BYTES = 48 };
static unsigned char debug_variables[DEBUG_VARIABLE_BYTES];
static uint32_t debug_variables_epoch, debug_variables_length;

struct debug_variable_output {
    size_t used;
    unsigned rows;
};

static void debug_variable_row(struct debug_variable_output *out, const char *name, const char *value)
{
    const size_t names = strlen(name), values = strlen(value);
    if (out->rows == DEBUG_VARIABLE_LIMIT || out->used + names + values + 2 > sizeof debug_variables) {
        debug_variables[0] = 1;
        return;
    }
    debug_variables[out->used++] = (unsigned char)names;
    debug_variables[out->used++] = (unsigned char)values;
    memcpy(debug_variables + out->used, name, names);
    out->used += names;
    memcpy(debug_variables + out->used, value, values);
    out->used += values;
    out->rows++;
}

static void debug_variable_string(char *value, const unsigned char *data, size_t length)
{
    static const char hex[] = "0123456789ABCDEF";
    *value++ = '"';
    const size_t shown = length < DEBUG_STRING_BYTES ? length : DEBUG_STRING_BYTES;
    for (size_t i = 0; i < shown; i++) {
        const unsigned char byte = data[i];
        if (byte < ' ' || byte > '~') {
            *value++ = '\\';
            *value++ = 'x';
            *value++ = hex[byte >> 4];
            *value++ = hex[byte & 15];
        } else {
            if (byte == '"' || byte == '\\') *value++ = '\\';
            *value++ = (char)byte;
        }
    }
    if (length > shown) {
        memcpy(value, "...", 3);
        value += 3;
    }
    *value++ = '"';
    *value = 0;
}

static void debug_dynamic_variable(struct debug_variable_output *out, unsigned bucket, heapptr node)
{
    const unsigned char *tail = (const unsigned char *)(uintptr_t)(node + 4);
    const size_t available = pfree - node - 4;
    const unsigned char *end = memchr(tail, 0, available < 64 ? available : 64);
    if (!end) { debug_variables[0] = 1; return; }
    const size_t length = end - tail;
    char name[67], value[DEBUG_STRING_BYTES * 4 + 6];
    name[0] = (char)('A' + bucket + (bucket >= 26 ? 4 : 0));
    memcpy(name + 1, tail, length);
    name[length + 1] = 0;
    const unsigned char last = length ? end[-1] : 0;
    if (last == '(' || last == '{') {
        name[length + 1] = last == '(' ? ')' : '}';
        name[length + 2] = 0;
        debug_variable_row(out, name, last == '(' ? "<array>" : "<structure>");
        return;
    }
    const unsigned char type = length ? getype((char *)end + 1) : 10;
    const unsigned char *data = end + 1;
    if ((size_t)(data - tail) + (type & TMASK) > available) {
        debug_variables[0] = 1;
        return;
    }
    if (type == 136) {
        const heapptr location = ULOAD(data);
        const unsigned int size = ULOAD(data + 4);
        if (size && (location < lomem || location > pfree || size > pfree - location)) {
            debug_variables[0] = 1;
            return;
        }
        debug_variable_string(value, (const unsigned char *)(uintptr_t)location, size);
    } else {
        const VAR number = loadn((void *)data, type);
        if (number.i.t == 0) snprintf(value, sizeof value, "%lld", number.i.n);
        else snprintf(value, sizeof value, "%.17g", (double)number.f);
    }
    debug_variable_row(out, name, value);
}

void crisp_web_debug_snapshot_variables(void)
{
    __atomic_add_fetch(&debug_variables_epoch, 1, __ATOMIC_ACQ_REL);
    struct debug_variable_output out = {1, 0};
    debug_variables[0] = 0;
    for (unsigned index = 0; index < 27; index++) {
        char name[] = {'@' + index, '%', 0}, value[32];
        if (index == 0) snprintf(value, sizeof value, "&%08X", (unsigned int)stavar[0]);
        else snprintf(value, sizeof value, "%d", stavar[index]);
        debug_variable_row(&out, name, value);
    }
    const size_t memory = (size_t)__builtin_wasm_memory_size(0) * 65536;
    unsigned remaining = 512;
    if (lomem >= (uintptr_t)userRAM && lomem <= pfree && pfree <= memory) {
        for (unsigned bucket = 0; bucket < 54; bucket++) {
            heapptr node = ULOAD(&dynvar[bucket]);
            while (node) {
                if (!remaining || node < lomem || node > pfree || pfree - node < 5) {
                    debug_variables[0] = 1;
                    break;
                }
                remaining--;
                debug_dynamic_variable(&out, bucket, node);
                node = ULOAD((const void *)(uintptr_t)node);
            }
        }
    } else {
        debug_variables[0] = 1;
    }
    __atomic_store_n(&debug_variables_length, out.used, __ATOMIC_RELAXED);
    __atomic_add_fetch(&debug_variables_epoch, 1, __ATOMIC_RELEASE);
}

EMSCRIPTEN_KEEPALIVE const unsigned char *crisp_sdl_debug_variables(void)
{
    return debug_variables;
}

EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_debug_variables_length(void)
{
    return __atomic_load_n(&debug_variables_length, __ATOMIC_ACQUIRE);
}

EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_debug_variables_epoch(void)
{
    return __atomic_load_n(&debug_variables_epoch, __ATOMIC_ACQUIRE);
}
