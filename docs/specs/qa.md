# M6 · Testes guiados e painel

A partir da entrega M5, pnpm qa F-001 executor percorre os critérios numerados e solicita resultado (passou, falhou, não testado), observação e evidência ou motivo. Gravar cada resposta antes de avançar. Enter mantém o último registro. Interrupção preserva o histórico. Falha exige correção e nova entrega. Um passo não testado pode ser retomado. Após todos passarem, solicitar aceite humano explícito. Não aprovar por ausência de critérios.

Vincular cada evento à entrega, revisão, commit entregue, HEAD testado, critério, executor e data. Revalidar a entrega e a árvore limpa ao salvar. Aceitar testes em descendentes da entrega, sem misturar resultados de HEADs diferentes. Aceites concluídos continuam válidos em descendentes até nova entrega ou mudança de revisão. Preservar eventos antigos. A reserva ativa suspende o teste da entrega anterior.

pnpm status imprime um resumo e gera .techlab-local/painel.html para consulta offline. Recalcular da fonte local a cada execução. Mostrar progresso de funcionalidades aceitas sobre o escopo, fase, titular, próxima ação, pendências de design, dependências e resultados. Escopo vazio deve indicar escopo pendente. Não publicar dados nem alterar app/.

## Integração com M5

Uma entrega em teste permite prosseguir com dependentes. Falha registrada bloqueia a reserva e a entrega de dependentes até correção. Após substituição do commit de uma dependência, reavaliar e reentregar funcionalidades que ainda referenciem o commit antigo.
