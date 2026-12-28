# Projeto Dead Ahead — versão web

Este repositório contém o site Dead Ahead hospedado na Vercel, com catálogo público baseado na planilha `Planilha_completa_builds rev02.xlsx`, filtro público por Team e administração de builds personalizadas.

Repositório único: [storinoz/koalaboy-dead-ahead](https://github.com/storinoz/koalaboy-dead-ahead).

Endereço de produção configurado: [koalaboy-dead-ahead.vercel.app](https://koalaboy-dead-ahead.vercel.app/).

## Arquivos canônicos

- `data/personagens.json`: dados exibidos pelo site, com 52 personagens e 156 builds.
- `data/item-assets.json`: catálogo dos 16 conjuntos, com nome, imagem local e fonte dos 64 itens.
- `data/unit-assets.json`: catálogo de 52 personagens e 162 sprites entre aparências principais e skins.
- `data/unit-profiles.json`: classe, resumo e vantagens das 52 unidades.
- `data/team-assets.json`: catálogo dos 18 Teams, seus emblemas, bônus e afiliação das 162 skins.
- `data/team-bonuses.json`: descrições revisadas dos bônus de 2, 3 e 5 unidades, em inglês.
- `assets/units/<personagem>/*.png`: sprites exatos dos personagens e suas skins.
- `assets/classes/*.png` e `assets/perks/*.png`: ícones exibidos no perfil da unidade.
- `assets/teams/*.png`: emblemas exatos dos Teams, exibidos conforme a skin selecionada.
- `assets/items/*.png`: sprites dos quatro itens de cada conjunto; nomes seguem `<set>-<tipo>.png`.
- `assets/branding/*`: identidade visual e arte oficial usadas no cabeçalho.
- `downloads/Planilha_completa_builds_rev02.xlsx`: planilha completa oferecida para download.
- `index.html`, `styles.css`, `app.js` e `admin.js`: interface pública e editor administrativo.
- `shared/catalog.js`: lógica compartilhada de filtro e atributos do editor.
- `api/` e `lib/`: autenticação Better Auth com Vercel, autorização exclusiva do proprietário e armazenamento privado no Vercel Blob.
- `scripts/build.mjs` e `vercel.json`: compilação da pasta pública `dist/` e configuração das funções.
- `scripts/sync-item-assets.mjs`: baixa novamente os sprites e recria `data/item-assets.json`.
- `scripts/sync-unit-assets.mjs`: baixa personagens e skins e recria `data/unit-assets.json`.
- `scripts/sync-unit-profiles.mjs`: baixa classes, vantagens e textos e recria `data/unit-profiles.json`.
- `scripts/sync-team-assets.mjs`: verifica Teams, associa skins e baixa os emblemas; usa descrições revisadas de `data/team-bonuses.json`.
- `scripts/translate-builds-to-english.mjs`: traduz e padroniza todos os dados de builds para inglês.

## Regras

1. Preserve os personagens em ordem alfabética.
2. Preserve exatamente três builds originais por personagem em `data/personagens.json`. Builds personalizadas são adicionais e ficam no armazenamento persistente, sem reescrever o catálogo original.
3. Mantenha a correspondência entre nome, imagem, fonte e builds.
4. Não substitua a aparência principal por skins.
5. Recomendações alteradas devem ser verificadas em fontes atuais.
6. Hospede na Vercel. O catálogo público deve continuar legível se o login ou o armazenamento de builds estiver temporariamente indisponível.
7. Teste layouts de computador e celular antes de publicar.
8. Ao adicionar um conjunto, inclua Cup, Knife, Watch e Book em `data/item-assets.json` e `assets/items`.
9. Em telas grandes, mantenha o perfil à esquerda com 60% da largura e About this unit / How to use this build à direita com os 40% restantes. Abaixo, itens em grade 2×2 na ordem Cup, Watch, Knife e Book; critérios em largura total e navegação na sequência. Em celular, empilhe os blocos para preservar a legibilidade.
10. Sem filtro de Team, a lista lateral mostra somente a unidade principal. Com um Team selecionado, mostre nome e sprite de cada skin afiliada ao Team; o clique deve abrir a skin correspondente. O filtro é público, compacto e funciona junto com a busca.
11. Não use imagens geradas por IA para personagens ou skins.
12. A interface e todo conteúdo exibido pelo site devem permanecer em inglês.
13. Sem filtro de Team, a busca por skins encontra a unidade principal. Com filtro de Team, limite os resultados às skins daquele Team.
14. Preserve os modos claro e escuro, a preferência salva pelo navegador e os balões explicativos das vantagens.
15. O emblema do Team deve acompanhar a skin selecionada. Skins sem Team devem informar a ausência de afiliação, sem atribuir bônus.
16. Bônus dos Teams devem distinguir requisitos do deck e condições no campo de batalha; confira as páginas individuais dos Teams antes de alterar as descrições.
17. No perfil, reserve espaço entre skins e sprite; agrupe nome, Team/classe e habilidades em três linhas, sem mover os controles de skins ou de Build / set.
18. Só a identidade `ADMIN_VERCEL_USER_ID`, autenticada pelo provedor Vercel, pode criar, editar ou excluir builds personalizadas. Verifique a sessão e a origem em toda operação de escrita no servidor.
19. Nunca versione segredos ou `.env.local`. Não exponha arquivos de servidor, pesquisa ou credenciais na pasta `dist/`.
20. Preserve a ordem dos atributos secundários. Valide personagem, conjunto e atributos no servidor e use controle de versão para evitar sobrescrever alterações de outra aba.

## Higiene do repositório

- Use `.tmp/` somente para capturas, páginas baixadas, scripts descartáveis e outros artefatos transitórios de pesquisa ou QA. O diretório é ignorado pelo Git e pode ser removido depois da verificação.
- Não recrie `assets/personagens/`; esse caminho é legado. Sprites de unidades e skins pertencem exclusivamente a `assets/units/<personagem>/`.
- Não versione `node_modules/`, arquivos de sistema operacional, logs, backups de editor ou saídas locais de teste.
- Antes de limpar arquivos, confira `git status`, preserve alterações do usuário e remova apenas conteúdo ignorado, vazio ou comprovadamente sem referências.
- Não trate arquivos canônicos ou recursos referenciados pelos JSONs como temporários, mesmo quando puderem ser recriados pelos scripts de sincronização.

## Publicação

O repositório único é `storinoz/koalaboy-dead-ahead`: nele ficam código e histórico. `origin` deve apontar somente para esse repositório, sem destinos extras de envio. A Vercel publica a branch `main`, executando `npm run build`, com saída em `dist/` e funções em `api/`. O endereço de produção configurado é `https://koalaboy-dead-ahead.vercel.app/`.

A consolidação está concluída e o repositório duplicado foi excluído. Não recrie repositórios de espelhamento ou publicação separados. Envie alterações com `git push origin main`. Antes de desativar o endereço legado do GitHub Pages, verifique a publicação da Vercel. O login exige um Vercel App com callback `/api/auth/callback/vercel`; consulte o README para configurar os segredos e a identidade administradora.
