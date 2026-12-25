'use strict';
/* „Stellung halten“: Kühlen, EMP, Railgun, Fähigkeit und Verstärkung auslösen, allein und im Koop.
   Läuft nur im Browser. */
BF.bedienung = (() => {
  const { FAEH } = BF.werte;
  const { sockel, ziele, zuSehen, meinTu } = BF.stand;
  const { kuehl, railAn, railLos, railgun, emp } = BF.geschuetz;
  const { stoert, faehig, hilfe } = BF.faehigkeiten;
  const { msg } = BF.anzeige;
  const { ton, strahl } = BF.effekte;
  const { zielWinkel } = BF.runde;

  /* rail: Railgun wird gerade bedient. scharf: am Handy getippt, der nächste Druck aufs Spielfeld lädt. lade: lädt
     gerade. */
  function kuehlen() {
    const u = meinTu(), G = zuSehen();
    if (!u || !G || ST.mode !== 'play' || G.aus) return;
    const T = BF.on ? Netz.zeit() : G.uhr, r = kuehl(u, T);
    if (!r) return;
    if (BF.on) Netz.sag(['k', Math.round(T * 1000)]);
    if (r > 0) {
      msg('Perfekt gekühlt: 4 Sekunden Dauerfeuer', 1600, 2);
      ton('kuehl');
    } else {
      msg('Daneben', 1200, 2);
      ton('daneben');
    }
  }
  function empLos() {
    const G = zuSehen();
    if (!G || ST.mode !== 'play' || G.aus) return;
    if (G.ev === 'ion' && G.phase === 'kampf') {
      msg('Der Ionensturm stört den EMP', 1300, 1);
      ton('fehler');
      return;
    }
    if (BF.on) {
      if (!G.emp) Netz.sag(['e']);
      return;
    }
    emp(BF.g.tu[0]);
  }
  function faehigLos() {
    const G = zuSehen(), u = meinTu();
    if (!G || !u || ST.mode !== 'play' || G.aus) return;
    const T = BF.on ? Netz.zeit() : G.uhr, st = stoert();
    if (st || T < u.fBis) {
      msg(st ? 'Ein Störer blockiert deine Fähigkeit' : `${FAEH[u.fa].n} lädt noch nach`, 1100, 0);
      ton('fehler');
      return;
    }
    if (BF.on) {
      Netz.sag(['a', Math.round(BF.aim.x), Math.round(BF.aim.y)]);
      return;
    }
    faehig(u, BF.aim.x, BF.aim.y);
  }
  function hilfeLos() {
    const G = zuSehen();
    if (!G || ST.mode !== 'play' || G.aus) return;
    if (BF.on) {
      if (BF.on.hilfeDa) Netz.sag(['v']);
      return;
    }
    hilfe(BF.g.tu[0], false);
  }
  let railT = null; // Ladeton, hört beim Loslassen auf
  function railAuf(q) {
    // laden beginnen. q: Q-Taste, Knopf oder Tipp aufs Spielfeld
    const u = meinTu(),
      G = zuSehen();
    if (!u || !G || G.aus || ST.mode !== 'play' || u.rq >= 0) return;
    const T = BF.on ? Netz.zeit() : G.uhr;
    if (!railAn(u, T)) {
      msg('Railgun lädt noch nach', 900, 0);
      ton('fehler');
      return;
    }
    BF.rail = { lade: true, quelle: q || 'q' };
    BF.fire = false;
    if (BF.on) Netz.sag(['rs', Math.round(T * 1000)]);
    railT = ton('railLade', sockel(u.seat).x);
  }
  function railZu(abbruch) {
    // loslassen: feuern
    const u = meinTu(),
      G = zuSehen();
    BF.rail = null;
    if (railT) {
      railT.stopp();
      railT = null;
    }
    if (!u || !G || u.rq < 0) return;
    if (abbruch) {
      u.rq = -1;
      if (BF.on) Netz.sag(['rx']);
      return;
    }
    const T = BF.on ? Netz.zeit() : G.uhr, a = zielWinkel(u), q = railLos(u, T, a);
    if (q < 0) {
      if (BF.on) Netz.sag(['rx']);
      return;
    }
    BF.shake = Math.max(BF.shake, 0.15);
    ton('railSchuss', sockel(u.seat).x);
    if (BF.on) {
      Netz.sag(['r', Math.round(a * 1000), Math.round(T * 1000)]);
      strahl(u, a, -1);
      return;
    }
    railgun(u, a, q);
  }
  const toW = (x, y) => ziele(x / BF.k - BF.ox, y / BF.k - BF.oy - (ST.touch ? 46 : 0));
  return { kuehlen, empLos, faehigLos, hilfeLos, railAuf, railZu, toW };
})();
