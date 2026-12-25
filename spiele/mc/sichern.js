'use strict';
/* „Meine Kraft“: Welt anlegen, öffnen und in Text verwandeln. Alte Welten ziehen dabei um.
   Läuft auch auf dem Server. */
MC.sichern = (() => {
  const { CW, WY, TIEF, WEIT, ALTY, ENDM, GRENZE } = MC.werte;
  const { ANZ } = MC.bloecke;
  const { hoehe } = MC.oberflaeche;
  const { wegwerfen, at, set } = MC.welt;

  /* Früher stand in jeder Welt ein Starthaus. Beim ersten Laden kommt es weg, aber nur seine eigenen Blöcke: Was jemand
     dort gebaut hat, bleibt. Nur einmal je Welt (oh in der Datei), sonst verschwände, was später genauso dort steht. */
  function hausWeg() {
    const y = hoehe(0),
      weg = (X, Y, n) => {
        if (at(X, y - Y) === n) set(X, y - Y, 0);
      };
    for (let X = 1; X <= 9; X++) {
      weg(X, 5, 5);
      if (X > 1 && X < 9) weg(X, 4, 7);
    }
    weg(2, 3, 7);
    weg(8, 3, 7);
    weg(8, 1, 7);
    weg(4, 3, 11);
  }

  /* ---------- Welt anlegen, sichern, laden ---------- */
  /* Hier fängt man an. Ist dort zugebaut, darüber */
  function anfang(x = 0.5, y = hoehe(0) - 0.01) {
    for (let i = 0; i < WY && MC.koerper.hits(x, y); i++) y--;
    return { x, y };
  }
  const neueWelt = (mode, s) => ({
    s: s | 0, mode, alt: null, v1: null, v2: null, dr: 0, e: new Map(), en: 0, ch: new Map(), nr: 0, day: 0.2, crit: [],
    relight: true, q: new Map(), uhr: 0, an: new Set(), erst: new Set(), w: new Map(),
  });
  /* Eine Welt einer früheren Fassung (f: 'v1' oder 'v2'): Um alles Gebaute und die Orte ps herum bleibt die alte
     Landschaft */
  function altesLand(f, ps = []) {
    const { g } = MC;
    let a = 0, z = 0;
    for (const cx of g.e.keys())
      if (cx * CW < ENDM) {
        a = Math.min(a, cx * CW);
        z = Math.max(z, cx * CW + CW);
      }
    for (const p of ps) {
      a = Math.min(a, Math.floor(p));
      z = Math.max(z, Math.ceil(p));
    }
    if (f === 'v2' && g.alt) {
      a = Math.min(a, g.alt.x);
      z = Math.max(z, g.alt.x + g.alt.top.length);
    }
    const v = (g[f] = [a - 160, z + 160]);
    if (f === 'v2' && g.v1) g.v2 = [Math.min(v[0], g.v1[0]), Math.max(v[1], g.v1[1])];
  }
  const landVon = v =>
    Array.isArray(v) &&
    v.length === 2 &&
    v.every(Number.isInteger) &&
    v[0] <= 0 &&
    v[1] >= 0 &&
    v[0] >= -WEIT - 999 &&
    v[1] <= WEIT + 999
      ? [v[0], v[1]]
      : null;
  /* Geändertes reist und liegt als Text: je Block vier Zeichen, 13 Bit Stelle und 11 Bit Nummer */
  const Z64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-',
    R64 = new Map([...Z64].map((c, i) => [c, i]));
  const pack = e => {
    let t = '';
    if (e)
      for (const [k, n] of e) {
        const v = k * 2048 + n;
        t += Z64[v >> 18] + Z64[(v >> 12) & 63] + Z64[(v >> 6) & 63] + Z64[v & 63];
      }
    return t;
  };
  function entpack(t) {
    const e = new Map();
    if (typeof t !== 'string' || t.length > CW * WY * 4) return e;
    for (let i = 0; i + 3 < t.length; i += 4) {
      let v = 0;
      for (let j = 0; j < 4; j++) {
        const z = R64.get(t[i + j]);
        if (z === undefined) return e;
        v = v * 64 + z;
      }
      const n = v & 2047, k = v >> 11;
      if (k < CW * (WY - 2) && n < ANZ) e.set(k, n);
    }
    return e;
  }
  const alsText = () => {
    const o = {};
    for (const [cx, e] of MC.g.e) if (e.size) o[cx] = pack(e);
    return o;
  };
  function ausText(o) {
    const { g } = MC;
    g.e = new Map();
    g.en = 0;
    if (o && typeof o === 'object')
      for (const k of Object.keys(o)) {
        const cx = +k;
        if (Number.isInteger(cx) && cx >= -WEIT / CW && cx <= GRENZE / CW) {
          const e = entpack(o[k]);
          if (e.size) {
            g.e.set(cx, e);
            g.en += e.size;
          }
        }
      }
  }
  /* Eine gesicherte Welt öffnen. Was sie an neuer Landschaft noch nicht kennt, beginnt erst hinter allem Gebauten und
     den Orten ps. Sagt, was dabei umgezogen ist */
  function oeffneWelt(mode, d, ps) {
    MC.g = neueWelt(mode, d.s);
    MC.g.alt = alteWelt(d.alt);
    ausText(d.e);
    MC.g.v1 = landVon(d.v1);
    MC.g.v2 = landVon(d.v2);
    MC.g.dr = d.dr > 0 ? Math.floor(Math.min(d.dr, 1e6)) : 0;
    const um = { v1: !('v1' in d), v2: !('v2' in d), haus: !d.oh };
    if (um.v1) altesLand('v1', ps);
    if (um.v2) altesLand('v2', ps);
    if (um.haus) hausWeg();
    return um;
  }
  /* Was außer allem Gebauten in die Datei gehört, damit oeffneWelt dieselbe Landschaft findet */
  const landDaten = () => ({ s: MC.g.s, alt: MC.g.alt, v1: MC.g.v1, v2: MC.g.v2, dr: MC.g.dr, oh: 1 });
  const alteWelt = a =>
    a &&
    Number.isInteger(a.x) &&
    Array.isArray(a.top) &&
    a.top.length > 10 &&
    a.top.length <= 400 &&
    a.top.every(y => Number.isInteger(y) && y >= 0 && y < TIEF)
      ? { x: a.x, top: a.top.slice() }
      : null;
  const altText = t => Uint8Array.from(t, c => c.charCodeAt(0) - 65);
  /* Eine Karte aus der alten Fassung (br Spalten, 58 hoch) in die neue Landschaft einsetzen. Ihr Start liegt wieder bei
     0. */
  function uebernimm(m, top, br) {
    const { g } = MC;
    const x0 = -(br >> 1);
    g.alt = { x: x0, top: top.map(y => clamp(Math.round(y) + ALTY, 1, TIEF - 4)) };
    g.v2 = [-WEIT, WEIT];
    // der Startplatz ist schon gerechnet, mit der neuen Landschaft
    wegwerfen();
    for (let x = 0; x < br; x++)
      for (let y = 0; y < 56; y++) {
        const n = m[y * br + x];
        if (n < 13 && n !== 12 && n !== at(x + x0, y + ALTY)) set(x + x0, y + ALTY, n);
      }
    altesLand('v2');
    wegwerfen();
  }
  return {
    hausWeg, anfang, neueWelt, landVon, pack, entpack, alsText, oeffneWelt, landDaten, alteWelt, altText, uebernimm,
  };
})();
