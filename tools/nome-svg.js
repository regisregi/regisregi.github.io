/* RÉGIS REGI · portfólio — o nome parado, em SVG, dentro do HTML

   Enquanto a placa de vídeo não desenha o nome (js/nome.js), o que se vê é
   este desenho: as mesmas letras, com as linhas e as cores do sinal no segundo
   3, que é onde a luz começa. Ele já vem no HTML, então aparece na primeira
   pintura e não espera fonte nem script.

   As letras saem da função desenho() do próprio js/nome.js. Mudou letra ou cor
   lá, rodar de novo:   node tools/nome-svg.js */
const fs = require("fs"), path = require("path"), raiz = path.join(__dirname, "..");
const js = fs.readFileSync(raiz + "/js/nome.js", "utf8");
const trecho = js.slice(js.indexOf("var S = "), js.indexOf("/* ---------- os desenhos da placa"));
const { desenho, S, RC } = new Function(trecho + "; return { desenho: desenho, S: S, RC: RC };")();

/* a mesma conta de FORMA, em js/nome.js: distância do ponto até a letra */
const curva = (x, y) => Math.pow(Math.pow(Math.abs(x) + 1e-6, 2.5) + Math.pow(Math.abs(y) + 1e-6, 2.5), .4);
const caixa = (x, y, r) => { x += r; y += r; return Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(Math.max(x, y), 0) - r; };
function distancia(P, qx, qy) {
  let dist = 1e3;
  for (const a of P) {
    const h = S * .5 * Math.abs(a[4]); let u, c = -1;
    if (a[4] > 0) {
      let ex = a[2] - a[0], ey = a[3] - a[1]; const l = Math.hypot(ex, ey); ex /= l; ey /= l;
      const vx = qx - a[0], vy = qy - a[1], x = vx * ex + vy * ey, sa = a[5] > 1.5, sb = a[5] % 2 > .5, fora = Math.max(-x, x - l);
      u = ex * vy - ey * vx; c = Math.max(sa ? -x : -1, sb ? x - l : -1);
      if (fora > 0 && !(-x > 0 ? sa : sb)) { u = curva(fora, u); }
    } else {
      const vx = (qx - a[0]) * a[2], vy = (qy - a[1]) * a[3]; if (vx < 0 || vy < 0) { continue; }
      u = RC - curva(vx, vy);
    }
    dist = Math.min(dist, caixa(Math.abs(u) - h, c, h * .3));
  }
  return dist;
}

/* o contorno: anda pela grade, liga os cruzamentos e tira os pontos que sobram */
function contorno(D) {
  const e = .004, x0 = -.03, y0 = -.36, nx = Math.ceil((D.larg + .06) / e), ny = Math.ceil((D.alt + .4) / e), v = new Float64Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) { for (let i = 0; i <= nx; i++) { v[j * (nx + 1) + i] = distancia(D.p, x0 + i * e, y0 + j * e); } }
  const V = (i, j) => v[j * (nx + 1) + i], liga = new Map(), pos = new Map();
  const corte = (i, j, k, l) => {   // ponto em que a borda cruza o lado da grade
    const chave = i + "," + j + "," + k + "," + l, a = V(i, j), b = V(k, l), t = a / (a - b);
    pos.set(chave, [1000 * (x0 + (i + (k - i) * t) * e), 1000 * (y0 + (j + (l - j) * t) * e)]); return chave;
  };
  for (let j = 0; j < ny; j++) { for (let i = 0; i < nx; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], d = c.map((q) => V(q[0], q[1]) < 0), sai = [], entra = [];
    for (let k = 0; k < 4; k++) {
      const m = (k + 1) % 4; if (d[k] === d[m]) { continue; }
      const [A, B] = k < 2 ? [c[k], c[m]] : [c[m], c[k]];
      (d[k] ? sai : entra).push(corte(A[0], A[1], B[0], B[1]));
    }
    sai.forEach((s, k) => liga.set(s, entra[k]));
  } }
  const enxuga = (p, tol) => {
    if (p.length < 3) { return p; }
    const [ax, ay] = p[0], [bx, by] = p[p.length - 1], l = Math.hypot(bx - ax, by - ay); let pior = 0, onde = 0;
    for (let k = 1; k < p.length - 1; k++) { const q = l ? Math.abs((bx - ax) * (p[k][1] - ay) - (by - ay) * (p[k][0] - ax)) / l : Math.hypot(p[k][0] - ax, p[k][1] - ay); if (q > pior) { pior = q; onde = k; } }
    return pior <= tol ? [p[0], p[p.length - 1]] : enxuga(p.slice(0, onde + 1), tol).slice(0, -1).concat(enxuga(p.slice(onde), tol));
  };
  let txt = "";
  while (liga.size) {
    const ini = liga.keys().next().value, p = []; let k = ini;
    while (liga.has(k)) { p.push(pos.get(k)); const n = liga.get(k); liga.delete(k); k = n; }
    if (p.length < 12) { continue; }
    p.push(p[0]);
    const q = enxuga(p, .7).map((a) => a.map(Math.round)); let [x, y] = q[0];
    txt += "M" + x + " " + y + "l";
    txt += q.slice(1, -1).map((a) => { const s = (a[0] - x) + " " + (a[1] - y); x = a[0]; y = a[1]; return s; }).join(" ").replace(/ -/g, "-") + "z";
  }
  return txt;
}

