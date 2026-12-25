'use strict';
/* „Stellung halten“: Start, Ende und Bericht einer Runde allein, dazu der Schritt im Browser.
   Läuft nur im Browser. */
BF.runde = (() => {
  const { TAGW, STEIL, gross, KARTEN, akt, FAEH } = BF.werte;
  const { neuG, neuTu, sockel, winkel, ziele, zuSehen } = BF.stand;
  const { welle, schritt } = BF.wellen;
  const { heute, tagStand, rest, tage, zahlen, tagKarte } = BF.tag;
  const { resize } = BF.landschaft;
  const { msg, msgSchritt, msgLeer, hudZeigen } = BF.anzeige;
  const { ton, effekte, boom } = BF.effekte;
  const { wackel } = BF.bild;
  const { shop } = BF.auswahl;

  function tagPanel() {
    const T = tagStand();
    return `<section class="tagp"><h3>Tages-Einsatz</h3><p>${TAGW} Wellen auf Veteran, heute für alle gleich. Spiel jeden Tag mindestens bis Welle 2, dann wächst deine Serie.</p><p class="klein">Karte heute: ${KARTEN[tagKarte(saatAus('bf-tag-' + heute()))].n}</p>
  <dl><div><dt>Serie</dt><dd>${tage(T.serie)}</dd></div><div><dt>Heute</dt><dd>${T.fertig ? 'geschafft' : T.gesichert ? 'gesichert' : 'offen'}</dd></div><div><dt>Bestes heute</dt><dd>${T.best ? num(T.best) : '–'}</dd></div></dl>
  <p class="klein" id="bfRest">${rest()}</p><button class="btn" data-act="tag">Tages-Einsatz starten</button></section>`;
  }
  /* Was die Musik wissen muss (siehe start in klang.js) */
  const musik = () =>
    BF.klang.start(() => {
      const G = zuSehen();
      return {
        ka: G.karte, ak: akt(G.wave), w: G.wave, ph: G.phase, boss: !!G.boss && G.en.some(gross), hp: G.hp,
        en: G.en.length, zl: G.zl, ev: G.ev,
      };
    });
  /* Neue Runde. art: 'tag' für den Tages-Einsatz, 'koop' wenn der Server sie gestartet hat */
  function start(art) {
    BF.rail = null;
    BF.fire = false;
    BF.fx = [];
    BF.tx = [];
    msgLeer();
    if (art === 'koop') {
      resize(true);
      hudZeigen(true);
      musik();
      return;
    }
    BF.on = null;
    const tages = art === 'tag', tag = tages ? heute() : null, seed = tages ? saatAus('bf-tag-' + tag) : neueSaat();
    if (window.Konto) Konto.start('bf', tages);
    BF.g = neuG({
      karte: tages ? tagKarte(seed) : kWahl(), lv: tages ? 1 : S.lvl.bf, seed, tages, fest: tages, tag,
      Rh: zufall(saatAus(seed, 'h')),
    });
    BF.g.tu = [neuTu(0, { touch: ST.touch, fa: fWahl() })];
    resize(true);
    musik();
    welle();
    msg(`${KARTEN[BF.g.karte].n}: ${KARTEN[BF.g.karte].k}`, 2600, 1);
    hudZeigen(true);
  }
  /* Gewählte Karte (-1: jedes Mal eine andere) und Fähigkeit */
  let letzteK = -1;
  const kGew = () => (Number.isInteger(S.bfK) && KARTEN[S.bfK] ? S.bfK : -1),
    fWahl = () => (FAEH[S.bfF] ? S.bfF : 0);
  const kWahl = () => {
    let i = kGew();
    if (i < 0)
      do i = irnd(0, KARTEN.length - 1);
      while (i === letzteK);
    return (letzteK = i);
  };
  const bericht = (G, u, ab) => ({
    ...zahlen(G, u), zeit: Math.round(G.zeit), lv: G.lv, welle: G.wave, punkte: u.score, abschuesse: u.kills,
    schuesse: u.shots, treffer: u.hits, rail: u.rail, kapseln: u.kap, unb: G.unb, gatling: u.gatling ? 1 : 0,
    tages: G.tages ? 1 : 0, tag: G.tag, fertig: G.fertig ? 1 : 0, ab: ab ? 1 : 0,
  });
  function melden(ab) {
    const { g } = BF;
    if (!g || g.demo || g.koop || g.gemeldet) return;
    g.gemeldet = true;
    const u = g.tu[0], r = (S.rec.bf = S.rec.bf || { score: 0, wave: 0, kills: 0, shots: 0, hits: 0, runs: 0 });
    r.score = Math.max(r.score, u.score);
    r.wave = Math.max(r.wave, g.wave);
    r.kills += u.kills;
    r.shots += u.shots;
    r.hits += u.hits;
    r.runs++;
    r.k = r.k || {};
    r.k[g.karte] = Math.max(r.k[g.karte] || 0, u.score);
    save();
    // erst eintragen, dann den Bericht zeigen (Serie, Bestes heute)
    if (window.Konto) Konto.lauf('bf', bericht(g, u, ab));
    report();
  }
  /* Wer mitten im Spiel geht, dessen Runde zählt ab Welle 2 trotzdem (wichtig für die Serie) */
  function quit() {
    const { g } = BF;
    if (g && !g.demo && !g.koop && !g.aus && g.wave >= 2) melden(true);
  }
  function fertig() {
    const u = BF.g.tu[0], r = S.rec.bf, alt = r ? r.score : 0, T0 = BF.g.tages ? tagStand() : null;
    melden(false);
    const T = BF.g.tages ? tagStand() : null, neu = !BF.g.tages && u.score > alt, sieg = BF.g.fertig;
    boom(BF.W / 2, BF.H - 60, sieg ? 1.4 : 2.4, sieg ? 24 : 50);
    ton(sieg ? 'sieg' : 'verloren');
    BF.fire = false;
    BF.rail = null;
    const res = `<dl class="res"><div style="grid-column:1/-1"><dt>Karte</dt><dd>${KARTEN[BF.g.karte].n}</dd></div><div><dt>Punkte</dt><dd>${num(u.score)}</dd></div><div><dt>Welle</dt><dd>${BF.g.wave}${BF.g.tages ? ' von ' + TAGW : ''}</dd></div><div><dt>Abschüsse</dt><dd>${u.kills}</dd></div><div><dt>Trefferquote</dt><dd>${u.shots ? Math.round((u.hits / u.shots) * 100) : 0} %</dd></div>${BF.g.unb ? `<div><dt>Unberührte Wellen</dt><dd>${BF.g.unb}</dd></div>` : ''}${u.ass ? `<div><dt>Asse</dt><dd>${u.ass}</dd></div>` : ''}${BF.g.kat ? `<div><dt>Katastrophen überstanden</dt><dd>${BF.g.kat}</dd></div>` : ''}${BF.g.tages ? `<div><dt>Serie</dt><dd>${tage(T.serie)}</dd></div>` : ''}</dl>`;
    const txt = BF.g.tages
      ? `${sieg ? `Alle ${TAGW} Wellen gehalten.` : BF.g.wave >= 2 ? `Bis Welle ${BF.g.wave} gehalten.` : 'Welle 1 nicht geschafft, die Serie zählt erst ab Welle 2.'}${T.gesichert && !T0.gesichert ? ' Deine Serie für heute ist gesichert.' : ''}${T.best === u.score && u.score > 0 ? ' Dein bestes Ergebnis heute.' : ''}`
      : neu
        ? 'Neuer Rekord!'
        : `Dein Rekord: ${num(Math.max(alt, u.score))} Punkte`;
    over(
      `<div class="box"><h2>${BF.g.tages ? (sieg ? 'Tages-Einsatz geschafft' : 'Tages-Einsatz vorbei') : 'Stellung verloren'}</h2><p>${txt}</p>${res}${BF.g.tages ? `<p class="klein">${T.konto ? 'Die Tages-Bestenliste wird alle 5 Minuten neu berechnet.' : 'Mit Konto kommst du auch in die Tages-Bestenliste.'}</p>` : ''}<div class="stack row"><button class="btn" data-act="${BF.g.tages ? 'tag' : 'start'}">Nochmal</button><button class="btn alt" data-act="menu">Zum Menü</button></div></div>`
    );
    // danach fliegen die übrigen Drohnen im Hintergrund weiter
    BF.g.demo = true;
  }
  function report() {
    const r = S.rec.bf, T = tagStand();
    put('bfr-s', r ? num(r.score) : '0');
    put('bfr-w', r ? r.wave : '0');
    put('bfr-k', r ? num(r.kills) : '0');
    put('bfr-h', r && r.shots ? Math.round((r.hits / r.shots) * 100) + ' %' : '0 %');
    put('bfr-t', tage(T.serie));
    put('bfr-b', T.best ? num(T.best) : '–');
  }
  const zielWinkel = u => clamp(winkel(sockel(u.seat), BF.aim.x, BF.aim.y) + wackel(), -STEIL, STEIL);
  function zielen(dt) {
    const { aim } = BF;
    const d = dir();
    if (d.x || d.y) ziele(aim.x + d.x * 560 * dt, aim.y + d.y * 560 * dt);
  }
  function update(dt) {
    const { g } = BF;
    BF.t += dt;
    BF.shake = Math.max(0, BF.shake - dt);
    msgSchritt(dt);
    if (BF.on) {
      BF.koop.koop(dt);
      return;
    }
    if (!g || g.demo) return;
    zielen(dt);
    const u = g.tu[0];
    u.a = zielWinkel(u);
    u.feuer = (BF.fire || ST.keys.has('Space')) && !BF.rail;
    schritt(dt);
    effekte(dt);
    if (g.aus) {
      fertig();
      return;
    }
    if (g.phase === 'laden') {
      shop();
      return;
    }
    hudZeigen();
  }
  return { tagPanel, start, kGew, fWahl, quit, report, zielWinkel, zielen, update };
})();
