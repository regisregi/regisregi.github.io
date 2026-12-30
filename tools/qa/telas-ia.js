/* Telas de IA em movimento (tools/qa/telas-ia.js)
 *
 * POR QUE EXISTE: o qa.js mede onde as coisas PARAM. As telas do bloco "IA na
 * pós-produção" (js/ia.js) trocam texto, movem caixas e passam um cursor por
 * cima da cena; um defeito ali só aparece no meio do movimento, e só numa
 * largura ou numa língua. Este script toca todas as cenas, em PT e EN, em cada
 * largura, e a cada ~90 ms confere as regras da casa:
 *
 *   texto-sobre-texto  dois textos de elementos diferentes se cruzando (>2px)
 *   sai-da-tela        texto fora da caixa da tela (seria cortado)
 *   texto-cortado      texto maior que a caixa que o corta (overflow hidden)
 *   cena-estoura       bloco da cena fora da área da cena
 *   letra-pequena      texto abaixo de 11,2px (.7rem)
 *   altura-muda        a etapa mudou de altura (empurraria o resto da página)
 *   fim-diferente      a cena não termina igual ao HTML (daria um salto ao repor)
 *   nao-tocou / nao-acabou / AMOSTRA CURTA   a cena não passou pelos três tempos
 *   erro-js
 *
 * Como rodar (na raiz, com o site servido como no qa.js):
 *   node tools/qa/telas-ia.js              # 16 larguras, PT e EN, ~6 min
 *   node tools/qa/telas-ia.js --rapido     # 320, 390, 700, 1024 e 1440, ~2 min
 *   LARGURAS=320 LINGUAS=en node tools/qa/telas-ia.js
 *   CENAS=0 node tools/qa/telas-ia.js  # só a primeira tela (o painel), ~2 min
 * Sai com código 1 se achar algo. Mudou texto de cena? Rode antes do PR: é o
 * texto mais comprido, na tela mais estreita, que estoura.
 */
const { chromium } = require('playwright');
const RAPIDO = process.argv.includes('--rapido');
const LARG = (process.env.LARGURAS || (RAPIDO ? '320,390,700,1024,1440' : '320,360,390,414,600,700,768,820,900,1024,1180,1280,1366,1440,1600,1920')).split(',').map(Number);
const LING = (process.env.LINGUAS || 'pt,en').split(',');
const BASE = (process.env.BASE || 'http://localhost:8080').replace(/\/$/, '');
const JUNTOS = +(process.env.JUNTOS || 6);
const CENAS = process.env.CENAS ? process.env.CENAS.split(',').map(Number) : null;   // null = todas

