# Pico 2 BMP280 temperature and pressure

Run the simulation to take one compensated sample. GP5 is SCL and GP4 is SDA. CSB and SDO are high for I²C address 0x77. The fixture models −12.50 °C and 98,760 Pa. A read at the unused address checks that the program clears the previous sample on error.

[CrispLib](https://github.com/CrispStrobe/CrispLib/blob/main/docs/native-display-sensor-servo.md)
