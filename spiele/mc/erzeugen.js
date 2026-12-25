'use strict';
/* „Meine Kraft“: ein Stück Landschaft, 32 Spalten breit: Gestein, Erze, Höhlen, Pflanzen, dann Bäume und Bauwerke.
   Läuft auch auf dem Server. */
MC.erzeugen = (() => {
  const { CW, WY, SEE, TIEF, GLUT, WEIT, ENDM } = MC.werte;
  const { B, ID } = MC.bloecke;
  const { BIOM, HOELLE } = MC.landschaften;
  const { misch, n1, n2, los, frueher, zweite, form, hoehe, altHier, biomBei, unten, hoelle } = MC.oberflaeche;
  const { SW, UW, bauwerk, bauen } = MC.bauwerke;
  const { untergrund, FEST, feste, festeBauen } = MC.untergrund;
  const { erzeugeEnde } = MC.ende;
  const { baum, riesenpilz, zapfen } = MC.baeume;

  const GESTEIN = [ID.granit, ID.diorit, ID.andesit, ID.tuff, ID.marmor, ID.kalkstein, ID.kies, ID.erde],
    BAND = [
      ID.terrakotta, ID.terra + 6, ID.terrakotta, ID.terra + 7, ID.terra + 4, ID.terra, ID.terrakotta, ID.terra + 5,
      ID.terra + 1,
    ];
  /* Adern: Block in Stein, in Schiefer, Gewicht, von, bis */
  const ADER = [
    [ID.kohleerz, ID.kohleerzT, 9, 62, 150], [ID.eisenerz, ID.eisenerzT, 7, 68, 170],
    [ID.kupfererz, ID.kupfererzT, 5, 64, 125], [ID.golderz, ID.golderzT, 2.4, 108, 194],
    [ID.redstoneerz, ID.redstoneerzT, 3, 125, 194], [ID.lapiserz, ID.lapiserzT, 2, 90, 165],
    [ID.smaragderz, ID.smaragderzT, 0.7, 30, 190], [ID.diamanterz, ID.diamanterzT, 1.6, 142, 195],
    [0, ID.kristall, 3.4, TIEF, 194], [ID.ton, ID.ton, 1.2, 62, 96],
  ];
  /* Dritte Fassung: dazu die Tiefe, in der es am häufigsten ist: von, am meisten, bis */
  const ADER3 = [
    [ID.kohleerz, ID.kohleerzT, 14, 12, 66, 140], [ID.eisenerz, ID.eisenerzT, 11, 62, 112, 190],
    [ID.eisenerz, ID.eisenerzT, 9, 8, 28, 62], [ID.kupfererz, ID.kupfererzT, 9, 62, 88, 128],
    [ID.golderz, ID.golderzT, 5, 108, 164, 194], [ID.redstoneerz, ID.redstoneerzT, 6, 125, 193, 196],
    [ID.lapiserz, ID.lapiserzT, 4, 90, 136, 192], [ID.smaragderz, ID.smaragderzT, 1.6, 8, 24, 120],
    [ID.diamanterz, ID.diamanterzT, 3.6, 140, 194, 196], [0, ID.kristall, 6, TIEF, 150, 195],
    [ID.ton, ID.ton, 2.4, 60, 74, 96],
  ];
  /* Höhleneingänge der dritten Fassung: etwa alle 150 bis 200 Blöcke ein Gang, der schräg hinunterführt: [x, Höhe,
     Richtung] */
  const EIN = 125,
    EINTIEF = 52;
  function eingang(j) {
    const s = MC.g.s,
      x = j * EIN + 10 + Math.floor(misch(s + 130, j) * 105),
      h = hoehe(x),
      r = misch(s + 131, j) < 0.5 ? -1 : 1;
    if (misch(s + 132, j) > 0.88 || Math.abs(x) < 70 || Math.abs(x) > WEIT || h > SEE - 4) return null;
    if (zweite(x - 60) || zweite(x + 60)) return null;
    for (let i = Math.floor(x / SW) - 1; i <= Math.floor(x / SW) + 1; i++) {
      const w = bauwerk(i);
      if (w && x + 12 > w[1] && x - 12 < w[1] + w[2]) return null;
    }
    return [x, h, r];
  }
  const amEingang = x => {
    const j = Math.floor(x / EIN);
    for (let i = j - 1; i <= j + 1; i++) {
      const e = eingang(i);
      if (e && Math.abs(x - e[0]) < 9) return true;
    }
    return false;
  };
  /* Hohlraum an einer Stelle der dritten Fassung: -1 Fels, 0 Luft, sonst Wasser oder Lava. Geflutete Gegenden haben
     ringsum einen Rand aus Fels, der dicker ist als ein Block, darum hängt nirgends Wasser in der Luft */
  const NASS = 108,
    LAVA = 187;
  // die großen Hallen ändern sich langsam: Es reicht jeder vierte Block, dazwischen eine gerade Linie
  let hx = NaN,
    hj = 0,
    ha = 0,
    hb_ = 0;
  function hohl(x, y) {
    const s = MC.g.s, j = Math.floor(y / 4);
    if (x !== hx || j !== hj) {
      ha = x === hx && j === hj + 1 ? hb_ : n2(s + 11, x / 54, j / 6);
      hb_ = n2(s + 11, x / 54, (j + 1) / 6);
      hx = x;
      hj = j;
    }
    let auf = ha + (hb_ - ha) * (y / 4 - j) > 0.7 - y * 0.0013;
    if (!auf) {
      const a = n2(s + 10, x / 34, y / 15); // lange Gänge
      auf = a * a < 0.0026 + y * 0.00003 && n2(s + 12, x / 90, y / 60) > -0.25;
      if (a > 0.45 || a < -0.45) return -1; // spart Zeit: weitab von langen Gängen auch keine dünnen
    }
    if (!auf) {
      const a = n2(s + 133, x / 15, y / 11); // dünne, verwinkelte
      auf = a * a < 0.0035 && n2(s + 12, x / 90, y / 60) < 0.05;
    }
    if (!auf) return -1;
    if (y <= NASS) return 0;
    const w = n2(s + 134, x / 110, y / 48);
    if (w > 0.36) return y > 180 || w < 0.48 ? -1 : ID.wasser;
    return y >= LAVA ? ID.lava : 0;
  }
  const offen = x => n1(MC.g.s + 14, x / 23) > 0.58; // hier dürfen Höhlen bis an die Oberfläche
  /* ---------- Ein Stück, Schritt für Schritt ----------
     Jeder Schritt bekommt dasselbe Stück: s Saat, x0 linke Spalte, m Blöcke Zeile für Zeile, top Höhe und bi Landschaft
     je Spalte. put(x, y, n, frei) setzt, mit frei nur in Luft und Pflanzen, hol(x, y) liest */
  /* Der Boden, Spalte für Spalte von oben nach unten, mit Wasser und Höhlen */
  function grund({ s, x0, m, top, bi }) {
    for (let i = 0; i < CW; i++) {
      const x = x0 + i,
        h = (top[i] = hoehe(x)),
        q = (bi[i] = biomBei(x, h)),
        Q = BIOM[q],
        alt = altHier(x),
        dick = 4 + Math.floor(misch(s + 7, x >> 2) * 2),
        tg = TIEF + Math.floor(n1(s + 8, x / 15) * 4),
        gl = GLUT + Math.floor(n1(s + 16, x / 12) * 3),
        spalt = !zweite(x) ? false : offen(x) && h < SEE - 1 && !alt && Math.abs(x) > 24,
        O = Q.berg ? (h < 34 ? ID.schnee : h < 38 ? ID.kies : Q.o) : Q.o,
        neu = !frueher(x),
        hb = neu ? hoelle(x) : HOELLE,
        jung = !zweite(x);
      let decke = 0, // bis hierhin bleibt es dicht, sonst liefe Wasser hinein
        seite = 0; // so tief ist es nebenan: Bis dahin gibt es in rauem Gelände Überhänge und Bögen
      if (jung) {
        const l = hoehe(x - 1), r = hoehe(x + 1);
        decke = h + 6;
        for (const n of [l, h, r]) if (n > SEE - 2) decke = Math.max(decke, n + 8);
        if (form(x) & 512 || Math.abs(hoehe(x - 6) - hoehe(x + 6)) > 4)
          for (let q = 1; q < 11; q++) seite = Math.max(seite, hoehe(x - q), hoehe(x + q));
        seite = Math.min(seite, SEE) - 2;
      }
      if (h > SEE) for (let y = SEE; y < h; y++) m[y * CW + i] = y === SEE && Q.kalt ? ID.eis : ID.wasser;
      for (let y = h; y < WY; y++) {
        const d = y - h, k = y * CW + i;
        if (y >= WY - 2) {
          m[k] = 12;
          continue;
        }
        /* Höhlen: schmale Gänge, große Hallen, in der Unterwelt weite Räume */
        if (jung && y < gl - 3) {
          if (d > 2 && y < seite && n2(s + 135, x / 11, y / 6) > 0.02) continue;
          if (y > decke) {
            const n = hohl(x, y);
            if (n >= 0) {
              m[k] = n;
              continue;
            }
          }
        } else if (d > (h >= SEE - 1 ? 9 : spalt ? -1 : 6) && y < WY - 3) {
          if (y > gl + 3) {
            if (n2(s + 13, x / 34, y / 15) > -0.12 + (y > 248 ? 0.4 : 0)) {
              m[k] = y >= 238 ? ID.lava : 0;
              continue;
            }
          } else if (y < gl - 3) {
            const a = n2(s + 10, x / 19, y / 11);
            if (
              (a * a < 0.0045 + y * 0.00005 && n2(s + 12, x / 60, y / 50) > -0.3) ||
              n2(s + 11, x / 47, y / 21) > 0.62 - y * 0.0009
            ) {
              m[k] = 0;
              continue;
            }
          }
        }
        let n;
        if (d === 0) n = jung && h > SEE && !Q.see ? (Q.kalt ? ID.kies : ID.sand) : O;
        else if (d < dick) n = Q.u;
        else if (Q.tiefU && d < dick + 8) n = ID[Q.tiefU];
        else if (Q.bunt && d < 34) n = BAND[Math.floor(y / 2) % BAND.length];
        else if (y >= gl) n = y < gl + 3 ? ID.schwarzstein : ID.netherrack;
        else n = y < tg ? 3 : 4;
        if (n === 3 || n === 4) {
          const v = n2(s + 20, x / 13, y / 8);
          if (v > 0.56 || v < -0.62)
            n = y > TIEF + 20 && v > 0 ? ID.basalt : los(GESTEIN, misch(s + 21, x >> 5, y >> 4));
        } else if (n === ID.netherrack) {
          const v = n2(s + 22, x / 11, y / 7);
          if (y > 239 && v > 0.3) n = ID.obsidian;
          else if (v > 0.6)
            n = los([ID.basalt, ID.seelensand, ID.magma, ID.schwarzstein], misch(s + 23, x >> 4, y >> 4));
          else if (v < -0.72) n = ID.endstein;
          if (neu && n === ID.netherrack && (hb === 21 || hb === 24)) {
            const a = n2(s + 71, x / 9, y / 5);
            if (hb === 21 && a > -0.35) n = a > 0.25 ? ID.seelenerde : ID.seelensand;
            if (hb === 24 && a > -0.45) n = a > 0.5 ? ID.magma : a > 0.1 ? ID.schwarzstein : ID.basalt;
          }
        }
        m[k] = n;
      }
    }
  }
  /* Schräge Gänge hinunter in die Höhlen */
  function eingaenge({ s, x0, m, top }) {
    for (let j = Math.floor((x0 - 60) / EIN) - 1; j <= Math.floor((x0 + CW + 60) / EIN); j++) {
      const e = eingang(j);
      if (!e) continue;
      for (let q = -2; q <= EINTIEF; q++) {
        const x = e[0] + q * e[2];
        if (x < x0 || x >= x0 + CW) continue;
        const h = top[x - x0],
          l = Math.max(h, hoehe(x - 1), hoehe(x + 1)),
          y0 = e[1] + 1 + q * 0.72 + n1(s + 136, x / 9) * 1.6,
          r = 2.6 + n1(s + 137, x / 7) * 0.8;
        for (let y = Math.max(h, Math.ceil(q < 6 ? h : y0 - r)); y <= y0 + r && y < NASS; y++)
          if (l <= SEE - 2 || y > l + 8) m[y * CW + x - x0] = 0;
      }
    }
  }
  /* Adern auf einem Raster von 8 mal 8, auch die der Nachbarn ragen herein */
  function adern({ s, x0, m, hol }) {
    for (let a = (x0 >> 3) - 1; a <= (x0 + CW) >> 3; a++)
      for (let c = zweite(a * 8) ? 7 : 1; c < 31; c++) {
        const z = misch(s + 30, a, c), jung = !zweite(a * 8);
        let x = a * 8 + Math.floor(misch(s + 31, a, c) * 8),
          y = c * 8 + Math.floor(misch(s + 32, a, c) * 8),
          A = null,
          B2;
        if (y >= GLUT) {
          if (z > 0.2) continue;
          A = z < 0.1 ? ID.quarzerz : z < 0.15 ? ID.nethergold : z < 0.185 ? ID.leuchtstein : ID.schrott;
          B2 = [ID.netherrack, ID.basalt, ID.schwarzstein];
        } else {
          if (z > 0.42) continue;
          let G = 0;
          // Gewicht in dieser Tiefe. In der dritten Fassung nimmt es zur Mitte hin zu
          const wert = jung
            ? e =>
                y <= e[3] || y >= e[5]
                  ? 0
                  : (e[2] * (y < e[4] ? y - e[3] : e[5] - y)) / (y < e[4] ? e[4] - e[3] : e[5] - e[4])
            : e => (y >= e[3] && y <= e[4] ? e[2] : 0);
          const L = jung ? ADER3 : ADER;
          for (const e of L) G += wert(e);
          let r = misch(s + 33, a, c) * G;
          for (const e of L) {
            const w = wert(e);
            if (w && (r -= w) < 0) {
              A = e;
              break;
            }
          }
          if (!A) continue;
        }
        const n =
          A === ID.schrott
            ? 1
            : (Array.isArray(A) && A[1] === ID.diamanterzT) || (Array.isArray(A) && A[1] === ID.smaragderzT)
              ? 2
              : 3 + Math.floor(misch(s + 34, a, c) * 4);
        for (let j = 0; j < n; j++) {
          if (x >= x0 && x < x0 + CW && y < WY - 3) {
            const o = hol(x, y);
            if (B2 ? B2.includes(o) : o === 3 || o === 4 || o === ID.basalt || o === ID.tuff || o === ID.granit) {
              const v = B2 ? A : A[o === 4 || o === ID.basalt || y >= TIEF + 4 ? 1 : 0] || A[1];
              // Diamanten liegen seltener offen in der Höhlenwand, wie im Original
              const zeigt =
                jung &&
                v === ID.diamanterzT &&
                misch(s + 138, x, y) < 0.6 &&
                (!hol(x, y - 1) || !hol(x, y + 1) || (x > x0 && !hol(x - 1, y)) || (x < x0 + CW - 1 && !hol(x + 1, y)));
              if (!(v === ID.kristall && o !== 4) && !zeigt) m[y * CW + x - x0] = v;
            }
          }
          const w = Math.floor(misch(s + 35, x * 3 + j, y) * 4);
          if (w === 0) x++;
          else if (w === 1) x--;
          else if (w === 2) y++;
          else y--;
        }
      }
  }
  /* Was an Decken und Böden der Höhlen wächst und hängt */
  function schmuck({ s, x0, m, top, bi }) {
    for (let i = 0; i < CW; i++) {
      const x = x0 + i;
      for (let y = top[i] + 3; y < WY - 3; y++) {
        const k = y * CW + i;
        if (m[k]) continue;
        const z = misch(s + 36, x, y), u = m[k + CW], o = m[k - CW], ub = u && !B[u].soft, ob = o && !B[o].soft;
        if (!ub && !ob) continue;
        const neu = !frueher(x);
        if (y > GLUT + 3) {
          const [w, q0] = unten(x);
          if (Math.abs(q0) > 0.36) {
            if (ub && q0 < 0 && z < 0.05) m[k] = z < 0.012 ? ID.seelenfeuer : ID.wurzel;
            else if (ub && q0 > 0 && z < 0.12)
              for (let q = 0; q < 1 + z * 40 && !m[k - q * CW]; q++) m[k - q * CW] = ID.basalt_s;
            continue;
          }
          if (neu && ob && !ub && o === ID.netherrack && w > 0.3 && z < 0.14) {
            for (let q = 0; q < 1 + z * 30 && !m[k + q * CW] && y + q < WY - 4; q++) m[k + q * CW] = ID.trauerranken;
            continue;
          }
          if (neu && ub && u === ID.netherrack && w < -0.3 && z > 0.9) {
            m[k + CW] = ID.wirrn;
            for (let q = 0; q < 1 + (z - 0.9) * 40 && !m[k - q * CW]; q++) m[k - q * CW] = ID.zwirbel;
            continue;
          }
          if (ub && u === ID.netherrack && Math.abs(w) > 0.3) {
            m[k + CW] = w > 0 ? ID.karmin : ID.wirrn;
            if (z < 0.3) m[k] = w > 0 ? (z < 0.1 ? ID.pilzKarmin : ID.wurzel) : z < 0.1 ? ID.pilzWirr : ID.wirrwurzel;
          }
          continue;
        }
        const h = n2(s + 38, x / 60, y / 40);
        if (h > 0.38) {
          if (ub && (u === 3 || u === 4)) {
            m[k + CW] = ID.moos;
            if (z < 0.3) m[k] = z < 0.12 ? ID.farn : z < 0.2 ? ID.zierlauch : ID.hochgras;
          } else if (ob && z < 0.16) m[k] = ID.leuchtbeere;
          if (neu) {
            const a = misch(s + 72, x, y);
            if (ub && !m[k] && a < 0.16)
              m[k] = a < 0.03 ? ID.azaleeB : a < 0.07 ? ID.azalee : a < 0.11 ? ID.tropfblatt : ID.moosteppich;
            else if (ob && (o === 3 || o === 4)) {
              m[k - CW] = ID.moos;
              if (!m[k] && a < 0.1) m[k] = a < 0.03 ? ID.sporen : ID.wurzelnH;
            }
          }
        } else if (h < -0.42) {
          if (neu && ub && (u === 3 || u === 4)) m[k + CW] = ID.tropfstein;
          if (neu && ob && (o === 3 || o === 4)) m[k - CW] = ID.tropfstein;
          if (ub && z < 0.22) m[k] = ID.stalagmit;
        } else if (y > 150 && h > 0.12 && h < 0.24) {
          if (ub && (u === 3 || u === 4)) {
            m[k + CW] = neu && z < 0.03 ? ID.katalysator : ID.sculk;
            if (neu && z > 0.9) m[k] = z > 0.97 ? ID.kreischer : ID.sculksensor;
          }
        } else if (BIOM[bi[i]].kalt && y < 96) {
          if (ub && (u === 3 || u === 4) && z < 0.6) m[k + CW] = z < 0.3 ? ID.packeis : ID.blaueis;
          else if (ob && z < 0.2) m[k] = ID.eiszapfen;
        } else if (ub && z < 0.035) m[k] = z < 0.012 ? ID.pilzRot : ID.pilzBraun;
        else if (ob && z > 0.982) m[k] = ID.flechte;
      }
    }
  }
  /* Was unter der Erde gebaut ist */
  function tiefes({ x0, m, put }) {
    for (let j = 0; j < 4; j++)
      for (let i = Math.floor(x0 / UW) - 1; i <= Math.floor((x0 + CW) / UW); i++)
        if (Math.abs(i * UW) >= UW || j > 1) untergrund(i, j, put);
    for (let k = Math.floor((x0 - 1200) / FEST); k <= Math.floor((x0 + CW) / FEST); k++) {
      const f = feste(k);
      if (f && f[0] < x0 + CW && f[0] + 72 > x0) festeBauen(f, put);
    }
    // schneidet eine Festung geflutete Höhlen an, kommt dort Fels hin statt hängendem Wasser
    if (!zweite(x0) && !zweite(x0 + CW))
      for (let k = (NASS + 1) * CW; k < GLUT * CW; k++)
        if (m[k] === ID.wasser && (!m[k + CW] || (k % CW && !m[k - 1]) || (k % CW < CW - 1 && !m[k + 1]))) m[k] = 4;
  }
  /* Riesenpilze der Unterwelt */
  function riesenpilze({ s, x0, put, hol }) {
    for (let a = Math.floor((x0 - 5) / 9); a <= Math.floor((x0 + CW + 5) / 9); a++) {
      const x = a * 9 + Math.floor(misch(s + 45, a) * 6), [w, q0] = unten(x);
      if (Math.abs(w) <= 0.3 || Math.abs(q0) > 0.36 || x < x0 || x >= x0 + CW) continue;
      for (let y = GLUT + 12; y < 236; y++)
        if ((hol(x, y) === ID.karmin || hol(x, y) === ID.wirrn) && !hol(x, y - 1) && !hol(x, y - 6)) {
          baum(w > 0 ? 10 : 11, x, y, 0, put);
          break;
        }
    }
  }
  function pflanzen({ s, x0, m, top, bi }) {
    const { g } = MC;
    for (let i = 0; i < CW; i++) {
      const x = x0 + i, y = top[i], Q = BIOM[bi[i]], k = y * CW + i;
      if (altHier(x) || (m[k] !== Q.o && !(Q.berg && m[k])) || (!zweite(x) && y > SEE && !Q.see)) continue;
      if (!g.alt && x > -4 && x < 12) continue;
      if (misch(s + 46, x) >= Q.pd || !Q.pf.length) continue;
      const p = los(Q.pf, misch(s + 47, x)),
        hoch =
          p === ID.kaktus || p === ID.rohr || p === ID.tang
            ? 1 + Math.floor(misch(s + 48, x) * 3)
            : p === ID.bambusP
              ? 3 + Math.floor(misch(s + 48, x) * 6)
              : 1;
      for (let q = 1; q <= hoch; q++) {
        const o = m[k - q * CW];
        if (Q.see ? o === ID.wasser && y - q > SEE : !o) m[k - q * CW] = p;
      }
    }
  }
  /* Kleine Wasserstellen im Sumpf */
  function teiche({ s, x0, top, bi, put }) {
    const { g } = MC;
    if (!g.alt || x0 > g.alt.x + g.alt.top.length || x0 + CW < g.alt.x)
      for (let i = 0; i < CW; i++)
        if (
          (BIOM[bi[i]].o === ID.schlamm || BIOM[bi[i]].nass) &&
          top[i] === SEE - 2 &&
          (zweite(x0 + i) || (hoehe(x0 + i - 1) <= SEE - 2 && hoehe(x0 + i + 1) <= SEE - 2)) &&
          misch(s + 49, x0 + i) < 0.25
        ) {
          put(x0 + i, top[i], ID.wasser);
          if (misch(s + 44, x0 + i) < 0.3) put(x0 + i, top[i] - 1, ID.seerose);
        }
  }
  /* Bäume und Riesenpilze, auch die der Nachbarn ragen herein */
  function wald({ s, x0, put }) {
    const { g } = MC;
    for (let a = Math.floor((x0 - 7) / 5); a <= Math.floor((x0 + CW + 7) / 5); a++) {
      const x = a * 5 + Math.floor(misch(s + 55, a) * 4), h = hoehe(x), Q = BIOM[biomBei(x, h)], z = misch(s + 56, a);
      if (
        Q.see ||
        altHier(x) ||
        (!g.alt && x > -6 && x < 14) ||
        (zweite(x) && offen(x) && h < SEE - 1) ||
        (Q.berg && h < 40)
      )
        continue;
      if (!zweite(x) && (h > SEE || amEingang(x))) continue;
      const w = bauwerk(Math.floor(x / SW));
      if (w && x > w[1] - 5 && x < w[1] + w[2] + 5) continue;
      if (z < (Q.gpilz || 0)) riesenpilz(x, h, misch(s + 57, a), put);
      else if (Q.baum.length && z < Q.dicht) {
        const c = misch(s + 59, a);
        if (Q.zapfen && z > 0.06) zapfen(x, h, c, put);
        else {
          baum(los(Q.baum, misch(s + 58, a)), x, h, Q.gross ? c * 2 + 2 : c, put);
          if (Q.herz && c < 0.2) put(x, h - 3, ID.knarzherz);
        }
      }
    }
  }
  /* Was unter Laub hängt */
  function laub({ s, x0, m, top, bi }) {
    for (let i = 0; i < CW; i++) {
      const H = BIOM[bi[i]].haengt;
      if (H)
        for (let y = Math.max(2, top[i] - 14); y < top[i] - 3; y++) {
          const k = y * CW + i, o = m[k - CW];
          if (!m[k] && o && B[o].holz && misch(s + 73, x0 + i, y) < H[1])
            for (let q = 0; q < 1 + misch(s + 74, x0 + i, y) * 3 && y + q < top[i] - 2 && !m[k + q * CW]; q++)
              m[k + q * CW] = ID[H[0]];
        }
    }
  }
  function erzeuge(cx) {
    const { g } = MC;
    const s = g.s, x0 = cx * CW, m = new Uint16Array(CW * WY), top = new Int16Array(CW), bi = new Uint8Array(CW);
    const put = (x, y, n, frei) => {
        x -= x0;
        if (x < 0 || x >= CW || y < 1 || y >= WY - 2) return;
        const k = y * CW + x;
        if (!frei || !m[k] || (B[m[k]].soft && !B[m[k]].fl)) m[k] = n;
      },
      hol = (x, y) => m[y * CW + x - x0];
    hx = NaN; // andere Welt, andere Hallen
    if (x0 > ENDM) erzeugeEnde(cx, m, top, bi, put);
    else {
      const st = { s, x0, m, top, bi, put, hol };
      grund(st);
      eingaenge(st);
      adern(st);
      schmuck(st);
      tiefes(st);
      riesenpilze(st);
      pflanzen(st);
      teiche(st);
      wald(st);
      laub(st);
      for (let j = Math.floor((x0 - 70) / SW); j <= Math.floor((x0 + CW) / SW); j++) {
        const w = bauwerk(j);
        if (w && w[1] < x0 + CW + 2 && w[1] + w[2] + 8 > x0) bauen(w, put);
      }
    }
    const e = g.e.get(cx);
    if (e)
      for (const [k, n] of e) {
        m[k] = n;
        if (!g.warte && B[n] && (B[n].fl || B[n].rs)) MC.fluss.aufwachen(x0 + (k % CW), Math.floor(k / CW), n);
      }
    const c = { m, top, bi, dach: new Int16Array(CW), t: 0, kaefig: [] };
    for (let k = 0; k < CW * WY; k++) if (m[k] === ID.spawner) c.kaefig.push([x0 + (k % CW), Math.floor(k / CW)]);
    for (let i = 0; i < CW; i++) MC.welt.dachNeu(c, i);
    return c;
  }
  return { eingang, erzeuge };
})();
