'use strict';
/* Was alle Räume des Spielservers brauchen: wer da ist, senden, Eingaben prüfen, zählen.
   Jede Datei der Räume hat ihren Namensraum unter SV, er heißt wie die Datei. Läuft nur auf dem Server. */
const SV = {};
SV.leitung = (() => {
  const leute = new Map(),
    UNFUG = new Error('Unfug'),
    C = 100; // C: Orte reisen als ganze Zahlen, 100 = ein Feld
  const uhr = () => wirt.zeit() / 1000,
    rund = T => Math.round(T * 1000) / 1000;
  const sag = (p, ...m) => wirt.sende(p.nr, JSON.stringify(m)),
    alle = (ps, m, ausser) => {
      const s = JSON.stringify(m);
      for (const p of ps) if (p !== ausser) wirt.sende(p.nr, s);
    };
  const ganz = (v, a, b) => {
    if (!Number.isInteger(v) || v < a || v > b) throw UNFUG;
    return v;
  };
  /* Gleiche Namen bekommen eine Nummer */
  const eigen = (n, ps) => {
    const da = new Set([...ps].map(p => p.name.toLowerCase()));
    let m = n, i = 2;
    while (da.has(m.toLowerCase())) m = n.slice(0, 12) + ' ' + i++;
    return m;
  };
  /* Ergebnisse für angemeldete Spieler: der Server zählt selbst, konten.js trägt ein */
  const zaehle = (p, s, r) => {
    if (p && p.konto && typeof konten !== 'undefined') konten.online(p.konto.id, s, r);
  };
  /* Vorrat: kurze Schübe gehen, auf Dauer nur r pro Sekunde. r ändert sich beim Laufen mit dem Tempo */
  const vorrat = (max, proS) => ({
    v: max,
    t: uhr(),
    r: proS,
    auf() {
      const j = uhr();
      this.v = Math.min(max, this.v + (j - this.t) * this.r);
      this.t = j;
    },
    kann(n = 1) {
      this.auf();
      return this.v >= n;
    },
    nimm(n = 1) {
      if (!this.kann(n)) return false;
      this.v -= n;
      return true;
    },
  });
  /* Die erste Farbe, die noch keiner hat */
  const farbe = ps => {
    const da = [...ps].map(p => p.c);
    let c = 0;
    while (c < 11 && da.includes(c)) c++;
    return c;
  };
  return { leute, UNFUG, C, uhr, rund, sag, alle, ganz, eigen, farbe, zaehle, vorrat };
})();
