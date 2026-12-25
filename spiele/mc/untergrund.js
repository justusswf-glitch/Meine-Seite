'use strict';
/* „Meine Kraft“: was unter der Erde gebaut ist, die Festungen der Unterwelt und der Rahmen fürs Endportal.
   Läuft auch auf dem Server. */
MC.untergrund = (() => {
  const { GLUT, WEIT } = MC.werte;
  const { B, ID, ZAUN, BRETT, SPEND } = MC.bloecke;
  const { misch, n2, frueher, zweite } = MC.oberflaeche;
  const { UW, UH } = MC.bauwerke;

  /* Unter der Erde. was: [Art, x, y, Breite, Höhe], y ist der Boden */
  const UNTEN = {
    kerker: [9, 6], mine: [44, 4], geode: [7, 7], festung: [30, 8], kammer: [46, 16], stadt: [60, 14],
    bastion: [34, 18], fossil: [16, 8],
  };
  function wasUnten(i, j) {
    const s = MC.g.s,
      z = misch(s + 50, i, j),
      x = i * UW + Math.floor(misch(s + 51, i, j) * 30),
      alt = frueher(x - 8) || frueher(x + 62),
      y =
        j === 3 && !alt
          ? 217 + Math.floor(misch(s + 52, i, j) * 16)
          : 96 + j * UH + Math.floor(misch(s + 52, i, j) * 14);
    if (y > 232 || Math.abs(x) > WEIT) return null;
    let art;
    if (alt) {
      if (z > 0.46) return null;
      art = y >= GLUT - 4 ? (y < GLUT + 6 ? null : 'festung') : z < 0.16 ? 'kerker' : z < 0.34 ? 'mine' : 'geode';
    } else if (y >= GLUT - 4) art = z > 0.62 ? null : z < 0.34 ? 'festung' : z < 0.52 ? 'bastion' : 'fossil';
    else
      art =
        z > 0.66
          ? null
          : z < 0.2
            ? 'kerker'
            : z < 0.36
              ? 'mine'
              : z < 0.46
                ? 'geode'
                : y > 150
                  ? 'stadt'
                  : z < 0.6
                    ? 'kammer'
                    : 'fossil';
    if (!art) return null;
    // in der dritten Fassung nicht mitten in geflutete Höhlen
    if (y < GLUT - 4 && !zweite(x))
      for (const q of [0, 0.5, 1])
        for (const k of [0, 1])
          if (n2(s + 134, (x + q * UNTEN[art][0]) / 110, (y - k * UNTEN[art][1]) / 48) > 0.33) return null;
    return [art, x, y, ...UNTEN[art]];
  }
  function untergrund(i, j, put) {
    const w = wasUnten(i, j);
    if (!w) return;
    const s = MC.g.s,
      [art, x, y] = w,
      Z = (a, c = 0) => misch(s + 53, x + a, y + c),
      neu = !(frueher(x - 8) || frueher(x + 62)),
      kasten = (X, Y, b0, h, w0, i0 = 0) => {
        for (let q = 0; q < b0; q++)
          for (let k = 0; k < h; k++)
            put(
              X + q,
              Y - k,
              q === 0 || q === b0 - 1 || k === 0 || k === h - 1 ? (typeof w0 === 'function' ? w0(q, k) : w0) : i0
            );
      };
    if (art === 'festung') {
      for (let q = 0; q < 30; q++)
        for (let h = 0; h < 8; h++) {
          const rand = h === 0 || h === 7 || q % 10 === 0;
          put(
            x + q,
            y - h,
            rand ? (q % 10 === 0 && h > 0 && h < 4 ? 0 : Z(q, h) < 0.2 ? ID.rotnetherz : ID.netherz) : 0
          );
        }
      for (const q of [4, 15, 24]) put(x + q, y - 1, q === 15 ? ID.truhe : ID.seelenlaterne);
      put(x + 26, y - 1, ID.truhe);
      if (neu) {
        put(x + 5, y - 1, ID.spawner);
        for (let q = 12; q < 19; q++)
          if (q !== 15) {
            put(x + q, y, ID.seelensand);
            if (Z(q, 40) < 0.7) put(x + q, y - 1, ID.netherwarze);
          }
      }
      return;
    }
    if (art === 'kerker') {
      for (let q = 0; q < 9; q++)
        for (let h = 0; h < 6; h++)
          put(x + q, y - h, q === 0 || q === 8 || h === 0 || h === 5 ? (Z(q, h) < 0.4 ? ID.moosbruch : ID.bruch) : 0);
      put(x + 2, y - 1, ID.truhe);
      put(x + 6, y - 1, Z(1) < 0.5 ? ID.truhe : ID.netz);
      put(x + 7, y - 4, ID.netz);
      if (neu) put(x + 4, y - 1, ID.spawner);
      return;
    }
    if (art === 'mine') {
      const n = 44;
      for (let q = 0; q < n; q++) {
        const st = q % 7 === 3;
        for (let h = 1; h < 4; h++)
          put(x + q, y - h, st && h < 3 ? ZAUN[1] : st ? BRETT[1] : Z(q, h) < 0.06 ? ID.netz : 0);
        put(x + q, y, BRETT[1], 1);
        if (q % 14 === 6) put(x + q, y - 2, ID.laterne);
      }
      put(x + ((Z(7) * n) | 0), y - 1, ID.truhe);
      if (Z(8) < 0.5) put(x + ((Z(9) * n) | 0), y - 1, ID.tnt);
      if (neu && Z(12) < 0.7) {
        const q = x + 4 + ((Z(13) * 34) | 0);
        put(q, y - 1, ID.spawner);
        for (const X of [-2, -1, 1, 2]) put(q + X, y - 2, ID.netz);
      }
      return;
    }
    if (art === 'geode') {
      for (let q = -6; q <= 6; q++)
        for (let h = -6; h <= 6; h++) {
          const d = q * q + h * h;
          if (d < 40)
            put(
              x + q,
              y + h,
              d > 28
                ? ID.basalt_p
                : d > 20
                  ? ID.kalkstein
                  : d > 13
                    ? ID.amethystb
                    : d > 8 && h > 0 && Z(q, h) < 0.7
                      ? ID.knospe
                      : 0
            );
        }
      return;
    }
    if (art === 'fossil') {
      const D = ID.knochen;
      for (let q = 0; q < 16; q++) {
        put(x + q, y - 5, D);
        if (q % 3 === 1) for (let k = 0; k < 4; k++) put(x + q + (k ? 0 : 1), y - 1 - k, D);
      }
      put(x + 16, y - 5, D);
      put(x + 16, y - 6, D);
      put(x + 17, y - 5, D);
      put(x + 17, y - 6, ID.kohleb);
      return;
    }
    if (art === 'bastion') {
      const W0 = (q, k) => (Z(q, k) < 0.12 ? ID.goldschwarz : Z(q, k) < 0.5 ? ID.schwarzstein_z : ID.schwarzstein_p);
      kasten(x, y, 34, 9, W0);
      kasten(x + 4, y - 8, 26, 9, W0);
      for (const X of [x, x + 33]) for (const k of [1, 2, 3]) put(X, y - k, 0);
      for (let k = 1; k < 16; k++) put(x + 17, y - k, ID.leiter);
      for (let q = 22; q < 30; q++) (put(x + q, y, ID.lava), put(x + q, y + 1, ID.schwarzstein));
      for (const [q, k] of [[7, 1], [8, 1], [7, 2], [24, 9], [25, 9]]) put(x + q, y - k, ID.goldb);
      put(x + 10, y - 1, ID.truhe);
      put(x + 27, y - 9, ID.truhe);
      put(x + 13, y - 9, ID.spawner);
      put(x + 14, y - 3, ID.kette);
      put(x + 20, y - 6, ID.seelenlaterne);
      put(x + 6, y - 6, ID.seelenlaterne);
      return;
    }
    /* Prüfkammern: Tuff, Kupferlampen und ein Käfig, aus dem Brisen kommen */
    if (art === 'kammer') {
      const W0 = (q, k) => (Z(q, k) < 0.2 ? ID.tuff_z : Z(q, k) < 0.3 ? ID.kupferf : ID.tuff_p);
      for (let r = 0; r < 3; r++) {
        const X = x + r * 15;
        kasten(X, y - (r === 1 ? 4 : 0), 16, r === 1 ? 12 : 9, W0);
        put(X + 7, y - (r === 1 ? 14 : 7), ID.birne1);
      }
      for (const r of [1, 2]) for (let k = 5; k < 8; k++) put(x + r * 15, y - k, 0);
      for (let k = 1; k < 5; k++) {
        put(x + 14, y - k, ID.leiter);
        put(x + 31, y - k, ID.leiter);
      }
      put(x + 7, y - 1, ID.spawner);
      put(x + 22, y - 5, ID.spawner);
      put(x + 38, y - 1, ID.spawner);
      put(x + 2, y - 1, ID.truhe);
      put(x + 27, y - 5, ID.truhe);
      put(x + 43, y - 1, ID.truhe);
      put(x + 5, y - 1, ID.kupfergitter);
      put(x + 40, y - 1, ID.kupfergitter);
      put(x + 20, y - 5, ID.platteS);
      put(x + 19, y - 5, SPEND[0]);
      return;
    }
    /* Antike Stadt: das große Tor, Sculk und Seelenlicht. Hier hilft leise sein. */
    if (art === 'stadt') {
      for (let q = 0; q < 60; q++) {
        for (let k = 1; k < 14; k++) if ((q > 2 && q < 57) || k < 9) put(x + q, y - k, 0);
        put(x + q, y, Z(q, 3) < 0.35 ? ID.sculk : Z(q, 4) < 0.5 ? ID.schieferf : ID.schieferz);
      }
      for (let k = 1; k < 11; k++) {
        put(x + 24, y - k, ID.tiefverst);
        put(x + 36, y - k, ID.tiefverst);
      }
      for (let q = 24; q < 37; q++) put(x + q, y - 11, ID.tiefverst);
      for (const X of [6, 44]) {
        kasten(x + X, y, 11, 6, (q, k) => (Z(q + X, k) < 0.3 ? ID.schieferr : ID.schieferz));
        for (const k of [1, 2]) {
          put(x + X, y - k, 0);
          put(x + X + 10, y - k, 0);
        }
        put(x + X + 5, y - 1, ID.truhe);
        put(x + X + 3, y - 1, ID.seelenlaterne);
        put(x + X + 7, y - 1, ID.teppich + 12);
      }
      for (const q of [2, 20, 40, 57]) put(x + q, y - 1, ID.seelenfeuer);
      for (const q of [19, 28, 33, 41]) put(x + q, y - 1, ID.sculksensor);
      put(x + 30, y, ID.katalysator);
      put(x + 31, y - 1, ID.kreischer);
      put(x + 26, y - 1, ID.truhe);
    }
  }
  /* Festung mit dem Endportal: eine alle 1600 Blöcke. Liefert [x, y] oder null, wo noch die alte Landschaft liegt. */
  const FEST = 1600;
  function feste(k) {
    const { g } = MC;
    const x = k * FEST + 500 + Math.floor(misch(g.s + 90, k) * 600);
    return Math.abs(x) > WEIT || frueher(x - 10) || frueher(x + 80)
      ? null
      : [x, 112 + Math.floor(misch(g.s + 91, k) * 40)];
  }
  const naechsteFeste = x => {
    let b = null;
    const k = Math.floor(x / FEST);
    for (let i = k - 9; i <= k + 9; i++) {
      const f = feste(i);
      if (f && (!b || Math.abs(f[0] + 58 - x) < Math.abs(b[0] + 58 - x))) b = f;
    }
    return b;
  };
  function festeBauen([x, y], put) {
    const Z = (a, c = 0) => misch(MC.g.s + 92, x + a, y + c),
      W0 = (q, k) => {
        const z = Z(q, k);
        return z < 0.2 ? ID.moosz : z < 0.38 ? ID.rissz : z < 0.44 ? ID.bruch : ID.steinz;
      },
      kasten = (X, b0, h, Y = y) => {
        for (let q = 0; q < b0; q++)
          for (let k = 0; k < h; k++)
            put(X + q, Y - k, q === 0 || q === b0 - 1 || k === 0 || k === h - 1 ? W0(X - x + q, k) : 0);
      },
      tuer = (X, m) => {
        for (const k of [1, 2]) put(X, y - k, m);
      };
    kasten(x, 14, 7);
    kasten(x + 13, 20, 10);
    kasten(x + 32, 14, 7);
    kasten(x + 45, 26, 13);
    for (const X of [13, 32, 45]) tuer(x + X, X === 45 ? ID.eisentuer1 : ID.tuer);
    tuer(x, 0);
    tuer(x + 70, 0);
    put(x + 4, y - 1, ID.truhe);
    put(x + 7, y - 4, ID.fackel, 1);
    put(x + 10, y - 1, ID.steins);
    put(x + 7, y - 1, ID.spawner);
    for (let q = 15; q < 31; q++)
      if (q % 4 !== 2)
        for (let k = 1; k < 8; k++)
          if (k !== 4) put(x + q, y - k, ID.regal);
          else put(x + q, y - 4, BRETT[1]);
    for (const q of [18, 22, 26, 30]) for (let k = 1; k < 9; k++) put(x + q, y - k, q === 22 ? ID.leiter : 0);
    put(x + 26, y - 1, ID.lesepult);
    put(x + 18, y - 1, ID.truhe);
    put(x + 30, y - 6, ID.laterne);
    for (const k of [3, 4, 5]) put(x + 36, y - k, ID.gitter);
    put(x + 40, y - 5, ID.kette);
    put(x + 43, y - 1, ID.truhe);
    /* Der Portalraum: Stufen, Lava darunter, fünf Rahmen. Manche haben ihr Auge schon. */
    for (let q = 51; q < 65; q++)
      for (let k = 1; k < 4; k++)
        if (q >= 50 + k && q <= 65 - k) put(x + q, y - k, q > 54 && q < 62 && k < 3 ? ID.lava : W0(q, k));
    for (let q = 56; q < 61; q++) put(x + q, y - 3, Z(q, 77) < 0.22 ? ID.rahmen1 : ID.rahmen);
    put(x + 47, y - 1, ID.spawner);
    put(x + 67, y - 1, ID.seelenlaterne);
    put(x + 48, y - 9, ID.kette);
    put(x + 63, y - 10, ID.laterne);
  }
  const portalVoll = (x, y) => {
    let l = x;
    while (B[MC.welt.at(l - 1, y)] && B[MC.welt.at(l - 1, y)].t[0] === 'rahmen') l--;
    for (let q = 0; q < 5; q++) if (MC.welt.at(l + q, y) !== ID.rahmen1) return null;
    return l;
  };
  return { wasUnten, untergrund, FEST, feste, naechsteFeste, festeBauen, portalVoll };
})();
