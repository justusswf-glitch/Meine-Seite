'use strict';
/* „Stellung halten“: Brocken vom Himmel. Asteroid, Kugelblitz, Lavabombe, Eis und Trümmer.
   Läuft nur im Browser. */
BF.brocken = (() => {
  const { sm, NT, rn, fbm, grat, pixel, mix, zieh, leucht } = BF.malen;

  /* ---------- Brocken vom Himmel: 0 Asteroid, 1 Kugelblitz, 2 Lavabombe, 3 Eis, 4 kleine Lavabombe, 5 Trümmer
     ---------- */
  const st = new Map();
  function brockenBild(a, f) {
    const key = a + '-' + (f & 3);
    let c = st.get(key);
    if (c) return c;
    const R = zufall(a * 97 + (f & 3) * 13 + 5),
      N = 11,
      form = Array.from({ length: N }, () => 0.74 + R() * 0.26),
      A = [
        ['#a08a78', '#3a2e2a'], 0, ['#4a3630', '#130c0c'], ['#f0fbff', '#5f9fc4'], ['#4a3630', '#130c0c'],
        ['#8b98a6', '#232c36'],
      ][a].map(rgbAus),
      s = (f & 3) * 40 + a * 9;
    c = pixel(96, 96, 1, (x, y, p) => {
      const X = (x - 48) / 46,
        Y = (y - 48) / 46,
        e = Math.hypot(X, Y),
        w = (Math.atan2(Y, X) / TAU + 1) * N,
        i = Math.floor(w),
        k = w - i,
        r = lerp(form[i % N], form[(i + 1) % N], a === 5 ? k : sm(0, 1, k));
      if (e > r) {
        p[3] = 0;
        return;
      }
      const n = grat(X * 1.7 + s, Y * 1.7 + s, 4), n2 = grat(X * 1.7 + s + 0.12, Y * 1.7 + s + 0.1, 4);
      let l = 0.5 - (X + Y) * 0.3 + (n - n2) * 2 + (rn(x * 0.8, y * 0.8) - 0.5) * 0.16;
      if (a === 5) l += Math.floor((x + y * 0.3) / 14) % 2 ? 0.1 : -0.08;
      mix(p, A[1], A[0], clamp(l, 0, 1));
      if (a === 2 || a === 4) {
        const g = Math.abs(fbm(X * 2.2 + s, Y * 2.2, 4) - 0.5);
        if (g < 0.05) {
          zieh(p, [255, 110, 20], 1 - (g / 0.05) * 0.5);
          if (g < 0.02) zieh(p, [255, 236, 150], 0.9);
        }
      }
      if (a === 3 && n > 0.62) zieh(p, [255, 255, 255], 0.6);
      p[3] = 255 * clamp((r - e) * 46, 0, 1);
    });
    st.set(key, c);
    return c;
  }
  function brocken(c, o, t) {
    c.save();
    c.translate(o.x, o.y);
    const a = o.a || 0, r = o.r;
    if (a === 1) {
      c.globalCompositeOperation = 'lighter';
      leucht(c, '#6fb8ff', 0, 0, r * 2.6);
      leucht(c, '#c7f3ff', 0, 0, r * (1.25 + (calm ? 0 : 0.12 * Math.sin(t * 17))));
      c.strokeStyle = '#e6fbff';
      c.lineWidth = 1.6;
      for (let i = 0; i < 5; i++) {
        let w = i * 1.257 + (calm ? 0 : Math.floor(t * 14) * 1.7), x = Math.cos(w) * r * 0.5, y = Math.sin(w) * r * 0.5;
        c.beginPath();
        c.moveTo(x, y);
        for (let j = 1; j < 4; j++) {
          w += (NT[(Math.floor(t * 14) * 37 + i * 11 + j) & 65535] - 0.5) * 1.1;
          c.lineTo(Math.cos(w) * r * (0.5 + j * 0.32), Math.sin(w) * r * (0.5 + j * 0.32));
        }
        c.stroke();
      }
      c.restore();
      return;
    }
    const v = o.vy + (o.gr || 0) * 0.8, w = Math.atan2(v, o.vx || 0);
    c.globalCompositeOperation = 'lighter';
    if (a === 0 || a === 2 || a === 4) {
      c.save();
      c.rotate(w);
      const L = r * (a ? 3.4 : 2.6);
      for (let i = 0; i < 4; i++)
        leucht(
          c,
          a ? '#ff6a1f' : '#ff9a5c',
          -L * 0.28 * i,
          Math.sin(t * 21 + i) * r * 0.12,
          r * (1.25 - i * 0.22),
          r * (1.1 - i * 0.2)
        );
      c.restore();
    } else if (a === 3) leucht(c, '#8fd6ff', 0, 0, r * 1.6);
    c.globalCompositeOperation = 'source-over';
    c.rotate((o.f % 7) + t * (a === 5 ? 0.35 : 0.9) * (o.f & 1 ? 1 : -1));
    c.drawImage(brockenBild(a, o.f || 0), -r * 1.08, -r * 1.08, r * 2.16, r * 2.16);
    c.restore();
  }
  return { brocken };
})();
