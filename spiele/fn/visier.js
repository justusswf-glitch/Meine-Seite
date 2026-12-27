'use strict';
/* „Letzte Insel“: Fadenkreuz mit der echten Streuung, Trefferzeichen, Zielfernrohr und der Kreis beim Nachladen, in 2D
   und 3D. Nur im Browser. */
FN.visier = (() => {
  const { WP, HEIL, STUFE } = FN.werte;
  const { schrift } = FN.karte;

  /* Trefferzeichen: Farbe, Größe, Sekunden. Ein stärkeres verdrängt ein schwächeres, nie umgekehrt. Jedes hat auch eine
     eigene Form, man erkennt es ohne die Farbe */
  const ZEICHEN = {
    koerper: ['#ffffff', 9, 0.16], schild: ['#5fe0ff', 9, 0.16],
    kopf: ['#ffe500', 12, 0.24], raus: ['#ff4d6d', 15, 0.45],
  },
    RANG = Object.keys(ZEICHEN);
  /* Neues Zeichen für einen Treffer bei (x, y). true: Es ist stärker als das, was gerade zu sehen war */
  function treffer(art, x, y) {
    const { g } = FN, m = g.marke, an = m && m.l > 0;
    if (an && RANG.indexOf(m.art) > RANG.indexOf(art)) return false;
    g.marke = { art, x, y, l: ZEICHEN[art][2] };
    return !an || m.art !== art;
  }
  /* Alles doppelt: erst dunkel und breit, dann hell. So sieht man es auf Schnee und auf Lava */
  function linien(c, farbe, breit, L) {
    c.lineCap = 'round';
    for (const [f, w] of [['#0b1636cc', breit + 2.5], [farbe, breit]]) {
      c.strokeStyle = f;
      c.lineWidth = w;
      c.beginPath();
      for (const [x, y, u, v] of L) {
        c.moveTo(x, y);
        c.lineTo(u, v);
      }
      c.stroke();
    }
    c.lineCap = 'butt';
  }
  function zeichen(c, x, y) {
    const { marke: m } = FN.g;
    if (!m || m.l <= 0) return;
    const [f, r, d] = ZEICHEN[m.art], k = r * (0.75 + (0.5 * m.l) / d), i = k * 0.45, o = y - k - 4;
    // am Schild eine Raute, sonst ein Kreuz, am Kopf mit Pfeil darüber, beim Ausschalten im Kreis
    const seiten = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    if (m.art === 'schild') linien(c, f, 2.6, seiten.map(([a, b]) => [x + a * k, y, x, y + b * k]));
    else linien(c, f, r / 3.4, seiten.map(([a, b]) => [x + a * k, y + b * k, x + a * i, y + b * i]));
    if (m.art === 'kopf') linien(c, f, 3, [[x - 4, o, x, o - 4], [x, o - 4, x + 4, o]]);
    if (m.art !== 'raus') return;
    c.strokeStyle = f;
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(x, y, k * 1.35, 0, TAU);
    c.stroke();
  }
  /* Fadenkreuz bei (x, y): weite ist die Streuung in Bildpunkten, ohne sie bleibt nur der Punkt */
  function visier(c, x, y, weite) {
    const { p } = FN.g, W = p.w[p.i], o = Math.max(4, weite), u = o + 9;
    if (weite != null)
      linien(c, '#fff', 2, [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => [x + a * o, y + b * o, x + a * u, y + b * u]));
    linien(c, '#fff', 3, [[x, y, x, y]]);
    zeichen(c, x, y);
    if (!W || p.rel <= 0) return;
    c.strokeStyle = '#ffffffcc';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, y, 20, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - p.rel / (HEIL[W.k]?.zeit || WP[W.k].rel), 0, 1));
    c.stroke();
  }
  /* Zielfernrohr der Waffe K. brenn: Bildpunkte je Einheit Winkel. Die Striche unter der Mitte zeigen, wie weit die
     Kugel nach 200, 400, 600 und 800 Einheiten gesunken ist */
  function fernrohr(c, K, brenn) {
    const { w, h } = ST, x = w / 2, y = h / 2, r = Math.min(w, h) * 0.45;
    c.fillStyle = '#04070ef2';
    c.beginPath();
    c.rect(0, 0, w, h);
    c.arc(x, y, r, 0, TAU, true);
    c.fill();
    c.strokeStyle = '#0b1636';
    c.lineWidth = 6;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.stroke();
    const haar = [[x - r, y, x - 14, y], [x + 14, y, x + r, y], [x, y - r, x, y - 14], [x, y + 14, x, y + r]];
    linien(c, '#dfe9ff', 1.2, haar);
    c.textAlign = 'left';
    for (let i = 1; i < 5; i++) {
      const v = y + ((K.fall * STUFE * i * 200) / (2 * K.v ** 2)) * brenn, b = 16 - i * 2;
      if (v > y + r - 8) break;
      linien(c, '#dfe9ff', 1.2, [[x - b, v, x + b, v]]);
      schrift(c, i * 2, x + b + 6, v + 4, 12);
    }
    c.textAlign = 'center';
  }
  return { treffer, zeichen, visier, fernrohr };
})();
