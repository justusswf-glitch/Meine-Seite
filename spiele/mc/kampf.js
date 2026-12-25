'use strict';
/* „Meine Kraft“: Schläge, TNT und was Besiegte hinterlassen.
   Läuft nur im Browser. */
MC.kampf = (() => {
  const { ID } = MC.bloecke;
  const { MOB } = MC.tiere;
  const { xpTier } = MC.zauber;
  const { at, set } = MC.welt;
  const { sprenge } = MC.abbau;
  const { treffer, mitGetroffen, tierBeute } = MC.leben;
  const { zTier } = MC.zaehlen;
  const { tier } = MC.klang;
  const { frei } = MC.ziele;
  const { note, ouch, laut, xp, zv } = MC.figur;
  const { fund } = MC.graben;

  const bruell = () => {
    note('Der Wächter ist erwacht!', 3600);
    laut('waechter_auf');
  };
  const zuende = (x, y, s) => {
    set(x, y, 0);
    MC.g.tnt.push({ x, y, t: s });
    laut('zuender', x, y);
  };
  const platsch = (x, y, c, n = 10) => {
    for (let i = 0; i < n; i++)
      MC.g.fx.push({
        x: x + Math.random(), y: y + Math.random(), vx: rnd(-2, 2), vy: rnd(-4, 0), l: rnd(0.3, 0.8), c, s: rnd(3, 6),
      });
  };
  function knall(x, y, r, kaputt) {
    const { g } = MC;
    const p = g.p, d = Math.hypot(p.x - x, p.y - 1 - y);
    laut('knall', x, y);
    for (let i = 0; i < 34; i++)
      g.fx.push({
        x: x + rnd(-r, r) * 0.5, y: y + rnd(-r, r) * 0.5, vx: rnd(-8, 8), vy: rnd(-9, 3), l: rnd(0.3, 0.9),
        c: pick(['#ffb84d', '#e0601a', '#5a5a5e', '#d8d8d8']), s: rnd(5, 12),
      });
    if (d < r + 2.4) ouch(Math.sign(p.x - x) || 1, (r + 2.8 - d) * 1.6);
    if (!kaputt) return;
    const X = Math.floor(x), Y = Math.floor(y);
    for (let a = -r - 1; a <= r + 1; a++)
      for (let b = -r - 1; b <= r + 1; b++) if (at(X + a, Y + b) === ID.tnt) zuende(X + a, Y + b, rnd(0.2, 0.6));
    sprenge(X, Y, r);
    for (const e of g.crit) if (!MOB[e.typ].boss && Math.hypot(e.x - x, e.y - y) < r + 1.5) e.weg = 1;
  }
  function strike(c) {
    const x = c.x + 0.5,
      y = c.y + 0.5,
      e = MC.g.crit.find(e => {
        const M = MOB[e.typ];
        return (
          !M.gesch &&
          Math.abs(e.x - x) < M.w + 0.65 &&
          y < e.y + 0.6 &&
          y > e.y - M.h - 0.6 &&
          Math.hypot(e.x - MC.g.p.x, e.y - M.h / 2 - MC.g.p.y + 1) < 3.6 + M.w
        );
      });
    if (!e) return false;
    const z = zv('schwert');
    e.hit = 0.14;
    MC.g.p.arm = 0.2;
    laut('hieb');
    tier(e.typ, 'au', e.x, e.y);
    if (MC.g.on) {
      Netz.sag([
        'h', e.id, MC.g.wz.schwert, z.schaerfe || 0, z.rueckstoss || 0, z.verbrennung || 0, z.pluendern || 0,
        z.schwung || 0,
      ]);
      return true;
    }
    for (const q of [e, ...mitGetroffen(e, z)])
      if (
        treffer(q, MC.g.p, frei() ? 5 : q === e ? MC.g.wz.schwert : Math.max(0, MC.g.wz.schwert - 2), q === e ? z : {})
      ) {
        platzt(q);
        if (!frei()) tierBeute(q.typ, z.pluendern).forEach(([n, k], i) => fund(n, k, q.x - 0.5, q.y - 1 - i * 0.4));
        besiegt(q.typ);
      }
    return true;
  }
  const besiegt = typ => {
    const { g, zs } = MC;
    g.bes[typ] = (g.bes[typ] || 0) + 1;
    g.dirty = true;
    if (zs && !frei()) zTier(zs, typ);
    xp(xpTier(typ));
    if (MOB[typ].boss) {
      MC.anzeige.toast(typ === 'drache' ? 'Der Enderdrache ist besiegt!' : 'Der Wächter ist besiegt!');
      laut('sieg');
      if (typ === 'drache')
        note('Das Portal nach Hause ist offen. Am Rand der Insel führt ein zweites zu den äußeren Inseln.', 7000);
    }
  };
  const FELL = {
      schleim: '#9b5de5',
      magmawuerfel: '#ff8a1f',
      creeper: '#5fae4a',
      zombie: '#4f8a4a',
      schaf: '#f0f0ee',
      waechter: '#22c0c8',
      lohe: '#f8c03c',
      drache: '#d06aff',
      kristallE: '#e878d8',
      eisengolem: '#ccc8c0',
      schreiter: '#a8403c',
      hoglin: '#c47a5c',
    },
    platzt = e => {
      tier(e.typ, 'tot', e.x, e.y);
      for (let i = 0; i < 14; i++)
        MC.g.fx.push({
          x: e.x, y: e.y - MOB[e.typ].h / 2, vx: rnd(-4, 4), vy: rnd(-6, 0), l: 0.7,
          c: pick([FELL[e.typ] || '#d8d0c4', '#f4f4f0', '#8a8078']), s: 5,
        });
    };
  return { bruell, zuende, platsch, knall, strike, besiegt, platzt };
})();
