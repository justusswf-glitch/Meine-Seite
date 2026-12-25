'use strict';
/* „Stellung halten“: Startmenü mit Karten und Fähigkeiten, dazu die Vorführung im Hintergrund.
   Läuft nur im Browser. */
BF.menue = (() => {
  const { KARTEN, FAEH } = BF.werte;
  const { neuG, neuTu, sockel, winkel } = BF.stand;
  const { spawn } = BF.gegner;
  const { feuer } = BF.geschuetz;
  const { schritt } = BF.wellen;
  const { rest } = BF.tag;
  const { vorschau } = BF.karten;
  const { vorab } = BF.klang;
  const { szene, resize } = BF.landschaft;
  const { msgLeer } = BF.anzeige;
  const { effekte } = BF.effekte;
  const { kGew, fWahl } = BF.runde;

  let demoT = 0;

  /* Karte und Fähigkeit aussuchen. Die kleinen Bilder malt der Browser nach und nach, damit das Menü sofort da ist. */
  const kText = () => {
    const i = kGew(), r = S.rec.bf && S.rec.bf.k && S.rec.bf.k[i];
    return i < 0
      ? 'Jede Runde eine andere Karte. Ab Welle 4 und 8 verändert sie sich.'
      : KARTEN[i].t + (r ? ` Dein Rekord hier: ${num(r)}.` : '');
  };
  const kartenWahl = () =>
    `<div class="bfk" role="group" aria-label="Karte">${[-1, ...KARTEN.keys()].map(i => `<button type="button" data-act="bk" data-i="${i}" aria-pressed="${kGew() === i}">${i < 0 ? '<i aria-hidden="true">?</i>' : `<img data-k="${i}" alt="" width="104" height="58">`}<span>${i < 0 ? 'Zufall' : KARTEN[i].n}</span></button>`).join('')}</div><p class="klein" id="bfKt" aria-live="polite">${kText()}</p>`;
  const faehWahl = () =>
    `<div class="bff" role="group" aria-label="Fähigkeit">${FAEH.map((f, i) => `<button type="button" data-act="bf" data-i="${i}" aria-pressed="${fWahl() === i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${f.icon}"/></svg><span>${f.n}</span></button>`).join('')}</div><p class="klein" id="bfFt" aria-live="polite">${fText()}</p>`;
  const fText = () => {
    const f = FAEH[fWahl()];
    return `${f.t} Lädt ${f.cd} Sekunden.`;
  };
  function bilderLaden() {
    const b = $('menu').querySelector('img[data-k]:not([src])');
    if (!b) return;
    b.src = vorschau(+b.dataset.k);
    setTimeout(bilderLaden, 0);
  }
  function aussuchen(a, el) {
    const i = +el.dataset.i;
    if (a === 'bk') {
      S.bfK = i;
      put('bfKt', kText());
      if (BF.g && BF.g.demo && !BF.on && i >= 0) {
        BF.g.karte = i;
        szene(i, 0, true);
      }
    } else {
      S.bfF = i;
      put('bfFt', fText());
    }
    save();
    el.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el));
    // schon bereit: der Server erfährt den neuen Wunsch
    const d = BF.truppD;
    if (d && d.ps[d.du] && d.ps[d.du][3]) Netz.sag(['bereit', 1, S.lvl.bf, fWahl(), kGew()]);
  }
  function idleInit() {
    BF.on = null;
    BF.ziel = null;
    BF.rail = null;
    BF.fire = false;
    BF.fx = [];
    BF.tx = [];
    msgLeer();
    BF.g = neuG({
      demo: true, karte: kGew() < 0 ? irnd(0, KARTEN.length - 1) : kGew(), seed: neueSaat(), Rh: zufall(neueSaat()),
    });
    BF.g.tu = [neuTu(0)];
    resize(true);
    setTimeout(bilderLaden, 60);
    vorab(kGew());
    for (let i = 0; i < 3; i++) spawn('scout').x = rnd(0, BF.W);
    spawn('fighter');
  }
  let restT = 0;
  function idle(dt) {
    const { g, aim } = BF;
    BF.t += dt;
    BF.shake = Math.max(0, BF.shake - dt);
    if (!g || !g.demo) {
      effekte(dt);
      return;
    }
    if (g.en.length < 4 && Math.random() < dt * 0.8) spawn(Math.random() < 0.3 ? 'fighter' : 'scout');
    demoT += dt;
    const u = g.tu[0],
      e = g.en.find(e => e.z > 0.5 && e.x > 30 && e.x < BF.W - 30);
    if (e) {
      aim.x = lerp(aim.x, e.x + (e.vx || 0) * 0.1, dt * 3);
      aim.y = lerp(aim.y, e.y, dt * 3);
    }
    u.a = winkel(sockel(0), aim.x, aim.y);
    u.feuer = false;
    if (e && demoT > 0.5 && dist(aim, e) < 30) {
      demoT = 0;
      feuer(u, g.uhr, u.a);
    }
    schritt(dt);
    effekte(dt);
    if ((restT -= dt) < 0) {
      restT = 5;
      if ($('bfRest')) put('bfRest', rest());
    }
  }
  const HINT = () =>
    ST.touch
      ? '<p class="keys"><span>Finger ziehen: zielen und feuern</span><span>Railgun: Knopf antippen, dann aufs Ziel drücken und loslassen</span></p>'
      : hint([
          ['Maus', 'zielen'], ['Halten', 'feuern'], ['Q', 'Railgun'], ['R', 'kühlen'], ['E', 'EMP'], ['C', 'Fähigkeit'],
          ['F', 'Verstärkung'],
        ]);
  return { kartenWahl, faehWahl, bilderLaden, aussuchen, idleInit, idle, HINT };
})();
