'use strict';
/* „Stellung halten“: Himmel, Sterne, Wolken, Planeten, Berge, Dünen, Meer, Bäume und Boden, aus denen die Karten
   bestehen.
   Läuft nur im Browser. */
BF.natur = (() => {
  const { sm, NT, rn, fbm, grat, pixel, mix, zieh } = BF.malen;

  function verlauf(c, w, h, l) {
    const s = c.createLinearGradient(0, 0, 0, h);
    l.forEach(([a, f]) => s.addColorStop(a, f));
    c.fillStyle = s;
    c.fillRect(0, 0, w, h);
  }
  function sterne(c, w, h, n, s, hell = 1) {
    const R = zufall(s);
    for (let i = 0; i < n; i++) {
      const x = R() * w, y = R() * R() * h, r = 0.4 + R() * R() * 1.3;
      c.globalAlpha = (0.25 + R() * 0.7) * hell;
      c.fillStyle = ['#fff', '#dff5f1', '#ffe9cf', '#cfe0ff'][Math.floor(R() * 4)];
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
      if (r > 1.35) {
        c.globalAlpha *= 0.16;
        c.beginPath();
        c.arc(x, y, r * 3.4, 0, TAU);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }
  /* Wolken, Nebel, Polarlicht. f: Größe, st: Streckung, ab/w: ab wann dicht, c/d: Licht und Schatten, y0..y1: Bereich
     */
  function wolken(w, h, q, o) {
    const C = rgbAus(o.c), D = rgbAus(o.d);
    return pixel(w, h, q, (x, y, p) => {
      const m = sm(o.y0, o.y0 + (o.y1 - o.y0) * 0.3, y) * (1 - sm(o.y0 + (o.y1 - o.y0) * 0.55, o.y1, y));
      if (m <= 0) {
        p[3] = 0;
        return;
      }
      const u = x * o.f + o.s,
        v = y * o.f * (o.st || 2.6) + o.s * 0.3,
        z = fbm(u * 0.6, v * 0.6 + 5, 2) * 1.6,
        n = fbm(u + z, v, 5),
        a = sm(o.ab, o.ab + (o.w || 0.3), n) * m;
      if (a <= 0) {
        p[3] = 0;
        return;
      }
      mix(p, D, C, clamp(0.45 + (n - fbm(u + z + 0.12, v + 0.2, 4)) * 4.2, 0, 1));
      p[3] = 255 * a * (o.a || 1);
    });
  }
  /* Kugel mit Streifen (Gasplanet) oder Flecken (Fels, Ozean). lx,ly: woher das Licht kommt */
  function planet(r, q, o) {
    const A = rgbAus(o.a), B = rgbAus(o.b), D = rgbAus(o.d), R = r + 4, ca = Math.cos(o.n || 0), sa = Math.sin(o.n || 0);
    return pixel(2 * R, 2 * R, q, (x, y, p) => {
      const X = (x - R) / r, Y = (y - R) / r, e = Math.sqrt(X * X + Y * Y);
      if (e > 1.02) {
        p[3] = 0;
        return;
      }
      const Z = Math.sqrt(Math.max(0, 1 - e * e)), U = X * ca + Y * sa, V = Y * ca - X * sa;
      let n;
      if (o.band) {
        const z = fbm((U * 1.7) / (0.45 + Z) + o.s, V * 5, 4);
        n = fbm(V * o.band + z * 1.3 + o.s, z * 0.8, 3);
      } else n = fbm((U * 3) / (0.6 + Z) + o.s, (V * 3) / (0.6 + Z) + 4, 5);
      mix(p, B, A, sm(0.3, 0.72, n));
      const l = X * o.lx + Y * o.ly + Z * 0.5 + 0.1;
      zieh(p, D, 1 - sm(-0.12, 0.62, l));
      if (o.rand) {
        const k = sm(0.8, 1, e) * sm(0, 0.6, l);
        zieh(p, rgbAus(o.rand), k * 0.6);
      }
      p[3] = 255 * clamp((1.004 - e) * r * q * 0.7, 0, 1);
    });
  }
  function ring(c, r, vorn, f) {
    for (let i = 0; i < 9; i++) {
      const g = 1.42 + i * 0.055;
      c.strokeStyle = f;
      c.globalAlpha = [0.2, 0.55, 0.75, 0.3, 0.65, 0.8, 0.45, 0.15, 0.35][i] * (vorn ? 1 : 0.55);
      c.lineWidth = r * 0.034;
      c.beginPath();
      c.ellipse(0, 0, r * g, r * g * 0.2, -0.3, vorn ? 0 : Math.PI, vorn ? Math.PI : TAU);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  function sonne(c, x, y, r, f, g) {
    const s = c.createRadialGradient(x, y, 0, x, y, r * 7);
    s.addColorStop(0, f);
    s.addColorStop(0.13, f);
    s.addColorStop(0.17, g + '99');
    s.addColorStop(0.45, g + '2e');
    s.addColorStop(1, g + '00');
    c.fillStyle = s;
    c.fillRect(x - r * 7, y - r * 7, r * 14, r * 14);
  }

  /* ---------- Land ---------- */
  /* Bergkette mit Licht von links oben. y: Fuß, h: Höhe, f: Breite der Gipfel, l/m/d: hell, mittel, dunkel, z: Dunst,
     sn: Schnee, tafel: abgeflacht mit Gesteinsschichten, kegel:[x,Höhe,Breite,Krater] setzt einen Vulkan hinein, lava
     0..1 */
  function kette(w, h, q, o) {
    const l = rgbAus(o.l),
      m = rgbAus(o.m),
      d = rgbAus(o.d),
      z = rgbAus(o.z),
      sn = o.sn && rgbAus(o.sn),
      ss = o.ss ? rgbAus(o.ss) : m,
      n = Math.ceil(w * q) + 1,
      Y = new Float32Array(n),
      K = o.kegel,
      glut = rgbAus('#ff7a1f'),
      weiss = rgbAus('#ffe9a8');
    for (let i = 0; i < n; i++) {
      const x = i / q;
      let b = grat(x * o.f + o.s, o.s * 1.7, 2) * 0.75 + fbm(x * o.f * 3 + o.s, 3.1, 4) * 0.3;
      if (o.tafel) b = sm(0.36, 0.47, b) * 0.62 + sm(0.6, 0.66, b) * 0.3 + fbm(x * o.f * 9, 7, 3) * 0.07;
      let y = o.y - o.h * b - (fbm(x * 0.11 + o.s, 1, 3) - 0.5) * o.h * (o.tafel ? 0.03 : 0.1);
      if (K) {
        const a = Math.abs(x - K[0]),
          v =
            K[1] * Math.pow(Math.max(0, 1 - a / K[2]), 1.55) + (fbm(x * 0.05, 2, 3) - 0.5) * 16 * (a > K[3] ? 1 : 0.3),
          t = o.y - Math.min(v, K[1] * Math.pow(1 - K[3] / K[2], 1.55) - (a < K[3] ? 6 + 4 * Math.sin(x * 0.4) : 0));
        y = Math.min(y, t);
      }
      Y[i] = y;
    }
    return pixel(w, h, q, (x, y, p, i) => {
      const t = y - Y[i];
      if (t < -1 / q) {
        p[3] = 0;
        return;
      }
      const kg = K && Math.abs(x - K[0]) < K[2] * (0.12 + ((y - (o.y - K[1])) / K[1]) * 0.9),
        sch = kg ? (x - K[0]) * (0.018 + t * 0.00004) : 0,
        u = (x + sch * t * 0.25) * o.f * 3.2 + o.s,
        v = t * o.f * (o.tafel ? 0.7 : 1.9) + o.s,
        g = grat(u, v, 5),
        g2 = grat(u + 0.075, v + 0.05, 5);
      let li = 0.47 + (g - g2) * 2.6 + (g - 0.45) * 0.5;
      if (o.tafel)
        li =
          li * 0.6 +
          0.2 +
          0.2 * Math.sin((y + fbm(x * 0.02, y * 0.03, 2) * 22) * 0.42) +
          (rn(x * 0.6, y * 0.9) - 0.5) * 0.12;
      if (kg) li += ((K[0] - x) / K[2]) * 0.32;
      li = clamp(li + (rn(x * 1.7, y * 1.7) - 0.5) * 0.1, 0, 1);
      li < 0.5 ? mix(p, d, m, li * 2) : mix(p, m, l, li * 2 - 1);
      if (sn) {
        const s = sm(0, 0.16, g * 0.75 + fbm(x * 0.05 + o.s, y * 0.05, 3) * 0.7 - 0.5 - t / (o.h * (o.sh || 0.6)));
        if (s > 0) {
          const c = clamp(0.3 + (li - 0.3) * 1.5, 0, 1);
          zieh(p, [ss[0] + (sn[0] - ss[0]) * c, ss[1] + (sn[1] - ss[1]) * c, ss[2] + (sn[2] - ss[2]) * c], s);
        }
      }
      if (K && o.lava) {
        const a = x - K[0], b = y - (o.y - K[1]);
        for (let j = 0; j < 4; j++) {
          const e = [-0.52, -0.13, 0.24, 0.62][j],
            br = 2.2 + b * 0.012,
            mi = a - (e * b * 0.86 + Math.sin(b * 0.045 + j * 2) * 7 + (fbm(b * 0.03, j * 9, 3) - 0.5) * 46),
            q2 = Math.abs(mi) / (br * (1 + (j % 2) * 0.5));
          if (q2 < 5 && b > 8 && b < K[1] * (0.45 + 0.5 * NT[j * 77] + o.lava * 0.2)) {
            const k = o.lava * (1 - sm(0.6, 1, b / (K[1] * 1.1)));
            zieh(p, glut, k * Math.max(0, 1 - q2 / 5) * 0.55);
            if (q2 < 1) zieh(p, weiss, k * (0.55 + 0.45 * rn(x * 0.3, y * 0.2)) * (1 - q2 * 0.6));
          }
        }
      }
      if (o.lava && !K) {
        const r = Math.abs(fbm(u * 1.4, v * 1.2 + 3, 4) - 0.5);
        if (r < 0.02) zieh(p, glut, o.lava * (1 - r / 0.02));
      }
      zieh(p, z, clamp((o.dz || 0.2) + sm(o.y - o.h * 0.75, o.y, y) * (o.du || 0.55), 0, 0.95));
      p[3] = 255 * clamp(t * q + 1, 0, 1);
    });
  }
  /* Dünen: sanfte Rücken, eine Seite im Licht, die andere im Schatten, dazu Rippel */
  function duenen(w, h, q, o) {
    const l = rgbAus(o.l),
      d = rgbAus(o.d),
      z = rgbAus(o.z),
      n = Math.ceil(w * q) + 3,
      Y = new Float32Array(n),
      lin = x => {
        const a = x * o.f + o.s,
          i = Math.floor(a),
          u = a - i,
          p = NT[(i & 255) + 771],
          r = NT[((i + 1) & 255) + 771],
          b = u < 0.68 ? Math.pow(u / 0.68, 1.7) : 1 - sm(0.68, 1, u);
        return o.y - o.h * (b * (0.45 + 0.55 * p) + lerp(p, r, sm(0, 1, u)) * 0.4);
      };
    for (let i = 0; i < n; i++) Y[i] = lin(i / q);
    return pixel(w, h, q, (x, y, p, i) => {
      const t = y - Y[i];
      if (t < -1 / q) {
        p[3] = 0;
        return;
      }
      const u = (x - t * 0.55) * o.f + o.s, f = u - Math.floor(u);
      let li = f < 0.68 ? 0.95 - f * 0.35 : 0.12 + (f - 0.68) * 0.6;
      li =
        li * 0.75 +
        0.12 +
        (fbm(x * 0.012 + o.s, y * 0.03, 4) - 0.5) * 0.5 +
        Math.sin(y * 0.85 + x * 0.07 + fbm(x * 0.03, y * 0.06, 3) * 13) * 0.055 +
        (rn(x * 1.9, y * 1.9) - 0.5) * 0.07;
      mix(p, d, l, clamp(li, 0, 1));
      if (t < 1.6) zieh(p, l, 0.5);
      zieh(p, z, clamp(o.dz + sm(o.y - o.h, o.y + 20, y) * o.du, 0, 0.9));
      p[3] = 255 * clamp(t * q + 1, 0, 1);
    });
  }
  /* Meer bis zum Horizont yh */
  function meer(w, h, q, yh, o) {
    const l = rgbAus(o.l), m = rgbAus(o.m), d = rgbAus(o.d), z = rgbAus(o.z);
    return pixel(w, h, q, (x, y, p) => {
      const t = (y - yh) / (h - yh);
      if (t < 0) {
        p[3] = 0;
        return;
      }
      const s = 1 / (t + 0.05),
        X = (x - w / 2) * 0.0052 * s,
        n = fbm(X * 1.2 + o.s, s * 5.2, 4),
        n2 = fbm(X * 4 + o.s, s * 17, 3),
        v = n * 0.65 + n2 * 0.5;
      v < 0.55 ? mix(p, d, m, v / 0.55) : mix(p, m, l, sm(0.55, 0.85, v));
      if (n2 > 0.66 && n > 0.5) zieh(p, l, sm(0.66, 0.76, n2) * 0.8);
      zieh(p, z, (1 - sm(0, 0.35, t)) * 0.75);
      p[3] = 255;
    });
  }
  /* Nadelbaum aus vielen einzelnen Zweigen */
  function baum(c, x, y, h, o, R) {
    const st = h * 0.022 + 1.4;
    c.fillStyle = o.st;
    c.beginPath();
    c.moveTo(x - st, y);
    c.quadraticCurveTo(x - st * 0.4, y - h * 0.5, x - 0.5, y - h);
    c.lineTo(x + 0.5, y - h);
    c.quadraticCurveTo(x + st * 0.6, y - h * 0.4, x + st * 1.5, y);
    c.fill();
    const n = Math.round(h / 4.4);
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const u = i / n,
        b = (h * 0.012 + h * 0.215 * Math.pow(u, 0.9)) * (0.72 + R() * 0.5),
        yy = y - h * 0.985 + u * h * 0.87;
      for (let j = 0; j < 7; j++) {
        // j: Zweige einer Reihe, von beiden Seiten bis nach vorn
        const s = j < 6 ? (j & 1 ? 1 : -1) * (1 - (j >> 1) * 0.3) : (R() - 0.5) * 0.5,
          L = b * (0.6 + R() * 0.5),
          hell = clamp(0.52 - s * 0.42 + (R() - 0.5) * 0.5, 0, 1);
        c.strokeStyle = hell > 0.68 ? o.h : hell > 0.36 ? o.m : o.d;
        c.lineWidth = (0.7 + R() * 1.9 * (h / 150)) * (0.45 + u * 0.75);
        const X = s * L, Y = L * (0.26 + R() * 0.22) + (1 - Math.abs(s)) * L * 0.34;
        c.beginPath();
        c.moveTo(x + (R() - 0.5) * st, yy);
        c.quadraticCurveTo(x + X * 0.6, yy + Y * 0.35, x + X, yy + Y);
        c.stroke();
      }
    }
  }
  /* Boden ganz vorn. art: schnee, sand, basalt, moos, stahl */
  function boden(w, h, q, o) {
    const l = rgbAus(o.l),
      m = rgbAus(o.m),
      d = rgbAus(o.d),
      gl = rgbAus(o.g || '#ff7a1f'),
      wei = rgbAus('#fff2b8'),
      top = x => h - 58 + (fbm(x * 0.006 + o.s, 2, 3) - 0.5) * 30;
    return pixel(w, h, q, (x, y, p) => {
      const t = y - top(x);
      if (t < -1 / q) {
        p[3] = 0;
        return;
      }
      let v;
      const fx = x * 0.02, fy = y * 0.055;
      if (o.art === 'schnee')
        v =
          0.62 +
          (fbm(fx * 0.6, fy * 1.6, 4) - fbm(fx * 0.6 + 0.12, fy * 1.6 + 0.16, 4)) * 2.4 +
          (fbm(x * 0.006, y * 0.02, 2) - 0.5) * 0.5 -
          t * 0.004;
      else if (o.art === 'sand')
        v =
          0.55 +
          Math.sin(t * 0.55 + x * 0.045 + fbm(x * 0.018, y * 0.04, 3) * 11) * 0.14 +
          (fbm(fx, fy, 4) - 0.5) * 0.6;
      else
        v =
          0.45 +
          (grat(fx * 1.1, fy * 1.1, 5) - grat(fx * 1.1 + 0.09, fy * 1.1 + 0.07, 5)) * 2.2 +
          (fbm(fx, fy, 3) - 0.5) * 0.6;
      v = clamp(v + (rn(x * 2.1, y * 2.1) - 0.5) * 0.16, 0, 1);
      v < 0.5 ? mix(p, d, m, v * 2) : mix(p, m, l, v * 2 - 1);
      if (t < 2.2) zieh(p, l, 0.45);
      if (o.glanz && NT[(Math.floor(x * 3) * 131 + Math.floor(y * 3) * 57) & 65535] > 0.9965)
        zieh(p, [255, 255, 255], 0.9);
      if (o.riss) {
        const r = Math.abs(fbm(x * 0.017 + o.s, y * 0.05, 4) - 0.5),
          b = o.riss * (0.55 + 0.45 * rn(x * 0.05, y * 0.05));
        if (r < b * 0.09) {
          zieh(p, gl, 1 - (r / (b * 0.09)) * 0.75);
          if (r < b * 0.04) zieh(p, wei, (1 - r / (b * 0.04)) * (o.kalt ? 0.45 : 0.85));
        } else zieh(p, gl, Math.max(0, 1 - r / (b * 0.3)) * 0.3);
      }
      p[3] = 255 * clamp(t * q + 1, 0, 1);
    });
  }
  return { verlauf, sterne, wolken, planet, ring, sonne, kette, duenen, meer, baum, boden };
})();
