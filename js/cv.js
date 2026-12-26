/* RÉGIS REGI · portfólio — visualizador do CV
   O clique em "Baixar CV" abre o PDF aqui dentro, com download e contato ao
   lado. O <a href download> continua no HTML: sem JS, sem <dialog> ou com
   ctrl+clique, o link volta a baixar o arquivo, como sempre foi.

   POR QUE PDF.JS E NÃO <iframe src="cv.pdf">: no iPhone o iframe mostra só a
   primeira página e no Android não mostra nada. Aqui o desenho é igual em
   todo lugar. São ~550 KB comprimidos, baixados só no clique.

   O PDF é trocado sozinho pela Action do Drive. Nada aqui sabe quantas
   páginas ele tem, nem o tamanho delas: tudo sai do próprio arquivo.

   Módulo à parte de propósito: import() é erro de sintaxe em navegador muito
   antigo, e dentro do site.js derrubaria o site inteiro junto. Todo texto de
   interface mora no HTML, que é o que existe em duas línguas. */

const caixa = document.getElementById("cvw");
const gatilhos = document.querySelectorAll("a[data-cv]");
if (caixa && typeof caixa.showModal === "function") { armar(); }

function armar() {
  const $ = (s) => caixa.querySelector(s);
  const palco = $(".cvw-palco"), folhas = $(".cvw-folhas"), aviso = $(".cvw-aviso");
  const falha = $(".cvw-falha"), conta = $(".cvw-conta"), ficha = $(".cvw-ficha");
  const lado = $(".cvw-lado"), btContato = $(".cvw-abre-contato");
  const btMenos = $(".cvw-menos"), btMais = $(".cvw-mais"), elZoom = $(".cvw-zoom-n");

  const ZOOMS = [1, 1.25, 1.5, 2, 3];
  const LARGURA_MAX = 900;          // folha em 100%: largura confortável de leitura
  const PIXELS_MAX = 12e6;          // teto por canvas; acima disso o iPhone apaga a folha

  let pdfjs = null, doc = null, carregando = null, paginas = [], olheiro = null;
  let zoom = 0, atual = 0, larguraVista = 0;
  let abriuPor = null, rolagem = 0, fechando = false, timerMedida = 0;

  /* ---------- PDF ---------- */
  function carregar(url) {
    if (doc) { return Promise.resolve(); }
    if (carregando) { return carregando; }
    falha.hidden = true;
    aviso.hidden = false;
    aviso.textContent = aviso.dataset.texto;
    carregando = (async () => {
      const base = new URL("./pdfjs/", import.meta.url);
      pdfjs = await import(new URL("pdf.min.mjs", base).href);
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdf.worker.min.mjs", base).href;
      const tarefa = pdfjs.getDocument({ url });
      tarefa.onProgress = (p) => {
        if (p.total) { aviso.textContent = aviso.dataset.texto + " " + Math.min(99, Math.round(p.loaded / p.total * 100)) + "%"; }
      };
      const novo = await tarefa.promise;
      const lista = await Promise.all(Array.from({ length: novo.numPages }, (_, i) => novo.getPage(i + 1)));
      const info = await novo.getDownloadInfo();
      doc = novo;
      montar(lista);
      const mb = (info.length / 1048576).toLocaleString(document.documentElement.lang, { maximumFractionDigits: 1, minimumFractionDigits: 1 });
      ficha.textContent = "PDF · " + lista.length + " " + ficha.dataset.paginas + " · " + mb + " MB";
      aviso.hidden = true;
    })().catch((err) => {
      console.warn("CV: não deu para mostrar o PDF", err);
      aviso.hidden = true;
      falha.hidden = false;
    }).finally(() => { carregando = null; });
    return carregando;
  }

  function montar(lista) {
    folhas.textContent = "";
    paginas = lista.map((pg, i) => {
      const el = document.createElement("div");
      el.className = "cvw-folha";
      el.setAttribute("role", "group");
      el.setAttribute("aria-label", folhas.dataset.pagina + " " + (i + 1));
      folhas.appendChild(el);
      return { pg, el, base: pg.getViewport({ scale: 1 }), escala: 0, feita: 0, tarefa: null, vez: 0 };
    });
    medir(false);
    /* só as folhas perto da tela ficam desenhadas: 16 folhas em alta ao mesmo
       tempo estouram a memória do celular */
    if (olheiro) { olheiro.disconnect(); }
    olheiro = new IntersectionObserver((es) => es.forEach((e) => {
      const p = paginas.find((x) => x.el === e.target);
      if (!p) { return; }
      p.perto = e.isIntersecting;
      if (p.perto) { desenhar(p); } else { apagar(p); }
    }), { root: palco, rootMargin: "120% 0px" });
    paginas.forEach((p) => olheiro.observe(p.el));
    contar();
  }

  /* tamanho das folhas; devolve a rolagem para o mesmo ponto da leitura */
  function medir(manter) {
    if (!paginas.length || !palco.clientWidth) { return; }
    const cs = getComputedStyle(palco);
    const util = palco.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const alvo = Math.min(util, LARGURA_MAX) * ZOOMS[zoom];
    const p0 = paginas[atual];
    const fy = manter ? (palco.scrollTop - p0.el.offsetTop) / (p0.el.offsetHeight || 1) : 0;
    const fx = manter ? (palco.scrollLeft + palco.clientWidth / 2) / palco.scrollWidth : .5;
    larguraVista = palco.clientWidth;
    paginas.forEach((p) => {
      p.escala = alvo / p.base.width;
      p.el.style.width = alvo + "px";
      p.el.style.height = p.base.height * p.escala + "px";
      p.el.style.setProperty("--total-scale-factor", p.escala);
    });
    if (manter) { palco.scrollTop = p0.el.offsetTop + fy * p0.el.offsetHeight; }
    palco.scrollLeft = fx * palco.scrollWidth - palco.clientWidth / 2;
    paginas.forEach((p) => { if (p.perto) { desenhar(p); } });
    elZoom.textContent = Math.round(ZOOMS[zoom] * 100) + "%";
    btMenos.disabled = zoom === 0;
    btMais.disabled = zoom === ZOOMS.length - 1;
  }

  async function desenhar(p) {
    if (p.feita === p.escala) { return; }
    if (p.tarefa) { p.tarefa.cancel(); }
    const vez = ++p.vez, escala = p.escala;
    const dpr = Math.max(window.devicePixelRatio || 1, 1.5);
    const area = p.base.width * p.base.height * escala * escala;
    const nitidez = Math.min(dpr, Math.sqrt(PIXELS_MAX / area));
    const canvas = document.createElement("canvas");
    const vista = p.pg.getViewport({ scale: escala * nitidez });
    canvas.width = Math.floor(vista.width);
    canvas.height = Math.floor(vista.height);
    canvas.setAttribute("aria-hidden", "true");
    try {
      p.tarefa = p.pg.render({ canvas, viewport: vista });
      await p.tarefa.promise;
      if (vez !== p.vez) { return; }
      const velho = p.el.querySelector("canvas");
      if (velho) { velho.replaceWith(canvas); } else { p.el.prepend(canvas); }
      p.feita = escala;
      p.el.classList.add("is-pronta");
      if (!p.camadas) { p.camadas = true; await camadas(p); }
    } catch (err) {
      if (err && err.name !== "RenderingCancelledException") { console.warn("CV: página não desenhou", err); }
    }
  }
  function apagar(p) {
    p.vez++;
    if (p.tarefa) { p.tarefa.cancel(); p.tarefa = null; }
    const c = p.el.querySelector("canvas");
    if (c) { c.width = c.height = 0; c.remove(); }
    p.feita = 0;
    p.el.classList.remove("is-pronta");
  }

  /* texto selecionável (e lido por leitor de tela) e links clicáveis por cima
     do desenho. Tudo em % ou pela escala do CSS: o zoom não refaz nada. */
  async function camadas(p) {
    const vista = p.pg.getViewport({ scale: p.escala });
    const texto = document.createElement("div");
    texto.className = "textLayer";
    p.el.appendChild(texto);
    await new pdfjs.TextLayer({ textContentSource: p.pg.streamTextContent(), container: texto, viewport: vista }).render();
    for (const n of await p.pg.getAnnotations()) {
      if (n.subtype !== "Link" || !n.url || !/^(https?|mailto):/i.test(n.url)) { continue; }
      const [x1, y1] = p.base.convertToViewportPoint(n.rect[0], n.rect[1]);
      const [x2, y2] = p.base.convertToViewportPoint(n.rect[2], n.rect[3]);
      const a = document.createElement("a");
      a.className = "cvw-link";
      a.href = n.url;
      if (!/^mailto:/i.test(n.url)) { a.target = "_blank"; a.rel = "noopener"; }
      a.setAttribute("aria-label", n.url.replace(/^(https?:\/\/(www\.)?|mailto:)/i, ""));
      a.style.left = Math.min(x1, x2) / p.base.width * 100 + "%";
      a.style.top = Math.min(y1, y2) / p.base.height * 100 + "%";
      a.style.width = Math.abs(x2 - x1) / p.base.width * 100 + "%";
      a.style.height = Math.abs(y2 - y1) / p.base.height * 100 + "%";
      p.el.appendChild(a);
    }
  }

  function contar() {
    if (!paginas.length) { return; }
    const meio = palco.scrollTop + palco.clientHeight * .4;
    let i = 0;
    while (i < paginas.length - 1 && paginas[i + 1].el.offsetTop <= meio) { i++; }
    /* última folha mais baixa que a tela: no fim da rolagem é ela que conta */
    if (palco.scrollTop > 0 && palco.scrollTop + palco.clientHeight >= palco.scrollHeight - 2) { i = paginas.length - 1; }
    atual = i;
    const dois = (n) => (n < 10 ? "0" : "") + n;
    conta.textContent = dois(i + 1) + " / " + dois(paginas.length);
  }
  palco.addEventListener("scroll", contar, { passive: true });
  function mudarZoom(d) {
    const n = Math.max(0, Math.min(ZOOMS.length - 1, zoom + d));
    if (n !== zoom && paginas.length) { zoom = n; medir(true); }
  }
  btMenos.addEventListener("click", () => mudarZoom(-1));
  btMais.addEventListener("click", () => mudarZoom(1));
  new ResizeObserver(() => {
    if (!caixa.open || palco.clientWidth === larguraVista) { return; }
    clearTimeout(timerMedida);
    timerMedida = setTimeout(() => medir(true), 80);
  }).observe(palco);

  /* ---------- contato ----------
     O site não tem servidor: a mensagem é montada aqui e sai pelo e-mail de
     quem escreve. Os dois botões são links de verdade, refeitos a cada tecla;
     quem não tem programa de e-mail usa o do Gmail ou copia o endereço. */
  const nome = $("#cvw-nome"), texto = $("#cvw-msg");
  const aMail = $(".cvw-mail"), aGmail = $(".cvw-gmail"), btCopia = $(".cvw-copia");
  const para = btCopia.dataset.email;
  function escrever() {
    const quem = nome.value.trim();
    const assunto = lado.dataset.assunto + (quem ? " · " + quem : "");
    const corpo = texto.value.trim() + (quem ? "\n\n" + quem : "");
    const s = encodeURIComponent(assunto), c = encodeURIComponent(corpo.replace(/\n/g, "\r\n"));
    aMail.href = "mailto:" + para + "?subject=" + s + (corpo ? "&body=" + c : "");
    aGmail.href = "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(para) + "&su=" + s + (corpo ? "&body=" + c : "");
  }
  nome.addEventListener("input", escrever);
  texto.addEventListener("input", escrever);
  $(".cvw-form").addEventListener("submit", (e) => { e.preventDefault(); aMail.click(); });
  escrever();

  const rotulo = btCopia.querySelector(".cvw-copia-rot"), rotuloBase = rotulo.textContent;
  let timerCopia = 0;
  btCopia.addEventListener("click", async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(para); }
    catch (err) {
      /* sem permissão de área de transferência: deixa o endereço selecionado */
      ok = false;
      getSelection().selectAllChildren(btCopia.querySelector(".cvw-end"));
    }
    if (!ok) { return; }
    rotulo.textContent = btCopia.dataset.feito;
    clearTimeout(timerCopia);
    timerCopia = setTimeout(() => { rotulo.textContent = rotuloBase; }, 2200);
  });

  /* celular: o contato é uma gaveta por cima do PDF */
  function gaveta(abrir) {
    lado.classList.toggle("is-aberta", abrir);
    btContato.setAttribute("aria-expanded", String(abrir));
    if (abrir) { lado.focus({ preventScroll: true }); }
  }
  btContato.addEventListener("click", () => gaveta(!lado.classList.contains("is-aberta")));
  $(".cvw-lado-x").addEventListener("click", () => { gaveta(false); btContato.focus(); });

  /* ---------- abrir e fechar ---------- */
  function abrir(a) {
    abriuPor = a;
    /* position:fixed com top negativo: única trava de rolagem que segura o
       Safari do iPhone (mesma técnica da sala de projeção) */
    rolagem = window.pageYOffset || 0;
    const barra = window.innerWidth - document.documentElement.clientWidth;
    Object.assign(document.body.style, { position: "fixed", top: -rolagem + "px", left: "0", right: "0", width: "100%", paddingRight: barra > 0 ? barra + "px" : "" });
    caixa.showModal();
    palco.focus({ preventScroll: true });
    try { history.pushState({ cv: 1 }, ""); } catch (err) {}      // voltar do Android fecha
    if (doc) { medir(true); } else { carregar(a.href); }
    if (typeof window.gtag === "function") { window.gtag("event", "abrir_cv"); }
    if (typeof window.fbq === "function") { window.fbq("track", "ViewContent", { content_name: "CV em PDF", content_type: "document" }); }
  }
  function fechar(viaVoltar) {
    if (!caixa.open || fechando) { return; }
    fechando = true;
    if (!viaVoltar && history.state && history.state.cv) { history.back(); }
    caixa.classList.add("is-fechando");
    setTimeout(() => { caixa.close(); limpar(); }, 180);
  }
  function limpar() {
    if (!abriuPor) { return; }
    fechando = false;
    caixa.classList.remove("is-fechando");
    gaveta(false);
    Object.assign(document.body.style, { position: "", top: "", left: "", right: "", width: "", paddingRight: "" });
    const h = document.documentElement.style, antes = h.scrollBehavior;
    h.scrollBehavior = "auto";
    window.scrollTo(0, rolagem);
    h.scrollBehavior = antes;
    abriuPor.focus({ preventScroll: true });
    abriuPor = null;
  }
  caixa.addEventListener("close", limpar);
  caixa.addEventListener("cancel", (e) => {
    e.preventDefault();
    if (lado.classList.contains("is-aberta")) { gaveta(false); btContato.focus(); } else { fechar(); }
  });
  window.addEventListener("popstate", () => fechar(true));
  $(".cvw-x").addEventListener("click", () => fechar());
  $(".cvw-tentar").addEventListener("click", () => carregar(abriuPor.href));

  gatilhos.forEach((a) => {
    a.setAttribute("aria-haspopup", "dialog");
    a.addEventListener("click", (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
      e.preventDefault();                 // o site.js vê isto e não conta como download
      if (!caixa.open) { abrir(a); }
    });
  });
}
