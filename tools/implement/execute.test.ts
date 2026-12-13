import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, afterEach, expect, it } from 'vitest';
import { fields } from '../plan/project.ts';
import { review } from '../review/review.ts';
import { execute } from './execute.ts';

let root:string;
const a = 'F-001', b = 'F-002';
function git(...args:string[]) {
  return execFileSync('git',args,{cwd:join(root,'app'),encoding:'utf8'}).trim();
}
function approve(id:string) {
  review(root,id,{hash:review(root,id).hash,name:'Teste'});
}
function commit() {
  writeFileSync(join(root,'app/index.html'),'piloto');
  git('add','index.html');
  git('-c','user.name=Teste','-c','user.email=test@example.org','commit','-qm','piloto');
  return git('rev-parse','HEAD');
}
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(),'exec-'));
  for (const d of ['app','docs/specs','docs/decisions','design']) mkdirSync(join(root,d),{recursive:true});
  git('init','--quiet','--initial-branch=main');
  writeFileSync(join(root,'PROJECT.md'),fields.map(x => '## '+x+'\nPiloto').join('\n'));
  for (const id of [a,b]) {
    const f = {id,titulo:'Cartão',prioridade:'alta',dependencias:id===a?[]:[a],regras:['Título'],criterios:['Exibir']};
    writeFileSync(join(root,'docs/specs',id+'.md'),'```json\n'+JSON.stringify(f)+'\n```');
    writeFileSync(join(root,'design',id+'.md'),'Quadro azul');
  }
});
afterEach(() => rmSync(root,{recursive:true,force:true}));

it('exige aprovação, titular e reserva única', () => {
  expect(() => execute(root,a,'dev')).toThrow('Aceite');
  approve(a);
  const ctx = execute(root,a,'dev');
  expect(ctx).toContain('Exibir');
  expect(execute(root,a,'dev')).toBe(ctx);
  expect(() => execute(root,a,'outro')).toThrow('Reservada');
  expect(() => execute(root,b,'dev')).toThrow('já possui');
  expect(() => execute(root,a,'outro','--release')).toThrow('Reservada');
  expect(() => execute(root,a,'outro','--deliver','abc')).toThrow('Reservada');
});
it('bloqueia reserva desatualizada mas permite liberar', () => {
  approve(a);
  execute(root,a,'dev');
  writeFileSync(join(root,'design',a+'.md'),'Quadro verde');
  approve(a);
  expect(() => execute(root,a,'dev','--deliver',commit())).toThrow('desatualizada');
  execute(root,a,'dev','--release');
  expect(execute(root,a,'outro')).toContain('Quadro verde');
});
it('exige entrega real, commit exato e árvore limpa antes de liberar dependência', () => {
  approve(a);
  approve(b);
  expect(() => execute(root,b,'outro')).toThrow('Dependência');
  execute(root,a,'dev');
  const sha = commit();
  expect(() => execute(root,a,'dev','--deliver','abc')).toThrow('SHA');
  const extra = join(root,'app/temp');
  writeFileSync(extra,'rascunho');
  expect(() => execute(root,a,'dev','--deliver',sha)).toThrow('limpa');
  rmSync(extra);
  expect(execute(root,a,'dev','--deliver',sha)).toContain('testes');
  expect(execute(root,b,'outro')).toContain(sha);
});
it('respeita bloqueio concorrente', () => {
  mkdirSync(join(root,'.techlab-local/lock'),{recursive:true});
  expect(() => execute(root,a,'dev')).toThrow('ocupado');
});

it('recusa commit vazio', () => {
  approve(a);
  execute(root,a,'dev');
  git('-c','user.name=Teste','-c','user.email=test@example.org','commit','--allow-empty','-qm','vazio');
  expect(() => execute(root,a,'dev','--deliver',git('rev-parse','HEAD'))).toThrow('sem alterações');
});
