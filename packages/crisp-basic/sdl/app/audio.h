/* SPDX-License-Identifier: BSD-3-Clause */
#ifndef CRISPBASIC_APP_SDL_AUDIO_H
#define CRISPBASIC_APP_SDL_AUDIO_H

#include <stddef.h>
#include <stdint.h>

/* A separately owned BBC sound engine. All public calls belong to the SDL
 * display thread. The live device callback touches only this engine, never
 * the compiled worker, renderer or host mailbox. Destroy it after the BASIC
 * worker has joined and before SDL_Quit/renderer teardown.
 *
 * Offline instances expose the exact same PCM generator without opening an
 * SDL device. They are for deterministic qualification; a production host
 * must create a live instance (offline == 0).
 */
struct cb_sdl_audio;

enum {
    CB_SDL_AUDIO_PENDING = -1,
    CB_SDL_AUDIO_ERROR = 255,
    CB_SDL_AUDIO_RATE = 44100,
    CB_SDL_AUDIO_CHANNELS = 2,
    CB_SDL_AUDIO_BLOCK_BYTES = 441 * 2 * 2 * 5
};

/* Allocates owned tables/state only. The SDL audio subsystem and device are
 * acquired lazily by the first nonignored SOUND, so graphics-only programs
 * do not require an audio driver. NULL indicates allocation failure. */
struct cb_sdl_audio *cb_sdl_audio_create(int offline);

/* Direct host graphics operations: SOUND 7 (4 arguments), ENVELOPE 8 (14),
 * SOUND OFF 9 (0); each expects zero results. Returns 0 on success, -1 if a
 * SOUND queue is full, or 255 on malformed requests/unsupported levels/device
 * failure. Pending calls publish nothing and can be retried while the main
 * thread continues processing events. Device failure never becomes silence.
 *
 * Channel, amplitude, pitch/duration and ENVELOPE parameters use the pinned
 * 16-/8-bit narrowing. Fixed amplitudes below -15 and signed envelope level
 * targets below zero are refused before mutation: the reference can read
 * outside its amplitude table for those values.
 */
int cb_sdl_audio_request(struct cb_sdl_audio *audio, int32_t operation,
                        const int32_t *args, int32_t count,
                        int32_t result_count);

/* Pull interleaved stereo signed-16 little-endian PCM at 44,100 Hz from an
 * offline instance. Any byte count is allowed, including split samples.
 * A closed engine fills the output with zeros; pulls do not start playback. Live
 * instances reject this call so it cannot race their SDL callback. */
int cb_sdl_audio_render(struct cb_sdl_audio *audio, uint8_t *pcm, size_t bytes);

/* Call only for an SDL output-device removal event. Returns 1 if it belongs
 * to this engine, closes it and records a fatal device error. The host must
 * then cancel/wake its pending worker; an unconsumed full queue cannot drain
 * after its callback disappears. Unrelated or already closed IDs return 0. */
int cb_sdl_audio_device_removed(struct cb_sdl_audio *audio, uint32_t device_id);
#ifdef CRISPBASIC_SDL_APP_TEST_HOOK
/* Qualification-only ownership probe; absent from production objects. */
uint32_t cb_sdl_audio_device_for_test(const struct cb_sdl_audio *audio);
#endif

/* Close joins the SDL callback, discards pending PCM/notes and resets the
 * pinned quiet state. Envelope definitions and noise/envelope phases remain
 * available for a later SOUND. These calls are safe on NULL. */
void cb_sdl_audio_quiet(struct cb_sdl_audio *audio);
void cb_sdl_audio_destroy(struct cb_sdl_audio *audio);
const char *cb_sdl_audio_error(const struct cb_sdl_audio *audio);

#endif
