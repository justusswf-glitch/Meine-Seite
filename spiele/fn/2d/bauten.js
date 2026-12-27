'use strict';
/* „Letzte Insel“ in 2D: Häuser und alles Runde und Eckige, das herumsteht. */
FN.bauten = (() => {
  const { ROOF, CONT, ZELT, HOLZ, FELD } = FN.werte;
  const { off, polar } = FN.gelaende;
  const { ganz } = FN.bauen;
  const { disc, poly, rect, frac, shade, oct } = FN.zeichnen;

  function house(c, o) {
    const { x, y } = o, W = o.w / 2, H = o.h / 2, p = ROOF[o.c], z = ((Math.floor(x * 13 + y * 7) % 97) + 97) % 97;
    // Schatten nach rechts unten, zum Rand hin schwächer
    c.fillStyle = '#12204414';
    for (let i = 0; i < 4; i++) c.fillRect(x - W + 5 + i * 3, y - H + 6 + i * 3, W * 2 + i * 2, H * 2 + i * 2);
    if (o.st === 'lehm') {
      c.fillStyle = p[2];
      c.fillRect(x - W, y - H, W * 2, H * 2);
      c.fillStyle = p[0];
      c.fillRect(x - W, y - H, W * 2 - 5, H * 2 - 6);
      c.fillStyle = p[1];
      c.fillRect(x - W + 9, y - H + 9, W * 2 - 23, H * 2 - 24);
      c.strokeStyle = '#00000024';
      c.lineWidth = 1.5;
      c.beginPath();
      for (let i = x - W + 14; i < x + W - 8; i += 16) {
        c.moveTo(i, y - H);
        c.lineTo(i, y - H + 9);
      }
      c.stroke();
      c.fillStyle = '#7a4a24';
      c.fillRect(x - W + 18, y - H + 18, 20, 15);
      c.fillStyle = '#9a6230';
      c.fillRect(x - W + 20, y - H + 20, 16, 3);
      c.fillRect(x - W + 20, y - H + 26, 16, 3);
      if (H > 44) {
        disc(c, x - W * 0.42 + 10, y + H * 0.36, 10, '#8e96ad');
        disc(c, x - W * 0.42 + 9, y + H * 0.36 - 1, 8, '#d5dbea');
        disc(c, x - W * 0.42 + 7, y + H * 0.36 - 3, 3, '#ffffff');
      }
      c.fillStyle = '#28c4b8';
      c.fillRect(x + W * 0.1, y + H * 0.1, W * 0.55, H * 0.42);
      c.fillStyle = '#fff4dc';
      for (let i = 0; i < 3; i++) c.fillRect(x + W * 0.1 + i * W * 0.2, y + H * 0.1, W * 0.09, H * 0.42);
      c.strokeStyle = '#0b163650';
      c.lineWidth = 2.5;
      c.strokeRect(x - W, y - H, W * 2, H * 2);
      return;
    }
    if (o.st === 'schnee') {
      c.fillStyle = '#8a5145';
      c.fillRect(x - W - 4, y - H - 4, W * 2 + 8, H * 2 + 9);
      c.fillStyle = '#b8705f';
      c.fillRect(x - W - 4, y - H - 4, W * 2 + 4, H * 2 + 4);
    }
    const a = [x - W, y - H], b = [x + W, y - H], d = [x + W, y + H], e = [x - W, y + H];
    if (o.st === 'holz') {
      poly(c, [a, b, [x + W, y], [x - W, y]], p[0]);
      poly(c, [e, d, [x + W, y], [x - W, y]], p[2]);
      c.fillStyle = '#00000022';
      for (let i = -W + 14; i < W; i += 15) c.fillRect(x + i, y - H, 2.5, H * 2);
      c.fillStyle = '#00000014';
      for (let i = -W + 21; i < W; i += 30) c.fillRect(x + i, y - H + H * 0.4, 2, H * 0.5);
      c.fillStyle = '#0000002a';
      c.fillRect(x - W, y - 4, W * 2, 8);
      c.fillStyle = '#ffffff66';
      c.fillRect(x - W, y - 2, W * 2, 3);
    } else {
      const m = [x - W + H, y], n = [x + W - H, y];
      poly(c, [a, b, n, m], p[0]);
      poly(c, [a, m, e], p[1]);
      poly(c, [e, m, n, d], p[1]);
      poly(c, [b, d, n], p[2]);
      if (W >= H) {
        c.lineWidth = 1.6;
        c.strokeStyle = '#00000022';
        c.beginPath();
        for (let s = 9; s < H - 3; s += 9) {
          c.moveTo(x - W + s, y - H + s);
          c.lineTo(x + W - s, y - H + s);
          c.moveTo(x - W + s, y + H - s);
          c.lineTo(x + W - s, y + H - s);
          c.moveTo(x - W + s, y - H + s);
          c.lineTo(x - W + s, y + H - s);
          c.moveTo(x + W - s, y - H + s);
          c.lineTo(x + W - s, y + H - s);
        }
        c.stroke();
        c.strokeStyle = '#ffffff26';
        c.beginPath();
        for (let s = 11; s < H - 3; s += 9) {
          c.moveTo(x - W + s, y - H + s);
          c.lineTo(x + W - s, y - H + s);
        }
        c.stroke();
        c.strokeStyle = '#00000038';
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(...a);
        c.lineTo(...m);
        c.lineTo(...e);
        c.moveTo(...b);
        c.lineTo(...n);
        c.lineTo(...d);
        c.stroke();
      }
      c.strokeStyle = '#ffffff66';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(...m);
      c.lineTo(...n);
      c.stroke();
      if (z % 3 === 0 && W > H * 1.2) {
        const X = x - W * 0.25, Y = y - H * 0.66, A = W * 0.22, Bh = H * 0.3;
        rect(c, X - 2, Y - 2, A + 4, Bh + 4, '#f4efe2');
        rect(c, X, Y, A, Bh, '#5fb6f2');
        poly(c, [[X, Y + Bh], [X + A * 0.55, Y], [X + A * 0.8, Y], [X + A * 0.25, Y + Bh]], '#ffffff70');
        rect(c, X + A / 2 - 1, Y, 2, Bh, '#f4efe2');
      }
    }
    const cx = x + W * 0.3, cy = y - H * 0.62;
    rect(c, cx + 4, cy + 5, 14, 14, '#0000002e');
    rect(c, cx, cy, 14, 14, '#b4604c');
    rect(c, cx, cy, 14, 3, '#ffffff45');
    rect(c, cx + 3, cy + 4, 8, 7, '#3a1c16');
    if (o.st === 'schnee' || z % 4 === 1)
      for (let i = 0; i < 3; i++) {
        const u = frac(FN.t * 0.35 + i / 3 + x * 0.01);
        c.globalAlpha = 0.5 * (1 - u) * (1 - (o.auf || 0));
        disc(c, cx + 7 + u * 26, cy + 6 - u * 34, 4 + u * 9, '#eef5ff');
        c.globalAlpha = 1 - (o.auf || 0);
      }
    if (o.st === 'schnee') {
      c.fillStyle = '#dff3ff';
      c.beginPath();
      for (let i = x - W; i < x + W - 4; i += 11) {
        const l = 5 + (Math.abs(Math.floor(i * 7)) % 6);
        c.moveTo(i, y + H + 5);
        c.lineTo(i + 6, y + H + 5);
        c.lineTo(i + 3, y + H + 5 + l);
      }
      c.fill();
      c.strokeStyle = '#0b163650';
      c.lineWidth = 2.5;
      c.strokeRect(x - W - 4, y - H - 4, W * 2 + 8, H * 2 + 9);
    } else {
      c.strokeStyle = '#0b163650';
      c.lineWidth = 2.5;
      c.strokeRect(x - W, y - H, W * 2, H * 2);
    }
  }
  /* Boden, Teppich und Türmatte eines Hauses. Darauf stehen die Wände und Möbel aus BOX, darüber liegt das Dach */
  function stube(c, o) {
    const x = o.x - o.w / 2, y = o.y - o.h / 2, { tuer: T } = o;
    rect(c, x, y, o.w, o.h, HOLZ[0]);
    c.fillStyle = '#00000018';
    for (let i = 14; i < o.w; i += 14) c.fillRect(x + i, y, 1.6, o.h);
    rect(c, o.x - o.w * 0.2, o.y - o.h * 0.19, o.w * 0.4, o.h * 0.38, ROOF[(o.c + 1) % 4][1]);
    rect(c, o.x - o.w * 0.2 + 4, o.y - o.h * 0.19 + 4, o.w * 0.4 - 8, o.h * 0.38 - 8, '#ffffff30');
    const l = T.u ? 18 : 46, h = T.u ? 46 : 18;
    rect(c, T.x + T.u * 10 - l / 2, T.y + T.v * 10 - h / 2, l, h, '#c9a56a');
    rect(c, T.x + T.u * 10 - l / 2 + 3, T.y + T.v * 10 - h / 2 + 3, l - 6, h - 6, '#e3c48c');
  }
  const BOX = {
    wand(c, x, y, W, H, o) {
      const [k, d] = { schnee: ['#b8705f', '#8a5145'], lehm: ['#f3bd80', '#b87c3e'], holz: ['#a5653a', '#6b3d1a'] }[o.haus.st] || ['#fff6e0', '#d8c49a'];
      rect(c, x - W, y - H, W * 2, H * 2, k);
      rect(c, x - W, y + H - 4, W * 2, 4, d);
    },
    fenster(c, x, y, W, H, o) {
      BOX.wand(c, x, y, W, H, o);
      W > H ? rect(c, x - W, y - 3, W * 2, 6, '#9fdcff') : rect(c, x - 3, y - H, 6, H * 2, '#9fdcff');
    },
    bett(c, x, y, W, H, o) {
      const p = ROOF[(o.c + 2) % 4], quer = W > H;
      rect(c, x - W, y - H, W * 2, H * 2, '#fdf6e6');
      quer ? rect(c, x - W * 0.35, y - H, W * 1.35, H * 2, p[1]) : rect(c, x - W, y - H * 0.35, W * 2, H * 1.35, p[1]);
      quer ? rect(c, x - W + 3, y - H + 4, W * 0.5, H * 2 - 8, '#ffffff') : rect(c, x - W + 4, y - H + 3, W * 2 - 8, H * 0.5, '#ffffff');
    },
    tisch(c, x, y, W, H) {
      rect(c, x - W, y - H, W * 2, H * 2, HOLZ[1]);
      rect(c, x - W, y - H, W * 2, 3, '#ffffff45');
      disc(c, x + 2, y - 1, 4.5, '#28c4b8');
      disc(c, x + 2, y - 1, 2.6, '#ff6fae');
    },
    regal(c, x, y, W, H, o) {
      rect(c, x - W, y - H, W * 2, H * 2, HOLZ[2]);
      const quer = W > H, l = quer ? W : H;
      for (let i = 3 - l, j = 0; i < l - 5; i += 6, j++) {
        const k = ROOF[(j * 3 + o.w) % 4][1];
        quer ? rect(c, x + i, y - H + 3, 4.5, H * 2 - 6, k) : rect(c, x - W + 3, y + i, W * 2 - 6, 4.5, k);
      }
    },
    cont(c, x, y, W, H, o) {
      const p = CONT[o.c];
      rect(c, x - W, y - H, W * 2, H * 2, p[0]);
      c.fillStyle = p[1];
      if (W > H) for (let i = 6 - W; i < W - 4; i += 12) c.fillRect(x + i, y - H + 3, 5, H * 2 - 6);
      else for (let i = 6 - H; i < H - 4; i += 12) c.fillRect(x - W + 3, y + i, W * 2 - 6, 5);
      rect(c, x - W, y + H - 6, W * 2, 6, p[2]);
      rect(c, x - W, y - H, W * 2, 3, '#ffffff55');
    },
    heu(c, x, y, W, H) {
      rect(c, x - W, y - H, W * 2, H * 2, '#f6d768');
      for (let i = 5 - H; i < H; i += 8) rect(c, x - W, y + i, W * 2, 3, '#dcb542');
      rect(c, x - W, y + H - 5, W * 2, 5, '#b98a26');
      rect(c, x - W * 0.45, y - H, 4, H * 2, '#c2543a');
      rect(c, x + W * 0.4, y - H, 4, H * 2, '#c2543a');
    },
    holz(c, x, y, W, H) {
      const q = W > H;
      HOLZ.forEach((k, i) =>
        q
          ? rect(c, x - W, y - H + (i * H * 2) / 3, W * 2, (H * 2) / 3 - 1, k)
          : rect(c, x - W + (i * W * 2) / 3, y - H, (W * 2) / 3 - 1, H * 2, k)
      );
      for (let i = 0; i < 3; i++)
        q
          ? rect(c, x - W, y - H + (i * H * 2) / 3 + 2, 6, (H * 2) / 3 - 5, '#f3d6a2')
          : rect(c, x - W + (i * W * 2) / 3 + 2, y - H, (W * 2) / 3 - 5, 6, '#f3d6a2');
    },
    zelt(c, x, y, W, H, o) {
      const p = ZELT[o.c];
      poly(c, [[x - W, y - H], [x + W, y - H], [x + W - 7, y], [x - W + 7, y]], p[0]);
      poly(c, [[x - W, y + H], [x + W, y + H], [x + W - 7, y], [x - W + 7, y]], p[1]);
      poly(c, [[x + W, y - H * 0.62], [x + W - 15, y], [x + W, y + H * 0.62]], '#2b1c3a');
      rect(c, x - W + 7, y - 1.5, W * 2 - 14, 3, '#ffffff88');
    },
    burg(c, x, y, W, H) {
      rect(c, x - W, y - H, W * 2, H * 2, '#8f88ab');
      rect(c, x - W, y - H, W * 2, 4, '#b9b3d3');
      rect(c, x - W, y - H, 4, H * 2, '#aea7c9');
      rect(c, x - W, y + H - 6, W * 2, 6, '#5f5879');
      if (W > H)
        for (let i = 8 - W; i < W - 8; i += 24) {
          rect(c, x + i, y - H - 3, 12, 9, '#cbc5e2');
          rect(c, x + i, y + H - 9, 12, 8, '#a39bc0');
        }
      else
        for (let i = 8 - H; i < H - 8; i += 24) {
          rect(c, x - W - 3, y + i, 9, 12, '#cbc5e2');
          rect(c, x + W - 7, y + i, 9, 12, '#a39bc0');
        }
    },
    thron(c, x, y, W, H) {
      rect(c, x - W, y - H, W * 2, H * 2, '#b97a0c');
      rect(c, x - W + 4, y - H + 4, W * 2 - 8, H * 2 - 10, '#ffd21f');
      rect(c, x - W + 10, y - H + 9, W * 2 - 20, H * 2 - 20, '#c8263f');
      for (const k of [-1, 0, 1]) disc(c, x + k * (W - 5), y - H + 4, 5, '#fff27a');
    },
    kiste(c, x, y, W, H) {
      rect(c, x - W, y - H, W * 2, H * 2, '#8a5a28');
      rect(c, x - W + 3, y - H + 3, W * 2 - 6, H * 2 - 6, '#c48f4e');
      c.strokeStyle = '#8a5a28';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x - W + 3, y - H + 3);
      c.lineTo(x + W - 3, y + H - 3);
      c.moveTo(x + W - 3, y - H + 3);
      c.lineTo(x - W + 3, y + H - 3);
      c.stroke();
    },
  };
  const RND = {
    tower(c, o) {
      shade(c, o);
      oct(c, o.x, o.y, o.r, ['#c6c0dd', '#8f88ab', '#5f5879'], o.r * 0.8);
      oct(c, o.x, o.y, o.r * 0.8, ['#a67bff', '#7340e6', '#4a21a8']);
      disc(c, o.x, o.y, o.r * 0.12 + 2, '#ffd21f');
      if (o.r > 30) {
        const f = Math.sin(FN.t * 5 + o.x) * 3;
        poly(c, [[o.x, o.y - 2], [o.x + 28, o.y - 9 + f], [o.x, o.y - 17]], '#ff4d8d');
      }
    },
    pfeiler(c, o) {
      shade(c, o, 0.6);
      oct(c, o.x, o.y, o.r, ['#d6d0ea', '#9a93b6', '#655e80'], o.r * 0.6);
      disc(c, o.x, o.y, o.r * 0.62, '#bbb4d3');
    },
    mill(c, o) {
      shade(c, o, 1.3);
      oct(c, o.x, o.y, o.r, ['#fff6e0', '#e6d6b4', '#b9a47a'], o.r * 0.7);
      oct(c, o.x, o.y, o.r * 0.7, ['#ff6a6e', '#d8404d', '#a02838']);
    },
    well(c, o) {
      shade(c, o, 0.7);
      oct(c, o.x, o.y, o.r, ['#dfe6f6', '#b3bcd6', '#8089ab'], o.r * 0.74);
      disc(c, o.x, o.y, o.r * 0.74, '#2f9df5');
      c.strokeStyle = '#bfe9ff';
      c.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const u = frac(FN.t * 0.6 + i * 0.5);
        c.globalAlpha = 1 - u;
        c.beginPath();
        c.arc(o.x, o.y, 4 + u * 18, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
      }
      disc(c, o.x, o.y, 6, '#eef6ff');
    },
    fire(c, o) {
      for (let i = 0; i < 7; i++) disc(c, ...off(o.x, o.y, (i / 7) * TAU, 15), 4.5, i % 2 ? '#8b8aa0' : '#6d6c84');
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1, f = Math.sin(FN.t * 11 + i * 2) * 3;
        poly(
          c,
          [off(o.x, o.y, a, 9), off(o.x, o.y, a + 2.1, 9), [o.x + f, o.y - 15 - f]],
          ['#ff6a1f', '#ff9a2d', '#ffd24d'][i]
        );
      }
    },
    lava(c, o) {
      const { t } = FN;
      c.save();
      c.translate(o.x, o.y);
      c.save();
      c.scale(1.16, 1.16);
      c.fillStyle = '#241817';
      c.fill(o.p);
      c.restore();
      c.fillStyle = '#e8401a';
      c.fill(o.p);
      const u = Math.sin(t * 1.2 + o.x) * 0.04;
      c.save();
      c.scale(0.8 + u, 0.8 + u);
      c.fillStyle = '#ff7a1f';
      c.fill(o.p);
      c.restore();
      c.save();
      c.rotate(0.6);
      c.scale(0.5 - u, 0.5 - u);
      c.fillStyle = '#ffc13d';
      c.fill(o.p);
      c.restore();
      for (let i = 0; i < 4; i++) {
        const v = frac(t * 0.5 + i * 0.27 + o.x), [x, y] = polar(i * 1.9 + o.y, o.r * 0.55);
        c.globalAlpha = 1 - v;
        disc(c, x, y, 2 + v * o.r * 0.13, '#fff0a0');
        c.globalAlpha = 1;
      }
      c.restore();
    },
    leucht(c, o) {
      shade(c, o, 1.4);
      oct(c, o.x, o.y, o.r, ['#ffffff', '#e6ecf5', '#b9c4d6'], o.r * 0.78, 10);
      for (const k of [0.78, 0.5]) {
        c.strokeStyle = '#e0303c';
        c.lineWidth = o.r * 0.14;
        c.beginPath();
        c.arc(o.x, o.y, o.r * k, 0, TAU);
        c.stroke();
      }
      disc(c, o.x, o.y, o.r * 0.36, '#2b3550');
      disc(c, o.x, o.y, o.r * 0.24, '#ffe680');
      c.save();
      c.translate(o.x, o.y);
      c.rotate(FN.t * 1.4);
      c.globalAlpha = 0.28;
      poly(c, [[0, 0], [300, -70], [300, 70]], '#fff6b0');
      c.globalAlpha = 1;
      c.restore();
    },
    mann(c, o) {
      shade(c, o, 0.7);
      disc(c, o.x, o.y, o.r + 2, '#c9dcf2');
      disc(c, o.x - 2, o.y - 2, o.r, '#ffffff');
      disc(c, o.x + 3, o.y + 2, o.r * 0.62, '#e2edfb');
      disc(c, o.x + 2, o.y, o.r * 0.56, '#ffffff');
      poly(c, [[o.x + 4, o.y - 3], [o.x + 18, o.y + 1], [o.x + 4, o.y + 3]], '#ff8a1f');
      disc(c, o.x + 4, o.y - 6, 1.8, '#1b2340');
      disc(c, o.x + 4, o.y + 6, 1.8, '#1b2340');
    },
  };
  /* Gebautes von oben: Wand, Rampe und Boden. Je höher eine Platte liegt, desto heller ist sie und desto weiter fällt
     ihr Schatten. Eine Rampe wird nach oben hin heller, die Pfeile zeigen hinauf */
  const RISSE = [[[-30, -40], [-6, -14], [-18, 6], [8, 34]], [[44, -20], [18, 2], [30, 20], [4, 46], [-20, 40]]];
  function gebautes(c, o) {
    const W = o.w / 2, H = o.h / 2, l = FELD / 2, s = 5 + 4 * Math.max(0, o.z0), u = ganz(o);
    c.save();
    c.translate(o.x + (o.z > 0 ? 2 : 0), o.y);
    rect(c, s - W, s - H, o.w, o.h, '#12204433');
    c.rotate((o.d * TAU) / 4);
    if (o.t === 'wall') {
      rect(c, -8, -l, 16, FELD, '#c98f4f');
      rect(c, -8, -l, 5, FELD, '#e8b676');
      for (let i = -l; i < l; i += 32) rect(c, -8, i, 16, 3, '#8a5a28');
      c.scale(0.16, 1); // die Risse passen sonst nicht auf die schmale Kante
    } else {
      for (let i = 0; i < 8; i++) {
        rect(c, i * 16 - l, -l, 16, FELD, i % 2 ? '#c98f4f' : '#d39b5b');
        const hell = o.z0 * 0.03 + (o.t === 'rampe' ? i * 0.045 : 0);
        c.globalAlpha = clamp(hell, 0, 0.5);
        rect(c, i * 16 - l, -l, 16, FELD, '#fff6dc');
        c.globalAlpha = 1;
      }
      c.strokeStyle = '#8a5a28';
      c.lineWidth = 4;
      c.strokeRect(2 - l, 2 - l, FELD - 4, FELD - 4);
      if (o.t === 'rampe') pfeile(c, '#8a5a28aa');
    }
    c.strokeStyle = '#4a2c10';
    c.lineWidth = 4;
    for (const r of RISSE.slice(0, u > 0.66 ? 0 : u > 0.33 ? 1 : 2)) {
      c.beginPath();
      for (const [x, y] of r) c.lineTo(x, y);
      c.stroke();
    }
    c.restore();
  }
  function pfeile(c, f) {
    for (const x of [-26, 14]) poly(c, [[x, -26], [x + 14, 0], [x, 26], [x + 8, 26], [x + 22, 0], [x + 8, -26]], f);
  }
  /* Vorschau: blau, wenn man dort bauen darf, sonst rot */
  function vorschau(c, q, ok) {
    const f = ok ? '#28b8ff' : '#ff2d4d';
    c.save();
    c.translate(q.x, q.y);
    c.globalAlpha = 0.4;
    rect(c, -q.w / 2, -q.h / 2, q.w, q.h, f);
    c.globalAlpha = 0.9;
    c.strokeStyle = f;
    c.lineWidth = 3;
    c.strokeRect(-q.w / 2, -q.h / 2, q.w, q.h);
    c.rotate((q.d * TAU) / 4);
    if (q.t === 'rampe') pfeile(c, f);
    c.restore();
  }
  return { house, stube, BOX, RND, gebautes, vorschau };
})();
