'use strict';
/* „Stellung halten“: Gegner mit ihren Schilden, Kapseln und Geschütze malen.
   Läuft nur im Browser. */
BF.schiffe = (() => {
  const { F, SCHUTZ, CORE, HANGAR, gross, KAP } = BF.werte;
  const { sockel, jetztEv } = BF.stand;
  const { leucht } = BF.malen;
  const { flieger } = BF.flugkoerper;

  const FARBE = ['#4fd8e8', '#ffb27a', '#c7b3ff'], SITZ = ['Mitte', 'Bunker links', 'Bunker rechts'];
  const sichtbar = e => e.type !== 'tarn' || e.sicht > 0,
    puls = (v, a = 0) => (calm ? 0 : Math.sin(BF.t * v + a));
  const kreis = (c, x, y, r, f) => {
    c.fillStyle = f;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  };
  const linie = (c, x, y, x2, y2) => {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.stroke();
  };
  const hell = (c, f) => {
    c.save();
    c.globalCompositeOperation = 'lighter';
    f();
    c.restore();
  };
  /* Ein Gegner: fertiges Bild aus flugkoerper.js, dazu alles, was sich bewegt oder leuchtet */
  function ship(c, e) {
    const { t, k } = BF;
    const v = sichtbar(e),
      al = e.type === 'fighter' ? clamp(e.z * 1.6, 0.35, 1) : v ? 1 : 0.08 + 0.05 * puls(7, e.p),
      T = e.type;
    c.save();
    c.translate(e.x, e.y);
    c.scale(e.z, e.z);
    c.rotate(e.a || 0);
    c.globalAlpha = al;
    if (e.ass)
      hell(c, () => {
        c.globalAlpha = al * (0.5 + 0.15 * puls(5, e.p));
        leucht(c, '#ffc93d', 0, 0, e.r * 1.5, e.r * 1.1);
      });
    if (T === 'festung') hell(c, () => leucht(c, e.wild ? '#ff4a2d' : '#4fd8ff', 0, 0, 150));
    flieger(c, T, k * ST.dpr, t + e.p, { weiss: e.hit > 0 && v, matt: v ? 1 : 5 });
    c.globalAlpha = 1;
    if (T === 'boss') {
      CORE.forEach(([x, y], i) => {
        const an = e.cores[i] > 0;
        kreis(c, x, y, 24, '#0c161b');
        c.strokeStyle = '#8fa8b0';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(x, y, 21, 0, TAU);
        c.stroke();
        if (an) {
          hell(c, () => leucht(c, '#ff6a2d', x, y, 38 + 4 * puls(6, i)));
          kreis(c, x, y, 14 + 2 * puls(6, i), '#ff6a2d');
          kreis(c, x, y, 7, '#ffe3d0');
        } else kreis(c, x, y, 14, '#1a2328');
      });
      for (const [x, y] of HANGAR) {
        c.fillStyle = e.offen ? '#ffb27a' : '#22333a';
        c.globalAlpha = e.offen ? 0.65 + 0.3 * puls(9) : 1;
        c.fillRect(x - 18, y - 5, 36, 11);
        c.globalAlpha = 1;
      }
    }
    if (T === 'kreuzer') {
      const x = e.u * 150, y = 30;
      kreis(c, x, y, 22, '#0c161b');
      hell(c, () => leucht(c, e.wild ? '#ff4a2d' : '#ffb27a', x, y, 40 + 4 * puls(7)));
      kreis(c, x, y, 13 + 2 * puls(7), e.wild ? '#ff4a2d' : '#ffb27a');
      kreis(c, x, y, 5, '#fff3e2');
    }
    if (T === 'koenigin') {
      const o = e.offen;
      if (o) hell(c, () => leucht(c, '#ff5a6a', 0, 6, 74 + 6 * puls(5)));
      kreis(c, 0, 6, 30, '#2a0d16');
      if (o) {
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9 + t * 0.5, r = i ? 16 : 0;
          kreis(c, Math.cos(a) * r, 6 + Math.sin(a) * r, 6 + 1.5 * puls(8, i), i % 2 ? '#ff8a8a' : '#ffc2a8');
        }
      }
      c.fillStyle = '#8a5a62';
      c.strokeStyle = '#170b10';
      c.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        c.save();
        c.translate(0, 6);
        c.rotate((i * TAU) / 6);
        c.translate(0, o ? -36 : 0);
        c.scale(1, o ? 0.45 : 1);
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(-20, -14, -15, -31);
        c.quadraticCurveTo(0, -38, 15, -31);
        c.quadraticCurveTo(20, -14, 0, 0);
        c.fill();
        c.stroke();
        c.restore();
      }
    }
    if (T === 'festung') {
      for (let i = 0; i < 6; i++) {
        const a = e.u + ((i + 0.5) * TAU) / 6, h = e.cores[i] / (e.cm || 1);
        if (!(h > 0)) {
          c.strokeStyle = '#4fd8ff';
          c.globalAlpha = 0.16;
          c.lineWidth = 2;
          c.setLineDash([3, 7]);
          c.beginPath();
          c.arc(0, 0, 96, a - 0.42, a + 0.42);
          c.stroke();
          c.setLineDash([]);
          c.globalAlpha = 1;
          continue;
        }
        c.save();
        c.translate(Math.cos(a) * 92, Math.sin(a) * 92);
        c.rotate(a + Math.PI / 2);
        c.globalAlpha = 0.55 + 0.45 * Math.min(1, h);
        flieger(c, 'platte', k * ST.dpr, t);
        c.restore();
      }
      hell(c, () => leucht(c, e.wild ? '#ff4a2d' : '#ffb27a', 0, 0, 34 + 4 * puls(6)));
      kreis(c, 0, 0, 11 + 2 * puls(6), '#fff3e2');
    }
    if (e.lade > 0)
      hell(c, () =>
        leucht(
          c,
          '#ff3d1f',
          0,
          T === 'festung' ? 0 : 44,
          26 + 34 * (1 - Math.min(1, e.lade / 2) + (BF.on ? 0.4 + 0.3 * puls(12) : 0))
        )
      );
    if (e.sal > 0)
      hell(c, () => {
        c.globalAlpha = 0.6 + 0.35 * puls(24);
        leucht(c, '#ffb03a', 0, 18, e.r * 1.1, 46);
      });
    c.globalAlpha = 1;
    if (e.kalt > 0 || e.stumm > 0)
      hell(c, () => {
        c.globalAlpha = 0.55;
        leucht(c, '#7fd4ff', 0, 0, e.r * 1.3, e.r);
      });
    c.globalAlpha = 1;
    if (T === 'mine') hell(c, () => leucht(c, '#ff3d1f', 0, 0, 16 + 9 * puls(6, e.p)));
    if (T === 'stoerer' && !calm) {
      c.strokeStyle = '#e06bff';
      c.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        const u = (t * 0.9 + i / 3) % 1;
        c.globalAlpha = (1 - u) * 0.6;
        c.beginPath();
        c.arc(0, -30, 8 + u * 46, -2.5, -0.64);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    if (T === 'sniper' && e.ph === 1) hell(c, () => leucht(c, '#ff4a2d', 0, 38, 14 + 6 * puls(18)));
    if (e.ass) {
      c.fillStyle = '#ffd36b';
      c.strokeStyle = '#3a2500';
      c.lineWidth = 1;
      const y = -e.r * 0.8 - 22;
      c.beginPath();
      c.moveTo(-11, y);
      c.lineTo(-7, y - 8);
      c.lineTo(-3, y - 2);
      c.lineTo(0, y - 11);
      c.lineTo(3, y - 2);
      c.lineTo(7, y - 8);
      c.lineTo(11, y);
      c.lineTo(9, y + 5);
      c.lineTo(-9, y + 5);
      c.closePath();
      c.fill();
      c.stroke();
    }
    if (v && e.hp < e.hm && !gross(e)) {
      const y = -e.r * 0.8 - 12;
      c.fillStyle = '#04151bcc';
      c.fillRect(-31, y - 1, 62, 7);
      c.fillStyle = e.ass ? '#ffd36b' : '#ff6a2d';
      c.fillRect(-30, y, (60 * Math.max(0, e.hp)) / e.hm, 5);
    }
    c.restore();
  }
  /* Schildträger: goldene Linien zu allen Drohnen, die er gerade schützt */
  function schilde(c, G) {
    if (jetztEv('sonne')) return;
    for (const s of G.en) {
      if (s.type !== 'schild' || s.aus > 0 || s.tot) continue;
      const l = G.en.filter(
        o =>
          o !== s &&
          o.type !== 'schild' &&
          o.type !== 'mine' &&
          !gross(o) &&
          sichtbar(o) &&
          Math.hypot(o.x - s.x, o.y - s.y) < SCHUTZ
      );
      if (!l.length) continue;
      c.strokeStyle = '#ffd36b';
      c.lineWidth = 1.6;
      c.globalAlpha = 0.55;
      c.setLineDash([5, 6]);
      c.beginPath();
      for (const o of l) {
        c.moveTo(s.x, s.y - 14 * s.z);
        c.lineTo(o.x, o.y);
      }
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 0.32 + 0.1 * puls(5);
      c.lineWidth = 2;
      for (const o of l) {
        c.beginPath();
        c.arc(o.x, o.y, o.r * o.z * 0.9, Math.PI * 1.05, Math.PI * 1.95);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
  }
  function kapsel(c, o) {
    const [, col, ch] = KAP[o.k];
    c.save();
    c.translate(o.x, o.y);
    hell(c, () => {
      c.globalAlpha = 0.7 + 0.2 * puls(6);
      leucht(c, col, 0, 0, 30);
    });
    c.rotate(calm ? 0 : Math.sin(BF.t * 3 + o.id) * 0.2);
    c.fillStyle = '#0c1f26';
    c.strokeStyle = col;
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(-9, -14);
    c.lineTo(9, -14);
    c.lineTo(16, 0);
    c.lineTo(9, 14);
    c.lineTo(-9, 14);
    c.lineTo(-16, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = '#ffffff55';
    c.lineWidth = 1;
    linie(c, -8, -11, 8, -11);
    c.fillStyle = col;
    c.font = '600 15px ' + F;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(ch, 0, 1);
    c.restore();
  }
  /* Ein Geschütz. Sitz 0 ist das große in der Mitte, 1 und 2 stehen auf den Bunkern. */
  function turm(c, u, G, ich) {
    const { t, H, on } = BF;
    const s = sockel(u.seat),
      T = G.uhr,
      hot = u.hotBis > T ? 1 : clamp(u.heat, 0, 1),
      sc = BF.k * ST.dpr,
      gr = u.seat === 0;
    c.save();
    c.translate(s.x, s.y);
    c.rotate(u.a);
    c.save();
    c.translate(0, gr ? -48 : -28);
    flieger(c, gr ? 'rohr' : 'rohr2', sc, t);
    c.restore();
    if (gr && u.gatling) {
      c.fillStyle = '#22333a';
      c.fillRect(-19, -70 + (calm ? 0 : (t * 60) % 6), 38, 4);
    }
    if (hot > 0.05) {
      c.fillStyle = '#ff7a2d';
      c.globalAlpha = hot * 0.85;
      if (gr) {
        c.fillRect(-18, -92, 17, 12);
        c.fillRect(1, -92, 17, 12);
      } else c.fillRect(-9, -62, 18, 11);
      hell(c, () => {
        c.globalAlpha = hot * 0.7;
        leucht(c, '#ff6a1f', 0, gr ? -86 : -56, gr ? 34 : 22);
      });
      c.globalAlpha = 1;
    }
    c.restore();
    if (gr) {
      c.save();
      c.translate(s.x, H - 40);
      flieger(c, 'fuss', sc, t);
      c.restore();
      if (on) {
        c.fillStyle = FARBE[0];
        c.fillRect(s.x - 16, H - 34, 20, 7);
      }
    } else {
      c.fillStyle = '#4b626a';
      c.beginPath();
      c.arc(s.x, s.y + 4, 15, Math.PI, TAU);
      c.fill();
      c.strokeStyle = '#b7cad0';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(s.x, s.y + 4, 13, Math.PI * 1.1, Math.PI * 1.6);
      c.stroke();
      c.fillStyle = FARBE[u.seat];
      c.fillRect(s.x - 9, s.y, 18, 4);
    }
    if (on) {
      const p = on.ps[u.seat];
      if (p) {
        const y = gr ? H - 10 : s.y - 76; // auf den Bunkern über dem Rohr: unten liegen dort die Anzeigen
        c.font = '600 13px ' + F;
        c.textAlign = 'center';
        c.fillStyle = '#04151b';
        c.fillText(ich ? 'Du' : p.n, s.x + 1, y + 1);
        c.fillStyle = u.aktiv ? FARBE[u.seat] : '#8fa3a8';
        c.fillText(ich ? 'Du' : p.n, s.x, y);
      }
    }
  }
  return { FARBE, SITZ, sichtbar, puls, kreis, linie, hell, ship, schilde, kapsel, turm };
})();
