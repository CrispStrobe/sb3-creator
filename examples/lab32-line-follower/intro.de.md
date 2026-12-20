---
level: intermediate
age: 12+
prereqs: [comparators]
teaches: [lm393, comparator, 74hc32, h-bridge, motor, control]
---
## Was du siehst
Ein Linienfolger-Roboter aus drei analogen Liniensensoren, zwei LM393-Komparatoren, einem 74HC32-ODER-Gatter, einer Dual-H-Brücke und zwei Gleichstrommotoren — ganz ohne Mikrocontroller. Drei Potentiometer modellieren die linken, mittleren und rechten Sensoren: Jeder Schleifer lässt sich zwischen 0 (dunkel) und 1 (helle Linie) schieben und deckt damit 0–5 V Sensorbereich ab. Ein 10-kΩ/10-kΩ-Spannungsteiler erzeugt eine feste 2,5-V-Referenz. Jeder Komparator vergleicht einen Sensor mit dieser Referenz und zieht seinen Open-Collector-Ausgang low, wenn der Sensor dunkel ist; 10-kΩ-Pull-ups machen aus den freigegebenen Ausgängen saubere Logikpegel. Die 74HC32-ODER-Gatter kombinieren die Sensoren so, dass der Mittensensor beide Räder antreibt, der linke Sensor das linke Rad stoppt, während das rechte weiterläuft, der rechte Sensor genau spiegelbildlich wirkt und alle drei dunkel beide Motoren abbremsen.

## Probier das aus
1. Mit den Startstellungen der Schieber (links 0,2, Mitte 0,8, rechts 0,2) liegt der Mittensensor über 2,5 V: Beide Komparatorbits steuern beide Räder vorwärts, und beide Motoren drehen gemeinsam.
2. Ziehe **Center sensor** unter 0,5 (dunkel) und **Left sensor** über 0,5 (Linie). Der linke Komparatorausgang geht high, der linke H-Brücken-Eingang wird nicht mehr angesteuert, das linke Rad bremst bis zum Stillstand, während das rechte weiterdreht — der Roboter dreht nach links zurück zur Linie.
3. Spiegle die Eingänge: Mitte niedrig, rechts hoch, links niedrig. Jetzt bremst das rechte Rad und das linke Rad läuft vorwärts; der Roboter dreht nach rechts.
4. Stelle alle drei Sensoren unter 0,5: Beide Komparatorbits gehen low, beide H-Brücken-Eingänge gehen low und die Motoren bremsen bis zum Stillstand (Stopp bei verlorener Linie). Bring den Mittensensor wieder über 0,5, und beide Räder drehen wieder an.
5. Beachte, dass es kein Programm gibt: Die Entscheidung ist rein elektrisch. Die Open-Collector-Ausgänge des LM393 mit Pull-ups bilden die Schwellwertschalter, die ODER-Gatter berechnen `links = Mitte ODER rechts` und `rechts = Mitte ODER links`, und die H-Brücke wandelt diese Logikpegel in Motordrehrichtung und Bremsung um.

## Was passiert da
Ein LM393 ist ein Dual-Spannungskomparator mit Open-Collector-Ausgängen: Liegt der nicht-invertierende Eingang über der invertierenden Referenz, schaltet der Ausgangstransistor ab und der Pull-up zieht den Knoten auf Logik-high; liegt der Sensor unter der Referenz, zieht der Transistor den Knoten low. Ein LM393 enthält zwei Komparatoren, zwei Chips decken also alle drei Sensoren ab (eine Hälfte bleibt übrig und wird auf Masse gelegt). Der 74HC32 ist ein Vierfach-2-Eingangs-ODER-Gatter; zwei seiner Gatter treiben die H-Brückeneingänge. Die H-Brücke hat zwei Hälften mit je einem Enable- und zwei Richtungseingängen: Enable high mit IN1 high und IN2 low treibt den Motor über OUT1/OUT2 vorwärts, während beide Eingänge low die Wicklung abbremsen. Da das linke Enable/IN2-Paar fest auf Vorwärtsbetrieb verdrahtet ist, fällt diese Halbbrücke ohne High-Signal vom linken ODER-Gatter in den Bremsmodus — genau das Lenkverhalten eines kleinen Linienfolger-Roboters.

## Warum das wichtig ist
Linienfolger gehörten zu den ersten weit verbreiteten autonomen Mobilrobotern, und ihr Regelkreis ist ein sauberes Beispiel für analoge Erfassung, kombinatorische Logik und Leistungselektronik. Dieselbe dreistufige Struktur — Schwellwertsensor, boolesche Lenkregel, H-Brücken-Aktor — findet sich in industrieller Kantenführung, Robot-Sumo-Ringen und schulischen Mobilrobotern. Interaktives Ausprobieren zeigt, wie Sensorschwelle, boolesche Lenkung und Motorbremsung zusammenspielen, ohne dass Software die Verdrahtung versteckt.
