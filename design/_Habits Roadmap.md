# 🐦 Habit Roadmap

> Habit-Gedanken vom 19./20.12.2026, in eine Reihenfolge gebracht. Immer nur **ein** Schritt ist dran, der Rest ist hier sicher und muss nicht im Kopf bleiben. Reihenfolge ist ein Vorschlag von Claude 🤖.

## 👉 Jetzt dran
- [ ] **1. Input auf der Habits-Seite:** Habit direkt dort anlegen

## 🪜 Danach, der Reihe nach
- [ ] **2. Challenge, einfachste Version:** Auswahl von Habits + Zeitraum, Details unten bei 🌊. Ersetzt einen Neustart in Bloom. **Sobald das steht, startet die Challenge.**
- [ ] **3. Growing Habits:** klein starten, Minuten wachsen mit. Zusammen mit der Challenge der Kern, der Wren besonders machen soll. Offen: wann ein Habit wächst und was in einer schlechten Woche passiert. Idee für später: Contracts, siehe [[Was mich an Idle Games packt]].
- [ ] **4. Neue Ansicht:** kleine Karten gegen Liste, inspiriert vom Bloom Dashboard. Erst Varianten anschauen, dann bauen.
- [ ] **5. Gruppen:** Yoga, Ballett und Walking in einem Block „Bewegung“ statt tausend Einzeldingen. Name offen (Gruppe, Cluster, Kategorie).

## 🧺 Eigene Themen, nach Schritt 5
### 🧹 Haushalt
- Liste von Räumen, jeder mit Zustand 0–10 (Küche 2/10, Schlafzimmer 5/10)
- Jeden Tag wird ein Raum für x Minuten vorgeschlagen, danach „Zustand +2“
- 🤖 Vorschlag: Der Zustand sinkt von selbst, jeder Raum in seinem Tempo (Küche z. B. 1 Punkt pro Tag, Dachboden 1 pro Monat). Vorgeschlagen wird der Raum mit dem niedrigsten Zustand. Damit ist der Cooldown schon eingebaut.

### 🟪 Pixelbilder
- Problem: in ~3 Wochen kein einziges Bild fertig
- Ist-Stand (im Code nachgelesen, 20.12.): Jeder Habit füllt nur seine eigenen Pixel. Der Ausgleich füllt **höchstens die Hälfte** der fehlenden Pixel. Sobald ein Habit offen bleibt, sind 100 % also unmöglich, egal wie viel Zeit insgesamt zusammenkommt.
- Beispiel: 5 Habits à 24 min = 2 h. 1 h Lesen + 1 h Sport, Rest gar nicht → ca. 70 %, obwohl 2 h geschafft sind.
- Idee A: Album je Energie (klein 50 %, mittel 80 %, groß 100 %)
- Idee B: Sterne, aber nur, wenn das Tagesziel erreicht wurde
- 🤖 Vorschlag: Morgens das Tagesziel wählen (50/80/100 %). Das Bild ist fertig, wenn das Ziel erreicht ist. Die Bildgröße passt zum Ziel und ist die Belohnung, sie macht es nicht leichter oder schwerer.
- Offen: Welche Bilder gibt es, und welche eignen sich für klein, mittel, groß?
- Offen: Bilder der letzten Tage als Fortschritt auf der Habits-Seite zeigen?

### 🩰 Broche-Brücke
- Broche kann 10 min einer Lesson nicht abhaken, Vorspulen fühlt sich fake an
- 🤖 Idee: Programm als eigene Liste (Titel + Länge), pro Session Minuten eintragen, Balken pro Video und fürs ganze Programm. Braucht keine API.

### ⏸ Habit pausieren
- 🤖 Wartende Habit-Kopien liegen gerade in Next Week mit `activationDate`. Das ist ein Workaround, sie gehören auf die Habits-Seite (beschlossen beim Backlog-Umbau 22.12., siehe `decisions.md`).
- 🤖 Echtes Pausieren betrifft den Rollover (keine Kopien, nichts aktivieren), die Kopie, die heute schon im Tag steht, das nächste Fälligkeitsdatum nach dem Fortsetzen und Zähler/Streaks. Passt besser, sobald ein Habit mit der DB ein eigenes Objekt bekommt.

### 🎨 Später
- Apple Health ohne eigene App: iPhone-Kurzbefehl liest Werte und schickt sie an Wren. Braucht die Datenbank bzw. eine Adresse, die Daten annimmt.
- Playful-Modus für ganz Wren, wie beim Happylist-Test
- Kleine Roadmaps direkt im Projektbereich

## 🌊 Challenge: was mir wichtig ist (20.12.)
- 90 Tage als Rahmen, weil man in der Zeit echte Veränderungen schafft. Langfristig eine Reihe aus 30/60/90-Tage-Challenges, die ich miteinander vergleichen kann.
- Ich will nicht jedes Mal bei 5 min Ballett anfangen, sondern irgendwann bei 30.
- Das Leben läuft in Ebbe und Flut. Gerade war Ebbe, ich will auf die Flut aufspringen.
- Nicht wieder in Bloom, sonst hab ich wieder tausend Apps statt Wren als Kern.

**🤖 Vorschlag für die kleinste Version**
- Name, Startdatum, 30/60/90 Tage, ausgewählte Habits, pro Habit Startminuten
- Am Ende pro Habit: Tage geschafft, Minuten am Anfang und am Ende. Das reicht zum Vergleichen.
- Die nächste Challenge schlägt als Start etwas weniger vor als das letzte Ende. So geht nichts verloren, und Ebbe ist eingeplant.
- Kein Streak, der reißen kann. Ein Minimum-Tag zählt.
- **Start: sobald Wren die einfachste Version kann.** Kein Neujahr, kein Montag, kein Datum als Aufhänger (entschieden 20.12.)
- Möglicher Inhalt: 🩰 Ballett 5 min · 🧹 Tisch 5 min · 🐦 Wren 10 min (noch nicht entschieden)

**⚖️ Wie viel Gamification? 🤖 Vorschlag**
- Erst muss etwas ohne Spiel funktionieren, dann kommt **ein** Spielelement dazu.
- Zwei Wochen benutzen. Es bleibt nur, wenn ich dadurch mehr echte Dinge mache.
- Die Pixelbilder haben den Test schon halb bestanden, weil ich sie freiwillig benutze. Contracts, Pets und Truhen warten.
