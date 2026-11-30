# Meissner oscillator with comparator quench

- At a 5% threshold, the oscillator's RF envelope repeatedly falls below 0.01 V and rises above 5 V. The comparator output alternates between below 1 V and above 8 V, and the crystal earphone reproduces the burst rate near 1 kHz.
- At a 30% threshold, the comparator output stays above 8 V. The RF swing settles near 8.8 V and the earphone is silent.
- With both feedback switches reversed and the threshold at 5%, the tank swing stays below 1 mV and the earphone is silent.

A 7 pF pickup samples the tank without connecting the detector directly across it. The 68 kΩ resistor discharges the detector's 10 nF capacitor, while the 2.2 MΩ feedback resistor sets different trip and release thresholds. The LM393's open-collector output clamps the transmitter bias through a diode.

The full-carrier circuit in `test/fixtures/meissner-comparator-quench.cir` reproduces the burst and pause cycle in ngspice 47. Its idealized comparator and junction models give a repetition rate of about 1.4 kHz.

```assert
# Supply voltage
net vsource_2.pos V 9.00 +-0.01
```
