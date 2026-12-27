'use strict';
/* „Letzte Insel“: der Rückstoß, für Menschen und Computer derselbe. In 3D wandert der Blick, in 2D nur der
   Schusswinkel, der Mauszeiger bleibt, wo er ist.
   Dazu, wie weit eine Waffe im Bild gerade zurückspringt oder gewechselt wird. Läuft auch auf dem Server. */
FN.rueckstoss = (() => {
  const { PAUSE, WECHSEL } = FN.werte;
  const { nach } = FN.bewegung;

  /* hin, her: Sekunden, bis der Stoß angekommen und wieder zurück ist (95 Prozent). flach: In 2D zählt nur die Seite,
     dafür so viel stärker. bild: so lange springt die Waffe im Bild zurück */
  const STOSS = { hin: 0.05, her: 0.35, flach: 2, bild: 0.12 },
    GRAD = Math.PI / 180;

  // offen: noch nicht angekommen, back: kommt noch zurück, jeweils [nach oben, zur Seite]. Gehört zur Figur e
  const lage = e => e.stoss || (e.stoss = { offen: [0, 0], back: [0, 0], zur: 0, winkel: 0 });

  /* e hat gerade mit der Waffe K geschossen. In 2D kommt alles zurück, dort zeigt die Maus, wohin es geht */
  function schuss(e, K) {
    const L = lage(e), d3 = !!FN.g.d3, weg = K.lauf && (K.lauf.find(([bis]) => e.nr < bis) || [0, 0]),
      seit = weg ? weg[1] : rnd(-1, 1) * K.seit;
    L.offen[0] += d3 ? K.hoch * GRAD : 0;
    L.offen[1] += seit * GRAD * (d3 ? 1 : STOSS.flach);
    L.zur = d3 ? K.zur : 1;
  }
  /* So weit bewegt der Rückstoß Blick oder Schusswinkel in dt. Genau ausgerechnet, also bei jeder
     Bildrate gleich */
  function takt(e, dt) {
    const L = lage(e), f = nach(3 / STOSS.hin, dt), b = nach(3 / STOSS.her, clamp(e.her - PAUSE, 0, dt));
    return L.offen.map((o, i) => {
      const hin = o * f, zur = L.back[i] * b;
      L.offen[i] -= hin;
      L.back[i] += hin * L.zur - zur;
      return hin - zur;
    });
  }
  /* Gegensteuern zählt: Was man mit der Maus selbst zurückholt, kommt nicht noch einmal zurück */
  function gegen(e, ...blick) {
    const { back } = lage(e);
    blick.forEach((v, i) => {
      if (v * back[i] < 0) back[i] = Math.sign(back[i]) * Math.max(0, Math.abs(back[i]) - Math.abs(v));
    });
  }

  // 1 gleich nach dem Schuss oder Wechsel, dann hinunter auf 0
  const klingt = (seit, d) => (seit == null ? 0 : clamp(1 - (FN.t - seit) / d, 0, 1)),
    ruck = e => klingt(e.ts, STOSS.bild),
    greift = e => klingt(e.tw, WECHSEL);
  return { lage, schuss, takt, gegen, ruck, greift };
})();
