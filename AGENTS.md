# AGENTS.md

Instruções universais para qualquer agente de IA que trabalhe neste projeto.
Instruções específicas de um harness ficam em arquivos próprios (ex.: `CLAUDE.md`) e não podem contradizer este arquivo.

## Fonte de verdade
- `PROJECT.md`: definição do projeto (problema, objetivos, escopo, regras).
- `docs/specs/`: especificações de funcionalidades.
- `docs/decisions/`: decisões registradas.
- `TASKS.md`: backlog e estado das tarefas.
- Markdown e arquivos do repositório são a única fonte de verdade. Não há banco de dados.

## Ativação
Ao começar a trabalhar numa cópia do scaffold, verifique se `app/.git` existe. Se não existir, execute `pnpm install` e `pnpm activate` na raiz antes de qualquer outra tarefa, e não crie `app/` manualmente. Se a ativação falhar, relate o erro e pare. Especificação: `docs/specs/ativacao.md`.

## Descoberta
Num projeto já ativado (`app/.git` existe), se o "Estado da descoberta" em `PROJECT.md` não for `concluída`, conduza a descoberta conforme `docs/specs/planejador-descoberta.md` antes de especificar ou implementar qualquer funcionalidade.

## Regras
1. Especificar antes de implementar: não implemente comportamento que não esteja especificado em `PROJECT.md` ou `docs/specs/`.
2. Em caso de lacuna ou ambiguidade na especificação, pare e pergunte; não decida o produto sozinho.
3. Implemente por funcionalidade e por prioridade, de forma incremental.
4. Código da aplicação fica somente em `app/`. Ferramentas do scaffold ficam fora de `app/`.
5. `app/` não pode depender de nada fora de `app/`, nem de informações privadas do desenvolvimento.
6. Node.js: use exclusivamente `pnpm` (`pnpm install`, `pnpm <script>`, `pnpm exec`, `pnpm dlx`). `npm` e `npx` são vedados.
7. Registre decisões relevantes em `docs/decisions/`.
8. Não declare uma tarefa concluída sem evidência (testes, build, verificação).
9. Nunca grave chaves, credenciais, senhas ou valores de `.env` em arquivos versionados.

## Stack
TypeScript, Node.js LTS, React + Vite, CSS nativo, Vitest, Git + GitHub, pnpm.
