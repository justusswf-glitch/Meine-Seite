'use strict';
/* „Letzte Insel“: einzelne Regeln, jede in 2D und in 3D. Die Figuren stehen auf einer echten Insel an einer passenden
   Stelle, ringsum ist alles leergeräumt. */
const test = require('node:test');
const assert = require('node:assert');
const { seite } = require('./werkzeug.js');

const FPS = 30,
  TAU = Math.PI * 2;

/* Eine laufende Runde mit nur zwei Figuren: a ist ein Mensch, b ein Computer aus einem anderen Team */
function feld(d3) {
  const r = seite({ welt: 'fn', saat: 5, stand: { fn3: d3, f3q: 1, fnM: 2 } });
  r.spiel.act('start', r.js('document').getElementById('menu'));
  const FN = r.js('FN'),
    F = Object.assign({}, FN.gelaende, FN.bauen, FN.bewegung, FN.schuss, FN.runde),
    g = FN.g,
    I = g.I,
    a = g.p;
  const b = g.all.find(e => !e.mensch && e.tm !== a.tm);
  g.mode = 'run';
  g.plane = null;
  I.ob = [];
  I.items = [];
  I.chests = [];
  I.cell = new Map();
  const wand = () => F.bauen(a, F.plan(a, 'wall')) && I.ob.at(-1);
  g.all = g.men = [a, b];
  g.npc = [];
  /* Eine Figur hinstellen, gesund, unbewaffnet und ohne Schwung */
  const stelle = (e, x, y, mehr) => {
    // ein Computer steht still, bis ein Test ihn mit b.tk = 0 weckt
    if (e.b) Object.assign(e.b, FN.ki.kopf(), { tk: 1e9 });
    Object.assign(e, { x, y, z: F.H(x, y), a: 0, pt: 0, hp: 100, sh: 0, wood: 0, air: 0, vz: 0, gr: true }, mehr, {
      wait: false, ziel: null, folgt: null, kl: null, lx: 0, ly: 0, w: (mehr && mehr.w) || Array(5).fill(null),
    });
  };
  let T = 0;
  /* Ein Stück Runde, so rechnet sie der Server */
  const spiele = (sekunden, tue = () => {}) => {
    for (let i = 0; i < sekunden * FPS; i++) {
      tue();
      F.schritt(1 / FPS, (T += 1 / FPS));
    }
  };
  /* Erste Stelle auf einer Spirale um die Mitte, für die passt gilt */
  const suche = passt => {
    for (let k = 0; k < 3e5; k++) {
      const q = 8 * Math.sqrt(k), x = Math.cos(k * 2.399) * q, y = Math.sin(k * 2.399) * q;
      if (F.inside(x, y, 0.8) && passt(x, y)) return { x, y };
    }
    throw new Error('keine passende Stelle auf der Insel');
  };
  // nach rechts hin eben und trocken
  const eben = () =>
    suche((x, y) => [...Array(12).keys()].every(i => F.H(x + i * 20, y) === F.H(x, y) && !F.wet(x + i * 20, y)));
  // links unten, rechts eine Stufe höher, sonst eben und trocken
  const kante = () =>
    suche((x, y) => {
      const u = F.H(x - 12, y), o = F.H(x + 12, y);
      if (Math.abs(o - u - 1) > 0.01) return false;
      for (let s = 24; s <= 120; s += 12)
        if (F.H(x - s, y) !== u || F.H(x + s, y) !== o || F.wet(x - s, y) || F.wet(x + s, y)) return false;
      return true;
    });
  const da = suche(() => true); // die beiden warten hier, bis ein Test sie braucht
  stelle(a, da.x, da.y);
  stelle(b, da.x + 900, da.y);
  return { r, F, FN, g, I, a, b, stelle, spiele, suche, eben, kante, wand, d3 };
}
/* Derselbe Test in 2D und in 3D */
const beide = (name, tue) => {
  for (const d3 of [false, true]) test(`${name} (${d3 ? '3D' : '2D'})`, () => tue(feld(d3)));
};

beide('Beute und Truhen nur auf gleicher Höhe', ({ I, a, stelle, spiele, kante }) => {
  const k = kante();
  const versuch = (figur, ding) => {
    stelle(a, k.x + figur, k.y);
    const o = { id: 1e6, x: k.x + ding, y: k.y, k: 'wd', z: 0 },
      c = { id: 1e6 + 1, x: k.x + ding, y: k.y, p: 0, open: false };
    I.items = [o];
    I.chests = [c];
    spiele(1);
    return [!!o.gone, !!c.open];
  };
  assert.deepEqual(versuch(-12, -30), [true, true], 'unten neben unten');
  assert.deepEqual(versuch(-12, 12), [false, false], 'von unten nach oben');
  assert.deepEqual(versuch(12, -12), [false, false], 'von oben nach unten');
  assert.deepEqual(versuch(12, 30), [true, true], 'oben neben oben');
});

beide('Keine Kugel fliegt durch die eigene Wand', ({ F, I, a, b, stelle, spiele, eben, wand: baue }) => {
  const p = eben();
  const schaden = wand => {
    I.ob = [];
    I.cell = new Map();
    stelle(a, p.x, p.y, { wood: 10, bcd: 0, w: [{ k: 'sturm', r: 0, m: 30 }, null, null, null, null], i: 0 });
    stelle(b, p.x + 180, p.y);
    if (wand) {
      assert.ok(baue(), 'die Wand steht');
      a.x = I.ob[0].x - 23; // dichter kommt man nicht heran
    }
    F.feuer(a, 0, 0);
    spiele(0.3);
    return [b.hp < 100, wand && F.ganz(I.ob[0]) < 1];
  };
  assert.deepEqual(schaden(false), [true, false], 'ohne Wand trifft der Schuss');
  assert.deepEqual(schaden(true), [false, true], 'mit Wand trifft er nur die Wand');
});

beide('Der Stampfer schiebt nicht über Kanten und Wände', ({ F, I, a, stelle, eben, kante, wand: baue }) => {
  /* Bei fps Bildern je Sekunde nach rechts gestoßen: so weit kommt a */
  const stoss = (fps, x, y) => {
    Object.assign(a, { kx: 560, ky: 0 });
    for (let i = 0; i < fps; i++) F.takt(a, 1 / fps);
    return [a.x - x, a.z - F.H(x, y)];
  };
  const p = eben(), k = kante();
  for (const fps of [20, 30, 60, 144]) {
    I.ob = [];
    I.cell = new Map();
    stelle(a, p.x, p.y);
    assert.ok(stoss(fps, p.x, p.y)[0] > 60, `freies Feld, ${fps} Bilder`);
    stelle(a, k.x - 20, k.y);
    const [weit, hoch] = stoss(fps, k.x - 20, k.y);
    assert.ok(weit < 33 && hoch < 0.01, `Kante, ${fps} Bilder: ${weit.toFixed(1)} weit, ${hoch.toFixed(2)} hoch`);
    stelle(a, p.x, p.y, { wood: 10, bcd: 0 });
    assert.ok(baue(), 'die Wand steht');
    const wand = I.ob[0].x;
    a.x = wand - 23; // dichter kommt man nicht heran
    stoss(fps, a.x, a.y);
    assert.ok(a.x < wand, `Wand, ${fps} Bilder: ${(a.x - wand).toFixed(1)}`);
  }
});

