# M9 · Planejador e painel integrados

pnpm web inicia uma interface local em português, servida em loopback. Usar React, Vite e CSS local. Não servir o repositório. O servidor fornece os mesmos dados das ferramentas de terminal, sem banco e sem enviar o projeto para serviços externos.

1. Agrupar as 12 perguntas do PROJECT.md em etapas navegáveis. Mostrar progresso, exemplos e pendências. Permitir salvar rascunho e retomar. Preservar conteúdo desconhecido e rejeitar gravações com revisão desatualizada.
2. Permitir cadastrar e editar funcionalidades, prioridades, regras, critérios e dependências. Validar pelo M2 e preservar Markdown externo ao bloco JSON. Sinalizar o impacto sobre aprovações.
3. Gerar o plano do M2 para cópia e download e as três instruções do M3 para a funcionalidade escolhida. Mostrar bloqueios se faltarem respostas.
4. Reutilizar o painel M6, com atualização manual e periódica, resumo, filtros, detalhes dos testes, responsável, revisão e próxima ação. Nunca aprovar, publicar, executar comandos arbitrários ou modificar app/ pela interface.
5. Validar em projeto temporário, incluindo retomada, conflito, Kanban com dependência, visualização móvel e consistência com CLI. Não alterar dados reais no teste.
