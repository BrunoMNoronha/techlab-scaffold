# Especificação: roteiro de descoberta do Planejador e formato do PROJECT.md

**Marco:** M2 Planejamento · **Prioridade:** alta · **Fase do documento de visão:** 3 (Descoberta do problema)

## Finalidade
Conduzir a pessoa responsável pelo projeto por perguntas estruturadas que transformem uma ideia em linguagem natural numa especificação inicial do produto, registrada em `PROJECT.md`, sem que o agente decida o produto sozinho.

## Gatilho
Projeto já ativado (`app/.git` existe) e `PROJECT.md` com seções `_Pendente_`. A pessoa pede para iniciar ou retomar a descoberta.

Enquanto a interface web do Planejador (M3) não existe, a descoberta é conduzida em conversa por qualquer agente, seguindo esta especificação. A interface web, quando existir, segue o mesmo roteiro e grava o mesmo formato.

## Roteiro
Os blocos seguem a ordem das seções de `PROJECT.md`. Cada bloco tem uma pergunta principal, perguntas de aprofundamento usadas só quando a resposta não atende ao critério de suficiência, e o critério que encerra o bloco.

| # | Bloco / seção | Pergunta principal | Aprofundamento (se necessário) | Critério de suficiência |
|---|---|---|---|---|
| 1 | Motivo do projeto | Por que este projeto precisa existir? | O que acontece se ele não for feito? Quem pediu ou quem ganha com ele? | Há ao menos uma razão concreta, nas palavras da pessoa. |
| 2 | Problema atual | Como isso é resolvido hoje e o que dá errado? | Com que frequência o problema ocorre? Qual o custo (tempo, dinheiro, erro)? Há exemplo real? | O problema é descrito como situação atual, não como solução desejada. |
| 3 | Resultado esperado | Quando o projeto estiver pronto, o que muda? Como você saberá que deu certo? | Que sinal observável indica sucesso? | Há ao menos um resultado verificável. |
| 4 | Pessoas envolvidas | Quem vai usar, quem decide e quem é afetado? | O que cada perfil precisa fazer? Algum perfil tem permissões diferentes? | Cada perfil tem nome do papel e o que faz no sistema. |
| 5 | Funcionalidades desejadas | O que a aplicação precisa permitir fazer? | Para cada item: quem usa e o que obtém? | Cada funcionalidade tem identificador, descrição curta e perfil que a usa. |
| 6 | Regras | Que regras, restrições ou limites o sistema deve respeitar? | Há regras de negócio, legais, de segurança ou de dados pessoais? Exceções? | Cada regra é verificável e, quando aplicável, ligada a funcionalidades. |
| 7 | Escopo | O que precisa estar na primeira versão utilizável? | Dá para entregar valor sem algum item da lista? | O escopo referencia funcionalidades por identificador. |
| 8 | Fora do escopo | O que fica explicitamente de fora, mesmo parecendo relacionado? | Há algo que alguém vai esperar e não deve ser feito agora? | Há ao menos um item, ou a pessoa confirma que não há. |
| 9 | Prioridades | Se só desse para fazer uma parte, o que viria primeiro? | O que pode esperar sem prejuízo? | Há uma ordem preliminar nas palavras da pessoa. A classificação alta/média/baixa é da fase 4. |
| 10 | Marcos e dependências | Existem etapas naturais de entrega? Algo depende de terceiros, sistemas ou decisões externas? | Existe algum prazo? De onde ele vem? | Dependências conhecidas registradas; todo prazo declarado pela pessoa registrado com a origem. |
| 11 | Suposições | O que estamos assumindo como verdade sem ter confirmado? | O que mudaria o projeto se fosse falso? | Suposições levantadas durante a conversa foram listadas e confirmadas pela pessoa. |
| 12 | Interface e identidade visual | Há preferências, referências ou restrições de interface e identidade visual? | Dispositivos (celular, computador)? Marca existente? | Preferências e referências registradas. A especificação visual é da fase 6. |

## Regras de condução
- **Um bloco por vez**, na ordem do roteiro. A pessoa pode pular um bloco; ele fica `_Pendente_` e entra em "Perguntas em aberto".
- **A pessoa decide o produto.** O agente não inventa respostas, funcionalidades, regras ou prioridades. Pode sugerir exemplos para destravar uma resposta, mas só registra o que a pessoa confirmar.
- **Inferências viram suposições.** Qualquer coisa que o agente deduziu e a pessoa não disse explicitamente vai para "Suposições" como `a confirmar` (e para "Perguntas em aberto"), nunca direto para outra seção.
- **"Não sei" é resposta válida:** a seção fica `_Pendente_` ou parcial, e a dúvida vai para "Perguntas em aberto".
- **Contradições** entre respostas são apontadas à pessoa na hora; o registro só segue depois que ela escolher.
- **Sem discussão de implementação:** tecnologia, arquitetura e telas detalhadas não são decididas nesta fase. Se surgirem, são anotadas em "Perguntas em aberto" para as fases seguintes.
- **Gravação incremental:** ao encerrar cada bloco, a seção correspondente de `PROJECT.md` é gravada, para que a descoberta possa ser interrompida e retomada.
- **Retomada:** numa nova sessão, o agente lê `PROJECT.md` e continua pelo primeiro bloco `_Pendente_` ou parcial, sem repetir o que já está preenchido.
- **Revisão de uma resposta:** a pessoa pode pedir para refazer qualquer bloco; a seção é reescrita e itens que dependiam dela (ex.: escopo que cita uma funcionalidade removida) são apontados.
- **Prazos:** o agente nunca propõe datas. Registra só os prazos que a pessoa declarar, cada um com a origem: `externo` (imposto por terceiros, contrato, evento) ou `escolha própria`.
- **Seções essenciais:** Problema atual, Resultado esperado, Pessoas envolvidas, Funcionalidades desejadas e Escopo não podem ficar `_Pendente_` nem parciais quando a descoberta for concluída.
- **Encerramento:** ao final, o agente apresenta um resumo de todas as seções e pede confirmação. Só com a confirmação da pessoa, e com as seções essenciais completas, o estado passa a `concluída`. Perguntas em aberto nas demais seções são permitidas, desde que a pessoa confirme o resumo com elas listadas.

