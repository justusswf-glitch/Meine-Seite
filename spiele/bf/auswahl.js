'use strict';
/* „Stellung halten“: Verbesserung wählen, allein.
   Läuft nur im Browser. */
BF.auswahl = (() => {
  const { TAGW } = BF.werte;
  const { punkte } = BF.treffer;
  const { welle } = BF.wellen;
  const { MODI, stufe, angebot, paare, neuLos, nimm, vorschau } = BF.verbesserungen;
  const { vormalen } = BF.landschaft;
  const { msg, hudZeigen } = BF.anzeige;
  const { ton } = BF.effekte;

  let offer = [];
  const TAGN = { k: 'Kombo', r: 'Risiko' };
  const karte = (u, id, i) => {
    const m = MODI[id], z = m.art === 's' ? `Stufe ${stufe(u, m)}/5` : TAGN[m.art] || '';
    return `<button class="card ${m.art}" data-act="mod" data-i="${i}">${z ? `<em>${z}</em>` : ''}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${m.icon}"/></svg><b>${m.name}</b><span>${m.text}</span>${paare(
      u,
      id
    )
      .slice(0, 2)
      .map(([c, p, da]) => `<small class="${da ? 'da' : ''}">Mit ${p}: ${c}</small>`)
      .join('')}</button>`;
  };
  const wurfKnopf = n =>
    n > 0 ? `<button class="btn alt wurf" data-act="wurf">Neu auslosen <small>noch ${n} Mal</small></button>` : '';
  function shop() {
    const { g } = BF;
    const u = g.tu[0];
    g.phase = 'wahl';
    offer = angebot(u);
    if (!offer.length) {
      punkte(u, 300);
      welle();
      return;
    }
    hudZeigen();
    karten(u);
    ton('geschafft');
    vormalen(g.wave + 1);
  }
  const wahlTon = id => ton({ k: 'wahlK', r: 'wahlR' }[MODI[id].art] || 'wahl');
  function karten(u) {
    setMode('pick');
    menu(
      `<div class="box wide"><h2>Welle ${BF.g.wave}${BF.g.tages ? ' von ' + TAGW : ''} überstanden</h2>${BF.g.unbW ? `<p class="unb">Unberührt! +${num(BF.g.unbW)} Punkte</p>` : ''}<p>Wähl eine Verbesserung. Als Nächstes: ${vorschau(BF.g.wave + 1)}.</p><div class="cards">${offer.map((id, i) => karte(u, id, i)).join('')}</div>${wurfKnopf(u.wurf)}</div>`
    );
    $('menu').querySelector('.card').focus({ preventScroll: true });
  }
  function wuerfeln() {
    if (BF.on) {
      const s = BF.on.shop;
      if (s && !s.gew && s.wurf > 0) {
        Netz.sag(['nl', s.n]);
        ton('wurf');
      }
      return;
    }
    if (!BF.g || BF.g.phase !== 'wahl') return;
    const l = neuLos(BF.g.tu[0], offer);
    if (l) {
      offer = l;
      karten(BF.g.tu[0]);
      ton('wurf');
    }
  }
  function take(i) {
    const id = offer[i];
    if (!id || !BF.g || BF.g.phase !== 'wahl') return;
    offer = [];
    nimm(BF.g.tu[0], id);
    wahlTon(id);
    setMode('play');
    $('cv').focus({ preventScroll: true });
    welle();
    if (BF.g.tages && BF.g.wave === 2) msg('Serie für heute gesichert', 2400, 1);
  }
  return { karte, wurfKnopf, shop, wahlTon, wuerfeln, take };
})();
