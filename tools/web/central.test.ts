import { afterEach,beforeEach,expect,it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fields } from '../plan/project.ts';
import { central, act } from './central.ts';

const id='F-001';
let root:string,app:string;
const git=(...args:string[])=>execFileSync('git',args,{cwd:app,encoding:'utf8'}).trim();
type Action=Parameters<typeof act>[1];
function send(action:string,more:Partial<Action>={}){
  return act(root,{id,actor:'dev',version:central(root,id).version,action,
    path:'index.html',text:'<p>Kanban</p>',original:null,step:1,result:'passou',note:'ok',sha:'',...more});
}
function reserve(){
  send('approve',{confirm:true,sha:central(root,id).revision!.hash});
  send('reserve');
}
beforeEach(()=>{
  root=mkdtempSync(join(tmpdir(),'central-'));
  app=join(root,'app');
  for(const dir of ['app','docs/specs','docs/decisions','design']) mkdirSync(join(root,dir),{recursive:true});
  git('init','-q','--initial-branch=main');
  git('config','user.name','Teste');
  git('config','user.email','teste@example.invalid');
  writeFileSync(join(root,'PROJECT.md'),fields.map(x=>'## '+x+'\nKanban').join('\n'));
  const f={id,titulo:'Criar',prioridade:'alta',dependencias:[],regras:['Título'],criterios:['Aceitar título']};
  writeFileSync(join(root,'docs/specs/F-001.md'),'```json\n'+JSON.stringify(f)+'\n```');
  writeFileSync(join(root,'design/F-001.md'),'Uma coluna');
});
afterEach(()=>rmSync(root,{recursive:true,force:true}));
it('exige confirmação e rejeita revisão obsoleta',()=>{
  const {version,revision}=central(root,id);
  expect(()=>send('approve',{sha:revision!.hash})).toThrow('Confirmação');
  send('design',{text:'Duas colunas'});
  expect(()=>send('approve',{version,confirm:true,sha:revision!.hash})).toThrow('alterado');
  expect(()=>send('approve',{confirm:true,sha:revision!.hash})).toThrow('revisão');
  expect(()=>send('reserve')).toThrow('Aceite');
});
it('restringe editor ao titular e a caminhos regulares',()=>{
  expect(()=>send('open')).toThrow('titular');
  reserve();
  expect(()=>send('open',{actor:'outro'})).toThrow('titular');
  symlinkSync(join(root,'design'),join(app,'link'));
  for(const path of ['link/F-001.md','../PROJECT.md','.git/config','/tmp/app.js','src/../a.ts'])
    expect(()=>send('open',{path})).toThrow();
});
it('bloqueia segredo e preserva conteúdo alterado fora do navegador',()=>{
  reserve();
  expect(()=>send('commit',{confirm:true,text:'apiKey="EXEMPLO_APENAS_12345"'})).toThrow('credencial');
  expect(existsSync(join(app,'index.html'))).toBe(false);
  writeFileSync(join(app,'index.html'),'externo');
  expect(()=>send('commit',{confirm:true})).toThrow('alterado');
  expect(readFileSync(join(app,'index.html'),'utf8')).toBe('externo');
});
it('não mistura mudanças externas no commit',()=>{
  reserve();
  writeFileSync(join(app,'alheio.txt'),'externo');
  git('add','alheio.txt');
  expect(()=>send('commit',{confirm:true})).toThrow('mudanças externas');
  expect(git('diff','--cached','--name-only')).toBe('alheio.txt');
});
it('impede aceite prematuro e registra regressão',()=>{
  reserve();
  send('commit',{confirm:true});
  send('deliver',{confirm:true,sha:git('rev-parse','HEAD')});
  expect(()=>send('test',{step:0,result:'aceita'})).toThrow('critério');
  expect(()=>send('accept',{confirm:true})).toThrow('pendentes');
  const {version}=central(root,id);
  send('test',{result:'não testado'});
  expect(()=>send('test',{version})).toThrow('alterado');
  send('test',{result:'falhou'});
  expect(central(root,id).row.phase).toBe('Correção');
  expect(()=>send('accept',{confirm:true})).toThrow('bloqueado');
});
