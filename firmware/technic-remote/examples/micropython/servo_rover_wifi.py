"""Run the two-wheel servo rover from a Pico W or another Wi-Fi MCU."""
from time import sleep_ms, ticks_add, ticks_diff, ticks_ms

from wifi_bridge import connect, request

# Fill in the network name and password printed by the ESP32 bridge.
SSID = ""
PASSWORD = ""


def drive(command, milliseconds):
    deadline = ticks_add(ticks_ms(), milliseconds)
    while ticks_diff(deadline, ticks_ms()) > 0:
        started = ticks_ms()
        request("/drive", command)
        now = ticks_ms()
        next_send = min(ticks_diff(deadline, now), 100 - ticks_diff(now, started))
        if next_send > 0:
            sleep_ms(next_send)
    request("/drive", b"HH")


def demo():
    connect(SSID, PASSWORD)
    if request("/profile") != b"servo360":
        raise OSError("the ESP32 is running a different bridge profile")

    try:
        for _ in range(4):
            drive(b"KK", 1000)  # Both wheels forward at 3/7 power.
            sleep_ms(200)
            drive(b"JF", 500)   # Left forward, right reverse at 2/7 power.
            sleep_ms(200)
    finally:
        try:
            request("/drive", b"HH")
        except OSError:
            # The ESP32 watchdog sends neutral if the Wi-Fi link drops.
            pass


if __name__ == "__main__":
    demo()
