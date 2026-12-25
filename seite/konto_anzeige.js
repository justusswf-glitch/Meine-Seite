'use strict';
/* Konto auf der Seite: Bestenliste, Profil, Freunde, Erfolge und die Meldung, wenn einer geschafft ist. Ist der Server
   aus, zeigt sie den letzten Stand.
   Läuft nur im Browser. */
Konto.anzeige = (() => {
  const E = ERFOLGE;
  const { jetzt, frei } = Konto;
  const { hole, abmelden, los, aendereKonto, sicht, sichtbar, freunde, lok } = Konto.leitung;

  const zahl = n => Number(n || 0).toLocaleString('de-DE');
  const datum = d => {
    const t = new Date(d + 'T12:00:00Z');
    return isNaN(t) ? '' : t.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  };
  const uhrzeit = d => {
    const t = new Date(d);
    return isNaN(t) ? '' : t.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  };
  let wahl = {}, toasts = [], toastT = 0, fHtml = '';
  /* In den Trupp eines Freundes: Battlefront öffnen und mit seinem Code beitreten */
  function mitspielen(c) {
    if (S.w !== 'bf') document.querySelector('[data-go=bf]').click();
    else toMenu();
    GAMES.bf.trupp(c);
    $('stage').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  }

  /* ---------- Anzeige ---------- */
  const mmss = v => Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0');
  const kontext = () => ({ heute: E.nr(E.tag(jetzt())), frei: frei() });
  const fmt = (k, v) =>
    k === 'bestzeit'
      ? v
        ? mmss(v)
        : '–'
      : k === 'bester'
        ? v
          ? zahl(v)
          : '–'
        : k === 'quote'
          ? v + ' %'
          : k === 'serie'
            ? v === 1
              ? '1 Tag'
              : zahl(v) + ' Tage'
            : zahl(v);
  const wert = (s, k, w) => fmt(k, E.wert(s, k, w || {}, kontext()));
  function toast(s, id, text) {
    const e = s && E.SPIELE[s] && E.SPIELE[s].liste.find(x => x[0] === id);
    if (s && !e) return;
    toasts.push(e ? `<small>Erfolg geschafft</small><b>${esc(e[1])}</b>` : `<b>${esc(text)}</b>`);
    if (toasts.length === 1) weiter();
  }
  function weiter() {
    const t = $('erfolg');
    if (!t || !toasts.length) return;
    t.innerHTML = toasts[0];
    t.className = 'erfolg in';
    if (/Erfolg/.test(toasts[0])) Snd.ok();
    clearTimeout(toastT);
    toastT = setTimeout(() => {
      t.className = 'erfolg';
      toastT = setTimeout(() => {
        toasts.shift();
        weiter();
      }, 350);
    }, 3400);
  }
  function zeigeListe() {
    const { ich, liste, aus, FR } = Konto;
    const s = S.w,
      sp = E.SPIELE[s],
      k = wahl[s] || sp.rang[0][0],
      L = liste && liste.spiele && liste.spiele[s],
      l = (L && L.l[k]) || [],
      mein = ich && ich.p.sicht && ich.p.rang && ich.p.rang[s] && ich.p.rang[s][k],
      fl = ich && FR && FR.f.length;
    put('lSpiel', E.SPIEL[s]);
    $('lWer').hidden = !fl;
    if (!fl) Konto.nurF = false;
    for (const b of $('lWer').children) b.setAttribute('aria-pressed', (b.dataset.w === 'f') === Konto.nurF);
    $('lWahl').innerHTML = sp.rang
      .map(([key, n]) => `<button type="button" data-r="${key}" aria-pressed="${key === k}">${esc(n)}</button>`)
      .join('');
    if (Konto.nurF) {
      // nur Freunde und du selbst, nach den Werten, die der Server mitgeschickt hat
      const klein = (sp.rang.find(r => r[0] === k) || [])[2],
        v = [
          [ich.n, E.wert(s, k, ich.p.w[s] || {}, kontext())],
          ...FR.f.map(f => [f.n, (f.w && f.w[s] && f.w[s][k]) || 0]),
        ]
          .filter(x => x[1] > 0)
          .sort((a, b) => (klein ? a[1] - b[1] : b[1] - a[1]));
      $('lListe').innerHTML = v.length
        ? v
            .map(([n, x]) => {
              const p = v.findIndex(y => y[1] === x) + 1;
              return `<li class="${p <= 3 ? 'p' + p : ''}${n === ich.n ? ' ich' : ''}"><b>${p}.</b><span translate="no">${esc(n)}</span><em>${esc(fmt(k, x))}</em></li>`;
            })
            .join('')
        : '<li class="leer">Hier hat von euch noch niemand etwas geschafft.</li>';
      put('lStand', '');
      put('lHinweis', 'Du und deine Freunde. Wer in der Bestenliste ausgeblendet ist, fehlt auch hier.');
      return;
    }
    $('lListe').innerHTML = l.length
      ? l
          .map(
            ([p, n, v]) =>
              `<li class="${p <= 3 ? 'p' + p : ''}${ich && n === ich.n ? ' ich' : ''}"><b>${p}.</b><span translate="no">${esc(n)}</span><em>${esc(fmt(k, v))}</em></li>`
          )
          .join('') +
        (mein && !l.some(e => e[1] === ich.n)
          ? `<li class="ich weit"><b>${zahl(mein)}.</b><span translate="no">${esc(ich.n)}</span><em>${esc(wert(s, k, ich.p.w[s]))}</em></li>`
          : '')
      : `<li class="leer">${L && L.n ? 'In dieser Liste steht noch niemand. Vielleicht bist du der Erste.' : liste ? 'Hier steht noch niemand. Erstell ein Konto und spiel eine Runde.' : aus ? 'Der Server ist gerade aus. Sobald Justus’ PC läuft, steht hier die Bestenliste.' : 'Die Bestenliste lädt …'}</li>`;
    put('lStand', liste ? `${aus ? 'Server gerade aus, letzter ' : ''}Stand ${uhrzeit(liste.stand)} Uhr. ` : '');
    const tg =
      k === 'heute' && liste && liste.tag
        ? `Tages-Einsatz ${liste.tag === E.tag(jetzt()) ? 'von heute' : 'vom ' + datum(liste.tag)}. `
        : '';
    put(
      'lHinweis',
      `${tg}${!L || !L.n ? 'Noch niemand' : L.n === 1 ? '1 Konto' : zahl(L.n) + ' Konten'} in der Liste. Sie wird alle 5 Minuten neu berechnet und zeigt die besten 50.`
    );
  }
  function zeigeKonto(f) {
    // nicht beim Tippen neu zeichnen
    const s = S.w,
      el = $('konto');
    if (!el) return;
    const a = document.activeElement;
    if (!f && a && a.tagName === 'INPUT' && el.contains(a)) return;
    if (!Konto.ich) {
      el.innerHTML = `<h2>${Konto.form === 'neu' ? 'Konto erstellen' : 'Anmelden'}</h2><p>Mit einem Konto stehst du in der Bestenliste und siehst deine Werte im Profil. Ein Name und ein Passwort reichen.</p>
    <form id="kForm" method="post" action="#" novalidate><label for="kName">Name</label><input id="kName" name="username" autocomplete="username" maxlength="16" spellcheck="false" autocapitalize="off" value="${esc(($('kName') || {}).value || '')}">
    <label for="kPw">Passwort</label><input id="kPw" name="password" type="password" autocomplete="${Konto.form === 'neu' ? 'new-password' : 'current-password'}" maxlength="128">
    ${Konto.form === 'neu' ? '<p class="klein">Der Name hat 3 bis 16 Zeichen und ist für alle sichtbar. Nimm nicht deinen echten Namen. Das Passwort braucht mindestens 8 Zeichen.</p>' : ''}
    ${Konto.meldung ? `<p class="nzm" role="alert">${esc(Konto.meldung)}</p>` : ''}
    <div class="stack row"><button class="btn" type="submit"${Konto.arbeit ? ' disabled' : ''}>${Konto.form === 'neu' ? 'Konto erstellen' : 'Anmelden'}</button><button class="btn alt" type="button" data-k="${Konto.form === 'neu' ? 'zuan' : 'zuneu'}">${Konto.form === 'neu' ? 'Ich habe schon eins' : 'Neues Konto'}</button></div></form>
    <details class="klein"><summary>Was wird gespeichert?</summary><p>Nur dein Name, dein Passwort als Hash, deine Spielwerte und deine Freundesliste mit Anfragen und Sperren, auf Justus’ PC. Aus dem Hash lässt sich das Passwort nicht zurückrechnen, auch nicht von Justus. Keine E-Mail, keine IP-Adresse. In deinem Browser liegt nur ein Anmeldeschlüssel. Du kannst dein Konto jederzeit löschen.</p></details>`;
      $('kForm').onsubmit = e => {
        e.preventDefault();
        los(Konto.form === 'neu' ? 'neu' : 'an');
      };
      return;
    }
    const p = Konto.ich.p,
      w = p.w[s] || {},
      r = (p.rang && p.rang[s]) || {},
      sp = E.SPIELE[s],
      eh = Object.keys(p.e[s] || {}).length;
    el.innerHTML = `<h2>Dein Profil</h2><p class="wer"><b translate="no">${esc(Konto.ich.n)}</b><span>dabei seit ${esc(datum(p.seit))}</span></p>
    <dl class="werte">${sp.zeige.map(([k, n]) => `<div><dt>${esc(n)}</dt><dd>${esc(wert(s, k, w))}</dd>${r[k] && p.sicht ? `<small>Platz ${zahl(r[k])}</small>` : ''}</div>`).join('')}</dl>
    <p class="klein">${esc(E.SPIEL[s])}: ${eh} von ${sp.liste.length} Erfolgen. ${p.sicht ? 'Du stehst in der Bestenliste.' : 'Du bist in der Bestenliste ausgeblendet.'}</p>
    <button class="tog" type="button" data-k="sicht" aria-pressed="${!!p.sicht}">In der Bestenliste zeigen <b>${p.sicht ? 'Ja' : 'Nein'}</b></button>
    ${Konto.meldung ? `<p class="nzm" role="alert">${esc(Konto.meldung)}</p>` : ''}
    ${
      Konto.form === 'pw'
        ? `<form id="kForm" class="unter" method="post" action="#" novalidate><input type="text" name="username" autocomplete="username" value="${esc(Konto.ich.n)}" hidden><label for="kAlt">Altes Passwort</label><input id="kAlt" type="password" autocomplete="current-password" maxlength="128"><label for="kNeu">Neues Passwort</label><input id="kNeu" type="password" autocomplete="new-password" maxlength="128"><p class="klein">Danach bist du auf allen anderen Geräten abgemeldet.</p><div class="stack row"><button class="btn" type="submit"${Konto.arbeit ? ' disabled' : ''}>Passwort ändern</button><button class="btn alt" type="button" data-k="zurueck">Abbrechen</button></div></form>`
        : Konto.form === 'weg'
          ? `<form id="kForm" class="unter" method="post" action="#" novalidate><p><b>Konto wirklich löschen?</b> Name, Werte und Erfolge sind dann weg, auch aus der Bestenliste. Das lässt sich nicht rückgängig machen.</p><input type="text" name="username" autocomplete="username" value="${esc(Konto.ich.n)}" hidden><label for="kAlt">Dein Passwort zur Bestätigung</label><input id="kAlt" type="password" autocomplete="current-password" maxlength="128"><div class="stack row"><button class="btn" type="submit"${Konto.arbeit ? ' disabled' : ''}>Endgültig löschen</button><button class="btn alt" type="button" data-k="zurueck">Abbrechen</button></div></form>`
          : `<div class="stack row"><button class="btn alt" type="button" data-k="ab">Abmelden</button><button class="btn alt" type="button" data-k="pw">Passwort ändern</button><button class="btn alt" type="button" data-k="weg">Konto löschen</button></div>`
    }`;
    const fo = $('kForm');
    if (fo)
      fo.onsubmit = e => {
        e.preventDefault();
        if (Konto.arbeit) return;
        const alt = $('kAlt').value, neu = Konto.form === 'pw' ? $('kNeu').value : '';
        if (!alt || (Konto.form === 'pw' && !neu)) {
          Konto.meldung = 'Bitte fülle alle Felder aus.';
          zeigeKonto(true);
          return;
        }
        Konto.arbeit = true;
        Konto.meldung = 'Einen Moment …';
        zeigeKonto(true);
        aendereKonto(alt, neu);
      };
  }
  function zeigeFreunde() {
    const el = $('freunde');
    if (!el) return;
    const a = document.activeElement,
      drin = el.contains(a),
      kn = (k, n, text, zusatz = '') =>
        `<button type="button" class="btn alt" data-f="${k}" data-n="${esc(n)}"${zusatz} aria-label="${esc(text)}: ${esc(n)}">${esc(text)}</button>`,
      nam = n => `<b translate="no">${esc(n)}</b>`;
    let h = '<h2 id="fTitel" tabindex="-1">Freunde</h2>';
    if (!Konto.ich)
      h += '<p>Mit Konto kannst du hier Freunde hinzufügen, sehen, wer online ist, und in ihren Trupp springen.</p>';
    else {
      const F = Konto.FR || { f: [], fr: [], fg: [], bl: [], fo: 1 },
        da = F.f.filter(f => f.da).length,
        sorte = f => (f.c ? 0 : f.s ? 1 : f.da ? 2 : 3);
      h = `<div class="ekopf">${h}<b>${F.f.length ? `${da} online` : ''}</b></div>
    <form id="fForm" novalidate><label for="fName">Name des Kontos</label><div class="fz"><input id="fName" maxlength="16" autocomplete="off" spellcheck="false" autocapitalize="off" enterkeyhint="send"><button class="btn" type="submit">Anfrage senden</button></div></form>
    <p class="nzm" id="fStatus" role="status"></p>
    ${F.fr.length ? `<h3>Anfragen an dich</h3><ul class="fl">${F.fr.map(n => `<li>${nam(n)}<div>${kn('freund', n, 'Annehmen')}${kn('fweg', n, 'Ablehnen')}${kn('fsperr', n, 'Sperren')}</div></li>`).join('')}</ul>` : ''}
    ${F.fr.length && F.f.length ? '<h3>Deine Freunde</h3>' : ''}${
      F.f.length
        ? `<ul class="fl">${F.f
            .slice()
            .sort((a, b) => sorte(a) - sorte(b) || a.n.localeCompare(b.n))
            .map(
              f =>
                `<li class="${f.da ? 'da' : ''}">${nam(f.n)}<span>${f.s ? 'spielt ' + (f.s === 'f3' ? 'Fortnite 3D' : esc(E.SPIEL[f.s] || '')) : f.da ? 'online' : 'offline'}</span><div>${f.c ? kn('mit', f.n, 'Beitreten', ` data-c="${esc(f.c)}"`) : ''}<details><summary aria-label="Mehr zu ${esc(f.n)}">Mehr</summary>${kn('fweg', f.n, 'Freund entfernen')}${kn('fsperr', f.n, 'Sperren')}</details></div></li>`
            )
            .join('')}</ul>`
        : Konto.FR && !F.fr.length
          ? '<p>Noch keine Freunde. Schick jemandem eine Anfrage: Du brauchst nur den Namen des Kontos.</p>'
          : ''
    }
    ${F.fg.length ? `<details class="klein"><summary>Gesendete Anfragen (${F.fg.length})</summary><ul class="fl">${F.fg.map(n => `<li>${nam(n)}<div>${kn('fweg', n, 'Zurückziehen')}</div></li>`).join('')}</ul></details>` : ''}
    ${F.bl.length ? `<details class="klein"><summary>Gesperrt (${F.bl.length})</summary><ul class="fl">${F.bl.map(n => `<li>${nam(n)}<div>${kn('frei', n, 'Sperre aufheben')}</div></li>`).join('')}</ul></details>` : ''}
    <button class="tog" type="button" data-f="fonline" aria-pressed="${!!F.fo}">Freunden zeigen, dass ich online bin <b>${F.fo ? 'Ja' : 'Nein'}</b></button>
    <p class="klein">Freunde sehen, ob du online bist und was du spielst. Leitest du in Battlefront einen Trupp, können sie beitreten.</p>`;
    }
    setTimeout(() => put('fStatus', Konto.fMeld), 60); // erst da, dann gefüllt: so liest ein Screenreader es vor
    if (h === fHtml) return;
    const auf = [...el.querySelectorAll('details[open]>summary')].map(
        s => s.textContent + (s.ariaLabel || s.getAttribute('aria-label') || '')
      ),
      name = $('fName') ? $('fName').value : '',
      m = drin && a.dataset && a.dataset.f ? [a.dataset.f, a.dataset.n] : null,
      tippt = drin && a.id === 'fName';
    // nur neu zeichnen, wenn sich etwas geändert hat, und dabei Eingabe, Offenes und Fokus behalten
    fHtml = h;
    el.innerHTML = h;
    for (const s of el.querySelectorAll('details>summary'))
      if (auf.includes(s.textContent + (s.getAttribute('aria-label') || ''))) s.parentNode.open = true;
    const f = $('fName');
    if (f) {
      f.value = name;
      if (tippt) f.focus();
      $('fForm').onsubmit = async e => {
        e.preventDefault();
        const n = f.value.trim();
        if (!n) {
          f.focus();
          return;
        }
        if ((await aendern({ a: 'freund', n })) && $('fName')) $('fName').value = '';
      };
    }
    if (m) {
      const q =
        [...el.querySelectorAll('[data-f]')].find(b => b.dataset.f === m[0] && b.dataset.n === m[1]) || $('fTitel');
      q.focus({ preventScroll: true });
    }
  }
  let fArbeit = false;
  async function aendern(o) {
    if (fArbeit) return false;
    fArbeit = true;
    const ok = await freunde(o);
    fArbeit = false;
    if (ok && o.a === 'freund' && Konto.FR && Konto.FR.fg.length) {
      const n = Konto.FR.fg.find(x => x.toLowerCase() === o.n.toLowerCase());
      if (n) {
        Konto.fMeld = `Anfrage an ${n} gesendet.`;
        zeigeFreunde();
      }
    }
    return ok;
  }
  function zeigeErfolge() {
    const { ich } = Konto;
    const s = S.w,
      sp = E.SPIELE[s],
      q = ich ? { w: ich.p.w[s] || {}, e: ich.p.e[s] || {} } : lok(s),
      n = sp.liste.filter(e => q.e[e[0]]).length;
    put('eSpiel', E.SPIEL[s]);
    put('eZahl', `${n} von ${sp.liste.length}`);
    put(
      'eHinweis',
      ich
        ? 'Das sind die Erfolge deines Kontos.'
        : 'Sie sind in diesem Browser gespeichert. Mit Konto zählen sie auch auf dem Server.'
    );
    $('eListe').innerHTML = sp.liste
      .map(([id, name, text, st]) => {
        const d = q.e[id], z = d ? null : E.stand(s, id, q.w);
        return `<li class="${d ? 'an ' : ''}s${st}"><b>${esc(name)}</b><span>${esc(text)}</span><small>${E.STUFE[st]}${d ? ' · geschafft am ' + esc(datum(d)) : z && z[1] > 1 ? ` · ${zahl(z[0])} von ${zahl(z[1])}` : ''}</small>${z && z[1] > 1 ? `<i style="--p:${Math.round((z[0] / z[1]) * 100)}%"></i>` : ''}</li>`;
      })
      .join('');
  }
  function zeige(f) {
    if (!$('liga')) return;
    zeigeListe();
    zeigeKonto(f);
    zeigeFreunde();
    zeigeErfolge();
  }

  /* ---------- Bedienung ---------- */
  function bereit() {
    if (!$('liga')) return;
    $('lWahl').onclick = e => {
      const b = e.target.closest('[data-r]');
      if (!b) return;
      wahl[S.w] = b.dataset.r;
      zeigeListe();
      const n = $('lWahl').querySelector(`[data-r="${b.dataset.r}"]`);
      if (n) n.focus();
    };
    $('lWer').onclick = e => {
      const b = e.target.closest('[data-w]');
      if (b) {
        Konto.nurF = b.dataset.w === 'f';
        zeigeListe();
      }
    };
    $('freunde').addEventListener('click', e => {
      const b = e.target.closest('[data-f]');
      if (!b) return;
      const k = b.dataset.f, n = b.dataset.n;
      if (k === 'mit') mitspielen(b.dataset.c);
      else if (k === 'fonline') aendern({ a: k, an: Konto.FR && Konto.FR.fo ? 0 : 1 });
      else aendern(k === 'frei' ? { a: 'fsperr', n, an: 0 } : k === 'fsperr' ? { a: k, n, an: 1 } : { a: k, n });
    });
    $('konto').addEventListener('click', e => {
      const b = e.target.closest('[data-k]');
      if (!b || Konto.arbeit) return;
      const k = b.dataset.k;
      if (k === 'zuneu' || k === 'zuan') {
        Konto.form = k === 'zuneu' ? 'neu' : 'an';
        Konto.meldung = '';
        zeigeKonto(true);
        $('kName').focus();
        return;
      }
      if (k === 'ab') {
        abmelden();
        return;
      }
      if (k === 'pw' || k === 'weg') {
        Konto.form = k;
        Konto.meldung = '';
        zeigeKonto(true);
        $('kAlt').focus();
        return;
      }
      if (k === 'zurueck') {
        Konto.form = 'an';
        Konto.meldung = '';
        zeigeKonto(true);
        return;
      }
      if (k === 'sicht' && Konto.ich) sicht();
    });
    zeige(true);
    hole();
    freunde();
    document.addEventListener('visibilitychange', sichtbar);
  }
  // erst wenn alle Skripte gelaufen sind. Mit defer steht readyState hier schon auf 'interactive'
  if (document.readyState === 'complete') bereit();
  else document.addEventListener('DOMContentLoaded', bereit);
  return { toast, zeigeListe, zeigeKonto, zeigeFreunde, zeige };
})();
Konto.zeige = Konto.anzeige.zeige;
// Spiele und Seite fragen window.Konto: Fehlt eine der beiden Dateien, läuft alles ohne Konto
window.Konto = Konto;
