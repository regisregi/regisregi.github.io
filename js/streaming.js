/* RÉGIS REGI · portfólio — a casca
   A abertura com os seis destaques, a parede de pôsteres, a prateleira do
   "Exibido em", a barra que enche conforme se lê e o vidro das linhas (a luz
   que segue o mouse e a cena que sai da janela). Abrir e fechar as linhas, a
   sala de projeção e as cenas desenhadas moram no site.js.

   Sem este arquivo o site continua inteiro: as linhas abrem, a prateleira rola
   com o dedo e a abertura mostra o nome. */
(function () {
  "use strict";
  var raiz = document.documentElement;
  var MOUSE = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var ve = "IntersectionObserver" in window;
  function todos(s, em) { return Array.prototype.slice.call((em || document).querySelectorAll(s)); }
  function um(s, em) { return (em || document).querySelector(s); }

  /* ---------- a barra ----------
     Transparente em cima da abertura, vidro depois que a página anda. O nome
     pequeno espera o nome grande sair de cena. */
  var rolou = null, nomeVe = false, slide = 0;
  function barra() {
    var r = window.pageYOffset > 12;
    if (r !== rolou) { rolou = r; raiz.classList.toggle("rolou", r); }
  }
  function nomeEmCena() { raiz.classList.toggle("nome-em-cena", nomeVe && slide === 0); }
  window.addEventListener("scroll", barra, { passive: true }); barra();
  if (ve && um(".nome")) {
    new IntersectionObserver(function (es) { nomeVe = es[es.length - 1].isIntersecting; nomeEmCena(); }, { rootMargin: "-56px 0px 0px 0px" }).observe(um(".nome"));
  }

  /* a aba acesa: a seção que cruza o meio da tela (no fim da página, a última).
     A cápsula dela enche conforme a seção é lida. */
  var abas = {}, noMeio = "", ordem = [], acesa = null, contado = "";
  todos(".abas a, .guia a").forEach(function (a) {
    var k = a.getAttribute("data-sec");
    if (!abas[k]) { abas[k] = []; ordem.push(k); }
    abas[k].push(a);
  });
  function acende() {
    var fim = window.pageYOffset > 0 && window.pageYOffset + window.innerHeight >= raiz.scrollHeight - 4;
    var cena = fim ? ordem[ordem.length - 1] : noMeio;
    if (cena !== acesa) {
      acesa = cena;
      ordem.forEach(function (k) {
        abas[k].forEach(function (a) {
          a.classList.toggle("on", k === cena);
          if (k === cena) { a.setAttribute("aria-current", "true"); } else { a.removeAttribute("aria-current"); }
        });
      });
    }
    var s = cena && document.getElementById(cena);
    if (!s) { return; }
    var r = s.getBoundingClientRect(), meio = window.innerHeight * 0.55, lido = fim ? 1 : Math.max(0, Math.min(1, (meio - r.top) / Math.max(1, r.height)));
    /* de 1% em 1%: menos que isso não se vê e repintaria a barra a cada quadro */
    var conta = cena + lido.toFixed(2);
    if (conta === contado) { return; }
    contado = conta;
    abas[cena].forEach(function (a) { a.style.setProperty("--lido", lido.toFixed(2)); });
  }
  if (ve && ordem.length) {
    var espia = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { noMeio = e.target.id || ""; } });
      acende();
    }, { rootMargin: "-45% 0px -50% 0px" });
    todos(".destaque, .fila--exibido").forEach(function (s) { espia.observe(s); });
    ordem.forEach(function (k) { var s = document.getElementById(k); if (s) { espia.observe(s); } });
    var pede = 0, noQuadro = function () { pede = 0; acende(); };
    window.addEventListener("scroll", function () { if (!pede) { pede = requestAnimationFrame(noQuadro); } }, { passive: true });
  }

  /* ---------- a abertura ----------
     Quem marca o tempo é a barrinha do ponto aceso (animação do CSS): quando
     ela enche, entra o próximo. Assim o que se vê e o que acontece nunca se
     desencontram. Mouse em cima, foco do teclado e página fora da tela
     seguram; escolher um destaque ou apertar o botão para. Depois de uma
     volta inteira, volta para o nome e fica. */
  (function () {
    var caixa = um(".destaque"); if (!caixa) { return; }
    var palco = um(".dq-palco", caixa), slides = todos(".dq", caixa), pontos = um(".dq-pontos", caixa), pausa = um(".dq-pausa", caixa);
    if (slides.length < 2) { return; }
    var parado = false, fora = false, segura = 0;

    slides.forEach(function (s, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "dq-ponto";
      b.setAttribute("aria-label", s.getAttribute("aria-label"));
      b.appendChild(document.createElement("i"));
      b.addEventListener("click", function () { para(true); vai(i); });
      pontos.appendChild(b);
    });
    var bts = todos(".dq-ponto", pontos);

    function vai(n) {
      slide = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle("na-vez", i === slide); });
      bts.forEach(function (b, i) {
        b.classList.toggle("on", i === slide);
        if (i === slide) { b.setAttribute("aria-current", "true"); } else { b.removeAttribute("aria-current"); }
      });
      nomeEmCena();
    }
    function para(sim) {
      parado = sim;
      caixa.classList.toggle("parado", sim);
      pausa.setAttribute("aria-label", pausa.getAttribute(sim ? "data-tocar" : "data-pausar"));
    }
    function espera() { caixa.classList.toggle("espera", fora || segura > 0 || document.hidden || raiz.classList.contains("tv")); }

    pontos.addEventListener("animationend", function (e) {
      if (parado || e.target.parentNode !== bts[slide]) { return; }
      vai(slide + 1);
      if (slide === 0) { para(true); }
    });
    pausa.addEventListener("click", function () { para(!parado); });
    if (MOUSE) {
      todos(".dq-corpo", caixa).concat(um(".dq-guia", caixa)).forEach(function (c) {
        c.addEventListener("pointerenter", function () { segura++; espera(); });
        c.addEventListener("pointerleave", function () { segura = Math.max(0, segura - 1); espera(); });
      });
    }
    caixa.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) { caixa.dataset.foco = "1"; segura++; espera(); } });
    caixa.addEventListener("focusout", function () { if (caixa.dataset.foco) { delete caixa.dataset.foco; segura = Math.max(0, segura - 1); espera(); } });
    document.addEventListener("visibilitychange", espera);
    if (ve) { new IntersectionObserver(function (es) { fora = !es[es.length - 1].isIntersecting; espera(); }, { threshold: 0.25 }).observe(caixa); }
    /* a cortina da TV: a contagem só começa quando ela sai */
    new MutationObserver(espera).observe(raiz, { attributes: true, attributeFilter: ["class"] });

    /* o dedo passa de um para o outro */
    var x0 = null, y0 = 0;
    palco.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") { x0 = e.clientX; y0 = e.clientY; } }, { passive: true });
    palco.addEventListener("pointercancel", function () { x0 = null; }, { passive: true });
    palco.addEventListener("pointerup", function (e) {
      if (x0 === null) { return; }
      var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) { para(true); vai(slide + (dx < 0 ? 1 : -1)); }
    }, { passive: true });

    vai(0); espera(); caixa.classList.add("viva");

    /* a parede acompanha o mouse, devagar, como cenário atrás do nome */
    var plano = um(".parede-plano", caixa);
    if (MOUSE && plano) {
      var ax = 0, ay = 0, bx = 0, by = 0, anda = 0;
      var passo = function () {
        anda = 0; ax += (bx - ax) * 0.06; ay += (by - ay) * 0.06;
        plano.style.setProperty("--mx", ax.toFixed(2) + "px"); plano.style.setProperty("--my", ay.toFixed(2) + "px");
        if (Math.abs(bx - ax) + Math.abs(by - ay) > 0.1) { anda = requestAnimationFrame(passo); }
      };
      caixa.addEventListener("pointermove", function (e) {
        if (slide !== 0) { return; }
        bx = (0.5 - e.clientX / window.innerWidth) * 26; by = (0.5 - e.clientY / window.innerHeight) * 18;
        if (!anda) { anda = requestAnimationFrame(passo); }
      }, { passive: true });
    }
  })();

  /* ---------- as fileiras ----------
     No computador, setas nas pontas (só enquanto há o que ver daquele lado).
     Foco num cartão: as setas do teclado andam como o controle da TV, para os
     lados na fileira e para cima e para baixo entre fileiras. */
  function arma(em) {
    todos(".fila-caixa", em).forEach(function (c) {
      var t = um(".trilho", c); if (!t || c._pronta) { return; }
      c._pronta = true;
      if (MOUSE) {
        var par = [-1, 1].map(function (d) {
          var b = document.createElement("button");
          b.type = "button"; b.className = "seta " + (d < 0 ? "seta--ant" : "seta--prox"); b.tabIndex = -1; b.setAttribute("aria-hidden", "true");
          b.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + (d < 0 ? "M14.5 5l-7 7 7 7" : "M9.5 5l7 7-7 7") + '"/></svg>';
          b.addEventListener("click", function () {
            var li = t.firstElementChild, vao = parseFloat(getComputedStyle(t).columnGap) || 0, passo = li.offsetWidth + vao;
            var cabem = Math.max(1, Math.floor((t.clientWidth - 2 * (parseFloat(getComputedStyle(t).paddingLeft) || 0) + vao) / passo));
            t.scrollBy({ left: d * cabem * passo, behavior: "smooth" });
          });
          c.appendChild(b);
          return b;
        });
        var conta = function () {
          par[0].classList.toggle("some", t.scrollLeft < 4);
          par[1].classList.toggle("some", t.scrollLeft + t.clientWidth > t.scrollWidth - 4);
        };
        t.addEventListener("scroll", conta, { passive: true }); window.addEventListener("resize", conta, { passive: true });
        conta();
        if ("ResizeObserver" in window) { new ResizeObserver(conta).observe(t); }
      }
    });
    todos(".brilha", em).forEach(inclina);
  }

  /* o cartão se inclina na direção do mouse e uma luz corre nele, como na TV.
     Só a imagem mexe: o texto embaixo fica parado. */
  function inclina(b) {
    var a = b.closest("a");
    if (!MOUSE || !a || b._pronta) { return; }
    b._pronta = true;
    a.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") { return; }
      var r = a._caixa || (a._caixa = b.getBoundingClientRect()), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      x = Math.max(0, Math.min(1, x)); y = Math.max(0, Math.min(1, y));
      b.style.setProperty("--rx", ((0.5 - y) * 9).toFixed(2) + "deg"); b.style.setProperty("--ry", ((x - 0.5) * 11).toFixed(2) + "deg");
      b.style.setProperty("--px", (x * 100).toFixed(1) + "%"); b.style.setProperty("--py", (y * 100).toFixed(1) + "%");
    }, { passive: true });
    a.addEventListener("pointerenter", function () { a._caixa = null; }, { passive: true });
    a.addEventListener("pointerleave", function () {
      a._caixa = null;
      ["--rx", "--ry"].forEach(function (v) { b.style.removeProperty(v); });
    }, { passive: true });
  }
  arma(document);

  /* foco num pôster: as setas do teclado andam na prateleira, como o controle da TV */
  document.addEventListener("keydown", function (e) {
    var lado = { ArrowRight: 1, ArrowLeft: -1 }[e.key], a = document.activeElement, t = a && a.closest ? a.closest(".trilho") : null;
    if (!lado || !t || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || !a.matches(":focus-visible")) { return; }
    var cartoes = todos("a[href]", t), alvo = cartoes[cartoes.indexOf(a) + lado];
    if (!alvo) { return; }
    e.preventDefault();
    alvo.focus({ preventScroll: true });
    alvo.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  });

  /* ---------- o vidro das linhas ----------
     A luz segue o mouse na cor da obra. Ao abrir, a cena sai da janela pequena
     e vai para o lugar dela; ao fechar, a janela volta para a marca. */
  /* quem está perto de abrir (mouse em cima, foco, ou é a próxima) já vai
     buscando a cena e os pôsteres: na hora de abrir, está tudo lá */
  function chega(l) {
    if (l._perto) { return; }
    l._perto = true; l.classList.add("perto");
    todos(".panel img[loading=lazy]", l).forEach(function (i) { i.loading = "eager"; });
  }
  todos(".linha").forEach(function (l) {
    var cabeca = um(".cabeca", l);
    if (!MOUSE) { return; }
    l.addEventListener("pointerenter", function () { chega(l); l._caixa = null; }, { passive: true });
    l.addEventListener("pointermove", function (e) {
      var r = l._caixa || (l._caixa = l.getBoundingClientRect());
      l.style.setProperty("--mx", (e.clientX - r.left).toFixed(0) + "px");
    }, { passive: true });
    cabeca.addEventListener("focusin", function () { chega(l); });
  });
  document.addEventListener("linha", function (e) {
    var l = e.detail, aberta = l.classList.contains("open"), cena = um(".cena", l), janela = um(".janela", l);
    var prox = um(".linha.a-seguir", l.closest("section")); if (prox) { chega(prox); }
    if (!aberta || l._aberta) { l._aberta = aberta; return; }
    l._aberta = true;
    /* aberta antes de aparecer na tela (quem chega pelo endereço da obra):
       já está no lugar, sem entrada nem voo */
    var chegando = l.classList.contains("surge") && !l.classList.contains("veio");
    if (chegando) { l.classList.remove("surge"); l.classList.add("veio"); }
    if (!pronto || chegando) { return; }
    l.classList.add("anda");
    if (!cena || !cena.animate || l.classList.contains("linha--pista")) { return; }   /* o paredão da Paredon tem entrada própria */
    var a = janela.getBoundingClientRect(), b = cena.getBoundingClientRect();
    if (!b.width) { return; }
    cena.animate([
      { transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px) scale(" + a.width / b.width + "," + a.height / b.height + ")", opacity: 1 },
      { transform: "none", opacity: 1 }
    ], { duration: 820, easing: "cubic-bezier(.32,.72,0,1)" });
  });
  /* Graus · Paredon: o texto manda na altura da linha, e a parede de caixas desce
     até faltarem 3rem para os reels, em qualquer largura e nos dois idiomas */
  (function () {
    var obra = um(".obra--pista"), reels = obra && um(".sheet--reels", obra), l = obra && obra.closest(".linha");
    if (!reels || !window.ResizeObserver) { return; }
    new ResizeObserver(function () {
      var y = 0, e = reels, rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      while (e && e !== l) { y += e.offsetTop; e = e.offsetParent; }
      if (e && y) { l.style.setProperty("--parede", Math.round(y - 3 * rem) + "px"); }
    }).observe(obra);
  })();
  /* o motor do paredão (js/paredao.js) só baixa quando o mouse chega na linha ou
     quando ela abre. Enquanto ele não vem, a parede espera no escuro, por pouco
     tempo: se demorar, aparece a imagem pronta */
  (function () {
    var cena = um(".linha--pista .cena[data-motor]"), l = cena && cena.closest(".linha"), pedido = false;
    if (!cena || !ve || !window.WebGL2RenderingContext || !window.ResizeObserver) { return; }
    function pede() {
      if (pedido) { return; } pedido = true;
      var s = document.createElement("script"); s.type = "module"; s.src = cena.getAttribute("data-motor");
      s.onerror = function () { cena.classList.remove("espera"); }; document.head.appendChild(s);
    }
    function abriu() {
      if (!l.classList.contains("open") || cena.classList.contains("parou")) { return; }
      cena.classList.add("espera"); window.setTimeout(function () { cena.classList.remove("espera"); }, 1600);
      pede();
    }
    l.addEventListener("pointerenter", pede, { passive: true });
    document.addEventListener("linha", function (e) { if (e.detail === l) { abriu(); } });
    abriu();
  })();
  var pronto = false;
  requestAnimationFrame(function () { pronto = true; });

  /* ---------- o que entra ----------
     Cada bloco sobe um pouco na primeira vez que aparece. Qualquer pedaço na
     tela já basta: bloco comprido nunca fica em branco. */
  if (ve) {
    var entra = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("veio"); entra.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -7% 0px" });
    todos(".sec-cab, .frentes, .grupo-tit, .linha, .duas, .gestao, .chave, .colunas, .esc-item, .fim > :not(.fim-luz)").forEach(function (b) {
      if (b.getBoundingClientRect().top < window.innerHeight) { b.classList.add("veio"); return; }
      b.classList.add("surge"); entra.observe(b);
    });
  }
  /* ---------- Escrita: a caneta ----------
     O risco do título se desenha com o título na tela; a frase à mão e o risco
     do trecho, com o trecho na tela. Só com a página parada: rolar durante o
     desenho termina o desenho na hora, e quem passa sem parar encontra tudo já
     riscado. Assim nenhum quadro da rolagem paga pela caneta. */
  if (ve) {
    var naMesa = [], riscando = [], relogio = 0, vez = 0, desde = 0, onde = 0;
    var limpa = function () {
      window.clearTimeout(vez); window.removeEventListener("scroll", correu);
      riscando.forEach(function (e) { e.classList.remove("risca"); }); riscando = [];
    };
    var correu = function () { if (Math.abs(window.pageYOffset - onde) > 12) { limpa(); } };
    var riscar = function (parada) {
      var prontos = []; limpa(); relogio = 0; window.removeEventListener("scroll", aguarda);
      naMesa.forEach(function (alvo) { olhaFolha.unobserve(alvo); prontos = prontos.concat(alvo.caneta); }); naMesa = [];
      if (parada) {
        riscando = prontos; onde = window.pageYOffset;
        prontos.forEach(function (e) { e.classList.add("risca"); void e.offsetWidth; });
        vez = window.setTimeout(limpa, 1900); window.addEventListener("scroll", correu, { passive: true });
      }
      prontos.forEach(function (e) { e.classList.remove("espera"); });
    };
    var aguarda = function () {
      window.clearTimeout(relogio);
      if (Date.now() - desde > 900) { riscar(false); } else { relogio = window.setTimeout(function () { riscar(true); }, 160); }
    };
    var olhaFolha = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var i = naMesa.indexOf(e.target);
        if (e.isIntersecting && i < 0) { naMesa.push(e.target); } else if (!e.isIntersecting && i >= 0) { naMesa.splice(i, 1); }
      });
      if (naMesa.length && !relogio) { desde = Date.now(); window.addEventListener("scroll", aguarda, { passive: true }); aguarda(); }
    }, { rootMargin: "0px 0px -12% 0px" });
    todos(".esc-item").forEach(function (c) {
      /* a frase à mão espera recortada, e peça recortada o observador não vê: quem avisa por ela é o trecho */
      [[um(".esc-frase", c)], [um(".esc-trecho", c), um(".esc-nota", c)]].forEach(function (g) {
        g.forEach(function (e) { e.classList.add("espera"); });
        g[0].caneta = g; olhaFolha.observe(g[0]);
      });
    });
  }
  /* as miniaturas dos capítulos se desenham na chegada e quando o mouse entra */
  todos(".ia-cap").forEach(function (c, i) {
    if (ve) {
      var olho = new IntersectionObserver(function (es) {
        if (es[es.length - 1].isIntersecting) { olho.disconnect(); window.setTimeout(function () { c.classList.add("chegou"); }, 300 + i * 260); }
      }, { rootMargin: "0px 0px -14% 0px" });
      olho.observe(um(".cabeca", c));
    }
    um(".cabeca", c).addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") { return; }
      c.classList.remove("chegou"); void c.offsetWidth; c.classList.add("chegou");
    });
  });
})();
