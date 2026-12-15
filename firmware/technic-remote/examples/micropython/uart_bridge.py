"""Pico UART0 GPIO0 TX -> ESP32-S3 bridge GPIO16 RX, with common ground."""
from machine import Pin, UART
from time import sleep_ms

bridge = UART(0, baudrate=115200, tx=Pin(0), rx=Pin(1))
bridge.write(b"TB\n")
sleep_ms(1300)
try:
    for _ in range(5):
        bridge.write(b"TDKHHH\n")
        sleep_ms(100)
finally:
    bridge.write(b"TDHHHH\n")
