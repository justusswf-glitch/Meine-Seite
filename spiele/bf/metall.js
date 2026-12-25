'use strict';
/* „Stellung halten“: Blech mit Kratzern und Rost, Träger, Plattformen und Decks.
   Läuft nur im Browser. */
BF.metall = (() => {
  const { NT, rn, fbm, pixel } = BF.malen;

  let blechT = null;
  const blech = () =>
    (blechT =
      blechT ||
      pixel(256, 256, 1, (x, y, p) => {
        const n = fbm(x * 0.045, y * 0.045, 4), s = rn(x * 0.9, y * 0.06), k = rn(x * 0.05, y * 1.1);
        let v =
          128 +
          (n - 0.5) * 130 +
          (s - 0.5) * 26 +
          (k > 0.86 ? 26 : 0) -
          (NT[(x * 7 + y * 911) & 65535] > 0.985 ? 46 : 0);
        p[0] = p[1] = p[2] = v;
      }));
  /* Alles schon Gemalte in c bekommt Blech und Licht von oben */
  function patina(c, x, y, w, h, st = 0.5) {
    c.save();
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = st;
    const m = c.createPattern(blech(), 'repeat');
    c.globalCompositeOperation = 'source-atop';
    const b = leinwand(w, h), g = b.getContext('2d');
    g.fillStyle = m;
    g.fillRect(0, 0, w, h);
    const D = g.getImageData(0, 0, b.width, b.height), a = D.data;
    for (let i = 0; i < a.length; i += 4) {
      const v = a[i] - 128;
      a[i] = a[i + 1] = a[i + 2] = v > 0 ? 255 : 0;
      a[i + 3] = Math.min(255, Math.abs(v) * 2.1);
    }
    g.putImageData(D, 0, 0);
    c.drawImage(b, x, y, w, h);
    c.globalAlpha = 1;
    const s = c.createLinearGradient(0, y, 0, y + h);
    s.addColorStop(0, '#ffffff3d');
    s.addColorStop(0.42, '#ffffff00');
    s.addColorStop(1, '#0000005c');
    c.fillStyle = s;
    c.fillRect(x, y, w, h);
    c.restore();
  }
  /* Fachwerk zwischen zwei Punkten */
  function traeger(c, x1, y1, x2, y2, b, f, f2) {
    const L = Math.hypot(x2 - x1, y2 - y1);
    c.save();
    c.translate(x1, y1);
    c.rotate(Math.atan2(y2 - y1, x2 - x1));
    c.strokeStyle = f2;
    c.lineWidth = b * 0.1;
    c.beginPath();
    for (let x = 0, i = 0; x < L; x += b, i++) {
      c.moveTo(x, i % 2 ? -b / 2 : b / 2);
      c.lineTo(Math.min(L, x + b), i % 2 ? b / 2 : -b / 2);
      c.moveTo(x, -b / 2);
      c.lineTo(x, b / 2);
    }
    c.stroke();
    c.strokeStyle = f;
    c.lineWidth = b * 0.2;
    c.beginPath();
    c.moveTo(0, -b / 2);
    c.lineTo(L, -b / 2);
    c.moveTo(0, b / 2);
    c.lineTo(L, b / 2);
    c.stroke();
    c.restore();
  }
  /* Bohrplattform auf Stelzen, s: Größe, kaputt: gekippt und brennend */
  function plattform(c, x, y, s, F, kaputt) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (kaputt) c.rotate(0.2);
    for (const a of [-62, -22, 24, 62]) {
      traeger(c, a, -20, a * 1.1, 96, 9, F.m, F.d);
    }
    for (const h of [14, 48]) traeger(c, -66, h, 66, h + 4, 6, F.m, F.d);
    const st = (d, f) => {
      c.fillStyle = f;
      c.fill(new Path2D(d));
    };
    st('M-92-34H92l-8 18H-84z', F.m);
    st('M-92-34H92v5H-92z', F.l);
    st('M-84-16H84l-3 5H-81z', F.d);
    st('M-70-34v-30h34v30z', F.m);
    st('M-70-64h34v5h-34z', F.l);
    st('M-30-34v-48h26v48z', F.d);
    st('M-30-82h26v4h-26z', F.l);
    st('M6-34v-22h58v22z', F.m);
    st('M6-56h58v4H6z', F.l);
    st('M12-56a12 10 0 0 1 24 0z', F.l);
    traeger(c, 76, -34, 76, -116, 8, F.l, F.m);
    if (!kaputt) traeger(c, 76, -112, 16, -98, 6, F.l, F.m);
    traeger(c, -17, -82, -17, -138, 5, F.l, F.m);
    c.fillStyle = F.w;
    for (const [a, b] of [
      [-64, -54], [-55, -54], [-46, -54], [-64, -44], [-46, -44], [-24, -72], [-14, -72], [-24, -60], [-14, -50],
      [12, -46], [22, -46], [44, -46], [54, -46],
    ])
      c.fillRect(a, b, 5, 4);
    c.strokeStyle = F.l;
    c.lineWidth = 1;
    c.beginPath();
    for (let a = -90; a <= 90; a += 9) {
      c.moveTo(a, -34);
      c.lineTo(a, -41);
    }
    c.moveTo(-90, -41);
    c.lineTo(90, -41);
    c.stroke();
    c.restore();
  }
  /* Deck aus Stahlplatten ganz vorn */
  function deck(c, w, h, F) {
    const y = h - 60;
    c.fillStyle = F.m;
    c.fillRect(0, y, w, 60);
    c.fillStyle = F.l;
    c.fillRect(0, y, w, 3);
    c.fillStyle = F.d;
    c.fillRect(0, y + 3, w, 5);
    const R = zufall(5);
    for (let x = -20, i = 0; x < w; x += 64, i++)
      for (let z = 0; z < 3; z++) {
        const X = x + (z % 2) * 30, yy = y + 8 + z * 18;
        c.fillStyle = R() < 0.5 ? '#0000001c' : '#ffffff12';
        c.fillRect(X, yy, 63, 17);
        c.strokeStyle = '#0006';
        c.lineWidth = 1;
        c.strokeRect(X + 0.5, yy + 0.5, 63, 17);
        c.fillStyle = '#ffffff30';
        for (const a of [4, 59]) for (const b of [4, 13]) c.fillRect(X + a, yy + b, 1.4, 1.4);
        if (R() < 0.16) {
          c.fillStyle = '#0005';
          for (let a = 0; a < 5; a++) c.fillRect(X + 16 + a * 7, yy + 5, 4, 8);
        }
      }
    for (let x = 0; x < w; x += 22) {
      c.fillStyle = '#e8b23a';
      c.beginPath();
      c.moveTo(x, y + 3);
      c.lineTo(x + 11, y + 3);
      c.lineTo(x + 6, y + 8);
      c.lineTo(x - 5, y + 8);
      c.fill();
    }
    c.strokeStyle = F.l;
    c.lineWidth = 1.6;
    c.globalAlpha = 0.8;
    c.beginPath();
    for (let x = 8; x < w; x += 34) {
      c.moveTo(x, y);
      c.lineTo(x, y - 15);
    }
    c.moveTo(0, y - 15);
    c.lineTo(w, y - 15);
    c.moveTo(0, y - 8);
    c.lineTo(w, y - 8);
    c.stroke();
    c.globalAlpha = 1;
  }
  function feuerSchein(c, x, y, r, f = '#ff7a1f') {
    const s = c.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, f + 'cc');
    s.addColorStop(0.35, f + '55');
    s.addColorStop(1, f + '00');
    c.fillStyle = s;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  return { patina, traeger, plattform, deck, feuerSchein };
})();
