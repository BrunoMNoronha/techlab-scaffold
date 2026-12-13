# Especificação: ativação de um novo projeto

**Marco:** M1 Fundação · **Prioridade:** alta · **Fases do documento de visão:** 1 (Inicialização) e 2 (Preparação do ambiente)

## Finalidade
Preparar uma cópia recém-criada do scaffold para iniciar um projeto novo, separando o controle de versão do scaffold do controle de versão da aplicação publicável.

## Gatilho
A pessoa copia o scaffold, renomeia o diretório e executa, na raiz da cópia:

```sh
pnpm activate
```

## Comportamento esperado
1. **Verificação do ambiente** (todas são executadas antes de qualquer alteração; se alguma falhar, nada é criado):
   - Node.js na versão mínima declarada em `package.json` (`engines.node`);
   - execução via `pnpm` (npm e outros gerenciadores são recusados);
   - `git` disponível no PATH;
   - `.gitignore` da raiz contém a regra `/app/`, para que o scaffold nunca versione a aplicação.
2. **Repositório do scaffold:** se a raiz não tiver `.git`, executa `git init` na raiz. Se já tiver, não altera nada e informa os remotes configurados.
3. **Aplicação:** cria `app/` com repositório Git próprio (`git init`, branch inicial `main`), um `README.md` e um `.gitignore` mínimo (`node_modules/`, `dist/`, `.env`, `.env.*`, exceto `.env.example`).
4. **Resumo:** imprime o que foi verificado, criado ou mantido.

## Regras
- **Idempotente:** executar novamente num projeto já ativado (`app/.git` existente) não altera nada e termina com sucesso.
- **Não destrutiva:** se `app/` existir sem `.git`, a ativação para com erro e não toca em `app/`.
- A ativação não faz commits, não configura remotes e não cria repositórios no GitHub.
- A ativação não gera código de aplicação (React/Vite etc.): isso acontece na fase de implementação, a partir das especificações.
- O código da ativação fica em `tools/activate/` e não é copiado para `app/`.

## Fora do escopo
- Descoberta do problema (Planejador), Painel, publicação e varredura de segredos.
- Tratamento do remote herdado quando a cópia foi feita com `git clone` do scaffold (ver pendência abaixo).

## Pendências de decisão
- Quando a cópia traz o `.git` do scaffold original (por clone), o `origin` continua apontando para o repositório do scaffold. Hoje a ativação apenas avisa. Cabe ao Bruno decidir se ela deve remover/renomear o remote, reiniciar o histórico ou manter como está.

## Critérios de verificação
- Em diretório sem `.git`: cria `.git` na raiz e `app/.git`, `app/README.md`, `app/.gitignore`; código de saída 0.
- Em diretório já ativado: nada muda; código de saída 0.
- Com `app/` existente sem `.git`: código de saída diferente de 0 e `app/` intacto.
- Sem a regra `/app/` no `.gitignore`, ou executado fora do pnpm, ou sem git, ou com Node abaixo do mínimo: erro, nada criado.
- `git status` na raiz não lista `app/` após a ativação.
