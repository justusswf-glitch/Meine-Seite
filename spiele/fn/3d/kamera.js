'use strict';
/* „Letzte Insel“ in 3D: die Kamera hinter der Figur und das Zielen durch die Bildmitte. K ist ihr Zustand. */
FN.kamera = (() => {
  const { STUFE, WP } = FN.werte;
  const { HAUS } = FN.insel;
  const { at, hitBox, imHaus, off } = FN.gelaende;
  const { auge, lebt, freund } = FN.leute;
  const { nach } = FN.bewegung;
  const R = FN.hoehe;

  // Läuft gerade eine Runde in 3D? Nur in der Fortnite-Welt
  const aktiv = () => {
    const g = FN.g;
    return ST.g === GAMES.fn && !!(g && g.d3);
  };
  /* Wo die Kamera steht. ab: Abstand, sch: Schulter, hoch: Höhe über den Füßen, mit ziel… beim Zielen. duck,
     rutsch: so viel tiefer geduckt und dazu beim Rutschen. eng: Anteil des Sichtfelds beim Zielen, sprint: so viel Grad
     mehr im Sprint. weich: so schnell folgt sie, rein und raus: so schnell schiebt eine Wand sie heran und lässt sie
     wieder zurück, wank: so schnell federt sie nach der Landung aus, stoss: so tief je Stufe je Sekunde */
  const KAM = {
    ab: 155, sch: 38, hoch: 93, zielAb: 78, zielSch: 30, zielHoch: 78, duck: 30, rutsch: 12, eng: 0.65, sprint: 6,
    weich: 11, rein: 26, raus: 5, wank: 11, stoss: 14, unten: 44,
  };
  /* Regler im Pausenmenü, gespeichert in S.f3r: [von, bis, Vorgabe]. fov: Sichtfeld in Grad, sonst Empfindlichkeit in
     Prozent beim Umsehen, Zielen und durch das Zielfernrohr */
  const REGLER = { fov: [60, 90, 68], blick: [20, 300, 100], ziel: [20, 300, 100], lupe: [20, 300, 100] },
    regel = k => {
      const [von, bis, vor] = REGLER[k], v = S.f3r && S.f3r[k];
      return Number.isFinite(v) ? clamp(v, von, bis) : vor;
    };
  /* Kamera: Gier (yaw) und Neigung (pt) steuert man selbst, die Lage rechnet kamera3. lupe: Sichtfeld des
     Zielfernrohrs, solange man hindurchsieht, sonst 0. naeh: So viel kleiner als an der Mündung erscheint ein Winkel von
     der Kamera aus, denn sie steht weiter hinten. seite: rechte (1) oder linke (-1) Schulter. ab, sch, hoch: wo sie
     gerade steht, null: gleich an die richtige Stelle. platz: So weit reicht der freie Weg hinter der Figur.
     sink, fall: Federn nach der Landung. fokus: Um diesen Punkt bleibt der Blick frei. zu: Dort bleibt der Schuss
     hängen, obwohl das Fadenkreuz weiter zeigt */
  const K = {
    yaw: 0, pt: -0.15, zoom: false, lupe: 0, naeh: 1, fov: 68, cam: [0, 200, 0], dir: [1, 0, 0], re: [0, 0, 1],
    up: [0, 1, 0], vp: null, lock: false, seite: 1, ab: null, sch: 0, hoch: 0, platz: 0, sink: 0, fall: 0, vz: 0,
    fokus: null, zu: null,
  };
  const neu = () => Object.assign(K, { ab: null, sink: 0, fall: 0, vz: 0, zu: null, fov: regel('fov'), naeh: 1 });

  const dirv = (y, p) => [Math.cos(p) * Math.cos(y), Math.sin(p), Math.cos(p) * Math.sin(y)];
  // Bäume und Kleinkram hält die Kamera nicht auf, sie werden durchsichtig (shader.js)
  const luftig = o => o.t === 'tree' || o.t === 'rock' || (o.t === 'box' && (o.s === 'kiste' || o.s === 'holz'));
  /* Steht hier etwas im Weg (Gelände, Haus, Mauer, Baumstamm)? Für Kamera (kam) und Zielstrahl */
  function voll(x, y, z, r, kam) {
    const lv = y / STUFE;
    if (R.grund(x, z) > lv) return true;
    for (const o of at(x, z)) {
      if (kam && luftig(o)) continue;
      const m = R.mass(o, x, z), top = o.t === 'tree' ? m.u + 1.3 : m.k;
      if (lv < top && lv >= m.u - 0.05 && hitBox(o, x, z, o.t === 'tree' ? r * 0.5 : r)) return true;
    }
    return false;
  }
  /* So weit kommt man von A Richtung C, höchstens L. Im Haus bleibt sie im Haus, statt durch die Tür zu schauen */
  function frei(A, C, L) {
    const n = Math.ceil(L / 8), drin = imHaus(A[0], A[2]);
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      const x = lerp(A[0], C[0], u), z = lerp(A[2], C[2], u);
      if (voll(x, lerp(A[1], C[1], u) - 6, z, 6, true) || (drin && !hitBox(drin, x, z, -HAUS.wand - 4)))
        return Math.max(0, ((i - 1.6) / n) * L);
    }
    return L;
  }
  /* Nach der Landung sinkt die Kamera kurz ein und federt zurück. Genau ausgerechnet, also bei jeder Bildrate gleich */
  function federn(p, dt) {
    if (p.gr && K.vz < -3 && !calm) K.fall -= Math.min(14, -K.vz) * KAM.stoss;
    K.vz = p.gr ? 0 : p.vz || 0;
    const w = KAM.wank, q = Math.exp(-w * dt), v = K.fall + w * K.sink;
    K.sink = (K.sink + v * dt) * q;
    K.fall = (K.fall - v * w * dt) * q;
  }
  function kamera3(dt) {
    const g = FN.g, p = g.p, W = p.w[p.i], rennt = g.mode === 'run', ho = p.ho || 0;
    let e = p, ab = KAM.ab, sch = 0, hoch = 90;
    K.lupe = (K.zoom && rennt && !p.down && W && WP[W.k]?.fov) || 0;
    if (g.mode === 'fly' && g.plane) {
      ab = 760;
      e = { x: g.plane.x, y: g.plane.y, zv: R.FLUGZ };
    } else if (g.mode === 'fall') {
      hoch = p.fs ? 36 : 70;
      ab = p.fs ? 330 : 300;
    } else if (!rennt) {
      e = auge() || p;
      ab = g.mode === 'end' ? 320 : 230;
    } else {
      hoch = p.down ? KAM.unten : K.zoom ? KAM.zielHoch : KAM.hoch;
      sch = (K.zoom ? KAM.zielSch : KAM.sch) * K.seite;
      if (K.zoom) ab = KAM.zielAb;
      // nach der Landung wieder nach vorn schauen
      if (p.grace > 9.2 && K.pt < -0.3) K.pt += (-0.22 - K.pt) * nach(4, dt);
    }
    const q = K.ab == null ? 1 : nach(KAM.weich, dt);
    if (K.ab == null) K.platz = ab;
    K.ab = lerp(K.ab ?? ab, ab, q);
    K.sch = lerp(K.sch, sch, q);
    K.hoch = lerp(K.hoch, hoch, q);
    federn(p, rennt ? dt : 1);
    const F = [e.x, (e.zv ?? e.z ?? 0) * STUFE + K.hoch, e.y];
    if (rennt) F[1] += K.sink - (p.down ? 0 : KAM.duck * clamp(ho, 0, 1) + KAM.rutsch * clamp(ho - 1, 0, 1));
    const weit = regel('fov'), eilt = calm ? 0 : KAM.sprint * clamp(-ho, 0, 1);
    K.fov += ((K.lupe || (rennt ? (K.zoom ? weit * KAM.eng : weit + eilt) : weit)) - K.fov) * nach(12, dt);
    const d = dirv(K.yaw, K.pt), re = [-Math.sin(K.yaw), 0, Math.cos(K.yaw)];
    let C;
    if (K.lupe) {
      // durch das Zielfernrohr sieht man mit den Augen der Figur, knapp über dem Lauf
      C = [p.x, ((p.zv ?? p.z) + R.mund(p)) * STUFE + 6, p.y];
    } else {
      /* hinter die Figur, aber nicht durch Wände und Hügel */
      C = [F[0] - d[0] * K.ab + re[0] * K.sch, F[1] - d[1] * K.ab, F[2] - d[2] * K.ab + re[2] * K.sch];
      const L = Math.hypot(C[0] - F[0], C[1] - F[1], C[2] - F[2]) || 1, z = g.mode === 'fly' ? L : frei(F, C, L);
      K.platz = z < K.platz ? lerp(K.platz, z, nach(KAM.rein, dt)) : Math.min(z, lerp(K.platz, z + 1, nach(KAM.raus, dt)));
      const u = Math.min(1, K.platz / L);
      C = C.map((v, i) => lerp(F[i], v, u));
    }
    const j = calm ? 0 : g.shake * g.shake * 9;
    if (j) C = [C[0] + rnd(-j, j), C[1] + rnd(-j, j), C[2] + rnd(-j, j)];
    K.cam = C;
    K.dir = d;
    K.re = re;
    K.fokus = K.lupe || g.mode === 'fly' ? null : [F[0], F[1] - 40, F[2]];
  }
  /* Zielen: Strahl aus der Mitte des Bildes. Wo er etwas trifft, dahin zeigt die Waffe. */
  function zielen(dt) {
    const g = FN.g,
      p = g.p,
      C = K.cam,
      d = K.dir,
      s0 = Math.max(0, (p.x - C[0]) * d[0] + ((p.zv ?? p.z) * STUFE + 60 - C[1]) * d[1] + (p.y - C[2]) * d[2]);
    let best = 2600;
    for (const e of g.men) {
      if (e === p || !lebt(e) || freund(e, p)) continue;
      const ex = e.x - C[0], ez = e.y - C[2], t = ex * d[0] + ez * d[2];
      if (t < s0 || t > best) continue;
      const h = Math.hypot(d[0], d[2]) || 1e-6,
        tt = (ex * d[0] + ez * d[2]) / (h * h),
        qx = C[0] + d[0] * tt - e.x,
        qz = C[2] + d[2] * tt - e.y,
        R0 = e.boss ? 33 : 19;
      if (qx * qx + qz * qz > R0 * R0) continue;
      const y = C[1] + d[1] * tt, z0 = (e.zv ?? e.z) * STUFE;
      if (y >= z0 - 4 && y <= z0 + R.hoehe(e) * STUFE + 4) best = Math.min(best, tt);
    }
    for (let s = s0 + 8; s < best; s += Math.max(8, (s - s0) * 0.035)) {
      if (voll(C[0] + d[0] * s, C[1] + d[1] * s, C[2] + d[2] * s, 2)) {
        best = s;
        break;
      }
    }
    const T = [C[0] + d[0] * best, C[1] + d[1] * best, C[2] + d[2] * best],
      dx = T[0] - p.x,
      dz = T[2] - p.y,
      hz = Math.hypot(dx, dz),
      weg = Math.hypot(hz, T[1] - (p.z + R.mund(p)) * STUFE) - 30;
    K.naeh += (clamp(weg / Math.max(1, best), 0.2, 1) - K.naeh) * nach(14, dt);
    /* Dicht vor einer Wand läge der Punkt weit neben der Figur: So weit dreht sie sich höchstens vom Blick weg */
    const [mx0, mz0] = [Math.cos(K.yaw), Math.sin(K.yaw)], vor = dx * mx0 + dz * mz0, quer = dz * mx0 - dx * mz0;
    p.a = K.yaw + clamp(Math.atan2(quer, Math.max(vor, 1)), -SCHIEF, SCHIEF);
    const [mx, my] = off(p.x, p.y, p.a, LAUF), mz = (p.z + R.mund(p)) * STUFE;
    p.pt = clamp(Math.atan2(T[1] - mz, Math.max(12, Math.hypot(T[0] - mx, T[2] - my))), -1.3, 1.3);
    K.zu = haengt([p.x, mz, p.y], [mx, mz, my], T);
  }
  // Länge vom Körper bis zur Mündung (feuer in schuss.js) und höchster Winkel zwischen Blick und Waffe
  const LAUF = 30, SCHIEF = 0.75;
  /* Bleibt der Schuss von der Figur A über die Mündung B Richtung Ziel T vorher hängen? Dann die Stelle, sonst null */
  function haengt(A, B, T) {
    const { raum } = FN.g, halt = (x, y, z) => raum.imBoden(x, y, z) || at(x, y).some(o => raum.haelt(o, x, y, z));
    for (const [P, Q, knapp] of [[A, B, 0], [B, T, 14]]) {
      const l = Math.hypot(Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]);
      for (let s = 6; s < l - knapp; s += 6 + s * 0.02) {
        const q = P.map((v, i) => lerp(v, Q[i], s / l));
        if (halt(q[0], q[2], q[1] / STUFE)) return Math.hypot(q[0] - T[0], q[1] - T[1], q[2] - T[2]) > 14 ? q : null;
      }
    }
    return null;
  }
  return { aktiv, K, KAM, REGLER, regel, neu, kamera3, zielen };
})();
