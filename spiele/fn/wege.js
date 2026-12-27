'use strict';
/* „Letzte Insel“: Wegsuche für die Computer. Die Insel ist dafür ein Gitter, jedes Feld kostet so viel Zeit, wie man
   dort braucht: Wasser bremst, Klettern dauert, Häuser und Mauern umgeht man. Gesucht wird immer nur ein Weg zugleich
   und je Schritt nur ein Stück davon, damit kein Bild stockt. Läuft auch auf dem Server.
   Häuser sind für die Suche ein Klotz, sie endet und beginnt vor der Tür. Den Schritt hindurch hängt schwelle an.
   shortcut: Gebautes kennt die Suche nicht, Computer brechen hindurch. Ändern, wenn ganze Festungen üblich werden. */
FN.wege = (() => {
  const { EDGE } = FN.werte;
  const { H, wet, at, hitBox, inside, imHaus } = FN.gelaende;
  const { gebaut } = FN.bauen;
  const { lebt } = FN.leute;

  /* feld: Breite eines Feldes, zahl: Felder je Seite. Kosten: 1 ist ein Feld freie Wiese. baum: Baum oder Stein im Feld,
     eng: Mauer oder Haus ragt hinein, hart: die Mitte ist verbaut, burg: dort wartet der König, stufe: je Höhenstufe
     hinauf. je: Felder, die je Sekunde geprüft werden */
  const NETZ = { feld: 64, zahl: 102, nass: 1.7, baum: 0.5, eng: 12, hart: 40, burg: 8, stufe: 2, je: 9000 };
  const N = NETZ.zahl,
    NACHBARN = [-1, 0, 1].flatMap(v => [-1, 0, 1].map(u => [u, v, Math.hypot(u, v)])).filter(q => q[2]),
    mitte = i => (i - N / 2 + 0.5) * NETZ.feld,
    feld = v => clamp(Math.floor(v / NETZ.feld + N / 2), 0, N - 1);

  /* Alles, was sich die Suche zu einer Runde merkt. Kosten und Höhe eines Feldes rechnet sie erst aus, wenn sie es
     braucht */
  const lage = () =>
    FN.g.netz ||
    (FN.g.netz = {
      kosten: new Float32Array(N * N), hoch: new Float32Array(N * N), weit: new Float32Array(N * N),
      von: new Int32Array(N * N), lauf: new Int32Array(N * N), nr: 0, wartet: [], jetzt: null,
    });
  function kosten(L, i) {
    if (L.kosten[i]) return L.kosten[i];
    const x = mitte(i % N), y = mitte(Math.floor(i / N)), B = FN.g.I.burg;
    let k = wet(x, y) ? NETZ.nass : 1;
    for (const o of at(x, y)) {
      if (gebaut(o) || o.haus || !hitBox(o, x, y, NETZ.feld / 2)) continue;
      if (o.t === 'tree' || o.t === 'rock') k += NETZ.baum;
      else k = Math.max(k, hitBox(o, x, y, 0) ? NETZ.hart : NETZ.eng);
    }
    if (Math.hypot(x - B.x, y - B.y) < B.R + 40) k += NETZ.burg;
    if (!inside(x, y, 0.97)) k = Infinity;
    L.hoch[i] = H(x, y);
    return (L.kosten[i] = k);
  }

  /* Warteschlange der Felder, das mit der kürzesten Schätzung liegt vorn */
  function rein(h, f, i) {
    let k = h.length;
    h.push(null);
    for (; k; ) {
      const p = (k - 1) >> 1;
      if (h[p][0] <= f) break;
      h[k] = h[p];
      k = p;
    }
    h[k] = [f, i];
  }
  function raus(h) {
    const erst = h[0], q = h.pop();
    if (h.length) {
      let k = 0;
      for (;;) {
        let c = 2 * k + 1;
        if (c >= h.length) break;
        if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++;
        if (h[c][0] >= q[0]) break;
        h[k] = h[c];
        k = c;
      }
      h[k] = q;
    }
    return erst[1];
  }
  const nochWeit = (i, z) => {
    const u = Math.abs((i % N) - (z % N)), v = Math.abs(Math.floor(i / N) - Math.floor(z / N));
    return Math.max(u, v) + 0.414 * Math.min(u, v);
  };

  /* Durch die Tür des Hauses o: [davor, dahinter], je mit dem Abstand, in dem sie als erreicht gelten */
  const schwelle = ({ tuer: { x, y, u, v } }) => [[x + u * 34, y + v * 34, 15], [x - u * 32, y - v * 32, 13]];
  /* Sucht e einen Weg nach (x, y). Er steht später in e.b.pfad, bis dahin bleibt der alte */
  function suche(e, x, y) {
    const L = lage(), neu = !e.b.frag;
    e.b.frag = { x, y };
    if (neu) L.wartet.push(e);
  }
  function beginne(L) {
    const e = L.wartet.shift(), { x, y } = e.b.frag;
    e.b.frag = null;
    if (!lebt(e)) return;
    const A = imHaus(e.x, e.y), Z = imHaus(x, y), zu = { x, y, haus: Z }, vor = [], nach = [];
    if (A === Z && A) {
      e.b.pfad = [[x, y]];
      e.b.pfadZu = zu;
      return;
    }
    if (A) vor.push(...schwelle(A).reverse());
    if (Z) nach.push(...schwelle(Z), [x, y]);
    const [ax, ay] = A ? vor[1] : [e.x, e.y], [zx, zy] = Z ? nach[0] : [x, y], i = feld(ay) * N + feld(ax);
    L.jetzt = { e, x: zx, y: zy, zu, vor, nach, ziel: feld(zy) * N + feld(zx), h: [] };
    L.nr++;
    L.lauf[i] = L.nr;
    L.weit[i] = 0;
    L.von[i] = -1;
    kosten(L, i);
    rein(L.jetzt.h, 0, i);
  }
  /* Ein Feld weiter. Ist das Ziel erreicht, bekommt die Figur ihren Weg */
  function weiter(L) {
    const J = L.jetzt;
    if (!J.h.length) {
      L.jetzt = null;
      return;
    }
    const i = raus(J.h);
    if (i === J.ziel) {
      const p = glatt(L, J);
      if (J.nach.length) p.pop();
      J.e.b.pfad = [...J.vor, ...p, ...J.nach];
      J.e.b.pfadZu = J.zu;
      L.jetzt = null;
      return;
    }
    const u = i % N, v = Math.floor(i / N);
    for (const [du, dv, l] of NACHBARN) {
      if (u + du < 0 || u + du >= N || v + dv < 0 || v + dv >= N) continue;
      const j = i + du + dv * N, k = kosten(L, j), rauf = L.hoch[j] - L.hoch[i],
        w = L.weit[i] + l * k + (rauf > EDGE ? rauf * NETZ.stufe : 0);
      if (!(w < Infinity) || (L.lauf[j] === L.nr && w >= L.weit[j])) continue;
      L.lauf[j] = L.nr;
      L.weit[j] = w;
      L.von[j] = i;
      rein(J.h, w + nochWeit(j, J.ziel), j);
    }
  }
  /* Ohne Zickzack: Zwischenziele fallen weg, solange der gerade Weg frei und eben ist */
  function glatt(L, J) {
    const l = [[J.x, J.y]];
    for (let i = L.von[J.ziel]; i >= 0; i = L.von[i]) l.unshift([mitte(i % N), mitte(Math.floor(i / N))]);
    const aus = [];
    for (let i = 0; i < l.length - 1; ) {
      let j = i + 1;
      while (j < l.length - 1 && j < i + 9 && gerade(L, l[i], l[j + 1])) j++;
      aus.push(l[j]);
      i = j;
    }
    return aus.length ? aus : [[J.x, J.y]];
  }
  function gerade(L, a, b) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 32);
    let z = null;
    for (let k = 0; k <= n; k++) {
      const i = feld(lerp(a[1], b[1], k / n)) * N + feld(lerp(a[0], b[0], k / n));
      if (kosten(L, i) > 1 + NETZ.baum || (z != null && Math.abs(L.hoch[i] - z) > EDGE)) return false;
      z = L.hoch[i];
    }
    return true;
  }
  function takt(dt) {
    const L = lage();
    for (let n = Math.ceil(NETZ.je * dt); n > 0; n--) {
      if (L.jetzt) weiter(L);
      else if (L.wartet.length) beginne(L);
      else return;
    }
  }
  return { NETZ, suche, takt };
})();
