/* SPDX-License-Identifier: BSD-3-Clause
 * A single synchronous mailbox keeps borrowed callback buffers alive until
 * the main thread consumes them. No interpreter, dispatcher program, pipe,
 * detached worker or unbounded output queue is involved.
 */
#include "host.h"
#include "renderer.h"
#include "input.h"
#include "line-input.h"
#include "audio.h"
#include "crispbasic-app-host.h"
#include <SDL.h>
#include <inttypes.h>
#include <signal.h>
#include <stdio.h>
#include <string.h>
#include <sys/stat.h>

enum cb_command { CB_IDLE, CB_WRITE_BYTE, CB_REQUEST, CB_READ_BYTE };
struct cb_sdl_app {
    SDL_mutex *mutex;
    SDL_cond *reply;
    SDL_atomic_t cancelled, host_failed;
    Uint32 wake_event;
    Uint64 clock_origin, clock_frequency;
    int done, program_status;
    enum cb_command pending;
    uint8_t byte;
    int32_t operation, count, result_count, callback_status;
    const int32_t *args;
    int32_t *results;
    FILE *vdu_file, *request_file;
    uint64_t vdu_bytes, request_sequence;
    struct cb_sdl_input input;
    struct cb_sdl_line_input line_input;
    struct cb_sdl_audio *audio;
    Uint32 wait_started, wait_duration;
    int waiting;
    const struct cb_sdl_app_options *options;
};

static volatile sig_atomic_t interrupted;
static void interrupt_handler(int signal_number) { interrupted = signal_number; }

static void wake_display(struct cb_sdl_app *app) {
    SDL_Event event;
    SDL_zero(event);
    event.type = app->wake_event;
    /* A full SDL event queue cannot deadlock the mailbox: the main thread
     * also checks it after each bounded event pump and 8 ms timed wait. */
    (void)SDL_PushEvent(&event);
}

static int32_t cancel_requested(void *context) {
    return SDL_AtomicGet(&((struct cb_sdl_app *)context)->cancelled);
}

/* mutex is held by the worker. CondWait releases it while the display owns
 * the borrowed args/results. Cancellation also takes this mutex before
 * releasing a waiting callback, so it cannot race a renderer buffer access. */
static int32_t wait_for_display(struct cb_sdl_app *app) {
    int32_t status;
    wake_display(app);
    while (app->pending != CB_IDLE && !SDL_AtomicGet(&app->cancelled)) {
        if (SDL_CondWait(app->reply, app->mutex) != 0) {
            SDL_AtomicSet(&app->host_failed, 1);
            SDL_AtomicSet(&app->cancelled, 1);
            app->pending = CB_IDLE;
            break;
        }
    }
    status = SDL_AtomicGet(&app->cancelled) ? 255 : app->callback_status;
    app->args = NULL;
    app->results = NULL;
    SDL_UnlockMutex(app->mutex);
    return status;
}

static int32_t write_byte(void *context, uint8_t byte) {
    struct cb_sdl_app *app = context;
    SDL_LockMutex(app->mutex);
    if (SDL_AtomicGet(&app->cancelled)) {
        SDL_UnlockMutex(app->mutex);
        return 255;
    }
    app->byte = byte;
    app->pending = CB_WRITE_BYTE;
    return wait_for_display(app);
}

static int32_t read_input_byte(void *context, int32_t *byte) {
    struct cb_sdl_app *app = context;
    if (!byte) return 255;
    SDL_LockMutex(app->mutex);
    if (SDL_AtomicGet(&app->cancelled)) {
        SDL_UnlockMutex(app->mutex);
        return 255;
    }
    app->operation = -1; /* Capture-only identity, not a graphics ABI opcode. */
    app->args = NULL;
    app->count = 0;
    app->results = byte;
    app->result_count = 1;
    app->pending = CB_READ_BYTE;
    return wait_for_display(app);
}

static int32_t read_byte(void *context) {
    int32_t byte = -2;
    /* Retain the original table's contract. The normal launcher uses the
     * optional status-bearing input table to preserve catchable Escape. */
    return read_input_byte(context, &byte) == 0 ? byte : -2;
}

