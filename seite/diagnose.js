'use strict';
/* Wofür: die Diagnose. laden.js holt sie nur mit ?debug in der Adresse, und dann als letzte Datei. Zeigt Bildrate,
   Spielzustand, Saat, letzte Ereignisse und Fehler, ein Knopf kopiert alles.
   ?debug&saat=123 beginnt jede Runde allein mit dieser Saat: gleiche Insel, gleiche Gegner, gleiche Wellen. Danach
   zählt wieder der gewöhnliche Zufall. In Minecraft gehört die Saat in das Feld beim Anlegen einer Welt.
   In den Bericht kommt nur, was hier mit Namen aufgezählt ist. Nie das Konto, Passwörter, Anmeldeschlüssel oder die
   Namen von Mitspielern. Läuft nur im Browser. */
SEITE.diagnose = (() => {
  const { t } = SPRACHE;
  const mitschreiben = o => {
    for (const k of Object.keys(o)) {
      const alt = o[k];
      o[k] = (...a) => {
        if (ST.mode !== 'menu') merke(k, a); // hinter dem Menü läuft nur eine Vorführung
        return alt.apply(o, a);
      };
    }
  };
  /* Je Spiel: seine Runde, was davon im Bericht steht (Listen mit ihrer Länge) und wo alle Ereignisse vorbeikommen.
     Ist das Spiel noch nicht geladen, gibt es BF, FN oder MC nicht, darum steht alles in Funktionen */
  const SPIEL = {
    bf: {
      g: () => (BF.on ? BF.on.g : BF.g),
      felder: 'karte lv wave phase ev hp uhr en foe my kap tu kills score tages koop',
      horche: () => mitschreiben(BF.zeige),
    },
    fn: {
      g: () => FN.g,
      felder: 'mode tg time all men red bul p.hp p.sh p.x p.y p.z p.i p.k p.wood st.ph st.r st.wait',
      horche: () => mitschreiben(FN.zeige),
    },
    mc: {
      g: () => MC.g,
      felder: 'mode time day dr nr crit fx tnt p.x p.y p.hp p.luft lv xp goal sel',
      horche() {
        const { um } = MC.fluss, alt = um.sag;
        um.sag = (was, ...a) => {
          if (ST.mode !== 'menu') merke(was === 'ton' ? `ton ${a[0]}` : was, a);
          alt(was, ...a);
        };
      },
    },
  };

  /* ---------- Ereignisse ---------- */
  const letzte = [], rund = v => Math.round(v * 100) / 100;
  // Nur Zahlen kommen mit: In Texten und Figuren stecken Namen von Mitspielern
  function merke(name, a = []) {
    const z = letzte[letzte.length - 1], neu = { t: performance.now() / 1000, a: a.filter(Number.isFinite), n: 1 };
    if (z && z.name === name) Object.assign(z, neu, { n: z.n + 1 });
    else letzte.push({ name, ...neu });
    if (letzte.length > 30) letzte.shift();
  }
  const horcht = new Set(), wunsch = (/[?&]saat=(\d{1,10})\b/.exec(location.search) || [])[1];
  let saat = '–';
  /* Legt sich vor play() und setMode() aus buehne.js */
  const altPlay = play, altModus = setMode;
  play = (...a) => {
    if (!horcht.has(S.w)) SPIEL[S.w].horche();
    horcht.add(S.w);
    const n = wunsch ? +wunsch : neueSaat(), zufaellig = Math.random;
    // Nur für den Anfang: Aus Math.random kommt auch die Kennung neuer Welten, die darf sich nie wiederholen
    Math.random = zufall(n);
    try {
      altPlay(...a);
    } finally {
      Math.random = zufaellig;
    }
    saat = online() ? (a[0] && a[0].saat) || '–' : n;
  };
  setMode = m => {
    altModus(m);
    merke(`${S.w} ${m}`);
  };

  /* ---------- Bildrate ---------- */
  let bilder = 0, vor = performance.now(), seit = vor, lang = 0, fps = 0, ms = 0;
  function bild(j) {
    bilder++;
    lang = Math.max(lang, j - vor);
    vor = j;
    requestAnimationFrame(bild);
  }
  function messe() {
    const j = performance.now();
    fps = Math.round((bilder * 1000) / (j - seit));
    ms = Math.round(lang);
    bilder = lang = 0;
    seit = j;
  }

  /* ---------- Bericht ---------- */
  const wert = (g, pfad) => {
    const v = pfad.split('.').reduce((o, k) => (o ? o[k] : undefined), g);
    return `${pfad}=${typeof v === 'number' ? rund(v) : Array.isArray(v) ? v.length : v}`;
  };
  const mal = z => (z.n > 1 ? ` ×${z.n}` : '');
  function bericht() {
    const { g, felder } = SPIEL[S.w], G = g();
    const fassung = document.querySelector('script[src^="gemeinsam/dateien.js"]').src.split('?')[1];
    return [
      ['Bildrate', t(`${fps} FPS, längstes Bild ${ms} ms`)],
      ['Spiel', fehler.wo() + (online() ? ' online' : '')],
      ['Saat', S.w === 'mc' && G ? G.s : saat],
      ['Zustand', G ? felder.split(' ').map(f => wert(G, f)).join(' ') : '–'],
      ['Ereignisse', letzte.map(z => `\n${z.t.toFixed(1)} ${z.name} ${z.a.map(rund).join(' ')}${mal(z)}`).join('')],
      ['Fehler', fehler.liste.map(f => `\n${f.text}${mal(f)}`).join('') || '–'],
      ['Fassung', `${FASSUNG}, ${fassung}, ${new Date().toISOString()}`],
      ['Browser', `${innerWidth}×${innerHeight} ×${devicePixelRatio}, ${navigator.userAgent}`],
    ]
      .map(([k, v]) => `${t(k)}: ${v}`)
      .join('\n');
  }

  /* ---------- Anzeige ---------- */
  const neu = (tag, ...stil) => Object.assign(document.createElement(tag), { style: stil.join(';') });
  const kasten = neu(
      'details', 'position:fixed;left:8px;bottom:8px;z-index:9999;max-width:min(440px,calc(100vw - 16px))',
      'padding:6px 10px;border-radius:8px;background:#10141cea;color:#e6edf7;font:12px/1.45 ui-monospace,monospace'
    ),
    kopf = neu('summary', 'cursor:pointer;padding:4px 0'),
    text = neu('pre', 'margin:6px 0;max-height:40vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit'),
    knopf = neu('button', 'padding:8px 14px;border:0;border-radius:6px;background:#ffd23f;color:#10141c;font:inherit');
  knopf.textContent = 'Kopieren';
  kasten.open = !ST.touch;
  text.setAttribute('translate', 'no');
  kasten.append(kopf, text, knopf);
  function zeige() {
    messe();
    kopf.textContent = `${fps} FPS`;
    // wer gerade etwas davon markiert, behält seine Auswahl
    const wahl = getSelection();
    if (kasten.open && (wahl.isCollapsed || !text.contains(wahl.anchorNode))) text.textContent = bericht();
  }
  knopf.onclick = async () => {
    text.textContent = bericht();
    try {
      await navigator.clipboard.writeText(text.textContent);
      knopf.textContent = 'Kopiert';
      setTimeout(() => (knopf.textContent = 'Kopieren'), 2000);
    } catch (e) {
      getSelection().selectAllChildren(text); // ohne Zwischenablage ist alles markiert und lässt sich von Hand kopieren
    }
  };
  // Tasten sollen nach einem Klick wieder das Spiel steuern und nicht den Kasten
  kasten.addEventListener('click', () => ST.mode === 'play' && $('cv').focus({ preventScroll: true }));
  // im Vollbild ist nur zu sehen, was im Spielfeld liegt
  const haenge = () => (document.fullscreenElement || document.body).append(kasten);
  document.addEventListener('fullscreenchange', haenge);
  haenge();
  requestAnimationFrame(bild);
  setInterval(zeige, 500);
  return { bericht };
})();
