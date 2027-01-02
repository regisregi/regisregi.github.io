/* RÉGIS REGI · portfólio — o nome

   As letras são desenho próprio, em traço único: retas e cantos com a curva de
   uma tela de TV (superelipse). A placa de vídeo guarda, para cada ponto, a
   distância até a letra, e a letra é feita da própria varredura: as linhas da
   entrada passam pela tela e engrossam onde há traço. O violeta, o magenta e o
   azul são os mesmos dela, cada cor com um desvio de tubo fora de convergência,
   e o ponteiro curva o desenho como um ímã curva a imagem de uma TV.

   O texto continua no HTML: é ele que o leitor de tela e o Google leem. O que
   se vê antes da placa, ou sem ela, é .nome-base, as mesmas letras paradas em
   SVG no HTML. Mudou letra ou cor aqui, rodar: node tools/nome-svg.js */
(function () {
  var nome = document.querySelector(".nome"), raiz = document.documentElement;
  if (!nome) { return; }
  var S = .205, RC = .172, MEIO = .52, ENTRE = .092, ESPACO = .33, SALTO = .36, SOBRA = .46, TOPO = .52,
      LARG = { R: .605, E: .525, G: .605, S: .575 };

  /* ---------- o desenho das letras, em alturas de letra: 0 = topo, 1 = linha de base ---------- */
  function desenho(linhas) {
    var h = S / 2, P = [], x0 = 0, y0 = 0, maior = 0;
    /* a ponta solta acaba reta; a que emenda acaba redonda. g: grossura do traço */
    function reta(ax, ay, bx, by, soltaA, soltaB, g) { P.push([x0 + ax, y0 + ay, x0 + bx, y0 + by, g || 1, (soltaA ? 2 : 0) + (soltaB ? 1 : 0)]); }
    function canto(cx, cy, qx, qy) { P.push([x0 + cx, y0 + cy, qx, qy, -1, 0]); }
    var r = RC, m = MEIO, L = {
      R: function (w) { var d = w - h;
        reta(h, 1, h, h, 1); reta(h, h, d - r, h); canto(d - r, h + r, 1, -1); reta(d, h + r, d, m - r); canto(d - r, m - r, 1, 1); reta(d - r, m, h, m);
        canto(d - r, m + r, 1, -1); reta(d, m + r, d, 1, 0, 1); },
      E: function (w) { reta(w, h, h, h, 1); reta(h, h, h, 1 - h); reta(h, 1 - h, w, 1 - h, 0, 1); reta(h, m - .02, w - .05, m - .02, 0, 1); },
      G: function (w) { var d = w - h; alto(d);
        reta(h, h + r, h, 1 - h - r); canto(h + r, 1 - h - r, -1, 1); reta(h + r, 1 - h, d - r, 1 - h); canto(d - r, 1 - h - r, 1, 1); reta(d, 1 - h - r, d, m + .05); reta(d, m + .05, w * .5, m + .05, 0, 1); },
      I: function () { reta(h, 1, h, 0, 1, 1); },
      S: function (w) { var d = w - h; alto(d);
        reta(h, h + r, h, m - r); canto(h + r, m - r, -1, 1); reta(h + r, m, d - r, m); canto(d - r, m + r, 1, -1); reta(d, m + r, d, 1 - h - r);
        canto(d - r, 1 - h - r, 1, 1); reta(d - r, 1 - h, h + r, 1 - h); canto(h + r, 1 - h - r, -1, 1); reta(h, 1 - h - r, h, 1 - .5 * m - h * .9, 0, 1); }
    };
    function alto(d) { reta(d, .5 * m + h * .9, d, h + r, 1); canto(d - r, h + r, 1, -1); reta(d - r, h, h + r, h); canto(h + r, h + r, -1, -1); }
    linhas.forEach(function (txt) {
      x0 = 0;
      txt.split("").forEach(function (c) {
        if (c === " ") { x0 += ESPACO - ENTRE; return; }
        var k = c === "É" ? "E" : c, w = LARG[k] || S; L[k](w);
        if (c === "É") { reta(w * .53 - .075, -.075, w * .53 + .095, -.285, 1, 1, .74); }
        x0 += w + ENTRE;
      });
      maior = Math.max(maior, x0 - ENTRE); y0 += 1 + SALTO;
    });
    return { p: P, larg: maior, alt: y0 - SALTO };
  }

  /* ---------- os desenhos da placa ---------- */
  var TUDO = `#version 300 es
out vec2 p; void main() { p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

  /* a forma, calculada uma vez: a distância de cada ponto até a letra */
  function FORMA(n) { return `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform vec4 uA[${n}]; uniform vec2 uB[${n}]; uniform vec4 uJan; uniform float uS, uR;
float curva(vec2 v) { v = abs(v) + 1e-6; return pow(pow(v.x, 2.5) + pow(v.y, 2.5), .4); }
float caixa(vec2 q, float r) { q += r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main() {
  vec2 q = vec2(p.x, 1. - p.y) * uJan.xy + uJan.zw; float dist = 1e3;
  for (int i = 0; i < ${n}; i++) {
    vec4 a = uA[i]; vec2 b = uB[i]; float u, c = -1., h = uS * .5 * abs(b.x);
    if (b.x > 0.) {                                          // reta
      vec2 e = a.zw - a.xy, v = q - a.xy; float l = length(e), x; e /= l; x = dot(v, e); u = e.x * v.y - e.y * v.x;
      bool sa = b.y > 1.5, sb = mod(b.y, 2.) > .5; float fora = max(-x, x - l);
      c = max(sa ? -x : -1., sb ? x - l : -1.);
      if (fora > 0. && !(-x > 0. ? sa : sb)) { u = curva(vec2(fora, u)); }
    } else {                                                 // canto: um quarto de superelipse
      vec2 v = (q - a.xy) * a.zw; if (v.x < 0. || v.y < 0.) { continue; }
      u = uR - curva(v);
    }
    dist = min(dist, caixa(vec2(abs(u) - h, c), h * .30));
  }
  o = vec4(dist, 0., 0., 1.);
}`; }

  var SINAL = `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform sampler2D uF; uniform vec4 uJan; uniform float uT, uPx, uAlt, uVem, uIma; uniform vec2 uMao;
vec3 paleta(float f) { return mix(mix(vec3(.05, .02, .42), vec3(.371, .258, 1.), smoothstep(.15, .9, f)), vec3(.75, .68, 1.1), smoothstep(1., 1.25, f)); }
vec3 iris(float k) { return vec3(.48, .05, .27) * pow(.5 + .5 * cos(k), 3.) + vec3(.01, .19, .42) * pow(.5 + .5 * cos(k + 2.64), 3.); }
vec3 tom(vec3 c) { return pow(1. - exp(-c), vec3(1. / 2.2)); }
// a altura dentro da linha de texto: 0 no topo da letra, 1 na base
float altura(float y) { return y < 1.15 || uAlt < 1.5 ? clamp(y, 0., 1.) : clamp(y - uAlt + 1., 0., 1.); }
vec3 halo(float d, vec3 c, float f) { d = max(d, 0.); vec2 b = smoothstep(vec2(0.), vec2(.14), min(p, 1. - p)); return pow(1. - exp(-c * f * (.13 * exp(-d / .028) + .075 * exp(-d / .15))), vec3(1. / 1.6)) * b.x * b.y; }
void main() {
  vec2 q = vec2(p.x, 1. - p.y) * uJan.xy + uJan.zw, dm = q - uMao; float ex = exp(-dot(dm, dm) / .26) * uIma, np = 16.;
  float ond = .012 * sin(q.x * 1.7 + uT * .55) + .007 * sin(q.x * 4.1 - uT * .8);            // a varredura respira
  vec2 desl = dm * ex * vec2(.10, .34), qd = q - desl; float x = (qd.y + ond) * np, i = floor(x), y = x - i - .5; vec3 c = vec3(0.);
  vec2 g = vec2(q.x / max(uJan.x - 1., 1.) * 2. - 1., q.y / uAlt - .5); float k = 6.2831 * (abs(g.y) * .8 + g.x * .5 - uT * .045), dd = 9., pl = uPx * np * .5;
  float onda = .5 + .5 * sin(6.2831 * (q.x * .20 - uT * .11 + i * .05));
  for (int j = 0; j < 3; j++) {                              // cada cor com um desvio, como tubo fora de convergência
    float des = (float(j) - 1.) * (.0065 + .03 * ex) * (.6 + .8 * onda); vec2 uv = (qd + vec2(des, 0.) - uJan.zw) / uJan.xy; uv.y = 1. - uv.y;
    float d = texture(uF, uv).x, l = smoothstep(uPx * 1.1, -uPx * 1.1, d), sg = sqrt(pow(mix(.10, .285 + .035 * onda, l), 2.) + pl * pl), fio = exp(-.5 * pow(abs(y) / sg, 2. + l * 1.2));
    float f = mix(.42, 1.04 + .24 * onda, l); vec3 cor = (paleta(f) + iris(k) * mix(.6, .62, l)) * mix(.22 * exp(-max(d, 0.) / .16), 1.7 + 1.5 * onda, l) * fio; c[j] = cor[j]; if (j == 1) { dd = d; }
  }
  vec2 b = smoothstep(vec2(0.), vec2(.10, .16), min(p, 1. - p)); float dentro = smoothstep(uPx, -uPx, dd);
  c = tom(c); float y0 = altura(q.y); c += vec3(.9, .88, 1.) * dentro * smoothstep(.505, .49, y0 + .02 * sin(q.x * 1.3)) * .07 * (1. - c);
  c = mix(c, vec3(.955, .947, .975), (1. - uVem) * dentro);
  o = vec4((c + halo(dd, paleta(.6) + iris(k), .8) * (1. - dentro)) * mix(b.x * b.y, 1., dentro), dentro * .97);
}`,
  /* só a silhueta, para a entrada da TV escrever o nome com as linhas dela */
  MASCARA = `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform sampler2D uF; uniform float uPx;
void main() { o = vec4(smoothstep(uPx * .7, -uPx * .7, texture(uF, p).x)); }`;

  /* ---------- montagem ---------- */
  var tela = document.createElement("canvas"); tela.className = "nome-luz"; tela.setAttribute("aria-hidden", "true");
  var g = tela.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  function dobra() { return g.getExtension("EXT_color_buffer_float") || g.getExtension("EXT_color_buffer_half_float"); }
  if (!g || !dobra()) { return; }
  function faz(f) {
    var pr = g.createProgram(), u = {};
    [[g.VERTEX_SHADER, TUDO], [g.FRAGMENT_SHADER, f]].forEach(function (x) { var s = g.createShader(x[0]); g.shaderSource(s, x[1]); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) { console.error(g.getShaderInfoLog(s)); } g.attachShader(pr, s); });
    g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) { g.deleteProgram(pr); return null; }
    for (var i = g.getProgramParameter(pr, g.ACTIVE_UNIFORMS); i--;) { var n = g.getActiveUniform(pr, i).name; u[n.replace("[0]", "")] = g.getUniformLocation(pr, n); }
    return { p: pr, u: u };
  }
  var formas = {}, luz = null, silhueta = null, T = g.createTexture(), F = g.createFramebuffer(), M = null, H = 0, D = null, fator = 1;
  function mede() {
    var cs = getComputedStyle(nome), h = parseFloat(cs.fontSize), duas = nome.offsetHeight > h * 1.6, w, a, n;
    if (!h || !nome.offsetWidth) { return false; }
    H = h; D = desenho(duas ? ["RÉGIS", "REGI"] : ["RÉGIS REGI"]); n = D.p.length;
    w = D.larg + 2 * SOBRA; a = D.alt + TOPO + SOBRA; M = [w, a, -SOBRA, -TOPO];
    var dpr = Math.min(window.devicePixelRatio || 1, 2) * fator;
    tela.style.cssText = "left:" + (-SOBRA * h) + "px;top:" + (-TOPO * h) + "px;width:" + w * h + "px;height:" + a * h + "px";
    tela.width = Math.round(w * h * dpr); tela.height = Math.round(a * h * dpr);
    var A = new Float32Array(n * 4), B = new Float32Array(n * 2);
    D.p.forEach(function (x, i) { A.set(x.slice(0, 4), i * 4); B.set(x.slice(4), i * 2); });
    g.bindTexture(g.TEXTURE_2D, T); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, tela.width, tela.height, 0, g.RGBA, g.HALF_FLOAT, null);
    [[g.TEXTURE_MIN_FILTER, g.NEAREST], [g.TEXTURE_MAG_FILTER, g.NEAREST], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(function (x) { g.texParameteri(g.TEXTURE_2D, x[0], x[1]); });
    g.bindFramebuffer(g.FRAMEBUFFER, F); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, T, 0);
    var f = formas[n] = formas[n] || faz(FORMA(n)); if (!f || g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) { g.bindFramebuffer(g.FRAMEBUFFER, null); return false; }
    g.viewport(0, 0, tela.width, tela.height); g.useProgram(f.p); g.uniform4fv(f.u.uA, A); g.uniform2fv(f.u.uB, B); g.uniform4fv(f.u.uJan, M); g.uniform1f(f.u.uS, S); g.uniform1f(f.u.uR, RC);
    g.drawArrays(g.TRIANGLES, 0, 3); g.bindFramebuffer(g.FRAMEBUFFER, null);
    return true;
  }
  var mao = [-9, 0, 0], alvo = [-9, 0, 0], vem = 1;
  function mascara() {
    if (!mede()) { return null; }
    var a = silhueta = silhueta || faz(MASCARA), papel = document.createElement("canvas"); if (!a) { return null; }
    g.useProgram(a.p); g.uniform1f(a.u.uPx, M[0] / tela.width); g.drawArrays(g.TRIANGLES, 0, 3);
    papel.width = tela.width; papel.height = tela.height; papel.getContext("2d").drawImage(tela, 0, 0);
    vem = 0; pinta(tempo);
    return { papel: papel, x: M[2] * H, y: M[3] * H, w: M[0] * H, h: M[1] * H };
  }
  function pinta(t, v) {
    var a = luz = luz || faz(SINAL); if (!a) { return false; }
    g.useProgram(a.p); g.uniform4fv(a.u.uJan, M); g.uniform1f(a.u.uT, t); g.uniform1f(a.u.uPx, M[0] / tela.width); g.uniform1f(a.u.uAlt, D.alt);
    g.uniform1f(a.u.uVem, v === undefined ? vem : v); g.uniform1f(a.u.uIma, mao[2]); g.uniform2f(a.u.uMao, mao[0], mao[1]);
    g.drawArrays(g.TRIANGLES, 0, 3); return true;
  }

  /* ---------- quando anda ---------- */
  var quadro = 0, antes = 0, tempo = 3, vista = true, caiu = false, cartaz = nome.closest(".dq"), lentos = 0, conta = 0;
  function anda(agora) {
    var real = antes ? agora - antes : 16, dt = Math.min(real, 50); antes = agora; tempo += dt / 1000;
    if (real > 26) { lentos++; }
    if (++conta === 40) { if (lentos > 26 && fator > .5) { fator *= .7; mede(); } conta = lentos = 0; }
    for (var i = 0; i < 3; i++) { mao[i] += (alvo[i] - mao[i]) * (1 - Math.exp(-dt / (i === 2 ? 260 : 130))); }
    if (vem < 1) { vem = Math.min(1, vem + dt / 1100); }
    pinta(window.cenaParada === undefined ? tempo : window.cenaParada, vem * vem * (3 - 2 * vem)); quadro = requestAnimationFrame(anda);
  }
  function decide() {
    /* enquanto a TV da entrada está na frente, o nome espera parado; a luz começa quando a cortina abre */
    var tv = raiz.classList.contains("tv") && !raiz.classList.contains("tv-toca"), deve = vista && !caiu && !tv && !document.hidden && nome.classList.contains("vivo") && (!cartaz || cartaz.classList.contains("na-vez"));
    if (deve && !quadro) { antes = 0; quadro = requestAnimationFrame(anda); } else if (!deve && quadro) { cancelAnimationFrame(quadro); quadro = 0; }
  }
  /* o desenho parado só se esconde depois que a luz foi desenhada: placa que recusa o
     desenho deixa o nome parado, nunca um vazio no lugar dele */
  function liga() {
    if (!tela.parentNode) { nome.appendChild(tela); }
    var deu = !caiu && mede() && pinta(tempo); nome.classList.toggle("vivo", deu);
    if (!deu) { cancelAnimationFrame(quadro); quadro = 0; tela.remove(); return; }
    decide();
  }
  window.addEventListener("resize", liga);
  document.addEventListener("visibilitychange", decide);
  new MutationObserver(decide).observe(raiz, { attributes: true, attributeFilter: ["class"] });
  if (cartaz) { new MutationObserver(decide).observe(cartaz, { attributes: true, attributeFilter: ["class"] }); }
  new IntersectionObserver(function (e) { vista = e[e.length - 1].isIntersecting; decide(); }).observe(nome);
  (cartaz || nome).addEventListener("pointermove", function (e) { if (e.pointerType === "touch") { return; } var b = nome.getBoundingClientRect(); alvo = [(e.clientX - b.left) / H, (e.clientY - b.top) / H, 1]; if (mao[2] < .02) { mao[0] = alvo[0]; mao[1] = alvo[1]; } });
  (cartaz || nome).addEventListener("pointerleave", function () { alvo[2] = 0; });
  /* o celular toma a placa de volta quando a aba fica de lado: o nome parado
     cobre a falta, e o desenho volta quando ela volta */
  tela.addEventListener("webglcontextlost", function (e) { e.preventDefault(); caiu = true; nome.classList.remove("vivo"); decide(); });
  tela.addEventListener("webglcontextrestored", function () { caiu = false; dobra(); formas = {}; luz = silhueta = null; T = g.createTexture(); F = g.createFramebuffer(); liga(); });
  /* a entrada da TV termina no nome: ela pede a máscara das letras e solta a luz quando acaba */
  window.nomeLuz = { mascara: mascara, info: function () { return !D || !nome.classList.contains("vivo") ? null : { H: H, larg: D.larg, alt: D.alt, pecas: D.p.length, fator: fator }; } };
  if (!raiz.classList.contains("tv")) { tela.classList.add("chega"); }
  liga();
})();
