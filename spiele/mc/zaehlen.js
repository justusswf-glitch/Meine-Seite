'use strict';
/* „Meine Kraft“: Zählen für Erfolge und Bestenliste, auf der Seite und auf dem Server gleich.
   Läuft auch auf dem Server. */
MC.zaehlen = (() => {
  const { B, ID, STAMM } = MC.bloecke;
  const { GR, REZ } = MC.rezepte;
  const { MOB } = MC.tiere;
  const { VZ } = MC.zauber;
  const { BIOM } = MC.landschaften;

  const SORTE = { [ID.kohle]: 'kohle', [ID.eisenerz]: 'eisen', [ID.kristall]: 'kristall', [ID.diamant]: 'diamant' };
  for (const n of STAMM) SORTE[n] = 'holz';
  const zneu = () => ({
    abgebaut: 0, gebaut: 0, holz: 0, kohle: 0, eisen: 0, kristall: 0, diamant: 0, schleim: 0, besiegt: 0, tiere: 0,
    waechter: 0, truhen: 0, tiefe: 0, weg: 0, bio: 0, bio2: 0, arten: 0, werk: 0, ernte: 0, tiere2: 0,
  });
  /* Sammlungen: je 31 Nummern passen in eine Zahl */
  const merkt = (z, k, i) => {
      if (i >= 0) z[i < 31 ? k : k + '2'] |= 1 << (i % 31);
    },
    kennt = (z, k, i) => !!((z[i < 31 ? k : k + '2'] || 0) & (1 << (i % 31)));
  const zBlock = (z, n, l) => {
    z.abgebaut++;
    if (n === ID.truhe) z.truhen++;
    if ([ID.weizenReif, ID.karotteR, ID.kartoffelR, ID.ruebeR].includes(n)) z.ernte++;
    for (const [d, k] of l) if (SORTE[d]) z[SORTE[d]] += k;
  };
  const zTier = (z, typ) => {
    const M = MOB[typ];
    if (M.ding) return;
    merkt(z, 'tiere', M.m);
    if (M.feind === 1) z.besiegt++;
    if (typ === 'schleim') z.schleim++;
    if (typ === 'waechter') z.waechter++;
  };

  if (typeof SPRACHE !== 'undefined') {
    for (const x of [...B, ...Object.values(GR), ...Object.values(MOB), ...BIOM, ...Object.values(VZ)])
      if (x) SPRACHE.dazu(x.n, x.e);
    for (const r of REZ) if (r.w) SPRACHE.dazu(r.name, r.en);
  }
  return { zneu, merkt, kennt, zBlock, zTier };
})();
