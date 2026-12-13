import { afterEach,beforeEach,expect,it } from 'vitest';
import { mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { web } from './server.ts';
import { fields } from '../plan/project.ts';

let root:string, host:string, server:ReturnType<typeof web>;
const headers={'X-Techlab':'web','Content-Type':'application/json'};
async function state(){
  return (await fetch(host+'/api/project',{headers})).json();
}
function save(data:object){
  return fetch(host+'/api/project',{method:'POST',headers:{...headers,Origin:host},body:JSON.stringify(data)});
}
beforeEach(async()=>{
  root=mkdtempSync(join(tmpdir(),'m9-'));
  mkdirSync(join(root,'docs/specs'),{recursive:true});
  writeFileSync(join(root,'PROJECT.md'),fields.map(x=>'## '+x+'\n_Pendente_').join('\n')+'\n## Outra seção\nManter');
  server=web(root);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const a=server.address();
  if(!a || typeof a==='string')throw Error('Porta indisponível');
  host='http://127.0.0.1:'+a.port;
});
afterEach(()=>{
  server.close();
  rmSync(root,{recursive:true,force:true});
});
it('preserva seções externas e rejeita revisão antiga',async()=>{
  const {revision}=await state();
  const answers=fields.map(()=> 'linha 1\nlinha 2');
  expect((await save({revision,answers})).status).toBe(200);
  expect((await save({revision,answers})).status).toBe(400);
  expect(readFileSync(join(root,'PROJECT.md'),'utf8')).toContain('## Outra seção\nManter');
});
it('edita apenas o bloco JSON e mantém campos extras',async()=>{
  const feature={id:'F-001',titulo:'Criar',dependencias:[],regras:['T'],criterios:['A'],prioridade:'alta'};
  const file=join(root,'docs/specs/F-001.md');
  writeFileSync(file,'# Introdução\n```json\n'+JSON.stringify({...feature,extra:true})+'\n```\nNotas finais');
  const {revision}=await state();
  expect((await save({revision,edit:true,feature:{...feature,titulo:'Editar'}})).status).toBe(200);
  const text=readFileSync(file,'utf8');
  for(const part of ['# Introdução','Notas finais','"extra": true','Editar'])expect(text).toContain(part);
});
it('rejeita origens externas, acesso direto e POST sem origem',async()=>{
  expect((await fetch(host+'/api/project')).status).toBe(403);
  expect((await fetch(host+'/api/project',{headers:{...headers,Origin:'https://example.invalid'}})).status).toBe(403);
  expect((await fetch(host+'/api/project',{headers,method:'POST'})).status).toBe(403);
  expect((await fetch(host+'/PROJECT.md')).status).toBe(404);
});
