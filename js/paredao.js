/* RÉGIS REGI · portfólio — o paredão (banner da linha Graus de Distúrbio · Paredon)

   Uma parede de caixas de som: em cada alto-falante, um still dos vídeos dele. A
   parede é uma cena 3D renderizada em seis passes de luz (assets/paredao; a fonte
   está em pista-banner/rodada-2/paredao). Aqui as luzes ganham cor, as fotos
   entram nos cones e os anéis de cada cone giram em graus, do meio para a borda,
   até uma foto virar outra. As caixas batem em 124 BPM, a grande a cada dois
   tempos, a média no contratempo, a pequena em colcheias.

   Só baixa quando a linha abre (js/streaming.js chama). Sem WebGL2, ou se algo
   falhar, fica a imagem pronta que está no HTML. Anda também para quem pede menos
   movimento, como o resto do site: o computador do dono pede. */
const cena = document.querySelector(".linha--pista .cena[data-motor]"), linha = cena && cena.closest(".linha");

/* os stills, na ordem do arquivo stills.webp, com a cor média de cada um (a luz que ele joga em volta) */
const NOMES = ["retrato", "perfil", "rosto", "agulha", "mesa", "pista", "publico", "oculos", "crew", "beco"];
const MEDIA = [[.145, .006, .1], [.144, .085, .015], [.152, .014, 0], [.205, .059, .027], [.128, .012, .163], [.281, .042, .266], [.503, .268, .063], [.337, .037, .022], [.05, .014, .063], [.368, .223, .136]];
const CABE = { 1: ["rosto", "retrato", "perfil", "oculos", "beco", "pista", "publico"], .5: NOMES, .25: ["agulha", "mesa", "publico", "pista", "crew", "beco", "perfil"] };

/* as três paredes. cone: x, y (canto de baixo da caixa), lado, still de entrada ("" = apagada), tempo em que acende.
   pronta: o instante das imagens prontas, com todas as fotos no lugar */
const PAREDES = {
  largo: { larg: 3, alt: 1.45, olho: [.15, .175], passo: 4, pronta: 6.6, cones: [[2, 0, 1, "rosto", 0], [0, 0, 1, "perfil", 2], [1, .5, .5, "retrato", 1], [1.5, .5, .5, "beco", 1.5], [1.5, .25, .25, "agulha", 2.5], [1.75, .25, .25, "mesa", 3], [1, 0, .25, "pista", 3.5], [1.25, 0, .25, "publico", 4]] },
  imenso: { larg: 5, alt: 1.11, olho: [1.15, .005], passo: 3, pronta: 6.6, cones: [[4, 0, 1, "rosto", 0], [2, 0, 1, "perfil", 2], [3, .5, .5, "retrato", 1], [3.5, .5, .5, "beco", 1.5], [3.5, .25, .25, "agulha", 2.5], [3.75, .25, .25, "mesa", 3], [3, 0, .25, "pista", 3.5], [3.25, 0, .25, "publico", 4], [1, 0, .5, "", 0], [1.5, 0, .5, "oculos", 3], [0, 0, 1, "", 0], [1, .75, .25, "", 0], [1.25, .75, .25, "", 0], [1.5, .5, .25, "", 0], [1.75, .5, .25, "", 0]] },
  celular: { larg: 1.5, alt: 1.42, olho: [0, .16], passo: 6, pronta: 6.6, cones: [[.5, 0, 1, "rosto", 0], [0, .5, .5, "perfil", 1], [0, 0, .25, "agulha", 2], [.25, 0, .25, "publico", 2.5]] }
};
const BATIDA = 60 / 124, GIRO = 2.7;

