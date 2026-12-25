'use strict';
/* „Meine Kraft“: der Enderdrache, seine Kristalle und der Weg ins Ende.
   Läuft auch auf dem Server. */
MC.drache = (() => {
  const { ENDX, ENDM, EY } = MC.werte;
  const { ID } = MC.bloecke;
  const { MOB } = MC.tiere;
  const { portalVoll } = MC.untergrund;
  const { TURM, turm, endBoden, insel } = MC.ende;
  const { at } = MC.welt;
  const { um, ton } = MC.fluss;
  const { neuTier } = MC.leben;

  /* ---------- Der Enderdrache ----------
     Er kreist über der Insel, speit Feuer, stürzt sich herab und setzt sich, sobald alle Kristalle zerstört sind, immer
     wieder auf das Portal. g.dr: so oft wurde er besiegt.
     shortcut: Ist niemand mehr im Ende, fängt der Kampf beim nächsten Besuch von vorn an; Leben und Kristalle
     mitsichern, falls das stört */
  function endeWache(ps) {
    const { g } = MC;
    if (
      !ps.some(p => p.x > ENDM && Math.abs(p.x - ENDX) < 190) ||
      (g.dr && !g.neuD) ||
      g.crit.some(e => e.typ === 'drache')
    )
      return;
    g.crit = g.crit.filter(e => e.typ !== 'kristallE');
    g.crit.push(neuTier('drache', ENDX + 50, EY - 24));
    for (let i = 0; i < TURM.length; i++) {
      const t = turm(i);
      g.crit.push(neuTier('kristallE', t.x + 0.5, endBoden(t.x) - t.h));
    }
  }
  function drache(e, dt, ps, neu) {
    const p = ps.reduce((a, c) => (Math.abs(c.x - ENDX) < Math.abs(a.x - ENDX) ? c : a)),
      kr = MC.g.crit.filter(q => q.typ === 'kristallE' && !q.weg),
      wut = e.hp < 100 ? 1.3 : 1;
    e.b = 1;
    e.z = e.z || 0;
    e.zt = (e.zt === undefined ? 5 : e.zt) - dt;
    e.a = (e.a || 0) + dt * 0.34 * wut;
    let x = ENDX, y = EY - 4.4, v = 9 * wut;
    if (kr.some(k => dist(k, e) < 48)) e.hp = Math.min(MOB.drache.hp, e.hp + dt * 2);
    const speie = (was, streu) => {
      const M = MOB[was],
        q = neuTier(was, e.x + e.f * 2.6, e.y - 1),
        dx = p.x - q.x,
        dy = p.y - 1 - q.y,
        d = Math.hypot(dx, dy) || 1;
      q.vx = (dx / d) * M.v + rnd(-streu, streu);
      q.vy = (dy / d) * M.v + rnd(-streu, streu);
      neu.push(q);
    };
    if (e.z === 0) {
      x = ENDX + Math.cos(e.a) * 62;
      y = EY - 19 + Math.sin(e.a * 2) * 7;
      if (e.zt <= 0) {
        const r = Math.random();
        if (!kr.length && r < 0.5) {
          e.z = 2;
          e.zt = 12;
        } else if (r < 0.72) {
          speie('drachenfeuer', 0);
          e.zt = rnd(2.4, 5) / wut;
        } else {
          e.z = 1;
          e.zt = 4.5;
        }
      }
    } else if (e.z === 1) {
      x = p.x;
      y = p.y - 0.4;
      v = 13 * wut;
      if (e.zt <= 0 || Math.hypot(p.x - e.x, p.y - e.y) < 2) {
        e.z = 0;
        e.zt = rnd(3.5, 7);
      }
    } else if (e.z === 2) {
      if (Math.hypot(x - e.x, y - e.y) < 1.6 || e.zt <= 0) {
        e.z = 3;
        e.zt = 8.5;
      }
    } else {
      v = 3;
      e.f = p.x > e.x ? 1 : -1;
      if (e.zt < 7 && (e.s = (e.s || 0) - dt) <= 0) {
        e.s = 0.26;
        speie('atem', 1.4);
      }
      if (e.zt <= 0) {
        e.z = 0;
        e.zt = rnd(5, 9);
      }
    }
    const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy) || 1, n = Math.min(1, dt * 2);
    e.vx = lerp(e.vx, (dx / d) * Math.min(v, d * 2), n);
    e.vy = lerp(e.vy, (dy / d) * Math.min(v, d * 2), n);
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (Math.abs(e.vx) > 0.8 && e.z !== 3) e.f = Math.sign(e.vx);
  }
  // die zwei Seiten des Transitportals
  const FERN = () => {
      let x = ENDX + 400;
      while (!insel(x) || !insel(x + 2)) x++;
      return x + 1;
    },
    NAHT = ENDX + 92;
  function drachentot() {
    const { g } = MC;
    g.dr++;
    g.neuD = false;
    g.dirty = true;
    for (const q of [-2, -1, 1, 2]) um.setze(ENDX + q, EY - 1, ID.endportal);
    if (g.dr > 1) return;
    um.setze(ENDX, EY - 5, ID.drachenei);
    um.setze(NAHT, endBoden(NAHT) - 1, ID.transit);
    const x = FERN();
    um.setze(x, insel(x)[0] - 1, ID.transit);
  }
  /* Vier Kristalle sind viel verlangt: Einer am Portal ruft den Drachen zurück */
  const beschwoere = x => {
    const { g } = MC;
    if (!(x > ENDM) || Math.abs(x - ENDX) > 7 || !g.dr || g.neuD || g.crit.some(e => e.typ === 'drache')) return false;
    g.neuD = true;
    return true;
  };
  /* Ein Auge in den Rahmen. Sind alle fünf drin, geht das Portal auf. */
  function setzeAuge(x, y) {
    if (at(x, y) !== ID.rahmen) return false;
    um.setze(x, y, ID.rahmen1);
    ton('auge', x, y);
    const l = portalVoll(x, y);
    if (l !== null) {
      for (const q of [1, 2, 3]) um.setze(l + q, y - 1, ID.endportal);
      ton('portalauf', l + 2, y);
    }
    return true;
  }
  /* Wohin ein Portal an dieser Stelle führt: [x, y], 'heim' oder null */
  function reise(x, y) {
    const X = Math.floor(x), n = [at(X, Math.floor(y - 0.5)), at(X, Math.floor(y - 1.4))];
    if (n.includes(ID.endportal)) return x > ENDM ? 'heim' : [ENDX - 97.5, endBoden(ENDX - 98) - 0.01];
    if (!n.includes(ID.transit)) return null;
    const f = FERN(), z = x < ENDX + 200 ? f + 1.5 : NAHT - 1.5;
    return [z, (x < ENDX + 200 ? insel(Math.floor(z))[0] : endBoden(Math.floor(z))) - 0.01];
  }
  return { endeWache, drache, drachentot, beschwoere, setzeAuge, reise };
})();
