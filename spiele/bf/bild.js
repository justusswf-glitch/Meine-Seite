'use strict';
/* „Stellung halten“: ein ganzes Bild von hinten nach vorn.
   Läuft nur im Browser. */
BF.bild = (() => {
  const { F, RAIL, gross } = BF.werte;
  const { sockel, jetztEv, zuSehen, meinTu } = BF.stand;
  const { flotte } = BF.faehigkeiten;
  const { leucht } = BF.malen;
  const { flieger } = BF.flugkoerper;
  const { brocken } = BF.brocken;
  const { hinten, vorn } = BF.wetter;
  const { deko } = BF.landschaft;
  const { FARBE, sichtbar, puls, kreis, linie, hell, ship, schilde, kapsel, turm } = BF.schiffe;
  const { zacken, katHinten, wirbel, katVorn, wirkBild } = BF.katastrophen;

  /* Erdbeben: das Rohr schwankt um diesen Winkel */
  const wackel = () => (jetztEv('beben') ? Math.sin(BF.t * 7.3) * 0.045 + Math.sin(BF.t * 12.1) * 0.025 : 0);
  /* Eine Schicht der Landschaft, beim Wechsel des Akts über der alten */
  function ebene(c, i, dx) {
    const { VH, ALT, altT } = BF;
    const b = BF.VW + 40, al = clamp(altT / 1.6, 0, 1);
    if (altT > 0 && ALT) {
      c.globalAlpha = i ? al : 1;
      c.drawImage(ALT.L[i], dx - 20, 0, b, VH);
      c.globalAlpha = clamp((3 - altT) / 1.6, 0, 1);
    }
    c.drawImage(BF.SZ.L[i], dx - 20, 0, b, VH);
    c.globalAlpha = 1;
  }
  /* Ionensturm: violetter Himmel mit Leuchten und Blitzen */
  function ionensturm(c) {
    const { t, VW, VH } = BF;
    c.fillStyle = '#6a3cc82e';
    c.fillRect(0, 0, VW, VH);
    hell(c, () => {
      for (let i = 0; i < 5; i++) {
        c.globalAlpha = 0.16 + 0.08 * puls(1.3, i * 2);
        leucht(
          c,
          ['#8a5cff', '#4f7bff'][i & 1],
          VW * (0.1 + i * 0.2) + 20 * puls(0.5, i),
          VH * 0.16,
          VW * 0.16,
          VH * 0.2
        );
      }
    });
    if (!calm && Math.sin(t * 2.3) + Math.sin(t * 5.1) > 1.75) {
      c.globalAlpha = 0.7;
      zacken(c, VW * (0.2 + 0.6 * ((t * 0.37) % 1)), 0, VH * 0.55, Math.floor(t * 20));
      c.globalAlpha = 1;
    }
  }
  /* Ferne Schlacht. Während der Verstärkung fliegen die drei Schiffe vorne mit. */
  function ferneSchlacht(c) {
    const { t, k, VW, VH } = BF;
    [[0.12, 0.2, 0.17], [0.3, 0.11, 0.12], [0.5, 0.17, 0.1]].forEach(([x, y, s], i) => {
      const X = VW * x + puls(0.06, i) * 10, Y = VH * y;
      c.save();
      c.globalAlpha = 0.42;
      c.translate(X, Y);
      c.scale(s, s);
      flieger(c, i % 2 ? 'boss' : 'kreuzer', k * ST.dpr, t);
      c.restore();
      if (!calm && Math.sin(t * (2.1 + i) + i * 3) > 0.82) {
        c.strokeStyle = i % 2 ? '#ff8a52' : '#8ff0ea';
        c.lineWidth = 1.4;
        linie(c, X + 20 * s, Y, X + VW * 0.12 * (i % 2 ? -1 : 1), Y + 18 - 30 * (i % 2));
      }
    });
  }
  /* Woher gleich ein Sturzflug oder ein gezielter Schuss kommt */
  function warnlinien(c, G) {
    const { H } = BF;
    for (const e of G.en)
      if (e.ph === 1 && (e.type === 'sturz' || e.type === 'sniper')) {
        c.strokeStyle = e.type === 'sniper' ? '#ff2d4a' : '#ff5a1f';
        c.lineWidth = e.type === 'sniper' ? 1.5 : 2;
        c.globalAlpha = 0.5 + 0.3 * puls(20);
        if (e.type === 'sturz') c.setLineDash([8, 8]);
        linie(c, e.x, e.y + (e.type === 'sniper' ? 36 : 0), e.tx, H - 60);
        c.setLineDash([]);
        c.globalAlpha = 1;
      }
  }
  /* Verstärkung: drei eigene Schiffe fliegen durchs Bild */
  function verstaerkung(c, G) {
    const { t, k } = BF;
    for (const s of flotte(G.hilfe.t)) {
      c.save();
      c.translate(s.x, s.y);
      c.scale(0.95, 0.95);
      hell(c, () => leucht(c, '#8ff0ea', -56, 0, 26 + 5 * puls(30, s.i), 9));
      flieger(c, 'freund', k * ST.dpr, t);
      c.restore();
    }
  }
  function nebel(c, ka) {
    const { t, H, VW, ox, oy } = BF;
    const nf = ['#b4d2d2', '#d9bd8c', '#8f7a74', '#9db8a2', '#a9b8be', '#a9b8be'][ka],
      f = c.createLinearGradient(0, -oy, 0, H * 0.5);
    f.addColorStop(0, nf + 'f2');
    f.addColorStop(0.62, nf + 'b0');
    f.addColorStop(1, nf + '00');
    c.fillStyle = f;
    c.fillRect(-ox, -oy, VW, oy + H * 0.5);
    if (!calm) {
      for (let i = 0; i < 9; i++) {
        const x = ((t * (10 + i * 3) + i * 190) % (VW + 500)) - 250 - ox;
        c.globalAlpha = 0.3;
        leucht(c, nf, x, H * (0.06 + i * 0.045), 230, 46);
      }
      c.globalAlpha = 1;
    }
  }
  function eigeneSchuesse(c, G) {
    c.lineCap = 'round';
    for (const b of G.my) {
      const q = Math.hypot(b.vx, b.vy) || 1, x = b.x - (b.vx / q) * 38, y = b.y - (b.vy / q) * 38;
      c.strokeStyle = FARBE[b.tu ? b.tu.seat : b.s || 0];
      c.lineWidth = 7;
      c.globalAlpha = 0.55;
      linie(c, x, y, b.x, b.y);
      c.globalAlpha = 1;
      c.strokeStyle = '#f2ffff';
      c.lineWidth = 2.6;
      linie(c, x, y, b.x, b.y);
    }
  }
  function feindSchuesse(c, G) {
    const { t } = BF;
    for (const b of G.foe) {
      if (b.weg) continue;
      hell(c, () => leucht(c, b.fix ? '#ff2d4a' : '#ff5a1f', b.x, b.y, b.tor ? 52 + 6 * puls(14) : b.bomb ? 26 : 17));
      if (b.bomb || b.tor) {
        c.save();
        c.translate(b.x, b.y);
        c.rotate(t * 3);
        const z = b.tor ? 1.5 : 1;
        c.scale(z, z);
        c.fillStyle = '#22333a';
        c.beginPath();
        for (let i = 0; i < 6; i++) c.lineTo(Math.sin((i * TAU) / 6) * 12.5, Math.cos((i * TAU) / 6) * 12.5);
        c.closePath();
        c.fill();
        c.strokeStyle = '#8fa8b0';
        c.lineWidth = 1.4;
        c.stroke();
        kreis(c, 0, 0, 5.5 + 1.5 * puls(14), b.tor ? '#ff3d1f' : '#ff6a2d');
        kreis(c, -1, -1, 2, '#ffe3d0');
        c.restore();
      } else {
        const v = Math.hypot(b.vx, b.vy) || 1, l = b.fix ? 44 : 20, x = b.x - (b.vx / v) * l, y = b.y - (b.vy / v) * l;
        c.strokeStyle = b.fix ? '#ff2d4a' : '#ff5a1f';
        c.lineWidth = 8;
        c.globalAlpha = 0.5;
        linie(c, x, y, b.x, b.y);
        c.globalAlpha = 1;
        c.strokeStyle = '#ffd9c2';
        c.lineWidth = 3;
        linie(c, x, y, b.x, b.y);
      }
    }
  }
  /* Der Umriss des Schildes über der Basis */
  function kuppel(c) {
    const { W, H } = BF;
    c.beginPath();
    c.ellipse(W / 2, H + 30, Math.min(W * 0.6, 440), 190, 0, Math.PI, TAU);
  }
  function schild(c, hp) {
    c.strokeStyle = '#8ff0ea';
    c.lineWidth = 2;
    c.globalAlpha = 0.12 + 0.3 * hp;
    kuppel(c);
    c.stroke();
    c.fillStyle = '#8ff0ea';
    c.globalAlpha = 0.05 * hp;
    c.fill();
    c.globalAlpha = 1;
  }
  /* Kurze Effekte aus BF.fx, u ist die Restzeit von 1 bis 0 */
  const EFFEKT = {
    ring(c, f, u) {
      c.strokeStyle = '#ffd9c2';
      c.lineWidth = 4 * u;
      c.beginPath();
      c.arc(f.x, f.y, f.s * (1 - u) + 6, 0, TAU);
      c.stroke();
    },
    fire(c, f, u) {
      hell(c, () => {
        leucht(c, '#ff6a1f', f.x, f.y, f.s * (2 - u * 0.7));
        c.globalAlpha = u;
        leucht(c, '#ffd36b', f.x, f.y, f.s * 1.15 * u);
      });
    },
    rauch(c, f, u) {
      c.globalAlpha = clamp(u * 1.2, 0, 1) * 0.34;
      leucht(c, '#2a2626', f.x, f.y, f.s * 1.5);
    },
    bit(c, f) {
      c.save();
      c.translate(f.x, f.y);
      c.rotate(f.a);
      c.fillStyle = f.c;
      c.fillRect(-f.s, -f.s / 2, f.s * 2, f.s);
      c.restore();
    },
    flash(c, f) {
      hell(c, () => leucht(c, '#8ff0ea', f.x, f.y, 24));
    },
    spark(c, f) {
      hell(c, () => leucht(c, '#cfe6e6', f.x, f.y, 11));
    },
    shield(c, f) {
      c.strokeStyle = '#c9fffb';
      c.lineWidth = 5;
      kuppel(c);
      c.stroke();
    },
    emp(c, f, u) {
      c.strokeStyle = '#8ff0ea';
      c.lineWidth = 22 * u;
      c.beginPath();
      c.arc(f.x, f.y, (1 - u) * BF.W * 0.9, 0, TAU);
      c.stroke();
    },
    rail(c, f, u) {
      c.strokeStyle = f.c;
      c.lineWidth = 18 * u;
      c.globalAlpha = 0.45 * u;
      linie(c, f.x, f.y, f.x2, f.y2);
      c.strokeStyle = '#fff';
      c.lineWidth = 4 * u;
      c.globalAlpha = u;
      linie(c, f.x, f.y, f.x2, f.y2);
    },
    laser(c, f) {
      c.strokeStyle = f.k === 'heil' ? '#6dffa8' : '#8ff0ea';
      c.lineWidth = 3;
      linie(c, f.x, f.y, f.x2, f.y2);
      if (f.k === 'heil') {
        c.lineWidth = 4;
        linie(c, f.x2 - 7, f.y2 - 26, f.x2 + 7, f.y2 - 26);
        linie(c, f.x2, f.y2 - 33, f.x2, f.y2 - 19);
      }
    },
    blitz(c, f) {
      c.strokeStyle = '#c7f3ff';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(f.x, f.y);
      const n = 6;
      for (let i = 1; i < n; i++)
        c.lineTo(
          lerp(f.x, f.x2, i / n) + (calm ? 0 : rnd(-12, 12)),
          lerp(f.y, f.y2, i / n) + (calm ? 0 : rnd(-12, 12))
        );
      c.lineTo(f.x2, f.y2);
      c.stroke();
    },
  };
  EFFEKT.heil = EFFEKT.laser;
  function effekte(c) {
    for (const f of BF.fx) {
      const u = f.l / f.m;
      c.globalAlpha = clamp(u * 1.4, 0, 1);
      if (EFFEKT[f.k]) EFFEKT[f.k](c, f, u);
    }
    c.globalAlpha = 1;
  }
  /* Zeitblase: violetter Schleier mit Ringen */
  function zeitblase(c) {
    const { t, VW, VH } = BF;
    c.fillStyle = '#6a5cff1c';
    c.fillRect(0, 0, VW, VH);
    c.strokeStyle = '#c7b3ff';
    c.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const u = ((calm ? 0.4 : t * 0.3) + i / 3) % 1;
      c.globalAlpha = 0.3 * (1 - u);
      c.beginPath();
      c.ellipse(VW / 2, VH, VW * 0.7 * u, VH * u, 0, Math.PI, TAU);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  function texte(c) {
    c.font = '600 17px ' + F;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    for (const x of BF.tx) {
      c.globalAlpha = clamp(x.l * 1.6, 0, 1);
      c.fillStyle = '#04151b';
      c.fillText(x.s, x.x + 1.5, x.y + 1.5);
      c.fillStyle = '#ffe3d0';
      c.fillText(x.s, x.x, x.y);
    }
    c.globalAlpha = 1;
  }
  /* Railgun lädt: die Schusslinie und wen sie trifft */
  function railLinie(c, G, ich) {
    const s = sockel(ich.seat),
      a = BF.runde.zielWinkel(ich),
      q = clamp((G.uhr - ich.rq) / RAIL, 0, 1),
      x0 = s.x + Math.sin(a) * s.l,
      y0 = s.y - Math.cos(a) * s.l,
      dx = Math.sin(a),
      dy = -Math.cos(a);
    c.strokeStyle = FARBE[ich.seat];
    c.lineWidth = 1 + q * 4;
    c.globalAlpha = 0.35 + 0.45 * q;
    c.setLineDash(q < 1 ? [10, 8] : []);
    linie(c, x0, y0, x0 + dx * 1500, y0 + dy * 1500);
    c.setLineDash([]);
    c.globalAlpha = 1;
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    for (const e of G.en) {
      if (!sichtbar(e) || gross(e)) continue;
      const d = Math.abs((e.x - x0) * dy - (e.y - y0) * dx);
      if ((e.x - x0) * dx + (e.y - y0) * dy > 0 && d < e.r * 0.75 * e.z + 10) {
        c.beginPath();
        c.arc(e.x, e.y, e.r * e.z * 0.7, 0, TAU);
        c.stroke();
      }
    }
  }
  /* Fadenkreuz und der Rahmen um das Ziel darunter */
  function fadenkreuz(c, G, ich) {
    const { aim } = BF, hot = ich.hotBis > G.uhr;
    const r = 24 + (hot ? 1 : ich.heat) * 12;
    c.save();
    c.translate(aim.x, aim.y);
    c.strokeStyle = hot ? '#ff6a2d' : '#eafffd';
    c.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(0, 0, r, (i * TAU) / 4 + 0.35, ((i + 1) * TAU) / 4 - 0.35);
      c.stroke();
    }
    c.fillStyle = '#eafffd';
    c.fillRect(-1.5, -1.5, 3, 3);
    c.restore();
    const e = G.en.find(
      e =>
        e.z > 0.4 &&
        sichtbar(e) &&
        !gross(e) &&
        Math.abs(e.x - aim.x) < e.r * e.z + 26 &&
        Math.abs(e.y - aim.y) < e.r * e.z + 26
    );
    if (e) {
      const a = e.r * e.z + 10, b = a * 0.72;
      c.strokeStyle = e.type === 'schild' ? '#ffd36b' : '#ff8a52';
      c.lineWidth = 2;
      c.beginPath();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        c.moveTo(e.x + sx * a, e.y + sy * (b - 12));
        c.lineTo(e.x + sx * a, e.y + sy * b);
        c.lineTo(e.x + sx * (a - 12), e.y + sy * b);
      }
      c.stroke();
    }
  }
  function draw(c) {
    const { t, W, H, VW, VH, ox, oy, k, fest, aim, SZ } = BF;
    const G = zuSehen();
    if (!G || !SZ) return;
    const px = fest ? 0 : aim.x / W - 0.5,
      ev = G.phase === 'kampf' && !G.demo ? G.ev : null,
      ich = meinTu(),
      ka = SZ.ka,
      ak = SZ.ak;
    const ruck = BF.shake + (ev === 'beben' ? 0.1 : ev === 'vulkan' ? 0.03 : 0);
    c.save();
    if (ruck > 0 && !calm) c.translate(rnd(-1, 1) * ruck * 26, rnd(-1, 1) * ruck * 26);
    c.scale(k, k);
    ebene(c, 0, -px * 5);
    hinten(c, ka, ak, t, VW, VH, oy + H * 0.42);
    if (ev === 'ion') ionensturm(c);
    if (!G.hilfe) ferneSchlacht(c);
    ebene(c, 1, fest ? 0 : -px * 14);
    vorn(c, ka, ak, t, VW, VH, ev === 'lawine' || ev === 'vulkan' ? 2 : 1);
    katHinten(c, ev);
    c.save();
    c.translate(ox, oy);
    if (ev === 'tornado') wirbel(c, G);
    warnlinien(c, G);
    schilde(c, G);
    G.en
      .slice()
      .sort((a, b) => a.z - b.z)
      .forEach(e => ship(c, e));
    if (G.hilfe) verstaerkung(c, G);
    if (ev === 'nebel') nebel(c, ka);
    c.restore();
    ebene(c, 2, fest ? 0 : -px * 26);
    c.save();
    c.translate(ox, oy);
    deko(c, fest ? 0 : -px * 26);
    for (const o of G.kap) kapsel(c, o);
    for (const o of G.stein) brocken(c, o, t);
    eigeneSchuesse(c, G);
    feindSchuesse(c, G);
    schild(c, G.hp / 100);
    wirkBild(c, G);
    for (const u of G.tu) turm(c, u, G, u === ich);
    effekte(c);
    c.restore();
    katVorn(c, G, ev);
    if (G.zl > 0) zeitblase(c);
    c.save();
    c.translate(ox, oy);
    texte(c);
    if (ST.mode === 'play' && ich && !G.demo && !G.aus) {
      if (ich.rq >= 0) railLinie(c, G, ich);
      fadenkreuz(c, G, ich);
    }
    c.restore();
    c.restore();
  }
  return { wackel, draw };
})();
