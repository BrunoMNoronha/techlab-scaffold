# TechLab+ Scaffold

Scaffold reutilizável para desenvolvimento de software com agentes de IA, orientado a especificações (SDD).

## Distribuição · 0.2.0 em homologação

Com Node.js 24, Git e pnpm 10.28.0 no PATH, extraia o ZIP em uma pasta nova. Execute `setup.cmd` no Prompt de Comando do Windows ou `sh setup.sh` no Linux e macOS. No PowerShell use `.\setup.cmd`. O comando universal é `node setup.mjs`. Para iniciar a interface use `pnpm web`. O perfil web é o padrão. As auditorias do perfil full usam Chromium empacotado para Linux.

### Atualização do scaffold

Feche a interface e os agentes e faça uma cópia do projeto. Na raiz ativada, execute:

```sh
pnpm run update:scaffold --check
pnpm run update:scaffold --apply
node setup.mjs --doctor
```

A consulta exige acesso Git ao GitHub. Ela lista arquivos de uma versão estável superior dentro da mesma versão principal. Sem tag elegível, a versão permanece igual. A aplicação consulta novamente a versão mais recente, substitui as ferramentas, instaladores e dependências gerenciadas e executa o setup do perfil salvo. Arquivos modificados em conflito bloqueiam a operação. O processo preserva app/, PROJECT.md, documentação e histórico Git. Consulte as notas da nova versão separadamente.

Para migrar do M12 após a publicação, extraia a nova versão em outra pasta. No terminal da raiz antiga execute `node "../nova-versao/tools/setup/update.ts" --check` e depois repita com `--apply`, ajustando o caminho. A base reconhecida é o M12 de 4df0410. Para repositórios privados, configure acesso Git antes de executar.

Se a reinstalação falhar, confira a mensagem de restauração e rode `node setup.mjs --yes` na versão recuperada. Em caso de interrupção, confira os arquivos em `.techlab-local/backup-*` e a lista de adições em `restore.json` antes de restaurar. Remova um bloqueio residual `.techlab-local/update.lock` somente após confirmar que não há atualização em curso.

### Preparar o pacote

Execute `pnpm run dist:scaffold` em uma revisão limpa do modelo. Confira versão, commit e hash no JSON em dist/. Dentro de dist/, use `sha256sum -c *.sha256` no Linux, `shasum -a 256 -c *.sha256` no macOS ou compare `Get-FileHash *.zip` com o hash esperado no PowerShell. Veja o [roteiro de homologação](docs/reports/m13-distribuicao.md) e o [histórico](CHANGELOG.md).

## Início rápido

Extraia o ZIP em uma pasta nova, abra um terminal nessa pasta e execute com Node.js 24, Git 2.28 ou posterior e pnpm 10.28.0 disponíveis. O assistente pergunta o nome, o perfil e o agente preferido. A instalação precisa de rede ou de pacotes já disponíveis no cache do pnpm.

```sh
node setup.mjs
```

Para usar os padrões sem perguntas, execute `node setup.mjs --yes`. O padrão de uma cópia nova é web. Para iniciar a interface depois da instalação, execute `pnpm web` e abra o endereço local mostrado. Em uma reinstalação, os valores anteriores são mantidos salvo alteração explícita.

| Perfil | O que instala | Como usar |
|---|---|---|
| cli | Ferramentas de terminal e testes unitários | `node setup.mjs --yes --profile cli` |
| web | CLI, interface e build | `node setup.mjs --yes --profile web` |
| full | Web e auditorias com Chromium | `node setup.mjs --yes --profile full` |

Combine com `--name "Meu projeto"` e `--agent auto`, `claude`, `codex` ou `gemini`. A preferência só pré-seleciona a CLI. Instalação e autenticação de agentes são opcionais e separadas. O assistente não instala ferramentas globais nem configura identidade Git. Use `pnpm run setup` se já estiver com as dependências instaladas. O prefixo run evita conflito com comandos internos do pnpm.

### Diagnóstico e manutenção

