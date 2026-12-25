'use strict';
/* „Letzte Insel“ online: ein Warteraum je Teamgröße, in 2D und 3D getrennt. Von hier geht es in die Runde.
   Läuft nur auf dem Server. */
SV.fn_warteraum = (() => {
  const { uhr, rund, sag, ganz, eigen, farbe, vorrat } = SV.leitung;
  const PLATZ = 16, RUNDEN = 6;
  const runden = new Set(),
    laufend = () => [...runden].filter(r => r.laeuft);
  /* Ein Warteraum je Teamgröße m. Jeder sitzt in einem Team, tm zählt von 0. leer sind die Teams, die keine Computer
     dazubekommen sollen. */
  const raum = (m, d3) => ({
      m,
      d3,
      ps: new Map(),
      start: 0,
      seit: 0,
      leer: new Set(),
      plaetze: Math.ceil(PLATZ / m),
      get voll() {
        return this.ps.size >= PLATZ || laufend().length >= RUNDEN;
      },
      zahl() {
        const n = [];
        for (const p of this.ps.values()) n[p.tm] = (n[p.tm] || 0) + 1;
        return n;
      },
      rein(p, lv) {
        p.lv = ganz(lv, 0, 2);
        p.m = m;
        p.name = eigen(p.roh || (p.roh = p.name), this.ps.values());
        p.c = farbe(this.ps.values());
        p.bereit = false;
        p.seit = uhr();
        p.ort = this;
        p.wahl = vorrat(4, 2);
        const n = this.zahl();
        p.tm = 0;
        while ((n[p.tm] || 0) >= m) p.tm++;
        this.ps.set(p.id, p);
        this.plan();
      },
      raus(p) {
        this.ps.delete(p.id);
        this.plan();
      },
      text(p, art, a, b) {
        // jede Änderung geht an alle im Raum: darum nicht beliebig oft
        if ((art !== 'bereit' && art !== 'team' && art !== 'fuell') || !p.wahl.nimm()) return;
        if (art === 'bereit') {
          ganz(b, 0, 2);
          if (p.bereit === !!a && p.lv === b) return;
          p.bereit = !!a;
          p.lv = b;
          this.plan();
        } else if (art === 'team') {
          ganz(a, 0, this.plaetze - 1);
          if (p.tm === a || (this.zahl()[a] || 0) >= m) return;
          p.tm = a;
          this.plan();
        } else if (art === 'fuell') {
          const v = !a;
          if (this.leer.has(p.tm) === v) return;
          v ? this.leer.add(p.tm) : this.leer.delete(p.tm);
          this.plan();
        }
      },
      schwer() {
        const l = [...this.ps.values()];
        return l.length ? Math.round(l.reduce((s, p) => s + p.lv, 0) / l.length) : 1;
      },
      /* Sind alle bereit, geht es gleich los. Spätestens eine halbe Minute nach dem Ersten, damit keiner den Start
         aufhalten kann. */
      plan() {
        const l = [...this.ps.values()],
          n = l.filter(p => p.bereit).length,
          j = uhr();
        if (!n) this.seit = this.start = 0;
        else {
          if (!this.seit) this.seit = j;
          const ende = this.seit + 30;
          this.start = n < l.length ? ende : Math.min(ende, this.start && this.start < ende ? this.start : j + 4);
        }
        const z = this.zahl();
        for (const t of [...this.leer]) if (!z[t]) this.leer.delete(t);
        const liste = l.map(p => [p.id, p.name, p.c, p.bereit ? 1 : 0, p.tm]),
          fu = [...Array(this.plaetze)].map((_, t) => (this.leer.has(t) ? 0 : 1)),
          drin = laufend().reduce((s, r) => s + r.n, 0);
        for (const p of l)
          sag(
            p,
            'raum',
            liste,
            p.id,
            this.start ? Math.max(0, rund(this.start - j)) : null,
            this.schwer(),
            drin,
            m,
            fu
          );
      },
      takt(dt, T) {
        if (!this.start || T < this.start || laufend().length >= RUNDEN) return;
        const l = [...this.ps.values()], lv = this.schwer(), leer = new Set(this.leer);
        this.ps.clear();
        this.leer.clear();
        this.start = this.seit = 0;
        runden.add(SV.fn_runde.insel(l, lv, m, leer, d3));
      },
      pflege() {
        for (const p of [...this.ps.values()]) if (uhr() - p.seit > 900) wirt.trenne(p.nr, 4001);
      },
      sichern() {},
    }),
    warte = [null, raum(1), raum(2), raum(3), raum(4)],
    warte3 = [null, raum(1, 1), raum(2, 1), raum(3, 1), raum(4, 1)];
  return { PLATZ, runden, warte, warte3 };
})();
