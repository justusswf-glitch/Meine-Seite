'use strict';
/* Online: zwei echte Seiten spielen über den echten Server zusammen, alles in einem Prozess und ohne Netz.
   Festgehalten werden der Stand auf dem Server, der Stand auf beiden Seiten und jede Nachricht dazwischen. */
const test = require('node:test');
const assert = require('node:assert');
const { seite, server, verbinde, abdruck, vergleiche } = require('./werkzeug.js');
const { knopf, fn, bf, mc } = require('./mensch.js');

const DT = 1 / 30;

/* Zwei Seiten melden sich über das Menü an. welt: Knopf im Minecraft-Menü (Überleben oder Kreativ) */
function treffen(spiel, stand, { saat = 1, dateien = {}, welt = {} } = {}) {
  const s = server({ saat, dateien });
  const seiten = ['Anna', 'Ben'].map((name, i) =>
    seite({ welt: spiel, saat: saat * 10 + i, stand: { ...stand, name } })
  );
  const leitung = verbinde(s, seiten);
  for (const q of seiten) {
    knopf(q, 'online');
    q.js('document').getElementById('nzN').value = q.S.name;
    knopf(q, 'nz-los', welt);
  }
  for (let i = 0; i < 5; i++) leitung.weiter(30);
  return { s, seiten, leitung };
}
function pruefe({ s, seiten }) {
  for (const r of [s, ...seiten]) assert.deepEqual(r.TEST.fehler, []);
}

/* Bis eine halbe Minute vor Schluss bekommen die Menschen auf dem Server immer wieder Leben, sonst wäre die Runde zu
   früh vorbei */
function insel({ saat, d3, team, sekunden }) {
  const t = treffen('fn', { fn3: d3, f3q: 1, fnM: team }, { saat }), { s, seiten, leitung } = t, zeilen = [];
  for (const q of seiten) knopf(q, 'nz-bereit', { an: 1 });
  for (let i = 0; i < 30 * 30 && !leitung.letzte[1].start; i++) leitung.weiter(1000 * DT);
  assert.ok(leitung.letzte[0].start && leitung.letzte[1].start, 'die Runde startet');
  const tue = seiten.map((q, i) => fn.steuere(q, saat + i, d3, true));
  for (let i = 0; i <= sekunden * 30; i++) {
    const g = s.js('FN.g'),
      aus = seiten.every(q => q.ST.mode === 'over');
    if (i % 300 === 0 || aus) {
      const blick = seiten.map(q => `${fn.kurz(q.js('FN.g'))} ${abdruck(fn.stand(q.js('FN.g')))}`).join(' / ');
      zeilen.push(
        `${String((i / 30) | 0).padStart(3)} s Server ${abdruck(fn.stand(g))} | ${blick} | Nachrichten ${leitung.netz()}`
      );
    }
    if (aus) break;
    if (i < (sekunden - 30) * 30) for (const e of g.all) if (e.mensch && !e.dead) e.hp = Math.max(e.hp, 80);
    seiten.forEach((q, n) => {
      if (q.ST.mode === 'play') {
        tue[n](q.js('FN.g'), i);
        q.spiel.update(DT);
      }
    });
    leitung.weiter(1000 * DT);
  }
  pruefe(t);
  return zeilen;
}
test('Online: Letzte Insel in 2D, zwei allein', () =>
  vergleiche('online-fn-2d', insel({ saat: 31, d3: false, team: 1, sekunden: 90 })));
test('Online: Letzte Insel in 2D im Squad', () =>
  vergleiche('online-fn-2d-squad', insel({ saat: 33, d3: false, team: 4, sekunden: 90 })));
test('Online: Letzte Insel in 3D im Duo', () =>
  vergleiche('online-fn-3d', insel({ saat: 32, d3: true, team: 2, sekunden: 90 })));

