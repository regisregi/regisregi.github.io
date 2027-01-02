/* Passada geral no site NO AR (tools/qa/no-ar.js)
 *
 * POR QUE EXISTE: em 28/12/2026 Competências ficou em branco no celular e o
 * qa.js deu verde. Ele mede o layout numa tela alta, antes de publicar. Este
 * abre o site publicado e faz o que um visitante faz, em PT e EN, em cinco
 * telas (computador, notebook baixo, tablet, celular alto e celular BAIXO):
 *
 *   em-branco       chegar numa seção pelo menu, ou rolando, e não ver nada
 *   menu            item do menu que não leva à seção, ou fim da página com a seção errada marcada
 *   abertura        destaque que não troca; nome que não aparece nem com luz nem parado
 *   linha / sala    trabalho ou capítulo que não abre; vídeo que não abre ou não fecha
 *   movimento       cena de canvas, tela de IA ou teaser que não anda
 *   exibido         prateleira "Exibido em" que muda de largura enquanto carrega (empurra a página)
 *   cv              PDF que não abre no visualizador ou folhas que faltam
 *   endereco        link direto (#porta...) que não abre a linha
 *   idioma          PT|EN que não troca de página
 *   imagem / rede / erro-js / video-fora-do-ar
 *
 * Como rodar (uns 2 min):
 *   node tools/qa/no-ar.js                         # https://regisregi.com
 *   BASE=http://localhost:8080 node tools/qa/no-ar.js
 *   TELAS=celular-baixo LINGUAS=pt node tools/qa/no-ar.js
 * Sai com código 1 se achar algo. Fotos em tools/qa/saida/no-ar-*.png.
 * Instagram e LinkedIn recusam robô: esses links só se conferem à mão.
 */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const BASE = (process.env.BASE || "https://regisregi.com").replace(/\/$/, "");
const SAIDA = path.join(__dirname, "saida");
fs.mkdirSync(SAIDA, { recursive: true });
const TELAS = { "computador": [1440, 900], "notebook-baixo": [1366, 620], "tablet": [820, 1180], "celular-alto": [390, 844], "celular-baixo": [360, 560] };
const quais = (process.env.TELAS || Object.keys(TELAS).join(",")).split(",");
const linguas = (process.env.LINGUAS || "pt,en").split(",");
const falhas = [];
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
/* fora do teste: medição de visita e os players (o que importa é a sala abrir) */
const FORA = /google-analytics|googletagmanager|facebook/;
const PLAYER = /youtube|spotify|instagram/;

/* blocos que esperam a rolagem e estão na tela sem ter aparecido */
const embranco = () => [...document.querySelectorAll(".surge:not(.veio)")].filter((e) => {
  const q = e.getBoundingClientRect();
  return Math.min(q.bottom, innerHeight * .92) - Math.max(q.top, 0) > 180;
}).map((e) => ((e.closest("section") || {}).id || "?") + " ." + e.className);

