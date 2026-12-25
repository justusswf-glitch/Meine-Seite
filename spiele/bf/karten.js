'use strict';
/* „Stellung halten“: die Landschaften der sechs Karten mit je drei Akten, dazu die kleinen Bilder fürs Menü.
   Läuft nur im Browser. */
BF.karten = (() => {
  const { sm, NT, fbm, pixel, mix, zieh, legt } = BF.malen;
  const { verlauf, sterne, wolken, planet, ring, sonne, kette, duenen, meer, baum, boden } = BF.natur;
  const { patina, traeger, plattform, deck, feuerSchein } = BF.metall;
  const { teile } = BF.flugkoerper;

  /* ---------- Die sechs Karten ----------
     Jede malt drei Schichten: Himmel, Ferne, Boden. a: Akt 0 bis 2, w und h: sichtbare Fläche, q: Feinheit, kr: Höhe
     des Kraters */
  const MALER = {
    frost(a, w, h, q, kr, sc) {
      const P = [
        {
          v: [[0, '#04151b'], [0.45, '#0d444e'], [0.74, '#37898d'], [1, '#f3ad80']], l1: '#a9d6d3', m1: '#5fa3a5',
          d1: '#356f77', z1: '#6fb0b0', l2: '#5a9a9c', m2: '#2b6c73', d2: '#17444c', sn: '#f7fdfb', ss: '#86b9c2',
        },
        {
          v: [[0, '#020612'], [0.5, '#07203c'], [0.8, '#12466a'], [1, '#2c7b8d']], l1: '#6f9fc0', m1: '#2f5f86',
          d1: '#173a5c', z1: '#1f5474', l2: '#3f7196', m2: '#173f60', d2: '#0a2036', sn: '#d6ecff', ss: '#4f7fa8',
        },
        {
          v: [[0, '#1a2148'], [0.42, '#5c4f86'], [0.72, '#e08c8c'], [1, '#ffd9a6']], l1: '#e6c4d2', m1: '#9a86ae',
          d1: '#5b5688', z1: '#d49aa4', l2: '#a58fb4', m2: '#5a5488', d2: '#2e2f5c', sn: '#fff1ea', ss: '#a59ac6',
        },
      ][a];
      return [
        c => {
          verlauf(c, w, h, P.v);
          sterne(c, w, h * 0.7, a === 1 ? 260 : 120, 11, a === 2 ? 0.45 : 1);
          const r = clamp(w * 0.13, 62, 104);
          c.save();
          c.translate(w * 0.74, h * 0.27);
          ring(c, r, false, '#f7dcc0');
          legt(
            c,
            planet(r, sc, {
              a: '#ffd2ab', b: '#b9502e', d: a === 1 ? '#1a1420' : '#4a1c12', band: 7, n: -0.3, s: 3, lx: -0.62,
              ly: -0.42, rand: '#ffe6cf',
            }),
            2 * r + 8,
            2 * r + 8,
            -r - 4,
            -r - 4
          );
          ring(c, r, true, '#fdebd9');
          c.restore();
          legt(
            c,
            wolken(w, h, q * 0.7, {
              f: 0.0045, st: 4.5, s: 2, ab: 0.5, w: 0.35, c: a === 2 ? '#ffd8c4' : a ? '#4d7f9e' : '#b9e0dc',
              d: a === 2 ? '#8d6a93' : a ? '#12304c' : '#2f7178', y0: h * 0.3, y1: h * 0.8, a: 0.55,
            }),
            w,
            h
          );
        },
        c => {
          legt(
            c,
            kette(w, h, q, {
              y: h - 70, h: h * 0.5, f: 0.0042, s: 8.4, l: P.l1, m: P.m1, d: P.d1, z: P.z1, sn: P.sn, ss: P.ss, sh: 0.7,
              dz: 0.22, du: 0.62,
            }),
            w,
            h
          );
          legt(
            c,
            wolken(w, h, q * 0.6, {
              f: 0.006, st: 5, s: 9, ab: 0.42, w: 0.4, c: P.z1, d: P.z1, y0: h * 0.52, y1: h * 0.95, a: 0.5,
            }),
            w,
            h
          );
          legt(
            c,
            kette(w, h, q, {
              y: h - 46, h: h * 0.3, f: 0.0065, s: 31.2, l: P.l2, m: P.m2, d: P.d2, z: P.z1, sn: P.sn, ss: P.ss,
              sh: 0.5, dz: 0.04, du: 0.35,
            }),
            w,
            h
          );
          const R = zufall(21);
          for (let i = 0; i < w / 26; i++) {
            const x = R() * w;
            baum(
              c,
              x,
              h - 44 + R() * 8,
              20 + R() * 26,
              {
                st: '#122a30', d: a === 2 ? '#2a2a4c' : '#0f3238', m: a === 2 ? '#4a4672' : '#1f5258',
                h: a === 1 ? '#6fa0c4' : '#d5ebe8',
              },
              R
            );
          }
        },
        c => {
          legt(
            c,
            boden(w, h, q, {
              art: 'schnee', s: 4, l: a === 1 ? '#cfe6fb' : a === 2 ? '#fff1ea' : '#f3fbf9',
              m: a === 1 ? '#7fa6cc' : a === 2 ? '#d6bfd6' : '#bcdcda',
              d: a === 1 ? '#3f658f' : a === 2 ? '#8d83b4' : '#7fb0b2', glanz: 1, riss: a === 2 ? 0.75 : 0,
              g: '#3fb6e8', kalt: 1,
            }),
            w,
            h
          );
        },
      ];
    },
    duene(a, w, h, q, kr, sc) {
      const P = [
        {
          v: [[0, '#3f86a8'], [0.4, '#8fc3c4'], [0.72, '#f4deaa'], [1, '#f6c177']], l: '#ffe2a0', d: '#b8743a',
          z: '#f3d29a', f: ['#e0a867', '#b87443', '#7f4a30'], b: ['#ffdf9c', '#e3ab62', '#a8683a'],
        },
        {
          v: [[0, '#2a1740'], [0.4, '#8a2f55'], [0.7, '#f0683c'], [1, '#ffc15e']], l: '#ffb06a', d: '#5d2340',
          z: '#e8744a', f: ['#c25a4a', '#7f3448', '#451f3a'], b: ['#ffb56b', '#b75a44', '#5a2740'],
        },
        {
          v: [[0, '#050a1c'], [0.5, '#16264a'], [0.8, '#3d4a6e'], [1, '#8a7a78']], l: '#9aa6c4', d: '#1c2340',
          z: '#4a5476', f: ['#5a668c', '#333d62', '#181e3a'], b: ['#a5aec6', '#5c6688', '#262d4e'],
        },
      ][a];
      return [
        c => {
          verlauf(c, w, h, P.v);
          if (a === 0) {
            sonne(c, w * 0.76, h * 0.2, 17, '#fffbe6', '#fff0b0');
            sonne(c, w * 0.865, h * 0.3, 9, '#fff3d8', '#ffd58a');
          } else if (a === 1) {
            sonne(c, w * 0.7, h * 0.56, 24, '#fff0c0', '#ffb04a');
            sonne(c, w * 0.8, h * 0.62, 12, '#ffd9a0', '#ff7a3a');
          } else {
            sterne(c, w, h * 0.75, 300, 5);
            legt(
              c,
              planet(54, sc, { a: '#e8dcc8', b: '#9c8f86', d: '#10131f', n: 0.2, s: 6, lx: -0.7, ly: -0.3 }),
              116,
              116,
              w * 0.74,
              h * 0.12
            );
            legt(
              c,
              planet(17, sc, { a: '#d0a080', b: '#8a5a4a', d: '#10131f', n: 0.2, s: 1, lx: -0.7, ly: -0.3 }),
              42,
              42,
              w * 0.63,
              h * 0.1
            );
          }
          legt(
            c,
            wolken(w, h, q * 0.7, {
              f: 0.004, st: 6, s: 14, ab: 0.5, w: 0.4, c: a === 2 ? '#5a6890' : '#fff3d6',
              d: a === 1 ? '#a03a4a' : a ? '#1c2744' : '#d9b98a', y0: h * 0.12, y1: h * 0.75, a: a === 2 ? 0.35 : 0.6,
            }),
            w,
            h
          );
        },
        c => {
          legt(
            c,
            kette(w, h, q, {
              y: h - 84, h: h * 0.4, f: 0.0034, s: 12.6, tafel: 1, l: P.f[0], m: P.f[1], d: P.f[2], z: P.z, dz: 0.34,
              du: 0.5,
            }),
            w,
            h
          );
          legt(
            c,
            duenen(w, h, q, { y: h - 66, h: 80, f: 0.0042, s: 3.3, l: P.l, d: P.d, z: P.z, dz: 0.25, du: 0.3 }),
            w,
            h
          );
          if (a === 2) wrack(c, w * 0.27, h - 92, sc);
          legt(
            c,
            duenen(w, h, q, { y: h - 36, h: 76, f: 0.0031, s: 8.8, l: P.l, d: P.d, z: P.z, dz: 0.06, du: 0.1 }),
            w,
            h
          );
        },
        c => legt(c, boden(w, h, q, { art: 'sand', s: 9, l: P.b[0], m: P.b[1], d: P.b[2], glanz: a === 0 }), w, h),
      ];
    },
    glut(a, w, h, q, kr, sc) {
      const P = [
        { v: [[0, '#0f0d14'], [0.45, '#33262e'], [0.75, '#7a4a3c'], [1, '#d98a52']], z: '#7a4c40' },
        { v: [[0, '#0c070b'], [0.45, '#3a161a'], [0.75, '#a83a1c'], [1, '#ff9a3c']], z: '#8a3420' },
        { v: [[0, '#080306'], [0.4, '#4a0f12'], [0.72, '#d2420f'], [1, '#ffc04a']], z: '#b0401a' },
      ][a],
        K = [w / 2, h - 52 - kr, Math.min(w * 0.46, 330), 20];
      return [
        c => {
          verlauf(c, w, h, P.v);
          sterne(c, w, h * 0.35, 60, 8, 0.5);
          legt(
            c,
            wolken(w, h, q * 0.7, {
              f: 0.0036, st: 3, s: 5, ab: 0.4, w: 0.35, c: ['#7d6862', '#b0503a', '#ff8a3a'][a], d: '#1a1216',
              y0: -h * 0.2, y1: h * 0.75, a: 0.85,
            }),
            w,
            h
          );
          const R = zufall(3);
          c.save();
          for (let i = 0; i < 46; i++) {
            const u = i / 46,
              x = w / 2 + u * w * 0.2 + Math.sin(i * 0.8) * 16 * u,
              y = kr - u * (kr + 30),
              r = 16 + u * 74;
            const s = c.createRadialGradient(x - r * 0.3, y - r * 0.2, 0, x, y, r);
            const f = a && u < 0.25 ? '#c2552a' : ['#5d5052', '#4a3436', '#4a2626'][a];
            s.addColorStop(0, f + '66');
            s.addColorStop(0.6, '#1d161a55');
            s.addColorStop(1, '#1d161a00');
            c.fillStyle = s;
            c.beginPath();
            c.arc(x + (R() - 0.5) * 30 * u, y, r, 0, TAU);
            c.fill();
          }
          c.restore();
          if (a) feuerSchein(c, w / 2, kr, a === 2 ? 190 : 130, '#ff6a1f');
        },
        c => {
          legt(
            c,
            kette(w, h, q, {
              y: h - 62, h: h * 0.3, f: 0.0048, s: 44, l: '#6d4c48', m: '#3a2a30', d: '#1b1419', z: P.z, dz: 0.25,
              du: 0.6,
            }),
            w,
            h
          );
          legt(
            c,
            kette(w, h, q, {
              y: h - 52, h: 12, f: 0.004, s: 20, l: a ? '#8f5a48' : '#7d5f56', m: '#3d2c30', d: '#170f13', z: P.z,
              dz: 0.04, du: 0.34, kegel: K, lava: [0, 0.85, 1][a],
            }),
            w,
            h
          );
          if (a) feuerSchein(c, w / 2, kr + 4, 70, '#ffb03a');
          legt(
            c,
            kette(w, h, q, {
              y: h - 40, h: h * 0.13, f: 0.011, s: 71, l: '#5a4044', m: '#2a1e24', d: '#0f0a0e', z: P.z, dz: 0, du: 0.3,
              lava: a === 2 ? 0.9 : 0,
            }),
            w,
            h
          );
        },
        c =>
          legt(
            c,
            boden(w, h, q, {
              art: 'basalt', s: 2, l: '#6a5552', m: '#33272b', d: '#120c10', riss: [0.22, 0.45, 1.25][a],
            }),
            w,
            h
          ),
      ];
    },
    wald(a, w, h, q, kr, sc) {
      const P = [
        {
          v: [[0, '#2c5f6a'], [0.4, '#7fb3a0'], [0.75, '#d8e6b8'], [1, '#f4efc0']], n: '#cfe3c0',
          r: [
            ['#7fa996', '#8fb8a0', '#a8ccb0', '#6b9484'], ['#3f7a63', '#4f8f70', '#79b583', '#2f6050'],
            ['#16402f', '#24583c', '#4d8a4a', '#0f2c22'],
          ], b: ['#7fae5a', '#3f6d3a', '#1b3a26'],
        },
        {
          v: [[0, '#02060f'], [0.5, '#072033'], [0.8, '#0f4350'], [1, '#1f7a78']], n: '#1d5f66',
          r: [
            ['#0f3b47', '#13505a', '#1c6a70', '#0b2c38'], ['#0a2b36', '#0f3f48', '#1a5f64', '#07202a'],
            ['#04151c', '#082530', '#12484c', '#030d12'],
          ], b: ['#2c7a6a', '#0f3d3c', '#051b20'],
        },
        {
          v: [[0, '#140a0c'], [0.4, '#5a1f14'], [0.72, '#e0631c'], [1, '#ffc65a']], n: '#e07a2c',
          r: [
            ['#8a3a1c', '#a84a20', '#d2682a', '#6a2a16'], ['#4a1d14', '#63261a', '#96401e', '#341410'],
            ['#160a0a', '#260f0c', '#4d1e10', '#0c0506'],
          ], b: ['#7a3a1c', '#33190f', '#120909'],
        },
      ][a];
      return [
        c => {
          verlauf(c, w, h, P.v);
          if (a === 1) {
            sterne(c, w, h * 0.6, 260, 31);
            legt(
              c,
              planet(60, sc, {
                a: '#bfe8e0', b: '#5a9c9c', d: '#061420', band: 4, n: 0.4, s: 9, lx: -0.55, ly: -0.5, rand: '#d8fff6',
              }),
              128,
              128,
              w * 0.7,
              h * 0.1
            );
          }
          if (a === 0) sonne(c, w * 0.72, h * 0.24, 20, '#fffdf0', '#fff6c8');
          legt(
            c,
            wolken(w, h, q * 0.7, {
              f: 0.004, st: 4, s: 19, ab: 0.42, w: 0.4, c: a === 2 ? '#ff9a4a' : a ? '#1c5a68' : '#f7fbe8',
              d: a === 2 ? '#2a1210' : a ? '#041420' : '#9cc4ac', y0: a === 2 ? -h * 0.3 : h * 0.1, y1: h * 0.8,
              a: a === 2 ? 0.9 : 0.6,
            }),
            w,
            h
          );
        },
        c => {
          legt(
            c,
            kette(w, h, q, {
              y: h - 60, h: h * 0.34, f: 0.0036, s: 17, l: P.r[0][2], m: P.r[0][0], d: P.r[0][3], z: P.n, dz: 0.35,
              du: 0.5,
            }),
            w,
            h
          );
          for (let r = 0; r < 3; r++) {
            const R = zufall(40 + r),
              [st, d, m2, s] = [P.r[r][3], P.r[r][0], P.r[r][1], P.r[r][2]],
              gr = [0.34, 0.52, 0.74][r] * h,
              n = Math.round(w / [17, 30, 58][r]);
            for (let i = 0; i < n; i++) {
              const x = ((i + R() * 0.9) / n) * w, mi = Math.abs(x / w - 0.5) * 2;
              baum(
                c,
                x,
                h - 46 + r * 3,
                gr * (0.5 + R() * 0.5) * (r === 2 ? 0.35 + 0.65 * mi * mi : 1),
                { st: st || s, d, m: m2, h: s },
                R
              );
            }
            if (r < 2)
              legt(
                c,
                wolken(w, h, q * 0.5, {
                  f: 0.0055, st: 4.5, s: 50 + r * 7, ab: 0.34, w: 0.4, c: P.n, d: P.n, y0: h * 0.45, y1: h * 1.02,
                  a: 0.62,
                }),
                w,
                h
              );
            if (a === 2)
              for (let i = 0; i < 6; i++) feuerSchein(c, R() * w, h - 60 - R() * 50, 50 + R() * 70, '#ff6a1f');
          }
        },
        c => {
          legt(
            c,
            boden(w, h, q, { art: 'moos', s: 6, l: P.b[0], m: P.b[1], d: P.b[2], riss: a === 2 ? 0.2 : 0 }),
            w,
            h
          );
          const R = zufall(77);
          c.lineCap = 'round';
          for (let i = 0; i < w * 1.5; i++) {
            const x = R() * w, y = h - 57 + R() * 24 + (fbm(x * 0.006 + 6, 2, 3) - 0.5) * 30, l = 4 + R() * 11;
            c.strokeStyle = R() < 0.3 ? P.b[0] : R() < 0.6 ? P.b[1] : P.b[2];
            c.lineWidth = 0.8 + R();
            c.beginPath();
            c.moveTo(x, y);
            c.quadraticCurveTo(x + (R() - 0.5) * 4, y - l * 0.6, x + (R() - 0.5) * 12, y - l);
            c.stroke();
          }
          for (let i = 0; i < w / 38; i++) {
            const x = R() * w, y = h - 44 + R() * 12, g = 3 + R() * 4;
            c.fillStyle = a === 1 ? '#6ffff0' : a === 2 ? '#3a2016' : '#d9cfa8';
            c.fillRect(x - 1, y - g, 2, g + 2);
            c.beginPath();
            c.ellipse(x, y - g, g, g * 0.62, 0, Math.PI, TAU);
            c.fillStyle = a === 1 ? '#3fe0d8' : a === 2 ? '#5a2a18' : '#c9603c';
            c.fill();
            if (a === 1) feuerSchein(c, x, y - g, 22, '#3fe0d8');
          }
        },
      ];
    },
    sturm(a, w, h, q, kr, sc) {
      const P = [
        {
          v: [[0, '#24384a'], [0.4, '#56707e'], [0.62, '#c2ccc4'], [1, '#c2ccc4']],
          s: ['#dfeae6', '#4d7280', '#1f3a48', '#b4c4c0'], w: ['#dfe8e4', '#4a606e'],
          F: { l: '#9fb2b8', m: '#5b6e78', d: '#26343e', w: '#ffe2a0' },
        },
        {
          v: [[0, '#0a1018'], [0.4, '#1c2a38'], [0.62, '#4a5c68'], [1, '#4a5c68']],
          s: ['#a9c4cc', '#2a4452', '#0d1c28', '#3d505c'], w: ['#6f8290', '#0f1822'],
          F: { l: '#6f838e', m: '#35454f', d: '#141d25', w: '#ffd68a' },
        },
        {
          v: [[0, '#0c0a12'], [0.4, '#2a2030'], [0.62, '#8a5040'], [1, '#8a5040']],
          s: ['#e0a880', '#3a3a4a', '#12121e', '#7a4a40'], w: ['#a06a5a', '#17101a'],
          F: { l: '#7a7a86', m: '#393c48', d: '#14151d', w: '#ffc070' },
        },
      ][a],
        yh = h * 0.63;
      return [
        c => {
          verlauf(c, w, h, P.v);
          for (const [f, s, y1, al] of [[0.0032, 4, 0.66, 0.95], [0.0058, 23, 0.6, 0.8]])
            legt(
              c,
              wolken(w, h, q * 0.75, {
                f, st: 2.7, s, ab: a ? 0.32 : 0.42, w: 0.34, c: P.w[0], d: P.w[1], y0: -h * 0.35, y1: h * y1, a: al,
              }),
              w,
              h
            );
        },
        c => {
          legt(c, meer(w, h, q, yh, { s: 7, l: P.s[0], m: P.s[1], d: P.s[2], z: P.s[3] }), w, h);
          const F = { ...P.F };
          c.globalAlpha = 0.55;
          plattform(c, w * 0.56, yh - 1, 0.26, F);
          plattform(c, w * 0.4, yh - 1, 0.18, F);
          c.globalAlpha = 1;
          const b = leinwand(w * sc, h * sc), x = b.getContext('2d');
          x.scale(sc, sc);
          plattform(x, w * 0.15, h - 128, 1, F);
          plattform(x, w * 0.86, h - (a === 2 ? 92 : 134), 1.08, F, a === 2);
          x.setTransform(1, 0, 0, 1, 0, 0);
          patina(x, 0, 0, b.width, b.height, 0.55);
          legt(c, b, w, h);
          if (a === 2) {
            feuerSchein(c, w * 0.86, h - 190, 120, '#ff6a1f');
            feuerSchein(c, w * 0.83, h - 140, 70, '#ffb03a');
          }
          legt(
            c,
            wolken(w, h, q * 0.5, {
              f: 0.008, st: 3, s: 61, ab: 0.45, w: 0.4, c: P.s[0], d: P.s[3], y0: h * 0.68, y1: h * 1.04, a: 0.6,
            }),
            w,
            h
          );
        },
        c => {
          const b = leinwand(w * sc, h * sc), x = b.getContext('2d');
          x.scale(sc, sc);
          deck(x, w, h, P.F);
          x.setTransform(1, 0, 0, 1, 0, 0);
          patina(x, 0, b.height - 76 * sc, b.width, 76 * sc, 0.6);
          legt(c, b, w, h);
        },
      ];
    },
    werft(a, w, h, q, kr, sc) {
      const F = [
        { l: '#a9b8cc', m: '#56657c', d: '#212b3c', w: '#ffe2a0' },
        { l: '#93a2ba', m: '#475670', d: '#1a2334', w: '#ffd68a' },
        { l: '#b09a94', m: '#58505e', d: '#221c2a', w: '#ffb060' },
      ][a],
        N = [['#4a3f8a', '#0f1030'], ['#2f5f9a', '#081226'], ['#a8402c', '#1a0a14']][a];
      return [
        c => {
          verlauf(c, w, h, [[0, '#03040c'], [1, '#0b0f22']]);
          legt(
            c,
            wolken(w, h, q * 0.7, {
              f: 0.0036, st: 1.3, s: 88, ab: 0.42, w: 0.4, c: N[0], d: N[1], y0: -h * 0.4, y1: h * 1.2, a: 0.75,
            }),
            w,
            h
          );
          sterne(c, w, h * 1.4, 520, 17);
          const r = w * 1.05,
            cx = w * 0.5,
            cy = h * 0.62 + r,
            l = rgbAus(a === 2 ? '#6a3a34' : '#3f7f9f'),
            d = rgbAus('#060a18'),
            la = rgbAus(a === 2 ? '#8a4a34' : '#6f8a5a'),
            wo = rgbAus('#e6f2f6');
          legt(
            c,
            pixel(w, h, q, (x, y, p) => {
              const e = Math.hypot(x - cx, y - cy) / r;
              if (e > 1.05) {
                p[3] = 0;
                return;
              }
              if (e > 1) {
                const k = 1 - (e - 1) / 0.05;
                p[0] = a === 2 ? 255 : 120;
                p[1] = a === 2 ? 130 : 200;
                p[2] = a === 2 ? 80 : 255;
                p[3] = 130 * k * k * k * sm(1, 0.15, x / w);
                return;
              }
              const z = 1 / (1.03 - e),
                u = (x - cx) * 0.0016 * Math.pow(z, 0.32) + 5,
                v = Math.pow(z, 0.42) * 1.9,
                n = fbm(u * 3, v, 5),
                m = fbm(u * 5 + 9, v * 1.8 + 3, 5);
              mix(p, l, la, sm(0.5, 0.6, n));
              zieh(p, wo, sm(0.52, 0.72, m) * 0.8);
              zieh(p, d, sm(0.15, 0.95, x / w + (1 - e) * 1.2) * 0.92);
              if (x / w > 0.5 && n > 0.52 && NT[(Math.floor(x) * 131 + Math.floor(y) * 57) & 65535] > 0.985) {
                p[0] = 255;
                p[1] = 205;
                p[2] = 120;
              }
              zieh(p, a === 2 ? [255, 150, 90] : [150, 215, 255], sm(0.965, 1, e) * (1 - x / w) * 0.8);
            }),
            w,
            h
          );
        },
        c => {
          const b = leinwand(w * sc, h * sc), x = b.getContext('2d');
          x.scale(sc, sc);
          const by = h - 70;
          /* Dock: zwei Türme, Querträger, ein halbfertiges Schiff */
          for (const [X, s] of [[w * 0.1, 1], [w * 0.9, -1]]) {
            traeger(x, X, by + 30, X, h * 0.2, 26, F.l, F.m);
            traeger(x, X + s * 26, by + 30, X + s * 26, h * 0.32, 16, F.m, F.d);
            if (!(a > 0 && s < 0)) traeger(x, X, h * 0.24, X + s * w * 0.2, h * 0.24, 14, F.l, F.m);
            else {
              x.save();
              x.translate(X - w * 0.05, h * 0.24);
              x.rotate(0.5);
              traeger(x, 0, 0, -w * 0.13, 0, 14, F.m, F.d);
              x.restore();
              traeger(x, X, h * 0.24, X - w * 0.035, h * 0.24, 14, F.l, F.m);
            }
            x.fillStyle = F.m;
            x.fillRect(X - 24, h * 0.17, 48, 26);
            x.fillStyle = F.l;
            x.fillRect(X - 24, h * 0.17, 48, 4);
            x.fillStyle = F.w;
            for (let i = 0; i < 5; i++) x.fillRect(X - 19 + i * 9, h * 0.17 + 10, 5, 5);
          }
          x.save();
          x.translate(w * 0.3, h * 0.3);
          x.scale(0.62, 0.62);
          x.globalAlpha = 0.95;
          teile(x, 'kreuzer');
          x.restore();
          x.strokeStyle = F.l;
          x.lineWidth = 1.3;
          for (const u of [0.14, 0.2, 0.26])
            if (1) {
              x.beginPath();
              x.moveTo(w * (u + 0.06), h * 0.25);
              x.lineTo(w * (u + 0.075), h * 0.28);
              x.stroke();
            }
          x.fillStyle = F.d;
          x.beginPath();
          x.arc(w * 0.77, by - 34, 40, Math.PI, TAU);
          x.fill();
          x.fillStyle = F.m;
          x.fillRect(w * 0.77 - 46, by - 36, 92, 40);
          x.fillStyle = F.l;
          x.fillRect(w * 0.77 - 46, by - 36, 92, 4);
          x.setTransform(1, 0, 0, 1, 0, 0);
          patina(x, 0, 0, b.width, b.height, 0.6);
          legt(c, b, w, h);
          const g = a === 2 ? '#ff6a1f' : '#4fd8ff';
          feuerSchein(c, w * 0.77, by - 46, a === 2 ? 150 : 60, g);
          c.fillStyle = a === 2 ? '#ffd9a0' : '#c8f6ff';
          for (let i = -2; i < 3; i++) c.fillRect(w * 0.77 + i * 14 - 3, by - 58 + Math.abs(i) * 4, 6, 14);
        },
        c => {
          const b = leinwand(w * sc, h * sc), x = b.getContext('2d');
          x.scale(sc, sc);
          deck(x, w, h, F);
          x.setTransform(1, 0, 0, 1, 0, 0);
          patina(x, 0, b.height - 76 * sc, b.width, 76 * sc, 0.6);
          legt(c, b, w, h);
        },
      ];
    },
  };
  /* Das alte Wrack in den Dünen: der Rumpf eines Trägers, schief im Sand */
  function wrack(c, x, y, sc) {
    const b = leinwand(520 * sc, 260 * sc), g = b.getContext('2d');
    g.scale(sc, sc);
    g.translate(260, 130);
    g.rotate(-0.2);
    teile(g, 'boss');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = '#141a30b0';
    g.fillRect(0, 0, b.width, b.height);
    patina(g, 0, 0, b.width, b.height, 0.9);
    c.drawImage(b, x - 260, y - 130, 520, 260);
  }
  /* Schichten einer Karte bauen. o: {w,h: sichtbare Fläche, sc: Punkte je Maß, kr: Höhe des Kraters} */
  const IDS = ['frost', 'duene', 'glut', 'wald', 'sturm', 'werft'];
  function szene(ka, ak, o) {
    const q = Math.min(1.3, Math.max(0.8, o.sc)),
      w = o.w + 40,
      L = MALER[IDS[ka] || 'frost'](ak, w, o.h, q, o.kr, o.sc);
    return L.map(f => layer(w, o.h, o.sc, f));
  }
  /* Kleines Vorschaubild für das Menü */
  const klein = [];
  function vorschau(ka) {
    if (!klein[ka]) {
      const c = leinwand(208, 117), x = c.getContext('2d'), sc = 208 / 760;
      for (const f of MALER[IDS[ka]](0, 760, 428, sc * 1.6, 180, sc)) {
        x.save();
        x.scale(sc, sc);
        f(x);
        x.restore();
      }
      klein[ka] = c.toDataURL('image/jpeg', 0.82);
    }
    return klein[ka];
  }
  return { szene, vorschau, IDS };
})();
