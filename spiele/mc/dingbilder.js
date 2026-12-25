'use strict';
/* „Meine Kraft“: die Bilder der Gegenstände und Werkzeuge.
   Läuft nur im Browser. */
MC.dingbilder = (() => {
  const { ton, paint } = MC.malen;
  const { voll } = MC.stoffe;

  function dach(p, c) {
    voll(p, c);
    for (let y = 0; y < 16; y += 4)
      for (let x = ((y >> 2) % 2) * -2; x < 16; x += 4) {
        p(x, y, ton(c, 0.14), 4, 1);
        p(x + 3, y, ton(c, -0.3), 1, 4);
        p(x, y + 3, ton(c, -0.42), 4, 1);
      }
  }

  /* Kleine Bilder als Zeichen: jede Zeile ein Wort, jedes Zeichen eine Farbe. Unten mittig, m = Pixel vom unteren Rand.
     */
  function karte(p, z, f, m = 0) {
    const l = z.split(' '), x0 = Math.round((16 - l[0].length) / 2), y0 = 16 - l.length - m;
    l.forEach((s, y) =>
      [...s].forEach((k, x) => {
        if (k !== '.') p(x0 + x, y0 + y, f[k]);
      })
    );
  }
  const SETZ = '...aca... ..acaab.. .acabaab. .aabcaab. ..babab.. ...anb... ....n.... ....n.... ....n....';
  const BLUME = {
    bluete: '.aca. aabaa .aya. ..s.. .ts.. ..st. ..s.. ..s..',
    tulpe: 'a.a.a acaba acaba .aba. ..s.. t.s.t .tst. ..s..',
    glocke: '..ss. .s..a a.s.c cas.. a.sa. ..sc. t.s.. .ts.. ..s..',
    kugel: '.aca. acaab aabaa abaab .bab. ..s.. ..s.. .ts.. ..s..',
    stern: '.a.a. aacaa .cyc. aacaa .a.a. ..s.. .ts.. ..s..',
    gross:
      '.a.aa.a. aaccccaa .acnnca. aacnncaa .aaccaa. a..ss..a ...s.... .tts.... ...stt.. ...s.... ...s.... ...s....',
    rispe: '...a... ..aca.. a..b..a ca.a.ac .b.s.b. .s.s.s. ..sss.. ...s... ...s...',
    strauch: '...tt..... .tstast... tsacsssat. ssaasstaac tsstacsaas .tssaasst. ..ttsstt.. ....n..... ....n.....',
    farn: '....c.... ...aca... c...a...c .aa.a.aa. ..aaaaa.. a...a...a .aaabaaa. ...aba... .aa.b.aa. ....b....',
    ast: 'a...a...a .a..a..a. ..a.aa.a. a..aa.a.. .aa.aa... ...aaa... ....a.... ....a....',
    pilz: '..aaaa.. .aacaaa. aaaaacaa acaaaaab .bb..bb. ...ww... ...ww... ...ww...',
  };
  /* Gegenstände: a Farbe, b dunkler, c heller, d ganz dunkel, h Holz, w weiß */
  const DING = {
    brocken:
      '...dddd... ..daaaad.. .dacaaabd. .daaabaad. daacaaaabd dabaaacabd dbaaabaabd .dbbaaabd. ..ddbbdd.. ....dd....',
    barren: '....ddddd ...dcccad ..dcccaad .dcccaabd dcccaaabd daaaaabd. dbbbbbd.. ddddddd..',
    juwel: '...dddd... ..dcccad.. .dccaaabd. dcccaaaabd dcaaaaabbd .dcaaabbd. ..dcaabd.. ...dabd... ....dd....',
    staub: '....c.... ...aac... ..acaab.. .aabacaa. acaaabaab aabacaabb .bbbabbb.',
    stock: '.......dd ......dad .....dad. ....dad.. ...dad... ..dad.... .dad..... dad...... dd.......',
    faden: '..aa....a .a..a..a. .a...aa.. ..a....a. ...aaa..a ..a...aa. .a.....a. a..aaa...',
    leder: '.dd...dd. daadddaad .daacaad. ..daaaad. .daaaabd. daacaaabd dabdddaad .d.....d.',
    feder: '.......aa .....aaca ....aacab ...aacab. ..aacab.. ..acab... .dbbb.... .d....... d........',
    knochen: '.......aa. .......aca .....aaaab ....acab.. ...acab... ..acab.... aaaab..... aca....... .ab.......',
    ball: '..dddd.. .daaaad. daccaabd dacaaabd daaaaabd dabaabbd .dbbbbd. ..dddd..',
    stern: '....a.... ....a.... ...aca... ..aacaa.. aaccwccaa ..aacaa.. ...aca... ....a.... ....a....',
    blatt: 'aaaaaaa. acccccaa abbbbbca accccca. abbbbbca accccca. abbbca.. aaaaaa..',
    buch: '.ddddddd. daaaaaad. daccccad. daaaaaad. daccccad. daaaaaad. dwwwwwwd. ddddddddd',
    samen: '...a..... ..aba..a. ...b..aba .a.....b. aba..a... .b..aba.. .....b...',
    aehre: '......aa. .....aca. ....aca.a ...acaaca ..haacaa. ..hhaa... .hh.a.... hh....... h........',
    wabe: '..dddd.. .daaaad. dacddcad dadccdad dadccdad dacddcad .daaaad. ..dddd..',
    fleisch: '...ddddd.. .ddaaaaad. daacccaaad dacwwcaabd daacccaabd .daaaabbd. ..dbbbbd.. ...dddd...',
    fisch: '....ddd..d ..ddaaaddd .daaaacaad dawaaacaab .daaaacaad ..ddaaaddd ....ddd..d',
    apfel: '....h.... ....hss.. .ddahadd. daacaaaad dacaaaaad daaaaaabd daaaaaabd .dabaabd. ..dd.dd..',
    beere: '...ss.... ..s..ss.. .aa..s.aa aacb..aac abbb..abb .aa.aa.a. ...aacb.. ....bb...',
    scheibe: 'dd....... dadd..... daaadd... dadaaadd. daaaadaad dbdaaaaad .sbbbbbs. ..sssss..',
    brot: '......ddd ....ddaad ..ddacaad .dacaacad dacaacabd daacaabd. daaabbd.. .dddd....',
    suppe: '..caac... .aacaaac. ddddddddd dhhhhhhhd .dhhhhhd. ..dhhhd.. ...ddd...',
    kuchen: '..cccccc. .caaaaaac caaaaaaac dhhhhhhhd .dhhhhhd. ..ddddd..',
    eimer: '.dddddddd. dwwwwwwwwd daaaaaaaad dbbbbbbbbd dcwwwwwwbd .dcwwwwbd. .dcwwwwbd. .dcwwwwbd. ..dddddd..',
    auge: '..dddd.. .daccad. dacaaabd dcaddaad daaddabd dbaaaabd .dbbbbd. ..dddd..',
    flasche: '...hh... ...ww... ..dwwd.. .dwaawd. dwaaaawd dwacaawd dwaaaawd .dwwwwd. ..dddd..',
    ruebe_: '......s.s .....sss. ....dass. ...dcaad. ..dcaaad. .dcaaad.. dcaaad... daadd.... .dd......',
  };
  /* Werkzeug: Stiel und Kopf je Stufe */
  const STF = [
      null, ['#a06a3a', '#d09c63'], ['#8f8a86', '#c4bfba'], ['#d8966a', '#fbe0cb'], ['#3fcfc6', '#c9fffa'],
      ['#4c4348', '#8f7f88'],
    ],
    RSTF = [
      null, ['#8f5a30', '#b87a48'], ['#c86c48', '#f0a07c'], ['#cfcfcf', '#ffffff'], ['#4fd8d0', '#c9fffa'],
      ['#4c4348', '#8f7f88'],
    ];
  const KOPF = {
    pick: [[[4, 2, 7, 2], [10, 3, 3, 2], [12, 5, 2, 6], [3, 3, 2, 1]], [[5, 2, 5, 1], [13, 6, 1, 3]]],
    axt: [[[8, 2, 4, 2], [7, 3, 5, 4], [11, 5, 3, 3], [6, 4, 2, 3]], [[8, 2, 3, 1], [6, 4, 1, 2]]],
    schaufel: [[[10, 2, 4, 4], [9, 3, 4, 4]], [[11, 2, 2, 1], [13, 3, 1, 2]]],
  };
  function werkzeug(k, s) {
    const [a, b] = (k === 'ruest' ? RSTF : STF)[s];
    return paint(7, p => {
      if (k === 'ruest') {
        karte(
          p,
          'dd......dd dcad..dabd dcaaddaabd daccaaaabd .dacaaabd. .daaaaabd. .dacaaabd. .daaaaabd. .dbbbbbbd. ..dddddd..',
          { a, b: ton(a, -0.25), c: b, d: ton(a, -0.6) },
          3
        );
        return;
      }
      if (k === 'schwert') {
        for (let i = 0; i < 9; i++) {
          p(5 + i, 10 - i, a, 2, 1);
          p(5 + i, 9 - i, b);
        }
        p(13, 1, b);
        p(3, 8, '#6b4226', 1, 2);
        p(4, 9, '#8f6034', 2, 2);
        p(5, 11, '#6b4226', 2, 1);
        p(3, 12, '#8f6034', 2, 1);
        p(2, 13, '#6b4226', 2, 1);
        p(1, 14, '#8f6034', 2, 1);
        return;
      }
      for (let i = 0; i < 9; i++) (p(3 + i, 13 - i, '#8f6034', 1, 2), p(4 + i, 13 - i, '#6b4226'));
      KOPF[k][0].forEach(q => p(q[0], q[1], a, q[2], q[3]));
      KOPF[k][1].forEach(q => p(q[0], q[1], b, q[2], q[3]));
    });
  }
  return { dach, karte, SETZ, BLUME, DING, werkzeug };
})();
