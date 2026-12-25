'use strict';
/* „Meine Kraft“: Welten im Browser sichern und laden. Aus einem Stand kommt nur herein, was es gibt.
   Läuft nur im Browser. */
MC.speicher = (() => {
  const { WY, WEIT, ALTY, ENDX, GRENZE } = MC.werte;
  const { B, ID } = MC.bloecke;
  const { WZ } = MC.rezepte;
  const { MOB } = MC.tiere;
  const { xpBis, vzVon } = MC.zauber;
  const { at } = MC.welt;
  const { hausWeg, anfang, neueWelt, alsText, oeffneWelt, landDaten, altText, uebernimm } = MC.sichern;
  const { hits } = MC.koerper;
  const { ALT, LISTE, OKEY, HERZEN, LUFT, frei, txt, GOAL, ERSTE } = MC.ziele;
  const { FORT, TATEN, fertige } = MC.fortschritte;

  const welten = () => {
    const l = load(LISTE);
    return Array.isArray(l) ? l.filter(q => q && /^[a-z0-9]{4,12}$/.test(q.id)).sort((a, b) => b.t - a.t) : [];
  };
  const STAND = [
      'inv', 'hot', 'sel', 'wz', 'got', 'bes', 'made', 'goal', 'time', 'heim', 'bio', 'bio2', 'lv', 'xp', 'saat', 'vz',
      'adv', 'tat',
    ],
    stand = () => {
      const { g } = MC;
      const o = { v: 2, p: [g.p.x, g.p.y, g.p.hp] };
      for (const k of STAND) o[k] = g[k];
      return o;
    };
  const zahl = (v, a, b, c) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : c),
    zaehlung = (o, gut) => {
      const r = {};
      if (o && typeof o === 'object')
        for (const k of Object.keys(o)) {
          const n = Math.floor(zahl(o[k], 0, 1e6, 0));
          if (n > 0 && gut(k)) r[k] = n;
        }
      return r;
    };
  /* Manche Blöcke haben mehrere Zustände (an, aus, gedreht). In der Tasche liegt immer der Grundzustand. */
  const echt = n => (B[n] && B[n].zu) || +n;
  /* Nimmt aus einem gespeicherten oder fremden Stand nur an, was es gibt. Alles andere bekommt den Anfangswert. */
  function uebernehmen(d) {
    const { g } = MC;
    const f = frei(), z = (d && d.wz) || {};
    g.inv = {};
    for (const [k, n] of Object.entries(zaehlung(d && d.inv, k => B[k]))) g.inv[echt(k)] = (g.inv[echt(k)] || 0) + n;
    g.got = zaehlung(d && d.got, k => B[k]);
    g.bes = zaehlung(d && d.bes, k => MOB[k] || k === 'ruf');
    g.wz = {};
    for (const [k] of WZ) g.wz[k] = f ? 4 : Math.floor(zahl(z[k], 0, 5, 0));
    g.hot =
      Array.isArray(d && d.hot) && d.hot.length === 8
        ? d.hot.map(echt).map(n => (B[n] && (f || g.inv[n]) ? n : 0))
        : f
          ? [1, 3, 7, 5, 11, 10, ID.glas, ID.gras]
          : Array(8).fill(0);
    g.sel = Math.floor(zahl(d && d.sel, 0, 8, 0));
    g.made = zahl(d && d.made, 0, 1e9, 0);
    g.goal = Math.floor(zahl(d && d.goal, 0, GOAL.length, 0));
    g.time = zahl(d && d.time, 0, 1e9, 0);
    for (const k of ['bio', 'bio2']) g[k] = Math.floor(zahl(d && d[k], 0, 2 ** 31 - 1, 0));
    g.lv = Math.floor(zahl(d && d.lv, 0, 999, 0));
    g.xp = Math.floor(zahl(d && d.xp, 0, xpBis(g.lv) - 1, 0));
    g.saat = Math.floor(zahl(d && d.saat, 0, 2 ** 31 - 1, Math.random() * 2 ** 31));
    g.vz = vzVon(d && d.vz);
    g.tat = zaehlung(d && d.tat, k => TATEN.has(k));
    g.adv = {};
    if (d && d.adv) for (const q of FORT) if (d.adv[q[0]] === 1) g.adv[q[0]] = 1;
    g.alteste = !!d && !d.adv;
    const h = d && d.heim;
    g.heim =
      Array.isArray(h) && h.every(Number.isFinite) && Math.abs(h[0]) < WEIT && h[1] > 0 && h[1] < WY
        ? [h[0], h[1]]
        : null;
    Object.assign(g, { fx: [], tx: [], tnt: [], ar: 0 });
    const q = d && d.p, s = start();
    g.p = { x: s.x, y: s.y, vx: 0, vy: 0, f: 1, walk: 0, hp: HERZEN, inv: 0, reg: 0, luft: LUFT, hebt: 0 };
    if (
      Array.isArray(q) &&
      q.every(Number.isFinite) &&
      (Math.abs(q[0]) < WEIT || (q[0] > ENDX - WEIT / 20 && q[0] < GRENZE)) &&
      q[1] > -40 &&
      q[1] < WY
    ) {
      g.p.x = q[0];
      g.p.y = q[1];
      g.p.hp = clamp(q[2] || HERZEN, 0.5, HERZEN);
    }
    g.hoch = g.p.y;
  }
  /* Wo man anfängt: am Startplatz oder dem eigenen Bett. Ist dort zugebaut, darüber. */
  function start() {
    const e = MC.g.heim;
    return e && at(Math.floor(e[0]), Math.floor(e[1] - 0.5)) === ID.bett ? anfang(...e) : anfang();
  }
  function frisch(mode, name, s) {
    MC.g = neueWelt(mode, s === undefined ? (Math.random() * 2 ** 32) | 0 : s);
    MC.g.name = name;
    MC.g.id = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
    uebernehmen(null);
    return MC.g;
  }
  function oeffne(d) {
    if (!d || d.v !== 2 || !Number.isInteger(d.s)) return false;
    // eine Welt von früher behält ihre Landschaft
    const orte = [d.p, d.heim].filter(q => Array.isArray(q) && Math.abs(q[0]) < WEIT).map(q => q[0]),
      um = oeffneWelt(d.mode === 'kreativ' ? 'kreativ' : 'überleben', d, orte);
    // noch ohne die dritte Landschaft: Vor dem Spielen wird gefragt, bis dahin bleibt die Datei, wie sie ist
    MC.g.frage = um.v2;
    MC.g.day = zahl(d.day, 0, 1, 0.2);
    MC.g.name = txt(d.n) || 'Welt';
    uebernehmen(d);
    return true;
  }
  const lies = id => {
    const ok = oeffne(load(ALT + '-' + id));
    if (ok) MC.g.id = id;
    return ok;
  };
  const alsDatei = () => ({
    v: 2, n: MC.g.name, mode: MC.g.mode,
    ...landDaten(),
    v2: MC.g.frage ? undefined : MC.g.v2,
    e: alsText(), day: MC.g.day,
    ...stand(),
  });
  function store() {
    const { g } = MC;
    if (!g || g.demo) return true;
    g.dirty = false;
    if (g.on) return lege(OKEY, { ...load(OKEY), [g.on]: { ...stand(), id: g.wid } });
    const ok =
      lege(ALT + '-' + g.id, alsDatei()) &&
      lege(LISTE, [
        {
          id: g.id, n: g.name, m: g.mode === 'kreativ' ? 'k' : 'u', t: Date.now(), z: Math.round(g.time), f: fertige(),
        },
        ...welten().filter(q => q.id !== g.id),
      ]);
    if (!ok) {
      g.dirty = true;
      MC.figur.note(
        'Speichern ging nicht: Der Speicher deines Browsers ist voll. Lösch eine alte Welt oder sichere diese als Datei.',
        6000
      );
    }
    return ok;
  }
  /* Stände der alten Fassung: Kohle und Eisen waren dort Blöcke, und das Inventar war eine Liste */
  const FRUEHER = { 8: ID.kohle, 9: ID.eisen },
    altesInv = l => {
      const o = {};
      if (Array.isArray(l)) for (const q of l) if (q && q.b > 0 && q.b < 12) o[FRUEHER[q.b] || q.b] = q.n;
      return o;
    };
  const alterStand = d => {
    const l = Array.isArray(d.got) ? d.got : [], o = {};
    l.forEach((n, i) => {
      if (i > 0 && i < 12) o[i === 8 ? ID.kohle : i] = n;
    });
    if (d.lit) o[11] = 1;
    if (d.pick > 2) o[ID.eisen] = 1;
    if (d.made) o[7] = 4;
    return {
      ...d, inv: altesInv(d.inv), hot: null, wz: { pick: d.pick }, got: o,
      goal: [0, 1, 3, 4, 5, 6, 7, 9, 10, ERSTE][d.goal] || 0,
    };
  };
  /* Die eine Welt der alten Fassung zieht in die Liste um. Ihre Blöcke liegen danach mitten in einer endlosen
     Landschaft. */
  function umzug() {
    const d = load(ALT);
    if (!d || typeof d.m !== 'string' || d.m.length !== 76 * 58 || !Array.isArray(d.top) || d.top.length !== 76) return;
    frisch(d.mode === 'kreativ' ? 'kreativ' : 'überleben', SPRACHE.t('Meine Welt'));
    uebernimm(altText(d.m), d.top, 76);
    hausWeg();
    const p = Array.isArray(d.p) ? d.p : [38, 15];
    uebernehmen({ ...alterStand(d), p: [p[0] - 38, p[1] + ALTY, HERZEN] });
    for (const n of Object.keys(MC.g.inv)) MC.figur.leiste(+n);
    MC.g.day = zahl(d.day, 0, 1, 0.2);
    for (let i = 0; i < 60 && hits(MC.g.p.x, MC.g.p.y); i++) MC.g.p.y--;
    if (store())
      try {
        localStorage.removeItem(ALT);
      } catch (e) {}
  }
  return { start, welten, echt, uebernehmen, frisch, oeffne, lies, store, alterStand, umzug };
})();
