'use strict';
/* „Meine Kraft“: Leitungen, Schalter, Türen, Kolben und alles andere mit Redstone.
   Läuft auch auf dem Server. */
MC.redstone = (() => {
  const { WY } = MC.werte;
  const { B, ID, DX, DY, LEIT, VERST, BEOB, KOLB, KOPF, SPEND, NOTEN } = MC.bloecke;
  const { beute } = MC.dinge;
  const { MOB } = MC.tiere;
  const { at, dach, solid } = MC.welt;
  const { sun } = MC.licht;
  const { um, stelle, ton, beiMir, merke, pegel } = MC.fluss;

  /* Redstone. gibt: was die Zelle in Richtung d abgibt, kraft: wie stark ein fester Block unter Strom steht (stark:
     ohne Leitungen, nur das treibt weitere Leitungen an) */
  const leitet = n => {
    const q = B[n];
    return !!q && !q.soft && !q.halb && !q.klar && !q.tor && q.rs !== 'kolben' && q.rs !== 'beob' && q.rs !== 'block';
  };
  const halter = (x, y) => {
    for (const d of [1, 2, 0, 3]) {
      const n = at(x + DX[d], y + DY[d]);
      if (n && !B[n].soft && !B[n].halb && !B[n].rutsch) return d;
    }
    return -1;
  };
  const roh = (x, y, d) => {
    const q = B[at(x, y)];
    switch (q && q.rs) {
      case 'block':
        return 15;
      case 'leitung':
        return d === 3 ? 0 : q.stu;
      case 'fackel':
        return q.an && d !== halter(x, y) ? 15 : 0;
      case 'hebel':
      case 'knopf':
      case 'platte':
      case 'sculk':
      case 'sensor':
        return q.an ? 15 : 0;
      case 'verst':
        return q.an && d === q.dir ? 15 : 0;
      case 'beob':
        return q.an && d === (q.dir + 2) % 4 ? 15 : 0;
    }
    return 0;
  };
  function kraft(x, y, stark) {
    let m = 0;
    for (let d = 0; d < 4; d++) {
      const X = x + DX[d], Y = y + DY[d], q = B[at(X, Y)], r = (d + 2) % 4;
      if (!q || !q.rs) continue;
      let v = 0;
      switch (q.rs) {
        case 'leitung':
          v = stark || d === 1 ? 0 : q.stu;
          break;
        case 'hebel':
        case 'knopf':
          v = q.an ? 15 : 0;
          break;
        case 'platte':
        case 'sculk':
        case 'sensor':
          v = q.an && d === 3 ? 15 : 0;
          break;
        case 'fackel':
          v = q.an && d === 1 ? 15 : 0;
          break;
        case 'verst':
          v = q.an && q.dir === r ? 15 : 0;
          break;
        case 'beob':
          v = q.an && q.dir === d ? 15 : 0;
      }
      if (v > m) m = v;
    }
    return m;
  }
  const strom = (x, y, ohne = -1) => {
    let m = 0;
    for (let d = 0; d < 4 && m < 15; d++)
      if (d !== ohne) {
        const X = x + DX[d], Y = y + DY[d], r = (d + 2) % 4;
        m = Math.max(m, roh(X, Y, r), leitet(at(X, Y)) ? kraft(X, Y, false) : 0);
      }
    return m;
  };
  /* Leitungen: ein ganzes Netz auf einmal. Sie klettern auch Stufen hinauf und hinab, solange kein Block dazwischen
     sitzt. */
  const istL = (x, y) => {
      const q = B[at(x, y)];
      return !!q && q.rs === 'leitung';
    },
    nachbarn = (x, y) => {
      const l = [];
      for (const s of [-1, 1]) {
        if (istL(x + s, y)) l.push([x + s, y]);
        if (istL(x + s, y - 1) && !leitet(at(x, y - 1))) l.push([x + s, y - 1]);
        if (istL(x + s, y + 1) && !leitet(at(x + s, y))) l.push([x + s, y + 1]);
      }
      return l;
    };
  function netz(x, y) {
    const V = new Map([[stelle(x, y), 0]]),
      l = [[x, y]],
      E = Array.from({ length: 16 }, () => []);
    for (let i = 0; i < l.length && l.length < 600; i++)
      for (const q of nachbarn(l[i][0], l[i][1])) {
        const k = stelle(q[0], q[1]);
        if (!V.has(k)) {
          V.set(k, 0);
          l.push(q);
        }
      }
    for (const q of l) {
      let v = 0;
      for (let d = 0; d < 4 && v < 15; d++) {
        const X = q[0] + DX[d], Y = q[1] + DY[d];
        v = Math.max(v, istL(X, Y) ? 0 : roh(X, Y, (d + 2) % 4), leitet(at(X, Y)) ? kraft(X, Y, true) : 0);
      }
      V.set(stelle(q[0], q[1]), v);
      E[v].push(q);
    }
    for (let v = 15; v > 1; v--)
      for (const q of E[v])
        if (V.get(stelle(q[0], q[1])) === v)
          for (const z of nachbarn(q[0], q[1])) {
            const k = stelle(z[0], z[1]);
            if (V.has(k) && V.get(k) < v - 1) {
              V.set(k, v - 1);
              E[v - 1].push(z);
            }
          }
    for (const q of l) {
      const n = LEIT[V.get(stelle(q[0], q[1]))];
      if (at(q[0], q[1]) !== n) um.setze(q[0], q[1], n);
    }
    for (const k of V.keys()) MC.g.q.delete(k);
  }
  /* 1: gerade angegangen, -1: gerade ausgegangen, 0: wie vorher */
  function flanke(x, y, an) {
    const { g } = MC;
    const k = stelle(x, y), war = g.an.has(k);
    if (an) g.an.add(k);
    else g.an.delete(k);
    return g.erst.delete(k) || war === an ? 0 : an ? 1 : -1;
  }
  const um_ = (x, y, q) => um.setze(x, y, q.um),
    starr = (n, x, y) => {
      const q = B[n];
      return (
        !!q.nur ||
        q.h > 3 ||
        !!q.st ||
        (q.nie && !q.zu && !q.fl) ||
        n === ID.truhe ||
        q.rs === 'kopf' ||
        (q.rs === 'kolben' && !!q.an) ||
        um.tabu(x, y)
      );
    };
  /* Schiebt höchstens zwölf Blöcke eine Stelle weiter. Weiches bricht. */
  function schiebe(x, y, d) {
    const l = [];
    let X = x, Y = y;
    for (; ; X += DX[d], Y += DY[d]) {
      const n = at(X, Y), q = B[n];
      if (Y < 1 || Y >= WY - 3) return false;
      if (!n || q.fl) break;
      if (q.soft || q.halb) {
        if (um.tabu(X, Y)) return false;
        um.sag('beute', X, Y, beute(n));
        break;
      }
      if (l.length >= 12 || starr(n, X, Y)) return false;
      l.push(n);
    }
    for (let i = l.length - 1; i >= 0; i--) um.setze(x + DX[d] * (i + 1), y + DY[d] * (i + 1), l[i]);
    return true;
  }
  // welches Instrument, je nach Block darunter
  const TOENE = (x, y) => {
    const n = at(x, y), q = B[n];
    return !q
      ? 0
      : n === ID.goldb
        ? 5
        : n === ID.ton
          ? 6
          : n === ID.packeis
            ? 7
            : n === ID.eisenb
              ? 8
              : n === ID.leuchtstein
                ? 9
                : n === ID.knochen
                  ? 10
                  : n >= ID.wolle && n < ID.wolle + 16
                    ? 4
                    : q.w === 'a'
                      ? 1
                      : q.rutsch
                        ? 3
                        : q.klar
                          ? 11
                          : q.w === 'p'
                            ? 2
                            : 0;
  };
  const SCHALT = {
    leitung: netz,
    haertet(x, y) {
      for (let d = 0; d < 4; d++)
        if (pegel(x + DX[d], y + DY[d], ID.wasser) < 99) {
          const i = at(x, y) - ID.bpulver;
          um.setze(x, y, ID.beton + i);
          return;
        }
    },
    schwamm(x, y) {
      const l = [[x, y, 0]], da = new Set();
      let n = 0;
      for (let i = 0; i < l.length && n < 65; i++)
        for (let d = 0; d < 4; d++) {
          const X = l[i][0] + DX[d], Y = l[i][1] + DY[d], k = stelle(X, Y), q = B[at(X, Y)];
          if (da.has(k) || l[i][2] > 5 || !q || !(q.fq === ID.wasser || q.nass)) continue;
          da.add(k);
          n++;
          l.push([X, Y, l[i][2] + 1]);
          um.setze(X, Y, 0);
        }
      if (n) {
        um.setze(x, y, ID.nassschwamm);
        ton('platsch', x, y);
      }
    },
    fackel(x, y, q) {
      const d = halter(x, y);
      if (kraft(x + DX[d], y + DY[d], false) > 0 === !!q.an) um_(x, y, q);
    },
    lampe(x, y, q) {
      if (strom(x, y) > 0 !== !!q.an) um_(x, y, q);
    },
    birne(x, y, q) {
      if (flanke(x, y, strom(x, y) > 0) > 0) {
        um_(x, y, q);
        ton('klick', x, y, 1.3);
      }
    },
    tuer(x, y, q, n) {
      const gleich = Y => {
          const a = at(x, Y);
          return a === n || a === q.um;
        },
        f = flanke(
          x,
          y,
          strom(x, y) > 0 || (gleich(y - 1) && strom(x, y - 1) > 0) || (gleich(y + 1) && strom(x, y + 1) > 0)
        );
      if (f && f > 0 !== !!q.an) {
        um_(x, y, q);
        if (!gleich(y - 1)) ton(q.w === 'p' ? 'eisentuer' : 'tuer', x, y, q.an ? 0 : 1);
      }
    },
    tnt(x, y) {
      if (flanke(x, y, strom(x, y) > 0) > 0) um.sag('zuende', x, y);
    },
    glocke(x, y) {
      if (flanke(x, y, strom(x, y) > 0) > 0) ton('glocke', x, y);
    },
    platten(x, y) {
      if (flanke(x, y, strom(x, y) > 0) > 0) ton('platte', x, y);
    },
    noten(x, y, q) {
      if (flanke(x, y, strom(x, y) > 0) > 0) ton('note', x, y, q.stu + 100 * TOENE(x, y + 1));
    },
    // shortcut: Pfeile gehen nie aus; ein Lager je Spender, falls Kisten einmal etwas aufheben
    spender(x, y, q) {
      if (flanke(x, y, strom(x, y) > 0) < 1 || solid(x + DX[q.dir], y + DY[q.dir])) return;
      const e = MC.leben.neuTier('pfeil', x + 0.5 + DX[q.dir] * 0.7, y + 0.6 + DY[q.dir] * 0.7);
      e.vx = DX[q.dir] * 12;
      e.vy = DY[q.dir] * 12 - (DY[q.dir] ? 0 : 1);
      e.von = 1;
      MC.g.crit.push(e);
      ton('spender', x, y);
    },
    verst(x, y, q) {
      const { g } = MC;
      const r = (q.dir + 2) % 4,
        an = roh(x + DX[r], y, q.dir) > 0 || (leitet(at(x + DX[r], y)) && kraft(x + DX[r], y, false) > 0),
        k = stelle(x, y),
        w = g.w.get(k);
      if (w === undefined) {
        if (an !== !!q.an) {
          g.w.set(k, g.uhr + q.stu * 0.1);
          merke(x, y, q.stu * 0.1);
        }
      } else if (g.uhr < w - 1e-6) merke(x, y, w - g.uhr);
      else {
        g.w.delete(k);
        if (!q.an || !an) um.setze(x, y, VERST[q.dir >> 1][q.stu - 1][q.an ? 0 : 1]);
      }
    },
    beob(x, y, q) {
      if (q.an || MC.g.w.delete(stelle(x, y))) um.setze(x, y, BEOB[q.dir][q.an ? 0 : 1]);
    },
    kolben(x, y, q) {
      const d = q.dir,
        X = x + DX[d],
        Y = y + DY[d],
        an = strom(x, y, d) > 0,
        vorn = B[at(X, Y)],
        k = vorn && vorn.rs === 'kopf' && vorn.dir === d;
      if (q.an && !k) um.setze(x, y, KOLB[q.kleb][d][0]);
      else if (an && !q.an) {
        if (um.tabu(X, Y) || !schiebe(X, Y, d)) return;
        um.setze(X, Y, KOPF[q.kleb][d]);
        um.setze(x, y, KOLB[q.kleb][d][1]);
        ton('kolben', x, y, 1);
      } else if (!an && q.an) {
        um.setze(x, y, KOLB[q.kleb][d][0]);
        const a = X + DX[d],
          c = Y + DY[d],
          n = at(a, c),
          Q = B[n],
          zieh = q.kleb && n && !Q.fl && !Q.soft && !Q.halb && !starr(n, a, c);
        um.setze(X, Y, zieh ? n : 0);
        if (zieh) um.setze(a, c, 0);
        ton('kolben', x, y, 0);
      }
    },
    kopf(x, y, q) {
      const p = B[at(x - DX[q.dir], y - DY[q.dir])];
      if (!(p && p.rs === 'kolben' && p.an && p.dir === q.dir)) um.setze(x, y, 0);
    },
    knopf(x, y, q) {
      const { g } = MC;
      if (!q.an) return;
      const k = stelle(x, y), w = g.w.get(k) || 0;
      if (g.uhr < w - 1e-6) merke(x, y, w - g.uhr);
      else {
        g.w.delete(k);
        um_(x, y, q);
        ton('klick', x, y, 0.8);
      }
    },
    platte(x, y, q) {
      const { g } = MC;
      if (!q.an) return;
      if (g.last && g.last.has(stelle(x, y))) merke(x, y, 0.4);
      else {
        um_(x, y, q);
        ton('klick', x, y, 0.7);
      }
    },
    sensor(x, y, q) {
      merke(x, y, 2);
      if ((sun() > 0.55 && dach(x) > y) !== !!q.an) um_(x, y, q);
    },
    sculk(x, y, q) {
      merke(x, y, 0.4);
      const an = (MC.g.laut || []).some(p => Math.hypot(p.x - x, p.y - y) < 8);
      if (an !== !!q.an) {
        um_(x, y, q);
        if (an) ton('sculk', x, y);
      }
    },
  };
  /* Wer auf Druckplatten steht und wer sich bewegt */
  function tritt(ps) {
    const { g } = MC;
    g.last = new Set();
    g.laut = [];
    for (const p of [...ps, ...g.crit]) {
      if (p.typ && MOB[p.typ].gesch) continue;
      const x = Math.floor(p.x), y = Math.floor(p.y - 0.1), q = B[beiMir(x, y)];
      if (q && q.rs === 'platte') {
        g.last.add(stelle(x, y));
        if (!q.an) {
          um_(x, y, q);
          ton('klick', x, y, 1);
        }
      }
      const v = Math.abs(p.x - (p.sx === undefined ? p.x : p.sx)) + Math.abs(p.y - (p.sy === undefined ? p.y : p.sy));
      p.sx = p.x;
      p.sy = p.y;
      if (v > 0.04) g.laut.push(p);
    }
  }
  /* Von Hand bedienen. Wahr, wenn es hier etwas zu bedienen gab. */
  function bediene(x, y) {
    const { g } = MC;
    const n = at(x, y), q = B[n];
    switch (q && q.rs) {
      case 'hebel':
        um_(x, y, q);
        ton('klick', x, y, q.an ? 0.8 : 1);
        return true;
      case 'knopf':
        if (!q.an) {
          g.w.set(stelle(x, y), g.uhr + q.zeit);
          um_(x, y, q);
          ton('klick', x, y, 1);
        }
        return true;
      case 'verst':
        um.setze(x, y, VERST[q.dir >> 1][q.stu % 4][q.an ? 1 : 0]);
        ton('klick', x, y, 1.2);
        return true;
      case 'noten':
        um.setze(x, y, NOTEN[(q.stu + 1) % 25]);
        ton('note', x, y, ((q.stu + 1) % 25) + 100 * TOENE(x, y + 1));
        return true;
      case 'tuer':
        if (!q.hand) return false;
        {
          const auf = q.um;
          let o = y;
          while (at(x, o - 1) === n) o--;
          for (; at(x, o) === n; o++) um.setze(x, o, auf);
        }
        ton('tuer', x, y, q.an ? 0 : 1);
        return true;
      case 'kolben':
        if (!q.an) um.setze(x, y, KOLB[q.kleb][(q.dir + 1) % 4][0]);
        ton('klick', x, y, 1.2);
        return true;
      case 'beob':
        um.setze(x, y, BEOB[(q.dir + 1) % 4][0]);
        ton('klick', x, y, 1.2);
        return true;
      case 'spender':
        um.setze(x, y, SPEND[(q.dir + 1) % 4]);
        ton('klick', x, y, 1.2);
        return true;
      case 'glocke':
        ton('glocke', x, y);
        return true;
      case 'platten':
        ton('platte', x, y);
        return true;
    }
    return false;
  }
  /* In welche Richtung ein Gerät beim Setzen zeigt: Kolben und Spender zum Spieler hin, Beobachter und Verstärker von
     ihm weg */
  function gerichtet(n, p, x, y) {
    const q = B[n],
      dx = x + 0.5 - p.x,
      dy = y + 0.5 - (p.y - 1),
      d = Math.abs(dy) > Math.abs(dx) * 1.3 ? (dy > 0 ? 1 : 3) : dx > 0 ? 0 : 2;
    return q.rs === 'verst'
      ? VERST[dx > 0 ? 0 : 1][0][0]
      : q.rs === 'beob'
        ? BEOB[d][0]
        : q.rs === 'kolben'
          ? KOLB[q.kleb][(d + 2) % 4][0]
          : q.rs === 'spender'
            ? SPEND[(d + 2) % 4]
            : n;
  }
  return { halter, SCHALT, tritt, bediene, gerichtet };
})();
