'use strict';
/* Lässt sich alles laden, und steht jede Datei in der Liste gemeinsam/dateien.js? Seite und Server sprechen dieselbe
   Fassung. */
const test = require('node:test');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { WURZEL, DATEIEN, SEITE, SERVER, lies, seite, server, abdruck } = require('./werkzeug.js');
const { knopf, fn } = require('./mensch.js');

for (const [welt, name] of [['bf', 'Battlefront'], ['fn', 'Letzte Insel'], ['mc', 'Minecraft']])
  test(`Die Seite lädt und zeigt das Menü von ${name}`, () => {
    const r = seite({ welt });
    r.weiter(500);
    assert.deepEqual(r.TEST.fehler, []);
    assert.match(r.js('document').getElementById('menu').innerHTML, /<h2>/);
  });

test('Der Server lädt ohne Bild, Ton und Seite und meldet sich', () => {
  const r = server(), { v, ...spieler } = JSON.parse(r.dienst.status());
  assert.deepEqual(r.TEST.fehler, []);
  assert.deepEqual(spieler, { fn: 0, f3: 0, mc: 0, bf: 0 });
  assert.equal(v, seite().js('FASSUNG'), 'Seite und Server haben dieselbe Fassung');
});

const js = ordner =>
  fs
    .readdirSync(path.join(WURZEL, ordner), { recursive: ordner === 'spiele' })
    .filter(d => d.endsWith('.js'))
    .sort();
test('index.html lädt jede Datei der Seite genau einmal', () => {
  const da = [...js('.'), ...['gemeinsam', 'seite', 'spiele'].flatMap(o => js(o).map(d => `${o}/${d}`))];
  assert.deepEqual([...SEITE].sort(), da.filter(d => d !== 'gemeinsam/dateien.js').sort());
  // Ohne defer holt Chrome wegen der Content-Security-Policy im Kopf ein Skript nach dem anderen
  const ohne = SEITE.filter(d => !new RegExp(`<script src="${d}\\?v=\\d+" defer>`).test(lies('index.html')));
  assert.deepEqual(ohne, [], 'ohne Versionsnummer oder ohne defer');
});

/* Bei gleichem Gewicht gewinnt die spätere Regel, darum zählt die Reihenfolge */
test('index.html lädt alle Dateien aus stil/ in der richtigen Reihenfolge', () => {
  const da = [...lies('index.html').matchAll(/href="stil\/(\w+)\.css\?v=\d+"/g)].map(m => m[1]);
  assert.deepEqual(da, ['gemeinsam', 'bf', 'fn', 'mc', 'seite']);
  assert.deepEqual(fs.readdirSync(path.join(WURZEL, 'stil')).sort(), da.map(d => d + '.css').sort());
});

test('Der Server lädt jede Datei aus server/, der Rest stammt von der Seite', () => {
  const eigene = SERVER.filter(d => d.startsWith('server/'));
  assert.deepEqual(eigene.map(d => path.basename(d)).sort(), js('server'));
  assert.deepEqual(SERVER.filter(d => !eigene.includes(d) && !SEITE.includes(d)), []);
  assert.equal(SERVER[0], 'server/umgebung.js', 'ohne sie fehlt allen anderen der Browser');
});

test('einrichten.sh findet genau die Dateien, die der Server lädt', () => {
  const suche = /sed -n "(.+?)" "\$QUELLE\/\.\.\/gemeinsam\/dateien\.js"/.exec(lies('server/einrichten.sh'))[1];
  const gefunden = execFileSync('sed', ['-n', suche, path.join(WURZEL, 'gemeinsam/dateien.js')], { encoding: 'utf8' });
  assert.deepEqual(gefunden.trim().split('\n'), [...SERVER]);
});

