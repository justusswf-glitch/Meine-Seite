'use strict';
/* „Meine Kraft“: Erfahrung und Verzaubern.
   Läuft auch auf dem Server. */
MC.zauber = (() => {
  const { ID, setzN } = MC.bloecke;
  const { WZ } = MC.rezepte;
  const { MOB } = MC.tiere;

  /* ---------- Erfahrung und Verzaubern ----------
     Werkzeug hat hier Stufen und geht nicht kaputt, darum gehört eine Verzauberung zur Werkzeugart und bleibt beim
     Aufrüsten.
     Je Verzauberung: Name, höchste Stufe, Werkzeug, Gewicht, ab welcher Kraft Stufe 1, Abstand je Stufe */
  const VZ = {
    effizienz: ['Effizienz|Efficiency', 5, 'pick axt schaufel', 10, 1, 10],
    behutsam: ['Behutsamkeit|Silk Touch', 1, 'pick axt schaufel', 2, 15, 0],
    glueck: ['Glück|Fortune', 3, 'pick axt schaufel', 3, 15, 9],
    schaerfe: ['Schärfe|Sharpness', 5, 'schwert', 10, 1, 9], rueckstoss: ['Rückstoß|Knockback', 2, 'schwert', 5, 5, 18],
    verbrennung: ['Verbrennung|Fire Aspect', 2, 'schwert', 3, 10, 18],
    pluendern: ['Plünderung|Looting', 3, 'schwert', 3, 15, 9],
    schwung: ['Schwungkraft|Sweeping Edge', 3, 'schwert', 3, 5, 9],
    schutz: ['Schutz|Protection', 4, 'ruest', 10, 1, 9], federfall: ['Federfall|Feather Falling', 4, 'ruest', 5, 5, 6],
    feuerschutz: ['Feuerschutz|Fire Protection', 4, 'ruest', 5, 8, 8], dornen: ['Dornen|Thorns', 3, 'ruest', 2, 10, 14],
    atmung: ['Atmung|Respiration', 3, 'ruest', 3, 8, 9],
    wasserlauf: ['Wasserläufer|Depth Strider', 3, 'ruest', 3, 8, 9],
  };
  for (const k in VZ) {
    const [s, max, wz_, gew, ab, je] = VZ[k];
    VZ[k] = setzN({ max, wz: wz_.split(' '), gew, ab, je }, s);
  }
  const FEIND = { behutsam: 'glueck', glueck: 'behutsam' }, ROEM = ['', 'I', 'II', 'III', 'IV', 'V'];
  /* So viel Erfahrung kostet der Aufstieg von Stufe l zur nächsten */
  const xpBis = l => (l < 16 ? 2 * l + 7 : l < 31 ? 5 * l - 38 : 9 * l - 158);
  const XPB = new Map(
      Object.entries({
        kohleerz: 1, kohleerzT: 1, redstoneerz: 3, redstoneerzT: 3, lapiserz: 3, lapiserzT: 3, smaragderz: 5,
        smaragderzT: 5, diamanterz: 6, diamanterzT: 6, quarzerz: 3, nethergold: 1, kristall: 3, schrott: 4, sculk: 1,
        spawner: 25,
      }).map(([k, v]) => [ID[k], v])
    ),
    xpBlock = n => XPB.get(n) || 0,
    xpTier = typ => {
      const M = MOB[typ];
      return typ === 'drache' ? 1500 : M.boss ? 120 : M.ding ? 0 : M.feind === 1 ? 5 : M.feind ? 4 : 2;
    };
  /* Drei Angebote eines Zaubertischs: braucht (Stufen, die man haben muss), l (Verzauberungen). saat bleibt, bis man
     zaubert. b: Bücherregale ringsum, höchstens 15 */
  function angebote(saat, k, b, hat) {
    const z = i =>
        MC.oberflaeche.misch(
          saat,
          i,
          [...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)
        ),
      basis = 1 + Math.floor(z(1) * 8) + (b >> 1) + Math.floor(z(2) * (b + 1)),
      M0 = [Math.max(1, Math.floor(basis / 3)), Math.floor((basis * 2) / 3) + 1, Math.max(basis, b * 2)];
    return M0.map((braucht, i) => {
      const l = [], w = Math.max(1, Math.round((braucht + 1 + z(10 + i) * 5) * (0.85 + z(20 + i) * 0.3)));
      let r = w;
      for (let n = 0; n < 4; n++) {
        const L = [];
        let G = 0;
        for (const id in VZ) {
          const V = VZ[id];
          if (!V.wz.includes(k) || l.some(q => q[0] === id || q[0] === FEIND[id]) || hat[FEIND[id]]) continue;
          let s = 0;
          while (s < V.max && w >= V.ab + V.je * s) s++;
          if (s > (hat[id] || 0)) {
            L.push([id, s]);
            G += V.gew;
          }
        }
        if (!L.length) break;
        let q = z(30 + i * 5 + n) * G;
        const e = L.find(o => (q -= VZ[o[0]].gew) < 0) || L[0];
        l.push(e);
        if (z(60 + i * 5 + n) * 50 > r + 1) break;
        r = r >> 1;
      }
      return { braucht, l };
    });
  }
  /* Prüft eine gespeicherte Liste: nur, was es gibt, höchstens die höchste Stufe */
  const vzVon = o => {
    const r = {};
    for (const [k] of WZ) {
      r[k] = {};
      const q = o && typeof o === 'object' && o[k];
      if (q && typeof q === 'object')
        for (const id in VZ)
          if (VZ[id].wz.includes(k) && Number.isInteger(q[id]) && q[id] > 0 && !r[k][FEIND[id]])
            r[k][id] = Math.min(VZ[id].max, q[id]);
    }
    return r;
  };
  const regaleUm = (x, y) => {
    let n = 0;
    for (let a = -5; a <= 5; a++) for (let c = -4; c <= 2; c++) if (MC.welt.at(x + a, y + c) === ID.regal) n++;
    return Math.min(15, n);
  };
  return { VZ, ROEM, xpBis, xpBlock, xpTier, angebote, vzVon, regaleUm };
})();