test('Online: der Gleitflug kommt auch bei langsamer Leitung ohne Korrekturen aus (3D)', () => {
  const t = treffen('fn', { fn3: true, f3q: 1, fnM: 1 }, { saat: 70 }), { s, seiten, leitung } = t;
  for (const q of seiten) knopf(q, 'nz-bereit', { an: 1 });
  for (let i = 0; i < 30 * 30 && !leitung.letzte[1].start; i++) leitung.weiter(1000 * DT);
  // jede Meldung ist 150 bis 210 ms unterwegs, in fester Reihenfolge
  const text = s.dienst.text.bind(s.dienst), post = s.TEST.post, push = post.push.bind(post), weg = [];
  let zeit = 0, zurueck = 0;
  s.dienst.text = (id, m) => weg.push([zeit + 150 + ((weg.length * 37) % 60), id, m]);
  post.push = x => {
    if (String(x[1]).startsWith('["zurueck"')) zurueck++;
    return push(x);
  };
  const tue = seiten.map((q, i) => fn.steuere(q, 7 + i, true, true)), g = s.js('FN').g;
  const fliegt = () => g.all.some(e => e.mensch && (e.wait || e.air > 0));
  let i = 0;
  for (; i < 60 / DT && fliegt(); i++) {
    seiten.forEach((q, n) => {
      if (q.ST.mode !== 'play') return;
      tue[n](q.js('FN.g'), i);
      q.spiel.update(DT);
    });
    leitung.weiter(1000 * DT);
    zeit += 1000 * DT;
    while (weg.length && weg[0][0] <= zeit) text(...weg.shift().slice(1));
  }
  assert.ok(i > 5 / DT && !fliegt(), 'beide sind geflogen und gelandet');
  assert.ok(zurueck <= 10, `${zurueck} Korrekturen`);
});

/* Eine laufende Runde. Anna steht mit zwei Waffen auf freier Fläche und meldet nur, was der Test schickt */
function gelandet(d3, mehr) {
  const t = treffen('fn', { fn3: d3, f3q: 1, fnM: 1, ...mehr }, { saat: 31 }), { s, seiten, leitung } = t;
  for (const q of seiten) knopf(q, 'nz-bereit', { an: 1 });
  for (let i = 0; i < 30 * 30 && !leitung.letzte[1].start; i++) leitung.weiter(1000 * DT);
  const { g, gelaende: G } = s.js('FN'), e = g.all.find(p => p.n === 'Anna');
  const frei = (x, y) => G.inside(x, y, 0.95) && !G.at(x, y).some(o => G.hitBox(o, x, y, 16)),
    stelle = (x, y) => Object.assign(e, { x, y, z: G.H(x, y) });
  Object.assign(e, { wait: false, air: 0, w: [{ k: 'schrot', r: 1, m: 5 }, { k: 'sturm', r: 1, m: 25 }, null, null, null] });
  for (let i = 0; i < 1e4 && !frei(e.x, e.y); i++) stelle((i % 100) * 50 - 2500, ((i / 100) | 0) * 50 - 2500);
  assert.ok(frei(e.x, e.y));
  const ort = (x, y) => (d3 ? [x, y, G.H(x, y) * 100, 0, 0] : [x, y, 0]).map(Math.round);
  const sag = (art, x, y, ...m) => {
    seiten[0].js('Netz').sag([art, ...ort(x, y), ...m]);
    leitung.weiter(100);
  };
  return { ...t, g, e, d3, frei, stelle, sag };
}
/* Derselbe Test in 2D und in 3D */
const beide = (name, tue) => {
  for (const d3 of [false, true]) test(`Online: ${name} (${d3 ? '3D' : '2D'})`, () => tue(gelandet(d3)));
};

beide('Wer die Waffe wechselt, fliegt nicht raus', t => {
  const { e, sag, leitung } = t;
  // Der Server hat noch die Schrotflinte, der Browser schießt schon mit dem Sturmgewehr
  for (let i = 0; i < 12; i++) sag('f', e.x, e.y, 0, 1, 0, 0);
  assert.ok(!e.weg, 'die Verbindung hält');
  assert.equal(e.w[0].m, 5, 'geschossen hat er nicht');
  // der Browser bekommt den echten Stand
  assert.deepEqual(leitung.letzte[0].waf, ['waf', -1, [[2, 1, 5], [1, 1, 25], 0, 0, 0], 0]);
  pruefe(t);
});

