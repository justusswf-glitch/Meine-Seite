'use strict';
/* „Stellung halten“: Werkzeug zum Malen. Rauschen, Bilder Punkt für Punkt, Farben mischen, Licht.
   Läuft nur im Browser. */
BF.malen = (() => {
  const hx = s => {
      const n = parseInt(s.slice(1), 16);
      return [n >> 16, (n >> 8) & 255, n & 255];
    },
    sm = (a, b, v) => {
      v = clamp((v - a) / (b - a), 0, 1);
      return v * v * (3 - 2 * v);
    };
  const neu = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  };

  /* ---------- Rauschen: rn glatt, fbm in mehreren Größen übereinander, grat mit scharfen Kämmen wie Fels ---------- */
  const NT = (() => {
    const R = zufall(90210), a = new Float32Array(65536);
    for (let i = 0; i < 65536; i++) a[i] = R();
    return a;
  })();
  function rn(x, y) {
    const X = Math.floor(x), Y = Math.floor(y);
    let u = x - X, v = y - Y;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const a = (Y & 255) << 8,
      b = ((Y + 1) & 255) << 8,
      p = X & 255,
      q = (X + 1) & 255,
      m = NT[a + p] + (NT[a + q] - NT[a + p]) * u;
    return m + (NT[b + p] + (NT[b + q] - NT[b + p]) * u - m) * v;
  }
  function fbm(x, y, o) {
    let s = 0, a = 0.5, n = 0;
    while (o--) {
      s += a * rn(x, y);
      n += a;
      a *= 0.5;
      x = x * 2.03 + 17.13;
      y = y * 2.03 + 9.71;
    }
    return s / n;
  }
  function grat(x, y, o) {
    let s = 0, a = 0.5, n = 0;
    while (o--) {
      const r = 1 - Math.abs(2 * rn(x, y) - 1);
      s += a * r * r;
      n += a;
      a *= 0.5;
      const X = x * 1.9 + y * 0.62 + 11.3;
      y = y * 1.9 - x * 0.62 + 5.9;
      x = X;
    }
    return s / n;
  }

  /* Bild Punkt für Punkt: f(x,y,p,i) schreibt Rot, Grün, Blau, Deckkraft nach p. x,y in Weltmaßen, i ist die Spalte. q:
     Punkte je Maß */
  function pixel(w, h, q, f) {
    const c = neu(w * q, h * q),
      x = c.getContext('2d'),
      d = x.createImageData(c.width, c.height),
      D = d.data,
      p = [0, 0, 0, 0];
    let k = 0;
    for (let j = 0; j < c.height; j++)
      for (let i = 0; i < c.width; i++) {
        p[3] = 255;
        f(i / q, j / q, p, i);
        D[k++] = p[0];
        D[k++] = p[1];
        D[k++] = p[2];
        D[k++] = p[3];
      }
    x.putImageData(d, 0, 0);
    return c;
  }
  const mix = (p, a, b, t) => {
    p[0] = a[0] + (b[0] - a[0]) * t;
    p[1] = a[1] + (b[1] - a[1]) * t;
    p[2] = a[2] + (b[2] - a[2]) * t;
  };
  const zieh = (p, b, t) => {
    p[0] += (b[0] - p[0]) * t;
    p[1] += (b[1] - p[1]) * t;
    p[2] += (b[2] - p[2]) * t;
  };
  const legt = (c, b, w, h, x = 0, y = 0) => c.drawImage(b, x, y, w, h);
  /* Weicher Lichtfleck in einer Farbe, für Triebwerke, Feuer und Leuchten */
  const lf = new Map();
  function licht(f) {
    let c = lf.get(f);
    if (!c) {
      c = neu(64, 64);
      const x = c.getContext('2d'), s = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      s.addColorStop(0, '#fff');
      s.addColorStop(0.22, f);
      s.addColorStop(0.55, f + '55');
      s.addColorStop(1, f + '00');
      x.fillStyle = s;
      x.fillRect(0, 0, 64, 64);
      lf.set(f, c);
    }
    return c;
  }
  const leucht = (c, f, x, y, r, r2 = r) => c.drawImage(licht(f), x - r, y - r2, 2 * r, 2 * r2);

  const kr = i => NT[(i * 389) & 65535]; // feste Zufallszahl zu Nummer i
  return { hx, sm, neu, NT, rn, fbm, grat, pixel, mix, zieh, legt, leucht, kr };
})();
