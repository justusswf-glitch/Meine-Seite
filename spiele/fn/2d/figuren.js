'use strict';
/* „Letzte Insel“ in 2D: Figuren, Waffen und Gleiter. */
FN.figuren = (() => {
  const { WP, HEIL, RAR } = FN.werte;
  const { poly, rect, disc, crown, spr } = FN.zeichnen;
  const { dreh, nach } = FN.bewegung;
  const { ruck, greift } = FN.rueckstoss;

  /* Waffen von oben, der Griff liegt bei x, die Mündung vorn. Jede hat denselben Umriss wie in 3D: kurz mit Haken,
     lang mit Magazin zur Seite, Trichter, dünn mit Fernrohr, Blitzgabel */
  function gun(c, k, r, x = 0) {
    const L = WP[k].len, col = RAR[r], dunkel = '#1b2340', hell = '#5b688f';
    if (k === 'pistole') {
      rect(c, x - 3, -3.5, 7, 7, dunkel);
      rect(c, x + 2, -4, L * 0.6, 8, col);
      rect(c, x + L * 0.6, -2.2, L * 0.4, 4.4, hell);
    } else if (k === 'sturm') {
      poly(c, [[x - 9, -4], [x + 2, -3], [x + 2, 3], [x - 9, 4]], dunkel);
      poly(c, [[x + 7, 2], [x + 14, 2], [x + 17, 11], [x + 11, 11]], dunkel);
      rect(c, x + 1, -4, L * 0.55, 8, col);
      rect(c, x + L * 0.55, -2, L * 0.45, 4, dunkel);
      rect(c, x + L - 6, -3.2, 6, 6.4, hell);
    } else if (k === 'schrot') {
      poly(c, [[x - 10, -3.5], [x + 3, -4.5], [x + 3, 4.5], [x - 10, 3.5]], '#7a4a24');
      rect(c, x + 2, -4.5, L * 0.5, 9, col);
      poly(c, [[x + L * 0.5, -4], [x + L, -8.5], [x + L, 8.5], [x + L * 0.5, 4]], hell);
      poly(c, [[x + L - 3, -6.5], [x + L, -8.5], [x + L, 8.5], [x + L - 3, 6.5]], dunkel);
    } else if (k === 'fern') {
      poly(c, [[x - 12, -4], [x + 2, -2.5], [x + 2, 2.5], [x - 12, 4]], col);
      rect(c, x, -2.5, L * 0.5, 5, col);
      rect(c, x + L * 0.5, -1.3, L * 0.5, 2.6, dunkel);
      rect(c, x + 4, -7.5, 16, 4.6, dunkel);
      rect(c, x + 18, -8.3, 3.5, 6.2, '#7fe0ff');
      rect(c, x + L - 5, -3, 5, 6, hell);
    } else {
      rect(c, x - 6, -3.5, L * 0.5, 7, '#4a1fae');
      poly(c, [[x + L * 0.35, -3], [x + L * 0.6, -9], [x + L, -6], [x + L * 0.7, -4.5], [x + L * 0.55, 0]], '#ffd21f');
      poly(c, [[x + L * 0.35, 3], [x + L * 0.6, 9], [x + L, 6], [x + L * 0.7, 4.5], [x + L * 0.55, 0]], '#e0a010');
      disc(c, x + L * 0.62, 0, 3.6, '#c99bff');
    }
  }
  /* Schildfläschchen und Verband */
  function heilung(c, k) {
    if (k === 'verband') {
      rect(c, -11, -9, 22, 18, '#fff');
      rect(c, -3, -6, 6, 12, '#ff4d57');
      rect(c, -6, -3, 12, 6, '#ff4d57');
      return;
    }
    const z = k === 'gross' ? 1.3 : 0.9, f = HEIL[k].c;
    c.save();
    c.scale(z, z);
    poly(c, [[-7, -4], [7, -4], [8, 12], [-8, 12]], f);
    poly(c, [[-4, -11], [4, -11], [4, -4], [-4, -4]], '#e8f6ff');
    poly(c, [[0, -4], [7, -4], [8, 12], [0, 12]], '#0b163633');
    c.restore();
  }
  /* Kopfschmuck und Rücken nach denselben Namen wie in 3D (figuren.js): e.c[3] in werte.js. Von oben, vorn ist +x.
     p, d, h: Hauptfarbe, dunkle Farbe, Haar */
  const zacke = (n, r, R, f) => [...Array(n * 2)].map((_, i) => {
    const a = (i / n) * Math.PI, q = i % 2 ? r : R;
    return [Math.cos(a) * q + (f || 0), Math.sin(a) * q];
  });
  const KOPF = {
    hut(c) {
      disc(c, 0, 0, 16, '#ecd9a0');
      disc(c, 0, 0, 14, '#f8ebc0');
      disc(c, 0, 0, 9.5, '#ffd21f');
      disc(c, -0.5, -0.5, 8, '#fff6dc');
    },
    helm(c, p, d) {
      disc(c, 0, 0, 12, p);
      rect(c, -11, -2.5, 20, 5, d);
      disc(c, 10, 0, 3.6, '#fff3a0');
    },
    maske(c, p, d, h) {
      disc(c, 0, 0, 10, h);
      rect(c, 3, -8, 6, 16, '#8fe8ff');
      c.fillStyle = '#ff8a1f';
      c.fillRect(-9, -11, 16, 3);
    },
    tuch(c, p, d) {
      disc(c, -0.5, 0, 11.5, p);
      poly(c, [[-9, -4], [-20, -8], [-17, 0], [-20, 6], [-9, 4]], d);
      rect(c, 5, -8, 3, 16, d);
    },
    spitz(c, p, d) {
      disc(c, 0, 0, 15, d);
      disc(c, 0, 0, 12, p);
      poly(c, [[2, -7], [-9, -3], [-20, 6], [-8, 7], [2, 7]], d);
      poly(c, [[1, -5], [-8, -1], [-18, 5], [-6, 3]], '#ffffff30');
    },
    blume(c) {
      for (let i = 0; i < 6; i++) disc(c, Math.cos((i / 6) * TAU) * 8.5, Math.sin((i / 6) * TAU) * 8.5, 5.6, i % 2 ? '#ff8ec6' : '#ff6fae');
      disc(c, 0, 0, 5.4, '#ffd21f');
    },
    pilz(c, p) {
      disc(c, 0, 0, 15.5, p);
      for (const [x, y, r] of [[0, 0, 4], [-8, 5, 2.8], [6, 8, 2.6], [7, -6, 3], [-5, -9, 2.8]]) disc(c, x, y, r, '#ffffff');
    },
    pelz(c) {
      poly(c, zacke(11, 11.5, 14.5), '#f3f6fd');
      disc(c, 1.5, 0, 8.6, '#cfd8ea');
      disc(c, 2.5, 0, 7, '#e9b288');
    },
    bommel(c, p, d) {
      disc(c, 0, 0, 11, p);
      disc(c, 0, 0, 7.5, d);
      disc(c, -1, 0, 5, '#ffffff');
    },
    flamme(c) {
      poly(c, zacke(7, 7, 14, -1), '#ff5a1f');
      poly(c, zacke(7, 4.5, 9.5, -1), '#ffb01f');
      disc(c, -1, 0, 3.4, '#fff3a0');
    },
    zacken(c, p, d, h) {
      disc(c, 0, 0, 10, h);
      for (const y of [-7, 0, 7]) poly(c, [[-4, y - 3.4], [9, y], [-4, y + 3.4]], '#dff6ff');
    },
    geweih(c, p, d, h) {
      disc(c, 0, 0, 10, h);
      c.strokeStyle = '#8a5a28';
      c.lineWidth = 3;
      c.beginPath();
      for (const s of [-1, 1]) {
        c.moveTo(0, s * 6);
        c.lineTo(-3, s * 15);
        c.lineTo(5, s * 21);
        c.moveTo(-3, s * 15);
        c.lineTo(-10, s * 19);
      }
      c.stroke();
    },
    visier(c) {
      disc(c, 0, 0, 11.5, '#6d6688');
      rect(c, 4, -7, 5, 14, '#ffd21f');
      rect(c, -11, -1.8, 16, 3.6, '#4d4768');
    },
    krone(c, p, d, h) {
      disc(c, 0, 0, 10, h);
    },
  };
  /* w: 0 bis 1, so sehr weht etwas im Lauf nach hinten */
  const RUECKEN = {
    rucksack(c, p, d) {
      rect(c, -21, -9, 12, 18, d);
      rect(c, -20, -7, 4, 14, '#ffffff38');
      rect(c, -17, -1.5, 4, 3, '#0b163660');
    },
    tank(c) {
      for (const y of [-5, 5]) {
        disc(c, -15, y, 5.6, '#5b688f');
        disc(c, -15.5, y - 0.6, 3.8, '#c6d2ea');
      }
      rect(c, -18, -1.2, 7, 2.4, '#ffd21f');
    },
    rolle(c, p, d) {
      rect(c, -19, -13, 9, 26, d);
      rect(c, -18, -13, 3, 26, '#ffffff38');
      rect(c, -19, -7, 9, 2.4, '#5a3418');
      rect(c, -19, 5, 9, 2.4, '#5a3418');
    },
    umhang(c, p, d, w) {
      const u = Math.sin(FN.t * 5) * 2.4, l = 8 + 14 * w;
      poly(c, [[-6, -13], [-14 - l, -11 + u], [-17 - l, u * 0.6], [-14 - l, 11 + u], [-6, 13]], d);
      poly(c, [[-6, -4], [-16 - l, -4 + u], [-16 - l, 4 + u], [-6, 4]], '#ffffff26');
    },
    brett(c) {
      poly(c, [[-13, -21], [-10, -24], [-7, -21], [-9, 22], [-13, 24], [-16, 20]], '#ff6a2a');
      poly(c, [[-14, -5], [-8, -5], [-9, 4], [-14.5, 4]], '#ffffff');
    },
    koecher(c) {
      poly(c, [[-20, -9], [-14, -12], [-8, 8], [-14, 11]], '#8a5a28');
      for (const x of [-21, -18.5, -16]) rect(c, x, -15, 1.8, 7, '#f3f6fd');
    },
    mantel(c, p, d, w) {
      const u = Math.sin(FN.t * 3) * 2 - 4 * w;
      poly(c, [[-8, -15], [-30, -17 + u], [-37, -5], [-34, 6], [-31, 17 + u], [-8, 15]], '#8e1f5a');
      poly(c, [[-8, -4], [-35, -5], [-34, 6], [-8, 4]], '#c23a80');
    },
    schild(c) {
      disc(c, -14, 0, 11, '#4d4768');
      disc(c, -14.5, -0.5, 8.6, '#ffd21f');
      disc(c, -14.5, -0.5, 5.4, '#6d6688');
    },
  };
  const LEIB = [[-11, -13], [4, -15], [10, -7], [10, 7], [4, 15], [-11, 13]];
  const umr = (c, P) => {
    c.beginPath();
    P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.stroke();
  };
  /* Winkel der Beine gegen den Blick. Rückwärts bleiben die Füße vorn. Weich, darum merkt sich jede Figur ihren Stand */
  const STAND = new WeakMap();
  function beine(e) {
    let q = STAND.get(e);
    if (!q) STAND.set(e, (q = { x: e.x, y: e.y, t: FN.t, w: 0 }));
    const dt = FN.t - q.t, dx = e.x - q.x, dy = e.y - q.y, d = Math.hypot(dx, dy);
    if (dt > 0) {
      let z = d > 0.2 && d < 60 ? dreh(e.a, Math.atan2(dy, dx)) : 0;
      if (Math.abs(z) > 1.9) z = dreh(0, z + Math.PI);
      q.w += (clamp(z, -1.3, 1.3) - q.w) * nach(12, Math.min(dt, 0.1));
      Object.assign(q, { x: e.x, y: e.y, t: FN.t });
    }
    return q.w;
  }
  function man(c, e, s = 1) {
    const { t } = FN;
    /* Haltung: re Sprint, du geduckt, ru rutscht, jeweils von 0 bis 1 */
    const [p, d, hair, T] = e.c,
      re = clamp(-e.ho, 0, 1),
      du = clamp(e.ho, 0, 1),
      ru = clamp(e.ho - 1, 0, 1),
      f = Math.sin(e.walk * 11) * (e.mv ? 5 + 3 * re - 2 * du : 0) * (1 - ru),
      k =
        s *
        (1 +
          (e.hop > 0 ? Math.sin(Math.min(1, e.hop / 0.3) * Math.PI) * 0.24 : 0) +
          (e.kl ? Math.sin(Math.min(1, e.kl.t / e.kl.T) * Math.PI) * 0.16 : 0) -
          0.12 * du +
          (e.z || 0) * 0.03),
      hit = e.hit > 0;
    /* Beine in Laufrichtung, der Oberkörper bleibt beim Ziel und schwingt etwas mit */
    const b = beine(e), wiegt = Math.sin(e.walk * 11) * (e.mv ? 0.05 + 0.07 * re : 0);
    c.save();
    c.translate(e.x, e.y);
    c.scale(k, k);
    if (!e.wet) {
      /* weicher Schatten nach rechts unten, je höher über dem Boden, desto weiter weg */
      const l = re + ru, h = (e.hop > 0 ? 9 : 0) + (e.kl ? 7 : 0);
      c.save();
      c.translate(5 - 3 * du - Math.cos(e.a) * 8 * l + h * 0.7, 7 - 3 * du + h - Math.sin(e.a) * 8 * l);
      c.rotate(e.a);
      c.scale(1 + 0.4 * l, 1 - 0.1 * l);
      c.drawImage(spr.schatten, -27, -27, 54, 54);
      c.restore();
    }
    c.rotate(e.a);
    if (e.ho) {
      c.translate(4 * re, 0);
      c.scale(1 + 0.08 * re + 0.12 * ru, 1 - 0.08 * re - 0.06 * ru);
    }
    if (!e.wet) {
      const v = 14 * ru;
      c.save();
      c.rotate(b * (1 - ru));
      c.fillStyle = '#1b2340';
      c.fillRect(-5 + f + v, -12, 11, 7);
      c.fillRect(-5 - f + v, 5, 11, 7);
      c.fillStyle = '#4a5684';
      c.fillRect(3 + f + v, -11, 3, 5);
      c.fillRect(3 - f + v, 6, 3, 5);
      c.restore();
    }
    c.rotate(wiegt);
    c.lineJoin = 'round';
    c.strokeStyle = '#0b1636';
    c.lineWidth = 2.4;
    const { kopf, ruck: hinten, breit = 1 } = T || {};
    if (RUECKEN[hinten]) RUECKEN[hinten](c, p, d, clamp(e.mv ? 0.5 + re : 0, 0, 1));
    c.scale(1, breit);
    c.strokeStyle = '#0b1636';
    c.lineWidth = 2.4;
    umr(c, LEIB);
    poly(c, LEIB, hit ? '#fff' : p);
    poly(c, [[-11, 13], [4, 15], [10, 7], [10, 0], [-11, 0]], hit ? '#fff' : d);
    if (!hit) {
      c.strokeStyle = '#0b163666';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-9, -11.5);
      c.lineTo(-3, -6);
      c.moveTo(-9, 11.5);
      c.lineTo(-3, 6);
      c.stroke();
      disc(c, 3.5, -8, 2.2, '#ffffff45');
    }
    c.scale(1, 1 / breit);
    if (e.npc) {
      poly(c, [[-6, -17], [5, -18], [7, -10], [-5, -10]], '#ffd21f');
      poly(c, [[-6, 17], [5, 18], [7, 10], [-5, 10]], '#c98a12');
    }
    const W = e.w[e.i];
    c.fillStyle = '#e9b288';
    if (W) {
      // beim Schuss springt die Waffe zurück, nach einem Wechsel kommt sie von der Seite nach vorn
      const u = greift(e);
      c.save();
      c.translate(10 - 6 * ruck(e), 3);
      c.rotate(1.3 * u);
      c.scale(1 - 0.4 * u, 1);
      if (WP[W.k]) gun(c, W.k, W.r);
      else {
        c.translate(8, 1);
        c.scale(0.75, 0.75);
        heilung(c, W.k);
      }
      c.restore();
      c.fillStyle = '#e9b288';
      c.beginPath();
      c.arc(13, 6, 4.6, 0, TAU);
      c.arc(18, 1, 4.2, 0, TAU);
      c.fill();
    } else {
      c.save();
      c.rotate(e.chop > 0 ? Math.sin(e.chop * 26) * 0.9 : 0);
      c.fillStyle = '#8a5a28';
      c.fillRect(9, 3, 18, 3.5);
      poly(c, [[24, -5], [29, 4], [24, 14], [21, 5]], '#b9c6da');
      poly(c, [[24, -5], [26, 0], [22, 5], [21, 5]], '#e6eefa');
      c.restore();
      c.fillStyle = '#e9b288';
      c.beginPath();
      c.arc(12, 7, 4.6, 0, TAU);
      c.arc(10, -9, 4.6, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 0.8;
    disc(c, 0, 0, 10.9, '#0b1636');
    c.globalAlpha = 1;
    disc(c, 0, 0, 9.5, '#e9b288');
    if (KOPF[kopf]) KOPF[kopf](c, p, d, hair);
    else poly(c, [[-10, -5], [-4, -10], [4, -9], [5, -3], [1, 0], [5, 3], [4, 9], [-4, 10], [-10, 5]], hair);
    disc(c, -3, -4, 2.4, '#ffffff33');
    if (e.boss) crown(c, 11);
    else if (e.crown) crown(c, 9);
    c.restore();
    if (e.wet) {
      c.strokeStyle = '#d6f4ffcc';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(e.x, e.y, 19 * s + Math.sin(t * 6) * 2, 0, TAU);
      c.stroke();
    }
  }
  function glider(c, x, y, s, a = 0, k = ['#ff8a1f', '#d9650a']) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.rotate(a);
    c.strokeStyle = '#14245e';
    c.lineWidth = 1.4;
    c.beginPath();
    // von den Ecken unten am Schirm in die Hände
    for (const m of [-1, 1])
      for (const [X, Y] of [[54, -10], [32, -18], [11, -22]]) {
        c.moveTo(m * X, Y);
        c.lineTo(m * 11, 4);
      }
    c.stroke();
    const P = [
      [-54, -10], [-40, -34], [-16, -50], [16, -50], [40, -34], [54, -10], [32, -18], [11, -22], [-11, -22], [-32, -18],
    ];
    poly(c, [P[0], P[1], P[9]], '#ffe500');
    poly(c, [P[1], P[2], P[8], P[9]], '#fff');
    poly(c, [P[2], P[3], P[7], P[8]], '#ff4d8d');
    poly(c, [P[3], P[4], P[6], P[7]], '#e3ebff');
    poly(c, [P[4], P[5], P[6]], '#e0b800');
    poly(c, [P[1], P[2], P[3], P[4], [16, -44], [-16, -44]], '#ffffff66');
    poly(c, [[-13, 20], [-5, 16], [-5, 40], [-14, 36]], '#5b2fd6');
    poly(c, [[-8, 16], [8, 16], [10, 30], [6, 42], [-6, 42], [-9, 30]], k[0]);
    poly(c, [[0, 16], [8, 16], [10, 30], [6, 42], [0, 42]], k[1]);
    poly(c, [[-7, 42], [-1, 42], [-3, 58], [-9, 56]], '#14245e');
    poly(c, [[1, 42], [7, 42], [10, 55], [4, 58]], '#14245e');
    c.strokeStyle = k[0];
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-7, 20);
    c.lineTo(-11, 4);
    c.moveTo(7, 20);
    c.lineTo(11, 4);
    c.stroke();
    c.fillStyle = '#e0a077';
    c.beginPath();
    c.arc(0, 8, 8, 0, TAU);
    c.fill();
    poly(c, [[-9, 8], [-7, -2], [0, -4], [8, -1], [9, 6], [3, 3], [-3, 4]], '#14245e');
    c.restore();
  }
  return { gun, heilung, man, glider };
})();
