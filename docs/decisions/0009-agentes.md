# M11 · Adaptadores locais e revisão antes do commit

Em 13/12/2026, o pedido de integrar três agentes à central motivou a escolha das interfaces de linha de comando. A autenticação permanece no ambiente do usuário. O servidor escolhe o executável por uma lista fixa, usa argumentos definidos no código, fornece o contexto por stdin e não oferece comandos de shell na API.

| Agente | Modo adotado | Referência |
|---|---|---|
| Claude Code | Impressão não interativa, stream-json, acceptEdits e ferramentas de leitura e edição | [Referência da CLI](https://code.claude.com/docs/en/cli-reference) |
| Codex | exec, JSONL, sessão efêmera e workspace-write | [Execução não interativa](https://developers.openai.com/codex/noninteractive/) |
| Gemini CLI | prompt não interativo, stream-json e auto_edit | [Referência da CLI](https://geminicli.com/docs/cli/cli-reference/) |

O executor instancia uma pasta com Git próprio e sem o histórico do produto. A prévia é vinculada ao provedor, à revisão, ao contexto e ao conteúdo selecionado. A validação do M5 ocorre antes do envio. O retorno é aceito somente quando há evento terminal de sucesso compatível e código zero. Eventos exibidos são categorias fixas. Não se reproduzem transcrições do processo ou argumentos das ferramentas. As CLIs podem manter registros próprios.

O servidor mantém uma execução ativa para simplificar cancelamento e concorrência. A cópia é removida ao terminar. A revisão de propostas exige o titular, a revisão válida e o conteúdo original do arquivo. Um commit confirmado em um arquivo permite revisar outro da mesma tarefa. Para reavaliar o conjunto após mudanças relevantes, gere nova prévia. A autorização do usuário permanece necessária para cada commit, entrega e aceite.

Limites por execução: até 2.000 entradas iniciais, 5 MB de textos e contexto, 250 KB por texto, 16 MB de saída combinada, 60 eventos recentes e 50 propostas somando até 3 MB. A filtragem de conteúdo pelo M7 é heurística. Não substitui a conferência humana ou uma máquina isolada para código não confiável.
