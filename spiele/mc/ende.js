'use strict';
/* „Meine Kraft“: das Ende: eine Insel im Nichts, darauf Obsidiantürme und das Ausgangsportal, weit draußen kleinere
   Inseln mit Städten.
   Läuft auch auf dem Server. */
MC.ende = (() => {
  const { CW, WY, ENDX, EY } = MC.werte;
  const { ID } = MC.bloecke;
  const { ENDE, ENDHOCH } = MC.landschaften;
  const { misch, n1, n2 } = MC.oberflaeche;

  /* ---------- Das Ende: eine Insel im Nichts, darauf Obsidiantürme und das Ausgangsportal, weit draußen kleinere
     Inseln mit Städten ---------- */
  const TURM = [-84, -66, -48, -30, 30, 48, 66, 84],
    turm = i => {
      const { g } = MC;
      const x = ENDX + TURM[i];
      return { x, h: 14 + Math.floor(misch(g.s + 93, i) * 18), kaefig: misch(g.s + 94, i) < 0.3 };
    };
  const endBoden = x => EY - Math.round(n1(MC.g.s + 95, x / 24) * 2.4 * (Math.abs(x - ENDX) < 9 ? 0 : 1)),
    STADT = 230;
  /* Eine Insel weiter draußen: [oben, unten] oder null */
  function insel(x) {
    const { g } = MC;
    const n = n1(g.s + 96, x / 64) + n1(g.s + 97, x / 21) * 0.18;
    if (n < -0.05) return null;
    const o = EY + Math.round(n1(g.s + 98, x / 90) * 16 + n1(g.s + 95, x / 18) * 1.5);
    return [o, o + 3 + Math.round((n + 0.05) * 34)];
  }
  function endstadt(j) {
    const { g } = MC;
    const x = ENDX + j * STADT + 60 + Math.floor(misch(g.s + 99, j) * 90);
    if (Math.abs(x - ENDX) < 330 || misch(g.s + 100, j) > 0.6) return null;
    const i = insel(x + 7);
    return i && insel(x) && insel(x + 14) ? [x, i[0]] : null;
  }
  function erzeugeEnde(cx, m, top, bi, put) {
    const s = MC.g.s, x0 = cx * CW;
    for (let i = 0; i < CW; i++) {
      const x = x0 + i, d = Math.abs(x - ENDX);
      let o = WY - 1, u = 0;
      bi[i] = d < 260 ? ENDE : ENDHOCH;
      if (d < 106) {
        o = endBoden(x);
        u = o + 6 + Math.round((1 - (d * d) / 11236) * 40 + n1(s + 96, x / 9) * 4);
      } else if (d >= 260) {
        const q = insel(x);
        if (q) [o, u] = q;
      }
      top[i] = o;
      for (let y = o; y < u; y++) if (!(y > o + 4 && n2(s + 97, x / 11, y / 7) > 0.6)) m[y * CW + i] = ID.endstein;
    }
    /* Türme: oben Urgestein, dort sitzt der Kristall. Um manche ist ein Käfig. */
    for (let i = 0; i < TURM.length; i++) {
      const t = turm(i);
      if (t.x + 4 < x0 || t.x - 4 >= x0 + CW) continue;
      const y = endBoden(t.x);
      for (let q = -2; q <= 2; q++) for (let k = -8; k <= t.h; k++) put(t.x + q, y - k, ID.obsidian);
      put(t.x, y - t.h, ID.fels);
      if (t.kaefig)
        for (let k = 1; k < 4; k++)
          for (let q = -2; q <= 2; q++) if (Math.abs(q) === 2 || k === 3) put(t.x + q, y - t.h - k, ID.gitter);
    }
    if (ENDX + 5 >= x0 && ENDX - 5 < x0 + CW) {
      for (let q = -3; q <= 3; q++) {
        put(ENDX + q, EY, ID.fels);
        if (Math.abs(q) === 3) put(ENDX + q, EY - 1, ID.fels);
      }
      for (let k = 1; k < 5; k++) put(ENDX, EY - k, ID.fels);
      put(ENDX - 1, EY - 3, ID.seelenlaterne);
      put(ENDX + 1, EY - 3, ID.seelenlaterne);
    }
    // hier kommt man an
    if (ENDX - 95 >= x0 && ENDX - 103 < x0 + CW)
      for (let q = -2; q <= 2; q++) {
        const y = endBoden(ENDX - 98);
        for (let k = 1; k < 5; k++) put(ENDX - 98 + q, y - k, 0);
        put(ENDX - 98 + q, y, ID.obsidian);
      }
    /* Choruspflanzen */
    for (let a = Math.floor((x0 - 4) / 9); a <= Math.floor((x0 + CW + 4) / 9); a++) {
      const x = a * 9 + Math.floor(misch(s + 101, a) * 6),
        q = Math.abs(x - ENDX) > 280 && insel(x),
        z = misch(s + 102, a);
      if (!q || z > 0.55) continue;
      const n = 3 + Math.floor(z * 12);
      for (let k = 1; k <= n; k++) put(x, q[0] - k, ID.chorus, 1);
      put(x, q[0] - n - 1, ID.chorusbluete, 1);
      for (const [d, k] of [[-1, 2], [1, 3]])
        if (n > k + 1) {
          put(x + d, q[0] - k, ID.chorus, 1);
          put(x + d, q[0] - k - 1, ID.chorusbluete, 1);
        }
    }
    for (let j = Math.floor((x0 - ENDX - 160) / STADT); j <= Math.floor((x0 - ENDX + CW) / STADT); j++) {
      const c = endstadt(j);
      if (!c || c[0] > x0 + CW + 4 || c[0] + 24 < x0) continue;
      const [x, y] = c,
        Z = (a, b) => misch(s + 103, x + a, b);
      for (let r = 0; r < 4; r++) {
        const b0 = r % 2 ? 11 : 15, X = x + ((15 - b0) >> 1), Y = y - r * 7;
        for (let q = 0; q < b0; q++)
          for (let k = 0; k < 8; k++) {
            const w = q === 0 || q === b0 - 1, l = k === 0 || k === 7;
            put(
              X + q,
              Y - k,
              w && l ? ID.purpurs : w ? (k === 3 || k === 4 ? ID.buntglas + 14 : ID.endz) : l ? ID.purpur : 0
            );
          }
        put(X + 4, Y - 1, r === 3 ? ID.truhe : ID.endstab);
        put(X + b0 - 4, Y - 1, r === 1 || r === 3 ? ID.truhe : 0);
        for (let k = 0; k < 8; k++) if (r < 3) put(x + 7, Y - 1 - k, ID.leiter);
      }
      for (let q = 0; q < 15; q++)
        for (let k = 0; k < 14 && (!insel(x + q) || y + k < insel(x + q)[0]); k++) put(x + q, y + k, ID.endstein);
      for (const k of [1, 2]) {
        put(x, y - k, ID.tuer);
        put(x + 14, y - k, ID.tuer);
      }
      for (let q = 0; q < 9; q++) put(x + 3 + q, y - 28 - 1, q % 2 ? 0 : ID.endstab);
      put(x + 7, y - 29, ID.drachenkopf);
    }
  }
  return { TURM, turm, endBoden, STADT, insel, endstadt, erzeugeEnde };
})();