beide('Beim Aufheben zählt der Schuss von unterwegs, danach haben beide dieselbe Waffe in der Hand', t => {
  const { s, g, e, sag, seiten, leitung } = t, { WK } = s.js('FN').werte, F = seiten[0].js('FN'), p = F.g.p;
  const lege = (k, r) => {
    g.I.items.push({ id: 1e6 + r, x: e.x, y: e.y, z: 0, k: 'w', w: { k, r, m: s.js('FN').werte.WP[k].mag } });
    s.weiter(100); // der Server hebt auf, der Browser weiß es noch nicht
  };
  const schiesst = k => {
    e.cd = Math.min(e.cd, 0.05); // so viel zu früh ist erlaubt
    e.her = 9;
    sag('f', e.x, e.y, 0, WK.indexOf(k), 60, 0);
    return e.her < 1;
  };
  for (const i of [2, 3, 4]) e.w[i] = { k: 'pistole', r: 5, m: 12 }; // kein Platz mehr frei
  seiten[0].js('Netz').sag(['i', 1]);
  leitung.weiter(400);
  p.w = e.w.map(w => w && { ...w });
  p.i = 1;
  // dieselbe Waffe, nur besser: die Abklingzeit des letzten Schusses wird nicht länger
  e.cd = 0.05;
  lege('sturm', 3);
  assert.equal(e.w[1].r, 3);
  assert.ok(e.cd <= 0.05, 'kein Wechsel von allein');
  assert.ok(schiesst('sturm'), 'der Schuss zählt');
  leitung.weiter(100);
  p.cd = 1; // eben geschossen, und dann kommt die bessere an
  lege('sturm', 4);
  leitung.weiter(0);
  assert.equal(p.w[1].r, 4);
  assert.ok(p.cd > 0.8, 'auch im Browser bleibt die Abklingzeit');
  // Schüsse von unterwegs gehen nicht vom neuen Magazin ab, das meldet der Browser ja voll. Danach schon
  e.cd = 0;
  g.I.items.push({ id: 2e6, x: e.x, y: e.y, z: 0, k: 'w', w: { k: 'sturm', r: 5, m: 25 } });
  s.weiter(100);
  assert.deepEqual([e.w[1].r, e.w[1].m], [5, 25]);
  const schuss = () => ((e.cd = 0), sag('f', e.x, e.y, 0, WK.indexOf('sturm'), 60, 0), e.w[1].m);
  const ort = t.d3 ? [e.x, e.y, e.z * 100, 0, 0] : [e.x, e.y, 0];
  seiten[0].js('Netz').sag(['f', ...ort.map(Math.round), 0, WK.indexOf('sturm'), 60, 0]);
  assert.equal(e.w[1].m, 25, 'der Schuss von unterwegs');
  leitung.weiter(100);
  leitung.weiter(100);
  assert.equal(p.w[1].m, 25);
  assert.equal(schuss(), 24, 'ab jetzt zählt jeder');
  // etwas Goldenes will in die Hand, gleichzeitig wechselt Anna selbst
  e.w[4] = null;
  lege('fern', 5);
  assert.equal(e.i, 1, 'der Server wartet auf den Browser');
  F.schuss.wechsle(p, 0);
  seiten[0].js('Netz').sag(['i', 0]);
  leitung.weiter(100);
  leitung.weiter(100);
  assert.equal(p.w[p.i].k, 'fern', 'der Browser nimmt sie');
  assert.equal(e.i, p.i, 'und der Server weiß es');
  // geschummelt: gleich nach dem Wechsel, oder mit der Waffe von vorher
  const m = e.w.map(w => w && w.m);
  e.cd = 0.2;
  sag('f', e.x, e.y, 0, WK.indexOf('fern'), 0, 0);
  e.cd = 0;
  sag('f', e.x, e.y, 0, WK.indexOf('sturm'), 60, 0);
  assert.deepEqual(e.w.map(w => w && w.m), m, 'beides zählt nicht');
  pruefe(t);
});