async function passada(navegador, lingua, tela) {
  const [w, h] = TELAS[tela], celular = w < 861;   // até 860 o menu é a barra do pé
  const onde = lingua.toUpperCase() + " · " + tela;
  const falha = (regra, det) => falhas.push(onde + " · " + regra + " · " + det);
  const url = BASE + (lingua === "en" ? "/en/" : "/");
  const ctx = await navegador.newContext({ viewport: { width: w, height: h }, hasTouch: celular, isMobile: celular, reducedMotion: "reduce" });
  await ctx.route(FORA, (r) => r.abort());
  await ctx.route((u) => PLAYER.test(u.hostname), (r) => r.fulfill({ body: "ok", contentType: "text/html" }));
  /* a entrada (a TV liga) toca para quem chega: tem de terminar sozinha. O
     resto da passada segue sem ela */
  const tv = await ctx.newPage();
  await tv.goto(url, { waitUntil: "load" });
  try { await tv.waitForFunction(() => !document.documentElement.classList.contains("tv") && !document.querySelector(".tv-entrada") && !document.querySelector("main").style.transform, null, { timeout: 8000 }); }
  catch (e) { falha("entrada", "a TV não saiu da frente em 8s"); }
  await tv.close();
  await ctx.addInitScript(() => { try { sessionStorage.setItem("tv", "1"); } catch (e) {} });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => falha("erro-js", e.message));
  pg.on("response", (r) => { if (r.status() >= 400) { falha("rede", r.status() + " " + r.url()); } });
  /* a prateleira nasce do tamanho final: pôster que chega depois não pode empurrar os outros */
  await pg.addInitScript(() => {
    window.__fila = [];
    const olha = () => { const t = document.querySelector(".fila--exibido .trilho"), l = t && document.readyState !== "loading" && t.scrollWidth; if (l && window.__fila.indexOf(l) < 0) { window.__fila.push(l); } requestAnimationFrame(olha); };
    olha();
  });
  await pg.goto(url, { waitUntil: "load" });
  await pg.evaluate(() => document.fonts.ready);
  await espera(300);
  const larguras = await pg.evaluate(() => window.__fila);
  if (larguras.length !== 1) { falha("exibido", larguras.length ? "mudou de largura carregando: " + larguras.join(" > ") + "px" : "não foi montada"); }
  const ir = async (y) => { await pg.evaluate((v) => window.scrollTo({ top: v, behavior: "instant" }), y); };

  /* 0. a abertura: o nome está lá (com luz ou parado) e os seis destaques trocam */
  const nome = () => pg.evaluate(() => { const n = document.querySelector(".nome"), parado = [...n.querySelectorAll(".nome-base")].some((b) => b.getBoundingClientRect().width > 50 && getComputedStyle(b).visibility === "visible"); return n.classList.contains("vivo") ? !!n.querySelector("canvas") : parado; });
  for (let k = 0; k < 10 && !await nome(); k++) { await espera(300); }
  if (!await nome()) { falha("abertura", "o nome não apareceu"); }
  const pontos = await pg.locator(".dq-ponto").count();
  if (pontos !== 6) { falha("abertura", pontos + " destaques"); }
  for (let i = pontos - 1; i >= 0; i--) {
    await pg.locator(".dq-ponto").nth(i).click(); await espera(1100);
    const ok = await pg.evaluate((i) => { const d = [...document.querySelectorAll(".dq")][i], c = d.querySelector(".dq-corpo").getBoundingClientRect(), b = document.querySelector(".barra").getBoundingClientRect().bottom, m = [...d.querySelectorAll(".dq-arte img")].find((x) => x.offsetWidth); return d.classList.contains("na-vez") && +getComputedStyle(d).opacity > .9 && c.top > b - 2 && (!d.querySelector(".dq-arte") || m && m.naturalWidth > 0); }, i);
    if (!ok) { falha("abertura", "destaque " + (i + 1) + " não entrou inteiro"); }
  }

  /* 1. menu, com a página ainda virgem: é assim que o visitante chega */
  const menu = celular ? ".guia" : ".abas";
  const secoes = await pg.evaluate((m) => [...document.querySelectorAll(m + " a")].map((a) => a.dataset.sec), menu);
  if (secoes.length < 5) { falha("menu", "só " + secoes.length + " itens"); }
  for (const id of secoes) {
        try { await pg.locator(menu + ' a[data-sec="' + id + '"]').click({ timeout: 5000 }); }
    catch (e) { falha("menu", id + " não recebe o clique"); continue; }
    for (let a = -1, k = 0; k < 40; k++) { await espera(150); const y = await pg.evaluate(() => scrollY); if (y === a) { break; } a = y; }
    await espera(600);
    const r = await pg.evaluate((i) => { const q = document.getElementById(i).getBoundingClientRect(); return { top: q.top, fim: scrollY + innerHeight >= document.documentElement.scrollHeight - 4 }; }, id);
    if (!r.fim && (r.top < -10 || r.top > 160)) { falha("menu", id + " parou a " + Math.round(r.top) + "px do topo"); }
    for (const b of await pg.evaluate(embranco)) { falha("em-branco", "pelo menu, em " + id + ": " + b); }
  }
  /* 2. rolando do começo ao fim, com a página recarregada */
  await pg.goto(url, { waitUntil: "load" });
  const vistos = new Set();
  for (let y = 0; y < await pg.evaluate(() => document.documentElement.scrollHeight); y += Math.round(h * .6)) {
    await ir(y); await espera(150);
    for (const b of await pg.evaluate(embranco)) { vistos.add(b); }
  }
  vistos.forEach((b) => falha("em-branco", "rolando: " + b));
  /* no fim da página o menu tem de marcar a última seção (no tablet parava em Escrita) */
  await ir(1e7); await espera(500);
  const marcada = await pg.evaluate((m) => (document.querySelector(m + " a.on") || { dataset: {} }).dataset.sec, menu);
  if (marcada !== secoes[secoes.length - 1]) { falha("menu", "no fim da página marca " + marcada); }
  await espera(1100);
  (await pg.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth && i.offsetWidth).map((i) => i.src))).forEach((s) => falha("imagem", s));

  /* 3. cada trabalho, e cada vídeo dentro dele */
  const n = await pg.locator(".row").count();
  for (let i = 0; i < n; i++) {
    const linha = pg.locator(".row").nth(i), nome = "linha " + (i + 1);
    await linha.locator("button.row-name").evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    if (!await linha.evaluate((e) => e.classList.contains("open"))) { await linha.locator("button.row-name").click(); }
    await espera(900);
    if (!await linha.evaluate((e) => e.classList.contains("open") && e.querySelector(".panel").offsetHeight > 100)) { falha("linha", nome + " não abriu"); continue; }
    for (const tela2d of await linha.locator("canvas").all()) {
      await tela2d.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
      /* cena em WebGL (o paredão da Graus · Paredon) devolve vazio para quem lê o canvas: ali vale a foto da tela */
      const gl = await tela2d.evaluate((c) => !!c.getContext("webgl2"));
      const foto = async () => gl ? (await tela2d.screenshot()).toString("base64") : tela2d.evaluate((c) => c.toDataURL().length + c.toDataURL().slice(-2000));
      await espera(1200); const a = await foto(); await espera(700);
      if (a === await foto()) { falha("movimento", nome + ": cena parada"); }
    }
    for (const a of await linha.locator('.panel a[aria-haspopup="dialog"]').all()) {
      if (!await a.isVisible()) { continue; }
      await a.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
      await a.click(); await espera(150);
      const sala = await pg.evaluate(() => { const d = document.querySelector("dialog[open]"); return !!(d && d.querySelector("iframe") && d.querySelector(".proj-title").textContent); });
      if (!sala) { falha("sala", nome + ": " + await a.getAttribute("href")); }
      await pg.keyboard.press("Escape"); await espera(600);
      if (await pg.evaluate(() => !!document.querySelector("dialog[open]") || document.body.style.position === "fixed")) { falha("sala", nome + ": não fechou"); }
    }
    const teasers = await linha.locator("a[data-teaser]").all();
    if (teasers.length) {
      const t = teasers[0];
      await t.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
      let toca = false;                                      // rede lenta: espera até 10s antes de reprovar
      for (let k = 0; k < 20 && !toca; k++) { if (!celular && k % 6 === 0) { await pg.mouse.move(2, h / 2); await t.hover(); } await espera(500); toca = await linha.evaluate((e) => [...e.querySelectorAll("video.teaser")].some((v) => !v.paused && v.currentTime > .3)); }
      if (!toca) { falha("movimento", nome + ": nenhum teaser toca"); }
    }
    (await linha.evaluate((e) => [...e.querySelectorAll("img")].filter((x) => x.complete && !x.naturalWidth && x.offsetWidth).map((x) => x.src))).forEach((s) => falha("imagem", nome + ": " + s));
  }
  /* 4. telas de IA */
  await pg.evaluate(() => { const l = document.querySelector(".ia-tela").closest(".linha"); if (!l.classList.contains("open")) { l.querySelector(".row-name").click(); } }); await espera(900);
  const ia = pg.locator(".ia-tela").first();
  await ia.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
  const estados = new Set();
  for (let k = 0; k < 14; k++) { await espera(500); estados.add(await pg.evaluate(() => [...document.querySelectorAll(".ia-tela")].map((e) => e.innerHTML + e.className).join())); }
  if (estados.size < 3) { falha("movimento", "telas de IA paradas"); }

  /* 5. CV */
  await ir(0); await espera(300);
  await pg.locator("header .cv").click();
  try {
    await pg.waitForSelector(".cvw-folha.is-pronta canvas", { timeout: 20000 });
    const f = await pg.locator(".cvw-folha").count();
    if (f < 2) { falha("cv", f + " folha(s)"); }
  } catch (e) { falha("cv", "não abriu em 20s"); }
  await espera(1500);
  await pg.screenshot({ path: path.join(SAIDA, "no-ar-" + lingua + "-" + tela + "-cv.png") });
  await pg.keyboard.press("Escape"); await espera(700);

  /* 6. endereços diretos e troca de idioma */
  const ids = await pg.evaluate(() => [...document.querySelectorAll('.row .panel[id^="p-"]')].map((p) => p.id.slice(2)));
  await Promise.all([0, 1, 2].map(async (t) => {
    const q = await ctx.newPage();
    for (let i = t; i < ids.length; i += 3) {
      await q.goto("about:blank"); await q.goto(url + "#" + ids[i], { waitUntil: "load" }); await espera(800);
      if (!await q.evaluate((x) => { const r = document.getElementById("p-" + x).closest(".row"), t = r.getBoundingClientRect().top; return r.classList.contains("open") && t > -80 && t < innerHeight; }, ids[i])) { falha("endereco", "#" + ids[i]); }
    }
    await q.close();
  }));
  await ir(0); await espera(300);
  await pg.locator("header a.lang-bt").click();
  await pg.waitForLoadState();
  const outra = await pg.evaluate(() => document.documentElement.lang.slice(0, 2));
  if (outra === lingua) { falha("idioma", "continuou em " + outra); }
  await ctx.close();
  console.log("✓ passou por " + onde);
}

