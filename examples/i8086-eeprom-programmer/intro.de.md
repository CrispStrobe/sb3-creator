---
level: intermediate
age: 13+
prereqs: [gpio]
teaches: [i8088, i8255, ppi, 28c256, eeprom, programming, bus]
---
## Was du siehst
Ein 8088-Trainer mit einem 32-KiB-Firmware-ROM bei E0000h-FFFFFh (Resetvektor bei F8000h), einem 62256-SRAM bei 00000h-1FFFFh, zwei 8255-PPIs und einem 28C256-EEPROM als Ziel. Firmware-ROM und SRAM hängen über einen 74HC138-Speicherdecoder am Adress-/Datenbus der CPU. Das Ziel-EEPROM dagegen **nicht**: Seine Adressleitungen A0-A14 und Datenleitungen D0-D7 sind mit den beiden 8255-Portchips verbunden, und seine Steuereingänge /WE, /CE und /OE kommen von PPI2-Port B. PPI1 an den Ports 0300h-030Fh hat PA am EEPROM-Datenbus, PB an A0-A7 und PC an acht LEDs. PPI2 an 0310h-031Fh hat PA0-A6 an A8-A14, PB0-PB2 an /WE, /CE und /OE sowie PC0-PC7 an acht Schaltern mit 10-kΩ-Pulldowns. Eine 74HC00/74HC32/74HC04-Hilfsschaltung platziert die beiden PPIs im E/A-Bereich bei 0300h und 0310h.

## Probier das aus
1. Klicke auf **Run**. Das Programm initialisiert beide PPIs, legt das gewählte Schaltermuster an das EEPROM an, gibt einen /WE-Impuls, liest das Byte über PPI1-Port A zurück und zeigt das Ergebnis auf den acht LEDs sowie **LED0**–**LED7** im **Controller**.
2. Schließe **SW1** und **SW6** (Wert 42h) und warte einen Moment: Das zurückgelesene Byte 42h erscheint auf den LEDs. Öffne dann diese Schalter, schließe **SW0** und **SW7** (Wert 81h), und die LEDs wechseln auf 81h. Die Verzögerungsschleife macht jeden Rücklesewert sichtbar, bevor der nächste Durchlauf beginnt.
3. Beobachte die EEPROM-Pins in der Schaltungsansicht. In der Schreibphase legt PPI1 PA die Daten an und PPI2 PB zieht /CE und /WE nacheinander auf low und wieder auf high; das 28C256 übernimmt das Byte mit der abfallenden Flanke von /WE. In der Lesephase wird PPI1-Port A auf Eingang umgeschaltet, PPI2 zieht /OE und /CE auf low, und das EEPROM treibt den Datenbus zurück in PA.
4. Prüfe RAM 0400h im **Debugger**: Dort steht das zuletzt verifizierte Rücklesebyte. Das zeigt, dass das Bitmuster in AL von den D-Pins des EEPROMs kam und nicht vom Schalterport.

## Was passiert da
Ein 8255-PPI ist ein paralleler Schnittstellenchip: Die CPU schreibt ein Steuerwort in das Steuerregister (das vierte Registeroffset, 0303h für PPI1 und 0313h für PPI2), um festzulegen, welche Portbits Eingänge oder Ausgänge sind, und sendet dann Bytes mit OUT an die Ports bzw. liest Pinpegel mit IN. Hier liefern die beiden PPIs zusammen 15 Adressausgänge (PPI1 PB für A0-A7, PPI2 PA0-A6 für A8-A14), einen bidirektionalen 8-Bit-Datenport (PPI1 PA) und drei Steuerausgänge (PPI2 PB0-PB2). Da der 8088 keine integrierten parallelen GPIO-Pins hat, werden so bei echten Retro-Trainern parallele EEPROMs angesteuert. Die Firmware toggelt /CE und /WE, um das Byte an Adresse 0100h zu schreiben, schaltet den EEPROM-Ausgang beim Schreiben ab, um Buskonflikte zu vermeiden, und schaltet dann PPI1 PA auf Eingang und /OE auf aktiv, um das gespeicherte Byte zurückzulesen. Das Schreiben von 90h ins Steuerregister von PPI1 macht PA zum Eingang; 80h macht PA wieder zum Ausgang. Dieser Rücklesevorgang ist der Moment, in dem das Beispiel umschaltet: Das LED-Latch zeigt das letzte Byte, und die Schleife wartet, bevor sie die Schalter erneut abfragt.

## Warum das wichtig ist
EEPROM-Programmierer sind der Weg, Firmware in eingebettete Platinen zu bekommen, wenn sich kein reines ROM-Image über eine serielle Leitung laden lässt. Das Muster hier – ein Mikrocontroller oder eine CPU nutzt Allzweck-Parallelports als Adresslatch, Datenbus und Schreib-/Lesestrobos – ist dasselbe wie bei kleinen AVR-/8051-Programmierern und bei Z80-/808x-Erweiterungskarten. Dass das EEPROM nicht am CPU-Bus hängt, macht außerdem klar, dass die Pins eines Speicherchips nur Adress-, Daten- und Steuerleitungen sind: Wer diese Leitungen aus einem beliebigen Port treiben kann, kann den Chip programmieren oder auslesen.
