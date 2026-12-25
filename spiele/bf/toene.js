'use strict';
/* „Stellung halten“: jeder Klang aus Schwingungen, Rauschen und Filtern gerechnet, in mehreren Schichten (Knall,
   Körper, Tiefe, Nachhall). Dazu die endlosen Geräusche je Karte und Katastrophe. Bausteine stehen in
   gemeinsam/klang.js.
   Läuft nur im Browser. */
BF.toene = (() => {
  const { SR, rau, z01, ab, auf, bis, sinus, saege, filter, braun, knister, metall, saegen, glas } = Snd;
  const { sin, exp, tanh, min, max, floor } = Math;

  /* ---------- Die Klänge ----------
     T(Name, Dauer, Lautstärke, {n: Fassungen, h: Anteil Hall, j: Streuung der Tonhöhe, min: Sekunden bis zum nächsten,
     du: drückt die Musik kurz weg}, Klang) */
  const TON = {},
    T = (name, d, v, o, f) => {
      TON[name] = { d, v, n: 1, h: 0.12, j: 0.05, min: 0.03, du: 0, ...o, f };
    };
  /* Laser: Ein Ton, der erst sehr schnell und dann langsamer fällt, dazu zwei schräge Obertöne, ein Knall und ein
     Schlag in der Tiefe */
  const laser = (h, m, l, t1, t2, k, tief) => i => {
    const a = sinus(), b = sinus(), c = sinus(), s = sinus(), n = filter(1), r = filter(), w = 1 + i * 0.05;
    return t => {
      const f = (l + h * ab(t, t1) + m * ab(t, t2)) * w;
      return (
        tanh(
          1.6 *
            ((a(f) + 0.5 * b(f * 1.507) + 0.28 * c(f * 2.76)) * ab(t, k) * 1.1 +
              n(rau(), min(9500, f * 2.4), 1.2) * ab(t, k * 0.45) * 1.5 +
              s(46 + 110 * ab(t, 0.03)) * ab(t, k) * tief)
        ) *
          0.8 +
        r(rau(), 220 + 900 * ab(t, 0.1)) * ab(t, k * 2) * 0.32
      );
    };
  };
  T('schuss', 0.42, 0.2, { n: 4, h: 0.1, j: 0.07, min: 0.02 }, laser(3400, 1000, 150, 0.022, 0.085, 0.075, 1.1));
  T('gatling', 0.24, 0.17, { n: 4, h: 0.07, j: 0.1, min: 0.02 }, laser(2600, 700, 190, 0.014, 0.05, 0.042, 1.3));
  T('laser', 0.26, 0.1, { n: 3, h: 0.12, j: 0.12, min: 0.04 }, laser(4200, 1500, 420, 0.02, 0.06, 0.05, 0.2));
  T('snipe', 0.7, 0.3, { h: 0.3, min: 0.1 }, laser(7000, 1500, 240, 0.012, 0.05, 0.11, 1.4));
  T('feind', 0.5, 0.13, { n: 3, h: 0.16, j: 0.12, min: 0.05 }, i => {
    const a = sinus(), b = sinus(), r = sinus(), n = filter(1);
    return t => {
      const f = 88 + 900 * ab(t, 0.05) + 330 * ab(t, 0.22) + i * 18;
      return tanh(
        1.5 *
          ((a(f) + 0.6 * b(f * 1.98 + 7)) * (0.75 + 0.25 * r(46)) * auf(t, 0.006) * ab(t, 0.13) +
            n(rau(), f * 3, 1.5) * ab(t, 0.06))
      );
    };
  });
  T('bombe', 0.7, 0.2, { n: 2, h: 0.2, min: 0.08 }, () => {
    const s = sinus(), n = filter(), b = braun();
    return t =>
      tanh(
        1.8 *
          (s(48 + 130 * ab(t, 0.09)) * auf(t, 0.01) * ab(t, 0.2) +
            n(b() + rau() * 0.4, 250 + 1500 * ab(t, 0.07)) * ab(t, 0.16) * 1.4)
      );
  });
  T('torpedo', 1.8, 0.3, { h: 0.3, min: 0.2, du: 0.3 }, () => {
    const s = saegen(3, 0.02), f = filter(), n = filter(1), w = sinus(), k = sinus();
    return t =>
      tanh(
        2 *
          (f(s(58 + 30 * ab(t, 0.3)), 180 + 1500 * ab(t, 0.25), 1.4) * (0.7 + 0.3 * w(9 + t * 3)) +
            n(rau(), 700 + 2600 * ab(t, 0.2), 1) * ab(t, 0.35) +
            k(38 + 50 * ab(t, 0.1)) * ab(t, 0.4))
      ) *
      auf(t, 0.01) *
      ab(t, 0.6);
  });
  /* Explosionen: g ist die Größe */
  const bumm = (g, tr) => () => {
    const n = filter(), s = sinus(), b = braun(), k = knister(900, 5200, 7), z = 0.09 * g;
    return t => {
      const x =
        n(rau() * 1.2 + b() * 1.1, 90 + 5600 * ab(t, 0.04 * g) + 1200 * ab(t, 0.2 * g), 0.8) *
        auf(t, 0.002) *
        ab(t, 0.17 * g);
      let y =
        1.7 * x +
        s(29 + 80 * ab(t, 0.08 * g)) * ab(t, 0.26 * g) * 1.1 +
        (t < 0.012 ? rau() * (1 - t / 0.012) : 0) * 0.8;
      if (g > 1.4 && t > z) y += 0.8 * n(rau(), 700, 0.8) * ab(t - z, 0.22 * g);
      return tanh(1.8 * y) * 0.85 + k(tr * ab(t, 0.24 * g)) * 0.55 * bis(t, 0, 0.05);
    };
  };
  T('bumS', 0.55, 0.3, { n: 4, h: 0.16, j: 0.2, min: 0.035 }, bumm(0.55, 60));
  T('bumM', 1.2, 0.42, { n: 4, h: 0.24, j: 0.16, min: 0.05, du: 0.12 }, bumm(1.05, 110));
  T('bumL', 2.8, 0.62, { n: 2, h: 0.38, j: 0.06, min: 0.2, du: 0.7 }, bumm(2.3, 170));
  T('treffer', 0.14, 0.17, { n: 4, h: 0.05, j: 0.22, min: 0.03 }, i => {
    const m = metall([[820 + i * 90, 0.5, 0.03], [1710, 0.35, 0.02], [2930 + i * 160, 0.25, 0.014]]), n = filter(1);
    return t => tanh(1.5 * (m(t) + n(rau(), 2400, 1) * ab(t, 0.012) * 1.6));
  });
  T('prall', 0.3, 0.17, { n: 3, h: 0.14, j: 0.14, min: 0.05 }, i => {
    const m = metall([[1960 + i * 130, 0.6, 0.06], [2640, 0.4, 0.09], [3590 + i * 90, 0.3, 0.05], [5270, 0.2, 0.03]]),
      n = filter(2);
    return t => m(t) + n(rau(), 4000) * ab(t, 0.008);
  });
  T('krit', 0.5, 0.26, { n: 2, h: 0.22, j: 0.08, min: 0.05 }, () => {
    const m = metall([[1180, 0.5, 0.1], [1770, 0.45, 0.16], [2655, 0.35, 0.12], [3540, 0.2, 0.08]]),
      s = sinus(),
      n = filter(1);
    return t =>
      tanh(
        1.5 *
          (m(t) * auf(t, 0.002) +
            s(60 + 240 * ab(t, 0.025)) * ab(t, 0.06) +
            n(rau(), 5200 - 3800 * bis(t, 0, 0.12), 1.4) * ab(t, 0.04))
      );
  });
  /* Schild und Rohr */
  T('schild', 0.9, 0.36, { n: 3, h: 0.26, min: 0.05, du: 0.18 }, i => {
    const m = metall([[176 + i * 9, 0.5, 0.22], [271, 0.4, 0.17], [406, 0.3, 0.13], [617, 0.22, 0.1]]),
      s = sinus(),
      n = filter(1),
      w = sinus();
    return t =>
      tanh(
        1.7 *
          (m(t) * (1 + 0.4 * w(31)) +
            s(42 + 90 * ab(t, 0.05)) * ab(t, 0.16) * 1.2 +
            n(rau(), 380 + 3300 * ab(t, 0.09), 1.3) * ab(t, 0.15) * 1.1)
      );
  });
  T('abwehr', 0.8, 0.24, { n: 2, h: 0.3, min: 0.05 }, () => {
    const m = metall([[740, 0.5, 0.2], [1109, 0.45, 0.26], [1661, 0.3, 0.18], [2217, 0.2, 0.12]]),
      n = filter(1),
      v = sinus();
    return t =>
      (m(t) * auf(t, 0.004) + n(rau(), 900 + 3600 * bis(t, 0, 0.25), 2) * ab(t, 0.12) * 0.8) * (1 + 0.15 * v(7));
  });
  T('alarm', 0.62, 0.1, { h: 0.2, min: 0.5 }, () => {
    const a = sinus(), b = sinus(), f = filter();
    return t => {
      const p = t < 0.3 ? t : t - 0.3, F = t < 0.3 ? 622 : 466;
      return f(a(F, 0.22 * b(F * 2) * ab(p, 0.12)), 2600) * auf(p, 0.012) * ab(p, 0.13);
    };
  });
  T('heiss', 1.3, 0.3, { h: 0.16, min: 0.3 }, () => {
    const n = filter(2),
      b = filter(1),
      s = saegen(2, 0.02),
      f = filter(),
      m = metall([[310, 0.8, 0.05], [587, 0.5, 0.04], [911, 0.3, 0.03]]);
    return t =>
      m(t) * 0.9 +
      n(rau(), 2600 + 1500 * ab(t, 0.3), 0.8) * auf(t, 0.03) * ab(t, 0.34) * 0.5 +
      b(rau(), 6200, 3) * ab(t, 0.5) * 0.35 +
      f(s(70 + 230 * ab(t, 0.18)), 900 * ab(t, 0.25) + 90, 2) * ab(t, 0.3) * 0.8;
  });
  T('kuehl', 0.8, 0.24, { h: 0.25 }, () => {
    const g = glas([[587, 0.03], [880, 0.1], [1175, 0.17, 0.8]], 0.2)(), n = filter(2);
    return t => g(t) + n(rau(), 3500) * ab(t, 0.07) * 0.7;
  });
  T('daneben', 0.4, 0.3, { h: 0.08, min: 0.1 }, () => {
    const s = saegen(2, 0.03), f = filter(), k = sinus();
    return t =>
      tanh(
        2 *
          (f(s(t < 0.14 ? 82 : 69), 420, 1.6) * auf(t, 0.004) * ab(t % 0.14, 0.07) +
            k(120 * ab(t, 0.04) + 45) * ab(t, 0.05))
      );
  });
  T('klick', 0.09, 0.14, { h: 0.04, j: 0.03 }, () => {
    const s = sinus(), n = filter(1);
    return t => s(900 + 900 * ab(t, 0.006)) * ab(t, 0.014) + n(rau(), 3400, 1.4) * ab(t, 0.005) * 0.9;
  });
  T('ok', 0.7, 0.16, { h: 0.22, min: 0.05 }, glas([[659, 0], [988, 0.07]], 0.2));
  T('fehler', 0.26, 0.22, { h: 0.05, min: 0.12 }, () => {
    const s = sinus(), f = filter();
    return t => {
      const p = t % 0.11;
      return t > 0.2 ? 0 : f(tanh(3 * s(150 - 30 * bis(p, 0, 0.05))), 700) * auf(p, 0.004) * ab(p, 0.03);
    };
  });
  /* Kapseln: Schild, Dreifachschuss, Zeitlupe */
  T('kap1', 1, 0.2, { h: 0.32 }, () => {
    const g = glas([[523, 0, 0.8], [659, 0.06, 0.8], [784, 0.12, 0.8], [1047, 0.18]], 0.26)(), n = filter(1);
    return t => g(t) + n(rau(), 600 + 5000 * bis(t, 0, 0.4), 3) * auf(t, 0.15) * ab(t, 0.25) * 0.8;
  });
  T('kap2', 0.7, 0.26, { h: 0.18 }, () => {
    const n = filter(1), s = saegen(3, 0.015), f = filter(), m = metall([[1300, 0.5, 0.03], [2100, 0.4, 0.025]]);
    return t => {
      const i = min(2, floor(t / 0.08)), p = t - i * 0.08;
      return tanh(
        1.4 *
          (m(p) * (0.7 + 0.2 * i) +
            n(rau(), 2000 + 900 * i, 2) * ab(p, 0.012) * 1.4 +
            f(s(110 * 2 ** (i / 3)), 300 + 2600 * bis(t, 0.1, 0.3) * ab(max(0, t - 0.3), 0.15), 2) *
              bis(t, 0, 0.1) *
              ab(t, 0.3) *
              0.7)
      );
    };
  });
  T('kap3', 1.2, 0.24, { h: 0.36 }, () => {
    const a = sinus(), b = sinus(), n = filter(1);
    return t => {
      const f = 180 + 900 * ab(t, 0.35);
      return (
        (a(f) * 0.6 + b(f * 1.5) * 0.4) * (0.6 + 0.4 * sin(TAU * (9 * t - 3 * t * t))) * auf(t, 0.05) * ab(t, 0.4) +
        n(rau(), f * 4, 4) * ab(t, 0.3) * 0.8
      );
    };
  });
  /* Railgun, EMP, Fähigkeiten */
  T('railLade', 3, 0.2, { h: 0.12 }, () => {
    const s = saegen(3, 0.012), f = filter(), w = sinus(), r = sinus(), k = knister(2500, 8000, 5);
    return t => {
      const u = bis(t, 0, 1.2), q = u * u;
      return (
        tanh(
          2.4 *
            (f(s(55 * 2 ** (u * 2)), 160 + 2600 * q, 2.2) * 0.7 +
              w(380 * 2 ** (u * 2.6)) * r(31 + 60 * u) * 0.35 * u +
              k(20 + 220 * q) * 0.5)
        ) *
        auf(t, 0.04) *
        (0.45 + 0.55 * u) *
        (1 - bis(t, 2.2, 3) * 0.7)
      );
    };
  });
  T('railSchuss', 1.9, 0.62, { n: 2, h: 0.4, min: 0.1, du: 0.5 }, () => {
    const a = sinus(), b = sinus(), s = sinus(), n = filter(), m = filter(1), k = knister(1800, 9000, 6);
    return t => {
      const f = 70 + 9000 * ab(t, 0.016) + 1800 * ab(t, 0.07);
      return (
        tanh(
          2.2 *
            ((t < 0.006 ? rau() : 0) +
              (a(f) + 0.6 * b(f * 1.33)) * ab(t, 0.13) +
              s(27 + 75 * ab(t, 0.07)) * ab(t, 0.42) * 1.2 +
              n(rau(), 160 + 7000 * ab(t, 0.05), 0.9) * ab(t, 0.22) * 1.1 +
              m(rau(), f * 1.7, 3) * ab(t, 0.2))
        ) *
          0.85 +
        k(260 * ab(t, 0.3)) * 0.5
      );
    };
  });
  T('emp', 2.2, 0.6, { h: 0.5, min: 0.3, du: 0.8 }, () => {
    const a = sinus(), b = sinus(), s = sinus(), n = filter(1), k = knister(1500, 7000, 6);
    return t => {
      if (t < 0.14) return n(rau(), 400 + (6000 * t) / 0.14, 2) * (t / 0.14) ** 2 * 0.9;
      const p = t - 0.14, f = 70 + 2600 * ab(p, 0.12);
      return (
        tanh(
          2 *
            (a(f) * b(f * 1.03 + 11) * ab(p, 0.35) +
              s(24 + 110 * ab(p, 0.12)) * ab(p, 0.5) * 1.3 +
              n(rau(), 200 + 5200 * ab(p, 0.2), 1) * ab(p, 0.28))
        ) *
          0.85 +
        k(320 * ab(p, 0.4)) * 0.5
      );
    };
  });
  T('rakete', 0.8, 0.17, { n: 3, h: 0.2, j: 0.14, min: 0.04 }, i => {
    const n = filter(1), b = braun(), f = filter();
    return t =>
      tanh(
        1.8 *
          (n(rau(), 500 + 2600 * bis(t, 0, 0.4) + i * 150, 1.1) * auf(t, 0.03) * ab(t, 0.24) +
            f(b(), 420) * ab(t, 0.14) * 1.6)
      );
  });
  T('kuppel', 1.4, 0.3, { h: 0.4, du: 0.2 }, () => {
    const s = saegen(4, 0.01), f = filter(), g = glas([[294, 0.1], [440, 0.2], [587, 0.3]], 0.5)(), n = filter(1);
    return t =>
      f(s(73.4 * 2 ** bis(t, 0, 0.35)), 200 + 2400 * bis(t, 0, 0.4) * ab(max(0, t - 0.4), 0.3), 1.6) *
        auf(t, 0.05) *
        ab(t, 0.5) *
        0.8 +
      g(t) * 0.4 +
      n(rau(), 1200 + 4000 * bis(t, 0, 0.4), 2.5) * auf(t, 0.3) * ab(t, 0.3) * 0.5;
  });
  T('reflekt', 0.45, 0.2, { n: 3, h: 0.25, j: 0.1, min: 0.04 }, i => {
    const a = sinus(), m = metall([[1480 + i * 200, 0.5, 0.1], [2220, 0.35, 0.08]]), n = filter(1);
    return t => a(300 + 2600 * bis(t, 0, 0.12)) * ab(t, 0.09) * 0.7 + m(t) + n(rau(), 5000, 2) * ab(t, 0.02);
  });
  T('orbital', 2.5, 0.5, { h: 0.4, du: 1.4 }, () => {
    const p = sinus(), s = saegen(4, 0.03), f = filter(), n = filter(), k = knister(1500, 7000, 6), b = sinus();
    return t => {
      if (t < 0.7)
        return (
          p(2600 - (1700 * t) / 0.7) * 0.22 * (t / 0.7) * (0.6 + 0.4 * sin(TAU * 18 * t)) +
          n(rau(), 300 + 2500 * t, 1) * 0.25 * (t / 0.7) ** 2
        );
      const q = t - 0.7, e = auf(q, 0.012) * (1 - bis(q, 1.1, 1.7));
      return (
        tanh(
          2.1 *
            (f(s(49), 500 + 5000 * ab(q, 0.09), 1) * e +
              n(rau(), 900 + 5000 * ab(q, 0.12), 0.7) * e * 1.1 +
              b(30 + 80 * ab(q, 0.1)) * ab(q, 0.5) * 1.3)
        ) *
          0.85 +
        k(140 * e) * 0.35
      );
    };
  });
  T('drohnen', 0.9, 0.2, { h: 0.2 }, () => {
    const s = saegen(2, 0.02), f = filter(1), n = filter(1);
    return t => {
      const u = t % 0.32, F = 180 + 520 * bis(u, 0, 0.18);
      return (
        tanh(1.6 * (f(s(F), F * 4, 2) * auf(u, 0.02) * ab(u, 0.12) + n(rau(), F * 7, 3) * ab(u, 0.06) * 0.7)) *
        ab(t, 0.7)
      );
    };
  });
  T('zeit', 1.8, 0.36, { h: 0.5, du: 1 }, () => {
    const a = saegen(3, 0.02), f = filter(), n = filter(1), s = sinus();
    return t => {
      const u = 1 - bis(t, 0, 1.1);
      return (
        f(a(40 + 300 * u * u), 140 + 3000 * u * u, 2) * auf(t, 0.02) * ab(t, 0.7) +
        n(rau(), 200 + 5000 * u ** 3, 2) * ab(t, 0.35) * 0.6 +
        s(34 + 40 * u) * ab(t, 0.6) * 0.7
      );
    };
  });
  T('loch', 3.7, 0.42, { h: 0.4, du: 2 }, () => {
    const a = saegen(4, 0.05), f = filter(), n = filter(1), s = sinus(), w = sinus();
    return t => {
      const e = auf(t, 0.5) * (1 - bis(t, 3.45, 3.7));
      return tanh(
        1.7 *
          (f(a(62 - 24 * bis(t, 0, 3.6)), 260 + 240 * w(1.5 + t), 2.4) * e +
            n(rau(), 250 + 350 * bis(t, 0, 3.5) * (1 + w(2.3)), 4) * e * 1.6 +
            s(33) * e * 0.6)
      );
    };
  });
  T('hilfe', 2.8, 0.34, { h: 0.5, du: 1.4, min: 1 }, () => {
    const n = filter(1), n2 = filter(), b = blech(146.8), d = blech(220);
    return t => {
      const x = t - 1.5, v = exp((-x * x) / 0.35);
      return (
        b(t) * (1 - bis(t, 0.45, 0.7)) * 0.7 +
        (t > 0.42 ? d(t - 0.42) * (1 - bis(t, 1.5, 2.4)) * 0.8 : 0) +
        tanh(2 * (n(rau(), 900 + 1500 / (1 + exp((t - 1.5) * 5)), 1.6) + n2(rau(), 300))) * v * 0.6
      );
    };
  });
  /* Gegner */
  T('sturz', 1.35, 0.17, { h: 0.25, min: 0.1 }, () => {
    const s = saegen(3, 0.03), f = filter(1), g = filter(1);
    return t => {
      const F = 300 + 560 * bis(t, 0, 1.1) ** 2, x = s(F);
      return (
        tanh(1.8 * (f(x, F * 2.2, 3) + 0.7 * g(x, F * 4.1, 4)) * (0.65 + 0.35 * sin(TAU * (8 * t + 9 * t * t)))) *
        auf(t, 0.15) *
        (1 - bis(t, 1.2, 1.35))
      );
    };
  });
  T('ziel', 1.4, 0.07, { h: 0.2, min: 0.1 }, () => {
    const a = sinus(), b = sinus();
    return t =>
      (a(1300 + 900 * bis(t, 0, 1.3)) + 0.4 * b(2610 + 1800 * bis(t, 0, 1.3))) *
      auf(t, 0.1) *
      (0.5 + 0.5 * sin(TAU * (5 * t + 8 * t * t)));
  });
  T('heil', 0.6, 0.07, { h: 0.3, min: 0.12 }, glas([[880, 0, 0.6], [1319, 0.05, 0.6], [1760, 0.1, 0.6]], 0.12));
  T('stoer', 1, 0.15, { h: 0.15, min: 0.4 }, () => {
    const n = filter(1), s = saege();
    let g = 0;
    return t => {
      if (z01() < 26 / SR) g = z01() < 0.55 ? 1 : 0.12;
      return tanh(3 * n(rau() + 0.6 * s(97), 1500 + 900 * sin(t * 31), 2.5)) * g * auf(t, 0.03) * ab(t, 0.6);
    };
  });
  T('brut', 0.9, 0.28, { n: 2, h: 0.28, min: 0.3 }, () => {
    const n = filter(1), m = filter(1), s = saegen(3, 0.06), k = knister(300, 1300, 6);
    return t => {
      const u = bis(t, 0, 0.35);
      return tanh(
        2 *
          (n(s(66 + 30 * u), 340 + 500 * u, 3) * auf(t, 0.05) * ab(t, 0.3) +
            m(rau(), 500 + 900 * u, 3) * auf(t, 0.12) * ab(t, 0.2) +
            k(70 * ab(t, 0.3)) * 0.9)
      );
    };
  });
  T('platte', 1.1, 0.36, { h: 0.3, min: 0.08, du: 0.15 }, () => {
    const m = metall([
      [523, 0.5, 0.2], [833, 0.4, 0.26], [1277, 0.4, 0.17], [1931, 0.3, 0.14], [2879, 0.25, 0.1], [4231, 0.2, 0.07],
    ]),
      b = bumm(0.8, 120)();
    return t => m(t) * 0.8 + b(t) * 0.8;
  });
  T('sal', 0.75, 0.2, { h: 0.25, min: 0.3 }, () => {
    const s = saegen(3, 0.012), f = filter(1);
    return t => {
      const u = t % 0.25, F = 196 * 2 ** (bis(u, 0, 0.16) * 0.6);
      return t > 0.72 ? 0 : tanh(2 * f(s(F), F * 5, 1.4)) * auf(u, 0.015) * (1 - bis(u, 0.17, 0.24));
    };
  });
  T('ladung', 2.1, 0.34, { h: 0.3, min: 0.5, du: 0.8 }, () => {
    const s = saegen(4, 0.02), f = filter(), n = filter(1), w = sinus();
    return t => {
      const u = bis(t, 0, 2);
      return (
        tanh(
          1.8 *
            (f(s(41 * 2 ** (u * 1.6)), 130 + 2600 * u ** 2.5, 2.6) * (0.65 + 0.35 * w(4 + 14 * u)) +
              n(rau(), 400 + 5200 * u * u, 2) * u * 0.7)
        ) *
        auf(t, 0.1) *
        (0.35 + 0.65 * u)
      );
    };
  });
  T('wild', 1.8, 0.46, { h: 0.4, min: 0.8, du: 1 }, () => {
    const a = sinus(), b = sinus(), f = filter(1), g = filter(1), n = braun(), w = sinus();
    return t => {
      const F = 58 + 34 * sin(Math.PI * min(1, t / 1.4)), x = tanh(3 * a(F, 0.9 * b(F * 0.503 + 6 * w(11))));
      return (
        tanh(2.2 * (f(x + n() * 0.4, 520 + 420 * sin(t * 2.6), 2.2) + 0.8 * g(x, 1250, 3) + x * 0.35)) *
        auf(t, 0.08) *
        (1 - bis(t, 1.1, 1.8))
      );
    };
  });
  /* Tiefes Blech, wie eine ganze Wand aus Posaunen */
  const blech = f0 => {
    const s = saegen(6, 0.014), f = filter(), v = sinus();
    return t => {
      const u = auf(t, 0.09);
      return (
        f(
          s(f0 * (1 + 0.004 * v(5) * bis(t, 0.2, 0.6))),
          f0 * 2.2 + f0 * 13 * u * (0.35 + 0.65 * ab(max(0, t - 0.1), 0.35)),
          0.9
        ) * u
      );
    };
  };
  T('bossAn', 3.4, 0.6, { h: 0.55, du: 2, min: 1 }, () => {
    const a = blech(36.7), b = blech(73.4), c = blech(110), d = blech(77.8), s = sinus(), n = bumm(1.8, 40)();
    return t => {
      const e = 1 - bis(t, 1.6, 3.4);
      return (
        tanh(2.4 * (a(t) + b(t) * 0.8 + c(t) * 0.45 + (t > 0.9 ? d(t - 0.9) * 0.5 * bis(t, 0.9, 1.4) : 0))) * e * 0.8 +
        n(t) * 0.6 +
        s(36.7) * e * 0.3
      );
    };
  });
  T('bossTot', 4.4, 0.8, { h: 0.5, du: 2.6, min: 1 }, () => {
    const B = [[0, 1.2], [0.28, 1], [0.52, 1.3], [0.85, 2.6]].map(([z, g]) => [z, bumm(g, 150)()]),
      s = sinus();
    return t => {
      let y = 0;
      for (const [z, b] of B) if (t >= z) y += b(t - z);
      return tanh(1.1 * y + (t > 0.85 ? s(24 + 60 * ab(t - 0.85, 0.3)) * ab(t - 0.85, 0.9) : 0));
    };
  });
  /* Ablauf */
  T('welle', 1.6, 0.34, { h: 0.45, min: 0.5 }, () => {
    const b = blech(73.4), c = blech(110), k = bumm(1, 20)();
    return t => (b(t) + 0.7 * c(t)) * (1 - bis(t, 0.35, 1.5)) * 0.7 + k(t) * 0.7;
  });
  T('geschafft', 1.9, 0.2, { h: 0.5, min: 0.5 }, () => {
    const s = saegen(5, 0.012),
      q = saegen(5, 0.012),
      r = saegen(5, 0.012),
      f = filter(),
      g = glas([[587, 0.05, 0.7], [880, 0.15, 0.7], [1175, 0.25, 0.7]], 0.45)();
    return t =>
      f(s(146.8) + q(220) + r(370), 500 + 1500 * bis(t, 0, 0.4) * ab(max(0, t - 0.4), 0.6), 0.8) *
        auf(t, 0.12) *
        (1 - bis(t, 0.6, 1.9)) *
        0.5 +
      g(t) * 0.5;
  });
  T('wahl', 0.8, 0.24, { h: 0.3 }, () => {
    const g = glas([[440, 0.02], [659, 0.08], [880, 0.14]], 0.2)(), n = filter(1), k = sinus();
    return t =>
      g(t) * 0.8 +
      n(rau(), 800 + 3500 * bis(t, 0, 0.15), 2) * ab(t, 0.06) * 0.8 +
      k(50 + 120 * ab(t, 0.03)) * ab(t, 0.08);
  });
  T('wahlR', 1.1, 0.34, { h: 0.35 }, () => {
    const b = blech(65.4), d = blech(92.5), n = filter(1);
    return t =>
      tanh(1.8 * (b(t) + 0.8 * d(t))) * (1 - bis(t, 0.2, 1.1)) + n(rau(), 3000 * ab(t, 0.15) + 300, 2) * ab(t, 0.1);
  });
  T('wahlK', 1.9, 0.36, { h: 0.5, du: 0.6 }, () => {
    const g = glas([[587, 0.05], [740, 0.13], [880, 0.21], [1175, 0.29], [1480, 0.37]], 0.4)(),
      b = blech(73.4),
      c = blech(146.8),
      k = bumm(1, 50)();
    return t => g(t) * 0.55 + (b(t) + 0.7 * c(t)) * (1 - bis(t, 0.4, 1.7)) * 0.5 + k(t) * 0.5;
  });
  T('wurf', 0.5, 0.2, { h: 0.12 }, () => {
    const n = filter(1);
    return t => {
      const i = floor(t / 0.045), p = t - i * 0.045;
      return i > 8 ? 0 : n(rau(), 1500 + i * 350, 2.5) * ab(p, 0.009) * 1.4 * (0.5 + i * 0.06);
    };
  });
  T('verloren', 3.6, 0.6, { h: 0.55, du: 3 }, () => {
    const b = bumm(2.5, 170)(), a = blech(65.4), c = blech(77.8), s = saegen(4, 0.03), f = filter();
    return t =>
      b(t) * 0.8 +
      tanh(1.6 * (a(t) + c(t) * 0.8)) * (1 - bis(t, 0.8, 3.4)) * 0.45 +
      f(s(110 * 2 ** (-bis(t, 0, 2.6) * 1.6)), 900 * (1 - bis(t, 0, 3.3)) + 60, 1.5) * (1 - bis(t, 1.6, 3.5)) * 0.35;
  });
  T('sieg', 3.8, 0.5, { h: 0.55, du: 3 }, () => {
    const N = [[146.8, 0], [220, 0.22], [293.7, 0.44], [370, 0.66], [440, 0.66], [587, 0.66]].map(([f, z]) => [
        blech(f), z,
      ]),
      k = bumm(1.4, 30)(),
      b = blech(73.4);
    return t => {
      let y = 0;
      for (const [n, z] of N) if (t >= z) y += n(t - z);
      return (
        tanh(0.6 * (y + (t > 0.66 ? b(t - 0.66) * 1.4 : 0))) * (1 - bis(t, 2, 3.8)) * 0.8 +
        (t > 0.66 ? k(t - 0.66) * 0.5 : 0)
      );
    };
  });
  T('wandel', 3.2, 0.4, { h: 0.5, min: 1, du: 1 }, () => {
    const b = braun(), f = filter(), s = saegen(4, 0.03), g = filter(), k = knister(400, 2200, 6);
    return t => {
      const e = sin(Math.PI * min(1, t / 3.2)) ** 0.7;
      return (
        tanh(2 * (f(b() * 2 + rau() * 0.3, 140 + 500 * e) + g(s(36.7), 120 + 500 * e, 1.5) * 0.6)) * e * 0.9 +
        k(30 * e) * 0.5
      );
    };
  });
  T('donner', 3.8, 0.42, { n: 3, h: 0.35, j: 0.2, min: 0.6, du: 0.6 }, () => {
    const b = braun(),
      n = filter(),
      m = filter(2),
      H = Array.from({ length: 7 }, () => [z01() * 2.2, 0.12 + z01() * 0.3, 0.4 + z01() * 0.6]);
    return t => {
      let e = 0;
      for (const [z, d, v] of H) if (t > z) e += v * auf(t - z, 0.03) * exp(-(t - z) / d / 1.6);
      return (
        tanh(2.4 * (n(b() * 2 + rau() * 0.5, 170 + 2600 * ab(t, 0.12)) * (e + 0.25) * ab(t, 1.5))) * 0.9 +
        m(rau(), 2500) * ab(t, 0.035) * 0.8
      );
    };
  });

  /* ---------- Endlose Geräusche: Umgebung je Karte und Katastrophen. [Lautstärke, Klang] ---------- */
  const BETT = {};
  const B = (name, v, f) => {
    BETT[name] = { v, f };
  };
  B('wind', 0.16, () => {
    const n = filter(1), m = filter(1), a = sinus(), b = sinus();
    return () => {
      const u = a(0.17), w = b(0.29);
      return n(rau(), 420 + 190 * u, 2.4) * (0.7 + 0.3 * w) + m(rau(), 1150 + 380 * w, 5) * (0.3 + 0.2 * u);
    };
  });
  B('lava', 0.24, () => {
    const b = braun(), f = filter(), k = knister(120, 420, 9, 6), z = knister(1500, 4200, 5);
    return () => f(b() * 2, 190) + k(5) * 1.3 + z(9) * 0.22;
  });
  B('nacht', 0.1, () => {
    const n = filter(1), g = sinus(), c = sinus(), d = sinus(), a = sinus();
    return t => {
      const p = t % 1.4, q = (t + 0.6) % 2.1;
      return (
        n(rau(), 600 + 200 * a(0.2), 1) * 0.35 +
        g(4250) * (p < 0.42 ? max(0, sin(TAU * 24 * p)) * 0.11 : 0) +
        c(3720) * (q < 0.3 ? max(0, sin(TAU * 31 * q)) * 0.08 : 0) +
        d(118) * 0.05
      );
    };
  });
  B('regen', 0.17, () => {
    const n = filter(2), m = filter(1), k = knister(1800, 5200, 6, 6), a = sinus();
    return () => n(rau(), 2600) * 0.3 + m(rau(), 520 + 120 * a(0.13), 1) * 0.5 + k(60) * 0.3;
  });
  B('all', 0.15, () => {
    const a = sinus(), b = sinus(), c = sinus(), n = filter(1), w = sinus();
    return () =>
      a(49) * 0.6 + b(73.7) * 0.35 + c(98.4) * 0.16 * (1 + w(0.23)) + n(rau(), 900 + 300 * w(0.11), 7) * 0.12;
  });
  B('sturmwind', 0.3, () => {
    const n = filter(1), m = filter(1), l = filter(), a = sinus(), b = sinus();
    return () => {
      const u = a(0.23), w = b(0.61);
      return (
        n(rau(), 620 + 360 * u + 90 * w, 4) * 1.1 +
        m(rau(), 1500 + 600 * u, 7) * 0.6 +
        l(rau(), 240) * 0.9 * (0.8 + 0.2 * w)
      );
    };
  });
  B('beben', 0.42, () => {
    const b = braun(), f = filter(), k = knister(160, 900, 7, 6), w = sinus();
    return () => tanh(1.8 * f(b() * 2.4, 120 + 40 * w(0.7))) * (0.75 + 0.25 * w(5.3)) + k(22) * 0.7;
  });
  B('ion', 0.13, () => {
    const s = saegen(3, 0.01), f = filter(1), k = knister(2200, 8000, 6, 6), w = sinus();
    return () => tanh(2.6 * (f(s(98), 700 + 420 * w(0.37), 2.5) * 0.8 + k(38) * 0.4));
  });
  const KARTENBETT = ['wind', 'wind', 'lava', 'nacht', 'regen', 'all'],
    EVBETT = {
      ion: 'ion',
      sonne: 'ion',
      gravi: 'all',
      blitz: 'sturmwind',
      sand: 'sturmwind',
      tornado: 'sturmwind',
      beben: 'beben',
      vulkan: 'beben',
      lawine: 'beben',
      nebel: 'wind',
    };
  return { blech, TON, BETT, KARTENBETT, EVBETT };
})();
