import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { plan, sections } from '../plan/project.ts';
import { features } from '../plan/features.ts';

export function references(root: string, id: string) {
  const dir = join(root,'design');
  const list = join(dir,id+'.md');
  let text: string;
  try {
    if (!lstatSync(dir).isDirectory() || !lstatSync(list).isFile()) throw Error('Lista de referências inválida');
    text = readFileSync(list,'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw e;
  }
  return [...text.matchAll(/^- \[x\][ \t]+(.+)$/gim)].map(m => {
    const name = m[1].trim();
    const extra = join(dir,'extra');
    if (!name || /[\\/:]/.test(name) || !lstatSync(extra).isDirectory()
        || !lstatSync(join(extra,name)).isFile()) throw Error('Referência inválida: '+name);
    return 'design/extra/'+name;
  });
}

export function design(root: string, id: string) {
  plan(root);
  const f = features(join(root,'docs/specs')).find(x => x.id === id);
  if (!f) throw Error('Informe um ID existente. Exemplo: pnpm design F-001');
  const values = sections(readFileSync(join(root,'PROJECT.md'),'utf8'));
  const visual = values.find(q => q.name === 'Interface e identidade visual')!.value;
  const refs = references(root,id).join(', ') || 'nenhuma';
  const context = [id+' · '+f.titulo, 'Identidade: '+visual, 'Referências aceitas: '+refs].join('\n');
  return [
    '## Telas\n'+context+'\nDescreva fluxo, estados vazio e de erro, navegação por teclado e adaptação para celular.\nRegras: '+f.regras.join(' / ')+'\nAceite: '+f.criterios.join(' / '),
    '## Logotipo\n'+context+'\nProponha variações legíveis em tamanhos pequenos, com contraste em fundos claros e escuros. Justifique as escolhas.',
    '## Consolidação\n'+context+'\nCompare as propostas com cada critério: '+f.criterios.join(' / ')+'. Registre componentes, estados, divergências e pendências para revisão humana.'
  ].join('\n\n');
}
