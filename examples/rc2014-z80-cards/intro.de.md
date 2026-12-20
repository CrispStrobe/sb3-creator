---
level: intermediate
age: 12+
prereqs: [gpio]
teaches: [z80, rc2014, 74hc244, 74hc374, port-io, card-bus]
---
## Was du siehst
Ein Z80-Kartenrechner im RC2014-Stil aus steckbaren Modulen: ein 28C256-ROM bei 0000h-7FFFh, ein 62256-SRAM bei 8000h-FFFFh, eine MC6850-ACIA-Serialkarte an den Ports 80h-FFh, eine 74HC244-Eingangspufferkarte an den Ports 00h-7Fh und eine 74HC374-Ausgangslatchkarte an den Ports 00h-7Fh. Acht Controller-Schalter steuern die 74HC244-Eingangskarte über 10-kΩ-Abzugswiderstände. Acht LEDs hängen über 220-Ω-Widerstände an den Ausgängen des 74HC374. Das ROM-Programm liest den Eingangspuffer an Port 00h, schreibt dasselbe Byte an den Ausgangslatch an Port 00h und wiederholt das.

## Probier das aus
1. Klicke auf **Run**. Bei offenen Schaltern sind die 74HC244-Eingänge über die Abzugswiderstände niedrig, daher bleiben alle acht LEDs dunkel.
2. Klicke im **Controller** auf **SW0**–**SW7**. Jeder geschlossene Schalter zieht den passenden 74HC244-Eingang hoch; das Programm liest Port 00h und schreibt das Byte an den 74HC374-Latch, sodass die passende LED leuchtet. Die Anzeigen **LED0**–**LED7** spiegeln die Latch-Ausgangspins.
3. Probiere ein Muster über die LEDs aus, indem du SW0, dann SW1, dann SW2 schließt und so weiter. Da die 74HC244-Lesung und der 74HC374-Schreibzugriff sich den Portbereich 00h-7Fh teilen, nutzt die Busdekodierung /RD für den Eingangspuffer und /WR für den Ausgangslatch.
4. Suche die drei 74HC00-Glue-Chips und den 74HC32: Sie dekodieren Adressleitung A15 in die untere ROM- und obere RAM-Hälfte und qualifizieren die E/A-Karten mit /IORQ, A7 und /RD bzw. /WR. Die ACIA-Karte liegt an den Ports 80h-FFh mit CS1 an A7.

## Was passiert da
Die RC2014-Idee ist eine Rückwandplatine mit kleinen Karten für genau eine Aufgabe: CPU, Takt, ROM, RAM, serielle Schnittstelle, Eingabe und Ausgabe. Takt und CPU treiben hier einen gemeinsamen 8-Bit-Datenbus und 16-Bit-Adressbus; jede Karte dekodiert nur die Adress- und Steuerleitungen, die sie braucht. Die 74HC244-Eingangskarte ist ein 8-Bit-Tristate-Puffer, daher liest die CPU die Schalterpegel an Port 00h. Die 74HC374-Ausgangskarte ist ein 8-Bit-Latch, daher speichert ein Schreibzugriff auf Port 00h das Byte und hält es an den LEDs. Die 74HC00/74HC32-Glue-Logik lässt beide Karten denselben Portbereich teilen, ohne Buskonflikt, weil nur der Puffer auf Lesen und nur der Latch auf Schreiben antwortet.

## Warum das wichtig ist
Kartenbusse wie RC2014, S-100 und die ISA-Steckplätze des IBM PC sind der Weg, auf dem frühe Mikrocomputer von einer Platine zu einem System wuchsen: Eine CPU spricht mit adressierbaren Karten, und jede Karte ergänzt Speicher, serielle E/A oder einen Parallelport, ohne die CPU zu ändern. Sobald du siehst, wie die IN- und OUT-Zyklen des Z80 Eingangspuffer und Latchkarte ansteuern, kannst du fast jede busgestützte Peripherie lesen und debuggen.
