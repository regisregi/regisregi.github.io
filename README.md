# Régis Regi · Portfólio 2027

Site estático (HTML + CSS + JS puros, sem build) servido pelo GitHub Pages como **user site** (`regisregi.github.io`) com domínio próprio `regisregi.com`. O conceito é o de **entrar numa televisão**: a TV liga, a abertura passa seis destaques como um serviço de streaming, e o resto é um portfólio para ser lido inteiro, com cada trabalho abrindo no próprio lugar. Preto absoluto, um acento violeta e vidro só como moldura.

## Estrutura

```
├── index.html                  → página única com todas as seções (pt-BR)
├── en/index.html               → mesma página em inglês, servida em /en/
├── analise.html                → Lab NLP (fora do ar: link comentado no index, ver Idiomas)
├── css/tokens.css              → design tokens (cores, fontes, ritmo) do index
├── css/site.css                → base do index: CV, sala de projeção, cenas, folhas e telas de IA
├── css/streaming.css           → a casca: abertura, barra, lista que abre, vidro (vem depois e manda)
├── css/style.css               → estilos do Lab NLP (analise.html)
├── js/entrada.js               → a TV que liga na chegada
├── js/streaming.js             → abertura com seis destaques, prateleira "Exibido em", barra, vidro
├── js/nome.js                  → o nome desenhado com as linhas de varredura (WebGL)
├── js/cenas.js                 → cenas da Mellin e do Mulheres que Escrevem (canvas)
├── js/site.js                  → abrir e fechar as linhas, sala de projeção, demais cenas, medição
├── js/cv.js                    → visualizador do CV (abre o PDF dentro do site)
├── js/ia.js                    → telas animadas do bloco "IA na pós-produção" (Competências)
├── js/pdfjs/                   → PDF.js da Mozilla, sem alteração; só baixa no clique do CV
├── js/analise.js               → motor de NLP + gráficos SVG do Lab
├── tools/teaser.sh             → gera os loops de assets/teasers/ a partir do master
├── assets/
│   ├── RE_GIS_REGI_PORTFOLIO_CV_2027.pdf    → CV em português, linkado em "Baixar CV"
│   ├── RE_GIS_REGI_PORTFOLIO_CV_2027_EN.pdf → CV em inglês, linkado em "Download CV" (/en/)
│   ├── og-regis-regi-3.jpg / -3-en.jpg      → miniatura do link, 1200x630 (pt / en)
│   ├── posters/                             → pôsteres e marcas dos painéis (ver posters/README.md)
│   ├── capas/                               → a cena de cada linha (`-c` = celular, `j/` = janela, `m/` = still com a logo, em Competências, `marcas/` = marcas dos destaques)
│   │                                          trocou a imagem com o mesmo nome? Suba o `?v=` dela nos dois HTML, senão o navegador mostra a antiga
│   ├── mini/                                → pôsteres pequenos da parede da abertura
│   └── favicon.svg
├── .github/workflows/atualiza-cv.yml     → sincroniza os dois CVs do Drive a cada 6 horas
├── .github/workflows/versiona-assets.yml → mantém o ?v= de css/js igual ao conteúdo
├── robots.txt                  → libera os buscadores e aponta o sitemap
├── sitemap.xml                 → as duas páginas públicas, com hreflang
├── CNAME                       → domínio custom (regisregi.com); não remover
├── .nojekyll                   → evita processamento Jekyll no Pages
└── README.md
```

## Visualizador do CV

"Baixar CV" (topo) e "CV em PDF" (fecho) abrem o PDF dentro do site, num
`<dialog id="cvw">`: as páginas inteiras lado a lado, clique para ler em tamanho
de texto, e o contato no fim. Código em `js/cv.js`,
estilo no fim do `css/site.css`, textos nos dois HTML. Quem desenha é o PDF.js
(`js/pdfjs/`, hospedado aqui), baixado só no clique. Páginas, tamanho e links
saem do próprio arquivo, então trocar o PDF no Drive não exige mexer em nada.
Sem JS, os links continuam baixando o arquivo.

O contato não envia nada sozinho: o site não tem servidor. A mensagem abre
pronta no programa de e-mail (ou no Gmail) de quem escreve.

## CV sincronizado do Drive

Os dois currículos, `assets/RE_GIS_REGI_PORTFOLIO_CV_2027.pdf` (português) e
`assets/RE_GIS_REGI_PORTFOLIO_CV_2027_EN.pdf` (inglês), são mantidos iguais aos
arquivos do Google Drive pelo workflow `.github/workflows/atualiza-cv.yml`. Os
caminhos nunca mudam, então os botões de CV continuam apontando para o mesmo
lugar e o site serve os PDFs localmente, sem depender do Drive no clique.

Os mesmos PDFs também ficam no nome antigo (`..._CV_2026.pdf` e
`..._CV_2026_EN.pdf`), para não quebrar links diretos que já circularam.

Roda a cada 6 horas e também no botão **Run workflow** da aba Actions, para
usar logo depois de atualizar o Drive sem esperar a próxima rodada.