const VERT = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;
const FRAG = n => `#version 300 es
precision highp float; precision highp sampler2DArray;
#define N ${n}
uniform sampler2D uLuz, uProj; uniform sampler2DArray uFotos;
uniform vec2 uTela, uPlaca, uOlho; uniform vec3 uVista, uVio, uAmb, uFil; uniform float uT, uLado;
uniform vec3 uCone[N], uCor[N]; uniform vec4 uEst[N];
out vec4 cor;
/* os três passes vêm em cinza, um embaixo do outro, guardados em raiz quadrada */
vec3 passes(sampler2D s, vec2 p) {
  vec2 uv = p / uPlaca; float m = 1.5 / float(textureSize(s, 0).y); uv.y = clamp(uv.y, m, 1. - m);
  vec3 v = vec3(texture(s, vec2(uv.x, uv.y / 3.)).r, texture(s, vec2(uv.x, (uv.y + 1.) / 3.)).r, texture(s, vec2(uv.x, (uv.y + 2.) / 3.)).r); return v * v;
}
vec3 foto(float n, vec2 d, float lod) { return n < 0. ? vec3(0) : pow(textureLod(uFotos, vec3(d / 1.92 + .5, n), lod).rgb, vec3(2.2)); }
float acaso(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float fumo(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(acaso(i), acaso(i + vec2(1, 0)), f.x), mix(acaso(i + vec2(0, 1)), acaso(i + 1.), f.x), f.y); }
mat2 gira(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
/* a troca nasce no meio e corre para a borda, um anel de cada vez, um para cada lado */
float volta(float e, float anel) { float w = clamp(e * 2.1 - (1. - anel / 9.) * 1.1, 0., 1.); return w * w * w * (w * (w * 6. - 15.) + 10.); }
vec3 nervura(vec2 par, float anel, float w, vec2 b, vec2 of, float zo, float lod) {
  float graus = (mod(anel, 2.) < 1. ? 1. : -1.) * (.55 + .5 * acaso(vec2(anel, 3.))), vira = smoothstep(.36, .64, w);
  vec2 u0 = (gira(w * graus) * b + of) * zo, u1 = (gira((w - 1.) * graus) * b + of) * zo;
  return mix(foto(par.x, u0, lod), foto(par.y, u1, lod), vira) + max(mix(foto(par.x, u0, 5.), foto(par.y, u1, 5.), vira) - .30, 0.) * .55;
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uTela.y - gl_FragCoord.y), p = uVista.xy + px * uVista.z;
  float perto = 9.; int q = 0; vec3 halo = vec3(0), nevoa = vec3(0);
  for (int i = 0; i < N; i++) {
    float r = distance(p, uCone[i].xy) / uCone[i].z, g = 1. + .5 * uEst[i].w; if (r < perto) { perto = r; q = i; }
    halo += uCor[i] * exp(-max(r - .95, 0.) / .30) * sqrt(uCone[i].z) * g; nevoa += uCor[i] * exp(-max(r - .75, 0.) / .62) * uCone[i].z * g;
  }
  vec2 c = uCone[q].xy, d = p - c; float R = uCone[q].z, bate = uEst[q].w;
  /* o cone avança com a batida: o relevo cresce do meio para fora */
  vec2 rel = perto < .8 ? c + d * (1. - .055 * bate * smoothstep(.80, .30, perto)) : p;
  vec3 L = passes(uLuz, rel) * .25, P = passes(uProj, rel) * 1.25, amb = L.r * uVio + L.g * uAmb + L.b * uFil; float proj = mix(P.r, P.b, uLado);
  vec3 o = amb + halo * proj * 1.25;
  float m = smoothstep(.965, .945, perto);
  if (m > 0.) {
    /* em que nervura do cone está este ponto, contando a profundidade */
    float ro = perto; vec2 cz = c;
    for (int k = 0; k < 3; k++) { float t = clamp((.79 - ro) / .62, 0., 1.), s = 5.2 / (5.2 + .5087 * R * pow(t + 1e-4, .82)); cz = uOlho + (c - uOlho) * s; ro = length(p - cz) / (R * s); }
    float passo = (.79 - ro) / .0775, ix = floor(passo) + 1., fr = passo - floor(passo), anel = clamp(ix, 0., 9.);
    /* fora do cone a foto se desfaz em luz: o aro recebe só o clarão dela */
    float lod = max(log2(267. / R * uVista.z), 0.) + 4.4 * smoothstep(.785, .85, ro), zo = (1. - .035 * bate) / R, w = volta(uEst[q].z, anel);
    vec2 b = p - cz, of = cz - c; vec3 f = nervura(uEst[q].xy, anel, w, b, of, zo, lod);
    /* enquanto giram, a borda entre dois anéis fica lisa: o pixel do limite mistura os dois */
    float lim = min(fr, 1. - fr) * .0775 * R / uVista.z;
    if (lim < .5 && uEst[q].z > 0. && uEst[q].z < 1.) { float viz = clamp(fr < .5 ? ix - 1. : ix + 1., 0., 9.); f = mix(f, nervura(uEst[q].xy, viz, volta(uEst[q].z, viz), b, of, zo, lod), .5 - lim); }
    float onda = exp(-pow((ro - (1. - bate) * 1.1) / .13, 2.)) * bate;
    float sulco = (smoothstep(.10, 0., fr) + smoothstep(.90, 1., fr)) * step(ro, .79) * sin(3.14159 * w);
    vec3 luz = f * proj * (1.38 + .24 * bate + .60 * onda) * (1. - .55 * sulco);
    float img = smoothstep(.83, .78, ro), aceso = mix(step(0., uEst[q].x), step(0., uEst[q].y), smoothstep(.36, .64, w));
    vec2 bo = normalize(d) * .70; vec3 beira = mix(foto(uEst[q].x, bo, 5.5), foto(uEst[q].y, bo, 5.5), smoothstep(.4, .6, uEst[q].z));
    o = mix(o, mix(amb + P.g * beira * .9 * (1. - img), amb * mix(1., .11, aceso), img) + luz, m);
  }
  vec2 fu = p * vec2(1.5, 2.1) + vec2(uT * .035, uT * -.02); float fm = fumo(fu) * .6 + fumo(fu * 2.3 + 7.) * .3 + fumo(fu * 5.1 - uT * .03) * .1;
  o += nevoa * fm * fm * .075;
  o *= .35 + .65 * smoothstep(0., .07, uPlaca.y - p.y);                /* a parede encosta no chão */
  o = pow(max(o / (1. + o * .16), 0.), vec3(1. / 2.2)); o += (acaso(px + fract(uT) * 61.) - .5) * .02;
  cor = vec4(o, 1.);
}`;

