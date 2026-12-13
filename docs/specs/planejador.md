# Planejador local

## Contrato
Na raiz, pnpm plan abre o questionário de PROJECT.md. Exibir cada seção e o valor atual. Enter mantém a resposta. Salvar o rascunho após cada resposta, sem substituir alterações concorrentes detectadas. Preservar o cabeçalho e seções desconhecidas. Recusar seções obrigatórias ausentes ou repetidas. Um prazo inexistente pode ser registrado como “sem prazo”.

## Funcionalidades
Ler docs/specs/F-*.md. Cada arquivo contém um bloco JSON com id igual ao nome sem extensão, titulo, prioridade (alta, média ou baixa), regras, criterios e dependencias. Os três últimos são listas de textos. Apenas dependencias pode ser vazia. Recusar IDs duplicados, dependências ausentes e ciclos. Entre os itens disponíveis, ordenar por prioridade e então ID.

## Aceite
pnpm plan --export imprime instruções Markdown determinísticas para revisão humana, com a definição do produto, regras, dependências e critérios de cada item. Recusar exportação incompleta mostrando pendências e retornando código 1. Nunca alterar app/ ou conceder aprovação. A execução interativa deve permitir retomada após interrupção. Exportar duas vezes gera o mesmo conteúdo.
