/* Controle de qualidade do site (tools/qa/qa.js)
 *
 * POR QUE EXISTE: em dez/2026 uma mudança na seção Escrita deixou a vitrine
 * por cima do texto em notebooks e, de carona, esticou o mosaico da
 * Maracutaia para fora da coluna. Ninguém viu porque cada um olhou só o
 * tamanho de tela da sua mudança. Este script olha TODOS os tamanhos, nas
 * DUAS línguas, com CADA linha de Trabalho aberta, e reprova o que quebra as
 * regras da casa:
 *
 *   1. nada cobre texto (texto sobre texto, imagem/vitrine sobre texto);
 *   2. nada sai da coluna (filho de grade mais largo que a célula) nem da tela;
 *   3. a página não rola de lado;
 *   4. letra nunca abaixo de .7rem (11,2px);
 *   5. alvo de toque com pelo menos 24px, e 44px nos controles fixos do celular;
 *   6. imagem quebrada, imagem sem alt, link interno (#) sem destino, erro de JS;
 *   7. PT e EN com a mesma estrutura (seções, linhas, imagens por painel);
 *   8. o CV abre no visualizador: páginas desenhadas, controles inteiros na
 *      tela e no tamanho de toque, contato acessível, e a página volta ao
 *      lugar ao fechar.
 *   9. no celular baixo (560px de altura), tocar em cada cena da barra do pé
 *      mostra o conteúdo dela na hora, e os nomes da barra cabem inteiros.
 *  10. a faixa "Exibido em" nasce do tamanho final: com imagens e fontes
 *      atrasadas, a largura dela não muda depois que começou a andar.
 *  11. o endereço direto de uma seção (regisregi.com/#gestao) pousa no título
 *      dela, mesmo com as fontes atrasadas (390, 1024 e 1440).
 *  12. um eixo só: número, título, frase de abertura e conteúdo de cada seção
 *      começam na mesma margem; colunas de um bloco têm a mesma largura e a
 *      última fecha na margem direita; o painel aberto começa no x do nome
 *      (computador) ou da margem (celular e tablet); o rail não pisa no
 *      conteúdo. Em dez/2026 havia três margens diferentes na mesma seção.
 *
 *  13. a entrada (a TV acorda) toca uma vez, termina sozinha e devolve a página
 *      inteira; qualquer tecla pula; não toca com endereço direto nem na
 *      segunda página da visita. A cena desenha de verdade (WebGL), e sem
 *      placa de vídeo o site abre direto.
 *  14. os capítulos da seção de IA chegam fechados, abrem um por vez sem a
 *      linha tocada sair do lugar, tudo o que está dentro passa pelas regras
 *      acima, "A seguir" pousa no próximo e recolher devolve ao título.
 *
 * Como rodar (na raiz do repositório):
 *   python3 -m http.server 8080 &      # ou qualquer servidor estático
 *   node tools/qa/qa.js                # BASE=http://localhost:8080 por padrão
 *   node tools/qa/qa.js --rapido       # só 390, 820, 1280 e 1440
 *   LARGURAS=320,1440 node tools/qa/qa.js   # só essas (para dividir em partes)
 * Sai com código 1 se houver falha. Fotos de cada tamanho ficam em
 * tools/qa/saida/ (fora do git) para conferir de olho.
 */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const BASE = (process.env.BASE || "http://localhost:8080").replace(/\/$/, "");
const RAPIDO = process.argv.includes("--rapido");
const LARGURAS = process.env.LARGURAS ? process.env.LARGURAS.split(",").map(Number)
  : RAPIDO ? [390, 820, 1280, 1440]
  : [320, 360, 390, 414, 600, 700, 768, 820, 900, 1024, 1180, 1280, 1366, 1440, 1600, 1920];
const LINGUAS = [["pt", "/"], ["en", "/en/"]];
const SAIDA = path.join(__dirname, "saida");
const PISO_LETRA = 11.2;           // .7rem
/* sangrias DE PROPÓSITO: passam da coluna por desenho. Cada uma com o porquê.
   Para incluir outra, o motivo vai junto — senão o teste vira peneira. */
const SANGRIAS = [
  ".row-plus",                 // o + da linha encosta na régua da direita (optical alignment)
];
fs.mkdirSync(SAIDA, { recursive: true });

/* congela transição e animação no estado final: o QA mede onde as coisas
   PARAM, não o meio do movimento. Os loops infinitos (faixa de telas) param
   no começo, o que também é uma posição legítima. */
const CONGELA = `*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important;animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;scroll-behavior:auto!important}`;

