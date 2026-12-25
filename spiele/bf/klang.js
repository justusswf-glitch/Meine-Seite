'use strict';
/* „Stellung halten“: Klänge abspielen und die Musik im Takt halten, über das Mischpult aus gemeinsam/klang.js.
   Gerechnet wird im Leerlauf, solange das Menü offen ist. Was noch fehlt, wenn es gebraucht wird, entsteht in dem
   Moment.
   Läuft nur im Browser. */
BF.klang = (() => {
  const { quelle, hertz, einzeln, stereo, puffer, hole, vorrat, zu, pult, stumm, voll } = Snd;
  const { min, max, floor } = Math;
  const { TON, BETT, KARTENBETT, EVBETT } = BF.toene;
  const { schritt, INSTR, SCHLAG, STUECK } = BF.musik;

  let P = null, M = null, L = null, uhr = 0, donner = 0, alarm = 0, zeitF = 1;
  const letzte = {};
  const klang = (n, i) => ['k' + n + i, einzeln(TON[n].d, TON[n].f, i)],
    bett = n => ['b' + n, stereo(7.4, BETT[n].f)],
    schl = n => ['s' + n, einzeln(...SCHLAG[n])],
    instr = (n, m) => {
      const [d, f, e] = INSTR[n], F = f(hertz(m));
      return ['m' + n + m, e ? stereo(d, F) : einzeln(d, F)];
    };
  /* Klang n abspielen. x: links -1 bis rechts 1. o: v lauter oder leiser, r höher oder tiefer, at Sekunden später. Gibt
     etwas zum Anhalten zurück. */
  function spiel(n, x = 0, o = {}) {
    const D = TON[n];
    if (!D || !(P = pult())) return null;
    const { c, duck } = P, t = c.currentTime + (o.at || 0);
    if (!o.at) {
      if (t - (letzte[n] ?? -9) < D.min) return null;
      letzte[n] = t;
    }
    if (voll() && D.v < 0.3) return null;
    if (D.du) {
      duck.gain.cancelScheduledValues(t);
      duck.gain.setTargetAtTime(0.42, t, 0.03);
      duck.gain.setTargetAtTime(1, t + D.du, 0.35);
    }
    const q = quelle(
      puffer(klang(n, floor(Math.random() * D.n))),
      P.fx,
      D.v * (o.v || 1),
      x,
      D.h,
      (o.r || 1) * (1 + (Math.random() - 0.5) * D.j * 2) * zeitF,
      t
    );
    return {
      stopp() {
        q.g.gain.setTargetAtTime(0, c.currentTime, 0.03);
        q.s.stop(c.currentTime + 0.2);
      },
    };
  }
  const pegel = () => (S.mus === false || !M ? 0 : ST.mode === 'pause' ? 0.12 : 0.32);
  /* Musik: Was noch nicht gerechnet ist, bleibt still, statt das Spiel anzuhalten */
  const AUS = {
    note(n, m, v, len, x = 0) {
      const b = Math.round(m / 3) * 3, e = INSTR[n][2], p = hole('m' + n + b);
      if (!p) return;
      const q = quelle(p, P.tief, e ? 0 : v, x, 0, 2 ** ((m - b) / 12), M.t), g = q.g.gain;
      if (e) {
        q.s.loop = true;
        g.setTargetAtTime(v, M.t, 0.35);
        g.setTargetAtTime(0, M.t + len, 0.3);
        q.s.stop(M.t + len + 1.6);
      } else if (n === 'horn') {
        g.setTargetAtTime(0, M.t + len, 0.12);
        q.s.stop(M.t + len + 0.8);
      }
    },
    schlag(n, v) {
      const p = hole('s' + n);
      if (p) quelle(p, P.tief, v, 0, 0, 1, M.t);
    },
  };
  const umgebung = Snd.umgebung({
    bett,
    ziel: () => P.natur,
    laut: (n, v) => v * BETT[n].v,
    ein: 0.8,
    aus: 0.5,
    rest: 2.5,
  });
  const dichte = l =>
    l.ph !== 'kampf' || ST.mode === 'pick'
      ? 0
      : l.boss
        ? 4
        : min(3, max(l.hp < 25 ? 3 : 1, 1 + (l.w >= 3) + (l.w >= 7 || l.en >= 12)));
  /* Läuft alle 50 ms, solange eine Runde läuft, und plant die Musik ein Stück voraus */
  function takt() {
    const da = ST.g === GAMES.bf && L && (ST.mode === 'play' || ST.mode === 'pick' || ST.mode === 'pause');
    if (!da) {
      if (P) {
        M = null;
        zu(P.musik.gain, 0, 0.4);
        umgebung({});
      }
      clearInterval(uhr);
      uhr = 0;
      L = null;
      zeitF = 1;
      return;
    }
    if (!S.snd) {
      if (stumm()) umgebung({});
      return;
    }
    if (document.hidden || !(P = pult())) return;
    const l = L(), t = P.c.currentTime, ruhe = ST.mode === 'pause';
    if (!l) return;
    zeitF = l.zl > 0 ? 0.8 : 1;
    zu(P.musik.gain, pegel(), 0.25);
    zu(P.tief.frequency, ruhe ? 420 : l.zl > 0 ? 900 : l.hp < 25 && l.ph === 'kampf' ? 5200 : 16000, 0.15);
    zu(P.natur.gain, ruhe ? 0.3 : 1, 0.3);
    const ev = l.ph === 'kampf' ? EVBETT[l.ev] : null,
      soll = { [l.ka === 3 && l.ak === 2 ? 'lava' : KARTENBETT[l.ka] || 'wind']: ev ? 0.6 : 1 };
    if (ev) soll[ev] = 1;
    umgebung(soll);
    if (!ruhe) {
      if (((l.ev === 'blitz' && l.ph === 'kampf') || (l.ka === 4 && l.ak > 0)) && t > donner) {
        if (donner) spiel('donner', Math.random() * 1.4 - 0.7, { v: 0.5 + Math.random() * 0.6 });
        donner = t + 3 + Math.random() * 7;
      }
      if (l.hp < 25 && l.ph === 'kampf' && t > alarm) {
        alarm = t + 1.7;
        spiel('alarm');
      }
    }
    if (M.t < t) M.t = t + 0.06; // Anfang, oder die Seite hing kurz
    while (M.t < t + 0.22) {
      if (M.n % 8 === 0) {
        const st = dichte(l);
        if (st !== M.st) {
          if ((st > 0 && M.st <= 0) || st === 4) {
            AUS.schlag('becken', 0.22);
            AUS.schlag('taiko', 0.5);
          }
          if ((st === 4) !== (M.st === 4) || M.st < 0) M.n = 0;
          M.st = st;
        }
        M.d = 15 / ((STUECK[l.ka] || STUECK[0]).b + (st === 4 ? 10 : 0));
      }
      if (S.mus !== false) {
        schritt({ n: M.n, st: M.st, ka: l.ka, ak: l.ak, d: M.d }, AUS);
        if (l.hp < 25 && M.st > 0 && M.n % 8 === 0) AUS.schlag('herz', 0.55);
      }
      M.n++;
      M.t += M.d;
    }
  }
  /* f sagt, wie es gerade steht: ka Karte, ak Akt, w Welle, ph Phase, boss, hp, en Zahl der Gegner, zl Zeitlupe, ev
     Katastrophe */
  function start(f) {
    L = f;
    M = { n: 0, t: 0, st: -1, d: 0.15 };
    donner = alarm = 0;
    vorab(f().ka);
    if (!uhr) uhr = setInterval(takt, 50);
    takt();
  }
  /* Im Leerlauf vorrechnen: alle Klänge, dann Schlagzeug und Töne der Musik für die Karte (-1: noch offen) */
  const fertigK = new Set();
  function vorab(ka) {
    const l = [],
      neu = a => l.push(a);
    for (const n in SCHLAG) neu(schl(n));
    for (const n in TON) for (let i = 0; i < TON[n].n; i++) neu(klang(n, i));
    if (ka >= 0 && !fertigK.has(ka)) {
      fertigK.add(ka);
      neu(bett(KARTENBETT[ka]));
      const nimm = {
        note(i, m) {
          neu(instr(i, Math.round(m / 3) * 3));
        },
        schlag() {},
      };
      for (const ak of [0, 1, 2])
        for (const st of [1, 2, 3, 4, 0]) for (let n = 0; n < 256; n++) schritt({ n, st, ka, ak, d: 0.1 }, nimm);
    }
    vorrat(l);
  }
  return { start, spiel, vorab };
})();
