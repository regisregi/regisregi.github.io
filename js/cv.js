/* RÉGIS REGI · portfólio — visualizador do CV
   O clique em "Baixar CV" abre o PDF aqui dentro. Dois modos:
     tira     páginas inteiras lado a lado, correndo na horizontal
     leitura  clique numa página: a lista vira coluna, em tamanho de texto
   A tira termina no contato. O <a href download> continua no HTML: sem JS,
   sem <dialog> ou com ctrl+clique, o link volta a baixar o arquivo.

   POR QUE PDF.JS E NÃO <iframe src="cv.pdf">: no iPhone o iframe mostra só a
   primeira página e no Android não mostra nada. São ~550 KB comprimidos,
   baixados só no clique.

   O PDF é trocado sozinho pela Action do Drive. Nada aqui sabe quantas
   páginas ele tem, nem os títulos: tudo sai do próprio arquivo.

   Módulo à parte de propósito: import() é erro de sintaxe em navegador muito
   antigo, e dentro do site.js derrubaria o site inteiro junto. Todo texto de
   interface mora no HTML, que é o que existe em duas línguas. */

const caixa = document.getElementById("cvw");
const gatilhos = document.querySelectorAll("a[data-cv]");
if (caixa && typeof caixa.showModal === "function") { armar(); }

