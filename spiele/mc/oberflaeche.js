'use strict';
/* „Meine Kraft“: Höhe und Landschaft an jeder Stelle, allein aus der Saat. Drei Fassungen: Rund um alte Bauten gelten
   die erste und zweite weiter.
   Läuft auch auf dem Server. */
MC.oberflaeche = (() => {
  const { SEE, BODEN, TIEF, ENDX, ENDM } = MC.werte;
  const { ENDE, ENDHOCH, MILD, WARM, KALTL, MILD2, WARM2, KALT2, HOELLE, MILD3, WARM3, KALT3 } = MC.landschaften;

  const misch = (s, x, y = 0) => {
      let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
      h = Math.imul(h ^ (h >>> 15), 2246822519);
      h = Math.imul(h ^ (h >>> 13), 3266489917);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    },
    weich = u => u * u * (3 - 2 * u);
  const n1 = (s, x) => {
    const i = Math.floor(x), a = misch(s, i);
    return (a + (misch(s, i + 1) - a) * weich(x - i)) * 2 - 1;
  };
  const n2 = (s, x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = weich(x - i),
      v = weich(y - j),
      a = misch(s, i, j),
      c = misch(s, i, j + 1),
      p = a + (misch(s, i + 1, j) - a) * u,
      q = c + (misch(s, i + 1, j + 1) - c) * u;
    return (p + (q - p) * v) * 2 - 1;
  };
  /* Ein Los aus einer Liste */
  const los = (l, z) => l[Math.min(l.length - 1, Math.floor(z * l.length))];

  /* ---------- Oberfläche ---------- */
  /* Drei Fassungen der Landschaft: Welten von früher behalten rund um ihre Bauten genau die alte, alles weiter draußen
     ist neu. g.v1 (von, bis): die erste, g.v2 (von, bis): die zweite, darin liegt auch g.v1. Sonst gilt die dritte */
  const frueher = x => !!MC.g.v1 && x >= MC.g.v1[0] && x <= MC.g.v1[1],
    zweite = x => !!MC.g.v2 && x >= MC.g.v2[0] && x <= MC.g.v2[1];
  /* Höhe des Bodens. Am Start und an einer alten Karte (g.alt) geht die Landschaft sanft über. f: Breite der Berge und
     Meere */
  function roheHoehe(x, F) {
    const { g } = MC;
    const A = g.alt, s = g.s;
    let d, z = BODEN;
    if (A) {
      const e = A.x + A.top.length - 1;
      if (x >= A.x && x <= e) return A.top[x - A.x];
      d = x < A.x ? A.x - x : x - e;
      z = A.top[x < A.x ? 0 : A.top.length - 1];
    } else d = x < -3 ? -3 - x : x > 10 ? x - 10 : 0;
    const k = n1(s + 3, x / (190 * F)), q = n1(s + 4, x / (330 * F)), r = n1(s + 5, x / 37), f = n1(s + 6, x / 11);
    let h = BODEN - k * 9 - r * 4 - f * 1.2;
    if (k < -0.32) h += (-0.32 - k) * 52;
    if (q > 0.3) h -= (q - 0.3) * 64 * (0.75 + 0.25 * r);
    if (d < 48) h = z + (h - z) * weich(d / 48);
    return clamp(Math.round(h), 12, TIEF - 4);
  }
  /* Dritte Fassung. Drei langsame Rauschen wie im Original: k Meer oder Land, e sanft oder rau, dazu Gipfel und Täler.
     Liefert Höhe + 256, wo Meer ist, + 512, wo Gebirge ist */
  const KNICK = [
    [-1, SEE + 32], [-0.62, SEE + 22], [-0.44, SEE + 9], [-0.36, SEE + 1], [-0.28, SEE - 3], [0, SEE - 6],
    [0.5, SEE - 10], [1, SEE - 16],
  ];
  function neueForm(x) {
    const s = MC.g.s,
      k = n1(s + 110, x / 620) * 0.75 + n1(s + 111, x / 170) * 0.25,
      e1 = n1(s + 112, x / 430),
      e = e1 * 0.85 + n1(s + 113, x / 120) * 0.15,
      land = clamp((k + 0.25) / 0.25, 0, 1),
      berg = weich(clamp((-e - 0.2) / 0.4, 0, 1)) * land,
      tafel = weich(clamp((n1(s + 114, x / 310) + 0.05) / 0.3, 0, 1)) * land;
    let i = 1;
    while (i < KNICK.length - 1 && k > KNICK[i][0]) i++;
    const [k0, h0] = KNICK[i - 1], [k1, h1] = KNICK[i], fein = n1(s + 116, x / 13);
    let h = h0 + ((h1 - h0) * (k - k0)) / (k1 - k0);
    // sanfte Hügel, mal flacher, mal höher
    h -= n1(s + 115, x / 46) * 3.4 + fein * 1.3 + (n1(s + 117, x / 260) + 1) * 2.5 * land * n1(s + 118, x / 70);
    if (berg) {
      const p = 1 - Math.abs(n1(s + 119, x / 95));
      h -= berg * (p * p * 36 + n1(s + 120, x / 21) * 5);
    }
    if (tafel) {
      // Tafeln mit Klippen: Die Höhe rastet in Stufen von 8 Blöcken ein
      const u = (h - n1(s + 121, x / 130) * 13 * tafel) / 8,
        st = Math.floor(u);
      h += ((st + weich(clamp((u - st - 0.42) / 0.12, 0, 1))) * 8 - h) * tafel;
    }
    const fluss = clamp((0.13 - Math.abs(n1(s + 122, x / 340))) / 0.09, 0, 1) * (berg < 0.6 ? land : 0);
    if (fluss && h < SEE + 4) h += (SEE + 4 - h) * weich(fluss);
    const d = x < -3 ? -3 - x : x > 10 ? x - 10 : 0;
    if (d < 48) h = BODEN + (h - BODEN) * weich(d / 48);
    return clamp(Math.round(h), 12, TIEF - 4) + (k < -0.26 ? 256 : 0) + (e1 < -0.42 && land > 0.5 ? 512 : 0);
  }
  /* Wird je Spalte oft gebraucht, darum gemerkt, solange es dieselbe Welt mit denselben Grenzen ist */
  const formen = new Map();
  let fuer = [];
  function form(x) {
    const { g } = MC;
    if (fuer[0] !== g || fuer[1] !== g.v1 || fuer[2] !== g.v2 || fuer[3] !== g.alt || formen.size > 30000) {
      formen.clear();
      fuer = [g, g.v1, g.v2, g.alt];
    }
    let f = formen.get(x);
    if (f === undefined) {
      const v = g.v2, d = !v ? 1e9 : x < v[0] ? v[0] - x : x - v[1];
      if (d <= 0) f = zweiteHoehe(x);
      else {
        f = neueForm(x);
        if (d < 64) {
          const h = f % 256, z = zweiteHoehe(x < v[0] ? v[0] : v[1]);
          f += Math.round(z + (h - z) * weich(d / 64)) - h;
        }
      }
      formen.set(x, f);
    }
    return f;
  }
  const hoehe = x => (x > ENDM ? MC.ende.endBoden(x) : form(x) % 256);
  function zweiteHoehe(x) {
    const v = MC.g.v1;
    if (!v) return roheHoehe(x, 1.4);
    const d = x < v[0] ? v[0] - x : x - v[1];
    if (d <= 0) return roheHoehe(x, 1);
    const h = roheHoehe(x, 1.4);
    if (d >= 48) return h;
    const z = roheHoehe(x < v[0] ? v[0] : v[1], 1);
    return Math.round(z + (h - z) * weich(d / 48));
  }
  const altHier = x => MC.g.alt && x >= MC.g.alt.x - 20 && x < MC.g.alt.x + MC.g.alt.top.length + 20;
  function neuesBiom(x, h) {
    const s = MC.g.s,
      u = x / 122,
      i = Math.floor(u),
      c = u - i < misch(s + 9, i) * 0.4 ? i - 1 : i,
      t = n1(s + 1, c * 0.17),
      kalt = t < -0.25,
      f = form(x);
    if (f & 256 && h > SEE + 1) return kalt ? 15 : t > 0.3 ? 19 : misch(s + 76, Math.round(x / 620)) < 0.45 ? 38 : 18;
    if (Math.abs(x) < 64) return 0;
    if (f & 256 && h > SEE - 5) return kalt ? 11 : 14;
    if (f & 512) return los([35, 36, 12], misch(s + 75, Math.round(x / 430)));
    // weich gleicht aus, dass die Mitte öfter fällt. Sonst kämen die Enden der Listen fast nie
    const nass = weich(clamp(0.5 + n1(s + 123, c * 0.45) * 0.43 + (misch(s + 2, c) - 0.5) * 0.34, 0, 1));
    return los(kalt ? KALT3 : t > 0.25 ? WARM3 : MILD3, nass);
  }
  function biomBei(x, h) {
    if (x > ENDM) return Math.abs(x - ENDX) < 260 ? ENDE : ENDHOCH;
    if (!zweite(x)) return neuesBiom(x, h);
    const s = MC.g.s,
      neu = !frueher(x),
      u = x / (neu ? 240 : 150),
      i = Math.floor(u),
      c = u - i < misch(s + 9, i) * 0.4 ? i - 1 : i,
      t = n1(s + 1, c * 0.37),
      kalt = t < -0.22;
    /* Welcher Berg, welches Meer: ein Los je Gipfel und je Becken (462 und 266: die Abstände aus roheHoehe), sonst
       zerfielen sie in schmale Streifen */
    const berg = neu ? misch(s + 75, Math.round(x / 462)) : 1,
      meer = neu ? misch(s + 76, Math.round(x / 266)) : 1;
    if (h > SEE + 1) return kalt ? 15 : t > 0.3 ? 19 : meer < 0.45 ? 38 : 18;
    if (Math.abs(x) < 64 || altHier(x)) return 0;
    if (h > SEE - 2 && !(neu && kalt)) return kalt ? 11 : 14;
    if (neu ? h < 50 && n1(s + 4, x / 462) > 0.62 : h < 41) return berg < 0.33 ? 35 : berg < 0.66 ? 36 : 12;
    return los(
      neu ? (kalt ? KALT2 : t > 0.22 ? WARM2 : MILD2) : kalt ? KALTL : t > 0.22 ? WARM : MILD,
      misch(s + 2, c)
    );
  }
  /* Unter der Glut: welche Unterwelt. w wählt den Wald, q Seelensand oder Basalt */
  const unten = x => (frueher(x) ? [n1(MC.g.s + 37, x / 40), 0] : [n1(MC.g.s + 37, x / 56), n1(MC.g.s + 70, x / 130)]),
    hoelle = x => {
      const [w, q] = unten(x);
      return q < -0.36 ? 21 : q > 0.36 ? 24 : w > 0.3 ? 22 : w < -0.3 ? 23 : HOELLE;
    };
  return { misch, n1, n2, los, frueher, zweite, form, hoehe, altHier, biomBei, unten, hoelle };
})();
