'use strict';
/* „Meine Kraft“: Abbauen, Setzen, Sprengen und Wachsen.
   Läuft auch auf dem Server. */
MC.abbau = (() => {
  const { WY } = MC.werte;
  const { B, ID, KEIM, ANZ } = MC.bloecke;
  const { beute } = MC.dinge;
  const { SP } = MC.rezepte;
  const { baum } = MC.baeume;
  const { at, dach, solid } = MC.welt;
  const { um } = MC.fluss;
  const { halter } = MC.redstone;

  // ef: Stufe von Effizienz
  const dauer = (n, st, ef = 0) => {
    const K = B[n];
    return K.h / ((K.w === 'p' ? SP[st] : K.w ? 1 + st * 0.7 : 1 + st * 0.35) * (1 + ef * 0.3));
  };
  const passt = (x, y, n) => {
    const a = at(x, y), q = B[a];
    if (a && !(q.soft && (q.fl || (q.boden && a !== ID.fackel && !q.rs)))) return false;
    if (y < 1 || y >= WY - 2) return false;
    if (
      (n && B[n] && B[n].boden && !B[n].nass && n !== ID.fackel && !solid(x, y + 1)) ||
      (n && B[n] && B[n].halt && halter(x, y) < 0)
    )
      return false;
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => {
      const z = at(x + u, y + v);
      return z > 0 && (!B[z].soft || z === ID.leiter || z === ID.kette);
    });
  };
  /* Nimmt den Block weg und räumt auf: Pflanzen darüber fallen, Sand rutscht nach. Wasser kommt von allein, siehe
     fliess. Liefert die Beute. */
  function abbau(x, y, gl, ganz) {
    const n = at(x, y), l = beute(n, gl, ganz);
    um.setze(x, y, B[n].nass ? ID.wasser : 0);
    let Y = y;
    while (Y > 0 && B[at(x, Y - 1)] && B[at(x, Y - 1)].rutsch) {
      um.setze(x, Y, at(x, Y - 1));
      um.setze(x, Y - 1, 0);
      Y--;
    }
    for (let q = Y - 1; q > 0; q--) {
      const a = at(x, q);
      if (a && B[a].boden && (q === Y - 1 || a === n || a === at(x, q + 1) || !at(x, q + 1))) {
        l.push(...beute(a));
        um.setze(x, q, B[a].nass ? ID.wasser : 0);
      } else break;
    }
    return l;
  }
  /* Ein Knall reißt Blöcke heraus. Liefert, was dabei zerstört wurde. */
  function sprenge(x, y, r) {
    let n = 0;
    for (let X = -r; X <= r; X++)
      for (let Y = -r; Y <= r; Y++) {
        if (X * X + Y * Y > r * r + 0.5) continue;
        const a = at(x + X, y + Y), q = B[a];
        if (!a || q.h > 3 || q.fl || a === ID.truhe || q.rs === 'tnt') continue;
        um.setze(x + X, y + Y, 0);
        n++;
      }
    return n;
  }
  /* Setzlinge und Weizen wachsen: je Spieler ab und zu eine Spalte in der Nähe ansehen */
  function wachse(dt, ps) {
    for (const p of ps)
      if (Math.random() < dt * 2) {
        const x = Math.floor(p.x + rnd(-30, 30)), y = dach(x) - 1;
        reif(x, y, 0.35);
      }
  }
  function reif(x, y, chance = 1) {
    const { g } = MC;
    const n = at(x, y), hz = KEIM.indexOf(n);
    if (B[n] && B[n].reift) {
      if (Math.random() > chance) return false;
      um.setze(x, y, B[n].reift);
      return true;
    }
    if (hz < 0 || Math.random() > chance) return false;
    um.setze(x, y, 0);
    baum(hz, x, y + 1, Math.random(), (X, Y, m, frei) => {
      if (!frei || !at(X, Y)) if (!solid(X, Y) || B[at(X, Y)].halb) um.setze(X, Y, m);
    });
    g.gewachsen = (g.gewachsen || 0) + 1;
    return true;
  }
  const setzbar = n => n > 0 && n < ANZ && !B[n].nie,
    legbar = n => n > 0 && n < ANZ && (!B[n].nie || !!B[n].legt),
    dingVon = n => {
      const q = B[n];
      return n === ID.leitung
        ? ID.redstone
        : n === ID.wasser
          ? ID.wassereimer
          : n === ID.lava
            ? ID.lavaeimer
            : n === ID.beeren
              ? ID.beere
              : q.zu || PFLANZT.get(n) || n;
    },
    PFLANZT = new Map(
      Object.values(ID)
        .filter(n => B[n] && B[n].pflanzt)
        .map(n => [ID[B[n].pflanzt], n])
    );
  return { dauer, passt, abbau, sprenge, wachse, reif, setzbar, legbar, dingVon };
})();
