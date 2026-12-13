# M14 · Homologação de 0.2.0

Em 13/12/2026, a candidata continua sem aprovação de publicação.

## Testes reais

Foi executado o fluxo da Central com entrada sintética e os três executáveis Linux. Nenhum produziu uma proposta válida.

| Provedor | Versão | Resultado |
|---|---|---|
| Claude Code | 2.1.346 | Saída 1. Login local ausente. |
| Codex CLI | 0.172.0-alpha.2 | Saída 1. Login local ausente. |
| Gemini CLI | 0.73.0 | Saída 41. A CLI solicitou configuração de autenticação. |

Para repetir em ambiente autenticado e isolado, execute `pnpm run audit:live` na raiz. O comando pode consumir cota dos três provedores. Exija três resultados OK e código de saída zero. Não anexe logs brutos de provedores.

## Segurança e matriz

No Linux, pnpm 10.28.0 informou zero alertas nos lockfiles da raiz, web e auditorias. O scanner sinalizou cinco arquivos revisados e documentados na decisão 0012. A cobertura é limitada aos padrões do scanner e aos avisos conhecidos pelo registro no momento da consulta.

Consulte o fluxo Distribuição do scaffold para a revisão exata. Exigir aprovação dos três sistemas operacionais e do ensaio com CLIs reais. Conferir os direitos de distribuição e seguir o roteiro do M13 antes da publicação. Não usar o ZIP de código-fonte do GitHub no lugar do pacote validado.

## Resultado local

O ZIP de ensaio com 115 arquivos passou na verificação SHA-256 e na extração. A instalação full em Linux x64 com Node.js 24.24.0 retornou ready=true. TypeScript e 86 testes em 14 arquivos passaram. O Chromium 158 concluiu o fluxo web com agentes simulados. O Kanban aceitou 2 de 2 funcionalidades e passou nas larguras de 1280 e 360 px. O ensaio antecedeu a inclusão deste registro.

A consulta de execuções da revisão ecf8f33 não retornou resultados e a interface web de Actions retornou 404 na sessão disponível. Windows e macOS seguem sem comprovação. A release não foi publicada.
