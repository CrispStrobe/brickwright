REM Output latches survive mode changes; a pull-up input sees a wired button.
REM Pico: GP15 through a resistor and LED to GND; GP3 through a button to GND.
PROCpinMode(15, "output")
PROCdigitalToggle(15)
PROCdelay(10)
PROCpinMode(15, "input-pullup")
PROCdelay(10)
PROCpinMode(15, "output")
PROCdelay(10)
PROCdigitalToggle(15)
PROCpinMode(3, "input-pullup")
PRINT FNdigitalRead(3)
PROCdelay(20)
PRINT FNdigitalRead(3)
PROCpinMode(3, "input")
PRINT FNdigitalRead(3)
PRINT FNmillis
END
