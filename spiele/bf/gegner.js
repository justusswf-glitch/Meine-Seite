'use strict';
/* „Stellung halten“: Gegner erscheinen und schießen. Eine neue Art braucht je einen Eintrag in ART (werte.js), START
   (hier) und FLUG (flug.js), dazu ein Bild in flugkoerper.js.
   Läuft auch auf dem Server. */
BF.gegner = (() => {
  const { LV, MAXFOE, CORE, gross, ART } = BF.werte;
  const { melde, ZAEH } = BF.stand;

  /* So taucht jede Art auf. R: ihr Zufall, side: von links (-1) oder rechts, v: Tempo der Stufe, up: Tempo der Welle,
     n:
     Welle, mehr: Zähigkeit */
  const START = {
    scout(e, { R, side, v, up }) {
      e.x = side < 0 ? -60 : BF.W + 60;
      e.y = R.r(60, BF.H * 0.44);
      e.vx = -side * R.r(80, 135) * v * up;
    },
    fighter(e, { R }) {
      const { W, H } = BF;
      e.x = R.r(W * 0.25, W * 0.75);
      e.y = H * 0.46;
      e.sx = W / 2;
      e.sy = H * 0.46;
      e.z = 0.22;
      e.ph = 0;
      e.tx = R.r(W * 0.18, W * 0.82);
      e.ty = R.r(80, H * 0.36);
    },
    bomber(e, { R, side, v }) {
      e.x = side < 0 ? -100 : BF.W + 100;
      e.y = R.r(64, BF.H * 0.24);
      e.vx = -side * R.r(34, 46) * v;
    },
    schild(e, { R, side }) {
      const { W, H } = BF;
      e.x = side < 0 ? -70 : W + 70;
      e.y = R.r(H * 0.14, H * 0.3);
      e.tx = R.r(W * 0.3, W * 0.7);
      e.f = R.r(3, 5);
    },
    sturz(e, { R }) {
      const { W } = BF;
      e.x = R.r(W * 0.15, W * 0.85);
      e.y = -40;
      e.z = 0.8;
      e.ph = 0;
      e.ty = R.r(46, 86);
      e.tx = W / 2 + R.r(-150, 150);
    },
    tarn(e, { R, side, v, up }) {
      e.x = side < 0 ? -60 : BF.W + 60;
      e.y = R.r(70, BF.H * 0.4);
      e.vx = -side * R.r(50, 80) * v * up;
      e.f = R.r(1.6, 3);
    },
    teiler(e, { R, side, v }) {
      e.x = side < 0 ? -100 : BF.W + 100;
      e.y = R.r(70, BF.H * 0.3);
      e.vx = -side * R.r(50, 70) * v;
      e.f = R.r(2.5, 4);
    },
    boss(e, { n, mehr }) {
      const { W } = BF;
      e.x = W / 2;
      e.y = -110;
      e.z = Math.min(1, W / 520);
      e.cores = CORE.map(() => Math.round((14 + n * 2.2) * mehr));
      e.cm = e.cores[0];
      e.hang = 1.5;
      e.offen = false;
      e.adds = 6;
      e.starts = 4;
    },
    kreuzer(e, { R }) {
      const { W } = BF;
      e.x = W / 2;
      e.y = -150;
      e.z = Math.min(1, W / 540);
      e.u = R.r(-0.6, 0.6);
      e.du = R() < 0.5 ? -0.3 : 0.3;
      e.br = 2;
      e.tor = 7;
      e.lade = 0;
      e.wild = 0;
      e.sp = 3;
      e.stuerze = 6;
    },
    schwarm(e, { R, side, v, up }) {
      // gleiche Saat, gleiche Bahn: So fliegt eine Gruppe hintereinander her
      e.x = side < 0 ? -30 : BF.W + 30;
      e.y = e.yb = R.r(80, BF.H * 0.36);
      e.vx = -side * R.r(150, 190) * v * Math.min(1.4, up);
      e.f = R.r(2.5, 6);
    },
    heiler(e, { R, side }) {
      const { W } = BF;
      e.x = side < 0 ? -60 : W + 60;
      e.y = R.r(50, BF.H * 0.18);
      e.tx = R.r(W * 0.3, W * 0.7);
      e.f = 2;
    },
    sniper(e, { R, side }) {
      const { W } = BF;
      e.x = side < 0 ? -60 : W + 60;
      e.y = R.r(52, BF.H * 0.18);
      e.zx = R.r(W * 0.12, W * 0.88);
      e.tx = W / 2 + R.r(-150, 150);
      e.ph = 0;
      e.f = R.r(1.8, 2.8);
    },
    leger(e, { R, side, v, n }) {
      e.x = side < 0 ? -90 : BF.W + 90;
      e.y = R.r(70, BF.H * 0.24);
      e.vx = -side * R.r(46, 60) * v;
      e.f = 1.6;
      e.mi = 3 + Math.min(3, Math.floor(n / 6));
    },
    mine(e, { R, v }) {
      e.vy = R.r(28, 38) * v;
    },
    koloss(e, { R, v, n }) {
      const { W } = BF;
      e.x = R.r(W * 0.22, W * 0.78);
      e.y = -70;
      e.vy = (12 + Math.min(8, n * 0.25)) * v;
      e.f = 3;
    },
    stoerer(e, { R, side, v }) {
      e.x = side < 0 ? -60 : BF.W + 60;
      e.y = R.r(50, BF.H * 0.2);
      e.vx = -side * R.r(100, 140) * v;
    },
    koenigin(e) {
      const { W } = BF;
      e.x = W / 2;
      e.y = -150;
      e.z = Math.min(1, W / 480);
      e.offen = false;
      e.wild = 0;
      e.hang = 2.4;
      e.brut = 6;
      e.f = 2.5;
    },
    festung(e, { R, n, mehr }) {
      const { W } = BF;
      e.x = W / 2;
      e.y = -150;
      e.z = Math.min(1, W / 420);
      e.u = R.r(0, TAU);
      e.du = R() < 0.5 ? -1 : 1;
      e.cores = Array(6).fill(Math.round((4 + n * 0.5) * mehr));
      e.cm = e.cores[0];
      e.br = 2;
      e.tor = 8;
      e.lade = 0;
      e.wild = 0;
      e.nach = 9;
      e.mi = 8;
      e.sp = 5;
    },
  };
  /* Ein Gegner. s: Saat für seinen eigenen Zufall, dann verhält er sich jedes Mal gleich. o: Werte, die anders sein
     sollen */
  function spawn(type, kap = 0, s = neueSaat(), o) {
    const { g } = BF;
    const R = zufall(s),
      side = R() < 0.5 ? -1 : 1,
      v = LV[g.lv].v,
      n = g.demo ? 1 : g.wave,
      up = g.demo ? 1 : 1 + n * 0.035,
      mehr = ZAEH(),
      hp = Math.max(
        1,
        Math.round(ART[type][0](n) * (type === 'schwarm' || type === 'mine' ? 1 : mehr) * (o && o.ass ? 2 : 1))
      );
    const e = {
      id: g.nid++, type, hp, hm: hp, ass: 0, r: ART[type][3], x: 0, y: 0, vx: 0, z: 1, a: 0,
      f: R.r(1.2, 3.2) / (g.koop ? 1.9 : 1 + clamp(n - 9, 0, 10) * 0.05), p: R.r(0, 9), hit: 0, sicht: 0, aus: 0, j: 0,
      R, kap, tot: false, weg: 0, flucht: 0,
    };
    START[type](e, { R, side, v, up, n, mehr });
    // jeder Boss lässt eine Schildkapsel fallen
    if (gross(e)) {
      e.sz = type === 'koenigin' ? 3.5 : 7;
      e.sal = 0;
      e.stumm = 0;
      e.kap = 1;
    }
    if (o) Object.assign(e, o);
    g.en.push(e);
    melde('n', e);
    return e;
  }

  /* Feindliche Schüsse fliegen auf eine Stelle des Schilds zu. Ihr Ort folgt aus Start und Uhr der Gegner, so rechnen
     Server und Browser dasselbe. */
  function feindSchuss(e, ox = 0, oy = 0, o) {
    const { g, W } = BF;
    if (g.demo || g.foe.length >= MAXFOE) return;
    const v = ((o && o.sp) || 215) * (o && o.fix ? 1 : LV[g.lv].v * Math.min(2, 1 + g.wave * 0.035)) * g.slow,
      X = W / 2 + e.R.r(-130, 130),
      Y = BF.H - 60,
      x = e.x + ox,
      y = e.y + oy,
      d = Math.hypot(X - x, Y - y) || 1;
    const b = {
      id: g.nid++, fix: !!(o && o.fix), x, y, x0: x, y0: y, vx: ((X - x) / d) * v, vy: ((Y - y) / d) * v, gr: 0,
      t0: g.tau, r: 8, d: (o && o.d) || 7, Y, bomb: 0, tor: 0, hp: 0, weg: 0,
    };
    if (o && o.bomb) {
      b.vx = (W / 2 - x) * 0.18;
      b.vy = 40;
      b.gr = 70 * g.slow;
      b.r = 13;
      b.d = 15;
      b.bomb = 1;
    }
    if (o && o.tor) {
      b.r = 18;
      b.d = o.d || 25;
      b.tor = 1;
      b.hp = 4;
    }
    if (o && o.ziel) {
      const q = Math.hypot(o.ziel - x, Y - y) || 1;
      b.vx = ((o.ziel - x) / q) * v;
      b.vy = ((Y - y) / q) * v;
    }
    g.foe.push(b);
    if (e.type === 'tarn') e.sicht = 0.8;
    melde('fs', b);
  }

  /* Sondersalve der Bosse: 1,1 Sekunden Ansage (e.sal), dann Schüsse über die ganze Breite des Schilds. [Schüsse,
     Tempo, Schaden, Breite des Starts] */
  const SALVE = {
    boss: [5, 135, 8, 110], kreuzer: [6, 230, 5, 190], koenigin: [5, 150, 8, 70], festung: [6, 185, 7, 96],
  };
  function salve(e, dt, v) {
    const { g, W } = BF;
    if (e.sal > 0) {
      if ((e.sal -= dt) > 0) return;
      const [n0, sp, d, b] = SALVE[e.type], n = n0 + (e.wild ? 2 : 0) + (g.koop ? g.n : 0);
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n) * 2 - 1;
        feindSchuss(e, u * b * e.z, 26 * e.z, { sp, d, ziel: W / 2 + u * Math.min(W * 0.44, 250) });
      }
      return;
    }
    if ((e.sz -= dt) <= 0) {
      e.sz = (e.wild ? 6.5 : 9) / v;
      e.sal = 1.1;
      melde('signal', e, 'sal');
    }
  }
  const wuetend = (e, rest) => {
    if (rest <= 0.5 && !e.wild) {
      e.wild = 1;
      melde('signal', e, 'wild');
    }
  };
  return { spawn, feindSchuss, salve, wuetend };
})();
