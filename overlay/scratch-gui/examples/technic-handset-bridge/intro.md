# Technic handset bridge

Run the Blocks or Pseudocode program to see A forward and E reverse, then the
opposite directions. A forward drives the input of an optocoupler. Its
secondary circuit uses a separate 3 V source and lights the handset indicator
when the contact is active. The 1 GΩ resistor provides a reference for the
simulator. The other LEDs indicate switch-drive outputs.

Select the ESP32-S3, classic ESP32, Uno, or Pico circuit to reseat the
controller. The two ESP32 benches use a GPIO model. Radio frames are sent
by the ESP32 firmware on a real board. For handset wiring, measure each
contact pair and use a normally open isolated switch rated for that circuit.
