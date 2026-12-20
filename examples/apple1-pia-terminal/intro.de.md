---
level: intermediate
age: 12+
prereqs: [gpio]
teaches: [6502, w65c02, mc6821, pia, parallel-io, memory-mapped-io]
---
## Was du siehst
Ein W65C02-Computer mit einer Apple-1-artigen Terminal-Schnittstelle: ein 32-KiB-28C256-ROM bei 8000h-FFFFh, ein 32-KiB-62256-SRAM bei 0000h-3FFFh und ein Motorola-MC6821-Peripheral-Interface-Adapter bei 4000h-4FFFh. Das ROM-Programm konfiguriert PIA-Port A als Eingang mit acht Schaltern und Port B als Ausgang, der acht LEDs über 330-Ω-Widerstände treibt. Die PIA-Registerauswahl und die Chip-Selects werden mit 74HC00-Glue-Logik und den Adressleitungen A12-A15 dekodiert.

## Probier das aus
1. Klicke auf **Run**. Bei offenen Schaltern werden die PIA-Eingänge an Port A durch ihre 10-kΩ-Widerstände niedrig gehalten, daher bleiben alle acht LEDs dunkel.
2. Klicke im **Controller** auf **SW0**–**SW7**. Ein geschlossener Schalter zieht den passenden PIA-PA-Eingang hoch; das Programm liest Port A und schreibt Port B, sodass die passende LED leuchtet. Die Anzeigen **LED0**–**LED7** spiegeln die PIA-Port-B-Pins.
3. Öffne und schließe mehrere Schalter, um ein Byte aus LEDs zu bilden: Jeder Schalter steuert ein Bit, SW0 ist Bit 0 und SW7 ist Bit 7.
4. Suche den MC6821 und seine vier Register: 4000h ist ORA/DDRA, 4001h ist CRA, 4002h ist ORB/DDRB und 4003h ist CRB. Das Programm wählt das jeweilige Datenregister über Bit 2 des zugehörigen Steuerregisters aus, bevor es den Port nutzt.

## Was passiert da
Der MC6821 PIA ist ein Parallelschnittstellen-Chip mit zwei 8-Bit-Ports und zwei Datenrichtungsregistern. Das Schreiben von 00h in das DDRA-Register macht alle PA-Pins zu Eingängen, sodass die Schalter als Logikpegel gelesen werden; das Schreiben von FFh in DDRB macht alle PB-Pins zu Ausgängen, sodass der Latchwert an den LEDs erscheint. Die Steuerregister CRA und CRB wählen aus, ob eine Portadresse das Datenregister oder das Richtungsregister erreicht, und die 74HC00-Glue-Logik dekodiert die Chip-Selects CS0, CS1 und /CS2 des PIA aus dem Adressbus. Der W65C02 liest und schreibt diese Register mit gewöhnlichen speichergemappten LDA- und STA-Befehlen.

## Warum das wichtig ist
Die PIA ist die klassische Brücke zwischen Mikroprozessorbus und Außenwelt: Dasselbe Portpaar mit konfigurierbarer Richtung findet sich im Apple-1, im Commodore PET, im Motorola-6800-Trainer und in unzähligen Industriecontrollern. Sobald du siehst, wie speichergemappte Port-A-Schalter durch die PIA-Register zu Port-B-LEDs fließen, kennst du das Grundmuster für Tastaturen, Displays, Latchs und Handshakes auf fast jedem 8-Bit-Computer.
