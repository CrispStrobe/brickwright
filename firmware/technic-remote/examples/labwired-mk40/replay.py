"""Run two built C3 images in the pinned LabWired dual-BLE CLI."""
import argparse
import os
from pathlib import Path
import subprocess


def check_trace(trace):
    sequence = ["MK40 RX bind", "MK40 RX A=3", "MK40 RX neutral", "MK40 COMPLETE"]
    lines = trace.splitlines()
    if not any(line.strip() == "[A] MK40 COMPLETE" for line in lines):
        raise ValueError("sender did not complete the MK 4.0 sequence")
    messages = [line[3:].strip() for line in lines if line.startswith("[B]")]
    cursor = 0
    for message in messages:
        if message == sequence[cursor]:
            cursor += 1
            if cursor == len(sequence):
                return
    raise ValueError(f"receiver did not complete the ordered MK 4.0 sequence ({cursor}/4)")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("labwired", type=Path)
    parser.add_argument("source", type=Path, help="pinned LabWired checkout")
    parser.add_argument("sender", type=Path, help="sender merged flash image")
    parser.add_argument("receiver", type=Path, help="receiver merged flash image")
    args = parser.parse_args()
    sender = str(args.sender.resolve(strict=True))
    receiver = str(args.receiver.resolve(strict=True))
    exe = str(args.labwired.resolve(strict=True))
    environment = dict(os.environ, LABWIRED_BLE_DUAL="1",
                       LABWIRED_ESP32C3_FLASH=sender, LABWIRED_ESP32C3_FLASH_B=receiver,
                       LABWIRED_BLE_DUAL_STOP_ON="MK40 COMPLETE")
    result = subprocess.run(
        [exe, "run", "--rom-boot", "--chip", "configs/chips/esp32c3.yaml",
         "--firmware", sender, "--max-steps", "600000000"],
        env=environment, cwd=args.source, text=True, capture_output=True, timeout=180, check=True
    )
    check_trace(result.stdout)
    print("LabWired receiver saw MK 4.0 bind, A=3, and neutral")


if __name__ == "__main__":
    main()
