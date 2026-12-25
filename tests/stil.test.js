'use strict';
/* Treffen CSS-Regeln einer Welt fremde Elemente? Rechnet für einfache Elemente aus, welche Regel gewinnt.
   Beurteilt nur Selektoren aus einem Stück, davor höchstens die Welt ([data-w='mc'] .row). Alles andere sieht der Browser. */
const test = require('node:test');
const assert = require('node:assert');
const { lies } = require('./werkzeug.js');

const REGELN = [...lies('index.html').matchAll(/href="(stil\/\w+\.css)/g)].flatMap(([, datei]) => {
  const css = lies(datei).replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, selektoren, werte]) =>
    selektoren.split(/,(?![^(]*\))/).map(s => [s.trim(), werte]));
});
const EIN_STUECK = /^(?:\[data-w='(\w+)'\] )?((?:[.#][\w-]+)+)((?::not\(\.[\w-]+\))*)$/;

/* Der Wert, der bei diesem Element gewinnt. was: 'bf #bfHeat.heat.hot' */
function gilt(was, eigenschaft) {
  const [welt, element] = was.split(' '), teile = s => s.match(/[.#][\w-]+/g) || [];
  let bester = -1, wert;
  for (const [selektor, werte] of REGELN) {
    const m = EIN_STUECK.exec(selektor);
    if (!m || (m[1] && m[1] !== welt)) continue;
    if (!teile(m[2]).every(t => teile(element).includes(t)) || teile(m[3]).some(t => teile(element).includes(t))) continue;
    const w = [...werte.matchAll(/([\w-]+)\s*:\s*([^;]+)/g)].filter(x => x[1] === eigenschaft).pop();
    const gewicht = teile(m[2] + m[3]).reduce((n, t) => n + (t[0] === '#' ? 100 : 1), m[1] ? 1 : 0);
    if (w && gewicht >= bester) [bester, wert] = [gewicht, w[2].trim()];
  }
  return wert;
}

test('Knopfreihen wie im Konto haben in jeder Welt gleich breite Spalten', () => {
  for (const welt of ['bf', 'fn', 'mc'])
    assert.equal(gilt(`${welt} .stack.row`, 'grid-template-columns'), 'repeat(auto-fit, minmax(150px, 1fr))', welt);
  assert.match(gilt('mc .row', 'grid-template-columns'), /^130px /, 'die Balken im Quiz behalten ihre');
});

test('Hitzebalken und Sturmanzeige bleiben an ihrem Platz, wenn sie heiß werden', () => {
  for (const element of ['bf #bfHeat.heat', 'fn #fnT'])
    for (const eigenschaft of ['display', 'grid-template-columns', 'gap', 'margin-top'])
      assert.equal(gilt(element + '.hot', eigenschaft), gilt(element, eigenschaft), `${element}: ${eigenschaft}`);
  assert.equal(gilt('mc .hot', 'grid-template-columns'), 'repeat(8, minmax(0, 54px))', 'die Leiste im Inventar behält ihre');
});
