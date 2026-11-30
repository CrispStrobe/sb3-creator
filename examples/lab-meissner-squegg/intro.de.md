# Ein Oszillator, der sich selbst ein- und ausschaltet

Ein Meißner-Oszillator auf einem Ferritstab erzeugt einen Mittelwellenträger, und ein Detektorempfänger 22 cm entfernt hört zu. Der Transistor stellt seinen Arbeitspunkt selbst ein: Je stärker er schwingt, desto mehr richtet seine Basis gleich, und die Ladung, die das auf dem Basis-Speicherkondensator hinterlässt, regelt ihn wieder herunter. Ein Schiebeschalter legt einen großen Kondensator parallel zum Emitterwiderstand; zwei weitere Schalter können die Koppelwicklung umpolen.

**Vermittelt:** Phasenbedingung eines Oszillators, Selbstvorspannung, Pendeln (sich selbst unterbrechende Schwingung)

## Was du tun kannst

Lass den großen Emitterkondensator beim Start abgeschaltet. Lege beide Schalter der Koppelwicklung um, um die Trägerschwingung zu stoppen. Beim Zuschalten des großen Kondensators kann die Simulation weiterhin abbrechen. Im Beispiel **Meissner-Oszillator mit Komparator-Abschaltung** hörst du, wie die Schaltung ihre Trägerschwingung unterbricht und wieder startet.

## Was du beobachten kannst

- Großer Kondensator ab: Der Sender schwingt gleichmäßig (sein Schwingkreis schwingt mit etwa 8,5 V); der Empfänger bekommt einen gleichmäßigen Träger, der Ohrhörer bleibt still.
- Großer Kondensator zugeschaltet: Die Referenzrechnung mit aufgelöstem Träger ergibt etwa 1.057 Schwingungspakete pro Sekunde. Das Signal im Empfänger würde als Ton um 1 kHz hörbar. Der Schaltungssimulator kann diese Schwingungspakete in dieser Einstellung derzeit nicht nachbilden.
- Mit umgepolter Wicklung schwingt gar nichts.

## Warum das so ist

Solange er schwingt, richtet der Transistor seine eigene Ansteuerung gleich: Der Basisstrom lädt den Speicherkondensator an der Basis negativ auf und regelt den Transistor damit herunter. Wieder aufgeladen wird der Speicher nur langsam, über 0,7 MΩ. Mit dem kleinen Emitterkondensator hält der 1-kΩ-Emitterwiderstand die Verstärkung der Stufe beim Träger in Grenzen: Jeder Anlauf schießt nur wenig über, und Schwingung und Vorspannung stellen sich gemeinsam auf eine Größe ein. Mit dem großen ist die volle Verstärkung da. Jeder Anlauf schießt so weit über, dass der gleichgerichtete Strom den Speicher weit über den Sperrpunkt hinaustreibt, und die Schwingung erstirbt. Erst wenn sich der Speicher wieder aufgeladen hat, etwa eine Millisekunde später, setzt sie wieder ein. Umgepolt koppelt die Wicklung das Gegenteil dessen zurück, was der Schwingkreis tut, sodass jeder Anlauf ausgelöscht wird.
