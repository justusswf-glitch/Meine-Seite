'use strict';
/* „Meine Kraft“: eine gemeinsame Welt auf dem Server.
   Läuft nur im Browser. */
MC.online = (() => {
  const { ENDM, SKIN, BLICK } = MC.werte;
  const { B, ID } = MC.bloecke;
  const { wegwerfen, cxVon, at, set } = MC.welt;
  const { neueWelt, landVon, entpack, alteWelt } = MC.sichern;
  const { dingVon } = MC.abbau;
  const { own, SKINS } = MC.figuren;
  const { block } = MC.klang;
  const { OKEY, NEULAND, HERZEN, ARTEN } = MC.ziele;
  const { welten, echt, uebernehmen, frisch, lies, alterStand } = MC.speicher;
  const { note, have, leiste, give, take } = MC.figur;
  const { reist, hoere } = MC.benutzen;
  const { seltener, crumbs, fund } = MC.graben;
  const { bruell, knall, besiegt, platzt } = MC.kampf;
  const { cam } = MC.schritt;
  const { mix } = MC.bild;
  const { hautAus, hautSenden } = MC.skins;

  /* Werkzeug, Inventar und Ziele bleiben im Browser, die Blöcke verwaltet der Server. Er schickt die Saat, die
     Landschaft rechnet jeder selbst.
     Was gebaut wurde, holt sich der Browser Stück für Stück, so weit man sieht. */
  const NAH = 4,
    trachten = [],
    tracht = i =>
      trachten[i] ||
      (trachten[i] = own(Netz.FARBE[i], mix(Netz.FARBE[i], '#14080a', 0.2), mix(Netz.FARBE[i], '#14080a', 0.4)));
  const neuer = (id, n, c, x, y) => MC.g.leute.set(id, { n, c, x, y, f: 1, k: 0, kz: 0, walk: 0, arm: 0 }),
    nah = x => Math.abs(x - MC.g.p.x) < 16;
  function liste() {
    const e = $('mcOn');
    if (e && MC.g.on)
      e.innerHTML =
        `<b>${MC.g.leute.size + 1} online</b>` +
        [...MC.g.leute.values()]
          .slice(0, 8)
          .map(q => `<span style="color:${Netz.FARBE[q.c]}" translate="no">${esc(q.n)}</span>`)
          .join('');
  }
  /* Weit weg: vergessen. Der Server weiß es noch und sagt für ferne Stücke auch nichts mehr an. */
  function vergiss(m) {
    const { g } = MC;
    for (const cx of [...g.da])
      if (Math.abs(cx - m) > NAH) {
        g.da.delete(cx);
        g.e.delete(cx);
        wegwerfen(cx);
      }
  }
  const holen = cx => {
    if (MC.g.da.has(cx)) return true;
    const j = performance.now();
    if (Math.abs(cx - cxVon(MC.g.dort)) <= NAH && !(j - (MC.g.frag.get(cx) || -9e9) < 2500)) {
      MC.g.frag.set(cx, j);
      Netz.sag(['c', cx]);
    }
    return false;
  };
  function fremde(dt) {
    const T = Netz.sicht(), p = MC.g.p;
    for (const q of MC.g.leute.values()) {
      const x = q.x;
      Netz.folge(q, T);
      q.arm -= dt;
      q.k = lerp(q.k, q.kz, Math.min(1, dt * 12));
      if (Math.abs(q.x - x) > dt * 0.6) q.walk += dt * 11 * Math.sign(q.x - x) * q.f;
      else q.walk = lerp(q.walk, Math.round(q.walk / Math.PI) * Math.PI, Math.min(1, dt * 12));
    }
    for (const e of MC.g.crit) {
      const x = e.x, y = e.y;
      Netz.folge(e, T);
      e.vx = (e.x - x) / (dt || 1);
      e.vy = (e.y - y) / (dt || 1);
      e.hit -= dt;
      if (e.zu > 0) e.zu -= dt;
    }
    MC.g.pw = (MC.g.pw || 0) + dt;
    if ((MC.g.pz = (MC.g.pz || 0) - dt) > 0) return;
    MC.g.pz = 0.066;
    const m = [
      'p', Math.round(p.x * 100), Math.round(p.y * 100), p.f, p.arm > 0 ? 1 : 0, Math.round((p.k || 0) * BLICK.FEIN),
    ],
      s = m.join();
    if (s !== MC.g.ps || MC.g.pw > 1) {
      MC.g.ps = s;
      MC.g.pw = 0;
      Netz.sag(m);
      MC.g.dort = p.x;
    }
  }
  function los(k) {
    const o = load(OKEY),
      l = (o && o[k]) || {},
      K = k === 'k',
      s = l.v === 2 ? l : Array.isArray(l.inv) ? { ...alterStand(l), p: null, id: l.id } : l,
      ort = Array.isArray(s.p) && s.p.every(Number.isFinite);
    let drin = false;
    Netz.auf(
      [
        'hallo', FASSUNG, 'mc', S.name, k.toUpperCase() + 4,
        ...(s.id ? [s.id, ...(ort ? [Math.round(s.p[0] * 100), Math.round(s.p[1] * 100)] : [])] : []),
      ],
      {
        welt(wid, saat, alt, day, ich, x, y, da, v1, dr, v2) {
          drin = true;
          // ein Server von früher schickt hier die ganze Karte oder kennt die neue Landschaft nicht
          if (!Number.isInteger(saat) || v1 === undefined) {
            Netz.zu();
            Netz.getrennt('mc', 4003);
            return;
          }
          MC.g = neueWelt(K ? 'kreativ' : 'überleben', saat);
          Object.assign(MC.g, {
            on: k,
            wid,
            alt: alteWelt(alt),
            v1: landVon(v1),
            v2: landVon(v2),
            dr: dr | 0,
            day,
            name: 'Online',
            leute: new Map(),
            da: new Set(),
            frag: new Map(),
            warte: () => true,
            dort: x / 100,
          });
          uebernehmen(s.id === wid ? { ...s, p: null } : null);
          if (s.v !== 2) for (const n of Object.keys(MC.g.inv)) leiste(+n);
          wegwerfen();
          MC.g.warte = holen;
          Object.assign(MC.g.p, {
            x: x / 100, y: y / 100, inv: 2, hp: s.id === wid && ort && s.p[2] > 0 ? clamp(s.p[2], 0.5, HERZEN) : HERZEN,
          });
          MC.g.hoch = MC.g.p.y;
          da.forEach(q => neuer(...q.slice(0, 3), q[3] / 100, q[4] / 100));
          play();
          liste();
          // einmal je Welt: Hier konnte niemand gefragt werden
          const neu = MC.g.v2 && load(NEULAND) !== wid;
          if (neu) lege(NEULAND, wid);
          note(
            neu
              ? 'Rund um eure Bauten ist alles wie vorher. Weiter draußen gibt es neues Land.'
              : da.length
                ? `${da.length === 1 ? da[0][1] + ' ist' : da.length + ' andere sind'} gerade in der Welt`
                : 'Noch ist keiner da. Die Welt bleibt für alle gespeichert.',
            neu ? 9000 : 4200
          );
        },
        c(cx, e) {
          if (!MC.g.on) return;
          MC.g.e.set(cx, entpack(e));
          MC.g.da.add(cx);
          wegwerfen(cx);
          MC.g.relight = true;
        },
        t(T, ps, cs) {
          for (const [id, x, y, f, arm, k = 0] of ps) {
            const q = MC.g.leute.get(id);
            if (!q) continue;
            Netz.spur(q, [T, x / 100, y / 100]);
            q.f = f;
            q.kz = k / BLICK.FEIN;
            if (arm) q.arm = 0.2;
          }
          const alt = new Map(MC.g.crit.map(e => [e.id, e]));
          MC.g.crit = cs
            .filter(q => ARTEN[q[1]])
            .map(([id, a, x, y, fl, hp]) => {
              const e = alt.get(id) || { id, typ: ARTEN[a], x: x / 100, y: y / 100, hit: 0, walk: 0 };
              e.gr = !!(fl & 1);
              e.b = fl & 2 ? 1 : 0;
              if (!(fl & 4)) e.zu = 0;
              else if (!(e.zu > 0)) e.zu = 1.3;
              e.f = fl & 8 ? 1 : -1;
              e.hp = hp;
              Netz.spur(e, [T, x / 100, y / 100]);
              return e;
            });
        },
        /* Der Server kennt Skins und möchte unseren */
        skins(n) {
          MC.g.haut = n === 128 ? 128 : 64;
          hautSenden();
        },
        /* Skin eines anderen: einer von der Seite oder ein PNG. Was hier ankommt, wird noch einmal geprüft */
        skin(id, arme, d) {
          const q = MC.g.leute.get(id);
          if (!q || typeof d !== 'string') return;
          const u = SKINS[d] !== undefined ? SKINS[d] : SKIN.PNG.test(d) && 'data:image/png;base64,' + d;
          hautAus(u, arme === 1, c => (q.skin = c));
        },
        da(id, n, c, x, y) {
          neuer(id, n, c, x / 100, y / 100);
          liste();
          note(n + ' ist dazugekommen');
        },
        fort(id) {
          const q = MC.g.leute.get(id);
          MC.g.leute.delete(id);
          liste();
          if (q) note(q.n + ' ist gegangen');
        },
        b(x, y, n, wer) {
          if (!MC.g.da.has(cxVon(x))) return;
          const a = at(x, y);
          if (a === n) return;
          set(x, y, n);
          if (wer && nah(x) && echt(n) !== echt(a)) {
            if (n) block(n, 'setz', x, y);
            else {
              crumbs(x, y, a);
              block(a, 'brich', x, y);
            }
          }
        },
        /* Wasser, Redstone und Ähnliches ändern viele Blöcke auf einmal: x, y, Nummer hintereinander */
        bb(l) {
          for (let i = 0; i + 2 < l.length; i += 3)
            if (MC.g.da.has(cxVon(l[i])) && at(l[i], l[i + 1]) !== l[i + 2]) set(l[i], l[i + 1], l[i + 2]);
        },
        ton(n, x, y, z) {
          hoere(n, x / 100, y / 100, z === null ? undefined : z);
        },
        dr(n) {
          MC.g.dr = n;
        },
        plus(d, k, x, y) {
          fund(d, k, x, y);
        },
        z(n) {
          const d = dingVon(n);
          if (B[d] && B[d].giesst && have(ID.eimer)) take(ID.eimer, 1);
          give(d);
        },
        tot(id, typ, ich) {
          const e = MC.g.crit.find(e => e.id === id);
          if (e) {
            platzt(e);
            MC.g.crit = MC.g.crit.filter(q => q !== e);
          }
          if (ich && ARTEN[typ]) besiegt(ARTEN[typ]);
        },
        voll() {
          seltener('Die Online-Welt ist voll. Neue Stellen lassen sich gerade nicht mehr verändern.');
        },
        knall(x, y, r) {
          knall(x / 100, y / 100, r, false);
        },
        ruf() {
          bruell();
        },
        tag(d) {
          if (Math.abs(d - MC.g.day) > 0.01) MC.g.day = d;
        },
        zurueck(x, y) {
          MC.g.p.x = x / 100;
          MC.g.p.y = y / 100;
          MC.g.p.vy = 0;
          MC.g.hoch = MC.g.p.y;
          if (Math.abs(MC.g.cx - MC.g.p.x) > 40) {
            MC.g.cx = undefined;
            cam(1);
          }
        },
        portal(x, y) {
          const ende = MC.g.p.x > ENDM, z = { x: x / 100, y: y / 100 };
          MC.g.dort = z.x;
          reist(z, ende);
        },
        // ein Server von früher kennt diese Welt nicht und wirft einen gleich wieder hinaus
        weg: c => Netz.getrennt('mc', c === 1008 && !drin ? 4003 : c),
      }
    );
  }

  /* Nach dem Menü: die letzte Welt im Hintergrund, dazu eine langsame Kamerafahrt */
  function kulisse() {
    MC.ptr = MC.act_ = null;
    const l = welten()[0];
    // schon da: Zurück aus einem Untermenü darf keine andere Welt zeigen
    if (MC.g && MC.g.demo && (!l || l.id === MC.g.id)) return;
    if (!(l && lies(l.id))) frisch('überleben', '');
    MC.g.demo = true;
    MC.g.cx = undefined;
    cam(1);
  }
  return { los, tracht, vergiss, fremde, kulisse };
})();
