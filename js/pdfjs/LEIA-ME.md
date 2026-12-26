PDF.js 6.5.438 (Mozilla, licença Apache 2.0), sem alteração, copiado de
`pdfjs-dist/legacy/build/`. É quem desenha o CV dentro do site (`js/cv.js`).
Só é baixado quando alguém abre o visualizador.

Para atualizar: `npm pack pdfjs-dist`, trocar os dois `.mjs` juntos (as versões
têm de bater) e rodar `node tools/qa/qa.js`.
