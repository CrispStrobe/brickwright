# Schieberegister, Siebensegmentanzeige und TMP36 · STM32G030

Starte die Firmware und öffne die serielle Konsole. Die LEDs zeigen das Byte 0xA5 und danach das Siebensegmentmuster für A. Das 74HC165 liest 0xA5 von seinen verdrahteten Eingängen. Das Programm misst die Spannung des TMP36 über den MCP3008 und meldet `BUS OK`.

[Pinbelegung, fünf Quellprogramme und Simulatorprüfung](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-gpio-peripherals.md)
