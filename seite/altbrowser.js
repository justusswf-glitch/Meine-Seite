/* Wenn die Seite nicht richtig startet: Fehlt schon der Lader (dateien.js oder laden.js), lädt sie einmal von selbst neu.
   Fehlt er danach immer noch, steht statt der halben Seite ein Hinweis da. Ist der Browser zu alt, steht im Menü einer.
   Um alle anderen Dateien kümmert sich laden.js und ruft dafür ALTBROWSER.melde oder zuAlt. Kommt als erste Datei, damit
   ihr keine fehlende entgeht. Diese Datei muss auch ein ganz alter Browser verstehen: kein const, keine Pfeile, keine
   `…`. */
// laedt setzt laden.js, sobald es läuft
var ALTBROWSER = { laedt: false };
(function () {
  var fehlt = false;
  /* Liegt über allem und bringt Aussehen und Englisch selbst mit, denn auch das CSS und sprache.js können fehlen */
  function melde() {
    var en = false, d = document.createElement('div'), rest = document.body.children;
    var t = [
      'Nicht alles ist angekommen|Something didn’t load',
      'Ein Teil der Seite fehlt. Prüfe deine Verbindung und lade neu.|Part of the page is missing. Check your connection and reload.',
      'Neu laden|Reload'
    ];
    try {
      en = localStorage.getItem('was-justus-zockt-sprache') === 'en';
    } catch (e) {} // ohne Speicher auf Deutsch
    for (var i = 0; i < t.length; i++) t[i] = t[i].split('|')[en ? 1 : 0];
    for (var j = 0; j < rest.length; j++) rest[j].setAttribute('inert', '');
    d.setAttribute('role', 'alert');
    d.setAttribute('translate', 'no');
    d.style.cssText =
      'position:fixed;top:0;right:0;bottom:0;left:0;z-index:99999;overflow:auto;padding:22vh 24px 24px;background:#10141c;color:#fff;font:18px/1.5 system-ui,sans-serif;text-align:center';
    d.innerHTML =
      '<h1 style="margin:0 0 12px;font:700 28px/1.2 system-ui,sans-serif;color:#fff">' + t[0] + '</h1><p style="margin:0 auto 24px;max-width:30em">' + t[1] +
      '</p><button type="button" style="padding:14px 28px;border:0;border-radius:8px;background:#ffd23f;color:#10141c;font:700 18px system-ui,sans-serif;cursor:pointer">' + t[2] + '</button>';
    document.body.appendChild(d);
    var b = d.getElementsByTagName('button')[0];
    b.onclick = function () {
      location.reload();
    };
    b.focus();
  }
  function zuAlt() {
    var m = document.getElementById('menu');
    if (!m) return;
    m.innerHTML =
      '<div class="box"><h2>Das Spiel startet nicht</h2><p>Meist ist der Browser zu alt. Aktualisiere ihn oder nimm einen aktuellen Chrome, Edge, Firefox oder Safari.</p><p>Auf iPhone und iPad hilft das Softwareupdate in den Einstellungen.</p><p>Ist dein Browser aktuell, lade die Seite neu.</p><a class="btn" href="">Seite neu laden</a></div>';
  }
  ALTBROWSER.melde = melde;
  ALTBROWSER.zuAlt = zuAlt;
  // Mit true, denn Ladefehler steigen nicht auf
  window.addEventListener(
    'error',
    function (e) {
      // defer steht nur in index.html, was laden.js holt, versucht es selbst noch einmal
      if (e.target && e.target.defer) fehlt = true;
    },
    true
  );
  window.addEventListener('load', function () {
    // Chrome bricht kurz nach seinem eigenen Start laufende Abrufe ab. Die Notiz verhindert, dass es sich im Kreis dreht
    try {
      if (!fehlt) sessionStorage.removeItem('neu-geladen');
      else if (!sessionStorage.getItem('neu-geladen')) {
        sessionStorage.setItem('neu-geladen', '1');
        location.reload();
        return;
      }
    } catch (e) {} // ohne Speicher lieber gar nicht neu laden
    if (fehlt) melde();
    else if (!ALTBROWSER.laedt) zuAlt(); // alles da, aber der Browser versteht laden.js nicht
  });
})();
