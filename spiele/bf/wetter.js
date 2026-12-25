'use strict';
/* „Stellung halten“: Leben in der Landschaft hinter und vor den Bergen. Wird jedes Bild neu gemalt, darum sparsam.
   Läuft nur im Browser. */
BF.wetter = (() => {
  const { leucht, kr } = BF.malen;

  function hinten(c, ka, ak, t, w, h, kra) {
    // hinter den Bergen
    if (ka === 0 && ak === 1) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 26; i++) {
          const u = i / 25,
            x = u * w,
            T = calm ? 0 : t * 0.22,
            y = h * (0.13 + j * 0.07) + Math.sin(u * 6 + T + j * 2) * h * 0.045 + Math.sin(u * 13 - T * 1.7) * h * 0.02,
            l = h * (0.17 + 0.07 * Math.sin(u * 9 + T * 2 + j));
          c.globalAlpha = (0.11 + 0.08 * Math.sin(u * 17 + T * 3 + j * 1.3)) * (1 - j * 0.18);
          leucht(c, ['#3dffb0', '#4fd8ff', '#a86bff'][j], x, y + l * 0.4, w * 0.05, l);
        }
      c.restore();
    }
    if (ka === 2 && ak) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.5 + (calm ? 0 : 0.2 * Math.sin(t * 2.1) + 0.1 * Math.sin(t * 5.3));
      leucht(c, '#ff6a1f', w / 2, kra - 10, 150, 110);
      c.restore();
    }
    if (ka === 4 && !calm) {
      const z = Math.sin(t * 1.3) + Math.sin(t * 3.7) + Math.sin(t * 0.61);
      if (z > (ak ? 1.75 : 2.3)) {
        c.fillStyle = '#dcecff';
        c.globalAlpha = 0.22;
        c.fillRect(0, 0, w, h);
        c.globalAlpha = 1;
      }
    }
  }
  function vorn(c, ka, ak, t, w, h, stark) {
    // vor den Bergen, hinter den Gegnern. stark: 1 normal, mehr bei Katastrophen
    if (calm && stark < 2) stark *= 0.5;
    const n = v => Math.round(((v * w) / 800) * stark),
      T = calm ? t * 0.3 : t;
    c.save();
    if (ka === 0 || (ka === 2 && ak < 2)) {
      c.fillStyle = ka ? '#b9a9a4' : '#ffffff';
      for (let i = 0; i < n(ka ? 46 : 70); i++) {
        const z = 0.4 + kr(i),
          x = (((kr(i + 500) * w + T * (ka ? 9 : 22) * z + Math.sin(T * 0.8 + i) * 12) % w) + w) % w,
          y = (kr(i + 900) * h + T * (ka ? 20 : 34) * z) % h;
        c.globalAlpha = (0.25 + 0.45 * kr(i + 77)) * (ka ? 0.55 : 1);
        c.beginPath();
        c.arc(x, y, 0.7 + z * 1.1, 0, TAU);
        c.fill();
      }
    }
    if (ka === 2 || (ka === 3 && ak === 2)) {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n(ak === 2 ? 60 : ak ? 34 : 14); i++) {
        const u = (kr(i) + T * (0.05 + 0.06 * kr(i + 3))) % 1,
          x = (kr(i + 500) * w + Math.sin(T * 1.4 + i) * 26 * u + T * 7) % w;
        c.globalAlpha = (1 - u) * (0.6 + 0.4 * Math.sin(T * 9 + i));
        leucht(c, '#ff8a2f', x, h * (1 - u * 0.85) - 30, 2.2 + 3 * kr(i + 9));
      }
    }
    if (ka === 1) {
      c.fillStyle = '#ffe9bd';
      for (let i = 0; i < n(34); i++) {
        const x = ((kr(i) * w + T * (40 + 60 * kr(i + 7))) % (w + 60)) - 30;
        c.globalAlpha = 0.1 + 0.18 * kr(i + 5);
        c.fillRect(x, h * (0.55 + 0.42 * kr(i + 300)), 10 + 22 * kr(i + 2), 1.2);
      }
    }
    if (ka === 3 && ak < 2) {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n(ak ? 46 : 18); i++) {
        const x = (kr(i) * w + Math.sin(T * 0.5 + i * 3) * 40 + w) % w,
          y = h * (0.45 + 0.48 * kr(i + 300)) + Math.cos(T * 0.7 + i) * 20;
        c.globalAlpha = Math.max(0, Math.sin(T * (1 + kr(i + 4)) + i * 2)) * (ak ? 0.9 : 0.45);
        leucht(c, ak ? '#6ffff0' : '#fff3b0', x, y, ak ? 5 : 3.4);
      }
    }
    if (ka === 4) {
      c.strokeStyle = '#cfe4ee';
      c.lineWidth = 1;
      c.globalAlpha = ak ? 0.34 : 0.16;
      c.beginPath();
      for (let i = 0; i < n(ak ? 110 : 46); i++) {
        const v = 520 + 260 * kr(i),
          x = ((((kr(i + 500) * (w + 200) - T * v * 0.28) % (w + 200)) + w + 200) % (w + 200)) - 100,
          y = (kr(i + 900) * h + T * v) % h,
          l = 10 + 14 * kr(i + 8);
        c.moveTo(x, y);
        c.lineTo(x - l * 0.28, y + l);
      }
      c.stroke();
    }
    if (ka === 5) {
      for (let i = 0; i < n(ak ? 22 : 9); i++) {
        const z = 0.4 + kr(i),
          x = (((kr(i + 500) * w + T * 7 * z) % w) + w) % w,
          y = h * (0.1 + 0.7 * kr(i + 300)) + Math.sin(T * 0.3 + i) * 8;
        c.save();
        c.translate(x, y);
        c.rotate(T * 0.4 * z + i);
        c.globalAlpha = 0.6;
        c.fillStyle = i % 3 ? '#7f8ea4' : '#4a566a';
        c.fillRect(-2.4 * z, -1 * z, 4.8 * z, 2 * z);
        c.restore();
      }
      if (ak === 2) {
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.6 + 0.3 * Math.sin(T * 6) + 0.1 * Math.sin(T * 17);
        leucht(c, '#ff7a2f', w * 0.77, h - 118, 70, 60);
      }
    }
    if (ka === 4 && ak === 2) {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) {
        const u = (T * 0.6 + kr(i)) % 1;
        c.globalAlpha = (1 - u) * 0.7;
        leucht(c, '#ff7a2f', w * 0.86 + (kr(i + 4) - 0.5) * 50 + u * 26, h - 170 - u * 90, 16 * (1 - u * 0.4) + 6);
      }
    }
    c.restore();
  }
  return { hinten, vorn };
})();
