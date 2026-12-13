// SPDX-License-Identifier: BSD-3-Clause
#ifndef ARCADE_AOT_PROBE_HOST_H
#define ARCADE_AOT_PROBE_HOST_H

#include <stdbool.h>
#include <stdint.h>

void game_background(int color);
void game_sprite(unsigned slot, int width, int height, const unsigned char *pixels);
void game_destroy(unsigned slot);
void game_image(unsigned slot, int width, int height, const unsigned char *pixels);
bool game_overlaps(unsigned first, unsigned second);
void game_observe_overlap(unsigned first, unsigned second);
bool game_overlap_ready(void);
void game_position(unsigned slot, int x, int y);
void game_move(unsigned slot, int dx, int dy);
void game_tone(int hz, int milliseconds);

void arcade_start(void);
void arcade_tick(uint64_t millis);
void arcade_observe_overlap(void);
void arcade_overlap(void);
void arcade_left(void);
void arcade_right(void);
void arcade_a(void);

#endif
