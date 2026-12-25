'use strict';
/* „Meine Kraft“: was die eigene Figur hat: Tasche, Leben, Erfahrung, Werkzeug.
   Läuft nur im Browser. */
MC.figur = (() => {
  const { B } = MC.bloecke;
  const { GR } = MC.rezepte;
  const { xpBis } = MC.zauber;
  const { setzbar } = MC.abbau;
  const { ton } = MC.klang;
  const { HERZEN, LUFT, frei } = MC.ziele;
  const { tue } = MC.fortschritte;
  const { start } = MC.speicher;

  const note = (m, ms = 2200) => {
    put('mcMsg', m);
    clearTimeout(note.t);
    note.t = setTimeout(() => put('mcMsg', ''), ms);
  };
  const have = z => (frei() ? 999 : z > 0 ? MC.g.inv[z] || 0 : GR[z].ids.reduce((a, n) => a + (MC.g.inv[n] || 0), 0));
  /* In die Leiste kommt von selbst, was man setzen, essen oder pflanzen kann */
  const leiste = n => {
    const { g } = MC;
    if (!MC.einstellungen.wahl('leiste')) return;
    const q = B[n];
    if (g.hot.includes(n) || !(setzbar(n) || q.iss || q.pflanzt || q.duengt || q.nutzt || q.setzt)) return;
    const i = g.hot.indexOf(0);
    if (i >= 0) g.hot[i] = n;
  };
  const give = (n, k = 1) => {
    const { g } = MC;
    if (frei()) return;
    g.inv[n] = (g.inv[n] || 0) + k;
    leiste(n);
    g.dirty = true;
    MC.anzeige.bar();
  };
  function take(z, k) {
    const { g } = MC;
    if (frei()) return;
    const l = z > 0 ? [z] : GR[z].ids.filter(n => g.inv[n]).sort((a, b) => g.inv[b] - g.inv[a]);
    for (const n of l) {
      const m = Math.min(k, g.inv[n] || 0);
      g.inv[n] -= m;
      k -= m;
      if (!(g.inv[n] > 0)) {
        delete g.inv[n];
        g.hot = g.hot.map(q => (q === n ? 0 : q));
      }
      if (!k) break;
    }
    g.dirty = true;
    MC.anzeige.bar();
  }
  /* n halbe und ganze Herzen, Rüstung hält etwas ab. dx: Richtung des Stoßes, art: feuer, fall, luft oder nichts */
  function ouch(dx, n = 1, art = '') {
    const { g } = MC;
    const p = g.p, v = zv('ruest');
    if (p.inv > 0 || frei()) return false;
    const ab =
      art === 'luft'
        ? 1
        : (1 - 0.14 * g.wz.ruest) *
          (1 - 0.05 * (v.schutz || 0)) *
          (art === 'feuer' ? 1 - 0.15 * (v.feuerschutz || 0) : art === 'fall' ? 1 - 0.13 * (v.federfall || 0) : 1);
    p.hp -= Math.max(0.5, Math.round(n * ab * 2) / 2);
    p.inv = 0.9;
    if (dx) {
      p.vy = -6;
      p.vx = dx * 7;
      p.kb = 0.22;
    }
    laut(art === 'feuer' ? 'verbrannt' : art === 'fall' ? 'sturz' : art === 'luft' ? 'gluck' : 'au');
    if (p.hp <= 0) {
      tue('tot');
      const s = start();
      MC.benutzen.versetze(s.x, s.y);
      Object.assign(p, { hp: HERZEN, inv: 2, luft: LUFT });
      laut('tot');
      note(
        g.heim
          ? 'Du wachst in deinem Bett auf. Deine Sachen hast du noch.'
          : 'Zurück am Start. Deine Sachen hast du noch.',
        3200
      );
    }
    MC.anzeige.hearts();
    return true;
  }
  /* ---------- Erfahrung, Portale, Eimer und andere Dinge zum Benutzen ---------- */
  const laut = (n, x = MC.g.p.x, y = MC.g.p.y - 1, z) => ton(n, x, y, z);
  function xp(n) {
    const { g } = MC;
    if (!(n > 0) || frei()) return;
    g.xp += n;
    let auf = false;
    while (g.xp >= xpBis(g.lv) && g.lv < 999) {
      g.xp -= xpBis(g.lv);
      g.lv++;
      auf = true;
    }
    if (auf && g.lv % 5 === 0) laut('stufe');
    else laut('xp');
    g.dirty = true;
    leisteXp();
  }
  const leisteXp = () => {
    const { g } = MC;
    const e = $('mcXp');
    if (!e) return;
    e.hidden = frei();
    e.firstChild.style.width = (100 * g.xp) / xpBis(g.lv) + '%';
    e.lastChild.textContent = g.lv || '';
    e.setAttribute('aria-label', 'Erfahrungsstufe ' + g.lv);
  };
  /* Welches Werkzeug zu einem Block gehört, und seine Verzauberungen */
  const wzFuer = n => ({ a: 'axt', s: 'schaufel' })[B[n].w] || 'pick',
    zv = k => MC.g.vz[k] || {};
  return { note, have, leiste, give, take, ouch, laut, xp, leisteXp, wzFuer, zv };
})();
