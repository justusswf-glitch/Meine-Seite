'use strict';
/* Start der Seite: Weltwechsel, Knöpfe im Menü und am Spielfeld, gespeicherter Stand. Kommt beim Start als letzte Datei,
   nach dem ersten Spiel. Läuft nur im Browser. */
SEITE.start = (() => {
  const { eat, quiz } = SEITE.extras;
  const { HASH } = LADEN, root = document.documentElement;

  /* Weltwechsel. Fehlt das Spiel noch, kommt es erst. hash: auch die Adresse ändern, danach: was dann noch zu tun ist */
  function world(w, hash, danach) {
    document.querySelectorAll('[data-go]').forEach(b => b.setAttribute('aria-pressed', b.dataset.go === w));
    LADEN.spiel(w, () => {
      wechsle(w, hash);
      if (danach) danach();
    });
  }
  function wechsle(w, hash) {
    if (ST.g && ST.g.quit) ST.g.quit();
    if (ST.g && ST.g.leave) ST.g.leave();
    S.w = w;
    root.dataset.w = w;
    ST.g = GAMES[w];
    fit();
    toMenu();
    if (hash) {
      const s = $('stage');
      s.classList.remove('sw');
      void s.offsetWidth;
      s.classList.add('sw');
    }
    $('cv').setAttribute(
      'aria-label',
      { bf: 'Spielfeld „Stellung halten“', fn: 'Spielfeld „Letzte Insel“', mc: 'Spielfeld „Meine Kraft“' }[w]
    );
    if (GAMES[w].report) GAMES[w].report();
    if (window.Konto) Konto.zeige(true);
    eat();
    save();
    if (hash) location.hash = HASH[w];
  }
  document.querySelectorAll('[data-go]').forEach(b => {
    b.onclick = () => {
      if (b.dataset.go !== LADEN.ziel) world(b.dataset.go, true);
    };
    // Maus darüber, Finger darauf oder mit der Tastatur ausgewählt
    b.onpointerenter = b.onfocus = () => LADEN.voraus(b.dataset.go);
  });
  addEventListener('hashchange', () => {
    const w = LADEN.ausAdresse();
    if (w && w !== LADEN.ziel) world(w);
  });

  /* Menü- und HUD-Knöpfe */
  $('menu').addEventListener('click', e => {
    const l = e.target.closest('[data-lvl]');
    if (l) {
      S.lvl[S.w] = +l.dataset.lvl;
      save();
      l.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === l));
      Snd.klick(440, 520, 0.05, 0.03);
      return;
    }
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const a = b.dataset.act;
    Snd.klick();
    if (a === 'menu') toMenu();
    else if (a === 'resume') resume();
    else if (a === 'laden') LADEN.nochmal();
    else ST.g.act(a, b);
  });
  let tapped = 0;
  $('hud').addEventListener('pointerdown', e => {
    tapped = performance.now();
    const b = e.target.closest('[data-hud],[data-hold]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    if (b.dataset.hold) {
      ST.g.hold(b.dataset.hold, true);
      b.setPointerCapture(e.pointerId);
      return;
    }
    if (ST.mode === 'play') ST.g.hudAct(b.dataset.hud, b);
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
    $('hud').addEventListener(n, e => {
      const b = e.target.closest('[data-hold]');
      if (b) ST.g.hold(b.dataset.hold, false);
    });
  $('hud').addEventListener('click', e => {
    if (performance.now() - tapped > 900) {
      const b = e.target.closest('[data-hud]');
      if (b && ST.mode === 'play') ST.g.hudAct(b.dataset.hud, b);
    }
  });
  $('b-pause').onclick = () => (ST.mode === 'play' ? pause() : resume());
  const snd = () => {
    $('b-snd').setAttribute('aria-pressed', S.snd);
    $('b-mus').setAttribute('aria-pressed', S.mus !== false);
  };
  const tonKnopf = (id, f) => {
    $(id).onclick = () => {
      f();
      snd();
      save();
      Snd.ok();
      if (ST.mode === 'play') $('cv').focus({ preventScroll: true });
    };
  };
  // Musik gibt es in Battlefront und Minecraft
  tonKnopf('b-snd', () => {
    S.snd = !S.snd;
  });
  tonKnopf('b-mus', () => {
    S.mus = S.mus === false;
  });
  if (document.fullscreenEnabled && $('stage').requestFullscreen) {
    $('b-full').hidden = false;
    $('b-full').onclick = async () => {
      try {
        document.fullscreenElement ? await document.exitFullscreen() : await $('stage').requestFullscreen();
      } catch (e) {
        $('b-full').hidden = true;
      }
      if (ST.mode === 'play') $('cv').focus({ preventScroll: true });
    };
  }
  $('skinFile').onchange = e => {
    GAMES.mc.readSkin([...e.target.files]);
    e.target.value = '';
  };
  new ResizeObserver(() => {
    if (ST.g) fit();
  }).observe($('stage'));
  new IntersectionObserver(
    e => {
      ST.seen = e[0].isIntersecting;
      if (!ST.seen) pause();
    },
    { threshold: 0.08 }
  ).observe($('stage'));
  setInterval(
    () => {
      if (S.w === 'mc' && !document.hidden) GAMES.mc.show();
    },
    calm ? 1000 : 50
  );

  /* Start: gespeicherten Stand übernehmen, auch den der alten Fassung */
  function start(d) {
    let alt = null;
    try {
      alt = Object.keys(localStorage).find(k => k !== KEY && /^was-\w+-zockt$/.test(k));
    } catch (e) {} // ohne Speicher gibt es keinen alten Stand
    const old = alt && load(alt),
      o = d && d.w ? d : load(KEY) || (old && { w: old.w, bf: old.bf, fn: old.fn, mc: old.mc, srv: old.srv, q: old.q });
    if (o && HASH[o.w])
      S = {
        ...S, ...o, rec: { ...o.rec }, lvl: { ...S.lvl, ...o.lvl },
        q: Array.isArray(o.q) && o.q.length === 4 ? o.q : S.q,
      };
    snd();
    quiz();
    inputs();
    const w = LADEN.ausAdresse() || S.w;
    // Ein sehr alter Stand kann ein anderes Spiel wollen als das, was schon da ist. Dann von dort aus wechseln
    if (!LADEN.da(w)) world(Object.keys(HASH).find(LADEN.da));
    world(w);
    if (window.Konto) Konto.anzeige.bereit();
    requestAnimationFrame(t => {
      _last = t;
      frame(t);
    });
  }
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => S);
  if (hot?.ready) hot.ready(start);
  else start(hot?.data);
  return { world };
})();
