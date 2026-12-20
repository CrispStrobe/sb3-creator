---
level: intermediate
age: 12+
prereqs: [gpio]
teaches: [m6809, mc6809, mc6850, mc6821, acia, pia, port-io]
---
## Was du siehst
Ein Motorola-MC6809-Trainer mit 32 KiB 62256-SRAM bei 0000h-7FFFh, einem 4-KiB-28C256-ROM-Abbild bei F000h-FFFFh, einer MC6850-ACIA-Serienkonsole bei A000h-BFFFh und einem MC6821-PIA bei C000h-DFFFh. Acht klickbare Schalter an PIA-Port A speisen acht LEDs an Port B über 330-Ohm-Widerstände. Das ROM-Programm ab F000h initialisiert PIA und ACIA und kopiert dann in einer Schleife Port A nach Port B; jedes empfangene Serienbyte gibt es über TX zurück, sodass es in der Serienkonsole erscheint.

## Probier das aus
1. Klicke auf **Run**. Sind alle Schalter offen, bleiben die acht LEDs dunkel. Sende in der Serienkonsole ein Zeichen; die ACIA gibt es identisch zurück.
2. Klicke in **Controller** auf **SW0**–**SW7**: Die PIA-Port-A-Pins folgen den Schaltern, der 6809 liest C000h und schreibt C002h, und die passende LED an Port B leuchtet. Die Anzeigen **LED0**–**LED7** spiegeln die PIA-Ausgangspins.
3. Öffne den **Debugger** und prüfe die 6809-Register und den Speicher ab F000h; der Reset-Vektor bei FFFEh zeigt auf F000h. Die PIA-Register liegen bei C000h-C003h, die ACIA-Register bei A000h-A001h.
4. Suche die 74HC00-Decodergatter: A15=0 wählt das RAM, A15=1 zusammen mit A14/A13 die ACIA; vier NAND-Gatter decodieren F000h-FFFFh für das ROM. Verschiebt man eine Adressleitung, verschiebt sich das Fenster oder die Extraktion wird abgelehnt.

## Was passiert da
Der MC6809 ist eine 8/16-Bit-CPU mit 16-Bit-Adressbus, den Stackzeigern X, Y, U und S sowie vielen indizierten Adressiermodi. Der Trainer nutzt die erweiterte direkte Adressierung: LDA $C000 liest PIA-Port A, STA $C002 schreibt Port B, und LDA $A000 prüft das ACIA-Statusbit RDRF, bevor A001h gelesen und zum Zurückgeben beschrieben wird. Das MC6821-PIA hat vier Register, ausgewählt über RS1:RS0: DDRA/CRA und ORB/CRB konfigurieren und bedienen die beiden 8-Bit-Ports. Die MC6850-ACIA ist der serielle UART: Nach einem Master-Reset wählt Steuerbyte 15h acht Datenbits, keine Parität, ein Stoppbit und Teiler /16.

## Warum das wichtig ist
Der 6809 steckte in klassischen 8-Bit-Rechnern wie dem Tandy Color Computer und vielen industriellen Trainern. CPU, Speicherkarte, paralleler PIA und serielle ACIA gemeinsam auf einem Board zu sehen, ist das Muster aller Mikrocomputer dieser Generation: Für die CPU zählt nur, welches Adressfenster der Decoder einem Chip zuweist.