test('Hochziehen auf einen Stein neben Wand oder Haus (3D)', () => {
  const { F, FN, I, a, stelle, eben } = feld(true), { walk3, tief3 } = FN.hoehe, p = eben(), x = p.x + 110;
  const steht = [
    ['Wand', w => F.teil('wall', x + Math.cos(w) * 24, p.y + Math.sin(w) * 24, F.H(x, p.y), Math.round(w / TAU * 4) % 4)],
    ['Haus', w => ({ t: 'house', r: 60, w: 100, h: 80, x: x + (Math.cos(w) < 0 ? -72 : 72), y: p.y + 40 * Math.sin(w) })],
  ];
  let oben = 0;
  for (const [name, ding] of steht)
    for (let w = 0; w < 24; w++)
      for (let von = 0; von < 24; von++) {
        I.ob = [];
        I.cell = new Map();
        for (const o of [{ t: 'rock', r: 24, x, y: p.y }, ding(name === 'Wand' ? ((w % 4) / 4) * TAU : (w / 24) * TAU + 0.1)]) {
          I.ob.push(o);
          F.join(I, o);
        }
        const lauf = (von / 24) * TAU;
        stelle(a, x - Math.cos(lauf) * 60, p.y - Math.sin(lauf) * 60);
        if (tief3(a, a.x, a.y) > 0) continue;
        for (let i = 0; i < FPS * 1.5; i++) {
          const q = { x: a.x, y: a.y };
          // leicht am Stein vorbei
          walk3(a, Math.cos(lauf + 0.35), Math.sin(lauf + 0.35), 184, 1 / FPS);
          const satz = Math.hypot(a.x - q.x, a.y - q.y), tief = tief3(a, a.x, a.y), wo = `${name} ${w}, Lauf ${von}`;
          assert.ok(tief < 10, `${wo}: steckt ${tief.toFixed(1)} tief`);
          assert.ok(satz < 14, `${wo}: Satz von ${satz.toFixed(1)}`);
          if (a.z > 0.3 && a.gr) oben++;
        }
      }
  assert.ok(oben > 100, 'es wird auch wirklich geklettert');
});

test('Eine Rampe hinauf kommt niemand durch eine Wand, die darüber hängt (3D)', () => {
  const { F, FN, I, a, stelle, eben } = feld(true), { walk3 } = FN.hoehe, p = eben(), z = F.H(p.x, p.y);
  for (const wand of [false, true])
    for (const fps of [30, 60, 144])
      for (const v of [100, 184, 260]) {
        I.ob = [];
        I.cell = new Map();
        F.setze(F.teil('rampe', p.x + 64, p.y, z, 0));
        if (wand) F.setze(F.teil('wall', p.x + 80, p.y, z + 2, 0));
        stelle(a, p.x - 20, p.y);
        let weit = 0;
        for (let i = 0; i < fps * 2; i++) {
          const x = a.x;
          walk3(a, 1, 0, v, 1 / fps);
          weit = Math.max(weit, a.x - p.x);
          assert.ok(Math.abs(a.x - x) < v / fps + 3, `Satz von ${(a.x - x).toFixed(1)} bei ${(x - p.x) | 0}, Tempo ${v}`);
        }
        assert.equal(weit > 100, !wand, `${wand ? 'mit' : 'ohne'} Wand kommt man bis ${weit | 0}, ${fps} FPS, Tempo ${v}`);
      }
});

test('Unter einer hängenden Wand zieht sich niemand hinein (3D)', () => {
  const { F, FN, I, a, stelle, eben } = feld(true), { walk3, tief3 } = FN.hoehe, p = eben(), z = F.H(p.x, p.y);
  for (const wand of [false, true]) {
    let hoch = 0;
    I.ob = [];
    I.cell = new Map();
    const kiste = { t: 'box', s: 'cont', x: p.x + 70, y: p.y, w: 44, h: 110 };
    I.ob.push(kiste);
    F.join(I, kiste);
    if (wand) F.setze(F.teil('wall', p.x + 30, p.y, z + 1, 0));
    stelle(a, p.x, p.y);
    for (let i = 0; i < FPS * 2; i++) {
      walk3(a, 1, 0, 184, 1 / FPS);
      const tief = tief3(a, a.x, a.y);
      hoch = Math.max(hoch, a.z - z);
      assert.ok(tief < 16, `steckt ${tief.toFixed(1)} tief bei ${(a.x - p.x) | 0}, Höhe ${(a.z - z).toFixed(2)}`);
    }
    if (!wand) assert.ok(hoch > 0.6, 'ohne Wand kommt man hinauf');
  }
});

/* ---------- Waffen ---------- */
const GRAD = Math.PI / 180;
/* a mit der Waffe k und m Schuss in der Hand, b weit weg */
const bewaffne = ({ a, b, g, stelle, eben }, k, m, mehr) => {
  const p = eben();
  g.bul = [];
  stelle(b, p.x + 5000, p.y);
  stelle(a, p.x, p.y, { w: [{ k, r: 0, m }, null, null, null, null], i: 0, cd: 0, rel: 0, her: 9, blu: 0, hal: 0, zielt: false, ...mehr });
};
/* Dauerfeuer mit fps Bildern je Sekunde. steuer ist der Teil des Rückstoßes, den die Hand sofort ausgleicht. Ergibt den
   Blick [hoch, seit] in Grad nach jedem Bild */
const halte = ({ F, FN, g, a }, fps, sekunden, steuer = 0) => {
  const { takt, gegen } = FN.rueckstoss, blick = [0, 0], weg = [];
  delete a.stoss;
  for (let i = 0; i < Math.round(sekunden * fps); i++) {
    F.takt(a, 1 / fps);
    const stoss = takt(a, 1 / fps), hand = stoss.map(v => (a.m0 > 0 ? -v * steuer : 0));
    stoss.forEach((v, j) => (blick[j] += (v + hand[j]) / GRAD));
    gegen(a, ...hand);
    F.shoot(a);
    a.m0 = a.w[0].m;
    if (a.rel > 0) a.rel = 9; // nicht nachladen
    weg.push([...blick]);
  }
  return weg;
};

beide('Die Streuung hängt an Haltung, Bewegung und Dauerfeuer', t => {
  const { F, FN, a } = t, { WP, STREU: Z, GANG } = FN.werte, spr = WP.sturm.spr;
  const ist = (mehr, soll, was) => {
    bewaffne(t, 'sturm', 25, mehr);
    Object.assign(a, { lx: 0, gr: true, duck: false, ho: 0 }, mehr);
    assert.ok(Math.abs(F.streuung(a) - spr * soll) < 1e-9, `${was}: ${(F.streuung(a) / spr).toFixed(3)} statt ${soll}`);
  };
  ist({}, Z.steht, 'im Stehen');
  ist({ lx: GANG.lauf }, Z.lauf, 'im Laufen');
  ist({ gr: false }, Z.luft, 'in der Luft');
  ist({ blu: 1 }, Z.steht * (1 + Z.mehr), 'im Dauerfeuer');
  ist({ zielt: true, blu: 1 }, Z.steht * (1 + Z.mehr) * Z.ziel, 'im Zielen und Dauerfeuer');
  ist({ zielt: true }, 0, 'im Zielen nach einer Pause');
  bewaffne(t, 'schrot', 5, { zielt: true });
  assert.ok(F.streuung(a) > 0, 'die Schrotflinte streut immer');
});

