---
level: beginner
age: 10+
teaches: [led-matrix, max7219, spi, pixel]
---
## Was du siehst
Ein Balken aus acht leuchtenden Pixeln wandert über die 8×8-Matrix.

## Probier das
1. Wähle Chip und Sprache und wechsle dann in den **Simulationsmodus**.
   Beobachte, wie der Balken über die Matrix wandert.
2. Öffne **Code**, um eine Sprachversion zu bearbeiten. Ändere das
   Musterbyte von 255 auf 129, um nur die beiden äußeren Pixel
   einzuschalten. Wähle danach **In der Schaltung ausführen**.

## Was passiert hier
Das Programm stellt die Helligkeit ein, schaltet die Zifferndekodierung
aus und aktiviert alle acht Zeilen. Über DIN, CLK und LOAD sendet es
eine Zeilenadresse und ein Musterbyte. Alle 200 Millisekunden wechselt
das Leuchtmuster zur nächsten Zeile.