/* as cores, as de SINAL em js/nome.js no segundo 3 */
const T = 3, TAU = 6.2831, passo = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const mistura = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
function cor(ciclo, onda) {
  const f = 1.04 + .24 * onda, k = TAU * ciclo, A = Math.pow(.5 + .5 * Math.cos(k), 3), B = Math.pow(.5 + .5 * Math.cos(k + 2.64), 3);
  const p = mistura(mistura([.05, .02, .42], [.371, .258, 1], passo(.15, .9, f)), [.75, .68, 1.1], passo(1, 1.25, f));
  const c = [p[0] + .62 * (.48 * A + .01 * B), p[1] + .62 * (.05 * A + .19 * B), p[2] + .62 * (.27 * A + .42 * B)];
  return "#" + c.map((x) => Math.round(255 * Math.pow(1 - Math.exp(-x * (1.7 + 1.5 * onda)), 1 / 2.2)).toString(16).padStart(2, "0")).join("");
}
/* degradê que se repete: 'ciclo' = a*x + b*y + c, com x e y em alturas de letra */
function grade(id, a, b, c, tinta) {
  const n = a * a + b * b, r = (v) => Math.round(v * 1000), px = -c * a / n, py = -c * b / n;
  let s = `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" spreadMethod="repeat" x1="${r(px)}" y1="${r(py)}" x2="${r(px + a / n)}" y2="${r(py + b / n)}">`;
  for (let i = 0; i <= 8; i++) { s += `<stop offset="${i / 8}" ${tinta(i / 8)}/>`; }
  return s + "</linearGradient>";
}
function monta(linhas, classe, id) {
  const D = desenho(linhas), L = Math.round(D.larg * 1000), A = Math.round(D.alt * 1000), M = A / 2, mais = .8 / D.alt, gx = 1 / (D.larg + .92 - 1), desl = -.5 - T * .045;
  const pinta = (k) => `stop-color="${cor(k, .08)}"`, branco = (k) => { const o = .5 + .5 * Math.sin(TAU * k); return `stop-color="#fbf3ff" stop-opacity="${(.72 * o * o).toFixed(2)}"`; };
  /* o escuro entre as linhas, com a mesma onda da varredura */
  let fio = ""; for (let x = -60; x <= L + 60; x += 90) { const q = x / 1000, y = -1000 * (.012 * Math.sin(q * 1.7 + T * .55) + .007 * Math.sin(q * 4.1 - T * .8)); fio += (fio ? " " : "M") + x + " " + Math.round(y * 10) / 10; }
  const vaos = [-1, 0, 1].map((k) => `<use href="#${id}f" y="${62.5 * k}"/>`).join("");
  return `<svg class="nome-base ${classe}" viewBox="0 0 ${L} ${A}" aria-hidden="true" focusable="false"><defs><clipPath id="${id}c"><path d="${contorno(D)}"/></clipPath>` +
    grade(id + "a", gx, -mais, desl + .4, pinta) + grade(id + "b", gx, mais, desl - .4, pinta) + grade(id + "o", .2, .8, -T * .11, branco) +
    `<path id="${id}f" d="${fio}"/><pattern id="${id}v" patternUnits="userSpaceOnUse" x="-60" y="-31.25" width="${L + 120}" height="62.5" viewBox="-60 -31.25 ${L + 120} 62.5"><g fill="none" stroke="#1a0c4a"><g stroke-width="27" stroke-opacity=".26">${vaos}</g><g stroke-width="13" stroke-opacity=".4">${vaos}</g></g></pattern></defs>` +
    `<g clip-path="url(#${id}c)"><path fill="url(#${id}a)" d="M-60-400H${L + 60}V${M}H-60z"/><path fill="url(#${id}b)" d="M-60 ${M}H${L + 60}V${A + 60}H-60z"/><path fill="url(#${id}o)" d="M-60-400H${L + 60}V${A + 60}H-60z"/><path fill="url(#${id}v)" d="M-60-400H${L + 60}V${A + 60}H-60z"/></g></svg>`;
}
const svg = monta(["RÉGIS REGI"], "nome-base--uma", "nu") + monta(["RÉGIS", "REGI"], "nome-base--duas", "nd");
for (const pagina of ["index.html", "en/index.html"]) {
  const arq = raiz + "/" + pagina, antes = fs.readFileSync(arq, "utf8");
  const [, ini, texto] = antes.match(/(<h1 class="nome">)(<span class="nome-txt">.*?<\/span><\/span>)(?:<svg.*?<\/svg>)*<\/h1>/);
  const depois = antes.replace(/<h1 class="nome">.*?<\/h1>/, () => ini + texto + svg + "</h1>");
  fs.writeFileSync(arq, depois); console.log(pagina, svg.length + " bytes de desenho");
}
