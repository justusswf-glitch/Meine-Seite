'use strict';
/* „Meine Kraft“: Werkzeug zum Malen: Bilder mit 16 × 16 Punkten, Tupfen und Farbtöne.
   Läuft nur im Browser. */
MC.malen = (() => {
  function rng(s) {
    return () => (
      (s = Math.imul(s ^ (s >>> 15), 1 | s)),
      (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)),
      ((s ^ (s >>> 14)) >>> 0) / 4294967296
    );
  }
  function paint(seed, f) {
    const c = leinwand(16), x = c.getContext('2d'), r = rng(seed);
    f(
      (X, Y, k, a = 1, b = 1) => {
        x.fillStyle = k;
        x.fillRect(X, Y, a, b);
      },
      r,
      x
    );
    return c;
  }
  const speck = (p, r, cs, n, mw = 3) => {
    for (let i = 0; i < n; i++)
      p((r() * 16) | 0, (r() * 16) | 0, cs[(r() * cs.length) | 0], 1 + ((r() * mw) | 0), 1 + ((r() * 2) | 0));
  };
  /* u über 0 heller, unter 0 dunkler */
  const ton = (c, u) => {
    const z = u > 0 ? 255 : 0, a = Math.abs(u);
    return (
      '#' +
      rgbAus(c)
        .map(v =>
          Math.round(v + (z - v) * a)
            .toString(16)
            .padStart(2, '0')
        )
        .join('')
    );
  };
  return { ton, rng, paint, speck };
})();
