/* SPDX-License-Identifier: BSD-3-Clause
 * Narrow in-process renderer probe. BBCSDL's interpreter thread calls the
 * compiled program, which uses the existing display queue to reach SDL.
 * This probe admits only the operations measured by in-process-menu.mjs. */
#include <limits.h>
#include <stdint.h>
#include <unistd.h>
#include <string.h>

extern void oswrch(unsigned char);
extern void oscli(char *);
extern void getcsr(int *, int *);
extern int widths(unsigned char *, int);
extern int vtint(int, int);

void crispbasic_sdl_probe_vdu(unsigned char byte) {
    oswrch(byte);
}

int32_t crispbasic_sdl_probe_request(int32_t operation, const int32_t *args, int32_t count,
        int32_t *results, int32_t result_count) {
    if (result_count != 1) return -1;
    switch (operation) {
    case 2:
        if (count != 2) return -1;
        results[0] = vtint(args[0], args[1]);
        break;
    case 13:
        if (count != 0) return -1;
        getcsr(results, NULL);
        break;
    case 16:
        if (count < 0 || count > 65536) return -1;
        results[0] = widths((unsigned char *)(const void *)args, count);
        break;
    case 40: {
        char command[16];
        if (count < 0 || count >= (int)sizeof command - 1) return -1;
        memcpy(command, args, (size_t)count);
        command[count] = 0;
        if (strcmp(command, "REFRESH") && strcmp(command, "REFRESH OFF") && strcmp(command, "REFRESH ON"))
            return -1;
        command[count] = '\r';
        command[count + 1] = 0;
        getcsr(NULL, NULL);
        oscli(command);
        results[0] = 0;
        break;
    }
    case 42: {
        char cwd[PATH_MAX];
        // The probe runs in its original program directory. Keep that
        // directory check without routing through the mailbox.
        if (count < 0 || !getcwd(cwd, sizeof cwd) ||
            strlen(cwd) != (size_t)count || memcmp(cwd, args, (size_t)count)) return -1;
        results[0] = 0;
        break;
    }
    default:
        return -1;
    }
    return 0;
}
