# Reserva local por revisão · 13/12/2026

O M5 reutiliza o hash do M4. A reserva guarda o titular, o commit inicial e as dependências entregues. A entrega exige um novo HEAD com diferenças e árvore limpa. O resultado segue para testes guiados, sem aprovação automática.

A criação exclusiva de .techlab-local/lock serializa operações curtas. O estado fica em .techlab-local/state.json, fora do Git, para evitar conflitos no histórico do scaffold. Uma interrupção abrupta pode deixar o lock ocupado. Antes de qualquer recuperação manual, confirme que nenhum processo opera na pasta e preserve o estado. Clones distintos não compartilham reservas ou entregas. A identificação local não autentica pessoas nem limita permissões no sistema de arquivos.