**Como atualizar o CV:** no Drive, abrir o menu do arquivo e usar
**Gerenciar versões → Fazer upload de nova versão**. Não apagar e subir de
novo: arquivo novo ganha ID novo, e o workflow continuaria buscando o ID
antigo. Os IDs em uso estão nas variáveis `PT_ID` e `EN_ID` do workflow.

O compartilhamento precisa continuar em **qualquer pessoa com o link, leitor**.
Se virar restrito, o Drive passa a responder HTML em vez do PDF; o workflow
detecta e falha em vez de gravar lixo por cima do CV bom.

Antes de gravar, o workflow confere que a resposta começa com `%PDF`, que tem
entre 50 KB e 25 MB e que termina com `%%EOF`. Só faz commit se o conteúdo
mudou de verdade, então rodada sem alteração não gera commit nem rebuild.

## Deploy

Este repositório é o user site da conta `regisregi`: **todo push na `main` publica direto**, sem workflow de build e sem branch `gh-pages`. Os dois workflows (o que sincroniza os CVs e o que versiona css/js) publicam dando push na `main` como qualquer commit. O Pages está configurado em Settings → Pages com *Deploy from a branch* (`main`, `/ (root)`) e o domínio custom `regisregi.com`.

- O arquivo `CNAME` na raiz mantém o domínio configurado entre deploys. Não apagar.
- A branch `gh-pages` e o workflow antigos (herdados do project site) foram aposentados; se a branch `gh-pages` ainda existir no remoto, pode ser excluída.
- Certificado TLS emitido e **Enforce HTTPS** ativo: `http://regisregi.com` redireciona para `https://`.

## Idiomas

O português vive em `/` e o inglês em `/en/`, cada um com URL própria e HTML próprio. Não há tradução por JavaScript: a página inglesa é indexável e não pisca no idioma errado ao carregar.

- Os dois arquivos se apontam com `hreflang` (`pt-BR`, `en` e `x-default` no português), e o seletor `PT` / `EN` fica no cabeçalho.
- CSS, JS e assets são compartilhados. A página em `/en/` referencia tudo com `../`.
- Os ids das seções são traduzidos (`about`, `work`, `skills`, `writing`, `contact`). O scrollspy do `js/site.js` lê esses ids do próprio rail e do menu do topo, então não há lista de ids fixa no código e o mesmo script serve aos dois idiomas.
- As classes de cor de trilha (`dot-roteiro`, `dot-curadoria`) seguem em português nos dois: são nomes de classe do CSS, não texto visível.
- Ao editar um trabalho, editar nos dois arquivos. São páginas independentes de propósito.
- Cada idioma tem o seu CV em PDF: o português linka `RE_GIS_REGI_PORTFOLIO_CV_2027.pdf` e o inglês `RE_GIS_REGI_PORTFOLIO_CV_2027_EN.pdf`.
- Cada idioma tem a sua miniatura do link: `og-regis-regi-3.jpg` e `og-regis-regi-3-en.jpg`.

## Busca (SEO)

Cada página tem `title`, `description`, `canonical` e o par `hreflang` ligando
português e inglês. Além disso:

- **`robots.txt`** libera tudo e aponta o `sitemap.xml`. O que não deve ser
  indexado é marcado com `noindex` na própria página, nunca bloqueado aqui:
  página bloqueada no `robots.txt` não chega a ser lida, então o buscador
  nunca veria o `noindex`.
- **`sitemap.xml`** lista só `/` e `/en/`, cada uma com os três `hreflang`.
  Ao publicar mudança grande de conteúdo, atualizar o `lastmod`.
- **`analise.html` está `noindex,follow`** enquanto o Lab estiver fora do ar,
  para não competir com a home. Ao religar o Lab, voltar a `index,follow` e
  reincluir a URL no sitemap.
- **Ficha `Person` (JSON-LD)** no `<head>` dos dois index. O `@id` é o mesmo
  nos dois de propósito: diz ao Google que as páginas descrevem a mesma
  pessoa, não dois homônimos. Regra ao editar: só afirmar ali o que o site já
  afirma em texto visível. Ao mudar cargo, cidade ou perfis, mudar nos dois.
- **Cartão de compartilhamento com imagem.** Os dois index têm `og:image`
  1200x630 com caminho absoluto (`og-regis-regi-3.jpg` no pt,
  `og-regis-regi-3-en.jpg` no en) e `twitter:card` em `summary_large_image`.
  Ao trocar a imagem, trocar o nome do arquivo também: as redes guardam o
  cartão em cache pelo endereço.

## Google Analytics

GA4 ativo, propriedade `G-R19SB2FGP1`, com o mesmo bloco `gtag.js` no `<head>` de três arquivos: `index.html`, `en/index.html` e `analise.html`. Ao mexer no snippet, mexer nos três.

A medição aprimorada do GA4 já cobre sozinha as visualizações de página, a rolagem, os cliques em links externos (YouTube, Instagram, Academia, LinkedIn) e o download do CV em PDF. Não há código nosso para nada disso.

