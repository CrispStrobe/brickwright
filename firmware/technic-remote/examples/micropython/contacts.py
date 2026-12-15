"""Direct CaDA handset contact control via an isolated switch pair."""
from machine import Pin
from time import sleep_ms

forward = Pin(4, Pin.OUT, value=0)
reverse = Pin(5, Pin.OUT, value=0)

def output(direction):
    forward.value(0)
    reverse.value(0)
    if direction > 0:
        forward.value(1)
    if direction < 0:
        reverse.value(1)

try:
    output(1)
    sleep_ms(300)
finally:
    output(0)
