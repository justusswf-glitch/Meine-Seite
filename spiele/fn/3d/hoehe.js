'use strict';
/* „Letzte Insel“ in 3D: dieselbe Insel, dieselben Teams und dieselbe Beute wie 2D, aber mit Höhe.
   Springen, Schwerkraft, Klettern bis eine Stufe hoch, Zielen nach oben und unten, Kugeln, Treffer und Sicht in 3D.
   Läuft im Browser und auf dem Server. Darum beim Laden kein Bild und kein Ton.
   z ist wie in 2D die Höhe der Füße in Stufen, vz die Geschwindigkeit nach oben in Stufen je Sekunde. Eine Stufe ist im
   Bild STUFE Einheiten hoch. */
FN.hoehe = (() => {
  const { LV, GANG, STUFE, WP, STOCK } = FN.werte;
  const { H, inPoly, wet, at, hitBox, inside, polar, imHaus } = FN.gelaende;
  const { melde, hurt } = FN.leute;
  const { gebaut, platte, flaeche } = FN.bauen;
  const { shove, gleiten, fallSchaden, kehrt, zieh, haltung, schwung, hinauf, tritt } = FN.bewegung;
  const { dick, wucht } = FN.schuss;

  // RS: so weit darf die Mitte neben etwas sein, auf dem man steht
  const GRAV = 18,
    JV = 5.37,
    FALL = 14,
    STEP = 0.3,
    KLETTER = 3.2,
    KOPF = 0.78,
    KOPFX = 1.5,
    RS = 8,
    NIEDRIG = 0.7, // so viel Platz braucht man unter einer gebauten Platte, den Kopf zieht man ein
    DICK = { rampe: 0.3, boden: 0.2 };
  // Flughöhe, freier Fall, Schirm, Schirm geht auf, längste Zeit in der Luft
  const FLUGZ = 20,
    FREI = 6,
    SCHIRM = 1.5,
    OFFEN = 5,
    LUFTMAX = 25;

  /* ---------- Körper und Hindernisse ---------- */
  const hoehe = e => (e.boss ? 1.9 : e.down ? 0.45 : e.hal === 3 ? 0.6 : e.hal === 2 ? 0.7 : e.wache ? 1.15 : 1),
    mund = e => (e.boss ? 1.35 : e.down ? 0.3 : e.hal === 3 ? 0.38 : e.hal === 2 ? 0.48 : e.wache ? 0.8 : 0.7),
    auge = e => hoehe(e) * 0.85;
  // Kisten und Holz bleiben fest: daran hackt man Holz wie in 2D
  const DACH = 1.7,
    HB = {
      heu: 0.5, kiste: 0.45, cont: 1, holz: 0.55, zelt: 0.85, burg: 2.2, thron: 1.2, wand: DACH, fenster: DACH, bett: 0.4,
      tisch: 0.5, regal: 1.15,
    },
    STEH = { heu: 1, cont: 1, rock: 1, well: 1, bett: 1, tisch: 1 };
  const HR = { tower: 4.5, pfeiler: 2.5, mill: 3.2, leucht: 6, mann: 1.1, well: 0.4, fire: 0.35, lava: 0.25 };
  /* Unterkante u, Oberkante o, Kugelkante k (Baumkrone und Dach lassen Kugeln durch), steh: man kann oben stehen. Bei
     einer Rampe hängt das von der Stelle (x, y) ab */
  function mass(o, x, y) {
    if (o.t === 'rampe') {
      const z = flaeche(o, x, y);
      return { u: z - DICK.rampe, o: z, k: z, steh: true };
    }
    if (o.m3) return o.m3;
    if (gebaut(o)) {
      const oben = o.t === 'wall' ? o.z0 + STOCK : flaeche(o), u = o.t === 'wall' ? o.z0 : oben - DICK.boden;
      return (o.m3 = { u, o: oben, k: oben, steh: o.t !== 'wall' });
    }
    let u = H(o.x, o.y), h = 1.5, k = 0;
    if (o.t === 'tree') {
      h = 4;
      k = 1.3;
    } else if (o.t === 'rock') h = clamp((o.r * 1.3) / STUFE, 0.35, 0.7);
    else if (o.t === 'house') {
      // Dach über den Wänden. Ohne Tür ist das Haus ein Klotz
      h = 2.6;
      k = 2.3;
      if (o.tuer) {
        u += DACH;
        h -= DACH;
        k -= DACH;
      }
    } else if (o.t === 'box') {
      h = HB[o.s] || 1;
      if (o.s === 'fenster') k = 0.55; // darüber fliegen Kugeln hindurch
    }
    else if (o.t === 'tower') h = o.r > 30 ? 4.5 : 3.2;
    else h = HR[o.t] || 1.5;
    return (o.m3 = { u, o: u + h, k: u + (k || h), steh: !!(STEH[o.t] || (o.t === 'box' && STEH[o.s])) });
  }
  /* Brücken und Stege liegen STEG über dem Wasser, man läuft einfach hinauf */
  const STEG = 0.3;
  function stege(I) {
    if (I.st3) return I.st3;
    I.st3 = [...I.bridges.map(b => b.pts), ...I.lakes.filter(q => q.dock).map(q => q.dock)].map(p => ({
      p,
      x0: Math.min(...p.map(q => q[0])),
      x1: Math.max(...p.map(q => q[0])),
      y0: Math.min(...p.map(q => q[1])),
      y1: Math.max(...p.map(q => q[1])),
    }));
    return I.st3;
  }
  const steg = (x, y) => {
    for (const s of stege(FN.g.I)) if (x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1 && inPoly(s.p, x, y)) return STEG;
    return -9;
  };
  // Gelände mit Brücken. Im Wasser steht man SEE tiefer, man watet.
  const SEE = 0.25,
    grund = (x, y) => {
      const h = H(x, y);
      return Math.max(wet(x, y) ? h - SEE : h, steg(x, y));
    };
  /* Oberfläche bei (x, y): Gelände oder die Oberseite von etwas, worauf man stehen kann. Unter gebauten Platten, die
     über der Höhe kopf hängen, geht man durch */
  function oben(x, y, r = RS, kopf = 99) {
    let b = grund(x, y);
    for (const o of at(x, y)) {
      const m = mass(o, x, y), p = platte(o);
      if (m.steh && m.o > b && !(p && m.u >= kopf) && hitBox(o, x, y, p ? 0 : r)) b = m.o;
    }
    return b;
  }
  // Oberkante des Kopfes, wenn man sich klein macht. Der König passt gerade unter eine Decke
  const kopf = e => e.z + (e.boss ? 1.85 : Math.min(hoehe(e), NIEDRIG));
  /* Die unterste gebaute Platte oder das Dach über den Füßen in Höhe z, tiefer als z + k */
  function decke(x, y, z, k) {
    let d = null;
    for (const o of at(x, y)) {
      if (!(platte(o) || o.tuer) || !hitBox(o, x, y, 0)) continue;
      const m = mass(o, x, y);
      if (m.o > z + STEP && m.u < z + k && (!d || m.u < mass(d, x, y).u)) d = o;
    }
    return d;
  }
  /* Was die Füße in Höhe z trägt: wie oben, aber nur, was nicht mehr als eine kleine Stufe über den Füßen liegt */
  function boden(x, y, z) {
    let b = grund(x, y);
    for (const o of at(x, y)) {
      const m = mass(o, x, y);
      if (m.steh && m.o > b && m.o <= z + STEP + 0.01 && hitBox(o, x, y, RS)) b = m.o;
    }
    return b;
  }
  const fest = (e, m) => m.o > e.z + (m.steh ? STEP : 0.02); // versperrt den Weg, solange die Füße darunter sind

  /* ---------- Laufen, Springen, Fallen ---------- */
  // jung: nur für die Prüfung auf dem Server, dort zählen eben erst gebaute Wände noch nicht
  // Ein Dach hält nur den Sprung auf, zur Seite schiebt es niemanden
  const drueber = (e, o) => mass(o).u >= (o.tuer ? e.z : kopf(e) - 0.02),
    sperrt = (e, o) => !(o.ab > e.jung) && !platte(o) && fest(e, mass(o)) && !((gebaut(o) || o.tuer) && drueber(e, o)),
    shove3 = e => shove(e, sperrt);
  /* So tief steckt eine Figur mit Radius R an (x, y) in Hindernis o. Unter 0: daneben */
  function tiefe(o, x, y, R) {
    const dx = x - o.x, dy = y - o.y;
    if (o.w) return Math.min(o.w / 2 + R - Math.abs(dx), o.h / 2 + R - Math.abs(dy));
    return o.r + R - Math.hypot(dx, dy);
  }
  /* So tief steckte die Figur an (x, y) im schlimmsten Hindernis: 0 heißt, dort ist Platz. (Wie weit shove3 schiebt,
     sagt das nicht: zwei Wände können sich aufheben.) */
  function tief3(e, x, y) {
    if (!inside(x, y)) return 99;
    const R = e.boss ? 26 : 15;
    let t = 0;
    for (const o of at(x, y)) if (sperrt(e, o)) t = Math.max(t, tiefe(o, x, y, R));
    return t;
  }
  /* Alle Hindernisse, in denen sie dort tiefer als t steckt */
  const drin3 = (e, x, y, t) => at(x, y).filter(o => sperrt(e, o) && tiefe(o, x, y, 15) > t);
  /* Führt der gerade Weg von (x, y) nach (u, v) durch etwas Festes? Nicht mitgezählt: was man erklettern kann und worin
     die Figur schon steckt. Steckt sie mitten in einem Haus oder Turm, ist jeder Weg hinaus recht.
     ohne: gebaute Wände zählen nicht */
  function quer3(e, x, y, u, v, ohne) {
    const s = drin3(e, x, y, 17), n = Math.ceil(Math.hypot(u - x, v - y) / 6);
    if (s.some(o => !gebaut(o) && !mass(o).steh)) return false;
    for (let i = 1; i <= n; i++)
      if (
        drin3(e, x + ((u - x) * i) / n, y + ((v - y) * i) / n, 17).some(
          o => !mass(o).steh && !s.includes(o) && !(ohne && gebaut(o))
        )
      )
        return true;
    return false;
  }
  /* Aus allen Hindernissen heraus. Steckt die Figur zwischen zweien, die sie hin und her schieben, dann auf den
     nächsten freien Platz rund um (x, y), der nicht höher liegt.
     Ein Platz hinter etwas Festem gilt nicht, sonst käme man mit ein paar gebauten Wänden durch Burgmauern und in
     Häuser. Gibt es keinen anderen, geht es durch gebaute Wände.
     Nur wer ganz ohne sie klemmt (Spalt zwischen Thron und Mauer), kommt zuletzt überall hin, sonst säße er für immer
     fest. Aus einem Haus oder hinein führt aber nie ein Platz, Hauswände sind dünn. Findet sich nichts, bleibt die Figur bei (x, y). Zurück kommt, ob sie frei steht */
  function platz3(e, x, y) {
    const unterDach = (u, v) => {
        const o = imHaus(u, v);
        return o && e.z < mass(o).u ? o : null;
      },
      haus = unterDach(x, y);
    for (let k = 0; k < 4 && shove3(e); k++);
    if (tief3(e, e.x, e.y) <= 0.5 && unterDach(e.x, e.y) === haus && !quer3(e, x, y, e.x, e.y)) return true;
    const mitten = drin3(e, x, y, 17).some(o => !gebaut(o)),
      wand = drin3(e, x, y, 0.5).some(gebaut);
    for (let w = 0; w < (wand ? 2 : 3); w++)
      for (let r = 4; r <= (wand && !mitten ? 48 : 120); r += 4)
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU, u = x + Math.cos(a) * r, v = y + Math.sin(a) * r;
          if (
            tief3(e, u, v) <= 0.5 &&
            unterDach(u, v) === haus &&
            oben(u, v, RS, kopf(e)) <= e.z + STEP &&
            (w > 1 || !quer3(e, x, y, u, v, w))
          ) {
            e.x = u;
            e.y = v;
            return true;
          }
        }
    if (!mitten) {
      e.x = x;
      e.y = y;
    }
    return false;
  }
  /* Nach einem Schritt von (px, py) der Länge s aus allen Hindernissen heraus. Im spitzen Winkel zwischen zweien ist
     kein Platz:
     dann bleibt die Figur stehen, wo sie war, statt durch eine der Wände hindurchzurutschen. Bis ENG tief zählt noch als
     Platz (Orte kommen gerundet vom Server).
     Ist auch dort keiner mehr, weil jemand gebaut hat, sucht platz3 den nächsten */
  const ENG = 2;
  function raus3(e, px, py, s) {
    const b = shove3(e);
    if (!b) return null;
    for (let k = 0; k < 3 && tief3(e, e.x, e.y) > 0.5; k++) shove3(e);
    if (tief3(e, e.x, e.y) > ENG || Math.hypot(e.x - px, e.y - py) > s * 2.5 + 2) {
      if (tief3(e, px, py) <= ENG) {
        e.x = px;
        e.y = py;
      } else platz3(e, px, py);
    }
    return b;
  }
  /* Platz zum Stehen oben, in Höhe h, bei (x, y) oder dicht daneben, wenn dort etwas im Weg ist. Der Weg dorthin muss
     frei sein, auch über dem Kopf. Sonst null: Eine Wand an der Kante schöbe die Figur gleich wieder hinunter */
  const obenfrei = (e, x, y, h) => {
    const q = { x, y, z: h, boss: e.boss };
    for (let k = 0; k < 4 && shove3(q); k++);
    const frei =
      tief3(q, q.x, q.y) <= ENG &&
      boden(q.x, q.y, h) > h - STEP && // auf einer Rampe liegt es daneben etwas tiefer
      !quer3(q, e.x, e.y, q.x, q.y) &&
      !drin3(q, e.x, e.y, 15).length && // hängt über der Figur eine Wand, zöge sie sich hinein
      !decke(q.x, q.y, h, NIEDRIG) &&
      !decke(e.x, e.y, e.z, h - e.z + NIEDRIG);
    return frei ? q : null;
  };
  const neu3 = e => {
    if (e.vz == null) {
      e.vz = 0;
      e.gr = true;
      e.pt = e.pt || 0;
    }
  };
  /* Senkrecht: am Boden bleiben (auch Rampen hinab), sonst Schwerkraft bis zur Landung */
  function fall3(e, dt) {
    neu3(e);
    const b = boden(e.x, e.y, e.z);
    if (e.gr && e.vz <= 0 && b >= e.z - STEP) {
      e.z = e.zh = b;
      e.vz = e.lz = 0;
    } else {
      const v0 = e.vz, z0 = e.z;
      e.vz = Math.max(-FALL, v0 - GRAV * dt);
      e.z += ((v0 + e.vz) / 2) * dt;
      // den Kopf an einer Platte gestoßen
      const d = e.vz > 0 && decke(e.x, e.y, z0, e.z - z0 + NIEDRIG);
      if (d) {
        e.z = Math.max(z0, mass(d, e.x, e.y).u - NIEDRIG);
        e.vz = 0;
      }
      e.zh = Math.max(e.zh ?? e.z, e.z); // zh: der höchste Punkt seit dem letzten Halt, lz: Zeit seitdem
      if (e.z <= b) {
        const s = FN.g.on ? 0 : fallSchaden(e.zh - b);
        e.z = e.zh = b;
        e.gr = true;
        e.vz = e.lz = 0;
        if (v0 < -3) {
          e.hop = 0.3;
          melde('landet', e);
        }
        if (s) hurt(e, s, null);
      } else {
        e.gr = false;
        e.lz = (e.lz || 0) + dt;
      }
    }
    const n = e.gr && wet(e.x, e.y) && e.z < H(e.x, e.y) - 0.1;
    if (n && !e.wet) melde('platscht', e);
    e.wet = n;
  }
  /* Laufen in Richtung (mx, my) mit Tempo v. Höher als eine kleine Stufe: klettern, wenn es nicht zu hoch und oben
     Platz ist, sonst an der Kante entlang.
     spring: Sprungtaste eben gedrückt. Sie gilt noch kurz weiter, und kurz nach einer Kante darf man auch noch springen.
     Zurück kommt, wogegen man gelaufen ist. */
  function walk3(e, mx, my, v, dt, spring) {
    neu3(e);
    e.mv = Math.hypot(mx, my) > 0.1;
    e.slow = false;
    let bump = null;
    if (spring) e.pf = GANG.puffer;
    else if (e.pf > 0) e.pf -= dt;
    if (e.kl) {
      if (kehrt(e, mx, my)) {
        e.kl = null;
        e.lx = e.ly = 0;
      } else if (!(dt = zieh(e, dt))) return null;
      else {
        e.gr = true;
        e.vz = e.lz = 0;
        e.zh = e.z;
      }
    }
    if (e.pf > 0 && !e.down && (e.gr || e.lz < GANG.nachsicht)) {
      e.vz = JV;
      e.gr = false;
      e.hop = e.pf = 0;
      e.lz = 9;
      e.zh = e.z;
      if (haltung(e) > 1) {
        e.hal = 0;
        e.duck = false;
      }
      melde('springt', e);
    }
    const [dx, dy] = schwung(e, mx, my, v, dt), s = Math.hypot(dx, dy);
    if (s) {
      const px = e.x, py = e.y, R = e.boss ? 26 : 15, h = oben(px + dx, py + dy, R - 1, kopf(e));
      if (h > e.z + STEP) {
        // ganz hinauf, nicht an der Kante hängen
        const ux = dx / s,
          uy = dy / s;
        let x = px + dx, y = py + dy, platz;
        for (let k = 0; k < 5 && boden(x, y, h) < h - 0.01; k++) {
          x += (ux * R) / 4;
          y += (uy * R) / 4;
        }
        if (e.vz > 0 && e.z + e.vz ** 2 / 2 / GRAV + STEP > h) {
          // der Sprung reicht von allein hinüber: kurz steigen, das Tempo bleibt
        } else if (
          e.mv &&
          mx * dx + my * dy > 0 &&
          h - e.z <= KLETTER &&
          (platz = obenfrei(e, x, y, h)) &&
          mx * (platz.x - px) + my * (platz.y - py) > 0
        ) {
          // je höher, desto länger
          hinauf(e, platz.x, platz.y, h, e.gr ? GANG.klettern : GANG.greifen, dt);
          e.gr = false;
          e.vz = 0;
          return null;
        } else if (oben(px + dx, py, R - 1, kopf(e)) <= e.z + STEP) e.x = px + dx;
        else if (oben(px, py + dy, R - 1, kopf(e)) <= e.z + STEP) e.y = py + dy;
        else bump = decke(px + dx, py + dy, e.z, kopf(e) - e.z);
      } else {
        e.x = px + dx;
        e.y = py + dy;
      }
      // Unter einem Dach oder einer hängenden Wand endet eine Rampe, sonst schöbe es die Figur auf die andere Seite
      const auf = boden(e.x, e.y, e.z),
        o = auf > e.z && drin3({ z: auf, boss: e.boss }, e.x, e.y, ENG).find(o => !sperrt(e, o));
      if (o) {
        e.x = px;
        e.y = py;
        bump = o;
      }
      bump = raus3(e, px, py, s) || bump;
      const q = Math.hypot(e.x - px, e.y - py);
      e.slow = q < s * 0.35;
      if (e.gr) tritt(e, q);
    }
    const z0 = e.z;
    fall3(e, dt);
    return schub3(e, z0, dt) || bump;
  }
  /* Nach dem Fallen noch einmal heraus aus den Hindernissen. z0 ist die Höhe davor: wer von oben auf etwas fällt,
     worauf man nicht stehen kann (Dach, Zelt, Lava),
     rutscht darauf zur nächsten Kante, und zurück kommt dieses Hindernis. Schiebt ein Hindernis die Figur an einen Hang,
     steht sie gleich oben und nicht für einen Augenblick im Boden */
  const RUTSCH = 600;
  /* Das höchste Hindernis unter den Füßen (Höhe z), auf dem man nicht stehen kann */
  function dach3(x, y, z, R = 15) {
    let d = null;
    for (const o of at(x, y)) {
      const m = mass(o);
      if (!m.steh && m.o <= z && (!d || m.o > mass(d).o) && hitBox(o, x, y, R)) d = o;
    }
    return d;
  }
  function schub3(e, z0, dt) {
    const x = e.x, y = e.y, dach = dach3(x, y, z0 + 0.02, e.boss ? 26 : 15), h = dach ? mass(dach).o : -9;
    if (e.z < h) {
      const u = { x, y, z: h - 0.05, boss: e.boss };
      let q = e.rz;
      // rz: das Ziel bleibt, bis die Figur unten ist
      if (!q || tief3(u, q.x, q.y) > 0.5) {
        platz3(u, x, y);
        q = u;
      }
      const d = Math.hypot(q.x - x, q.y - y), s = Math.min(1, (RUTSCH * dt) / (d || 1));
      e.x = x + (q.x - x) * s;
      e.y = y + (q.y - y) * s;
      if (s < 1) {
        e.rz = q;
        e.z = h;
        e.vz = 0;
        e.gr = false;
        return dach;
      }
      e.rz = null;
    } else {
      e.rz = null;
      if (!shove3(e)) return null;
      const t = tief3(e, x, y);
      // geschoben, aber nur tiefer hinein oder hindurch: lieber stehen bleiben
      if (tief3(e, e.x, e.y) > Math.max(ENG, t) || quer3(e, x, y, e.x, e.y)) {
        e.x = x;
        e.y = y;
        if (t > ENG) platz3(e, x, y);
      }
    }
    const b = boden(e.x, e.y, e.z);
    if (b > e.z) {
      e.z = b;
      e.vz = Math.max(0, e.vz || 0);
      e.gr = true;
    }
    return null;
  }

  /* ---------- Sicht und Schüsse ---------- */
  /* Freie Linie von den Augen von a zur Brust von b: Gelände, Wände und Häuser versperren sie, Bäume nicht */
  function sicht3(a, b) {
    // So fein, dass es keine dünne Hauswand auslässt und steil nach unten keine Platte
    const d = dist(a, b), z0 = a.z + auge(a), z1 = b.z + hoehe(b) * 0.6,
      n = Math.ceil(Math.max(1, d / 11, Math.abs(z1 - z0) / 0.2));
    for (let i = 1; i < n; i++) {
      const u = i / n, x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u), z = lerp(z0, z1, u);
      if (H(x, y) > z) return false;
      for (const o of at(x, y)) {
        if (o.t === 'tree') continue;
        const m = mass(o, x, y);
        // 5 und 0.3: Wände und Rampen sind dünner als ein Prüfschritt
        if (z < m.k && z >= m.u - (o.t === 'rampe' ? 0.3 : 0.05) && hitBox(o, x, y, 5)) return false;
      }
    }
    return true;
  }

  /* ---------- Absprung und Gleiter ---------- */
  /* Aus dem Flugzeug: erst freier Fall, dann geht der Schirm auf (von selbst oder mit Leertaste) */
  function ab3(e, x, y) {
    e.x = x;
    e.y = y;
    e.z = FLUGZ;
    e.vz = -FREI;
    e.gr = false;
    e.fs = 0;
    e.air = LUFTMAX;
    e.ab = FN.g.on && typeof Netz !== 'undefined' ? Netz.zeit() : FN.g.time;
  }
  function gleiten3(p, m, dt) {
    gleiten(p, m, p.fs ? GANG.schirm : GANG.frei, dt);
    // auch am Schirm geht es nicht durch Dächer und Mauern
    p.vz = lerp(p.vz || -FREI, p.fs ? -SCHIRM : -FREI, Math.min(1, dt * 4));
    const z0 = p.z, vz = p.vz;
    p.z += vz * dt;
    schub3(p, z0, dt);
    p.vz = vz;
    const b = boden(p.x, p.y, p.z);
    if (!p.fs && p.z - b < OFFEN) {
      p.fs = 1;
      melde('schirm');
    }
    return p.z <= b;
  }
  function landen3(e) {
    e.air = 0;
    e.fs = 0;
    platz3(e, e.x, e.y);
    e.z = boden(e.x, e.y, Math.max(e.z, H(e.x, e.y)));
    e.vz = 0;
    e.gr = true;
    e.wet = wet(e.x, e.y) && e.z < H(e.x, e.y) - 0.1;
    e.zh = e.z;
    e.lx = e.ly = e.lz = 0;
    e.kl = null;
    e.hop = 0.3;
    melde('gelandet', e);
  }


  /* Die Fassung mit Höhe für FN.g.raum. Was die Teile tun, steht bei der flachen Fassung in runde.js */
  const hoch = {
    oben,
    boden,
    /* ---------- Bauen ---------- */
    halt(x, y) {
      let b = Math.max(wet(x, y) ? -9 : H(x, y), steg(x, y));
      for (const o of at(x, y)) if (!gebaut(o) && mass(o).steh && hitBox(o, x, y, 0)) b = Math.max(b, mass(o).o);
      return b;
    },
    stoert: (o, z0, z1) => (o.tuer ? H(o.x, o.y) : mass(o).u) < z1 && mass(o).o > z0,
    // steckt e in einer neuen Platte, steht e gleich darauf
    heben(e) {
      const d = decke(e.x, e.y, e.z, NIEDRIG);
      if (!d) return;
      e.z = e.zh = mass(d, e.x, e.y).o;
      e.vz = e.lz = 0;
      e.gr = true;
      e.kl = null;
    },
    /* ---------- Bewegung ---------- */
    geh: walk3,
    // über ein niedriges Hindernis, das ihn aufhält, und im Kampf ab und zu
    springt(e, dt) {
      const k = e.klemm, b = e.b;
      return (
        e.gr &&
        ((k && !mass(k, e.x, e.y).steh && mass(k).o - e.z <= 0.7) ||
          (b.tut === 'kampf' && Math.random() < dt * [0.18, 0.4, 0.7][LV.indexOf(FN.g.lv)]))
      );
    },
    landen: landen3,
    inDerLuft: e => e.z - boden(e.x, e.y, e.z) > 0.2,
    tief: (e, o) => e.z < mass(o).o + 0.3,
    kante: e => oben(e.x, e.y, RS, kopf(e)) > e.z + STEP,
    heraus: (e, px, py) => raus3(e, px, py, 10),
    /* ---------- Schüsse ---------- */
    sicht: sicht3,
    muendung: e => e.z + mund(e),
    ring: e => e.z + 0.55, // Brusthöhe: Wer im richtigen Moment springt, fliegt darüber
    // p Kugeln: eine in der Mitte, die anderen im Ring abwechselnd halb und ganz außen, ein wenig gedreht
    strahl: (i, p, q, w) =>
      p && !i ? [0, 0] : p ? polar((i * TAU) / (p - 1) + (w / TAU - 0.5) * 0.4, i % 2 ? q : q / 2) : polar(w, q),
    zug: K => K.fall || 0,
    sende() {}, // im Browser setzt 3d/online.js die richtige Meldung ein
    // zur Brust des Ziels, und so viel höher, wie die Kugel unterwegs sinkt
    neigung(e, tg, d, l, err) {
      const K = e.w[e.i] && WP[e.w[e.i].k],
        mehr = K && K.fall ? (K.fall * (d / K.v) ** 2) / 2 : 0,
        ziel = tg.z + hoehe(tg) * 0.62 + (tg.vz || 0) * l * 0.4 + mehr;
      return Math.atan2((ziel - e.z - mund(e)) * STUFE, Math.max(1, d)) + err * 0.5;
    },
    haelt(o, x, y, z) {
      const m = mass(o, x, y);
      return z < m.k && z >= m.u - 0.05 && hitBox(o, x, y, 1);
    },
    imBoden: (x, y, z) => H(x, y) > z,
    erde: b => H(b.x, b.y) > b.z,
    // in der Breite wie in 2D, dazu muss die Höhe passen. Geduckt ist die Figur niedriger
    trifft: (b, e, q, z) => q < dick(e, b, e.down) ** 2 && b.z >= z - 0.08 && b.z <= z + hoehe(e) + 0.05,
    // Kopftreffer statt Vorteil von oben. Die Zahl steigt dort auf, wo die Kugel traf
    wunde(b, e, z) {
      const kopf = !e.down && b.z > z + hoehe(e) * KOPF, n = FN.g.txt.length;
      hurt(e, wucht(b) * (kopf ? KOPFX / 1.2 : 1), b.o, b.x, b.y, kopf);
      for (let j = n; j < FN.g.txt.length; j++) FN.g.txt[j].z = b.z;
    },
  };
  return {
    GRAV, JV, FALL, STEP, KLETTER, RS, FLUGZ, FREI, SCHIRM, OFFEN, LUFTMAX, STEG, grund, hoehe, mund, auge, mass, oben,
    boden, decke, kopf, fest, tief3, drin3, quer3, platz3, dach3, walk3, ab3, gleiten3, landen3, raum: hoch,
  };
})();
