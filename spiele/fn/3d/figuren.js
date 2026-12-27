'use strict';
/* „Letzte Insel“ in 3D: Figuren, Trachten, Waffen und Werkzeug als Modelle. Eine Figur besteht aus 15 Knochen, jeder
   Eckpunkt hängt an einem: Zusatz = Knochen * 8 + Farbfach (0 eigene Farbe, 1 Hauptfarbe, 2 dunkel, 3 Haare). Wo die
   Knochen sind, rechnet gelenke.js in jedem Bild aus.
   Ein Knochen beginnt in seinem Gelenk, Arme und Beine hängen von dort nach unten. Vorn ist +x, rechts +z. */
FN.koerper = (() => {
  const { WP, RAR, COL, KOENIG, GARDE } = FN.werte;
  const { bau } = FN.modelle;

  const KN = {
    huefte: 0, brust: 1, kopf: 2, oberarm: 3, unterarm: 5, schenkel: 7, wade: 9, fuss: 11, hand: 13, umhang: 14, zahl: 15,
  };
  // Längen, mit denen gelenke.js rechnet
  const MASS = { arm: 9.5, bein: 12.6, hals: 20, schulter: 11, becken: 5.2 };
  const HAUT = '#e9b288', DUNKEL = '#1b2340', GOLD = '#ffd21f', WEISS = '#ffffff';

  const kugel = (b, x, y, z, rx, ry = rx, rz = rx, f = WEISS) => b.ball(x, y, z, rx, ry, rz, () => f, 0, 1, 2);
  // Säule entlang +x
  const rohr = (b, x, y, z, r0, r1, l, k, n = 9) => b.push().move(x, y, z).tilt(-Math.PI / 2).cyl(r0, r1, 0, l, n, k).pop();
  const glied = (b, r0, r1, l) => {
    b.cyl(r1, r0, -l, 0, 9, WEISS);
    kugel(b, 0, 0, 0, r0);
    kugel(b, 0, -l, 0, r1);
  };

  /* ---------- Kopf: Gesicht bei (1, 8, 0), Radius etwa 8,6 ---------- */
  const haar = (b, T) => {
    T(3);
    kugel(b, -1.8, 9.6, 0, 9, 8.6, 9.1);
  };
  const KOPF = {
    // Strohhut mit breiter Krempe
    hut(b, T) {
      haar(b, T);
      T(0);
      b.cyl(17, 16, 12.4, 13.8, 14, ['#f2d27a', '#f7dd92', '#c9a24a']).cyl(9.6, 7.4, 13.8, 20.5, 12, ['#f2d27a', '#f7dd92', null]);
      T(1);
      b.cyl(9.9, 9.5, 13.8, 16, 12, WEISS);
    },
    // runder Hitzehelm mit glühendem Sehschlitz
    helm(b, T) {
      T(2);
      kugel(b, 0, 9.4, 0, 11, 10.8, 10.8);
      b.box(-9, 18, -1.6, 7, 21.5, 1.6, WEISS);
      T(0);
      b.e(1.3).box(7.5, 7.6, -7, 11.6, 11.2, 7, '#ffb347').e(0);
    },
    // Taucherbrille und Schnorchel
    maske(b, T) {
      haar(b, T);
      T(2);
      b.box(6.5, 6.4, -7.4, 9.8, 13, 7.4, WEISS);
      T(0);
      b.e(0.35).box(9.6, 7.6, -6, 10.6, 11.8, 6, '#8ff2ff').e(0);
      b.cyl(1.5, 1.5, 4, 22, 8, '#ff8a1f', 1, 10.4);
      b.cyl(1.9, 1.9, 20, 23, 8, WEISS, 1, 10.4);
    },
    // Wickeltuch gegen den Sand, mit Mundtuch und Zipfel
    tuch(b, T) {
      T(1);
      kugel(b, -0.6, 13.6, 0, 10.8, 6.6, 10.6);
      kugel(b, 1.2, 3.8, 0, 8.6, 4.6, 8.8);
      T(2);
      b.push().move(-0.6, 12.4, 0).roll(0.24).cyl(11, 11, -1.7, 1.7, 14, WEISS).pop();
      b.push().move(-9, 13, 2).tilt(0.35).box(-2.4, -17, -3, 0, 0, 3, WEISS).pop();
    },
    // lange Zipfelkapuze
    spitz(b, T) {
      T(2);
      kugel(b, -1.8, 9.2, 0, 10.4, 10, 10.2);
      b.push().move(-3, 14, 0).tilt(0.5).cyl(8.6, 3.4, 0, 14, 11, WEISS).move(0, 14, 0).tilt(0.55).cyl(3.4, 0, 0, 12, 10, WEISS).pop();
      T(3);
      b.push().move(3.4, 8.6, 0).tilt(-Math.PI / 2).cyl(9.7, 9.2, 0, 1.8, 14, [WEISS, null, null]).pop();
    },
    // große Blüte auf dem Haar
    blume(b, T) {
      haar(b, T);
      T(1);
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        kugel(b, -1 + Math.cos(a) * 8, 19 + Math.cos(a) * 1.6, Math.sin(a) * 8, 5.6, 2.6, 5.6);
      }
      T(0);
      kugel(b, -1, 20, 0, 4.6, 3.6, 4.6, '#ffd84a');
    },
    // Pilzhut mit weißen Tupfen
    pilz(b, T) {
      haar(b, T);
      T(1);
      kugel(b, -0.5, 14.5, 0, 17.5, 9.4, 17.5);
      T(0);
      b.cyl(16, 9, 11.4, 12.2, 14, ['#fff1d6', null, '#fff1d6'], -0.5, 0);
      for (const [x, y, z, r] of [[8, 20.4, 5, 3.2], [-7, 21.6, -6, 3.6], [4, 19.6, -11, 3], [-10, 19.4, 8, 3], [0, 23.2, 2, 3]])
        kugel(b, x, y, z, r, r * 0.6, r, '#fffaf0');
    },
    // Fellkapuze mit dickem Rand
    pelz(b, T) {
      T(2);
      kugel(b, -2, 9.2, 0, 11.4, 11.4, 11.6);
      T(0);
      for (let i = 0; i < 10; i++) {
        const a = (i * TAU) / 10;
        kugel(b, 4.6, 8.6 + Math.sin(a) * 9.6, Math.cos(a) * 9.6, 3.7, 3.7, 3.7, i % 2 ? '#ffffff' : '#dfe9fa');
      }
    },
    // Strickmütze mit Bommel
    bommel(b, T) {
      haar(b, T);
      T(1);
      kugel(b, -0.8, 13, 0, 9.8, 8.6, 9.8);
      T(0);
      b.cyl(10.4, 10.2, 10.4, 14, 13, '#ffffff', -0.8, 0);
      kugel(b, -1.4, 23.4, 0, 4.9, 4.7, 4.9, '#ffffff');
    },
    // lodernde Haare
    flamme(b, T) {
      T(0);
      kugel(b, -2, 9.8, 0, 9.4, 8.8, 9.4, '#ff8a2d');
      b.e(0.9);
      for (const [x, z, h, n] of [[1, 0, 17, 0.1], [-4, -5, 14, 0.4], [-4, 5, 14, 0.4], [-8, 0, 15, 0.8], [3, -5, 10, 0], [3, 5, 10, 0]])
        b.push().move(x, 14, z).tilt(n).cyl(4.6, 0, 0, h, 8, h > 13 ? '#ffb01f' : '#ff5a1f').pop();
      b.e(0);
    },
    // Eiskristalle
    zacken(b, T) {
      haar(b, T);
      T(0);
      b.e(0.25);
      for (const [x, z, h, n, r] of [[2, 0, 13, -0.1, 0], [-3, -6, 16, 0.4, -0.35], [-3, 6, 16, 0.4, 0.35], [-7, 0, 19, 0.8, 0]])
        b.push().move(x, 14, z).tilt(n).roll(r).cyl(3.4, 0, 0, h, 5, '#c9f6ff').pop();
      b.e(0);
    },
    // Kapuze mit Geweih
    geweih(b, T) {
      T(1);
      kugel(b, -1.8, 9.4, 0, 10.4, 10.2, 10.4);
      T(0);
      for (const s of [-1, 1])
        b.push().move(-1, 16, s * 6).roll(s * 0.6).cyl(1.8, 1.4, 0, 12, 8, '#e8d6b0')
          .push().move(0, 6, 0).tilt(-0.9).cyl(1.3, 0.5, 0, 8, 7, '#e8d6b0').pop()
          .move(0, 12, 0).roll(-s * 0.5).cyl(1.4, 0.4, 0, 9, 7, '#e8d6b0').pop();
      kugel(b, -3, 17.4, -7.6, 2, 4, 2.6, '#8a5a28');
      kugel(b, -3, 17.4, 7.6, 2, 4, 2.6, '#8a5a28');
    },
    krone: haar, // die Krone selbst setzt szene.js jedem auf, der eine trägt
    // Helm der Wachen mit Kamm
    visier(b, T) {
      T(0);
      kugel(b, -0.6, 10.4, 0, 10.6, 10, 10.6, '#6d6688');
      b.box(-9, 9, -11, 9.8, 12, 11, GOLD).box(9, 2, -1.4, 11, 12, 1.4, GOLD);
      T(1);
      b.box(-12, 17, -1.6, 5, 25, 1.6, WEISS);
    },
  };

  /* ---------- Rücken: hängt an der Brust, der Umhang an einem eigenen Knochen ---------- */
  const stoff = (b, T, w0, w1, l) => {
    T(2, KN.umhang);
    for (let i = 0; i < 4; i++) {
      const y = (-i * l) / 4, v = (-(i + 1) * l) / 4, p = lerp(w0, w1, i / 4), q = lerp(w0, w1, (i + 1) / 4);
      for (const s of [-1, 1])
        b.quad([-i * 0.8 + s * 0.5, y, -p], [-i * 0.8 + s * 0.5, y, p], [-(i + 1) * 0.8 + s * 0.5, v, q], [-(i + 1) * 0.8 + s * 0.5, v, -q], [s, 0, 0]);
    }
  };
  const RUECKEN = {
    rucksack(b, T) {
      T(2);
      b.box(-18, 2, -7.5, -7, 17, 7.5, WEISS);
      kugel(b, -12.5, 16.6, 0, 5.6, 3.6, 7.5);
      T(1);
      b.box(-20.4, 3.5, -5, -17.5, 10, 5, WEISS);
    },
    tank(b, T) {
      for (const z of [-4.8, 4.8]) {
        T(2);
        b.cyl(4.4, 4.4, 1, 16, 10, WEISS, -12, z);
        kugel(b, -12, 16, z, 4.4);
        T(0);
        b.cyl(1.5, 1.5, 19.5, 23, 7, '#c6d4ee', -12, z).cyl(4.7, 4.7, 6, 8, 10, '#ffe27a', -12, z);
      }
    },
    rolle(b, T) {
      T(1);
      b.push().move(-12, 15, -13).roll(Math.PI / 2).cyl(4.8, 4.8, 0, 26, 11, WEISS).pop();
      T(2);
      b.box(-15.5, 1, -6.5, -7, 11, 6.5, WEISS);
      for (const z of [-8, 6]) b.push().move(-12, 15, z).roll(Math.PI / 2).cyl(5.2, 5.2, 0, 2, 11, WEISS).pop();
    },
    umhang: (b, T) => stoff(b, T, 9, 13, 29),
    brett(b, T) {
      T(3);
      b.push().move(-10.5, 9, 0).roll(0.34).box(-1.4, -21, -5.6, 1.4, 21, 5.6, WEISS);
      kugel(b, 0, 21, 0, 1.4, 6, 5.6);
      kugel(b, 0, -21, 0, 1.4, 6, 5.6);
      T(1);
      b.box(-2, -4, -5.8, -1.2, 4, 5.8, WEISS).pop();
    },
    koecher(b, T) {
      b.push().move(-11, 1, 5).roll(-0.42);
      T(2);
      b.cyl(3.8, 4.6, 0, 19, 10, WEISS);
      T(0);
      for (const [x, z, f] of [[1.5, 0, '#ff5a5f'], [-1.5, 1.6, '#ffffff'], [-1, -1.8, '#ffe500']])
        b.cyl(0.5, 0.5, 19, 28, 5, '#c48a4a', x, z).box(x - 1.6, 24, z - 0.3, x + 1.6, 30, z + 0.3, f);
      b.pop();
    },
    mantel(b, T) {
      stoff(b, T, 12, 17, 34);
      T(0);
      for (let i = 0; i < 7; i++) kugel(b, -4 - Math.cos(i - 3) * 2, 19, (i - 3) * 3.6, 3.5, 3.2, 3.4, i % 2 ? '#ffffff' : '#e8dcf6');
    },
    schild(b, T) {
      T(0);
      b.push().move(-9, 10, 0).tilt(Math.PI / 2).cyl(12.5, 11, 0, 2.6, 14, ['#6d6688', '#8f88ab', '#6d6688']).cyl(4, 2.6, 2.6, 5, 10, GOLD).pop();
    },
  };

  /* Eine Figur in der Tracht t, ohne Farben: die setzt der Shader aus e.c */
  function figur({ kopf, ruck, breit }) {
    const b = bau(), T = (knochen, fach) => b.x(knochen * 8 + fach);
    b.push().size(1, 1, breit);
    T(KN.huefte, 2);
    kugel(b, 0, 0.5, 0, 7.6, 6, 8.8);
    T(KN.brust, 1);
    b.cyl(7.4, 8.8, 3, 13, 12, WEISS);
    kugel(b, 0, 12.6, 0, 8.8, 7.6, 10.4);
    T(KN.brust, 2);
    b.cyl(8.1, 8.1, 2.2, 5, 12, WEISS).cyl(6, 5, 17.4, 20.4, 11, WEISS);
    T(KN.brust, 0);
    b.box(7.2, 2.4, -2, 8.8, 5, 2, GOLD).pop();
    RUECKEN[ruck](b, (fach, knochen = KN.brust) => T(knochen, fach));
    T(KN.kopf, 0);
    kugel(b, 1, 8, 0, 8.6, 8.8, 8.3, HAUT);
    for (const z of [-3.3, 3.3]) {
      kugel(b, 8.7, 8.6, z, 1.1, 2.1, 1.5, '#0b1636');
      kugel(b, 9.5, 9.5, z + 0.4, 0.4, 0.6, 0.5, WEISS);
    }
    kugel(b, 9.4, 6.4, 0, 1.1, 1, 1.2, '#dc9c70');
    KOPF[kopf](b, fach => T(KN.kopf, fach));
    for (let i = 0; i < 2; i++) {
      T(KN.oberarm + i, 1);
      glied(b, 4 * breit, 3.5, MASS.arm);
      T(KN.unterarm + i, 0);
      b.cyl(3, 3.2, -MASS.arm, 0, 9, HAUT);
      T(KN.unterarm + i, 2);
      b.cyl(3.7, 3.6, -MASS.arm + 0.5, -MASS.arm + 4, 9, WEISS);
      kugel(b, 0, -MASS.arm - 1, 0, 4, 4, 3.6);
      T(KN.schenkel + i, 2);
      glied(b, 4.9 * breit, 4, MASS.bein);
      T(KN.wade + i, 2);
      glied(b, 4, 3.4, MASS.bein);
      T(KN.wade + i, 0);
      b.cyl(4.3, 4.6, -MASS.bein, -MASS.bein + 5, 9, DUNKEL);
      T(KN.fuss + i, 0);
      kugel(b, 2.6, 0.2, 0, 7.4, 3.8, 4.4, DUNKEL);
      b.box(-4, -2.8, -3.9, 8.6, -1.4, 3.9, '#c6d4ee');
    }
    return b.fertig();
  }

  /* Krone: für den König und für alle, die eine tragen */
  function krone() {
    const b = bau();
    b.e(0.35).cyl(8.6, 9, 17, 21, 12, [GOLD, '#c98a12', '#c98a12'], -0.6, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      b.cyl(2.9, 0, 21, 28, 6, GOLD, -0.6 + Math.cos(a) * 7.4, Math.sin(a) * 7.4);
    }
    kugel(b, 8.4, 19, 0, 1.4, 1.6, 1.8, '#28d7ff');
    return b.fertig();
  }

  /* ---------- Waffen: Eigene Formen, jede am Umriss zu erkennen. Der Griff liegt bei 0, der Lauf zeigt nach +x. Der
     Körper trägt die Farbe der Seltenheit ---------- */
  const griff = b => b.push().tilt(-0.25).box(-2.4, -9, -1.9, 1.8, 0, 1.9, DUNKEL).pop();
  const WAFFE = {
    // kurz und rund, mit dicker Mündung
    pistole(b, R) {
      griff(b);
      b.box(-4, 0, -2.6, 8, 5.4, 2.6, R);
      rohr(b, 7, 2.9, 0, 2.3, 2.3, 4, '#c6d4ee');
      rohr(b, 11, 2.9, 0, 3.4, 3.4, 3.2, DUNKEL);
      b.box(-3, 5.4, -0.8, -1, 7, 0.8, DUNKEL);
    },
    // Tragebügel, gebogenes Magazin, Schulterstütze
    sturm(b, R) {
      griff(b);
      b.box(-6, 0, -2.8, 13, 6, 2.8, R).box(-17, -4, -2, -13, 6, 2, DUNKEL).box(-14, 1.5, -1.4, -5, 4.5, 1.4, DUNKEL);
      b.push().move(7, 0, 0).tilt(-0.12).box(-2.6, -8, -1.8, 2.6, 0, 1.8, DUNKEL).move(0, -8, 0).tilt(0.45).box(-2.6, -7, -1.8, 2.6, 1, 1.8, DUNKEL).pop();
      b.box(-2, 6, -1, 0, 10, 1, DUNKEL).box(8, 6, -1, 10, 10, 1, DUNKEL).box(-3, 9, -1.2, 11, 11, 1.2, DUNKEL);
      rohr(b, 13, 3.2, 0, 1.6, 1.6, 9, '#c6d4ee');
      rohr(b, 19, 3.2, 0, 2.6, 2.2, 5, DUNKEL);
    },
    // Trichterflinte: weiter Schalltrichter, Holzschaft, Pumpgriff
    schrot(b, R) {
      b.push().tilt(0.3).box(-17, -3, -2.2, -3, 3, 2.2, ['#a86f36', '#8a5a28', '#6b3d1a']).pop();
      b.box(-5, -1, -3.2, 6, 6, 3.2, R);
      rohr(b, 6, 2.8, 0, 3.4, 3.2, 8, DUNKEL, 11);
      rohr(b, 14, 2.8, 0, 3.4, 7.2, 8, [R, null, null], 13);
      rohr(b, 21.4, 2.8, 0, 6.6, 6.6, 0.3, DUNKEL, 13);
      b.box(7, -3.4, -3, 13, -0.6, 3, '#a86f36');
    },
    // sehr lang und dünn, dickes Fernrohr, Zweibein
    fern(b, R) {
      griff(b);
      b.box(-6, 0, -2.4, 9, 5, 2.4, R).box(-18, -3.4, -1.8, -5, 3.4, 1.8, '#8a5a28');
      rohr(b, 9, 2.6, 0, 1.5, 1.2, 22, DUNKEL);
      rohr(b, 30, 2.6, 0, 2.4, 2.4, 4, '#c6d4ee');
      rohr(b, -4, 9, 0, 2.6, 2.6, 9, DUNKEL, 11);
      rohr(b, 5, 9, 0, 2.6, 3.9, 4, DUNKEL, 11);
      rohr(b, 8.9, 9, 0, 3.3, 3.3, 0.3, '#5fe0ff', 11);
      b.box(-1, 5, -0.8, 1, 7, 0.8, DUNKEL).box(4, 5, -0.8, 6, 7, 0.8, DUNKEL);
      for (const s of [-1, 1]) b.push().move(20, 2, 0).roll(s * 0.5).box(-0.7, -9, -0.7, 0.7, 0, 0.7, DUNKEL).pop();
    },
    // Blitzgabel mit glühendem Kern
    koenig(b, R) {
      griff(b);
      b.box(-9, -1, -3.4, 9, 7, 3.4, '#5b2fd6').box(-16, -2, -2, -8, 5, 2, R);
      for (const s of [-1, 1])
        b.push().move(8, 3, s * 1.5).turn(s * 0.24).box(0, -1.6, -1.4, 13, 1.6, 1.4, R).move(13, 0, 0).turn(-s * 0.5).box(-0.6, -1.4, -1.3, 11, 1.4, 1.3, R).pop();
      b.e(1.4);
      kugel(b, 13, 3, 0, 3.2, 3.2, 3.2, '#c79bff');
      kugel(b, 0, 7.4, 0, 3, 2.4, 2.4, '#c79bff');
      b.e(0);
    },
  };
  function waffe(k, r) {
    const b = bau();
    WAFFE[k](b, RAR[r] || RAR[0]);
    return b.fertig();
  }
  /* Werkzeug zum Abbauen: ein Doppelhammer */
  function hammer() {
    const b = bau();
    rohr(b, -7, 0, 0, 1.5, 1.7, 30, '#a86f36');
    b.box(17, -4, -3.4, 24, 4, 3.4, '#5b6b8f');
    for (const s of [-1, 1]) b.push().move(20.5, s * 4, 0).size(1, s, 1).cyl(4, 5.2, 0, 6, 9, ['#c6d4ee', '#e6eefa', null]).pop();
    b.box(18.5, -4.4, -3.8, 22.5, 4.4, 3.8, '#ffb01f');
    return b.fertig();
  }

  const name = t => t.kopf + '_' + t.ruck; // Tracht als Schlüssel
  /* Alle Modelle zu Figuren in M eintragen */
  function alle(M) {
    M.figur = {};
    for (const [, , , t] of [...COL, KOENIG, GARDE]) M.figur[name(t)] = figur(t);
    M.krone = krone();
    M.hammer = hammer();
    M.waffe = {};
    for (const k in WP) M.waffe[k] = RAR.map((_, r) => waffe(k, r));
    return M;
  }
  return { KN, MASS, name, alle };
})();
