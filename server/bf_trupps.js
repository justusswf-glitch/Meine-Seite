'use strict';
/* Battlefront online: Halle und Trupps. Ein Trupp hat bis zu drei Plätze: 0 ist das Geschütz in der Mitte, 1 und 2 sind
   die Bunker. Der Code ist das Einzige, was man zum Beitreten braucht. Läuft nur auf dem Server. */
SV.bf_trupps = (() => {
  const { leute, UNFUG, uhr, sag, ganz, eigen, vorrat } = SV.leitung;
  const { KARTEN, FAEH } = BF.werte;
  const TRUPPS = 10,
    STELLUNGEN = 4,
    PLAETZE = 3,
    ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
    B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const trupps = new Map(),
    stellungen = new Set(),
    inHalle = new Set(),
    geheim = new Map(),
    SPAET = new Set(['z', 'f', 'rs', 'r', 'rx', 'k', 'e', 'a', 'v', 'w', 'nl', 'neu']);
  let halleNeu = false, halleT = 0;
  const laufen = () => [...stellungen].filter(s => !s.aus).length;
  // keine Namen: nur Code, wie viele, wie schwer
  const halleListe = () =>
    [...trupps.values()].filter(t => t.of && t.mit.length < PLAETZE).map(t => [t.code, t.mit.length, t.lv()]);
  function zurHalle(p, f) {
    p.trupp = null;
    p.spiel = null;
    p.sitz = -1;
    p.bereit = false;
    p.hSeit = uhr();
    inHalle.add(p);
    sag(p, 'halle', halleListe());
    if (f) sag(p, 'fehler', f);
  }
  function neuerCode() {
    for (let i = 0; i < 40; i++) {
      const z = wirt.zufall(8);
      let c = '';
      for (let j = 0; j < 4; j++) c += ZEICHEN[B64.indexOf(z[j]) % 32];
      if (!trupps.has(c) && ![...stellungen].some(s => s.code === c)) return c;
    }
    return null;
  }
  function neuTrupp(code, of, an) {
    const t = {
      code,
      of: !!of,
      an,
      mit: [],
      seit: uhr(),
      erst: 0,
      start: 0,
      voll: 0,
      bann: new Set(),
      // gespielt wird der Durchschnitt
      lv() {
        const l = this.mit.filter(p => p.bereit);
        return l.length ? Math.round(l.reduce((s, p) => s + p.lv, 0) / l.length) : 1;
      },
      // ein Wunsch wird ausgelost
      karte() {
        const l = this.mit.filter(p => p.bereit && p.karte >= 0).map(p => p.karte);
        return l.length ? l[Math.floor(Math.random() * l.length)] : Math.floor(Math.random() * KARTEN.length);
      },
    };
    trupps.set(code, t);
    halleNeu = true;
    return t;
  }
  function truppRein(t, p) {
    inHalle.delete(p);
    p.trupp = t;
    p.bereit = false;
    p.lv = 1;
    p.fa = 0;
    p.karte = -1;
    p.name = eigen(p.roh, t.mit);
    t.mit.push(p);
    halleNeu = true;
    plan(t);
  }
  function truppRaus(t, p) {
    const i = t.mit.indexOf(p);
    p.trupp = null;
    p.bereit = false;
    if (i < 0) return;
    t.mit.splice(i, 1);
    halleNeu = true;
    if (!t.mit.length) {
      if (trupps.get(t.code) === t) trupps.delete(t.code);
      return;
    }
    plan(t);
  }
  /* Sind alle bereit, geht es nach 3 Sekunden los, spätestens eine halbe Minute nach dem Ersten. Wer zuerst da war,
     führt und sitzt in der Mitte. */
  function plan(t) {
    const l = t.mit,
      n = l.filter(p => p.bereit).length,
      j = uhr();
    if (!n) t.erst = t.start = 0;
    else {
      if (!t.erst) t.erst = j;
      const ende = t.erst + 30;
      t.start = n < l.length ? ende : Math.min(ende, t.start && t.start < ende ? t.start : j + 3);
    }
    const ps = l.map((p, i) => [i, p.name, p.konto ? 0 : 1, p.bereit ? 1 : 0]),
      s = t.start ? Math.max(0, Math.round((t.start - j) * 100) / 100) : null;
    for (const p of l.slice())
      if (p.trupp === t) sag(p, 'trupp', { c: t.code, ps, du: l.indexOf(p), lf: 0, of: t.of ? 1 : 0, s });
  }
  const lobby = {
    gruenden(p) {
      if (p.trupp) return;
      if (trupps.size >= TRUPPS)
        return sag(p, 'fehler', 'Gerade gibt es schon zehn Trupps. Versuch es gleich noch einmal.');
      if ([...trupps.values()].filter(t => t.an === p.an).length >= 2)
        return sag(p, 'fehler', 'Von deinem Anschluss gibt es schon zwei Trupps.');
      const c = neuerCode();
      if (!c) return sag(p, 'fehler', 'Gerade geht kein neuer Trupp. Versuch es gleich noch einmal.');
      truppRein(neuTrupp(c, false, p.an), p);
    },
    beitreten(p, c) {
      if (p.trupp) return;
      if (typeof c !== 'string' || !/^[A-HJ-NP-Z2-9]{4}$/.test(c))
        return sag(p, 'fehler', 'Der Code hat vier Zeichen.');
      // falsche Codes kosten mehr: Raten dauert so sehr lange
      const t = trupps.get(c);
      if (!t) {
        p.lobby.nimm(2);
        return sag(p, 'fehler', 'Diesen Trupp gibt es nicht. Prüf den Code.');
      }
      if (t.bann.has(p.id) || (p.konto && t.bann.has(p.konto.id)))
        return sag(p, 'fehler', 'In diesen Trupp kannst du nicht mehr.');
      if (t.mit.length >= PLAETZE) return sag(p, 'fehler', 'Der Trupp ist schon voll.');
      if (p.konto && t.mit.some(q => q.konto && q.konto.id === p.konto.id))
        return sag(p, 'fehler', 'Mit diesem Konto bist du schon in dem Trupp.');
      truppRein(t, p);
    },
    bereit(p, an, lv, fa = 0, ka = -1) {
      const t = p.trupp;
      if (!t) return;
      ganz(lv, 0, 2);
      p.fa = ganz(fa, 0, FAEH.length - 1);
      p.karte = ganz(ka, -1, KARTEN.length - 1);
      const b = !!an;
      if (p.bereit === b && p.lv === lv) return;
      p.bereit = b;
      p.lv = lv;
      halleNeu = true;
      plan(t);
    },
    oeffnen(p, an) {
      const t = p.trupp;
      if (!t || t.mit[0] !== p || t.of === !!an) return;
      t.of = !!an;
      halleNeu = true;
      plan(t);
    },
    entfernen(p, s) {
      const t = p.trupp;
      if (!t || t.mit[0] !== p) return;
      const q = t.mit[ganz(s, 1, PLAETZE - 1)];
      if (!q) return;
      t.bann.add(q.id);
      if (q.konto) t.bann.add(q.konto.id);
      truppRaus(t, q);
      zurHalle(q, 'Du wurdest aus dem Trupp genommen.');
    },
    verlassen(p) {
      const t = p.trupp;
      if (!t) return;
      truppRaus(t, p);
      zurHalle(p);
    },
  };
  function los(t) {
    if (laufen() >= STELLUNGEN) {
      if (!t.voll) {
        t.voll = 1;
        for (const p of t.mit.slice())
          sag(p, 'fehler', 'Gerade laufen schon vier Koop-Runden. Es geht los, sobald eine fertig ist.');
      }
      return;
    }
    trupps.delete(t.code);
    halleNeu = true;
    const lv = t.lv(), karte = t.karte(), mit = t.mit.splice(0);
    for (const p of mit) p.trupp = null;
    try {
      stellungen.add(SV.bf_stellung.stellung(mit, lv, t.code, t.of, t.an, karte));
    } catch (e) {
      wirt.log('Koop-Start ging nicht: ' + e + ' ' + String(e.stack).slice(0, 300));
      for (const p of mit) if (leute.has(p.nr)) zurHalle(p, 'Der Start ging schief. Versucht es noch einmal.');
    }
  }

  const bf = {
    voll: false,
    rein(p, modus, a, b) {
      p.roh = p.name;
      p.trupp = null;
      p.spiel = null;
      p.sitz = -1;
      p.ort = bf;
      p.lobby = vorrat(6, 2);
      if (modus === 'zurueck') {
        p.touch = !!b;
        const z = typeof a === 'string' && a.length < 40 && geheim.get(a);
        if (z && !z.s.aus && z.s.zurueck(p, z.i)) return;
        wirt.trenne(p.nr, 4004);
        return;
      }
      if (modus !== 'halle') throw UNFUG;
      p.touch = !!a;
      zurHalle(p);
    },
    raus(p) {
      inHalle.delete(p);
      if (p.trupp) truppRaus(p.trupp, p);
      if (p.spiel) p.spiel.raus(p);
    },
    // SPAET: Nachrichten aus einer Runde, die eben zu Ende ging
    text(p, art, ...m) {
      if (p.spiel) return p.spiel.text(p, art, ...m);
      if (SPAET.has(art)) return;
      if (!Object.hasOwn(lobby, art)) throw UNFUG;
      if (p.lobby.nimm()) lobby[art](p, ...m);
    },
    takt(dt, T) {
      for (const t of [...trupps.values()]) if (t.start && T >= t.start) los(t);
      for (const s of [...stellungen]) s.takt(dt, T);
      // höchstens zweimal pro Sekunde
      if (halleNeu && T - halleT >= 0.5) {
        halleNeu = false;
        halleT = T;
        const l = halleListe();
        for (const p of [...inHalle]) sag(p, 'halle', l);
      }
    },
    pflege() {
      const j = uhr();
      for (const t of [...trupps.values()])
        if (j - t.seit > 600) {
          for (const p of t.mit.slice()) {
            truppRaus(t, p);
            zurHalle(p, 'Der Trupp hat zehn Minuten gewartet und wurde geschlossen.');
          }
          trupps.delete(t.code);
          halleNeu = true;
        }
      for (const p of [...inHalle]) if (j - p.hSeit > 1200) wirt.trenne(p.nr, 4001);
      for (const s of [...stellungen]) s.pflege();
    },
    sichern() {},
  };
  return { TRUPPS, PLAETZE, trupps, stellungen, inHalle, geheim, zurHalle, neuTrupp, truppRein, bf };
})();