## Formato do PROJECT.md gerado
`PROJECT.md` é a especificação inicial do produto e a fonte de verdade da descoberta. Estrutura:

1. **Cabeçalho**: título `# PROJECT.md`, a nota existente sobre o Planejador e a linha de estado:
   `**Estado da descoberta:** não iniciada | em andamento | concluída`
2. **As 12 seções do roteiro**, nesta ordem e com estes títulos `##`, sem renomear nem remover nenhuma:
   Motivo do projeto, Problema atual, Resultado esperado, Pessoas envolvidas, Funcionalidades desejadas, Regras, Escopo, Fora do escopo, Prioridades, Marcos e dependências, Suposições, Interface e identidade visual.
3. **`## Perguntas em aberto`** no fim: lista do que ficou sem resposta, com a seção de origem. Vazia, contém `_Nenhuma_`.

Conteúdo de cada seção:
- Seção sem resposta: exatamente `_Pendente_`.
- Seção parcial: o conteúdo já obtido, seguido da linha `_Parcial: <o que falta>_`, e o que falta também aparece em "Perguntas em aberto".
- Texto curto, em português, com as palavras da pessoa sempre que possível; listas em vez de parágrafos longos.

Identificadores, para rastreabilidade nas fases seguintes (especificação de funcionalidades, priorização, tarefas):
- **Funcionalidades:** `F01`, `F02`, … — `- **F01** Nome curto: descrição. Perfil: <papel>.`
- **Regras:** `R01`, `R02`, … — `- **R01** Regra. Aplica-se a: F01, F03.` (omitir "Aplica-se a" quando for geral)
- **Suposições:** `S01`, `S02`, … — `- **S01** Suposição. Situação: confirmada | a confirmar.`
- Identificadores nunca são reaproveitados: item removido fica riscado (`~~**F04** …~~ removida`) para não quebrar referências.
- Escopo, Fora do escopo e Prioridades citam funcionalidades pelos identificadores.
- **Prazos**, em "Marcos e dependências": `- Prazo: <data ou período> — <o que deve estar pronto>. Origem: externo | escolha própria.`

Exemplo de trecho preenchido:

```markdown
## Funcionalidades desejadas
- **F01** Cadastro de pedidos: registrar pedido com cliente, itens e data. Perfil: atendente.
- **F02** Consulta de pedidos: buscar pedidos por cliente ou data. Perfil: atendente, gerente.

## Escopo
- F01, F02

## Suposições
- **S01** Cada pedido tem um único cliente. Situação: a confirmar.

## Perguntas em aberto
- Regras: há limite de itens por pedido? (bloco 6)
```

## Fora do escopo
- Classificação de prioridade alta/média/baixa (fase 4), transformação em especificação estruturada por funcionalidade (fases 5 e 7), especificação visual (fase 6).
- Geração automática de `TASKS.md` a partir do `PROJECT.md`.
- Interface web do Planejador (M3) e qualquer ferramenta em `tools/` para conduzir ou validar a descoberta.

## Critérios de verificação
- O roteiro cobre todos os itens de coleta do documento de visão (seção 5.2 e fase 3): motivo, problema, resultado esperado, pessoas, funcionalidades, regras, escopo, fora do escopo, prioridades, prazos, dependências, suposições, interface e identidade visual.
- Cada bloco do roteiro corresponde a exatamente uma seção de `PROJECT.md`, na mesma ordem.
- O `PROJECT.md` do scaffold segue o formato acima no estado `não iniciada`: todas as seções `_Pendente_` e "Perguntas em aberto" com `_Nenhuma_`.
- Uma descoberta conduzida por um agente seguindo esta especificação produz `PROJECT.md` em que:
  - nenhuma seção foi renomeada, removida ou reordenada;
  - toda funcionalidade, regra e suposição tem identificador único;
  - Escopo, Fora do escopo e Prioridades citam só identificadores existentes;
  - toda inferência do agente aparece em Suposições, e toda suposição `a confirmar` também aparece em "Perguntas em aberto";
  - o estado só é `concluída` depois da confirmação explícita da pessoa e com as cinco seções essenciais completas;
  - todo prazo foi declarado pela pessoa e tem origem registrada.
- Interromper a descoberta no meio e retomá-la em outra sessão continua do primeiro bloco pendente, sem perder respostas.
