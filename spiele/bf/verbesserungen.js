'use strict';
/* „Stellung halten“: die Karten zwischen den Wellen. Tabelle, Kombos, Auslosen, Nehmen und die Vorschau auf die nächste
   Welle.
   Läuft auch auf dem Server. */
BF.verbesserungen = (() => {
  const { ART, EVT } = BF.werte;
  const { MENGE, lv, lb } = BF.stand;
  const { punkte } = BF.treffer;
  const { plan } = BF.wellen;

  /* ---------- Verbesserungen ----------
     art: n normal, r Risiko (ab Welle 3, höchstens eine pro Auswahl, jede nur einmal), k Kombo (kommt zuerst), s
     stapelbar (bis Stufe 5, füllt auf).
     b: gilt für die gemeinsame Basis statt fürs eigene Geschütz. Im Koop merkt sich jedes Geschütz trotzdem, was es
     selbst genommen hat (für die Kombos).
     AUS: aus welchen zwei Verbesserungen eine Kombo entsteht. Verbesserungen ohne eigenen Wert in neuTu wirken über lv
     und lb, also über ihre Stufe. */
  const M = (id, art, b, name, text, ok, an, icon) => ({ id, art, b, name, text, ok, an, icon });
  const AUS = {
      gatling: ['twin', 'fast'], kette: ['burst', 'emp'], stoer: ['dmg', 'jam'], lanze: ['durch', 'cool'],
      echo: ['lader', 'emp'], nova: ['krit', 'burst'], phoenix: ['not', 'regen'], bruch: ['jagd', 'schwung'],
    },
    reif = id => u => !lv(u, id) && AUS[id].every(x => lv(u, x) > 0);
  const MOD = [
    M(
      'twin',
      'n',
      0,
      'Doppelrohr',
      'Zwei Schüsse auf einmal',
      u => !u.twin,
      u => {
        u.twin = 1;
      },
      'M7 20V5M17 20V5M4 5h6M14 5h6'
    ),
    M(
      'cool',
      'n',
      0,
      'Kühlrippen',
      'Das Rohr erhitzt sich 30 % langsamer',
      u => lv(u, 'cool') < 3,
      u => {
        u.heatK *= 0.7;
      },
      'M12 3v18M4 7l16 10M20 7L4 17'
    ),
    M(
      'fast',
      'n',
      0,
      'Schnellfeuer',
      '22 % mehr Schüsse pro Sekunde',
      u => lv(u, 'fast') < 2,
      u => {
        u.rate *= 1.22;
      },
      'M4 6l7 6-7 6M12 6l7 6-7 6'
    ),
    M(
      'dmg',
      'n',
      0,
      'Fokuslinse',
      'Jeder Schuss macht 1 Schaden mehr',
      u => lv(u, 'dmg') < 2,
      u => {
        u.dmg++;
      },
      'M12 7a5 5 0 1 0 .01 0M12 1v4M12 19v4M1 12h4M19 12h4'
    ),
    M(
      'burst',
      'n',
      0,
      'Splitter',
      'Abschüsse beschädigen Gegner daneben',
      u => !u.burst,
      u => {
        u.burst = 1;
      },
      'M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M19 19l-4-4M19 5l-4 4M5 19l4-4'
    ),
    M(
      'durch',
      'n',
      0,
      'Durchschuss',
      'Deine Schüsse fliegen durch den ersten Gegner hindurch',
      u => !u.pi,
      u => {
        u.pi = 1;
      },
      'M2 12h20M17 7l5 5-5 5M8 6v12M12 8v8'
    ),
    M(
      'lader',
      'n',
      0,
      'Ladespule',
      'Deine Fähigkeit lädt 25 % schneller',
      u => lv(u, 'lader') < 2,
      u => {
        u.fk *= 0.75;
      },
      'M6 4h12M6 20h12M8 4c0 5 8 5 8 8s-8 3-8 8M16 4c0 5-8 5-8 8s8 3 8 8'
    ),
    M(
      'vorrat',
      'n',
      1,
      'Kapselverstärker',
      'Kapseln wirken doppelt so stark',
      () => !BF.g.dop,
      () => {
        BF.g.dop = 1;
      },
      'M9 3h6l4 9-4 9H9L5 12zM9 12h6M12 9v6'
    ),
    M(
      'fix',
      'n',
      1,
      'Reparatur',
      'Schild sofort um 45 aufladen',
      () => BF.g.hp < 85,
      () => {
        const { g } = BF;
        g.hp = Math.min(100, g.hp + 45);
      },
      'M12 4v16M4 12h16'
    ),
    M(
      'jam',
      'n',
      1,
      'Störsender',
      'Feindliche Schüsse fliegen 25 % langsamer',
      () => BF.g.slow > 0.5,
      () => {
        BF.g.slow *= 0.75;
      },
      'M3 12h4l2-7 4 14 3-10 2 3h3'
    ),
    M(
      'emp',
      'n',
      1,
      'EMP-Spule',
      'Der EMP lädt 35 % schneller',
      () => BF.g.empMax > 6,
      () => {
        BF.g.empMax *= 0.65;
      },
      'M13 2L5 14h6l-1 8 9-13h-6z'
    ),
    M(
      'regen',
      'n',
      1,
      'Generator',
      'Der Schild lädt sich langsam von selbst auf',
      () => BF.g.regen < 1.8,
      () => {
        BF.g.regen += 0.9;
      },
      'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'
    ),
    M(
      'krit',
      'n',
      0,
      'Schwachstelle',
      'Jeder fünfte Treffer ist kritisch: dreifacher Schaden',
      u => !lv(u, 'krit'),
      () => {},
      'M12 2v5M12 17v5M2 12h5M17 12h5M12 8l1.200 2.800L16 12l-2.800 1.200L12 16l-1.200-2.800L8 12l2.800-1.200z'
    ),
    M(
      'frost',
      'n',
      0,
      'Frostgeschosse',
      'Getroffene Drohnen fliegen und feuern 2 Sekunden lang halb so schnell',
      u => !lv(u, 'frost'),
      () => {},
      'M12 2v20M4 7l16 10M20 7 4 17M9 3l3 3 3-3M9 21l3-3 3 3'
    ),
    M(
      'konter',
      'n',
      0,
      'Konterfeuer',
      'Jeder Schuss, den du abfängst, springt mit 2 Schaden auf die nächste Drohne über',
      u => !lv(u, 'konter'),
      () => {},
      'M3 12h11M10 7l5 5-5 5M21 5v14M18 8v8'
    ),
    M(
      'jagd',
      'n',
      0,
      'Großwildjäger',
      '50 % mehr Schaden an Bossen und Kolossen',
      u => !lv(u, 'jagd'),
      () => {},
      'M12 3a9 9 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0M12 1v4M12 19v4M1 12h4M19 12h4'
    ),
    M(
      'schwung',
      'n',
      0,
      'Schwungrad',
      'Trifft ein Railgun-Schuss mindestens 3 Gegner, ist sie nach einer Sekunde wieder bereit',
      u => !lv(u, 'schwung'),
      () => {},
      'M12 3a9 9 0 1 1-8 5M4 3v5h5M12 8v4l3 2'
    ),
    M(
      'mag',
      'n',
      1,
      'Magnetfeld',
      'Kapseln gehen nicht mehr verloren: Was unten ankommt, wird eingesammelt',
      () => !lb('mag'),
      () => {},
      'M5 4v8a7 7 0 0 0 14 0V4h-4v8a3 3 0 0 1-6 0V4zM5 8h4M15 8h4'
    ),
    M(
      'rec',
      'n',
      1,
      'Recycling',
      'Jeder zehnte Abschuss lädt den Schild um 3 auf',
      () => lb('rec') < 2,
      () => {},
      'M8 6l4-4 4 7M12 2 7 11M4 13l-1 6h8M3 19l5-8M20 13l1 6h-6M15 22v-6'
    ),
    M(
      'feld',
      'n',
      1,
      'Abwehrfeld',
      'Der erste Treffer jeder Welle prallt am Schild ab',
      () => lb('feld') < 2,
      () => {},
      'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8 12l3 3 5-6'
    ),
    M(
      'not',
      'n',
      1,
      'Letzte Reserve',
      'Fällt der Schild auf null, springt er einmal auf 30 zurück',
      () => !lb('not'),
      () => {},
      'M12 21C5 16 3 12 3 8a4 4 0 0 1 9-2 4 4 0 0 1 9 2c0 4-2 8-9 13zM7 11h3l1-3 2 6 1-3h3'
    ),
    M(
      'over',
      'r',
      0,
      'Überladung',
      '2 Schaden mehr pro Schuss. Dafür heizt das Rohr doppelt so schnell.',
      u => !u.over,
      u => {
        u.over = 1;
        u.dmg += 2;
      },
      'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 3 2 0-2-1-4 0-6z'
    ),
    M(
      'glas',
      'r',
      0,
      'Glaskanone',
      '1 Schaden mehr pro Schuss. Dafür dauert Überhitzen doppelt so lang.',
      u => !u.glas,
      u => {
        u.glas = 1;
        u.dmg++;
      },
      'M12 3 20 10 12 21 4 10zM12 3v6l-3 3 4 3-1 6'
    ),
    M(
      'turbo',
      'r',
      0,
      'Turbolader',
      '40 % mehr Schüsse pro Sekunde. Dafür lädt die Railgun doppelt so lang nach.',
      u => !u.turbo,
      u => {
        u.turbo = 1;
        u.rate *= 1.4;
      },
      'M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 10c0-4 1-7 4-7 2 0 2 3 0 5M14 12c4 0 7 1 7 4 0 2-3 2-5 0M12 14c0 4-1 7-4 7-2 0-2-3 0-5M10 12c-4 0-7-1-7-4 0-2 3-2 5 0'
    ),
    M(
      'kurz',
      'r',
      0,
      'Kurzschluss',
      'Deine Fähigkeit lädt 45 % schneller. Dafür heizt jeder Einsatz das Rohr zur Hälfte auf.',
      u => !u.kurz,
      u => {
        u.kurz = 1;
        u.fk *= 0.55;
      },
      'M4 12h5l2-7 3 14 2-7h4M19 4l-2 4h3l-2 4'
    ),
    M(
      'wut',
      'r',
      0,
      'Berserker',
      'Unter halbem Schild schießt du 50 % schneller. Dafür heizt das Rohr immer 20 % mehr.',
      u => !lv(u, 'wut'),
      u => {
        u.heatK *= 1.2;
      },
      'M4 4l5 6-2 1 5 4-2 1 4 5M20 4l-5 6 2 1-5 4M12 2v7'
    ),
    M(
      'spann',
      'r',
      0,
      'Überspannung',
      'Die Railgun macht doppelten Schaden und lädt 30 % schneller. Dafür feuert das Rohr 25 % langsamer.',
      u => !lv(u, 'spann'),
      u => {
        u.rate *= 0.75;
      },
      'M3 20 14 9M12 4l8 8M15 3l6 6M3 14l4 7M8 9l2-5M15 16l5-2'
    ),
    M(
      'gatling',
      'k',
      0,
      'Gatling',
      'Doppelrohr und Schnellfeuer werden eins: Das Rohr dreht beim Feuern bis aufs Doppelte hoch und heizt 25 % weniger.',
      reif('gatling'),
      u => {
        u.gatling = 1;
        BF.g.gatling++;
      },
      'M5 9h14M5 12h14M5 15h14M3 7v10M21 7v10'
    ),
    M(
      'kette',
      'k',
      0,
      'Kettenblitz',
      'Splitter und deine EMP-Spule werden eins: Jeder Abschuss springt auf zwei Drohnen in der Nähe über.',
      reif('kette'),
      u => {
        u.kette = 1;
      },
      'M4 4l6 6-3 2 7 8M14 20l1-6 3 1 2-7'
    ),
    M(
      'stoer',
      'k',
      0,
      'Störfokus',
      'Fokuslinse und dein Störsender werden eins: Deine Schüsse gehen durch die Schilde der Schildträger.',
      reif('stoer'),
      u => {
        u.stoer = 1;
      },
      'M12 3a9 9 0 0 1 0 18M9 12h12M17 8l4 4-4 4'
    ),
    M(
      'lanze',
      'k',
      0,
      'Plasmalanze',
      'Durchschuss und Kühlrippen werden eins: Deine Schüsse durchschlagen alles, auch die Panzerung eines Kolosses.',
      reif('lanze'),
      u => {
        u.lanze = 1;
        u.pi = 9;
      },
      'M3 21 17 7M14 4l6 6M17 7l4-4M6 14l4 4'
    ),
    M(
      'echo',
      'k',
      0,
      'Echo',
      'Ladespule und deine EMP-Spule werden eins: Jeder Einsatz deiner Fähigkeit lädt den EMP zur Hälfte auf.',
      reif('echo'),
      u => {
        u.echo = 1;
      },
      'M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10M4 4a11 11 0 0 0 0 16M20 4a11 11 0 0 1 0 16'
    ),
    M(
      'nova',
      'k',
      0,
      'Nova',
      'Schwachstelle und Splitter werden eins: Kritische Treffer explodieren und treffen alles in der Nähe.',
      reif('nova'),
      () => {},
      'M12 2l2 7 7-2-5 5 5 5-7-2-2 7-2-7-7 2 5-5-5-5 7 2z'
    ),
    M(
      'phoenix',
      'k',
      0,
      'Phönix',
      'Letzte Reserve und dein Generator werden eins: Die Reserve kommt nach jedem Boss zurück und löst einen EMP aus.',
      reif('phoenix'),
      () => {
        BF.g.notW = 0;
      },
      'M12 21c-5-2-6-6-4-10 1 2 2 3 3 3-1-4 1-8 5-11-1 4 3 6 3 11 0 4-3 6-7 7zM3 8l4 3M21 8l-4 3'
    ),
    M(
      'bruch',
      'k',
      0,
      'Sturmbrecher',
      'Großwildjäger und Schwungrad werden eins: Ein Railgun-Treffer lässt einen Boss 2,5 Sekunden lang verstummen.',
      reif('bruch'),
      () => {},
      'M13 2 5 13h5l-2 9 11-13h-6l3-7zM3 4l4 4M21 20l-4-4'
    ),
    M(
      'zelle',
      's',
      1,
      'Verstärkte Zellen',
      'Treffer am Schild machen 10 % weniger Schaden',
      () => lb('zelle') < 5,
      () => {
        BF.g.schildK *= 0.9;
      },
      'M4 7h14v10H4zM18 10h2v4h-2M8 7v10M12 7v10'
    ),
    M(
      'mech',
      's',
      0,
      'Feinmechanik',
      '6 % mehr Schüsse pro Sekunde',
      u => lv(u, 'mech') < 5,
      u => {
        u.rate *= 1.06;
      },
      'M15 3a5 5 0 0 0-4 7l-8 8 3 3 8-8a5 5 0 0 0 7-4l-3 3-3-1-1-3z'
    ),
    M(
      'kond',
      's',
      1,
      'Kondensator',
      'Der EMP lädt 8 % schneller',
      () => lb('kond') < 5,
      () => {
        BF.g.empMax *= 0.92;
      },
      'M2 12h8M14 12h8M10 5v14M14 5v14'
    ),
    M(
      'ziel',
      's',
      0,
      'Zielrechner',
      'Deine Kombo hält 0,6 Sekunden länger',
      u => lv(u, 'ziel') < 5,
      u => {
        u.kz++;
      },
      'M12 4a8 8 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0M12 1v6M12 17v6M1 12h6M17 12h6'
    ),
    M(
      'kuehl',
      's',
      0,
      'Kühlmittel',
      'Das Rohr erhitzt sich 8 % langsamer',
      u => lv(u, 'kuehl') < 5,
      u => {
        u.heatK *= 0.92;
      },
      'M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z'
    ),
  ];
  const MODI = Object.fromEntries(MOD.map(m => [m.id, m]));
  /* Stufe, die eine Karte gerade hätte (für „Stufe n/5“) */
  const stufe = (u, m) => (m.b ? lb(m.id) : lv(u, m.id)) + 1;
  /* Auswahl für Geschütz u. ohne: Basis-Verbesserungen, die im Koop schon ein anderer angeboten bekommt. alt: Karten,
     die beim Neuauslosen nicht wiederkommen. Gleiche Saat, gleiche Karten. */
  function angebot(u, ohne, alt) {
    const { g } = BF;
    const R = zufall(saatAus(g.seed, g.wave, 'l', u.seat, alt ? alt.join() : '')),
      frei = m => m.ok(u) && !(m.b && ohne && ohne.has(m.id)) && !(alt && alt.includes(m.id));
    const mische = l => {
        for (let i = l.length - 1; i > 0; i--) {
          const j = Math.floor(R() * (i + 1));
          [l[i], l[j]] = [l[j], l[i]];
        }
        return l;
      },
      art = a => mische(MOD.filter(m => m.art === a && frei(m)));
    // jedes zweite Mal passt eine Karte zu dem, was man schon hat
    const k = art('k'),
      n = art('n'),
      r = g.wave >= 3 ? art('r') : [],
      s = art('s'),
      l = k.slice(0, 1),
      i = R() < 0.5 ? n.findIndex(m => paare(u, m.id).some(p => p[2])) : -1;
    if (i > 0) n.unshift(...n.splice(i, 1));
    if (r.length && R() < 0.4) l.push(r[0]);
    for (const m of n) if (l.length < 3) l.push(m);
    for (const m of s) if (l.length < 3) l.push(m);
    if (ohne) for (const m of l) if (m.b) ohne.add(m.id);
    return l.map(m => m.id);
  }
  /* Kombos, die mit der Karte id noch möglich sind: [Name der Kombo, Name der anderen Hälfte, hat u die schon?] */
  const paare = (u, id) =>
    Object.keys(AUS)
      .filter(c => AUS[c].includes(id) && !lv(u, c))
      .map(c => {
        const p = AUS[c].find(x => x !== id);
        return [MODI[c].name, MODI[p].name, lv(u, p) > 0];
      });
  /* Neu auslosen: am Anfang einmal, nach jedem Boss einmal mehr. Gibt es nichts anderes mehr, bleibt der Wurf erhalten.
     */
  function neuLos(u, l, ohne) {
    if (!(u.wurf > 0) || !l) return null;
    const n = angebot(u, ohne, l);
    if (!n.length) return null;
    u.wurf--;
    return n;
  }
  /* Karte id für Geschütz u nehmen. Geht sie nicht mehr (im Koop hat vielleicht ein anderer schneller gewählt), gibt es
     300 Punkte. */
  function nimm(u, id) {
    const m = MODI[id];
    if (!m || !m.ok(u)) {
      punkte(u, 300);
      return false;
    }
    m.an(u);
    u.mods[id] = lv(u, id) + 1;
    if (m.b) BF.g.mods[id] = lb(id) + 1;
    return true;
  }
  /* Was in Welle n kommt, für die Vorschau beim Verbessern */
  function vorschau(n) {
    const { g } = BF;
    const P = plan(n, g.seed, MENGE(), g.karte, g.koop);
    if (P.boss)
      return {
        boss: 'Ein Träger mit Begleitschutz', kreuzer: 'Ein Schlachtkreuzer mit Begleitschutz',
        koenigin: 'Eine Schwarmkönigin mit Begleitschutz', festung: 'Eine Sternfestung mit Begleitschutz',
      }[P.boss];
    const z = {};
    for (const [, ty] of P.q) if (ty !== 'stein') z[ty] = (z[ty] || 0) + 1;
    const neu = [
      'koloss', 'stoerer', 'sniper', 'leger', 'heiler', 'schild', 'sturz', 'teiler', 'tarn', 'schwarm', 'bomber',
    ]
      .filter(x => z[x])
      .slice(0, 4)
      .map(x => ART[x][2]);
    return `${Object.values(z).reduce((a, b) => a + b, 0)} Gegner${neu.length ? ', dabei ' + neu.join(', ') : ''}${P.ev ? '. ' + EVT[P.ev][0] + ': ' + EVT[P.ev][1] : ''}`;
  }
  return { MOD, MODI, stufe, angebot, paare, neuLos, nimm, vorschau };
})();
