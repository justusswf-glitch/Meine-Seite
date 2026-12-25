'use strict';
/* „Meine Kraft“: Skins und die Spielfigur daraus.
   Läuft nur im Browser. */
MC.figuren = (() => {
  const leer = (n = 64) => {
    const c = leinwand(n), x = c.getContext('2d');
    return [
      c,
      (X, Y, W, H, k) => {
        x.fillStyle = k;
        x.fillRect(X, Y, W, H);
      },
    ];
  };
  /* Eigene Standardfigur im üblichen 64×64-Skin-Raster (Seite, Vorderseite, Seite, Rücken) */
  function own(a = '#e8a52a', b = '#cf8e1c', d = '#b97c14') {
    const [c, f] = leer();
    f(8, 0, 8, 8, '#d8402f');
    f(0, 8, 24, 8, '#e0a077');
    f(24, 8, 8, 8, '#6b3a1c');
    f(0, 8, 32, 3, '#d8402f');
    f(0, 10, 32, 1, '#f4ead8');
    f(0, 11, 5, 4, '#6b3a1c');
    f(19, 11, 5, 4, '#6b3a1c');
    f(3, 12, 1, 2, '#c98558');
    f(9, 12, 2, 1, '#fff');
    f(13, 12, 2, 1, '#fff');
    f(10, 12, 1, 1, '#2b1a10');
    f(13, 12, 1, 1, '#2b1a10');
    f(11, 14, 2, 1, '#a8583c');
    f(16, 16, 24, 16, a);
    f(16, 16, 24, 6, '#1fa093');
    f(22, 22, 2, 3, '#1fa093');
    f(23, 25, 2, 7, d);
    f(16, 30, 24, 1, '#6b4226');
    f(23, 30, 2, 1, '#ffe08a');
    f(16, 22, 4, 8, b);
    for (const [X, Y] of [[40, 20], [32, 52]]) {
      f(X, Y - 4, 16, 16, a);
      f(X, Y + 8, 16, 1, d);
      f(X, Y + 9, 16, 3, '#e0a077');
    }
    for (const [X, Y] of [[0, 20], [16, 52]]) {
      f(X, Y, 16, 12, '#3d4a6b');
      f(X, Y + 9, 16, 3, '#4a2c18');
    }
    return c;
  }
  /* Die beiden Skins von Justus als PNG im Text, so braucht es keine Bilddatei. Laden sie nicht, gilt die gemalte Figur
     */
  const SKINS = {
    justus:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAACNFBMVEUAAAAAAAD/////AAD6/P44OjhBQUH5+vw8Qj7LzMtERV1PUG3l5eU/Q0I9QD5dZF9ISkm/bIA/Pz88Pjw8QD1BREItLCwiIiKCrLajYFxFRUUyNDRoamk9Qj9CRkRERFw8PDzBsqwuLi4oKClFR1s/RkFbXXc0NDTgq6s6OjpBQkIsjM9VWlYmaZjr2tZGSkhAQEAiIiNdYF5YdVo+Pj4kGxc1OjZmZ2fY19c/QkFFR0Y5Ok0oKSgnHRkxMTHMrIDn5+dlZopETEc1ODZ0n6zkp4JHSUjJqHzg398uMjA+REA4PjpcXFzUoaFERkRDRUQsLC3juB1OVFBISkhSVVMpKCg5OjpCSEQ+QkA4PDoxMjJaWnpPT2xazyw6PDw1NTVWXllPT08wMDBFR1o6O077/f89Pj4zMzNTW1VZYFw4ODhKTErbxcA3PDgsLS1aW3tQUlFUWFY8RD9YXFktLS09PT1PUGxERVw3NzdBRkPt7e3PLCxzpa5YX1o6QDxESEVARkJFRlsjIiJQUmhJS0o5O00oKCj5+fstLC1QUWhNVE/VtIlFSEZeXl4mJib5+/1ESkaCm6Y/RkIsLCxbXXZdYl81NjZdZmAyMjI5OU0tLSxkZ2Q6Pjyfj1AjIyJWXFhAQkE/REKRg0o1NDRAQEFQUmkiIyI6PDtERERXYVlIqSI/QEA4OzkwMTFCQkI0OjU5Ok41PDcsLSxaW3pISUioIyNBSENlZong6/85QDtCSkQ6Qjw9a0j5AAAAvHRSTlMAQEBA/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////5a+gfYAAATLSURBVHjatZaNf1JVGMdvmeWQqMUIepmstmiRrdUS2dRQN+0GjiKTDV1R4TDXmDaPezFtw+x63dBIipKuvZgTK7qRVpr+cz3nnPsO7DL26ffhvpzDeb73ee495zkPw0h6TZIXFE12v82sVDJAiAr9tliyrWHA7/n+aD75Y7RiwGKAYQKL5oBni3lb/nXvgw17MDaW7x+L7RcqRwTIzxSQF57w2pP7f6oyJBCox4Ni/9dHP37L291wCMn+YwtHX7b1rtiwlkqlUqWRtvNLE5UGBysIur6kYzYUc7zoSxbbYrMt4WBLdMNv2YzdEQvZbDv7NvxR6uzsLGFXFgOKU4MAkBtMam/x7vysb9KxaZt9ctumoC9zZy4z9E927fXJtY5QS5ABgsEFfU/vnXCwd7fXfn77lei7V7Y/GZt7Y04Q+mKZvvns7LAvhQOufAWaRl9wKLM36bNtPHE5M3/5xGZ7i8MuCNngM97wR95W+xnTr5AVLjpiWVvmw80PdQ5+980PtslkKFX8a11r2/C/tlDqU8NDK90Ziu60t2bP2N47duqXw4c3nlon3A0Pt118OBXMRsN/hrJ1zQUEYlnWL7cncAfi6QUk9/NwvwtUAcAjWavVrwJxj2Q/oQJQLQAyAibQwgIFFLQeLAPgkR+kGQgA6AR73gxAok2PJpATqTo5Pr7QdVLTgW4gnXheB0gvjSbKln3OfYijGJera9zlQnIMBRqJrIIOMOXkps55bnssR45YnNcOjBCfn3INdLmk1xjBvwh9roLUAKZv3pxOL32VWL9jx/qRAwAg41wDkgPEmgLelCC8HrBlenrL5+l0GnvgHhlxUystgIjcctSBCR0gjiW+L0mMUx9dPc09UtyRTyLvRJ5HnEEGgEQQxTidPj3NjzVLsyjyd+TXyAtIO06EWz0A/hGxOfwjh9DcQ52lMSAtQKwEsKxIFFcBuq8IR1yNFQ9TARfYCyzb1OQnghVFvzoGFOSlQN49BcQxIK4DXLVetYIoAG4qvoK0HnYZRK3vXcMcYg+xeCmrHpCZWCdgzT3qomBZZlUCc78mQ9TIPHUDloHUJqwyBEkz5PwIHF3M8bpC4JwMc0OxniFz/Fs4xhnm1WrGVRhOZWXIN9cZZkDyQ2uPGJQjt4WcSRzP6S4m+gJ0Hwhfz4JIp6i+DsWDXE72QL4sIwJ4RR+orJfwyQzwAT4dX8XHfFp6lQ1PIrJY76/PluQDmMbyamSo7cDKQrBaMUJtkxnwM6rLFvIBDQED5FAeJ+fuhhcTTiBKOKRdKFTdlbXykxWtAVitaptfMYDXA4weoP8jBLIaZ/CK5LiO0Q4455xbt/JyXiXS7YkGwfLgrlFzS9lzeymd45zfu2HWS7s6BRQkAKoSSLu0QPAunfAkzk3dujUlbffw5AKPEeDAo8QMMe0MaueqvgpcJ3gAgOsGAlCKPQLgTfMz8SDxWRrXDbhegJjUykACwKOhg6MeaBLK2QdAZYulfLCj42AZdMntvsRxTsh5HE4CpC7AN6eV5FDFA2UT3rNH3ohJGzehJZp+SmPBoa1gdHVBrUkk1wtae7kuqArw0xKVZUlikHbppialrakL9IWFhkDzgRaIKwZaOPirb+tGAA4BJwa4ypmJpYWDKeA/bDbXd0H59OkAAAAASUVORK5CYII=',
    winter:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAABQVBMVEUAAACxkHk8Qj4/Q0I9QD5dZF9ISkk8Pjw8QD1BREIyNDRoamk9Qj88PDz+/Nk0NDTgq6tBQkJVWlZyWEdNNTJAQEDd0b1RQDZdYF4kGxc1OjZmZ2c/QkGZdmFfSj0nHRmffGfn5+dETEc1ODZZQzVUOTYuMjA+REA4PjrUoaFERkROVFBSVVNULSg5OjpCSEQ+QkA4PDoxMjI6PDxWXll/UjE9Pj5TW1VZYFzTtY04ODjo3co3PDiZZDtQUlFUWFY8RD+igm1YXFlBRkPt7e3o3byWeWVYX1o6QDxARkJJS0pNVE9pTz5eXl5FSEaHWDVESkY/RkJdYl81NjZdZmDMqXpkZ2Q6Pjyfj1BWXFhAQkE/REKRg0pYLyo6PDtXYVmsjHY4OzldQDwwMTGSXjg1PDdtU0NISUhhNjA5QDs6Qjw2lzucAAAAa3RSTlMA/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////0f/bR8AAAM0SURBVHja3ZZ/Q9MwEIZbrM5fi44JFZEyHAiirQ7dREoHRSgqE6ZTh8qw1Dmr3/8DeEmaNO26rWX6j29Zm4zcs7tLc4kkBfL9Dsj3CyCjNvVIiqvToZ9BYoC20S4rlVq+374T3AaImMPne6tstGpfjCQHhrrAADdOW0rrfuGClFVgq+tw29holTcqa+3MAB8nAW6t9tVCrrb2NTPAnKbXafl9fethYSozAJn0qpV3Duq3lbv9A4iSk9fxTcQAyCTzyQWxcRfhL/pOBFMLAPLP4IoCfArYw2yMN9mvBuakrWMPTvOVl5dXiQc6MdV1Mi3UATRNPZhG4Wul6wwAIWxfmZnPbc/PLN8RQvB95v+o+fdR7u3CifH0ZOFaBfm6LgCSGUKOTEQ8UCZ3jw9fH+/O5rAHvhnmFCVOOoJpg8DgarZN30fK4fPZizcffPrwWdlG0P85cT3/5JeysvkqsDg7iz5DPTbuIbP5Rnm2s/9tfX1yf6L9G+3l313aXG4aqz9WmqleIq80V+p2u0esr2par6dpqhOIfW/bjtNoLC6OBPQCjQMo5MYBQAD1LQgiFcDDAgDRXMlTcfS93kGdPlWWD5uIIW07CvCWbhEteR4YcCPcpndVSw3Aw6JGVC5R2BsIkEFkqAteyHExgCwPBWAV5TEBdgyQOgQ2pGirPbtPCUl8gWVZH4mgGXoAiUzjgYVVrR4RQTPMgRwBkG+ScmBR9QHsWPpc1xnigQAIcxCPvuiI4oAuFQVAwxmgBtFioEajb0FF6kHkkVIi4Fz6qwAt8sgoCFxjAHjidYlbGfKhYSOoahIsaOKEOtycrgWPd3hdVlP+aDLg/CngKqYFDPYA52EMQFFS0wFIPZAkXg8iEzpeDvj7QAQVQA6rgFAP0goqgBtWgSH1QPAgIqgAQhUYUg/YAGFIduE9MoRhnG0nFpH/FMDOCezcwHYiVptHAtgWx7a8dACPqw8gng7wxnJOQLi9Zw4hHeBfhjAyiaQOBGUBROuCZfF+Og8EkUVVrVpslfIcFMUcyLQ8yIMAlhUDuPR4wD1waXlwEwzifb6/F8VzgUPLg8MAXa6jeJ+dB9j5IO7xH6Vw5pHKZBOmAAAAAElFTkSuQmCC',
  };
  /* Macht aus einem geladenen Bild einen Skin für doll(). Alte Skins (64×32) haben nur einen Arm und ein Bein, die
     andere Seite ist ihr Spiegelbild. schmal: drei statt vier Pixel breite Arme, ohne Angabe sagt es der Skin selbst */
  function skinVon(bild, schmal) {
    const f = bild.width / 64, [c] = leer(bild.width), x = c.getContext('2d'), alt = bild.height < bild.width;
    x.drawImage(bild, 0, 0);
    if (alt)
      for (const [u, v, U, V] of [[0, 16, 16, 48], [40, 16, 32, 48]])
        for (const [a, b, w, h, A] of [
          [4, 0, 4, 4, 4], [8, 0, 4, 4, 8], [0, 4, 4, 12, 8], [4, 4, 4, 12, 4], [8, 4, 4, 12, 0], [12, 4, 4, 12, 12],
        ]) {
          x.save();
          x.translate((U + A + w) * f, (V + b) * f);
          x.scale(-1, 1);
          x.drawImage(bild, (u + a) * f, (v + b) * f, w * f, h * f, 0, 0, w * f, h * f);
          x.restore();
        }
    // bei schmalen Armen bleiben je Fläche zwei Spalten übrig: durchsichtig, bei manchen Skins auch ganz schwarz oder
    // weiß
    const rest = [[54, 20, 2, 12], [50, 16, 2, 4], [46, 52, 2, 12], [42, 48, 2, 4]].map(
        q => x.getImageData(...q.map(n => n * f)).data
      ),
      ganz = z => rest.every(d => d.every((v, i) => i % 4 === 3 || v === z)),
      leerer = !rest[0].some((v, i) => i % 4 === 3 && v);
    c.schmal = schmal === undefined ? !alt && (leerer || ganz(0) || ganz(255)) : !!schmal;
    // die unterste Schicht ist wie im Original nie durchsichtig, nur die leeren Spalten bleiben als Merkmal stehen
    x.globalCompositeOperation = 'destination-over';
    x.fillStyle = '#000';
    for (const q of [[0, 0, 32, 16], [0, 16, c.schmal ? 54 : 56, 16], [16, 48, 32, 16]])
      x.fillRect(...q.map(n => n * f));
    x.globalCompositeOperation = 'source-over';
    return c;
  }
  /* Das Gesicht eines Skins von vorn, mit Hut oder Haaren darüber, für die Auswahl */
  function gesicht(v, s) {
    const c = v.getContext('2d'), f = s.width / 64, n = v.width, r = n / 18;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, n, n);
    c.drawImage(s, 8 * f, 8 * f, 8 * f, 8 * f, r, r, n - 2 * r, n - 2 * r);
    c.drawImage(s, 40 * f, 8 * f, 8 * f, 8 * f, 0, 0, n, n);
  }
  /* HD-Skins (128 bis 2048 Pixel) sind ein Vielfaches davon. halb: dieselbe Haut halb so fein */
  const halbe = new WeakMap(),
    halb = s => {
      let c = halbe.get(s);
      if (!c) {
        [c] = leer(s.width / 2);
        c.getContext('2d').drawImage(s, 0, 0, c.width, c.width);
        c.schmal = s.schmal;
        halbe.set(s, c);
      }
      return c;
    };
  /* Ein Skin, zerlegt in Haut und zweite Schicht, je hell und im Schatten für die Seitenflächen. Auf einem Blatt würde
     am Rand einer Fläche der Nachbar aus der anderen Schicht aufblitzen */
  const HAUTPLATZ = [[0, 0, 32, 16], [0, 16, 56, 16], [16, 48, 32, 16]],
    HUELLPLATZ = [[32, 0, 32, 16], [0, 32, 64, 16], [0, 48, 16, 16], [48, 48, 16, 16]],
    zerlegt = new WeakMap(),
    schichten = s => {
      let l = zerlegt.get(s);
      if (!l) {
        l = [HUELLPLATZ, HAUTPLATZ].map(weg =>
          [0, 1].map(dunkel => {
            const [c, f] = leer(s.width), x = c.getContext('2d');
            x.drawImage(s, 0, 0);
            for (const q of weg) x.clearRect(...q.map(n => (n * s.width) / 64));
            x.globalCompositeOperation = 'source-atop';
            if (dunkel) f(0, 0, s.width, s.width, '#14081048');
            return c;
          })
        );
        zerlegt.set(s, l);
      }
      return l;
    };
  /* Figur aus sechs Quadern, gerade projiziert: Jede Fläche ist ein Parallelogramm, das geht mit transform().
     Füße bei (x,y), k Pixel je Skin-Pixel. flip: schaut nach rechts (1) oder links (-1), arm: Schlag, unter 0 beide
     Arme vor. dreh: Drehung in rad, 0 schaut her. hoch: so weit blickt man von oben darauf. kopf: so weit hebt die
     Figur den Kopf, in rad */
  function doll(c, s, x, y, k, walk = 0, flip = 1, arm = 0, dreh = 0.85 * flip, hoch = 0, kopf = 0) {
    // feiner als der Bildschirm bringt nichts und flimmert
    if (s.width > 64) {
      const m = c.getTransform(), px = k * Math.hypot(m.a, m.b) * 1.4;
      while (s.width > 64 && s.width / 64 > px) s = halb(s);
    }
    const F = s.width / 64,
      sw = Math.sin(walk) * 0.62,
      blatt = schichten(s),
      S = Math.sin(dreh),
      C = Math.cos(dreh),
      N = Math.sin(hoch),
      H = Math.cos(hoch),
      A = s.schmal ? 3 : 4;
    // Skin-Koordinaten (rechts, unten, vorn) auf den Bildschirm, das Dritte ist die Nähe
    const wohin = (X, Y, Z) => {
      const d = Z * C - X * S;
      return [X * C + Z * S, Y * H + d * N, d * H - Y * N];
    };
    /* Mitte oben X, Y, Größe w h d, Platz im Skin u v und für die zweite Schicht a b, r: Winkel, g: Höhe des Gelenks */
    const teil = (X, Y, w, h, d, u, v, a, b, r = 0, g = 0) => {
      const sr = Math.sin(r),
        cr = Math.cos(r),
        ort = (p, q, z) => wohin(X + p, Y + g + (q - g) * cr - z * sr, (q - g) * sr + z * cr);
      return {
        nah: ort(0, h / 2, 0)[2],
        male() {
          for (const [U, V, e, [L, D]] of [[u, v, 0, blatt[0]], [a, b, h === 8 ? 0.5 : 0.25, blatt[1]]]) {
            const l = -w / 2 - e, R = w / 2 + e, o = -e, m = h + e, z = d / 2 + e;
            for (const [bild, tx, ty, tw, th, p, q, n] of [
              [D, U + d + w, V + d, d, h, [R, o, z], [R, o, -z], [R, m, z]],
              [D, U, V + d, d, h, [l, o, -z], [l, o, z], [l, m, -z]],
              [D, U + 2 * d + w, V + d, w, h, [R, o, -z], [l, o, -z], [R, m, -z]],
              [D, U + d + w, V, w, d, [l, m, z], [R, m, z], [l, m, -z]],
              [L, U + d, V, w, d, [l, o, -z], [R, o, -z], [l, o, z]],
              [L, U + d, V + d, w, h, [l, o, z], [R, o, z], [l, m, z]],
            ]) {
              const P = ort(...p),
                Q = ort(...q),
                O = ort(...n),
                ax = (Q[0] - P[0]) / tw,
                ay = (Q[1] - P[1]) / tw,
                bx = (O[0] - P[0]) / th,
                by = (O[1] - P[1]) / th;
              if (ax * by - ay * bx < 0.01) continue; // schaut weg
              c.save();
              c.transform(ax, ay, bx, by, P[0], P[1]);
              c.drawImage(bild, tx * F, ty * F, tw * F, th * F, 0, 0, tw + 0.04, th + 0.04);
              c.restore();
            }
          }
        },
      };
    };
    const vor = arm < 0 ? arm : 0,
      // ein schwingendes Bein rückt in den Körper hinein, sonst klafft an der Hüfte ein Spalt
      huefte = -12 - 2.2 * Math.abs(Math.sin(sw));
    c.save();
    c.imageSmoothingEnabled = false;
    c.translate(x, y);
    c.scale(k, k);
    const nah = (p, q) => p.nah - q.nah;
    [
      // die Beine zuerst, der Körper verdeckt ihre Ansätze
      ...[
        teil(1.95, huefte, 4, 12, 4, 16, 48, 0, 48, -sw),
        teil(-1.95, huefte, 4, 12, 4, 0, 16, 0, 32, sw),
      ].sort(nah),
      ...[
        teil(4 + A / 2, -24, A, 12, 4, 32, 48, 48, 48, sw - vor, 2),
        teil(0, -24, 8, 12, 4, 16, 16, 16, 32),
        teil(0, -32, 8, 8, 8, 0, 0, 32, 0, kopf, 8),
        teil(-4 - A / 2, -24, A, 12, 4, 40, 16, 40, 32, Math.abs(arm) - sw, 2),
      ].sort(nah),
    ].forEach(p => p.male());
    c.restore();
  }
  /* Haut für zweibeinige Monster: Gesicht als Rechtecke [x, y, Breite, Höhe, Farbe] auf der Vorderseite des Kopfs (8
     bis 16) */
  const haeute = {};
  return { leer, own, SKINS, skinVon, gesicht, halb, doll, haeute };
})();
