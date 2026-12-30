/* RÉGIS REGI · portfólio — telas de IA (Competências)
   A gestão abre o bloco com o painel de coordenação, e cada etapa da pós tem
   uma tela. Todas mostram, em três tempos, o que o texto ao lado diz: a ENTRADA como ela chega, a IA
   PREPARANDO (violeta) e uma PESSOA DECIDINDO (branco, com o cursor). É a
   regra "Critério" do método em movimento: a IA sugere, a decisão é de gente.

   O HTML já traz cada tela no estado final. Este arquivo só volta a cena ao
   começo e a toca de novo; ao terminar (ou ao ser interrompida) o HTML final
   é reposto como veio. Sem JS, a tela fica parada no resultado.

   Uma tela por vez, e só as que estão à vista: no computador elas se revezam
   na ordem do fluxo; no celular toca a que está na tela. O mouse sobre uma
   etapa (ou o toque na tela) pede a vez. "Pausar animações" para tudo.

   Texto nunca fica por cima de texto: quando um texto vira outro, é o mesmo
   elemento que troca de conteúdo, letra a letra. Cursor e varredura são
   caixas sem texto. O texto das cenas mora no HTML, nas duas línguas.

   Módulo à parte, como o cv.js: se algo aqui falhar, o resto do site segue. */

const telas = [...document.querySelectorAll(".ia-tela")];
if (telas.length && "IntersectionObserver" in window) { armar(); }

