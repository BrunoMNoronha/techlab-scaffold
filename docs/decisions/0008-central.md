# M10 · Coordenação local por funcionalidade

Em 13/12/2026, o pedido de centralizar a execução no navegador motivou a reutilização de review, execute e record do M4 ao M6. A interface opera sobre o mesmo histórico da CLI. O servidor recalcula a versão da tarefa antes de cada ação. Edições passam pela reserva do M5 e verificam o texto original antes da gravação.

O contexto pode ser copiado para ferramentas externas. A central não invoca modelos, não fornece terminal e não serve o código de app/ na origem da API. Os testes guiados registram a avaliação do responsável. A aplicação deve ser executada separadamente.

O editor cria um commit local por arquivo para manter a revisão explícita e evitar incluir alterações alheias. A identidade Git e as configurações locais, inclusive hooks, são as do ambiente. A gravação do arquivo e o commit são operações distintas. Em falha de Git, a edição é preservada para recuperação. A validação de nomes de executor coordena trabalho, sem autenticar usuários. A operação se destina a uma cópia confiável em loopback.
