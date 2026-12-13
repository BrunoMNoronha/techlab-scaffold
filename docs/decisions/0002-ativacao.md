# 0002: Processo de ativação

**Data:** 2026-12-13 · **Status:** aceita

## Decisão
- A ativação é um script TypeScript em `tools/activate/`, executado com `pnpm activate`.
- O script roda com o suporte nativo do Node.js a TypeScript (remoção de tipos), sem etapa de build nem `tsx`. Por isso `engines.node` passou de `>=22` para `>=22.18`, primeira versão 22.x com esse suporte ativo por padrão.
- `typescript` e `vitest` entram como dependências de desenvolvimento do scaffold, para `pnpm typecheck` e `pnpm test`. Não fazem parte de `app/`.
- A ativação recusa execução fora do pnpm, verificando `npm_config_user_agent`.
- `app/` recebe `git init` próprio com branch `main`, sem commit inicial e sem remote: identidade Git e destino de publicação ficam com a pessoa.

## Motivo
Menor número de dependências e nenhum artefato de build nas ferramentas do scaffold, mantendo a stack decidida em 0001.
