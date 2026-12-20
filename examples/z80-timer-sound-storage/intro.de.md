---
level: intermediate
age: 13+
prereqs: [gpio]
teaches: [z80, z8430, ctc, ay-3-8912, compactflash, timer, interrupts, storage]
---
## Was du siehst
Ein Z80-Trainer mit 32 KiB 28C256-ROM bei 0000h-7FFFh, 32 KiB 62256-SRAM bei 8000h-FFFFh, einem Z8430-CTC-Timer an den Ports 10h-13h, einem AY-3-8912-Soundchip an 20h/21h, einer 8-Bit-CompactFlash-Karte an 30h-37h, einem 74HC374-LED-Latch an 40h und einem 74HC244-Schalterpuffer an 50h. Ein 74HC138 decodiert das E/A-Fenster mit 74HC00/74HC04-Hilfsgattern. Das ROM konfiguriert CTC-Kanal 0 für IM-2-Interrupts, initialisiert AY-Ton A, schreibt die AY-Zustandsbytes in CompactFlash-Sektor 0 und spiegelt dann in einer Schleife die acht Schalter auf die acht LEDs. Jeder Timer-Interrupt führt die ISR bei 0200h aus, erhöht einen RAM-Zähler und wechselt die AY-Tonperiode zwischen 100 und 150.

## Probier das aus
1. Klicke auf **Run**. Die Anzeigen **LED0**–**LED7** folgen **SW0**–**SW7** im **Controller**: Die Hauptschleife liest den 74HC244 an Port 50h und schreibt den 74HC374 an Port 40h. Der AY-Kern erzeugt Ton und wechselt mit den CTC-Interrupts zwischen zwei Tonperioden.
2. Öffne den **Debugger** und prüfe den RAM-Zähler bei 8002h: Er erhöht sich pro Timer-Interrupt und zeigt, dass die CTC-Vektortabelle bei 8000h und die ISR bei 0200h laufen. Der CTC ist mit Vektorbasis 0, Steuerbyte 85h und Zeitkonstante 50 programmiert.
3. Betrachte den CompactFlash-Zustand: Sektor 0 beginnt mit den vier gespeicherten AY-Bytes (100, 0, 62, 15), gefolgt von Nullen, geschrieben über den Datenport 30h nach den LBA-Registern und dem WRITE-SECTORS-Befehl 30h. Das ist eine echte 8-Bit-Task-File-CF-Karte am Z80-Portbus, kein speichergemapptes Gerät.
4. Verfolge den E/A-Decoder: Die 74HC138-Ausgänge Y1..Y5 wählen CTC (10h-1Fh), AY (20h-2Fh, Y2 über einen Inverter auf A8), CompactFlash (30h-3Fh), Ausgangslatch (40h-4Fh) und Eingangspuffer (50h-5Fh), sobald /IORQ low ist. Verschiebt man eine Adressleitung, verschiebt sich das decodierte Portfenster oder die Extraktion wird abgelehnt.

## Was passiert da
Der Z8430-CTC ist ein Vierkanal-Zähler/Timer. Kanal 0 arbeitet im Timer-Modus mit Interrupt-Freigabe, Vorteiler 16 und Zeitkonstante 50 und fordert alle 800 CPU-Takte einen Interrupt an. Im IM-2-Modus liest der Z80 einen Vektor aus der Tabelle bei 8000h; die ISR bestätigt den Interrupt mit RETI. Der AY-3-8912 ist ein programmierbarer Dreistimm-Soundgenerator: Ein gerader Port schreibt die Registerauswahl, der folgende ungerade Port den Wert, sodass die ISR bei jedem Tick die Periodenregister R0/R1 von Ton A sowie Mixer und Lautstärke ändert. Die 8-Bit-CompactFlash-Karte stellt die üblichen acht Task-File-Register bereit: LBA0-LBA2 setzen, Befehl 30h über den Kommandoport senden und 512 Datenbytes über Port 30h schreiben. Mit Z80-IN/OUT-Befehlen erscheinen Schalterpuffer, LED-Latch, Timer, Soundchip und Speicherkarte als einfache Byte-Ports.

## Warum das wichtig ist
Dies ist das Z80-Peripheriemuster hinter klassischen Heimcomputern, Arcade-Platinen und eingebetteten Steuerungen: Ein Timer treibt periodische Interrupts, ein Soundchip liefert programmierbare Töne und eine Speicherkarte hält persistente Zustände über ein kleines Task-File-Portfenster. Timer, Sound und Speicher nebeneinander zu sehen zeigt, wie unabhängige Karten sich einen CPU-Bus über Adressdecodierung und wenige E/A-Befehle teilen.
