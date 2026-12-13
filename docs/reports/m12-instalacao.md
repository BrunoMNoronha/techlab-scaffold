# M12 · Validação da instalação

Em 13/12/2026, no Linux x64 com Node.js 24 e Git 2.56.1, a instalação completa funcionou com pnpm 10.28.0 e 11.25.0. A versão do projeto é 10.28.0.

A segunda instalação sem opções preservou os hashes das preferências, do PROJECT.md editado, de um rascunho em app/ e das referências HEAD de ambos os repositórios. O diagnóstico apontou as dependências pendentes antes do setup e confirmou a instalação depois.

A auditoria Chromium verificou a tela Configuração, a preferência pelo Codex e a persistência do nome após recarregar. Os agentes foram simulados. Windows, macOS e autenticação real ficam fora da cobertura.

## Instalação a partir do ZIP

Uma revisão local limpa gerou 101 arquivos pelo manifesto. O checksum SHA-256 e a integridade do ZIP foram conferidos antes da extração. Na pasta nova, sem node_modules, o pnpm reutilizou pacotes do cache. O comando abaixo instalou dependências, compilou a interface, ativou os dois repositórios e gravou as preferências.

```sh
node setup.mjs --yes --profile full --name "Kanban M12" --agent codex
node setup.mjs --doctor --json
pnpm typecheck
pnpm test
pnpm run audit:web
pnpm run audit:kanban
```

O diagnóstico retornou ready=true. TypeScript passou. Os 80 testes em 13 arquivos passaram. As duas auditorias concluíram com 2 de 2 funcionalidades aceitas. A auditoria do Kanban conferiu o pacote isolado a 1280 e 360 px. Em outra extração, cancelar a confirmação do assistente interativo preservou a pasta sem repositórios, app, preferências ou dependências.

Para reproduzir, gere o ZIP com `pnpm run dist:scaffold` antes de personalizar o projeto e confira o arquivo .sha256 dentro de dist/. O identificador do pacote muda conforme o commit usado na geração. Não houve publicação de release.