/* tudo o que roda dentro da página */
function medir(opts) {
  const vw = document.documentElement.clientWidth;
  const falhas = [];
  const nome = (e) => {
    let s = e.tagName.toLowerCase();
    if (e.id) s += "#" + e.id;
    if (typeof e.className === "string" && e.className.trim()) s += "." + e.className.trim().split(/\s+/).slice(0, 2).join(".");
    const sec = e.closest("section[id], .row");
    const row = e.closest(".row");
    const onde = row ? "linha " + (row.querySelector(".row-idx") || {}).textContent : sec ? "#" + sec.id : "";
    return (onde ? "[" + onde + "] " : "") + s;
  };
  const cs = (e) => getComputedStyle(e);
  // fixos e grudados (topo, rail, barra de cenas) passam por cima de tudo por desenho
  const fixo = (e) => { for (let a = e; a && a !== document.body; a = a.parentElement) { const p = cs(a).position; if (p === "fixed" || p === "sticky") return true; } return false; };
  // faixas que rolam de lado por desenho (letreiro, fita, tira, vitrine no celular)
  const rolante = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const c = cs(a); if (/(auto|scroll)/.test(c.overflowX) || a.classList.contains("telas-trilho") || a.classList.contains("marcas")) return true; } return false; };
  const escondido = (e) => { for (let a = e; a && a !== document.documentElement; a = a.parentElement) { const c = cs(a); if (c.display === "none" || c.visibility === "hidden" || parseFloat(c.opacity) < 0.05 || a.hidden || a.inert) return true;
    // texto só para leitor de tela (.visually-hidden): recortado de propósito
    if ((c.clip && c.clip !== "auto") || /inset\(50%/.test(c.clipPath) || (c.position === "absolute" && a.getBoundingClientRect().width <= 1)) return true; } return false; };
  // retângulo visível: corta pelos ancestrais com overflow diferente de visible
  const recorte = (e, r) => {
    let x1 = r.left, y1 = r.top, x2 = r.right, y2 = r.bottom;
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
      const c = cs(a);
      if (c.overflowX !== "visible" || c.overflowY !== "visible") {
        const q = a.getBoundingClientRect();
        if (c.overflowX !== "visible") { x1 = Math.max(x1, q.left); x2 = Math.min(x2, q.right); }
        if (c.overflowY !== "visible") { y1 = Math.max(y1, q.top); y2 = Math.min(y2, q.bottom); }
      }
    }
    return x2 - x1 > 1 && y2 - y1 > 1 ? { l: x1, t: y1, r: x2, b: y2 } : null;
  };
  const cruza = (a, b, folga) => a.l < b.r - folga && a.r > b.l + folga && a.t < b.b - folga && a.b > b.t + folga;

  const raiz = document.querySelector("main") || document.body;
  const todos = [...raiz.querySelectorAll("*")];

  // 3. rolagem lateral da página
  if (document.documentElement.scrollWidth > vw + 1) falhas.push({ regra: "rola-de-lado", det: "página tem " + document.documentElement.scrollWidth + "px numa tela de " + vw });

  // textos: um retângulo por linha de texto (Range), não a caixa do bloco
  const textos = [];
  for (const e of todos) {
    if (fixo(e) || escondido(e) || rolante(e)) continue;
    const nos = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
    if (!nos.length) continue;
    const c = cs(e);
    // 4. piso de letra
    if (parseFloat(c.fontSize) < opts.piso - 0.05) falhas.push({ el: e, regra: "letra-pequena", det: nome(e) + " " + c.fontSize + " \"" + e.textContent.trim().slice(0, 30) + "\"" });
    for (const n of nos) {
      const rg = document.createRange(); rg.selectNodeContents(n);
      // a caixa da linha inclui o respiro do entrelinhamento (e o display
      // Anton tem entrelinha menor que 1): mede o miolo onde a letra está
      for (const r of rg.getClientRects()) { const v = recorte(e, r); if (v) { const h = v.b - v.t; textos.push({ e, v: { l: v.l, r: v.r, t: v.t + h * 0.2, b: v.b - h * 0.12 } }); } }
    }
  }
  // mídias e caixas que podem cobrir texto
  const caixas = [];
  for (const e of raiz.querySelectorAll("img, video, svg, canvas, iframe, .mod, .esc-folha")) {
    if (fixo(e) || escondido(e) || rolante(e)) continue;
    const v = recorte(e, e.getBoundingClientRect()); if (v) caixas.push({ e, v });
  }
  // 1. nada cobre texto
  const vistos = new Set();
  for (let i = 0; i < textos.length; i++) {
    const a = textos[i];
    for (let j = i + 1; j < textos.length; j++) {
      const b = textos[j];
      if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue;
      if (cruza(a.v, b.v, 2)) { const k = nome(a.e) + "|" + nome(b.e); if (!vistos.has(k)) { vistos.add(k); falhas.push({ el: a.e, regra: "texto-sobre-texto", det: nome(a.e) + " \"" + a.e.textContent.trim().slice(0, 25) + "\" × " + nome(b.e) + " \"" + b.e.textContent.trim().slice(0, 25) + "\"" }); } }
    }
    for (const c of caixas) {
      if (c.e.contains(a.e) || a.e.contains(c.e)) continue;
      // texto escrito por cima de propósito (legenda dentro da vitrine etc.) mora DENTRO da caixa no DOM; o resto não pode tocar
      if (c.e.parentElement && c.e.parentElement.contains(a.e) && cs(a.e).position === "absolute") continue;
      if (cruza(a.v, c.v, 2)) { const k = nome(a.e) + "|" + nome(c.e); if (!vistos.has(k)) { vistos.add(k); falhas.push({ el: a.e, regra: "cobre-texto", det: nome(c.e) + " por cima de " + nome(a.e) + " \"" + a.e.textContent.trim().slice(0, 30) + "\"" }); } }
    }
  }
  // 2. nada sai da coluna nem da tela
  for (const e of todos) {
    if (fixo(e) || escondido(e) || rolante(e)) continue;
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    const p = e.parentElement; const pc = cs(p);
    if (opts.sangrias.some((q) => e.matches(q))) continue;
    if (pc.display.includes("grid") && cs(e).position !== "absolute" && cs(e).position !== "fixed") {
      const q = p.getBoundingClientRect();
      const di = parseFloat(pc.paddingRight) + parseFloat(pc.borderRightWidth), es = parseFloat(pc.paddingLeft) + parseFloat(pc.borderLeftWidth);
      const fora = Math.max(r.right - (q.right - di), (q.left + es) - r.left);
      if (fora > 2) falhas.push({ el: e, regra: "sai-da-coluna", det: nome(e) + " (" + Math.round(r.width) + "px) passa " + Math.round(fora) + "px de " + nome(p) + " (" + Math.round(q.width) + "px)" });
    }
    if (cs(e).position !== "absolute" && recorte(e, r) && (r.right > vw + 1 || r.left < -1)) {
      // só conta se o pai não estiver cortando de propósito: aí é falha de coluna, já pega acima
      const v = recorte(e, r);
      if (v.r > vw + 1 || v.l < -1) falhas.push({ el: e, regra: "sai-da-tela", det: nome(e) + " vai até " + Math.round(r.right) + "px (tela " + vw + ")" });
    }
  }
  // 5. alvos de toque
  for (const e of document.querySelectorAll("a[href], button, [role=button]")) {
    if (escondido(e)) continue;
    const r = e.getBoundingClientRect(); if (r.width < 1) continue;
    const emLinha = cs(e).display === "inline" && e.closest("p, li, dd") && !e.closest("nav, header, footer");
    if (emLinha) continue;               // link no meio da frase: isento (WCAG 2.5.8)
    const min = opts.celular && fixo(e) ? 44 : 24;
    if (r.width < min - 0.5 || r.height < min - 0.5) falhas.push({ el: e, regra: "toque-pequeno", det: nome(e) + " \"" + (e.getAttribute("aria-label") || e.textContent).trim().slice(0, 25) + "\" " + Math.round(r.width) + "×" + Math.round(r.height) + " (mín. " + min + ")" });
  }
  // 6. imagens e âncoras
  for (const i of document.images) {
    if (!i.hasAttribute("alt")) falhas.push({ el: i, regra: "img-sem-alt", det: i.getAttribute("src") });
    if (i.complete && i.naturalWidth === 0 && i.getAttribute("src") && !escondido(i)) falhas.push({ el: i, regra: "img-quebrada", det: i.getAttribute("src") });
  }
  for (const a of document.querySelectorAll('a[href^="#"]')) {
    const id = decodeURIComponent(a.getAttribute("href").slice(1));
    if (id && !document.getElementById(id)) falhas.push({ el: a, regra: "ancora-sem-destino", det: a.getAttribute("href") });
  }
  // com uma linha aberta, só interessa o que mora nela (o resto já foi medido)
  if (opts.so) { const alvo = document.querySelector(opts.so); return falhas.filter((f) => f.el && alvo.contains(f.el)).map(({ el, ...f }) => f); }
  // dedup por regra+detalhe
  const u = new Map(); falhas.forEach(({ el, ...f }) => u.set(f.regra + f.det, f)); return [...u.values()];
}

