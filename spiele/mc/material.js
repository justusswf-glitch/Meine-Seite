'use strict';
/* „Meine Kraft“: wie die Stoffe klingen, aus denen Blöcke sind: Schritt und Graben kurz, Brechen und Setzen voll.
   Läuft nur im Browser. */
MC.material = (() => {
  const { rau, z01, ab, auf, sinus, filter, knister, metall, glas } = Snd;
  const { sin, tanh, max } = Math;
  const { B } = MC.bloecke;
  const { klapper, schmatz, mische } = MC.stimmen;

  const korn = (p, f1, f2, q, d) => () => {
      const k = knister(f1, f2, q, 6);
      return t => k(p * ab(t, d));
    },
    bums = (f, k) => () => {
      const s = sinus();
      return t => s(f * (1 + 1.3 * ab(t, 0.012))) * ab(t, k);
    };
  const STOFF = {
    stein: g =>
      mische(
        [klapper([620, 760, 540], 0.012 * g, [0, 0.022 * g], 1.3, 1900), 0.9],
        [bums(150, 0.03 * g), 0.7],
        [korn(130 * g, 900, 4200, 4, 0.04 * g), 0.5]
      ),
    schiefer: g =>
      mische(
        [klapper([410, 480, 360], 0.018 * g, [0, 0.03 * g], 1.2, 1300), 1],
        [bums(118, 0.04 * g), 0.8],
        [korn(110 * g, 700, 3000, 5, 0.05 * g), 0.4]
      ),
    holz: g => mische([klapper([240, 310, 205], 0.026 * g, [0, 0.03 * g], 0.7, 900), 1], [bums(165, 0.035 * g), 0.8]),
    gras: g =>
      mische(
        [korn(460 * g, 1400, 5200, 2.4, 0.05 * g), 1],
        [
          () => {
            const n = filter(1);
            return t => n(rau(), 1900, 0.9) * auf(t, 0.008) * ab(t, 0.035 * g);
          },
          0.7,
        ],
        [bums(95, 0.03 * g), 0.4]
      ),
    blatt: g =>
      mische(
        [korn(700 * g, 2600, 8200, 2.2, 0.07 * g), 1],
        [
          () => {
            const n = filter(1);
            return t => n(rau(), 4200, 0.8) * auf(t, 0.02) * ab(t, 0.05 * g);
          },
          0.55,
        ]
      ),
    erde: g => mische([korn(340 * g, 500, 2400, 2.2, 0.05 * g), 1], [bums(88, 0.045 * g), 0.9]),
    sand: g => () => {
      const n = filter(1), m = filter(2);
      return t => (n(rau(), 2600 - 9000 * t, 0.9) + 0.4 * m(rau(), 6000)) * auf(t, 0.014) * ab(t, 0.05 * g);
    },
    kies: g => mische([korn(420 * g, 700, 3600, 5, 0.07 * g), 1.2], [bums(105, 0.03 * g), 0.4]),
    schnee: g => () => {
      const n = filter(1), k = knister(900, 2600, 4);
      return t => {
        const u = t / (0.13 * g);
        return (
          (n(rau(), 1100 + 1400 * u, 2) * (1 - 0.6 * (sin(TAU * 70 * t) > 0 ? 1 : 0)) + k(260) * 0.5) *
          auf(t, 0.02) *
          max(0, 1 - u)
        );
      };
    },
    wolle: g => () => {
      const n = filter(), s = sinus();
      return t => tanh(2 * (n(rau(), 520) * ab(t, 0.04 * g) + s(92) * ab(t, 0.03 * g) * 0.6));
    },
    metall: g =>
      mische(
        [
          () => {
            const f = 1 + 0.06 * z01(),
              m = metall([
                [540 * f, 0.7, 0.09 * g], [823 * f, 0.5, 0.07 * g], [1370 * f, 0.4, 0.05 * g],
                [2310 * f, 0.25, 0.03 * g],
              ]);
            return m;
          },
          1,
        ],
        [bums(170, 0.02 * g), 0.5]
      ),
    glas: g =>
      g > 1
        ? mische(
            [
              () => {
                const S = Array.from({ length: 9 }, (_, i) => [
                  metall([[2100 + 3900 * z01(), 1, 0.05 + 0.06 * z01()]]), i * 0.022 * z01() * 2.4,
                ]);
                return t => {
                  let y = 0;
                  for (const [m, t0] of S) if (t >= t0) y += m(t - t0) * 0.4;
                  return y;
                };
              },
              1,
            ],
            [
              () => {
                const n = filter(2);
                return t => n(rau(), 4200) * ab(t, 0.03);
              },
              0.8,
            ]
          )
        : klapper([1900, 2350, 1650], 0.03, [0], 0.5, 5200),
    nass: g => schmatz(190, 0.14 * g, 1.4),
    sculk: g =>
      mische(
        [schmatz(110, 0.15 * g, 1.1), 1],
        [
          () => {
            const a = glas([[740, 0.02], [1110, 0.05]], 0.08)();
            return a;
          },
          0.4,
        ]
      ),
    nether: g => mische([korn(300 * g, 420, 1900, 4, 0.05 * g), 1], [klapper([300, 360], 0.016 * g, [0], 1, 800), 0.6]),
    seele: g =>
      mische(
        [
          () => {
            const n = filter(1);
            return t => n(rau(), 900 + 500 * sin(TAU * 6 * t), 3) * auf(t, 0.03) * ab(t, 0.09 * g);
          },
          1,
        ],
        [bums(76, 0.05 * g), 0.6]
      ),
  };
  const NACH = {
    wolle: 'wolle',
    teppich: 'wolle',
    bett: 'wolle',
    netz: 'wolle',
    buntglas: 'glas',
    glas: 'glas',
    eis: 'glas',
    leuchtstein: 'glas',
    seelampe: 'glas',
    kristallin: 'glas',
    lampe: 'glas',
    redlampe0: 'glas',
    redlampe: 'glas',
    leuchtfeuer: 'glas',
    birne: 'metall',
    endstab: 'glas',
    laterne: 'metall',
    seelenlaterne: 'metall',
    metall: 'metall',
    platten: 'metall',
    gitter: 'metall',
    kette: 'metall',
    eisentuer: 'metall',
    amboss: 'metall',
    kessel: 'metall',
    glocke: 'metall',
    spawner: 'metall',
    juwel: 'metall',
    gras: 'gras',
    moos: 'gras',
    heu: 'gras',
    pflanze: 'blatt',
    laub: 'blatt',
    bluehlaub: 'blatt',
    azalee: 'blatt',
    setzling: 'blatt',
    strohdach: 'gras',
    nezel: 'nether',
    erde: 'erde',
    acker: 'erde',
    glatt: 'erde',
    sand: 'sand',
    bpulver: 'sand',
    kies: 'kies',
    seele: 'seele',
    schleimb: 'nass',
    honig: 'nass',
    schwammig: 'nass',
    koralle: 'nass',
    chorus: 'nass',
    sculk: 'sculk',
    sculksensor: 'sculk',
    kreischer: 'sculk',
    katalysator: 'sculk',
    magma: 'nether',
    frosch: 'nass',
    leitung: 'kies',
  };
  const stoffVon = n => {
    const q = B[n];
    if (!q) return '';
    if (q.fl || q.nass) return '';
    if (n < 13)
      return [
        '', 'gras', 'erde', 'stein', 'schiefer', 'holz', 'blatt', 'holz', 'stein', 'stein', 'glas', 'holz', 'stein',
      ][n];
    const [k, a] = q.t[0].split('+');
    if (q.c && /schnee/i.test(q.n)) return 'schnee';
    return k === 'erz'
      ? q.t[1] === 'schiefer'
        ? 'schiefer'
        : q.t[1] === 'netherrack'
          ? 'nether'
          : 'stein'
      : NACH[k] ||
          (/nether|seelen/i.test(q.n) && q.w === 'p'
            ? 'nether'
            : /schiefer/i.test(q.n)
              ? 'schiefer'
              : q.w === 'a'
                ? 'holz'
                : q.w === 's'
                  ? 'erde'
                  : q.w === 'p'
                    ? 'stein'
                    : 'holz');
  };
  /* Gleicht aus, dass Wolle und Schleim viel lauter klingen als Gras und Laub */
  const PEGEL = {
    gras: 1.8, blatt: 1.8, kies: 1.7, erde: 1.4, schnee: 1.5, nether: 1.3, wolle: 0.6, nass: 0.5, sculk: 0.65,
    seele: 0.65,
  };
  const BLOCKART = { tritt: ['k', 0.075, 1.05], grab: ['k', 0.13, 0.8], brich: ['l', 0.3, 1], setz: ['l', 0.22, 1.12] };
  return { korn, STOFF, bums, stoffVon, PEGEL, BLOCKART };
})();
