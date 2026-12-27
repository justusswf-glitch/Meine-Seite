'use strict';
/* „Letzte Insel“ online: eine laufende Runde. Die Regeln aus spiele/fn/ rechnen hier, die Browser zeigen es nur.
   Läuft nur auf dem Server. */
SV.fn_runde = (() => {
  const { UNFUG, uhr, rund, sag, alle, ganz, zaehle, vorrat } = SV.leitung;
  const { halt, stelle, gehe, gehe3, knapp } = SV.fn_bewegung;
  const { PLATZ, runden } = SV.fn_warteraum;
  // F: alle Regeln in einem Objekt, jeder Name kommt nur einmal vor. F3: was mit Höhe anders ist
  const F = Object.assign({}, FN.werte, FN.gelaende, FN.leute, FN.bauen, FN.bewegung, FN.beute, FN.schuss, FN.insel, FN.runde),
    F3 = FN.hoehe,
    SICHT = 1100,
    SICHT3 = 1500,
    G = Math.round,
    W = a => G((((a % TAU) + TAU) % TAU) * 1000),
    art = k => F.WK.indexOf(k),
    TEILE = Object.keys(F.BAU);
  /* Eine Runde. ps sind die Verbindungen, p.e ist die Figur dazu, p.auge die, der jemand nach dem Ausscheiden zuschaut.
     raum ist der Warteraum, aus dem sie kommen, dorthin geht es danach zurück. m: Teamgröße, ohne: ohne Bauen,
     d3: dieselbe Runde in 3D. Dann rechnen die Regeln aus 3d/hoehe.js mit: Jede Stelle hat eine Höhe, Schüsse eine
     Neigung. */
  function insel(leute_, lv, leer, raum) {
    const { m: M, d3, ohne } = raum,
      ps = new Set(leute_),
      saat = Math.floor(Math.random() * 2 ** 31),
      a = rnd(0, TAU),
      q = rnd(-600, 600),
      t0 = uhr(),
      I = F.saat(saat, F.island),
      quer = F.quer(I);
    F.runde(I, F.LV[lv], !ohne, a, q);
    const { g } = FN;
    g.mode = 'run';
    g.tg = M;
    g.d3 = d3 ? 1 : 0;
    g.fly.t = -1.5;
    g.st.wait += 5;
    const nach = new Map(), fuell = [];
    for (const p of ps) nach.set(p.tm, [...(nach.get(p.tm) || []), p]);
    // Teams ohne Lücken neu nummeriert
    for (const t of [...nach.keys()].sort((x, y) => x - y)) {
      const T = F.team(
        nach.get(t).map(p => (p.e = F.person(p.name, F.COL[p.c], { f: p.c, mensch: true, wait: true, iv: 0, wer: p })))
      );
      g.all.push(...T.ms);
      fuell[T.id] = !leer.has(t);
    }
    F.aufstellen(fuell, F.ALLE, G(560 * F.LV[lv].boss * (1 + 0.15 * (ps.size - 1))));
    let aus = 0, war = false, schritte = 0;
    const kr = () => F.KR.map(k => rund(g.st[k] || 0)),
      an = (e, ...m) => {
        if (e.wer && ps.has(e.wer)) sag(e.wer, ...m);
      },
      blick = p => p.auge || p.e;
    const nah = (o, R, m, ausser) => {
      const s = JSON.stringify(m);
      for (const p of ps) if (p !== ausser && dist(blick(p), o) < R) wirt.sende(p.nr, s);
    };
    const hp = v => Math.max(0, Math.ceil(v * 10) / 10),
      lebende = () => g.all.filter(e => !e.dead);
    const waffen = (e, rel) => {
      // wahl: das soll der Browser in die Hand nehmen (pickup)
      const i = e.wahl ?? (e.i !== e.iv ? e.i : -1);
      e.iv = e.i;
      e.wahl = null;
      an(
        e,
        'waf',
        i,
        e.w.map(w => (w ? [art(w.k), w.r, w.m] : 0)),
        ...(rel == null ? [] : [G(Math.max(0, rel) * 100)])
      );
    };
    /* Wem schaut p als Nächstes zu: erst dem eigenen Team, dann dem, der einen erwischt hat, dann anderen Menschen */
    const naechster = (e, p) => {
      const l = lebende().filter(x => !x.wait),
        T = l.filter(x => x.tm === p.e.tm && x !== p.e),
        k = e && e.last,
        m = l.filter(x => x.mensch),
        w = T.length ? T : k && !k.npc && l.includes(k) ? [k] : m.length ? m : l;
      return w.length ? w[(w.indexOf(e) + 1) % w.length] : null;
    };
    const fertig = (e, platz) => {
      if (e.fertig || !e.wer || !ps.has(e.wer)) return;
      e.fertig = 1;
      an(e, 'ende', platz, e.k, blick(e.wer).id);
      zaehle(e.wer, 'fn', {
        m: M, platz, von: g.teams.length, lv, k: e.k || 0, dmg: Math.round(e.dmg || 0),
        boss: g.boss.dead && g.boss.last === e ? 1 : 0, truhen: e.truhen || 0, hilfen: e.hilfen || 0,
        zeit: Math.round(uhr() - t0), on: 1,
      });
    };
    const schluss = () => {
      aus = uhr();
      const W = g.teams.filter(t => !t.aus),
        w = W.length === 1 ? W[0] : null;
      for (const p of ps) {
        const T = g.teams[p.e.tm];
        fertig(p.e, T.aus ? T.place : T === w ? 1 : W.length);
      }
      for (const p of ps) if (!w || p.e.tm !== w.id) sag(p, 'aus', w ? w.ms[0].id : -1);
      raum.plan();
    };
    const melde = {
      // was die Regeln melden, geht an alle, die es sehen oder hören können
      f(e, x, y, z, k, r, q, w) {
        const kopf = d3
          ? [G(x), G(y), G(z * 100), W(e.a), G(clamp(e.pt || 0, -1.4, 1.4) * 1000)]
          : [G(x), G(y), W(e.a)];
        nah({ x, y }, F.WP[k].rng + 750, ['f', e.id, ...kopf, art(k), r, G(q * 1000), G(w * 1000)], e.wer);
      },
      it(o) {
        alle(ps, ['it', o.id, G(o.x), G(o.y), G(F.liegt(o) * 100), o.k, ...(o.k === 'w' ? [art(o.w.k), o.w.r, o.w.m] : [o.big ? 1 : 0])]);
      },
      nimm(e, o) {
        if (o.k === 'w') waffen(e);
        an(e, 'iw', o.id, 1);
        alle(ps, ['iw', o.id], e.wer);
      },
      br(l) {
        alle(ps, ['br', ...l.map(o => o.id)]);
      },
      geheilt: e => waffen(e),
      fa(o) {
        alle(ps, ['fa', o.id]);
      },
      ho(e, b) {
        nah(b, 600, ['ho', e.id, b.id], e.wer);
      },
      wa(o) {
        o.ab = uhr();
        alle(ps, ['wa', o.id, TEILE.indexOf(o.t), (o.x * 2) / F.FELD, (o.y * 2) / F.FELD, o.z0, o.d]);
      },
      tu(c) {
        alle(ps, ['tu', c.id]);
      },
      tr(e, d, by, x, y, hoch, blau, glas) {
        // auf ein Zehntel genau, denn der Browser zählt die Kugeln eines Schusses zusammen
        const f = (hoch ? 1 : 0) | (blau ? 2 : 0) | (glas ? 4 : 0), D = Math.max(1, G(d * 10)) / 10;
        if (by) an(by, 'tr', e.id, D, G(x), G(y), f);
        an(e, 'au', D, G(x), G(y), f, by ? by.id : -1, hp(e.hp), hp(e.sh), hp(e.zs));
      },
      zap(e, d) {
        an(e, 'zap', d, hp(e.hp));
      },
      st() {
        alle(ps, ['st', ...kr()]);
      },
      raus(e, by) {
        alle(ps, ['raus', e.id, e.weg ? -2 : by ? by.id : -1, lebende().length]);
      },
      platz(e, T) {
        for (const p of ps)
          if (p.auge === e || p.e === e) {
            p.auge = naechster(e, p);
            if (p.e !== e && p.auge) sag(p, 'auge', p.auge.id);
          }
        // raus, aber das Team lebt: zuschauen
        if (T.aus) {
          for (const x of T.ms) if (x.dead) fertig(x, T.place);
        } else if (e.wer && ps.has(e.wer)) an(e, 'tot', blick(e.wer).id);
        if (!aus && (g.teams.filter(t => !t.aus).length < 2 || !g.all.some(x => x.mensch && !x.dead))) schluss();
      },
      nieder(e, by) {
        alle(ps, ['nieder', e.id, by ? by.id : -1]);
      },
      auf(e, by) {
        alle(ps, ['auf', e.id, by.id]);
      },
      wach(e) {
        nah(e, 1600, ['wach']);
      },
      wut(e, neu) {
        alle(ps, ['wut', neu.map(n => [G(n.x), G(n.y)])]);
      },
      kranz(e, a) {
        nah(e, 1600, ['kranz', W(a)]);
      },
      zo(e, d, zs, art) {
        nah(e, 1600, [
          'zo', G(d * 100), zs.map(z => [z.k === 'blitz' ? 1 : 0, G(z.x), G(z.y), z.r, G(z.l * 100)]),
          ...(art === 'salve' ? [1] : []),
        ]);
      },
      stoss(e, x, y) {
        e.wer.weg.v += 130;
        e.wer.tst = uhr();
        an(e, 'stoss', G(x), G(y));
      },
    };
    // was hier fehlt, zeigt jeder Browser von selbst
    const funk = (art, ...m) => melde[art] && melde[art](...m),
      hinein = () => {
        FN.g = g;
        FN.funk = funk;
        if (d3) g.raum = F3.raum;
      };
    const ab = e => {
      const P = g.plane;
      e.wait = false;
      e.a = P.a;
      e.wer.flug = vorrat(260, 660);
      if (d3) {
        F3.ab3(e, P.x, P.y);
        e.dauer = F3.LUFTMAX;
        e.wer.tAb = uhr();
      } else {
        e.x = P.x;
        e.y = P.y;
        e.air = e.dauer = 4.2;
      }
    };
    /* Ein Schuss. da: Die Figur darf dort stehen, wo sie schoss. T: wann er beim Schützen fiel, k: die Waffe, q und w:
       Weite und Richtung der Abweichung in Tausendsteln. Weite, Magazin und Tempo prüft der Server, ein klein wenig zu
       früh ist erlaubt */
    const kann = e => e.w[e.i] && !(e.air > 0) && !e.down;
    const schuss = (e, da, T, k, q, w) => {
      ganz(T, 0, 1e15);
      ganz(k, 0, F.WK.length - 1);
      ganz(q, 0, 2000);
      ganz(w, 0, 6284);
      if (e.dead || e.down) return;
      knapp(e);
      const W = e.w[e.i],
        K = F.WP[W.k];
      // der Browser schießt noch, hier ist aber schon Heilung in der Hand
      if (!K) {
        waffen(e, e.rel || 0);
        return;
      }
      const [lo, hi] = F.grenzen(K);
      if (K.einzeln && W.m > 0) e.rel = 0;
      // abgelehnt, oder der Schuss kam noch mit der alten Waffe: der Browser bekommt den echten Stand
      if (
        !da ||
        F.voll(e) ||
        k !== art(W.k) ||
        q < Math.floor(lo * 1000) ||
        q > Math.ceil(hi * 1000) ||
        e.rel > 0 ||
        W.m <= 0 ||
        e.cd > 0.09
      ) {
        waffen(e, e.rel || 0);
        return;
      }
      const vor = e.cd;
      F.feuer(e, q / 1000, w / 1000, clamp(uhr() - T / 1000, 0, 0.35));
      e.cd = 1 / K.rate + clamp(vor, -0.06, 0.09);
      // eben aufgewertet, und der Browser hat es noch nicht bestätigt: Die Patrone war noch aus dem alten Magazin
      if (g.time < W.neu) W.m++;
    };
    const tut3 = {
      // in 3D: Orte mit Höhe und Neigung
      p(p, e, x, y, z, a, pt, mv) {
        ganz(mv, 0, 19);
        if (e.air > 0) e.fs = mv & 2 ? 1 : 0;
        stelle(p, e, mv >> 2);
        gehe3(p, e, x, y, z, a, pt);
        e.mv = !!(mv & 1);
      },
      f(p, e, x, y, z, a, pt, ...m) {
        if (kann(e)) schuss(e, gehe3(p, e, x, y, z, a, pt), ...m);
      },
    };
    const tut = {
      // was die Spieler melden
      p(p, e, x, y, a, mv) {
        ganz(mv, 0, 19);
        stelle(p, e, mv >> 2);
        gehe(p, e, x, y, a);
        e.mv = !!(mv & 1);
      },
      f(p, e, x, y, a, ...m) {
        if (!kann(e)) return;
        gehe(p, e, x, y, a);
        schuss(e, true, ...m);
      },
      r(p, e) {
        F.lade(e);
      },
      v(p, e) {
        knapp(e);
        const W = e.w[e.i];
        if (W && F.HEIL[W.k] && !(e.air > 0) && !(e.rel > 0) && !e.down) F.heile(e, F.HEIL[W.k]);
      },
      i(p, e, i) {
        if (ganz(i, 0, F.PLAETZE - 1) === e.i) {
          if (e.w[i]) e.w[i].neu = 0;
          return;
        }
        knapp(e);
        F.wechsle(e, (e.iv = i));
      },
      e(p, e) {
        const o = e.offer;
        if (o && !o.gone && g.I.items.includes(o) && dist(o, e) < 60) {
          F.tausch(e, o);
          waffen(e);
        }
      },
      // Bauteil der Art t. x und y zählen halbe Felder: Ein Teil steht auf Feldmitten, eine Wand quer dazu auf der Grenze
      w(p, e, t, x, y, z, d) {
        const wand = !ganz(t, 0, 2), quer = ganz(d, 0, 3) % 2;
        if (!(ganz(x, -200, 200) % 2) !== (wand && !quer) || !(ganz(y, -200, 200) % 2) !== (wand && !!quer)) throw UNFUG;
        const q = F.teil(TEILE[t], (x * F.FELD) / 2, (y * F.FELD) / 2, ganz(z, -9, 99), d);
        if (e.air > 0 || !F.reicht(e, q)) return;
        if (e.bcd < 0.07) e.bcd = 0; // ein klein wenig zu früh ist erlaubt
        F.bauen(e, q);
      },
      // ob es klappt, prüfen die Regeln bei jedem Schritt
      hilf(p, e, id) {
        if (id === -1) {
          e.hilft = null;
          return;
        }
        const o = g.men[ganz(id, 0, 1e4)];
        e.hilft = o && F.freund(e, o) && o.down && !o.dead && !e.down ? o : null;
      },
      h(p, e, id) {
        const b = g.I.ob.find(o => o.id === ganz(id, 0, 1e9));
        if (
          b &&
          !(e.air > 0) &&
          !e.down &&
          F.hart(e, b) &&
          F.hitBox(b, e.x, e.y, 40) &&
          (!d3 || Math.abs(e.z - F3.mass(b, e.x, e.y).u) < 1.6) &&
          p.axt.nimm()
        )
          F.hacken(e, b);
      },
    };
    /* Wer verstummt, bleibt stehen. In der Luft sinkt er zu Boden, von einem Dach aus daneben. Fallschaden gibt es
       trotzdem */
    const verstummt = (p, T) => {
      const q = p.e;
      q.mv = false;
      q.hal = 0;
      q.vx = q.vy = 0;
      if (d3 && !q.wait && !q.dead && !(q.air > 0)) {
        const b = F3.boden(q.x, q.y, q.z);
        if (q.z > b + 0.05) {
          q.z = Math.max(b, q.z - 0.5);
          if (F3.tief3(q, q.x, q.y) > 2) F3.platz3(q, q.x, q.y);
          q.gr = q.z === F3.boden(q.x, q.y, q.z);
          const s = F.fallSchaden(p.zh - b);
          halt(p, b, T);
          if (s) F.hurt(q, s, null);
        }
      }
    };
    /* Was p gerade sieht: alle in der Nähe von o, was sich an ihnen geändert hat, und den eigenen Stand */
    const bild = (p, o, T) => {
      const oben = p.e.wait || p.e.air > 0, l = [], SI = d3 ? SICHT3 : SICHT;
      for (const e of g.men) {
        if (e === p.e || e.dead || e.wait) continue;
        const luft = e.air > 0, fr = e.tm === p.e.tm;
        if (
          !fr &&
          ((!(oben && luft) && Math.abs(e.x - o.x) + Math.abs(e.y - o.y) > SI * 1.5) || (!luft && dist(e, o) > SI))
        )
          continue; // das eigene Team sieht man immer
        const w = e.w[e.i],
          st =
            (e.mv ? 1 : 0) |
            (e.hit > 0 ? 2 : 0) |
            (e.crown ? 4 : 0) |
            (e.boss && e.q.on ? 8 : 0) |
            (luft ? 16 : 0) |
            (e.down ? 32 : 0) |
            (e.down && e.halt > 0 ? 64 : 0) |
            (F.haltung(e) << 8);
        let z;
        if (d3) {
          const u = luft ? clamp(1 - e.air / (e.dauer || 4.2), 0, 1) : 0,
            // Computer fliegen wie in 2D, die Höhe kommt aus der Flugzeit
            h = luft && !e.mensch ? lerp(F3.FLUGZ, F3.grund(e.x, e.y), u * (2 - u)) : e.z || 0;
          z = [
            e.id, G(e.x), G(e.y), G(h * 100), W(e.a), G(clamp(e.pt || 0, -1.4, 1.4) * 1000),
            st | (luft && (e.mensch ? e.fs : u > 0.5) ? 128 : 0),
          ];
        } else z = [e.id, G(e.x), G(e.y), W(e.a), st];
        const s = [Math.max(0, Math.ceil(e.hp)), Math.ceil(e.sh), w ? art(w.k) * 10 + w.r : -1];
        if (luft) z.push(G(e.air * 100), G((e.dauer || 4.2) * 100));
        if (p.sah.get(e.id) !== s.join()) {
          p.sah.set(e.id, s.join());
          z.push(...s);
        }
        l.push(z);
      }
      const ich = [hp(p.e.hp), hp(p.e.sh), p.e.wood, (p.e.down ? 1 : 0) | (p.e.down && p.e.halt > 0 ? 2 : 0), hp(p.e.zs)];
      if (p.e.dead || p.ich === ich.join()) sag(p, 't', rund(T), l);
      else {
        p.ich = ich.join();
        sag(p, 't', rund(T), l, ich);
      }
    };
    const r = {
      get n() {
        return ps.size;
      },
      get laeuft() {
        return !aus;
      },
      text(p, art, ...m) {
        if (art === 'neu') {
          if (raum.ps.size >= PLATZ) {
            wirt.trenne(p.nr, 4002);
            return;
          }
          r.raus(p);
          p.auge = p.e = null;
          raum.rein(p, p.lv);
          return;
        }
        const e = p.e;
        hinein();
        if (art === 'auge') {
          if (e.dead && !aus) {
            p.auge = naechster(p.auge, p);
            if (p.auge) sag(p, 'auge', p.auge.id);
          }
          return;
        }
        if (art === 'j') {
          if (e.wait && g.plane && F.inside(g.plane.x, g.plane.y, 1.12)) ab(e);
          return;
        }
        const T_ = d3 && Object.hasOwn(tut3, art) ? tut3 : tut;
        if (!Object.hasOwn(T_, art)) throw UNFUG;
        if (!e.dead && !e.wait && !aus) T_[art](p, e, ...m);
      },
      raus(p) {
        ps.delete(p);
        const e = p.e;
        if (e && !e.dead && !aus) {
          hinein();
          e.weg = 1;
          e.wait = false;
          F.out(e, e.down ? e.kn : null);
        }
        if (!ps.size) runden.delete(r);
        raum.plan();
      },
      takt(dt, T) {
        // etwas schnellere Erholung gleicht Verzögerungen aus
        if (aus) return;
        hinein();
        for (const { e } of ps) F.kraft(e, F.haltung(e) % 2 ? dt : dt * 1.15);
        F.schritt(dt, T);
        if (aus) return;
        // wer schläft, springt am Ende der Insel
        const P = g.plane,
          drin = !!P && F.inside(P.x, P.y, 0.94);
        if (war && !drin)
          for (const p of ps)
            if (p.e.wait && !p.e.dead) {
              if (!g.plane) g.plane = { x: 0, y: 0, a: 0 };
              ab(p.e);
              sag(p, 'ab', G(p.e.x), G(p.e.y));
            }
        war = drin;
        if (++schritte % 120 === 0) melde.st();
        if (schritte % 2) return;
        for (const p of ps) {
          const o = blick(p);
          if (!o) continue;
          if (T - (p.pT || 0) > 0.7) verstummt(p, T);
          bild(p, o, T);
        }
      },
      pflege() {
        if (aus && uhr() - aus > 900) for (const p of [...ps]) wirt.trenne(p.nr, 4001);
      },
      sichern() {}, // wer so lange auf das Ergebnis schaut, ist weg
    };
    const liste = g.all.map(e => [e.n, e.f, e.mensch ? 1 : 0, e.tm]),
      daten = { saat, quer, lv, bau: !ohne, a, q, tg: M, T0: rund(uhr() + 1.5), leute: liste, hp: g.boss.hpM, st: kr() };
    for (const p of ps) {
      Object.assign(p, {
        ort: r, auge: null, sah: new Map(), ich: '', pT: 0, korr: 0, frei: null, weg: vorrat(230, 200),
        kriech: vorrat(60, 110), flug: vorrat(260, 660), axt: vorrat(2, 2.8), luecke: vorrat(1.2, 0.1),
      });
      sag(p, 'start', { ...daten, ich: p.e.id });
    }
    wirt.log(
      `Fortnite-${d3 ? '3D-' : ''}Runde (${F.TEAM[M - 1]}${ohne ? ', ohne Bauen' : ''}) mit ${ps.size} ${ps.size === 1 ? 'Spieler' : 'Spielern'}, Insel in ${G((uhr() - t0) * 1000)} ms`
    );
    return r;
  }
  return { insel };
})();
