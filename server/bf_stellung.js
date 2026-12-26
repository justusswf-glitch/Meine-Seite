'use strict';
/* Battlefront online: eine gemeinsame Stellung. Die Regeln aus spiele/bf/ rechnen hier. Der Browser sagt Schüsse
   voraus,
   der Server entscheidet und schickt 20-mal pro Sekunde, was ist. Läuft nur auf dem Server. */
SV.bf_stellung = (() => {
  const { UNFUG, uhr, sag, ganz, vorrat } = SV.leitung;
  const { TRUPPS, PLAETZE, trupps, stellungen, inHalle, geheim, zurHalle, neuTrupp, truppRein } = SV.bf_trupps;
  const B = Object.assign(
    {}, BF.werte, BF.stand, BF.geschuetz, BF.faehigkeiten, BF.wellen, BF.rueckblick, BF.verbesserungen, BF.tag,
    BF.nachricht
  );
  const EVK = Object.keys(B.EVT),
    PH = ['kampf', 'laden', 'wahl', 'aus'],
    R2 = v => Math.round(v * 100) / 100,
    R3 = v => Math.round(v * 1000) / 1000,
    MR = a => Math.round(a * 1000);
  /* Eine laufende Stellung. sitze[i]: Geschütz u, Verbindung p (null, solange jemand weg ist), Name, Konto, Geheimnis
     zum Wiederkommen */
  function stellung(mit, lv, code, of, an, karte) {
    const t0 = uhr(), seed = Math.floor(Math.random() * 4294967296), ev = [], sitze = [];
    const g = B.neuG({
      koop: true, fest: true, karte, lv, n: mit.length, seed, uhr: t0, Rh: zufall(saatAus(seed, 'h')),
    });
    let aus = 0, fehl = 0, laden = false, ende = -1, wahl = null, sendT = 0, still = t0;
    const stimmen = new Map();
    const hinein = () => {
        BF.g = g;
        BF.funk = funk;
      },
      an1 = (i, ...m) => {
        const x = sitze[i];
        if (x && x.p) sag(x.p, ...m);
      };
    const melde = {
      // was die Regeln melden, geht gesammelt mit dem nächsten Bild an alle
      n: e => ev.push(['n', ...B.nE(e)]),
      fs: b => ev.push(['fs', ...B.nF(b)]),
      h: e =>
        ev.push(
          e.type === 'festung'
            ? ['h', e.id, e.hp, e.cores.slice()]
            : ['h', e.id, e.type === 'boss' ? e.cores.slice() : e.hp]
        ),
      x: (e, w, p) => ev.push(['x', e.id, w, p]),
      kn: c => ev.push(['kn', ...B.nK(c)]),
      bz: (a, b) => ev.push(['bz', Math.round(a.x), Math.round(a.y), Math.round(b.x), Math.round(b.y)]),
      bt: (o, hp) => ev.push(['bt', o.type ? 2 : 'Y' in o ? 0 : 1, o.id, R2(hp), Math.round(o.x)]),
      fw: (f, w) => ev.push(['fw', f.id, w]),
      kw: (c, w) => ev.push(['kw', c.id, w]),
      sw: (o, w, p) => ev.push(['sw', o.id, w, p]),
      heiss: u => an1(u.seat, 'tu', B.tuDaten(u)),
      kalt: u => an1(u.seat, 'tu', B.tuDaten(u)),
      rg: (u, a, n) => ev.push(['rg', u.seat, MR(a), n]),
      emp: u => ev.push(['emp', u ? u.seat : -1]),
      hilfe: (u, auto) => ev.push(['hilfe', u ? u.seat : -1, auto, R3(g.uhr)]),
      hl: (o, p) => ev.push(['hl', Math.round(o.x), Math.round(o.y), Math.round(p.x), Math.round(p.y)]),
      fa: (u, w) => ev.push(['fa', ...B.nW(w)]),
      rf: (o, e) => ev.push(['rf', Math.round(o.x), ...(e ? [Math.round(e.x), Math.round(e.y)] : [])]),
      rep: (e, z) => ev.push(['rep', Math.round(e.x), Math.round(e.y), Math.round(z.x), Math.round(z.y)]),
      welle: (n, e, b, w) => ev.push(['welle', n, e, b, w]),
      sn: o => ev.push(['sn', ...B.nS(o)]),
      rueck: () => ev.push(['rueck']),
      kr: (x, y) => ev.push(['kr', Math.round(x), Math.round(y)]),
      fd: o => ev.push(['fd', Math.round(o.x)]),
      not: () => ev.push(['not']),
      tu: u => an1(u.seat, 'tu', B.tuDaten(u)),
      unb: x => ev.push(['unb', x]),
      laden: () => {
        laden = true;
      },
      ende: w => {
        ende = w;
      },
    };
    const funk = (k, ...a) => {
      if (Object.hasOwn(melde, k)) melde[k](...a);
    };
    const noch = () => g.q.filter(x => x[1] !== 'stein').length + g.en.filter(e => !e.weg).length;
    const shopDaten = i => [wahl.ids.get(i), R3(wahl.bis), wahl.n, wahl.vor, g.mods, g.unbW || 0, sitze[i].u.wurf];
    const daten = (i, zurueck) => ({
      lv: g.lv,
      ps: sitze.map((x, j) => [j, x.name, x.konto ? 0 : 1]),
      w: g.wave,
      T: R3(g.uhr),
      tau: R3(g.tau),
      hp: R2(g.hp),
      em: R2(g.empMax),
      e: R2(g.emp),
      zl: R2(g.zl),
      ev: g.ev,
      boss: g.boss,
      ph: g.phase,
      ka: g.karte,
      wi: g.wind,
      ku: R2(g.kup),
      wk: g.wirk.map(B.nW),
      bm: g.mods,
      hd: g.hilfeDa ? 1 : 0,
      tu: g.tu.map(B.tuDaten),
      en: g.en.filter(e => !e.tot).map(B.nE),
      foe: g.foe.filter(b => !b.dead).map(B.nF),
      kap: g.kap.filter(c => !c.dead).map(B.nK),
      st: g.stein.filter(o => !o.dead).map(B.nS),
      hi: g.hilfe ? R3(g.uhr - g.hilfe.t) : 0,
      shop: wahl && wahl.ids.has(i) ? shopDaten(i) : null,
      sitz: i,
      geheim: sitze[i].geheim,
      team: g.score,
      noch: noch(),
      zurueck: !!zurueck,
    });
    function setze(p, i, zurueck) {
      const x = sitze[i];
      x.p = p;
      x.weg = 0;
      x.zahl = null;
      x.u.aktiv = true;
      x.u.touch = !!p.touch;
      inHalle.delete(p);
      p.trupp = null;
      p.spiel = s;
      p.sitz = i;
      Object.assign(p, {
        sah: new Map(), lastT: 0, ab: ev.length, feu: vorrat(40, 26), ziel: vorrat(24, 14), tun: vorrat(8, 3),
      });
      sag(p, 'start', daten(i, zurueck));
    }
    /* Zeit, die der Browser mitschickt: höchstens LAG zurück und kaum voraus, und nie früher als seine letzte */
    const zeit = (p, t) => {
      let T = ganz(t, 0, 1e15) / 1000;
      T = clamp(T, g.uhr - B.LAG, g.uhr + 0.05);
      if (T < p.lastT) T = p.lastT;
      p.lastT = T;
      return T;
    };
    const winkel = a => clamp(ganz(a, -3200, 3200) / 1000, -B.STEIL, B.STEIL);
    const tut = {
      z(p, u, a) {
        if (p.ziel.nimm()) u.a = winkel(a);
      },
      f(p, u, a, t, seq) {
        ganz(seq, 0, 1e6);
        const w = winkel(a), T = zeit(p, t), bs = g.phase === 'kampf' && p.feu.nimm() ? B.feuer(u, T, w) : null;
        if (!bs) {
          sag(p, 'nein', seq, B.tuDaten(u));
          return;
        }
        // Rückblick: trifft, was der Schütze gesehen hat
        B.rueck(bs, T - B.BLICK);
        ev.push(['sh', u.seat, MR(w), (u.twin ? 1 : 0) | (T < u.dreiBis ? 2 : 0)]);
      },
      rs(p, u, t) {
        if (!B.railAn(u, zeit(p, t))) sag(p, 'tu', B.tuDaten(u));
      },
      r(p, u, a, t) {
        const w = winkel(a), T = zeit(p, t), q = B.railLos(u, T, w);
        if (q < 0) {
          sag(p, 'tu', B.tuDaten(u));
          return;
        }
        B.railDamals(u, w, q, T - B.BLICK);
      },
      rx(p, u) {
        u.rq = -1;
      },
      k(p, u, t) {
        if (!B.kuehl(u, zeit(p, t))) sag(p, 'tu', B.tuDaten(u));
      },
      e(p, u) {
        if (p.tun.nimm()) B.emp(u);
      },
      a(p, u, x, y) {
        ganz(x, -2000, 3000);
        ganz(y, -2000, 3000);
        if (p.tun.nimm()) B.faehig(u, x, y);
      },
      v(p, u) {
        if (!p.tun.nimm() || !g.hilfeDa || g.hilfe) return;
        const da = sitze.filter(x => x.p).length,
          j = g.uhr;
        stimmen.set(u.seat, j); // zu dritt rufen zwei die Verstärkung
        const n = [...stimmen.values()].filter(z => j - z < 3).length;
        if (da < 3 || n >= 2) {
          stimmen.clear();
          B.hilfe(u, false);
        } else ev.push(['hd', n]);
      },
      w(p, u, n, k) {
        ganz(n, 0, 1e4);
        ganz(k, 0, 9);
        if (wahl && n === wahl.n) waehle(u.seat, k);
      },
      // neu auslosen
      nl(p, u, n) {
        ganz(n, 0, 1e4);
        const i = u.seat;
        if (!wahl || n !== wahl.n || !p.tun.nimm()) return;
        const l = B.neuLos(u, wahl.ids.get(i), wahl.ohne);
        if (l) {
          wahl.ids.set(i, l);
          an1(i, 'shop', ...shopDaten(i));
        }
      },
    };
    /* Nach einer Welle: jeder bekommt sein eigenes Angebot. Weiter geht es, wenn alle gewählt haben, spätestens nach 20
       Sekunden. */
    function shop() {
      g.phase = 'wahl';
      wahl = {
        n: g.wave, bis: g.uhr + 20, ids: new Map(), ohne: new Set(), fertig: new Set(), vor: B.vorschau(g.wave + 1),
      };
      for (const x of sitze) if (x.p) angebot(x.u.seat);
      for (const i of [...wahl.ids.keys()]) an1(i, 'shop', ...shopDaten(i));
      wartet();
      if (!wahl.ids.size) weiter();
    }
    const angebot = i => {
      const l = B.angebot(sitze[i].u, wahl.ohne);
      if (l && l.length) wahl.ids.set(i, l);
    };
    const wartet = () => {
      if (!wahl) return;
      const l = [...wahl.ids.keys()];
      for (const x of sitze.slice()) if (x.p) sag(x.p, 'wahl', l);
    };
    function waehle(i, k) {
      const l = wahl.ids.get(i);
      if (!l || !l[k]) return;
      wahl.ids.delete(i);
      wahl.fertig.add(i);
      B.nimm(sitze[i].u, l[k]);
      an1(i, 'tu', B.tuDaten(sitze[i].u));
      wartet();
      if (!wahl.ids.size) weiter();
    }
    function weiter() {
      // wer nicht wählt, bekommt die erste Karte
      if (!wahl) return;
      for (const [i, l] of [...wahl.ids]) {
        wahl.ids.delete(i);
        B.nimm(sitze[i].u, l[0]);
        an1(i, 'tu', B.tuDaten(sitze[i].u));
      }
      wahl = null;
      hinein();
      // so viele Gegner, wie gerade mitspielen
      g.n = Math.max(1, sitze.filter(x => x.p).length);
      B.welle();
    }
    function nachher() {
      if (ende >= 0 || g.aus) schluss();
      else if (laden) {
        laden = false;
        shop();
      }
    }
    /* Ein Bild für jeden: Gegner mit Ort, und was sich sonst an ihnen geändert hat, nur wenn es neu ist */
    function bild() {
      const b = [
        R2(g.hp), R2(g.emp), R2(g.zl), R2(g.empMax), noch(), g.score, g.hilfeDa ? 1 : 0, g.wave, EVK.indexOf(g.ev),
        PH.indexOf(g.phase), R2(g.kup),
      ];
      const tus = g.tu.map(u => [
          u.seat, MR(u.a), u.score, Math.round(u.combo * 4), Math.round(u.heat * 100), u.hotBis ? 1 : 0,
          u.aktiv ? 1 : 0, u.rq >= 0 ? 1 : 0, u.gatling ? 1 : 0, Math.max(0, R2(u.fBis - g.uhr)), u.fa,
        ]),
        roh = ev.splice(0),
        T = R3(g.uhr),
        tau = R3(g.tau);
      for (const x of sitze.slice()) {
        const p = x.p;
        if (!p) continue;
        const en = [];
        for (const e of g.en) {
          if (e.tot) continue;
          const z = [e.id, Math.round(e.x), Math.round(e.y)],
            k = [Math.round(e.z * 100), Math.round(e.a * 50) * 20, B.bits(e)];
          if (e.u !== undefined) k.push(Math.round(e.u * 100));
          const ks = k.join();
          if (p.sah.get(e.id) !== ks) {
            p.sah.set(e.id, ks);
            z.push(...k);
          }
          en.push(z);
        }
        if (p.sah.size > 2 * g.en.length + 40) {
          const da = new Set(g.en.map(e => e.id));
          for (const id of [...p.sah.keys()]) if (!da.has(id)) p.sah.delete(id);
        }
        const ab = p.ab;
        p.ab = 0;
        sag(p, 't', T, tau, b, en, tus, ab ? roh.slice(ab) : roh);
      }
    }
    // wer geht, nimmt den Stand von diesem Moment mit (x.zahl)
    const stand = x => ({ ...B.zahlen(g, x.u), unb: g.unb });
    /* Gutschrift für ein Konto: jeder Platz einmal, mit seinen eigenen Zahlen, ab 10 eigenen Treffern */
    function gutschrift(i) {
      const x = sitze[i];
      if (x.gez) return;
      x.gez = true;
      x.zaehlt = false;
      const u = x.u;
      if (!x.konto || u.hits < 10 || typeof konten === 'undefined') return;
      const r = {
        zeit: Math.round((x.p || !x.weg ? uhr() : x.weg) - x.t0), lv: g.lv, welle: x.p || !x.weg ? g.wave : x.welle,
        punkte: u.score, abschuesse: u.kills, schuesse: u.shots, treffer: u.hits, ...(x.zahl || stand(x)),
        rail: u.rail, kapseln: u.kap, gatling: u.gatling ? 1 : 0, koop: 1,
      };
      try {
        x.zaehlt = !!konten.online(x.konto.id, 'bf', r);
      } catch (e) {
        wirt.log('Koop-Gutschrift ging nicht: ' + e);
      }
    }
    function schluss() {
      if (aus) return;
      aus = uhr();
      hinein();
      if (!g.aus) {
        g.aus = true;
        g.phase = 'aus';
      }
      wahl = null;
      const sieg = ende === 1 || g.fertig;
      sitze.forEach((x, i) => gutschrift(i));
      try {
        bild();
      } catch (e) {
        // nach einer Panne kann auch das letzte Bild scheitern, das Ergebnis kommt trotzdem
        wirt.log('Letztes Bild im Battlefront-Koop ging nicht: ' + e);
      }
      const ps = sitze.map((x, i) => [i, x.name, x.u.score, x.u.kills, x.u.shots, x.u.hits]);
      for (const x of sitze.slice())
        if (x.p)
          sag(x.p, 'ende', {
            sieg: sieg ? 1 : 0, w: g.wave, team: g.score, ps, zaehlt: x.zaehlt ? 1 : 0, r: B.zahlen(g, x.u),
          });
      wirt.log(
        `Battlefront-Koop vorbei: Welle ${g.wave}, ${sitze.length} ${sitze.length === 1 ? 'Platz' : 'Plätze'}, ${Math.round(aus - t0)} s`
      );
    }
    function panne(e) {
      wirt.log('Fehler im Battlefront-Koop: ' + e + ' ' + String(e && e.stack).slice(0, 300));
      if (++fehl >= 3 && !aus) {
        wirt.log('Koop-Runde nach drei Fehlern beendet');
        try {
          schluss();
        } catch (e2) {
          aus = uhr();
        }
      }
    }
    /* Nach dem Ende: zurück in den Trupp mit demselben Code */
    function nochmal(p) {
      const x = sitze[p.sitz];
      if (x && x.p === p) x.p = null;
      p.spiel = null;
      p.sitz = -1;
      let t = trupps.get(code);
      if (
        t &&
        t.mit.length < PLAETZE &&
        !t.bann.has(p.id) &&
        !(p.konto && t.mit.some(q => q.konto && q.konto.id === p.konto.id))
      ) {
        truppRein(t, p);
        return;
      }
      if (!t && trupps.size < TRUPPS) {
        truppRein(neuTrupp(code, of, an), p);
        return;
      }
      zurHalle(p, 'In den alten Trupp geht es gerade nicht. Gründe einen neuen oder tritt einem bei.');
    }
    const s = {
      code,
      get aus() {
        return aus;
      },
      zurueck(p, i) {
        const x = sitze[i];
        if (!x || aus || x.gez) return false;
        // die alte Verbindung hängt noch: die neue übernimmt
        if (x.p && x.p !== p) {
          const alt = x.p;
          x.p = null;
          alt.spiel = null;
          alt.sitz = -1;
          wirt.trenne(alt.nr, 4001);
        }
        // kommt während der Auswahl zurück: bekommt noch ein Angebot
        if (wahl && !wahl.ids.has(i) && !wahl.fertig.has(i)) {
          hinein();
          angebot(i);
        }
        ev.push(['weg', i, 1]);
        setze(p, i, true);
        return true;
      },
      raus(p) {
        const i = p.sitz, x = sitze[i];
        p.spiel = null;
        p.sitz = -1;
        if (!x || x.p !== p) return;
        x.p = null;
        if (aus) return;
        // der Platz bleibt eine Minute frei
        x.weg = uhr();
        x.welle = g.wave;
        x.zahl = stand(x);
        x.u.aktiv = false;
        x.u.rq = -1;
        x.u.feuer = false;
        ev.push(['weg', i, 0]);
      },
      text(p, art, ...m) {
        const x = sitze[p.sitz];
        if (!x || x.p !== p) return;
        if (art === 'neu') {
          if (aus) nochmal(p);
          return;
        }
        if (aus) return;
        if (!Object.hasOwn(tut, art)) throw UNFUG;
        still = uhr();
        hinein();
        try {
          tut[art](p, x.u, ...m);
          nachher();
        } catch (e) {
          if (e === UNFUG) throw e;
          panne(e);
        }
      },
      takt(dt, T) {
        if (aus) return;
        hinein();
        try {
          let d = T - g.uhr;
          if (d > 0.1) {
            g.uhr = T - 0.1;
            d = 0.1;
          }
          if (d <= 0) return; // die Uhr der Regeln bleibt bei der des Servers
          B.schritt(d);
          B.merke(g.uhr);
          nachher();
          if (aus) return;
          if (wahl && (g.uhr >= wahl.bis || [...wahl.ids.keys()].every(i => !sitze[i].p))) weiter();
          if ((sendT -= d) <= 0) {
            sendT += 0.05;
            if (sendT < 0) sendT = 0;
            bild();
          }
        } catch (e) {
          panne(e);
        }
      },
      pflege() {
        const j = uhr();
        if (aus) {
          if (sitze.every(x => !x.p) || j - aus > 900) {
            for (const x of sitze.slice()) if (x.p) wirt.trenne(x.p.nr, 4001);
            stellungen.delete(s);
            for (const x of sitze) geheim.delete(x.geheim);
          }
          return;
        }
        sitze.forEach((x, i) => {
          if (!x.p && x.weg && j - x.weg > 60 && !x.gez) {
            gutschrift(i);
            geheim.delete(x.geheim);
          }
        });
        // niemand mehr da, oder eine Minute lang keiner am Geschütz
        if (sitze.every(x => x.p === null && x.gez) || j - still > 60) schluss();
      },
    };
    mit.forEach((p, i) => {
      const x = {
        u: B.neuTu(i, { touch: !!p.touch, fa: p.fa }), p: null, name: p.name, konto: p.konto, geheim: wirt.zufall(16),
        weg: 0, t0, gez: false, zaehlt: false, welle: 0,
      };
      g.tu.push(x.u);
      sitze.push(x);
      geheim.set(x.geheim, { s, i });
    });
    hinein();
    B.welle();
    sitze.forEach((x, i) => setze(mit[i], i, false));
    return s;
  }
  return { stellung };
})();
