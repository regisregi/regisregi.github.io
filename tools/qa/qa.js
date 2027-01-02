/* Controle de qualidade do site (tools/qa/qa.js)
 *
 * POR QUE EXISTE: em dez/2026 uma mudança na seção Escrita deixou a vitrine
 * por cima do texto em notebooks e, de carona, esticou o mosaico da
 * Maracutaia para fora da coluna. Ninguém viu porque cada um olhou só o
 * tamanho de tela da sua mudança. Este script olha TODOS os tamanhos, nas
 * DUAS línguas, com CADA linha aberta (os 13 trabalhos e os 4 capítulos da
 * seção de IA), e reprova o que quebra as regras da casa:
 *
 *   1. nada cobre texto (texto sobre texto, imagem ou cena sobre texto), e
 *      texto nenhum é cortado pela própria caixa;
 *   2. nada sai da coluna (filho de grade mais largo que a célula) nem da tela;
 *   3. a página não rola de lado;
 *   4. letra nunca abaixo de .7rem (11,2px);
 *   5. alvo de toque com pelo menos 24px, e 44px nos controles fixos do celular;
 *   6. imagem quebrada, imagem sem alt, link interno (#) sem destino, erro de JS;
 *   7. PT e EN com a mesma estrutura (seções, linhas, imagens por painel);
 *   8. o CV abre no visualizador: páginas desenhadas, controles inteiros na
 *      tela e no tamanho de toque, a linha do tempo e o menu de seções levam
 *      aonde dizem, contato acessível em pouco mais de um segundo e inteiro
 *      também em janela baixa, e a página volta ao lugar ao fechar, mesmo com
 *      o navegador demorando a voltar no histórico (a sala de vídeo também);
 *   9. no celular baixo (560px de altura), tocar em cada seção da guia do pé
 *      mostra o conteúdo dela na hora, e os nomes da guia cabem inteiros;
 *  10. a prateleira "Exibido em" nasce do tamanho final (imagens atrasadas não
 *      empurram nada) e as setas andam até a última;
 *  11. o endereço direto de uma seção (regisregi.com/#gestao) pousa no título
 *      dela, mesmo com as fontes atrasadas (390, 1024 e 1440);
 *  12. um eixo só: títulos, frases, miniaturas e textos começam na mesma
 *      margem, e o que fecha à direita fecha na mesma margem;
 *  13. a entrada (a TV acorda) toca uma vez, termina sozinha e devolve a página
 *      inteira; qualquer tecla pula; não toca com endereço direto nem na
 *      segunda página da visita. A cena desenha de verdade (WebGL), e sem
 *      placa de vídeo o site abre direto;
 *  14. as linhas: chegam fechadas, abrem uma por vez, pousam à vista, cabem na
 *      tela do computador, fecham com Esc, e "Abrir todos" abre e recolhe;
 *  15. a abertura: os destaques passam sozinhos, param quando a pessoa escolhe,
 *      a pausa pausa; o nome é desenhado, e fica parado quando a placa de
 *      vídeo falha (nunca um vazio no lugar do nome). Em tela baixa, nenhum
 *      destaque entra debaixo da barra do topo;
 *  16. as cenas desenhadas (canvas) desenham e andam.
 *  17. o celular é leve e arrumado: a frase à mão e os riscos da Escrita aparecem
 *      quando se chega em cada folha e não deixam camada própria para trás;
 *      nada de vidro fosco fora dos diálogos; a última fileira de pôsteres
 *      fecha na margem, a legenda fica no eixo do pôster e o play não fica em
 *      cima da arte; as bolhas de Competências fecham nas duas margens.
 *  18. das Campanhas de TV para Competências: cada uma das quatro etapas abre o
 *      capítulo certo e para na etapa certa, à vista.
 *  19. o paredão da Graus · Paredon acende e anda (também para quem pede menos
 *      movimento); sem placa de vídeo, fica a imagem pronta; e a parede para
 *      sempre longe dos reels.
 *
 * Como rodar (na raiz do repositório):
 *   python3 -m http.server 8080 &      # ou qualquer servidor estático
 *   node tools/qa/qa.js                # BASE=http://localhost:8080 por padrão
 *   node tools/qa/qa.js --rapido       # só 390, 820, 1280 e 1440
 *   LARGURAS=320,1440 LINGUAS=pt node tools/qa/qa.js   # só essas
 *   JUNTOS=2 node tools/qa/qa.js       # quantas telas ao mesmo tempo (padrão 4)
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
const LINGUAS = [["pt", "/"], ["en", "/en/"]].filter(([l]) => !process.env.LINGUAS || process.env.LINGUAS.split(",").includes(l));
const JUNTOS = +(process.env.JUNTOS || 4);
const SAIDA = path.join(__dirname, "saida");
const PISO_LETRA = 11.2;           // .7rem
const LINHAS_POR_PAGINA = 17;      // 13 trabalhos + 4 capítulos da seção de IA
/* sangrias DE PROPÓSITO: passam da coluna por desenho. Cada uma com o porquê.
   Para incluir outra, o motivo vai junto — senão o teste vira peneira. */
const SANGRIAS = [
  ".nome", ".sec-tit", ".fim-tit",   // letra grande: a caixa recua uns pixels para a TINTA da letra cair na margem
  ".panel > div",                    // o miolo do painel, que abre em altura
  ".sheet--reels", ".pista-plano",   // Paredon: a fita de quadros corre para fora da moldura
  ".vidro", ".cena", ".cena img", ".janela-img", ".fim-luz img",   // cenário atrás do vidro, maior que ele e cortado por ele
];
/* cenário: fica ATRÁS do texto por desenho, com véu ou máscara. Não conta como
   coisa que cobre texto (e o texto sobre ele tem conferência de contraste à mão). */
const FUNDOS = ".nome-luz, .humor canvas, .vidro, .parede, .dq-fundo, .fim-luz, .janela, .dq:not(.na-vez), .led";
/* estes cortam o próprio conteúdo de propósito: botão que estica, texto só para
   leitor de tela, destaque fora de cena, barra */
const VAZA = ".gel, .ia-ctl, .visually-hidden, .dq:not(.na-vez), .barra";
const opcoes = (celular, so) => ({ celular, piso: PISO_LETRA, sangrias: SANGRIAS, fundos: FUNDOS, vaza: VAZA, so });
fs.mkdirSync(SAIDA, { recursive: true });

/* congela transição e animação no estado final: o QA mede onde as coisas
   PARAM, não o meio do movimento. A rolagem suave continua: é ela que se testa
   quando uma linha abre. */
const CONGELA = `*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important;animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important}`;
const SO_CASA = (u) => !u.href.startsWith(BASE) && !/fonts\.(googleapis|gstatic)\.com/.test(u.href);   // terceiros (analytics, pixel, YouTube) não entram no teste