beide('Schüsse füllen die Streuung aus und gehen nie darüber hinaus', t => {
  const { F, g, a } = t;
  for (const k of ['pistole', 'schrot', 'koenig']) {
    let weit = 0;
    for (let i = 0; i < 300; i++) {
      bewaffne(t, k, 9);
      const soll = F.streuung(a);
      F.shoot(a);
      for (const b of g.bul) {
        const seit = Math.atan2(b.vy, b.vx), hoch = Math.atan2(b.vz * 64, Math.hypot(b.vx, b.vy));
        weit = Math.max(weit, Math.hypot(seit, hoch) / soll);
      }
      assert.equal(g.bul.length, k === 'schrot' ? 7 : 1);
    }
    assert.ok(weit < 1.0001 && weit > 0.95, `${k}: ${weit.toFixed(3)} der angezeigten Streuung`);
  }
});

beide('Dauerfeuer und Rückstoß sind bei 30, 60 und 144 Bildern gleich', t => {
  const { a } = t;
  const lauf = [30, 60, 144].map(fps => {
    bewaffne(t, 'sturm', 25);
    const [hoch, seit] = halte(t, fps, 2).at(-1);
    return { m: a.w[0].m, blu: a.blu, hoch, seit };
  });
  for (const l of lauf) {
    assert.ok(Math.abs(l.m - lauf[0].m) <= 1, `Schüsse: ${lauf.map(q => 25 - q.m)}`);
    assert.ok(Math.abs(l.hoch - lauf[0].hoch) < 0.5, `hoch: ${lauf.map(q => q.hoch.toFixed(2))}`);
    assert.ok(Math.abs(l.seit - lauf[0].seit) < 0.7, `seitlich: ${lauf.map(q => q.seit.toFixed(2))}`);
    assert.ok(Math.abs(l.blu - lauf[0].blu) < 0.05, `Streuung: ${lauf.map(q => q.blu.toFixed(2))}`);
  }
});

test('Ein volles Sturmgewehr-Magazin wandert, mit Gegensteuern bleibt es auf dem Ziel (3D)', () => {
  const t = feld(true), { FN, a } = t, K = FN.werte.WP.sturm;
  const weit = weg => Math.max(...weg.map(b => Math.hypot(...b)));
  bewaffne(t, 'sturm', 25);
  const frei = halte(t, 60, 6), ende = frei.at(-1);
  assert.equal(a.w[0].m, 0, 'das Magazin ist leer');
  assert.ok(weit(frei) > 9, `ohne Gegensteuern ${weit(frei).toFixed(1)} Grad`);
  assert.ok(Math.abs(ende[0] - 25 * K.hoch * (1 - K.zur)) < 0.05, `die Hälfte kehrt zurück: ${ende[0].toFixed(2)}`);
  bewaffne(t, 'sturm', 25);
  const hand = halte(t, 60, 6, 1);
  assert.ok(weit(hand) < 1.2, `mit Gegensteuern ${weit(hand).toFixed(2)} Grad, auch wenn man aufhört`);
});

test('In 2D dreht der Rückstoß den Schuss nur zur Seite und ganz zurück', () => {
  const t = feld(false);
  bewaffne(t, 'sturm', 25);
  const weg = halte(t, 60, 6);
  assert.ok(weg.every(b => b[0] === 0), 'nach oben gibt es in 2D nichts');
  assert.ok(Math.max(...weg.map(b => Math.abs(b[1]))) > 1, 'der Schuss wandert');
  assert.ok(Math.abs(weg.at(-1)[1]) < 0.01, 'und kommt zurück');
});

beide('Der Schaden fällt mit der Entfernung', ({ F, FN }) => {
  const { WP } = FN.werte, teil = (k, s) => F.wucht({ w: WP[k], d: 1, l: WP[k].rng * (1 - s) });
  for (const [k, soll] of [['sturm', [1, 1, 0.8, 0.6]], ['schrot', [1, 1 - (0.65 * 0.2) / 0.7, 1 - (0.65 * 0.45) / 0.7, 0.35]]])
    [0.3, 0.5, 0.75, 1].forEach((s, i) => assert.ok(Math.abs(teil(k, s) - soll[i]) < 1e-9, `${k} bei ${s}: ${teil(k, s)}`));
  assert.equal(F.wucht({ d: 7, l: 0 }), 7, 'der Kugelring des Königs verliert nichts');
});

beide('Die Schrotflinte zeigt einen Schuss als eine Zahl', t => {
  const { F, g, a, b } = t;
  bewaffne(t, 'schrot', 5);
  Object.assign(b, { x: a.x + 90, y: a.y, z: a.z, hp: 1000 });
  g.txt = [];
  F.shoot(a);
  for (let i = 0; i < 6; i++) F.kugeln(1 / FPS);
  assert.ok(b.hp < 960, `mehrere Kugeln treffen: ${1000 - b.hp}`);
  assert.equal(g.txt.length, 1);
  assert.equal(g.txt[0].s, Math.round(1000 - b.hp));
});

beide('Die Schrotflinte lädt Patrone für Patrone, ein Schuss unterbricht', t => {
  const { F, FN, a, spiele } = t, K = FN.werte.WP.schrot, W = () => a.w[0].m;
  bewaffne(t, 'schrot', 1);
  F.lade(a);
  spiele(K.rel + 0.05);
  assert.equal(W(), 2);
  spiele(K.rel);
  assert.equal(W(), 3);
  F.shoot(a);
  assert.deepEqual([W(), a.rel], [2, 0], 'der Schuss bricht das Laden ab');
  F.lade(a);
  spiele(1 / K.rate + 3 * K.rel + 0.1);
  assert.deepEqual([W(), a.rel], [5, 0], 'danach ist sie voll und das Laden vorbei');
});

beide('Sprint und Waffenwechsel brechen das Nachladen ab', t => {
  const { F, a, spiele } = t;
  bewaffne(t, 'sturm', 3, { puste: 5, matt: false, lx: 1 });
  F.lade(a);
  assert.ok(a.rel > 0);
  F.gang(a, 1, 0, true, false, 1 / 30);
  F.griff(a, 1 / 30);
  assert.deepEqual([a.hal, a.rel], [1, 0], 'im Sprint');
  F.lade(a);
  assert.equal(a.rel, 0, 'im Sprint geht es auch nicht los');
  a.hal = 0;
  a.w[1] = { k: 'pistole', r: 0, m: 0 };
  F.lade(a);
  F.wechsle(a, 1);
  assert.equal(a.rel, 0, 'beim Wechsel');
  spiele(0.3);
  assert.ok(a.rel > 0, 'eine leere Waffe lädt von selbst nach');
  assert.equal(a.w[0].m, 3, 'die andere bleibt, wie sie war');
});

