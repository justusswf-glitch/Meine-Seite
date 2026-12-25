'use strict';
/* „Stellung halten“: trägt das Spiel als GAMES.bf ein, mit Menü, Leisten, Knöpfen und Eingabe.
   Läuft nur im Browser. */
(() => {
  const { LV } = BF.werte;
  const { meinTu } = BF.stand;
  const { spiel } = BF.klang;
  const { resize } = BF.landschaft;
  const { draw } = BF.bild;
  const { wuerfeln, take } = BF.auswahl;
  const { tagPanel, start, kGew, fWahl, quit, report, update } = BF.runde;
  const { kuehlen, empLos, faehigLos, hilfeLos, railAuf, railZu, toW } = BF.bedienung;
  const { verbinde, halleZeigen, beitreten } = BF.halle;
  const { koopWahl } = BF.koop;
  const { kartenWahl, faehWahl, aussuchen, idleInit, idle, HINT } = BF.menue;

  GAMES.bf = {
    resize,
    draw,
    update,
    report,
    idleInit,
    idle,
    quit,
    leave() {
      BF.fire = false;
      if (BF.rail) railZu(true);
      BF.rail = null;
      const u = meinTu();
      if (u) u.feuer = false;
    },
    online: () => !!BF.on,
    toene: { ok: () => spiel('ok'), klick: () => spiel('klick') },
    pult: true,
    menu: () => {
      const r = S.rec.bf;
      return `<div class="box title"><h2>Stellung halten</h2><p>Drohnenwellen greifen die Basis an. Schieß sie ab, fang ihre Schüsse ab und lass das Rohr nicht überhitzen. Nach jeder Welle wählst du eine Verbesserung, jede fünfte bringt einen Boss.</p>${seg(
        'Schwierigkeit',
        LV.map(l => l.n),
        S.lvl.bf
      )}${kartenWahl()}${faehWahl()}<button class="btn big" data-act="start">Einsatz starten</button>${tagPanel()}${Netz.knopf('bf')}${r && r.score ? `<p class="rec">Rekord: ${num(r.score)} Punkte, Welle ${r.wave}</p>` : ''}${HINT()}</div>`;
    },
    hud: () => `<div class="tl"><b id="bfW">Welle 1</b><span id="bfN"></span><span id="bfFx" class="fxz"></span></div><div class="tr"><b id="bfS">0</b><span id="bfC">×1</span><span id="bfT"></span></div>
    <div id="bfBoss" hidden><b id="bfBn"></b><div><i></i></div></div><div id="bfMsg" class="msg" aria-live="polite"></div>
    <button id="bfV" class="hilfe" data-hud="hilfe" hidden>Verstärkung${ST.touch ? '' : ' <kbd>F</kbd>'} <small id="bfVn"></small></button>
    <div class="bl"><span>Schild</span><div id="bfH" class="cells">${'<i class="on"></i>'.repeat(12)}</div></div>
    <div class="br"><button id="bfHeat" class="heat" data-hud="cool"><span>Hitze${ST.touch ? '' : ' <kbd>R</kbd>'}</span><div><i></i><u></u></div></button><button id="bfR" class="emp rail" data-hold="rail">Railgun${ST.touch ? '' : ' <kbd>Q</kbd>'}</button><button id="bfA" class="emp faeh" data-hud="faeh" ><svg viewBox="0 0 24 24" aria-hidden="true"><path d=""/></svg>${ST.touch ? '' : '<kbd>C</kbd>'}</button><button id="bfE" class="emp" data-hud="emp">EMP${ST.touch ? '' : ' <kbd>E</kbd>'}</button></div>`,
    start,
    /* Aus der Freundesliste: verbinden und gleich in den Trupp */
    trupp(c) {
      BF.ziel = c;
      Netz.warte('Verbinde …');
      verbinde();
    },
    act(a, el) {
      if (a === 'start') play();
      if (a === 'tag') play('tag');
      if (a === 'wurf') wuerfeln();
      if (a === 'mod') {
        if (BF.on) koopWahl(+el.dataset.i);
        else take(+el.dataset.i);
      }
      if (a === 'online' || a === 'nz-los') Netz.act('bf', a, el, () => verbinde());
      if (a === 'kg') Netz.sag(['gruenden']);
      if (a === 'kb') beitreten(el.dataset.c);
      if (a === 'kr') Netz.sag(['bereit', +el.dataset.an, S.lvl.bf, fWahl(), kGew()]);
      if (a === 'bk' || a === 'bf') aussuchen(a, el);
      if (a === 'ko') Netz.sag(['oeffnen', el.getAttribute('aria-pressed') === 'true' ? 0 : 1]);
      if (a === 'kx') Netz.sag(['entfernen', +el.dataset.s]);
      if (a === 'kv') {
        BF.truppD = null;
        BF.hMeld = '';
        Netz.sag(['verlassen']);
        halleZeigen();
      }
      if (a === 'nochmal') {
        idleInit();
        Netz.warte('Zurück zum Trupp …');
        Netz.sag(['neu']);
      }
    },
    pickKey(c) {
      if (c === 'Digit4') {
        wuerfeln();
        return true;
      }
      const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(c);
      if (i < 0) return false;
      if (BF.on) koopWahl(i);
      else take(i);
      return true;
    },
    hudAct(a) {
      if (a === 'emp') empLos();
      if (a === 'cool') kuehlen();
      if (a === 'faeh') faehigLos();
      if (a === 'hilfe') hilfeLos();
    },
    hold(a, an) {
      if (a !== 'rail' || ST.mode !== 'play') return;
      if (ST.touch) {
        if (an) BF.rail = BF.rail && BF.rail.scharf ? null : { scharf: true, quelle: 'tipp' };
        return;
      }
      if (an) railAuf('knopf');
      else if (BF.rail && BF.rail.quelle === 'knopf') railZu();
    },
    down(x, y, e) {
      if (ST.mode !== 'play') return;
      if (e.button === 2) {
        kuehlen();
        return;
      }
      toW(x, y);
      if (BF.rail && BF.rail.scharf) {
        BF.rail = null;
        railAuf('tipp');
        return;
      }
      if (!BF.rail) BF.fire = true;
    },
    move(x, y) {
      if (ST.mode === 'play') toW(x, y);
    },
    up() {
      BF.fire = false;
      if (BF.rail && BF.rail.lade && BF.rail.quelle === 'tipp') railZu();
    },
    key(c) {
      if (c === 'KeyE') empLos();
      if (c === 'KeyR') kuehlen();
      if (c === 'KeyQ') railAuf('q');
      if (c === 'KeyC') faehigLos();
      if (c === 'KeyF') hilfeLos();
    },
    keyup(c) {
      if (c === 'KeyQ' && BF.rail && BF.rail.quelle === 'q') railZu();
    },
  };
})();
