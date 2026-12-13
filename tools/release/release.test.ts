import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, afterEach, expect, it } from 'vitest';
import { fields } from '../plan/project.ts';
import { review } from '../review/review.ts';
import { execute } from "../implement/execute.ts";

let root:string;
const a = 'F-001';
function git(...args:string[]) {
  return execFileSync('git',args,{cwd:join(root,'app'),encoding:'utf8'}).trim();
}
function approve(id:string) {
  review(root,id,{hash:review(root,id).hash,name:'Teste'});
}
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(),'exec-'));
  for (const d of ['app','docs/specs','docs/decisions','design']) mkdirSync(join(root,d),{recursive:true});
  git('init','--quiet','--initial-branch=main');
  writeFileSync(join(root,'PROJECT.md'),fields.map(x => '## '+x+'\nPiloto').join('\n'));
  {
    const id = a;
    const f = {id,titulo:'Cartão',prioridade:'alta',dependencias:[],regras:['Título'],criterios:["Exibir","Mover"]};
    writeFileSync(join(root,'docs/specs',id+'.md'),'```json\n'+JSON.stringify(f)+'\n```');
    writeFileSync(join(root,'design',id+'.md'),'Quadro azul');
  }
});
afterEach(() => rmSync(root,{recursive:true,force:true}));

import { board, record } from "../qa/model.ts";
import { existsSync, readFileSync, symlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { release } from './release.ts';
import { scan } from './scan.ts';

function deliver(source = 'console.log("piloto")') {
  if (!review(root,a).accepted) approve(a);
  execute(root,a,'dev');
  writeFileSync(join(root,'app/README.md'),'Execute node main.mjs');
  writeFileSync(join(root,'app/main.mjs'),source);
  writeFileSync(join(root,'app/.gitignore'),'.env\n');
  git('add','.');
  git('-c','user.name=Teste','-c','user.email=test@example.org','commit','-qm','entrega');
  execute(root,a,'dev','--deliver',git('rev-parse','HEAD'));
  let row = board(root).rows[0];
  for (const step of [1,2]) row = record(root,a,row.token,'qa',step,'passou','piloto');
  record(root,a,row.token,'qa',0,'aceita','confirmado');
}

it('bloqueia segredo, corrige e executa fora do scaffold', () => {
  const marker = 'EXEMPLO_APENAS_123456';
  deliver('const apiKey = "'+marker+'"');
  expect(() => release(root,true)).toThrow('Possível credencial: main.mjs');
  expect(() => release(root)).not.toThrow(marker);
  expect(existsSync(join(root,'.techlab-local/lock'))).toBe(false);
  deliver();
  writeFileSync(join(root,'app/.env'),'IGNORADO');
  const result = release(root,true);
  if (!('output' in result)) throw Error('Pacote ausente');
  expect(result.sha256).toBe(createHash('sha256').update(readFileSync(result.output)).digest('hex'));
  const target = mkdtempSync(join(tmpdir(),'isolado-'));
  try {
    execFileSync('tar',['-xzf',result.output,'-C',target]);
    for (const f of ['.env','.git','PROJECT.md','.techlab-local','tools'])
      expect(existsSync(join(target,f))).toBe(false);
    expect(execFileSync(process.execPath,['main.mjs'],{cwd:target,encoding:'utf8'}).trim()).toBe('piloto');
    expect(() => release(root,true)).toThrow('já existe');
  } finally { rmSync(target,{recursive:true,force:true}); }
});
it('bloqueia reserva, árvore suja e HEAD posterior ao aceite', () => {
  deliver();
  execute(root,a,'dev');
  expect(() => release(root)).toThrow('Aceite pendente');
  execute(root,a,'dev','--release');
  writeFileSync(join(root,'app/novo.txt'),'novo');
  expect(() => release(root)).toThrow('suja');
  git('add','.');
  git('-c','user.name=Teste','-c','user.email=test@example.org','commit','-qm','novo');
  expect(() => release(root)).toThrow('sem aceite direto');
});
it('recusa link rastreado', () => {
  symlinkSync('../PROJECT.md',join(root,'app/link'));
  deliver();
  expect(() => release(root,true)).toThrow('Link ou submódulo');
});
it('bloqueia escopo vazio', () => {
  deliver();
  rmSync(join(root,'docs/specs/F-001.md'));
  expect(() => release(root)).toThrow('Escopo pendente');
});
it('classifica arquivos privados e referências externas', () => {
  for (const name of ['.env','.env.production','dir/chave.pem','.npmrc','.techlab-local/qa.json'])
    expect(() => scan(name,Buffer.from('x'))).toThrow('Arquivo privado');
  expect(() => scan('main.js',Buffer.from('import "../tools/dev.js"'))).toThrow('fora de app');
  expect(() => scan('src/main.js',Buffer.from('import "../lib/dev.js"'))).not.toThrow();
  expect(() => scan('.env.example',Buffer.from('API_KEY='))).not.toThrow();
});

it('recusa .env rastreado mesmo com gitignore', () => {
  writeFileSync(join(root,'app/.env'),'EXEMPLO=1');
  git('add','-f','.env');
  deliver();
  expect(() => release(root,true)).toThrow('Arquivo privado: .env');
});
it('aceita referência a variável de ambiente e bloqueia chave privada fictícia', () => {
  expect(() => scan('main.js',Buffer.from('const token = process.env.APP_TOKEN'))).not.toThrow();
  expect(() => scan('config.txt',Buffer.from('-----BEGIN PRIVATE KEY-----'))).toThrow('credencial');
});
