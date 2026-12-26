'use strict';
/* Wofür: lädt die Seite. Beim Start kommen Stamm, Seite und das gewählte Spiel, die anderen Spiele erst beim Wechsel.
   Bietet: LADEN mit HASH (Name je Welt in der Adresse), ausAdresse(), ziel (die zuletzt gewünschte Welt), da(), spiel(),
   voraus() und nochmal().
   Braucht: gemeinsam/dateien.js und seite/altbrowser.js. Läuft nur im Browser, vor allem anderen.

   Die Dateien werden gleichzeitig geholt, laufen aber streng nacheinander. Kommt eine nicht an, wird nur sie noch einmal
   geholt, so lange warten die nächsten. */
const LADEN = (() => {
  const HASH = { bf: 'battlefront', fn: 'fortnite', mc: 'minecraft' },
    // so lange vor jedem weiteren Versuch, danach gilt eine Datei als fehlend
    PAUSEN = [300, 1000, 3000];
  const da = new Set(), laeuft = new Set(), danach = {};
  const nix = () => {}, adresse = z => z.split(' ')[0], WELTEN = Object.keys(HASH);
  const L = { HASH, ziel: null };
  // fehlt altbrowser.js, geht es ohne seine Hinweise
  const { melde, zuAlt } = Object.assign(window.ALTBROWSER || { melde: nix, zuAlt: nix }, { laedt: true });
  L.ausAdresse = () => WELTEN.find(w => '#' + HASH[w] === location.hash);
  L.da = w => DATEIEN[w].every(z => da.has(z));

  /* neu baut das Element, rein hängt es ein. Nach einem Fehler braucht es ein frisches */
  function hole(neu, rein, fertig, fehlt, n = 0) {
    const e = neu();
    e.onload = fertig;
    e.onerror = () => {
      if (n < PAUSEN.length) setTimeout(() => hole(neu, rein, fertig, fehlt, n + 1), PAUSEN[n]);
      else fehlt();
    };
    rein(e);
  }
  const kopf = (tag, felder, fertig, fehlt) =>
    hole(() => Object.assign(document.createElement(tag), felder), e => document.head.append(e), fertig, fehlt);
  const vorab = liste => {
    for (const z of liste) if (!da.has(z)) kopf('link', { rel: 'preload', as: 'script', href: adresse(z) }, nix, nix);
  };
  function lade(liste, stand, fertig, fehlt) {
    const rest = liste.filter(z => !da.has(z));
    const weiter = () => {
      stand(1 - rest.length / liste.length);
      if (!rest.length) return fertig();
      kopf('script', { src: adresse(rest[0]) }, () => (da.add(rest.shift()), weiter()), fehlt);
    };
    weiter();
  }

  /* ---------- Anzeige im Menü ---------- */
  const zeige = w =>
    menu(
      `<div class="box small"><h2 role="status">${ERFOLGE.SPIEL[w]} wird geladen …</h2><div class="meter"><i id="ladeBalken" style="width:0"></i></div></div>`
    );
  const balken = n => {
    const i = document.getElementById('ladeBalken');
    if (i) i.style.width = n * 100 + '%';
  };
  const zeigeFehler = w =>
    menu(
      `<div class="box small" role="alert"><h2>${ERFOLGE.SPIEL[w]} konnte nicht geladen werden</h2><p>Prüfe deine Verbindung und versuch es noch einmal.</p><button class="btn big" data-act="laden">Neu laden</button></div>`
    );

  /* ---------- Wechsel ---------- */
  /* Wurde die Seite erneuert, seit sie hier offen ist, passen neue Dateien nicht zu den alten, die schon laufen */
  const erneuert = () =>
    fetch(document.querySelector('script[src^="gemeinsam/dateien.js"]').src, { cache: 'no-cache' })
      .then(r => (r.ok ? r.text() : ''))
      .then(t => t.includes('DATEIEN') && !Object.values(DATEIEN).flat().every(z => t.includes(`'${z}'`)))
      .catch(() => false); // ohne Antwort weiter wie gewohnt, das Laden meldet sich dann selbst
  /* Lädt ein Spiel. Zu sehen ist davon nur etwas, solange es auch gewünscht ist */
  function besorge(w) {
    if (laeuft.has(w) || L.da(w)) return;
    laeuft.add(w);
    vorab(DATEIEN[w]);
    const ende = f => () => {
      laeuft.delete(w);
      if (L.ziel === w) f(w);
    };
    erneuert().then(neu => {
      if (!neu) return lade(DATEIEN[w], n => L.ziel === w && balken(n), ende(() => danach[w]()), ende(zeigeFehler));
      ende(() => {
        location.hash = HASH[w];
        location.reload();
      })();
    });
  }
  /* Ruft fertig, sobald das Spiel da und noch gewünscht ist: Wer schnell wechselt, landet nur beim letzten Ziel */
  L.spiel = (w, fertig) => {
    L.ziel = w;
    if (L.da(w)) return fertig();
    danach[w] = fertig;
    toMenu(); // beendet eine laufende Runde, dahinter bewegt sich das bisherige Spiel weiter
    zeige(w);
    besorge(w);
  };
  /* Gleich will wohl jemand dieses Spiel. Eine laufende Runde geht vor, und wer Daten spart, lädt nur, was er wählt */
  L.voraus = w => {
    if (/^(menu|over)$/.test(ST.mode) && !(navigator.connection || {}).saveData) besorge(w);
  };
  L.nochmal = () => L.spiel(L.ziel, danach[L.ziel]);

  /* ---------- Start ---------- */
  // In index.html gelten die Schriften von Google erst nur für den Druck, so halten sie weder den Lader noch das erste
  // Bild auf
  document.getElementById('schriften').media = 'all';
  // Hier hat das CSS schon geladen oder eben nicht: Fehlt eine Datei, ist ihr Blatt leer. Die Stelle zählt, darum tauschen
  document.querySelectorAll('link[href^="stil/"]').forEach(alt => {
    const tausche = e => {
      alt.replaceWith(e);
      alt = e;
    };
    if (!alt.sheet || !alt.sheet.cssRules.length) hole(() => alt.cloneNode(), tausche, nix, melde);
  });
  let w;
  try {
    // derselbe Name wie KEY in kern.js, das hier noch nicht da ist
    w = JSON.parse(localStorage.getItem('was-justus-zockt')).w;
  } catch (e) {} // noch kein Stand oder kein Speicher
  w = L.ausAdresse() || WELTEN.find(k => k === w) || 'bf';
  L.ziel = document.documentElement.dataset.w = w;
  vorab([...DATEIEN.seite, ...DATEIEN[w], ...DATEIEN.start]);
  const ende = () => {
    let an = false;
    try {
      an = !!ST.g;
    } catch (e) {} // der Stamm lief nicht
    if (!an) zuAlt();
    else if (/[?&]debug\b/.test(location.search)) lade(DATEIEN.debug, nix, nix, nix);
  };
  const start = () => lade(DATEIEN.start, nix, ende, melde);
  const spiel = () => {
    try {
      zeige(w);
    } catch (e) {} // zu alter Browser, der Stamm lief nicht. Das meldet ende
    lade(DATEIEN[w], balken, start, melde);
  };
  lade(DATEIEN.seite, nix, spiel, melde);
  return L;
})();
