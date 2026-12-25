'use strict';
/* „Meine Kraft“: Tabelle der Landschaften: Boden, Pflanzen, Bäume, Tiere und Farben.
   Läuft auch auf dem Server. */
MC.landschaften = (() => {
  const { ID, setzN } = MC.bloecke;

  /* ---------- Landschaften ----------
     o oberste Schicht, u darunter, baum Hölzer, dicht Bäume, pf Pflanzen mit Gewicht, pd wie viele, fern Farben der
     Hügel hinten und vorn */
  const BIOM = [],
    bio = (s, o, u, baum, dicht, pd, pf, fern, mehr) => {
      const l = [];
      for (let i = 0; i < pf.length; i += 2) for (let j = 0; j < pf[i + 1]; j++) l.push(ID[pf[i]]);
      BIOM.push(setzN({ o: ID[o], u: ID[u], baum, dicht, pd, pf: l, fern, ...mehr }, s));
    };
  bio(
    'Herbstwald|Autumn Forest',
    'laubboden',
    'erde',
    [0],
    0.5,
    0.3,
    ['trockengras', 5, 'pilzBraun', 2, 'pilzRot', 1, 'kuerbis', 1, 'farn', 2],
    ['#d98a4a', '#b5622d']
  );
  bio(
    'Grasland|Plains',
    'gras',
    'erde',
    [1],
    0.08,
    0.55,
    ['hochgras', 9, 'mohn', 1, 'loewenzahn', 2, 'kornblume', 1, 'margerite', 2, 'sonnenblume', 1],
    ['#8fbf6a', '#5f9a45']
  );
  bio(
    'Eichenwald|Oak Forest',
    'gras',
    'erde',
    [1, 1, 2],
    0.6,
    0.4,
    ['hochgras', 6, 'farn', 3, 'maigloeckchen', 1, 'rosenstrauch', 1, 'flieder', 1, 'pilzBraun', 1],
    ['#7fb060', '#4c8238']
  );
  bio(
    'Dunkler Wald|Dark Forest',
    'podsol',
    'erde',
    [6],
    0.8,
    0.35,
    ['pilzRot', 2, 'pilzBraun', 3, 'farn', 4, 'schattenrose', 1],
    ['#4f7048', '#2f4a2c'],
    { gpilz: 0.12 }
  );
  bio(
    'Kirschhain|Cherry Grove',
    'gras',
    'erde',
    [7],
    0.45,
    0.6,
    ['hochgras', 4, 'tulpeRosa', 3, 'pfingstrose', 2, 'zierlauch', 1, 'maigloeckchen', 1],
    ['#eab6cc', '#b8809c']
  );
  bio(
    'Dschungel|Jungle',
    'dschungelgras',
    'erde',
    [4],
    0.85,
    0.7,
    ['hochgras', 5, 'farn', 6, 'melone', 1, 'orchidee', 2, 'beeren', 1],
    ['#4fa04a', '#2c7030']
  );
  bio(
    'Mangrovensumpf|Mangrove Swamp',
    'schlamm',
    'schlamm',
    [8],
    0.55,
    0.4,
    ['hochgras', 4, 'orchidee', 2, 'pilzBraun', 2, 'rohr', 3],
    ['#6f8a5c', '#465f3c']
  );
  bio(
    'Savanne|Savanna',
    'savannengras',
    'erde',
    [5],
    0.2,
    0.6,
    ['trockengras', 10, 'busch', 1, 'tulpeOrange', 1, 'sonnenblume', 1],
    ['#cbb268', '#9a8440']
  );
  bio(
    'Wüste|Desert',
    'sand',
    'sand',
    [],
    0,
    0.16,
    ['kaktus', 5, 'busch', 5, 'trockengras', 1],
    ['#e8cf94', '#cfae68'],
    { tiefU: 'sandstein' }
  );
  bio('Tafelberge|Badlands', 'rotsand', 'terrakotta', [], 0, 0.12, ['kaktus', 3, 'busch', 5], ['#d08050', '#a85530'], {
    bunt: 1,
  });
  bio(
    'Taiga|Taiga',
    'podsol',
    'erde',
    [3],
    0.65,
    0.4,
    ['farn', 8, 'beeren', 3, 'pilzBraun', 1, 'lavendel', 1],
    ['#7f9f8c', '#4a6c58']
  );
  bio(
    'Schneeland|Snowy Plains',
    'schneegras',
    'erde',
    [3],
    0.16,
    0.05,
    ['busch', 2, 'beeren', 1],
    ['#d4e4ee', '#a4bccc'],
    { kalt: 1 }
  );
  bio(
    'Gebirge|Mountains',
    'stein',
    'stein',
    [3],
    0.1,
    0.1,
    ['enzian', 3, 'margerite', 2, 'hochgras', 3],
    ['#9aa2ac', '#6c747e'],
    { berg: 1 }
  );
  bio(
    'Pilzland|Mushroom Fields',
    'myzel',
    'erde',
    [],
    0,
    0.25,
    ['pilzRot', 4, 'pilzBraun', 4],
    ['#a08a9c', '#74606e'],
    { gpilz: 0.6 }
  );
  bio('Strand|Beach', 'sand', 'sand', [9], 0.22, 0.05, ['busch', 1, 'rohr', 2], ['#7fc0d8', '#4a94b8']);
  bio('Eismeer|Frozen Ocean', 'kies', 'kies', [], 0, 0.1, ['seegras', 1], ['#c8dcec', '#94b4d0'], { see: 1, kalt: 1 });
  bio(
    'Birkenwald|Birch Forest',
    'gras',
    'erde',
    [2],
    0.6,
    0.4,
    ['hochgras', 6, 'maigloeckchen', 2, 'loewenzahn', 1, 'flieder', 1],
    ['#a4c878', '#6f9a50']
  );
  bio(
    'Blumenwiese|Flower Meadow',
    'gras',
    'erde',
    [1, 7],
    0.05,
    0.92,
    [
      'mohn', 2, 'loewenzahn', 2, 'kornblume', 3, 'zierlauch', 2, 'margerite', 2, 'tulpeRot', 2, 'tulpeOrange', 2,
      'tulpeWeiss', 2, 'tulpeRosa', 2, 'lavendel', 3, 'hochgras', 3,
    ],
    ['#9ac470', '#6a9a4a']
  );
  bio('Ozean|Ocean', 'sand', 'kies', [], 0, 0.45, ['seegras', 6, 'tang', 4], ['#5aa0cc', '#3a7cb0'], { see: 1 });
  bio(
    'Korallenmeer|Coral Reef',
    'sand',
    'sand',
    [],
    0,
    0.8,
    [
      'seegras', 3, 'faecher1', 2, 'faecher2', 2, 'faecher3', 2, 'faecher4', 2, 'faecher5', 2, 'koralle1', 1,
      'koralle2', 1, 'koralle3', 1, 'koralle4', 1, 'koralle5', 1,
    ],
    ['#5ac4d8', '#3aa0c0'],
    { see: 1 }
  );
  bio('Unterwelt|Nether', 'netherrack', 'netherrack', [], 0, 0, [], ['#5a1a1a', '#38100f']);
  /* Zweite Lieferung. Ab 21, weil die Sammlung nach Nummern zählt. haengt: was unter Laub hängt, gross: hohe Bäume,
     zapfen: Eistürme statt Bäumen */
  bio('Seelensandtal|Soul Sand Valley', 'seelensand', 'seelenerde', [], 0, 0, [], ['#2a4a50', '#1a3036']);
  bio('Karmesinwald|Crimson Forest', 'karmin', 'netherrack', [], 0, 0, [], ['#7a1a20', '#4a0f14']);
  bio('Wirrwald|Warped Forest', 'wirrn', 'netherrack', [], 0, 0, [], ['#1a6a64', '#0f423e']);
  bio('Basaltdeltas|Basalt Deltas', 'basalt', 'schwarzstein', [], 0, 0, [], ['#4a464e', '#2c2a30']);
  bio('Das Ende|The End', 'endstein', 'endstein', [], 0, 0, [], ['#1c1428', '#120c1c']);
  bio('Endhochland|End Highlands', 'endstein', 'endstein', [], 0, 0, [], ['#2a1c38', '#1a1226']);
  bio('Üppige Höhlen|Lush Caves', 'moos', 'stein', [], 0, 0, [], ['#4f8a3a', '#2f5a24']);
  bio('Tropfsteinhöhlen|Dripstone Caves', 'tropfstein', 'stein', [], 0, 0, [], ['#8a6a58', '#5a443a']);
  bio('Tiefes Dunkel|Deep Dark', 'sculk', 'schiefer', [], 0, 0, [], ['#0f3a44', '#08222a']);
  bio(
    'Bambusdschungel|Bamboo Jungle',
    'podsol',
    'erde',
    [4],
    0.25,
    0.85,
    ['bambusP', 12, 'farn', 4, 'hochgras', 3, 'melone', 1],
    ['#6fb050', '#3f7a34']
  );
  bio(
    'Urwaldtaiga|Old Growth Taiga',
    'podsol',
    'erde',
    [3],
    0.6,
    0.5,
    ['farn', 8, 'pilzBraun', 2, 'beeren', 2, 'laubstreu', 2],
    ['#5f8068', '#355040'],
    { gross: 1 }
  );
  bio(
    'Verschneite Taiga|Snowy Taiga',
    'schneegras',
    'erde',
    [3],
    0.6,
    0.12,
    ['beeren', 3, 'farn', 2],
    ['#b8ccd8', '#6f8c98'],
    { kalt: 1 }
  );
  bio('Eiszapfen-Ebene|Ice Spikes', 'schnee', 'packeis', [3], 0.5, 0, [], ['#cfe6f8', '#8fb8e0'], {
    kalt: 1, zapfen: 1,
  });
  bio(
    'Sonnenblumenebene|Sunflower Plains',
    'gras',
    'erde',
    [1],
    0.05,
    0.8,
    ['sonnenblume', 8, 'hochgras', 6, 'loewenzahn', 2, 'wildblumen', 2],
    ['#b8c860', '#7a9a40']
  );
  bio('Steinige Gipfel|Stony Peaks', 'kalzit', 'stein', [], 0, 0.03, ['enzian', 1], ['#c4c0b8', '#8a8680'], {
    berg: 1,
  });
  bio(
    'Zerzauste Hügel|Windswept Hills',
    'gras',
    'stein',
    [3, 1],
    0.25,
    0.3,
    ['hochgras', 6, 'busch', 1, 'margerite', 1],
    ['#8aa08a', '#5a7260']
  );
  bio(
    'Sumpf|Swamp',
    'gras',
    'schlamm',
    [1],
    0.4,
    0.5,
    ['hochgras', 5, 'orchidee', 3, 'pilzBraun', 2, 'gluehbusch', 1, 'rohr', 2],
    ['#6a7f4a', '#43562e'],
    { haengt: ['ranken', 0.4], nass: 1 }
  );
  bio('Tiefsee|Deep Ocean', 'kies', 'kies', [], 0, 0.35, ['seegras', 4, 'tang', 5], ['#3f7eb0', '#24547e'], { see: 1 });
  bio(
    'Bewaldete Tafelberge|Wooded Badlands',
    'grob',
    'terrakotta',
    [1],
    0.45,
    0.35,
    ['trockengras', 5, 'busch', 3, 'kaktusbluete', 1],
    ['#c08a50', '#8a5a34'],
    { bunt: 1 }
  );
  bio(
    'Blasser Garten|Pale Garden',
    'blassmoos',
    'erde',
    [12],
    0.75,
    0.35,
    ['augenbluete', 2, 'blassteppich', 5],
    ['#a8aca6', '#767c74'],
    { haengt: ['haengemoos', 0.6], herz: 1 }
  );
  const ENDE = 25,
    ENDHOCH = 26,
    MILD = [0, 1, 1, 2, 16, 3, 4, 17, 13],
    WARM = [8, 8, 9, 7, 7, 5, 5, 6],
    KALTL = [10, 10, 11, 11, 2],
    MILD2 = [0, 1, 1, 2, 2, 16, 3, 3, 4, 17, 13, 34, 37, 40],
    WARM2 = [8, 8, 9, 39, 7, 7, 5, 30, 6],
    KALT2 = [10, 31, 32, 11, 33, 2],
    HOELLE = 20,
    /* Dritte Fassung: nach Feuchte sortiert, von trocken bis nass */
    MILD3 = [34, 1, 1, 17, 16, 0, 2, 2, 4, 3, 40, 37, 37, 13],
    WARM3 = [8, 8, 9, 39, 7, 7, 5, 30, 6],
    KALT3 = [33, 11, 11, 10, 10, 32, 32, 31];
  return { BIOM, ENDE, ENDHOCH, MILD, WARM, KALTL, MILD2, WARM2, KALT2, HOELLE, MILD3, WARM3, KALT3 };
})();
