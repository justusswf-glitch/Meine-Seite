'use strict';
/* „Stellung halten“: Ablauf einer Runde. Was in welcher Welle kommt, Katastrophen, Ende der Welle und der Schritt, der
   alles weiterrechnet.
   Läuft auch auf dem Server. */
BF.wellen = (() => {
  const { LV, TAGW, LAG, MAXEN, RAND, GROSS, gross, EVT, BROCKEN, KARTEN, fak } = BF.werte;
  const { zf, jetztEv, melde, MENGE, lb } = BF.stand;
  const { spawn } = BF.gegner;
  const { hurt, punkte, aufprall, faellig, sammle, kugel, imWirbel } = BF.treffer;
  const { feinde } = BF.flug;
  const { heizt, feuer } = BF.geschuetz;
  const { stoert, lebend, schluck, wirken, staffel } = BF.faehigkeiten;

  /* Woraus normale Wellen gewürfelt werden: [Art, ab Welle, Gewicht in Welle n]. Dazu einzelne Spezialisten: [Art, ab
     Welle, Chance, ab dieser Welle zwei] */
  const WURF = [
    ['scout', 1, n => Math.max(16, 64 - n * 3.4)],
    ['fighter', 2, n => Math.min(34, 12 + n * 2.2)],
    ['bomber', 3, n => Math.min(16, 6 + n * 0.7)],
    ['sturz', 3, () => 6],
    ['schwarm', 4, () => 5],
    ['teiler', 4, () => 6],
    ['tarn', 5, () => 5],
    ['sniper', 8, n => Math.min(7, 3 + n * 0.2)],
    ['leger', 9, () => 4],
  ];
  const SPEZ = [['schild', 6, 1, 14], ['heiler', 7, 0.6, 13], ['stoerer', 10, 0.45, 20], ['koloss', 11, 0.55, 17]];
  /* Welle n zur Saat seed, N: wie viele Gegner im Verhältnis (im Koop mehr). Jeder Eintrag: [Zeit, Art, Kapsel, Saat,
     Ass oder Sorte des Brockens].
     Ereignis und Brocken kommen aus einem eigenen Zufall, so lässt sich prüfen, ob die Welle davor schon eins hatte. */
  function plan(n, seed, N = 1, karte = 0, koop = 0) {
    const R = zufall(saatAus(seed, n, 'w')),
      K = KARTEN[karte] || KARTEN[0],
      q = [],
      w = n + (koop ? 2 : 0),
      boss = n % 10 === 5 ? R.p(['boss', 'koenigin']) : n % 10 === 0 ? R.p(['kreuzer', 'festung']) : null;
    let ev = null, wind = 0;
    // Kapseln hängen an der Welle, nicht an der Zahl der Gegner. Sonst heilt ein großer Schwarm mehr, als er schadet.
    const a = Math.round((5 + Math.floor(n * 1.8 + Math.max(0, n - 7) * 1.1)) * N),
      selten = Math.min(1, 14 / a) * (koop ? 0.8 : 1);
    // Asse: doppelt so zäh, viel mehr Punkte, immer mit Kapsel
    const as = w >= 7 ? (Math.min(0.14, 0.03 + n * 0.005) + (koop ? 0.05 : 0)) * selten : 0;
    const neu = (z, type, s = R.i()) => {
      const ass = !GROSS.has(type) && type !== 'schwarm' && R() < as ? 1 : 0,
        kap = !GROSS.has(type) && R() < (type === 'schwarm' ? 0.03 : 0.08 * fak(karte, 'kap') * selten);
      q.push([z, type, ass || kap ? 1 + Math.floor(R() * 3) : 0, s, ass]);
    };
    const anz = x => Math.max(1, Math.round(x * N)),
      spez = e => {
        for (const [ty, ab, ch, zwei] of SPEZ)
          if (w >= ab && R() < ch)
            for (let i = 0, m = anz(n >= zwei ? 2 : 1); i < m; i++)
              neu(e * (m > 1 ? 0.2 + (0.55 * i) / (m - 1) : R.r(0.2, 0.45)), ty);
      };
    if (boss) {
      neu(0.6, boss);
      const s = n % 10 === 5;
      for (let i = 0, m = anz(s ? 4 : 3); i < m; i++) neu((s ? 4 : 6) + (i * (s ? 4 : 6)) / N, 'scout');
      if (w >= 15) neu(8, 'heiler');
      if (koop) for (let i = 0; i < anz(2); i++) neu(9 + i * 4, 'fighter');
    } else {
      const d = Math.max(0.34 - Math.max(0, n - 12) * 0.01, 0.18, 1.3 - n * 0.09) / N,
        W0 = WURF.filter(x => w >= x[1]).map(([ty, , g]) => [ty, g(n) * (K.vor[ty] || 1)]),
        sum = W0.reduce((s, x) => s + x[1], 0);
      for (let i = 0; i < a; i++) {
        let r = R() * sum, ty = 'scout';
        for (const [x, g] of W0) {
          if ((r -= g) < 0) {
            ty = x;
            break;
          }
        }
        const z = i * d + R.r(0, 0.4);
        // ein Schwarm zählt wie zwei Gegner
        if (ty === 'schwarm') {
          const s = R.i();
          for (let j = 0, m = 5 + Math.min(3, Math.floor(n / 6)); j < m; j++) neu(z + j * 0.17, 'schwarm', s);
          i++;
        } else neu(z, ty);
      }
      spez(a * d);
      if (n === 3) neu(3, 'bomber');
      if (n === 2) neu(2, 'fighter');
      const E = zufall(saatAus(seed, n, 'e')),
        e = a * d + 3,
        wirf = (m, ty, von = 1) => {
          for (let i = 0; i < m; i++) q.push([E.r(von, e), 'stein', 0, E.i(), ty]);
        };
      E();
      /* Katastrophen: eine in Welle 3 oder 4, danach ein bis zwei je fünf Wellen, nie zwei hintereinander. Sie kommen
         reihum aus der gemischten Liste der Karte. */
      const kat = [],
        l = K.ev.slice(),
        O = zufall(saatAus(seed, 'eo'));
      for (let b = 0; b * 5 < n; b++) {
        const Z = zufall(saatAus(seed, b, 'ek')), x = Z() < 0.5 ? 0 : 1;
        kat.push(b * 5 + (b ? 1 : 3) + x);
        if (b && Z() < 0.6) kat.push(b * 5 + 3 + x);
      }
      for (let i = l.length - 1; i > 0; i--) {
        const j = Math.floor(O() * (i + 1));
        [l[i], l[j]] = [l[j], l[i]];
      }
      const ki = kat.indexOf(n);
      if (ki >= 0) {
        ev = l[ki % l.length];
        // kein Nebel, wenn Tarndrohnen kommen
        if (ev === 'nebel' && q.some(x => x[1] === 'tarn')) ev = l[(ki + 1) % l.length];
        if (ev === 'stein') wirf(7 + Math.floor(n / 2), 0);
        if (ev === 'blitz') wirf(5 + Math.floor(n / 3), 1);
        if (ev === 'vulkan') wirf(5 + Math.floor(n / 3), 2);
        if (ev === 'lawine') wirf(8 + Math.floor(n / 2), 3);
        if (ev === 'beben') wirf(3 + Math.floor(n / 5), 5);
        if (ev === 'sand') wind = Math.round((E() < 0.5 ? -1 : 1) * E.r(650, 1000));
      } else if (n >= (K.broAb || 8)) wirf(2 + Math.floor(n / 8), K.bro);
    }
    q.sort((x, y) => x[0] - y[0]);
    return { q, ev, wind, boss, tEnde: q.length ? q[q.length - 1][0] : 0 };
  }
  function welle() {
    const { g } = BF;
    const n = ++g.wave, P = plan(n, g.seed, MENGE(), g.karte, g.koop);
    Object.assign(g, {
      q: P.q, t: 0, wt: 0, feldN: 0, rest: 0, ev: P.ev, wind: P.wind, boss: P.boss, tEnde: P.tEnde, rueck: false,
      phase: 'kampf', all: P.q.length,
    });
    if (n >= 3 && !g.hilfeWeg) {
      g.hilfeDa = true;
      g.hilfeWeg = true;
    }
    melde('welle', n, P.ev, P.boss, P.wind);
  }
  /* Ein Brocken der Sorte a fällt. Sein Ort folgt aus Start, Tempo und Schwerkraft (gr), so rechnen Server und Browser
     dasselbe. */
  function brockenNeu(o) {
    const { g } = BF;
    const s = { id: g.nid++, x: o.x0, y: o.y0, t0: g.tau, weg: 0, d: BROCKEN[o.a], gr: 0, ...o };
    g.stein.push(s);
    melde('sn', s);
  }
  function stein(s, a = 0) {
    const { W, H } = BF;
    const R = zufall(s),
      v = LV[BF.g.lv].v,
      x = R.r(-30, W + 30),
      o = {
        a, x0: x, y0: -30, vx: R.r(-40, 40) + (W / 2 - x) * 0.1, vy: R.r(110, 165) * v, r: R.r(13, 24), hp: 2, f: R.i(),
      };
    if (a === 1) Object.assign(o, { x0: R.r(40, W - 40), vx: R.r(-30, 30), vy: R.r(62, 92) * v, r: 17 });
    // steigt aus dem Krater in der Mitte auf
    if (a === 2) {
      const vy = -R.r(250, 320), gr = 175, T = (-vy + Math.sqrt(vy * vy + 2 * gr * (H * 0.58 - 60))) / gr;
      Object.assign(o, {
        x0: W / 2 + R.r(-14, 14), y0: H * 0.42, vy, gr, vx: (W / 2 + R.r(-W * 0.42, W * 0.42) - W / 2) / T,
        r: R.r(15, 21),
      });
    }
    if (a === 3) {
      const l = R() < 0.5 ? -1 : 1;
      Object.assign(o, {
        x0: l < 0 ? -20 : W + 20, y0: R.r(H * 0.28, H * 0.46), vx: -l * R.r(60, 170) * Math.max(1, W / 800),
        vy: R.r(-50, 0), gr: R.r(42, 66) * v, r: R.r(12, 22),
      });
    }
    if (a === 5) Object.assign(o, { vy: R.r(70, 100) * v, r: R.r(19, 28), hp: 4 });
    brockenNeu(o);
  }
  /* Dauert eine Welle zu lange, ziehen sich die übrigen Gegner zurück. So kann keiner endlos Punkte sammeln. */
  function rueckzug() {
    const { g } = BF;
    g.rueck = true;
    for (const e of g.en) if (!e.weg) e.flucht = 1;
    melde('rueck');
  }
  /* Welle geschafft: fallende Kapseln einsammeln, Bonus, „Unberührt“, dann Verbesserung oder Ende des Tages-Einsatzes
     */
  function geschafft() {
    const { g } = BF;
    const n = g.wave,
      m = g.tu.filter(u => u.aktiv);
    g.rest = 0;
    for (const c of g.kap.slice()) sammle(c, null);
    for (const u of m) punkte(u, 50 * n);
    if (!m.length) punkte(null, 50 * n);
    g.unbW = 0;
    if (g.ev) {
      g.kat++;
      g.katM |= 1 << Object.keys(EVT).indexOf(g.ev);
    }
    if (!g.wt) {
      const x = Math.round(75 * n * LV[g.lv].m);
      for (const u of m) punkte(u, x);
      if (!m.length) punkte(null, x);
      g.unb++;
      g.unbW = x;
      melde('unb', x);
    }
    if (g.tages && n >= TAGW) {
      for (const u of m) punkte(u, g.hp * 20 * LV[g.lv].m);
      ende(true);
      return;
    }
    g.phase = 'laden';
    melde('laden');
  }
  function ende(sieg) {
    const { g } = BF;
    if (g.aus) return;
    g.aus = true;
    g.fertig = !!sieg;
    g.phase = 'aus';
    melde('ende', sieg ? 1 : 0);
  }
  /* Ein Schritt der Regeln */
  function schritt(dt) {
    const { g, H } = BF;
    const d = dt * zf(), st = stoert();
    g.uhr += dt;
    g.zeit += dt;
    g.tau += d;
    if (st) for (const u of g.tu) u.fBis = Math.max(u.fBis, g.uhr - dt) + dt;
    else g.emp = Math.max(0, g.emp - dt);
    g.zl = Math.max(0, g.zl - dt);
    g.kup = Math.max(0, g.kup - dt);
    if (!g.aus && g.hp > 0) g.hp = Math.min(100, g.hp + g.regen * dt);
    for (const u of g.tu) {
      heizt(u, g.koop ? g.uhr - LAG : g.uhr);
      if (g.uhr > u.comboBis) u.combo = 1;
      if (u.aktiv && u.feuer && u.rq < 0 && g.uhr >= u.next) feuer(u, g.uhr, u.a);
    }
    if (g.phase === 'kampf') {
      g.t += d;
      while (g.q.length && g.q[0][0] <= g.t && (g.en.length < MAXEN || g.q[0][1] === 'stein')) {
        const [, ty, kp, s, x] = g.q.shift();
        ty === 'stein' ? stein(s, x) : spawn(ty, kp, s, x ? { ass: 1 } : undefined);
      }
      if (!g.rueck && !g.demo && !g.q.length && g.en.some(e => !e.weg) && g.t > g.tEnde + (g.boss ? 150 : 90))
        rueckzug();
    }
    feinde(d);
    if (g.aus) return;
    wirken(dt);
    if (g.aus) return;
    if (jetztEv('tornado')) {
      schluck(b => imWirbel(b));
      if ((g.wirbT = (g.wirbT || 0) - dt) <= 0) {
        g.wirbT = 0.8;
        for (const e of lebend()) if (!gross(e) && imWirbel(e, e.r * 0.6)) hurt(e, 1, e.x, e.y, null, 'kraft');
      }
    }
    for (const b of g.my) {
      b.l -= dt;
      if (b.l > 0 && kugel(b, dt)) b.l = 0;
    }
    g.my = g.my.filter(b => b.l > 0 && b.y > -40 && b.x > -RAND && b.x < BF.W + RAND);
    for (const b of g.foe) {
      if (b.weg) continue;
      const s = g.tau - b.t0;
      b.x = b.x0 + b.vx * s;
      b.y = b.y0 + b.vy * s + 0.5 * b.gr * s * s;
      if (b.y >= b.Y) {
        aufprall(b, b.d);
        if (g.aus) return;
      }
    }
    for (const c of g.kap.slice()) {
      const s = g.uhr - c.t0;
      c.y = c.y0 + 55 * s;
      c.x = c.x0 + Math.sin(s * 2) * 6;
      if (c.y > H - 70 && !c.dead) {
        if (lb('mag')) {
          sammle(c, null);
          continue;
        }
        c.dead = 1;
        melde('kw', c, -2);
      }
    }
    for (const s of g.stein) {
      if (s.weg) continue;
      const z = g.tau - s.t0;
      s.x = s.x0 + s.vx * z;
      s.y = s.y0 + s.vy * z + 0.5 * s.gr * z * z;
      if (s.y >= H - 60 && s.vy + s.gr * z > 0) {
        aufprall(s, s.d);
        if (g.aus) return;
      }
    }
    if (g.koop) {
      faellig();
      if (g.aus) return;
    }
    g.foe = g.foe.filter(b => !b.dead);
    g.kap = g.kap.filter(c => !c.dead);
    g.stein = g.stein.filter(s => !s.dead);
    staffel(dt);
    if (
      g.phase === 'kampf' &&
      !g.demo &&
      !g.q.length &&
      !g.en.length &&
      !g.foe.length &&
      !g.stein.length &&
      (g.rest += dt) > 1
    )
      geschafft();
  }
  return { plan, welle, brockenNeu, ende, schritt };
})();
