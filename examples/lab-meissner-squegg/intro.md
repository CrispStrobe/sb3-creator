# An oscillator that switches itself on and off

A Meissner oscillator on a ferrite rod makes a medium-wave carrier, and a crystal set 22 cm away listens. The transistor sets its own operating point: the harder it oscillates, the more its base rectifies, and the charge that leaves on the base reservoir turns it down again. A slide switch puts a big capacitor across the emitter resistor; two more switches can turn the coupling winding round.

**Teaches:** phase condition of an oscillator, self-bias, squegging (self-interrupted oscillation)

## What to do

The live simulator can fail during startup or when the large bypass is switched in. The expected-behavior notes describe the full-carrier reference. Open **Meissner oscillator with comparator quench** to try a live circuit that uses its own carrier to interrupt and restart the oscillator.

## What you should see

- Big bypass off: the transmitter runs steadily (its tank swings about 8.5 V); the receiver gets a steady carrier and the earphone stays quiet.
- Big bypass on: the full-carrier reference produces about 1,057 bursts per second. The resulting receiver signal would sound like a 1 kHz tone. The Circuit simulator currently cannot reproduce the bursts in this setting.
- With the winding reversed nothing oscillates at all.

## Why it works

While it oscillates, the transistor rectifies its own drive, and the base current charges the reservoir capacitor at the base negative, which turns the transistor down. The reservoir is fed back up only slowly, through 0.7 MΩ. With the small emitter capacitor the 1 kΩ emitter resistor keeps the stage's gain at the carrier moderate: each start overshoots a little, and the swing and the bias settle together at one size. With the big one the full gain is there. Every start overshoots so hard that the rectified current drives the reservoir far past cut-off, and the oscillation dies. Only when the reservoir has recharged, about a millisecond later, does it start again. Reversed, the coupling winding feeds back the opposite of what the tank is doing, so every start is cancelled.
