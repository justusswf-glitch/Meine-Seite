'use strict';
/* „Letzte Insel“ in 3D: Haltungen und Bewegung der Figuren. Aus dem Zustand einer Figur wird eine Haltung aus Zahlen
   (ZIEL), die alte geht weich in die neue über, und daraus entstehen die Lagen ihrer Knochen für den Shader.
   Füße und Hände haben feste Ziele, Knie und Ellbogen ergeben sich daraus. Beim Laufen bleibt der Fuß am Boden stehen,
   während der Körper darüber hinweggeht: Die Schritte hängen am Weg, nicht an der Zeit. */
FN.gelenke = (() => {
  const { GANG, WP, HEIL, STUFE } = FN.werte;
  const { nach, dreh, haltung } = FN.bewegung;
  const { ruck, greift } = FN.rueckstoss;
  const { KN, MASS } = FN.koerper;

  const REIHE = KN.zahl * 3, // Bildpunkte je Figur in der Textur
    WEICH = 15, // so schnell gehen Haltungen ineinander über
    TOT = 0.75; // Sekunden, bis eine ausgeschiedene Figur verschwunden ist
  /* Schritte nach Tempo: [Tempo, Weg für zwei Schritte, Anteil am Boden, wie hoch der Fuß geht] */
  const SCHRITT = [[0, 44, 0.62, 3], [GANG.duck, 62, 0.56, 5], [GANG.lauf, 98, 0.4, 9], [GANG.sprint, 124, 0.31, 13]];

  /* Aufrecht mit der Waffe in lockerer Haltung. Maße in Einheiten, Winkel in Bogenmaß.
     hx, hy: Hüfte. kipp: der ganze Körper um piv gekippt. lean: Oberkörper nach vorn, dreh: zur Seite, ko: Kopf nach
     oben. wx, wy, wz: Griff der Waffe vor der Schulter, wa, wp, wr: ihre Drehung. lw, rw: so sehr hält die Hand die
     Waffe, sonst ist sie bei lx, ly, lz oder rx, ry, rz. fl…, fr…: Füße. lauf: so sehr laufen die Beine */
  const RUHE = {
    hx: 0, hy: 26.5, kipp: 0, piv: 4, lean: 0.07, dreh: 0.34, ko: 0,
    wx: 8, wy: -8, wz: 2, wa: -0.12, wp: -0.16, wr: 0, lw: 1, rw: 1,
    lx: 5, ly: 24, lz: -14, rx: 5, ry: 24, rz: 14,
    flx: 4, fly: 0, flz: -6.5, frx: -4, fry: 0, frz: 7, lauf: 0,
  };
  const HALT = {
    zielt: { wx: 9, wy: 0, wz: -1, wa: 0, wp: 0, lean: 0.12, dreh: 0.44 },
    sprint: { lean: 0.46, dreh: 0.1, wx: 5, wy: -7, wz: 0, wa: -0.95, wp: 0.5, ko: 0.2, hy: 24.5 },
    duckt: { hy: 16.5, lean: 0.34, flx: 9, frx: -9, hx: -2 },
    rutscht: {
      hy: 8.5, lean: -0.5, ko: 0.45, flx: 24, fly: 3, frx: 17, fry: 9, frz: 6, wy: -2, wx: 10, lauf: 0,
    },
    springt: { flx: 8, fly: 9, frx: -7, fry: 4, lean: 0.16, wy: -4 },
    faellt: { flx: 4, fly: 5, flz: -8, frx: -5, fry: 8, frz: 9, lean: 0.02, wy: -1, wp: 0.12 },
    klettert: {
      lean: 0.12, dreh: 0, lw: 0, rw: 0, lx: 11, ly: 57, lz: -8, rx: 11, ry: 52, rz: 8, flx: 8, fly: 13, frx: 3, fry: 3,
    },
    gleitet: {
      dreh: 0, lw: 0, rw: 0, lx: 2, ly: 62, lz: -9, rx: 2, ry: 62, rz: 9, flx: 5, fly: 4, frx: -4, fry: 7, lean: 0.05,
    },
    stuerzt: {
      kipp: -1.32, piv: 30, dreh: 0, lw: 0, rw: 0, lx: 8, ly: 47, lz: -27, rx: 8, ry: 47, rz: 27,
      flx: -9, fly: 3, flz: -11, frx: -9, fry: 3, frz: 11, ko: 0.7, lean: -0.1,
    },
    liegt: {
      kipp: -1.36, piv: 6, dreh: 0, lw: 0, rw: 0, lx: 9, ly: 58, lz: -10, rx: 9, ry: 48, rz: 11,
      flx: 1, fly: -1, frx: 5, fry: 9, ko: 0.8,
    },
    tot: { kipp: 1.35, piv: 4, dreh: 0, lw: 0, rw: 0, lx: -2, ly: 44, lz: -24, rx: 3, ry: 46, rz: 24, flx: 6, frx: 2, ko: -0.2 },
    droht: { lw: 0, rw: 0, lx: 5, ly: 62, lz: -13, rx: 5, ry: 62, rz: 13, dreh: 0 },
  };

  /* ---------- Lagen: [x-Achse, y-Achse, z-Achse, Ort], je drei Zahlen ---------- */
  const mal = (A, B) => {
    const o = new Array(12);
    for (let c = 0; c < 4; c++)
      for (let i = 0; i < 3; i++)
        o[c * 3 + i] = A[i] * B[c * 3] + A[3 + i] * B[c * 3 + 1] + A[6 + i] * B[c * 3 + 2] + (c > 2 ? A[9 + i] : 0);
    return o;
  };
  const punkt = (A, x, y, z) => [
    A[0] * x + A[3] * y + A[6] * z + A[9], A[1] * x + A[4] * y + A[7] * z + A[10], A[2] * x + A[5] * y + A[8] * z + A[11],
  ];
  /* Ort, dann drehen: a wie auf der Karte, p Nase hoch, r rollen, s Größe */
  function lage(x, y, z, a = 0, p = 0, r = 0, s = 1) {
    const ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r);
    const Y = [-ca * sp, cp, -sa * sp], Z = [-sa, 0, ca];
    return [
      ca * cp * s, sp * s, sa * cp * s,
      (Y[0] * cr + Z[0] * sr) * s, (Y[1] * cr + Z[1] * sr) * s, (Y[2] * cr + Z[2] * sr) * s,
      (Z[0] * cr - Y[0] * sr) * s, (Z[1] * cr - Y[1] * sr) * s, (Z[2] * cr - Y[2] * sr) * s, x, y, z,
    ];
  }
  /* Ein Knochen von A nach B: y zeigt zurück zum Anfang, x möglichst nach vorn */
  function knochen(A, B, vorn) {
    let x = A[0] - B[0], y = A[1] - B[1], z = A[2] - B[2];
    const l = Math.hypot(x, y, z) || 1;
    x /= l;
    y /= l;
    z /= l;
    const q = vorn[0] * x + vorn[1] * y + vorn[2] * z;
    let u = vorn[0] - q * x, v = vorn[1] - q * y, w = vorn[2] - q * z;
    const m = Math.hypot(u, v, w) || 1;
    u /= m;
    v /= m;
    w /= m;
    return [u, v, w, x, y, z, v * z - w * y, w * x - u * z, u * y - v * x, ...A];
  }
  /* Zwei gleich lange Knochen (l) von A zum Ziel Z, das Gelenk dazwischen zeigt nach knick. Liefert beide Lagen und das
     Ende */
  function beuge(A, Z, l, knick, vorn) {
    const d = [Z[0] - A[0], Z[1] - A[1], Z[2] - A[2]], w = Math.hypot(...d) || 1e-3, k = Math.min(w, l * 1.995);
    d.forEach((v, i) => (d[i] = v / w));
    const q = knick[0] * d[0] + knick[1] * d[1] + knick[2] * d[2], n = knick.map((v, i) => v - q * d[i]),
      m = Math.hypot(...n) || 1, h = Math.sqrt(Math.max(0, l * l - (k * k) / 4)),
      M = A.map((v, i) => v + (d[i] * k) / 2 + (n[i] / m) * h), E = A.map((v, i) => v + d[i] * k);
    return [knochen(A, M, vorn), knochen(M, E, vorn), E];
  }

  /* ---------- Was tut die Figur gerade? ---------- */
  const STAND = new WeakMap();
  const neu = e => ({ p: { ...RUHE }, x: e.x, y: e.y, vx: 0, vy: 0, ph: 0, hw: e.a, hb: 0, um: 0, sink: 0, gr: true, fz: 0, tot: 0 });
  /* Ist e ausgeschieden und noch kurz zu sehen? */
  const stirbt = e => !!e.dead && STAND.has(e) && STAND.get(e).tot < TOT;

  const werte = (v, i) => {
    let k = 1;
    while (k < SCHRITT.length - 1 && v > SCHRITT[k][0]) k++;
    const [a, b] = [SCHRITT[k - 1], SCHRITT[k]];
    return lerp(a[i], b[i], clamp((v - a[0]) / (b[0] - a[0]), 0, 1));
  };
  function ziel(e, L, s, v) {
    const W = e.w[e.i], K = W && WP[W.k], ho = L.ho || 0, luft = e.gr === false && !(e.air > 0),
      z = { ...RUHE, lauf: clamp(v / 45, 0, 1) }, dazu = (h, u = 1) => {
        for (const k in h) z[k] = lerp(z[k], h[k], u);
      };
    if (e.dead) {
      dazu(HALT.tot);
      z.lauf = 0;
      return z;
    }
    if (e.zielt || (K && e.ts != null && FN.t - e.ts < 1.6)) dazu(HALT.zielt);
    if (ho < 0) dazu(HALT.sprint, -ho);
    if (ho > 0) dazu(HALT.duckt, Math.min(1, ho));
    if (ho > 1) dazu(HALT.rutscht, ho - 1);
    if (luft) dazu((e.vz || 0) > 0 ? HALT.springt : HALT.faellt);
    if (!W) {
      // nur das Werkzeug in der rechten Hand, der linke Arm schwingt mit
      z.lw = 0;
      const u = e.chop > 0 ? clamp(1 - e.chop / 0.3, 0, 1) : 0;
      Object.assign(z, u ? { wx: 13, wy: -2, wz: 3, wa: 0, wp: 1.5 - 2.4 * Math.sin((u * Math.PI) / 1.6), dreh: 0.5 - 0.9 * u } : { wx: 3, wy: -17, wz: 5, wp: 0.95, wa: 0.1, dreh: 0 });
    }
    if (e.rel > 0 && !e.down) {
      const u = 1 - e.rel / (HEIL[W?.k]?.zeit || K?.rel || 1);
      if (K) {
        // die linke Hand holt ein neues Magazin von der Hüfte
        const h = Math.sin(clamp(u, 0, 1) * Math.PI);
        Object.assign(z, { wp: 0.34, wr: -0.3 * h, lw: 1 - h, lx: 4, ly: z.hy + 2, lz: -10 });
      } else Object.assign(z, { wx: 9, wy: 3 + 2 * Math.sin(FN.t * 7), wz: -10, wp: 0.7, ko: 0.3 });
    } else if (W && !K) Object.assign(z, { wx: 11, wy: -9, wz: -3, wp: 0, wa: 0 });
    // Bauen: Die linke Hand zeigt, wohin das Teil kommt
    if (e.bcd > -0.12 || (e === FN.g.p && FN.g.plan && FN.g.plan.q)) Object.assign(z, { lw: 0, lx: 17, ly: z.hy + 17, lz: -7 });
    if (haltung(e) === 4) dazu(HALT.klettert);
    if (L.fs) dazu(HALT.gleitet);
    if (L.frei) dazu(HALT.stuerzt);
    if (e.down) dazu(HALT.liegt);
    if (L.w && L.w.arme) dazu(HALT.droht);
    if (luft || L.fs || L.frei || haltung(e) === 4 || ho > 1.5) z.lauf = 0;
    return z;
  }

  /* Rechnet die Knochen der Figur e in Zeile r von D. L: Lage aus szene.js {x, y, z, a, pt, s, ho, fs, frei, w} */
  function stelle(D, r, e, L, dt) {
    let s = STAND.get(e);
    if (!s) STAND.set(e, (s = neu(e)));
    if (e.dead) s.tot += dt;
    else s.tot = 0;
    /* Tempo aus dem Weg, das geht auch bei Mitspielern, von denen nur der Ort bekannt ist */
    let mx = e.x - s.x, my = e.y - s.y, weg = Math.hypot(mx, my);
    if (weg > 60) mx = my = weg = 0;
    s.x = e.x;
    s.y = e.y;
    if (dt > 0) {
      s.vx += (mx / dt - s.vx) * nach(18, dt);
      s.vy += (my / dt - s.vy) * nach(18, dt);
    }
    const v = Math.hypot(s.vx, s.vy), z = ziel(e, L, s, v), q = nach(WEICH, dt), p = s.p;
    for (const k in p) p[k] += (z[k] - p[k]) * q;
    /* Landung: kurz in die Knie. Treffer: kurz zurück */
    if (e.gr !== false && !s.gr && s.vz < -2) s.sink = Math.min(9, -s.vz * 0.9);
    s.gr = e.gr !== false;
    s.vz = e.vz || 0;
    s.sink *= 1 - nach(9, dt);
    const au = e.hit > 0 ? 1 : 0;
    s.au = (s.au || 0) + (au - (s.au || 0)) * nach(20, dt);
    /* Beine: Laufrichtung gegen den Blick. Rückwärts bleibt die Hüfte vorn und die Schritte kehren sich um. Im Stand
       bleiben die Füße, wo sie sind, bis sich der Körper zu weit gedreht hat */
    const geht = v > 14, zu = geht ? dreh(L.a, Math.atan2(s.vy, s.vx)) : 0, rueck = Math.abs(zu) > 1.9,
      hz = rueck ? dreh(0, zu + Math.PI) : zu, steht = dreh(L.a, s.hw);
    if (geht || p.kipp || Math.abs(steht) > 0.75) s.setzt = true;
    if (s.setzt) {
      s.hw += dreh(s.hw, L.a + clamp(hz, -0.95, 0.95)) * nach(13, dt);
      if (!geht && Math.abs(dreh(s.hw, L.a)) < 0.06) s.setzt = false;
    }
    const hw = clamp(dreh(L.a, s.hw), -1.2, 1.2), dreht = !geht && s.setzt ? 1 : 0;
    s.ph = (s.ph + weg / werte(v, 1) + dreht * dt * 2.4) % 1;
    const am = werte(v, 2), S = (werte(v, 1) * am) / 2, hebt = werte(v, 3) * (1 - 0.4 * clamp(L.ho || 0, 0, 1)),
      fx = Math.cos(zu), fz = Math.sin(zu), ch = Math.cos(hw), sh = Math.sin(hw);
    const fuss = (seite, i) => {
      const u = (s.ph + i * 0.5) % 1, b = u < am ? 1 - (2 * u) / am : 0, w = (u - am) / (1 - am),
        l = (u < am ? b : -1 + 2 * w * w * (3 - 2 * w)) * S, h = u < am ? 0 : Math.sin(w * Math.PI) * hebt,
        // Fersen heben sich hinten, Zehen vorn
        n = u < am ? clamp(-b - 0.35, 0, 1) * -0.7 : lerp(-0.7, 0.25, w), bz = seite * 5.5;
      const X = i ? p.frx : p.flx, Y = i ? p.fry : p.fly, Z = i ? p.frz : p.flz;
      return {
        x: lerp(X * ch - Z * sh, l * fx - bz * sh, p.lauf), z: lerp(X * sh + Z * ch, l * fz + bz * ch, p.lauf),
        y: 2.8 + lerp(Y + dreht * h * 0.5, h + clamp(-b - 0.35, 0, 1) * 4 * (u < am ? 1 : 0), p.lauf), n: n * p.lauf * (rueck ? -0.5 : 1),
      };
    };
    const eilt = clamp(v / GANG.sprint, 0, 1.2),
      wipp = p.lauf * (Math.cos(s.ph * TAU * 2) * (0.8 + 1.4 * eilt) - 2.2 * eilt) + Math.sin(FN.t * 2.1 + r) * 0.25,
      hy = Math.max(6, p.hy + wipp - s.sink), pt = L.pt;
    /* Welt, Körper, Hüfte, Brust */
    const G = mal(lage(L.x, L.y, L.z, L.a, 0, 0, L.s), p.kipp ? mal(lage(0, p.piv, 0, 0, p.kipp), lage(0, -p.piv, 0)) : lage(0, 0, 0)),
      schwingt = Math.sin(s.ph * TAU) * p.lauf * (0.1 + 0.12 * eilt),
      H = lage(p.hx, hy, 0, hw + schwingt, 0, fz * 0.05 * p.lauf),
      neig = p.lean + p.lauf * 0.08 * eilt * fx - 0.22 * s.au + (L.w ? -0.2 * (L.w.pt || 0) : 0),
      B = lage(p.hx, hy, 0, p.dreh - schwingt * 0.7 + 0.16 * s.au, -neig, -fz * 0.07 * p.lauf);
    const hals = punkt(B, 0, MASS.hals, 0), K = lage(...hals, 0.08 * p.dreh, clamp(pt * 0.6, -0.6, 0.6) + p.ko * 0.6 - neig * 0.25);
    /* Waffe: dreht sich beim Zielen um die Schulter. Auf dem Rücken, solange die Hände etwas anderes tun */
    const R0 = ruck(e), g = greift(e), sch = punkt(B, 1, 15, 3),
      W = mal(
        lage(...sch, p.wa, clamp(pt, -1.2, 1.2) * p.rw + p.wp + 0.2 * R0 - 1.1 * g, p.wr),
        lage(p.wx - 4 * R0 + Math.sin(s.ph * TAU * 2) * p.lauf * 0.6, p.wy - 6 * g, p.wz)
      ),
      Wb = p.rw < 0.4 && !e.dead ? mal(B, lage(-11, 9, 3, 0, 1.25, 0.2)) : W;
    const W0 = e.w[e.i], vorgriff = W0 ? (W0.k === 'pistole' ? 0.5 : WP[W0.k] ? 9 : -1) : 4, lang = MASS.arm + 1;
    const hand = (i, bei, frei) => {
      const u = i ? p.rw : p.lw, a = punkt(W, ...bei), sz = i ? 1 : -1;
      // ohne Waffe schwingen die Arme gegen die Beine
      const f = [frei[0] + (i ? -1 : 1) * Math.sin(s.ph * TAU) * p.lauf * 9 * (1 - u), frei[1], frei[2]];
      const Z = a.map((q, j) => lerp(f[j], q, u)), A = punkt(B, 0, 16.4, sz * MASS.schulter);
      return beuge(A, Z, lang, [-0.5, -0.8, sz * 0.7], [1, 0.4, 0]);
    };
    const [aL, uL] = hand(0, [vorgriff, W0 && WP[W0.k] ? -2 : -1, W0 && !WP[W0.k] ? -4 : 0], [p.lx, p.ly, p.lz]),
      [aR, uR] = hand(1, [0, -2, W0 && !WP[W0.k] ? 4 : 0], [p.rx, p.ry, p.rz]);
    const vorn = [Math.cos(hw), 0, Math.sin(hw)],
      bein = i => {
        const f = fuss(i ? 1 : -1, i), A = punkt(H, 0, -0.5, (i ? 1 : -1) * MASS.becken),
          [o, u, E] = beuge(A, [f.x + p.hx * (1 - p.lauf), f.y, f.z], MASS.bein, [vorn[0], 0.15, vorn[2]], vorn);
        return [o, u, lage(...E, hw, f.n)];
      };
    const [sL, wL, fL] = bein(0), [sR, wR, fR] = bein(1);
    s.um += (clamp(v / GANG.sprint, 0, 1.3) + Math.sin(FN.t * 3 + r) * 0.06 - s.um) * nach(6, dt);
    const U = mal(B, lage(-8.6, 17, 0, 0, -0.12 - 0.85 * s.um + neig));
    // verschwindet beim Ausscheiden
    const k = e.dead ? clamp((TOT - s.tot) / 0.25, 0, 1) : 1;
    [H, B, K, aL, aR, uL, uR, sL, sR, wL, wR, fL, fR, Wb, U].forEach((N, i) => {
      const Q = mal(G, N);
      for (let j = 0; j < 3; j++) {
        const o = (r * REIHE + i * 3 + j) * 4;
        D[o] = Q[j] * k;
        D[o + 1] = Q[3 + j] * k;
        D[o + 2] = Q[6 + j] * k;
        D[o + 3] = Q[9 + j];
      }
    });
  }
  return { REIHE, TOT, SCHRITT, stirbt, stelle, STAND };
})();