/* tudo o que roda dentro da página */
function medir(opts) {
  const vw = document.documentElement.clientWidth;
  const falhas = [];
  const nome = (e) => {
    let s = e.tagName.toLowerCase();
    if (e.id) s += "#" + e.id;
    if (typeof e.className === "string" && e.className.trim()) s += "." + e.className.trim().split(/\s+/).slice(0, 2).join(".");
    const sec = e.closest("section[id], .linha");
    const row = e.closest(".linha");
    const onde = row ? "linha " + row.querySelector(".panel").id : sec ? "#" + sec.id : "";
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
      for (const r of rg.getClientRects()) { const v = recorte(e, r); if (v) { const h = v.b - v.t; textos.push({ e, v: { l: v.l, r: v.r, t: v.t + h * 0.2, b: v.b - h * (e.closest(".nome") ? 0.21 : 0.12) } }); } }
    }
  }
  // mídias e caixas que podem cobrir texto
  const caixas = [];
  for (const e of raiz.querySelectorAll("img, video, svg, canvas, iframe, .mod, .esc-folha")) {
    if (fixo(e) || escondido(e) || rolante(e) || e.closest(opts.fundos)) continue;
    const v = recorte(e, e.getBoundingClientRect()); if (v) caixas.push({ e, v });
  }
  // 1. nada cobre texto
  const vistos = new Set();
  for (let i = 0; i < textos.length; i++) {
    const a = textos[i];
    for (let j = i + 1; j < textos.length; j++) {
      const b = textos[j];
      if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue;
      const ta = a.e.closest(".nome, .fim-tit"); if (ta && ta === b.e.closest(".nome, .fim-tit")) continue;   // linhas do mesmo titulo
      if (cruza(a.v, b.v, 2)) { const k = nome(a.e) + "|" + nome(b.e); if (!vistos.has(k)) { vistos.add(k); falhas.push({ el: a.e, regra: "texto-sobre-texto", det: nome(a.e) + " \"" + a.e.textContent.trim().slice(0, 25) + "\" × " + nome(b.e) + " \"" + b.e.textContent.trim().slice(0, 25) + "\"" }); } }
    }
    for (const c of caixas) {
      if (c.e.contains(a.e) || a.e.contains(c.e)) continue;
      // texto escrito por cima de propósito (legenda dentro da vitrine etc.) mora DENTRO da caixa no DOM; o resto não pode tocar
      if (c.e.parentElement && c.e.parentElement.contains(a.e) && cs(a.e).position === "absolute") continue;
      if (cruza(a.v, c.v, 2)) { const k = nome(a.e) + "|" + nome(c.e); if (!vistos.has(k)) { vistos.add(k); falhas.push({ el: a.e, regra: "cobre-texto", det: nome(c.e) + " por cima de " + nome(a.e) + " \"" + a.e.textContent.trim().slice(0, 30) + "\"" }); } }
    }
  }
  // texto cortado pela propria caixa
  for (const e of todos) {
    if (escondido(e) || rolante(e)) continue;
    const c = cs(e); if (c.overflowX === "visible" || /auto|scroll/.test(c.overflowX)) continue;
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) falhas.push({ el: e, regra: "texto-cortado", det: nome(e) + " \"" + e.textContent.trim().slice(0, 40) + "\" " + e.scrollWidth + ">" + e.clientWidth });
  }
  /* legenda da peça: não encosta na vizinha (a conta inclui a seta, que é ::after
     e escapa de quem mede só o texto) e não parte palavra no meio */
  for (const e of document.querySelectorAll(".sheet figcaption, .peca-modulos span:not(.mod)")) {
    if (escondido(e) || !e.clientWidth) continue;
    const viz = e.parentElement.nextElementSibling, r = e.getBoundingClientRect(), v = viz && viz.getBoundingClientRect();
    const ate = r.left + Math.max(e.scrollWidth, r.width);
    if (v && v.left > r.left && v.top < r.bottom && ate > v.left - 2) falhas.push({ el: e, regra: "legenda-invade", det: "\"" + e.textContent.trim() + "\" passa " + Math.round(ate - v.left) + "px da legenda vizinha" });
    const anda = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n; (n = anda.nextNode());) for (const m of n.data.matchAll(/\S+/g)) {
      const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
      if (new Set([...rg.getClientRects()].map((q) => Math.round(q.top))).size > 1) falhas.push({ el: e, regra: "palavra-partida", det: "\"" + m[0] + "\"" });
    }
  }
  // texto recortado por um ancestral que esconde
  for (const e of todos) {
    if (fixo(e) || escondido(e) || rolante(e) || e.closest(opts.vaza)) continue;
    const nos = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()); if (!nos.length) continue;
    for (const n of nos) { const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) { if (r.width < 1) continue; const v = recorte(e, r); if (!v || v.l > r.left + 1.5 || v.r < r.right - 1.5) { falhas.push({ el: e, regra: "texto-recortado", det: nome(e) + " \"" + e.textContent.trim().slice(0, 40) + "\" " + Math.round(r.left) + "-" + Math.round(r.right) + " visivel " + (v ? Math.round(v.l) + "-" + Math.round(v.r) : "nada") }); break; } } }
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
function medirEixos() {
  const f = [], vw = document.documentElement.clientWidth, borda = parseFloat(getComputedStyle(document.querySelector("section.sec")).paddingLeft);
  const ver = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && e.checkVisibility(); };   // linha fechada não conta
  const cobra = (seletor, quer, lado, folga) => {
    for (const e of document.querySelectorAll(seletor)) {
      if (!ver(e)) continue;
      const r = e.getBoundingClientRect(), tem = lado === "esquerda" ? r.left : r.right, l = e.closest(".linha");
      if (Math.abs(tem - quer) > folga) f.push({ el: l ? l.querySelector(".panel").id : "", regra: "fora-do-eixo", det: (l ? l.querySelector(".panel").id + " " : "") + e.tagName.toLowerCase() + "." + String(e.className.baseVal || e.className).split(" ").slice(0, 2).join(".") + ": " + lado + " em " + Math.round(tem) + "px, devia ser " + Math.round(quer) });
    }
  };
  cobra(".trilho > li:first-child .poster-arte, .frente:first-child, .grupo-tit, .janela, .duas > :first-child, .provas, .chave, .colunas, .coluna:first-child, .esc-item:first-child, .obra-texto > *, .ia-corpo > *:not(.ia-ctl), .fim .pilula:first-child, .rodape > :first-child", borda, "esquerda", 1.6);
  cobra(".sec-tit, .fim-tit", borda, "esquerda", 6);      // letra grande: recuada para a tinta cair na margem
  cobra(".gel, .frentes, .colunas, .esc, .cabeca, .barra-fim", vw - borda, "direita", 1.6);
  /* 17. pôsteres e bolhas no celular. O dono viu em 31/12/2026: cinco pôsteres em
     três colunas deixavam um buraco à direita, o play tampava o título do filme
     ("acho que vale centralizar"), e as bolhas de Competências quebravam quase
     uma por linha, encostadas à esquerda. */
  for (const s of document.querySelectorAll(".obra .sheet:not(.sheet--reels)")) {
    if (!ver(s)) continue;
    const id = s.closest(".linha").querySelector(".panel").id, q = [...s.children].map((e) => e.getBoundingClientRect()), pe = Math.max(...q.map((r) => r.top));
    const fim = Math.max(...q.filter((r) => pe - r.top < 4).map((r) => r.right)), quer = s.getBoundingClientRect().right;
    if (vw <= 520 && Math.abs(fim - quer) > 1.6) f.push({ el: id, regra: "fileira-aberta", det: id + ": a última fileira de pôsteres termina em " + Math.round(fim) + "px, devia fechar em " + Math.round(quer) });
    if (vw <= 860 && [...s.querySelectorAll("a[aria-haspopup]")].some((a) => getComputedStyle(a, "::after").backgroundImage !== "none")) f.push({ el: id, regra: "play-na-arte", det: id + ": o play está em cima do pôster" });
    if (vw <= 860) for (const e of s.children) {
      const g = document.createRange(), c = e.querySelector("figcaption"), p = e.getBoundingClientRect(); if (!c) continue;
      g.selectNodeContents(c); const t = g.getBoundingClientRect(), d = Math.abs((t.left + t.right) / 2 - (p.left + p.right) / 2);
      // nome seguido de seta (↗): quem fica no eixo é o par, e o nome sai metade da seta
      if (d > (getComputedStyle(c, "::after").content === "none" ? 1.6 : 9)) f.push({ el: id, regra: "legenda-fora-do-eixo", det: id + ": \"" + c.textContent + "\" está a " + Math.round(d) + "px do meio do pôster" });
    }
  }
  if (vw <= 600) for (const u of document.querySelectorAll(".coluna ul")) {
    if (!ver(u)) continue;
    const m = u.getBoundingClientRect(), linhas = {}, frente = u.parentNode.querySelector("h3").textContent;
    for (const b of u.children) {
      const r = b.getBoundingClientRect(), g = document.createRange(), y = Math.round(r.top); g.selectNodeContents(b); const t = g.getBoundingClientRect();
      (linhas[y] = linhas[y] || []).push(r);
      if (Math.min(t.left - r.left, r.right - t.right) < 5) f.push({ el: frente, regra: "bolha-apertada", det: "\"" + b.textContent + "\" encosta na borda da bolha" });
    }
    for (const y in linhas) { const i = Math.min(...linhas[y].map((r) => r.left)), d = Math.max(...linhas[y].map((r) => r.right)); if (Math.abs(i - m.left) > 1.6 || Math.abs(d - m.right) > 1.6) f.push({ el: frente, regra: "fileira-aberta", det: frente + ": uma fileira de bolhas não fecha nas duas margens" }); }
  }
  return f;
}

