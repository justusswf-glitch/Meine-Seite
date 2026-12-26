'use strict';
/* Neben dem Spielfeld: Fortnite-Statistik, der Rechner, wann Justus zum Essen kommt, und das Quiz.
   Läuft nur im Browser. */
const SEITE = {};
SEITE.extras = (() => {
  const { SPIEL } = ERFOLGE;
  const min = n => n + (n === 1 ? ' Minute' : ' Minuten');
  let stats = null;

  /* Fortnite-Statistik aus stats.json */
  const de = (n, d) => Number(n).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
  function career(d) {
    if (!d || !Number.isFinite(d.matches) || !d.matches) return;
    stats = d;
    const avg = d.minutes / d.matches;
    put('c-name', d.name);
    put('c-season', d.season || 'Aktuelle Season');
    put('c-level', d.level);
    put('c-wins', num(d.wins));
    put('c-of', `${d.wins === 1 ? 'Sieg' : 'Siege'} in ${num(d.matches)} Matches`);
    put('c-rate', de(d.winRate, 1) + ' % Siegquote');
    put('c-kd', de(d.kd, 2));
    put('c-kills', num(d.kills));
    put('c-kpm', de(d.killsPerMatch, 2));
    put('c-time', num(d.minutes / 60) + ' Std.');
    put('c-avg', num(avg) + ' Min.');
    const n = Math.min(150, d.matches), w = Math.round((d.wins / d.matches) * n);
    $('c-ticks').innerHTML = Array.from({ length: n }, (_, i) => (i < w ? '<i class="w"></i>' : '<i></i>')).join('');
    const t = new Date(d.updated);
    if (!isNaN(t))
      put(
        'c-date',
        `Stand: ${t.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' })}, Quelle: ${d.source}`
      );
    if (S.w === 'fn') eat();
  }
  fetch('stats.json', { cache: 'no-store' })
    .then(r => (r.ok ? r.json() : null))
    .then(career)
    .catch(e => fehler(e, 'stats.json'));

  /* Essen */
  let msg = '';
  function eat() {
    const mc = S.w === 'mc', r = $('range'), max = mc ? 2000 : 20;
    r.max = max;
    r.step = mc ? 50 : 1;
    r.min = 0;
    r.value = S[S.w];
    const v = +r.value;
    r.style.setProperty('--p', (v / max) * 100 + '%');
    $('solo').setAttribute('aria-pressed', !S.srv);
    $('server').setAttribute('aria-pressed', S.srv);
    $('slide').hidden = mc && !S.srv;
    put(
      'rl',
      mc
        ? `Ich bin ${v.toLocaleString('de')} Blöcke von meiner Basis entfernt`
        : `Die Runde läuft seit ${v === 1 ? '1 Minute' : v + ' Minuten'}`
    );
    put('r0', mc ? 'direkt zu Hause' : 'gerade gestartet');
    put('r1', mc ? 'weit draußen' : 'gleich vorbei');
    let m;
    if (mc && !S.srv) {
      m = 0;
      put('why', 'Allein kann ich das Spiel jederzeit anhalten. Keine Ausreden.');
    } else if (mc) {
      const s = Math.round(v / 5.6);
      m = Math.ceil(s / 60);
      put(
        'why',
        v
          ? `Ein Server läuft weiter, also muss ich erst in Sicherheit: ${v.toLocaleString('de')} Blöcke im Sprint sind rund ${s} Sekunden.`
          : 'Ich stehe schon in Sicherheit und kann mich einfach ausloggen.'
      );
    } else {
      m = 20 - v;
      const a = stats && Math.round(stats.minutes / stats.matches);
      put(
        'why',
        S.w === 'fn'
          ? `So lange dauert die Runde noch, wenn ich bis zum Schluss durchhalte.${a ? ` Im Schnitt bin ich nach ${a} Minuten raus.` : ''}`
          : 'So lange dauert die Schlacht noch. Früher raus geht, aber dann fehlt meinem Team einer.'
      );
    }
    put('lead', m ? 'Ich bin da in etwa' : 'Ich komme');
    put('out', m ? min(m) : 'Sofort');
    $('bar').hidden = mc;
    $('bar').firstElementChild.style.width = (v / max) * 100 + '%';
    put(
      'pasta',
      m > 10
        ? `Nudeln mit 10 Minuten Kochzeit: in ${min(m - 10)} ins Wasser.`
        : m === 10
          ? 'Nudeln mit 10 Minuten Kochzeit: jetzt ins Wasser.'
          : `Nudeln mit 10 Minuten Kochzeit: jetzt ins Wasser, dann kann ich noch ${m > 7 ? 'kurz ' : ''}den Tisch decken.`
    );
    msg =
      m >= 10
        ? `Essen ist in ${min(m)} fertig. Spiel die Runde zu Ende, aber fang keine neue an!`
        : `Essen ist in 10 Minuten fertig. Komm bitte ${m ? 'in ' + min(m) : 'jetzt'} und deck den Tisch!`;
    put('copy', 'Nachricht an Justus kopieren');
  }
  $('range').oninput = e => {
    S[S.w] = +e.target.value;
    eat();
    save();
  };
  $('solo').onclick = () => {
    S.srv = false;
    eat();
    save();
  };
  $('server').onclick = () => {
    S.srv = true;
    eat();
    save();
  };
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(SPRACHE.t(msg));
      put('copy', 'Kopiert');
    } catch (e) {
      put('copy', msg);
    }
  };

  /* Quiz */
  const Q = [
    [
      'Wie viel Zeit hast du?', ['mc', 'Den ganzen Abend'], ['fn', 'Eine Runde, dann ist Schluss'],
      ['bf', 'Genug für zwei, drei Schlachten'],
    ],
    [
      'Was macht dir am meisten Spaß?', ['bf', 'Mitten im Getümmel sein'], ['mc', 'In Ruhe etwas bauen'],
      ['fn', 'Bis zum Schluss übrig bleiben'],
    ],
    [
      'Mit wem spielst du am liebsten?', ['fn', 'Im kleinen Trupp mit Freunden'],
      ['bf', 'In einem richtig großen Team'], ['mc', 'Allein oder gemütlich zu zweit'],
    ],
    [
      'Du wirst erwischt. Was jetzt?', ['bf', 'Sofort wieder rein'], ['fn', 'Egal, nächste Runde'],
      ['mc', 'Zurücklaufen und Sachen holen'],
    ],
  ];
  const FITS = {
    bf: 'Du willst Action ohne lange Vorbereitung, und ein großes Team um dich herum stört dich nicht.',
    fn: 'Du magst kurze Runden, einen kleinen Trupp und Spannung bis zur letzten Minute.',
    mc: 'Du brauchst keinen Gegner und keinen Countdown. Gib dir ein paar Blöcke, und du bist beschäftigt.',
  };
  $('qs').innerHTML = Q.map(
    ([t, ...o], i) =>
      `<fieldset><legend>${t}</legend>${o.map(([w, l]) => `<label class="opt"><input type="radio" name="q${i}" id="q${i}-${w}" value="${w}"><span>${l}</span></label>`).join('')}</fieldset>`
  ).join('');
  let win = 'mc';
  function quiz() {
    const n = { bf: 0, fn: 0, mc: 0 }, a = S.q.filter(Boolean);
    a.forEach(w => n[w]++);
    S.q.forEach((w, i) => document.querySelectorAll(`[name=q${i}]`).forEach(r => (r.checked = r.value === w)));
    $('bars').innerHTML = Object.keys(n)
      .map(
        w =>
          `<div class="row"><span>${SPIEL[w]}</span><div class="meter"><i style="width:${n[w] * 25}%"></i></div><span>${n[w]}</span></div>`
      )
      .join('');
    const top = Math.max(...Object.values(n)),
      lead = Object.keys(n).filter(w => n[w] === top),
      done = a.length === 4;
    win = lead[0];
    $('try').hidden = !done;
    $('again').hidden = !a.length;
    put(
      'rh',
      done
        ? lead.length > 1
          ? `${SPIEL[lead[0]]} oder ${SPIEL[lead[1]]}`
          : `Dein Spiel: ${SPIEL[win]}`
        : a.length
          ? `Noch ${4 - a.length === 1 ? 'eine Frage' : 4 - a.length + ' Fragen'}`
          : 'Vier Fragen, ein Spiel'
    );
    put(
      'rp',
      done
        ? lead.length > 1
          ? 'Unentschieden. Probier beide Mini-Spiele aus und entscheide danach.'
          : FITS[win]
        : 'Beantworte alle vier, dann steht hier dein Ergebnis.'
    );
  }
  $('qs').onchange = e => {
    S.q[+e.target.name[1]] = e.target.value;
    quiz();
    save();
  };
  $('again').onclick = () => {
    S.q = [null, null, null, null];
    quiz();
    save();
  };
  $('try').onclick = () => {
    SEITE.start.world(win, true);
    $('top').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  };
  return { eat, quiz };
})();
