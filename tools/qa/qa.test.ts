import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, afterEach, expect, it } from 'vitest';
import { fields } from '../plan/project.ts';
import { review } from '../review/review.ts';
import { execute } from "../implement/execute.ts";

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
    const f = {id,titulo:'Cartão',prioridade:'alta',dependencias:id===a?[]:[a],regras:['Título'],criterios:["Exibir","Mover"]};
    writeFileSync(join(root,'docs/specs',id+'.md'),'```json\n'+JSON.stringify(f)+'\n```');
    writeFileSync(join(root,'design',id+'.md'),'Quadro azul');
  }
});
afterEach(() => rmSync(root,{recursive:true,force:true}));

import { board, record } from './model.ts';
import { html } from './panel.ts';
import { resolve } from 'node:path';
function setup() {
  approve(a);
  approve(b);
  execute(root,a,'dev');
  execute(root,a,'dev','--deliver',commit());
  return board(root).rows[0];
}
it('retoma entre processos e exige aceite após todos os passos', () => {
  setup();
  const run = (input:string) => execFileSync(process.execPath,[resolve('tools/qa/cli.ts'),a,'qa'],{cwd:root,input,encoding:'utf8'});
  run('1\ntela inicial\n3\nsem dispositivo\n');
  const row = board(root).rows[0];
  expect(row.steps[1].last?.result).toBe('não testado');
  expect(() => record(root,a,row.token,'qa',0,'aceita','sim')).toThrow('pendentes');
  run('\n1\narrastou\n\n');
  expect(board(root).summary).toContain('0%');
  run('\n\nACEITAR\n');
  expect(board(root).summary).toBe('1 de 2 aceitas · 50%');
  expect(html(board(root))).toContain('tela inicial');
  writeFileSync(join(root,'design',a+'.md'),'Mudou');
  expect(board(root).rows[0].phase).toBe('Revisão');
});
it('impede aceite após falha e reinicia com nova entrega', () => {
  const row = setup();
  const failed = record(root,a,row.token,'qa',1,'falhou','<script>alert(1)</script>');
  expect(failed.phase).toBe('Correção');
  expect(board(root).rows[1].phase).toBe('Bloqueada');
  expect(() => execute(root,b,'dev2')).toThrow('Dependência pendente');
  expect(html(board(root))).toContain('&lt;script&gt;');
  execute(root,a,'dev');
  writeFileSync(join(root,'app/index.html'),'corrigido');
  git('-c','user.name=Teste','-c','user.email=test@example.org','commit','-qam','correção');
  execute(root,a,'dev','--deliver',git('rev-parse','HEAD'));
  expect(board(root).rows[0].steps[0].last).toBeUndefined();
});
it('rejeita escrita concorrente e alterações em app/', () => {
  const row = setup();
  const next = record(root,a,row.token,'qa',1,'passou','ok');
  expect(() => record(root,a,row.token,'qa',1,'falhou','mudou')).toThrow('alterado');
  writeFileSync(join(root,'app/extra'),'rascunho');
  expect(() => record(root,a,next.token,'qa',2,'passou','ok')).toThrow('bloqueado');
});
it('mostra escopo pendente sem funcionalidades', () => {
  for (const id of [a,b]) rmSync(join(root,'docs/specs',id+'.md'));
  expect(board(root).summary).toBe('Escopo pendente');
});
it('separa resultados por HEAD e mantém aceite em descendentes', () => {
  const row = setup();
  record(root,a,row.token,'qa',1,'passou','original');
  function advance() {
    git('-c','user.name=Teste','-c','user.email=test@example.org','commit','--allow-empty','-qm','avanço');
  }
  advance();
  let r = board(root).rows[0];
  expect(r.steps[0].last).toBeUndefined();
  for (const step of [1,2]) r = record(root,a,r.token,'qa',step,'passou','novo teste');
  record(root,a,r.token,'qa',0,'aceita','confirmado');
  advance();
  expect(board(root).rows[0].phase).toBe('Aceita');
});