- `node setup.mjs --doctor` verifica o ambiente sem ativar ou instalar. Com `--json`, retorna dados para automação. Código 0 significa pronto, inclusive com avisos opcionais. Código 1 indica erro ou pendência. Use `--profile full` para consultar o perfil completo.
- Em **Configuração**, altere nome e agente, consulte o diagnóstico ou repita a verificação. As preferências ficam em `.techlab-local/settings.json`, ignorado pelo Git. Para trocar de perfil, rode o instalador novamente. Trocar para um perfil menor não remove pacotes.
- Na primeira ativação por clone, o M1 pode renomear origin herdado para scaffold. O instalador recusa conflito em app/. Se uma instalação falhar, corrija o erro e repita. Pacotes já instalados podem permanecer.
- Para distribuir o modelo, rode `pnpm run dist:scaffold` em uma cópia Git limpa do projeto-base, com PROJECT.md vazio. O comando cria ZIP e arquivo SHA-256 em dist/ a partir dos arquivos versionados listados em tools/setup/manifest.json. Revise a lista e os conteúdos antes de compartilhar. Não execute em projetos personalizados. O comando `pnpm package` continua exclusivo da aplicação final.

## Estrutura
| Caminho | Papel |
|---|---|
| `AGENTS.md` | Regras universais para agentes |
| `CLAUDE.md` | Adaptações para o Claude |
| `PROJECT.md` | Definição do projeto |
| `TASKS.md` | Backlog e estado |
| `docs/` | Especificações e decisões |
| `design/` | Especificação visual |
| `tools/` | Ferramentas internas do scaffold |
| `app/` | Aplicação entregável, criada na ativação com repositório Git próprio; ignorada pelo scaffold |

## Ativação
Depois de copiar o scaffold e renomear o diretório para o nome do projeto:

```sh
pnpm install
pnpm activate
```

A ativação verifica o ambiente (Node.js, pnpm, git e `.gitignore`), cria o repositório Git do scaffold se ainda não existir e cria `app/` com repositório Git próprio. É idempotente. Detalhes em `docs/specs/ativacao.md`.

## Scripts
- `pnpm activate`: ativa um novo projeto.
- `pnpm test`: testes das ferramentas do scaffold.
- `pnpm typecheck`: verificação de tipos das ferramentas do scaffold.

Gerenciador de pacotes: `pnpm` (npm é vedado).

## Planejamento local

Execute `pnpm plan` na raiz e responda às 12 seções de PROJECT.md. Enter mantém o valor. Para respostas com várias linhas, edite o Markdown diretamente antes de reabrir o planejador. Registre prazos opcionais como “sem prazo”.

Crie um arquivo por funcionalidade. Exemplo para `docs/specs/F-001.md`:

```json
{
  "id": "F-001",
  "titulo": "Criar cartão",
  "prioridade": "alta",
  "dependencias": [],
  "regras": ["Remover espaços nas extremidades"],
  "criterios": ["Recusar título vazio", "Exibir o cartão uma única vez"]
}
```

Use `pnpm plan --export` para conferir pendências. Quando o plano estiver completo, use `pnpm --silent plan --export > plano.md` com um destino novo. A ordem considera dependências e prioridades. O resultado aguarda revisão humana.

## Design por funcionalidade

Com o plano completo, execute `pnpm design F-001`. O comando gera textos para telas, logotipo e consolidação. Para usar referências, coloque os arquivos em `design/extra/` e registre a seleção em `design/F-001.md`.

```md
- [x] quadro.svg
- [ ] alternativa.png
```

Apenas os nomes selecionados entram no texto. Anexe os recursos manualmente ao usar uma ferramenta externa. Revise o resultado antes de implementar.

## Revisão humana

Escreva a conclusão visual em design/F-001.md, além da lista de referências. Se não houver interface, explique o motivo. Execute `pnpm review F-001` e confira o plano, a conclusão e as referências. Apenas após a decisão humana, o responsável pode executar `pnpm review F-001 --approve HASH "Nome"` com o hash exibido e seu nome.

O registro Markdown em docs/decisions/ identifica a revisão. A autoria é declarada localmente, sem autenticação. Alterar o plano de qualquer funcionalidade ou o design selecionado muda o hash. Rode novamente a revisão para verificar o estado. Não há execução automática.

## Reserva e entrega para testes

Depois da ativação e do aceite humano da revisão, execute na raiz:

