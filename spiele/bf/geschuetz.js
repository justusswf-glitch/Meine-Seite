'use strict';
/* „Stellung halten“: das eigene Geschütz. Hitze, Feuern, Kühlen, Railgun und EMP.
   Läuft auch auf dem Server. */
BF.geschuetz = (() => {
  const { RAIL, MAXMY, CORE, gross, kf } = BF.werte;
  const { sockel, muendung, HOT, RATE, HITZE, RCD, melde, lv } = BF.stand;
  const { nahKreuzer, kern, hurt, weg, abfang, sammle, brocken, da } = BF.treffer;

  function heizt(u, T) {
    // Hitze auf den Stand zur Zeit T bringen: 0,2 Sekunden nach dem letzten Schuss kühlt das Rohr ab
    if (T <= u.T) return;
    if (u.hotBis) {
      u.spin = Math.max(0, u.spin - (T - u.T) * 0.8);
      if (T >= u.hotBis) {
        u.hotBis = 0;
        u.heat = 0;
      }
    } else {
      const ab = Math.min(T - u.T, T - u.last - 0.2);
      if (ab > 0) {
        u.heat = Math.max(0, u.heat - ab * 0.5 * kf('kuehl'));
        u.spin = Math.max(0, u.spin - ab * 0.8);
      }
    }
    u.T = T;
  }
  /* Die Kugeln eines Feuerstoßes aus der Mündung m in Richtung a: eine, zwei nebeneinander, dazu zwei schräge */
  function kugeln(m, a, twin, drei) {
    const l = [];
    for (let i = 0, n = twin ? 2 : 1; i < n; i++) {
      const o = twin ? (i * 2 - 1) * 7 : 0;
      l.push([m.x + Math.cos(a) * o, m.y + Math.sin(a) * o, a]);
    }
    if (drei) for (const s of [-1, 1]) l.push([m.x, m.y, a + s * 0.09]);
    return l.map(([x, y, b]) => ({ x, y, vx: Math.sin(b) * 1500, vy: -Math.cos(b) * 1500, a: b, l: 1.1 }));
  }
  /* Ein Feuerstoß in Richtung a zur Zeit T. Gibt die neuen Kugeln zurück, oder null, wenn das Rohr gerade nicht darf.
     */
  function feuer(u, T, a) {
    const { g } = BF;
    heizt(u, T);
    if (u.hotBis || T < u.next - 0.03 || g.my.length >= MAXMY * Math.max(1, g.tu.length)) return null;
    u.a = a;
    const m = muendung(u), r = RATE(u);
    const bs = kugeln(m, a, u.twin, T < u.dreiBis).map(b => ({ ...b, tu: u, d: u.dmg, pi: u.pi }));
    g.my.push(...bs);
    u.shots += bs.length;
    g.shots += bs.length;
    u.next = Math.max(T, u.next) + 1 / r;
    u.last = T;
    if (u.gatling) u.spin = Math.min(1, u.spin + 1 / r / 1.5);
    if (T < u.boostBis) u.heat = 0;
    else u.heat += HITZE(u);
    if (u.heat >= 1) {
      u.heat = 1;
      u.hotBis = T + HOT(u);
      u.tried = false;
      melde('heiss', u);
    }
    melde('schuss', u, m);
    return bs;
  }
  /* Kühlen im hellen Feld: 4 Sekunden Dauerfeuer ohne Hitze. Daneben dauert es länger. 1: perfekt, -1: daneben, 0: geht
     gerade nicht */
  function kuehl(u, T) {
    heizt(u, T);
    if (!u.hotBis || u.tried) return 0;
    u.tried = true;
    const p = 1 - (u.hotBis - T) / HOT(u), w = BF.g.koop ? 0.02 : 0;
    if (p > 0.42 - w && p < 0.64 + w) {
      u.hotBis = 0;
      u.heat = 0;
      u.boostBis = T + 4;
      melde('kalt', u, 1);
      return 1;
    }
    u.hotBis += 0.6;
    melde('kalt', u, 0);
    return -1;
  }
  /* Railgun: laden geht ab 0,3 Sekunden vor Ende der Pause, die Ladung zählt ab dem Ende der Pause. railLos gibt die
     Ladung 0 bis 1 zurück, -1 heißt: nichts. */
  function railAn(u, T) {
    if (u.rq >= 0 || T < u.railBis - 0.3) return false;
    u.rq = Math.max(T, u.railBis);
    return true;
  }
  function railLos(u, T, a) {
    if (u.rq < 0) return -1;
    const q = T < u.railBis ? -1 : clamp((T - u.rq) / RAIL, 0, 1);
    u.rq = -1;
    if (q < 0) return -1;
    u.railBis = T + RCD(u);
    u.a = a;
    return q;
  }
  /* Der Strahl: trifft alles auf der Ziellinie, auch unter den Schilden der Schildträger */
  function railgun(u, a, q) {
    const { g } = BF;
    const s = sockel(u.seat),
      x0 = s.x + Math.sin(a) * s.l,
      y0 = s.y - Math.cos(a) * s.l,
      dx = Math.sin(a),
      dy = -Math.cos(a),
      jg = lv(u, 'jagd') ? 1.5 : 1,
      d = Math.round(3 + 5 * clamp(q, 0, 1)) * (lv(u, 'spann') ? 2 : 1),
      stumm2 = e => {
        if (lv(u, 'bruch')) {
          e.stumm = 2.5;
          e.sal = 0;
        }
      };
    const auf = (x, y) => ((x - x0) * dx + (y - y0) * dy < 0 ? 1e9 : Math.abs((x - x0) * dy - (y - y0) * dx));
    let n = 0, ab = 0;
    for (const f of g.foe.slice())
      if (da(f) && auf(f.x, f.y) < f.r + 12) {
        f.hp = 0;
        if (abfang(f, u, 99)) ab++;
      }
    for (const c of g.kap.slice()) if (auf(c.x, c.y) < 22) sammle(c, u);
    for (const o of g.stein.slice())
      if (da(o) && auf(o.x, o.y) < o.r + 8) {
        o.hp = 0;
        brocken(o, u, 99);
      }
    for (const e of g.en.slice()) {
      if (e.tot || !da(e)) continue;
      if (e.type === 'boss') {
        let h = 0;
        e.cores.forEach((c, i) => {
          if (c > 0 && auf(e.x + CORE[i][0] * e.z, e.y + CORE[i][1] * e.z) < 28 * e.z) {
            h = 1;
            kern(e, i, d * jg);
          }
        });
        if (h) {
          n++;
          stumm2(e);
          melde('h', e);
          if (e.cores.every(c => c <= 0)) weg(e, u);
        }
        continue;
      }
      if (e.type === 'kreuzer') {
        const p = nahKreuzer(e);
        if (auf(p.x, p.y) < 30 * e.z) {
          n++;
          stumm2(e);
          hurt(e, d, p.x, p.y, u, 'rail');
        }
        continue;
      }
      if (gross(e)) {
        if (auf(e.x, e.y) < 44 * e.z) {
          n++;
          stumm2(e);
          hurt(e, d, e.x, e.y, u, 'rail');
        }
        continue;
      }
      if (auf(e.x, e.y) < (e.type === 'sturz' ? 28 : e.r * 0.75) * e.z + 10) {
        n++;
        hurt(e, d, e.x, e.y, u, 'rail');
      }
    }
    u.shots++;
    g.shots++;
    if (n || ab) {
      u.hits++;
      g.hits++;
    }
    u.rail = Math.max(u.rail, n);
    g.railMax = Math.max(g.railMax, n);
    if (n >= 3 && lv(u, 'schwung')) {
      u.railBis = Math.min(u.railBis, g.uhr + 1);
      melde('tu', u);
    }
    melde('rg', u, a, n);
    return n;
  }
  function emp(u) {
    const { g } = BF;
    if (g.emp > 0 || g.ev === 'ion' || g.aus) return false;
    g.emp = g.empMax;
    g.foe = g.foe.filter(b => b.weg);
    melde('emp', u);
    for (const e of g.en.slice()) {
      if (e.tot || e.weg) continue;
      if (e.type === 'boss') {
        e.cores = e.cores.map(c => (c > 0 ? Math.max(1, c - 4) : c));
        melde('h', e);
      } else if (gross(e)) {
        e.hp = Math.max(1, e.hp - 8);
        if (e.cores) e.cores = e.cores.map(c => (c > 0 ? Math.max(1, c - 2) : c));
        melde('h', e);
      } else {
        if (e.type === 'schild') e.aus = 4;
        hurt(e, 3, e.x, e.y, u, 'emp');
      }
    }
    melde('puls');
    return true;
  }
  return { heizt, kugeln, feuer, kuehl, railAn, railLos, railgun, emp };
})();
