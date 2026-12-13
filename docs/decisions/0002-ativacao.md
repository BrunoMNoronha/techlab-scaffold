# 0002: Processo de ativação

**Data:** 2026-12-13 · **Status:** aceita

## Decisão
- A ativação é um script TypeScript em `tools/activate/`, executado com `pnpm activate`.
- O script roda com o suporte nativo do Node.js a TypeScript (remoção de tipos), sem etapa de build nem `tsx`. Por isso `engines.node` passou de `>=22` para `>=22.18`, primeira versão 22.x com esse suporte ativo por padrão.
- `typescript` e `vitest` entram como dependências de desenvolvimento do scaffold, para `pnpm typecheck` e `pnpm test`. Não fazem parte de `app/`.
- A ativação recusa execução fora do pnpm, verificando `npm_config_user_agent`.
- Cópia feita por `git clone`: o histórico é mantido e o remote `origin` é renomeado para `scaffold` (escolha do Bruno em 2026-12-13), para não publicar o projeto no repositório do scaffold sem perder o vínculo para atualizações. Só renomeia quando `origin` corresponde ao scaffold e `scaffold` ainda não existe; a referência do scaffold é o campo padrão `repository` do `package.json`.
- `app/` recebe `git init` próprio com branch `main`, sem commit inicial e sem remote: identidade Git e destino de publicação ficam com a pessoa. Confirmado pelo Bruno após a revisão do PR 1: nada de commits automáticos por enquanto.
- Git mínimo 2.28 (`--initial-branch`); a criação dos repositórios desfaz o que criou se falhar no meio.
- `vitest.config.ts` restringe `pnpm test` a `tools/**/*.test.ts`, para que os testes do scaffold não atravessem para `app/`.
- `AGENTS.md` instrui os agentes a executar `pnpm activate` antes de qualquer outra tarefa num projeto novo.

## Motivo
Menor número de dependências e nenhum artefato de build nas ferramentas do scaffold, mantendo a stack decidida em 0001.