function monta() {
  const pasta = cena.dataset.pasta, versao = "?v=" + cena.dataset.v, FIXO = () => window.cenaParada;
  const tela = document.createElement("canvas"); tela.className = "paredao"; tela.setAttribute("aria-hidden", "true");
  const gl = tela.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" }); if (!gl) { return false; }
  const toque = !matchMedia("(hover: hover) and (pointer: fine)").matches, depressa = gl.getExtension("KHR_parallel_shader_compile"), progs = {}, texs = {};
  let qual = "", parede = null, u = null, cones = [], eEst, eCor, t = 0, antes = 0, quadro = 0, vista = false, fator = 1, lentos = 0, conta = 0, soma = 0, desde = 0, rola = 0, morta = false, caixa = null, sob = -1;

  const baixa = async nome => { const r = await fetch(pasta + nome + ".webp" + versao); if (!r.ok) { throw Error(nome); } return createImageBitmap(await r.blob()); };
  const liga = (tipo, w) => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, w], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) { gl.texParameteri(tipo, k, v); } };
  async function programa(n) {
    const pr = gl.createProgram();
    for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG(n)]]) { const s = gl.createShader(tipo); gl.shaderSource(s, fonte); gl.compileShader(s); gl.attachShader(pr, s); }
    gl.bindAttribLocation(pr, 0, "a"); gl.linkProgram(pr);
    while (depressa && !gl.isContextLost() && !gl.getProgramParameter(pr, depressa.COMPLETION_STATUS_KHR)) { await new Promise(s => setTimeout(s, 30)); }
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { throw Error("paredão: " + gl.getProgramInfoLog(pr)); }
    return pr;
  }
  async function fotos() {
    const f = await baixa("stills"), L = f.height / 2, q = document.createElement("canvas"), x = q.getContext("2d"); q.width = q.height = L;
    const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tx); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(L) + 1 | 0, gl.RGBA8, L, L, NOMES.length);
    NOMES.forEach((_, i) => { x.drawImage(f, i % 5 * L, (i / 5 | 0) * L, L, L, 0, 0, L, L); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, L, L, 1, gl.RGBA, gl.UNSIGNED_BYTE, q); });
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY); liga(gl.TEXTURE_2D_ARRAY, gl.LINEAR_MIPMAP_LINEAR); f.close();
  }
  async function placa(nome) {
    const i = await baixa(nome), tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, i); liga(gl.TEXTURE_2D, gl.LINEAR); i.close(); return tx;
  }
  const escolhe = () => { const r = cena.clientWidth / Math.max(cena.clientHeight, 1); return matchMedia("(max-width: 600px)").matches ? "celular" : r > 2.95 ? "imenso" : "largo"; };
  let fila = null;
  async function veste() {
    const nome = escolhe(); if (nome === qual) { return; }
    const P = PAREDES[nome], n = P.cones.length;
    fila = fila || fotos();
    const [pr, luz, proj] = await Promise.all([progs[n] = progs[n] || programa(n), texs[nome + "-luz"] = texs[nome + "-luz"] || placa(nome + "-luz"), texs[nome + "-proj"] = texs[nome + "-proj"] || placa(nome + "-proj"), fila]);
    if (nome !== escolhe()) { return veste(); }
    qual = nome; parede = P; gl.useProgram(pr); const U = x => gl.getUniformLocation(pr, x);
    u = {}; for (const k of ["uTela", "uVista", "uVio", "uAmb", "uFil", "uT", "uLado", "uEst", "uCor"]) { u[k] = U(k); }
    [[luz, "uLuz"], [proj, "uProj"]].forEach(([tx, k], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(U(k), i); }); gl.uniform1i(U("uFotos"), 2);
    gl.uniform2f(U("uPlaca"), P.larg, P.alt); gl.uniform2f(U("uOlho"), P.olho[0], P.alt - P.olho[1]);
    const lugar = new Float32Array(n * 3); P.cones.forEach(([x, y, l], i) => lugar.set([x + l / 2, P.alt - y - l / 2, .462 * l], i * 3)); gl.uniform3fv(U("uCone"), lugar);
    eEst = new Float32Array(n * 4); eCor = new Float32Array(n * 3); zera();
  }

  /* o tempo: cada cone acende na sua batida; depois, a cada compasso, um deles troca de still */
  let vez = 0, prox = 0;
  function zera() {
    cones = parede.cones.map(([, , l, k, em]) => ({ lado: l, de: -1, para: NOMES.indexOf(k), ini: .2 + em * BATIDA, toque: -9 })); vez = 0; prox = 14 * BATIDA; t = 0;
  }
  function troca(i, quando) {
    const c = cones[i]; if (quando - c.ini < GIRO) { return; }
    const usados = cones.map(x => x.para), livres = CABE[c.lado].map(k => NOMES.indexOf(k)).filter(k => !usados.includes(k));
    /* o still que está fora da parede há mais tempo entra primeiro */
    const novo = livres.length ? livres.sort((a, b) => (saiu[a] || 0) - (saiu[b] || 0))[0] : -1; if (novo === c.para) { return; }
    c.de = c.para; c.para = novo; saiu[c.de] = quando; c.ini = quando;
  }
  let saiu = {};
  const ORDEM = [2, 5, 0, 7, 10, 3, 4, 8, 1, 6, 12, 9, 14, 11, 13];
  function corre(ate) {
    if (ate < t) { zera(); saiu = {}; }
    while (prox <= ate) { const o = ORDEM.filter(i => i < cones.length), i = o[vez++ % o.length]; troca(i, prox); if (cones.filter(c => c.para >= 0).length > 9) { troca(o[(vez + 6) % o.length], prox); } prox += parede.passo * BATIDA; }
    t = ate;
  }
  const golpe = x => x < .06 ? x / .06 * (2 - x / .06) : Math.exp(-(x - .06) * 5.5);
  function bate(c, i) {
    const fase = c.lado === 1 ? 0 : c.lado === .5 ? 1 : (i % 2) / 2, p = c.lado === .25 ? 1 : 2, forca = c.lado === 1 ? .85 : c.lado === .5 ? .7 : .45;
    const nasce = Math.min(Math.max((t - c.ini) / GIRO, 0), 1), ligado = c.de < 0 ? (c.para < 0 ? 0 : nasce) : c.para < 0 ? 1 - nasce : 1;
    return Math.min(1, golpe(((t / BATIDA + fase) % p) / p) * forca * ligado + (t > c.toque ? golpe((t - c.toque) / .9) : 0));
  }
  function mede() {
    const r = cena.clientWidth, a = cena.clientHeight; if (!r || !a) { return false; }
    let k = Math.min(window.devicePixelRatio || 1, toque ? 3 : 2) * fator; k = Math.min(k, Math.sqrt(1.7e6 / (r * a)));
    const w = Math.round(r * k), h = Math.round(a * k); if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; } return true;
  }
  /* quanto da parede cabe na tela, encostada no pé e na direita: as três colunas, ou duas inteiras quando falta largura */
  function escala(w, h) {
    if (qual !== "largo" || matchMedia("(max-width: 860px)").matches) { return Math.min(parede.larg / w, parede.alt / h); }
    return w / h < 1.8 ? Math.min(2 / w, parede.alt / h) : Math.min(parede.larg / w, 1.11 / h);
  }
  function pinta() {
    const W = tela.width, H = tela.height, un = escala(W, H);
    gl.viewport(0, 0, W, H); gl.uniform2f(u.uTela, W, H); gl.uniform3f(u.uVista, parede.larg - W * un, parede.alt - H * un, un);
    cones.forEach((c, i) => {
      const e = Math.min(Math.max((t - c.ini) / GIRO, 0), 1), m = e * e * (3 - 2 * e), a = MEDIA[c.de] || [0, 0, 0], b = MEDIA[c.para] || [0, 0, 0];
      eEst.set([c.de, c.para, e, bate(c, i)], i * 4); for (let k = 0; k < 3; k++) { eCor[i * 3 + k] = a[k] * (1 - m) + b[k] * m; }
    });
    gl.uniform4fv(u.uEst, eEst); gl.uniform3fv(u.uCor, eCor); gl.uniform1f(u.uT, t);
    const v = 1.9 * (1 + .2 * Math.sin(t * .31)), a = 1.7 * (1 + .2 * Math.sin(t * .23 + 1));
    gl.uniform3f(u.uVio, .50 * v, .16 * v, 1.05 * v); gl.uniform3f(u.uAmb, 1.05 * a, .30 * a, .07 * a); gl.uniform3f(u.uFil, .42, .40, .80); gl.uniform1f(u.uLado, .5 + .5 * Math.sin(t * .42 - 1.2));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* a parede nasce na definição da tela; se quase todo quadro atrasa, ela perde definição até a placa acompanhar */
  function ritmo(real) {
    conta++; soma += real; if (real > (toque ? 44 : 27)) { lentos++; }
    if (conta < (toque ? 20 : 40) && (soma < 1200 || conta < 6)) { return; }
    if (lentos > conta * .65 && fator > (toque ? .3 : .5)) { fator *= Math.max(.5, Math.min(.78, Math.sqrt((toque ? 33 : 17) * conta / soma))); }
    conta = lentos = soma = 0;
  }
  const deve = () => vista && !morta && qual && linha.classList.contains("open") && !document.hidden;
  function passo(agora) {
    quadro = 0; if (!deve()) { return; }
    /* no celular, uns 30 quadros por segundo em qualquer tela, e nenhum enquanto a página rola */
    if (toque && (agora < rola || agora - antes < 28)) { if (agora < rola) { antes = agora; } quadro = requestAnimationFrame(passo); return; }
    const real = agora - antes; antes = agora;
    if (FIXO() === undefined && agora > desde) { ritmo(real); }
    if (mede()) { corre(FIXO() === undefined ? t + Math.min(.05, Math.max(0, real / 1000)) : FIXO()); pinta(); cena.classList.add("toca"); }
    quadro = requestAnimationFrame(passo);
  }
  const anda = () => { if (!quadro && deve()) { antes = performance.now(); quadro = requestAnimationFrame(passo); } };
  /* a parede acende do escuro; se demorou e a imagem pronta já apareceu, continua dela */
  const abre = de_novo => { if (!linha.classList.contains("open")) { return; } conta = lentos = soma = 0; desde = performance.now() + 700; veste().then(() => { if (de_novo) { zera(); saiu = {}; if (!cena.classList.contains("espera")) { corre(parede.pronta); } } anda(); }).catch(desiste); };
  function desiste() { morta = true; cena.classList.add("parou"); cena.classList.remove("toca", "espera"); }

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  cena.appendChild(tela); tela.addEventListener("webglcontextlost", desiste);
  new IntersectionObserver(es => { vista = es[es.length - 1].isIntersecting; anda(); }).observe(tela);
  new ResizeObserver(() => { caixa = null; if (qual) { abre(); } }).observe(cena);
  document.addEventListener("visibilitychange", anda);
  document.addEventListener("linha", e => { if (e.detail === linha) { abre(true); } });
  if (toque) { window.addEventListener("scroll", () => { rola = performance.now() + 160; }, { passive: true }); } else {
    /* o mouse em cima de uma caixa: ela bate e troca de still */
    window.addEventListener("scroll", () => { caixa = null; }, { passive: true });
    linha.addEventListener("pointermove", e => {
      if (!quadro) { return; } caixa = caixa || tela.getBoundingClientRect();
      const un = escala(caixa.width, caixa.height), x = parede.larg - (caixa.right - e.clientX) * un, y = (caixa.bottom - e.clientY) * un;
      const i = y < 0 ? -1 : parede.cones.findIndex(([a, b, l]) => Math.hypot(x - a - l / 2, y - b - l / 2) < .40 * l);
      if (i !== sob) { sob = i; if (i >= 0) { cones[i].toque = t; troca(i, t); } }
    }, { passive: true });
  }
  veste().then(() => abre(true)).catch(desiste);
  return true;
}
if (cena && !monta()) { cena.classList.add("parou"); cena.classList.remove("espera"); }