```sh
pnpm implement F-001 dev-1
```

O comando reserva a tarefa e imprime o contexto para copiar ao agente. Repetir com o mesmo executor recupera o contexto. Trabalhe apenas em app/ e revise o diff antes de criar o commit da funcionalidade. Com a árvore limpa, consulte o SHA completo com `git -C app rev-parse HEAD` e substitua SHA no comando abaixo.

```sh
pnpm implement F-001 dev-1 --deliver SHA
```

A entrega libera a reserva e registra o commit para testes. A verificação do histórico Git não comprova que o código satisfaz os critérios. Para desistir ou refazer uma reserva desatualizada, use `pnpm implement F-001 dev-1 --release`. Isso preserva o código.

As reservas coordenam processos na mesma cópia. O nome do executor é declarado localmente. Use identificadores distintos e evite alterações simultâneas na mesma árvore de trabalho. Consulte [a especificação](docs/specs/execucao.md).

## M6 · Testes guiados e painel

Após a entrega do M5, confira o commit e execute na raiz do scaffold:

```sh
pnpm qa F-001 qa-1
pnpm status
```

O roteiro usa os critérios de `docs/specs/F-001.md`. Teste o comportamento na aplicação e informe o resultado de cada passo. Registre o que observou e uma referência à evidência, sem dados sensíveis.

| Entrada | Efeito |
|---|---|
| 1 | Passou. Registra a evidência para o commit testado. |
| 2 | Falhou. Encerra o roteiro e exige correção com nova entrega pelo M5. |
| 3 | Não testado. Registra o motivo e mantém o aceite pendente. |
| Enter | Mantém a resposta anterior, se houver. |

Execute o mesmo comando para retomar. Quando todos os passos passarem, digite `ACEITAR` para registrar a decisão humana. O aceite funcional é separado da aprovação da especificação no M4.

### Consultar o painel

Abra `.techlab-local/painel.html` no navegador. Expanda cada funcionalidade para ver resultados, responsáveis pelos testes e evidências. Rode `pnpm status` novamente e recarregue a página após alterações. A porcentagem considera todas as funcionalidades especificadas. Com uma aceita em duas, o painel mostra 50%.

Os eventos ficam em `.techlab-local/qa.json` nesta cópia. A página contém as observações inseridas. Não publique essa pasta. Uma alteração do HEAD durante um roteiro incompleto exige repetir os testes no novo commit. Consulte [as regras do M6](docs/specs/qa.md).

## M7 · Verificação e empacotamento local

Inclua em `app/README.md` as instruções para instalar e executar a aplicação em pasta limpa. Conclua as entregas e os aceites do M6. Feche as reservas e confirme que o Git de app/ está limpo. Pelo menos uma funcionalidade deve ter sido testada e aceita no HEAD final. Para um commit posterior, faça uma nova entrega da alteração pelo M5 e repita os testes do M6.

```sh
pnpm check
pnpm package
```

O primeiro comando valida o escopo e inspeciona o commit. O segundo repete as verificações e exige o utilitário tar com gzip e suporte a links físicos no sistema de arquivos local. O resultado fica em `.techlab-local/app-<commit>.tar.gz`. A saída inclui o commit, a quantidade de arquivos e o SHA-256 do pacote. Guarde esse resumo para conferir a integridade da cópia. Um pacote existente permanece intacto.

O arquivo contém os fontes versionados de app/ diretamente na raiz. O processo não executa build, instalação, scripts ou publicação. Em outro diretório vazio, extraia o pacote com `tar -xzf CAMINHO_DO_PACOTE` e siga o README da aplicação. Confirme os fluxos principais sem o scaffold antes de distribuir.

### Como tratar bloqueios

- **Credencial ou arquivo privado** — revise o caminho indicado. Remova dados privados da entrega, troque credenciais expostas e revise o histórico separadamente. O verificador só examina o commit a empacotar.
- **Referência externa** — inclua no projeto os recursos necessários ou declare dependências instaláveis. Links simbólicos e submódulos são recusados.
- **Formato ou tamanho** — o limite é 64 MiB por arquivo. Alguns binários e extensões como .sql, .log e .pem são bloqueados conservadoramente. Veja os padrões em tools/release/scan.ts.
- **Escopo ou aceite** — consulte `pnpm status`. O painel mostra a fase de cada tarefa. Uma correção de código exige novo commit, entrega e validação.

