# Migração Dantzk BUILDS → Vercel

Registro atualizado do projeto e pendências: [VAULT.md](VAULT.md).

Projeto Vercel: dantzk/dantzk-builds (`prj_dHEyEonwWInnRYdnItywIUwWnUu4`).

Esta cópia é independente do Sites. O site antigo permanece disponível durante a migração.

## Produção publicada

Endereço: https://dantzk-builds.vercel.app

Migração concluída em 25/11/2026: 202 builds, 14 Ultras, uma conta ADM e quatro envios da comunidade; catálogo versão 126. Treze imagens enviadas foram conferidas byte a byte. Trinta e seis recortes compartilhados foram transferidos para Blob. Login, leitura do catálogo, seleção de função, detalhes/combos e página da extensão conferidos. A senha existente foi preservada; sessões antigas exigem novo login.

O endpoint temporário de importação foi removido do código publicado após a carga. O código secreto de recuperação permanece somente na pasta privada local. Futuras alterações devem usar esta pasta de projeto e a hospedagem Vercel; os dados do site antigo não são sincronizados automaticamente.

## Recursos

## Extensão 1.1.0 — 27/11/2026

Página pública `/extension.html` atualizada com Badge Tracker, Revisão de badges e Coletor da Wiki. O painel continua dentro da extensão e usa seu armazenamento local; nenhum dashboard dependente de `chrome.storage` foi publicado como página web.

Pacote limpo: `/downloads/aqw-wiki-dantzk-1.1.0.zip` (3.833.810 bytes, 45 arquivos). SHA-256: `7414e5a8b78c47a965377857aa2047e3c6ce7cc73bad769f769f4240cba1229f`. O endereço antigo do ZIP entrega o mesmo pacote para compatibilidade. Sintaxe JS, links internos, CRC do ZIP e hash dos dois downloads públicos conferidos. Sincronização com CharPage real continua pendente, conforme o estado recebido da extensão.

Publicação Vercel: `dpl_3gsacissUKZNR9WoF3jNPP3NuD9t`. Fonte da extensão: pasta `AQW Wiki Dantzk` na área de trabalho. A embalagem exclui backups, scripts de manutenção e arquivos privados.

- Frontend HTML/CSS/JS original servido como arquivos estáticos pela Vercel.
- API Node.js com as mesmas validações e permissões do painel e da comunidade.
- Turso/libSQL para catálogo, contas ADM, fila da comunidade, sessões e limites de login.
- Vercel Blob privado para imagens enviadas e recortes compartilhados de classes.
- Login por e-mail e senha preservado, sem depender do login do ChatGPT.

## Estado da exportação

A pasta local `.migration-private` contém o catálogo atual, contas com hashes de senha, envios da comunidade e imagens dos bosses. Ela NÃO deve ser enviada à Vercel como código nem a repositórios. Sessões antigas não são migradas: os ADMs entram novamente com suas senhas.

## Ordem de configuração

1. Conectar Turso ao projeto na Vercel pelo Marketplace.
2. Verificar `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `BLOB_READ_WRITE_TOKEN` nas variáveis do projeto.
3. Configurar `OWNER_RECOVERY_TOKEN_HASH` com o hash gerado por `node scripts/recovery-token.mjs`.
4. Executar a importação uma única vez usando `node --env-file=.env.local scripts/import-migration.mjs`. Ela recusa sobrescrever um catálogo já existente.
5. Executar `node scripts/build-vercel.mjs` e `node --test tests/vercel-migration.mjs`.
6. Publicar e conferir catálogo, imagens, download da extensão, login e salvamento do ADM, fila e aprovação da comunidade.
7. Só divulgar o novo endereço após a verificação. Não apagar a hospedagem antiga durante a migração.

## Recuperar a senha do proprietário

A recuperação agora usa um código secreto do proprietário, pois a nova hospedagem não recebe a identidade autenticada do ChatGPT. O código fica no arquivo local `.migration-private/owner-recovery-token.txt`. Guarde-o num gerenciador de senhas. O hash correspondente é configurado apenas no servidor. Para redefinir, abra `/recover.html`, informe o código e a nova senha. Outros ADMs devem pedir ao proprietário para redefinir suas contas pelo painel.

Para trocar o código, gere outro com o script e atualize o hash no projeto. Nunca coloque o código em arquivos públicos, em links, no Git ou no frontend.

## Comandos

Instale as dependências com pnpm. O arquivo pnpm-lock.yaml fixa as versões.

- `pnpm build`: gerar os arquivos estáticos e a API.
- `pnpm test`: testes de migração em banco temporário, sem alterar a produção.
- `pnpm migrate`: importar exportação local para o destino configurado.

O build exclui `admin.html` e `recover.html` da pasta estática; essas páginas passam pela API. Cabeçalhos de identidade da hospedagem anterior são removidos, impedindo falsificação na Vercel. Alterações continuam exigindo sessão ADM e verificação de origem.
