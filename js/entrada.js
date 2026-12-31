/* RÉGIS REGI · portfólio — entrada: a TV acorda

   Um monitor de tubo no escuro. Acende um traço de luz; o traço abre como um
   olho, feito só das linhas de varredura da tela; a câmera entra nele; as
   linhas se acalmam e o que sobra delas é o nome, no lugar exato em que ele
   está na página. Menos de 3 segundos, sem corte e sem clarão.

   A referência é a "Magnet TV" do Nam June Paik (1965): um ímã encostado no
   tubo entorta a imagem em curvas. Aqui são quatro, espelhados em volta do
   centro. A trama é um desenho só do começo ao fim, em WebGL:
   1. LINHAS   cada linha da tela é uma fita de luz; a placa calcula a dobra e
               o borrão de movimento;
   2. HALO     a imagem é reduzida e somada de volta: o brilho em volta das
               linhas, e o reflexo no plástico e na mesa;
   3. CENA     o aparelho, o vidro, as cores que se abrem como num prisma e a
               cortina, que no fim abre do nome para fora e mostra a página.

   Regras:
   - UMA VEZ POR VISITA (sessionStorage) e nunca para quem chega com endereço
     direto (#gestao, #dot): quem decide é o script do <head>, que põe a classe
     "tv" no <html> antes da primeira pintura. Sem a classe, nada aqui roda.
     Para rever: regisregi.com/?tv
   - NUNCA PRENDE. Clique, toque, tecla ou rolagem pulam para o site. Sem
     placa de vídeo, ou com ela lenta demais, o site abre sem a cena. Se este
     arquivo não carregar, o <head> tira a cortina sozinho.
   - A página por baixo fica parada e inteira: a cena não mexe em nada dela. */
