# M14 · Homologação de 0.2.0

Em 13/12/2026, a candidata continua sem aprovação de publicação.

## Testes reais

Foi executado o fluxo da Central com entrada sintética e os três executáveis Linux. Nenhum produziu uma proposta válida.

| Provedor | Versão | Resultado |
|---|---|---|
| Claude Code | 2.1.346 | Saída 1. Login local ausente. |
| Codex CLI | 0.172.0-alpha.2 | Saída 1. Login local ausente. |
| Gemini CLI | 0.73.0 | Saída 41. Sem conclusão confirmada. |

Para repetir em ambiente autenticado e isolado, execute `pnpm run audit:live` na raiz. O comando pode consumir cota dos três provedores. Exija três resultados OK e código de saída zero. Não anexe logs brutos de provedores.

## Segurança e matriz

No Linux, pnpm 10.28.0 informou zero alertas nos lockfiles da raiz, web e auditorias. O scanner sinalizou cinco arquivos revisados e documentados na decisão 0012. A cobertura é limitada aos padrões do scanner e aos avisos conhecidos pelo registro no momento da consulta.

Consulte o fluxo Distribuição do scaffold para a revisão exata. Exigir aprovação dos três sistemas operacionais e do ensaio com CLIs reais. Conferir os direitos de distribuição e seguir o roteiro do M13 antes da publicação. Não usar o ZIP de código-fonte do GitHub no lugar do pacote validado.