beide('Hebt man Heilung auf und verbraucht gerade die letzte, haben beide dieselbe Waffe in der Hand', t => {
  const { s, g, e, seiten, leitung } = t, F = seiten[0].js('FN'), p = F.g.p, w = () => ({ k: 'verband', r: 0, m: 1 });
  leitung.weiter(400);
  Object.assign(e, { w: [{ k: 'sturm', r: 1, m: 9 }, w(), null, null, null], i: 1, iv: 1, wahl: null });
  Object.assign(p, { w: [{ k: 'sturm', r: 1, m: 9 }, w(), null, null, null], i: 1, dead: false, down: false });
  g.I.items.push({ id: 1e6, x: e.x, y: e.y, z: 0, k: 'w', w: w() });
  s.weiter(100); // der Server hebt auf, der Browser weiß es noch nicht
  assert.equal(e.w[1].m, 2);
  F.schuss.geladen(p); // und ist mit seinem letzten Verband fertig
  assert.equal(p.i, 0, 'der Browser nimmt die Waffe');
  leitung.weiter(100);
  leitung.weiter(100);
  assert.equal(p.w[1].k, 'verband', 'der neue ist angekommen');
  assert.equal(e.i, p.i, 'der Server kennt die Waffe');
  pruefe(t);
});

test('Online: Wer auf einem Eck aus drei Wänden landet, kommt wieder heraus (2D)', () => {
  const t = gelandet(false), { s, g, e, leitung, seiten } = t, { teil, setze } = s.js('FN').bauen, q = seiten[0];
  const p = q.js('FN').g.p, { post } = s.TEST, push = post.push.bind(post), { x, y, z } = e;
  let zurueck = 0;
  post.push = m => {
    if (String(m[1]).startsWith('["zurueck"')) zurueck++;
    return push(m);
  };
  for (const [u, v, d] of [[0, -64, 0], [0, 64, 0], [64, 0, 1]]) setze(teil('wall', x + u, y + v, z, d));
  leitung.weiter(500);
  g.mode = 'run';
  q.js('FN').g.mode = 'run';
  // oben von der Rampe getreten: beide sehen sie auf dem Eck
  Object.assign(e, { x: x + 1, y });
  Object.assign(p, { x: x + 1, y, z, air: 0, wait: false });
  for (let i = 0; i < 60; i++) {
    q.ST.keys.add('KeyD');
    q.spiel.update(DT);
    leitung.weiter(1000 * DT);
  }
  assert.ok(zurueck <= 2, `${zurueck} Korrekturen`);
  assert.ok(Math.hypot(p.x - e.x, p.y - e.y) < 20, 'beide sehen sie am selben Ort');
  assert.ok(Math.hypot(e.x - x, e.y - y) > 40, `sie kommt weiter: ${Math.hypot(e.x - x, e.y - y) | 0}`);
  const { at, hitBox } = s.js('FN').gelaende;
  assert.ok(!at(e.x, e.y).some(o => o.t === 'wall' && hitBox(o, e.x, e.y, 13)), 'und steht in keiner Wand');
});

test('Online: Wer unter einer niedrigen Platte hüpft, landet nicht obendrauf (3D)', () => {
  const t = gelandet(true), { s, e, leitung, seiten } = t, { teil, setze } = s.js('FN').bauen, z = s.js('FN').hoehe.boden(e.x, e.y, e.z);
  setze(teil('boden', e.x, e.y, z + 0.35, 0));
  leitung.letzte[0].zurueck = null;
  for (const hoch of [0, 0.06, 0.12, 0.12, 0.06, 0]) {
    seiten[0].js('Netz').sag(['p', Math.round(e.x), Math.round(e.y), Math.round((z + hoch) * 100), 0, 0, 0]);
    leitung.weiter(100);
    assert.ok(Math.abs(e.z - z - hoch) < 0.02, `bei ${hoch}: ${(e.z - z).toFixed(2)}`);
  }
  assert.equal(leitung.letzte[0].zurueck, null, 'keine Korrektur');
});

