'use strict';
/* Der Spielserver von außen: Anmelden, Nachrichten an den richtigen Raum verteilen, Takt. Die Räume selbst stehen in
   mc_welten.js, fn_warteraum.js, fn_runde.js und bf_trupps.js. Nachrichten sind JSON-Listen, vorn steht die Art.
   Alles, was von außen kommt, wird in den Räumen geprüft. Läuft in server.swift. */
const dienst = (() => {
  const { leute, UNFUG, uhr, ganz, vorrat } = SV.leitung;
  const { welten } = SV.mc_welten;
  const { warte, warte3, runden } = SV.fn_warteraum;
  const { bf, PLAETZE } = SV.bf_trupps;
  let naechste = 1, schlag = 0;
  const raeume = () => [welten.U4, welten.K4, ...warte.slice(1), ...warte3.slice(1), ...runden, bf];
  function hallo(p, m) {
    let k = null;
    const o = m[m.length - 1];
    if (m.length > 4 && o && typeof o === 'object' && !Array.isArray(o)) {
      m = m.slice(0, -1);
      if (typeof konten !== 'undefined' && typeof o.t === 'string') k = konten.wer(o.t);
    }
    // ein Spiel, das dieser Server noch nicht kennt
    const [a, v, art, name, ...rest] = m;
    if (a !== 'hallo') throw UNFUG;
    if (v !== FASSUNG) {
      wirt.trenne(p.nr, 4000);
      return;
    }
    if (art !== 'mc' && art !== 'fn' && art !== 'f3' && art !== 'bf') {
      wirt.trenne(p.nr, 4003);
      return;
    }
    // eine Seite von früher, sie kennt die neue Landschaft nicht und zeigte falsches Land
    if (art === 'mc' && ['u', 'k', 'U', 'K', 'U3', 'K3'].includes(rest[0])) {
      wirt.trenne(p.nr, 4000);
      return;
    }
    p.konto = k;
    p.name = k ? k.n : nameSauber(typeof name === 'string' ? name.slice(0, 60) : '');
    const r =
      art === 'mc'
        ? Object.hasOwn(welten, rest[0]) && welten[rest[0]]
        : art === 'fn'
          ? warte[ganz(rest[1], 1, 4)]
          : art === 'f3'
            ? warte3[ganz(rest[1], 1, 4)]
            : bf;
    if (!p.name || !r) throw UNFUG;
    if (r.voll) {
      wirt.trenne(p.nr, 4002);
      return;
    }
    p.id = naechste++;
    p.art = art;
    r.rein(p, ...rest);
    p.ort = p.ort || r;
    tempo();
  }
  /* Nur rechnen, solange jemand da ist */
  function tempo() {
    const z = [...leute.values()].some(p => p.ort) ? 25 : 0;
    if (z !== schlag) {
      schlag = z;
      wirt.takt(z);
    }
  }
  function versuch(p, f) {
    try {
      f();
    } catch (e) {
      if (e !== UNFUG) wirt.log('Fehler: ' + e + ' ' + String(e.stack).slice(0, 300));
      if (++p.unfug > 8) wirt.trenne(p.nr, 1008);
    }
  }
  return {
    // auch für konten.js
    vorrat,
    uhr,
    // an: Anschluss, nur im Speicher, für das Limit an Trupps
    rein(nr, an) {
      leute.set(nr, { nr, seit: uhr(), unfug: 0, ort: null, an: String(an || '?').slice(0, 64) });
    },
    raus(nr) {
      const p = leute.get(nr);
      leute.delete(nr);
      if (p && p.ort) versuch(p, () => p.ort.raus(p));
      tempo();
    },
    text(nr, s) {
      const p = leute.get(nr);
      if (p && s !== '["."]')
        versuch(p, () => {
          let m = null;
          try {
            m = JSON.parse(s);
          } catch (e) {} // die nächste Zeile lehnt es ab
          if (!Array.isArray(m) || typeof m[0] !== 'string') throw UNFUG;
          if (p.ort) p.ort.text(p, ...m);
          else hallo(p, m);
        });
    },
    tick(dt) {
      const T = uhr();
      for (const r of raeume())
        try {
          r.takt(dt, T);
        } catch (e) {
          wirt.log('Fehler im Takt: ' + e + ' ' + String(e.stack).slice(0, 400));
        }
    },
    pflege() {
      for (const p of [...leute.values()]) if (!p.ort && uhr() - p.seit > 12) wirt.trenne(p.nr, 1008);
      for (const r of raeume()) r.pflege();
    },
    ende() {
      for (const r of raeume()) r.sichern();
    },
    /* Für die Freundesliste: was ein Konto gerade spielt. Den Code eines Trupps nur, wenn er offen ist oder das Konto
       ihn leitet. */
    wo(id) {
      for (const p of leute.values())
        if (p.ort && p.konto && p.konto.id === id) {
          const t = p.trupp;
          return { s: p.art, c: t && (t.of || t.mit[0] === p) && t.mit.length < PLAETZE ? t.code : '' };
        }
      return null;
    },
    status() {
      const n = { v: FASSUNG, fn: 0, f3: 0, mc: 0, bf: 0 };
      for (const p of leute.values()) if (p.ort) n[p.art]++;
      return JSON.stringify(n);
    },
  };
})();
