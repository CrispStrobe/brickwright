/* SPDX-License-Identifier: BSD-3-Clause */
#ifndef __USE_MINGW_ANSI_STDIO
#define __USE_MINGW_ANSI_STDIO 1
#endif
#include <stdlib.h>

/* Include the CRT declarations before redirecting the generated worker's exit. */
void crispbasic_sdl_worker_exit(int code) __attribute__((noreturn));
#define exit crispbasic_sdl_worker_exit
