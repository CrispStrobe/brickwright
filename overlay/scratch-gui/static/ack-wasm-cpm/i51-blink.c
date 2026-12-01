/* Blink an LED on P1.0 (any i51 platform, 11.0592 MHz).
 *
 *   ack -mstc12 -O -o blink.ihx blink.c
 *
 * BLINKS=0 (the default) blinks forever; a positive BLINKS toggles that
 * many times and exits, for the emulator check (scripts/i51-blink.py).
 * DELAY sets the loop count between toggles. */
#if defined(__stc15)
#include <stc15.h>
#elif defined(__stc89)
#include <stc89.h>
#elif defined(__stc15w)
#include <stc15w.h>
#elif defined(__mcs51)
#include <mcs51.h>
#else
#include <stc12.h>
#endif

#ifndef BLINKS
#define BLINKS 0
#endif
#ifndef DELAY
#if defined(__stc89) || defined(__mcs51)
#define DELAY 3200	/* the STC89 and a classic 8052 are 12T: about 0.35 s per toggle */
#else
#define DELAY 52000	/* about 0.35 s per toggle on the 1T STC12 at 11.0592 MHz */
#endif
#endif

static void delay(unsigned int n)
{
	volatile unsigned int i = n;
	while (i)
		i--;
}

int main(void)
{
	unsigned int count = 0;

	for (;;)
	{
		P1 ^= 0x01;
		delay(DELAY);
		if (BLINKS && ++count == BLINKS)
			return 0;
	}
}
