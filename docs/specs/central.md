# M10 · Central de agentes

Adicionar à interface local uma central por funcionalidade. Usar o estado e as regras de M4 a M6, com responsável declarado, sem autenticação remota ou execução automática de provedores.

- Revisão: preencher a conclusão visual em design/F-*.md, conferir o plano, o hash e as referências. Registrar aprovação explícita com nome e revisão exata. Preservar o histórico.
- Implementação: reservar, recuperar contexto copiável, liberar e entregar o HEAD pelo titular. Mostrar tarefas, fases e reservas. Permitir criar ou editar arquivos de texto de aplicação, revisar conteúdo e confirmar commit local no repositório app/. Não apagar arquivos. Não oferecer shell, push ou execução do código. Validar caminhos, segredo, revisão, reserva e conteúdo original. Recusar alterações concorrentes. Permitir também entrega de commit criado em editor externo.
- Testes: exibir critérios e última evidência. Registrar passou, falhou ou não testado com observação por passo. Permitir retomada e exigir confirmação humana para o aceite funcional. Rejeitar estado desatualizado. Mostrar correção e bloqueios.
- Validar em Kanban temporário via navegador e nos testes do servidor. Aprovações e commits de teste pertencem exclusivamente ao ambiente temporário.
