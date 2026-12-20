---
level: intermediate
age: 12+
prereqs: [gpio]
teaches: [8086, 8088, adc0809, dac0832, 8255-ppi, analog-to-digital]
---
## Was du siehst
Eine Intel-8088-Samplingkarte am Bus: ein ADC0809 mit acht analogen Eingängen an den E/A-Ports 0300h-030Fh, ein 8-Bit-DAC0832 an 0310h-031Fh und ein 8255-PPI an 0320h-032Fh. Zwei Potenziometer teilen die 5-V-Schiene auf analoge Spannungen an den ADC-Kanälen 0 und 1 herunter. Acht 74HC-Logikchips dekodieren den Speicher: 62256-SRAM bei 00000h-1FFFFh und 28C256-ROM bei E0000h-FFFFFh. Das ROM-Programm wählt einen ADC-Kanal, wartet auf das End-of-Conversion-Bit, liest den Wandlerwert, zeigt ihn an acht LEDs an Port B und schreibt denselben Wert an den DAC.

## Probier das aus
1. Klicke auf **Run**. Der Schalter **Channel** ist anfangs offen, daher tastet das Programm ADC-Kanal 0 ab. Ziehe den Regler **ADC0 pot**, um zu sehen, wie sich die acht LEDs von 00000000 bei 0 V in Richtung 11111111 bei 5 V ändern.
2. Klicke auf **Channel**, um den PA0-Schalter zu schließen. Das Programm wählt nun ADC-Kanal 1; ziehe **ADC1 pot** und beobachte, wie die LEDs unabhängig diesem Kanal folgen.
3. Beobachte die Anzeigen **LED0**–**LED7**: Sie spiegeln die Ausgangspins von PPI-Port B, ein Bit pro LED, mit LED7 als höchstem Bit. Öffne den **Debugger** und prüfe das 8255-Ausgangslatch, den E/A-Trace der 8088 und den Zustand des DAC.
4. Suche den E/A-Decoder: Der 74HC138 dekodiert das Samplingkartenfenster, Y0 steuert ALE/START/OE des ADC über einen Inverter, Y1 wählt den DAC und Y2 das 8255. Was passiert auf dem Papier, wenn die EOC-Leitung fehlt? Die Warteschleife dreht endlos.

## Was passiert da
Der ADC0809 enthält einen analogen 8-Kanal-Multiplexer und einen Wandler nach dem Prinzip der sukzessiven Approximation. Das Schreiben an den Kanalport (0300h für Kanal 0, 0301h für Kanal 1; A0-A2 wählen den Multiplexerkanal) startet eine Wandlung; das Programm fragt Port 0308h ab, bis das EOC-Bit gesetzt ist, und liest dann den 8-Bit-Wert an Port 0300h. Der DAC0832 ist ein zweifach gepufferter multiplizierender DAC: Mit fest verdrahteten Transfer- und Schreibsignalen aktualisiert ein Schreibzugriff auf Port 0310h sein Ausgangslatch sofort. Das 8255-PPI gibt der 8088 einen parallelen Schaltereingang an PA0 und einen 8-Bit-LED-Ausgang an Port B, sodass der abgetastete Wert ohne zweiten Wandler oder serielles Terminal sichtbar wird. Der Adressdecoder nutzt die Leitungen M/IO, A8-A15 und A4-A6 der 8088, um ADC, DAC und PPI in ein kleines E/A-Fenster bei 0300h-037Fh zu legen.

## Warum das wichtig ist
Samplingkarten dieser Art verbanden frühe Mikrocomputer mit der analogen Welt: ein Multiplex-ADC für Sensoren, ein DAC für Steuerspannungen oder Ton und ein Parallelport für Status und Bedienelemente. Sobald du siehst, wie Kanalauswahl, EOC-Abfrage und ein Wert von Port 0300h zu den LEDs und zum DAC wandern, kennst du das Muster hinter Datenerfassungskarten, digitaler Audioausgabe und geschlossenen Regelkreisen.
