# M11 · Execução assistida pela central

Disponibilizar Claude Code, Codex e Gemini CLI pelo PATH do servidor. Exibir disponibilidade, sem capturar chaves pela web. Na etapa de implementação, exigir reserva, aprovação vigente, titular, versão e confirmação do contexto enviado. Recusar executáveis ou argumentos fornecidos pelo navegador.

1. Preparar uma cópia temporária dos arquivos de texto editáveis de app/ com verificação de dados sensíveis. Mostrar o contexto e a lista de arquivos antes da confirmação. Recusar alterações concorrentes e não enviar a raiz do scaffold.
2. Usar interfaces não interativas com entrada padrão, eventos estruturados e sem shell. Não desabilitar salvaguardas dos provedores. Mostrar agente, tarefa, tempo, eventos resumidos, conclusão, erro e cancelamento. Permitir retomar a visualização ao navegar. Limitar duração, volume de saída e histórico.
3. Uma execução por vez por servidor. Encerrar o processo ao cancelar ou fechar o servidor. Não armazenar chaves, transcrições brutas ou prompts no histórico. Apagar a cópia temporária após coletar resultados.
4. Disponibilizar propostas de texto somente para revisão pelo titular. Reutilizar a confirmação do editor M10, conferir a revisão e o original de cada arquivo. Não aplicar exclusões, commits, entregas nem aceites automaticamente.
5. Testar com processos substitutos locais e projeto temporário, sem consumir serviços externos. Distinguir a verificação de sintaxe das CLIs da validação de uma chamada autenticada.
