# M8 · Cenário de referência Kanban

Executar M1–M7 em diretório temporário com duas funcionalidades, sem tocar em app/ ou nos aceites reais. Usar os pontos de entrada da CLI, dois repositórios Git locais e um navegador real. Identificar as decisões automatizadas como simulações da auditoria.

- F-001 · Criar cartão na coluna A fazer. Remover espaços externos. Recusar título composto de espaços com mensagem visível. Limpar o erro ao corrigir.
- F-002 · Depende de F-001. Mover por botão com ponteiro e teclado para Em andamento, sem duplicar o cartão. Manter o foco utilizável.
- Validar ativação repetida, exportação estável, design, bloqueio de revisão pendente, dependência, exclusividade, entrega por commit, retomada do teste, painel em 0%, 50% e 100% e recusa de pacote incompleto.
- Conferir SHA-256 e conteúdo do pacote. Repetir as interações no pacote extraído em outra pasta, com a rede bloqueada e sem o scaffold. Registrar evidência e limitações. Não publicar.

O piloto é uma página estática de teste. Sem autenticação, persistência entre recargas ou sincronização.
