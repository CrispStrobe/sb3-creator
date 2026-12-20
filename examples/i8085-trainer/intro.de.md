---
level: intermediate
age: 12+
prereqs: [gpio]
teaches: [8085, i8085, 74hc373, 74hc244, 74hc374, port-io, multiplexed-bus]
---
## Was du siehst
Ein Intel-8085-Trainer mit 32 KiB 28C256-ROM bei 0000h-7FFFh, 32 KiB 62256-SRAM bei 8000h-FFFFh, einem externen 74HC373-Adresslatch am gemultiplexten AD0-AD7-Bus sowie E/A-Ports aus einem 74HC244-Eingangspuffer und einem 74HC374-Ausgangslatch. Acht klickbare Schalter speisen den 74HC244; acht LEDs hängen über 330-Ohm-Widerstände am 74HC374. Das ROM-Programm schreibt 5Ah nach RAM 8000h und kopiert dann in einer Schleife den Port 42h auf sich selbst, sodass die Schalter auf die LEDs gespiegelt werden.

## Probier das aus
1. Klicke auf **Run**. Sind alle Schalter offen, ziehen die Pulldowns die 74HC244-Eingänge auf Low und alle acht LEDs bleiben dunkel.
2. Klicke in **Controller** auf **SW0**–**SW7**. Ein geschlossener Schalter SWn zieht den passenden 74HC244-Eingang hoch; der 8085 führt IN 42h und OUT 42h aus, und die passende LED am 74HC374-Latch leuchtet. Die Anzeigen **LED0**–**LED7** spiegeln die Q-Ausgänge des Latches.
3. Öffne den **Debugger** und prüfe die 8085-Register und den Speicher. Der erste Befehl schreibt 5Ah nach 8000h und beweist den RAM-Pfad; jede Schleifenrunde erscheint im E/A-Trace als Lesen und Schreiben von Port 42h.
4. Suche den 74HC373 an AD0-AD7: Sein LE-Pin hängt an ALE, die Q-Ausgänge speisen A0-A7 beider Speicherchips. Ohne diesen externen Latch verschwindet das niedrige Adressbyte nach dem ALE-Impuls – der klassische Fehler eines gemultiplexten 8085-Busses.

## Was passiert da
Der 8085 teilt sich die unteren Adressbits A0-A7 mit dem Datenbus auf AD0-AD7. In der Adressphase pulst ALE hoch, damit ein externer 74HC373 das niedrige Byte festhält; danach tragen dieselben Pins Daten. A15 wählt den Speicher: Ist A15 low, ist /CE des 28C256 aktiv und das ROM belegt 0000h-7FFFh; ein 74HC00-NAND-Inverter zieht /CS des 62256 für 8000h-FFFFh auf Low. Der 8085 hat einen eigenen E/A-Adressraum mit 8-Bit-Portnummer. Port 42h ist richtungsabhängig: Ein Lesezugriff aktiviert den 74HC244 für das Schalterbyte, ein Schreibzugriff aktualisiert den 74HC374 für die LEDs.

## Warum das wichtig ist
Der 8085 machte 8-Bit-Mikrocomputer günstiger und einfacher, weil er Takt, Interruptvektoren und einen gemultiplexten Bus integrierte. Zu verstehen, warum ein externer Latch an AD0-AD7 nötig ist, ist die zentrale Hardware-Lektion, die einen 8085-Aufbau von einem 6502-Aufbau unterscheidet.
