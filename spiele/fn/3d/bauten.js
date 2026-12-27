'use strict';
/* „Letzte Insel“ in 3D: Häuser und alle anderen festen Bauten der Insel. Sie werden einmal je Runde in ein großes
   Modell gebacken, in Weltkoordinaten. b ist der Baukasten aus modelle.js. */
FN.bauten3 = (() => {
  const { STUFE, ROOF, CONT, ZELT, HOLZ } = FN.werte;

  /* Farben der Wände: [Wand, Sockel und Balken] */
  const wandFarben = o => {
    const p = ROOF[o.c] || ROOF[0];
    return { schnee: ['#b8705f', '#8a5145'], lehm: [p[0], p[2]], holz: [p[1], p[2]] }[o.st] || ['#fff6e0', '#e6d6b4'];
  };
  /* Wände und Möbel eines Hauses zum Hineingehen, einzeln aus den Regeln. o.haus ist das Haus dazu */
  const TEILE = {
    wand(b, W, D, o) {
      const [w, s] = wandFarben(o.haus), H = 1.7 * STUFE;
      b.box(-W, 0, -D, W, H, D, [null, w, null]);
      b.box(-W - 0.8, 0, -D - 0.8, W + 0.8, 8, D + 0.8, [s, s, null]);
      if (o.haus.st === 'holz')
        for (let y = 24; y < H; y += 17) b.box(-W - 0.5, y, -D - 0.5, W + 0.5, y + 2, D + 0.5, [null, s, null]);
    },
    fenster(b, W, D, o) {
      const [w, s] = wandFarben(o.haus), H = 1.7 * STUFE, u = 0.55 * STUFE, h = 78, f = '#fff6e0';
      b.box(-W, 0, -D, W, u, D, [null, w, null]);
      b.box(-W, h, -D, W, H, D, [null, w, w]);
      b.box(-W - 0.8, 0, -D - 0.8, W + 0.8, 8, D + 0.8, [s, s, null]);
      // Rahmen, Fensterbrett und Sprossen, das Glas fehlt
      b.box(-W - 1.5, u - 2, -D - 1.5, W + 1.5, u + 1.5, D + 1.5, f);
      b.box(-W - 1, h - 2, -D - 1, W + 1, h + 1.5, D + 1, f);
      const quer = W > D, l = quer ? W : D;
      for (const x of [-l + 1.5, 0, l - 1.5])
        quer ? b.box(x - 1.2, u, -1.2, x + 1.2, h, 1.2, f) : b.box(-1.2, u, x - 1.2, 1.2, h, x + 1.2, f);
    },
    bett(b, W, D, o) {
      const p = ROOF[(o.c + 2) % 4], quer = W > D;
      b.box(-W, 0, -D, W, 14, D, HOLZ[1]);
      b.box(-W + 1.5, 14, -D + 1.5, W - 1.5, 22, D - 1.5, '#fdf6e6');
      quer ? b.box(-W * 0.35, 21, -D, W + 0.5, 25.6, D, p[1]) : b.box(-W, 21, -D * 0.35, W, 25.6, D + 0.5, p[1]);
      quer ? b.box(-W + 3, 21, -D + 4, -W * 0.5, 26, D - 4, '#ffffff') : b.box(-W + 4, 21, -D + 3, W - 4, 26, -D * 0.5, '#ffffff');
    },
    tisch(b, W, D) {
      const H = 0.5 * STUFE;
      b.box(-W, H - 4, -D, W, H, D, HOLZ[0]);
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * (W - 3) - 2, 0, z * (D - 3) - 2, x * (W - 3) + 2, H - 4, z * (D - 3) + 2, HOLZ[2]);
      b.push().move(3, H, -2).cyl(3.4, 2.8, 0, 8, 8, '#28c4b8').f('#ff6fae').ball(0, 11, 0, 4.6, 4, 4.6, () => '#ff6fae', 1, 3).pop();
    },
    regal(b, W, D, o) {
      const H = 1.15 * STUFE, quer = W > D, l = quer ? W : D, t = quer ? D : W;
      const q = (x0, y0, z0, x1, y1, z1, k) => (quer ? b.box(x0, y0, z0, x1, y1, z1, k) : b.box(z0, y0, x0, z1, y1, x1, k));
      for (const x of [-l, l - 2.5]) q(x, 0, -t, x + 2.5, H, t, HOLZ[2]);
      for (let i = 0; i < 4; i++) q(-l, 3 + i * 22, -t, l, 6 + i * 22, t, HOLZ[1]);
      // Bücher und Kästchen
      for (let i = 0; i < 3; i++)
        for (let j = 0, x = -l + 4; x < l - 9; j++) {
          const n = (i * 7 + j * 5 + o.w) % 5, w = 4 + (n % 3) * 1.6;
          if (n) q(x, 6 + i * 22, -t + 2, x + w, 16 + i * 22 + n * 1.3, t - 2, ROOF[(n + i) % 4][1]);
          x += w + 1;
        }
    },
  };
  /* Boden, Türrahmen, offene Tür und Lampe. Den Rest machen TEILE und das Dach */
  function stube(b, o) {
    const W = o.w / 2, D = o.h / 2, H = 1.7 * STUFE, { x, y, u, v } = o.tuer, [w] = wandFarben(o), X = x - o.x, Z = y - o.y,
      // s längs der Wand, t nach draußen
      q = (s0, y0, t0, s1, y1, t1, k) =>
        b.box(
          X + Math.min(u * t0, u * t1) + Math.min(v * s0, v * s1), y0, Z + Math.min(v * t0, v * t1) + Math.min(u * s0, u * s1),
          X + Math.max(u * t0, u * t1) + Math.max(v * s0, v * s1), y1, Z + Math.max(v * t0, v * t1) + Math.max(u * s0, u * s1), k
        );
    b.box(-W + 2, 0, -D + 2, W - 2, 1, D - 2, [HOLZ[0], null, null]);
    for (let i = -W + 14; i < W - 4; i += 14) b.box(i, 0, -D + 2, i + 1, 1.25, D - 2, [HOLZ[1], null, null]);
    b.box(-W * 0.36, 1, -D * 0.34, W * 0.36, 1.8, D * 0.34, [ROOF[(o.c + 1) % 4][1], null, null]);
    b.box(-W, H - 1, -D, W, H, D, [null, null, '#e9d3a4']);
    q(-23, 80, -12, 23, H, 0, [null, w, w]);
    for (const s of [-1, 1]) q(s > 0 ? 21 : -24, 0, -13, s > 0 ? 24 : -21, 82, 1.2, '#fff6e0');
    q(-24, 79, -13, 24, 83, 1.2, '#fff6e0');
    q(25, 2, 1.2, 66 < (u ? D : W) ? 64 : (u ? D : W) - 3, 78, 3.6, '#7a4a24'); // steht offen an der Wand
    q(-23, 0, 0, 23, 1.6, 16, '#c9a56a');
    b.e(0.7).box(-4, H - 9, -4, 4, H - 3, 4, '#ffd98a').e(0);
    b.box(-1, H - 6, -1, 1, H, 1, HOLZ[2]);
  }

  /* Haus: Wände 1,7 Stufen, Dach bis 2,6 Stufen. Der Grundriss ist genau der aus den Regeln. */
  function haus(b, o, y0) {
    const W = o.w / 2,
      D = o.h / 2,
      Hw = 1.7 * STUFE,
      Ht = 2.6 * STUFE,
      p = ROOF[o.c] || ROOF[0];
    b.push().move(o.x, y0, o.y);
    const wand = wandFarben(o);
    if (o.tuer) stube(b, o);
    else {
      // zugesperrt: ein Klotz mit Fensterläden
      b.box(-W, 0, -D, W, Hw, D, [null, wand[0], null]);
      b.box(-W - 1, 0, -D - 1, W + 1, 8, D + 1, [null, wand[1], null]);
      for (const s of [-1, 1]) b.box(-11, 40, s * D - 1.5, 11, 74, s * D + 1.5, HOLZ[1]);
    }
    if (o.st === 'lehm') {
      b.box(-W, Hw, -D, W, Hw + 10, D, [p[1], p[0], null]);
      b.box(-W + 8, Hw + 2, -D + 8, W - 8, Hw + 10.5, D - 8, [p[2], p[2], null]);
      b.box(W * 0.1, 60, D, W * 0.65, 64, D + 14, '#28c4b8');
      b.pop();
      return;
    }
    b.box(-W - 6, Hw, -D - 6, W + 6, Hw + 4, D + 6, [p[2], p[2], p[2]]);
    if (o.st === 'holz' || W < D) {
      const l = o.st === 'holz' && W >= D;
      if (W >= D) {
        b.f(p[0]).quad([-W - 6, Hw + 4, -D - 6], [W + 6, Hw + 4, -D - 6], [W + 6, Ht, 0], [-W - 6, Ht, 0], [0, 1, -1]);
        b.f(p[1]).quad([-W - 6, Hw + 4, D + 6], [W + 6, Hw + 4, D + 6], [W + 6, Ht, 0], [-W - 6, Ht, 0], [0, 1, 1]);
        b.f(wand[0])
          .tri([-W, Hw + 4, -D], [-W, Hw + 4, D], [-W, Ht - 4, 0], [-1, 0, 0])
          .tri([W, Hw + 4, -D], [W, Hw + 4, D], [W, Ht - 4, 0], [1, 0, 0]);
      } else {
        b.f(p[0]).quad([-W - 6, Hw + 4, -D - 6], [-W - 6, Hw + 4, D + 6], [0, Ht, D + 6], [0, Ht, -D - 6], [-1, 1, 0]);
        b.f(p[1]).quad([W + 6, Hw + 4, -D - 6], [W + 6, Hw + 4, D + 6], [0, Ht, D + 6], [0, Ht, -D - 6], [1, 1, 0]);
        b.f(wand[0])
          .tri([-W, Hw + 4, -D], [W, Hw + 4, -D], [0, Ht - 4, -D], [0, 0, -1])
          .tri([-W, Hw + 4, D], [W, Hw + 4, D], [0, Ht - 4, D], [0, 0, 1]);
      }
      void l;
    } else {
      const m = D;
      b.f(p[0]).quad(
        [-W - 6, Hw + 4, -D - 6],
        [W + 6, Hw + 4, -D - 6],
        [W - m + 6, Ht, 0],
        [-W + m - 6, Ht, 0],
        [0, 1, -1]
      );
      b.f(p[1]).quad(
        [-W - 6, Hw + 4, D + 6],
        [W + 6, Hw + 4, D + 6],
        [W - m + 6, Ht, 0],
        [-W + m - 6, Ht, 0],
        [0, 1, 1]
      );
      b.f(p[2]).tri([-W - 6, Hw + 4, -D - 6], [-W - 6, Hw + 4, D + 6], [-W + m - 6, Ht, 0], [-1, 1, 0]);
      b.f(p[0]).tri([W + 6, Hw + 4, -D - 6], [W + 6, Hw + 4, D + 6], [W - m + 6, Ht, 0], [1, 1, 0]);
    }
    if (o.st === 'schnee') {
      b.f('#ffffff');
      b.box(-W - 7, Hw + 3, -D - 7, W + 7, Hw + 7, D + 7, '#ffffff');
      for (let x = -W; x < W; x += 11)
        b.f('#dff3ff').tri(
          [x, Hw + 3, D + 7],
          [x + 6, Hw + 3, D + 7],
          [x + 3, Hw - 6 - (Math.abs(Math.floor(x * 7)) % 6), D + 7],
          [0, 0, 1]
        );
    }
    const cx = W * 0.3, cz = -D * 0.5;
    b.box(cx - 7, Ht - 30, cz - 7, cx + 7, Ht + 12, cz + 7, ['#3a1c16', '#b4604c', '#b4604c']);
    b.pop();
  }
  /* Kisten, Container, Heu, Zelte, Burgmauern, Thron */
  function kasten(b, o, y0) {
    const W = o.w / 2, D = o.h / 2;
    b.push().move(o.x, y0, o.y);
    if (TEILE[o.s]) TEILE[o.s](b, W, D, o);
    else if (o.s === 'cont') {
      const p = CONT[o.c] || CONT[0], H = STUFE, lang = W > D;
      b.box(-W, 0, -D, W, H, D, [p[1], p[0], p[2]]);
      for (let i = -(lang ? W : D) + 8; i < (lang ? W : D) - 4; i += 12)
        lang
          ? (b.box(i, 3, -D - 1.2, i + 5, H - 3, -D, p[1]), b.box(i, 3, D, i + 5, H - 3, D + 1.2, p[1]))
          : (b.box(-W - 1.2, 3, i, -W, H - 3, i + 5, p[1]), b.box(W, 3, i, W + 1.2, H - 3, i + 5, p[1]));
      b.box(-W - 0.5, H - 3, -D - 0.5, W + 0.5, H, D + 0.5, p[2]);
      if (lang) b.box(W, 4, -D + 4, W + 1.5, H - 4, D - 4, p[2]);
      else b.box(-W + 4, 4, D, W - 4, H - 4, D + 1.5, p[2]);
    } else if (o.s === 'heu') {
      const H = 0.5 * STUFE;
      b.box(-W, 0, -D, W, H, D, ['#f6d768', '#f0cf5a', '#b98a26']);
      for (let y = 6; y < H; y += 8) b.box(-W - 0.4, y, -D - 0.4, W + 0.4, y + 2.5, D + 0.4, '#dcb542');
      for (const x of [-W * 0.45, W * 0.4]) b.box(x - 2, 0, -D - 0.8, x + 2, H + 0.8, D + 0.8, '#c2543a');
    } else if (o.s === 'zelt') {
      const p = ZELT[o.c] || ZELT[0], H = 0.85 * STUFE, lang = W >= D;
      if (lang) {
        b.f(p[0]).quad([-W, 0, -D], [W, 0, -D], [W - 7, H, 0], [-W + 7, H, 0], [0, 1, -1]);
        b.f(p[1]).quad([-W, 0, D], [W, 0, D], [W - 7, H, 0], [-W + 7, H, 0], [0, 1, 1]);
        b.f('#2b2a40').tri([W, 0, -D * 0.62], [W, 0, D * 0.62], [W - 7, H, 0], [1, 0, 0]);
        b.f(p[1]).tri([-W, 0, -D], [-W, 0, D], [-W + 7, H, 0], [-1, 0, 0]);
      } else {
        b.f(p[0]).quad([-W, 0, -D], [-W, 0, D], [0, H, D - 7], [0, H, -D + 7], [-1, 1, 0]);
        b.f(p[1]).quad([W, 0, -D], [W, 0, D], [0, H, D - 7], [0, H, -D + 7], [1, 1, 0]);
        b.f('#2b2a40').tri([-W * 0.62, 0, D], [W * 0.62, 0, D], [0, H, D - 7], [0, 0, 1]);
        b.f(p[1]).tri([-W, 0, -D], [W, 0, -D], [0, H, -D + 7], [0, 0, -1]);
      }
    } else if (o.s === 'burg') {
      const H = 2.2 * STUFE, lang = W > D, L = lang ? W : D;
      b.box(-W, 0, -D, W, H, D, ['#b9b3d3', '#8f88ab', '#5f5879']);
      b.box(-W - 1, 0, -D - 1, W + 1, 10, D + 1, '#5f5879');
      for (let y = 22; y < H - 8; y += 24)
        lang
          ? b.box(-W - 0.6, y, -D - 0.6, W + 0.6, y + 2, D + 0.6, '#7f789b')
          : b.box(-W - 0.6, y, -D - 0.6, W + 0.6, y + 2, D + 0.6, '#7f789b');
      for (let i = -L + 4; i < L - 8; i += 24) {
        const a = i, e = Math.min(L - 2, i + 13);
        lang
          ? b.box(a, H, -D, e, H + 16, D, ['#c6c0dd', '#9e97bb', null])
          : b.box(-W, H, a, W, H + 16, e, ['#c6c0dd', '#9e97bb', null]);
      }
    } else if (o.s === 'thron') {
      const H = 1.2 * STUFE;
      b.box(-W, 0, -D, W, 22, D, ['#ffd21f', '#b97a0c', '#8a5a0c']);
      b.box(-W + 6, 22, -D + 6, W - 6, 30, D - 6, '#c8263f');
      b.box(-W, 22, -D, W, H, -D + 10, ['#ffd21f', '#b97a0c', '#b97a0c']);
      for (const s of [-1, 0, 1])
        b.f('#fff27a')
          .e(0.5)
          .ball(s * (W - 6), H + 5, -D + 5, 5, 5, 5, () => '#fff27a', 0, s + 5)
          .e(0);
    } else if (o.s === 'kiste') {
      b.box(-W, 0, -D, W, 0.45 * STUFE, D, ['#c48f4e', '#c48f4e', '#8a5a28']);
    } else if (o.s === 'holz') {
      b.box(-W, 0, -D, W, 0.55 * STUFE, D, ['#e8b676', HOLZ[0], HOLZ[2]]);
    }
    b.pop();
  }
  /* Runde Bauten: Turm, Pfeiler, Mühle, Brunnen, Lagerfeuer, Lava, Leuchtturm, Schneemann */
  function rund(b, o, y0, t = 0) {
    const r = o.r;
    b.push().move(o.x, y0, o.y);
    if (o.t === 'tower') {
      const H = (r > 30 ? 4.5 : 3.2) * STUFE;
      b.cyl(r, r * 0.92, 0, H - 30, 10, ['#8f88ab', null, null]);
      b.cyl(r * 1.08, r * 1.08, H - 34, H - 22, 10, ['#a39cc2', '#c6c0dd', '#5f5879']);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        b.box(
          Math.cos(a) * r * 0.98 - 5,
          H - 22,
          Math.sin(a) * r * 0.98 - 5,
          Math.cos(a) * r * 0.98 + 5,
          H - 10,
          Math.sin(a) * r * 0.98 + 5,
          '#c6c0dd'
        );
      }
      b.cyl(r * 0.95, 0, H - 22, H + r * 1.6, 10, '#7340e6');
      b.f('#ffd21f')
        .e(0.6)
        .ball(0, H + r * 1.6 + 5, 0, 5, 5, 5, () => '#ffd21f', 0, 7)
        .e(0);
      for (let y = 40; y < H - 40; y += 60)
        b.e(1.2)
          .box(r * 0.9, y, -4, r * 0.98, y + 12, 4, '#ffcf6b')
          .e(0);
    } else if (o.t === 'pfeiler') {
      const H = 2.5 * STUFE;
      b.cyl(r, r * 0.9, 0, H - 12, 8, ['#9a93b6', null, null]);
      b.cyl(r * 1.25, r * 1.25, H - 12, H, 8, ['#d6d0ea', '#bbb4d3', '#655e80']);
      b.e(1.6)
        .f('#ffb040')
        .ball(0, H + 8, 0, 6, 9, 6, () => '#ffcf6b', 0.2, 9)
        .e(0);
    } else if (o.t === 'mill') {
      const H = 3.2 * STUFE;
      b.cyl(r, r * 0.72, 0, H - 20, 8, ['#fff6e0', null, null]);
      b.cyl(r * 0.86, 0, H - 20, H + 26, 8, '#ff6a6e');
      b.box(r * 0.62, 0, -10, r * 0.95, 44, 10, '#7a4a24');
      b.box(r * 0.66, 90, -8, r * 0.86, 110, 8, '#5fb6f2');
    } else if (o.t === 'well') {
      const H = 0.4 * STUFE;
      b.cyl(r, r, 0, H, 12, ['#b3bcd6', null, null]);
      b.cyl(r * 0.74, r * 0.74, H - 2, H, 12, [null, '#dfe6f6', null]);
      const ring = [];
      for (let i = 0; i < 12; i++) ring.push([Math.cos((i / 12) * TAU) * r, Math.sin((i / 12) * TAU) * r]);
      for (let i = 0; i < 12; i++) {
        const a = ring[i], e = ring[(i + 1) % 12];
        b.f('#dfe6f6').quad(
          [a[0], H, a[1]],
          [e[0], H, e[1]],
          [e[0] * 0.74, H, e[1] * 0.74],
          [a[0] * 0.74, H, a[1] * 0.74],
          [0, 1, 0]
        );
      }
      b.e(0.15)
        .f('#2f9df5')
        .poly(
          [...Array(12)].map((_, i) => [
            Math.cos((i / 12) * TAU) * r * 0.74, H - 8, Math.sin((i / 12) * TAU) * r * 0.74,
          ]),
          [0, 1, 0]
        )
        .e(0);
    } else if (o.t === 'fire') {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        b.ball(
          Math.cos(a) * 15,
          3,
          Math.sin(a) * 15,
          5,
          4,
          5,
          (n, u) => (u < 0.5 ? '#8b8aa0' : '#6d6c84'),
          0.2,
          i + 11
        );
      }
      for (let i = 0; i < 3; i++)
        b.push()
          .turn(i * 2.1)
          .move(0, 4, 0)
          .tilt(0.25)
          .box(-12, -2, -2, 12, 2, 2, '#6b4422')
          .pop();
    } else if (o.t === 'lava') {
      const H = 0.25 * STUFE;
      b.cyl(r * 1.12, r * 1.06, 0, H, 12, ['#241817', '#3a2a28', null]);
      b.e(2.2)
        .f('#ff5a1a')
        .poly(
          [...Array(12)].map((_, i) => [
            Math.cos((i / 12) * TAU) * r * 0.98, H * 0.55, Math.sin((i / 12) * TAU) * r * 0.98,
          ]),
          [0, 1, 0]
        )
        .e(0);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.7, R = r * (0.3 + (i % 3) * 0.18);
        b.e(3)
          .f('#ffb040')
          .box(
            Math.cos(a) * R - 3,
            H * 0.55 + 0.2,
            Math.sin(a) * R - 3,
            Math.cos(a) * R + 3,
            H * 0.55 + 0.9,
            Math.sin(a) * R + 3,
            '#ffd060'
          )
          .e(0);
      }
    } else if (o.t === 'leucht') {
      const H = 6 * STUFE;
      for (let i = 0; i < 6; i++) {
        const y = (i * (H - 60)) / 6;
        b.cyl(r * (1 - i * 0.05), r * (1 - (i + 1) * 0.05), y, y + (H - 60) / 6, 10, [
          i % 2 ? '#e0303c' : '#ffffff', null, null,
        ]);
      }
      b.cyl(r * 0.75, r * 0.75, H - 60, H - 56, 10, ['#2a2f45', '#2a2f45', null]);
      b.e(2.5)
        .cyl(r * 0.55, r * 0.55, H - 56, H - 26, 10, ['#fff3b0', null, null])
        .e(0);
      b.cyl(r * 0.7, 0, H - 26, H, 10, '#e0303c');
    } else if (o.t === 'mann') {
      b.ball(0, 14, 0, r, 13, r, () => '#ffffff', 0.05, 3);
      b.ball(0, 36, 0, r * 0.72, 11, r * 0.72, () => '#f4f9ff', 0.05, 4);
      b.ball(0, 55, 0, r * 0.52, 9, r * 0.52, () => '#ffffff', 0.05, 5);
      b.box(r * 0.45, 53, -1.6, r * 0.45 + 12, 57, 1.6, '#ff8a1f');
      b.box(r * 0.42, 58, -5, r * 0.52, 61, -2, '#1b2340').box(r * 0.42, 58, 2, r * 0.52, 61, 5, '#1b2340');
      b.push()
        .move(0, 38, 0)
        .roll(0.9)
        .box(-1.5, 0, -1.5, 1.5, 26, 1.5, '#6b4a26')
        .pop()
        .push()
        .move(0, 38, 0)
        .roll(-0.9)
        .box(-1.5, 0, -1.5, 1.5, 26, 1.5, '#6b4a26')
        .pop();
      b.box(-r * 0.5, 62, -r * 0.5, r * 0.5, 64, r * 0.5, '#c23a4a');
      b.box(-r * 0.38, 64, -r * 0.38, r * 0.38, 74, r * 0.38, '#c23a4a');
    } else if (o.t === 'rock') {
    }
    void t;
    b.pop();
  }
  /* Brücke und Steg: Holzplanken STEG über dem Boden */
  function planken(b, P, h) {
    const [a, c, d, e] = P, L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(2, Math.round(L / 14));
    for (let i = 0; i < n; i++) {
      const u = i / n,
        v = (i + 0.85) / n,
        A = [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u],
        Bq = [a[0] + (c[0] - a[0]) * v, a[1] + (c[1] - a[1]) * v],
        Dq = [e[0] + (d[0] - e[0]) * v, e[1] + (d[1] - e[1]) * v],
        Eq = [e[0] + (d[0] - e[0]) * u, e[1] + (d[1] - e[1]) * u];
      b.prism([A, Bq, Dq, Eq], h - 5, h, [i % 2 ? '#9a6230' : '#8a5426', i % 2 ? '#c48a4a' : '#b77a3c', '#6b4422']);
    }
    for (const [p, q] of [[a, c], [e, d]]) {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(2, Math.round(l / 60));
      for (let i = 0; i <= n; i++) {
        const x = p[0] + ((q[0] - p[0]) * i) / n, z = p[1] + ((q[1] - p[1]) * i) / n;
        b.box(x - 3, -20, z - 3, x + 3, h + 22, z + 3, '#6b4422');
      }
      const nx = q[1] - p[1], nz = -(q[0] - p[0]), k = Math.hypot(nx, nz);
      b.f('#c48a4a')
        .quad(
          [p[0], h + 18, p[1]],
          [q[0], h + 18, q[1]],
          [q[0], h + 22, q[1]],
          [p[0], h + 22, p[1]],
          [nx / k, 0, nz / k]
        )
        .quad(
          [p[0], h + 18, p[1]],
          [q[0], h + 18, q[1]],
          [q[0], h + 22, q[1]],
          [p[0], h + 22, p[1]],
          [-nx / k, 0, -nz / k]
        );
    }
  }
  return { haus, kasten, rund, planken };
})();
