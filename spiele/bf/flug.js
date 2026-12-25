'use strict';
/* „Stellung halten“: so verhält sich jede Gegnerart, Schritt für Schritt.
   Läuft auch auf dem Server. */
BF.flug = (() => {
  const { LV, MAXEN, CORE, HANGAR, gross } = BF.werte;
  const { jetztEv, melde, druck } = BF.stand;
  const { spawn, feindSchuss, salve, wuetend } = BF.gegner;
  const { weg, basis } = BF.treffer;

  /* Kehrt um, sobald e so weit über den Rand hinaus ist */
  const wende = (e, rand) => {
    if (!((e.x < -rand && e.vx < 0) || (e.x > BF.W + rand && e.vx > 0))) return false;
    e.vx *= -1;
    return true;
  };
  /* e zerschellt am Schild und macht d Schaden. Im Koop zählt das erst nach LAG Sekunden (siehe aufprall in
     treffer.js). true: Damit ist die Runde vorbei */
  const rammt = (e, d) => {
    const { g } = BF;
    if (g.koop) {
      e.weg = g.uhr;
      e.d = d;
      return false;
    }
    weg(e, null, 'crash');
    basis(e, d);
    return g.aus;
  };
  /* So verhält sich jede Art. dt: Zeit seit dem letzten Schritt, v: Tempo der Stufe, pr: Druck der Welle, still:
     schießt gerade nicht, nurTarn: Tarndrohnen sind sichtbar. true: aufhören, die Runde ist vorbei */
  const FLUG = {
    scout(e, dt, v, pr, still) {
      e.x += e.vx * dt;
      e.y += Math.sin(e.p * 2.2) * 26 * dt;
      wende(e, 70);
      e.a = e.vx / 900;
      if (!still) {
        e.f -= dt;
        if (e.f <= 0 && e.x > 20 && e.x < BF.W - 20) {
          e.f = e.R.r(2.2, 4.4) / (v * pr);
          feindSchuss(e);
        }
      }
    },
    fighter(e, dt, v, pr, still) {
      const { W, H } = BF;
      if (e.ph === 0) {
        e.z = Math.min(1.05, e.z + dt * 0.34 * v);
        const u = clamp((e.z - 0.22) / 0.83, 0, 1);
        e.x += (lerp(e.sx, e.tx, u) - e.x) * dt * 2.4;
        e.y += (lerp(e.sy, e.ty, u) - e.y) * dt * 2.4;
        e.a = Math.sin(e.p * 2) * 0.16;
        if (e.z >= 1.05) {
          e.ph = 1;
          e.s = 3;
          e.f = 0.35;
          e.vx = e.x < W / 2 ? 1 : -1;
        }
      } else {
        e.f -= dt;
        if (e.s > 0 && e.f <= 0) {
          e.s--;
          e.f = 0.26;
          if (!still) feindSchuss(e, e.R.r(-20, 20), 12);
        }
        if (e.s <= 0) {
          e.x += e.vx * 330 * dt;
          e.y -= 70 * dt;
          e.a = e.vx * 0.34;
          if (e.x < -110 || e.x > W + 110) {
            e.ph = 0;
            e.z = 0.22;
            e.x = e.sx = W / 2;
            e.y = e.sy = H * 0.46;
            e.tx = e.R.r(W * 0.18, W * 0.82);
            e.ty = e.R.r(80, H * 0.36);
            e.j++;
          }
        }
      }
    },
    bomber(e, dt, v, pr, still) {
      e.x += e.vx * dt;
      wende(e, 120);
      e.f -= dt;
      if (!still && e.f <= 0 && e.x > 30 && e.x < BF.W - 30) {
        e.f = 2.1 / v / Math.sqrt(pr);
        feindSchuss(e, 0, 34, { bomb: 1 });
      }
    },
    teiler(e, dt, v, pr, still) {
      e.x += e.vx * dt;
      e.y += Math.sin(e.p * 1.4) * 16 * dt;
      wende(e, 110);
      e.a = e.vx / 1400;
      if (!still) {
        e.f -= dt;
        if (e.f <= 0 && e.x > 30 && e.x < BF.W - 30) {
          e.f = e.R.r(2.8, 4.6) / (v * pr);
          feindSchuss(e, 0, 10);
        }
      }
    },
    tarn(e, dt, v, pr, still, nurTarn) {
      e.x += e.vx * dt;
      e.y += Math.sin(e.p * 1.6) * 18 * dt;
      wende(e, 70);
      e.a = e.vx / 1200;
      if (nurTarn) e.sicht = Math.max(e.sicht, 0.2);
      if (!still) {
        e.f -= dt;
        if (e.f <= 0 && e.x > 20 && e.x < BF.W - 20) {
          e.f = e.R.r(2.6, 4) / (v * pr);
          feindSchuss(e);
        }
      }
    },
    schild(e, dt, v, pr, still) {
      const { W, H } = BF;
      // fliegt neben seiner Gruppe auf ihrer Höhe und hält sie unter seinem Schild
      let sx = 0,
        sy = 0,
        n = 0;
      for (const o of BF.g.en)
        if (!o.tot && o !== e && o.type !== 'schild' && o.type !== 'mine' && !gross(o) && o.x > 0 && o.x < W) {
          sx += o.x;
          sy += o.y;
          n++;
        }
      const mx = n ? sx / n : e.tx,
        my = n ? sy / n : H * 0.22,
        zx = clamp(mx + (mx < W / 2 ? 1 : -1) * 110, 70, W - 70),
        zy = clamp(my, H * 0.12, H * 0.42);
      e.x += (zx - e.x) * dt * 0.6;
      e.y += (zy + Math.sin(e.p * 1.1) * 9 - e.y) * dt * 0.8;
      e.a = clamp((zx - e.x) / 700, -0.18, 0.18);
      if (!still) {
        e.f -= dt;
        if (e.f <= 0) {
          e.f = e.R.r(3.6, 5.6) / v;
          feindSchuss(e, 0, 14);
        }
      }
    },
    sturz(e, dt, v) {
      const { H } = BF;
      // erst oben stehen und zittern, dann auf den Schild stürzen
      if (e.ph === 0) {
        e.y += (e.ty - e.y) * dt * 2.4;
        e.a = 0;
        if (Math.abs(e.y - e.ty) < 3) {
          e.ph = 1;
          e.f = 1.2;
          melde('sturz', e);
        }
      } else if (e.ph === 1) {
        e.f -= dt;
        e.x += Math.sin(e.p * 9) * 16 * dt;
        if (e.f <= 0) {
          e.ph = 2;
          e.vy = 150 * v;
          const d = Math.hypot(e.tx - e.x, H - 60 - e.y) || 1;
          e.dx = (e.tx - e.x) / d;
          e.dy = (H - 60 - e.y) / d;
          e.a = Math.atan2(-e.dx, e.dy);
        }
      } else {
        e.vy = Math.min(650 * v, e.vy + 620 * dt);
        e.x += e.dx * e.vy * dt;
        e.y += e.dy * e.vy * dt;
        if (e.y >= H - 60) {
          return rammt(e, 18);
        }
      }
    },
    boss(e, dt, v, pr, still) {
      const { g, W } = BF;
      // Träger: drei Reaktoren. Ist nur noch einer übrig, öffnet er die Hangars.
      e.y += (112 + Math.sin(e.p * 0.7) * 12 - e.y) * dt * 0.9;
      e.x = W / 2 + Math.sin(e.p * 0.35) * Math.max(0, W / 2 - 230 * e.z);
      e.f -= dt;
      if (e.cores.filter(c => c > 0).length === 1 && !e.offen && e.starts > 0) {
        e.offen = true;
        e.hang = 0.8;
        melde('signal', e, 'offen');
      }
      wuetend(e, e.cores.reduce((a, c) => a + Math.max(0, c), 0) / (e.cm * 3));
      if (!still && e.y > 40) salve(e, dt, v);
      if (!still && e.y > 40 && e.f <= 0) {
        e.f = (e.offen ? 0.95 : 1.35) / v / Math.sqrt(pr);
        e.cores.forEach((c, i) => c > 0 && feindSchuss(e, CORE[i][0] * e.z, CORE[i][1] * e.z));
        if (!e.offen && e.adds > 0 && e.R() < 0.3) {
          e.adds--;
          if (g.en.length < MAXEN) spawn(e.R() < 0.3 ? 'fighter' : 'scout', 0, e.R.i());
        }
      }
      if (e.offen && !still && e.y > 40 && (e.hang -= dt) <= 0) {
        e.hang = 3.2 / v;
        // acht Jäger, dann sind die Hangars leer
        e.starts--;
        for (const [hx, hy] of HANGAR) {
          const x = e.x + hx * e.z, y = e.y + hy * e.z;
          if (g.en.length < MAXEN) spawn('fighter', 0, e.R.i(), { x, y, sx: x, sy: y, z: 0.5 });
        }
        if (e.starts <= 0) e.offen = false;
      }
    },
    kreuzer(e, dt, v, pr, still) {
      const { W } = BF;
      // Schlachtkreuzer: nur der wandernde Schwachpunkt nimmt Schaden
      e.y += (108 + Math.sin(e.p * 0.6) * 10 - e.y) * dt * 0.8;
      e.x = W / 2 + Math.sin(e.p * 0.28) * Math.max(0, W / 2 - 250 * e.z);
      wuetend(e, e.hp / e.hm);
      const wild = e.wild;
      e.u += e.du * (wild ? 1.9 : 1) * dt;
      if (e.u > 1) {
        e.u = 1;
        e.du = -Math.abs(e.du);
      }
      if (e.u < -1) {
        e.u = -1;
        e.du = Math.abs(e.du);
      }
      if (e.R() < dt * 0.22) e.du = -e.du;
      if (!still && e.y > 40) {
        salve(e, dt, v);
        if ((e.br -= dt) <= 0) {
          e.br = (wild ? 1.05 : 1.5) / v / Math.sqrt(pr);
          for (const s of [-1, 1]) feindSchuss(e, s * 198 * e.z, -8 * e.z);
        }
        if (e.lade > 0) {
          if ((e.lade -= dt) <= 0)
            for (const s of wild ? [-1, 1] : [0])
              feindSchuss(e, s * 70 * e.z, 40 * e.z, { sp: 95, tor: 1, d: s ? 17 : 25 });
        } else if ((e.tor -= dt) <= 0) {
          e.tor = (wild ? 9 : 9.5) / v;
          e.lade = 2;
          melde('signal', e, 'lade');
        }
        if (wild && e.stuerze > 0 && (e.sp -= dt) <= 0) {
          e.sp = 6.5 / v;
          e.stuerze--;
          if (BF.g.en.length < MAXEN) spawn('sturz', 0, e.R.i());
        }
      }
    },
    schwarm(e, dt, v, pr, still) {
      e.x += e.vx * dt;
      e.y = e.yb + Math.sin(e.p * 2.6) * 44;
      if (wende(e, 40)) e.yb = Math.min(BF.H * 0.5, e.yb + 34);
      e.a = clamp(e.vx / 900, -0.3, 0.3);
      if (!still) {
        e.f -= dt;
        if (e.f <= 0 && e.x > 20 && e.x < BF.W - 20) {
          e.f = e.R.r(4, 7) / (v * pr);
          feindSchuss(e, 0, 0, { d: 3 });
        }
      }
    },
    heiler(e, dt, v, pr, still) {
      const { g, W } = BF;
      // hält sich hinter den anderen und flickt alle 0,9 Sekunden die nächste beschädigte Drohne
      e.x += (clamp(e.tx + Math.sin(e.p * 0.5) * W * 0.22, 50, W - 50) - e.x) * dt * 0.8;
      e.y += (BF.H * 0.14 + Math.sin(e.p * 1.3) * 12 - e.y) * dt * 0.8;
      e.a = Math.sin(e.p * 0.5) * 0.08;
      if (!still && (e.f -= dt) <= 0) {
        e.f = 0.9;
        let z = null, m = 210;
        for (const o of g.en) {
          if (o === e || o.tot || o.weg || gross(o) || o.hp >= o.hm) continue;
          const d = dist(o, e);
          if (d < m) {
            m = d;
            z = o;
          }
        }
        if (z) {
          z.hp = Math.min(z.hm, z.hp + 1 + Math.floor(g.wave / 8));
          melde('rep', e, z);
        }
      }
    },
    sniper(e, dt, v, pr, still) {
      const { W } = BF;
      // hinfliegen, zielen (rote Linie), schneller Schuss, weiter. Ein Treffer beim Zielen bricht ab.
      e.x += (e.zx - e.x) * dt * 1.5;
      e.y += Math.sin(e.p * 1.7) * 5 * dt;
      e.a = clamp((e.zx - e.x) / 900, -0.2, 0.2);
      if (!still) {
        if (e.ph === 1) {
          if ((e.f -= dt) <= 0) {
            e.ph = 0;
            e.f = e.R.r(2.4, 3.6) / v;
            e.zx = e.R.r(W * 0.12, W * 0.88);
            feindSchuss(e, 0, 26, { sp: 620, fix: 1, d: 14, ziel: e.tx });
          }
        } else if (Math.abs(e.zx - e.x) < 30 && (e.f -= dt) <= 0) {
          e.ph = 1;
          e.f = 1.5 / v;
          melde('zielt', e);
        }
      }
    },
    leger(e, dt, v, pr, still) {
      e.x += e.vx * dt;
      wende(e, 110);
      if (!still && e.mi > 0 && (e.f -= dt) <= 0 && e.x > 40 && e.x < BF.W - 40) {
        e.f = 2.2 / v;
        e.mi--;
        if (BF.g.en.length < MAXEN) spawn('mine', 0, e.R.i(), { x: e.x, y: e.y + 24 });
      }
    },
    mine(e, dt) {
      e.y += e.vy * dt;
      e.x += Math.sin(e.p * 1.5) * 10 * dt;
      if (e.y >= BF.H - 66) {
        return rammt(e, 12);
      }
    },
    koloss(e, dt, v, pr, still) {
      e.y += e.vy * dt;
      e.x += Math.sin(e.p * 0.6) * 14 * dt; // sinkt unaufhaltsam und rammt am Ende den Schild
      if (!still && (e.f -= dt) <= 0 && e.y > 20) {
        e.f = 2.8 / v / Math.sqrt(pr);
        feindSchuss(e, e.R.r(-30, 30), 40, { bomb: 1 });
      }
      if (e.y >= BF.H - 112) {
        return rammt(e, 35);
      }
    },
    stoerer(e, dt) {
      e.x += e.vx * dt;
      e.y += Math.sin(e.p * 2.8) * 46 * dt;
      wende(e, -40);
      e.a = e.vx / 1100;
    },
    koenigin(e, dt, v, pr, still) {
      const { W } = BF;
      // öffnet und schließt ihre Brutkammer. Nur offen ist sie verwundbar, dann schlüpft aber auch der Schwarm.
      e.y += (114 + Math.sin(e.p * 0.8) * 12 - e.y) * dt * 0.9;
      e.x = W / 2 + Math.sin(e.p * 0.4) * Math.max(0, W / 2 - 190 * e.z);
      wuetend(e, e.hp / e.hm);
      if (!still && e.y > 40) {
        if (!e.offen) salve(e, dt, v);
        if ((e.hang -= dt) <= 0) {
          e.offen = !e.offen;
          if (e.offen) melde('signal', e, 'offen');
          e.hang = e.offen ? 2.7 : (e.wild ? 2 : 3) / v;
          if (!e.offen) zehren(e);
          if (e.offen && e.brut > 0) {
            e.brut--;
            for (let i = 0; i < (e.wild ? 6 : 4); i++)
              if (BF.g.en.length < MAXEN)
                spawn('schwarm', 0, e.R.i(), { x: e.x + (i - 1.5) * 24, y: e.y + 40 * e.z, yb: e.y + 70 });
          }
        }
        if (!e.offen && (e.f -= dt) <= 0) {
          e.f = (e.wild ? 1.2 : 1.7) / v / Math.sqrt(pr);
          for (const s of [-1, 0, 1]) feindSchuss(e, s * 70 * e.z, 30 * e.z);
        }
      }
    },
    festung(e, dt, v, pr, still) {
      const { W } = BF;
      // Ring aus sechs Schildplatten, der sich um den Kern dreht. Zerstörte Platten wachsen langsam nach.
      e.y += (122 + Math.sin(e.p * 0.6) * 8 - e.y) * dt * 0.8;
      e.x = W / 2 + Math.sin(e.p * 0.3) * Math.max(0, W / 2 - 150 * e.z);
      wuetend(e, e.hp / e.hm);
      if (e.wild && e.R() < dt * 0.2) e.du = -e.du;
      e.u = (e.u + e.du * (e.wild ? 0.95 : 0.55) * dt + TAU) % TAU;
      if (!still && e.y > 40) {
        salve(e, dt, v);
        if (e.wild && e.mi > 0 && (e.sp -= dt) <= 0) {
          e.sp = 4 / v;
          e.mi--;
          if (BF.g.en.length < MAXEN) spawn('mine', 0, e.R.i(), { x: e.x + e.R.r(-120, 120), y: e.y + 70 * e.z });
        }
        if ((e.br -= dt) <= 0) {
          e.br = (e.wild ? 0.95 : 1.4) / v / Math.sqrt(pr);
          for (const s of [0, TAU / 3, TAU / 1.5])
            feindSchuss(e, Math.cos(e.u + s) * 96 * e.z, Math.sin(e.u + s) * 96 * e.z);
        }
        if (e.lade > 0) {
          if ((e.lade -= dt) <= 0) feindSchuss(e, 0, 30 * e.z, { sp: 95, tor: 1 });
        } else if ((e.tor -= dt) <= 0) {
          e.tor = (e.wild ? 7.5 : 9.5) / v;
          e.lade = 2;
          melde('signal', e, 'lade');
        }
        if ((e.nach -= dt) <= 0) {
          e.nach = e.wild ? 6.5 : 8.5;
          const i = e.cores.findIndex(c => c <= 0);
          if (i >= 0) {
            e.cores[i] = Math.ceil(e.cm * 0.6);
            melde('h', e);
          }
        }
      }
    },
  };
  function feinde(dt0) {
    const { g } = BF;
    const v = LV[g.lv].v,
      pr = g.demo ? 1 : druck(),
      ruhe = g.demo || g.rueck,
      nurTarn = jetztEv('sonne') || (!g.q.length && g.en.length > 0 && g.en.every(o => o.type === 'tarn'));
    for (const e of g.en.slice()) {
      // kalt: Frostgeschosse, stumm: Sturmbrecher
      if (e.tot || e.weg) continue;
      const dt = e.kalt > 0 ? dt0 * 0.5 : dt0, still = ruhe || e.stumm > 0;
      e.hit -= dt0;
      e.p += dt;
      e.sicht -= dt;
      e.aus -= dt;
      if (e.kalt > 0) e.kalt -= dt0;
      if (e.stumm > 0) e.stumm -= dt0;
      // Rückzug: einfach nach oben weg
      if (e.flucht) {
        e.y -= 260 * dt;
        if (e.y < -200) weg(e, null, 'rueck');
        continue;
      }
      if (FLUG[e.type](e, dt, v, pr, still, nurTarn)) return;
    }
  }
  /* Schließt die Königin ihre Kammer, frisst sie, was vom Schwarm noch da ist: je Drohne 4 % ihres Lebens */
  function zehren(e) {
    const l = BF.g.en.filter(o => o.type === 'schwarm' && !o.tot && !o.weg).slice(0, 3);
    if (!l.length || e.hp >= e.hm) return;
    for (const o of l) {
      e.hp = Math.min(e.hm, e.hp + Math.ceil(e.hm * 0.04));
      melde('rep', o, e, true);
      weg(o, null, 'rueck');
    }
    melde('h', e);
    melde('frisst');
  }
  /* Welche Stelle der Sternfestung liegt bei x,y? 0 bis 5: Schildplatte, 6: Kern, -1: nichts (Lücke) */
  function festungTeil(e, x, y) {
    const dx = (x - e.x) / e.z, dy = (y - e.y) / e.z, d = Math.hypot(dx, dy);
    if (d < 44) return 6;
    if (d < 76 || d > 114) return -1;
    const i = Math.floor(((((Math.atan2(dy, dx) - e.u) % TAU) + TAU) % TAU) / (TAU / 6)) % 6;
    return e.cores[i] > 0 ? i : -1;
  }
  return { feinde, festungTeil };
})();
