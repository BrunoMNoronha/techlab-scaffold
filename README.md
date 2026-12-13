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

## Planejamento local

Execute `pnpm plan` na raiz e responda às 12 seções de PROJECT.md. Enter mantém o valor. Para respostas com várias linhas, edite o Markdown diretamente antes de reabrir o planejador. Registre prazos opcionais como “sem prazo”.

Crie um arquivo por funcionalidade. Exemplo para `docs/specs/F-001.md`:

```json
{
  "id": "F-001",
  "titulo": "Criar cartão",
  "prioridade": "alta",
  "dependencias": [],
  "regras": ["Remover espaços nas extremidades"],
  "criterios": ["Recusar título vazio", "Exibir o cartão uma única vez"]
}
```

Use `pnpm plan --export` para conferir pendências. Quando o plano estiver completo, use `pnpm --silent plan --export > plano.md` com um destino novo. A ordem considera dependências e prioridades. O resultado aguarda revisão humana.

## Design por funcionalidade

Com o plano completo, execute `pnpm design F-001`. O comando gera textos para telas, logotipo e consolidação. Para usar referências, coloque os arquivos em `design/extra/` e registre a seleção em `design/F-001.md`.

```md
- [x] quadro.svg
- [ ] alternativa.png
```

Apenas os nomes selecionados entram no texto. Anexe os recursos manualmente ao usar uma ferramenta externa. Revise o resultado antes de implementar.

## Revisão humana

Escreva a conclusão visual em design/F-001.md, além da lista de referências. Se não houver interface, explique o motivo. Execute `pnpm review F-001` e confira o plano, a conclusão e as referências. Apenas após a decisão humana, o responsável pode executar `pnpm review F-001 --approve HASH "Nome"` com o hash exibido e seu nome.

O registro Markdown em docs/decisions/ identifica a revisão. A autoria é declarada localmente, sem autenticação. Alterar o plano de qualquer funcionalidade ou o design selecionado muda o hash. Rode novamente a revisão para verificar o estado. Não há execução automática.

## Reserva e entrega para testes

Depois da ativação e do aceite humano da revisão, execute na raiz:

```sh
pnpm implement F-001 dev-1
```

O comando reserva a tarefa e imprime o contexto para copiar ao agente. Repetir com o mesmo executor recupera o contexto. Trabalhe apenas em app/ e revise o diff antes de criar o commit da funcionalidade. Com a árvore limpa, consulte o SHA completo com `git -C app rev-parse HEAD` e substitua SHA no comando abaixo.

```sh
pnpm implement F-001 dev-1 --deliver SHA
```

A entrega libera a reserva e registra o commit para testes. A verificação do histórico Git não comprova que o código satisfaz os critérios. Para desistir ou refazer uma reserva desatualizada, use `pnpm implement F-001 dev-1 --release`. Isso preserva o código.

As reservas coordenam processos na mesma cópia. O nome do executor é declarado localmente. Use identificadores distintos e evite alterações simultâneas na mesma árvore de trabalho. Consulte [a especificação](docs/specs/execucao.md).

## M6 · Testes guiados e painel

Após a entrega do M5, confira o commit e execute na raiz do scaffold:

```sh
pnpm qa F-001 qa-1
pnpm status
```

O roteiro usa os critérios de `docs/specs/F-001.md`. Teste o comportamento na aplicação e informe o resultado de cada passo. Registre o que observou e uma referência à evidência, sem dados sensíveis.

| Entrada | Efeito |
|---|---|
| 1 | Passou. Registra a evidência para o commit testado. |
| 2 | Falhou. Encerra o roteiro e exige correção com nova entrega pelo M5. |
| 3 | Não testado. Registra o motivo e mantém o aceite pendente. |
| Enter | Mantém a resposta anterior, se houver. |

Execute o mesmo comando para retomar. Quando todos os passos passarem, digite `ACEITAR` para registrar a decisão humana. O aceite funcional é separado da aprovação da especificação no M4.

### Consultar o painel

Abra `.techlab-local/painel.html` no navegador. Expanda cada funcionalidade para ver resultados, responsáveis pelos testes e evidências. Rode `pnpm status` novamente e recarregue a página após alterações. A porcentagem considera todas as funcionalidades especificadas. Com uma aceita em duas, o painel mostra 50%.

Os eventos ficam em `.techlab-local/qa.json` nesta cópia. A página contém as observações inseridas. Não publique essa pasta. Uma alteração do HEAD durante um roteiro incompleto exige repetir os testes no novo commit. Consulte [as regras do M6](docs/specs/qa.md).
