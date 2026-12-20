# Nightwatch — Idle-Kampf-Feature für den Character

> **Stand:** 2026-09-20
> Implementierungsplan für ein konkretes Nightwatch-Feature (Start/Stop-Button,
> Region-Auswahl, Live-Kampf-Log, Offline-Catchup). Noch nicht umgesetzt — dieser
> Plan wird vor dem Bauen Schritt für Schritt reviewt.

## ⚠️ Abgleich mit bestehender Planung — bitte zuerst lesen

`_ROADMAP.md` (Phase 8) hält explizit fest, dass das volle Idle-System (Tag/Nacht-
Loop, Dungeon-Expeditionen, Loot, Klassen, Bosse, Pets …) aus `wren-idle-konzept.md`
**bewusst nicht vorgezogen wird**, bis Phase 8 abgeschlossen ist ("character tab
showing EXP per stat … No sprite, no art, no night/expedition loop yet"), explizit um
das Muster *"ein Ding wird perfektioniert, alles andere stirbt"* zu vermeiden. Der
aktuelle Stand auf dem `areas`-Branch (Stats, Level, HP, aber noch die alten
Dummy-Reste in `character/index.jsx`) sieht nach "mitten in Phase 8" aus.

Dieser Plan hier baut trotzdem das Nightwatch-Feature — mit der Begründung, dass es
eine bewusst **kleine, in sich geschlossene Scope-Erweiterung** von Phase 8 ist (kein
Tag/Nacht-Wechsel, keine Sprites, keine Kollektionen, keine Klassen/Bosse/Pets — nur:
Button drücken, Kämpfe passieren, Loot droppt), nicht der Sprung zur vollen Vision.
Trotzdem: bitte bewusst entscheiden, ob das jetzt gewollt ist oder ob es erst nach
Abschluss von Phase 8 passieren soll — und falls ja, `_ROADMAP.md`/`decisions.md`
entsprechend nachziehen, damit die beiden Dokumente nicht auseinanderlaufen.

Inhaltlich passt das Feature gut zu den bereits skizzierten Ideen in
`wren-idle-konzept.md` (Offline-Zeit-Cap, Loot-Kategorien, Stat→Kampf-Einfluss) —
dieser Plan ist kompatibel dazu und übernimmt bewusst kompatible Begriffe/Strukturen,
ist aber eigenständig scoped auf das MVP, das gerade angefragt wurde.

## Kontext

Der Character-Screen hat aktuell nur Stats, Level und HP als statische Anzeige. Neue
Idee: eine Idle-Mechanik ("Nightwatch"), die im Hintergrund läuft, während man nicht
aktiv an Tasks arbeitet — der Character wird in eine von mehreren Regionen geschickt,
kämpft dort automatisch gegen zufällige Monster, verliert/behält HP und findet
gelegentlich Loot (u.a. Gear, das später Stats/HP beeinflusst). Zwei UI-Mockups
(Log-Card + Gear-Card mit 4 Slots) geben die Zieloptik vor, existieren aber noch
nirgends im Code — das Feature ist komplett neu.

Bestätigt per Rückfrage: Nightwatch muss **Offline-Catchup** unterstützen — wird die
App komplett geschlossen und später wieder geöffnet, soll der vergangene Realzeit-
Zeitraum rückwirkend simuliert werden (klassisches Idle-Game-Pattern), nicht nur ein
Live-Tick während die App offen ist.

Ziel: eine saubere, datengetriebene Architektur, die sich später leicht um weitere
Regionen/Monster/Items/Mechaniken erweitern lässt, ohne Kernlogik anzufassen — und
die die Balancing-Zahlen klar isoliert und tunbar hält, da der User sich hier
explizit noch unsicher ist.

## Schritt 0 — Voraussetzung: Character-State app-weit verfügbar machen

`useCharacter` wird aktuell nur lokal in `src/pages/character/index.jsx`
instanziiert. Nightwatch muss aber seitenübergreifend laufen (Timer tickt weiter,
egal welche Route aktiv ist) und von `TasksProvider` aus stoppbar sein, wenn ein Task
startet. Deshalb:

- Neu: `src/context/CharacterContext.jsx` + `src/context/CharacterProvider.jsx` —
  dünner Wrapper um den bestehenden `useCharacter`-Hook, exakt nach dem Muster von
  `BreaksContext`/`BreaksProvider`.
- `Character`-Seite wechselt von `useCharacter()` auf `useContext(CharacterContext)`.
- Provider-Reihenfolge in `src/App.jsx`:
  `SettingsProvider > HistoryProvider > CharacterProvider > BreaksProvider > NightwatchProvider > TasksProvider`
  (Nightwatch braucht `CharacterContext`; `TasksProvider` muss Nightwatch stoppen
  können, daher steht Nightwatch über Tasks — genau wie Breaks das heute schon tut.)

## Datenmodell — `src/utils/character.js`

Drei neue Top-Level-Keys in `DEFAULT_CHARACTER` (unkritisch für den bestehenden
shallow-merge in `loadCharacter()` — neue Keys werden für alte Saves sauber defaulted):

```js
nightwatch: {
  active: false,
  regionId: null,
  startedAt: null,   // epoch ms, für Anzeige ("seit 12m aktiv")
  lastTickAt: null,   // epoch ms — Quelle der Wahrheit für Offline-Catchup-Diff
  log: [],            // strukturierte Einträge, gedeckelt auf NIGHTWATCH_LOG_CAP
},
gear: { cosmetic: null, booster1: null, booster2: null, usable: null }, // itemId | null
inventory: [], // [{ itemId, quantity }]
```

Log-Einträge sind **strukturiert, nicht vorformatierte Strings**:
`{ id, timestamp, kind, ...kind-spezifische Felder }` mit `kind` ∈
`nightwatch_started | nightwatch_ended | encounter | loot | catchup_summary`.
Eine reine `formatLogEntry(entry, characterName)`-Funktion rendert daraus die
Anzeige-Strings aus dem Mockup — hält Storage wiederverwendbar (spätere Auswertungen,
Sprache) statt fertige Sätze in localStorage zu schreiben. Log wird auf eine tunbare
Konstante gedeckelt (`NIGHTWATCH_LOG_CAP`), älteste Einträge fallen beim Schreiben raus.

`useCharacter.js` bekommt zusätzliche Setter, die Nightwatch braucht (HP mutieren,
Item ins Inventar legen, Gear an/ausrüsten) — im selben Stil wie `addStatExp`.

## Neue Daten-Configs (datengetrieben, erweiterbar)

**`src/data/regions.js`** — Unlock-Level steht direkt am Region-Objekt, keine separate
Schedule-Tabelle, die synchron gehalten werden müsste:

```js
export const REGIONS = [
  { id: 'sunken_grove', name: '…', unlockLevel: 1, monsterIds: [...], encounterIntervalMs: 45000 },
  { id: 'ashwood',      unlockLevel: 1,  ... },
  { id: 'hollow_marsh', unlockLevel: 6,  ... },
  { id: 'iron_crypt',   unlockLevel: 12, ... },
  { id: 'wailing_cliffs', unlockLevel: 18, ... },
  { id: 'abyssal_reach',  unlockLevel: 30, ... },
]
export function getUnlockedRegions(classLevel) {
  return REGIONS.filter(r => classLevel >= r.unlockLevel)
}
```

Eine 7. Region später anzulegen ist ein weiteres Objekt-Literal, keine Codeänderung.

**`src/data/monsters.js`** — kompakter Kampf-Stat-Block (`atk`, `def`, `agi`), da
Monster nicht leveln:
```js
export const MONSTERS = {
  slime: { id, name, level, stats: { atk, def, agi }, lootChance: 0.35,
           lootTable: [{ itemId, weight, minQty, maxQty }] },
}
```

**`src/data/items.js`**:
```js
export const ITEM_CATEGORIES = ['material', 'cosmetic', 'booster', 'usable']
export const ITEMS = {
  slime_gel: { id, name, category: 'material', equippable: false },
  minor_health_charm: { id, name, category: 'booster', equippable: true,
                         slot: 'booster', effects: { maxHpFlat: 10 } },
}
```
`effects` ist ein freies Key/Value-Objekt (`atkFlat`, `defFlat`, `maxHpFlat`, …) —
Kampf-Code liest vorhandene Keys und defaultet fehlende auf 0. Neue Effekt-Typen
später sind additiv, keine Schema-Migration nötig.

## Kampf-Modul — `src/utils/combat.js` (pure, RNG injizierbar)

Explizite, isolierte, tunbare Konstanten:

```js
export const COMBAT_BALANCE = {
  BASE_ATTACK: 5, STR_ATTACK_SCALAR: 1.5, DEX_ATTACK_SCALAR: 0.5,
  BASE_DEFENSE: 3, VIT_DEFENSE_SCALAR: 1.2,
  AGI_EVASION_SCALAR: 0.015, MAX_EVASION: 0.35,
  LUK_LOOT_SCALAR: 0.01,
  MONSTER_LEVEL_SCALAR: 1.1, DEFENSE_MITIGATION_K: 8,
  LOSS_PENALTY_MULTIPLIER: 1.4, DAMAGE_VARIANCE: 0.2, MIN_DAMAGE: 1,
}
```

Zwei unabhängige Rolls pro Encounter (passt zum Mockup: jeder Kampf kostet HP, aber
nur manche bringen Loot):

1. **Outcome-Roll** (Elo-artige, sättigende Formel, nie deterministisch):
   `winProbability = clamp(0.5 + (attackPower - monsterToughness) / (attackPower + monsterToughness), 0.05, 0.95)`
2. **Damage-Roll**, immer angewendet, mit ARPG-typischer Diminishing-Returns-Rüstungskurve:
   `mitigation = def / (def + K)`
   `damage = max(MIN_DAMAGE, monsterAtk * levelScalar * (1-mitigation) * variance * (loss ? penalty : 1))`
   Ein Evasion-Roll kann vorher auf `damage = 0` kurzschließen (gibt AGI einen
   sichtbaren Nutzen + eigene Log-Zeile "hat einem Angriff ausgewichen").

`attackPower`/`defense`/`evasionChance` kommen aus Stat-**Leveln** + Gear-Boni.
INT/LUK bekommen bewusst noch keine vollständige Kampfrolle (Platzhalter für später,
kein Erfinden ungenutzter Mechanik) — LUK bekommt stattdessen eine echte, einfache
Aufgabe beim Loot-Roll.

Loot separat und pur in **`src/utils/loot.js`**: `rollLoot(monster, luckLevel, rng)`
mit gewichteter Auswahl über `monster.lootTable`, gated durch
`monster.lootChance * (1 + luckLevel * LUK_LOOT_SCALAR)`. Getrennt von
`resolveEncounter`, damit Loot-Balancing unabhängig iterierbar und testbar ist.

## Tick-/Simulations-Engine — `src/utils/nightwatchEngine.js`

Zentrale Architektur-Entscheidung: **eine** reine Funktion treibt sowohl Live-Tick als
auch Offline-Catchup — keine doppelte Logik zwischen "Online-Pfad" und "Replay-Pfad"
(klassische Bug-Quelle in Idle-Games).

```js
export const NIGHTWATCH_BALANCE = {
  ENCOUNTER_INTERVAL_JITTER: 0.3,
  MAX_CATCHUP_ENCOUNTERS: 50,
  MAX_CATCHUP_REAL_MS: 12 * 60 * 60 * 1000, // >12h Lücke wird gekappt, nicht nachgeholt
  LOG_DETAIL_THRESHOLD: 12,
}

function runNightwatchSimulation({ character, region, gearBonuses, lastTickAt, now, rng = Math.random }) { ... }
```

Ablauf: `elapsed = min(now - lastTickAt, MAX_CATCHUP_REAL_MS)`; Schleife rollt pro
Durchlauf ein gejittertes Intervall, verbraucht `elapsed`, löst einen Encounter
(`resolveEncounter` + ggf. `rollLoot`) auf, zieht HP ab, hängt strukturierte Events an
— bis HP 0 erreicht, `elapsed` aufgebraucht oder `MAX_CATCHUP_ENCOUNTERS` erreicht ist.
Rückgabe: `{ events, hpAfter, lastTickAt, stopped, truncated, encounterCount }`.

- **Live-Tick**: `setInterval` (~5–10s) im Nightwatch-Hook ruft dieselbe Funktion mit
  `now = Date.now()` — die meisten Ticks liefern 0 Encounters, gelegentlich 1, das
  ergibt das "man sieht es passieren"-Gefühl ohne separate Live-Kampf-Logik.
- **Offline-Catchup**: beim Mount, falls `nightwatch.active`, einmaliger Aufruf mit
  `lastTickAt = character.nightwatch.lastTickAt`.
- **Kapp-/Zusammenfassungs-Strategie** (Antwort auf "nicht 100.000 Log-Zeilen"):
  Engine liefert volle Details bis `MAX_CATCHUP_ENCOUNTERS`; eigene reine Hilfsfunktion
  `summarizeEvents(events, threshold)` entscheidet über die *Darstellung* — bei mehr
  als `LOG_DETAIL_THRESHOLD` Events bleiben die letzten paar roh sichtbar, der Rest
  wird zu einem `catchup_summary`-Eintrag gefaltet ("Während du weg warst: 50
  Kämpfe, 42 Siege, 8 Niederlagen, -340 HP, 6 Items gefunden").
- Zeit über dem Cap hinaus wird **verworfen**, nicht vorgemerkt (`lastTickAt` landet
  dort, wo der gekappte Batch tatsächlich ankam) — verhindert wachsende "Catchup-Schuld".
- **Tod mitten im Batch**: stoppt die Schleife sofort, setzt `nightwatch.active = false`
  + `nightwatch_ended`-Event — ein einziger Stop-Pfad für Live und Catchup.
- Volle Seed-Reproduzierbarkeit ist nicht nötig, nur dass `rng` injizierbar ist
  (Default `Math.random`), damit Tests eine feste/sequenzierte Fake-RNG durchreichen können.

## State-Management — dediziertes `NightwatchProvider`

Begründung: Nightwatch muss (a) seitenübergreifend weiterlaufen, (b) einen
`setInterval` unabhängig von der Route treiben, (c) von `TasksProvider` aus stoppbar
sein — exakt die Gründe, warum `BreaksProvider` schon heute app-weit sitzt statt
seiten-lokal zu sein.

- `src/hooks/useNightwatch.js` — besitzt den Live-Tick-Interval, ruft
  `runNightwatchSimulation` sowohl beim Mount (Catchup) als auch pro Tick auf, liest
  Character-Stats/HP/Gear über `CharacterContext`, schreibt über die neuen Setter in
  `useCharacter` zurück. Exponiert
  `{ nightwatchState, startNightwatch(regionId), stopNightwatch(reason), addInventoryItem, equipItem }`.
- `src/context/NightwatchContext.jsx` + `src/context/NightwatchProvider.jsx` — dünner
  Wrapper, gleiche Form wie `BreaksContext`/`BreaksProvider`.
- **Task-Start-Integration**: `src/utils/activityTracking.js`'s
  `buildActivityActions` ist bereits die eine zentrale Stelle, durch die "ein Task
  startet" läuft (stoppt dort schon eine laufende Pause) — verifiziert im aktuellen
  Code. Nightwatch-Stop wird dort ergänzt:
  ```js
  const startTracking = (id) => {
     if (runningBreakId) breakActions.stopBreak()
     if (nightwatchActions.active) nightwatchActions.stopNightwatch('task_started')
     taskActions.startTracking(id)
  }
  ```
  `TasksProvider` reicht `nightwatchActions` genauso in `buildActivityActions` durch,
  wie es `breaks` heute schon tut. So bleibt die "nur eine Aktivität steuert den
  Character gleichzeitig"-Regel an der einen Stelle, die sie schon heute besitzt,
  statt neu erfunden zu werden.

## Komponenten

- `src/components/nightwatch/NightwatchPanel.jsx` — neue "Idle Events"-Sektion auf der
  Character-Seite. Zeigt Idle-Status + "Start Nightwatch"-Button (öffnet Region-Modal)
  oder, wenn aktiv, Log/HealthBar/"End Nightwatch"-Block.
  - `RegionSelectModal.jsx` — wrappt bestehendes `Modal`, listet
    `getUnlockedRegions(character.class.level)`, Klick startet Nightwatch und schließt.
  - `NightwatchLogCard.jsx` — wrappt `Card` ("Log"), rendert `nightwatch.log`
    rückwärts (neueste zuerst) über `formatLogEntry`, darunter bestehende `HealthBar`,
    "End Nightwatch"-Button + Hinweistext aus dem Mockup.
  - `GearCard.jsx` — wrappt `Card` ("Gear"), 4 Slots über eine `GEAR_SLOTS`-Konstante
    (nicht 4 hartkodierte JSX-Blöcke) — zeigt ausgerüstetes Item oder Platzhalter.
    Inventar-Picker zum Ausrüsten ist für v1 explizit außerhalb des Scopes (User:
    "wichtig ist nur man kann gear finden").
- `src/pages/character/index.jsx` — mountet `<NightwatchPanel />` neben `StatsPanel`.
  Der vorhandene Prototyp-Ballast (`dummyData`, `areaObject`, `statArray`) ist
  bestehende, unabhängige Altlast und wird hier nicht angefasst.

## Neue/geänderte Dateien im Überblick

**Neu:** `src/data/{regions,monsters,items}.js`, `src/utils/{combat,loot,nightwatchEngine}.js`,
`src/hooks/useNightwatch.js`, `src/context/{Character,Nightwatch}Context.jsx`,
`src/context/{Character,Nightwatch}Provider.jsx`,
`src/components/nightwatch/{NightwatchPanel,RegionSelectModal,NightwatchLogCard,GearCard}.jsx`

**Geändert:** `src/utils/character.js` (neue Default-Keys), `src/hooks/useCharacter.js`
(neue Setter), `src/App.jsx` (Provider-Baum), `src/pages/character/index.jsx`
(Context statt lokalem Hook, Panel einbinden), `src/utils/activityTracking.js`
(Nightwatch-Stop bei Task-Start), `src/context/TasksProvider.jsx` (Nightwatch
durchreichen)

## Tests (Vitest, wie bestehende `*.test.js`)

- `combat.test.js` — `resolveEncounter`/`computeCombatPower` mit fester Fake-RNG:
  Evasion-Grenzen, Monotonie der Mitigation-Kurve, Clamping der Win-Probability.
- `loot.test.js` — gewichtete Auswahl über viele geseedete Rolls, `lootChance`-Gate.
- `nightwatchEngine.test.js` — wichtigste Suite: fixe Zeitlücke + Fake-RNG ⇒ exakte
  Encounter-Anzahl, `MAX_CATCHUP_ENCOUNTERS`-Cap greift, Zeit über `MAX_CATCHUP_REAL_MS`
  wird verworfen, HP-0 stoppt vorzeitig, `summarizeEvents` faltet große Batches korrekt.
- `useNightwatch.test.js` — `renderHook` + Fake-Timer (Muster aus
  `useBreakTracking.test.js`), prüft inkrementellen Live-Tick + einmaligen
  Catchup-Lauf bei veraltetem `lastTickAt` im localStorage.
- `character.test.js` (neu) — `loadCharacter()` merged alte gespeicherte JSON korrekt
  mit den neuen `nightwatch`/`gear`/`inventory`-Defaults.

## Verifikation

1. `npm run test` — alle neuen Unit-Tests grün, bestehende Suiten weiterhin grün.
2. `npm run dev`, Character-Seite öffnen: "Start Nightwatch" → Region-Popup mit den
   laut Character-Level freigeschalteten Regionen → Region wählen → Log-Card +
   HealthBar erscheinen, Log füllt sich über Zeit mit Encounter-Zeilen.
3. Tab schließen (oder Interval künstlich pausieren) während Nightwatch aktiv ist,
   Zeit vorspulen (System-Uhr o. localStorage `lastTickAt` manuell zurückdatieren),
   neu laden → Catchup-Zusammenfassung erscheint im Log statt hunderter Einzelzeilen.
4. Task starten während Nightwatch läuft → Nightwatch stoppt automatisch, Log zeigt
   `nightwatch_ended`-Eintrag mit Grund "task_started".
5. HP künstlich auf niedrigen Wert setzen, Nightwatch laufen lassen → stoppt bei 0 HP,
   kein negativer HP-Wert, `nightwatch_ended`-Eintrag mit Grund "hp_zero".
