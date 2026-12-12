#!/usr/bin/env python3
# SPDX-License-Identifier: BSD-3-Clause
"""Build CrispBASIC's generated C with a pinned, real Arduino SDK toolchain."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT / "compiler-platforms/sdk"
CONFIG = json.loads((ROOT / "src/compiler/sdk-boards.json").read_text())


def static_ram_limit(board):
    return min(board['ram'], board.get('ramLength', board['ram'])) - board['stackReservation']


def archive(destination, files):
    with zipfile.ZipFile(destination, "w", zipfile.ZIP_DEFLATED) as z:
        for name, data in sorted(files.items()):
            item = zipfile.ZipInfo(name, (2020, 1, 1, 0, 0, 0))
            item.compress_type = zipfile.ZIP_DEFLATED
            item.external_attr = 0o644 << 16
            z.writestr(item, data)


def project_files(source, board, debug_lines=False):
    native = lambda p: f"P{'ABC'[p // 16]}{p % 16}" if board['id'] == 'stm32' else str(p)
    cases = "\n".join(f"    case {p}: return {native(p)};" for p in board['inputPins'])
    profile = ("// SPDX-License-Identifier: BSD-3-Clause\n"
               f"#define CRISPBASIC_USB_CONSOLE {int(board['id'] == 'pybadge')}\n"
               "static int crispbasic_native_pin(int pin) {\n    switch (pin) {\n"
               + cases + "\n    default: return -1;\n    }\n}\n")
    flags = ["-fno-strict-aliasing", "-ffunction-sections", "-fdata-sections"]
    if board['id'].startswith('esp32'):
        flags += ["-DARDUINO_USB_CDC_ON_BOOT=0"]
    # These SDKs link newlib-nano. BASIC's number formatting needs its
    # opt-in floating output, while INPUT uses CrispBASIC's own parser.
    if board['id'] in ('stm32', 'microbit-v2'):
        flags += ["-Wl,-u,_printf_float"]
    # A DWARF line table for source debugging. -g adds debug sections only;
    # the flashed image is unchanged.
    if debug_lines:
        flags += ["-g"]
    config = ("[platformio]\ndefault_envs = crispbasic\n\n[env:crispbasic]\n"
              f"platform = {board['platform']}\nboard = {board['board']}\nframework = arduino\n"
              "extra_scripts = post:capture.py\n"
              "monitor_speed = 115200\n"
              f"board_upload.maximum_size = {board['applicationFlash']}\n"
              f"board_upload.maximum_ram_size = {static_ram_limit(board)}\n"
              "build_flags =\n    " + "\n    ".join(flags) + "\n")
    return {
        "src/program.c": source.read_bytes(),
        "src/host.cpp": (RUNTIME / "host.cpp").read_bytes(),
        **({"src/microbit-led-matrix.cpp": (RUNTIME / "microbit-led-matrix.cpp").read_bytes()}
           if board['id'] == 'microbit-v2' else {}),
        "capture.py": (RUNTIME / "capture.py").read_bytes(),
        "include/profile.h": profile.encode(),
        "platformio.ini": config.encode(),
        "board.json": (json.dumps(board, indent=2) + "\n").encode(),
        "LICENSE.crispbasic": (ROOT / "LICENSE").read_bytes(),
        "README.txt": (f"CrispBASIC generated program for {board['name']}\n"
                       f"Build with PlatformIO Core {CONFIG['platformioVersion']}: pio run -e crispbasic\n"
                       f"Console: {board['console']}, 115200 baud.\n"
                       "The source is compiled BASIC, with no BASIC interpreter.\n"
                       "SDK components retain their own third-party licences.\n"
                       "Build success does not establish physical-board execution.\n").encode(),
    }


def firmware_files(build, board):
    """Package every image in the SDK upload contract, including external files."""
    try:
        manifest = json.loads((build / "crispbasic-flash.json").read_text())
    except OSError as error:
        raise ValueError('SDK did not emit its required flash manifest') from error
    if manifest.get('schemaVersion') != 1 or manifest.get('target') != board['id'] or manifest.get('mcu') != board['mcu']:
        raise ValueError('SDK flash manifest does not match the selected board')
    files, images, ranges = {}, [], []
    application_count = 0
    for entry in manifest.get('images', []):
        filename = Path(entry['path'])
        name = filename.name
        kind, role, offset = entry.get('format'), entry.get('role'), entry.get('offset')
        if kind not in ('bin', 'hex', 'uf2') or filename.suffix != '.' + kind or role not in ('application', 'boot-support'):
            raise ValueError('SDK flash manifest contains an invalid image descriptor')
        if name in files:
            raise ValueError('SDK flash images have colliding archive names')
        try:
            data = filename.read_bytes()
        except OSError as error:
            raise ValueError(f'SDK required flash image is missing: {name}') from error
        if not data:
            raise ValueError('SDK emitted an empty flash image')
        if role == 'application':
            application_count += 1
            if kind not in board['formats']:
                raise ValueError('SDK application image has an unexpected format')
            if kind == 'bin' and len(data) > board['applicationFlash']:
                raise ValueError('board-capacity: application image exceeds the flash allocation')
        if kind == 'bin':
            if type(offset) is not int or not 0 <= offset <= 0xffffffff or offset + len(data) > 0x100000000:
                raise ValueError('SDK binary image has an invalid flash address')
            ranges.append((offset, offset + len(data), name))
        elif offset is not None:
            raise ValueError('addressed image formats must retain their embedded addresses')
        files[name] = data
        images.append({'file': name, 'offset': offset, 'format': kind, 'role': role,
                       'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()})
    if application_count != 1:
        raise ValueError('SDK flash manifest must contain exactly one application image')
    ranges.sort()
    for left, right in zip(ranges, ranges[1:]):
        if left[1] > right[0]:
            raise ValueError(f'SDK flash images overlap: {left[2]} and {right[2]}')
    images.sort(key=lambda image: (image['offset'] is None, image['offset'] or 0, image['file']))
    portable = {'schemaVersion': 1, 'target': board['id'], 'mcu': board['mcu'],
                'sdkPlatform': board['platform'], 'images': images,
                'validation': {'status': 'build-only', 'hardware': 'not-run'}}
    if board['id'].startswith('esp32'):
        if len(images) < 4:
            raise ValueError('ESP32 SDK omitted required boot-support flash images')
        arguments = ['--chip', board['mcu'], 'write_flash']
        for image in images:
            arguments += [hex(image['offset']), image['file']]
        portable['upload'] = {'tool': 'esptool', 'args': arguments,
                              'note': 'Supply --port for the intended board before write_flash.'}
    files['flash.json'] = (json.dumps(portable, indent=2) + '\n').encode()
    return files


def inspect_elf(data, board):
    if len(data) < 52 or data[:6] != b'\x7fELF\x01\x01' or struct.unpack_from('<H', data, 18)[0] != board['machine']:
        raise ValueError('SDK produced an ELF for an unexpected CPU or byte order')
    offset = struct.unpack_from('<I', data, 32)[0]
    size, count = struct.unpack_from('<HH', data, 46)
    if size < 40 or offset + count * size > len(data):
        raise ValueError('SDK produced a malformed ELF section table')
    flash = ram = 0
    for i in range(count):
        _, kind, flags, address, position, length = struct.unpack_from('<6I', data, offset + i * size)
        if kind != 8 and position + length > len(data):
            raise ValueError('ELF section points outside the artifact')
        if flags & 2:
            if kind != 8: flash += length
            if 'ramOrigin' in board:
                # ESP SDK flash sections may carry SHF_WRITE. Conversely,
                # constants in DRAM consume RAM without requiring SHF_WRITE.
                # Use the SDK linker address window for this separate DRAM bank.
                start = board['ramOrigin']
                end = start + board.get('ramLength', board['ram'])
                if address < end and address + length > start:
                    if address < start or address + length > end:
                        raise ValueError('board-capacity: allocated section crosses the DRAM bank')
                    ram += length
            elif flags & 1:
                ram += length
    if flash > board['applicationFlash'] or ram > static_ram_limit(board):
        raise ValueError(f"board-capacity: {flash} flash bytes and {ram} static RAM bytes exceed board limits")
    return {'flashBytes': flash, 'staticRamBytes': ram, 'flashLimitBytes': board['applicationFlash'],
            'staticRamLimitBytes': static_ram_limit(board),
            'reservedStackBytes': board['stackReservation'], 'numericFormat': 'binary64'}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('source', type=Path)
    p.add_argument('--target', choices=CONFIG['boards'], required=True)
    p.add_argument('-o', '--output', type=Path, required=True)
    p.add_argument('--platformio', default=os.environ.get('PLATFORMIO', 'pio'))
    p.add_argument('--timeout-ms', type=int, default=600000)
    p.add_argument('--emit-project', action='store_true')
    p.add_argument('--debug-lines', action='store_true', help='build with -g for a DWARF line table')
    args = p.parse_args()
    if not 1 <= args.timeout_ms <= 3600000: p.error('timeout must be in 1..3600000 milliseconds')
    source, output = args.source.resolve(), args.output.resolve()
    if output.suffix != '.zip': p.error('SDK output must be a .zip firmware/project package')
    board = CONFIG['boards'][args.target]
    destinations = [output] if args.emit_project else [output, output.with_suffix('.elf'),
                   output.with_suffix('.project.zip'), output.with_suffix('.board.json')]
    for dest in destinations:
        if source == dest or (dest.exists() and os.path.samefile(source, dest)):
            p.error('artifact output must not overwrite the source')
    output.parent.mkdir(parents=True, exist_ok=True)
    commands, resources = [], None
    with tempfile.TemporaryDirectory(prefix='.crispbasic-sdk-', dir=output.parent) as temporary:
        work = Path(temporary)
        files = project_files(source, board, args.debug_lines)
        for name, data in files.items():
            item = work / name; item.parent.mkdir(parents=True, exist_ok=True); item.write_bytes(data)
        project = work / 'project.zip'; archive(project, files)
        products = [(project, output, 'project-zip')]
        if not args.emit_project:
            command = [args.platformio, 'run', '-e', 'crispbasic', '--project-dir', str(work)]
            commands.append({'executable': command[0], 'args': command[1:]})
            # Logs go to files so an SDK process cannot exhaust Python memory.
            logpath = work / 'build.log'
            with logpath.open('wb') as log:
                run = subprocess.run(command, stdout=log, stderr=subprocess.STDOUT, timeout=args.timeout_ms / 1000)
            if run.returncode:
                with logpath.open('rb') as log:
                    log.seek(max(0, logpath.stat().st_size - 32768)); diagnostic = log.read().decode(errors='replace')
                raise RuntimeError(f"SDK build failed ({run.returncode})\n{diagnostic}")
            build = work / '.pio/build/crispbasic'
            elf = build / 'firmware.elf'
            resources = inspect_elf(elf.read_bytes(), board)
            firmware = firmware_files(build, board)
            firmware['board.json'] = files['board.json']
            firmware['LICENSE.crispbasic'] = files['LICENSE.crispbasic']
            firmware['README.txt'] = files['README.txt'] + (
                '\nflash.json lists all required images, addresses and SHA-256 digests.\n'
                'The matching .project.zip can rebuild and upload using: pio run -e crispbasic -t upload\n'
                'For an ESP32-family board, flash.json also records esptool arguments; select the serial port explicitly.\n'
            ).encode()
            bundle = work / 'firmware.zip'; archive(bundle, firmware)
            products = [(bundle, output, 'firmware-zip'), (elf, output.with_suffix('.elf'), 'elf'),
                        (project, output.with_suffix('.project.zip'), 'project-zip'),
                        (work / 'board.json', output.with_suffix('.board.json'), 'board-json')]
        artifacts = []
        for product, destination, format_name in products:
            data = product.read_bytes()
            if not data: raise ValueError('empty build product')
            staging = work / (destination.name + '.publish'); staging.write_bytes(data); staging.replace(destination)
            artifacts.append({'path': str(destination), 'bytes': len(data), 'format': format_name,
                              'sha256': hashlib.sha256(data).hexdigest()})
    return {'schemaVersion': 1, 'target': args.target, 'toolchain': 'platformio-arduino',
            'status': 'project' if args.emit_project else 'built', 'artifacts': artifacts,
            'resources': resources, 'commands': commands,
            'validation': {'status': 'project-only' if args.emit_project else 'build-only',
                           'simulator': 'not-run', 'hardware': 'not-run'}}


if __name__ == '__main__':
    try:
        print(json.dumps(main()))
    except (OSError, ValueError, RuntimeError, subprocess.TimeoutExpired) as error:
        print(json.dumps({'status': 'error', 'error': {'code': 'toolchain-unavailable' if isinstance(error, FileNotFoundError)
              else 'build-timeout' if isinstance(error, subprocess.TimeoutExpired) else 'build-failed', 'message': str(error)}}))
        sys.exit(1)
