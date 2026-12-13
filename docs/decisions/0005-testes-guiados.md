# M6 · Histórico de testes e leitura offline

Decisão de implementação de 13/12/2026, com base no fluxo de testes guiados da proposta e no registro local do M5.

Cada resposta acrescenta um evento ao histórico usando o mesmo bloqueio de escrita do M5. O roteiro verifica novamente a revisão, a entrega, o HEAD, a árvore de trabalho e a quantidade de eventos antes de gravar. O número do passo identifica critérios mesmo quando têm texto igual.

Um aceite concluído continua válido em commits descendentes para permitir progresso incremental. Isso não garante ausência de regressão. Mudanças de revisão ou nova entrega exigem nova validação. Uma dependência em correção bloqueia a reserva e a entrega de tarefas dependentes. A entrega em teste ainda satisfaz a precedência do M5.

O painel é HTML estático local com dados escapados e sem chamadas externas. Ele funciona sem servidor e precisa ser regenerado. A identidade dos executores é declarada. O histórico não é assinado nem sincronizado entre clones.
