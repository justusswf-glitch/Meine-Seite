'use strict';
/* CLAUDE.md, AGENTS.md, WEGWEISER.md und die beiden README: Jede Datei und jede Überschrift, die sie nennen, gibt es
   wirklich. Dazu bleibt CLAUDE.md eine Seite. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const WURZEL = path.join(__dirname, '..');
const TEXTE = ['CLAUDE.md', 'AGENTS.md', 'WEGWEISER.md', 'README.md', 'server/README.md'];
const lies = d => fs.readFileSync(path.join(WURZEL, d), 'utf8');
const da = p => fs.existsSync(path.join(WURZEL, p));

// So macht GitHub aus einer Überschrift das Ziel eines Links
const anker = t => [...t.matchAll(/^#+ (.+)$/gm)]
  .map(m => m[1].toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/ /g, '-'));

const ENDUNG = /\.(js|css|html|md|json|swift|sh|py|yml|txt|svg)$/;
const ORDNER = /^([\w.-]+\/)+$/;
// Entsteht erst, wenn ein Server läuft
const SPAETER = /^(\.testserver\/|(konten|laufzeit|welt-[\w-]+)\.json)$/;

// Alle genannten Pfade als [Name, Ordner]. In Bäumen gilt ein kurzer Name im zuletzt genannten Ordner.
function genannt(text) {
  const w = [];
  for (const [, code] of text.matchAll(/`([^`\n]+)`/g)) {
    for (const x of code.split(/\s+/)) if (ENDUNG.test(x) || ORDNER.test(x)) w.push([x, '']);
  }
  for (const [, block] of text.matchAll(/^```\w*\n([\s\S]*?)^```/gm)) {
    let ordner = '';
    for (const zeile of block.split('\n')) {
      const vorn = /^[\w.-]+(\/[\w.-]+)*\/?(?=\s|,)/.exec(zeile)?.[0] ?? '';
      if (vorn.includes('/')) ordner = vorn.slice(0, vorn.lastIndexOf('/'));
      for (const x of zeile.split(/[\s,:]+/)) if (ENDUNG.test(x) || ORDNER.test(x)) w.push([x, ordner]);
    }
  }
  return w.filter(([x]) => !SPAETER.test(x));
}

function fehlt(datei, text = lies(datei)) {
  const ort = path.dirname(datei);
  const weg = genannt(text).filter(([p, o]) => ![p, path.join(ort, p), path.join(o, p)].some(da)).map(([p]) => p);
  for (const [, ziel] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^\w+:/.test(ziel)) continue;
    const [p, a] = ziel.split('#');
    const d = p ? path.join(ort, p) : datei;
    if (!da(d) || (a && !anker(p ? lies(d) : text).includes(decodeURIComponent(a)))) weg.push(ziel);
  }
  return weg;
}

test('Jede genannte Datei und jede verlinkte Überschrift gibt es', () => {
  for (const d of TEXTE) assert.deepEqual(fehlt(d), [], d);
  assert.ok(genannt(lies('WEGWEISER.md')).length > 100, 'die Suche findet die Pfade im Wegweiser nicht mehr');
});

test('Die Prüfung schlägt bei falschen Namen an', () => {
  const falsch = '`spiele/bf/weg.js` `weg/` [a](weg.md) [b](#weg) [c](README.md#weg)\n' +
    '```\nnode tests/weg.js\nspiele/fn/  Regeln\n  werte.js, ohne.js\n```\n';
  assert.deepEqual(fehlt('WEGWEISER.md', falsch),
    ['spiele/bf/weg.js', 'weg/', 'tests/weg.js', 'ohne.js', 'weg.md', '#weg', 'README.md#weg']);
});

test('CLAUDE.md bleibt eine Seite, AGENTS.md verweist nur darauf', () => {
  assert.ok(lies('CLAUDE.md').split(/\s+/).length < 700, 'Einzelheiten gehören in den Wegweiser');
  assert.match(lies('AGENTS.md'), /\]\(CLAUDE\.md\)/);
  assert.ok(lies('AGENTS.md').length < 500);
});
