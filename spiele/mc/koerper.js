'use strict';
/* „Meine Kraft“: woran man stößt und wie man läuft, springt, klettert und schwimmt.
   Läuft auch auf dem Server. */
MC.koerper = (() => {
  const { WEIT, ENDX, ENDM, ENDB, GRENZE } = MC.werte;
  const { B } = MC.bloecke;
  const { hoehe } = MC.oberflaeche;
  const { at, fest } = MC.welt;

  const hits = (x, y, W = 0.3, H = 1.75, tier) => {
    for (let Y = Math.floor(y - H); Y <= Math.floor(y - 0.001); Y++)
      for (let X = Math.floor(x - W); X <= Math.floor(x + W - 0.001); X++) if (fest(X, Y, tier)) return true;
    return false;
  };
  /* Auf Laub kann man stehen, aber auch hindurchlaufen. Zählt nur der oberste Block. */
  const trag = (X, Y) => {
    const a = B[at(X, Y)], c = B[at(X, Y - 1)];
    return a && a.halb && !(c && (c.halb || !c.soft));
  };
  function body(p, dt, W, H, tier, runter) {
    const alt = Math.floor(p.y - 0.001);
    p.y += p.vy * dt;
    p.gr = false;
    // bei vielen Bildern je Sekunde sinkt man je Bild weniger, als hits() merkt: Der Boden zählt schon knapp darüber
    const fuss = p.vy > 0 ? p.y + 0.002 : p.y;
    if (hits(p.x, fuss, W, H, tier)) {
      if (p.vy > 0) {
        p.y = Math.floor(fuss - 0.001);
        for (let i = 0; i < 3 && hits(p.x, p.y, W, H, tier); i++) p.y--;
        p.gr = true;
      } else {
        p.y = Math.ceil(p.y - H) + H + 0.001;
      }
      p.fall = p.vy;
      p.vy = 0;
    } else if (p.vy > 0 && !runter) {
      const Y = Math.floor(fuss - 0.001);
      if (Y > alt)
        for (let X = Math.floor(p.x - W); X <= Math.floor(p.x + W - 0.001); X++)
          if (trag(X, Y)) {
            p.y = Y;
            p.fall = p.vy;
            p.vy = 0;
            p.gr = true;
            break;
          }
    }
    const ox = p.x;
    p.x = p.x > ENDM ? clamp(p.x + p.vx * dt, ENDX - ENDB, GRENZE) : clamp(p.x + p.vx * dt, -WEIT, WEIT);
    if (hits(p.x, p.y, W, H, tier)) {
      p.x = ox;
      p.wall = true;
    } else p.wall = false;
  }
  const steht = (p, x, y) => x + 1 > p.x - 0.3 && x < p.x + 0.3 && y + 1 > p.y - 1.75 && y < p.y;
  /* Online bleibt der Startplatz, wie er ist: Über einem Schacht fiele jeder Neue immer wieder in den Tod */
  const tabu = (x, y) => {
    const q = hoehe(0);
    return x >= -1 && x <= 1 && y >= q - 3 && y <= q;
  };
  return { hits, body, steht, tabu };
})();