function armar() {
  const PAROU = {};                 // sinal: a execução foi cortada antes do fim
  const fim = new Map();            // tela -> HTML da cena no estado final
  const aVista = new Set();
  const botoes = [...document.querySelectorAll(".ia-pausa")];   // um em cada capítulo animado, um estado só
  const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
  let atual = null;                 // { tela, ex } da cena que está tocando
  let pedida = null;                // tela que alguém pediu com o mouse ou o toque
  let rodando = false, pausado = false, soneca = null, ultima = -1;

  for (const t of telas) {
    fim.set(t, t.querySelector(".ia-cena").innerHTML);
    const varre = document.createElement("span");
    varre.className = "ia-varre";
    varre.appendChild(document.createElement("i"));
    const cursor = document.createElement("span");
    cursor.className = "ia-cursor";
    t.append(varre, cursor);
  }

  /* ---------- uma execução: esperas que podem ser cortadas ---------- */
  function execucao() {
    const pend = new Set();
    const ex = {
      viva: true,
      espera(ms) {
        return new Promise((ok, nao) => {
          if (!ex.viva) { nao(PAROU); return; }
          const p = { nao, t: setTimeout(() => { pend.delete(p); ok(); }, ms) };
          pend.add(p);
        });
      },
      para() {
        if (!ex.viva) { return; }
        ex.viva = false;
        for (const p of pend) { clearTimeout(p.t); p.nao(PAROU); }
        pend.clear();
      }
    };
    return ex;
  }

  /* ---------- o que uma cena tem à mão ---------- */
  function caixa(tela, ex) {
    const cena = tela.querySelector(".ia-cena"), cursor = tela.querySelector(".ia-cursor");
    let cx = 0, cy = 0, aceso = false;
    const poe = (x, y) => { cx = x; cy = y; cursor.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)"; };
    return {
      espera: ex.espera,
      um: (s) => cena.querySelector(s),
      todos: (s) => [...cena.querySelectorAll(s)],
      fase(n) { tela.dataset.fase = n; },
      /* a IA passa pelo material */
      varre(ms) {
        tela.style.setProperty("--varre", ms + "ms");
        tela.classList.remove("varrendo"); void tela.offsetWidth; tela.classList.add("varrendo");
      },
      async digita(el, txt, cada) {
        for (let i = 1; i <= txt.length; i++) { el.textContent = txt.slice(0, i); await ex.espera(cada || 34); }
      },
      /* o texto novo passa por cima do velho, da esquerda para a direita */
      async troca(el, txt, cada) {
        const de = el.textContent, n = Math.max(de.length, txt.length);
        for (let i = 1; i <= n; i++) { el.textContent = txt.slice(0, i) + de.slice(i); await ex.espera(cada || 26); }
        el.textContent = txt;
      },
      async revela(palavras, cada) {
        for (const p of palavras) { p.classList.add("dita"); await ex.espera(cada || 64); }
      },
      /* a pessoa: o cursor entra pelo pé da tela e vai até o alvo */
      async aponta(alvo, fx, fy) {
        /* alvo que quebra de linha: mira a primeira linha, não o meio do bloco */
        const linhas = alvo.getClientRects(), t = tela.getBoundingClientRect();
        const a = linhas.length > 1 ? linhas[0] : alvo.getBoundingClientRect();
        const x = a.left - t.left - tela.clientLeft + a.width * (fx == null ? .5 : fx);
        const y = a.top - t.top - tela.clientTop + a.height * (fy == null ? .6 : fy);
        if (!aceso) {
          cursor.style.transition = "none"; poe(t.width * .8, t.height + 4);
          void cursor.offsetWidth; cursor.style.transition = ""; cursor.style.opacity = "1"; aceso = true;
        }
        poe(x, y);
        await ex.espera(700);
      },
      async arrasta(dx, ms) { poe(cx + dx, cy); await ex.espera(ms || 700); },
      async clica() {
        cursor.classList.remove("toque"); void cursor.offsetWidth;
        cursor.classList.add("aperta", "toque");
        await ex.espera(150);
        cursor.classList.remove("aperta");
        await ex.espera(130);
      },
      segura() { cursor.classList.add("aperta"); },
      solta() { cursor.classList.remove("aperta"); },
      sai() { cursor.style.opacity = "0"; aceso = false; }
    };
  }

  /* cada palavra num span, com o lugar já reservado (nada anda ao aparecer);
     um elemento no meio da frase conta como uma palavra só */
  function fatia(el) {
    const ps = [];
    for (const no of [...el.childNodes]) {
      if (no.nodeType === 1) { no.classList.add("ia-p"); ps.push(no); continue; }
      if (no.nodeType !== 3) { continue; }
      const pedaco = document.createDocumentFragment();
      for (const parte of no.textContent.split(/(\s+)/)) {
        if (!parte) { continue; }
        if (/^\s+$/.test(parte)) { pedaco.appendChild(document.createTextNode(parte)); continue; }
        const s = document.createElement("span");
        s.className = "ia-p"; s.textContent = parte;
        pedaco.appendChild(s); ps.push(s);
      }
      el.replaceChild(pedaco, no);
    }
    return ps;
  }

  /* ---------- as cenas ---------- */
  const CENAS = {
    /* 1. nomes soltos viram nome padrão, cada um na sua pasta; nada se move
          sem simulação e sem alguém mandar executar */
    async ingest(f) {
      const linhas = f.todos(".ia-arq"), nota = f.um(".ia-nota"), visto = nota.querySelector(".ia-v"), texto = nota.querySelector("span");
      const feito = texto.textContent;
      for (const l of linhas) {
        const n = l.querySelector(".ia-nome");
        n.dataset.para = n.textContent; n.textContent = n.dataset.de; l.dataset.e = "bruto";
      }
      visto.classList.add("ia-some"); texto.textContent = ""; nota.classList.remove("ia-humano");
      f.fase(1); await f.espera(1300);

      f.fase(2); f.varre(1700);
      await Promise.all(linhas.map(async (l, i) => {
        await f.espera(250 + i * 420);
        l.dataset.e = "novo";
        await f.troca(l.querySelector(".ia-nome"), l.querySelector(".ia-nome").dataset.para);
        l.dataset.e = "pasta";
      }));
      await f.espera(250);
      nota.classList.add("nova");
      await f.digita(texto, nota.dataset.sim, 24);
      const bt = document.createElement("span");
      bt.className = "ia-botao"; bt.textContent = nota.dataset.botao;
      nota.parentNode.appendChild(bt);
      await f.espera(500);

      f.fase(3);
      await f.aponta(bt, .5, .55); await f.clica();
      bt.classList.add("apertado");
      await f.espera(260);
      for (const l of linhas) { delete l.dataset.e; await f.espera(170); }
      bt.remove(); nota.classList.remove("nova"); nota.classList.add("ia-humano");
      visto.classList.remove("ia-some"); texto.textContent = feito;
      f.sai();
      await f.espera(500);
    },

    /* 2. o arquivo toca, a fala vira texto e ganha tema e tom; a pessoa
          busca um trecho e escolhe a fala */
    async decupagem(f) {
      const busca = f.um(".ia-busca"), termo = f.um(".ia-termo"), achou = f.um(".ia-achou");
      const fala = f.um(".ia-fala"), achada = f.um(".ia-achada"), tags = f.todos(".ia-tags span");
      const consulta = termo.textContent, quantas = achou.textContent;
      const palavras = [];
      for (const s of [...fala.children]) { palavras.push(...fatia(s)); }
      busca.classList.add("fonte"); termo.textContent = busca.dataset.fonte; achou.textContent = "";
      fala.classList.add("crua");
      for (const t of tags) { t.classList.add("ia-oculto"); }
      f.fase(1); await f.espera(1400);

      f.fase(2);
      await f.revela(palavras, 68);
      await f.espera(300);
      for (const t of tags) { t.classList.remove("ia-oculto"); await f.espera(300); }
      await f.espera(500);

      f.fase(3);
      await f.aponta(termo, .12, .6); await f.clica();
      busca.classList.remove("fonte"); busca.classList.add("ativa"); termo.textContent = "";
      await f.digita(termo, consulta, 58);
      achada.classList.add("acesa"); achou.textContent = quantas;
      await f.espera(450);
      await f.aponta(achada, .45, .75); await f.clica();
      fala.classList.remove("crua"); busca.classList.remove("ativa");
      f.sai();
      await f.espera(500);
    },

    /* 3. os takes soltos encaixam nas batidas e seguem para o Premiere; o
          editor puxa um corte para fora da batida, porque assim fica melhor */
    async montagem(f) {
      const seq = f.um(".ia-seq"), takes = f.todos(".ia-take"), corte = f.um(".ia-corte");
      const batidas = f.um(".ia-batidas"), destino = f.um(".ia-destino"), notas = f.todos(".ia-rodape .ia-nota");
      const final = takes.map((t) => [t.style.getPropertyValue("--x"), t.style.getPropertyValue("--w")]);
      const poe = (t, par) => { t.style.setProperty("--x", par[0]); t.style.setProperty("--w", par[1]); };
      seq.classList.add("solta");
      for (const t of takes) { poe(t, t.dataset.solto.split(",")); }
      corte.classList.add("ia-oculto"); corte.style.setProperty("--x", 8);
      destino.classList.add("ia-oculto");
      for (const n of notas) { n.classList.add("ia-oculto"); }
      f.fase(1); await f.espera(1300);

      f.fase(2); batidas.classList.add("batendo");
      await f.espera(450);
      seq.classList.remove("solta");
      for (const t of takes) { poe(t, t.dataset.ia.split(",")); await f.espera(300); }
      await f.espera(350);
      notas[0].classList.remove("ia-oculto"); notas[0].classList.add("nova");
      await f.espera(450);
      destino.classList.remove("ia-oculto"); destino.classList.add("nova");
      await f.espera(900);

      f.fase(3); batidas.classList.remove("batendo");
      corte.classList.remove("ia-oculto");
      await f.aponta(corte, .5, .5); f.segura();
      await f.espera(220);
      const passo = seq.getBoundingClientRect().width / 16;
      corte.style.setProperty("--x", 7); poe(takes[1], final[1]); poe(takes[2], final[2]);
      await f.arrasta(-passo, 650);
      f.solta();
      notas[0].classList.remove("nova"); destino.classList.remove("nova");
      notas[1].classList.remove("ia-oculto");
      await f.espera(250);
      f.sai();
      await f.espera(500);
    },

    /* 4. a máscara contorna a pessoa e os pontos de voz se separam dos de
          ruído; quem acerta a cor é o olho de quem finaliza */
    async imagem(f) {
      const quadro = f.um(".ia-quadro"), som = f.um(".ia-som"), nota = f.um(".ia-nota");
      const ajuste = f.um(".ia-ajuste"), trilho = f.um(".ia-trilho"), botao = trilho.querySelector("i");
      const pronta = nota.textContent;
      quadro.dataset.e = "bruto"; som.classList.add("misturado");
      nota.textContent = nota.dataset.de;
      ajuste.classList.add("espera"); trilho.style.setProperty("--p", .26);
      f.fase(1); await f.espera(1400);

      f.fase(2); f.varre(1700);
      await f.espera(300);
      quadro.dataset.e = "mascara";
      await f.espera(800);
      som.classList.remove("misturado");
      await f.espera(1100);
      nota.classList.add("nova");
      await f.troca(nota, pronta, 28);
      await f.espera(600);

      f.fase(3); ajuste.classList.remove("espera");
      await f.aponta(botao, .5, .5); f.segura();
      await f.espera(220);
      const curso = trilho.getBoundingClientRect().width * .48;
      trilho.style.setProperty("--p", .74); delete quadro.dataset.e;
      await f.arrasta(curso, 700);
      f.solta(); nota.classList.remove("nova");
      await f.espera(250);
      f.sai();
      await f.espera(500);
    },

    /* 5. a fala vira legenda, a legenda é traduzida e conferida; a IA marca a
          palavra de que não tem certeza e uma pessoa corrige */
    async legendas(f) {
      const quadro = f.um(".ia-quadro-leg"), linhas = f.todos(".ia-leg"), duvida = f.um(".ia-duvida");
      const qc = f.todos(".ia-qc > span"), ultimo = qc[2].querySelector("span");
      const certo = duvida.textContent, revisao = ultimo.textContent;
      const pt = fatia(linhas[0].querySelector(".ia-linha")), en = fatia(linhas[1].querySelector(".ia-linha"));
      duvida.textContent = duvida.dataset.de; duvida.classList.add("ia-sinal");
      for (const l of linhas) { l.classList.add("vazia"); }
      for (const q of qc) { q.classList.add("pendente"); }
      qc[2].classList.remove("ia-humano");
      quadro.classList.add("fala");
      f.fase(1); await f.espera(1400);

      f.fase(2);
      linhas[0].classList.remove("vazia"); await f.revela(pt, 85);
      await f.espera(250);
      linhas[1].classList.remove("vazia"); await f.revela(en, 75);
      quadro.classList.remove("fala");
      await f.espera(300);
      qc[0].classList.remove("pendente"); await f.espera(280);
      qc[1].classList.remove("pendente"); await f.espera(280);
      qc[2].classList.remove("pendente"); qc[2].classList.add("alerta"); ultimo.textContent = qc[2].dataset.de;
      await f.espera(800);

      f.fase(3);
      await f.aponta(duvida, .5, .75); await f.clica();
      duvida.classList.remove("ia-sinal");
      await f.troca(duvida, certo, 90);
      await f.espera(300);
      qc[2].classList.remove("alerta"); qc[2].classList.add("ia-humano"); ultimo.textContent = revisao;
      f.sai();
      await f.espera(500);
    },

    /* 6. os recados soltos do dia viram linhas de relatório; a IA aponta a
          pendência sem dono e quem coordena decide quem pega e para quando */
    async coordenacao(f) {
      const cab = f.um(".ia-lin-cab"), linhas = f.todos(".ia-lin:not(.ia-lin-cab)");
      const guardado = linhas.map((l) => l.innerHTML);
      cab.classList.add("ia-oculto");
      for (const l of linhas) {
        const r = document.createElement("span");
        r.className = "ia-recado"; r.textContent = l.dataset.de;
        l.textContent = ""; l.appendChild(r);
      }
      f.fase(1); await f.espera(1500);

      f.fase(2); f.varre(1600);
      await f.espera(250);
      cab.classList.remove("ia-oculto");
      for (let i = 0; i < linhas.length; i++) {
        const l = linhas[i];
        l.innerHTML = guardado[i];
        [...l.children].forEach((c, k) => c.style.setProperty("--k", k));
        for (const h of l.querySelectorAll(".ia-humano")) {
          h.dataset.para = h.textContent; h.textContent = h.dataset.de; h.classList.add("ia-sinal");
        }
        l.classList.add("nova");
        await f.espera(460);
      }
      await f.espera(800);

      f.fase(3);
      const [dono, quando] = linhas[2].querySelectorAll(".ia-humano");
      for (const l of linhas) { l.classList.remove("nova"); }
      await f.aponta(dono, .35, .6); await f.clica();
      dono.classList.remove("ia-sinal");
      await f.troca(dono, dono.dataset.para, 70);
      await f.espera(250);
      quando.classList.remove("ia-sinal");
      await f.troca(quando, quando.dataset.para, 70);
      f.sai();
      await f.espera(500);
    },

    /* 7. o painel de coordenação. O canal pede mais uma rodada de notas: a IA
          lê o pedido, empurra o que depende do corte e mostra o estrago no
          prazo e no gasto; quem coordena puxa o som para antes, libera a
          reserva, e a fila do dia e o relatório saem dessa decisão */
    async mesa(f) {
      const partes = (v) => { const [x, w] = v.split(","); return { x, w }; };
      const poe = (e, v) => { const p = partes(v); e.style.setProperty("--x", p.x); if (p.w) { e.style.setProperty("--w", p.w); } };
      const mexe = f.todos(".mesa-plano [data-a]:not(.mesa-diz)"), marco = mexe[mexe.length - 1];
      const fim = new Map(mexe.map((e) => [e, e.style.getPropertyValue("--x") + (e.style.getPropertyValue("--w") ? "," + e.style.getPropertyValue("--w") : "")]));
      const diz = f.um(".mesa-diz"), dizTxt = diz.querySelector("span"), visto = diz.querySelector(".ia-v"), noPrazo = dizTxt.textContent;
      const som = f.um(".ia-mao"), rodadas = f.todos(".nova-rodada"), tag = f.um(".mesa-tag");
      const contas = f.todos(".mesa-fin [data-a]"), certo = contas.map((c) => c.textContent), estouro = f.um(".mesa-fin .ia-humano[data-a]");
      const [refeito, cobre] = f.todos(".mesa-fin .ia-nota"), [rascunho, enviado] = f.todos(".mesa-rel .ia-nota");
      const itens = f.todos(".mesa-item"), nova = f.um(".nova-tarefa .mesa-item"), ultimoN = f.um(".mesa-ordem p:last-child b");
      const recado = fatia(f.um(".mesa-msg")), relato = fatia(f.um(".mesa-txt"));

      /* antes do pedido: tudo no prazo, saldo inteiro, três tarefas na fila */
      for (const e of mexe) { poe(e, e.dataset.a); }
      poe(diz, diz.dataset.a);
      som.classList.remove("ia-mao"); diz.classList.remove("ia-humano");
      contas.forEach((c) => { c.textContent = c.dataset.a; });
      estouro.classList.remove("ia-humano");
      for (const e of [tag, refeito, cobre, rascunho, enviado, ultimoN, ...rodadas]) { e.classList.add("ia-oculto"); }
      const passo = itens.length > 1 ? itens[1].getBoundingClientRect().top - itens[0].getBoundingClientRect().top : 0;
      itens.forEach((e) => { e.style.transition = "none"; e.style.transform = "translateY(" + (-passo).toFixed(1) + "px)"; });
      nova.classList.add("ia-oculto");
      f.fase(1); await f.espera(350);
      await f.revela(recado, 70);
      await f.espera(500);

      /* a IA lê e refaz */
      f.fase(2); f.varre(1500);
      await f.espera(350);
      tag.classList.remove("ia-oculto");
      await f.espera(400);
      const anda = async (lista, quando, ms) => {
        for (const e of lista) { poe(e, quando(e)); e.classList.add("nova"); await f.espera(ms); }
      };
      await anda(mexe.slice(0, 1), (e) => e.dataset.b, 260);
      for (const r of rodadas) { r.classList.remove("ia-oculto"); await f.espera(130); }
      await anda(mexe.slice(1, -1), (e) => e.dataset.b, 130);
      diz.classList.add("ia-oculto");
      await anda([marco], (e) => e.dataset.b, 420);
      visto.classList.add("ia-some"); dizTxt.textContent = diz.dataset.fora; poe(diz, diz.dataset.b);
      diz.classList.add("ia-sinal"); diz.classList.remove("ia-oculto");
      await f.espera(250);
      for (let i = 0; i < contas.length; i++) { contas[i].textContent = certo[i]; contas[i].classList.add("nova"); await f.espera(130); }
      estouro.classList.add("ia-sinal");
      refeito.classList.remove("ia-oculto"); refeito.classList.add("nova");
      await f.espera(900);

      /* a pessoa acha a saída: o som começa pelos rolos já aprovados */
      f.fase(3);
      for (const e of mexe) { e.classList.remove("nova"); }
      await f.aponta(som, .3, .6); f.segura();
      som.classList.add("ia-mao");
      await f.espera(200);
      poe(som, fim.get(som));
      await f.arrasta(-som.parentNode.getBoundingClientRect().width / 24, 600);
      f.solta();
      diz.classList.add("ia-oculto");
      for (const e of mexe.slice(mexe.indexOf(som) + 1)) { poe(e, fim.get(e)); await f.espera(130); }
      await f.espera(300);
      dizTxt.textContent = noPrazo; visto.classList.remove("ia-some"); poe(diz, diz.dataset.a);
      diz.classList.remove("ia-sinal", "ia-oculto"); diz.classList.add("ia-humano");
      await f.espera(350);
      await f.aponta(estouro, .5, .6); await f.clica();
      estouro.classList.remove("ia-sinal", "nova"); estouro.classList.add("ia-humano");
      for (const c of contas) { c.classList.remove("nova"); }
      refeito.classList.remove("nova"); cobre.classList.remove("ia-oculto");
      await f.espera(350);
      itens.forEach((e) => { e.style.transition = ""; });
      void nova.offsetWidth;
      itens.forEach((e) => { e.style.transform = ""; });
      ultimoN.classList.remove("ia-oculto");
      await f.espera(580);               // só depois que as outras desceram: nunca texto sobre texto
      nova.classList.remove("ia-oculto");
      await f.espera(250);

      /* o relatório: a IA rascunha, quem coordena lê e envia */
      f.fase(2);
      rascunho.classList.remove("ia-oculto"); rascunho.classList.add("nova");
      await f.revela(relato, 32);
      const bt = document.createElement("span");
      bt.className = "ia-botao"; bt.textContent = enviado.dataset.botao;
      enviado.classList.add("ia-some"); enviado.classList.remove("ia-oculto");
      enviado.parentNode.appendChild(bt);
      await f.espera(350);
      f.fase(3);
      await f.aponta(bt, .5, .55); await f.clica();
      bt.classList.add("apertado");
      await f.espera(200);
      bt.remove(); enviado.classList.remove("ia-some"); rascunho.classList.remove("nova");
      f.sai();
      await f.espera(500);
    }
  };

  /* ---------- tocar, cortar, repor ---------- */
  function repoe(tela) {
    tela.querySelector(".ia-cena").innerHTML = fim.get(tela);
    delete tela.dataset.fase;
    tela.classList.remove("viva", "varrendo");
    const c = tela.querySelector(".ia-cursor");
    c.className = "ia-cursor"; c.style.opacity = "0";
  }
  async function toca(tela) {
    const ex = execucao();
    atual = { tela, ex };
    tela.classList.add("viva");
    try {
      await CENAS[tela.dataset.cena](caixa(tela, ex));
      await ex.espera(1200);
    } catch (e) {
      if (e !== PAROU) { console.error(e); }
    }
    if (atual && atual.ex === ex) { atual = null; repoe(tela); }
  }
  function corta() {
    if (!atual) { return; }
    const a = atual;
    atual = null; a.ex.para(); repoe(a.tela);
  }

  /* ---------- a vez de cada tela ---------- */
  function escolhe() {
    if (pedida) { const t = pedida; pedida = null; return t; }
    for (let k = 1; k <= telas.length; k++) {
      const t = telas[(ultima + k) % telas.length];
      if (aVista.has(t)) { return t; }
    }
    return null;
  }
  function dorme(ms) {
    return new Promise((ok) => { soneca = { ok, t: setTimeout(() => { soneca = null; ok(); }, ms) }; });
  }
  function acorda() {
    if (!soneca) { return; }
    const s = soneca;
    soneca = null; clearTimeout(s.t); s.ok();
  }
  async function roda() {
    if (rodando) { return; }
    rodando = true;
    while (!pausado && !document.hidden) {
      const tela = escolhe();
      if (!tela) { break; }
      ultima = telas.indexOf(tela);
      await toca(tela);
      if (pausado || document.hidden) { break; }
      if (pedida) { continue; }
      /* várias à vista: passa a vez logo. Uma só (celular): respira antes de repetir */
      await dorme(aVista.size > 1 ? 700 : 4200);
    }
    rodando = false;
  }
  function pede(tela) {
    if (pausado || (atual && atual.tela === tela)) { return; }
    pedida = tela; corta(); acorda(); roda();
  }

  /* à vista = pouco mais da metade da tela. O painel de coordenação pode ser mais
     alto que a janela (celular): aí conta quanto da janela ele ocupa */
  const olho = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      const cabe = Math.min(e.boundingClientRect.height, window.innerHeight);
      if (e.isIntersecting && e.intersectionRect.height >= cabe * .54) { aVista.add(e.target); }
      else {
        aVista.delete(e.target);
        if (atual && atual.tela === e.target) { corta(); }
      }
    }
    if (aVista.size) { roda(); }
  }, { threshold: [0, .3, .4, .5, .55] });

  for (const t of telas) {
    olho.observe(t);
    const etapa = t.closest(".ia-etapa") || t;
    let intencao = 0;
    etapa.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || !mouse.matches) { return; }
      clearTimeout(intencao);
      intencao = setTimeout(() => pede(t), 140);     // só se o mouse parou aqui
    });
    etapa.addEventListener("pointerleave", () => clearTimeout(intencao));
    t.addEventListener("click", () => {
      if (atual && atual.tela === t) { corta(); }
      pede(t);
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { corta(); acorda(); } else { roda(); }
  });

  for (const b of botoes) {
    b.dataset.pausar = b.textContent;
    b.hidden = false;
    b.addEventListener("click", () => {
      pausado = !pausado;
      for (const x of botoes) {
        x.classList.toggle("parado", pausado);
        x.textContent = pausado ? x.dataset.retomar : x.dataset.pausar;
      }
      if (pausado) { pedida = null; corta(); acorda(); } else { roda(); }
    });
  }
}
