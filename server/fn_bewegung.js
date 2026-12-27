'use strict';
/* „Letzte Insel“ online: Kann jemand wirklich dorthin gekommen sein, wo der Browser ihn sieht? Einmal ohne und einmal
   mit
   Höhe. Ehrliche Spieler dürfen dabei nie zurückgesetzt werden, auch nicht bei langsamer Leitung.
   p ist die Verbindung, e die Figur dazu. Läuft nur auf dem Server. */
SV.fn_bewegung = (() => {
  const { uhr, sag, ganz } = SV.leitung;
  const { GANG, EDGE } = FN.werte;
  const { H, wet, inside, at, hitBox } = FN.gelaende;
  const { flur, sperrt2, drauf } = FN.bauen;
  const { hurt } = FN.leute;
  const { shove, nass2, fallSchaden } = FN.bewegung;
  const { geladen } = FN.schuss;
  const F3 = FN.hoehe, G = Math.round;
  /* Was im Browser schon fertig geladen ist, braucht hier vielleicht noch einen Augenblick */
  const knapp = e => {
    if (e.rel > 0 && e.rel < 0.16) geladen(e);
  };
  /* Haltung übernehmen (0 aufrecht, 1 Sprint, 2 geduckt, 3 rutscht, 4 zieht sich hoch) und damit das Höchsttempo: das
     aus der Tabelle und ein Zehntel dazu. Was ungleichmäßig ankommt, gleicht der Vorrat aus.
     Ohne Ausdauer gibt es keinen Sprint, gerutscht wird nur aus dem Sprint heraus und nicht endlos. Die Ausdauer zählt
     der Server selbst (takt) */
  const B = GANG,
    TEMPO = [B.lauf, B.sprint, B.duck, B.rutsch, B.lauf],
    RMAX = 3,
    stelle = (p, e, h) => {
      const T = uhr();
      if (h === 1) {
        // im Sprint bricht das Nachladen ab, auch wenn die Ausdauer hier schon verbraucht ist
        knapp(e);
        e.rel = 0;
      }
      // eine Sekunde Spielraum für Verzögerungen, danach erst wieder ab null
      if (e.puste <= -1) p.matt = true;
      else if (e.puste >= 0) p.matt = false;
      if (e.down || e.air > 0 || (h === 1 && p.matt)) h = 0;
      if (h === 3) {
        if (e.hal === 1) p.tr0 = T;
        else if (e.hal !== 3 || T - p.tr0 > RMAX) h = 2;
      }
      p.weg.nimm(0);
      p.weg.r = TEMPO[h] * (e.crown ? B.krone : 1) * 1.1;
      e.hal = h;
    };
  /* Neue Stelle annehmen, wenn sie zu Fuß oder am Schirm erreichbar ist und nicht in einer Wand liegt */
  const gehe = (p, e, x, y, a) => {
    ganz(x, -6000, 6000);
    ganz(y, -6000, 6000);
    ganz(a, 0, 6284);
    const d = Math.hypot(x - e.x, y - e.y), luft = e.air > 0, T = uhr(),
      /* Auf einer Rampe ist der Browser schon ein Stück höher oder noch ein Stück tiefer. Im Weg steht eine Wand erst,
         wenn sie es in beiden Höhen tut */
      hoch = Math.max(e.z, flur(x, y)) + 0.02,
      z = { x, y, z: hoch, tief: Math.max(e.z, hoch - EDGE) - 0.04, jung: T - JUNG };
    e.a = a / 1000;
    if (!luft) shove(z, im2);
    if (
      !(luft ? p.flug : e.down ? p.kriech : p.weg).nimm(d) ||
      Math.hypot(z.x - x, z.y - y) > 17 ||
      !(luft || frei2(e, z, x, y))
    ) {
      if (T - (p.korr || 0) > 0.15) {
        p.korr = T;
        // Aus einem Eck aus mehreren Wänden führt kein erlaubter Schritt. Wer darin landet, wird hinausgeschoben
        if (!luft) {
          for (let i = 0; i < 40 && shove(e, sperrt2); i++);
          e.z = flur(e.x, e.y);
        }
        sag(p, 'zurueck', G(e.x), G(e.y));
      }
      return;
    }
    const dt = Math.max(0.03, T - (p.pT || 0));
    p.pT = T;
    if (dt < 0.5) {
      e.vx = (x - e.x) / dt;
      e.vy = (y - e.y) / dt;
    }
    e.x = x;
    e.y = y;
    if (!luft) {
      e.z = flur(x, y);
      e.wet = nass2(e, e.z);
    }
  };
  /* 3D: dazu die Höhe z (in Hundertsteln einer Stufe). Nie im Boden, und zu Fuß nie höher als die Flugbahn eines
     Sprungs vom letzten Halt aus.
     Am Schirm geht es nur abwärts, und mindestens so schnell wie mit offenem Schirm. Wer unten ankommt, ist gelandet.
     */
  /* Flugbahn: so hoch über dem Absprung kann man t Sekunden später höchstens sein, danach geht es abwärts bis zum
     höchsten Falltempo */
  const SPRUNG = F3.JV ** 2 / 2 / F3.GRAV,
    bogen = t => {
      const u = Math.min(t, (F3.JV + F3.FALL) / F3.GRAV);
      return t < F3.JV / F3.GRAV ? SPRUNG : F3.JV * u - (F3.GRAV / 2) * u * u - F3.FALL * (t - u);
    };
  /* Letzter Halt: Höhe zb, Zeit tb, Flugzeit seitdem tl. tr: davon auf einem Dach zur Kante gerutscht. zh ist der
     höchste Punkt seitdem, zk die Höhe, in der sie nach einer Kante griff, tk die Zeit daran */
  const halt = (p, z, T) => {
    p.zb = p.zh = z;
    p.tb = T;
    p.tl = p.tr = p.tk = 0;
    p.zk = null;
  };
  /* Ist in Reichweite eine Kante, an der man sich in Höhe h noch hochzieht? */
  const KANTE = [...Array(8)].map((_, i) => [Math.cos((i * TAU) / 8) * 20, Math.sin((i * TAU) / 8) * 20]),
    kante = (p, x, y, h) =>
      KANTE.some(([u, v]) => {
        const o = F3.oben(x + u, y + v, F3.RS, F3.kopf({ z: h + 0.1 }));
        return o > h - 0.08 && o < p.zk + F3.KLETTER + 0.35;
      });
  /* Höchster Boden auf dem Weg zum neuen Ort (oder etwas zum Draufstehen), höchstens so hoch wie die Füße. Auch dicht
     daneben (r): die Orte sind gerundet, und der Weg war nicht genau gerade. Wer sich kaum bewegt, bekommt nur die
     Rundung, sonst könnte man neben einer Kante in der Luft stehen */
  const DANEBEN = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]],
    stufe = (e, x, y, h) => {
      const weg = Math.hypot(x - e.x, y - e.y),
        n = Math.max(1, Math.ceil(weg / 4)),
        r = Math.min(2, 0.75 + weg / 4),
        m = Math.max(e.z, h) + 0.05;
      let s = -9;
      for (let i = 0; i <= n; i++) {
        const u = e.x + ((x - e.x) * i) / n, v = e.y + ((y - e.y) * i) / n;
        for (const [c, d] of DANEBEN) {
          const b = F3.boden(u + c * r, v + d * r, m - F3.STEP);
          if (b > s && b <= m) s = b;
        }
        const o = F3.oben(u, v, F3.RS + 1 + r, m);
        if (o > s && o <= m) s = o;
      }
      return s;
    };
  /* Auf einem Dach, einem Zelt oder Lava kann man nicht stehen, nur kurz zur Kante rutschen (schub3) */
  const rutscht = (x, y, h) => {
    const o = F3.dach3(x, y, h + 0.03, 18);
    return !!o && h - F3.mass(o).o < 0.03;
  };
  /* Böden unter einem gerundeten Ort: der wahre Ort liegt bis zu einem halben Punkt daneben, an einer Kante also
     vielleicht auf der anderen Seite.
     Passt die Höhe nicht zum Boden genau dort, zählen auch die Ecken ringsum. */
  const ECKEN = [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]],
    boeden = (x, y, h) => {
      const b = F3.boden(x, y, h + 0.05);
      if (Math.abs(b - h) <= 0.05) return [b];
      const l = [b];
      for (const [u, v] of ECKEN) l.push(F3.boden(x + u, y + v, h + 0.05));
      return l;
    };
  /* Der Weg zum neuen Ort: an keiner Stelle tief in einem Hindernis. Geprüft alle 6 Einheiten, denn Hauswände sind 12
     dick. Unterwegs gilt die höhere von beiden Höhen, aber höchstens ein Sprung über dem Boden dort:
     Wer klettert, ist erst oben, wenn der Boden oben ist, und kommt so nicht über eine Wand am Fuß des Hangs. Wände,
     die gerade erst gebaut wurden, kennt der Browser vielleicht noch nicht. */
  const JUNG = 0.4,
    frei3 = (e, x, y, h) => {
      const n = Math.max(1, Math.ceil(Math.hypot(x - e.x, y - e.y) / 6)),
        z = Math.max(e.z, h),
        jung = uhr() - JUNG,
        // schon: hat jemand genau auf die Figur gebaut, darf sie aus dieser Wand heraus, auf welcher
        // Seite auch immer. Nur aus Wänden: im Haus kommt niemand einen Schritt weit
        schon = F3.drin3({ z: e.z, jung }, e.x, e.y, 17).filter(o => o.t === 'wall');
      if (!inside(x, y, 1.01)) return false;
      for (let i = 1; i <= n; i++) {
        const t = i / n,
          u = e.x + (x - e.x) * t,
          v = e.y + (y - e.y) * t,
          w = h > e.z ? e.z : e.z + (h - e.z) * t,
          q = { z: i === n ? h : Math.min(z, Math.max(w, F3.oben(u, v)) + SPRUNG), jung };
        if (F3.drin3(q, u, v, 17).some(o => !schon.includes(o))) return false;
      }
      return true;
    },
    /* Dasselbe in 2D, ohne Höhe. -2 heißt: tiefer als 17 im Hindernis, denn die Figur ist 15 breit. Das Ziel selbst
       prüft gehe */
    im2 = (q, o) => !(o.ab > q.jung) && sperrt2(q, o) && sperrt2({ z: q.tief }, o),
    frei2 = (e, q, x, y) => {
      const n = Math.ceil(Math.hypot(x - e.x, y - e.y) / 6),
        drin = (u, v) => at(u, v).filter(o => im2(q, o) && hitBox(o, u, v, -2)),
        schon = drin(e.x, e.y);
      for (let i = 1; i < n; i++)
        if (drin(e.x + ((x - e.x) * i) / n, e.y + ((y - e.y) * i) / n).some(o => !schon.includes(o))) return false;
      return true;
    };
  const FLUG = 1.5; // so weit darf der Browser im Flug daneben liegen
  const TIEF = -1.5; // so tief liegt kein Boden auf der Insel (gemessen: -1 in Senken)
  const gehe3 = (p, e, x, y, z, a, pt) => {
    let sturz = 0;
    const landet = (z, T) => {
      sturz = Math.max(sturz, fallSchaden(p.zh - z));
      halt(p, z, T);
    };
    ganz(x, -6000, 6000);
    ganz(y, -6000, 6000);
    ganz(z, -500, 2600);
    ganz(a, 0, 6284);
    if (pt != null) e.pt = ganz(pt, -1400, 1400) / 1000;
    const d = Math.hypot(x - e.x, y - e.y), luft = e.air > 0, T = uhr();
    e.a = a / 1000;
    /* Nach einer Korrektur zu Fuß kommen bei langsamer Leitung noch Orte an, die der Browser vorher abgeschickt hat.
       Sie zählen nicht, sonst liefe die Figur weiter, während der Browser zurückspringt, und die nächste Korrektur
       wäre fällig */
    const zurueck = () => {
      if (T - (p.korr || 0) > 0.15) {
        p.korr = T;
        p.warte = luft ? null : { x: e.x, y: e.y, bis: T + 0.5 };
        sag(p, 'zurueck', G(e.x), G(e.y), G(e.z * 100));
      }
    };
    if (p.warte) {
      if (!luft && T < p.warte.bis && Math.hypot(x - p.warte.x, y - p.warte.y) > 14) return false;
      p.warte = null;
    }
    /* Die Figur bei (u, v) auf den Boden stellen. Erst die Höhe, dann die Tiefe: über einem Dach ist überall Platz,
       darunter steckt sie im Haus. such: auch daneben suchen. Zurück kommt, ob sie dort frei steht */
    const stell = (u, v, w, such) => {
      e.x = u;
      e.y = v;
      e.z = w;
      for (let k = 0; k < 3; k++) {
        e.z = F3.boden(e.x, e.y, Math.max(e.z, H(e.x, e.y)));
        if (F3.tief3(e, e.x, e.y) <= 2) return true;
        if (!such || !F3.platz3(e, e.x, e.y)) return false;
      }
      return false;
    };
    /* Abgelehnt. Zu Fuß steht die Figur danach am Boden und in keinem Hindernis, sonst passte auch der nächste
       ehrliche Schritt nicht. Der Reihe nach: wo sie ist, auf ihrem letzten freien Platz oder dicht daneben,
       dicht neben der Stelle, wo sie ist, und zuletzt dort, wo der Browser sie sieht (nur nah und nicht durch Haus
       oder Mauer). Gerechnet wird nur, wenn auch eine Korrektur hinausgeht */
    const nein = () => {
      if (!luft && T - (p.korr || 0) > 0.15) {
        const { x: u, y: v, z: w } = e,
          f = p.frei,
          nah = Math.hypot(x - u, y - v) < 60 && !F3.quer3(e, u, v, x, y, true);
        if (
          !stell(u, v, w) &&
          !(f && Math.hypot(f.x - u, f.y - v) < 130 && stell(f.x, f.y, f.z, true)) &&
          !stell(u, v, w, true) &&
          !(nah && stell(x, y, w))
        )
          stell(u, v, w);
        halt(p, e.z, T);
      }
      zurueck();
      return false;
    };
    // tst: der Stampfer des Königs stößt auch Verwundete weiter, als sie kriechen könnten
    if (!(luft ? p.flug : e.down && T - (p.tst || 0) > 1 ? p.kriech : p.weg).nimm(d)) return nein();
    // b ist der tiefste Boden. Mit auf(t) steht man auf einem davon
    let h = z / 100,
      neu = false;
    const L = boeden(x, y, h),
      b = Math.min(...L),
      auf = t => h <= b + t || L.some(s => Math.abs(s - h) <= t);
    if (luft) {
      if (h > e.z + 0.05) h = e.z;
      const ta = T - (p.tAb || T), m = F3.FLUGZ + 0.5 - F3.SCHIRM * 0.8 * ta;
      if (h > m) h = Math.max(b, m);
      /* Abwärts höchstens im freien Fall. Der Schirm geht spätestens OFFEN über dem tiefsten Boden auf (1.2 für das
         Abbremsen), danach geht es langsamer */
      const tz = ta + 0.35,
        lo =
          Math.max(
            F3.FLUGZ - F3.FREI * tz,
            TIEF + F3.OFFEN - 1.2 - F3.SCHIRM * Math.max(0, tz - (F3.FLUGZ - TIEF - F3.OFFEN) / F3.FREI)
          ) - 0.3;
      if (h < lo) h = Math.min(e.z, lo);
      // Kleine Abweichungen gelten still: Die Korrektur käme mit einer alten Höhe an, und die nächste wäre fällig
      neu = Math.abs(h - z / 100) > FLUG;
      if (auf(0.05)) {
        e.x = x;
        e.y = y;
        e.z = Math.max(b, h);
        F3.landen3(e);
        e.grace = 10;
        halt(p, e.z, T);
        p.pT = T;
        if (neu) zurueck();
        return true;
      }
    } else {
      if (b > e.z + F3.KLETTER + 0.35) return nein(); // so hoch kommt man von hier aus nicht
      // STEP und die Rundung: Was noch höher liegt, ist eine Platte über ihr
      if (h < b - F3.STEP - 0.02) {
        h = b;
        // eine Platte, die eben erst unter ihr entstand, kennt der Browser vielleicht noch nicht
        neu = !at(x, y).some(o => o.ab > T - JUNG && drauf(o, x, y));
      }
      // höher als Klettern geht nicht auf einmal, und nie unter den Boden
      if (h > e.z + F3.KLETTER + 0.35) {
        h = Math.max(b, e.z);
        neu = true;
      }
      // nach einer Landung durch den Server oder in einer neuen Runde
      if (p.tb == null || p.tb < (p.tAb || 0)) halt(p, e.z, T);
      const steht = auf(0.08);
      if (!steht) {
        // in der Luft
        const lu = Math.max(0, T - (p.pT || T)),
          s = stufe(e, x, y, h);
        if (Math.max(0, e.z - s) + Math.max(0, h - s) <= 7 * clamp(lu, 0.05, 0.12) + 0.15)
          landet(s, T); // zwischen zwei Meldungen aufgesetzt und gleich wieder abgesprungen
        else if (p.tr < 0.3 && rutscht(x, y, h)) p.tr += lu;
        // stockt das Netz, ist das keine Flugzeit. Das gilt aber nur ab und zu
        else p.tl += lu > 0.12 && p.luecke.nimm(lu - 0.12) ? 0.12 : lu;
        // lässt sie los, fällt sie von hier aus
        if (e.hal === 4) {
          if (p.zk == null) p.zk = e.z;
          p.tk += lu;
          if (p.tk < B.klettern * F3.KLETTER + 0.5 && kante(p, x, y, h)) {
            p.zb = Math.max(p.zb, h);
            p.tl = 0;
          }
        }
        const hoch = p.zb + bogen(p.tl - 0.2 - B.nachsicht) + 0.02;
        p.zh = Math.max(p.zh, Math.min(h, hoch));
        // knapp darüber: still kappen
        if (h > hoch) {
          if (h > hoch + 0.25) neu = true;
          h = Math.max(b, hoch);
        }
      }
      if (!frei3(e, x, y, h)) return nein();
      if (steht) landet(h, T);
      if (F3.tief3({ z: h }, x, y) <= 2) p.frei = { x, y, z: h };
    }
    const dt = Math.max(0.03, T - (p.pT || 0));
    p.pT = T;
    if (dt < 0.5) {
      e.vx = (x - e.x) / dt;
      e.vy = (y - e.y) / dt;
    }
    e.x = x;
    e.y = y;
    e.z = h;
    if (!luft) {
      e.gr = auf(0.08);
      e.wet = e.gr && wet(x, y) && h < H(x, y) - 0.1;
    }
    if (neu) zurueck();
    if (sturz) hurt(e, sturz, null);
    return true;
  };
  return { halt, stelle, gehe, gehe3, knapp };
})();
