# 0012 · Critérios de publicação

13/12/2026. A matriz testa um único pacote, com verificação do hash antes da instalação. A homologação Linux usa dependências congeladas e inclui navegador. Os três lockfiles passam por pnpm audit. Alertas altos e críticos interrompem o fluxo.

A verificação de conteúdo é executada sobre os blobs do manifesto antes do ZIP. Foram revisados quatro exemplos de teste com dados fictícios e a expressão JSON.stringify usada no controle de versão do QA. As exceções usam hash do conteúdo completo e caminho. Qualquer edição invalida a exceção. Revise o novo conteúdo antes de alterar um hash.

A prova de agentes reais fica separada do CI sem credenciais. O comando explícito audit:live chama provedores com um projeto sintético. O teste só aceita uma proposta de resultado.md com OK-M14 e verifica que o arquivo não apareceu no app original. A CLI herda as credenciais locais permitidas pelo adaptador. Use uma conta de teste isolada. O diretório temporário não constitui uma sandbox do sistema operacional.

Um erro ou evidência ausente mantém a candidata em homologação. Publicar somente a revisão aprovada, sem enviar segredos para o repositório.
