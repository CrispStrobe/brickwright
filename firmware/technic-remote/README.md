# Technic remote for ESP32

The ESP32 serves a local remote-control page to iPad Safari. Build one profile
per board. The Mould King profile sends radio commands to the original battery
box. The CaDA profile drives isolated switches on the original handsets so the
handsets still transmit using their original protocols. The 360° servo rover
profile sends wired PWM pulses to two continuous-rotation servos.

## Stock electronics

| Model | Factory hardware and control path | Direct iPad |
| --- | --- | --- |
| Mould King 18001 (MOC-1812) | The set instructions identify the new MK 4.0 four-output module. Its handset uses the factory 2.4 GHz link. App commands use connectionless BLE advertising, with a bind telegram followed by A–D motor updates. The ESP32 firmware uses MouldKingino's MK 4.0 profile, including manufacturer ID `0xFFF0`. | In the installed Brickwright app, use **Settings → Mould King 4.0 remote…** or **Technic Remote → iPad Bluetooth**. The iPad broadcasts commands as 16-bit service UUIDs. Yuxing also supplies an iPad app. Safari uses the ESP32’s local page over Wi-Fi. |
| CaDA C61051W Telehandler | The stock electronics list includes the JV1031 Pro receiver/battery box and JV8011 and JV8008 handsets. CaDA describes two paths, 2.4 GHz radio and a separate infrared receiver. The stock RF packet format, transceiver, and BLE compatibility of the JV1031 are unverified. The CaDASMART Racecar protocol describes other hardware. | The original telehandler has no verified direct iPad path. Use the ESP32 with the handset contacts below. |

