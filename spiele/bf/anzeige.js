'use strict';
/* „Stellung halten“: Meldungen in der Mitte und alle Leisten am Rand.
   Läuft nur im Browser. */
BF.anzeige = (() => {
  const { TAGW, gross, ART, TIPP, EVT, FAEH } = BF.werte;
  const { HOT, RCD, FCD, zuSehen, meinTu } = BF.stand;
  const { stoert } = BF.faehigkeiten;

  /* Meldungen in der Mitte, eine nach der anderen. Rang 0 fällt weg, wenn schon etwas steht, Rang 2 verdrängt alles. */
  let mq = [],
    mT = 0,
    mP = 0;
  function msg(m, ms = 1900, p = 1) {
    if (mT > 0 && (p < mP || (p === mP && p < 2))) {
      if (p > 0 && mq.length < 3 && !mq.some(x => x[0] === m)) mq.push([m, ms, p]);
      return;
    }
    put('bfMsg', m);
    mT = ms / 1000;
    mP = p;
  }
  function msgSchritt(dt) {
    if (mT <= 0) return;
    mT -= dt;
    if (mT > 0) return;
    const n = mq.shift();
    if (n) {
      put('bfMsg', n[0]);
      mT = n[1] / 1000;
      mP = n[2];
    } else {
      put('bfMsg', '');
      mP = 0;
    }
  }
  const msgLeer = () => {
    mq = [];
    mT = 0;
    mP = 0;
    put('bfMsg', '');
  };
  function tipp(type) {
    S.bfNeu = S.bfNeu || {};
    if (S.bfNeu[type]) return;
    S.bfNeu[type] = 1;
    save();
    msg(TIPP[type], 3800, 1);
  }
  /* ---------- Leisten ---------- */
  let hudS = '';
  function hudZeigen(neu) {
    const { rail, on } = BF;
    const G = zuSehen(), u = meinTu();
    if (!G || !u || !$('bfW')) return;
    const T = G.uhr, w = G.wave, boss = G.en.find(gross), st = stoert();
    if (st && !hudZeigen.st) BF.effekte.ton('stoer');
    hudZeigen.st = st;
    const noch = on ? on.noch : G.q.filter(x => x[1] !== 'stein').length + G.en.filter(e => !e.weg).length;
    put('bfW', w ? `Welle ${w}${G.tages ? '/' + TAGW : ''}` : 'Welle 1');
    put('bfN', noch === 1 ? '1 Gegner' : noch + ' Gegner');
    put('bfS', num(u.score));
    put('bfC', '×' + Math.floor(u.combo));
    if (on) put('bfT', `Team ${num(on.team)}`);
    const ef = [];
    if (T < u.dreiBis) ef.push(`Dreifachschuss ${Math.ceil(u.dreiBis - T)} s`);
    if (G.zl > 0) ef.push(`Zeitlupe ${Math.ceil(G.zl)} s`);
    if (G.kup > 0) ef.push(`Reflektor ${Math.ceil(G.kup)} s`);
    if (G.ev && G.phase === 'kampf') ef.push(EVT[G.ev][0] + (G.wind ? (G.wind > 0 ? ' →' : ' ←') : ''));
    if (st) ef.push('Störer aktiv');
    const s = ef.join(' · ');
    if (s !== hudS) {
      hudS = s;
      put('bfFx', s);
    }
    const bb = $('bfBoss');
    if (bb) {
      if (!!boss === bb.hidden || neu) {
        bb.hidden = !boss;
        if (boss) put('bfBn', ART[boss.type][2]);
      }
      if (boss) {
        const v =
          boss.type === 'boss' ? boss.cores.reduce((a, c) => a + Math.max(0, c), 0) / (boss.cm * 3) : boss.hp / boss.hm;
        bb.style.setProperty('--v', clamp(v, 0, 1) * 100 + '%');
        bb.classList.toggle('wild', !!(boss.wild || boss.offen));
      }
    }
    const cells = $('bfH').children, n = Math.ceil((G.hp / 100) * cells.length);
    if (hudZeigen.n !== n || neu) {
      hudZeigen.n = n;
      [...cells].forEach((c, i) => (c.className = i < n ? 'on' : ''));
      $('bfH').dataset.low = n < 4;
    }
    const h = $('bfHeat'), hot = u.hotBis > T;
    h.classList.toggle('hot', hot);
    h.style.setProperty('--h', hot ? clamp(1 - (u.hotBis - T) / HOT(u), 0, 1) : u.heat);
    h.classList.toggle('boost', T < u.boostBis);
    const r = $('bfR'), cd = RCD(u), bereit = T >= u.railBis;
    r.style.setProperty('--c', bereit ? 1 : clamp(1 - (u.railBis - T) / cd, 0, 1));
    r.classList.toggle('ready', bereit && u.rq < 0);
    r.classList.toggle('lade', u.rq >= 0);
    r.classList.toggle('scharf', !!rail && rail.scharf);
    const A = $('bfA'), fb = T >= u.fBis && !st;
    if (neu || hudZeigen.f !== u.fa) {
      hudZeigen.f = u.fa;
      A.querySelector('path').setAttribute('d', FAEH[u.fa].icon);
      A.setAttribute('aria-label', 'Fähigkeit: ' + FAEH[u.fa].n);
    }
    A.style.setProperty('--c', T >= u.fBis ? 1 : clamp(1 - (u.fBis - T) / FCD(u), 0, 1));
    A.classList.toggle('ready', fb);
    A.classList.toggle('ion', st);
    const e = $('bfE'), ion = G.ev === 'ion' && G.phase === 'kampf';
    e.style.setProperty('--c', ion ? 0 : 1 - G.emp / G.empMax);
    e.classList.toggle('ready', !G.emp && !ion);
    e.classList.toggle('ion', ion);
    if (ion !== hudZeigen.ion || neu) {
      hudZeigen.ion = ion;
      e.innerHTML = ion ? 'EMP<small>gestört</small>' : `EMP${ST.touch ? '' : ' <kbd>E</kbd>'}`;
    }
    const v = $('bfV'), da = on ? on.hilfeDa : G.hilfeDa && !G.hilfe;
    if (v.hidden === da) v.hidden = !da;
    if (on && da) put('bfVn', on.hilfeN ? `${on.hilfeN}/2` : '');
  }
  return { msg, msgSchritt, msgLeer, tipp, hudZeigen };
})();