static uint32_t time_cs(void *context) {
    const struct cb_sdl_app *app = context;
    Uint64 elapsed = SDL_GetPerformanceCounter() - app->clock_origin;
    Uint64 whole = elapsed / app->clock_frequency;
    Uint64 remainder = elapsed % app->clock_frequency;
    return (uint32_t)(whole * 100u + remainder * 100u / app->clock_frequency);
}

static int32_t request(void *context, int32_t operation, const int32_t *args,
        int32_t count, int32_t *results, int32_t result_count) {
    struct cb_sdl_app *app = context;
    /* Validate before the diagnostic recorder or display can access memory.
     * The renderer independently validates each operation's exact shape. */
    if (count < 0 || count > (operation == 16 ? 65536 : operation == 8 ? 14 : operation == 7 ? 4 : 2) ||
            result_count < 0 || result_count > (operation == 5 ? 3 : 1) ||
            (count && !args) || (result_count && !results)) return 255;
    SDL_LockMutex(app->mutex);
    if (SDL_AtomicGet(&app->cancelled)) {
        SDL_UnlockMutex(app->mutex);
        return 255;
    }
    app->operation = operation;
    app->args = args;
    app->count = count;
    app->results = results;
    app->result_count = result_count;
    app->waiting = 0;
    app->pending = CB_REQUEST;
    return wait_for_display(app);
}

static int run_program(void *context) {
    struct cb_sdl_app *app = context;
    struct crispbasic_app_host host = {
        CRISPBASIC_APP_HOST_ABI_VERSION, sizeof host, app,
        write_byte, read_byte, time_cs, request
    };
    struct crispbasic_app_control control = {
        CRISPBASIC_APP_CONTROL_ABI_VERSION, sizeof control, app, cancel_requested
    };
    struct crispbasic_app_input input = {
        CRISPBASIC_APP_INPUT_ABI_VERSION, sizeof input, app, read_input_byte
    };
    int result = crispbasic_app_run_with_input(&host, &control, &input);
    SDL_LockMutex(app->mutex);
    app->program_status = result;
    app->done = 1;
    SDL_UnlockMutex(app->mutex);
    wake_display(app);
    return 0;
}

/* Called on the display thread with the mutex held, while borrowed request
 * buffers still belong to the blocked worker. */
static int record_request(struct cb_sdl_app *app, int status) {
    int32_t i;
    FILE *file = app->request_file;
    ++app->request_sequence;
    if (!file) return 0;
    fprintf(file, "{\"sequence\":%" PRIu64 ",\"vduBytes\":%" PRIu64
        ",\"operation\":%" PRId32 ",\"args\":[",
        app->request_sequence, app->vdu_bytes, app->operation);
    for (i = 0; i < app->count; ++i) {
        int32_t value = app->operation == 16 ?
            ((const unsigned char *)(const void *)app->args)[i] : app->args[i];
        fprintf(file, "%s%" PRId32, i ? "," : "", value);
    }
    fprintf(file, "],\"status\":%d,\"results\":[", status);
    if (!status) for (i = 0; i < app->result_count; ++i)
        fprintf(file, "%s%" PRId32, i ? "," : "", app->results[i]);
    fputs("]}\n", file);
    return ferror(file) ? -1 : 0;
}

static void cancel_program(struct cb_sdl_app *app) {
    SDL_LockMutex(app->mutex);
    if (!SDL_AtomicGet(&app->cancelled)) {
        if ((app->pending == CB_REQUEST || app->pending == CB_READ_BYTE) &&
                record_request(app, CRISPBASIC_APP_CANCELLED)) SDL_AtomicSet(&app->host_failed, 1);
        SDL_AtomicSet(&app->cancelled, 1);
        app->callback_status = 255;
        app->pending = CB_IDLE;
        SDL_CondBroadcast(app->reply);
    }
    SDL_UnlockMutex(app->mutex);
}