beide('Ein Waffenwechsel dauert und umgeht die Abklingzeit nicht', t => {
  const { F, FN, a, spiele } = t, { WP, WECHSEL } = FN.werte;
  bewaffne(t, 'fern', 3);
  a.w[1] = { k: 'pistole', r: 0, m: 12 };
  F.shoot(a);
  F.wechsle(a, 1);
  F.shoot(a);
  assert.equal(a.w[1].m, 12, 'gleich nach dem Wechsel geht es noch nicht');
  spiele(WECHSEL + 0.04);
  F.wechsle(a, 0);
  assert.ok(a.cd > 1 / WP.fern.rate - WECHSEL - 0.1, `das Jagdgewehr braucht noch ${a.cd.toFixed(2)} s`);
});

test('Die Kugel des Jagdgewehrs sinkt bei jeder Bildrate gleich weit (3D)', () => {
  const t = feld(true), { F, FN, g, a } = t, K = FN.werte.WP.fern;
  for (const fps of [30, 60, 144]) {
    bewaffne(t, 'fern', 3, { zielt: true, pt: 0.3 });
    F.shoot(a);
    const [b] = g.bul, z = b.z, vz = b.vz, zeit = 0.3;
    for (let i = 0; i < Math.round(zeit * fps); i++) F.kugeln(1 / fps);
    const s = Math.round(zeit * fps) / fps;
    assert.ok(Math.abs(b.z - (z + vz * s - (K.fall * s * s) / 2)) < 0.01, `${fps} Bilder`);
  }
});

/* ---------- Bauen ---------- */
/* Freies, ebenes Feld für ein Bauwerk: a steht mit viel Holz in der Mitte eines Rasterfelds und schaut nach rechts */
const baustelle = t => {
  const { F, FN, I, a, stelle } = t, { FELD } = FN.werte, mitte = q => (Math.floor(q / FELD) + 0.5) * FELD;
  I.ob = [];
  I.cell = new Map();
  const p = t.platz || (t.platz = t.suche((x, y) => {
    for (let i = -1; i <= 5; i++)
      for (let j = -1; j <= 1; j++) {
        const u = mitte(x) + i * FELD, v = mitte(y) + j * FELD;
        for (const [m, n] of [[-60, -60], [60, -60], [-60, 60], [60, 60], [0, 0]])
          if (F.H(u + m, v + n) !== F.H(x, y) || F.wet(u + m, v + n)) return false;
      }
    return true;
  }));
  stelle(a, mitte(p.x), mitte(p.y), { wood: 200, bcd: 0 });
  return { x: a.x, y: a.y, z: F.H(a.x, a.y), FELD };
};

beide('Bauteile rasten ein, kosten Holz und stehen nie doppelt', t => {
  const { F, FN, I, a } = t, { BAUEN } = FN.werte;
  for (const art of ['wall', 'rampe', 'boden'])
    for (let k = 0; k < 24; k++) {
      const { x, y, z, FELD } = baustelle(t);
      Object.assign(a, { x: x + (k % 5) * 9 - 18, y: y + (k % 7) * 6 - 18, a: (k / 24) * TAU });
      const q = F.plan(a, art), quer = art === 'wall' ? (q.d % 2 ? 'y' : 'x') : '';
      for (const s of ['x', 'y'])
        assert.equal(Math.abs(q[s] / FELD) % 1, s === quer ? 0 : 0.5, `${art} bei Blick ${k}: ${s} ${q[s]}`);
      assert.equal(q.z0, z, 'auf dem Boden');
      assert.ok(F.reicht(a, q), 'so weit reicht auch der Server');
      a.wood = BAUEN.preis - 1;
      assert.ok(!F.bauen(a, q), 'zu wenig Holz');
      a.wood = BAUEN.preis;
      assert.ok(F.bauen(a, q), `${art} bei Blick ${k}`);
      assert.deepEqual([a.wood, I.ob.length], [0, 1]);
      Object.assign(a, { wood: 200, bcd: 0 });
      assert.ok(!F.bauen(a, { ...q }), 'an derselben Stelle geht es nicht noch einmal');
    }
});

beide('Bauteile wachsen in drei Sekunden von 40 auf 150 Leben, Schaden bleibt', t => {
  const { F, FN, I, wand } = t, { BAUEN } = FN.werte;
  for (const fps of [30, 60, 144])
    for (const weg of [0, 25]) {
      baustelle(t);
      const o = wand();
      assert.deepEqual([o.hp, F.ganz(o)], [BAUEN.start, 1]);
      o.hp -= weg;
      for (let i = 0; i < 4 * fps; i++) {
        F.wachse(o, 1 / fps);
        if (i === fps - 1) assert.ok(Math.abs(o.hp + weg - 40 - 110 / 3) < 0.01, `nach einer Sekunde ${o.hp}`);
      }
      assert.ok(Math.abs(o.hp + weg - BAUEN.voll) < 0.01, `am Ende ${o.hp}`);
      assert.equal(I.ob.length, 1);
    }
});

beide('Ohne Verbindung zum Boden stürzt ein Teil ein', t => {
  const { F, I } = t, { x, y, z, FELD } = baustelle(t), L = FELD / 2;
  const setze = (art, i, h, d = 0) => {
    const q = F.teil(art, x + i * L, y, z + h, d);
    if (!F.passt(q)) return null;
    F.setze(q);
    return q;
  };
  assert.equal(setze('boden', 2, 2), null, 'ein Boden schwebt nicht');
  const w = setze('wall', 1, 0), b = setze('boden', 2, 2), c = setze('boden', 4, 2), r = setze('rampe', 6, 2);
  const unten = setze('boden', 4, 0);
  assert.ok(w && b && c && r && unten, 'das Haus steht');
  const w2 = setze('wall', 5, 0); // eine zweite Stütze
  F.bruch(w);
  assert.ok([b, c, r, unten, w2].every(o => I.ob.includes(o)), 'die zweite Stütze hält alles');
  F.bruch(w2);
  assert.deepEqual(I.ob, [unten], 'ohne Stütze fällt alles, was oben war');
  assert.ok(!F.at(b.x, b.y).includes(b), 'und versperrt nichts mehr');
});

beide('Über die Rampe geht es auf den Boden darüber', t => {
  const { F, FN, a, d3 } = t, { STOCK } = FN.werte;
  for (const fps of [30, 60, 144]) {
    const { x, y, z, FELD } = baustelle(t);
    F.setze(F.teil('rampe', x + FELD, y, z, 0));
    F.setze(F.teil('boden', x + 2 * FELD, y, z + STOCK, 0));
    const lauf = s => {
      for (let i = 0; i < s * fps; i++) FN.g.raum.geh(a, 1, 0, 184, 1 / fps);
    };
    lauf(FELD / 184);
    assert.ok(a.z > z + 0.6 && a.z < z + 1.4, `halb oben, ${fps} Bilder: ${(a.z - z).toFixed(2)}`);
    lauf(FELD / 184);
    assert.ok(Math.abs(a.x - x - 2 * FELD) < 20 && Math.abs(a.z - z - STOCK) < 0.1, `oben, ${fps} Bilder: ${(a.z - z).toFixed(2)}`);
    lauf(1.6);
    assert.ok(a.x > x + 2.6 * FELD && Math.abs(a.z - z) < 0.01, `wieder unten, ${fps} Bilder: ${(a.z - z).toFixed(2)}`);
  }
  // unter der Platte geht man in 3D hindurch
  const { x, y, z, FELD } = baustelle(t);
  F.setze(F.teil('wall', x + 2 * FELD, y + FELD / 2, z, 1));
  F.setze(F.teil('boden', x + 2 * FELD, y, z + STOCK, 0));
  a.x = x + 2 * FELD;
  a.y = y;
  if (d3) for (let i = 0; i < 20; i++) FN.g.raum.geh(a, 1, 0, 184, 1 / 30);
  if (d3) assert.ok(Math.abs(a.z - z) < 0.01, 'unter dem Dach');
});

