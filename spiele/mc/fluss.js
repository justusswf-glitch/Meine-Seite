'use strict';
/* „Meine Kraft“: was von allein weitergeht: Wasser, Lava, rutschender Sand.
   Läuft auch auf dem Server. */
MC.fluss = (() => {
  const { CW, WY, GLUT } = MC.werte;
  const { B, ID, DX, DY, FLU } = MC.bloecke;
  const { beute } = MC.dinge;
  const { cxVon, at, set, solid } = MC.welt;

  /* ---------- Was von allein weitergeht: Flüssigkeiten, Redstone, rutschender Sand ----------
     Ändert sich ein Block, kommen er und seine Nachbarn auf den Zettel g.q (Stelle → Zeit). gang() sieht zur Zeit nach,
     was dort zu tun ist.
     Nur geladene Stücke rechnen. Der Zettel wird nicht gesichert: Beim Laden eines Stücks kommen alle gebauten
     Schaltungen und Flüssigkeiten wieder darauf. */
  // online setzt der Server und sagt es allen. Meldungen: Beute, Ton, Knall und gezündetes TNT
  const um = { setze: set, sag: () => {}, tabu: () => false };
  const stelle = (x, y) => x * WY + y,
    ton = (n, x, y, z) => um.sag('ton', n, x + 0.5, y + 0.5, z),
    beiMir = (x, y) => {
      const c = y < 0 || y >= WY ? null : MC.g.ch.get(cxVon(x));
      return c ? c.m[y * CW + x - cxVon(x) * CW] : 0;
    };
  const FRIST = { fackel: 0.1, beob: 0.1, sensor: 2, sculk: 0.3 },
    frist = (q, y) =>
      q.fl ? (q.fq === ID.wasser ? 0.25 : y > GLUT ? 0.5 : 1.5) : q.rs ? FRIST[q.rs] || 0.05 : q.rutsch ? 0.05 : -1;
  function merke(x, y, s) {
    const { g } = MC;
    const k = stelle(x, y), z = g.uhr + s, a = g.q.get(k);
    if (a === undefined || a > z) g.q.set(k, z);
  }
  function wecke(x, y) {
    for (let a = -2; a <= 2; a++)
      for (let c = Math.abs(a) - 2; c <= 2 - Math.abs(a); c++) {
        const n = beiMir(x + a, y + c), q = n && B[n];
        if (!q || (Math.abs(a) + Math.abs(c) > 1 && !q.rs)) continue;
        const s = frist(q, y + c);
        if (s >= 0) merke(x + a, y + c, s);
      }
    for (let d = 0; d < 4; d++) {
      const X = x - DX[d], Y = y - DY[d], q = B[beiMir(X, Y)];
      if (q && q.rs === 'beob' && q.dir === d && !q.an) {
        MC.g.w.set(stelle(X, Y), 1);
        merke(X, Y, 0.1);
      }
    }
  }
  /* Beim Laden eines Stücks: gebaute Schaltungen und Flüssigkeiten sehen einmal nach dem Rechten. erst: ihr jetziger
     Strom gilt nicht als neuer. */
  const aufwachen = (x, y, n) => {
    const q = B[n], s = frist(q, y);
    if (s < 0) return;
    merke(x, y, s + 0.2);
    if (q.rs) MC.g.erst.add(stelle(x, y));
  };
  function gang(dt, ps) {
    const { g } = MC;
    g.uhr += dt;
    MC.redstone.tritt(ps);
    if (!g.q.size) return;
    const l = [];
    for (const [k, z] of g.q)
      if (z <= g.uhr) {
        l.push(k);
        if (l.length >= 400) break;
      }
    for (const k of l) {
      g.q.delete(k);
      const y = ((k % WY) + WY) % WY, x = (k - y) / WY;
      if (g.ch.has(cxVon(x)) && !um.tabu(x, y)) schalte(x, y);
    }
  }
  function schalte(x, y) {
    const n = at(x, y), q = B[n];
    if (!q) return;
    if (q.fl) {
      fliess(x, y, q);
      return;
    }
    if (q.rs && ((q.boden && !solid(x, y + 1)) || (q.halt && MC.redstone.halter(x, y) < 0))) {
      um.setze(x, y, 0);
      um.sag('beute', x, y, beute(n));
      return;
    }
    if (q.rutsch && y < WY - 3 && nachgiebig(at(x, y + 1))) {
      const u = at(x, y + 1), fl = u && B[u].fl;
      if (u && !fl) um.sag('beute', x, y + 1, beute(u));
      um.setze(x, y + 1, n);
      um.setze(x, y, fl ? u : 0);
      return;
    }
    const f = MC.redstone.SCHALT[q.rs];
    if (f) f(x, y, q, n);
  }

  /* Flüssigkeiten wie im Original: nach unten zuerst, sonst zur Seite und dabei zum nächsten Loch hin. Wasser reicht
     sieben Felder weit, Lava drei, in der Unterwelt auch sieben. */
  // Luft, Wasser und Pflanzen halten nichts auf
  const nachgiebig = n => {
    const q = B[n];
    return !q || !!(q.fl || (q.soft && !q.nass && !q.trocken));
  };
  const pegel = (x, y, L) => {
      const q = B[at(x, y)];
      return !q ? 99 : q.fl ? (q.fq === L ? (q.pg === 8 ? 0 : q.pg) : 99) : q.nass && L === ID.wasser ? 0 : 99;
    },
    quelle = (x, y) => {
      const q = B[at(x, y)];
      return !!q && (at(x, y) === ID.wasser || !!q.nass);
    };
  const offenFuer = (n, L) => {
    const q = B[n];
    return q && q.fl ? q.fq === L : nachgiebig(n);
  };
  function loch(x, y, d, L, weit) {
    for (let i = 1; i <= weit + 1; i++) {
      if (!offenFuer(at(x + d * i, y), L)) return i === 1 ? 99 : 50;
      if (offenFuer(at(x + d * i, y + 1), L)) return i;
    }
    return 50;
  }
  function giess(x, y, n) {
    const a = at(x, y);
    if (a && !B[a].fl) um.sag('beute', x, y, beute(a));
    um.setze(x, y, n);
  }
  function fliess(x, y, q) {
    const L = q.fq, lava = L === ID.lava, ab = lava && y < GLUT ? 2 : 1, F = FLU[L], u = at(x, y + 1);
    if (lava)
      for (const [a, c] of [[0, -1], [1, 0], [-1, 0]])
        if (pegel(x + a, y + c, ID.wasser) < 99) {
          um.setze(x, y, q.pg ? ID.bruch : ID.obsidian);
          ton('zisch', x, y);
          return;
        }
    if (q.pg) {
      // nur Quellen bleiben von allein
      let z = 8;
      if (pegel(x, y - 1, L) === 99) {
        z = Math.min(pegel(x - 1, y, L), pegel(x + 1, y, L)) + ab;
        if (!lava && quelle(x - 1, y) && quelle(x + 1, y) && (solid(x, y + 1) || quelle(x, y + 1))) z = 0;
        if (z > 7) z = -1;
      }
      if (z !== q.pg) {
        um.setze(x, y, z < 0 ? 0 : F[z]);
        return;
      }
    }
    if (lava && B[u] && B[u].fq === ID.wasser) {
      um.setze(x, y + 1, ID.stein);
      ton('zisch', x, y + 1);
      return;
    }
    if (y < WY - 3 && offenFuer(u, L)) {
      const p = B[u] && B[u].fl ? B[u].pg : -1;
      if (p < 0 || (p > 0 && p < 8)) {
        giess(x, y + 1, F[8]);
        return;
      }
      if (q.pg) return;
    }
    const e = (q.pg === 8 ? 0 : q.pg) + ab;
    if (e > 7) return;
    const r = loch(x, y, 1, L, lava ? 2 : 4), l = loch(x, y, -1, L, lava ? 2 : 4), m = Math.min(r, l);
    if (m === 99) return;
    for (const [d, v] of [[1, r], [-1, l]])
      if (v === m) {
        const a = at(x + d, y);
        if (!a || !B[a].fl) giess(x + d, y, F[e]);
      }
  }
  /* Wohin fließendes Wasser zieht: -1 links, 1 rechts, dazu nach unten */
  const zug = (x, y) => {
    const q = B[at(x, y)];
    if (!q || !q.fl || !q.pg || q.pg === 8) return 0;
    const l = pegel(x - 1, y, q.fq),
      r = pegel(x + 1, y, q.fq),
      frei = X => offenFuer(at(X, y), q.fq);
    return Math.sign((l < q.pg ? 1 : 0) - (r < q.pg ? 1 : 0) || (frei(x + 1) ? 1 : 0) - (frei(x - 1) ? 1 : 0));
  };
  return { um, stelle, ton, beiMir, merke, wecke, aufwachen, gang, pegel, zug };
})();
