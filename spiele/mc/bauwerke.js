'use strict';
/* „Meine Kraft“: Dörfer, Türme, Tempel und alles andere, was über der Erde steht.
   Läuft auch auf dem Server. */
MC.bauwerke = (() => {
  const { SEE, WEIT } = MC.werte;
  const { B, ID, BRETT, SCHAEL, STAMM, ZAUN, SPEND } = MC.bloecke;
  const { BIOM } = MC.landschaften;
  const { misch, los, frueher, zweite, hoehe, biomBei } = MC.oberflaeche;

  const SW = 192,
    UW = 80,
    UH = 34,
    BREIT = {
      dorf: 58, pyramide: 31, ruine: 14, tempel: 22, wrack: 22, iglu: 12, dschungel: 26, huette: 11, posten: 13,
      anwesen: 46, monument: 44, portal: 12, brunnen: 9,
    };
  /* Was in welcher Landschaft stehen kann */
  const ORTE = {
    0: ['dorf', 'ruine'], 1: ['dorf', 'dorf', 'posten', 'ruine'], 2: ['ruine', 'dorf', 'portal'],
    3: ['anwesen', 'anwesen', 'portal'], 4: ['dorf', 'ruine'], 5: ['dschungel', 'dschungel', 'ruine'],
    6: ['huette', 'portal'], 7: ['dorf', 'dorf', 'posten'], 8: ['pyramide', 'pyramide', 'dorf', 'brunnen'],
    9: ['portal', 'ruine'], 10: ['dorf', 'posten'], 11: ['iglu', 'iglu', 'dorf'], 12: ['portal'], 14: ['portal'],
    15: ['wrack', 'tempel'], 16: ['dorf', 'ruine'], 17: ['dorf', 'ruine'], 18: ['wrack', 'tempel'],
    19: ['tempel', 'wrack'],
    30: ['dschungel'], 31: ['ruine', 'portal'], 32: ['iglu', 'dorf'], 33: ['iglu'], 34: ['dorf', 'dorf', 'posten'],
    36: ['posten', 'ruine'], 37: ['huette', 'huette', 'portal'], 38: ['monument', 'monument', 'wrack'],
    39: ['portal', 'ruine'], 40: ['ruine'],
  };
  const UNTERWASSER = { tempel: 9, wrack: 7, monument: 21 };
  /* In der dritten Fassung sucht sich ein Bauwerk im selben Abschnitt den ebensten Platz */
  function neuesBauwerk(j, z, x0) {
    const bi = biomBei(x0 + 10, hoehe(x0 + 10));
    if (!ORTE[bi]) return null;
    const art = los(ORTE[bi], misch(MC.g.s + 43, j)), n = BREIT[art];
    let best = null, wert = 15;
    for (let i = 0; i < 6; i++) {
      const x = i ? j * SW + 8 + Math.floor(((SW - n - 20) * (i - 1)) / 4) : x0;
      if (zweite(x - 8) || zweite(x + n + 8) || biomBei(x + (n >> 1), hoehe(x + (n >> 1))) !== bi) continue;
      let a = 255, b = 0;
      for (let q = 0; q < n; q += 3) {
        const h = hoehe(x + q);
        if (h < a) a = h;
        if (h > b) b = h;
      }
      // an Land trocken, im Meer ganz unter Wasser
      if (BIOM[bi].see ? a < SEE + (UNTERWASSER[art] || 0) : b > SEE - 1) continue;
      if (b - a < wert) {
        wert = b - a;
        best = x;
      }
    }
    return best === null ? null : [art, best, n, bi];
  }
  /* Was in Abschnitt j an der Oberfläche steht: [Art, linke Spalte, Breite, Landschaft] oder null */
  function bauwerk(j) {
    const { g } = MC;
    const z = misch(g.s + 40, j);
    if (z > 0.8) return null;
    const x = j * SW + 30 + Math.floor(misch(g.s + 41, j) * 90);
    if (
      x > WEIT ||
      x < -WEIT ||
      Math.abs(x) < 140 ||
      (g.alt && x > g.alt.x - 90 && x < g.alt.x + g.alt.top.length + 40)
    )
      return null;
    if (!zweite(x - 4) && !zweite(x + 62)) return neuesBauwerk(j, z, x);
    const bi = biomBei(x + 10, hoehe(x + 10));
    if (frueher(x - 4) || frueher(x + 62)) {
      if (z > 0.62) return null;
      if (BIOM[bi].see) return [z < 0.35 ? 'wrack' : 'tempel', x, 22, bi];
      if (bi === 8 && z < 0.3) return ['pyramide', x, 31, bi];
      if ([12, 5, 6].includes(bi)) return z < 0.35 ? ['ruine', x, 14, bi] : null;
      return z < 0.42 ? ['dorf', x, 58, bi] : ['ruine', x, 14, bi];
    }
    if (!ORTE[bi]) return null;
    const art = los(ORTE[bi], misch(g.s + 43, j));
    return [art, x, BREIT[art], bi];
  }
  const DORF = {
    8: ['sandstein', 'sandstein_z', 'sandstein_p', 5], 9: ['terrakotta', 'backstein', 'ziegeldach', 5],
    11: ['fichte', '', 'schieferdach', 3], 10: ['fichte', '', 'holzdach', 3], 7: ['akazie', '', 'strohdach', 5],
    13: ['eiche', '', 'pilzr', 1],
  };
  /* Kasten aus Wänden w und Inhalt i, unten links bei X, Y. w ist ein Block oder eine Funktion der Stelle */
  const kastenMit =
    put =>
    (X, Y, b0, h, w, i = 0) => {
      for (let q = 0; q < b0; q++)
        for (let k = 0; k < h; k++)
          put(
            X + q,
            Y - k,
            q === 0 || q === b0 - 1 || k === 0 || k === h - 1 ? (typeof w === 'function' ? w(q, k) : w) : i
          );
    };
  /* Wie jedes Bauwerk aussieht. x: linke Ecke, bi: Landschaft, put(X, Y, Block) setzt, Z(i): fester Zufall des
     Bauwerks,
     fuss(X, y, m): Fundament aus m bis zum Boden */
  const BAU = {
    /* Vier Häuser und ein kleines Feld */
    dorf({ x, bi, put, Z, fuss }) {
      const D = DORF[bi],
        hz = D ? D[3] : los([1, 1, 2, 0], Z(0)),
        wand = D && B[ID[D[0]]] ? ID[D[0]] : BRETT[hz],
        eck = D && D[1] ? ID[D[1]] : SCHAEL[hz],
        dach = D ? ID[D[2]] : los([ID.ziegeldach, ID.strohdach, ID.holzdach], Z(1));
      for (let i = 0; i < 4; i++) {
        const br = 7 + ((Z(10 + i) * 3) | 0), X = x + i * 14, sp = [];
        for (let q = 0; q < br; q++) sp.push(hoehe(X + q));
        const y = Math.min(...sp) - 1; // Bodenhöhe des Hauses
        for (let q = 0; q < br; q++) {
          const rand = q === 0 || q === br - 1;
          fuss(X + q, y + 1, ID.bruch);
          for (let h = 0; h < 5; h++) put(X + q, y - h, h === 4 ? eck : rand ? (h < 2 ? ID.tuer : wand) : 0);
          for (let r = 0; r < 3; r++) if (q >= r && q < br - r) put(X + q, y - 5 - r, dach);
          for (let h = 8; h < 13; h++) put(X + q, y - h, 0);
        }
        put(X - 1, y - 5, dach);
        put(X + br, y - 5, dach);
        put(X + (br >> 1), y - 3, ID.laterne);
        const m = X + 2;
        put(m, y, [ID.werkbank, ID.ofen, ID.regal, ID.fass][i]);
        put(m + 1, y, i === 2 ? ID.truhe : i === 1 ? ID.amboss : ID.topf);
        put(X + br - 3, y, ID.bett);
        if (i === 3)
          for (let q = X + br + 1; q < X + br + 5; q++) {
            const h = hoehe(q);
            put(q, h - 1, ID.weizenReif);
            // Erde darunter, auch wo sonst eine Höhle offen läge
            for (let r = 0; r < 3; r++) put(q, h + r, 2);
          }
      }
    },
    pyramide({ x, put, fuss }) {
      const y = hoehe(x + 15) + 2;
      for (let r = 0; r < 15; r++)
        for (let q = r; q < 31 - r; q++) put(x + q, y - r, q === r || q === 30 - r ? ID.sandstein_z : ID.sandstein);
      for (let q = 11; q < 20; q++) for (let h = 1; h < 5; h++) put(x + q, y - h, 0);
      for (let h = 5; h < 11; h++) put(x + 15, y - h, h === 8 ? ID.sandstein_g : 0);
      for (let q = 20; q < 31; q++) for (let h = 1; h < 3; h++) put(x + q, y - h, 0);
      put(x + 13, y - 1, ID.truhe);
      put(x + 17, y - 1, ID.truhe);
      put(x + 15, y - 1, ID.goldb);
      put(x + 11, y - 2, ID.fackel);
      put(x + 11, y - 1, ID.sandstein_s);
      put(x + 19, y - 4, ID.kette);
      for (let q = 0; q < 31; q++) fuss(x + q, y + 1, ID.sandstein);
      if (frueher(x)) return;
      put(x + 14, y - 1, ID.platteS);
      for (const q of [13, 14, 15]) put(x + q, y, q === 14 ? ID.tnt : ID.terra + 6);
      put(x + 16, y, ID.tnt);
      put(x + 12, y, ID.tnt);
    },
    ruine({ x, put, Z, fuss }) {
      const y = Math.min(hoehe(x), hoehe(x + 13));
      for (let q = 0; q < 14; q++) {
        fuss(x + q, y, ID.moosbruch);
        const h = q === 0 || q === 13 ? 4 + ((Z(q) * 2) | 0) : q % 4 === 0 ? 1 + ((Z(q) * 4) | 0) : 0;
        for (let k = 1; k <= h; k++)
          put(x + q, y - k, los([ID.steinz, ID.moosz, ID.rissz, ID.moosbruch], Z(q * 7 + k)));
        if (!h && Z(q + 60) < 0.3) put(x + q, y - 1, ID.farn);
      }
      put(x + 6, y - 1, ID.truhe);
      put(x + 9, y - 1, Z(99) < 0.5 ? ID.netz : ID.kerze);
    },
    tempel({ x, put, fuss }) {
      const y = hoehe(x + 11);
      for (let q = 0; q < 22; q++) {
        fuss(x + q, y, ID.prismarin_z);
        for (let k = 1; k < 8; k++) {
          const wand = q < 2 || q > 19 ? k < 7 : q % 5 === 1 ? 1 : k === 7;
          put(
            x + q,
            y - k,
            k === 7 && q > 1 && q < 20
              ? ID.prismarin
              : wand
                ? q % 5 === 1
                  ? ID.prismarin_s
                  : ID.prismarin_p
                : ID.wasser
          );
        }
      }
      for (const q of [0, 21])
        for (const k of [1, 2, 3]) (put(x + q + (q ? -1 : 1), y - k, ID.wasser), put(x + q, y - k, ID.wasser));
      put(x + 9, y - 6, ID.seelampe);
      put(x + 13, y - 6, ID.seelampe);
      put(x + 8, y - 1, ID.truhe);
      put(x + 13, y - 1, ID.truhe);
      put(x + 10, y - 1, ID.goldb);
    },
    wrack({ x, put, Z }) {
      const y = hoehe(x + 11) + 1, hz = los([1, 3, 6], Z(0));
      for (let q = 0; q < 22; q++) {
        const t = q < 3 ? 3 - q : q > 18 ? q - 18 : 0;
        for (let k = t; k < 6; k++) {
          if (Z(q * 9 + k) < 0.12) continue;
          put(x + q, y - 5 + (t ? k - t : k), k === 5 || q < 3 || q > 18 ? STAMM[hz] : k === 0 ? BRETT[hz] : ID.wasser);
        }
      }
      for (let k = 0; k < 7; k++) if (Z(200 + k) > 0.2) put(x + 10, y - 6 - k, STAMM[hz]);
      put(x + 15, y - 1, ID.truhe);
      put(x + 6, y - 1, ID.truhe);
    },
    /* Unter der Falltür liegt ein Keller */
    iglu({ x, put, Z, fuss, kasten }) {
      const y = hoehe(x + 6);
      for (let q = 0; q < 11; q++) {
        const h = [1, 3, 4, 5, 5, 5, 5, 5, 4, 3, 1][q];
        fuss(x + q, y, ID.schnee);
        for (let k = 1; k <= h; k++) put(x + q, y - k, k === h || q < 1 || q > 9 ? ID.schnee : 0);
      }
      put(x + 1, y - 1, 0);
      put(x + 1, y - 2, 0);
      put(x, y - 1, 0);
      put(x, y - 2, 0);
      put(x + 3, y - 1, ID.bett);
      put(x + 8, y - 1, ID.ofen);
      put(x + 7, y - 1, ID.werkbank);
      put(x + 5, y - 1, ID.redfackel);
      for (let k = 0; k < 12; k++) put(x + 6, y + k, k ? ID.leiter : ID.falltuer);
      kasten(x + 1, y + 16, 10, 6, (q, k) => (Z(q * 7 + k) < 0.3 ? ID.rissz : ID.steinz));
      put(x + 6, y + 11, ID.leiter);
      for (let k = 12; k < 16; k++) put(x + 6, y + k, ID.leiter);
      put(x + 2, y + 15, ID.truhe);
      put(x + 3, y + 15, ID.kessel);
      put(x + 9, y + 15, ID.netz);
    },
    dschungel({ x, put, Z, fuss, kasten }) {
      const y = hoehe(x + 13),
        M0 = (q, k) => (Z(q * 5 + k * 3) < 0.55 ? ID.moosbruch : ID.bruch);
      for (let q = 0; q < 26; q++) fuss(x + q, y, ID.moosbruch);
      kasten(x, y, 26, 8, M0);
      kasten(x + 4, y - 7, 18, 6, M0);
      kasten(x + 9, y - 12, 8, 4, M0);
      for (const k of [1, 2]) put(x, y - k, 0);
      for (let k = 1; k < 13; k++) put(x + 12, y - k, ID.leiter);
      /* Wer auf die Platte tritt, bekommt einen Pfeil ab */
      put(x + 16, y - 1, ID.platteS);
      for (let q = 17; q < 23; q++) put(x + q, y - 1, ID.leitung);
      put(x + 23, y - 1, SPEND[2]);
      put(x + 23, y - 2, ID.moosbruch);
      put(x + 22, y - 3, ID.truhe);
      put(x + 22, y - 2, ID.moosbruch);
      put(x + 7, y - 8, ID.truhe);
      put(x + 18, y - 8, ID.ranken);
      put(x + 3, y - 6, ID.ranken);
      put(x + 21, y - 9, ID.ranken);
    },
    huette({ x, put, kasten }) {
      const y = Math.min(hoehe(x + 1), hoehe(x + 9), SEE - 1);
      for (const q of [1, 9]) for (let k = 0; k < 20 && y - 2 + k <= hoehe(x + q); k++) put(x + q, y - 2 + k, STAMM[1]);
      for (let q = 0; q < 11; q++) put(x + q, y - 3, BRETT[3]);
      kasten(x + 1, y - 3, 9, 6, BRETT[3]);
      for (let q = 0; q < 11; q++) put(x + q, y - 9, ID.holzdach);
      put(x + 1, y - 4, ID.tuer);
      put(x + 1, y - 5, ID.tuer);
      put(x + 3, y - 4, ID.kessel);
      put(x + 5, y - 4, ID.werkbank);
      put(x + 7, y - 4, ID.topf);
      put(x + 8, y - 4, ID.truhe);
      put(x + 9, y - 6, 0);
      for (let k = -2; k < 3; k++) put(x, y - 1 + k, ID.leiter);
    },
    posten({ x, put, fuss, kasten }) {
      const y = hoehe(x + 6);
      for (let q = 0; q < 13; q++) fuss(x + q, y, ID.bruch);
      for (let s0 = 0; s0 < 4; s0++)
        kasten(x + 1, y - s0 * 5, 11, 6, (q, k) =>
          k === 0 || k === 5 ? BRETT[6] : q === 0 || q === 10 ? (k < 3 ? ID.moosbruch : STAMM[6]) : BRETT[6]
        );
      for (let k = 1; k < 20; k++) put(x + 3, y - k, ID.leiter);
      for (const k of [1, 2]) put(x + 1, y - k, 0);
      for (let q = 0; q < 13; q++) {
        put(x + q, y - 20, BRETT[6]);
        if (q % 3 === 0) put(x + q, y - 21, ZAUN[6]);
      }
      put(x + 3, y - 20, ID.leiter);
      for (let k = 22; k < 26; k++) {
        put(x + 1, y - k, STAMM[6]);
        put(x + 11, y - k, STAMM[6]);
      }
      for (let q = 0; q < 13; q++) put(x + q, y - 26, ID.schieferdach);
      put(x + 9, y - 21, ID.truhe);
      put(x + 8, y - 6, ID.fass);
      put(x + 9, y - 11, ID.kuerbis);
      put(x + 6, y - 3, ID.laterne);
      put(x + 6, y - 8, ID.laterne);
      put(x + 6, y - 13, ID.laterne);
    },
    /* Drei Stockwerke mit je vier Zimmern, was darin steht, lost die Saat */
    anwesen({ x, put, Z, fuss, kasten }) {
      const y = hoehe(x + 23);
      for (let q = 0; q < 46; q++) fuss(x + q, y, ID.bruch);
      for (let s0 = 0; s0 < 3; s0++) {
        kasten(x, y - s0 * 6, 46, 7, (q, k) =>
          k === 0 || k === 6 ? BRETT[6] : q % 45 === 0 ? (k > 2 && k < 5 ? ID.glas : STAMM[6]) : BRETT[6]
        );
        for (let r = 0; r < 4; r++) {
          const X = x + 1 + r * 11, Y = y - s0 * 6 - 1, z = Z(300 + s0 * 4 + r);
          if (r) for (let k = 2; k < 5; k++) put(X - 1, Y - k, BRETT[12]);
          for (let q = 0; q < 10; q++) put(X + q, Y, ID.teppich + [5, 12, 9, 3][Math.floor(z * 4)]);
          put(X + 4, Y - 4, ID.laterne);
          if (z < 0.2) {
            for (let q = 5; q < 9; q++) for (let k = 0; k < 3; k++) put(X + q, Y - k, ID.regal);
            put(X + 2, Y, ID.lesepult);
          } else if (z < 0.4) {
            put(X + 6, Y, ID.bett);
            put(X + 8, Y, ID.truhe);
          } else if (z < 0.55) {
            put(X + 5, Y, ID.amboss);
            put(X + 7, Y, ID.ruestung);
            put(X + 8, Y, ID.kartentisch);
          } else if (z < 0.7) {
            for (const q of [2, 4, 6, 8]) put(X + q, Y, ID.topf);
            put(X + 5, Y, ID.pilzRot);
          } else if (z < 0.8) {
            put(X + 6, Y, ID.truhe);
            put(X + 6, Y + 1, ID.tnt);
            put(X + 7, Y, ID.spawner);
          } else {
            put(X + 5, Y, ID.webstuhl);
            put(X + 7, Y, ID.fass);
          }
        }
        for (let k = 1; k < 7; k++) if (s0 < 2) put(x + 44 - s0 * 42, y - s0 * 6 - k, ID.leiter);
      }
      for (const k of [1, 2]) {
        put(x, y - k, ID.tuer);
        put(x + 45, y - k, ID.tuer);
      }
      for (let r = 0; r < 7; r++) for (let q = r * 3; q < 46 - r * 3; q++) put(x + q, y - 19 - r, ID.schieferdach);
    },
    monument({ x, put, Z }) {
      const y = hoehe(x + 22) + 1;
      for (let r = 0; r < 4; r++)
        for (let q = r * 5; q < 44 - r * 5; q++)
          for (let k = 0; k < 6; k++) {
            const X = x + q, Y = y - r * 5 - k, rand = q < r * 5 + 2 || q > 41 - r * 5 || k === 0 || k === 5;
            put(
              X,
              Y,
              rand
                ? Z(q * 11 + k + r * 50) < 0.2
                  ? ID.prismarin_z
                  : q % 7 === 3
                    ? ID.prismarin_f
                    : ID.prismarin
                : ID.wasser
            );
          }
      for (let r = 0; r < 4; r++) {
        put(x + r * 5 + 3, y - r * 5 - 4, ID.seelampe);
        put(x + 40 - r * 5, y - r * 5 - 4, ID.seelampe);
        for (const k of [1, 2, 3]) {
          put(x + r * 5, y - r * 5 - k, ID.wasser);
          put(x + r * 5 + 1, y - r * 5 - k, ID.wasser);
        }
        if (r < 3)
          for (const q of [20, 21, 22]) (put(x + q, y - r * 5 - 5, ID.wasser), put(x + q, y - r * 5 - 6, ID.wasser));
      }
      for (let q = 0; q < 3; q++)
        for (let k = 0; k < 3; k++)
          put(x + 27 + q, y - 1 - k, q === 1 && k === 1 ? ID.goldb : q + k < 4 ? ID.prismarin_p : ID.goldb);
      for (let q = 0; q < 5; q++) for (let k = 0; k < 2; k++) put(x + 10 + q, y - 1 - k, ID.nassschwamm);
      put(x + 21, y - 16, ID.truhe);
      put(x + 35, y - 1, ID.truhe);
    },
    portal({ x, put, Z }) {
      const y = hoehe(x + 5);
      for (let q = -1; q < 12; q++)
        for (let k = 0; k < 4; k++)
          if (Z(q * 5 + k + 70) > k * 0.22) put(x + q, y + k, Z(q * 3 + k + 90) < 0.25 ? ID.magma : ID.netherrack);
      for (let k = 1; k < 8; k++)
        for (let q = 2; q < 8; q++)
          if (q === 2 || q === 7 || k === 1 || k === 7) {
            if (Z(q * 9 + k) > 0.22) put(x + q, y - k, Z(q + k * 7 + 5) < 0.3 ? ID.weinobsidian : ID.obsidian);
          } else put(x + q, y - k, 0);
      put(x + 9, y - 1, ID.goldb);
      put(x + 10, y - 1, ID.truhe);
      put(x, y - 1, ID.lava);
    },
    brunnen({ x, put, fuss }) {
      const y = hoehe(x + 4);
      for (let q = 0; q < 9; q++) fuss(x + q, y, ID.sandstein);
      for (let q = 2; q < 7; q++)
        for (let k = 0; k < 3; k++) put(x + q, y + k, q === 2 || q === 6 || k === 2 ? ID.sandstein : ID.wasser);
      for (let k = 1; k < 5; k++) {
        put(x + 2, y - k, ID.sandstein_s);
        put(x + 6, y - k, ID.sandstein_s);
      }
      for (let q = 1; q < 8; q++) put(x + q, y - 5, ID.sandstein_p);
      put(x + 4, y - 6, ID.sandstein_g);
    },
  };
  function bauen([art, x, , bi], put) {
    const Z = i => misch(MC.g.s + 42, x, i),
      fuss = (X, y, m) => {
        for (let Y = y; Y <= hoehe(X) && Y < y + 14; Y++) put(X, Y, m);
      };
    BAU[art]({ x, bi, put, Z, fuss, kasten: kastenMit(put) });
  }
  return { SW, UW, UH, bauwerk, kastenMit, bauen };
})();
