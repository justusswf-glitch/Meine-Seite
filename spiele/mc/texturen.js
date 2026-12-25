'use strict';
/* „Meine Kraft“: Bilder holen, einmal gemalt und dann gemerkt. original.js legt sich als Weiche vor tex, url und wand,
   darum immer mit vollem Namen rufen.
   Läuft nur im Browser. */
MC.texturen = (() => {
  const { B } = MC.bloecke;
  const { ton, paint, speck } = MC.malen;
  const { ALT, STOFF } = MC.stoffe;
  const { karte, DING, werkzeug } = MC.dingbilder;

  const bilder = [], dunkler = [], adressen = [], wzB = {};
  function malen(n) {
    if (n < 13) return paint(...ALT[n]);
    const q = B[n], [k, ...a] = q.t;
    if (q.item)
      return paint(n, p =>
        karte(
          p,
          DING[k],
          {
            a: a[0], b: ton(a[0], -0.25), c: ton(a[0], 0.4), d: ton(a[0], -0.6), h: '#8f6034', s: '#4f8a30',
            w: '#ffffff',
          },
          Math.floor((16 - DING[k].split(' ').length) / 2)
        )
      );
    const [art, extra] = k.split('+');
    return paint(n * 7 + 3, (p, r, x) => {
      (q.an && (art === 'tuer' || art === 'eisentuer') ? STOFF.offen : STOFF[art])(p, r, a[0] || q.c, x, a[1], q);
      x.setTransform(1, 0, 0, 1, 0, 0);
      if (extra === 'moos') speck(p, r, ['#5f7a2e', '#7a9a3c', '#4a6322'], 20, 3);
      if (extra === 'riss')
        for (const [X, Y, w, h] of [
          [3, 1, 1, 4], [4, 5, 3, 1], [7, 5, 1, 4], [11, 8, 1, 5], [8, 9, 3, 1], [1, 11, 4, 1],
        ])
          p(X, Y, '#00000066', w, h);
      if (extra === 'licht') {
        for (const X of [3, 10]) p(X, 5, '#ffe27a', 3, 3);
        p(3, 10, '#ffe27a', 10, 3);
        p(5, 10, '#de7f1e', 2, 1);
        p(9, 12, '#de7f1e', 2, 1);
      }
      if (extra === 'wein')
        for (const [X, Y, h] of [[3, 2, 4], [9, 1, 6], [12, 8, 5], [5, 9, 4]]) {
          p(X, Y, '#8a3cff', 1, h);
          p(X, Y + h - 1, '#d9b0ff');
        }
    });
  }
  const tex = n => bilder[n] || (bilder[n] = malen(n));
  /* Dieselbe Fläche als Höhlenwand dahinter */
  const hoehle = c => getoent(c, 'rgba(14,7,10,0.62)'),
    wand = n => dunkler[n] || (dunkler[n] = hoehle(tex(n)));
  const url = n => adressen[n] || (adressen[n] = tex(n).toDataURL()),
    wzUrl = (k, s) => wzB[k + s] || (wzB[k + s] = werkzeug(k, s).toDataURL());
  /* Die Seite selbst benutzt fünf der Blöcke als Hintergrund */
  function start() {
    const r = document.documentElement.style,
      d = (n, a) => getoent(tex(n), `rgba(18,9,4,${a})`).toDataURL();
    r.setProperty('--t-earth', `url(${d(2, 0.5)})`);
    r.setProperty('--t-stone', `url(${url(3)})`);
    r.setProperty('--t-slate', `url(${d(4, 0.42)})`);
    r.setProperty('--t-plank', `url(${url(7)})`);
    r.setProperty('--t-turf', `url(${url(1)})`);
  }
  return { tex, hoehle, wand, url, wzUrl, start };
})();
