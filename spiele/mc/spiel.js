'use strict';
/* „Meine Kraft“: das Spiel, wie die Seite es kennt: Start, Menü, Knöpfe, Tasten und Maus.
   Läuft nur im Browser. */
(() => {
  const { B } = MC.bloecke;
  const { MOB } = MC.tiere;
  const { hoehe } = MC.oberflaeche;
  const { raeume, at } = MC.welt;
  const { ton, vorab, hoert } = MC.klang;
  const { ALT, LISTE, txt } = MC.ziele;
  const { FORT, fertige } = MC.fortschritte;
  const { welten, frisch, lies, store, umzug } = MC.speicher;
  const { laut, leisteXp } = MC.figur;
  const { nutze } = MC.benutzen;
  const { cell, place } = MC.graben;
  const { strike } = MC.kampf;
  const { zneu, melde, update, umschau, cam } = MC.schritt;
  const { toast, luftleiste, hearts, bar } = MC.anzeige;
  const { ui, verzaubere, schleife, craft, zurueck, wieder, mach } = MC.inventar;
  const { neuMenue, weltenMenue, frageMenue, alsDownload } = MC.welten;
  const { wahl, waehle, schalter, einstellungen, anzeige, nenne } = MC.einstellungen;
  const { resize, draw } = MC.bild;
  const { skinWahl, haeuteNeu, setSkin, readSkin, show } = MC.skins;
  const { los, kulisse } = MC.online;

  GAMES.mc = {
    resize,
    draw,
    update,
    show,
    readSkin,
    online: () => !!(MC.g && MC.g.on),
    toene: { ok: () => ton('xp'), klick: () => ton('klick') },
    pult: true,
    wohin:
      '<button class="btn" data-act="nz-los" data-w="u">Überleben</button><button class="btn" data-act="nz-los" data-w="k">Kreativ</button>',
    idleInit: kulisse,
    idle(dt) {
      MC.t += dt;
      if (!MC.g || ST.mode === 'over') return;
      /* Jedes Bild gleich viele ganze Bildpunkte weiter, auf schnellen Bildschirmen einen alle paar Bilder. Mal einer
         und mal zwei sieht aus wie Ruckeln */
      MC.g.kd = lerp(MC.g.kd || dt, dt, 0.05);
      const v = 1.6 * MC.T * ST.dpr * MC.g.kd;
      if (!MC.g.kr || v > MC.g.kr * 1.6 || v < MC.g.kr / 1.6) MC.g.kr = v >= 1 ? Math.round(v) : 1 / Math.round(1 / v);
      MC.g.ka = (MC.g.ka || 0) + MC.g.kr + 1e-9;
      const weit = Math.floor(MC.g.ka), N = Math.round(((MC.g.p.x - MC.g.cx) * MC.T + MC.w / 2) * ST.dpr) - weit;
      MC.g.ka -= weit;
      MC.g.cx = MC.g.p.x - (N / ST.dpr - MC.w / 2) / MC.T;
      // die Höhe folgt dem Gelände im Mittel, nicht jeder Stufe
      let m = 0;
      for (let i = -12; i <= 12; i += 3) m += hoehe(Math.round(MC.g.cx) + i) / 9;
      MC.g.cy = lerp(MC.g.cy, m - 2.4, Math.min(1, dt * 0.5));
      raeume(24);
    },
    menu() {
      umzug();
      const l = welten(), e = l[0], r = S.rec.mc;
      return `<div class="box title"><h2>Meine Kraft</h2><p>Eine endlose Welt mit 41 Landschaften und über 600 Blöcken. Fäll Bäume, verzaubere dein Werkzeug, bau Schaltungen und besiege den Enderdrachen.</p><div class="stack">${e ? `<button class="btn big" data-act="go" data-id="${e.id}"><span>Weiterspielen</span><small translate="no">${esc(txt(e.n) || 'Welt')}</small></button>` : ''}<button class="btn${e ? '' : ' big'}" data-act="neu">Neue Welt</button><button class="btn" data-act="welten">Meine Welten</button></div>${Netz.knopf('mc')}<div class="stack"><button class="btn" data-act="einst">Einstellungen</button></div>${r && r.time < 1e8 ? `<p class="rec">Bestzeit: ${Math.floor(r.time / 60)}:${String(r.time % 60).padStart(2, '0')}</p>` : ''}${ST.touch ? '<p class="keys"><span>Block halten: abbauen. Leeres Feld tippen: setzen.</span></p>' : hint([['WASD', 'laufen, springen'], ['Halten', 'abbauen'], ['Rechtsklick', 'setzen'], ['E', 'Inventar']])}</div>`;
    },
    hud: () =>
      `<div class="tl"><div class="goal" id="mcZiel"><small>Ziel</small><b id="mcGoal"></b></div></div><div class="tr"><div class="dep" id="mcOrt"><span id="mcBio"></span><span>X <b id="mcX">0</b>&ensp;Y <b id="mcY">0</b></span><span>Tiefe <b id="mcDep">0</b></span></div><div id="mcOn"></div></div><div id="mcToast" class="toast" aria-live="polite"></div><div id="mcMsg" class="msg" aria-live="polite"></div>${ST.touch ? '<div class="pad"><button data-hold="l" aria-label="Links"><svg viewBox="0 0 8 8"><path d="M5 1v6H4V6H3V5H2V3h1V2h1V1z"/></svg></button><button data-hold="r" aria-label="Rechts"><svg viewBox="0 0 8 8"><path d="M3 1v6h1V6h1V5h1V3H5V2H4V1z"/></svg></button></div><div class="pad2"><button data-hold="d" aria-label="Runter"><svg viewBox="0 0 8 8"><path d="M1 3h6v1H6v1H5v1H3V5H2V4H1z"/></svg></button><button data-hold="u" aria-label="Springen"><svg viewBox="0 0 8 8"><path d="M1 5h6V4H6V3H5V2H3v1H2v1H1z"/></svg></button></div>' : ''}<div class="bot"><div class="over"><div class="lebl"><div id="mcLuft" role="img" hidden></div><div id="mcHp" role="img"></div></div><span id="mcSel"></span><button class="wb" data-hud="craft">Inventar${ST.touch ? '' : ' <kbd>E</kbd>'}</button></div><div id="mcXp" role="img"><i></i><b></b></div><div id="mcBar"></div></div>`,
    pausen: () =>
      `<button class="btn" data-act="tab" data-i="fort">Fortschritte: ${fertige()} von ${FORT.length}</button><button class="btn" data-act="einst">Einstellungen</button>` +
      (MC.g.on ? '' : '<button class="btn" data-act="sichern">Welt speichern</button>'),
    start() {
      MC.g.demo = false;
      hoert(MC.g.p);
      vorab();
      MC.g.crit = [];
      MC.g.cx = undefined;
      cam(1);
      MC.keyb = {};
      toast.l = [];
      bar();
      hearts();
      leisteXp();
      luftleiste();
      anzeige();
      umschau();
      melde();
      MC.zs = zneu();
      if (!MC.g.on && window.Konto) Konto.start('mc');
    },
    act(a, el) {
      const id = el.dataset.id,
        name = () => txt($('wN').value);
      if (a === 'online' || a === 'nz-los') Netz.act('mc', a, el, los);
      if (a === 'go') {
        if (!lies(id)) weltenMenue('Diese Welt lässt sich nicht mehr öffnen.');
        else if (MC.g.frage) frageMenue(id);
        else play();
      }
      if (a === 'neuland' && lies(id)) {
        if (el.dataset.i) alsDownload(id);
        MC.g.frage = false;
        if (store()) play();
        else weltenMenue('Dafür ist im Speicher deines Browsers kein Platz mehr. Lösch erst eine alte Welt.');
      }
      if (a === 'einst') einstellungen('spiel');
      if (a === 'et') einstellungen(el.dataset.i);
      if (a === 'ew') {
        const k = el.dataset.i, an = k === 'arme' ? !MC.skin.schmal : !wahl(k);
        schalter(el, an);
        if (k === 'arme') {
          haeuteNeu(l => l.map(s => (s.id === skinWahl() ? { ...s, s: an ? 1 : 0 } : s)));
          setSkin();
        } else waehle(k, an ? 1 : 0);
        anzeige();
      }
      if (a === 'eskin') {
        waehle('skin', el.dataset.i);
        setSkin();
        einstellungen('skin');
        document.querySelector('.koepfe [aria-pressed="true"]').focus({ preventScroll: true });
      }
      if (a === 'skinweg') {
        const k = skinWahl();
        haeuteNeu(l => l.filter(s => s.id !== k));
        waehle('skin', undefined);
        setSkin();
        einstellungen('skin');
      }
      if (a === 'neu') neuMenue();
      if (a === 'welten') weltenMenue();
      if (a === 'nenne') nenne(id);
      if (a === 'datei') alsDownload(id);
      if (a === 'anlegen') {
        const s = $('wS').value.trim();
        let z;
        if (s) {
          z = /^-?\d{1,10}$/.test(s) ? +s | 0 : [...s].reduce((q, c) => (Math.imul(q, 31) + c.codePointAt(0)) | 0, 7);
        }
        frisch(el.dataset.m, name() || 'Welt', z);
        MC.g.demo = false;
        if (store()) play();
        else neuMenue('Dafür ist im Speicher deines Browsers kein Platz mehr. Lösch erst eine alte Welt.');
      }
      if (a === 'nennen') {
        const n = name(), d = load(ALT + '-' + id);
        if (n && d && lege(ALT + '-' + id, { ...d, n }))
          lege(
            LISTE,
            welten().map(q => (q.id === id ? { ...q, n } : q))
          );
        weltenMenue();
      }
      if (a === 'weg') {
        if (!el.dataset.sure) {
          el.dataset.sure = 1;
          el.textContent = 'Wirklich löschen?';
          return;
        }
        lege(
          LISTE,
          welten().filter(q => q.id !== id)
        );
        try {
          localStorage.removeItem(ALT + '-' + id);
        } catch (e) {}
        kulisse();
        weltenMenue();
      }
      if (a === 'sichern') {
        const ok = store();
        el.textContent = ok ? 'Gespeichert' : 'Speichern ging nicht';
        if (ok) laut('ziel');
      }
      if (a === 'close') zurueck();
      if (a === 'tab') {
        ui.tab = el.dataset.i;
        ui.kat = ui.such = '';
        wieder(el);
      }
      if (a === 'vw') {
        ui.wz = el.dataset.i;
        wieder(el);
      }
      if (a === 'vz') {
        verzaubere(+el.dataset.i);
        wieder(el);
      }
      if (a === 'vweg') {
        schleife();
        wieder(el);
      }
      if (a === 'fr') {
        ui.reiter = +el.dataset.i;
        wieder(el);
      }
      if (a === 'hs') {
        ui.slot = +el.dataset.i;
        MC.g.sel = ui.slot + 1;
        bar();
        wieder(el);
      }
      if (a === 'hi') {
        const n = +el.dataset.n, i = MC.g.hot.indexOf(n);
        if (i >= 0) MC.g.hot[i] = MC.g.hot[ui.slot];
        MC.g.hot[ui.slot] = n;
        MC.g.sel = ui.slot + 1;
        MC.g.dirty = true;
        bar();
        wieder(el);
      }
      if (a === 'mach') {
        mach(+el.dataset.i, !!el.dataset.m);
        wieder(el);
      }
    },
    pickKey(c) {
      if (c === 'KeyE' || c === 'Escape') {
        zurueck();
        return true;
      }
      return false;
    },
    hudAct(a, el) {
      if (a === 'craft') craft();
      if (a === 'slot') {
        MC.g.sel = +el.dataset.i;
        bar();
      }
    },
    hold(k, v) {
      MC.keyb[k] = v;
    },
    down(x, y, e) {
      MC.ptr = { x, y, id: e.pointerId };
      MC.g.zt = MC.t;
      const c = cell(), n = at(c.x, c.y);
      MC.g.pl = null;
      MC.g.kf = 0;
      MC.g.tz = MC.t;
      MC.g.tc = c;
      if (e.button === 2) MC.act_ = nutze(c) ? null : 'place';
      else
        MC.act_ = MC.g.crit.some(
          q =>
            !MOB[q.typ].gesch &&
            Math.abs(q.x - c.x - 0.5) < MOB[q.typ].w + 0.6 &&
            c.y < q.y &&
            c.y + 1 > q.y - MOB[q.typ].h
        )
          ? 'hit'
          : n && !B[n].fl
            ? 'mine'
            : 'place';
      // sofort, ein schneller Klick ist vor dem nächsten Bild schon wieder vorbei
      if (MC.act_ === 'place') place(c);
      if (MC.act_ === 'hit' && strike(c)) MC.g.kf = 0.35;
    },
    move(x, y, e) {
      if (ST.mode !== 'play') return;
      if (e.pointerType === 'touch' && !MC.act_) return;
      if (MC.act_ && MC.ptr && MC.ptr.id !== e.pointerId) return;
      MC.ptr = { x, y, id: e.pointerId };
      MC.g.zt = MC.t;
    },
    up(x, y, e) {
      if (MC.ptr && MC.ptr.id !== e.pointerId) return;
      const c = cell(),
        kurz = MC.act_ === 'mine' && MC.g.tc && MC.t - MC.g.tz < 0.28 && c && c.x === MC.g.tc.x && c.y === MC.g.tc.y;
      MC.act_ = null;
      if (kurz) nutze(c);
      if (e.pointerType === 'touch') MC.ptr = null;
    },
    wheel(d) {
      MC.g.sel = (MC.g.sel + (wahl('rad') ? -d : d) + 9) % 9;
      bar();
    },
    key(c) {
      const p = MC.g.p, X = Math.floor(p.x + p.f * 0.9), Y = Math.floor(p.y - 0.4);
      if (c === 'KeyE') craft();
      const m = /^Digit([1-9])$/.exec(c);
      if (m) {
        MC.g.sel = +m[1] - 1;
        bar();
      }
      if (c === 'KeyQ') {
        MC.g.pl = null;
        place({ x: X, y: Y });
      }
      if (c === 'KeyR')
        [[X, Y], [X, Y - 1], [Math.floor(p.x), Y], [Math.floor(p.x), Y + 1]].some(([x, y]) => nutze({ x, y }));
    },
    leave() {
      MC.act_ = null;
      MC.keyb = {};
      store();
      melde();
    },
  };
})();