A análise por padrões pode gerar falsos positivos e deixar passar dados sensíveis. Também não resolve todas as dependências dinâmicas. Revise o conteúdo manualmente antes de publicar.

## M8 · Auditoria integrada com Kanban

Execute na raiz de uma cópia com Node.js 24, pnpm, Git e tar. O piloto foi validado em Linux x64. As dependências do navegador ficam separadas das ferramentas de uso diário.

```sh
pnpm install --frozen-lockfile
pnpm --dir tools/audit install --frozen-lockfile
pnpm run audit:kanban
```

O comando prepara dois repositórios temporários, passa pelas CLIs de M1 a M7 e verifica o painel e o quadro no Chromium. Usa aprovações simuladas apenas nos dados de teste. Ao final, imprime o SHA-256 do pacote testado e remove os diretórios temporários. Não substitui o aceite de uma entrega real.

Para experimentar o Kanban, abra `tools/audit/kanban/index.html` com `move.js` na mesma pasta. O quadro não mantém os cartões ao recarregar. Confira o [relatório de auditoria](docs/reports/m8-kanban.md).

## M9 · Planejador e painel web

Na raiz de uma cópia do scaffold, instale as dependências e inicie a interface. Use Node.js 24, Git e pnpm. A instalação do navegador de auditoria é opcional.

```sh
pnpm install --frozen-lockfile
pnpm --dir tools/web install --frozen-lockfile
pnpm web
```

Abra o endereço 127.0.0.1 exibido no terminal. A porta é escolhida a cada execução. Mantenha o processo ativo e use Ctrl+C para encerrar. Depois da instalação, basta repetir `pnpm web`.

1. **Planejador** — responda às 12 perguntas em quatro etapas. Salve o rascunho ou avance para gravar PROJECT.md. Respostas vazias ficam pendentes. Reabra a página para retomar na primeira etapa incompleta.
2. **Funcionalidades** — cadastre título, prioridade, dependências, regras e critérios. Escreva um item por linha. A gravação atualiza docs/specs/F-*.md. Mudanças de plano podem invalidar aprovações.
3. **Instruções** — escolha o plano ou uma funcionalidade para gerar as instruções de design. Copie ou baixe o Markdown e revise antes de compartilhar.
4. **Painel** — filtre por fase e expanda os critérios para conferir testes e evidências. Os dados são atualizados a cada 15 segundos com a aba visível e pelo botão Atualizar.

Se um arquivo mudar externamente enquanto você edita, copie as respostas pendentes antes de recarregar. O Planejador e o editor não mesclam alterações. A central M10 também permite aprovar, reservar, editar, entregar e registrar testes. O empacotamento continua pela CLI.

Para validar a interface em um projeto temporário, instale as dependências com `pnpm --dir tools/audit install --frozen-lockfile` e rode `pnpm run audit:web`. Consulte o [relatório M9](docs/reports/m9-web.md).

## M10 · Central de agentes

Em uma cópia ativada com `pnpm activate`, siga a instalação do M9 e rode `pnpm web`. Configure a identidade do Git em app/ para criar commits. Use apenas cópias locais confiáveis. Os nomes informados na interface são declarados, sem autenticação.

1. **Revisão** — escolha a funcionalidade e informe o responsável. Salve a conclusão visual ou a justificativa de ausência de interface. Leia a revisão, confira as referências e confirme a aprovação. Alterações de escopo e design podem exigir nova aprovação.
2. **Reserva** — em Implementação, informe um identificador sem espaços e reserve a funcionalidade. A fila mostra as reservas desta cópia. Expanda o contexto para copiá-lo a um agente de sua escolha. A central não envia dados a provedores de IA.
3. **Edição** — indique um caminho relativo a app/, como src/main.ts. Abra o arquivo, altere o texto, confira Antes e Depois e confirme o commit. Repita para os demais arquivos. No primeiro commit, os modelos originais intactos de README.md e .gitignore também são incluídos. Para usar outro editor, faça o commit em app/ e clique em Atualizar.
4. **Entrega** — confira o SHA do HEAD e confirme Entregar commit para testes. É necessário um novo commit e uma árvore limpa. Liberar reserva encerra a atribuição e preserva o código.
5. **Testes guiados** — abra a aplicação separadamente, reproduza cada critério e informe resultado e evidência na central. Um passo não testado pode ser retomado. Uma falha exige nova entrega. Quando todos passarem, o responsável pode confirmar Aceitar entrega. O painel usa o mesmo estado da CLI.

