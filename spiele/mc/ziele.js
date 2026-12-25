'use strict';
/* „Meine Kraft“: die Ziele oben links. Die ersten elf bis zu den Kristallen zählen für die Bestzeit.
   Läuft nur im Browser. */
MC.ziele = (() => {
  const { GLUT } = MC.werte;
  const { ID, STAMM, BRETT } = MC.bloecke;
  const { MOB } = MC.tiere;

  const ALT = 'was-justus-zockt-welt',
    LISTE = 'was-justus-zockt-welten',
    OKEY = 'was-justus-zockt-online',
    NEULAND = 'was-justus-zockt-neuland',
    HERZEN = 10,
    LUFT = 15,
    HOCH = -38,
    ARTEN = Object.keys(MOB);
  const frei = () => MC.g.mode === 'kreativ',
    txt = s =>
      String(s || '')
        .normalize('NFC')
        .replace(/[^\p{L}\p{N} _.,!?-]/gu, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 24);

  /* ---------- Ziele: die ersten elf bis zu den Kristallen zählen für die Bestzeit ---------- */
  const got = (...l) => l.reduce((a, n) => a + (MC.g.got[n] || 0), 0),
    nahe = n => MC.inventar.stationen().has(n);
  const GOAL = [
      ['Fälle einen Baum: 3 Stämme', () => got(...STAMM) >= 3],
      ['Inventar: Bretter herstellen', () => got(...BRETT) >= 4],
      ['Bau eine Werkbank und stell sie auf', () => nahe(ID.werkbank)],
      ['Werkbank: Holzspitzhacke bauen', () => MC.g.wz.pick >= 1],
      ['Sammle 8 Steine', () => got(3) >= 8],
      ['Werkbank: Steinspitzhacke bauen', () => MC.g.wz.pick >= 2],
      ['Finde Kohle und bau Fackeln', () => got(11) >= 1],
      ['Finde 4 Eisenerz', () => got(9) >= 4],
      ['Bau einen Ofen und schmilz Eisen', () => got(ID.eisen) >= 1],
      ['Werkbank: Eisenspitzhacke bauen', () => MC.g.wz.pick >= 3],
      ['Finde 3 Kristalle tief im Schiefer', () => got(10) >= 3],
      ['Finde einen Diamanten', () => got(ID.diamant) >= 1],
      ['Bau einen Amboss und eine Diamantspitzhacke', () => MC.g.wz.pick >= 4],
      ['Grab dich bis in die Unterwelt', () => MC.g.p.y > GLUT + 3],
      ['Besiege eine Lohe', () => got(ID.rute) >= 1 || (MC.g.bes.lohe || 0) > 0],
      ['Schmilz antiken Schrott zu Netherit', () => got(ID.netherit) >= 1],
      ['Bau einen Wächteraltar und tippe ihn in der Unterwelt an', () => (MC.g.bes.ruf || 0) > 0],
      ['Besiege den Wächter', () => (MC.g.bes.waechter || 0) > 0],
      ['Verzaubere ein Werkzeug am Zaubertisch', () => MC.fortschritte.tat('zauber') > 0],
      ['Bau Enderaugen und finde mit ihnen die Festung', () => MC.fortschritte.tat('o_feste') > 0],
      ['Setz Augen in die Rahmen und geh durch das Endportal', () => MC.fortschritte.tat('ende') > 0],
      ['Besiege den Enderdrachen', () => (MC.g.bes.drache || 0) > 0],
    ],
    ERSTE = 11;
  return { ALT, LISTE, OKEY, NEULAND, HERZEN, LUFT, HOCH, ARTEN, frei, txt, GOAL, ERSTE };
})();
