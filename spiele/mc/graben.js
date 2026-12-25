'use strict';
/* „Meine Kraft“: Abbauen und Setzen.
   Läuft nur im Browser. */
MC.graben = (() => {
  const { REACH } = MC.werte;
  const { B, ID, KEIM } = MC.bloecke;
  const { wzName } = MC.rezepte;
  const { xpBlock } = MC.zauber;
  const { at, set } = MC.welt;
  const { steht, tabu } = MC.koerper;
  const { gerichtet } = MC.redstone;
  const { dauer, passt, abbau, reif, legbar } = MC.abbau;
  const { zBlock } = MC.zaehlen;
  const { block } = MC.klang;
  const { HERZEN, frei } = MC.ziele;
  const { tue } = MC.fortschritte;
  const { note, have, leiste, give, take, laut, xp, wzFuer, zv } = MC.figur;
  const { benutze } = MC.benutzen;

  const cell = () =>
    MC.ptr
      ? { x: Math.floor((MC.ptr.x - MC.w / 2) / MC.T + MC.g.cx), y: Math.floor((MC.ptr.y - MC.h / 2) / MC.T + MC.g.cy) }
      : null;
  const inReach = c => Math.hypot(c.x + 0.5 - MC.g.p.x, c.y + 0.5 - (MC.g.p.y - 1)) < REACH,
    seltener = m => {
      const { g, t } = MC;
      if (!g.no || t - g.no > 1.6) {
        g.no = t;
        note(m);
      }
    };
  const zu = c => {
    if (!MC.g.on || !tabu(c.x, c.y)) return false;
    seltener('Der Startplatz bleibt frei, damit alle gut ankommen.');
    return true;
  };
  function crumbs(x, y, b, n = 9) {
    for (let i = 0; i < n; i++)
      MC.g.fx.push({
        x: x + Math.random(), y: y + Math.random(), vx: rnd(-3, 3), vy: rnd(-5, 0), l: rnd(0.3, 0.7), c: B[b].c,
        s: rnd(2, 5),
      });
  }
  const stufe = n => MC.g.wz[wzFuer(n)];
  function mine(c, dt) {
    const n = at(c.x, c.y), K = B[n];
    if (!n || K.h > 1e8 || !inReach(c) || zu(c)) {
      MC.g.br = null;
      return;
    }
    const st = stufe(n), z = zv(wzFuer(n));
    if (!frei() && (K.s || 0) > st) {
      seltener(`${K.n}: dafür brauchst du eine ${wzName('pick', K.s)[0]}`);
      MC.g.br = null;
      return;
    }
    if (!MC.g.br || MC.g.br.x !== c.x || MC.g.br.y !== c.y) MC.g.br = { x: c.x, y: c.y, v: 0 };
    MC.g.br.v += dt / (frei() ? 0.12 : dauer(n, st, z.effizienz));
    MC.g.p.arm = 0.2;
    if ((MC.g.snd = (MC.g.snd || 0) - dt) <= 0) {
      MC.g.snd = 0.22;
      block(n, 'grab', c.x, c.y);
      crumbs(c.x, c.y, n, 2);
    }
    if (MC.g.br.v >= 1) {
      MC.g.br = null;
      MC.g.tc = null;
      block(n, 'brich', c.x, c.y);
      crumbs(c.x, c.y, n);
      if (n === ID.truhe) laut('truhe', c.x, c.y);
      if (n === ID.spawner) tue('kaefigweg');
      if (!z.behutsam) xp(xpBlock(n));
      if ([ID.weizenReif, ID.karotteR, ID.kartoffelR, ID.ruebeR].includes(n)) tue('ernte');
      // der Server prüft und schickt die Beute
      if (MC.g.on) {
        set(c.x, c.y, B[n].nass ? ID.wasser : 0);
        Netz.sag(['a', c.x, c.y, st, z.effizienz || 0, z.glueck || 0, z.behutsam || 0]);
        return;
      }
      const l = abbau(c.x, c.y, z.glueck, z.behutsam);
      if (MC.zs) zBlock(MC.zs, n, l);
      l.forEach((q, i) => fund(q[0], q[1], c.x, c.y - i * 0.4));
    }
  }
  function fund(d, k, x, y) {
    const { g, t, zs } = MC;
    if (!B[d]) return;
    if (frei()) {
      if (B[d].nutzt) leiste(d);
      return;
    }
    give(d, k);
    if (!(g.fs > t)) {
      g.fs = t + 0.08;
      laut('plopp', x, y);
    }
    g.got[d] = (g.got[d] || 0) + k;
    if (zs) zs.arten = Object.keys(g.got).length;
    g.tx.push({ x: x + 0.5, y, s: `+${k} ${B[d].n}`, l: 1.1 });
  }
  const jemand = c => steht(MC.g.p, c.x, c.y) || (MC.g.on && [...MC.g.leute.values()].some(p => steht(p, c.x, c.y)));
  const ACKER = () => [
    1,
    2,
    ...[
      'gras', 'podsol', 'myzel', 'savannengras', 'dschungelgras', 'grob', 'wurzelerde', 'schlamm', 'weg', 'moos',
      'schneegras',
    ].map(k => ID[k]),
  ];
  /* Setzt, pflanzt, düngt oder isst, was gerade in der Hand ist */
  function place(c) {
    let n = MC.g.hot[MC.g.sel - 1];
    const q = n && B[n];
    if (!q || !have(n)) return;
    const hier = MC.g.pl === c.x + ',' + c.y;
    if (hier || benutze(n, q, c)) return;
    if (q.duengt) {
      if (!inReach(c)) return;
      MC.g.pl = c.x + ',' + c.y;
      const a = at(c.x, c.y);
      if (!(B[a] && B[a].reift) && !KEIM.includes(a)) {
        seltener('Knochenmehl lässt Setzlinge und Weizen wachsen.');
        return;
      }
      if (MC.g.on) Netz.sag(['n', c.x, c.y, 1]);
      else reif(c.x, c.y);
      take(n, 1);
      MC.kampf.platsch(c.x, c.y, '#b8f08a');
      laut('duenger', c.x, c.y);
      return;
    }
    const platz = inReach(c) && passt(c.x, c.y);
    if (q.pflanzt && platz && ACKER().includes(at(c.x, c.y + 1))) n = ID[q.pflanzt];
    else if (q.iss) {
      if (MC.g.pl === 'mund') return;
      MC.g.pl = 'mund';
      if (frei() || MC.g.p.hp >= HERZEN) {
        seltener('Du bist schon ganz gesund.');
        return;
      }
      MC.g.p.hp = Math.min(HERZEN, MC.g.p.hp + q.iss);
      MC.g.p.arm = 0.2;
      tue('i_' + n);
      take(n, 1);
      MC.anzeige.hearts();
      laut('essen');
      return;
    }
    if (q.pflanzt && n === MC.g.hot[MC.g.sel - 1]) {
      seltener('Das wächst nur auf Erde oder Gras.');
      return;
    }
    if (q.setzt) n = q.setzt;
    if (!legbar(n) || !inReach(c) || !passt(c.x, c.y, n) || zu(c) || (!B[n].soft && !B[n].halb && jemand(c))) return;
    if (q.pflanzt) tue('saat');
    if (n === ID.leitung) tue('leitung');
    n = gerichtet(n, MC.g.p, c.x, c.y);
    MC.g.pl = c.x + ',' + c.y;
    set(c.x, c.y, n);
    if (MC.zs) MC.zs.gebaut++;
    if (MC.g.on) Netz.sag(['s', c.x, c.y, n]);
    take(MC.g.hot[MC.g.sel - 1], 1);
    MC.g.p.arm = 0.2;
    block(n, 'setz', c.x, c.y);
  }
  return { zu, cell, inReach, seltener, crumbs, mine, fund, place };
})();
