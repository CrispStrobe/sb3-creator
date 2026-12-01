---
level: intermediate
age: 12+
prereqs: [03-night-light]
teaches: [thermistor, hysteresis, control-loop]
---
## Was du siehst
Die LED zeigt den Heizstrom an. Der Vorwiderstand erwärmt den Thermistor in der Simulation. Sobald der Thermistor warm genug ist, schaltet das Programm die Heizung aus. Beim Abkühlen schaltet sie sich wieder ein.

## Probier das
1. Starte das Programm bei der voreingestellten Umgebungstemperatur von 25 °C. Die LED schaltet sich beim Erwärmen aus und beim Abkühlen wieder ein. Miss die Spannung am Knoten zwischen Thermistor und 10-kΩ-Widerstand.
2. Beachte: Die Heizung schaltet nicht bei derselben Temperatur aus, bei der sie eingeschaltet hat — es gibt eine Lücke. Das ist Hysterese.
3. Vergrößere oder verkleinere das Hysterese-Band im Code und beobachte, wie sich das Schaltverhalten ändert.

## Was passiert hier
Der Widerstand eines NTC-Thermistors sinkt bei steigender Temperatur. Im Spannungsteiler ergibt das einen höheren ADC-Wert bei Wärme und einen niedrigeren bei Kälte. Ein einfacher Schwellwert würde die Heizung nahe dem Sollwert schnell ein- und ausschalten. Hysterese löst das: Das Programm nutzt zwei Schwellwerte — einen niedrigeren zum Einschalten und einen höheren zum Ausschalten. Zwischen diesen Werten bleibt die Heizung in ihrem aktuellen Zustand. Dieses Totband eliminiert Flattern.

## Warum das wichtig ist
Jeder Thermostat, Kühlschrank und jede Klimaanlage nutzt Hysterese. Ohne sie würde ein Relais oder Kompressor hundertfach pro Minute nahe dem Sollwert schalten, Energie verschwenden und die Hardware zerstören. Dieses Muster gilt für jeden Ein/Aus-Regler, nicht nur für Temperatur.

## Weiter geht's
- [03-night-light](../03-night-light) — die einfachere Version ohne Hysterese zum Vergleich.
- [10-motor-speed](../10-motor-speed) — proportionale analoge Steuerung statt Ein/Aus.
- Experiment: Füge eine zweite LED hinzu, die blinkt, wenn die Temperatur innerhalb des Hysterese-Bandes liegt, um die „Totzone" zu zeigen.
