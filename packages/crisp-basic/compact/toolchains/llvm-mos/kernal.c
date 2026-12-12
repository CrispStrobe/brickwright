/* kernal.c -- the two KERNAL calls of toolchains/hal/hal_c64.c for llvm-mos:
   the SDK's own wrappers (<cbm.h>, mos-platform/commodore). */
#include <cbm.h>
void k_chrout(unsigned char c) { cbm_k_chrout(c); }
unsigned char k_chrin(void) { return cbm_k_chrin(); }