/* Kommt eine Datei nicht an, lädt die Seite genau einmal neu. Bleibt es dabei, steht statt der halben Seite ein Hinweis */
test('Fehlt eine Datei, lädt die Seite einmal von selbst neu, danach kommt ein Hinweis', () => {
  assert.equal(SEITE[0], 'seite/altbrowser.js', 'nur als erste Datei sieht sie jede fehlende');
  const notiz = new Map(),
    menu = { innerHTML: '' };
  let hinweis, knopf, rest;
  const lade = ({ js, css, an = true, sprache }) => {
    const hoert = {};
    let neu = 0;
    hinweis = null;
    knopf = { focus() {} };
    rest = [{ setAttribute: a => (rest[0][a] = true) }];
    vm.runInNewContext(lies('seite/altbrowser.js'), {
      window: { addEventListener: (was, f) => (hoert[was] = f) },
      location: { origin: 'https://x.de', reload: () => neu++ },
      sessionStorage: { getItem: k => notiz.get(k), setItem: (k, v) => notiz.set(k, v), removeItem: k => notiz.delete(k) },
      localStorage: { getItem: () => sprache },
      document: {
        querySelectorAll: () => [{ sheet: { cssRules: css ? [] : [1] } }],
        getElementById: () => menu,
        createElement: () => ({ style: {}, setAttribute() {}, getElementsByTagName: () => [knopf] }),
        body: { children: rest, appendChild: d => (hinweis = d.innerHTML) },
      },
      ST: { g: an },
    });
    if (js) hoert.error({ target: { src: js } });
    hoert.load();
    lade.klick = () => (knopf.onclick(), neu);
    return neu;
  };
  const eigene = { js: 'https://x.de/spiele/mc/licht.js?v=1' };
  assert.equal(lade({}), 0, 'alles da');
  assert.equal(lade({ js: 'https://anders.de/x.js' }), 0, 'fremde Datei');
  assert.equal(lade(eigene), 1);
  assert.equal(hinweis, null);
  assert.equal(lade(eigene), 0, 'nicht im Kreis');
  assert.match(hinweis, />Nicht alles ist angekommen<.*>Neu laden</);
  assert.ok(rest[0].inert, 'die halbe Seite dahinter ist nicht mehr bedienbar');
  assert.equal(lade.klick(), 1, 'der Knopf lädt neu');
  lade({ ...eigene, sprache: 'en' });
  assert.match(hinweis, />Something didn’t load<.*>Reload</);
  assert.equal(lade({}), 0);
  assert.equal(hinweis, null);
  assert.equal(lade({ css: true }), 1, 'nach einem guten Start wieder bereit, auch für CSS');
  lade({ an: false });
  assert.match(menu.innerHTML, /startet nicht/, 'alles da, aber der Browser ist zu alt');
});

const gleich = (a, b, spiel) => Math.abs(a - b) <= spiel * Math.max(1, Math.abs(b));
/* fest.js ersetzt die Rechenfunktionen, damit Node und der Server auf dem Mac gleich rechnen. Sie müssen trotzdem
   stimmen */
test('Die Rechenfunktionen der Tests stimmen mit den echten überein', () => {
  const M = server().js('Math'),
    proben = Array.from({ length: 2000 }, (_, i) => (i - 1000) * 0.0137 + 0.001);
  for (const f of ['sin', 'cos', 'tan', 'atan', 'exp', 'tanh', 'cbrt'])
    for (const x of proben) assert.ok(gleich(M[f](x), Math[f](x), 1e-11), `${f}(${x})`);
  for (const f of ['log', 'log2', 'log10', 'sqrt'])
    for (const x of proben.slice(1000)) assert.ok(gleich(M[f](x), Math[f](x), 1e-12), `${f}(${x})`);
  for (const x of proben) {
    assert.ok(Math.abs(M.atan2(x, 0.7 - x) - Math.atan2(x, 0.7 - x)) < 1e-12, `atan2(${x})`);
    assert.ok(Math.abs(M.pow(Math.abs(x), 1.7) - Math.abs(x) ** 1.7) < 1e-9, `pow(${x})`);
  }
  assert.ok([M.atan2(NaN, 1), M.asin(2), M.acos(NaN), M.log(-1)].every(Number.isNaN));
});

test('Fehlt eine 3D-Datei, läuft „Letzte Insel“ in 2D wie immer', () => {
  const spiele = fehlt => {
    const r = seite({ welt: 'fn', stand: { fn3: true }, fehlt }), menue = r.spiel.menu();
    knopf(r, 'start');
    const g = r.js('FN').g;
    for (let i = 0; i < 90; i++) r.spiel.update(1 / 30);
    r.spiel.draw(r.ST.c);
    return { drei: /data-act="fn3"/.test(menue), rest: menue.length, stand: abdruck(fn.stand(g)) };
  };
  const dateien = SEITE.filter(d => d.startsWith('spiele/fn/3d/'));
  assert.ok(dateien.length > 5);
  const soll = spiele(dateien[0]);
  assert.equal(soll.drei, false, 'ohne 3D auch kein Knopf dafür');
  assert.ok(spiele().drei, 'mit allen Dateien gibt es ihn');
  for (const d of dateien) assert.deepEqual(spiele(d), soll, d);
});
