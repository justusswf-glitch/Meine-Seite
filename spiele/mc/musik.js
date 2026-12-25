'use strict';
/* „Meine Kraft“: ruhige Klavierstücke mit langen Pausen, dazu Schallplatten. Alles eigene Folgen.
   Läuft nur im Browser. */
MC.musik = (() => {
  const { rau, ab, auf, sinus, saege, filter, metall, saegen } = Snd;
  const { sin, max, min, floor } = Math;

  /* ---------- Musik: ruhige Klavierstücke mit langen Pausen, wie man es von dem Spiel kennt. Alles eigene Folgen, bei
     jedem Mal etwas anders. ---------- */
  const INSTR = {
    klavier: [
      3,
      f => () => {
        const S = Array.from({ length: 6 }, () => sinus()),
          n = filter();
        return t => {
          let y = 0;
          for (let k = 0; k < 6; k++)
            y +=
              S[k](f * (k + 1) * (1 + 0.0004 * k * k)) *
              [1, 0.42, 0.2, 0.12, 0.06, 0.04][k] *
              ab(t, [1.1, 0.7, 0.45, 0.3, 0.2, 0.14][k] * (300 / (f + 120)) ** 0.4);
          return (y + n(rau(), f * 3) * ab(t, 0.008) * 0.5) * auf(t, 0.004);
        };
      },
    ],
    flaeche: [
      4,
      f => () => {
        const s = saegen(3, 0.01), g = filter();
        return t => g(s(f), f * 1.6 + 200 * sin((Math.PI * t) / 4), 0.8) * sin(Math.PI * min(1, t / 4));
      },
    ],
    spieluhr: [
      1.8,
      f => () => {
        const a = sinus(), b = sinus();
        return t => (a(f) + 0.3 * b(f * 3.01) * ab(t, 0.08)) * auf(t, 0.002) * ab(t, 0.35);
      },
    ],
    bass: [
      1,
      f => () => {
        const s = sinus(), g = saege(), l = filter();
        return t => (s(f) + 0.4 * l(g(f), f * 4)) * auf(t, 0.005) * ab(t, 0.22);
      },
    ],
    pling: [
      1,
      f => () => {
        const a = sinus(), b = sinus();
        return t => (a(f) + 0.4 * b(f * 4) * ab(t, 0.03)) * auf(t, 0.002) * ab(t, 0.16);
      },
    ],
    floete: [
      0.9,
      f => () => {
        const a = sinus(), n = filter(1);
        return t =>
          (a(f * (1 + 0.006 * sin(TAU * 5 * t))) + n(rau(), f * 2, 5) * 0.25) * auf(t, 0.05) * min(1, (0.9 - t) / 0.3);
      },
    ],
    gitarre: [
      1.2,
      f => () => {
        const s = saege(), g = filter();
        return t => g(s(f), f * 2 + 3000 * ab(t, 0.05), 1.2) * auf(t, 0.002) * ab(t, 0.25);
      },
    ],
    xylo: [0.6, f => () => metall([[f, 1, 0.12], [f * 3.93, 0.35, 0.04], [f * 9.2, 0.1, 0.02]])],
    glocke: [2, f => () => metall([[f, 1, 0.6], [f * 2.01, 0.4, 0.4], [f * 2.98, 0.25, 0.25], [f * 5.2, 0.1, 0.1]])],
    kick: [
      0.4,
      () => () => {
        const s = sinus();
        return t => s(48 + 110 * ab(t, 0.03)) * ab(t, 0.09);
      },
    ],
    snare: [
      0.3,
      () => () => {
        const n = filter(1), s = sinus();
        return t => n(rau(), 2200, 0.7) * ab(t, 0.06) + s(190) * ab(t, 0.03) * 0.6;
      },
    ],
    hut: [
      0.12,
      () => () => {
        const n = filter(2);
        return t => n(rau(), 7000) * ab(t, 0.02);
      },
    ],
  };
  /* Klang unter dem Notenblock, je nach Block darunter (siehe TOENE in redstone.js) */
  const NOTE = [
      'pling', 'bass', 'kick', 'snare', 'gitarre', 'glocke', 'floete', 'spieluhr', 'xylo', 'pling', 'xylo', 'hut',
    ],
    NOKT = [0, -24, 0, 0, -12, 12, 0, 12, 12, -12, 12, 0];
  const STUECK = [
    { g: 57, l: [0, 2, 4, 7, 9], b: 66 }, { g: 53, l: [0, 2, 4, 6, 7, 9, 11], b: 58 },
    { g: 55, l: [0, 2, 3, 5, 7, 10], b: 62 }, { g: 60, l: [0, 2, 4, 5, 7, 9], b: 70 },
  ],
    DUNKEL = { g: 41, l: [0, 1, 3, 5, 7, 8], b: 46 },
    ENDEM = { g: 45, l: [0, 2, 3, 7, 8], b: 50 },
    KAMPF = { g: 38, l: [0, 2, 3, 5, 7, 8, 11], b: 138 };
  const PLATTEN = [
    { g: 50, l: [0, 2, 4, 7, 9], b: 112 }, { g: 48, l: [0, 3, 5, 6, 7, 10], b: 96 },
    { g: 52, l: [0, 2, 3, 5, 7, 9, 10], b: 126 },
  ];
  /* Ein Schritt (Achtel). a: was gerade gespielt wird, mit eigenem Gedächtnis. note(Instrument, Ton, Lautstärke, Seite)
     */
  function schritt(a, note) {
    const P = a.p,
      n = a.n++,
      R = Math.random,
      ton = s => P.g + P.l[((s % P.l.length) + P.l.length) % P.l.length] + 12 * floor(s / P.l.length);
    if (a.art === 'kampf') {
      const s = n % 16, t = floor(n / 16) % 4, w = [0, 5, 3, 4][t];
      if ([0, 3, 6, 8, 11, 14].includes(s)) note('bass', ton(w) - 12, 0.5, 0);
      if (s % 4 === 0) note('kick', 60, 0.6, 0);
      if (s === 4 || s === 12) note('snare', 60, 0.32, 0);
      if (s % 2) note('hut', 60, 0.1, 0.3);
      if (s % 2 === 0) note('gitarre', ton(w + [0, 2, 4, 7, 4, 2, 5, 4][s / 2]) + 12, 0.2, s % 4 ? 0.4 : -0.4);
      if (t === 3 && s > 9) note('snare', 60, 0.14 + s * 0.012, 0);
      return;
    }
    if (a.art === 'platte') {
      const s = n % 16, t = floor(n / 16) % 4, w = [0, 3, 1, 4][t];
      if (s % 4 === 0) note('kick', 60, 0.42, 0);
      if (s % 8 === 4) note('snare', 60, 0.22, 0);
      if (s % 2) note('hut', 60, 0.07, 0);
      if ([0, 3, 8, 11].includes(s)) note('bass', ton(w) - 12, 0.4, 0);
      if (n % 32 === 0) a.m = Array.from({ length: 8 }, () => (R() < 0.72 ? floor(R() * 7) : -1));
      const q = a.m[floor(s / 2)];
      if (s % 2 === 0 && q >= 0) note(n % 128 < 64 ? 'xylo' : 'pling', ton(w + q) + 24, 0.24, 0.15);
      return;
    }
    /* Ruhig: alle zwei Takte ein weicher Akkord, darüber wenige Töne, die sich in kleinen Schritten bewegen */
    if (n % 16 === 0) {
      a.w = [0, 3, 1, 4, 2][floor(R() * 5)];
      note('flaeche', ton(a.w), 0.16, -0.3);
      note('flaeche', ton(a.w + 2), 0.12, 0.3);
      note('klavier', ton(a.w) - 12, 0.3, 0);
    }
    if (n % 16 === 8 && R() < 0.6) note('klavier', ton(a.w + 2) - 12, 0.2, -0.1);
    if (R() < (n % 2 ? 0.16 : 0.42)) {
      a.s = max(1, min(11, (a.s || 5) + [-2, -1, -1, 1, 1, 2, 3, -3][floor(R() * 8)]));
      note(a.art === 'ende' ? 'spieluhr' : 'klavier', ton(a.s) + 12, 0.2 + R() * 0.14, R() * 0.5 - 0.25);
      if (R() < 0.22) note('klavier', ton(a.s + 2) + 12, 0.16, 0.2);
    }
  }
  return { INSTR, NOTE, NOKT, STUECK, DUNKEL, ENDEM, KAMPF, PLATTEN, schritt };
})();
