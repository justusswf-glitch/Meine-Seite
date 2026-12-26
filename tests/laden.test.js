'use strict';
/* Lässt sich alles laden, und steht jede Datei in der Liste gemeinsam/dateien.js? Seite und Server sprechen dieselbe
   Fassung. */
const test = require('node:test');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { WURZEL, DATEIEN, INDEX, SEITE, SERVER, lies, seite, server, abdruck } = require('./werkzeug.js');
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
test('Jede Datei der Seite steht genau einmal in dateien.js, nur der Lader selbst in index.html', () => {
  const da = [...js('.'), ...['gemeinsam', 'seite', 'spiele'].flatMap(o => js(o).map(d => `${o}/${d}`))];
  assert.deepEqual([...SEITE].sort(), da.sort());
  // altbrowser.js zuerst: nur so sieht es, wenn eine der anderen fehlt
  assert.deepEqual(INDEX, ['seite/altbrowser.js', 'gemeinsam/dateien.js', 'seite/laden.js']);
  // Ohne defer holt Chrome wegen der Content-Security-Policy im Kopf ein Skript nach dem anderen
  const ohne = INDEX.filter(d => !new RegExp(`<script src="${d}\\?v=\\d+" defer>`).test(lies('index.html')));
  for (const k of ['seite', 'bf', 'fn', 'mc', 'start', 'debug'])
    for (const z of DATEIEN[k]) if (!/^[\w/]+\.js\?v=\d+( server)?$/.test(z)) ohne.push(z);
  assert.deepEqual(ohne, [], 'ohne Versionsnummer oder ohne defer');
});