beide('Zwischen zwei Platten ist keine Lücke', t => {
  const { F, FN } = t, { x, y, z, FELD } = baustelle(t);
  F.setze(F.teil('wall', x, y, z, 0));
  F.setze(F.teil('boden', x, y, z + 2, 0));
  F.setze(F.teil('boden', x + FELD, y, z + 2, 0));
  assert.ok(FN.g.raum.boden(x + FELD / 2, y, z + 2.1) > z + 1.9);
});
test('In 2D zieht sich niemand in eine Wand hinein, die oben an der Kante steht', () => {
  const t = feld(false), { F, FN, a } = t;
  for (const wand of [false, true]) {
    const { x, y, z, FELD } = baustelle(t);
    F.setze(F.teil('boden', x + FELD, y, z + 2, 0));
    if (wand) F.setze(F.teil('wall', x + FELD / 2, y, z + 2, 0));
    for (let i = 0; i < 90 && a.x < x + FELD; i++) FN.g.raum.geh(a, 1, 0, 184, 1 / 30);
    assert.strictEqual(a.x >= x + FELD && a.z > z + 1.9, !wand, wand ? 'die Wand hält auf' : 'ohne Wand geht es hinauf');
    if (wand) assert.ok(a.x < x + FELD / 2 && a.z < z + 0.1, 'davor');
  }
});
beide('Wände, Rampen und Böden halten Kugeln auf', t => {
  const { F, a, b, d3, spiele } = t;
  const schuss = teile => {
    const { x, y, z, FELD } = baustelle(t);
    for (const [art, i, h, d, j = 0] of teile) F.setze(F.teil(art, x + i * FELD, y + j * FELD, z + h, d));
    Object.assign(a, { w: [{ k: 'sturm', r: 0, m: 25 }, null, null, null, null], i: 0, cd: 0 });
    Object.assign(b, { x: x + 3 * FELD, y, z, hp: 100, sh: 0 });
    F.feuer(a, 0, 0);
    spiele(0.4);
    return b.hp < 100;
  };
  assert.ok(schuss([]), 'freie Bahn');
  assert.ok(!schuss([['wall', 1.5, 0, 0]]), 'Wand');
  assert.ok(!schuss([['rampe', 1, 0, 0]]), 'Rampe');
  if (d3) assert.ok(schuss([['wall', 1, 0, 1, 0.5], ['boden', 1, 2, 0]]), 'unter dem Boden hindurch');
});

beide('Wer die Bautaste hält, baut beim Laufen weiter', t => {
  const { r, FN, F, I, a } = t, anzahl = [];
  for (const fps of [30, 60, 144]) {
    baustelle(t);
    r.ST.keys.add('KeyV');
    for (let i = 0; i < 1.5 * fps; i++) {
      F.takt(a, 1 / fps);
      a.bcd -= 1 / fps;
      FN.g.raum.geh(a, 1, 0, 184, 1 / fps);
      FN.schritt.baue(a, 1 / fps, 0);
    }
    r.ST.keys.delete('KeyV');
    anzahl.push(I.ob.length);
    assert.equal(a.wood, 200 - 10 * I.ob.length);
  }
  assert.ok(anzahl[0] >= 3 && anzahl.every(n => n === anzahl[0]), `Teile bei 30, 60 und 144 Bildern: ${anzahl}`);
});

/* ---------- Heilung und Zusatzschild ---------- */
beide('Heilung dauert, Treffer brechen sie nicht ab, ein Waffenwechsel schon', t => {
  const { F, FN, a, spiele } = t, { HEIL } = FN.werte, { hurt } = FN.leute;
  for (const [k, soll] of [['klein', 25], ['gross', 50], ['verband', 25]]) {
    const K = HEIL[k], da = () => a[K.was];
    const nimm = () => bewaffne(t, 'sturm', 25, { hp: 40, sh: 0, i: 1, w: [{ k: 'sturm', r: 0, m: 25 }, { k, r: 0, m: 2 }, null, null, null] });
    nimm();
    const vor = da();
    F.shoot(a);
    spiele(K.zeit - 0.1);
    assert.equal(da(), vor, `${k}: noch nicht`);
    spiele(0.2);
    assert.deepEqual([da(), a.w[1].m, a.i], [vor + soll, 1, 1], `${k} nach ${K.zeit} s`);
    F.shoot(a);
    spiele(K.zeit + 0.1);
    assert.deepEqual([a.w[1], a.i], [null, 0], 'aufgebraucht, die Waffe ist wieder in der Hand');
    nimm();
    F.shoot(a);
    spiele(K.zeit / 2);
    F.wechsle(a, 0);
    spiele(K.zeit);
    assert.equal(da(), vor, 'der Wechsel bricht ab');
    assert.equal(a.w[1].m, 2);
  }
  bewaffne(t, 'sturm', 25, { hp: 40, w: [{ k: 'verband', r: 0, m: 1 }, null, null, null, null] });
  F.shoot(a);
  spiele(1);
  hurt(a, 5, null);
  spiele(2.1);
  assert.equal(a.hp, 60, 'ein Treffer bricht nicht ab');
  // der kleine Schild hilft nur bis 50
  bewaffne(t, 'sturm', 25, { sh: 50, w: [{ k: 'klein', r: 0, m: 1 }, null, null, null, null] });
  F.shoot(a);
  assert.equal(a.rel, 0);
});

beide('Heilung stapelt sich, Waffen und Heilung teilen sich fünf Plätze', t => {
  const { I, a, stelle, spiele, eben } = t, p = eben();
  stelle(a, p.x, p.y, { i: 0 });
  const lege = (k, m, r = 0) => {
    const o = { id: Math.random(), x: p.x, y: p.y, z: 0, k: 'w', w: { k, r, m } };
    I.items = [o];
    spiele(0.1);
    return o;
  };
  lege('klein', 4);
  lege('sturm', 25);
  assert.deepEqual(a.w.map(w => w && w.k), ['sturm', null, null, null, 'klein']);
  lege('klein', 4);
  assert.deepEqual(a.w.map(w => w && w.m), [25, null, null, 2, 6], 'voller Stapel, der Rest in einen neuen');
  lege('fern', 3);
  lege('schrot', 5);
  const rest = lege('pistole', 12);
  assert.ok(!rest.gone && a.offer === rest, 'alles voll: nur zum Tauschen');
  lege('klein', 1);
  assert.equal(a.w[3].m, 3, 'auf einen Stapel passt noch etwas');
});

