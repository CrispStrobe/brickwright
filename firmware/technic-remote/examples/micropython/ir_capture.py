"""Capture demodulated IR on GPIO14. Run capture() and press one handset key.

Do not infer the carrier frequency from this envelope. Check the handset
carrier separately. Print or save a capture only after collection.
"""
from machine import Pin
from time import ticks_diff, ticks_us

def capture(limit=200):
    receiver = Pin(14, Pin.IN)
    started = ticks_us()
    while receiver.value():
        if ticks_diff(ticks_us(), started) > 5000000:
            raise OSError("no start mark received")
    durations = [0] * limit
    when = ticks_us()
    level = 0
    count = 0
    while count < limit:
        now = ticks_us()
        span = ticks_diff(now, when)
        new_level = receiver.value()
        if level and span > 12000:
            break
        if span > 100000:
            raise OSError("receiver held active")
        if new_level != level:
            durations[count] = span
            count += 1
            when = now
            level = new_level
    if count == limit:
        raise OSError("capture buffer filled")
    return durations[:count]
