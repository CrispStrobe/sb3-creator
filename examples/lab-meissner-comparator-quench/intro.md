# Meissner oscillator with comparator quench

The ferrite-rod oscillator makes a carrier. A diode samples its swing and charges a capacitor. When the sample crosses the threshold, the LM393 pulls the transistor’s bias low. The sample then falls, the comparator releases the bias, and the oscillator starts again.

1. Start **Sim** with the threshold at its initial 5%. The crystal earphone plays a rough tone near 1 kHz.
2. Raise the **Quench threshold** to 30%. The comparator stays released, the carrier runs steadily, and the earphone goes quiet.
3. Set the threshold back to 5% and reverse both feedback switches. The transistor loses positive feedback, so the carrier dies.

The 10 nF capacitor and 68 kΩ resistor give the detected voltage time to fall between bursts. The 2.2 MΩ feedback resistor gives the comparator two thresholds, so small changes near the switching point do not repeatedly toggle its output.
