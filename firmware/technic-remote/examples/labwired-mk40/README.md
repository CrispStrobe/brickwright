# Mould King 4.0 over the LabWired ESP32-C3 BLE air

This bench transmits the same MK 4.0 bind, port A power 3, and neutral
manufacturer advertisements used by the direct MicroPython controller.
The ESP32-C3 witness listens for the three exact frames in order.
It models the radio exchange independently of the motor receiver hardware.

Build both roles with Arduino ESP32 3.3.8 and the bundled Bluedroid BLE
library. From this directory, compile for the ESP32-C3 with `Serial` routed
to UART0 and use the merged flash binaries at offset zero.

```sh
arduino-cli compile --fqbn esp32:esp32:esp32c3:CDCOnBoot=default \
  --output-dir sender --build-property 'compiler.cpp.extra_flags=-DMK40_WITNESS_SENDER=1' c3-mk40
arduino-cli compile --fqbn esp32:esp32:esp32c3:CDCOnBoot=default \
  --output-dir receiver c3-mk40
```

Run the replay with the LabWired CLI from the same
[pinned source revision as Brickwright](https://github.com/CrispStrobe/labwired-core/tree/2edfa4d6b225128c3e1865e1fa814ce88247353e)
with the `event-scheduler` feature enabled. The pinned checkout supplies the
ESP32-C3 chip manifest and its ROM resources.

```sh
python3 firmware/technic-remote/examples/labwired-mk40/replay.py \
  /path/to/labwired /path/to/labwired-core \
  /path/to/sender/c3-mk40.ino.merged.bin /path/to/receiver/c3-mk40.ino.merged.bin
```

The check requires bind, motor and neutral acknowledgments from node B's
serial output. The sequence stops early after both nodes report completion.
Run `python3 -B test_replay.py` from this directory to check the packet bytes
and trace assertions on the host.
