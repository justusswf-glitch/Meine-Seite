'use strict';
/* „Meine Kraft“: Rechtsklick auf Blöcke, Essen, Portale, Eimer, Tiere füttern.
   Läuft nur im Browser. */
MC.benutzen = (() => {
  const { GLUT, ENDX, ENDM } = MC.werte;
  const { B, ID } = MC.bloecke;
  const { naechsteFeste } = MC.untergrund;
  const { at, set, solid } = MC.welt;
  const { sun } = MC.licht;
  const { hits } = MC.koerper;
  const { um } = MC.fluss;
  const { bediene } = MC.redstone;
  const { passt } = MC.abbau;
  const { rufe } = MC.leben;
  const { beschwoere, setzeAuge, reise } = MC.drache;
  const { HERZEN, frei } = MC.ziele;
  const { tue, TATEN } = MC.fortschritte;
  const { start, store } = MC.speicher;
  const { note, have, give, take, laut, xp } = MC.figur;

  function versetze(x, y) {
    const { g } = MC;
    const p = g.p;
    Object.assign(p, { x, y, vx: 0, vy: 0, hebt: 0 });
    g.hoch = y;
    g.br = null;
    if (!g.on) g.crit = [];
    g.cx = undefined;
    g.relight = true;
    MC.schritt.cam(1);
  }
  /* Im Portal: Online entscheidet der Server, wohin es geht */
  function durchPortal() {
    const p = MC.g.p, z = reise(p.x, p.y);
    if (!z || (MC.g.pt || 0) > MC.t) return;
    MC.g.pt = MC.t + 1.5;
    const ende = p.x > ENDM;
    if (MC.g.on) {
      Netz.sag(['w']);
      return;
    }
    reist(z === 'heim' ? start() : { x: z[0], y: z[1] }, ende);
  }
  function reist(z, ende) {
    versetze(z.x, z.y);
    laut('portal');
    if (!ende) {
      tue('ende');
      note(
        MC.g.dr
          ? 'Das Ende. Der Drache ist schon besiegt.'
          : 'Das Ende. Zerstör die Kristalle auf den Türmen, dann ist der Drache verwundbar.',
        5200
      );
    } else if (z.x > ENDM) {
      tue('transit');
      note('Eine der äußeren Inseln. Hier stehen verlassene Städte.', 3600);
    } else note('Wieder zu Hause.');
    store();
  }
  /* Was die Dinge in der Hand tun: n das Ding, q sein Eintrag, c der Block, b was dort ist, nahDran in Reichweite */
  const NUTZEN = {
    /* Schöpft aus einer Quelle */
    eimer({ n, c, b, nahDran }) {
      const f = nahDran && B[b] && B[b].fl && !B[b].pg ? b : 0;
      if (!f) {
        MC.graben.seltener('Mit dem Eimer schöpfst du aus einer Quelle: ruhiges Wasser oder ruhige Lava.');
        return;
      }
      if (MC.graben.zu(c)) return;
      take(n, 1);
      if (MC.g.on) Netz.sag(['n', c.x, c.y, 4]);
      else {
        set(c.x, c.y, 0);
        MC.graben.fund(f === ID.lava ? ID.lavaeimer : ID.wassereimer, 1, c.x, c.y);
      }
      laut('schoepf', c.x, c.y);
    },
    /* Volle Eimer */
    giesst({ n, q, c, b, nahDran }) {
      if (!nahDran || (!passt(c.x, c.y) && !(b && B[b].soft && !B[b].fl)) || MC.graben.zu(c)) return;
      if (q.giesst === ID.wasser && c.y > GLUT) {
        laut('zisch', c.x, c.y);
        MC.kampf.platsch(c.x, c.y, '#d8d8d8');
        MC.graben.seltener('Hier unten verdampft Wasser sofort.');
        return;
      }
      if (MC.g.on && q.giesst === ID.lava) {
        MC.graben.seltener('Online bleibt Lava im Eimer, damit alle Bauten stehen bleiben.');
        return;
      }
      set(c.x, c.y, q.giesst);
      if (MC.g.on) Netz.sag(['s', c.x, c.y, q.giesst]);
      take(n, 1);
      give(ID.eimer);
      laut('giess', c.x, c.y);
    },
    /* Enderauge: in den Rahmen setzen oder werfen, dann zeigt es zur Festung */
    auge({ n, c, b, nahDran }) {
      const { p } = MC.g;
      if (b === ID.rahmen && nahDran) {
        auge(c);
        return;
      }
      if (p.x > ENDM) {
        MC.graben.seltener('Hier unten zeigt das Auge nichts mehr an.');
        return;
      }
      const f = naechsteFeste(p.x);
      if (!f) return;
      const d = Math.round(f[0] + 58 - p.x), tief = Math.round(f[1] - p.y);
      MC.g.fx.push(
        ...Array.from({ length: 14 }, (_, i) => ({
          x: p.x + Math.sign(d) * i * 0.35, y: p.y - 1.8 - i * 0.18, vx: Math.sign(d) * 3, vy: -3, l: 0.5 + i * 0.05,
          c: '#3fcf9a', s: 5,
        }))
      );
      laut('auge');
      if (Math.random() < 0.2) take(n, 1);
      note(
        Math.abs(d) < 14
          ? `Das Auge sinkt zu Boden. Die Festung liegt unter dir, noch ${Math.max(0, tief)} Blöcke tiefer.`
          : `Das Auge fliegt nach ${d < 0 ? 'links' : 'rechts'}, noch ${Math.abs(d)} Blöcke.`,
        4200
      );
    },
    /* Ruft den Drachen zurück */
    endkristall({ n, c }) {
      const { p } = MC.g;
      if (MC.g.on ? p.x > ENDM && Math.abs(p.x - ENDX) < 7 : beschwoere(p.x)) {
        if (MC.g.on) Netz.sag(['n', c.x, c.y, 5]);
        take(n, 1);
        tue('wieder');
        laut('drache_ruf');
        note('Die Kristalle leuchten wieder. Der Drache kehrt zurück!', 4200);
      } else
        MC.graben.seltener(
          'Damit rufst du den besiegten Drachen zurück: Stell dich dafür im Ende an das Ausgangsportal.'
        );
    },
    windkugel({ n }) {
      const { p } = MC.g;
      take(n, 1);
      p.vy = -15;
      p.vx += (p.lx || p.f) * 3;
      p.kb = 0.2;
      p.gr = false;
      MC.g.wk = 1;
      laut('wind');
      MC.kampf.platsch(Math.floor(p.x), Math.floor(p.y), '#d8e8ff', 16);
      tue('wind');
    },
    erfahrung({ n }) {
      const { p } = MC.g;
      take(n, 1);
      xp(3 + Math.floor(Math.random() * 9));
      laut('glasbruch');
      MC.kampf.platsch(Math.floor(p.x + p.f), Math.floor(p.y - 1), '#a8e83c', 14);
    },
    /* Chorusfrucht: springt an einen Platz in der Nähe */
    springt({ n, q }) {
      const { p } = MC.g;
      for (let i = 0; i < 30; i++) {
        const x = p.x + rnd(-7, 7);
        let y = Math.round(p.y + rnd(-5, 5));
        for (let k = 0; k < 8 && !solid(Math.floor(x), y); k++) y++;
        if (!hits(x, y - 0.01) && solid(Math.floor(x), y)) {
          MC.g.pl = 'mund';
          p.hp = Math.min(HERZEN, p.hp + q.iss);
          tue('i_' + n);
          take(n, 1);
          MC.anzeige.hearts();
          p.x = x;
          p.y = y - 0.01;
          p.vy = 0;
          MC.g.hoch = p.y;
          laut('teleport');
          return;
        }
      }
    },
  };
  const NUTZT = new Map(['eimer', 'auge', 'endkristall', 'windkugel', 'erfahrung'].map(k => [ID[k], NUTZEN[k]]));
  /* Dinge in der Hand, die man benutzt statt setzt. Wahr, wenn n so etwas ist. */
  function benutze(n, q, c) {
    if (!q.nutzt && !q.springt) return false;
    if (MC.g.pl) return true;
    const tu = NUTZT.get(n) || (q.giesst ? NUTZEN.giesst : q.springt && NUTZEN.springt);
    MC.g.pl = c.x + ',' + c.y;
    MC.g.p.arm = 0.2;
    if (tu) tu({ n, q, c, b: at(c.x, c.y), nahDran: MC.graben.inReach(c) });
    return true;
  }
  function auge(c) {
    if (!have(ID.auge)) {
      MC.graben.seltener('In diesen Rahmen gehört ein Enderauge.');
      return;
    }
    if (MC.g.on) {
      take(ID.auge, 1);
      Netz.sag(['n', c.x, c.y, 2]);
    } else if (setzeAuge(c.x, c.y)) take(ID.auge, 1);
  }
  /* Was die Regeln von allein melden: Töne, ausgelöstes TNT, weggespülte Sachen */
  um.sag = (was, ...a) => {
    const { g } = MC;
    if (!g || g.demo) return;
    const nah = (x, y) => Math.hypot(x - MC.g.p.x, y - MC.g.p.y) < 16;
    if (was === 'knall') MC.kampf.knall(a[0], a[1], a[2], true);
    else if (was === 'zuende') {
      if (nah(a[0], a[1])) tue('kette');
      MC.kampf.zuende(a[0], a[1], 1.8);
    } else if (was === 'beute') {
      if (nah(a[0], a[1])) a[2].forEach((q, i) => MC.graben.fund(q[0], q[1], a[0], a[1] - i * 0.4));
    } else if (was === 'ton') hoere(...a);
  };
  function hoere(n, x, y, z) {
    const { g } = MC;
    if (Math.hypot(x - g.p.x, y - g.p.y) < 18) {
      if (TATEN.has(n)) tue(n);
      if (n === 'portalauf') note('Das Endportal ist offen!', 3600);
    }
    laut(n, x, y, z);
  }
  /* Kurz antippen: Werkbank, Bett, Truhe, Altar, TNT, Türen, Schalter */
  function nutze(c) {
    const n = c && at(c.x, c.y);
    if (!n || !MC.graben.inReach(c)) return false;
    if (B[n].st) {
      MC.inventar.craft(n === ID.zaubertisch || n === ID.schleifstein ? 'zauber' : frei() ? 'inv' : 'werk');
      laut(n === ID.zaubertisch ? 'blaettern' : 'klick');
      return true;
    }
    if (n === ID.rahmen) {
      auge(c);
      return true;
    }
    if (n === ID.truhe) {
      MC.g.br = { x: c.x, y: c.y, v: 1 };
      MC.graben.mine(c, 0);
      return true;
    }
    if (n === ID.bett) {
      MC.g.heim = [c.x + 0.5, c.y + 0.99];
      MC.g.dirty = true;
      laut('bett', c.x, c.y);
      if (!MC.g.on && sun() < 0.6) {
        MC.g.day = 0.01;
        MC.g.crit = [];
        tue('schlaf');
        note('Guten Morgen! Hier wachst du ab jetzt auch wieder auf.', 3200);
      } else note('Hier wachst du ab jetzt wieder auf.', 3200);
      return true;
    }
    if (n === ID.altar) {
      if (c.y < GLUT) note('Der Altar schweigt. Er gehört in die Unterwelt.', 3200);
      else if (frei()) note('Im Kreativmodus kommt kein Wächter.');
      else if (MC.g.on) {
        Netz.sag(['n', c.x, c.y, 0]);
        MC.g.bes.ruf = 1;
      } else if (rufe(c.x, c.y - 1)) {
        MC.g.bes.ruf = 1;
        MC.kampf.bruell();
      }
      return true;
    }
    if (n === ID.tnt) {
      if (MC.g.on) note('Online zündet kein TNT, damit alle Bauten stehen bleiben.', 3200);
      else {
        tue('tnt');
        MC.kampf.zuende(c.x, c.y, 1.8);
      }
      return true;
    }
    if (!B[n].rs) return false;
    if (MC.g.on) {
      if (
        MC.graben.zu(c) ||
        (!['hebel', 'knopf', 'verst', 'noten', 'kolben', 'beob', 'spender', 'glocke', 'platten'].includes(B[n].rs) &&
          !(B[n].rs === 'tuer' && B[n].hand))
      )
        return false;
      Netz.sag(['n', c.x, c.y, 3]);
      return true;
    }
    return bediene(c.x, c.y);
  }
  return { versetze, durchPortal, reist, benutze, hoere, nutze };
})();
