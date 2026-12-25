'use strict';
/* „Meine Kraft“: Tageslicht und Lampen.
   Läuft auch auf dem Server. */
MC.licht = (() => {
  const { ENDM } = MC.werte;
  const { B } = MC.bloecke;
  const { at, dach } = MC.welt;

  /* Himmel und Lampen für einen Ausschnitt */
  function licht(x0, y0, w, h) {
    const S = new Uint8Array(w * h), L = new Uint8Array(w * h), D = new Uint8Array(w * h), q = [], u = [];
    for (let i = 0; i < w; i++) {
      const o = dach(x0 + i);
      for (let j = 0; j < h; j++) {
        const y = y0 + j, k = j * w + i, n = y < 0 ? 0 : at(x0 + i, y), b = n && B[n];
        D[k] = !n || b.soft ? 1 : b.klar || b.halb || b.tor ? 2 : 4;
        if (b && b.l) {
          L[k] = b.l;
          u.push(k);
        }
        if (y < o) {
          S[k] = 15;
          if (
            y >= o - 1 ||
            j === h - 1 ||
            i === 0 ||
            i === w - 1 ||
            y < dach(x0 + i - 1) !== y < dach(x0 + i + 1) ||
            y >= dach(x0 + i + 1) ||
            y >= dach(x0 + i - 1)
          )
            q.push(k);
        }
      }
    }
    for (const [A, Q] of [[S, q], [L, u]])
      for (let i = 0; i < Q.length; i++) {
        const k = Q[i], v = A[k], x = k % w;
        if (v < 2) continue;
        for (let r = 0; r < 4; r++) {
          if ((r === 0 && x === w - 1) || (r === 1 && !x)) continue;
          const n = k + (r === 0 ? 1 : r === 1 ? -1 : r === 2 ? w : -w);
          if (n < 0 || n >= w * h) continue;
          const nv = v - D[n];
          if (nv > A[n]) {
            A[n] = nv;
            Q.push(n);
          }
        }
      }
    return { x0, y0, w, h, S, L };
  }
  const sun = () => clamp(Math.sin(MC.g.day * TAU) * 2.2 + 0.75, 0.16, 1);
  const tag = x => (x > ENDM ? 0.5 : sun()); // im Ende ist es immer gleich dämmrig
  const lum = (x, y) => {
    const f = MC.g.li, i = f ? x - f.x0 : -1, j = f ? y - f.y0 : -1;
    if (y < 0) return tag(x);
    if (i < 0 || j < 0 || i >= f.w || j >= f.h) return y < dach(x) ? tag(x) : 0;
    const k = j * f.w + i;
    return Math.max((f.S[k] / 15) * tag(x), f.L[k] / 15);
  };
  /* Helligkeit an einer Stelle, auch ohne vorbereiteten Ausschnitt */
  const hell = (x, y) => {
    if (y < 0) return tag(x);
    const f = licht(x - 14, y - 14, 29, 29), k = 14 * 29 + 14;
    return Math.max((f.S[k] / 15) * tag(x), f.L[k] / 15);
  };
  return { licht, sun, lum, hell };
})();
