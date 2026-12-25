'use strict';
/* „Meine Kraft“: Werkzeug, Rüstung und alle Rezepte.
   Läuft auch auf dem Server. */
MC.rezepte = (() => {
  const { B, ID, setzN, FARBE, HOLZ, BRETT, STAMM, SCHAEL, PARKETT, FACH, ZAUN, KEIM, FELS, QUARZ } = MC.bloecke;
  const { zuNr } = MC.dinge;

  /* Werkzeug hat Stufen und geht nicht kaputt. 1 Holz oder Leder, 2 Stein oder Kupfer, 3 Eisen, 4 Diamant, 5 Netherit
     */
  const WZ = [
      ['pick', 'spitzhacke', 'Pickaxe'], ['axt', 'axt', 'Axe'], ['schaufel', 'schaufel', 'Shovel'],
      ['schwert', 'schwert', 'Sword'], ['ruest', 'rüstung', 'Armor'],
    ],
    STUFE = [
      ['Holz', 'Wooden'], ['Stein', 'Stone'], ['Eisen', 'Iron'], ['Diamant', 'Diamond'], ['Netherit', 'Netherite'],
    ],
    SP = [1, 1, 1.9, 3.3, 4.8, 6.5],
    HAUT = [1, 2, 3, 4.5, 6.5, 9];
  const wzName = (k, s) => {
    const i = WZ.findIndex(q => q[0] === k),
      [a, e] = k === 'ruest' && s < 3 ? [['Leder', 'Leather'], ['Kupfer', 'Copper']][s - 1] : STUFE[s - 1];
    return [a + WZ[i][1], e + ' ' + WZ[i][2]];
  };
  /* Gruppen: eine Zutat, für die mehrere Blöcke gehen */
  const GR = {
      '-1': setzN({ ids: BRETT }, 'beliebige Bretter|any planks'),
      '-2': setzN({ ids: [...STAMM, ...SCHAEL] }, 'beliebige Stämme|any logs'),
      '-3': setzN({ ids: FARBE.map((_, i) => ID.wolle + i) }, 'beliebige Wolle|any wool'),
      '-4': setzN(
        {
          ids: [
            ID.stein, ID.bruch, ID.schiefer, ID.schieferb, ID.granit, ID.diorit, ID.andesit, ID.tuff, ID.basalt,
            ID.schwarzstein,
          ],
        },
        'beliebiger Stein|any stone'
      ),
      '-5': setzN({ ids: FARBE.map((_, i) => ID.kerze + i) }, 'beliebige Kerze|any candle'),
    },
    H = -1,
    L = -2,
    WO = -3,
    ST = -4,
    KE = -5;
  const REZ = [],
    HAND = 0,
    WERK = ID.werkbank,
    OFEN = ID.ofen,
    AMB = ID.amboss,
    rz = (e, n, z, o = WERK, k) => {
      const l = [];
      for (let i = 0; i < z.length; i += 2) l.push([zuNr(z[i]), z[i + 1]]);
      e = zuNr(e);
      REZ.push({ e, n, z: l, o, k: k || B[e].k });
    };
  const wz = (k, s, z, o = WERK) => {
    const l = [];
    for (let i = 0; i < z.length; i += 2) l.push([zuNr(z[i]), z[i + 1]]);
    const [n, en] = wzName(k, s);
    REZ.push({ w: k, s, n: 1, z: l, o, k: 'werkzeug', name: n, en });
  };
  rz(WERK, 1, [H, 4], HAND);
  for (let i = 0; i < HOLZ.length; i++) rz(BRETT[i], 4, [STAMM[i], 1], HAND);
  rz('stock', 4, [H, 2], HAND);
  rz('fackel', 4, ['kohle', 1, 'stock', 1], HAND);
  for (const [s, m, o] of [[1, H, WERK], [2, ST, WERK], [3, 'eisen', WERK], [4, 'diamant', AMB]]) {
    wz('pick', s, [m, s === 3 ? 4 : 3, 'stock', 2], o);
    wz('axt', s, [m, 3, 'stock', 2], o);
    wz('schaufel', s, [m, 1, 'stock', 2], o);
    wz('schwert', s, [m, 2, 'stock', 1], o);
  }
  wz('ruest', 1, ['leder', 8]);
  wz('ruest', 2, ['kupfer', 12]);
  wz('ruest', 3, ['eisen', 16]);
  wz('ruest', 4, ['diamant', 16], AMB);
  for (const [k] of WZ) wz(k, 5, ['netherit', k === 'ruest' ? 4 : 1, 'diamant', 2], AMB);
  rz(OFEN, 1, [ST, 8]);
  rz(AMB, 1, ['eisen', 8, ST, 4]);
  rz('netherit', 1, ['schrott', 4, 'gold', 4], OFEN);
  /* Ofen: immer ein Schub, eine Kohle als Brennstoff */
  for (const [a, z, n] of [
    ['eisen', 'eisenerz', 4], ['kupfer', 'kupfererz', 4], ['gold', 'golderz', 4], ['glas', 'sand', 4],
    ['glas', 'rotsand', 4], ['terrakotta', 'ton', 4], ['steak', 'fleisch', 4], ['bratfisch', 'fisch', 4],
    ['ziegelI', 'tonball', 4], ['steinp', 'bruch', 4], ['farbe9', 'kaktus', 2], ['rissz', 'steinz', 4],
    ['schieferr', 'schieferz', 4], ['schieferp', 'schieferb', 4], ['schwamm', 'seegras', 4],
  ])
    rz(a, n, [z, n, 'kohle', 1], OFEN);
  rz('kohle', 3, [L, 4], OFEN);
  rz('brot', 2, ['weizen', 4, 'kohle', 1], OFEN);
  rz('kuchen', 1, ['kuerbis', 1, 'weizen', 2, 'rohr', 1], OFEN);
  rz('suppe', 1, ['pilzRot', 1, 'pilzBraun', 1], HAND);
  rz('goldapfel', 1, ['apfel', 1, 'gold', 4]);
  rz('heu', 1, ['weizen', 6]);
  rz('weizen', 6, ['heu', 1], HAND);
  rz('melone', 1, ['scheibe', 6]);
  FARBE.forEach((_, i) => rz(ID.glasur + i, 4, [ID.terra + i, 4, 'kohle', 1], OFEN));
  /* Farbstoffe aus Pflanzen und gemischt */
  for (const [i, ...l] of [
    [0, 'maigloeckchen', 'mehl'], [1, 'margerite', 'tulpeWeiss'], [3, 'tinte', 'schattenrose', 'kohle'],
    [4, 'pilzBraun', 'busch'], [5, 'mohn', 'tulpeRot', 'rosenstrauch', 'beere'], [6, 'tulpeOrange'],
    [7, 'loewenzahn', 'sonnenblume'], [11, 'orchidee'], [12, 'kornblume', 'lapis', 'enzian'], [13, 'lavendel'],
    [14, 'zierlauch', 'flieder'], [15, 'tulpeRosa', 'pfingstrose'],
  ])
    for (const z of l) rz(ID.farbe + i, 2, [z, 1], HAND);
  for (const [i, a, c] of [
    [2, 3, 0], [1, 2, 0], [6, 5, 7], [8, 9, 0], [10, 12, 9], [11, 12, 0], [13, 12, 5], [14, 13, 15], [15, 5, 0],
  ])
    rz(ID.farbe + i, 2, [ID.farbe + a, 1, ID.farbe + c, 1], HAND);
  rz('mehl', 3, ['knochenI', 1], HAND);
  FARBE.forEach((_, i) => {
    const f = ID.farbe + i;
    rz(ID.wolle + i, 8, [WO, 8, f, 1]);
    rz(ID.beton + i, 8, ['sand', 4, 'kies', 4, f, 1]);
    rz(ID.terra + i, 8, ['terrakotta', 8, f, 1]);
    rz(ID.buntglas + i, 8, ['glas', 8, f, 1]);
    rz(ID.lampe + i, 4, [ID.buntglas + i, 4, 'leuchtstein', 1]);
    rz(ID.bunt + i, 8, ['backstein', 8, f, 1]);
    rz(ID.kerze + i, 4, [KE, 4, f, 1]);
  });
  rz(ID.wolle, 1, ['faden', 4], HAND);
  rz(ID.kerze, 4, ['wabe', 1, 'faden', 1], HAND);
  HOLZ.forEach((_, i) => {
    rz(SCHAEL[i], 1, [STAMM[i], 1], HAND);
    rz(PARKETT[i], 4, [BRETT[i], 4]);
    rz(FACH[i], 4, [BRETT[i], 2, 'stock', 4]);
    rz(ZAUN[i], 4, [BRETT[i], 3, 'stock', 2]);
  });
  for (const [n] of FELS) {
    const k = n.toLowerCase(), b0 = k === 'quarz' ? QUARZ : k;
    rz(k + '_p', 4, [b0, 4]);
    rz(k + '_z', 4, [b0, 4]);
    rz(k + '_f', 4, [k + '_p', 4]);
    rz(k + '_s', 2, [b0, 2]);
    rz(k + '_g', 1, [k + '_z', 1]);
  }
  for (const [a, z, n] of [
    ['bruch', 'stein', 1], ['steinz', 'stein', 4], ['steinf', 'steinp', 4], ['steins', 'stein', 2],
    ['steing', 'steinz', 1], ['schieferb', 'schiefer', 1], ['schieferz', 'schiefer', 4], ['schieferf', 'schieferp', 4],
    ['schiefers', 'schiefer', 2], ['schieferg', 'schieferz', 1],
  ])
    rz(a, n, [z, n]);
  rz('moosbruch', 4, ['bruch', 4, 'moos', 1]);
  rz('moosz', 4, ['steinz', 4, 'moos', 1]);
  rz('moos', 2, [ID.hochgras, 4], HAND);
  for (const [k, m] of [
    ['kohleb', 'kohle'], ['eisenb', 'eisen'], ['kupferb', 'kupfer'], ['goldb', 'gold'], ['redstoneb', 'redstone'],
    ['lapisb', 'lapis'], ['smaragdb', 'smaragd'], ['diamantb', 'diamant'], ['netheritb', 'netherit'],
    ['amethystb', 'amethyst'], ['kristallb', 'kristall'],
  ]) {
    rz(k, 1, [m, 9]);
    rz(m, 9, [k, 1], HAND);
  }
  rz('rohkupfer', 4, ['kupferb', 4]);
  rz('gruenkupfer', 4, ['rohkupfer', 4]);
  rz('altkupfer', 4, ['gruenkupfer', 4]);
  rz('kupferf', 4, ['kupferb', 4]);
  rz('altkupferf', 4, ['altkupfer', 4]);
  rz('goldz', 4, ['goldb', 4]);
  rz('eisenf', 4, ['eisenb', 1]);
  rz('laubboden', 2, ['erde', 2, 'laub', 1], HAND);
  rz('gras', 2, ['erde', 2, 'hochgras', 1], HAND);
  rz('schneegras', 2, ['gras', 2, 'schnee', 1], HAND);
  rz('podsol', 2, ['erde', 2, 'farn', 1], HAND);
  rz('myzel', 2, ['erde', 2, 'pilzBraun', 1], HAND);
  rz('savannengras', 2, ['erde', 2, 'trockengras', 1], HAND);
  rz('dschungelgras', 2, ['gras', 2, 'farn', 1], HAND);
  rz('karmin', 2, ['netherrack', 2, 'pilzKarmin', 1], HAND);
  rz('wirrn', 2, ['netherrack', 2, 'pilzWirr', 1], HAND);
  rz('sandstein', 1, ['sand', 4]);
  rz('rotsandstein', 1, ['rotsand', 4]);
  rz('grob', 4, ['erde', 2, 'kies', 2], HAND);
  rz('wurzelerde', 2, ['erde', 2, 'stock', 1], HAND);
  rz('weg', 2, ['erde', 2], HAND);
  rz('schlammz', 4, ['schlamm', 4, 'weizen', 1]);
  rz('schlamm', 4, ['erde', 4, 'tonball', 1], HAND);
  rz('tonball', 4, ['ton', 1], HAND);
  rz('ton', 1, ['tonball', 4], HAND);
  rz('backstein', 1, ['ziegelI', 4]);
  rz('netherz', 4, ['netherrack', 4, 'kohle', 1], OFEN);
  rz('rotnetherz', 4, ['netherz', 4, 'pilzKarmin', 1]);
  rz('schnee', 4, ['eis', 1], HAND);
  rz('packeis', 1, ['eis', 4]);
  rz('blaueis', 1, ['packeis', 4]);
  rz('magma', 1, ['magmacreme', 4]);
  rz('seelenerde', 1, ['seelensand', 1], HAND);
  rz('knochen', 1, ['mehl', 9]);
  rz(QUARZ, 1, ['quarz', 4]);
  rz('bett', 1, [WO, 3, H, 3]);
  rz('regal', 1, [H, 6, 'buch', 3]);
  rz('papier', 3, ['rohr', 3], HAND);
  rz('buch', 1, ['papier', 3, 'leder', 1], HAND);
  rz('leiter', 3, ['stock', 7]);
  rz('tnt', 1, ['pulver', 5, 'sand', 4]);
  rz('tuer', 2, [H, 6]);
  rz('eisentuer', 2, ['eisen', 6]);
  rz('fass', 1, [H, 7]);
  rz('topf', 1, ['ziegelI', 3]);
  rz('schleimb', 1, ['schleimball', 9]);
  rz('schleimball', 9, ['schleimb', 1], HAND);
  rz('honig', 1, ['wabe', 4]);
  rz('gitter', 8, ['eisen', 3]);
  rz('kette', 2, ['eisen', 1]);
  rz('netz', 1, ['faden', 5]);
  rz('altar', 1, ['perle', 2, 'rute', 2, 'obsidian', 4, 'diamant', 2], AMB);
  rz('leuchtfeuer', 1, ['stern', 1, 'glas', 5, 'obsidian', 3], AMB);
  rz('strohdach', 4, ['weizen', 4]);
  rz('ziegeldach', 4, ['ziegelI', 4]);
  rz('schieferdach', 4, ['schiefer', 4]);
  rz('holzdach', 4, [H, 4]);
  rz('laternenk', 1, ['kuerbis', 1, 'fackel', 1], HAND);
  rz('laterne', 1, ['eisen', 1, 'fackel', 1]);
  rz('seelenfackel', 4, ['kohle', 1, 'stock', 1, 'seelensand', 1], HAND);
  rz('seelenlaterne', 1, ['eisen', 1, 'seelenfackel', 1]);
  rz('feuer', 1, ['stock', 3, 'kohle', 1, L, 3]);
  rz('leuchtstein', 1, ['glutstaub', 4]);
  rz('seelampe', 2, ['prismarin', 4, 'leuchtstein', 1]);
  rz('froschA', 1, ['schleimball', 1, 'leuchtstein', 1]);
  rz('froschG', 1, ['froschA', 1, 'hochgras', 1]);
  rz('froschP', 1, ['froschA', 1, 'magmacreme', 1]);
  rz('endstab', 4, ['rute', 1, 'endstein', 1]);
  rz('redlampe', 1, ['redstone', 4, 'leuchtstein', 1]);
  rz('dunkelglas', 2, ['glas', 4, 'amethyst', 4]);
  rz('weinobsidian', 1, ['obsidian', 1, 'perle', 1]);
  rz('purpur', 4, ['endstein', 4, ID.farbe + 13, 1]);
  rz('purpurs', 2, ['purpur', 2]);
  rz('endz', 4, ['endstein_p', 4]);
  rz('mosaik', 4, ['prismarin', 2, 'marmor', 2]);
  rz('schachbrett', 4, ['marmor', 2, 'schwarzstein', 2]);
  rz('papierwand', 4, ['papier', 4, 'stock', 4]);
  rz('bambus', 2, ['rohr', 6]);
  rz('kork', 4, [STAMM[1], 2]);
  rz('schieferp', 4, ['schiefer', 4]);
  rz('steinp', 4, ['stein', 4]);

  /* Rezepte der zweiten Lieferung */
  FARBE.forEach((_, i) => {
    REZ.splice(
      REZ.findIndex(r => r.e === ID.beton + i),
      1
    );
    rz(ID.bpulver + i, 8, ['sand', 4, 'kies', 4, ID.farbe + i, 1], HAND);
    rz(ID.beton + i, 8, [ID.bpulver + i, 8, 'wassereimer', 1]);
    rz(ID.teppich + i, 3, [ID.wolle + i, 2]);
  });
  for (const [e, n, ...z] of [
    ['redfackel', 1, 'redstone', 1, 'stock', 1], ['hebel', 1, 'stock', 1, 'bruch', 1], ['knopfS', 1, 'stein', 1],
    ['knopfH', 1, H, 1], ['platteS', 1, 'stein', 2], ['platteH', 1, H, 2], ['platteG', 1, 'gold', 2],
  ])
    rz(e, n, z, HAND);
  for (const [e, n, ...z] of [
    ['verst', 1, 'redfackel', 2, 'redstone', 1, 'stein', 3], ['beob', 1, 'bruch', 6, 'redstone', 2, 'quarz', 1],
    ['kolben', 1, H, 3, 'bruch', 4, 'eisen', 1, 'redstone', 1], ['klebkolben', 1, 'kolben', 1, 'schleimball', 1],
    ['spender', 1, 'bruch', 7, 'faden', 3, 'redstone', 1], ['noten', 1, H, 8, 'redstone', 1],
    ['platten', 1, H, 8, 'diamant', 1], ['sensor', 1, 'glas', 3, 'quarz', 3, H, 3],
    ['glocke', 1, 'gold', 3, 'stock', 2], ['birne', 4, 'kupferb', 3, 'rute', 1, 'redstone', 1],
    ['sculksensor', 1, 'sculk', 3, 'amethyst', 2], ['falltuer', 2, H, 6], ['eisenfall', 1, 'eisen', 4],
    ['zauntor', 1, H, 2, 'stock', 4],
    ['schleifstein', 1, 'stein', 1, H, 2, 'stock', 2], ['kompost', 1, H, 7], ['webstuhl', 1, H, 2, 'faden', 2],
    ['steinsaege', 1, 'eisen', 1, 'stein', 3], ['raeucherofen', 1, OFEN, 1, L, 4],
    ['schmelzofen', 1, OFEN, 1, 'eisen', 5, 'steinp', 3], ['kartentisch', 1, H, 4, 'papier', 2],
    ['schmiedetisch', 1, H, 4, 'eisen', 2], ['lesepult', 1, 'regal', 1, H, 4], ['kessel', 1, 'eisen', 7],
    ['bienenstock', 1, H, 6, 'wabe', 3], ['bienennest', 1, L, 2, 'wabe', 3], ['wabenblock', 1, 'wabe', 4],
    ['ruestung', 1, 'stock', 6, 'stein', 1], ['zaubertisch', 1, 'buch', 1, 'diamant', 2, 'obsidian', 4],
    ['eimer', 1, 'eisen', 3], ['endkristall', 1, 'glas', 7, 'auge', 1, 'traene', 1],
    ['warzenblock', 1, 'netherwarze', 9], ['seelenfeuer', 1, 'stock', 3, 'seelensand', 1, L, 3],
    ['harzziegel', 4, 'harz', 8], ['harzblock', 1, 'harz', 9], ['knarzherz', 1, STAMM[12], 2, 'harzblock', 1],
    ['kupferlaterne', 1, 'kupfer', 2, 'fackel', 1], ['kupferfackel', 4, 'kupfer', 1, 'kohle', 1, 'stock', 1],
    ['kupfergitter', 4, 'kupferb', 4], ['kupferkette', 2, 'kupfer', 1], ['purpur', 4, 'chorusG', 4],
    ['prismarin', 1, 'scherbe', 4], ['seelampe', 1, 'scherbe', 4, 'prismak', 5],
    ['goldkarotte', 1, 'karotte', 1, 'gold', 1], ['borschtsch', 1, 'ruebe', 6],
    ['azaleelaub', 4, 'azalee', 1], ['wirrwarzen', 1, 'wirrwurzel', 4], ['rosablueten', 4, KEIM[7], 1, 'mehl', 1],
    ['bluehlaub', 2, 'azaleelaub', 2, 'azaleeB', 1], ['katalysator', 1, 'sculk', 4, 'kristall', 2],
    ['kreischer', 1, 'sculk', 4, 'knochenI', 4], ['drachenkopf', 1, 'drachenei', 1, 'obsidian', 4],
    ['leder', 1, 'phantomhaut', 2], ['leder', 2, 'schuppe', 1], ['leder', 3, 'panzer', 1],
    ['fass', 1, 'schale', 2, H, 2],
  ])
    rz(e, n, z);
  for (const [e, n, ...z] of [
    ['ofenkartoffel', 4, 'kartoffel', 4, 'kohle', 1], ['chorusG', 4, 'chorusfrucht', 4, 'kohle', 1],
    ['schwamm', 1, 'nassschwamm', 1, 'kohle', 1],
  ])
    rz(e, n, z, OFEN);
  for (const [e, n, ...z] of [
    ['lohenstaub', 2, 'rute', 1], ['auge', 1, 'perle', 1, 'lohenstaub', 1], ['moosteppich', 3, 'moos', 2],
    ['blassteppich', 3, 'blassmoos', 2], ['blassmoos', 2, 'moos', 2, 'mehl', 1], ['ackerboden', 2, 'erde', 2],
    ['harz', 9, 'harzblock', 1], ['bambus', 1, 'bambusP', 9], ['stock', 1, 'bambusP', 2],
    [ID.farbe + 7, 2, 'wildblumen', 1], [ID.farbe + 15, 2, 'rosablueten', 1], [ID.farbe + 6, 2, 'fackellilie', 1],
    [ID.farbe + 10, 2, 'kannen', 1], [ID.farbe + 5, 2, 'ruebe', 1], ['wabe', 4, 'wabenblock', 1],
  ])
    rz(e, n, z, HAND);
  for (const k of ['hochgras', 'trockengras', 'farn', 'samen', 'laubstreu']) rz('mehl', 1, [k, 7], ID.kompost);
  rz('karotteR', 1, ['karotte', 2], HAND);
  rz('kartoffelR', 1, ['kartoffel', 2], HAND);
  rz('ruebeR', 1, ['ruebe', 2], HAND);
  return { WZ, SP, HAUT, wzName, GR, REZ };
})();