Sources for the 18001 and its app are the [set's 2023 MK 4.0 assembly manual](https://device.report/m/b43c1a26fb8e9f3d2e0e98298c02fc38cfccac6b756492f1f277ec3fdfea62c8),
[MK 4.0 remote guide](https://www.blockshop.cz/files/prod_files/modul-4_0-manual_cz_1--1-.pdf),
[Yuxing iPad app](https://apps.apple.com/de/app/id1457417598),
[MouldKingino](https://github.com/pink0D/MouldKingino/tree/1.5.0), and
[BrickController2's iOS packet encoder](https://github.com/vicocz/brickcontroller2/blob/default/BrickController2/BrickController2.iOS/PlatformServices/DeviceManagement/MouldKing/MKPlatformService.cs).
Apple's peripheral API exposes local name and service UUIDs for advertising.
[Core Bluetooth advertising documentation](https://developer.apple.com/documentation/corebluetooth/cbperipheralmanager/startadvertising(_:))

Sources for the telehandler are [Double Eagle's set page](https://www.doubleeagle-group.com/cada-bricks/moc-telehandler-c61051w)
and the [set's electronics list](https://visincorp.com.pe/producto-descripcion/119_manipulador-telescpico-de-bloques-a-control-remoto-cada).
A 2021 Double Eagle FCC family report explicitly covers the C61051W and
describes GFSK over 49 channels spaced 1 MHz apart, from 2426 to 2474 MHz.
A different 2022 handset filing lists the C61051W in its model family and
gives 2402–2480 MHz GFSK. Neither filing establishes a Bluetooth profile or
identifies which revision is in a particular box.
[2021 radio report](https://device.report/m/ea45dedaad60a6f8a04842cab227addf9cbccb70f2df57fd200e1232ad4ad8db)
[2022 handset report](https://device.report/m/98490e115af835c017bbc77d1c3c84d73f190923ed39f91b6403a2a92d976b24)

The JV8008 handset is also listed as 2.4 GHz, and the JV8008/JV4009
pair is listed as 2.4 GHz in another CaDA set. That conflicts with the
telehandler page’s description of the auxiliary link as infrared. Check the
actual auxiliary receiver and transmitter before choosing an IR or RF capture
setup. [JV8008 listing](https://brickshouse.ch/Haendlershop/Klemmbausteine/Cada/Zubehoer/)
[JV8008/JV4009 listing](https://verobricks.com/en-GB/p/rc-military-m1a2-tank-ww2toys-c61001w-cada)

## Direct from the Brickwright iPad app

Power on the MK 4.0 box you want to control and leave other boxes off. Open **Settings →
Mould King 4.0 remote…** and approve Bluetooth access if iPadOS asks. Tap
**Bind MK 4.0**, set a low motor power, and hold a port button to test the wiring.
The app transmits a bind signal, then motor updates using Core Bluetooth in the
foreground. This is connectionless,
so the box does not appear in the LEGO or micro:bit device chooser. Rebind
after leaving the app or powering the box off.

To use the iPad radio from Blocks or Code, close the Settings remote,
load **Technic Remote**, and choose **iPad Bluetooth** with the
**Mould King 4.0** profile. Keep the app in the foreground. The connect
block sends the same bind signal as the Settings remote. Press Stop to
cancel an in-progress bind. Ports A–D
follow the first four values, and the fifth value is unused for this box.

```text
SPRITE Controller:
  WHEN flag clicked:
    connect technic mk40 via ipad
    technic outputs 3, 0, 0, 0, 0 for 0.5 seconds
    stop technic motors
```

The native advertiser sends neutral when an active move goes 400 ms
without a refresh. It also requests a neutral advertisement when the app
leaves the foreground. In either case, connect again before moving.
CaDA uses the original handset with the ESP32 bridge.

The [LabWired BLE replay](examples/labwired-mk40/README.md) provides two ESP32-C3
firmware roles to exercise the MK 4.0 advertising sequence in simulation.

## Build and connect the ESP32

Install Espressif's Arduino ESP32 core. The commands below target an ESP32-S3
DevKitC-1. The Mould King build also targets the original BLE-capable ESP32
with `esp32:esp32:esp32`. The ESP32-S2 has no BLE radio for the MK 4.0 build.

```sh
arduino-cli core install esp32:esp32@3.3.7 \
  --additional-urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli lib install NimBLE-Arduino@2.3.7
mouldking_lib="$(mktemp -d)/MouldKingino"
git clone --depth 1 --branch 1.5.0 https://github.com/pink0D/MouldKingino.git "$mouldking_lib"
arduino-cli compile --fqbn esp32:esp32:esp32s3 \
  --library "$mouldking_lib" firmware/technic-remote
```

For the CaDA handset bridge, only the ESP32 core is needed.

```sh
arduino-cli compile --fqbn esp32:esp32:esp32s3 \
  --build-property 'compiler.cpp.extra_flags=-DTECHNIC_CADA_CONTACTS=1' firmware/technic-remote
```

For two orange three-wire 360° servos, connect left signal to GPIO18 and
right signal to GPIO21. Supply regulated 5 V to the servos and connect the
ESP32 ground to the servo supply ground. Verify the plug pinout before
powering the servos.

```sh
arduino-cli compile --fqbn esp32:esp32:esp32s3 \
  --build-property 'compiler.cpp.extra_flags=-DTECHNIC_SERVO_ROVER=1' firmware/technic-remote
```

For an original ESP32 Dev Module, use `--fqbn esp32:esp32:esp32`.

The rover uses the [Arduino-ESP32 LEDC API](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/ledc.html)
from Arduino core 3.x on the ESP32 and ESP32-S3. With wheels raised, trim each
stop pulse using `TECHNIC_LEFT_NEUTRAL_US` and `TECHNIC_RIGHT_NEUTRAL_US`
compiler flags. Both start at 1500 µs. A request timeout of 400 ms sends
neutral to both servos. Connect in the Brickwright app with
`connect technic servo360 via esp32`, or use the wheel buttons in Safari.
Run the same course over Wi-Fi with [desktop Python](examples/servo-rover-wifi.py)
or the [Pseudocode program](../../overlay/scratch-gui/examples/servo-rover/program-wifi.bw).
For MicroPython on a Pico W or a second ESP32, copy
[`servo_rover_wifi.py`](examples/micropython/servo_rover_wifi.py) and
[`wifi_bridge.py`](examples/micropython/wifi_bridge.py) to the board. Set
`SSID` and `PASSWORD` in `servo_rover_wifi.py`, then run that file. It checks
the rover profile, refreshes the motion command every 100 ms, and sends
neutral between movements.

To flash the ESP32, use the same compile command with `--upload --port PORT`
and substitute the board’s USB serial port for `PORT`.

1. Open a serial monitor at 115200 baud and reset the ESP32 to see its
   Wi-Fi network name and password.
2. On the iPad, join the printed **Brickwright-Technic** network. The access
   point allows one Wi-Fi client.
3. Use the Technic Remote extension in Brickwright with the **ESP32** route,
   or open **http://192.168.4.1/** in Safari. Allow **Local Network** access when
   Brickwright asks, then retry the connection if the first attempt failed.
   If you previously declined, enable Brickwright under **Settings →
   Privacy & Security → Local Network**.
4. For the Mould King, power on the intended 4.0 box with other boxes off
   and other controllers idle. Tap **Bind MK 4.0**. Bind sends a radio telegram without an
   acknowledgement. With the wheels off the ground, test the named output
   ports at low power and confirm that releasing the button stops the motor.
   The controller exposes A–D so the labels match the user's wiring.
5. For the CaDA, verify each direction with the original handsets first. Then
   connect the isolated switches and test the five functions individually.

### CaDA handset connections

Use one normally open isolated switch, such as a suitable PhotoMOS relay, across
each direction-button contact pair on the stock handsets. Verify by measurement
that the controls are dry-contact switches before attaching them. The firmware
has no model-specific PCB pinout. Use current limiting appropriate to the
switch input and a pull-down on each ESP32 output so the switches stay open
during reset. Keep the handset side electrically isolated from ESP32 GPIO.
Leave the stock receivers and motor wiring in place.

| Function | Positive GPIO | Negative GPIO |
| --- | --- | --- |
| Drive | 4 forward | 5 reverse |
| Steering | 6 right | 7 left |
| Boom lift | 8 up | 9 down |
| Boom extension | 10 extend | 11 retract |
| Bucket | 12 tilt up | 13 tilt down |

A positive or negative command is a button press in this profile. If a
particular handset uses analogue controls, it needs a matching analogue
interface. To implement an over-the-air replacement, capture the initial
pairing and individual controls from the labelled JV8011 and JV8008 alongside
photos of the transmitter and receiver PCBs. Verify the second path as well
as the drive link before choosing the transmitter hardware.

## Programmatic control on the local network

A client on the bridge Wi-Fi can send a full motor vector over HTTP. Include
`X-Brickwright-Control: 1` on POSTs. For MK 4.0, POST `/bind` and poll GET
`/ready` for `yes` before sending commands. POST `/drive` with a
`text/plain` body. Each axis is one ASCII character from `A` (−7)
through `H` (0) to `O` (+7). MK uses four characters in A–D port order.
CaDA uses five in the table order and interprets only the sign. The servo rover
uses two characters in left/right order, with positive values driving forward.

```sh
curl -X POST -H 'X-Brickwright-Control: 1' http://192.168.4.1/bind
curl http://192.168.4.1/ready
curl -H 'X-Brickwright-Control: 1' -H 'Content-Type: text/plain' \
  --data 'HHHH' http://192.168.4.1/drive
```

The client must refresh a moving vector faster than the 400 ms stop timeout.
The local page refreshes it every 100 ms while a button is held. On command
timeout, the ESP32 sends neutral on the MK 4.0 radio, opens the CaDA switches,
or sends the calibrated stop pulse to each rover servo.

## Blocks and Pseudocode

In the installed app, load **Technic Remote** from Extensions, join the bridge's
Wi-Fi, and use the ESP32 route. A five-axis vector takes values from −7 to +7.
MK 4.0 uses A–D. The CaDA profile uses the sign of each axis. A move lasts up to
ten seconds, refreshes the bridge while active, and ends with a neutral vector.

```text
SPRITE Controller:
  WHEN flag clicked:
    connect technic mk40 via esp32
    technic outputs 3, 0, 0, 0, 0 for 0.5 seconds
    stop technic motors
```

For simulation, open **Technic handset bridge** in Circuit → Examples and
select the ESP32-S3, classic ESP32, Uno, or Pico circuit. The exact same
program can use `via circuit`. A forward drives the optical switch model
and powers a secondary indicator. The other LEDs indicate switch-drive
outputs. The ESP32 entries model the GPIO boundary. Wi-Fi and BLE traffic
remain functions of the real firmware.

## Other MCUs and IR

| Controller | Direct | Through the ESP32 |
| --- | --- | --- |
| ESP32 with Arduino core | [MK 4.0 BLE](examples/arduino-mk40/arduino-mk40.ino) or [isolated CaDA contacts](examples/arduino-contacts/arduino-contacts.ino) | Wi-Fi or UART on a second controller |
| Arduino Uno, classic Nano, or Mega | [Isolated CaDA contacts](examples/arduino-contacts/arduino-contacts.ino) | [Hardware UART example](examples/arduino-bridge/arduino-bridge.ino) |
| Pico W or BLE-capable ESP32 with MicroPython | [MK 4.0 BLE](examples/micropython/mk40.py) or [isolated CaDA contacts](examples/micropython/contacts.py) | [Wi-Fi example](examples/micropython/wifi_bridge.py) or [Pico UART example](examples/micropython/uart_bridge.py) |
| Pico without wireless | [Isolated CaDA contacts](examples/micropython/contacts.py) with MicroPython | [Pico UART example](examples/micropython/uart_bridge.py) |

On the bridge, GPIO16 is hardware UART RX at 115200 baud, 8N1. Share ground
and use a 3.3 V signal. See the [Uno level-divider circuit](examples/arduino-bridge/wiring.uno.json)
and [Pico circuit](examples/arduino-bridge/wiring.pico.json). Send `TB\n`
for MK binding. After roughly a second, send `TD`, the same vector used by
HTTP, then LF. For example, `TDKHHH\n` moves MK port A at 3 out of 7.
CaDA and the servo rover accept motion immediately. For the rover,
`TDKK\n` drives both wheels forward and `TDHH\n` stops them.
Refresh the vector every 100 ms and send neutral on release. Use one command source
at a time.

The MK 4.0 box has no documented IR receiver. For the CaDA auxiliary link,
first verify that the handset actually emits a modulated IR signal. An IR
emitter can replay a capture for an infrared receiver. It cannot reach the
JV1031 radio. The disputed auxiliary link and its exact IR waveform remain
hardware checks.

- **Technic IR transmitter** in Circuit → Examples tests the transistor and
  IR LED with an ESP32-S3, Uno, or Pico GPIO model. The bench uses a slow
  diagnostic pulse so you can see the switch state.
- Capture the handset with the [Uno receiver circuit](examples/arduino-ir-capture/wiring.uno.json)
  and [Arduino-IRremote capture sketch](examples/arduino-ir-capture/arduino-ir-capture.ino),
  or use the [MicroPython capture program](examples/micropython/ir_capture.py)
  and the supplied Pico or ESP32-S3 receiver wiring. Power the demodulator
  within its datasheet limits and match its carrier band. Verify the carrier
  frequency independently of the demodulated envelope.
- Capture both motion and neutral. Copy their mark/space durations to the
  [Arduino replay sketch](examples/arduino-ir-replay/arduino-ir-replay.ino) or
  call `move_then_stop` in the [MicroPython replay example](examples/micropython/ir_replay.py).
  [Arduino-IRremote raw capture and send documentation](https://github.com/Arduino-IRremote/Arduino-IRremote)
