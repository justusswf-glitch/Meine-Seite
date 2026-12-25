'use strict';
/* „Stellung halten“: Instrumente, Schlagzeug und die Stücke je Karte. schritt schreibt die Noten für einen Taktteil.
   Läuft nur im Browser. */
BF.musik = (() => {
  const { rau, ab, auf, bis, sinus, filter, metall, saegen } = Snd;
  const { tanh, min, floor } = Math;
  const { blech } = BF.toene;

  /* ---------- Instrumente ----------
     [Dauer, Klang(Frequenz), endlos]. Jede dritte Tonhöhe wird gerechnet, die dazwischen spielt der Browser etwas
     schneller oder langsamer. */
  const INSTR = {
    flaeche: [
      4.4,
      f => () => {
        const s = saegen(6, 0.011), g = filter(), h = filter(1), w = sinus();
        return () => {
          const x = s(f) + 0.35 * s(f * 0.5);
          return g(x, 650 + 260 * w(0.23), 0.6) * 0.8 + h(x, 1150 + 200 * w(0.31), 2) * 0.35;
        };
      },
      1,
    ],
    chor: [
      4.4,
      f => () => {
        const s = saegen(6, 0.018), a = filter(1), b = filter(1), c = filter(1), v = sinus(), r = filter(1);
        return () => {
          const x = s(f * (1 + 0.005 * v(4.7))) + 0.08 * rau();
          return a(x, 640, 5) + 0.6 * b(x, 1080, 7) + 0.28 * c(x, 2650, 8) + r(rau(), 3200, 1) * 0.02;
        };
      },
      1,
    ],
    streich: [
      0.55,
      f => () => {
        const s = saegen(5, 0.009), g = filter(), b = filter(1), n = filter(1);
        return t =>
          g(s(f), f * 1.6 + f * 9 * ab(t, 0.09), 0.8) * auf(t, 0.008) * ab(t, 0.13) +
          b(s(f), 480, 2) * ab(t, 0.1) * 0.25 +
          n(rau(), 2600, 1.5) * ab(t, 0.012) * 0.3;
      },
    ],
    horn: [
      2.6,
      f => () => {
        const b = blech(f), c = blech(f * 1.003);
        return t => tanh(1.2 * (b(t) + c(t))) * (1 - bis(t, 1.7, 2.6));
      },
    ],
    stoss: [
      0.8,
      f => () => {
        const b = blech(f), c = blech(f * 0.5);
        return t => tanh(2 * (b(t) + 0.8 * c(t))) * (1 - bis(t, 0.12, 0.7));
      },
    ],
    bass: [
      0.5,
      f => () => {
        const s = saegen(2, 0.008), k = sinus(), g = filter();
        return t =>
          tanh(1.7 * (g(s(f), f * 2 + f * 14 * ab(t, 0.06), 1.1) * 0.7 + k(f) * 0.8)) * auf(t, 0.004) * ab(t, 0.17);
      },
    ],
    zupf: [
      0.6,
      f => () => {
        const a = saegen(3, 0.012), g = filter(), k = sinus();
        return t =>
          (g(a(f), f * 1.5 + 3400 * ab(t, 0.05), 1.8) + 0.3 * k(f * 2) * ab(t, 0.05)) * auf(t, 0.003) * ab(t, 0.13);
      },
    ],
    glocke: [
      2.4,
      f => () => {
        const a = sinus(), m = sinus(), b = sinus();
        return t =>
          a(f, 0.22 * m(f * 3.53) * ab(t, 0.25)) * auf(t, 0.003) * ab(t, 0.6) + 0.25 * b(f * 2.01) * ab(t, 0.3);
      },
    ],
  };
  /* Schlagzeug: Dauer, Klang */
  const SCHLAG = {
    kick: [
      0.5,
      () => {
        const s = sinus(), n = filter(1);
        return t => tanh(2 * s(42 + 150 * ab(t, 0.022)) * ab(t, 0.13)) + n(rau(), 3000, 1) * ab(t, 0.004) * 0.5;
      },
    ],
    taiko: [
      1.3,
      () => {
        const s = sinus(), q = sinus(), n = filter(), b = filter(1);
        return t =>
          tanh(
            1.8 *
              (s(52 + 58 * ab(t, 0.05)) * ab(t, 0.3) +
                0.4 * q(97 + 40 * ab(t, 0.03)) * ab(t, 0.14) +
                n(rau(), 240 + 2200 * ab(t, 0.02)) * ab(t, 0.05))
          ) +
          b(rau(), 180, 2) * ab(t, 0.35) * 0.25;
      },
    ],
    tom: [
      0.7,
      () => {
        const s = sinus(), n = filter(1);
        return t => tanh(1.6 * (s(98 + 90 * ab(t, 0.03)) * ab(t, 0.16) + n(rau(), 900, 1) * ab(t, 0.02)));
      },
    ],
    snare: [
      0.5,
      () => {
        const s = sinus(), n = filter(2), m = filter(1);
        return t =>
          tanh(
            1.5 *
              (s(178 + 70 * ab(t, 0.02)) * ab(t, 0.06) +
                n(rau(), 1900) * ab(t, 0.1) * 0.8 +
                m(rau(), 900, 1) * ab(t, 0.05))
          );
      },
    ],
    hut: [
      0.12,
      () => {
        const n = filter(2);
        return t => n(rau(), 7800) * ab(t, 0.022);
      },
    ],
    becken: [
      2.6,
      () => {
        const n = filter(2), m = metall([[3170, 0.1, 0.5], [4430, 0.1, 0.6], [5870, 0.08, 0.4], [7230, 0.07, 0.5]]);
        return t => n(rau(), 4200) * auf(t, 0.004) * ab(t, 0.7) * 0.7 + m(t) * 0.4;
      },
    ],
    steig: [
      2,
      () => {
        const n = filter(1);
        return t => n(rau(), 500 + 7000 * (t / 2) ** 2, 1.6) * (t / 2) ** 2;
      },
    ],
    herz: [
      0.5,
      () => {
        const s = sinus();
        return t => s(40 + 42 * ab(t, 0.03)) * (ab(t, 0.07) + (t > 0.17 ? 0.7 * ab(t - 0.17, 0.07) : 0));
      },
    ],
  };
  /* ---------- Musik ----------
     Eigene Stücke, je Karte eins, im Browser gespielt. Alle 16tel ruft takt() den nächsten Schritt auf. Wie dicht es
     klingt, hängt von der Lage ab:
     0 Ruhe zwischen den Wellen, 1 bis 3 je nach Welle und Zahl der Gegner, 4 Boss. Im zweiten und dritten Akt liegt
     alles höher.
     g: Grundton (MIDI), l: Tonleiter, b: Schläge pro Minute, a: Akkorde als Stufen der Leiter (je zwei Takte), i:
     Instrument der Läufe, m: Muster der Läufe, th: Thema */
  const MOLL = [0, 2, 3, 5, 7, 8, 10],
    DORISCH = [0, 2, 3, 5, 7, 9, 10],
    PHRYG = [0, 1, 4, 5, 7, 8, 10],
    HARM = [0, 2, 3, 5, 7, 8, 11];
  const STUECK = [
    { g: 38, l: MOLL, b: 98, a: [0, 5, 2, 6], i: 'zupf', m: [0, 4, 2, 4, 7, 4, 2, 4], th: 0 },
    { g: 40, l: PHRYG, b: 102, a: [0, 1, 0, 6], i: 'streich', m: [0, 0, 4, 0, 5, 4, 2, 1], th: 2 },
    { g: 36, l: HARM, b: 110, a: [0, 0, 5, 4], i: 'streich', m: [0, 2, 4, 0, 2, 4, 7, 4], th: 1 },
    { g: 33, l: DORISCH, b: 94, a: [0, 3, 0, 6], i: 'glocke', m: [0, 4, 7, 9, 7, 4, 2, 4], th: 0 },
    { g: 42, l: MOLL, b: 116, a: [0, 5, 3, 6], i: 'streich', m: [0, 7, 4, 7, 2, 7, 4, 7], th: 1 },
    { g: 43, l: MOLL, b: 104, a: [0, 2, 6, 3], i: 'zupf', m: [0, 2, 4, 7, 9, 7, 4, 2], th: 2 },
  ];
  /* Themen: je Akkord [Schritt, Ton über dem Grundton des Akkords, Länge], 32 Schritte lang */
  const THEMA = [
    [
      [[0, 4, 12], [12, 2, 4], [16, 0, 16]], [[0, 2, 12], [12, 4, 4], [16, 3, 8], [24, 2, 8]],
      [[0, 4, 12], [12, 6, 4], [16, 7, 16]], [[0, 7, 8], [8, 4, 8], [16, 2, 8], [24, 1, 8]],
    ],
    [
      [[0, 0, 8], [8, 2, 8], [16, 4, 16]], [[0, 4, 12], [12, 5, 4], [16, 4, 16]], [[0, 0, 8], [8, 4, 8], [16, 7, 16]],
      [[0, 7, 6], [6, 6, 2], [8, 4, 8], [16, 2, 16]],
    ],
    [
      [[0, 0, 6], [6, 1, 2], [8, 2, 8], [16, 4, 16]], [[0, 4, 6], [6, 2, 2], [8, 1, 8], [16, 0, 16]],
      [[0, 4, 6], [6, 5, 2], [8, 7, 8], [16, 4, 16]], [[0, 2, 8], [8, 4, 8], [16, 0, 16]],
    ],
  ];
  // Boss: eigene Akkorde, je einen Takt, und ein Motiv im tiefen Blech
  const BOSSA = [0, 0, 5, 4],
    RIFF = [[0, 0], [3, 0], [6, 1], [8, 0], [11, 0], [12, 4], [14, 2]];
  const TROMMEL = {
    kick: ['', '', 'x.......x.......', 'x...x...x...x...', 'x..x..x.x..x..x.'],
    taiko: ['', 'x...............', 'x..x..x.....x...', 'x..x..x...x.x...', 'x.xx..x.x.xx.xx.'],
    snare: ['', '', '....x.......x...', '....x.......x..x', '....x..x....x..x'],
    hut: ['', '', '..x...x...x...x.', 'x.x.x.x.x.x.x.x.', 'x.xxx.xxx.xxx.xx'],
  },
    TVOL = { kick: 0.36, taiko: 0.27, snare: 0.17, hut: 0.05 },
    BASS = ['', 'x.......x.......', 'x..x..x.x..x..x.', 'x.xxx.xxx.xxx.xx', 'x.xxx.xxx.xxx.xx'];
  /* Ein Schritt. z: n Schritt seit dem Anfang, st Dichte, ka Karte, ak Akt, d Sekunden je Schritt. aus:
     note(Instrument, Ton, Lautstärke, Sekunden, Seite) und schlag(Name, Lautstärke) */
  function schritt(z, aus) {
    const P = STUECK[z.ka] || STUECK[0],
      { n, st, d } = z,
      boss = st === 4,
      s = n % 16,
      takt = floor(n / 16),
      lang = boss ? 16 : 32,
      ak = boss ? BOSSA[takt % 4] : P.a[floor(n / 32) % 4],
      q = n % lang,
      g = P.g + [0, 2, 3][z.ak || 0],
      leiter = boss ? HARM : P.l,
      // dichte Stellen sind nicht viel lauter als ruhige
      ton = (stufe, okt = 0) => g + 12 * okt + leiter[(((ak + stufe) % 7) + 7) % 7] + 12 * floor((ak + stufe) / 7),
      teil = floor(n / 128) % 2,
      hv = 0.85 + 0.3 * Math.random(),
      lv = [1.3, 1.3, 1, 0.8, 0.7][st],
      note = (i, m, v, l, x) => aus.note(i, m, v * lv, l, x),
      schlag = (k, v) => aus.schlag(k, v * lv);
    if (q === 0)
      for (const [x, o, p] of [[0, 1, 0], [2, 1, -0.5], [4, 1, 0.5], ...(st === 0 ? [[7, 1, 0.2]] : [])])
        note((z.st === 0 && teil) || boss ? 'chor' : 'flaeche', ton(x, o), st === 0 ? 0.2 : 0.1, lang * d, p);
    if (st === 0) {
      for (const [a, x, l] of THEMA[P.th][floor(n / 32) % 4]) if (q === a) note('glocke', ton(x, 2), 0.24, l * d, 0.25);
      return;
    }
    if (BASS[st][s] === 'x') note('bass', ton(0, 0), (s % 4 ? 0.24 : 0.34) * hv * (st > 2 ? 0.8 : 1), d * 3);
    if (!boss && (st > 1 || s % 2 === 0)) {
      const x = P.m[(st > 1 ? n : n / 2) % 8];
      note(P.i, ton(x, 2), (s % 4 ? 0.15 : 0.23) * hv, d * 2, s % 2 ? 0.45 : -0.45);
    }
    if (boss) {
      for (const [a, x] of RIFF) if (s === a) note('stoss', ton(x, 1), 0.24 * hv, d * 3);
      note('streich', ton([0, 2, 4, 2][n % 4], 2), (s % 4 ? 0.1 : 0.17) * hv, d * 2, s % 2 ? 0.5 : -0.5);
      if (takt % 8 > 3)
        for (const [a, x, l] of THEMA[1][takt % 4])
          if (a < 16 && s === a) note('horn', ton(x, 1), 0.24, min(l, 16) * d, 0.15);
    } else if (teil || st === 3)
      for (const [a, x, l] of THEMA[P.th][floor(n / 32) % 4])
        if (q === a) {
          note(st === 1 ? 'glocke' : 'horn', ton(x, st === 1 ? 2 : 1), st === 1 ? 0.12 : 0.26, l * d, 0.1);
          if (st === 3) note('chor', ton(x, 2), 0.05, l * d, -0.2);
        }
    const voll = takt % 8 === 7 && s >= 8; // Übergang am Ende von acht Takten
    for (const k in TROMMEL) if (TROMMEL[k][st][s] === 'x' && !(voll && k === 'snare')) schlag(k, TVOL[k] * hv);
    if (voll && st > 1 && (s % 2 === 0 || s > 12)) schlag(s < 12 ? 'tom' : 'snare', (0.14 + 0.02 * s) * hv);
    if (takt % 8 === 6 && s === 8 && st > 1) schlag('steig', 0.14);
    if (takt % 8 === 0 && s === 0 && st > 1) schlag('becken', 0.2);
  }
  return { schritt, INSTR, SCHLAG, STUECK };
})();
