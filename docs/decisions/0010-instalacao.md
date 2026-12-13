# 0010 · Instalação e distribuição do scaffold

Aceita em 13/12/2026.

O ponto de entrada usa Node.js antes da instalação das dependências. O diagnóstico pode informar o que falta mesmo sem pnpm instalado. O perfil web atende ao uso interativo, cli reduz o download e full inclui o Chromium para reproduzir as auditorias.

O instalador reutiliza a ativação existente para manter as regras de isolamento do app. Usa lockfiles congelados e preserva preferências locais ao repetir o comando. A interface permite revisar o ambiente e editar preferências. Instalar pacotes continua sendo uma ação explícita no terminal.

O pacote de distribuição usa uma revisão Git limpa, uma lista explícita de arquivos e o hash do modelo de PROJECT.md. Isso evita incluir automaticamente arquivos locais e projetos gerados. Ao adicionar um arquivo necessário ao scaffold, atualize o manifesto e valide a instalação a partir do ZIP. O SHA-256 permite conferir a integridade e não autentica a origem.
