# M5 · Reserva e contexto local

Na raiz ativada, pnpm implement F-001 executor reserva uma funcionalidade aprovada e mostra instruções para o agente. O identificador do executor é declarado, sem autenticação. A reserva vale na mesma cópia local. Impedir reservas concorrentes da mesma funcionalidade e impedir que um executor reserve duas tarefas. Repetir com o mesmo titular e revisão recupera o contexto.

Exigir repositório independente em app/, aprovação M4 atual e entrega das dependências diretas e transitivas nas revisões atuais, com commits presentes no histórico de app/. Aprovação do plano não comprova implementação. Mostrar ID, revisão, titular, dependências, regras, critérios, design e limites de escrita. Não invocar serviços externos nem escrever na aplicação.

pnpm implement F-001 executor --release libera a reserva, mesmo desatualizada. pnpm implement F-001 executor --deliver SHA registra a entrega pelo titular, somente com aprovação válida e SHA completo do HEAD limpo de app/. Rejeitar a revisão alterada sem perder a reserva. Entrega significa aguardando testes, sem aceite funcional automático. Conservar o histórico de entregas.

Persistir estado local ignorado pelo Git em .techlab-local/. Serializar operações com criação exclusiva de diretório e gravar o estado por substituição atômica. Não recuperar bloqueio abandonado automaticamente.