/* vídeo apagado ou privado perde a miniatura; endereço vem do próprio HTML */
async function videos() {
  const ids = new Set();
  for (const u of ["/", "/en/"]) {
    const html = await (await fetch(BASE + u)).text();
    for (const m of html.matchAll(/(?:watch\?v=|"id":\s*")([\w-]{11})"/g)) { ids.add(m[1]); }
  }
  await Promise.all([...ids].map(async (id) => {
    const r = await fetch("https://i.ytimg.com/vi/" + id + "/hqdefault.jpg").catch(() => ({ status: 0 }));
    if (r.status !== 200) { falhas.push("vídeo · video-fora-do-ar · " + id + " (" + r.status + ")"); }
  }));
  console.log("✓ " + ids.size + " vídeos do YouTube conferidos");
}

(async () => {
  const navegador = await chromium.launch(process.env.HTTPS_PROXY && !/localhost/.test(BASE) ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
  const fila = linguas.flatMap((l) => quais.map((t) => [l, t]));
  const passa = async () => { let x; while ((x = fila.shift())) { try { await passada(navegador, ...x); } catch (e) { falhas.push(x.join(" · ") + " · parou no meio · " + e.message.split("\n")[0]); } } };
  await Promise.all([videos().catch((e) => falhas.push("vídeos · não conferidos · " + e.message)), passa(), passa(), passa(), passa()]);
  await navegador.close();
  const u = [...new Set(falhas)];
  console.log(u.length ? "\n" + u.length + " problema(s):\n- " + u.join("\n- ") : "\nTudo certo no ar ✓");
  process.exit(u.length ? 1 : 0);
})();
