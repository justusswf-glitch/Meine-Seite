'use strict';
/* „Meine Kraft“: wann welcher Klang spielt, über das Mischpult aus gemeinsam/klang.js.
   Läuft nur im Browser. */
MC.klang = (() => {
  const { ferne, quelle, hertz, einzeln, stereo, puffer, hole, vorrat, pult, regler, zu, sieb } = Snd;
  const { max, min, floor } = Math;
  const { SEE } = MC.werte;
  const { B, ID } = MC.bloecke;
  const { MOB } = MC.tiere;
  const { at, biom } = MC.welt;
  const { ruf, STIMME, SCHUSS } = MC.stimmen;
  const { STOFF, stoffVon, PEGEL, BLOCKART } = MC.material;
  const { TON, BETT } = MC.toene;
  const { INSTR, NOTE, NOKT, STUECK, DUNKEL, ENDEM, KAMPF, PLATTEN, schritt } = MC.musik;

  let P = null, letzte = {}, M = null, pause = 20, platte = null, ohr = null, taub = false, ruht = 0;
  const vogel = { t: 4, h: 14, k: 1 };
  /* Eigene Regler, dahinter ein Filter für den Kopf unter Wasser */
  function an() {
    const q = pult();
    if (!q) return null;
    if (!P || P.c !== q.c) {
      const c = q.c, dumpf = sieb('lowpass', 18000, q.summe);
      P = { c, dumpf, fx: regler(0.95, dumpf), natur: regler(1, dumpf), musik: regler(0, dumpf), hall: q.hall };
      // der Nachhall der Musik hängt hinter ihrem Regler, sonst klingt sie bei 0 % noch nach
      P.musik.connect(regler(0.33, q.hall));
    }
    return P;
  }
  const NR = ['ruf', 'au', 'tot'],
    lautKey = (k, a, i) => {
      const s = STIMME[k], b = SCHUSS[k];
      if (b) return ['mc' + k, einzeln(b[1], b[2])];
      const [d, f] = typeof s[1] === 'function' ? s[1](a) : ruf(s[1], a);
      return ['mc' + k + a + i, einzeln(d, f, i)];
    };
  const tonKey = (n, i) => ['mct' + n + i, einzeln(TON[n].d, TON[n].f, i)],
    blockKey = (s, k, i) => ['mcb' + s + k + i, einzeln(k === 'l' ? 0.42 : 0.2, STOFF[s](k === 'l' ? 2 : 1), i)],
    instrKey = (n, m) => ['mci' + n + m, einzeln(INSTR[n][0], INSTR[n][1](hertz(m)))],
    bettKey = n => ['mcu' + n, stereo(7.4, BETT[n].f)];
  /* Wie laut und von welcher Seite: ohr ist die Spielfigur */
  const ort = (x, y, weit = 17) => {
    if (!ohr || x === undefined) return [1, 0];
    const v = ferne(Math.hypot(x - ohr.x, y - ohr.y + 1), weit);
    return v === null ? null : [v, max(-0.85, min(0.85, (x - ohr.x) / 11))];
  };
  function los(key, v, x, h = 0, r = 1, t = 0) {
    const p = an();
    if (!p) return null;
    return quelle(puffer(key), p.fx, v, x, h, r, p.c.currentTime + t);
  }
  const wahl = n => floor(Math.random() * n);
  /* Lautstärke je Bereich, 0 bis 100 (S.vol). Im Quadrat, weil das Ohr so hört: 50 klingt ungefähr halb so laut. Was in
     KREIS nicht steht, gehört zu den Blöcken. */
  const regel = k => {
      const v = (S.vol || {})[k];
      return typeof v === 'number' && v >= 0 && v <= 100 ? v : 100;
    },
    anteil = k => ((regel(k) * regel('alles')) / 1e4) ** 2,
    KREIS = {};
  for (const [k, l] of [
    ['natur', 'vogel1 vogel2 vogel3 eule tropf hoehle1 hoehle2 hoehle3 unter1 ende1 lavap flamme'],
    [
      'spieler',
      'au tot verbrannt sturz gluck essen plopp hieb dornen sprung feder platsch schwimm blubb xp stufe auge wind teleport schoepf giess',
    ], ['monster', 'drache_ruf waechter_auf'], ['menue', 'ziel fortschritt sieg blaettern'],
  ])
    for (const n of l.split(' ')) KREIS[n] = k;
  // klick ohne Ort: ein Knopf im Menü, mit Ort: ein Hebel
  const kreisTon = (n, x) => (n === 'klick' && x === undefined ? 'menue' : KREIS[n] || 'block'),
    kreisTier = k => (SCHUSS[k] || (MOB[k] || {}).feind ? 'monster' : 'tier');
  /* Beim Verstellen ein Beispiel aus dem Bereich */
  function hoerprobe(k) {
    if (!S.snd) return;
    const n = { tier: 'schaf', monster: 'zombie' }[k];
    if (n) los(lautKey(n, 'ruf', 0), STIMME[n][0] * anteil(k), 0);
    else if (k === 'musik') los(instrKey('klavier', 66), 0.2 * anteil(k), 0);
    else ton({ natur: 'vogel1', block: 'truhe', spieler: 'essen' }[k] || 'ziel');
  }
  function ton(n, x, y, z) {
    if (!S.snd) return;
    if (n === 'note') {
      const i = floor(z / 100), o = ort(x, y, 30);
      if (o)
        los(instrKey(NOTE[i], 66 + NOKT[i]), 0.32 * o[0] * anteil('block'), o[1], 0.15, 2 ** (((z % 100) - 12) / 12));
      return;
    }
    if (n === 'platte') {
      platte = platte ? null : { x, y, a: { art: 'platte', p: PLATTEN[wahl(3)], n: 0 }, t: 0, ende: 640 };
      return;
    }
    const D = TON[n];
    if (!D) return;
    const o = ort(x, y, n === 'knall' || n === 'drache_ruf' ? 40 : 20);
    if (!o) return;
    const j = performance.now() / 1000;
    if (j - (letzte[n] ?? -99) < D.min) return;
    letzte[n] = j;
    los(
      tonKey(n, wahl(D.n)),
      D.v * o[0] * anteil(kreisTon(n, x)) * (n === 'platsch' && z ? z : 1),
      o[1],
      D.h,
      (1 + (Math.random() - 0.5) * D.j * 2) * (n === 'klick' && z ? z : 1)
    );
  }
  /* Stimme eines Tiers. Liegt der Ruf noch nicht bereit, entsteht er im Leerlauf für das nächste Mal. */
  function tier(k, a, x, y) {
    if (!S.snd || (!STIMME[k] && !SCHUSS[k])) return;
    const gross = k === 'drache' || k === 'waechter', o = ort(x, y, gross ? 60 : 17);
    if (!o) return;
    const s = SCHUSS[k], key = lautKey(k, a, s ? 0 : a === 'ruf' ? wahl(2) : 0);
    if (a === 'ruf' && !s && !hole(key[0])) {
      vorrat([key]);
      return;
    }
    los(
      key,
      (s || STIMME[k])[0] * o[0] * anteil(kreisTier(k)),
      o[1],
      gross ? 0.4 : 0.14,
      1 + (Math.random() - 0.5) * 0.14
    );
  }
  function block(n, art, x, y) {
    if (!S.snd) return;
    const s = stoffVon(n), [k, v, r] = BLOCKART[art];
    if (!s) {
      ton('schwimm', x, y);
      return;
    }
    const o = ort(x + 0.5, y + 0.5);
    if (o)
      los(
        blockKey(s, k, wahl(3)),
        v * (PEGEL[s] || 1) * o[0] * anteil(art === 'tritt' ? 'spieler' : 'block'),
        o[1],
        0.05,
        r * (1 + (Math.random() - 0.5) * 0.16)
      );
  }
  const umgebung = Snd.umgebung({
    bett: bettKey,
    ziel: () => P.natur,
    laut: (n, v) => v * BETT[n].v * 2.2 * anteil('natur'),
    ein: 1,
    aus: 0.7,
    rest: 3.5,
    warten: true,
  });
  /* Musik einen Tick vorausplanen. Fehlende Töne bleiben still und entstehen im Leerlauf. */
  function spiele(a, stand, v, x = 0) {
    const c = P.c, d = 30 / a.p.b;
    if (stand.t < c.currentTime) stand.t = c.currentTime + 0.08;
    while (stand.t < c.currentTime + 0.4) {
      schritt(a, (i, m, l, s) => {
        const k = instrKey(i, Math.round(m / 2) * 2);
        if (!hole(k[0])) {
          vorrat([k]);
          return;
        }
        quelle(puffer(k), P.musik, l * v, max(-1, min(1, s + x)), 0, 2 ** ((m - Math.round(m / 2) * 2) / 12), stand.t);
      });
      stand.t += d;
    }
  }
  /* Was in welcher Landschaft klingt: w Wind, v Vögel am Tag, e Eulen und z Grillen in der Nacht. Wer hier fehlt
     (Strand, Meer, Pilzland, Blasser Garten), hat davon nichts. */
  const NATUR = {
      0: 'vez',
      1: 'vz',
      2: 'vez',
      3: 'vez',
      4: 'vz',
      5: 'vz',
      6: 'vz',
      7: 'vz',
      8: 'w',
      9: 'w',
      10: 'vez',
      11: 'w',
      12: 'w',
      15: 'w',
      16: 'vez',
      17: 'vz',
      30: 'vz',
      31: 'vez',
      32: 'we',
      33: 'w',
      34: 'vz',
      35: 'w',
      36: 'wv',
      37: 'vz',
      39: 'vez',
    },
    MEERE = [15, 18, 19, 38];
  /* Brandung gibt es nur an offenem Meerwasser: je näher und je breiter, desto lauter. Teiche und zugefrorenes Meer
     bleiben still. */
  function brandung(x, y) {
    let n = 0, nah = 0;
    if (Math.abs(y - SEE) < 20)
      for (let i = -20; i <= 20; i++)
        if ((B[at(x + i, SEE)] || 0).fq === ID.wasser && MEERE.includes(biom(x + i))) {
          n++;
          nah = max(nah, 1 - Math.hypot(i, y - SEE) / 21);
        }
    return nah * max(0, min(1, (n - 6) / 12));
  }
  /* Welche Umgebungen gerade laufen und wie laut. Unter der Erde verklingt die Oberfläche */
  function betten(l, taub) {
    const n = NATUR[l.b] || '',
      frei = max(0, 1 - l.tief / 10),
      s = taub
        ? { tauch: 1 }
        : l.ende
          ? { ende: 1 }
          : l.glut
            ? { glut: 1 }
            : {
                wind: n.includes('w') ? frei : 0, meer: 0.9 * frei * (l.meer || 0),
                nacht: l.nacht && n.includes('z') ? frei : 0, hoehle: max(0, min(1, (l.tief - 8) / 5)),
              };
    s.bach = l.bach;
    s.lava = l.lava;
    for (const k in s) if (!(s[k] > 0.02)) delete s[k];
    return s;
  }
  /* Läuft mit jedem Bild. l: wo man ist (siehe umschau in schritt.js). Bleibt es aus (Pause, Menü), wird es still. */
  function takt(dt, l) {
    clearTimeout(ruht);
    ruht = setTimeout(stille, 300);
    if (!S.snd || !l || !ohr) {
      stille();
      return;
    }
    const p = an();
    if (!p || p.c.state !== 'running') return;
    umgebung(betten(l, taub));
    const natur = NATUR[l.b] || '', oben = !l.ende && !l.glut && l.tief < 5;
    /* Einzelne Laute: Vögel am Tag, Eulen in der Nacht, Unheimliches in der Tiefe */
    const wo = (n, v = 8) => ton(n, ohr.x + (Math.random() - 0.5) * 2 * v, ohr.y - 1 - Math.random() * 4);
    if ((vogel.t -= dt) < 0) {
      vogel.t = 3 + Math.random() * 9;
      if (oben && !taub) {
        if (l.nacht) {
          if (natur.includes('e') && Math.random() < 0.35) wo('eule', 11);
        } else if (natur.includes('v')) wo('vogel' + (1 + wahl(3)), 11);
      }
    }
    if ((vogel.h -= dt) < 0) {
      vogel.h = 22 + Math.random() * 50;
      if (!taub)
        if (l.ende) wo('ende1', 5);
        else if (l.glut) wo('unter1', 8);
        else if (l.tief > 18) wo('hoehle' + (1 + wahl(3)), 7);
    }
    if ((vogel.k -= dt) < 0) {
      vogel.k = 0.8 + Math.random() * 4;
      if (l.lava) wo('lavap', 6);
      else if (l.tief > 12 && !l.glut && !l.ende) wo('tropf', 9);
    }
    const musik = S.mus !== false;
    zu(p.musik.gain, (musik || platte ? 0.55 : 0) * anteil('musik'), 0.5);
    if (platte) {
      const o = ort(platte.x, platte.y, 26);
      if (o) spiele(platte.a, platte, o[0] * 0.9, o[1]);
      if (platte.a.n > platte.ende || !o) platte = null;
      M = null;
      return;
    }
    if (!musik) {
      M = null;
      return;
    }
    const art = l.kampf ? 'kampf' : '';
    if (M && (M.a.art === 'kampf') !== !!art) ((M = null), (pause = art ? 0 : 12));
    if (!M) {
      if ((pause -= dt) > 0) return;
      M = {
        t: 0,
        a: {
          n: 0, art: art || (l.ende ? 'ende' : ''),
          p: art ? KAMPF : l.ende ? ENDEM : l.glut || l.tief > 30 ? DUNKEL : STUECK[wahl(STUECK.length)],
        },
      };
    }
    spiele(M.a, M, l.kampf ? 0.5 : 0.62);
    if (!art && M.a.n > 220 + 80 * Math.random() && M.a.n % 16 === 0) {
      M = null;
      pause = 70 + Math.random() * 110;
    }
  }
  function stille() {
    if (P) {
      umgebung({});
      zu(P.musik.gain, 0, 0.2);
    }
  }
  /* Kopf unter Wasser: Alles klingt dumpf */
  function unter(j) {
    if (j === taub) return;
    taub = j;
    if (an()) zu(P.dumpf.frequency, j ? 620 : 18000, 0.12);
  }
  /* Im Leerlauf vorrechnen, was gleich gebraucht wird, dazu die Tiere aus der Nähe */
  function vorab() {
    if (!S.snd) return;
    const l = [];
    for (const n of [
      'klick', 'ziel', 'plopp', 'xp', 'sprung', 'hieb', 'au', 'platsch', 'schwimm', 'essen', 'werken', 'tuer',
      'fortschritt', 'zisch', 'knall',
    ])
      for (let i = 0; i < TON[n].n; i++) l.push(tonKey(n, i));
    for (const s of ['gras', 'erde', 'stein', 'holz', 'blatt', 'sand', 'schiefer'])
      for (const k of ['k', 'l']) for (let i = 0; i < 3; i++) l.push(blockKey(s, k, i));
    for (const n of ['wind', 'hoehle', 'nacht']) l.push(bettKey(n));
    vorrat(l);
  }
  const bekannt = new Set(),
    kennt = k => {
      if (bekannt.has(k) || !STIMME[k] || !S.snd) return;
      bekannt.add(k);
      vorrat([lautKey(k, 'ruf', 0), lautKey(k, 'ruf', 1), lautKey(k, 'au', 0), lautKey(k, 'tot', 0)]);
    };
  /* Neue Runde: ab jetzt hört diese Spielfigur zu */
  function hoert(p) {
    ohr = p;
    platte = M = null;
    pause = 8 + Math.random() * 12;
    unter(false);
  }
  return {
    ton, kennt, tier, NR, regel, kreisTon, kreisTier, hoerprobe, block, NATUR, brandung, takt, unter, vorab, hoert,
  };
})();
