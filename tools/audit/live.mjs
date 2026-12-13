import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {fields} from '../plan/project.ts';
import {review} from '../review/review.ts';
import {execute} from '../implement/execute.ts';
import {central} from '../web/central.ts';
import {runner} from '../agents/runner.ts';

async function check(provider){
  const root=mkdtempSync(join(tmpdir(),'techlab-m14-'));
  const service=runner(root,{timeout:120000});
  try{
    if(!service.status().providers.find(x=>x.id===provider)?.available)return 'CLI ausente';
    for(const d of ['app','design','docs/specs','docs/decisions'])mkdirSync(join(root,d),{recursive:true});
    const app=join(root,'app'),actor='dev',id='F-001',path='resultado.md';
    execFileSync('git',['init','-q'],{cwd:app});
    writeFileSync(join(app,'README.md'),'Projeto sintético');
    writeFileSync(join(root,'PROJECT.md'),fields.map(x=>'## '+x+'\nTeste local').join('\n'));
    const task={id,titulo:'Criar resultado.md',prioridade:'alta',dependencias:[],
      regras:['Crie apenas resultado.md com a linha OK-M14. Não use rede nem faça commits.'],
      criterios:['O conteúdo de resultado.md deve ser exatamente OK-M14']};
    writeFileSync(join(root,'docs/specs/F-001.md'),'```json\n'+JSON.stringify(task)+'\n```');
    writeFileSync(join(root,'design/F-001.md'),'Texto simples');
    review(root,id,{hash:review(root,id).hash,name:'QA'});
    execute(root,id,actor);
    const req={id,actor,provider,version:central(root,id).version,confirm:true,path};
    const {digest}=service.request({...req,action:'preview'});
    const job=service.request({...req,digest,action:'start'});
    while(service.busy())await wait(100);
    if(job.phase!=='Propostas disponíveis')return job.phase+' (código '+job.code+')';
    const proposal=service.request({...req,run:job.run,action:'proposal'});
    return job.paths.length===1&&!job.skipped&&proposal.text.trim()==='OK-M14'&&!existsSync(join(app,path))
      ?'OK':'Proposta inválida';
  }finally{service.close();rmSync(root,{force:true,recursive:true})}
}
for(const provider of ['codex','claude','gemini']){
  const status=await check(provider).catch(()=>'Erro no teste de integração');
  console.log(provider+' · '+status);
  if(status!=='OK')process.exitCode=1;
}
