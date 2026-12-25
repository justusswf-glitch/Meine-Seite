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
  /* ---------- Ein Bild, von hinten nach vorn ----------
     v ist der sichtbare Ausschnitt. X0, Y0: Block oben links, cols, rows: Blöcke quer und hoch, sx, sy: vom Block zum
     Bildpunkt, e: ein Punkt der Textur, s: Tageslicht, n: dasselbe von 0 bis 1, ende: im Ende */
  function ausschnitt() {
    const { g, w, h, T } = MC,
      { p } = g,
      X0 = Math.floor(g.cx - w / 2 / T),
      Y0 = Math.floor(g.cy - h / 2 / T),
      cols = Math.ceil(w / T) + 2,
      rows = Math.ceil(h / T) + 2,
      /* Alles liegt auf demselben Raster aus Bildpunkten, die Kamera auch. Einzeln gerundet zitterten Figuren und Tiere
         gegen die Blöcke. Die Kamera richtet sich nach der eigenen Figur, damit auch die ruhig bleibt */
      px = v => Math.round(v * ST.dpr) / ST.dpr,
      OX = px(p.x * T) - px((p.x - g.cx) * T + w / 2),
      OY = px(p.y * T) - px((p.y - g.cy) * T + h / 2),
      sx = x => px(x * T) - OX,
      sy = y => px(y * T) - OY,
      L = g.li;
    if (g.relight || !L || X0 - 2 < L.x0 || Y0 - 2 < L.y0 || X0 + cols + 2 > L.x0 + L.w || Y0 + rows + 2 > L.y0 + L.h) {
      g.relight = false;
      g.li = licht(X0 - 17, Y0 - 17, cols + 34, rows + 34);
    }
    const s = sun();
    return { X0, Y0, cols, rows, px, sx, sy, e: T / 16, s, n: (s - 0.16) / 0.84, ende: g.cx > ENDM };
  }
  /* Der leere Himmel im Ende */
  function leere(c) {
    const { g, w, h, T } = MC;
    c.fillStyle = '#0d0816';
    c.fillRect(0, 0, w, h);
    const o = Math.floor(g.cx * T * 0.1), u = Math.floor(g.cy * T * 0.1);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 3 ? '#1c1230' : '#2a1c44';
      const q = 8 + (i % 5) * 7;
      c.fillRect(
        ((((i * 173 - o) % (w + 60)) + w + 60) % (w + 60)) - 30,
        ((((i * 97 - u) % (h + 60)) + h + 60) % (h + 60)) - 30,
        q,
        q / 2
      );
    }
  }
  /* Himmel, eckige Sonne, Wolken, Stufenhügel in den Farben der Landschaft. Der Horizont geht nur ein wenig mit der
     Kamera auf und ab, sonst hüpft die Ferne mit jeder Stufe im Boden */
  function himmel(c, { px, n }) {
    const { g, w, h, T, t } = MC;
    const hz = px(clamp(h / 2 + (3.4 + (BODEN - 2.4 - g.cy) * 0.3) * T, h * 0.25, h)),
      G = c.createLinearGradient(0, 0, 0, Math.max(60, hz)),
      hb = biom(Math.floor(g.cx)),
      herbst = hb === 0 ? 1 : 0;
    g.hm = g.hm === undefined ? herbst : lerp(g.hm, herbst, 0.03);
    G.addColorStop(0, mixe(rgbAus('#141433'), [lerp(98, 243, g.hm), lerp(160, 154, g.hm), lerp(232, 69, g.hm)], n));
    G.addColorStop(1, mixe(rgbAus('#3a2a55'), [lerp(206, 255, g.hm), lerp(230, 230, g.hm), lerp(248, 173, g.hm)], n));
    c.fillStyle = G;
    c.fillRect(0, 0, w, h);
    const hi = MC.texturen.himmel && MC.texturen.himmel(c, { w, h, hz, n, tag: g.day, cx: g.cx * T });
    if (n < 0.5 && !(hi && hi.lagen)) {
      c.fillStyle = '#fff';
      for (let i = 0; i < 46; i++) {
        c.globalAlpha = (1 - n * 2) * (0.4 + (0.6 * ((i * 7) % 5)) / 5);
        c.fillRect((i * 97) % w, (i * 53) % Math.max(60, hz - 60), 3, 3);
      }
      c.globalAlpha = 1;
    }
    const q = Math.max(40, T),
      a = g.day * TAU,
      ox = w / 2 - Math.cos(a) * w * 0.42,
      oy = hz - 40 - Math.sin(a) * hz * 0.8;
    if (!hi || !hi.sonne(ox, oy, q)) {
      c.fillStyle = '#fffbe0';
      c.fillRect(ox - q * 0.6, oy - q * 0.6, q * 1.2, q * 1.2);
      c.fillStyle = '#ffe08a';
      c.fillRect(ox - q * 0.42, oy - q * 0.42, q * 0.84, q * 0.84);
    }
    const mx = w / 2 + Math.cos(a) * w * 0.42, my = hz - 40 + Math.sin(a) * hz * 0.8;
    if (!hi || !hi.mond(mx, my, q)) {
      c.fillStyle = '#e6e9ff';
      c.fillRect(mx - q * 0.4, my - q * 0.4, q * 0.8, q * 0.8);
      c.fillStyle = '#b9bfe0';
      c.fillRect(mx - q * 0.2, my - q * 0.1, q * 0.25, q * 0.25);
    }
    const F = BIOM[hb].fern.map(rgbAus);
    g.fa = g.fa ? g.fa.map((f, i) => f.map((v, j) => lerp(v, F[i][j], 0.03))) : F;
    ferne(c, {
      w,
      h,
      hz,
      cx: g.cx * T,
      dpr: ST.dpr,
      zeit: calm ? 0 : t,
      munter: g.demo && !calm ? 1 : 0,
      wolken: hi && hi.lagen ? 0 : 0.75 * n + 0.12,
      farben: g.fa.map((f, i) => [
        mixe(rgbAus(DUNKEL[i]), f, n),
        mixe(
          rgbAus(DUNKEL[i]),
          f.map(v => v + 24),
          n * 0.9 + 0.1
        ),
      ]),
    });
  }
  /* Hinter allem, was nicht dicht ist, liegt unter der Oberfläche eine dunkle Wand. Sagt, was leuchtet, was nass ist
     und wo Spawner stehen, das kommt später darüber */
  function bloecke(c, { X0, Y0, cols, rows, sx, sy, e, ende }) {
    const { h, T } = MC, glow = [], nass = [], kaefig = [];
    for (let x = X0; x < X0 + cols; x++) {
      const st = stueck(cxVon(x)), X = sx(x);
      if (!st) {
        c.fillStyle = '#0a0514';
        c.fillRect(X, 0, T, h);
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
          c.drawImage(MC.texturen.wand(y > GLUT + 3 ? ID.netherrack : d < 4 ? 2 : y < TIEF ? 3 : 4), X, Y, T, T);
        if (!b) continue;
        if (k.fl) {
          nass.push([X, Y, b, fluessig(x, y - 1), k.pg && k.pg < 8 ? k.pg : 0]);
          if (k.l && !fluessig(x, y - 1)) glow.push([X + T / 2, Y + T * 0.4, x, '#ff7a2a', 1.1]);
          continue;
        }
        if (k.nass) nass.push([X, Y, ID.wasser, 1, 0]);
        if (b === ID.spawner) kaefig.push([x, y, X, Y]);
        c.drawImage(MC.texturen.tex(b), X, Y, T, T);
        if (k.l > 8)
          glow.push([
            X + T / 2, Y + T * (k.boden ? 0.3 : 0.5), x, k.c === '#ffd25a' ? '#ffb84d' : k.c, k.l > 12 ? 1 : 0.7,
          ]);
        if ((!k.soft && !k.tor && !k.klar) || k.halb) {
          if (!solid(x, y - 1)) {
            c.fillStyle = '#ffffff38';
            c.fillRect(X, Y, T, e);
          }
          if (!solid(x, y + 1)) {
            c.fillStyle = '#0000004d';
            c.fillRect(X, Y + T - e * 1.5, T, e * 1.5);
          }
          if (!solid(x + 1, y)) {
            c.fillStyle = '#00000038';
            c.fillRect(X + T - e, Y, e, T);
          }
          if (!solid(x - 1, y)) {
            c.fillStyle = '#ffffff1f';
            c.fillRect(X, Y, e, T);
          }
        }
      }
    }
    return { glow, nass, kaefig };
  }
  function leuchten(c, glow) {
    const { T, t } = MC;
    glow.forEach(([X, Y, x, f, z0]) => {
      const z = (calm ? 1 : 1 + Math.sin(t * 8 + x) * 0.05) * z0;
      c.fillStyle = f;
      [[1.5, 0.07], [1, 0.1], [0.58, 0.16]].forEach(([r, a]) => {
        c.globalAlpha = a;
        const q = Math.round((r * T * z) / 6) * 6;
        c.fillRect(X - q, Y - q, q * 2, q * 2);
      });
      c.globalAlpha = 1;
    });
  }
  /* Im Spawner dreht sich, was herauskommt */
  function spawner(c, kaefig) {
    const { T, t } = MC;
    for (const [x, y, X, Y] of kaefig) {
      const typ = kaefigArt(x, y);
      tier(
        c,
        { typ, id: x, f: Math.sin(t * 3 + x) > 0 ? 1 : -1, gr: true, walk: t * 2, hit: 0, vx: 0, vy: 0, zu: 0 },
        X + T / 2,
        Y + T * 0.9,
        (T * 0.72) / Math.max(1, MOB[typ].h),
        t
      );
    }
  }
  /* Kristalle heilen den Drachen über einen Lichtstrahl */
  function drachenstrahl(c, { sx, sy }) {
    const { g, T } = MC, dr = g.crit.find(q => q.typ === 'drache');
    if (!dr) return;
    for (const q of g.crit)
      if (q.typ === 'kristallE' && dist(q, dr) < 48) {
        c.strokeStyle = '#e878d8a0';
        c.lineWidth = T * 0.14;
        c.beginPath();
        c.moveTo(sx(q.x), sy(q.y - 0.7));
        c.lineTo(sx(dr.x), sy(dr.y - 1.2));
        c.stroke();
      }
  }
  /* Gezündetes TNT blinkt */
  function zuender(c, { sx, sy }) {
    const { g, T } = MC;
    for (const b of g.tnt) {
      const X = sx(b.x), Y = sy(b.y);
      c.drawImage(MC.texturen.tex(ID.tnt), X, Y, T, T);
      if (Math.sin(b.t * 22) > 0) {
        c.fillStyle = '#ffffffb0';
        c.fillRect(X, Y, T, T);
      }
    }
  }
  /* Risse in dem Block, der gerade abgebaut wird */
  function risse(c, { sx, sy, e }) {
    const { g } = MC;
    if (!g.br) return;
    const X = sx(g.br.x), Y = sy(g.br.y);
    c.fillStyle = '#150a05b0';
    RISS.slice(0, Math.ceil(g.br.v * 14)).forEach(([a, b, l, m]) => c.fillRect(X + a * e, Y + b * e, l * e, m * e));
  }
  /* Eine Spielfigur, die eigene oder die eines anderen */
  const figur = (c, q, skin, { sx, sy }) =>
    doll(
      c,
      skin,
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
  /* Tiere, Monster, Mitspieler und zuletzt man selbst. Kurz nach einem Treffer flackert die eigene Figur */
  function lebendes(c, v) {
    const { g, T, t } = MC, { p } = g;
    for (const q of g.crit)
      if (!q.weg && Math.abs(q.x - g.cx) < v.cols / 2 + (q.typ === 'drache' ? 9 : 3))
        tier(c, q, v.sx(q.x), v.sy(q.y), T, t);
    if (g.on)
      for (const q of g.leute.values())
        if (Math.abs(q.x - g.cx) < v.cols) figur(c, q, q.skin || MC.online.tracht(q.c), v);
    if (ST.mode !== 'menu' && !(p.inv > 0 && Math.sin(t * 36) > 0.2)) figur(c, p, MC.skin, v);
  }
  /* Quellen sind fast voll, mit jedem Block Entfernung steht die Flüssigkeit niedriger */
  function fluessiges(c, nass, e) {
    const { T } = MC;
    nass.forEach(([X, Y, b, o, pg]) => {
      const z = o ? 0 : e * (2 + pg * 1.7),
        q = o ? 0 : Math.round(2 + pg * 1.7),
        lava = B[b].fq === ID.lava || b === ID.lava;
      const bild = MC.texturen.tex(b), f = bild.width / 16;
      c.drawImage(bild, 0, q * f, 16 * f, (16 - q) * f, X, Y + z, T, T - z);
      if (!o) {
        c.fillStyle = lava ? '#ffe27a' : '#bfe0ffb0';
        c.fillRect(X, Y + z, T, e);
      }
    });
  }
  function funken(c, { sx, sy }) {
    const { g, T } = MC;
    g.fx.forEach(f => {
      c.fillStyle = f.c;
      c.fillRect(sx(f.x), sy(f.y), (f.s * T) / 32, (f.s * T) / 32);
    });
  }
  /* Licht: ein Pixel je Block, weich hochskaliert */
  function dunkelheit(c, { X0, Y0, cols, rows, sx, sy, s, ende }) {
    const { T } = MC, { p } = MC.g;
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
    c.drawImage(MC.lc, sx(X0 - 1), sy(Y0 - 1), (cols + 2) * T, (rows + 2) * T);
    c.imageSmoothingEnabled = false;
  }
  /* Der Block, auf den man zeigt */
  function rahmen(c, { sx, sy }) {
    const { T } = MC;
    if (ST.mode === 'play' && MC.ptr) {
      const k = cell();
      if (k && inReach(k) && k.y >= 0 && k.y < WY) {
        c.strokeStyle = '#1a0f08';
        c.lineWidth = 5;
        c.strokeRect(sx(k.x) + 1, sy(k.y) + 1, T - 2, T - 2);
        c.strokeStyle = '#fff';
        c.lineWidth = 2;
        c.strokeRect(sx(k.x) + 1, sy(k.y) + 1, T - 2, T - 2);
      }
    }
  }
  function namen(c, { sx, sy }) {
    const { g } = MC;
    c.font = '22px "Jersey 10",monospace';
    if (g.on)
      for (const q of g.leute.values()) {
        const X = sx(q.x), Y = sy(q.y - 2.02), b = c.measureText(q.n).width + 12;
        c.fillStyle = '#140a12a6';
        c.fillRect(X - b / 2, Y - 18, b, 22);
        c.fillStyle = Netz.FARBE[q.c];
        c.fillText(q.n, X, Y - 1);
      }
  }
  /* Was man gerade aufhebt oder verliert */
  function zahlen(c, { sx, sy }) {
    const { g } = MC;
    c.font = '24px "Jersey 10",monospace';
    g.tx.forEach(x => {
      c.globalAlpha = clamp(x.l * 1.6, 0, 1);
      c.fillStyle = '#1a0f08';
      c.fillText(x.s, sx(x.x) + 2, sy(x.y) + 2);
      c.fillStyle = '#fff';
      c.fillText(x.s, sx(x.x), sy(x.y));
    });
    c.globalAlpha = 1;
  }
  function bossleiste(c) {
    const { g, w } = MC;
    const W = ST.mode !== 'menu' && g.crit.find(e => MOB[e.typ].boss);
    if (!W) return;
    const M = MOB[W.typ],
      [F1, F2, F3] = W.typ === 'drache' ? ['#2a0d34', '#d06aff', '#f4d8ff'] : ['#0d2a33', '#22c0c8', '#d9fffa'],
      b = Math.min(420, w * 0.7),
      X = (w - b) / 2,
      Y = w < 780 ? 150 : 70;
    c.fillStyle = '#1a0f08';
    c.fillRect(X - 4, Y - 4, b + 8, 22);
    c.fillStyle = F1;
    c.fillRect(X, Y, b, 14);
    c.fillStyle = F2;
    c.fillRect(X, Y, b * clamp(W.hp / M.hp, 0, 1), 14);
    c.fillStyle = '#1a0f08';
    c.fillText(M.n, w / 2 + 2, Y + 40);
    c.fillStyle = F3;
    c.fillText(M.n, w / 2, Y + 38);
  }
  function draw(c) {
    const { g } = MC;
    if (!g) return;
    c.imageSmoothingEnabled = false;
    const v = ausschnitt(), fremd = MC.texturen.himmel;
    if (!v.ende) himmel(c, v);
    else if (!(fremd && fremd.ende && fremd.ende(c, MC.w, MC.h, g.cx * MC.T, g.cy * MC.T))) leere(c);
    const { glow, nass, kaefig } = bloecke(c, v);
    leuchten(c, glow);
    spawner(c, kaefig);
    drachenstrahl(c, v);
    zuender(c, v);
    risse(c, v);
    lebendes(c, v);
    fluessiges(c, nass, v.e);
    funken(c, v);
    dunkelheit(c, v);
    rahmen(c, v);
    c.textAlign = 'center';
    namen(c, v);
    zahlen(c, v);
    bossleiste(c);
    if (g.on && ST.mode === 'play' && !stueck(cxVon(g.p.x))) {
      c.fillStyle = '#fff';
      c.fillText('Die Welt wird geladen …', MC.w / 2, MC.h / 2);
    }
  }
  return { FOVMIN, fovMax, fov, resize, mix, draw };
})();
