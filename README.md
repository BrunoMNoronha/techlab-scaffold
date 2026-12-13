# TechLab+ Scaffold

Scaffold reutilizável para desenvolvimento de software com agentes de IA, orientado a especificações (SDD).

## Estrutura
| Caminho | Papel |
|---|---|
| `AGENTS.md` | Regras universais para agentes |
| `CLAUDE.md` | Adaptações para o Claude |
| `PROJECT.md` | Definição do projeto |
| `TASKS.md` | Backlog e estado |
| `docs/` | Especificações e decisões |
| `design/` | Especificação visual |
| `tools/` | Ferramentas internas do scaffold |
| `app/` | Aplicação entregável, criada na ativação com repositório Git próprio; ignorada pelo scaffold |

## Ativação
Depois de copiar o scaffold e renomear o diretório para o nome do projeto:

```sh
pnpm install
pnpm activate
```

A ativação verifica o ambiente (Node.js, pnpm, git e `.gitignore`), cria o repositório Git do scaffold se ainda não existir e cria `app/` com repositório Git próprio. É idempotente. Detalhes em `docs/specs/ativacao.md`.

## Scripts
- `pnpm activate`: ativa um novo projeto.
- `pnpm test`: testes das ferramentas do scaffold.
- `pnpm typecheck`: verificação de tipos das ferramentas do scaffold.

Gerenciador de pacotes: `pnpm` (npm é vedado).
