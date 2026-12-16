#!/usr/bin/env python3
# SPDX-License-Identifier: BSD-3-Clause
"""Measure SDLIDE's Run menu on an isolated X11 display with real XTest input."""

import argparse
from collections import Counter
from contextlib import suppress
import hashlib
import json
import os
from pathlib import Path
import signal
import subprocess
import time

from PIL import Image
from Xlib import X, XK, display, error, protocol
from Xlib.ext import randr, xtest


RUN_MENU = (251, 9)
RUN_ITEM = (272, 41)
MENU_REGION = (245, 33, 180, 90)
EXPECTED_CHILD = 'a549acab8c38cb9edbf3b7ff59e13cf3795a4fc0c0cac38eb286863d2abc11dd'
EXPECTED_CHILD_BYTES = 960054


def until(get, description, seconds=15, interval=0.002):
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        value = get()
        if value is not None:
            return value
        time.sleep(interval)
    raise RuntimeError(f'Timed out waiting for {description}')


def summarize_trace(trace, sample):
    profile = {}
    reads = Counter()
    if 'menuClickUs' in sample and 'menuVisibleUs' in sample:
        for event in trace:
            if not sample['menuClickUs'] <= event['start'] <= sample['menuVisibleUs']:
                continue
            operation = event['operation']
            names = [str(operation)]
            if operation == 22 and event.get('name'):
                names.append(f"22 {event['name']}")
            if operation == 51:
                reads[event['range']] += 1
            for name in names:
                timing = profile.setdefault(name, {'calls': 0, 'us': 0})
                timing['calls'] += 1
                timing['us'] += event['end'] - event['start']

    action = [event for event in trace if event['end'] >= sample.get('actionSentUs', float('inf'))]
    command = next((event for event in action if event.get('command', '').upper().startswith('RUN ')), None)
    observed = [event for event in action if isinstance(event.get('reply'), list) and (
        (event['operation'] == 3 and event['reply'][0] in (ord('r'), ord('R'))) or
        (event['operation'] == 5 and event['reply'][2] & 1) or
        (event['operation'] == 24 and event['reply'][1] in (0x201, 0x202)))]
    return {'menuRequests': profile, 'menuMemoryReadCounts': sorted(reads.values(), reverse=True),
            'actionInputObserved': observed[:8], 'runCommand': command}


