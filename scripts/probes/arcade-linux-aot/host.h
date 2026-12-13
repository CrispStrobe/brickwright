// SPDX-License-Identifier: BSD-3-Clause
#ifndef ARCADE_AOT_PROBE_HOST_H
#define ARCADE_AOT_PROBE_HOST_H

#include <stdint.h>

void game_background(int color);
void game_sprite(int width, int height, const unsigned char *pixels);
void game_position(int x, int y);
void game_move(int dx, int dy);
void game_tone(int hz, int milliseconds);

void arcade_start(void);
void arcade_tick(uint64_t millis);
void arcade_left(void);
void arcade_right(void);
void arcade_a(void);

#endif
