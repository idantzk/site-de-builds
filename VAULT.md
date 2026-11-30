# Vault do projeto — Dantzk BUILDS

Atualizado em 30/11/2026. Registro de continuidade do projeto; não contém senhas, tokens ou dados privados de usuários.

## Projeto ativo

- Site público: https://dantzk-builds.vercel.app
- Administração: https://dantzk-builds.vercel.app/admin
- Página da extensão: https://dantzk-builds.vercel.app/extension.html
- Repositório: https://github.com/idantzk/site-de-builds
- Branch: `main`. Importação inicial: `e5787ea`.
- Pasta ativa: `outputs/dantzk-vercel`, dentro deste workspace.
- `outputs/aqw-forge` corresponde à implementação anterior no Sites. A produção ativa usa Vercel; as duas hospedagens não sincronizam seus dados automaticamente.

## Arquitetura e dados

- Frontend HTML, CSS e JavaScript em `public/`.
- API Node.js em `api/index.mjs`; adapta o worker existente por meio de `server/storage.mjs` e `server/security.mjs`.
- Banco Turso/libSQL: catálogo de builds e Ultras, contas ADM, sessões, limites de login e submissões da comunidade.
- Vercel Blob privado: imagens enviadas pelo painel e recortes compartilhados das classes.
- Build: `node scripts/build-vercel.mjs`. Gera `site/` e `generated/worker.mjs`.
- Testes de migração: `node --test tests/vercel-migration.mjs`, com banco temporário.
- O GitHub guarda o código e os assets do projeto. Não é uma cópia do banco nem dos uploads privados.

## Funcionalidades e decisões

- Tema vermelho e preto, marca Dantzk BUILDS e mascote javali.
- Ultras separados da página inicial; cards de tamanho uniforme, busca e contagem de builds.
- Funções DPS, TAUNT e SUP; Legion Revenant deve ser classificada como suporte/taunt, não DPS.
- ADM gerencia Ultras e builds e pode usar uma build em vários Ultras.
- Comunidade monta e envia builds para aprovação do ADM.
- Seleção de classe carrega arte e skills; imagens usam personagem recortado e cenário de origem quando disponível.
- Enhancements por progressão: Starter, Early, Mid e Endgame. As alternativas devem fazer sentido para a classe e o boss, sem pressupor ganho de dano universal.
- Consumíveis com ícone e nome individual, opcionais e removíveis.
- Combo visual com etapas de abertura e ciclo, repetições de skills e opções Scroll Spam e Scroll Looping.
- Avisos compartilhados sobre compra de poções e coordenação de enhancements da party.
- Login independente do ChatGPT, por e-mail e senha do site. Mensagem genérica em falhas e limitação de tentativas.
- A conta do proprietário foi ajustada e o login verificado após a migração. Não registrar sua senha neste arquivo.

## Entregas confirmadas

- 25/11: migração para Vercel, Turso e Blob. Importados 202 builds, 14 Ultras, uma conta ADM e quatro submissões; catálogo versão 126 naquele momento. Endpoint temporário de importação removido após a carga.
- 27/11: extensão AQW WIKI DANTZK 1.1.0 publicada com Badge Tracker, Revisão de badges e Coletor da Wiki. Pacote de 45 arquivos e 3.833.810 bytes, conferido por hash nos dois downloads públicos.
- Na verificação de 27/11, o catálogo retornava 204 builds e 15 Ultras. São números históricos; o ADM pode alterá-los.
- 30/11: código completo enviado ao repositório público `idantzk/site-de-builds`; remoto `origin`, branch `main`, commit `e5787ea` confirmado no GitHub.

## Extensão e badges

- Fonte da extensão: `C:/Users/danie/OneDrive/Área de Trabalho/WIKI ENTRE OUTRAS COISAS/AQW Wiki Dantzk`.
- Dashboard em `badge-dashboard/`; acesso pelo botão “Abrir Badge Tracker” no popup.
- O dashboard roda dentro da extensão e usa `chrome.storage.local`; não foi convertido em painel web.
- Vínculos manuais e dados permanecem no navegador. A importação JSON do Tracker é temporária.
- Download versionado: `/downloads/aqw-wiki-dantzk-1.1.0.zip`. O link antigo `/downloads/aqw-wiki-dantzk.zip` entrega o mesmo pacote.
- SHA-256 do pacote 1.1.0: `7414e5a8b78c47a965377857aa2047e3c6ce7cc73bad769f769f4240cba1229f`.
- Sintaxe, links internos, integridade do ZIP, abertura simulada do popup e download público conferidos. Sincronização com CharPage real ainda pendente.

## Publicação e manutenção

- Projeto Vercel: `dantzk/dantzk-builds`.
- Última publicação confirmada nesta conversa: `dpl_3gsacissUKZNR9WoF3jNPP3NuD9t` (27/11).
- Até essa publicação, o envio era feito pela API Vercel com arquivos e hashes. O envio ao GitHub não confirma conexão automática GitHub → Vercel; essa integração ainda precisa ser conferida antes de assumir deploy por push.
- Variáveis necessárias, somente no ambiente do servidor: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `BLOB_READ_WRITE_TOKEN`, `OWNER_RECOVERY_TOKEN_HASH`. `.env.example` contém apenas nomes vazios.
- `.migration-private/`, `.vercel/`, `.env*` (exceto o exemplo), `node_modules/`, `generated/` e `site/` ficam fora do Git.
- A recuperação do proprietário usa código secreto local. Não copiar o código, hashes de senha, exportações de contas ou credenciais para o repositório.
- Dados da produção devem ser preservados nas futuras publicações; não repetir a importação inicial para atualizar o código.

## Pendências

1. Validar sincronização do Badge Dashboard com uma CharPage real.
2. Conferir/conectar a integração GitHub → Vercel se for desejado deploy automático.
3. Ao continuar alterações, conferir o estado atual do catálogo em produção; não tratar os totais históricos acima como atuais.
