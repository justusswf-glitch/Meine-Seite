'use strict';
/* Minecraft online: zwei gemeinsame, endlose Welten. Sie bleiben auch nach einem Neustart erhalten.
   Alles, was von außen kommt, wird in anders geprüft. Läuft nur auf dem Server. */
SV.mc_welten = (() => {
  const { UNFUG, C, uhr, rund, sag, alle, ganz, eigen, farbe, zaehle, vorrat } = SV.leitung;
  /* Die Landschaft rechnet jeder Browser aus der Saat. Hier liegt nur, was daran geändert wurde, und davon bekommt
     jeder die Stücke um sich herum. */
  // NAH: so viele Stücke zu jeder Seite darf man anfragen
  const M = Object.assign(
      {}, MC.werte, MC.bloecke, MC.tiere, MC.zauber, MC.welt, MC.sichern, MC.koerper, MC.fluss, MC.redstone, MC.abbau,
      MC.leben, MC.drache, MC.zaehlen
    ),
    ID = M.ID,
    TIER = Object.keys(M.MOB),
    WELTVOLL = 20,
    WEIT = M.WEIT,
    NAH = 5,
    SKIN = M.SKIN,
    HAUTMAX = Math.max(...Object.values(SKIN.MAX)),
    KOPF = Math.ceil(M.BLICK.MAX * M.BLICK.FEIN);
  /* shortcut: höchstens so viele geänderte Blöcke je Welt (rund 2 MB, werden beim Sichern am Stück geschrieben); je
     Stück eine Datei, falls das einmal knapp wird */
  const VOLL = 500000;
  /* Die Welt aus ihrer Datei, von früheren Fassungen umgezogen, oder eine neue. neu: muss gesichert werden */
  function oeffne(datei, mode) {
    const alt = wirt.lade(datei);
    let g = null, neu = false, kopie = '-kaputt';
    try {
      const d = JSON.parse(alt || 'null');
      if (d && Number.isInteger(d.s)) {
        const um = M.oeffneWelt(mode, d);
        g = MC.g;
        if (um.v1) {
          neu = true;
          kopie = '-alt2';
          wirt.log(datei + ': rund um alle Bauten bleibt die Landschaft, weiter draußen ist sie neu');
        }
        if (um.v2) {
          neu = true;
          if (kopie === '-kaputt') kopie = '-alt4';
          wirt.log(datei + ': neue Landschaft, rund um alle Bauten bleibt alles, wie es war');
        }
        if (um.haus) {
          neu = true;
          if (kopie === '-kaputt') kopie = '-alt3';
          wirt.log(datei + ': das Starthaus ist weg, alle Bauten sind noch da');
        }
      } else if (d && d.top.length === 200 && d.m.length === 200 * 58) {
        // Welt der Fassung mit festen Rändern
        g = M.neueWelt(mode, Math.random() * 2 ** 32);
        MC.g = g;
        M.uebernimm(M.altText(d.m), d.top, 200);
        M.hausWeg();
        neu = true;
        kopie = '-alt';
        wirt.log(datei + ' ist jetzt endlos, die Bauten sind noch da');
      }
      if (g) {
        g.id = String(d.id);
        g.day = +d.day || 0.2;
      }
    } catch (e) {
      g = null;
      kopie = '-kaputt';
      wirt.log(datei + ' ist unlesbar, es gibt eine neue Welt');
    }
    /* Vor jedem Umbau einmal eine Kopie. Eine frühere Kopie wird dabei nie überschrieben. Lieber gar kein Start als
       verlorene Bauten */
    for (let n = 2, k = kopie, d; (d = wirt.lade(datei + kopie)) && d !== alt; n++) kopie = k + '-' + n;
    if (alt && (neu || !g) && !wirt.speichere(datei + kopie, alt))
      throw new Error(datei + ': die alte Fassung ließ sich nicht aufheben');
    if (!g) {
      g = M.neueWelt(mode, Math.random() * 2 ** 32);
      g.id = Math.random().toString(36).slice(2, 10);
      neu = true;
    }
    return { g, neu };
  }
  function bauwelt(datei, mode) {
    const { g, neu: frisch } = oeffne(datei, mode), haufen = new Map(), ps = new Map(), frei = mode === 'kreativ';
    let neu = frisch, gesichert = uhr(), tagT = 0, sendT = 0, wer = 0, toene = 0;
    const jeder = (x, y, r, ...m) => {
      for (const p of ps.values()) if (Math.abs(p.x - x) < r && Math.abs(p.y - y) < r + 99) sag(p, ...m);
    };
    /* Was jemand tut, erfahren alle sofort. Was von allein weitergeht (Wasser, Redstone), sammelt sich und geht als ein
       Stapel hinaus. */
    const FERN = M.CW * (NAH + 2),
      setze = (x, y, b) => {
        M.set(x, y, b);
        neu = true;
        const k = x * M.WY + y;
        if (wer) {
          haufen.delete(k);
          jeder(x, y, FERN, 'b', x, y, b, wer);
        } else haufen.set(k, [x, y, b]);
      };
    const stapel = () => {
      if (!haufen.size) return;
      for (const p of ps.values()) {
        const l = [];
        for (const q of haufen.values()) if (Math.abs(q[0] - p.x) < FERN) l.push(...q);
        if (l.length) sag(p, 'bb', l);
      }
      haufen.clear();
    };
    /* Was die Regeln melden. TNT zündet online nicht, damit alle Bauten stehen bleiben. */
    const melden = (was, x, y, z, w) => {
      if (was === 'knall') jeder(x, y, 40, 'knall', Math.round(x * C), Math.round(y * C), z);
      else if (was === 'ton') {
        if (toene++ < 10) jeder(y, z, 30, 'ton', x, Math.round(y * C), Math.round(z * C), w === undefined ? null : w);
      } else if (was === 'beute' && !frei) {
        let q = null, d = 9;
        for (const p of ps.values()) {
          const e = Math.hypot(p.x - x, p.y - y);
          if (e < d) {
            d = e;
            q = p;
          }
        }
        if (q) z.forEach(([n, k], i) => sag(q, 'plus', n, k, x, y - i));
      }
    };
    const dran = () => {
      MC.g = g;
      Object.assign(M.um, { setze, sag: melden, tabu: M.tabu });
    };
    // etwas Nachsicht, die Meldung hinkt hinterher
    const nah = (p, x, y) => Math.hypot(x + 0.5 - p.x, y + 1.5 - p.y) < M.REACH + 1.2;
    const feld = (p, x, y) => {
        ganz(x, -WEIT, M.GRENZE);
        ganz(y, 0, M.WY - 1);
        return nah(p, x, y);
      },
      platzDa = (p, x, y) => {
        const c = g.e.get(M.cxVon(x));
        if (g.en < VOLL || (c && c.has(y * M.CW + x - M.cxVon(x) * M.CW))) return true;
        sag(p, 'voll');
        return false;
      };
    const zahl = () => ({ ...M.zneu(), t: uhr() }),
      melde = p => {
        const z = p.mz;
        if (!z) return;
        p.mz = zahl();
        if (z.abgebaut || z.gebaut || z.besiegt || z.tiere || z.tiefe || z.weg > 20)
          zaehle(p, 'mc', {
            ...z, weg: Math.round(z.weg), zeit: Math.round(uhr() - z.t), online: 1, kreativ: frei ? 1 : 0, ziele: 0,
            fertig: 0,
          });
      };
    const anders = {
      // was eine Spielerin oder ein Spieler tun kann
      p(p, x, y, f, arm, k = 0) {
        // k: Kopf hoch oder runter, siehe BLICK in spiele/mc/werte.js
        ganz(k, -KOPF, KOPF);
        x = ganz(x, -WEIT * C, M.GRENZE * C) / C;
        y = ganz(y, -4000, (M.WY + 9) * C) / C;
        const s = M.anfang(),
          heim = Math.hypot(x - s.x, y - s.y) < 3,
          w = Math.hypot(x - p.x, y - p.y),
          lauf = p.weg.nimm(w);
        /* Weiter weg geht es nur nach Hause: an den Start oder in ein Bett */
        if (
          (!lauf && !heim && !(p.sprung.nimm() && M.at(Math.floor(x), Math.floor(y - 0.5)) === ID.bett)) ||
          M.hits(x, y, 0.2, 1.5)
        ) {
          sag(p, 'zurueck', Math.round(p.x * C), Math.round(p.y * C));
          return;
        }
        if (w) p.aktiv = uhr();
        if (lauf && !frei) p.mz.weg += Math.abs(x - p.x);
        p.x = x;
        p.y = y;
        p.f = f < 0 ? -1 : 1;
        p.k = k;
        p.arm = arm ? 1 : 0;
        const X = Math.floor(x);
        p.mz.tiefe = Math.max(p.mz.tiefe, Math.round(y - M.oben(X)));
        M.merkt(p.mz, 'bio', M.biom(X, y));
      },
      w(p) {
        // im Portal stehen. Weiter als sonst geht es nur hier, und wohin, sagt der Server.
        const z = M.reise(p.x, p.y);
        if (!z || !p.tor.nimm()) return;
        Object.assign(p, z === 'heim' ? M.anfang() : { x: z[0], y: z[1] });
        sag(p, 'portal', Math.round(p.x * C), Math.round(p.y * C));
      },
      // Bauten in einem Stück Welt
      c(p, cx) {
        ganz(cx, -WEIT / M.CW, M.GRENZE / M.CW);
        if (Math.abs(cx - M.cxVon(p.x)) <= NAH && p.karte.nimm()) sag(p, 'c', cx, M.pack(g.e.get(cx)));
      },
      a(p, x, y, st, ef, gl, be) {
        // abbauen, mit Stufe des Werkzeugs, Effizienz, Glück und Behutsamkeit
        const da = feld(p, x, y);
        ganz(st, 0, 5);
        ganz(ef, 0, M.VZ.effizienz.max);
        ganz(gl, 0, M.VZ.glueck.max);
        ganz(be, 0, 1);
        if (!da) return;
        const b = M.at(x, y), K = M.B[b];
        if (
          !b ||
          K.h > 1e8 ||
          (K.s || 0) > (frei ? 5 : st) ||
          M.tabu(x, y) ||
          !p.kraft.nimm(Math.min(1.6, frei ? 0.1 : M.dauer(b, st, ef) * 0.8)) ||
          !platzDa(p, x, y)
        ) {
          sag(p, 'b', x, y, b);
          return;
        }
        const l = M.abbau(x, y, be ? 0 : gl, be);
        if (!frei) l.forEach(([d, k], i) => sag(p, 'plus', d, k, x, y - i));
        M.zBlock(p.mz, b, l);
      },
      s(p, x, y, b) {
        // setzen
        const da = feld(p, x, y);
        ganz(b, 1, M.ANZ - 1);
        if (!da) return;
        if (
          !(M.B[b].fl ? b === ID.wasser && y <= M.GLUT : M.legbar(b)) ||
          !M.passt(x, y, b) ||
          M.tabu(x, y) ||
          (!M.B[b].soft && !M.B[b].halb && [...ps.values()].some(q => q !== p && M.steht(q, x, y))) ||
          !p.bau.nimm() ||
          !platzDa(p, x, y)
        ) {
          sag(p, 'b', x, y, M.at(x, y));
          sag(p, 'z', b);
          return;
        }
        setze(x, y, b);
        p.mz.gebaut++;
      },
      n(p, x, y, k) {
        // etwas benutzen: 0 Altar, 1 Knochenmehl, 2 Enderauge, 3 Schalter und Türen, 4 leerer Eimer, 5 Endkristall
        const da = feld(p, x, y);
        ganz(k, 0, 5);
        const mit = [0, 0, ID.auge, 0, ID.eimer, ID.endkristall][k], b = M.at(x, y);
        let ok = false;
        if (da && p.bau.nimm() && (k === 0 || platzDa(p, x, y)) && !M.tabu(x, y)) {
          if (k === 0) {
            if (b === ID.altar && !frei && M.rufe(x, y - 1)) jeder(x, y, 60, 'ruf');
          } else if (k === 1) M.reif(x, y);
          else if (k === 2) ok = M.setzeAuge(x, y);
          else if (k === 3) M.bediene(x, y);
          else if (k === 4) {
            if (b === ID.wasser || b === ID.lava) {
              setze(x, y, 0);
              ok = true;
              if (!frei) sag(p, 'plus', b === ID.lava ? ID.lavaeimer : ID.wassereimer, 1, x, y);
            }
          } else ok = M.beschwoere(p.x);
        }
        // hat nicht geklappt: Was er dafür hergegeben hat, bekommt er zurück
        if (mit && !ok) {
          sag(p, 'b', x, y, b);
          sag(p, 'z', mit);
        }
      },
      h(p, id, st, ...v) {
        // Tiere und Monster hauen, mit den Verzauberungen des Schwerts
        ganz(id, 0, 1e9);
        ganz(st, 0, 5);
        const V = {};
        ['schaerfe', 'rueckstoss', 'verbrennung', 'pluendern', 'schwung'].forEach((k, i) => {
          V[k] = ganz(v[i], 0, M.VZ[k].max);
        });
        const e = g.crit.find(e => e.id === id),
          A = e && M.MOB[e.typ];
        if (!e || A.gesch || Math.hypot(e.x - p.x, e.y - A.h / 2 - p.y + 1) > 5 + A.w || !p.hieb.nimm()) return;
        for (const o of [e, ...M.mitGetroffen(e, V)])
          if (M.treffer(o, p, frei ? 5 : o === e ? st : Math.max(0, st - 2), o === e ? V : {})) tot(p, o, V.pluendern);
      },
      /* Der eigene Skin, in Stücken: i von n. Entweder einer der Seite (nur der Name) oder ein PNG, siehe SKIN in
         spiele/mc/werte.js.
         Er bleibt im Speicher, solange man da ist, und geht nur an die anderen in derselben Welt */
      skin(p, i, n, arme, text) {
        ganz(n, 1, Math.ceil(HAUTMAX / SKIN.TEIL));
        ganz(i, 0, n - 1);
        ganz(arme, 0, 1);
        if (typeof text !== 'string' || text.length > SKIN.TEIL) throw UNFUG;
        if (i === 0) p.neueHaut = p.haeute.nimm() ? '' : null;
        if (typeof p.neueHaut !== 'string') return;
        p.neueHaut += text;
        if (i < n - 1) return;
        const d = p.neueHaut;
        p.neueHaut = null;
        if (d.length > HAUTMAX || (!SKIN.SEITE.includes(d) && !SKIN.PNG.test(d))) throw UNFUG;
        p.haut = [arme, d];
        for (const q of ps.values()) if (q !== p) sag(q, 'skin', p.id, ...p.haut);
      },
    };
    const tot = (p, e, pl) => {
      const A = M.MOB[e.typ], id = e.id;
      if (e.typ === 'drache') {
        neu = true;
        alle(ps.values(), ['dr', g.dr]);
      }
      for (const q of ps.values()) {
        // bei Wächter und Drache bekommt jeder in der Nähe Beute
        const mit = q === p || (A.boss && Math.hypot(e.x - q.x, e.y - q.y) < (e.typ === 'drache' ? 150 : 40));
        sag(q, 'tot', id, TIER.indexOf(e.typ), mit ? 1 : 0);
        if (!mit || frei) continue;
        M.zTier(q.mz, e.typ);
        M.tierBeute(e.typ, pl).forEach(([n, k], i) => sag(q, 'plus', n, k, Math.floor(e.x), Math.floor(e.y - 1) - i));
      }
    };
    return {
      get voll() {
        return ps.size >= WELTVOLL;
      },
      get n() {
        return ps.size;
      },
      rein(p, k, wid, x, y) {
        dran();
        const s = M.anfang();
        p.name = eigen(p.name, ps.values());
        p.c = farbe(ps.values());
        // weiter, wo man aufgehört hat
        if (wid === g.id && x !== undefined) {
          x = ganz(x, -WEIT * C, M.GRENZE * C) / C;
          y = ganz(y, -4000, (M.WY + 9) * C) / C;
          if (!M.hits(x, y) && (x < WEIT || x > M.ENDM)) {
            s.x = x;
            s.y = y;
          }
        }
        Object.assign(p, s, {
          f: 1, arm: 0, k: 0, aktiv: uhr(), weg: vorrat(26, 24), sprung: vorrat(2, 0.1), tor: vorrat(3, 0.4),
          karte: vorrat(30, 5), kraft: vorrat(1.6, 1), bau: vorrat(8, 9), hieb: vorrat(3, 4), haeute: vorrat(4, 0.1),
          mz: zahl(),
        });
        sag(
          p,
          'welt',
          g.id,
          g.s,
          g.alt,
          Math.round(g.day * 1e4) / 1e4,
          p.id,
          Math.round(p.x * C),
          Math.round(p.y * C),
          [...ps.values()].map(q => [q.id, q.name, q.c, Math.round(q.x * C), Math.round(q.y * C)]),
          g.v1,
          g.dr,
          g.v2
        );
        alle(ps.values(), ['da', p.id, p.name, p.c, Math.round(p.x * C), Math.round(p.y * C)]);
        for (const q of ps.values()) if (q.haut) sag(p, 'skin', q.id, ...q.haut);
        sag(p, 'skins', 128); // eine Seite von früher überliest das, eine neue schickt darauf ihren Skin
        ps.set(p.id, p);
      },
      raus(p) {
        melde(p);
        ps.delete(p.id);
        alle(ps.values(), ['fort', p.id]);
        if (!ps.size) {
          g.crit = [];
          MC.g = g;
          M.wegwerfen();
          haufen.clear();
          this.sichern();
        }
      },
      text(p, art, ...m) {
        dran();
        wer = p.id;
        if (Object.hasOwn(anders, art)) anders[art](p, ...m);
        else throw UNFUG;
      },
      takt(dt, T) {
        if (!ps.size) return;
        dran();
        wer = toene = 0;
        g.day = (g.day + dt / M.TAG) % 1;
        const l = [...ps.values()];
        M.raeume(60 + l.length * 14);
        if (g.en < VOLL) {
          M.wachse(dt, l);
          M.gang(dt, l);
        }
        M.critters(dt, l);
        if ((tagT -= dt) <= 0) {
          tagT = 10;
          alle(l, ['tag', Math.round(g.day * 1e4) / 1e4]);
        }
        if ((sendT -= dt) > 0) return;
        sendT += 0.075;
        if (sendT < 0) sendT = 0;
        stapel();
        for (const p of l) {
          const da = [];
          for (const q of l)
            if (q !== p) {
              const m = [Math.round(q.x * C), Math.round(q.y * C), q.f, q.arm, q.k], z = m.join();
              if (p['s' + q.id] !== z) {
                p['s' + q.id] = z;
                da.push([q.id, ...m]);
              }
            }
          sag(
            p,
            't',
            rund(T),
            da,
            g.crit
              .filter(e => {
                const A = M.MOB[e.typ], r = A.boss || A.ding ? 130 : 34;
                return Math.abs(e.x - p.x) < r && Math.abs(e.y - p.y) < r;
              })
              .map(e => [
                e.id, TIER.indexOf(e.typ), Math.round(e.x * C), Math.round(e.y * C),
                (e.gr ? 1 : 0) | (e.b ? 2 : 0) | (e.zu > 0 ? 4 : 0) | (e.f > 0 ? 8 : 0), M.MOB[e.typ].boss ? e.hp : 0,
              ])
          );
        }
      },
      pflege() {
        for (const p of [...ps.values()]) {
          if (uhr() - p.aktiv > 1200) wirt.trenne(p.nr, 4001);
          else if (uhr() - p.mz.t > 120) melde(p);
        }
        if (neu && uhr() - gesichert > 15) this.sichern();
      },
      sichern() {
        if (!neu) return;
        MC.g = g;
        const s = JSON.stringify({
          v: 2, id: g.id,
          ...M.landDaten(),
          day: g.day, e: M.alsText(),
        }),
          tag = datei + '-' + ['so', 'mo', 'di', 'mi', 'do', 'fr', 'sa'][new Date().getDay()];
        if (wirt.speichere(datei, s)) {
          neu = false;
          gesichert = uhr();
          // für jeden Wochentag eine Sicherung
          wirt.speichere(tag, s);
        }
      },
    };
  }
  const welten = { U4: bauwelt('welt-ueberleben', 'überleben'), K4: bauwelt('welt-kreativ', 'kreativ') };
  return { welten };
})();