beide('Ohne Bauen: ein Zusatzschild, der sich nach acht Sekunden wieder auflädt', t => {
  const { F, FN, g, a, I, stelle, spiele } = t, { ZUSATZ } = FN.werte, { hurt } = FN.leute;
  assert.equal(a.zs, 0, 'mit Bauen gibt es ihn nicht');
  g.bau = false;
  const { x, y } = baustelle(t);
  assert.ok(!F.bauen(a, F.plan(a, 'wall')) && !I.ob.length, 'bauen geht nicht');
  stelle(a, x, y, { zs: 50, sh: 20 });
  hurt(a, 60, null);
  assert.deepEqual([a.zs, a.sh, a.hp], [0, 10, 100], 'erst Zusatzschild, dann Schild, dann Leben');
  spiele(ZUSATZ.warte - 0.2);
  assert.equal(a.zs, 0);
  spiele(3);
  assert.equal(a.zs, ZUSATZ.max, 'wieder voll');
});

/* ---------- Computer ---------- */
const GEWEHR = () => [{ k: 'sturm', r: 1, m: 25 }, null, null, null, null];

beide('Computer holen Waffen aus Truhen und nie aus dem Nichts', t => {
  const { FN, I, a, b, eben, stelle, spiele } = t, p = eben(), hat = () => b.w.some(w => w && FN.werte.WP[w.k]);
  stelle(a, p.x + 9000, p.y);
  stelle(b, p.x, p.y);
  b.b.tk = 0;
  spiele(40);
  assert.ok(!hat(), 'ohne Beute bleibt er unbewaffnet');
  const c = { id: 1e6, x: p.x + 200, y: p.y, p: 0, open: false };
  stelle(b, p.x, p.y);
  b.b.tk = 0;
  I.chests = [c];
  spiele(1);
  assert.ok(!c.open, 'der Weg dorthin dauert');
  spiele(6);
  assert.ok(c.open && hat(), 'er öffnet die Truhe und nimmt die Waffe');
});

beide('Computer sehen nur nach vorn und nicht durch Wände', t => {
  const { F, FN, a, b, stelle } = t, { merke, SINNE } = FN.ki, { x, y, z, FELD } = baustelle(t);
  const sieht = (winkel, mehr) => {
    stelle(b, x, y, { w: GEWEHR(), a: winkel });
    stelle(a, x + 1.6 * FELD, y, { grace: 0, her: 9, mv: false, hal: 0, ...mehr });
    for (let i = 0; i < 40; i++) merke(b);
    return [b.b.tg === a, !!b.b.wo];
  };
  assert.deepEqual(sieht(0), [true, true], 'vor ihm');
  assert.deepEqual(sieht(SINNE.kegel - 0.05), [true, true], 'am Rand des Kegels');
  assert.deepEqual(sieht(SINNE.kegel + 0.05), [false, false], 'neben dem Kegel');
  assert.deepEqual(sieht(Math.PI, { mv: true, hal: 2 }), [false, false], 'hinter ihm schleicht jemand');
  assert.deepEqual(sieht(Math.PI, { mv: true, hal: 0 }), [false, true], 'Schritte hinter ihm hört er');
  assert.deepEqual(sieht(Math.PI, { her: 0 }), [false, true], 'Schüsse hört er auch');
  for (const j of [-1, 0, 1]) F.setze(F.teil('wall', x + 0.5 * FELD, y + j * FELD, z, 0));
  assert.deepEqual(sieht(0), [false, false], 'hinter der Wand');
  b.b.von = a;
  merke(b);
  assert.ok(!b.b.tg && b.b.wo && Math.hypot(b.b.wo.x - a.x, b.b.wo.y - a.y) > 0.01, 'ein Treffer verrät nur ungefähr, woher er kam');
});

beide('Reaktionszeit, Rückstoß und Salven je Stufe', t => {
  const { FN, g, a, b, stelle, spiele } = t;
  for (const lv of FN.werte.LV) {
    const { x, y } = baustelle(t);
    g.lv = lv;
    let erst = 9;
    for (let n = 0; n < 6; n++) {
      stelle(b, x, y, { w: GEWEHR(), her: 9, cd: 0, rel: 0, stoss: null });
      stelle(a, x + 200, y, { grace: 0, hp: 1e6 });
      b.b.tk = 0;
      let zeit = 0, schuss = 0, pausen = 0, vor = 25, seit = 0, stoss = 0;
      spiele(4, () => {
        zeit += 1 / FPS;
        a.grace = 0;
        if (b.stoss) stoss = Math.max(stoss, Math.hypot(...b.stoss.back));
        seit += 1 / FPS;
        if (b.w[0].m < vor) {
          if (!schuss++) erst = Math.min(erst, zeit);
          else if (seit > 0.25) pausen++;
          seit = 0;
        }
        vor = b.w[0].m;
      });
      assert.ok(schuss > 3 && pausen > 0, `${lv.n}: ${schuss} Schüsse mit ${pausen} Pausen`);
      // die ersten Schüsse einer Salve gehen nur nach oben, das gibt es in 2D nicht
      if (t.d3) assert.ok(stoss > 0, 'derselbe Rückstoß');
    }
    assert.ok(erst >= lv.re[0] - 1 / FPS, `${lv.n}: erster Schuss nach ${erst.toFixed(2)} s`);
  }
});

test('Der Arm eines Computers schwingt bei jeder Bildrate gleich', () => {
  const { schwing } = feld(false).FN.ki;
  const nach = fps => {
    let q = [1, 0], tief = 0;
    for (let i = 0; i < fps * 0.5; i++) tief = Math.min(tief, (q = schwing(...q, 9, 1 / fps))[0]);
    return [...q, tief];
  };
  const [x, v, tief] = nach(30);
  assert.ok(tief < -0.03 && tief > -0.2, `er zieht leicht über: ${tief.toFixed(3)}`);
  for (const fps of [60, 144]) assert.ok(Math.abs(nach(fps)[0] - x) < 1e-9 && Math.abs(nach(fps)[1] - v) < 1e-9, `${fps} Bilder`);
});

beide('Unter Beschuss baut er eine Wand, verletzt heilt er sich', t => {
  const { F, FN, g, I, a, b, stelle, spiele } = t, { x, y } = baustelle(t);
  g.lv = { ...g.lv, baut: 1 };
  stelle(b, x, y, { w: GEWEHR(), wood: 30, bcd: 0 });
  stelle(a, x + 300, y, { grace: 0 });
  b.b.tk = 0;
  FN.leute.hurt(b, 5, a);
  spiele(0.5);
  assert.ok(I.ob.some(F.gebaut) && b.wood < 30, 'die Wand kostet Holz');
  stelle(a, x + 9000, y);
  stelle(b, x, y, { hp: 40, w: [...GEWEHR().slice(0, 1), { k: 'verband', r: 0, m: 2 }, null, null, null] });
  b.b.tk = 0;
  spiele(9);
  assert.ok(b.hp > 80 && !b.w[1], `Leben ${b.hp}`);
  assert.equal(b.i, 0, 'danach hat er wieder die Waffe in der Hand');
});

