# Meissner-Oszillator mit Komparator-Abschaltung

Der Ferritstab-Oszillator erzeugt einen Träger. Eine Diode tastet dessen Amplitude ab und lädt einen Kondensator. Überschreitet die Spannung die obere Schaltschwelle, zieht der LM393 die Vorspannung des Transistors herunter. Die abgetastete Spannung fällt, der Komparator gibt die Vorspannung wieder frei und der Oszillator startet erneut.

1. Starte **Sim** mit der voreingestellten Schwelle von 5 %. Der Kristallhörer gibt einen rauen Ton um 1 kHz wieder.
2. Erhöhe die Schwelle auf 30 %. Der Komparator bleibt offen, der Träger läuft gleichmäßig und der Hörer wird leise.
3. Stelle wieder 5 % ein und lege beide Rückkopplungsschalter um. Der Transistor verliert die Mitkopplung und die Schwingung erlischt.

Der 10-nF-Kondensator und der 68-kΩ-Widerstand bestimmen die Entladung zwischen den Schwingungspaketen. Der 2,2-MΩ-Rückkopplungswiderstand erzeugt zwei Schaltschwellen und verhindert ein Flattern am Schaltpunkt.