/* 12. alinhamento. Mede a caixa, não a tinta da letra. */
function medirEixos(aberta) {
  const f = [], vw = document.documentElement.clientWidth;
  const esq = parseFloat(getComputedStyle(document.querySelector("section[id]")).paddingLeft), dir = vw - esq;
  const x = (e) => e.getBoundingClientRect();
  const visivel = (e) => { const r = x(e); return r.width > 1 && r.height > 1 && e.checkVisibility(); };   // capítulo fechado não conta
  const cobra = (e, quer, tem, lado) => { if (Math.abs(quer - tem) > 1.5) f.push({ regra: "fora-do-eixo", det: (e.className || e.tagName).toString().split(" ").slice(0, 2).join(".") + ": " + lado + " em " + Math.round(tem) + "px, devia ser " + Math.round(quer) }); };
  if (aberta) {
    const row = document.querySelector(".row.open"); if (!row) return [{ regra: "fora-do-eixo", det: "nenhuma linha aberta para medir" }];
    const quer = vw > 860 ? x(row.querySelector(".row-name")).left : esq;
    for (const q of [".peca-topo", ".peca h3", ".peca-lede", ".peca .sheet figure", ".peca-rodape"]) { const e = row.querySelector(q); if (e && visivel(e)) cobra(e, quer, x(e).left, "esquerda"); }
    return f;
  }
  const inicio = ".stats, .stat:first-child dd, .head .n, .head h2, .sobre-lede, .sobre-tres, .work-dica, .work, .row-idx, .comp-lede, .cols, .ia-topo h3, .ia-abre h4, .ia-capn, .ia-provas, .ia-chave, .ia-mesa, .ia-frentes, .ia-metodo, .esc-lede, .esc, .esc-item:first-child .esc-folha, .end-big, .foot > :first-child";
  for (const e of document.querySelectorAll(inicio)) if (visivel(e)) cobra(e, esq, x(e).left, "esquerda");
  for (const e of document.querySelectorAll(".stats, .sobre-tres, .work, .cols, .ia-provas, .ia-indice, .ia-capt, .ia-mesa, .ia-frentes, .esc")) if (visivel(e)) cobra(e, dir, x(e).right, "direita");
  // colunas: larguras iguais por fileira, última na margem direita
  for (const g of document.querySelectorAll(".stats, .sobre-tres, .ia-provas, .ia-etapas, .ia-metodo dl, .esc")) {
    const filhos = [...g.children].filter(visivel), larg = filhos.length ? x(filhos[0]).width : 0;
    if (!filhos.length) continue;
    for (const e of filhos) cobra(e, larg, x(e).width, "largura");
    cobra(g, dir, Math.max(...filhos.map((e) => x(e).right)), "última coluna");
  }
  // blocos de três e de quatro caem sobre as mesmas colunas
  const col = (s) => [...document.querySelectorAll(s)].filter(visivel).map((e) => Math.round(x(e).left)).filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b);
  const pares = vw >= 1200 ? [[".stat", ".sobre-bloco"], [".stat", ".ia-prova"], [".ia-etapas .ia-etapa", ".esc-item"], [".esc-item", ".col-ia ~ .col"]] : vw > 860 ? [[".stat", ".ia-prova"]].filter(() => vw >= 1100) : [];
  for (const [a, b] of pares) { const p = col(a), q = col(b); if (p.length && q.length && (p.length !== q.length || p.some((v, i) => Math.abs(v - q[i]) > 1))) f.push({ regra: "fora-do-eixo", det: "colunas de " + a + " (" + p + ") × " + b + " (" + q + ")" }); }
  // o rail mora na margem
  for (const e of document.querySelectorAll(".rail a, .rail-tc")) if (vw > 1100 && visivel(e) && x(e).right > esq - 2) f.push({ regra: "fora-do-eixo", det: "rail vai até " + Math.round(x(e).right) + "px e o conteúdo começa em " + Math.round(esq) });
  return f;
}

