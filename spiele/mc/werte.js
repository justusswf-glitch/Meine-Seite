'use strict';
/* „Meine Kraft“: die Maße der Welt und worauf sich Seite und Server einigen. Dazu MC: Darin trägt sich jede Datei aus
   spiele/mc/ mit ihrem Namen ein, und darin liegt der Stand, den sich alle teilen.
   Läuft auch auf dem Server. */
const MC = {
  g: null, // die Welt, in der gerade gespielt oder gerechnet wird
  /* Ab hier nur im Browser. t: Uhr für alles, was sich bewegt. w, h: Größe des Spielfelds, T: Bildpunkte je Block */
  t: 0,
  w: 800,
  h: 500,
  T: 48,
  skin: null, // der eigene Skin als Bild
  ptr: null, // Maus oder Finger: x, y und id
  act_: null, // was die gedrückte Taste gerade tut: mine, place oder hit
  keyb: {}, // Knöpfe am Handy, die gehalten werden
  lc: null, // Lichtfläche, ein Bildpunkt je Block
  zs: null, // zählt für Konto und Erfolge
};
MC.werte = (() => {
  // ENDX: Mitte des Endes, es liegt weit rechts in derselben Welt, ab ENDM beginnt es, EY sein Boden; TAG: Sekunden je
  // Tag, CW: Breite eines Stücks, SEE: Wasserspiegel, TIEF: ab hier Schiefer, GLUT: ab hier Unterwelt, ALTY: so viel
  // tiefer liegen Karten aus der alten Fassung
  const TAG = 480,
    CW = 32,
    WY = 256,
    SEE = 66,
    BODEN = 60,
    TIEF = 100,
    GLUT = 196,
    REACH = 4.8,
    WEIT = 1e7,
    ALTY = 45,
    ENDX = 2e7,
    ENDM = 1.5e7,
    ENDB = 1e6,
    EY = 120,
    GRENZE = ENDX + ENDB;

  /* ---------- Skins und Kopf: worauf sich Seite und Server einigen ---------- */
  /* Ein Skin reist als Base64 in Stücken zu TEIL Zeichen, höchstens MAX je Breite in Pixeln, sonst wird es bei 20
     Leuten zu viel auf einmal (Grenzen.stau im Server). Der feste Anfang steht für ein PNG mit genau 64 × 64 oder 128 ×
     128 */
  const SKIN = {
    PNG: /^iVBORw0KGgoAAAANSUhEUgAAA(?:EAAAABA|IAAAACA)[A-Za-z0-9+/]+={0,2}$/,
    MAX: { 64: 16000, 128: 24000 },
    TEIL: 1800,
    SEITE: ['justus', 'winter'], // die zwei der Seite reisen als Name, gemalt sind sie in SKINS (figuren.js)
  };
  /* So weit (in rad) hebt und senkt sich der Kopf. Er reist als ganze Zahl in FEIN-teln */
  const BLICK = { MAX: 0.87, FEIN: 20 };
  return { TAG, CW, WY, SEE, BODEN, TIEF, GLUT, REACH, WEIT, ALTY, ENDX, ENDM, ENDB, EY, GRENZE, SKIN, BLICK };
})();
