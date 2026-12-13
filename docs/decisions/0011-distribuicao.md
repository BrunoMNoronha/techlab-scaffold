# 0011 · Distribuição e atualização

13/12/2026 · O incremento de 0.1.0 para 0.2.0 identifica a primeira candidata pública durante o desenvolvimento inicial. A tag estável será criada separadamente após a homologação. A fonte de versão é package.json. Mudanças incompatíveis exigem migração explícita e revisão do fluxo.

O ZIP universal contém fontes e lockfiles. O pnpm resolve os binários nativos no sistema de destino. A matriz consome o mesmo pacote nos três sistemas para detectar diferenças de extração, shell e dependências.

O atualizador usa o Git existente e consulta tags do repositório oficial. A confiança depende da origem Git e das permissões de publicação. Tags de versão devem ser imutáveis. O checksum do ZIP verifica integridade, sem autenticar autoria. Não há serviço periódico ou execução em segundo plano.

Somente arquivos gerenciados recebem atualização. Documentação e definições locais permanecem sob controle do projeto. Antes de aplicar, o instalador compara os arquivos alterados entre as revisões com o conteúdo local. Guarda a cópia anterior em pasta ignorada. Reverte fontes após erro de instalação. Dependências, builds e interrupções abruptas exigem conferência separada.
