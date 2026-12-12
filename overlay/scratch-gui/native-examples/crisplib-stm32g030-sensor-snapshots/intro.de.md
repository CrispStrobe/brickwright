# STM32G030 liest fünf I²C-Sensoren

Wechsle in den **Simulationsmodus**. Der STM32G030 liest den Farbsensor
TCS34725, Stromsensor INA219, Bewegungssensor MPU6050, Lichtsensor
VEML7700 und Luftqualitätssensor SGP30. Die Firmware prüft die Messwerte
und meldet `SENSOR OK` über USART1.

PA0 führt SCL, PA1 führt SDA. Beide Leitungen haben 4,7-kΩ-Pull-ups
nach 3,3 V. Der SGP30 steht für ein Breakout mit Spannungsregler und
I²C-Pegelwandler.