beide('Schüsse: jede echte Streuung zählt, jede erfundene nicht', t => {
  const { s, e, sag, seiten, leitung } = t, { WK, WP, STREU: Z } = s.js('FN').werte;
  const zaehlt = (k, q) => {
    e.w[0] = { k, r: 1, m: 3 };
    Object.assign(e, { i: 0, iv: 0, cd: 0, rel: 0 });
    sag('f', e.x, e.y, 0, WK.indexOf(k), Math.round(q * 1000), 6283);
    return e.w[0].m === 2;
  };
  for (const k of Object.keys(WP)) {
    const { spr, p } = WP[k], eng = p ? spr * Z.ziel * Z.duck * Z.steht : 0, weit = spr * (1 + Z.mehr) * Z.luft;
    assert.ok(zaehlt(k, eng), `${k}, so eng wie möglich`);
    assert.ok(zaehlt(k, weit), `${k}, so weit wie möglich`);
    assert.ok(!zaehlt(k, weit + 0.002), `${k}, zu weit`);
    if (p) assert.ok(!zaehlt(k, 0), `${k}, alle Kugeln auf einem Punkt`);
  }
  // mit zwei Wechseln kommt niemand um die Abklingzeit herum
  Object.assign(e, { w: [{ k: 'fern', r: 1, m: 3 }, { k: 'sturm', r: 1, m: 25 }, null, null, null], cd: 0, rel: 0 });
  sag('f', e.x, e.y, 0, 3, 0, 0);
  for (const i of [1, 0]) seiten[0].js('Netz').sag(['i', i]);
  leitung.weiter(300);
  sag('f', e.x, e.y, 0, 3, 0, 0);
  assert.equal(e.w[0].m, 2, 'der zweite Schuss kam zu früh');
  leitung.weiter(1000);
  sag('f', e.x, e.y, 0, 3, 0, 0);
  assert.equal(e.w[0].m, 1, 'jetzt geht es');
  pruefe(t);
});

beide('Der Server baut nur im Raster, in Reichweite und mit Holz', t => {
  const { s, g, e, seiten, leitung } = t, F = s.js('FN'), { teil, plan } = F.bauen, { BAU, FELD, STOCK } = F.werte;
  const baue = q => {
    const n = g.I.ob.length;
    Object.assign(e, { bcd: 0 });
    seiten[0].js('Netz').sag(['w', Object.keys(BAU).indexOf(q.t), (q.x * 2) / FELD, (q.y * 2) / FELD, q.z0, q.d]);
    leitung.weiter(100);
    return g.I.ob.length - n;
  };
  F.g = g;
  g.I.ob.filter(o => Math.hypot(o.x - e.x, o.y - e.y) < 700).forEach(o => F.gelaende.del(g.I, o));
  Object.assign(e, { wood: 0, a: 0 });
  const q = plan(e, 'wall'), da = o => seiten.map(x => x.js('FN').g.I.ob.some(p => p.id === o.id && p.t === o.t && p.x === o.x));
  assert.equal(baue(q), 0, 'ohne Holz');
  e.wood = 30;
  assert.equal(baue({ ...q, x: q.x + 4 * FELD }), 0, 'zu weit weg');
  assert.equal(baue({ ...q, z0: q.z0 + 3 * STOCK }), 0, 'zu hoch');
  assert.equal(baue(q), 1, 'die Wand steht');
  assert.deepEqual(da(g.I.ob.at(-1)), [true, true], 'und beide Seiten sehen sie');
  assert.equal(baue(q), 0, 'nicht zweimal an derselben Stelle');
  assert.equal(baue(plan(e, 'rampe')), 1, 'eine Rampe geht auch');
  assert.equal(e.wood, 10);
  F.bauen.bruch(g.I.ob.at(-2));
  leitung.weiter(100);
  assert.deepEqual(da(q), [false, false]);
  for (let i = 0; i < 9; i++) assert.equal(baue({ ...q, x: q.x + FELD / 2 }), 0);
  assert.ok(e.weg, 'neben dem Raster baut kein echter Browser');
  assert.deepEqual(s.TEST.fehler, []);
});

