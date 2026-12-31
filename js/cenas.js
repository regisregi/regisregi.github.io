/* RÉGIS REGI · portfólio — cenas desenhadas (Mellin e Mulheres que Escrevem)

   Como as de Campanhas de TV e Porta dos Fundos (site.js): cada cena é função
   pura do tempo, desenhada no <canvas> sem imagem de fora (só a marca de cada
   cliente), e só anda com a linha aberta e a tela à vista. */
(function () {
  "use strict";
  function limita(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function trecho(x, a, b) { return limita((x - a) / (b - a)); }
  function assenta(x) { return 1 - Math.pow(1 - x, 4); }
  function vaivem(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function macio(x) { return x * x * (3 - 2 * x); }
  function sorteio(s) { return function () { s = (s + 0x6D2B79F5) | 0; var x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
  function folha(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function degrade(g, x0, y0, x1, y1, cores) { var d = g.createLinearGradient(x0, y0, x1, y1); cores.forEach(function (c, i) { d.addColorStop(typeof c === "string" ? i / (cores.length - 1) : c[0], typeof c === "string" ? c : c[1]); }); return d; }
  function redondo(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function risco(g, pts, esp, cor) { g.strokeStyle = cor; g.lineWidth = esp; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); pts.forEach(function (p, i) { g[i ? "lineTo" : "moveTo"](p[0], p[1]); }); g.stroke(); }

  /* quando anda: linha aberta e tela à vista. pinta(t) recebe os segundos */
  function palco(tela, cena) {
    var linha = tela.closest(".row"), vista = !("IntersectionObserver" in window), quadro = 0, antes = 0, tempo = cena.comeco || 0, pronta = false, fator = 1, lentos = 0, conta = 0;
    function deve() { return vista && linha.classList.contains("open"); }
    function passo(agora) {
      quadro = 0; if (!deve()) { return; }
      var real = agora - antes; tempo += Math.max(0, Math.min(0.05, real / 1000)); antes = agora;
      /* aparelho que não dá conta perde definição antes de perder o passo */
      if (real > 26) { lentos++; } if (++conta === 40) { if (lentos > 26 && fator > 0.5) { fator *= 0.75; } conta = lentos = 0; }
      if (cena.mede(fator)) { cena.pinta(window.cenaParada === undefined ? tempo : window.cenaParada); }
      quadro = requestAnimationFrame(passo);
    }
    function toca() {
      if (quadro || !deve()) { return; }
      if (!pronta) { cena.prepara(); pronta = true; }
      antes = performance.now(); quadro = requestAnimationFrame(passo);
    }
    if (!vista) { new IntersectionObserver(function (e) { vista = e[e.length - 1].isIntersecting; toca(); }, { rootMargin: "80px" }).observe(tela); }
    new MutationObserver(function () { if (!linha.classList.contains("open")) { tempo = cena.comeco || 0; } else { toca(); } }).observe(linha, { attributes: true, attributeFilter: ["class"] });
  }

  /* ---------- MELLIN: três campanhas em paralelo ----------
     Tela dividida, a linguagem do cinema para o que acontece ao mesmo tempo.
     Cada faixa é uma campanha e passa pelas sete etapas do fluxo: o bruto cai
     solto (ingest), uma luz o troca por proxy (conversão), os quadros entram em
     ordem (organização), o original volta e a imagem se monta (conform), a luz
     dá a cor (V1), a marca assina (aprovação) e a faixa ganha a tela (online).
     As outras duas seguem trabalhando. Os filmes são desenho nosso, não os da
     agência. */
  (function () {
    var peca = document.querySelector(".trio"), tela = peca && peca.querySelector("canvas"), ctx = tela && tela.getContext && tela.getContext("2d");
    if (!ctx) { return; }
    var filas = peca.querySelectorAll(".trio-fila li"), T = 5.8, CICLO = T * 3, ETAPAS = [0, 2.2, 4, 5.9, 8, 9.9, 11.6], AL = 800, LG = 1200, CEL = 100;
    var nomes = peca.getAttribute("data-etapas").split("|");

    /* ---- os três filmes: x de -600 a 600, com o assunto no zero; y de 0 a 800 ---- */
    var marca = {};
    function logo(g, nome, x, y, w, h, alfa) {                 /* marca inteira dentro da caixa, centrada em (x, y) */
      var m = marca[nome]; if (!m || !m.naturalWidth || alfa <= 0) { return; }
      var k = Math.min(w / m.naturalWidth, h / m.naturalHeight), a = g.globalAlpha; g.globalAlpha = a * alfa;
      g.drawImage(m, x - m.naturalWidth * k / 2, y - m.naturalHeight * k / 2, m.naturalWidth * k, m.naturalHeight * k); g.globalAlpha = a;
    }
    /* a mesma marca noutra cor, para o rótulo e o cartão branco (o Safari não tem filter no canvas) */
    function tinta(nome, cor) {
      var m = marca[nome], k = nome + cor; if (!m || !m.naturalWidth || marca[k]) { return k; }
      var c = folha(m.naturalWidth, m.naturalHeight), b = c.getContext("2d"); b.drawImage(m, 0, 0); b.globalCompositeOperation = "source-in"; b.fillStyle = cor; b.fillRect(0, 0, c.width, c.height);
      c.naturalWidth = c.width; c.naturalHeight = c.height; marca[k] = c; return k;
    }
    var CARTOES = [["#ffbb38", "#cf6a07"], ["#b48cff", "#5324b4"], ["#23262d", "#07080a"], ["#26c7a4", "#04695d"], ["#f4f5f7", "#a9afbb"], ["#5b7dff", "#1a2aa6"], ["#ff5f7c", "#a30f45"]];
    function cartao(g, cor, giro, brilho) {                    /* em pé, 252 por 400, girando no próprio eixo */
      var c = Math.cos(giro), frente = c >= 0, w = 252, h = 400, claro = cor[0] === "#f4f5f7";
      g.save(); g.transform(Math.max(0.03, Math.abs(c)), Math.sin(giro) * 0.1 * (frente ? 1 : -1), 0, 1, 0, 0);
      redondo(g, -w / 2, -h / 2, w, h, 22); g.fillStyle = degrade(g, -w / 2, -h / 2, w / 2, h / 2, [cor[0], cor[1]]); g.fill(); g.save(); g.clip();
      if (frente) {
        redondo(g, -34, -132, 68, 52, 9); g.fillStyle = degrade(g, -34, -132, 34, -80, ["#f6ead0", "#b9995c"]); g.fill();
        g.strokeStyle = "rgba(60,40,10,.5)"; g.lineWidth = 2.5; [[-34, -114, -10, -114], [-34, -98, -10, -98], [10, -114, 34, -114], [10, -98, 34, -98], [-10, -132, -10, -80], [10, -132, 10, -80]].forEach(function (r) { g.beginPath(); g.moveTo(r[0], r[1]); g.lineTo(r[2], r[3]); g.stroke(); });
        logo(g, claro ? tinta("c6", "#14161c") : "c6", 0, 148, 172, 60, 0.96);
      } else { g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(-92, -h / 2, 48, h); g.fillStyle = "rgba(255,255,255,.7)"; g.fillRect(-14, -120, 34, 180); }
      var x = -w * 1.3 + brilho * w * 2.6; g.fillStyle = degrade(g, x - 80, 0, x + 80, 40, ["rgba(255,255,255,0)", "rgba(255,255,255,.55)", "rgba(255,255,255,0)"]); g.fillRect(-w, -h, w * 2, h * 2);
      g.restore(); redondo(g, -w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3, 21); g.strokeStyle = "rgba(255,255,255,.34)"; g.lineWidth = 3; g.stroke(); g.restore();
    }
    function filmeC6(g, t) {
      g.fillStyle = degrade(g, 0, 0, 0, AL, ["#11131a", "#2b303c", "#0a0b0f"]); g.fillRect(-LG / 2, 0, LG, AL);
      [[-330, 0.5], [40, 0.32], [420, 0.44]].forEach(function (f, i) {   /* fachos */
        var x = f[0] + Math.sin(t * 0.5 + i * 2) * 46; g.fillStyle = degrade(g, 0, 0, 0, AL * 0.9, ["rgba(190,208,255," + f[1] * 0.5 + ")", "rgba(190,208,255,0)"]);
        g.beginPath(); g.moveTo(x - 30, -20); g.lineTo(x + 30, -20); g.lineTo(x + 230, AL); g.lineTo(x - 170, AL); g.fill();
      });
      g.fillStyle = degrade(g, 0, 604, 0, AL, ["rgba(150,170,220,.26)", "rgba(10,11,15,0)"]); g.fillRect(-LG / 2, 604, LG, 196);
      var bat = t / 1.45, volta = Math.floor(bat), giro = (volta + vaivem(trecho(bat - volta, 0.42, 1))) / CARTOES.length * Math.PI * 2, lista = CARTOES.map(function (c, i) { var f = i / CARTOES.length * Math.PI * 2 + giro; return { c: c, f: f, z: Math.cos(f), x: Math.sin(f) }; }).sort(function (a, b) { return a.z - b.z; });
      lista.forEach(function (o) {                             /* o carrossel: quem vem para a frente cresce e acende */
        var p = (o.z + 1) / 2, k = 0.46 + 0.62 * p * p, x = o.x * 430, y = 352 + (1 - p) * -46, gi = Math.sin(o.f) * 1.05 + Math.sin(t * 1.3 + o.f) * 0.2;
        if (p < 0.06) { return; }
        g.save(); g.translate(x, y); g.scale(k, k); cartao(g, o.c, gi, ((t * 0.42 + o.f * 0.5) % 1 + 1) % 1); g.restore();
        g.save(); g.translate(x, y + 400 * k + 26); g.scale(k, -k); g.globalAlpha = 0.16 * p; cartao(g, o.c, gi, 0); g.restore();
        g.globalAlpha = 1;
      });
    }
    function filmePraya(g, t, meia) {
      var mar = 486, sol = 372 + t * 5, pan = vaivem(trecho(t, 6, 7.05)), anda = Math.min(190, (meia || LG) * 0.42);
      g.save(); g.translate(0, 400); g.scale(1 + 0.12 * pan, 1 + 0.12 * pan); g.translate(-anda * pan, -400);
      g.fillStyle = degrade(g, 0, 0, 0, mar, ["#2a1a5e", "#8a2a7a", "#f0563f", "#ffb03a"]); g.fillRect(-LG / 2, 0, LG, mar + 2);
      [430, 300, 210].forEach(function (r, i) { g.fillStyle = "rgba(255,214,120," + [0.1, 0.16, 0.24][i] + ")"; g.beginPath(); g.arc(0, sol, r + Math.sin(t * 1.4 + i) * 5, 0, 7); g.fill(); });
      g.fillStyle = degrade(g, 0, sol - 150, 0, sol + 150, ["#fff3b8", "#ffcf4d"]); g.beginPath(); g.arc(0, sol, 150, 0, 7); g.fill();
      var d = Math.sin(t * 0.16) * 12;                         /* os Dois Irmãos de um lado, a ponta do outro */
      g.fillStyle = "#5a1d66"; g.beginPath(); g.moveTo(-620, mar); g.lineTo(-620, 330 + d * 0); g.bezierCurveTo(-560 - d, 300, -520 - d, 250, -470 - d, 176); g.bezierCurveTo(-440 - d, 146, -416 - d, 168, -396 - d, 232); g.bezierCurveTo(-376 - d, 286, -350 - d, 262, -326 - d, 258); g.bezierCurveTo(-286 - d, 258, -262 - d, 420, -180 - d, mar); g.fill();
      g.fillStyle = "#471657"; g.beginPath(); g.moveTo(250 - d, mar); g.bezierCurveTo(330 - d, 470, 360 - d, 400, 440 - d, 392); g.bezierCurveTo(520, 384, 560, 420, 640, 424); g.lineTo(640, mar); g.fill();
      g.fillStyle = degrade(g, 0, mar, 0, 690, ["#ff9a3d", "#c8385c", "#3c1c66"]); g.fillRect(-LG / 2, mar, LG, 230);
      for (var i = 0; i < 15; i++) {                            /* o sol na água */
        var y = mar + 8 + i * i * 0.92, w = (150 - i * 3) * (0.55 + 0.45 * Math.sin(t * 2.1 + i * 1.7)) + 20; g.fillStyle = "rgba(255,232,150," + (0.9 - i * 0.045) + ")"; redondo(g, -w + Math.sin(t * 1.2 + i * 2.3) * 22, y, w * 2, 5 + i * 0.5, 4); g.fill();
      }
      for (i = 0; i < 9; i++) { y = mar + 20 + i * 20; var xx = ((i * 271 + t * (16 + i * 5)) % 1300) - 650; g.fillStyle = "rgba(255,210,170,.32)"; redondo(g, xx, y, 90 + i * 13, 4, 2); g.fill(); }
      var on = Math.sin(t * 1.15) * 16;                         /* a espuma que vai e volta na areia */
      g.fillStyle = "#ffe9c9"; g.beginPath(); g.moveTo(-620, 700 + on); for (i = -620; i <= 620; i += 40) { g.quadraticCurveTo(i + 10, 678 + on + Math.sin(i * 0.02 + t) * 7, i + 40, 694 + on + Math.sin(i * 0.013 + t * 0.7) * 8); } g.lineTo(620, AL); g.lineTo(-620, AL); g.fill();
      g.fillStyle = degrade(g, 0, 700, 0, AL, ["#e8a15c", "#a4573f"]); g.beginPath(); g.moveTo(-620, 714 + on); for (i = -620; i <= 620; i += 40) { g.quadraticCurveTo(i + 10, 694 + on + Math.sin(i * 0.02 + t) * 7, i + 40, 710 + on + Math.sin(i * 0.013 + t * 0.7) * 8); } g.lineTo(620, AL); g.lineTo(-620, AL); g.fill();
      /* guarda-sol, à direita */
      g.save(); g.translate(356, 742); g.rotate(0.13 + Math.sin(t * 0.9) * 0.012); risco(g, [[0, 0], [0, -330]], 11, "#3a1242");
      for (i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#fff1d6" : "#ff5a3c"; g.beginPath(); g.moveTo(0, -352); g.quadraticCurveTo(-176 + i * 50, -330, -186 + i * 62, -232); g.quadraticCurveTo(-155 + i * 62, -250, -124 + i * 62, -232); g.quadraticCurveTo(-126 + i * 50, -330, 0, -352); g.fill(); } g.restore();
      /* a garrafa, contra a luz */
      function vidro() { g.beginPath(); g.moveTo(-26, 196); g.lineTo(-27, 330); g.bezierCurveTo(-30, 392, -84, 404, -86, 482); g.lineTo(-86, 740); g.quadraticCurveTo(-86, 764, -62, 764); g.lineTo(62, 764); g.quadraticCurveTo(86, 764, 86, 740); g.lineTo(86, 482); g.bezierCurveTo(84, 404, 30, 392, 27, 330); g.lineTo(26, 196); g.closePath(); }
      g.fillStyle = "rgba(50,10,40,.34)"; g.beginPath(); g.ellipse(0, 764, 150, 17, 0, 0, 7); g.fill();
      vidro(); g.fillStyle = degrade(g, -86, 0, 86, 0, ["#5a1c05", [0.16, "#c85a0a"], [0.5, "#ffb02e"], [0.84, "#c85a0a"], [1, "#4a1504"]]); g.fill(); g.save(); g.clip();
      g.fillStyle = "rgba(255,246,210,.55)"; g.beginPath(); g.ellipse(0, 372, 60, 16 + Math.sin(t * 1.6) * 2, 0, 0, 7); g.fill();
      g.fillStyle = degrade(g, -86, 0, 86, 0, ["#e6d9be", "#fffaf0", "#fffaf0", "#cdbd9d"]); g.fillRect(-90, 508, 180, 186);
      g.fillStyle = "#13306b"; g.fillRect(-90, 508, 180, 9); g.fillRect(-90, 685, 180, 9);
      logo(g, tinta("praya", "#13306b"), 0, 601, 150, 156, 1);
      var r = sorteio(7); for (i = 0; i < 46; i++) { var gx = (r() - 0.5) * 168, gy = 340 + ((r() * 420 + (i % 9 === 0 ? t * 26 : 0)) % 424), gr = 1.8 + r() * 3.6; if (gy > 504 && gy < 698) { continue; } g.fillStyle = "rgba(255,255,255,.62)"; g.beginPath(); g.arc(gx, gy, gr, 0, 7); g.fill(); }
      var bx = -60 + Math.sin(t * 0.55) * 14; g.fillStyle = degrade(g, bx - 10, 0, bx + 12, 0, ["rgba(255,255,255,0)", "rgba(255,255,255,.78)", "rgba(255,255,255,0)"]); g.fillRect(bx - 10, 400, 22, 350); g.restore();
      g.fillStyle = degrade(g, -33, 0, 33, 0, ["#0d2250", "#4c74d4", "#0d2250"]); g.beginPath(); g.moveTo(-27, 172); g.quadraticCurveTo(0, 162, 27, 172); g.lineTo(34, 200);
      for (i = 0; i < 6; i++) { g.quadraticCurveTo(28.5 - i * 11.4, 209, 22.7 - i * 11.4, 200); } g.closePath(); g.fill(); g.restore();
    }
    /* braço, perna, tronco: dois círculos de raio diferente e o que há entre eles */
    function membro(g, x0, y0, r0, x1, y1, r1) {
      var a = Math.atan2(y1 - y0, x1 - x0), nx = Math.sin(a), ny = -Math.cos(a);
      g.beginPath(); g.moveTo(x0 + nx * r0, y0 + ny * r0); g.lineTo(x1 + nx * r1, y1 + ny * r1); g.arc(x1, y1, r1, a - Math.PI / 2, a + Math.PI / 2); g.lineTo(x0 - nx * r0, y0 - ny * r0); g.arc(x0, y0, r0, a + Math.PI / 2, a - Math.PI / 2); g.fill();
    }
    function surfista(g, m, corpo, calcao) {                    /* m: o balanço dos joelhos e dos braços */
      var q = [-20, -44 + m * 5], om = [30, -104 + m * 7];
      g.fillStyle = corpo;
      membro(g, 2, -6 + m * 3, 12, -50, 32, 8); g.beginPath(); g.ellipse(-42, 37, 21, 6.5, -0.1, 0, 7); g.fill();
      membro(g, 50, -34 + m * 4, 12.5, 52, 20, 8); g.beginPath(); g.ellipse(64, 23, 21, 6.5, -0.12, 0, 7); g.fill();
      membro(g, om[0] - 4, om[1] + 2, 9.5, -14, -122 - m * 6, 7.5); membro(g, -14, -122 - m * 6, 7.5, -62, -146 - m * 12, 5); g.beginPath(); g.ellipse(-70, -150 - m * 12, 10, 5, 0.5, 0, 7); g.fill();
      membro(g, om[0] + 4, om[1] + 4, 9.5, 74, -84 + m * 5, 7.5); membro(g, 74, -84 + m * 5, 7.5, 116, -104 - m * 5, 5); g.beginPath(); g.ellipse(124, -108 - m * 5, 10, 4.5, -0.45, 0, 7); g.fill();
      membro(g, q[0] + 4, q[1] - 4, 21, om[0], om[1], 19); membro(g, om[0] + 6, om[1] - 8, 9, 48, -128 + m * 7, 9);
      g.beginPath(); g.ellipse(55, -139 + m * 7, 16, 19, 0.35, 0, 7); g.fill(); g.beginPath(); g.moveTo(42, -154 + m * 7); g.quadraticCurveTo(18, -150 + m * 7, 8, -132 + m * 9); g.quadraticCurveTo(26, -138 + m * 7, 40, -128 + m * 7); g.fill();
      g.fillStyle = calcao;
      membro(g, q[0], q[1], 21, 6, -4 + m * 3, 14.5); membro(g, q[0] + 2, q[1] - 2, 21, 46, -36 + m * 4, 15); g.beginPath(); g.ellipse(q[0] + 4, q[1] - 6, 22, 21, 0.6, 0, 7); g.fill();
    }
    function filmeOnda(g, t) {
      /* o tubo visto de dentro: anéis lisos que torcem e crescem para fora, a
         boca com a ponta do lábio caindo na água, e ele sai para a luz no fim */
      var cx = 96, cy = 300, N = 19, anda = t * 0.95, fase = anda % 1, passo = Math.floor(anda), i, n, v;
      var tons = [[214, 255, 244], [112, 232, 220], [26, 180, 188], [6, 124, 148], [4, 78, 108], [4, 46, 74], [3, 27, 50]];
      function tom(k, d) { k = limita(k) * (tons.length - 1); var a = Math.floor(k), b = Math.min(tons.length - 1, a + 1), f = k - a; return "rgb(" + tons[a].map(function (c, j) { return Math.round((c + (tons[b][j] - c) * f) * d); }).join(",") + ")"; }
      function anel(q) {
        var s = 128 * Math.pow(1.158, q), ponta = 0.42 * Math.exp(-q * 0.1), ang = 2.62 - q * 0.075, M = 44, P = [];
        for (n = 0; n < M; n++) {
          var a = n / M * Math.PI * 2, d = Math.cos(a - ang), r = 1 + (d > 0 ? ponta * Math.pow(d, 7) : 0) + 0.045 * Math.sin(a * 3 + q * 0.5);
          P.push([cx - q * 7 + Math.cos(a) * s * 1.42 * r, cy + q * 5 + Math.sin(a) * s * (Math.sin(a) > 0 ? 0.92 : 1) * r]);
        }
        g.beginPath(); g.moveTo((P[M - 1][0] + P[0][0]) / 2, (P[M - 1][1] + P[0][1]) / 2);
        for (n = 0; n < M; n++) { var z = P[(n + 1) % M]; g.quadraticCurveTo(P[n][0], P[n][1], (P[n][0] + z[0]) / 2, (P[n][1] + z[1]) / 2); }
        g.closePath();
      }
      g.fillStyle = tom(1, 1); g.fillRect(-LG / 2, 0, LG, AL);
      for (i = N - 1; i >= 0; i--) {
        var q = i + fase, k = Math.pow(q / N, 0.8); anel(q); g.fillStyle = tom(k, (i - passo) % 2 ? 0.9 : 1); g.fill();
        g.strokeStyle = "rgba(226,255,250," + (0.62 * Math.pow(1 - k, 1.3)).toFixed(3) + ")"; g.lineWidth = 1.5 + q * 0.42; g.stroke();
      }
      anel(0); g.save(); g.clip(); g.fillStyle = degrade(g, 0, cy - 130, 0, cy + 130, ["#ffe9a8", "#fff6d6", "#c9fbee"]); g.fillRect(-LG / 2, 0, LG, AL);
      g.fillStyle = "#fffef4"; g.beginPath(); g.arc(cx + 34, cy - 4, 50, 0, 7); g.fill(); g.restore();
      var br = g.createRadialGradient(cx + 34, cy, 40, cx + 34, cy, 520); br.addColorStop(0, "rgba(255,252,222,.62)"); br.addColorStop(0.36, "rgba(196,255,240,.2)"); br.addColorStop(1, "rgba(196,255,240,0)"); g.fillStyle = br; g.fillRect(-LG / 2, 0, LG, AL);
      /* a água embaixo dele: a base da onda, com o brilho da saída correndo */
      g.beginPath(); g.moveTo(-620, 640); g.bezierCurveTo(-300, 668, -80, 640, 60, 600); g.bezierCurveTo(220, 556, 420, 548, 620, 470); g.lineTo(620, AL + 20); g.lineTo(-620, AL + 20); g.closePath();
      g.fillStyle = degrade(g, 0, 520, 0, AL, ["#17a3ae", "#06708a", "#053a58"]); g.fill(); g.save(); g.clip(); g.lineCap = "round";
      var r = sorteio(9);
      for (i = 0; i < 15; i++) {
        var by = 616 + i * 14 + r() * 8, vel = 150 + r() * 210, cp = 50 + r() * 150, bx = 640 - ((r() * 1300 + t * vel) % 1300); g.strokeStyle = "rgba(214,255,250," + (0.2 + r() * 0.34) + ")"; g.lineWidth = 2.5 + i * 0.28;
        g.beginPath(); g.moveTo(bx, by - bx * 0.13); g.quadraticCurveTo(bx - cp * 0.5, by - bx * 0.13 + cp * 0.075, bx - cp, by - (bx - cp) * 0.1); g.stroke();
      }
      g.restore();
      /* ele: agachado no tubo; no fim acelera para a saída */
      var sai = trecho(t, 6, 7.1), m = Math.sin(t * 2.1); sai *= sai;
      g.save(); g.translate(-22 + Math.sin(t * 0.8) * 14 + sai * 560, 588 + m * 5 - sai * 150); g.rotate(-0.13 + Math.sin(t * 1.3) * 0.04 - sai * 0.1); g.scale(1.34 - sai * 0.5, 1.34 - sai * 0.5);
      for (i = 0; i < 34; i++) {                                 /* o rastro */
        v = (r() + t * (0.8 + r() * 0.9)) % 1; g.globalAlpha = Math.pow(1 - v, 1.4) * 0.95; g.fillStyle = "#effffb"; g.beginPath(); g.arc(-116 - v * 230, 46 - Math.sin(v * 2.6) * (22 + r() * 66) + v * 30, (2.5 + r() * 9) * (1 - v * 0.7), 0, 7); g.fill();
      }
      g.globalAlpha = 1; g.fillStyle = "rgba(3,38,56,.5)"; g.beginPath(); g.ellipse(10, 62, 150, 11, -0.1, 0, 7); g.fill();
      g.fillStyle = "#fbfffd"; g.beginPath(); g.moveTo(-134, 40); g.bezierCurveTo(-60, 28, 70, 24, 162, -2); g.bezierCurveTo(100, 40, 10, 58, -134, 40); g.fill();
      g.fillStyle = "#ff7a3a"; g.beginPath(); g.moveTo(-96, 45.5); g.bezierCurveTo(-20, 54, 70, 42, 128, 16); g.bezierCurveTo(72, 34, -20, 44, -96, 45.5); g.fill();
      g.save(); g.translate(4, -2.5); surfista(g, m, "#c8fff2", "#ffe2c2"); g.restore(); surfista(g, m, "#04222f", "#ff6a3c"); g.restore();
    }
    var FILMES = [{ f: filmeC6, m: "c6", w: 470, h: 120, cor: "#b9c6ff" }, { f: filmePraya, m: "praya", w: 330, h: 450, cor: "#ffb347", lado: 158 }, { f: filmeOnda, m: "bsc", w: 470, h: 330, cor: "#4fe3d6" }];

    /* ---- o material de cada campanha: bruto (log), proxy (mosaico) e os quadros ---- */
    function prepara() {
      FILMES.forEach(function (o, i) {
        var m = marca[o.m] = new Image(); m.onload = revela; m.src = peca.getAttribute("data-marcas") + o.m + ".png"; revela();
        function revela() {
          var p = folha(LG, AL), g = p.getContext("2d"); g.translate(LG / 2, 0); o.f(g, 0);
          var c = folha(LG, AL), b = c.getContext("2d"); b.drawImage(p, 0, 0); b.globalCompositeOperation = "saturation"; b.fillStyle = "#808080"; b.fillRect(0, 0, LG, AL); b.globalCompositeOperation = "screen"; b.fillStyle = "#3d4049"; b.fillRect(0, 0, LG, AL); b.globalCompositeOperation = "source-over"; b.fillStyle = "rgba(128,132,142,.32)"; b.fillRect(0, 0, LG, AL);
          var q = folha(LG / 25, AL / 25), a = q.getContext("2d"); a.drawImage(c, 0, 0, q.width, q.height); var x = folha(LG, AL), y = x.getContext("2d"); y.imageSmoothingEnabled = false; y.drawImage(q, 0, 0, LG, AL);
          o.crua = c; o.proxy = x;
        }
        var r = sorteio(40 + i * 13); o.casas = [];
        for (var n = 0; n < 32; n++) { o.casas.push({ c: n % 4 - 2, l: Math.floor(n / 4), x: r() - 0.5, y: 0.1 + r() * 0.8, z: 0.78 + r() * 0.62, g: (r() - 0.5) * 1.1, chega: r(), ordem: r(), lado: r() < 0.5 ? -1 : 1 }); }
        o.casas.slice().sort(function (a, b) { return a.ordem - b.ordem; }).forEach(function (k, j) { k.pos = j; });
      });
    }

    /* ---- uma faixa: (x, w) na tela, u é o tempo dela no ciclo ---- */
    var W = 0, H = 0, dpr = 1, VAO = 8, larga = 2.7;
    function mede(fator) {
      var l = tela.clientWidth, a = tela.clientHeight; if (!l || !a) { return false; }
      dpr = Math.min(window.devicePixelRatio || 1, 2) * (fator || 1);
      if (tela.width !== Math.round(l * dpr) || tela.height !== Math.round(a * dpr)) { tela.width = Math.round(l * dpr); tela.height = Math.round(a * dpr); }
      H = a; if (l === W) { return true; }
      W = l; VAO = parseFloat(getComputedStyle(filas[0].parentNode).columnGap) || 9;
      /* a faixa da vez abre; as outras duas estreitam. Marca que não cabe na
         estreita só aparece quando a faixa dela abre, em vez de sair cortada */
      larga = l < 480 ? Math.max(0.1, Math.min(1.5, (l - 12) / 86 - 3)) : 2.7;
      var maior = 0, r = document.createRange(); for (var i = 0; i < 3; i++) { r.selectNodeContents(filas[i].querySelector("b")); maior = Math.max(maior, r.getBoundingClientRect().width); }
      filas[0].parentNode.classList.toggle("so-a-da-vez", (l - VAO * 2) / (3 + larga) < maior + 2); return true;
    }
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(function () { W = 0; }); }   /* mede de novo com a letra certa */
    function faixa(o, x, w, u) {
      var k = H / AL, meia = w / k / 2, r = W < 480 ? 11 : 15, i, c;
      ctx.save(); redondo(ctx, x, 0, w, H, r); ctx.clip(); ctx.fillStyle = "#0b0a10"; ctx.fillRect(x, 0, w, H);
      ctx.fillStyle = degrade(ctx, 0, 0, 0, H, ["rgba(255,255,255,.07)", "rgba(255,255,255,0)"]); ctx.fillRect(x, 0, w, H);
      ctx.translate(x + w / 2, 0); ctx.scale(k, k);
      var luz = trecho(u, ETAPAS[4], ETAPAS[4] + 1.35);
      if (u < ETAPAS[4]) {
        var troca = trecho(u, ETAPAS[1] + 0.1, ETAPAS[2] - 0.15) * (AL + 120) - 60, cols = 3, passoX = Math.min(meia * 2 / cols, 96), casa = Math.min(62, passoX * 0.86);
        for (i = 0; i < 32; i++) {
          c = o.casas[i]; var a = assenta(trecho(u, c.chega * 0.9, c.chega * 0.9 + 0.95)); if (a <= 0) { continue; }
          var ordem = vaivem(trecho(u, ETAPAS[2] + c.pos * 0.02, ETAPAS[2] + c.pos * 0.02 + 0.8)), junta = vaivem(trecho(u, ETAPAS[3] + (7 - c.l) * 0.07 + c.chega * 0.25, ETAPAS[3] + (7 - c.l) * 0.07 + c.chega * 0.25 + 0.7));
          var sx = c.x * (meia * 2 - 40), sy = c.y * AL + Math.sin(u * 1.5 + i) * 9, px = sx, py = -140 + (sy + 140) * a, gi = c.g + (1 - a) * c.lado * 1.4, t = CEL * c.z;
          var ox = (c.pos % cols - 1) * passoX, oy = 44 + Math.floor(c.pos / cols) * 72;     /* a folha de contato */
          px += (ox - px) * ordem; py += (oy - py) * ordem; gi *= 1 - ordem; t += (casa - t) * ordem;
          px += ((c.c + 0.5) * CEL - px) * junta; py += ((c.l + 0.5) * CEL - py) * junta; t += (CEL * 1.006 - t) * junta;
          var fonte = junta > 0.55 ? o.crua : sy < troca ? o.proxy : o.crua;
          ctx.save(); ctx.translate(px, py); if (gi) { ctx.rotate(gi); }
          ctx.drawImage(fonte, LG / 2 + c.c * CEL, c.l * CEL, CEL, CEL, -t / 2, -t / 2, t, t); ctx.restore();
        }
        if (troca > -40 && troca < AL + 40) { ctx.fillStyle = degrade(ctx, 0, troca - 70, 0, troca + 5, ["rgba(255,255,255,0)", "rgba(255,255,255,.3)"]); ctx.fillRect(-meia, troca - 70, meia * 2, 70); ctx.fillStyle = "#fff"; ctx.fillRect(-meia, troca, meia * 2, 4); }
      } else {
        var sobe = Math.pow(trecho(u, CICLO - 0.55, CICLO), 2) * (AL + 40), ts = u - ETAPAS[4], y0 = AL * (1 - vaivem(luz));
        ctx.translate(0, -sobe); ctx.beginPath(); ctx.rect(-meia - 1, 0, meia * 2 + 2, AL + 1); ctx.clip();
        if (luz < 1) { ctx.drawImage(o.crua, LG / 2 - meia, 0, meia * 2, AL, -meia, 0, meia * 2, AL); ctx.save(); ctx.beginPath(); ctx.rect(-meia, y0, meia * 2, AL); ctx.clip(); }
        o.f(ctx, ts, meia);
        if (luz < 1) { ctx.restore(); ctx.fillStyle = "#fff"; ctx.fillRect(-meia, y0 - 2, meia * 2, 5); }
        /* a marca: pequena na aprovação, inteira no fim do filme */
        var ok = trecho(u, ETAPAS[5] + 0.1, ETAPAS[5] + 0.6) * (1 - trecho(u, ETAPAS[6] - 0.1, ETAPAS[6] + 0.4)), fim = macio(trecho(u, ETAPAS[6] + 2.85, ETAPAS[6] + 3.5));
        if (ok + fim > 0) {
          if (ok > 0) { ctx.fillStyle = "rgba(4,4,8," + ok * 0.74 + ")"; ctx.fillRect(-meia, 0, meia * 2, AL); logo(ctx, o.m, 0, 392, Math.min(o.w, meia * 1.5), o.h, ok); }
          if (fim > 0) {                                        /* a Praya divide a tela com a garrafa; as outras assinam no meio */
            var lx = Math.min(o.lado || 0, meia * 0.42), z = 0.94 + 0.06 * fim;
            ctx.fillStyle = o.lado ? degrade(ctx, -meia * 0.5, 0, lx, 0, ["rgba(16,6,30,0)", "rgba(16,6,30," + fim * 0.84 + ")"]) : "rgba(4,5,10," + fim * 0.76 + ")"; ctx.fillRect(-meia, 0, meia * 2, AL);
            logo(ctx, o.m, lx, 392, Math.min(o.w, meia * (o.lado ? 0.95 : 1.5)) * z, o.h * z, fim);
          }
        }
      }
      ctx.restore();
      /* o vidro da faixa; na aprovação, a borda acende na cor da marca */
      var pulsa = trecho(u, ETAPAS[5] + 0.75, ETAPAS[5] + 1) * (1 - trecho(u, ETAPAS[6] + 0.2, ETAPAS[6] + 1.2));
      ctx.save(); redondo(ctx, x, 0, w, H, r); ctx.clip();
      ctx.fillStyle = degrade(ctx, x, 0, x + Math.min(w, H) * 0.36, H * 0.86, ["rgba(255,255,255,.17)", [0.42, "rgba(255,255,255,.035)"], [0.425, "rgba(255,255,255,0)"], [1, "rgba(255,255,255,0)"]]); ctx.fillRect(x, 0, w, H); ctx.restore();
      redondo(ctx, x + 0.5, 0.5, w - 1, H - 1, r); ctx.lineWidth = 1; ctx.strokeStyle = "rgba(255,255,255,.2)"; ctx.stroke();
      if (pulsa > 0) { ctx.globalAlpha = pulsa; ctx.lineWidth = 3; ctx.strokeStyle = o.cor; redondo(ctx, x + 1.5, 1.5, w - 3, H - 3, r - 1); ctx.stroke(); ctx.globalAlpha = 1; }
    }
    function abre(u) { return vaivem(trecho(u, T * 2 - 0.15, T * 2 + 0.75)) - 0 + (u < 0.75 ? 1 - vaivem(trecho(u + CICLO, CICLO - 0.15, CICLO + 0.75)) : 0) - (u > CICLO - 0.15 ? vaivem(trecho(u, CICLO - 0.15, CICLO + 0.75)) : 0); }
    var feito = "";
    function pinta(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var us = [0, 1, 2].map(function (i) { return ((t + (2 - i) * T) % CICLO + CICLO) % CICLO; }), pesos = us.map(function (u) { return 1 + larga * abre(u); }), soma = pesos[0] + pesos[1] + pesos[2], x = 0, larg = [];
      us.forEach(function (u, i) { var w = (W - VAO * 2) * pesos[i] / soma; larg.push(w); faixa(FILMES[i], x, w, u); x += w + VAO; });
      /* os nomes embaixo acompanham a largura das faixas; no celular a estreita nunca fica menor que o nome da etapa */
      var agora = us.map(function (u) { var e = 6; while (e && u < ETAPAS[e]) { e--; } return e; }), chave = agora.join() + larg.map(Math.round).join();
      if (chave !== feito) { feito = chave; for (var i = 0; i < 3; i++) { var li = filas[i]; li.style.width = larg[i] + "px"; li.style.setProperty("--feito", (agora[i] + 1) / 7); li.classList.toggle("no-ar-agora", agora[i] === 6); var s = li.lastElementChild; if (s.textContent !== nomes[agora[i]]) { s.textContent = nomes[agora[i]]; } } }
    }
    peca.classList.add("viva"); tela.pinta = function (t) { if (!FILMES[0].casas) { prepara(); } if (mede()) { pinta(t); } };
    palco(tela, { comeco: 0.9, mede: mede, pinta: pinta, prepara: prepara });
  })();

  /* ---------- MULHERES QUE ESCREVEM: o áudio bruto vira episódio ----------
     A tela de quem finaliza som é o espectrograma: nele a voz aparece escrita,
     em linhas paralelas que sobem e descem com a entonação, e cada sujeira tem
     a sua forma. Chiado é poeira; o zumbido da rede, riscas paradas no pé;
     sirene na rua, uma linha que serpenteia por cima da fala; estalo de boca,
     um risco de cima a baixo. Saem uma por uma, as pausas fecham e sobra a voz.
     As linhas dela armam as asas da marca, a capa se fecha em volta e o
     episódio toca. A frase é o nome do podcast, com as vogais no lugar em que
     um espectrograma as mostra. */
  (function () {
    var peca = document.querySelector(".voz"), tela = peca && peca.querySelector("canvas"), ctx = tela && tela.getContext && tela.getContext("2d");
    if (!ctx) { return; }
    var lista = [].slice.call(peca.querySelectorAll(".voz-lista li")), marca = new Image(), T = 15.4,
        CHIADO = 2.5, SIRENE = 4.35, ESTALOS = 5.65, PAUSAS = 6.75, SO = 8, VIRA = 9.05, TOCA = 10.5, VOLTA = T - 0.75, BRUTO = 3.02;
    /* a fala, em segundos do bruto: começo, fim, tom no começo e no fim, e onde ficam as duas luzes da vogal (kHz) */
    var FALA = [
      { p: 0, de: 0.10, ate: 0.27, tom: [1.00, 1.05], f: [0.34, 0.80] }, { p: 0, de: 0.27, ate: 0.50, tom: [1.05, 1.12], f: [0.45, 2.15] }, { p: 0, de: 0.50, ate: 0.72, tom: [1.12, 0.98], f: [0.56, 1.95] },
      { p: 1, de: 1.02, ate: 1.36, tom: [0.90, 0.88], f: [0.60, 1.80] },
      { p: 2, de: 1.55, ate: 1.74, tom: [1.01, 1.08], f: [0.45, 2.15] },
      { p: 3, de: 1.98, ate: 2.13, tom: [1.04, 1.08], f: [0.48, 2.05] }, { p: 3, de: 2.29, ate: 2.50, tom: [1.12, 1.20], f: [0.46, 2.20] }, { p: 3, de: 2.50, ate: 2.90, tom: [1.20, 0.86], f: [0.52, 2.25] }
    ];
    /* o que é sopro: s, k, v */
    var SOPRO = [[0, 0.715, 0.85, 0.5, 1, 170], [2, 1.525, 1.555, 0.3, 0.92, 46], [3, 2.125, 2.25, 0.5, 1, 160], [3, 2.265, 2.292, 0.35, 0.95, 40], [3, 2.49, 2.512, 0.12, 0.45, 22]];
    /* cada palavra: começo no bruto, fim, começo na versão montada, volume que veio do microfone */
    var PAL = [[0.08, 0.85, 0, 0.78], [1.02, 1.36, 0.84, 0.5], [1.50, 1.74, 0.85, 0.5], [1.96, 2.92, 1.16, 1]], MONTADA = 2.13;
    /* estalo: onde, de que altura a que altura, força (alguns vêm dobrados) */
    var CLIQUES = [[0.047, 0.08, 0.93, 0.6], [0.311, 0, 0.8, 0.9], [0.3185, 0.22, 0.62, 0.45], [0.404, 0.14, 1, 0.65], [0.473, 0.3, 0.72, 0.5], [0.617, 0.03, 0.9, 0.95], [0.744, 0.28, 1, 0.6], [0.7515, 0.12, 0.66, 0.4], [0.966, 0, 0.84, 0.8]], K = 13, NIV = 8;
    var ASA = [[700, 196], [610, 132], [101, 442], [5, 160], [273, 148], [150, 436], [606, 156], [101, 340], [50, 10], [312, 205]];
    var S = [], N = 0, amp = [], sopro = [], pos = [], meiaN = 0, racha = -1, asaX = [], asaY = [], lado = [], poeira = null, nevoa = null;

    function prepara() {
      var i, k, r = sorteio(77);
      FALA.forEach(function (s, q) {
        var n = Math.round((s.ate - s.de) / 0.0125), antes = FALA[q - 1], liga = antes && antes.p === s.p && s.de - antes.ate < 0.01;
        for (i = liga ? 1 : 0; i <= n; i++) {
          var u = i / n, m = liga ? macio(limita(u / 0.45)) : 1, f0 = liga ? antes.f : s.f;
          S.push({ t: s.de + (s.ate - s.de) * u, p: s.p, novo: !liga && i === 0, tom: s.tom[0] + (s.tom[1] - s.tom[0]) * macio(u), a: f0[0] + (s.f[0] - f0[0]) * m, b: f0[1] + (s.f[1] - f0[1]) * m,
            env: Math.pow(limita(Math.min(liga ? 0.62 + u * 3 : u * 5, (FALA[q + 1] && FALA[q + 1].p === s.p && FALA[q + 1].de - s.ate < 0.01) ? 0.72 + (1 - u) * 2 : (1 - u) * 3.4)), 0.8) });
        }
      });
      N = S.length;
      for (k = 1; k <= K; k++) {
        amp.push(S.map(function (s) {
          var f = k * s.tom * 0.235, g = function (c, l) { var d = (f - c) / l; return Math.exp(-d * d); };
          return limita((g(s.a, 0.2) + 0.95 * g(s.b, 0.3) + 0.55 * g(s.b + 0.75, 0.3) + 0.09) * (k === 1 ? 0.8 : 1)) * s.env;
        }));
      }
      SOPRO.forEach(function (q) { for (i = 0; i < q[5]; i++) { sopro.push({ p: q[0], t: q[1] + (q[2] - q[1]) * r(), v: q[3] + (q[4] - q[3]) * r(), l: 0.006 + 0.02 * r() * r(), a: 0.2 + 0.8 * r() * r() }); } });
      /* os pontos da voz (sem o "é…") viram as duas asas: metade para cada uma, com um ponto em cada quina */
      S.forEach(function (s, j) { if (s.p !== 1) { pos.push(j); } }); meiaN = pos.length; racha = pos[Math.floor(meiaN / 2)];
      [0, 1].forEach(function (d) {
        var meia = d ? meiaN - Math.floor(meiaN / 2) : Math.floor(meiaN / 2), P = ASA.concat([ASA[0]]), comp = [], soma = 0, usados = 0, x = [], y = [];
        for (i = 0; i < ASA.length; i++) { comp.push(Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])); soma += comp[i]; }
        for (i = 0; i < ASA.length; i++) {
          var n = i === ASA.length - 1 ? meia - usados : Math.max(1, Math.round(comp[i] / soma * meia)), j; usados += n;
          for (j = 0; j < n; j++) { var f = n > 1 ? j / (i === ASA.length - 1 ? n - 1 : n) : 0; x.push((P[i][0] + (P[i + 1][0] - P[i][0]) * f - 700) / 4); y.push((P[i][1] + (P[i + 1][1] - P[i][1]) * f - 196) / 4); }
        }
        if (d) { x.reverse(); y.reverse(); }
        for (i = 0; i < meia; i++) { asaX.push(d ? -x[i] : x[i]); asaY.push(y[i]); lado.push(d ? 1 : -1); }
      });
      /* a poeira do chiado: grão por grão, cada um com a hora e o jeito de cair */
      poeira = []; for (i = 0; i < 2600; i++) { var v = Math.pow(r(), 0.85); poeira.push([r(), v, 0.8 + r() * r() * 2.1, r(), (r() - 0.5) * 46, 20 + r() * 90, (0.55 + 0.45 * Math.abs(v - 0.42) * 2 + 0.2 * r()) * limita((1 - v) / 0.12)]); }
      nevoa = folha(560, 240); var g = nevoa.getContext("2d"), im = g.createImageData(560, 240), px = im.data;
      for (i = 0; i < 560 * 240; i++) { var h = 1 - Math.floor(i / 560) / 240, w = Math.pow(r(), 2.6) * limita(h / 0.07) * limita((1 - h) / 0.16) * (0.34 + 0.5 * Math.pow(h, 2) + 0.75 * Math.pow(1 - h, 5)); px[i * 4] = 255; px[i * 4 + 1] = 164; px[i * 4 + 2] = 176; px[i * 4 + 3] = 255 * limita(w * 0.62); }
      g.putImageData(im, 0, 0);
      marca.src = peca.getAttribute("data-marca");
    }

    var W = 0, H = 0, dpr = 1;
    function mede(fator) {
      var l = tela.clientWidth, a = tela.clientHeight; if (!l || !a) { return false; }
      dpr = Math.min(window.devicePixelRatio || 1, 2) * (fator || 1);
      if (tela.width !== Math.round(l * dpr) || tela.height !== Math.round(a * dpr)) { tela.width = Math.round(l * dpr); tela.height = Math.round(a * dpr); }
      W = l; H = a; return true;
    }
    function xBruto(s) { return W * (0.035 + 0.93 * s / BRUTO); }
    function xPal(s, p, c) {                                    /* do lugar no bruto ao lugar na montagem; a pausa encolhe em volta do corte */
      var q = PAL[p], larg = 0.80 * W / MONTADA, no = p === 1 ? W * 0.1 + q[2] * larg : W * 0.1 + (q[2] + s - q[0]) * larg;
      return c <= 0 ? xBruto(s) : xBruto(s) + (no - xBruto(s)) * c;
    }
    function yDe(v) { return H * (0.955 - 0.90 * v); }
    function uiva(u, z, puxa) { var g = u * 17.5 + 0.7; return yDe(z[0] + 0.115 * z[2] * (1 - puxa * 0.55) * Math.sin(g + 0.42 * Math.sin(g)) * (0.88 + 0.12 * Math.sin(u * 5))); }

    var X = [], Y = [];
    function etapa(t) {
      var l = [[CHIADO, 1.35], [SIRENE, 1.0], [ESTALOS, 0.95], [PAUSAS, 0.8], [VIRA + 0.7, 99]];
      l.forEach(function (q, i) { var li = lista[i]; if (!li) { return; } li.classList.toggle("vez", t >= q[0] && t < q[0] + q[1]); li.classList.toggle("foi", t >= q[0] + q[1] * 0.45 && t < VOLTA + 0.35); });
    }
    var etapaFeita = "";

    function pinta(s) {
      var t = ((s % T) + T) % T, i, k, n, cel = W < 480, fino = cel ? 0.78 : 1;
      var grava = t > T - 0.55 ? t - T : t;                     /* o próximo bruto começa a entrar enquanto a capa sai */
      var chave = [CHIADO, CHIADO + 0.6, CHIADO + 1.35, SIRENE, SIRENE + 0.45, SIRENE + 1, ESTALOS, ESTALOS + 0.42, ESTALOS + 0.95, PAUSAS, PAUSAS + 0.36, PAUSAS + 0.8, VIRA + 0.7, VOLTA + 0.35].filter(function (q) { return t >= q; }).length;
      if (chave !== etapaFeita) { etapaFeita = chave; etapa(t); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";

      var lido = W * (0.035 + 0.98 * trecho(grava, -0.5, 1.95)), limpou = grava < 0 || t < CHIADO ? -99 : W * (-0.08 + 1.2 * trecho(t, CHIADO, CHIADO + 1.45)), corte = vaivem(trecho(t, PAUSAS, PAUSAS + 0.95)),
          vira = trecho(t, VIRA, VIRA + 1.5), sai = 1 - macio(trecho(t, VOLTA, T)), capa = macio(trecho(t, VIRA + 0.75, VIRA + 1.45)) * sai, ouve = W * (0.04 + 0.96 * trecho(t, SO, SO + 1.05)),
          lado2 = Math.min(H * 0.74, W * 0.52), cx = W / 2, cy = H * 0.455, q = lado2 * 0.74 / 373;

      /* a luz de fundo: baixa no bruto, abre com a voz limpa */
      var lz = 0.16 + 0.16 * trecho(t, CHIADO, SO) * sai + 0.3 * capa + 0.12 * trecho(t, SO, SO + 0.4) * (1 - trecho(t, SO + 0.9, SO + 1.4));
      ctx.save(); ctx.translate(W / 2, H * 0.48); ctx.scale(1, H / W * 1.02); var bt = ctx.createRadialGradient(0, 0, 0, 0, 0, W / 2); bt.addColorStop(0, "rgba(226,60,84," + (lz * 0.62).toFixed(3) + ")"); bt.addColorStop(0.45, "rgba(166,30,78," + (lz * 0.32).toFixed(3) + ")"); bt.addColorStop(1, "rgba(120,20,70,0)"); ctx.fillStyle = bt; ctx.fillRect(-W / 2, -W / 2, W, W); ctx.restore();

      ctx.globalCompositeOperation = "lighter";
      var bruto = lido > limpou && t < CHIADO + 1.6 || grava < 0;
      if (bruto) {
        /* a névoa do chiado, viva: troca de lugar doze vezes por segundo */
        var de = Math.max(0, limpou), ate = Math.min(W, lido), f = Math.floor(s * 13), ox = (Math.imul(f, 7919) >>> 0) % 200, esp = 26, a, b;
        for (a = de; a < ate; a = b) {
          b = a < limpou + esp * 5 && limpou > 0 ? Math.min(ate, a + esp) : a < ate - esp * 4 ? ate - esp * 4 : Math.min(ate, a + esp);
          ctx.globalAlpha = Math.min(limpou > 0 ? limita((a - limpou + esp * 0.5) / (esp * 4)) : 1, limita((ate - a) / (esp * 3) + 0.12), 1);
          ctx.drawImage(nevoa, ox + a / W * 360, 0, (b - a) / W * 360, 240, a, 0, b - a, H);
        }
        ctx.globalAlpha = 1;
        /* zumbido da rede: riscas paradas no pé, com o ronco em volta */
        if (ate > de) {
          ctx.fillStyle = degrade(ctx, 0, H * 0.74, 0, H, ["rgba(255,80,90,0)", "rgba(255,80,90,.2)"]); ctx.fillRect(de, H * 0.74, ate - de, H * 0.26);
          [[0.018, 0.75, 2], [0.047, 0.42, 1.4], [0.076, 0.24, 1.2]].forEach(function (z) { ctx.fillStyle = "rgba(255,168,160," + (z[1] * (0.82 + 0.18 * Math.sin(s * 31 + z[0] * 400))).toFixed(3) + ")"; ctx.fillRect(de, yDe(z[0]), ate - de, z[2]); });
        }
      }
      /* a poeira: parada e cintilando no bruto; quando a luz passa, cai */
      if (grava < 0 || t < CHIADO + 3) {
        var classes = [[], [], [], [], []], total = cel ? 1150 : 2600, alt = H / 430, pisca = Math.floor(s * 11);
        for (i = 0; i < total; i++) {
          var g = poeira[i], gx = g[0] * W, gy = yDe(g[1]), solto = grava < 0 || t < CHIADO ? -1 : t - (CHIADO + (g[0] + 0.08) / 1.2 * 1.45 + g[3] * 0.16), al = g[6];
          if (gx > lido) { continue; }
          if (solto > 0) { if (solto > 1.2) { continue; } gx += g[4] * solto; gy += (g[5] * solto + 560 * solto * solto) * alt; al *= 1 - solto / 1.2; if (gy > H) { continue; } }
          else { al *= ((Math.imul(i + 1, 2654435761) >>> 8) + Math.imul(pisca, 40503)) % 7 < 2 ? 0.25 : 0.8; }
          classes[Math.min(4, Math.floor(al * 5))].push(gx, gy, g[2] * (cel ? 0.75 : 1));
        }
        classes.forEach(function (l, c) { if (!l.length) { return; } ctx.fillStyle = "rgba(255,190,196," + (0.12 + c * 0.17) + ")"; ctx.beginPath(); for (var j = 0; j < l.length; j += 3) { ctx.rect(l[j], l[j + 1], l[j + 2], l[j + 2]); } ctx.fill(); });
      }
      /* a luz que limpa */
      if (limpou > -20 && limpou < W * 1.08) { facho(limpou, 1, W * 0.05); }

      /* a voz */
      if (t < VIRA + 1.75 && !(t > VOLTA)) { voz(t, lido, limpou, corte, ouve, cx, cy, q, vira, cel, fino, s); }
      if (grava < 0) { voz(0, lido, -99, 0, -99, cx, cy, q, 0, cel, fino, s); }

      /* a sirene: uma linha só, que se puxa como fio */
      if (t < SIRENE + 1.25 || grava < 0) {
        var puxa = grava < 0 ? 0 : vaivem(trecho(t, SIRENE, SIRENE + 1.1)), x0 = 0.13 + 0.87 * puxa, fim = Math.min(1, lido / W);
        if (fim > x0 && puxa < 1) {
          [[0.42, 1, 1], [0.69, 0.55, 1.6]].forEach(function (z) {
            ctx.beginPath();
            for (i = 0, n = 150; i <= n; i++) { var u = x0 + (fim - x0) * i / n, y = uiva(u, z, puxa); if (i) { ctx.lineTo(u * W, y); } else { ctx.moveTo(u * W, y); } }
            ctx.strokeStyle = "rgba(96,124,255," + 0.2 * z[1] + ")"; ctx.lineWidth = 10 * fino; ctx.stroke(); ctx.strokeStyle = "rgba(150,172,255," + 0.9 * z[1] + ")"; ctx.lineWidth = 2.2 * fino; ctx.stroke();
            if (puxa > 0) { ponto(x0 * W, uiva(x0, z, puxa), 26 * fino, z[1], "150,172,255"); }
          });
        }
      }
      /* os estalos: cada risco se fecha num ponto, como tela que apaga */
      if (t < ESTALOS + 1.4 || grava < 0) {
        CLIQUES.forEach(function (c, j) {
          var x = c[0] * W, d = grava < 0 ? 0 : t - ESTALOS - j * 0.1, f = macio(limita(d / 0.2)), y0 = yDe(c[2]), y1 = yDe(c[1]), m = (y0 + y1) / 2, a = d > 0 ? 1 : c[3];
          if (x > lido || d > 0.6) { return; }
          if (f < 1) {
            y0 += (m - y0) * f; y1 += (m - y1) * f;
            ctx.fillStyle = degrade(ctx, 0, y0, 0, y1, ["rgba(255,236,238,0)", [0.16, "rgba(255,240,240," + 0.85 * a + ")"], [0.7, "rgba(255,240,240," + 0.7 * a + ")"], [1, "rgba(255,236,238,0)"]]); ctx.fillRect(x - 0.7, y0, 1.4, y1 - y0);
            ctx.fillStyle = degrade(ctx, 0, y0, 0, y1, ["rgba(255,170,182,0)", [0.3, "rgba(255,170,182," + 0.16 * a + ")"], [0.7, "rgba(255,170,182," + 0.12 * a + ")"], [1, "rgba(255,170,182,0)"]]); ctx.fillRect(x - 4, y0, 8, y1 - y0);
          }
          if (d > 0.06) { ponto(x, m, 24 * fino, 1 - trecho(d, 0.16, 0.6), "255,232,232"); }
        });
      }
      /* a cabeça que lê o bruto */
      if (grava < 2.05) { facho(lido, 1 - trecho(grava, 1.75, 2.05), W * 0.03); }

      /* a capa e o episódio tocando */
      if (capa > 0 || vira > 0) { episodio(t, s, cx, cy, lado2, q, capa, sai, cel, fino); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    }
    function facho(x, a, r) {
      if (a <= 0) { return; }
      ctx.fillStyle = degrade(ctx, x - r, 0, x + r * 0.4, 0, [[0, "rgba(255,120,136,0)"], [0.72, "rgba(255,150,160," + 0.2 * a + ")"], [1, "rgba(255,150,160,0)"]]); ctx.fillRect(x - r, 0, r * 1.4, H);
      ctx.fillStyle = degrade(ctx, 0, 0, 0, H, ["rgba(255,240,240,0)", "rgba(255,240,240," + 0.9 * a + ")", "rgba(255,240,240," + 0.9 * a + ")", "rgba(255,240,240,0)"]); ctx.fillRect(x - 0.8, 0, 1.6, H);
    }
    function ponto(x, y, r, a, cor) {
      if (a <= 0) { return; }
      var g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(255,250,250," + 0.95 * a + ")"); g.addColorStop(0.12, "rgba(" + cor + "," + 0.6 * a + ")"); g.addColorStop(0.4, "rgba(" + cor + "," + 0.16 * a + ")"); g.addColorStop(1, "rgba(" + cor + ",0)"); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    /* as linhas da voz: treze, uma para cada harmônico. Grossura e brilho são a força daquele som */
    function voz(t, lido, limpou, corte, ouve, cx, cy, q, vira, cel, fino, s) {
      var niveis = [], k, i, j, l, igual = trecho(t, PAUSAS + 0.45, PAUSAS + 1.15);
      for (l = 0; l < NIV; l++) { niveis.push([]); }
      var XS = S.map(function (z) { return xPal(z.t, z.p, corte); });
      for (k = 0; k < K; k++) {
        var bate = [];
        for (i = 0; i < N; i++) {
          var z = S[i], x = XS[i], y = yDe((k + 1) * z.tom / 15.8), g = PAL[z.p][3], a = amp[k][i] * (g + (1 - g) * igual);
          if (z.p === 1) { a *= 1 - corte * 1.6; }
          /* o que está sob a poeira aparece menos; a leitura e a escuta acendem por onde passam */
          var limpo = trecho(limpou - x, -10, 40); a *= 0.56 + 0.4 * limpo;
          a += amp[k][i] * (0.55 * Math.exp(-Math.pow((x - lido + 14) / (W * 0.045), 2)) + 0.6 * Math.exp(-Math.pow((x - ouve) / (W * 0.07), 2)));
          if (x > lido) { a = 0; }
          bate.push([x, y, a]);
        }
        if (vira > 0) { morfa(bate, k, t, cx, cy, q); }
        for (j = 1; j < N; j++) {
          if (S[j].novo && !(vira > 0)) { continue; }
          var A = bate[j - 1], B = bate[j]; if (S[j].p === 1 && vira > 0) { continue; }
          var m = (A[2] + B[2]) / 2; if (S[j].novo) { m *= vira > 0.55 ? 1 : 0; }
          if (j === racha) { m *= 1 - trecho(vira, 0.12, 0.42); }    /* daqui saem as duas asas: uma não puxa a outra */
          if (vira > 0 && S[j - 1].p === 1) { continue; }
          l = Math.min(NIV - 1, Math.floor(limita(m) * NIV)); if (m < 0.03) { continue; }
          niveis[l].push(A[0], A[1], B[0], B[1]);
        }
      }
      function traca(l) { ctx.beginPath(); for (var p = 0; p < l.length; p += 4) { if (!p || l[p] !== l[p - 2] || l[p + 1] !== l[p - 1]) { ctx.moveTo(l[p], l[p + 1]); } ctx.lineTo(l[p + 2], l[p + 3]); } ctx.stroke(); }
      ctx.lineCap = "butt";
      [[4.4, 0.030], [2.7, 0.045], [1.5, 0.075]].forEach(function (h) { for (l = 2; l < NIV; l++) { if (niveis[l].length) { ctx.strokeStyle = "rgba(255,60,88," + (h[1] * (0.4 + l * 0.17)).toFixed(3) + ")"; ctx.lineWidth = (1.4 + l * 0.62) * h[0] * fino; traca(niveis[l]); } } });
      for (l = 0; l < NIV; l++) { if (niveis[l].length) { ctx.strokeStyle = "rgba(255," + Math.round(172 + l * 11) + "," + Math.round(180 + l * 10) + "," + (0.15 + 0.12 * l).toFixed(3) + ")"; ctx.lineWidth = (0.7 + l * 0.31) * fino; traca(niveis[l]); } }
      ctx.lineCap = "round";
      /* o sopro das consoantes */
      if (vira < 0.5) {
        var some = 1 - trecho(vira, 0, 0.35), b2 = [[], [], []];
        sopro.forEach(function (o, n) { var x = xPal(o.t, o.p, corte); if (x > lido) { return; } var a = o.a * (0.55 + 0.45 * trecho(limpou - x, -10, 40)) * (((n * 31 + Math.floor(s * 12) * 17) % 5) ? 1 : 0.5) * some; b2[Math.min(2, Math.floor(a * 3))].push(x, yDe(o.v), o.l * H); });
        b2.forEach(function (l, c) { if (!l.length) { return; } ctx.strokeStyle = "rgba(255,214,218," + (0.2 + c * 0.26) * some + ")"; ctx.lineWidth = 1.1 * fino; ctx.beginPath(); for (var p = 0; p < l.length; p += 3) { ctx.moveTo(l[p], l[p + 1]); ctx.lineTo(l[p], l[p + 1] - l[p + 2]); } ctx.stroke(); });
      }
      /* o corte: as duas pontas se encontram e a emenda brilha */
      if (corte > 0.6 && t < PAUSAS + 1.5) { var fl = trecho(corte, 0.8, 1) * (1 - trecho(t, PAUSAS + 0.95, PAUSAS + 1.45)); [0.815, 1.125].forEach(function (u) { ponto(W * 0.1 + u * 0.80 * W / MONTADA, yDe(0.45), 46 * fino, fl * 0.7, "255,190,196"); }); }
    }
    /* linhas da voz para as asas: do centro para fora, uma atrás da outra */
    function morfa(b, k, t, cx, cy, q) {
      var bat = 0.075 * Math.sin((t - TOCA - k * 0.045) * 3.4) * trecho(t, TOCA - 0.5, TOCA + 0.6), c = Math.cos(bat), s = Math.sin(bat);
      for (var i = 0; i < pos.length; i++) {
        var j = pos[i], d = Math.abs(2 * i / (pos.length - 1) - 1), m = vaivem(trecho(t, VIRA + 0.3 * (1 - d) + k * 0.018, VIRA + 0.3 * (1 - d) + k * 0.018 + 0.95)); if (m <= 0) { continue; }
        var px = asaX[i], py = asaY[i], l = lado[i], gx = px * c - py * s * l, gy = px * s * l + py * c, z = b[j];
        var x = cx + (l * 11.5 + gx) * q, y = cy + (218.5 - 141 + gy) * q, arco = Math.sin(Math.PI * m) * H * 0.05 * (k / K - 0.5);
        z[0] += (x - z[0]) * m; z[1] += (y - z[1]) * m + arco; z[2] += ((k ? 0.1 : 0.8) - z[2]) * m;
      }
    }

    function asas(cx, cy, q, bat, abre) {
      ctx.beginPath();
      [-1, 1].forEach(function (l) {
        var c = Math.cos(bat), s = Math.sin(bat);
        ASA.concat([ASA[0]]).forEach(function (p, i) { var px = (p[0] - 700) / 4 * -l, py = (p[1] - 196) / 4, gx = px * c - py * s * l, gy = px * s * l + py * c; ctx[i ? "lineTo" : "moveTo"](cx + (l * 11.5 + gx) * q * abre, cy + (77.5 * q) + gy * q * abre); });
      });
    }
    function episodio(t, s, cx, cy, L, q, capa, sai, cel, fino) {
      var x = cx - L / 2, y = cy - L / 2, r = L * 0.085, j, toca = trecho(t, TOCA, TOCA + 0.5) * sai, bat = 0.075 * Math.sin((t - TOCA) * 3.4) * trecho(t, TOCA - 0.5, TOCA + 0.6);
      /* a voz sai da capa: a asa se repete para fora, até sumir */
      if (toca > 0) { for (j = 0; j < 5; j++) { var f = ((t - TOCA) / 3.1 + j / 5) % 1, a = Math.sin(Math.PI * Math.min(1, f * 1.15)) * (1 - f) * 0.7 * toca * limita((t - TOCA) * 1.4 - (1 - j / 5) * 0.4); if (a > 0.004) { asas(cx, cy - 77.5 * q * f, q, bat * (1 + f * 2), 1 + f * 2.3); ctx.strokeStyle = "rgba(255,150,166," + a.toFixed(3) + ")"; ctx.lineWidth = 1.1 * fino; ctx.stroke(); } } }
      if (capa > 0) {
        ctx.globalCompositeOperation = "source-over";
        ctx.save(); ctx.globalAlpha = capa; ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 34; ctx.shadowOffsetY = 14; redondo(ctx, x, y, L, L, r); ctx.fillStyle = "#6b1027"; ctx.fill(); ctx.restore();
        ctx.save(); ctx.globalAlpha = capa; redondo(ctx, x, y, L, L, r); ctx.clip();
        ctx.fillStyle = degrade(ctx, x, y, x + L * 0.35, y + L, ["#a41f42", [0.5, "#7a142f"], [1, "#43081b"]]); ctx.fillRect(x, y, L, L);
        var lu = ctx.createRadialGradient(cx, y + L * 0.72, 0, cx, y + L * 0.72, L * 0.6); lu.addColorStop(0, "rgba(255,110,130," + (0.3 + 0.14 * Math.sin((t - TOCA) * 3.4) * toca) + ")"); lu.addColorStop(1, "rgba(255,110,130,0)"); ctx.fillStyle = lu; ctx.fillRect(x, y, L, L);
        /* o brilho do vidro, como nas janelas do site */
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + L, y); ctx.lineTo(x + L, y + L * 0.26); ctx.quadraticCurveTo(x + L * 0.5, y + L * 0.36, x, y + L * 0.54); ctx.closePath(); ctx.fillStyle = degrade(ctx, 0, y, 0, y + L * 0.5, ["rgba(255,255,255,.25)", "rgba(255,255,255,.045)"]); ctx.fill();
        ctx.restore();
        ctx.globalAlpha = capa; redondo(ctx, x + 0.5, y + 0.5, L - 1, L - 1, r); ctx.lineWidth = 1; ctx.strokeStyle = "rgba(255,255,255,.38)"; ctx.stroke();
        var le = macio(trecho(t, VIRA + 1.0, VIRA + 1.6)) * sai;
        if (le > 0 && marca.naturalWidth) { ctx.globalAlpha = le; ctx.drawImage(marca, cx - 186.5 * q, cy - 141 * q + (1 - le) * 8, 373 * q, 160 * q); }
        ctx.globalAlpha = capa; asas(cx, cy, q, bat, 1); ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(1.1, q * 1.15); ctx.lineJoin = "miter"; ctx.stroke(); ctx.lineJoin = "round";
        /* o tempo do episódio */
        var by = y + L + H * 0.078, bx = x + (cel ? 18 : 26), bl = L - (cel ? 18 : 26), an = 0.02 + 0.5 * trecho(t, TOCA, T + 1.4);
        ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.fillRect(x + 1, by - (cel ? 4.5 : 6), cel ? 2.6 : 3.4, cel ? 9 : 12); ctx.fillRect(x + (cel ? 6.6 : 8.4), by - (cel ? 4.5 : 6), cel ? 2.6 : 3.4, cel ? 9 : 12);
        redondo(ctx, bx, by - 1.5, bl, 3, 1.5); ctx.fillStyle = "rgba(255,255,255,.24)"; ctx.fill();
        redondo(ctx, bx, by - 1.5, bl * an, 3, 1.5); ctx.fillStyle = "#fff"; ctx.fill();
        ctx.beginPath(); ctx.arc(bx + bl * an, by, cel ? 4 : 5, 0, 6.2832); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    tela.pinta = function (t) { if (!N) { prepara(); } if (mede()) { pinta(t); } };
    palco(tela, { comeco: 0.35, mede: mede, pinta: pinta, prepara: prepara });
  })();
})();
