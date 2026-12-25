'use strict';
/* „Meine Kraft“: Tiere und Monster: wo sie erscheinen, was sie tun, was sie aushalten und fallen lassen.
   Läuft auch auf dem Server. */
MC.leben = (() => {
  const { WY, GLUT, ENDX, ENDM } = MC.werte;
  const { B, ID } = MC.bloecke;
  const { HAUT } = MC.rezepte;
  const { MOB } = MC.tiere;
  const { misch, los, hoehe } = MC.oberflaeche;
  const { SW, UW, UH, bauwerk } = MC.bauwerke;
  const { wasUnten, FEST, feste } = MC.untergrund;
  const { STADT, endstadt } = MC.ende;
  const { stueck, cxVon, at, dach, biom, solid, fluessig } = MC.welt;
  const { hell } = MC.licht;
  const { hits, body } = MC.koerper;
  const { um, ton, zug } = MC.fluss;

  const neuTier = (typ, x, y) => ({
    id: (MC.g.cn = (MC.g.cn || 0) + 1), typ, x, y, vx: 0, vy: 0, hp: MOB[typ].hp, j: rnd(0.4, 1.4), p: rnd(0, 9),
    f: Math.random() < 0.5 ? -1 : 1, hit: 0, zorn: 0, alter: 0,
  });
  /* Bei welchem Bauwerk die Stelle liegt */
  function ortBei(x, y) {
    if (x > ENDM) {
      const c = endstadt(Math.floor((x - ENDX - 60) / STADT));
      return c && x >= c[0] - 1 && x < c[0] + 16 && y <= c[1] && y > c[1] - 30 ? 'endstadt' : '';
    }
    const f = feste(Math.floor((x - 500) / FEST));
    if (f && x >= f[0] && x < f[0] + 72 && y <= f[1] && y > f[1] - 13) return 'feste';
    if (y > 92) {
      const i = Math.floor(x / UW), j = Math.floor((y - 96) / UH);
      for (let a = i - 1; a <= i; a++)
        for (let c = Math.max(0, j - 1); c <= Math.min(3, j + 1); c++) {
          const w = wasUnten(a, c);
          if (w && x >= w[1] - 1 && x <= w[1] + w[3] && y <= w[2] + 1 && y > w[2] - w[4] - 1) return w[0];
        }
      return '';
    }
    const w = bauwerk(Math.floor(x / SW));
    return w && x >= w[1] - 4 && x < w[1] + w[2] + 4 && Math.abs(y - hoehe(w[1] + (w[2] >> 1))) < 34 ? w[0] : '';
  }
  /* Sucht für einen Spieler eine Stelle, die er gerade nicht ansieht, und ein Tier, das dort hinpasst */
  function erscheine(p) {
    const { g } = MC;
    const nahe = g.crit.filter(
        e => Math.abs(e.x - p.x) < 44 && !MOB[e.typ].gesch && !MOB[e.typ].boss && !MOB[e.typ].ding
      ),
      x = Math.floor(p.x + (Math.random() < 0.5 ? -1 : 1) * rnd(13, 30)),
      frei = g.mode === 'kreativ',
      ende = x > ENDM,
      tief = !ende && p.y > dach(Math.floor(p.x)) + 2;
    let y, wo;
    if (!stueck(cxVon(x))) return;
    if (tief) {
      y = Math.floor(p.y + rnd(-9, 9));
      for (let i = 0; i < 8 && !solid(x, y + 1); i++) y++;
      if (y >= WY - 3 || at(x, y) || !solid(x, y + 1)) return;
      wo = y > GLUT + 3 ? 'glut' : y > dach(x) ? 'hoehle' : null;
    } else {
      y = dach(x) - 1;
      if (y > WY - 5) return;
      wo = ende ? 'ende' : fluessig(x, y) === ID.wasser ? 'wasser' : at(x, y) && !B[at(x, y)].soft ? null : 'wiese';
      if (wo === 'wasser') {
        while (y > 1 && fluessig(x, y - 1)) y--;
        y += Math.floor(Math.random() * (dach(x) - y));
      }
    }
    if (!wo || y < 2) return;
    const l = hell(x, y), nacht = l < 0.3;
    if (wo === 'wiese' && nacht) wo = 'nacht';
    const q = biom(x, y),
      ort = ortBei(x, y),
      böse = nahe.filter(e => MOB[e.typ].feind === 1).length,
      liebe = nahe.length - böse,
      L = [];
    for (const k in MOB) {
      const M = MOB[k];
      if (M.feind === 1 ? frei || böse >= 6 : liebe >= 6) continue;
      if (M.ort) {
        if (M.ort.includes(ort) && (M.art !== 'schwimm' || wo === 'wasser'))
          for (let i = 0; i < M.g * 3; i++) L.push(k);
        continue;
      }
      if (M.wo === 'nie' || (M.bi && !M.bi.includes(q))) continue;
      if (
        (M.wo === wo && (wo !== 'hoehle' || nacht || (M.bi && !M.feind)) && (!M.dunkel || nacht)) ||
        (M.wo === 'nacht' && wo === 'hoehle' && nacht && k !== 'enderman' && k !== 'phantom' && !M.bi) ||
        (k === 'enderman' && (ende || q === 23))
      )
        for (let i = 0; i < M.g; i++) L.push(k);
    }
    if (!L.length) return;
    const typ = pick(L), M = MOB[typ];
    // ins Haus, nicht aufs Dach
    if (M.ort && (wo === 'wiese' || wo === 'nacht' || ende)) {
      y = ende
        ? endstadt(Math.floor((x - ENDX - 60) / STADT))[1] - 1 - 7 * Math.floor(Math.random() * 4)
        : hoehe(x) - 1 - (ort === 'anwesen' ? 6 * Math.floor(Math.random() * 3) : 0);
      for (let i = 0; i < 8 && hits(x + 0.5, y + 0.99, M.w, M.h, 1); i++) y--;
    }
    if (hits(x + 0.5, y + 0.99, M.w, M.h, 1)) return;
    const n = M.feind || M.bi === undefined ? 1 : 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++)
      if (!hits(x + 0.5 + i * 0.3, y + 0.99, M.w, M.h, 1)) g.crit.push(neuTier(typ, x + 0.5 + i * 0.3, y + 0.99));
  }
  /* Monsterspawner: Was darin sitzt, ergibt sich aus dem Ort. Er arbeitet, solange jemand in der Nähe ist. Eine Fackel
     daneben hält ihn auf, außer in der Unterwelt und in Prüfkammern. */
  function kaefigArt(x, y) {
    const o = ortBei(x, y), z = misch(MC.g.s + 80, x, y);
    return o === 'festung'
      ? 'lohe'
      : o === 'bastion'
        ? 'magmawuerfel'
        : o === 'mine'
          ? 'hoehlenspinne'
          : o === 'feste'
            ? 'silberfisch'
            : o === 'kammer'
              ? los(['brise', 'brise', 'zombie', 'skelett'], z)
              : o === 'anwesen'
                ? 'spinne'
                : x > ENDM
                  ? 'endermite'
                  : los(['zombie', 'zombie', 'skelett', 'spinne'], z);
  }
  function kaefige(dt, ps) {
    const { g } = MC;
    if (g.mode === 'kreativ' || (g.kz = (g.kz || 0) - dt) > 0) return;
    g.kz = 1;
    const da = new Set();
    for (const p of ps)
      for (let c = cxVon(p.x) - 1; c <= cxVon(p.x) + 1; c++) {
        const s = !da.has(c) && g.ch.get(c);
        da.add(c);
        if (s)
          for (const q of s.kaefig) {
            const [x, y] = q;
            if (!ps.some(o => Math.hypot(o.x - x, o.y - y) < 16)) continue;
            q[2] = (q[2] === undefined ? rnd(1, 5) : q[2]) - 1;
            if (q[2] > 0) continue;
            q[2] = rnd(9, 24);
            const typ = kaefigArt(x, y),
              M = MOB[typ],
              egal = M.wo === 'glut' || typ === 'brise' || typ === 'silberfisch';
            if (g.crit.filter(e => e.typ === typ && Math.abs(e.x - x) < 9 && Math.abs(e.y - y) < 9).length >= 5)
              continue;
            for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n * 3 && n; i++) {
              const X = x + Math.floor(rnd(-4, 5)), Y = y + Math.floor(rnd(-1, 2));
              if (
                hits(X + 0.5, Y + 0.99, M.w, M.h, 1) ||
                (!solid(X, Y + 1) && M.art !== 'flug') ||
                (!egal && hell(X, Y) > 0.3)
              )
                continue;
              g.crit.push(neuTier(typ, X + 0.5, Y + 0.99));
              n--;
            }
            ton('kaefig', x, y);
          }
      }
  }
  const SCHWERE = { feuerball: 0, schall: 0, trank: 9, schwebe: 0, strahl: 0, wind: 0, drachenfeuer: 0, atem: 2 };
  /* Pfeile, Feuerbälle und alles andere, was fliegt und trifft. Abgewehrte (von) treffen andere Tiere */
  function geschoss(e, M, dt, { dx, dy }) {
    const { g } = MC;
    const G = SCHWERE[e.typ];
    e.vy += (G === undefined ? 5 : G) * dt;
    if (e.typ === 'schwebe') {
      const q = Math.hypot(dx, dy + 0.3) || 1;
      e.vx = lerp(e.vx, (dx / q) * M.v, dt * 2);
      e.vy = lerp(e.vy, ((dy + 0.3) / q) * M.v, dt * 2);
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    const X = Math.floor(e.x), Y = Math.floor(e.y - 0.1);
    if ((solid(X, Y) && !B[at(X, Y)].halb) || e.alter > (e.typ === 'atem' ? 1.6 : 4)) e.weg = 1;
    if (e.von) {
      const z = g.crit.find(q => {
        const N = MOB[q.typ];
        return !N.gesch && !N.ding && Math.abs(q.x - e.x) < N.w + 0.15 && e.y < q.y && e.y > q.y - N.h;
      });
      if (z) {
        e.weg = 1;
        z.hp -= 2;
        z.hit = 0.15;
        z.zorn = 5;
        if (z.hp <= 0 && !MOB[z.typ].boss) z.weg = 1;
      }
    }
  }
  /* Der Eisengolem schlägt Monster in seiner Nähe */
  function golem(e, dt) {
    const { g } = MC;
    if (e.typ === 'eisengolem' && (e.s = (e.s || 0) - dt) <= 0) {
      const z = g.crit.find(
        q => MOB[q.typ].feind === 1 && !MOB[q.typ].boss && Math.abs(q.x - e.x) < 2.4 && Math.abs(q.y - e.y) < 2
      );
      if (z) {
        e.s = 1.2;
        z.hp -= 7;
        z.vy = -9;
        z.kb = 0.4;
        z.hit = 0.15;
        if (z.hp <= 0) z.weg = 1;
      }
    }
  }
  /* Wie sich jede Art bewegt. Aus der Lage: p der nächste Spieler, dx, dy, d wie weit er weg ist, boese greift an,
     flucht läuft weg, nass im Wasser, w Richtung, schnell Tempo */
  const GANG = {
    fest(e, M, dt) {
      e.vx = e.vy = 0;
      e.gr = true;
    },
    flug(e, M, dt, { p, dx, boese, flucht, w }) {
      const zy = boese ? p.y - (M.schuss ? 4 : 1.4) : e.y + Math.sin(e.p * 2) * 1.2;
      e.vx = lerp(e.vx, (M.schuss && boese && Math.abs(dx) < 5 ? -w * 0.4 : w || e.f * 0.6) * M.v, dt * 3);
      if (e.kb <= 0)
        e.vy = lerp(
          e.vy,
          clamp((zy - e.y) * 1.5, -3, 3) + (solid(Math.floor(e.x), Math.floor(e.y + 0.6)) ? -2 : 0),
          dt * 3
        );
      // umdrehen nur, wer noch auf die Wand zufliegt: Der Schwung hält länger an als ein Bild
      if (e.wall && !boese && !flucht && e.vx * e.f > 0) e.f = e.r = -e.f;
    },
    schwimm(e, M, dt, { dy, boese, flucht, nass, w, schnell }) {
      if (nass) {
        e.vx = lerp(e.vx, w * M.v * schnell || e.f * 0.5, dt * 3);
        e.vy = lerp(e.vy, boese ? clamp(dy, -2, 2) : Math.sin(e.p) * 0.5, dt * 3);
        if (!fluessig(Math.floor(e.x), Math.floor(e.y - M.h)) && e.vy < 0) e.vy = 0.6;
        if (e.wall && !boese && !flucht && e.vx * e.f > 0) e.r = e.f = -e.f;
      } else {
        e.vy = Math.min(16, e.vy + 26 * dt);
        if (e.gr && Math.random() < dt * 3) {
          e.vy = -4;
          e.vx = rnd(-2, 2);
        }
      }
    },
    huepf(e, M, dt, { w }) {
      if (e.gr) {
        e.vx *= 0.8;
        if ((e.sp2 = (e.sp2 || 0.5) - dt) <= 0 && (w || M.feind)) {
          e.sp2 = rnd(0.6, 1.3);
          e.vy = -7.4;
          e.vx = (w || pick([-1, 1])) * M.v;
        }
      }
    },
    lauf(e, M, dt, { p, boese, w, schnell }) {
      e.vx = lerp(e.vx, (e.zu > 0 ? 0 : w) * M.v * schnell, Math.min(1, dt * 8));
      if (e.wall && w) {
        if (M.klettert && boese) e.vy = -4;
        else if (e.gr) e.vy = -8.6;
        else if (!boese && Math.random() < dt * 2) e.f = e.r = -e.f;
      }
      // Wer ihn ansieht, hält ihn auf
      if (e.typ === 'knarz' && boese && (p.f || 1) === Math.sign(e.x - p.x)) e.vx = 0;
      /* Friedliche laufen nicht über Kanten */
      if (
        !boese &&
        e.gr &&
        w &&
        !solid(Math.floor(e.x + w * 0.7), Math.floor(e.y + 0.5)) &&
        !solid(Math.floor(e.x + w * 0.7), Math.floor(e.y + 1.5)) &&
        !solid(Math.floor(e.x + w * 0.7), Math.floor(e.y + 2.5))
      ) {
        e.vx = 0;
        e.r = e.f = -e.f;
      }
    },
  };
  /* Alles, was auf Beinen steht, fällt und treibt im Wasser oben. Nach einem Treffer fliegt es erst einmal */
  function amBoden(e, M, dt, lage) {
    const { p, d, boese, nass } = lage;
    e.vy = Math.min(16, e.vy + 26 * dt);
    if (nass) e.vy = Math.max(-2.4, e.vy - 44 * dt);
    if (e.kb <= 0) GANG[M.art === 'huepf' ? 'huepf' : 'lauf'](e, M, dt, lage);
    if (e.typ === 'enderman' && boese && d > 6 && Math.random() < dt * 0.5) {
      const X = Math.floor(p.x + rnd(-4, 4)), Y = dach(X);
      if (Math.abs(Y - p.y) < 8 && !hits(X + 0.5, Y - 0.01, M.w, M.h, 1)) {
        e.x = X + 0.5;
        e.y = Y - 0.01;
      }
    }
  }
  function schiessen(e, M, dt, { p, dx, d, boese, nass }, neu) {
    if (
      M.schuss &&
      boese &&
      d < 14 &&
      (M.art !== 'schwimm' || nass) &&
      (e.s = (e.s === undefined ? 1.2 : e.s) - dt) <= 0
    ) {
      e.s = M.boss ? 3.2 : rnd(1.8, 2.8);
      const G = MOB[M.schuss],
        q = neuTier(M.schuss, e.x + Math.sign(dx) * 0.3, e.y - M.h * 0.7),
        L = Math.hypot(dx, p.y - 1 - q.y) || 1;
      q.vx = (dx / L) * G.v;
      q.vy =
        ((p.y - 1 - q.y) / L) * G.v -
        (M.schuss === 'pfeil' || M.schuss === 'spucke' ? (0.6 * L) / 4 : M.schuss === 'trank' ? L * 0.6 : 0);
      neu.push(q);
    }
  }
  /* Creeper: erst zischen, dann knallen. Wer weit genug weggeht, entkommt */
  function zuenden(e, M, dt, { d, boese }) {
    if (M.knall && boese) {
      if (d < 2.4 && !(e.zu > 0)) e.zu = 1.3;
      if (e.zu > 0) {
        e.zu -= dt;
        if (d > 4.5) e.zu = 0;
        else if (e.zu <= 0) {
          e.weg = 1;
          um.sag('knall', e.x, e.y - 0.8, 2);
        }
      }
    }
  }
  /* Weg ist, wer weit weg ist. Monster der Nacht verschwinden im Hellen. */
  function bleibt(e, dt, ps) {
    const M = MOB[e.typ];
    return (
      !e.weg &&
      e.y < WY + 4 &&
      ps.some(
        p =>
          Math.abs(e.x - p.x) < (e.typ === 'drache' || M.ding ? 260 : M.boss ? 90 : 46) &&
          Math.abs(e.y - p.y) < (M.ding || M.boss ? 200 : 60)
      ) &&
      !(
        M.feind === 1 &&
        !M.boss &&
        M.wo !== 'glut' &&
        M.wo !== 'wasser' &&
        M.wo !== 'ende' &&
        !M.ort &&
        Math.random() < dt * 0.5 &&
        hell(Math.floor(e.x), Math.max(0, Math.floor(e.y - 0.5))) > 0.75
      )
    );
  }
  /* ps sind alle Spieler der Welt, online rechnet das der Server. um.sag sagt Bescheid: knall x y r, wenn ein Creeper
     hochgeht */
  function critters(dt, ps) {
    const { g } = MC;
    for (const p of ps) if (Math.random() < dt * 0.7) erscheine(p);
    MC.drache.endeWache(ps);
    kaefige(dt, ps);
    const neu = [];
    for (const e of g.crit) {
      const M = MOB[e.typ],
        p = ps.reduce((a, c) => (dist(c, e) < dist(a, e) ? c : a));
      e.p += dt;
      e.hit -= dt;
      e.alter += dt;
      e.kb = (e.kb || 0) - dt;
      e.zorn -= dt;
      const dx = p.x - e.x, dy = p.y - 1 - (e.y - M.h / 2), d = Math.hypot(dx, dy);
      if (M.gesch) {
        geschoss(e, M, dt, { dx, dy });
        continue;
      }
      if (M.art === 'drache') {
        MC.drache.drache(e, dt, ps, neu);
        continue;
      }
      if (M.art === 'fest' && !M.schuss) continue;
      if (e.brennt > 0) {
        e.brennt -= dt;
        e.hp = Math.max(0.5, e.hp - dt);
      }
      const boese = g.mode !== 'kreativ' && (M.feind === 1 || e.zorn > 0) && d < (M.boss ? 40 : e.zorn > 0 ? 22 : 13),
        nass = fluessig(Math.floor(e.x), Math.floor(e.y - 0.3)),
        flucht = !M.feind && e.zorn > 0,
        // wer schon beim Spieler steht, bleibt stehen, sonst dreht er sich in jedem Bild um
        da = boese && Math.abs(dx) < 0.25;
      if ((boese || flucht) && !da) e.f = dx > 0 === boese ? 1 : -1;
      if (e.typ === 'eisengolem') golem(e, dt);
      e.b = boese ? 1 : 0;
      if ((e.j -= dt) <= 0 && !boese) {
        e.j = rnd(1.2, 4);
        e.r = pick([-1, 0, 0, 1]);
        if (e.r) e.f = e.r;
      }
      const w = da ? 0 : boese || flucht ? e.f : e.r || 0,
        schnell = flucht ? 1.7 : boese ? 1 : 0.6,
        lage = { p, dx, dy, d, boese, flucht, nass, w, schnell };
      const zg_ = nass ? zug(Math.floor(e.x), Math.floor(e.y - 0.3)) : 0;
      (M.art === 'fest' || M.art === 'flug' || M.art === 'schwimm' ? GANG[M.art] : amBoden)(e, M, dt, lage);
      schiessen(e, M, dt, lage, neu);
      zuenden(e, M, dt, lage);
      if (M.boss && boese && e.gr && Math.random() < dt * 0.4) e.vy = -11;
      if (fluessig(Math.floor(e.x), Math.floor(e.y - 0.3)) === ID.lava && M.wo !== 'glut' && !M.boss) e.weg = 1;
      if (zg_) e.vx += zg_ * dt * 9;
      body(e, dt, M.w, M.h, M.art !== 'flug');
    }
    g.crit.push(...neu);
    g.crit = g.crit.filter(e => bleibt(e, dt, ps));
  }
  /* st: Stufe des Schwerts, z: seine Verzauberungen. Wahr, wenn das Tier besiegt ist */
  function treffer(e, p, st, z = {}) {
    const { g } = MC;
    const M = MOB[e.typ];
    e.hp -= HAUT[st] + (z.schaerfe ? z.schaerfe * 0.7 + 0.3 : 0);
    e.hit = 0.15;
    e.zorn = M.feind ? 12 : 5;
    if (z.verbrennung && !M.ding) e.brennt = z.verbrennung * 3;
    if (!M.boss && !M.ding && M.art !== 'fest') {
      e.vx = Math.sign(e.x - p.x) * 6 * (1 + (z.rueckstoss || 0) * 0.6);
      e.vy = -4.5;
      e.kb = 0.25 + (z.rueckstoss || 0) * 0.1;
    }
    if (e.typ === 'wolf' || e.typ === 'zpiglin' || e.typ === 'piglin')
      for (const o of g.crit) if (o.typ === e.typ) o.zorn = 12;
    if (e.hp > 0) return false;
    g.crit = g.crit.filter(q => q !== e);
    if (e.typ === 'kristallE') {
      um.sag('knall', e.x, e.y - 0.6, 3);
      const d = g.crit.find(q => q.typ === 'drache');
      if (d && dist(d, e) < 60) d.hp = Math.max(1, d.hp - 10);
    }
    if (e.typ === 'drache') MC.drache.drachentot();
    return true;
  }
  /* Mit Schwungkraft trifft der Hieb auch die Nachbarn */
  const mitGetroffen = (e, z) =>
    z.schwung
      ? MC.g.crit.filter(
          q =>
            q !== e &&
            !MOB[q.typ].gesch &&
            !MOB[q.typ].boss &&
            !MOB[q.typ].ding &&
            Math.abs(q.x - e.x) < 1 + z.schwung * 0.6 &&
            Math.abs(q.y - e.y) < 1.5
        )
      : [];
  const tierBeute = (typ, pl = 0) =>
    MOB[typ].d
      .map(([n, max]) => [
        n,
        MOB[typ].boss
          ? max
          : B[n].t[0] === 'kopf_'
            ? Math.random() < 0.04 + pl * 0.02
              ? 1
              : 0
            : Math.floor(Math.random() * (max + 1 + pl)),
      ])
      .filter(q => q[1] > 0);
  /* Der Altar ruft den Wächter, aber nur in der Unterwelt und nur einen */
  const rufe = (x, y) => {
    const { g } = MC;
    if (y < GLUT || g.crit.some(e => e.typ === 'waechter')) return false;
    const e = neuTier('waechter', x + 0.5, y + 0.99);
    for (let i = 0; i < 6 && hits(e.x, e.y, 0.7, 2.8, 1); i++) e.y--;
    g.crit.push(e);
    return true;
  };
  return { neuTier, ortBei, kaefigArt, critters, treffer, mitGetroffen, tierBeute, rufe };
})();
