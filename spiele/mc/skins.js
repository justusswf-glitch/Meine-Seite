'use strict';
/* „Meine Kraft“: eigene Skins wählen, laden, drehen und online zeigen.
   Läuft nur im Browser. */
MC.skins = (() => {
  const { SKIN } = MC.werte;
  const { own, SKINS, skinVon, halb, doll } = MC.figuren;
  const { note } = MC.figur;
  const { wahl, waehle, schalter, einstellungen } = MC.einstellungen;

  /* S.mcs.skin: justus, winter oder die Kennung eines eigenen. Ohne Wahl der erste eigene, falls es einen gibt, sonst
     der von Justus, im Winter die Winterfassung. Die eigenen liegen unter SKEY als Liste aus Kennung id, Name n, Bild b
     und s: schmale Arme. Früher lag dort nur ein Bild, das wird zum ersten Eintrag */
  const SKEY = 'was-justus-zockt-skin',
    // so viel darf ein HD-Skin vom Speicher des Browsers nehmen, dort liegen auch die Welten
    HAUTLAGER = 600000,
    // alle zusammen
    HAUTPLATZ = 1500000,
    skinWahl = () => {
      const k = wahl('skin'), l = haeute();
      if (l.some(s => s.id === k) || SKINS[k] !== undefined) return k;
      if (!k && l.length) return l[0].id;
      return [11, 0, 1].includes(new Date().getMonth()) ? 'winter' : 'justus';
    },
    skinListe = () => [
      { id: 'justus', n: 'Justus', b: SKINS.justus },
      { id: 'winter', n: 'Justus im Winter', b: SKINS.winter },
      ...haeute(),
    ];
  let eigene = null;
  function haeute() {
    if (eigene) return eigene;
    const l = load(SKEY);
    eigene = Array.isArray(l) ? l.filter(s => s && /^[a-z0-9]+$/.test(s.id) && typeof s.b === 'string') : [];
    if (typeof l === 'string') eigene.push({ id: 'eigen', n: 'Eigener', b: l, s: wahl('arme') });
    return eigene;
  }
  /* Ändert die Liste. Vorher frisch gelesen, falls ein zweites Fenster offen ist. Geht das Speichern nicht: false */
  function haeuteNeu(f) {
    eigene = null;
    const l = f([...haeute()]);
    if (!lege(SKEY, l)) return false;
    eigene = l;
    return true;
  }
  /* Lädt ein Bild als Skin. Falsche Größe oder kaputt: null */
  function hautAus(u, schmal, fertig) {
    if (!u) {
      fertig(null);
      return;
    }
    const i = new Image();
    i.onload = () =>
      fertig(
        [64, 128, 256, 512, 1024, 2048].includes(i.width) && (i.height === i.width || i.height === i.width / 2)
          ? skinVon(i, schmal)
          : null
      );
    i.onerror = () => fertig(null);
    i.src = u;
  }
  function setSkin() {
    MC.skin = MC.skin || own();
    const k = skinWahl(),
      s = skinListe().find(s => s.id === k);
    hautAus(s.b, s.s, c => {
      if (k !== skinWahl()) return; // inzwischen anders gewählt
      MC.skin = c || own();
      if ($('skin')) show();
      const e = $('mcArme');
      if (e) schalter(e, MC.skin.schmal);
      hautSenden();
    });
  }
  /* Alle in der Welt sehen den Skin. Er geht in Stücken hinaus, eine Nachricht darf nur 2 KB haben. Kennt der Server
     das noch nicht, fragt er nicht danach (g.haut), und wir schicken nichts */
  function hautSenden() {
    if (!MC.g || !MC.g.on || !MC.g.haut) return;
    const k = skinWahl(), arme = MC.skin.schmal ? 1 : 0;
    if (SKINS[k] !== undefined) {
      Netz.sag(['skin', 0, 1, arme, k]);
      return;
    }
    /* HD: so fein, wie es der Server nimmt, sonst die halbe Größe */
    let s = MC.skin,
      d;
    const zuViel = () =>
      s.width > MC.g.haut || (d = s.toDataURL('image/png').split(',')[1] || '').length > SKIN.MAX[MC.g.haut];
    while (zuViel() && s.width > 64) s = halb(s);
    const n = Math.ceil(d.length / SKIN.TEIL);
    if (!SKIN.PNG.test(d) || d.length > SKIN.MAX[MC.g.haut]) {
      note('Dein Skin ist zu groß, um ihn online zu zeigen.', 4000);
      return;
    }
    for (let i = 0; i < n; i++) Netz.sag(['skin', i, n, arme, d.slice(i * SKIN.TEIL, (i + 1) * SKIN.TEIL)]);
  }
  /* Lädt eine oder mehrere Skin-Dateien in die Auswahl und nimmt den letzten davon */
  async function readSkin(dateien) {
    const sage = m => {
      put('skinMsg', m);
      put('mcSkinM', m);
    };
    let gut = 0, arme = false;
    for (const d of dateien) {
      const u = URL.createObjectURL(d);
      let c = await new Promise(f => hautAus(u, undefined, f));
      URL.revokeObjectURL(u);
      if (!c) continue;
      // neu gemalt gespeichert: ohne alles, was sonst noch in der Datei steckt
      const s = c.schmal;
      while (c.width > 512 || (c.width > 64 && c.toDataURL('image/png').length > HAUTLAGER)) c = halb(c);
      const b = c.toDataURL('image/png'), n = d.name.replace(/\.png$/i, '').slice(0, 24) || 'Eigener';
      let id, voll = false;
      const ging = haeuteNeu(l => {
        const da = l.find(x => x.b === b);
        if (da) {
          id = da.id;
          return l;
        }
        let k = 1;
        while (l.some(x => x.id === 'e' + k)) k++;
        id = 'e' + k;
        voll = l.reduce((a, x) => a + x.b.length, b.length) > HAUTPLATZ;
        return voll ? l : [...l, { id, n, b, s: s ? 1 : 0 }];
      });
      if (voll || !ging) {
        sage('Kein Platz mehr für diesen Skin. Entfern erst einen anderen.');
        return;
      }
      gut++;
      arme = s;
      waehle('skin', id);
    }
    if (!gut) {
      if (dateien.length) sage('Das ist kein Skin. Nimm eine PNG-Datei mit 64 × 64 Pixeln oder einen HD-Skin.');
      return;
    }
    setSkin();
    if ($('mcSkinF')) einstellungen('skin');
    if (gut < dateien.length) sage(`${gut} Skins geladen, ${dateien.length - gut} Dateien waren keine.`);
    else if (gut > 1) sage(`${gut} Skins geladen.`);
    else sage(arme ? 'Skin geladen, mit schmalen Armen.' : 'Skin geladen.');
  }
  /* Die Figur zum Ansehen, für jede Zeichenfläche mit der Klasse figur. Sie dreht sich langsam, mit Maus, Finger oder
     Pfeiltasten dreht man sie selbst. Danach bleibt sie kurz so stehen */
  function drehbar(v) {
    const f = (v.figur = { dreh: 0.5, ruhe: 0, t: performance.now() }),
      dreh = d => {
        f.dreh += d;
        f.ruhe = performance.now() + 4000;
        zeigeSkin(v);
      };
    let x = null;
    v.addEventListener('pointerdown', e => {
      x = e.clientX;
      v.setPointerCapture(e.pointerId);
    });
    v.addEventListener('pointermove', e => {
      if (x === null) return;
      dreh((e.clientX - x) / 50);
      x = e.clientX;
    });
    for (const k of ['pointerup', 'pointercancel']) v.addEventListener(k, () => (x = null));
    v.addEventListener('keydown', e => {
      const d = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key];
      if (!d) return;
      e.preventDefault();
      dreh(d);
    });
  }
  function zeigeSkin(v) {
    const { skin } = MC;
    if (!v || !skin) return;
    if (!v.figur) drehbar(v);
    const f = v.figur, ort = v.getBoundingClientRect(), jetzt = performance.now();
    if (!calm && jetzt > f.ruhe) f.dreh += Math.min(0.1, (jetzt - f.t) / 1000) * 0.4;
    f.t = jetzt;
    if (ort.bottom < 0 || ort.top > innerHeight) return;
    const q = Math.min(2, devicePixelRatio || 1), W = 150, H = 230, j = performance.now();
    if (v.width !== W * q || v.height !== H * q) {
      v.width = W * q;
      v.height = H * q;
    }
    const c = v.getContext('2d');
    c.setTransform(q, 0, 0, q, 0, 0);
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#0004';
    c.beginPath();
    c.ellipse(W / 2, H - 20, 46, 12, 0, 0, TAU);
    c.fill();
    doll(c, skin, W / 2, H - 26, 5.6, calm ? 0.4 : j / 260, 1, 0, f.dreh, 0.2);
  }
  const show = () => {
    zeigeSkin($('skin'));
    zeigeSkin($('mcSkin'));
  };
  return { haeute, skinWahl, skinListe, haeuteNeu, hautAus, setSkin, hautSenden, readSkin, show };
})();
