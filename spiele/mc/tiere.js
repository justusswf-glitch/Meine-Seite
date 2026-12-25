'use strict';
/* „Meine Kraft“: Tabelle aller Tiere und Monster.
   Läuft auch auf dem Server. */
MC.tiere = (() => {
  const { ID, setzN } = MC.bloecke;

  /* ---------- Tiere und Monster ----------
     hp Leben, w/h halbe Breite und Höhe, v Tempo, dmg Schaden, art Bewegung, feind 1 immer, 2 nur gereizt, wo Ort, bi
     Landschaften (leer: überall), d Beute [was, höchstens], g Gewicht beim Auswürfeln, m Nummer in der Sammlung */
  const MOB = {};
  let mobNr = 0;
  const mob = (k, s, o) => {
    MOB[k] = setzN({ w: 0.38, h: 0.9, v: 2.2, dmg: 0, art: 'lauf', g: 3, m: o.gesch || o.m ? -1 : mobNr++, ...o }, s);
  };
  const WIESE = [0, 1, 2, 3, 4, 16, 17, 34, 36, 37];
  mob('schleim', 'Schleimwürfel|Slime', {
    hp: 3, h: 0.72, v: 3.1, dmg: 1, art: 'huepf', feind: 1, wo: 'hoehle', g: 6, d: ['schleimball', 2, 'kohle', 1],
  });
  mob('schaf', 'Schaf|Sheep', { hp: 4, h: 0.95, v: 1.4, wo: 'wiese', bi: WIESE, g: 5, d: ['wolle', 2, 'fleisch', 1] });
  mob('kuh', 'Kuh|Cow', {
    hp: 5, w: 0.5, h: 1.1, v: 1.3, wo: 'wiese', bi: [...WIESE, 7], g: 4, d: ['leder', 2, 'fleisch', 2],
  });
  mob('schwein', 'Schwein|Pig', { hp: 4, h: 0.8, v: 1.5, wo: 'wiese', bi: [...WIESE, 5], g: 4, d: ['fleisch', 3] });
  mob('huhn', 'Huhn|Chicken', {
    hp: 2, w: 0.25, h: 0.65, v: 1.6, wo: 'wiese', bi: [...WIESE, 5, 6], g: 4, d: ['feder', 2, 'fleisch', 1],
  });
  mob('hase', 'Hase|Rabbit', {
    hp: 2, w: 0.22, h: 0.5, v: 3.4, art: 'huepf', wo: 'wiese', bi: [0, 1, 8, 10, 11, 17, 32, 33, 34],
    d: ['leder', 1, 'fleisch', 1],
  });
  mob('fuchs', 'Fuchs|Fox', { hp: 4, h: 0.6, v: 3, wo: 'wiese', bi: [0, 10, 11, 31, 32], g: 2, d: ['beere', 2] });
  mob('ziege', 'Bergziege|Mountain Goat', {
    hp: 5, h: 1.1, v: 2.4, wo: 'wiese', bi: [12, 35], g: 5, d: ['leder', 1, 'fleisch', 2],
  });
  mob('kamel', 'Kamel|Camel', { hp: 8, w: 0.6, h: 1.7, v: 1.6, wo: 'wiese', bi: [8, 9], g: 3, d: ['leder', 3] });
  mob('panda', 'Panda|Panda', { hp: 8, w: 0.5, h: 0.95, v: 1, wo: 'wiese', bi: [5, 30], g: 4, d: ['bambusP', 3] });
  mob('frosch', 'Frosch|Frog', {
    hp: 3, w: 0.25, h: 0.45, v: 3, art: 'huepf', wo: 'wiese', bi: [6, 37], g: 5, d: ['schleimball', 1],
  });
  mob('biene', 'Biene|Bee', {
    hp: 3, w: 0.25, h: 0.45, v: 2, dmg: 1, art: 'flug', feind: 2, wo: 'wiese', bi: [1, 4, 17, 34], g: 3, d: ['wabe', 2],
  });
  mob('pilzkuh', 'Pilzkuh|Mooshroom', {
    hp: 6, w: 0.5, h: 1.1, v: 1.2, wo: 'wiese', bi: [13], g: 8, d: ['pilzRot', 2, 'leder', 1, 'fleisch', 2],
  });
  mob('fledermaus', 'Fledermaus|Bat', { hp: 1, w: 0.25, h: 0.4, v: 2.6, art: 'flug', wo: 'hoehle', g: 3, d: [] });
  mob('kabeljau', 'Kabeljau|Cod', {
    hp: 2, w: 0.3, h: 0.35, v: 1.8, art: 'schwimm', wo: 'wasser', g: 6, d: ['fisch', 1],
  });
  mob('tintenfisch', 'Tintenfisch|Squid', {
    hp: 4, h: 0.8, v: 1.2, art: 'schwimm', wo: 'wasser', g: 3, d: ['tinte', 3],
  });
  mob('wolf', 'Wolf|Wolf', {
    hp: 6, h: 0.85, v: 4, dmg: 1.5, feind: 2, wo: 'wiese', bi: [0, 3, 10, 31, 32], g: 2, d: ['knochenI', 2],
  });
  mob('eisbaer', 'Eisbär|Polar Bear', {
    hp: 14, w: 0.6, h: 1.3, v: 3.2, dmg: 2.5, feind: 2, wo: 'wiese', bi: [11, 15, 33], g: 4, d: ['fisch', 3],
  });
  mob('enderman', 'Enderman|Enderman', {
    hp: 16, w: 0.3, h: 2.7, v: 5, dmg: 2.5, feind: 2, wo: 'nacht', g: 1, d: ['perle', 1],
  });
  mob('zombie', 'Zombie|Zombie', {
    hp: 8, w: 0.3, h: 1.8, v: 2.1, dmg: 1.5, feind: 1, wo: 'nacht', g: 6,
    d: ['fleisch', 1, 'eisen', 1, 'zombiekopf', 1],
  });
  mob('wuestenzombie', 'Wüstenzombie|Husk', {
    hp: 9, w: 0.3, h: 1.8, v: 2.3, dmg: 2, feind: 1, wo: 'nacht', bi: [8, 9, 39], g: 7, d: ['fleisch', 1, 'gold', 1],
  });
  mob('skelett', 'Skelett|Skeleton', {
    hp: 6, w: 0.28, h: 1.8, v: 2, dmg: 1, feind: 1, schuss: 'pfeil', wo: 'nacht', g: 4,
    d: ['knochenI', 3, 'skelettkopf', 1],
  });
  mob('spinne', 'Spinne|Spider', {
    hp: 6, w: 0.55, h: 0.7, v: 3.4, dmg: 1, feind: 1, klettert: 1, wo: 'nacht', g: 4, d: ['faden', 3],
  });
  mob('creeper', 'Creeper|Creeper', {
    hp: 7, w: 0.3, h: 1.6, v: 2.2, feind: 1, knall: 1, wo: 'nacht', g: 3, d: ['pulver', 3, 'creeperkopf', 1],
  });
  mob('hexe', 'Hexe|Witch', {
    hp: 10, w: 0.3, h: 1.9, v: 1.7, dmg: 1, feind: 1, schuss: 'trank', wo: 'nacht', g: 1,
    d: ['redstone', 3, 'glutstaub', 2, 'buch', 1],
  });
  mob('ertrunkener', 'Ertrunkener|Drowned', {
    hp: 8, w: 0.3, h: 1.8, v: 2, dmg: 1.5, art: 'schwimm', feind: 1, wo: 'wasser', dunkel: 1, g: 4,
    d: ['kupfer', 2, 'fleisch', 1],
  });
  mob('magmawuerfel', 'Magmawürfel|Magma Cube', {
    hp: 6, w: 0.45, h: 0.85, v: 3.4, dmg: 1.5, art: 'huepf', feind: 1, wo: 'glut', g: 5, d: ['magmacreme', 2],
  });
  mob('lohe', 'Lohe|Blaze', {
    hp: 9, w: 0.35, h: 1.6, v: 1.8, dmg: 1.5, art: 'flug', feind: 1, schuss: 'feuerball', wo: 'glut', g: 3,
    d: ['rute', 1],
  });
  mob('ghast', 'Ghast|Ghast', {
    hp: 8, w: 0.9, h: 1.8, v: 1.2, dmg: 2, art: 'flug', feind: 1, schuss: 'feuerball', wo: 'glut', g: 2,
    d: ['pulver', 2, 'traene', 1],
  });
  mob('witherskelett', 'Witherskelett|Wither Skeleton', {
    hp: 12, w: 0.32, h: 2.2, v: 2.8, dmg: 2.5, feind: 1, wo: 'glut', g: 3,
    d: ['kohle', 2, 'knochenI', 2, 'witherkopf', 1],
  });
  mob('waechter', 'Wächter|Warden', {
    hp: 140, w: 0.7, h: 2.8, v: 2.9, dmg: 3.5, feind: 1, schuss: 'schall', boss: 1, wo: 'nie',
    d: ['stern', 1, 'diamant', 6, 'netherit', 1],
  });
  /* Zweite Lieferung. ort: nur bei diesem Bauwerk, ende: auch im Ende. m ab 31 zählt in der zweiten Sammlung. */
  mob('pferd', 'Pferd|Horse', { hp: 10, w: 0.55, h: 1.5, v: 3.2, wo: 'wiese', bi: [1, 7, 34], g: 3, d: ['leder', 2] });
  mob('lama', 'Lama|Llama', {
    hp: 7, w: 0.45, h: 1.6, v: 1.6, dmg: 0.5, feind: 2, schuss: 'spucke', wo: 'wiese', bi: [7, 12, 36], g: 3,
    d: ['leder', 2],
  });
  mob('katze', 'Katze|Cat', {
    hp: 4, w: 0.25, h: 0.55, v: 3, ort: ['dorf', 'huette'], wo: 'nie', g: 1, d: ['faden', 1],
  });
  mob('papagei', 'Papagei|Parrot', {
    hp: 3, w: 0.2, h: 0.5, v: 2.4, art: 'flug', wo: 'wiese', bi: [5, 30], g: 5, d: ['feder', 2],
  });
  mob('schildkroete', 'Schildkröte|Turtle', {
    hp: 10, w: 0.5, h: 0.45, v: 0.7, wo: 'wiese', bi: [14], g: 6, d: ['panzer', 1, 'seegras', 2],
  });
  mob('delfin', 'Delfin|Dolphin', {
    hp: 5, w: 0.55, h: 0.6, v: 4.6, art: 'schwimm', wo: 'wasser', bi: [18, 19, 38], g: 3, d: ['fisch', 1],
  });
  mob('lachs', 'Lachs|Salmon', {
    hp: 2, w: 0.35, h: 0.4, v: 2.2, art: 'schwimm', wo: 'wasser', bi: [15, 18, 38], g: 5, d: ['fisch', 1],
  });
  mob('tropenfisch', 'Tropenfisch|Tropical Fish', {
    hp: 2, w: 0.22, h: 0.35, v: 2.2, art: 'schwimm', wo: 'wasser', bi: [19], g: 9, d: ['fisch', 1],
  });
  mob('kugelfisch', 'Kugelfisch|Pufferfish', {
    hp: 2, w: 0.3, h: 0.5, v: 1, dmg: 1, art: 'schwimm', feind: 2, wo: 'wasser', bi: [18, 19], g: 2, d: ['fisch', 1],
  });
  mob('leuchttinte', 'Leuchttintenfisch|Glow Squid', {
    hp: 4, h: 0.8, v: 1.2, art: 'schwimm', wo: 'wasser', bi: [38], g: 4, d: ['glutstaub', 2, 'tinte', 1],
  });
  mob('axolotl', 'Axolotl|Axolotl', {
    hp: 5, w: 0.35, h: 0.4, v: 1.8, wo: 'hoehle', bi: [27], g: 12, d: ['tonball', 1],
  });
  mob('dorfbewohner', 'Dorfbewohner|Villager', {
    hp: 8, w: 0.3, h: 1.85, v: 1.3, ort: ['dorf'], wo: 'nie', g: 3, d: ['brot', 1],
  });
  mob('eisengolem', 'Eisengolem|Iron Golem', {
    hp: 40, w: 0.6, h: 2.6, v: 2.4, dmg: 4, feind: 2, ort: ['dorf'], wo: 'nie', g: 1, d: ['eisen', 4, 'mohn', 1],
  });
  mob('pluenderer', 'Plünderer|Pillager', {
    hp: 10, w: 0.3, h: 1.85, v: 2.2, dmg: 1.5, feind: 1, schuss: 'pfeil', ort: ['posten', 'anwesen'], wo: 'nie', g: 5,
    d: ['smaragd', 1, 'faden', 2],
  });
  mob('diener', 'Diener|Vindicator', {
    hp: 10, w: 0.3, h: 1.85, v: 3.1, dmg: 3, feind: 1, ort: ['anwesen'], wo: 'nie', g: 5, d: ['smaragd', 2],
  });
  mob('phantom', 'Phantom|Phantom', {
    hp: 8, w: 0.7, h: 0.5, v: 5, dmg: 1.5, art: 'flug', feind: 1, wo: 'nacht', g: 1, d: ['phantomhaut', 2],
  });
  mob('streuner', 'Streuner|Stray', {
    hp: 6, w: 0.28, h: 1.8, v: 2, dmg: 1.5, feind: 1, schuss: 'pfeil', wo: 'nacht', bi: [11, 15, 32, 33], g: 6,
    d: ['knochenI', 3],
  });
  mob('moorskelett', 'Moorskelett|Bogged', {
    hp: 6, w: 0.28, h: 1.8, v: 1.9, dmg: 1.5, feind: 1, schuss: 'pfeil', wo: 'nacht', bi: [6, 37], g: 6,
    d: ['knochenI', 2, 'pilzBraun', 1],
  });
  mob('hoehlenspinne', 'Höhlenspinne|Cave Spider', {
    hp: 5, w: 0.4, h: 0.5, v: 3.8, dmg: 1.5, feind: 1, klettert: 1, ort: ['mine'], wo: 'nie', g: 5, d: ['faden', 2],
  });
  mob('silberfisch', 'Silberfischchen|Silverfish', {
    hp: 3, w: 0.25, h: 0.3, v: 3.4, dmg: 0.5, feind: 1, ort: ['feste'], wo: 'nie', g: 5, d: ['bruch', 1],
  });
  mob('endermite', 'Endermite|Endermite', {
    hp: 3, w: 0.2, h: 0.3, v: 3, dmg: 1, feind: 1, wo: 'ende', g: 1, d: ['perle', 1],
  });
  mob('shulker', 'Shulker|Shulker', {
    hp: 12, w: 0.5, h: 1, v: 0, dmg: 1, art: 'fest', feind: 1, schuss: 'schwebe', ort: ['endstadt'], wo: 'nie', g: 9,
    d: ['schale', 1],
  });
  mob('piglin', 'Piglin|Piglin', {
    hp: 7, w: 0.3, h: 1.85, v: 2.6, dmg: 2, feind: 2, wo: 'glut', bi: [20, 22], g: 4, d: ['gold', 2, 'piglinkopf', 1],
  });
  mob('zpiglin', 'Zombifizierter Piglin|Zombified Piglin', {
    hp: 8, w: 0.3, h: 1.85, v: 2.4, dmg: 2, feind: 2, wo: 'glut', g: 4, d: ['gold', 1, 'fleisch', 1],
  });
  mob('hoglin', 'Hoglin|Hoglin', {
    hp: 14, w: 0.6, h: 1.3, v: 2.8, dmg: 2.5, feind: 1, wo: 'glut', bi: [22], g: 5, d: ['fleisch', 3, 'leder', 1],
  });
  mob('schreiter', 'Schreiter|Strider', { hp: 8, w: 0.45, h: 1.7, v: 1.4, wo: 'glut', g: 3, d: ['faden', 3] });
  mob('tiefwaechter', 'Tiefseewächter|Guardian', {
    hp: 12, w: 0.45, h: 0.85, v: 2, dmg: 1.5, art: 'schwimm', feind: 1, schuss: 'strahl', ort: ['monument'], wo: 'nie',
    g: 8, d: ['scherbe', 3, 'prismak', 2],
  });
  mob('knarz', 'Knarz|Creaking', {
    hp: 12, w: 0.35, h: 2.6, v: 3.6, dmg: 2, feind: 1, wo: 'nacht', bi: [40], g: 9, d: ['harz', 3],
  });
  mob('guerteltier', 'Gürteltier|Armadillo', {
    hp: 5, w: 0.35, h: 0.55, v: 1.4, wo: 'wiese', bi: [7, 39], g: 4, d: ['schuppe', 1],
  });
  mob('schnueffler', 'Schnüffler|Sniffer', {
    hp: 8, w: 0.85, h: 1.5, v: 0.9, wo: 'wiese', bi: [4, 17, 31], g: 1, d: ['fackellilie', 1, 'kannen', 1],
  });
  mob('brise', 'Brise|Breeze', {
    hp: 12, w: 0.3, h: 1.6, v: 3.4, dmg: 1.5, art: 'huepf', feind: 1, schuss: 'wind', ort: ['kammer'], wo: 'nie', g: 3,
    d: ['windkugel', 4],
  });
  mob('drache', 'Enderdrache|Ender Dragon', {
    hp: 200, w: 2.4, h: 2.2, v: 12, dmg: 3, art: 'drache', feind: 1, boss: 1, wo: 'nie', m: -1,
    d: ['diamant', 8, 'erfahrung', 12],
  });
  mob('kristallE', 'Endkristall|End Crystal', {
    hp: 1, w: 0.5, h: 1.2, v: 0, art: 'fest', wo: 'nie', m: -1, ding: 1, d: [],
  });
  for (const [k, s, v, dmg] of [
    ['pfeil', 'Pfeil|Arrow', 11, 1.5], ['trank', 'Trank|Potion', 7, 1.5], ['feuerball', 'Feuerball|Fireball', 6, 2],
    ['schall', 'Schallwelle|Sonic Boom', 9, 3], ['spucke', 'Spucke|Spit', 7, 0.5],
    ['schwebe', 'Shulkergeschoss|Shulker Bullet', 4, 1], ['strahl', 'Wasserstrahl|Water Beam', 13, 1.5],
    ['wind', 'Windstoß|Wind Burst', 8, 1.5], ['drachenfeuer', 'Drachenfeuer|Dragon Fireball', 9, 2.5],
    ['atem', 'Drachenatem|Dragon’s Breath', 7, 1],
  ])
    mob(k, s, { hp: 1, w: 0.12, h: 0.24, v, dmg, gesch: 1, wo: 'nie', d: [] });
  for (const m of Object.values(MOB)) {
    const l = [];
    for (let i = 0; i < m.d.length; i += 2) l.push([ID[m.d[i]], m.d[i + 1]]);
    m.d = l;
  }
  return { MOB };
})();
