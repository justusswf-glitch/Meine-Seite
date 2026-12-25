'use strict';
/* „Meine Kraft“: Bäume, Riesenpilze und Eiszapfen.
   Läuft auch auf dem Server. */
MC.baeume = (() => {
  const { ID, HOLZ, STAMM, LAUB } = MC.bloecke;
  const { misch } = MC.oberflaeche;

  function baum(hz, x, y, z, put) {
    const st = STAMM[hz],
      lb = LAUB[hz],
      w = HOLZ[hz][6],
      n =
        { rund: 4, hoch: 6, kegel: 6, riese: 9, schirm: 5, breit: 5, wurzel: 5, palme: 6, pilz: 6 }[w] +
        Math.floor(z * 3),
      l = (X, Y) => put(x + X, Y, lb, 1),
      reihe = (Y, r, ab = 0) => {
        for (let X = -r; X <= r; X++) if (!(ab && Math.abs(X) === r && misch(MC.g.s + 61, x + X, Y) < ab)) l(X, Y);
      },
      o = y - n;
    if (w === 'kegel') {
      l(0, o - 1);
      for (let k = 0; k < n - 1; k++) reihe(o + k, k % 3 === 0 ? 1 : k % 3 === 1 ? 2 : k > 4 ? 3 : 1);
    } else if (w === 'schirm') {
      reihe(o - 1, 2);
      reihe(o, 4, 0.3);
      put(x + 1, o + 1, st, 1);
      put(x + 2, o, st, 1);
    } else if (w === 'palme') {
      for (const [X, Y] of [
        [0, -1], [1, -1], [-1, -1], [2, -1], [-2, -1], [3, 0], [-3, 0], [4, 1], [-4, 1], [1, 0], [-1, 0],
      ])
        l(X, o + Y);
    } else if (w === 'pilz') {
      reihe(o - 1, 2);
      reihe(o, 3);
      l(-3, o + 1);
      l(3, o + 1);
      l(-3, o + 2);
      put(x + 1, o + 1, ID.leuchtpilz, 1);
    } else {
      const R = { riese: 4, breit: 4, wurzel: 3 }[w] || 2;
      reihe(o - 2, R - 1);
      reihe(o - 1, R, 0.4);
      reihe(o, R, 0.2);
      reihe(o + 1, R, 0.5);
      if (R > 3) reihe(o + 2, R - 1, 0.6);
    }
    for (let k = 1; k <= n; k++) put(x, y - k, st);
    if (w === 'wurzel')
      for (const X of [-2, 2]) {
        put(x + X, y - 1, st, 1);
        put(x + X / 2, y - 2, st, 1);
      }
  }
  function riesenpilz(x, y, z, put) {
    const n = 4 + Math.floor(z * 3), h = z < 0.5 ? ID.pilzr : ID.pilzb;
    for (let k = 1; k <= n; k++) put(x, y - k, ID.pilzs);
    for (let X = -3; X <= 3; X++) {
      put(x + X, y - n - 1, h, 1);
      if (Math.abs(X) < 2) put(x + X, y - n - 2, h, 1);
    }
    put(x - 3, y - n, h, 1);
    put(x + 3, y - n, h, 1);
  }

  /* Eisturm */
  function zapfen(x, y, z, put) {
    const n = z < 0.12 ? 18 : 4 + Math.floor(z * 9), b0 = n > 12 ? 2 : 1;
    for (let k = -2; k < n; k++)
      for (let q = -b0; q <= b0; q++)
        if (Math.abs(q) <= b0 * (1 - k / n) + 0.3) put(x + q, y - k, k % 5 === 4 ? ID.blaueis : ID.packeis);
  }
  return { baum, riesenpilz, zapfen };
})();
