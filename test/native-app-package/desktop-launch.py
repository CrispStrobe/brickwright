# SPDX-License-Identifier: BSD-3-Clause
"""Launch a real desktop entry with GIO, observe its own child and reap it."""
import ctypes as c
import json
import os
from pathlib import Path
import signal
import sys
import time


launcher, program = sys.argv[1:]
gio = c.CDLL('libgio-2.0.so.0')
ptr = c.c_void_p
gio.g_desktop_app_info_new_from_filename.argtypes = [c.c_char_p]
gio.g_desktop_app_info_new_from_filename.restype = ptr
info = gio.g_desktop_app_info_new_from_filename(os.fsencode(launcher))
if not info:
    raise RuntimeError('GDesktopAppInfo refused the generated launcher')
gio.g_app_info_get_name.argtypes = [ptr]
gio.g_app_info_get_name.restype = c.c_char_p
name = gio.g_app_info_get_name(info).decode()
callback = c.CFUNCTYPE(None, ptr, c.c_int, ptr)
launch = gio.g_desktop_app_info_launch_uris_as_manager
launch.argtypes = [ptr, ptr, ptr, c.c_int, ptr, ptr, callback, ptr, ptr]
launch.restype = c.c_int
children = []
remember = callback(lambda _info, pid, _data: children.append(pid))
G_SPAWN_DO_NOT_REAP_CHILD = 2
try:
    if not launch(info, None, None, G_SPAWN_DO_NOT_REAP_CHILD, None, None, remember, None, None) or len(children) != 1:
        raise RuntimeError('GIO did not launch exactly one process')
    proc = Path('/proc') / str(children[0])
    # GIO can briefly run its own gio-launch-desktop helper before exec.
    deadline = time.monotonic() + 5
    while os.readlink(proc / 'exe') != program:
        if time.monotonic() > deadline:
            raise RuntimeError('GIO did not execute the verified relocated program')
        time.sleep(0.01)
    argv = (proc / 'cmdline').read_bytes().split(b'\0')[:-1]
    if argv != [os.fsencode(program)]:
        raise RuntimeError(f'The generated launcher supplied unexpected arguments: {argv!r}')
finally:
    # These are our own non-reaped children. No process-name or global PID scan.
    for pid in children:
        try:
            os.kill(pid, signal.SIGTERM)
        except ProcessLookupError:
            pass
        deadline = time.monotonic() + 2
        while os.waitpid(pid, os.WNOHANG)[0] == 0:
            if time.monotonic() > deadline:
                os.kill(pid, signal.SIGKILL)
                os.waitpid(pid, 0)
                break
            time.sleep(0.01)
print(json.dumps({'name': name, 'program': program, 'argc': len(argv)}))
