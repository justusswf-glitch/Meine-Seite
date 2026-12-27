'use strict';
/* „Letzte Insel“: Ablauf im Browser. Start und Ende, Kamera und Zielen in 2D, Knöpfe und Eingabe. Trägt das Spiel
   als GAMES.fn ein. Der gemeinsame Teil eines Schritts steht in schritt.js, für 3D legt sich 3d/start.js davor. */
FN.spiel = (() => {
  const { LV, modus, mitBau, COL, WP, BAU, ALLE, TEAM, GANG, WECHSEL } = FN.werte;
  const { person, team, freund, fuehrer, auge } = FN.leute;
  const { gleiten, landen, takt, walk, gang, turn, weich, nach } = FN.bewegung;
  const { tausch } = FN.beute;
  const { lade, shoot, wechsle } = FN.schuss;
  const { island } = FN.insel;
  const { flach, runde, aufstellen } = FN.runde;
  const { hush, sfx, leer, A, ambient } = FN.klang;
  const { resize } = FN.bilder;
  const { gross } = FN.karte;
  const { say, bar, hilfe, angebot, zuschauen, ortschaft, hud } = FN.anzeige;
  const { funken } = FN.effekte;
  const { draw } = FN.bild;
  const { beitritt, los } = FN.online;
  const { takt: rueck, lage } = FN.rueckstoss;
  const {
    beginn, richtung, fliegen, springen, gelandet, eilig, retten, helfen, bewegt, nehmen, baue, begleiten, ausklang,
    drumherum,
  } = FN.schritt;

  // rechter Daumen beim Zielen, Feuertaste gehalten, Feuertaste eben gedrückt
  let aimT = null,
    fire = false,
    klick = false;
  function finish(place) {
    const { g } = FN;
    g.mode = 'end';
    g.end = place === 1 ? 2.4 : 1.6;
    g.place = place;
    if (!g.on) {
      g.zone = [];
      g.boss.q.on = false;
    }
    gross(false);
    hush();
    wertung(place);
    $('hud').classList.remove('seh');
    put('fnSeh', '');
    if (place === 1) {
      sfx.win();
      for (let i = 0; i < 120; i++)
        g.fx.push({
          k: 'conf', x: g.p.x + rnd(-260, 260), y: g.p.y - rnd(150, 420), vx: rnd(-30, 30), vy: rnd(90, 230),
          l: rnd(1.2, 2.6), m: 2.6, c: pick(['#ffe500', '#28d7ff', '#ff4d8d', '#fff']), a: rnd(0, 6),
        });
    } else sfx.lose();
  }
  /* Ergebnis festhalten, einmal je Runde. Mit Profil zählt es auch für Bestenliste und Erfolge. */
  function wertung(place) {
    const { g } = FN;
    if (g.done) return;
    g.done = 1;
    const p = g.p,
      bk = g.boss.dead && g.boss.last === p,
      r = (S.rec.fn = S.rec.fn && S.rec.fn.best ? S.rec.fn : { best: 99, wins: 0, kills: 0, runs: 0, boss: 0 });
    r.neu = place < r.best;
    r.best = Math.min(r.best, place);
    r.runs++;
    r.kills += p.k || 0;
    if (place === 1) r.wins++;
    if (bk) r.boss = (r.boss || 0) + 1;
    save();
    if (window.Konto)
      Konto.lauf('fn', {
        m: g.tg, platz: place, von: g.teams.length, k: p.k || 0, dmg: Math.round(p.dmg || 0), boss: bk ? 1 : 0,
        truhen: p.truhen || 0, hilfen: p.hilfen || 0, zeit: Math.round(g.time), lv: LV.indexOf(g.lv), on: g.on ? 1 : 0,
      });
  }
  /* d: Angaben des Servers für eine Runde online, spiel: fn oder f3. false: Der Beitritt ging nicht */
  function start(d, spiel) {
    if (d) {
      if (!beitritt(d, spiel)) return false;
    } else {
      runde(island(), LV[S.lvl.fn], mitBau());
      const { g } = FN;
      g.tg = modus();
      g.p = person('Du', COL[0], { mensch: true });
      g.all = [g.p];
      team([g.p]);
      aufstellen([S.fnF !== false]);
      if (window.Konto) Konto.start('fn');
    }
    FN.mini = FN.big = FN.luft = null;
    FN.stick = aimT = null;
    fire = klick = false;
    FN.mouse.on = false;
    leer();
    A.t = 0;
    A.b = 2;
    $('hud').classList.remove('karte', 'seh');
    put('fnSeh', '');
    say(ST.touch ? 'Tipp auf „Abspringen“' : 'Leertaste: abspringen', 4000);
    $('fnGo').hidden = false;
    bar();
  }

  const auto = () => {
    const { g } = FN;
    const W = g.p.w[g.p.i], K = W && WP[W.k];
    let b = null, bd = K ? Math.min(K.rng, (Math.max(FN.w, FN.h) / FN.sc) * 0.62) : 0;
    for (const e of g.men)
      if (e !== g.p && !e.dead && !e.wait && !(e.air > 0) && !freund(e, g.p)) {
        const d = dist(e, g.p) * (e.down ? 1.5 : 1);
        if (d < bd && g.raum.sicht(g.p, e)) {
          b = e;
          bd = d;
        }
      }
    return b;
  };
  function swap() {
    const { g } = FN;
    if (!g || !g.offer) return;
    const p = g.p, o = g.offer;
    sfx.take(o.w.r);
    if (g.on) {
      Netz.sag(['e']);
      p.cd = Math.max(p.cd, WECHSEL); // die alte Waffe liegt gleich am Boden, ein Schuss damit zählte nicht mehr
    } else {
      tausch(p, o);
      bar();
    }
  }
  function waffe(i) {
    const { g } = FN;
    if (g.p.i === i) return;
    if (g.on) Netz.sag(['i', i]);
    wechsle(g.p, i);
  }
  flach.ab = (p, x, y) => {
    p.x = x;
    p.y = y;
    p.air = 4.2;
    p.ab = FN.g.on ? Netz.zeit() : 0;
    say('Steuer deinen Landeplatz an', 2000);
  };
  /* Eine Runde mit eigenem Spieler: so läuft sie im Browser */
  function update(dt) {
    const { g, w, h, sc, fitS, mouse } = FN, p = g.p;
    let m = richtung(FN.stick);
    beginn(dt);
    if (g.mode === 'fly') {
      if (g.plane) g.cam = { x: 0, y: 0, s: fitS };
      fliegen();
    } else if (g.mode === 'fall') {
      p.air = g.on ? p.ab + 4.2 - Netz.zeit() : p.air - dt;
      gleiten(p, m, GANG.schirm, dt);
      if (m.x || m.y) p.a = turn(p.a, Math.atan2(m.y, m.x), dt * 5);
      const u = clamp(1 - p.air / 4.2, 0, 1);
      g.cam.s = lerp(fitS, sc, u * u);
      g.cam.x = lerp(0, p.x, Math.min(1, u * 2.2));
      g.cam.y = lerp(0, p.y, Math.min(1, u * 2.2));
      if (p.air <= 0) {
        landen(p);
        gelandet();
      }
    } else if (g.mode === 'run') {
      takt(p, dt);
      const hilf = helfen(p);
      if (hilf) m = { x: 0, y: 0 };
      const feuert = (fire || klick || !!aimT || ST.keys.has('Space')) && !!p.w[p.i] && !hilf,
        eil = eilig(m) && !feuert && !p.zielt && !p.matt && !p.down;
      const ox = p.x, oy = p.y, b = walk(p, ...gang(p, m.x, m.y, eil, p.zielt, dt), dt);
      if (!bewegt(p, b, ox, oy, dt)) return;
      const a = (ST.touch || !mouse.on) && !(aimT && aimT.man != null) ? auto() : null;
      // Der Schusswinkel wandert neben die Maus oder den Daumen. Die Zielhilfe zieht ihn von selbst zurück
      const seit = rueck(p, dt)[1], winkel = (lage(p).winkel += seit);
      if (eil && p.mv && p.hal !== 3) p.a = turn(p.a, Math.atan2(m.y, m.x), dt * 14);
      else if (aimT && aimT.man != null) p.a = aimT.man + winkel;
      else if (a) p.a = turn(p.a + seit, Math.atan2(a.y - p.y, a.x - p.x), dt * 14);
      else if (mouse.on && !ST.touch)
        p.a =
          Math.atan2((mouse.y - h / 2) / g.cam.s + g.cam.y - p.y, (mouse.x - w / 2) / g.cam.s + g.cam.x - p.x) + winkel;
      else if (p.mv) p.a = turn(p.a, Math.atan2(m.y, m.x), dt * 10);
      if (feuert) shoot(p);
      klick = false;
      baue(p, dt);
      nehmen(p, dt);
      // wer zielt, sieht weiter, mit Zielfernrohr noch weiter
      const maus = mouse.on && !ST.touch,
        W = p.w[p.i],
        F = p.zielt ? (W && WP[W.k] && WP[W.k].fov ? 0.55 : 0.36) : 0.16;
      kamera(
        p.x + (maus ? ((mouse.x - w / 2) * F) / sc : Math.cos(p.a) * F * 160),
        p.y + (maus ? ((mouse.y - h / 2) * F) / sc : Math.sin(p.a) * F * 160),
        dt
      );
    } else if (g.mode === 'seh') {
      begleiten();
      const e = auge();
      kamera(e.x, e.y, dt * 0.6);
    } else if (ausklang(dt)) return;
    drumherum(dt);
    funken(dt);
    for (const e of g.men) weich(e, dt);
    ambient(dt);
    ortschaft(dt);
    hud();
  }
  const ducken = () => {
    const { g } = FN;
    const p = g.p;
    if (g.mode === 'run' && !p.down) p.duck = !p.duck;
  };
  /* Raus, aber das Team lebt noch: zuschauen, bis es entschieden ist */
  function zusehen() {
    const { g } = FN;
    g.mode = 'seh';
    g.auge = fuehrer(g.teams[g.p.tm]) || g.p;
    fire = klick = false;
    angebot(null);
    hilfe(null, false);
    zuschauen();
    say('Du bist raus. Dein Team kämpft weiter.', 2600);
  }
  function weiter() {
    const { g } = FN;
    if (g.on) {
      Netz.sag(['auge']);
      return;
    }
    const l = g.teams[g.p.tm].ms.filter(m => !m.dead && m !== g.p);
    if (l.length) {
      g.auge = l[(l.indexOf(g.auge) + 1) % l.length];
      zuschauen();
    }
  }
  const kamera = (x, y, dt) => {
    const { g } = FN;
    const f = nach(9, dt);
    g.cam.s = FN.sc;
    g.cam.x = lerp(g.cam.x, x, f);
    g.cam.y = lerp(g.cam.y, y, f);
  };

  /* Knöpfe auf dem Handy, in 2D und 3D: jeder schaltet um */
  const KNOPF = [
    ['eil', 'fnKe', 'Sprinten', '<path d="M4 5l7 7-7 7M12 5l7 7-7 7"/>'],
    ['duck', 'fnKd', 'Ducken', '<path d="M5 8l7 7 7-7M5 20h14"/>'],
    ['ziel', 'fnKz', 'Zielen', '<circle cx="12" cy="12" r="6"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>'],
  ]
    .map(
      ([a, id, n, p]) =>
        `<button id="${id}" class="f3k fnk" data-hud="${a}" aria-label="${n}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg></button>`
    )
    .join('');
  /* Bauknöpfe: halten baut beim Laufen weiter */
  const BILD = { wall: 'M3 4h18v16H3zM3 9h18M3 15h18M9 4v5M15 9v6M9 15v5', rampe: 'M3 20h18V4zM9 20v-5M15 20v-11', boden: 'M2 15l7-6h13l-7 6zM2 15v3h13v-3M22 9v3l-7 6' },
    BAUKNOPF = () =>
      Object.entries(BAU)
        .map(
          ([t, { n, taste }]) =>
            `<button data-hold="${t}" aria-label="${n} bauen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${BILD[t]}"/></svg>${ST.touch ? '' : `<kbd>${taste}</kbd>`}</button>`
        )
        .join('');
  /* Welche Maustasten sind unten? Kommt die zweite dazu, meldet der Browser nur eine Bewegung */
  const tasten = e => {
    const f = !!(e.buttons & 1);
    if (f && !fire) klick = true;
    fire = f;
    FN.g.p.zielt = !!(e.buttons & 2);
  };
  GAMES.fn = {
    resize,
    draw,
    update,
    online: () => !!(FN.g && FN.g.on),
    toene: {
      ok() {
        Snd.tone(520, 780, 0.09, 'square', 0.04);
        Snd.tone(780, 1040, 0.12, 'square', 0.04, 0.08);
      },
      klick: (f = 360, f2 = 540, d = 0.07, v = 0.035) => Snd.tone(f, f2, d, 'square', v),
    },
    // wer beim Zuschauen geht, bekommt den Platz, den sein Team gerade sicher hat
    leave() {
      const { g } = FN;
      hush();
      fire = false;
      FN.stick = aimT = null;
      if (g) g.p.zielt = g.eil = false;
      if (g && !g.on && g.mode === 'seh' && !g.done) wertung(g.teams.filter(t => !t.aus).length);
    },
    idleInit() {
      FN.g = null;
      hush();
    },
    idle(dt) {
      FN.t += dt;
      if (FN.g) funken(dt);
    },
    menu() {
      const r = S.rec.fn, M = modus(), F = S.fnF !== false, B = mitBau();
      return `<div class="box title"><h2>Letzte Insel</h2><p>${ALLE} springen ab, ein Team bleibt übrig. Spiel allein, im Duo, Trio oder Squad. Fünf Landschaften mit Bergen, Flüssen und Seen, Truhen, Holz und ein Sturm. In der Königsburg wartet RxttenKoenig. Wer ihn besiegt, bekommt die beste Beute der Insel.</p>${seg(
        'Schwierigkeit',
        LV.map(l => l.n),
        S.lvl.fn
      )}<div class="seg" role="group" aria-label="Bauen">${['Mit Bauen', 'Ohne Bauen'].map((n, i) => `<button data-act="fnb" data-b="${i}" aria-pressed="${B === !i}">${n}</button>`).join('')}</div>${B ? '' : '<p class="keys"><span>Dafür haben alle 50 Zusatzschild, er lädt sich von selbst wieder auf</span></p>'}<div class="seg" role="group" aria-label="Teamgröße">${TEAM.map((n, i) => `<button data-act="fnm" data-m="${i + 1}" aria-pressed="${i + 1 === M}">${n}</button>`).join('')}</div>${M > 1 ? `<button class="tog" data-act="fnf" aria-pressed="${F}">Team mit Computern auffüllen <b>${F ? 'Ja' : 'Nein'}</b></button><p class="keys"><span>Gegnerteams sind immer voll besetzt</span></p>` : ''}<button class="btn big" data-act="start">Spielen</button>${Netz.knopf('fn')}${r && r.best ? `<p class="rec">Bester Platz: ${r.best}, Siege: ${r.wins}${r.boss ? `, RxttenKoenig besiegt: ${r.boss}` : ''}</p>` : ''}${ST.touch ? '<p class="keys"><span>Links laufen, rechts halten zum Feuern, dazu Knöpfe für Sprint, Ducken, Zielen und Bauen</span></p>' : hint([['WASD', 'laufen'], ['Umschalt', 'sprinten'], ['C', 'ducken, im Sprint rutschen'], ['Maus', 'umsehen und feuern'], ['Rechte Taste', 'genau zielen'], ...(B ? [['Q X V', 'Wand, Rampe, Boden']] : []), ['E', 'nehmen, aufhelfen'], ['M', 'Karte'], ['1–5', 'Waffen und Heilung']])}</div>`;
    },
    hud: () =>
      `<div class="tl"><div id="fnTeam" class="team"></div><div id="fnFeed" aria-live="polite"></div></div><div class="tr"><button class="kbtn" data-hud="map" aria-label="Große Karte"><canvas id="fnMap"></canvas>${ST.touch ? '' : '<kbd>M</kbd>'}</button><div class="cnt"><span><svg viewBox="0 0 24 24"><path d="M12 12a5 5 0 1 0-.01 0zM3 22c0-5 4-8 9-8s9 3 9 8z"/></svg><b id="fnN">30</b></span><span><svg viewBox="0 0 24 24"><path d="M12 1v6M12 17v6M1 12h6M17 12h6M12 5a7 7 0 1 0 .01 0z" fill="none" stroke="currentColor" stroke-width="3"/></svg><b id="fnK">0</b></span></div><div id="fnT"></div><div id="fnLoc"></div></div><div id="fnBoss" hidden><b>RxttenKoenig</b><div><i></i><u></u></div></div><div id="fnMsg" class="msg" aria-live="polite"></div><button id="fnSwap" class="swap" data-hud="swap" hidden></button><button id="fnSeh" class="swap" data-hud="seh" hidden></button><button id="fnHilf" class="swap hilf" data-hold="hilf" hidden>Aufhelfen${ST.touch ? ' (halten)' : ' [E halten]'}</button><button id="fnGo" class="btn big go" data-hud="jump">Abspringen</button><div class="bl bars"><div id="fnAd" class="ad weg" aria-hidden="true"><i></i></div><div id="fnSh" class="sh"><i></i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l9 5v8l-9 7-9-7V7z"/></svg><b id="fnShN">0</b></div><div id="fnHp" class="hp"><i></i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/></svg><b id="fnHpN">100</b></div></div><div class="br"><div id="fnB" class="bau"><span class="holz"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h20v5H2zM2 12h9v5H2zM13 12h9v5h-9zM2 19h20v3H2z"/></svg><b id="fnW">20</b></span>${BAUKNOPF()}</div><div id="fnBar"></div></div>${ST.touch ? KNOPF : ''}`,
    start,
    act(a, el) {
      if (a === 'start') play();
      if (a === 'fnm' || a === 'fnf' || a === 'fnb') {
        if (a === 'fnm') S.fnM = +el.dataset.m;
        else if (a === 'fnb') S.fnB = el.dataset.b === '0';
        else S.fnF = S.fnF === false;
        save();
        Snd.tone(440, 520, 0.05, 'square', 0.03);
        menu(ST.g.menu());
        const b = $('menu').querySelector(a === 'fnm' ? `[data-m="${S.fnM}"]` : a === 'fnb' ? `[data-b="${el.dataset.b}"]` : '[data-act=fnf]');
        if (b) b.focus({ preventScroll: true });
      }
      if (a === 'online' || a === 'nz-los') Netz.act('fn', a, el, () => los());
      if (a === 'nz-bereit') Netz.sag(['bereit', +el.dataset.an, S.lvl.fn]);
      if (a === 'nz-team') Netz.sag(['team', +el.dataset.t]);
      if (a === 'nz-fuell') Netz.sag(['fuell', el.getAttribute('aria-pressed') === 'true' ? 0 : 1]);
      if (a === 'nochmal') {
        hush();
        FN.g = null;
        $('hud').innerHTML = '';
        Netz.warte('Warteraum wird geöffnet …');
        Netz.sag(['neu']);
      }
      if (a === 'seh' && FN.g) {
        setMode('play');
        $('cv').focus({ preventScroll: true });
        zuschauen();
      }
    },
    hudAct(a, el) {
      const { g } = FN;
      if (!g) return;
      if (a === 'jump') springen();
      if (a === 'eil') g.eil = !g.eil;
      if (a === 'duck') ducken();
      if (a === 'ziel') g.p.zielt = !g.p.zielt;
      if (a === 'swap') swap();
      if (a === 'seh') weiter();
      if (a === 'map' && g.mode !== 'end') gross();
      if (a === 'slot') waffe(+el.dataset.i);
    },
    down(x, y, e) {
      const { g, mouse } = FN;
      if (g.big) {
        gross(false);
        return;
      }
      if (g.mode === 'fly') {
        springen();
        return;
      }
      if (g.mode === 'seh') {
        weiter();
        return;
      }
      if (e.pointerType === 'touch') {
        if (x < FN.w * 0.45 && !FN.stick) FN.stick = { id: e.pointerId, ox: x, oy: y, x, y };
        else if (!aimT) aimT = { id: e.pointerId, ox: x, oy: y, man: null };
        return;
      }
      mouse.on = true;
      mouse.x = x;
      mouse.y = y;
      tasten(e);
    },
    move(x, y, e) {
      const { stick, mouse } = FN;
      if (ST.mode !== 'play') return;
      if (e.pointerType === 'touch') {
        if (stick && stick.id === e.pointerId) {
          stick.x = x;
          stick.y = y;
        }
        if (aimT && aimT.id === e.pointerId && Math.hypot(x - aimT.ox, y - aimT.oy) > 24)
          aimT.man = Math.atan2(y - aimT.oy, x - aimT.ox);
        return;
      }
      mouse.on = true;
      mouse.x = x;
      mouse.y = y;
      if (FN.g) tasten(e);
    },
    up(x, y, e) {
      if (FN.stick && FN.stick.id === e.pointerId) FN.stick = null;
      if (aimT && aimT.id === e.pointerId) aimT = null;
      if (e.pointerType !== 'touch' && FN.g) tasten(e);
    },
    hold(a, on) {
      const { g } = FN;
      if (!g) return;
      if (a === 'hilf') g.halte = on;
      if (!BAU[a]) return;
      g.knopf = on ? a : null;
      if (on && g.mode === 'run') g.baut = a;
    },
    wheel(d) {
      const { g } = FN;
      if (!g || g.mode !== 'run') return;
      const { w } = g.p, n = w.length;
      if (w.filter(Boolean).length > 1) {
        let i = g.p.i;
        do i = (i + d + n) % n;
        while (!w[i]);
        waffe(i);
      }
    },
    key(c) {
      const { g } = FN;
      if (!g) return;
      if (c === 'Space' && g.mode === 'fly') springen();
      if (c === 'Space' && g.mode === 'seh') weiter();
      if (g.mode === 'run') g.baut = Object.keys(BAU).find(t => c === 'Key' + BAU[t].taste) || g.baut;
      if (c === 'KeyE' && !retten(g.p)) swap();
      if (c === 'KeyR' && g.mode === 'run') lade(g.p);
      if (c === 'KeyC') ducken();
      const i = c.startsWith('Digit') ? c[5] - 1 : -1;
      if (i >= 0 && i < g.p.w.length && g.mode === 'run') waffe(i);
    },
  };
  return { finish, zusehen, weiter };
})();
