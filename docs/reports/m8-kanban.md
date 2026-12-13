# M8 · Auditoria integrada do TechLab+ Scaffold

**13 de dezembro de 2026 · Resultado aprovado para o piloto automatizado**

O Kanban passou pelas sete etapas e voltou a funcionar após a remoção do scaffold temporário. A execução exercitou as entradas de linha de comando declaradas em package.json, com dados isolados. Nenhum aceite real foi emitido.

## Achados e correções

| Achado | Impacto | Correção verificada |
|---|---|---|
| A regra /app/ podia ser anulada por !/app/ mais abaixo | O Git da raiz poderia rastrear a aplicação | A ativação consulta git check-ignore e o índice. Um conflito interrompe a operação. |
| Uma pasta app/.git vazia era considerada ativação válida | A aplicação poderia usar o histórico da raiz | A ativação confere a raiz real de ambos os repositórios e preserva as pastas preexistentes ao recusar a operação. |

Os dois novos testes falharam antes das correções. Após o ajuste, 54 testes passaram em 8 arquivos e pnpm typecheck passou. A auditoria integrada foi executada separadamente da suíte Vitest, inclusive em uma instalação separada das dependências de navegador com lockfile congelado.

## Evidências por etapa

| Etapa | Resultado observado |
|---|---|
| M1 | Segunda ativação sem recriação, raiz de app/ independente e exclusão pelo Git confirmada. |
| M2 | Doze respostas gravadas, duas exportações idênticas e criação antes de movimentação. |
| M3 | Três instruções de design para cada funcionalidade. |
| M4 | Execução recusada antes do aceite. Aprovações locais pelo ator simulado simulacao-m8. |
| M5 | F-002 bloqueada antes da entrega de F-001. Segundo executor recusado na reserva ativa. Dois commits distintos. |
| M6 | Resultado não testado retomado em nova execução. Painel HTML e terminal conferidos em 0%, 50% e 100%. |
| M7 | Pacote parcial recusado. SHA-256 recalculado. Extração limitada a .gitignore, README.md, index.html e move.js. |

## Última execução após as correções

Linux x64, Node.js 24.24.0, pnpm 11.25.0, Git 2.56.1, Chromium 158.0.8127.0. A versão declarada de pnpm no projeto é 10.28.0. A execução usou a versão disponível no ambiente.

- F-001 · 3a29d55069c9105f6c1af816063c503701977cac
- F-002 · 57e55e42860a0ef206a9598d860d97d889b97c68
- SHA-256 · f09db118bfdcf47798253395ab0e344ca65aab7f69371d2722054d8c6dcae803

Os hashes identificam commits e pacote temporários daquela execução. Variam ao repetir o teste. O cenário reproduzível está em tools/audit/run.mjs.

No Chromium offline, com 1280 × 800 e 360 × 800 pixels, o pacote extraído recusou espaços em branco, removeu espaços externos e limpou a mensagem de erro após a correção. Clique e Tab seguido de Enter moveram cartões sem duplicação. As colunas terminaram com zero e dois cartões. O foco acompanhou o último cartão. Não houve erro JavaScript registrado nem rolagem horizontal da página.

## Limites

O piloto usa uma página estática sem persistência. Não houve teste de outros motores de navegador, usuários simultâneos em clones diferentes ou implantação externa. Os testes de layout medem largura e interação, sem avaliação visual humana. Os mecanismos locais de aceite não autenticam o titular. A varredura de segredos continua heurística.
