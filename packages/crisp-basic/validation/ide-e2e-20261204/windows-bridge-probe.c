/* SPDX-License-Identifier: BSD-3-Clause */
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <windows.h>

static unsigned char vdu[256];
static size_t used;

static void output_byte(unsigned char byte) {
    if (used < sizeof vdu) vdu[used++] = byte;
}

int wmain(int argc, wchar_t **argv) {
    if (argc != 2) return 1;
    HMODULE library = LoadLibraryW(argv[1]);
    if (!library) { fprintf(stderr, "LoadLibraryW failed (%lu)\n", GetLastError()); return 2; }
    int (*start)(const char *, void (*)(unsigned char)) = (void *)GetProcAddress(library, "crispbasic_sdl_start");
    intptr_t (*wait_request)(void) = (void *)GetProcAddress(library, "crispbasic_sdl_wait");
    void (*flush)(void) = (void *)GetProcAddress(library, "crispbasic_sdl_flush");
    void (*reply)(int32_t, int32_t, const int32_t *, const char *, int32_t) =
        (void *)GetProcAddress(library, "crispbasic_sdl_reply");
    if (!start || !wait_request || !flush || !reply ||
        !SetEnvironmentVariableW(L"CRISPBASIC_IDE_PREFS", L"C:\\CI Profile\\Preferences") ||
        start("", output_byte)) return 3;
    int saw_input = 0;
    const ULONGLONG deadline = GetTickCount64() + 10000;
    while (GetTickCount64() < deadline) {
        const intptr_t address = wait_request();
        if (!address) continue;
        if (address < 0) {
            const char expected[] = "WINDOWS BRIDGE\r\nC:\\CI Profile\\Preferences\\";
            if (address != -8 || !saw_input || used < sizeof expected - 1 ||
                memcmp(vdu, expected, sizeof expected - 1)) return 4;
            puts("Compiled PE editor DLL transferred VDU bytes and the preferences path, handled input and returned BASIC status 7");
            return 0;
        }
        const int32_t *request = (const int32_t *)address;
        if (request[0] != 0x32474243) return 5;
        flush();
        if (request[2] == 3 && request[3] == 4 && request[5] == 0) {
            const int32_t key = 65;
            saw_input = 1;
            reply(0, 1, &key, "", 0);
        } else if (!request[2] && !request[3]) {
            reply(0, 0, NULL, "", 0);
        } else {
            fprintf(stderr, "Unexpected graphics operation %d\n", request[2]);
            return 6;
        }
    }
    return 7;
}
