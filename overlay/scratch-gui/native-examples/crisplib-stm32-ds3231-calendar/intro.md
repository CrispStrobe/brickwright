# Set the DS3231 calendar

The program rejects 29 February 2023, sets 29 February 2024 at 23:58:59,
and reads the whole calendar back. The weekday is Thursday (5 on a
Sunday-first clock). Run the simulation and look for the success message
in the serial console.

The DS3231 is at I²C address 0x68. SCL is PA0 and SDA is PA1 on both STM32
profiles. The other I²C devices on the fixture have different addresses
and are available for experiments.

The [DS3231 API and example sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-api/ds3231.md#set-the-calendar-on-stm32)
show how to change the date and rebuild in each language.
