#!/usr/bin/env python3
# SPDX-License-Identifier: BSD-3-Clause
"""Run the rover course over the ESP32 servo360 bridge using desktop Python."""

import argparse
import time
from contextlib import suppress
from urllib.request import Request, urlopen


def run_rover(base):
    base = base.rstrip('/')
    with urlopen(f'{base}/profile', timeout=0.35) as response:
        if response.read(32) != b'servo360':
            raise RuntimeError('The ESP32 bridge is running a different profile.')

    def send(left, right):
        command = bytes(72 + max(-7, min(7, round(speed * 7 / 100))) for speed in (left, right))
        request = Request(f'{base}/drive', data=command, headers={
            'X-Brickwright-Control': '1', 'Content-Type': 'text/plain',
        }, method='POST')
        with urlopen(request, timeout=0.35) as response:
            if response.status != 204:
                raise RuntimeError(f'The ESP32 bridge refused the command ({response.status}).')

    def drive(left, right, seconds):
        end = time.monotonic() + seconds
        while time.monotonic() < end:
            sent = time.monotonic()
            send(left, right)
            time.sleep(max(0, min(end, sent + 0.1) - time.monotonic()))
        send(0, 0)

    try:
        for _ in range(4):
            drive(40, 40, 1)
            time.sleep(0.2)
            drive(30, -30, 0.5)
            time.sleep(0.2)
    except BaseException:
        # If the socket is gone, the bridge's own watchdog sends neutral.
        with suppress(OSError, RuntimeError):
            send(0, 0)
        raise
    send(0, 0)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://192.168.4.1')
    run_rover(parser.parse_args().url)