/* 8. visualizador do CV (js/cv.js). O PDF chega sozinho do Drive: se um dia
   vier um que o visualizador não desenha, é aqui que aparece. */
async function conferirCV(pg, celular, foto) {
  const f = [];
  const falha = (regra, det) => f.push({ regra, det });
  await pg.evaluate(() => window.scrollTo(0, 700));
  const antes = await pg.evaluate(() => window.scrollY);
  await pg.locator(".top [data-cv]").click();
  try { await pg.waitForSelector(".cvw-folha.is-pronta canvas", { timeout: 15000 }); }
  catch (err) { falha("cv-nao-abre", "nenhuma página do PDF foi desenhada em 15s"); return f; }
  await pg.waitForTimeout(1700);        // a entrada das páginas
  const olhar = (onde) => pg.evaluate(({ onde, min, piso }) => {
    const r = [];
    const cx = document.getElementById("cvw");
    if (cx.scrollWidth > innerWidth + 1) r.push(["cv-sai-da-tela", onde + ": " + cx.scrollWidth + "px numa tela de " + innerWidth]);
    for (const e of cx.querySelectorAll("a[href], button, textarea, p, h3")) {
      // as páginas do PDF e, na tira, o painel de contato ainda fora da tela
      if (e.closest(".cvw-folha") || (onde !== "contato do CV" && e.closest(".cvw-fim")) || !e.checkVisibility({ visibilityProperty: true })) continue;
      const q = e.getBoundingClientRect(), nome = e.className || e.id || e.textContent.trim().slice(0, 20);
      if (q.left < -1 || q.right > innerWidth + 1 || q.top < -1 || q.bottom > innerHeight + 1) r.push(["cv-sai-da-tela", onde + ": " + nome]);
      if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && !e.matches(".cvw-nome")) r.push(["cv-texto-cortado", onde + ": " + nome]);
      if (e.matches("a, button, textarea") && (q.height < min - .5 || q.width < min - .5)) r.push(["toque-pequeno", onde + ": " + nome + " " + Math.round(q.width) + "×" + Math.round(q.height)]);
      if (parseFloat(getComputedStyle(e).fontSize) < piso - .05) r.push(["letra-pequena", onde + ": " + nome]);
    }
    return r;
  }, { onde, min: celular ? 44 : 24, piso: PISO_LETRA });
  (await olhar("CV")).forEach((x) => falha(...x));
  if (foto) await pg.screenshot({ path: foto + "-cv.png" });
  // leitura: a página clicada cresce, e "ver todas" volta para a tira
  const larg = () => pg.locator(".cvw-folha").first().evaluate((e) => e.offsetWidth);
  const antesL = await larg();
  await pg.locator(".cvw-folha").first().click({ position: { x: 20, y: 20 } });
  await pg.waitForTimeout(500);
  if ((await larg()) <= antesL) falha("cv-nao-amplia", "a página clicada não cresceu");
  (await olhar("leitura do CV")).forEach((x) => falha(...x));
  await pg.locator(".cvw-voltar").click();
  await pg.waitForTimeout(500);
  await pg.locator(".cvw-conversar").click();
  await pg.waitForTimeout(1600);
  (await olhar("contato do CV")).forEach((x) => falha(...x));
  if (foto) await pg.screenshot({ path: foto + "-cv-contato.png" });
  await pg.locator(".cvw-x").click();
  await pg.waitForTimeout(350);
  const depois = await pg.evaluate(() => ({ y: window.scrollY, aberto: document.getElementById("cvw").open, preso: document.body.style.position }));
  if (depois.aberto || depois.preso || Math.abs(depois.y - antes) > 2) falha("cv-nao-fecha", JSON.stringify({ antes, ...depois }));
  return f;
}

/* 9. blocos que entram com a rolagem (.cut). Em dez/2026 Competências cresceu
   e, em celular, ficou em branco: a revelação pedia 12% do bloco na tela, mais
   do que a tela tem. A página de cima é alta (844px) e não pegava; aqui a tela
   é baixa, como a de um celular pequeno com a barra do navegador. */
async function conferirChegada(navegador, w, rota) {
  const f = [];
  const ctx = await navegador.newContext({ viewport: { width: w, height: 560 }, reducedMotion: "reduce", hasTouch: true, isMobile: true });
  const pg = await ctx.newPage();
  await pg.route((u) => !u.href.startsWith(BASE) && !/fonts\.(googleapis|gstatic)\.com/.test(u.href), (r) => r.abort());
  await pg.goto(BASE + rota, { waitUntil: "load" });
  await pg.evaluate(() => document.fonts.ready);
  for (const id of await pg.evaluate(() => [...document.querySelectorAll(".rail a")].map((a) => a.dataset.sec))) {
    await pg.evaluate((i) => document.getElementById(i).scrollIntoView({ behavior: "instant" }), id);
    await pg.waitForTimeout(400);
    const vazios = await pg.evaluate(() => [...document.querySelectorAll(".cut:not(.in)")].filter((e) => {
      const q = e.getBoundingClientRect();
      return Math.min(q.bottom, innerHeight * .92) - Math.max(q.top, 0) > 180;
    }).map((e) => e.className));
    vazios.forEach((c) => f.push({ regra: "bloco-em-branco", det: "#" + id + ": ." + c + " está na tela e não apareceu" }));
  }
  (await pg.evaluate(() => [...document.querySelectorAll(".rail-nome")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.trim())))
    .forEach((n) => f.push({ regra: "texto-cortado", det: "barra do pé: " + n }));
  await ctx.close();
  return f;
}

