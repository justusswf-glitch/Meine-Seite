'use strict';
/* „Meine Kraft“: Menü für neue und gesicherte Welten.
   Läuft nur im Browser. */
MC.welten = (() => {
  const { ALT, txt } = MC.ziele;
  const { FORT } = MC.fortschritte;
  const { welten, oeffne, store } = MC.speicher;
  const { laut } = MC.figur;
  const { cam } = MC.schritt;

  const datum = ms => new Date(ms).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: 'numeric' }),
    fehler = m => (m ? `<p class="nzm" role="alert">${m}</p>` : '');
  function neuMenue(m) {
    const n = welten().length;
    menu(
      `<div class="box small nz"><h2>Neue Welt</h2>${fehler(m)}<label for="wN">Name</label><input id="wN" maxlength="24" autocomplete="off" spellcheck="false" value="${SPRACHE.t('Welt ' + (n + 1))}" translate="no"><label for="wS">Saat (darf leer bleiben)</label><input id="wS" maxlength="30" autocomplete="off" spellcheck="false" placeholder="zufällig"><p class="nzh">Aus derselben Saat entsteht immer dieselbe Landschaft.</p><div class="stack"><button class="btn" data-act="anlegen" data-m="überleben">Überleben</button><button class="btn" data-act="anlegen" data-m="kreativ">Kreativ</button><button class="btn alt" data-act="menu">Zurück</button></div></div>`
    );
    if (!ST.touch) $('wN').select();
  }
  function weltenMenue(m) {
    const l = welten();
    menu(
      `<div class="box nz wl"><h2>Meine Welten</h2>${fehler(m)}${l.length ? `<ul>${l.map(q => `<li><div><b translate="no">${esc(txt(q.n) || 'Welt')}</b><small><span>${q.m === 'k' ? 'Kreativ' : 'Überleben'}</span> · ${Math.round((q.z || 0) / 60)} Min. · ${datum(q.t)}${q.f ? ` · <span>Fortschritte: ${+q.f} von ${FORT.length}</span>` : ''}</small></div><button class="btn" data-act="go" data-id="${q.id}">Spielen</button><div class="wk"><button class="btn alt" data-act="nenne" data-id="${q.id}">Umbenennen</button><button class="btn alt" data-act="datei" data-id="${q.id}">Als Datei sichern</button><button class="btn alt" data-act="weg" data-id="${q.id}">Löschen</button></div></li>`).join('')}</ul>` : '<p>Hier ist noch keine Welt.</p>'}<p class="nzh">Welten liegen nur in diesem Browser. Als Datei kannst du sie aufheben oder auf ein anderes Gerät mitnehmen.</p><div class="stack"><label class="btn file">Welt aus Datei laden<input type="file" id="wD" accept=".json,application/json"></label><button class="btn alt" data-act="menu">Zurück</button></div></div>`
    );
    $('wD').onchange = e => {
      const f = e.target.files[0];
      if (f) dazu(f);
    };
  }
  /* Vor dem ersten Öffnen einer Welt von früher, wie im Original. Bis zum Ja ändert sich an ihr nichts */
  function frageMenue(id) {
    const { g } = MC;
    g.demo = true;
    g.cx = undefined;
    cam(1);
    menu(
      `<div class="box nz"><h2>Neues Land</h2><p>Diese Welt stammt aus einer früheren Fassung. Rund um deine Bauten bleibt alles, wie es ist. Weiter draußen entsteht neues Land, auch dort, wo du schon warst, aber nichts gebaut hast. Das lässt sich nicht rückgängig machen.</p><div class="stack"><button class="btn big" data-act="neuland" data-id="${id}" data-i="1">Sichern und öffnen</button><button class="btn" data-act="neuland" data-id="${id}">Ohne Sicherung öffnen</button><button class="btn alt" data-act="menu">Abbrechen</button></div></div>`
    );
  }
  /* Eine Welt aus einer Datei: wird geprüft wie jeder fremde Text und bekommt eine neue Kennung */
  async function dazu(f) {
    let d = null;
    if (f.size < 8e6)
      try {
        d = JSON.parse(await f.text());
      } catch (e) {} // keine Welt, das sagt gleich das Menü
    if (!oeffne(d)) {
      weltenMenue('Das ist keine Welt aus diesem Spiel.');
      return;
    }
    MC.g.id = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
    const ok = store();
    MC.online.kulisse();
    weltenMenue(ok ? '' : 'Dafür ist im Speicher deines Browsers kein Platz mehr. Lösch erst eine alte Welt.');
    if (ok) laut('ziel');
  }
  function alsDownload(id) {
    const d = load(ALT + '-' + id);
    if (!d) {
      weltenMenue('Diese Welt lässt sich nicht mehr öffnen.');
      return;
    }
    const name = txt(d.n)
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .toLowerCase();
    herunterladen(new Blob([JSON.stringify(d)], { type: 'application/json' }), `welt-${name || 'minecraft'}.json`);
  }
  return { neuMenue, weltenMenue, frageMenue, alsDownload };
})();
