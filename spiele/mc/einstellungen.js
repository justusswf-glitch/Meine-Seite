'use strict';
/* „Meine Kraft“: Einstellungen in Reitern. Vorgaben in VOR, abgefragt mit wahl().
   Läuft nur im Browser. */
MC.einstellungen = (() => {
  const { gesicht } = MC.figuren;
  const { regel, hoerprobe } = MC.klang;
  const { welten } = MC.speicher;
  const { ui, zurueck } = MC.inventar;

  /* Einstellungen, aus dem Hauptmenü und aus der Pause. Was man umschaltet, liegt in S.mcs, FOV in S.fov und die
     Lautstärken in S.vol. VOR: was gilt, solange man nichts gewählt hat */
  const VOR = { sprung: 1, renn: 1, leiste: 1, rad: 0, hell: 0, kamera: 1, teile: 1, ziel: 1, ort: 1 },
    wahl = k => (S.mcs && S.mcs[k] !== undefined ? S.mcs[k] : VOR[k]),
    waehle = (k, v) => {
      S.mcs = { ...S.mcs, [k]: v };
      save();
    };
  const REGLER = [
    ['alles', 'Gesamt'], ['musik', 'Musik'], ['natur', 'Umgebung'], ['block', 'Blöcke'], ['tier', 'Tiere'],
    ['monster', 'Monster'], ['spieler', 'Spieler'], ['menue', 'Menü und Ziele'],
  ],
    EREITER = [['spiel', 'Spiel'], ['bild', 'Bild'], ['klang', 'Klang'], ['tasten', 'Steuerung'], ['skin', 'Skin']];
  const togText = an => (an ? 'An' : 'Aus'),
    schalter = (e, an) => {
      e.setAttribute('aria-pressed', !!an);
      e.lastElementChild.textContent = togText(an);
    },
    tog = (k, n, was, an = wahl(k)) =>
      `<button class="tog" ${k === 'arme' ? 'id="mcArme" ' : ''}data-act="ew" data-i="${k}" aria-pressed="${!!an}"><span><span>${n}</span><small>${was}</small></span><b>${togText(an)}</b></button>`,
    schieber = (id, n, wert, zeigt, max, schritt = 5, min = 0) =>
      `<div><label for="${id}"><span>${n}</span><b>${zeigt}</b></label><input type="range" id="${id}" min="${min}" max="${max}" step="${schritt}" value="${wert}"></div>`;
  const EINST = {
    spiel: () =>
      tog('sprung', 'Automatisch springen', 'Stufen von einem Block nimmst du ohne Sprungtaste.') +
      tog('renn', 'Automatisch rennen', 'Wer eine Weile geradeaus läuft, wird schneller.') +
      tog('leiste', 'Neues in die Leiste legen', 'Was du aufhebst, kommt auf den nächsten freien Platz.'),
    bild: () =>
      `<div class="vol">${schieber('mcFov', 'FOV', MC.bild.fov(), MC.bild.fov() + ' Blöcke', MC.bild.fovMax(), 1, MC.bild.FOVMIN)}${schieber('mcHell', 'Helligkeit', wahl('hell'), `+${wahl('hell')} %`, 100)}</div><p class="nzh">Je kleiner das FOV, desto näher bist du an deiner Figur.</p>` +
      tog('kamera', 'Weiche Kamera', 'Die Kamera gleitet hinterher. Aus: Sie bleibt fest an deiner Figur.') +
      tog('teile', 'Teilchen', 'Splitter beim Abbauen, Funken und Spritzer.') +
      tog('ziel', 'Ziel anzeigen', 'Links oben steht, was als Nächstes kommt.') +
      tog('ort', 'Koordinaten anzeigen', 'Rechts oben stehen Landschaft, X, Y und Tiefe.'),
    klang: () =>
      `<div class="vol">${REGLER.map(([k, n]) => schieber('v-' + k, n, regel(k), regel(k) + ' %', 100)).join('')}</div>`,
    tasten: () =>
      tog('rad', 'Mausrad umkehren', 'Dreht die Richtung, in der du durch die Leiste blätterst.') +
      `<dl class="tasten">${[
        ['A D', 'laufen'], ['W', 'springen, klettern, auftauchen'], ['S', 'durch Laub fallen, abtauchen'],
        ['Umschalt', 'rennen'], ['Linke Maustaste', 'abbauen und kämpfen'],
        ['Rechte Maustaste', 'setzen, essen und benutzen'], ['Q', 'Block vor dir setzen'],
        ['F', 'Block vor dir abbauen'], ['R', 'benutzen, was vor dir steht'], ['1 bis 9', 'Platz in der Leiste'],
        ['E', 'Inventar'], ['P', 'Pause'],
      ]
        .map(([k, n]) => `<div><dt><kbd>${k}</kbd></dt><dd>${n}</dd></div>`)
        .join('')}</dl>`,
    skin: () => {
      const { skin } = MC;
      const k = MC.skins.skinWahl(),
        eigener = MC.skins.haeute().some(s => s.id === k);
      return `<div class="skinw"><canvas id="mcSkin" class="figur" tabindex="0" role="img" aria-label="Deine Spielfigur"></canvas><div><div class="koepfe" role="group" aria-label="Skin">${MC.skins
        .skinListe()
        .map(
          s =>
            `<button data-act="eskin" data-i="${s.id}" aria-pressed="${s.id === k}"><canvas width="72" height="72"></canvas></button>`
        )
        .join(
          ''
        )}</div><div class="skinb"><label class="btn file">Skins laden<input type="file" id="mcSkinF" accept="image/png" multiple></label>${eigener ? '<button class="btn" data-act="skinweg">Skin entfernen</button>' : ''}</div>${eigener ? '<label class="skinn">Name<input id="mcSkinN" maxlength="24" autocomplete="off"></label>' + tog('arme', 'Schmale Arme', 'Beim Laden erkannt und im Skin gespeichert.', skin && skin.schmal) : ''}<p id="mcSkinM" class="nzh" aria-live="polite">Online sehen auch die anderen in der Welt deinen Skin.</p></div></div>`;
    },
  };
  function einstellungen(tab = ui.einst || 'spiel') {
    ui.einst = tab;
    menu(
      `<div class="box einst"><h2>Einstellungen</h2><div class="seg" role="tablist" aria-label="Einstellungen">${EREITER.map(([k, n]) => `<button role="tab" id="et-${k}" data-act="et" data-i="${k}" aria-controls="mcE" aria-selected="${k === tab}" aria-pressed="${k === tab}" tabindex="${k === tab ? 0 : -1}">${n}</button>`).join('')}</div><div id="mcE" role="tabpanel" aria-labelledby="et-${tab}">${EINST[tab]()}</div><div class="stack">${MC.g.demo ? '<button class="btn" data-act="menu">Zurück</button>' : '<button class="btn" data-act="close">Zurück ins Spiel</button>'}</div></div>`
    );
    if (MC.original) MC.original.zeig();
    const an = (id, f, zeigt, zuletzt) => {
      const e = $(id);
      if (!e) return;
      e.oninput = () => {
        f(+e.value);
        save();
        e.previousElementSibling.lastElementChild.textContent = zeigt(e.value);
      };
      e.onchange = zuletzt || null;
      e.onkeydown = q => {
        if (q.key === 'Escape' && !MC.g.demo) {
          q.preventDefault();
          zurueck();
        }
      };
    };
    if (tab === 'bild') {
      const fm = MC.bild.fovMax();
      an(
        'mcFov',
        v => {
          S.fov = v < fm ? v : undefined;
          MC.bild.resize();
        },
        v => v + ' Blöcke'
      );
      an(
        'mcHell',
        v => waehle('hell', v),
        v => `+${v} %`
      );
    }
    if (tab === 'klang')
      for (const [k] of REGLER)
        an(
          'v-' + k,
          v => {
            S.vol = { ...S.vol, [k]: v };
          },
          v => v + ' %',
          () => hoerprobe(k)
        );
    if (tab === 'skin') {
      $('mcSkinF').onchange = e => {
        MC.skins.readSkin([...e.target.files]);
        e.target.value = '';
      };
      for (const b of document.querySelectorAll('.koepfe button')) {
        const s = MC.skins.skinListe().find(s => s.id === b.dataset.i);
        b.title = s.n;
        b.setAttribute('aria-label', s.n);
        MC.skins.hautAus(s.b, s.s, c => c && gesicht(b.firstChild, c));
      }
      const name = $('mcSkinN'), k = MC.skins.skinWahl();
      if (name) {
        name.value = MC.skins.haeute().find(s => s.id === k).n;
        name.onchange = () => {
          const n = name.value.trim() || 'Eigener';
          MC.skins.haeuteNeu(l => l.map(s => (s.id === k ? { ...s, n } : s)));
          name.value = n;
          const b = document.querySelector('.koepfe [aria-pressed="true"]');
          b.title = n;
          b.setAttribute('aria-label', n);
        };
        name.onkeydown = e => {
          if (e.key === 'Enter') name.blur();
        };
      }
      MC.skins.show();
    }
    /* Reiter wechselt man wie üblich mit den Pfeiltasten */
    for (const [i, [k]] of EREITER.entries())
      $('et-' + k).onkeydown = e => {
        const n = EREITER.length,
          z = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
        if (z === undefined) return;
        e.preventDefault();
        einstellungen(EREITER[z][0]);
      };
    $('et-' + tab).focus({ preventScroll: true });
  }
  /* Ziel und Koordinaten lassen sich ausblenden */
  const anzeige = () => {
    for (const [id, k] of [['mcZiel', 'ziel'], ['mcOrt', 'ort']]) if ($(id)) $(id).hidden = !wahl(k);
  };
  function nenne(id) {
    const q = welten().find(q => q.id === id);
    if (!q) return;
    menu(
      `<div class="box small nz"><h2>Umbenennen</h2><label for="wN">Name</label><input id="wN" maxlength="24" autocomplete="off" spellcheck="false" value="${esc(q.n)}" translate="no"><div class="stack"><button class="btn" data-act="nennen" data-id="${id}">Speichern</button><button class="btn alt" data-act="welten">Zurück</button></div></div>`
    );
    $('wN').select();
  }
  return { wahl, waehle, schalter, einstellungen, anzeige, nenne };
})();
