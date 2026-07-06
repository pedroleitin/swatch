# CLAUDE.md — Grid Palette

Guia para agentes de IA (Claude/Copilot) trabalharem neste repositório. Preferências
globais do usuário estão no `CLAUDE.md` de nível superior; este arquivo cobre o que é
específico do projeto.

## O que é

Gerador de paletas de cores que segue o padrão visual do projeto de referência
**Grid Gen 2** (tema creme claro + escuro, acento amarelo `#ffc800`, fontes Outfit /
Ubuntu Mono). Migrado de HTML/JS puro para a mesma stack do Grid Gen 2.

## Stack

- **React 19** + **Vite 7** + **Tailwind CSS 3**
- **colorthief** — quantização median-cut para extração de cores de imagens raster
- Sem TypeScript, sem test runner, sem linter configurado

## Comandos

```bash
npm install
npm run dev      # dev server com hot reload em http://localhost:5173
npm run build    # build de produção em dist/ (use para validar mudanças)
npm run preview  # pré-visualiza o build
```

**Sempre rode `npm run build` após alterar código** — é a única verificação
automatizada disponível. Não há testes nem lint.

## Convenções

- **Idioma:** responder ao usuário em **português brasileiro**. Comentários de código
  em português, curtos e só quando esclarecem algo não óbvio.
- **Estilo visual:** replicar o Grid Gen 2. Antes de inventar um componente, checar
  como ele é feito lá (`../GRID-GEN-2/src/App.jsx`).
- **Tokens de tema:** usar as CSS vars de `src/index.css` (`--c-bg`, `--c-panel`,
  `--c-text`, `--c-border-light`, `--c-border-medium`, `--c-btn-bg`, `--c-accent`).
  Nunca hardcodar cores de UI — elas mudam entre claro/escuro. `--c-text` é a cor
  neutra usada para bordas de seleção e drag (não usar o amarelo de acento aí).
- **Menor mudança possível** que resolva o pedido, no estilo do código existente.

## Verificação visual

Feita com `playwright-core` (Chrome headless via `channel: "chrome"`) na pasta de
sessão. Padrão:

```js
import { chromium } from "playwright-core";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
await p.addInitScript(() => localStorage.clear()); // estado limpo
await p.goto("http://localhost:5173/", { waitUntil: "networkidle" });
```

Limpar screenshots/scripts temporários ao terminar.

## Arquitetura

```
src/
  main.jsx                 # entrada React
  index.css                # tokens de tema + classes de componente (padrão Grid Gen 2)
  App.jsx                  # estado da paleta, tema, presets, export, acordeon da sidebar
  components/
    ColorBar.jsx           # barra de cor: seleção, edição inline, remover, drag horizontal, swatch
    ImageExtractor.jsx     # dropzone, canvas, marcadores, lupa, parsing de SVG
  utils/
    color.js               # conversões de cor (hex/rgb/hsl) + gerador de .ase
legacy/                    # versão anterior em HTML/CSS/JS puro (backup)
```

### Pontos-chave do estado (App.jsx)

- `palette` — array de HEX; `MAX_COLORS = 12`; `DEFAULT_PALETTE` de 5 cores.
- `selectedIndex` — barra ativa.
- `openAccordion` — **`Set`** de seções abertas (multi-open). Ordem da sidebar:
  Manual color → Image extractor → Preset → Settings → **Export (último)**.
- `savedPresets` — persistido em `localStorage` (`gp-presets`). `GRID_GEN_PRESETS` são
  os presets fixos do Grid Gen 2.
- Tema (`gp-theme`) e `showLabels` (`gp-show-labels`) também em `localStorage`.
- `extractorRef` — ref para `ImageExtractor` (forwardRef); `removeColor` chama
  `removeMarkerAt(index)` para remover o marcador correspondente no preview.

### ColorBar

- Drag de reorder é **horizontal**: o ghost nativo é escondido (imagem GIF 1×1
  transparente pré-carregada) e um preview próprio (`.drag-ghost`) acompanha só o eixo X,
  travado no Y. Reorder continua via drag-and-drop nativo.
- Número, botão remover (X sólido) e textos aparecem no hover; com `showLabels` ligado,
  ficam sempre visíveis.
- Cada barra tem um color picker circular (`.swatch-picker`).

### ImageExtractor

- **Raster (PNG/JPG):** `getPalette` (colorthief) → filtra fundo, detecta imagem
  em escala de cinza (croma RGB), ancora preto/branco dominantes por proporção de pixels.
- **SVG:** lê o **código** do arquivo (`parseSvgColors`) — fill/stroke/stop-color em
  atributos e CSS — em vez de rasterizar, para não perder traços finos. Rasteriza só
  para o preview e posicionamento de marcadores.
- Marcadores `{id, xPct, yPct, color}`; lupa (magnify) ao arrastar; drop-to-replace.

### Color Arrange

Ordena a paleta como arco-íris usando **croma em RGB** (`(max−min)/255`) para separar
cores de neutros — não usar saturação HSL, que dispara em tons muito claros/escuros
(bug já corrigido). Cores por matiz; neutros ao final por luminosidade.

## Git

Commit/push apenas quando o usuário pedir explicitamente. Trailer de commit conforme
preferência global.
