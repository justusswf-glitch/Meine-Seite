'use strict';
/* „Meine Kraft“: Gegenstände, die kein Block sind, und was in Truhen und Blöcken steckt.
   Läuft auch auf dem Server. */
MC.dinge = (() => {
  const { B, ID, setzN, FARBE } = MC.bloecke;

  const IT = 1000;
  let naechstes = IT;
  const it = (k, s, p, c, o) => {
    ID[k] = naechstes;
    B[naechstes++] = setzN({ c, t: [p, c], item: 1, k: 'zeug', ...o }, s);
  };
  for (const [k, s, p, c, o] of [
    ['kohle', 'Kohle|Coal', 'brocken', '#2b2a35'], ['stock', 'Stock|Stick', 'stock', '#8f6034'],
    ['eisen', 'Eisenbarren|Iron Ingot', 'barren', '#dcdcdc'],
    ['kupfer', 'Kupferbarren|Copper Ingot', 'barren', '#d87a50'],
    ['gold', 'Goldbarren|Gold Ingot', 'barren', '#f9d14a'],
    ['netherit', 'Netheritbarren|Netherite Ingot', 'barren', '#5a4f54'],
    ['diamant', 'Diamant|Diamond', 'juwel', '#62e6e0'], ['smaragd', 'Smaragd|Emerald', 'juwel', '#25c35c'],
    ['lapis', 'Lapislazuli|Lapis Lazuli', 'brocken', '#2c50c0'], ['redstone', 'Redstone|Redstone', 'staub', '#d8231f'],
    ['quarz', 'Netherquarz|Nether Quartz', 'juwel', '#f2ece4'],
    ['amethyst', 'Amethystsplitter|Amethyst Shard', 'juwel', '#b88af0'], ['faden', 'Faden|String', 'faden', '#e8eaec'],
    ['leder', 'Leder|Leather', 'leder', '#a5633a'], ['feder', 'Feder|Feather', 'feder', '#f2f2f2'],
    ['knochenI', 'Knochen|Bone', 'knochen', '#ebe6d2'], ['pulver', 'Schwarzpulver|Gunpowder', 'staub', '#5a5a5e'],
    ['schleimball', 'Schleimball|Slimeball', 'ball', '#7bc864'], ['perle', 'Enderperle|Ender Pearl', 'ball', '#1f6f66'],
    ['rute', 'Lohenrute|Blaze Rod', 'stock', '#f8b02c'],
    ['magmacreme', 'Magmacreme|Magma Cream', 'ball', '#e8882c'],
    ['stern', 'Wächterstern|Warden Star', 'stern', '#8ff5ea'], ['tonball', 'Tonklumpen|Clay Ball', 'ball', '#a3a9b6'],
    ['ziegelI', 'Ziegel|Brick', 'barren', '#a8553f'], ['papier', 'Papier|Paper', 'blatt', '#f0eee4'],
    ['buch', 'Buch|Book', 'buch', '#8a3b2a'],
    ['samen', 'Weizensamen|Wheat Seeds', 'samen', '#8fb04a', { pflanzt: 'weizenJung' }],
    ['weizen', 'Weizen|Wheat', 'aehre', '#dcb84a'], ['wabe', 'Honigwabe|Honeycomb', 'wabe', '#f0a52c'],
    ['glutstaub', 'Leuchtsteinstaub|Glowstone Dust', 'staub', '#f8d078'],
    ['fleisch', 'Rohes Fleisch|Raw Meat', 'fleisch', '#e0605a', { iss: 1 }],
    ['steak', 'Steak|Steak', 'fleisch', '#8a4a2a', { iss: 4 }],
    ['fisch', 'Roher Fisch|Raw Fish', 'fisch', '#8fb0c8', { iss: 1 }],
    ['bratfisch', 'Bratfisch|Cooked Fish', 'fisch', '#c89a5a', { iss: 3 }],
    ['apfel', 'Apfel|Apple', 'apfel', '#d8302a', { iss: 2 }],
    ['goldapfel', 'Goldapfel|Golden Apple', 'apfel', '#f9d14a', { iss: 10 }],
    ['beere', 'Süßbeeren|Sweet Berries', 'beere', '#c8283c', { iss: 1, pflanzt: 'beeren' }],
    ['scheibe', 'Melonenscheibe|Melon Slice', 'scheibe', '#e04a3c', { iss: 1 }],
    ['brot', 'Brot|Bread', 'brot', '#c8903c', { iss: 3 }],
    ['suppe', 'Pilzsuppe|Mushroom Stew', 'suppe', '#b87a4a', { iss: 4 }],
    ['kuchen', 'Kürbiskuchen|Pumpkin Pie', 'kuchen', '#e09a4a', { iss: 5 }],
    ['mehl', 'Knochenmehl|Bone Meal', 'staub', '#f4f4ee', { duengt: 1 }],
    ['tinte', 'Tintenbeutel|Ink Sac', 'ball', '#23242a'],
  ])
    it(k, s, p, c, o);
  FARBE.forEach(([f, e, c, q], i) =>
    it(i ? 'farbe' + i : 'farbe', f + (q ? 'er' : '') + ' Farbstoff|' + e + ' Dye', 'staub', c)
  );

  /* Dinge der zweiten Lieferung */
  for (const [k, s, p, c, o] of [
    ['eimer', 'Eimer|Bucket', 'eimer', '#c8ccd0', { nutzt: 1 }],
    ['wassereimer', 'Wassereimer|Water Bucket', 'eimer', '#2f6fd0', { giesst: 'wasser', nutzt: 1 }],
    ['lavaeimer', 'Lavaeimer|Lava Bucket', 'eimer', '#f0701a', { giesst: 'lava', nutzt: 1 }],
    ['auge', 'Enderauge|Eye of Ender', 'auge', '#3fb88a', { nutzt: 1 }],
    ['lohenstaub', 'Lohenstaub|Blaze Powder', 'staub', '#f8b02c'],
    ['traene', 'Ghastträne|Ghast Tear', 'juwel', '#e8f4f4'],
    ['endkristall', 'Endkristall|End Crystal', 'auge', '#e878d8', { nutzt: 1 }],
    ['phantomhaut', 'Phantomhaut|Phantom Membrane', 'leder', '#c8bfa8'],
    ['karotte', 'Karotte|Carrot', 'ruebe_', '#f08a24', { iss: 2, pflanzt: 'karotteJ' }],
    ['kartoffel', 'Kartoffel|Potato', 'ruebe_', '#d8b45c', { iss: 1, pflanzt: 'kartoffelJ' }],
    ['ofenkartoffel', 'Ofenkartoffel|Baked Potato', 'ruebe_', '#c8842c', { iss: 3 }],
    ['ruebe', 'Rote Bete|Beetroot', 'ruebe_', '#a02a40', { iss: 1 }],
    ['ruebensamen', 'Rote-Bete-Samen|Beetroot Seeds', 'samen', '#c8a878', { pflanzt: 'ruebeJ' }],
    ['borschtsch', 'Borschtsch|Beetroot Soup', 'suppe', '#a02a40', { iss: 5 }],
    ['goldkarotte', 'Goldene Karotte|Golden Carrot', 'ruebe_', '#f9d14a', { iss: 6 }],
    ['chorusfrucht', 'Chorusfrucht|Chorus Fruit', 'apfel', '#8a5a94', { iss: 2, springt: 1 }],
    ['chorusG', 'Geplatzte Chorusfrucht|Popped Chorus Fruit', 'brocken', '#a87aa8'],
    ['schale', 'Shulkerschale|Shulker Shell', 'leder', '#96689a'],
    ['scherbe', 'Prismarinscherbe|Prismarine Shard', 'juwel', '#63a496'],
    ['prismak', 'Prismarinkristalle|Prismarine Crystals', 'staub', '#b8e0d0'],
    ['harz', 'Harzklumpen|Resin Clump', 'brocken', '#e8741c'],
    ['schuppe', 'Gürteltierschuppe|Armadillo Scute', 'leder', '#a8685c'],
    ['panzer', 'Schildkrötenschuppe|Turtle Scute', 'leder', '#4fae4a'],
    ['windkugel', 'Windkugel|Wind Charge', 'ball', '#a8c0e8', { nutzt: 1 }],
    ['erfahrung', 'Erfahrungsfläschchen|Bottle o’ Enchanting', 'flasche', '#a8e83c', { nutzt: 1 }],
  ])
    it(k, s, p, c, o);
  B[ID.redstone].setzt = ID.leitung;
  for (const x of B) if (x && x.giesst) x.giesst = ID[x.giesst];

  /* Was ein Block hergibt */
  const beuteVon = (k, ...d) => {
    B[ID[k]].d = d;
  };
  beuteVon('kohleerz', 'kohle');
  beuteVon('kohleerzT', 'kohle');
  beuteVon('eisenerzT', 'eisenerz');
  beuteVon('kupfererzT', 'kupfererz');
  beuteVon('golderzT', 'golderz');
  beuteVon('redstoneerz', 'redstone', 4);
  beuteVon('redstoneerzT', 'redstone', 4);
  beuteVon('lapiserz', 'lapis', 5);
  beuteVon('lapiserzT', 'lapis', 5);
  beuteVon('smaragderz', 'smaragd');
  beuteVon('smaragderzT', 'smaragd');
  beuteVon('diamanterz', 'diamant');
  beuteVon('diamanterzT', 'diamant');
  beuteVon('quarzerz', 'quarz', 2);
  beuteVon('nethergold', 'golderz');
  beuteVon('melone', 'scheibe', 4);
  beuteVon('beeren', 'beere', 3);
  beuteVon('knospe', 'amethyst', 2);
  beuteVon('leuchtstein', 'glutstaub', 3);
  beuteVon('netz', 'faden', 2);
  beuteVon('karmin', 'netherrack');
  beuteVon('wirrn', 'netherrack');
  beuteVon('weizenJung', 'samen');
  beuteVon('weizenReif', 'weizen', 2);
  beuteVon('leitung', 'redstone');
  beuteVon('chorus', 'chorusfrucht');
  beuteVon('karotteJ', 'karotte');
  beuteVon('karotteR', 'karotte', 3);
  beuteVon('kartoffelJ', 'kartoffel');
  beuteVon('kartoffelR', 'kartoffel', 3);
  beuteVon('ruebeJ', 'ruebensamen');
  beuteVon('ruebeR', 'ruebe', 2);
  beuteVon('knarzherz', 'harz', 4);
  const zuNr = k => (typeof k === 'string' ? ID[k] : k);
  for (const x of B) if (x && Array.isArray(x.d)) x.d = [zuNr(x.d[0]), x.d[1] || 1];
  /* Liste [[Nummer, Anzahl], …]. Aus Laub fallen manchmal Setzlinge, Äpfel und Stämme, aus Gras Samen. gl: Stufe von
     Glück, ganz: Behutsamkeit */
  function beute(n, gl = 0, ganz = 0) {
    let x = B[n];
    if (!x || x.fl || n === ID.fels) return [];
    if (x.stu > 0 && x.rs === 'leitung') return [[ID.redstone, 1]];
    if (x.zu) {
      n = x.zu;
      x = B[n];
    }
    const r = Math.random();
    if (n === ID.truhe) return schatz();
    if (ganz && !x.nie && !x.nur) return [[n, 1]];
    if (x.holz)
      return r < 0.07 ? [[x.keim, 1]] : r < 0.11 ? [[ID.apfel, 1]] : r < 0.16 ? [[x.holz, 1]] : r < 0.6 ? [[n, 1]] : [];
    if (n === ID.hochgras || n === ID.trockengras)
      return r < 0.45 ? [[ID.samen, 1]] : r < 0.5 ? [[ID.ruebensamen, 1]] : [[n, 1]];
    if (n === ID.weizenReif) return [[ID.weizen, 2], [ID.samen, 1 + ((r * 2) | 0)]];
    if (n === ID.ruebeR) return [[ID.ruebe, 1 + gl], [ID.ruebensamen, 1 + ((r * 2) | 0)]];
    if (n === ID.kies && r < 0.12) return [[ID.kohle, 1]];
    return x.d === undefined
      ? [[n, 1]]
      : x.d === 0
        ? []
        : Array.isArray(x.d)
          ? [[x.d[0], x.d[1] + (gl && GLUECK.has(n) ? Math.floor(Math.random() * (gl + 1) * x.d[1]) : 0)]]
          : [[x.d, 1]];
  }
  /* Was sich mit Glück vermehrt */
  const GLUECK = new Set(
    [
      'kohleerz', 'kohleerzT', 'redstoneerz', 'redstoneerzT', 'lapiserz', 'lapiserzT', 'smaragderz', 'smaragderzT',
      'diamanterz', 'diamanterzT', 'quarzerz', 'nethergold', 'melone', 'beeren', 'knospe', 'leuchtstein', 'karotteR',
      'kartoffelR',
    ].map(k => ID[k])
  );
  const LOOT = [
    'brot', 3, 'apfel', 2, 'eisen', 3, 'gold', 2, 'faden', 4, 'knochenI', 4, 'buch', 2, 'samen', 4, 'kohle', 6,
    'pulver', 3, 'lapis', 5, 'redstone', 6, 'fackel', 8, 'leder', 3, 'karotte', 3, 'kartoffel', 3, 'ruebensamen', 3,
    'erfahrung', 2, 'eimer', 1,
  ],
    LOOT2 = [
      'diamant', 2, 'smaragd', 2, 'gold', 5, 'goldapfel', 1, 'perle', 1, 'amethyst', 5, 'eisen', 6, 'kristall', 1,
      'tnt', 2, 'netheritS', 1, 'erfahrung', 4, 'goldkarotte', 2, 'auge', 1, 'kupferlaterne', 2, 'perle', 2,
    ];
  function schatz() {
    const l = [];
    for (let i = 0; i < 4; i++) {
      const T = i === 3 || Math.random() < 0.2 ? LOOT2 : LOOT,
        j = 2 * Math.floor((Math.random() * T.length) / 2),
        n = T[j] === 'netheritS' ? ID.schrott : ID[T[j]];
      l.push([n, 1 + Math.floor(Math.random() * T[j + 1])]);
    }
    return l;
  }
  return { zuNr, beute };
})();
