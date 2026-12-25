'use strict';
/* „Meine Kraft“: Bewegung und alles, was in jedem Augenblick weitergeht.
   Läuft nur im Browser. */
MC.schritt = (() => {
  const { TAG, WY, SEE, GLUT, ENDX, ENDM, BLICK } = MC.werte;
  const { B, ID } = MC.bloecke;
  const { MOB } = MC.tiere;
  const { BIOM } = MC.landschaften;
  const { stueck, raeume, cxVon, at, oben, biom, fest, solid, fluessig } = MC.welt;
  const { sun } = MC.licht;
  const { body } = MC.koerper;
  const { gang } = MC.fluss;
  const { wachse } = MC.abbau;
  const { ortBei, critters, treffer } = MC.leben;
  const { merkt } = MC.zaehlen;
  const { kennt, tier, block, brandung, takt, unter } = MC.klang;
  const { HERZEN, LUFT, HOCH, frei, GOAL, ERSTE } = MC.ziele;
  const { tat, tue, TATEN, fortschritt } = MC.fortschritte;
  const { store } = MC.speicher;
  const { ouch, laut, zv } = MC.figur;
  const { durchPortal } = MC.benutzen;
  const { cell, mine, place } = MC.graben;
  const { platsch, knall, strike, besiegt, platzt } = MC.kampf;

  /* Für Erfolge und Bestenliste: was seit der letzten Meldung passiert ist. Online zählt der Server selbst mit. */
  const zneu = () => ({
    ...MC.zaehlen.zneu(), zeit: 0, ziele: 0, fertig: 0, kreativ: frei() ? 1 : 0, online: MC.g.on ? 1 : 0,
  });
  function melde() {
    const z = MC.zs;
    if (
      !z ||
      !(z.abgebaut || z.gebaut || z.besiegt || z.tiere || z.ziele || z.fertig || z.tiefe || z.weg > 20 || z.werk)
    )
      return;
    MC.zs = zneu();
    if (window.Konto) {
      Konto.lauf('mc', { ...z, zeit: Math.round(z.zeit), weg: Math.round(z.weg) });
      if (!MC.zs.online) Konto.start('mc');
    }
  }

  /* ---------- Ein Schritt ---------- */
  const left = () => ST.keys.has('KeyA') || ST.keys.has('ArrowLeft') || MC.keyb.l,
    right = () => ST.keys.has('KeyD') || ST.keys.has('ArrowRight') || MC.keyb.r,
    up = () => ST.keys.has('KeyW') || ST.keys.has('ArrowUp') || ST.keys.has('Space') || MC.keyb.u,
    renn = () => ST.keys.has('ShiftLeft') || ST.keys.has('ShiftRight'),
    down_ = () => ST.keys.has('KeyS') || ST.keys.has('ArrowDown') || MC.keyb.d;
  /* Die Figur schaut dahin, wohin man zeigt, der Kopf hebt und senkt sich mit. Wer 3 Sekunden lang nur Tasten drückt,
     schaut wieder in Laufrichtung, sonst griffen Q, F und R daneben */
  function blick(dt, X) {
    const { g, T, ptr } = MC;
    const p = g.p;
    let k = 0;
    if (ptr && (MC.act_ || MC.t - g.zt < 3)) {
      const dx = (ptr.x - MC.w / 2) / T + g.cx - p.x, dy = (ptr.y - MC.h / 2) / T + g.cy - p.y + 1.5;
      // nah an der Mitte bleibt sie, wie sie steht, statt hin und her zu springen
      if (Math.abs(dx) > 0.3) p.f = dx > 0 ? 1 : -1;
      k = clamp(Math.atan2(-dy, Math.abs(dx)), -BLICK.MAX, BLICK.MAX);
    } else if (X) p.f = X;
    p.k = lerp(p.k || 0, k, Math.min(1, dt * 16));
  }
  /* Unter Wasser reicht die Luft eine Viertelminute */
  function atme(dt, unten, rs) {
    const { p } = MC.g;
    if (unten) {
      p.luft = (p.luft === undefined ? LUFT : p.luft) - dt / (1 + (rs.atmung || 0));
      if (p.luft <= 0) {
        p.luft = 0;
        ouch(0, 1, 'luft');
      }
    } else p.luft = Math.min(LUFT, (p.luft === undefined ? LUFT : p.luft) + dt * 5);
    MC.anzeige.luftleiste();
  }
  /* Fallen tut ab sechs Blöcken weh. u: worauf man landet */
  function lande(u, fly) {
    const { g } = MC, { p } = g;
    const f = p.y - g.hoch;
    if (B[u] && B[u].feder && f > 1 && !down_()) {
      p.vy = -Math.min(15, Math.sqrt(f * 48));
      laut('feder');
    } else if (f > 5.4 && !fly && u !== ID.heu && !g.wk) ouch(0, (f - 5) * 0.5, 'fall');
    else if (f > 1.5 && u) block(u, 'tritt', p.x, p.y);
    if (f >= 30 && p.hp > 0) tue('sturz');
    g.wk = 0;
  }
  /* Lava, heiße Blöcke und Kakteen */
  function brenne(nass, tief, mitte, u) {
    const { p } = MC.g;
    if (nass === ID.lava || tief === ID.lava) ouch(0, 2, 'feuer');
    else if ((B[mitte] && B[mitte].heiss) || (u === ID.magma && p.gr)) ouch(0, 0.5, 'feuer');
    for (const s of [-1, 1])
      for (const y of [0.4, 1.4]) if (at(Math.floor(p.x + s * 0.36), Math.floor(p.y - y)) === ID.kaktus) ouch(-s, 0.5);
  }
  function heile(dt) {
    const { p } = MC.g;
    if ((p.reg += dt) > 8) {
      p.reg = 0;
      if (p.hp < HERZEN) {
        p.hp = Math.min(HERZEN, p.hp + 1);
        MC.anzeige.hearts();
      }
    }
  }
  function laufe(dt) {
    const { g, zs } = MC;
    const p = g.p,
      X = (right() ? 1 : 0) - (left() ? 1 : 0),
      fly = frei(),
      px = Math.floor(p.x),
      mitte = at(px, Math.floor(p.y - 0.5)),
      nass = fluessig(px, Math.floor(p.y - 0.5)),
      tief = fluessig(px, Math.floor(p.y - 1.3)),
      leiter = mitte === ID.leiter || mitte === ID.kette,
      netz = mitte === ID.netz,
      kopf = fluessig(px, Math.floor(p.y - 1.6)) === ID.wasser,
      zug = nass && !fly ? MC.fluss.zug(px, Math.floor(p.y - 0.5)) : 0,
      rs = zv('ruest');
    if (!!nass !== !!p.nass) {
      p.nass = !!nass;
      if (Math.abs(p.vy) > 2)
        laut(nass === ID.lava ? 'blubb' : 'platsch', p.x, p.y, clamp(Math.abs(p.vy) / 12, 0.3, 1));
      if (nass && nass !== ID.lava && p.vy > 5) platsch(px, Math.floor(p.y - 0.6), '#bfe0ff', 12);
    }
    unter(kopf);
    atme(dt, kopf && !fly, rs);
    // wer länger läuft, wird schneller
    p.kb = (p.kb || 0) - dt;
    p.inv -= dt;
    p.arm = Math.max(0, (p.arm || 0) - dt);
    // eine Stufe hinauf bremst nicht, erst wer länger vor einer Wand steht
    p.steht = p.wall && X ? (p.steht || 0) + dt : 0;
    p.lauf = X && X === p.lx && p.steht < 0.25 ? (p.lauf || 0) + dt : 0;
    p.lx = X;
    const v =
      (fly ? 9 : 4.7 + (renn() ? 1.6 : MC.einstellungen.wahl('renn') ? clamp(p.lauf - 0.8, 0, 1.6) : 0) * 1.3) *
      (netz ? 0.25 : nass && !fly ? (nass === ID.lava ? 0.38 : Math.min(1, 0.62 + 0.13 * (rs.wasserlauf || 0))) : 1);
    if (p.kb <= 0) p.vx = lerp(p.vx, X * v + zug * (nass === ID.lava ? 0.7 : 1.7), Math.min(1, dt * (nass ? 7 : 14)));
    blick(dt, X);
    // rückwärts laufen auch die Beine rückwärts
    if (X && p.steht < 0.25) p.walk += dt * (8 + v * 0.7) * X * p.f;
    else p.walk = lerp(p.walk, Math.round(p.walk / Math.PI) * Math.PI, Math.min(1, dt * 12));
    if (fly) p.vy = lerp(p.vy, ((down_() ? 1 : 0) - (up() ? 1 : 0)) * 8, Math.min(1, dt * 12));
    else if (p.hebt > 0) {
      p.hebt -= dt;
      p.vy = lerp(p.vy, -2.2, Math.min(1, dt * 6));
      g.hoch = p.y;
    } else if (leiter || netz) p.vy = up() ? (netz ? -1.4 : -4.2) : down_() ? 4.2 : netz ? 0.8 : 0;
    else if (nass) {
      p.vy = lerp(
        p.vy,
        nass === ID.lava ? (up() ? -2 : 1) : up() ? -4 : down_() ? 4.5 : zug ? 2.2 : 1.5,
        Math.min(1, dt * 6)
      );
      if (up() && !tief) p.vy = -8.2;
    } else {
      p.vy = Math.min(20, p.vy + 27 * dt);
      p.co = p.gr ? 0.1 : (p.co || 0) - dt;
      if (up() && p.co > 0) {
        p.vy = -9.4;
        p.co = 0;
        laut('sprung');
      }
    }
    const x0 = p.x;
    body(p, dt, 0.3, 1.75, 0, down_());
    const weit = Math.abs(p.x - x0);
    if (zs && !fly && weit < 2) zs.weg += weit;
    if (fly && p.y > WY + 6) p.y = WY + 6;
    // höher geht es nicht: Der Server trennt ab -40, und beim Laden zählt so ein Platz nicht mehr
    if (p.y < HOCH) {
      p.y = HOCH;
      p.vy = Math.max(0, p.vy);
    }
    if ((p.gr || leiter) && (p.tr = (p.tr || 0) + (leiter ? Math.abs(p.vy) * dt : weit)) > 1.7) {
      p.tr = 0;
      block(leiter ? mitte : at(px, Math.floor(p.y + 0.1)) || at(px, Math.floor(p.y - 0.1)), 'tritt', p.x, p.y);
    } else if (nass && (p.tr = (p.tr || 0) + weit) > 2) {
      p.tr = 0;
      laut('schwimm');
    }
    /* Stufen von einem Block nimmt man von allein */
    if (p.wall && X && p.gr && !fly && MC.einstellungen.wahl('sprung')) {
      const a = Math.floor(p.x + X * 0.8), y = Math.floor(p.y - 0.5);
      if (fest(a, y) && !fest(a, y - 1) && !fest(a, y - 2) && !fest(px, y - 2)) p.vy = -8.6;
    }
    const u = at(Math.floor(p.x), Math.floor(p.y + 0.1));
    if (p.gr) lande(u, fly);
    if (p.y > WY + 14 && !fly) {
      p.inv = 0;
      ouch(0, 99, 'luft');
    }
    if (nass && p.y - g.hoch >= 30) tue('sturz');
    if (p.gr || nass || leiter || netz || fly || p.y < g.hoch) g.hoch = p.y;
    durchPortal();
    if (!fly) {
      brenne(nass, tief, mitte, u);
      heile(dt);
    }
    return X;
  }
  /* Was die Hand tut: mit F vor sich, sonst da, wohin man zeigt */
  function hand(dt) {
    const { g } = MC, { p } = g;
    if (ST.keys.has('KeyF')) {
      const fx = Math.floor(p.x + p.f * 0.8),
        c = down_()
          ? { x: Math.floor(p.x), y: Math.floor(p.y + 0.1) }
          : solid(fx, Math.floor(p.y - 1.4))
            ? { x: fx, y: Math.floor(p.y - 1.4) }
            : { x: fx, y: Math.floor(p.y - 0.4) };
      if ((g.kf = (g.kf || 0) - dt) <= 0 && strike(c)) g.kf = 0.35;
      else mine(c, dt);
    } else if (MC.ptr && MC.act_) {
      const c = cell();
      if ((MC.act_ === 'hit' || MC.act_ === 'mine') && (g.kf = (g.kf || 0) - dt) <= 0 && strike(c)) g.kf = 0.35;
      else if (MC.act_ === 'hit') {
        if (g.kf <= 0) MC.act_ = 'mine';
      } else if (MC.act_ === 'mine') mine(c, dt);
      else place(c);
    } else g.br = null;
  }
  /* Wer ein Monster oder Geschoss berührt, nimmt Schaden */
  function begegne(e, dt) {
    const { g } = MC, { p } = g;
    const M = MOB[e.typ];
    e.walk = (e.walk || 0) + Math.min(9, Math.abs(e.vx || 0)) * dt * 2.8;
    if (
      M.dmg &&
      (M.feind === 1 || M.gesch || e.b || e.zorn > 0) &&
      !e.weg &&
      !(e.typ === 'pfeil' && e.von && e.alter < 0.1) &&
      Math.abs(e.x - p.x) < M.w + 0.3 &&
      e.y > p.y - 1.75 &&
      e.y - M.h < p.y
    ) {
      if (ouch(Math.sign(p.x - e.x) || 1, M.dmg, e.typ === 'feuerball' || e.typ === 'drachenfeuer' ? 'feuer' : '')) {
        if (e.typ === 'schwebe') {
          p.hebt = 3;
          tue('schwebe');
        }
        if (e.typ === 'wind') p.vy = -12;
        const d = zv('ruest').dornen;
        if (d && !M.gesch && Math.random() < d * 0.2 && !g.on) {
          laut('dornen');
          if (treffer(e, p, 0, {})) {
            platzt(e);
            besiegt(e.typ);
          }
        }
      }
      if (M.gesch) e.weg = 1;
    }
    rufe(e, M, dt);
  }
  /* Jedes Tier meldet sich ab und zu mit seiner eigenen Stimme, Geschosse beim Abschuss */
  function rufe(e, M, dt) {
    if (M.gesch) {
      if (!e.laut) {
        e.laut = 1;
        tier(e.typ, 'ruf', e.x, e.y);
      }
    } else if (!M.ding && (e.ru = (e.ru === undefined ? (kennt(e.typ), rnd(0.5, 9)) : e.ru) - dt) <= 0) {
      e.ru = e.typ === 'drache' ? rnd(4, 9) : e.b ? rnd(3, 8) : rnd(7, 20);
      tier(e.typ, 'ruf', e.x, e.y);
    }
  }
  /* Teilchen und aufsteigende Zahlen */
  function verwehe(dt) {
    const { g } = MC;
    if (!MC.einstellungen.wahl('teile')) g.fx = [];
    for (const f of g.fx) {
      f.l -= dt;
      f.vy += 18 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
    }
    g.fx = g.fx.filter(f => f.l > 0);
    for (const x of g.tx) {
      x.l -= dt;
      x.y -= dt;
    }
    g.tx = g.tx.filter(x => x.l > 0);
  }
  function update(dt) {
    const { g } = MC;
    MC.t += dt;
    g.time += dt;
    g.day = (g.day + dt / TAG) % 1;
    const p = g.p, mitte = cxVon(p.x);
    if (g.on) {
      MC.online.fremde(dt);
      if ((g.weg = (g.weg || 0) - dt) <= 0) {
        g.weg = 2;
        MC.online.vergiss(mitte);
      }
      if (!stueck(mitte)) {
        cam(1);
        return;
      }
    } else {
      raeume(24);
      wachse(dt, [p]);
      gang(dt, [p]);
    }
    laufe(dt);
    hand(dt);
    if (!g.on) critters(dt, [p]);
    for (const e of g.crit) begegne(e, dt);
    for (const b of g.tnt) if ((b.t -= dt) <= 0) knall(b.x + 0.5, b.y + 0.5, 3, true);
    g.tnt = g.tnt.filter(b => b.t > 0);
    verwehe(dt);
    takt(dt, g.lage);
    cam(MC.einstellungen.wahl('kamera') ? Math.min(1, dt * 8) : 1);
    if ((g.lt = (g.lt || 0) - dt) <= 0) {
      g.lt = 0.4;
      umschau();
    }
    if (MC.zs) {
      MC.zs.zeit += dt;
      if (MC.zs.zeit >= 180) melde();
    }
    if ((g.sv = (g.sv || 0) + dt) > 8) {
      g.sv = 0;
      g.dirty && store();
    }
  }
  /* Zweimal in der Sekunde reicht: Ziele, Tiefe, Landschaft, Koordinaten */
  function umschau() {
    const { g } = MC;
    const p = g.p, x = Math.floor(p.x), b = biom(x, p.y), tief = Math.max(0, Math.round(p.y - oben(x)));
    put('mcDep', tief);
    put('mcBio', BIOM[b].n);
    // wie im Original: Y wächst nach oben, der Meeresspiegel liegt bei 62, das Ende hat eigene Koordinaten
    const ende = p.x > ENDM;
    put('mcX', ende ? x - ENDX : x);
    put('mcY', SEE + 62 - Math.floor(p.y - 0.5));
    if (MC.zs) {
      MC.zs.tiefe = Math.max(MC.zs.tiefe, tief);
      merkt(MC.zs, 'bio', b);
    }
    if (!MC.zaehlen.kennt(g, 'bio', b)) {
      const neu = g.bio || g.bio2;
      merkt(g, 'bio', b);
      g.dirty = true;
      if (neu) MC.anzeige.toast('Entdeckt: ' + BIOM[b].n);
    }
    const ort = ortBei(x, Math.floor(p.y - 0.5));
    if (ort && !tat('o_' + ort) && TATEN.has('o_' + ort)) tue('o_' + ort);
    if (!ende && p.y > GLUT + 3 && !tat('unten')) tue('unten');
    for (const e of g.crit)
      if (!MOB[e.typ].feind && !tat('s_' + e.typ) && TATEN.has('s_' + e.typ) && dist(e, p) < 5) tue('s_' + e.typ);
    /* Was in der Nähe gluckert und knistert */
    let bach = 0,
      lava = 0,
      feuer = 0;
    for (let i = -9; i <= 9; i++)
      for (let j = -6; j <= 5; j++) {
        const n = at(x + i, Math.floor(p.y) + j), q = B[n];
        if (!q) continue;
        const v = 1 - Math.hypot(i, j) / 12;
        if (q.fq === ID.lava || n === ID.lava) lava = Math.max(lava, v);
        else if (q.fl && q.pg) bach = Math.max(bach, v);
        else if (n === ID.feuer || n === ID.seelenfeuer) feuer = Math.max(feuer, v);
      }
    if (feuer > 0.2 && Math.random() < 0.6) laut('flamme');
    g.lage = {
      b,
      ort,
      ende,
      bach,
      lava,
      meer: ende ? 0 : brandung(x, p.y),
      glut: !ende && p.y > GLUT,
      tief,
      nacht: sun() < 0.35,
      kampf: g.crit.some(e => MOB[e.typ].boss),
      kreativ: frei(),
    };
    fortschritt();
    if (frei()) {
      put('mcGoal', 'Kreativmodus: Du hast alle Blöcke und kannst fliegen.');
      return;
    }
    if (g.goal < GOAL.length && GOAL[g.goal][1]()) {
      g.goal++;
      g.dirty = true;
      if (MC.zs) MC.zs.ziele++;
      laut('ziel');
      MC.anzeige.toast(g.goal < GOAL.length ? 'Ziel erreicht' : 'Alle Ziele geschafft!');
      if (g.goal === ERSTE && !g.on) {
        const r = (S.rec.mc = S.rec.mc && S.rec.mc.time ? S.rec.mc : { time: 1e9 });
        r.time = Math.min(r.time, Math.round(g.time));
        save();
        store();
        if (MC.zs) {
          MC.zs.fertig = Math.round(g.time);
          melde();
        }
        MC.anzeige.win();
        return;
      }
    }
    put('mcGoal', g.goal < GOAL.length ? GOAL[g.goal][0] : 'Geschafft! Bau, was du willst.');
  }
  const cam = k => {
    const { g, h } = MC;
    const p = g.p;
    if (k < 1 && !p.gr && !frei() && Math.abs(p.y - 1.2 - g.cy) < 2.5) k *= 0.4; // kleine Sprünge wackeln nicht mit
    const Y = Math.min(WY - h / 2 / MC.T, g.p.y - 1.2 - (h < 480 ? 0.6 : 0));
    g.cx = g.cx === undefined ? g.p.x : lerp(g.cx, g.p.x, k);
    g.cy = g.cy === undefined ? Y : lerp(g.cy, Y, k);
  };
  return { zneu, melde, update, umschau, cam };
})();
