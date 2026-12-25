'use strict';
/* „Stellung halten“: Koop im Spiel. Der Server rechnet, der Browser zeigt und sagt voraus.
   Läuft nur im Browser. */
BF.koop = (() => {
  const { BLICK, RAND, ARTEN, gross, ART, KAP, EVT, KARTEN, FAEH } = BF.werte;
  const { neuG, neuTu, sockel, muendung } = BF.stand;
  const { trifft, flug, imWirbel } = BF.treffer;
  const { heizt, kugeln, feuer } = BF.geschuetz;
  const { HZ } = BF.faehigkeiten;
  const { MODI } = BF.verbesserungen;
  const { tuSetze } = BF.nachricht;
  const { vormalen } = BF.landschaft;
  const { msg, hudZeigen } = BF.anzeige;
  const {
    ton,
    wunde,
    kernBruch,
    plattenBruch,
    faehigTon,
    abgefangen,
    zerlegt,
    kapselBild,
    schildTreffer,
    laser,
    effekte,
    boom,
    strahl,
  } = BF.effekte;
  const { karte, wurfKnopf, wahlTon } = BF.auswahl;
  const { start, zielWinkel, zielen } = BF.runde;
  const { getrennt } = BF.halle;

  function koopStart(d) {
    if (!d || !Array.isArray(d.ps)) return;
    Netz.raumZu();
    BF.truppD = null;
    BF.hMeld = '';
    const G = neuG({
      koop: true, fest: true, karte: KARTEN[d.ka] ? d.ka : 0, wind: +d.wi || 0, kup: +d.ku || 0, lv: d.lv,
      n: d.ps.length, wave: d.w, uhr: d.T, tau: d.tau, hp: d.hp, empMax: d.em, emp: d.e, zl: d.zl, ev: d.ev,
      boss: d.boss, phase: d.ph, mods: d.bm || {}, hilfeDa: !!d.hd,
    });
    const t0 = d.zurueck && BF.on && BF.on.t0 ? BF.on.t0 : performance.now();
    BF.on = {
      g: G, sitz: d.sitz, geheim: d.geheim, ps: [], ids: new Map(), taus: [[d.T, d.tau]], seq: 0, team: d.team || 0,
      noch: d.noch || 0, hilfeDa: !!d.hd, hilfeN: 0, shop: null, zT: 0, za: null, unbW: 0, t0,
    };
    for (const [s, n, gast] of d.ps) BF.on.ps[s] = { n: String(n), gast: !!gast };
    BF.g = G;
    G.tu = (d.tu || []).map(x => tuSetze(neuTu(x[0]), x));
    BF.on.u = G.tu.find(u => u.seat === d.sitz);
    if (!BF.on.u) {
      BF.on = null;
      BF.g = null;
      getrennt(1000);
      return;
    }
    BF.on.u.touch = ST.touch;
    for (const e of d.en || []) neuFeind(e, d.T);
    for (const b of d.foe || []) neuSchuss(b);
    for (const c of d.kap || []) neuKapsel(c);
    for (const s of d.st || []) neuStein(s);
    for (const w of d.wk || []) neuWirk(w, d.T);
    if (d.hi) G.hilfe = { t: 0, T0: d.hi };
    BF.fx = [];
    BF.tx = [];
    if (ST.mode === 'play' && $('bfW')) start('koop');
    else play('koop');
    if (G.phase === 'wahl' && d.shop) koopShop(...d.shop);
    msg(
      d.zurueck
        ? 'Wieder verbunden'
        : `Koop: du bist ${['in der Mitte', 'auf dem linken Bunker', 'auf dem rechten Bunker'][d.sitz]}`,
      2200,
      2
    );
    if (!d.zurueck) msg(`${KARTEN[G.karte].n}: ${KARTEN[G.karte].k}`, 2600, 1);
  }
  const tauBei = T => {
    const { on } = BF;
    const [a, b, u] = zwischen(on.taus, T);
    return b ? lerp(a[1], b[1], u) : a[1] + (T - a[0]) * (on.g.zl > 0 ? 0.4 : 1);
  };
  function neuFeind(a, T) {
    const [id, ti, x, y, z, hp, hm, mini, tX, xx, cm, ass, u] = a, type = ARTEN[ti];
    if (!type || BF.on.ids.has(id)) return;
    const e = {
      id, type, x, y, z, a: 0, hp, hm, r: ART[type][3], ass, p: rnd(0, 9), hit: 0, sicht: 0, aus: 0, ph: 0, fl: 0, mini,
      tx: tX, sa: 0, cm, u: 0, cores: null,
    };
    if (type === 'boss') {
      e.cores = Array.isArray(xx) ? xx.slice(0, 3) : [1, 1, 1];
      e.cm = cm || 1;
    }
    if (type === 'festung') {
      e.cores = Array.isArray(xx) ? xx.slice(0, 6) : [];
      e.cm = cm || 1;
      e.u = +u || 0;
    }
    if (type === 'kreuzer') e.u = +xx || 0;
    Netz.spur(e, [T, x, y, 0]);
    BF.on.g.en.push(e);
    BF.on.ids.set(id, e);
  }
  const neuSchuss = a => {
    const [id, x0, y0, vx, vy, gr, t0, f, Y] = a;
    const b = {
      id, x: x0, y: y0, x0, y0, vx, vy, gr, t0, bomb: f === 1 ? 1 : 0, tor: f === 2 ? 1 : 0, fix: f === 3,
      r: f === 2 ? 18 : f === 1 ? 13 : 8, Y, weg: 0,
    };
    BF.on.g.foe.push(b);
    return b;
  };
  const neuKapsel = a => {
    const [id, kk, x0, y0, t0] = a;
    if (KAP[kk]) BF.on.g.kap.push({ id, k: kk, x: x0, y: y0, x0, y0, t0 });
  };
  const neuStein = a => {
    const [id, x0, y0, vx, vy, t0, r, f, a2, gr] = a;
    BF.on.g.stein.push({ id, x: x0, y: y0, x0, y0, vx, vy, t0, r, f, a: a2 || 0, gr: gr || 0, weg: 0 });
  };
  const neuWirk = (a, T) => {
    const { on } = BF;
    const [s, kk, x, y, ids, seit] = a,
      u = on.g.tu.find(u => u.seat === s);
    if (u && FAEH[kk]) on.g.wirk.push({ k: kk, x, y, ids: ids || [], u, T0: T - (seit || 0), t: seit || 0 });
  };
  const raus = (l, id) => {
    const i = l.findIndex(o => o.id === id);
    return i < 0 ? null : l.splice(i, 1)[0];
  };
  const wer = s => (s === BF.on.sitz ? 'Du' : BF.on.ps[s] ? BF.on.ps[s].n : 'Verstärkung');
  /* Schnappschuss vom Server: T Serverzeit, tau Uhr der Gegner, b Basis, en Gegner, tus Geschütze, ev Ereignisse
     seitdem */
  function schnapp(T, tau, b, en, tus, ev) {
    const G = BF.on.g;
    if (typeof T !== 'number') return;
    BF.on.taus.push([T, tau]);
    if (BF.on.taus.length > 30) BF.on.taus.shift();
    if (Array.isArray(b)) {
      [G.hp, G.emp, G.zl, G.empMax, BF.on.noch, BF.on.team] = b;
      BF.on.hilfeDa = !!b[6];
      G.wave = b[7];
      G.kup = b[10] || 0;
      G.ev = b[8] >= 0 ? Object.keys(EVT)[b[8]] : null;
      G.phase = ['kampf', 'laden', 'wahl', 'aus'][b[9]] || 'kampf';
    }
    for (const m of ev || [])
      if (Array.isArray(m) && Object.hasOwn(EREIGNIS, m[0])) {
        const [k, ...a] = m;
        EREIGNIS[k](G, a, T, a[1] === BF.on.sitz);
      }
    for (const x of en || []) {
      const e = BF.on.ids.get(x[0]);
      if (!e) continue;
      if (x.length > 3) {
        const neu = x[5] & ~e.fl;
        e.z = x[3] / 100;
        e.sa = x[4] / 1000;
        e.fl = x[5];
        if (x.length > 6) e.u = x[6] / 100;
        if (gross(e))
          for (const [b, n] of [[1024, 'sal'], [64, 'lade'], [32, 'wild'], [128, 'offen']])
            if (neu & b) BF.zeige.signal(e, n);
        if (neu & 520) BF.zeige[neu & 8 ? 'sturz' : 'zielt'](e);
        e.sicht = e.fl & 2 ? 1 : 0;
        e.aus = e.fl & 4 ? 1 : 0;
        e.ph = e.fl & (8 | 512) ? 1 : e.fl & 16 ? 2 : 0;
        e.wild = !!(e.fl & 32);
        e.lade = e.fl & 64 ? 1 : 0;
        e.offen = !!(e.fl & 128);
        e.flucht = !!(e.fl & 256);
        e.sal = e.fl & 1024 ? 1 : 0;
        e.kalt = e.fl & 2048 ? 1 : 0;
        if (e.fl & 1) e.hit = 0.09;
      }
      Netz.spur(e, [T, x[1], x[2], e.sa]);
    }
    for (const x of tus || []) {
      const u = G.tu.find(u => u.seat === x[0]);
      if (!u) continue;
      u.score = x[2];
      u.combo = x[3] / 4;
      u.aktiv = !!x[6];
      if (u !== BF.on.u) {
        u.a = x[1] / 1000;
        u.heat = x[4] / 100;
        u.hotBis = x[5] ? T + 1 : 0;
        u.rq = x[7] ? T : -1;
        u.gatling = x[8];
      }
      if (x.length > 9) {
        u.fBis = x[9] > 0 ? T + x[9] : 0;
        u.fa = FAEH[x[10]] ? x[10] : 0;
      }
    }
  }
  /* Was der Server seit dem letzten Bild gemeldet hat: G Spielstand, a Werte der Nachricht (siehe melde in raeume.js),
     T Serverzeit, ich: vom eigenen Geschütz */
  const sitzt = (G, s) => G.tu.find(u => u.seat === s),
    zerbrochen = (e, neu, bild) =>
      neu.forEach((c, i) => {
        if (e.cores[i] > 0 && c <= 0) bild(e, i);
      });
  const EREIGNIS = {
    n: (G, a, T) => neuFeind(a, T),
    x(G, a, T, ich) {
      const e = BF.on.ids.get(a[0]);
      if (!e) return;
      BF.on.ids.delete(a[0]);
      const i = G.en.indexOf(e);
      if (i >= 0) G.en.splice(i, 1);
      BF.zeige.x(e, a[1], a[2], ich ? '+' : '');
      if (a[1] !== -3 && gross(e)) msg(`${ART[e.type][2]} zerstört!`, 2200, 2);
    },
    h(G, a) {
      const e = BF.on.ids.get(a[0]);
      if (!e) return;
      e.hit = 0.09;
      if (e.type === 'boss' && Array.isArray(a[1])) {
        ton('treffer', e.x);
        zerbrochen(e, a[1], kernBruch);
        e.cores = a[1].slice(0, 3);
        return;
      }
      wunde(e, e.x, e.y, 16);
      if (Array.isArray(a[2])) {
        zerbrochen(e, a[2], plattenBruch);
        e.cores = a[2].slice(0, 6);
      }
      e.hp = a[1];
    },
    fs: (G, a) => BF.zeige.fs(neuSchuss(a)),
    fw(G, a, T, ich) {
      const f = raus(G.foe, a[0]);
      if (f) abgefangen(f, ich || f.tor);
    },
    bt(G, a) {
      const o = a[0] === 0 ? raus(G.foe, a[1]) : a[0] === 1 ? raus(G.stein, a[1]) : null;
      G.hp = a[2];
      schildTreffer(o ? o.x : a[3] || BF.W / 2, BF.H - 62, !(a[0] === 0 && o && !o.bomb && !o.tor));
    },
    kn: (G, a) => neuKapsel(a),
    kw(G, a, T, ich) {
      const c = raus(G.kap, a[0]);
      if (!c || a[1] < -1) return;
      kapselBild(c, ich ? 1 : 0.5);
      if (ich) msg(KAP[c.k][0] + '!', 1400, 0);
      else if (a[1] >= 0 && c.k !== 2) msg(`${wer(a[1])}: ${KAP[c.k][0]}`, 1400, 0);
    },
    sn: (G, a) => neuStein(a),
    sw(G, a, T, ich) {
      const s = raus(G.stein, a[0]);
      if (s) zerlegt(s, ich && a[2]);
    },
    fa(G, a, T) {
      neuWirk(a, T);
      const u = sitzt(G, a[0]), w = { k: a[1], x: a[2] };
      if (!u || !FAEH[w.k]) return;
      if (u === BF.on.u) {
        BF.zeige.fa(u, { k: w.k });
        return;
      }
      msg(`${wer(a[0])}: ${FAEH[w.k].n}`, 1400, 0);
      faehigTon(w, 0.6);
    },
    rf: (G, a) => BF.zeige.rf({ x: a[0] }, a.length > 1 && { x: a[1], y: a[2] }),
    rep: (G, a) => BF.zeige.rep({ x: a[0], y: a[1] }, { x: a[2], y: a[3] }),
    bz: (G, a) => BF.zeige.bz({ x: a[0], y: a[1] }, { x: a[2], y: a[3] }),
    hl(G, a) {
      laser({ x: a[0], y: a[1] }, { x: a[2], y: a[3] }, 0.14);
      ton('laser', a[0]);
    },
    hilfe(G, a) {
      G.hilfe = { t: 0, T0: a[2] };
      BF.on.hilfeDa = false;
      BF.on.hilfeN = 0;
      BF.zeige.hilfe(null, a[1], wer(a[0]));
    },
    hd(G, a) {
      BF.on.hilfeN = a[0];
      if (a[0] === 1) msg('Verstärkung: noch einer muss rufen (F)', 2000, 1);
    },
    rg(G, a) {
      const u = sitzt(G, a[0]);
      if (!u) return;
      if (u !== BF.on.u) {
        strahl(u, a[1] / 1000, a[2]);
        ton('railSchuss', sockel(u.seat).x, { v: 0.55 });
      } else if (a[2] >= 3) msg(`Railgun: ${a[2]} auf einen Streich`, 1400, 0);
    },
    // ein anderer hat geschossen
    sh(G, a) {
      const u = sitzt(G, a[0]);
      if (!u || u === BF.on.u) return;
      u.a = a[1] / 1000;
      const m = muendung(u);
      G.my.push(...kugeln(m, u.a, a[2] & 1, a[2] & 2).map(b => ({ ...b, s: u.seat })));
      if (!calm) BF.fx.push({ k: 'flash', x: m.x, y: m.y, l: 0.06, m: 0.06 });
      ton(u.gatling ? 'gatling' : 'laser', m.x, { v: u.gatling ? 0.5 : 1 });
    },
    emp(G, a) {
      G.foe = G.foe.filter(b => b.y >= b.Y - 2);
      BF.zeige.puls(a[0] === BF.on.sitz || a[0] < 0 ? undefined : `EMP von ${wer(a[0])}`);
    },
    kr: (G, a) => BF.zeige.kr(a[0], a[1]),
    fd: (G, a) => BF.zeige.fd({ x: a[0] }),
    not: () => BF.zeige.not(),
    welle(G, a) {
      G.wave = a[0];
      G.ev = a[1] || null;
      G.boss = a[2] || null;
      G.phase = 'kampf';
      G.wt = 0;
      BF.on.shop = null;
      if (ST.mode === 'pick') {
        setMode('play');
        $('cv').focus({ preventScroll: true });
      }
      G.wind = a[3] || 0;
      BF.zeige.welle(a[0], G.ev, G.boss);
    },
    unb(G, a) {
      BF.on.unbW = a[0];
      msg(`Unberührt! +${num(a[0])} Punkte`, 2000, 1);
    },
    rueck: () => BF.zeige.rueck(),
    weg(G, a) {
      if (BF.on.ps[a[0]]) msg(`${BF.on.ps[a[0]].n} ist ${a[1] ? 'wieder da' : 'weg'}`, 1800, 0);
    },
  };
  /* Ein Bild weiter im Koop */
  function koop(dt) {
    const G = BF.on.g, T = Netz.zeit(), Tv = T - BLICK, tau = tauBei(Tv), u = BF.on.u;
    G.uhr = T;
    G.tau = tau;
    zielen(dt);
    for (const e of G.en) {
      Netz.folge(e, Tv);
      e.hit -= dt;
      e.p += dt;
    }
    for (const b of G.foe) {
      const s = Math.max(0, tau - b.t0);
      b.x = b.x0 + b.vx * s;
      b.y = Math.min(b.Y, b.y0 + b.vy * s + 0.5 * b.gr * s * s);
    }
    for (const s of G.stein) {
      const z = Math.max(0, tau - s.t0);
      s.x = s.x0 + s.vx * z;
      s.y = Math.min(BF.H - 60, s.y0 + s.vy * z + 0.5 * s.gr * z * z);
    }
    for (const w of G.wirk) w.t = Math.max(0, Tv - w.T0);
    G.wirk = G.wirk.filter(w => w.t < FAEH[w.k].d);
    for (const c of G.kap) {
      const s = Math.max(0, Tv - c.t0);
      c.y = c.y0 + 55 * s;
      c.x = c.x0 + Math.sin(s * 2) * 6;
    }
    if (G.hilfe) {
      G.hilfe.t = Tv - G.hilfe.T0;
      if (G.hilfe.t > HZ + 1.2) G.hilfe = null;
    }
    if (!G.aus && ST.mode === 'play') {
      u.a = zielWinkel(u);
      heizt(u, T);
      if ((BF.fire || ST.keys.has('Space')) && !BF.rail && u.rq < 0 && T >= u.next) {
        const bs = feuer(u, T, u.a);
        if (bs) {
          BF.on.seq = (BF.on.seq + 1) % 1e6;
          for (const b of bs) b.seq = BF.on.seq;
          Netz.sag(['f', Math.round(u.a * 1000), Math.round(T * 1000), BF.on.seq]);
        }
      }
      if (T - BF.on.zT > 0.1 && BF.on.za !== Math.round(u.a * 100)) {
        BF.on.zT = T;
        BF.on.za = Math.round(u.a * 100);
        Netz.sag(['z', Math.round(u.a * 1000)]);
      }
    }
    for (const b of G.my) {
      b.l -= dt;
      if (b.l > 0 && kugelSicht(b, dt)) {
        b.l = 0;
        BF.zeige.funke(b.x, b.y);
      }
    }
    G.my = G.my.filter(b => b.l > 0 && b.y > -40 && b.x > -RAND && b.x < BF.W + RAND);
    effekte(dt);
    if (BF.on.shop) put('bfUhr', `Noch ${Math.max(0, Math.ceil(BF.on.shop.bis - T))} s`);
    if (ST.mode === 'play') hudZeigen();
  }
  /* Wo Kugeln im Bild aufhören. Ob sie wirklich getroffen haben, sagt der Server. */
  function kugelSicht(b, dt) {
    const G = BF.on.g, n = Math.max(1, Math.ceil((1500 * dt) / 12)), s = dt / n;
    for (let i = 0; i < n; i++) {
      flug(b, s);
      if (imWirbel(b)) return true;
      for (const f of G.foe) if (Math.hypot(f.x - b.x, f.y - b.y) < f.r + 15) return true;
      for (const o of G.stein) if (Math.hypot(o.x - b.x, o.y - b.y) < o.r + 8) return true;
      for (const c of G.kap) if (Math.hypot(c.x - b.x, c.y - b.y) < 32) return true;
      for (const e of G.en) if (trifft(e, b.x, b.y, 4, 8)) return true;
    }
    return false;
  }
  function koopShop(ids, bis, n, vor, bm, unb, wurf) {
    if (!Array.isArray(ids)) return;
    const u = BF.on.u;
    if (!BF.on.shop || BF.on.shop.n !== n) ton('geschafft');
    BF.on.g.mods = bm && typeof bm === 'object' ? bm : BF.on.g.mods;
    BF.on.shop = { ids: ids.filter(id => MODI[id]), bis, n, wurf: +wurf || 0 };
    BF.on.g.phase = 'wahl';
    if (!BF.on.shop.ids.length) return;
    setMode('pick');
    menu(
      `<div class="box wide"><h2>Welle ${n} überstanden</h2>${unb ? `<p class="unb">Unberührt! +${num(unb)} Punkte</p>` : ''}<p>Wähl eine Verbesserung für dein Geschütz. Reparatur, Störsender, Generator, EMP-Spule, Kapselverstärker, Magnetfeld, Recycling, Abwehrfeld, Letzte Reserve, Verstärkte Zellen und Kondensator gelten für alle. Als Nächstes: ${esc(vor || '')}.</p><div class="cards">${BF.on.shop.ids.map((id, i) => karte(u, id, i)).join('')}</div>${wurfKnopf(BF.on.shop.wurf)}<p class="nzh"><b id="bfUhr"></b> <span id="bfWarte"></span></p></div>`
    );
    const c = $('menu').querySelector('.card');
    if (c) c.focus({ preventScroll: true });
    vormalen(n + 1);
  }
  function koopWahl(i) {
    const s = BF.on && BF.on.shop;
    if (!s || s.gew || !s.ids[i]) return;
    s.gew = 1;
    Netz.sag(['w', s.n, i]);
    wahlTon(s.ids[i]);
    $('menu')
      .querySelectorAll('.card,.wurf')
      .forEach((b, j) => {
        b.disabled = true;
        if (j === i) b.classList.add('gew');
      });
    put('bfWarte', 'Gewählt.');
  }
  function wartetAuf(l) {
    const { on } = BF;
    if (!on.shop || !Array.isArray(l)) return;
    const n = l.filter(s => s !== on.sitz && on.ps[s]).map(s => on.ps[s].n);
    put('bfWarte', (on.shop.gew ? 'Gewählt. ' : '') + (n.length ? 'Wartet auf ' + n.join(', ') : ''));
  }
  function koopEnde(d) {
    if (!d) return;
    const G = BF.on.g, u = BF.on.u;
    G.aus = true;
    G.phase = 'aus';
    BF.rail = null;
    BF.fire = false;
    const ps = Array.isArray(d.ps) ? d.ps : [];
    const me = ps.find(p => p[0] === BF.on.sitz) || [0, '', u.score, u.kills, u.shots, u.hits];
    // fürs eigene Profil im Browser; das Konto zählt der Server
    if (window.Konto)
      Konto.lauf('bf', {
        zeit: Math.round((performance.now() - BF.on.t0) / 1000), lv: G.lv, welle: +d.w || 1, punkte: +me[2] || 0,
        abschuesse: +me[3] || 0, schuesse: +me[4] || 0, treffer: +me[5] || 0,
        ...(d.r && typeof d.r === 'object' ? d.r : { karte: G.karte }), rail: u.rail, kapseln: u.kap, unb: 0,
        gatling: u.gatling ? 1 : 0, koop: 1, online: 1,
      });
    boom(BF.W / 2, BF.H - 60, d.sieg ? 1.4 : 2.4, d.sieg ? 24 : 50);
    ton(d.sieg ? 'sieg' : 'verloren');
    over(`<div class="box"><h2>${d.sieg ? 'Stellung gehalten' : 'Stellung verloren'}</h2><p>Ihr habt bis Welle ${+d.w || 0} gehalten. Zusammen ${num(+d.team || 0)} Punkte.</p>
  <dl class="res">${ps.map(p => `<div><dt>${esc(p[0] === BF.on.sitz ? 'Du' : String(p[1]))}</dt><dd>${num(+p[2] || 0)}</dd><small>${+p[3] || 0} Abschüsse, ${p[4] ? Math.round((p[5] / p[4]) * 100) : 0} %</small></div>`).join('')}</dl>
  <p class="klein">${d.zaehlt ? 'Die Runde zählt für dein Konto.' : window.Konto && Konto.token() ? 'Für dein Konto zählt die Runde erst ab 10 eigenen Treffern.' : 'Mit Konto zählt die Runde auch für die Bestenliste.'}</p>
  <div class="stack row"><button class="btn" data-act="nochmal">Nochmal</button><button class="btn alt" data-act="menu">Zum Menü</button></div></div>`);
  }
  return { koopStart, schnapp, koop, koopShop, koopWahl, wartetAuf, koopEnde };
})();
