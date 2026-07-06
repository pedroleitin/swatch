# Changelog

Todas as mudanças notáveis deste projeto. O formato segue, de forma simplificada,
[Keep a Changelog](https://keepachangelog.com/), e o projeto usa versionamento em
`package.json` (atualmente **3.0.0**).

## [3.0.0]

Reescrita do gerador de paletas de HTML/JS puro para **React 19 + Vite + Tailwind
CSS 3**, adotando o padrão visual do projeto **Grid Gen 2**. A versão antiga foi
preservada em `legacy/`.

### Added

- **Extração de cores de imagem** com colorthief (quantização median-cut), marcadores
  arrastáveis sobre a imagem e extração em tempo real.
- **Lupa (magnify)** ao arrastar marcadores sobre a imagem.
- **Parsing de SVG pelo código** (fill/stroke/stop-color em atributos e CSS), evitando
  perder traços finos que somem na rasterização.
- **Detecção de imagens em escala de cinza** e ancoragem de preto/branco dominantes
  (por proporção de pixels), para capturar tons marcantes de fundo.
- **Drop-to-replace:** arrastar uma nova imagem sobre a atual substitui e atualiza as
  cores.
- **Sidebar em acordeon** (multi-open) no padrão Grid Gen 2, com Export como último item
  e aberto por padrão.
- **Seções Settings e Preset:** toggle *Show labels*, presets fixos do Grid Gen 2 e
  salvar/apagar presets próprios (`localStorage`).
- **Color Arrange:** reordena a paleta como arco-íris (por matiz), com neutros ao final.
- **Seletor de cor circular por barra** (`.swatch-picker`).
- **Exportação `.ASE`** (Adobe Swatch Exchange binário) e **`.JSON`** (config Tailwind).
- **Sombra sutil no grupo de cores** para separar cores claras do fundo.
- Bordas arredondadas na primeira e última barra de cor.

### Changed

- **Drag de reorder travado no eixo horizontal:** ghost nativo escondido e preview
  próprio que acompanha só o eixo X.
- **Borda de seleção e tracejado de drag** passam a usar a cor neutra do tema
  (`--c-text`) em vez do amarelo de acento — replicado para o tema escuro.
- Número, botão de remover e textos das barras aparecem no hover (fixos com
  *Show labels*).
- Botão *Close image* virou um ícone **X** compacto.
- Toggle *Show labels* reconstruído no estilo do Grid Gen 2.
- Export: substituído `.CSV` por `.JSON` (config Tailwind); ao todo 4 botões
  (`.TXT`, `.JSON`, `.CSS`, `.ASE`).
- Padding/margens da sidebar ajustados (respiro em torno de textos e botões, divisórias
  de fora a fora, padding de 16px).
- Projeto traduzido para inglês na interface.
- Fundo da página sem o padrão de dots.

### Fixed

- **Color Arrange** classificava tons quase-brancos/pretos como cores cromáticas por
  causa da saturação HSL; passou a usar croma em RGB para separar neutros corretamente.
- Ícone de arquivo indesejado no cursor durante o drag (drag image trocada por GIF
  transparente pré-carregada + `dropEffect = "move"`).
- Ao deletar uma cor lida de imagem, o marcador correspondente é removido do preview.
