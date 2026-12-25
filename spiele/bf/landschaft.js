'use strict';
/* „Stellung halten“: die gemalte Landschaft der laufenden Karte, Übergang zwischen zwei Akten, Bunker und Mast davor.
   Passt die Spielwelt an den Bildschirm an.
   Läuft nur im Browser. */
BF.landschaft = (() => {
  const { KW, KH, akt } = BF.werte;
  const { ziele, zuSehen } = BF.stand;
  const { flieger, BELAG } = BF.flugkoerper;

  let bauT = 0;
  const SC = new Map();
  function szeneHolen(ka, ak) {
    const { VW, VH, oy, k } = BF;
    const key = [ka, ak, VW, VH, k * ST.dpr, oy].map(v => Math.round(v * 100)).join();
    let s = SC.get(key);
    if (!s) {
      s = { ka, ak, L: BF.karten.szene(ka, ak, { w: VW, h: VH, sc: k * ST.dpr, kr: oy + BF.H * 0.42 }) };
      SC.set(key, s);
      if (SC.size > 3) SC.delete(SC.keys().next().value);
    }
    return s;
  }
  function szene(ka, ak, weich) {
    const n = szeneHolen(ka, ak);
    if (n === BF.SZ) return;
    BF.ALT = weich ? BF.SZ : null;
    BF.altT = BF.ALT ? 3 : 0;
    BF.SZ = n;
  }
  /* Allein passt sich die Welt dem Bildschirm an. Im Tages-Einsatz und im Koop ist sie für alle gleich groß und liegt
     unten in der Mitte, der Himmel und die Berge füllen den Rest des Bildschirms. Beim Ziehen am Fenster malen wir erst
     neu, wenn es stillsteht. */
  function resize(sofort) {
    const { g, aim } = BF;
    BF.fest = !!(BF.on || (g && g.fest));
    if (BF.fest) {
      BF.W = KW;
      BF.H = KH;
      BF.k = Math.min(ST.h / KH, ST.w / KW);
    } else {
      BF.k = Math.min(ST.h / 520, ST.w / 440);
      BF.W = ST.w / BF.k;
      BF.H = ST.h / BF.k;
    }
    BF.VW = ST.w / BF.k;
    BF.VH = ST.h / BF.k;
    BF.ox = BF.fest ? (BF.VW - BF.W) / 2 : 0;
    BF.oy = BF.fest ? BF.VH - BF.H : 0;
    ziele(aim.x, aim.y);
    clearTimeout(bauT);
    if (!g) return;
    const bau = () => {
      const G = zuSehen();
      if (G && ST.g === GAMES.bf) szene(G.karte, akt(G.wave || 1));
    };
    if (sofort === true || !BF.SZ) bau();
    else bauT = setTimeout(bau, 160);
  }
  /* Bunker, Mast und Kuppel vor dem Boden, in Weltkoordinaten. Auf den Bunkern stehen im Koop die Geschütze der
     anderen. dx: Verschiebung beim Zielen (nur allein) */
  const HAUBE =
    typeof Path2D === 'undefined'
      ? null
      : new Path2D(
          'M-55 10C-53 2-50-4-41-4-20-6 18-6 34-4 43-3 45 4 48 10 44 7 40 9 37 7 30 4 24 9 18 6 4 3-8 8-18 6-28 4-34 9-41 7-46 6-50 8-55 10z'
        );
  function deko(c, dx) {
    const { W } = BF;
    const b = BF.H - 480,
      sc = BF.k * ST.dpr,
      bel = BELAG[BF.SZ.ka],
      setz = (art, x, y, s = 1) => {
        c.save();
        c.translate(x + dx, y);
        c.scale(s, 1);
        flieger(c, art, sc, BF.t);
        if (art === 'bunker' && bel) {
          c.fillStyle = bel[BF.SZ.ak];
          c.fill(HAUBE);
        }
        c.restore();
      };
    setz('mast', W / 2 - Math.min(300, W * 0.46), b + 386);
    setz('kuppel', W / 2 + Math.min(310, W * 0.46), b + 400);
    setz('bunker', W / 2 - Math.min(190, W * 0.33), b + 430);
    setz('bunker', W / 2 + Math.min(205, W * 0.34), b + 430, -1);
  }
  /* Beim Verbessern schon malen, was die nächste Welle zeigt, dann ruckelt nichts */
  const vormalen = n =>
    setTimeout(() => {
      const G = zuSehen();
      if (G && BF.SZ && !G.aus) szeneHolen(G.karte, akt(n));
    }, 80);
  return { szene, resize, deko, vormalen };
})();