(function () {
  var raiz = document.documentElement;
  if (!raiz.classList.contains("tv")) { return; }
  clearTimeout(window.tvPrazo);
  try { sessionStorage.setItem("tv", "1"); } catch (err) {}

  /* a linha do tempo, em ms: [começa, termina] */
  var SALA = [0, 500], TRACO = [120, 640], LUZ = [100, 420], PALPEBRA = [420, 1300],
      IMA_VEM = [340, 1460], IMA_VAI = [1300, 2420], OLHO = [560, 1500], CAMPO = [900, 2500], CAMERA = [500, 2350],
      APAGA = [1600, 2560], NOME = [1840, 2480], CHEIO = [2050, 2480], CORTINA = [2360, 2880],
      TOPO = 2450, FIM = 2900, PULO = 260, ESPERA = 1400;

  var tela = document.createElement("canvas");
  tela.className = "tv-entrada";
  tela.setAttribute("aria-hidden", "true");
  tela.style.background = "#000";
  document.body.appendChild(tela);
  raiz.classList.add("tv-arma");

  /* ---------- os desenhos da placa ---------- */
  var TUDO = `#version 300 es
out vec2 p;
void main() { p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

  /* o vidro do tubo: cantos redondos e lados levemente abaulados. Meia altura = 1 */
  var VIDRO = `
float caixa(vec2 q, vec2 b, float r) { vec2 d = abs(q) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
float vidro(vec2 q) {
  vec2 k = min(q * q / vec2(1.777, 1.), 1.);
  return caixa(q / (1. + vec2(.030 * (1. - k.y), .034 * (1. - k.x))), vec2(1.3333, 1.), .17);
}`;

  var LINHA_V = `#version 300 es
precision highp float;
uniform vec2 uJan, uFoco, uGrade, uCont;   // janela; ponto da página no centro da trama; meio-tamanho dela; linhas e segmentos
uniform float uRaio, uMin, uPasso, uFase, uCheio, uLuz;
uniform vec4 uA[2], uB[2];                 // agora e um quadro atrás: escala, campo, ângulo e força dos ímãs | centro, traço, pálpebra
out vec2 vPag; out vec4 vLado; out vec3 vCor;

vec3 ima(vec2 p, vec2 polo) {
  vec2 d = p - vec2(-.42, .1), b; float r2 = dot(d, d) + .1;
  b = (3. * dot(polo, d) * d / r2 - polo) / r2;
  return vec3(-.05 * b.y, .05 * b.x, .12 * dot(polo, d) / r2);
}
// onde cai na tela um ponto da trama: x, y, distância, quanto a pálpebra já abriu
vec4 leva(vec2 n, int k) {
  vec4 a = uA[k], b = uB[k];
  vec2 p = n * vec2(b.z, 1.) / a.y, polo = vec2(cos(a.z), sin(a.z)), E = vec2(-1., 1.);
  vec3 q = ima(p, polo), r = q;
  q = ima(p * E, polo);  r += vec3(q.xy * E, q.z);
  q = ima(p * -E, polo); r += vec3(q.xy * -E, q.z);
  q = ima(-p, polo);     r += vec3(-q.xy, q.z);
  p += a.w * r.xy;
  p += a.w * 1.2 * p * exp(-dot(p, p) / .03);         // o globo: as linhas do meio se afastam e se juntam na volta
  float lid = b.w * exp(-p.x * p.x / (.3 + b.w * b.w)), y = pow(abs(p.y) / lid, 3.) + 1.;
  p.y /= pow(y, .3333);                               // a pálpebra segura as linhas e vai soltando do meio para fora
  float z = 1. / (1. + .42 * a.w * r.z);
  return vec4(b.xy + p * a.y * uRaio * z * a.x, z, pow(y, -.8));
}
void main() {
  float lado = float((gl_VertexID & 1) * 2 - 1), i = float(gl_InstanceID), S = uA[0].w;
  vec2 uv = vec2(float(gl_VertexID >> 1) / uCont.y, (i + .5) / uCont.x) * 2. - 1.;
  vec2 n = uv * uGrade / uRaio, e = vec2(uGrade.x / uRaio / uCont.y, 0.);
  vec4 a = leva(n, 0);
  vec2 t = leva(n + e, 0).xy - leva(n - e, 0).xy; float c = length(t); t = c > 1e-5 ? t / c : vec2(1., 0.);
  vec2 nor = vec2(-t.y, t.x);
  // meia grossura: o fio (e o fio da letra), mais grosso fora de foco e com o borrão de quem anda
  float zoom = uA[0].x * a.z, foco = zoom * (1. + 5. * S * abs(a.z - 1.)), borra = .30 * abs(dot(a.xy - leva(n, 1).xy, nor));
  vec2 sig = max(vec2(.13, .13 + .45 * uCheio) * uPasso * foco, uMin); sig = sqrt(sig * sig + borra * borra);
  float ext = 2.7 * max(sig.x, sig.y);
  vPag = uFoco + uv * uGrade + vec2(0., lado * ext / zoom);
  vLado = vec4(lado * ext / sig, uPasso * zoom / (sig * 2.5066));   // fina é mais quente; grossa, a mesma luz espalhada
  // a cor: pulsos de luz que saem do meio, mais quentes na linha do centro
  float ny = abs(n.y), f = .5 + .5 * sin(ny * 11. - uFase * 3.2 - 1.1 * cos(n.x * 2.6)), h;
  f = mix(.45, f, min(1., S * 1.4)); f = mix(f, 1.25, exp(-ny * ny * 70.));
  f *= smoothstep(1., .8, abs(uv.x)) * smoothstep(1., .8, abs(uv.y));
  h = 6.283 * (ny * 1.1 + uv.x * .35 - uFase * .25);        // azul e magenta correm do meio para fora
  vCor = mix(mix(vec3(.05, .02, .42), vec3(.371, .258, 1.), smoothstep(.15, .9, f)), vec3(.75, .68, 1.1), smoothstep(1., 1.25, f));
  vCor += S * (vec3(.48, .05, .27) * pow(.5 + .5 * cos(h), 3.) + vec3(.01, .19, .42) * pow(.5 + .5 * cos(h + 2.64), 3.));
  vCor *= uLuz * (.05 + 1.3 * pow(f, 3.6)) * (.71 + .29 * sin(i * 2.399)) * (.1 + .9 * a.w);
  gl_Position = vec4((a.xy + nor * lado * ext) / uJan * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

  var LINHA_F = `#version 300 es
precision highp float;
in vec2 vPag; in vec4 vLado; in vec3 vCor; out vec4 o;
uniform sampler2D uNome; uniform vec4 uCaixa; uniform vec3 uTubo; uniform vec2 uEsc; uniform float uLetra;` + VIDRO + `
void main() {
  float a = 1.2 / uTubo.z, d = vidro((vec2(gl_FragCoord.x, uEsc.y - gl_FragCoord.y) / uEsc.x - uTubo.xy) / uTubo.z);
  if (d > a) { discard; }
  vec2 c = (vPag - uCaixa.xy) / uCaixa.zw, luz = exp(-.5 * vLado.xy * vLado.xy) * vLado.zw;
  float letra = pow(texture(uNome, c).a, 3.4) * step(abs(c.x - .5), .5) * step(abs(c.y - .5), .5);   // 3.4: a borda da letra igual à da página
  o = vec4((vCor * luz.x + vec3(2.35, 2.18, 2.81) * letra * uLetra * luz.y) * smoothstep(a, -a, d), 1.);
}`;

  var DESCE = `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform sampler2D uT; uniform vec2 uPx;
void main() { vec2 e = uPx * vec2(1., -1.); o = .25 * (texture(uT, p + uPx) + texture(uT, p - uPx) + texture(uT, p + e) + texture(uT, p - e)); }`;

  var SOBE = `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform sampler2D uT, uD; uniform vec2 uPx;
void main() {
  vec2 e = uPx * vec2(1., -1.), x = vec2(uPx.x, 0.), y = vec2(0., uPx.y);
  o = texture(uD, p) + (texture(uT, p) * 4. + 2. * (texture(uT, p + x) + texture(uT, p - x) + texture(uT, p + y) + texture(uT, p - y))
    + texture(uT, p + uPx) + texture(uT, p - uPx) + texture(uT, p + e) + texture(uT, p - e)) / 16.;
}`;

  var CENA = `#version 300 es
precision highp float; in vec2 p; out vec4 o;
uniform sampler2D uLuz, uHalo, uNevoa; uniform vec2 uJan, uNome; uniform vec3 uTubo;
uniform float uZoom, uSala, uCortina, uPrisma, uIris, uBrilho, uAcaso, uLonge;` + VIDRO + `
float acaso(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233)) + uAcaso) * 43758.5453); }
vec3 le(sampler2D t, vec2 px) { return texture(t, vec2(px.x, uJan.y - px.y) / uJan).rgb; }
void main() {
  vec2 px = vec2(p.x, 1. - p.y) * uJan, r = px - uTubo.xy, q = r / uTubo.z;
  float d = vidro(q), a = 1.2 / uTubo.z, dentro = smoothstep(a, -a, d), some = smoothstep(3.2, 1., uZoom);
  // a imagem, com as cores se abrindo do centro para a borda, como num prisma
  vec3 im = vec3(0.), soma = vec3(0.);
  for (int k = 0; k < 7; k++) {
    float x = float(k) / 6.; vec3 w = max(1. - abs(x - vec3(.12, .5, .88)) * 2.6, 0.);
    im += w * le(uLuz, px + r * uPrisma * (.5 - x)); soma += w;
  }
  im /= soma;
  // a íris: ecos da própria imagem em volta do globo
  if (uIris > 0.) {
    im += exp(-dot(r, r) / (uIris * uIris)) * (.34 * le(uLuz, uTubo.xy + r * .86) * vec3(.35, .25, 1.)
      + .26 * le(uLuz, uTubo.xy + r * .74) * vec3(.95, .2, .75) + .2 * le(uLuz, uTubo.xy + r * .64) * vec3(.15, .4, 1.));
  }
  vec3 halo = le(uHalo, px), nevoa = le(uNevoa, px);
  vec3 cena = (im + halo * uBrilho) * mix(1., smoothstep(.02, -.55, d) * .55 + .45, some) * dentro + halo * .05 * (1. - dentro);
  if (some > 0.) {
    // o aparelho: plástico escuro, que só aparece pela luz da tela e por um fio da sala
    vec2 e = vec2(.004, 0.), n = normalize(vec2(vidro(q + e.xy) - vidro(q - e.xy), vidro(q + e.yx) - vidro(q - e.yx)) + 1e-6);
    float corpo = caixa(q - vec2(0., .115), vec2(1.5333, 1.31), .085), x = clamp(d / .105, 0., 1.);
    vec3 volta = le(uNevoa, uTubo.xy + (q - n * (2. * max(d, 0.) + .05)) * uTubo.z);   // a tela refletida no chanfro
    vec3 chanfro = volta * (1.15 * pow(1. - x, 1.6) + .10) * smoothstep(0., .02, d) + vec3(.012, .010, .016) * uSala * (.4 + .6 * max(0., -n.y)) * x;
    vec3 frente = (vec3(.0065, .0058, .0085) * uSala * (1.1 - .35 * q.y) + nevoa * .05) * (.92 + .16 * acaso(floor(px)));
    frente += vec3(.10, .095, .13) * uSala * smoothstep(.022, 0., abs(corpo + .012)) * smoothstep(-.2, -1.25, q.y) * (.35 + .65 * exp(-q.x * q.x * .5));
    frente += smoothstep(.014, 0., abs(d - .105)) * (vec3(.02, .018, .03) * uSala * max(0., n.y) + volta * .10);
    // os botões e a luz de ligado
    vec2 b = q - vec2(0., 1.265), t = b + vec2(.69, 0.), v = b - vec2(.95, 0.);
    t.x -= .115 * clamp(round(t.x / .115), -2., 2.); v.x -= .17 * clamp(round(v.x / .17), -1., 1.);
    float tecla = min(caixa(t, vec2(.038, .020), .008), abs(length(v) - .040) - .004), led = length(b + vec2(1.17, 0.));
    frente += vec3(.030, .027, .040) * uSala * smoothstep(a, -a, tecla) * (.7 - 6. * b.y);
    frente += vec3(.45, .30, 1.) * uSala * (smoothstep(.014 + a, .014 - a, led) * 1.6 + .05 * exp(-led * led * 260.));
    // a sala: a névoa em volta e a mesa, que devolve a luz desfocada
    float mesa = q.y - 1.44; vec3 fora = nevoa * .16;
    if (mesa > 0.) {
      fora += le(uNevoa, uTubo.xy + vec2(q.x * (1. + mesa * .12), 1.34 - mesa * 1.15) * uTubo.z)
        * .34 * exp(-mesa * 2.6) * smoothstep(0., .05, mesa) * smoothstep(1.9, 1.1, abs(q.x));
    }
    cena += (1. - dentro) * some * (mix(chanfro, frente, smoothstep(.105 - a, .105 + a, d)) * smoothstep(a, -a, corpo) + fora);
    float alto = smoothstep(.25, -1.5, q.x * .42 + q.y);
    cena += dentro * some * uSala * (vec3(.0125, .0115, .0165) * alto * alto * smoothstep(0., -.10, d) + vec3(.0022, .002, .0032));
  }
  cena = pow(1. - exp(-cena), vec3(1. / 2.2)) + (acaso(px + .5) - .5) * .006;
  // a cortina abre do nome para fora
  float fecha = 1. - smoothstep(0., 1., uCortina * 1.9 - .9 * length((px - uNome) * vec2(1., 1.35)) / uLonge);
  o = vec4(max(cena, 0.) * fecha, fecha);
}`;

  /* ---------- montagem ---------- */
  /* sem placa de vídeo de verdade (desenho feito pelo processador) não há contexto: o site abre direto */
  var g = tela.getContext("webgl2", { antialias: false, depth: false, failIfMajorPerformanceCaveat: true }),
      meio = g && (g.getExtension("EXT_color_buffer_float") || g.getExtension("EXT_color_buffer_half_float")),
      junto = g && g.getExtension("KHR_parallel_shader_compile"), linha, desce, sobe, cena;
  function faz(v, f) {
    var pr = g.createProgram();
    [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]].forEach(function (x) {
      var s = g.createShader(x[0]); g.shaderSource(s, x[1]); g.compileShader(s); g.attachShader(pr, s);
    });
    g.linkProgram(pr);
    return { p: pr, u: {} };
  }
  function pronto(pr) { return !junto || g.getProgramParameter(pr.p, junto.COMPLETION_STATUS_KHR); }
  function liga(pr) {
    if (!g.getProgramParameter(pr.p, g.LINK_STATUS)) { return false; }
    for (var i = g.getProgramParameter(pr.p, g.ACTIVE_UNIFORMS); i--;) {
      var n = g.getActiveUniform(pr.p, i).name; pr.u[n.replace("[0]", "")] = g.getUniformLocation(pr.p, n);
    }
    return true;
  }
  if (meio) { linha = faz(LINHA_V, LINHA_F); desce = faz(TUDO, DESCE); sobe = faz(TUDO, SOBE); cena = faz(TUDO, CENA); }

  function filtro(menor) {
    [[g.TEXTURE_MIN_FILTER, menor], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]
      .forEach(function (x) { g.texParameteri(g.TEXTURE_2D, x[0], x[1]); });
  }
  function alvo(w, h) {
    var a = { t: g.createTexture(), f: g.createFramebuffer(), w: w, h: h };
    g.bindTexture(g.TEXTURE_2D, a.t);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.HALF_FLOAT, null); filtro(g.LINEAR);
    g.bindFramebuffer(g.FRAMEBUFFER, a.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, a.t, 0);
    return a;
  }

  /* as medidas da janela: definição, tubo, câmera e trama */
  var W, H, esc, fator = 1, luz, desc = [], sub = [], alto, s0, zf, foco, centro, passo, trama, N, M;
  function mede() {
    W = tela.clientWidth; H = tela.clientHeight;
    esc = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.8e6 / (W * H))) * fator;
    tela.width = Math.round(W * esc); tela.height = Math.round(H * esc);
    (luz ? [luz] : []).concat(desc, sub).forEach(function (a) { g.deleteTexture(a.t); g.deleteFramebuffer(a.f); });
    luz = alvo(tela.width, tela.height); desc = []; sub = [];
    /* o halo em pixels da página, e não do aparelho: a mesma largura em qualquer tela */
    for (var i = 0, w = W, h = H; i < 5; i++) {
      w = Math.max(2, w >> 1); h = Math.max(2, h >> 1);
      desc.push(alvo(w, h)); if (i < 4) { sub.push(alvo(w, h)); }
    }
    /* o tubo no meio da janela, o olho no eixo dela e na altura do nome (uma
       linha no computador, duas no celular) */
    var nome = document.querySelectorAll(".nome .ln"), corpo = parseFloat(getComputedStyle(nome[0]).fontSize), luzes = desenhado(),
        base = [nome[0], nome[nome.length - 1]].map(function (ln) { return ln.getBoundingClientRect().bottom; });
    if (luzes) { corpo = luzes.H * 1.164; base = [luzes.y + 1.024 * luzes.H, luzes.y + (luzes.alt + .024) * luzes.H]; }
    alto = Math.min(H * .52, W * .74 / 1.3333) / 2;
    s0 = alto * 2.6667 / W;
    foco = [W / 2, (base[0] + base[1]) / 2 - corpo * .45]; centro = [W / 2, H * .47];
    /* o vidro passa da janela com a câmera a meio caminho; a trama tem de passar também */
    var sc = Math.pow(s0, .48);
    zf = Math.pow(1.08 * Math.max(1 / s0, Math.max(H - centro[1], centro[1]) / alto), 1 / .52);
    trama = [1.32 * W / 2 / sc, 1.32 * Math.max(H - (centro[1] + foco[1]) / 2, alto) / sc];
    passo = corpo * .0537;                       // 16 linhas na altura da letra
    N = Math.ceil(2 * trama[1] / passo); M = Math.round(Math.max(170, Math.min(320, W / 4.5)));
  }

  /* o nome, letra a letra, no lugar em que a página o desenha. A linha de base
     sai de um elemento vazio posto (e tirado) no fim de cada linha */
  var nomeT, nomeC, letra, longe;
  /* o nome desenhado (js/nome.js): onde está e que altura tem a letra */
  function desenhado() {
    var d = window.nomeLuz && window.nomeLuz.info(), b;
    if (!d) { return null; }
    b = document.querySelector(".nome").getBoundingClientRect(); d.x = b.left; d.y = b.top; return d;
  }
  function escreve() {
    var d = desenhado(), m = d && window.nomeLuz.mascara();
    if (m) {
      letra = [d.x + m.x, d.y + m.y, m.w, m.h];
      nomeT = nomeT || g.createTexture(); g.bindTexture(g.TEXTURE_2D, nomeT);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, m.papel); g.generateMipmap(g.TEXTURE_2D); filtro(g.LINEAR_MIPMAP_LINEAR);
      nomeC = [d.x + d.larg * d.H / 2, d.y + d.alt * d.H / 2];
      longe = Math.hypot(Math.max(nomeC[0], W - nomeC[0]), 1.35 * Math.max(nomeC[1], H - nomeC[1]));
      return;
    }
    var nome = document.querySelector(".nome"), cs = getComputedStyle(nome), corpo = parseFloat(cs.fontSize),
        faixa = document.createRange(), pino = document.createElement("i"), letras = [], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pino.style.cssText = "display:inline-block;width:0;height:0";
    nome.querySelectorAll(".ln").forEach(function (ln) {
      var base = ln.appendChild(pino).getBoundingClientRect().bottom; ln.removeChild(pino);
      for (var anda = document.createTreeWalker(ln, NodeFilter.SHOW_TEXT), no; (no = anda.nextNode());) {
        for (var k = 0; k < no.length; k++) {
          faixa.setStart(no, k); faixa.setEnd(no, k + 1);
          var b = faixa.getBoundingClientRect(); if (!b.width) { continue; }
          letras.push([no.data[k].toUpperCase(), b.left, base]);
          x0 = Math.min(x0, b.left); x1 = Math.max(x1, b.right); y0 = Math.min(y0, b.top); y1 = Math.max(y1, b.bottom);
        }
      }
    });
    var sobra = corpo * .12, te = Math.min(2, esc * 1.25), papel = document.createElement("canvas"), c = papel.getContext("2d");
    letra = [x0 - sobra, y0 - sobra, x1 - x0 + 2 * sobra, y1 - y0 + 2 * sobra];
    papel.width = Math.ceil(letra[2] * te); papel.height = Math.ceil(letra[3] * te);
    c.scale(papel.width / letra[2], papel.height / letra[3]);
    c.font = cs.fontWeight + " " + corpo + "px " + cs.fontFamily;
    letras.forEach(function (l) { c.fillText(l[0], l[1] - letra[0], l[2] - letra[1]); });
    nomeT = nomeT || g.createTexture(); g.bindTexture(g.TEXTURE_2D, nomeT);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, papel); g.generateMipmap(g.TEXTURE_2D);
    filtro(g.LINEAR_MIPMAP_LINEAR);
    nomeC = [(x0 + x1) / 2, (y0 + y1) / 2];
    longe = Math.hypot(Math.max(nomeC[0], W - nomeC[0]), 1.35 * Math.max(nomeC[1], H - nomeC[1]));
  }

  /* ---------- um quadro ---------- */
  function macio(t, p) { var x = Math.max(0, Math.min(1, (t - p[0]) / (p[1] - p[0]))); return x * x * x * (x * (x * 6 - 15) + 10); }
  function jeito(t) {
    var k = macio(t, CAMERA), s = Math.pow(s0, 1 - k), volta = s0 < 1 ? (1 - s) / (1 - s0) : 0, abre = .002 + .988 * macio(t, PALPEBRA);
    return {
      s: s, zoom: Math.pow(zf, k), cx: foco[0] + (centro[0] - foco[0]) * volta, cy: foco[1] + (centro[1] - foco[1]) * volta,
      campo: .8 * Math.exp(1.25 * macio(t, CAMPO)), polo: 5.24 - .78 * macio(t, OLHO), ima: macio(t, IMA_VEM) * (1 - macio(t, IMA_VAI)),
      traco: Math.max(.0015, macio(t, TRACO)), abre: .5 * abre / (1 - abre)
    };
  }
  function passa(pr, onde, texs, valores) {
    g.useProgram(pr.p); g.bindFramebuffer(g.FRAMEBUFFER, onde && onde.f);
    g.viewport(0, 0, onde ? onde.w : tela.width, onde ? onde.h : tela.height);
    texs.forEach(function (t, i) { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t[1]); g.uniform1i(pr.u[t[0]], i); });
    for (var n in valores) {
      var v = [].concat(valores[n]); g["uniform" + (v.length === 8 ? 4 : v.length) + "fv"](pr.u[n], v);
    }
    if (pr !== linha) { g.drawArrays(g.TRIANGLES, 0, 3); return; }
    g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, (M + 1) * 2, N); g.disable(g.BLEND);
  }
  function pinta(t, dt) {
    var j = jeito(t), a = jeito(t - dt * .8), tubo = [j.cx, j.cy, alto * j.zoom], de = luz, i;
    passa(linha, luz, [["uNome", nomeT]], {
      uJan: [W, H], uFoco: foco, uGrade: trama, uCont: [N, M], uRaio: W / 2, uMin: .55 / esc, uPasso: passo, uFase: t * .0016,
      uCheio: macio(t, CHEIO), uLuz: .55 * macio(t, LUZ) * (1 - macio(t, APAGA)), uLetra: macio(t, NOME),
      uA: [j.s, j.campo, j.polo, j.ima, a.s, a.campo, a.polo, a.ima], uB: [j.cx, j.cy, j.traco, j.abre, a.cx, a.cy, a.traco, a.abre],
      uCaixa: letra, uTubo: tubo, uEsc: [esc, tela.height]
    });
    for (i = 0; i < 5; i++) { passa(desce, desc[i], [["uT", de.t]], { uPx: [1 / de.w, 1 / de.h] }); de = desc[i]; }
    for (i = 3; i >= 0; i--) { passa(sobe, sub[i], [["uT", de.t], ["uD", desc[i].t]], { uPx: [1 / de.w, 1 / de.h] }); de = sub[i]; }
    passa(cena, null, [["uLuz", luz.t], ["uHalo", sub[0].t], ["uNevoa", sub[2].t]], {
      uJan: [W, H], uNome: nomeC, uTubo: tubo, uZoom: j.zoom, uSala: macio(t, SALA), uCortina: macio(t, CORTINA), uLonge: longe,
      uPrisma: .03 * j.ima, uIris: j.ima > .01 ? .15 * W * j.s * j.campo * j.ima : 0, uAcaso: (t * .37) % 10,
      uBrilho: .10 - .085 * macio(t, [1700, 2300]) - .015 * macio(t, [2300, 2700])
    });
  }

  /* ---------- a passagem ---------- */
  var eventos = ["pointerdown", "keydown", "wheel", "touchmove"], quadro = 0, relogio = 0, teto = 0,
      comecou = false, pulou = false, acabou = false, antes = 0, tempo = 0, conta = 0, lento = 0, trava = 0;
  function acaba() {
    if (acabou) { return; }
    acabou = true;
    cancelAnimationFrame(quadro); clearTimeout(relogio); clearTimeout(teto);
    eventos.forEach(function (ev) { window.removeEventListener(ev, pula, true); });
    window.removeEventListener("resize", refaz); document.removeEventListener("visibilitychange", guarda);
    raiz.classList.remove("tv", "tv-arma", "tv-toca");
    tela.remove();
    var solta = g && g.getExtension("WEBGL_lose_context"); if (solta) { solta.loseContext(); }
  }
  /* pular: a cena some onde estiver e o site aparece */
  function pula(e) {
    if (pulou || (e && e.type === "keydown" && /^(Shift|Control|Alt|Meta)$/.test(e.key))) { return; }
    pulou = true; cancelAnimationFrame(quadro); clearTimeout(relogio);
    raiz.classList.remove("tv");
    tela.style.pointerEvents = "none"; tela.style.transition = "opacity " + PULO + "ms linear"; tela.style.opacity = "0";
    relogio = setTimeout(acaba, PULO);
  }
  function refaz() { if (comecou && !pulou) { mede(); escreve(); } }
  /* aba aberta em segundo plano não anima: a cena espera a pessoa chegar. Com
     a aba à vista, o teto garante a saída mesmo se os quadros travarem */
  function guarda() {
    if (pulou) { return; }
    clearTimeout(teto); clearTimeout(relogio);
    if (document.hidden) { return; }
    teto = setTimeout(acaba, ESPERA + FIM + 800);
    if (!comecou) { relogio = setTimeout(pula, ESPERA); }
  }
  eventos.forEach(function (ev) { window.addEventListener(ev, pula, { capture: true, passive: true }); });
  window.addEventListener("resize", refaz); document.addEventListener("visibilitychange", guarda);
  tela.addEventListener("webglcontextlost", acaba);
  guarda();
  if (!meio) { pula(); return; }

  /* a letra só faz falta quando o nome aparece: a cena começa sem esperar por
     ela, e o nome é escrito de novo quando ela chega */
  var letraOk = false, vem = function () { letraOk = true; };
  document.fonts.load("1em Anton", "Régis").then(vem, vem);

  function anda(agora) {
    /* um quadro que atrasa não faz a cena pular: ela só espera */
    var real = antes ? agora - antes : 0, dt = Math.min(real, 50);
    antes = agora; tempo += dt;
    if (tempo >= FIM) { acaba(); return; }
    /* a placa não acompanha: menos definição; se nem assim, direto ao site.
       Contam os quadros lentos, e não a média: um tropeço enquanto a página
       termina de carregar não muda nada, e os 30 quadros por segundo do iPhone
       em pouca energia passam */
    if (real > 90 && ++trava === 4) { pula(); return; }
    if (real > (fator < 1 ? 42 : 24)) { lento++; }
    if (++conta === 10) {
      if (lento > 6) { if (fator < 1) { pula(); return; } fator = .6; mede(); }
      conta = lento = 0;
    }
    if (letraOk && document.readyState !== "loading") { letraOk = false; escreve(); }
    if (tempo > TOPO) { raiz.classList.add("tv-toca"); }
    pinta(tempo, dt);
    quadro = requestAnimationFrame(anda);
  }
  (function espera() {
    var tudo = [linha, desce, sobe, cena];
    if (!tudo.every(pronto)) { quadro = requestAnimationFrame(espera); return; }
    if (!tudo.every(liga)) { pula(); return; }
    comecou = true; clearTimeout(relogio);
    /* o primeiro quadro é preto: aquece a placa antes de o relógio andar */
    mede(); escreve(); pinta(0, 0); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4));
    tela.style.background = "none";
    quadro = requestAnimationFrame(anda);
  })();
})();