O único evento manual é **`abrir_projeto`**, em `js/site.js`: expandir uma linha do índice não gera navegação, então o GA4 não enxerga sozinho qual projeto interessou a quem visitou. O evento sai só na abertura (não ao fechar), leva o parâmetro `projeto` com o nome da produção, e só dispara se `window.gtag` existir, de modo que nada quebra com o Analytics desligado ou bloqueado no navegador.

Para ver `projeto` como dimensão nos relatórios, é preciso registrá-la uma vez em Administrador → Definições personalizadas → Dimensão personalizada, com o parâmetro `projeto` e escopo de evento. Sem isso o evento é contado, mas o nome do projeto não aparece quebrado por produção.

Não há aviso de cookies no site. Se o tráfego da UE/LGPD virar preocupação, avaliar um banner de consentimento.

## A abertura (31/12/2026)

Pedido do dono: a associação de entrar dentro de uma televisão, com o Apple TV
como norte de linguagem e não de estrutura, porque "ainda é um portfólio
profissional". O que veio da TV está na porta (destaques, cena, a próxima linha acesa); o
que é do portfólio não mudou de ideia: uma lista que se lê inteira.

- **A barra** é transparente sobre a abertura e vira vidro quando a página anda.
  O nome pequeno só entra quando o grande sai (`nome-em-cena` no `<html>`). A
  aba da seção que se lê é uma cápsula que enche. Até 860px o menu desce para
  uma guia de vidro no pé. O LinkedIn fica no topo por decisão do dono.
- **Seis destaques** (`.dq`), trocados a cada poucos segundos pelo
  `js/streaming.js`: o nome e cinco trabalhos (`data-k` = a linha que o botão
  abre). Pausa à vista, e escolher um ponto para a troca. Em tela baixa (iPhone
  com as barras do Safari) o nome diminui para não entrar debaixo da barra: a
  conta está em `.nome-lugar`, no `streaming.css`.
- **O nome** (`js/nome.js`) é letra desenhada: linhas de varredura que engrossam
  onde há traço, com o violeta, o magenta e o azul da entrada. O ponteiro curva
  as linhas como um ímã. O texto continua no `<h1>`, para leitor de tela e
  busca, e é ele que aparece se não houver placa de vídeo.
- **Exibido em**: prateleira de pôsteres com setas; cada um abre a linha dele
  (`data-alvo`). Imagem deitada leva `data-deitado`, senão a prateleira muda de
  largura enquanto carrega.
- `window.cenaParada = segundos` congela o nome e as cenas, para foto e teste.

## A lista que abre

Trabalho e os capítulos de IA usam a mesma peça, `.linha`: uma vitrine de vidro
com a janela (a cena da obra e a marca), o nome, a frase que puxa e o sinal.

- **Abre no lugar, uma por vez.** Um clique em qualquer ponto da cabeça abre; se
  a de cima estava aberta, a página sobe até a nova e só então a de cima fecha,
  fora da vista e com a rolagem compensada (por isso `overflow-anchor: none` no
  `main`). Esc fecha. "Abrir todos" é para quem quer varrer.
- **A próxima se apresenta**: com uma aberta, a de baixo troca o "+" por "A
  seguir". A primeira linha já chega aberta, para mostrar o que há dentro das
  outras.
- **A luz é a da obra**: `--luz` no `<li>` (três números RGB) tinge a borda, o
  brilho e a ficha. A cena fica em `.vidro > .cena`, com o recorte em `--foco`.
- **Fechada não é apagada**: `hidden="until-found"`, então o Ctrl+F acha e abre.
  Sem JS, tudo aberto.
- O endereço acompanha (`#dot`, `#pista`) e serve de link direto. A troca de
  idioma leva junto o trabalho aberto.
- **Vidro é moldura, nunca fundo de texto corrido.** O acabamento (reflexo, gel,
  luz) é a parte Frutiger Aero do pedido, em versão escura.

## Escrita: folhas em revisão

Cada texto é uma folha com uma frase dele em serifa grande, um trecho e as
marcas de caneta de quem relê (sublinhado, círculo, risco, nota à margem).

- **Frases e trechos são citações dos próprios textos**, com a página no pé.
  Ao trocar, copiar do original. No inglês, tudo vem traduzido: frase, nota
  à mão e trecho.
- As folhas são de gel, em azul, violeta e magenta: as cores da luz do nome.
  Decisão do dono: nada de verde, vermelho ou amarelo aqui.
- `Newsreader` (serifa) e `Nothing You Could Do` (letra de mão) só existem
  dentro do papel. Em volta vale a gramática das outras seções: lede em
  Anton com uma palavra no acento, colunas com fio, número mono e título.
- Marcar uma palavra: `<span class="pena pena-sub|pena-volta|pena-risco">` com
  o `<svg class="pena-traco">` dentro. Pontuação colada na palavra vai junto,
  dentro de `.junto`, para não cair sozinha na linha de baixo.

