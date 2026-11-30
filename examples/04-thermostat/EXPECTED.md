# 04-thermostat expected behaviour

The NTC connects from VCC to the ADC junction, with 10 kΩ from the junction to ground. The NTC is 10 kΩ at 25 °C, so the unheated junction is at half the supply voltage. It rises as the NTC gets warmer.

The 680 Ω resistor in series with the indicator LED is the simulated heat source. The program turns the heater on below ADC count 520 and off above 532. Inside the band it holds the previous state. At the default 25 °C bench temperature, the LED should turn on, go dark as the NTC warms, and come back on as it cools. The timing varies with the MCU and supply voltage.

```assert
# This sidecar assertion uses the 5 V bench.
net NTC_thermistor.b V 2.50 +-0.02
```
