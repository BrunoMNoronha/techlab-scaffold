# Especificação: ativação de um novo projeto

**Marco:** M1 Fundação · **Prioridade:** alta · **Fases do documento de visão:** 1 (Inicialização) e 2 (Preparação do ambiente)

## Finalidade
Preparar uma cópia recém-criada do scaffold para iniciar um projeto novo, separando o controle de versão do scaffold do controle de versão da aplicação publicável.

## Gatilho
A pessoa copia o scaffold, renomeia o diretório e executa, na raiz da cópia:

```sh
pnpm activate
```

## Comportamento esperado
1. **Verificação do ambiente** (todas são executadas antes de qualquer alteração; se alguma falhar, nada é criado):
   - Node.js na versão mínima declarada em `package.json` (`engines.node`);
   - execução via `pnpm` (npm e outros gerenciadores são recusados);
   - `git` disponível no PATH, versão 2.28 ou superior (necessária para `--initial-branch`);
   - `.gitignore` da raiz contém a regra `/app/`, para que o scaffold nunca versione a aplicação.
2. **Repositório do scaffold:** se a raiz não tiver `.git`, executa `git init` na raiz. Se já tiver (cópia por `git clone`), mantém o histórico e renomeia o remote `origin` para `scaffold` somente quando `origin` aponta para o repositório do scaffold (campo `repository` do `package.json`, comparando HTTPS, SSH e os atalhos `github:user/repo`, `gitlab:user/repo`, `bitbucket:user/repo` e `user/repo` como equivalentes) e ainda não existe remote `scaffold`. Em qualquer outro caso, remotes não são alterados. Sem `repository` declarado há aviso, com ou sem `origin`. Remotes só são alterados depois que `app/` foi criado com sucesso. Depois, o projeto define o próprio `origin` com `git remote add origin <url>`; `git fetch scaffold` continua disponível para consultar melhorias do scaffold.
3. **Aplicação:** cria `app/` com repositório Git próprio (`git init`, branch inicial `main`), um `README.md` e um `.gitignore` mínimo (`node_modules/`, `dist/`, `.env`, `.env.*` exceto `.env.example`, `*.log`, `.DS_Store`).
4. **Resumo:** imprime o que foi verificado, criado ou mantido.

## Regras
- **Idempotente:** executar novamente num projeto já ativado (`app/.git` existente) não altera nada, nem a raiz nem os remotes, e termina com sucesso.
- **Atômica:** se a criação dos repositórios falhar no meio, tudo o que aquela execução criou (`app/` e, se foi criado nela, o `.git` da raiz) é removido, e a ativação termina com erro. Uma nova execução, depois de corrigido o problema, funciona normalmente.
- **Não destrutiva:** se `app/` existir sem `.git`, a ativação para com erro e não toca em `app/`.
- A ativação não faz commits, não adiciona remotes e não cria repositórios no GitHub; a única alteração em remotes é a renomeação de `origin` para `scaffold` descrita acima.
- A ativação não gera código de aplicação (React/Vite etc.): isso acontece na fase de implementação, a partir das especificações.
- O código da ativação fica em `tools/activate/` e não é copiado para `app/`.
- `pnpm test` na raiz executa somente os testes do scaffold (`tools/**/*.test.ts`); testes de `app/` nunca entram nele.

## Fora do escopo
- Descoberta do problema (Planejador), Painel, publicação e varredura de segredos.

## Critérios de verificação
- Em diretório sem `.git`: cria `.git` na raiz e `app/.git`, `app/README.md`, `app/.gitignore`; código de saída 0.
- Em diretório já ativado: nada muda, inclusive remotes; código de saída 0.
- Falha no `git init` de `app/`: código de saída 1, nada do que a execução criou permanece e uma nova execução conclui a ativação.
- Git anterior a 2.28: erro, nada criado.
- Em cópia com `origin` apontando para o scaffold: `origin` passa a se chamar `scaffold`, com a mesma URL; repetir a ativação não muda mais nada.
- Com `origin` apontando para outro repositório, ou com `scaffold` já existente: nenhum remote é alterado.
- Sem `repository` no `package.json`: nenhum remote é alterado e há aviso, mesmo sem `origin`.
- Com `app/` existente sem `.git`: código de saída diferente de 0 e `app/` intacto.
- Sem a regra `/app/` no `.gitignore`, ou executado fora do pnpm, ou sem git, ou com Node abaixo do mínimo: erro, nada criado.
- `git status` na raiz não lista `app/` após a ativação.
- Um teste com falha dentro de `app/` não afeta `pnpm test` na raiz.

## Verificação de isolamento · M8

A existência de app/.git só indica ativação válida se cada diretório for a raiz de um repositório Git e app/ for uma pasta local, ignorada de fato e ausente do índice da raiz. Verificar também na reativação. Se uma regra posterior anular /app/ ou se o repositório for inválido, recusar a ativação e preservar estruturas preexistentes.
