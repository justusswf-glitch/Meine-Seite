'use strict';
/* „Stellung halten“: Koop vor dem Start. Verbinden, Halle, Trupp und Beitreten.
   Läuft nur im Browser. */
BF.halle = (() => {
  const { LV } = BF.werte;
  const { tuSetze } = BF.nachricht;
  const { msg } = BF.anzeige;
  const { FARBE, SITZ } = BF.schiffe;

  const CODE = /[^ABCDEFGHJKLMNPQRSTUVWXYZ23456789]/g;
  let halleL = null;
  function verbinde(zurueck) {
    const h = {
      // die Liste der Halle bekommt nur, wer in der Halle ist
      halle: l => {
        halleL = Array.isArray(l) ? l : [];
        BF.truppD = null;
        if (BF.ziel) {
          const c = BF.ziel;
          BF.ziel = null;
          beitreten(c);
          return;
        }
        if (!BF.on) halleZeigen();
      },
      trupp: d => {
        BF.truppD = d;
        BF.hMeld = '';
        if (!BF.on || BF.on.g.aus) truppZeigen();
      },
      fehler: f => {
        BF.hMeld = String(f || '');
        if (BF.on && !BF.on.g.aus) return;
        BF.truppD ? truppZeigen() : halleZeigen();
      },
      start: d => BF.koop.koopStart(d),
      t: (...a) => {
        if (BF.on) BF.koop.schnapp(...a);
      },
      shop: (...a) => {
        if (BF.on) BF.koop.koopShop(...a);
      },
      wahl: l => {
        if (BF.on) BF.koop.wartetAuf(l);
      },
      tu: d => {
        if (BF.on) tuSetze(BF.on.u, d);
      },
      nein: (s, d) => {
        if (!BF.on) return;
        BF.on.g.my = BF.on.g.my.filter(b => b.seq !== s);
        tuSetze(BF.on.u, d);
      },
      ende: d => {
        if (BF.on) BF.koop.koopEnde(d);
      },
      weg: c => getrennt(c),
    };
    Netz.auf(
      zurueck
        ? ['hallo', FASSUNG, 'bf', S.name, 'zurueck', zurueck, ST.touch ? 1 : 0]
        : ['hallo', FASSUNG, 'bf', S.name, 'halle', ST.touch ? 1 : 0],
      h
    );
  }
  function getrennt(c) {
    if (BF.on && BF.on.geheim && !BF.on.g.aus && !BF.on.zweit && ![4000, 4003, 1008].includes(c)) {
      BF.on.zweit = true;
      msg('Verbindung weg, ich versuche es noch einmal …', 5000, 2);
      const s = BF.on.geheim;
      setTimeout(() => {
        if (BF.on && BF.on.zweit) verbinde(s);
      }, 900);
      return;
    }
    BF.on = null;
    BF.truppD = null;
    halleL = null;
    BF.rail = null;
    Netz.getrennt('bf', c);
  }
  function halleZeigen() {
    if (ST.mode !== 'menu') setMode('menu');
    if (!$('bfHl')) {
      menu(`<div class="box small nz bfh"><h2>Koop</h2><p>Bis zu drei halten die Stellung zusammen: einer am Geschütz in der Mitte, zwei auf den Bunkern. Koop ist härter als allein: mehr und zähere Drohnen, neue Arten kommen früher, und mit jedem Mitspieler werden es mehr.</p>
    <div class="stack"><button class="btn" data-act="kg">Trupp gründen</button></div>
    <label for="bfCode">Code von Freunden</label><div class="nzc"><input id="bfCode" maxlength="4" autocomplete="off" spellcheck="false" autocapitalize="characters" enterkeyhint="go"><button class="btn alt" data-act="kb">Beitreten</button></div>
    <p id="bfHm" class="nzm" role="alert"></p><h3>Offene Trupps</h3><ul id="bfHl" class="hl"></ul><div class="stack"><button class="btn alt" data-act="menu">Zurück</button></div></div>`);
      const i = $('bfCode');
      i.oninput = () => {
        const v = i.value.toUpperCase().replace(CODE, '').slice(0, 4);
        if (v !== i.value) i.value = v;
      };
      i.onkeydown = e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          beitreten();
        }
      };
      if (!ST.touch) i.focus({ preventScroll: true });
    }
    put('bfHm', BF.hMeld);
    const l = halleL || [];
    $('bfHl').innerHTML = l.length
      ? l
          .map(
            x =>
              `<li><b>${+x[1] || 0} von 3</b><span>${LV[x[2]] ? LV[x[2]].n : ''}</span><button class="btn alt" data-act="kb" data-c="${String(x[0]).replace(CODE, '')}">Beitreten</button></li>`
          )
          .join('')
      : '<li class="leer">Gerade ist kein Trupp offen. Gründe einen und gib deinen Freunden den Code.</li>';
  }
  function beitreten(c) {
    const i = $('bfCode'),
      v = String(c || (i && i.value) || '')
        .toUpperCase()
        .replace(CODE, '');
    if (v.length !== 4) {
      BF.hMeld = 'Der Code hat vier Zeichen.';
      halleZeigen();
      if (i) i.focus();
      return;
    }
    BF.hMeld = '';
    Netz.sag(['beitreten', v]);
  }
  function truppZeigen() {
    const d = BF.truppD;
    if (!d || !Array.isArray(d.ps)) {
      halleZeigen();
      return;
    }
    const ich = d.ps.find(p => p[0] === d.du),
      chef = d.lf === d.du;
    Netz.raum({
      art: ' bft',
      titel: `Trupp <span class="code">${String(d.c).replace(CODE, '')}</span>`,
      oben: `<p class="nzh">${d.of ? 'Der Trupp steht in der Liste der Halle. Jeder kann beitreten.' : 'Nur wer den Code kennt, kann beitreten. Gib ihn deinen Freunden.'}</p>
  <ul>${[0, 1, 2]
    .map(s => {
      const p = d.ps.find(x => x[0] === s);
      return p
        ? Netz.platz({
            farbe: FARBE[s], name: p[1], du: s === d.du, ok: p[3], art: p[2] ? '<small>Gast</small>' : '',
            vor: SITZ[s] + ', ',
            nach:
              chef && s !== d.du
                ? `<button class="btn alt" data-act="kx" data-s="${s}" aria-label="${esc(p[1])} entfernen">×</button>`
                : '',
          })
        : `<li class="frei"><i style="background:${FARBE[s]}"></i><span>${SITZ[s]}: frei</span></li>`;
    })
    .join('')}</ul>
  ${seg(
    'Schwierigkeit',
    LV.map(l => l.n),
    S.lvl.bf
  )}${BF.menue.kartenWahl()}${BF.menue.faehWahl()}${chef ? `<button class="tog" data-act="ko" aria-pressed="${!!d.of}">In der Halle zeigen <b>${d.of ? 'Ja' : 'Nein'}</b></button>` : ''}
  ${BF.hMeld ? `<p class="nzm" role="alert">${esc(BF.hMeld)}</p>` : ''}`,
      unten: `<p class="nzh">Wer bereit ist, schickt seine Wünsche mit. Bei der Schwierigkeit gilt der Durchschnitt, die Karte wird aus euren Wünschen ausgelost.</p>
  `,
      an: ich && ich[3],
      rest: typeof d.s === 'number' ? d.s : null,
      los: 'kr',
      raus: ['kv', 'Verlassen'],
      ruhe:
        d.ps.length < 2
          ? 'Allein geht es auch. Drück auf Bereit, dann geht es los.'
          : 'Drück auf Bereit, dann geht es los.',
    });
    BF.menue.bilderLaden();
  }
  return { verbinde, getrennt, halleZeigen, beitreten };
})();