function naPagina(k) {
  const tela = document.querySelectorAll('.ia-tela')[k];
  const cena = tela.querySelector('.ia-cena');
  const etapa = tela.closest('.ia-etapa');
  /* retrato do que se vê: textos (onde, cor) e as caixas que as cenas mexem */
  const CAIXAS = '.mesa-b, .mesa-m, .mesa-c, .mesa-diz, .mesa-tag, .mesa-item, .mesa-fio, .mesa-c5 > span, .mesa-ordem b, .ia-take, .ia-corte, .ia-trilho i, .ia-pontos i, .ia-v, .ia-busca, .ia-tags span, .ia-quadro, .ia-nota, .ia-botao, .ia-figura, .ia-fundo, .ia-contorno, .ia-lupa, .ia-ajuste, .ia-achada, .ia-qc > span, .ia-fases span';
  function retrato() {
    const out = [];
    const w = document.createTreeWalker(tela, NodeFilter.SHOW_TEXT);
    let no;
    while ((no = w.nextNode())) {
      if (!no.nodeValue.trim()) { continue; }
      const el = no.parentElement, cs = getComputedStyle(el);
      if (cs.visibility === 'hidden') { continue; }
      let op = 1;
      for (let e = el; e && e !== cena && e !== tela; e = e.parentElement) { op *= +getComputedStyle(e).opacity; }
      if (op < .05) { continue; }
      const re = /\S+/g; let m;
      while ((m = re.exec(no.nodeValue))) {
        const r = document.createRange(); r.setStart(no, m.index); r.setEnd(no, m.index + m[0].length);
        const q = r.getBoundingClientRect();
        if (q.width < 1) { continue; }
        out.push(m[0] + ' @' + q.left.toFixed(1) + ',' + q.top.toFixed(1) + ' ' + cs.color + ' ' + op.toFixed(2) + ' ' + cs.textDecorationLine + ' ' + Math.round(parseFloat(cs.fontSize) * 10));
      }
    }
    const cx = [...tela.querySelectorAll(CAIXAS)].map((e, i) => {
      const cs = getComputedStyle(e), q = e.getBoundingClientRect();
      return 'C' + i + ' ' + e.tagName + ' @' + [q.left, q.top, q.width, q.height].map((v) => v.toFixed(1)).join(',') + ' ' + cs.visibility + ' ' + cs.display + ' ' + cs.backgroundColor + ' ' + cs.borderTopColor + ' ' + cs.color + ' ' + cs.fill + ' ' + cs.stroke + ' ' + cs.strokeDashoffset + ' ' + (e === cena ? '' : cs.opacity) + ' ' + cs.boxShadow;
    });
    return { txt: out, cx };
  }
  let ultimo = null;
  const viol = new Map();
  const t0 = performance.now();
  const rot = (e) => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '');
  const anota = (tipo, det) => { const c = tipo + '|' + det; if (!viol.has(c)) { viol.set(c, { tipo, det, ms: Math.round(performance.now() - t0), fase: tela.dataset.fase || '-' }); } };
  const altura = etapa.getBoundingClientRect().height;
  let n = 0, viu = false, fases = new Set();

  function confere() {
    const T = tela.getBoundingClientRect();
    const d = { l: T.left + tela.clientLeft, t: T.top + tela.clientTop };
    d.r = d.l + tela.clientWidth; d.b = d.t + tela.clientHeight;
    if (Math.abs(etapa.getBoundingClientRect().height - altura) > .5) { anota('altura-muda', altura + ' -> ' + etapa.getBoundingClientRect().height); }
    const C = cena.getBoundingClientRect();
    for (const f of cena.children) {
      const cs = getComputedStyle(f);
      if (cs.display === 'none' || cs.position === 'absolute') { continue; }
      const q = f.getBoundingClientRect();
      if (q.top < C.top - .6 || q.bottom > C.bottom + .6) { anota('cena-estoura', rot(f) + ' ' + Math.round(q.top - C.top) + '..' + Math.round(q.bottom - C.top) + ' de ' + Math.round(C.height)); }
    }
    const itens = [];
    const w = document.createTreeWalker(tela, NodeFilter.SHOW_TEXT);
    let no;
    while ((no = w.nextNode())) {
      if (!no.nodeValue.trim()) { continue; }
      const el = no.parentElement;
      if (getComputedStyle(el).visibility === 'hidden') { continue; }
      let op = 1, some = false;
      for (let e = el; e && e !== tela.parentElement; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.display === 'none') { some = true; break; }
        op *= +cs.opacity;
        if (e !== el && e !== tela && /hidden|clip/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 1) { anota('texto-cortado', rot(e) + ' "' + e.textContent.trim().slice(0, 30) + '" ' + e.scrollWidth + '>' + e.clientWidth); }
      }
      if (some || op < .05) { continue; }
      const csel = getComputedStyle(el);
      if (/hidden|clip/.test(csel.overflowX) && el.scrollWidth > el.clientWidth + 1) { anota('texto-cortado', rot(el) + ' "' + el.textContent.trim().slice(0, 30) + '" ' + el.scrollWidth + '>' + el.clientWidth); }
      const fs = parseFloat(csel.fontSize);
      if (fs < 11.19) { anota('letra-pequena', rot(el) + ' ' + fs.toFixed(2) + 'px'); }
      const r = document.createRange(); r.selectNodeContents(no);
      for (const q of r.getClientRects()) {
        if (q.width < 1 || q.height < 1) { continue; }
        const txt = no.nodeValue.trim().slice(0, 22);
        itens.push({ el, q, txt });
        if (q.left < d.l - .6 || q.right > d.r + .6 || q.top < d.t - .6 || q.bottom > d.b + .6) {
          anota('sai-da-tela', rot(el) + ' "' + txt + '" ' + [q.left - d.l, q.top - d.t, d.r - q.right, d.b - q.bottom].map(Math.round).join(','));
        }
      }
    }
    for (let i = 0; i < itens.length; i++) {
      for (let j = i + 1; j < itens.length; j++) {
        const a = itens[i], b = itens[j];
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) { continue; }
        const lw = Math.min(a.q.right, b.q.right) - Math.max(a.q.left, b.q.left);
        const lh = Math.min(a.q.bottom, b.q.bottom) - Math.max(a.q.top, b.q.top);
        if (lw > 2 && lh > 2) { anota('texto-sobre-texto', rot(a.el) + ' "' + a.txt + '" × ' + rot(b.el) + ' "' + b.txt + '" ' + Math.round(lw) + 'x' + Math.round(lh)); }
      }
    }
  }

  tela.click();
  return new Promise((fim) => {
    const id = setInterval(() => {
      const viva = tela.classList.contains('viva');
      if (viva) { viu = true; if (tela.dataset.fase) { fases.add(tela.dataset.fase); } }
      if ((viu && !viva) || performance.now() - t0 > 17000) {
        clearInterval(id);
        const depois = retrato();
        if (ultimo) {
          /* a mesma palavra, com a mesma cor, a até 1,2px de onde estava */
          const le = (v) => { const m = v.match(/^(.*) @(-?[\d.]+),(-?[\d.]+) (.*)$/); return [m[1] + ' ' + m[4], +m[2], +m[3]]; };
          const so = (a, b2) => { const L = b2.map(le); return a.filter((v) => { const [c, x, y] = le(v); return !L.some((o) => o[0] === c && Math.abs(o[1] - x) <= 1.2 && Math.abs(o[2] - y) <= 1.2); }); };
          const d1 = so(ultimo.txt, depois.txt), d2 = so(depois.txt, ultimo.txt);
          if (d1.length || d2.length) { anota('fim-diferente', 'texto: ' + d1.slice(0, 4).join(' ; ') + '  ×  ' + d2.slice(0, 4).join(' ; ')); }
          if (ultimo.cx.length !== depois.cx.length) { anota('fim-diferente', 'caixas: ' + ultimo.cx.length + ' × ' + depois.cx.length); }
          else {
            /* mesma caixa, mesmas cores, a até 1,2px de onde estava (texto partido em palavras muda fração de pixel) */
            const cx = (v) => { const m = v.match(/^(.*) @([-\d.,]+) (.*)$/); return [m[1] + ' ' + m[3], m[2].split(',').map(Number)]; };
            for (let i = 0; i < ultimo.cx.length; i++) {
              const [ca, qa] = cx(ultimo.cx[i]), [cb, qb] = cx(depois.cx[i]);
              if (ca !== cb || qa.some((v, j) => Math.abs(v - qb[j]) > 1.2)) { anota('fim-diferente', 'caixa: ' + ultimo.cx[i] + '  ×  ' + depois.cx[i]); break; }
            }
          }
        }
        if (!viu) { anota('nao-tocou', 'a cena não começou'); }
        if (viva) { anota('nao-acabou', 'passou de 17 s'); }
        fim({ n, ms: Math.round(performance.now() - t0), fases: [...fases].join(''), viol: [...viol.values()] });
        return;
      }
      n++; confere();
      if (viva) { ultimo = retrato(); }
    }, 90);
  });
}

