# Dead Ahead Zombie Warfare Guide by KoalaBoy

Guia web de itens e builds para os 52 personagens jogáveis de **Dead Ahead: Zombie Warfare**, com filtro público por Team e builds personalizadas publicadas exclusivamente pelo administrador.

## Acessar o site

Endereço de produção na Vercel:

[koalaboy-dead-ahead.vercel.app](https://koalaboy-dead-ahead.vercel.app/)

O endereço legado do GitHub Pages redireciona para a Vercel, preservando os parâmetros de personagem, conjunto e skin.

## Repositório

[storinoz/koalaboy-dead-ahead](https://github.com/storinoz/koalaboy-dead-ahead) mantém o código e o histórico em um único repositório.

A Vercel publica a branch `main`. O comando `npm run build` copia somente os arquivos públicos para `dist/`; `api/` contém as funções de autenticação e gravação, executadas no servidor em Node.js 22.

A consolidação foi concluída: o repositório duplicado foi excluído. Todo o trabalho deve continuar neste repositório único, sem espelhamento ou destinos adicionais de envio.

## Conteúdo

- 52 personagens em ordem alfabética.
- 162 sprites exatos entre aparências principais e skins.
- Três árvores originais por personagem, preservadas no catálogo, mais builds personalizadas adicionais.
- Atributos principais e secundários para Cup, Knife, Watch e Book.
- Sprites próprios de cada item, atualizados junto com a árvore selecionada.
- Observação específica para a árvore selecionada.
- Seletor visual de skins que altera o nome e o sprite no painel principal.
- Emblema do Team de cada skin, com balão dos bônus de 2, 3 e 5 unidades, acessível por mouse, teclado e toque.
- Busca por nome do personagem ou de qualquer skin; sem filtro de Team, o resultado é a unidade principal.
- Filtro público e compacto por um dos 18 Teams, com emblema e nome. O padrão é `All teams`. Ao escolher um Team, a lista mostra o nome e o sprite das skins afiliadas; por exemplo, `Rednecks` mostra `Rural Chopper`. Busca, seletor de celular e navegação respeitam o filtro.
- Login administrativo com a conta Vercel do proprietário. O servidor valida a identidade exclusiva configurada, a sessão e a origem antes de qualquer alteração.
- Editor de builds com nome, um dos 16 conjuntos, atributo primário por item, 1–6 prioridades secundárias ordenadas, instruções de uso e critério de recomendação.
- Criação, edição e exclusão de builds personalizadas sem alterar as 156 recomendações originais. Todos os visitantes podem consultar as builds publicadas e abrir seus links individuais.
- Interface integralmente em inglês, com classe, vantagens, balões explicativos e resumo de cada unidade.
- Custo-base de envio de cada unidade, com o garrafão azul de Courage ou o ícone de Rage, conforme usado no jogo. Valores anteriores a reduções por itens e Teams; skins mantêm o custo da unidade.
- Perfil compacto à esquerda e informações da unidade/build à direita; itens em grade 2×2 (Cup, Watch / Knife, Book) e critérios em largura total. Layout empilhado no celular.
- Alternância entre os modos claro e escuro, com a preferência mantida nas próximas visitas.
- Busca rápida, navegação entre personagens e links compartilháveis.
- Planilha Excel original disponível pelo botão `Export .XLSX`.

## Estrutura

- `index.html`: estrutura da página.
- `styles.css`: aparência e layout responsivo.
- `app.js`: busca, seleção de builds e navegação.
- `admin.js`: login, formulário administrativo e gerenciamento de builds personalizadas.
- `shared/catalog.js`: atributos permitidos, conversão de builds e filtro de personagens/skins por Team.
- `api/auth.js` e `api/session.js`: autenticação via Better Auth e Vercel, com sessão criptografada de até oito horas.
- `api/builds.js`: leitura pública e gravação administrativa, com validação e controle de concorrência.
- `lib/`: autorização, validação dos dados e persistência privada no Vercel Blob.
- `scripts/build.mjs`: geração da saída pública por lista explícita de arquivos; não inclui segredos, funções ou arquivos temporários.
- `vercel.json`: rotas, cabeçalhos e configuração de publicação.
- `data/personagens.json`: dados extraídos da planilha.
- `data/item-assets.json`: nomes, imagens e fontes dos itens dos 16 conjuntos.
- `data/unit-assets.json`: catálogo das aparências principais e skins dos 52 personagens.
- `data/unit-profiles.json`: classes, vantagens e resumos em inglês das unidades.
- `data/unit-costs.json`: custos-base de envio, recurso usado, fontes e data da verificação dos 52 personagens.
- `data/team-assets.json`: Teams, emblemas, bônus e afiliação de cada skin.
- `data/team-bonuses.json`: explicações revisadas dos bônus dos Teams.
- `assets/units`: sprites exatos dos personagens, organizados por unidade.
- `assets/classes` e `assets/perks`: escudos de classe e ícones de vantagens.
- `assets/resources`: ícones exatos de Courage e Rage.
- `assets/teams`: 18 emblemas correspondentes aos Teams do jogo.
- `assets/items`: 64 sprites de itens organizados por conjunto e tipo.
- `assets/branding`: ícone e arte de cabeçalho do jogo.
- `scripts/sync-item-assets.mjs`: sincroniza os sprites a partir da wiki do jogo.
- `scripts/sync-unit-assets.mjs`: sincroniza personagens e skins a partir da wiki do jogo.
- `scripts/sync-unit-profiles.mjs`: sincroniza classes, vantagens e resumos das unidades.
- `scripts/sync-unit-costs.mjs`: verifica os custos nas páginas individuais das unidades e atualiza os ícones de recursos. Use `--refresh` para ignorar o cache local de 24 horas.
- `scripts/sync-team-assets.mjs`: sincroniza emblemas e afiliações das skins e verifica as páginas dos Teams.
- `scripts/translate-builds-to-english.mjs`: padroniza os dados das builds em inglês.
- `tests/unit-costs.test.mjs`: testes do parser, cobertura dos 52 custos e integridade dos ícones; execute `node --test tests/unit-costs.test.mjs`.
- `tests/custom-builds.test.mjs`: filtro das 18 categorias, ordem de atributos, validação, autorização, origem e concorrência das gravações; execute `npm test` para todos os testes.
- `downloads`: versão completa da planilha Excel.

## Administração e armazenamento

Sem login, os visitantes podem buscar unidades, filtrar Teams e consultar todas as builds. Depois de entrar pelo botão `Koala Boy Login`, somente a conta Vercel autorizada vê `Create build`, `Edit build` e `Delete`. Os mesmos controles são verificados no servidor; não existe cadastro público de administradores.

Selecione o personagem e use `Create build`. Os atributos da configuração atual servem como ponto de partida. Dê um nome, escolha o conjunto, ajuste as prioridades com as setas, preencha os dois textos e publique. Para editar ou excluir, selecione uma build marcada como `Custom` no campo `Build / set`.

Builds personalizadas são documentos JSON no store privado `dead-ahead-custom-builds` do Vercel Blob, na região de São Paulo. Produção usa `production/custom-builds.json`; previews usam `preview/custom-builds.json`, isolados de produção. ETags impedem que uma aba sobrescreva alterações de outra silenciosamente. Em caso de conflito, o rascunho permanece aberto e a lista mais recente é carregada para revisão.

A planilha de download continua sendo a original. As builds criadas pelo painel não são inseridas automaticamente no arquivo XLSX.

## Configuração do login Vercel

Crie um App em **Vercel → Team Settings → Apps** e configure:

- Nome: `Dead Ahead by KoalaBoy`.
- Callback de produção: `https://koalaboy-dead-ahead.vercel.app/api/auth/callback/vercel`.
- Callback local, quando necessário: `http://localhost:3000/api/auth/callback/vercel`.
- Escopos: `openid`, `profile`, `email`; não são necessárias permissões para administrar projetos, deployments ou outros recursos Vercel.
- Autenticação do cliente: `client_secret_post`.

Configure as variáveis abaixo no projeto Vercel. Valores secretos nunca devem ser enviados ao GitHub:

| Variável | Finalidade |
| --- | --- |
| `APP_ORIGIN` | Origem canônica do site, sem barra final |
| `BETTER_AUTH_SECRET` | Segredo aleatório com pelo menos 32 caracteres |
| `VERCEL_CLIENT_ID` | Client ID do App de login |
| `VERCEL_CLIENT_SECRET` | Segredo do App, mantido exclusivamente no servidor |
| `ADMIN_VERCEL_USER_ID` | Identificador imutável da única conta administradora, não um e-mail |
| `BLOB_READ_WRITE_TOKEN` | Credencial injetada ao conectar o store privado ao projeto |

Os campos estão em `.env.example`. Enquanto o App de login não estiver configurado, o botão administrativo permanece desabilitado e nenhuma escrita é aceita; catálogo e filtro público continuam disponíveis. Depois de configurar as variáveis, publique novamente para ativar o login. Previews não devem reutilizar callbacks de produção para edição; configure App/origem separados se precisar testar login em previews.

Referências: [Sign in with Vercel](https://vercel.com/docs/sign-in-with-vercel/manage-from-dashboard), [Better Auth — Vercel](https://better-auth.com/docs/authentication/vercel), [Vercel Blob](https://vercel.com/docs/vercel-blob).

## Atualização local

Abra um terminal nesta pasta e execute:

```powershell
git pull
npm ci
npm test
npm run build
```

Depois das alterações:

```powershell
git add .
git commit -m "Descreva a alteração"
git push origin main
```

Para testar as funções localmente, vincule o projeto com a Vercel CLI, configure as variáveis de desenvolvimento e execute `npx vercel dev`. Use um store/caminho separado de produção para testes de gravação.

O remoto `origin` aponta somente para `https://github.com/storinoz/koalaboy-dead-ahead.git`, tanto para buscar quanto para enviar alterações.

Após `git push origin main`, a integração Git da Vercel atualiza o site. Para conferir o endereço remoto, execute `git remote -v`. `.env.local`, `.vercel/`, `.tmp/`, `node_modules/` e `dist/` são locais e ignorados pelo Git.

## Nota

Projeto de fãs, sem vínculo oficial com os criadores do jogo. Personagens, skins e itens utilizam sprites correspondentes do jogo, com as fontes registradas nos catálogos de dados.
