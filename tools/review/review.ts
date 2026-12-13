import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { design, references } from '../design/design.ts';
import { plan } from '../plan/project.ts';

function digest(data: string | Buffer) {
  return createHash('sha256').update(data).digest('hex');
}

export function review(root: string, id: string, approval?: { hash: string; name: string }) {
  const prompts = design(root,id);
  const visual = readFileSync(join(root,'design',id+'.md'),'utf8');
  if (!visual.split(/\r?\n/).some(line => line.trim() && !/^\s*(#|- \[)/.test(line)))
    throw Error('Registre a conclusão visual ou explique por que não se aplica.');
  const assets = references(root,id).map(path => path+' '+digest(readFileSync(join(root,path))));
  const snapshot = [plan(root),prompts,visual,...assets].join('\n\n');
  const hash = digest(snapshot);
  const dir = join(root,'docs/decisions');
  if (!lstatSync(dir).isDirectory()) throw Error('Diretório de decisões inválido');
  const file = join(dir,id+'-'+hash+'.md');
  const header = '# Aceite '+id+'\n\nRevisão: '+hash+'\n';
  if (approval) {
    if (approval.hash !== hash) throw Error('Revisão desatualizada. Revise novamente.');
    const name = approval.name.trim();
    if (!name || /[\r\n]/.test(name)) throw Error('Informe o responsável');
    writeFileSync(file,header+'Responsável: '+name+'\nData: '+new Date().toISOString()+'\n',{flag:'wx'});
  }
  let accepted = false;
  try {
    if (!lstatSync(file).isFile()) throw Error('Registro inválido');
    const record = readFileSync(file,'utf8');
    accepted = record.startsWith(header) && /^Responsável: .+\nData: .+\n$/.test(record.slice(header.length));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
  }
  return { snapshot, hash, accepted };
}
