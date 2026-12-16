/* SPDX-License-Identifier: BSD-3-Clause */
/* Written only by the BASIC thread and published with DEBUG_FINISHED. */
enum { PROFILE_MAX_LINES = 4096 };
typedef struct {
    uint32_t line_number, statements;
    double elapsed_ms;
} CrispProfileLine;
_Static_assert(sizeof(CrispProfileLine) == 16, "SDL web profile record layout");

static int profile_enabled, profile_limited, profile_mapped;
static uint32_t profile_count, profile_start, profile_end;
static uint32_t profile_offsets[PROFILE_MAX_LINES + 1];
static CrispProfileLine profile_lines[PROFILE_MAX_LINES];
static int profile_current = -1;
static double profile_started, profile_unattributed;

static void crisp_profile_map(uint32_t page)
{
    const unsigned char *program = (const unsigned char *)(uintptr_t)page;
    const size_t memory_end = (size_t)__builtin_wasm_memory_size(0) * 65536;
    if (page >= memory_end) {
        profile_limited = 1;
        return;
    }
    const size_t capacity = memory_end - page;
    uint32_t offset = 0;
    while (offset < capacity && program[offset]) {
        const unsigned int length = program[offset];
        if (profile_count == PROFILE_MAX_LINES || length < 4 ||
            length > capacity - offset || program[offset + length - 1] != 13) {
            profile_limited = 1;
            break;
        }
        profile_offsets[profile_count] = offset;
        profile_lines[profile_count].line_number = program[offset + 1] | (program[offset + 2] << 8);
        profile_count++;
        offset += length;
    }
    if (offset >= capacity) profile_limited = 1;
    profile_offsets[profile_count] = offset;
    profile_start = page;
    profile_end = offset;
    profile_mapped = 1;
}

static void crisp_profile_charge(double now)
{
    if (profile_current >= 0)
        profile_lines[profile_current].elapsed_ms += now - profile_started;
    else if (profile_started)
        profile_unattributed += now - profile_started;
    profile_started = now;
}

static void crisp_profile_statement(uint32_t page, uint32_t position)
{
    const double now = emscripten_get_now();
    int row = profile_current;
    crisp_profile_charge(now);
    if (!profile_mapped || page != profile_start || position >= profile_end) {
        profile_current = -1;
        return;
    }
    if (row < 0 || position < profile_offsets[row] || position >= profile_offsets[row + 1]) {
        uint32_t lo = 0, hi = profile_count;
        while (lo + 1 < hi) {
            const uint32_t mid = lo + (hi - lo) / 2;
            if (profile_offsets[mid] <= position) lo = mid;
            else hi = mid;
        }
        row = (int)lo;
    }
    profile_current = row;
    if (profile_lines[row].statements != UINT32_MAX) profile_lines[row].statements++;
    else profile_limited = 1;
}

EMSCRIPTEN_KEEPALIVE const CrispProfileLine *crisp_sdl_profile_records(void) { return profile_lines; }
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_profile_count(void) { return profile_count; }
EMSCRIPTEN_KEEPALIVE double crisp_sdl_profile_unattributed(void) { return profile_unattributed; }
EMSCRIPTEN_KEEPALIVE int crisp_sdl_profile_limited(void) { return profile_limited; }
EMSCRIPTEN_KEEPALIVE int crisp_sdl_profile_enabled(void) { return profile_enabled; }
