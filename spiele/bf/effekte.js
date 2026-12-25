'use strict';
/* „Stellung halten“: was man von einem Ereignis sieht und hört. Die Regeln melden es, die Tabelle zeige macht Bild und
   Ton daraus.
   Läuft nur im Browser. */
BF.effekte = (() => {
  const { TAGW, CORE, gross, TIPP, KAP, EVT, KARTEN, akt, FAEH } = BF.werte;
  const { sockel, muendung, meinTu } = BF.stand;
  const { RUND } = BF.treffer;
  const { spiel } = BF.klang;
  const { szene } = BF.landschaft;
  const { msg, tipp } = BF.anzeige;

  /* ---------- Was man von einem Ereignis sieht und hört ----------
     Allein ruft melde diese Funktionen auf, im Koop ereignis, sobald die Nachricht vom Server da ist. */
  /* Klang aus toene.js. x: Ort im Spielfeld, daraus wird links oder rechts. Die Vorführung im Menü bleibt still. */
  const ton = (n, x, o) =>
    BF.g && BF.g.demo ? null : spiel(n, x === undefined ? 0 : clamp((x - BF.W / 2) / (BF.VW * 0.6), -0.85, 0.85), o);
  const SIGNAL = {
    sal: {
      boss: 'Bombenteppich! Fang ab, was du kannst.', kreuzer: 'Breitseite!', koenigin: 'Die Königin spuckt Säure!',
      festung: 'Sternensalve!',
    },
    lade: { kreuzer: 'Hauptgeschütz lädt! Fang den Torpedo ab.', festung: 'Der Kern lädt! Fang den Torpedo ab.' },
    wild: {
      boss: 'Der Träger kämpft ums Überleben!', kreuzer: 'Der Kreuzer wird wütend: zwei Torpedos!',
      koenigin: 'Die Königin ruft ihren Schwarm!', festung: 'Die Festung dreht auf und legt Minen!',
    },
    offen: { boss: 'Hangars offen: Jäger starten!' },
  };
  const SIGTON = { sal: 'sal', lade: 'ladung', wild: 'wild', offen: 'brut' };
  const IMANFLUG = {
    boss: 'Träger im Anflug', kreuzer: 'Schlachtkreuzer im Anflug', koenigin: 'Schwarmkönigin im Anflug',
    festung: 'Sternfestung im Anflug',
  };
  function knall(e) {
    const G = gross(e);
    boom(
      e.x,
      e.y,
      G ? 3 : { bomber: 1.6, teiler: 1.6, leger: 1.5, koloss: 2.2, schwarm: 0.5, mine: 1.3 }[e.type] || e.z,
      G ? 60 : e.type === 'schwarm' ? 6 : 14
    );
    ton(
      G ? 'bossTot' : e.type === 'koloss' ? 'bumL' : RUND[e.type] || e.type === 'scout' ? 'bumS' : 'bumM',
      e.x,
      G ? undefined : { v: 0.45 + 0.55 * clamp(e.z, 0, 1) }
    );
  }
  /* Einschlag mit kurzem Feuer. s: Größe, l: Dauer */
  const wunde = (e, x, y, s, l = 0.12) => {
    ton('treffer', e.x);
    BF.fx.push({ k: 'fire', x, y, l, m: l, s });
  };
  /* Ein Reaktor des Trägers oder eine Platte der Sternfestung zerbricht */
  const kernBruch = (e, i) => {
      boom(e.x + CORE[i][0] * e.z, e.y + CORE[i][1] * e.z, 1.3, 20);
      ton('platte', e.x);
      msg('Reaktor zerstört', 1500, 1);
    },
    plattenBruch = (e, i) => {
      const a = e.u + ((i + 0.5) * TAU) / 6;
      boom(e.x + Math.cos(a) * 96 * e.z, e.y + Math.sin(a) * 96 * e.z, 1, 14);
      ton('platte', e.x);
    };
  const faehigTon = (w, v = 1) => {
    const id = FAEH[w.k].id;
    if (id === 'raketen')
      for (let i = 0; i < 5; i++) ton('rakete', BF.W * (0.2 + 0.15 * i), { at: 0.01 + i * 0.09, v });
    else ton(id, id === 'orbital' || id === 'loch' ? w.x : undefined, { v });
  };
  /* text: im Koop steht „Abgefangen“ nur bei eigenen Schüssen und bei Torpedos */
  const abgefangen = (f, text) => {
    boom(f.x, f.y, f.tor ? 1.2 : 0.4, f.tor ? 14 : 5);
    ton(f.tor ? 'bumM' : 'bumS', f.x, { v: f.tor ? 1 : 0.6 });
    if (text) BF.tx.push({ x: f.x, y: f.y, s: f.tor ? 'Torpedo abgefangen' : 'Abgefangen', l: 0.8 });
  };
  const zerlegt = (s, p) => {
    boom(s.x, s.y, 0.7, 10);
    ton('bumS', s.x);
    if (p) BF.tx.push({ x: s.x, y: s.y, s: '+' + p, l: 0.8 });
  };
  const kapselBild = (c, v) => {
    boom(c.x, c.y, 0.5, 8);
    ton('kap' + c.k, c.x, { v });
  };
  /* Etwas trifft den Schild. x, y: wo, dick: großer Einschlag */
  const schildTreffer = (x, y, dick) => {
    BF.shake = 0.3;
    BF.fx.push({ k: 'shield', x, l: 0.5, m: 0.5 });
    boom(x, y, dick ? 1.1 : 0.55, 6);
    ton('schild', x, { v: dick ? 1.2 : 0.8 });
  };
  const laser = (o, p, l) => BF.fx.push({ k: 'laser', x: o.x, y: o.y, x2: p.x, y2: p.y, l, m: l });

  BF.zeige = {
    n(e) {
      if (!BF.g.demo && TIPP[e.type]) tipp(e.type);
    },
    fs: b =>
      ton(b.tor ? 'torpedo' : b.bomb ? 'bombe' : b.fix ? 'snipe' : 'feind', b.x0, b.fix ? { v: 0.5 } : undefined),
    // Ansagen der Bosse. Allein meldet sie die Regel, im Koop fallen sie auf, wenn sich die Merkmale ändern (siehe
    // bits)
    signal(e, art) {
      ton(SIGTON[art], e.x);
      const m = SIGNAL[art][e.type];
      if (m) msg(m, art === 'sal' ? 1300 : 2000, art === 'sal' ? 1 : 2);
    },
    sturz: e => ton('sturz', e.x),
    zielt: e => ton('ziel', e.x),
    rep(e, z, frisst) {
      if (!frisst) ton('heil', z.x);
      const l = frisst ? 0.5 : 0.4;
      BF.fx.push({ k: 'heil', x: e.x, y: e.y, x2: z.x, y2: z.y, l, m: l });
    },
    frisst: () => msg('Die Königin frisst ihren Schwarm und heilt sich!', 1800, 1),
    funke(x, y) {
      BF.fx.push({ k: 'spark', x, y, l: 0.15, m: 0.15 });
      ton('prall', x);
    },
    kern(e, i) {
      wunde(e, e.x + CORE[i][0] * e.z, e.y + CORE[i][1] * e.z, 18, 0.15);
      if (e.cores[i] <= 0) kernBruch(e, i);
    },
    platte(e, i, x, y) {
      wunde(e, x ?? e.x, y ?? e.y, 14);
      if (e.cores[i] <= 0) plattenBruch(e, i);
    },
    wund: (e, x, y) => wunde(e, x ?? e.x, y ?? e.y, 16),
    // w: Geschütz, -2 am Schild zerschellt, -3 zieht sich zurück. plus: eigener Abschuss
    x(e, w, p, plus = '+') {
      if (w > -3) knall(e);
      if (p > 0) BF.tx.push({ x: e.x, y: e.y, s: plus + num(p), l: 1 });
    },
    bz: (a, b) => BF.fx.push({ k: 'blitz', x: a.x, y: a.y, x2: b.x, y2: b.y, l: 0.25, m: 0.25 }),
    fd({ x }) {
      ton('abwehr', x);
      BF.fx.push({ k: 'shield', x, l: 0.35, m: 0.35 });
      BF.tx.push({ x, y: BF.H - 96, s: 'Abgewehrt', l: 0.8 });
    },
    not() {
      ton('kuppel', undefined, { v: 1.5 });
      BF.fx.push({ k: 'emp', x: BF.W / 2, y: BF.H - 60, l: 0.6, m: 0.6 });
      msg('Letzte Reserve! Der Schild hält noch einmal.', 2600, 2);
    },
    rf(o, e) {
      BF.fx.push({ k: 'shield', x: o.x, l: 0.4, m: 0.4 });
      if (e) laser({ x: o.x, y: BF.H - 70 }, e, 0.2);
      ton('reflekt', o.x);
    },
    bt: o => schildTreffer(o.x, o.y, o.bomb || o.tor || (o.type && o.type !== 'mine')),
    // w < 0: verschwindet nur, weil der Schild ihn schluckt
    fw(f, w) {
      if (w >= 0) abgefangen(f, true);
    },
    sw(s, w, p) {
      if (w >= 0) zerlegt(s, p);
    },
    // w: Geschütz, -1 niemand Bestimmtes, -2 zerschellt am Boden
    kw(c, w) {
      if (w < -1) return;
      kapselBild(c);
      msg(KAP[c.k][0] + '!', 1400, 0);
    },
    kr(x, y) {
      ton('krit', x);
      BF.tx.push({ x, y: y - 16, s: 'Kritisch!', l: 0.6 });
      BF.fx.push({ k: 'ring', x, y, l: 0.25, m: 0.25, s: 34 });
    },
    heiss(u) {
      if (BF.g.demo) return;
      msg(ST.touch ? 'Überhitzt! Tipp im hellen Feld auf „Hitze“' : 'Überhitzt! Drück R im hellen Feld', 2400, 2);
      ton('heiss', muendung(u).x);
    },
    schuss(u, m) {
      BF.fx.push({ k: 'flash', x: m.x, y: m.y, l: 0.06, m: 0.06 });
      ton(u.gatling ? 'gatling' : 'schuss', m.x, { r: Math.max(0.75, 1.05 - 0.05 * u.dmg), v: u.twin ? 1.15 : 1 });
    },
    rg: strahl,
    puls(text = 'EMP ausgelöst') {
      BF.fx.push({ k: 'emp', x: BF.W / 2, y: BF.H - 60, l: 0.8, m: 0.8 });
      BF.shake = 0.2;
      ton('emp');
      msg(text, 1200, 0);
    },
    fa(u, w) {
      msg(FAEH[w.k].n + '!', 1300, 1);
      faehigTon(w);
    },
    rakete(x, y) {
      boom(x, y, 0.7, 6);
      ton('bumS', x);
    },
    hl(o, p, drohne) {
      laser(o, p, drohne ? 0.12 : 0.14);
      ton('laser', drohne ? o.x : o.x - 30, { v: drohne ? 0.7 : 1 });
    },
    implosion(w) {
      boom(w.x, w.y, 2, 24);
      ton('bumL', w.x);
    },
    hilfe(u, auto, wer) {
      msg(
        auto
          ? 'Die ferne Schlacht schickt Verstärkung!'
          : wer
            ? `Verstärkung im Anflug, gerufen von ${wer}`
            : 'Verstärkung im Anflug!',
        2400,
        2
      );
      ton('hilfe');
    },
    /* Ansage einer Welle. Beginnt ein neuer Akt, kommt erst der Wandel der Karte. */
    welle(n, ev, boss) {
      const { g } = BF;
      const z = g.tages ? ` von ${TAGW}` : '', a = akt(n);
      if (n > 1 && a !== akt(n - 1)) {
        msg(KARTEN[g.karte].akt[a - 1], 2600, 1);
        BF.shake = 0.6;
        ton('wandel');
      }
      szene(g.karte, a, true);
      msg(
        boss
          ? `Welle ${n}${z}: ${IMANFLUG[boss]}`
          : ev
            ? `Welle ${n}${z} · ${EVT[ev][0]}: ${EVT[ev][1]}`
            : `Welle ${n}${z}`,
        ev ? 3400 : 1900,
        1
      );
      ton(boss ? 'bossAn' : 'welle');
    },
    rueck: () => msg(BF.g.boss ? 'Der Boss zieht sich zurück' : 'Die Drohnen ziehen sich zurück', 2000, 1),
  };

  /* ---------- Funken, Rauch und Zahlen ---------- */
  function effekte(dt) {
    for (const f of BF.fx) {
      f.l -= dt;
      if (f.k === 'bit') {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vy += 260 * dt;
        f.a += dt * 5;
      }
    }
    for (const f of BF.fx)
      if (f.k === 'rauch') {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.s += 16 * dt;
      }
    BF.altT = Math.max(0, BF.altT - dt);
    BF.fx = BF.fx.filter(f => f.l > 0);
    for (const x of BF.tx) {
      x.l -= dt;
      x.y -= 34 * dt;
    }
    BF.tx = BF.tx.filter(x => x.l > 0);
  }

  function boom(x, y, s, n = 12) {
    const { fx } = BF;
    if (calm) n = Math.min(n, 6);
    fx.push({ k: 'ring', x, y, l: 0.45, m: 0.45, s: 70 * s });
    fx.push({ k: 'fire', x, y, l: 0.38, m: 0.38, s: 46 * s });
    if (!calm && s >= 0.7 && fx.length < 260)
      for (let i = 0; i < 3 + s; i++)
        fx.push({
          k: 'rauch', x: x + rnd(-16, 16) * s, y: y + rnd(-12, 12) * s, vx: rnd(-20, 20), vy: rnd(-36, -8),
          l: rnd(0.6, 1.3), m: 1.3, s: rnd(14, 24) * s,
        });
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), v = rnd(60, 260) * s;
      fx.push({
        k: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, l: rnd(0.4, 1), m: 1, s: rnd(2, 6) * s,
        c: pick(['#ffb27a', '#ff6a2d', '#4a626a', '#cfe6e6']), a: rnd(0, 6),
      });
    }
  }
  /* Strahl der Railgun. n: wie viele getroffen (-1: steht noch nicht fest) */
  function strahl(u, a, n) {
    const s = sockel(u.seat), x = s.x + Math.sin(a) * s.l, y = s.y - Math.cos(a) * s.l;
    BF.fx.push({
      k: 'rail', x, y, x2: x + Math.sin(a) * 1500, y2: y - Math.cos(a) * 1500, l: 0.38, m: 0.38,
      c: BF.schiffe.FARBE[u.seat],
    });
    if (n >= 3 && u === meinTu()) msg(`Railgun: ${n} auf einen Streich`, 1400, 0);
  }
  return {
    ton, wunde, kernBruch, plattenBruch, faehigTon, abgefangen, zerlegt, kapselBild, schildTreffer, laser, effekte,
    boom, strahl,
  };
})();
