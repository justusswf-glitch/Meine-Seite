'use strict';
/* „Stellung halten“: alle Zahlen und Tabellen. Stufen, Karten, Gegner, Kapseln, Katastrophen und Fähigkeiten. Dazu BF:
   Darin trägt sich jede Datei aus spiele/bf/ mit ihrem Namen ein, und darin liegt der Stand, den sich alle teilen.
   Läuft auch auf dem Server. */
const BF = {
  g: null, // die laufende Runde
  t: 0, // Uhr für alles, was sich bewegt
  /* W, H: Spielwelt, zuerst die feste (KW und KH), allein dehnt sie der Bildschirm. VW, VH: sichtbare Fläche. ox, oy:
     wo die Spielwelt darin liegt (nur bei fester Welt nicht null). k: Bildpunkte je Maß */
  W: 640,
  H: 520,
  VW: 800,
  VH: 520,
  ox: 0,
  oy: 0,
  k: 1,
  fest: false,
  fx: [], // Funken, Rauch und Blitze
  tx: [], // Zahlen, die aufsteigen
  aim: { x: 400, y: 200 }, // Fadenkreuz
  shake: 0, // so lange wackelt das Bild noch
  fire: false, // Feuer gedrückt
  rail: null, // Railgun wird gerade bedient
  on: null, // Runde im Koop: Der Server rechnet, der Browser zeigt
  REW: null, // Rückblick: so stand die Welt, als der Schütze schoss
  quelle: null, // Fähigkeit, die gerade Schaden macht
  // Landschaft der Karte im jetzigen Akt, die alte und wie lange sie noch überblendet
  SZ: null,
  ALT: null,
  altT: 0,
  // Koop vor dem Start: unser Trupp, Meldung in der Halle, Code aus der Freundesliste
  truppD: null,
  hMeld: '',
  ziel: null,
  funk: null, // nur auf dem Server: macht aus Ereignissen Nachrichten
  zeige: {}, // nur im Browser: was man von einem Ereignis sieht und hört, füllt effekte.js
};
BF.werte = (() => {
  const F = '"Michroma",system-ui,sans-serif',
    LV = [
      { n: 'Rekrut', v: 0.82, d: 0.7, m: 1 }, { n: 'Veteran', v: 1, d: 1, m: 1.5 },
      { n: 'Elite', v: 1.25, d: 1.35, m: 2 },
    ];
  /* KW, KH: feste Spielwelt für Tages-Einsatz und Koop, damit alle Geräte dasselbe Feld haben.
     LAG: so weit schaut der Server für späte Schüsse zurück. BLICK: so viel später zeigt der Browser im Koop die Welt.
     Obergrenzen je Spiel: Gegner, feindliche Schüsse, eigene Kugeln je Geschütz, Schüsse pro Sekunde. SCHUTZ:
     Reichweite eines Schildträgers.
     STEIL: so weit dreht ein Rohr zur Seite, fast waagerecht. RAND: so weit fliegen eigene Kugeln links und rechts über
     die Spielwelt hinaus, weiter draußen ist kein Gegner. */
  const KW = 640,
    KH = 520,
    TAGW = 10,
    RAIL = 1.2,
    RAILCD = 5,
    LAG = 0.35,
    BLICK = 0.12,
    MAXEN = 70,
    MAXFOE = 120,
    MAXMY = 60,
    TEMPO = 18,
    SCHUTZ = 140,
    STEIL = 1.52,
    RAND = 140;

  /* ---------- Gegner. Die Bilder dazu stehen in flugkoerper.js, hier nur, was die Regeln brauchen. ---------- */
  // neue Arten nur hinten anhängen: die Nummer steht in den Nachrichten
  const CORE = [[-128, 12], [4, 22], [132, 10]],
    HANGAR = [[-92, 30], [96, 28]],
    ARTEN = [
      'scout', 'fighter', 'bomber', 'schild', 'sturz', 'tarn', 'teiler', 'boss', 'kreuzer', 'schwarm', 'heiler',
      'sniper', 'mine', 'leger', 'koloss', 'stoerer', 'koenigin', 'festung',
    ];
  const GROSS = new Set(['boss', 'kreuzer', 'koenigin', 'festung']),
    gross = e => GROSS.has(e.type);
  /* Grundwerte je Art: Leben bei Welle n, Punkte, Name, Größe */
  const ART = {
    scout: [n => 1 + Math.floor(n / 5), 25, 'Späher', 36],
    fighter: [n => 3 + Math.floor(n * 0.5), 60, 'Jäger', 42],
    bomber: [n => 10 + Math.round(n * 1.5), 140, 'Lastkahn', 62],
    schild: [n => 6 + Math.round(n * 0.6), 120, 'Schildträger', 44],
    sturz: [n => 2 + Math.floor(n * 0.2), 80, 'Sturzflieger', 30],
    tarn: [n => 3 + Math.floor(n * 0.3), 90, 'Tarndrohne', 38],
    teiler: [n => 5 + Math.round(n * 0.4), 70, 'Teiler', 50],
    boss: [() => 1, 1400, 'Träger', 200],
    kreuzer: [n => 44 + Math.round(n * 4), 3500, 'Schlachtkreuzer', 230],
    schwarm: [n => (n < 14 ? 1 : 2), 12, 'Schwarmdrohne', 17],
    heiler: [n => 4 + Math.round(n * 0.45), 110, 'Reparaturdrohne', 34],
    sniper: [n => 4 + Math.round(n * 0.4), 130, 'Scharfschütze', 34],
    mine: [() => 1, 15, 'Mine', 15],
    leger: [n => 8 + Math.round(n * 0.9), 150, 'Minenleger', 48],
    koloss: [n => 10 + Math.round(n * 0.9), 260, 'Koloss', 64],
    stoerer: [n => 4 + Math.round(n * 0.4), 130, 'Störer', 34],
    koenigin: [n => 32 + Math.round(n * 3.8), 1700, 'Schwarmkönigin', 165],
    festung: [n => 38 + Math.round(n * 4.6), 4000, 'Sternfestung', 112],
  };
  const TIPP = {
    schild: 'Neu: Schildträger. Er schützt die Drohnen um sich herum. Schieß ihn zuerst ab.',
    sturz: 'Neu: Sturzflieger. Er stürzt sich auf den Schild. Hol ihn vorher runter.',
    tarn: 'Neu: Tarndrohne. Sie flimmert nur und zeigt sich kurz, wenn sie feuert.',
    teiler: 'Neu: Teiler. Abgeschossen zerfällt er in zwei Späher.',
    kreuzer: 'Schlachtkreuzer! Nur der wandernde Schwachpunkt nimmt Schaden.',
    schwarm: 'Neu: Schwarm. Klein, schnell und nie allein.',
    heiler: 'Neu: Reparaturdrohne. Sie flickt die anderen. Hol sie zuerst runter.',
    sniper: 'Neu: Scharfschütze. Triff ihn, während er zielt, dann bricht er ab.',
    leger: 'Neu: Minenleger. Seine Minen reißen auch Drohnen mit.',
    koloss: 'Neu: Koloss. Dicke Panzerung: Nur die Railgun geht richtig durch.',
    stoerer: 'Neu: Störer. Solange er fliegt, lädt kein EMP, und deine Fähigkeit ist blockiert.',
    koenigin: 'Schwarmkönigin! Triff sie, wenn die Brutkammer offen ist, und lass ihr keinen Schwarm zum Fressen.',
    festung: 'Sternfestung! Schieß Lücken in den Ring, dahinter liegt der Kern.',
  };
  const KAP = [null, ['Schild', '#8ff0ea', 'S'], ['Dreifachschuss', '#ffb27a', '3'], ['Zeitlupe', '#c7b3ff', 'Z']],
    EVT = {
      ion: ['Ionensturm', 'kein EMP in dieser Welle'], nebel: ['Nebel', 'oben ist die Sicht schlecht'],
      stein: ['Asteroidenschauer', 'schieß die Brocken ab'],
      blitz: ['Gewitter', 'abgeschossene Kugelblitze treffen auch Drohnen'],
      vulkan: ['Vulkanausbruch', 'Lavabomben zerplatzen in zwei kleine'],
      lawine: ['Lawine', 'Eis stürzt von den Hängen'], sand: ['Sandsturm', 'der Wind lenkt deine Schüsse ab'],
      beben: ['Erdbeben', 'dein Geschütz wackelt'],
      sonne: ['Sonneneruption', 'dein Rohr heizt schneller, dafür fallen Schilde und Tarnung aus'],
      tornado: ['Wirbelsturm', 'er verschluckt alle Schüsse und beschädigt Drohnen'],
      gravi: ['Gravitationswelle', 'die Zeit läuft mal langsam, mal normal'],
    };
  /* Brocken, die vom Himmel fallen: Schaden am Schild je Sorte. 0 Asteroid, 1 Kugelblitz, 2 Lavabombe, 3 Eis, 4 kleine
     Lavabombe, 5 Trümmer */
  const BROCKEN = [6, 8, 10, 6, 4, 8];

  /* ---------- Karten ----------
     Jede hat eine Eigenheit (kuehl, heiz, kap, pkt, regen, emp, rail: Faktoren), eigene Katastrophen (ev),
     Lieblingsgegner (vor) und Brocken (bro), die ab Welle broAb auch ohne Katastrophe fallen.
     Ab Welle 4 und ab Welle 8 beginnt ein neuer Akt: Dann verändert sich die Karte. */
  const KARTEN = [
    {
      id: 'frost', n: 'Frostkamm', k: 'das Rohr kühlt schneller', t: 'Eiskalt: Das Rohr kühlt 40 % schneller ab.',
      kuehl: 1.4, ev: ['lawine', 'lawine', 'nebel', 'ion', 'beben', 'stein'], vor: { teiler: 1.8, fighter: 1.15 },
      bro: 3, akt: ['Die Nacht bricht an: Polarlicht über dem Frostkamm', 'Der Gletscher bricht auf!'],
    },
    {
      id: 'duene', n: 'Dünenmeer', k: 'heißes Rohr, doppelt so viele Kapseln',
      t: 'Trocken und heiß: Das Rohr heizt 10 % schneller, dafür gibt es doppelt so viele Kapseln.', heiz: 1.1, kap: 2,
      ev: ['sand', 'sand', 'sonne', 'tornado', 'beben', 'stein'], vor: { leger: 2, schwarm: 1.7 }, bro: 5,
      akt: ['Die Sonnen gehen unter', 'Der Wind legt ein altes Wrack frei!'],
    },
    {
      id: 'glut', n: 'Glutschlund', k: '15 % mehr Punkte, aber Lavabomben',
      t: 'Riskant: 15 % mehr Punkte je Abschuss, aber der Vulkan wirft schon ab Welle 3 Lava.', pkt: 1.15,
      ev: ['vulkan', 'vulkan', 'beben', 'nebel', 'ion'], vor: { sturz: 1.8, bomber: 1.3 }, bro: 2, broAb: 3,
      akt: ['Der Vulkan erwacht', 'Lava überflutet das Tal!'],
    },
    {
      id: 'wald', n: 'Flüsterwald', k: 'der Schild erholt sich von selbst',
      t: 'Lebendig: Der Schild erholt sich langsam von selbst, aber Tarndrohnen lieben den Wald.', regen: 0.5,
      ev: ['nebel', 'nebel', 'blitz', 'tornado', 'ion'], vor: { tarn: 2.8, sniper: 1.6 }, bro: 5,
      akt: ['Es wird dunkel, und der Wald beginnt zu leuchten', 'Der Wald brennt!'],
    },
    {
      id: 'sturm', n: 'Sturmplattform', k: 'der EMP lädt schneller', t: 'Unter Strom: Der EMP lädt 25 % schneller.',
      emp: 0.75, ev: ['blitz', 'blitz', 'tornado', 'nebel', 'ion'], vor: { fighter: 1.3, sturz: 1.4 }, bro: 1,
      akt: ['Ein Sturm zieht auf', 'Die Nachbarplattform bricht zusammen!'],
    },
    {
      id: 'werft', n: 'Orbitalwerft', k: 'die Railgun lädt schneller',
      t: 'Schwerelos: Die Railgun lädt 30 % schneller nach.', rail: 0.7,
      ev: ['stein', 'stein', 'gravi', 'gravi', 'sonne', 'ion'], vor: { bomber: 1.4, sniper: 1.4 }, bro: 5,
      akt: ['Ein Dockarm bricht ab', 'Der Reaktor der Werft brennt!'],
    },
  ];
  const akt = w => (w < 4 ? 0 : w < 8 ? 1 : 2),
    fak = (i, n, sonst = 1) => {
      const v = (KARTEN[i] || KARTEN[0])[n];
      return v === undefined ? sonst : v;
    },
    kf = n => fak(BF.g.karte, n);

  /* ---------- Fähigkeiten: Eine sucht man sich vor der Runde aus. cd: Sekunden bis zur nächsten, d: wie lange sie
     wirkt ---------- */
  const FAEH = [
    {
      id: 'raketen', n: 'Raketensalve', cd: 20, d: 1.4, t: 'Acht Raketen suchen sich ihre Ziele selbst.',
      icon: 'M12 2c3 3 4 7 4 11H8c0-4 1-8 4-11zM8 11l-4 5h4M16 11l4 5h-4M10 16l-1 5M14 16l1 5M12 7v.01',
    },
    {
      id: 'kuppel', n: 'Reflektor', cd: 26, d: 4.5,
      t: '4,5 Sekunden lang wirft der Schild alle Treffer auf die Drohnen zurück.',
      icon: 'M3 18a9 9 0 0 1 18 0M7 18a5 5 0 0 1 10 0M12 9V3M9 5l3-3 3 3',
    },
    {
      id: 'orbital', n: 'Orbitalschlag', cd: 26, d: 2, t: 'Ein Strahl aus dem All schlägt dort ein, wo du hinzielst.',
      icon: 'M8 2h8M10 2v13M14 2v13M4 19c2-3 5-4 8-4s6 1 8 4M7 21h10',
    },
    {
      id: 'drohnen', n: 'Geschützdrohnen', cd: 30, d: 9, t: 'Zwei eigene Drohnen kämpfen 9 Sekunden lang mit.',
      icon: 'M3 8h7M6.500 8v3M3 11h7l-1 4H4zM14 12h7M17.500 12v3M14 15h7l-1 4h-5z',
    },
    {
      id: 'zeit', n: 'Zeitblase', cd: 28, d: 0, t: '5 Sekunden lang laufen Gegner und ihre Schüsse viel langsamer.',
      icon: 'M12 3a9 9 0 1 0 .01 0M12 7v5l4 3',
    },
    {
      id: 'loch', n: 'Schwarzes Loch', cd: 32, d: 3.6, t: 'Zieht Drohnen zusammen und verschluckt feindliche Schüsse.',
      icon: 'M12 9a3 3 0 1 0 .01 0M12 3c6 0 9 4 9 8M12 21c-6 0-9-4-9-8M3 9c1-4 5-6 9-6M21 15c-1 4-5 6-9 6',
    },
  ];
  return {
    F, LV, KW, KH, TAGW, RAIL, RAILCD, LAG, BLICK, MAXEN, MAXFOE, MAXMY, TEMPO, SCHUTZ, STEIL, RAND, CORE, HANGAR,
    ARTEN, GROSS, gross, ART, TIPP, KAP, EVT, BROCKEN, KARTEN, akt, fak, kf, FAEH,
  };
})();
