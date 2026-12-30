/* RÉGIS REGI · portfólio — entrada: a TV de tubo liga e o site é a imagem dela

   A TV é a do favicon (tela à esquerda, botões à direita, antenas em V). Ela
   está no escuro, liga (ponto, linha, tela), passa pelo chuvisco, sintoniza o
   site e a câmera entra na tela. Uns 2 segundos.

   O site por baixo é o de verdade: o canvas cobre a página inteira e a tela da
   TV é um furo nele. O <main> encolhe para caber no furo e cresce junto com a
   câmera, então o que se vê na TV já é a página, sem imagem trocada no fim.

   Regras:
   - UMA VEZ POR VISITA (sessionStorage) e nunca para quem chega com endereço
     direto (#gestao, #dot): quem decide é o script do <head>, que põe a classe
     "tv" no <html> antes da primeira pintura. Sem a classe, nada aqui roda.
     Para rever: regisregi.com/?tv
   - NUNCA PRENDE. Clique, toque, tecla ou rolagem pulam para o site.
   - Se este arquivo não carregar, o CSS e o script do <head> tiram a cortina. */
(function () {
  var raiz = document.documentElement, main = document.querySelector("main");
  if (!raiz.classList.contains("tv")) { return; }
  clearTimeout(window.tvPrazo);
  var tela = document.createElement("canvas"), c = tela.getContext && tela.getContext("2d");
  if (!c || !main) { raiz.classList.remove("tv"); return; }
  tela.className = "tv-entrada";
  tela.setAttribute("aria-hidden", "true");
  document.body.appendChild(tela);
  try { sessionStorage.setItem("tv", "1"); } catch (err) {}

  /* a linha do tempo, em ms */
  var ACENDE = 240, ABRE = 370, CHEIA = 540, SINTONIZA = 840, LIMPA = 1010, ENTRA = 1100, FIM = 2100, SAIDA = 220;
  var lerdo = false, nq = 0, W, H, esc, bw, sw, sh, foco, centro, s0, zf;

  function mede() {
    W = raiz.clientWidth; H = window.innerHeight;
    esc = Math.min(window.devicePixelRatio || 1, lerdo ? 1 : 2);
    tela.width = Math.round(W * esc); tela.height = Math.round(H * esc);
    bw = Math.min(W * .8, H * .74, 680);          // largura do gabinete
    sw = bw * .7; sh = sw / 1.36;                 // tela
    s0 = sw / W;                                  // o site cabe na tela pela largura
    centro = { x: W / 2 - bw * .085, y: H * .55 };
    /* o ponto do site que fica no meio da tela da TV: o meio da janela; em
       tela de pé, o nome, sem mostrar nada acima do topo da página */
    var nome = document.querySelector(".hero-name"), y = H / 2, metade = sh / s0 / 2;
    if (nome && metade < H / 2) {
      var topo = 0;
      for (var e = nome; e; e = e.offsetParent) { topo += e.offsetTop; }
      y = Math.max(metade, topo + nome.offsetHeight / 2);
    }
    foco = { x: W / 2, y: y };
    zf = 1.3 * Math.max(W / sw, 2 * Math.max(y, H - y) / sh);
  }

  var trecho = function (t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); };
  var solta = function (p) { return 1 - Math.pow(1 - p, 3); };
  var vaivem = function (p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };

  function caixa(x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  /* o vidro do tubo: cantos redondos e lados levemente abaulados */
  function vidro(w, h) {
    var a = w / 2, b = h / 2, r = Math.min(w, h) * .11, f = w * .016;
    c.beginPath();
    c.moveTo(-a + r, -b); c.quadraticCurveTo(0, -b - f * 1.6, a - r, -b); c.quadraticCurveTo(a, -b, a, -b + r);
    c.quadraticCurveTo(a + f * 1.6, 0, a, b - r); c.quadraticCurveTo(a, b, a - r, b);
    c.quadraticCurveTo(0, b + f * 1.6, -a + r, b); c.quadraticCurveTo(-a, b, -a, b - r);
    c.quadraticCurveTo(-a - f * 1.6, 0, -a, -b + r); c.quadraticCurveTo(-a, -b, -a + r, -b); c.closePath();
  }

  /* chuvisco: poucos pontos, grandes, na paleta do favicon */
  var ruido = document.createElement("canvas"), rc = ruido.getContext("2d"), trocou = -99;
  ruido.width = 84; ruido.height = 62;
  function chuvisca(t) {
    if (t - trocou < 45) { return; }
    trocou = t;
    var im = rc.createImageData(84, 62), d = im.data;
    for (var i = 0; i < d.length; i += 4) {
      var v = Math.random(); v = 18 + v * v * 150;
      var violeta = Math.random() < .16;
      d[i] = violeta ? v * .9 : v; d[i + 1] = violeta ? v * .72 : v * .98; d[i + 2] = violeta ? v * 1.5 : v * 1.04; d[i + 3] = 255;
    }
    rc.putImageData(im, 0, 0);
  }

  function pinta(t) {
    var k = vaivem(trecho(t, ENTRA, FIM));
    var s = Math.exp(Math.log(s0) * (1 - k)), z = Math.exp(Math.log(zf) * k);
    var anda = s0 < 1 ? (1 - s) / (1 - s0) : 0;
    var px = foco.x + (centro.x - foco.x) * anda, py = foco.y + (centro.y - foco.y) * anda;
    main.style.transform = "translate(" + (px - foco.x * s).toFixed(2) + "px," + (py - foco.y * s).toFixed(2) + "px) scale(" + s.toFixed(5) + ")";

    var luz = trecho(t, ACENDE, CHEIA), some = 1 - trecho(k, .15, .8);
    c.setTransform(esc, 0, 0, esc, 0, 0);
    c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
    c.translate(px, py); c.scale(z, z);
    var g, u = bw / 100;                          // 100 unidades = largura do gabinete
    var x0 = -sw / 2 - 5.5 * u, y0 = -sh / 2 - 5.5 * u, alto = sh + 11 * u;

    c.globalAlpha = trecho(t, 0, 200);
    /* a luz da tela na sala */
    g = c.createRadialGradient(0, 0, sw * .3, 0, 0, bw * 1.15);
    g.addColorStop(0, "rgba(164,139,255," + .26 * luz + ")"); g.addColorStop(1, "rgba(164,139,255,0)");
    c.fillStyle = g; c.fillRect(-bw * 1.2, -bw * 1.2, bw * 2.4, bw * 2.4);
    /* antenas, pés, gabinete */
    var meio = x0 + bw / 2, aro = "rgba(" + Math.round(92 + 72 * luz) + "," + Math.round(84 + 55 * luz) + "," + Math.round(110 + 90 * luz) + ",1)";
    c.strokeStyle = aro; c.fillStyle = aro; c.lineCap = "round"; c.lineWidth = 1.1 * u;
    c.beginPath(); c.moveTo(meio - 2 * u, y0); c.lineTo(meio - 21 * u, y0 - 24 * u); c.moveTo(meio + 2 * u, y0); c.lineTo(meio + 21 * u, y0 - 24 * u); c.stroke();
    [-21, 21].forEach(function (a) { c.beginPath(); c.arc(meio + a * u, y0 - 24 * u, 1.7 * u, 0, 7); c.fill(); });
    c.fillStyle = "#1a1623";
    caixa(x0 + 14 * u, y0 + alto - 1 * u, 9 * u, 4.5 * u, 1.2 * u); c.fill();
    caixa(x0 + 77 * u, y0 + alto - 1 * u, 9 * u, 4.5 * u, 1.2 * u); c.fill();
    g = c.createLinearGradient(0, y0, 0, y0 + alto);
    g.addColorStop(0, "#2a2536"); g.addColorStop(.12, "#1a1623"); g.addColorStop(1, "#0d0b13");
    caixa(x0, y0, bw, alto, 5 * u); c.fillStyle = g; c.fill();
    c.strokeStyle = aro; c.lineWidth = .45 * u; c.stroke();
    /* botões e alto-falante */
    var bx = sw / 2 + (x0 + bw - sw / 2) / 2 + .6 * u;
    [-.3, -.04].forEach(function (a, i) {
      var by = sh * a;
      c.beginPath(); c.arc(bx, by, 4.6 * u, 0, 7); c.fillStyle = "#0b0911"; c.fill(); c.lineWidth = .5 * u; c.stroke();
      /* o de cima gira para ligar */
      var ang = i ? -.9 : -2.4 + 1.7 * solta(trecho(t, ACENDE - 130, ACENDE + 40));
      c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(ang) * 3.2 * u, by + Math.sin(ang) * 3.2 * u); c.lineWidth = .9 * u; c.stroke();
    });
    c.lineWidth = .7 * u;
    for (var i = 0; i < 5; i++) { var ly = sh * .2 + i * 2.6 * u; c.beginPath(); c.moveTo(bx - 4.4 * u, ly); c.lineTo(bx + 4.4 * u, ly); c.stroke(); }
    /* moldura do vidro */
    vidro(sw + 3.4 * u, sh + 3.4 * u); c.fillStyle = "#050408"; c.fill();

    /* a tela */
    c.save(); vidro(sw, sh); c.clip();
    var chuva = 1 - trecho(t, SINTONIZA, LIMPA);
    if (t >= SINTONIZA) {
      c.globalCompositeOperation = "destination-out"; c.globalAlpha = 1; c.fillRect(-sw, -sh, sw * 2, sh * 2);
      c.globalCompositeOperation = "source-over";
    } else {
      c.fillStyle = "#08070c"; c.fillRect(-sw, -sh, sw * 2, sh * 2);
    }
    if (t >= ACENDE) {
      var abre = solta(trecho(t, ABRE, CHEIA)), larg = solta(trecho(t, ACENDE, ABRE)), h = Math.max(1.1 * u, sh * 1.06 * abre);
      c.save();
      c.beginPath(); c.rect(-sw * .55 * larg, -h / 2, sw * 1.1 * larg, h); c.clip();
      if (chuva > 0) {
        chuvisca(t); c.imageSmoothingEnabled = false; c.globalAlpha = chuva;
        c.drawImage(ruido, -sw * .55, -sh * .55, sw * 1.1, sh * 1.1);
      }
      /* o branco do tubo acendendo, que esfria até o chuvisco */
      c.globalAlpha = .92 * (1 - trecho(t, ABRE, CHEIA + 120)); c.fillStyle = "#efeaff"; c.fillRect(-sw, -sh, sw * 2, sh * 2);
      c.restore();
    }
    /* varredura, vinheta e reflexo: saem de cena conforme a câmera entra */
    if (some > 0) {
      if (t >= SINTONIZA) {
        /* a faixa que desce quando a imagem assenta */
        var faixa = trecho(t, SINTONIZA, ENTRA + 60);
        if (faixa < 1) { c.globalAlpha = .28 * (1 - faixa); c.fillStyle = "#a48bff"; c.fillRect(-sw, -sh / 2 + sh * faixa, sw * 2, sh * .09); }
      }
      c.globalAlpha = .3 * luz * some; c.fillStyle = "#000";
      for (var y = -sh * .53, passo = sh / 90; y < sh * .53; y += passo) { c.fillRect(-sw, y, sw * 2, passo * .42); }
      g = c.createRadialGradient(0, 0, sw * .34, 0, 0, sw * .66);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.75)");
      c.globalAlpha = some * trecho(t, 0, 200); c.fillStyle = g; c.fillRect(-sw, -sh, sw * 2, sh * 2);
      g = c.createLinearGradient(-sw / 2, -sh / 2, 0, sh * .1);
      g.addColorStop(0, "rgba(255,255,255,.09)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(-sw, -sh, sw * 2, sh * 2);
    }
    c.restore();
  }

  var seis = 0, ini = null, pulou = null, quadro = 0, acabou = false, pronta = false;
  function acaba() {
    if (acabou) { return; }
    acabou = true;
    cancelAnimationFrame(quadro); clearTimeout(teto);
    eventos.forEach(function (ev) { window.removeEventListener(ev, pula, true); });
    window.removeEventListener("resize", mede);
    main.style.transform = ""; raiz.classList.remove("tv", "tv-toca");
    tela.remove();
  }
  /* pular: a página volta ao tamanho dela na hora e a cortina some */
  function pula(e) {
    if (e && e.type === "keydown" && /^(Shift|Control|Alt|Meta)$/.test(e.key)) { return; }
    if (pulou !== null) { return; }
    pulou = performance.now(); main.style.transform = ""; raiz.classList.remove("tv");
    tela.style.pointerEvents = "none";
    tela.style.transition = "opacity " + SAIDA + "ms linear"; tela.style.opacity = "0";
    cancelAnimationFrame(quadro); setTimeout(acaba, SAIDA);
  }
  var eventos = ["pointerdown", "keydown", "wheel", "touchmove"];
  eventos.forEach(function (ev) { window.addEventListener(ev, pula, { capture: true, passive: true }); });
  window.addEventListener("resize", mede);
  /* aba aberta em segundo plano não anima: a cena espera a pessoa chegar. Com
     a aba à vista, o teto garante a saída mesmo se os quadros travarem */
  var teto = 0;
  function guarda() { clearTimeout(teto); if (!document.hidden) { teto = setTimeout(acaba, 4500); } }
  document.addEventListener("visibilitychange", guarda); guarda();

  function anda(agora) {
    if (acabou || pulou !== null) { return; }
    if (ini === null) { ini = agora; }
    var t = agora - ini;
    /* espera a letra do nome (no máximo meio segundo) com a TV apagada */
    if (!pronta && t > ACENDE - 140) { ini = agora - (ACENDE - 140); t = ACENDE - 140; }
    if (t >= FIM) { acaba(); return; }
    /* aparelho que não acompanha: metade da definição, para a cena não engasgar */
    if (pronta && !lerdo && ++nq === 6) { if (agora - seis > 230 && esc > 1) { lerdo = true; mede(); } } else if (nq === 1) { seis = agora; }
    if (t > FIM - 350) { raiz.classList.add("tv-toca"); }
    pinta(t);
    quadro = requestAnimationFrame(anda);
  }
  var vai = function () { if (!pronta) { pronta = true; mede(); } };
  setTimeout(vai, 500);
  if (document.fonts && document.fonts.load) { document.fonts.load("1em Anton", "Régis").then(vai, vai); } else { vai(); }
  mede(); pinta(0);
  raiz.classList.add("tv-arma");
  quadro = requestAnimationFrame(anda);
})();