/* Line editor echo and authored output share ordering, renderer errors and
 * exact-byte capture. The editor is serviced only on the display thread. */
static int render_byte(void *context, uint8_t byte) {
    struct cb_sdl_app *app = context;
    int status = cb_sdl_renderer_write_byte(byte);
    if (status) return status;
    ++app->vdu_bytes;
    if (app->vdu_file && fputc(byte, app->vdu_file) == EOF) return -1;
    return 0;
}

static int line_flags(void *context) {
    (void)context;
    return cb_sdl_renderer_line_flags();
}

static int line_insert(void *context) {
    (void)context;
    return cb_sdl_renderer_line_insert();
}

static int service_input(struct cb_sdl_app *app, int *complete) {
    const struct cb_sdl_line_ops ops = {app, render_byte, line_flags, line_insert};
    int byte, key, status, count = 0;
    *complete = 1;
    if (cb_sdl_input_take_escape(&app->input)) {
        cb_sdl_audio_quiet(app->audio);
        cb_sdl_line_input_init(&app->line_input);
        return 17;
    }
    byte = cb_sdl_line_input_read(&app->line_input);
    if (byte >= 0) { app->results[0] = byte; return 0; }
    /* A bounded drain also keeps a pasted line from starving window close. */
    while (count++ < 255 && (key = cb_sdl_input_get(&app->input)) >= 0) {
        status = cb_sdl_line_input_feed(&app->line_input, (uint8_t)key, &ops);
        if (status < 0) {
            cb_sdl_line_input_init(&app->line_input);
            if (status == -2)
                fprintf(stderr, "CrispBASIC SDL: line input does not support history, screen copy or clipboard commands.\n");
            return 255;
        }
        if (status == 1) {
            byte = cb_sdl_line_input_read(&app->line_input);
            if (byte < 0) return 255;
            app->results[0] = byte;
            return 0;
        }
    }
    *complete = 0;
    return 0;
}

static void handle_event(struct cb_sdl_app *app, const SDL_Event *event) {
    if (event->type == SDL_AUDIODEVICEREMOVED && !event->adevice.iscapture &&
            cb_sdl_audio_device_removed(app->audio, event->adevice.which)) {
        fprintf(stderr, "CrispBASIC SDL audio: %s\n", cb_sdl_audio_error(app->audio));
        SDL_AtomicSet(&app->host_failed, 1);
        cancel_program(app);
    } else if (event->type == SDL_QUIT ||
            (event->type == SDL_WINDOWEVENT &&
             event->window.event == SDL_WINDOWEVENT_CLOSE &&
             event->window.windowID == SDL_GetWindowID(cb_sdl_renderer_window())))
        cancel_program(app);
    else {
        Uint32 window = SDL_GetWindowID(cb_sdl_renderer_window());
        if (event->type == SDL_WINDOWEVENT && event->window.windowID == window &&
                event->window.event == SDL_WINDOWEVENT_RESIZED)
            cb_sdl_renderer_resize(event->window.data1, event->window.data2);
        cb_sdl_input_event(&app->input, event, window);
    }
}

/* A pending input or timed request retains its borrowed buffers and the
 * worker's stack while the display keeps pumping events. Only this thread
 * reads keyboard state or starts/finishes a timeout. No SDL_Delay for a
 * positive timeout may block window close, presentation or input delivery.
 *
 * Pinned Linux BBCSDL converts centiseconds to a 32-bit millisecond value.
 * Use defined unsigned multiplication, including its wraparound, instead
 * of inheriting the reference's signed-overflow expression. */
