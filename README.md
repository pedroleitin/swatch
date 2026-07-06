# Grid Palette v3.0

Gerador de paletas de cores com o padrão visual do **Grid Gen 2** (tema creme
claro + escuro, acento amarelo, fontes Outfit / Ubuntu Mono).

Construído em **React 19 + Vite + Tailwind CSS 3** — a mesma stack do Grid Gen 2.

## Rodar localmente

```bash
npm install
npm run dev      # servidor de desenvolvimento em http://localhost:5173
npm run build    # build de produção em dist/
npm run preview  # pré-visualiza o build
```

## Funcionalidades

- **Cor manual:** editar HEX, seletor de cor circular (swatch), leitura de RGB/HSL.
- **Extrator de imagem:** solte ou clique para carregar; marcadores arrastáveis sobre
  a imagem extraem cores em tempo real, com lupa (magnify) ao arrastar; botão *Auto
  extract*. SVGs têm as cores lidas direto do código (fill/stroke/stop-color), o que
  preserva traços finos. Arraste uma nova imagem sobre a atual para substituir.
- **Paleta interativa:** seleção, edição inline do HEX, seletor de cor por barra,
  remover e reordenar (drag & drop horizontal com preview travado no eixo Y).
- **Color Arrange:** reordena a paleta como um arco-íris (por matiz), com os tons
  neutros ao final.
- **Presets:** presets fixos do Grid Gen 2 + salvar/apagar presets próprios
  (persistidos em `localStorage`).
- **Show labels:** exibe número, HEX, RGB e HSL fixos em cada barra.
- **Exportação:** `.TXT`, `.JSON` (config Tailwind), `.CSS` e `.ASE` (Adobe Swatch
  Exchange binário).
- **Tema claro/escuro** persistido em `localStorage`.
- **Sidebar em acordeon** (multi-open), no padrão do Grid Gen 2.

## Estrutura

```
src/
  main.jsx                 # entrada React
  index.css                # tokens de tema + componentes (padrão Grid Gen 2)
  App.jsx                  # estado da paleta, tema, exportação, layout
  components/
    ColorBar.jsx           # barra de cor (seleção, edição, drag & drop, swatch)
    ImageExtractor.jsx     # dropzone, canvas, marcadores, lupa, parsing de SVG
  utils/
    color.js               # conversões de cor + gerador de arquivo .ase
legacy/                    # versão anterior em HTML/CSS/JS puro (backup)
```

## Documentação

- [`CLAUDE.md`](./CLAUDE.md) / [`COPILOT.md`](./COPILOT.md) — guia para agentes de IA.
- [`CHANGELOG.md`](./CHANGELOG.md) — histórico de mudanças.
- [`BACKLOG.md`](./BACKLOG.md) — trabalho pendente.
