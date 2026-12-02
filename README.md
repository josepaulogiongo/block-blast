# Block Blast — games.giongo.dev.br

Puzzle arcade **8×8** feito 100% em HTML, CSS e JavaScript puro (zero dependências externas), projetado para integrar o catálogo de jogos web em **[games.giongo.dev.br](https://games.giongo.dev.br/)** ao lado de *Bad Ice Cream: Trilogy Edition* e *PULSEBREAKER*.

## Recursos

- **Visual unificado com `games.giongo.dev.br`**: tema escuro espacial (`#0b1020`), barra superior de navegação (`← Jogos`), layout `100dvh` sem rolagem e suporte a `safe-area-inset` para celular e desktop.
- **Jogabilidade fluida**: arraste e solte via Pointer Events com offset ergonômico no touch, *ghost preview*, destaque preditivo de linhas/colunas prestes a limpar e gerador justo de peças.
- **Combos e Multi-Clear**: multiplicador progressivo em limpezas consecutivas, bônus para cruzamentos linha + coluna e bônus de `+1.000` ao limpar o tabuleiro inteiro.
- **Áudio procedural (Web Audio API)**: sintetização em tempo real sem arquivos MP3/WAV externos, com controle de mudo persistido localmente.
- **Estatísticas locais**: recorde, melhor combo, linhas limpas e total de partidas salvos em `localStorage` (`block_blast_save_v1`) com opção de reset protegido por confirmação.
- **Performance consciente**: loop `requestAnimationFrame` sob demanda (0% de CPU em repouso) com pausa automática fora da tela (`IntersectionObserver` e `visibilitychange`).

## Segurança

- **Zero `innerHTML`**: toda a árvore DOM e os ícones SVG são construídos via `createElement`, `createElementNS`, `textContent` e `replaceChildren`.
- **CSP estrita sem `unsafe-inline`**: nenhum `<style>` ou `<script>` inline no `index.html`, zero CDNs externos e `connect-src 'none'`.
- **Cabeçalhos HTTP prontos (`_headers`)**: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` e `Cross-Origin-Resource-Policy`.
- **Validação de persistência**: leitura defensiva do `localStorage` com limite de tamanho, verificação de schema e clamp numérico.

## Estrutura do projeto

```text
├── index.html       # Casca arcade 100dvh, barra superior e modal de ajuda/estatísticas
├── styles.css       # Tokens visuais e layout alinhados ao games.giongo.dev.br
├── block-blast.css  # Estilos isolados do componente <block-blast> e animações GPU
├── block-blast.js   # Engine do jogo, áudio procedural, drag & drop e persistência segura
├── favicon.svg      # Ícone SVG no padrão escuro arredondado do catálogo
├── _headers         # Cabeçalhos HTTP de segurança e cache para Cloudflare Pages/Workers
└── LICENSE          # Direitos autorais (All Rights Reserved)
```

## Como rodar localmente

Por usar ES Modules (`type="module"`), sirva a pasta com qualquer servidor estático local:

```bash
npx serve .
```

Ou com Python:

```bash
python -m http.server 8080
```

Depois acesse `http://localhost:8080` (ou a porta exibida).

## Integração em `games.giongo.dev.br`

1. Copie `index.html`, `styles.css`, `block-blast.css`, `block-blast.js` e `favicon.svg` para `public/block-blast/` no projeto do Worker (`giongo-games`).
2. No `src/worker.js`, adicione `/block-blast` à normalização de barra final:

```js
if (
  url.pathname === "/bad-ice-cream" ||
  url.pathname === "/pulsebreaker" ||
  url.pathname === "/block-blast"
) {
  url.pathname = `${url.pathname}/`;
  return Response.redirect(url.toString(), 301);
}
```

3. No catálogo (`public/index.html`), substitua o card *Próximo Jogo Arcade* por um link para `/block-blast/`.

## Atalhos de teclado

| Tecla | Ação |
| --- | --- |
| `R` | Reiniciar partida |
| `M` | Silenciar / ativar som |
| `Enter` / `Espaço` | Iniciar ou jogar novamente nas telas de título/fim de jogo |
| `Esc` | Fechar modal de ajuda e estatísticas |

## Direitos Autorais

Copyright © 2026 José Paulo Giongo — **All Rights Reserved** ([LICENSE](./LICENSE)).

Este projeto está visível exclusivamente para fins de portfólio. Não é permitida a cópia, redistribuição, modificação ou uso comercial sem autorização expressa do autor.
