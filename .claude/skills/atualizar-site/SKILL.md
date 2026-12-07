---
name: atualizar-site
description: Atualiza Hugo, o tema Blowfish (submódulo), as ferramentas do mise.toml e as imagens Docker do blog, lendo as notas de versão oficiais e respeitando a faixa de Hugo do Blowfish. Use quando pedirem para atualizar dependências, ferramentas, o tema ou o Hugo do blog.
---

# atualizar-site

Atualiza os softwares do blog com segurança, **uma coisa por vez**, sempre numa branch/PR. Obedece ao `CLAUDE.md` e à política de versões (`docs/MAINTENANCE.md`, seção 7).

## Política de versões

- A versão **estável mais nova possível**, limitada só por compatibilidade, com o motivo registrado.
- **Hugo** sempre dentro de `[module.hugoVersion]` (`min`/`max`) do `themes/blowfish/config.toml` da tag fixada.
- Sem alpha, beta, RC ou nightly. Node.js = **LTS mais novo**.
- Versões exatas no `mise.toml` (nunca `latest`). Blowfish = tag de release do submódulo.

## Passo a passo

1. `make check-updates` e leia `reports/updates.md` (em uso × mais nova × mais nova permitida).
2. Para cada item, leia as **notas de versão oficiais** (releases do Hugo e do Blowfish no GitHub, página *Updating* do Blowfish, changelog de cada ferramenta) procurando mudanças incompatíveis e *deprecations*. Cite os links no PR.
3. Atualize **um item por vez**, numa branch (`atualiza/<item>-<versao>`):
   - ferramenta do mise: editar a versão exata no `mise.toml` → `mise install`;
   - Blowfish: `make update-theme TAG=vX.Y.Z` (mostra changelog, diff da skill e faixa de Hugo). Se a faixa mudou, ajuste o Hugo **no mesmo PR**. Revise o diff da skill do Blowfish como código (sem hooks/comandos inesperados) e os overrides listados pelo alvo (inclusive `layouts/partials/recent-articles/cardview.html` da ordenação da home: siga o checklist de `docs/MAINTENANCE.md`, seção 8);
   - imagem do mermaid-cli: `MERMAID_IMAGE` no `Makefile` (e a tabela da política em `docs/MAINTENANCE.md`);
   - Lighthouse: `LIGHTHOUSE_VERSION`/`NODE_IMAGE` em `scripts/lighthouse.sh`, `LIGHTHOUSE_VERSION` em `scripts/test-idioma.sh` e os `ARG` de `docker/lighthouse/Dockerfile` (Node = LTS do `mise.toml`); apagar a imagem local antiga (`docker rmi blog-lighthouse:<versão antiga>`) e rodar `make lighthouse`.
4. **Depois de atualizar o Blowfish, confira também** (checklist completo em `docs/MAINTENANCE.md`, seção 8):
   - `make check-home` verde (home leve: o JSON tem de bater com o card do tema; se falhar, ajustar `$separador`/`$reLinhaMeta`/`$reTermo` no `cardview.html` e os seletores do molde em `assets/js/ordenar-home.js`) e nenhum WARN do `cardview.html` no `hugo --logLevel info`;
   - a busca: o `search.js` do tema ainda usa `new Fuse(...)`, `fuse.search(...)` e os campos `title`/`summary`/`permalink`/`section`/`date`/`externalUrl` (o `busca.js` escapa os resultados); testar uma busca e `/?s=termo`;
   - no navegador, cada ordenação da home com cards iguais aos do tema e o Console sem erros de CSP;
   - `make lighthouse-local PAGINAS="/ /en/ /<slug>/ /en/<slug>/"` antes do PR e `make lighthouse` depois do deploy: Performance, Acessibilidade, Boas práticas e SEO devem continuar em 100 (comparar com `docs/MAINTENANCE.md`, seção 4); o CSS que usa classes do tema (`bg-primary-100` dos avisos, `.max-w-prose`, `.chroma`) ainda se aplica;
   - chaves de i18n usadas pelos layouts sem texto em pt-BR ou en: o `make check-i18n` (no `validate`) lista; traduzir em `i18n/pt-BR.yaml` **e** `i18n/en.yaml`. No celular, os botões do cabeçalho (tema, busca, menu e idioma) precisam ter nome;
   - versão em inglês (sem override do tema): seletor de idioma no cabeçalho (computador e menu do celular, claro e escuro), `hreflang` no `<head>`, `/sitemap.xml` como índice de `/pt-br/sitemap.xml` e `/en/sitemap.xml`, `/en/index.xml`, e o `check-home` dos dois idiomas. Redirecionamento pelo idioma do navegador (override `layouts/partials/language-redirect.html` + `assets/js/idioma-config.js`): se o `make check-i18n` acusar mudança no `language-redirect.html`/`.js` do tema, traga as mudanças para o override, rode `make test-idioma` (CSP oficial, Chromium) e atualize `TEMA_IDIOMA` em `scripts/i18n.mjs`; nunca resolver com `'unsafe-inline'` na CSP. Rode `make test-idioma` a cada atualização do Hugo ou do Blowfish;
   - `themes/blowfish/layouts/_default/_markup/render-link.html` ainda lê `article.externalLinkForceNewTab` com padrão `true` (links externos em nova aba);
   - títulos de `/categories/` e `/tags/` em pt-BR e de `/en/categories/` e `/en/tags/` em inglês (vêm de `content/<taxonomia>/_index.md` e `_index.en.md`);
   - o banner de tecnologias e os números da home no celular (320, 360, 412 px), sem nada saindo da borda;
   - as classes sobrescritas listadas no `CLAUDE.md` (seção "Atualizações e ajustes").
5. Valide: `make validate`, `hugo --logLevel info` (corrigir *deprecations*), `make validate-diagrams` se mexeu em docs, e `make serve` + `make serve-prod` para revisão visual nos modos claro e escuro e no celular.
6. Se mudou `Makefile`, scripts ou `mise.toml`: peça ao autor para testar também em macOS (ou Ubuntu, se você estiver no macOS).
7. Abra o PR com: o que mudou, versões antes/depois, links das notas de versão, riscos e como desfazer (`git revert` ou `make update-theme TAG=<anterior>`).

## Não faça

- Hugo fora da faixa do Blowfish, mesmo que seja "só uma minor" (única exceção, decidida pelo autor: correção/patch da mesma minor do máximo, registrada na tabela de `docs/MAINTENANCE.md`, seção 7; não voltar para o máximo exato por causa do WARN).
- `git submodule update --remote` (vai para o topo da `main`, não para uma release).
- Atualizar na semana de um post importante ou com a CI vermelha por outro motivo.
- Commit/push sem pedido explícito do autor.
