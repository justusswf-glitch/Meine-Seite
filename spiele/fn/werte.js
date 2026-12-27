'use strict';
/* Fortnite-Welt „Letzte Insel“: Battle Royale, von oben (2D) oder mit Höhe (3D). Abspringen, looten, klettern, bauen,
   den Sturm überleben. In der Königsburg wartet RxttenKoenig als Boss.
   Hier stehen alle Zahlen und Tabellen des Spiels, dazu FN: Darin trägt sich jede Datei aus spiele/fn/ mit ihrem Namen
   ein, und darin liegt der Stand der Runde, den sich alle teilen. Läuft auch auf dem Server. */
const FN = {
  g: null, // die laufende Runde
  t: 0, // Uhr für alles, was sich bewegt
  // Größe des Spielfelds, Maßstab, Maßstab für die ganze Insel
  w: 800,
  h: 500,
  sc: 1,
  fitS: 0.15,
  // gemalte Karten und der Himmel, null: beim nächsten Bild neu malen
  mini: null,
  big: null,
  luft: null,
  stick: null, // linker Daumen beim Laufen
  mouse: { x: 0, y: 0, on: false },
  funk: null, // nur auf dem Server: macht aus Ereignissen Nachrichten
  zeige: {}, // nur im Browser: was man von einem Ereignis sieht und hört, füllt effekte.js
};
FN.werte = (() => {
  const F = '"Luckiest Guy",Impact,sans-serif';
  /* Schwierigkeit. err: Zielfehler der Computer, dmg: ihr Schaden, re: Reaktion von bis in Sekunden, see: Sichtweite,
     boss: Leben des Königs. Wie oft (0 bis 1) sie unter Beschuss bauen, in Deckung gehen und flankieren: baut, deckt,
     flankt */
  const LV = [
    { n: 'Locker', err: 0.2, dmg: 0.4, re: [0.6, 0.9], see: 340, boss: 0.8, baut: 0.12, deckt: 0.35, flankt: 0 },
    { n: 'Normal', err: 0.13, dmg: 0.55, re: [0.35, 0.55], see: 380, boss: 1, baut: 0.35, deckt: 0.8, flankt: 0.12 },
    { n: 'Knallhart', err: 0.075, dmg: 0.78, re: [0.2, 0.3], see: 440, boss: 1.15, baut: 0.75, deckt: 1, flankt: 0.45 },
  ];
  const RAR = ['#9fb0c3', '#4fd02f', '#22a7ff', '#b655ff', '#ffb01f', '#fff04a'],
    RN = ['Grau', 'Grün', 'Blau', 'Lila', 'Gold', 'Mythisch'],
    RM = [1, 1.1, 1.2, 1.3, 1.42, 1.55];
  /* Waffen, für 2D, 3D und Server.
     d: Schaden je Kugel, p: Kugeln je Schuss, rate: Schüsse je Sekunde, rng: Reichweite, v: Tempo der Kugel
     weit: ab welchem Teil der Reichweite der Schaden fällt, und auf welchen Teil
     mag: Magazin, rel: Sekunden zum Nachladen, mit einzeln je Patrone
     spr: Streuung als Winkel, auf: so viel davon kommt je Schuss dazu (1 ist STREU.mehr), genau: beim Zielen sitzt der
     erste Schuss nach einer Pause genau in der Mitte
     hoch, seit: Rückstoß in Grad je Schuss, zur: dieser Teil kehrt zurück. lauf: statt Zufall ein fester Weg zur Seite
     als [bis zu diesem Schuss, Grad je Schuss]
     fov: Zielfernrohr mit diesem Sichtfeld, fall: so stark sinkt die Kugel in 3D, in Stufen je Sekunde im Quadrat
     len: Länge im Bild, blitz: Größe des Mündungsfeuers */
  const WP = {
    pistole: {
      n: 'Pistole', d: 16, rate: 3.3, rng: 400, v: 950, weit: [0.5, 0.6], mag: 12, rel: 1.1,
      spr: 0.05, auf: 0.4, genau: 1, hoch: 0.7, seit: 0.2, zur: 0.8, len: 15, blitz: 0.8,
    },
    sturm: {
      n: 'Sturmgewehr', d: 14, rate: 6.5, rng: 480, v: 1050, weit: [0.5, 0.6], mag: 25, rel: 1.7,
      spr: 0.07, auf: 0.1, genau: 1, hoch: 0.45, lauf: [[7, 0], [15, 0.28], [25, -0.3]], zur: 0.5, len: 24, blitz: 1,
    },
    schrot: {
      n: 'Schrotflinte', d: 10, p: 7, rate: 1.15, rng: 240, v: 850, weit: [0.3, 0.35], mag: 5, rel: 0.42, einzeln: 1,
      spr: 0.19, auf: 1, hoch: 2.8, seit: 0.5, zur: 0.9, len: 21, blitz: 1.7,
    },
    fern: {
      n: 'Jagdgewehr', d: 80, rate: 0.75, rng: 840, v: 1700, weit: [0.5, 0.6], mag: 3, rel: 2.1,
      spr: 0.004, auf: 1, genau: 1, hoch: 3.5, seit: 0.3, zur: 0.9, fov: 22, fall: 8, len: 30, blitz: 1.9,
    },
    // gibt es nur beim Boss
    koenig: {
      n: 'Königsblitz', d: 18, rate: 9, rng: 600, v: 1300, weit: [0.5, 0.6], mag: 45, rel: 1.6,
      spr: 0.045, auf: 0.07, hoch: 0.3, seit: 0.35, zur: 0.6, len: 32, blitz: 1.2,
    },
  };
  /* Heilung liegt wie eine Waffe auf einem Platz. c: Farbe, zeit: Sekunden zum Benutzen, was:
     Schild oder Leben, gibt: so viel, bis: höchstens so weit, mag: so viele passen auf einen Platz, fund: so viele
     liegen beisammen */
  const HEIL = {
    klein: { n: 'Kleiner Schild', c: '#5fe0ff', zeit: 2, was: 'sh', gibt: 25, bis: 50, mag: 6, fund: 2 },
    gross: { n: 'Großer Schild', c: '#2f8bff', zeit: 4, was: 'sh', gibt: 50, bis: 100, mag: 3, fund: 1 },
    verband: { n: 'Verband', c: '#5fe04a', zeit: 3, was: 'hp', gibt: 25, bis: 100, mag: 6, fund: 2 },
  };
  const PLAETZE = 5; // so viele Waffen und Heilungen trägt man
  /* Bauen: Ein Feld ist FELD Einheiten breit, ein Stockwerk STOCK Stufen hoch.
     preis: Holz je Teil, start, voll, wachs: Leben am Anfang, am Ende und Sekunden dazwischen, pause: Sekunden bis zum
     nächsten Teil, dick: Dicke einer Wand, nah: so dicht vor einem kommt keine Wand mehr hin, vor: so weit voraus liegt
     das Feld für Rampe und Boden, axt: Schaden mit der leeren Hand */
  const FELD = 128,
    STOCK = 2,
    BAU = { wall: { n: 'Wand', taste: 'Q' }, rampe: { n: 'Rampe', taste: 'X' }, boden: { n: 'Boden', taste: 'V' } },
    BAUEN = { preis: 10, start: 40, voll: 150, wachs: 3, pause: 0.15, dick: 16, nah: 24, vor: 48, axt: 50 };
  // ohne Bauen gibt es dafür einen Zusatzschild: so viel, nach so vielen Sekunden ohne Treffer, so schnell
  const ZUSATZ = { max: 50, warte: 8, je: 25 };
  /* Streuung: Faktoren für Zielen, Ducken, Stehen, Laufen und in der Luft. mehr: so viel kommt im Dauerfeuer höchstens
     dazu, zurueck: in so vielen Sekunden ist es wieder weg */
  const STREU = { ziel: 0.5, duck: 0.8, steht: 0.7, lauf: 1, luft: 1.8, mehr: 0.6, zurueck: 0.35 },
    PAUSE = 0.2, // so lange nach einem Schuss gilt es noch als Dauerfeuer
    WECHSEL = 0.25; // Sekunden, bis eine andere Waffe schussbereit ist
  const NAMES = [
    'Turbotoast', 'Pixelkatze', 'Kaffeefahrt', 'Waldmeister', 'Sofakissen', 'Käptn Keks', 'Laserkohl', 'Zitronengras',
    'Brotdose', 'Nudelholz', 'Mondkalb', 'Wackelpudding', 'Blitzbirne', 'Gurkenglas', 'Knäckebrot', 'Kichererbse',
    'Dachlatte', 'Gummistiefel', 'Quarktasche', 'Donnerkeks', 'Flauschbart', 'Pommespanzer', 'Gartenzwerg',
    'Purzelbaum', 'Funkloch', 'Lichtschalter', 'Regenschirm', 'Backfisch', 'Schlafanzug', 'Socke Sauer', 'Toastbrot',
    'Erdnussflip', 'Fischstäbchen', 'Wolkenkratzer', 'Senfglas', 'Brausepulver', 'Kuchenkrümel', 'Luftmatratze',
    'Teekessel', 'Pfannkuchen', 'Hosentasche', 'Tintenfass', 'Radiergummi', 'Bleistift', 'Zahnbürste', 'Wasserbombe',
    'Igelfrisur',
  ];
  /* Zwölf eigene Figuren, zu jeder Landschaft passende: Hauptfarbe, dunkle Farbe, Haare und die Tracht. Danach malen 2D
     und 3D dieselben Merkmale. kopf: was man auf dem Kopf trägt, ruck: auf dem Rücken, breit: wie kräftig sie aussieht
     (getroffen werden alle gleich) */
  const COL = [
    // Wiese und Küste
    ['#ffe500', '#c99a00', '#5b2fd6', { kopf: 'hut', ruck: 'rucksack', breit: 1 }],
    // Vulkan
    ['#ff5a5f', '#b92f3f', '#2b1c3a', { kopf: 'helm', ruck: 'tank', breit: 1.14 }],
    ['#12c2b0', '#0a8378', '#7b3a1d', { kopf: 'maske', ruck: 'tank', breit: 0.94 }],
    // Wüste
    ['#ff8a1f', '#c25d08', '#1c1740', { kopf: 'tuch', ruck: 'rolle', breit: 1 }],
    ['#b655ff', '#7a2bc0', '#f2d27a', { kopf: 'spitz', ruck: 'umhang', breit: 0.94 }],
    ['#ff6fb5', '#c03d83', '#3b2413', { kopf: 'blume', ruck: 'rucksack', breit: 0.9 }],
    // Herbstwald
    ['#7bd63f', '#4b9420', '#1b1b26', { kopf: 'pilz', ruck: 'rolle', breit: 1.06 }],
    // Schnee
    ['#e8eef7', '#9fb0c3', '#b3472a', { kopf: 'pelz', ruck: 'brett', breit: 1.16 }],
    ['#3d7bff', '#2149b5', '#e9b45c', { kopf: 'bommel', ruck: 'rucksack', breit: 1 }],
    ['#ff4d3d', '#a9251b', '#f7e3c0', { kopf: 'flamme', ruck: 'umhang', breit: 1 }],
    ['#28d7ff', '#128ab0', '#5a2a12', { kopf: 'zacken', ruck: 'brett', breit: 0.94 }],
    ['#c98f4f', '#8a5a28', '#151a2b', { kopf: 'geweih', ruck: 'koecher', breit: 1.1 }],
  ];
  const KOENIG = ['#3a2a86', '#1c1150', '#ffd21f', { kopf: 'krone', ruck: 'mantel', breit: 1.15 }],
    GARDE = ['#7340e6', '#4a21a8', '#ffd21f', { kopf: 'visier', ruck: 'schild', breit: 1.12 }];
  const STORM = [[30, 26, 1800], [20, 20, 1100], [16, 16, 620], [13, 13, 300], [9, 11, 120], [6, 10, 0]],
    SDMG = [0, 2, 4, 6, 9, 13, 20],
    R0 = 3950,
    DAUER = STORM.reduce((s, q) => s + q[0] + q[1], 9);
  const mitBau = () => S.fnB !== false; // im Menü: Mit Bauen oder Ohne Bauen
  // Teamgrößen, Spieler je Runde, Sekunden fürs Aufhelfen, Leben je Sekunde am Boden, Kriechtempo
  const modus = () => (S.fnM = clamp(S.fnM | 0 || 1, 1, 4)),
    TEAM = ['Solo', 'Duo', 'Trio', 'Squad'],
    ALLE = 48,
    HILFE = 4,
    BLUT = 4,
    KRIECH = 72;
  /* Bewegung für 2D und 3D: Tempo in Einheiten je Sekunde, Höhe in Stufen, Zeiten in Sekunden. Der Server prüft mit
     denselben Werten. */
  const GANG = {
    lauf: 184, sprint: 260, duck: 110,
    ziel: 125, // aufrecht, Sprint, geduckt, beim Zielen
    // Rutschen: Tempo am Anfang und am Ende, Dauer auf ebenem Boden, Tempo dazu je Stufe bergab
    rutsch: 330, rutschEnde: 140, rutschZeit: 0.8, berg: 85,
    zurueck: 0.85, krone: 206 / 184,
    nass: 0.62, // Anteil rückwärts, mit Krone, im Wasser
    an: 0.12, aus: 0.1,
    luft: 0.35, // bis zum vollen Tempo, bis zum Stillstand, Anteil der Kontrolle in der Luft
    // so lange reicht der Sprint, so lange dauert die volle Erholung, so viel braucht es nach völliger Erschöpfung für
    // den nächsten
    ausdauer: 5, erholung: 4, matt: 1,
    puffer: 0.12,
    nachsicht: 0.1, // so früh vor der Landung und so spät nach einer Kante gilt die Sprungtaste noch
    klettern: 0.38,
    greifen: 0.12, // Hochziehen je Stufe, vom Boden und aus dem Sprung
    schirm: 420, frei: 260, // in der Luft: am Fallschirm, im freien Fall (nur 3D)
    fallAb: 4, fall: 10,
    fallJe: 18, // Fallschaden: ab dieser Höhe, am Anfang, je weiterer Stufe
  };
  /* Biome: Boden, Flecken, Anhöhe (oben, hell, mittel, dunkel), Senke, Felskante, Bäume, Steine, Baumzahl */
  const BI = [
    {
      n: 'Wiese', g: '#5ccb4c', f: ['#49b541', '#73da5c'], hi: ['#86e26a', '#a9f28c', '#6ed257', '#4ba83f'],
      lo: '#3f9e3a', cl: ['#c2a877', '#9a7f52', '#705a36'], tree: [0, 1, 2], st: [0, 1], nt: 112,
    },
    {
      n: 'Schnee', g: '#e3eefd', f: ['#cddff6', '#f6fbff'], hi: ['#ffffff', '#ffffff', '#d5e4f8', '#adc4e4'],
      lo: '#b5cdec', cl: ['#a9bedd', '#8199c2', '#5c7298'], tree: [3, 4], st: [2], nt: 128,
    },
    {
      n: 'Wüste', g: '#f0c56c', f: ['#e2b055', '#ffdc92'], hi: ['#ffe2a6', '#fff3cf', '#f5cb7a', '#d3a04d'],
      lo: '#d39a47', cl: ['#e09a55', '#bd7638', '#8f5323'], tree: [5, 6], st: [3], nt: 70,
    },
    {
      n: 'Herbstwald', g: '#b9a842', f: ['#a5932f', '#cfbd55'], hi: ['#dccb62', '#eee085', '#c4b046', '#94812c'],
      lo: '#8d7c28', cl: ['#b08a55', '#886537', '#5f4321'], tree: [7, 8, 9], st: [4], nt: 182,
    },
    {
      n: 'Vulkan', g: '#5b4542', f: ['#4a3634', '#6e5551'], hi: ['#80655f', '#9c8078', '#6c524d', '#463330'],
      lo: '#3a2927', cl: ['#6d504a', '#4c3531', '#302020'], tree: [10, 11], st: [5], nt: 67,
    },
  ];
  const EDGE = 0.45; // ab diesem Höhenunterschied ist es eine Kante
  const REACH = 90; // so weit fliegt ein Schuss von unten über eine Kante
  const STUFE = 64; // so viele Einheiten ist eine Höhenstufe hoch
  const CELL = 170; // Raster für schnelle Treffer- und Kollisionsprüfung
  const ROOF = [
    ['#ff6a6e', '#e8404d', '#b92a3c'], ['#25d0c0', '#12a69c', '#0b7a76'], ['#ffa53d', '#f07f14', '#bf5c06'],
    ['#7d8dff', '#5a67e8', '#3c45b5'], ['#ffffff', '#dbe8fa', '#b0c6e6'], ['#f3bd80', '#dc9d5e', '#b87c3e'],
    ['#b5713a', '#935727', '#6b3d1a'], ['#d8493f', '#b5322d', '#86211f'],
  ];
  const CONT = [
    ['#ff6a4d', '#d94a30', '#a93420'], ['#3d8bff', '#2a69cc', '#1c4a96'], ['#2ec4a6', '#1f9a82', '#14705e'],
    ['#ffc23d', '#dd9b1a', '#a9730c'],
  ],
    ZELT = [['#ff6a6e', '#c7384a'], ['#4d8dff', '#2a5cc4'], ['#8adf52', '#559f28'], ['#ffc23d', '#cf8a12']];
  /* Farben für alles, was es in 2D und 3D gibt. Bäume nach ihrer Art k (tree in BI): hell, mittel, dunkel, dazu Glanz
     und Früchte. Steine nach ihrer Art (st in BI) */
  const LAUB = {
    0: ['#2fb552', '#23964a', '#1b7a41', '#4fd36a', '#ff5a5f'], 1: ['#3aa53b', '#2b8734', '#1f6c2e', '#62c94f'],
    2: ['#1f9e7a', '#17806a', '#106556', '#45c9a0'], 7: ['#ff8f2e', '#e26c18', '#b24c10', '#ffb861'],
    8: ['#f2563e', '#cb3828', '#96251d', '#ff8466'], 9: ['#f7c433', '#d99f18', '#ab780d', '#ffe07a'],
  },
    TANNE = { 3: ['#4fae97', '#2f7d6e', '#1f5c53'], 4: ['#5f9fc0', '#3b7496', '#27536f'] },
    KAKTUS = { p: ['#6fd06a', '#3fa552', '#25763c'], bluete: '#ff5fa0' },
    TOT = { 10: '#3a2a2a', 11: '#2a1c1f', glut: '#ff7a2d' },
    PALME = { blatt: ['#6fd45a', '#3f9c3f'], stamm: ['#c48f5a', '#9a6a3a'], nuss: '#6b4a26' },
    STEIN = [
      ['#c9cfe8', '#9aa3c6', '#6b739b'], ['#d3cfc4', '#a7a292', '#77725f'], ['#ffffff', '#c6dcf5', '#86a9d2'],
      ['#f0b070', '#cc8345', '#975a28'], ['#b7b08a', '#8b8560', '#5f5a3c'], ['#7a6464', '#4d3c3f', '#2c2026'],
    ],
    MOOS = ['#5fae4a', '#79c65a'], // auf Stein 0
    RISS = '#ff6a2d', // glüht in Stein 5
    HOLZ = ['#c48a4a', '#a86f36', '#87552a'],
    BLUMEN = ['#ffffff', '#ffe14d', '#ff9ac8', '#9fd0ff'],
    BLATT = ['#ff8a2a', '#f2503a', '#f5c02c', '#d8641c'], // liegt im Herbstwald
    TRUHE = [['#ffb01f', '#ffe27a', '#c97b0c', '#5b2fd6'], ['#8a4dff', '#c79bff', '#4a21a8', '#ffd21f']]; // 1: König

  /* Der Browser bewegt nur die eigene Figur und zeigt, was der Server meldet. */
  const SACHE = { ...WP, ...HEIL }, // alles, was auf einem Platz liegen kann
    WK = Object.keys(SACHE),
    farbVon = w => (HEIL[w.k] ? HEIL[w.k].c : RAR[w.r]), // Farbe eines Gegenstands
    KR = ['ph', 'wait', 'sh', 'x', 'y', 'r', 'nx', 'ny', 'nr', 'ox', 'oy', 'or'];
  return {
    F, LV, RAR, RN, RM, WP, HEIL, SACHE, farbVon, PLAETZE, FELD, STOCK, BAU, BAUEN, ZUSATZ, STREU, PAUSE, WECHSEL, NAMES, COL, KOENIG, GARDE,
    STORM,    SDMG, R0, DAUER, modus, mitBau, TEAM, ALLE, HILFE, BLUT, KRIECH, GANG, BI, EDGE, REACH, STUFE, CELL, ROOF, CONT,
    ZELT, LAUB, TANNE, KAKTUS, TOT, PALME, STEIN, MOOS, RISS, HOLZ, BLUMEN, BLATT, TRUHE, WK, KR,
  };
})();
