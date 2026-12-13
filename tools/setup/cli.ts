import {invocation} from './platform.ts';
import {spawnSync} from 'node:child_process';
import {createInterface} from 'node:readline/promises';
import {join} from 'node:path';
import {doctor,manager} from './doctor.ts';
import {saveSettings,settings,validate} from './settings.ts';

export function parse(args:string[]){
  const options:Record<string,string>={};
  for(let i=0;i<args.length;i++){
    const key=args[i];
    if(key==='--')continue;
    if(['--doctor','--json','--yes','--help'].includes(key))options[key]='1';
    else if(['--name','--agent','--profile'].includes(key)&&args[i+1]&&!args[i+1].startsWith('--'))options[key]=args[++i];
    else throw Error('Opção desconhecida ou incompleta. Consulte node setup.mjs --help.');
  }
  if(options['--json']&&!options['--doctor'])throw Error('Use --json com --doctor.');
  return options;
}
function print(report:ReturnType<typeof doctor>){
  for(const c of report.checks)console.log('['+c.level+'] '+c.item+' · '+c.detail);
}
export async function runSetup(root:string,args:string[]){
  const opts=parse(args);
  if(opts['--help']){
    console.log('node setup.mjs [--yes] [--profile cli|web|full] [--agent auto|claude|codex|gemini] [--name "Projeto"]\nnode setup.mjs --doctor [--json] [--profile cli|web|full]');
    return;
  }
  const old=settings(root);
  const pm=manager(root);
  const profile=opts['--profile']??old.profile;
  if(opts['--doctor']){
    const report=doctor(root,profile,pm);
    if(opts['--json'])console.log(JSON.stringify(report,null,2));else print(report);
    if(!report.ready)process.exitCode=1;
    return;
  }
  const value={profile,name:opts['--name']??old.name,agent:opts['--agent']??old.agent};
  console.log('TechLab+ · Instalação local');
  if(!opts['--yes']){
    if(!process.stdin.isTTY)throw Error('Use --yes para instalar sem interação ou --doctor para apenas diagnosticar.');
    const rl=createInterface({input:process.stdin,output:process.stdout});
    const ask=async(title:string,initial:string)=>(await rl.question(title+' ['+initial+'] ')).trim()||initial;
    try{
      value.name=await ask('Nome de exibição',value.name);
      console.log('cli = terminal · web = terminal e interface · full = web e auditorias');
      value.profile=await ask('Perfil (cli/web/full)',value.profile);
      value.agent=await ask('Agente preferido (auto/claude/codex/gemini)',value.agent);
      validate(value);
      console.log('A instalação usará os lockfiles, ativará o Git e salvará as preferências locais.');
      console.log('Na primeira ativação, origin herdado do scaffold poderá ser renomeado para scaffold.');
      if(!/^(s|sim)$/i.test(await ask('Continuar? (s/n)','n'))){console.log('Instalação cancelada.');return}
    }finally{rl.close()}
  }
  const config=validate(value);
  const before=doctor(root,config.profile,pm);
  print(before);
  if(!pm||before.checks.some(c=>c.level==='erro'))throw Error('Corrija os erros indicados antes de instalar.');
  function pnpm(folder:string,args:string[]){
    const call=invocation(pm!.command,[...pm!.args,...args]);
    const result=spawnSync(call.command,call.args,{cwd:join(root,folder),stdio:'inherit'});
    if(result.status!==0)throw Error('Falha em '+(folder||'raiz')+' · pnpm '+args.join(' ')+'. Corrija e repita o instalador.');
  }
  for(const dir of ['',...(config.profile==='cli'?[]:['tools/web']),...(config.profile==='full'?['tools/audit']:[])])
    pnpm(dir,['install','--frozen-lockfile']);
  if(config.profile!=='cli')pnpm('tools/web',['run','build']);
  pnpm('',['run','activate']);
  const after=doctor(root,config.profile,pm);
  if(!after.ready){print(after);throw Error('Diagnóstico final pendente.')}
  saveSettings(root,config,old.version);
  console.log('Instalação concluída · '+config.name+' · '+config.profile);
  console.log('Próximo comando: '+(config.profile==='cli'?'pnpm plan':'pnpm web'));
}
