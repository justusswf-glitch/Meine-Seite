'use strict';
/* „Meine Kraft“: Tasche, Handwerk, Zaubertisch und die Liste der Fortschritte.
   Läuft nur im Browser. */
MC.inventar = (() => {
  const { B, ID } = MC.bloecke;
  const { WZ, wzName, GR, REZ } = MC.rezepte;
  const { VZ, ROEM, xpBis, angebote, regaleUm } = MC.zauber;
  const { at } = MC.welt;
  const { setzbar } = MC.abbau;
  const { wzUrl } = MC.texturen;
  const { frei } = MC.ziele;
  const { tue, REITER, FORT, fertige, fortschritt } = MC.fortschritte;
  const { have, give, take, laut, xp, leisteXp, zv } = MC.figur;
  const { platsch } = MC.kampf;
  const { wzBild, menge, bar } = MC.anzeige;

  const KAT = [
    ['', 'Alles'], ['werkzeug', 'Werkzeug'], ['nutz', 'Nützliches'], ['licht', 'Licht'], ['stein', 'Stein'],
    ['holz', 'Holz'], ['farbe', 'Farben'], ['natur', 'Natur'], ['pflanze', 'Pflanzen'], ['schatz', 'Schätze'],
    ['zeug', 'Material'], ['redstone', 'Redstone'],
  ],
    ui = { tab: 'werk', kat: '', such: '', slot: 0, wz: 'pick', reiter: 0 },
    ZEILEN = 70;
  /* Welche Werkstätten in Reichweite stehen */
  function stationen() {
    const { g } = MC;
    const s = new Set([0]), X = Math.floor(g.p.x), Y = Math.floor(g.p.y);
    for (let y = Y - 4; y <= Y + 3; y++)
      for (let x = X - 5; x <= X + 5; x++) {
        const n = at(x, y);
        if (n && B[n].st) s.add(B[n].st === 1 ? n : B[n].st);
      }
    return s;
  }
  const oft = r =>
      r.w
        ? r.z.every(([z, n]) => have(z) >= n)
          ? 1
          : 0
        : Math.min(64, ...r.z.map(([z, n]) => Math.floor(have(z) / n))),
    rName = r => (r.w ? [r.name, r.en] : [B[r.e].n, B[r.e].e]),
    passtSuche = (a, b) => {
      const s = ui.such.toLowerCase();
      return !s || a.toLowerCase().includes(s) || b.toLowerCase().includes(s);
    };
  /* ---------- Zaubertisch und Schleifstein ---------- */
  const tisch = () => {
      const { g } = MC;
      const X = Math.floor(g.p.x), Y = Math.floor(g.p.y);
      for (let y = Y - 4; y <= Y + 3; y++)
        for (let x = X - 5; x <= X + 5; x++) if (at(x, y) === ID.zaubertisch) return [x, y];
      return null;
    },
    vName = ([k, s]) => `<span>${VZ[k].n}</span>${VZ[k].max > 1 ? ' ' + ROEM[s] : ''}`;
  function zauberei() {
    const { g } = MC;
    const o = tisch(),
      stein = stationen().has(ID.schleifstein),
      da = WZ.map(q => q[0]).filter(k => g.wz[k]);
    if (!da.includes(ui.wz)) ui.wz = da[0];
    const k = ui.wz;
    if (!k) return '<p>Du hast noch kein Werkzeug, das sich verzaubern lässt.</p>';
    const hatVz = Object.entries(zv(k)), b = o ? regaleUm(...o) : 0, l = o ? angebote(g.saat, k, b, zv(k)) : [];
    return `<div class="seg zw" role="group" aria-label="Werkzeug">${da.map(q => `<button data-act="vw" data-i="${q}" aria-pressed="${q === k}" aria-label="${wzName(q, g.wz[q])[0]}">${wzBild(q, g.wz[q])}</button>`).join('')}</div><p class="zt"><b>${wzName(k, g.wz[k])[0]}</b><small>${hatVz.length ? hatVz.map(vName).join(', ') : '<span>noch nicht verzaubert</span>'}</small></p>${
      o
        ? `<p class="ch"><span>Stufe ${frei() ? '∞' : g.lv}</span> · <span>Lapislazuli: ${have(ID.lapis)}</span> · <span>Bücherregale: ${b} von 15</span></p>` +
          l
            .map((q, i) => {
              const frei_ = frei(), ok = q.l.length && (frei_ || (g.lv >= q.braucht && have(ID.lapis) > i));
              return `<button class="rc zb" data-act="vz" data-i="${i}" ${ok ? '' : 'disabled'}><span class="slot">${i + 1}</span><span class="rn"><span>${q.l.length ? q.l.map(vName).join(', ') : '<span>Hier geht nichts mehr</span>'}</span>${q.l.length ? `<small><i class="${frei_ || g.lv >= q.braucht ? 'ok' : ''}"><span>braucht Stufe ${q.braucht}</span></i><i class="${have(ID.lapis) > i ? 'ok' : ''}"><img src="${MC.texturen.url(ID.lapis)}" alt=""><span>kostet ${i ? i + 1 + ' Stufen' : '1 Stufe'} und ${i + 1} Lapislazuli</span></i></small>` : ''}</span></button>`;
            })
            .join('') +
          '<p>Mehr Bücherregale rund um den Tisch bringen stärkere Verzauberungen. Erfahrung bekommst du durch Erze und Monster.</p>'
        : '<p>Zum Verzaubern musst du neben einem Zaubertisch stehen. Du baust ihn aus einem Buch, zwei Diamanten und vier Obsidian.</p>'
    }${
      hatVz.length
        ? `<div class="stack"><button class="btn alt" data-act="vweg" ${stein ? '' : 'disabled'}>Verzauberungen abschleifen</button></div>${stein ? '' : '<p>Zum Abschleifen brauchst du einen Schleifstein neben dir.</p>'}`
        : ''
    }`;
  }
  function verzaubere(i) {
    const { g } = MC;
    const o = tisch(), k = ui.wz;
    if (!o || !g.wz[k]) return;
    const b = regaleUm(...o), q = angebote(g.saat, k, b, zv(k))[i];
    if (!q || !q.l.length || (!frei() && (g.lv < q.braucht || have(ID.lapis) <= i))) return;
    if (!frei()) {
      take(ID.lapis, i + 1);
      g.lv -= i + 1;
      g.xp = Math.min(g.xp, xpBis(g.lv) - 1);
    }
    for (const [id, s] of q.l) g.vz[k][id] = Math.max(g.vz[k][id] || 0, s);
    g.saat = Math.floor(Math.random() * 2 ** 31);
    tue('zauber');
    if (i === 2 && b === 15) tue('zauber30');
    g.dirty = true;
    laut('zauber');
    platsch(...o, '#d06aff', 18);
    leisteXp();
    fortschritt();
  }
  function schleife() {
    const { g } = MC;
    const k = ui.wz;
    if (!stationen().has(ID.schleifstein)) return;
    const n = Object.values(zv(k)).reduce((a, s) => a + s * 6, 0);
    if (!n) return;
    g.vz[k] = {};
    xp(n);
    laut('schleif');
    g.dirty = true;
  }
  function fortListe() {
    const { g } = MC;
    const l = FORT.filter(f => f[1] === ui.reiter);
    return `<p class="ch"><span>In dieser Welt geschafft: ${fertige()} von ${FORT.length}</span></p><div class="seg advr" role="group" aria-label="Bereich">${REITER.map((n, i) => `<button data-act="fr" data-i="${i}" aria-pressed="${i === ui.reiter}"><span>${n}</span> <small>${FORT.filter(f => f[1] === i && g.adv[f[0]]).length}/${FORT.filter(f => f[1] === i).length}</small></button>`).join('')}</div><ul class="adv">${l.map(([k, , b, n, was]) => `<li class="${g.adv[k] ? 'ok' : ''}"><img src="${Array.isArray(b) ? wzUrl(...b) : MC.texturen.url(ID[b] || b)}" alt=""><div><b>${n}</b><small>${was}</small></div><span class="advh">${g.adv[k] ? 'Geschafft' : 'Offen'}</span></li>`).join('')}</ul>`;
  }
  function rezepte() {
    const { g } = MC;
    const da = stationen(),
      l = REZ.map((r, i) => ({ r, i })).filter(
        ({ r }) => (!ui.kat || r.k === ui.kat) && !(r.w && r.s <= g.wz[r.w]) && passtSuche(...rName(r))
      );
    for (const q of l) {
      q.n = oft(q.r);
      q.ok = q.n > 0 && da.has(q.r.o);
      q.v = q.ok ? 3 : q.n ? 2 : q.r.z.filter(([z, n]) => have(z) >= n).length / q.r.z.length;
    }
    l.sort((a, b) => b.v - a.v);
    return (
      (l
        .slice(0, ZEILEN)
        .map(
          ({ r, i, n, ok }) =>
            `<div class="rcz"><button class="rc" data-act="mach" data-i="${i}" ${ok ? '' : 'disabled'}><span class="slot"><img src="${r.w ? wzUrl(r.w, r.s) : MC.texturen.url(r.e)}" alt=""></span><span class="rn"><span>${rName(r)[0]}</span>${r.n > 1 ? ` ×${r.n}` : ''}<small>${r.o ? `<i class="${da.has(r.o) ? 'ok' : ''}"><img src="${MC.texturen.url(r.o)}" alt=""><span>${B[r.o].n}</span></i>` : ''}${r.z.map(([z, k]) => `<i class="${have(z) >= k ? 'ok' : ''}"><img src="${MC.texturen.url(z > 0 ? z : GR[z].ids.find(q => g.inv[q]) || GR[z].ids[0])}" alt=""><span>${z > 0 ? B[z].n : GR[z].n}</span> ${Math.min(have(z), k)}/${k}</i>`).join('')}</small></span></button>${ok && n > 1 ? `<button class="rcm" data-act="mach" data-i="${i}" data-m="1" aria-label="So oft es geht">×${n}</button>` : ''}</div>`
        )
        .join('') || '<p>Dazu gibt es kein Rezept.</p>') +
      (l.length > ZEILEN ? `<p>${l.length - ZEILEN} weitere: such danach oder wähl eine Kategorie.</p>` : '')
    );
  }
  function sachen() {
    const { g } = MC;
    const l = (
      frei()
        ? B.map((_, n) => n).filter(
            n => (setzbar(n) && !B[n].fl) || (B[n] && (B[n].nutzt || B[n].setzt || B[n].pflanzt))
          )
        : Object.keys(g.inv)
            .map(Number)
            .sort((a, b) => a - b)
    ).filter(n => (!ui.kat || B[n].k === ui.kat) && passtSuche(B[n].n, B[n].e));
    return (
      l
        .map(
          n =>
            `<button class="it" data-act="hi" data-n="${n}" title="${B[n].n}" aria-label="${B[n].n}${frei() ? '' : ', ' + g.inv[n]}"><img src="${MC.texturen.url(n)}" alt=""><b>${menge(n)}</b></button>`
        )
        .join('') ||
      `<p>${Object.keys(g.inv).length || frei() ? 'Nichts gefunden.' : 'Noch leer. Bau Blöcke ab, dann liegen sie hier.'}</p>`
    );
  }
  const INHALT = { werk: ['rcs', rezepte], inv: ['its', sachen], zauber: ['zau', zauberei], fort: ['fort', fortListe] },
    fuelle = () => {
      const e = $('mcListe');
      if (!e) return;
      const [k, f] = INHALT[ui.tab];
      e.className = k;
      e.innerHTML = f();
    };
  function craft(tab) {
    if (!MC.g) return;
    if (tab) ui.tab = tab;
    if (frei() && ui.tab === 'werk') ui.tab = 'inv';
    setMode('pick');
    MC.act_ = null;
    MC.ptr = null;
    const werk = ui.tab === 'werk', inv = ui.tab === 'inv', da = [...stationen()].filter(Boolean);
    menu(
      `<div class="box wide craft"><div class="ck"><div class="seg" role="group" aria-label="Ansicht">${[
        ['werk', 'Handwerk'], ['inv', frei() ? 'Alle Blöcke' : 'Inventar'], ['zauber', 'Zaubern'],
        ['fort', 'Fortschritte'],
      ]
        .filter(q => !frei() || q[0] !== 'werk')
        .map(([k, n]) => `<button data-act="tab" data-i="${k}" aria-pressed="${k === ui.tab}">${n}</button>`)
        .join(
          ''
        )}</div><button class="btn" data-act="close">Zurück ins Spiel</button></div>${werk || inv ? `<div class="cf"><input id="mcSuch" type="search" maxlength="30" autocomplete="off" aria-label="Suchen" placeholder="Suchen" value="${esc(ui.such)}"><select id="mcKat" aria-label="Kategorie">${KAT.map(([k, n]) => `<option value="${k}" ${k === ui.kat ? 'selected' : ''}>${n}</option>`).join('')}</select></div>` : ''}${
        werk
          ? `<p class="ch">In der Nähe: ${da.length ? da.map(n => `<span>${B[n].n}</span>`).join(', ') : '<span>keine Werkstatt</span>'}. <span>Für manches brauchst du Werkbank, Ofen oder Amboss neben dir.</span></p>`
          : inv
            ? `<p class="ch">Wähl unten einen Platz in deiner Leiste, dann tippe an, was hineinsoll.</p>`
            : ''
      }<div id="mcListe"></div>${!inv ? '' : `<div class="hot" role="group" aria-label="Leiste">${MC.g.hot.map((n, i) => `<button class="it" data-act="hs" data-i="${i}" aria-pressed="${i === ui.slot}" aria-label="Platz ${i + 1}: ${n ? B[n].n : 'Leer'}">${n ? `<img src="${MC.texturen.url(n)}" alt=""><b>${menge(n)}</b>` : ''}</button>`).join('')}</div><div class="wzs">${WZ.map(([k]) => `<span>${wzBild(k, MC.g.wz[k])}<small>${MC.g.wz[k] ? wzName(k, MC.g.wz[k])[0] : { pick: 'Keine Spitzhacke', axt: 'Keine Axt', schaufel: 'Keine Schaufel', schwert: 'Kein Schwert', ruest: 'Keine Rüstung' }[k]}</small></span>`).join('')}</div>`}</div>`
    );
    fuelle();
    $('menu').querySelector('.ck [aria-pressed=true],.ck .btn').focus({ preventScroll: true });
    const s = $('mcSuch');
    if (!s) return;
    const beiEscape = e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        zurueck();
      }
    };
    s.oninput = () => {
      ui.such = s.value.trim();
      fuelle();
    };
    s.onkeydown = beiEscape;
    const k = $('mcKat');
    k.onchange = () => {
      ui.kat = k.value;
      fuelle();
    };
    k.onkeydown = beiEscape;
  }
  const zurueck = () => {
    setMode('play');
    $('cv').focus({ preventScroll: true });
  };
  /* Nach einer Änderung neu malen und den Knopf behalten, auf dem man gerade war */
  const wieder = el => {
    const l = $('mcListe'),
      y = l ? l.scrollTop : 0,
      q = [...el.attributes]
        .filter(a => a.name.startsWith('data-'))
        .map(a => `[${a.name}="${a.value}"]`)
        .join('');
    craft();
    const n = $('mcListe');
    if (n) n.scrollTop = y;
    const f = $('menu').querySelector(q + ':not(:disabled)');
    if (f) f.focus({ preventScroll: true });
  };
  function mach(i, alle) {
    const { g, zs } = MC;
    const r = REZ[i];
    if (!r || (r.w && r.s <= g.wz[r.w]) || !stationen().has(r.o)) return;
    let k = oft(r);
    if (!k || frei()) return;
    if (!alle) k = 1;
    r.z.forEach(([z, n]) => take(z, n * k));
    g.made += k;
    if (zs) zs.werk += k;
    if (r.w) {
      g.wz[r.w] = r.s;
      if (!g.hot.some(Boolean) || r.w === 'pick') g.sel = 0;
    } else {
      give(r.e, r.n * k);
      g.got[r.e] = (g.got[r.e] || 0) + r.n * k;
      if (zs) zs.arten = Object.keys(g.got).length;
    }
    g.dirty = true;
    xp(
      ['steak', 'bratfisch', 'eisen', 'kupfer', 'gold', 'netherit', 'glas', 'ofenkartoffel'].some(q => r.e === ID[q])
        ? k
        : 0
    );
    laut(r.w || r.o === ID.amboss ? 'amboss' : r.o === ID.ofen ? 'ofen' : 'werken');
    bar();
  }
  return { ui, stationen, verzaubere, schleife, craft, zurueck, wieder, mach };
})();
