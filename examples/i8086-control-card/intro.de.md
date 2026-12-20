---
level: intermediate
age: 12+
prereqs: [gpio]
teaches: [8086, 8088, 8255-ppi, 8254-pit, 8259-pic, interrupts, port-io]
---
## Was du siehst
Ein Intel-8088-Steuerkarten-Computer am Bus: ein 8255-PPI mit acht DIP-Schaltern an Port A, acht LEDs an Port B und einer Herzschlag-LED an Port C, ein 8254-PIT, der mit einem 8259-PIC verbunden ist, und eine 8255/8254/8259-Dekodierung aus 74HC-Logik. Die Hauptschleife kopiert fortlaufend das Schalterbyte von Port A auf die LEDs an Port B. Jeder PIT-Tick löst IRQ0 aus, der PIC ruft den Handler bei F800:0400h auf, und der Handler bestätigt mit EOI und kehrt mit IRET zurück. Bei jedem 32. Interrupt invertiert der Handler PC0, sodass die blaue Herzschlag-LED etwa einmal pro Sekunde blinkt.

## Probier das aus
1. Klicke auf **Run** und beobachte die LEDs. Bei geöffneten Schaltern bleiben die acht Haupt-LEDs dunkel, und die blaue Herzschlag-LED an PC0 wechselt etwa einmal pro Sekunde ihren Zustand.
2. Klicke im **Controller** auf **SW0**–**SW7**, um Schalter zu schließen oder zu öffnen. Die Pins von Port A folgen den Schaltern, der Gast liest Port 00h, und die passende LED an Port B leuchtet sofort. Die Anzeigen **LED0**–**LED7** spiegeln die Port-B-Pins wider, **HB** zeigt PC0.
3. Öffne den **Debugger** und prüfe den Zustand von 8255/8254/8259, oder pausiere und lies die Zähler: Der Zähler der Hauptschleife bei 0000:0500h und der Interruptzähler bei 0000:0502h laufen unabhängig voneinander, wobei der Interruptzähler bei 0502h mit jedem PIT-Tick um eins steigt.
4. Suche die Leitung von **pit1.OUT0** zu **pic1.IR0** und die beiden 74HC138-Decoder: Der Speicher wird über Y0/Y7 dekodiert, die E/A-Ports über OR-Baum, Inverter und Y0/Y1/Y2 (PPI 00h, PIT 20h, PIC 40h). Maskiert man IRQ0 im PIC oder trennt die Leitung von OUT0 nach IR0, hört die Herzschlag-LED auf zu toggeln, während die Hauptschleife weiterhin die Schalter auf die LEDs spiegelt.

## Was passiert da
Der 8088 hat keine eigenen GPIO-Pins; er erreicht Peripherie über den Bus. Der 8255 stellt Port A, Port B und Port C an den E/A-Adressen 00h, 01h und 02h bereit, die Schalter, LEDs und der Herzschlag sind also einfache Parallelport-Bits. Der Zähler 0 des 8254 teilt seinen 1,193-MHz-Takt durch 16384, und sein Ausgang OUT0 ist mit dem IRQ0-Eingang des 8259 verbunden. Der 8259 wandelt diese Anforderung in Interrupt-Typ 08h um; der Gast hat F800:0400h in die Interrupt-Vektortabelle eingetragen, und der Handler erhöht den Tick-Zähler, invertiert PC0 bei jedem 32. Tick und schreibt EOI (20h) an den PIC, damit der nächste Tick ankommen kann.

## Warum das wichtig ist
Das ist das klassische 8088-Trainermuster: eine CPU, ein Parallelport für Schalter und LEDs und ein Timer-Interrupt-Controller. Sobald du siehst, wie das Schalterbyte über den Bus zum LED-Port gelangt und ein Interrupt-Handler läuft, ohne die Hauptschleife anzuhalten, hast du die minimale Hardware, um fast jede frühe PC-Peripherie zu debuggen.
