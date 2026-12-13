# M9 · Interface web local

**13 de dezembro de 2026** · Cenário automatizado do Kanban em Linux x64 e Chromium 158.0.8127.0.

| Verificação | Resultado |
|---|---|
| Planejamento | 12 respostas gravadas. Retomada após as primeiras três. |
| Funcionalidades | Duas criadas, uma editada. Dependência circular recusada sem perder o formulário. |
| Instruções | Conteúdo exibido e arquivo baixado idênticos ao plano M2. Três instruções de design presentes. |
| Painel | Progresso de 0%, 50% e 100% em paridade com M6. Filtro e evidência de teste conferidos. |
| Integridade | Gravação desatualizada bloqueada. Rascunho na tela e alteração externa preservados. Seções externas e campos extras preservados nos testes do servidor. |
| Escopo local | Acesso direto a PROJECT.md e requisição de origem diferente recusados. |
| Layout | Fluxo desktop em 1360 × 950. Quatro telas sem rolagem horizontal a 360 × 800. |

A suíte Vitest passou em 57 testes de 9 arquivos. A checagem TypeScript do servidor e das ferramentas, a compilação Vite e a auditoria web passaram. O frontend JSX é verificado pelo build e pelo navegador. Os aceites usados para simular progresso pertencem ao projeto temporário. A aplicação real não foi alterada.

A automação verificou o download, a atualização manual e os dados exibidos. Não aferiu o intervalo automático com cronômetro, permissões de área de transferência de outros navegadores ou uso simultâneo por várias pessoas.
