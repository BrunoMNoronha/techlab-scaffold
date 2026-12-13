import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const priorities = ['alta', 'média', 'baixa'];
export interface Feature {
  id: string;
  titulo: string;
  prioridade: string;
  regras: string[];
  criterios: string[];
  dependencias: string[];
}

function nonempty(x: unknown): x is string {
  return typeof x === 'string' && x.trim().length > 0;
}

export function order(items: Feature[]): Feature[] {
  const pending = new Map<string, Feature>();
  for (const item of items) {
    if (!item || !nonempty(item.id) || !/^F-\d{3,}$/.test(item.id)) throw Error('id inválido');
    const { id, titulo, prioridade } = item;
    if (pending.has(id)) throw Error(id + ' duplicado');
    if (!nonempty(titulo)) throw Error(id + ' sem titulo');
    if (!priorities.includes(prioridade)) throw Error(id + ' prioridade inválida');
    for (const key of ['regras', 'criterios', 'dependencias'] as const) {
      const values = item[key];
      if (!Array.isArray(values) || !values.every(nonempty) || (!values.length && key !== 'dependencias'))
        throw Error(id + ' campo inválido: ' + key);
    }
    pending.set(id, item);
  }
  for (const item of items) {
    for (const dep of item.dependencias)
      if (!pending.has(dep)) throw Error(item.id + ' depende de item ausente: ' + dep);
  }
  const result: Feature[] = [];
  while (pending.size) {
    const next = [...pending.values()].filter(f => f.dependencias.every(id => !pending.has(id)))
      .sort((a,b) => priorities.indexOf(a.prioridade) - priorities.indexOf(b.prioridade)
        || a.id.localeCompare(b.id))[0];
    if (!next) {
      const path: string[] = [];
      let id = [...pending.keys()][0];
      while (!path.includes(id)) {
        path.push(id);
        id = pending.get(id)!.dependencias.find(d => pending.has(d))!;
      }
      throw Error('Ciclo: ' + [...path.slice(path.indexOf(id)), id].join(' → '));
    }
    result.push(next);
    pending.delete(next.id);
  }
  return result;
}

export function features(dir: string): Feature[] {
  const files = readdirSync(dir).filter(f => /^F-.*\.md$/.test(f)).sort();
  if (!files.length) throw Error('Adicione uma funcionalidade em docs/specs/F-001.md');
  return order(files.map(file => {
    const source = readFileSync(join(dir, file), 'utf8');
    const blocks = [...source.matchAll(/^```json\s*\n([\s\S]*?)^```\s*$/gm)];
    if (blocks.length !== 1) throw Error(file + ' exige um bloco JSON');
    let data;
    try { data = JSON.parse(blocks[0][1]); }
    catch { throw Error(file + ' contém JSON inválido'); }
    if (file !== data?.id + '.md') throw Error(file + ' não corresponde ao id');
    return data;
  }));
}
