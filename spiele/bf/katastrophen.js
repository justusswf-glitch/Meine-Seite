'use strict';
/* „Stellung halten“: Sturm, Vulkan, Sonnenwind und was sonst über eine Karte hereinbricht, dazu die Wirkung der
   Fähigkeiten.
   Läuft nur im Browser. */
BF.katastrophen = (() => {
  const { FAEH } = BF.werte;
  const { sockel } = BF.stand;
  const { wirbelX } = BF.treffer;
  const { wacht } = BF.faehigkeiten;
  const { leucht, kr } = BF.malen;
  const { flieger } = BF.flugkoerper;
  const { vorn } = BF.wetter;
  const { puls, kreis, linie, hell } = BF.schiffe;

  /* Ein Blitz von oben, gezackt */
  function zacken(c, x, y, y2, s) {
    c.strokeStyle = '#e8f2ff';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 0; y < y2; i++) {
      x += (kr(s + i) - 0.5) * 62;
      y += 16 + kr(s + i + 40) * 30;
      c.lineTo(x, y);
      if (i === 4) {
        c.lineTo(x + 46, y + 38);
        c.moveTo(x, y);
      }
    }
    c.stroke();
  }
  /* Katastrophen hinter den Gegnern: Gewitter, Vulkan, Lawine, Wirbelsturm. x,y laufen über die sichtbare Fläche */
  function katHinten(c, ev) {
    const { t, VW, VH } = BF;
    if (ev === 'blitz' || ev === 'tornado') {
      c.fillStyle = '#070c1670';
      c.fillRect(0, 0, VW, VH);
      if (BF.SZ.ka !== 1) vorn(c, 4, 1, t, VW, VH, 1.6);
      const s = Math.floor(t * 1.6), u = t * 1.6 - s;
      if (ev === 'blitz' && !calm && kr(s * 7) > 0.45 && u < 0.22) {
        c.fillStyle = '#dcecff';
        c.globalAlpha = 0.16 * (1 - u / 0.22);
        c.fillRect(0, 0, VW, VH);
        c.globalAlpha = 1 - u / 0.22;
        hell(c, () => zacken(c, VW * (0.1 + 0.8 * kr(s * 3 + 1)), 0, VH * 0.6, s * 17));
        c.globalAlpha = 1;
      }
    }
    if (ev === 'vulkan') {
      const y = BF.oy + BF.H * 0.42;
      hell(c, () => {
        leucht(c, '#ff5a1f', VW / 2, y, 230 + 16 * puls(5), 200);
        for (let i = 0; i < 16; i++) {
          const u = (t * 0.9 + kr(i)) % 1, a = (kr(i + 30) - 0.5) * 2;
          c.globalAlpha = 1 - u;
          leucht(
            c,
            '#ffb03a',
            VW / 2 + a * 150 * u,
            y - u * (1.35 - u) * 230 * (0.5 + kr(i + 60) * 0.7),
            8 * (1 - u * 0.5)
          );
        }
      });
      c.globalAlpha = 1;
    }
    if (ev === 'lawine') {
      for (let i = 0; i < 44; i++) {
        const l = i % 2 ? 1 : -1,
          u = (t * (0.2 + 0.12 * kr(i)) + kr(i + 9)) % 1,
          x = VW / 2 + l * (VW * 0.56 - u * VW * 0.42 * (0.5 + kr(i + 4) * 0.6)),
          y = VH * 0.36 + u * u * (VH * 0.5) + kr(i + 2) * 30,
          r = 26 + 58 * u;
        c.globalAlpha = Math.sin(u * Math.PI) * 0.34;
        leucht(c, '#e4f1fb', x, y, r, r * 0.72);
      }
      c.globalAlpha = 1;
    }
  }
  function wirbel(c, G) {
    const { t, H } = BF;
    // Wirbelsturm in Weltkoordinaten, genau dort, wo er in den Regeln steht
    const x0 = wirbelX(),
      sch = y => (Math.sin(BF.t * 2.2 + ((BF.H - 72 - y) / (BF.H * 0.82)) * 5) * 9 * (BF.H - 72 - y)) / (BF.H * 0.82),
      weit = y => (20 + (BF.H - y) * 0.07) * 1.15,
      ys = [];
    for (let y = H - 72; y > H * 0.12; y -= 14) ys.push(y);
    const v = c.createLinearGradient(x0 - 70, 0, x0 + 70, 0);
    v.addColorStop(0, '#8f7f6600');
    v.addColorStop(0.25, '#a8947099');
    v.addColorStop(0.45, '#d9c6a0b8');
    v.addColorStop(0.7, '#6f6250b0');
    v.addColorStop(1, '#5b504200');
    c.fillStyle = v;
    c.beginPath();
    ys.forEach(y => c.lineTo(x0 + sch(y) - weit(y), y));
    ys.reverse().forEach(y => c.lineTo(x0 + sch(y) + weit(y), y));
    c.fill();
    for (let i = 0; i < 46; i++) {
      const u = i / 45,
        y = H - 72 - u * (H * 0.82),
        b = 20 + (H - y) * 0.07 + 14 * u,
        x = x0 + Math.sin(t * 2.2 + u * 5) * 9 * u;
      c.globalAlpha = 0.62 - 0.2 * u;
      leucht(
        c,
        ['#c9b48e', '#6f675e', '#a3947c'][i % 3],
        x + Math.sin(t * 9 + i * 1.9) * b * 0.4,
        y,
        b * (1.35 + u * u * 1.1),
        19
      );
    }
    for (let i = 0; i < 14; i++) {
      const a = t * 2.4 + i * 0.45;
      c.globalAlpha = 0.4;
      leucht(c, '#a08e74', x0 + Math.cos(a) * 62, H - 74 + Math.sin(a) * 9, 46, 20);
    }
    c.strokeStyle = '#efe3cc';
    c.lineWidth = 2;
    for (let i = 0; i < 13; i++) {
      const u = (i / 13 + t * 0.13) % 1, y = H - 76 - u * H * 0.78, b = 20 + (H - y) * 0.07;
      c.globalAlpha = 0.45 * Math.sin(u * Math.PI);
      c.beginPath();
      c.ellipse(x0 + Math.sin(t * 2.2 + u * 5) * 9 * u, y, b * 1.12, 7, 0, t * 7 + i, t * 7 + i + 3.4);
      c.stroke();
    }
    for (let i = 0; i < 18; i++) {
      const a = t * (3 + kr(i) * 3) + i, u = kr(i + 50), y = H - 72 - u * H * 0.6, b = 34 + (H - y) * 0.09;
      c.globalAlpha = 0.8;
      c.fillStyle = '#5b5046';
      c.fillRect(x0 + Math.cos(a) * b, y + Math.sin(a) * 8, 4 + 3 * kr(i + 3), 3);
    }
    c.globalAlpha = 1;
  }
  /* Katastrophen über allem: Sand, Sonne, Gravitationswelle, Staub beim Beben */
  function katVorn(c, G, ev) {
    const { t, VW, VH } = BF;
    if (ev === 'sand') {
      const l = Math.sign(G.wind) || 1;
      c.fillStyle = '#c98f4a38';
      c.fillRect(0, 0, VW, VH);
      for (let i = 0; i < (calm ? 14 : 36); i++) {
        const x =
          ((((kr(i) * (VW + 400) + l * t * (420 + 300 * kr(i + 3))) % (VW + 400)) + VW + 400) % (VW + 400)) - 200,
          y = VH * kr(i + 70);
        c.globalAlpha = 0.1 + 0.14 * kr(i + 8);
        leucht(c, '#e2b070', x, y, 90 + 130 * kr(i + 5), 12 + 26 * kr(i + 6));
      }
      c.strokeStyle = '#ffe6b8';
      c.lineWidth = 1.3;
      c.globalAlpha = 0.3;
      c.beginPath();
      for (let i = 0; i < (calm ? 20 : 70); i++) {
        const x =
          ((((kr(i + 200) * (VW + 80) + l * t * (700 + 500 * kr(i + 4))) % (VW + 80)) + VW + 80) % (VW + 80)) - 40,
          y = VH * kr(i + 300);
        c.moveTo(x, y);
        c.lineTo(x + l * (18 + 26 * kr(i)), y + 2);
      }
      c.stroke();
      c.globalAlpha = 1;
    }
    if (ev === 'sonne') {
      hell(c, () => {
        c.globalAlpha = 0.75 + 0.12 * puls(2.4);
        leucht(c, '#ffb03a', VW * 0.82, VH * 0.04, VW * 0.62, VH * 0.8);
        c.globalAlpha = 0.4 + 0.2 * puls(5.1);
        for (let i = 0; i < 4; i++)
          leucht(c, ['#ff7a3a', '#ffd36b'][i & 1], VW * (0.82 - i * 0.17), VH * (0.04 + i * 0.16), 24 + i * 14);
      });
      c.globalAlpha = 1;
      c.fillStyle = '#ff8a2f14';
      c.fillRect(0, 0, VW, VH);
    }
    if (ev === 'gravi') {
      c.strokeStyle = '#b9a6ff';
      for (let i = 0; i < 6; i++) {
        const u = ((calm ? 0.5 : t * 0.22) + i / 6) % 1;
        c.globalAlpha = 0.34 * Math.sin(u * Math.PI);
        c.lineWidth = 2 + 9 * u;
        c.beginPath();
        c.ellipse(VW / 2, VH * 0.32, u * VW * 0.72, u * VH * 0.6, 0, 0, TAU);
        c.stroke();
      }
      c.globalAlpha = 1;
      c.fillStyle = '#5a3cc81a';
      c.fillRect(0, 0, VW, VH);
    }
    if (ev === 'beben') {
      for (let i = 0; i < 16; i++) {
        const u = (t * 0.7 + kr(i)) % 1;
        c.globalAlpha = 0.3 * (1 - u);
        leucht(
          c,
          ['#d8e6ea', '#d9a868', '#6a5552', '#8fa07a', '#8b98a6', '#8b98a6'][BF.SZ.ka],
          VW * kr(i + 20),
          VH - 46 - u * 70,
          34 + 46 * u,
          16 + 26 * u
        );
      }
      c.globalAlpha = 1;
    }
  }
  /* Was die Fähigkeiten zeigen */
  function wirkBild(c, G) {
    const { W, H, oy } = BF;
    for (const w of G.wirk) {
      const s = sockel(w.u.seat);
      if (w.k === 0)
        w.ids.forEach((id, i) => {
          const p = (w.t - i * 0.09) / 0.5;
          if (p < 0 || p > 1) return;
          const e = G.en.find(e => e.id === id),
            z = (w.z = w.z || []);
          if (e) z[i] = [e.x, e.y];
          if (!z[i]) return;
          const [X, Y] = z[i],
            l = i % 2 ? 1 : -1,
            bx = s.x + l * (70 + i * 16),
            by = s.y - 190,
            P = q => [
              (1 - q) * (1 - q) * s.x + 2 * q * (1 - q) * bx + q * q * X,
              (1 - q) * (1 - q) * (s.y - 30) + 2 * q * (1 - q) * by + q * q * Y,
            ],
            [x, y] = P(p),
            [x2, y2] = P(Math.max(0, p - 0.06));
          hell(c, () => {
            for (let j = 0; j < 5; j++) {
              const [a, b] = P(Math.max(0, p - j * 0.045));
              c.globalAlpha = 0.8 - j * 0.15;
              leucht(c, '#ff9a3c', a, b, 11 - j * 1.4);
            }
          });
          c.save();
          c.translate(x, y);
          c.rotate(Math.atan2(y - y2, x - x2));
          c.fillStyle = '#e6eef0';
          c.beginPath();
          c.moveTo(9, 0);
          c.quadraticCurveTo(4, -4, -7, -3);
          c.lineTo(-7, 3);
          c.quadraticCurveTo(4, 4, 9, 0);
          c.fill();
          c.fillStyle = '#ff6a2d';
          c.fillRect(-9, -4, 4, 8);
          c.restore();
        });
      if (w.k === 2) {
        const an = w.t > 0.7, x = w.x;
        hell(c, () => {
          if (!an) {
            c.strokeStyle = '#ffd36b';
            c.globalAlpha = 0.4 + 0.4 * puls(30);
            c.lineWidth = 2;
            linie(c, x, -oy, x, H - 60);
            c.beginPath();
            c.ellipse(x, H - 60, 46 * (1.6 - w.t), 11 * (1.6 - w.t), 0, 0, TAU);
            c.stroke();
            return;
          }
          const b = 38 * Math.min(1, (w.t - 0.7) * 8) * Math.min(1, (2 - w.t) * 5 + 0.05),
            gr = c.createLinearGradient(x - b, 0, x + b, 0);
          gr.addColorStop(0, '#ffb03a00');
          gr.addColorStop(0.3, '#ffb03aaa');
          gr.addColorStop(0.5, '#fffbe8');
          gr.addColorStop(0.7, '#ffb03aaa');
          gr.addColorStop(1, '#ffb03a00');
          c.fillStyle = gr;
          c.fillRect(x - b, -oy, 2 * b, H + oy - 56);
          leucht(c, '#ffd36b', x, H - 60, 120 + 10 * puls(26), 44);
        });
        if (an) BF.shake = Math.max(BF.shake, 0.12);
      }
      if (w.k === 3)
        for (const i of [0, 1]) {
          const q = wacht(w, i);
          c.save();
          c.globalAlpha = Math.min(1, w.t * 2, (FAEH[3].d - w.t) * 2);
          c.translate(q.x, q.y);
          flieger(c, 'wacht', BF.k * ST.dpr, BF.t);
          c.restore();
        }
      if (w.k === 5) {
        const r = Math.min(1, w.t * 3) * (1 + 0.08 * puls(7));
        c.save();
        c.translate(w.x, w.y);
        hell(c, () => {
          leucht(c, '#8a5cff', 0, 0, 150 * r, 104 * r);
          c.lineWidth = 3;
          for (let i = 0; i < 9; i++) {
            const u = (((i / 9 - w.t * 0.9) % 1) + 1) % 1;
            c.strokeStyle = i % 2 ? '#c7b3ff' : '#ffb27a';
            c.globalAlpha = 0.75 * (1 - u);
            c.beginPath();
            c.ellipse(0, 0, (30 + 130 * u) * r, (18 + 70 * u) * r, 0.35, w.t * 6 + i, w.t * 6 + i + 2.2);
            c.stroke();
          }
        });
        kreis(c, 0, 0, 27 * r, '#020108');
        c.strokeStyle = '#fff0dc';
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(0, 0, 27 * r, 0, TAU);
        c.stroke();
        c.restore();
      }
    }
    if (G.kup > 0) {
      const rx = Math.min(W * 0.6, 440);
      hell(c, () => {
        c.strokeStyle = '#ffd36b';
        c.globalAlpha = 0.65 + 0.25 * puls(9);
        c.lineWidth = 5;
        c.beginPath();
        c.ellipse(W / 2, H + 30, rx, 190, 0, Math.PI, TAU);
        c.stroke();
        c.lineWidth = 1.4;
        for (let i = 1; i < 9; i++) {
          c.globalAlpha = 0.3 + 0.2 * puls(6, i);
          c.beginPath();
          c.ellipse(W / 2, H + 30, (rx * i) / 9, 190, 0, Math.PI, TAU);
          c.stroke();
        }
        c.fillStyle = '#ffd36b';
        c.globalAlpha = 0.1;
        c.beginPath();
        c.ellipse(W / 2, H + 30, rx, 190, 0, Math.PI, TAU);
        c.fill();
      });
    }
  }
  return { zacken, katHinten, wirbel, katVorn, wirkBild };
})();