/* 8. visualizador do CV (js/cv.js). O PDF chega sozinho do Drive: se um dia
   vier um que o visualizador não desenha, é aqui que aparece. */
/* Espera o tempo pedido E que a página tenha desenhado quadros nesse meio. A máquina
   do GitHub às vezes passa meio segundo sem desenhar nenhum, e a conferência olhava
   uma página que ainda não tinha tido a chance de reagir (31/12/2026). Nunca espera
   menos que o pedido: em aparelho normal, dá no mesmo. */
const pausa = (pg, ms) => Promise.all([pg.waitForTimeout(ms), pg.evaluate((n) => Promise.race([
  new Promise((pronto) => { (function quadro() { if (n-- > 0) requestAnimationFrame(quadro); else pronto(); })(); }),
  new Promise((pronto) => setTimeout(pronto, 8000)),
]), Math.max(4, Math.round(ms / 40)))]);
const VOLTA_LENTA = () => { const b = history.back.bind(history); history.back = () => setTimeout(b, 400); };
/* a sala de vídeo devolve a página ao lugar, também com o histórico lento */
async function conferirSala(navegador, w, rota) {
  const f = [], celular = w <= 860;
  const ctx = await navegador.newContext({ viewport: { width: w, height: celular ? 697 : 900 }, reducedMotion: "reduce", hasTouch: celular, isMobile: celular });
  const pg = await ctx.newPage();
  await pg.route(SO_CASA, (r) => r.abort());
  await pg.goto(BASE + rota, { waitUntil: "load" });
  // A Fábrica já chega aberta (é a linha 1)
  const capa = pg.locator("#p-fabrica .sheet a[aria-haspopup]").first();
  await capa.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
  await pausa(pg, 200);
  await pg.evaluate(VOLTA_LENTA);
  const antes = await pg.evaluate(() => window.scrollY);
  await capa.click({ timeout: 5000 }).catch(() => {});
  const abriu = await pg.waitForFunction(() => { const d = document.querySelector("dialog[open]"); return d && d.querySelector("iframe"); }, null, { timeout: 6000 }).then(() => true, () => false);
  if (!abriu) f.push({ regra: "video-nao-abre", det: "tocar no pôster não abriu o trailer" });
  else {
    await pg.keyboard.press("Escape");
    await pg.waitForFunction(() => !document.querySelector("dialog[open]") && !document.body.style.position && !(history.state && history.state.proj), null, { timeout: 8000 }).catch(() => {});
    await pausa(pg, 250);
    const y = await pg.evaluate(() => window.scrollY);
    if (Math.abs(y - antes) > 2) f.push({ regra: "video-nao-volta", det: "abriu em " + Math.round(antes) + "px e, ao fechar, a página foi para " + Math.round(y) });
  }
  await ctx.close();
  return f;
}
async function conferirCV(pg, celular, foto) {
  const f = [];
  const falha = (regra, det) => f.push({ regra, det });
  await pg.evaluate(() => window.scrollTo({ top: 700, behavior: "instant" }));   // com a rolagem suave da casa a página ainda estaria a caminho
  const antes = await pg.evaluate(() => window.scrollY);
  await pg.locator(".barra [data-cv]").click();
  try { await pg.waitForSelector(".cvw-folha.is-pronta canvas", { timeout: 15000 }); }
  catch (err) { falha("cv-nao-abre", "nenhuma página do PDF foi desenhada em 15s"); return f; }
  await pausa(pg, 1700);        // a entrada das páginas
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
  await pausa(pg, 500);
  if ((await larg()) <= antesL) falha("cv-nao-amplia", "a página clicada não cresceu");
  (await olhar("leitura do CV")).forEach((x) => falha(...x));
  await pg.locator(".cvw-voltar").click();
  await pausa(pg, 500);
  // a linha do tempo leva à página pedida, e ela chega desenhada
  const deu = (f, arg, ms) => pg.waitForFunction(f, arg, { timeout: ms }).then(() => true, () => false);
  await pg.evaluate(() => { const t = document.querySelector(".cvw-trilho input"); t.value = 4; t.dispatchEvent(new Event("input", { bubbles: true })); });
  if (!(await deu(() => { const p = document.querySelectorAll(".cvw-folha")[3], x = p.getBoundingClientRect().left; return p.matches(".is-pronta") && x > -2 && x < innerWidth / 2; }, null, 15000))) falha("cv-linha-do-tempo", "a página 4 não chegou desenhada");
  // o menu de seções nasce do sumário do PDF. Sem sumário, sai da tela; nunca fica vazio
  if (!(await deu(() => { const m = document.querySelector(".cvw-abas"); return m.querySelector("button") || !m.checkVisibility(); }, null, 8000))) falha("cv-menu", "o menu de seções ficou vazio na tela");
  else if (await pg.locator(".cvw-abas button").count()) {
    await pg.locator(".cvw-abas button").last().click();
    if (!(await deu(() => document.querySelector(".cvw-abas button:last-child").hasAttribute("aria-current"), null, 5000))) falha("cv-menu", "tocar na última seção não leva a ela");
  }
  await pg.locator(".cvw-conversar").click();
  await pausa(pg, 1600);
  (await olhar("contato do CV")).forEach((x) => falha(...x));
  if (foto) await pg.screenshot({ path: foto + "-cv-contato.png" });
  /* em janela baixa o painel de contato ainda cabe inteiro. Notebook de 1366×768
     deixa uns 600px para a página; celular com as barras do navegador, uns 560.
     Em dez/2026 os últimos botões ficavam escondidos numa rolagem de dentro. */
  const tela = pg.viewportSize(), baixa = tela.width <= 640 ? 560 : tela.width > 860 ? 600 : 0;
  for (const h of [tela.height, baixa].filter(Boolean)) {
    if (h !== tela.height) { await pg.setViewportSize({ width: tela.width, height: h }); await pausa(pg, 700); }
    const sobra = () => { const c = document.querySelector(".cvw-fim"), q = c.closest(".cvw-palco"); return Math.round(Math.max(c.scrollHeight - c.clientHeight, c.getBoundingClientRect().bottom - q.getBoundingClientRect().bottom)); };
    await pg.waitForFunction("(" + sobra + ")() <= 1", null, { timeout: 5000 }).catch(() => {});   // máquina carregada demora a refazer as contas
    const falta = await pg.evaluate(sobra);
    if (falta > 1) falha("cv-contato-cortado", "janela de " + h + "px de altura: faltam " + falta + "px para o painel de contato caber");
  }
  if (baixa) { await pg.setViewportSize(tela); await pausa(pg, 500); }
  /* Em aparelho lento o navegador volta no histórico DEPOIS de o CV fechar, e aí
     devolvia a página ao topo. O GitHub pegou uma vez, por sorte (31/12/2026);
     aqui a demora é de propósito, para pegar sempre. */
  await pg.evaluate(VOLTA_LENTA);
  await pg.locator(".cvw-x").click();
  // espera fechar (máquina carregada demora mais), e só então confere
  await pg.waitForFunction(() => !document.getElementById("cvw").open && !document.body.style.position && !(history.state && history.state.cv), null, { timeout: 8000 }).catch(() => {});
  await pausa(pg, 250);
  const depois = await pg.evaluate(() => ({ y: window.scrollY, aberto: document.getElementById("cvw").open, preso: document.body.style.position }));
  if (depois.aberto || depois.preso || Math.abs(depois.y - antes) > 2) falha("cv-nao-fecha", JSON.stringify({ antes, ...depois }));
  return f;
}

