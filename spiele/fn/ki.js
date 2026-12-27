'use strict';
/* „Letzte Insel“: die Computer-Mitspieler. Alle paar Zehntelsekunden schauen und horchen sie (merke) und entscheiden,
   was sie tun (plane). Das steht dann in e.b.tut, dazu gibt es in TUN je einen Eintrag. Dazwischen laufen, zielen und
   schießen sie in jedem Schritt, mit denselben Regeln wie Menschen. Läuft auch auf dem Server. */
FN.ki = (() => {
  const { WP, LV, RM, HEIL, KRIECH, BAUEN, FELD, STUFE } = FN.werte;
  const { off, inside, at, hitBox, H, imHaus } = FN.gelaende;
  const { fuehrer, freund, helfbar, steht, lebt } = FN.leute;
  const { turn, dreh, gang } = FN.bewegung;
  const { pickup, tausch, oeffnen, OEFFNEN, greifbar, hart, hacken } = FN.beute;
  const { RI, gebaut, bruch, bauen, plan, teil } = FN.bauen;
  const { shoot, lade, wechsle, dick } = FN.schuss;
  const { schuss: stoss, takt: rueck } = FN.rueckstoss;
  const { suche } = FN.wege;

  /* Wesen. abstand: Faktor für den Abstand im Kampf, leben: Leben und Schild, unter denen es Deckung sucht, neugier: so
     oft geht es einem Geräusch nach, waffen und mittel: so viele Waffen und Heilungen will es haben, lieb: Waffe, die
     es vorzieht */
  const WESEN = {
    mutig: { abstand: 0.75, leben: 35, neugier: 0.8, waffen: 1, mittel: 1, lieb: 'schrot' },
    vorsichtig: { abstand: 1.15, leben: 85, neugier: 0.25, waffen: 2, mittel: 2, lieb: 'sturm' },
    scharf: { abstand: 1.4, leben: 65, neugier: 0.35, waffen: 2, mittel: 1, lieb: 'fern' },
    sammler: { abstand: 1, leben: 60, neugier: 0.2, waffen: 3, mittel: 3, lieb: 'sturm' },
  };
  /* Sehen und hören, Weiten in Einheiten. kegel: halber Sichtkegel, nah: das bemerkt man auch von hinten. Die Schritte
     stehen in der Reihenfolge von e.hal: aufrecht, Sprint, geduckt, rutscht. gedaechtnis: Sekunden, in denen man nach
     jemandem sucht, posten: Sichtweite der Wachen, getroffen: so viel weiter sieht man nach einem Treffer */
  const SINNE = {
    kegel: Math.PI / 3, nah: 55, schuss: 950, schritt: [300, 420, 45, 400], gedaechtnis: 9, posten: 390, getroffen: 1.8,
  };
  /* Je Waffe: der liebste Abstand und wie viele Schüsse eine Salve hat */
  const KAMPF = {
    pistole: [170, 2, 4], sturm: [210, 3, 7], schrot: [95, 1, 2], fern: [400, 1, 1], koenig: [230, 4, 8],
  };
  /* Zielen: Der Arm folgt wie an einer Feder, schwingt ein wenig über und kommt zurück. feder: wie schnell, je Stufe,
     daempf: unter 1 schwingt sie über. mit: so viel davon, was sie hinterherhinkt, gleicht er durch Vorhalten aus. fehler: Anteil von err in LV, am Anfang und nach lange Zielen */
  const ARM = { feder: [7, 9.5, 13], daempf: 0.6, mit: 0.8, fehler: [0.5, 0.26], lange: 1.6 };
  const WACHE = 190; // so weit geht eine Wache von ihrem Platz weg

  const kopf = () => ({
    tk: rnd(0, 0.4), tut: 'landen', art: WESEN[pick(Object.keys(WESEN))],
    // Gegner, den er sieht, und was er vom letzten weiß: Ort, Zeit, wer
    tg: null, wo: null, von: null, feind: null, auf: 0,
    // Zielen: Reaktion, Tempo des Arms, Fehler, Zeit am Ziel, Rest der Salve, Pause
    re: 0, va: 0, vp: 0, err: 0, zt: 0, salve: 0, pause: 0,
    // Laufen: Ziel, Weg dorthin, eilig, zur Seite, ducken, ausweichen
    ziel: null, eil: false, pfad: null, pfadZu: null, frag: null, neu: 0, hoch: null, seite: Math.random() < 0.5 ? 1 : -1, sw: 0, du: 0,
    st: 0, sa: 0, n: 0, um: 0,
    bis: 0, ding: null, nie: new Set(), offen: 0, teile: [], wc: 0, dk: 0, fl: 0, hieb: 0, such: 0,
  });

  /* ---------- Was er hat ---------- */
  const stufe = () => LV.indexOf(FN.g.lv),
    gewehr = e => e.w[e.i] && WP[e.w[e.i].k],
    bewaffnet = e => e.w.some(w => w && WP[w.k]),
    kraft = e => e.hp + e.sh + e.zs;
  // Platz mit der Heilung, die er jetzt brauchen kann, sonst -1
  function mittel(e) {
    const hat = k => e.w.findIndex(w => w && w.k === k), geht = k => hat(k) >= 0 && e[HEIL[k].was] <= HEIL[k].bis - 0.8 * HEIL[k].gibt;
    const k = (e.hp < 50 ? ['verband', 'gross', 'klein'] : ['gross', 'klein', 'verband']).find(geht);
    return k ? hat(k) : -1;
  }
  const satt = e => {
    const { art } = e.b, n = e.w.filter(w => w && WP[w.k]).length;
    return n >= art.waffen && e.w.filter(w => w && HEIL[w.k]).length >= art.mittel;
  };
  /* Die Waffe, die auf diese Entfernung am besten passt. Er wechselt nur, wenn es sich lohnt */
  function waffeFuer(e, d) {
    const wert = w => {
      const K = w && WP[w.k];
      if (!K) return 0;
      const passt = d > K.rng * 0.95 ? 0.05 : 1 - Math.min(0.7, Math.abs(d - KAMPF[w.k][0]) / 500);
      return passt * RM[w.r] * (w.m > 0 ? 1 : 0.35) * (w.k === e.b.art.lieb ? 1.25 : 1);
    };
    let i = e.i, best = wert(e.w[i]) * 1.25;
    e.w.forEach((w, j) => {
      if (wert(w) > best) {
        best = wert(w);
        i = j;
      }
    });
    if (i !== e.i) wechsle(e, i);
  }

  /* ---------- Sehen, hören, merken ---------- */
  const laut = o => (o.her < 0.35 ? SINNE.schuss : o.mv && o.gr !== false ? SINNE.schritt[o.hal] || 0 : 0);
  function merke(e) {
    const { g } = FN, { b, post: P } = e, zeit = g.time, W = gewehr(e);
    const T = team(e);
    // nie alle auf einen Menschen, nur wen er selbst angegriffen hat, der darf sich immer wehren
    const voll = p =>
      g.all.filter(o => o.b && !o.dead && o !== e && o.b.tg === p).length >= (stufe() === 2 ? 3 : 2) &&
      !(p === b.feind && b.auf > 0);
    if (b.von) {
      // getroffen: Er weiß ungefähr, woher es kam
      const q = b.von, d = dist(e, q) * 0.12;
      b.feind = q;
      b.auf = 5;
      if (!b.tg) b.wo = { x: q.x + rnd(-d, d), y: q.y + rnd(-d, d), z: q.z, t: zeit, e: q };
      if (!P) wehre(e, q);
      b.von = null;
    }
    let weit = P ? SINNE.posten : g.lv.see * (W && W.fov ? 1.5 : 1), best = null, bd = 1e9, ton = null, td = 1e9;
    if (b.auf > 0) weit *= SINNE.getroffen;
    // im Team eines Menschen hilft man auch gegen den König
    for (const o of T && T.mensch && g.boss.q.on ? g.men : g.all) {
      if (o === e || !lebt(o) || freund(e, o)) continue;
      const d = dist(e, o) * (o.down ? 1.6 : 1);
      if (d > weit && d > SINNE.schuss) continue;
      if (o.mensch && (P ? o.grace > 8 : o.grace > 0 || voll(o))) continue;
      const vorn = d < SINNE.nah || Math.abs(dreh(e.a, Math.atan2(o.y - e.y, o.x - e.x))) < SINNE.kegel;
      if (d < bd && d < weit && vorn && g.raum.sicht(e, o)) {
        best = o;
        bd = d;
      } else if (d < td && d < laut(o)) {
        ton = o;
        td = d;
      }
    }
    if (best) {
      if (best !== b.tg && !(b.wo && b.wo.e === best && zeit - b.wo.t < 1)) {
        b.re = rnd(...g.lv.re) + (P ? 0.35 : 0);
        b.zt = b.pause = 0;
        b.salve = 3;
        b.err = rnd(-1, 1) * g.lv.err;
      }
      b.wo = { x: best.x, y: best.y, z: best.z, t: zeit, e: best };
    } else if (ton && !(b.wo && zeit - b.wo.t < 3) && Math.random() < b.art.neugier * 0.25) {
      // gehört: je weiter weg, desto ungenauer
      const q = td * 0.2;
      b.wo = { x: ton.x + rnd(-q, q), y: ton.y + rnd(-q, q), z: ton.z, t: zeit, e: ton };
    }
    b.tg = best;
    if (b.wo && (zeit - b.wo.t > SINNE.gedaechtnis || (b.wo.e.dead && !best))) b.wo = null;
  }
  const team = e => (!e.post && FN.g.tg > 1 && e.tm >= 0 ? FN.g.teams[e.tm] : null);

  /* ---------- Bauen ---------- */
  /* Unter Beschuss eine Wand. Steht der Gegner höher, eine Rampe hinauf und vorn eine Wand davor */
  function wehre(e, q) {
    const { g } = FN, { b } = e;
    if (!g.bau || g.time < b.wc || e.wood < BAUEN.preis) return;
    b.wc = g.time + 3;
    if (Math.random() > g.lv.baut) return;
    const a = Math.atan2(q.y - e.y, q.x - e.x);
    if (q.z > e.z + 0.9 && e.wood >= 2 * BAUEN.preis) {
      const r = plan(e, 'rampe', 0, a), [u, v] = RI[r.d];
      b.teile = [teil('wall', r.x + (u * FELD) / 2, r.y + (v * FELD) / 2, r.z0, r.d), r];
      b.hoch = { a, bis: g.time + 1.3 };
    } else b.teile = [plan(e, 'wall', 0, a)];
  }

  /* ---------- Deckung ---------- */
  /* Ein Platz in der Nähe, den q nicht sieht: hinter einem Haus, Stein oder einer Kiste. Sonst null */
  function versteck(e, q) {
    const { g } = FN, da = new Set();
    for (const u of [-150, 0, 150]) for (const v of [-150, 0, 150]) for (const o of at(e.x + u, e.y + v)) da.add(o);
    let best = null, bd = 260;
    for (const o of da) {
      if (o.t === 'tree' || o.low || o.tuer || o.t === 'rampe' || o.t === 'boden') continue;
      const [x, y] = off(o.x, o.y, Math.atan2(o.y - q.y, o.x - q.x), (o.w ? Math.hypot(o.w, o.h) / 2 : o.r) + 24),
        d = Math.hypot(x - e.x, y - e.y);
      if (d > bd || Math.abs(H(x, y) - e.z) > 0.6 || !inside(x, y, 0.95) || at(x, y).some(p => p.t !== 'tree' && !p.tuer && hitBox(p, x, y, 16)))
        continue;
      if (g.raum.sicht({ ...e, x, y }, { hal: 0, ...q })) continue;
      best = { x, y };
      bd = d;
    }
    return best;
  }

  /* ---------- Plündern ---------- */
  /* Mitspieler eines Menschen nehmen ihm nichts vor der Nase weg */
  const meins = (e, o) => {
    const T = team(e), L = T && T.mensch && fuehrer(T);
    return !L || !L.mensch || dist(L, o) > 160;
  };
  const brauchbar = (e, o) => {
    if (o.k === 'wd') return FN.g.bau && e.wood < 60;
    if (o.k !== 'w') return false;
    const frei = e.w.includes(null);
    if (HEIL[o.w.k]) return frei || e.w.some(w => w && w.k === o.w.k && w.m < HEIL[w.k].mag);
    return e.w.filter(w => w && WP[w.k]).length < Math.max(2, e.b.art.waffen) ? frei : e.w.some(w => w && w.k === o.w.k && w.r < o.w.r);
  };
  /* Die nächste Truhe oder das nächste Ding, das er brauchen kann, höchstens weit entfernt. Die Königsburg meidet er */
  function fund(e, weit) {
    const { g } = FN, { nie } = e.b, s = g.st, B = g.I.burg, T = team(e);
    const eng = s.ph > 0 || s.wait < 12, r = eng ? Math.max(60, s.nr * 0.95) : 1e9;
    let best = null, bd = weit;
    const pruefe = (o, k) => {
      const d = dist(e, o) * k;
      if (d > bd || nie.has(o) || Math.hypot(o.x - s.nx, o.y - s.ny) > r || Math.hypot(o.x - B.x, o.y - B.y) < B.R + 40) return;
      if (!meins(e, o) || (T && T.ms.some(m => m !== e && m.b && !m.dead && m.b.ding === o))) return;
      best = o;
      bd = d;
    };
    for (const c of g.I.chests) if (!c.open && !c.lock) pruefe(c, 1);
    for (const o of g.I.items) if (brauchbar(e, o)) pruefe(o, 0.8);
    return best;
  }
  const weg = o => o.open || o.gone;
  function sammle(e) {
    if (!meins(e, e)) return;
    const o = pickup(e);
    if (!o || HEIL[o.w.k]) return;
    // alles voll: die schlechteste Waffe gegen eine bessere tauschen
    let j = -1;
    e.w.forEach((w, i) => w && WP[w.k] && w.r < o.w.r && (j < 0 || w.r < e.w[j].r) && (j = i));
    if (j < 0 || e.rel > 0) return;
    if (j !== e.i) wechsle(e, j);
    tausch(e, o);
  }

  /* ---------- Entscheiden ---------- */
  function plane(e) {
    const { g } = FN, { b, post: P } = e, { art, tg } = b, s = g.st, zeit = g.time, T = team(e), L = T && fuehrer(T);
    const tut = (was, ziel, eil = false) => {
      b.tut = was;
      b.ziel = ziel;
      b.eil = eil;
    };
    const waffe = bewaffnet(e), arg = kraft(e) < art.leben;
    if (P) {
      if (tg) waffeFuer(e, dist(e, tg));
      tut(tg ? 'kampf' : 'posten', P);
      return;
    }
    /* Team helfen: Menschen holt man auch von weiter her */
    let hilf = null, hd = 900;
    if (T)
      for (const m of T.ms) {
        if (m === e || !m.down || m.dead || (tg && dist(e, tg) < (m.mensch ? 240 : 380))) continue;
        const d = dist(e, m) * (m.mensch ? 0.6 : 1);
        if (d < hd) {
          hd = d;
          hilf = m;
        }
      }
    if (hilf) {
      tut('helfen', hilf, true);
      return;
    }
    /* Sturmflucht: so früh los, dass die Zeit reicht */
    const rand = Math.hypot(e.x - s.nx, e.y - s.ny) - Math.max(20, s.nr * 0.85),
      nass = Math.hypot(e.x - s.x, e.y - s.y) > s.r - 30,
      spaet = rand > 0 && rand / 120 > (s.wait > 0 ? s.wait : 0) - (art.leben > 80 ? 8 : 2);
    if (nass || (spaet && !(tg && waffe && dist(e, tg) < 220))) {
      if (b.tut !== 'sturm' || !b.zone || b.zone.ph !== s.ph) {
        const [x, y] = off(s.nx, s.ny, rnd(0, TAU), s.nr * rnd(0.2, 0.7));
        b.zone = { x, y, ph: s.ph };
      }
      if (tg && waffe) waffeFuer(e, dist(e, tg));
      tut('sturm', b.zone, !tg || nass);
      return;
    }
    /* Kämpfen, Deckung, Flanken */
    if (tg && waffe) {
      const d = dist(e, tg);
      if (b.tut === 'heilen' && e.rel > 0 && e.rel < 0.7) return; // gleich fertig
      if ((b.tut === 'deckung' || b.tut === 'flanken') && zeit < b.bis) return;
      waffeFuer(e, d);
      const W = e.w[e.i], leer = W && W.m <= 0 && e.rel > 0.8;
      if ((arg || leer) && zeit > b.dk) {
        b.dk = zeit + 3;
        const q = Math.random() < g.lv.deckt && versteck(e, tg);
        if (q) {
          b.bis = zeit + 2.2;
          tut('deckung', q, d > 120);
          return;
        }
        if (arg) wehre(e, tg);
      }
      if (b.tut !== 'kampf' && b.tut !== 'flanken' && zeit > b.fl) {
        b.fl = zeit + 8;
        if (Math.random() < g.lv.flankt && d > 150) {
          // in weitem Bogen an die Seite
          const [x, y] = off(tg.x, tg.y, Math.atan2(e.y - tg.y, e.x - tg.x) + b.seite * rnd(1.3, 1.9), Math.min(d, 240));
          if (inside(x, y, 0.95)) {
            b.bis = zeit + 4.5;
            tut('flanken', { x, y }, true);
            return;
          }
        }
      }
      tut('kampf', null);
      return;
    }
    const sicher = !b.wo || zeit - b.wo.t > 2, m = mittel(e);
    /* in Deckung heilt er oder lädt nach, danach geht es weiter */
    if (m >= 0 && (sicher || arg || b.tut === 'deckung' || b.tut === 'heilen')) {
      tut('heilen', null);
      return;
    }
    if (b.tut === 'deckung' && zeit < b.bis + 2 && (dist(e, b.ziel) > 20 || e.rel > 0)) return;
    if (b.tut === 'flanken' && zeit < b.bis) return;
    if (b.wo && waffe && !arg && dist(e, b.wo) < SINNE.schuss) {
      tut('untersuchen', b.wo);
      return;
    }
    /* Plündern, bis er genug hat. Wer dem Anführer folgt, geht dafür nicht weit weg */
    const nah = L && L !== e ? 420 : waffe ? 800 : 2600;
    if (b.ding && (weg(b.ding) || zeit > b.bis)) {
      if (!weg(b.ding)) b.nie.add(b.ding);
      b.ding = null;
    }
    if (!b.ding && (!L || L === e || dist(e, L) < 700)) {
      b.ding = fund(e, satt(e) ? 150 : nah);
      b.bis = zeit + 6 + (b.ding ? dist(e, b.ding) / 90 : 0);
      b.offen = 0;
    }
    if (b.ding) {
      tut('pluendern', b.ding, !waffe);
      return;
    }
    /* Ziehen: beim Anführer bleiben oder zum nächsten Ort */
    if (L && L !== e) {
      const fern = dist(e, L);
      if (b.tut !== 'ziehen' || !b.ziel || dist(b.ziel, L) > 240 || Math.random() < 0.02) {
        const [x, y] = off(L.x, L.y, rnd(0, TAU), rnd(60, 160));
        tut('ziehen', { x, y });
      }
      b.eil = fern > 420;
      return;
    }
    if (b.tut !== 'ziehen' || !b.ziel || dist(e, b.ziel) < 46) tut('ziehen', reise());
  }
  /* Aus ein paar Zielen das nächste nehmen, um die Königsburg einen Bogen machen */
  function reise() {
    const { g } = FN, s = g.st, B = g.I.burg;
    let best = null, bd = 1e9;
    for (let i = 0; i < 5; i++) {
      const o = i < 3 ? pick(g.I.poi) : null,
        [x, y] = o
          ? off(o.x, o.y, rnd(0, TAU), o.R * 0.6)
          : off(s.nx, s.ny, rnd(0, TAU), Math.sqrt(Math.random()) * Math.min(s.nr || 60, 2200) * 0.85),
        d = Math.hypot(x - s.nx, y - s.ny);
      if (d < bd && d < Math.max(60, s.nr * 0.9) && inside(x, y, 0.9) && Math.hypot(x - B.x, y - B.y) > B.R + 40) {
        bd = d * rnd(0.5, 1);
        best = { x, y };
      }
    }
    if (best) return best;
    const [x, y] = off(s.nx, s.ny, rnd(0, TAU), (s.nr || 60) * 0.5);
    return { x, y };
  }

  /* ---------- Laufen ---------- */
  /* Richtung nach q: das letzte Stück geradeaus, sonst auf dem Weg, den die Wegsuche findet */
  function richtung(e, q, dt) {
    const { b } = e, rest = dist(e, q);
    let z = q;
    const da = imHaus(q.x, q.y);
    if (rest > 170 || da !== imHaus(e.x, e.y)) {
      b.neu -= dt;
      const passt = b.pfad && b.pfadZu && dist(b.pfadZu, q) < 120 && b.pfadZu.haus === da;
      if (!passt && b.neu <= 0 && !b.frag) {
        b.neu = 1.2;
        suche(e, q.x, q.y);
      }
      if (passt) {
        while (b.pfad.length > 1 && Math.hypot(b.pfad[0][0] - e.x, b.pfad[0][1] - e.y) < (b.pfad[0][2] || 44)) b.pfad.shift();
        z = { x: b.pfad[0][0], y: b.pfad[0][1] };
      }
    } else b.pfad = null;
    const d = dist(e, z) || 1;
    return [(z.x - e.x) / d, (z.y - e.y) / d];
  }
  /* Was die Zustände in jedem Schritt tun. Zurück kommt [x, y], wohin er laufen will. nah: so dicht heran */
  const zu = (nah, langsam = 1) => (e, dt) => {
    if (dist(e, e.b.ziel) <= nah) return [0, 0];
    return richtung(e, e.b.ziel, dt).map(v => v * langsam);
  };
  const TUN = {
    landen: () => [0, 0],
    posten: zu(14, 0.8),
    ziehen: zu(30, 0.85),
    sturm: zu(30),
    deckung: zu(12),
    pluendern(e, dt) {
      const { b } = e, o = b.ding;
      if (!o) return [0, 0];
      const c = o.p != null, q = zu(c ? 36 : 6)(e, dt); // nur Truhen haben p, wie weit sie schon offen sind
      if (!c || q[0] || q[1]) return q;
      if (!greifbar(e, o)) {
        b.nie.add(o);
        b.ding = null;
      } else if (!o.open && (b.offen += dt) >= OEFFNEN) oeffnen(o);
      return q;
    },
    untersuchen(e, dt) {
      const { b } = e, q = zu(45)(e, dt);
      if (q[0] || q[1]) b.such = 0;
      else if ((b.such += dt) > 2.2) b.wo = null; // umgesehen, niemand da
      return q;
    },
    helfen(e, dt) {
      const o = e.b.ziel;
      if (o.down && !o.dead && dist(e, o) < 52 && helfbar(e, o)) {
        e.hilft = o;
        return [0, 0];
      }
      return zu(0)(e, dt);
    },
    heilen(e) {
      const m = mittel(e);
      e.b.du = 0.2;
      if (e.rel > 0 && !gewehr(e)) return [0, 0];
      if (m >= 0) {
        if (m !== e.i) wechsle(e, m);
        shoot(e);
      }
      return [0, 0];
    },
    flanken(e, dt) {
      const q = zu(40)(e, dt);
      if (!q[0] && !q[1]) e.b.bis = 0;
      return q;
    },
    /* Den passenden Abstand halten und dabei unregelmäßig zur Seite laufen */
    kampf(e, dt) {
      const { b, post: P } = e, { tg } = b, K = gewehr(e);
      if (!tg) return [0, 0];
      const d = dist(e, tg) || 1, x = (tg.x - e.x) / d, y = (tg.y - e.y) / d, will = K ? KAMPF[e.w[e.i].k][0] * b.art.abstand : 110;
      if (P && dist(e, P) > WACHE) return zu(0)(e, dt);
      if (b.hoch && FN.g.time < b.hoch.bis) return [Math.cos(b.hoch.a), Math.sin(b.hoch.a)];
      if ((b.sw -= dt) <= 0) {
        b.sw = rnd(0.35, 1.3);
        b.seite = pick([-1, -1, 1, 1, 0]);
        if (K && !b.seite && Math.random() < 0.6) b.du = b.sw;
      } else if (e.slow && b.sw < 0.9) b.seite *= -1;
      const r = clamp((d - will) / 90, -1, 1), s = b.seite * (1 - 0.35 * Math.abs(r));
      return [x * r - y * s, y * r + x * s];
    },
  };
  /* Ein Schritt in Richtung (x, y). Hält ihn etwas auf, weicht er zur Seite aus, hackt es weg oder bricht hindurch */
  function laufe(e, x, y, dt) {
    const { g } = FN, { b } = e, hopp = g.raum.springt(e, dt);
    e.klemm = null; // das Hindernis, das ihn gerade aufhält
    b.st -= dt;
    b.hieb -= dt;
    const will = Math.hypot(x, y) > 0.1;
    if (will && b.um > 0) [x, y] = [Math.cos(b.ua), Math.sin(b.ua)];
    else if (will && b.st > 0) {
      const c = Math.cos(b.sa), q = Math.sin(b.sa);
      [x, y] = [x * c - y * q, x * q + y * c];
    }
    e.duck = b.du > 0;
    const o = g.raum.geh(e, ...gang(e, x, y, b.eil && will && (e.rel <= 0 || b.tut === 'sturm'), e.zielt, dt), dt, hopp);
    if (!will || !e.slow) {
      b.n = Math.max(0, b.n - dt * 0.8);
      return;
    }
    e.klemm = o;
    if (o && gebaut(o)) {
      o.z = 0.1;
      if ((o.hp -= BAUEN.voll * dt) <= 0) bruch(o);
    } else if (o && b.hieb <= 0 && hart(e, o) && o.t !== 'rock' && b.tut !== 'kampf') {
      b.hieb = 0.4;
      e.chop = 0.3;
      hacken(e, o);
    }
    if (b.st > 0 || b.tut === 'kampf') return;
    const s = o ? Math.sign(x * (e.y - o.y) - y * (e.x - o.x)) || 1 : b.seite || 1;
    b.st = 0.5;
    b.sa = (b.n > 3 ? -s : s) * 1.35;
    if (++b.n > 4) {
      // sitzt fest: ein Stück ganz woanders hin und neu suchen
      b.n = 0;
      b.um = 1.6;
      b.ua = rnd(0, TAU);
      b.pfad = null;
    }
  }

  /* ---------- Zielen und schießen ---------- */
  /* Entfernung, Vorhalt in Sekunden und Winkel zu tg für eine Kugel mit dem Tempo v. mehr: Sekunden dazu */
  const vorhalt = (e, tg, v, mehr = 0) => {
    const d = dist(e, tg), l = (d / v) * 0.6 + mehr;
    return [d, l, Math.atan2(tg.y - e.y + (tg.vy ?? tg.ly) * l, tg.x - e.x + (tg.vx ?? tg.lx) * l)];
  };
  /* So zielt der König: Er dreht sich gleichmäßig mit */
  const zielen = (e, tg, v, err, k, dt) => {
    const [d, l, a] = vorhalt(e, tg, v), pt = e.pt || 0;
    e.a = turn(e.a, a + err, dt * k);
    e.pt = pt + clamp(FN.g.raum.neigung(e, tg, d, l, err) - pt, -dt * k, dt * k);
  };
  /* Eine gedämpfte Feder: x ist der Abstand vom Ziel, v das Tempo. Genau ausgerechnet, also bei jeder Bildrate gleich */
  function schwing(x, v, w, dt) {
    const z = ARM.daempf, u = w * Math.sqrt(1 - z * z), f = Math.exp(-z * w * dt), c = Math.cos(u * dt), s = Math.sin(u * dt);
    return [f * (x * c + ((v + z * w * x) / u) * s), f * (v * c - ((w * w * x + z * w * v) / u) * s)];
  }
  function feuern(e, dt) {
    const { g } = FN, { b } = e, { tg } = b, W = e.w[e.i], K = gewehr(e);
    if ((b.re -= dt) > 0 || !K) return;
    b.zt += dt;
    // Der Fehler wandert langsam und wird mit der Zeit am Ziel kleiner
    const q = Math.exp(-dt / 0.45), gross = g.lv.err * lerp(...ARM.fehler, clamp(b.zt / ARM.lange, 0, 1));
    b.err = b.err * q + (rnd(-1, 1) + rnd(-1, 1)) * 1.22 * gross * Math.sqrt(1 - q * q);
    const w = ARM.feder[stufe()], [d, l, a] = vorhalt(e, tg, K.v, ((2 * ARM.daempf) / w) * ARM.mit), [hoch, seit] = rueck(e, dt),
      x = -dreh(e.a, a + b.err), pz = g.raum.neigung(e, tg, d, l, b.err);
    e.zielt = !!K.genau && d > 230 && !e.down;
    let u, v;
    [u, b.va] = schwing(x, b.va, w, dt);
    [v, b.vp] = schwing((e.pt || 0) - pz, b.vp, w, dt);
    e.a += u - x + seit;
    e.pt = pz + v + hoch;
    // abdrücken, wenn der Lauf ungefähr auf dem Ziel liegt
    b.pause -= dt;
    const breit = Math.atan(dick(tg, 0, false) / d) * 1.5 + 0.03;
    if (b.pause > 0 || d > K.rng * 0.95 || Math.abs(u) > breit || Math.abs(v) > breit + 20 / STUFE) return;
    const m = W.m;
    shoot(e);
    if (W.m >= m) return;
    stoss(e, K);
    if (--b.salve <= 0) {
      const [, von, bis] = KAMPF[W.k];
      b.salve = irnd(von, bis);
      b.pause = rnd(0.3, 0.75) * [1.3, 0.9, 0.7][stufe()] + (e.post ? 0.3 : 0);
    }
  }
  /* Niemand zu sehen: dorthin schauen, wo der Gegner sein könnte, sonst nach vorn und dabei umherblicken */
  function schaue(e, x, y, dt) {
    const { b } = e, { wo } = b, zeit = FN.g.time;
    e.zielt = false;
    e.pt = (e.pt || 0) * Math.exp(-3 * dt);
    b.va = b.vp = 0;
    const blick = Math.sin(zeit * 1.4 + (e.id || 0)) * 0.6, laeuft = Math.hypot(x, y) > 0.1;
    if (b.eil && laeuft) e.a = turn(e.a, Math.atan2(y, x), dt * 9);
    else if (wo && (zeit - wo.t < 2.5 || !laeuft) && dist(e, wo) > 60)
      e.a = turn(e.a, Math.atan2(wo.y - e.y, wo.x - e.x) + (laeuft ? 0 : blick * 0.5), dt * 7);
    else if (laeuft) e.a = turn(e.a, Math.atan2(y, x) + blick, dt * 5);
    else e.a += (b.tut === 'untersuchen' ? 2.4 : 0.5) * Math.cos(zeit * 0.7 + (e.id || 0)) * dt;
    const W = e.w[e.i], K = gewehr(e);
    if (K && W.m < K.mag * 0.7 && e.rel <= 0 && !(b.eil && laeuft)) lade(e);
  }

  /* ---------- Ein Schritt ---------- */
  // Wer von allen Menschen weit weg ist, denkt seltener
  const abseits = e => !FN.g.all.some(o => o.mensch && !o.dead && dist(o, e) < 1500);
  function bot(e, dt) {
    const { b } = e, { g } = FN;
    for (const k of ['tk', 'auf', 'du', 'um']) b[k] -= dt;
    e.chop = Math.max(0, e.chop - dt);
    e.hilft = null;
    if (e.down) {
      kriechen(e, dt);
      return;
    }
    if (b.tk <= 0) {
      b.tk = rnd(0.16, 0.3) * (abseits(e) ? 1.8 : 1);
      if (!e.post) sammle(e);
      merke(e);
      plane(e);
      // zurück zur Waffe, wenn er nicht mehr heilt
      if (b.tut !== 'heilen' && !gewehr(e) && bewaffnet(e)) waffeFuer(e, 200);
    }
    if (b.teile.length && e.bcd <= 0) bauen(e, b.teile.shift());
    const [x, y] = TUN[b.tut](e, dt), { tg } = b;
    if (e.hilft) {
      e.a = turn(e.a, Math.atan2(e.hilft.y - e.y, e.hilft.x - e.x), dt * 5);
      g.raum.geh(e, 0, 0, 0, dt);
      return;
    }
    laufe(e, x, y, dt);
    const schiesst = tg && lebt(tg) && gewehr(e) && !(b.eil && (x || y)) && b.tut !== 'heilen';
    schiesst ? feuern(e, dt) : schaue(e, x, y, dt);
  }
  /* Am Boden: zum nächsten Mitspieler kriechen, der noch steht */
  function kriechen(e, dt) {
    const { g } = FN;
    let z = null, zd = 1e9;
    for (const m of g.teams[e.tm].ms)
      if (m !== e && steht(m) && !m.wait && !(m.air > 0)) {
        const d = dist(e, m);
        if (d < zd) {
          zd = d;
          z = m;
        }
      }
    if (z && zd > 46) {
      g.raum.geh(e, z.x - e.x, z.y - e.y, KRIECH, dt);
      e.a = turn(e.a, Math.atan2(z.y - e.y, z.x - e.x), dt * 4);
    } else g.raum.geh(e, 0, 0, 0, dt);
  }
  return { WESEN, SINNE, kopf, zielen, schwing, merke, bot };
})();