def run(package, output, reference, input_mode, expected_menu=None, wait_hint=False, trace=False):
    in_process = (package / 'Resources/program/SDLIDE/editor.so').is_file()
    if trace and (reference or in_process):
        raise ValueError('--trace requires the separate-renderer compiled preview')
    output.mkdir()
    runtime = package / 'Resources/runtime'
    state = output / 'state'
    if reference:
        work = state / 'Workspace'
        work.mkdir(parents=True)
        fixture = work / 'hello.bbc'
        fixture.write_bytes((package / 'Resources/hello.bbc').read_bytes())
        command = [runtime / 'bbcsdl', runtime / 'examples/tools/SDLIDE.bbc', '-t', fixture]
    else:
        work = state / 'SDLIDE/Workspace'
        command = [package / 'CrispBASIC SDLIDE']
    home = output / 'home'
    home.mkdir()
    env = dict(os.environ, HOME=str(home), XDG_DATA_HOME=str(home),
               SDL_VIDEODRIVER='x11', SDL_RENDER_DRIVER='software',
               SDL_AUDIODRIVER='dummy', CRISPBASIC_IDE_PREVIEW_HOME=str(state))
    trace_file = output / 'renderer-trace.json'
    if trace:
        env['CRISPBASIC_IDE_TRACE'] = str(trace_file)
    else:
        env.pop('CRISPBASIC_IDE_TRACE', None)
    env.pop('CRISPBASIC_IDE_PREVIEW_HEADLESS', None)
    x11 = display.Display()
    root = x11.screen().root

    def find_window():
        for window in root.query_tree().children:
            try:
                if 'SDLIDE' in (window.get_wm_name() or '') and window.get_attributes().map_state == X.IsViewable:
                    return window
            except (error.BadWindow, randr.BadRRModeError):
                # SDL can destroy a temporary startup window between queries.
                continue
        return None

    def capture(window):
        return window.get_image(*MENU_REGION, X.ZPixmap, 0xFFFFFFFF).data

    def save_frame(data, name):
        Image.frombytes('RGB', MENU_REGION[2:], data, 'raw', 'BGRX').save(output / name)

    def save_statusbar(window, name):
        geometry = window.get_geometry()
        size = (geometry.width, 24)
        frame = window.get_image(0, geometry.height - size[1], *size, X.ZPixmap, 0xFFFFFFFF)
        Image.frombytes('RGB', size, frame.data, 'raw', 'BGRX').save(output / name)
        return frame.data

    def move(window, point):
        screen = root.translate_coords(window, *point)
        xtest.fake_input(x11, X.MotionNotify, x=screen.x, y=screen.y)
        x11.sync()

    def click(hold=0):
        xtest.fake_input(x11, X.ButtonPress, 1)
        if hold:
            x11.flush()
            time.sleep(hold)
        xtest.fake_input(x11, X.ButtonRelease, 1)
        x11.flush()

    def send_key(name):
        key = x11.keysym_to_keycode(XK.string_to_keysym(name))
        xtest.fake_input(x11, X.KeyPress, key)
        xtest.fake_input(x11, X.KeyRelease, key)
        x11.sync()

    sample = {'input': input_mode}
    with (output / 'process.log').open('wb') as log:
        start = time.monotonic()
        child = subprocess.Popen(command, cwd=output, env=env, stdout=log, stderr=log, start_new_session=True)
        try:
            window = until(find_window, 'SDLIDE window', 120)
            sample['windowMs'] = round((time.monotonic() - start) * 1000, 2)
            if not reference and not in_process:
                launch_log = state / 'SDLIDE/launch.log'
                until(lambda: True if launch_log.exists() and 'ready SDLIDE' in launch_log.read_text() else None,
                      'compiled editor input readiness', 120)
            window.set_input_focus(X.RevertToParent, X.CurrentTime)
            # Move the mouse to the Run label before timing the button.
            move(window, RUN_MENU)
            time.sleep(0.6)
            closed = capture(window)
            save_frame(closed, 'closed-menu.png')
            neutral = save_statusbar(window, 'status-before.png')
            candidate = None
            changed = 0

            def visible_menu():
                nonlocal candidate, changed
                current = capture(window)
                now = time.monotonic()
                if current == closed or (expected_menu is not None and
                        Image.frombytes('RGB', MENU_REGION[2:], current, 'raw', 'BGRX').tobytes() != expected_menu):
                    candidate = None
                    return None
                if current != candidate:
                    candidate, changed = current, now
                if now - changed >= 0.025:
                    return (changed - clicked) * 1000
                return None

            # Use a fresh editor for each sample so closing a previous
            # dropdown cannot change the measured input or screen state.
            clicked = time.monotonic()
            sample['menuClickUs'] = int(clicked * 1000000)
            click(0.035)
            menu_ms = until(visible_menu, 'Run menu')
            save_frame(candidate, 'run-menu.png')
            sample.update(menuMs=round(menu_ms, 2), menuVisibleUs=int(changed * 1000000))
            if wait_hint:
                x, y = 0, window.get_geometry().height - 24
                width = window.get_geometry().width
                until(lambda: True if window.get_image(x, y, width, 24, X.ZPixmap, 0xFFFFFFFF).data != neutral else None,
                      'Run menu hint to replace the neutral status bar')
                save_statusbar(window, 'status-menu-hint.png')
            if input_mode == 'click':
                move(window, RUN_ITEM)
            sample['actionSentUs'] = time.monotonic_ns() // 1000
            if input_mode == 'click':
                click(0.06)
            else:
                send_key('r')
            marker = work / 'chained.txt'
            until(lambda: True if marker.is_file() and marker.read_bytes().strip() else None,
                  'child program startup marker', 25, 0.01)
            sample['childStartedUs'] = time.monotonic_ns() // 1000
            bitmap = work / 'chained.bmp'
            until(lambda: True if bitmap.exists() and bitmap.stat().st_size >= EXPECTED_CHILD_BYTES else None,
                  'child program screenshot', 25, 0.01)
            sample['childSha256'] = hashlib.sha256(bitmap.read_bytes()).hexdigest()
            if sample['childSha256'] != EXPECTED_CHILD:
                raise RuntimeError(f"Child bitmap SHA-256 mismatch: {sample['childSha256']}")
            sample['childOutputUs'] = time.monotonic_ns() // 1000
            # The fixture waits three seconds after drawing before it quits.
            time.sleep(3.1)
            save_statusbar(window, 'status-after.png')
            window.send_event(protocol.event.ClientMessage(window=window, client_type=x11.intern_atom('WM_PROTOCOLS'),
                data=(32, [x11.intern_atom('WM_DELETE_WINDOW'), X.CurrentTime, 0, 0, 0])))
            x11.flush()
            sample['exitCode'] = child.wait(timeout=20)
            if sample['exitCode'] != 0:
                raise RuntimeError(f"SDLIDE exited with status {sample['exitCode']}")
        finally:
            if child.poll() is None:
                with suppress(ProcessLookupError):
                    os.killpg(child.pid, signal.SIGTERM)
                try:
                    child.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    with suppress(ProcessLookupError):
                        os.killpg(child.pid, signal.SIGKILL)
                    child.wait()
            x11.close()
            if trace_file.is_file():
                sample.update(summarize_trace(json.loads(trace_file.read_text()), sample))
            (output / 'summary.json').write_text(json.dumps(sample, indent=2) + '\n')
            print(json.dumps(sample), flush=True)
    if trace:
        command = sample.get('runCommand')
        if not command or command.get('reply') != [0]:
            raise RuntimeError('No successful *RUN request in the launcher trace')



def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('package', type=Path)
    args.add_argument('output', type=Path)
    args.add_argument('--reference', action='store_true')
    args.add_argument('--expected-menu', type=Path)
    args.add_argument('--wait-hint', action='store_true')
    args.add_argument('--trace', action='store_true', help='record requests from the separate-renderer preview')
    args.add_argument('--input', choices=('click', 'keyboard'), default='click')
    options = args.parse_args()
    output = options.output.resolve()
    expected = Image.open(options.expected_menu).convert('RGB').tobytes() if options.expected_menu else None
    run(options.package.resolve(), output, options.reference, options.input, expected, options.wait_hint, options.trace)


if __name__ == '__main__':
    main()
