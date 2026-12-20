---
level: intermediate
age: 13+
prereqs: [gpio]
teaches: [8086, 8088, ne2000, ethernet, 8255-ppi, lan, remote-dma]
---
## Was du siehst
Ein Intel-8088-PC mit 32 KiB 28C256-ROM ab F8000h, 62256-SRAM ab 00000h, einem 8255-PPI an den E/A-Ports 0300h-031Fh und einer NE2000-Ethernet-Karte an 0320h-033Fh. Acht klickbare Schalter an PPI-Port A steuern acht LEDs an Port B. Drei Status-LEDs an Port C zeigen den Fortschritt der Karte: **INIT** (Karte initialisiert), **TX** (PING42 gesendet) und **RX** (Peer-Antwort empfangen). Das Gast-ROM initialisiert die NE2000, sendet den Frame `PING42` an die MAC-Adresse `02:00:00:80:00:0b`, spiegelt die Schalter auf die LEDs und fragt den Empfangsring der Karte ab. Ein Peer am selben lokalen Hub kann mit `PONG99` antworten; die Antwort landet im Ring der Karte, wird nach RAM 0500h kopiert und schaltet **RX** ein.

## Probier das aus
1. Klicke auf **Run**. Die LEDs **INIT** und **TX** leuchten: Das 8255-Steuerwort 90h macht Port A zum Eingang sowie Ports B/C zu Ausgängen, die NE2000 wird zurückgesetzt und in den 8-Bit-Byte-Modus versetzt, ihre MAC über Seite 1 geschrieben und der 20-Byte-Frame aus der Sendeseite mit `START | TXP` verschickt.
2. Klicke in **Controller** auf **SW0**–**SW7**. Die Hauptschleife liest Port 0300h und schreibt Port 0301h, sodass die passenden LEDs an Port B den Schaltern folgen. Die Anzeigen **LED0**–**LED7** spiegeln die 8255-Port-B-Pins.
3. Öffne den **Debugger** und prüfe die 8088-Register und RAM-Marken: `[0400h]` = 1 vermerkt das Senden, `[0401h]` = 1 das Lesen einer Antwort, und `[0500h]` enthält den 60-Byte-Ethernet-Rahmen. Ohne Peer am lokalen Hub bleibt **RX** dunkel, während die Schalter weiter gespiegelt werden.
4. Suche den E/A-Decoder: Ein 74HC138 mit 74HC00/74HC32/74HC04-Hilfsgattern decodiert die Ports 0300h-031Fh (Y0, PPI) und 0320h-033Fh (Y1, NE2000), wenn M/IO low und A8/A9 high sind. Die Karte nutzt A0-A4 für ihr 32-Register-Fenster; Port 0330h ist der Remote-DMA-Datenport.

## Was passiert da
Die NE2000 ist ein DP8390-artiger Ethernet-Controller hinter 32 E/A-Ports. Ihr 16-KiB-Pufferspeicher liegt nicht im Speicherraum der CPU: Der Treiber erreicht ihn nur per Remote-DMA, indem er eine Adresse in RSAR, eine Anzahl in RBCR, einen Remote-Write oder -Read im Kommandoregister setzt und Bytes über den Datenport bei +10h schickt. Ein Sendeframe wird in eine Seite (hier 40h) geschrieben, Seite und Byteanzahl kommen in TPSR/TBCR, und TXP sendet ihn. Empfangene Frames landen in einem Ring zwischen PSTART und PSTOP, jeweils mit vier Byte Kopfdaten (Status, nächste Seite, Länge low/high); der Host liest Kopf und Nutzdaten und erhöht danach BNRY, damit im Ring wieder Platz ist. Das 8255-PPI gibt dem 8088 einfache Schaltereingänge und LED-Ausgänge, ohne ein serielles Terminal zu benötigen.

## Warum das wichtig ist
Die NE2000 ist die klassische ISA-Ethernet-Karte, für die MS-DOS- und frühe Linux-Treiber geschrieben wurden. Ihr Registerfenster, Remote-DMA-Puffer, Sendeseite und Empfangsring offline arbeiten zu sehen zeigt dieselben Bausteine wie echte Netzwerktreiber – Initialisierung, MAC-Programmierung, Frame-Senden und Ringpuffer-Empfang – ohne ein Hostnetzwerk zu berühren oder von einem Cloud-Dienst abzuhängen.
