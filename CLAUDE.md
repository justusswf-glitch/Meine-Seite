# CLAUDE.md

Arbeitsregeln für dieses Repository, höchstens eine Seite. Wo etwas steht, Vorgaben zu jedem Spiel, Fallen und Veröffentlichen: [WEGWEISER.md](WEGWEISER.md), vor jeder Änderung den passenden Abschnitt lesen. Was die Seite kann: [README.md](README.md). Spielserver: [server/README.md](server/README.md).

## Baum

```
gemeinsam/    Stamm für alle Spiele, kennt kein einzelnes. dateien.js ist die einzige Liste der JS-Dateien
seite/        alles rund ums Spielfeld: Lader, Start, Konto, Erfolge, Diagnose
spiele/bf/    Battlefront „Stellung halten“
spiele/fn/    Fortnite „Letzte Insel“, 2d/ malt von oben, 3d/ ist alles mit Höhe
spiele/mc/    Minecraft „Meine Kraft“
stil/         CSS, je Welt eine Datei
server/       Spielserver auf Justus' Mac, rechnet mit denselben Regeldateien
tests/        Prüfungen, die Prüfwerte liegen in tests/werte/
```

## Befehle

```bash
node --test                        # alle Tests, unter einer Minute
node --test tests/mc.test.js       # nur eine Datei
python3 -m http.server 8000        # Seite lokal, mit ?debug zeigt sie die Diagnose
node tests/testserver.js           # Seite und Spielserver zusammen, zum Ausprobieren von online
```

## Zusammenarbeit mit Justus

- **Hochladen nur nach einem klaren Ja.** Erst lokal committen, berichten, fragen. Ein Push auf `main` ist sofort öffentlich. Ein Ja gilt nur für das, wonach gefragt wurde.
- Kurz berichten: was neu ist, was geprüft wurde und was nicht. In der Sprache antworten, in der Justus schreibt.
- Große Umbauten erst einschätzen und die Entscheidung abwarten. Gestaltung darf Claude selbst entscheiden, klare Vorgaben gehen vor.
- Gilt ein Auftrag für ein Spiel, bleiben die anderen unberührt. 2D und 3D dürfen sich mit Absicht unterscheiden: im Zweifel fragen.

## Regeln für jede neue Idee

1. **Erst suchen, dann schreiben.** Vor jeder neuen Funktion im Repository nach Aufgabe und Namen suchen und nennen, was es schon gibt.
2. **Wiederverwenden vor Erweitern vor Neubauen.** Neu nur, wenn beides nicht passt, mit einem Satz Begründung. Jede Regel, jede Zahl und jeder Helfer steht genau einmal im Code.
3. **Erst Daten, dann Code.** Neue Waffe, Karte oder Gegner ist möglichst nur eine neue Zeile in einer Tabelle.
4. Was zwei Spiele brauchen, gehört nach `gemeinsam/`. Was nur eines braucht, bleibt dort. Nichts auf Vorrat bauen.
5. Kleinste Änderung, die reicht. Nur Dateien anfassen, die zur Aufgabe gehören, und unveränderten Code nicht neu ausgeben.
6. Regeln geändert? Dann Tests, `?v=` prüfen und Justus daran erinnern, den Server zu aktualisieren.

Reines HTML, CSS und JavaScript: kein Framework, kein Build-Schritt, keine Pakete, auch nicht für Tests. Bilder, Klänge und Musik entstehen aus Code, nicht aus Dateien. Texte, Kommentare und Commits auf Deutsch mit echten Umlauten. Jede Datei beginnt mit einem Kommentar, wofür sie da ist.

## Das darf nie passieren

- Passwörter, Schlüssel, Spielerdaten, private Pfade oder die private E-Mail von Justus in Commit, Protokoll oder Diagnose.
- Alte Spielstände, Welten oder Konten, die nicht mehr laden. In `spiele/mc/bloecke.js` und `spiele/mc/dinge.js` Neues nur hinten anhängen.
- Tests gegen den echten Server, oder Bauen in den gemeinsamen Minecraft-Welten.
- Texturen, Klänge oder Schriften aus den echten Spielen im Repository, auf dem Server oder in Tests.
- Eine geänderte Landschaft in Minecraft ohne neue Fassung.
- Neue Prüfwerte (`PRUEFWERTE=neu`), ohne zu wissen, warum sie sich ändern.

## Bei jeder Änderung

1. Für jede geänderte Datei `?v=` um eins erhöhen: JS in `gemeinsam/dateien.js`, CSS, Lader und `gemeinsam/dateien.js` selbst in `index.html`. Sonst sehen Besucher den alten Stand, und die Tests merken es nicht.
2. Neuer sichtbarer Text: englische Fassung in `gemeinsam/sprache.js`, bleibt er gleich, in `tests/namen.txt`.
3. Neue Datei: in `gemeinsam/dateien.js`, ins README und in den Wegweiser.
4. Was von außen kommt, prüft der Server. Dateien mit `server` in `gemeinsam/dateien.js` laufen auch dort: beim Laden kein Bild, kein Ton, kein Dokument.
5. Fehler nicht nebenbei beheben: eigener Commit, zuerst ein Test, der ihn zeigt. Ein leeres `catch` braucht einen Grund.
6. Tests laufen lassen und im Browser ansehen: Konsole leer, Deutsch und Englisch, Computer und Handybreite.
7. Stimmt hier oder im Wegweiser etwas nicht mehr, im selben Commit ändern. Neue Vorgaben von Justus, auch nebenbei genannte, und neue Fallen gehören dort hinein, was Besucher sehen, ins README.