function armar() {
  const $ = (s) => caixa.querySelector(s);
  const palco = $(".cvw-palco"), folhas = $(".cvw-folhas"), aviso = $(".cvw-aviso"), falha = $(".cvw-falha");
  const conta = $(".cvw-conta"), elNome = $(".cvw-nome"), dica = $(".cvw-dica");
  const btAnt = $(".cvw-ant"), btProx = $(".cvw-prox"), btVoltar = $(".cvw-voltar"), fim = $(".cvw-fim");

  const PIXELS_MAX = 12e6;          // teto por canvas; acima disso o iPhone apaga a folha

  let pdfjs = null, doc = null, carregando = null, paginas = [], olheiro = null;
  let lendo = false, atual = 0, vista = "";
  let abriuPor = null, rolagem = 0, fechando = false, timerMedida = 0;

  /* ---------- PDF ---------- */
  function carregar(url) {
    if (doc || carregando) { return; }
    falha.hidden = true;
    fim.hidden = true;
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
      doc = novo;
      montar(lista);
    })().catch((err) => {
      console.warn("CV: não deu para mostrar o PDF", err);
      falha.hidden = false;
    }).finally(() => { carregando = null; aviso.hidden = true; fim.hidden = false; medir(); });
  }

  function montar(lista) {
    paginas = lista.map((pg, i) => {
      const el = document.createElement("div");
      el.className = "cvw-folha";
      el.style.setProperty("--i", Math.min(i, 6));
      el.setAttribute("role", "group");
      el.setAttribute("aria-label", folhas.dataset.pagina + " " + (i + 1));
      folhas.insertBefore(el, fim);
      const p = { pg, el, base: pg.getViewport({ scale: 1 }), escala: 0, feita: 0, tarefa: null, vez: 0, nome: "" };
      el.addEventListener("click", (e) => {
        if (e.target.closest("a") || (lendo && String(getSelection()))) { return; }
        const r = el.getBoundingClientRect();
        alternar(!lendo, p, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      });
      batizar(p);
      return p;
    });
    folhas.classList.add("is-chegando");
    setTimeout(() => folhas.classList.remove("is-chegando"), 1500);
    /* só as folhas perto da tela ficam desenhadas: todas em alta ao mesmo
       tempo estouram a memória do celular */
    olheiro = new IntersectionObserver((es) => es.forEach((e) => {
      const p = paginas.find((x) => x.el === e.target);
      p.perto = e.isIntersecting;
      if (p.perto) { desenhar(p); } else { apagar(p); }
    }), { root: palco, rootMargin: "100%" });
    paginas.forEach((p) => olheiro.observe(p.el));
  }

  /* o título da página é o texto de corpo maior dela. Página com dois
     trabalhos tem dois títulos do mesmo corpo: saem os dois. */
  async function batizar(p) {
    try {
      const itens = (await p.pg.getTextContent()).items.filter((t) => t.str && t.str.trim() && !/^[\d\s+./·]+$/.test(t.str));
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
      if (nome.length <= 70) { p.nome = nome; p.el.setAttribute("aria-label", p.el.getAttribute("aria-label") + ": " + nome); }
    } catch (err) { /* sem título, fica só o número */ }
    contar();
  }

  /* tamanho das folhas nos dois modos */
  function medir() {
    const W = palco.clientWidth, H = palco.clientHeight;
    if (!W) { return; }
    vista = W + "x" + H;
    const estreita = W <= 640;
    const ref = paginas.length ? paginas[0].base : { width: 595, height: 842 };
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
      if (p.perto) { desenhar(p); }
    });
    const altura = larg * ref.height / ref.width;
    fim.style.setProperty("--cvw-fim-a", lendo ? "auto" : (estreita ? H : altura) + "px");
    fim.style.setProperty("--cvw-fim-l", (lendo ? (estreita ? W : larg) : estreita ? W * .88 : Math.max(altura * .74, 380)) + "px");
    contar();
  }

  /* passa da tira para a leitura e volta. A página clicada cresce do lugar
     em que estava, para ninguém perder onde está. */
  function alternar(ler, p, fx, fy) {
    p = p || paginas[Math.min(atual, paginas.length - 1)];
    if (!p) { return; }
    const de = p.el.getBoundingClientRect();
    lendo = ler;
    caixa.classList.toggle("is-lendo", ler);
    folhas.classList.remove("is-chegando");
    btVoltar.hidden = !ler;
    dica.hidden = ler;
    parar();
    medir();
    if (ler) {
      const alto = p.el.offsetHeight;
      /* clicar no alto da página abre do começo; mais embaixo, centra no ponto */
      palco.scrollTop = p.el.offsetTop - 8 + (fy > .35 ? Math.max(0, fy * alto - palco.clientHeight / 2) : 0);
      /* no celular a página tem duas telas de largura: abre na metade tocada */
      palco.scrollLeft = fx > .5 ? palco.scrollWidth : 0;
    } else {
      palco.scrollTop = 0;
      palco.scrollLeft = posicao(p.el);
    }
    const para = p.el.getBoundingClientRect();
    if (de.width && p.el.animate) {
      p.el.style.zIndex = 3;
      p.el.animate([
        { transformOrigin: "0 0", transform: `translate(${de.left - para.left}px, ${de.top - para.top}px) scale(${de.width / para.width})` },
        { transformOrigin: "0 0", transform: "none" },
      ], { duration: 420, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }).onfinish = () => { p.el.style.zIndex = ""; };
    }
    contar();
    palco.focus({ preventScroll: true });
  }

  async function desenhar(p) {
    if (p.feita === p.escala || p.fazendo === p.escala) { return; }
    if (p.tarefa) { p.tarefa.cancel(); }
    const vez = ++p.vez, escala = p.fazendo = p.escala;
    const dpr = Math.max(window.devicePixelRatio || 1, 1.5);
    const area = p.base.width * p.base.height * escala * escala;
    const nitidez = Math.min(dpr, Math.sqrt(PIXELS_MAX / area));
    const canvas = document.createElement("canvas");
    const v = p.pg.getViewport({ scale: escala * nitidez });
    canvas.width = Math.floor(v.width);
    canvas.height = Math.floor(v.height);
    canvas.setAttribute("aria-hidden", "true");
    try {
      p.tarefa = p.pg.render({ canvas, viewport: v });
      await p.tarefa.promise;
      if (vez !== p.vez) { return; }
      const velho = p.el.querySelector("canvas");
      if (velho) { velho.replaceWith(canvas); } else { p.el.prepend(canvas); }
      p.feita = escala;
      p.el.classList.add("is-pronta");
      if (!p.camadas) { p.camadas = true; await camadas(p); }
    } catch (err) {
      if (err && err.name !== "RenderingCancelledException") { console.warn("CV: página não desenhou", err); }
    } finally {
      if (vez === p.vez) { p.fazendo = 0; }
    }
  }
  function apagar(p) {
    p.vez++;
    p.fazendo = 0;
    if (p.tarefa) { p.tarefa.cancel(); p.tarefa = null; }
    const c = p.el.querySelector("canvas");
    if (c) { c.width = c.height = 0; c.remove(); }
    p.feita = 0;
    p.el.classList.remove("is-pronta");
  }

  /* texto selecionável (e lido por leitor de tela) e links do PDF por cima do
     desenho, inclusive os internos (índice). Tudo em % ou pela escala do CSS:
     mudar de modo não refaz nada. */
  async function camadas(p) {
    const texto = document.createElement("div");
    texto.className = "textLayer";
    p.el.appendChild(texto);
    await new pdfjs.TextLayer({ textContentSource: p.pg.streamTextContent(), container: texto, viewport: p.pg.getViewport({ scale: p.escala }) }).render();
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
        const alvo = await destino(n.dest);
        if (!alvo) { continue; }
        a.href = "#cvw";
        a.setAttribute("aria-label", alvo.el.getAttribute("aria-label"));
        a.addEventListener("click", (e) => { e.preventDefault(); irPara(alvo.el); });
      }
      a.style.left = Math.min(x1, x2) / p.base.width * 100 + "%";
      a.style.top = Math.min(y1, y2) / p.base.height * 100 + "%";
      a.style.width = Math.abs(x2 - x1) / p.base.width * 100 + "%";
      a.style.height = Math.abs(y2 - y1) / p.base.height * 100 + "%";
      p.el.appendChild(a);
    }
  }
  async function destino(d) {
    try {
      const x = typeof d === "string" ? await doc.getDestination(d) : d;
      return paginas[typeof x[0] === "number" ? x[0] : await doc.getPageIndex(x[0])];
    } catch (err) { return null; }
  }

  /* ---------- andar pela tira ---------- */
  const itens = () => paginas.map((p) => p.el).concat(fim);
  /* rolagem em que o item fica no lugar: na tela larga encosta na margem
     esquerda, no celular fica centrado; na leitura, no alto */
  function posicao(el) {
    if (lendo) { return el.offsetTop - 8; }
    const max = palco.scrollWidth - palco.clientWidth;
    const folga = palco.clientWidth <= 640 ? (palco.clientWidth - el.offsetWidth) / 2 : parseFloat(getComputedStyle(folhas).paddingLeft);
    return Math.max(0, Math.min(max, el.offsetLeft - folga));
  }
  function irPara(el) {
    parar();
    palco.scrollTo({ [lendo ? "top" : "left"]: posicao(el), behavior: "smooth" });
  }
  function andar(d) {
    const agora = lendo ? palco.scrollTop : palco.scrollLeft;
    const lista = itens();
    const alvo = d > 0 ? lista.find((el) => posicao(el) > agora + 12) : lista.reverse().find((el) => posicao(el) < agora - 12);
    if (alvo) { irPara(alvo); }
  }
  btAnt.addEventListener("click", () => andar(-1));
  btProx.addEventListener("click", () => andar(1));

  function contar() {
    if (!paginas.length) { return; }
    const pos = lendo ? palco.scrollTop : palco.scrollLeft;
    const max = lendo ? palco.scrollHeight - palco.clientHeight : palco.scrollWidth - palco.clientWidth;
    const lista = itens();
    const noFim = pos >= max - 4 && max > 0;
    let i = lista.findIndex((el) => (lendo ? el.offsetTop + el.offsetHeight - pos - palco.clientHeight * .4 : el.offsetLeft + el.offsetWidth * .6 - pos) > 0);
    if (noFim || i < 0) { i = lista.length - 1; }
    atual = i;
    const p = paginas[i];
    elNome.textContent = p ? p.nome : "";
    conta.textContent = p ? (i + 1) + " / " + paginas.length : "";
    btAnt.disabled = pos <= 4;
    btProx.disabled = noFim;
  }
  palco.addEventListener("scroll", contar, { passive: true });

  /* a roda do mouse anda a tira de lado, com inércia curta. Trackpad que já
     rola de lado e a leitura ficam com o comportamento do navegador. */
  let meta = null, quadro = 0;
  function parar() { cancelAnimationFrame(quadro); quadro = 0; meta = null; }
  function passo() {
    const falta = meta - palco.scrollLeft;
    if (Math.abs(falta) < 1.5) { parar(); return; }
    palco.scrollLeft += falta * .18 + Math.sign(falta) * .5;
    quadro = requestAnimationFrame(passo);
  }
  palco.addEventListener("wheel", (e) => {
    if (lendo || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { parar(); return; }
    const t = e.target.closest("textarea, .cvw-fim");
    if (t && t.scrollHeight > t.clientHeight + 1) { return; }
    e.preventDefault();
    const max = palco.scrollWidth - palco.clientWidth;
    const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
    meta = Math.max(0, Math.min(max, (meta === null ? palco.scrollLeft : meta) + d * 1.4));
    if (!quadro) { quadro = requestAnimationFrame(passo); }
  }, { passive: false });
  caixa.addEventListener("keydown", (e) => {
    if (e.target.matches("textarea") || e.altKey || e.ctrlKey || e.metaKey) { return; }
    if (e.key === "ArrowRight" || (!lendo && e.key === "PageDown")) { e.preventDefault(); andar(1); }
    else if (e.key === "ArrowLeft" || (!lendo && e.key === "PageUp")) { e.preventDefault(); andar(-1); }
    else if (e.key === "Home") { e.preventDefault(); irPara(itens()[0]); }
    else if (e.key === "End") { e.preventDefault(); irPara(fim); }
    else if (e.key === "Enter" && e.target === palco) { alternar(!lendo); }
  });
  btVoltar.addEventListener("click", () => alternar(false));
  new ResizeObserver(() => {
    if (!caixa.open || palco.clientWidth + "x" + palco.clientHeight === vista) { return; }
    clearTimeout(timerMedida);
    timerMedida = setTimeout(() => {
      /* teclado do celular encolhe a tela: não mexer em quem está escrevendo */
      if (document.activeElement === texto) { return; }
      const el = itens()[atual];
      medir();
      palco[lendo ? "scrollTop" : "scrollLeft"] = posicao(el);
    }, 80);
  }).observe(palco);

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
  $(".cvw-conversar").addEventListener("click", () => {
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
    /* tela baixa (celular deitado): a tira ficaria miúda, abre lendo */
    if (doc) { medir(); } else { carregar(a.href); }
    if (window.innerHeight < 480 && !lendo) { lendo = true; caixa.classList.add("is-lendo"); btVoltar.hidden = false; dica.hidden = true; medir(); }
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
    parar();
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
    if (lendo && window.innerHeight >= 480) { alternar(false); } else { fechar(); }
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
