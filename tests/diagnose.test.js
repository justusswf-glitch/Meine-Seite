'use strict';
/* Fehlermeldung (gemeinsam/fehler.js) und Diagnose (seite/diagnose.js, nur mit ?debug). Nichts vom Konto darf in den
   Bericht, und ohne ?debug darf nichts davon da sein. Kein Fehler darf still verschwinden. */
const test = require('node:test');
const assert = require('node:assert');
const { SEITE, SERVER, lies, seite } = require('./werkzeug.js');

function mitDebug(welt, suche = '?debug') {
  const r = seite({ welt, suche, dazu: ['bf', 'fn', 'mc'].filter(w => w !== welt) });
  r.js(`document.querySelector = () => ({ src: 'gemeinsam/dateien.js?v=9' });
    $('stage').className = '';
    var getSelection = () => ({ isCollapsed: true });`);
  r.bericht = () => r.js('SEITE.diagnose.bericht()');
  return r;
}
const START = { bf: 'play()', fn: 'play()', mc: "MC.speicher.frisch('überleben', 'Geheimwelt', 77), play()" };

test('Ohne ?debug wird die Diagnose weder geladen noch läuft etwas davon', () => {
  const r = seite();
  assert.equal(r.js('SEITE.diagnose'), undefined);
  assert.match(String(r.js('play')), /^function play\(/);
  assert.match(String(r.js('setMode')), /^function setMode\(/);
  assert.equal(seite({ suche: '?debugger=1' }).js('SEITE.diagnose'), undefined);
});

test('Mit ?debug stehen Bildrate, Zustand, Saat und Ereignisse im Bericht, in jedem Spiel', () => {
  for (const [w, zustand] of [
    ['bf', / wave=1 phase=\w+ .*hp=100 /],
    ['fn', /mode=fly .*all=\d+ .*p\.hp=100 /],
    ['mc', /mode=überleben .*p\.y=\d+/],
  ]) {
    const r = mitDebug(w);
    r.js(START[w]);
    r.weiter(1200);
    r.js(
      { bf: "BF.stand.melde('kr', 3, 4)", fn: "FN.leute.melde('sturm')", mc: "MC.fluss.um.sag('ton', 'xp', 3, 4)" }[w]
    );
    const b = r.bericht();
    assert.match(b, /^Bildrate: \d+ FPS, längstes Bild \d+ ms$/m);
    assert.match(b, new RegExp(`^Spiel: ${w} play$`, 'm'));
    assert.match(b, w === 'mc' ? /^Saat: 77$/m : /^Saat: \d+$/m);
    assert.match(b, zustand);
    assert.doesNotMatch(b, /undefined/, 'ein Feld heißt inzwischen anders');
    assert.match(b, new RegExp(`\\d+\\.\\d ${w} play`), 'der Start');
    assert.match(b, { bf: /\d kr 3 4/, fn: /\d sturm/, mc: /\d ton xp 3 4/ }[w]);
    assert.match(b, /^Fehler: –$/m);
    assert.deepEqual(r.TEST.fehler, []);
  }
});

test('Dieselbe Saat in der Adresse beginnt dieselbe Runde, danach gilt wieder der gewöhnliche Zufall', () => {
  const anfang = (w, suche) => {
    const r = mitDebug(w, suche), vorher = r.js('Math.random');
    r.weiter(w === 'bf' ? 300 : 700); // das Menü hat vorher schon Zufall verbraucht
    r.js('Math.random(), Math.random()');
    r.js('play()');
    // aus Math.random kommt auch die Kennung neuer Welten in Minecraft, die darf sich nicht wiederholen
    assert.equal(r.js('Math.random'), vorher);
    assert.match(r.bericht(), suche.includes('saat') ? /^Saat: 123$/m : /^Saat: (?!123$)\d+$/m);
    return r.js({ bf: 'BF.g.seed', fn: 'FN.insel.quer(FN.g.I) + FN.g.men[5].x' }[w]);
  };
  for (const w of ['bf', 'fn']) {
    const a = anfang(w, '?debug&saat=123');
    assert.equal(anfang(w, '?saat=123&debug'), a, w);
    assert.notEqual(anfang(w, '?debug'), a, w);
  }
});

test('Nichts vom Konto, kein Passwort, kein Schlüssel und kein Spitzname kommt in den Bericht', () => {
  const GEHEIM = /geheim/i;
  for (const w of ['bf', 'fn', 'mc']) {
    const r = mitDebug(w);
    r.js(`S.name = 'Geheimname';
      Konto.ich = { t: 'geheimer-schluessel', p: { n: 'Geheimname', w: {}, e: {}, code: 'GEHEIM' } };
      Konto.token = () => 'geheimer-schluessel';`);
    r.js(START[w]);
    r.js(`BF.zeige.x = FN.zeige.x = () => {};`);
    r.js(`fehler(new Error('Unexpected token, "geheimer-schluessel" is not valid JSON'), 'Antwort');`);
    r.js({
      bf: "BF.zeige.hilfe(null, 5, 'Geheimname')",
      fn: 'FN.g.p.n = FN.g.men[3].n = "Geheimname"; FN.leute.melde("wach", FN.g.p)',
      mc: "MC.fluss.um.sag('beute', 3, 4, ['Geheimname'])",
    }[w]);
    r.weiter(600);
    const b = r.bericht();
    assert.match(b, /Antwort: Error: Unexpected token, "…" is not valid JSON/);
    assert.match(b, { bf: /\d hilfe 5/, fn: /\d wach/, mc: /\d beute 3 4/ }[w], 'das Ereignis selbst steht da');
    assert.doesNotMatch(b, GEHEIM, w);
    assert.doesNotMatch(r.js('fehler.liste.map(f => f.text).join()'), GEHEIM);
  }
});

test('Die Fehlermeldung nennt Spiel, Modus, Datei und Funktion, in Chrome wie in Safari', () => {
  const r = seite({ welt: 'fn' });
  r.js("$('stage').className = 'd3'; play()");
  const melde = (stack, was) => {
    r.ctx.stack = stack;
    r.js(`{ const e = new TypeError('x ist weg'); e.stack = stack; fehler(e, ${JSON.stringify(was)}); }`);
    return r.js('fehler.liste.at(-1).text');
  };
  const ort = 'https://example.org/Meine-Seite/spiele/fn/3d/welt.js?v=3:103:9';
  const soll = '[fn play d3] spiele/fn/3d/welt.js:103 ';
  const chrome = `TypeError: x ist weg\n    at stueck (${ort})\n    at bauen (${ort})`;
  assert.equal(melde(chrome), soll + 'stueck: TypeError: x ist weg');
  assert.equal(melde(`stueck@${ort}\nbauen@${ort}`, 'Insel'), soll + 'stueck Insel: TypeError: x ist weg');
  assert.equal(melde(`TypeError: x ist weg\n    at ${ort}`, 'ohne'), soll + 'ohne: TypeError: x ist weg');
  assert.equal(melde(`@${ort}`, 'leer'), soll + 'leer: TypeError: x ist weg');
  assert.equal(melde('', 'nichts'), '[fn play d3] nichts: TypeError: x ist weg');
  // derselbe Fehler in jedem Bild steht nur einmal in der Konsole
  const n = r.TEST.fehler.length;
  melde('', 'nichts');
  melde('', 'nichts');
  assert.equal(r.TEST.fehler.length, n);
  assert.equal(r.js('fehler.liste.at(-1).n'), 3);
  // ein echter Fehler aus dem Spiel
  r.js("FN.zeige.sturm = null; try { FN.zeige.sturm() } catch (e) { fehler(e, 'Probe') }");
  assert.match(r.js('fehler.liste.at(-1).text'), /Probe: TypeError/);
});

test('Kein catch schluckt einen Fehler ohne Begründung, und im Browser meldet nur fehler()', () => {
  const still = [];
  for (const d of new Set([...SEITE, ...SERVER]))
    lies(d)
      .replace(/catch\s*(\(\w+\))?\s*\{\s*\}/g, 'catch-leer')
      .split('\n')
      .forEach((z, i) => {
        const leer = /catch-leer|\.catch\(\(\) => (null|false|\{\}|\(\{\}\))\)/.test(z);
        const anders = d !== 'gemeinsam/fehler.js' && /\bconsole[.[]/.test(z);
        if ((leer && !/\/\/ \S/.test(z)) || anders) still.push(`${d}:${i + 1}`);
      });
  assert.deepEqual(still, []);
});
