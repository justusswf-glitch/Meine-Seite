/* Wenn die Seite nicht richtig startet: Fehlt eine Datei, lädt sie einmal von selbst neu. Hilft das nicht oder ist der
   Browser zu alt, steht im Menü ein Hinweis. Kommt als erste Datei, damit ihr keine fehlende entgeht. Diese Datei muss
   auch ein ganz alter Browser verstehen: kein const, keine Pfeile, keine `…`. */
(function () {
  var fehlt = false;
  // Mit true, denn Ladefehler steigen nicht auf
  window.addEventListener(
    'error',
    function (e) {
      var a = e.target && e.target.src;
      if (a && a.indexOf(location.origin + '/') === 0) fehlt = true;
    },
    true
  );
  window.addEventListener('load', function () {
    // Chrome bricht kurz nach seinem eigenen Start laufende Abrufe ab. Die Notiz verhindert, dass es sich im Kreis dreht
    try {
      // Die CSS-Dateien stehen vor dieser, darum hier nachsehen. Fehlt eine, ist ihr Blatt leer
      var stil = document.querySelectorAll('link[href^="stil/"]');
      for (var i = 0; i < stil.length; i++) if (!stil[i].sheet || !stil[i].sheet.cssRules.length) fehlt = true;
      if (!fehlt) sessionStorage.removeItem('neu-geladen');
      else if (!sessionStorage.getItem('neu-geladen')) {
        sessionStorage.setItem('neu-geladen', '1');
        location.reload();
        return;
      }
    } catch (e) {} // ohne Speicher lieber gar nicht neu laden
    if (typeof ST !== 'undefined' && ST.g) return; // start.js hat eine Welt geladen, alles gut
    var m = document.getElementById('menu');
    if (!m) return;
    m.innerHTML =
      '<div class="box"><h2>Das Spiel startet nicht</h2><p>Meist ist der Browser zu alt. Aktualisiere ihn oder nimm einen aktuellen Chrome, Edge, Firefox oder Safari.</p><p>Auf iPhone und iPad hilft das Softwareupdate in den Einstellungen.</p><p>Ist dein Browser aktuell, lade die Seite neu.</p><a class="btn" href="">Seite neu laden</a></div>';
  });
})();
