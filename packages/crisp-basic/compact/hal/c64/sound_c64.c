/* sound_c64.c -- SOUND, ENV and ENT on the SID (HAL_HAS_SOUND,
   HAL_HAS_ENVELOPES).

   Channel bits 1/2/4 (the CPC's A/B/C) are SID voices 1/2/3. A tone is a
   pulse wave at 50% duty (the square wave of the CPC's sound chip); a
   noise period 1-31 plays the SID's noise waveform instead. The tone period
   is the CPC's: f = 1 MHz / (16 * period) = 62500 / period Hz, which on a
   PAL SID (985,248 Hz clock, f = F * clock / 2^24) is the frequency register
   F = 62500 * 2^24 / 985248 / period = 1064276 / period (an NTSC machine
   plays 3.8% sharp). Period 0 is silence; periods below 17 play the highest
   SID frequency. The noise generator shifts 16 times per oscillator cycle,
   so noise period n (62500 / n shifts per second, as on the CPC) is
   F = 1064276 / 16 / n = 66517 / n.

   Volume 0-15 is the voice's sustain level (attack and decay the fastest,
   the master volume 15), so the three voices keep their own volumes. The
   SID's envelope only decays towards a lower sustain level, so a volume
   step upwards gates the voice again: it rises in 2 ms to full level and
   decays in 6 ms to the new one.

   Envelopes (ENV / ENT, the CPC firmware's layout, see hal.h) run in the
   KERNAL's 60 Hz interrupt, in steps of 1/100 s (a pause of 0 is 256):
   - amplitude envelope: sections of (steps, step size, pause): the volume
     changes by the step size (modulo 16) each step; a step count of 0 sets
     the volume to the step size. A hardware section (=shape,period) maps
     the sound chip's envelope shape to the SID's own envelope: falling
     shapes (0-3, 8-11) decay, rising ones (4-7, 12-15) attack, at the SID
     rate nearest to one cycle of the CPC envelope (period x 256 us); 11 and
     13 end at full volume, the others at 0. Envelope 0 is a constant volume
     for 2 s.
   - tone envelope: sections of (steps, step size, pause): the period changes
     by the step size (12 bits); &F0+n sets the period to n*256 + step size.
     A tone envelope defined with a negative number repeats.
   - duration: > 0 in 1/100 s (the envelopes run and then hold), 0 = as long
     as the amplitude envelope, < 0 = that envelope repeated -duration times.
   Like the CPC firmware's queue of one, SOUND waits while a voice it names
   is still playing (bit 128, flush, starts the sound at once); the
   rendezvous and hold bits are ignored.

   The voices, envelopes and the interrupt are in sound.s; this file passes
   SOUND's arguments to it and stores ENV / ENT. While no voice plays the
   interrupt costs a few cycles. */
#include <string.h>
#include <6502.h>
#include "cbasic.h"

extern volatile u8 snd_busy;                /* sound.s: bit v, voice v plays */
extern struct {
    u8 ch; u16 per; s16 dur; u8 vol, env, ent, noise;
} snd_req;
extern u8 snd_envs[2][15][16];              /* ENV 1-15, ENT 1-15 */
void snd_start(void);

void hal_envelope(u8 tone, u8 n, const u8 *data)
{
    SEI();                                  /* may be in use by a voice */
    memcpy(snd_envs[tone][n - 1], data, 16);
    CLI();
}

void hal_sound_env(u8 channel, u16 period, s16 duration, u8 volume, u8 env, u8 ent, u8 noise)
{
    if (!(channel & 0x80))                  /* not flush: wait for the voices */
        while (snd_busy & channel & 7) ;
    snd_req.ch = channel;
    snd_req.per = period;
    snd_req.dur = duration;
    snd_req.vol = volume;
    snd_req.env = env;
    snd_req.ent = ent;
    snd_req.noise = noise;
    snd_start();
}
