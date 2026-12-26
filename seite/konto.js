'use strict';
/* Konto: Leitung zum Server, Anmelden, Freunde und gespielte Runden. Erfolge zählen immer hier im Browser. Mit Konto
   zählt auch der Server auf Justus’ PC mit, dann stehst du in der Bestenliste. Im Browser liegt nur der
   Anmeldeschlüssel, nie das Passwort.
   Läuft nur im Browser. */
const Konto = {
  ich: null, // Anmeldeschlüssel t, Name n und Profil p
  liste: null, // Bestenliste, wie sie zuletzt kam
  aus: false, // Server gerade nicht erreichbar
  form: 'an', // welches Formular offen ist: an, neu, pw oder weg
  meldung: '',
  arbeit: false, // eine Anfrage läuft
  FR: null, // Freunde, Anfragen und Sperren, wie der Server sie zuletzt gemeldet hat
  fMeld: '',
  nurF: false, // Bestenliste nur mit Freunden
};
Konto.leitung = (() => {
  const E = ERFOLGE,
    KEY = 'was-justus-zockt-konto',
    LKEY = 'was-justus-zockt-rangliste',
    PKEY = 'was-justus-zockt-nachreichen',
    FUENF = 300000;
  const heute = () => {
    const d = new Date();
    return (
      d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    );
  };
  let tick = {}, post = load(PKEY) || [], naechst = 0, versatz = 0, fUhr = 0;
  /* Uhr nach dem Server gestellt: für den Tag des Tages-Einsatzes zählt seine Uhr */
  const jetzt = () => Date.now() + versatz;
  Konto.liste = load(LKEY);
  const da = load(KEY);
  if (da && typeof da.t === 'string' && da.p && da.p.w && da.p.e) Konto.ich = da;

  /* ---------- Leitung zum Server ---------- */
  async function frag(o, ms = 15000) {
    const c = new AbortController(),
      z = setTimeout(() => c.abort(), ms);
    try {
      const r = await fetch(Netz.adr + '/konto', {
        method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(o), signal: c.signal,
        cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: o.a === 'lauf',
      });
      let j = null;
      try {
        j = await r.json();
      } catch (e) {} // keine lesbare Antwort, das meldet die übernächste Zeile
      if (r.status === 401 && j && j.ab && Konto.ich) abmelden(true);
      return { s: r.status, j: j || { f: 'Unerwartete Antwort vom Server' } };
    } catch (e) {
      return { s: 0, j: { f: 'Der Server ist gerade nicht erreichbar. Er läuft nur, wenn Justus’ PC an ist.' } };
    } finally {
      clearTimeout(z);
    }
  }
  /* Bestenliste holen, kurz nachdem der Server sie neu berechnet hat; dazu das eigene Profil */
  async function hole() {
    clearTimeout(naechst);
    let warte = FUENF;
    try {
      const c = new AbortController(),
        z = setTimeout(() => c.abort(), 9000),
        r = await fetch(Netz.adr + '/rangliste', {
          cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: c.signal,
        });
      clearTimeout(z);
      const d = r.ok ? await r.json() : null;
      if (!d || !d.spiele) throw 0;
      if (Number.isFinite(d.jetzt) && Math.abs(d.jetzt - Date.now()) < 2 * 864e5) versatz = d.jetzt - Date.now();
      const gleich = Konto.liste && Konto.liste.stand === d.stand;
      Konto.liste = { ...d, geholt: Date.now() };
      lege(LKEY, Konto.liste);
      Konto.aus = false;
      warte = gleich
        ? 60000
        : Math.min(FUENF, Math.max(20000, Date.parse(d.stand) + (d.alle || 300) * 1000 + 5000 - Date.now()));
      if (Konto.ich) {
        const a = await frag({ a: 'ich', t: Konto.ich.t });
        if (a.s === 200 && Konto.ich) {
          const alt = Konto.ich.p.e;
          delete a.j.ok;
          Konto.ich.p = a.j;
          lege(KEY, Konto.ich);
          for (const s in a.j.e) for (const id in a.j.e[s]) if (!(alt[s] && alt[s][id])) Konto.anzeige.toast(s, id);
        }
      }
      nachreichen();
    } catch (e) {
      Konto.aus = true;
    }
    Konto.anzeige.zeige();
    naechst = setTimeout(() => {
      naechst = 0;
      if (!document.hidden) hole();
    }, warte);
  }
  /* Runden, die nicht ankamen, weil der Server kurz weg war */
  async function nachreichen() {
    if (!Konto.ich || !post.length) return;
    const alt = post;
    post = [];
    for (const x of alt) {
      if (Date.now() - x.z > 3 * 3600e3) continue;
      const a = await frag({ a: 'lauf', t: Konto.ich.t, s: x.s, k: x.k, r: x.r });
      if (a.s === 0) post.push(x);
      else if (a.s === 200) fertig(x.s, a.j);
    }
    lege(PKEY, post.length ? post : null);
  }
  function fertig(s, j) {
    const { ich } = Konto;
    if (!ich) return;
    ich.p.w[s] = j.w;
    ich.p.e[s] = j.e;
    lege(KEY, ich);
    (j.neu || []).forEach(id => Konto.anzeige.toast(s, id));
  }

  /* ---------- Anmelden ---------- */
  function angemeldet(j) {
    const t = j.t;
    delete j.t;
    delete j.ok;
    Konto.ich = { t, n: j.n, p: j };
    lege(KEY, Konto.ich);
    Konto.meldung = '';
    Konto.form = 'an';
    post = [];
    tick = {};
    lege(PKEY, null);
    Konto.anzeige.zeige(true);
    hole();
    freunde();
  }
  /* Alles, was dieser Browser über das Konto weiß */
  function vergiss() {
    Konto.ich = null;
    Konto.FR = null;
    Konto.fMeld = '';
    Konto.nurF = false;
    tick = {};
    post = [];
    lege(KEY, null);
    lege(PKEY, null);
    Konto.form = 'an';
  }
  function abmelden(still) {
    if (Konto.ich && !still) frag({ a: 'ab', t: Konto.ich.t });
    vergiss();
    Konto.meldung = still ? 'Deine Anmeldung ist abgelaufen. Melde dich neu an.' : '';
    Konto.anzeige.zeige(true);
  }
  async function los(art) {
    const n = $('kName'), p = $('kPw');
    if (Konto.arbeit || !n || !p) return;
    const name = n.value.trim(), pw = p.value;
    if (!name || !pw) {
      Konto.meldung = 'Bitte gib Name und Passwort ein.';
      Konto.anzeige.zeigeKonto(true);
      $(name ? 'kPw' : 'kName').focus();
      return;
    }
    Konto.arbeit = true;
    Konto.meldung = art === 'neu' ? 'Konto wird erstellt …' : 'Anmelden …';
    Konto.anzeige.zeigeKonto(true);
    const a = await frag({ a: art, n: name, p: pw });
    Konto.arbeit = false;
    if (a.s === 200 || a.s === 201) angemeldet(a.j);
    else {
      Konto.meldung = a.j.f || 'Das ging nicht.';
      Konto.anzeige.zeigeKonto(true);
      const q = $('kPw');
      if (q) {
        q.value = '';
        q.focus();
      }
    }
  }

  /* Neues Passwort setzen oder das Konto löschen, je nachdem, welches Formular offen ist */
  async function aendereKonto(alt, neu) {
    const a = await frag(
      Konto.form === 'pw' ? { a: 'pw', t: Konto.ich.t, p: alt, q: neu } : { a: 'weg', t: Konto.ich.t, p: alt }
    );
    Konto.arbeit = false;
    if (!Konto.ich) return;
    if (a.s === 200) {
      if (Konto.form === 'pw') {
        Konto.ich.t = a.j.t;
        lege(KEY, Konto.ich);
        Konto.meldung = 'Passwort geändert.';
        Konto.form = 'an';
      } else {
        vergiss();
        Konto.meldung = 'Dein Konto ist gelöscht.';
        hole();
      }
    } else Konto.meldung = a.j.f || 'Das ging nicht.';
    Konto.anzeige.zeige(true);
  }
  /* In der Bestenliste zeigen oder ausblenden */
  async function sicht() {
    Konto.arbeit = true;
    const a = await frag({ a: 'sicht', t: Konto.ich.t, an: Konto.ich.p.sicht ? 0 : 1 });
    Konto.arbeit = false;
    if (a.s === 200 && Konto.ich) {
      Konto.ich.p.sicht = a.j.sicht;
      Konto.ich.p.rang = a.j.rang;
      lege(KEY, Konto.ich);
      Konto.meldung = '';
      Konto.anzeige.zeigeKonto(true);
      hole();
    } else {
      Konto.meldung = a.j.f || 'Das ging nicht.';
      Konto.anzeige.zeigeKonto(true);
    }
  }
  /* Die Seite kommt in den Vordergrund oder verschwindet */
  function sichtbar() {
    if (!document.hidden) freunde();
    else clearTimeout(fUhr);
    if (!document.hidden && (!naechst || !Konto.liste || Date.now() - (Konto.liste.geholt || 0) > FUENF)) hole();
  }

  /* ---------- Freunde ---------- */
  /* Holt die Liste oder ändert etwas daran, der Server antwortet immer mit der ganzen Liste. Solange die Seite offen
     und sichtbar ist, jede Minute: Daran sehen Freunde, dass du online bist. */
  async function freunde(o) {
    clearTimeout(fUhr);
    if (!Konto.ich) return false;
    const t = Konto.ich.t, a = await frag({ a: 'freunde', t, ...o });
    if (!Konto.ich || Konto.ich.t !== t) return false;
    if (a.s === 200) {
      const g = new Set(Konto.ich.fs || []), alt = Konto.FR;
      Konto.FR = a.j;
      for (const n of Konto.FR.fr)
        if (!g.has(n)) Konto.anzeige.toast(null, null, `${n} möchte mit dir befreundet sein`);
      if (alt)
        for (const f of Konto.FR.f)
          if (alt.fg.includes(f.n)) Konto.anzeige.toast(null, null, `${f.n} ist jetzt dein Freund`);
      // ich.fs: Anfragen, die schon gemeldet wurden
      Konto.ich.fs = Konto.FR.fr;
      lege(KEY, Konto.ich);
      if (o) Konto.fMeld = '';
    } else if (o || !Konto.FR)
      Konto.fMeld =
        a.s === 400 && !o
          ? 'Der Server kennt die Freundesliste noch nicht. Er braucht erst ein Update.'
          : a.j.f || 'Das ging nicht.';
    clearTimeout(fUhr);
    if (!document.hidden) fUhr = setTimeout(freunde, 60000);
    Konto.anzeige.zeigeFreunde();
    Konto.anzeige.zeigeListe();
    return a.s === 200;
  }

  /* ---------- Runden aus den Spielen ---------- */
  const lok = s => {
    S.erf = S.erf || {};
    return (S.erf[s] = S.erf[s] || { w: {}, e: {} });
  };
  /* Rundenschein vom Server: damit weiß er, wie lange die Runde wirklich gedauert hat. Einer reicht, bis er benutzt
     ist.
     Der Tages-Einsatz hat einen eigenen Schein, der nur für den Tag gilt, an dem er ausgestellt wurde. */
  function start(s, tages) {
    if (!Konto.ich || !E.SPIELE[s]) return;
    const key = tages ? s + ':t' : s, x = tick[key];
    if (x && x.v !== null && Date.now() - x.z < 3 * 3600e3 && (!tages || x.tag === E.tag(jetzt()))) return;
    const n = { z: Date.now(), tag: tages ? E.tag(jetzt()) : null };
    n.k = frag(tages ? { a: 'los', t: Konto.ich.t, s, tages: 1 } : { a: 'los', t: Konto.ich.t, s }).then(a => {
      n.v = a.s === 200 ? a.j.k : null;
      if (a.s === 200 && a.j.tag) n.tag = a.j.tag;
      return n.v;
    });
    tick[key] = n;
  }
  function lauf(s, r) {
    const sp = E.SPIELE[s];
    if (!sp || !r) return;
    const x = sp.pruefe(r, 1e9), online = r.on || r.online;
    if (Konto.ich && online) setTimeout(hole, 2500); // online zählt der Server selbst, danach das Profil neu holen
    if (!x) return; // zu kurz oder kaputt: zählt hier nicht
    const L = lok(s);
    sp.summe(L.w, { ...x, on: r.on ? 1 : 0, online: r.online ? 1 : 0 });
    const n = E.neue(s, L.w, x, L.e), d = heute();
    for (const id of n) L.e[id] = d;
    save();
    if (!Konto.ich) n.forEach(id => Konto.anzeige.toast(s, id));
    /* Nach einer Tagesrunde rechnet der Server die Tagesliste nach 30 s neu, darum dann früher nachladen */
    if (Konto.ich && !online) {
      const key = r.tages ? s + ':t' : s, t = tick[key];
      tick[key] = null;
      if (t)
        (async () => {
          const id = await t.k;
          if (!id) {
            Konto.anzeige.toast(
              null,
              null,
              'Der Server war beim Start der Runde nicht da. Sie zählt nur hier im Browser.'
            );
            return;
          }
          const a = await frag({ a: 'lauf', t: Konto.ich.t, s, k: id, r });
          if (a.s === 200) {
            fertig(s, a.j);
            Konto.anzeige.zeige();
            if (r.tages) setTimeout(hole, 35000);
          } else if (a.s === 0) {
            post.push({ s, k: id, r, z: Date.now() });
            post = post.slice(-10);
            lege(PKEY, post);
          } else if (a.s !== 401) Konto.anzeige.toast(null, null, a.j.f || 'Diese Runde zählt nicht.');
        })();
    }
    Konto.anzeige.zeige();
  }
  const frei = () => new Set(Konto.liste && Array.isArray(Konto.liste.frei) ? Konto.liste.frei : []);
  /* Das benutzen die Spiele, der Rest ist für konto_anzeige.js */
  Object.assign(Konto, {
    start,
    lauf,
    jetzt,
    frei,
    token: () => (Konto.ich ? Konto.ich.t : null),
    name: () => (Konto.ich ? Konto.ich.n : null),
    werte: s => (Konto.ich && Konto.ich.p && Konto.ich.p.w && Konto.ich.p.w[s]) || null,
  });
  return { hole, abmelden, los, aendereKonto, sicht, sichtbar, freunde, lok };
})();
