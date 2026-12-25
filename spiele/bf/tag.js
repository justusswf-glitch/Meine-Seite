'use strict';
/* „Stellung halten“: Tages-Einsatz. Berliner Tag, Karte des Tages, Stand der Serie und die Grenzen, mit denen der
   Server Runden prüft.
   Läuft auch auf dem Server. */
BF.tag = (() => {
  const { LV, TAGW, ART, KARTEN, fak } = BF.werte;
  const { ASSP } = BF.treffer;
  const { plan } = BF.wellen;
  const { MOD } = BF.verbesserungen;

  /* Uhr der Seite, nach der Uhr des Servers gestellt (wenn er erreichbar war). Daraus der Berliner Tag. */
  const uhrJetzt = () => (window.Konto && Konto.jetzt ? Konto.jetzt() : Date.now()),
    heute = () => ERFOLGE.tag(uhrJetzt()),
    tagNr = d => ERFOLGE.nr(d);
  /* Stand des Tages-Einsatzes: mit Konto die Werte vom Server, sonst die aus diesem Browser */
  /* Der Browser zählt jede Runde sofort mit, der Server erst, wenn sie angekommen ist. Darum gilt jeweils der bessere
     Wert. */
  function tagStand() {
    const k = window.Konto && Konto.werte && Konto.werte('bf'),
      l = (S.erf && S.erf.bf && S.erf.bf.w) || {},
      h = tagNr(heute()),
      c = { heute: h, frei: k && Konto.frei ? Konto.frei() : null };
    const je = w => ({
        serie: ERFOLGE.wert('bf', 'serie', w, c), gesichert: w.serieTag === h, fertig: w.tagF === h,
        best: w.tagD === h ? w.tagP || 0 : 0,
      }),
      a = je(l),
      b = k ? je(k) : a;
    // konto: angemeldet, auch ohne Battlefront-Werte
    return {
      serie: Math.max(a.serie, b.serie), gesichert: a.gesichert || b.gesichert, fertig: a.fertig || b.fertig,
      best: Math.max(a.best, b.best), konto: !!(window.Konto && Konto.name && Konto.name()),
    };
  }
  const rest = () => {
    const m = Math.max(0, Math.floor(ERFOLGE.rest(uhrJetzt()) / 60000)), h = Math.floor(m / 60);
    return `Noch ${h ? h + ' Std. ' : ''}${m % 60} Min. bis 0 Uhr`;
  };
  const tage = n => (n === 1 ? '1 Tag' : n + ' Tage');
  /* Was eine Runde für Konto und Erfolge meldet. ab: abgebrochen */
  /* Was darüber hinaus für Erfolge zählt. Der Server nutzt dieselbe Liste für den Koop. */
  const zahlen = (G, u) => ({
    karte: G.karte,
    traeger: G.traeger,
    kreuzer: G.kreuzer,
    koenigin: G.koenigin,
    festung: G.festung,
    kat: G.kat,
    katM: G.katM,
    ass: u.ass,
    stoerS: u.stoerS,
    fa: u.fa,
    faN: u.faN,
    faK: u.faK,
    schwarm: u.je.schwarm || 0,
    koloss: u.je.koloss || 0,
    mine: u.je.mine || 0,
    kombos: MOD.filter(m => m.art === 'k' && u.mods[m.id]).length,
  });

  /* ---------- Grenzen des Tages-Einsatzes für den Server: so viel geht an einem Tag höchstens, so schnell geht es
     frühestens ----------
     Z[w]: Sekunden, bis Welle w frühestens beginnt. P[w]: Punkte, die bis zum Ende von Welle w höchstens möglich sind
     (jeder Abschuss mit Kombo ×5, alle Boni). */
  const tagKarte = seed => zufall(saatAus(seed, 'k')).i() % KARTEN.length; // Karte des Tages, für alle gleich
  function grenze(tag) {
    const seed = saatAus('bf-tag-' + tag), ka = tagKarte(seed), m = LV[1].m * fak(ka, 'pkt'), Z = [0], P = [0];
    let z = 0, p = 0;
    for (let n = 1; n <= TAGW; n++) {
      const Q = plan(n, seed, 1, ka);
      let k = 0;
      for (const [, ty, , , x] of Q.q) {
        if (ty === 'stein') {
          k += (x === 2 ? 45 : 15) * m;
          continue;
        }
        k += ART[ty][1] * m * 5 * (x ? ASSP : 1);
        if (ty === 'teiler') k += 2 * ART.scout[1] * 0.6 * m * 5;
        if (ty === 'leger') k += 6 * ART.mine[1] * m * 5;
      }
      if (Q.boss === 'boss') k += 14 * ART.fighter[1] * m * 5;
      if (Q.boss === 'kreuzer') k += 6 * ART.sturz[1] * m * 5;
      if (Q.boss === 'kreuzer' || Q.boss === 'festung') k += 60 * 100 * m;
      if (Q.boss === 'festung') k += 8 * ART.mine[1] * m * 5;
      if (Q.boss === 'koenigin') k += 36 * ART.schwarm[1] * m * 5;
      Z[n] = Math.floor(z);
      P[n] = Math.ceil(p + k + 50 * n + 75 * n * m + (n === TAGW ? 100 * 20 * m : 0));
      z += Q.tEnde + 1;
      p += k + 50 * n + 75 * n * m;
    }
    Z[TAGW + 1] = Math.floor(z);
    return { Z, P };
  }
  return { heute, tagStand, rest, tage, zahlen, tagKarte, grenze };
})();
