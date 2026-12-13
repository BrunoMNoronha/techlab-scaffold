# M11 · Auditoria de agentes externos

**13 de dezembro de 2026** · Linux x64, Node.js 24.24.0, Chromium 158.0.8127.0. Implementação verificada por processos locais controlados. Não houve inferência autenticada, consumo de créditos ou envio do projeto real aos provedores durante a auditoria.

## Verificações

| Verificação | Evidência |
|---|---|
| Interfaces reais | Opções conferidas na documentação e na ajuda do Claude Code 2.1.346, Codex CLI 0.172.0-alpha.2 e Gemini CLI 0.73.0. Claude e Gemini foram inspecionados em instalação temporária. |
| Processos de teste | Os três adaptadores iniciaram executáveis substitutos, passaram o contexto pela entrada padrão e interpretaram eventos próprios do provedor. |
| Revisão | Confirmação obrigatória, titular, alteração após prévia, credencial fictícia, preservação da árvore real e arquivo alterado após execução. |
| Falhas | Segunda execução recusada. Cancelamento, encerramento do servidor, prazo, saída sem conclusão válida e código de erro cobertos. |
| Navegador | Cancelamento após sair e voltar à central, acompanhamento da proposta, revisão de index.html e commit humano simulado. O painel do Kanban avançou de 0% a 50% e 100%. |
| Regressão | 73 testes em 11 arquivos, typecheck, build Vite, auditoria web e auditoria CLI do pacote isolado passaram. |

A presença da CLI no PATH não prova que há login ativo. A compatibilidade com contas reais, políticas organizacionais, limites de uso, proxies e versões futuras ainda requer uma execução autorizada para cada ambiente. Não foram validados Windows ou macOS. A central informa etapas e resultados, sem mostrar respostas brutas dos agentes.
