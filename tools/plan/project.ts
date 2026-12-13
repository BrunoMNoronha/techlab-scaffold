import { readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { features } from './features.ts';

export const fields = [
  "Motivo do projeto",
  "Problema atual",
  "Resultado esperado",
  "Pessoas envolvidas",
  "Funcionalidades desejadas",
  "Regras",
  "Escopo",
  "Fora do escopo",
  "Prioridades",
  "Marcos e dependências",
  "Suposições",
  "Interface e identidade visual"
];

export function sections(text: string) {
  const headings = [...text.matchAll(/^## (.+)$/gm)];
  return fields.map(name => {
    const matches = headings.filter(h => h[1].trim() === name);
    if (matches.length !== 1) throw Error('Seção ausente ou repetida: ' + name);
    const h = matches[0];
    const start = h.index! + h[0].length;
    const end = headings[headings.indexOf(h)+1]?.index ?? text.length;
    return { name, start, end, value: text.slice(start,end).trim() };
  });
}

export function save(file: string, original: string, name: string, answer: string) {
  const section = sections(original).find(s => s.name === name)!;
  if (!answer.trim()) return original;
  const nl = original.includes('\r\n') ? '\r\n' : '\n';
  const updated = original.slice(0,section.start) + nl + answer.trim() + nl + nl + original.slice(section.end);
  const tmp = file + '.' + randomUUID();
  writeFileSync(tmp, updated, { flag:'wx' });
  try {
    if (readFileSync(file,'utf8') !== original) throw Error('PROJECT.md mudou. Reabra o planejador.');
    renameSync(tmp,file);
  } catch (e) {
    unlinkSync(tmp);
    throw e;
  }
  return updated;
}

export function plan(root: string) {
  const text = readFileSync(join(root,'PROJECT.md'),'utf8');
  const missing = sections(text).filter(s => !s.value || /^(?:_)?pendente_?$/i.test(s.value));
  if (missing.length) throw Error('Pendências: ' + missing.map(s => s.name).join(', '));
  const items = features(join(root,'docs/specs'));
  return ['# Plano para revisão humana',
    'Revise o escopo e a ordem abaixo. Identifique conflitos e solicite aprovação antes de implementar.',
    text.trim(), '## Ordem proposta', ...items.map(f => [
      '### ' + f.id + ' · ' + f.titulo,
      'Prioridade: ' + f.prioridade,
      'Dependências: ' + (f.dependencias.join(', ') || 'nenhuma'),
      ...f.regras.map(r => '- Regra: ' + r),
      ...f.criterios.map(c => '- [ ] ' + c),
    ].join('\n'))].join('\n\n');
}