(async () => {
  const b = await chromium.launch();
  const fila = [];
  for (const l of LING) { for (const w of LARG) { fila.push([l, w]); } }
  const tudo = [];
  async function um([l, w]) {
    const p = await b.newPage({ viewport: { width: w, height: w < 700 ? 844 : 900 }, reducedMotion: 'reduce' });
    const erros = [];
    p.on('pageerror', (e) => erros.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|net::|Failed to load/.test(m.text())) { erros.push(m.text()); } });
    await p.route(/googletagmanager|facebook|google-analytics/, (r) => r.abort());
    await p.addInitScript(() => { try { sessionStorage.setItem('tv', '1'); } catch (e) {} });   // sem a entrada
    await p.goto(BASE + (l === 'pt' ? '/' : '/en/'));
    await p.waitForTimeout(900);
    if (process.env.CSS) { await p.addStyleTag({ content: process.env.CSS }); }   // para provar que a conferência pega defeito
    const quantas = await p.locator('.ia-tela').count();
    for (let k = 0; k < quantas; k++) {
      if (CENAS && !CENAS.includes(k)) { continue; }
      await p.evaluate(() => { const bt = document.querySelector('.ia-pausa'); if (!bt.classList.contains('parado')) { bt.click(); } });
      await p.locator('.ia-tela').nth(k).evaluate((e) => { const c = e.closest('.ia-cap'); if (!c.classList.contains('aberto')) { c.querySelector('.ia-capt').click(); } });   // o capítulo dela
      await p.waitForTimeout(600);
      await p.locator('.ia-tela').nth(k).evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await p.mouse.move(2, 2);
      await p.waitForTimeout(350);
      await p.evaluate(() => document.querySelector('.ia-pausa').click());
      const r = await p.evaluate(naPagina, k);
      tudo.push({ l, w, k, ...r });
    }
    if (erros.length) { tudo.push({ l, w, k: -1, n: 0, ms: 0, fases: '', viol: erros.map((e) => ({ tipo: 'erro-js', det: e, ms: 0, fase: '-' })) }); }
    await p.close();
  }
  const pool = Array.from({ length: JUNTOS }, async () => { while (fila.length) { await um(fila.shift()); } });
  await Promise.all(pool);
  await b.close();
  let ruins = 0;
  const resumo = new Map();
  for (const r of tudo.sort((a, c) => a.l.localeCompare(c.l) || a.w - c.w || a.k - c.k)) {
    if (r.k >= 0 && (r.n < 40 || r.fases !== '123')) { console.log('AMOSTRA CURTA', r.l, r.w, 'cena', r.k, 'n=' + r.n, 'ms=' + r.ms, 'fases=' + r.fases); ruins++; }
    for (const v of r.viol) {
      ruins++;
      const c = v.tipo + ' | cena ' + r.k + ' | ' + v.det.replace(/-?\d+(,-?\d+)+$/, '').replace(/\d+x\d+$/, '').replace(/\d+>\d+$/, '');
      if (!resumo.has(c)) { resumo.set(c, { ex: v, onde: [] }); }
      resumo.get(c).onde.push(r.l + r.w);
    }
  }
  for (const [c, v] of resumo) { console.log('\n' + c + '\n   ex.: ' + v.ex.det + ' (fase ' + v.ex.fase + ', ' + v.ex.ms + ' ms)\n   em: ' + v.onde.join(' ')); }
  const amostras = tudo.filter((r) => r.k >= 0);
  console.log('\n' + amostras.length + ' cenas, ' + amostras.reduce((s, r) => s + r.n, 0) + ' amostras, duração média ' + Math.round(amostras.reduce((s, r) => s + r.ms, 0) / amostras.length) + ' ms, ' + ruins + ' ocorrências');
  process.exit(ruins ? 1 : 0);
})();
