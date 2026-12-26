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
    F = Object.assign({}, FN.gelaende, FN.bewegung, FN.schuss, FN.runde),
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
  g.all = g.men = [a, b];
  g.npc = [];
  /* Eine Figur hinstellen, gesund, unbewaffnet und ohne Schwung */
  const stelle = (e, x, y, mehr) =>
    Object.assign(e, { x, y, z: F.H(x, y), a: 0, pt: 0, hp: 100, sh: 0, wood: 0, air: 0, vz: 0, gr: true }, mehr, {
      wait: false, ziel: null, folgt: null, kl: null, lx: 0, ly: 0, rdy: 1e9, w: (mehr && mehr.w) || [null, null, null],
    });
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
  return { r, F, FN, g, I, a, b, stelle, spiele, eben, kante };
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

beide('Keine Kugel fliegt durch die eigene Wand', ({ F, I, a, b, stelle, spiele, eben }) => {
  const p = eben();
  const schaden = wand => {
    I.ob = [];
    I.cell = new Map();
    stelle(a, p.x, p.y, { wood: 10, bcd: 0, w: [{ k: 'sturm', r: 0, m: 30 }, null, null], i: 0 });
    stelle(b, p.x + 180, p.y);
    if (wand) {
      assert.ok(F.wall(a), 'die Wand steht');
      a.x = I.ob[0].x - 23; // dichter kommt man nicht heran
    }
    F.feuer(a, 0, 0);
    spiele(0.3);
    return [b.hp < 100, wand && I.ob[0].hp < 120];
  };
  assert.deepEqual(schaden(false), [true, false], 'ohne Wand trifft der Schuss');
  assert.deepEqual(schaden(true), [false, true], 'mit Wand trifft er nur die Wand');
});

beide('Der Stampfer schiebt nicht über Kanten und Wände', ({ F, I, a, stelle, eben, kante }) => {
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
    assert.ok(F.wall(a), 'die Wand steht');
    const wand = I.ob[0].x;
    a.x = wand - 23; // dichter kommt man nicht heran
    stoss(fps, a.x, a.y);
    assert.ok(a.x < wand, `Wand, ${fps} Bilder: ${(a.x - wand).toFixed(1)}`);
  }
});

test('Hochziehen auf einen Stein neben Wand oder Haus (3D)', () => {
  const { F, FN, I, a, stelle, eben } = feld(true), { walk3, tief3 } = FN.hoehe, p = eben(), x = p.x + 110;
  const steht = [
    ['Wand', w => ({ t: 'wall', r: 44, hp: 120, z: 0.2, x: x + Math.cos(w) * 24, y: p.y + Math.sin(w) * 24, a: w })],
    ['Haus', w => ({ t: 'house', r: 60, w: 100, h: 80, x: x + (Math.cos(w) < 0 ? -72 : 72), y: p.y + 40 * Math.sin(w) })],
  ];
  let oben = 0;
  for (const [name, ding] of steht)
    for (let w = 0; w < 24; w++)
      for (let von = 0; von < 24; von++) {
        I.ob = [];
        I.cell = new Map();
        for (const o of [{ t: 'rock', r: 24, x, y: p.y }, ding((w / 24) * TAU + 0.1)]) {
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

/* ---------- Waffen ---------- */
const GRAD = Math.PI / 180;
/* a mit der Waffe k und m Schuss in der Hand, b weit weg */
const bewaffne = ({ a, b, g, stelle, eben }, k, m, mehr) => {
  const p = eben();
  g.bul = [];
  stelle(b, p.x + 5000, p.y);
  stelle(a, p.x, p.y, { w: [{ k, r: 0, m }, null, null], i: 0, cd: 0, rel: 0, her: 9, blu: 0, hal: 0, zielt: false, ...mehr });
};
/* Dauerfeuer mit fps Bildern je Sekunde. steuer ist der Teil des Rückstoßes, den die Hand sofort ausgleicht. Ergibt den
   Blick [hoch, seit] in Grad nach jedem Bild */
const halte = ({ F, FN, g, a }, fps, sekunden, steuer = 0) => {
  const { takt, gegen } = FN.rueckstoss, blick = [0, 0], weg = [];
  delete g.stoss;
  for (let i = 0; i < Math.round(sekunden * fps); i++) {
    F.takt(a, 1 / fps);
    const stoss = takt(a.her, 1 / fps), hand = stoss.map(v => (a.m0 > 0 ? -v * steuer : 0));
    stoss.forEach((v, j) => (blick[j] += (v + hand[j]) / GRAD));
    gegen(...hand);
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
