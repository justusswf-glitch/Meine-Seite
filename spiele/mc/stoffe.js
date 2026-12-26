'use strict';
/* „Meine Kraft“: die Bilder aller Blöcke als Tabelle aus Malweisen.
   Läuft nur im Browser. */
MC.stoffe = (() => {
  const { ton, speck } = MC.malen;

  const earth = (p, r) => {
      p(0, 0, '#8a5a36', 16, 16);
      speck(p, r, ['#7a4c2b', '#9c6a42', '#6b4226'], 26);
    },
    stone = (p, r) => {
      p(0, 0, '#8f8a86', 16, 16);
      speck(p, r, ['#817c79', '#9d9894', '#86817d'], 22, 5);
      [[2, 4, 5], [9, 3, 4], [5, 9, 6], [12, 11, 3], [1, 13, 4]].forEach(([x, y, n]) => {
        p(x, y, '#6f6a68', n, 1);
        p(x + n - 1, y + 1, '#6f6a68', 1, 1);
      });
    },
    slate = (p, r) => {
      p(0, 0, '#5a5769', 16, 16);
      for (let y = 1; y < 16; y += 3) {
        p(0, y, '#4a4758', 16, 1);
        p((r() * 8) | 0, y + 1, '#6b687c', 4 + ((r() * 6) | 0), 1);
      }
      speck(p, r, ['#504d5f', '#63607a'], 10);
    },
    nether = (p, r) => {
      p(0, 0, '#6e2f2f', 16, 16);
      speck(p, r, ['#5a2424', '#823c3a', '#4c1d1f', '#75343a'], 40, 4);
    };
  const lump = (p, r, a, b, c, n) => {
    for (let i = 0; i < n; i++) {
      const x = 1 + ((r() * 11) | 0), y = 1 + ((r() * 11) | 0);
      p(x, y + 1, a, 4, 2);
      p(x + 1, y, a, 2, 4);
      p(x + 1, y + 1, b, 2, 1);
      p(x + 1, y + 3, c, 2, 1);
    }
  };
  const ALT = [
    null,
    [
      11,
      (p, r) => {
        earth(p, r);
        for (let x = 0; x < 16; x++) {
          const d = 3 + ((r() * 4) | 0);
          p(x, 0, '#e0762a', 1, d);
          p(x, d, '#a8481a', 1, 1);
        }
        speck((x, y, k, a, b) => p(x, y % 3, k, a, 1), r, ['#f39a45', '#c55a1c', '#ffb867'], 16, 2);
      },
    ],
    [22, earth],
    [33, stone],
    [44, slate],
    [
      55,
      (p, r) => {
        for (let x = 0; x < 16; x++) p(x, 0, ['#6b4226', '#5a361e', '#7d5030', '#63401f'][(r() * 4) | 0], 1, 16);
        for (let i = 0; i < 7; i++) p((r() * 15) | 0, (r() * 13) | 0, '#452815', 1, 3);
      },
    ],
    [
      66,
      (p, r) => {
        p(0, 0, '#c9541a', 16, 16);
        speck(p, r, ['#f08a2e', '#e0702a', '#a8400f', '#ffac4d', '#8a300a'], 46, 3);
      },
    ],
    [
      77,
      (p, r) => {
        p(0, 0, '#c08a52', 16, 16);
        for (let y = 0; y < 16; y += 4) {
          p(0, y + 3, '#8f6034', 16, 1);
          p((y * 5 + 3) % 16, y, '#8f6034', 1, 3);
          p((r() * 10) | 0, y + 1, '#d09c63', 4, 1);
        }
      },
    ],
    [
      88,
      (p, r) => {
        stone(p, r);
        lump(p, r, '#25242e', '#4b4a5a', '#15141b', 4);
      },
    ],
    [
      99,
      (p, r) => {
        stone(p, r);
        lump(p, r, '#d8966a', '#f7cfae', '#a5653c', 4);
      },
    ],
    [
      110,
      (p, r) => {
        slate(p, r);
        [[2, 3], [9, 1], [6, 9], [12, 10]].forEach(([x, y]) => {
          p(x + 1, y, '#b8fff5', 1, 1);
          p(x, y + 1, '#45dccb', 3, 3);
          p(x + 1, y + 1, '#d9fffa', 1, 2);
          p(x, y + 4, '#1b9c90', 3, 1);
          p(x + 1, y + 5, '#1b9c90', 1, 1);
        });
      },
    ],
    [121, p => fackel(p, '#ff8a1f', '#ffd25a', '#fff6c9')],
    [
      132,
      (p, r) => {
        p(0, 0, '#2c2a33', 16, 16);
        speck(p, r, ['#1b1a20', '#3d3a46', '#4a4754'], 40, 4);
      },
    ],
  ];
  function fackel(p, a, b, c) {
    p(7, 7, '#8f6034', 2, 9);
    p(8, 7, '#6b4226', 1, 9);
    p(6, 3, a, 4, 4);
    p(7, 2, b, 2, 4);
    p(7, 4, c, 2, 2);
  }

  /* ---------- Malweisen ---------- */
  /* Gemalt wird alles nach rechts gerichtet, danach gedreht */
  const dreh = (x, d) => {
    if (!d) return;
    x.translate(8, 8);
    d === 2 ? x.scale(-1, 1) : x.rotate((d * Math.PI) / 2);
    x.translate(-8, -8);
  };
  const voll = (p, c) => p(0, 0, c, 16, 16),
    korn = (p, r, c, n = 26, u = 0.1) => {
      voll(p, c);
      speck(p, r, [ton(c, u), ton(c, -u), ton(c, -u * 1.7)], n);
    },
    rand = (p, h, d) => {
      p(0, 0, h, 16, 1);
      p(0, 0, h, 1, 16);
      p(0, 15, d, 16, 1);
      p(15, 0, d, 1, 16);
    };
  const STOFF = {
    wolle(p, r, c) {
      korn(p, r, c, 20, 0.07);
      for (let y = 1; y < 16; y += 4)
        for (let x = ((y >> 2) % 2) * 2; x < 16; x += 4) {
          p(x, y, ton(c, 0.16), 2, 1);
          p(x + 2, y + 1, ton(c, -0.12), 2, 1);
        }
    },
    beton(p, r, c) {
      voll(p, c);
      speck(p, r, [ton(c, 0.04), ton(c, -0.05)], 14, 4);
    },
    terra(p, r, c) {
      c = ton(c, -0.18);
      korn(p, r, c, 16, 0.05);
      p(0, 5, ton(c, -0.09), 16, 1);
      p(0, 11, ton(c, 0.06), 16, 1);
    },
    glasur(p, r, c) {
      voll(p, c);
      const h = ton(c, 0.45), d = ton(c, -0.38);
      for (let i = 0; i < 8; i++) {
        p(i, 7 - i, h);
        p(8 + i, i, d);
        p(i, 8 + i, d);
        p(15 - i, 8 + i, h);
      }
      p(6, 6, h, 4, 4);
      p(7, 7, d, 2, 2);
      for (const [x, y] of [[1, 1], [13, 1], [1, 13], [13, 13]]) p(x, y, ton(c, -0.2), 2, 2);
    },
    buntglas(p, r, c, x) {
      x.globalAlpha = 0.42;
      voll(p, c);
      x.globalAlpha = 1;
      rand(p, ton(c, 0.25), ton(c, -0.2));
      x.globalAlpha = 0.7;
      p(3, 3, ton(c, 0.6), 3, 1);
      p(3, 4, ton(c, 0.6), 1, 2);
      p(10, 11, ton(c, 0.5), 3, 1);
      x.globalAlpha = 1;
    },
    lampe(p, r, c) {
      voll(p, ton(c, -0.4));
      p(1, 1, ton(c, 0.15), 14, 14);
      p(3, 3, ton(c, 0.5), 10, 10);
      p(5, 5, ton(c, 0.8), 6, 6);
      p(7, 1, ton(c, -0.3), 2, 14);
      p(1, 7, ton(c, -0.3), 14, 2);
    },
    bunt(p, r, c) {
      STOFF.ziegel(p, r, c);
    },
    kerze(p, r, c) {
      p(6, 8, ton(c, -0.1), 4, 8);
      p(6, 8, ton(c, 0.25), 1, 8);
      p(9, 8, ton(c, -0.3), 1, 8);
      p(7, 7, '#3a2a20', 2, 1);
      p(7, 4, '#ff9a2a', 2, 3);
      p(7, 5, '#fff2b0', 2, 2);
    },
    stamm(p, r, c) {
      for (let x = 0; x < 16; x++) p(x, 0, [c, ton(c, -0.14), ton(c, 0.1), ton(c, -0.06)][(r() * 4) | 0], 1, 16);
      for (let i = 0; i < 7; i++) p((r() * 15) | 0, (r() * 13) | 0, ton(c, -0.36), 1, 3);
      if (c === '#dfddd2')
        for (let i = 0; i < 6; i++) p((r() * 13) | 0, (r() * 16) | 0, '#3a3a38', 2 + ((r() * 3) | 0), 1);
    },
    laub(p, r, c) {
      voll(p, ton(c, -0.14));
      speck(p, r, [ton(c, 0.18), c, ton(c, -0.32), ton(c, 0.32), ton(c, -0.42)], 46, 3);
    },
    bretter(p, r, c) {
      const d = ton(c, -0.28);
      voll(p, c);
      for (let y = 0; y < 16; y += 4) {
        p(0, y + 3, d, 16, 1);
        p((y * 5 + 3) % 16, y, d, 1, 3);
        p((r() * 10) | 0, y + 1, ton(c, 0.13), 4, 1);
      }
    },
    schael(p, r, c, x, q) {
      for (let X = 0; X < 16; X++) p(X, 0, [c, ton(c, -0.08), ton(c, 0.08)][(r() * 3) | 0], 1, 16);
      p(0, 0, ton(c, -0.22), 1, 16);
      p(15, 0, ton(c, -0.22), 1, 16);
      for (let i = 0; i < 4; i++) p((2 + r() * 12) | 0, (r() * 12) | 0, ton(c, -0.16), 1, 4);
    },
    parkett(p, r, c) {
      const d = ton(c, -0.3);
      for (const [x, y, q] of [[0, 0, 0], [8, 0, 1], [0, 8, 1], [8, 8, 0]])
        for (let i = 0; i < 4; i++) {
          const k = ton(c, i % 2 ? 0.07 : -0.05);
          q ? p(x + i * 2, y, k, 2, 8) : p(x, y + i * 2, k, 8, 2);
          q ? p(x + i * 2 + 1, y, d, 1, 8) : p(x, y + i * 2 + 1, d, 8, 1);
        }
    },
    fachwerk(p, r, c) {
      korn(p, r, '#e6dcc4', 14, 0.05);
      const d = ton(c, -0.42);
      p(0, 0, d, 16, 2);
      p(0, 14, d, 16, 2);
      p(0, 0, d, 2, 16);
      p(14, 0, d, 2, 16);
      for (let i = 2; i < 14; i++) p(i, 15 - i, d, 2, 1);
      p(0, 0, ton(c, -0.2), 16, 1);
    },
    zaun(p, r, c) {
      const d = ton(c, -0.3);
      for (const x of [2, 11]) {
        p(x, 1, c, 3, 15);
        p(x + 2, 1, d, 1, 15);
        p(x, 0, ton(c, 0.15), 3, 1);
      }
      for (const y of [4, 10]) {
        p(0, y, c, 16, 2);
        p(0, y + 2, d, 16, 1);
      }
    },
    setzling(p, r, c, x, q) {
      MC.dingbilder.karte(p, MC.dingbilder.SETZ, { a: c, b: ton(c, -0.28), c: ton(c, 0.25), n: q });
    },
    roh(p, r, c) {
      korn(p, r, c, 24, 0.1);
      [[2, 4, 5], [9, 3, 4], [5, 9, 6], [12, 11, 3], [1, 13, 4]].forEach(([X, Y, n]) =>
        p(X + ((r() * 3) | 0) - 1, Y, ton(c, -0.2), n, 1)
      );
      speck(p, r, [ton(c, 0.25)], 6, 2);
    },
    poliert(p, r, c) {
      korn(p, r, c, 10, 0.05);
      rand(p, ton(c, 0.22), ton(c, -0.25));
      p(1, 1, ton(c, 0.1), 14, 1);
    },
    ziegel(p, r, c) {
      const d = ton(c, -0.32);
      voll(p, c);
      for (let y = 0; y < 16; y += 4) {
        const o = y % 8 ? 0 : 4;
        for (const x of [o, o + 8]) {
          p(x % 16, y, ton(c, r() * 0.14 - 0.07), 7, 3);
          p(x % 16, y, ton(c, 0.13), 7, 1);
        }
        p(0, y + 3, d, 16, 1);
        p(o + 7, y, d, 1, 3);
        p((o + 15) % 16, y, d, 1, 3);
      }
    },
    fliesen(p, r, c) {
      const d = ton(c, -0.28);
      for (const x of [0, 8])
        for (const y of [0, 8]) {
          p(x, y, ton(c, r() * 0.12 - 0.06), 8, 8);
          p(x, y, ton(c, 0.18), 7, 1);
          p(x, y, ton(c, 0.12), 1, 7);
          p(x, y + 7, d, 8, 1);
          p(x + 7, y, d, 1, 8);
        }
    },
    saeule(p, r, c) {
      voll(p, c);
      for (let x = 1; x < 16; x += 4) {
        p(x, 0, ton(c, 0.16), 1, 16);
        p(x + 2, 0, ton(c, -0.2), 1, 16);
      }
      p(0, 0, ton(c, 0.1), 16, 2);
      p(0, 2, ton(c, -0.25), 16, 1);
      p(0, 14, ton(c, -0.06), 16, 2);
      p(0, 13, ton(c, -0.25), 16, 1);
    },
    relief(p, r, c) {
      korn(p, r, c, 8, 0.05);
      rand(p, ton(c, 0.2), ton(c, -0.26));
      const d = ton(c, -0.3), h = ton(c, 0.2);
      p(3, 3, d, 10, 1);
      p(3, 12, h, 10, 1);
      p(3, 3, d, 1, 10);
      p(12, 3, h, 1, 10);
      p(5, 5, d, 6, 1);
      p(5, 5, d, 1, 6);
      p(10, 7, d, 1, 4);
      p(7, 10, d, 4, 1);
      p(7, 7, d, 2, 2);
    },
    bruch(p, r, c) {
      voll(p, ton(c, -0.3));
      for (const [X, Y, w, h] of [
        [0, 0, 5, 4], [6, 0, 6, 3], [13, 0, 3, 5], [0, 5, 4, 5], [5, 4, 7, 5], [13, 6, 3, 4], [0, 11, 6, 5],
        [7, 10, 5, 6], [13, 11, 3, 5],
      ]) {
        const k = ton(c, r() * 0.2 - 0.08);
        p(X, Y, k, w, h);
        p(X, Y, ton(k, 0.14), w - 1, 1);
      }
    },
    platten(p, r, c) {
      voll(p, c);
      rand(p, ton(c, 0.3), ton(c, -0.3));
      for (const x of [2, 12])
        for (const y of [2, 12]) {
          p(x, y, ton(c, -0.35), 2, 2);
          p(x, y, ton(c, 0.35));
        }
      p(7, 1, ton(c, -0.18), 1, 14);
    },
    erz(p, r, b, x, c) {
      ({ stein: stone, schiefer: slate, netherrack: nether, schwarzstein: (p, r) => korn(p, r, '#2c2830') })[b](p, r);
      lump(p, r, c, ton(c, 0.55), ton(c, -0.35), 4);
    },
    schrott(p, r, c) {
      korn(p, r, c, 20, 0.14);
      for (let i = 0; i < 4; i++) {
        p(i * 2 + 1, i * 2 + 1, ton(c, 0.28), 13 - i * 4, 1);
        p(i * 2 + 1, 14 - i * 2, ton(c, -0.35), 13 - i * 4, 1);
        p(i * 2 + 1, i * 2 + 1, ton(c, 0.18), 1, 13 - i * 4);
      }
    },
    metall(p, r, c) {
      voll(p, c);
      rand(p, ton(c, 0.4), ton(c, -0.3));
      p(1, 1, ton(c, 0.2), 14, 1);
      p(1, 1, ton(c, 0.2), 1, 14);
      for (let y = 4; y < 15; y += 4) p(2, y, ton(c, -0.1), 12, 1);
      p(3, 3, ton(c, 0.4), 4, 1);
    },
    juwel(p, r, c) {
      voll(p, c);
      rand(p, ton(c, 0.5), ton(c, -0.35));
      p(3, 3, ton(c, 0.3), 10, 10);
      p(5, 5, ton(c, 0.6), 6, 6);
      p(4, 11, ton(c, -0.15), 8, 1);
      p(11, 4, ton(c, -0.15), 1, 8);
      p(6, 6, '#ffffff', 2, 2);
    },
    kristallin(p, r, c) {
      voll(p, c);
      for (let i = 0; i < 9; i++) {
        const x = (r() * 13) | 0, y = (r() * 13) | 0, k = ton(c, r() * 0.6 - 0.25);
        p(x, y, k, 3, 1);
        p(x + 1, y + 1, k, 2, 2);
        p(x, y, ton(c, 0.6));
      }
    },
    gras(p, r, c) {
      earth(p, r);
      for (let x = 0; x < 16; x++) {
        const d = 3 + ((r() * 3) | 0);
        p(x, 0, c, 1, d);
        p(x, d, ton(c, -0.3), 1, 1);
      }
      speck((x, y, k, a, b) => p(x, y % 3, k, a, 1), r, [ton(c, 0.16), ton(c, -0.14), ton(c, 0.28)], 16, 2);
    },
    erde(p, r, c) {
      korn(p, r, c, 28, 0.13);
      speck(p, r, [ton(c, 0.3)], 5, 2);
    },
    glatt(p, r, c) {
      korn(p, r, c, 12, 0.05);
    },
    sand(p, r, c) {
      korn(p, r, c, 44, 0.07);
    },
    kies(p, r, c) {
      voll(p, c);
      for (let i = 0; i < 26; i++) {
        const k = ton(c, r() * 0.44 - 0.24), x = (r() * 14) | 0, y = (r() * 14) | 0;
        p(x, y, k, 2 + ((r() * 2) | 0), 2);
        p(x, y, ton(k, 0.18));
      }
    },
    moos(p, r, c) {
      voll(p, c);
      speck(p, r, [ton(c, 0.2), ton(c, -0.2), ton(c, 0.32), ton(c, -0.3)], 44, 2);
    },
    seele(p, r, c) {
      korn(p, r, c, 26, 0.14);
      for (const [x, y] of [[2, 3], [9, 2], [5, 9], [11, 10]]) {
        p(x, y, ton(c, -0.45));
        p(x + 2, y, ton(c, -0.45));
        p(x, y + 2, ton(c, -0.4), 3, 1);
      }
    },
    nezel(p, r, c) {
      nether(p, r);
      for (let x = 0; x < 16; x++) {
        const d = 2 + ((r() * 4) | 0);
        p(x, 0, c, 1, d);
        p(x, d, ton(c, -0.35), 1, 1);
      }
      speck((x, y, k, a) => p(x, y % 3, k, a, 1), r, [ton(c, 0.25), ton(c, -0.2)], 14, 2);
    },
    sculk(p, r, c) {
      korn(p, r, c, 20, 0.2);
      for (let i = 0; i < 7; i++) {
        const x = (1 + r() * 13) | 0, y = (1 + r() * 13) | 0;
        p(x, y, '#1fa3a8', 2, 1);
        p(x, y, '#8ff5ea');
      }
    },
    eis(p, r, c, x) {
      x.globalAlpha = c === '#9cc4f5' ? 0.8 : 1;
      voll(p, c);
      x.globalAlpha = 1;
      for (const [a, b, n] of [[2, 3, 5], [9, 1, 3], [6, 8, 6], [1, 12, 4], [11, 11, 3]])
        for (let i = 0; i < n; i++) p(a + i, b + (i >> 1), ton(c, 0.5));
      speck(p, r, [ton(c, -0.08), ton(c, 0.14)], 8, 4);
    },
    magma(p, r) {
      voll(p, '#3a1a12');
      for (let i = 0; i < 9; i++) {
        const x = (r() * 13) | 0, y = (r() * 14) | 0;
        p(x, y, '#e0601a', 4, 1);
        p(x + 1, y + 1, '#e0601a', 1, 2);
        p(x + 1, y, '#ffc04a', 2, 1);
      }
    },
    wasser(p, r, c, x) {
      x.globalAlpha = 0.62;
      voll(p, '#2f6fd0');
      x.globalAlpha = 0.5;
      for (const [a, b, n] of [[1, 2, 5], [9, 4, 5], [4, 8, 6], [12, 10, 4], [0, 13, 5]]) p(a, b, '#7fb4f5', n, 1);
      x.globalAlpha = 1;
    },
    lava(p, r) {
      voll(p, '#e8641a');
      speck(p, r, ['#f8901f', '#d24a10', '#ffb638'], 26, 4);
      speck(p, r, ['#ffe27a'], 5, 3);
    },
    kaktus(p, r, c) {
      p(1, 0, c, 14, 16);
      for (let x = 3; x < 14; x += 3) {
        p(x, 0, ton(c, -0.28), 1, 16);
        p(x + 1, 0, ton(c, 0.18), 1, 16);
      }
      for (let y = 1; y < 16; y += 4) for (let x = 2; x < 14; x += 3) p(x, y + (x % 2), '#e8efc8');
    },
    kuerbis(p, r, c, x) {
      for (let X = 0; X < 16; X++) p(X, 0, ton(c, X % 4 === 3 ? -0.28 : X % 4 === 1 ? 0.12 : 0), 1, 16);
      p(0, 0, ton(c, -0.1), 16, 1);
      p(6, 0, '#5a7a2a', 4, 2);
    },
    melone(p, r, c) {
      for (let X = 0; X < 16; X++) p(X, 0, X % 4 < 2 ? c : ton(c, -0.26), 1, 16);
      speck(p, r, [ton(c, 0.24)], 10, 1);
    },
    heu(p, r, c) {
      for (let X = 0; X < 16; X++) p(X, 0, ton(c, r() * 0.36 - 0.2), 1, 16);
      p(0, 4, '#a8482c', 16, 2);
      p(0, 11, '#a8482c', 16, 2);
    },
    pilzhut(p, r, c) {
      korn(p, r, c, 12, 0.07);
      if (c === '#c62d28')
        for (const [x, y] of [[2, 2], [9, 1], [5, 8], [12, 10], [1, 12]]) {
          p(x, y, '#f2ece0', 3, 2);
          p(x + 1, y - 1, '#f2ece0', 1, 4);
        }
    },
    stiel(p, r, c) {
      for (let X = 0; X < 16; X++) p(X, 0, ton(c, r() * 0.14 - 0.1), 1, 16);
    },
    schwammig(p, r, c) {
      voll(p, c);
      speck(p, r, [ton(c, 0.25), ton(c, -0.12)], 18, 3);
      for (let i = 0; i < 9; i++) p((r() * 14) | 0, (r() * 14) | 0, ton(c, -0.34), 2, 2);
    },
    koralle(p, r, c) {
      voll(p, c);
      for (let i = 0; i < 8; i++) {
        const x = (r() * 12) | 0, y = (r() * 13) | 0;
        p(x, y, ton(c, 0.3), 4, 1);
        p(x, y, ton(c, 0.3), 1, 3);
        p(x + 1, y + 1, ton(c, -0.3), 3, 1);
      }
    },
    werkbank(p, r) {
      STOFF.bretter(p, r, '#a9753f');
      p(0, 0, '#6b4226', 16, 3);
      p(0, 0, '#c99a62', 16, 1);
      p(2, 5, '#6b4226', 5, 8);
      p(3, 6, '#8f8a86', 3, 2);
      p(4, 8, '#c99a62', 1, 4);
      p(9, 5, '#6b4226', 5, 8);
      p(10, 6, '#d8d8d8', 1, 6);
      p(12, 6, '#d8d8d8', 1, 3);
      p(11, 9, '#8f6034', 3, 1);
    },
    ofen(p, r) {
      stone(p, r);
      rand(p, '#a9a4a0', '#5f5b59');
      p(3, 2, '#4a4745', 10, 3);
      p(3, 7, '#2a2624', 10, 7);
      p(4, 11, '#e0601a', 8, 3);
      p(5, 10, '#ff9a2a', 2, 3);
      p(9, 9, '#ff9a2a', 2, 4);
      p(6, 12, '#ffe27a', 4, 2);
    },
    amboss(p) {
      p(1, 2, '#5a5b62', 14, 4);
      p(1, 2, '#7e8088', 14, 1);
      p(0, 3, '#5a5b62', 2, 2);
      p(5, 6, '#45464c', 6, 5);
      p(3, 11, '#4f5057', 10, 2);
      p(2, 13, '#5a5b62', 12, 3);
      p(2, 13, '#7e8088', 12, 1);
    },
    bett(p) {
      p(0, 9, '#8f6034', 16, 4);
      p(0, 13, '#6b4226', 2, 3);
      p(14, 13, '#6b4226', 2, 3);
      p(0, 6, '#b0302a', 16, 4);
      p(0, 6, '#d0463e', 16, 1);
      p(11, 5, '#f2f2f2', 5, 4);
      p(11, 8, '#cfcfcf', 5, 1);
    },
    truhe(p) {
      p(1, 2, '#a06a2c', 14, 14);
      p(1, 2, '#c48a44', 14, 1);
      p(1, 7, '#4a2f14', 14, 1);
      p(1, 2, '#4a2f14', 1, 14);
      p(14, 2, '#4a2f14', 1, 14);
      p(1, 15, '#4a2f14', 14, 1);
      p(6, 5, '#f4c93c', 4, 5);
      p(7, 7, '#5a4010', 2, 2);
    },
    regal(p, r) {
      STOFF.bretter(p, r, '#a9753f');
      for (const y of [2, 9]) {
        p(1, y, '#3a2414', 14, 5);
        let x = 1;
        while (x < 14) {
          const w = 1 + ((r() * 2) | 0);
          p(
            x,
            y + ((r() * 2) | 0),
            ['#b0302a', '#36409f', '#4e7a2a', '#7a35ad', '#c8903c', '#1f8f98'][(r() * 6) | 0],
            w,
            5
          );
          x += w + (r() < 0.2 ? 1 : 0);
        }
        p(0, y + 5, '#6b4226', 16, 1);
      }
    },
    leiter(p) {
      for (const x of [2, 12]) {
        p(x, 0, '#a9753f', 2, 16);
        p(x + 1, 0, '#6b4226', 1, 16);
      }
      for (let y = 1; y < 16; y += 4) {
        p(1, y, '#c08a52', 14, 2);
        p(1, y + 1, '#7d5030', 14, 1);
      }
    },
    tnt(p) {
      voll(p, '#d23a2a');
      for (let x = 0; x < 16; x += 4) p(x + 3, 0, '#96211a', 1, 16);
      p(0, 5, '#f2ece0', 16, 6);
      for (const [x, s] of [[1, 0], [6, 1], [11, 0]]) {
        if (s) {
          p(x, 6, '#222222', 1, 4);
          p(x + 3, 6, '#222222', 1, 4);
          p(x + 1, 7, '#222222');
          p(x + 2, 8, '#222222');
        } else {
          p(x, 6, '#222222', 4, 1);
          p(x + 1, 6, '#222222', 2, 4);
        }
      }
    },
    tuer(p, r) {
      p(5, 0, '#a9753f', 6, 16);
      p(5, 0, '#c99a62', 1, 16);
      p(10, 0, '#6b4226', 1, 16);
      p(6, 3, '#6b4226', 4, 1);
      p(6, 8, '#6b4226', 4, 1);
      p(6, 13, '#6b4226', 4, 1);
      p(9, 9, '#f4c93c');
    },
    eisentuer(p) {
      p(5, 0, '#cfd3d6', 6, 16);
      p(5, 0, '#eef1f3', 1, 16);
      p(10, 0, '#8f9396', 1, 16);
      p(6, 2, '#8f9396', 4, 3);
      p(6, 9, '#8f9396', 4, 1);
      p(9, 8, '#45464c');
    },
    fass(p, r) {
      STOFF.stamm(p, r, '#8a6236');
      for (const y of [2, 12]) {
        p(0, y, '#5b5d63', 16, 2);
        p(0, y, '#85888f', 16, 1);
      }
      p(6, 6, '#4a2f14', 4, 4);
    },
    topf(p) {
      p(4, 9, '#a5583a', 8, 2);
      p(5, 11, '#8f4a30', 6, 5);
      p(4, 9, '#c4704e', 8, 1);
      p(5, 8, '#5a3a22', 6, 1);
      p(7, 3, '#4f8a30', 2, 5);
      p(6, 2, '#d8322a', 4, 3);
      p(7, 3, '#f6d02f', 2, 1);
    },
    schleimb(p, r, c, x) {
      x.globalAlpha = 0.6;
      voll(p, '#7bc864');
      x.globalAlpha = 1;
      rand(p, '#a5e58f', '#4f9a3c');
      p(4, 4, '#5fae4a', 8, 8);
      p(4, 4, '#8ddb76', 8, 1);
    },
    honig(p, r, c, x) {
      x.globalAlpha = 0.75;
      voll(p, '#f0a52c');
      x.globalAlpha = 1;
      rand(p, '#ffd070', '#b87412');
      p(4, 4, '#d8881a', 8, 8);
      p(4, 4, '#ffc04a', 8, 1);
    },
    netz(p) {
      const c = '#e6e8eacc';
      for (let i = 0; i < 16; i++) {
        p(i, i, c);
        p(15 - i, i, c);
      }
      for (const q of [3, 6])
        for (let i = q; i < 16 - q; i++) {
          p(i, q, c);
          p(i, 15 - q, c);
          p(q, i, c);
          p(15 - q, i, c);
        }
      p(7, 0, c, 1, 16);
      p(0, 7, c, 16, 1);
    },
    gitter(p) {
      for (const x of [1, 5, 9, 13]) {
        p(x, 0, '#8f9396', 2, 16);
        p(x + 1, 0, '#5b5e62', 1, 16);
      }
      p(0, 1, '#a7abaf', 16, 1);
      p(0, 14, '#6c7074', 16, 1);
    },
    kette(p) {
      for (let y = 0; y < 16; y += 8) {
        p(6, y, '#4a4f5c', 4, 1);
        p(6, y, '#4a4f5c', 1, 5);
        p(9, y, '#6b7182', 1, 5);
        p(6, y + 4, '#4a4f5c', 4, 1);
        p(7, y + 5, '#6b7182', 2, 3);
      }
    },
    altar(p, r) {
      slate(p, r);
      rand(p, '#7d7a92', '#2e2c3a');
      p(3, 3, '#0d2a33', 10, 10);
      p(5, 5, '#22c0c8', 6, 6);
      p(7, 3, '#22c0c8', 2, 10);
      p(3, 7, '#22c0c8', 10, 2);
      p(6, 6, '#d9fffa', 4, 4);
      p(7, 7, '#0d2a33', 2, 2);
    },
    leuchtfeuer(p, r, c, x) {
      x.globalAlpha = 0.35;
      voll(p, '#cfeef5');
      x.globalAlpha = 1;
      rand(p, '#f2ffff', '#8fc6d6');
      p(4, 4, '#5fd6d0', 8, 8);
      p(6, 6, '#e8fffb', 4, 4);
      p(2, 13, '#1c1230', 12, 2);
    },
    strohdach(p, r) {
      voll(p, '#c9a23e');
      for (let i = 0; i < 34; i++)
        p((r() * 16) | 0, (r() * 14) | 0, ['#e2bf5c', '#a8842c', '#8f6d22'][(r() * 3) | 0], 1, 3);
      for (const y of [7, 15]) p(0, y, '#8f6d22', 16, 1);
    },
    ziegeldach(p, r, c, x) {
      MC.dingbilder.dach(p, '#a8482c');
    },
    schieferdach(p) {
      MC.dingbilder.dach(p, '#4c495e');
    },
    holzdach(p, r) {
      const c = '#7d5632';
      for (let y = 0; y < 16; y += 4)
        for (let x = ((y >> 2) % 2) * -2; x < 16; x += 4) {
          p(x, y, ton(c, r() * 0.24 - 0.1), 4, 4);
          p(x, y + 3, ton(c, -0.4), 4, 1);
          p(x + 3, y, ton(c, -0.3), 1, 4);
        }
    },
    laterne(p, r, c) {
      p(7, 0, '#4a4f5c', 2, 4);
      p(5, 4, '#3a3d46', 6, 2);
      p(4, 6, '#3a3d46', 8, 8);
      p(5, 7, c, 6, 6);
      p(6, 8, ton(c, 0.6), 4, 4);
      p(4, 14, '#3a3d46', 8, 1);
    },
    seelenlaterne(p, r, c, x) {
      STOFF.laterne(p, r, c);
    },
    seelenfackel(p) {
      fackel(p, '#2fb8c4', '#5fe6ea', '#e8ffff');
    },
    feuer(p, r) {
      p(1, 13, '#6b4226', 14, 3);
      p(1, 13, '#8f6034', 14, 1);
      p(3, 11, '#4a2f14', 10, 2);
      p(4, 5, '#e0501a', 8, 7);
      p(5, 3, '#ff8a1f', 3, 8);
      p(9, 2, '#ff8a1f', 2, 9);
      p(6, 7, '#ffd25a', 5, 5);
      p(7, 9, '#fff6c9', 2, 3);
    },
    leuchtstein(p, r, c) {
      voll(p, ton(c, -0.35));
      for (let i = 0; i < 14; i++) {
        const x = (r() * 13) | 0, y = (r() * 13) | 0;
        p(x, y, [c, ton(c, 0.4), ton(c, -0.12)][(r() * 3) | 0], 3, 2);
        p(x + 1, y + 1, ton(c, 0.7));
      }
    },
    seelampe(p, r, c) {
      voll(p, ton(c, -0.1));
      rand(p, '#f4fffb', '#7fb0a8');
      p(3, 3, '#f2fffa', 10, 10);
      p(5, 5, '#a8d8cc', 6, 1);
      p(5, 10, '#a8d8cc', 6, 1);
      p(5, 5, '#a8d8cc', 1, 6);
      p(10, 5, '#a8d8cc', 1, 6);
    },
    frosch(p, r, c) {
      voll(p, c);
      p(2, 2, ton(c, 0.4), 12, 12);
      p(4, 4, ton(c, 0.7), 8, 8);
      rand(p, ton(c, 0.3), ton(c, -0.22));
    },
    endstab(p) {
      p(6, 14, '#8a7a86', 4, 2);
      p(7, 1, '#f6f0e4', 2, 13);
      p(7, 1, '#ffffff', 1, 13);
    },
    redlampe(p, r, c) {
      voll(p, '#4a2a16');
      p(2, 2, '#c8742a', 12, 12);
      p(4, 4, '#ffb85a', 8, 8);
      p(6, 6, '#fff0b0', 4, 4);
      p(7, 0, '#4a2a16', 2, 16);
      p(0, 7, '#4a2a16', 16, 2);
    },
    glas(p, r, c) {
      rand(p, '#ffffffd0', '#b8d8e0d0');
      p(3, 3, '#ffffffb0', 3, 1);
      p(3, 4, '#ffffffb0', 1, 2);
      p(9, 10, '#ffffff90', 3, 1);
      if (c === '#2c2436') p(1, 1, '#2c2436', 14, 14);
    },
    obsidian(p, r, c) {
      voll(p, c);
      speck(p, r, ['#2e2050', '#0f0a1c', '#3d2c66'], 30, 4);
    },
    mosaik(p, r, c) {
      const F = [c, ton(c, 0.35), '#ede6de', '#f2c53d', ton(c, -0.25)];
      for (let y = 0; y < 16; y += 4)
        for (let x = 0; x < 16; x += 4) {
          p(x, y, F[(r() * 5) | 0], 4, 4);
          p(x + 3, y, '#00000038', 1, 4);
          p(x, y + 3, '#00000038', 4, 1);
        }
    },
    schach(p) {
      for (const x of [0, 8])
        for (const y of [0, 8]) {
          const c = x === y ? '#ece7e2' : '#2c272f';
          p(x, y, c, 8, 8);
          p(x, y, ton(c, 0.15), 8, 1);
          p(x, y + 7, ton(c, -0.2), 8, 1);
        }
    },
    papier(p) {
      p(0, 0, '#f4eddccc', 16, 16);
      p(0, 0, '#6b4226', 16, 1);
      p(0, 15, '#6b4226', 16, 1);
      p(0, 7, '#8f6034', 16, 1);
      for (const x of [0, 5, 10, 15]) p(x, 0, '#8f6034', 1, 16);
    },
    bambus(p, r, c) {
      for (let X = 0; X < 16; X += 4) {
        p(X, 0, c, 4, 16);
        p(X, 0, ton(c, 0.25), 1, 16);
        p(X + 3, 0, ton(c, -0.35), 1, 16);
        p(X, (X * 3 + 5) % 16, ton(c, -0.3), 4, 1);
      }
    },
    /* Ab hier die zweite Lieferung. q ist der Block selbst: an, dir (0 rechts, 1 unten, 2 links, 3 oben) und stu
       bestimmen das Bild. */
    bpulver(p, r, c) {
      korn(p, r, c, 60, 0.16);
    },
    teppich(p, r, c) {
      p(0, 14, c, 16, 2);
      for (let x = 0; x < 16; x += 2) p(x, 14, ton(c, 0.18));
      p(0, 15, ton(c, -0.2), 16, 1);
    },
    leitung(p, r, c, x, _, q) {
      const s = q.stu || 0, k = s ? ton('#ff2a14', -0.5 + s / 30) : '#4a0c08';
      p(0, 14, k, 16, 2);
      for (let i = 0; i < 16; i += 3) p(i + ((r() * 2) | 0), 13, k, 2, 1);
      if (s) for (let i = 1; i < 16; i += 4) p(i, 14, ton('#ff5a3a', s / 30), 2, 1);
    },
    redfackel(p, r, c, x, _, q) {
      p(7, 7, '#8f6034', 2, 9);
      p(8, 7, '#6b4226', 1, 9);
      const a = q.an;
      p(6, 3, a ? '#e0301c' : '#4a1410', 4, 4);
      p(7, 4, a ? '#ff9a7a' : '#6a241c', 2, 2);
      if (a) p(7, 2, '#ff5a3a', 2, 1);
    },
    hebel(p, r, c, x, _, q) {
      p(4, 13, '#8f8a86', 8, 3);
      p(4, 13, '#b0aaa6', 8, 1);
      for (let i = 0; i < 8; i++) p(q.an ? 7 + (i >> 1) : 8 - (i >> 1), 12 - i, i > 5 ? '#d8402f' : '#8f6034', 2, 1);
    },
    knopf(p, r, c, x, _, q) {
      const h = q.an ? 1 : 3;
      p(5, 16 - h, c, 6, h);
      p(5, 16 - h, ton(c, 0.25), 6, 1);
      p(10, 16 - h, ton(c, -0.3), 1, h);
    },
    platte(p, r, c, x, _, q) {
      const h = q.an ? 1 : 2;
      p(1, 16 - h, c, 14, h);
      p(1, 16 - h, ton(c, 0.25), 14, 1);
      if (!q.an) p(1, 15, ton(c, -0.3), 14, 1);
    },
    verst(p, r, c, x, _, q) {
      dreh(x, q.dir);
      const f = X => {
        p(X, 9, '#7a5a3a', 2, 4);
        p(X, 7, q.an ? '#ff4a2a' : '#5a1a14', 2, 3);
        if (q.an) p(X, 7, '#ffc0a0');
      };
      p(0, 13, '#a8a8a6', 16, 3);
      p(0, 13, '#cfcfcc', 16, 1);
      p(0, 15, '#7a7a78', 16, 1);
      p(1, 14, q.an ? '#ff3a1c' : '#5a1a14', 14, 1);
      f(12);
      f(9 - (q.stu || 1) * 2);
    },
    beob(p, r, c, x, _, q) {
      dreh(x, q.dir);
      stone(p, r);
      rand(p, '#7c7c7e', '#3c3c3e');
      p(12, 1, '#3a3a3c', 3, 14);
      p(13, 3, '#d8d8d8', 1, 3);
      p(13, 10, '#d8d8d8', 1, 3);
      p(13, 7, '#8f2a20', 1, 2);
      p(0, 6, q.an ? '#ff3a1c' : '#4a1410', 3, 4);
      p(3, 7, '#4a4a4c', 7, 2);
    },
    kolben(p, r, c, x, _, q) {
      dreh(x, q.dir);
      stone(p, r);
      rand(p, '#a9a4a0', '#5f5b59');
      p(1, 6, '#5f5b59', 10, 4);
      if (q.an) {
        p(10, 0, '#4a4745', 6, 16);
        p(9, 6, '#a98a5a', 7, 4);
        p(9, 6, '#c9aa7a', 7, 1);
      } else {
        p(12, 0, '#b08d57', 4, 16);
        p(12, 0, '#d0ad77', 1, 16);
        p(12, 5, '#7d5d34', 4, 1);
        p(12, 10, '#7d5d34', 4, 1);
        if (q.kleb) p(14, 1, '#7bc864', 2, 14);
      }
    },
    kopf(p, r, c, x, a, q) {
      dreh(x, q.dir);
      p(0, 6, '#a98a5a', 13, 4);
      p(0, 6, '#c9aa7a', 13, 1);
      p(0, 9, '#7d5d34', 13, 1);
      p(12, 0, '#b08d57', 4, 16);
      p(12, 0, '#d0ad77', 1, 16);
      p(12, 5, '#7d5d34', 4, 1);
      p(12, 10, '#7d5d34', 4, 1);
      if (q.kleb) p(14, 1, '#7bc864', 2, 14);
    },
    spender(p, r, c, x, _, q) {
      dreh(x, q.dir);
      stone(p, r);
      rand(p, '#a9a4a0', '#5f5b59');
      p(9, 3, '#4a4745', 6, 10);
      p(12, 5, '#1c1a1a', 4, 6);
      p(3, 3, '#6f6a68', 4, 1);
      p(3, 12, '#6f6a68', 4, 1);
    },
    noten(p, r) {
      STOFF.bretter(p, r, '#7a4b34');
      rand(p, '#9a6a4c', '#4a2a1c');
      p(6, 4, '#1c1014', 1, 7);
      p(7, 4, '#1c1014', 4, 1);
      p(10, 5, '#1c1014', 1, 5);
      p(4, 10, '#1c1014', 3, 2);
      p(8, 9, '#1c1014', 3, 2);
    },
    platten_(p, r) {
      STOFF.bretter(p, r, '#7a4b34');
      rand(p, '#9a6a4c', '#4a2a1c');
      p(3, 1, '#2a1a1c', 10, 3);
      p(5, 2, '#d8d8d8', 6, 1);
      p(5, 7, '#4a2a1c', 6, 5);
      p(7, 8, '#f4c93c', 2, 2);
    },
    sensor(p, r, c, x, _, q) {
      p(0, 10, '#7d5d34', 16, 6);
      p(0, 15, '#5a4224', 16, 1);
      p(1, 8, q.an ? '#ffe9a8' : '#d8cba8', 14, 3);
      for (let i = 1; i < 15; i += 3) p(i, 8, q.an ? '#fff6d8' : '#8f8468', 1, 3);
    },
    glocke(p) {
      p(1, 1, '#8a6236', 14, 2);
      p(1, 1, '#8a6236', 2, 15);
      p(13, 1, '#8a6236', 2, 15);
      p(6, 3, '#8f6d22', 4, 2);
      p(5, 5, '#f2c53d', 6, 6);
      p(5, 5, '#ffe9a8', 2, 5);
      p(4, 11, '#d8a42c', 8, 2);
      p(7, 13, '#8f6d22', 2, 1);
    },
    birne(p, r, c, x, _, q) {
      voll(p, '#a05a3c');
      rand(p, '#c87a54', '#6a3420');
      const a = q.an;
      p(3, 3, a ? '#ffb84d' : '#4a3020', 10, 10);
      p(5, 5, a ? '#fff0b0' : '#6a4a30', 6, 6);
      p(7, 1, '#6a3420', 2, 2);
      p(7, 13, '#6a3420', 2, 2);
    },
    sculksensor(p, r, c, x, _, q) {
      p(0, 8, '#0a2c36', 16, 8);
      speck((X, Y, k, a) => p(X, 8 + (Y % 8), k, a, 1), r, ['#0f4a56', '#1fa3a8'], 14, 2);
      for (const X of [1, 5, 9, 13]) {
        p(X, q.an ? 1 : 3, q.an ? '#8ff5ea' : '#1fa3a8', 2, q.an ? 7 : 5);
        p(X, q.an ? 1 : 3, '#d9fffa', 2, 1);
      }
    },
    redlampe0(p) {
      voll(p, '#3a2014');
      p(2, 2, '#5a3020', 12, 12);
      p(4, 4, '#7a4430', 8, 8);
      p(6, 6, '#94604a', 4, 4);
      p(7, 0, '#3a2014', 2, 16);
      p(0, 7, '#3a2014', 16, 2);
    },
    falltuer(p, r, c, x, _, q) {
      const d = ton(c, -0.35);
      if (q.an) {
        p(0, 0, c, 3, 16);
        p(2, 0, d, 1, 16);
        p(0, 7, d, 3, 2);
      } else {
        p(0, 0, c, 16, 3);
        p(0, 2, d, 16, 1);
        p(5, 0, d, 1, 3);
        p(10, 0, d, 1, 3);
      }
    },
    zauntor(p, r, c, x, _, q) {
      const d = ton(c, -0.3);
      for (const X of [0, 13]) {
        p(X, 2, c, 3, 14);
        p(X + 2, 2, d, 1, 14);
      }
      if (q.an) {
        for (const X of [3, 11]) {
          p(X, 4, d, 2, 8);
        }
      } else {
        for (const y of [4, 9]) {
          p(3, y, c, 10, 2);
          p(3, y + 2, d, 10, 1);
        }
        p(7, 4, c, 2, 8);
      }
    },
    zaubertisch(p) {
      p(0, 7, '#1c1230', 16, 9);
      speck((X, Y, k, a) => p(X, 8 + (Y % 8), k, a, 1), zufall(5, true), ['#2e2050', '#0f0a1c'], 12, 3);
      p(0, 7, '#a8241c', 16, 2);
      p(0, 7, '#d0463e', 16, 1);
      for (const X of [0, 13]) {
        p(X, 9, '#3fcfc6', 3, 3);
        p(X, 9, '#c9fffa');
      }
      p(3, 2, '#6b4226', 10, 4);
      p(4, 1, '#f4eddc', 4, 4);
      p(8, 1, '#e0d4b4', 4, 4);
      p(5, 2, '#7a35ad', 2, 1);
      p(9, 3, '#7a35ad', 2, 1);
    },
    schleifstein(p) {
      p(3, 8, '#6b4226', 2, 8);
      p(11, 8, '#6b4226', 2, 8);
      p(4, 3, '#a8a4a0', 8, 9);
      p(3, 4, '#a8a4a0', 10, 7);
      p(4, 3, '#c9c4c0', 7, 1);
      p(6, 6, '#7a7674', 4, 3);
      p(7, 7, '#4a3020', 2, 1);
      p(4, 11, '#7a7674', 8, 1);
    },
    spawner(p) {
      for (const q of [0, 5, 10, 15]) {
        p(q, 0, '#2c4456', 1, 16);
        p(0, q, '#2c4456', 16, 1);
      }
      for (const q of [0, 15]) for (const s of [0, 15]) p(q, s, '#4a6a80');
    },
    kompost(p, r, c) {
      for (let X = 0; X < 16; X += 4) {
        p(X, 2, ton(c, (X % 8) / 40), 4, 14);
        p(X + 3, 2, ton(c, -0.35), 1, 14);
      }
      p(0, 2, ton(c, 0.2), 16, 1);
      p(0, 14, ton(c, -0.4), 16, 2);
      p(1, 1, '#5a7a2a', 14, 2);
      speck((X, Y, k) => p(1 + (X % 14), 1, k), r, ['#7a9a3c', '#6b4226'], 8);
    },
    webstuhl(p, r) {
      STOFF.bretter(p, r, '#c9b28a');
      p(1, 1, '#6b4226', 14, 2);
      p(1, 1, '#6b4226', 2, 15);
      p(13, 1, '#6b4226', 2, 15);
      for (let X = 3; X < 13; X += 2) p(X, 3, '#f2f2ee', 1, 10);
      p(3, 8, '#b0302a', 10, 2);
      p(3, 11, '#36409f', 10, 2);
    },
    steinsaege(p, r) {
      p(0, 7, '#8a8683', 16, 9);
      p(0, 7, '#aaa6a2', 16, 1);
      p(0, 12, '#6a6664', 16, 1);
      for (let i = 0; i < 5; i++) p(4 + i, 6 - i, '#d8dcdc', 8 - i * 2 + (i ? 1 : 0), 1);
      p(7, 3, '#8f9396', 2, 4);
    },
    raeucherofen(p, r) {
      STOFF.stamm(p, r, '#5a4632');
      p(2, 1, '#4a4745', 12, 4);
      p(3, 2, '#2a2624', 10, 1);
      p(3, 7, '#2a2624', 10, 7);
      p(4, 11, '#e0601a', 8, 3);
      p(6, 9, '#ffc04a', 3, 4);
    },
    schmelzofen(p, r) {
      voll(p, '#5c5a5e');
      rand(p, '#8c8a90', '#3a383c');
      p(2, 2, '#3a383c', 12, 3);
      for (const X of [3, 6, 9, 12]) p(X, 2, '#7c7a80', 1, 3);
      p(3, 7, '#1c1a1c', 10, 7);
      p(4, 10, '#ff8a1f', 8, 4);
      p(5, 11, '#ffe27a', 5, 2);
    },
    kartentisch(p, r) {
      STOFF.bretter(p, r, '#5e4028');
      p(0, 0, '#3a2414', 16, 4);
      p(2, 0, '#f0e6c8', 11, 3);
      p(4, 1, '#4f8a30', 3, 1);
      p(8, 1, '#3f8fd0', 4, 1);
      p(3, 7, '#3a2414', 4, 6);
      p(9, 7, '#3a2414', 4, 6);
    },
    schmiedetisch(p, r) {
      STOFF.bretter(p, r, '#4a3024');
      p(0, 0, '#3a3a48', 16, 5);
      p(0, 0, '#5c5c70', 16, 1);
      p(3, 2, '#8f7f88', 5, 1);
      p(2, 7, '#24242c', 5, 7);
      p(9, 7, '#24242c', 5, 7);
      p(3, 8, '#8f7f88', 3, 1);
    },
    lesepult(p, r, c) {
      p(3, 13, c, 10, 3);
      p(6, 6, ton(c, -0.15), 4, 8);
      for (let i = 0; i < 4; i++) p(2 + i * 3, 6 - i, c, 4, 2);
      p(3, 3, '#f4eddc', 5, 2);
      p(8, 2, '#e0d4b4', 4, 2);
      p(3, 15, ton(c, -0.4), 10, 1);
    },
    kessel(p) {
      p(0, 2, '#3e3e42', 16, 11);
      p(0, 2, '#5e5e64', 16, 2);
      p(2, 3, '#26262a', 12, 2);
      p(0, 13, '#3e3e42', 3, 3);
      p(13, 13, '#3e3e42', 3, 3);
      p(1, 5, '#4e4e54', 2, 7);
      p(3, 3, '#3f76c4', 10, 1);
    },
    bienenstock(p, r) {
      STOFF.bretter(p, r, '#b8904e');
      for (const y of [4, 10]) p(0, y, '#8a6632', 16, 1);
      p(4, 7, '#2a1c0c', 8, 2);
      p(5, 9, '#f0a52c', 1, 3);
      p(9, 9, '#f0a52c', 2, 2);
    },
    bienennest(p, r, c) {
      voll(p, c);
      for (let y = 0; y < 16; y += 3) p(0, y, ton(c, y % 2 ? -0.18 : 0.16), 16, 2);
      p(5, 6, '#4a2f14', 6, 5);
      p(6, 7, '#2a1c0c', 4, 3);
    },
    wabenblock(p, r, c) {
      voll(p, ton(c, -0.25));
      for (let y = 0; y < 16; y += 5)
        for (let x = (y % 2) * 3 - 1; x < 16; x += 6) {
          p(x, y, ton(c, 0.2), 4, 4);
          p(x + 1, y + 1, c, 3, 3);
        }
    },
    ruestung(p, r, c) {
      p(3, 14, '#8f8a86', 10, 2);
      p(3, 14, '#b0aaa6', 10, 1);
      p(7, 4, c, 2, 10);
      p(3, 5, c, 10, 2);
      p(6, 0, c, 4, 4);
      p(6, 0, ton(c, 0.2), 4, 1);
      p(4, 10, ton(c, -0.2), 8, 1);
    },
    azalee(p, r, c, x, b) {
      p(7, 9, '#6b4a2a', 2, 7);
      speck((X, Y, k, a, h) => p(X, Y % 9, k, a, h), r, ['#6f9a3a', '#557a2a', '#8ab84c'], 40, 3);
      if (b)
        for (const [X, Y] of [[2, 2], [6, 5], [10, 1], [12, 6], [4, 7]]) {
          p(X, Y, '#c86ad0', 2, 2);
          p(X, Y, '#f0a8f4');
        }
    },
    bluehlaub(p, r, c) {
      STOFF.laub(p, r, '#6f9a3a');
      for (let i = 0; i < 9; i++) {
        const X = (r() * 14) | 0, Y = (r() * 14) | 0;
        p(X, Y, c, 2, 2);
        p(X, Y, ton(c, 0.45));
      }
    },
    kreischer(p, r, c) {
      p(0, 8, '#0a2c36', 16, 8);
      speck((X, Y, k, a) => p(X, 9 + (Y % 7), k, a, 1), r, ['#0f4a56', '#1fa3a8'], 12, 2);
      for (const X of [1, 5, 9, 13]) p(X, 5, c, 2, 4);
      p(2, 9, '#04141a', 12, 2);
      p(4, 9, '#1fa3a8', 8, 1);
    },
    katalysator(p, r, c) {
      STOFF.sculk(p, r, '#0f3038');
      for (const [X, Y] of [[2, 2], [9, 1], [5, 8], [11, 10]]) {
        p(X, Y, '#d8d8b8', 3, 2);
        p(X + 1, Y + 2, '#d8d8b8', 1, 2);
      }
    },
    tiefverst(p, r, c) {
      slate(p, r);
      rand(p, '#6a6c78', '#26272e');
      for (const X of [3, 8, 12]) p(X, 1, '#22c0c8', 1, 14);
      p(5, 5, '#0d2a33', 2, 6);
    },
    knarzherz(p, r, c) {
      STOFF.stamm(p, r, '#58504c');
      p(4, 4, '#2c2624', 8, 8);
      p(5, 5, c, 6, 6);
      p(6, 6, ton(c, 0.5), 3, 3);
      p(3, 7, c, 10, 1);
      p(7, 3, c, 1, 10);
    },
    chorus(p, r, c) {
      p(4, 0, c, 8, 16);
      p(4, 0, ton(c, 0.25), 2, 16);
      p(11, 0, ton(c, -0.3), 1, 16);
      for (const y of [2, 8, 13]) {
        p(3, y, ton(c, -0.2), 10, 2);
        p(6, y, ton(c, 0.35), 2, 1);
      }
    },
    chorusbluete(p, r, c) {
      p(6, 11, '#6a4a6e', 4, 5);
      p(2, 2, c, 12, 10);
      p(3, 1, ton(c, 0.4), 10, 3);
      p(2, 9, ton(c, -0.35), 12, 3);
      for (const X of [4, 8, 11]) p(X, 5, ton(c, 0.6), 1, 3);
    },
    drachenei(p, r, c) {
      for (const [X, Y, w] of [[6, 1, 4], [5, 3, 6], [4, 5, 8], [3, 8, 10], [3, 11, 10], [4, 14, 8]]) p(X, Y, c, w, 3);
      for (const [X, Y] of [[6, 4], [9, 6], [5, 9], [10, 11], [7, 13]]) {
        p(X, Y, '#5a2a7a', 2, 1);
        p(X, Y - 1, '#b06ae0');
      }
    },
    acker(p, r, c) {
      earth(p, r);
      p(0, 0, ton(c, -0.15), 16, 4);
      for (let X = 0; X < 16; X += 4) {
        p(X, 0, ton(c, 0.2), 2, 2);
        p(X + 2, 1, ton(c, -0.4), 2, 2);
      }
    },
    kupferfackel(p) {
      fackel(p, '#3fae5c', '#7be08a', '#e8ffe0');
    },
    kopf_(p, r, c, x, a) {
      p(4, 8, c, 8, 8);
      p(4, 8, ton(c, 0.2), 8, 1);
      p(11, 8, ton(c, -0.25), 1, 8);
      const d = '#141014';
      if (a === 'creeperkopf') {
        p(5, 10, d, 2, 2);
        p(9, 10, d, 2, 2);
        p(7, 12, d, 2, 2);
        p(6, 13, d, 4, 2);
      } else if (a === 'drachenkopf') {
        p(2, 10, c, 12, 5);
        p(3, 6, '#7a7a80', 2, 3);
        p(9, 6, '#7a7a80', 2, 3);
        p(10, 10, '#e07aff', 2, 1);
        p(2, 13, '#3a3840', 7, 1);
      } else if (a === 'piglinkopf') {
        p(3, 10, ton(c, -0.15), 2, 4);
        p(12, 10, ton(c, -0.15), 1, 4);
        p(6, 12, ton(c, -0.2), 4, 3);
        p(5, 11, d);
        p(10, 11, d);
      } else {
        p(5, 11, d, 2, 2);
        p(9, 11, d, 2, 2);
        p(6, 14, d, 4, 1);
      }
    },
    rahmen(p, r, c, x, _, q) {
      p(0, 3, '#d8d8a0', 16, 13);
      speck((X, Y, k, a, h) => p(X, 6 + (Y % 9), k, a, h), r, ['#c4c488', '#e8e8b8'], 14, 2);
      p(0, 3, '#3f8a72', 16, 4);
      p(0, 3, '#62b096', 16, 1);
      if (q.an) {
        p(4, 0, '#1c6a50', 8, 5);
        p(5, 0, '#3fcf9a', 6, 4);
        p(7, 1, '#0c2a20', 2, 2);
      } else p(5, 3, '#1c3a30', 6, 2);
    },
    endportal(p, r) {
      voll(p, '#050a14');
      for (let i = 0; i < 22; i++)
        p((r() * 16) | 0, (r() * 16) | 0, ['#3fcf9a', '#8ff5ea', '#5f6ae0', '#ffffff'][(r() * 4) | 0]);
    },
    transit(p, r) {
      voll(p, '#0a0414');
      for (let i = 0; i < 22; i++)
        p((r() * 16) | 0, (r() * 16) | 0, ['#b06ae0', '#e8c0ff', '#5f6ae0', '#ffffff'][(r() * 4) | 0]);
      p(7, 0, '#e8c0ff', 2, 16);
    },
    offen(p, r, c) {
      const d = ton(c, -0.3);
      p(1, 0, c, 3, 16);
      p(1, 0, ton(c, 0.2), 1, 16);
      p(3, 0, d, 1, 16);
    },
    pflanze(p, r, c, x, f) {
      const s = {
        a: c, b: ton(c, -0.26), c: ton(c, 0.35), s: '#4f8a30', t: '#34611f', w: '#e8dfc8', y: '#f6d86a', n: '#6b4a2a',
      };
      if (f === 'gras')
        for (let X = 1; X < 15; X++) {
          const h = 4 + ((r() * 9) | 0);
          if (r() < 0.8) p(X, 16 - h, [c, s.b, ton(c, 0.14)][(r() * 3) | 0], 1, h);
        }
      else if (f === 'rohr')
        for (const X of [2, 7, 12]) {
          p(X, 0, c, 2, 16);
          p(X, 0, s.c, 1, 16);
          for (let y = X % 5; y < 16; y += 5) p(X, y, s.b, 2, 1);
          p(X + 2, (X % 7) + 3, s.b, 1, 3);
        }
      else if (f === 'halm')
        for (const X of [1, 4, 8, 11, 14]) {
          const h = c === '#dcb84a' ? 14 : 7 + ((r() * 3) | 0);
          p(X, 16 - h, ton(c, -0.1), 1, h);
          if (h > 12) (p(X - 1, 3 + (X % 3), c, 2, 5), p(X, 3 + (X % 3), s.c, 1, 4));
        }
      else if (f === 'flechte')
        for (let i = 0; i < 14; i++)
          p((r() * 14) | 0, (r() * 13) | 0, [c, s.b, s.c][(r() * 3) | 0], 2, 1 + ((r() * 2) | 0));
      else if (f === 'zapfen')
        for (let y = 0; y < 16; y++) {
          const Y = c === '#b8dcf8' ? 15 - y : y, w = 1 + (Y >> 1);
          p(8 - (w >> 1), y, c, w, 1);
          p(8 - (w >> 1), y, s.c);
          p(8 - (w >> 1) + w - 1, y, s.b);
        }
      else if (f === 'knospe')
        for (const [X, h] of [[3, 7], [7, 13], [11, 9]])
          for (let y = 0; y < h; y++) {
            const w = y < 2 ? 1 : 3;
            p(X + (w < 2 ? 1 : 0), 16 - h + y, c, w, 1);
            p(X + (w < 2 ? 1 : 0), 16 - h + y, s.c);
            if (w > 2) p(X + 2, 16 - h + y, s.b);
          }
      else if (f === 'ranke')
        for (const X of [4, 10]) {
          p(X, 0, '#4f8a30', 1, X === 4 ? 14 : 10);
          for (let y = 2; y < 12; y += 4) {
            p(X - 1, y, '#6aa83e', 3, 1);
            p(X + 1, y + 1, c, 2, 2);
            p(X + 1, y + 1, '#ffe9a8');
          }
        }
      else if (f === 'flach') {
        p(1, 14, c, 14, 2);
        p(1, 14, s.c, 14, 1);
        p(11, 12, '#f2a8c8', 3, 2);
      } else if (f === 'faecher')
        for (let i = 0; i < 7; i++) {
          const X = 1 + i * 2, h = 5 + (i % 3) * 3 + (i > 1 && i < 5 ? 3 : 0);
          p(X, 16 - h, [c, s.b, s.c][i % 3], 1, h);
          p(X + 1, 16 - h + 2, c, 1, 2);
        }
      else MC.dingbilder.karte(p, MC.dingbilder.BLUME[f] || MC.dingbilder.BLUME.bluete, s);
    },
  };
  return { ALT, voll, STOFF };
})();
