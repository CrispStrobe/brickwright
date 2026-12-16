/* SPDX-License-Identifier: BSD-3-Clause
 * Local experiment for the locked IDE builds. The compiled worker waits
 * while BBCSDL's interpreter thread services each request; SDL's display
 * thread remains owned by BBCSDL. The normal renderer stays isolated. */
#ifdef __linux__
#define _POSIX_C_SOURCE 200809L
#endif
#include <errno.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifdef __linux__
#include <spawn.h>
#include <sys/wait.h>
extern char **environ;
#endif

extern int crispbasic_sdl_editor(int argc, char **argv);
#ifdef _WIN32
#ifndef _WIN32_WINNT
#define _WIN32_WINNT 0x0601
#endif
#include <windows.h>
#include <process.h>
#define BRIDGE_API __declspec(dllexport)
static void (*oswrch)(unsigned char);
static SRWLOCK lock = SRWLOCK_INIT;
static CONDITION_VARIABLE available = CONDITION_VARIABLE_INIT;
static CONDITION_VARIABLE answered = CONDITION_VARIABLE_INIT;
static void lock_bridge(void) { AcquireSRWLockExclusive(&lock); }
static void unlock_bridge(void) { ReleaseSRWLockExclusive(&lock); }
#else
#include <pthread.h>
#include <time.h>
#define BRIDGE_API
extern void oswrch(unsigned char byte);
static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t available = PTHREAD_COND_INITIALIZER;
static pthread_cond_t answered = PTHREAD_COND_INITIALIZER;
static void lock_bridge(void) { pthread_mutex_lock(&lock); }
static void unlock_bridge(void) { pthread_mutex_unlock(&lock); }
#endif

enum { CAPACITY = 65536, RESULT_WORDS = 16 };
static struct {
    int32_t magic, sequence, operation, length, vdu_length;
    unsigned char data[2 * CAPACITY];
} request;
static unsigned char output[CAPACITY];
static size_t output_length;
static int ready, finished, exit_status;
static int32_t response_status, response_count, response[RESULT_WORDS];
static char program[4096], document[4096];

#ifdef __linux__
struct launched_program {
    pid_t pid;
    struct launched_program *next;
};
static struct launched_program *launched;

/* These calls are confined to BBCSDL's interpreter thread. Reap only
 * children started here; the interpreter may also be waiting in OSCLI. */
static void reap_programs(void) {
    struct launched_program **link = &launched;
    while (*link) {
        struct launched_program *child = *link;
        pid_t status = waitpid(child->pid, NULL, WNOHANG);
        if (status > 0 || (status < 0 && errno == ECHILD)) {
            *link = child->next;
            free(child);
        } else {
            link = &child->next;
        }
    }
}

BRIDGE_API int crispbasic_sdl_run_document(char *runner, char *filename) {
    struct launched_program *child = malloc(sizeof *child);
    if (!child) return ENOMEM;
    char *args[] = {runner, filename, NULL};
    int status = posix_spawn(&child->pid, runner, NULL, NULL, args, environ);
    if (status) {
        free(child);
        return status;
    }
    child->next = launched;
    launched = child;
    return 0;
}
#endif

static int32_t exchange(int32_t operation, const void *payload, size_t length,
        int32_t *results, int32_t count) {
    lock_bridge();
    request.magic = 0x32474243;
    request.sequence++;
    request.operation = operation;
    request.length = (int32_t)length;
    request.vdu_length = (int32_t)output_length;
    if (length) memcpy(request.data, payload, length);
    if (output_length) memcpy(request.data + length, output, output_length);
    output_length = 0;
    ready = 1;
#ifdef _WIN32
    WakeConditionVariable(&available);
    while (ready) SleepConditionVariableSRW(&answered, &lock, INFINITE, 0);
#else
    pthread_cond_signal(&available);
    while (ready) pthread_cond_wait(&answered, &lock);
#endif
    int32_t status = response_status;
    if (status == -17 && response_count == 0) status = 17;
    else if (status != 0 || count != response_count) status = -1;
    else if (count) memcpy(results, response, (size_t)count * sizeof(*results));
    unlock_bridge();
    return status;
}

static int flush_output(void) {
    if (!output_length) return 0;
    return exchange(0, NULL, 0, NULL, 0);
}

void crispbasic_sdl_worker_exit(int code) {
    if (flush_output() < 0 && code == 0) code = 1;
    lock_bridge();
    exit_status = code & 255;
    finished = 1;
#ifdef _WIN32
    WakeConditionVariable(&available);
    unlock_bridge();
    _endthreadex(0);
#else
    pthread_cond_signal(&available);
    unlock_bridge();
    pthread_exit(NULL);
#endif
}

void crispbasic_sdl_vdu(unsigned char byte) {
    if (output_length == sizeof output && flush_output() < 0)
        crispbasic_sdl_worker_exit(1);
    output[output_length++] = byte;
}

