# COPILOT.md — Grid Palette

Guia para o GitHub Copilot / agentes de IA neste repositório.

> As instruções de projeto são compartilhadas entre agentes. O conteúdo canônico está
> em [`CLAUDE.md`](./CLAUDE.md) — leia-o primeiro. Este arquivo resume o essencial.

## TL;DR

- **Projeto:** gerador de paletas de cores no padrão visual do **Grid Gen 2**.
- **Stack:** React 19 + Vite 7 + Tailwind CSS 3 + colorthief. Sem TS, testes ou lint.
- **Idioma:** responder ao usuário em **português brasileiro**.
- **Validar:** `npm run build` após qualquer mudança de código (única checagem
  automatizada). Verificação visual via `playwright-core` (Chrome headless).
- **Estilo:** usar tokens CSS de `src/index.css` (`--c-*`); nunca hardcodar cores de UI.
  Replicar componentes do Grid Gen 2 quando existirem.

## Comandos

```bash
npm install
npm run dev      # http://localhost:5173 (hot reload)
npm run build    # dist/ — rodar para validar
npm run preview
```

## Mapa do código

| Arquivo | Responsabilidade |
| --- | --- |
| `src/App.jsx` | Estado da paleta, tema, presets, export, acordeon da sidebar |
| `src/components/ColorBar.jsx` | Barra de cor: seleção, edição, remover, drag horizontal, swatch |
| `src/components/ImageExtractor.jsx` | Dropzone, canvas, marcadores, lupa, parsing de SVG |
| `src/utils/color.js` | Conversões de cor + gerador de `.ase` |
| `src/index.css` | Tokens de tema + classes de componente |

Para detalhes de arquitetura (drag horizontal, extração raster vs SVG, Color Arrange,
`openAccordion` como `Set`), veja o `CLAUDE.md`.