/* 9. blocos que entram com a rolagem (.surge). Em dez/2026 Competências cresceu
   e, em celular, ficou em branco: a revelação pedia 12% do bloco na tela, mais
   do que a tela tem. A página de cima é alta (844px) e não pegava; aqui a tela
   é baixa, como a de um celular pequeno com a barra do navegador. */
async function conferirChegada(navegador, w, rota) {
  const f = [];
  const ctx = await navegador.newContext({ viewport: { width: w, height: 560 }, reducedMotion: "reduce", hasTouch: true, isMobile: true });
  const pg = await ctx.newPage();
  await pg.route(SO_CASA, (r) => r.abort());
  await pg.goto(BASE + rota, { waitUntil: "load" });
  await pg.evaluate(() => document.fonts.ready);
  for (const id of await pg.evaluate(() => [...document.querySelectorAll(".guia a")].map((a) => a.dataset.sec))) {
    await pg.evaluate((i) => document.getElementById(i).scrollIntoView({ behavior: "instant" }), id);
    await pausa(pg, 500);
    const vazios = await pg.evaluate(() => [...document.querySelectorAll(".surge:not(.veio)")].filter((e) => {
      const q = e.getBoundingClientRect();
      return Math.min(q.bottom, innerHeight * .9) - Math.max(q.top, 0) > 60;
    }).map((e) => e.className));
    vazios.forEach((c) => f.push({ regra: "bloco-em-branco", det: "#" + id + ": ." + c + " está na tela e não apareceu" }));
  }
  (await pg.evaluate(() => [...document.querySelectorAll(".guia span")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.trim())))
    .forEach((n) => f.push({ regra: "texto-cortado", det: "guia do pé: " + n }));
  await ctx.close();
  return f;
}

/* 10. a prateleira "Exibido em" com a rede lenta. Em 28/12/2026 a faixa que
   existia ali mudava de largura quando as imagens chegavam, e o Safari do
   iPhone piscava. A prateleira não anda sozinha, mas a regra ficou: nada na
   abertura muda de tamanho quando as imagens chegam. */
