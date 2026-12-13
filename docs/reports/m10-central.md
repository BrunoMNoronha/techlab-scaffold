# M10 · Auditoria da central de agentes

**13 de dezembro de 2026** · Linux x64, Chromium 158.0.8127.0. Resultado aprovado no cenário automatizado. O projeto Kanban, as identidades e os aceites usados na auditoria são temporários.

| Fluxo | Evidência |
|---|---|
| Revisão | Duas conclusões visuais e aprovações pela interface. Revisões antigas e ausência de confirmação recusadas nos testes. |
| Coordenação | Reserva, recuperação de contexto e liberação. O servidor rejeitou operações de outro titular e sem reserva. |
| Implementação | Criação de index.html e move.js e edição de index.html pelo navegador. Três commits locais, árvore limpa, duas entregas. |
| Limites do editor | Tentativas de sair de app/, link simbólico, marcador de credencial, alteração concorrente e mudanças alheias no índice foram bloqueadas. |
| QA | O navegador abriu o Kanban produzido, conferiu a rejeição de espaços, a remoção de espaços externos e a transferência sem duplicação. Registrou um passo não testado, retomou, registrou evidências e simulou o aceite. |
| Painel | Progresso de 0% a 50% e 100%. Conferência das evidências e largura de 360 px nas cinco telas. |

A suíte Vitest passou em 62 testes de 10 arquivos. TypeScript, build Vite, pnpm run audit:web e pnpm run audit:kanban passaram. A auditoria CLI independente também extraiu e executou o pacote fora do scaffold. O cenário web usa dados de teste e confirmações automatizadas, sem aceite de produto real. Não foram validados outros motores de navegador ou execução distribuída entre clones.