int32_t crispbasic_sdl_request(int32_t operation, const int32_t *args, int32_t count,
        int32_t *results, int32_t result_count) {
    if (count < 0 || result_count < 0 || result_count > RESULT_WORDS) return -1;
    const int bytes = operation == 16 || operation == 20 || operation == 22 || operation == 40 ||
        operation == 42 || operation == 52 || operation == 80;
    const size_t length = (size_t)count * (bytes ? 1 : sizeof(int32_t));
    if (length > CAPACITY || (length && !args) || (result_count && !results)) return -1;
    // Send Escape control and trap changes separately so a VDU interruption
    // stays pending until the renderer applies that operation's own rules.
    if ((operation <= 0 || operation == 21 || operation == 23) && flush_output() < 0) return -1;
    return exchange(operation, args, length, results, result_count);
}

#ifdef _WIN32
static unsigned __stdcall run_editor(void *unused) {
#else
static void *run_editor(void *unused) {
#endif
    (void)unused;
    char *args[] = {program, document[0] ? "-t" : NULL, document[0] ? document : NULL, NULL};
    crispbasic_sdl_worker_exit(crispbasic_sdl_editor(document[0] ? 3 : 1, args));
#ifdef _WIN32
    return 0;
#else
    return NULL;
#endif
}

#ifdef _WIN32
BRIDGE_API int crispbasic_sdl_start(const char *directory, void (*output_byte)(unsigned char)) {
    if (!output_byte || oswrch) return EINVAL;
#else
BRIDGE_API int crispbasic_sdl_start(const char *directory) {
#endif
    const char *entry = getenv("CRISPBASIC_IN_PROCESS_DOCUMENT");
#ifdef _WIN32
    const int length = snprintf(program, sizeof program, "%seditor.dll", directory);
#elif defined(__linux__)
    const int length = snprintf(program, sizeof program, "%seditor.so", directory);
#else
    const int length = snprintf(program, sizeof program, "%seditor.dylib", directory);
#endif
    if (length < 0 || (size_t)length >= sizeof program) return ENAMETOOLONG;
    if (entry && strlen(entry) >= sizeof document) return ENAMETOOLONG;
    if (entry) strcpy(document, entry);
#ifdef _WIN32
    oswrch = output_byte;
    const uintptr_t worker = _beginthreadex(NULL, 8U << 20, run_editor, NULL, STACK_SIZE_PARAM_IS_A_RESERVATION, NULL);
    if (!worker) { oswrch = NULL; return errno ? errno : EAGAIN; }
    CloseHandle((HANDLE)worker);
    return 0;
#else
    pthread_attr_t attributes;
    pthread_t worker;
    int error = pthread_attr_init(&attributes);
    if (error) return error;
    error = pthread_attr_setstacksize(&attributes, 8U << 20);
    if (!error) error = pthread_attr_setdetachstate(&attributes, PTHREAD_CREATE_DETACHED);
    if (!error) error = pthread_create(&worker, &attributes, run_editor, NULL);
    pthread_attr_destroy(&attributes);
    return error;
#endif
}

BRIDGE_API intptr_t crispbasic_sdl_wait(void) {
    lock_bridge();
    if (!ready && !finished) {
#ifdef _WIN32
        SleepConditionVariableSRW(&available, &lock, 1, 0);
#elif defined(__linux__)
        reap_programs();
        struct timespec deadline;
        if (clock_gettime(CLOCK_REALTIME, &deadline) == 0) {
            deadline.tv_nsec += 1000000;
            if (deadline.tv_nsec >= 1000000000) {
                deadline.tv_sec++;
                deadline.tv_nsec -= 1000000000;
            }
            pthread_cond_timedwait(&available, &lock, &deadline);
        }
#else
        const struct timespec period = {0, 1000000};
        pthread_cond_timedwait_relative_np(&available, &lock, &period);
#endif
    }
    const intptr_t next = ready ? (intptr_t)&request : finished ? -1 - exit_status : 0;
    unlock_bridge();
    return next;
}

BRIDGE_API void crispbasic_sdl_reply(int32_t status, int32_t count, const int32_t *values,
        const char *message, int32_t message_length) {
    lock_bridge();
    if (ready) {
        if (status != 0 && status != -17)
            fprintf(stderr, "In-process SDL operation %d: %.*s (error %d)\n",
                request.operation, (int)message_length, message, status);
        response_status = count >= 0 && count <= RESULT_WORDS ? status : -1;
        response_count = count >= 0 && count <= RESULT_WORDS ? count : 0;
        if (response_count) memcpy(response, values, (size_t)response_count * sizeof(*values));
        ready = 0;
#ifdef _WIN32
        WakeConditionVariable(&answered);
#else
        pthread_cond_signal(&answered);
#endif
    }
    unlock_bridge();
}

BRIDGE_API void crispbasic_sdl_flush(void) {
    // The renderer may call this again when BASIC handles Escape after SYS.
    const int32_t length = request.vdu_length;
    request.vdu_length = 0;
    for (int32_t i = 0; i < length; i++) oswrch(request.data[request.length + i]);
}