beide('Heilung rechnet der Server, mit den Zeiten aus der Tabelle', t => {
  const { s, e, seiten, leitung } = t, { HEIL } = s.js('FN').werte;
  Object.assign(e, { sh: 0, hp: 100, i: 0, iv: 0, rel: 0, w: [{ k: 'gross', r: 0, m: 1 }, { k: 'sturm', r: 1, m: 25 }, null, null, null] });
  const netz = seiten[0].js('Netz');
  netz.sag(['v']);
  leitung.weiter(HEIL.gross.zeit * 1000 - 300);
  assert.equal(e.sh, 0);
  for (let i = 0; i < 10; i++) netz.sag(['v']); // öfter drücken macht es nicht schneller
  leitung.weiter(600);
  assert.deepEqual([e.sh, e.w[0], e.i], [50, null, 1]);
  assert.deepEqual(leitung.letzte[0].waf, ['waf', 1, [0, [1, 1, 25], 0, 0, 0]]);
  pruefe(t);
});

test('Online: Mit und ohne Bauen gibt es getrennte Warteräume, ohne Bauen baut niemand', () => {
  const t = gelandet(true, { fnB: false }), { s, g, e, seiten, leitung } = t, F = s.js('FN');
  assert.deepEqual([g.bau, seiten[0].js('FN').g.bau, e.zs], [false, false, 50]);
  assert.equal(s.js('SV.fn_warteraum').runden.size, 1);
  F.g = g;
  Object.assign(e, { wood: 100, bcd: 0 });
  const q = F.bauen.plan(e, 'boden'), { FELD } = F.werte, n = g.I.ob.length;
  seiten[0].js('Netz').sag(['w', 2, (q.x * 2) / FELD, (q.y * 2) / FELD, q.z0, 0]);
  leitung.weiter(100);
  assert.equal(g.I.ob.length, n);
  pruefe(t);
});

beide('Niemand geht quer durch ein Haus', t => {
  const { g, e, frei, stelle, sag } = t;
  let n = 0;
  for (const o of g.I.ob.filter(o => o.t === 'house')) {
    const links = o.x - o.w / 2 - 17, rechts = o.x + o.w / 2 + 17;
    if (rechts - links > 190 || !frei(links, o.y) || !frei(rechts, o.y)) continue;
    n++;
    stelle(links, o.y);
    for (let i = 0; i < 8; i++) sag('p', links, o.y, 0); // so lange stehen, dass die Strecke allein erlaubt wäre
    assert.ok(Math.abs(e.x - links) < 1, 'davor stehen geht');
    sag('p', rechts, o.y, 0);
    assert.ok(e.x < o.x, `durch das Haus bei ${Math.round(o.x)}/${Math.round(o.y)}`);
  }
  assert.ok(n > 2, 'genug Häuser geprüft');
  pruefe(t);
});

test('Online: Neben einer Kante steht niemand in der Luft (3D)', () => {
  const t = gelandet(true), { s, e, frei, stelle, seiten, leitung } = t;
  const G = s.js('FN').gelaende, netz = seiten[0].js('Netz');
  let k; // links eine Stufe tiefer, sonst ist ringsum nichts
  for (let i = 0; i < 3e5 && !k; i++) {
    const q = 8 * Math.sqrt(i), x = Math.round(Math.cos(i * 2.399) * q), y = Math.round(Math.sin(i * 2.399) * q);
    const u = G.H(x - 1, y), o = G.H(x + 1, y);
    if (o - u > 0.9 && [4, 12, 20, 28].every(d => G.H(x - d, y) === u && G.H(x + d, y) === o && frei(x - d, y)))
      k = { x, y, u, o };
  }
  const melde = (x, z) => {
    netz.sag(['p', x, k.y, Math.round(z * 100), 0, 0, 0]);
    leitung.weiter(50);
  };
  for (const hoch of [0, 0.1, 0.2]) {
    stelle(k.x + 4, k.y);
    for (let i = 0; i < 10; i++) melde(k.x + 4, k.o);
    assert.equal(e.z, k.o, 'auf der Kante stehen geht');
    for (let i = 0; i < 40; i++) melde(k.x - 2, k.o + hoch);
    assert.ok(e.z < k.o - 0.5, `nach zwei Sekunden noch ${(e.z - k.u).toFixed(2)} über dem Boden`);
  }
  pruefe(t);
});

