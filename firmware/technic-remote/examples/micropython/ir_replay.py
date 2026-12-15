"""GPIO15 -> base resistor -> NPN -> IR LED. Supply a measured raw capture."""
from machine import Pin, PWM
from time import sleep_us

def replay(durations, carrier_hz=38000):
    carrier = PWM(Pin(15))
    try:
        carrier.freq(carrier_hz)
        for index, duration in enumerate(durations):
            carrier.duty_u16(21845 if index % 2 == 0 else 0)
            sleep_us(duration)
    finally:
        carrier.duty_u16(0)
        carrier.deinit()


def move_then_stop(move, neutral, carrier_hz=38000):
    if not move or not neutral or min(move) <= 0 or min(neutral) <= 0:
        raise ValueError("supply measured move and neutral frames")
    try:
        replay(move, carrier_hz)
        sleep_us(100000)
    finally:
        replay(neutral, carrier_hz)
