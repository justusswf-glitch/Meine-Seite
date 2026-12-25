'use strict';
/* „Meine Kraft“: alle Blöcke. Die Reihenfolge ist das Speicherformat, Neues kommt immer ans Ende. Ein neuer Block
   braucht hier einen Eintrag und in stoffe.js ein Bild.
   Läuft auch auf dem Server. */
MC.bloecke = (() => {
  /* ---------- Blöcke ----------
     Die Reihenfolge ist das Speicherformat: Neues immer hinten anhängen, nie etwas verschieben.
     n/e Name, h Härte in Sekunden, w Werkzeug (p Spitzhacke, a Axt, s Schaufel), s nötige Stufe, d Beute (0 nichts,
     Nummer oder [Nummer, Anzahl]), t Bild, soft kein Hindernis, halb man steht drauf und läuft vorbei, stamm Hindernis
     nur ohne Krone (kappe: Hut eines Riesenpilzes), tor hält nur Tiere und Monster auf, klar lässt Licht durch, l
     Licht, boden braucht Halt, rutsch fällt nach, nie nicht setzbar Zustände (Richtung dir, an, Stufe stu) haben eigene
     Nummern, zu nennt den Grundblock. So reisen und liegen sie wie jeder andere Block. rs: was Redstone damit macht. */
  const B = [null],
    ID = {},
    setzN = (o, s) => {
      const i = s.indexOf('|');
      o.n = s.slice(0, i);
      o.e = s.slice(i + 1);
      return o;
    };
  const b = (k, s, o) => {
    if (k && ID[k] === undefined) ID[k] = B.length;
    B.push(setzN({ h: 0.5, k: 'natur', ...o }, s));
    return B.length - 1;
  };
  const stein = { w: 'p', s: 1, h: 1.1, k: 'stein' },
    boden = { w: 's', h: 0.4 },
    pfl = { soft: 1, boden: 1, h: 0.05 },
    holz = { w: 'a', h: 0.9, k: 'holz' },
    nutz = { h: 0.8, k: 'nutz' };
  b('laubboden', 'Laubboden|Leafy Soil', { ...boden, d: 2, c: '#e0762a' });
  b('erde', 'Erde|Dirt', { ...boden, c: '#8a5a36' });
  b('stein', 'Stein|Stone', { ...stein, c: '#8f8a86' });
  b('schiefer', 'Schiefer|Slate', { ...stein, h: 1.5, c: '#575466' });
  b('stamm', 'Stamm|Log', { ...holz, stamm: 1, c: '#6b4226' });
  b('laub', 'Laub|Leaves', { h: 0.18, halb: 1, klar: 1, k: 'holz', c: '#d8621f' });
  b('bretter', 'Bretter|Planks', { ...holz, h: 0.5, c: '#c08a52' });
  b('kohleerz', 'Kohleerz|Coal Ore', { ...stein, h: 1.2, c: '#2b2a35' });
  b('eisenerz', 'Eisenerz|Iron Ore', { ...stein, h: 1.4, s: 2, c: '#e0a178' });
  b('kristall', 'Kristall|Crystal', { ...stein, h: 1.7, s: 3, l: 6, c: '#45dccb' });
  b('fackel', 'Fackel|Torch', { soft: 1, boden: 1, h: 0.05, l: 14, k: 'licht', c: '#ffd25a' });
  b('fels', 'Urgestein|Bedrock', { h: 1e9, nie: 1, c: '#222222' });

  const FARBE = [
    ['Weiß', 'White', '#e9ecec', 1], ['Hellgrau', 'Light Gray', '#9b9f9f', 1], ['Grau', 'Gray', '#565c60', 1],
    ['Schwarz', 'Black', '#23242a', 1], ['Braun', 'Brown', '#7a4b2a', 1], ['Rot', 'Red', '#b0302a', 1],
    ['Orang', 'Orange', '#e8772e', 1], ['Gelb', 'Yellow', '#f2c53d', 1],
    ['Hellgrün', 'Lime', '#7fc234', 1], ['Grün', 'Green', '#4e7a2a', 1], ['Türkis', 'Cyan', '#1f8f98', 1],
    ['Hellblau', 'Light Blue', '#4aaede', 1], ['Blau', 'Blue', '#36409f', 1], ['Lila', 'Purple', '#7a35ad', 0],
    ['Magenta', 'Magenta', '#c04ab6', 0], ['Rosa', 'Pink', '#ee94b4', 0],
  ];
  for (const [k, end, de, en, o] of [
    ['wolle', 'e', ' Wolle', ' Wool', { h: 0.35 }], ['beton', 'er', ' Beton', ' Concrete', { ...stein }],
    ['terra', 'e', ' Terrakotta', ' Terracotta', { ...stein, h: 0.9 }],
    ['glasur', 'e', ' Glasurkeramik', ' Glazed Ceramic', { ...stein, h: 0.9 }],
    ['buntglas', 'es', ' Glas', ' Stained Glass', { h: 0.25, klar: 1 }],
    ['lampe', 'e', ' Lampe', ' Lamp', { h: 0.3, l: 14, licht: 1 }],
    ['bunt', 'e', ' Backsteine', ' Bricks', { ...stein }],
    ['kerze', 'e', ' Kerze', ' Candle', { soft: 1, boden: 1, h: 0.05, l: 9 }],
  ])
    for (const [f, e, c, q] of FARBE) b(k, f + (q ? end : '') + de + '|' + e + en, { ...o, k: 'farbe', c, t: [k, c] });

  /* Hölzer: Rinde, Schnittfläche, Bretter, Laub, Wuchs. Nummer 0 ist das alte Herbstholz, von dem es Stamm, Laub und
     Bretter schon gibt. */
  const HOLZ = [
    ['Herbst', 'Autumn', '#6b4226', '#c99a62', '#c08a52', '#d8621f', 'rund'],
    ['Eichen', 'Oak', '#6b5433', '#c0a06a', '#b08d57', '#55902f', 'rund'],
    ['Birken', 'Birch', '#dfddd2', '#dccb92', '#d6c48c', '#86b04a', 'hoch'],
    ['Fichten', 'Spruce', '#47321f', '#8f6f47', '#7a5a36', '#356348', 'kegel'],
    ['Tropen', 'Jungle', '#5d4b27', '#bd9365', '#ab7b54', '#35982c', 'riese'],
    ['Akazien', 'Acacia', '#6f675d', '#c8743f', '#b8623a', '#86a033', 'schirm'],
    ['Schwarzeichen', 'Dark Oak', '#3b2a19', '#674a2b', '#4a321c', '#2f6326', 'breit'],
    ['Kirsch', 'Cherry', '#3f2833', '#e9bcb4', '#e4b3ad', '#f3a9ca', 'breit'],
    ['Mangroven', 'Mangrove', '#5b4231', '#95433f', '#7a3733', '#4f8c3c', 'wurzel'],
    ['Palmen', 'Palm', '#92724a', '#dfc186', '#d2ad6c', '#5fb03f', 'palme'],
    ['Karmesin', 'Crimson', '#5e202d', '#8f3d5a', '#6f354e', '#95161f', 'pilz'],
    ['Wirr', 'Warped', '#2b5c57', '#43968e', '#307370', '#169185', 'pilz'],
  ];
  const HART = [
    q => b('', q[0] + 'stamm|' + q[1] + ' Log', { ...holz, stamm: 1, c: q[2], t: ['stamm', q[2]] }),
    q => b('', q[0] + 'laub|' + q[1] + ' Leaves', { h: 0.18, halb: 1, klar: 1, k: 'holz', c: q[5], t: ['laub', q[5]] }),
    q => b('', q[0] + 'bretter|' + q[1] + ' Planks', { ...holz, h: 0.5, c: q[4], t: ['bretter', q[4]] }),
    q =>
      b('', 'Geschälter ' + q[0] + 'stamm|Stripped ' + q[1] + ' Log', {
        ...holz, h: 0.7, c: q[3], t: ['schael', q[3], q[2]],
      }),
    q => b('', q[0] + 'parkett|' + q[1] + ' Parquet', { ...holz, h: 0.5, c: q[4], t: ['parkett', q[4]] }),
    q => b('', q[0] + 'fachwerk|' + q[1] + ' Timber Frame', { ...holz, h: 0.6, c: q[2], t: ['fachwerk', q[4]] }),
    q => b('', q[0] + 'zaun|' + q[1] + ' Fence', { ...holz, h: 0.4, tor: 1, klar: 1, c: q[4], t: ['zaun', q[4]] }),
    q => b('', q[0] + 'setzling|' + q[1] + ' Sapling', { ...pfl, k: 'holz', c: q[5], t: ['setzling', q[5], q[2]] }),
  ];
  const HZ = HART.map((f, k) => HOLZ.map((q, i) => (i || k > 2 ? f(q) : 5 + k))),
    [STAMM, LAUB, BRETT, SCHAEL, PARKETT, FACH, ZAUN, KEIM] = HZ;

  /* Gesteine, jedes in sechs Arten */
  const FELS = [
    ['Granit', 'Granite', '#a0705c'], ['Diorit', 'Diorite', '#cfcfd2'], ['Andesit', 'Andesite', '#8a8d8c'],
    ['Tuff', 'Tuff', '#6c6e64'], ['Marmor', 'Marble', '#ece7e2'], ['Kalkstein', 'Limestone', '#cdbf9b'],
    ['Basalt', 'Basalt', '#4d4e55'], ['Schwarzstein', 'Blackstone', '#2c272f'],
    ['Sandstein', 'Sandstone', '#dccb94'], ['Rotsandstein', 'Red Sandstone', '#b9622c'],
    ['Netherrack', 'Netherrack', '#6e2f2f'], ['Endstein', 'End Stone', '#dde0a0'],
    ['Prismarin', 'Prismarine', '#63a496'], ['Quarz', 'Quartz', '#ede6de'],
  ];
  const felsart = ([n, e, c]) => {
    for (const [k, de, en, p] of [
      ['', '', '', 'roh'], ['p', 'Polierter ', 'Polished ', 'poliert'], ['z', 'ziegel', ' Bricks', 'ziegel'],
      ['f', 'fliesen', ' Tiles', 'fliesen'], ['s', 'säule', ' Pillar', 'saeule'],
      ['g', 'Gemeißelter ', 'Chiseled ', 'relief'],
    ])
      b(
        n.toLowerCase() + (k && '_' + k),
        (de.endsWith(' ') ? de + n : n + de) + '|' + (en.endsWith(' ') ? en + e : e + en),
        { ...stein, h: n === 'Netherrack' || /sand/i.test(n) ? 0.7 : 1.2, c, t: [p, c] }
      );
  };
  FELS.forEach(felsart);
  for (const [k, s, c, p] of [
    ['bruch', 'Bruchstein|Cobblestone', '#85807c', 'bruch'],
    ['moosbruch', 'Bemooster Bruchstein|Mossy Cobblestone', '#85807c', 'bruch+moos'],
    ['steinz', 'Steinziegel|Stone Bricks', '#8f8a86', 'ziegel'],
    ['moosz', 'Bemooste Steinziegel|Mossy Stone Bricks', '#8f8a86', 'ziegel+moos'],
    ['rissz', 'Rissige Steinziegel|Cracked Stone Bricks', '#8f8a86', 'ziegel+riss'],
    ['steing', 'Gemeißelter Stein|Chiseled Stone', '#8f8a86', 'relief'],
    ['steinp', 'Polierter Stein|Polished Stone', '#9a9591', 'poliert'],
    ['steins', 'Steinsäule|Stone Pillar', '#8f8a86', 'saeule'],
    ['steinf', 'Steinfliesen|Stone Tiles', '#8f8a86', 'fliesen'],
    ['schieferb', 'Bruchschiefer|Cobbled Slate', '#575466', 'bruch'],
    ['schieferp', 'Polierter Schiefer|Polished Slate', '#575466', 'poliert'],
    ['schieferz', 'Schieferziegel|Slate Bricks', '#575466', 'ziegel'],
    ['schieferr', 'Rissige Schieferziegel|Cracked Slate Bricks', '#575466', 'ziegel+riss'],
    ['schieferf', 'Schieferfliesen|Slate Tiles', '#4c495a', 'fliesen'],
    ['schiefers', 'Schiefersäule|Slate Pillar', '#575466', 'saeule'],
    ['schieferg', 'Gemeißelter Schiefer|Chiseled Slate', '#575466', 'relief'],
  ])
    b(k, s, { ...stein, c, t: [p, c] });

  /* Erze in Stein und Schiefer, Beute siehe unten */
  const ERZE = [
    ['kohle', 'Kohle', 'Coal', '#2b2a35', 1], ['eisen', 'Eisen', 'Iron', '#d8966a', 2],
    ['kupfer', 'Kupfer', 'Copper', '#d2734a', 2], ['gold', 'Gold', 'Gold', '#f4c93c', 3],
    ['redstone', 'Redstone', 'Redstone', '#d8231f', 3], ['lapis', 'Lapislazuli', 'Lapis Lazuli', '#2c50c0', 2],
    ['smaragd', 'Smaragd', 'Emerald', '#25c35c', 3], ['diamant', 'Diamant', 'Diamond', '#62e6e0', 3],
  ];
  for (const [k, n, e, c, s] of ERZE) {
    if (s > 1 && k !== 'eisen')
      b(k + 'erz', n + 'erz|' + e + ' Ore', {
        ...stein, h: 1.5, s, c, t: ['erz', 'stein', c], l: k === 'redstone' ? 3 : 0,
      });
    b(k + 'erzT', 'Schiefer-' + n + 'erz|Slate ' + e + ' Ore', {
      ...stein, h: 1.8, s, c, t: ['erz', 'schiefer', c], l: k === 'redstone' ? 3 : 0,
    });
  }
  b('quarzerz', 'Netherquarzerz|Nether Quartz Ore', {
    ...stein, h: 1, s: 2, c: '#ede6de', t: ['erz', 'netherrack', '#f2ece4'],
  });
  b('nethergold', 'Nethergolderz|Nether Gold Ore', {
    ...stein, h: 1, s: 2, c: '#f4c93c', t: ['erz', 'netherrack', '#f4c93c'],
  });
  b('schrott', 'Antiker Schrott|Ancient Debris', { ...stein, h: 4, s: 4, c: '#6b4a3f', t: ['schrott', '#6b4a3f'] });
  for (const [k, s, c, p] of [
    ['kohleb', 'Kohleblock|Block of Coal', '#24232c', 'metall'],
    ['eisenb', 'Eisenblock|Block of Iron', '#d9d9d9', 'metall'],
    ['kupferb', 'Kupferblock|Block of Copper', '#c86c48', 'metall'],
    ['goldb', 'Goldblock|Block of Gold', '#f7cf45', 'metall'],
    ['redstoneb', 'Redstoneblock|Block of Redstone', '#b51a12', 'metall'],
    ['lapisb', 'Lapislazuliblock|Block of Lapis Lazuli', '#2747a8', 'metall'],
    ['smaragdb', 'Smaragdblock|Block of Emerald', '#2fca62', 'juwel'],
    ['diamantb', 'Diamantblock|Block of Diamond', '#6de8e2', 'juwel'],
    ['netheritb', 'Netheritblock|Block of Netherite', '#443c40', 'metall'],
    ['amethystb', 'Amethystblock|Block of Amethyst', '#8f62c8', 'kristallin'],
    ['kristallb', 'Kristallblock|Crystal Block', '#45dccb', 'kristallin'],
    ['rohkupfer', 'Angelaufenes Kupfer|Exposed Copper', '#a67a5f', 'metall'],
    ['gruenkupfer', 'Verwittertes Kupfer|Weathered Copper', '#6a9670', 'metall'],
    ['altkupfer', 'Oxidiertes Kupfer|Oxidized Copper', '#4fa68a', 'metall'],
    ['kupferf', 'Kupferfliesen|Copper Tiles', '#c86c48', 'fliesen'],
    ['altkupferf', 'Oxidierte Kupferfliesen|Oxidized Copper Tiles', '#4fa68a', 'fliesen'],
    ['goldz', 'Goldziegel|Gold Bricks', '#f0c23c', 'ziegel'],
    ['eisenf', 'Eisenplatten|Iron Plates', '#bfc3c6', 'platten'],
  ])
    b(k, s, { ...stein, h: 1.6, s: 2, c, t: [p, c], l: p === 'kristallin' ? 5 : 0, k: 'schatz' });

  /* Böden */
  for (const [k, s, c, p, o] of [
    ['gras', 'Grasblock|Grass Block', '#6cae3e', 'gras'],
    ['schneegras', 'Verschneiter Grasblock|Snowy Grass Block', '#eef6fa', 'gras'],
    ['podsol', 'Podsol|Podzol', '#7a5327', 'gras'], ['myzel', 'Myzel|Mycelium', '#8a7a86', 'gras'],
    ['savannengras', 'Savannengras|Savanna Grass Block', '#b3a94a', 'gras'],
    ['dschungelgras', 'Dschungelgras|Jungle Grass Block', '#3fa52c', 'gras'],
    ['grob', 'Grobe Erde|Coarse Dirt', '#75502f', 'erde'], ['wurzelerde', 'Wurzelerde|Rooted Dirt', '#82583a', 'erde'],
    ['schlamm', 'Schlamm|Mud', '#4a4248', 'erde'], ['ton', 'Tonblock|Clay', '#9ea4b0', 'glatt'],
    ['sand', 'Sand|Sand', '#e0cf9a', 'sand', { rutsch: 1 }],
    ['rotsand', 'Roter Sand|Red Sand', '#bd6a2f', 'sand', { rutsch: 1 }],
    ['kies', 'Kies|Gravel', '#857f7c', 'kies', { rutsch: 1 }],
    ['schnee', 'Schneeblock|Snow Block', '#f2f8fb', 'glatt'], ['moos', 'Moosblock|Moss Block', '#5f7a2e', 'moos'],
    ['seelensand', 'Seelensand|Soul Sand', '#52402f', 'seele'],
    ['seelenerde', 'Seelenerde|Soul Soil', '#4b3a2c', 'erde'],
    ['karmin', 'Karmesin-Nezel|Crimson Nylium', '#a01f28', 'nezel'],
    ['wirrn', 'Wirr-Nezel|Warped Nylium', '#1f8f82', 'nezel'], ['sculk', 'Sculk|Sculk', '#0d2a33', 'sculk', { l: 2 }],
    ['weg', 'Trampelpfad|Dirt Path', '#9a7a45', 'gras'],
  ])
    b(k, s, { ...boden, c, t: [p, c], ...o });
  B[ID.gras].d =
    B[ID.schneegras].d =
    B[ID.podsol].d =
    B[ID.myzel].d =
    B[ID.savannengras].d =
    B[ID.dschungelgras].d =
    B[ID.weg].d =
      2;
  for (const [k, s, c, o] of [
    ['eis', 'Eis|Ice', '#9cc4f5', { klar: 1, h: 0.4 }], ['packeis', 'Packeis|Packed Ice', '#8ab2ea', {}],
    ['blaueis', 'Blaueis|Blue Ice', '#6d9ff0', {}],
  ])
    b(k, s, { w: 'p', h: 0.7, c, t: ['eis', c], ...o });
  b('magma', 'Magmablock|Magma Block', { ...stein, h: 0.7, l: 6, c: '#c84a12', t: ['magma'] });
  b('wasser', 'Wasser|Water', { h: 1e9, soft: 1, klar: 1, fl: 1, nie: 1, c: '#2f6fd0', t: ['wasser'] });
  b('lava', 'Lava|Lava', { h: 1e9, soft: 1, klar: 1, fl: 1, nie: 1, l: 15, c: '#f0701a', t: ['lava'] });
  b('knochen', 'Knochenblock|Bone Block', { ...stein, c: '#e2dcc3', t: ['saeule', '#e2dcc3'] });
  b('terrakotta', 'Terrakotta|Terracotta', { ...stein, h: 0.9, c: '#985e43', t: ['terra', '#985e43'] });

  /* Pflanzen: Bild kreuz mit Blüte, Stiel und Form */
  for (const [k, s, c, f] of [
    ['mohn', 'Mohn|Poppy', '#d8322a', 'bluete'], ['loewenzahn', 'Löwenzahn|Dandelion', '#f6d02f', 'bluete'],
    ['kornblume', 'Kornblume|Cornflower', '#4a6fe0', 'bluete'],
    ['orchidee', 'Blaue Orchidee|Blue Orchid', '#3fb8e8', 'glocke'],
    ['zierlauch', 'Zierlauch|Allium', '#b878e0', 'kugel'], ['margerite', 'Margerite|Oxeye Daisy', '#f4f4ee', 'stern'],
    ['tulpeRot', 'Rote Tulpe|Red Tulip', '#d43a2c', 'tulpe'],
    ['tulpeOrange', 'Orange Tulpe|Orange Tulip', '#ee7f2a', 'tulpe'],
    ['tulpeWeiss', 'Weiße Tulpe|White Tulip', '#eef0ea', 'tulpe'],
    ['tulpeRosa', 'Rosa Tulpe|Pink Tulip', '#f09ac0', 'tulpe'],
    ['maigloeckchen', 'Maiglöckchen|Lily of the Valley', '#fbfbf6', 'glocke'],
    ['schattenrose', 'Schattenrose|Shadow Rose', '#2a2430', 'bluete'],
    ['sonnenblume', 'Sonnenblume|Sunflower', '#f8c52c', 'gross'], ['flieder', 'Flieder|Lilac', '#cf9adf', 'rispe'],
    ['rosenstrauch', 'Rosenstrauch|Rose Bush', '#cf2a2a', 'strauch'],
    ['pfingstrose', 'Pfingstrose|Peony', '#eeb4dc', 'strauch'],
    ['lavendel', 'Lavendel|Lavender', '#8a6fd8', 'rispe'], ['enzian', 'Enzian|Gentian', '#2f45c8', 'glocke'],
    ['hochgras', 'Hohes Gras|Tall Grass', '#6cae3e', 'gras'],
    ['trockengras', 'Trockenes Gras|Dry Grass', '#b8a850', 'gras'], ['farn', 'Farn|Fern', '#4e8a3a', 'farn'],
    ['busch', 'Toter Busch|Dead Bush', '#8a6236', 'ast'],
    ['pilzBraun', 'Brauner Pilz|Brown Mushroom', '#9a7654', 'pilz'],
    ['pilzRot', 'Roter Pilz|Red Mushroom', '#d3302a', 'pilz'],
    ['pilzKarmin', 'Karmesinpilz|Crimson Fungus', '#c02030', 'pilz'],
    ['pilzWirr', 'Wirrpilz|Warped Fungus', '#1fb0a0', 'pilz'], ['rohr', 'Zuckerrohr|Sugar Cane', '#8fc25a', 'rohr'],
    ['beeren', 'Beerenbusch|Berry Bush', '#c8283c', 'strauch'],
    ['weizenJung', 'Junger Weizen|Young Wheat', '#7fb03f', 'halm'],
    ['weizenReif', 'Reifer Weizen|Ripe Wheat', '#dcb84a', 'halm'],
    ['flechte', 'Leuchtflechte|Glow Lichen', '#7fd0b8', 'flechte'],
    ['stalagmit', 'Spitzer Tropfstein|Pointed Dripstone', '#9a7a68', 'zapfen'],
    ['eiszapfen', 'Eiszapfen|Icicle', '#b8dcf8', 'zapfen'],
    ['knospe', 'Amethystknospe|Amethyst Bud', '#b88af0', 'knospe'],
    ['leuchtbeere', 'Leuchtbeeren|Glow Berries', '#f8b03c', 'ranke'],
    ['wurzel', 'Karmesinwurzeln|Crimson Roots', '#b02a3a', 'gras'],
    ['wirrwurzel', 'Wirrwurzeln|Warped Roots', '#1fa595', 'gras'], ['seegras', 'Seegras|Seagrass', '#3f9a4a', 'gras'],
    ['tang', 'Seetang|Kelp', '#4f7f2c', 'rohr'], ['seerose', 'Seerose|Lily Pad', '#3f8f3a', 'flach'],
  ])
    b(k, s, { ...pfl, c, t: ['pflanze', c, f], k: 'pflanze' });
  // nass: steht im Wasser und hinterlässt welches
  for (const [k, l] of [['flechte', 7], ['knospe', 5], ['leuchtbeere', 11]]) B[ID[k]].l = l;
  for (const k of ['flechte', 'leuchtbeere', 'eiszapfen']) B[ID[k]].boden = 0;
  B[ID.seegras].nass = B[ID.tang].nass = 1;
  for (const [k, s, c, f, o] of [
    ['kaktus', 'Kaktus|Cactus', '#4f8a30', 'kaktus', { h: 0.4, stich: 1 }],
    ['kuerbis', 'Kürbis|Pumpkin', '#de7f1e', 'kuerbis'],
    ['laternenk', 'Kürbislaterne|Jack o’Lantern', '#de7f1e', 'kuerbis+licht', { l: 15 }],
    ['melone', 'Melone|Melon', '#6f9f2c', 'melone'], ['heu', 'Heuballen|Hay Bale', '#d4b040', 'heu'],
    ['pilzb', 'Brauner Pilzblock|Brown Mushroom Block', '#94704f', 'pilzhut', { kappe: 1 }],
    ['pilzr', 'Roter Pilzblock|Red Mushroom Block', '#c62d28', 'pilzhut', { kappe: 1 }],
    ['pilzs', 'Pilzstiel|Mushroom Stem', '#d8d2c4', 'stiel', { stamm: 1 }],
    ['leuchtpilz', 'Leuchtpilz|Shroomlight', '#f09a48', 'schwammig', { l: 15 }],
    ['schwamm', 'Schwamm|Sponge', '#d0cc50', 'schwammig'],
    ['koralle1', 'Hirnkoralle|Brain Coral Block', '#d85fa8', 'koralle'],
    ['koralle2', 'Blasenkoralle|Bubble Coral Block', '#a02aa0', 'koralle'],
    ['koralle3', 'Feuerkoralle|Fire Coral Block', '#b82a34', 'koralle'],
    ['koralle4', 'Geweihkoralle|Horn Coral Block', '#d8c23c', 'koralle'],
    ['koralle5', 'Orgelkoralle|Tube Coral Block', '#3458d0', 'koralle'],
  ])
    b(k, s, { w: 'a', h: 0.5, c, t: [f, c], k: 'pflanze', ...o });
  for (const [i, s, c] of [
    [1, 'Hirnkorallenfächer|Brain Coral Fan', '#e070b8'], [2, 'Blasenkorallenfächer|Bubble Coral Fan', '#b03cb0'],
    [3, 'Feuerkorallenfächer|Fire Coral Fan', '#cc3a42'], [4, 'Geweihkorallenfächer|Horn Coral Fan', '#e8d24c'],
    [5, 'Orgelkorallenfächer|Tube Coral Fan', '#4a70e0'],
  ])
    b('faecher' + i, s, { ...pfl, c, t: ['pflanze', c, 'faecher'], k: 'pflanze', nass: 1 });

  /* Nützliches und Schmuck */
  for (const [k, s, o] of [
    ['werkbank', 'Werkbank|Crafting Table', { w: 'a', c: '#a9753f', st: 1 }],
    ['ofen', 'Ofen|Furnace', { ...stein, c: '#6f6b69', l: 6, st: 1 }],
    ['amboss', 'Amboss|Anvil', { ...stein, h: 1.6, c: '#45464c', klar: 1, st: 1 }],
    ['bett', 'Bett|Bed', { soft: 1, klar: 1, c: '#b0302a' }],
    ['truhe', 'Schatztruhe|Treasure Chest', { w: 'a', c: '#a06a2c', nie: 1 }],
    ['regal', 'Bücherregal|Bookshelf', { w: 'a', c: '#a9753f' }],
    ['leiter', 'Leiter|Ladder', { w: 'a', soft: 1, klar: 1, h: 0.2, c: '#a9753f' }],
    ['tnt', 'TNT|TNT', { h: 0.1, c: '#d23a2a' }], ['tuer', 'Holztür|Wooden Door', { w: 'a', tor: 1, c: '#a9753f' }],
    ['eisentuer', 'Eisentür|Iron Door', { w: 'p', s: 1, tor: 1, c: '#cfd3d6' }],
    ['fass', 'Fass|Barrel', { w: 'a', c: '#8a6236' }],
    ['topf', 'Blumentopf|Flower Pot', { soft: 1, boden: 1, h: 0.1, c: '#a5583a' }],
    ['schleimb', 'Schleimblock|Slime Block', { h: 0.2, klar: 1, feder: 1, c: '#7bc864' }],
    ['honig', 'Honigblock|Honey Block', { h: 0.2, klar: 1, c: '#f0a52c' }],
    ['netz', 'Spinnennetz|Cobweb', { soft: 1, klar: 1, h: 0.6, zaeh: 1, c: '#e6e8ea' }],
    ['gitter', 'Eisengitter|Iron Bars', { w: 'p', s: 1, tor: 1, klar: 1, c: '#8f9396' }],
    ['kette', 'Kette|Chain', { soft: 1, klar: 1, h: 0.3, c: '#4a4f5c' }],
    ['altar', 'Wächteraltar|Warden Altar', { ...stein, h: 1.6, l: 8, c: '#22c0c8' }],
    ['leuchtfeuer', 'Leuchtfeuer|Beacon', { h: 1, l: 15, klar: 1, c: '#8ff5ea' }],
    ['strohdach', 'Strohdach|Thatched Roof', { w: 'a', c: '#c9a23e' }],
    ['ziegeldach', 'Ziegeldach|Clay Roof', { ...stein, c: '#a8482c' }],
    ['schieferdach', 'Schieferdach|Slate Roof', { ...stein, c: '#474457' }],
    ['holzdach', 'Schindeldach|Shingle Roof', { w: 'a', c: '#7d5632' }],
  ])
    b(k, s, { ...nutz, t: [k], ...o, k: 'nutz' });
  for (const [k, s, c, l, o] of [
    ['laterne', 'Laterne|Lantern', '#ffb84a', 15, { soft: 1 }],
    ['seelenlaterne', 'Seelenlaterne|Soul Lantern', '#5fe6ea', 11, { soft: 1 }],
    ['seelenfackel', 'Seelenfackel|Soul Torch', '#5fe6ea', 11, { soft: 1, boden: 1 }],
    ['feuer', 'Lagerfeuer|Campfire', '#ff9a2a', 15, { soft: 1, boden: 1, heiss: 1 }],
    ['leuchtstein', 'Leuchtstein|Glowstone', '#f8d078', 15, {}],
    ['seelampe', 'Seelaterne|Sea Lantern', '#cfe8e0', 15, {}],
    ['froschA', 'Ockerfroschlicht|Ochre Froglight', '#f8e6a0', 15, {}],
    ['froschG', 'Grünes Froschlicht|Verdant Froglight', '#d2f0cc', 15, {}],
    ['froschP', 'Perlfroschlicht|Pearlescent Froglight', '#f0d8ee', 15, {}],
    ['endstab', 'Endstab|End Rod', '#f6f0e4', 14, { soft: 1 }],
    ['redlampe', 'Redstonelampe|Redstone Lamp', '#e8a05c', 15, {}],
  ])
    b(k, s, {
      h: 0.3, c, l, klar: o.soft, t: [{ froschA: 'frosch', froschG: 'frosch', froschP: 'frosch' }[k] || k, c],
      k: 'licht', ...o,
    });
  for (const [k, s, c, p, o] of [
    ['glas', 'Glas|Glass', '#dff2f6', 'glas', { klar: 1, h: 0.25, k: 'stein' }],
    ['dunkelglas', 'Getöntes Glas|Tinted Glass', '#2c2436', 'glas', { h: 0.25, k: 'stein' }],
    ['backstein', 'Backsteine|Bricks', '#9a4f3c', 'ziegel'],
    ['schlammz', 'Schlammziegel|Mud Bricks', '#8c6b50', 'ziegel'],
    ['netherz', 'Netherziegel|Nether Bricks', '#33191e', 'ziegel'],
    ['rotnetherz', 'Rote Netherziegel|Red Nether Bricks', '#5a1015', 'ziegel'],
    ['obsidian', 'Obsidian|Obsidian', '#1c1230', 'obsidian', { h: 4, s: 4 }],
    ['weinobsidian', 'Weinender Obsidian|Crying Obsidian', '#2a1050', 'obsidian+wein', { h: 4, s: 4, l: 10 }],
    ['purpur', 'Purpurblock|Purpur Block', '#a87aa8', 'fliesen'],
    ['purpurs', 'Purpursäule|Purpur Pillar', '#ac80ac', 'saeule'],
    ['endz', 'Endziegel|End Bricks', '#dfe2a8', 'ziegel'], ['mosaik', 'Mosaik|Mosaic', '#2f8f98', 'mosaik'],
    ['schachbrett', 'Schachbrettboden|Checkered Floor', '#ece7e2', 'schach'],
    ['papierwand', 'Papierwand|Paper Wall', '#efe6d0', 'papier', { w: 'a', s: 0, klar: 1, h: 0.3 }],
    ['bambus', 'Bambusblock|Bamboo Block', '#c2b44c', 'bambus', { w: 'a', s: 0 }],
    ['kork', 'Kork|Cork', '#b98a5a', 'schwammig', { w: 'a', s: 0 }],
  ])
    b(k, s, { ...stein, c, t: [p, c], ...o });
  /* ---------- Zweite Lieferung: Blasseiche, Redstone, das Ende und mehr ---------- */
  HOLZ.push(['Blasseichen', 'Pale Oak', '#857d79', '#ddd5d2', '#e3dad8', '#8b9087', 'breit']);
  HART.forEach((f, k) => HZ[k].push(f(HOLZ[12])));
  LAUB.forEach((l, i) => {
    B[l].holz = STAMM[i];
    B[l].keim = KEIM[i];
  });
  for (const q of [['Kalzit', 'Calcite', '#dfe0dc'], ['Tropfstein', 'Dripstone', '#86695c']]) {
    FELS.push(q);
    felsart(q);
  }
  for (const [k, end, de, en, o] of [
    ['bpulver', 'es', ' Betonpulver', ' Concrete Powder', { w: 's', h: 0.4, rutsch: 1, rs: 'haertet' }],
    ['teppich', 'er', ' Teppich', ' Carpet', { soft: 1, boden: 1, h: 0.1 }],
  ])
    for (const [f, e, c, q] of FARBE) b(k, f + (q ? end : '') + de + '|' + e + en, { ...o, k: 'farbe', c, t: [k, c] });
  /* Zustand eines Blocks: eigene Nummer, sonst wie der Grundblock. Aus an und aus wird ein Paar, um nennt das
     Gegenstück. */
  const zst = (k, grund, o) => {
      const G = ID[grund];
      ID[k] = B.length;
      B.push({ ...B[G], nie: 1, zu: G, ...o });
      return B.length - 1;
    },
    paar = (k, o) => {
      const n = zst(k + '1', k, { an: 1, ...o });
      B[ID[k]].um = n;
      B[n].um = ID[k];
      return n;
    };
  // Richtungen: 0 rechts, 1 unten, 2 links, 3 oben
  const DX = [1, 0, -1, 0],
    DY = [0, 1, 0, -1],
    rot = { soft: 1, klar: 1, h: 0.05, k: 'redstone' },
    gerat = { ...stein, k: 'redstone' };
  b('leitung', 'Redstoneleitung|Redstone Wire', {
    ...rot, boden: 1, rs: 'leitung', nie: 1, legt: 1, stu: 0, c: '#a01410', t: ['leitung'],
  });
  const LEIT = [ID.leitung];
  for (let i = 1; i < 16; i++) LEIT.push(zst('leitung' + i, 'leitung', { stu: i, l: i > 9 ? 2 : 0, legt: 0, zu: 0 }));
  b('redfackel', 'Redstonefackel|Redstone Torch', {
    ...rot, halt: 1, rs: 'fackel', an: 1, l: 7, c: '#e0301c', t: ['redfackel'],
  });
  B[zst('redfackel0', 'redfackel', { an: 0, l: 0 })].um = ID.redfackel;
  B[ID.redfackel].um = ID.redfackel0;
  b('hebel', 'Hebel|Lever', { ...rot, halt: 1, rs: 'hebel', c: '#8a6236', t: ['hebel'] });
  paar('hebel');
  b('knopfS', 'Steinknopf|Stone Button', {
    ...rot, halt: 1, rs: 'knopf', zeit: 1, c: '#8f8a86', t: ['knopf', '#8f8a86'],
  });
  paar('knopfS');
  b('knopfH', 'Holzknopf|Wooden Button', {
    ...rot, halt: 1, rs: 'knopf', zeit: 1.5, c: '#b08d57', t: ['knopf', '#b08d57'],
  });
  paar('knopfH');
  for (const [k, s, c] of [
    ['platteS', 'Steindruckplatte|Stone Pressure Plate', '#8f8a86'],
    ['platteH', 'Holzdruckplatte|Wooden Pressure Plate', '#b08d57'],
    ['platteG', 'Golddruckplatte|Golden Pressure Plate', '#f2cc44'],
  ]) {
    b(k, s, { ...rot, boden: 1, rs: 'platte', c, t: ['platte', c] });
    paar(k);
  }
  const VERST = [0, 2].map(d =>
    [1, 2, 3, 4].map(q =>
      [0, 1].map(a =>
        !d && q === 1 && !a
          ? b('verst', 'Verstärker|Redstone Repeater', {
              ...rot, boden: 1, rs: 'verst', dir: 0, stu: 1, an: 0, c: '#a8a8a6', t: ['verst'],
            })
          : zst('verst' + d + q + a, 'verst', { dir: d, stu: q, an: a, l: a ? 2 : 0, legt: q === 1 && !a ? 1 : 0 })
      )
    )
  );
  const VIER = [0, 1, 2, 3],
    BEOB = VIER.map(d =>
      [0, 1].map(a =>
        !d && !a
          ? b('beob', 'Beobachter|Observer', { ...gerat, rs: 'beob', dir: 0, an: 0, c: '#5e5e60', t: ['beob'] })
          : zst('beob' + d + a, 'beob', { dir: d, an: a, legt: a ? 0 : 1 })
      )
    );
  const KOLB = [['kolben', 'Kolben|Piston'], ['klebkolben', 'Klebriger Kolben|Sticky Piston']].map(([k, s], kl) =>
    VIER.map(d =>
      [0, 1].map(a =>
        !d && !a
          ? b(k, s, {
              ...gerat, rs: 'kolben', kleb: kl, dir: 0, an: 0, c: kl ? '#7bae58' : '#a98a5a', t: ['kolben', kl],
            })
          : zst(k + d + a, k, { dir: d, an: a, legt: a ? 0 : 1 })
      )
    )
  );
  const KOPF = [0, 1].map(kl =>
    VIER.map(d =>
      b('', 'Kolbenkopf|Piston Head', {
        ...gerat, rs: 'kopf', kleb: kl, dir: d, nie: 1, klar: 1, d: 0, c: '#a98a5a', t: ['kopf', kl],
      })
    )
  );
  const SPEND = VIER.map(d =>
    d
      ? zst('spender' + d, 'spender', { dir: d, legt: 1 })
      : b('spender', 'Spender|Dispenser', { ...gerat, rs: 'spender', dir: 0, c: '#7a7674', t: ['spender'] })
  );
  b('noten', 'Notenblock|Note Block', {
    w: 'a', h: 0.8, k: 'redstone', rs: 'noten', stu: 0, c: '#7a4b34', t: ['noten'],
  });
  const NOTEN = [ID.noten];
  for (let i = 1; i < 25; i++) NOTEN.push(zst('noten' + i, 'noten', { stu: i }));
  b('platten', 'Plattenspieler|Jukebox', {
    w: 'a', h: 0.9, k: 'redstone', rs: 'platten', c: '#7a4b34', t: ['platten_'],
  });
  b('sensor', 'Tageslichtsensor|Daylight Detector', {
    w: 'a', h: 0.3, klar: 1, k: 'redstone', rs: 'sensor', c: '#d8cba8', t: ['sensor'],
  });
  paar('sensor');
  b('glocke', 'Glocke|Bell', {
    w: 'p', h: 1, klar: 1, soft: 1, k: 'redstone', rs: 'glocke', c: '#f2c53d', t: ['glocke'],
  });
  b('birne', 'Kupferbirne|Copper Bulb', { ...gerat, rs: 'birne', c: '#a05a3c', t: ['birne'] });
  paar('birne', { l: 15 });
  b('sculksensor', 'Sculk-Sensor|Sculk Sensor', {
    w: 's', h: 0.6, klar: 1, k: 'redstone', rs: 'sculk', l: 1, c: '#0f4a56', t: ['sculksensor'],
  });
  paar('sculksensor', { l: 6 });
  /* Alte Bauten haben die Lampe noch leuchtend, und das bleibt sie, bis Redstone daneben etwas ändert. Neu gesetzt ist
     sie erst einmal aus. */
  {
    const alt = ID.redlampe;
    b('redlampeN', 'Redstonelampe|Redstone Lamp', {
      h: 0.3, k: 'redstone', rs: 'lampe', c: '#6a4a34', t: ['redlampe0'],
    });
    ID.redlampe = ID.redlampeN;
    Object.assign(B[alt], { nie: 1, zu: ID.redlampe, um: ID.redlampe, rs: 'lampe', an: 1 });
    B[ID.redlampe].um = alt;
  }
  b('falltuer', 'Holzfalltür|Wooden Trapdoor', {
    w: 'a', h: 0.5, klar: 1, k: 'redstone', rs: 'tuer', hand: 1, c: '#8a6236', t: ['falltuer', '#8a6236'],
  });
  paar('falltuer', { soft: 1, trocken: 1 });
  b('eisenfall', 'Eisenfalltür|Iron Trapdoor', {
    w: 'p', s: 1, h: 0.9, klar: 1, k: 'redstone', rs: 'tuer', c: '#cfd3d6', t: ['falltuer', '#cfd3d6'],
  });
  paar('eisenfall', { soft: 1, trocken: 1 });
  b('zauntor', 'Zauntor|Fence Gate', {
    w: 'a', h: 0.5, klar: 1, tor: 1, k: 'redstone', rs: 'tuer', hand: 1, c: '#b08d57', t: ['zauntor', '#b08d57'],
  });
  paar('zauntor', { soft: 1, trocken: 1 });
  // eine Eisentür geht wie im Original nur mit Redstone auf
  Object.assign(B[ID.tuer], { rs: 'tuer', hand: 1, k: 'redstone' });
  paar('tuer', { soft: 1, trocken: 1, klar: 1 });
  Object.assign(B[ID.eisentuer], { rs: 'tuer', tor: 0, klar: 1, k: 'redstone' });
  paar('eisentuer', { soft: 1, trocken: 1 });
  B[ID.redstoneb].rs = 'block';
  B[ID.tnt].rs = 'tnt';
  B[ID.tnt].k = 'redstone';
  /* Werkstätten und Hof */
  for (const [k, s, o] of [
    ['zaubertisch', 'Zaubertisch|Enchanting Table', { ...stein, h: 2.5, l: 5, klar: 1, st: 1, c: '#a8241c' }],
    ['schleifstein', 'Schleifstein|Grindstone', { ...stein, klar: 1, st: 1, c: '#8f8a86' }],
    ['spawner', 'Monsterspawner|Monster Spawner', { ...stein, h: 3, klar: 1, d: 0, nur: 1, l: 2, c: '#24384a' }],
    ['kompost', 'Komposter|Composter', { w: 'a', klar: 1, st: 1, c: '#7a5330' }],
    ['webstuhl', 'Webstuhl|Loom', { w: 'a', c: '#c9b28a' }],
    ['steinsaege', 'Steinsäge|Stonecutter', { ...stein, klar: 1, c: '#8a8683' }],
    ['raeucherofen', 'Räucherofen|Smoker', { ...stein, st: ID.ofen, l: 6, c: '#5a5148' }],
    ['schmelzofen', 'Schmelzofen|Blast Furnace', { ...stein, st: ID.ofen, l: 6, c: '#5c5a5e' }],
    ['kartentisch', 'Kartentisch|Cartography Table', { w: 'a', c: '#5e4028' }],
    ['schmiedetisch', 'Schmiedetisch|Smithing Table', { w: 'a', c: '#3a3a48' }],
    ['lesepult', 'Lesepult|Lectern', { w: 'a', klar: 1, soft: 1, c: '#b08d57' }],
    ['kessel', 'Kessel|Cauldron', { w: 'p', klar: 1, c: '#3e3e42' }],
    ['bienenstock', 'Bienenstock|Beehive', { w: 'a', c: '#b8904e' }],
    ['bienennest', 'Bienennest|Bee Nest', { w: 'a', c: '#d8a23c' }],
    ['wabenblock', 'Wabenblock|Honeycomb Block', { h: 0.6, c: '#e8942a' }],
    ['ruestung', 'Rüstungsständer|Armor Stand', { w: 'a', soft: 1, klar: 1, boden: 1, c: '#b08d57' }],
  ])
    b(k, s, { ...nutz, t: [k], ...o, k: 'nutz' });
  /* Unterwelt, Höhlen, Blasser Garten, das Ende */
  for (const [k, s, c, t, o] of [
    ['warzenblock', 'Netherwarzenblock|Nether Wart Block', '#74090b', ['moos']],
    ['wirrwarzen', 'Wirrwarzenblock|Warped Wart Block', '#157a78', ['moos']],
    [
      'goldschwarz', 'Golddurchzogener Schwarzstein|Gilded Blackstone', '#c8962c', ['erz', 'schwarzstein', '#f0b830'],
      { ...stein, h: 1.2, l: 0 },
    ],
    [
      'seelenfeuer', 'Seelenlagerfeuer|Soul Campfire', '#5fe6ea', ['feuer'],
      { soft: 1, boden: 1, heiss: 1, l: 11, klar: 1, k: 'licht' },
    ],
    ['azalee', 'Azalee|Azalea', '#6f9a3a', ['azalee', 0], { klar: 1, halb: 1 }],
    ['azaleeB', 'Blühende Azalee|Flowering Azalea', '#c86ad0', ['azalee', 1], { klar: 1, halb: 1 }],
    ['azaleelaub', 'Azaleenlaub|Azalea Leaves', '#5f8a34', ['laub'], { halb: 1, klar: 1, h: 0.18 }],
    [
      'bluehlaub', 'Blühendes Azaleenlaub|Flowering Azalea Leaves', '#b868c0', ['bluehlaub'],
      { halb: 1, klar: 1, h: 0.18 },
    ], ['moosteppich', 'Moosteppich|Moss Carpet', '#5f7a2e', ['teppich'], { soft: 1, boden: 1, h: 0.1 }],
    ['kreischer', 'Sculk-Kreischer|Sculk Shrieker', '#d8d8b8', ['kreischer'], { klar: 1, w: 's' }],
    ['katalysator', 'Sculk-Katalysator|Sculk Catalyst', '#1a4048', ['katalysator'], { l: 6, w: 's' }],
    [
      'tiefverst', 'Verstärkter Tiefenschiefer|Reinforced Deepslate', '#40434a', ['tiefverst'],
      { ...stein, h: 9, s: 4 },
    ],
    ['blassmoos', 'Blasser Moosblock|Pale Moss Block', '#b9beb6', ['moos']],
    ['blassteppich', 'Blasser Moosteppich|Pale Moss Carpet', '#b9beb6', ['teppich'], { soft: 1, boden: 1, h: 0.1 }],
    ['knarzherz', 'Knarzherz|Creaking Heart', '#f0902c', ['knarzherz'], { w: 'a', l: 3 }],
    ['harzblock', 'Harzblock|Block of Resin', '#e8741c', ['glatt'], {}],
    ['harzziegel', 'Harzziegel|Resin Bricks', '#d8621a', ['ziegel'], { ...stein }],
    ['chorus', 'Choruspflanze|Chorus Plant', '#6a4a6e', ['chorus'], { soft: 1, klar: 1, h: 0.3, trocken: 1 }],
    [
      'chorusbluete', 'Chorusblüte|Chorus Flower', '#c8a8d0', ['chorusbluete'],
      { soft: 1, klar: 1, h: 0.3, trocken: 1 },
    ], ['drachenei', 'Drachenei|Dragon Egg', '#1a0a24', ['drachenei'], { klar: 1, l: 1, h: 3 }],
    ['nassschwamm', 'Nasser Schwamm|Wet Sponge', '#a8a83c', ['schwammig'], { h: 0.6 }],
    ['ackerboden', 'Ackerboden|Farmland', '#6a4228', ['acker'], { ...boden }],
    ['kupferlaterne', 'Kupferlaterne|Copper Lantern', '#d8784c', ['laterne'], { soft: 1, klar: 1, l: 15, k: 'licht' }],
    [
      'kupferfackel', 'Kupferfackel|Copper Torch', '#7be08a', ['kupferfackel'],
      { soft: 1, klar: 1, boden: 1, l: 14, k: 'licht' },
    ], ['kupfergitter', 'Kupfergitter|Copper Grate', '#c86c48', ['gitter'], { ...stein, klar: 1 }],
    ['kupferkette', 'Kupferkette|Copper Chain', '#b8643f', ['kette'], { soft: 1, klar: 1, h: 0.3, trocken: 1 }],
  ])
    b(k, s, { h: 0.6, k: 'natur', c, t: [t[0], c, ...t.slice(1)], ...o });
  B[ID.goldschwarz].t = ['erz', 'schwarzstein', '#f0b830'];
  for (const [k, s, c] of [
    ['skelettkopf', 'Skelettschädel|Skeleton Skull', '#d8d8d4'], ['zombiekopf', 'Zombiekopf|Zombie Head', '#4f8a4a'],
    ['creeperkopf', 'Creeperkopf|Creeper Head', '#5fae4a'],
    ['witherkopf', 'Witherskelettschädel|Wither Skeleton Skull', '#2c2c2e'],
    ['piglinkopf', 'Piglinkopf|Piglin Head', '#e09a7a'], ['drachenkopf', 'Drachenkopf|Dragon Head', '#1c1a20'],
  ])
    b(k, s, { soft: 1, klar: 1, boden: 1, h: 0.5, k: 'schatz', c, t: ['kopf_', c, k] });
  for (const [k, s, c, f, o] of [
    ['haengemoos', 'Blasses Hängemoos|Pale Hanging Moss', '#b9beb6', 'ranke', { boden: 0 }],
    ['augenbluete', 'Augenblüte|Eyeblossom', '#f0902c', 'bluete', { l: 3 }],
    ['ranken', 'Ranken|Vines', '#4a7a2c', 'ranke', { boden: 0 }],
    ['wurzelnH', 'Hängende Wurzeln|Hanging Roots', '#a07858', 'ranke', { boden: 0 }],
    ['tropfblatt', 'Großes Tropfblatt|Big Dripleaf', '#5a9a38', 'gross'],
    ['sporen', 'Sporenblüte|Spore Blossom', '#e07ac0', 'stern', { boden: 0 }],
    ['trauerranken', 'Trauerranken|Weeping Vines', '#9a1018', 'ranke', { boden: 0 }],
    ['zwirbel', 'Zwirbelranken|Twisting Vines', '#189a8c', 'rohr'],
    ['netherwarze', 'Netherwarze|Nether Wart', '#a01a20', 'strauch'], ['bambusP', 'Bambus|Bamboo', '#7aa838', 'rohr'],
    ['fackellilie', 'Fackellilie|Torchflower', '#f0902c', 'rispe'],
    ['kannen', 'Kannenpflanze|Pitcher Plant', '#6a8ad8', 'gross'],
    ['wildblumen', 'Wildblumen|Wildflowers', '#f4d44a', 'bluete'],
    ['rosablueten', 'Rosa Blütenblätter|Pink Petals', '#f4a8cc', 'flach'],
    ['gluehbusch', 'Glühwürmchenbusch|Firefly Bush', '#a8c84a', 'strauch', { l: 5 }],
    ['laubstreu', 'Laubstreu|Leaf Litter', '#a8703a', 'flach'],
    ['kaktusbluete', 'Kaktusblüte|Cactus Flower', '#f07ab0', 'stern'],
    ['karotteJ', 'Junge Karotten|Young Carrots', '#5f9a34', 'gras', { reift: 'karotteR' }],
    ['karotteR', 'Reife Karotten|Ripe Carrots', '#f08a24', 'strauch'],
    ['kartoffelJ', 'Junge Kartoffeln|Young Potatoes', '#5a8f3a', 'gras', { reift: 'kartoffelR' }],
    ['kartoffelR', 'Reife Kartoffeln|Ripe Potatoes', '#d8b45c', 'strauch'],
    ['ruebeJ', 'Junge Rote Bete|Young Beetroots', '#6a9a3a', 'gras', { reift: 'ruebeR' }],
    ['ruebeR', 'Reife Rote Bete|Ripe Beetroots', '#a02a40', 'strauch'],
  ])
    b(k, s, { ...pfl, c, t: ['pflanze', c, f], k: 'pflanze', ...o });
  B[ID.weizenJung].reift = 'weizenReif';
  for (const x of B) if (x && x.reift) x.reift = ID[x.reift];
  /* Nur die Welt setzt sie: Portal, Rahmen, fließendes Wasser und fließende Lava. pg: 0 Quelle, 1 bis 7 immer flacher,
     8 fällt */
  b('rahmen', 'Endportalrahmen|End Portal Frame', {
    ...stein, h: 1e9, nur: 1, klar: 1, l: 1, k: 'schatz', c: '#5a8a6a', t: ['rahmen'],
  });
  paar('rahmen', { l: 3 });
  b('endportal', 'Endportal|End Portal', {
    h: 1e9, soft: 1, klar: 1, nie: 1, l: 15, trocken: 1, c: '#0a1420', t: ['endportal'],
  });
  b('transit', 'Endtransitportal|End Gateway', {
    h: 1e9, soft: 1, klar: 1, nie: 1, l: 15, trocken: 1, c: '#1a0a2a', t: ['endportal'],
  });
  Object.assign(B[ID.wasser], { fq: ID.wasser, pg: 0, legt: 1 });
  Object.assign(B[ID.lava], { fq: ID.lava, pg: 0, legt: 1 });
  const FLU = {};
  for (const k of ['wasser', 'lava']) {
    const l = (FLU[ID[k]] = [ID[k]]);
    for (let i = 1; i < 9; i++) l.push(zst(k + i, k, { pg: i, zu: 0, legt: 0 }));
  }
  // trocken: fließendes Wasser spült es nicht weg
  for (const k of ['leiter', 'kette', 'bett', 'rohr', 'bambusP', 'tang', 'netz', 'ruestung', 'lesepult'])
    B[ID[k]].trocken = 1;
  B[ID.schwamm].rs = 'schwamm';
  const ANZ = B.length,
    QUARZ = ID.quarz; // den Gegenstand Quarz gibt es auch, ID.quarz meint ab hier ihn
  return {
    B, ID, setzN, FARBE, HOLZ, BRETT, STAMM, SCHAEL, PARKETT, FACH, ZAUN, KEIM, LAUB, FELS, DX, DY, LEIT, VERST, BEOB,
    KOLB, KOPF, SPEND, NOTEN, FLU, ANZ, QUARZ,
  };
})();