beide('Nur wenige Computer greifen denselben Menschen an', t => {
  const { FN, g, a, b, stelle, spiele } = t, { person } = FN.leute;
  for (const [stufe, grenze] of [[0, 2], [1, 2], [2, 3]]) {
    const { x, y } = baustelle(t), viele = [b];
    g.lv = FN.werte.LV[stufe];
    // alle in einem Team, damit sie nicht aufeinander schießen
    for (let i = 0; i < 6; i++) viele.push(Object.assign(person('B' + i, b.c, { b: FN.ki.kopf(), tm: b.tm }), { id: 50 + i }));
    g.all = g.men = [a, ...viele];
    viele.forEach((e, i) => {
      stelle(e, x + 40, y + (i - 3) * 40, { w: GEWEHR(), her: 9 });
      e.b.tk = 0;
    });
    stelle(a, x + 260, y, { hp: 1e6 });
    let meist = 0;
    spiele(5, () => {
      a.grace = 0;
      meist = Math.max(meist, viele.filter(e => e.b.tg === a).length);
    });
    assert.equal(meist, grenze, FN.werte.LV[stufe].n);
  }
});

test('Der Weg führt um Häuser herum und wird auf mehrere Schritte verteilt', () => {
  const r = seite({ welt: 'fn', saat: 5, stand: { fn3: true, f3q: 1, fnM: 1 } });
  r.spiel.act('start', r.js('document').getElementById('menu'));
  const FN = r.js('FN'), { g } = FN, { H, wet, inside, hitBox, at } = FN.gelaende, { wege } = FN, b = g.all.find(e => e.b);
  g.mode = 'run';
  g.plane = null;
  g.all = g.men = [b];
  g.npc = [];
  const frei = (x, y) => inside(x, y, 0.8) && !wet(x, y) && !at(x, y).some(o => hitBox(o, x, y, 40));
  const haus = g.I.ob.filter(o => o.t === 'house' && frei(o.x - 260, o.y) && frei(o.x + 260, o.y));
  assert.ok(haus.length > 2, `${haus.length} Häuser mit Platz`);
  let da = 0, T = 0;
  for (const o of haus.slice(0, 6)) {
    const ziel = { x: o.x + 260, y: o.y };
    Object.assign(b, { x: o.x - 260, y: o.y, z: H(o.x - 260, o.y), air: 0, wait: false, ziel: null, folgt: null, kl: null, vz: 0, gr: true, hp: 1e6 });
    Object.assign(b.b, FN.ki.kopf(), { tk: 1e9, tut: 'ziehen', ziel });
    let n = 0;
    for (; n < 12 * FPS && Math.hypot(b.x - ziel.x, b.y - ziel.y) > 34; n++) {
      g.st.wait = 99;
      FN.runde.schritt(1 / FPS, (T += 1 / FPS));
    }
    if (n < 12 * FPS) da++;
  }
  assert.equal(da, Math.min(6, haus.length), 'überall in 12 Sekunden angekommen');
  assert.ok(wege.NETZ.je / 60 < 200, 'je Bild nur ein Stück');
});

beide('Der König kündigt auch seine Salve an', t => {
  const { g, a, stelle, spiele } = t, B = g.I.burg.home, k = g.boss;
  stelle(a, B.x + Math.cos(B.a) * 260, B.y + Math.sin(B.a) * 260);
  g.npc = [k];
  g.men = [a, k];
  Object.assign(k.q, { cd: 0.5, sc: 99, bc: 99, rc: 99 });
  const zeiten = { an: [], schuss: [] };
  let zeit = 0, vorher = k.w[0].m;
  spiele(5, () => {
    zeit += 1 / FPS;
    a.hp = 1e6;
    a.grace = 0;
    if (k.droht && k.droht.art === 'salve' && zeiten.an.at(-1) !== k.droht) zeiten.an.push(k.droht), (k.droht.zeit = zeit);
    if (k.w[0].m < vorher && !zeiten.schuss.length) zeiten.schuss.push(zeit);
    vorher = k.w[0].m;
  });
  assert.ok(zeiten.an.length > 0 && zeiten.schuss.length, 'angekündigt und geschossen');
  assert.ok(zeiten.schuss[0] - zeiten.an[0].zeit > 0.25, `${(zeiten.schuss[0] - zeiten.an[0].zeit).toFixed(2)} s vorher`);
});

/* Eine Runde mit der ganzen Insel, in der nur ein Computer herumläuft */
function mitHaeusern(d3) {
  const r = seite({ welt: 'fn', saat: 5, stand: { fn3: d3, f3q: 1, fnM: 1 } });
  r.spiel.act('start', r.js('document').getElementById('menu'));
  const FN = r.js('FN'), { g } = FN, b = g.all.find(e => e.b);
  Object.assign(g, { mode: 'run', plane: null, all: [b], men: [b], npc: [] });
  return { FN, g, b, haus: g.I.ob.filter(o => o.t === 'house' && o.tuer) };
}
for (const d3 of [false, true])
  test(`Computer gehen durch die Tür ins Haus und wieder hinaus (${d3 ? '3D' : '2D'})`, () => {
    const { FN, g, b, haus } = mitHaeusern(d3), { H, imHaus } = FN.gelaende;
    assert.ok(haus.length > 20, `${haus.length} Häuser mit Tür`);
    let T = 0;
    const geht = ziel => {
      Object.assign(b, { air: 0, wait: false, ziel: null, folgt: null, hp: 1e6 });
      Object.assign(b.b, FN.ki.kopf(), { tk: 1e9, tut: 'ziehen', ziel });
      for (let n = 0; n < 12 * FPS && Math.hypot(b.x - ziel.x, b.y - ziel.y) > 32; n++) {
        g.st.wait = 99;
        FN.runde.schritt(1 / FPS, (T += 1 / FPS));
      }
      return imHaus(b.x, b.y);
    };
    for (const o of haus.slice(0, 8)) {
      const { x, y, u, v } = o.tuer, vor = { x: x + u * 70, y: y + v * 70 };
      Object.assign(b, { ...vor, z: H(vor.x, vor.y), kl: null, vz: 0, gr: true });
      assert.equal(geht({ x: o.x, y: o.y }), o, `drin im Haus bei ${o.x | 0}, ${o.y | 0}`);
      assert.equal(geht(vor), null, `wieder draußen bei ${o.x | 0}, ${o.y | 0}`);
    }
  });

for (const d3 of [false, true])
  test(`Hauswände nehmen die Sicht, die offene Tür nicht (${d3 ? '3D' : '2D'})`, () => {
    const { FN, g, haus } = mitHaeusern(d3), { H, at } = FN.gelaende;
    const steht = (x, y) => ({ x, y, z: H(x, y), hal: 0, w: [null], i: 0 });
    let offen = 0, zu = 0;
    for (const o of haus) {
      const { x, y, u, v } = o.tuer, innen = steht(x - u * 26, y - v * 26);
      // gegenüber der Tür, und daneben vor dem festen Stück Wand
      if (g.raum.sicht(innen, steht(x + u * 40, y + v * 40))) offen++;
      const s = (u ? o.h : o.w) / 2 - 10;
      if (!g.raum.sicht(steht(innen.x + v * s, innen.y + u * s), steht(x + u * 14 + v * s, y + v * 14 + u * s))) zu++;
    }
    assert.ok(offen > haus.length * 0.9, `durch die Tür: ${offen} von ${haus.length}`);
    assert.ok(zu > haus.length * 0.9, `durch die Wand: ${zu} von ${haus.length}`);
  });

