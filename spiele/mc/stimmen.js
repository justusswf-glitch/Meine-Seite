'use strict';
/* „Meine Kraft“: die Stimmen: Jedes Tier und jedes Monster hat seine eigene. Bausteine stehen in gemeinsam/klang.js.
   Läuft nur im Browser. */
MC.stimmen = (() => {
  const { SR, rau, z01, ab, auf, bis, sinus, saege, filter, braun, knister, metall, saegen, glas } = Snd;
  const { sin, tanh, max, min } = Math;

  /* ---------- Stimmen ----------
     Ein Kehlkopf (Sägezahn und Hauch) schwingt durch drei Resonanzen. p: Tonhöhe als Kurve [[Sekunde, Hertz], …], d:
     Dauer einer Silbe, v und w: Vokal am Anfang und am Ende, s: Größe des Rachens (über 1 kleiner), h: Hauch, g:
     Grollen [Hertz, Tiefe], m: Meckern [Hertz, Tiefe], z: Zittern der Tonhöhe [Hertz, Tiefe], e: [Anstieg, Ausklang],
     n: Silben [[Beginn, Höhe, Länge], …], r: rau */
  const VOKAL = {
    a: [820, 1250, 2700], o: [460, 850, 2500], u: [320, 700, 2300], e: [520, 1850, 2600], i: [300, 2300, 3100],
    m: [240, 900, 2100], oe: [480, 1450, 2300],
  };
  const kurve = P => t => {
    let i = 0;
    while (i < P.length - 2 && t > P[i + 1][0]) i++;
    const [a, x] = P[i], [b, y] = P[i + 1] || [a + 1, x];
    return x * (y / x) ** bis(t, a, b);
  };
  const stimme = o => i => {
    const a = saege(),
      b = saege(),
      zi = sinus(),
      gr = sinus(),
      me = sinus(),
      F = [filter(1), filter(1), filter(1)],
      K = kurve(o.p),
      V = VOKAL[o.v],
      U = VOKAL[o.w || o.v],
      s = (o.s || 1) * (1 + (i - 1) * 0.04),
      h = o.h === undefined ? 0.12 : o.h,
      [e0, e1] = o.e || [0.03, 0.09],
      sil = o.n || [[0, 1, 1]],
      D = o.d,
      r = o.r || 1.6,
      hoch = 1 + (i - 1) * 0.05;
    return t => {
      let S = sil[0];
      for (const x of sil) if (t >= x[0]) S = x;
      const q = (t - S[0]) / S[2];
      if (q < 0 || q > D) return 0;
      const u = q / D,
        f = K(q) * S[1] * hoch * (1 + (o.z ? o.z[1] * zi(o.z[0]) : 0)),
        k = min(1, q / e0) * min(1, (D - q) / e1);
      const x = (a(f) + 0.55 * b(f * 1.009)) * (1 - h) + rau() * h * 1.5;
      let y = 0;
      for (let j = 0; j < 3; j++) y += F[j](x, (V[j] + (U[j] - V[j]) * u) * s, o.q || 6) * [1, 0.75, 0.4][j];
      y = tanh(r * (y + x * 0.12));
      if (o.g) y *= 1 - o.g[1] * (0.5 + 0.5 * gr(o.g[0] * (1 + 0.25 * rau())));
      if (o.m) y *= 1 - o.m[1] * (0.5 + 0.5 * me(o.m[0]));
      return y * k;
    };
  };
  const laenge = o => (o.n ? max(...o.n.map(x => x[0] + o.d * x[2])) : o.d);
  /* Aus dem Ruf werden Schmerz (kürzer, höher, rauer) und Tod (länger, sinkt ab) */
  const ruf = (o, art) => {
    if (art === 'au')
      o = {
        ...o,
        n: null,
        d: max(0.16, o.d * 0.45),
        p: o.p.map(([t, f]) => [t * 0.45, f * 1.28]),
        h: min(0.6, (o.h || 0.12) + 0.1),
        r: (o.r || 1.6) * 1.6,
        e: [0.008, 0.08],
        ...o.au,
      };
    if (art === 'tot') {
      const d = max(0.5, o.d * 1.35);
      o = {
        ...o, n: null, d, p: [[0, o.p[0][1] * 1.15], [d * 0.3, o.p[0][1]], [d, o.p[0][1] * 0.5]],
        h: min(0.7, (o.h || 0.12) + 0.12), e: [0.012, d * 0.6], ...o.tot,
      };
    }
    return [laenge(o) + 0.03, stimme(o)];
  };
  /* Knochen, Hölzer, Steine: ein paar Schläge auf klingende Körper. f: Tonhöhen, k: Abklingzeit, n: [Zeitpunkte] */
  const klapper =
    (f, k, n, rausch = 0.5, hell = 3000) =>
    i => {
      const M = n.map((_, j) =>
          metall([
            [f[(j + i) % f.length] * (1 + 0.03 * i), 1, k], [f[(j + i) % f.length] * 2.76, 0.4, k * 0.5],
            [f[(j + i) % f.length] * 5.1, 0.18, k * 0.3],
          ])
        ),
        R = filter(1);
      return t => {
        let y = 0, r = 0;
        n.forEach((t0, j) => {
          const q = t - t0;
          if (q >= 0 && q < k * 9) {
            y += M[j](q) * (1 - j * 0.06);
            r += ab(q, 0.006);
          }
        });
        return tanh(1.5 * (y + R(rau(), hell, 1.2) * r * rausch * 3));
      };
    };
  /* Zischen und Fauchen */
  const fauch =
    (d, f0, f1, q, m = 0) =>
    i => {
      const F = filter(1), H = filter(2), w = sinus();
      return t => {
        const u = t / d, x = F(rau(), (f0 + (f1 - f0) * u) * (1 + i * 0.06), q) + H(rau(), 6500) * 0.25;
        return x * auf(t, d * 0.2) * min(1, (d - t) / (d * 0.35)) * (1 - m * (0.5 + 0.5 * w(26 + i * 3)));
      };
    };
  /* Glitschen und Schmatzen */
  const schmatz =
    (f, d, b = 1) =>
    i => {
      const s = sinus(), n = filter(1), k = filter();
      return t => {
        const u = t / d, F = f * (1 + i * 0.12) * (0.55 + 1.5 * sin(Math.PI * min(1, u * 1.1)) ** 2);
        return (
          tanh(
            1.7 *
              (s(F) * ab(t, d * 0.4) * 0.9 +
                n(rau(), F * 3.4, 3) * auf(t, 0.012) * ab(t, d * 0.35) * b +
                k(rau(), 300) * ab(t, 0.03))
          ) * min(1, (d - t) / 0.03)
        );
      };
    };
  /* Blasen */
  const blasen = (p, f0, f1, d) => () => {
    let q = 9, F = 400;
    const s = sinus();
    return t => {
      if (q > 0.06 && z01() < p / SR) {
        q = 0;
        F = f0 + (f1 - f0) * z01();
      }
      q += 1 / SR;
      return s(F * (1 + q * 9)) * auf(q, 0.003) * ab(q, 0.016) * min(1, (d - t) / 0.05);
    };
  };
  const mische =
      (...l) =>
      i => {
        const G = l.map(([f, v]) => [f(i), v]);
        return t => {
          let y = 0;
          for (const [g, v] of G) y += g(t) * v;
          return y;
        };
      },
    spaeter = (f, t0) => i => {
      const g = f(i);
      return t => (t < t0 ? 0 : g(t - t0));
    };
  const S3 = (l, h) => l.map((t, i) => [t, h ? h[i] : 1, 1]);
  /* Jedes Tier: [Lautstärke, Bauanleitung für „ruf“, „au“ und „tot“]. Ist sie eine Funktion, baut sie alle drei selbst.
     */
  const STIMME = {
    schleim: [0.26, a => [a === 'tot' ? 0.55 : 0.3, schmatz(a === 'au' ? 260 : 170, a === 'tot' ? 0.5 : 0.26)]],
    magmawuerfel: [
      0.28,
      a => [
        a === 'tot' ? 0.7 : 0.4,
        mische(
          [schmatz(a === 'au' ? 150 : 95, 0.36), 1],
          [
            () => {
              const k = knister(700, 3800, 8);
              return t => k(90 * ab(t, 0.15));
            },
            0.8,
          ]
        ),
      ],
    ],
    schaf: [0.24, { p: [[0, 300], [0.2, 345], [0.75, 290]], d: 0.78, v: 'e', w: 'a', m: [11, 0.75], h: 0.16 }],
    kuh: [
      0.34,
      {
        p: [[0, 98], [0.35, 142], [1, 128], [1.5, 88]], d: 1.5, v: 'm', w: 'o', s: 0.8, h: 0.1, e: [0.16, 0.4],
        au: { d: 0.6, p: [[0, 150], [0.6, 120]] },
      },
    ],
    schwein: [
      0.26,
      {
        p: [[0, 150], [0.06, 215], [0.17, 120]], d: 0.18, v: 'oe', w: 'a', s: 1.1, h: 0.42, g: [62, 0.7], r: 3,
        n: S3([0, 0.24, 0.42], [1, 0.88, 1.1]),
      },
    ],
    huhn: [
      0.2,
      {
        p: [[0, 520], [0.05, 760], [0.11, 480]], d: 0.11, v: 'a', w: 'o', s: 1.7, h: 0.1,
        n: [[0, 1, 1], [0.17, 0.95, 1], [0.34, 1.35, 2.2]], e: [0.008, 0.05],
      },
    ],
    hase: [
      0.12,
      {
        p: [[0, 1150], [0.05, 1500], [0.09, 1200]], d: 0.09, v: 'i', s: 1.8, h: 0.3, n: S3([0, 0.13]), e: [0.01, 0.04],
      },
    ],
    fuchs: [
      0.24,
      {
        p: [[0, 480], [0.07, 980], [0.22, 560]], d: 0.24, v: 'a', w: 'e', s: 1.35, h: 0.34, r: 3,
        n: S3([0, 0.36], [1, 1.1]),
      },
    ],
    ziege: [
      0.26,
      { p: [[0, 390], [0.15, 460], [0.9, 370]], d: 0.9, v: 'a', w: 'e', s: 1.12, m: [8.5, 0.85], h: 0.22, r: 2.6 },
    ],
    kamel: [
      0.32,
      {
        p: [[0, 86], [0.4, 120], [1.1, 78]], d: 1.15, v: 'o', w: 'oe', s: 0.76, h: 0.24, g: [21, 0.6], r: 2.4,
        e: [0.1, 0.3],
      },
    ],
    panda: [0.22, { p: [[0, 280], [0.12, 350], [0.4, 250]], d: 0.42, v: 'e', w: 'oe', m: [15, 0.5], h: 0.2 }],
    frosch: [
      0.3,
      a => {
        const d = a === 'tot' ? 0.6 : a === 'au' ? 0.18 : 0.42;
        return [
          d,
          i => {
            const F = filter(1), G = filter(1), s = saege();
            return t =>
              tanh(2 * (F(s(a === 'au' ? 95 : 58 + i * 5), 900 + 500 * bis(t, 0, d), 5) + 0.6 * G(s(120), 2100, 6))) *
              (0.35 + 0.65 * (sin(TAU * (a === 'au' ? 40 : 27) * t) > 0 ? 1 : 0.1)) *
              auf(t, 0.02) *
              min(1, (d - t) / 0.08);
          },
        ];
      },
    ],
    biene: [
      0.14,
      a => [
        a === 'tot' ? 0.7 : 0.8,
        i => {
          const s = saegen(2, 0.03), F = filter(1), w = sinus();
          return t =>
            F(s((a === 'au' ? 265 : 188 + i * 9) * (1 + 0.05 * w(5)) * (a === 'tot' ? 1 - t * 0.7 : 1)), 850, 1.4) *
            auf(t, 0.09) *
            min(1, ((a === 'tot' ? 0.7 : 0.8) - t) / 0.2);
        },
      ],
    ],
    pilzkuh: [
      0.34,
      {
        p: [[0, 82], [0.4, 118], [1, 100], [1.6, 68]], d: 1.6, v: 'm', w: 'u', s: 0.72, h: 0.14, z: [4.5, 0.05],
        e: [0.18, 0.5], au: { d: 0.6, p: [[0, 128], [0.6, 96]] },
      },
    ],
    fledermaus: [
      0.09,
      a => [
        a === 'tot' ? 0.4 : 0.22,
        i => {
          const s = sinus();
          return t => {
            const q = t % 0.055;
            return (
              s((a === 'tot' ? 4200 : 6400 + i * 500) - q * 52000 * (a === 'tot' ? 0.3 : 1)) *
              auf(q, 0.004) *
              ab(q, 0.013) *
              (1 - bis(t, 0.15, a === 'tot' ? 0.4 : 0.22))
            );
          };
        },
      ],
    ],
    kabeljau: [
      0.16,
      a => [0.24, klapper([210, 260], 0.02, a === 'tot' ? [0, 0.07, 0.13, 0.18] : [0, 0.06], 1.2, 1500)],
    ],
    lachs: [
      0.17,
      a => [0.3, mische([klapper([150, 185], 0.03, [0, 0.09], 1.4, 1100), 1], [blasen(26, 300, 700, 0.3), 0.5])],
    ],
    tropenfisch: [
      0.13,
      a => [
        0.26, mische([klapper([420, 560], 0.014, [0, 0.05, 0.09], 0.8, 2600), 0.7], [blasen(44, 900, 2000, 0.26), 0.8]),
      ],
    ],
    kugelfisch: [
      0.2,
      a => [
        0.5,
        i => {
          const s = saege(), F = filter(1), n = filter(1);
          return t => {
            const u = t / 0.5;
            return (
              tanh(
                2 *
                  (F(s(a === 'tot' ? 240 - 300 * u * 0.6 : 120 + 260 * u), 600 + 900 * u, 4) * 0.7 +
                    n(rau(), 1300, 2) * 0.35)
              ) *
              auf(t, 0.03) *
              min(1, (0.5 - t) / 0.08)
            );
          };
        },
      ],
    ],
    tintenfisch: [0.18, a => [0.5, mische([schmatz(120, 0.42, 1.6), 1], [blasen(30, 250, 650, 0.5), 0.6])]],
    leuchttinte: [
      0.17,
      a => [
        0.7,
        mische([schmatz(200, 0.36, 0.7), 0.6], [glas([[1175, 0.02], [1568, 0.12], [1976, 0.22, 0.7]], 0.22), 0.55]),
      ],
    ],
    wolf: [
      0.28,
      {
        p: [[0, 190], [0.05, 300], [0.16, 150]], d: 0.17, v: 'a', w: 'o', h: 0.34, g: [70, 0.5], r: 3.4,
        n: S3([0, 0.24], [1, 0.94]), e: [0.006, 0.07],
        tot: { v: 'i', w: 'u', p: [[0, 620], [0.7, 260]], d: 0.7, h: 0.2, g: null },
      },
    ],
    eisbaer: [
      0.38,
      {
        p: [[0, 72], [0.3, 104], [1.1, 58]], d: 1.15, v: 'a', w: 'o', s: 0.68, h: 0.44, g: [34, 0.7], r: 4,
        e: [0.08, 0.4],
      },
    ],
    spinne: [
      0.24,
      a => [
        a === 'tot' ? 0.7 : 0.42,
        mische(
          [fauch(a === 'tot' ? 0.7 : 0.4, 3600, 2300, 1.6, 0.8), 1],
          [klapper([1900, 2300, 1500], 0.008, [0, 0.05, 0.1, 0.14, 0.2, 0.24], 0.4, 5200), 0.6]
        ),
      ],
    ],
    hoehlenspinne: [
      0.2,
      a => [
        a === 'tot' ? 0.5 : 0.3,
        mische(
          [fauch(a === 'tot' ? 0.5 : 0.28, 5600, 4200, 2.4, 0.9), 1],
          [klapper([3100, 3700, 2700], 0.005, [0, 0.03, 0.06, 0.1, 0.13, 0.17], 0.3, 7000), 0.7]
        ),
      ],
    ],
    creeper: [
      0.28,
      a =>
        a === 'tot'
          ? [0.8, fauch(0.8, 2200, 700, 1)]
          : a === 'au'
            ? [0.3, fauch(0.3, 2800, 1500, 1.4, 0.4)]
            : [
                0.6,
                mische(
                  [fauch(0.6, 1500, 2600, 0.9, 0.3), 1],
                  [
                    () => {
                      const b = braun(), f = filter();
                      return t => f(b(), 300) * auf(t, 0.1) * ab(t, 0.3);
                    },
                    1.2,
                  ]
                ),
              ],
    ],
    hexe: [
      0.26,
      {
        p: [[0, 430], [0.05, 560], [0.12, 400]], d: 0.12, v: 'e', w: 'a', s: 1.12, h: 0.2, r: 2.4,
        n: [[0, 1, 1], [0.15, 1.12, 1], [0.3, 1.02, 1], [0.45, 0.94, 1], [0.6, 0.84, 1.7]], au: { v: 'a', d: 0.24 },
      },
    ],
    enderman: [
      0.3,
      a => [
        a === 'tot' ? 1.4 : a === 'au' ? 0.4 : 1.1,
        i => {
          const s = stimme({
            p: [[0, 150], [0.5, 96], [1.4, 132]], d: a === 'tot' ? 1.4 : a === 'au' ? 0.4 : 1.1, v: 'oe', w: 'u',
            s: 0.7, h: 0.2, z: [3.1, 0.35], g: [17, 0.6], r: 3, e: [0.35, 0.12],
          })(i),
            n = filter(1),
            w = sinus();
          return t => s(t) + n(rau(), 500 + 700 * (1 + w(2.3)), 7) * 0.7 * auf(t, 0.3) * min(1, max(0, 1.3 - t) / 0.4);
        },
      ],
    ],
    zombie: [
      0.3,
      {
        p: [[0, 92], [0.4, 118], [1.1, 70]], d: 1.15, v: 'o', w: 'a', s: 0.92, h: 0.3, g: [24, 0.55], r: 3,
        z: [5, 0.05], e: [0.12, 0.35],
      },
    ],
    wuestenzombie: [
      0.28,
      {
        p: [[0, 112], [0.3, 128], [0.9, 86]], d: 0.95, v: 'a', w: 'e', s: 0.96, h: 0.62, g: [38, 0.7], r: 2.2,
        e: [0.06, 0.4],
      },
    ],
    ertrunkener: [
      0.3,
      a => [
        1.2,
        mische(
          [
            ruf(
              {
                p: [[0, 84], [0.5, 104], [1.1, 62]], d: 1.1, v: 'u', w: 'o', s: 0.82, h: 0.24, g: [13, 0.7], r: 2.6,
                e: [0.12, 0.4],
              },
              a
            )[1], 1,
          ],
          [blasen(38, 180, 620, 1.1), 0.7]
        ),
      ],
    ],
    skelett: [
      0.24,
      a => [
        a === 'tot' ? 0.75 : 0.4,
        klapper(
          [780, 930, 1120, 660],
          0.028,
          a === 'tot' ? [0, 0.05, 0.12, 0.17, 0.26, 0.33, 0.45] : a === 'au' ? [0, 0.04, 0.09] : [0, 0.09, 0.15, 0.27]
        ),
      ],
    ],
    witherskelett: [
      0.28,
      a => [
        a === 'tot' ? 0.95 : 0.55,
        klapper(
          [330, 410, 280, 370],
          0.055,
          a === 'tot' ? [0, 0.07, 0.16, 0.24, 0.36, 0.5] : a === 'au' ? [0, 0.06] : [0, 0.13, 0.21, 0.36],
          0.7,
          1400
        ),
      ],
    ],
    streuner: [
      0.24,
      a => [
        a === 'tot' ? 1 : 0.7,
        mische(
          [klapper([1250, 1480, 1010], 0.05, a === 'tot' ? [0, 0.06, 0.13, 0.21, 0.34] : [0, 0.1, 0.19], 0.3, 4600), 1],
          [fauch(0.65, 1900, 1100, 5), 0.5]
        ),
      ],
    ],
    moorskelett: [
      0.24,
      a => [
        a === 'tot' ? 0.9 : 0.5,
        mische(
          [klapper([560, 680, 480], 0.02, a === 'tot' ? [0, 0.07, 0.15, 0.26, 0.38] : [0, 0.1, 0.22], 0.9, 1100), 1],
          [schmatz(140, 0.4, 1.2), 0.55]
        ),
      ],
    ],
    lohe: [
      0.28,
      a => [
        a === 'tot' ? 1.3 : a === 'au' ? 0.4 : 1.2,
        i => {
          const m = metall([[233, 0.6, 0.5], [371, 0.45, 0.4], [587, 0.4, 0.3], [1013, 0.2, 0.2]]),
            n = filter(1),
            k = knister(1500, 6000, 6),
            D = a === 'au' ? 0.4 : 1.2;
          return t =>
            tanh(
              1.4 *
                (m(t) * (a === 'ruf' ? 0.35 : 1) +
                  n(rau(), 700 + 500 * sin(TAU * 0.8 * t), 2) *
                    auf(t, D * 0.35) *
                    min(1, max(0, D - t) / (D * 0.4)) *
                    1.4 +
                  k(70) * 0.4 * min(1, max(0, D - t) / 0.2))
            );
        },
      ],
    ],
    ghast: [
      0.3,
      {
        p: [[0, 520], [0.25, 800], [0.6, 640], [1.3, 380]], d: 1.35, v: 'i', w: 'a', s: 1.2, h: 0.26, z: [6, 0.09],
        e: [0.1, 0.5], q: 9, au: { v: 'a', d: 0.6, p: [[0, 900], [0.2, 1180], [0.6, 700]], r: 4 },
      },
    ],
    waechter: [
      0.5,
      a => [
        a === 'tot' ? 2.4 : a === 'au' ? 0.5 : 1.7,
        mische(
          [
            ruf(
              {
                p: [[0, 44], [0.4, 70], [1.6, 34]], d: 1.7, v: 'a', w: 'u', s: 0.5, h: 0.4, g: [19, 0.8], r: 5,
                e: [0.1, 0.6],
              },
              a
            )[1], 1,
          ],
          [
            () => {
              const s = sinus();
              return t => {
                const q = t % 0.62;
                return s(34 + 44 * ab(q, 0.04)) * ab(q, 0.1);
              };
            },
            0.9,
          ]
        ),
      ],
    ],
    pferd: [
      0.28,
      {
        p: [[0, 760], [0.15, 980], [0.5, 720], [1.1, 330]], d: 1.15, v: 'i', w: 'oe', s: 1, h: 0.22, z: [13, 0.09],
        m: [13, 0.35], r: 2.4, e: [0.05, 0.35], au: { v: 'e', d: 0.4 },
      },
    ],
    lama: [
      0.24,
      { p: [[0, 210], [0.2, 262], [0.7, 196]], d: 0.72, v: 'm', w: 'e', s: 1.08, h: 0.1, z: [7, 0.05], e: [0.1, 0.25] },
    ],
    katze: [
      0.22,
      {
        p: [[0, 520], [0.2, 760], [0.62, 470]], d: 0.64, v: 'i', w: 'o', s: 1.42, h: 0.08, e: [0.07, 0.2],
        au: { v: 'a', d: 0.3, p: [[0, 900], [0.3, 640]], h: 0.4 },
      },
    ],
    papagei: [
      0.2,
      {
        p: [[0, 1300], [0.06, 1900], [0.16, 1100]], d: 0.17, v: 'a', w: 'i', s: 1.7, h: 0.24, g: [88, 0.55], r: 3.4,
        n: [[0, 1, 1], [0.22, 0.8, 1], [0.42, 1.2, 1.5]],
      },
    ],
    schildkroete: [
      0.13, { p: [[0, 640], [0.1, 820], [0.24, 600]], d: 0.25, v: 'u', w: 'i', s: 1.5, h: 0.35, m: [24, 0.6] },
    ],
    delfin: [
      0.18,
      a => [
        0.7,
        i => {
          const s = sinus(), n = filter(1);
          return t => {
            const q = t % 0.021;
            return (
              (t < 0.3 ? n(rau(), 5200, 3) * ab(q, 0.003) * 3 : 0) +
              s((a === 'au' ? 5200 : 3100) + 2600 * sin(TAU * (1.7 + i * 0.3) * max(0, t - 0.3))) *
                bis(t, 0.28, 0.33) *
                (1 - bis(t, 0.6, 0.7)) *
                0.8
            );
          };
        },
      ],
    ],
    axolotl: [
      0.15,
      {
        p: [[0, 980], [0.05, 1320], [0.11, 1040]], d: 0.12, v: 'u', w: 'e', s: 1.55, h: 0.12,
        n: S3([0, 0.17, 0.3], [1, 1.18, 0.9]),
      },
    ],
    dorfbewohner: [
      0.26,
      {
        p: [[0, 150], [0.12, 196], [0.42, 138]], d: 0.45, v: 'm', w: 'oe', s: 1.02, h: 0.05, q: 10, e: [0.05, 0.14],
        au: { v: 'a', w: 'o', d: 0.28 }, n: [[0, 1, 1]],
      },
    ],
    eisengolem: [
      0.34,
      a => [
        a === 'tot' ? 1.6 : 0.8,
        mische(
          [
            () => {
              const m = metall([
                [142, 0.8, 0.3], [223, 0.6, 0.24], [367, 0.45, 0.2], [611, 0.3, 0.12], [983, 0.2, 0.07],
              ]);
              return m;
            },
            1,
          ],
          [
            () => {
              const s = saege(), f = filter(1);
              return t =>
                f(s(62 + 26 * sin(TAU * 1.6 * t)), 420, 4) * auf(t, 0.1) * max(0, 1 - t / (a === 'tot' ? 1.6 : 0.8));
            },
            0.8,
          ]
        ),
      ],
    ],
    pluenderer: [
      0.27,
      {
        p: [[0, 176], [0.07, 228], [0.24, 132]], d: 0.26, v: 'a', w: 'oe', s: 0.95, h: 0.26, g: [52, 0.45], r: 3.2,
        q: 9,
      },
    ],
    diener: [
      0.28,
      {
        p: [[0, 128], [0.08, 206], [0.34, 112]], d: 0.36, v: 'o', w: 'e', s: 0.88, h: 0.2, g: [66, 0.6], r: 4, q: 9,
        n: [[0, 1, 0.55], [0.26, 1.15, 1]],
      },
    ],
    phantom: [
      0.27,
      {
        p: [[0, 900], [0.12, 1500], [0.8, 620]], d: 0.85, v: 'i', w: 'a', s: 1.15, h: 0.55, z: [17, 0.06], r: 3,
        e: [0.04, 0.45],
      },
    ],
    silberfisch: [
      0.15,
      a => [
        a === 'tot' ? 0.45 : 0.26,
        mische(
          [klapper([4200, 4700, 3800], 0.004, [0, 0.024, 0.05, 0.071, 0.1, 0.12, 0.15, 0.18], 0.7, 8200), 1],
          [fauch(0.25, 7200, 6100, 3, 0.9), 0.5]
        ),
      ],
    ],
    endermite: [
      0.16,
      a => [
        a === 'tot' ? 0.5 : 0.3,
        i => {
          const s = sinus(), w = sinus();
          return t => {
            const q = t % 0.045;
            return (
              s(2300 + 900 * w(21) - q * 21000) *
              auf(q, 0.003) *
              ab(q, 0.012) *
              max(0, 1 - t / (a === 'tot' ? 0.5 : 0.3))
            );
          };
        },
      ],
    ],
    shulker: [
      0.26,
      a => [
        0.7,
        mische(
          [klapper([190, 236], 0.06, a === 'tot' ? [0, 0.1, 0.22, 0.3] : [0, 0.3], 1.1, 900), 0.8],
          [
            ruf(
              {
                p: [[0, 240], [0.2, 330], [0.5, 205]], d: 0.5, v: 'oe', w: 'u', s: 1.1, h: 0.16, g: [31, 0.5],
                e: [0.06, 0.2],
              },
              a
            )[1], 0.8,
          ]
        ),
      ],
    ],
    piglin: [
      0.27,
      {
        p: [[0, 118], [0.06, 176], [0.2, 104]], d: 0.21, v: 'oe', w: 'o', s: 0.94, h: 0.38, g: [46, 0.75], r: 3.6,
        n: [[0, 1, 1], [0.25, 1.25, 1.3]],
      },
    ],
    zpiglin: [
      0.28,
      {
        p: [[0, 98], [0.3, 126], [0.9, 64]], d: 0.92, v: 'oe', w: 'a', s: 0.9, h: 0.44, g: [33, 0.85], r: 3.4,
        e: [0.06, 0.35],
      },
    ],
    hoglin: [
      0.36,
      {
        p: [[0, 66], [0.1, 112], [0.5, 58]], d: 0.52, v: 'a', w: 'o', s: 0.72, h: 0.5, g: [41, 0.8], r: 5,
        n: [[0, 1, 0.5], [0.32, 1.1, 1]],
      },
    ],
    schreiter: [
      0.24,
      {
        p: [[0, 430], [0.1, 590], [0.3, 410]], d: 0.32, v: 'u', w: 'a', s: 0.92, h: 0.08, z: [9, 0.12],
        n: [[0, 1, 1], [0.36, 1.2, 1.2]],
      },
    ],
    tiefwaechter: [
      0.27,
      a => [
        a === 'tot' ? 1.2 : 0.8,
        mische(
          [
            () => {
              const s = sinus(), w = sinus();
              return t => s(196 + (a === 'au' ? 120 : 46) * w(13) - t * 50) * auf(t, 0.05) * ab(t, 0.35);
            },
            1,
          ],
          [blasen(22, 400, 1200, 0.8), 0.5],
          [
            () => {
              const k = knister(2400, 8000, 5);
              return t => k(40 * ab(t, 0.3));
            },
            0.5,
          ]
        ),
      ],
    ],
    knarz: [
      0.45,
      a => [
        a === 'tot' ? 1.6 : 0.9,
        i => {
          const F = filter(1), G = filter(1);
          let p = 0;
          return t => {
            const f = (a === 'au' ? 46 : 17) + 26 * sin(TAU * (0.9 + i * 0.2) * t) ** 2;
            p += f / SR;
            let x = 0;
            if (p >= 1) {
              p -= 1;
              x = 14 + 9 * z01();
            }
            return (
              tanh(F(x, 430 + 260 * sin(TAU * 0.7 * t), 9) * 2.2 + G(x, 1350, 7)) *
              auf(t, 0.05) *
              min(1, ((a === 'tot' ? 1.6 : 0.9) - t) / 0.25)
            );
          };
        },
      ],
    ],
    guerteltier: [
      0.14,
      {
        p: [[0, 360], [0.05, 460], [0.1, 330]], d: 0.1, v: 'u', w: 'oe', s: 1.35, h: 0.62,
        n: S3([0, 0.13, 0.24, 0.4], [1, 0.9, 1.1, 0.85]),
      },
    ],
    schnueffler: [
      0.28,
      a =>
        a === 'ruf'
          ? [
              1.1,
              mische(
                [fauch(0.24, 700, 1900, 2.4), 1],
                [spaeter(fauch(0.24, 760, 2100, 2.4), 0.32), 1],
                [spaeter(fauch(0.4, 1500, 600, 1.8), 0.66), 0.9]
              ),
            ]
          : ruf({ p: [[0, 74], [0.4, 96], [1, 60]], d: 1, v: 'm', w: 'oe', s: 0.7, h: 0.2, e: [0.1, 0.4] }, a),
    ],
    brise: [
      0.27,
      a => [
        a === 'tot' ? 1.2 : 0.8,
        i => {
          const n = filter(1), m = filter(1), w = sinus(), D = a === 'tot' ? 1.2 : 0.8;
          return t => {
            const f = 600 + 900 * (0.5 + 0.5 * w(3.2 + i)) + (a === 'au' ? 900 : 0);
            return (n(rau(), f, 6) * 1.6 + m(rau(), f * 2.7, 14) * 1.4) * auf(t, D * 0.3) * min(1, (D - t) / (D * 0.4));
          };
        },
      ],
    ],
    drache: [
      0.62,
      a => [
        a === 'tot' ? 3.4 : a === 'au' ? 0.7 : 2.2,
        mische(
          [
            stimme({
              p:
                a === 'tot'
                  ? [[0, 130], [0.6, 175], [3.2, 38]]
                  : a === 'au'
                    ? [[0, 150], [0.7, 86]]
                    : [[0, 58], [0.5, 112], [1.3, 92], [2.1, 46]], d: a === 'tot' ? 3.3 : a === 'au' ? 0.65 : 2.1,
              v: 'a', w: 'oe', s: 0.55, h: 0.42, g: [27, 0.7], r: 6, e: [0.09, a === 'au' ? 0.3 : 0.9],
            }), 1,
          ],
          [
            () => {
              const b = braun(), f = filter();
              return t => f(b(), 160) * auf(t, 0.1) * ab(t, 0.9);
            },
            1.6,
          ]
        ),
      ],
    ],
  };
  /* Geschosse beim Abschuss */
  const SCHUSS = {
    pfeil: [
      0.22,
      0.4,
      () => {
        const m = metall([[196, 1, 0.05], [293, 0.5, 0.04]]), n = filter(1);
        return t =>
          m(t) * (1 + 0.3 * sin(TAU * 60 * t)) + n(rau(), 3400 - 3800 * t, 2.4) * auf(t, 0.03) * ab(t, 0.08) * 0.9;
      },
    ],
    trank: [0.16, 0.35, fauch(0.35, 900, 2300, 2.2)],
    feuerball: [
      0.3,
      0.9,
      () => {
        const n = filter(), k = knister(900, 4000, 5);
        return t =>
          tanh(2 * n(rau(), 260 + 2600 * ab(t, 0.16)) * auf(t, 0.02) * ab(t, 0.25)) + k(60 * ab(t, 0.3)) * 0.5;
      },
    ],
    schall: [
      0.3,
      1.4,
      () => {
        const s = sinus(), n = filter(1), w = sinus();
        return t =>
          tanh(2.4 * (s(48 + 900 * ab(t, 0.06)) * ab(t, 0.35) + n(rau(), 300 + 3000 * ab(t, 0.12), 2) * ab(t, 0.25))) *
          (1 + 0.3 * w(28));
      },
    ],
    spucke: [0.16, 0.2, schmatz(620, 0.18, 2)],
    schwebe: [
      0.2,
      0.7,
      () => {
        const a = sinus(), b = sinus();
        return t =>
          (a(620 + 260 * sin(TAU * 4 * t)) + 0.5 * b(933 + 390 * sin(TAU * 4 * t))) * auf(t, 0.05) * ab(t, 0.25);
      },
    ],
    strahl: [
      0.2,
      0.8,
      () => {
        const s = saegen(3, 0.02), f = filter(1);
        return t =>
          f(s(220 + 640 * bis(t, 0, 0.7)), 900 + 2200 * bis(t, 0, 0.7), 3) * auf(t, 0.2) * min(1, (0.8 - t) / 0.1);
      },
    ],
    wind: [0.27, 0.5, fauch(0.5, 500, 2400, 3)],
    drachenfeuer: [
      0.28,
      1.2,
      () => {
        const n = filter(), s = sinus(), k = knister(700, 3000, 7);
        return t =>
          tanh(
            2.4 *
              (n(rau(), 180 + 1900 * ab(t, 0.25)) * auf(t, 0.03) * ab(t, 0.4) +
                s(52 + 60 * ab(t, 0.1)) * ab(t, 0.4) * 0.7)
          ) +
          k(50 * ab(t, 0.5)) * 0.4;
      },
    ],
    atem: [0.16, 0.6, fauch(0.6, 420, 900, 1.4, 0.3)],
  };
  return { stimme, ruf, klapper, fauch, schmatz, blasen, mische, spaeter, STIMME, SCHUSS };
})();
