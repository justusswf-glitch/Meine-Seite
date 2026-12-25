'use strict';
/* „Meine Kraft“: Wolken und Berge in der Ferne.
   Läuft nur im Browser. */
MC.ferne = (() => {
  /* Gemalt wird klein und dann um ganze Bildpunkte vergrößert, so sitzt alles auf einem groben Raster und nichts
     verschwimmt. Die Formen leben in ruhigen Schritten, 12 je Sekunde: Wolken plustern sich auf und federn, durch die
     Berge läuft eine Welle. munter: ganz im Menü, beim Spielen kaum. zeit steht still, wer weniger Bewegung will.
     wolken: Deckkraft, 0 ohne. farben: je Bergkette Fläche und Kante, die hintere zuerst */
  const blaetter = [];
  function ferne(c, { w, h, hz, cx, dpr, zeit, munter, wolken, farben }) {
    const P = Math.max(1, Math.round(4 * dpr)) / dpr,
      W = Math.ceil(w / P) + 1,
      tick = Math.floor(zeit * 12) / 12,
      boden = Math.round(hz / P);
    /* Eine Ebene: weg ist, wie weit sie gescrollt ist. male bekommt die erste Rasterspalte */
    const ebene = (i, H, oben, weg, male) => {
      let b = blaetter[i];
      if (!b || b.width !== W || b.height !== H) b = blaetter[i] = leinwand(W, H);
      const x = b.getContext('2d'), G = Math.floor(weg / P);
      x.clearRect(0, 0, W, H);
      male(x, G);
      c.drawImage(b, -Math.round((weg - G * P) * dpr) / dpr, oben, W * P, H * P);
    };
    c.imageSmoothingEnabled = false;
    if (wolken > 0) {
      const Y = Math.round(boden * 0.12) + 14;
      c.globalAlpha = wolken;
      ebene(0, Y + 24, 0, cx / 8 + zeit * 6, (x, G) => {
        for (let j = Math.floor((G - 50) / 68); j * 68 < G + W; j++) {
          const z = Math.imul(j + 7, 2654435761) >>> 0,
            art = (z >>> 8) % 3,
            eigen = tick + ((z >>> 12) % 60) / 10,
            // ein Hüpfer alle paar Sekunden: ducken, strecken, ausfedern
            q = eigen % (5 + art),
            f = q < 0.25 ? -1 : q < 0.5 ? 2 : q < 0.67 ? -1 : q < 0.84 ? 1 : Math.sin(eigen * 1.3) > 0.4 ? 1 : 0,
            X = j * 68 + ((z >>> 4) % 14) - G,
            u = Y + (z % 20);
          x.fillStyle = '#fff8ea';
          x.fillRect(X + f, u - 4, 42 - 2 * f, 4);
          x.fillRect(X + 6 + art * 3, u - 7 - f, 24, 4 + f);
          x.fillRect(X + 14 + art * 2, u - 10 - 2 * f, 11, 4 + f);
          x.fillStyle = '#ddd3d8';
          x.fillRect(X + f, u - 1, 42 - 2 * f, 1);
        }
      });
      c.globalAlpha = 1;
    }
    // im Menü rückt der Boden je Bild gleich weit, mit ganzen Teilern tun es die Berge auch
    [[6, 19, 6], [3, 10, 5]].forEach(([k, hoch, st], i) => {
      const oben = boden - hoch - 14, H = Math.max(1, Math.ceil(h / P) - oben);
      ebene(i + 1, H, oben * P, cx / k, (x, G) => {
        // ab und zu läuft ein kleiner Hüpfer durch die Kette
        const huepf = munter > 0.5 ? ((tick * 16) | 0) % 150 : -9;
        for (let u = Math.floor(G / st); u * st < G + W; u++) {
          const berg = Math.round((Math.sin(u * 0.21 + i * 2) * 2 + Math.sin(u * 0.07 + i) * 3) * 2.5),
            d = (((u - huepf + i * 60) % 150) + 150) % 150,
            y =
              14 -
              berg -
              Math.round(Math.sin(tick * 1.7 - u * 0.4 + i * 2) * (0.2 + munter * 0.8)) -
              (d < 1 ? 1 : d < 3 ? 2 : d < 4 ? 1 : 0),
            X = u * st - G;
          x.fillStyle = farben[i][0];
          x.fillRect(X, y, st, H);
          x.fillStyle = farben[i][1];
          x.fillRect(X, y, st, 1);
        }
      });
    });
  }
  return { ferne };
})();
