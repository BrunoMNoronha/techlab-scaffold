# M13 · Roteiro da primeira release

Candidata 0.2.0, sem tag publicada. A revisão aprovada deve ser a mesma usada para gerar os artefatos.

1. Conferir CHANGELOG.md, licença de distribuição, manifesto, histórico de alterações e versão em package.json. Definir quem pode publicar e proteger as tags estáveis.
2. Executar o fluxo manual Distribuição do scaffold na revisão candidata quando o workflow estiver disponível na branch padrão. Exigir sucesso nos três sistemas. Registrar os resultados e conferir o SHA-256 do artefato baixado.
3. Validar a atualização em uma cópia de um projeto anterior. Conferir o isolamento de app/, o diagnóstico e o perfil selecionado. Manter cópia externa antes de migrar.
4. Após aprovação de publicação, criar v0.2.0 na revisão validada, anexar ZIP, .sha256 e .json do mesmo build e usar CHANGELOG.md nas notas. Conferir o download, o hash e a consulta de atualização.
5. Em caso de regressão, interromper a distribuição e preparar uma versão corretiva. Não mover tags publicadas.

O fluxo usa permissões de leitura e gera artefatos de teste. Não publica releases. Sem confirmação de Windows e macOS, a candidata permanece em homologação.

## Evidências de 13/12/2026

Em Linux x64 com Node 24.24.0, Git 2.56.1 e pnpm 10.28.0, o ZIP de ensaio incluiu 111 arquivos. O checksum e a integridade do ZIP passaram. Após extração em pasta nova, sh setup.sh --yes --profile full instalou o ambiente e o diagnóstico confirmou a prontidão. TypeScript e 86 testes em 14 arquivos passaram. As auditorias web com CLIs simuladas e Kanban concluíram com 2 de 2 funcionalidades aceitas. O Kanban foi verificado em 1280 e 360 px.

A migração usou um repositório Git temporário com versões 0.1.0 e 0.2.0 e uma instalação web do M12 em um caminho com espaço. A prévia listou 11 arquivos. A atualização reinstalou o perfil, recompilou a web e retornou ready=true. Os hashes de um arquivo de app/, PROJECT.md, settings.json e dos dois HEAD permaneceram iguais. Testes separados cobriram tags anotadas, conflito local, link simbólico e restauração após falha.

A origem Git remota oficial não foi exercitada. As tags do ensaio eram locais. O ZIP de ensaio antecede a inclusão destas evidências. Gere o pacote definitivo a partir da revisão aprovada.
