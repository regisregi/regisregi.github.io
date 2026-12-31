/* RÉGIS REGI · portfólio — visualizador do CV
   O clique em "Baixar CV" abre o PDF aqui dentro, na mesma sala escura do site.
   Dois modos:
     tira     páginas inteiras lado a lado, correndo na horizontal
     leitura  clique numa página: a lista vira coluna, em tamanho de texto
   Em cima, as seções do PDF; embaixo, o pé de um player: a página em que se
   está, um traço por página, o que vem a seguir. A luz da sala sai das páginas
   à vista. A tira termina no contato. O <a href download> continua no HTML:
   sem JS, sem <dialog> ou com ctrl+clique, o link volta a baixar o arquivo.

   POR QUE PDF.JS E NÃO <iframe src="cv.pdf">: no iPhone o iframe mostra só a
   primeira página e no Android não mostra nada. São ~550 KB comprimidos,
   que só começam a vir quando a pessoa chega no botão; o PDF, só no clique.

   O PDF é trocado sozinho pela Action do Drive. Nada aqui sabe quantas
   páginas ele tem, nem os títulos, nem as seções: tudo sai do próprio arquivo.
   Com o arquivo linearizado, a primeira página aparece antes de ele chegar
   inteiro.

   Módulo à parte de propósito: import() é erro de sintaxe em navegador muito
   antigo, e dentro do site.js derrubaria o site inteiro junto. Todo texto de
   interface mora no HTML, que é o que existe em duas línguas. */

const caixa = document.getElementById("cvw");
const gatilhos = document.querySelectorAll("a[data-cv]");
if (caixa && typeof caixa.showModal === "function") { armar(); }

