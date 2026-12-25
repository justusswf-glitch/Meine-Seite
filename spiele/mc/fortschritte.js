'use strict';
/* „Meine Kraft“: jede Welt hat ihre eigenen, wie im Original.
   Läuft nur im Browser. */
MC.fortschritte = (() => {
  const { B, ID, STAMM } = MC.bloecke;
  const { MOB } = MC.tiere;
  const { BIOM } = MC.landschaften;
  const { kennt } = MC.zaehlen;
  const { ARTEN, frei } = MC.ziele;

  /* ---------- Fortschritte: jede Welt hat ihre eigenen, wie im Original ----------
     Kennung, Reiter, Bild, Name, Aufgabe (deutsch|englisch) und wann es geschafft ist. g.tat zählt, was sonst nirgends
     steht. */
  const hat = (...l) => l.some(k => MC.g.got[ID[k]] > 0),
    tat = k => MC.g.tat[k] || 0,
    wzAb = (k, n) => !frei() && MC.g.wz[k] >= n,
    besiegtHat = k => (MC.g.bes[k] || 0) > 0,
    tue = k => {
      const { g } = MC;
      g.tat[k] = (g.tat[k] || 0) + 1;
      g.dirty = true;
    },
    gesehen = (...l) => l.some(k => tat('s_' + k) > 0),
    ESSEN = B.map((_, n) => n).filter(n => B[n] && B[n].iss),
    FREUND = ARTEN.filter(k => !MOB[k].feind && !MOB[k].gesch && !MOB[k].ding),
    FEINDE = ARTEN.filter(k => MOB[k].feind === 1 && !MOB[k].gesch);
  const alleBio = l => l.every(i => kennt(MC.g, 'bio', i)),
    OBEN = BIOM.map((_, i) => i).filter(i => i < 20 || i > 29),
    BAUTEN = [
      'dorf', 'pyramide', 'tempel', 'iglu', 'dschungel', 'huette', 'posten', 'anwesen', 'monument', 'portal', 'ruine',
      'wrack', 'brunnen', 'kerker', 'mine', 'festung', 'bastion', 'kammer', 'stadt', 'geode', 'fossil', 'feste',
      'endstadt',
    ];
  const REITER = ['Minecraft', 'Unterwelt', 'Das Ende', 'Abenteuer', 'Landleben', 'Technik'],
    FORT = [
      [
        'bank',
        0,
        'werkbank',
        'Minecraft|Minecraft',
        'Bau eine Werkbank: das Herz des Spiels.|Build a crafting table: the heart of the game.',
        () => hat('werkbank'),
      ],
      ['stein', 0, 3, 'Steinzeit|Stone Age', 'Bau Stein ab.|Mine some stone.', () => MC.g.got[3] > 0],
      [
        'steinhacke',
        0,
        ['pick', 2],
        'Technischer Fortschritt|Getting an Upgrade',
        'Stell eine bessere Spitzhacke her.|Craft a better pickaxe.',
        () => wzAb('pick', 2),
      ],
      [
        'eisen',
        0,
        'eisen',
        'Eisenhart|Acquire Hardware',
        'Schmilz einen Eisenbarren.|Smelt an iron ingot.',
        () => hat('eisen'),
      ],
      [
        'ruest',
        0,
        ['ruest', 1],
        'Rüste dich!|Suit Up',
        'Schütz dich mit einer Rüstung.|Protect yourself with armor.',
        () => wzAb('ruest', 1),
      ],
      [
        'lava',
        0,
        'lavaeimer',
        'Jetzt wird’s heiß|Hot Stuff',
        'Füll einen Eimer mit Lava.|Fill a bucket with lava.',
        () => hat('lavaeimer'),
      ],
      [
        'eisenhacke',
        0,
        ['pick', 3],
        'Ist das nicht Eisen?|Isn’t It Iron Pick',
        'Stell eine Eisenspitzhacke her.|Craft an iron pickaxe.',
        () => wzAb('pick', 3),
      ],
      [
        'obsidian',
        0,
        'obsidian',
        'Eiskübelherausforderung|Ice Bucket Challenge',
        'Bau einen Block Obsidian ab.|Mine a block of obsidian.',
        () => hat('obsidian'),
      ],
      ['diamant', 0, 'diamant', 'Diamanten!|Diamonds!', 'Finde einen Diamanten.|Find a diamond.', () => hat('diamant')],
      [
        'diaruest',
        0,
        ['ruest', 4],
        'Diamanten für dich|Cover Me with Diamonds',
        'Trag eine Diamantrüstung.|Wear diamond armor.',
        () => wzAb('ruest', 4),
      ],
      [
        'zauber',
        0,
        'zaubertisch',
        'Verzauberer|Enchanter',
        'Verzaubere etwas am Zaubertisch.|Enchant something at an enchanting table.',
        () => tat('zauber') > 0,
      ],
      [
        'zauber30',
        0,
        'regal',
        'Große Magie|High Magic',
        'Verzaubere etwas mit dem dritten Angebot und 15 Bücherregalen.|Enchant something with the third offer and 15 bookshelves.',
        () => tat('zauber30') > 0,
      ],
      [
        'tiefer',
        0,
        'netherrack',
        'Wir müssen noch tiefer|We Need to Go Deeper',
        'Grab dich bis in die Unterwelt.|Dig your way into the Nether.',
        () => tat('unten') > 0,
      ],
      [
        'auge',
        0,
        'auge',
        'Adlerauge|Eye Spy',
        'Finde eine Festung mit Endportal.|Find a stronghold with an End portal.',
        () => tat('o_feste') > 0,
      ],
      [
        'ende0',
        0,
        'rahmen1',
        'Das Ende?|The End?',
        'Betritt das Endportal.|Enter the End portal.',
        () => tat('ende') > 0,
      ],
      [
        'festung',
        1,
        'netherz',
        'Eine schreckliche Festung|A Terrible Fortress',
        'Finde eine Netherfestung.|Find a Nether fortress.',
        () => tat('o_festung') > 0,
      ],
      [
        'bastion',
        1,
        'goldschwarz',
        'Das waren noch Zeiten|Those Were the Days',
        'Betritt eine Bastionsruine.|Enter a bastion remnant.',
        () => tat('o_bastion') > 0,
      ],
      [
        'rute',
        1,
        'rute',
        'Spiel mit dem Feuer|Into Fire',
        'Nimm einer Lohe ihre Rute ab.|Relieve a blaze of its rod.',
        () => hat('rute'),
      ],
      [
        'ghast',
        1,
        'traene',
        'Zurück zum Absender|Return to Sender',
        'Besiege einen Ghast.|Defeat a ghast.',
        () => besiegtHat('ghast'),
      ],
      [
        'kopf',
        1,
        'witherkopf',
        'Gruseliges Skelett|Spooky Scary Skeleton',
        'Erbeute den Schädel eines Witherskeletts.|Obtain a wither skeleton’s skull.',
        () => hat('witherkopf'),
      ],
      [
        'wein',
        1,
        'weinobsidian',
        'Wer schneidet hier Zwiebeln?|Who Is Cutting Onions?',
        'Hol dir weinenden Obsidian.|Obtain crying obsidian.',
        () => hat('weinobsidian'),
      ],
      [
        'schrott',
        1,
        'schrott',
        'Tief versteckt|Hidden in the Depths',
        'Finde antiken Schrott.|Find ancient debris.',
        () => hat('schrott'),
      ],
      [
        'netherit',
        1,
        ['ruest', 5],
        'Bedeck mich mit Trümmern|Cover Me in Debris',
        'Trag eine Netheritrüstung.|Wear netherite armor.',
        () => wzAb('ruest', 5),
      ],
      [
        'urlaub',
        1,
        'seelensand',
        'Heiße Urlaubsziele|Hot Tourist Destinations',
        'Besuch alle fünf Landschaften der Unterwelt.|Visit all five Nether biomes.',
        () => alleBio([20, 21, 22, 23, 24]),
      ],
      [
        'altar',
        1,
        'altar',
        'Herr der Tiefe|Master of the Deep',
        'Besiege den Wächter der Unterwelt.|Defeat the Warden of the Nether.',
        () => besiegtHat('waechter'),
      ],
      [
        'ende',
        2,
        'endstein',
        'Das Ende|The End',
        'Setz einen Fuß auf die Insel im Nichts.|Set foot on the island in the void.',
        () => tat('ende') > 0,
      ],
      [
        'kristalle',
        2,
        'endkristall',
        'Lichter aus|Lights Out',
        'Zerstöre alle acht Endkristalle.|Destroy all eight End crystals.',
        () => (MC.g.bes.kristallE || 0) >= 8,
      ],
      [
        'drache',
        2,
        'drachenkopf',
        'Befreie das Ende|Free the End',
        'Besiege den Enderdrachen. Viel Glück!|Defeat the ender dragon. Good luck!',
        () => besiegtHat('drache'),
      ],
      [
        'ei',
        2,
        'drachenei',
        'Die nächste Generation|The Next Generation',
        'Nimm das Drachenei mit.|Take the dragon egg with you.',
        () => hat('drachenei'),
      ],
      [
        'transit',
        2,
        'transit',
        'Ferner Kurzurlaub|Remote Getaway',
        'Entkomme von der Insel.|Escape the island.',
        () => tat('transit') > 0,
      ],
      [
        'stadt',
        2,
        'purpur',
        'Die Stadt am Ende des Spiels|The City at the End of the Game',
        'Geh ruhig rein, was soll schon passieren?|Go on in, what could happen?',
        () => tat('o_endstadt') > 0,
      ],
      [
        'schwebe',
        2,
        'schale',
        'Tolle Aussicht von hier oben|Great View From Up Here',
        'Lass dich vom Geschoss eines Shulkers in die Luft heben.|Let a shulker’s bullet lift you into the air.',
        () => tat('schwebe') > 0,
      ],
      [
        'wieder',
        2,
        'glas',
        'Das Ende … schon wieder …|The End... Again...',
        'Ruf den Enderdrachen mit einem Endkristall zurück.|Bring the ender dragon back with an End crystal.',
        () => tat('wieder') > 0,
      ],
      [
        'aben',
        3,
        ['schwert', 1],
        'Abenteuer|Adventure',
        'Besiege ein Tier oder werde selbst besiegt.|Defeat a creature, or be defeated.',
        () => tat('tot') > 0 || Object.keys(MC.g.bes).some(k => k !== 'ruf'),
      ],
      [
        'jagd',
        3,
        ['schwert', 3],
        'Monsterjäger|Monster Hunter',
        'Besiege ein Monster.|Defeat a hostile monster.',
        () => FEINDE.some(besiegtHat),
      ],
      [
        'jagd15',
        3,
        ['schwert', 4],
        'Großwildjagd der Nacht|Hunter of the Night',
        'Besiege 15 verschiedene Monster.|Defeat 15 different monsters.',
        () => FEINDE.filter(besiegtHat).length >= 15,
      ],
      [
        'jagdalle',
        3,
        ['schwert', 5],
        'Monster gejagt|Monsters Hunted',
        'Besiege jedes Monster, das es gibt.|Defeat every monster there is.',
        () => FEINDE.every(besiegtHat),
      ],
      ['bett', 3, 'bett', 'Süße Träume|Sweet Dreams', 'Schlaf in einem Bett.|Sleep in a bed.', () => tat('schlaf') > 0],
      [
        'zeit',
        3,
        'schneegras',
        'Abenteuerzeit|Adventuring Time',
        'Entdecke jede Landschaft an der Oberfläche.|Discover every surface biome.',
        () => alleBio(OBEN),
      ],
      [
        'sturz',
        3,
        'heu',
        'Höhlen und Klippen|Caves & Cliffs',
        'Fall 30 Blöcke tief und überlebe.|Fall 30 blocks and survive.',
        () => tat('sturz') > 0,
      ],
      [
        'pluender',
        3,
        'smaragd',
        'Wer ist jetzt der Plünderer?|Who’s the Pillager Now?',
        'Besiege einen Plünderer.|Defeat a pillager.',
        () => besiegtHat('pluenderer'),
      ],
      [
        'pruefung',
        3,
        'birne',
        'Prüfung bestanden|Minecraft: Trial(s) Edition',
        'Betritt eine Prüfkammer.|Enter a trial chamber.',
        () => tat('o_kammer') > 0,
      ],
      [
        'wind',
        3,
        'windkugel',
        'Wer braucht schon Raketen?|Who Needs Rockets?',
        'Schleuder dich mit einer Windkugel in die Luft.|Launch yourself into the air with a wind charge.',
        () => tat('wind') > 0,
      ],
      [
        'leise',
        3,
        'sculk',
        'Ganz leise|Sneak 100',
        'Betritt eine antike Stadt.|Enter an ancient city.',
        () => tat('o_stadt') > 0,
      ],
      [
        'kaefig',
        3,
        'spawner',
        'Käfig auf|Cage Breaker',
        'Bau einen Monsterspawner ab.|Break a monster spawner.',
        () => tat('kaefigweg') > 0,
      ],
      [
        'herz',
        3,
        'knarzherz',
        'Herzverpflanzung|Heart Transplanter',
        'Hol dir ein Knarzherz aus dem blassen Garten.|Take a creaking heart from the pale garden.',
        () => hat('knarzherz'),
      ],
      [
        'welt',
        3,
        'kompost',
        'Weltenbummler|Globetrotter',
        'Besuch 12 verschiedene Arten von Bauwerken.|Visit 12 different kinds of structures.',
        () => BAUTEN.filter(k => tat('o_' + k)).length >= 12,
      ],
      ['land', 4, 'brot', 'Landleben|Husbandry', 'Iss etwas.|Eat something.', () => ESSEN.some(n => tat('i_' + n))],
      [
        'saat',
        4,
        'samen',
        'Ein Platz zum Säen|A Seedy Place',
        'Pflanz etwas an und sieh ihm beim Wachsen zu.|Plant a seed and watch it grow.',
        () => tat('saat') > 0,
      ],
      [
        'ernte',
        4,
        'weizen',
        'Erntedank|Harvest Festival',
        'Ernte 40 reife Pflanzen.|Harvest 40 ripe crops.',
        () => tat('ernte') >= 40,
      ],
      [
        'satt',
        4,
        'steak',
        'Ausgewogene Ernährung|A Balanced Diet',
        'Iss alles, was essbar ist, auch wenn es dir nicht guttut.|Eat everything that is edible, even if it’s not good for you.',
        () => ESSEN.every(n => tat('i_' + n)),
      ],
      [
        'schaufel',
        4,
        ['schaufel', 5],
        'Echte Hingabe|Serious Dedication',
        'Mach aus Netherit eine Schaufel und denk über dein Leben nach.|Turn netherite into a shovel, then reflect on your life choices.',
        () => wzAb('schaufel', 5),
      ],
      [
        'biene',
        4,
        'wabe',
        'Bienenflüsterer|Bee Our Guest',
        'Hol dir eine Honigwabe.|Get some honeycomb.',
        () => hat('wabe'),
      ],
      ['fisch', 4, 'fisch', 'Petri Heil|Fishy Business', 'Fang einen Fisch.|Catch a fish.', () => hat('fisch')],
      [
        'holz',
        4,
        1,
        'Baumkunde|Tree Expert',
        'Sammle zehn verschiedene Holzarten.|Collect ten different kinds of wood.',
        () => STAMM.filter(n => MC.g.got[n] > 0).length >= 10,
      ],
      [
        'axolotl',
        4,
        'tonball',
        'Niedlichster Räuber|The Cutest Predator',
        'Finde einen Axolotl in den üppigen Höhlen.|Find an axolotl in the lush caves.',
        () => gesehen('axolotl'),
      ],
      [
        'schnueff',
        4,
        'fackellilie',
        'Riecht interessant|Smells Interesting',
        'Begegne einem Schnüffler.|Meet a sniffer.',
        () => gesehen('schnueffler'),
      ],
      [
        'zoo',
        4,
        'mohn',
        'Zoobesuch|Two by Two',
        'Begegne 20 verschiedenen friedlichen Tieren.|Meet 20 different peaceful animals.',
        () => FREUND.filter(k => tat('s_' + k)).length >= 20,
      ],
      [
        'strom',
        5,
        'redstone',
        'Unter Strom|Live Wire',
        'Verleg eine Redstoneleitung.|Lay redstone wire.',
        () => tat('leitung') > 0,
      ],
      [
        'kolben',
        5,
        'kolben',
        'Voll auf Zack|Full Steam',
        'Lass einen Kolben arbeiten.|Get a piston to work.',
        () => tat('kolben') > 0,
      ],
      [
        'sesam',
        5,
        'eisentuer',
        'Sesam, öffne dich|Open Sesame',
        'Öffne eine Eisentür mit Redstone.|Open an iron door with redstone.',
        () => tat('eisentuer') > 0,
      ],
      [
        'schuss',
        5,
        'spender',
        'Selbstschuss|Automatic Fire',
        'Lass einen Spender schießen.|Make a dispenser fire.',
        () => tat('spender') > 0,
      ],
      [
        'musik',
        5,
        'platten',
        'Klang der Musik|Sound of Music',
        'Spiel auf einer Bergwiese eine Platte ab. Jede andere Wiese geht auch.|Play a record in the meadows. Any other place works too.',
        () => tat('platte') > 0,
      ],
      [
        'note',
        5,
        'noten',
        'Eigene Melodie|A Tune of Your Own',
        'Stimm einen Notenblock.|Tune a note block.',
        () => tat('note') > 0,
      ],
      ['bumm', 5, 'tnt', 'Mit einem Knall|With a Bang', 'Zünde TNT.|Ignite TNT.', () => tat('tnt') > 0],
      [
        'kette',
        5,
        'verst',
        'Fernzünder|Remote Control',
        'Zünde TNT mit Redstone.|Ignite TNT with redstone.',
        () => tat('kette') > 0,
      ],
    ];
  for (const f of FORT) {
    const [a, b] = f[3].split('|'), [c, d] = f[4].split('|');
    f[3] = a;
    f[4] = c;
    if (typeof SPRACHE !== 'undefined') {
      SPRACHE.dazu(a, b);
      SPRACHE.dazu(c, d);
    }
  }
  /* Nur diese Zähler werden aus einem gespeicherten Stand übernommen */
  const TATEN = new Set([
    'zauber',
    'zauber30',
    'unten',
    'ende',
    'transit',
    'schwebe',
    'wieder',
    'tot',
    'schlaf',
    'sturz',
    'wind',
    'kaefigweg',
    'saat',
    'ernte',
    'leitung',
    'kolben',
    'eisentuer',
    'spender',
    'platte',
    'note',
    'tnt',
    'kette',
    ...BAUTEN.map(k => 'o_' + k),
    ...ESSEN.map(n => 'i_' + n),
    ...FREUND.map(k => 's_' + k),
  ]);
  const fertige = () => FORT.filter(f => MC.g.adv[f[0]]).length;
  function fortschritt() {
    const { g } = MC;
    const l = FORT.filter(f => !g.adv[f[0]] && f[5]());
    if (!l.length) {
      g.alteste = false;
      return;
    }
    for (const f of l) g.adv[f[0]] = 1;
    g.dirty = true;
    MC.figur.laut('fortschritt');
    // eine Welt von früher: nicht alles einzeln melden
    if (g.alteste) {
      g.alteste = false;
      MC.anzeige.toast(l.length + ' Fortschritte schon geschafft');
      return;
    }
    MC.figur.xp(5 * l.length);
    for (const f of l) MC.anzeige.toast('Fortschritt: ' + f[3]);
  }
  return { tat, tue, REITER, FORT, TATEN, fertige, fortschritt };
})();
