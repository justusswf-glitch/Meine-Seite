'use strict';
/* „Stellung halten“: Fähigkeiten und die Verstärkung aus der fernen Schlacht.
   Läuft auch auf dem Server. */
BF.faehigkeiten = (() => {
  const { gross, FAEH } = BF.werte;
  const { sockel, FCD, melde } = BF.stand;
  const { nahKreuzer, schutz, hurt, brocken } = BF.treffer;

  /* ---------- Fähigkeiten ----------
     g.wirk: was gerade wirkt. Im Koop rechnet der Server, der Browser zeigt nur das Bild dazu. */
  const stoert = () => BF.g.en.some(e => e.type === 'stoerer' && !e.tot && !e.flucht && e.x > 0 && e.x < BF.W);
  const lebend = () => BF.g.en.filter(e => !e.tot && !e.weg && !e.flucht && e.x > -20 && e.x < BF.W + 20 && e.y > -20);
  function faehig(u, x, y) {
    const { g } = BF;
    if (g.aus || g.phase !== 'kampf' || g.uhr < u.fBis || stoert()) return false;
    const F = FAEH[u.fa],
      w = { k: u.fa, x: clamp(x, -60, BF.W + 60), y: clamp(y, 40, BF.H - 120), t: 0, cd: 0, i: 0, n: 0, u, ids: [] };
    u.fBis = g.uhr + FCD(u);
    u.faN++;
    if (u.echo) g.emp *= 0.5;
    if (u.kurz && !u.hotBis) u.heat = Math.min(0.95, u.heat + 0.5);
    if (F.id === 'raketen') {
      const l = lebend().sort((a, b) => b.y - a.y);
      for (let i = 0; i < 8 && l.length; i++) w.ids.push(l[i % l.length].id);
    }
    if (F.id === 'zeit') g.zl = Math.max(g.zl, 5);
    if (F.id === 'kuppel') {
      g.kup = F.d;
      g.kupW = w;
    }
    if (F.d) g.wirk.push(w);
    melde('fa', u, w);
    return true;
  }
  // feindliche Schüsse verschwinden, ohne Punkte
  const schluck = m => {
    const { g } = BF;
    for (const b of g.foe.slice())
      if (!b.weg && m(b)) {
        const i = g.foe.indexOf(b);
        g.foe.splice(i, 1);
        melde('fw', b, -1, 0);
        melde('funke', b.x, b.y);
      }
  };
  // wo die eigenen Drohnen schweben
  const wacht = (w, i) => ({
    x: sockel(w.u.seat).x + (i ? 74 : -74) + Math.sin(w.t * 2 + i * 2) * 14,
    y: BF.H - 168 + Math.cos(w.t * 2.6 + i) * 9,
  });
  function wirken(dt) {
    const { g } = BF;
    for (const w of g.wirk.slice()) {
      w.t += dt;
      w.cd -= dt;
      BF.quelle = w;
      const id = FAEH[w.k].id, m = Math.floor(g.wave / 7);
      if (id === 'raketen')
        while (w.i < w.ids.length && w.t >= 0.5 + w.i * 0.09) {
          const e = g.en.find(e => e.id === w.ids[w.i]);
          w.i++;
          if (e && !e.weg) {
            const x = e.x, y = e.y;
            melde('rakete', x, y);
            hurt(e, 4 + m, x, y, w.u, 'kraft');
            for (const o of g.en.slice())
              if (!o.tot && !o.weg && !gross(o) && Math.hypot(o.x - x, o.y - y) < 60)
                hurt(o, 1, o.x, o.y, w.u, 'kraft');
          }
        }
      if (id === 'orbital' && w.t > 0.7 && w.cd <= 0) {
        w.cd = 0.12;
        for (const e of lebend())
          if (Math.abs(e.x - w.x) < 42 + (gross(e) ? 90 * e.z : e.r * 0.4)) hurt(e, 2 + m, e.x, e.y, w.u, 'kraft');
        schluck(b => Math.abs(b.x - w.x) < 44);
        for (const o of g.stein.slice()) if (!o.weg && Math.abs(o.x - w.x) < 50) brocken(o, w.u, 9);
      }
      if (id === 'drohnen' && w.cd <= 0) {
        w.cd = 0.17;
        const p = wacht(w, (w.i = 1 - w.i)),
          l = lebend().filter(
            e => (e.type !== 'tarn' || e.sicht > 0) && !schutz(e) && !(e.type === 'koenigin' && !e.offen)
          );
        if (l.length) {
          const e = l.reduce((a, b) => (Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b)),
            z = e.type === 'kreuzer' ? nahKreuzer(e) : e;
          melde('hl', p, z, true);
          hurt(e, 1 + m, z.x, z.y, w.u, 'hilfe');
        }
      }
      if (id === 'loch') {
        for (const e of lebend()) {
          if (gross(e)) continue;
          const d = Math.hypot(e.x - w.x, e.y - w.y);
          if (d < 230) {
            const f = Math.min(1, dt * 3.2 * (1 - d / 300));
            e.x += (w.x - e.x) * f;
            e.y += (w.y - e.y) * f;
            if (e.yb !== undefined) e.yb += (w.y - e.yb) * f;
          }
        }
        schluck(b => Math.hypot(b.x - w.x, b.y - w.y) < 130);
        if (w.t >= FAEH[w.k].d) {
          melde('implosion', w);
          for (const e of lebend())
            if (!gross(e) && Math.hypot(e.x - w.x, e.y - w.y) < 100) hurt(e, 4 + m, e.x, e.y, w.u, 'kraft');
        }
      }
      BF.quelle = null;
      if (w.t >= FAEH[w.k].d) g.wirk.splice(g.wirk.indexOf(w), 1);
      if (g.aus) return;
    }
  }

  /* ---------- Verstärkung aus der fernen Schlacht: einmal pro Runde ---------- */
  const HZ = 7,
    flotte = t =>
      [0, 1, 2].map(i => ({
        i, x: lerp(-170 - i * 70, BF.W + 170 + i * 50, clamp((t - 0.35 * i) / HZ, 0, 1)),
        y: BF.H * (0.13 + i * 0.08) + Math.sin(t * 1.3 + i) * 8,
      }));
  function hilfe(u, auto) {
    const { g } = BF;
    if (!g.hilfeDa || g.hilfe || g.aus) return false;
    g.hilfeDa = false;
    g.hilfe = { t: 0, u: u || (g.koop ? null : g.tu[0]), cd: [0.6, 0.75, 0.9] };
    melde('hilfe', u, auto ? 1 : 0);
    return true;
  }
  function staffel(dt) {
    const { g, W } = BF;
    const h = g.hilfe;
    if (!h) return;
    h.t += dt;
    if (h.t > HZ + 1.2) {
      g.hilfe = null;
      return;
    }
    for (const s of flotte(h.t)) {
      if (s.x < 20 || s.x > W - 20 || (h.cd[s.i] -= dt) > 0) continue;
      h.cd[s.i] = 0.32;
      const l = g.en.filter(
        e =>
          !e.tot &&
          !e.weg &&
          !e.flucht &&
          e.x > 0 &&
          e.x < W &&
          e.y > 0 &&
          (e.type !== 'tarn' || e.sicht > 0) &&
          !schutz(e)
      );
      if (!l.length) continue;
      const e = l[Math.floor(g.Rh() * l.length)], p = e.type === 'kreuzer' ? nahKreuzer(e) : e;
      melde('hl', { x: s.x + 30, y: s.y }, p); // aus der Nase des Schiffs
      hurt(e, 2, p.x, p.y, h.u, 'hilfe');
    }
  }
  return { stoert, lebend, faehig, schluck, wacht, wirken, HZ, flotte, hilfe, staffel };
})();