function armar() {
  const $ = (s) => caixa.querySelector(s);
  const palco = $(".cvw-palco"), folhas = $(".cvw-folhas"), aviso = $(".cvw-aviso"), falha = $(".cvw-falha"), fim = $(".cvw-fim");
  const elNome = $(".cvw-nome"), conta = $(".cvw-conta"), dica = $(".cvw-dica"), abas = $(".cvw-abas");
  const trilho = $(".cvw-trilho"), barra = $(".cvw-trilho input"), marcas = $(".cvw-marcas"), luzes = [...caixa.querySelectorAll(".cvw-luz i")];
  const btAnt = $(".cvw-ant"), btProx = $(".cvw-prox"), seguinte = $(".cvw-seguir b"), btVoltar = $(".cvw-voltar"), btConversar = $(".cvw-conversar");

  const PIXELS_MAX = 12e6;          // teto por canvas; acima disso o iPhone apaga a folha
  const A4 = { width: 595, height: 842 };
  const LUZ_DA_CASA = "160 134 255";

  let pdfjs = null, doc = null, carregando = null, paginas = [], secoes = [], olheiro = null;
  let lendo = false, centrada = false, atual = -1, vista = "", fixo = null;
  let abriuPor = null, rolagem = 0, fechando = false, timerMedida = 0;

  /* ---------- as folhas ----------
     Existem antes do PDF: vazias, de vidro, seguram o lugar enquanto ele vem. */
  function criar(quantas, base) {
    while (paginas.length > quantas) { paginas.pop().el.remove(); }
    while (paginas.length < quantas) {
      const el = document.createElement("div");
      const p = { i: paginas.length, el, pg: null, base, escala: 0, feita: 0, fazendo: 0, tarefa: null, nome: "", cor: "", perto: false };
      el.className = "cvw-folha";
      el.style.setProperty("--i", Math.min(p.i, 6));
      el.setAttribute("role", "group");
      el.addEventListener("click", (e) => {
        if (!doc || e.target.closest("a") || (lendo && String(getSelection()))) { return; }
        const r = el.getBoundingClientRect();
        alternar(!lendo, p, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      });
      folhas.insertBefore(el, fim);
      paginas.push(p);
    }
    paginas.forEach((p) => { if (!p.pg) { p.base = base; } rotular(p); });
  }
  const numero = (i) => folhas.dataset.pagina + " " + (i + 1);
  function rotular(p) { p.el.setAttribute("aria-label", numero(p.i) + (p.nome ? ": " + p.nome : "")); }

  /* ---------- PDF ---------- */
  const OFICINA = new URL("./pdfjs/", import.meta.url), OPERARIO = new URL("pdf.worker.min.mjs", OFICINA).href;
  /* as letras do PDF moram num documento à parte: postas no do site, cada uma
     que chega faria o navegador refazer as contas da página inteira */
  const camarim = document.createElement("iframe");
  camarim.className = "cvw-camarim";
  camarim.tabIndex = -1;
  camarim.setAttribute("aria-hidden", "true");
  const casa = () => camarim.contentDocument || document;

  let biblioteca = null, operario = null;
  /* o PDF.js começa a vir quando o dedo ou o mouse chega no botão */
  function aquecer() {
    if (!biblioteca) {
      /* o Firefox troca o documento do quadro logo depois de criar: só serve depois do load */
      const posto = new Promise((ok) => { camarim.addEventListener("load", ok, { once: true }); setTimeout(ok, 1000); });
      caixa.append(camarim);
      operario = Promise.all([posto, fetch(OPERARIO).then((r) => r.arrayBuffer()).catch(() => {})]);      // fica no cache, à espera de quem vai pedir
      biblioteca = import(new URL("pdf.min.mjs", OFICINA).href);
      biblioteca.then((m) => { m.GlobalWorkerOptions.workerSrc = OPERARIO; }, () => { biblioteca = null; });
    }
    return biblioteca;
  }

  /* O arquivo vem em ordem, e num PDF linearizado a primeira página mora no
     começo dele. Deixado por conta própria, o PDF.js pede de novo, em
     paralelo, pedaços que já estão a caminho e divide a rede com ele mesmo.
     Aqui cada pedaço faz a conta: espera a vez dele ou sai à parte, o que
     chegar mais cedo no ritmo em que a rede está andando. */
  let chegou = null;
  const inteiro = new Promise((ok) => { chegou = ok; });
  function receber(resposta, url, partida, volta) {
    if (!resposta.ok) { throw new Error("HTTP " + resposta.status); }
    const total = +resposta.headers.get("content-length");
    if (!resposta.body || !total || resposta.headers.get("content-encoding") || resposta.headers.get("accept-ranges") !== "bytes") {
      return resposta.arrayBuffer().then((data) => { chegou(); return pdfjs.getDocument({ data, ownerDocument: casa() }).promise; });
    }
    return new Promise((ok, erro) => {
      const cano = new pdfjs.PDFDataRangeTransport(total, null), leitor = resposta.body.getReader(), esperando = [];
      let veio = 0, carga = 0, caiu = false;
      /* no-store: pelo cache, o Chrome segura o pedaço até o arquivo inteiro
         terminar de chegar, porque os dois são o mesmo endereço */
      const pedaco = (de, ate, vez) => fetch(url, { cache: "no-store", headers: { Range: "bytes=" + de + "-" + (ate - 1) } })
        .then((r) => { if (r.status !== 206) { throw new Error("HTTP " + r.status); } return r.arrayBuffer(); })
        .then((b) => cano.onDataRange(de, new Uint8Array(b)))
        .catch((err) => { if (vez < 4) { setTimeout(pedaco, vez * 900, de, ate, vez + 1); } else { erro(err); } });
      cano.requestDataRange = (de, ate) => {
        const ritmo = Math.max(veio, 1e4) / (performance.now() - partida);          // bytes por milésimo
        const fila = (ate - veio) / ritmo, busca = volta + 2 * (ate - de) / ritmo;  // buscando, a rede se divide em duas
        if (!caiu && fila <= busca) { esperando.push([de, ate]); return; }
        pedaco(de, total - de < 1e5 ? total : ate, 1);          // o índice do arquivo mora no fim: vem de uma vez
      };
      (async () => {
        for (;;) {
          const { done, value } = await leitor.read();
          if (done) { break; }
          veio += value.length;
          if (veio / total - carga > .02 || veio === total) { carga = veio / total; trilho.style.setProperty("--carga", carga.toFixed(3)); }
          cano.onDataProgressiveRead(value);
        }
        cano.onDataProgressiveDone();
        chegou();
      })().catch(() => {                              // a rede caiu no meio: o que faltava passa a ser pedido
        caiu = true;
        chegou();
        esperando.filter((x) => x[1] > veio).forEach((x) => pedaco(x[0], x[1], 1));
      });
      /* pedaço pequeno: o que se busca à parte são fichas (índice, árvore de páginas), não imagens */
      pdfjs.getDocument({ range: cano, rangeChunkSize: 16384, ownerDocument: casa() }).promise.then(ok, erro);
    });
  }
  function carregar(url) {
    if (doc || carregando) { return; }
    falha.hidden = true;
    fim.hidden = true;
    criar(4, A4);
    folhas.classList.add("is-carregando");
    abas.hidden = false;
    abas.classList.add("is-espera");
    trilho.hidden = false;
    btAnt.disabled = btProx.disabled = true;
    aviso.textContent = elNome.textContent = aviso.dataset.texto;
    medir();
    acender();
    carregando = (async () => {
      /* primeiro quem desenha, inteiro, e só então o arquivo: juntos, um atrasa
         o outro, e sem quem desenha o arquivo não serve para nada */
      pdfjs = await aquecer();
      await operario;
      const partida = performance.now(), resposta = await fetch(url);
      const novo = await receber(resposta, url, partida, performance.now() - partida);
      const primeira = await novo.getPage(1);
      doc = novo;
      montar(primeira);
    })().catch((err) => {
      console.warn("CV: não deu para mostrar o PDF", err);
      criar(0, A4);
      falha.hidden = false;
      fim.classList.add("is-perto");
      abas.hidden = trilho.hidden = true;
      elNome.textContent = "";
    }).finally(() => {
      carregando = null;
      folhas.classList.remove("is-carregando");
      aviso.textContent = "";
      fim.hidden = false;
      medir();
    });
  }

  function montar(primeira) {
    criar(doc.numPages, primeira.getViewport({ scale: 1 }));
    paginas[0].pg = primeira;
    barra.max = paginas.length + 1;                   // o último traço é o contato
    marcas.replaceChildren(...Array.from({ length: paginas.length + 1 }, () => document.createElement("i")));
    /* só as folhas perto da tela ficam desenhadas: todas em alta ao mesmo
       tempo estouram a memória do celular */
    olheiro = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.target === fim) { fim.classList.toggle("is-perto", e.isIntersecting || fim.classList.contains("is-perto")); return; }
        const p = paginas.find((x) => x.el === e.target);
        p.perto = e.isIntersecting;
        if (!p.perto) { apagar(p); }
      });
      pedir();
    }, { root: palco, rootMargin: "100%" });
    itens().forEach((el) => olheiro.observe(el));
  }

  /* os nomes das páginas e as seções. Saem do sumário do PDF; arquivo sem
     sumário que preste fica sem o menu, e cada página leva o maior texto dela */
  let nomeado = 0, batizou = null;                    // 1: descobrindo; 2: pronto
  const batizadas = new Promise((ok) => { batizou = ok; });
  async function nomear() {
    if (nomeado) { return; }
    nomeado = 1;
    try { secoes = await sumario(); } catch (err) { secoes = []; }
    if (secoes.length) {
      const icones = new Map([...document.querySelectorAll(".guia a")].map((a) => [a.textContent.trim(), a.querySelector("svg")]));
      abas.replaceChildren(...secoes.map((s) => {
        const b = document.createElement("button"), t = document.createElement("span"), icone = icones.get(s.nome);
        b.type = "button";
        t.textContent = s.nome;
        if (icone) { b.append(icone.cloneNode(true)); }
        b.append(t);
        b.addEventListener("click", () => irPara(paginas[s.de].el));
        marcas.children[s.de].classList.add("abre");
        return (s.aba = b);
      }));
      abas.classList.remove("is-espera");
    } else {
      abas.hidden = true;
      for (const p of paginas) { await batizar(p); }
    }
    nomeado = 2;
    paginas.forEach(rotular);
    batizou();
    atual = -1;
    contar();
  }
  async function sumario() {
    const raiz = await doc.getOutline();
    if (!raiz || raiz.length < 3) { return []; }
    const ler = async (x) => ({ nome: x.title.trim(), de: await numeroDa(x.dest) });
    const partes = await Promise.all(raiz.map(async (x) => ({ ...await ler(x), dentro: await Promise.all(x.items.map(ler)) })));
    let nome = "";
    paginas.forEach((p) => {
      const parte = partes.find((x) => x.de === p.i);
      const dentro = partes.flatMap((x) => x.dentro).filter((x) => x.de === p.i).map((x) => x.nome);
      nome = parte ? parte.nome : dentro.join(" + ") || nome;
      p.nome = nome;
    });
    /* a capa não é seção: é por onde se entra */
    return partes.filter((x) => x.de > 0).map((x, i, todas) => ({ ...x, ate: todas[i + 1] ? todas[i + 1].de : paginas.length }));
  }
  async function numeroDa(dest) {
    const d = typeof dest === "string" ? await doc.getDestination(dest) : dest;
    return typeof d[0] === "number" ? d[0] : doc.getPageIndex(d[0]);
  }
  /* o título da página é o texto de corpo maior dela. Página com dois
     trabalhos tem dois títulos do mesmo corpo: saem os dois. */
  async function batizar(p) {
    try {
      const pg = p.pg || await doc.getPage(p.i + 1);
      const itens = (await pg.getTextContent()).items.filter((t) => t.str && t.str.trim() && !/^[\d\s+./·]+$/.test(t.str));
      const maior = Math.max(...itens.map((t) => t.height));
      const linhas = [];
      let antes = null;
      itens.filter((t) => t.height > maior * .93).forEach((t) => {
        const y = t.transform[5];
        if (antes !== null && Math.abs(antes - y) > maior * 1.6) { linhas.push(t.str.trim()); }
        else { linhas.push((linhas.pop() || "") + (antes === null ? "" : " ") + t.str.trim()); }
        antes = y;
      });
      const nome = linhas.join(" · ").replace(/\s+/g, " ");
      if (nome.length <= 70) { p.nome = nome; }
    } catch (err) { /* sem título, fica só o número */ }
  }

  /* tamanho das folhas nos dois modos */
  function medir() {
    const W = palco.clientWidth, H = palco.clientHeight;
    if (!W) { return; }
    vista = W + "x" + H;
    const estreita = W <= 640;
    const ref = paginas.length ? paginas[0].base : A4;
    let larg;
    if (lendo) { larg = estreita ? W * 2 : Math.min(W * .92, 1040); }
    else { larg = Math.min(H * ref.width / ref.height, W * .88); }
    paginas.forEach((p) => {
      /* na tira manda a altura, na leitura a largura: páginas de formatos
         diferentes continuam alinhadas */
      p.escala = lendo ? larg / p.base.width : larg / ref.width * ref.height / p.base.height;
      p.el.style.width = p.base.width * p.escala + "px";
      p.el.style.height = p.base.height * p.escala + "px";
      p.el.style.setProperty("--total-scale-factor", p.escala);
      p.erro = false;
      if (p.tarefa && p.fazendo !== p.escala) { p.tarefa.cancel(); }
    });
    const altura = larg * ref.height / ref.width;
    const largFim = lendo ? (estreita ? W : larg) : estreita ? W * .88 : Math.max(altura * .74, 480);     // 480: os dois botões lado a lado
    fim.style.setProperty("--cvw-fim-a", lendo ? "auto" : (estreita ? H : altura) + "px");
    fim.style.setProperty("--cvw-fim-l", largFim + "px");
    fim.classList.toggle("is-baixo", !lendo && !estreita && altura < 590);
    fim.style.setProperty("--cvw-faixa", (lendo ? larg * .72 : altura) + "px");
    /* cabe uma página só (celular, tablet em pé): ela fica no meio da tela */
    centrada = !lendo && larg * 1.7 > W;
    folhas.classList.toggle("is-centrada", centrada);
    folhas.style.paddingInline = lendo ? (estreita ? "0" : "") : centrada ? Math.max(0, (W - larg) / 2) + "px " + Math.max(0, (W - largFim) / 2) + "px" : "";
    trilho.style.setProperty("--dente", trilho.clientWidth / (paginas.length + 1) + "px");
    pedir();
    contar();
  }

  /* passa da tira para a leitura e volta. A página clicada cresce do lugar
     em que estava, para ninguém perder onde está. */
  function alternar(ler, p, fx, fy) {
    p = p || paginas[Math.max(0, Math.min(atual, paginas.length - 1))];
    if (!p) { return; }
    const de = p.el.getBoundingClientRect();
    modo(ler);
    if (ler) {
      const alto = p.el.offsetHeight;
      /* clicar no alto da página abre do começo; mais embaixo, centra no ponto */
      palco.scrollTop = p.el.offsetTop - 8 + (fy > .35 ? Math.max(0, fy * alto - palco.clientHeight / 2) : 0);
      /* no celular a página tem duas telas de largura: abre na metade tocada */
      palco.scrollLeft = fx > .5 ? palco.scrollWidth : 0;
    } else {
      palco.scrollTop = 0;
      palco.scrollLeft = posicao(p.el);
      fixo = { el: p.el, pos: palco.scrollLeft };
    }
    const para = p.el.getBoundingClientRect();
    if (de.width && p.el.animate) {
      p.el.style.zIndex = 3;
      p.el.animate([
        { transformOrigin: "0 0", transform: `translate(${de.left - para.left}px, ${de.top - para.top}px) scale(${de.width / para.width})` },
        { transformOrigin: "0 0", transform: "none" },
      ], { duration: 420, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }).onfinish = () => { p.el.style.zIndex = ""; };
    }
    atual = -1;
    contar();
    palco.focus({ preventScroll: true });
  }
  function modo(ler) {
    lendo = ler;
    fixo = null;
    caixa.classList.toggle("is-lendo", ler);
    folhas.classList.remove("is-chegando");
    btVoltar.hidden = !ler;
    dica.hidden = ler;
    parar();
    medir();
  }

  /* ---------- desenho ----------
     Uma folha por vez, a mais perto do meio da tela primeiro. Com a tira em
     disparada espera um instante: página que só passa não é desenhada. */
  let desenhando = false, timerFila = 0, ultimaPos = 0, ultimaVez = 0, veloz = false;
  function pedir() { clearTimeout(timerFila); timerFila = setTimeout(fila, veloz ? 110 : 0); }
  async function fila() {
    if (desenhando || !doc) { return; }
    desenhando = true;
    const meio = (el) => lendo ? Math.abs(el.offsetTop + el.offsetHeight / 2 - palco.scrollTop - palco.clientHeight / 2) : Math.abs(el.offsetLeft + el.offsetWidth / 2 - palco.scrollLeft - palco.clientWidth / 2);
    for (;;) {
      const falta = paginas.filter((p) => p.perto && !p.erro && p.feita !== p.escala).sort((a, b) => meio(a.el) - meio(b.el))[0];
      if (!falta) { break; }
      await desenhar(falta);
    }
    desenhando = false;
  }
  async function desenhar(p) {
    try {
      if (!p.pg) {
        p.pg = await doc.getPage(p.i + 1);
        const b = p.pg.getViewport({ scale: 1 }), outra = Math.abs(b.width - p.base.width) > .5 || Math.abs(b.height - p.base.height) > .5;
        p.base = b;
        if (outra) { medir(); }
        if (!p.perto) { return; }
      } else if (!p.base.convertToViewportPoint) { p.base = p.pg.getViewport({ scale: 1 }); }
      const escala = p.fazendo = p.escala;
      const nitidez = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), Math.sqrt(PIXELS_MAX / (p.base.width * p.base.height * escala * escala)));
      const canvas = casa().createElement("canvas"), v = p.pg.getViewport({ scale: escala * nitidez });
      canvas.width = Math.floor(v.width);
      canvas.height = Math.floor(v.height);
      canvas.setAttribute("aria-hidden", "true");
      const pincel = canvas.getContext("2d", { willReadFrequently: true });     // como o PDF.js abre o dele, mas com transparência, por causa dos cantos
      p.tarefa = p.pg.render({ canvas, viewport: v });
      await p.tarefa.promise;
      p.tarefa = null;
      if (!p.perto || p.escala !== escala) { return; }
      emoldurar(pincel, canvas, parseFloat(getComputedStyle(p.el).borderTopLeftRadius) * nitidez, nitidez);
      const velho = p.el.querySelector("canvas");
      if (velho) { velho.replaceWith(canvas); } else { p.el.prepend(canvas); }
      p.feita = escala;
      p.el.classList.add("is-pronta");
      if (!p.cor) { p.cor = corDe(canvas); }
      acender();
      nomear();                                       // só agora: antes, disputaria a rede com a primeira página
      if (!p.camadas) { p.camadas = true; camadas(p).catch((err) => console.warn("CV: página sem texto ou links", err)); }
    } catch (err) {
      if (!err || err.name !== "RenderingCancelledException") { p.erro = true; console.warn("CV: página não desenhou", err); }
    } finally { p.tarefa = null; p.fazendo = 0; }
  }
  /* o canto redondo e o aro de vidro vão no próprio desenho: feitos no CSS, o
     navegador teria de recortar e pintar cada folha à parte enquanto a tira corre */
  function emoldurar(x, canvas, raio, traco) {
    if (!raio || !x.roundRect) { return; }
    const w = canvas.width, h = canvas.height, luz = x.createLinearGradient(0, 0, 0, raio * 1.6);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalAlpha = 1;
    x.globalCompositeOperation = "destination-in";
    x.beginPath();
    x.roundRect(0, 0, w, h, raio);
    x.fill();
    x.globalCompositeOperation = "source-over";
    luz.addColorStop(0, "rgba(255, 255, 255, .5)");
    luz.addColorStop(1, "rgba(255, 255, 255, .17)");
    x.strokeStyle = luz;
    x.lineWidth = traco;
    x.beginPath();
    x.roundRect(traco / 2, traco / 2, w - traco, h - traco, raio - traco / 2);
    x.stroke();
  }
  function apagar(p) {
    if (p.tarefa) { p.tarefa.cancel(); }
    const c = p.el.querySelector("canvas");
    if (c) { c.width = c.height = 0; c.remove(); }
    p.feita = 0;
    p.el.classList.remove("is-pronta");
  }

  /* ---------- a luz da sala ----------
     Cada página dá a cor dela (a média, com os tons vivos pesando mais) e a
     sala acende atrás das que estão à vista. Duas camadas se revezam. */
  function corDe(canvas) {
    try {
      const m = document.createElement("canvas"), x = m.getContext("2d", { willReadFrequently: true });
      m.width = 16; m.height = 22;
      x.imageSmoothingQuality = "high";
      x.drawImage(canvas, 0, 0, 16, 22);
      const d = x.getImageData(0, 0, 16, 22).data, s = [0, 0, 0];
      let peso = 0;
      for (let i = 0; i < d.length; i += 4) {
        const w = Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]);
        for (let k = 0; k < 3; k++) { s[k] += d[i + k] * w; }
        peso += w;
      }
      if (peso < 900) { return LUZ_DA_CASA; }           // página sem cor: a luz da casa
      /* média de muitas cores dá marrom: afasta do cinza antes de acender */
      const cinza = (s[0] + s[1] + s[2]) / 3, viva = s.map((v) => Math.max(0, cinza + (v - cinza) * 1.7)), brilho = 240 / Math.max(...viva);
      return viva.map((v) => Math.round(v * brilho)).join(" ");
    } catch (err) { return LUZ_DA_CASA; }
  }
  let timerLuz = 0, luzAgora = "";
  function acender() { clearTimeout(timerLuz); timerLuz = setTimeout(iluminar, 140); }
  function iluminar() {
    const q = palco.getBoundingClientRect(), y = Math.round(q.top + q.height / 2);
    const focos = paginas.map((p) => [p.el, p.cor || (carregando ? LUZ_DA_CASA : "")]).concat([[fim, LUZ_DA_CASA]]).filter(([el, cor]) => cor && !el.hidden).map(([el, cor]) => {
      const r = el.getBoundingClientRect(), dentro = lendo ? Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) : Math.min(r.right, q.right) - Math.max(r.left, q.left);
      return { cor, r, dentro };
    }).filter((f) => f.dentro > 60).sort((a, b) => b.dentro - a.dentro).slice(0, lendo ? 1 : 4);
    const pintura = focos.map(({ cor, r }) => {
      const rx = Math.round(r.width * (lendo ? .95 : 1.15)), ry = Math.round(q.height * .5 + 92);
      return `radial-gradient(${rx}px ${ry}px at ${Math.round(r.left + r.width / 2)}px ${y}px, rgb(${cor} / .5), rgb(${cor} / .36) 45%, rgb(${cor} / .15) 78%, transparent)`;
    }).join(",");
    if (!pintura || pintura === luzAgora) { return; }
    luzAgora = pintura;
    luzes.reverse();
    luzes[0].style.background = pintura;
    luzes[0].classList.add("acesa");
    luzes[1].classList.remove("acesa");
  }

  /* texto selecionável (e lido por leitor de tela) e links do PDF por cima do
     desenho, inclusive os internos (índice). Tudo em % ou pela escala do CSS:
     mudar de modo não refaz nada. */
  async function camadas(p) {
    const texto = document.createElement("div");
    texto.className = "textLayer";
    p.el.appendChild(texto);
    const escrito = new pdfjs.TextLayer({ textContentSource: p.pg.streamTextContent(), container: texto, viewport: p.pg.getViewport({ scale: p.escala }) }).render();
    for (const n of await p.pg.getAnnotations()) {
      const fora = n.url && /^(https?|mailto):/i.test(n.url);
      if (n.subtype !== "Link" || (!fora && !n.dest)) { continue; }
      const [x1, y1] = p.base.convertToViewportPoint(n.rect[0], n.rect[1]);
      const [x2, y2] = p.base.convertToViewportPoint(n.rect[2], n.rect[3]);
      const a = document.createElement("a");
      a.className = "cvw-link";
      if (fora) {
        a.href = n.url;
        if (!/^mailto:/i.test(n.url)) { a.target = "_blank"; a.rel = "noopener"; }
        a.setAttribute("aria-label", n.url.replace(/^(https?:\/\/(www\.)?|mailto:)/i, ""));
      } else {
        /* o destino mora no fim do arquivo: o nome do link espera ele chegar, o clique não */
        const alvo = () => numeroDa(n.dest).then((i) => paginas[i]).catch(() => null);
        a.href = "#cvw";
        a.setAttribute("aria-label", folhas.dataset.pagina);
        Promise.all([inteiro, batizadas]).then(alvo).then((q) => { if (q) { a.setAttribute("aria-label", q.el.getAttribute("aria-label")); } });
        a.addEventListener("click", async (e) => { e.preventDefault(); const q = await alvo(); if (q) { irPara(q.el); } });
      }
      a.style.left = Math.min(x1, x2) / p.base.width * 100 + "%";
      a.style.top = Math.min(y1, y2) / p.base.height * 100 + "%";
      a.style.width = Math.abs(x2 - x1) / p.base.width * 100 + "%";
      a.style.height = Math.abs(y2 - y1) / p.base.height * 100 + "%";
      p.el.appendChild(a);
    }
    await escrito;
  }

  /* ---------- andar pela tira ---------- */
  const itens = () => paginas.map((p) => p.el).concat(fim);
  /* rolagem em que o item fica no lugar: na tela larga encosta na margem
     esquerda, onde só cabe uma página fica centrado; na leitura, no alto */
  function posicao(el) {
    if (lendo) { return Math.max(0, Math.min(palco.scrollHeight - palco.clientHeight, el.offsetTop - 8)); }
    const folga = centrada ? (palco.clientWidth - el.offsetWidth) / 2 : parseFloat(getComputedStyle(folhas).paddingLeft);
    return Math.max(0, Math.min(palco.scrollWidth - palco.clientWidth, el.offsetLeft - folga));
  }
  const aqui = () => lendo ? palco.scrollTop : palco.scrollLeft;
  /* `fixo` lembra o item pedido: no fim da tira várias páginas param no mesmo
     ponto, e sem isso quem pede a 17 veria o nome da última */
  function irPara(el) {
    parar();
    fixo = { el, pos: posicao(el) };
    /* longe, a tira pula até perto e só o fim do caminho desliza: atravessar
       as 18 páginas levava 1,6 s, tempo demais para quem pediu o contato */
    const eixo = lendo ? "top" : "left", tela = lendo ? palco.clientHeight : palco.clientWidth, falta = fixo.pos - aqui();
    if (Math.abs(falta) > tela * 2.5) {
      palco.scrollTo({ [eixo]: fixo.pos - Math.sign(falta) * tela * 1.2, behavior: "instant" });
      if (folhas.animate) { folhas.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 260, easing: "ease-out" }); }
    }
    palco.scrollTo({ [eixo]: fixo.pos, behavior: "smooth" });
    contar();
  }
  function andar(d) {
    const agora = aqui(), lista = itens();
    const alvo = d > 0 ? lista.find((el) => posicao(el) > agora + 12) : lista.reverse().find((el) => posicao(el) < agora - 12);
    if (alvo) { irPara(alvo); }
  }
  btAnt.addEventListener("click", () => andar(-1));
  btProx.addEventListener("click", () => andar(1));

  const nomeDe = (i) => paginas[i] ? paginas[i].nome || (nomeado === 2 ? numero(i) : "") : btConversar.textContent.trim();
  function escreverNome(i) {
    elNome.textContent = nomeDe(i);
    conta.textContent = paginas[i] ? (i + 1) + " " + conta.dataset.de + " " + paginas.length : "";
  }
  /* botão desligado com o foco dentro engole o teclado: o foco passa para a tira */
  function desligar(bt, sim) {
    if (sim && document.activeElement === bt) { palco.focus({ preventScroll: true }); }
    bt.disabled = sim;
  }
  function contar() {
    if (!doc || !paginas.length) { return; }
    const pos = aqui(), max = lendo ? palco.scrollHeight - palco.clientHeight : palco.scrollWidth - palco.clientWidth;
    const lista = itens(), noFim = pos >= max - 4 && max > 0;
    let i;
    if (fixo && Math.abs(fixo.pos - pos) < 3) { i = lista.indexOf(fixo.el); }
    else {
      i = lista.findIndex((el) => (lendo ? el.offsetTop + el.offsetHeight - pos - palco.clientHeight * .4 : el.offsetLeft + el.offsetWidth * .6 - pos) > 0);
      if (noFim || i < 0) { i = lista.length - 1; }
    }
    desligar(btAnt, pos <= 4);
    desligar(btProx, noFim);
    if (i === atual) { return; }
    atual = i;
    escreverNome(i);
    caixa.classList.toggle("no-fim", !paginas[i]);
    if (paginas[i]) { seguinte.textContent = nomeDe(i + 1); }
    seguinte.parentNode.classList.toggle("vazio", !seguinte.textContent);
    barra.value = i + 1;
    barra.setAttribute("aria-valuetext", paginas[i] ? paginas[i].el.getAttribute("aria-label") : nomeDe(i));
    [...marcas.children].forEach((m, k) => { m.classList.toggle("ida", k < i); m.classList.toggle("vez", k === i); });
    secoes.forEach((s, k) => {
      const nela = i >= s.de && (i < s.ate || k === secoes.length - 1);
      s.aba.toggleAttribute("aria-current", nela);
      if (nela) { s.aba.style.setProperty("--lido", Math.min(1, (i - s.de + 1) / (s.ate - s.de))); }
    });
  }
  palco.addEventListener("scroll", () => {
    const agora = performance.now(), pos = aqui();
    veloz = Math.abs(pos - ultimaPos) / Math.max(8, agora - ultimaVez) > 3;       // px por ms
    ultimaPos = pos; ultimaVez = agora;
    contar();
    acender();
  }, { passive: true });

  /* a linha do tempo: arrastar corre as páginas; passar o mouse diz o nome
     da que está embaixo, sem sair do lugar */
  barra.addEventListener("input", () => { const el = itens()[barra.value - 1]; if (el) { irPara(el); } });
  function espiar(i) {
    [...marcas.children].forEach((m, k) => m.classList.toggle("espia", k === i));
    escreverNome(i < 0 ? atual : i);
  }
  barra.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" || !doc) { return; }
    const r = barra.getBoundingClientRect();
    espiar(Math.max(0, Math.min(paginas.length, Math.floor((e.clientX - r.left) / r.width * (paginas.length + 1)))));
  });
  barra.addEventListener("pointerleave", () => { if (doc) { espiar(-1); } });

  /* a roda do mouse anda a tira de lado, com inércia curta. Trackpad que já
     rola de lado e a leitura ficam com o comportamento do navegador. */
  let meta = null, quadro = 0, relogio = 0;
  function parar() { cancelAnimationFrame(quadro); quadro = relogio = 0; meta = null; }
  function passo(agora) {
    const falta = meta - palco.scrollLeft;
    if (Math.abs(falta) < 1.5) { parar(); return; }
    /* pelo tempo, não pelo quadro: a inércia é a mesma em tela de 60 e de 144 Hz */
    const tempo = relogio ? Math.min(50, agora - relogio) : 16.7;
    relogio = agora;
    palco.scrollLeft += falta * (1 - Math.exp(-tempo / 84)) + Math.sign(falta) * .5;
    quadro = requestAnimationFrame(passo);
  }
  palco.addEventListener("wheel", (e) => {
    fixo = null;
    if (lendo || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { parar(); return; }
    const t = e.target.closest("textarea, .cvw-fim");
    if (t && t.scrollHeight > t.clientHeight + 1) { return; }
    e.preventDefault();
    const max = palco.scrollWidth - palco.clientWidth;
    const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
    meta = Math.max(0, Math.min(max, (meta === null ? palco.scrollLeft : meta) + d * 1.4));
    if (!quadro) { quadro = requestAnimationFrame(passo); }
  }, { passive: false });
  palco.addEventListener("touchstart", () => { fixo = null; }, { passive: true });
  caixa.addEventListener("keydown", (e) => {
    if (e.target.matches("textarea, input") || e.altKey || e.ctrlKey || e.metaKey) { return; }
    if (e.key === "ArrowRight" || (!lendo && e.key === "PageDown")) { e.preventDefault(); andar(1); }
    else if (e.key === "ArrowLeft" || (!lendo && e.key === "PageUp")) { e.preventDefault(); andar(-1); }
    else if (e.key === "Home") { e.preventDefault(); irPara(itens()[0]); }
    else if (e.key === "End") { e.preventDefault(); irPara(fim); }
    else if (e.key === "Enter" && e.target === palco && doc) { alternar(!lendo); }
  });
  btVoltar.addEventListener("click", () => alternar(false));
  new ResizeObserver(() => {
    if (caixa.open && palco.clientWidth + "x" + palco.clientHeight !== vista) { remedir(); }
  }).observe(palco);
  function remedir() {
    clearTimeout(timerMedida);
    timerMedida = setTimeout(() => {
      /* teclado do celular encolhe a tela: não mexer em quem está escrevendo */
      if (document.activeElement === texto && !matchMedia("(hover: hover)").matches) { return; }
      /* tira em movimento: espera parar, senão o ajuste engole o gesto */
      if (performance.now() - ultimaVez < 160) { remedir(); return; }
      const el = itens()[Math.max(0, atual)];
      medir();
      if (el) { fixo = { el, pos: posicao(el) }; palco[lendo ? "scrollTop" : "scrollLeft"] = fixo.pos; }
      acender();
    }, 80);
  }

  /* ---------- contato ----------
     O site não tem servidor: a mensagem sai pelo e-mail de quem escreve. Os
     dois botões são links de verdade, refeitos a cada tecla. */
  const texto = $("#cvw-msg"), aMail = $(".cvw-mail"), aGmail = $(".cvw-gmail"), btCopia = $(".cvw-copia");
  const para = fim.dataset.email;
  function escrever() {
    const s = encodeURIComponent(fim.dataset.assunto), corpo = texto.value.trim();
    const c = corpo ? "&body=" + encodeURIComponent(corpo.replace(/\n/g, "\r\n")) : "";
    aMail.href = "mailto:" + para + "?subject=" + s + c;
    aGmail.href = "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(para) + "&su=" + s + c;
  }
  texto.addEventListener("input", escrever);
  fim.addEventListener("submit", (e) => e.preventDefault());
  escrever();
  btConversar.addEventListener("click", () => {
    if (fim.hidden) { return; }
    irPara(fim);
    /* no toque o foco abriria o teclado por cima do painel */
    if (matchMedia("(hover: hover)").matches) { texto.focus({ preventScroll: true }); }
  });

  const copiaBase = btCopia.textContent;
  let timerCopia = 0;
  btCopia.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(para); btCopia.textContent = btCopia.dataset.feito; }
    catch (err) { btCopia.textContent = para; return; }      // sem permissão: mostra o endereço
    clearTimeout(timerCopia);
    timerCopia = setTimeout(() => { btCopia.textContent = copiaBase; }, 2200);
  });

  /* a página de trás descansa enquanto o CV está por cima: a abertura animada
     do site disputaria o aparelho com ele */
  let timerDescanso = 0;
  function descansar(sim) {
    clearTimeout(timerDescanso);
    if (sim) { timerDescanso = setTimeout(() => document.documentElement.classList.add("coberta"), 340); }      // depois que a sala acabou de escurecer
    else { document.documentElement.classList.remove("coberta"); }
  }

  /* Ao voltar no histórico o navegador devolve a rolagem que guardou, e a que ele
     guardou é a da página travada: o topo. Em aparelho lento isso chegava depois
     de o CV fechar, e o site deslizava para o começo (dez/2026). Com o CV aberto,
     da rolagem cuida limpar(); o navegador volta a cuidar quando a volta acabou. */
  const segurar = (sim) => { try { history.scrollRestoration = sim ? "manual" : "auto"; } catch (err) {} };
  const soltar = () => setTimeout(() => { if (!document.querySelector("dialog[open]") && !(history.state && history.state.cv)) { segurar(false); } }, 400);

  /* ---------- abrir e fechar ---------- */
  function abrir(a) {
    abriuPor = a;
    /* position:fixed com top negativo: única trava de rolagem que segura o
       Safari do iPhone (mesma técnica da sala de projeção) */
    rolagem = window.pageYOffset || 0;
    const calha = window.innerWidth - document.documentElement.clientWidth;
    Object.assign(document.body.style, { position: "fixed", top: -rolagem + "px", left: "0", right: "0", width: "100%", paddingRight: calha > 0 ? calha + "px" : "" });
    caixa.showModal();
    descansar(true);
    palco.focus({ preventScroll: true });
    segurar(true);
    try { history.pushState({ cv: 1 }, ""); } catch (err) {}      // voltar do Android fecha
    /* tela baixa (celular deitado): a tira ficaria miúda, abre lendo */
    if (window.innerHeight < 480 && !lendo) { modo(true); }
    if (doc) { medir(); acender(); } else { carregar(a.href); }
    if (!lendo) {
      folhas.classList.add("is-chegando");
      setTimeout(() => folhas.classList.remove("is-chegando"), 1400);
    }
    if (typeof window.gtag === "function") { window.gtag("event", "abrir_cv"); }
    if (typeof window.fbq === "function") { window.fbq("track", "ViewContent", { content_name: "CV em PDF", content_type: "document" }); }
  }
  function fechar(viaVoltar) {
    if (!caixa.open || fechando) { return; }
    fechando = true;
    descansar(false);
    if (!viaVoltar && history.state && history.state.cv) { history.back(); }
    caixa.classList.add("is-fechando");
    setTimeout(() => { caixa.close(); limpar(); }, 180);
  }
  function limpar() {
    if (!abriuPor) { return; }
    fechando = false;
    descansar(false);
    caixa.classList.remove("is-fechando");
    parar();
    Object.assign(document.body.style, { position: "", top: "", left: "", right: "", width: "", paddingRight: "" });
    const h = document.documentElement.style, antes = h.scrollBehavior;
    h.scrollBehavior = "auto";
    window.scrollTo(0, rolagem);
    h.scrollBehavior = antes;
    abriuPor.focus({ preventScroll: true });
    abriuPor = null;
    soltar();
  }
  caixa.addEventListener("close", limpar);
  caixa.addEventListener("cancel", (e) => {
    e.preventDefault();
    if (lendo && window.innerHeight >= 480) { alternar(false); } else { fechar(); }
  });
  window.addEventListener("popstate", () => { fechar(true); soltar(); });
  $(".cvw-x").addEventListener("click", () => fechar());
  $(".cvw-x").addEventListener("pointerdown", () => descansar(false));      // o dedo já desceu: a página de trás se apronta
  $(".cvw-tentar").addEventListener("click", () => { palco.focus({ preventScroll: true }); carregar(abriuPor.href); });

  gatilhos.forEach((a) => {
    a.setAttribute("aria-haspopup", "dialog");
    ["pointerenter", "touchstart", "focus"].forEach((ev) => a.addEventListener(ev, () => { aquecer().catch(() => {}); }, { once: true, passive: true }));
    a.addEventListener("click", (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
      e.preventDefault();                 // o site.js vê isto e não conta como download
      if (!caixa.open) { abrir(a); }
    });
  });
}
