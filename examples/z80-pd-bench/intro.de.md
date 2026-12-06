---
level: advanced
age: 16+
prereqs: []
teaches: [z80-cpu, retro-computing, address-decoding, glue-logic]
---
## Was du siehst

Dieser Z80-Computer auf vier Steckbrettern basiert auf dem USB-FIFO-Entwurf
von PainfulDiodes. Er hat 32 KiB ROM, 32 KiB RAM, acht LEDs und vier DIP-Schalter.

## Probier das

1. Klicke auf Start. Das mitgelieferte ROM schaltet die LEDs von 0 bis 7
   der Reihe nach ein und beginnt dann wieder bei 0.
2. Öffne **Build Machine** und wähle **Switch Mirror**. Mit den vier DIP-Schaltern
   auf dem dritten Steckbrett steuerst du die LEDs 0–3.
3. Verfolge A15 von der CPU zur Speicherdekodierung. Wenn /MREQ auf Low liegt,
   wählt A15 das ROM in der unteren oder das RAM in der oberen Speicherhälfte aus.

## So funktioniert Port 0

Die CPU signalisiert einen I/O-Zugriff über /IORQ. Beim Schreiben auf Port 0
übernimmt das 74HC374-Latch den neuen Wert für die LEDs. Beim Lesen von Port 0
legt der 74HC244-Puffer die Werte der DIP-Schalter auf den Datenbus.

Im Original tauscht ein FTDI UM245R USB-FIFO Bytes mit dem Host aus.
Dieses Beispiel simuliert die Schalter und LEDs. Für serielle I/O gibt es den
[Z80 Breadboard Computer](../z80-bench) mit seinem MC6850-ACIA.
