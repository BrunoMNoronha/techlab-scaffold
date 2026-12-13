import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { central, source } from '../web/central.ts';
import { event, environment, providers, type Provider } from './providers.ts';
import { collect, prepare, stage, type Selection } from './workspace.ts';

type Request=Selection & {action:string; provider:Provider; digest:string; confirm:boolean; run:string; path:string};
type Run={
  run:string;id:string;actor:string;provider:Provider;hash:string;start:number;end?:number;
  phase:string;code?:number|null;events:{time:number;label:string}[];paths:string[];skipped:number;
};
type Options={path?:string;timeout?:number};
export function runner(root:string,options:Options={}) {
  const history:Run[]=[];
  const results=new Map<string,ReturnType<typeof collect>['proposals']>();
  let active:{job:Run;stop:(reason:string)=>void}|undefined;
  function status(){
    return {providers:(Object.keys(providers) as Provider[]).map(id=>({
      id,label:providers[id].label,available:!!environment(root,id,options.path)
    })),history,active:active?.job.run};
  }
  function request(b:Request){
    if(b.action==='cancel'){
      if(!active || active.job.run!==b.run || b.confirm!==true)throw Error('Execução indisponível.');
      active.stop('Cancelada');
      return 'Cancelamento solicitado';
    }
    if(b.action==='proposal'){
      const job=history.find(x=>x.run===b.run && x.id===b.id && x.actor===b.actor);
      const file=results.get(b.run)?.get(b.path);
      const info=central(root,b.id);
      if(!job || !file || !info.active || info.active.owner!==b.actor || info.version!==b.version ||
        info.active.hash!==job.hash || !info.revision?.accepted || info.revision.hash!==job.hash)
        throw Error('Proposta sem reserva válida ou revisão desatualizada.');
      if(source(join(root,'app'),b.path).text!==file.original)
        throw Error('O arquivo mudou desde a execução. Revise a versão atual.');
      return file;
    }
    if(b.action!=='preview' && b.action!=='start')throw Error('Ação desconhecida.');
    if(active)throw Error('Já existe uma execução em andamento.');
    if(typeof b.provider!=='string' || !Object.hasOwn(providers,b.provider)) throw Error('Agente inválido.');
    const provider=b.provider;
    const binary=environment(root,provider,options.path);
    if(!binary) throw Error('CLI ausente no PATH do servidor.');
    const {digest,prompt,files,skipped,hash}=prepare(root,b);
    const ticket=provider+':'+digest;
    if(b.action==='preview')return {digest:ticket,prompt,files:[...files.keys()],skipped};
    if(b.confirm!==true || ticket!==b.digest)throw Error('Confirme a prévia atual antes de iniciar.');
    const dir=stage(files);
    const job:Run={run:randomUUID(),id:b.id,actor:b.actor,provider,hash,start:Date.now(),
      phase:'Em execução',events:[],paths:[],skipped:0};
    function log(label:string){
      if(job.events.at(-1)?.label===label)return;
      job.events.push({time:Date.now(),label});
      if(job.events.length>60)job.events.shift();
    }
    let child;
    try {
      child=spawn(binary.file,providers[provider].args,{cwd:dir,env:binary.env,
        shell:false,detached:process.platform!=='win32',stdio:['pipe','pipe','pipe']});
    } catch {
      rmSync(dir,{recursive:true,force:true});
      throw Error('Não foi possível iniciar a CLI.');
    }
    const proc=child;
    let ended=false,success=false,failed=false,reason='',output='',bytes=0;
    let force:ReturnType<typeof setTimeout>|undefined;
    function kill(signal:NodeJS.Signals){
      if(!proc.pid)return;
      try {
        if(process.platform==='win32')proc.kill(signal);
        else process.kill(-proc.pid,signal);
      }catch{ /* Processo já encerrado. */ }
    }
    function stop(label:string){
      if(ended||reason)return;
      reason=label;
      job.phase='Encerrando';
      log('Encerramento solicitado');
      kill('SIGTERM');
      force=setTimeout(()=>kill('SIGKILL'),2000);
    }
    const timer=setTimeout(()=>stop('Tempo esgotado'),options.timeout??900000);
    active={job,stop};
    history.unshift(job);
    if(history.length>10)results.delete(history.pop()!.run);
    log('CLI iniciada');
    function parse(line:string){
      const label=event(provider,line);
      if(label==='done')success=true;
      else if(label==='error')failed=true;
      else if(label)log(label);
    }
    proc.stdout.setEncoding('utf8');
    proc.stdout.on('data',(chunk:string)=>{
      bytes+=Buffer.byteLength(chunk);
      if(bytes>16_000_000){stop('Limite de saída atingido');return}
      const lines=(output+chunk).split('\n');
      output=lines.pop()??'';
      for(const line of lines)parse(line);
    });
    proc.stderr.on('data',(chunk:Buffer)=>{
      bytes+=chunk.length;
      if(bytes>16_000_000)stop('Limite de saída atingido');
    });
    proc.stdin.on('error',()=>{failed=true});
    proc.on('error',()=>{failed=true});
    proc.on('close',code=>{
      ended=true;
      clearTimeout(timer);clearTimeout(force);
      if(output)parse(output);
      job.code=code;
      try {
        if(reason) job.phase=reason;
        else if(failed || code!==0 || !success) {
          job.phase='Falhou';
          log(code===0&&!failed?'A CLI não confirmou a conclusão. Confira a versão e o formato de eventos.'
            :'Confira login, versão, permissões e conectividade da CLI.');
        } else {
          const result=collect(dir,files);
          job.paths=[...result.proposals.keys()];
          job.skipped=result.skipped;
          results.set(job.run,result.proposals);
          job.phase=job.paths.length?'Propostas disponíveis':'Sem alterações aplicáveis';
        }
      }catch{job.phase='Falha ao conferir propostas'}
      finally{
        try{rmSync(dir,{force:true,recursive:true})}catch{log('Verifique a limpeza do diretório temporário.')}
        job.end=Date.now();log(job.phase);active=undefined;
      }
    });
    proc.stdin.end(prompt+'\n');
    return job;
  }
  return {status,request,busy:()=>!!active,close:()=>active?.stop('Servidor encerrado')};
}
