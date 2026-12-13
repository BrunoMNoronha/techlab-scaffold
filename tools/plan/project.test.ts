import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { fields, plan, save, sections } from './project.ts';

let root: string, file: string;
const original = readFileSync('PROJECT.md','utf8').split('## Motivo do projeto')[0]
  + fields.map(f => '## ' + f + '\n_Pendente_\n').join('\n') + '\n## Extra\nPreservar';
const feature = { id:'F-001', titulo:'Criar', prioridade:'alta', regras:['Validar'], criterios:['Exibir'], dependencias:[] };
function run(input:string, ...args:string[]) {
  return spawnSync(process.execPath,[resolve('tools/plan/cli.ts'),...args], { cwd:root, input, encoding:'utf8' });
}
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(),'plan-'));
  file = join(root,'PROJECT.md');
  writeFileSync(file,original);
  mkdirSync(join(root,'docs/specs'),{recursive:true});
});
afterEach(() => rmSync(root,{recursive:true,force:true}));

it('retoma após EOF, preserva respostas e exporta duas vezes', () => {
  expect(run('Objetivo\n').status).toBe(0);
  expect(run('\n' + 'Resposta\n'.repeat(fields.length-1)).status).toBe(0);
  expect(() => plan(root)).toThrow('F-001');
  writeFileSync(join(root,'docs/specs/F-001.md'),'```json\n'+JSON.stringify(feature)+'\n```\n');
  const result = run('','--export');
  expect(result.status).toBe(0);
  expect(result.stdout).toContain('Objetivo');
  expect(result.stdout).toContain('Preservar');
  expect(result.stdout).toContain('- [ ] Exibir');
  expect(result.stdout).toEqual(run('','--export').stdout);
});
it('bloqueia exportação pendente', () => {
  const result = run('','--export');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('Problema atual');
  expect(result.stdout).toBe('');
});
it('preserva edição externa', () => {
  writeFileSync(file,original+'nova');
  expect(() => save(file,original,fields[0],'minha')).toThrow('mudou');
  expect(readFileSync(file,'utf8')).toBe(original+'nova');
});
it('recusa modelo incompleto ou duplicado', () => {
  expect(() => sections('')).toThrow(fields[0]);
  expect(() => sections(original+ '\n## '+fields[0])).toThrow(fields[0]);
});
