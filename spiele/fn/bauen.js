'use strict';
/* „Letzte Insel“: Bauen. Wand, Rampe und Boden stehen in einem festen Raster, halten einander und wachsen nach dem
   Setzen. Die Werte dazu stehen in BAU und BAUEN in werte.js. Läuft auch auf dem Server.
   Ein Bauteil ist ein Hindernis der Insel wie ein Baum oder Haus. Dazu hat es z0 (die Stufe, auf der es steht), d (die
   Blickrichtung in Vierteldrehungen, dorthin steigt eine Rampe an) und fest (es berührt selbst den Boden). */
FN.bauen = (() => {
  const { BAU, BAUEN, FELD, STOCK, EDGE } = FN.werte;
  const { H, at, hitBox, inside, join, del, off } = FN.gelaende;
  const { melde, lebt } = FN.leute;

  const RI = [[1, 0], [0, 1], [-1, 0], [0, -1]],
    LAGE = 0.08; // so weit liegt die Oberseite über der Stufe, sonst flimmerte sie im Boden
  const gebaut = o => !!BAU[o.t],
    platte = o => o.t === 'rampe' || o.t === 'boden'; // darauf läuft man, aufhalten können sie nur Kugeln

  const teil = (t, x, y, z0, d) => {
    const lang = t !== 'wall', quer = d % 2 === 1;
    return {
      t, x, y, z0, d, w: lang || quer ? FELD : BAUEN.dick, h: lang || !quer ? FELD : BAUEN.dick, hp: BAUEN.start,
      alt: 0, z: 0.2,
    };
  };
  /* Höhe der Oberseite einer Platte bei (x, y). Neben ihr gilt der nächste Rand */
  const flaeche = (o, x, y) => {
    const [u, v] = RI[o.d];
    return (
      o.z0 + LAGE + (o.t === 'rampe' ? STOCK * clamp(((x - o.x) * u + (y - o.y) * v) / FELD + 0.5, 0, 1) : 0)
    );
  };
  // ein halber Punkt mehr: genau auf der Naht zwischen zwei Platten fiele man sonst hindurch
  const drauf = (o, x, y) => platte(o) && hitBox(o, x, y, 0.5);
  /* Höhe in 2D: Dort gibt es kein Darunter, es zählt die oberste Platte */
  function flur(x, y) {
    let z = H(x, y);
    for (const o of at(x, y)) if (drauf(o, x, y)) z = Math.max(z, flaeche(o, x, y));
    return z;
  }
  /* Ragt die Wand o in 2D vor jemandem oder etwas in Höhe z auf? Von oben geht und schießt man über sie hinweg */
  const ragt = (o, z) => z + EDGE < o.z0 + STOCK && z + 1 > o.z0,
    sperrt2 = (e, o) => !platte(o) && !o.tuer && (o.t !== 'wall' || ragt(o, e.z)); // mit Tür ist es nur ein Dach

  /* ---------- Wohin kommt das nächste Teil? ---------- */
  const rampe = e => {
    const b = FN.g.raum.boden(e.x, e.y, e.z);
    return at(e.x, e.y).find(
      o => o.t === 'rampe' && drauf(o, e.x, e.y) && Math.abs(flaeche(o, e.x, e.y) - b) < 0.02
    );
  };
  /* Stufe, auf der ein Teil anschließt, das bei (x, y) an den Platz von e grenzt. Auf einer Rampe geht es unten oder
     oben weiter */
  function stock(e, x, y) {
    const r = rampe(e), b = FN.g.raum.boden(e.x, e.y, e.z);
    if (r) return r.z0 + STOCK * Math.round((flaeche(r, x, y) - LAGE - r.z0) / STOCK);
    return Math.floor(b + 0.31) + STOCK * Math.max(0, Math.floor((e.z - b) / STOCK));
  }
  const belegt = q => at(q.x, q.y).some(o => o.t === q.t && o.x === q.x && o.y === q.y && Math.abs(o.z0 - q.z0) < STOCK);
  /* Das Teil der Art t, das e in Richtung a bauen würde. mehr: so viele Stufen höher */
  function plan(e, t, mehr = 0, a = e.a) {
    const d = Math.round(a / (TAU / 4)) & 3, [u, v] = RI[d], mitte = q => (Math.floor(q / FELD) + 0.5) * FELD;
    if (t === 'wall') {
      // die nächste Feldgrenze voraus, seitlich dort, wohin man schaut
      const vor = e.x * u + e.y * v,
        k = Math.ceil((vor + BAUEN.nah) / FELD) * FELD,
        s = clamp((k - vor) * Math.tan(a - (d * TAU) / 4), -FELD / 2, FELD / 2),
        m = mitte(e.y * u - e.x * v + s);
      return teil(t, k * u - m * v, k * v + m * u, stock(e, e.x, e.y) + mehr, d);
    }
    const [zx, zy] = off(e.x, e.y, a, mehr ? 0 : BAUEN.vor), r = !mehr && rampe(e);
    let x = mitte(zx), y = mitte(zy);
    const hier = () => x === mitte(e.x) && y === mitte(e.y),
      weiter = () => ((x += u * FELD), (y += v * FELD)),
      neu = () => {
        const nx = clamp(e.x, x - FELD / 2, x + FELD / 2), ny = clamp(e.y, y - FELD / 2, y + FELD / 2);
        return teil(t, x, y, stock(e, nx, ny) + mehr, d);
      };
    if (r && hier()) weiter();
    const q = neu();
    if (!hier() || !belegt(q)) return q;
    weiter();
    return neu();
  }
  /* Kann e so weit greifen? Der Server fragt das bei jedem Teil, das ein Browser meldet */
  const reicht = (e, q) =>
    Math.max(Math.abs(q.x - e.x), Math.abs(q.y - e.y)) < FELD * 1.7 && q.z0 > e.z - 2.8 && q.z0 < e.z + 3.4;

  /* ---------- Was hält was? ---------- */
  const ecken = q => {
    const u = q.w / 2 - BAUEN.dick / 2, v = q.h / 2 - BAUEN.dick / 2;
    return [[0, 0], [-u, -v], [u, -v], [-u, v], [u, v]].map(([a, b]) => [q.x + a, q.y + b]);
  };
  const fest = q =>
    ecken(q).some(([x, y]) => FN.g.raum.halt(x, y) > (platte(q) ? flaeche(q, x, y) - LAGE : q.z0) - 0.15);
  // gerechnet wird mit den Kästen, in denen die Teile stecken, eine Rampe verbindet also auch an der Seite
  const hoch = q => (q.t === 'boden' ? 0 : STOCK),
    beruehrt = (a, b) =>
      Math.abs(a.x - b.x) <= (a.w + b.w) / 2 + 1 &&
      Math.abs(a.y - b.y) <= (a.h + b.h) / 2 + 1 &&
      a.z0 <= b.z0 + hoch(b) &&
      b.z0 <= a.z0 + hoch(a);
  function neben(q) {
    const l = new Set();
    for (const [x, y] of ecken(q)) for (const o of at(x, y)) if (o !== q && gebaut(o) && beruehrt(o, q)) l.add(o);
    return l;
  }
  /* Alle Teile, die ohne o keine Verbindung zum Boden mehr haben */
  function lose(o) {
    const l = new Set();
    for (const n of neben(o)) {
      if (l.has(n)) continue;
      const z = new Set([n]);
      let halt = false;
      for (const q of z) {
        if ((halt = q.fest)) break;
        for (const r of neben(q)) if (r !== o) z.add(r);
      }
      if (!halt) for (const q of z) l.add(q);
    }
    return [...l];
  }
  /* Darf q hier stehen? Ob jemand Holz hat, prüft bauen */
  function passt(q) {
    const { g } = FN, { x, y, z0 } = q, oben = platte(q) ? flaeche(q, x, y) : z0 + STOCK - 1;
    if (!g.bau || !inside(x, y, 0.97) || H(x, y) > oben + 0.5 || belegt(q)) return false;
    if (at(x, y).some(o => !gebaut(o) && o.t !== 'tree' && o.t !== 'rock' && hitBox(o, x, y, 10) && g.raum.stoert(o, z0, z0 + hoch(q))))
      return false;
    q.fest = fest(q);
    return q.fest || neben(q).size > 0;
  }

  /* ---------- Bauen und einstürzen ---------- */
  function bauen(e, q) {
    if (e.wood < BAUEN.preis || e.bcd > 0 || e.down || !passt(q)) return false;
    e.wood -= BAUEN.preis;
    e.bcd = BAUEN.pause;
    setze(q);
    return true;
  }
  /* Danach liegt Beute auf der Platte oder fällt hinunter, und wer dort steht, steht richtig */
  function umbau(l, tue) {
    const { I, men, raum } = FN.g,
      p = l.filter(platte),
      da = o => p.some(q => drauf(q, o.x, o.y)),
      dinge = p.length ? [...I.items, ...I.chests].filter(da) : [];
    dinge.forEach(FN.beute.liegt); // vorher, damit die alte Höhe gilt
    tue(I);
    for (const o of dinge) o.z3 = raum.boden(o.x, o.y, o.z3);
    if (p.length) for (const e of men) if (lebt(e) && da(e)) raum.heben(e);
  }
  function setze(q) {
    if (q.id == null) q.id = FN.g.nr++;
    if (q.fest == null) q.fest = fest(q);
    umbau([q], I => {
      I.ob.push(q);
      join(I, q);
    });
    melde('wa', q);
  }
  function weg(l) {
    umbau(l, I => l.forEach(o => del(I, o)));
    melde('br', l);
  }
  const bruch = o => {
    if (FN.g.I.ob.includes(o)) weg([o, ...lose(o)]);
  };
  function wachse(o, dt) {
    if (!(o.alt < BAUEN.wachs)) return;
    const d = Math.min(dt, BAUEN.wachs - o.alt);
    o.alt += d;
    o.hp += ((BAUEN.voll - BAUEN.start) * d) / BAUEN.wachs;
  }
  // 1: heil, 0: gleich kaputt, gemessen an dem, was es in seinem Alter haben kann
  const ganz = o => clamp(o.hp / lerp(BAUEN.start, BAUEN.voll, o.alt / BAUEN.wachs), 0, 1);
  return {
    RI, LAGE, gebaut, platte, teil, flaeche, drauf, flur, ragt, sperrt2, belegt, plan, reicht, passt, bauen, setze, weg,
    bruch, wachse, ganz,
  };
})();
