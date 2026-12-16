/* SPDX-License-Identifier: BSD-3-Clause
 * Development launcher. Captures and close-event injection are explicit
 * qualification options, not capabilities supplied to authored BASIC.
 */
#include "host.h"
#include <errno.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int number(const char *text, uint32_t maximum, uint32_t *result) {
    char *end;
    unsigned long value;
    if (!text[0] || text[0] < '0' || text[0] > '9') return -1;
    errno = 0;
    value = strtoul(text, &end, 10);
    if (errno || *end || !value || value > maximum) return -1;
    *result = (uint32_t)value;
    return 0;
}

int main(int argc, char **argv) {
    struct cb_sdl_app_options options;
    int i;
    memset(&options, 0, sizeof options);
    for (i = 1; i < argc; ++i) {
        const char *option = argv[i];
        uint32_t value;
        if (!strcmp(option, "--help")) {
            puts("CrispBASIC SDL renderer development executable\n"
                "  --title TEXT\n  --capture-vdu PATH\n  --capture-requests PATH\n"
                "  --snapshot PATH\n  --close-after-ms N\n  --close-on-request OP");
            return 0;
        }
        if (++i == argc) { fprintf(stderr, "Missing value for %s\n", option); return 64; }
        if (!strcmp(option, "--title")) options.title = argv[i];
        else if (!strcmp(option, "--capture-vdu")) options.capture_vdu = argv[i];
        else if (!strcmp(option, "--capture-requests")) options.capture_requests = argv[i];
        else if (!strcmp(option, "--snapshot")) options.snapshot = argv[i];
        else if (!strcmp(option, "--close-after-ms") && !number(argv[i], 86400000u, &value))
            options.close_after_ms = value;
        else if (!strcmp(option, "--close-on-request") && !strcmp(argv[i], "-1"))
            options.close_on_request = -1;
        else if (!strcmp(option, "--close-on-request") && !number(argv[i], 21u, &value) &&
                ((value >= 1 && value <= 16) || value == 21))
            options.close_on_request = (int32_t)value;
        else { fprintf(stderr, "Invalid option or value: %s\n", option); return 64; }
    }
    return cb_sdl_app_main(&options);
}