## Entrada: a TV acorda

Pedido do dono (30/12/2026), segunda versão: "algo mais sério e mais inspirado,
mais psicodélico também, mas que seja suave", em até 3 segundos. A primeira era
um ícone de TV com chuvisco.

Um monitor de estúdio no escuro. A linha do tubo acende, abre como um olho, a
câmera entra nele e as linhas se acalmam no nome, no lugar exato em que ele
está na página (`js/entrada.js`, bloco ENTRADA no `site.css`). A referência é a
[Magnet TV](https://whitney.org/collection/works/6139) do Nam June Paik (1965):
um ímã encostado no tubo entorta a imagem. Tudo é desenhado só com as linhas de
varredura da tela, em WebGL, sem vídeo e sem biblioteca.

- **Uma vez por visita** (`sessionStorage`) e **nunca com endereço direto**
  (`#gestao`, `#dot`): quem recebeu um link de candidatura cai no conteúdo.
- **Não prende ninguém**: clique, toque, tecla ou rolagem pulam. Aparelho sem
  placa de vídeo, ou lento demais, abre o site direto.
- **Termina no nome novo**: a entrada pede a máscara das letras ao `js/nome.js`
  (`window.nomeLuz.mascara()`), então as linhas dela viram as linhas dele.
- **Para rever**: `regisregi.com/?tv`.
- **Ritmo**: os tempos estão todos na tabela do começo do arquivo, em
  milésimos de segundo, um par [começa, termina] para cada movimento.
- Quem decide é o script do `<head>`, antes da primeira pintura. Se o
  `entrada.js` não carregar, a cortina sai sozinha.

## Competências: IA na pós-produção

O bloco de IA ocupa a largura toda de Competências, nesta ordem: a intenção
(ao lado do título), a **gestão** (`.ia-gestao`), o método (cinco regras) e as
seis etapas da pós (`.ia-producao`). As outras três frentes ficam embaixo, nas
mesmas três colunas, com Operação & gestão primeiro.

- **Só entra uso real.** Cada linha foi confirmada pelo dono (dez/2026). Para
  incluir outra, confirmar com ele antes. Nenhum cliente é citado como uso de
  IA; os nomes em "Onde já fiz isso" são experiência em coordenação.
- **O método tem cinco regras**: foco, critério, processo, organização e
  inovação. É assim que o dono quer ser lido por um empregador; o texto de
  cada regra pode mudar, a lista não.
- PT e EN têm a mesma estrutura (`.ia-topo`, `.ia-gestao`, `.ia-metodo`,
  `.ia-etapas`) e o QA compara a contagem de itens entre os dois.
- "Relatórios de fluxo com LLM" mora neste bloco, não em Operação & gestão.

### O índice que recolhe a seção (30/12/2026)

Pedido do dono: contrair a seção de um jeito limpo, que motive a abrir e
continuar lendo. A primeira versão (dois blocos cortados com degradê) saiu no
mesmo dia: parecia texto interrompido e a seção ainda tinha três telas.

- **Sempre à mostra**: a intenção e a experiência em gestão. É o que uma vaga
  de coordenação pergunta primeiro.
- **Quatro capítulos** (`.linha`, a mesma peça de Trabalho): nome, quantidade,
  uma frase que pede resposta e a miniatura do que há dentro. Chegam fechados,
  abre um por vez, e termina no cabeçalho do próximo.
- **Fechado não é apagado**: `hidden="until-found"`, o Ctrl+F acha e abre. Sem
  JS, tudo aberto.
- **As quantidades contam o que está dentro** (6 frentes, 5 regras, 16 usos em
  6 etapas): mudou a lista, mude o título, em PT e EN.
- "Pausar animações" existe nos dois capítulos animados, com um estado só.

### As telas de cada etapa (dez/2026)

Pedido do dono: a lista serve a quem é da área; para quem não é, a seção era
chata. Cada etapa ganhou uma tela que **mostra** o que a lista diz, sempre em
três tempos: a entrada como ela chega, a IA preparando (violeta) e uma pessoa
decidindo (branco, com o cursor). É a regra "Critério" do método posta em
movimento, tela a tela. Embaixo de cada tela há uma frase para leigo
(`.ia-simples`); a lista aprovada continua inteira, depois do fio.

- **O HTML traz cada tela no estado final** (a pessoa já decidiu). É o que
  fica sem JS, fora da vez da tela e o que o `qa.js` mede. O `js/ia.js` só
  volta a cena ao começo, toca e repõe o HTML como veio.
- **Uma tela por vez, e só as que estão à vista.** No computador elas se
  revezam na ordem do fluxo; no celular toca a que está na tela. O mouse
  sobre a etapa ou o toque na tela pede a vez. "Pausar animações" para tudo.
- **O texto das cenas mora no HTML**, nas duas línguas (o texto de chegada
  no próprio elemento, o de partida em `data-de`, `data-sim`, `data-botao`,
  `data-fonte`). O JS não tem texto. Nomes de arquivo, falas e pessoas das
  cenas são inventados: nenhum cliente, nenhum projeto.
- **Texto nunca fica por cima de texto**: quando um texto vira outro, é o
  mesmo elemento que troca de conteúdo, letra a letra. Cursor e varredura
  são caixas sem texto. Nada desce de `.7rem`, e a tela tem altura fixa: a
  animação não empurra o resto da página.
- **O violeta dentro das telas é estado ativo**: marca o que a IA está
  fazendo naquele momento; o branco marca a decisão da pessoa. É o uso de
  "estado ativo" previsto no `tokens.css`, não cor de enfeite.
- **Fuga do que o site já tem**: nada de trilho com nós (fluxo da Porta),
  barra enchendo (entregas da Mellin) nem onda de áudio (playlist).
- **Com "menos movimento" ligado as telas tocam igual**, como o resto do
  site (ver o bloco MOVIMENTO no `site.css`): aqui nada pisca nem treme.
- **`tools/qa/telas-ia.js` confere as animações em movimento** (o `qa.js` só
  vê o estado final). Ver "Controle de qualidade".

### Gestão primeiro (dez/2026)

Pedido do dono: o bloco abre mostrando IA na **gestão**, e não só na edição e
na finalização, porque ele se posiciona para vagas de coordenação e
gerenciamento. A primeira versão, com três telas pequenas, foi recusada
("achei pobre"). A de agora responde o que uma vaga dessas pergunta:

1. **Já fez?** `.ia-experiencia`: prazo, orçamento, equipe e entrega, cada um
   com um número e o trabalho que o comprova. O link abre a linha em Trabalho
   (`data-alvo`; `data-origem="gestao"` separa esse clique no Analytics).
   Número e cargo saem dos painéis de Trabalho: mudou lá, mude aqui.
2. **Como faz?** `.ia-mesa`: o painel de coordenação (cena `mesa` do
   `js/ia.js`). O canal pede mais uma rodada de notas, a IA empurra o que
   depende do corte e mostra o estrago no prazo e no gasto, a pessoa puxa o som
   para antes e libera a reserva, a fila do dia se refaz e o relatório sobe.
3. **E a IA?** `.ia-frentes`: seis frentes, o que ela prepara e o que ele
   decide. É tabela de verdade; no celular cada linha vira um bloco.

- **Os dados do painel são inventados** e a própria tela diz ("dados de
  exemplo"). As contas têm de fechar: saldo = orçado − previsto, linha a linha
  e no total, no começo (`data-a`) e no fim, em PT e EN.
- **As posições moram no HTML**, em semanas: `--x`/`--w` é o final, `data-a` é
  antes do pedido e `data-b` é depois que a IA refaz.
- **Violeta é o que a IA aponta, branco é o que a pessoa mexeu**, como nas
  outras telas. O caminho crítico é o violeta cheio, com legenda.
- O painel tem três arranjos, pela largura dele e não da janela (`@container`):
  inteiro numa tela (≥800px), com financeiro e fila lado a lado (≥680px) e
  empilhado, sem a fila (celular). A altura não muda durante a cena.

## Sala de projeção (vídeo dentro do site)

Clicar num pôster abre o vídeo em `<dialog>` nativo em vez de mandar o
visitante para o YouTube. O `<a href target="_blank">` continua no HTML: sem
JS, sem suporte a `<dialog>` ou com `data-embed="off"` num pôster, o clique
volta a levar para fora, que é a degradação honesta.

- **Nenhum iframe existe antes do clique** e nenhum sobrevive ao fechamento,
  então a página em repouso continua sem player. Verificado: 0 iframes antes,
  1 com a sala aberta, 0 depois de fechar.
- **`<dialog>` nativo de propósito**: entrega prisão de foco real, resto do
  documento inerte, Esc e top layer sem disputa de `z-index` com o rail (30),
  o topo (30), o grão (40) e o skip link (50).
- **A limpeza NÃO depende do evento `close`.** Ele existe na especificação,
  mas medindo aqui num `showModal()`/`close()` direto, sem nosso código no
  meio, ele não disparou, e a página ficava com `body position: fixed`, ou
  seja, travada sem rolagem depois de fechar o vídeo. `fecharAgora()` chama
  `limpar()` direto; o listener de `close` continua como rede, e `limpar()` é
  idempotente para rodar duas vezes não fazer nada na segunda.
- **Índice de episódios** quando o pôster é playlist: a sala ganha ao lado da
  tela o mesmo índice tipográfico que o site usa na seção de Trabalho, número
  em mono e título ao lado, faixa em exibição no acento. No celular ele desce
  para baixo do vídeo com rolagem própria e altura limitada.
- As faixas vêm de `<script type="application/json" id="proj-listas">` assado
  no HTML, extraído uma vez da própria lista do YouTube. **Nenhuma chave de
  API e nenhum script externo rodam no navegador de quem visita.** Ao mudar
  uma playlist, atualizar esse bloco nos dois arquivos.
- 302 e 502 apontam para a MESMA playlist de 6 vídeos (3 de cada série), então
  cada pôster carrega `data-start` e abre na sua própria faixa: `0` e `3`.
- As setas do rodapé andam entre **produções** da folha de contato; o índice
  ao lado da tela anda entre **episódios** da produção atual.
- Parâmetros do embed: `youtube-nocookie`, `playsinline=1` (sem ele o iOS
  arranca o vídeo para o player nativo em tela cheia e a premissa de reter
  morre), `color=white` para a barra vermelha não entrar na sala, `hl` vindo
  do `lang` da página.

**Instagram sobe DESLIGADO** (`EMBED_IG = false` em `js/site.js`). O embed
carrega como documento cross-origin legítimo, mas nunca foi confirmado
visualmente o que ele desenha, e o modo de falha é o pior possível num
portfólio: a sala abre e no meio dela um retângulo branco ou um pedido de
login, e quem olha conclui que o material não existe. São 4 pôsteres contra
13, e o painel do Grupo Sal é 100% Instagram, então a falha não seria um
pôster estranho, seria um trabalho inteiro quebrado. Para ligar: conferir os
quatro `.../embed/captioned/` em janela anônima e no celular; se os quatro
renderizarem o vídeo, trocar para `true`.

**Painel da Maracutaia.fm tem pôster e sala, com uma ressalva conhecida.**
O painel virou um mosaico vivo (`.peca-modulos`): fotos dos sets em
`assets/posters/maracutaia/` (azo, caiao, marta-supernova, rafael-nao-existe)
recortadas nas formas da marca, mais o padrão gráfico e o símbolo em
`assets/posters/marcas/`, ligado à playlist "Sets Maracutaia.fm". A sala monta o índice com as 9 faixas reais da playlist,
mas **7 das 9 devolvem erro 150 da IFrame Player API**: o dono do canal
desativou a exibição fora do YouTube para esses vídeos especificamente.
É configuração do canal (`@casa33rio`), não bug do site.

Decidido subir os 9 mesmo assim, ao contrário do Instagram, porque aqui o
modo de falha é CONHECIDO e contido, não uma incógnita: o YouTube desenha o
próprio card "assistir no YouTube" dentro do nosso retângulo preto (feio,
não quebrado), e "Ver original ↗" continua visível o tempo todo apontando
para a playlist completa. As duas faixas que hoje tocam embutidas são
`fNN-2GiPE0M` (Drama EFX Openhouse) e `u0Lxj6oraJk` (Mateus tuK). Se o dono
do canal liberar embed nas outras 7 no YouTube Studio, elas passam a tocar
sem eu precisar mudar nada: a permissão é checada pelo YouTube a cada
carregamento, não fica guardada no site.

## Teasers (loop mudo no lugar do pôster)

Decisão de dez/2026: o vídeo completo continua no YouTube e abre na sala de
projeção. O que mora no próprio site são **loops curtos e mudos** que tocam
por cima do pôster. Hospedar os vídeos inteiros aqui não cabe: o GitHub Pages
tem teto de 1 GB para o site, o Git recusa arquivo acima de 100 MB e a banda
tem limite de 100 GB por mês.

- **Arquivos:** `assets/teasers/<slug>.mp4`, 480x720 (a moldura 2:3 do
  pôster), H.264 sem áudio, 10 a 20 s, 2 a 5 MB cada.
- **Como gerar:** `tools/teaser.sh <master> <inicio> <duracao> <saida.mp4> [posicao_x]`.
  Usar o arquivo original, não um download do YouTube. `posicao_x` escolhe
  onde cortar o 2:3 dentro do 16:9 (0 esquerda, 0.5 centro, 1 direita).
- **Como ligar:** pôr `data-teaser="assets/teasers/<slug>.mp4"` no `<a>` do
  pôster, no `index.html`, e `data-teaser="../assets/teasers/<slug>.mp4"` no
  `en/index.html`.
- **Quando toca:** no mouse, ao passar por cima ou focar pelo teclado. No
  celular, o primeiro pôster que estiver quase inteiro na tela, um por vez.
- **Quando não toca:** quem pediu menos movimento ou ativou economia de dados
  vê só o pôster, sem baixar nada. Arquivo faltando ou com erro: o pôster
  volta sozinho.
- Funciona em pôster com link (`.sheet a`) e nos reels 9:16: quando o `<a>`
  tem `.reel-capa`, o vídeo entra dentro dela, logo depois do frame, e fica
  sob o número e o triângulo de play. Pôster `.mute` (sem link) não tem teaser.

## Espelho computador ↔ celular

Cada recurso visual tem duas faces, uma para o mouse e outra para o dedo, e as duas dizem a mesma coisa (`css/streaming.css` e `js/streaming.js`):

| Recurso | Computador | Celular |
|---|---|---|
| Abertura | cena à direita, texto à esquerda; o ponteiro curva o nome | cena ao fundo, texto embaixo; arrastar troca o destaque |
| Exibido em | prateleira com setas nas pontas | a mesma, com o dedo |
| Linha de trabalho | o vidro acende e a janela mostra a foto sob o ponteiro e volta para a logo quando ele sai | a janela mostra sempre a logo |
| Menu | abas no topo | guia de vidro no pé |
| Material do painel | fileira de pôsteres sobre a cena | fita deslizável com encaixe |

Pôster novo entra no painel do trabalho e na prateleira "Exibido em", nos dois idiomas.

## Pixel da Meta (ligado)

Conjunto de dados **`RegisRegiHome`**, ID `4734001130163052`, no portfólio
Maratonistas Podcast do Meta Business. O código está em `js/site.js`, no
objeto `META_PIXEL`, hoje com **`ATIVO: true`**.

O interruptor é único e não tem meio-termo: em `false`, nada é baixado da
Meta, nenhuma requisição sai e nenhum cookie de anúncio é criado. Não é evento
suprimido, é o pixel inexistente para quem visita. Vale para os dois idiomas
de uma vez, porque o arquivo serve as duas páginas.

Eventos ligados aos gestos que já existem na página:

| Evento | Gatilho |
|---|---|
| `PageView` | carga da página |
| `Contact` | clique em qualquer link `mailto:` ou em "Abrir no Gmail" no visualizador do CV |
| `Lead` | download do CV (botão "Baixar" do visualizador) |
| `ViewContent` | abrir uma linha do índice; leva o nome da produção |

`Contact` e `Lead` saem de um único listener no `document`, então valem para
os dois idiomas e para link novo que apareça depois, sem religar nada.

**Não há aviso de cookies, e o pixel está ligado assim mesmo, por decisão do
dono.** Isto é rastreamento publicitário de terceiro, categoria diferente do
Analytics. Se um dia entrar um banner de consentimento, o ponto de amarrar o
disparo ao aceite é a chamada de `carregarPixel()`, não os eventos: o certo é
não carregar nada antes do aceite.

Sem campanha rodando, o pixel não mostra relatório de visitantes: ele acumula
público de remarketing para uso futuro. Quem responde "quem visitou o site" é
o GA4.

## Pendências (TODO)

- **Vídeos hospedados localmente**: hoje os materiais das produções abrem via links do YouTube dentro de cada experiência (mapeados a partir dos hyperlinks do PDF do CV). O Régis vai baixar os vídeos ele mesmo mais tarde; quando existirem os arquivos, servir localmente (ou via storage próprio) e trocar os links por `<video>`.

## Controle de qualidade (QA automático)

**Regra da casa: nenhuma mudança entra na `main` sem o QA verde.** Em
dez/2026 uma mudança na Escrita cobriu texto nos notebooks e, de carona,
esticou o mosaico da Maracutaia; cada um tinha olhado só o tamanho de tela
da própria mudança. O `tools/qa/qa.js` olha todos.

O que ele faz: abre o site em **16 larguras** (320 a 1920), nas **duas
línguas**, com a página fechada e com **cada uma das 13 linhas de Trabalho
aberta**, e reprova:

| regra | o que pega |
|---|---|
| `cobre-texto` / `texto-sobre-texto` | imagem, vitrine ou outro texto por cima de texto |
| `sai-da-coluna` | item de grade mais largo que a própria célula |
| `sai-da-tela` / `rola-de-lado` | conteúdo passando da tela, página rolando de lado |
| `letra-pequena` | letra abaixo do piso de `.7rem` (11,2px) |
| `toque-pequeno` | alvo de toque < 24px (44px nos controles fixos do celular) |
| `clique-bloqueado` | algo por cima do nome da linha, que não recebe o clique |
| `img-quebrada` / `img-sem-alt` / `ancora-sem-destino` / `erro-js` | o básico |
| `entrada` | a TV da chegada que não desenha, não termina, não pula, repete na visita, toca com endereço direto ou segura quem não tem placa de vídeo |
| `linhas` / `nao-cabe` | trabalho ou capítulo que não abre sozinho, não pousa à vista, não cabe na tela do computador ou não fecha com Esc |
| `abertura` | destaque que não troca, pausa que não pausa, nome que não é desenhado (ou que some quando a placa falha), destaque debaixo da barra em tela baixa |
| `cena` | canvas que não desenha ou não anda |
| `fila-muda-de-tamanho` / `seta` | "Exibido em" que muda de largura enquanto carrega ou não chega à última |
| `bloco-em-branco` | conteúdo que espera a rolagem e não aparece |
| `parou-no-meio` | o próprio teste quebrou naquela tela: olhar antes de confiar no resto |
| `texto-cortado` / `texto-recortado` | texto que não cabe na própria caixa |
| `contagem` / `fora-do-eixo` | número que não bate com a lista; coisa fora da margem única |
| `pt-en-diferentes` | PT e EN com estrutura diferente (seções, linhas, imagens por painel) |
| `pouso-errado` | endereço direto (`#gestao`, `#escrita`) que para longe do título quando as fontes demoram |

Sangria de propósito (algo que passa da coluna por desenho) entra na lista
`SANGRIAS` do script, **sempre com o motivo ao lado**.

Rodar na máquina:

```bash
python3 -m http.server 8080 &
node tools/qa/qa.js            # completo, uns 8 min; LARGURAS=390,1440 LINGUAS=pt encurta
node tools/qa/qa.js --rapido   # 390, 820, 1280 e 1440
```

Relatório em `tools/qa/saida/relatorio.md` e fotos de 390, 820, 1280 e 1440
(página inteira e cada linha aberta) em `tools/qa/saida/`.

As telas animadas do bloco de IA (Competências) têm conferência própria. O
`qa.js` mede onde as coisas param; ali o texto troca em movimento, e um
defeito só aparece no meio da cena, numa largura ou numa língua:

```bash
node tools/qa/telas-ia.js            # 16 larguras, PT e EN, ~6 min
node tools/qa/telas-ia.js --rapido   # 320, 390, 700, 1024 e 1440 (o que roda no GitHub)
CENAS=0 node tools/qa/telas-ia.js    # só o painel de coordenação
```

Ele toca todas as cenas e, a cada ~90 ms, procura texto sobre texto, texto
cortado ou fora da tela, letra abaixo do piso, etapa mudando de altura e
cena que não termina igual ao HTML. Mudou texto de cena? Rode antes do PR.

No GitHub: o workflow **QA do site** (`.github/workflows/qa.yml`) roda em todo
pull request e em todo push na `main`, escreve o relatório no resumo da
execução e anexa as fotos como artefato. Depois roda o `telas-ia.js --rapido`.
Vermelho = não mergear.

## Para testar localmente

```bash
python3 -m http.server 8080
# abra http://localhost:8080
```

O Lab NLP depende de `api.rss2json.com` (o Medium bloqueia leitura server-side, então o feed é lido no navegador). Modo demo do Lab: `analise.html?demo=1`.

**O Lab está fora do ar por decisão do Régis.** A página e o `js/analise.js` continuam versionados e acessíveis pela URL direta; o que saiu foi o link na seção Escrita, comentado em HTML nos dois idiomas. Para religar, descomentar o bloco marcado nos dois arquivos (atenção ao caminho: `analise.html` no pt, `../analise.html` no en).

## O que personalizar

- **CV**: não trocar os PDFs na mão. Os dois são sincronizados do Google Drive por GitHub Actions (ver *CV sincronizado do Drive*). Basta subir a versão nova no Drive.
- **Cores do index**: `css/tokens.css`, com a regra de uso de cada cor comentada. `--accent` (violeta) é a única cor de interface; as quatro cores de frente (`--coord`, `--roteiro`, `--edicao`, `--curadoria`) são os leds da abertura, de Sobre e da lista: vermelho, rosa, azul e violeta (decisão do dono: nada de verde ou amarelo). Mudar também em `css/streaming.css` (`.led--*` e `.frente--*`). A luz de cada obra é o `--luz` da linha dela.
- **Cores do Lab**: `:root` no topo do `css/style.css` (paleta de dados validada para daltonismo).
- **Trabalhos**: cada experiência é um `<li class="linha row">` nos dois HTML: a cena (`.vidro`), a cabeça (janela, nome, frase, sinal) e o painel. Para adicionar, copiar uma linha, renumerar e pôr as imagens em `assets/capas/` e `assets/capas/j/`.
- **Um eixo só**: título, frase e conteúdo de toda seção começam na mesma margem (`--borda`); o vidro das linhas sai dela (`--sai`), o texto não. O `tools/qa/qa.js` reprova o que sair disso.
- **Pôsteres**: um `<figure>` por produção na `.sheet` do painel, em 2:3 e em cor cheia. Com material público, o pôster é link e abre a sala de projeção; sem material, `<figure class="mute">`. Arquivos e nomes em `assets/posters/README.md`.
- **Medida do painel**: o `max-width: 70ch` fica nos `<p>` e na `.tagline`, não no `.panel-inner`. Assim o texto mantém a medida de leitura e o contact sheet usa a largura inteira da linha.
- **Links de material**: inline no corpo do parágrafo, com a classe `.plink` (itálico, sublinhado, azul, seta ↗), no lugar exato onde o título do projeto é citado — não em lista de chips no fim do parágrafo. Se o texto não citar o título por nome, inserir a citação para o link ter onde pousar (ver DOT Cine e Porta dos Fundos como exemplo). Sem link conhecido, o título fica só em `<strong>`.
- **Contato**: e-mail e LinkedIn na seção `#contato`. Por decisão do dono, o site não expõe telefone nem retrato; não reintroduzir.

## Créditos técnicos

Fontes via Google Fonts (Anton, Archivo e Space Mono). Sem dependências, sem frameworks, com skip link, foco visível, contraste AA e paleta de dados do Lab validada para daltonismo. O movimento é suave e não pisca; por decisão do dono ele continua com "reduzir movimento" ligado, e a abertura e as telas de IA têm botão de pausa.
