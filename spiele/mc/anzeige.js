'use strict';
/* „Meine Kraft“: Meldungen, Herzen, Luft und die Leiste unten.
   Läuft nur im Browser. */
MC.anzeige = (() => {
  const { B } = MC.bloecke;
  const { wzName } = MC.rezepte;
  const { wzUrl } = MC.texturen;
  const { HERZEN, LUFT, frei } = MC.ziele;
  const { have } = MC.figur;

  function win() {
    const r = S.rec.mc,
      m = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    over(
      `<div class="box"><h2>Drei Kristalle gefunden!</h2><p>Das war der erste Teil. Weiter unten gibt es Diamanten, die Unterwelt und den Wächter. Deine Welt ist gespeichert.</p><dl class="res"><div><dt>Deine Zeit</dt><dd>${m(MC.g.time)}</dd></div><div><dt>Bestzeit</dt><dd>${m(r.time)}</dd></div></dl><div class="stack"><button class="btn" data-act="resume">Weiterbauen</button><button class="btn alt" data-act="menu">Hauptmenü</button></div></div>`
    );
  }
  /* Meldungen zeigen sich nacheinander */
  const toast = m => {
      toast.l.push(m);
      if (toast.l.length === 1) zeig();
    },
    zeig = () => {
      const e = $('mcToast');
      if (!e || !toast.l.length) {
        toast.l = [];
        return;
      }
      e.textContent = toast.l[0];
      e.className = 'toast in';
      setTimeout(
        () => {
          e.className = 'toast';
          setTimeout(() => {
            toast.l.shift();
            zeig();
          }, 260);
        },
        toast.l.length > 2 ? 1300 : 2600
      );
    };
  toast.l = [];
  const LUFTBILD =
      '<svg viewBox="0 0 8 8" aria-hidden="true"><path d="M2 0h4v1h1v1h1v4H7v1H6v1H2V7H1V6H0V2h1V1h1z"/><path class="hi" d="M2 1h2v1H3v1H2z"/></svg>',
    luftleiste = () => {
      const { g } = MC;
      const e = $('mcLuft'), n = g.p.luft >= LUFT ? 0 : Math.ceil((g.p.luft / LUFT) * 10);
      if (!e || (e.n === n && e.v === g.p.luft >= LUFT)) return;
      e.n = n;
      e.v = g.p.luft >= LUFT;
      e.hidden = e.v;
      e.innerHTML = LUFTBILD.repeat(n);
      e.setAttribute('aria-label', `Luft: ${n} von 10`);
    };
  const HERZ = 'M1 0h3v1h1V0h3v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1z',
    hearts = () => {
      const e = $('mcHp');
      if (!e) return;
      const v = Math.max(0, MC.g.p.hp);
      e.setAttribute('aria-label', frei() ? '' : `${de(v)} von ${HERZEN} Herzen`);
      e.innerHTML = frei()
        ? ''
        : Array.from(
            { length: HERZEN },
            (_, i) =>
              `<svg viewBox="0 0 9 8" aria-hidden="true"><path class="off" d="${HERZ}"/>${v > i ? `<path d="${v >= i + 1 ? HERZ : 'M1 0h3v8H4V7H3V6H2V5H1V4H0V1h1z'}"/><path d="M1 1h2v1H2v1H1z" class="hi"/>` : ''}</svg>`
          ).join('');
    },
    de = v => String(v).replace('.', ',');
  const HANDBILD = '<svg viewBox="0 0 16 16"><path d="M5 2h2v5h1V1h2v6h1V2h2v7l-1 5H6L3 9V7h2z" fill="#e0a077"/></svg>',
    wzBild = (k, s) => (s ? `<img src="${wzUrl(k, s)}" alt="">` : HANDBILD),
    menge = n => {
      const k = have(n);
      return frei() ? '' : k > 999 ? '999+' : k;
    };
  function bar() {
    const { g } = MC;
    const e = $('mcBar');
    if (!e || !g) return;
    const s = g.wz.pick, nm = s ? wzName('pick', s)[0] : 'Hand';
    let o = `<button data-hud="slot" data-i="0" class="${g.sel === 0 ? 'on' : ''}" aria-label="${nm}">${wzBild('pick', s)}</button>`;
    g.hot.forEach((n, i) => {
      o += `<button data-hud="slot" data-i="${i + 1}" class="${g.sel === i + 1 ? 'on' : ''}" aria-label="${n ? B[n].n : 'Leer'}">${n ? `<img src="${MC.texturen.url(n)}" alt=""><b>${menge(n)}</b>` : ''}</button>`;
    });
    e.innerHTML = o;
    const n = g.hot[g.sel - 1];
    put('mcSel', g.sel === 0 ? nm : n ? B[n].n : '');
  }
  return { win, toast, luftleiste, hearts, wzBild, menge, bar };
})();
