'use strict';
/* „Stellung halten“: so sehen Gegner, Schüsse, Kapseln, Brocken und Geschütze in den Nachrichten im Koop aus.
   Läuft auch auf dem Server. */
BF.nachricht = (() => {
  const { ARTEN } = BF.werte;

  /* ---------- Koop: so sehen Gegner, Schüsse, Kapseln, Brocken und Geschütze in Nachrichten aus. Server und Browser
     nutzen dieselben Listen. ---------- */
  const R1 = v => Math.round(v),
    R2 = v => Math.round(v * 100) / 100,
    R3 = v => Math.round(v * 1000) / 1000;
  const nE = e => [
    e.id, ARTEN.indexOf(e.type), R1(e.x), R1(e.y), R2(e.z), e.hp, e.hm, e.mini ? 1 : 0, R1(e.tx || 0),
    e.cores ? e.cores.slice() : e.type === 'kreuzer' ? R2(e.u) : 0, e.cm || 0, e.ass ? 1 : 0,
    e.type === 'festung' ? R2(e.u) : 0,
  ];
  const nF = b => [
    b.id, R1(b.x0), R1(b.y0), R1(b.vx), R1(b.vy), R1(b.gr), R3(b.t0), b.bomb ? 1 : b.tor ? 2 : b.fix ? 3 : 0, R1(b.Y),
  ];
  const nK = c => [c.id, c.k, R1(c.x0), R1(c.y0), R3(c.t0)];
  const nS = s => [s.id, R1(s.x0), R1(s.y0), R1(s.vx), R1(s.vy), R3(s.t0), R1(s.r), s.f, s.a, R1(s.gr)];
  const nW = w => [w.u.seat, w.k, R1(w.x), R1(w.y), w.ids, R2(w.t)];
  /* Merkmale eines Gegners als Bits: getroffen, Tarnung sichtbar, Schild aus, Sturz zielt, Sturz stürzt, Kreuzer
     wütend, Kreuzer lädt, Hangars oder Brutkammer offen, Rückzug, Scharfschütze zielt, Sondersalve angesagt, gebremst
     oder stumm */
  const bits = e =>
    (e.hit > 0 ? 1 : 0) |
    (e.sicht > 0 ? 2 : 0) |
    (e.aus > 0 ? 4 : 0) |
    (e.ph === 1 && e.type === 'sturz' ? 8 : 0) |
    (e.ph === 2 && e.type === 'sturz' ? 16 : 0) |
    (e.wild ? 32 : 0) |
    (e.lade > 0 ? 64 : 0) |
    (e.offen ? 128 : 0) |
    (e.flucht ? 256 : 0) |
    (e.ph === 1 && e.type === 'sniper' ? 512 : 0) |
    (e.sal > 0 ? 1024 : 0) |
    (e.kalt > 0 || e.stumm > 0 ? 2048 : 0);
  const TUF = [
    'rate', 'heatK', 'dmg', 'twin', 'burst', 'gatling', 'kette', 'stoer', 'over', 'glas', 'turbo', 'kz', 'heat',
    'hotBis', 'boostBis', 'dreiBis', 'railBis', 'next', 'rq', 'score', 'kills', 'combo', 'spin', 'T', 'last', 'shots',
    'hits', 'rail', 'kap', 'pi', 'lanze', 'echo', 'kurz', 'fa', 'fk', 'fBis', 'faN',
  ];
  const tuDaten = u => [u.seat, u.aktiv ? 1 : 0, u.mods, ...TUF.map(f => (typeof u[f] === 'number' ? R3(u[f]) : u[f]))];
  function tuSetze(u, d) {
    if (!Array.isArray(d)) return u;
    u.aktiv = !!d[1];
    u.mods = d[2] && typeof d[2] === 'object' ? d[2] : {};
    TUF.forEach((f, i) => {
      if (typeof d[3 + i] === 'number') u[f] = d[3 + i];
    });
    return u;
  }
  return { nE, nF, nK, nS, nW, bits, tuDaten, tuSetze };
})();
