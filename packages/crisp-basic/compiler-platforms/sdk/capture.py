# SPDX-License-Identifier: BSD-3-Clause
"""Record the selected SDK's image paths and addresses without flashing a board.

This is an original PlatformIO post script. The ESP32 upload contract is defined
by platform-espressif32 v6.12.0 and arduino-esp32 2.0.17, whose upload action uses
ESP32_APP_OFFSET and FLASH_EXTRA_IMAGES (including the external boot_app0 image).
"""
import json
from pathlib import Path

Import("env")


def capture_images(source, target, env):
    project = Path(env.subst("$PROJECT_DIR"))
    board = json.loads((project / "board.json").read_text())
    build = Path(env.subst("$BUILD_DIR"))
    name = env.subst("${PROGNAME}")
    extension = board["formats"][0]
    origin = env.get("ESP32_APP_OFFSET", board["flashOrigin"])
    offset = int(env.subst(str(origin)), 0) if isinstance(origin, str) else int(origin)
    images = [{"path": str((build / (name + "." + extension)).resolve()),
               "offset": offset if extension == "bin" else None,
               "format": extension, "role": "application"}]
    for address, filename in env.get("FLASH_EXTRA_IMAGES", []):
        address = env.subst(str(address))
        images.append({"path": str(Path(env.subst(str(filename))).resolve()),
                       "offset": int(address, 0), "format": "bin", "role": "boot-support"})
    manifest = {"schemaVersion": 1, "target": board["id"], "mcu": board["mcu"],
                "images": images}
    (build / "crispbasic-flash.json").write_text(json.dumps(manifest, indent=2) + "\n")


# The ELF is always built in a fresh generated project. Record paths after link;
# image files are read only after PlatformIO has completed all conversion steps.
env.AddPostAction("$BUILD_DIR/${PROGNAME}.elf", capture_images)
