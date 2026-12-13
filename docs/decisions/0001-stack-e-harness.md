# 0001: Stack e harness inicial

**Data:** 2026-12-13 · **Status:** aceita

## Decisão
- TypeScript, Node.js LTS, React + Vite, CSS nativo, Vitest, Git + GitHub, pnpm.
- Markdown e arquivos do repositório como fonte de verdade; sem banco de dados no M1.
- Claude é o primeiro harness (`CLAUDE.md`); `AGENTS.md` concentra as regras portáveis.
- A arquitetura não pode depender de APIs ou comportamentos exclusivos do Claude.
- Planejador e Painel: interface web como camada de interação e visualização sobre o Markdown.

## Motivo
Simplicidade, portabilidade entre agentes e ausência de necessidade comprovada de persistência além de arquivos.
