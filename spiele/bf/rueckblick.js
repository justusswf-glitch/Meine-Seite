'use strict';
/* „Stellung halten“: Koop. Ein später Schuss trifft, was der Schütze gesehen hat, dafür stellt der Server die Gegner
   kurz zurück.
   Läuft auch auf dem Server. */
BF.rueckblick = (() => {
  const { kugel } = BF.treffer;
  const { railgun } = BF.geschuetz;

  const LISTEN = () => [BF.g.en, BF.g.foe, BF.g.kap, BF.g.stein];
  function merke(T) {
    const { g } = BF;
    const f = [T];
    for (const l of LISTEN()) for (const o of l) f.push(o, o.x, o.y, o.z || 1, o.u || 0);
    g.hist.push(f);
    while (g.hist.length > 2 && g.hist[1][0] < T - 0.6) g.hist.shift();
  }
  /* Stellt alle auf ihre Orte zur Zeit T. zurueck() setzt alles wieder auf jetzt. */
  function damals() {
    const jetzt = new Map();
    for (const l of LISTEN()) for (const o of l) jetzt.set(o, [o.x, o.y, o.z, o.u]);
    let fi = 0;
    const zu = T => {
      const h = BF.g.hist;
      if (!h.length) return;
      while (fi < h.length - 1 && h[fi + 1][0] <= T) fi++;
      const f = h[fi];
      for (const o of jetzt.keys()) o.nix = 1;
      for (let i = 1; i < f.length; i += 5) {
        const o = f[i];
        if (jetzt.has(o)) {
          o.nix = 0;
          o.x = f[i + 1];
          o.y = f[i + 2];
          if (o.z !== undefined) o.z = f[i + 3];
          if (o.type && o.u !== undefined) o.u = f[i + 4];
        }
      }
    };
    zu.zurueck = () => {
      for (const [o, [x, y, z, u]] of jetzt) {
        o.nix = 0;
        o.x = x;
        o.y = y;
        if (z !== undefined) o.z = z;
        if (o.type && u !== undefined) o.u = u;
      }
    };
    return zu;
  }
  /* Kugeln bs, abgefeuert zur Sichtzeit Tv: erst durch die Vergangenheit bis jetzt, danach fliegen sie weiter wie alle
     */
  function rueck(bs, Tv) {
    const { g } = BF;
    const lag = g.uhr - Tv;
    if (lag <= 0 || !g.hist.length) return;
    const zu = damals(), dS = 1 / 40;
    BF.REW = { T: Tv };
    try {
      for (let s = 0; s < lag; s += dS) {
        BF.REW.T = Tv + s;
        zu(BF.REW.T);
        const st = Math.min(dS, lag - s);
        for (const b of bs) if (b.l > 0 && kugel(b, st)) b.l = 0;
      }
    } finally {
      zu.zurueck();
      BF.REW = null;
    }
    for (const b of bs) b.l -= lag;
  }
  function railDamals(u, a, q, Tv) {
    const zu = BF.g.hist.length ? damals() : null;
    if (zu) {
      BF.REW = { T: Tv };
      zu(Tv);
    }
    try {
      return railgun(u, a, q);
    } finally {
      if (zu) {
        zu.zurueck();
        BF.REW = null;
      }
    }
  }
  return { merke, rueck, railDamals };
})();
