'use strict';
/* „Letzte Insel“: Schüsse. Schusslinie, Streuung, Feuern, Nachladen, Heilen, Waffenwechsel, Flug und Treffer der Kugeln. Die Werte dazu stehen in WP und STREU in werte.js. Läuft auch auf dem Server. */
FN.schuss = (() => {
  const { EDGE, REACH, WP, HEIL, RM, STUFE, RAR, STREU, PAUSE, WECHSEL, GANG } = FN.werte;
  const { at, off } = FN.gelaende;
  const { melde, lebt, freund } = FN.leute;
  const { gebaut, flur, bruch } = FN.bauen;
  const { voll, geduckt, haltung } = FN.bewegung;

  /* Freie Schusslinie in 2D von a nach b: Hindernisse und zu hohes Gelände dazwischen versperren sie, Bäume nicht */
  function sicht2(a, b) {
    const d = dist(a, b), n = Math.ceil(d / 11), z = a.z + EDGE; // kürzer, als eine Hauswand dick ist
    let over = 0;
    for (let i = 1; i < n; i++) {
      const x = lerp(a.x, b.x, i / n), y = lerp(a.y, b.y, i / n);
      if (at(x, y).some(o => o.t !== 'tree' && FN.runde.flach.haelt(o, x, y, a.z))) return false;
      if (flur(x, y) > z) {
        if ((over += d / n) > REACH) return false;
      } else over = 0;
    }
    return true;
  }
  /* Nachladen, im Sprint geht es nicht. Einzelne Patronen kommen erst dran, wenn die Waffe wieder schussbereit ist,
     sonst lüde sie sich im Dauerfeuer nebenbei */
  const lade = e => {
    const W = e.w[e.i], K = W && WP[W.k];
    if (!K || e.rel > 0 || W.m >= K.mag || haltung(e) === 1 || e.down) return;
    e.rel = K.rel + (K.einzeln ? Math.max(0, e.cd) : 0);
    melde('laedt', e);
  };
  /* Schild oder Verband: Benutzen dauert, Treffer brechen es nicht ab, ein Waffenwechsel schon */
  function heile(e, K) {
    if (e[K.was] >= K.bis) {
      melde('voll', e, K);
      return;
    }
    e.rel = K.zeit;
    melde('heilt', e, K);
  }
  function geheilt(e, W, K) {
    if (!FN.g.on) e[K.was] = Math.min(K.bis, e[K.was] + K.gibt);
    if (--W.m <= 0) {
      // aufgebraucht: zurück zur ersten Waffe
      e.w[e.i] = null;
      const i = e.w.findIndex(w => w && WP[w.k]);
      if (i >= 0) wechsle(e, i);
    }
    melde('geheilt', e, K);
  }
  /* Fertig geladen: ein ganzes Magazin oder eine Patrone, dann folgt gleich die nächste */
  const geladen = e => {
    const W = e.w[e.i], K = W && WP[W.k], rest = e.rel;
    e.rel = 0;
    if (!W) return;
    if (!K) {
      geheilt(e, W, HEIL[W.k]);
      return;
    }
    W.m = K.einzeln ? Math.min(K.mag, W.m + 1) : K.mag;
    if (!K.einzeln) return;
    melde('patrone', e);
    if (W.m < K.mag) e.rel = K.rel + rest;
  };
  /* Die Waffe in der Hand, je Schritt: Abklingzeit, Nachladen, und die Streuung vom Dauerfeuer sinkt wieder */
  function griff(e, dt) {
    const W = e.w[e.i], her = e.her;
    e.cd -= dt;
    e.her += dt;
    // Im Sprint lädt man nicht nach. Erst hier, denn diese Haltung kennt auch der Server
    if (haltung(e) === 1) e.rel = 0;
    e.blu = Math.max(0, e.blu - Math.max(0, e.her - Math.max(her, PAUSE)) / STREU.zurueck);
    if (e.rel > 0) {
      if ((e.rel -= dt) <= 0) geladen(e);
    } else if (W && W.m <= 0 && e.cd <= 0) lade(e); // nach einem abgebrochenen Nachladen
  }
  /* Die Waffe an Platz i in die Hand, N ist eine neue für diesen Platz. Jede Waffe behält ihre Abklingzeit, sonst ließe
     sie sich mit zwei Wechseln umgehen */
  function wechsle(e, i, N = e.w[i]) {
    const { time } = FN.g, W = e.w[e.i];
    if (W) W.frei = time + e.cd;
    // eine andere derselben Art an ihrer Stelle übernimmt sie, sonst schösse man nach dem Aufheben zu früh
    if (W && N && i === e.i && N.k === W.k) N.frei = W.frei;
    e.w[i] = N;
    e.i = i;
    e.rel = e.blu = 0;
    e.her = 9;
    e.cd = Math.max(WECHSEL, ((N && N.frei) || 0) - time);
    melde('wechselt', e);
  }
  /* So weit kann der nächste Schuss von e gerade abweichen, als Winkel. Danach richtet sich auch das Fadenkreuz */
  function streuung(e) {
    const K = WP[e.w[e.i].k], T = STREU;
    if (K.genau && e.zielt && !e.blu) return 0;
    const geht = lerp(T.steht, T.lauf, clamp(Math.hypot(e.lx, e.ly) / GANG.lauf, 0, 1));
    return (
      K.spr *
      (1 + T.mehr * e.blu) *
      (e.zielt ? T.ziel : 1) *
      (geduckt(e) ? T.duck : 1) *
      (e.gr === false ? T.luft : geht)
    );
  }
  /* Kleinste und größte Weite, die ein Schuss mit K haben kann. Danach prüft der Server */
  const grenzen = K => [
    K.p ? K.spr * STREU.ziel * STREU.duck * STREU.steht : 0, K.spr * (1 + STREU.mehr) * STREU.luft,
  ];
  function shoot(e) {
    const { g } = FN;
    const W = e.w[e.i], K = W && WP[W.k];
    if (!W || W.m <= 0 || e.down || e.dead || voll(e) || e.cd > 0 || (e.rel > 0 && !(K && K.einzeln))) return;
    if (!K) {
      heile(e, HEIL[W.k]);
      return;
    }
    e.rel = 0; // ein Schuss unterbricht das Laden einzelner Patronen
    // eine Kugel landet irgendwo in der Streuung, das Muster der Schrotflinte füllt sie ganz aus
    const q = streuung(e) * (K.p ? 1 : Math.sqrt(Math.random())), w = rnd(0, TAU);
    if (g.on) g.raum.sende(e, q, w);
    feuer(e, q, w);
  }
  /* Steht man direkt an einem Hindernis, läge die Mündung schon dahinter. Dann beginnt die Kugel kurz davor und trifft
     es */
  function vorne(e, x, y, z) {
    const { g } = FN;
    const n = Math.ceil(Math.hypot(x - e.x, y - e.y) / 6);
    let u = e.x, v = e.y;
    for (let i = 1; i <= n; i++) {
      const a = lerp(e.x, x, i / n), b = lerp(e.y, y, i / n);
      if (g.raum.imBoden(a, b, z) || at(a, b).some(o => g.raum.haelt(o, a, b, z))) return [u, v];
      u = a;
      v = b;
    }
    return [x, y];
  }
  /* Abdrücken: q ist die Weite der Abweichung, w ihre Richtung (bei der Schrotflinte die Drehung des Musters), lag gibt
     es nur auf dem Server */
  function feuer(e, q, w, lag) {
    const { g } = FN;
    const W = e.w[e.i],
      K = WP[W.k],
      z = g.raum.muendung(e),
      [x, y] = vorne(e, ...off(e.x, e.y, e.a, e.boss ? 48 : 30), z),
      f = e.mensch ? RM[W.r] : g.lv.dmg * (e.boss ? 0.48 : e.wache ? 0.42 : RM[W.r]);
    W.m--;
    e.cd = 1 / K.rate + (e.cd > -0.06 ? e.cd : 0); // was vom letzten Bild übrig ist, zählt mit: überall dasselbe Tempo
    e.nr = e.her < PAUSE ? e.nr + 1 : 0;
    e.her = 0;
    e.blu = Math.min(1, e.blu + K.auf);
    e.grace = 0;
    salve(e, x, y, z, W.k, W.r, q, w, f, lag);
    if (W.m <= 0) lade(e);
  }
  /* Kugeln losschicken. Nach oben und unten zielt man nur in 3D, in 2D bleiben e.pt und h bei 0 */
  function salve(e, x, y, z, k, r, q, w, f, lag = 0) {
    const { g } = FN, K = WP[k];
    for (let i = 0; i < (K.p || 1); i++) {
      const [d, h] = g.raum.strahl(i, K.p, q, w), a = e.a + d, p = (e.pt || 0) + h, c = Math.cos(p) * K.v;
      g.bul.push({
        x, y, z, up: 0, vx: Math.cos(a) * c, vy: Math.sin(a) * c, vz: (Math.sin(p) * K.v) / STUFE, l: K.rng, d: K.d * f,
        o: e, c: RAR[r], f: K.p ? 1 : 0, k: k === 'koenig', lag, w: K, zug: g.raum.zug(K),
      });
    }
    melde('f', e, x, y, z, k, r, q, w);
  }
  /* Schaden einer Kugel nach ihrem Weg: erst voll, dann wird er gleichmäßig kleiner */
  const wucht = b => {
    if (!b.w) return b.d;
    const [ab, bis] = b.w.weit;
    return b.d * lerp(1, bis, clamp((1 - b.l / b.w.rng - ab) / (1 - ab), 0, 1));
  };
  const dick = (e, b, schmal) => (e.boss ? 33 : schmal ? 15 : 19) + (b.gross ? 6 : 0);
  /* Kugeln fliegen in kleinen Schritten: erst Figuren, dann Hindernisse, dann Gelände */
  function kugeln(dt) {
    const { g } = FN;
    const R = g.raum;
    for (const b of g.bul) {
      const sinkt = (b.zug || 0) * dt,
        vz = b.vz - sinkt / 2,
        v = Math.hypot(b.vx, b.vy, vz * STUFE) * dt,
        n = Math.max(2, Math.ceil(v / 12)),
        x = (b.vx * dt) / n,
        y = (b.vy * dt) / n,
        z = (vz * dt) / n;
      b.vz -= sinkt;
      for (let i = 0; i < n && !b.dead; i++) {
        b.x += x;
        b.y += y;
        b.z += z;
        if ((b.l -= v / n) <= 0) {
          b.dead = 1;
          break;
        }
        for (const e of g.men) {
          if (e === b.o || !lebt(e) || (b.o.npc && e.npc) || freund(e, b.o)) continue;
          let X = e.x - b.x, Y = e.y - b.y, Z = e.z;
          if (b.lag && Math.abs(X) < 140 && Math.abs(Y) < 140) {
            const [u, v, w] = damals(e, g.T - b.lag);
            X = u - b.x;
            Y = v - b.y;
            Z = w;
          }
          if (R.trifft(b, e, X * X + Y * Y, Z)) {
            b.dead = 1;
            if (!g.on) R.wunde(b, e, Z);
            break;
          }
        }
        if (b.dead) break;
        const o = at(b.x, b.y).find(o => R.haelt(o, b.x, b.y, b.z)) || R.erde(b, v / n);
        if (!o) continue;
        b.dead = 1;
        if (o === true) melde('erde', b);
        else {
          o.z = 0.1;
          melde('prallt', b, o);
          if (gebaut(o) && (o.hp -= wucht(b)) <= 0 && !g.on) bruch(o);
        }
      }
    }
    g.bul = g.bul.filter(b => !b.dead);
  }
  /* Wo war e zur Zeit T? So trifft man, was man auf dem eigenen Bildschirm gesehen hat. */
  const damals = (e, T) => {
    const l = e.sp;
    if (!l || !l.length) return [e.x, e.y, e.z];
    const [a] = zwischen(l, T);
    return [a[1], a[2], a[3]];
  };
  return {
    sicht2, lade, geladen, griff, wechsle, streuung, grenzen, shoot, heile, feuer, salve, wucht, dick, kugeln,
  };
})();
