'use strict';
/* „Meine Kraft“: Blöcke lesen und setzen.
   Läuft auch auf dem Server. */
MC.welt = (() => {
  const { CW, WY, SEE, BODEN, GLUT, ENDM } = MC.werte;
  const { B, ID } = MC.bloecke;
  const { n2, hoelle } = MC.oberflaeche;
  const { erzeuge } = MC.erzeugen;

  /* dach: oberster Block einer Spalte, der kein Licht durchlässt */
  const dicht = n => n > 0 && !B[n].soft && !B[n].klar && !B[n].halb && !B[n].tor;
  function dachNeu(c, i) {
    let y = 0, kr = false;
    for (; y < WY; y++) {
      const n = c.m[y * CW + i], q = n && B[n];
      if (q && q.stamm && kr) continue;
      if (n && dicht(n) && !q.kappe) break;
      kr = !!(q && (q.halb || q.kappe));
    }
    c.dach[i] = y;
  }

  /* ---------- Zugriff ---------- */
  let zx = NaN,
    zc = null,
    zg = null; // zuletzt benutztes Stück
  function stueck(cx) {
    const { g } = MC;
    if (cx === zx && zg === g) return zc;
    let c = g.ch.get(cx);
    if (!c) {
      if (g.warte && !g.warte(cx)) return null;
      c = erzeuge(cx);
      g.ch.set(cx, c);
    }
    c.t = ++g.nr;
    zx = cx;
    zc = c;
    zg = g;
    return c;
  }
  /* Ein Stück wegwerfen, ohne cx alle. Beim nächsten Zugriff entsteht es neu, mit allem Gebauten aus g.e */
  function wegwerfen(cx) {
    const { g } = MC;
    if (cx === undefined) g.ch.clear();
    else g.ch.delete(cx);
    zg = null;
  }
  /* Nur so viele Stücke im Speicher behalten. Was gebaut wurde, steht in g.e und geht dabei nicht verloren. */
  function raeume(max) {
    const { g } = MC;
    if (g.ch.size <= max) return;
    const l = [...g.ch].sort((a, b) => a[1].t - b[1].t);
    for (const [cx] of l.slice(0, g.ch.size - max)) wegwerfen(cx);
  }
  const cxVon = x => Math.floor(x / CW),
    at = (x, y) => {
      if (y >= WY) return x > ENDM ? 0 : 12;
      if (y < 0) return 0;
      const cx = Math.floor(x / CW), c = stueck(cx);
      return c ? c.m[y * CW + x - cx * CW] : 12;
    };
  // online rechnet nur der Server weiter
  const set = (x, y, n) => {
    const { g } = MC;
    if (y < 0 || y >= WY - 2) return;
    const cx = cxVon(x), c = stueck(cx), i = x - cx * CW, k = y * CW + i;
    let e = g.e.get(cx);
    if (!e) g.e.set(cx, (e = new Map()));
    if (!e.has(k)) g.en++;
    if (c && (n === ID.spawner || c.m[k] === ID.spawner)) {
      c.kaefig = c.kaefig.filter(q => q[0] !== x || q[1] !== y);
      if (n === ID.spawner) c.kaefig.push([x, y]);
    }
    e.set(k, n);
    g.dirty = true;
    g.relight = true;
    if (c) {
      c.m[k] = n;
      dachNeu(c, i);
    }
    if (!g.warte) MC.fluss.wecke(x, y);
  };
  const oben = x => {
      const cx = cxVon(x), c = stueck(cx);
      return c ? c.top[x - cx * CW] : BODEN;
    },
    dach = x => {
      const cx = cxVon(x), c = stueck(cx);
      return c ? c.dach[x - cx * CW] : BODEN;
    };
  /* In welcher Landschaft ist man? Tief unten ist es immer eine Unterwelt, in Höhlen zählt die Höhle. */
  const biom = (x, y = 0) => {
    const cx = cxVon(x), i = x - cx * CW;
    if (x < ENDM) {
      if (y > GLUT) return hoelle(x);
      if (y > SEE + 8 && y > oben(x) + 14) {
        const h = n2(MC.g.s + 38, x / 60, y / 40);
        if (h > 0.38) return 27;
        if (h < -0.42) return 28;
        if (y > 150 && h > 0.12 && h < 0.24) return 29;
      }
    }
    const c = stueck(cx);
    return c ? c.bi[i] : 0;
  };
  /* An lebenden Bäumen läuft man vorbei. Ein Stamm ohne Laub darüber ist eine Wand wie jede andere. */
  const krone = (x, y) => {
    for (let i = 1; i < 24; i++) {
      const q = B[at(x, y - i)];
      if (!q || !q.stamm) return !!(q && (q.halb || q.kappe));
    }
    return false;
  };
  const fest = (x, y, tier) => {
      const n = at(x, y);
      if (!n) return false;
      const q = B[n];
      return !q.soft && !q.halb && (!q.tor || !!tier) && !(q.stamm && krone(x, y));
    },
    solid = (x, y) => {
      const n = at(x, y);
      return n > 0 && !B[n].soft;
    };
  const fluessig = (x, y) => {
    const q = B[at(x, y)];
    return (q && (q.fl ? at(x, y) : q.nass ? ID.wasser : 0)) || 0;
  };
  return { dachNeu, stueck, wegwerfen, raeume, cxVon, at, set, oben, dach, biom, fest, solid, fluessig };
})();
