/* hal_fw.c -- CPC HAL on the firmware jumpblock, for the firmware-hosted
   build (build.sh cpc-fw): Open CPC firmware, or any CPC firmware with the
   documented entries, in the lower ROM; CrispBASIC Compact as a foreground
   ROM in upper slot 0 (hot core) plus slot 1 (cold code) and slot 2
   (machine keywords). The jumpblock
   calls themselves are in fw.s; this file has what is easier in C.
   Common code (RAM, see crt0_fw.s). */
#include "cbasic.h"

u8 fw_sound_queue(u8 *block);   /* fw.s: SOUND QUEUE, 1 = queued */
void fw_envelope(u8 *req);      /* fw.s: SOUND AMPL / TONE ENVELOPE */

/* SOUND QUEUE takes a 9-byte block: channels (and the rendezvous, hold and
   flush bits), amplitude envelope, tone envelope, tone period (2), noise
   period, volume, duration (2, 1/100 s; 0 = the amplitude envelope's
   length, < 0 = that envelope repeated). The firmware refuses (carry clear)
   while a named channel's queue is full: wait. */
void hal_sound_env(u8 channel, u16 period, s16 duration, u8 volume, u8 env, u8 ent, u8 noise)
{
    static u8 block[9];
    block[0] = channel;
    block[1] = env;
    block[2] = ent;
    block[3] = (u8)period;
    block[4] = (u8)(period >> 8);
    block[5] = noise;
    block[6] = volume;
    block[7] = (u8)duration;
    block[8] = (u8)((u16)duration >> 8);
    while (!fw_sound_queue(block)) ;
}

/* ENV / ENT: the 16 bytes go to the firmware as they are */
void hal_envelope(u8 tone, u8 n, const u8 *data)
{
    static u8 req[18];
    u8 i;
    req[0] = tone;
    req[1] = n;
    for (i = 0; i < 16; i++) req[i + 2] = data[i];
    fw_envelope(req);
}

#ifdef HAL_HAS_PEEKPOKE
u8 fw_peek(u16 addr);          /* fw.s: RAM under the ROMs */
u8 hal_peek(u16 addr) { return fw_peek(addr); }
void hal_poke(u16 addr, u8 v)   /* writes always reach RAM; not Compact's own */
{
#ifdef HAL_HAS_LOCO
    if (hal_owned(addr, 1)) error(E_MEM);
#endif
    *(u8 *)addr = v;
}
#endif

void main(void)
{
#ifdef HAL_HAS_LOCO
    hal_symbol_after(240);      /* the start-up state: characters 240-255 user-defined */
#endif
    basic_main();               /* returns only at end of input: never here */
    for (;;) hal_getc();
}
