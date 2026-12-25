'use strict';
/* „Meine Kraft“: ein ganzes Bild von hinten nach vorn.
   Läuft nur im Browser. */
MC.bild = (() => {
  const { WY, BODEN, TIEF, GLUT, ENDM } = MC.werte;
  const { B, ID } = MC.bloecke;
  const { MOB } = MC.tiere;
  const { BIOM } = MC.landschaften;
  const { stueck, cxVon, at, oben, biom, solid, fluessig } = MC.welt;
  const { licht, sun, lum } = MC.licht;
  const { kaefigArt } = MC.leben;
  const { doll } = MC.figuren;
  const { tier } = MC.tierbilder;
  const { ferne } = MC.ferne;
  const { cell, inReach } = MC.graben;
  const { cam } = MC.schritt;
  const { wahl } = MC.einstellungen;

  /* FOV: wie viele Blöcke in der Höhe zu sehen sind (S.fov). So ist man auf jedem Bildschirm gleich nah dran. Ohne
     Einstellung haben Blöcke eine feste Größe, weiter weg als dann geht es nicht. */
  const FOVMIN = 6,
    block0 = () => (MC.w >= 640 && MC.h >= 420 ? 48 : ST.dpr > 1.4 ? 40 : 32),
    fovMax = () => Math.max(FOVMIN + 1, Math.floor(MC.h / block0())),
    fov = () => (Number.isInteger(S.fov) && S.fov >= FOVMIN ? Math.min(S.fov, fovMax()) : fovMax());
  function resize() {
    const { g } = MC;
    MC.w = ST.w;
    MC.h = ST.h;
    // ganze Bildpunkte, sonst blitzen auf Bildschirmen mit 125 oder 150 % Größe Fugen zwischen den Blöcken auf
    MC.T = Math.round((fov() < fovMax() ? MC.h / fov() : block0()) * ST.dpr) / ST.dpr;
    // genau so groß zeigen, wie gemalt ist: Schon ein halber Bildpunkt mehr, und alles Bewegte flimmert
    const cv = $('cv');
    cv.style.setProperty('--breit', cv.width / ST.dpr + 'px');
    cv.style.setProperty('--hoch', cv.height / ST.dpr + 'px');
    if (!resize.an) {
      resize.an = 1;
      MC.texturen.start();
    }
    if (!MC.skin) MC.skins.setSkin();
    // die Kamerafahrt hinter dem Menü läuft einfach weiter
    if (g && g.ka === undefined) {
      g.cx = undefined;
      cam(1);
    }
  }
  const mixe = (A, Z, u) => `rgb(${A.map((v, i) => Math.round(lerp(v, Z[i], u))).join()})`,
    mix = (a, b, u) => mixe(rgbAus(a), rgbAus(b), u);
  const RISS = [
    [7, 7, 2, 2], [5, 6, 2, 1], [9, 9, 3, 1], [4, 4, 1, 2], [8, 3, 1, 4], [11, 5, 1, 4], [3, 10, 3, 1], [7, 11, 1, 3],
    [12, 10, 1, 3], [2, 2, 2, 1], [12, 2, 2, 1], [1, 7, 2, 1], [13, 13, 2, 1], [5, 13, 2, 1],
  ],
    DUNKEL = ['#2c2146', '#231a3a'];
  function draw(c) {
    if (!MC.g) return;
    c.imageSmoothingEnabled = false;
    const p = MC.g.p;
    const X0 = Math.floor(MC.g.cx - MC.w / 2 / MC.T),
      Y0 = Math.floor(MC.g.cy - MC.h / 2 / MC.T),
      cols = Math.ceil(MC.w / MC.T) + 2,
      rows = Math.ceil(MC.h / MC.T) + 2,
      /* Alles liegt auf demselben Raster aus Bildpunkten, die Kamera auch. Einzeln gerundet zitterten Figuren und Tiere
         gegen die Blöcke. Die Kamera richtet sich nach der eigenen Figur, damit auch die ruhig bleibt */
      px = v => Math.round(v * ST.dpr) / ST.dpr,
      OX = px(p.x * MC.T) - px((p.x - MC.g.cx) * MC.T + MC.w / 2),
      OY = px(p.y * MC.T) - px((p.y - MC.g.cy) * MC.T + MC.h / 2),
      sx = x => px(x * MC.T) - OX,
      sy = y => px(y * MC.T) - OY,
      L = MC.g.li;
    if (
      MC.g.relight ||
      !L ||
      X0 - 2 < L.x0 ||
      Y0 - 2 < L.y0 ||
      X0 + cols + 2 > L.x0 + L.w ||
      Y0 + rows + 2 > L.y0 + L.h
    ) {
      MC.g.relight = false;
      MC.g.li = licht(X0 - 17, Y0 - 17, cols + 34, rows + 34);
    }
    const s = sun(), n = (s - 0.16) / 0.84, ende = MC.g.cx > ENDM;
    const endHimmel =
      ende &&
      MC.texturen.himmel &&
      MC.texturen.himmel.ende &&
      MC.texturen.himmel.ende(c, MC.w, MC.h, MC.g.cx * MC.T, MC.g.cy * MC.T);
    if (ende && !endHimmel) {
      c.fillStyle = '#0d0816';
      c.fillRect(0, 0, MC.w, MC.h);
      const o = Math.floor(MC.g.cx * MC.T * 0.1), u = Math.floor(MC.g.cy * MC.T * 0.1);
      for (let i = 0; i < 90; i++) {
        c.fillStyle = i % 3 ? '#1c1230' : '#2a1c44';
        const q = 8 + (i % 5) * 7;
        c.fillRect(
          ((((i * 173 - o) % (MC.w + 60)) + MC.w + 60) % (MC.w + 60)) - 30,
          ((((i * 97 - u) % (MC.h + 60)) + MC.h + 60) % (MC.h + 60)) - 30,
          q,
          q / 2
        );
      }
    } else {
      /* Himmel, eckige Sonne, Wolken, Stufenhügel in den Farben der Landschaft */
      /* Der Horizont geht nur ein wenig mit der Kamera auf und ab, sonst hüpft die Ferne mit jeder Stufe im Boden */
      const hz = px(clamp(MC.h / 2 + (3.4 + (BODEN - 2.4 - MC.g.cy) * 0.3) * MC.T, MC.h * 0.25, MC.h)),
        G = c.createLinearGradient(0, 0, 0, Math.max(60, hz)),
        hb = biom(Math.floor(MC.g.cx)),
        herbst = hb === 0 ? 1 : 0;
      MC.g.hm = MC.g.hm === undefined ? herbst : lerp(MC.g.hm, herbst, 0.03);
      G.addColorStop(
        0,
        mixe(rgbAus('#141433'), [lerp(98, 243, MC.g.hm), lerp(160, 154, MC.g.hm), lerp(232, 69, MC.g.hm)], n)
      );
      G.addColorStop(
        1,
        mixe(rgbAus('#3a2a55'), [lerp(206, 255, MC.g.hm), lerp(230, 230, MC.g.hm), lerp(248, 173, MC.g.hm)], n)
      );
      c.fillStyle = G;
      c.fillRect(0, 0, MC.w, MC.h);
      const hi =
        MC.texturen.himmel && MC.texturen.himmel(c, { w: MC.w, h: MC.h, hz, n, tag: MC.g.day, cx: MC.g.cx * MC.T });
      if (n < 0.5 && !(hi && hi.lagen)) {
        c.fillStyle = '#fff';
        for (let i = 0; i < 46; i++) {
          c.globalAlpha = (1 - n * 2) * (0.4 + (0.6 * ((i * 7) % 5)) / 5);
          c.fillRect((i * 97) % MC.w, (i * 53) % Math.max(60, hz - 60), 3, 3);
        }
        c.globalAlpha = 1;
      }
      const q = Math.max(40, MC.T),
        a = MC.g.day * TAU,
        ox = MC.w / 2 - Math.cos(a) * MC.w * 0.42,
        oy = hz - 40 - Math.sin(a) * hz * 0.8;
      if (!hi || !hi.sonne(ox, oy, q)) {
        c.fillStyle = '#fffbe0';
        c.fillRect(ox - q * 0.6, oy - q * 0.6, q * 1.2, q * 1.2);
        c.fillStyle = '#ffe08a';
        c.fillRect(ox - q * 0.42, oy - q * 0.42, q * 0.84, q * 0.84);
      }
      const mx = MC.w / 2 + Math.cos(a) * MC.w * 0.42, my = hz - 40 + Math.sin(a) * hz * 0.8;
      if (!hi || !hi.mond(mx, my, q)) {
        c.fillStyle = '#e6e9ff';
        c.fillRect(mx - q * 0.4, my - q * 0.4, q * 0.8, q * 0.8);
        c.fillStyle = '#b9bfe0';
        c.fillRect(mx - q * 0.2, my - q * 0.1, q * 0.25, q * 0.25);
      }
      const F = BIOM[hb].fern.map(rgbAus);
      MC.g.fa = MC.g.fa ? MC.g.fa.map((f, i) => f.map((v, j) => lerp(v, F[i][j], 0.03))) : F;
      ferne(c, {
        w: MC.w,
        h: MC.h,
        hz,
        cx: MC.g.cx * MC.T,
        dpr: ST.dpr,
        zeit: calm ? 0 : MC.t,
        munter: MC.g.demo && !calm ? 1 : 0,
        wolken: hi && hi.lagen ? 0 : 0.75 * n + 0.12,
        farben: MC.g.fa.map((f, i) => [
          mixe(rgbAus(DUNKEL[i]), f, n),
          mixe(
            rgbAus(DUNKEL[i]),
            f.map(v => v + 24),
            n * 0.9 + 0.1
          ),
        ]),
      });
    }
    /* Blöcke. Hinter allem, was nicht dicht ist, liegt unter der Oberfläche eine dunkle Wand. */
    const glow = [],
      nass = [],
      kaefig = [],
      e = MC.T / 16;
    for (let x = X0; x < X0 + cols; x++) {
      const st = stueck(cxVon(x)), X = sx(x);
      if (!st) {
        c.fillStyle = '#0a0514';
        c.fillRect(X, 0, MC.T, MC.h);
        continue;
      }
      const ob = oben(x);
      for (let y = Math.max(0, Y0); y < Math.min(WY, Y0 + rows); y++) {
        const b = at(x, y),
          k = b && B[b],
          d = y - ob,
          Y = sy(y),
          off = !b || k.soft || k.klar || k.halb || k.tor || k.stamm;
        if (off && d >= 1 && !ende)
          c.drawImage(MC.texturen.wand(y > GLUT + 3 ? ID.netherrack : d < 4 ? 2 : y < TIEF ? 3 : 4), X, Y, MC.T, MC.T);
        if (!b) continue;
        if (k.fl) {
          nass.push([X, Y, b, fluessig(x, y - 1), k.pg && k.pg < 8 ? k.pg : 0]);
          if (k.l && !fluessig(x, y - 1)) glow.push([X + MC.T / 2, Y + MC.T * 0.4, x, '#ff7a2a', 1.1]);
          continue;
        }
        if (k.nass) nass.push([X, Y, ID.wasser, 1, 0]);
        if (b === ID.spawner) kaefig.push([x, y, X, Y]);
        c.drawImage(MC.texturen.tex(b), X, Y, MC.T, MC.T);
        if (k.l > 8)
          glow.push([
            X + MC.T / 2, Y + MC.T * (k.boden ? 0.3 : 0.5), x, k.c === '#ffd25a' ? '#ffb84d' : k.c, k.l > 12 ? 1 : 0.7,
          ]);
        if ((!k.soft && !k.tor && !k.klar) || k.halb) {
          if (!solid(x, y - 1)) {
            c.fillStyle = '#ffffff38';
            c.fillRect(X, Y, MC.T, e);
          }
          if (!solid(x, y + 1)) {
            c.fillStyle = '#0000004d';
            c.fillRect(X, Y + MC.T - e * 1.5, MC.T, e * 1.5);
          }
          if (!solid(x + 1, y)) {
            c.fillStyle = '#00000038';
            c.fillRect(X + MC.T - e, Y, e, MC.T);
          }
          if (!solid(x - 1, y)) {
            c.fillStyle = '#ffffff1f';
            c.fillRect(X, Y, e, MC.T);
          }
        }
      }
    }
    glow.forEach(([X, Y, x, f, z0]) => {
      const z = (calm ? 1 : 1 + Math.sin(MC.t * 8 + x) * 0.05) * z0;
      c.fillStyle = f;
      [[1.5, 0.07], [1, 0.1], [0.58, 0.16]].forEach(([r, a]) => {
        c.globalAlpha = a;
        const q = Math.round((r * MC.T * z) / 6) * 6;
        c.fillRect(X - q, Y - q, q * 2, q * 2);
      });
      c.globalAlpha = 1;
    });
    /* Im Spawner dreht sich, was herauskommt. Kristalle heilen den Drachen über einen Lichtstrahl. */
    for (const [x, y, X, Y] of kaefig) {
      const typ = kaefigArt(x, y);
      tier(
        c,
        { typ, id: x, f: Math.sin(MC.t * 3 + x) > 0 ? 1 : -1, gr: true, walk: MC.t * 2, hit: 0, vx: 0, vy: 0, zu: 0 },
        X + MC.T / 2,
        Y + MC.T * 0.9,
        (MC.T * 0.72) / Math.max(1, MOB[typ].h),
        MC.t
      );
    }
    const dr = MC.g.crit.find(q => q.typ === 'drache');
    if (dr)
      for (const q of MC.g.crit)
        if (q.typ === 'kristallE' && dist(q, dr) < 48) {
          c.strokeStyle = '#e878d8a0';
          c.lineWidth = MC.T * 0.14;
          c.beginPath();
          c.moveTo(sx(q.x), sy(q.y - 0.7));
          c.lineTo(sx(dr.x), sy(dr.y - 1.2));
          c.stroke();
        }
    for (const b of MC.g.tnt) {
      const X = sx(b.x), Y = sy(b.y);
      c.drawImage(MC.texturen.tex(ID.tnt), X, Y, MC.T, MC.T);
      if (Math.sin(b.t * 22) > 0) {
        c.fillStyle = '#ffffffb0';
        c.fillRect(X, Y, MC.T, MC.T);
      }
    }
    if (MC.g.br) {
      const X = sx(MC.g.br.x), Y = sy(MC.g.br.y);
      c.fillStyle = '#150a05b0';
      RISS.slice(0, Math.ceil(MC.g.br.v * 14)).forEach(([a, b, l, m]) =>
        c.fillRect(X + a * e, Y + b * e, l * e, m * e)
      );
    }
    for (const q of MC.g.crit)
      if (!q.weg && Math.abs(q.x - MC.g.cx) < cols / 2 + (q.typ === 'drache' ? 9 : 3))
        tier(c, q, sx(q.x), sy(q.y), MC.T, MC.t);
    if (MC.g.on)
      for (const q of MC.g.leute.values())
        if (Math.abs(q.x - MC.g.cx) < cols)
          doll(
            c,
            q.skin || MC.online.tracht(q.c),
            sx(q.x),
            sy(q.y),
            (MC.T * 1.8) / 32,
            q.walk,
            q.f,
            q.arm > 0 ? 1.1 + Math.sin(q.arm * 30) * 0.5 : 0,
            undefined,
            undefined,
            q.k
          );
    if (ST.mode !== 'menu' && !(p.inv > 0 && Math.sin(MC.t * 36) > 0.2))
      doll(
        c,
        MC.skin,
        sx(p.x),
        sy(p.y),
        (MC.T * 1.8) / 32,
        p.walk,
        p.f,
        p.arm > 0 ? 1.1 + Math.sin(p.arm * 30) * 0.5 : 0,
        undefined,
        undefined,
        p.k
      );
    /* Quellen sind fast voll, mit jedem Block Entfernung steht die Flüssigkeit niedriger */
    nass.forEach(([X, Y, b, o, pg]) => {
      const z = o ? 0 : e * (2 + pg * 1.7),
        q = o ? 0 : Math.round(2 + pg * 1.7),
        lava = B[b].fq === ID.lava || b === ID.lava;
      const bild = MC.texturen.tex(b), f = bild.width / 16;
      c.drawImage(bild, 0, q * f, 16 * f, (16 - q) * f, X, Y + z, MC.T, MC.T - z);
      if (!o) {
        c.fillStyle = lava ? '#ffe27a' : '#bfe0ffb0';
        c.fillRect(X, Y + z, MC.T, e);
      }
    });
    MC.g.fx.forEach(f => {
      c.fillStyle = f.c;
      c.fillRect(sx(f.x), sy(f.y), (f.s * MC.T) / 32, (f.s * MC.T) / 32);
    });
    /* Licht: ein Pixel je Block, weich hochskaliert */
    if (!MC.lc || MC.lc.width !== cols + 2 || MC.lc.height !== rows + 2) MC.lc = leinwand(cols + 2, rows + 2);
    const heller = 1 - wahl('hell') * 0.006, x = MC.lc.getContext('2d'), I = x.createImageData(cols + 2, rows + 2);
    for (let j = 0; j < rows + 2; j++)
      for (let i = 0; i < cols + 2; i++) {
        const X = X0 - 1 + i, Y = Y0 - 1 + j, k = (j * (cols + 2) + i) * 4;
        let l = Y >= WY ? 0 : lum(X, Y);
        if (ST.mode !== 'menu')
          l = Math.max(l, clamp(0.62 - Math.hypot(X + 0.5 - p.x, Y + 0.5 - p.y + 1) * 0.12, 0, 1));
        if (Y > GLUT) l = Math.max(l, 0.2);
        I.data[k] = ende ? 18 : Y > GLUT ? 26 : 10;
        I.data[k + 1] = 5;
        I.data[k + 2] = ende ? 34 : Y > GLUT ? 8 : 20;
        I.data[k + 3] = (Y < 0 && !ende ? (1 - s) * 120 : Math.round((1 - Math.pow(l, 0.58)) * 238)) * heller;
      }
    x.putImageData(I, 0, 0);
    c.imageSmoothingEnabled = true;
    c.drawImage(MC.lc, sx(X0 - 1), sy(Y0 - 1), (cols + 2) * MC.T, (rows + 2) * MC.T);
    c.imageSmoothingEnabled = false;
    if (ST.mode === 'play' && MC.ptr) {
      const k = cell();
      if (k && inReach(k) && k.y >= 0 && k.y < WY) {
        c.strokeStyle = '#1a0f08';
        c.lineWidth = 5;
        c.strokeRect(sx(k.x) + 1, sy(k.y) + 1, MC.T - 2, MC.T - 2);
        c.strokeStyle = '#fff';
        c.lineWidth = 2;
        c.strokeRect(sx(k.x) + 1, sy(k.y) + 1, MC.T - 2, MC.T - 2);
      }
    }
    c.textAlign = 'center';
    c.font = '22px "Jersey 10",monospace';
    if (MC.g.on)
      for (const q of MC.g.leute.values()) {
        const X = sx(q.x), Y = sy(q.y - 2.02), b = c.measureText(q.n).width + 12;
        c.fillStyle = '#140a12a6';
        c.fillRect(X - b / 2, Y - 18, b, 22);
        c.fillStyle = Netz.FARBE[q.c];
        c.fillText(q.n, X, Y - 1);
      }
    c.font = '24px "Jersey 10",monospace';
    MC.g.tx.forEach(x => {
      c.globalAlpha = clamp(x.l * 1.6, 0, 1);
      c.fillStyle = '#1a0f08';
      c.fillText(x.s, sx(x.x) + 2, sy(x.y) + 2);
      c.fillStyle = '#fff';
      c.fillText(x.s, sx(x.x), sy(x.y));
    });
    c.globalAlpha = 1;
    const W = ST.mode !== 'menu' && MC.g.crit.find(e => MOB[e.typ].boss);
    if (W) {
      const M = MOB[W.typ],
        [F1, F2, F3] = W.typ === 'drache' ? ['#2a0d34', '#d06aff', '#f4d8ff'] : ['#0d2a33', '#22c0c8', '#d9fffa'],
        b = Math.min(420, MC.w * 0.7),
        X = (MC.w - b) / 2,
        Y = MC.w < 780 ? 150 : 70;
      c.fillStyle = '#1a0f08';
      c.fillRect(X - 4, Y - 4, b + 8, 22);
      c.fillStyle = F1;
      c.fillRect(X, Y, b, 14);
      c.fillStyle = F2;
      c.fillRect(X, Y, b * clamp(W.hp / M.hp, 0, 1), 14);
      c.fillStyle = '#1a0f08';
      c.fillText(M.n, MC.w / 2 + 2, Y + 40);
      c.fillStyle = F3;
      c.fillText(M.n, MC.w / 2, Y + 38);
    }
    if (MC.g.on && ST.mode === 'play' && !stueck(cxVon(p.x))) {
      c.fillStyle = '#fff';
      c.fillText('Die Welt wird geladen …', MC.w / 2, MC.h / 2);
    }
  }
  return { FOVMIN, fovMax, fov, resize, mix, draw };
})();
