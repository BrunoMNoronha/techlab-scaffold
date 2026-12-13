# M12 · Instalação, configuração e diagnóstico

Distribuir o scaffold com fontes e lockfiles, sem app/, credenciais, estado local, node_modules ou histórico. Separar o pacote do scaffold do pacote de produto do M7. Validar a extração, a instalação em pasta limpa e a repetição sem perda de dados.

- Entrada independente das dependências do projeto via node setup.mjs. Verificar a versão do Node antes de importar TypeScript. Usar pnpm disponível ou Corepack local, sem modificar ferramentas globais.
- Assistente no terminal para nome de exibição, perfil cli, web ou full e preferência opcional de agente. Permitir modo não interativo. Instalar dependências com lockfile congelado, compilar a web quando escolhida e reaproveitar a ativação M1. Perfil full inclui ferramentas de auditoria.
- Diagnóstico somente leitura, em português e JSON. Distinguir impedimentos, dependências a instalar e recursos opcionais. Conferir Node, pnpm, Git, repositórios e isolamento, identidade Git, tar, perfis e CLIs. Não revelar credenciais, nomes de contas ou URLs remotas.
- Salvar preferências locais ignoradas pelo Git sem sobrescrever alterações concorrentes. Na interface, permitir consultar diagnóstico, alterar nome e agente padrão e renovar a consulta. Não instalar pacotes por HTTP nem executar o agente apenas por escolhê-lo.
- Detectar conflito preexistente com app/ antes das instalações. Preservar código, respostas e preferências ao repetir o instalador. Não publicar releases, criar remotes ou mudar configuração global.