/* Ohne eigenes Symbol fragt der Browser nach favicon.ico, das es nicht gibt */
test('Das Symbol im Tab steckt als eigenes SVG in index.html', () => {
  const [, adresse] = /<link\s+rel="icon"\s+type="image\/svg\+xml"\s+href="data:image\/svg\+xml,([^"]+)"/.exec(lies('index.html'));
  assert.doesNotMatch(adresse, /#/, 'nach einem rohen # wäre die Adresse zu Ende');
  const svg = decodeURIComponent(adresse).trim();
  assert.match(svg, /^<svg xmlns='http:\/\/www\.w3\.org\/2000\/svg' viewBox='0 0 32 32'>[^]+<\/svg>$/);
  assert.equal(svg.match(/fill='#[0-9a-f]{6}'/g).length, 4);
  assert.match(lies('index.html'), /img-src 'self' data:/, 'die Content-Security-Policy lässt es zu');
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

/* Fehlt der Lader selbst, lädt die Seite genau einmal neu. Bleibt es dabei, steht statt der halben Seite ein Hinweis */
test('Fehlt der Lader, lädt die Seite einmal von selbst neu, danach kommt ein Hinweis', () => {
  const notiz = new Map(),
    menu = { innerHTML: '' };
  let hinweis, knopf, rest;
  const lade = ({ fehlt, laedt = !fehlt, sprache }) => {
    const hoert = {};
    let neu = 0;
    hinweis = null;
    knopf = { focus() {} };
    rest = [{ setAttribute: a => (rest[0][a] = true) }];
    const raum = {
      window: { addEventListener: (was, f) => (hoert[was] = f) },
      location: { reload: () => neu++ },
      sessionStorage: { getItem: k => notiz.get(k), setItem: (k, v) => notiz.set(k, v), removeItem: k => notiz.delete(k) },
      localStorage: { getItem: () => sprache },
      document: {
        getElementById: () => menu,
        createElement: () => ({ style: {}, setAttribute() {}, getElementsByTagName: () => [knopf] }),
        body: { children: rest, appendChild: d => (hinweis = d.innerHTML) },
      },
    };
    vm.runInNewContext(lies('seite/altbrowser.js'), raum);
    if (fehlt) hoert.error({ target: fehlt });
    raum.ALTBROWSER.laedt = laedt;
    hoert.load();
    lade.klick = () => (knopf.onclick(), neu);
    return neu;
  };
  const lader = { fehlt: { defer: true } };
  assert.equal(lade({}), 0, 'alles da');
  assert.equal(lade({ fehlt: {}, laedt: true }), 0, 'um alle anderen Dateien kümmert sich laden.js');
  assert.equal(lade(lader), 1);
  assert.equal(hinweis, null);
  assert.equal(lade(lader), 0, 'nicht im Kreis');
  assert.match(hinweis, />Nicht alles ist angekommen<.*>Neu laden</);
  assert.ok(rest[0].inert, 'die halbe Seite dahinter ist nicht mehr bedienbar');
  assert.equal(lade.klick(), 1, 'der Knopf lädt neu');
  lade({ ...lader, sprache: 'en' });
  assert.match(hinweis, />Something didn’t load<.*>Reload</);
  assert.equal(lade({}), 0);
  assert.equal(hinweis, null);
  assert.equal(lade(lader), 1, 'nach einem guten Start wieder bereit');
  lade({ laedt: false });
  assert.match(menu.innerHTML, /startet nicht/, 'alles da, aber der Browser ist zu alt');
});

/* ---------- laden.js ---------- */
const adressen = (...k) => k.flatMap(n => DATEIEN[n].map(z => z.split(' ')[0]));
/* Nur der Lader, ohne die Seite. holt ist, was er anfordert, weiter() lässt die Uhr laufen */
function lader({ hash = '', stand = null, css = [] } = {}) {
  const l = { holt: [], uhr: [], gemeldet: 0, neu: 0 }, neu = tag => ({ tag });
  const raum = {
    ALTBROWSER: { melde: () => l.gemeldet++, zuAlt: () => (l.zuAlt = true) },
    location: { hash, reload: () => l.neu++ },
    localStorage: { getItem: () => stand },
    setTimeout: (f, ms) => l.uhr.push([ms, f]),
    document: {
      createElement: neu,
      getElementById: id => (id === 'schriften' ? (l.schriften = {}) : null),
      querySelectorAll: () => css,
      documentElement: (l.html = { dataset: {} }),
      head: { append: e => l.holt.push(e) },
    },
  };
  raum.window = raum;
  vm.runInNewContext(lies('gemeinsam/dateien.js') + lies('seite/laden.js'), raum);
  l.skripte = () => l.holt.filter(e => e.tag === 'script').map(e => e.src);
  l.vorab = () => l.holt.filter(e => e.tag === 'link').map(e => e.href);
  l.letztes = () => l.holt.filter(e => e.tag === 'script').at(-1);
  l.weiter = () => l.uhr.splice(0).map(([ms, f]) => (f(), ms));
  return l;
}

test('Beim Start kommen nur Stamm, Seite und das gewählte Spiel, zugleich geholt und nacheinander ausgeführt', () => {
  for (const [was, w] of [
    [{}, 'bf'],
    [{ stand: '{"w":"mc"}' }, 'mc'],
    [{ stand: '{"w":"mc"}', hash: '#fortnite' }, 'fn'],
    [{ stand: 'kaputt', hash: '#gibtesnicht' }, 'bf'],
    [{ stand: '{"w":"toString"}' }, 'bf'],
  ]) {
    const l = lader(was), soll = adressen('seite', w, 'start');
    assert.equal(l.html.dataset.w, w);
    assert.equal(l.schriften.media, 'all');
    assert.deepEqual(l.vorab(), soll, 'alles auf einmal angefordert');
    for (let i = 0; i < soll.length; i++) {
      assert.deepEqual(l.skripte(), soll.slice(0, i + 1), 'das nächste erst, wenn das davor lief');
      l.letztes().onload();
    }
    assert.ok(l.zuAlt, 'der Stamm lief hier nie, das ist wie in einem zu alten Browser');
    assert.equal(l.gemeldet, 0);
  }
});

test('Kommt eine Datei nicht an, wird nur sie noch einmal geholt, und erst dann kommt ein Hinweis', () => {
  const l = lader(), [erste, zweite, dritte] = adressen('seite');
  l.letztes().onload();
  l.letztes().onerror();
  assert.deepEqual(l.skripte(), [erste, zweite], 'die nächste wartet');
  l.weiter();
  assert.deepEqual(l.skripte(), [erste, zweite, zweite]);
  l.letztes().onload();
  assert.equal(l.letztes().src, dritte, 'danach geht es weiter wie immer');
  const pausen = [];
  for (let i = 0; i < 4; i++) {
    assert.equal(l.gemeldet, 0);
    l.letztes().onerror();
    pausen.push(...l.weiter());
  }
  assert.deepEqual(pausen, [300, 1000, 3000]);
  assert.equal(l.skripte().filter(s => s === dritte).length, 4);
  assert.equal(l.gemeldet, 1);
  assert.equal(l.neu, 0, 'die Seite lädt nie von selbst neu');
  // auch das Holen im Voraus wird einzeln wiederholt, ohne dass ein Hinweis kommt
  const link = l.holt.find(e => e.tag === 'link');
  link.onerror();
  l.weiter();
  assert.deepEqual([l.vorab().at(-1), l.vorab().length], [link.href, adressen('seite', 'bf', 'start').length + 1]);
});

test('Fehlt eine CSS-Datei, wird nur sie an ihrer Stelle noch einmal geholt', () => {
  const blatt = regeln => ({
    sheet: { cssRules: regeln },
    cloneNode: () => blatt([]),
    replaceWith(e) {
      this.durch = e;
    },
  });
  const da = blatt([1]), weg = blatt([]), l = lader({ css: [da, weg] });
  assert.equal(da.durch, undefined);
  assert.ok(weg.durch);
  weg.durch.onerror();
  l.weiter();
  assert.ok(weg.durch.durch, 'der zweite Versuch steht dort, wo der erste stand');
});

/* Der Wechsel auf der ganzen Seite. liste ist die Liste, die gerade auf dem Server liegt */
const warten = () => new Promise(f => setImmediate(f));
async function offen(liste = lies('gemeinsam/dateien.js')) {
  const r = seite({ welt: 'bf' }), G = r.js('globalThis');
  Object.assign(G, {
    fetch: async () => ({ ok: true, text: async () => liste }),
    location: { hash: '', reload: () => (r.neu = (r.neu || 0) + 1) },
  });
  r.menue = () => r.js('document').getElementById('menu').innerHTML;
  r.geholt = () => r.TEST.holt.filter(e => e.tagName === 'SCRIPT').map(e => e.src);
  r.welt = w => (r.js(`SEITE.start.world('${w}', true)`), warten());
  return r;
}

test('Beim Wechsel erscheint eine Ladeanzeige, danach ist das Spiel da und kommt nie ein zweites Mal', async () => {
  const r = await offen(), { ziel } = r.js('LADEN');
  assert.equal(ziel, 'bf');
  assert.equal(r.js('typeof MC'), 'undefined');
  await r.welt('mc');
  assert.match(r.menue(), /Minecraft wird geladen …/);
  assert.equal(r.js('S.w'), 'bf', 'bis dahin gilt das bisherige Spiel');
  r.hole();
  assert.equal(r.js('S.w + ST.mode + location.hash'), 'mcmenuminecraft');
  assert.ok(r.js('ST.g === GAMES.mc'));
  assert.doesNotMatch(r.menue(), /wird geladen/);
  await r.welt('bf');
  assert.equal(r.js('S.w'), 'bf');
  await r.welt('mc');
  assert.equal(r.js('S.w'), 'mc', 'jetzt sofort');
  assert.deepEqual([...r.TEST.holt], []);
  assert.deepEqual(r.TEST.fehler, []);
});

test('Wer schnell wechselt, landet nur beim letzten Ziel', async () => {
  const r = await offen();
  await r.welt('mc');
  await r.welt('fn');
  await r.welt('mc');
  assert.deepEqual(r.geholt(), [adressen('mc')[0], adressen('fn')[0]], 'jedes Spiel läuft nur einmal an');
  await r.welt('bf');
  assert.equal(r.js('S.w'), 'bf');
  r.spiel.act('start');
  const vorher = r.menue();
  assert.equal(r.ST.mode, 'play');
  r.hole();
  assert.equal(r.js('S.w + ST.mode'), 'bfplay', 'was noch ankommt, stört die Runde nicht');
  assert.equal(r.menue(), vorher);
  assert.ok(r.js("LADEN.da('mc') && LADEN.da('fn')"));
  assert.deepEqual(r.TEST.fehler, []);
});

test('Wer auf ein Spiel zeigt, holt es schon, aber nie in einer Runde und nicht im Datensparmodus', async () => {
  const r = await offen(), knopf = { dataset: { go: 'mc' }, setAttribute() {} }, holt = r.TEST.holt;
  r.js('document').querySelectorAll = q => (q === '[data-go]' ? [knopf] : []);
  r.lade('seite/start.js');
  const voraus = () => holt.filter(e => e.tagName === 'LINK').map(e => e.href);
  const menue = r.menue();
  for (const mode of ['play', 'pause', 'pick']) {
    r.ST.mode = mode;
    knopf.onpointerenter();
    knopf.onfocus();
    assert.deepEqual(voraus(), [], mode);
  }
  r.ST.mode = 'menu';
  r.js('navigator').connection = { saveData: true };
  knopf.onfocus();
  assert.deepEqual(voraus(), [], 'Datensparmodus');
  r.js('navigator').connection = { saveData: false };
  knopf.onfocus();
  knopf.onpointerenter();
  assert.deepEqual(voraus(), adressen('mc'), 'jede Datei einmal');
  await warten();
  r.hole();
  assert.ok(r.js("LADEN.da('mc')"));
  assert.equal(r.js('S.w + LADEN.ziel + ST.mode'), 'bfbfmenu', 'gewechselt wird erst mit dem Klick');
  assert.equal(r.menue(), menue, 'davon ist nichts zu sehen');
  knopf.onfocus();
  assert.deepEqual([...holt], [], 'was da ist, kommt nicht noch einmal');
  knopf.onclick();
  assert.equal(r.js('S.w'), 'mc', 'ohne Warten');
  assert.deepEqual(r.TEST.fehler, []);
});

test('Ein Klick übernimmt, was das Zeigen angefangen hat, und fehlt etwas, meldet es sich erst nach dem Klick', async () => {
  const r = await offen(), holt = r.TEST.holt, menue = r.menue();
  r.js("LADEN.voraus('mc')");
  await warten();
  const zahl = holt.length;
  await r.welt('mc');
  assert.equal(holt.length, zahl, 'nichts doppelt');
  assert.match(r.menue(), /Minecraft wird geladen …/);
  r.hole();
  assert.equal(r.js('S.w'), 'mc');
  await r.welt('bf');
  r.js("LADEN.voraus('fn')");
  await warten();
  for (let i = 0; i < 4; i++) {
    holt.splice(0).filter(e => e.tagName === 'SCRIPT').forEach(e => e.onerror());
    r.weiter(3000);
  }
  assert.equal(r.menue(), menue, 'nur gezeigt: kein Hinweis');
  await r.welt('fn');
  assert.match(r.menue(), /Fortnite wird geladen …/);
  r.hole();
  assert.equal(r.js('S.w'), 'fn', 'der Klick versucht es noch einmal');
  assert.deepEqual(r.TEST.fehler, []);
});

test('Bleibt beim Wechsel eine Datei aus, steht ein Hinweis im Menü, und „Neu laden“ holt nur, was fehlt', async () => {
  const r = await offen(), [erste, zweite] = adressen('fn'), holt = r.TEST.holt;
  await r.welt('fn');
  const nur = art => holt.splice(0).filter(e => e.tagName === 'SCRIPT').forEach(e => e[art]());
  nur('onload'); // läuft hier nicht wirklich, der Lader hält sie für da
  for (let i = 0; i < 4; i++) {
    assert.deepEqual(r.geholt(), [zweite]);
    assert.doesNotMatch(r.menue(), /Neu laden/);
    nur('onerror');
    r.weiter(3000);
  }
  assert.match(r.menue(), /Fortnite konnte nicht geladen werden.*data-act="laden">Neu laden</);
  assert.equal(r.js('S.w'), 'bf');
  r.js('LADEN.nochmal()');
  await warten();
  assert.deepEqual(r.geholt(), [zweite], `${erste} kommt nicht noch einmal`);
  assert.equal(r.neu, undefined);
});

test('Wurde die Seite inzwischen erneuert, lädt sie beim Wechsel neu, aber nie in einer Runde', async () => {
  const neuer = lies('gemeinsam/dateien.js').replace(/(kern\.js\?v=)\d+/, '$1999'), r = await offen(neuer);
  await r.welt('mc');
  assert.equal(r.neu, 1);
  assert.equal(r.js('location.hash'), 'minecraft', 'und kommt dort an, wo man hinwollte');
  assert.deepEqual(r.geholt(), [], 'alte und neue Dateien mischen sich nicht');
  const q = await offen(neuer);
  q.js("SEITE.start.world('mc', true)");
  q.js("SEITE.start.world('bf', true)");
  q.spiel.act('start');
  await warten();
  assert.equal(q.neu, undefined);
  assert.equal(q.ST.mode, 'play');
  // keine Antwort oder eine fremde Seite davor: weiter wie gewohnt
  const s = await offen('<html>Bitte im WLAN anmelden');
  await s.welt('mc');
  assert.equal(s.neu, undefined);
  assert.equal(s.geholt().length, 1);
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
