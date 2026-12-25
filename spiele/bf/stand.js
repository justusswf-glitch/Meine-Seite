'use strict';
/* „Stellung halten“: was zum Spielstand gehört. Neue Runde, neues Geschütz, Standplätze, Rohre, Hitze und Tempo. melde
   sagt weiter, was passiert ist.
   Läuft auch auf dem Server. */
BF.stand = (() => {
  const { RAILCD, TEMPO, STEIL, fak, kf, FAEH } = BF.werte;

  /* ---------- Spielstand: alles, was die Regeln brauchen, liegt in g. So kann der Server mehrere Spiele nebeneinander
     rechnen. ---------- */
  /* uhr: Spieluhr, für die Geschütze. tau: Uhr der Gegner, die läuft in der Zeitlupe langsamer. t: Zeit seit Beginn der
     Welle, auf der Uhr der Gegner. */
  const neuG = o => ({
    karte: 0, wind: 0, kup: 0, dop: 0, wirk: [], koenigin: 0, festung: 0, kat: 0, katM: 0, demo: false, koop: false,
    tages: false, fest: false, n: 1, lv: 1, seed: 1, tag: null, wave: 0, q: [], t: 0, tau: 0, uhr: 0, zeit: 0, rest: 0,
    tEnde: 0, boss: null, rueck: false,
    hp: 100, regen: fak(o && o.karte, 'regen', 0), slow: 1, empMax: 16 * fak(o && o.karte, 'emp'), emp: 0, schildK: 1,
    mods: {}, en: [], my: [], foe: [], kap: [], stein: [], tu: [], hilfe: null, hilfeDa: false, hilfeWeg: false,
    feldN: 0, notW: 0, ev: null, wt: 0, unb: 0, unbW: 0, zl: 0, nid: 1,
    kills: 0, shots: 0, hits: 0, score: 0, traeger: 0, kreuzer: 0, kapseln: 0, railMax: 0, gatling: 0, phase: 'kampf',
    aus: false, fertig: false, hist: [], Rh: zufall(1), ...o,
  });
  /* Ein Geschütz. Zeiten (…Bis, next, last) stehen auf der Spieluhr. Die Hitze gilt zur Zeit T. */
  const neuTu = (seat, o) => ({
    seat, a: 0, touch: false, rate: 7.5, heatK: 1, dmg: 1, twin: 0, burst: 0, gatling: 0, kette: 0, stoer: 0, over: 0,
    glas: 0, turbo: 0, kz: 0, mods: {},
    T: 0, last: -9, heat: 0, hotBis: 0, tried: false, boostBis: 0, dreiBis: 0, railBis: 0, rq: -1, next: 0, spin: 0,
    combo: 1, comboBis: 0,
    score: 0, kills: 0, shots: 0, hits: 0, rail: 0, kap: 0, aktiv: true, feuer: false, pi: 0, lanze: 0, echo: 0,
    kurz: 0, fa: 0, fk: 1, fBis: 0, faN: 0, faK: 0, ass: 0, stoerS: 0, je: {}, wurf: 1,
    ...o, // fa: Fähigkeit, je: Abschüsse je Art, wurf: so oft darf man noch neu auslosen
  });
  /* Wo die Geschütze stehen: 0 in der Mitte, 1 und 2 auf den Bunkern links und rechts. l ist die Rohrlänge. */
  const sockel = s =>
    s === 0
      ? { x: BF.W / 2, y: BF.H - 46, l: 84 }
      : s === 1
        ? { x: BF.W / 2 - Math.min(190, BF.W * 0.33) - 4, y: BF.H - 54, l: 56 }
        : { x: BF.W / 2 + Math.min(205, BF.W * 0.34) + 4, y: BF.H - 54, l: 56 };
  const winkel = (s, x, y) => clamp(Math.atan2(x - s.x, s.y - y), -STEIL, STEIL);
  /* Das Fadenkreuz geht über alles, was man sieht, auch neben der festen Spielwelt */
  const ziele = (x, y) => {
    const { ox, aim } = BF;
    aim.x = clamp(x, 10 - ox, BF.VW - ox - 10);
    aim.y = clamp(y, 10 - BF.oy, BF.H - 72);
  };
  const muendung = (u, a = u.a) => {
    const s = sockel(u.seat);
    return { a, x: s.x + Math.sin(a) * s.l, y: s.y - Math.cos(a) * s.l };
  };
  // Zeitlupe: Gegner und ihre Schüsse laufen langsamer
  const zf = () =>
    !BF.g
      ? 1
      : BF.g.zl > 0
        ? 0.4
        : BF.g.ev === 'gravi' && BF.g.phase === 'kampf'
          ? 0.75 + 0.25 * Math.sin(BF.g.uhr * 1.3)
          : 1;
  const HOT = u => (u.glas ? 5 : 2.5),
    RATE = u => Math.min(TEMPO, u.rate * (u.gatling ? 1 + u.spin : 1) * (lv(u, 'wut') && BF.g.hp < 50 ? 1.5 : 1)),
    HITZE = u =>
      0.062 *
      Math.max(0.3, u.heatK) *
      (u.gatling ? 0.75 : 1) *
      (u.over ? 2 : 1) *
      kf('heiz') *
      (jetztEv('sonne') ? 1.3 : 1),
    RCD = u => RAILCD * (u.turbo ? 2 : 1) * (lv(u, 'spann') ? 0.7 : 1) * kf('rail'),
    FCD = u => FAEH[u.fa].cd * u.fk;
  const jetztEv = n => BF.g.ev === n && BF.g.phase === 'kampf';

  /* ---------- Ereignisse, Druck und Menge ---------- */
  /* Die Regeln malen nichts und spielen keinen Ton, sie melden nur, was passiert. Im Browser zeigt es zeige, auf dem
     Server ist funk gesetzt und macht Nachrichten an alle im Trupp daraus. */
  const melde = (art, ...was) => {
    const { funk, zeige } = BF;
    if (funk) funk(art, ...was);
    else if (zeige[art]) zeige[art](...was);
  };
  const druck = () => (1 + BF.g.wave * 0.06 + Math.max(0, BF.g.wave - 6) * 0.13) * (BF.g.koop ? 1.2 : 1);
  /* Koop ist mit Absicht schwerer als allein: mehr, zähere und schneller schießende Gegner, neue Arten zwei Wellen
     früher (siehe plan in wellen.js).
     Ab Welle 10 werden Gegner überall Welle für Welle zäher, sonst hält ein voll ausgebautes Geschütz ewig. Gemessen
     mit bt/mensch.sh. */
  const MENGE = () => (BF.g.koop ? 1.4 + 0.9 * (BF.g.n - 1) : 1),
    ZAEH = () => (BF.g.koop ? 1.45 + 0.85 * (BF.g.n - 1) : 1) * (1 + Math.max(0, BF.g.wave - 9) * 0.12);
  const lv = (u, id) => u.mods[id] || 0,
    lb = id => BF.g.mods[id] || 0;
  /* Was man gerade sieht: im Koop die Runde vom Server, sonst die eigene */
  const zuSehen = () => (BF.on ? BF.on.g : BF.g),
    meinTu = () => (BF.on ? BF.on.u : BF.g && BF.g.tu[0]);
  return {
    neuG, neuTu, sockel, winkel, ziele, muendung, zf, HOT, RATE, HITZE, RCD, FCD, jetztEv, melde, druck, MENGE, ZAEH,
    lv, lb, zuSehen, meinTu,
  };
})();
