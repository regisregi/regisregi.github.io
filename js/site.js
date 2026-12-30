/* RÉGIS REGI · portfólio — comportamento
   Efeito assinatura: nome da hero entra letra a letra (porte vanilla de SplitText).
   Suporte: reveals por IntersectionObserver, rail de cenas, índice expansível,
   contagem dos números do panorama. Tudo respeita prefers-reduced-motion. */
(function () {
  "use strict";

  /* O site anima mesmo com "menos movimento" ligado no sistema (decisão do
     dono, dez/2026: portfólio de audiovisual não pode ficar parado, e o
     Windows dele vem com os efeitos desligados). "not all" é uma media query
     que nunca casa: os ramos "sem movimento" continuam no código, desarmados,
     e voltam trocando esta linha. O que pisca ou treme é cortado no CSS. */
  var MOV_NUNCA = window.matchMedia("not all");

  var reduceMotion = MOV_NUNCA.matches;

  /* PIXEL DA META — LIGADO.

     Interruptor único do site: trocar ATIVO para false desliga de verdade,
     sem meio-termo. Nada é baixado da Meta, nenhuma requisição sai e nenhum
     cookie de anúncio é criado. Vale para os dois idiomas de uma vez, porque
     este arquivo serve as duas páginas.

     Isto é rastreamento publicitário de terceiro, categoria diferente do
     Analytics, e o site não pede consentimento a ninguém. Ligado por decisão
     do dono. Se um dia entrar aviso de cookies, o lugar de amarrar o disparo
     ao aceite é aqui, na chamada de carregarPixel(). */
  var META_PIXEL = {
    ATIVO: true,
    ID: "4734001130163052"          // conjunto de dados "RegisRegiHome"
  };

  /* Fila oficial do fbq: segura as chamadas até o fbevents.js terminar de
     carregar, então evento disparado no primeiro segundo não se perde. */
  function carregarPixel() {
    if (window.fbq) { return; }
    var fbq = window.fbq = function () {
      if (fbq.callMethod) { fbq.callMethod.apply(fbq, arguments); }
      else { fbq.queue.push(arguments); }
    };
    window._fbq = window._fbq || fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.queue = [];
    /* sem PageView automático a cada troca de endereço: o fbevents.js
       embrulha history.replaceState e contaria uma visita nova a cada
       painel aberto ou fechado (#dot, #porta). A carga da página continua
       contando uma vez, e a abertura de painel segue como ViewContent. */
    fbq.disablePushState = true;

    var s = document.createElement("script");
    s.async = true;
    s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(s);

    fbq("init", META_PIXEL.ID);
    fbq("track", "PageView");
  }

  /* Ponto único de envio. Com o pixel desligado, bloqueado por extensão ou
     fora do ar, vira no-op e nada no site quebra. */
  function pixel(evento, dados) {
    if (META_PIXEL.ATIVO && typeof window.fbq === "function") {
      window.fbq("track", evento, dados || {});
    }
  }

  if (META_PIXEL.ATIVO) { carregarPixel(); }

  /* Contact: clique em qualquer e-mail da página (ou no atalho do Gmail, no
     visualizador do CV). Lead: download do CV de verdade. O clique que só
     abre o visualizador chega aqui já com preventDefault e não conta.
     Um listener só no documento cobre os dois idiomas e qualquer link novo
     que apareça depois, sem precisar religar nada. */
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a") : null;
    if (!a) { return; }
    if (a.protocol === "mailto:" || a.hasAttribute("data-contato")) {
      pixel("Contact");
    } else if (a.hasAttribute("download") && !e.defaultPrevented) {
      pixel("Lead", { content_name: "CV em PDF" });
    }
  });

  /* toque: destrava o :active no Safari do iPhone. Sem ao menos UM listener
     de touchstart no documento, o iOS não aplica :active a elemento nenhum —
     e o "corte seco no toque" do CSS ficaria mudo exatamente onde foi feito
     para falar. Passivo e vazio de propósito: o efeito colateral É o
     recurso. */
  document.addEventListener("touchstart", function () {}, { passive: true });

  /* segurar a fita: pousar o dedo pausa o marquee de marcas, o mesmo gesto
     que o hover já faz no desktop — a lista é credencial e precisa ser
     legível também no toque. Pointer Events passivos, nenhum preventDefault:
     o scroll vertical segue intacto. pointercancel é inegociável — quando o
     navegador toma o gesto para si (scroll), sem ele a fita ficaria presa.
     Com reduce-motion o trilho nem anda, então nem ligamos. */
  var faixaMarcas = document.querySelector(".marcas-faixa");
  if (faixaMarcas && !reduceMotion) {
    var soltarFita = function () { faixaMarcas.classList.remove("presa"); };
    faixaMarcas.addEventListener("pointerdown", function () {
      faixaMarcas.classList.add("presa");
    }, { passive: true });
    faixaMarcas.addEventListener("pointerup", soltarFita, { passive: true });
    faixaMarcas.addEventListener("pointercancel", soltarFita, { passive: true });
    faixaMarcas.addEventListener("pointerleave", soltarFita, { passive: true });
  }

  /* playhead: o timecode do rail corre com a rolagem, 3px = 1 quadro a
     24fps. O rail diz QUAL cena; o timecode dá a posição contínua, como o
     playhead numa timeline. O gate é o complemento EXATO da consulta que
     esconde o rail no CSS (max-width: 860px) — min-width: 861px deixava
     larguras fracionárias entre 860 e 861 com rail visível e módulo morto,
     a mesma colisão que o recuo do índice já documenta no site.css. Só o
     módulo armado põe .tc-vivo no html, e só .tc-vivo mostra o span: boot
     em tela estreita ou com menos-movimento degrada para "timecode
     ausente", nunca "congelado em 00:00:00:00". Avaliado uma vez no boot:
     religar em resize custaria mais que o caso de borda vale. textContent
     só quando o quadro muda, para scroll subpixel não repintar à toa. */
  var railTc = document.querySelector(".rail-tc");
  if (railTc && !reduceMotion && !window.matchMedia("(max-width: 860px)").matches) {
    var tcDois = function (n) { return (n < 10 ? "0" : "") + n; };
    var tcQuadro = -1;
    var tcAgendado = false;
    var tcPintar = function () {
      tcAgendado = false;
      /* Math.max: o overscroll elástico do Safari (macOS e iPad) deixa o
         pageYOffset NEGATIVO durante o rubber band, e -3 sairia impresso
         como "0-1:0-1:0-1:0-3" no rail */
      var q = Math.round(Math.max(0, window.pageYOffset || 0) / 3);
      if (q === tcQuadro) { return; }
      tcQuadro = q;
      var s = Math.floor(q / 24);
      railTc.textContent = tcDois(Math.floor(s / 3600)) + ":" +
        tcDois(Math.floor(s / 60) % 60) + ":" + tcDois(s % 60) + ":" +
        tcDois(q % 24);
    };
    window.addEventListener("scroll", function () {
      if (!tcAgendado) { tcAgendado = true; window.requestAnimationFrame(tcPintar); }
    }, { passive: true });
    document.documentElement.classList.add("tc-vivo");
    tcPintar();                    /* estado inicial: quem chega por âncora não começa em zero */
  }

  /* assinatura: quebra cada linha do nome em letras com atraso escalonado.
     O h1 leva aria-label com o nome íntegro; as letras ficam aria-hidden. */
  var name = document.querySelector(".hero-name");
  if (name && !reduceMotion) {
    var lines = Array.prototype.map.call(name.querySelectorAll(".ln"), function (ln) {
      return ln.textContent.trim();
    });
    name.setAttribute("aria-label", lines.join(" "));
    var delay = 0;
    name.querySelectorAll(".ln").forEach(function (ln) {
      ln.setAttribute("aria-hidden", "true");
      var text = ln.textContent;
      ln.textContent = "";
      text.split("").forEach(function (chr) {
        var s = document.createElement("span");
        s.className = "ch";
        s.textContent = chr;
        s.style.setProperty("--d", (delay * 0.035) + "s");
        delay += 1;
        ln.appendChild(s);
      });
    });
    name.classList.add("split");
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { name.classList.add("go"); });
    });
  }

  /* corte: cada bloco entra quando aparece */
  var cuts = document.querySelectorAll(".cut");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        /* 12% do bloco, ou 120px dele. Só a porcentagem deixava bloco comprido
           em branco: no celular Competências passa de 4.800px, 12% disso não
           cabe na tela e o conteúdo nunca aparecia. */
        if (e.isIntersecting && (e.intersectionRatio >= 0.12 || e.intersectionRect.height >= 120)) {
          e.target.classList.add("in"); io.unobserve(e.target);
        }
      });
    }, { threshold: [0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1, 0.12], rootMargin: "0px 0px -8% 0px" });
    cuts.forEach(function (c) { io.observe(c); });
  } else {
    cuts.forEach(function (c) { c.classList.add("in"); });
  }

  /* panorama: números contam até o valor ao entrar em cena */
  var stats = document.querySelectorAll(".stat dd");
  if (stats.length && !reduceMotion && "IntersectionObserver" in window) {
    var animateCount = function (el) {
      var raw = el.textContent.trim();
      var target = parseInt(raw, 10);
      if (isNaN(target)) { return; }
      var suffix = raw.replace(/^\d+/, "");
      var pad = raw.length - suffix.length;
      var t0 = null;
      var dur = 900;
      var step = function (ts) {
        if (!t0) { t0 = ts; }
        var p = Math.min((ts - t0) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        var v = String(Math.round(target * eased));
        while (v.length < pad) { v = "0" + v; }
        el.textContent = v + suffix;
        if (p < 1) { requestAnimationFrame(step); }
      };
      requestAnimationFrame(step);
    };
    var seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { animateCount(e.target); seen.unobserve(e.target); }
      });
    }, { threshold: 0.4 });
    stats.forEach(function (s) { seen.observe(s); });
  }

  /* topo: o nome pequeno espera o gigante da abertura sair de cena */
  var nomeGrande = document.querySelector(".hero-name");
  if (nomeGrande && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      document.documentElement.classList.toggle("nome-em-cena", es[es.length - 1].isIntersecting);
    }, { rootMargin: "-75px 0px 0px 0px" }).observe(nomeGrande);
  }

  /* cena ativa no rail e no menu do topo. aria-current acompanha a classe,
     para o leitor de tela saber em que cena está sem depender da cor. */
  var railLinks = {};
  document.querySelectorAll(".rail a, .top-nav a").forEach(function (a) {
    (railLinks[a.dataset.sec] = railLinks[a.dataset.sec] || []).push(a);
  });
  if ("IntersectionObserver" in window) {
    /* a cena é a que cruza o meio da tela, menos no fim da página: Contato é
       curto e, em tela alta (tablet), nunca chega ao meio. Sem o fim, o menu
       ficava parado em Escrita com o e-mail na tela. */
    var noMeio = "", noFim = false, itens = document.querySelectorAll(".rail a"), ultima = itens.length ? itens[itens.length - 1].dataset.sec : "";
    var marca = function () {
      var cena = noFim ? ultima : noMeio;
      Object.keys(railLinks).forEach(function (k) {
        railLinks[k].forEach(function (a) {
          a.classList.toggle("on", k === cena);
          if (k === cena) { a.setAttribute("aria-current", "true"); } else { a.removeAttribute("aria-current"); }
        });
      });
    };
    var verFim = function () {
      var f = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      if (f !== noFim) { noFim = f; marca(); }
    };
    window.addEventListener("scroll", verFim, { passive: true });
    window.addEventListener("resize", verFim, { passive: true });
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { noMeio = e.target.id; } });
      marca();
    }, { rootMargin: "-45% 0px -50% 0px" });
    /* abertura e panorama como sentinelas sem link: quando uma delas entra
       na faixa, o rail é limpo e nenhuma cena fica marcada. Sem isto, quem
       voltava ao topo deixava o 01 aceso. Observadas ANTES das seções para
       que, no mesmo lote, a seção que entra seja a última e vença. */
    [".hero", ".stats-band"].forEach(function (sel) {
      var s = document.querySelector(sel);
      if (s) { spy.observe(s); }
    });
    /* os ids das seções vêm do próprio rail, então o mesmo script serve
       para a página em português e para a versão em inglês em /en/ */
    Object.keys(railLinks).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { spy.observe(el); }
    });
  }
  /* ---------- índice de Trabalho ----------
     A linha inteira expande, o nome é o botão. Quatro regras:

     1. UM PAINEL POR VEZ, EM CORTE SECO. Abrir uma linha fecha a que
        estava aberta. Antes cada clique só alternava a própria linha:
        duas tentativas e o índice de onze linhas virava um corredor de
        painéis. A anterior fecha SEM transição e a rolagem desconta, no
        mesmo quadro, a altura que sumiu acima da âncora (a linha tocada,
        ou o link clicado no "Exibido em"), para nada fugir do dedo.

     2. ENDEREÇO PRÓPRIO. Abrir grava #dot, #porta... na barra
        (replaceState, nunca pushState: o voltar continua saindo do site,
        não vira desfazer), e chegar com o endereço abre a linha. A chave
        é o id do painel sem o "p-" de propósito: como nenhum elemento tem
        esse id, o navegador não tenta rolar sozinho até um painel de
        altura zero e brigar com a chegada.

     3. PAINEL FECHADO SAI DO TAB E DO LEITOR DE TELA. Fechado só por
        altura zero, os 21 links de dentro continuavam no caminho do Tab
        (21 de 60 paradas). Onde existe hidden="until-found", o texto
        segue achável no Ctrl+F e a busca ABRE a linha; onde não existe,
        aria-hidden e tabindex resolvem o Tab sem tirar o texto da busca.
        Enquanto a altura recolhe, inert segura o mesmo papel.

     4. Esc com o foco dentro da linha fecha e devolve o foco ao nome.

     Com menos-movimento, abrir e fechar também são secos.
     Cliques em links de dentro do painel passam direto. */
  var rows = Array.prototype.filter.call(document.querySelectorAll(".row"), function (r) {
    return !!r.querySelector("button.row-name") && !!r.querySelector(".panel");
  });
  var mqSemMovimento = MOV_NUNCA;
  var ATE_ACHAR = "onbeforematch" in document.body;
  var FOCAVEIS = "a[href], button, iframe, [tabindex]";
  /* ficha de chegada: só a última intenção do visitante abre. Um clique
     numa linha, a busca ou outra chegada matam a que estava a caminho. */
  var vezDaChegada = 0;

  function botaoDe(row) { return row.querySelector("button.row-name"); }
  function painelDe(row) { return row.querySelector(".panel"); }
  function mioloDe(row) { var p = painelDe(row); return p ? p.firstElementChild : null; }
  function chaveDe(row) { var p = painelDe(row); return p && p.id ? p.id.replace(/^p-/, "") : ""; }

  /* html{scroll-behavior:smooth} animaria qualquer scrollTo: o salto seco
     desliga a regra só durante a chamada, o mesmo truque da sala */
  function saltoSeco(y) {
    var h = document.documentElement.style, antes = h.scrollBehavior;
    h.scrollBehavior = "auto";
    window.scrollTo(0, Math.max(0, y));
    h.scrollBehavior = antes;
  }
  /* o topo da linha menos o scroll-margin-top dela (o respiro do topo
     fixo, lido do CSS para não duplicar a medida). Mede onde a linha VAI
     assentar: enquanto a lista não foi revelada, cada linha vem 24px
     abaixo por translateY (.js .cut > *), e o getBoundingClientRect conta
     o transform. Sem o desconto, quem chegava pelo "Exibido em" ou por
     #dot parava 24px acima, com o nome debaixo da barra. */
  function alvoDe(row) {
    var margem = parseFloat(getComputedStyle(row).scrollMarginTop) || 0;
    return Math.max(0, row.getBoundingClientRect().top - desvioDe(row) + window.pageYOffset - margem);
  }
  function desvioDe(el) {
    var tr = getComputedStyle(el).transform;
    if (!tr || tr === "none") { return 0; }
    try {
      var Matriz = window.DOMMatrixReadOnly || window.WebKitCSSMatrix;
      return Matriz ? new Matriz(tr).m42 : 0;
    } catch (err) { return 0; }
  }
  /* o mesmo para uma seção (#gestao): o respiro é o do salto nativo, com o
     scroll-padding do html, e quem ainda pode estar 24px abaixo é o bloco
     da revelação que a contém. */
  function alvoDaSecao(sec) {
    var bloco = sec.closest(".cut > *");
    var recuo = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    return Math.max(0, alvoDe(sec) - (bloco && bloco !== sec ? desvioDe(bloco) : 0) - recuo);
  }

  function selar(row) {
    var m = mioloDe(row); if (!m) { return; }
    m.inert = false;              /* inert tiraria o texto da busca; o selo cuida do Tab */
    if (ATE_ACHAR) { m.setAttribute("hidden", "until-found"); return; }
    m.setAttribute("aria-hidden", "true");
    Array.prototype.forEach.call(m.querySelectorAll(FOCAVEIS), function (el) {
      if (!el.hasAttribute("data-tab0")) {
        el.setAttribute("data-tab0", el.hasAttribute("tabindex") ? el.getAttribute("tabindex") : "");
      }
      el.setAttribute("tabindex", "-1");
    });
  }
  function desselar(row) {
    var m = mioloDe(row); if (!m) { return; }
    window.clearTimeout(row._selo);
    m.inert = false;
    m.removeAttribute("hidden");
    m.removeAttribute("aria-hidden");
    Array.prototype.forEach.call(m.querySelectorAll("[data-tab0]"), function (el) {
      var v = el.getAttribute("data-tab0");
      if (v === "") { el.removeAttribute("tabindex"); } else { el.setAttribute("tabindex", v); }
      el.removeAttribute("data-tab0");
    });
  }

  function endereco(row, aberto) {
    var k = chaveDe(row);
    if (!k || !window.history || !history.replaceState) { return; }
    try {
      if (aberto) { history.replaceState(history.state, "", "#" + k); }
      else if (location.hash === "#" + k) { history.replaceState(history.state, "", location.pathname + location.search); }
    } catch (err) {}
  }
  function chaveDoHash() {
    var k = "";
    try { k = decodeURIComponent((location.hash || "").slice(1)); } catch (err) {}
    return /^[a-z0-9-]+$/i.test(k) ? k : "";
  }
  function linhaDoHash() {
    var k = chaveDoHash();
    var p = k ? document.getElementById("p-" + k) : null;
    var r = p && p.classList.contains("panel") ? p.closest(".row") : null;
    return r && rows.indexOf(r) >= 0 ? r : null;
  }
  function secaoDoHash() {
    var k = chaveDoHash();
    var el = k ? document.getElementById(k) : null;
    return el && !el.closest(".panel, dialog") ? el : null;
  }

  /* medição: abrir o painel não gera navegação, então o Analytics não
     enxerga sozinho. Enviamos só na abertura, com a origem quando ela não
     é o clique direto na linha ("exibido_em", "link", "busca"). Se o gtag
     não estiver ativo (bloqueador), não faz nada. */
  function registrar(row, origem) {
    var nome = botaoDe(row).textContent.trim();
    if (typeof window.gtag === "function") {
      var dados = { projeto: nome };
      if (origem) { dados.origem = origem; }
      window.gtag("event", "abrir_projeto", dados);
    }
    pixel("ViewContent", { content_name: nome });
  }

  /* seca = sem a transição de altura, para quem mede a página logo depois */
  function fechar(row, seca) {
    if (!row.classList.contains("open")) { return; }
    var painel = painelDe(row), m = mioloDe(row);
    window.clearTimeout(row._selo);
    if (seca && painel) { painel.style.transition = "none"; }
    row.classList.remove("open");
    botaoDe(row).setAttribute("aria-expanded", "false");
    endereco(row, false);
    if (seca) {
      if (painel) { void painel.offsetHeight; painel.style.transition = ""; }
      selar(row);
    } else {
      /* inert já no começo: o miolo sai do Tab e do leitor de tela, mas
         continua desenhado enquanto a altura fecha (.5s no CSS). O selo
         entra no fim, senão o conteúdo sumiria no meio do movimento. */
      if (m) { m.inert = true; }
      row._selo = window.setTimeout(function () {
        if (!row.classList.contains("open")) { selar(row); }
      }, 560);
    }
  }
  /* origem false = retorno (recarga, aba restaurada): abre sem contar */
  function abrirLinha(row, origem, seca) {
    if (row.classList.contains("open")) { return false; }
    var painel = painelDe(row);
    desselar(row);
    if (seca && painel) { painel.style.transition = "none"; }
    row.classList.add("open");
    botaoDe(row).setAttribute("aria-expanded", "true");
    if (seca && painel) { void painel.offsetHeight; painel.style.transition = ""; }
    endereco(row, true);
    if (origem !== false) { registrar(row, origem); }
    return true;
  }
  /* fecha as outras em corte seco e segura a âncora no lugar: se o painel
     fechado estava ACIMA dela, a página encolheu por cima e a rolagem
     desconta a diferença no mesmo quadro. Abaixo, nada se mexe. */
  function fecharOutras(row, ancora) {
    var antes = ancora ? ancora.getBoundingClientRect().top : 0, houve = false;
    rows.forEach(function (r) {
      if (r !== row && r.classList.contains("open")) { fechar(r, true); houve = true; }
    });
    if (houve && ancora) {
      var delta = ancora.getBoundingClientRect().top - antes;
      if (Math.abs(delta) > 0.5) { saltoSeco((window.pageYOffset || 0) + delta); }
    }
    return houve;
  }

  /* chegar e abrir, em DOIS TEMPOS, não um. Rolagem e expansão juntas eram
     dois movimentos brigando: a página crescia embaixo enquanto o scroll
     corria e a chegada parecia fora do lugar. Sequenciado lê como cena:
     chega, abre. Serve ao "Exibido em", ao endereço (#dot) e ao hashchange.

     A chegada é vigiada por POSIÇÃO (pageYOffset dentro de 4px do alvo,
     com rede de 1,2s), não por scrollend, que o Safari demorou a ter.
     Depois de abrir, um assentamento: linha perto do PÉ da página não
     alcança o alvo antes de abrir (não existe rolagem sobrando), então o
     painel crescendo libera altura e um segundo scrollTo curto encosta a
     linha no lugar. Só roda se ficou longe (>8px).

     Se a pessoa toca, rola ou tecla no meio do caminho, a página é dela:
     a linha abre onde estiver e nada rola de novo. Se o dedo ou o mouse
     aperta OUTRA linha ou link, a chegada morre ali mesmo, antes do click,
     e a rolagem para: senão o painel de destino abria no intervalo entre
     apertar e soltar e empurrava a linha escolhida para longe do ponteiro.
     Os gestos que acionaram o link aconteceram antes destes ouvintes
     existirem.

     seco = salto e abertura imediatos, sem coreografia: é o caso de quem
     chega pelo endereço (a página já abre cortada no trabalho) e de quem
     pediu menos movimento. */
  function chegarEAbrir(row, origem, ancora, seco) {
    var vez = ++vezDaChegada;
    var btn = botaoDe(row);
    fecharOutras(row, ancora || null);
    var alvo = alvoDe(row);
    if (seco || mqSemMovimento.matches) {
      saltoSeco(alvo);
      abrirLinha(row, origem, true);
      btn.focus({ preventScroll: true });
      return;
    }
    var largou = false;
    var GESTOS = ["touchstart", "wheel", "keydown", "mousedown"];
    var desistir = function (e) {
      largou = true;
      var t = e && e.target;
      if ((e.type === "mousedown" || e.type === "touchstart") && t && t.closest && t.closest(".row, a")) {
        vezDaChegada++;
        saltoSeco(window.pageYOffset || 0);
      }
    };
    var soltarGestos = function () {
      GESTOS.forEach(function (ev) { window.removeEventListener(ev, desistir); });
    };
    var abrir = function () {
      if (vez !== vezDaChegada) { soltarGestos(); return; }
      fecharOutras(row, btn);       /* rede: nada mais pode ter ficado aberto */
      abrirLinha(row, origem, false);
      btn.focus({ preventScroll: true });
      if (largou) { soltarGestos(); return; }
      window.setTimeout(function () {
        soltarGestos();
        if (largou || vez !== vezDaChegada) { return; }
        var fim = alvoDe(row);
        if (Math.abs(window.pageYOffset - fim) > 8) {
          window.scrollTo({ top: fim, behavior: "smooth" });
        }
      }, 120);
    };
    if (Math.abs(window.pageYOffset - alvo) < 4) { abrir(); return; }
    GESTOS.forEach(function (ev) { window.addEventListener(ev, desistir, { passive: true }); });
    window.scrollTo({ top: alvo, behavior: "smooth" });
    var desde = Date.now();
    var vigiar = function () {
      if (vez !== vezDaChegada) { soltarGestos(); return; }
      if (largou || Math.abs(window.pageYOffset - alvo) < 4 || Date.now() - desde > 1200) { abrir(); return; }
      window.requestAnimationFrame(vigiar);
    };
    window.requestAnimationFrame(vigiar);
  }

  rows.forEach(function (row) {
    var btn = botaoDe(row);
    selar(row);                       /* todas nascem fechadas */

    row.addEventListener("click", function (e) {
      /* qualquer clique DENTRO do painel aberto não deve alternar a linha,
         só o cabeçalho (número, nome, meta, +) deve. Antes só link era
         ignorado, e clicar num pôster sem material (sem <a>, caso de
         Temporada de Bônus e A Estranha na Cama) ou até no parágrafo de
         descrição borbulhava até aqui e fechava a subseção sozinho. .panel é
         irmão do cabeçalho, nunca o envolve, então este guard não impede
         abrir a linha pelo nome. */
      if (e.target.closest(".panel")) { return; }
      if (e.target.closest("a")) { return; }
      vezDaChegada++;                 /* uma chegada a caminho morre aqui */
      var seca = mqSemMovimento.matches;
      if (row.classList.contains("open")) { fechar(row, seca); return; }
      fecharOutras(row, row);
      abrirLinha(row, "", seca);
      /* linha tocada na metade de BAIXO da tela: o painel nasceria abaixo
         da dobra. Só nesse caso a linha sobe até a margem do topo; com o
         cabeçalho na metade de cima a página não se mexe. */
      if (row.getBoundingClientRect().top > window.innerHeight * 0.5) {
        var alvo = alvoDe(row);
        if (seca) { saltoSeco(alvo); }
        else { window.scrollTo({ top: alvo, behavior: "smooth" }); }
      }
    });

    row.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !row.classList.contains("open")) { return; }
      var seca = mqSemMovimento.matches;
      fechar(row, seca);
      /* foco vindo do pé de um painel alto: o nome ficou acima da tela ou
         sob o topo fixo. A linha volta à margem antes de receber o foco. */
      var margem = parseFloat(getComputedStyle(row).scrollMarginTop) || 0;
      if (row.getBoundingClientRect().top < margem) {
        if (seca) { saltoSeco(alvoDe(row)); }
        else { window.scrollTo({ top: alvoDe(row), behavior: "smooth" }); }
      }
      btn.focus({ preventScroll: true });
    });

    /* a busca do navegador achou texto dentro de um painel fechado: abre a
       linha em corte seco ANTES de o navegador rolar até o achado, para
       ele pousar já na página final. Só existe com hidden="until-found". */
    var miolo = mioloDe(row);
    if (miolo && ATE_ACHAR) {
      miolo.addEventListener("beforematch", function () {
        vezDaChegada++;
        fecharOutras(row, null);
        abrirLinha(row, "busca", true);
      });
    }
  });

  /* a troca de idioma leva junto o trabalho aberto: os ids dos painéis são
     iguais nas duas páginas, então /en/#dot abre a mesma linha. O href é
     montado na hora do uso (clique, toque, teclado, prévia do link) e só
     viaja hash que corresponde a uma linha; o de seção muda de nome por
     idioma (#sobre/#about) e fica de fora. */
  Array.prototype.forEach.call(document.querySelectorAll(".lang a.lang-bt[href]"), function (a) {
    var base = a.getAttribute("href").split("#")[0];
    var ajusta = function () { a.setAttribute("href", base + (linhaDoHash() ? location.hash : "")); };
    ["click", "focus", "pointerenter", "touchstart"].forEach(function (ev) {
      a.addEventListener(ev, ajusta, { passive: true });
    });
  });

  /* faixa "Exibido em" (e qualquer link com data-alvo): cada canal leva à
     subseção mais relevante. Modificador de teclado ou id inexistente: o
     href age sozinho. */
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[data-alvo]") : null;
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
    var painel = document.getElementById(a.getAttribute("data-alvo"));
    var row = painel && painel.closest(".row");
    if (!row || rows.indexOf(row) < 0) { return; }
    e.preventDefault();
    chegarEAbrir(row, a.getAttribute("data-origem") || "exibido_em", a, false);
  });

  /* quem chega com o endereço de um trabalho (regisregi.com/#dot) cai na
     linha já aberta. Como fontes e imagens ainda podem empurrar a página
     depois do boot, o pouso é refeito no load e quando as fontes assentam,
     a menos que a pessoa já tenha mexido na página.

     O endereço de uma SEÇÃO (regisregi.com/#gestao) passa pelo mesmo
     acerto. Quem rola ali é o navegador: descia devagar até um alvo medido
     antes de as fontes chegarem, a página encolhia uns 300px no caminho e a
     chegada passava do título. Por isso, durante a chegada, a rolagem suave
     do html fica desligada (cortar por cima de uma rolagem em curso soma as
     duas no Chrome) e volta quando tudo assentou.

     Recarga, aba restaurada pelo celular ou voltar sem cache NÃO são
     chegada: o endereço ainda é o da linha que a pessoa deixou aberta. A
     linha reabre em seco, sem rolar e sem contar, e a restauração de
     rolagem do navegador mede a página já com ela aberta e devolve a
     pessoa onde estava. hashchange cobre o endereço trocado à mão. */
  (function () {
    var row = linhaDoHash();
    var tipo = "";
    try {
      var pf = window.performance;
      var nav = pf && pf.getEntriesByType ? pf.getEntriesByType("navigation")[0] : null;
      tipo = nav ? nav.type : (pf && pf.navigation ? ["navigate", "reload", "back_forward"][pf.navigation.type] || "" : "");
    } catch (err) {}
    var retorno = tipo === "reload" || tipo === "back_forward" || document.wasDiscarded === true;
    var secao = row || retorno ? null : secaoDoHash();
    if (row && retorno) {
      abrirLinha(row, false, true);
    } else if (row || secao) {
      var raiz = document.documentElement.style;
      if (row) { chegarEAbrir(row, "link", null, true); }
      else { raiz.scrollBehavior = "auto"; }
      var firme = true;
      var soltar = function () { firme = false; };
      ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (ev) {
        window.addEventListener(ev, soltar, { passive: true, once: true });
      });
      var pousar = function () {
        if (!firme) { return; }
        if (secao) { saltoSeco(alvoDaSecao(secao)); }
        else if (row.classList.contains("open")) { saltoSeco(alvoDe(row)); }
      };
      var assentar = function () {
        pousar();
        window.setTimeout(function () { pousar(); if (secao) { raiz.scrollBehavior = ""; } }, 300);
      };
      window.addEventListener("load", function () {
        pousar();
        if (document.fonts && document.fonts.ready) { document.fonts.ready.then(assentar); }
        else { assentar(); }
      });
    }
    window.addEventListener("hashchange", function () {
      var r = linhaDoHash();
      if (r && !r.classList.contains("open")) { chegarEAbrir(r, "link", null, false); }
    });
  })();

  /* ---------- sala de projeção ----------
     Clicar num pôster abre o vídeo aqui dentro em vez de mandar o visitante
     para o YouTube. O <a href> continua no HTML: sem JS, sem <dialog> ou com
     data-embed="off", o clique volta a levar para fora, que é a degradação
     honesta. Nenhum iframe existe antes do clique e nenhum sobrevive ao
     fechamento, então a página em repouso continua sem player nenhum. */
  var proj = document.getElementById("proj");
  if (proj && typeof proj.showModal === "function") (function () {

    /* INSTAGRAM DESLIGADO. O embed carrega como documento cross-origin
       legítimo, mas nunca foi confirmado VISUALMENTE o que ele desenha, e o
       modo de falha é o pior possível num portfólio: a sala abre bonita e no
       meio dela um retângulo branco ou um pedido de login, e quem olha conclui
       que o material não existe. São 4 pôsteres contra 13, e o painel do Grupo
       Sal é 100% Instagram, então a falha não seria um pôster estranho, seria
       um trabalho inteiro quebrado. Enquanto for false, esses 4 seguem como
       link externo, que é o comportamento conhecido e correto de hoje.
       Para ligar: conferir os quatro embeds em janela anônima e no celular, e
       trocar para true. Vale para os dois idiomas de uma vez. */
    var EMBED_IG = false;

    var room = proj.querySelector(".proj-room"), slot = proj.querySelector(".proj-slot");
    var elIdx = proj.querySelector(".proj-idx"), elSrc = proj.querySelector(".proj-src");
    var elTit = proj.querySelector(".proj-title"), elOut = proj.querySelector(".proj-out");
    var elBlind = proj.querySelector(".proj-blind"), btnX = proj.querySelector(".proj-x");
    var elNav = proj.querySelector(".proj-nav"), elCount = proj.querySelector(".proj-count");
    var btnPrev = proj.querySelector(".proj-prev"), btnNext = proj.querySelector(".proj-next");
    var elLive = proj.querySelector(".proj-live");
    var elList = proj.querySelector(".proj-list"), elListOl = elList.querySelector("ol");

    /* faixas de cada playlist, assadas no HTML. Extraídas uma vez da própria
       lista do YouTube, então a sala monta o índice sem chave de API e sem
       script externo rodando no navegador de quem visita. */
    var LISTAS = {};
    try {
      var brutas = document.getElementById("proj-listas");
      if (brutas) { LISTAS = JSON.parse(brutas.textContent); }
    } catch (err) { LISTAS = {}; }
    var faixa = 0;                      /* episódio atual dentro da playlist */
    var mqMotion = MOV_NUNCA;
    var LANG = (document.documentElement.lang || "en").slice(0, 2);
    var opener = null, closing = false, guard = 0, igTimer = 0, igOk = false;
    var scrollY = 0, downInRoom = false, warmed = {};
    var rolo = [], pos = 0, atual = null;

    /* data-* manda; sem ele, deduz do href, então pôster colado amanhã
       funciona sem tocar no JS. list= é testado ANTES de v= porque
       watch?v=X&list=Y deve abrir a lista. */
    function receita(a) {
      var kind = a.getAttribute("data-embed") || "", id = a.getAttribute("data-id") || "";
      if (kind === "off") { return null; }
      var href = a.getAttribute("href") || "", m;
      if (!kind || !id) {
        if ((m = href.match(/[?&]list=([\w-]+)/))) { kind = "yt-list"; id = m[1]; }
        else if ((m = href.match(/(?:v=|youtu\.be\/|\/embed\/)([\w-]{11})/))) { kind = "yt"; id = m[1]; }
        else if ((m = href.match(/instagram\.com\/(?:[^\/?#]+\/)?(p|reel|tv)\/([\w-]+)/))) { kind = "ig"; id = m[1] + "/" + m[2]; }
        /* Spotify tem endpoint de embed próprio (/embed/show/ID), então o
           podcast toca aqui dentro como o vídeo toca */
        else if ((m = href.match(/open\.spotify\.com\/(show|episode|playlist|album)\/([\w]+)/))) { kind = "sp-" + m[1]; id = m[2]; }
      }
      if (kind === "ig" && !EMBED_IG) { return null; }
      return (kind && id) ? { kind: kind, id: id } : null;
    }

    /* playsinline=1 é o parâmetro decisivo: sem ele o iOS arranca o vídeo para
       o player nativo em tela cheia e a premissa de reter morre. color=white
       apaga a barra vermelha, a única cor forte que entraria na sala. */
    function fonte(r) {
      var q = "autoplay=1&playsinline=1&rel=0&color=white&iv_load_policy=3&hl=" + LANG;
      if (r.kind === "yt") { return "https://www.youtube-nocookie.com/embed/" + r.id + "?" + q; }
      if (r.kind === "yt-list") {
        var itens = LISTAS[r.id];
        /* com as faixas em mãos tocamos VÍDEO A VÍDEO e a navegação é a nossa
           lista, não a do YouTube. Sem elas, cai no endpoint de playlist do
           YouTube, que ainda funciona, só sem índice próprio. */
        if (itens && itens[faixa]) {
          return "https://www.youtube-nocookie.com/embed/" + itens[faixa].id + "?" + q;
        }
        return "https://www.youtube-nocookie.com/embed/videoseries?list=" + r.id + "&" + q;
      }
      if (r.kind.indexOf("sp-") === 0) {
        return "https://open.spotify.com/embed/" + r.kind.slice(3) + "/" + r.id + "?theme=0";
      }
      return "https://www.instagram.com/" + r.id + "/embed/captioned/";
    }

    /* desenha o índice de episódios. aria-current marca a faixa em exibição,
       que é o que leitor de tela usa para dizer "item atual". */
    function montarLista(r) {
      var itens = (r.kind === "yt-list") ? LISTAS[r.id] : null;
      elListOl.textContent = "";
      if (!itens || itens.length < 2) { elList.hidden = true; return false; }
      itens.forEach(function (item, i) {
        var li = document.createElement("li");
        var b = document.createElement("button");
        b.type = "button";
        b.className = "proj-faixa";
        b.setAttribute("aria-current", i === faixa ? "true" : "false");
        var n = document.createElement("span");
        n.className = "n"; n.textContent = zero(i + 1);
        /* o número é ordinal visual: a <ol> já anuncia "item 3 de 6", e sem
           isto o nome acessível do botão sairia colado, "03A Força de Arte" */
        n.setAttribute("aria-hidden", "true");
        var t = document.createElement("span");
        t.className = "t"; t.textContent = item.t;
        b.appendChild(n); b.appendChild(t);
        b.addEventListener("click", function () {
          if (i === faixa) { return; }
          faixa = i;
          pintar(true);
        });
        li.appendChild(b);
        elListOl.appendChild(li);
      });
      elList.hidden = false;
      return true;
    }
    function host(r) { return r.kind === "ig" ? "https://www.instagram.com" : "https://www.youtube-nocookie.com"; }
    function aquecer(r) {
      var h = host(r); if (warmed[h]) { return; } warmed[h] = 1;
      var l = document.createElement("link");
      l.rel = "preconnect"; l.href = h; l.crossOrigin = "";
      document.head.appendChild(l);
    }
    function ouvirIG(e) { if (e.origin === "https://www.instagram.com") { igOk = true; } }
    function zero(n) { return (n < 10 ? "0" : "") + n; }

    function pintar(troca) {
      var a = rolo[pos], r = receita(a);
      var fig = a.closest("figure"), cap = fig && fig.querySelector("figcaption");
      var linhaDoAlvo = a.closest(".row");
      var nomeDaLinha = linhaDoAlvo && linhaDoAlvo.querySelector(".row-name");
      /* cadeia de recurso para o título: legenda do pôster, alt da imagem e,
         por último, o nome da própria linha de Trabalho. Sem o último elo, quem
         abre a sala pelo BOTÃO da peça — podcast do MQE, playlist da
         Maracutaia — via o título VAZIO: o botão não mora dentro de <figure>
         nem carrega <img>, então os dois primeiros elos falham. */
      var titulo = (cap ? cap.textContent.trim() : "")
        || ((a.querySelector("img") || {}).alt || "")
        || (nomeDaLinha ? nomeDaLinha.textContent.trim() : "");

      elTit.textContent = titulo;        /* nome vem do HTML: bilíngue de graça */
      elOut.href = a.href;
      elBlind.hidden = true;

      var temLista = montarLista(r);
      /* som não é vídeo: o embed do Spotify tem altura própria e ficaria
         perdido dentro de um retângulo 16:9 */
      var forma = r.kind === "ig" ? "ig"
        : (r.kind.indexOf("sp-") === 0 ? "som" : (temLista ? "list" : "wide"));
      room.setAttribute("data-shape", forma);

      elNav.hidden = rolo.length < 2;
      elCount.textContent = zero(pos + 1) + " / " + zero(rolo.length);
      btnPrev.disabled = (pos === 0);
      btnNext.disabled = (pos === rolo.length - 1);

      /* 302 e 502 apontam para a MESMA playlist, mas abrem em faixas
         diferentes (data-start), então a faixa entra na comparação: mesmo
         kind+id+faixa não recria o iframe e o vídeo em andamento não
         reinicia; faixa diferente troca o vídeo. */
      var mesma = atual && atual.kind === r.kind && atual.id === r.id && atual.faixa === faixa;
      if (!mesma) {
        window.clearTimeout(igTimer);
        window.removeEventListener("message", ouvirIG);
        slot.textContent = "";
        var f = document.createElement("iframe");
        f.src = fonte(r);
        f.title = titulo;                /* iframe sem title é falha de WCAG 4.1.2 */
        f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        f.setAttribute("allowfullscreen", "");
        f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
        slot.appendChild(f);
        if (r.kind === "ig") {
          igOk = false;
          window.addEventListener("message", ouvirIG);
          igTimer = window.setTimeout(function () { if (!igOk) { elBlind.hidden = false; } }, 3000);
        }
      }
      atual = { kind: r.kind, id: r.id, faixa: faixa };

      /* dígitos e ponto médio são neutros de idioma: nenhuma string em JS.
         Com índice de episódios, quem é anunciado é a faixa, que é o que
         mudou de fato. */
      var itensAgora = (r.kind === "yt-list") ? LISTAS[r.id] : null;
      elLive.textContent = (itensAgora && itensAgora[faixa])
        ? itensAgora[faixa].t + " · " + (faixa + 1) + "/" + itensAgora.length
        : titulo + " · " + (pos + 1) + "/" + rolo.length;

      if (troca && !mqMotion.matches) {
        proj.classList.remove("is-cut"); void proj.offsetWidth; proj.classList.add("is-cut");
      }
      if (typeof window.gtag === "function") {
        window.gtag("event", "abrir_video", { producao: titulo, fonte: r.kind });
      }
      pixel("ViewContent", { content_name: titulo, content_type: "video" });
    }

    /* as setas do rodapé andam entre PRODUÇÕES da folha de contato; o índice
       ao lado da tela anda entre EPISÓDIOS da produção atual. Trocar de
       produção volta a faixa para o começo, ou para a que o pôster pede. */
    function andar(d) {
      var n = pos + d;
      if (n < 0 || n >= rolo.length) { return; }
      pos = n;
      faixa = parseInt(rolo[pos].getAttribute("data-start") || "0", 10) || 0;
      pintar(true);
      /* se a seta que tinha o foco acabou de ser desabilitada, o foco cairia
         no body e a prisão do dialog ficaria sem alvo: passa para a outra */
      if (document.activeElement === btnPrev && btnPrev.disabled) { btnNext.focus(); }
      if (document.activeElement === btnNext && btnNext.disabled) { btnPrev.focus(); }
    }

    function abrir(a) {
      var r = receita(a); if (!r) { return false; }
      if (proj.open) { return true; }
      /* o contêiner do rolo é o contact sheet OU a peça inteira: o botão da
         peça (playlist da Maracutaia, esquete do Porta, podcast do MQE) mora
         fora do .sheet, e sem isso ele caía para fora do site em vez de abrir
         a sala */
      var sheet = a.closest(".sheet") || a.closest(".peca"), row = a.closest(".row");
      if (!sheet) { return false; }

      /* o rolo é a folha de contato daquele trabalho: quem entrou por um
         trailer pode ver os outros sem voltar. Figuras .mute não têm <a> e
         saem sozinhas; com EMBED_IG false os 4 do Instagram também saem, então
         o contador nunca promete o que não existe. */
      rolo = Array.prototype.filter.call(sheet.querySelectorAll("a[href]"), function (x) { return !!receita(x); });
      pos = rolo.indexOf(a); if (pos < 0) { return false; }

      var idx = row && row.querySelector(".row-idx"), nom = row && row.querySelector(".row-name");
      elIdx.textContent = idx ? idx.textContent.trim() : "";
      elSrc.textContent = nom ? nom.textContent.trim() : "";

      opener = a; atual = null; limpo = false;
      faixa = parseInt(a.getAttribute("data-start") || "0", 10) || 0;
      pintar(false);

      travarRolagem();
      proj.showModal();
      btnX.focus({ preventScroll: true });
      try { history.pushState({ proj: 1 }, ""); } catch (err) {}   /* voltar do Android fecha */
      return true;
    }

    function pedirFechar(viaPop) {
      if (!proj.open || closing) { return; }
      closing = true;
      slot.textContent = "";             /* o som corta ANTES da animação */
      if (!viaPop && history.state && history.state.proj) { try { history.back(); } catch (err) {} }
      /* consulta o MediaQueryList VIVO, não a var do boot: com animation:none
         o animationend nunca dispara e o modal ficaria preso com a página
         travada sem rolagem. */
      if (mqMotion.matches) { fecharAgora(); return; }
      proj.classList.add("is-closing");
      proj.addEventListener("animationend", noFim);
      guard = window.setTimeout(fecharAgora, 500);   /* segunda rede */
    }
    function noFim(e) { if (e.target === proj) { fecharAgora(); } }
    function fecharAgora() {
      window.clearTimeout(guard);
      proj.removeEventListener("animationend", noFim);
      proj.classList.remove("is-closing", "is-cut");
      if (proj.open) { proj.close(); }
      limpar();
    }

    /* LIMPEZA. Chamada direto por fecharAgora, que é o funil por onde passam
       Esc, o ×, o clique no preto e o botão voltar. Não dependemos do evento
       close do <dialog> para isto: ele existe na especificação, mas medindo
       aqui num showModal/close direto, sem nosso código no meio, ele não
       disparou, e a página ficava com body position:fixed, ou seja, travada
       sem rolagem depois de fechar o vídeo. O listener de close continua
       abaixo como rede para o caso de o navegador fechar o diálogo por conta
       própria; por isso esta função é idempotente e rodar duas vezes não faz
       nada na segunda. */
    var limpo = true;
    function limpar() {
      if (limpo) { return; }
      limpo = true;
      slot.textContent = "";
      window.clearTimeout(igTimer);
      window.removeEventListener("message", ouvirIG);
      closing = false; atual = null; rolo = [];
      destravarRolagem();
      if (opener) { opener.focus({ preventScroll: true }); opener = null; }
    }
    proj.addEventListener("close", limpar);
    proj.addEventListener("cancel", function (e) { e.preventDefault(); pedirFechar(); });
    window.addEventListener("popstate", function () { if (proj.open) { pedirFechar(true); } });

    btnPrev.addEventListener("click", function () { andar(-1); });
    btnNext.addEventListener("click", function () { andar(1); });
    proj.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); andar(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); andar(-1); }
    });

    /* clique no preto fecha; a guarda de pointerdown evita que arrastar de
       dentro para fora feche a sala sem querer */
    function noVazio(t) {
      return t === proj || t.classList.contains("proj-stage") || t.classList.contains("proj-room");
    }
    proj.addEventListener("pointerdown", function (e) { downInRoom = noVazio(e.target); });
    proj.addEventListener("click", function (e) {
      if (e.target.closest("[data-proj-close]")) { pedirFechar(); return; }
      if (downInRoom && noVazio(e.target)) { pedirFechar(); }
    });

    /* position:fixed com top negativo é a única técnica que segura o Safari do
       iPhone; overflow:hidden sozinho não segura. A compensação de barra evita
       a página pular de lado ao abrir. */
    function travarRolagem() {
      scrollY = window.pageYOffset || 0;
      var barra = window.innerWidth - document.documentElement.clientWidth;
      var b = document.body.style;
      b.position = "fixed"; b.top = (-scrollY) + "px";
      b.left = "0"; b.right = "0"; b.width = "100%";
      if (barra > 0) { b.paddingRight = barra + "px"; }
    }
    function destravarRolagem() {
      var b = document.body.style, h = document.documentElement.style, antes = h.scrollBehavior;
      b.position = b.top = b.left = b.right = b.width = b.paddingRight = "";
      h.scrollBehavior = "auto";         /* html{scroll-behavior:smooth} animaria a volta */
      window.scrollTo(0, scrollY);
      h.scrollBehavior = antes;
    }

    /* com o JS de pé o link deixa de "abrir fora": tira o target para o leitor
       de tela não prometer nova aba, e entra aria-haspopup="dialog". O href
       FICA, então ctrl+clique e "abrir em nova aba" continuam funcionando. */
    document.querySelectorAll(".sheet a[href], .peca a[href]").forEach(function (a) {
      if (!receita(a)) { return; }
      a.removeAttribute("target");
      a.setAttribute("aria-haspopup", "dialog");
      a.addEventListener("pointerenter", function () { var r = receita(a); if (r) { aquecer(r); } });
      a.addEventListener("focus", function () { var r = receita(a); if (r) { aquecer(r); } });
    });
    document.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest(".sheet a[href], .peca a[href]") : null;
      if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
      if (abrir(a)) { e.preventDefault(); }
    });
    /* rede de segurança: se o foco escapar da sala, volta para o × */
    document.addEventListener("focusin", function (e) {
      if (proj.open && !proj.contains(e.target)) { btnX.focus({ preventScroll: true }); }
    });
  })();

  /* TEASERS — loop mudo no lugar do pôster parado.

     Decisão do dono (dez/2026): o vídeo completo continua no YouTube e na
     sala de projeção; o que mora no próprio site são loops curtos, mudos, de
     10 a 20 s, em assets/teasers/. Basta pôr data-teaser="caminho.mp4" no
     <a> do pôster. Sem o atributo, nada muda.

     Quem pediu menos movimento ou economia de dados (Save-Data) fica com o
     pôster e nenhum byte de vídeo é baixado. preload="none" garante que o
     arquivo só desce quando o loop vai mesmo tocar.

     Mouse: toca no hover e no foco do teclado, para ao sair.
     Toque (sem hover): toca quando o pôster está quase inteiro na tela e
     para ao sair dela, um de cada vez, para não queimar o plano de dados.

     Se o arquivo faltar ou falhar, o <video> sai e o pôster volta sozinho. */
  (function () {
    var alvos = document.querySelectorAll(".sheet a[data-teaser]");
    if (!alvos.length) { return; }
    var conn = navigator.connection || {};
    var semMov = MOV_NUNCA;
    if (semMov.matches || conn.saveData) { return; }
    var comHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var vistos = [];

    function tocar(v) {
      if (!v.isConnected || semMov.matches) { return; }
      var p = v.play();
      if (p && p.catch) { p.catch(function () {}); }
    }
    function parar(v) { if (v.isConnected) { v.pause(); } }

    alvos.forEach(function (a) {
      var img = a.querySelector("img");
      var v = document.createElement("video");
      v.muted = true; v.defaultMuted = true; v.loop = true;
      v.playsInline = true; v.setAttribute("playsinline", "");
      v.preload = "none";
      v.setAttribute("aria-hidden", "true");
      v.tabIndex = -1;
      v.disablePictureInPicture = true;
      v.className = "teaser";
      if (img) { v.poster = img.currentSrc || img.src; }
      v.src = a.getAttribute("data-teaser");
      v.addEventListener("playing", function () { a.classList.add("tocando"); });
      v.addEventListener("pause", function () { a.classList.remove("tocando"); });
      v.addEventListener("error", function () {
        a.classList.remove("tocando", "tem-teaser", "tem-teaser--poster");
        v.remove();
      });
      /* reel 9:16: o vídeo entra DENTRO da .reel-capa, ao lado do frame,
         para herdar o recorte e ficar sob o número e o triângulo de play
         (css: .reel-capa > video). Pôster comum: direto no <a>. */
      var casa = a.querySelector(".reel-capa");
      a.classList.add("tem-teaser");
      if (!casa) { a.classList.add("tem-teaser--poster"); }
      if (casa && img && img.parentNode === casa) { casa.insertBefore(v, img.nextSibling); }
      else { (casa || a).appendChild(v); }

      if (comHover) {
        a.addEventListener("pointerenter", function () { tocar(v); });
        a.addEventListener("pointerleave", function () { parar(v); });
        a.addEventListener("focus", function () { tocar(v); });
        a.addEventListener("blur", function () { parar(v); });
      } else {
        vistos.push(v);
      }
      /* abriu a sala de projeção: o loop não concorre com o vídeo inteiro */
      a.addEventListener("click", function () { parar(v); });
    });

    /* no toque, toca o PRIMEIRO pôster (na ordem da página) que está quase
       inteiro na tela; se ele falhar, passa para o seguinte */
    var naTela = [], atual = null;
    function escolher() {
      var v = null;
      for (var i = 0; i < vistos.length; i++) {
        if (vistos[i].isConnected && naTela.indexOf(vistos[i]) > -1) { v = vistos[i]; break; }
      }
      if (atual && atual !== v) { parar(atual); }
      atual = v;
      if (v) { tocar(v); }
    }
    if (vistos.length && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var v = e.target.querySelector("video.teaser");
          if (!v) { return; }
          var i = naTela.indexOf(v);
          if (e.isIntersecting && e.intersectionRatio >= 0.75) { if (i < 0) { naTela.push(v); } }
          else if (i > -1) { naTela.splice(i, 1); }
        });
        escolher();
      }, { threshold: [0, 0.75] });
      vistos.forEach(function (v) {
        io.observe(v.parentNode);
        v.addEventListener("error", function () { setTimeout(escolher, 0); });
      });
    }

    /* aba em segundo plano não gasta bateria com loop */
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        document.querySelectorAll("video.teaser").forEach(function (v) { v.pause(); });
      }
    });
    /* a preferência pode mudar com a página aberta */
    semMov.addEventListener && semMov.addEventListener("change", function () {
      if (semMov.matches) {
        document.querySelectorAll("video.teaser").forEach(function (v) { v.pause(); });
      }
    });
  })();

  /* ---------- ESPELHO WEB ↔ CELULAR ----------
     Vitrine, prévia, tira e barra de cenas (ver o bloco de mesmo nome no
     fim do site.css). A matéria-prima é o material que já está dentro de
     cada painel de Trabalho: nenhum pôster é listado duas vezes. */
  (function () {
    var lista = document.querySelector("#trabalho .work, #work .work");
    if (!lista) { return; }
    var semMov = MOV_NUNCA;
    var mouse = window.matchMedia("(hover: hover) and (pointer: fine)");

    /* material de cada linha: pôsteres, frames de reel e fotos de set.
       Logos (marcas/, reel-casa) ficam de fora: a logo já está na linha.
       As telas do 10 Segundos (.app) também: são camadas soltas de uma cena. */
    var linhas = [];
    Array.prototype.forEach.call(lista.querySelectorAll(":scope > .row"), function (row) {
      var painel = row.querySelector(".panel");
      if (!painel) { return; }
      var vistos = {};
      var imgs = [];
      Array.prototype.forEach.call(painel.querySelectorAll(".peca-visual img, .sheet img"), function (im) {
        var src = im.getAttribute("src") || "";
        if (!src || vistos[src] || /\/marcas\//.test(src) || im.closest(".reel-casa") || im.closest(".app")) { return; }
        vistos[src] = true;
        imgs.push({ src: src, alt: im.getAttribute("alt") || "", deitado: im.hasAttribute("data-deitado") });
      });
      var idx = row.querySelector(".row-idx");
      linhas.push({ row: row, id: painel.id, idx: idx ? idx.textContent.trim() : "", imgs: imgs });
    });

    /* 1. EXIBIDO EM (faixa de telas): a vitrine de pôsteres e a lista de
       exibidores viraram uma coisa só, a pedido do dono. Cada tela leva
       embaixo o nome de onde foi exibida: data-tela no <img> ou, para o
       painel inteiro, no .panel. Exibidor da lista "Exibido em" que não
       tem imagem nenhuma (hoje, Discovery+) entra como tela tipográfica,
       então os onze nomes continuam todos na faixa. A lista em HTML fica
       como reserva sem JS e como fonte desses nomes; montada a faixa, ela
       sai da tela e do leitor (a faixa nova já é uma lista de links). */
    var marcas = document.querySelector(".marcas");
    var velha = marcas && marcas.querySelector(".marcas-trilho");
    if (marcas && velha) {
      var telaDe = function (im) {
        var t = im.getAttribute("data-tela");
        if (t) { return t; }
        var p = im.closest("[data-tela]");
        return p ? p.getAttribute("data-tela") : "";
      };
      linhas.forEach(function (l) {
        var ims = l.row.querySelectorAll(".panel .peca-visual img, .panel .sheet img");
        var porSrc = {}, cartaz = {};
        Array.prototype.forEach.call(ims, function (im) {
          porSrc[im.getAttribute("src")] = telaDe(im);
          if (im.closest(".sheet") && !im.closest(".reel")) { cartaz[im.getAttribute("src")] = true; }
        });
        l.imgs.forEach(function (s) { s.tela = porSrc[s.src] || ""; s.cartaz = !!cartaz[s.src]; });
      });
      /* telas extras (<template class="telas-extra">): promos e episódios
         que não têm imagem em painel. Entram só na faixa, ligadas à linha
         do data-alvo; a prévia e a tira seguem com o material do painel. */
      var extra = marcas.querySelector("template.telas-extra");
      if (extra && extra.content) {
        Array.prototype.forEach.call(extra.content.querySelectorAll("img[data-alvo]"), function (im) {
          var alvo = im.getAttribute("data-alvo");
          linhas.forEach(function (l) {
            if (l.id === alvo) {
              (l.extras = l.extras || []).push({ src: im.getAttribute("src"), alt: im.getAttribute("alt") || "", tela: im.getAttribute("data-tela") || "", deitado: im.hasAttribute("data-deitado") });
            }
          });
        });
      }
      /* espalhamento por fração: cada linha se distribui por igual ao longo
         da faixa, mesmo a que tem treze telas e a que tem uma */
      /* no máximo DUAS telas por exibidor em cada linha (pedido do dono,
         dez/2026): oito promos do Canal Brasil seguidas liam como repetição.
         Pôster de produção (contact sheet, fora reels) é obra distinta e fica sempre;
         promos, episódios, reels e módulos entram só até completar duas. */
      var TETO = 2;
      var seq = [];
      linhas.forEach(function (l) {
        var conta = {};
        var todas = l.imgs.concat(l.extras || []).filter(function (im) {
          conta[im.tela] = (conta[im.tela] || 0) + 1;
          return im.cartaz || conta[im.tela] <= TETO;
        });
        todas.forEach(function (im, i) {
          seq.push({ l: l, im: im, tela: im.tela, pos: (i + 0.5) / todas.length });
        });
      });
      seq.sort(function (a, b) { return a.pos - b.pos; });
      /* exibidores da lista sem imagem: telas tipográficas, distribuídas
         pela faixa em vez de amontoadas no fim */
      var temImagem = {};
      seq.forEach(function (s) { temImagem[s.tela] = true; });
      var orfas = [];
      Array.prototype.forEach.call(velha.querySelectorAll("ul:first-child a[data-alvo]"), function (a) {
        var nome = a.textContent.trim();
        if (!temImagem[nome]) { orfas.push({ alvo: a.getAttribute("data-alvo"), tela: nome, l: { idx: "" } }); }
      });
      orfas.forEach(function (o, i) {
        var pos = Math.round((i + 1) * seq.length / (orfas.length + 1));
        var alvoRow = document.getElementById(o.alvo);
        linhas.forEach(function (l) { if (l.id === o.alvo) { o.l = l; } });
        if (alvoRow) { seq.splice(pos, 0, o); }
      });

      var rotulo = velha.getAttribute("aria-label") || "";
      var faixa = marcas.querySelector(".marcas-faixa");
      var trilho = document.createElement("div");
      trilho.className = "telas-trilho";
      var secao = "#" + ((lista.closest("section") || {}).id || "");
      for (var c = 0; c < 2; c++) {
        var ul = document.createElement("ul");
        if (c === 0) { ul.setAttribute("aria-label", rotulo); } else { ul.setAttribute("aria-hidden", "true"); }
        seq.forEach(function (s) {
          var li = document.createElement("li");
          var a = document.createElement("a");
          a.className = "tela";
          a.href = secao;
          a.setAttribute("data-alvo", s.alvo || s.l.id);
          if (c === 1) { a.tabIndex = -1; }
          var caixa = document.createElement("span");
          caixa.className = "tela-caixa";
          if (s.im) {
            var im = document.createElement("img");
            im.src = s.im.src; im.alt = s.im.alt; im.decoding = "async";
            /* o formato vem do HTML (data-deitado), nunca do load: a faixa
               anda em % da própria largura, e tela que alarga com ela em
               movimento faz o Safari do iPhone piscar entre a posição velha
               e a nova (vídeo do dono, 28/12/2026) */
            if (s.im.deitado) { a.classList.add("deitado"); }
            caixa.appendChild(im);
          } else {
            a.classList.add("tela--nome");
            var grande = document.createElement("span");
            grande.className = "tela-grande"; grande.setAttribute("aria-hidden", "true");
            grande.textContent = s.tela;
            caixa.appendChild(grande);
          }
          if (s.l.idx) {
            var n = document.createElement("span");
            n.className = "tela-idx"; n.setAttribute("aria-hidden", "true"); n.textContent = s.l.idx;
            caixa.appendChild(n);
          }
          var nome = document.createElement("span");
          nome.className = "tela-nome"; nome.textContent = s.tela;
          a.appendChild(caixa); a.appendChild(nome);
          li.appendChild(a); ul.appendChild(li);
        });
        trilho.appendChild(ul);
      }
      /* velocidade constante em px/s, qualquer que seja o número de telas */
      trilho.style.setProperty("--telas-dur", Math.max(40, seq.length * 4.2) + "s");
      velha.hidden = true;
      faixa.appendChild(trilho);
      marcas.classList.add("marcas--telas");
      /* largura que muda mesmo assim (girar o iPad, redimensionar): recomeça
         a animação com a medida nova, do ponto em que estava. */
      if ("ResizeObserver" in window && trilho.getAnimations) {
        var larguraFaixa = trilho.offsetWidth;
        new ResizeObserver(function () {
          var nova = trilho.offsetWidth;
          if (!nova || nova === larguraFaixa) { return; }
          larguraFaixa = nova;
          var anda = trilho.getAnimations()[0];
          var ponto = anda ? anda.currentTime : 0;
          trilho.style.animationName = "none";
          void trilho.offsetWidth;
          trilho.style.animationName = "";
          anda = trilho.getAnimations()[0];
          if (anda) { anda.currentTime = ponto; }
        }).observe(trilho);
      }
      /* fora da tela a faixa não anima: economia de bateria no celular */
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (es) {
          trilho.style.animationPlayState = es[0].isIntersecting ? "" : "paused";
        }).observe(faixa);
      }
    }

    /* 2b. TIRA (celular): miniaturas sob a linha fechada; a linha que cruza
       o meio da tela ganha .foco e a tira acende. */
    var comTira = [];
    linhas.forEach(function (l) {
      if (!l.imgs.length) { return; }
      var tira = document.createElement("span");
      tira.className = "row-tira"; tira.setAttribute("aria-hidden", "true");
      l.imgs.slice(0, 5).forEach(function (s) {
        var im = document.createElement("img");
        im.src = s.src; im.alt = ""; im.loading = "lazy"; im.decoding = "async";
        tira.appendChild(im);
      });
      if (l.imgs.length > 5) {
        var mais = document.createElement("span");
        mais.className = "row-tira-mais"; mais.textContent = "+" + (l.imgs.length - 5);
        tira.appendChild(mais);
      }
      l.row.insertBefore(tira, l.row.querySelector(".panel"));
      comTira.push(l.row);
    });
    if (comTira.length && "IntersectionObserver" in window) {
      var focar = new IntersectionObserver(function (es) {
        es.forEach(function (e) { e.target.classList.toggle("foco", e.isIntersecting); });
      }, { rootMargin: "-42% 0px -42% 0px" });
      comTira.forEach(function (r) { focar.observe(r); });
    }

    /* 2a. PRÉVIA (computador): o material da linha segue o cursor e troca
       de quadro sozinho, como folhear um contact sheet. Some com a linha
       aberta, porque aí o painel já mostra tudo. */
    if (mouse.matches) {
      var previa = document.createElement("div");
      previa.className = "previa"; previa.setAttribute("aria-hidden", "true");
      var moldura = document.createElement("div");
      moldura.className = "previa-moldura";
      var conta = document.createElement("span");
      conta.className = "previa-conta";
      previa.appendChild(moldura); previa.appendChild(conta);
      document.body.appendChild(previa);

      var atual = null, quadro = 0, relogio = 0;
      var mx = -999, my = -999, px = -999, py = -999, laco = 0;
      var porLinha = {};
      linhas.forEach(function (l) { porLinha[l.id] = l; });

      var trocar = function () {
        var ims = moldura.children;
        if (!ims.length) { return; }
        ims[quadro % ims.length].classList.remove("ativa");
        quadro = (quadro + 1) % ims.length;
        ims[quadro].classList.add("ativa");
        conta.textContent = (quadro < 9 ? "0" : "") + (quadro + 1) + " / " + (ims.length < 10 ? "0" : "") + ims.length;
      };
      var mostrar = function (l) {
        if (atual === l) { return; }
        atual = l;
        window.clearInterval(relogio);
        moldura.textContent = "";
        if (!l) { previa.classList.remove("viva"); return; }
        l.imgs.forEach(function (s, i) {
          var im = document.createElement("img");
          im.src = s.src; im.alt = ""; im.decoding = "async";
          if (i === 0) { im.className = "ativa"; }
          moldura.appendChild(im);
        });
        quadro = 0;
        conta.textContent = l.imgs.length > 1 ? "01 / " + (l.imgs.length < 10 ? "0" : "") + l.imgs.length : "";
        moldura.style.setProperty("--giro", (Math.random() * 6 - 3).toFixed(1) + "deg");
        previa.classList.add("viva");
        if (l.imgs.length > 1 && !semMov.matches) { relogio = window.setInterval(trocar, 720); }
      };
      var linhaSob = function (x, y) {
        var el = document.elementFromPoint(x, y);
        var row = el && el.closest ? el.closest(".row") : null;
        if (!row || row.classList.contains("open") || el.closest(".panel")) { return null; }
        var p = row.querySelector(".panel");
        var l = p && porLinha[p.id];
        return l && l.imgs.length ? l : null;
      };
      var vaoDe = function (row) {
        if (!row) { return null; }
        var n = row.querySelector(".row-name"), m = row.querySelector(".row-meta");
        if (!n || !m) { return null; }
        var rg = document.createRange(); rg.selectNodeContents(n);
        var rn = rg.getBoundingClientRect();
        rg.selectNodeContents(m);
        var rm = rg.getBoundingClientRect();
        var rr = row.getBoundingClientRect();
        return { e: rn.right, d: rm.left, y: rr.top + rr.height / 2 };
      };
      var mover = function () {
        laco = 0;
        /* o pôster mora no vão entre o NOME e a FUNÇÃO da linha sob o
           mouse: segue o cursor só na horizontal e nunca cobre o texto que
           se está lendo. Vão estreito (nome longo em tela pequena) encolhe o
           pôster; abaixo de 110px ele nem aparece. */
        var vao = atual && vaoDe(atual.row);
        if (!vao) { previa.classList.remove("viva"); return; }
        var w = Math.min(240, vao.d - vao.e - 48);
        if (w < 110) { previa.classList.remove("viva"); return; }
        previa.style.width = w + "px";
        previa.classList.add("viva");
        var h = w * 1.5;
        var tx = Math.min(Math.max(mx - w / 2, vao.e + 24), vao.d - 24 - w);
        var ty = Math.min(Math.max(vao.y - h / 2, 70), window.innerHeight - h - 12);
        if (semMov.matches || px < -900) { px = tx; py = ty; }
        else { px += (tx - px) * 0.2; py += (ty - py) * 0.2; }
        previa.style.transform = "translate3d(" + px.toFixed(1) + "px," + py.toFixed(1) + "px,0)";
        if (Math.abs(tx - px) > 0.5 || Math.abs(ty - py) > 0.5) { laco = requestAnimationFrame(mover); }
      };
      var pedir = function () { if (!laco) { laco = requestAnimationFrame(mover); } };
      document.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") { return; }
        mx = e.clientX; my = e.clientY;
        var l = linhaSob(mx, my);
        if (!l) { px = py = -999; }
        mostrar(l);
        if (l) { pedir(); }
      }, { passive: true });
      /* a página rola sob o cursor parado: recalcula quem está embaixo */
      window.addEventListener("scroll", function () {
        if (mx > -900) { mostrar(linhaSob(mx, my)); }
      }, { passive: true });
      document.addEventListener("pointerleave", function () { mostrar(null); });
      lista.addEventListener("click", function () { window.setTimeout(function () { mostrar(linhaSob(mx, my)); }, 0); });
    }

    /* 3. BARRA DE CENAS (celular): aparece quando a abertura sai de cena */
    var abertura = document.querySelector(".hero");
    if (abertura && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        document.documentElement.classList.toggle("cenas-vivas", !es[0].isIntersecting);
      }).observe(abertura);
    }

    /* 4. FITA (celular): tira o esmaecido da direita quando chega ao fim */
    Array.prototype.forEach.call(document.querySelectorAll(".peca .sheet"), function (s) {
      var ver = function () {
        if (!s.clientWidth) { return; }
        s.classList.toggle("no-fim", s.scrollLeft + s.clientWidth >= s.scrollWidth - 4);
      };
      lista.addEventListener("click", function () { window.setTimeout(ver, 60); });
      s.addEventListener("scroll", ver, { passive: true });
      window.addEventListener("resize", ver, { passive: true });
      ver();
    });
  })();

  /* ---------- CAMPANHAS: sete dias no ar ----------
     O dia de uma campanha em imagem: o bruto entra solto, os quadros se
     encaixam (edição), uma luz passa e dá o acabamento (finalização), a peça
     vai ao ar e ocupa o dia dela na semana. O dia seguinte começa antes de o
     anterior acabar, e cada um dura menos.
     A cena é função pura do tempo (pinta(t)): só toca com a linha aberta e o
     canvas na tela. As imagens são desenhadas aqui, sem candidato nem marca. */
  (function () {
    var tela = document.querySelector(".no-ar canvas");
    var ctx = tela && tela.getContext && tela.getContext("2d");
    if (!ctx) { return; }
    var linha = tela.closest(".row");
    var rotulos = tela.parentNode.querySelectorAll("li");

    var COLS = 14, LINS = 8, N = COLS * LINS, FW = 1120, FH = 640;   /* quadro 14:8, casas quadradas */
    var DIAS = [5.6, 4.4, 3.5, 2.8, 2.3, 1.9, 1.6];
    var EDITA = 0.32, FINALIZA = 0.58, NOAR = 0.76, SOBREPOE = 0.8;
    var inicio = [], fimSemana = 0;
    DIAS.forEach(function (d, i) { inicio.push(fimSemana); fimSemana += d * (i < 6 ? SOBREPOE : 1); });
    var CICLO = fimSemana + 2.4;

    function sorteio(semente) {
      return function () {
        semente = (semente + 0x6D2B79F5) | 0;
        var x = Math.imul(semente ^ (semente >>> 15), 1 | semente);
        x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
        return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
      };
    }
    function limita(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    function trecho(x, a, b) { return limita((x - a) / (b - a)); }
    function assenta(x) { return 1 - Math.pow(1 - x, 4); }
    function vaivem(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

    /* ---- as sete imagens ---- */
    function multidao(g, r, base, tam, cor, bandeiras) {
      g.fillStyle = cor; g.strokeStyle = cor;
      for (var x = -tam; x < FW + tam; x += tam * 1.25) {
        var y = base + (r() - 0.5) * tam * 0.9, k = tam * (0.85 + r() * 0.3);
        g.beginPath(); g.arc(x, y, k * 0.42, 0, 7); g.fill();
        g.beginPath(); g.ellipse(x, y + k * 1.5, k * 0.72, k * 1.1, 0, 0, 7); g.fill();
        if (r() < 0.3) {
          g.lineWidth = k * 0.24; g.lineCap = "round";
          var mx = x + k * (0.65 + r() * 0.3), my = y - k * 0.55;
          g.beginPath(); g.moveTo(x + k * 0.45, y + k * 0.9); g.lineTo(mx, my); g.stroke();
          g.beginPath(); g.arc(mx, my - k * 0.1, k * 0.21, 0, 7); g.fill();
        }
        if (bandeiras && r() < 0.2) {
          var h = y - tam * (2.6 + r() * 1.8), l = tam * 2.1;
          g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, h); g.stroke();
          g.save(); g.fillStyle = r() < 0.6 ? "#a48bff" : "#f4f2f8";
          g.beginPath(); g.moveTo(x, h);
          g.bezierCurveTo(x + l * 0.35, h - 18, x + l * 0.65, h + 18, x + l, h);
          g.lineTo(x + l, h + tam * 1.15);
          g.bezierCurveTo(x + l * 0.65, h + tam * 1.15 + 18, x + l * 0.35, h + tam * 1.15 - 18, x, h + tam * 1.15);
          g.fill(); g.restore();
        }
      }
      g.fillRect(0, base + tam * 1.7, FW, FH);
    }
    function morros(g, cor) {
      g.fillStyle = cor; g.beginPath(); g.moveTo(0, FH); g.lineTo(0, 400);
      g.bezierCurveTo(110, 390, 170, 300, 290, 330); g.bezierCurveTo(350, 345, 390, 400, 470, 405);
      g.bezierCurveTo(540, 405, 560, 330, 620, 325); g.bezierCurveTo(665, 322, 690, 372, 730, 370);
      g.bezierCurveTo(765, 340, 775, 165, 850, 160); g.bezierCurveTo(935, 160, 950, 370, 1010, 400);
      g.lineTo(FW, 415); g.lineTo(FW, FH); g.fill();
    }
    function predios(g, r, base, cor, luz) {
      for (var x = -10; x < FW;) {
        var l = 60 + r() * 80, h = 130 + r() * 260;
        g.fillStyle = cor; g.fillRect(x, base - h, l + 1, h + 300);
        /* a quina separa um prédio do outro; fresta entre eles deixava o sol vazar */
        g.fillStyle = "rgba(164,139,255,.4)"; g.fillRect(x, base - h, 3, h + 300);
        g.fillStyle = luz;
        for (var yy = base - h + 20; yy < base - 20; yy += 28) {
          for (var xx = x + 12; xx < x + l - 16; xx += 22) { if (r() < 0.42) { g.fillRect(xx, yy, 10, 14); } }
        }
        x += l;
      }
    }
    function sol(g, x, y, raio, cor) { g.fillStyle = cor; g.beginPath(); g.arc(x, y, raio, 0, 7); g.fill(); }
    var CENAS = [
      function (g, r) { sol(g, 610, 250, 130, "#f4f2f8"); morros(g, "#3b2d72"); multidao(g, r, 500, 44, "#07050d", true); },
      function (g, r) { predios(g, r, 470, "#1c1535", "#e9e2ff"); multidao(g, r, 540, 34, "#07050d", false); },
      function (g) {                                     /* microfone */
        sol(g, 560, 300, 250, "#d9cfff");
        g.fillStyle = "#07050d"; g.strokeStyle = "#07050d"; g.lineCap = "round";
        g.save(); g.translate(560, 270); g.rotate(-0.32);
        g.beginPath(); g.ellipse(0, -70, 82, 104, 0, 0, 7); g.fill();
        g.fillRect(-88, 6, 176, 26);
        g.beginPath(); g.moveTo(-58, 40); g.lineTo(58, 40); g.lineTo(30, 420); g.lineTo(-30, 420); g.fill();
        g.strokeStyle = "#8f79e6"; g.lineWidth = 5;
        for (var i = -2; i < 3; i++) { g.beginPath(); g.moveTo(-70 + Math.abs(i) * 10, -70 + i * 32); g.lineTo(70 - Math.abs(i) * 10, -70 + i * 32); g.stroke(); }
        g.restore();
      },
      function (g, r) {                                  /* ponte */
        sol(g, 860, 330, 95, "#f4f2f8");
        g.fillStyle = "#2a1f55"; g.fillRect(0, 430, FW, 300);
        g.strokeStyle = "#8f79e6"; g.lineWidth = 4;
        for (var i = 0; i < 26; i++) { var x = r() * FW, y = 455 + r() * 170; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + r() * 90, y); g.stroke(); }
        g.strokeStyle = "#07050d"; g.lineWidth = 24;
        g.beginPath(); g.moveTo(-20, 390); g.bezierCurveTo(300, 380, 420, 270, 600, 270); g.bezierCurveTo(780, 270, 900, 380, 1140, 390); g.stroke();
        g.fillStyle = "#07050d";
        [[90, 385], [230, 365], [370, 320], [520, 280], [680, 280], [830, 320], [970, 365], [1080, 385]].forEach(function (p) { g.fillRect(p[0] - 9, p[1], 18, 470 - p[1]); });
      },
      function (g, r) { sol(g, 250, 200, 80, "#f4f2f8"); predios(g, r, 420, "#2a1f55", "#a48bff"); multidao(g, r, 490, 54, "#07050d", true); },
      function (g) {                                     /* mão levantada, de perto */
        sol(g, 720, 260, 180, "#f4f2f8");
        g.strokeStyle = "#07050d"; g.lineCap = "round"; g.lineJoin = "round";
        g.lineWidth = 120; g.beginPath(); g.moveTo(430, 700); g.lineTo(500, 380); g.stroke();
        g.lineWidth = 130; g.beginPath(); g.moveTo(470, 330); g.lineTo(560, 340); g.stroke();
        g.lineWidth = 44;
        [[430, 290, 385, 150], [485, 270, 470, 95], [540, 270, 555, 90], [595, 290, 635, 135], [600, 360, 710, 290]].forEach(function (d) { g.beginPath(); g.moveTo(d[0], d[1]); g.lineTo(d[2], d[3]); g.stroke(); });
      },
      function (g, r) { sol(g, 850, 190, 210, "#d9cfff"); morros(g, "#2a1f55"); multidao(g, r, 470, 38, "#1c1535", true); multidao(g, r, 550, 60, "#07050d", false); }
    ];
    function folha() { var c = document.createElement("canvas"); c.width = FW; c.height = FH; return c; }
    var dias = null;
    function prepara() {
      dias = CENAS.map(function (cena, i) {
        var r = sorteio(91 + i * 17), pronta = folha(), g = pronta.getContext("2d");
        var ceu = g.createLinearGradient(0, 0, 0, FH);
        ceu.addColorStop(0, i % 2 ? "#120c28" : "#3a2a80"); ceu.addColorStop(1, i % 2 ? "#6d55c9" : "#a48bff");
        g.fillStyle = ceu; g.fillRect(0, 0, FW, FH);
        cena(g, r);
        /* o bruto é a mesma imagem lavada: cinza e sem contraste, como log */
        var crua = folha(), b = crua.getContext("2d");
        b.drawImage(pronta, 0, 0);
        b.globalCompositeOperation = "saturation"; b.fillStyle = "#808080"; b.fillRect(0, 0, FW, FH);
        b.globalCompositeOperation = "source-over"; b.fillStyle = "rgba(122,117,134,.5)"; b.fillRect(0, 0, FW, FH);
        var casas = [];
        for (var n = 0; n < N; n++) {
          casas.push({ c: n % COLS, l: Math.floor(n / COLS), x: 0.02 + r() * 0.96, y: 0.03 + r() * 0.76,
            z: 0.7 + r() * 1.1, g: (r() - 0.5) * 0.9, chega: r(), encaixa: r(), lado: r() < 0.72 ? -1 : 1, oy: (r() - 0.5) * 0.6 });
        }
        return { pronta: pronta, crua: crua, casas: casas };
      });
    }

    /* ---- a cena ---- */
    var W = 0, H = 0, dpr = 1;
    function mede() {
      var l = tela.clientWidth; if (!l) { return false; }
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (l !== W || tela.width !== Math.round(l * dpr)) {
        W = l; H = l * 0.7; tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr);
      }
      return true;
    }
    function quadro() { var w = W * 0.8, h = w * FH / FW; return { x: (W - w) / 2, y: W * 0.05, w: w, h: h }; }
    function vaga(i) { var v = W * 0.012, w = (W - v * 6) / 7, h = w * FH / FW; return { x: i * (w + v), y: H - h - 1, w: w, h: h }; }

    function dia(i, p) {
      var d = dias[i], q = quadro(), casa = q.w / COLS, sx = FW / COLS;
      if (p < FINALIZA) {
        for (var n = 0; n < N; n++) {
          var k = d.casas[n];
          var a = assenta(trecho(p, k.chega * 0.17, k.chega * 0.17 + 0.17));
          if (a <= 0) { continue; }
          var e = vaivem(trecho(p, EDITA + k.encaixa * 0.12, EDITA + k.encaixa * 0.12 + 0.12));
          var sxx = k.x * W, syy = k.y * H + Math.sin((p * 9) + n) * W * 0.004;   /* solto, respira */
          var deX = k.lado < 0 ? -casa * 2 : W + casa * 2;
          var x = deX + (sxx - deX) * a, y = syy + k.oy * H * (1 - a);
          var X = q.x + (k.c + 0.5) * casa, Y = q.y + (k.l + 0.5) * casa;
          x += (X - x) * e; y += (Y - y) * e;
          var t = casa * (k.z + (1 - k.z) * e) * (e < 1 ? 0.96 : 0.985);
          ctx.save(); ctx.translate(x, y); ctx.rotate(k.g * (1 - e) + (1 - a) * k.lado * 0.8);
          ctx.drawImage(d.crua, k.c * sx, k.l * sx, sx, sx, -t / 2, -t / 2, t, t);
          ctx.restore();
        }
        return;
      }
      var f = vaivem(trecho(p, FINALIZA, NOAR - 0.03));
      var ar = trecho(p, NOAR, NOAR + 0.13), vai = vaivem(trecho(p, NOAR + 0.1, 1)), v = vaga(i);
      if (ar > 0 && vai < 1) {                            /* sinal saindo, sem riscar a semana */
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, v.y - W * 0.012); ctx.clip();
        for (var s = 0; s < 4; s++) {
          var o = trecho(p, NOAR + s * 0.03, NOAR + s * 0.03 + 0.15); if (o <= 0 || o >= 1) { continue; }
          var g = assenta(o) * W * 0.17;
          ctx.globalAlpha = (1 - o); ctx.strokeStyle = "#a48bff"; ctx.lineWidth = Math.max(1.5, W * 0.005 * (1 - o));
          ctx.strokeRect(q.x - g, q.y - g, q.w + g * 2, q.h + g * 2);
        }
        ctx.restore();
      }
      var pulo = 1 + Math.sin(ar * Math.PI) * 0.035;
      var w = (q.w + (v.w - q.w) * vai) * pulo, h = w * FH / FW;
      var cx = q.x + q.w / 2 + (v.x + v.w / 2 - q.x - q.w / 2) * vai, cy = q.y + q.h / 2 + (v.y + v.h / 2 - q.y - q.h / 2) * vai;
      var x0 = cx - w / 2, y0 = cy - h / 2;
      if (f < 1) { ctx.drawImage(d.crua, x0, y0, w, h); }
      if (f > 0) { ctx.drawImage(d.pronta, 0, 0, FW * f, FH, x0, y0, w * f, h); }
      if (f > 0 && f < 1) { ctx.fillStyle = "#fff"; ctx.fillRect(x0 + w * f - 1.5, y0 - W * 0.012, 3, h + W * 0.024); }
    }
    function pinta(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var i, v, fim = trecho(t, fimSemana + 1.7, CICLO), etapa = -1;
      for (i = 0; i < 7; i++) {
        v = vaga(i); ctx.fillStyle = "#15111f"; ctx.fillRect(v.x, v.y, v.w, v.h);
      }
      for (i = 6; i >= 0; i--) {                          /* o dia seguinte entra por trás do atual */
        var p = (t - inicio[i]) / DIAS[i];
        if (p <= 0) { continue; }
        if (p < 1) { dia(i, p); etapa = p < EDITA ? 0 : p < FINALIZA ? 1 : p < NOAR ? 2 : 3; continue; }
        v = vaga(i); ctx.globalAlpha = 1 - fim; ctx.drawImage(dias[i].pronta, v.x, v.y, v.w, v.h); ctx.globalAlpha = 1;
      }
      if (t > fimSemana) {                                /* semana cheia: a última peça volta a ocupar a tela */
        etapa = 3;
        var c = vaivem(trecho(t, fimSemana, fimSemana + 0.5)), q = quadro(), larg = q.w * (0.94 + 0.06 * c);
        ctx.globalAlpha = c * (1 - fim);
        ctx.drawImage(dias[6].pronta, q.x + (q.w - larg) / 2, q.y + (q.h - larg * FH / FW) / 2, larg, larg * FH / FW);
        ctx.globalAlpha = 1;
      }
      for (i = 0; i < rotulos.length; i++) { rotulos[i].classList.toggle("agora", i === etapa); }
    }

    var naTela = false, raf = 0, antes = 0, COMECO = 0.35, tempo = COMECO;
    function passo(agora) {
      raf = 0;
      if (!naTela || !linha.classList.contains("open")) { return; }
      tempo += Math.min(0.05, (agora - antes) / 1000); antes = agora;
      if (tempo >= CICLO) { tempo -= CICLO; }
      if (mede()) { pinta(tempo); }
      raf = requestAnimationFrame(passo);
    }
    function toca() {
      if (raf || !naTela || !linha.classList.contains("open")) { return; }
      if (!dias) { prepara(); }
      antes = performance.now(); raf = requestAnimationFrame(passo);
    }
    if (!("IntersectionObserver" in window)) { naTela = true; }
    else { new IntersectionObserver(function (es) { naTela = es[es.length - 1].isIntersecting; toca(); }).observe(tela); }
    new MutationObserver(function () {
      if (!linha.classList.contains("open")) { tempo = COMECO; } else { toca(); }
    }).observe(linha, { attributes: true, attributeFilter: ["class"] });
  })();

  /* ---------- PORTA DOS FUNDOS: a linha de produção do humor ----------
     Três esquetes andam ao mesmo tempo por três ilhas (edição, motion,
     finalização) e, a cada batida, a que ficou pronta cai na TV do vídeo e
     vai ao ar. Três das quatro são cenas desenhadas aqui, cada uma com a sua
     piada; a quarta é a esquete de verdade: quando ela chega, o canvas sai da
     frente e fica o quadro clicável de sempre.
     Como em CAMPANHAS, pinta(t) é função do tempo e só toca com a linha
     aberta e a cena na tela. O canvas não recebe clique (pointer-events). */
  (function () {
    var cena = document.querySelector(".humor"), tela = cena && cena.querySelector("canvas");
    var ctx = tela && tela.getContext && tela.getContext("2d");
    if (!ctx) { return; }
    var linha = cena.closest(".row"), tv = cena.querySelector(".tv"), video = tv.querySelector("a");
    var ilhas = cena.querySelectorAll(".humor-ilhas i"), luzes = cena.querySelectorAll(".tv-semana i");
    cena.classList.add("viva");

    var LW = 640, LH = 360, FATIAS = 5;
    var REAL = 0, BATIDA = [6.6, 4.4, 4.4, 4.4], ANDA = 0.75, CARTELA = 1.45, PIADA = 2.7;
    var CICLO = BATIDA.reduce(function (a, b) { return a + b; }, 0);
    /* trocas da montagem: cada linha é a ordem das fatias na tela */
    var ORDENS = [[2, 0, 4, 1, 3], [0, 2, 4, 1, 3], [0, 1, 4, 2, 3], [0, 1, 2, 4, 3], [0, 1, 2, 3, 4]];
    var CRU = { a: "#4d4a55", b: "#7f7b88", esc: "#2e2c33", meio: "#56535e", claro: "#b9b6bf", luz: "#9d99a6", viva: "#8a8693" };
    var COR = { a: "#3a2a80", b: "#a48bff", esc: "#07050d", meio: "#2a1f55", claro: "#f4f2f8", luz: "#d9cfff", viva: "#a48bff" };

    function limita(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    function trecho(x, a, b) { return limita((x - a) / (b - a)); }
    function assenta(x) { return 1 - Math.pow(1 - x, 4); }
    function vaivem(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    function pula(x) { return x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.9 * Math.pow(x - 1, 3) + 1.9 * Math.pow(x - 1, 2); }

    /* ---- traço ---- */
    function bola(g, x, y, r, cor) { g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    function oval(g, x, y, a, b, cor) { g.fillStyle = cor; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }
    function risco(g, pts, esp, cor) {
      g.strokeStyle = cor; g.lineWidth = esp; g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath(); pts.forEach(function (p, i) { g[i ? "lineTo" : "moveTo"](p[0], p[1]); }); g.stroke();
    }
    function gente(g, x, y, k, cor) {                     /* cabeça em (x, y) e tronco até o pé do quadro */
      bola(g, x, y, 27 * k, cor);
      g.beginPath(); g.moveTo(x - 50 * k, LH + 20); g.lineTo(x - 50 * k, y + 78 * k);
      g.quadraticCurveTo(x - 48 * k, y + 38 * k, x, y + 36 * k);
      g.quadraticCurveTo(x + 48 * k, y + 38 * k, x + 50 * k, y + 78 * k);
      g.lineTo(x + 50 * k, LH + 20); g.fill();
    }
    function raios(g, x, y, r, n, de, ate, cor) {
      for (var i = 0; i < n; i++) {
        var a = de + (ate - de) * (n > 1 ? i / (n - 1) : 0);
        risco(g, [[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.5]], 6, cor);
      }
    }

    /* ---- as esquetes: (g, paleta, u) com u de 0 a 1 ao longo da piada ---- */
    function jantar(g, c, u) {                            /* o prato principal está vivo */
      var abre = pula(trecho(u, 0.1, 0.24)), susto = pula(trecho(u, 0.34, 0.46));
      var fala = u > 0.34 && (u * 9) % 1 < 0.55 ? 1 : 0, vira = u > 0.62 ? -1 : 1;
      g.fillStyle = c.luz; g.globalAlpha = 0.28;
      g.beginPath(); g.moveTo(385, 0); g.lineTo(415, 0); g.lineTo(610, 360); g.lineTo(190, 360); g.fill(); g.globalAlpha = 1;
      gente(g, 400, 92, 1.05, c.esc);                     /* garçom */
      g.fillStyle = c.claro; g.beginPath(); g.moveTo(400, 138); g.lineTo(380, 127); g.lineTo(380, 149); g.lineTo(420, 127); g.lineTo(420, 149); g.fill();
      [[-1, 205], [1, 595]].forEach(function (l) {        /* casal, que recua no susto */
        g.save(); g.translate(l[1], 330); g.rotate(l[0] * susto * 0.24); g.translate(-l[1], -330);
        gente(g, l[1], 172 - susto * 6, 1.12, c.meio);
        risco(g, [[l[1] - l[0] * 34, 262], [l[1] - l[0] * (74 - susto * 30), 262 - susto * 74]], 20, c.meio);
        g.restore();
      });
      oval(g, 400, 268, 150, 24, c.claro);
      g.fillStyle = c.luz; g.beginPath(); g.moveTo(262, 276); g.quadraticCurveTo(400, 306, 538, 276); g.lineTo(520, 380); g.lineTo(280, 380); g.fill();
      oval(g, 400, 262, 74, 11, c.viva);
      function pato() {
        g.save(); g.translate(400, 258 - susto * 5 * fala); g.scale(vira * 1.1, 1.1);
        g.fillStyle = c.claro; g.beginPath(); g.moveTo(-52, -40); g.quadraticCurveTo(-46, 0, 0, 0);
        g.quadraticCurveTo(44, 0, 38, -34); g.quadraticCurveTo(10, -46, -14, -30); g.quadraticCurveTo(-34, -24, -52, -40); g.fill();
        risco(g, [[22, -28], [24, -58]], 22, c.claro); bola(g, 24, -66, 20, c.claro); bola(g, 30, -71, 3.6, c.esc);
        g.fillStyle = c.viva;
        g.beginPath(); g.moveTo(40, -72); g.lineTo(68, -68 - fala * 8); g.lineTo(42, -62); g.fill();
        g.beginPath(); g.moveTo(41, -64); g.lineTo(62, -60 + fala * 8); g.lineTo(38, -56); g.fill();
        g.restore();
        if (fala) { raios(g, 400 + vira * 62, 186, 34, 3, vira > 0 ? -0.6 : Math.PI - 0.6, vira > 0 ? 0.6 : Math.PI + 0.6, c.claro); }
      }
      if (abre > 0.02 && abre < 0.6) { pato(); }          /* ainda sob a tampa; depois, na frente do braço */
      g.save(); g.translate(400 + abre * 92, 256 - abre * 150); g.rotate(abre * 0.5);   /* a tampa */
      g.fillStyle = c.luz; g.beginPath(); g.arc(0, 0, 66, Math.PI, 0); g.fill();
      risco(g, [[-70, 1], [70, 1]], 8, c.claro); bola(g, 0, -72, 9, c.claro);
      risco(g, [[-38, -22], [-22, -42]], 6, c.claro); g.restore();
      risco(g, [[440, 165], [470 + abre * 18, 170 - abre * 40], [406 + abre * 118, 184 - abre * 142]], 21, c.esc);
      if (abre >= 0.6) { pato(); }
    }
    function portas(g, c, u) {                            /* atrás da porta tem uma porta */
      var bate = u < 0.16 ? Math.abs(Math.sin(u * 60)) : 0;
      var perto = 1 + 1.75 * vaivem(trecho(u, 0.26, 0.8));   /* a câmera entra junto */
      g.save(); g.translate(456, 316); g.scale(perto, perto); g.translate(-416, -316);
      g.fillStyle = c.meio; g.fillRect(-60, 316, LW + 80, 60);
      var x = 420, y = 316, w = 168, h = 268, n;
      for (n = 0; n < 4; n++) {
        var ab = vaivem(trecho(u, 0.18 + n * 0.14, 0.32 + n * 0.14));
        g.fillStyle = n % 2 ? c.meio : c.esc; g.fillRect(x - w / 2 - w * 0.07, y - h - w * 0.07, w * 1.14, h + w * 0.07);
        g.fillStyle = n === 3 ? c.claro : n % 2 ? c.luz : c.viva; g.fillRect(x - w / 2, y - h, w, h);
        var pw = w * 0.62, ph = h * 0.66, larg = w * (1 - ab * 0.84);
        if (ab > 0 && n < 3) {                            /* o vão já mostra a próxima, fechada */
          g.fillStyle = n % 2 ? c.esc : c.meio; g.fillRect(x - pw / 2 - pw * 0.07, y - ph - pw * 0.07, pw * 1.14, ph + pw * 0.07);
          g.fillStyle = c.claro; g.fillRect(x - pw / 2, y - ph, pw, ph);
        }
        if (n === 3 && ab > 0) {                          /* no fim, alguém já esperava */
          var ac = Math.sin(u * 46) * 0.45; x += w * 0.17;
          bola(g, x, y - h * 0.62, h * 0.12, c.esc); g.fillStyle = c.esc; g.fillRect(x - h * 0.11, y - h * 0.48, h * 0.22, h * 0.48);
          risco(g, [[x + h * 0.08, y - h * 0.42], [x + h * 0.2 + ac * 5, y - h * 0.74]], h * 0.075, c.esc);
          x -= w * 0.17;
        }
        g.fillStyle = c.claro; g.beginPath();              /* a folha, presa na dobradiça da esquerda */
        g.moveTo(x - w / 2, y - h); g.lineTo(x - w / 2 + larg, y - h - ab * w * 0.1);
        g.lineTo(x - w / 2 + larg, y + ab * w * 0.1); g.lineTo(x - w / 2, y); g.fill();
        g.fillStyle = c.luz; g.fillRect(x - w / 2 + larg * 0.16, y - h * 0.9, larg * 0.68, h * 0.34); g.fillRect(x - w / 2 + larg * 0.16, y - h * 0.42, larg * 0.68, h * 0.32);
        bola(g, x - w / 2 + larg * 0.9, y - h * 0.48, w * 0.04, c.esc);
        if (ab <= 0) { break; }
        w = pw; h = ph;
      }
      gente(g, 210, 128, 1.15, c.esc);
      var pasmo = pula(trecho(u, 0.76, 0.86));
      risco(g, [[250, 200], [288 - pasmo * 4, 232 - pasmo * 10], [318 + bate * 12 - pasmo * 6, 190 - pasmo * 26]], 24, c.esc);
      if (pasmo > 0) { risco(g, [[170, 200], [130, 222], [106, 222 - pasmo * 58]], 24, c.esc); }
      if (bate > 0.5) { raios(g, 334, 182, 20, 3, -2.2, -0.9, c.claro); }
      g.restore();
    }
    function reuniao(g, c, u) {                           /* o gráfico sobe, sobe e */
      var sobe = u <= 0 ? 0.42 : 0.42 + 0.58 * vaivem(trecho(u, 0, 0.28)), cai = trecho(u, 0.36, 0.5); cai *= cai;
      var baque = u > 0.5 ? Math.exp(-(u - 0.5) * 14) * Math.sin(u * 150) : 0, murcha = pula(trecho(u, 0.54, 0.66));
      g.save(); g.translate(0, baque * 9);
      g.fillStyle = c.meio; g.fillRect(-10, 300, LW + 20, 90);
      g.save(); g.translate(350, 40); g.rotate(murcha * 0.13);
      g.fillStyle = c.esc; g.fillRect(-8, -8, 266, 186); g.fillStyle = c.claro; g.fillRect(0, 0, 250, 170);
      risco(g, [[24, 20], [24, 146], [228, 146]], 5, c.luz); g.restore();
      var pts = [[384, 170], [430, 128], [472, 146], [556, 66]], total = 0, d = [], i;
      for (i = 1; i < 4; i++) { d.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); total += d[i - 1]; }
      var resta = total * sobe, traco = [pts[0]], ang = 0;
      for (i = 0; i < 3 && resta > 0; i++) {
        var k = Math.min(1, resta / d[i]); resta -= d[i];
        traco.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]);
        ang = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
      }
      if (cai > 0) { traco.push([556 + cai * 34, 66 + cai * 262]); ang = 1.45; }
      var p = traco[traco.length - 1];
      if (cai >= 1) { oval(g, 590, 330, 46, 11, c.esc); }
      risco(g, traco, 15, c.viva === COR.viva ? "#6d4ff0" : c.esc);
      g.save(); g.translate(p[0], p[1]); g.rotate(ang); g.fillStyle = c.viva === COR.viva ? "#6d4ff0" : c.esc;
      g.beginPath(); g.moveTo(30, 0); g.lineTo(-10, -24); g.lineTo(-10, 24); g.fill(); g.restore();
      if (cai >= 1 && u < 0.62) { raios(g, 590, 322, 44, 4, -2.7, -0.45, c.claro); }
      gente(g, 262, 118 + murcha * 16, 1.05, c.esc);      /* quem apresenta: aponta, depois murcha */
      risco(g, [[300, 178 + murcha * 10], [330 - murcha * 8, 190 + murcha * 40], [366 - murcha * 40, 150 + murcha * 130]], 21, c.esc);
      g.restore();
      [90, 385, 515].forEach(function (x, i) {            /* a mesa acompanha a queda com a cabeça */
        var olha = pula(trecho(u, 0.4 + i * 0.03, 0.54 + i * 0.03));
        gente(g, x + olha * 14, 300 + olha * 10 - (u > 0.5 ? Math.abs(baque) * 16 : 0), 1.25, c.esc);
      });
    }
    var ESQUETES = [null,
      { cena: jantar, texto: "?!", x: 112, y: 88, giro: -0.1 },
      { cena: portas, texto: "TOC", x: 112, y: 86, giro: -0.12 },
      { cena: reuniao, texto: "OPS", x: 112, y: 88, giro: 0.08 }];
    if ((document.documentElement.lang || "").slice(0, 2) === "en") { ESQUETES[2].texto = "KNOCK"; ESQUETES[3].texto = "OOPS"; }

    function fundo(g, c) {
      var ceu = g.createLinearGradient(0, 0, 0, LH);
      ceu.addColorStop(0, c.a); ceu.addColorStop(1, c.b); g.fillStyle = ceu; g.fillRect(0, 0, LW, LH);
    }
    var base = new Image(), nome = new Image(), poster = video.querySelector("img"), letra = "";
    function folha() { var f = document.createElement("canvas"); f.width = LW; f.height = LH; return f; }
    var cruas = null, prontas = null;
    function prepara() {
      cruas = []; prontas = [];
      for (var i = 0; i < 4; i++) { cruas.push(folha()); prontas.push(folha()); }
      for (i = 1; i < 4; i++) {
        [[cruas, CRU], [prontas, COR]].forEach(function (d) {
          var g = d[0][i].getContext("2d"); fundo(g, d[1]); ESQUETES[i].cena(g, d[1], 0);
        });
      }
      base.onload = function () {
        prontas[REAL].getContext("2d").drawImage(base, 0, 0, LW, LH);
        var g = cruas[REAL].getContext("2d"); g.drawImage(base, 0, 0, LW, LH);
        g.globalCompositeOperation = "saturation"; g.fillStyle = "#808080"; g.fillRect(0, 0, LW, LH);
        g.globalCompositeOperation = "source-over"; g.fillStyle = "rgba(96,92,106,.5)"; g.fillRect(0, 0, LW, LH);
      };
      base.src = cena.getAttribute("data-base"); nome.src = cena.getAttribute("data-letreiro");
      letra = getComputedStyle(linha.querySelector(".row-name")).fontFamily;
    }
    /* o letreiro, no respingo das capas do canal; k é a escala da entrada */
    function letreiro(g, i, k) {
      if (k <= 0.01) { return; }
      g.save();
      if (i === REAL) {
        if (nome.naturalWidth) { g.translate(171, 176); g.scale(k, k); g.drawImage(nome, -157, -133, 315, 266); }
        g.restore(); return;
      }
      var e = ESQUETES[i]; g.translate(e.x, e.y); g.rotate(e.giro); g.scale(k, k);
      g.fillStyle = "#6d4ff0"; g.beginPath();
      for (var n = 0; n < 22; n++) {
        var a = n / 22 * Math.PI * 2, r = n % 2 ? 0.8 : 1 + ((n * 7) % 5) * 0.05;
        g[n ? "lineTo" : "moveTo"](Math.cos(a) * 98 * r, Math.sin(a) * 68 * r);
      }
      g.closePath(); g.fill();
      var tam = Math.min(84, 290 / e.texto.length);
      g.font = tam + "px " + letra; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
      g.fillStyle = "#07050d"; g.fillText(e.texto, 5, tam * 0.07 + 5);
      g.strokeStyle = "#07050d"; g.lineWidth = 12; g.strokeText(e.texto, 0, tam * 0.07);
      g.fillStyle = "#f4f2f8"; g.fillText(e.texto, 0, tam * 0.07);
      g.restore();
    }

    /* ---- medidas: as ilhas e a TV são do HTML, o canvas só desenha em cima ---- */
    var W = 0, H = 0, dpr = 1, vagas = [], alvo = null;
    function mede() {
      /* o canvas vai da borda de cima das ilhas à de baixo do vídeo: assim ele
         nunca fica por cima dos nomes das ilhas nem da legenda da TV */
      var o = cena.getBoundingClientRect(), cima = ilhas[0].getBoundingClientRect().top - 1, baixo = video.getBoundingClientRect().bottom + 1;
      var c = { left: o.left, top: cima, width: o.width, height: baixo - cima };
      if (!c.width || c.height < 10) { return false; }
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.round(c.width * dpr), h = Math.round(c.height * dpr);
      if (tela.width !== w || tela.height !== h) {
        tela.width = w; tela.height = h; tela.style.top = (cima - o.top) + "px"; tela.style.height = c.height + "px";
      }
      W = c.width; H = c.height;
      function caixa(e, r) { var b = e.getBoundingClientRect(); return { x: b.left - c.left, y: b.top - c.top, w: b.width, h: b.height, r: r }; }
      vagas = Array.prototype.map.call(ilhas, function (e) { return caixa(e, 3); });
      alvo = caixa(video, 6); alvo.x -= 1; alvo.y -= 1; alvo.w += 2; alvo.h += 2;   /* cobre a borda do quadro */
      return true;
    }
    function entre(a, b, k) { return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w: a.w + (b.w - a.w) * k, h: a.h + (b.h - a.h) * k, r: a.r + (b.r - a.r) * k }; }
    /* recorta na caixa e troca a escala: dentro de fn, o desenho é 640 por 360 */
    function dentro(v, fn) {
      var r = v.r; ctx.save(); ctx.beginPath(); ctx.moveTo(v.x + r, v.y);
      ctx.arcTo(v.x + v.w, v.y, v.x + v.w, v.y + v.h, r); ctx.arcTo(v.x + v.w, v.y + v.h, v.x, v.y + v.h, r);
      ctx.arcTo(v.x, v.y + v.h, v.x, v.y, r); ctx.arcTo(v.x, v.y, v.x + v.w, v.y, r); ctx.clip();
      ctx.translate(v.x, v.y); ctx.scale(v.w / LW, v.h / LH); fn(ctx); ctx.restore();
    }

    /* ---- as três ilhas; p é o andamento do trabalho nesta batida ---- */
    function edicao(i, p) {
      dentro(vagas[0], function (g) {
        var l = LW / FATIAS, passo = trecho(p, 0.26, 0.92) * 4, k = Math.min(3, Math.floor(passo)), f = vaivem(trecho(passo - k, 0.15, 0.85));
        var junta = trecho(p, 0.92, 1);
        for (var n = 0; n < FATIAS; n++) {
          var de = ORDENS[k].indexOf(n), ate = ORDENS[k + 1].indexOf(n), casa = de + (ate - de) * f;
          var entra = assenta(trecho(p, de * 0.03, de * 0.03 + 0.16));
          if (entra <= 0) { continue; }
          var salto = de === ate ? 0 : Math.sin(f * Math.PI) * (ate < de ? -1 : 1), folga = 9 * (1 - junta);
          g.drawImage(cruas[i], n * l, 0, l, LH, casa * l + folga / 2, (1 - entra) * LH * (n % 2 ? 1 : -1) + salto * LH * 0.22, l - folga, LH);
        }
      });
    }
    function motion(i, v, p) {
      dentro(v, function (g) {
        g.drawImage(cruas[i], 0, 0);
        var caixa = assenta(trecho(p, 0.12, 0.3)), some = 1 - trecho(p, 0.86, 0.96);
        var k = pula(trecho(p, 0.34, 0.56)); if (k >= 1) { k += Math.sin(trecho(p, 0.56, 0.8) * Math.PI * 4) * 0.035 * (1 - trecho(p, 0.56, 0.8)); }
        letreiro(g, i, k);
        if (caixa > 0 && some > 0 && p > 0) {             /* a seleção, com as alças */
          var e = ESQUETES[i] || { x: 171, y: 176 }, mx = (i === REAL ? 162 : 110) * caixa, my = (i === REAL ? 138 : 78) * caixa;
          g.globalAlpha = some; g.strokeStyle = "#fff"; g.lineWidth = 4; g.strokeRect(e.x - mx, e.y - my, mx * 2, my * 2);
          g.fillStyle = "#fff"; [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { g.fillRect(e.x + a * mx - 9, e.y + b * my - 9, 18, 18); }); });
          g.globalAlpha = 1;
        }
      });
    }
    function finaliza(i, v, p) {
      dentro(v, function (g) {
        var f = vaivem(trecho(p, 0.14, 0.86));
        g.drawImage(cruas[i], 0, 0);
        if (f > 0) { g.drawImage(prontas[i], 0, 0, LW * f, LH, 0, 0, LW * f, LH); }
        letreiro(g, i, 1);
        if (f > 0 && f < 1) { g.fillStyle = "#fff"; g.fillRect(LW * f - 4, 0, 8, LH); }
      });
    }
    /* quem mira na TV (mouse ou teclado) vê o vídeo que o clique vai abrir */
    var mira = false;
    function mirar(sim) { mira = sim; tv.classList.toggle("mira", sim); }
    video.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { mirar(true); } });
    video.addEventListener("pointerleave", function () { mirar(false); });
    video.addEventListener("focus", function () { if (video.matches(":focus-visible")) { mirar(true); } });
    video.addEventListener("blur", function () { mirar(false); });
    function noAr(i, v, s) {
      if (mira) { return; }
      dentro(v, function (g) {
        if (i === REAL) {                                 /* a de verdade: termina no quadro do vídeo */
          if (s >= ANDA && poster.naturalWidth) { g.drawImage(poster, 0, 0, LW, LH); return; }
          g.drawImage(prontas[i], 0, 0); letreiro(g, i, 1); return;
        }
        fundo(g, COR); ESQUETES[i].cena(g, COR, trecho(s, CARTELA, CARTELA + PIADA));
        letreiro(g, i, 1 - vaivem(trecho(s, CARTELA - 0.3, CARTELA)));
      });
    }

    function pinta(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var volta = Math.floor(t / CICLO), s = t - volta * CICLO, b = 0;
      while (b < 3 && s >= BATIDA[b]) { s -= BATIDA[b]; b++; }
      var anda = vaivem(trecho(s, 0, ANDA)), p = trecho(s, ANDA, Math.min(BATIDA[b], 5.6) - 0.1);
      edicao((b + 3) % 4, trecho(s, 0.45, Math.min(BATIDA[b], 5.6) - 0.1));
      motion((b + 2) % 4, entre(vagas[0], vagas[1], anda), p);
      finaliza((b + 1) % 4, entre(vagas[1], vagas[2], anda), p);
      var antes = (b + 3) % 4, chegou = s >= ANDA;
      if (!chegou && antes !== REAL) { noAr(antes, alvo, BATIDA[antes] + s); }   /* a anterior fica até ser coberta */
      if (b === REAL) {
        ctx.globalAlpha = 1 - trecho(s, ANDA + 0.1, ANDA + 0.35);
        if (ctx.globalAlpha > 0) { noAr(b, entre(vagas[2], alvo, anda), s); }
        ctx.globalAlpha = 1;
      } else { noAr(b, entre(vagas[2], alvo, anda), s); }
      tv.classList.toggle("outra", chegou ? b !== REAL : antes !== REAL);
      tv.classList.toggle("chegou", chegou && s < ANDA + 0.5);
      var acesas = (volta * 4 + b + (chegou ? 0 : 2)) % 3;
      for (var n = 0; n < luzes.length; n++) { luzes[n].classList.toggle("on", n <= acesas); }
    }

    /* abre com a esquete de verdade já no ar e as três ilhas trabalhando */
    var COMECO = 1.2, naTela = false, raf = 0, ultimo = 0, tempo = COMECO;
    function passo(agora) {
      raf = 0;
      if (!naTela || !linha.classList.contains("open")) { return; }
      tempo += Math.max(0, Math.min(0.05, (agora - ultimo) / 1000)); ultimo = agora;
      if (tempo >= CICLO * 3) { tempo -= CICLO * 3; }
      if (mede()) { pinta(tempo); }
      raf = requestAnimationFrame(passo);
    }
    function toca() {
      if (raf || !naTela || !linha.classList.contains("open")) { return; }
      if (!cruas) { prepara(); }
      ultimo = performance.now(); raf = requestAnimationFrame(passo);
    }
    if (!("IntersectionObserver" in window)) { naTela = true; }
    else { new IntersectionObserver(function (es) { naTela = es[es.length - 1].isIntersecting; toca(); }).observe(cena); }
    new MutationObserver(function () {
      if (!linha.classList.contains("open")) { tempo = COMECO; } else { toca(); }
    }).observe(linha, { attributes: true, attributeFilter: ["class"] });
  })();

  /* ---------- Competências: índice da seção de IA ----------
     Quatro capítulos fechados na chegada, um aberto por vez, como em Trabalho.
     Trocar de capítulo é corte seco no que fecha: a linha tocada não sai do
     lugar. "A seguir" fecha o lido e abre o próximo no alto da tela.
     Fechado, o texto continua no Ctrl+F (hidden="until-found"). */
  (function () {
    var caps = Array.prototype.slice.call(document.querySelectorAll(".ia-cap")).filter(function (c) {
      return c.querySelector(".ia-capt") && c.querySelector(".ia-corpo");
    });
    var corpo = function (c) { return c.querySelector(".ia-corpo"); };
    var botao = function (c) { return c.querySelector(".ia-capt"); };
    var topo = function (c) { return Math.max(0, alvoDe(c)); };

    function fecha(c) {
      if (c._anda) { c._anda.cancel(); }
      c.classList.remove("aberto");
      botao(c).setAttribute("aria-expanded", "false");
      corpo(c).setAttribute("hidden", ATE_ACHAR ? "until-found" : "");
    }
    function abre(c, origem, seco) {
      caps.forEach(function (o) { if (o !== c && o.classList.contains("aberto")) { fecha(o); } });
      if (c.classList.contains("aberto")) { return; }
      var m = corpo(c);
      m.removeAttribute("hidden");
      c.classList.add("aberto");
      botao(c).setAttribute("aria-expanded", "true");
      if (!seco && m.animate) {
        m.style.overflow = "hidden";
        var a = c._anda = m.animate([{ height: "0px", opacity: 0 }, { height: m.offsetHeight + "px", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.16, 1, .3, 1)" });
        a.onfinish = a.oncancel = function () { m.style.overflow = ""; c._anda = null; };
      }
      if (typeof window.gtag === "function") {
        window.gtag("event", "abrir_competencia", { capitulo: m.id, origem: origem });
      }
    }

    caps.forEach(function (c, i) {
      fecha(c);
      botao(c).addEventListener("click", function () {
        if (c.classList.contains("aberto")) { fecha(c); return; }
        /* o que fecha acima encolhe a página: desconta para a linha não fugir */
        var antes = c.getBoundingClientRect().top;
        abre(c, "linha");
        var desvio = c.getBoundingClientRect().top - antes;
        if (Math.abs(desvio) > 1) { saltoSeco(window.pageYOffset + desvio); }
      });
      var segue = c.querySelector(".ia-segue"), volta = c.querySelector(".ia-volta");
      if (segue && caps[i + 1]) {
        segue.addEventListener("click", function () {
          abre(caps[i + 1], "a_seguir", true);
          saltoSeco(topo(caps[i + 1]));
          botao(caps[i + 1]).focus({ preventScroll: true });
        });
      }
      if (volta) {
        volta.addEventListener("click", function () {
          fecha(c);
          if (c.getBoundingClientRect().top < 60) { saltoSeco(topo(c)); }
          botao(c).focus({ preventScroll: true });
        });
      }
      corpo(c).addEventListener("beforematch", function () { abre(c, "busca", true); });
      /* a miniatura se desenha quando a linha chega e quando o mouse entra */
      botao(c).addEventListener("pointerenter", function (e) {
        if (e.pointerType !== "mouse") { return; }
        c.classList.remove("chegou"); void c.offsetWidth; c.classList.add("chegou");
      });
      if ("IntersectionObserver" in window) {
        var olho = new IntersectionObserver(function (es) {
          if (es[es.length - 1].isIntersecting) { olho.disconnect(); window.setTimeout(function () { c.classList.add("chegou"); }, 250 + i * 260); }
        }, { rootMargin: "0px 0px -14% 0px" });
        olho.observe(botao(c));
      }
    });
  })();
})();
