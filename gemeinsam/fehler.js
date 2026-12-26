'use strict';
/* Wofür: die eine Fehlermeldung der Seite. Was schiefgeht, steht mit Spiel, Modus, Datei und Funktion in der Konsole,
   auch wenn es niemand abfängt. Mit ?debug zeigt es außerdem seite/diagnose.js.
   Bietet: fehler(e, was) für abgefangene Fehler, fehler.liste mit den letzten und fehler.wo() mit Spiel und Modus.
   Braucht: nichts, darum kommt es vor allen anderen. Läuft nur im Browser, der Server schreibt mit wirt.log. */
const fehler = (() => {
  // Eine Zeile heißt in Chrome „at name (Adresse:12:5)“, in Safari und Firefox „name@Adresse:12:5“
  const STELLE =
    /^\s*(?:at )?(?:async )?(?:https?:|([^\s@(]*)).*?((?:gemeinsam|seite|spiele)\/[\w/]+\.js)[^:\n]*:(\d+)/m;
  const liste = [];
  const wo = () => {
    const s = document.getElementById('stage');
    return `${document.documentElement.dataset.w} ${s.dataset.mode} ${s.className}`.trim();
  };
  // Was in Anführungszeichen steht, kann aus einer Antwort des Servers stammen und bleibt darum draußen
  function melde(e, was) {
    const [, name, datei, zeile] = STELLE.exec((e && e.stack) || '') || [];
    const ort = [`[${wo()}]`, datei && `${datei}:${zeile}`, name, was].filter(Boolean).join(' ');
    const text = `${ort}: ${e}`.replace(/"[^"]*"/g, '"…"');
    const alt = liste.find(f => f.text === text);
    if (alt) return alt.n++;
    liste.push({ text, n: 1 });
    if (liste.length > 20) liste.shift();
    console[was ? 'warn' : 'error'](text, (e && e.stack) || '');
  }
  // Ohne error ist es keiner aus unserem Code, sondern etwa die Notiz von ResizeObserver
  addEventListener('error', ev => {
    if (!ev.error) return;
    melde(ev.error);
    ev.preventDefault();
  });
  addEventListener('unhandledrejection', ev => {
    melde(ev.reason);
    ev.preventDefault();
  });
  return Object.assign(melde, { liste, wo });
})();