static int service_request(struct cb_sdl_app *app, int *complete) {
    int key;
    *complete = 1;
    switch (app->operation) {
    case 3:
        if (app->count != 1 || app->result_count != 1 || app->args[0] < -255) return 255;
        break;
    case 4:
        if (app->count != 0 || app->result_count != 1) return 255;
        break;
    case 6:
        if (app->count != 1 || app->result_count != 0) return 255;
        break;
    default:
        break;
    }
    /* Escape remains a catchable BASIC error at a typed request boundary.
     * Operation 21 negotiates error reporting and must not consume it.
     * Window close is the separate, uncatchable controlled cancellation. */
    if (app->operation != 21 && cb_sdl_input_take_escape(&app->input)) {
        /* The pinned trap path quiets audio before delivering Escape.
         * Recovery must not inherit a full, indefinitely held sound queue. */
        cb_sdl_audio_quiet(app->audio);
        return 17;
    }
    if (app->operation >= 7 && app->operation <= 9) {
        int status = cb_sdl_audio_request(app->audio, app->operation,
            app->args, app->count, app->result_count);
        /* A full sound queue retains the producer's request while SDL's
         * callback consumes audio. Never wait here with the display or
         * mailbox locked: input, Escape and close must keep progressing. */
        if (status == -1) { *complete = 0; return 0; }
        return status;
    }
    if (app->operation == 3 && app->args[0] < 0) {
        app->results[0] = cb_sdl_input_held(&app->input, app->args[0]);
        return 0;
    }
    if (app->operation == 3 || app->operation == 4) {
        key = cb_sdl_input_get(&app->input);
        if (key >= 0) { app->results[0] = key; return 0; }
        if (app->operation == 4) { *complete = 0; return 0; }
    } else if (app->operation == 6) {
        if (app->args[0] < 0) { SDL_Delay(0); return 0; }
    } else {
        return cb_sdl_renderer_request(&app->input, app->operation, app->args, app->count,
            app->results, app->result_count);
    }
    if (!app->waiting) {
        app->wait_started = SDL_GetTicks();
        app->wait_duration = (Uint32)app->args[0] * 10u;
        /* WAIT 0 takes at least one timer tick; INKEY 0 is an immediate
         * queue poll. The same applies when a large duration wraps to 0. */
        if (app->operation == 6 && !app->wait_duration) app->wait_duration = 1;
        app->waiting = 1;
    }
    if ((Uint32)(SDL_GetTicks() - app->wait_started) < app->wait_duration) {
        *complete = 0;
    } else if (app->operation == 3) {
        app->results[0] = -1;
    }
    return 0;
}

static int inject_quit(struct cb_sdl_app *app) {
    SDL_Event event;
    SDL_zero(event);
    event.type = SDL_QUIT;
    if (SDL_PushEvent(&event) == 1) return 0;
    fprintf(stderr, "CrispBASIC SDL: could not queue close event: %s\n", SDL_GetError());
    SDL_AtomicSet(&app->host_failed, 1);
    cancel_program(app);
    return -1;
}

static int close_capture(FILE **file) {
    int result;
    if (!*file) return 0;
    result = fclose(*file);
    *file = NULL;
    return result;
}

static int distinct_captures(const struct cb_sdl_app_options *options) {
    const char *paths[3] = {options->capture_vdu, options->capture_requests, options->snapshot};
    int i, j;
    for (i = 0; i < 3; ++i) for (j = i + 1; j < 3; ++j) {
        struct stat left, right;
        if (!paths[i] || !paths[j]) continue;
        if (!strcmp(paths[i], paths[j]) ||
                (!stat(paths[i], &left) && !stat(paths[j], &right) &&
                 left.st_dev == right.st_dev && left.st_ino == right.st_ino)) {
            fprintf(stderr, "CrispBASIC SDL: capture and snapshot paths must name distinct files.\n");
            return 0;
        }
    }
    return 1;
}

