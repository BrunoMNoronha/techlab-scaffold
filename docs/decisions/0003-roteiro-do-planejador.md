# 0003: Roteiro de descoberta do Planejador e formato do PROJECT.md

**Data:** 2026-12-15 · **Status:** proposta (aguardando revisão do Bruno)

## Decisão
- A descoberta (fase 3) segue um roteiro de 12 blocos na mesma ordem das seções de `PROJECT.md`; cada bloco tem pergunta principal, aprofundamento opcional e critério de suficiência. Especificação: `docs/specs/planejador-descoberta.md`.
- Até existir a interface web (M3), qualquer agente conduz o roteiro em conversa; a interface web, depois, segue o mesmo roteiro e grava o mesmo formato. Nenhuma ferramenta em `tools/` é criada agora.
- `PROJECT.md` ganha a linha "Estado da descoberta" e a seção final "Perguntas em aberto". As 12 seções existentes ficam como estão.
- Funcionalidades, regras e suposições recebem identificadores (`F01`, `R01`, `S01`) nunca reaproveitados, para rastreabilidade nas fases 4, 5 e 7 e em `TASKS.md`.
- Inferências do agente só entram como suposições a confirmar; o estado `concluída` exige confirmação explícita da pessoa.
- "Prazos" do documento de visão fica dentro de "Marcos e dependências" e só é registrado quando houver motivo externo declarado, coerente com a regra de não criar datas artificiais.
- Prioridades e interface são coletadas de forma preliminar; a classificação alta/média/baixa (fase 4) e a especificação visual (fase 6) são tarefas próprias.

## Motivo
Reaproveitar a estrutura de `PROJECT.md` já existente, manter o Markdown como fonte de verdade e impedir que o agente decida o produto sozinho (regras 1 e 2 do `AGENTS.md`).