/* 10. faixa "Exibido em" com a rede lenta. Em 28/12/2026 o dono filmou a faixa
   piscando no iPhone: ela anda em % da própria largura, as telas deitadas só
   alargavam quando a imagem chegava, e o Safari alternava entre a posição
   velha e a nova. O resto do QA não via: congela a animação, isenta a faixa e
   só mede depois de tudo carregado. O Chromium não pisca, então aqui se
   reprova a CAUSA: largura diferente antes e depois de as imagens chegarem. */
async function conferirFaixa(navegador, w, rota) {
  const f = [];
  const ctx = await navegador.newContext({ viewport: { width: w, height: 844 }, reducedMotion: "reduce" });
  const pg = await ctx.newPage();
  let solta; const chegou = new Promise((r) => { solta = r; });
  await pg.route((u) => !u.href.startsWith(BASE) && !/fonts\.(googleapis|gstatic)\.com/.test(u.href), (r) => r.abort());
  await pg.route((u) => /\/assets\/posters\//.test(u.href) || /\.(woff2?|ttf|otf)$/.test(u.pathname), async (r) => { await chegou; await r.continue().catch(() => {}); });
  await pg.goto(BASE + rota, { waitUntil: "domcontentloaded" });
  const mede = () => pg.evaluate(() => { const t = document.querySelector(".telas-trilho"); return t && { w: t.offsetWidth, x: new DOMMatrix(getComputedStyle(t).transform).e }; });
  const antes = await mede();
  if (!antes) { f.push({ regra: "faixa-ausente", det: "a faixa Exibido em não foi montada" }); solta(); await ctx.close(); return f; }
  solta();
  await pg.waitForLoadState("load");
  await pg.evaluate(() => Promise.all([document.fonts.ready, ...[...document.querySelectorAll(".telas-trilho img")].map((i) => i.decode().catch(() => {}))]));
  await pg.waitForTimeout(100);
  const depois = await mede();
  if (Math.abs(depois.w - antes.w) > 1) f.push({ regra: "faixa-muda-de-largura", det: "Exibido em: " + antes.w + "px antes das imagens, " + depois.w + "px depois" });
  await pg.waitForTimeout(400);
  if ((await mede()).x >= depois.x) f.push({ regra: "faixa-parada", det: "Exibido em não anda" });
  (await pg.evaluate(() => [...document.querySelectorAll(".telas-trilho ul:first-child .tela")].flatMap((a) => {
    const r = [], i = a.querySelector("img");
    if (i && i.naturalWidth && (i.naturalWidth > i.naturalHeight) !== a.classList.contains("deitado")) r.push(["faixa-formato-errado", "data-deitado não bate com a imagem: " + i.getAttribute("src")]);
    for (const e of a.querySelectorAll(".tela-nome, .tela-grande")) { const g = document.createRange(); g.selectNodeContents(e); if (g.getBoundingClientRect().width > a.offsetWidth + 1) r.push(["texto-cortado", "nome maior que a tela da faixa: " + e.textContent]); }
    return r;
  }))).forEach(([regra, det]) => f.push({ regra, det }));
  await ctx.close();
  return f;
}

/* 11. endereço direto de uma seção. Em 29/12/2026 regisregi.com/#gestao parava
   ora no lugar, ora 250px (até 1.700px) depois do título: o navegador descia
   devagar até um alvo medido com a letra provisória, e a página encolhia no
   caminho quando as fontes chegavam. Aqui elas chegam atrasadas de propósito e
   o título tem de parar à vista, na parte de cima da tela. */
async function conferirPouso(navegador, w, rota) {
  const f = [];
  for (const alvo of rota === "/" ? ["gestao", "escrita"] : ["management", "writing"]) {
    const ctx = await navegador.newContext({ viewport: { width: w, height: w <= 640 ? 700 : 800 } });
    const pg = await ctx.newPage();
    await pg.route((u) => !u.href.startsWith(BASE) && !/fonts\.(googleapis|gstatic)\.com/.test(u.href), (r) => r.abort());
    await pg.route((u) => /\.(woff2?|ttf|otf)$/.test(u.pathname), async (r) => { await new Promise((z) => setTimeout(z, 500)); await r.continue().catch(() => {}); });
    await pg.goto(BASE + rota + "#" + alvo, { waitUntil: "load" });
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForTimeout(900);
    const r = await pg.evaluate((id) => {
      const sec = document.getElementById(id), t = sec && sec.querySelector("h2, h3, h4");
      if (!t) return { falta: true };
      const g = document.createRange(); g.selectNodeContents(t); const q = g.getBoundingClientRect();
      const x = document.elementFromPoint(q.left + Math.min(12, q.width / 2), q.top + q.height / 2);
      return { topo: Math.round(q.top), visto: !!x && (x === t || t.contains(x)), alto: innerHeight, sobra: document.documentElement.style.scrollBehavior };
    }, alvo);
    if (r.falta) f.push({ regra: "ancora-sem-destino", det: "#" + alvo + " não existe ou não tem título" });
    else if (!r.visto || r.topo > r.alto * .4) f.push({ regra: "pouso-errado", det: "#" + alvo + ": o título parou a " + r.topo + "px do topo" + (r.visto ? "" : ", fora de vista") });
    if (r.sobra) f.push({ regra: "pouso-errado", det: "#" + alvo + ": a rolagem suave não voltou depois da chegada" });
    await ctx.close();
  }
  return f;
}

/* 13. entrada. O resto do QA mede a página sem ela (ver SEM_ENTRADA).
   Computador sem placa de vídeo abre o site direto, e a máquina do QA é um
   deles: olhar se a cortina ainda está lá depois de a página carregar dependia
   da sorte. Por isso ela é anotada na hora em que cai, e a cena tem conferência
   à parte, com o processador no lugar da placa. */
const SEM_ENTRADA = () => { try { sessionStorage.setItem("tv", "1"); } catch (e) {} };
const ANOTA_CORTINA = () => {
  new MutationObserver((_, o) => {
    if (document.documentElement && document.documentElement.classList.contains("tv")) { window.cobriu = true; o.disconnect(); }
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
};
const SEM_PLACA = () => {
  const pega = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (tipo, o) { return tipo === "webgl2" ? null : pega.call(this, tipo, o); };
};
/* o relógio anda 40 ms por quadro, para a lentidão da máquina não contar, e
   cada quadro pronto é medido no meio do tubo, onde a luz tem de aparecer */
const CENA_MEDIDA = () => {
  const pega = HTMLCanvasElement.prototype.getContext, quadro = window.requestAnimationFrame.bind(window);
  const gl = WebGL2RenderingContext.prototype, desenha = gl.drawArrays, px = new Uint8Array(4);
  let real = 0, falso = 0;
  HTMLCanvasElement.prototype.getContext = function (tipo, o) { return pega.call(this, tipo, tipo === "webgl2" ? { ...o, failIfMajorPerformanceCaveat: false } : o); };
  window.requestAnimationFrame = (f) => quadro((t) => { if (t !== real) { real = t; falso += 40; } f(falso); });
  window.cena = { quadros: 0, luz: 0, erro: 0 };
  gl.drawArrays = function (...a) {
    desenha.apply(this, a);
    if (this.getParameter(this.FRAMEBUFFER_BINDING)) return;
    this.readPixels(this.drawingBufferWidth >> 1, Math.floor(this.drawingBufferHeight * .53), 1, 1, this.RGBA, this.UNSIGNED_BYTE, px);
    window.cena.quadros++; window.cena.luz = Math.max(window.cena.luz, px[0], px[1], px[2]); window.cena.erro = window.cena.erro || this.getError();
  };
};
async function conferirEntrada(navegador, w, rota) {
  const f = [];
  const falha = (det) => f.push({ regra: "entrada", det });
  const janela = { width: w, height: w <= 640 ? 700 : 800 };
  const abre = async (viewport, preparo) => {
    const ctx = await navegador.newContext({ viewport, reducedMotion: "reduce" });
    for (const s of [ANOTA_CORTINA, preparo]) if (s) await ctx.addInitScript(s);
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => falha("erro de JS: " + e));
    await pg.route((u) => !u.href.startsWith(BASE) && !/fonts\.(googleapis|gstatic)\.com/.test(u.href), (r) => r.abort());
    return {
      pg, fecha: () => ctx.close(),
      vai: (fim) => pg.goto(BASE + rota + fim, { waitUntil: "domcontentloaded" }),
      cobriu: () => pg.evaluate(() => !!window.cobriu),
      saiu: (prazo) => pg.waitForFunction(() => !document.documentElement.classList.contains("tv") && !document.querySelector(".tv-entrada"), null, { timeout: prazo }).then(() => true, () => false),
      livre: async (quando) => {
        await pg.waitForTimeout(400);
        const r = await pg.evaluate(() => ({ t: document.querySelector("main").style.transform, topo: +getComputedStyle(document.querySelector(".top")).opacity, x: document.elementFromPoint(innerWidth / 2, innerHeight / 2).className }));
        if (r.t || r.topo < 1 || r.x === "tv-entrada") falha(quando + ": a página não voltou inteira " + JSON.stringify(r));
      },
    };
  };
  // quando toca: na primeira página da visita e com ?tv; nunca na segunda nem com endereço direto
  let a = await abre(janela);
  await a.vai("");
  if (!await a.cobriu()) falha("não tocou na primeira visita");
  if (await a.saiu(6000)) await a.livre("no fim"); else falha("não terminou em 6s");
  await a.vai(rota === "/" ? "en/" : "");
  if (await a.cobriu()) falha("tocou de novo na mesma visita");
  await a.vai("?tv");
  if (!await a.cobriu()) falha("?tv não toca de novo");
  await a.fecha();
  a = await abre(janela);
  await a.vai("#dot");
  if (await a.cobriu()) falha("tocou para quem chegou com endereço direto");
  await a.fecha();
  // sem placa de vídeo, o site abre direto
  a = await abre(janela, SEM_PLACA);
  await a.vai("");
  if (await a.saiu(2500)) await a.livre("sem placa de vídeo"); else falha("sem placa de vídeo, o site não abriu direto");
  await a.fecha();
  // a cena, com o nome em duas linhas e em uma. Shader quebrado não dá erro na
  // página (o site abre direto): só aqui ele aparece
  if (w <= 1024) {
    a = await abre(w <= 640 ? { width: 390, height: 400 } : { width: 700, height: 320 }, CENA_MEDIDA);
    await a.vai("");
    if (await a.saiu(9000)) await a.livre("no fim da cena"); else falha("a cena não terminou");
    const c = await a.pg.evaluate(() => window.cena);
    if (c.quadros < 30 || c.luz < 100 || c.erro) falha("a cena não desenhou: " + JSON.stringify(c));
    await a.vai("?tv");
    if (!await a.pg.waitForFunction(() => window.cena.quadros > 8, null, { timeout: 6000 }).then(() => true, () => false)) falha("a cena não começou com ?tv");
    await a.pg.keyboard.press("Tab");
    if (await a.saiu(1200)) await a.livre("depois de pular"); else falha("uma tecla não pulou");
    await a.fecha();
  }
  return f;
}

/* 14. capítulos da seção de IA: um aberto por vez. A linha tocada não pode
   sair do lugar, "A seguir" pousa no próximo e recolher devolve ao título. */
async function conferirCapitulos(pg, celular, foto) {
  const f = [], n = await pg.locator(".ia-cap").count();
  const falha = (det) => f.push({ regra: "capitulo", det });
  const topo = (i) => pg.locator(".ia-capt").nth(i).evaluate((e) => Math.round(e.getBoundingClientRect().top));
  const abertos = () => pg.evaluate(() => [...document.querySelectorAll(".ia-cap")].map((c, i) => c.classList.contains("aberto") && c.querySelector(".ia-capt").getAttribute("aria-expanded") === "true" && !c.querySelector(".ia-corpo").hasAttribute("hidden") ? i + 1 : 0).filter(Boolean).join());
  if (n !== 4) falha("esperava 4, achei " + n);
  if (await abertos()) falha("chegou com capítulo aberto: " + await abertos());
  const mede = async (nome) => {
    await pg.waitForTimeout(650);
    for (const x of [...await pg.evaluate(medir, { celular, piso: PISO_LETRA, sangrias: SANGRIAS, so: ".col-ia" }), ...await pg.evaluate(medirEixos, false)]) f.push({ ...x, det: nome + ": " + x.det });
  };
  for (let i = 0; i < n; i++) {
    const b = pg.locator(".ia-capt").nth(i);
    await b.evaluate((e) => e.scrollIntoView({ block: "center" }));
    const antes = await topo(i);
    try { await b.click({ timeout: 3000 }); } catch (e) { f.push({ regra: "clique-bloqueado", det: "capítulo " + (i + 1) }); continue; }
    if (await abertos() !== String(i + 1)) falha("toquei no " + (i + 1) + ", abertos: " + await abertos());
    if (Math.abs(await topo(i) - antes) > 2) falha("a linha " + (i + 1) + " andou " + (await topo(i) - antes) + "px ao abrir");
    await mede("capítulo " + (i + 1));
    if (foto) await pg.locator(".ia-cap").nth(i).screenshot({ path: foto + "-capitulo-" + (i + 1) + ".png" });
  }
  await pg.locator(".ia-capt").first().click();
  // espera o capítulo acabar de abrir, como uma pessoa: até lá "A seguir" está
  // escondido, e o clique do teste às vezes caía no texto ao lado
  await pg.waitForFunction(() => !document.getAnimations().some((a) => a.effect.target && a.effect.target.matches(".ia-corpo")));
  for (let i = 0; i < n - 1; i++) {
    try { await pg.locator(".ia-cap").nth(i).locator(".ia-segue").click({ timeout: 3000 }); }
    catch (e) { falha("A seguir, do " + (i + 1) + ": não recebeu o clique; abertos " + await abertos()); return f; }
    const y = await topo(i + 1);
    if (await abertos() !== String(i + 2) || y < 30 || y > 160) falha("A seguir, do " + (i + 1) + ": abertos " + await abertos() + ", título a " + y + "px");
  }
  await pg.locator(".ia-cap").last().locator(".ia-volta").click();
  if (await abertos() || await topo(n - 1) < 30) falha("recolher: abertos " + await abertos() + ", título a " + await topo(n - 1) + "px");
  return f;
}

function estrutura() {
  const q = (s) => document.querySelectorAll(s).length;
  return {
    secoes: q("main > section, body > section, section[id]"),
    linhas: q(".row"),
    paineis: [...document.querySelectorAll(".row .panel")].map((p) => p.querySelectorAll("img").length + "img/" + p.querySelectorAll("a[href]").length + "link"),
    telas: q("[data-tela]"),
    escrita: q(".esc-item"),
    capitulos: q(".ia-cap .ia-corpo") + "/" + q(".ia-capt") + "/" + q(".ia-segue"),
    competencias: q("#competencias li, #skills li"),
  };
}

(async () => {
  /* WebGL feito pelo processador: é com ele que a cena da entrada é conferida */
  const navegador = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  /* a entrada tem conferência própria; as outras medem a página já sem ela */
  const cru = { newContext: navegador.newContext.bind(navegador) };
  navegador.newContext = async (o) => { const c = await cru.newContext(o); await c.addInitScript(SEM_ENTRADA); return c; };
  const todas = [];
  const estruturas = {};
  for (const [lingua, rota] of LINGUAS) {
    for (const w of LARGURAS) {
      const celular = w <= 640;
      const ctx = await navegador.newContext({ viewport: { width: w, height: celular ? 844 : 900 }, reducedMotion: "reduce", hasTouch: celular, isMobile: celular });
      const pg = await ctx.newPage();
      const erros = [];
      pg.on("pageerror", (e) => erros.push(String(e)));
      pg.on("console", (m) => { if (m.type() === "error" && !/ERR_|net::|Failed to load resource/.test(m.text())) erros.push(m.text()); });
      pg.on("response", (r) => { if (r.url().startsWith(BASE) && r.status() >= 400) erros.push(r.status() + " " + r.url()); });
      // terceiros (analytics, pixel, YouTube) não entram no teste
      await pg.route((u) => !u.href.startsWith(BASE) && !/fonts\.(googleapis|gstatic)\.com/.test(u.href), (r) => r.abort());
      await pg.goto(BASE + rota, { waitUntil: "load" });
      await pg.addStyleTag({ content: CONGELA });
      await pg.evaluate(() => document.fonts.ready);
      // rola até o fim para disparar as revelações por rolagem e carregar as imagens
      await pg.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 15)); } window.scrollTo(0, 0); });
      await pg.waitForTimeout(300);
      if (!estruturas[lingua] && w === 1440) estruturas[lingua] = await pg.evaluate(estrutura);
      const anota = (estado, fs_) => fs_.forEach((f) => todas.push({ lingua, w, estado, ...f }));
      anota("página", await pg.evaluate(medir, { celular, piso: PISO_LETRA, sangrias: SANGRIAS }));
      anota("alinhamento", await pg.evaluate(medirEixos, false));
      if (w === 390 || w === 820 || w === 1280 || w === 1440) await pg.screenshot({ path: path.join(SAIDA, `${lingua}-${w}.png`), fullPage: true });
      anota("capítulos da seção de IA", await conferirCapitulos(pg, celular, w === 390 || w === 1440 ? path.join(SAIDA, `${lingua}-${w}`) : ""));
      anota("CV aberto", await conferirCV(pg, celular, w === 390 || w === 820 || w === 1440 ? path.join(SAIDA, `${lingua}-${w}`) : ""));
      // cada linha de Trabalho aberta, uma de cada vez (o site fecha as outras)
      const n = await pg.locator(".row .row-name").count();
      for (let i = 0; i < n; i++) {
        const b = pg.locator(".row .row-name").nth(i);
        // centro da tela: no celular o pé tem a barra de cenas fixa
        await b.evaluate((e) => e.scrollIntoView({ block: "center" }));
        // o nome da linha tem de receber o clique: se outra coisa está por
        // cima (rail, barra, outra linha), é falha — e o teste segue
        try { await b.click({ timeout: 3000 }); }
        catch (err) {
          const quem = await b.evaluate((e) => { const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.left + Math.min(20, r.width / 2), r.top + r.height / 2); return x ? x.tagName.toLowerCase() + (x.className && typeof x.className === "string" ? "." + x.className.split(" ")[0] : "") + " \"" + (x.textContent || "").trim().slice(0, 20) + "\"" : "?"; });
          todas.push({ lingua, w, estado: "clique", regra: "clique-bloqueado", det: "nome da linha " + (i + 1) + " coberto por " + quem });
          await b.evaluate((e) => e.click());
        }
        await pg.waitForTimeout(250);
        const idx = await b.evaluate((e) => e.closest(".row").querySelector(".row-idx").textContent.trim());
        anota("linha " + idx + " aberta", await pg.evaluate(medir, { celular, piso: PISO_LETRA, sangrias: SANGRIAS, so: ".row.open" }));
        anota("linha " + idx + " aberta", await pg.evaluate(medirEixos, true));
        if (w === 390 || w === 1280) { const row = b.locator("xpath=ancestor::li[1]"); await row.screenshot({ path: path.join(SAIDA, `${lingua}-${w}-linha-${idx}.png`) }); }
      }
      await b_fecha(pg);
      anota("faixa Exibido em, rede lenta", await conferirFaixa(navegador, w, rota));
      if (celular) anota("chegada pela barra do pé", await conferirChegada(navegador, w, rota));
      if (w === 390 || w === 1024 || w === 1440) anota("endereço direto da seção", await conferirPouso(navegador, w, rota));
      if (w === 390 || w === 820 || w === 1440) anota("entrada", await conferirEntrada(cru, w, rota));
      erros.forEach((e) => todas.push({ lingua, w, estado: "console", regra: "erro-js", det: e }));
      await ctx.close();
    }
  }
  // 7. PT e EN iguais
  const pt = estruturas.pt, en = estruturas.en;
  if (pt && en) for (const k of Object.keys(pt)) if (JSON.stringify(pt[k]) !== JSON.stringify(en[k])) todas.push({ lingua: "pt×en", w: "-", estado: "estrutura", regra: "pt-en-diferentes", det: k + ": PT " + JSON.stringify(pt[k]) + " / EN " + JSON.stringify(en[k]) });
  await navegador.close();

  // relatório: agrupa a mesma falha vista em vários tamanhos
  const grupos = new Map();
  for (const f of todas) { const k = f.lingua + "|" + f.estado + "|" + f.regra + "|" + f.det; if (!grupos.has(k)) grupos.set(k, { ...f, ws: [] }); grupos.get(k).ws.push(f.w); }
  const linhas = [...grupos.values()].map((g) => `- **${g.regra}** · ${g.lingua.toUpperCase()} · ${g.estado} · ${g.ws.length === LARGURAS.length ? "todas as larguras" : g.ws.join(", ") + "px"}\n  ${g.det}`);
  const md = `# QA do site\n\n${LARGURAS.length} larguras × 2 línguas × página + ${13} linhas abertas.\n\n` + (linhas.length ? `## ${linhas.length} falha(s)\n\n${linhas.join("\n")}\n` : "## Tudo certo ✓\n");
  fs.writeFileSync(path.join(SAIDA, "relatorio.md"), md);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
  console.log(md);
  process.exit(linhas.length ? 1 : 0);
})();
async function b_fecha() {}
