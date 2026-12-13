import {createHash,randomUUID} from 'node:crypto';
import {lstatSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {basename,join} from 'node:path';
import {local} from '../qa/model.ts';
import {providers} from '../agents/providers.ts';

export const profiles=['cli','web','full'];
export const agents=['auto',...Object.keys(providers)];
export type Config={name:string;profile:string;agent:string};

export function validate(value:Config){
  const {name,profile,agent}=value;
  if(typeof name!=='string'||!name.trim()||name.length>100||/[\x00-\x1f]/.test(name))
    throw Error('Informe um nome entre 1 e 100 caracteres.');
  if(!profiles.includes(profile))throw Error('Escolha cli, web ou full.');
  if(!agents.includes(agent))throw Error('Escolha auto, claude, codex ou gemini.');
  return {name:name.trim(),profile,agent};
}

export function settings(root:string){
  const dir=join(root,'.techlab-local');
  const stat=lstatSync(dir,{throwIfNoEntry:false});
  if(stat&&!stat.isDirectory())throw Error('Diretório de configuração inválido.');
  const file=join(dir,'settings.json');
  const info=lstatSync(file,{throwIfNoEntry:false});
  if(info&&(!info.isFile()||info.size>4096))throw Error('Arquivo de configuração inválido.');
  const raw=info?readFileSync(file,'utf8'):'';
  const version=createHash('sha256').update(raw).digest('hex');
  if(!info)return {name:basename(root),profile:'web',agent:'auto',version};
  try{return {...validate(JSON.parse(raw)),version}}
  catch{throw Error('Revise .techlab-local/settings.json antes de continuar.')}
}

export function saveSettings(root:string,value:Config,version:string){
  const config=validate(value);
  const current=settings(root);
  if(current.version!==version)throw Error('Preferências alteradas. Recarregue antes de salvar.');
  const dir=local(root);
  const path=join(dir,'settings.json');
  const temp=join(dir,randomUUID()+'.tmp');
  writeFileSync(temp,JSON.stringify(config,null,2)+'\n',{mode:0o600,flag:'wx'});
  try{
    if(settings(root).version!==version)throw Error('Preferências alteradas. Recarregue antes de salvar.');
    renameSync(temp,path);
  }finally{rmSync(temp,{force:true})}
  return settings(root);
}