async function conferirFila(navegador, w, rota) {
  const f = [];
  const ctx = await navegador.newContext({ viewport: { width: w, height: 844 }, reducedMotion: "reduce" });
  const pg = await ctx.newPage();
  let solta; const chegou = new Promise((r) => { solta = r; });
  await pg.route(SO_CASA, (r) => r.abort());
  await pg.route((u) => /\/assets\/.*\.(webp|jpg|png|svg)$/.test(u.pathname), async (r) => { await chegou; await r.continue().catch(() => {}); });
  await pg.goto(BASE + rota, { waitUntil: "domcontentloaded" });
  await pg.evaluate(() => document.fonts.ready);
  const mede = () => pg.evaluate(() => { const t = document.querySelector(".fila--exibido .trilho"), s = t.closest("section"); return { cartoes: t.children.length, largura: t.scrollWidth, altura: Math.round(s.offsetHeight), topo: Math.round(s.getBoundingClientRect().top + scrollY) }; });
  const antes = await mede();
  solta();
  await pg.waitForLoadState("load");
  await pg.evaluate(async () => { const t = document.querySelector(".fila--exibido .trilho"); t.scrollIntoView({ block: "center", behavior: "instant" }); for (const i of t.querySelectorAll("img")) i.loading = "eager"; await Promise.all([...t.querySelectorAll("img")].map((i) => i.decode().catch(() => {}))); });
  const depois = await mede();
  if (JSON.stringify(antes) !== JSON.stringify(depois)) f.push({ regra: "fila-muda-de-tamanho", det: "Exibido em: " + JSON.stringify(antes) + " antes das imagens, " + JSON.stringify(depois) + " depois" });
  /* computador: a seta anda até o fim e some lá; a de voltar aparece */
  if (await pg.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches)) {
    const seta = pg.locator(".fila--exibido .seta--prox");
    if (!await seta.count()) f.push({ regra: "seta", det: "a prateleira não tem seta" });
    else {
      for (let i = 0; i < depois.cartoes && !await seta.evaluate((e) => e.classList.contains("some")); i++) { await seta.evaluate((e) => e.click()); await pausa(pg, 420); }
      const fim = await pg.evaluate(() => { const t = document.querySelector(".fila--exibido .trilho"); return { falta: Math.round(t.scrollWidth - t.clientWidth - t.scrollLeft), prox: document.querySelector(".seta--prox").classList.contains("some"), ant: document.querySelector(".seta--ant").classList.contains("some") }; });
      if (fim.falta > 4 || !fim.prox || fim.ant) f.push({ regra: "seta", det: "no fim da prateleira: " + JSON.stringify(fim) });
    }
  }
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
    await pg.route(SO_CASA, (r) => r.abort());
    await pg.route((u) => /\.(woff2?|ttf|otf)$/.test(u.pathname), async (r) => { await new Promise((z) => setTimeout(z, 500)); await r.continue().catch(() => {}); });
    await pg.goto(BASE + rota + "#" + alvo, { waitUntil: "load" });
    await pg.evaluate(() => document.fonts.ready);
    await pausa(pg, 900);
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
    await pg.route(SO_CASA, (r) => r.abort());
    return {
      pg, fecha: () => ctx.close(),
      vai: (fim) => pg.goto(BASE + rota + fim, { waitUntil: "domcontentloaded" }),
      cobriu: () => pg.evaluate(() => !!window.cobriu),
      saiu: (prazo) => pg.waitForFunction(() => !document.documentElement.classList.contains("tv") && !document.querySelector(".tv-entrada"), null, { timeout: prazo }).then(() => true, () => false),
      livre: async (quando) => {
        await pausa(pg, 400);
        const r = await pg.evaluate(() => ({ t: document.querySelector("main").style.transform, topo: +getComputedStyle(document.querySelector(".barra")).opacity, x: document.elementFromPoint(innerWidth / 2, innerHeight / 2).className }));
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

/* 14. as linhas (trabalhos e capítulos da seção de IA). Uma aberta por vez em
   cada seção: a que se toca abre, sobe até o alto se não couber onde está, e a
   de cima fecha fora da vista. Medida depois que a rolagem assenta. */
const ASSENTOU = (id) => {
  const l = document.getElementById(id).closest(".linha"), y = scrollY;
  const ok = l.classList.contains("open") && l.closest("section").querySelectorAll(".linha.open").length === 1 && window.qaY === y;
  window.qaN = ok ? (window.qaN || 0) + 1 : 0; window.qaY = y;
  return window.qaN > 6;
};
async function conferirLinhas(pg, w, celular, anota, foto) {
  const alto = pg.viewportSize().height, botoes = pg.locator(".linha .row-name"), n = await botoes.count();
  if (n !== LINHAS_POR_PAGINA) anota("página", [{ regra: "contagem", det: n + " linhas, esperava " + LINHAS_POR_PAGINA }]);
  const abertas = await pg.evaluate(() => [...document.querySelectorAll(".linha.open .panel")].map((p) => p.id));
  if (abertas.join() !== "p-fabrica") anota("página", [{ regra: "linhas", det: "na chegada só a primeira vem aberta; vieram: " + (abertas.join() || "nenhuma") }]);
  for (let i = 0; i < n; i++) {
    const b = botoes.nth(i), id = await b.getAttribute("aria-controls"), onde = "linha " + id, ja = await b.evaluate((e) => e.closest(".linha").classList.contains("open"));
    await b.evaluate((e, y) => window.scrollTo({ top: e.closest(".linha").getBoundingClientRect().top + scrollY - y, behavior: "instant" }), ja ? 70 : alto * .45);
    await pausa(pg, 60);
    // o nome da linha tem de receber o clique: se outra coisa está por cima
    // (guia, barra, outra linha), é falha — e o teste segue
    try { if (!ja) await b.click({ timeout: 3000 }); }
    catch (err) {
      const quem = await b.evaluate((e) => { const r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + Math.min(20, r.width / 2), r.top + r.height / 2); return x ? x.tagName.toLowerCase() + "." + String(x.className.baseVal || x.className).split(" ")[0] : "nada"; });
      anota(onde, [{ regra: "clique-bloqueado", det: "nome da linha coberto por " + quem }]);
      await b.evaluate((e) => e.click());
    }
    await pg.mouse.move(1, 1);       // o ponteiro parado em cima de uma peça a deixaria maior que a coluna
    await pg.waitForFunction(ASSENTOU, id, { timeout: 6000 }).catch(() => anota(onde, [{ regra: "linhas", det: "não assentou: mais de uma aberta, ou a página não parou" }]));
    const r = await pg.evaluate((id) => { const q = document.getElementById(id).closest(".linha").getBoundingClientRect(); return { topo: Math.round(q.top), pe: Math.round(q.bottom), alt: Math.round(q.height) }; }, id);
    if (r.topo < 40 || (r.topo > 120 && r.pe > alto)) anota(onde, [{ regra: "pouso-errado", det: "a linha aberta parou a " + r.topo + "px do topo e termina a " + r.pe + "px, numa tela de " + alto }]);
    if (w > 1000 && id !== "cap-etapas" && r.alt > alto - 64) anota(onde, [{ regra: "nao-cabe", det: "a linha aberta tem " + r.alt + "px numa tela de " + alto }]);
    anota(onde, await pg.evaluate(medir, opcoes(celular, ".linha.open:has(#" + id + ")")));
    anota(onde, (await pg.evaluate(medirEixos)).filter((x) => x.el === id));
    if (foto) await pg.locator(".linha:has(#" + id + ")").screenshot({ path: foto + "-" + id + ".png" });
  }
  // Esc fecha a última; "Abrir todos" abre as 13 e recolhe
  await pg.keyboard.press("Escape");
  await pausa(pg, 150);
  const resta = await pg.evaluate(() => [...document.querySelectorAll(".sec:has(.lista--ia) .linha.open .panel")].map((p) => p.id));
  if (resta.length) anota("página", [{ regra: "linhas", det: "Esc não fechou " + resta }]);
  const conta = () => pg.evaluate(() => { document.querySelector(".todos").click(); return document.querySelectorAll(".sec--trabalho .linha.open").length + "/" + document.querySelectorAll(".sec--trabalho .linha").length; });
  const abriu = await conta(), fechou = await conta();
  if (abriu !== "13/13" || fechou !== "0/13") anota("página", [{ regra: "linhas", det: "Abrir todos: " + abriu + " abertas, depois de recolher " + fechou }]);
}

/* 15. a abertura. Os destaques passam sozinhos (quem marca o tempo é a
   animação da barrinha), param quando a pessoa escolhe um, e o botão pausa.
   O nome é desenhado pela placa de vídeo; antes dela, e em toda falha dela, o
   que se vê é o desenho parado, com as mesmas letras. O texto em Anton nunca
   aparece: era a "fonte antiga" que piscava no carregamento. */
const NOME = () => {
  const n = document.querySelector(".nome"), ve = [...n.querySelectorAll(".nome-base")].filter((b) => b.getBoundingClientRect().width > 50 && getComputedStyle(b).visibility === "visible");
  const r = ve.length === 1 && ve[0].getBoundingClientRect(), c = n.getBoundingClientRect();
  return { desenhado: n.classList.contains("vivo"), parado: !!r && Math.abs(r.width - c.width) < 2 && Math.abs(r.height - c.height) < 2, letraVelha: +getComputedStyle(n.querySelector(".nome-txt")).opacity > 0, tela: !!n.querySelector("canvas") };
};
async function conferirAbertura(navegador, w, rota) {
  const f = [];
  const falha = (det) => f.push({ regra: "abertura", det });
  const celular = w <= 860;
  const abre = async (preparo, tela) => {
    const ctx = await navegador.newContext({ viewport: tela || { width: w, height: celular ? 700 : 800 }, reducedMotion: "reduce", hasTouch: celular, isMobile: celular });
    if (preparo && preparo !== "SEM_NOME") await ctx.addInitScript(preparo);
    const pg = await ctx.newPage();
    if (preparo === "SEM_NOME") await pg.route("**/js/nome.js*", (r) => r.abort());
    pg.on("pageerror", (e) => falha("erro de JS: " + e));
    await pg.route(SO_CASA, (r) => r.abort());
    await pg.goto(BASE + rota, { waitUntil: "load" });
    await pausa(pg, 500);
    return { pg, vez: () => pg.evaluate(() => [...document.querySelectorAll(".dq")].findIndex((s) => s.classList.contains("na-vez"))), fecha: () => ctx.close() };
  };
  let a = await abre();
  const total = await a.pg.locator(".dq").count(), pontos = await a.pg.locator(".dq-ponto").count();
  if (total !== 6 || pontos !== 6) falha(total + " destaques e " + pontos + " pontos, esperava 6");
  // adianta o relógio da barrinha em vez de esperar os segundos de cada destaque
  // (e espera por ele: em máquina carregada a barrinha demora a nascer)
  const adianta = (k) => a.pg.waitForFunction((k) => {
    if ([...document.querySelectorAll(".dq")].findIndex((s) => s.classList.contains("na-vez")) === k) return true;
    document.querySelector(".dq-ponto.on i").getAnimations().forEach((x) => x.finish()); return false;
  }, k, { timeout: 4000, polling: 120 }).then(() => true, () => false);
  if (!await adianta(1)) falha("o segundo destaque não entrou sozinho");
  if (!await adianta(2)) falha("o terceiro destaque não entrou sozinho");
  await a.pg.locator(".dq-pausa").click(); const parou = await a.vez();
  if (!await a.pg.evaluate(() => document.querySelector(".destaque").classList.contains("parado"))) falha("a pausa não pausou");
  await a.pg.locator(".dq-ponto").nth(4).click(); await pausa(a.pg, 150);
  if (await a.vez() !== 4) falha("o ponto não leva ao destaque (parou no " + parou + ")");
  await a.pg.locator(".dq-ponto").first().click(); await pausa(a.pg, 300);
  const nome = await a.pg.evaluate(NOME);
  if (!nome.desenhado || nome.parado || nome.letraVelha) falha("o nome não foi desenhado: " + JSON.stringify(nome));
  await a.fecha();
  for (const [caso, preparo] of [
    ["sem placa de vídeo", SEM_PLACA],
    ["antes de o script do nome chegar", "SEM_NOME"],
    ["placa que recusa o desenho", () => { const g = WebGL2RenderingContext.prototype, s = g.shaderSource; g.shaderSource = function (x, t) { return s.call(this, x, t.replace("void main() {", "void main() { quebrado;")); }; }],
  ]) {
    a = await abre(preparo);
    const n = await a.pg.evaluate(NOME);
    if (n.desenhado || !n.parado || n.letraVelha) falha(caso + ": o nome sumiu " + JSON.stringify(n));
    await a.fecha();
  }
  // celular com as barras do navegador abertas, notebook baixo: o texto cabe entre a barra do topo e o pé
  for (const [largura, altura] of w === 390 ? [[320, 568], [360, 560], [390, 664]] : w === 1440 ? [[1366, 620]] : [[768, 600]]) {
    a = await abre(null, { width: largura, height: altura });
    for (let i = 0; i < total; i++) {
      await a.pg.evaluate((i) => document.querySelectorAll(".dq-ponto")[i].click(), i); await pausa(a.pg, 1250);
      const folga = await a.pg.evaluate(() => {
        const d = document.querySelector(".dq.na-vez"), nome = d.querySelector(".nome"), topos = [...d.querySelector(".dq-corpo").children].map((e) => e.getBoundingClientRect()).filter((r) => r.height).map((r) => r.top);
        if (nome) topos.push(nome.getBoundingClientRect().top - .3 * parseFloat(getComputedStyle(nome).fontSize));   // o acento do É passa da caixa
        return Math.round(Math.min(...topos) - document.querySelector(".barra").getBoundingClientRect().bottom);
      });
      if (folga < 0) falha(largura + "x" + altura + ": o destaque " + (i + 1) + " entra " + -folga + "px debaixo da barra do topo");
    }
    await a.fecha();
  }
  return f;
}

/* 18. as quatro etapas das Campanhas de TV levam à etapa certa de Competências */
async function conferirEtapas(navegador, w, rota) {
  const f = [], celular = w <= 860;
  const ctx = await navegador.newContext({ viewport: { width: w, height: celular ? 660 : 900 }, reducedMotion: "reduce", hasTouch: celular, isMobile: celular });
  for (let i = 0; i < 4; i++) {
    const pg = await ctx.newPage();
    await pg.route(SO_CASA, (r) => r.abort());
    await pg.goto(BASE + rota + "#campanhas", { waitUntil: "load" });
    await pausa(pg, 500);
    const a = pg.locator(".etapa-dia a").nth(i), alvo = await a.getAttribute("data-passo");
    await a.click({ timeout: 3000 }).catch((e) => f.push({ regra: "etapa", det: "a etapa " + alvo + " não recebeu o clique" }));
    await pg.waitForFunction((id) => document.activeElement.id === id, alvo, { timeout: 5000 }).catch(() => {});   // a página rola até lá
    await pausa(pg, 200);
    const r = await pg.evaluate((id) => { const e = document.getElementById(id), q = e && e.getBoundingClientRect(); return e && { topo: Math.round(q.top), alt: q.height, foco: document.activeElement === e }; }, alvo);
    if (!r || !r.foco || !r.alt || r.topo < 40 || r.topo > 140) f.push({ regra: "etapa", det: alvo + " não ficou à vista: " + JSON.stringify(r) });
    await pg.close();
  }
  await ctx.close();
  return f;
}

/* 16. cenas desenhadas: cada canvas de uma linha aberta tem tinta e muda. */
async function conferirCenas(navegador, w, rota) {
  const f = [];
  const celular = w <= 860;
  const ctx = await navegador.newContext({ viewport: { width: w, height: celular ? 844 : 900 }, reducedMotion: "reduce", hasTouch: celular, isMobile: celular });
  const pg = await ctx.newPage();
  await pg.route(SO_CASA, (r) => r.abort());
  await pg.goto(BASE + rota, { waitUntil: "load" });
  const ids = await pg.evaluate(() => [...document.querySelectorAll(".linha")].filter((l) => l.querySelector(".panel canvas")).map((l) => l.querySelector(".panel").id));
  if (ids.length < 4) f.push({ regra: "cena", det: "só " + ids.length + " linhas com cena desenhada" });
  for (const id of ids) {
    await pg.evaluate((id) => document.getElementById(id).closest(".linha").querySelector(".row-name").click(), id);
    await pg.waitForFunction(ASSENTOU, id, { timeout: 6000 }).catch(() => {});
    for (let k = 0, n = await pg.locator("#" + id + " canvas").count(); k < n; k++) {
      const c = pg.locator("#" + id + " canvas").nth(k);
      await c.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
      const foto = () => c.evaluate((e) => { const p = document.createElement("canvas"); p.width = 48; p.height = 30; const g = p.getContext("2d", { willReadFrequently: true }); g.drawImage(e, 0, 0, 48, 30); return [...g.getImageData(0, 0, 48, 30).data]; });
      await pausa(pg, 700); const a = await foto(); await pausa(pg, 700); const b = await foto();
      const tinta = b.reduce((s, v, i) => s + (i % 4 === 3 && v > 8 ? 1 : 0), 0), mudou = b.reduce((s, v, i) => s + (Math.abs(v - a[i]) > 6 ? 1 : 0), 0);
      if (tinta < 12) f.push({ regra: "cena", det: id + ": a cena está vazia" });
      else if (mudou < 3) f.push({ regra: "cena", det: id + ": a cena está parada" });
    }
  }
  await ctx.close();
  return f;
}

/* 17. a Escrita. Em 31/12/2026 o dono sentiu o site pesado no celular dele, e só
   ali: cada risco da caneta tinha camada própria o tempo todo (will-change), o
   que partia a folha em várias camadas do tamanho dela, refeitas a cada quadro
   da rolagem. E uma regra velha deixava a frase à mão recortada para sempre, em
   toda tela, sem ninguém dar por falta. Em 02/01/2027 foi a vez do computador:
   o reflexo das folhas pesava e qualquer rolada pulava o desenho para o fim. */
async function conferirEscrita(navegador, w, rota) {
  const f = [];
  const celular = w <= 860;
  const ctx = await navegador.newContext({ viewport: { width: w, height: celular ? 660 : 900 }, reducedMotion: "reduce", hasTouch: celular, isMobile: celular });
  const pg = await ctx.newPage();
  await pg.route(SO_CASA, (r) => r.abort());
  await pg.goto(BASE + rota, { waitUntil: "load" });
  await pg.evaluate(() => document.fonts.ready);
  // rolar no meio do traço não pode cortá-lo: em 02/01/2027, no computador, o dono só pegava o fim do desenho
  await pg.evaluate(() => document.querySelector(".esc-frase").scrollIntoView({ block: "center", behavior: "instant" }));
  await pg.waitForFunction(() => document.querySelector(".esc-frase").matches(".risca"), null, { timeout: 6000, polling: 30 }).catch(() => {});
  const cortou = await pg.evaluate(async () => {
    const e = document.querySelector(".esc-frase"), t = e.querySelector("path"), falta = () => parseFloat(getComputedStyle(t).strokeDashoffset);
    if (!e.matches(".risca")) return "o risco do título não começou com a folha na tela";
    const anda = t.getAnimations()[0];
    if (!anda) return "o risco do título apareceu pronto, sem se desenhar";
    anda.pause(); anda.currentTime = 300; const antes = falta();   // congela o traço no meio: máquina lenta não muda o resultado
    window.scrollBy({ top: 60, behavior: "instant" });
    await new Promise((r) => setTimeout(r, 250));
    const ok = e.matches(".risca") && antes > .05 && Math.abs(falta() - antes) < .01; anda.play();
    return ok ? "" : "a rolagem cortou o risco do título no meio";
  });
  if (cortou) f.push({ regra: "escrita", det: cortou });
  for (let i = 0, n = await pg.locator(".esc-item").count(); i < n; i++) {
    for (const parte of [".esc-frase", ".esc-trecho"]) {
      await pg.evaluate(([i, parte]) => document.querySelectorAll(".esc-item")[i].querySelector(parte).scrollIntoView({ block: "center", behavior: "instant" }), [i, parte]);
      await pg.waitForFunction(([i, parte]) => { const e = document.querySelectorAll(".esc-item")[i].querySelector(parte); return !e.matches(".espera, .risca"); }, [i, parte], { timeout: 6000 }).catch(() => {});
    }
    const faltou = await pg.evaluate((i) => {
      const c = document.querySelectorAll(".esc-item")[i], r = [];
      const corte = getComputedStyle(c.querySelector(".esc-nota")).clipPath.match(/inset\(\S+ (-?[\d.]+)/);
      if (corte && +corte[1] > 0) r.push("a frase à mão não apareceu");
      if ([...c.querySelectorAll(".pena-traco path")].some((p) => { const s = getComputedStyle(p); return parseFloat(s.strokeDashoffset) > .01 || s.visibility === "hidden"; })) r.push("um risco da caneta não apareceu");
      return r;
    }, i);
    faltou.forEach((x) => f.push({ regra: "escrita", det: "folha " + (i + 1) + ": " + x }));
  }
  const peso = await pg.evaluate((celular) => {
    const r = [], nome = (e) => e.tagName.toLowerCase() + "." + String(e.className.baseVal || e.className).split(" ")[0];
    for (const e of document.querySelectorAll(".sec--escrita *")) if (getComputedStyle(e).willChange !== "auto") r.push(nome(e) + " ficou com camada própria (will-change)");
    for (const e of document.querySelectorAll(".esc-folha")) if (!["none", ""].includes(getComputedStyle(e).webkitBoxReflect || "")) r.push(nome(e) + " tem reflexo de verdade (box-reflect): pinta a folha duas vezes");
    if (celular) for (const e of document.querySelectorAll("body *")) {
      if (e.closest("dialog")) continue;
      for (const lado of ["", "::before", "::after"]) if (getComputedStyle(e, lado).backdropFilter !== "none") r.push(nome(e) + lado + " tem vidro fosco (backdrop-filter)");
    }
    return [...new Set(r)];
  }, celular);
  peso.forEach((x) => f.push({ regra: "pesado", det: x }));
  await ctx.close();
  return f;
}

/* 19. o paredão (js/paredao.js) é a única cena com arquivos próprios, baixados só
   quando a linha abre: se um deles faltar, a página inteira continua certa e
   ninguém percebe que o banner virou uma imagem parada. */
async function conferirParedao(navegador, w, rota) {
  const f = [], celular = w <= 860, falha = (det) => f.push({ regra: "paredao", det });
  await Promise.all([true, false].map(async (placa) => {
    const ctx = await navegador.newContext({ viewport: { width: w, height: celular ? 844 : 900 }, reducedMotion: "reduce", hasTouch: celular, isMobile: celular });
    if (!placa) await ctx.addInitScript(SEM_PLACA);
    const pg = await ctx.newPage();
    await pg.route(SO_CASA, (r) => r.abort());
    await pg.goto(BASE + rota, { waitUntil: "load" });
    await pg.evaluate(() => document.querySelector(".linha--pista .row-name").click());
    await pg.waitForFunction(ASSENTOU, "p-pista", { timeout: 6000 }).catch(() => {});
    const cena = pg.locator(".linha--pista .cena");
    await cena.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    if (placa) {
      if (!await pg.waitForSelector(".linha--pista .cena.toca", { timeout: 25000 }).then(() => true, () => false)) falha("com placa de vídeo, a parede não acendeu");
      else {
        await pausa(pg, 2500);
        const luz = (png) => pg.evaluate(async (d) => { const i = new Image(); i.src = "data:image/png;base64," + d; await i.decode(); const c = document.createElement("canvas"); c.width = 60; c.height = 30; const g = c.getContext("2d"); g.drawImage(i, 0, 0, 60, 30); return [...g.getImageData(0, 0, 60, 30).data]; }, png.toString("base64"));
        const a = await luz(await cena.screenshot()); await pausa(pg, 2500); const b = await luz(await cena.screenshot());
        if (b.filter((v, i) => i % 4 !== 3 && v > 60).length < 300) falha("a parede está apagada");
        if (b.filter((v, i) => Math.abs(v - a[i]) > 8).length < 12) falha("a parede está parada");
      }
      const vao = await pg.evaluate(() => { const r = (s) => document.querySelector(".linha--pista " + s).getBoundingClientRect(); return r(".sheet--reels").top - r(".cena").bottom; });
      if (vao < 40) falha("a parede encosta nos reels (vão de " + Math.round(vao) + "px)");
    } else {
      await pausa(pg, 2300);
      if (!await cena.evaluate((e) => { const i = e.querySelector("img"); return !e.classList.contains("toca") && i.complete && i.naturalWidth > 0 && +getComputedStyle(i).opacity > .9; })) falha("sem placa de vídeo, a imagem pronta não apareceu");
    }
    await ctx.close();
  }));
  return f;
}

function estrutura() {
  const q = (s) => document.querySelectorAll(s).length;
  return {
    secoes: q("main > section, section[id]"),
    linhas: q(".linha"),
    paineis: [...document.querySelectorAll(".linha .panel")].map((p) => p.querySelectorAll("img").length + "img/" + p.querySelectorAll("a[href]").length + "link"),
    destaques: q(".dq"),
    exibido: q(".fila--exibido .trilho > li"),
    telas: q(".ia-tela"),
    escrita: q(".esc-item"),
    competencias: q(".colunas li"),
  };
}

(async () => {
  /* WebGL feito pelo processador: é com ele que a entrada e o nome são conferidos */
  const cru = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  /* a entrada tem conferência própria; as outras medem a página já sem ela */
  const navegador = { newContext: async (o) => { const c = await cru.newContext(o); await c.addInitScript(SEM_ENTRADA); return c; } };
  const todas = [];
  const estruturas = {};
  async function confere([lingua, rota, w]) {
    const celular = w <= 860, alto = w <= 640 ? 844 : 900, foto = w === 390 || w === 820 || w === 1440 ? path.join(SAIDA, `${lingua}-${w}`) : "";
    const anota = (estado, fs_) => fs_.forEach(({ el, ...x }) => todas.push({ lingua, w, estado, ...x }));
    const ctx = await navegador.newContext({ viewport: { width: w, height: alto }, reducedMotion: "reduce", hasTouch: celular, isMobile: celular });
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => anota("console", [{ regra: "erro-js", det: String(e) }]));
    pg.on("console", (m) => { if (m.type() === "error" && !/ERR_|net::|Failed to load resource/.test(m.text())) anota("console", [{ regra: "erro-js", det: m.text() }]); });
    pg.on("response", (r) => { if (r.url().startsWith(BASE) && r.status() >= 400) anota("console", [{ regra: "erro-js", det: r.status() + " " + r.url() }]); });
    await pg.route(SO_CASA, (r) => r.abort());
    await pg.goto(BASE + rota, { waitUntil: "load" });
    await pg.addStyleTag({ content: CONGELA });
    await pg.evaluate(() => document.fonts.ready);
    // rola até o fim para disparar as revelações e carregar as imagens; quem ficou na tela tem de aparecer
    await pg.evaluate(async () => {
      const vai = (y) => window.scrollTo({ top: y, behavior: "instant" }), pausa = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { vai(y); await pausa(40); }
      for (const e of document.querySelectorAll(".surge:not(.veio)")) { e.scrollIntoView({ block: "center", behavior: "instant" }); for (let i = 0; i < 25 && !e.classList.contains("veio"); i++) await pausa(40); }
      vai(0);
    });
    await pausa(pg, 250);
    (await pg.evaluate(() => [...document.querySelectorAll(".surge:not(.veio)")].map((e) => e.className))).forEach((c) => anota("página", [{ regra: "bloco-em-branco", det: "." + c + " não apareceu" }]));
    if (!estruturas[lingua]) estruturas[lingua] = await pg.evaluate(estrutura);
    anota("página", await pg.evaluate(medir, opcoes(celular)));
    anota("alinhamento", await pg.evaluate(medirEixos));
    if (foto) await pg.screenshot({ path: foto + ".png", fullPage: true });
    anota("CV aberto", await conferirCV(pg, celular, foto));
    await conferirLinhas(pg, w, celular, anota, foto);
    await ctx.close();
    anota("Exibido em, rede lenta", await conferirFila(navegador, w, rota));
    if (w <= 640) anota("chegada pela guia do pé", await conferirChegada(navegador, w, rota));
    if (w === 390 || w === 1024 || w === 1440) anota("endereço direto da seção", await conferirPouso(navegador, w, rota));
    if (w === 390 || w === 1440) anota("sala de vídeo", await conferirSala(navegador, w, rota));
    if (w === 390 || w === 820 || w === 1440) { anota("abertura", await conferirAbertura(navegador, w, rota)); anota("cenas", await conferirCenas(navegador, w, rota)); anota("etapas de Campanhas", await conferirEtapas(navegador, w, rota)); }
    if (w === 390 || w === 1024 || w === 1440) anota("paredão", await conferirParedao(navegador, w, rota));
    if (w === (RAPIDO ? 390 : 360) || w === 820 || w === 1440) anota("Escrita", await conferirEscrita(navegador, w, rota));
  }
  const fila = LINGUAS.flatMap(([l, r]) => LARGURAS.map((w) => [l, r, w]));
  await Promise.all(Array.from({ length: Math.max(1, JUNTOS) }, async () => { while (fila.length) { const x = fila.shift(); try { await confere(x); } catch (e) { todas.push({ lingua: x[0], w: x[2], estado: "teste", regra: "parou-no-meio", det: String(e).split("\n")[0] }); } } }));
  /* a entrada depende do relógio: sozinha, com a máquina livre */
  for (const [lingua, rota] of LINGUAS) for (const w of LARGURAS) if (w === 390 || w === 820 || w === 1440) (await conferirEntrada(cru, w, rota)).forEach((x) => todas.push({ lingua, w, estado: "entrada", ...x }));
  // 7. PT e EN iguais
  const pt = estruturas.pt, en = estruturas.en;
  if (pt && en) for (const k of Object.keys(pt)) if (JSON.stringify(pt[k]) !== JSON.stringify(en[k])) todas.push({ lingua: "pt×en", w: "-", estado: "estrutura", regra: "pt-en-diferentes", det: k + ": PT " + JSON.stringify(pt[k]) + " / EN " + JSON.stringify(en[k]) });
  await cru.close();

  // relatório: agrupa a mesma falha vista em vários tamanhos
  const grupos = new Map();
  for (const f of todas) { const k = f.lingua + "|" + f.estado + "|" + f.regra + "|" + f.det.replace(/\d+/g, "#"); if (!grupos.has(k)) grupos.set(k, { ...f, ws: [] }); if (!grupos.get(k).ws.includes(f.w)) grupos.get(k).ws.push(f.w); }
  const linhas = [...grupos.values()].map((g) => `- **${g.regra}** · ${g.lingua.toUpperCase()} · ${g.estado} · ${g.ws.length === LARGURAS.length ? "todas as larguras" : g.ws.join(", ") + "px"}\n  ${g.det}`);
  const md = `# QA do site\n\n${LARGURAS.length} largura(s) × ${LINGUAS.length} língua(s) × página + ${LINHAS_POR_PAGINA} linhas abertas.\n\n` + (linhas.length ? `## ${linhas.length} falha(s)\n\n${linhas.join("\n")}\n` : "## Tudo certo ✓\n");
  fs.writeFileSync(path.join(SAIDA, "relatorio.md"), md);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
  console.log(md);
  process.exit(linhas.length ? 1 : 0);
})();
