# A VHF superhet that tracks across the band

An FM receiver for the whole VHF broadcast band, with its local oscillator built from a single RF transistor. One tuning voltage moves two tuned circuits, the aerial's and the oscillator's. They are dimensioned so that they stay 10.7 MHz apart from one end of the band to the other. A marker carrier just below the band shows where the dial has to start.

**Teaches:** tracking two varicap-tuned circuits, a padding capacitor, a discrete Colpitts oscillator at VHF, setting the band start by trimming the oscillator coil

## What to do

Click **Sim** and listen in the earphone: the 98 MHz station plays a 1 kHz tone. Turn the **tuning pot** down to about 0.15 for the 92 MHz station (600 Hz) and up to about 0.78 for 106 MHz (1.5 kHz). At the pot's low end stop you hear the marker's 400 Hz.

## What you should see

- Each station appears at its own place on the pot, equally clear at both ends of the band.
- At the low end stop: the marker carrier just below the band.
- With the oscillator coil detuned (its inductance a few per cent off), the marker is gone from the end stop: the whole band has shifted.

## Why it works

A varicap's capacitance falls with its reverse voltage. The aerial tank has a fixed capacitor in parallel with its varicap, which narrows its tuning range to the band's ratio of about 1.25. The oscillator has to cover a slightly smaller ratio, because its frequency is always 10.7 MHz higher. A padding capacitor (470 pF) in series with its varicap squeezes the range just enough. With the right coils both tanks then follow the same varicap law and keep their distance across the band. Without that, they would agree near one setting only. The oscillator coil sets where the band starts: a few per cent more inductance and the end stop lands below the marker, every station further up the dial.