int cb_sdl_app_main(const struct cb_sdl_app_options *options) {
    struct cb_sdl_app app;
    SDL_Thread *worker = NULL;
    Uint32 started, presented;
    void (*old_int)(int) = SIG_ERR, (*old_term)(int) = SIG_ERR;
    int initialized = 0, text_input_started = 0, close_sent = 0, exit_status = 70;
    memset(&app, 0, sizeof app);
    if (!options) return 70;
    app.options = options;
    if (!distinct_captures(options)) return 64;
    if (options->capture_vdu && !(app.vdu_file = fopen(options->capture_vdu, "wb"))) {
        perror("CrispBASIC SDL VDU capture"); goto cleanup;
    }
    /* Recheck after creation so different relative spellings of a previously
     * absent output cannot alias another capture or the final snapshot. */
    if (!distinct_captures(options)) { exit_status = 64; goto cleanup; }
    if (options->capture_requests && !(app.request_file = fopen(options->capture_requests, "wb"))) {
        perror("CrispBASIC SDL request capture"); goto cleanup;
    }
    if (!distinct_captures(options)) { exit_status = 64; goto cleanup; }
    /* The first extraction explicitly selects SDL's software renderer. GPU
     * driver parity and production package qualification are separate work. */
    if (cb_sdl_renderer_init(options->title ? options->title : "CrispBASIC compiled application", 1)) {
        fprintf(stderr, "CrispBASIC SDL: %s\n", cb_sdl_renderer_error()); goto cleanup;
    }
    initialized = 1;
    app.audio = cb_sdl_audio_create(0);
    if (!app.audio) {
        fprintf(stderr, "CrispBASIC SDL: cannot allocate audio state.\n"); goto cleanup;
    }
    app.mutex = SDL_CreateMutex();
    app.reply = SDL_CreateCond();
    app.wake_event = SDL_RegisterEvents(1);
    app.clock_frequency = SDL_GetPerformanceFrequency();
    app.clock_origin = SDL_GetPerformanceCounter();
    if (!app.mutex || !app.reply || app.wake_event == (Uint32)-1 || !app.clock_frequency) {
        fprintf(stderr, "CrispBASIC SDL bootstrap: %s\n", SDL_GetError()); goto cleanup;
    }
    cb_sdl_input_init(&app.input);
    cb_sdl_line_input_init(&app.line_input);
    SDL_StartTextInput();
    text_input_started = 1;
    interrupted = 0;
    old_int = signal(SIGINT, interrupt_handler);
    old_term = signal(SIGTERM, interrupt_handler);
    started = presented = SDL_GetTicks();
    worker = SDL_CreateThread(run_program, "crispbasic-app", &app);
    if (!worker) {
        fprintf(stderr, "CrispBASIC SDL worker: %s\n", SDL_GetError()); goto cleanup;
    }
    for (;;) {
        SDL_Event event;
        int done, events = 0, close_pending = 0;
#ifdef CRISPBASIC_SDL_APP_TEST_HOOK
        int32_t hook_operation = 0;
        uint64_t hook_sequence = 0;
        if (options->test_pump) {
            SDL_LockMutex(app.mutex);
            hook_operation = (app.pending == CB_REQUEST || app.pending == CB_READ_BYTE) ? app.operation : 0;
            hook_sequence = app.request_sequence + (hook_operation != 0);
            SDL_UnlockMutex(app.mutex);
            options->test_pump(options->test_context,
                SDL_GetWindowID(cb_sdl_renderer_window()), hook_operation, hook_sequence);
        }
#endif
        /* Bound the pump so a stream of window events cannot starve the
         * compiled program, its cancellation, or display presentation. */
        while (events++ < 128 && SDL_PollEvent(&event)) handle_event(&app, &event);
        if (interrupted) cancel_program(&app);
        if (!close_sent && options->close_after_ms &&
                (Uint32)(SDL_GetTicks() - started) >= options->close_after_ms) {
            close_sent = 1;
            inject_quit(&app);
            continue;
        }
        SDL_LockMutex(app.mutex);
        done = app.done;
        if (!done && !SDL_AtomicGet(&app.cancelled) && app.pending != CB_IDLE
#ifdef CRISPBASIC_SDL_APP_TEST_HOOK
                /* A worker can post an immediate INKEY after the hook's
                 * snapshot. Leave that request pending until the next
                 * event pump so its qualification events cannot arrive one
                 * request late. Normal builds have no hook or this guard. */
                && (!options->test_pump ||
                    (app.pending != CB_REQUEST && app.pending != CB_READ_BYTE) ||
                    (hook_operation == app.operation && hook_sequence == app.request_sequence + 1))
#endif
                ) {
            if (!close_sent && (app.pending == CB_REQUEST || app.pending == CB_READ_BYTE) && options->close_on_request &&
                    app.operation == options->close_on_request) {
                close_pending = 1;
            } else {
                int status, complete = 1, capture_failed = 0;
                if (app.pending == CB_WRITE_BYTE) {
                    status = render_byte(&app, app.byte);
                } else {
                    status = app.pending == CB_READ_BYTE ? service_input(&app, &complete) : service_request(&app, &complete);
                    if (complete && record_request(&app, status)) { capture_failed = 1; status = -1; }
                }
                if (app.vdu_file && ferror(app.vdu_file)) capture_failed = 1;
                if (complete) {
                    app.callback_status = status == 17 ? 17 : status ? 255 : 0;
                    app.pending = CB_IDLE;
                    app.waiting = 0;
                }
                if (status && status != 17) {
                    if (capture_failed) perror("CrispBASIC SDL capture write");
                    else fprintf(stderr, "CrispBASIC SDL provider: %s\n",
                        app.operation >= 7 && app.operation <= 9 ?
                            cb_sdl_audio_error(app.audio) : cb_sdl_renderer_error());
                    SDL_AtomicSet(&app.host_failed, 1);
                    SDL_AtomicSet(&app.cancelled, 1);
                }
                if (complete) SDL_CondBroadcast(app.reply);
            }
        }
        SDL_UnlockMutex(app.mutex);
        if (done) break;
        if (close_pending) {
            close_sent = 1;
            inject_quit(&app);
            continue;
        }
        if (!SDL_AtomicGet(&app.host_failed) && (Uint32)(SDL_GetTicks() - presented) >= 16u) {
            presented = SDL_GetTicks();
            if (cb_sdl_renderer_present()) {
                fprintf(stderr, "CrispBASIC SDL presentation: %s\n", cb_sdl_renderer_error());
                SDL_AtomicSet(&app.host_failed, 1);
                cancel_program(&app);
            }
        }
        if (SDL_WaitEventTimeout(&event, 8)) handle_event(&app, &event);
    }
    SDL_WaitThread(worker, NULL);
    worker = NULL;
    fprintf(stderr, "CrispBASIC SDL: program returned %d; worker joined before renderer shutdown.\n",
        app.program_status);
    if (!SDL_AtomicGet(&app.host_failed) && cb_sdl_renderer_present()) SDL_AtomicSet(&app.host_failed, 1);
    if (!SDL_AtomicGet(&app.host_failed) && options->snapshot && cb_sdl_renderer_snapshot(options->snapshot)) {
        fprintf(stderr, "CrispBASIC SDL snapshot: %s\n", cb_sdl_renderer_error());
        SDL_AtomicSet(&app.host_failed, 1);
    }
    exit_status = SDL_AtomicGet(&app.host_failed) ? 70 : app.program_status == CRISPBASIC_APP_CANCELLED ? 130 :
        app.program_status >= 0 && app.program_status <= 255 ? app.program_status : 70;
cleanup:
    if (worker) {
        cancel_program(&app);
        SDL_WaitThread(worker, NULL);
    }
    if (old_int != SIG_ERR) signal(SIGINT, old_int);
    if (old_term != SIG_ERR) signal(SIGTERM, old_term);
    /* Closing joins SDL's callback before freeing its owned queues/PCM;
     * the BASIC worker is already joined, and SDL video is still alive. */
    cb_sdl_audio_destroy(app.audio);
    if (text_input_started) SDL_StopTextInput();
    if (app.reply) SDL_DestroyCond(app.reply);
    if (app.mutex) SDL_DestroyMutex(app.mutex);
    if (initialized) cb_sdl_renderer_destroy();
    if (close_capture(&app.vdu_file)) { perror("CrispBASIC SDL VDU capture close"); exit_status = 70; }
    if (close_capture(&app.request_file)) { perror("CrispBASIC SDL request capture close"); exit_status = 70; }
    return exit_status;
}
