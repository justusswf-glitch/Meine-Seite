'use strict';
/* „Meine Kraft“: alle anderen Klänge und die endlosen Geräusche der Landschaften.
   Läuft nur im Browser. */
MC.toene = (() => {
  const { rau, ab, auf, bis, sinus, saege, filter, braun, knister, metall, saegen, glas } = Snd;
  const { sin, tanh, max, min } = Math;
  const { stimme, ruf, klapper, fauch, blasen, mische, spaeter, STIMME } = MC.stimmen;
  const { korn, STOFF, bums } = MC.material;

  /* ---------- Alles andere. T(Name, Dauer, Lautstärke, {n Fassungen, h Hall, j Streuung, min Abstand}, Klang)
     ---------- */
  const TON = {},
    T = (n, d, v, o, f) => {
      TON[n] = { d, v, n: 1, h: 0.1, j: 0.05, min: 0.04, ...o, f };
    };
  const harfe =
    (l, k = 0.4) =>
    () => {
      const S = l.map(([f]) => [sinus(), sinus(), sinus()]);
      return t => {
        let y = 0;
        l.forEach(([f, t0, v = 1], i) => {
          const q = t - t0;
          if (q >= 0)
            y +=
              v *
              (S[i][0](f) + 0.3 * S[i][1](f * 2) * ab(q, 0.12) + 0.12 * S[i][2](f * 4.02) * ab(q, 0.04)) *
              auf(q, 0.003) *
              ab(q, k);
        });
        return y;
      };
    };
  T('klick', 0.08, 0.13, { h: 0.02, j: 0.02 }, () => {
    const m = metall([[1400, 0.6, 0.008], [640, 0.8, 0.012]]), n = filter(1);
    return t => m(t) + n(rau(), 2600, 1.3) * ab(t, 0.004) * 1.4;
  });
  T('ziel', 1.1, 0.17, { h: 0.3, min: 0.1 }, harfe([[587.3, 0], [740, 0.08], [880, 0.16], [1174.7, 0.26, 1.1]], 0.3));
  T(
    'fortschritt',
    1.9,
    0.2,
    { h: 0.35, min: 0.4 },
    harfe([[392, 0], [523.3, 0.11], [659.3, 0.22], [784, 0.33], [1046.5, 0.5, 1.2], [1318.5, 0.52, 0.7]], 0.5)
  );
  T(
    'stufe',
    1.5,
    0.2,
    { h: 0.3, min: 0.2 },
    harfe([[523.3, 0, 0.8], [659.3, 0.07, 0.8], [784, 0.14, 0.8], [1046.5, 0.21], [1568, 0.3, 0.6]], 0.42)
  );
  T('xp', 0.4, 0.07, { n: 3, h: 0.14, j: 0.16, min: 0.05 }, i => {
    const a = sinus(), b = sinus(), f = [1320, 1568, 1760][i];
    return t => (a(f * (1 + 0.12 * bis(t, 0, 0.05))) + 0.35 * b(f * 2.99) * ab(t, 0.03)) * auf(t, 0.002) * ab(t, 0.08);
  });
  T(
    'sieg',
    3.4,
    0.3,
    { h: 0.4, min: 1 },
    harfe(
      [
        [293.7, 0], [370, 0.02], [440, 0.04], [587.3, 0.5], [740, 0.52], [880, 0.54], [1174.7, 1.05, 1.1],
        [587.3, 1.07], [440, 1.09],
      ],
      1
    )
  );
  T('au', 0.28, 0.26, { n: 3, h: 0.05 }, i =>
    mische(
      [bums(120 + i * 12, 0.05), 1],
      [korn(260, 500, 2000, 2, 0.04), 0.7],
      [
        ruf({ p: [[0, 196], [0.05, 240], [0.2, 150]], d: 0.2, v: 'a', w: 'o', h: 0.3, r: 2.4, e: [0.006, 0.1] }, '')[1],
        0.45,
      ]
    )(i)
  );
  T('tot', 1.5, 0.3, { h: 0.3 }, () => {
    const s = sinus(), n = filter(), g = harfe([[220, 0.05], [207.7, 0.35], [174.6, 0.7]], 0.5)();
    return t => g(t) * 0.6 + tanh(2 * (s(46 + 90 * ab(t, 0.08)) * ab(t, 0.3) + n(rau(), 400) * ab(t, 0.1)));
  });
  T('verbrannt', 0.6, 0.24, { n: 2 }, () => {
    const n = filter(2), b = filter(1);
    return t => n(rau(), 3800) * ab(t, 0.12) * 0.7 + b(rau(), 900, 1) * ab(t, 0.05);
  });
  T('sturz', 0.4, 0.3, {}, mische([bums(74, 0.09), 1], [klapper([210, 170], 0.02, [0, 0.04], 1.2, 700), 0.8]));
  T(
    'gluck',
    0.6,
    0.26,
    { n: 2 },
    mische(
      [blasen(60, 260, 900, 0.6), 1],
      [
        () => {
          const s = sinus();
          return t => s(150 + 90 * sin(TAU * 7 * t)) * auf(t, 0.02) * ab(t, 0.14);
        },
        0.6,
      ]
    )
  );
  T('plopp', 0.13, 0.1, { n: 3, h: 0.03, j: 0.18, min: 0.05 }, () => {
    const s = sinus();
    return t => s(420 + (1500 * t) / 0.1) * auf(t, 0.003) * ab(t, 0.028);
  });
  T(
    'truhe',
    0.75,
    0.24,
    { h: 0.12 },
    mische(
      [klapper([170, 215], 0.05, [0, 0.42], 0.9, 700), 1],
      [
        () => {
          const s = saege(), f = filter(1);
          return t => f(s(92 + 70 * bis(t, 0.05, 0.36)), 760, 6) * auf(t, 0.05) * (1 - bis(t, 0.3, 0.42));
        },
        0.7,
      ]
    )
  );
  T(
    'duenger',
    0.6,
    0.16,
    { n: 2 },
    mische([korn(300, 2200, 7000, 3, 0.12), 0.7], [glas([[1319, 0.02], [1760, 0.09], [2093, 0.16]], 0.12), 0.7])
  );
  T('essen', 0.62, 0.22, { n: 2, h: 0.02 }, i => {
    const k = knister(700, 3000, 2.4), b = filter();
    return t => {
      const q = t % 0.2;
      return tanh(k(520 * ab(q, 0.03)) * 1.1 + b(rau(), 420) * ab(q, 0.03) * 1.6) * (t < 0.6 ? 1 : 0);
    };
  });
  T('blaettern', 0.45, 0.15, {}, () => {
    const n = filter(1);
    return t => {
      const q = t < 0.2 ? t : t - 0.2;
      return n(rau(), 2400 + (3600 * q) / 0.2, 1.2) * auf(q, 0.03) * ab(q, 0.05);
    };
  });
  T(
    'bett',
    0.8,
    0.2,
    {},
    mische(
      [STOFF.wolle(2.4), 1],
      [spaeter(STOFF.wolle(3), 0.2), 0.8],
      [harfe([[329.6, 0.1, 0.4], [246.9, 0.4, 0.4]], 0.3), 0.4]
    )
  );
  T(
    'werken',
    0.42,
    0.2,
    { n: 2, h: 0.08 },
    mische([klapper([330, 420], 0.03, [0, 0.11, 0.19], 0.9, 1500), 1], [korn(120, 1200, 4200, 3, 0.1), 0.4])
  );
  T('amboss', 1.3, 0.2, { h: 0.25 }, () => {
    const L = [0, 0.24, 0.42].map(t0 => [
      metall([[1180, 0.6, 0.24], [1770, 0.5, 0.2], [2903, 0.35, 0.14], [4210, 0.2, 0.08], [420, 0.4, 0.05]]), t0,
    ]);
    return t => {
      let y = 0;
      for (const [m, t0] of L) if (t >= t0) y += m(t - t0);
      return y;
    };
  });
  T('ofen', 0.9, 0.22, {}, () => {
    const n = filter(), k = knister(900, 5000, 6);
    return t => n(rau(), 300 + 900 * auf(t, 0.2)) * auf(t, 0.12) * ab(t, 0.3) + k(110 * ab(t, 0.4)) * 0.6;
  });
  T('schleif', 1, 0.2, {}, () => {
    const n = filter(1), m = filter(1), w = sinus();
    return t => (n(rau(), 3300, 5) + m(rau(), 5200, 9)) * (0.6 + 0.4 * w(8)) * auf(t, 0.06) * min(1, (1 - t) / 0.2);
  });
  T(
    'zauber',
    1.9,
    0.24,
    { h: 0.45, min: 0.2 },
    mische(
      [harfe([[440, 0], [554.4, 0.09], [659.3, 0.18], [830.6, 0.27], [987.8, 0.36], [1318.5, 0.5]], 0.55), 1],
      [
        () => {
          const n = filter(1);
          return t => n(rau(), 800 + 5200 * bis(t, 0, 0.9), 4) * auf(t, 0.4) * ab(t, 0.4);
        },
        0.7,
      ]
    )
  );
  T('hieb', 0.24, 0.17, { n: 3, h: 0.03, j: 0.12 }, () => {
    const n = filter(1), s = sinus();
    return t =>
      n(rau(), 900 + 4200 * sin(Math.PI * min(1, t / 0.12)), 1.8) * auf(t, 0.03) * ab(t, 0.05) +
      s(95) * bis(t, 0.05, 0.06) * ab(max(0, t - 0.06), 0.035) * 0.8;
  });
  T('dornen', 0.35, 0.2, {}, klapper([2600, 3100, 2200], 0.03, [0, 0.03, 0.07], 0.8, 5000));
  T('sprung', 0.16, 0.045, { n: 2, h: 0 }, () => {
    const n = filter(1);
    return t => n(rau(), 700 + (2400 * t) / 0.12, 1.2) * auf(t, 0.03) * ab(t, 0.04);
  });
  T('feder', 0.5, 0.2, {}, () => {
    const s = sinus();
    return t =>
      s((190 + 420 * bis(t, 0, 0.12)) * (1 + 0.12 * sin(TAU * 17 * t) * ab(t, 0.15))) * auf(t, 0.004) * ab(t, 0.13);
  });
  T('platsch', 1, 0.3, { n: 3, h: 0.12, min: 0.12 }, i => {
    const n = filter(1), b = blasen(90, 350, 1500, 0.9)(), h = filter(2);
    return t =>
      tanh(
        1.6 *
          (n(rau(), 500 + 2100 * ab(t, 0.07) + i * 90, 0.8) * auf(t, 0.006) * ab(t, 0.14) * 1.3 +
            h(rau(), 4200) * auf(t, 0.03) * ab(t, 0.17) * 0.5)
      ) +
      b(t) * auf(t, 0.05) * ab(t, 0.3) * 0.7;
  });
  T('schwimm', 0.6, 0.12, { n: 3, min: 0.2 }, () => {
    const n = filter(1), b = blasen(60, 300, 1000, 0.6)();
    return t => n(rau(), 700 + 500 * sin((Math.PI * t) / 0.6), 1.4) * sin(Math.PI * min(1, t / 0.55)) ** 2 + b(t) * 0.4;
  });
  T('blubb', 0.7, 0.28, { n: 2, min: 0.15 }, () => {
    const s = sinus(), n = filter();
    return t => {
      const q = t % 0.23;
      return tanh(2 * (s(70 + 240 * q) * auf(q, 0.02) * ab(q, 0.07) + n(rau(), 260) * ab(q, 0.05)));
    };
  });
  T('zisch', 0.9, 0.24, { n: 2, min: 0.15 }, () => {
    const n = filter(2), b = filter(1);
    return t => (n(rau(), 3600) * 0.8 + b(rau(), 6500, 2) * 0.5) * auf(t, 0.01) * ab(t, 0.22);
  });
  T('schoepf', 0.7, 0.24, {}, () => {
    const n = filter(1), s = sinus(), b = blasen(70, 300, 1200, 0.6)();
    return t =>
      n(rau(), 500 + 900 * bis(t, 0, 0.3), 2) * auf(t, 0.08) * ab(t, 0.17) +
      s(170 + 420 * bis(t, 0, 0.35)) * auf(t, 0.05) * ab(t, 0.13) * 0.6 +
      b(t) * 0.6;
  });
  T('giess', 0.8, 0.24, {}, () => {
    const n = filter(1), b = blasen(110, 260, 900, 0.8)();
    return t => n(rau(), 1300 - 700 * bis(t, 0, 0.5), 1.4) * auf(t, 0.05) * ab(t, 0.25) + b(t) * ab(t, 0.3);
  });
  T('glasbruch', 0.6, 0.22, { n: 2, h: 0.14 }, STOFF.glas(2));
  T('teleport', 0.8, 0.27, { n: 2, h: 0.3 }, () => {
    const s = saegen(3, 0.03), f = filter(1), n = filter(1);
    return t => {
      const u = bis(t, 0, 0.35);
      return (
        f(s(90 + 520 * u * u), 500 + 2600 * u, 3) * sin(Math.PI * min(1, t / 0.42)) +
        n(rau(), 3000 - 2600 * bis(t, 0.3, 0.7), 3) * bis(t, 0.25, 0.32) * ab(max(0, t - 0.32), 0.12)
      );
    };
  });
  T('wind', 0.8, 0.32, { h: 0.15 }, fauch(0.8, 420, 2600, 2));
  T(
    'auge',
    1.1,
    0.18,
    { h: 0.4 },
    mische([glas([[988, 0], [1319, 0.12], [1760, 0.26], [2637, 0.4, 0.5]], 0.28), 1], [fauch(1, 2400, 5200, 5), 0.4])
  );
  T('portalauf', 3, 0.42, { h: 0.5 }, () => {
    const s = sinus(), g = harfe([[146.8, 0.1], [220, 0.4], [293.7, 0.7], [440, 1], [587.3, 1.3]], 1)(), n = filter();
    return t =>
      tanh(1.5 * (s(40 + 50 * ab(t, 0.2)) * ab(t, 0.8) + n(rau(), 200 + 1600 * ab(t, 0.4)) * ab(t, 0.5))) * 0.8 +
      g(t) * 0.6;
  });
  T('portal', 2.6, 0.34, { h: 0.5, min: 1 }, () => {
    const a = saegen(4, 0.03), f = filter(), n = filter(1), w = sinus();
    return t => {
      const u = t / 2.6;
      return (
        f(a(70 + 240 * u * u), 260 + 1900 * u + 300 * w(5), 2.4) * sin(Math.PI * u) +
        n(rau(), 500 + 3000 * u, 4) * sin(Math.PI * u) * 0.7
      );
    };
  });
  T(
    'drache_ruf',
    3,
    0.4,
    { h: 0.5 },
    mische([STIMME.drache[1]('ruf')[1], 0.8], [harfe([[98, 0], [146.8, 0.5], [196, 1]], 1), 0.6])
  );
  T('waechter_auf', 3, 0.42, { h: 0.5 }, () => {
    const g = STIMME.waechter[1]('ruf')[1](1), b = braun(), f = filter();
    return t => tanh(1.5 * (g(t) + f(b(), 130) * auf(t, 0.3) * ab(t, 1.1) * 2));
  });
  T('zuender', 1.9, 0.2, { h: 0.02 }, () => {
    const n = filter(1), k = knister(3000, 9000, 4);
    return t => (n(rau(), 5200, 1) * 0.6 + k(180) * 0.7) * auf(t, 0.05) * min(1, (1.9 - t) / 0.2);
  });
  T('knall', 2.4, 0.6, { n: 2, h: 0.35, min: 0.08 }, () => {
    const n = filter(), s = sinus(), b = braun(), k = knister(600, 3200, 6);
    return t =>
      tanh(
        2.2 *
          (n(rau() * 1.2 + b(), 90 + 4800 * ab(t, 0.05) + 900 * ab(t, 0.35), 0.8) * auf(t, 0.003) * ab(t, 0.34) * 1.5 +
            s(30 + 70 * ab(t, 0.12)) * ab(t, 0.42))
      ) *
        0.9 +
      k(150 * ab(t, 0.6)) * 0.5 * bis(t, 0, 0.1);
  });
  T(
    'tuer',
    0.42,
    0.23,
    { n: 2 },
    mische(
      [
        () => {
          const s = saege(), f = filter(1);
          return t => f(s(120 + 80 * sin(TAU * 3 * t)), 900, 7) * auf(t, 0.02) * ab(t, 0.09);
        },
        0.7,
      ],
      [klapper([190, 240], 0.03, [0.16], 0.9, 800), 1]
    )
  );
  T(
    'eisentuer',
    0.6,
    0.24,
    {},
    mische(
      [
        () => {
          const m = metall([[310, 0.6, 0.16], [497, 0.5, 0.12], [893, 0.3, 0.08]]);
          return t => (t < 0.18 ? 0 : m(t - 0.18));
        },
        1,
      ],
      [fauch(0.2, 1800, 900, 3), 0.5]
    )
  );
  T(
    'kolben',
    0.42,
    0.24,
    { n: 2, min: 0.05 },
    mische(
      [
        () => {
          const n = filter(1);
          return t => n(rau(), 500 + 1900 * bis(t, 0, 0.12), 1.8) * auf(t, 0.01) * ab(t, 0.07);
        },
        1,
      ],
      [klapper([150, 185], 0.035, [0.09], 1, 600), 1]
    )
  );
  T('spender', 0.3, 0.24, {}, mische([klapper([420, 300], 0.02, [0, 0.05], 1.2, 1500), 1], [bums(110, 0.05), 0.8]));
  T('kaefig', 0.9, 0.2, { n: 2 }, () => {
    const n = filter(), k = knister(800, 3000, 5);
    return t => n(rau(), 300 + 1500 * ab(t, 0.15)) * auf(t, 0.02) * ab(t, 0.25) + k(80 * ab(t, 0.4)) * 0.5;
  });
  T(
    'sculk',
    0.8,
    0.2,
    { n: 2, h: 0.3 },
    mische(
      [glas([[622, 0], [932, 0.05], [1245, 0.11], [1865, 0.17]], 0.13), 1],
      [klapper([900, 1100], 0.01, [0, 0.03, 0.07, 0.12], 0.4, 2600), 0.6]
    )
  );
  T('glocke', 3.2, 0.32, { h: 0.4, min: 0.1 }, () =>
    metall([[523, 0.7, 1.1], [787, 0.35, 0.8], [1046, 0.5, 0.7], [1391, 0.3, 0.5], [2093, 0.2, 0.3], [262, 0.3, 1.4]])
  );
  /* Umgebung: einzelne Laute, die ab und zu kommen */
  T('vogel1', 0.7, 0.09, { h: 0.3, j: 0.12 }, () => {
    const s = sinus();
    return t => {
      const q = t % 0.13;
      return t > 0.55 ? 0 : s(3100 + 900 * sin(TAU * (9 + t * 6) * q)) * auf(q, 0.012) * ab(q, 0.035);
    };
  });
  T('vogel2', 0.9, 0.08, { h: 0.3, j: 0.15 }, () => {
    const s = sinus();
    return t => {
      const q = t < 0.35 ? t : t - 0.35;
      return s((t < 0.35 ? 2500 : 2050) + 260 * sin(TAU * 11 * q)) * auf(q, 0.04) * max(0, 1 - q / 0.32);
    };
  });
  T('vogel3', 0.6, 0.07, { h: 0.3, j: 0.2 }, () => {
    const s = sinus();
    return t => {
      const q = t % 0.07;
      return t > 0.42 ? 0 : s(4700 - q * 14000) * auf(q, 0.006) * ab(q, 0.018);
    };
  });
  T('eule', 1.5, 0.12, { h: 0.45, j: 0.06 }, () => {
    const s = sinus(), n = filter(1);
    return t => {
      const q = t < 0.5 ? t : t < 0.75 ? t - 0.5 : t - 0.75, l = t < 0.5 ? 0.34 : t < 0.75 ? 0.16 : 0.6;
      return (
        (s(392 * (1 + 0.02 * sin(TAU * 5 * q)) - 40 * q) + n(rau(), 420, 6) * 0.3) * auf(q, 0.05) * max(0, 1 - q / l)
      );
    };
  });
  T('tropf', 0.4, 0.13, { n: 3, h: 0.55, j: 0.2 }, i => {
    const s = sinus();
    return t => s((1150 + i * 240) * (1 + 1.4 * t)) * auf(t, 0.002) * ab(t, 0.03) + 0.4 * s(0);
  });
  T('hoehle1', 5, 0.26, { h: 0.6, min: 9 }, () => {
    const s = saegen(4, 0.02), f = filter(), n = filter(1);
    return t => {
      const e = sin((Math.PI * t) / 5) ** 2;
      return (f(s(58 - 7 * t), 190 + 260 * e, 3) + n(rau(), 240 + 170 * sin(TAU * 0.3 * t), 12) * 2) * e;
    };
  });
  T('hoehle2', 4.4, 0.2, { h: 0.7, min: 9 }, () => {
    const a = sinus(), b = sinus(), c = sinus();
    return t =>
      (a(233) + b(246.9) * 0.8 + c(349.2) * 0.5) *
      (0.6 + 0.4 * sin(TAU * 5.5 * t)) *
      auf(t, 1.3) *
      min(1, (4.4 - t) / 1.8);
  });
  T('hoehle3', 3, 0.24, { h: 0.7, min: 9 }, () => {
    const g = klapper([96, 74, 120], 0.3, [0, 0.9, 1.35], 0.8, 340)(0), n = filter(1);
    return t => g(t) + n(rau(), 700 - 160 * t, 14) * sin((Math.PI * t) / 3) * 0.9;
  });
  T('unter1', 4, 0.24, { h: 0.5, min: 7 }, () => {
    const s = stimme({
      p: [[0, 74], [1.6, 98], [3.8, 52]], d: 3.8, v: 'u', w: 'o', s: 0.7, h: 0.5, z: [3, 0.09], e: [1, 1.6],
    })(1);
    return s;
  });
  T('ende1', 5, 0.2, { h: 0.7, min: 9 }, () => {
    const a = sinus(), b = sinus(), w = sinus();
    return t =>
      (a(110 * (1 + 0.012 * w(0.7))) + 0.7 * b(164.8 + 3 * t)) *
      (0.7 + 0.3 * sin(TAU * 1.3 * t)) *
      sin((Math.PI * t) / 5);
  });
  T('lavap', 0.5, 0.16, { n: 3, h: 0.1, j: 0.2 }, () => {
    const s = sinus(), n = filter();
    return t => s(110 + 520 * t) * auf(t, 0.02) * ab(t, 0.06) + n(rau(), 700) * ab(t, 0.04) * 0.7;
  });
  T('flamme', 0.7, 0.08, { n: 2, j: 0.2 }, korn(120, 1200, 6000, 5, 0.3));

  /* Endlose Umgebungen */
  const BETT = {
    /* Der Wind ist gleichmäßig laut und wechselt nur die Höhe: Rauschen, das an- und abschwillt, klingt nach Brandung.
       Für Wälder und Wiesen gibt es bewusst kein Dauergeräusch, das strengt an */
    wind: {
      v: 0.075,
      f: () => {
        const f = filter(1), g = filter(1), w = sinus(), x = sinus(), y = sinus();
        return t => {
          const a = 390 + 130 * w(0.27) + 60 * x(0.41), b = 830 + 260 * y(0.135);
          return f(rau(), a, 8) * Math.sqrt(390 / a) + g(rau(), b, 14) * Math.sqrt(830 / b) * 0.6;
        };
      },
    },
    meer: {
      v: 0.11,
      f: () => {
        const f = filter(), g = filter(1), w = sinus();
        return t => {
          const e = 0.5 + 0.5 * w(0.135);
          return f(rau(), 260 + 900 * e * e) * (0.35 + 0.65 * e) + g(rau(), 2600, 0.8) * e ** 4 * 0.4;
        };
      },
    },
    nacht: {
      v: 0.045,
      f: i => {
        const s = sinus(), q = sinus(), n = filter(1);
        return t => {
          const a = (t * 1.62 + i * 0.4) % 1, b = (t * 2.43 + 0.3) % 1;
          return (
            s(4350 + i * 90) * (a < 0.4 && (a * 28) % 1 < 0.5 ? 0.6 : 0) +
            q(5120) * (b < 0.3 && (b * 24) % 1 < 0.5 ? 0.35 : 0) +
            n(rau(), 380, 1) * 0.5
          );
        };
      },
    },
    hoehle: {
      v: 0.075,
      f: () => {
        const b = braun(), f = filter(), n = filter(1), w = sinus();
        return t => f(b(), 130) * 1.5 + n(rau(), 230 + 60 * w(0.27), 9) * 0.8;
      },
    },
    glut: {
      v: 0.12,
      f: () => {
        const b = braun(), f = filter(), w = sinus();
        return t => f(b(), 150 + 70 * w(0.27)) * 1.8;
      },
    },
    ende: {
      v: 0.08,
      f: i => {
        const a = sinus(), b = sinus(), n = filter(1), w = sinus();
        return t =>
          (a(55 + i * 0.27) + 0.6 * b(82.4)) * (0.7 + 0.3 * w(0.135)) + n(rau(), 600 + 300 * w(0.27), 10) * 0.6;
      },
    },
    tauch: {
      v: 0.13,
      f: () => {
        const b = braun(), f = filter(), w = sinus();
        return t => f(b(), 190 + 60 * w(0.4)) * 1.6;
      },
    },
    bach: {
      v: 0.1,
      f: () => {
        const f = filter(1), b = blasen(70, 400, 1700, 99)();
        return t => f(rau(), 1100, 0.7) * 0.5 + b(t) * 0.8;
      },
    },
    lava: {
      v: 0.1,
      f: () => {
        const b = braun(), f = filter(), k = knister(260, 900, 6);
        return t => f(b(), 210) * 1.4 + k(9) * 0.5;
      },
    },
  };
  return { TON, BETT };
})();