test('Online: Battlefront im Trupp', () => {
  const t = treffen('bf', { bfK: 1, bfF: 3 }, { saat: 41 }),
    { s, seiten, leitung } = t,
    [anna, ben] = seiten,
    zeilen = [];
  knopf(anna, 'kg');
  leitung.weiter(30);
  knopf(ben, 'kb', { c: leitung.letzte[0].trupp[1].c });
  leitung.weiter(30);
  for (const q of seiten) knopf(q, 'kr', { an: 1 });
  for (let i = 0; i < 30 * 30 && !leitung.letzte[1].start; i++) leitung.weiter(1000 * DT);
  assert.ok(leitung.letzte[0].start && leitung.letzte[1].start, 'die Runde startet');
  for (let i = 0; i <= 210 * 30; i++) {
    const g = s.js('BF.g'),
      aus = seiten.every(q => q.ST.mode === 'over');
    if (i % 300 === 0 || aus) {
      const blick = seiten.map(q => abdruck(bf.stand(q.js('BF.g')))).join(' ');
      zeilen.push(
        `${String((i / 30) | 0).padStart(3)} s ${bf.kurz(g)} ${abdruck(bf.stand(g))} | Seiten ${blick}` +
          ` | Nachrichten ${leitung.netz()}`
      );
    }
    if (aus) break;
    if (g.hp < 60 && i < 150 * 30) g.hp = 60;
    for (const q of seiten) {
      if (q.ST.mode === 'pick') {
        if (i % 20 === 0) q.spiel.pickKey('Digit' + (1 + ((i / 20) % 3)));
      } else if (q.ST.mode === 'play') bf.schuetze(q, q.js('BF.g'), i);
      if (q.ST.mode === 'play') q.spiel.update(DT);
      else q.spiel.idle(DT);
    }
    leitung.weiter(1000 * DT);
  }
  pruefe(t);
  vergleiche('online-bf', zeilen);
});

function tiefbau(k, saat, sekunden) {
  const t = treffen('mc', {}, { saat, welt: { w: k } }), { s, seiten, leitung } = t, zeilen = [];
  assert.ok(leitung.letzte[0].welt && leitung.letzte[1].welt, 'beide sind in der Welt');
  const tue = seiten.map((q, i) => mc.steuere(q, saat + i));
  for (let i = 0; i <= sekunden * 30; i++) {
    if (i % 300 === 0) {
      const gebaut = abdruck(
        Object.keys(s.TEST.dateien)
          .sort()
          .map(n => [n, s.TEST.dateien[n]])
      );
      zeilen.push(
        `${String(i / 30).padStart(3)} s ${seiten.map(q => `${mc.kurz(q.js('MC.g'))} ${abdruck(mc.stand(q))}`).join(' / ')}` +
          ` | gespeichert ${gebaut} | Nachrichten ${leitung.netz()}`
      );
    }
    seiten.forEach((q, n) => {
      const g = q.js('MC.g');
      assert.ok(g.on, 'die Verbindung hält');
      tue[n](g, i);
      // oben hinaus: der Server nimmt nur Höhen bis -40 an
      if (g.p.y < 0) {
        q.ST.keys.delete('Space');
        q.ST.keys.add('KeyS');
      }
      if (q.ST.mode !== 'play') q.js('setMode')('play');
      q.spiel.update(DT);
    });
    leitung.weiter(1000 * DT);
    if (i % 60 === 0) s.dienst.pflege();
  }
  s.dienst.ende();
  pruefe(t);
  zeilen.push(
    `Dateien: ${Object.keys(s.TEST.dateien)
      .sort()
      .map(n => n + ' ' + abdruck(s.TEST.dateien[n]))
      .join(', ')}`
  );
  return zeilen;
}
test('Online: Minecraft-Überlebenswelt zu zweit', () => vergleiche('online-mc-ueberleben', tiefbau('u', 51, 60)));
test('Online: Minecraft-Kreativwelt zu zweit', () => vergleiche('online-mc-kreativ', tiefbau('k', 52, 60)));
