/* SPDX-License-Identifier: BSD-3-Clause
 * Relocatable .app launcher. Runtime and resource files stay outside the
 * launcher image; macOS packaging seals them in the complete app signature. */
#define _DARWIN_C_SOURCE
#include <mach-o/dyld.h>
#include <sys/wait.h>
#include <errno.h>
#include <limits.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include "launch-entry.h"
static volatile sig_atomic_t child_pid;
static void forward_signal(int signal) { if (child_pid > 0) kill(child_pid, signal); }
int main(int argc, char **argv) {
    char executable[PATH_MAX], canonical[PATH_MAX], runtime[PATH_MAX], source[PATH_MAX], metadata[PATH_MAX], descriptor[PATH_MAX];
    char entry[CRISP_SDL_ENTRY_CAPACITY];
    int binary = 0;
    uint32_t length = sizeof(executable);
    if (_NSGetExecutablePath(executable, &length) || !realpath(executable, canonical)) return 125;
    char *slash = strrchr(canonical, '/'); if (!slash) return 125; *slash = 0;
    if (snprintf(runtime, sizeof(runtime), "%s/bbcsdl", canonical) >= (int)sizeof(runtime) ||
        snprintf(source, sizeof(source), "%s/../Resources/program/main.bas", canonical) >= (int)sizeof(source) ||
        snprintf(metadata, sizeof(metadata), "%s/../Resources/bundle.json", canonical) >= (int)sizeof(metadata)) return 125;
    if (argc == 2 && !strcmp(argv[1], "--bundle-info")) {
        FILE *file = fopen(metadata, "rb"); if (!file) return 125;
        int c; while ((c = fgetc(file)) != EOF) putchar(c);
        int result = ferror(file) ? 125 : 0; fclose(file); return result;
    }
    if (snprintf(descriptor, sizeof(descriptor), "%s/../Resources/crispbasic/entrypoint", canonical) >= (int)sizeof(descriptor)) return 125;
    FILE *entry_file = fopen(descriptor, "rb");
    if (entry_file) {
        int valid = crisp_sdl_read_entry(entry_file, entry, sizeof(entry));
        fclose(entry_file);
        if (!valid || snprintf(source, sizeof(source), "%s/../Resources/%s", canonical, entry + 8) >= (int)sizeof(source)) return 125;
        binary = 1;
    } else if (errno != ENOENT) return 125;
    char resolved_source[PATH_MAX];
    if (!realpath(source, resolved_source) || strlen(resolved_source) > 240) {
        fprintf(stderr, "CrispBASIC: .app path is too long for the pinned SDL host\n"); return 125;
    }
    char *cwd = getcwd(NULL, 0), **arguments = calloc((size_t)argc + 2, sizeof(char *));
    if (!cwd || !arguments) { free(cwd); free(arguments); return 125; }
    arguments[0] = runtime; arguments[1] = resolved_source;
    for (int i = 1; i < argc; ++i) arguments[i + 1] = argv[i];
    /* Keep forwarded signals blocked until the parent publishes the PID
     * and the child restores the default handlers. */
    sigset_t forwarded, original_mask;
    sigemptyset(&forwarded);
    sigaddset(&forwarded, SIGINT);
    sigaddset(&forwarded, SIGTERM);
    sigaddset(&forwarded, SIGHUP);
    if (sigprocmask(SIG_BLOCK, &forwarded, &original_mask)) { free(arguments); free(cwd); return 125; }
    struct sigaction action = {0}; action.sa_handler = forward_signal; sigemptyset(&action.sa_mask);
    sigaction(SIGINT, &action, NULL); sigaction(SIGTERM, &action, NULL); sigaction(SIGHUP, &action, NULL);
    pid_t child = fork();
    if (!child) {
        signal(SIGINT, SIG_DFL); signal(SIGTERM, SIG_DFL); signal(SIGHUP, SIG_DFL);
        sigprocmask(SIG_SETMASK, &original_mask, NULL);
        if (binary) unsetenv("CRISP_BASIC_SOURCE");
        else setenv("CRISP_BASIC_SOURCE", resolved_source, 1);
        setenv("CRISP_BASIC_PROGRAM_PATH", resolved_source, 1);
        setenv("CRISP_BASIC_BATCH", "1", 1); setenv("CRISP_BASIC_CWD", cwd, 1);
        execv(runtime, arguments); perror("CrispBASIC SDL runtime"); _exit(126);
    }
    free(arguments); free(cwd);
    if (child > 0) child_pid = child;
    sigprocmask(SIG_SETMASK, &original_mask, NULL);
    if (child < 0) return 125;
    int status;
    while (waitpid(child, &status, 0) < 0) if (errno != EINTR) return 125;
    child_pid = 0; return WIFEXITED(status) ? WEXITSTATUS(status) : 128 + WTERMSIG(status);
}
