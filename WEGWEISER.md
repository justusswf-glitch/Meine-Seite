# Wegweiser

Wo was steht und was man beim Ändern wissen muss. Die Regeln stehen in [CLAUDE.md](CLAUDE.md), was jede einzelne Datei tut, im [README.md](README.md#aufbau).

Pfade stehen hier immer vollständig, `tests/wegweiser.test.js` prüft, dass es sie gibt. Wer den Baum ändert, ändert diese Datei mit. Falsches löschen statt ergänzen, keine Zahlen, die schnell veralten, kein Änderungsprotokoll.

- [Ich will … ändern](#ich-will--ändern)
- [Gibt es schon](#gibt-es-schon)
- [Vorgaben zu den Spielen](#vorgaben-zu-den-spielen)
- [So hängt alles zusammen](#so-hängt-alles-zusammen)
- [Was auch auf dem Server läuft](#was-auch-auf-dem-server-läuft)
- [Tests und Prüfwerte](#tests-und-prüfwerte)
- [Fallen](#fallen)
- [Veröffentlichen](#veröffentlichen)

## Ich will … ändern

### Die Seite

| Ich will … ändern | Datei |
|---|---|
| einen Text auf Englisch | `gemeinsam/sprache.js` |
| Farben und Formen einer Welt | `stil/bf.css`, `stil/fn.css`, `stil/mc.css` |
| Knöpfe, Tafeln, Online-Menüs | `stil/gemeinsam.css` |
| alles neben dem Spielfeld | `index.html`, `stil/seite.css` |
| Menü, Pause, Tasten, Bildschleife | `gemeinsam/buehne.js` |
| Weltwechsel, Ton- und Vollbildknopf | `seite/start.js` |
| was wann geladen wird | `gemeinsam/dateien.js`, `seite/laden.js`, wenn der Lader fehlt `seite/altbrowser.js` |
| Fortnite-Statistik, Essensrechner, Quiz | `seite/extras.js`, der tägliche Abruf ist `.github/scripts/update_stats.py` |
| Erfolge, Werte und Grenzen der Bestenliste | `seite/erfolge.js` |
| Profil, Freunde, Bestenliste anzeigen | `seite/konto_anzeige.js` |
| Anmelden, Konten, Rundenprüfung | `seite/konto.js`, `server/konten.js` |
| Verbindung und Warteraum | `gemeinsam/netz.js` |
| Fehlermeldung, Diagnose mit `?debug` | `gemeinsam/fehler.js`, `seite/diagnose.js` |

### Battlefront, „Stellung halten“

| Ich will … ändern | Datei |
|---|---|
| einen Gegner | `ART` in `spiele/bf/werte.js` (nur hinten anhängen), `START` in `spiele/bf/gegner.js`, `FLUG` in `spiele/bf/flug.js`, Bild in `spiele/bf/flugkoerper.js` |
| eine Karte | `KARTEN` in `spiele/bf/werte.js`, Bild in `spiele/bf/karten.js`, Bewegtes in `spiele/bf/wetter.js` |
| Wellen, Bosse, Katastrophen | `spiele/bf/wellen.js`, `EVT` in `spiele/bf/werte.js`, Bild in `spiele/bf/katastrophen.js` |
| eine Verbesserung | `MOD` in `spiele/bf/verbesserungen.js` |
| eine Fähigkeit | `FAEH` in `spiele/bf/werte.js`, `spiele/bf/faehigkeiten.js` |
| Feuern, Hitze, Railgun, EMP | `spiele/bf/geschuetz.js`, Knöpfe dazu in `spiele/bf/bedienung.js` |
| Schaden und Treffer | `spiele/bf/treffer.js` |
| den Tages-Einsatz | `spiele/bf/tag.js` |
| was man von einem Ereignis sieht und hört | `spiele/bf/effekte.js` |
| Klänge und Musik | `spiele/bf/toene.js`, `spiele/bf/musik.js` |
| Koop | `spiele/bf/halle.js`, `spiele/bf/koop.js`, `server/bf_trupps.js`, `server/bf_stellung.js` |

### Fortnite, „Letzte Insel“

| Ich will … ändern | Datei |
|---|---|
| eine Waffe | `WP` in `spiele/fn/werte.js`, wie Computer sie nutzen `KAMPF` in `spiele/fn/ki.js`, Bild in `spiele/fn/2d/figuren.js` und `spiele/fn/3d/figuren.js`, Klang `SCHUSS` in `spiele/fn/klang.js` |
| eine Figur | Farben, Kopf, Rücken und Breite in `COL` in `spiele/fn/werte.js`, die Formen dazu in `spiele/fn/2d/figuren.js` (`KOPF`, `RUECKEN`) und `spiele/fn/3d/figuren.js`, dort mit denselben Namen |
| Haltungen und Schritte in 3D | `HALT` und `SCHRITT` in `spiele/fn/3d/gelenke.js` |
| Streuung, Schaden nach Entfernung, Nachladen, Waffenwechsel | `STREU` und `WP` in `spiele/fn/werte.js`, gerechnet wird in `spiele/fn/schuss.js`. `grenzen` sagt dem Server, wie weit ein Schuss abweichen darf |
| Bauteile, Holzpreis, Leben, Raster | `BAU`, `BAUEN`, `FELD` und `STOCK` in `spiele/fn/werte.js`, die Regeln in `spiele/fn/bauen.js`, Tasten und Vorschau `baue` in `spiele/fn/schritt.js`, Bild in `spiele/fn/2d/bauten.js` und `spiele/fn/3d/modelle.js` |
| Heilung, Plätze, Zusatzschild ohne Bauen | `HEIL`, `PLAETZE` und `ZUSATZ` in `spiele/fn/werte.js`, gerechnet wird in `spiele/fn/schuss.js` und `spiele/fn/bewegung.js` (`takt`) |
| Rückstoß | `hoch`, `seit`, `lauf` und `zur` in `WP`, wie schnell er kommt und geht in `spiele/fn/rueckstoss.js` |
| Fadenkreuz, Trefferzeichen, Zielfernrohr, Kompass, Schadensrichtung | `spiele/fn/visier.js` |
| Kamera in 3D, Regler dafür | `KAM` und `REGLER` in `spiele/fn/3d/kamera.js` |
| Einschläge je Material | `MATERIAL` und `SPLITTER` in `spiele/fn/effekte.js`, Klang `chip` in `spiele/fn/klang.js` |
| Tempo, Sprung, Gleiter, Ausdauer | `GANG` in `spiele/fn/werte.js`, sonst nirgends |
| wie man läuft, klettert, gleitet | `spiele/fn/bewegung.js`, mit Höhe `spiele/fn/3d/hoehe.js` |
| Farben von Bäumen, Holz, Truhen, Landschaften | `spiele/fn/werte.js` (`LAUB`, `HOLZ`, `TRUHE`, `BI` …), für 2D und 3D zugleich |
| Orte, Gebäude und Dinge auf der Insel | `spiele/fn/insel.js`, Bild in `spiele/fn/2d/bauten.js` und `spiele/fn/2d/dinge.js`, 3D in `spiele/fn/3d/bauten.js` und `spiele/fn/3d/modelle.js` |
| Räume in Häusern, Türen, Fenster, Möbel | `HAUS` und `MOEBEL` in `spiele/fn/insel.js`, Höhen und Treffer in `spiele/fn/3d/hoehe.js`, der Weg durch die Tür in `spiele/fn/wege.js` |
| Gras in 3D | `GRAS` in `spiele/fn/3d/modelle.js`, wo es wächst `gras` in `spiele/fn/3d/welt.js`, wie weit `STUFEN` in `spiele/fn/3d/grafik.js` |
| Boden, Seen, Flüsse | `spiele/fn/2d/boden.js`, malt auch den Boden in 3D |
| Beute und Truhen | `spiele/fn/beute.js` |
| Sturm und Ablauf | `STORM` in `spiele/fn/werte.js`, `spiele/fn/runde.js` |
| Computer-Mitspieler | Schwierigkeit `LV` in `spiele/fn/werte.js`. In `spiele/fn/ki.js`: Wesen `WESEN`, Sehen und Hören `SINNE`, Abstand und Salven `KAMPF`, Zielen `ARM`, was sie tun `plane` (Entscheidung) und `TUN` (Ausführung). Wege in `spiele/fn/wege.js` |
| RxttenKoenig | `spiele/fn/boss.js`, Licht und Haltung vor einem Angriff `DROHT` in `spiele/fn/effekte.js`, Ton `charge` in `spiele/fn/klang.js` |
| Leisten, Ansagen, Karte | `spiele/fn/anzeige.js`, `spiele/fn/karte.js` |
| Licht, Schatten, Wasser in 3D | `spiele/fn/3d/shader.js`, `spiele/fn/3d/grafik.js`, Tageszeit in `spiele/fn/3d/welt.js` |
| FPS-Anzeige und Grafikstufe „Auto“ | `spiele/fn/3d/tempo.js` |
| Steuerung | 2D `spiele/fn/spiel.js`, 3D `spiele/fn/3d/eingabe.js` |
| online | `spiele/fn/online.js`, `spiele/fn/3d/online.js`, `server/fn_warteraum.js`, `server/fn_runde.js`, `server/fn_bewegung.js` |

### Minecraft, „Meine Kraft“

| Ich will … ändern | Datei |
|---|---|
| einen Block | `spiele/mc/bloecke.js` (nur hinten anhängen), Bild in `spiele/mc/stoffe.js`, Name im Original in `BILD` in `spiele/mc/namen.js` |
| einen Gegenstand, ein Rezept | `spiele/mc/dinge.js` (nur hinten anhängen), `spiele/mc/rezepte.js`, Bild in `spiele/mc/dingbilder.js` |
| ein Tier oder Monster | `MOB` in `spiele/mc/tiere.js`, Verhalten in `spiele/mc/leben.js`, Bild in `spiele/mc/tierbilder.js`, Stimme in `spiele/mc/stimmen.js` |
| Landschaft, Höhlen, Bauwerke | `spiele/mc/landschaften.js`, `spiele/mc/oberflaeche.js`, `spiele/mc/erzeugen.js`, `spiele/mc/bauwerke.js`. Vorher [die Fassungen](#was-auch-auf-dem-server-läuft) lesen |
| Wasser und Lava, Redstone | `spiele/mc/fluss.js`, `spiele/mc/redstone.js` |
| Verzaubern, Fortschritte, Ziele | `spiele/mc/zauber.js`, `spiele/mc/fortschritte.js`, `spiele/mc/ziele.js` |
| Geräusche, Schritte, Musik | `spiele/mc/toene.js`, `spiele/mc/material.js`, `spiele/mc/musik.js`, wann was spielt: `spiele/mc/klang.js` |
| eine Einstellung | `EINST` und `VOR` in `spiele/mc/einstellungen.js`, abgefragt mit `wahl()` |
| Skins | `spiele/mc/skins.js`, `spiele/mc/figuren.js` |
| Texturpakete | `spiele/mc/original.js`, `spiele/mc/paket.js` |
| Welten sichern und laden | `spiele/mc/sichern.js`, `spiele/mc/speicher.js`, Menü in `spiele/mc/welten.js` |
| online | `spiele/mc/online.js`, `server/mc_welten.js` |

## Gibt es schon

Vor jedem neuen Helfer hier und im Kopf der Datei nachsehen.

| Aufgabe | Funktion | Datei |
|---|---|---|
| rechnen | `clamp`, `lerp`, `dist`, `rnd`, `irnd`, `pick`, `zwischen` | `gemeinsam/kern.js` |
| Zufall aus einer Saat | `zufall(saat)`, `saatAus(…)`, `neueSaat()`. `zufall(saat, true)` ist die Folge für die Texturen in Minecraft, beide nie tauschen | `gemeinsam/kern.js` |
| fremden Text anzeigen, Namen säubern | `esc`, `nameSauber` | `gemeinsam/kern.js` |
| im Browser speichern | `lege`, `load`, `save`, der Stand ist `S` | `gemeinsam/kern.js` |
| Fehler melden | `fehler(e, was)` | `gemeinsam/fehler.js` |
| Zeichenfläche, vorgemaltes Bild, Tönung, Datei anbieten | `leinwand`, `layer`, `getoent`, `herunterladen` | `gemeinsam/buehne.js` |
| Menü, Auswahl, Tastenhinweis, Text im Spielfeld | `menu`, `seg`, `hint`, `put`, `$` | `gemeinsam/buehne.js` |
| Klang bauen und spielen | `Snd` mit Bausteinen, Mischpult und Sofortklängen | `gemeinsam/klang.js` |
| Leitung, Serveruhr, Spuren der anderen, Warteraum | `Netz` | `gemeinsam/netz.js` |
| übersetzen | `SPRACHE.t`, im Dokument und auf der Zeichenfläche von selbst | `gemeinsam/sprache.js` |
| Seen und Flüsse malen, in 2D und 3D | `seegrund`, `flussgrund` | `spiele/fn/2d/boden.js` |
| aus Hindernissen schieben, gleiten | `shove`, `gleiten` | `spiele/fn/bewegung.js` |
| auf dem Server senden, prüfen, bremsen | `SV.leitung` mit `sag`, `ganz`, `vorrat` | `server/leitung.js` |

## Vorgaben zu den Spielen

Von Justus so entschieden.

- **Übersetzung:** Eigennamen wie EMP, Railgun oder Minecraft werden nicht übersetzt.
- **Grafik:** detailreich und gemalt, keine beliebige Klötzchen-Optik in Battlefront.
- **Klang:** geschichtete, moderne Klänge statt 8-Bit-Piepsen, passend zum Spiel. Keine Dauergeräusche, die knistern oder rauschen.
- **Schriften:** nur freie, nie die Originale aus den Spielen. Sie kommen von Google Fonts und jsDelivr. Minecraft behält Jersey, Monocraft war fehlerhaft und wurde zurückgenommen.
- **Technik:** Auch 3D ist selbst geschrieben (WebGL2). C++/WebAssembly und three.js wurden geprüft und verworfen. Einzige Ausnahme von „keine Bilddateien“ sind die zwei Skins von Justus, sie stehen als Text in `SKINS` in `spiele/mc/figuren.js`.
- **Battlefront:** Wellen im Koop sind schwerer als allein, Bosse sollen fordern. Der Tages-Einsatz ist für alle gleich, also nur der eigene Zufall mit fester Saat, `Math.random` höchstens für Optik. Ein verpasster Tag beendet die Serie, Frist ist 0 Uhr deutscher Zeit.
- **Letzte Insel:** Mechanik und Spielgefühl so nah wie möglich am Vorbild, Aussehen und Inhalte eigenständig: nichts aus Fortnite übernehmen oder nachbauen. Waffen und Regeln gelten in 2D und 3D gleich, Zeiten hängen an `dt` und fühlen sich bei 30, 60 und 144 Bildern gleich an. In 2D bewegt sich der Mauszeiger nie von selbst. Beide haben eigene Online-Räume, dazu je einen für „Mit Bauen“ und „Ohne Bauen“, aber dieselbe Bestenliste und dieselben Erfolge. Wer zu dritt Squad spielt, trifft trotzdem auf volle Squads. Bäume sparsam setzen, sie stören im Kampf. Jedes neue Ding auf der Insel braucht auch ein 3D-Modell. In 3D sind Licht und die FPS-Anzeige Justus besonders wichtig. Computer spielen nach denselben Regeln wie Menschen: keine Waffen aus dem Nichts, kein Wissen durch Wände, derselbe Rückstoß und dieselbe Streuung, und nie greifen zu viele denselben Menschen an (2, auf Knallhart 3).
- **Minecraft:** Es orientiert sich am Original. Umgebungsgeräusche laufen nur in der passenden Landschaft, Brandung nur am offenen Meer. Jedes Tier und Monster hat eine eigene Stimme, jeder Klang gehört zu genau einem Lautstärkeregler. Kein Starthaus und kein „Zuhause“ mehr, stattdessen X und Y. Fortschritte zählen je Welt. Auf Deutsch heißt das Spiel „Meine Kraft“, auf Englisch „Minecraft“, der Titel des Tabs bleibt.
- **Original-Dateien:** Mojang erlaubt nicht, Texturen, Klänge oder Schriften aus Minecraft weiterzugeben. Sie kommen nur vom Rechner des Spielers und bleiben in seinem Browser (IndexedDB). Nichts davon, auch kein Texturpaket, gehört ins Repository, auf den Server, in Tests oder zu anderen Spielern. Unser eigenes Paket heißt „Tiefbau-Texturen“, nie mit „Minecraft“ im Namen, steht unter MIT (`LICENSE` liegt bei) und enthält nur selbst Gemaltes, das prüft ein Test in `tests/mcregeln.test.js`.
- **Online:** Pause oder ein Tab-Wechsel hält das Spiel nicht an, der Server läuft weiter.
- **Server aus:** Er läuft nur, wenn Justus' Mac an ist. Allein spielen muss immer gehen, die Seite sagt verständlich, was gerade fehlt.
- **Konten:** Name und Passwort reichen. Keine E-Mail, keine IP-Adresse speichern oder protokollieren. Gelöscht heißt überall gelöscht, auch in den Sicherungen.
- **Ohne WebGL:** 3D ist gesperrt, das Menü nennt Grund und Abhilfe, 2D läuft weiter.

## So hängt alles zusammen

Klassische Skripte ohne Module. Alle teilen sich einen globalen Raum, die Reihenfolge in `gemeinsam/dateien.js` zählt. Seite, Server, `server/einrichten.sh` und Tests lesen die Liste dort. Der Stamm kennt kein Spiel, und kein Spiel benutzt ein anderes. Jedes trägt sich mit `GAMES.bf`, `GAMES.fn` oder `GAMES.mc` ein und bringt Regeln, Bilder, Klänge und Texte selbst mit.

- **Schreibweise:** Eine Anweisung je Zeile, höchstens etwa 120 Zeichen, Datentabellen bleiben kompakt. Nicht mit einem Formatierer über ganze Dateien gehen, er zerlegt die Tabellen. Namen im Code sind oft deutsch und kurz. Eine Datei hat eine Aufgabe, nur wegen ihrer Länge wird keine geteilt.
- **Namensräume:** In `spiele/` hat jede Datei ihren eigenen: `BF.werte`, `FN.schuss`, `MC.welt` und so weiter. Der Zustand der laufenden Runde liegt direkt auf `BF`, `FN` und `MC` (`g` ist die Runde oder Welt, `t` die Zeit). Er wechselt bei jedem Start und auf dem Server bei jedem Raum, darum erst in der Funktion holen, nie beim Laden. Namen aus früher geladenen Dateien holt sich eine Datei oben mit `const { … } = FN.datei`, was erst später geladen wird, ruft sie als `FN.datei.name` auf. `seite/extras.js` und `seite/start.js` stehen in `SEITE`, `seite/start.js` lädt zuletzt, die Dateien des Servers in `SV`.
- **Laden:** `index.html` nennt nur `seite/altbrowser.js`, `gemeinsam/dateien.js` und `seite/laden.js`. Der Lader holt den Rest: beim Start Stamm, Seite und das gewählte Spiel, die anderen beim Wechsel mit Ladeanzeige. Zeigt jemand auf den Knopf eines Spiels (Maus, Tastatur, Finger), lädt es schon still, aber nicht in einer Runde und nicht im Datensparmodus. Eine fehlende Datei holt er bis zu dreimal nach, nur sie, erst dann kommt der Hinweis mit „Neu laden“. Der Stamm und `seite/` dürfen darum nie voraussetzen, dass `BF`, `FN`, `MC` oder ein bestimmtes `GAMES.x` da ist. Wer etwas in einem anderen Spiel braucht, geht über `SEITE.start.world(w, true, danach)`. `S.w` und `ST.g` zeigen immer auf ein geladenes Spiel, `LADEN.ziel` auf das gewünschte.
- **Nie von selbst neu laden, solange gespielt wird.** Erlaubt ist es nur in `seite/altbrowser.js`, wenn der Lader selbst fehlt, und beim Weltwechsel, wenn die Seite inzwischen erneuert wurde: Alte und neue Dateien dürfen sich nicht mischen.
- **`seite/altbrowser.js`** bleibt die erste Datei in `index.html`, sonst entgeht ihr, wenn der Lader fehlt. Es muss auch ein uralter Browser verstehen: kein `const`, keine Pfeilfunktionen, keine Vorlagen mit Backticks.
- **Fremde Adressen:** Die Content-Security-Policy in `index.html` erlaubt nur bestimmte Quellen und keine Skripte im HTML.
- **Aussehen:** Jede Welt hat ihr eigenes, gesteuert über `data-w` (`bf`, `fn`, `mc`) am `<html>`. Das CSS aller Welten kommt beim Start, viele Klassen teilen sie sich. Geladen wird in der Reihenfolge gemeinsam, bf, fn, mc, seite. Bei gleichem Gewicht gewinnt die spätere Regel, darum nicht umstellen.
- **Regeln und Bild getrennt:** Die Regeln malen und klingen nicht, sie rufen `melde(…)`. Was man davon sieht und hört, steht in `zeige` in `spiele/bf/effekte.js` und `spiele/fn/effekte.js`, für allein und online einmal. In Minecraft heißt das `um.sag(…)` (`spiele/mc/fluss.js`), die Antwort darauf steht in `spiele/mc/benutzen.js` und auf dem Server in `server/mc_welten.js`.
- **2D und 3D:** Was in „Letzte Insel“ wirklich verschieden ist, liegt in `g.raum`: `flach` in `spiele/fn/runde.js`, `raum` in `spiele/fn/3d/hoehe.js`. Was nur der Browser braucht, hängen `spiele/fn/online.js`, `spiele/fn/effekte.js` und `spiele/fn/spiel.js` an `flach` an, ihre Gegenstücke in `spiele/fn/3d/` an `raum`. Unterschiede in Zahlen und Farben haben einen Namen (`GANG.schirm` und `GANG.frei`, `WASSER` und `GRUND`), sie sind Absicht. Beim Bauen gibt es in 2D kein Darunter: Es zählt die oberste Platte (`flur`), in 3D die unter den Füßen. Bauteile stehen wie Bäume und Häuser in `g.I.ob`: Wer Hindernisse durchgeht, muss an `platte(o)` denken, darauf läuft man. Ein Haus mit `o.tuer` ist nur noch das Dach, seine Wände und Möbel sind eigene Kisten mit `o.haus`. Ob jemand drin ist, sagt `imHaus(x, y)`.
- **Weichen für 3D:** `spiele/fn/3d/eingabe.js` und `spiele/fn/3d/start.js` legen sich vor die Methoden von `GAMES.fn`. Fehlt eine 3D-Datei, muss 2D unverändert laufen, `tests/laden.test.js` prüft das mit jeder einzeln. Gibt es eine Datei in 2D und in 3D, heißt der Namensraum der 3D-Datei mit 3: `FN.bauten3`, `FN.anzeige3`, `FN.online3`, `FN.spiel3`. `FN.grafik` immer mit vollem Namen rufen, viele Namen darin gibt es auch anderswo.
- **Texturen aus Minecraft:** `spiele/mc/original.js` legt sich über `tex`, `url`, `wand` und `start` in `MC.texturen` und über `Snd.puffer`. Diese fünf darum immer mit vollem Namen rufen, nie beim Laden holen. Einzige Ausnahme: `spiele/mc/klang.js` holt sich `puffer` beim Laden und muss deshalb in `gemeinsam/dateien.js` hinter `spiele/mc/original.js` stehen, das prüft `tests/klang.test.js`. `spiele/mc/paket.js` liest die Dateien, `spiele/mc/namen.js` übersetzt Nummern in Namen. Ohne diese drei Dateien und ausgeschaltet muss alles genau aussehen wie vorher. Ein Block ohne Eintrag in `BILD` behält unser Bild.
- **Skins:** Eigene liegen als Liste unter `was-justus-zockt-skin` (`haeute()` in `spiele/mc/skins.js`), ein alter einzelner Skin zieht von selbst um. Jede Zeichenfläche mit der Klasse `figur` zeigt die drehbare Figur (`zeigeSkin()`).
- **Englische Namen** stehen in den Tabellen von `spiele/mc/` direkt dabei (`'Fackel|Torch'`).
- **Fehler und Diagnose:** Im Browser geht jeder abgefangene Fehler, der jemanden interessieren könnte, an `fehler(e, was)`, auf dem Server an `wirt.log`. Kein `console.warn` daneben, und ein leeres `catch` braucht in derselben Zeile einen Grund. In den Bericht von `?debug` kommt nur, was in `seite/diagnose.js` mit Namen aufgezählt ist, nie Konto, Passwort, Anmeldeschlüssel oder Namen von Mitspielern. Beides prüft `tests/diagnose.test.js`. `?debug&saat=123` gilt nur für den Rundenstart: Aus `Math.random` kommen auch die Kennungen neuer Welten, die dürfen sich nie wiederholen.
- **Gespeichertes:** Spielstände im `localStorage`, Online-Welten und Konten gehören den Spielern. Alte Stände müssen weiter laden oder von selbst umziehen, kein selbst gebauter Block darf verschwinden. Die Reihenfolge der Blöcke und Gegenstände ist das Speicherformat. Umzüge an einer Kopie prüfen.

## Was auch auf dem Server läuft

`gemeinsam/kern.js`, `gemeinsam/klang.js`, `gemeinsam/buehne.js`, `seite/erfolge.js` und die Regeln aus `spiele/` laufen unverändert auf der Seite **und** auf dem Server. Im Kopf der Datei steht „Läuft auch auf dem Server“, in `gemeinsam/dateien.js` steht `server` dahinter. `server/einrichten.sh` kopiert genau diese Dateien in dieselben Ordner, Seite und Server ziehen darum immer zusammen um.

- Beim Laden kein Bild, kein Ton und kein Zugriff auf das Dokument. Was der Server statt des Browsers bekommt, steht in `server/umgebung.js`.
- Der Server entscheidet und prüft alles, was von außen kommt. Neue Bewegungen, Werte oder Nachrichten brauchen ihre Prüfung in `server/mc_welten.js`, `server/fn_bewegung.js`, `server/fn_runde.js` oder `server/bf_stellung.js`. Ehrliche Spieler dürfen dabei nicht zurückgesetzt werden, auch nicht bei 30 oder 144 Bildern je Sekunde.
- **Protokoll:** Verstehen sich alte Seite und neuer Server nicht mehr, `FASSUNG` in `gemeinsam/kern.js` erhöhen, beide lesen sie dort. Betrifft es nur Minecraft, reicht die Zahl hinter `U` und `K` (`welten` in `server/mc_welten.js`, `los()` in `spiele/mc/online.js`), dann bleiben die anderen Spiele online. Kennt der Server ein Spiel noch nicht, muss die Seite das sagen, statt kaputtzugehen.
- Die Landschaft in Minecraft (von `spiele/mc/oberflaeche.js` bis `spiele/mc/erzeugen.js`) muss überall gleich entstehen. Beim Erzeugen nur `+ - * /` und ganze Zahlen, kein `Math.sin` oder `Math.pow`. Für Tageslicht und Bewegung sind sie erlaubt.
- **Drei Fassungen der Landschaft:** `g.v1` und `g.v2` (von, bis) halten rund um alte Bauten die erste und zweite Fassung fest, überall sonst gilt die dritte (`neueForm()`, `neuesBiom()`, `hohl()`, `eingang()`). Alle drei sind veröffentlicht und dürfen sich nicht mehr ändern, `mc-landschaft` prüft die zweite. Wer die Landschaft ändert, braucht eine vierte mit `g.v3`. Eigene Welten fragen vor dem Umbau (`frageMenue()`), der Server hebt die alte Datei vorher als Kopie auf.
- Der Server rechnet auf macOS ohne JIT, also viel langsamer als Browser und Node. Teure Schleifen in den Regeln vermeiden.
- Runden allein im Browser kann der Server nur auf Plausibilität prüfen. Neue Werte für Bestenliste oder Erfolge brauchen eine Obergrenze in `seite/erfolge.js`.

## Tests und Prüfwerte

Die Tests spielen mit festem Zufall und vergleichen Spielstand, Bild, Anzeige und Klang mit `tests/werte/`. Schon eine vertauschte Zufallszahl ändert jede Runde danach. Schlägt ein Vergleich fehl, zuerst klären, warum. `PRUEFWERTE=neu node --test` nur, wenn die Änderung gewollt ist, danach `git diff tests/werte` durchsehen. Bei einem reinen Umbau bleiben sie gleich. Zieht dabei ein Name im Spielstand um, wird das in `tests/werkzeug.js`, `tests/mensch.js` und den Tests nachgezogen.

- CSS sehen die Tests kaum, `tests/stil.test.js` prüft nur einzelne Regeln.
- `tests/testserver.js` führt dieselben Regeln aus wie der echte Server, liest die Grenzen aus `server/server.swift` und schreibt nach `.testserver/`. Kommt in `server/server.swift` eine Schnittstelle dazu, muss sie auch dort hinein. Es rechnet mit Node, also schneller als der echte Server.
- Der echte Spielserver läuft nur auf macOS (Swift). Eine lokale Seite nimmt mit `?server=http://127.0.0.1:8787` einen lokalen Server.
- **Test statt Spiel kaputt:** Viele rote Prüfungen lagen am Prüfaufbau (alter Testserver, Zufall ohne Saat, nachgebauter Browser). Erst nachweisen, dann das Spiel ändern. Umgekehrt muss eine neue Prüfung an einem eingebauten Fehler zeigen, dass sie anschlägt.
- **Nicht nur in Node:** Zufall und Landschaft müssen in Node, Chrome, Safari und im Server (JavaScriptCore) dasselbe ergeben. Ein grüner Test in Node beweist das nicht allein.
- **Hintergrund-Tab:** Ist das Fenster verdeckt, rechnet der Browser kaum Bilder. Das sieht im Test wie ein Spielfehler aus.

## Fallen

- **Alte Fassung im Browser:** Nach dem Veröffentlichen liefert GitHub bis zu zehn Minuten lang den alten Stand. Erst frisch laden, dann nach Fehlern suchen.
- **Kommentar schluckt Code:** Ein `//` mitten in einer langen Zeile hat schon mehrmals Code verschwinden lassen, ohne Fehlermeldung, einmal bis auf die echte Seite. Vor dem Hochladen alle JS-Dateien darauf durchsehen, die Tests suchen nicht danach.
- **Skripte ohne `defer`:** Steht eine Content-Security-Policy im HTML, lädt Chrome normale Skripte nicht voraus, sondern eins nach dem anderen. Auf dem Handy dauerte das Menü so 26 statt 5 Sekunden. Safari ist nicht betroffen, in Node und ohne gedrosselte Leitung fällt es nicht auf. `defer` wartet auf alles CSS davor, darum stehen die Schriften von Google auf `media="print"`, bis `seite/laden.js` sie einschaltet.
- **Chrome startet gerade erst:** In den ersten Sekunden bricht er laufende Abrufe ab (`ERR_CERT_VERIFIER_CHANGED`), dann fehlen Dateien. Deshalb versucht es `seite/laden.js` je Datei mehrmals, und `seite/altbrowser.js` lädt einmal neu, wenn der Lader fehlt. Zeigt sich nur über https, also nicht auf `localhost`.
- **Viele Prüfläufe:** Nach einigen tausend Abrufen in wenigen Minuten sperrt GitHub den Anschluss eine Weile (`429`). Die echte Seite sparsam laden, große Prüfungen nur lokal.
- **Hohe Bildraten:** Bei 144 bis 240 Bildern je Sekunde sind die Schritte so klein, dass Vergleiche mit festen Grenzen kippen (Figur flackert zwischen Boden und Luft). Neue Bewegung bei 30, 60 und 240 prüfen, siehe `tests/mcregeln.test.js`.
- **Klang am Regler vorbei:** Auch der Nachhall muss hinter dem Lautstärkeregler abzweigen. `tests/klang.test.js` verfolgt dafür jeden Klang bis zum Ausgang.
- **Startmenü abgeschnitten:** Passt es nicht ins Spielfeld, wächst `#stage` im Menü mit. Neue Zeilen im Startmenü trotzdem bei 1366 × 650 und auf dem Handy ansehen.
- **Zittern in Minecraft:** Kommt von halben Bildpunkten. Die Zeichenfläche wird genau so groß gezeigt, wie sie gemalt ist, die Kamera im Menü rückt je Bild gleich viele ganze Bildpunkte, Wolken und Berge (`spiele/mc/ferne.js`) liegen auf einem groben Raster und hängen kaum an der Höhe der Kamera.
- **CSS-Klassen** gelten für die ganze Seite. Gleiche Namen in zwei Bereichen haben schon das Layout zerschossen. In `stil/bf.css`, `stil/fn.css` und `stil/mc.css` darum die Welt davorschreiben, wenn der Name nicht eindeutig ist. `tests/stil.test.js` rechnet für einzelne Elemente nach, welche Regel gewinnt.

## Veröffentlichen

- Die echte Seite ist <https://justusswf-glitch.github.io/Meine-Seite/> und kommt aus dem Repository von `justusswf-glitch`. `Master3307/Meine-Seite` ist ein Fork ohne eigene Pages: Ein Push dorthin ändert die echte Seite nicht. Er hinkt oft hinterher, vor der Arbeit mit dem Original vergleichen.
- Vor jedem Push prüfen, dass keine Passwörter, Schlüssel, Spielerdaten oder privaten Pfade in den Commits stehen. `FORTNITE_API_KEY` und der Tunnel-Schlüssel gehören nie ins Repository. Justus' Commits sollen die anonyme GitHub-Adresse tragen, nicht die private E-Mail.
- `stats.json` schreibt die GitHub-Action jeden Tag selbst, darum vor dem Push den neuesten Stand holen. Von Hand höchstens `name` und `season` ändern: Die Schnittstelle nennt keinen Season-Namen, bei einer neuen Season steht dort sonst „Aktuelle Season“. Die Werte kommen von fortnite-api.com, weil fortnite.gg automatische Abrufe sperrt. Das nicht umgehen.
- Nach Änderungen an den Server-Dateien muss auf Justus' Mac `server/einrichten.sh` laufen, direkt nach dem Push, damit Seite und Server zusammenpassen. Vorher Welten und Konten sichern und nachsehen, ob jemand spielt: Der Neustart bricht laufende Runden ab. Von einem anderen Rechner aus geht das nicht, dann darauf hinweisen.
- Danach prüfen: Action grün, Live-Dateien gleich wie im Repository, alle drei Spiele starten allein und online, „Letzte Insel“ in 2D und 3D. Ehrlich sagen, was nicht geprüft ist: echtes Handy, echte Mitspieler, Klänge nur gemessen und nicht gehört. Geht etwas schief, Seite und Server gemeinsam zurücksetzen.
