import {expect,it,beforeEach,afterEach} from 'vitest';
import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {latest,update} from './update.ts';
import {invocation} from './platform.ts';

it('ordena SemVer numericamente sem prévias, downgrade ou mudança de major',()=>{
  expect(latest('0.2.0',['0.10.0','0.3.0','1.0.0','0.11.0-rc.1','0.04.0'])).toBe('0.10.0');
  expect(latest('1.0.0',['0.3.0','1.0.0'])).toBe('1.0.0');
});
it('adapta os comandos internos para Windows e rejeita metacaracteres',()=>{
  expect(invocation('pnpm',['--version'],'win32').command).toBe('cmd.exe');
  expect(invocation('pnpm',['--version'],'darwin').command).toBe('pnpm');
  expect(()=>invocation('corepack',['pnpm','a&b'],'win32')).toThrow();
});

let dir:string,root:string,repo:string;
const read=(p:string)=>readFileSync(join(root,p),'utf8');
const run=(apply:boolean,setup=()=>{})=>update(root,apply,repo,setup);
beforeEach(()=>{
  dir=mkdtempSync(join(tmpdir(),'M13 teste '));root=join(dir,'destino');repo=join(dir,'fonte');
  const git=(...args:string[])=>execFileSync('git',args,{cwd:repo,stdio:'pipe'});
  for(const folder of [root,repo])mkdirSync(join(folder,'tools/setup'),{recursive:true});
  for(const folder of ['.git','app/.git','.techlab-local'])mkdirSync(join(root,folder),{recursive:true});
  git('init','-q');
  for(const version of ['0.1.0','0.2.0']){
    const extra=version==='0.1.0'?'tools/setup/old.ts':'tools/setup/new.ts';
    const files=['package.json','setup.mjs','tools/setup/manifest.json','PROJECT.md','app/a',extra];
    for(const folder of version==='0.1.0'?[root,repo]:[repo]){
      writeFileSync(join(folder,'package.json'),JSON.stringify({name:'techlab-scaffold',version}));
      writeFileSync(join(folder,'setup.mjs'),version);
      writeFileSync(join(folder,extra),version);
      writeFileSync(join(folder,'tools/setup/manifest.json'),JSON.stringify({files}));
    }
    git('add','.');git('-c','user.name=Test','-c','user.email=test@example.invalid','commit','-qm',version);
    git('-c','user.name=Test','-c','user.email=test@example.invalid','tag','-a','v'+version,'-m',version);
  }
  for(const p of ['PROJECT.md','app/a'])writeFileSync(join(root,p),'meu');
});
afterEach(()=>rmSync(dir,{recursive:true,force:true}));
it('consulta sem escrever, aplica a tag anotada e preserva dados',()=>{
  expect(run(false).version).toBe('0.2.0');
  expect(read('setup.mjs')).toBe('0.1.0');
  expect(run(true).applied).toBe(true);
  expect(read('tools/setup/new.ts')).toBe('0.2.0');
  expect(existsSync(join(root,'tools/setup/old.ts'))).toBe(false);
  expect([read('PROJECT.md'),read('app/a')]).toEqual(['meu','meu']);
  expect(run(true).applied).toBe(false);
});
it('aborta antes da primeira escrita em conflito local',()=>{
  writeFileSync(join(root,'setup.mjs'),'local');
  expect(()=>run(true)).toThrow('Conflito');
  expect(JSON.parse(read('package.json')).version).toBe('0.1.0');
});
it('restaura fontes antigas e remove as novas se a instalação falha',()=>{
  expect(()=>run(true,()=>{throw Error()})).toThrow('restauradas');
  expect(read('tools/setup/old.ts')).toBe('0.1.0');
  expect(existsSync(join(root,'tools/setup/new.ts'))).toBe(false);
  expect(read('setup.mjs')).toBe('0.1.0');
});
it.skipIf(process.platform==='win32')('recusa links na árvore de destino',()=>{
  symlinkSync(join(root,'PROJECT.md'),join(root,'tools/setup/new.ts'));
  expect(()=>run(true)).toThrow('Caminho inválido');
});
