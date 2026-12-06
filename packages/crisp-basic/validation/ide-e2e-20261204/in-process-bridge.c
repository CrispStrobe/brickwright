/* SPDX-License-Identifier: BSD-3-Clause
 * Local experiment for the locked IDE builds. The compiled worker waits
 * while BBCSDL's interpreter thread services each request; SDL's display
 * thread remains owned by BBCSDL. The normal renderer stays isolated. */
#include <errno.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

extern int crispbasic_sdl_editor(int argc, char **argv);
extern void oswrch(unsigned char byte);

enum { CAPACITY = 65536, RESULT_WORDS = 16 };
static struct {
    int32_t magic, sequence, operation, length, vdu_length;
    unsigned char data[2 * CAPACITY];
} request;
static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t available = PTHREAD_COND_INITIALIZER;
static pthread_cond_t answered = PTHREAD_COND_INITIALIZER;
static unsigned char output[CAPACITY];
static size_t output_length;
static int ready, finished, exit_status;
static int32_t response_status, response_count, response[RESULT_WORDS];
static char program[4096], document[4096];

static int32_t exchange(int32_t operation, const void *payload, size_t length,
        int32_t *results, int32_t count) {
    pthread_mutex_lock(&lock);
    request.magic = 0x32474243;
    request.sequence++;
    request.operation = operation;
    request.length = (int32_t)length;
    request.vdu_length = (int32_t)output_length;
    if (length) memcpy(request.data, payload, length);
    if (output_length) memcpy(request.data + length, output, output_length);
    output_length = 0;
    ready = 1;
    pthread_cond_signal(&available);
    while (ready) pthread_cond_wait(&answered, &lock);
    int32_t status = response_status;
    if (status == -17 && response_count == 0) status = 17;
    else if (status != 0 || count != response_count) status = -1;
    else if (count) memcpy(results, response, (size_t)count * sizeof(*results));
    pthread_mutex_unlock(&lock);
    return status;
}

static int flush_output(void) {
    if (!output_length) return 0;
    return exchange(0, NULL, 0, NULL, 0);
}

void crispbasic_sdl_worker_exit(int code) {
    if (flush_output() < 0 && code == 0) code = 1;
    pthread_mutex_lock(&lock);
    exit_status = code & 255;
    finished = 1;
    pthread_cond_signal(&available);
    pthread_mutex_unlock(&lock);
    pthread_exit(NULL);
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

static void *run_editor(void *unused) {
    (void)unused;
    char *args[] = {program, document[0] ? "-t" : NULL, document[0] ? document : NULL, NULL};
    crispbasic_sdl_worker_exit(crispbasic_sdl_editor(document[0] ? 3 : 1, args));
    return NULL;
}

int crispbasic_sdl_start(const char *directory) {
    const char *entry = getenv("CRISPBASIC_IN_PROCESS_DOCUMENT");
    const int length = snprintf(program, sizeof program, "%seditor.dylib", directory);
    if (length < 0 || (size_t)length >= sizeof program) return ENAMETOOLONG;
    if (entry && strlen(entry) >= sizeof document) return ENAMETOOLONG;
    if (entry) strcpy(document, entry);
    pthread_attr_t attributes;
    pthread_t worker;
    int error = pthread_attr_init(&attributes);
    if (error) return error;
    error = pthread_attr_setstacksize(&attributes, 8U << 20);
    if (!error) error = pthread_attr_setdetachstate(&attributes, PTHREAD_CREATE_DETACHED);
    if (!error) error = pthread_create(&worker, &attributes, run_editor, NULL);
    pthread_attr_destroy(&attributes);
    return error;
}

intptr_t crispbasic_sdl_wait(void) {
    pthread_mutex_lock(&lock);
    if (!ready && !finished) {
        const struct timespec period = {0, 1000000};
        pthread_cond_timedwait_relative_np(&available, &lock, &period);
    }
    const intptr_t next = ready ? (intptr_t)&request : finished ? -1 - exit_status : 0;
    pthread_mutex_unlock(&lock);
    return next;
}

void crispbasic_sdl_reply(int32_t status, int32_t count, const int32_t *values,
        const char *message, int32_t message_length) {
    pthread_mutex_lock(&lock);
    if (ready) {
        if (status != 0 && status != -17)
            fprintf(stderr, "In-process SDL operation %d: %.*s (error %d)\n",
                request.operation, (int)message_length, message, status);
        response_status = count >= 0 && count <= RESULT_WORDS ? status : -1;
        response_count = count >= 0 && count <= RESULT_WORDS ? count : 0;
        if (response_count) memcpy(response, values, (size_t)response_count * sizeof(*values));
        ready = 0;
        pthread_cond_signal(&answered);
    }
    pthread_mutex_unlock(&lock);
}

void crispbasic_sdl_flush(void) {
    // The renderer may call this again when BASIC handles Escape after SYS.
    const int32_t length = request.vdu_length;
    request.vdu_length = 0;
    for (int32_t i = 0; i < length; i++) oswrch(request.data[request.length + i]);
}