beide('Nachladen bricht erst ab, wenn der Sprint auch gemeldet wird', ({ F, FN, a, stelle, eben }) => {
  const p = eben(), lauf = () => (F.takt(a, 1 / 60), F.gang(a, 1, 0, true, false, 1 / 60));
  stelle(a, p.x, p.y, { w: [{ k: 'sturm', r: 1, m: 5 }, null, null, null, null], i: 0, puste: 5 });
  FN.schuss.lade(a);
  a.kl = { x: p.x + 20, y: p.y }; // zieht sich hoch und hält die Sprinttaste: gemeldet wird das Hochziehen
  lauf();
  lauf();
  assert.equal(F.haltung(a), 4);
  assert.ok(a.rel > 0, 'lädt weiter, wie auf dem Server');
  a.kl = null;
  lauf();
  lauf();
  assert.equal(F.haltung(a), 1);
  assert.equal(a.rel, 0, 'im Sprint nicht');
});

test('Wer im Haus baut und springt, wird nicht durch die Wand geschoben (3D)', () => {
  const { FN, g, b, haus } = mitHaeusern(true), { H, imHaus } = FN.gelaende, { teil, setze } = FN.bauen;
  g.npc = [];
  let schritte = 0;
  for (const o of haus.slice(0, 12)) {
    const z = H(o.x, o.y), { x, y } = o.tuer;
    setze(teil('rampe', o.x, o.y, z, 0));
    setze(teil('boden', o.x - 50, o.y + 40, z + 1, 0));
    for (let w = 0; w < 24; w++) {
      Object.assign(b, { x: o.x, y: o.y, z: z + 1.1, kl: null, vz: 0, gr: true, air: 0, hal: 0 });
      for (let i = 0; i < 2 * FPS && imHaus(b.x, b.y) === o; i++, schritte++) {
        const vorher = `${(b.x - o.x) | 0}, ${(b.y - o.y) | 0}, ${(b.z - z).toFixed(2)}`;
        FN.hoehe.walk3(b, Math.cos(w * 0.7 + i * 0.03), Math.sin(w * 0.7 + i * 0.03), 200, 1 / FPS, i % 40 === 9);
        const drin = imHaus(b.x, b.y) === o || Math.hypot(b.x - x, b.y - y) < 40;
        assert.ok(drin, `Haus bei ${o.x | 0}, ${o.y | 0}: von ${vorher} nach ${(b.x - o.x) | 0}, ${(b.y - o.y) | 0}`);
      }
    }
  }
  assert.ok(schritte > 5000, `${schritte} Schritte im Haus`);
});

test('Die Kamera federt nach der Landung bei jeder Bildrate gleich', () => {
  const { FN, a, stelle, eben } = feld(true), { K, kamera3, neu } = FN.kamera, p = eben();
  const nach = fps => {
    neu();
    stelle(a, p.x, p.y, { gr: false, vz: -9 });
    kamera3(1 / fps);
    let tief = 0;
    Object.assign(a, { gr: true, vz: 0 });
    for (let i = 0; i < fps * 0.5; i++) {
      kamera3(1 / fps);
      tief = Math.min(tief, K.sink);
    }
    return [tief, K.sink, K.ab, K.fov];
  };
  const soll = nach(30);
  assert.ok(soll[0] < -2, `sie sinkt ein: ${soll[0].toFixed(2)}`);
  for (const fps of [60, 144])
    nach(fps).forEach((v, i) => assert.ok(Math.abs(v - soll[i]) < 0.35, `${fps} Bilder, Wert ${i}: ${v} statt ${soll[i]}`));
});

test('Fremde und alte Einstellungen der Kamera schaden nicht', () => {
  const r = seite({ welt: 'fn', stand: { fn3: true } }), { regel, REGLER } = r.js('FN.kamera'), S = r.js('S');
  for (const [k, [von, bis, vor]] of Object.entries(REGLER)) {
    for (const f3r of [undefined, null, {}, { [k]: 'x' }, { [k]: NaN }, { [k]: null }]) {
      S.f3r = f3r;
      assert.equal(regel(k), vor, `${k}: Vorgabe`);
    }
    S.f3r = { [k]: 1e9 };
    assert.equal(regel(k), bis);
    S.f3r = { [k]: -5 };
    assert.equal(regel(k), von);
  }
});

test('Ist die Mündung verdeckt, zeigt die Kamera die Stelle an', () => {
  const { FN, g, I, a, stelle, eben } = feld(true), { K, kamera3, zielen, neu } = FN.kamera, p = eben();
  const zu = wand => {
    I.ob = [];
    I.cell = new Map();
    neu();
    stelle(a, p.x, p.y, { w: [{ k: 'sturm', r: 0, m: 30 }, null, null, null, null], i: 0 });
    Object.assign(K, { yaw: 0, pt: -0.12, seite: 1 });
    // ein Regal dicht vor der Figur: Die Kamera schaut darüber, die Kugel kommt nicht vorbei
    if (wand) FN.gelaende.join(I, Object.assign({ t: 'box', s: 'regal', x: p.x + 44, y: p.y, w: 24, h: 70, z: 0, id: 1e6 }));
    for (let i = 0; i < 30; i++) {
      kamera3(1 / 30);
      zielen(1 / 30);
    }
    return K.zu;
  };
  assert.equal(zu(false), null, 'freie Bahn');
  const ort = zu(true);
  assert.ok(ort && ort[0] - p.x > 20 && ort[0] - p.x < 70, `verdeckt bei ${ort && ort.map(Math.round)}`);
  assert.ok(g.d3);
});

test('Beim Laufen rutschen die Füße nicht, bei keiner Bildrate', () => {
  const { FN, a, stelle, eben } = feld(true), { stelle: haltung, REIHE, STAND } = FN.gelenke, { KN } = FN.koerper, p = eben();
  const D = new Float32Array(REIHE * 4), ort = i => [0, 1].map(j => D[((KN.fuss + i) * 3 + j) * 4 + 3]);
  for (const [tempo, name] of [[FN.werte.GANG.duck, 'geduckt'], [FN.werte.GANG.lauf, 'laufen'], [FN.werte.GANG.sprint, 'sprinten']])
    for (const fps of [30, 60, 144]) {
      STAND.delete(a);
      stelle(a, p.x, p.y);
      let weg = 0, vor = null;
      for (let i = 0; i < fps * 3; i++) {
        a.x += tempo / fps;
        haltung(D, 0, a, { x: a.x, y: 0, z: a.y, a: 0, pt: 0, s: 1, ho: 0 }, 1 / fps);
        const f = [ort(0), ort(1)], unten = f[0][1] < f[1][1] ? 0 : 1;
        // der untere Fuß steht am Boden: So weit rutscht er seit dem letzten Bild
        if (i > fps && vor && f[unten][1] < 3.2 && vor[unten][1] < 3.2) weg += Math.abs(f[unten][0] - vor[unten][0]);
        vor = f;
      }
      assert.ok(weg < tempo * 2 * 0.12, `${name}, ${fps} Bilder: ${weg.toFixed(0)} von ${(tempo * 2).toFixed(0)} gerutscht`);
    }
});
