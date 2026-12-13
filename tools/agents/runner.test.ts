import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fields} from '../plan/project.ts';
import {review} from '../review/review.ts';
import {execute} from '../implement/execute.ts';
import {central} from '../web/central.ts';
import {runner} from './runner.ts';
import {environment, event, type Provider} from './providers.ts';

let root:string,bin:string,app:string;
const id='F-001',actor='dev';
let svc:ReturnType<typeof runner>;
function fake(name:string,script:string){
  writeFileSync(join(bin,name),'#!'+process.execPath+'\n'+script,{mode:0o700});
}
function request(provider:Provider='codex'){
  return {id,actor,provider,version:central(root,id).version,action:'preview',digest:'',confirm:true,run:'',path:'index.html'};
}
function start(provider:Provider='codex'){
  const b=request(provider);
  const p=svc.request(b);
  if(typeof p!=='object'||!('digest' in p))throw Error('Sem prévia');
  svc.request({...b,digest:p.digest,action:'start'});
}
async function finished(){
  await vi.waitFor(()=>expect(svc.busy()).toBe(false),{timeout:5000});
  return svc.status().history[0];
}
beforeEach(()=>{
  root=mkdtempSync(join(tmpdir(),'project-'));
  bin=mkdtempSync(join(tmpdir(),'fake-'));
  app=join(root,'app');
  for(const dir of ['app','design','docs/specs','docs/decisions'])mkdirSync(join(root,dir),{recursive:true});
  execFileSync('git',['init','-q'],{cwd:app});
  writeFileSync(join(app,'README.md'),'Exemplo');
  writeFileSync(join(root,'PROJECT.md'),fields.map(x=>'## '+x+'\nKanban').join('\n'));
  const f={id,titulo:'Criar',prioridade:'alta',dependencias:[],regras:['Título'],criterios:['Aceitar título']};
  writeFileSync(join(root,'docs/specs/F-001.md'),'```json\n'+JSON.stringify(f)+'\n```');
  writeFileSync(join(root,'design/F-001.md'),'Uma coluna');
  review(root,id,{hash:review(root,id).hash,name:'Teste'});
  execute(root,id,actor);
  svc=runner(root,{path:bin});
});
afterEach(()=>{
  svc.close();
  for(const dir of [root,bin])rmSync(dir,{force:true,recursive:true});
});
it.each(['claude','codex','gemini'] as const)('recebe eventos e isola propostas de %s',async provider=>{
  const terminal={claude:{type:'result',subtype:'success'},codex:{type:'turn.completed'},gemini:{type:'result',status:'success'}}[provider];
  fake(provider,`
    const fs=process.getBuiltinModule('fs');
    if(!fs.readFileSync(0,'utf8').includes('F-001')||!fs.existsSync('README.md')||fs.existsSync('PROJECT.md'))process.exit(2);
    if(!process.argv.includes('${provider==='codex'?'--json':'stream-json'}'))process.exit(3);
    console.error('CONTEUDO_PRIVADO');
    console.log(JSON.stringify({type:'message',content:'CONTEUDO_PRIVADO'}));
    fs.writeFileSync('index.html','<b>Kanban</b>');
    fs.writeFileSync('.env','SOMENTE_TESTE');
    fs.symlinkSync('README.md','link.md');
    process.stdout.write(JSON.stringify(${JSON.stringify(terminal)}));
  `);
  start(provider);
  const job=await finished();
  expect(job.phase).toBe('Propostas disponíveis');
  expect(job.paths).toEqual(['index.html']);
  expect(job.skipped).toBe(2);
  expect(JSON.stringify(svc.status())).not.toContain('CONTEUDO_PRIVADO');
  expect(existsSync(join(app,'index.html'))).toBe(false);
  const body={...request(provider),action:'proposal',run:job.run};
  expect(svc.request(body)).toEqual({text:'<b>Kanban</b>',original:null});
  writeFileSync(join(app,'index.html'),'outro');
  expect(()=>svc.request(body)).toThrow('mudou');
});
it('exige agente disponível, titular e confirmação da mesma prévia',()=>{
  const b=request();
  expect(()=>svc.request(b)).toThrow('ausente');
  fake('codex','process.exit(0)');
  expect(()=>svc.request({...b,provider:'other' as Provider})).toThrow('inválido');
  expect(()=>svc.request({...b,actor:'outro'})).toThrow('titular');
  expect(()=>svc.request({...b,action:'start',confirm:false})).toThrow('Confirme');
  expect(()=>svc.request({...b,action:'start',digest:'outro'})).toThrow('Confirme');
  writeFileSync(join(root,'design/F-001.md'),'Nova revisão');
  expect(()=>svc.request(b)).toThrow('aprovação');
});
it('bloqueia segunda execução e cancela a primeira',async()=>{
  fake('codex','setInterval(()=>{},1000)');
  start();
  expect(()=>start()).toThrow('andamento');
  const run=svc.status().active!;
  svc.request({...request(),run,action:'cancel'});
  expect((await finished()).phase).toBe('Cancelada');
});
it('encerra ao atingir o prazo',async()=>{
  svc=runner(root,{path:bin,timeout:80});
  fake('gemini','setInterval(()=>{},1000)');
  start('gemini');
  expect((await finished()).phase).toBe('Tempo esgotado');
});
it('recusa sucesso sem evento final ou com falha da CLI',async()=>{
  fake('codex','console.log("texto")');
  start();
  expect((await finished()).phase).toBe('Falhou');
  fake('codex','process.exit(3)');
  start();
  expect((await finished()).code).toBe(3);
  expect(event('claude','{"type":"result","is_error":true}')).toBe('error');
});
it('não repassa variáveis de outro provedor',()=>{
  fake('claude','');
  expect(environment(root,'claude',bin)?.env).not.toHaveProperty('OPENAI_API_KEY');
  expect(environment(root,'claude',bin)?.env).not.toHaveProperty('GEMINI_API_KEY');
});
it('recusa alteração depois da prévia e indício de segredo',()=>{
  fake('claude','process.exit(0)');
  const b=request('claude');
  const preview=svc.request(b);
  if(typeof preview!=='object'||!('digest' in preview))throw Error();
  writeFileSync(join(app,'README.md'),'Alterado');
  expect(()=>svc.request({...b,action:'start',digest:preview.digest})).toThrow('Confirme');
  writeFileSync(join(app,'README.md'),'apiKey="MARCADOR_FICTICIO"');
  expect(()=>svc.request(b)).toThrow('credencial');
  expect(svc.busy()).toBe(false);
});
it('não mantém execução ao encerrar servidor',async()=>{
  fake('codex','setInterval(()=>{},1000)');
  start();
  svc.close();
  expect((await finished()).phase).toBe('Servidor encerrado');
});
it('ignora eventos terminais de outro provedor',()=>{
  expect(event('codex','{"type":"result","status":"success"}')).not.toBe('done');
  expect(event('gemini','{"type":"turn.completed"}')).not.toBe('done');
  expect(event('claude','{"type":"result","subtype":"error_max_turns"}')).not.toBe('done');
});