O editor trabalha com um arquivo de texto por commit, até 250.000 bytes, nas extensões html, js, jsx, ts, tsx, css, md, mjs e json. Use caminhos simples sem espaços. Não há exclusão de arquivos nem push. Se o Git falhar após gravar o arquivo, revise a árvore e o índice de app/ antes de continuar. Não há publicação automática.

Execute `pnpm run audit:web` para reproduzir o fluxo com um Kanban temporário. Consulte o [relatório M10](docs/reports/m10-central.md).

## M11 · Claude Code, Codex e Gemini CLI

A central pode iniciar um agente instalado na máquina que roda o servidor. O fluxo manual de copiar contexto continua disponível.

1. Instale e autentique a CLI escolhida no terminal do usuário que executará o servidor. Confira com `claude --version`, `codex --version` ou `gemini --version`. Use uma instalação no PATH fora da pasta do projeto. A interface não pede chaves. O indicador de disponibilidade verifica o executável, sem validar conta, saldo ou permissões.
2. Em uma cópia ativada, inicie `pnpm web`. Abra **Central de agentes → Implementação**, informe o titular e reserve uma funcionalidade aprovada. Use uma árvore Git limpa em app/. Antes do primeiro commit, mantenha os arquivos originais de ativação.
3. Selecione a CLI. Clique em **Conferir envio**, leia a especificação completa e confira a lista de arquivos da cópia. O plano pode incluir outras funcionalidades e dados do projeto. Só confirme **Iniciar execução** se o contexto puder ser processado pelo provedor e o uso da conta estiver autorizado. Pode haver cobrança.
4. Acompanhe tempo e eventos resumidos. A central consulta o servidor a cada segundo. É possível mudar de tela e voltar. Para interromper, use **Cancelar execução**. As mudanças parciais são descartadas. A reserva continua ativa.
5. Em **Revisar**, compare cada proposta no editor M10. A aplicação só é atualizada ao confirmar o commit local. Confira a entrega, registre os testes e decida o aceite separadamente.

### Operação local

- Use uma conta e uma máquina confiáveis. Uma cópia temporária separa o trabalho do agente da árvore original, mas não constitui isolamento do sistema operacional. Permissões, configurações, proxies, extensões e políticas da CLI continuam relevantes. Não exponha o servidor em rede.
- Uma execução por servidor, até 15 minutos. Durante a execução, outras gravações pela interface ficam suspensas. Não altere a mesma tarefa pela CLI em paralelo. A lista das últimas dez execuções e as propostas ficam na memória do servidor. Reiniciar o servidor descarta esses dados.
- A cópia contém os textos versionados elegíveis para o editor M10. Antes do primeiro commit, inclui apenas o README da aplicação, se existir. Arquivos ocultos, binários, exclusões e links não são aplicados. Não há instalação automática de dependências do produto.
- Se a execução falhar, confira login e permissões no terminal e consulte o [relatório M11](docs/reports/m11-agentes.md). Para verificar o fluxo sem chamadas pagas, execute `pnpm test` e `pnpm run audit:web` após instalar as dependências de auditoria.

## Homologação M14

Para conferir integrações reais, use um ambiente de teste isolado com as três CLIs autenticadas no PATH. Execute `pnpm run audit:live` na raiz. O teste envia uma tarefa sintética aos três provedores e pode consumir cota. Nenhuma proposta é aplicada. Ele falha se qualquer provedor estiver ausente ou não produzir o resultado esperado. Veja o [relatório M14](docs/reports/m14-homologacao.md).

A matriz roda em pushes para a branch de homologação e permite acionamento manual quando disponível na branch padrão. Não publica automaticamente.
