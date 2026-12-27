'use strict';
/* „Letzte Insel“: Beute. Waffen auslosen, Dinge aufheben und tauschen, Truhen öffnen, Holz hacken.
   Läuft auch auf dem Server. */
FN.beute = (() => {
  const { WP, HEIL, BAUEN } = FN.werte;
  const { off, del } = FN.gelaende;
  const { melde } = FN.leute;
  const { gebaut, bruch } = FN.bauen;
  const { shove } = FN.bewegung;

  const give = (k, r) => ({ k, r, m: WP[k].mag }),
    loot = (lo = 0, hi = 4) => {
      const r = Math.random(), q = r < 0.34 ? 0 : r < 0.62 ? 1 : r < 0.82 ? 2 : r < 0.95 ? 3 : 4;
      return give(pick(['pistole', 'sturm', 'sturm', 'schrot', 'schrot', 'fern']), clamp(q, lo, hi));
    };
  // zum Aufheben: eine Heilung, Holz (ohne Bauen etwas Nützlicheres) oder eins davon zufällig
  const heil = (k, m = HEIL[k].fund) => ({ k: 'w', w: { k, r: 0, m } }),
    holz = big => (FN.g.bau ? { k: 'wd', big } : heil('klein', big ? HEIL.klein.mag : undefined)),
    kram = () => [() => heil('klein'), () => heil('verband'), holz, () => heil('gross')][irnd(0, 3)]();
  /* Lässt o neben e fallen, r Einheiten weit. h: Höhe, aus der es fällt, unter einem Dach also nicht darauf */
  const drop = (e, o, r = 34, h = e.z) => {
    const { g } = FN;
    const [u, v] = off(e.x, e.y, rnd(0, TAU), r), q = { id: g.nr++, x: u, y: v, z: 0.25, ...o };
    for (let i = 0; i < 5 && shove(q); i++);
    q.z3 = g.raum.boden(q.x, q.y, h);
    g.I.items.push(q);
    melde('it', q);
  };
  /* Höhe, in der eine Truhe oder ein Gegenstand liegt. Sie ändert sich nur, wenn dort gebaut
     wird oder etwas einstürzt */
  const liegt = o => o.z3 ?? (o.z3 = FN.g.raum.oben(o.x, o.y)),
    // Beute und Truhen erreicht man nur auf etwa gleicher Höhe, nicht über eine Kante hinweg
    greifbar = (p, o) => Math.abs(liegt(o) - p.z) < 0.9;
  /* Heilung stapelt sich auf ihrem Platz, ein neuer Stapel kommt ganz nach rechts, Waffen kommen nach links */
  const stapel = (p, w) => p.w.find(x => x && x.k === w.k && x.m < HEIL[w.k].mag),
    platz = (p, w) => stapel(p, w) || p.w.includes(null);
  // true: Alles ist eingesteckt. Sonst liegt der Rest noch da
  function packe(p, o) {
    const { w } = o, x = stapel(p, w);
    if (x) {
      const n = Math.min(w.m, HEIL[w.k].mag - x.m);
      x.m += n;
      w.m -= n;
    } else {
      p.w[p.w.lastIndexOf(null)] = { ...w };
      w.m = 0;
    }
    if (!w.m) return true;
    if (platz(p, w)) return packe(p, o);
    melde('it', o);
    return false;
  }
  /* Sachen am Boden einsammeln, die Krone nur Menschen. Zurück kommt die Waffe, gegen die man tauschen könnte. Online sucht der Browser nur
     danach. */
  function pickup(p) {
    const { g } = FN;
    const I = g.I;
    let offer = null, weg = false;
    for (const o of I.items) {
      if (o.z > 0 || dist(o, p) > (o.big || o.k === 'kr' ? 42 : 34) || !greifbar(p, o) || (g.on && o.k !== 'w'))
        continue;
      if (o.k === 'w' && HEIL[o.w.k]) {
        const voll = !platz(p, o.w);
        if (voll && (!offer || HEIL[offer.w.k])) offer = o;
        if (voll || g.on || !packe(p, o)) continue;
      } else if (o.k === 'w') {
        const f = p.w.indexOf(null),
          same = p.w.findIndex(x => x && x.k === o.w.k && x.r < o.w.r);
        if (f < 0 && same < 0) {
          if (!offer || HEIL[offer.w.k] || o.w.r > offer.w.r) offer = o;
          continue;
        }
        if (g.on) continue;
        const j = f >= 0 ? f : same;
        const nimm = j === p.i || !p.w[p.i] || o.w.r > 4;
        if (nimm && !p.wer) FN.schuss.wechsle(p, j, o.w);
        else p.w[j] = o.w;
        if (nimm && p.wer) {
          // Online wechselt der Browser und meldet es. Bis dahin gelten Schüsse mit der Waffe, die er noch hält
          p.wahl = j;
          if (j === p.i) {
            p.rel = 0;
            o.w.neu = FN.g.time + 0.5; // so lange kommen Schüsse aus dem alten Magazin an (server/fn_runde.js)
          }
        }
      } else if (o.k === 'kr' && !p.b) p.crown = true;
      else if (o.k === 'wd' && p.wood < 200) p.wood = Math.min(200, p.wood + (o.big ? 100 : 30));
      else continue;
      o.gone = weg = true;
      melde('nimm', p, o);
    }
    if (weg) I.items = I.items.filter(o => !o.gone);
    return offer;
  }
  const tausch = (p, o) => {
    const old = p.w[p.i];
    FN.schuss.wechsle(p, p.i, o.w);
    o.w = old;
    melde('it', o);
  };
  /* Truhe öffnen: in der Burg liegt Besseres, in der Schatztruhe das Beste */
  function oeffnen(c) {
    c.open = 1;
    melde('tu', c);
    if (FN.g.on) return;
    const fund = c.king
      ? [
          { k: 'w', w: give('sturm', 4) }, { k: 'w', w: give(pick(['schrot', 'fern']), 4) },
          heil('gross', HEIL.gross.mag), heil('verband', HEIL.verband.mag), holz(1),
        ]
      : [
          { k: 'w', w: loot(c.burg ? 2 : 0) }, heil(Math.random() < 0.3 ? 'gross' : 'klein'),
          Math.random() < 0.5 ? heil('verband') : holz(),
        ];
    for (const o of fund) drop(c, o, c.king ? rnd(44, 74) : 34, liegt(c));
  }
  /* Wer kurz vor einer Truhe stehen bleibt, öffnet sie */
  const OEFFNEN = 0.55; // Sekunden vor einer Truhe
  function truhen(ps, dt) {
    const { g } = FN;
    for (const c of g.I.chests) {
      if (c.open) continue;
      const p = ps.find(p => dist(c, p) < (c.king ? 60 : 46) && greifbar(p, c));
      if (!p) {
        if (c.p > 0) c.p = Math.max(0, c.p - dt);
      } else if (c.lock) melde('zu', p, dt);
      else if (c.p < 1 && (c.p += dt / OEFFNEN) >= 1) {
        p.truhen = (p.truhen || 0) + 1;
        if (g.on) c.p = 1;
        else oeffnen(c);
      }
    }
  }
  /* Bäume, Holzstapel und Kisten geben Holz. Mit leerer Hand hackt man auch Gebautes weg, sonst säße man ohne Waffe
     zwischen vier Wänden fest */
  const hart = (p, b) =>
    FN.g.bau &&
    (b.t === 'tree' || b.t === 'rock' || b.s === 'holz' || b.s === 'kiste' || (gebaut(b) && !p.w[p.i]));
  function hacken(p, b) {
    melde('ho', p, b);
    if (FN.g.on || b.t === 'rock') return;
    if (gebaut(b)) {
      if ((b.hp -= BAUEN.axt) <= 0) bruch(b);
      return;
    }
    if (b.hp == null) b.hp = b.s === 'holz' ? 8 : 3;
    p.wood = Math.min(200, p.wood + 8);
    if (--b.hp <= 0) faellt(b);
  }
  function faellt(b) {
    del(FN.g.I, b);
    melde('fa', b);
  }
  return { give, loot, heil, holz, kram, drop, liegt, greifbar, pickup, tausch, oeffnen, OEFFNEN, truhen, hart, hacken, faellt };
})();
