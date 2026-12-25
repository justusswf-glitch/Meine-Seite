'use strict';
/* „Stellung halten“: was Schaden macht. Schutzschilde, Abschüsse, Treffer am eigenen Schild, Kapseln, Brocken und der
   Flug der eigenen Kugeln.
   Läuft auch auf dem Server. */
BF.treffer = (() => {
  const { LV, LAG, MAXEN, SCHUTZ, CORE, gross, ART, kf } = BF.werte;
  const { jetztEv, melde, lv, lb } = BF.stand;
  const { spawn } = BF.gegner;

  let kettig = false;

  const nahKreuzer = e => ({ x: e.x + e.u * 150 * e.z, y: e.y + 30 * e.z });
  /* Steht e unter einem Schild? Dann prallen normale Schüsse an ihm ab. Der Schildträger selbst ist nie geschützt. */
  function schutz(e) {
    if (e.type === 'schild' || e.type === 'mine' || gross(e) || jetztEv('sonne')) return null;
    for (const s of BF.g.en)
      if (s.type === 'schild' && !s.tot && s.aus <= 0 && Math.hypot(s.x - e.x, s.y - e.y) < SCHUTZ) return s;
    return null;
  }
  function kern(e, i, d) {
    e.cores[i] -= d;
    e.hit = 0.09;
    melde('kern', e, i);
  }
  /* Schaden d an e. u: das Geschütz, das getroffen hat. art: kugel, splash, rail, emp, hilfe oder kraft (Fähigkeit) */
  const DURCH = new Set(['rail', 'emp', 'kraft']);
  function hurt(e, d, x, y, u, art) {
    if (e.tot) return false;
    e.hit = 0.09;
    if (e.type === 'tarn') e.sicht = Math.max(e.sicht, 0.35);
    if (!DURCH.has(art) && !(u && u.stoer) && schutz(e)) {
      melde('funke', x ?? e.x, y ?? e.y);
      return false;
    }
    if (u && (gross(e) || e.type === 'koloss') && lv(u, 'jagd')) d *= 1.5;
    if (u && art === 'kugel' && !gross(e) && lv(u, 'frost')) e.kalt = 2;
    if (e.type === 'boss') {
      if (art === 'kugel') {
        let b = -1, m = 52;
        CORE.forEach((c, i) => {
          const r = Math.hypot(e.x + c[0] * e.z - x, e.y + c[1] * e.z - y);
          if (e.cores[i] > 0 && r < m * e.z) {
            m = r;
            b = i;
          }
        });
        if (b < 0) {
          melde('funke', x, y);
          return false;
        }
        kern(e, b, d);
      } else {
        const l = e.cores.map((c, i) => (c > 0 ? i : -1)).filter(i => i >= 0);
        if (l.length) kern(e, l[Math.floor(BF.g.Rh() * l.length)], d);
      }
      melde('h', e);
      if (e.cores.every(c => c <= 0)) weg(e, u);
      return true;
    }
    if (e.type === 'kreuzer' && art === 'kugel') {
      const p = nahKreuzer(e);
      if (Math.hypot(p.x - x, p.y - y) > 30 * e.z) {
        melde('funke', x, y);
        return false;
      }
    }
    if (e.type === 'koenigin' && !e.offen && !DURCH.has(art)) {
      melde('funke', x ?? e.x, y ?? e.y);
      return false;
    }
    if (e.type === 'festung' && art !== 'rail') {
      const i = art === 'kugel' ? BF.flug.festungTeil(e, x, y) : e.cores.findIndex(c => c > 0);
      if (i < 0 && art === 'kugel') return false; // Lücke
      if (i >= 0 && i < 6) {
        e.cores[i] -= d;
        melde('h', e);
        melde('platte', e, i, x, y);
        return true;
      }
    }
    if (e.type === 'koloss' && art === 'kugel' && !(u && (u.stoer || u.lanze))) d = Math.min(1, d); // Panzerung
    if (e.type === 'sniper' && e.ph === 1) {
      e.ph = 0;
      e.f = 2.2;
      if (u) u.stoerS++;
    }
    e.hp -= d;
    melde('h', e);
    if (e.hp <= 0) weg(e, u);
    else melde('wund', e, x, y);
    return true;
  }
  function punkte(u, p) {
    p = Math.round(p);
    BF.g.score += p;
    if (u) u.score += p;
    return p;
  }
  function nahe(a, R, ohne) {
    let b = null, m = R;
    for (const o of BF.g.en) {
      if (o.tot || o.weg || ohne.has(o) || o === a || gross(o)) continue;
      const d = dist(o, a);
      if (d < m) {
        m = d;
        b = o;
      }
    }
    return b;
  }
  const ASSP = 2.5; // so viel mehr zählt ein Ass
  /* Ein Gegner verschwindet, genau einmal. u: Geschütz, das ihn erwischt hat. how: crash (Sturzflieger am Schild) oder
     rueck (Rückzug), beides ohne Punkte */
  function weg(e, u, how) {
    const { g, quelle } = BF;
    if (e.tot) return;
    e.tot = true;
    const i = g.en.indexOf(e);
    if (i >= 0) g.en.splice(i, 1);
    if (how || g.demo) {
      melde('x', e, how === 'crash' ? -2 : how ? -3 : -1, 0);
      return;
    }
    let p = ART[e.type][1] * (e.mini ? 0.6 : 1) * (e.ass ? ASSP : 1) * LV[g.lv].m * kf('pkt');
    if (quelle && u) {
      quelle.n = (quelle.n || 0) + 1;
      u.faK = Math.max(u.faK, quelle.n);
    }
    if (u) {
      u.kills++;
      u.je[e.type] = (u.je[e.type] || 0) + 1;
      if (e.ass) u.ass++;
      u.combo = Math.min(5, u.combo + 0.25);
      u.comboBis = g.uhr + 3 + u.kz * 0.6;
      p *= Math.floor(u.combo);
    }
    g.kills++;
    if (lb('rec') && g.kills % 10 === 0) g.hp = Math.min(100, g.hp + 3 * lb('rec'));
    p = punkte(u, p);
    if (e.type === 'boss') g.traeger++;
    else if (gross(e)) g[e.type]++;
    if (gross(e)) {
      for (const x of g.tu) x.wurf = Math.min(3, x.wurf + 1);
      if (g.tu.some(x => lv(x, 'phoenix'))) g.notW = 0;
    }
    melde('x', e, u ? u.seat : -1, p);
    if (e.kap) {
      const c = { id: g.nid++, k: e.kap, x0: e.x, y0: e.y, t0: g.uhr, x: e.x, y: e.y, von: u ? u.seat : -1 };
      g.kap.push(c);
      melde('kn', c);
    }
    if (e.type === 'teiler')
      for (const s of [-1, 1])
        if (g.en.length < MAXEN)
          spawn('scout', 0, e.R.i(), {
            x: e.x + s * 22, y: e.y, vx: s * e.R.r(120, 160) * LV[g.lv].v, z: 0.72, mini: 1, hp: 1, hm: 1,
          });
    // Minen reißen alles in der Nähe mit, auch andere Minen
    if (e.type === 'mine')
      for (const o of g.en.slice())
        if (!o.tot && !o.weg && !gross(o) && dist(o, e) < 95) hurt(o, 3, o.x, o.y, u, 'kraft');
    if (u && u.burst)
      for (const o of g.en.slice())
        if (!o.tot && !o.weg && !gross(o) && dist(o, e) < 110) hurt(o, 1, o.x, o.y, u, 'splash');
    if (u && u.kette && !kettig) {
      kettig = true;
      let a = e;
      const hat = new Set();
      for (let n = 0; n < 2; n++) {
        const b = nahe(a, 240, hat);
        if (!b) break;
        hat.add(b);
        melde('bz', a, b);
        hurt(b, 2, b.x, b.y, u, 'splash');
        a = b;
      }
      kettig = false;
    }
  }
  /* Letzte Reserve: Statt zu fallen, springt der Schild einmal auf 30. Mit dem Phönix kommt ein EMP dazu. */
  function reserve() {
    const { g } = BF;
    g.notW = 1;
    g.hp = 30;
    melde('not');
    if (g.tu.some(u => lv(u, 'phoenix'))) {
      const a = g.emp;
      g.emp = 0;
      BF.geschuetz.emp(null);
      g.emp = a;
    }
  }
  /* Schild der Basis getroffen. Unter einem Viertel kommt die Verstärkung von selbst, wenn sie noch da ist. */
  function basis(o, d) {
    const { g } = BF;
    if (g.aus) return;
    const ab = () => {
      if ('Y' in o) melde('fw', o, -1, 0);
      else if (!o.type) melde('sw', o, -1, 0);
    };
    // Abwehrfeld
    if (!(g.kup > 0) && lb('feld') > g.feldN) {
      g.feldN++;
      ab();
      melde('fd', o);
      return;
    }
    if (g.kup > 0) {
      // Reflektor: Der Treffer geht zurück an eine Drohne
      ab();
      const l = g.en.filter(e => !e.tot && !e.weg && !e.flucht && e.y > 0),
        e = l.length ? l[Math.floor(g.Rh() * l.length)] : null;
      melde('rf', o, e);
      if (e) {
        BF.quelle = g.kupW;
        hurt(e, 3, e.x, e.y, g.kupW && g.kupW.u, 'kraft');
        BF.quelle = null;
      }
      return;
    }
    g.hp -= d * LV[g.lv].d * g.schildK;
    g.wt++;
    for (const u of g.tu) u.combo = 1;
    if (g.hp <= 0 && lb('not') && !g.notW) reserve();
    melde('bt', o, Math.max(0, g.hp));
    if (g.hp <= 0) {
      g.hp = 0;
      BF.wellen.ende(false);
    } else if (g.hp < 25 && g.hilfeDa && !g.hilfe) BF.faehigkeiten.hilfe(null, true);
  }
  /* Etwas erreicht den Schild. Im Koop zählt das erst nach LAG Sekunden: bis dahin kann ein verspäteter Schuss es noch
     abfangen. */
  function aufprall(o, d) {
    const { g } = BF;
    if (g.koop) {
      o.weg = g.uhr;
      o.d = d;
      return;
    }
    o.dead = 1;
    basis(o, d);
  }
  function faellig() {
    const { g } = BF;
    for (const b of g.foe)
      if (b.weg && !b.dead && g.uhr - b.weg >= LAG) {
        b.dead = 1;
        basis(b, b.d);
      }
    for (const s of g.stein)
      if (s.weg && !s.dead && g.uhr - s.weg >= LAG) {
        s.dead = 1;
        basis(s, s.d);
      }
    for (const e of g.en.slice())
      if (e.weg && !e.tot && g.uhr - e.weg >= LAG) {
        weg(e, null, 'crash');
        basis(e, e.d || 18);
      }
  }
  function abfang(f, u, d) {
    const { g } = BF;
    if (f.hp && (f.hp -= d) > 0) {
      melde('funke', f.x, f.y);
      return false;
    }
    const i = g.foe.indexOf(f);
    if (i < 0) return false;
    g.foe.splice(i, 1);
    const p = u ? punkte(u, f.tor ? 100 * LV[g.lv].m : 5) : 0;
    melde('fw', f, u ? u.seat : -1, p);
    if (u && lv(u, 'konter')) {
      const e = nahe(f, 1e4, new Set());
      if (e) {
        melde('bz', f, e);
        hurt(e, 2, e.x, e.y, u, 'splash');
      }
    }
    return true;
  }
  function sammle(c, u) {
    const { g } = BF;
    const i = g.kap.indexOf(c);
    if (i < 0) return;
    g.kap.splice(i, 1);
    g.kapseln++;
    if (u) u.kap++;
    const dop = g.dop ? 2 : 1;
    if (c.k === 1) g.hp = Math.min(100, g.hp + 25 * dop);
    else if (c.k === 2) {
      const z = u || g.tu.find(x => x.seat === c.von) || g.tu[0];
      if (z) z.dreiBis = Math.max(z.dreiBis, g.uhr) + 8 * dop;
    } else g.zl = Math.max(g.zl, 5 * dop);
    melde('kw', c, u ? u.seat : -1);
  }
  function brocken(s, u, d) {
    const { g } = BF;
    if ((s.hp -= d) > 0) {
      melde('funke', s.x, s.y);
      return;
    }
    const i = g.stein.indexOf(s);
    if (i < 0) return;
    g.stein.splice(i, 1);
    const p = u ? punkte(u, 15 * LV[g.lv].m) : 0;
    melde('sw', s, u ? u.seat : -1, p);
    // Kugelblitz: springt auf Drohnen in der Nähe
    if (s.a === 1) {
      const hat = new Set();
      for (let n = 0; n < 4; n++) {
        const e = nahe(s, 170, hat);
        if (!e) break;
        hat.add(e);
        melde('bz', s, e);
        hurt(e, 3, e.x, e.y, u, 'kraft');
      }
    }
    // Lavabombe: zerplatzt in zwei kleine
    if (s.a === 2)
      for (const q of [-1, 1])
        BF.wellen.brockenNeu({
          x0: s.x, y0: s.y, vx: q * 70 + s.vx * 0.4, vy: -70, gr: 190, r: 10, hp: 1, a: 4, f: s.f + q,
        });
  }
  const RUND = { sturz: 26, mine: 17, schwarm: 18 };
  const trifft = (e, x, y, a, b) =>
    e.type === 'festung'
      ? BF.flug.festungTeil(e, x, y) >= 0
      : RUND[e.type]
        ? Math.hypot(e.x - x, e.y - y) < (RUND[e.type] + a) * e.z
        : Math.abs(e.x - x) < (e.r + a) * e.z && Math.abs(e.y - y) < (gross(e) ? 58 : e.r * 0.62 + b) * e.z;
  /* Ist etwas noch treffbar? Was schon am Schild ist, nur im Rückblick auf die Zeit davor. */
  const da = o => !(BF.REW && o.nix) && (!o.weg || (!!BF.REW && BF.REW.T < o.weg));
  /* Ein Stück Flug einer eigenen Kugel, in Schritten von höchstens 12 Pixeln. true, wenn sie etwas getroffen hat. */
  function kugel(b, dt) {
    const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 12)), s = dt / n;
    for (let i = 0; i < n; i++) {
      flug(b, s);
      if (imWirbel(b) || treffer(b)) return true;
    }
    return false;
  }
  /* Wind lenkt eigene Kugeln ab. Der Wirbelsturm wandert nach der Uhr der Gegner, so rechnen Server und Browser
     denselben Ort. */
  const flug = (b, s) => {
      b.vx += BF.g.wind * s;
      b.x += b.vx * s;
      b.y += b.vy * s;
    },
    wirbelX = () => BF.W / 2 + Math.sin(BF.g.tau * 0.42 + BF.g.wave) * BF.W * 0.4,
    imWirbel = (o, m = 0) =>
      jetztEv('tornado') &&
      o.y > BF.H * 0.1 &&
      o.y < BF.H - 110 &&
      Math.abs(o.x - wirbelX()) < 20 + (BF.H - o.y) * 0.07 + m;
  /* Schwachstelle: jeder fünfte Treffer. Mit der Nova explodiert er. */
  function kritisch(z, x, y, u) {
    melde('kr', x, y);
    if (lv(u, 'nova'))
      for (const o of BF.g.en.slice())
        if (o !== z && !o.tot && !o.weg && Math.hypot(o.x - x, o.y - y) < 105 + (gross(o) ? 60 : 0))
          hurt(o, 2, o.x, o.y, u, 'splash');
  }
  function treffer(b) {
    const { g } = BF;
    // jede Kugel zählt höchstens einen Treffer
    const u = b.tu,
      T = u && u.touch,
      tf = T ? 22 : 15,
      t1 = T ? 14 : 4,
      t2 = T ? 16 : 8,
      zaehl = () => {
        if (u && !b.tr) {
          b.tr = 1;
          u.hits++;
          BF.g.hits++;
        }
      };
    for (const f of g.foe)
      if (da(f) && Math.hypot(f.x - b.x, f.y - b.y) < f.r + tf) {
        zaehl();
        abfang(f, u, b.d);
        return true;
      }
    for (const c of g.kap)
      if (Math.hypot(c.x - b.x, c.y - b.y) < 17 + tf) {
        sammle(c, u);
        return true;
      }
    for (const s of g.stein)
      if (da(s) && Math.hypot(s.x - b.x, s.y - b.y) < s.r + t2) {
        brocken(s, u, b.d);
        return true;
      }
    // Schildträger zuerst
    let z = null;
    for (const e of g.en)
      if (!e.tot && da(e) && !(b.hat && b.hat.has(e)) && trifft(e, b.x, b.y, t1, t2)) {
        if (!z || e.type === 'schild') z = e;
        if (e.type === 'schild') break;
      }
    if (z) {
      zaehl();
      const kr = u && lv(u, 'krit') && u.hits % 5 === 0,
        ja = hurt(z, b.d * (kr ? 3 : 1), b.x, b.y, u, 'kugel'),
        durch = ja && b.pi > 0 && !gross(z);
      if (kr && ja) kritisch(z, b.x, b.y, u);
      if (durch) {
        b.pi--;
        (b.hat = b.hat || new Set()).add(z);
        return false;
      }
      return true;
    }
    return false;
  }
  return {
    nahKreuzer, schutz, kern, hurt, punkte, ASSP, weg, basis, aufprall, faellig, abfang, sammle, brocken, RUND, trifft,
    da, kugel, flug, wirbelX, imWirbel,
  };
})();
